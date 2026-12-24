"use strict";
const $ = id => document.getElementById(id);
const ask = message => browser.runtime.sendMessage(message);
let state;

function ago(time) {
  const m = Math.max(1, Math.round((Date.now() - time) / 60e3)), h = Math.round(m / 60), d = Math.round(h / 24);
  const [n, unit] = m < 60 ? [m, "minute"] : h < 48 ? [h, "hour"] : [d, "day"];
  return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
}
function toast(text) {
  $("toast").textContent = text; $("toast").hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => ($("toast").hidden = true), 4000);
}
function row(item, detail, ...buttons) {
  const li = document.createElement("li"), what = document.createElement("div"), title = document.createElement("div"), small = document.createElement("small");
  what.className = "what"; title.textContent = item.title; what.title = item.url;
  const u = new URL(item.url);
  small.textContent = `${u.host || "Local file"} · ${detail}`;
  what.append(title, small); li.append(what);
  for (const [label, act] of buttons) { const b = document.createElement("button"); b.textContent = label; b.onclick = act; li.append(b); }
  return li;
}
function fill(list, rows, empty) {
  if (!rows.length && empty) { const p = document.createElement("li"); p.className = "empty"; p.textContent = empty; rows = [p]; }
  list.replaceChildren(...rows);
}
async function reopen(item) {
  const result = await ask({ do: "reopen", key: item.key });
  if (result === "copy") { await navigator.clipboard.writeText(item.url); toast("Address copied. Zen lets only you open local files: paste it in a new tab."); }
  load();
}
function showArchive() {
  const words = $("find").value.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = state.archive.filter(e => words.every(w => `${e.title} ${e.url}`.toLowerCase().includes(w)));
  fill($("arch"), hits.map(e => row(e, `closed ${ago(e.closed)}`, ["Reopen", () => reopen(e)], ["Remove", async () => { await ask({ do: "forget", key: e.key }); load(); }])),
    state.archive.length ? "No closed tab matches." : "Nothing closed yet.");
}
async function load() {
  state = await ask({ do: "state" });
  const { on, hours } = state.settings, n = state.close.length;
  $("on").checked = on; $("hours").value = String(hours);
  $("mode").textContent = on ? "On" : "Preview only: nothing is closed";
  $("dueTitle").textContent = `${on ? "Closing at the next check" : "Would be closed now"} (${n})`;
  $("now").hidden = !on || !n;
  fill($("due"), state.close.map(t => row(t, `last looked at ${ago(t.last)}`)), "No tab is old enough.");
  $("keptBox").hidden = !state.keep.length;
  fill($("kept"), state.keep.map(t => row(t, t.why)));
  $("archTitle").textContent = `Closed tabs (${state.archive.length})`;
  $("find").hidden = $("clear").hidden = !state.archive.length;
  showArchive();
}
const save = async () => { await ask({ do: "settings", on: $("on").checked, hours: $("hours").value }); load(); };
$("on").onchange = $("hours").onchange = save;
$("find").oninput = showArchive;
$("now").onclick = async () => { const n = await ask({ do: "sweep" }); toast(`Closed ${n} tab${n === 1 ? "" : "s"}`); load(); };
$("clear").onclick = async () => { if (confirm("Clear the whole list of closed tabs? This cannot be undone.")) { await ask({ do: "forgetAll" }); load(); } };
document.addEventListener("visibilitychange", () => document.hidden || load());
load();
