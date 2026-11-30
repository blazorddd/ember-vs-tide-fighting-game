// One fighter: its state, its moves, its hitbox and the damage it takes.
// No drawing here, no input here, only the rules from GAME.md.

import { ARENA, FIGHTER_DEFS, MOVES, PHYSICS, ROUND } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_BLOCK = 'block';
export const STATE_ATTACK = 'attack';
export const STATE_HITSTUN = 'hitstun';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class Fighter {
  constructor(kind, x) {
    this.kind = kind;
    this.def = FIGHTER_DEFS[kind];
    this.name = this.def.name;
    this.x = x; // centre
    this.y = ARENA.groundY; // feet
    this.vx = 0;
    this.vy = 0;
    this.facing = kind === 'ember' ? 1 : -1;
    this.hp = ROUND.health;
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.move = null; // 'light' | 'heavy' | 'special'
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.specialCooldown = 0;
    this.wins = 0;
    this.flash = 0; // frames of white hit flash left
    this.walkCycle = 0;
    this.pushVx = 0; // decaying sideways shove (the elemental clash pushes both fighters)
  }

  reset(x) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.kind === 'ember' ? 1 : -1;
    this.hp = ROUND.health;
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.specialCooldown = 0;
    this.flash = 0;
    this.pushVx = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  get busy() {
    return this.state === STATE_ATTACK || this.state === STATE_HITSTUN ||
      this.state === STATE_BLOCKSTUN || this.state === STATE_KO || this.state === STATE_WIN;
  }

  /** Hurtbox: feet to head, centred on x. */
  hurtbox() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  /** Attack hitbox while the current move is in its active frames, else null. */
  attackHitbox() {
    if (this.state !== STATE_ATTACK || !this.move) return null;
    const spec = MOVES[this.move];
    if (this.moveFrame < spec.startup || this.moveFrame >= spec.startup + spec.active) return null;
    const range = this.move === 'light' ? this.def.jabRange : this.def.kickRange;
    const front = this.x + this.facing * (this.width / 2);
    const top = this.move === 'light' ? this.y - this.height + 42 : this.y - 78;
    const bottom = this.move === 'light' ? this.y - this.height + 78 : this.y - 30;
    return {
      left: Math.min(front, front + this.facing * range),
      right: Math.max(front, front + this.facing * range),
      top,
      bottom,
    };
  }

  startAttack(move) {
    if (this.busy || !this.onGround) return false;
    if (move === 'special' && this.specialCooldown > 0) return false;
    this.state = STATE_ATTACK;
    this.stateFrame = 0;
    this.move = move;
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.vx = 0;
    if (move === 'special') this.specialCooldown = PHYSICS.specialCooldownSeconds;
    return true;
  }

  startBlock() {
    if (this.busy || !this.onGround) return false;
    this.state = STATE_BLOCK;
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  jump() {
    if (this.busy || !this.onGround) return false;
    this.vy = -PHYSICS.jumpVelocity;
    this.onGround = false;
    this.state = STATE_JUMP;
    this.stateFrame = 0;
    return true;
  }

  walk(direction) {
    if (this.busy || !this.onGround) return false;
    this.state = STATE_WALK;
    this.vx = direction * this.def.walkSpeed;
    this.walkCycle += 1;
    return true;
  }

  idle() {
    if (this.state === STATE_WALK || this.state === STATE_IDLE || this.state === STATE_BLOCK) {
      this.state = STATE_IDLE;
      this.vx = 0;
    }
  }

  /** A hit lands. Returns 'hit' or 'blocked'. Sets stun, knockback, flash. */
  takeHit(spec, attackerFacing, blocked) {
    if (this.state === STATE_KO) return 'hit';
    if (blocked) {
      this.hp = Math.max(0, this.hp - PHYSICS.chipDamage);
      this.vx = attackerFacing * 60;
      if (this.hp <= 0) {
        this.state = STATE_KO;
        this.stateFrame = 0;
        this.vy = -260;
        this.onGround = false;
        return 'hit';
      }
      this.state = STATE_BLOCKSTUN;
      this.stateFrame = 0;
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - spec.damage);
    this.flash = 5;
    this.vx = attackerFacing * spec.push;
    if (this.hp <= 0) {
      this.state = STATE_KO;
      this.stateFrame = 0;
      this.vy = -260;
      this.onGround = false;
      return 'hit';
    }
    this.state = STATE_HITSTUN;
    this.stateFrame = 0;
    return 'hit';
  }

  isBlocking(opponent) {
    return this.state === STATE_BLOCK && this.onGround &&
      Math.sign(opponent.x - this.x) === this.facing;
  }

  /** One fixed step of the fighter's own state machine. */
  step(dt, opponent) {
    this.stateFrame += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);

    if (this.state === STATE_ATTACK && this.move) {
      this.moveFrame += 1;
      const spec = MOVES[this.move];
      if (this.moveFrame >= spec.startup + spec.active + spec.recovery) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
        this.move = null;
      }
    } else if (this.state === STATE_HITSTUN) {
      const stun = this._lastStun ?? 10;
      if (this.stateFrame >= stun) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
        this.vx = 0;
      }
    } else if (this.state === STATE_BLOCKSTUN) {
      if (this.stateFrame >= PHYSICS.blockstunFrames) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
        this.vx = 0;
      }
    }

    // Facing: idle or walking fighters always face the opponent.
    if ((this.state === STATE_IDLE || this.state === STATE_WALK) && opponent) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // Physics: gravity, then move, then clamp to the arena and the ground.
    if (!this.onGround || this.state === STATE_KO) {
      this.vy += PHYSICS.gravity * dt;
    }
    this.x += this.vx * dt;
    if (this.pushVx !== 0) {
      this.x += this.pushVx * dt;
      this.pushVx *= 0.86;
      if (Math.abs(this.pushVx) < 5) this.pushVx = 0;
    }
    this.y += this.vy * dt;
    if (this.state === STATE_HITSTUN || this.state === STATE_BLOCKSTUN || this.state === STATE_KO) {
      this.vx *= 0.86; // friction while sliding back from a hit, or after a KO
    }
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === STATE_JUMP) {
        this.state = STATE_IDLE;
        this.stateFrame = 0;
      }
    }
    this.x = clamp(this.x, ARENA.minX + this.width / 2, ARENA.maxX - this.width / 2);
  }

  /** Shove the fighter sideways (the elemental clash pushes both fighters apart). */
  shove(direction, speed) {
    // A downed or celebrating fighter is not shoved: the clash cannot happen
    // while a round is ending, and this guard keeps it that way if it ever could.
    if (this.state === STATE_KO || this.state === STATE_WIN) return;
    this.pushVx = direction * speed;
  }

  /** Remember how long the current stun lasts (set by the game when a hit lands). */
  setStun(frames) {
    this._lastStun = frames;
  }
}
