// Guided Tour: a self-driving presentation of the codex for an audience.
// A phantom cursor glides to the real controls and presses them, a spotlight follows it,
// a presenter voice explains each step (captions reveal word by word), and a story-style
// timeline at the top lets the presenter jump, pause or replay.
//   Start: cover button, the "T" key, or open the site with ?tour
//   During: Space pause · ← → previous/next step · V presenter voice · Esc end

const ABORT = Symbol("tour-abort");

export function createDemo(app) {
  const { $, SCENES, CHAPTERS, byChapter, audio } = app;
  const roman = app.roman;

  /* ---------------- layer ---------------- */
  const root = document.createElement("div");
  root.id = "tour";
  root.className = "tour";
  root.hidden = true;
  root.innerHTML = `
    <div class="tour-shield" title="Click to pause or resume"></div>
    <div class="tour-letterbox top"></div><div class="tour-letterbox bottom"></div>
    <div class="tour-spot"><i></i></div>
    <aside class="tour-title" aria-live="polite">
      <span class="tt-numeral" aria-hidden="true"></span>
      <div class="tt-page">
        <span class="eyebrow"></span>
        <h2></h2>
        <i class="tt-rule" aria-hidden="true"></i>
        <blockquote></blockquote>
        <cite class="tt-cite"></cite>
        <ol class="tt-stops" aria-label="Journey"></ol>
      </div>
    </aside>
    <div class="tour-segs" role="tablist" aria-label="Tour chapters"></div>
    <div class="tour-cursor" aria-hidden="true"><span class="halo"></span><svg viewBox="0 0 32 32"><path d="M6 3l19 12.5-8.2 1.6 4.9 9.6-3.6 1.8-4.9-9.7L6 25z"/></svg></div>
    <section class="tour-card" role="status" aria-live="polite">
      <header><span class="tour-badge"><b></b> Guided Tour</span><span class="tour-count"></span></header>
      <p class="tour-text"></p>
      <footer>
        <button type="button" data-a="prev" title="Previous step (←)" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" data-a="pause" title="Pause (Space)" aria-label="Pause"><svg viewBox="0 0 24 24"><path class="i-pause" d="M8 5v14M16 5v14"/><path class="i-play" d="M8 5v14l11-7z"/></svg></button>
        <button type="button" data-a="next" title="Next step (→)" aria-label="Next step"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        <button type="button" data-a="voice" class="voice" title="Presenter voice (V)" aria-pressed="true">Voice</button>
        <button type="button" data-a="exit" class="exit" title="End the tour (Esc)">End tour</button>
      </footer>
    </section>
    <div class="tour-pausemark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></div>
    <section class="tour-final">
      <p class="eyebrow">The End of the Tour</p>
      <h2>Now it’s your turn.</h2>
      <p>Break any seal to stand before its visions. Touch the figures, read along, and follow the echoes.</p>
      <div class="tour-final-btns">
        <button type="button" data-a="explore" class="primary">Explore on my own</button>
        <button type="button" data-a="replay">Replay the tour</button>
      </div>
    </section>
    <section class="tour-splash">
      <p class="eyebrow">Presentation Mode</p>
      <h2>The Revelation Codex</h2>
      <p>A guided tour. Sit back: the codex will show itself.</p>
      <button type="button" data-a="begin" class="primary">▶ Begin the tour</button>
      <small>Space pause · ← → skip · V voice · Esc end</small>
    </section>`;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  const cursor = q(".tour-cursor"), spotEl = q(".tour-spot"), card = q(".tour-card"), textEl = q(".tour-text");
  const segsEl = q(".tour-segs"), titleEl = q(".tour-title");

  /* ---------------- state ---------------- */
  let active = false, paused = false, token = 0, index = 0;
  let voiceOn = localStorage.getItem("rc-tour-voice") !== "off";
  const cur = { x: innerWidth * 0.5, y: innerHeight * 0.62 };
  let hoverEl = null, homeTr = null;

  /* ---------------- primitives (all abortable, all respect pause) ---------------- */
  const check = (t) => { if (t !== token || !active) throw ABORT; };
  async function wait(t, ms) {
    let left = ms, last = performance.now();
    while (left > 0) {
      await new Promise((r) => setTimeout(r, Math.min(left, 80)));
      check(t);
      const now = performance.now();
      if (!paused) left -= now - last;
      last = now;
    }
  }
  async function until(t, fn, timeout = 12000) {
    const t0 = performance.now();
    while (!fn()) {
      if (performance.now() - t0 > timeout) return false;
      await wait(t, 100);
    }
    return true;
  }
  const rectOf = (target) => {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return null;
    if (el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      return r.width || r.height ? r : null;
    }
    return el; // already a rect-like {left, top, width, height}
  };
  const centerOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  // Spotlight: everything dims except the target, with a breathing ring.
  function spot(target, pad = 10, radius = 18) {
    const r = target && rectOf(target);
    if (!r) { spotEl.classList.remove("on"); return; }
    spotEl.classList.add("on");
    Object.assign(spotEl.style, {
      left: `${r.left - pad}px`, top: `${r.top - pad}px`,
      width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px`, borderRadius: `${radius}px`,
    });
    placeCard(r);
  }
  // Keep the caption on the opposite half of the screen from whatever is spotlit.
  function placeCard(r) {
    const c = r ? centerOf(r) : { y: 0 };
    card.classList.toggle("at-top", c.y > innerHeight * 0.55);
  }

  // Real hover under the phantom cursor (seals tilt, figures glow).
  function hoverAt(x, y) {
    const el = document.elementsFromPoint(x, y).find((n) => !root.contains(n));
    if (el !== hoverEl) {
      hoverEl?.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false }));
      hoverEl = el;
    }
    el?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: x, clientY: y }));
  }

  // Glide the cursor along a gentle arc, leaving a trail of light.
  async function moveTo(t, x, y, { hover = false } = {}) {
    const x0 = cur.x, y0 = cur.y, d = Math.hypot(x - x0, y - y0);
    if (d < 2) return;
    const ms = Math.min(1300, 450 + d * 0.9);
    const nx = -(y - y0) / d, ny = (x - x0) / d, bend = Math.min(120, d * 0.22) * (x > x0 ? 1 : -1);
    const cx = (x0 + x) / 2 + nx * bend, cy = (y0 + y) / 2 + ny * bend;
    cursor.classList.add("moving");
    let el = 0, last = performance.now(), n = 0;
    while (el < ms) {
      await new Promise((r) => requestAnimationFrame(r));
      check(t);
      const now = performance.now();
      if (!paused) el += now - last;
      last = now;
      const k = Math.min(el / ms, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cur.x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x;
      cur.y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y;
      cursor.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
      if (++n % 2 === 0) trail(cur.x, cur.y);
      if (hover && n % 3 === 0) hoverAt(cur.x, cur.y);
    }
    cursor.classList.remove("moving");
  }
  function trail(x, y) {
    const s = document.createElement("i");
    s.className = "tour-trail";
    s.style.transform = `translate(${x}px, ${y}px)`;
    root.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }
  async function press(t, action) {
    cursor.classList.add("press");
    const rip = document.createElement("i");
    rip.className = "tour-ripple";
    rip.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
    root.appendChild(rip);
    setTimeout(() => rip.remove(), 900);
    await wait(t, 160);
    action?.();
    cursor.classList.remove("press");
    await wait(t, 240);
  }
  // Point at an element (spotlight + cursor), optionally press it.
  async function point(t, target, { click = false, pad, radius, at } = {}) {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    const inList = !!el?.closest?.("#verses");
    if (el?.scrollIntoView && !at) el.scrollIntoView({ block: inList ? "center" : "nearest", inline: "nearest", behavior: "smooth" });
    await wait(t, inList ? 650 : 120);
    const r = rectOf(el);
    if (!r) return false;
    spot(r, pad, radius);
    const c = at || centerOf(r);
    await moveTo(t, c.x, c.y, { hover: true });
    if (click) await press(t, () => (typeof click === "function" ? click() : el.click()));
    return true;
  }
  function figureRect() {
    const p = app.getViewer()?.figurePoint();
    if (!p) return null;
    const s = Math.min(innerWidth, innerHeight) * 0.3;
    return { left: p.x - s * 0.7, top: p.y - s, width: s * 1.4, height: s * 1.9 };
  }

  /* ---------------- presenter voice + captions ---------------- */
  // Recorded presenter lines (natural voice) when available, else the device's speech engine.
  const tourAudio = new Audio();
  let tourIndex = null, tourVoice = null;
  function loadTourVoice() {
    const v = app.recordedVoice?.();
    if (!v || v === tourVoice) return;
    tourVoice = v; tourIndex = null;
    fetch(`media/narration/${v}/tour/tour.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (tourVoice === v) tourIndex = j; }).catch(() => {});
  }
  // Silent blip played inside the starting tap so iPhones allow the presenter to speak later.
  const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function unlockTourAudio() { tourAudio.src = SILENCE; tourAudio.play().catch(() => {}); }
  function playRecorded(text) {
    const line = tourIndex?.[text];
    if (!line) return null;
    return new Promise((res) => {
      tourAudio.src = `media/narration/${tourVoice}/tour/${line.file}`;
      tourAudio.onended = () => res(true);
      tourAudio.onerror = () => res(false);
      tourAudio.play().catch(() => res(false));
      const marks = line.marks;
      const tick = () => {
        if (tourAudio.paused && tourAudio.ended) return;
        const t = tourAudio.currentTime;
        let ci = 0;
        for (const [o, tm] of marks) if (tm <= t) ci = o + 1;
        revealTo(ci);
        if (!tourAudio.ended && tourAudio.src.endsWith(line.file)) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  function speakOnce(text) {
    if (voiceOn) { const rec = playRecorded(text); if (rec) return rec; }
    return new Promise((res) => {
      if (!voiceOn || !("speechSynthesis" in window)) return res(false);
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = app.pickVoice(); u.lang = u.voice?.lang || "en-GB"; u.rate = 0.98; u.pitch = 1;
      u.onboundary = (e) => { if (!e.name || e.name === "word") revealTo(e.charIndex + 1); };
      u.onend = () => res(true);
      u.onerror = () => res(false);
      speech = u;
      speechSynthesis.speak(u);
    });
  }
  let speech = null, words = [];
  function setCaption(text) {
    let at = 0;
    words = text.split(" ").map((w) => { const s = { w, at }; at += w.length + 1; return s; });
    textEl.innerHTML = words.map((s, i) => `<span style="--i:${i}">${s.w}</span>`).join(" ");
    card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
  }
  function revealTo(ci) {
    textEl.querySelectorAll("span").forEach((s, i) => { if (words[i].at < ci) s.classList.add("on"); });
  }
  // Say a line: captions always, voice when enabled. Resolves after speech or reading time.
  async function say(t, text, { hold = 600 } = {}) {
    check(t);
    setCaption(text);
    const readMs = Math.max(2600, words.length * 330);
    const recorded = voiceOn && !!tourIndex?.[text];
    if (voiceOn && (recorded || "speechSynthesis" in window)) {
      audio.duck(true);
      let done = false;
      speakOnce(text).then((ok) => { done = true; if (!ok) revealTo(1e9); });
      const t0 = performance.now();
      // Fallback reveal in case the voice gives no word boundaries.
      while (!done) {
        await wait(t, 120);
        if (paused) continue;
        if (!recorded) revealTo(((performance.now() - t0) / (readMs * 0.95)) * text.length);
        if (performance.now() - t0 > readMs * 2.6) break;
      }
      audio.duck(false);
      revealTo(1e9);
      await wait(t, hold);
    } else {
      const t0 = performance.now();
      let el = 0;
      while (el < readMs) { await wait(t, 90); el += 90; revealTo((el / (readMs * 0.75)) * text.length); }
      revealTo(1e9);
      void t0;
      await wait(t, hold);
    }
  }

  /* ---------------- navigation helpers ---------------- */
  const viewActive = (id) => document.getElementById(id)?.classList.contains("is-active");
  async function go(t, hash, view) {
    if (location.hash !== hash) location.hash = hash;
    await until(t, () => viewActive(view), 4000);
    await wait(t, 500);
  }
  async function modelReady(t, since) {
    await until(t, () => { const v = app.getViewer(); return v && v.bornAt > since && v.ready; }, 15000);
    await wait(t, 300);
  }
  function openScripture(level = "half") {
    if (app.isMobile()) app.setSheet(level); else app.togglePanel(true);
  }
  function closeScripture() {
    if (app.isMobile()) app.setSheet("peek"); else app.togglePanel(false);
  }
  const firstScene = (ch) => byChapter(ch)[0];
  // Steps can be jumped to from anywhere: make sure a vision is open first.
  async function ensureViewer(t, ch = 1) {
    if (viewActive("viewer") && app.currentScene()) return;
    const since = performance.now();
    await go(t, `#/${ch}/${firstScene(ch).id}`, "viewer");
    await modelReady(t, since);
  }
  const scene = () => app.currentScene();

  /* ---------------- the script ---------------- */
  const STEPS = [
    { label: "Welcome", async run(t) {
      await go(t, "#/", "cover");
      spot(".cover-title", 18, 24);
      await moveTo(t, innerWidth * 0.5, innerHeight * 0.72);
      await say(t, "Welcome to the Revelation Codex: a living, three dimensional journey through the Book of Revelation, the final book of the Bible.");
      await point(t, "#cover-hint", { pad: 12 });
      await say(t, `${Object.keys(CHAPTERS).length} chapters and ${SCENES.length} visions, each one sculpted in 3D and paired with the scripture that describes it.`);
    } },
    { label: "Music", async run(t) {
      if (!viewActive("cover")) await go(t, "#/", "cover");
      audio.unlock();
      await point(t, "#sound-btn", { pad: 8, radius: 99 });
      await say(t, "Everything you hear is an original score, composed live as you watch. Its mood shifts with every chapter: glory, lament, and dread. This button mutes it at any time.");
    } },
    { label: "Begin", async run(t) {
      if (!viewActive("cover")) await go(t, "#/", "cover");
      await point(t, "#enter-btn", { pad: 14, radius: 99 });
      await say(t, "To begin, you simply press, Click to display more.", { hold: 200 });
      await press(t, () => $("#enter-btn").click());
      await until(t, () => viewActive("chapters"), 4000);
      await wait(t, 900);
    } },
    { label: "Seals", async run(t) {
      await go(t, "#/chapters", "chapters");
      spot("#seal-grid", 12, 22);
      await say(t, "Every chapter is sealed, like the scroll in Revelation chapter five. Each seal tells you how many visions wait inside.");
      const seals = [...document.querySelectorAll(".seal")];
      for (const s of [seals[4], seals[9], seals[0]].filter(Boolean)) {
        s.scrollIntoView({ block: "nearest", behavior: "smooth" });
        await wait(t, 250);
        await point(t, s, { pad: 6 });
        await wait(t, 450);
      }
      await say(t, "Let’s break the first seal: John’s vision of the Son of Man.", { hold: 100 });
      const since = performance.now();
      await press(t, () => seals[0].click());
      await until(t, () => viewActive("viewer"), 4000);
      await modelReady(t, since);
    } },
    { label: "The Figure", async run(t) {
      const since = performance.now();
      if (!viewActive("viewer") || scene()?.chapter !== 1) { await go(t, `#/1/${firstScene(1).id}`, "viewer"); await modelReady(t, since); }
      void since;
      app.setAutoRotate(true);
      const r = figureRect();
      spot(r, 0, 999);
      if (r) await moveTo(t, r.left + r.width * 0.15, r.top + r.height * 0.5);
      await say(t, "Here he stands on a glowing altar. Every figure is a full 3D model you can walk around: drag to turn it, and scroll or pinch to zoom.", { hold: 0 });
      // Demonstrate a drag: the cursor sweeps across while the camera swings round.
      cursor.classList.add("drag");
      app.getViewer().orbit(-0.9, 1.6);
      if (r) await moveTo(t, r.left + r.width * 0.85, r.top + r.height * 0.5);
      await wait(t, 500);
      app.getViewer().orbit(0.9, 1.6);
      if (r) await moveTo(t, r.left + r.width * 0.2, r.top + r.height * 0.5);
      cursor.classList.remove("drag");
      await wait(t, 700);
    } },
    { label: "Touch", async run(t) {
      await ensureViewer(t);
      const r = figureRect();
      spot(r, 0, 999);
      const p = app.getViewer()?.figurePoint();
      if (p) await moveTo(t, p.x, p.y, { hover: true });
      await say(t, "Touch a figure, and it answers: a chime in the key of the music, and the very verse it was drawn from.", { hold: 100 });
      await press(t, () => app.getViewer()?.touch());
      spot(".stage-quote.show", 10, 16);
      await wait(t, 4200);
    } },
    { label: "Scripture", async run(t) {
      await ensureViewer(t);
      openScripture("half");
      await wait(t, 700);
      await point(t, "#verses", { pad: 4, at: null });
      await say(t, "Alongside every vision is the full passage. Verses glowing in gold mark the exact moment each figure is drawn from.");
      const gold = document.querySelector("#verses .verse.cited");
      if (gold) { await point(t, gold, { pad: 6, radius: 12 }); await wait(t, 1200); }
    } },
    { label: "Translations", async run(t) {
      await ensureViewer(t);
      openScripture("half");
      const start = app.getTr(), other = start === "BSB" ? "KJV" : "BSB";
      await point(t, `.tr-toggle [data-tr="${other}"]`, { pad: 6, radius: 99 });
      await say(t, "Read it in the modern Berean Standard Bible, or switch to the King James Version, with a single tap.", { hold: 100 });
      await press(t, () => document.querySelector(`.tr-toggle [data-tr="${other}"]`).click());
      spot("#verses", 4);
      await wait(t, 2600);
      await point(t, `.tr-toggle [data-tr="${start}"]`, { click: true, pad: 6, radius: 99 });
      await wait(t, 900);
    } },
    { label: "Echoes", async run(t) {
      await ensureViewer(t);
      if ($("#btn-echoes").hidden) return;
      await point(t, "#btn-echoes", { pad: 6, radius: 99 });
      await say(t, "Revelation is woven from the rest of the Bible. Echoes reveals the Old and New Testament passages behind every vision.", { hold: 100 });
      await press(t, () => $("#btn-echoes").click());
      await wait(t, 1100);
      const first = document.querySelector("#echoes .echo");
      if (first) {
        await point(t, first, { pad: 6, radius: 14 });
        await say(t, "Tap an echo, and the verse it ties back to lights up.", { hold: 100 });
        await press(t, () => first.click());
        await wait(t, 2400);
      }
    } },
    { label: "Narration", async run(t) {
      await ensureViewer(t);
      openScripture("half");
      $("#verses").scrollTo({ top: 0, behavior: "smooth" });
      await point(t, "#btn-narrate", { pad: 6, radius: 99 });
      await say(t, "And press Narrate to have the passage read aloud, each word lighting up as it is spoken.", { hold: 100 });
      await press(t, () => { if (!app.isNarrating()) $("#btn-narrate").click(); });
      spot("#verses", 4);
      setCaption("Listening… the narrator reads Revelation, word by word.");
      revealTo(1e9);
      await wait(t, 11000);
      app.stopNarration();
      await wait(t, 500);
    } },
    { label: "Navigate", async run(t) {
      await ensureViewer(t);
      if (app.isMobile()) app.setSheet("peek");
      await wait(t, 400);
      const next = $("#next-scene");
      if (next && !next.disabled) {
        await point(t, next, { pad: 8, radius: 99 });
        await say(t, "Move from vision to vision with these arrows, the cards along the bottom, or simply swipe.", { hold: 100 });
        const since = performance.now();
        await press(t, () => next.click());
        await modelReady(t, since);
        await wait(t, 1200); // a brief glimpse of the throne room, then straight on
      }
      // Jump by chapter number: the cursor goes for the tab right away and explains after the jump.
      const tab = document.querySelector('.ch-tab[data-ch="7"]') || document.querySelector(".ch-tab:not(.is-active)");
      if (tab) {
        await point(t, tab, { pad: 6, radius: 99 });
        const since = performance.now();
        await press(t, () => tab.click());
        await say(t, "Or jump straight to any chapter from the numbers along the top.", { hold: 100 });
        await modelReady(t, since);
        spot(figureRect(), 0, 999);
        await wait(t, 1500);
      }
    } },
    { label: "Films", async run(t) {
      // Some visions also come as short films: show the switch, let the Sixth Seal play, then return to 3D.
      const film = SCENES.find((x) => x.id === "sixth-seal" && x.video) || SCENES.find((x) => x.video);
      if (!film) return;
      if (!viewActive("viewer") || scene()?.id !== film.id) {
        const since = performance.now();
        await go(t, `#/${film.chapter}/${film.id}`, "viewer");
        await modelReady(t, since);
      }
      if (app.isMobile()) app.setSheet("peek"); else app.togglePanel(true);
      await wait(t, 500);
      await point(t, '#mode-tabs [data-mode="film"]', { pad: 6, radius: 99 });
      await say(t, "Many visions also come alive as short films. Press Watch Film, and the seal breaks open.", { hold: 100 });
      await press(t, () => document.querySelector('#mode-tabs [data-mode="film"]')?.click());
      // Let the film speak for itself: the presenter stays quiet, the caption simply describes it.
      await wait(t, 900);
      $("#film")?.classList.remove("cc-off"); // show the subtitles for the tour, without changing the visitor's CC setting
      spot("#film", 6, 18);
      cursor.classList.add("hidden");
      setCaption("Scripture runs along the bottom as it plays, and the reading panel follows verse by verse.");
      revealTo(1e9);
      await wait(t, 9000);
      cursor.classList.remove("hidden");
      await point(t, '#mode-tabs [data-mode="3d"]', { pad: 6, radius: 99 });
      await press(t, () => document.querySelector('#mode-tabs [data-mode="3d"]')?.click());
      await wait(t, 600);
      await say(t, "Press 3D Vision to step back into the sculpture at any time.", { hold: 400 });
    } },
    { label: "The Journey", async run(t) {
      spot(null);
      closeScripture();
      root.classList.add("cinema");
      cursor.classList.add("hidden");
      setCaption("A journey through the visions of Revelation.");
      revealTo(1e9);
      const picks = [5, 6, 12, 13, 19, 21].filter((c) => CHAPTERS[c] && byChapter(c).length);
      // Slide each figure left so the codex page on the right never covers it.
      const nudge = () => {
        if (app.isMobile()) return app.getViewer()?.setShift(0, Math.round(innerHeight * 0.16));
        app.getViewer()?.setShift(Math.round((Math.min(440, innerWidth * 0.36) + 40) / 2), 0);
      };
      const stopsEl = q(".tt-stops");
      stopsEl.innerHTML = picks.map((c) => `<li data-ch="${c}"><b>${roman(c)}</b></li>`).join("");
      for (const [i, ch] of picks.entries()) {
        const s = firstScene(ch);
        const since = performance.now();
        location.hash = `#/${ch}/${s.id}`;
        titleEl.classList.remove("show");
        textEl.innerHTML = "";
        await modelReady(t, since);
        nudge();
        const v = s.verses.find((x) => x.c) || s.verses[0];
        const vch = s.passage.match(/Revelation (\d+)/)?.[1] || ch;
        titleEl.style.setProperty("--tt", s.accent || "#e8c982");
        q(".tt-numeral").textContent = roman(ch);
        q(".tour-title .eyebrow").textContent = `Chapter ${roman(ch)} · ${CHAPTERS[ch]}`;
        q(".tour-title h2").textContent = s.title;
        const vt = app.verseText(s, v);
        q(".tour-title blockquote").innerHTML = `<span class="tt-drop">${vt.charAt(0)}</span>${vt.slice(1)}`;
        q(".tt-cite").textContent = `Revelation ${vch}:${v.n}`;
        stopsEl.querySelectorAll("li").forEach((li, j) => { li.classList.toggle("done", j < i); li.classList.toggle("now", j === i); });
        titleEl.classList.add("show");
        app.getViewer().orbit(0.5, 5);
        await wait(t, 1800);
        app.getViewer().touch();
        if (voiceOn) await say(t, `Chapter ${ch}. ${s.title}.`, { hold: 2400 }); else await wait(t, 4200);
      }
      titleEl.classList.remove("show");
      root.classList.remove("cinema");
      cursor.classList.remove("hidden");
      app.updateShift?.();
    } },
    { label: "Your Turn", async run(t) {
      root.classList.remove("cinema");
      titleEl.classList.remove("show");
      cursor.classList.remove("hidden");
      if (!app.isMobile()) app.togglePanel(true);
      await go(t, "#/chapters", "chapters");
      spot(null);
      card.classList.add("gone");
      root.classList.add("final");
      audio.swell?.();
      if (voiceOn) await say(t, "Now it’s your turn. Break any seal, and step inside the Revelation.", { hold: 0 });
      await moveTo(t, innerWidth * 0.5, innerHeight * 0.68);
    } },
  ];

  /* ---------------- runner ---------------- */
  function renderSegs() {
    segsEl.innerHTML = STEPS.map((s, i) => `<button type="button" role="tab" data-i="${i}" title="${s.label}"><i></i><span>${s.label}</span></button>`).join("");
  }
  function markSegs() {
    segsEl.querySelectorAll("button").forEach((b, i) => {
      b.classList.toggle("done", i < index);
      b.classList.toggle("now", i === index);
      b.setAttribute("aria-selected", i === index);
    });
    q(".tour-count").textContent = `${index + 1} / ${STEPS.length} · ${STEPS[index]?.label || ""}`;
  }
  async function runFrom(i) {
    const t = ++token;
    index = i;
    cleanupStep();
    try {
      for (; index < STEPS.length; index++) {
        markSegs();
        card.classList.remove("gone");
        if (STEPS[index].label !== "Translations" && homeTr && app.getTr() !== homeTr) app.setTr(homeTr);
        await STEPS[index].run(t);
        check(t);
      }
    } catch (e) {
      if (e !== ABORT) { console.error("[tour]", e); }
    }
  }
  function cleanupStep() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    tourAudio.onended = null; tourAudio.pause();
    if (app.isNarrating()) app.stopNarration();
    if (document.querySelector("#viewer.film-on")) document.querySelector('#mode-tabs [data-mode="3d"]')?.click();
    audio.duck(false);
    if (root.classList.contains("cinema")) app.updateShift?.();
    root.classList.remove("cinema", "final");
    titleEl.classList.remove("show");
    cursor.classList.remove("hidden", "drag", "press");
    card.classList.remove("gone");
  }
  function jump(i) {
    if (!active) return;
    setPaused(false);
    runFrom(Math.max(0, Math.min(STEPS.length - 1, i)));
  }
  function setPaused(p) {
    paused = p;
    root.classList.toggle("paused", p);
    q('[data-a="pause"]').setAttribute("aria-label", p ? "Resume" : "Pause");
    if ("speechSynthesis" in window) { if (p) speechSynthesis.pause(); else speechSynthesis.resume(); }
    if (tourAudio.src && !tourAudio.ended) { if (p) tourAudio.pause(); else if (tourAudio.currentTime > 0) tourAudio.play().catch(() => {}); }
    if (p && app.isNarrating()) app.stopNarration();
    const fv = document.querySelector("#viewer.film-on #film-video");
    if (fv) { if (p) fv.pause(); else fv.play().catch(() => {}); }
  }
  function setVoice(on) {
    voiceOn = on;
    localStorage.setItem("rc-tour-voice", on ? "on" : "off");
    q('[data-a="voice"]').setAttribute("aria-pressed", on);
    if (!on && "speechSynthesis" in window) speechSynthesis.cancel();
    if (!on) tourAudio.pause();
  }

  function start({ splash = false } = {}) {
    if (active) return;
    active = true;
    homeTr = app.getTr();
    loadTourVoice();
    unlockTourAudio();
    renderSegs();
    setVoice(voiceOn);
    root.hidden = false;
    document.body.classList.add("touring");
    cursor.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
    requestAnimationFrame(() => root.classList.add("show"));
    if (splash) { root.classList.add("splashing"); return; }
    audio.unlock();
    runFrom(0);
  }
  function stop() {
    if (!active) return;
    token++;
    active = false;
    cleanupStep();
    setPaused(false);
    if (homeTr && app.getTr() !== homeTr) app.setTr(homeTr);
    hoverEl?.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false }));
    spot(null);
    document.body.classList.remove("touring");
    root.classList.remove("show", "splashing", "final", "paused");
    setTimeout(() => { if (!active) root.hidden = true; }, 500);
  }

  /* ---------------- controls ---------------- */
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.i) return jump(Number(b.dataset.i));
    const a = b?.dataset.a;
    if (a === "prev") jump(index - 1);
    else if (a === "next") jump(index + 1);
    else if (a === "pause") setPaused(!paused);
    else if (a === "voice") setVoice(!voiceOn);
    else if (a === "exit" || a === "explore") stop();
    else if (a === "replay") jump(0);
    else if (a === "begin") { root.classList.remove("splashing"); audio.unlock(); unlockTourAudio(); runFrom(0); }
    else if (e.target.classList.contains("tour-shield")) {
      setPaused(!paused);
      const m = q(".tour-pausemark");
      m.classList.remove("blink"); void m.offsetWidth; m.classList.add("blink");
    }
  });
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select")) return;
    if (!active) {
      if ((e.key === "t" || e.key === "T") && !e.metaKey && !e.ctrlKey) start();
      return;
    }
    const keys = { " ": () => setPaused(!paused), ArrowRight: () => jump(index + 1), ArrowLeft: () => jump(index - 1),
      Escape: stop, v: () => setVoice(!voiceOn), V: () => setVoice(!voiceOn) };
    if (keys[e.key]) { e.preventDefault(); e.stopImmediatePropagation(); keys[e.key](); }
  }, true);
  addEventListener("resize", () => { if (active && spotEl.classList.contains("on")) spotEl.classList.remove("on"); });

  if (new URLSearchParams(location.search).has("tour")) setTimeout(() => start({ splash: true }), 400);

  return { start, stop, get active() { return active; } };
}
