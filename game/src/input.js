// Keyboard input for both players, plus the scripted input the screenshot scenes use.
// P1 (Ember) lives on the left side of the keyboard, P2 (Tide) on the right side,
// the same split Paddles uses. Keys are read per frame: held keys steer, pressed
// keys (edge) fire one attack, jump or special.

export const KEYS_P1 = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const KEYS_P2 = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'KeyK',
  heavy: 'KeyL',
  special: 'Semicolon',
};

const GAME_KEYS = new Set([
  ...Object.values(KEYS_P1),
  ...Object.values(KEYS_P2),
  'Enter', 'Space', 'KeyM',
]);

/** Held keys and per-frame pressed edges, shared by the live game and the shots. */
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onConfirm = null; // Enter or click: start / next round / back to title
    this.onMute = null;
    this._listener = (event) => this._onKey(event);
  }

  attach() {
    window.addEventListener('keydown', this._listener);
    window.addEventListener('keyup', this._listener);
  }

  detach() {
    window.removeEventListener('keydown', this._listener);
    window.removeEventListener('keyup', this._listener);
  }

  _onKey(event) {
    if (!GAME_KEYS.has(event.code)) return;
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    if (event.type === 'keydown') {
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (event.code === 'Enter' && this.onConfirm) this.onConfirm();
      if (event.code === 'KeyM' && this.onMute) this.onMute();
    } else {
      this.held.delete(event.code);
    }
  }

  /** Read and clear this frame's pressed edges for one player's key map. */
  readPlayer(map) {
    const held = (code) => this.held.has(code);
    const pressed = (code) => this.pressed.has(code);
    const move = (held(map.right) ? 1 : 0) - (held(map.left) ? 1 : 0);
    return {
      move,
      block: held(map.block),
      jump: pressed(map.jump),
      light: pressed(map.light),
      heavy: pressed(map.heavy),
      special: pressed(map.special),
    };
  }

  endFrame() {
    this.pressed.clear();
  }
}

/**
 * Scripted input for the screenshot scenes: a list of per-frame intents
 * {p1: {...}, p2: {...}} in the same shape readPlayer returns, so a scene plays the
 * real rules forward from a fresh game.
 */
export class ScriptedInput {
  constructor(frames) {
    this.frames = frames;
    this.index = 0;
  }

  static emptyIntent() {
    return { move: 0, block: false, jump: false, light: false, heavy: false, special: false };
  }

  readPlayer(which) {
    const frame = this.frames[this.index] ?? {};
    return frame[which] ?? ScriptedInput.emptyIntent();
  }

  endFrame() {
    this.index += 1;
  }
}
