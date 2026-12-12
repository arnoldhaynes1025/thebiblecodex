// The Codex's score: a generative instrumental (string pad, low drone, harp, a wordless
// "choir" line) synthesized live with Web Audio, so it never loops the same way twice.
// Its key and mode follow the chapter: radiant major for heaven's worship, a darker
// minor for lament, and a Phrygian dread for the judgments. Also the touch chime,
// the seal-breaking gong, and a soft swell between visions. No audio files needed.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const MOODS = {
  // D major: Dmaj9 · Gmaj7 · Bm7 · Asus4
  glory: { root: 50, scale: [0, 2, 4, 7, 9, 11], prog: [[0, 4, 7, 11, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 12, 14, 19]] },
  // D minor: Dm9 · Bbmaj7 · Gm7 · A7sus
  lament: { root: 50, scale: [0, 2, 3, 5, 7, 10], prog: [[0, 3, 7, 10, 14], [-2, 2, 5, 9], [5, 8, 12, 15], [7, 12, 14, 17]] },
  // C# Phrygian: C#m · D · C#m(add b6) · A
  dread: { root: 49, scale: [0, 1, 3, 7, 8], prog: [[0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 8, 12], [-4, 0, 3, 8]] },
};
const CHAPTER_MOOD = {
  1: "glory", 4: "glory", 5: "glory", 7: "glory", 14: "glory", 15: "glory", 19: "glory", 21: "glory", 22: "glory",
  11: "lament", 12: "lament",
  6: "dread", 8: "dread", 9: "dread", 13: "dread", 16: "dread", 17: "dread", 20: "dread",
};
const CHORD = 8; // seconds per chord

export function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, bus = null, timer = 0, playing = false;
  let mood = MOODS.glory, pending = mood, step = 0, nextChordAt = 0, chord = mood.prog[0];
  let enabled = localStorage.getItem("rc-sound") !== "off";
  const subs = new Set();
  const emit = () => subs.forEach((f) => f({ enabled, playing }));

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = enabled ? 0.9 : 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
      master.connect(comp).connect(ctx.destination);
      const verb = ctx.createConvolver();
      verb.buffer = impulse(ctx, 5.5, 2.4);
      const verbOut = ctx.createGain(); verbOut.gain.value = 0.6;
      verb.connect(verbOut).connect(master);
      const music = ctx.createGain(); music.gain.value = 0;
      const musicDry = ctx.createGain(); musicDry.gain.value = 0.55;
      const musicWet = ctx.createGain(); musicWet.gain.value = 0.9;
      music.connect(musicDry).connect(master);
      music.connect(musicWet).connect(verb);
      const sfx = ctx.createGain(); sfx.gain.value = 0.85;
      const sfxWet = ctx.createGain(); sfxWet.gain.value = 0.7;
      sfx.connect(master); sfx.connect(sfxWet).connect(verb);
      bus = { master, verb, music, sfx };
      document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend(); else if (enabled) ctx.resume();
      });
    }
    if (ctx.state === "suspended" && enabled && !document.hidden) ctx.resume();
    return ctx;
  }

  /* ---------------- score ---------------- */
  function scheduler() {
    while (nextChordAt < ctx.currentTime + 1.2) {
      if (step % 4 === 0 || pending !== mood) { mood = pending; }
      chord = mood.prog[step % mood.prog.length];
      const t = nextChordAt;
      pad(chord, t, CHORD * 1.25);
      bass(chord[0], t, CHORD);
      if (Math.random() < 0.8) harp(chord, t + 1.2 + Math.random() * 1.5);
      if (step % 2 === 1 && Math.random() < 0.7) choir(chord, t + 0.5, CHORD * 1.6);
      step++;
      nextChordAt += CHORD;
    }
  }

  function pad(ch, t, dur) {
    const notes = ch.map((s) => mood.root + 12 + s);
    notes.forEach((m, i) => {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.Q.value = 0.6;
      lp.frequency.setValueAtTime(380, t);
      lp.frequency.linearRampToValueAtTime(1300 + Math.random() * 500, t + dur * 0.45);
      lp.frequency.linearRampToValueAtTime(420, t + dur * 1.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.045, t + dur * 0.35);
      g.gain.setTargetAtTime(0, t + dur * 0.7, dur * 0.18);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (notes.length > 1 ? i / (notes.length - 1) - 0.5 : 0) * 0.9;
      for (const d of [-8, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = d + (Math.random() - 0.5) * 5;
        o.connect(lp); o.start(t); o.stop(t + dur * 1.6);
      }
      lp.connect(g).connect(pan).connect(bus.music);
    });
  }

  function bass(semi, t, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = mtof(mood.root - 12 + ((semi % 12) + 12) % 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 2.5);
    g.gain.setTargetAtTime(0, t + dur * 0.85, 1.2);
    o.connect(g).connect(bus.music);
    o.start(t); o.stop(t + dur + 6);
  }

  function harp(ch, t) {
    const pool = [...ch.map((s) => mood.root + 24 + s), ...mood.scale.map((s) => mood.root + 36 + s)].sort((a, b) => a - b);
    const n = 3 + Math.floor(Math.random() * 5);
    let i = Math.floor(Math.random() * 3), dir = Math.random() < 0.7 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      i = Math.max(0, Math.min(pool.length - 1, i + dir * (1 + (Math.random() < 0.25))));
      pluck(pool[i], t, 0.07 + Math.random() * 0.04, bus.music);
      t += 0.32 + Math.random() * 0.4;
    }
  }

  function pluck(m, t, vel, dest, len = 3.2) {
    const f = mtof(m);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), pan = ctx.createStereoPanner();
    o.type = "triangle"; o.frequency.value = f;
    o2.type = "sine"; o2.frequency.value = f * 2.001; g2.gain.value = 0.35;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    pan.pan.value = (Math.random() - 0.5) * 1.2;
    o.connect(g); o2.connect(g2).connect(g);
    g.connect(pan).connect(dest);
    o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1);
  }

  // A wordless "ah": two detuned saws through vowel formants, with a slow vibrato.
  function choir(ch, t, dur) {
    const m = mood.root + 24 + ch[Math.min(ch.length - 1, 1 + Math.floor(Math.random() * (ch.length - 1)))];
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.05, t + dur * 0.35);
    out.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.15);
    const vib = ctx.createOscillator(), vibG = ctx.createGain();
    vib.frequency.value = 5.2; vibG.gain.value = 9;
    vib.connect(vibG);
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    for (const d of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = d;
      vibG.connect(o.detune);
      o.connect(mix); o.start(t); o.stop(t + dur * 1.5);
    }
    for (const [f, q, a] of [[730, 9, 1], [1090, 10, 0.55], [2440, 12, 0.25]]) { // "ah" formants
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
      const ga = ctx.createGain(); ga.gain.value = a * 2.4;
      mix.connect(bp).connect(ga).connect(out);
    }
    out.connect(bus.music);
    vib.start(t); vib.stop(t + dur * 1.5);
  }

  /* ---------------- effects ---------------- */
  // Risset-style bell: inharmonic partials, each with its own decay.
  function bell(m, t, vel = 0.25, len = 4) {
    const f = mtof(m);
    [[0.56, 1, 1], [0.92, 0.67, 0.9], [1, 1, 0.65], [1.19, 1.8, 0.55], [1.7, 2.67, 0.33], [2, 1.67, 0.25], [2.74, 1.46, 0.2], [3, 1.33, 0.15], [4.07, 1.33, 0.1]]
      .forEach(([r, amp, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f * r + (r === 0.56 || r === 0.92 ? 1 : 0);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vel * amp * 0.18, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0002, t + len * d);
        o.connect(g).connect(bus.sfx);
        o.start(t); o.stop(t + len * d + 0.05);
      });
  }

  function noise(t, dur, from, to, vel) {
    const src = ctx.createBufferSource();
    const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    src.buffer = b;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(bp).connect(g).connect(bus.sfx);
    src.start(t);
  }

  function sub(t, f = 55, vel = 0.4, len = 1.4) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.25);
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g).connect(bus.sfx); o.start(t); o.stop(t + len + 0.05);
  }

  const ready = () => ensure() && enabled;

  return {
    /** Call from a user gesture: unlocks audio and starts the score if sound is on. */
    unlock() {
      if (!ensure()) return;
      if (enabled && !playing) this.play();
    },
    play() {
      if (!ensure() || playing) return;
      playing = true;
      nextChordAt = Math.max(nextChordAt, ctx.currentTime + 0.1);
      bus.music.gain.cancelScheduledValues(ctx.currentTime);
      bus.music.gain.setTargetAtTime(0.6, ctx.currentTime, 1.5);
      scheduler();
      timer = setInterval(scheduler, 300);
      emit();
    },
    pause() {
      if (!ctx || !playing) return;
      playing = false;
      clearInterval(timer);
      bus.music.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
      emit();
    },
    setEnabled(v) {
      enabled = v;
      localStorage.setItem("rc-sound", v ? "on" : "off");
      if (ensure()) {
        bus.master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.25);
        if (v) this.play(); else this.pause();
      }
      emit();
    },
    toggle() { this.setEnabled(!enabled); },
    /** Lower the score under narration so the voice stays clear. */
    duck(on) {
      if (!ctx || !bus) return;
      bus.music.gain.setTargetAtTime(playing ? (on ? 0.14 : 0.6) : 0, ctx.currentTime, on ? 0.25 : 1.2);
      bus.sfx.gain.setTargetAtTime(on ? 0.35 : 0.85, ctx.currentTime, 0.2);
    },
    /** Silence the score completely while a film plays; bring it back when it stops. */
    hush(on) {
      if (!ctx || !bus) return;
      bus.music.gain.setTargetAtTime(playing && !on ? 0.6 : 0, ctx.currentTime, on ? 0.15 : 1.2);
    },
    get enabled() { return enabled; },
    get playing() { return playing; },
    onChange(f) { subs.add(f); f({ enabled, playing }); return () => subs.delete(f); },
    /** Chapter number (or 0 for the cover) → key and mode of the score. */
    setMood(ch) { pending = MOODS[CHAPTER_MOOD[ch] || "glory"]; },

    /** Touching a figure: a bell drawn from the chord now sounding, a rising harp glissando and a soft low swell. */
    chime(strength = 1) {
      if (!ready()) return;
      const t = ctx.currentTime + 0.01;
      const m = pending.root + 24 + chord[Math.floor(Math.random() * chord.length)] % 12;
      bell(m, t, 0.3 * strength, 5);
      bell(m + 12, t + 0.02, 0.12 * strength, 3);
      const sc = pending.scale;
      for (let k = 0; k < 6; k++) pluck(pending.root + 36 + sc[k % sc.length] + 12 * Math.floor(k / sc.length), t + 0.08 + k * 0.055, 0.05, bus.sfx, 1.8);
      sub(t, mtof(pending.root - 12), 0.25, 1.6);
      noise(t, 1.2, 600, 5000, 0.05);
    },
    /** Breaking a chapter seal: a deep gong. */
    gong() {
      if (!ready()) return;
      const t = ctx.currentTime + 0.01;
      bell(pending.root - 12, t, 0.45, 7);
      sub(t, 41, 0.5, 2.2);
      noise(t, 0.9, 3000, 300, 0.12);
    },
    /** Moving between visions: an airy swell. */
    swell() {
      if (!ready()) return;
      noise(ctx.currentTime, 1.6, 300, 2400, 0.06);
    },
    /** Pressing the cover button: a rising shimmer. */
    open() {
      if (!ready()) return;
      const t = ctx.currentTime + 0.02;
      noise(t, 2.2, 200, 6000, 0.08);
      [0, 4, 7, 11, 14, 19].forEach((s, k) => pluck(50 + 24 + s, t + 0.1 + k * 0.09, 0.08, bus.sfx, 3));
      bell(50 + 12, t + 0.6, 0.25, 6);
    },
  };
}

function impulse(ctx, seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}
