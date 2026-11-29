// Game loop and state: title, fight, round end, match end. Fixed 60 Hz steps, the
// order of operations from GAME.md: P1 input, P2 input, physics, attacks, projectiles,
// hit resolution, timer, KO. Hitstop freezes the world, slow motion stretches the KO.

import { ARENA, MOVES, PHYSICS, ROUND, STEP } from './config.js';
import { Fighter, STATE_ATTACK, STATE_BLOCK, STATE_IDLE, STATE_KO, STATE_WIN } from './fighter.js';
import { Input, KEYS_P1, KEYS_P2 } from './input.js';
import { SoundBank } from './audio.js';
import { drawBackground, drawBanner, drawFighter, drawHUD, drawParticles, drawProjectile, drawTitle } from './render.js';
import { stageShot } from './shots.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export class Game {
  constructor(canvas, seed = 20261129) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = mulberry32(seed);
    this.seed = seed;
    this.input = new Input();
    this.sounds = new SoundBank();
    this.p1 = new Fighter('ember', 420);
    this.p2 = new Fighter('tide', 860);
    this.projectiles = [];
    this.particles = [];
    this.screen = SCREEN_TITLE;
    this.round = 1;
    this.timer = ROUND.timeSeconds;
    this.p1Ghost = ROUND.health;
    this.p2Ghost = ROUND.health;
    this.banner = null;
    this.bannerTime = 0;
    this.hitstop = 0;
    this.koPhase = null; // 'slow' | 'banner'
    this.koTime = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.shake = 0;
    this.time = 0;
    this._acc = 0;
    this._last = 0;
    this._raf = 0;
    this._running = false;

    this.input.onConfirm = () => this.confirm();
    this.input.onMute = () => { this.sounds.muted = !this.sounds.muted; };
    canvas.addEventListener('pointerdown', () => {
      this.sounds.unlock();
      this.confirm();
    });
    this.input.attach();
  }

  /** Re-seed (the screenshot scenes use a fixed seed so a scene is reproducible). */
  reseed(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
  }

  startMatch() {
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420);
    this.p2.reset(860);
    this.projectiles = [];
    this.particles = [];
    this.timer = ROUND.timeSeconds;
    this.p1Ghost = ROUND.health;
    this.p2Ghost = ROUND.health;
    this.banner = 'fight';
    this.bannerTime = 0;
    this.hitstop = 0;
    this.koPhase = null;
    this.roundWinner = null;
    this.screen = SCREEN_FIGHT;
    this.sounds.roundStart();
  }

  confirm() {
    this.sounds.unlock();
    if (this.screen === SCREEN_TITLE) this.startMatch();
    else if (this.screen === SCREEN_ROUND_END) {
      if (this.p1.wins >= ROUND.winsToTakeMatch || this.p2.wins >= ROUND.winsToTakeMatch) {
        this.screen = SCREEN_TITLE;
      } else {
        this.round += 1;
        this.startRound();
      }
    } else if (this.screen === SCREEN_MATCH_END) {
      this.screen = SCREEN_TITLE;
      this.banner = null;
    }
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    const frame = (now) => {
      const elapsed = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      const scale = this.koPhase === 'slow' ? ROUND.koSlowScale : 1;
      this._acc += elapsed * scale;
      while (this._acc >= STEP) {
        this._acc -= STEP;
        this.step(STEP);
      }
      this.draw();
      if (this._running) this._raf = requestAnimationFrame(frame);
    };
    this._raf = requestAnimationFrame(frame);
  }

  stop() {
    this._running = false;
    cancelAnimationFrame(this._raf);
    this.input.detach();
  }

  /** Apply one player's held / pressed keys to their fighter. */
  applyInput(fighter, intent, opponent) {
    if (fighter.state === STATE_KO || fighter.state === STATE_WIN) return;
    if (fighter.state === STATE_ATTACK) return;
    if (fighter.state === 'hitstun' || fighter.state === 'blockstun') return;
    if (intent.jump && fighter.jump()) {
      this.sounds.jump();
      return;
    }
    if (intent.light && fighter.startAttack('light')) return;
    if (intent.heavy && fighter.startAttack('heavy')) return;
    if (intent.special && fighter.startAttack('special')) {
      this.sounds.special();
      return;
    }
    if (intent.block && fighter.onGround) {
      fighter.startBlock();
      return;
    }
    if (intent.move !== 0 && fighter.onGround) {
      fighter.walk(intent.move);
      return;
    }
    fighter.idle();
  }

  /** One fixed 60 Hz step. */
  step(dt) {
    this.time += dt;
    if (this.bannerTime < 10) this.bannerTime += dt;
    if (this.banner === 'fight' && this.bannerTime > 0.7) this.banner = null;

    // Hitstop: the whole world freezes for a few frames after a hit lands.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.input.endFrame();
      return;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);

    // Ghost health bars trail the real ones.
    this.p1Ghost = Math.max(this.p1.hp, this.p1Ghost - 26 * dt);
    this.p2Ghost = Math.max(this.p2.hp, this.p2Ghost - 26 * dt);

    this.updateParticles(dt);

    if (this.screen !== SCREEN_FIGHT) {
      this.input.endFrame();
      return;
    }

    // KO sequence: slow motion, then the K.O. banner, then the round ends.
    if (this.koPhase) {
      this.koTime += dt;
      if (this.koPhase === 'slow' && this.koTime >= ROUND.koSlowSeconds / ROUND.koSlowScale) {
        this.koPhase = 'banner';
        this.koTime = 0;
        this.banner = 'ko';
        this.bannerTime = 0;
      } else if (this.koPhase === 'banner' && this.koTime >= ROUND.bannerSeconds) {
        this.finishRound();
      }
      this.p1.step(dt, this.p2);
      this.p2.step(dt, this.p1);
      this.input.endFrame();
      return;
    }

    // 1. P1 input, then P2 input. 2. Physics. 3. Attacks. 4. Projectiles. 5. Timer.
    const i1 = this.input.readPlayer(KEYS_P1);
    const i2 = this.input.readPlayer(KEYS_P2);
    this.applyInput(this.p1, i1, this.p2);
    this.applyInput(this.p2, i2, this.p1);
    this.p1.step(dt, this.p2);
    this.p2.step(dt, this.p1);
    this.separateFighters();
    this.resolveAttacks();
    this.updateProjectiles(dt);

    if (this.timer > 0) this.timer = Math.max(0, this.timer - dt);
    if (this.timer <= 0) {
      this.roundWinner = this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? 'p1' : 'p2';
      if (this.roundWinner === null) {
        // A draw: replay the round, nobody takes a pip.
        this.startRound();
      } else {
        this.beginRoundEnd(this.roundWinner);
      }
    }
    this.input.endFrame();
  }

  /** Bodies cannot pass through each other on the ground; a jumping fighter can cross over. */
  separateFighters() {
    const a = this.p1;
    const b = this.p2;
    const overlap = a.width / 2 + b.width / 2 - Math.abs(a.x - b.x);
    if (overlap <= 0 || Math.abs(a.y - b.y) >= 80) return;
    const dir = a.x <= b.x ? -1 : 1;
    a.x = Math.max(ARENA.minX + a.width / 2, Math.min(ARENA.maxX - a.width / 2, a.x + dir * overlap / 2));
    b.x = Math.max(ARENA.minX + b.width / 2, Math.min(ARENA.maxX - b.width / 2, b.x - dir * overlap / 2));
  }

  /** Fire the projectile when a special reaches its active frame. */
  fireSpecial(fighter) {
    const y = ARENA.groundY - PHYSICS.projectileY;
    this.projectiles.push({
      x: fighter.x + fighter.facing * (fighter.width / 2 + 20),
      y,
      vx: fighter.facing * PHYSICS.projectileSpeed,
      owner: fighter.kind,
      color: fighter.def.color,
      radius: PHYSICS.projectileRadius,
    });
  }

  resolveAttacks() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.state !== STATE_ATTACK || !attacker.move) continue;
      const spec = MOVES[attacker.move];
      // The special fires its projectile on its first active frame.
      if (attacker.move === 'special' && attacker.moveFrame === spec.startup && !attacker.attackHasHit) {
        attacker.attackHasHit = true;
        this.fireSpecial(attacker);
        continue;
      }
      if (attacker.attackHasHit) continue;
      const box = attacker.attackHitbox();
      if (!box) continue;
      if (!overlaps(box, defender.hurtbox())) continue;
      attacker.attackHasHit = true;
      this.landHit(attacker, defender, spec);
    }
  }

  landHit(attacker, defender, spec) {
    const blocked = defender.isBlocking(attacker);
    const result = defender.takeHit(spec, attacker.facing, blocked);
    defender.setStun(spec.stun);
    const box = defender.hurtbox();
    const hx = attacker.facing === 1 ? box.left : box.right;
    const hy = (box.top + box.bottom) / 2;
    if (result === 'blocked') {
      this.sounds.block();
      this.spawnSparks(hx, hy, '#cfe8ff', 8);
      this.hitstop = 2;
    } else {
      if (spec === MOVES.heavy) this.sounds.heavyHit();
      else if (spec === MOVES.special) this.sounds.projectileHit();
      else this.sounds.lightHit();
      this.spawnSparks(hx, hy, defender.def.spark, attacker.move === 'heavy' ? 22 : 12);
      this.hitstop = spec.hitstop;
      if (spec.shake > 0) this.shake = spec.shake;
    }
    if (defender.hp <= 0 && defender.state === STATE_KO) this.beginKO(defender);
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      const target = p.owner === 'ember' ? this.p2 : this.p1;
      const hit = overlaps(
        { left: p.x - p.radius, right: p.x + p.radius, top: p.y - p.radius, bottom: p.y + p.radius },
        target.hurtbox(),
      );
      if (hit && target.state !== STATE_KO) {
        this.landHit(p.owner === 'ember' ? this.p1 : this.p2, target, MOVES.special);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.x < -40 || p.x > ARENA.width + 40) this.projectiles.splice(i, 1);
    }
  }

  beginKO(loser) {
    if (this.koPhase) return;
    this.koPhase = 'slow';
    this.koTime = 0;
    this.roundWinner = loser === this.p1 ? 'p2' : 'p1';
    const winner = this.roundWinner === 'p1' ? this.p1 : this.p2;
    winner.state = STATE_WIN;
    winner.stateFrame = 0;
    winner.vx = 0;
    this.sounds.ko();
    this.shake = 10;
    const box = loser.hurtbox();
    this.spawnSparks((box.left + box.right) / 2, (box.top + box.bottom) / 2, loser.def.spark, 30);
  }

  beginRoundEnd(winnerKey) {
    this.roundWinner = winnerKey;
    const winner = winnerKey === 'p1' ? this.p1 : this.p2;
    winner.state = STATE_WIN;
    winner.stateFrame = 0;
    this.banner = 'round';
    this.bannerTime = 0;
    this.finishRoundSoon();
  }

  finishRoundSoon() {
    // A time win skips the slow motion: go straight to the round end screen.
    this.finishRound();
  }

  finishRound() {
    if (this.roundWinner) {
      const winner = this.roundWinner === 'p1' ? this.p1 : this.p2;
      winner.wins += 1;
    }
    this.koPhase = null;
    if (this.p1.wins >= ROUND.winsToTakeMatch || this.p2.wins >= ROUND.winsToTakeMatch) {
      this.matchWinner = this.p1.wins >= ROUND.winsToTakeMatch ? 'p1' : 'p2';
      this.banner = 'match';
      this.bannerTime = 0;
      this.screen = SCREEN_MATCH_END;
    } else {
      this.banner = 'round';
      this.bannerTime = 0;
      this.screen = SCREEN_ROUND_END;
    }
  }

  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 120 + this.rng() * 420;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: 0.35 + this.rng() * 0.25,
        maxLife: 0.6,
        color,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > ARENA.groundY + 4) this.particles.splice(i, 1);
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
    }
    drawBackground(ctx, this.time);
    if (this.screen === SCREEN_TITLE) {
      drawTitle(ctx, this, this.time);
    } else {
      for (const p of this.projectiles) drawProjectile(ctx, p);
      drawFighter(ctx, this.p1, this.time);
      drawFighter(ctx, this.p2, this.time);
      drawParticles(ctx, this.particles);
      drawHUD(ctx, this);
      drawBanner(ctx, this);
    }
    ctx.restore();
  }
}

/** Boot the game on the page's canvas. With ?shot=, stage that scene and draw one
 *  frame instead of running the live loop, so a screenshot is reproducible. */
export function boot() {
  const canvas = document.getElementById('game');
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
  const game = new Game(canvas);
  window.__game = game;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    game.reseed(Number(params.get('seed') || 7));
    stageShot(shot, game);
    game.draw();
    return game;
  }
  game.start();
  return game;
}

boot();
