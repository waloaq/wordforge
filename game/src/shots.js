// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world with a fixed seed, steered by a scripted player that picks the clue's
// true parts and fuses them, so every frame is what a short game really looks like and the
// same seed always gives the same frame. No state is faked: the scenes are real games played
// by code instead of by hand.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The hand indices holding the two parts of the current round's word. */
function targetIndices(world) {
  const found = [];
  for (let index = 0; index < world.state.hand.length; index += 1) {
    if (world.state.hand[index].isTarget) found.push(index);
  }
  return found;
}

/** Solve the current round for real, then let the celebration run out. */
function solveRound(world) {
  const [first, second] = targetIndices(world);
  world.selectCard(first);
  world.selectCard(second);
  world.fuse();
  for (let index = 0; index < 1.5 / STEP; index += 1) world.step(STEP);
}

/** Play forward until the game ends, solving every round. */
function playToTheEnd(world) {
  for (let round = 0; round < 10 && !world.state.over; round += 1) solveRound(world);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') return { screen: SCREEN_TITLE, best: 0 };
  if (name === 'end') {
    playToTheEnd(world);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play: solve round one for real, then forge round two's word as well, freezing the frame
  // just after the fuse — the clue, the cards, the forged word and its feedback all show.
  solveRound(world);
  const [first, second] = targetIndices(world);
  world.selectCard(first);
  world.selectCard(second);
  world.fuse();
  for (let index = 0; index < 0.3 / STEP; index += 1) world.step(STEP);
  return { screen: SCREEN_PLAY, best: world.state.score };
}
