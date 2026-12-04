// The game's rules and state, with no drawing and no browser in it: rounds and clues, the
// hand of word cards, fusing two cards, hints, the clock, hearts and score. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or input. Nothing here allocates after createWorld returns.
import {
  CELEBRATE_SECONDS, FORGE_POINTS, HAND_SIZE, HEARTS, HINT_COST,
  ROUNDS, ROUND_SECONDS, TIME_BONUS_PER_SECOND,
} from './config.js';
import { COMPOUNDS, compoundOf } from './words.js';
import { drawIndices, shuffle } from './random.js';

export const EVENT_FUSE_OK = 1;
export const EVENT_FUSE_WORD = 2;
export const EVENT_FUSE_BAD = 4;
export const EVENT_TIMEOUT = 8;
export const EVENT_ROUND = 16;
export const EVENT_OVER = 32;

export function createWorld(random) {
  const hand = [];
  for (let index = 0; index < HAND_SIZE; index += 1) {
    hand.push({ text: '', selected: false, hinted: false, isTarget: false });
  }
  const state = {
    hand,
    target: COMPOUNDS[0],
    clue: '',
    round: 1,
    score: 0,
    hearts: HEARTS,
    solved: 0,
    timeLeft: ROUND_SECONDS,
    phase: 'play',
    celebrate: 0,
    fused: null,
    feedback: '',
    feedbackKind: 'info',
    over: false,
    victory: false,
  };
  // The order the rounds' words come in: drawn once per game, never repeated in it.
  let order = [];
  let orderAt = 0;

  function dealRound() {
    const target = COMPOUNDS[order[orderAt]];
    orderAt += 1;
    state.target = target;
    state.clue = target.clue;
    state.timeLeft = ROUND_SECONDS;
    state.phase = 'play';
    state.celebrate = 0;
    state.fused = null;
    state.feedback = 'Pick two cards, then FUSE them.';
    state.feedbackKind = 'info';
    // The hand: the target's two parts plus decoys from other words, shuffled. Each decoy is
    // checked against every card already in the hand as it joins: no pair but the target's
    // may fuse into a word, so the hand has exactly one answer and no tempting trap word.
    const used = new Set(target.parts);
    const cards = target.parts.map((part) => ({ text: part, isTarget: true }));
    let guard = 0;
    while (cards.length < HAND_SIZE && guard < 5000) {
      guard += 1;
      const entry = COMPOUNDS[Math.floor(random() * COMPOUNDS.length)];
      const part = entry.parts[Math.floor(random() * 2)];
      if (used.has(part)) continue;
      let stray = false;
      for (const other of cards) {
        const fused = compoundOf(other.text, part) ?? compoundOf(part, other.text);
        if (fused !== null && fused.word !== target.word) {
          stray = true;
          break;
        }
      }
      if (stray) continue;
      used.add(part);
      cards.push({ text: part, isTarget: false });
    }
    shuffle(random, cards);
    for (let index = 0; index < HAND_SIZE; index += 1) {
      hand[index].text = cards[index].text;
      hand[index].isTarget = cards[index].isTarget;
      hand[index].selected = false;
      hand[index].hinted = false;
    }
  }

  function reset() {
    order = drawIndices(random, COMPOUNDS.length, ROUNDS);
    orderAt = 0;
    state.round = 1;
    state.score = 0;
    state.hearts = HEARTS;
    state.solved = 0;
    state.over = false;
    state.victory = false;
    dealRound();
  }

  /** The indices of the cards currently selected, in the order they were picked. */
  function selectedIndices() {
    const picked = [];
    for (let index = 0; index < HAND_SIZE; index += 1) {
      if (hand[index].selected) picked.push(index);
    }
    return picked;
  }

  function loseHeart() {
    state.hearts -= 1;
    if (state.hearts <= 0) {
      state.over = true;
      state.victory = false;
      return EVENT_OVER;
    }
    return 0;
  }

  function nextRound() {
    if (state.round >= ROUNDS) {
      state.over = true;
      state.victory = true;
      return EVENT_OVER;
    }
    state.round += 1;
    dealRound();
    return EVENT_ROUND;
  }

  /** Toggle a card: picking a third card drops the earliest pick, so a misclick is cheap. */
  function selectCard(index) {
    if (state.phase !== 'play' || state.over) return;
    if (hand[index].selected) {
      hand[index].selected = false;
      return;
    }
    const picked = selectedIndices();
    if (picked.length >= 2) hand[picked[0]].selected = false;
    hand[index].selected = true;
  }

  /** Fuse the two selected cards. Returns what happened, as event flags. */
  function fuse() {
    if (state.phase !== 'play' || state.over) return 0;
    const picked = selectedIndices();
    if (picked.length < 2) {
      state.feedback = 'Pick two cards first — the forge needs a pair.';
      state.feedbackKind = 'info';
      return 0;
    }
    const first = hand[picked[0]].text;
    const second = hand[picked[1]].text;
    const word = compoundOf(first, second) ?? compoundOf(second, first);
    hand[picked[0]].selected = false;
    hand[picked[1]].selected = false;
    if (word !== null && word.word === state.target.word) {
      const bonus = Math.ceil(state.timeLeft) * TIME_BONUS_PER_SECOND;
      state.score += FORGE_POINTS + bonus;
      state.solved += 1;
      state.fused = { first, second, word: word.word, ok: true };
      state.feedback = `${first} + ${second} = ${word.word} — forged! +${FORGE_POINTS + bonus}`;
      state.feedbackKind = 'good';
      state.phase = 'celebrate';
      state.celebrate = CELEBRATE_SECONDS;
      return EVENT_FUSE_OK;
    }
    if (word !== null) {
      state.fused = { first, second, word: word.word, ok: false };
      state.feedback = `${word.word} is a real word — but not the one the clue asks for. No heart lost.`;
      state.feedbackKind = 'info';
      return EVENT_FUSE_WORD;
    }
    state.fused = { first, second, word: first + second, ok: false };
    state.feedback = `${first} + ${second} is not a word. The forge sputters — one heart lost.`;
    state.feedbackKind = 'bad';
    return EVENT_FUSE_BAD | loseHeart();
  }

  /** Mark one unrevealed part of the clue's word. Costs points; a revealed part stays marked. */
  function hint() {
    if (state.phase !== 'play' || state.over) return false;
    for (let index = 0; index < HAND_SIZE; index += 1) {
      if (hand[index].isTarget && !hand[index].hinted) {
        hand[index].hinted = true;
        state.score = Math.max(0, state.score - HINT_COST);
        state.feedback = `Hint: ${hand[index].text} belongs in the word. (−${HINT_COST} points)`;
        state.feedbackKind = 'info';
        return true;
      }
    }
    state.feedback = 'Both parts are already revealed.';
    state.feedbackKind = 'info';
    return false;
  }

  function step(dt) {
    if (state.over) return 0;
    if (state.phase === 'celebrate') {
      state.celebrate -= dt;
      if (state.celebrate <= 0) return nextRound();
      return 0;
    }
    state.timeLeft -= dt;
    if (state.timeLeft > 0) return 0;
    state.timeLeft = 0;
    state.feedback = `Out of time — the word was ${state.target.word}. One heart lost.`;
    state.feedbackKind = 'bad';
    const over = loseHeart();
    if (over !== 0) return EVENT_TIMEOUT | over;
    return EVENT_TIMEOUT | nextRound();
  }

  return { state, reset, selectCard, fuse, hint, step, selectedIndices };
}
