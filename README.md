# Ember vs Tide

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/blazorddd/ember-vs-tide-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/blazorddd/ember-vs-tide-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game in the browser, built for the make.fun bounty
best-two-player-fighting-game-20261129-1200. Two original spirits fight on a
floating island: Ember (fire, fast, short reach) against Tide (water, slow, long
reach). Best of 3 rounds, first to 2 round wins takes the match.

## How to play

Open `game/index.html` from any static server (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no files outside `game/`.

- **Player 1, Ember:** A/D move, W jump, S block, F light punch, G heavy kick,
  H fireball (3 s cooldown).
- **Player 2, Tide:** Arrow keys move/jump/block, K light punch, L heavy kick,
  ; water wave (3 s cooldown).
- Enter or click starts the match and advances rounds. M mutes the sound.

## The rules

Health 100 per round, 60 second timer. A light punch is fast with short reach
and small damage; a heavy kick reaches further and hits hard but recovers slowly
enough to punish on a miss; a special throws a projectile across the screen that
can be jumped over. Blocking holds back all but 1 chip damage. A round ends by
KO or on time (higher health wins); a draw replays the round. Hits freeze the
action for a few frames (hitstop), heavy hits shake the screen, and a KO plays
in slow motion under a K.O. banner. See GAME.md for the full behavior spec.

## Files

- `game/index.html` : page, canvas, HUD shell
- `game/src/main.js` : game loop and state (title, fight, round end, match end)
- `game/src/config.js` : constants (health, damage, speeds, ranges)
- `game/src/fighter.js` : fighter state, moves, hitbox, damage
- `game/src/input.js` : keyboard for P1 and P2, plus scripted input for shots
- `game/src/render.js` : the island, the vector fighters, effects, HUD
- `game/src/audio.js` : synthesized WebAudio sound effects
- `game/src/shots.js` : the four screenshot scenes behind `?shot=`
- `main.ts` : hands the entry in (copies game/ and screenshots/, writes dossier.json)
- `GAME.md` : the behavior spec, in the rea-games format

## Screenshots

Four real renders of the game in a browser, staged with `?shot=` (see shots.json):
1-cover.jpg (a fight in progress), 2-special.jpg (a special crossing the screen),
3-ko.jpg (the K.O. moment), 4-title.jpg (the title screen).

---

<sub>Entered on [make.fun](https://make.fun/?ref=11x8ta14&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
