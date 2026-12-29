// ==UserScript==
// @name         Peek: press Esc twice to close
// @namespace    zenrc
// @version      1.0
// @description  Zen asks for a second Esc only when something on the peeked page has focus. This gives the page focus, so it always asks. Reads and sends nothing.
// @match        *://*/*
// @noframes
// @grant        none
// @inject-into  content
// @downloadURL  none
// @run-at       document-start
// ==/UserScript==
(() => {
  // A peeked page has a gap on both sides of it inside the window.
  const inPeek = () => {
    const left = window.mozInnerScreenX - window.screenX;
    const right = window.outerWidth - left - window.innerWidth;
    return left > 40 && right > 40;
  };
  const scroller = (el) => {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
    }
    return null;
  };
  const hold = (target) => {
    const root = document.documentElement;
    if (!root || !document.hasFocus() || !inPeek()) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    // Keep arrow keys scrolling the part of the page that was clicked.
    scroller(target)?.focus({ preventScroll: true });
    if (document.activeElement !== document.body) return;
    const had = root.hasAttribute('tabindex');
    if (!had) root.setAttribute('tabindex', '-1');
    root.style.setProperty('outline', 'none');
    root.focus({ preventScroll: true });
  };
  const soon = (target) => setTimeout(hold, 0, target);
  window.addEventListener('focus', () => soon(), true);
  window.addEventListener('blur', () => soon(), true);
  window.addEventListener('resize', () => soon());
  window.addEventListener('click', (e) => soon(e.target), true);
  document.addEventListener('DOMContentLoaded', () => soon());
  window.addEventListener('load', () => { soon(); setTimeout(hold, 800); });
})();
