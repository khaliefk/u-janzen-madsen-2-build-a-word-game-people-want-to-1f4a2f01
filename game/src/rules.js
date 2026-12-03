// Drift rules: the extra constraint that changes every few words.
// Each rule knows how to test a word and how to explain a refusal in plain
// words, so feedback on screen always says exactly what went wrong.
import { wordsFor } from './words.js';
import { pick } from './random.js';

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function hasDoubleLetter(word) {
  for (let i = 1; i < word.length; i += 1) if (word[i] === word[i - 1]) return true;
  return false;
}

function hasRepeatLetter(word) {
  return new Set(word).size !== word.length;
}

function vowelCount(word) {
  let count = 0;
  for (const ch of word) if (VOWELS.has(ch)) count += 1;
  return count;
}

/** The opening rule: no extra constraint beyond the chain letter. */
export const FREE_RULE = {
  id: 'free',
  label: 'Free chain',
  detail: 'Any listed word that starts with the chain letter.',
  test: () => true,
  refuse: () => '',
};

/** Build one drift rule object from its kind and parameter. */
export function makeRule(kind, param) {
  switch (kind) {
    case 'noLetter':
      return {
        id: 'no-' + param,
        label: 'No letter ' + param.toUpperCase(),
        detail: 'The letter ' + param.toUpperCase() + ' may not appear anywhere.',
        test: (word) => !word.includes(param),
        refuse: () => 'it contains the banned letter ' + param.toUpperCase(),
      };
    case 'hasLetter':
      return {
        id: 'has-' + param,
        label: 'Must contain ' + param.toUpperCase(),
        detail: 'The letter ' + param.toUpperCase() + ' must appear at least once.',
        test: (word) => word.includes(param),
        refuse: () => 'it is missing the letter ' + param.toUpperCase(),
      };
    case 'doubleLetter':
      return {
        id: 'double',
        label: 'Double letter',
        detail: 'Some letter must appear twice in a row, like the LL in BELL.',
        test: hasDoubleLetter,
        refuse: () => 'it has no double letter',
      };
    case 'minLen':
      return {
        id: 'min-' + param,
        label: 'At least ' + param + ' letters',
        detail: 'Short words do not count while this rule drifts by.',
        test: (word) => word.length >= param,
        refuse: () => 'it is shorter than ' + param + ' letters',
      };
    case 'maxLen':
      return {
        id: 'max-' + param,
        label: 'At most ' + param + ' letters',
        detail: 'Keep it short: ' + param + ' letters or fewer.',
        test: (word) => word.length <= param,
        refuse: () => 'it is longer than ' + param + ' letters',
      };
    case 'noRepeat':
      return {
        id: 'no-repeat',
        label: 'No repeated letters',
        detail: 'Every letter in the word must be different.',
        test: (word) => !hasRepeatLetter(word),
        refuse: () => 'a letter repeats inside it',
      };
    case 'twoVowels':
      return {
        id: 'two-vowels',
        label: 'At least 2 vowels',
        detail: 'A, E, I, O, U: the word needs two or more of them.',
        test: (word) => vowelCount(word) >= 2,
        refuse: () => 'it has fewer than 2 vowels',
      };
    default:
      return FREE_RULE;
  }
}

/** Every rule the drift can land on, before feasibility filtering. */
export function rulePool() {
  const pool = [
    makeRule('doubleLetter'),
    makeRule('noRepeat'),
    makeRule('twoVowels'),
    makeRule('minLen', 6),
    makeRule('minLen', 7),
    makeRule('maxLen', 5),
    makeRule('maxLen', 4),
  ];
  for (const ch of ['e', 'a', 's', 't', 'r', 'n', 'o', 'i', 'l']) pool.push(makeRule('noLetter', ch));
  for (const ch of ['a', 'e', 'i', 'o', 'r', 's', 't', 'n', 'l', 'u']) pool.push(makeRule('hasLetter', ch));
  return pool;
}

/**
 * Rules that still leave at least `minOptions` playable words for `letter`,
 * so the drift never strands the player with an impossible constraint.
 */
export function feasibleRules(letter, used, minOptions = 3) {
  const options = wordsFor(letter).filter((w) => !used.has(w));
  return rulePool().filter((rule) => options.filter((w) => rule.test(w)).length >= minOptions);
}

/** Choose the next drift rule for `letter`, avoiding an immediate repeat. */
export function nextRule(rng, letter, used, currentId) {
  const feasible = feasibleRules(letter, used).filter((rule) => rule.id !== currentId);
  if (feasible.length === 0) return FREE_RULE;
  return pick(rng, feasible);
}
