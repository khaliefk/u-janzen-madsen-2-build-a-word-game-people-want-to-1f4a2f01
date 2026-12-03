// Drift Chain boot: builds the UI, wires input to the rules engine, and runs
// the word clock. With ?shot=<scene> the page stages a fixed screenshot
// scene instead and the clock stays frozen.
import { createGame, startRound, submitWord, tick, useHint, skipLetter, PHASE_PLAY, PHASE_WON, PHASE_OVER, PHASE_TITLE } from './game-state.js';
import { makeRng } from './random.js';
import { collectUi, showScreen, renderPlay, renderEnd, renderTimer, renderBanner, popGain, shakeTyped } from './render.js';
import { wireInput } from './input.js';
import { stageShot } from './shots.js';
import { playAccept, playReject, playDrift, playTimeout, playWin, playOver, toggleMute, isMuted } from './sound.js';

const ui = collectUi();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

let state;
let frozen = false;

function loadBest() {
  try {
    return Number(localStorage.getItem('drift-chain-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > loadBest()) localStorage.setItem('drift-chain-best', String(score));
  } catch {
    // Storage can be unavailable; the round still plays.
  }
}

function showBest() {
  const best = loadBest();
  ui.bestLine.textContent = best > 0 ? 'Best score so far: ' + best : 'No rounds finished yet. Set the first best score.';
}

function enterPlay() {
  showScreen(ui, 'play');
  renderPlay(ui, state);
}

function finishRound() {
  saveBest(state.score);
  showScreen(ui, 'end');
  renderEnd(ui, state);
  if (state.phase === PHASE_WON) playWin();
  else playOver();
}

const handlers = {
  start() {
    startRound(state);
    ui.typed = '';
    enterPlay();
  },
  again() {
    startRound(state);
    ui.typed = '';
    enterPlay();
  },
  toTitle() {
    state.phase = PHASE_TITLE;
    showBest();
    showScreen(ui, 'title');
  },
  restart() {
    startRound(state);
    ui.typed = '';
    enterPlay();
  },
  mute() {
    toggleMute();
    ui.muteBtn.textContent = isMuted() ? 'Sound: off' : 'Sound: on';
  },
  typeLetter(ch) {
    if (state.phase !== PHASE_PLAY) return;
    if (ui.typed.length < 16) ui.typed += ch;
    renderPlay(ui, state);
  },
  backspace() {
    ui.typed = ui.typed.slice(0, -1);
    renderPlay(ui, state);
  },
  clear() {
    ui.typed = '';
    renderPlay(ui, state);
  },
  submit() {
    if (state.phase !== PHASE_PLAY) return;
    const event = submitWord(state, ui.typed);
    if (event.accepted) {
      ui.typed = '';
      playAccept(state.streak);
      if (event.drifted) {
        playDrift();
        if (!frozen) {
          setTimeout(() => {
            state.driftBanner = false;
            renderBanner(ui, state);
          }, 1700);
        }
      }
      renderPlay(ui, state);
      popGain(ui, event.gain);
      if (state.phase === PHASE_WON) finishRound();
    } else {
      playReject();
      renderPlay(ui, state);
      shakeTyped(ui);
    }
  },
  hint() {
    const word = useHint(state);
    if (word) ui.typed = word.slice(0, 1);
    renderPlay(ui, state);
  },
  skip() {
    skipLetter(state);
    ui.typed = '';
    renderPlay(ui, state);
  },
};

if (shotName) {
  const staged = stageShot(shotName, seed);
  state = staged.state;
  ui.typed = staged.typed;
  frozen = true;
  wireInput(ui, state, handlers);
  if (state.phase === PHASE_TITLE) {
    showBest();
    showScreen(ui, 'title');
  } else if (state.phase === PHASE_WON || state.phase === PHASE_OVER) {
    showScreen(ui, 'end');
    renderEnd(ui, state);
  } else {
    enterPlay();
  }
} else {
  state = createGame(makeRng((Date.now() % 2147483647) || 7));
  wireInput(ui, state, handlers);
  showBest();
  showScreen(ui, 'title');
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.25, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!frozen && state.phase === PHASE_PLAY) {
    const event = tick(state, dt);
    if (event === 'timeout') {
      playTimeout();
      renderPlay(ui, state);
    } else if (event === 'over') {
      playTimeout();
      finishRound();
    } else {
      renderTimer(ui, state);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
