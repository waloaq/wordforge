// Keyboard and pointer input. One-shot presses (confirm, pause, hint, card keys) are queued
// as bit flags and taken once by the loop, so a press between two frames is never lost and
// never counted twice. Pointer clicks are queued as playfield coordinates: the renderer tells
// this module how the 1280x720 field maps onto the window, so clicks land on the right card
// whatever the window size.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HINT = new Set(['KeyH']);
const CARD_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];

export function createInput(target) {
  let actions = 0;
  let cardPressed = -1;
  let clicks = [];
  const view = { scale: 1, x: 0, y: 0 };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else {
      const card = CARD_KEYS.indexOf(event.code);
      if (card !== -1 && !event.repeat) cardPressed = card;
      else return;
    }
    event.preventDefault();
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left - view.x) / view.scale,
      y: (event.clientY - rect.top - view.y) / view.scale,
    });
  });

  return {
    /** How the renderer maps the playfield onto the window; set every frame. */
    setView(scale, x, y) {
      view.scale = scale;
      view.x = x;
      view.y = y;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The number key (0-5) pressed since the last call, or -1. */
    takeCardKey() {
      const taken = cardPressed;
      cardPressed = -1;
      return taken;
    },
    /** The pointer clicks since the last call, in playfield coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
