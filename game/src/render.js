// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// shapes, gradients and canvas text for the HUD and the panels — no images, no network.
import { FIELD, FONT, FONT_SANS, HAND_SIZE, HEARTS, PALETTE, ROUND_SECONDS, ROUNDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOP_BAR = 64;
const CLUE_TOP = 84;
const FORGE_TOP = 196;
const SLOT = { width: 240, height: 92 };
const BUTTONS_TOP = 312;
const FEEDBACK_TOP = 392;
const CARDS_TOP = 448;
const CARD = { width: 180, height: 128, gap: 20 };
const FUSE_RECT = { x: 490, y: BUTTONS_TOP, width: 300, height: 54 };
const HINT_RECT = { x: 320, y: BUTTONS_TOP, width: 150, height: 54 };
const SLOT_X = [150, 470];
const RESULT_RECT = { x: 790, y: FORGE_TOP, width: 340, height: SLOT.height };

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function heart(context, x, y, size, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x, y + size * 0.55);
  context.bezierCurveTo(x - size, y - size * 0.25, x - size * 0.45, y - size, x, y - size * 0.35);
  context.bezierCurveTo(x + size * 0.45, y - size, x + size, y - size * 0.25, x, y + size * 0.55);
  context.fill();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font ?? FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function wrapped(value, x, y, size, maxWidth, color, align) {
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const trial = line === '' ? word : `${line} ${word}`;
      context.font = `${size}px ${FONT}`;
      if (context.measureText(trial).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else line = trial;
    }
    if (line !== '') lines.push(line);
    lines.forEach((item, index) => text(item, x, y + index * (size + 8), size, color, align));
    return lines.length;
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function backdrop() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const glow = context.createRadialGradient(640, 120, 40, 640, 120, 520);
    glow.addColorStop(0, 'rgba(255, 140, 66, 0.16)');
    glow.addColorStop(1, 'rgba(255, 140, 66, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, TOP_BAR);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, TOP_BAR - 2, FIELD.width, 2);
    text('WORDFORGE', 40, 42, 30, PALETTE.gold, 'left');
    text(`Round ${state.round} / ${ROUNDS}`, 560, 40, 22, PALETTE.text, 'left', FONT_SANS);
    text(`Score ${state.score}`, 780, 40, 22, PALETTE.text, 'left', FONT_SANS);
    for (let index = 0; index < HEARTS; index += 1) {
      heart(context, 1060 + index * 34, 22, 11, index < state.hearts ? '#ff6b5e' : '#4a3826');
    }
    // The round clock, as a bar under the top bar: gold while there is time, ember when low.
    const fraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    context.fillStyle = '#3a2c1c';
    context.fillRect(0, TOP_BAR, FIELD.width, 8);
    context.fillStyle = fraction > 0.25 ? PALETTE.gold : PALETTE.bad;
    context.fillRect(0, TOP_BAR, FIELD.width * fraction, 8);
    text(`${Math.ceil(state.timeLeft)}s`, 1240, 40, 22, PALETTE.muted, 'right', FONT_SANS);
  }

  function drawClue(state) {
    text('FORGE THE WORD', 640, CLUE_TOP + 24, 18, PALETTE.ember, 'center', FONT_SANS);
    wrapped(`“${state.clue}”`, 640, CLUE_TOP + 66, 32, 1120, PALETTE.text, 'center');
  }

  function drawSlot(x, word, selected, good) {
    context.fillStyle = selected ? PALETTE.cardSelected : PALETTE.card;
    roundRect(context, x, FORGE_TOP, SLOT.width, SLOT.height, 12);
    context.fill();
    context.strokeStyle = good ? PALETTE.good : selected ? PALETTE.cardSelectedEdge : PALETTE.cardEdge;
    context.lineWidth = selected || good ? 3 : 2;
    context.stroke();
    if (word === '') {
      text('?', x + SLOT.width / 2, FORGE_TOP + 62, 40, PALETTE.faint, 'center');
    } else {
      text(word, x + SLOT.width / 2, FORGE_TOP + 60, 30, good ? PALETTE.good : PALETTE.text, 'center');
    }
  }

  function drawForge(state) {
    const picked = [];
    for (let index = 0; index < HAND_SIZE; index += 1) {
      if (state.hand[index].selected) picked.push(state.hand[index].text);
    }
    // With nothing picked, the slots keep showing the last forged pair, so the player (and
    // the screenshot) can still see what the forge just made.
    const shown = picked.length > 0 ? picked
      : state.fused !== null ? [state.fused.first, state.fused.second] : [];
    const justForged = picked.length === 0 && state.fused !== null && state.fused.ok;
    drawSlot(SLOT_X[0], shown[0] ?? '', picked.length > 0, justForged);
    drawSlot(SLOT_X[1], shown[1] ?? '', picked.length > 1, justForged);
    text('+', 440, FORGE_TOP + 62, 44, PALETTE.ember, 'center');
    text('=', 760, FORGE_TOP + 62, 44, PALETTE.ember, 'center');
    // The result box: the last forged word, or a waiting placeholder.
    context.fillStyle = PALETTE.panel;
    roundRect(context, RESULT_RECT.x, RESULT_RECT.y, RESULT_RECT.width, RESULT_RECT.height, 12);
    context.fill();
    context.strokeStyle = state.fused !== null && state.fused.ok ? PALETTE.good : PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    if (state.fused !== null) {
      const size = state.fused.word.length > 10 ? 26 : 32;
      text(state.fused.word, RESULT_RECT.x + RESULT_RECT.width / 2, FORGE_TOP + 58, size,
        state.fused.ok ? PALETTE.good : PALETTE.text, 'center');
      text(state.fused.ok ? 'FORGED!' : 'no match', RESULT_RECT.x + RESULT_RECT.width / 2,
        FORGE_TOP + 82, 15, PALETTE.muted, 'center', FONT_SANS);
    } else {
      text('???', RESULT_RECT.x + RESULT_RECT.width / 2, FORGE_TOP + 60, 32, PALETTE.faint, 'center');
    }
    // The buttons: FUSE forges the pair, HINT reveals one true part for 25 points.
    const fuseReady = picked.length === 2 && state.phase === 'play';
    context.fillStyle = fuseReady ? PALETTE.gold : '#4a3826';
    roundRect(context, FUSE_RECT.x, FUSE_RECT.y, FUSE_RECT.width, FUSE_RECT.height, 10);
    context.fill();
    text('FUSE  ⏎', FUSE_RECT.x + FUSE_RECT.width / 2, FUSE_RECT.y + 37, 26,
      fuseReady ? '#241c15' : PALETTE.muted, 'center');
    context.fillStyle = PALETTE.panel;
    roundRect(context, HINT_RECT.x, HINT_RECT.y, HINT_RECT.width, HINT_RECT.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.cardHintedEdge;
    context.lineWidth = 2;
    context.stroke();
    text('HINT  H  (−25)', HINT_RECT.x + HINT_RECT.width / 2, HINT_RECT.y + 35, 19,
      PALETTE.cardHintedEdge, 'center', FONT_SANS);
  }

  function drawFeedback(state) {
    const color = state.feedbackKind === 'good' ? PALETTE.good
      : state.feedbackKind === 'bad' ? PALETTE.bad : PALETTE.muted;
    text(state.feedback, 640, FEEDBACK_TOP, 24, color, 'center');
  }

  function drawCards(state) {
    for (let index = 0; index < HAND_SIZE; index += 1) {
      const card = state.hand[index];
      const x = 50 + index * (CARD.width + CARD.gap);
      const y = card.selected ? CARDS_TOP - 10 : CARDS_TOP;
      context.fillStyle = card.selected ? PALETTE.cardSelected : PALETTE.card;
      roundRect(context, x, y, CARD.width, CARD.height, 12);
      context.fill();
      context.strokeStyle = card.selected ? PALETTE.cardSelectedEdge
        : card.hinted ? PALETTE.cardHintedEdge : PALETTE.cardEdge;
      context.lineWidth = card.selected || card.hinted ? 3 : 2;
      context.stroke();
      text(String(index + 1), x + 12, y + 24, 15, PALETTE.faint, 'left', FONT_SANS);
      if (card.hinted) text('★ hint', x + CARD.width - 12, y + 24, 15, PALETTE.cardHintedEdge, 'right', FONT_SANS);
      const size = card.text.length > 8 ? 26 : 32;
      text(card.text, x + CARD.width / 2, y + CARD.height / 2 + 12, size, PALETTE.text, 'center');
    }
    text('1–6 pick a card  ·  Enter fuses  ·  H hints  ·  P pauses  ·  click works too',
      640, CARDS_TOP + CARD.height + 44, 18, PALETTE.faint, 'center', FONT_SANS);
  }

  function drawPlay(state) {
    drawTopBar(state);
    drawClue(state);
    drawForge(state);
    drawFeedback(state);
    drawCards(state);
  }

  function drawTitle(state, best) {
    text('WORDFORGE', 640, 148, 96, PALETTE.gold, 'center');
    text('Fuse two word-cards into the compound word the clue describes.',
      640, 196, 26, PALETTE.text, 'center');
    // The twist, shown as an example forge: SUN + FLOWER = SUNFLOWER.
    const example = ['SUN', 'FLOWER'];
    example.forEach((word, index) => {
      const x = 400 + index * 220;
      context.fillStyle = PALETTE.card;
      roundRect(context, x, 232, 180, 64, 10);
      context.fill();
      context.strokeStyle = PALETTE.cardEdge;
      context.lineWidth = 2;
      context.stroke();
      text(word, x + 90, 274, 28, PALETTE.text, 'center');
    });
    text('+', 600, 276, 36, PALETTE.ember, 'center');
    text('=', 820, 276, 36, PALETTE.ember, 'center');
    context.fillStyle = PALETTE.panel;
    roundRect(context, 850, 232, 220, 64, 10);
    context.fill();
    context.strokeStyle = PALETTE.good;
    context.lineWidth = 2;
    context.stroke();
    text('SUNFLOWER', 960, 274, 26, PALETTE.good, 'center');
    // How to play, in three lines a player can read at a glance.
    context.fillStyle = PALETTE.panel;
    roundRect(context, 260, 336, 760, 216, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text('HOW TO PLAY', 640, 378, 22, PALETTE.ember, 'center', FONT_SANS);
    const lines = [
      '1.  Read the clue — it describes ONE compound word.',
      '2.  Pick two word-cards (click, or press 1–6).',
      '3.  Press FUSE (Enter). A wrong fuse costs one heart.',
      '     5 rounds, 3 hearts — forge them all to win.',
    ];
    lines.forEach((line, index) => text(line, 640, 416 + index * 30, 21, PALETTE.text, 'center'));
    text('Press Enter or click to play', 640, 596, 24, PALETTE.gold, 'center');
    if (best > 0) text(`Best score: ${best}`, 640, 632, 20, PALETTE.muted, 'center', FONT_SANS);
  }

  function drawPaused() {
    context.fillStyle = 'rgba(23, 19, 16, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 340, 64, PALETTE.text, 'center');
    text('Press P to keep forging', 640, 392, 24, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    const won = state.victory;
    text(won ? 'FORGE COMPLETE!' : 'OUT OF HEARTS', 640, 200, 64, won ? PALETTE.gold : PALETTE.bad, 'center');
    text(won ? 'You forged all five words. The forge sings your name.'
      : `The forge cools… you forged ${state.solved} of ${ROUNDS} words.`,
      640, 252, 26, PALETTE.text, 'center');
    text(`Score  ${state.score}`, 640, 340, 44, PALETTE.text, 'center');
    text(`Words forged  ${state.solved} / ${ROUNDS}      Best  ${best}`,
      640, 396, 24, PALETTE.muted, 'center', FONT_SANS);
    if (state.solved > 0) {
      text('The words you forged stay with you — play again for a faster forge.',
        640, 440, 20, PALETTE.muted, 'center');
    }
    text('Press Enter or click to play again', 640, 520, 24, PALETTE.gold, 'center');
  }

  return {
    /** The view the input module needs to turn window clicks into playfield clicks. */
    view() {
      return view;
    },
    draw(state, screen, best) {
      resize();
      backdrop();
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PLAY) drawPlay(state);
      else if (screen === SCREEN_PAUSED) {
        drawPlay(state);
        drawPaused();
      } else drawOver(state, best);
    },
  };
}

/** The card a playfield click lands on, or -1. */
export function cardAt(x, y) {
  if (y < CARDS_TOP - 10 || y > CARDS_TOP + CARD.height) return -1;
  for (let index = 0; index < HAND_SIZE; index += 1) {
    const left = 50 + index * (CARD.width + CARD.gap);
    if (x >= left && x <= left + CARD.width) return index;
  }
  return -1;
}

/** Whether a playfield click lands on the FUSE button. */
export function fuseAt(x, y) {
  return x >= FUSE_RECT.x && x <= FUSE_RECT.x + FUSE_RECT.width
    && y >= FUSE_RECT.y && y <= FUSE_RECT.y + FUSE_RECT.height;
}

/** Whether a playfield click lands on the HINT button. */
export function hintAt(x, y) {
  return x >= HINT_RECT.x && x <= HINT_RECT.x + HINT_RECT.width
    && y >= HINT_RECT.y && y <= HINT_RECT.y + HINT_RECT.height;
}
