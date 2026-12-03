// Drift Chain round logic, free of any DOM code so it can be tested in Node.
// A round is a word chain: each accepted word must start with the last letter
// of the word before it, satisfy the current drift rule, and be new. Reach
// GOAL_WORDS accepted words to win; lose all hearts to the word timer to fall.
import { isWord, wordsFor, continuationCount, START_LETTERS } from './words.js';
import { FREE_RULE, nextRule } from './rules.js';
import { pick } from './random.js';

export const GOAL_WORDS = 20;
export const WORD_SECONDS = 15;
export const START_HEARTS = 3;
export const DRIFT_EVERY = 4;
export const HINT_COST = 30;
export const SKIP_COST = 25;
export const ERROR_TIME_PENALTY = 2;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_OVER = 'over';

/** Fresh round state. `rng` decides the opening word and every drift. */
export function createGame(rng) {
  return {
    rng,
    phase: PHASE_TITLE,
    score: 0,
    hearts: START_HEARTS,
    streak: 0,
    bestStreak: 0,
    chain: [],
    used: new Set(),
    needLetter: '',
    rule: FREE_RULE,
    wordsUntilDrift: DRIFT_EVERY,
    timeLeft: WORD_SECONDS,
    elapsed: 0,
    feedback: null,
    hintWord: '',
    lastGain: 0,
    driftBanner: false,
    missedExample: '',
    ruleHistory: [],
  };
}

/**
 * Opening words. Every opener is in the word list and ends on a letter
 * with plenty of continuations, so the first move is always wide open.
 * The pool is wide enough that back-to-back rounds rarely repeat.
 */
export const OPENERS = [
  'apple', 'ocean', 'garden', 'pencil', 'harbor', 'meadow', 'lantern', 'candle',
  'banana', 'castle', 'dolphin', 'elephant', 'forest', 'giraffe', 'island', 'jungle',
  'lemon', 'mountain', 'orange', 'penguin', 'rainbow', 'turtle', 'umbrella', 'village',
  'window', 'zebra', 'bridge', 'diamond', 'feather', 'guitar', 'honey', 'ladder', 'magnet',
];

/** Begin a round: seed the chain with an opening word and reset everything. */
export function startRound(state) {
  const opener = pick(state.rng, OPENERS);
  state.phase = PHASE_PLAY;
  state.score = 0;
  state.hearts = START_HEARTS;
  state.streak = 0;
  state.bestStreak = 0;
  state.chain = [opener];
  state.used = new Set([opener]);
  state.needLetter = opener[opener.length - 1];
  state.rule = FREE_RULE;
  state.wordsUntilDrift = DRIFT_EVERY;
  state.timeLeft = WORD_SECONDS;
  state.elapsed = 0;
  state.feedback = { kind: 'info', text: 'Chain from ' + opener.toUpperCase() + ': your word starts with ' + state.needLetter.toUpperCase() + '.' };
  state.hintWord = '';
  state.lastGain = 0;
  state.driftBanner = false;
  state.missedExample = '';
  state.ruleHistory = [];
  return state;
}

/** Streak multiplier: x1, rising to x2 at 3 in a row and x3 at 6. */
export function multiplierFor(streak) {
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

/** Points for accepting `word` with `timeLeft` seconds on the word clock. */
export function pointsFor(state, word) {
  const timeBonus = Math.min(30, Math.ceil(state.timeLeft) * 2);
  const ruleBonus = state.rule.id === 'free' ? 0 : 20;
  const longBonus = word.length >= 8 ? 30 : 0;
  const base = word.length * 10 + ruleBonus + timeBonus + longBonus;
  return base * multiplierFor(state.streak);
}

/**
 * Judge a submitted word. Returns an event describing what happened:
 * {accepted, reason, gain, drifted, phase}. Refusals name the exact problem.
 */
export function submitWord(state, raw) {
  const word = String(raw ?? '').trim().toLowerCase();
  state.driftBanner = false;
  if (state.phase !== PHASE_PLAY) return { accepted: false, reason: 'round-over', gain: 0, drifted: false, phase: state.phase };
  const refuse = (reason, text) => {
    state.streak = 0;
    state.timeLeft = Math.max(0.5, state.timeLeft - ERROR_TIME_PENALTY);
    state.feedback = { kind: 'bad', text };
    return { accepted: false, reason, gain: 0, drifted: false, phase: state.phase };
  };
  if (word.length < 3) return refuse('short', 'Too short: words need at least 3 letters.');
  if (!/^[a-z]+$/.test(word)) return refuse('letters', 'Letters only, no spaces or symbols.');
  if (!isWord(word)) return refuse('unknown', '"' + word.toUpperCase() + '" is not in the Drift Chain word list.');
  if (word[0] !== state.needLetter) {
    return refuse('letter', 'Wrong start: the chain needs ' + state.needLetter.toUpperCase() + ', but "' + word.toUpperCase() + '" starts with ' + word[0].toUpperCase() + '.');
  }
  if (state.used.has(word)) return refuse('used', '"' + word.toUpperCase() + '" is already in the chain. Each word counts once.');
  if (!state.rule.test(word)) {
    return refuse('rule', 'Drift rule "' + state.rule.label + '": "' + word.toUpperCase() + '" breaks it because ' + state.rule.refuse(word) + '.');
  }
  const gain = pointsFor(state, word);
  state.score += gain;
  state.lastGain = gain;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.chain.push(word);
  state.used.add(word);
  state.needLetter = word[word.length - 1];
  state.timeLeft = WORD_SECONDS;
  state.hintWord = '';
  const played = state.chain.length - 1;
  let drifted = false;
  state.wordsUntilDrift -= 1;
  if (played >= GOAL_WORDS) {
    state.phase = PHASE_WON;
    state.feedback = { kind: 'good', text: 'Chain complete: ' + GOAL_WORDS + ' words linked.' };
    return { accepted: true, reason: 'won', gain, drifted, phase: state.phase };
  }
  if (state.wordsUntilDrift <= 0) {
    state.rule = nextRule(state.rng, state.needLetter, state.used, state.rule.id);
    state.ruleHistory.push(state.rule.label);
    state.wordsUntilDrift = DRIFT_EVERY;
    state.driftBanner = true;
    drifted = true;
    state.feedback = { kind: 'good', text: '+' + gain + '  ' + word.toUpperCase() + ' linked. The rule drifts: ' + state.rule.label + '.' };
  } else {
    state.feedback = { kind: 'good', text: '+' + gain + '  ' + word.toUpperCase() + ' linked. Next starts with ' + state.needLetter.toUpperCase() + '.' };
  }
  // A word can land on a letter that the standing rule leaves empty (the
  // drift check only covers the letter at drift time). Say so at once and
  // point at Skip, instead of leaving the player to discover it by trial.
  if (!hasPlayableWord(state)) {
    state.feedback = { kind: 'bad', text: '+' + gain + '  ' + word.toUpperCase() + ' linked. ' + deadEndText(state) };
  }
  return { accepted: true, reason: 'ok', gain, drifted, phase: state.phase };
}

/** Advance the word clock. Returns 'timeout' or 'over' when a heart falls. */
export function tick(state, dt) {
  if (state.phase !== PHASE_PLAY) return '';
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.timeLeft > 0) return '';
  state.hearts -= 1;
  state.streak = 0;
  state.hintWord = '';
  if (state.hearts <= 0) {
    state.phase = PHASE_OVER;
    state.missedExample = findExample(state) || '';
    const linked = state.chain.length - 1;
    state.feedback = { kind: 'bad', text: 'Out of hearts. The chain breaks at ' + linked + (linked === 1 ? ' word.' : ' words.') };
    return 'over';
  }
  state.timeLeft = WORD_SECONDS;
  state.feedback = { kind: 'bad', text: 'Time! A heart falls. Still need ' + state.needLetter.toUpperCase() + ' (' + state.hearts + (state.hearts === 1 ? ' heart left).' : ' hearts left).') };
  return 'timeout';
}

/** Every word that fits the current letter and rule and is still unused. */
export function playableWords(state) {
  return wordsFor(state.needLetter).filter((w) => !state.used.has(w) && state.rule.test(w));
}

/** True when at least one word can still be played from here. */
export function hasPlayableWord(state) {
  return playableWords(state).length > 0;
}

/** One playable word for the current letter and rule, or '' when none exists. */
export function findExample(state) {
  const options = playableWords(state);
  if (options.length === 0) return '';
  return pick(state.rng, options);
}

/** Feedback for a letter-and-rule pair with no playable word left. */
function deadEndText(state) {
  return 'No word fits ' + state.needLetter.toUpperCase() + ' under "' + state.rule.label + '". Use Skip to jump to a fresh letter.';
}

/**
 * Buy a hint: reveals one playable word for HINT_COST points. When no word
 * fits the current letter and rule, the hint is free and says so plainly,
 * pointing at Skip instead of failing in silence.
 */
export function useHint(state) {
  if (state.phase !== PHASE_PLAY) return '';
  const word = findExample(state);
  if (!word) {
    state.hintWord = '';
    state.feedback = { kind: 'bad', text: deadEndText(state) };
    return '';
  }
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintWord = word;
  state.feedback = { kind: 'info', text: 'Hint (-' + HINT_COST + '): "' + word.toUpperCase() + '" fits. Type it or find your own.' };
  return word;
}

/**
 * Skip: jump the chain letter to one with plenty of continuations. The
 * jump is free when the current letter and rule leave no playable word,
 * since the player is rescuing a dead end rather than dodging a hard one.
 */
export function skipLetter(state) {
  if (state.phase !== PHASE_PLAY) return '';
  const roomy = START_LETTERS.filter((letter) => letter !== state.needLetter && continuationCount(letter, state.used) >= 8);
  if (roomy.length === 0) {
    state.feedback = { kind: 'bad', text: 'Skip found no letter with room to continue. Try a Hint, or Restart for a fresh chain.' };
    return '';
  }
  const rescued = !hasPlayableWord(state);
  const cost = rescued ? 0 : SKIP_COST;
  state.score = Math.max(0, state.score - cost);
  state.streak = 0;
  state.needLetter = pick(state.rng, roomy);
  state.timeLeft = WORD_SECONDS;
  state.hintWord = '';
  state.feedback = {
    kind: 'info',
    text: rescued
      ? 'Skipped free: no word fit the old letter. The chain jumps to ' + state.needLetter.toUpperCase() + '.'
      : 'Skipped (-' + SKIP_COST + '). The chain jumps to ' + state.needLetter.toUpperCase() + '.',
  };
  return state.needLetter;
}

/**
 * A careful solver pick for screenshot scenes and tests: among playable words,
 * prefer the one whose ending letter keeps the most continuations alive.
 */
export function solverPick(state) {
  const options = playableWords(state);
  if (options.length === 0) return '';
  let best = options[0];
  let bestScore = -1;
  for (const word of options) {
    const end = word[word.length - 1];
    const nextUsed = new Set(state.used);
    nextUsed.add(word);
    const room = continuationCount(end, nextUsed);
    const score = room * 10 + word.length + state.rng() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = word;
    }
  }
  return best;
}

/** Words the player has linked so far, not counting the opening word. */
export function playedCount(state) {
  return Math.max(0, state.chain.length - 1);
}
