// Drawing: the floating island stage, the two vector fighters, projectiles, sparks,
// the HUD and the title / round / match screens. Drawing only reads the game state;
// it never writes it. No images, no fonts from the network: system fonts only.

import { ARENA, ROUND } from './config.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_HITSTUN, STATE_KO, STATE_WIN } from './fighter.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The stage: dusk gradient sky, far mountains, the floating island and its ground. */
export function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1a1033');
  sky.addColorStop(0.45, '#3d1e4d');
  sky.addColorStop(0.75, '#7a2e3d');
  sky.addColorStop(1, '#2a1420');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Sun low over the mountains.
  const sun = ctx.createRadialGradient(640, 430, 8, 640, 430, 190);
  sun.addColorStop(0, 'rgba(255, 196, 110, 0.9)');
  sun.addColorStop(0.35, 'rgba(255, 140, 80, 0.45)');
  sun.addColorStop(1, 'rgba(255, 140, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 170, 520, 520);

  // Far mountains, two ridges.
  ctx.fillStyle = '#2c1a3e';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(140, 420); ctx.lineTo(300, 520); ctx.lineTo(470, 380);
  ctx.lineTo(640, 540); ctx.lineTo(820, 400); ctx.lineTo(990, 530);
  ctx.lineTo(1140, 430); ctx.lineTo(1280, 540); ctx.lineTo(1280, 600);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241530';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(200, 490); ctx.lineTo(380, 560); ctx.lineTo(560, 470);
  ctx.lineTo(760, 570); ctx.lineTo(950, 480); ctx.lineTo(1120, 560);
  ctx.lineTo(1280, 500); ctx.lineTo(1280, 600);
  ctx.closePath(); ctx.fill();

  // Drifting embers and motes in the air.
  ctx.fillStyle = 'rgba(255, 180, 90, 0.5)';
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 173 + time * 12) % 1300) - 10;
    const y = 120 + ((i * 97) % 380) + Math.sin(time * 0.7 + i) * 8;
    ctx.fillRect(x, y, 3, 3);
  }

  // The floating island: rock underside, grassy top, soft shadow below.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(640, 668, 560, 26, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#4a2c1a';
  ctx.beginPath();
  ctx.moveTo(60, 600);
  ctx.lineTo(1220, 600);
  ctx.lineTo(1150, 660); ctx.lineTo(1040, 700); ctx.lineTo(900, 668);
  ctx.lineTo(760, 706); ctx.lineTo(620, 672); ctx.lineTo(480, 700);
  ctx.lineTo(340, 666); ctx.lineTo(200, 694); ctx.lineTo(120, 652);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d3a22';
  ctx.beginPath();
  ctx.moveTo(60, 600);
  ctx.lineTo(1220, 600);
  ctx.lineTo(1150, 660); ctx.lineTo(1040, 700); ctx.lineTo(900, 668);
  ctx.lineTo(760, 706); ctx.lineTo(620, 672); ctx.lineTo(480, 700);
  ctx.lineTo(340, 666); ctx.lineTo(200, 694); ctx.lineTo(120, 652);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f6b2f';
  ctx.fillRect(60, 592, 1160, 10);
  ctx.fillStyle = '#5da244';
  ctx.fillRect(60, 592, 1160, 4);
  // Arena edge markers.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(40, 588, 4, 14);
  ctx.fillRect(1236, 588, 4, 14);
}

/** One fighter, drawn from vector shapes. Origin at the feet, facing right after the flip. */
export function drawFighter(ctx, f, time) {
  const d = f.def;
  const body = f.kind === 'ember' ? '#b23a0e' : '#0e6f8f';
  const bodyDark = f.kind === 'ember' ? '#7a2204' : '#0a4a61';
  const accent = d.glow;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === STATE_KO) {
    ctx.rotate(-f.facing * 1.45);
    ctx.translate(0, -6);
  } else {
    ctx.scale(f.facing, 1);
  }

  // Aura glow behind the fighter.
  const aura = ctx.createRadialGradient(0, -75, 6, 0, -75, 95);
  aura.addColorStop(0, d.color + '55');
  aura.addColorStop(1, d.color + '00');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -75, 95, 0, TAU);
  ctx.fill();

  const walking = f.state === 'walk';
  const swing = walking ? Math.sin(f.walkCycle * 0.55) * 10 : 0;
  const crouch = f.state === STATE_BLOCK ? 8 : 0;
  const airborne = !f.onGround;

  // Legs.
  ctx.fillStyle = bodyDark;
  ctx.beginPath();
  ctx.moveTo(-14, -72 + crouch);
  ctx.lineTo(-20 + swing, 0);
  ctx.lineTo(-8 + swing, 0);
  ctx.lineTo(-2, -70 + crouch);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -72 + crouch);
  ctx.lineTo(10 - swing, airborne ? -14 : 0);
  ctx.lineTo(22 - swing, airborne ? -14 : 0);
  ctx.lineTo(16, -70 + crouch);
  ctx.closePath(); ctx.fill();

  // Heavy kick: the front leg shoots out.
  const attacking = f.state === STATE_ATTACK && f.move;
  if (attacking && f.move === 'heavy' && f.moveFrame >= 12 && f.moveFrame < 16) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(8, -78);
    ctx.lineTo(78, -58);
    ctx.lineTo(78, -44);
    ctx.lineTo(6, -62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(82, -51, 9, 0, TAU);
    ctx.fill();
  }

  // Torso: Ember sharp and angular, Tide round and flowing.
  ctx.fillStyle = body;
  if (f.kind === 'ember') {
    ctx.beginPath();
    ctx.moveTo(-20, -72 + crouch);
    ctx.lineTo(-26, -128);
    ctx.lineTo(-8, -142 + crouch);
    ctx.lineTo(10, -138 + crouch);
    ctx.lineTo(24, -124);
    ctx.lineTo(18, -72 + crouch);
    ctx.closePath(); ctx.fill();
    // Flame spikes on the shoulders.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-26, -128); ctx.lineTo(-34, -146); ctx.lineTo(-18, -134);
    ctx.moveTo(24, -124); ctx.lineTo(34, -142); ctx.lineTo(18, -130);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-22, -72 + crouch);
    ctx.quadraticCurveTo(-30, -110, -16, -136 + crouch);
    ctx.quadraticCurveTo(0, -146 + crouch, 16, -136 + crouch);
    ctx.quadraticCurveTo(30, -110, 22, -72 + crouch);
    ctx.closePath(); ctx.fill();
    // Flowing water sash.
    ctx.strokeStyle = d.glow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, -96 + crouch);
    ctx.quadraticCurveTo(0, -84 + crouch, 24, -98 + crouch);
    ctx.stroke();
  }

  // Back arm.
  ctx.strokeStyle = bodyDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -124 + crouch);
  ctx.lineTo(-22, -92 + crouch);
  ctx.stroke();

  // Front arm: punch extends it, the special casts with it, block guards with it,
  // win raises it.
  ctx.strokeStyle = body;
  ctx.lineWidth = 12;
  const armY = -122 + crouch;
  if (attacking && f.move === 'light' && f.moveFrame >= 4 && f.moveFrame < 7) {
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(58, armY + 6);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(62, armY + 6, 9, 0, TAU);
    ctx.fill();
  } else if (attacking && f.move === 'special') {
    // Casting: the arm reaches forward with the element glowing at the hand.
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(52, armY + 2);
    ctx.stroke();
    const glow = ctx.createRadialGradient(56, armY + 2, 2, 56, armY + 2, 20);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, accent);
    glow.addColorStop(1, accent + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(56, armY + 2, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(56, armY + 2, 8, 0, TAU);
    ctx.fill();
  } else if (f.state === STATE_WIN) {
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(26, -168);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(28, -172, 9, 0, TAU);
    ctx.fill();
  } else if (f.state === STATE_BLOCK || f.state === 'blockstun') {
    ctx.beginPath();
    ctx.moveTo(8, armY);
    ctx.lineTo(34, -104 + crouch);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(38, -100 + crouch, 20, -1.2, 1.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(24, -92 + crouch);
    ctx.stroke();
  }

  // Head.
  ctx.fillStyle = f.kind === 'ember' ? '#e8500f' : '#17a2c4';
  ctx.beginPath();
  ctx.arc(2, -158 + crouch, 20, 0, TAU);
  ctx.fill();
  // Crest: Ember's flame, Tide's wave.
  if (f.kind === 'ember') {
    ctx.fillStyle = '#ffc23d';
    ctx.beginPath();
    ctx.moveTo(-14, -170 + crouch);
    ctx.lineTo(-6, -196 + crouch);
    ctx.lineTo(0, -176 + crouch);
    ctx.lineTo(8, -198 + crouch);
    ctx.lineTo(14, -172 + crouch);
    ctx.lineTo(18, -166 + crouch);
    ctx.lineTo(2, -160 + crouch);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#8fe6f7';
    ctx.beginPath();
    ctx.moveTo(-16, -168 + crouch);
    ctx.quadraticCurveTo(-8, -186 + crouch, 0, -172 + crouch);
    ctx.quadraticCurveTo(8, -188 + crouch, 16, -170 + crouch);
    ctx.quadraticCurveTo(8, -162 + crouch, 0, -166 + crouch);
    ctx.quadraticCurveTo(-8, -160 + crouch, -16, -168 + crouch);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -146 + crouch, 4, 0, TAU);
    ctx.fill();
  }
  // Eye.
  if (f.state === STATE_KO) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -164 + crouch); ctx.lineTo(16, -156 + crouch);
    ctx.moveTo(16, -164 + crouch); ctx.lineTo(8, -156 + crouch);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(10, -160 + crouch, 4.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(12, -160 + crouch, 2.2, 0, TAU);
    ctx.fill();
  }

  // Hit flash: white overlay while the fighter is flashing.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(2, -158 + crouch, 21, 0, TAU);
    ctx.fill();
    ctx.fillRect(-26, -142 + crouch, 52, 72);
    ctx.globalAlpha = 1;
  }
  // Blockstun wobble: a small star.
  if (f.state === 'blockstun') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('*', 26, -170 + crouch);
  }
  ctx.restore();

  // Special cooldown ring under the fighter.
  if (f.specialCooldown > 0 && f.state !== STATE_KO) {
    const p = 1 - f.specialCooldown / 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y + 14, 12, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = d.glow;
    ctx.beginPath();
    ctx.arc(f.x, f.y + 14, 12, -Math.PI / 2, -Math.PI / 2 + p * TAU);
    ctx.stroke();
  }
}

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 10);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, p.color);
  grad.addColorStop(1, p.color + '00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 10, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, TAU);
  ctx.fill();
  // Trail.
  ctx.fillStyle = p.color + '66';
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-p.vx * 0.02 * i, 0, p.radius - i * 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'steam') {
      // Steam: big soft pale puffs that grow fainter as they rise.
      ctx.globalAlpha = alpha * 0.75;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size ?? 10, 0, TAU);
      ctx.fill();
      continue;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, ghostFrac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 6); ctx.stroke();
  const ghostW = Math.max(0, w * ghostFrac);
  const hpW = Math.max(0, w * frac);
  ctx.fillStyle = '#ffe9a8';
  if (flip) ctx.fillRect(x + w - ghostW, y + 2, ghostW, h - 4);
  else ctx.fillRect(x, y + 2, ghostW, h - 4);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - hpW, y + 2, hpW, h - 4);
  else ctx.fillRect(x, y + 2, hpW, h - 4);
}

export function drawHUD(ctx, game) {
  const barW = 480;
  const barH = 26;
  const y = 26;
  // Names.
  ctx.font = 'bold 22px sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffb347';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER', 44, y - 6);
  ctx.fillStyle = '#7fe3f5';
  ctx.textAlign = 'right';
  ctx.fillText('TIDE', 1236, y - 6);
  // Health bars, draining toward the centre.
  healthBar(ctx, 40, y, barW, barH, game.p1.hp / ROUND.health, game.p1Ghost / ROUND.health, '#ff5a1f', false);
  healthBar(ctx, 760, y, barW, barH, game.p2.hp / ROUND.health, game.p2Ghost / ROUND.health, '#1fb6d6', true);
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.beginPath();
  ctx.arc(640, y + 13, 30, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, y + 13, 30, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = game.timer <= 10 ? '#ff5a4d' : '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(game.timer)), 640, y + 24);
  // Round pips under each name.
  for (let i = 0; i < ROUND.winsToTakeMatch; i += 1) {
    ctx.fillStyle = i < game.p1.wins ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, y + 44, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = i < game.p2.wins ? '#7fe3f5' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, y + 44, 8, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ROUND ' + game.round, 44, y + 72);
  ctx.textAlign = 'right';
  ctx.fillText('FIRST TO ' + ROUND.winsToTakeMatch, 1236, y + 72);
  // Special hints: READY when the move is up, otherwise the seconds left.
  // The cooldown is a number, never "...", so the line can never read as cut off.
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = game.p1.specialCooldown <= 0 ? '#ffb347' : 'rgba(255,255,255,0.4)';
  ctx.fillText(
    'H: FIREBALL ' + (game.p1.specialCooldown <= 0 ? 'READY' : Math.ceil(game.p1.specialCooldown) + 's'),
    44, y + 94,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = game.p2.specialCooldown <= 0 ? '#7fe3f5' : 'rgba(255,255,255,0.4)';
  ctx.fillText(
    ';: WAVE ' + (game.p2.specialCooldown <= 0 ? 'READY' : Math.ceil(game.p2.specialCooldown) + 's'),
    1236, y + 94,
  );
}

function bigText(ctx, text, x, y, size, color, stroke = '#000') {
  ctx.font = '900 ' + size + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  bigText(ctx, 'EMBER vs TIDE', 640, 150, 84, '#ffd76a');
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('A two-player fighting game on one screen', 640, 196);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Best of 3 rounds  -  first to 2 round wins takes the match', 640, 228);

  // The two spirits face each other under the title.
  const p1 = game.p1;
  const p2 = game.p2;
  const saveX1 = p1.x; const saveX2 = p2.x;
  p1.x = 430; p2.x = 850;
  p1.facing = 1; p2.facing = -1;
  drawFighter(ctx, p1, time);
  drawFighter(ctx, p2, time);
  p1.x = saveX1; p2.x = saveX2;

  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER', 430, 500);
  ctx.fillStyle = '#7fe3f5';
  ctx.fillText('TIDE', 850, 500);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Fast, short reach', 430, 526);
  ctx.fillText('Slow, long reach', 850, 526);

  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 580);
  ctx.globalAlpha = 1;

  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('P1 Ember:  A/D move   W jump   S block   F punch   G kick   H fireball', 640, 640);
  ctx.fillText('P2 Tide:   Arrows move/jump/block   K punch   L kick   ; wave        M mute', 640, 664);
  ctx.fillText('Block holds back chip damage. Jump over fireballs and waves. First to 2 rounds wins.', 640, 688);
}

export function drawBanner(ctx, game) {
  if (game.banner === 'ko') {
    const scale = 1 + 0.25 * Math.max(0, 1 - game.bannerTime * 3);
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    bigText(ctx, 'K.O.!', 0, 0, 110, '#ff3b2d');
    ctx.restore();
  } else if (game.banner === 'round') {
    const winner = game.roundWinner === 'p1' ? 'EMBER' : 'TIDE';
    const color = game.roundWinner === 'p1' ? '#ffb347' : '#7fe3f5';
    bigText(ctx, winner + ' TAKES THE ROUND', 640, 300, 56, color);
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press Enter for the next round', 640, 350);
  } else if (game.banner === 'match') {
    const winner = game.matchWinner === 'p1' ? 'EMBER' : 'TIDE';
    const color = game.matchWinner === 'p1' ? '#ffb347' : '#7fe3f5';
    bigText(ctx, winner + ' WINS THE MATCH', 640, 280, 64, color);
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press Enter to return to the title screen', 640, 340);
  } else if (game.banner === 'fight') {
    const scale = 1 + 0.3 * Math.max(0, 1 - game.bannerTime * 4);
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    bigText(ctx, 'FIGHT!', 0, 0, 90, '#ffd76a');
    ctx.restore();
  }
}
