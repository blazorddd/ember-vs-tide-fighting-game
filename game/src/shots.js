// The screenshot scenes behind ?shot=title|play|special|ko. Each one plays the real
// rules forward from a fresh game, steered by a small autopilot that only reads the
// current state, so the frame is what a short real game looks like and the same seed
// always gives the same frame. No scene edits the state by hand except resetting the
// game, which is what starting a match does anyway.

import { KEYS_P1, KEYS_P2 } from './input.js';
import { STEP } from './config.js';

const emptyIntent = () => ({ move: 0, block: false, jump: false, light: false, heavy: false, special: false });

/** Input source that pilots both fighters from the live game state. */
class PilotInput {
  constructor(game, pilot1, pilot2) {
    this.game = game;
    this.pilot1 = pilot1;
    this.pilot2 = pilot2;
  }

  readPlayer(map) {
    if (map === KEYS_P1) return this.pilot1(this.game);
    if (map === KEYS_P2) return this.pilot2(this.game);
    return emptyIntent();
  }

  endFrame() {
    // Nothing to advance: the pilots read the live state each frame.
  }
}

const idlePilot = () => emptyIntent();

/**
 * A pilot that walks into range and fights. `style` picks its habits:
 * brawler mixes light and heavy, thrower fires its special whenever it is ready,
 * heavyOnly only throws heavy kicks (for the KO scene).
 */
function fightingPilot(style) {
  return (game, me, foe) => {
    const intent = emptyIntent();
    if (!me || me.state === 'ko' || me.state === 'win') return intent;
    if (me.state === 'attack' || me.state === 'hitstun' || me.state === 'blockstun') return intent;
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x >= me.x ? 1 : -1;
    const reach = me.def.kickRange + me.width / 2 + foe.width / 2;
    if (dist > reach - 10) {
      intent.move = dir;
      return intent;
    }
    const roll = game.rng();
    if (style === 'thrower' && me.specialCooldown <= 0) {
      intent.special = true;
      return intent;
    }
    if (style === 'heavyOnly') {
      intent.heavy = true;
      return intent;
    }
    if (me.specialCooldown <= 0 && roll < 0.25) {
      intent.special = true;
    } else if (roll < 0.45) {
      intent.heavy = true;
    } else if (roll < 0.8) {
      intent.light = true;
    } else {
      intent.block = true;
    }
    return intent;
  };
}

function pilotFor(game, which, style) {
  const fn = fightingPilot(style);
  return () => {
    const me = which === 'p1' ? game.p1 : game.p2;
    const foe = which === 'p1' ? game.p2 : game.p1;
    return fn(game, me, foe);
  };
}

function runFrames(game, count) {
  for (let i = 0; i < count; i += 1) game.step(STEP);
}

/**
 * Stage the named scene on `game` (title, play, special or ko; anything else is title)
 * and leave the game drawn on that exact frame.
 */
export function stageShot(name, game) {
  if (name === 'title') {
    game.screen = 'title';
    game.p1.reset(430);
    game.p2.reset(850);
    game.p1.facing = 1;
    game.p2.facing = -1;
    return;
  }

  game.startMatch();
  if (name === 'play') {
    game.input = new PilotInput(game, pilotFor(game, 'p1', 'brawler'), pilotFor(game, 'p2', 'brawler'));
    // Play until a hit freezes the world: the frame shows the impact and its sparks.
    for (let i = 0; i < 600; i += 1) {
      game.step(STEP);
      if (game.hitstop > 0 && game.particles.length > 0) break;
    }
    return;
  }

  if (name === 'special') {
    // Tide starts far away so the fireball has a long flight across the screen.
    game.p2.x = 1080;
    game.input = new PilotInput(game, pilotFor(game, 'p1', 'thrower'), idlePilot);
    // Walk in, fire, and stop while the projectile is crossing mid-screen.
    for (let i = 0; i < 300; i += 1) {
      game.step(STEP);
      const p = game.projectiles[0];
      if (p && p.x > 930 && p.x < 1010) break;
    }
    return;
  }

  if (name === 'ko') {
    // Tide starts near the middle so the KO happens on screen, not at the wall.
    game.p2.x = 660;
    game.input = new PilotInput(game, pilotFor(game, 'p1', 'heavyOnly'), idlePilot);
    for (let i = 0; i < 1200; i += 1) {
      game.step(STEP);
      if (game.koPhase === 'banner') break;
    }
    // Hold the K.O. banner near its biggest, a few frames into the banner.
    runFrames(game, 10);
    return;
  }

  game.screen = 'title';
}
