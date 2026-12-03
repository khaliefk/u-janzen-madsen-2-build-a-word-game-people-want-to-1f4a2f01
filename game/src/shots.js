// Screenshot scenes behind ?shot=title|play|drift|end. Each scene plays the
// real rules forward with the careful solver, so the frame is a moment a
// player could actually reach, and the same seed always gives the same frame.
import { createGame, startRound, submitWord, solverPick, PHASE_TITLE } from './game-state.js';
import { makeRng } from './random.js';

/** Play `moves` solver words into `state`, stopping early if the round ends. */
function playMoves(state, moves) {
  for (let i = 0; i < moves && state.phase === 'play'; i += 1) {
    const word = solverPick(state);
    if (!word) break;
    submitWord(state, word);
  }
}

/**
 * Stage one named scene and return {state, typed}: the game state to render
 * and the half-typed word to show in the input tiles.
 */
export function stageShot(name, seed) {
  const state = createGame(makeRng(seed));
  if (name === 'title' || name === 'start') {
    state.phase = PHASE_TITLE;
    return { state, typed: '' };
  }
  startRound(state);
  if (name === 'end') {
    playMoves(state, 40);
    state.elapsed = 168;
    return { state, typed: '' };
  }
  if (name === 'drift') {
    playMoves(state, 8);
    const next = solverPick(state);
    return { state, typed: next.slice(0, 3) };
  }
  playMoves(state, 5);
  const next = solverPick(state);
  state.timeLeft = 9.4;
  state.elapsed = 41;
  return { state, typed: next.slice(0, 4) };
}
