import { SCENES } from "./scenes.js";
import { createCover } from "./cover.js";
import { createViewer } from "./viewer.js";
import { createAudio } from "./audio.js";
import { XREFS, testament } from "./xrefs.js";
import { BSB } from "./bsb.js";
import { createDemo } from "./demo.js";

// Chapters shown in the codex (2, 3, 10 and 18 are intentionally left out).
const CHAPTERS = {
  1: "The Son of Man", 4: "The Throne", 5: "The Scroll & the Lamb", 6: "The Opening of the Seals",
  7: "The Great Multitude", 8: "Silence & the Trumpets", 9: "The Bottomless Pit", 11: "The Seventh Trumpet",
  12: "The Woman & the Dragon", 13: "The Two Beasts", 14: "The Lamb on Mount Zion", 15: "The Sea of Glass",
  16: "The Bowls of Wrath", 17: "Mystery, Babylon", 19: "The Rider on the White Horse", 20: "The Thousand Years",
  21: "The New Jerusalem", 22: "The River of Life",
};
const ORDER = Object.keys(CHAPTERS).map(Number).sort((a, b) => a - b);
const byChapter = (n) => SCENES.filter((s) => s.chapter === n);
const roman = (n) => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((acc, [v, r]) => { while (n >= v) { acc += r; n -= v; } return acc; }, "");

const $ = (s) => document.querySelector(s);
const views = { cover: $("#cover"), chapters: $("#chapters"), viewer: $("#viewer") };
const cover = createCover($("#cover-canvas"), $("#cover-video"));
let viewer = null; // created lazily, the first time a chapter opens
const audio = createAudio();
$("#cover-hint").textContent = `${ORDER.length} chapters · ${SCENES.length} visions · scripture & its echoes · original score`;

const state = { chapter: null, sceneId: null, variant: 0, autoRotate: true, missing: new Set() };

/* ---------------- routing ---------------- */
// #/            cover
// #/chapters    chapter seals
// #/16          chapter 16, first vision
// #/16/first-bowl
function route() {
  const [, a, b] = location.hash.split("/");
  if (!a) return showView("cover");
  if (a === "chapters") return showView("chapters");
  const ch = Number(a);
  if (!CHAPTERS[ch]) return (location.hash = "#/chapters");
  const list = byChapter(ch);
  const scene = list.find((s) => s.id === b) || list[0];
  showView("viewer");
  openScene(ch, scene.id);
}
addEventListener("hashchange", route);

function showView(name) {
  for (const [k, el] of Object.entries(views)) el.classList.toggle("is-active", k === name);
  if (name === "cover") cover.start(); else setTimeout(() => !views.cover.classList.contains("is-active") && cover.stop(), 900);
  if (name !== "viewer") audio.setMood(0);
  if (name === "viewer") { viewer ||= createViewer($("#stage"), { onStatus, onTouch }); viewer.start(); updateShift(); }
  else { viewer?.stop(); stopNarration(); if (film.mode === "film") setMode("3d"); }
}

/* ---------------- cover ---------------- */
$("#enter-btn").addEventListener("click", () => {
  audio.unlock();
  audio.open();
  flash();
  location.hash = "#/chapters";
});
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  location.hash = b.dataset.go === "cover" ? "#/" : `#/${b.dataset.go}`;
}));
function flash() { const v = $("#veil"); v.classList.remove("flash"); void v.offsetWidth; v.classList.add("flash"); }

/* ---------------- chapter seals ---------------- */
const grid = $("#seal-grid");
ORDER.forEach((ch, i) => {
  const list = byChapter(ch);
  const btn = document.createElement("button");
  btn.className = "seal";
  btn.style.setProperty("--c", list[0].accent);
  btn.style.animationDelay = `${i * 45}ms`;
  btn.innerHTML = `
    <span class="seal-count">${list.length} ${list.length === 1 ? "vision" : "visions"}</span>
    <span class="seal-medal">${roman(ch)}</span>
    <span class="seal-meta">
      <span class="eyebrow">Chapter ${ch}</span>
      <h3>${CHAPTERS[ch]}</h3>
      <p>${list.map((s) => s.title).join(" · ")}</p>
    </span>`;
  btn.addEventListener("pointermove", (e) => {
    const r = btn.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    btn.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg)`;
    btn.style.setProperty("--mx", `${x * 100}%`); btn.style.setProperty("--my", `${y * 100}%`);
  });
  btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
  btn.addEventListener("click", () => {
    audio.unlock();
    audio.setMood(ch);
    audio.gong();
    haptic([12, 50, 24]);
    btn.classList.add("breaking");
    setTimeout(() => { flash(); location.hash = `#/${ch}`; btn.classList.remove("breaking"); }, 520);
  });
  grid.appendChild(btn);
});

/* ---------------- viewer chrome ---------------- */
const tabs = $("#chapter-tabs");
ORDER.forEach((ch) => {
  const t = document.createElement("button");
  t.className = "ch-tab";
  t.textContent = ch;
  t.title = `Chapter ${ch} — ${CHAPTERS[ch]}`;
  t.dataset.ch = ch;
  t.addEventListener("click", () => (location.hash = `#/${ch}`));
  tabs.appendChild(t);
});

function openScene(ch, id) {
  const chapterChanged = state.chapter !== ch;
  if (!chapterChanged && state.sceneId === id) return;
  state.chapter = ch; state.sceneId = id; state.variant = 0;
  const scene = SCENES.find((s) => s.id === id);

  tabs.querySelectorAll(".ch-tab").forEach((t) => {
    const on = Number(t.dataset.ch) === ch;
    t.classList.toggle("is-active", on);
    if (on) t.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });
  if (chapterChanged) buildRail(ch);
  $("#scene-rail").querySelectorAll(".scene-card").forEach((c) => {
    const on = c.dataset.id === id;
    c.classList.toggle("is-active", on);
    c.setAttribute("aria-selected", on);
    if (on) c.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });
  const list = byChapter(ch), idx = list.indexOf(scene);
  $("#prev-scene").disabled = idx === 0 && ch === ORDER[0];
  $("#next-scene").disabled = idx === list.length - 1 && ch === ORDER.at(-1);

  document.documentElement.style.setProperty("--accent", scene.accent);
  views.viewer.style.setProperty("--accent", scene.accent);
  const head = $(".scene-heading");
  head.classList.remove("swap"); void head.offsetWidth; head.classList.add("swap");
  $("#scene-eyebrow").textContent = `Chapter ${roman(ch)} · Vision ${idx + 1} of ${list.length}`;
  $("#scene-title").textContent = scene.title;
  $("#scene-ref").textContent = scene.ref;
  document.title = `${scene.title} · Revelation Codex`;

  audio.setMood(ch);
  if (state.opened) audio.swell();
  state.opened = true;
  renderVerses(scene);
  hideQuote();
  touchHint();
  renderVariants(scene);
  setupFilm(scene);
  viewer.setAccent(scene.accent);
  viewer.show(scene.models[0], scene.title, { still: scene.idle === false, freeze: !!scene.freeze, front: !!scene.front, arc: scene.arc || 0, backdrop: scene.backdrop });
}

function buildRail(ch) {
  const rail = $("#scene-rail");
  rail.innerHTML = "";
  byChapter(ch).forEach((s, i) => {
    const c = document.createElement("button");
    c.className = "scene-card" + (state.missing.has(s.models[0]) ? " missing" : "");
    c.dataset.id = s.id;
    c.setAttribute("role", "tab");
    c.style.setProperty("--c", s.accent);
    c.innerHTML = `<span class="num">${i + 1}</span><b>${s.title}</b><small>${s.ref.replace("Revelation ", "Rev. ")}</small>`;
    c.addEventListener("click", () => (location.hash = `#/${ch}/${s.id}`));
    rail.appendChild(c);
  });
}

function step(dir) {
  const flat = ORDER.flatMap(byChapter);
  const i = flat.findIndex((s) => s.id === state.sceneId);
  const next = flat[i + dir];
  if (next) location.hash = `#/${next.chapter}/${next.id}`;
}
$("#prev-scene").addEventListener("click", () => step(-1));
$("#next-scene").addEventListener("click", () => step(1));
addEventListener("keydown", (e) => {
  if (!views.viewer.classList.contains("is-active") || e.target.closest("input,textarea")) return;
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "Escape") location.hash = "#/chapters";
});

// Multiple GLBs for one vision → dots to switch between them
function renderVariants(scene) {
  const box = $("#variant-dots");
  box.innerHTML = "";
  box.classList.remove("labeled");
  if (scene.models.length < 2) return;
  scene.models.forEach((url, i) => {
    const d = document.createElement("button");
    d.className = i === state.variant ? "is-active" : "";
    d.title = url.split("/").pop();
    if (scene.labels?.[i]) { d.textContent = scene.labels[i]; box.classList.add("labeled"); }
    d.addEventListener("click", () => {
      state.variant = i;
      box.querySelectorAll("button").forEach((b, j) => b.classList.toggle("is-active", j === i));
      viewer.show(url, scene.title, { still: scene.idle === false, freeze: !!scene.freeze, front: !!scene.front, arc: scene.arc || 0, backdrop: scene.backdrop });
    });
    box.appendChild(d);
  });
}

/* ---------------- model status ---------------- */
let statusTimer;
function onStatus(s) {
  const el = $("#model-status");
  clearTimeout(statusTimer);
  if (s.type === "loading") {
    statusTimer = setTimeout(() => { el.hidden = false; el.innerHTML = `Summoning vision…<div class="bar"><i></i></div>`; }, 250);
  } else if (s.type === "progress") {
    const bar = el.querySelector(".bar i");
    if (bar) bar.style.width = `${Math.round(s.value * 100)}%`;
  } else if (s.type === "missing") {
    el.hidden = false;
    el.innerHTML = `3D model not added yet — place it at <code>${s.url}</code>`;
    state.missing.add(s.url);
    document.querySelector(`.scene-card[data-id="${state.sceneId}"]`)?.classList.add("missing");
  } else {
    el.hidden = true;
    state.missing.delete(s.url);
    document.querySelector(`.scene-card[data-id="${state.sceneId}"]`)?.classList.remove("missing");
  }
}

$("#btn-rotate").addEventListener("click", (e) => {
  state.autoRotate = !state.autoRotate;
  e.currentTarget.setAttribute("aria-pressed", state.autoRotate);
  viewer.setAutoRotate(state.autoRotate);
});
$("#btn-reset").addEventListener("click", () => viewer.reset());
$("#btn-full").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
const panel = $("#scripture");
// Phones held upright get the bottom-sheet layout; everything else keeps the side panel.
const PHONE_Q = "(max-width: 820px) and (orientation: portrait)";
const isMobile = () => matchMedia(PHONE_Q).matches;
const PEEK = 60; // px of the sheet visible when collapsed: handle + passage + play

/* ---- bottom sheet (phones): drag between peek, half and full; swipe sideways for the next vision ---- */
const sheet = { state: "peek", y: 0 };
function sheetSnaps() {
  const H = panel.offsetHeight || innerHeight * 0.8;
  return { full: 0, half: Math.round(H * 0.5), peek: Math.max(0, H - PEEK) };
}
function placeSheet(y, animate = true) {
  sheet.y = y;
  panel.classList.toggle("dragging", !animate);
  panel.style.setProperty("--sheet-y", `${Math.round(y)}px`);
  const vis = Math.max(PEEK, panel.offsetHeight - y);
  views.viewer.style.setProperty("--sheet-vis", `${Math.round(vis)}px`);
  views.viewer.classList.toggle("sheet-full", y < sheetSnaps().half * 0.5);
  // Lift the figure so it stays framed in the space above the sheet.
  viewer?.setShift(0, Math.round((vis - PEEK) * 0.5));
}
function setSheet(stateName, animate = true) {
  sheet.state = stateName;
  panel.dataset.sheet = stateName;
  panel.classList.toggle("is-open", stateName !== "peek");
  $("#btn-scripture").setAttribute("aria-pressed", stateName !== "peek");
  placeSheet(sheetSnaps()[stateName], animate);
}
(() => {
  let d = null;
  const head = panel.querySelector(".scripture-head"), handle = $("#sheet-handle");
  const down = (e) => {
    if (!isMobile() || e.button > 0 || e.target.closest("button:not(.sheet-handle),select")) return;
    d = { x: e.clientX, y: e.clientY, y0: sheet.y, t: performance.now(), axis: null, id: e.pointerId, el: e.currentTarget, last: [e.clientY, performance.now()] };
  };
  const move = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) d.axis = "x";
      else if (Math.abs(dy) > 6) d.axis = "y";
      else return;
      d.el.setPointerCapture?.(e.pointerId);
    }
    if (d.axis === "y") {
      const { peek } = sheetSnaps();
      let y = d.y0 + dy;
      if (y < 0) y = y * 0.25; // rubber band past full
      if (y > peek) y = peek + (y - peek) * 0.25;
      placeSheet(y, false);
      d.last = [e.clientY, performance.now(), d.last[0], d.last[1]];
    } else {
      head.style.transform = `translateX(${dx * 0.35}px)`;
      head.style.opacity = String(1 - Math.min(Math.abs(dx) / 400, 0.5));
    }
  };
  const up = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dd = d; d = null;
    head.style.transform = ""; head.style.opacity = "";
    if (!dd.axis) { // a tap on the header: open / close
      if (e.type === "pointerup") { setSheet(sheet.state === "peek" ? "half" : "peek"); haptic(6); }
      return;
    }
    if (dd.axis === "x") {
      const dx = e.clientX - dd.x;
      if (Math.abs(dx) > 60) { haptic(10); step(dx < 0 ? 1 : -1); }
      return;
    }
    const [y1, t1, y0, t0] = dd.last;
    const v = t0 ? (y1 - y0) / Math.max(t1 - t0, 1) : 0; // px per ms
    const proj = sheet.y + v * 220;
    const snaps = sheetSnaps();
    const pick = Object.entries(snaps).sort((a, b) => Math.abs(a[1] - proj) - Math.abs(b[1] - proj))[0][0];
    setSheet(pick);
    haptic(6);
  };
  for (const el of [head, handle]) {
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
  handle.addEventListener("click", (e) => { if (isMobile()) e.preventDefault(); });
})();

function updateShift() {
  if (!viewer) return;
  if (isMobile()) { views.viewer.style.setProperty("--shift", "0px"); return setSheet(sheet.state, false); }
  views.viewer.classList.remove("sheet-full");
  const px = panel.classList.contains("is-open") ? Math.round((panel.offsetWidth + 20) / 2) : 0;
  viewer.setShift(px, 0);
  views.viewer.style.setProperty("--shift", `${px}px`);
}
function togglePanel(force) {
  if (isMobile()) {
    const open = force ?? sheet.state === "peek";
    return setSheet(open ? (sheet.state === "full" ? "full" : "half") : "peek");
  }
  const open = panel.classList.toggle("is-open", force);
  $("#btn-scripture").setAttribute("aria-pressed", open);
  updateShift();
}
addEventListener("resize", updateShift);
matchMedia(PHONE_Q).addEventListener("change", () => {
  if (!isMobile()) { panel.classList.add("is-open"); panel.style.removeProperty("--sheet-y"); }
  updateShift();
});
$("#btn-scripture").addEventListener("click", () => togglePanel());
$("#sheet-handle").addEventListener("click", () => { if (!isMobile()) togglePanel(); });
if (isMobile()) setSheet("peek", false);

/* ---- small mobile niceties ---- */
// Keep the phone screen awake while the Word is being read aloud.
let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake && "wakeLock" in navigator) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => (wake = null)); }
    else if (!on && wake) { await wake.release(); wake = null; }
  } catch { wake = null; }
}
let toastTimer;
function toast(msg, ms = 4200) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
// iPhones mute web audio with the ring/silent switch: say so once, the first time the score starts.
const isIOS = /iP(hone|ad|od)/.test(navigator.platform) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const coarse = matchMedia("(pointer: coarse)").matches;
function haptic(ms) { if (coarse) navigator.vibrate?.(ms); }
if (!document.fullscreenEnabled) $("#btn-full").hidden = true; // e.g. iPhone Safari
$("#touch-hint").textContent = coarse ? "Tap the figure to hear it" : "Touch the figure to hear it";

// Drag & drop any .glb onto the stage to preview it in the current vision
const drop = $("#drop-hint");
addEventListener("dragover", (e) => { if (views.viewer.classList.contains("is-active")) { e.preventDefault(); drop.hidden = false; } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.hidden = true; });
addEventListener("drop", (e) => {
  e.preventDefault(); drop.hidden = true;
  const f = [...(e.dataTransfer?.files || [])].find((f) => /\.(glb|gltf)$/i.test(f.name));
  if (f && viewer) viewer.showFile(f);
});

/* ---------------- scripture read-along ---------------- */
const versesEl = $("#verses");
// Translation: BSB (modern, public domain) or KJV (the original text in scenes.js / xrefs.js)
let tr = localStorage.getItem("rc-tr") === "KJV" ? "KJV" : "BSB";
const verseText = (scene, v) => (tr === "BSB" && BSB.verses[scene.id]?.[v.n]) || v.t;
const xrefText = (ref, kjv) => (tr === "BSB" && BSB.xrefs[ref]) || kjv;
const trToggle = $(".tr-toggle");
function setTr(next, rerender = true) {
  tr = next;
  localStorage.setItem("rc-tr", tr);
  trToggle.dataset.tr = tr;
  trToggle.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", b.dataset.tr === tr));
  if (!rerender || !state.sceneId) return;
  const keep = versesEl.scrollTop;
  renderVerses(SCENES.find((s) => s.id === state.sceneId));
  versesEl.style.scrollBehavior = "auto";
  versesEl.scrollTop = keep;
  versesEl.style.scrollBehavior = "";
  versesEl.querySelectorAll(".verse").forEach((n) => (n.style.animationDelay = "0ms"));
  versesEl.classList.remove("swapping"); void versesEl.offsetWidth; versesEl.classList.add("swapping");
  setTimeout(() => versesEl.classList.remove("swapping"), 700);
}
trToggle.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b.dataset.tr !== tr) { audio.swell(); setTr(b.dataset.tr); } });
setTr(tr, false);
function renderVerses(scene) {
  stopNarration();
  $("#passage-ref").textContent = scene.passage;
  versesEl.innerHTML = "";
  scene.verses.forEach((v, i) => {
    const p = document.createElement("p");
    p.className = "verse rise" + (v.c ? " cited" : "");
    p.style.animationDelay = `${i * 60}ms`;
    p.dataset.n = v.n;
    let idx = 0;
    const words = verseText(scene, v).split(" ").map((w) => { const s = `<span class="w" data-i="${idx}">${w}</span>`; idx += w.length + 1; return s; });
    p.innerHTML = `<sup>${v.n}</sup>${words.join(" ")}`;
    p.addEventListener("click", () => narrate(scene, i));
    versesEl.appendChild(p);
  });
  renderEchoes(scene);
  prefetchNarration();
  const first = versesEl.querySelector(".cited");
  if (first) requestAnimationFrame(() => { versesEl.scrollTop = Math.max(0, first.offsetTop - versesEl.offsetTop - 10); });
}

/* ---------------- echoes: cross-references from both Testaments ---------------- */
function renderEchoes(scene) {
  const list = XREFS[scene.id] || [];
  $("#echo-count").textContent = list.length;
  $("#btn-echoes").hidden = !list.length;
  if (!list.length) return;
  const sec = document.createElement("section");
  sec.className = "echoes";
  sec.id = "echoes";
  const ot = list.filter(([r]) => testament(r) === "OT").length, nt = list.length - ot;
  sec.innerHTML = `
    <h4 class="echoes-title"><span>Echoes Through Scripture</span></h4>
    <p class="echoes-intro">Passages this vision quotes, recalls or completes.</p>
    <div class="echo-filter" role="group" aria-label="Filter by testament">
      <button class="is-active" data-f="all">All ${list.length}</button>
      ${ot ? `<button data-f="OT">Old Testament ${ot}</button>` : ""}
      ${nt ? `<button data-f="NT">New Testament ${nt}</button>` : ""}
    </div>
    <div class="echo-list"></div>`;
  const box = sec.querySelector(".echo-list");
  const ch = scene.passage.match(/Revelation (\d+)/)?.[1] || scene.chapter;
  list.forEach(([ref, v, t, note]) => {
    const tm = testament(ref);
    const a = document.createElement("article");
    a.className = `echo ${tm.toLowerCase()}`;
    a.dataset.v = v; a.dataset.tm = tm;
    a.innerHTML = `<header><span class="badge">${tm}</span><b>${ref}</b><span class="tie">↳ Rev ${ch}:${v} · ${tr}</span></header><blockquote>“${xrefText(ref, t)}”</blockquote><p class="note">${note}</p>`;
    const link = (on) => versesEl.querySelectorAll(`.verse[data-n="${v}"]`).forEach((n) => n.classList.toggle("linked", on));
    a.addEventListener("pointerenter", () => link(true));
    a.addEventListener("pointerleave", () => link(false));
    a.addEventListener("click", () => {
      audio.swell();
      const n = versesEl.querySelector(`.verse[data-n="${v}"]`);
      if (n) { link(true); n.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => link(false), 2200); }
    });
    box.appendChild(a);
  });
  sec.querySelector(".echo-filter").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    sec.querySelectorAll(".echo-filter button").forEach((x) => x.classList.toggle("is-active", x === b));
    box.querySelectorAll(".echo").forEach((x) => x.classList.toggle("hide", b.dataset.f !== "all" && x.dataset.tm !== b.dataset.f));
  });
  versesEl.appendChild(sec);
}
$("#btn-echoes").addEventListener("click", () => {
  if (isMobile()) setSheet("full"); else if (!panel.classList.contains("is-open")) togglePanel(true);
  $("#echoes")?.scrollIntoView({ behavior: "smooth", block: "start" });
});

let narr = null;
const narrBtn = $("#btn-narrate");
function setNarrBtn(on) {
  narrBtn.classList.toggle("is-playing", on);
  narrBtn.querySelector("span").textContent = on ? "Stop" : "Narrate";
  narrBtn.querySelector("svg").innerHTML = on ? '<rect x="7" y="6" width="10" height="12" rx="1"/>' : '<path d="M8 5v14l11-7z"/>';
}
/* Voices: rank what the system offers so narration is as clear as possible.
   Premium / Enhanced (macOS downloads), Natural / Neural (Edge, Windows) and Google voices first;
   novelty and robotic voices are never chosen. */
const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Kathy|Grandma|Grandpa|Rocko|Eddy|Flo|Reed|Sandy|Shelley/i;
function voiceScore(v) {
  let s = 0;
  if (/premium/i.test(v.name)) s += 60;
  else if (/enhanced/i.test(v.name)) s += 45;
  if (/natural|neural|online/i.test(v.name)) s += 50;
  if (/^Google/i.test(v.name)) s += 35;
  if (/Daniel|Serena|Jamie|Arthur|Ava|Zoe|Evan|Nathan|Matilda|Oliver|Stephanie|Kate|Martha|Ryan|Sonia|Libby|Guy|Aria|Jenny|Samantha|Allison|Susan|Tom|Alex/i.test(v.name)) s += 15;
  if (/en-GB/i.test(v.lang)) s += 6; else if (/en-US/i.test(v.lang)) s += 4;
  return s;
}
function voiceList() {
  if (!("speechSynthesis" in window)) return [];
  return speechSynthesis.getVoices()
    .filter((v) => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name))
    .sort((x, y) => voiceScore(y) - voiceScore(x) || x.name.localeCompare(y.name));
}
function pickVoice() {
  const vs = voiceList();
  const saved = localStorage.getItem("rc-voice");
  return vs.find((v) => v.name === saved) || vs[0] || null;
}
const voiceSel = $("#voice-select");
/* Recorded narration (natural neural voices, pre-rendered with Kokoro: see tools/make_narration.py).
   Chosen by default; system voices remain as a fallback. Choice stored as "rec:<id>" or a system voice name. */
let recVoices = [];
const NARRATOR_KEY = "rc-narrator";
function recordedVoice() {
  const s = localStorage.getItem(NARRATOR_KEY);
  if (s && !s.startsWith("rec:")) return null; // the visitor picked a system voice
  const id = s?.slice(4);
  return (recVoices.find((v) => v.id === id) || recVoices[0])?.id || null;
}
fetch("media/narration/voices.json").then((r) => (r.ok ? r.json() : [])).then((v) => {
  recVoices = Array.isArray(v) ? v : [];
  if (recVoices.length) { narrBtn.hidden = false; fillVoices(); prefetchNarration(); }
}).catch(() => {});
function fillVoices() {
  const vs = voiceList(), cur = pickVoice(), rec = recordedVoice();
  if (!vs.length && !recVoices.length) { voiceSel.hidden = true; return; }
  voiceSel.hidden = false;
  const recOpts = recVoices.map((v) => `<option value="rec:${v.id}"${v.id === rec ? " selected" : ""}>${v.label} · ${v.desc}</option>`).join("");
  const label = (v) => {
    const q = /premium|natural|neural/i.test(v.name) ? " ★★" : /enhanced|online|^google/i.test(v.name) ? " ★" : "";
    return `${v.name.replace(/\s*\(.*?\)\s*/g, " ").trim()} · ${v.lang.replace("_", "-")}${q}`;
  };
  const sysOpts = vs.map((v) => `<option value="${v.name}"${!rec && v === cur ? " selected" : ""}>${label(v)}</option>`).join("") +
    (vs.some((v) => voiceScore(v) >= 45) ? "" : `<option disabled>Tip: add Premium voices in your system's speech settings</option>`);
  voiceSel.innerHTML = recOpts
    ? `<optgroup label="Natural voices (recorded)">${recOpts}</optgroup>${vs.length ? `<optgroup label="This device's voices">${sysOpts}</optgroup>` : ""}`
    : sysOpts;
}
if ("speechSynthesis" in window) { fillVoices(); speechSynthesis.addEventListener?.("voiceschanged", fillVoices); }
voiceSel.addEventListener("change", () => {
  localStorage.setItem(NARRATOR_KEY, voiceSel.value);
  if (!voiceSel.value.startsWith("rec:")) localStorage.setItem("rc-voice", voiceSel.value);
  prefetchNarration();
  const wasReading = narr;
  stopNarration();
  if (wasReading) return narrate(wasReading.scene, wasReading.i);
  if (recordedVoice()) { const sc = SCENES.find((x) => x.id === state.sceneId); if (sc) narrate(sc, 0, { preview: 4.5 }); return; }
  const u = new SpeechSynthesisUtterance("In the beginning was the Word.");
  u.voice = pickVoice(); u.rate = RATE; speechSynthesis.speak(u);
});

/* Speech-friendly text. Every change keeps the length, so word highlighting stays in sync. */
const RATE = 0.88;
function speakable(t) {
  return t
    .replace(/\bLORD\b/g, "Lord").replace(/\bGOD\b/g, "God")
    .replace(/[“”"‘’](?=\s|$)|(?<=\s|^)[“”"‘’]/g, " ") // stray quotation marks, not apostrophes
    .replace(/—/g, ",").replace(/…/g, ",");
}
// Split at sentence and clause ends so each phrase gets a natural pause (and long verses aren't cut off).
function phrases(t) {
  const out = [];
  const re = /[^.;:?!]+[.;:?!]*["”’)]*\s*/g;
  let m;
  while ((m = re.exec(t))) if (m[0].trim()) out.push({ text: m[0], at: m.index });
  return out.length ? out : [{ text: t, at: 0 }];
}

const narrReady = {}; // timings already loaded, keyed like narrMeta
const narrMeta = new Map(); // "<voice>/<tr>/<scene>" -> Promise<timings | null>
const narrUrl = (v, scene) => `media/narration/${v}/${tr}/${scene.id}`;
function narrTimings(v, scene) {
  const key = narrUrl(v, scene);
  if (!narrMeta.has(key)) narrMeta.set(key, fetch(`${key}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return narrMeta.get(key);
}
function prefetchNarration() {
  const v = recordedVoice(), scene = SCENES.find((x) => x.id === state.sceneId);
  if (v && scene) narrTimings(v, scene).then((m) => { m && (narrReady[narrUrl(v, scene)] = m); });
}
// One reusable <audio>: iPhones only let an element play after it was started by a tap.
const narrAudio = new Audio();
narrAudio.preload = "auto";
function narrateRecorded(scene, from, v, opts = {}) {
  const base = narrUrl(v, scene);
  const ready = narrReady[base];
  const start = ready?.verses[from]?.start ?? 0;
  const run = (narr = { scene, i: from, rec: true });
  versesEl.classList.add("reading");
  setNarrBtn(true);
  audio.duck(true);
  keepAwake(true);
  narrAudio.src = `${base}.m4a#t=${start}`;
  narrAudio.playbackRate = 1;
  const p = narrAudio.play(); // started inside the tap
  p?.catch?.(() => { if (narr === run) { stopNarration(); narrate(scene, from, { system: true }); } });
  const nodes = [...versesEl.querySelectorAll(".verse")];
  narrTimings(v, scene).then((meta) => {
    if (narr !== run) return;
    if (!meta) { stopNarration(); return narrate(scene, from, { system: true }); }
    narrReady[base] = meta;
    if (!ready && from > 0) narrAudio.currentTime = meta.verses[from]?.start ?? 0;
    const stopAt = opts.preview ? (meta.verses[from]?.start ?? 0) + opts.preview : Infinity;
    let vi = -1, lastLit = null;
    const tick = () => {
      if (narr !== run) return;
      const t = narrAudio.currentTime;
      if (t >= stopAt) return stopNarration();
      let k = meta.verses.findIndex((x, j) => t < (meta.verses[j + 1]?.start ?? Infinity));
      if (k < 0) k = meta.verses.length - 1;
      if (k !== vi) {
        vi = k; run.i = k;
        nodes.forEach((n, j) => n.classList.toggle("now", j === k));
        nodes[k]?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const words = nodes[k] ? nodes[k].querySelectorAll(".w") : [];
      const times = meta.verses[k].words;
      let w = -1;
      if (t <= meta.verses[k].end + 0.05) for (let i = 0; i < times.length && times[i] <= t; i++) w = i;
      const el = words[w] || null;
      if (el !== lastLit) { lastLit?.classList.remove("lit"); el?.classList.add("lit"); lastLit = el; }
      run.raf = requestAnimationFrame(tick);
    };
    run.raf = requestAnimationFrame(tick);
  });
  narrAudio.onended = () => { if (narr === run) stopNarration(); };
}

function narrate(scene, from = 0, opts = {}) {
  if (film.mode === "film") film.v.pause();
  const v = !opts.system && recordedVoice();
  if (v) { stopNarration(); return narrateRecorded(scene, from, v, opts); }
  if (!("speechSynthesis" in window)) return;
  stopNarration();
  const run = (narr = { scene, i: from });
  versesEl.classList.add("reading");
  setNarrBtn(true);
  audio.duck(true);
  keepAwake(true);
  const nodes = [...versesEl.querySelectorAll(".verse")];
  const speakVerse = () => {
    if (narr !== run) return;
    if (run.i >= scene.verses.length) return stopNarration();
    nodes.forEach((n, j) => n.classList.toggle("now", j === run.i));
    const node = nodes[run.i];
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    const words = [...node.querySelectorAll(".w")];
    const parts = phrases(speakable(verseText(scene, scene.verses[run.i])));
    let k = 0;
    const light = (ci) => words.forEach((w) => w.classList.toggle("lit", Number(w.dataset.i) <= ci && ci < Number(w.dataset.i) + w.textContent.length + 1));
    const speakPart = () => {
      if (narr !== run) return;
      if (k >= parts.length) {
        words.forEach((w) => w.classList.remove("lit"));
        run.i++;
        run.pause = setTimeout(speakVerse, 450); // a breath between verses
        return;
      }
      const part = parts[k++];
      const u = new SpeechSynthesisUtterance(part.text.trim());
      const lead = part.text.length - part.text.trimStart().length;
      u.voice = pickVoice(); u.lang = u.voice?.lang || "en-GB"; u.rate = RATE; u.pitch = 1;
      u.onstart = () => light(part.at + lead);
      u.onboundary = (e) => { if (!e.name || e.name === "word") light(part.at + lead + e.charIndex); };
      u.onend = speakPart;
      u.onerror = (e) => { if (narr === run && e.error !== "interrupted" && e.error !== "canceled") stopNarration(); };
      speechSynthesis.speak(u);
    };
    speakPart();
  };
  speakVerse();
}
function stopNarration() {
  if (narr?.pause) clearTimeout(narr.pause);
  if (narr?.raf) cancelAnimationFrame(narr.raf);
  if (narr?.rec) { narrAudio.onended = null; narrAudio.pause(); }
  narr = null;
  audio.duck(false);
  keepAwake(false);
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  versesEl.classList.remove("reading");
  versesEl.querySelectorAll(".now,.lit").forEach((n) => n.classList.remove("now", "lit"));
  setNarrBtn(false);
}
narrBtn.addEventListener("click", () => {
  if (narr) return stopNarration();
  const scene = SCENES.find((s) => s.id === state.sceneId);
  narrate(scene, 0);
});
if (!("speechSynthesis" in window)) { narrBtn.hidden = true; voiceSel.hidden = true; } // shown again once recordings load

/* ---------------- sound ---------------- */
const soundBtn = $("#sound-btn");
audio.onChange(({ enabled, playing }) => {
  soundBtn.setAttribute("aria-pressed", enabled);
  soundBtn.classList.toggle("is-playing", enabled && playing);
  soundBtn.title = enabled ? "Sound on: generative score (M to mute)" : "Sound off (M to turn on)";
});
audio.onChange(({ enabled, playing }) => {
  if (isIOS && enabled && playing && !localStorage.getItem("rc-ios-tip")) {
    localStorage.setItem("rc-ios-tip", "1");
    setTimeout(() => toast("🎵 The score is playing. No sound? Flip your iPhone's silent switch off."), 1200);
  }
});
soundBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!audio.playing && audio.enabled) audio.unlock(); else audio.toggle();
});
// Browsers only allow sound after a gesture: the first click or key anywhere starts the score.
const firstGesture = (e) => {
  if (e.target.closest?.("#sound-btn")) return;
  audio.unlock();
  removeEventListener("pointerdown", firstGesture, true);
  removeEventListener("keydown", firstGesture, true);
};
addEventListener("pointerdown", firstGesture, true);
addEventListener("touchend", () => audio.unlock(), { capture: true, once: true }); // older iOS only unlocks on touchend
addEventListener("keydown", firstGesture, true);
addEventListener("keydown", (e) => { if ((e.key === "m" || e.key === "M") && !e.target.closest("input,textarea")) audio.toggle(); });
if (audio.enabled) soundBtn.classList.add("nudge");

/* ---------------- touch a figure ---------------- */
// Clicking the model rings a chime in the key of the score and lets the figure "speak" its verse.
const quote = $("#stage-quote");
let quoteTimer, touches = 0;
function onTouch() {
  audio.unlock();
  audio.chime();
  haptic(18);
  touches++;
  $("#touch-hint").classList.remove("show");
  const scene = SCENES.find((s) => s.id === state.sceneId);
  const cited = scene.verses.filter((v) => v.c);
  const pool = cited.length ? cited : scene.verses;
  const v = pool[(touches - 1) % pool.length];
  const ch = scene.passage.match(/Revelation (\d+)/)?.[1] || scene.chapter;
  const vt = verseText(scene, v);
  quote.innerHTML = `“${vt}”<cite>Revelation ${ch}:${v.n}</cite>`;
  quote.classList.remove("show"); void quote.offsetWidth; quote.classList.add("show");
  clearTimeout(quoteTimer);
  quoteTimer = setTimeout(hideQuote, Math.min(12000, 3500 + vt.length * 45));
  const node = versesEl.querySelector(`.verse[data-n="${v.n}"]`);
  if (node) { node.classList.remove("flash"); void node.offsetWidth; node.classList.add("flash"); node.scrollIntoView({ behavior: "smooth", block: "center" }); }
}
function hideQuote() { clearTimeout(quoteTimer); quote.classList.remove("show"); }
let hintTimer;
function touchHint() {
  const el = $("#touch-hint");
  el.classList.remove("show");
  clearTimeout(hintTimer);
  if (touches > 1) return;
  hintTimer = setTimeout(() => el.classList.add("show"), 2600);
  setTimeout(() => el.classList.remove("show"), 9000);
}

/* ---------------- film: watch a vision as a motion picture ---------------- */
// A scene with "video": {src, poster, shake} gets a 3D Vision / Watch Film switch. The film opens
// through an iris that "breaks the seal", the stage quakes, the music bows out, and the passage runs
// beneath it as scripture subtitles (each verse timed by its length) while the reading panel follows along.
const film = { el: $("#film"), v: $("#film-video"), tabs: $("#mode-tabs"), scene: null, mode: "3d", cues: [], cue: -1, raf: 0,
  cc: localStorage.getItem("rc-cc") !== "off" };
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
function setupFilm(scene) {
  if (film.mode === "film") setMode("3d");
  film.scene = scene;
  const has = !!scene.video;
  film.tabs.hidden = !has;
  views.viewer.classList.toggle("has-film", has);
  film.tabs.style.setProperty("--c", scene.accent);
  film.el.style.setProperty("--c", scene.accent);
  film.cues = []; film.cue = -1;
}
function buildCues() {
  const sc = film.scene, d = film.v.duration;
  if (!sc || !isFinite(d) || !d) return;
  // A film can subtitle only the verses it actually shows ("video": { "verses": [12] }).
  const pick = sc.video?.verses, vs = pick ? sc.verses.filter((v) => pick.includes(v.n)) : sc.verses;
  const texts = vs.map((v) => verseText(sc, v));
  const total = texts.reduce((a, t) => a + t.length, 0);
  const lead = Math.min(1.2, d * 0.06), span = d - lead - Math.min(1.2, d * 0.06);
  let t = lead;
  const ch = sc.passage.match(/Revelation (\d+)/)?.[1] || sc.chapter;
  film.cues = vs.map((v, i) => { const len = span * texts[i].length / total; const c = { n: v.n, text: texts[i], ref: `Revelation ${ch}:${v.n}`, start: t, end: t + len }; t += len; return c; });
  film.el.querySelector(".film-verses").innerHTML = film.cues.map((c) => `<i style="left:${(c.start / d) * 100}%" title="Verse ${c.n}"><b>${c.n}</b></i>`).join("");
}
function showCue(i) {
  if (i === film.cue) return;
  film.cue = i;
  const box = film.el.querySelector(".film-cc"), c = film.cues[i];
  box.classList.remove("in"); void box.offsetWidth;
  versesEl.querySelectorAll(".verse.linked").forEach((n) => n.classList.remove("linked"));
  if (!c) return;
  box.querySelector("p").textContent = c.text;
  box.querySelector("cite").textContent = c.ref;
  box.classList.add("in");
  const node = versesEl.querySelector(`.verse[data-n="${c.n}"]`);
  if (node) { node.classList.add("linked"); node.scrollIntoView({ behavior: "smooth", block: "center" }); }
}
function filmTick() {
  const v = film.v, d = v.duration || 1, t = v.currentTime;
  film.el.querySelector(".film-fill").style.transform = `scaleX(${t / d})`;
  film.el.querySelector("input").value = Math.round((t / d) * 1000);
  film.el.querySelector(".film-time").textContent = `${fmt(t)} / ${fmt(d)}`;
  if (!film.cues.length) buildCues();
  showCue(film.cues.findIndex((c) => t >= c.start && t < c.end));
  if (!v.paused) film.raf = requestAnimationFrame(filmTick);
}
function setMode(mode) {
  if (mode === "film" && !film.scene?.video) return;
  film.mode = mode;
  film.tabs.dataset.mode = mode;
  film.tabs.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-selected", b.dataset.mode === mode));
  views.viewer.classList.toggle("film-on", mode === "film");
  if (mode === "film") {
    const { src, poster } = film.scene.video;
    stopNarration(); hideQuote();
    if (film.v.dataset.src !== src) { film.v.dataset.src = src; film.v.poster = poster || ""; film.v.src = src; film.cues = []; }
    film.el.hidden = false;
    film.el.classList.toggle("cc-off", !film.cc);
    film.el.querySelector('[data-f="cc"]').setAttribute("aria-pressed", film.cc);
    film.el.classList.remove("open", "ended"); void film.el.offsetWidth; film.el.classList.add("open");
    viewer?.setAutoRotate(false);
    audio.gong();
    haptic([30, 40, 60, 40, 90]);
    if (film.scene.video.shake) { views.viewer.classList.remove("quake"); void views.viewer.offsetWidth; views.viewer.classList.add("quake"); setTimeout(() => views.viewer.classList.remove("quake"), 1400); }
    film.v.currentTime = 0;
    film.v.play().catch(() => film.el.classList.add("paused"));
  } else {
    film.v.pause();
    showCue(-1);
    film.el.classList.remove("open");
    setTimeout(() => { if (film.mode !== "film") film.el.hidden = true; }, 650);
    viewer?.setAutoRotate(state.autoRotate);
  }
}
film.tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b && b.dataset.mode !== film.mode) { audio.unlock(); setMode(b.dataset.mode); } });
film.v.loop = true; // the vision plays on, over and over, until you return to 3D
film.v.addEventListener("loadedmetadata", buildCues);
film.v.addEventListener("play", () => { film.el.classList.remove("paused", "ended"); audio.hush(true); keepAwake(true); cancelAnimationFrame(film.raf); film.raf = requestAnimationFrame(filmTick); });
film.v.addEventListener("pause", () => { film.el.classList.add("paused"); if (narr) audio.duck(true); else audio.hush(false); keepAwake(false); filmTick(); });
film.v.addEventListener("ended", () => { film.el.classList.add("ended"); showCue(-1); });
film.el.querySelector(".film-big").addEventListener("click", () => { if (film.v.ended) film.v.currentTime = 0; film.v.play().catch(() => {}); });
film.v.addEventListener("click", () => (film.v.paused ? film.v.play().catch(() => {}) : film.v.pause()));
film.el.querySelector("input").addEventListener("input", (e) => { film.v.currentTime = (e.target.value / 1000) * (film.v.duration || 0); filmTick(); });
film.el.querySelector(".film-bar").addEventListener("click", (e) => {
  const f = e.target.closest("[data-f]")?.dataset.f;
  if (f === "play") film.v.paused ? film.v.play().catch(() => {}) : film.v.pause();
  if (f === "mute") { film.v.muted = !film.v.muted; film.el.classList.toggle("muted", film.v.muted); }
  if (f === "cc") { film.cc = !film.cc; localStorage.setItem("rc-cc", film.cc ? "on" : "off"); film.el.classList.toggle("cc-off", !film.cc); e.target.closest("button").setAttribute("aria-pressed", film.cc); }
  if (f === "close") setMode("3d");
});
addEventListener("keydown", (e) => {
  if (film.mode !== "film" || document.body.classList.contains("touring") || e.target.closest?.("input,textarea,select")) return;
  if (e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); film.v.paused ? film.v.play().catch(() => {}) : film.v.pause(); }
  if (e.key === "Escape") { e.stopImmediatePropagation(); setMode("3d"); }
}, true);

/* ---------------- guided tour (presentation mode) ---------------- */
const demo = createDemo({
  $, SCENES, CHAPTERS, byChapter, audio, roman,
  getViewer: () => viewer,
  currentScene: () => SCENES.find((s) => s.id === state.sceneId),
  isMobile, setSheet, togglePanel, pickVoice, verseText, updateShift,
  getTr: () => tr, setTr, recordedVoice,
  isNarrating: () => !!narr,
  stopNarration,
  setAutoRotate(on) {
    state.autoRotate = on;
    $("#btn-rotate").setAttribute("aria-pressed", on);
    viewer?.setAutoRotate(on);
  },
});
document.querySelectorAll("[data-tour]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); demo.start(); }));

route();
