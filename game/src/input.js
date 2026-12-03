// Input: physical keyboard, the on-screen keyboard, and the buttons.
// Typing edits ui.typed; Enter submits it through the handlers main.js passes
// in, so this file never decides game rules itself.

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** Build the clickable QWERTY keyboard under the input tiles. */
export function buildKeyboard(ui, handlers) {
  ui.keyboard.innerHTML = '';
  for (const row of ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'key-row';
    for (const ch of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.textContent = ch.toUpperCase();
      key.setAttribute('aria-label', 'Type ' + ch.toUpperCase());
      key.addEventListener('click', () => handlers.typeLetter(ch));
      rowEl.append(key);
    }
    ui.keyboard.append(rowEl);
  }
  const actions = document.createElement('div');
  actions.className = 'key-row';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'key key-wide';
  back.textContent = '⌫ Back';
  back.addEventListener('click', () => handlers.backspace());
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'key key-wide key-enter';
  enter.textContent = 'Enter ⏎';
  enter.addEventListener('click', () => handlers.submit());
  actions.append(back, enter);
  ui.keyboard.append(actions);
}

/**
 * Wire every control. `handlers` supplies the game actions:
 * typeLetter, backspace, submit, clear, hint, skip, start, again, toTitle,
 * restart, mute. Keys: letters type (M included, so words like NIMBLE and
 * MANGO type in full), Backspace deletes, Enter submits, R restarts from
 * the end screen. Plain M mutes only outside the play phase, where it
 * cannot eat a typed letter; Alt+M and the Sound button mute at any time.
 */
export function wireInput(ui, state, handlers) {
  buildKeyboard(ui, handlers);
  ui.startBtn.addEventListener('click', () => handlers.start());
  ui.againBtn.addEventListener('click', () => handlers.again());
  ui.titleBtn.addEventListener('click', () => handlers.toTitle());
  ui.restartBtn.addEventListener('click', () => handlers.restart());
  ui.muteBtn.addEventListener('click', () => handlers.mute());
  ui.hintBtn.addEventListener('click', () => handlers.hint());
  ui.skipBtn.addEventListener('click', () => handlers.skip());
  ui.submitBtn.addEventListener('click', () => handlers.submit());
  ui.clearBtn.addEventListener('click', () => handlers.clear());

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey) return;
    const key = event.key;
    // Alt+M mutes in any phase without stealing a letter from typing.
    if (event.altKey) {
      if (key === 'm' || key === 'M') {
        event.preventDefault();
        handlers.mute();
      }
      return;
    }
    if (state.phase === 'title' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      handlers.start();
      return;
    }
    if ((state.phase === 'won' || state.phase === 'over') && (key === 'r' || key === 'R' || key === 'Enter')) {
      event.preventDefault();
      handlers.again();
      return;
    }
    // During play every letter types, M included. The mute shortcut lives
    // outside play (plus Alt+M and the Sound button) so it can never
    // swallow a letter from a word like NIMBLE.
    if (state.phase === 'play') {
      if (/^[a-zA-Z]$/.test(key)) {
        handlers.typeLetter(key.toLowerCase());
      } else if (key === 'Backspace') {
        event.preventDefault();
        handlers.backspace();
      } else if (key === 'Enter') {
        event.preventDefault();
        handlers.submit();
      } else if (key === 'Escape') {
        handlers.clear();
      }
      return;
    }
    if (key === 'm' || key === 'M') {
      handlers.mute();
    }
  });
}
