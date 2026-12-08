/* All sounds are synthesised with WebAudio. No files. */
(function () {
  'use strict';
  let ac = null, master = null;
  let muted = false;
  try { muted = localStorage.getItem('replyall:muted') === '1'; } catch (e) {}

  function ctx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, d, type, v, when, f2) {
    if (muted) return; const c = ctx(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.03);
  }
  function noise(d, v, when, from, to, q) {
    if (muted) return; const c = ctx(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * d));
    const buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q || 1.2;
    bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(bp).connect(g).connect(master); src.start(t); src.stop(t + d + 0.03);
  }

  let lastKey = 0;
  const SFX = {
    unlock() { ctx(); },
    key() { const n = performance.now(); if (n - lastKey < 45) return; lastKey = n; noise(0.03, 0.05, 0, 2500 + Math.random() * 1500, 1800, 2); },
    pass() { tone(784, 0.09, 'triangle', 0.13); tone(1175, 0.16, 'triangle', 0.12, 0.07); },
    fail() { tone(220, 0.16, 'square', 0.05, 0, 140); tone(165, 0.2, 'square', 0.04, 0.08, 110); },
    join() { tone(523, 0.07, 'sine', 0.16); tone(659, 0.07, 'sine', 0.16, 0.07); tone(1047, 0.22, 'sine', 0.13, 0.14); noise(0.06, 0.06, 0, 4000, 6000, 3); },
    stamp() { tone(110, 0.14, 'square', 0.1, 0, 55); noise(0.08, 0.12, 0, 900, 300, 0.8); },
    hint() { tone(1320, 0.08, 'sine', 0.1); tone(1760, 0.12, 'sine', 0.08, 0.08); },
    nope() { tone(300, 0.08, 'sawtooth', 0.06); tone(240, 0.14, 'sawtooth', 0.06, 0.09); },
    insert() { tone(1400, 0.05, 'triangle', 0.07); },
    whoosh() { noise(0.7, 0.22, 0, 300, 5000, 0.9); },
    ding(p) { const f = 880 * Math.pow(2, (p || 0) / 12); tone(f, 0.14, 'sine', 0.07); tone(f * 1.5, 0.18, 'sine', 0.05, 0.05); },
    uhoh() { tone(392, 0.22, 'triangle', 0.14); tone(311, 0.42, 'triangle', 0.14, 0.22); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, i * 0.11));
      tone(1319, 0.5, 'triangle', 0.12, 0.46); tone(1047, 0.5, 'sine', 0.08, 0.46);
    },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('replyall:muted', muted ? '1' : '0'); } catch (e) {} if (!muted) SFX.ding(0); return muted; }
  };
  window.SFX = SFX;
})();
