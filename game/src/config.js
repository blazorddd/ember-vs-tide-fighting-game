// Constants for Ember vs Tide: arena, fighters, moves, timing. One place, one job:
// every number the rules use lives here so GAME.md and the code never drift apart.

export const STEP = 1 / 60;

export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 600,
  minX: 40,
  maxX: 1240,
};

export const ROUND = {
  health: 100,
  timeSeconds: 60,
  winsToTakeMatch: 2,
  koSlowSeconds: 0.35,
  koSlowScale: 0.25,
  bannerSeconds: 1.6,
};

// A move: frames at 60 Hz, damage, reach in px from the attacker's front edge,
// hitstop in frames, knockback in px/s, and how long the hurt fighter is stunned.
export const MOVES = {
  light: { startup: 4, active: 3, recovery: 8, damage: 5, range: 0, hitstop: 3, push: 90, stun: 10, shake: 0 },
  heavy: { startup: 12, active: 4, recovery: 18, damage: 12, range: 0, hitstop: 6, push: 260, stun: 16, shake: 7 },
  special: { startup: 10, active: 1, recovery: 14, damage: 8, range: 0, hitstop: 4, push: 140, stun: 12, shake: 3 },
};

// Range is per fighter: Ember is faster with shorter reach, Tide slower with longer.
export const FIGHTER_DEFS = {
  ember: {
    name: 'EMBER',
    fullName: 'Ember, Spirit of Fire',
    width: 58,
    height: 148,
    walkSpeed: 330,
    jabRange: 66,
    kickRange: 100,
    color: '#ff5a1f',
    dark: '#c22e00',
    glow: '#ffb347',
    spark: '#ffcf5c',
  },
  tide: {
    name: 'TIDE',
    fullName: 'Tide, Spirit of Water',
    width: 66,
    height: 152,
    walkSpeed: 265,
    jabRange: 80,
    kickRange: 122,
    color: '#1fb6d6',
    dark: '#0b6f8f',
    glow: '#7fe3f5',
    spark: '#a5ecff',
  },
};

export const PHYSICS = {
  gravity: 2100,
  jumpVelocity: 760,
  projectileSpeed: 560,
  projectileRadius: 14,
  projectileY: 96, // height above the ground the projectile flies at
  specialCooldownSeconds: 3,
  chipDamage: 1,
  blockstunFrames: 10,
};

// Fire meeting water: both projectiles are spent and leave steam. Neither fighter
// takes damage from the clash itself; the steam, the flash and the shove are the
// whole effect, and the two specials are gone so both must wait out their cooldown.
export const CLASH = {
  steamParticles: 32,
  flashSeconds: 0.25, // how long the white burst at the clash point lasts
  pushback: 220, // px/s, decaying, shoves both fighters away from the clash
  hitstop: 2, // frames the world freezes while the steam bursts
  shake: 3, // px screen shake
};
