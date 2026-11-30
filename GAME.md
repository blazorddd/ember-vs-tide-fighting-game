# Ember vs Tide: behavior spec

Original: a two-player fighting game built for this entry. No original game is ported;
the spec format follows rea-games (erkamyaman/rea-games), whose Paddles GAME.md is the
model for how a behavior spec is written: constants, order of operations in one frame,
keys and states, quirks. The game itself is original: Ember (fire spirit) versus Tide
(water spirit), drawn from vector shapes in code, no copied names, characters, art or
music.

## What is played

Two fighters on one floating island, one screen, keyboard only. Player 1 (Ember) uses
the left side of the keyboard, Player 2 (Tide) the right side, the same split Paddles
uses (left keys for the left player, right keys for the right player). Health 100 per
round, timer 60 seconds, best of 3 rounds, first to 2 round wins takes the match.

## State that is compared

A recorded state is:

```
{screen: title | fight | roundEnd | matchEnd, timer, round, wins: [p1, p2],
 p1: {x, y, vx, vy, hp, facing, state, stateFrame, cooldown, onGround},
 p2: {...},
 projectiles: [{x, y, vx, owner}],
 particles: count only}
```

Numbers are compared exactly at 60 Hz steps.

## Constants

| | |
|---|---|
| arena | canvas 1280 x 720; ground top at y = 600; fighters stand on the ground, x in [40, 1240] |
| Ember | width 58, height 148; walk speed 330 px/s; jab range 66, kick range 100 |
| Tide | width 66, height 152; walk speed 265 px/s; jab range 80, kick range 122 |
| gravity | 2100 px/s^2; jump velocity 760 px/s (jump height about 137 px) |
| health | 100 per round; timer 60 s; win the round by KO or by more health at time |
| match | best of 3; first to 2 round wins |
| light punch | startup 4 frames, active 3, recovery 8; damage 5; hitstop 3 frames; pushback 90 px/s |
| heavy kick | startup 12 frames, active 4, recovery 18; damage 12; hitstop 6 frames; pushback 260 px/s; screen shake 7 px |
| special | startup 10 frames, active 1 (fires projectile), recovery 14; damage 8; cooldown 3 s; projectile speed 560 px/s, radius 14, flies at chest height |
| clash (fire meets water) | a fireball and a wave that touch spend each other: both projectiles are removed, a steam burst of 26 pale puffs, a white flash for 0.18 s, hitstop 2 frames, screen shake 3 px, and both fighters are shoved 170 px/s away from the clash point (decaying); neither fighter takes damage from the clash itself |
| block | hold to block; blocked hit takes 1 chip damage and 10 frames blockstun; cannot move while blocking |
| hitstun | light 10 frames, heavy 16 frames, special 12 frames |
| KO | slow motion 0.35 s of game time at 0.25 speed (1.4 s real), then K.O. banner, winner pose, round ends |
| hitstop | the whole world freezes for the hitstop frames, then play resumes |

## Randomness

None in the rules. Particles use a seeded generator (mulberry32, seed fixed per
screenshot scene), so a staged scene always renders the same frame.

## Order of operations in one step

The loop is a fixed 60 Hz step: `update(1/60)`, then draw. No cap on accumulated time
is needed because the step is fixed; rendering interpolates nothing.

`update(dt)` while the screen is `fight`:

1. Player 1 input, then Player 2 input: each held key sets a move intent; each newly
   pressed attack key queues one attack. Inputs are read in this order every frame,
   P1 first, so a simultaneous press is resolved P1 first.
2. Each fighter, P1 then P2: apply the intent for the current state (walk, jump,
   block, start an attack, or nothing while in hitstun, blockstun, attack or KO);
   advance the attack clock (startup, then active, then recovery); apply gravity and
   move; clamp to the arena and the ground; face the opponent while idle or walking.
3. Attacks resolve, P1 then P2: during active frames the attack hitbox (a rectangle
   in front of the attacker, range by move) is tested against the opponent's hurtbox
   (a rectangle from feet to head). A hit lands once per attack swing.
4. Projectiles move, then fire meets water: a fireball and a wave whose circles
   overlap are both spent on the spot and leave a steam burst (steam puffs, a
   flash, hitstop, shake, and a shove to both fighters, no damage to either).
   Then each remaining projectile is tested against its target fighter's hurtbox
   (a jumping fighter whose feet are above the projectile's height is not hit);
   a projectile that hits or leaves the arena is removed.
5. Hit resolution: a clean hit deals damage, hitstun, knockback, hitstop, sparks and
   a flash on the hurt fighter; a blocked hit deals 1 chip damage, blockstun and a
   smaller spark. A heavy hit also shakes the screen.
6. Timer: the round timer counts down only while the screen is `fight` and no
   hitstop is active. At 0 the round ends: higher health wins, equal health is a
   draw and the round is replayed.
7. KO: when a fighter's health reaches 0, the loser enters the KO state, slow motion
   runs for 0.35 s, the K.O. banner shows, the winner enters the win pose, the round
   win is recorded, and the screen becomes `roundEnd` (or `matchEnd` at 2 wins).

`update(dt)` while the screen is `title`, `roundEnd` or `matchEnd`: only the
background, particles and the banner animation advance; fighters hold their pose.

## A hit

The attacker must be in the active frames of a move and the opponent's hurtbox must
overlap the attack hitbox. The same swing never hits twice. A hit against a blocking
opponent (facing the attacker, on the ground, holding block) is a blocked hit: 1 chip
damage, 10 frames blockstun, no knockdown. A hit against a jumping opponent still
lands (the hurtbox moves with the jump). A projectile is blocked the same way.

## A round

A round starts with both fighters at full health on their marks (Ember x = 420,
Tide x = 860), timer 60, no cooldowns. The round ends by KO or by time. The winner
takes one round pip. At 2 pips the match ends and the match screen shows the winner.
Enter (or a click) starts the next round, or returns to the title screen after the
match.

## Keys and states

| key | down | up |
|---|---|---|
| A / D | Ember walks left / right | stops walking |
| W | Ember jumps (only on the ground) | - |
| S | Ember blocks (hold; on the ground) | stops blocking |
| F | Ember light punch | - |
| G | Ember heavy kick | - |
| H | Ember special: fireball (3 s cooldown) | - |
| ArrowLeft / ArrowRight | Tide walks left / right | stops walking |
| ArrowUp | Tide jumps (only on the ground) | - |
| ArrowDown | Tide blocks (hold; on the ground) | stops blocking |
| K | Tide light punch | - |
| L | Tide heavy kick | - |
| ; | Tide special: water wave (3 s cooldown) | - |
| Enter or click | title: start the match; round end: next round; match end: title | - |
| M | mute / unmute sound | - |

Fighter states: `idle`, `walk`, `jump`, `block`, `attack`, `hitstun`, `blockstun`,
`ko`, `win`. An attack input is ignored unless the fighter is idle, walking or
jumping (jump attacks are not in this game: an attack input in the air is ignored).
A fighter cannot walk while blocking, attacking, stunned or KO'd. A fighter that is
hit while blocking takes chip damage instead of a full hit.

## Quirks

- Facing is automatic: a fighter idle or walking always faces the opponent, so the
  two fighters can cross each other up and the facing flips at the crossing frame.
- A heavy kick that misses leaves the attacker in recovery for 18 frames, long
  enough for the opponent to punish with a full combo starter.
- A projectile can be jumped over: it flies at chest height, and a full jump lifts
  the feet above it.
- Fire and water cancel: a fireball meeting a wave spends both and leaves steam,
  so the wave douses the fireball and the fireball boils the wave away, and
  neither fighter is hurt by the clash itself. Throwing a special into an enemy
  special wastes both cooldowns, so a clash is a trade, not a punish.
- A blocked special still costs 1 chip damage, so turtling forever loses the round
  on time if the opponent keeps throwing projectiles.
- The round timer freezes during hitstop, so a hit landing on the last frame can
  still decide the round before the clock runs out.
- Both fighters can be in hitstop at once when their attacks trade in the same
  frame; both hits land.
- The title screen shows both fighters idle on the island; the match never starts
  by itself.

## How the staged screenshots are made

The four screenshots in shots.json are real frames of the game, played forward
from a fresh match by the autopilot in game/src/shots.js (seed 7, so the same
frame every time). No scene edits a fighter's health, damage or state by hand;
a scene only picks where the fighters stand and what the pilots do, which is
what setting up a match does anyway.

- The cover stages a heavy kick landing in a round that is already bruised:
  the two pilots fight until a heavy kick freezes the world with both bars
  reduced, so the frame shows the kick, the sparks, the hit flash and the
  damage, never two fighters idle at full health.
- The special shot stages fire meeting water: the pilots trade blows until the
  round is bruised, hold still until both specials are ready, step to special
  range and throw at once, so the fireball and the wave meet mid-screen and
  burst into steam. The frame is taken a few steps after the clash, with the
  steam spread and the flash still showing.
- The KO shot lets Tide fight back, so the winner's bar is already reduced when
  the K.O. banner lands, instead of a fresh winner standing over a fresh loser.
- The title shot is the title screen as the game opens.

The HUD's special hint shows a countdown number while the move recharges
("H: FIREBALL 2s", ";: WAVE 3s") and READY when it is up, so the line can
never read as cut off.

## Not modelled, and why that is safe

- **Sound**: all sounds are synthesized with WebAudio at play time; no sound files
  exist. Sound changes nothing in the rules and is muted with M.
- **Drawing**: the canvas draw step only reads the state; it never writes it.
- **Mouse**: a click only starts or continues, exactly like Enter; it never moves a
  fighter.
