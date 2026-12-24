// ==UserScript==
// @name         Gmail unread count in tab name
// @namespace    zenrc
// @version      1.4
// @description  Titles the Gmail tab "Gmail (N)": N = unread in Primary + Forums mail newer than your last look at Forums. Reads counts from Gmail only; sends nothing elsewhere.
// @match        https://mail.google.com/mail/u/*
// @noframes
// @grant        none
// @inject-into  content
// @downloadURL  none
// @run-at       document-idle
// ==/UserScript==
(() => {
  const NAME = 'Gmail';
  const PRIMARY = '^smartlabel_personal';
  const FORUMS = '^smartlabel_group';
  const FORUMS_TAB = /^(論壇|论坛|Forums)/;
  const SEEN_KEY = 'gmailCountForumsSeen';
  const EVERY_MS = 60000;

  const base = location.pathname.match(/^\/mail\/u\/\d+\//)?.[0];
  if (!base || new URLSearchParams(location.search).has('view')) return;

  let count = 0;
  let original = '';
  let shown = '';
  let stopped = false;
  let busy = false;
  let last = 0;

  function render() {
    if (document.title !== shown) original = document.title;
    let next = count ? `${NAME} (${count})` : NAME;
    // Keep the subject while an email is open, so history stays searchable.
    if (/\/[A-Za-z0-9]{16,}$/.test(location.hash)) {
      const subject = original.replace(/ - \S+@\S+ - .*$/, '');
      if (subject) next += ` · ${subject}`;
    }
    if (document.title !== next) document.title = next;
    // Read it back: the browser trims and joins spaces, and comparing with the raw text would loop.
    shown = document.title;
  }

  // Like Gmail's own "new" badge: looking at the Forums tab clears its count.
  function forumsSeen() {
    const open = document.visibilityState === 'visible'
      && [...document.querySelectorAll('[role=tab][aria-selected=true]')]
        .some(tab => FORUMS_TAB.test((tab.getAttribute('aria-label') || '').trim()));
    if (open || !Number(localStorage.getItem(SEEN_KEY))) {
      localStorage.setItem(SEEN_KEY, Date.now());
    }
    return Number(localStorage.getItem(SEEN_KEY));
  }

  // Returns the feed's text, or null if it could not be read.
  async function feed(label) {
    const res = await fetch(`${location.origin}${base}feed/atom/${label}`, {
      cache: 'no-store',
      credentials: 'include', // add-on scripts don't count as same-origin in Firefox
    });
    // Signed out: stop, so the browser never keeps asking for a password.
    if (res.status === 401 || res.status === 403) stopped = true;
    return res.ok ? res.text() : null;
  }

  async function refresh() {
    if (stopped || busy) return;
    busy = true;
    last = Date.now();
    try {
      const primary = (await feed(PRIMARY))?.match(/<fullcount>(\d+)</);
      if (!primary) return;
      const forums = await feed(FORUMS);
      if (forums === null) return;
      const seen = forumsSeen();
      const fresh = [...forums.matchAll(/<issued>([^<]+)</g)]
        .filter(m => Date.parse(m[1]) > seen).length;
      count = Number(primary[1]) + fresh;
      render();
    } catch {
      // Offline: keep the last count and try again next time.
    } finally {
      busy = false;
    }
  }

  const soon = () => { if (Date.now() - last > 5000) refresh(); };
  // Answer title changes after a short pause: if anything else keeps rewriting the title
  // (a second copy of this script, say), answering at once would freeze the page.
  let waiting = 0;
  new MutationObserver(() => {
    if (document.title === shown || waiting) return;
    waiting = setTimeout(() => {
      waiting = 0;
      if (document.title !== shown) { render(); soon(); }
    }, 300);
  }).observe(document.head, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', soon);
  addEventListener('hashchange', () => setTimeout(render, 300));
  document.addEventListener('click', e => {
    if (e.target.closest?.('[role=tab]')) setTimeout(refresh, 600);
  }, true);
  setInterval(refresh, EVERY_MS);
  render();
  refresh();
})();
