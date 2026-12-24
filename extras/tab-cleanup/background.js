"use strict";
// Preview until switched on: nothing is closed while settings.on is false.
const DEFAULTS = { on: false, hours: 12 };
const KEEP = 2000; // newest archived tabs to remember
const EVERY = 5; // minutes between checks, and before the first one after a start

const settings = async () => ({ ...DEFAULTS, ...(await browser.storage.local.get("settings")).settings });
const archive = async () => (await browser.storage.local.get("archive")).archive || [];

// One job at a time, so two checks can never archive the same tab or lose an entry
let queue = Promise.resolve();
const inTurn = job => (queue = queue.then(job, job));

// Tabs whose page asked to stay open, until they are looked at again
const refused = new Map();

function isOld(tab, hours) {
  return !tab.active && !tab.pinned && !tab.audible && !tab.incognito &&
    (tab.groupId ?? -1) === -1 && (tab.splitViewId ?? -1) === -1 && // folders, groups, split views
    !(tab.sharingState && (tab.sharingState.camera || tab.sharingState.microphone || tab.sharingState.screen)) &&
    tab.status !== "loading" &&
    /^(https?|file):/.test(tab.url) &&
    refused.get(tab.id) !== tab.lastAccessed &&
    Date.now() - tab.lastAccessed > hours * 3600e3;
}

// Runs in the page: is there text the person typed and has not sent, or would the
// page ask "leave this site?" That question would stop the cleanup until answered.
function wouldLose() {
  const seen = el => el.getClientRects().length > 0;
  const look = root => {
    for (const el of root.querySelectorAll("*")) {
      if (el.localName === "textarea" && el.value.trim() && el.value !== el.defaultValue && seen(el)) return true;
      if (el.localName === "input" && /^(text|email|url|tel|number)$/.test(el.type) && el.value.trim() && el.value !== el.defaultValue && seen(el)) return true;
      if (el.isContentEditable && !(el.parentElement && el.parentElement.isContentEditable) && el.textContent.trim() && seen(el)) return true;
      const inner = el.openOrClosedShadowRoot;
      if (inner && look(inner)) return true;
    }
    return false;
  };
  if (document.designMode === "on" || look(document)) return true;
  if (!navigator.userActivation.hasBeenActive) return false; // never used: Zen would not ask
  const leave = document.createEvent("BeforeUnloadEvent");
  leave.initEvent("beforeunload", false, true);
  window.dispatchEvent(leave);
  return leave.defaultPrevented || Boolean(leave.returnValue);
}

// true, false, or null when the page cannot be read
async function unsaved(tab) {
  if (tab.discarded) return false; // asleep: no page is loaded
  try {
    const run = browser.tabs.executeScript(tab.id, { code: `(${wouldLose})()`, allFrames: true, matchAboutBlank: true, runAt: "document_end" });
    const late = new Promise((_, no) => setTimeout(no, 3000, new Error("no answer")));
    return (await Promise.race([run, late])).some(Boolean);
  } catch {
    return null;
  }
}

// What a check would close now, and the old tabs it leaves open for safety
async function review() {
  const { hours } = await settings();
  const old = (await browser.tabs.query({ windowType: "normal" })).filter(t => isOld(t, hours));
  const typed = await Promise.all(old.map(unsaved));
  const row = t => ({ id: t.id, url: t.url, title: t.title || t.url, last: t.lastAccessed });
  return {
    close: old.filter((_, i) => typed[i] === false).map(row),
    keep: old.map((t, i) => ({ ...row(t), why: typed[i] ? "may have unsaved text" : t.url.startsWith("file:") ? "local file: allow access to local files in this add-on's settings" : "could not be checked" })).filter((_, i) => typed[i] !== false),
  };
}

async function sweep() {
  if (!(await settings()).on) return 0;
  let closed = 0;
  for (const row of (await review()).close) {
    const { on, hours } = await settings();
    const tab = await browser.tabs.get(row.id).catch(() => null);
    if (!on || !tab || tab.url !== row.url || !isOld(tab, hours)) continue; // changed since the review
    const entry = { key: crypto.randomUUID(), url: tab.url, title: tab.title || tab.url, last: tab.lastAccessed, closed: Date.now() };
    // Written down before closing, so a crash cannot lose a tab
    await browser.storage.local.set({ archive: [entry, ...(await archive())].slice(0, KEEP) });
    const gone = browser.tabs.remove(tab.id).catch(() => {});
    await Promise.race([gone, new Promise(r => setTimeout(r, 3000))]); // never wait on a page's question
    if (await browser.tabs.get(tab.id).catch(() => null)) {
      refused.set(tab.id, tab.lastAccessed);
      await browser.storage.local.set({ archive: (await archive()).filter(e => e.key !== entry.key) });
    } else closed++;
  }
  return closed;
}

async function reopen(key) {
  const entry = (await archive()).find(e => e.key === key);
  if (!entry) return "gone";
  // Zen still remembers recently closed tabs, with their history and scroll position
  const recent = (await browser.sessions.getRecentlyClosed()).find(s => s.tab && s.tab.url === entry.url);
  if (recent) await browser.sessions.restore(recent.tab.sessionId);
  else if (entry.url.startsWith("file:")) return "copy"; // add-ons may not open local files
  else await browser.tabs.create({ url: entry.url });
  await browser.storage.local.set({ archive: (await archive()).filter(e => e.key !== key) });
  return "opened";
}

const actions = {
  state: async () => ({ settings: await settings(), archive: await archive(), ...(await review()) }),
  sweep,
  settings: async m => browser.storage.local.set({ settings: { on: m.on === true, hours: Number(m.hours) || DEFAULTS.hours } }),
  reopen: async m => reopen(m.key),
  forget: async m => browser.storage.local.set({ archive: (await archive()).filter(e => e.key !== m.key) }),
  forgetAll: async () => browser.storage.local.set({ archive: [] }),
};
browser.runtime.onMessage.addListener(m => (Object.hasOwn(actions, m.do) ? inTurn(() => actions[m.do](m)) : undefined));

browser.browserAction.onClicked.addListener(async () => {
  const url = browser.runtime.getURL("archive.html");
  const [open] = await browser.tabs.query({ url, currentWindow: true });
  if (open) browser.tabs.update(open.id, { active: true });
  else browser.tabs.create({ url });
});

browser.tabs.onRemoved.addListener(id => refused.delete(id));
browser.alarms.create("sweep", { delayInMinutes: EVERY, periodInMinutes: EVERY });
browser.alarms.onAlarm.addListener(() => inTurn(sweep));
