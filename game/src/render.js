// Rendering: turns game state into the page. Every number, letter and message
// the player sees is written here from state, so the screen never disagrees
// with the rules engine.
import { GOAL_WORDS, WORD_SECONDS, hasPlayableWord, multiplierFor, playedCount } from './game-state.js';

/** Collect every element the renderer and input layer touch. */
export function collectUi() {
  const byId = (id) => document.getElementById(id);
  return {
    screens: { title: byId('screen-title'), play: byId('screen-play'), end: byId('screen-end') },
    bestLine: byId('best-line'),
    score: byId('hud-score'),
    streak: byId('hud-streak'),
    chainCount: byId('hud-chain'),
    hearts: byId('hud-hearts'),
    timerBar: byId('timer-bar'),
    timerText: byId('timer-text'),
    needLetter: byId('need-letter'),
    needWord: byId('need-word'),
    ruleLabel: byId('rule-label'),
    ruleDetail: byId('rule-detail'),
    rulePips: byId('rule-pips'),
    ruleCard: byId('rule-card'),
    chainRibbon: byId('chain-ribbon'),
    typedTiles: byId('typed-tiles'),
    feedback: byId('feedback'),
    gainPop: byId('gain-pop'),
    banner: byId('drift-banner'),
    bannerRule: byId('banner-rule'),
    hintBtn: byId('btn-hint'),
    skipBtn: byId('btn-skip'),
    submitBtn: byId('btn-submit'),
    clearBtn: byId('btn-clear'),
    startBtn: byId('btn-start'),
    againBtn: byId('btn-again'),
    titleBtn: byId('btn-title'),
    restartBtn: byId('btn-restart'),
    muteBtn: byId('btn-mute'),
    keyboard: byId('keyboard'),
    status: byId('status'),
    endTitle: byId('end-title'),
    endSub: byId('end-sub'),
    endScore: byId('end-score'),
    endWords: byId('end-words'),
    endStreak: byId('end-streak'),
    endTime: byId('end-time'),
    endChain: byId('end-chain'),
    endMissed: byId('end-missed'),
    endDrifts: byId('end-drifts'),
    typed: '',
  };
}

/** Show exactly one of the three screens. */
export function showScreen(ui, name) {
  for (const key of Object.keys(ui.screens)) {
    ui.screens[key].hidden = key !== name;
  }
}

/** Hearts as filled and hollow glyphs, e.g. two left reads ♥♥♡. */
function heartsText(hearts) {
  return '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, 3 - hearts));
}

/** The last few chain words as pills, the linking letter of each emphasised. */
export function renderChain(ui, state) {
  const shown = state.chain.slice(-7);
  ui.chainRibbon.innerHTML = '';
  shown.forEach((word, index) => {
    const pill = document.createElement('span');
    pill.className = 'pill' + (index === shown.length - 1 ? ' pill-last' : '');
    const head = document.createElement('b');
    head.textContent = word[0].toUpperCase();
    pill.append(head, document.createTextNode(word.slice(1).toUpperCase()));
    ui.chainRibbon.append(pill);
    if (index < shown.length - 1) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      ui.chainRibbon.append(arrow);
    }
  });
  const last = state.chain[state.chain.length - 1] ?? '';
  ui.needWord.textContent = last.toUpperCase();
}

/** The drift rule card, including how many words remain before it changes. */
export function renderRule(ui, state) {
  ui.ruleLabel.textContent = state.rule.label;
  ui.ruleDetail.textContent = state.rule.detail;
  ui.rulePips.innerHTML = '';
  for (let i = 0; i < 4; i += 1) {
    const pip = document.createElement('span');
    pip.className = 'pip' + (i < state.wordsUntilDrift ? ' pip-on' : '');
    ui.rulePips.append(pip);
  }
  ui.ruleCard.classList.toggle('rule-soon', state.wordsUntilDrift === 1);
}

/** Score, streak, chain progress and hearts in the top bar. */
export function renderHud(ui, state) {
  ui.score.textContent = String(state.score);
  const mult = multiplierFor(state.streak);
  ui.streak.textContent = state.streak > 0 ? 'Streak ' + state.streak + ' · x' + mult : 'Streak 0 · x1';
  ui.chainCount.textContent = playedCount(state) + ' of ' + GOAL_WORDS + ' words';
  ui.hearts.textContent = heartsText(state.hearts);
  ui.needLetter.textContent = state.needLetter.toUpperCase();
}

/** The word clock bar; colour follows urgency so pressure reads at a glance. */
export function renderTimer(ui, state) {
  const frac = Math.max(0, Math.min(1, state.timeLeft / WORD_SECONDS));
  ui.timerBar.style.width = (frac * 100).toFixed(1) + '%';
  ui.timerBar.className = 'timer-fill' + (frac < 0.25 ? ' timer-low' : frac < 0.5 ? ' timer-mid' : '');
  ui.timerText.textContent = Math.ceil(Math.max(0, state.timeLeft)) + 's';
}

/** The word being typed, one tile per letter, with a caret tile at the end. */
export function renderTyped(ui, state) {
  ui.typedTiles.innerHTML = '';
  const word = ui.typed;
  for (let i = 0; i < Math.max(word.length, 1); i += 1) {
    const tile = document.createElement('span');
    const ch = word[i] ?? '';
    tile.className = 'tile' + (ch ? '' : ' tile-empty') + (i === 0 && ch && ch !== state.needLetter ? ' tile-wrong' : '');
    tile.textContent = ch ? ch.toUpperCase() : '·';
    ui.typedTiles.append(tile);
  }
}

/** The feedback line: what just happened, coloured by outcome. */
export function renderFeedback(ui, state) {
  const fb = state.feedback;
  ui.feedback.textContent = fb ? fb.text : '';
  ui.feedback.className = 'feedback feedback-' + (fb ? fb.kind : 'info');
  if (fb) ui.status.textContent = fb.text;
}

/** A floating +points pop over the input when a word lands. */
export function popGain(ui, gain) {
  if (gain <= 0) return;
  ui.gainPop.textContent = '+' + gain;
  ui.gainPop.classList.remove('pop-run');
  void ui.gainPop.offsetWidth;
  ui.gainPop.classList.add('pop-run');
}

/** Shake the typed tiles after a refusal. */
export function shakeTyped(ui) {
  ui.typedTiles.classList.remove('shake');
  void ui.typedTiles.offsetWidth;
  ui.typedTiles.classList.add('shake');
}

/** The drift banner: shown while state.driftBanner holds. */
export function renderBanner(ui, state) {
  ui.banner.hidden = !state.driftBanner;
  if (state.driftBanner) ui.bannerRule.textContent = state.rule.label + ': ' + state.rule.detail;
}

/**
 * Skip button label. A dead end (no word fits the letter and rule) makes
 * the jump free, and the button says so before the player clicks.
 */
export function renderSkip(ui, state) {
  const deadEnd = state.phase === 'play' && !hasPlayableWord(state);
  ui.skipBtn.innerHTML = deadEnd
    ? 'Skip letter <span class="cost">free</span>'
    : 'Skip letter <span class="cost">-25</span>';
}

/** Everything on the play screen, in one call. */
export function renderPlay(ui, state) {
  renderHud(ui, state);
  renderTimer(ui, state);
  renderChain(ui, state);
  renderRule(ui, state);
  renderTyped(ui, state);
  renderFeedback(ui, state);
  renderBanner(ui, state);
  renderSkip(ui, state);
}

/** The end screen: verdict, stats, the whole chain, and what would have worked. */
export function renderEnd(ui, state) {
  const won = state.phase === 'won';
  ui.endTitle.textContent = won ? 'Chain Complete!' : 'The Chain Breaks';
  const linked = playedCount(state);
  ui.endSub.textContent = won
    ? 'Twenty words linked, every drift survived.'
    : 'The word clock took the last heart at ' + linked + (linked === 1 ? ' word.' : ' words.');
  ui.endScore.textContent = String(state.score);
  ui.endWords.textContent = playedCount(state) + ' / ' + GOAL_WORDS;
  ui.endStreak.textContent = String(state.bestStreak);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ui.endTime.textContent = mins + ':' + String(secs).padStart(2, '0');
  ui.endChain.innerHTML = '';
  state.chain.forEach((word, index) => {
    const pill = document.createElement('span');
    pill.className = 'pill' + (index === 0 ? ' pill-open' : '');
    pill.textContent = word.toUpperCase();
    ui.endChain.append(pill);
  });
  if (state.ruleHistory.length > 0) {
    ui.endDrifts.hidden = false;
    ui.endDrifts.textContent = 'Drifts faced: ' + state.ruleHistory.join('  ·  ');
  } else {
    ui.endDrifts.hidden = true;
  }
  if (!won && state.missedExample) {
    ui.endMissed.hidden = false;
    ui.endMissed.textContent = 'One that would have worked: ' + state.missedExample.toUpperCase() + ' (starts with ' + state.needLetter.toUpperCase() + ', fits "' + state.rule.label + '").';
  } else {
    ui.endMissed.hidden = true;
  }
}
