// Wavetop: all sound is made live, no recordings.
const Sound = (() => {
  let c, out, eng, engG, wind, windG, f1, muted = false;
  const start = () => {
    if (c) { c.resume && c.resume(); return; }
    try {
      c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = muted ? 0 : .55; out.connect(c.destination);
      f1 = c.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = 500; engG = c.createGain(); engG.gain.value = 0; f1.connect(engG); engG.connect(out);
      eng = [1, 1.007, .5].map((k, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.value = 80 * k; o.k = k; const g = c.createGain(); g.gain.value = i === 2 ? .3 : .4; o.connect(g); g.connect(f1); o.start(); return o; });
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Sound.noise = b;
      wind = c.createBufferSource(); wind.buffer = b; wind.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .6; windG = c.createGain(); windG.gain.value = 0; wind.connect(bp); bp.connect(windG); windG.connect(out); wind.start(); Sound.bp = bp;
    } catch (e) { c = null; }
  };
  const fly = (v, boost, live) => { if (!c) return; const t = c.currentTime; eng.forEach(o => o.frequency.setTargetAtTime((44 + v * .42 + (boost ? 18 : 0)) * o.k, t, .12)); f1.frequency.setTargetAtTime(300 + v * 5 + (boost ? 900 : 0), t, .12); engG.gain.setTargetAtTime(live ? .13 : 0, t, .15); windG.gain.setTargetAtTime(live ? .03 + (boost ? .12 : 0) : 0, t, .15); Sound.bp.frequency.setTargetAtTime(boost ? 1700 : 800, t, .2); };
  const note = (f, at = 0, len = .22, type = 'triangle', g = .3) => { if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .012); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); };
  const hiss = (f, len, g) => { if (!c) return; const t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = Sound.noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(120, t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(a); a.connect(out); s.start(t); s.stop(t + len); };
  return { start, fly, note, hiss, gate: () => { note(784); note(1175, .08, .3); }, splash: () => hiss(2600, .5, .5), hit: () => { hiss(900, .35, .8); note(90, 0, .25, 'square', .3); }, mute: m => { muted = m; if (c) out.gain.setTargetAtTime(m ? 0 : .55, c.currentTime, .03); }, sleep: () => c && c.suspend && c.suspend(), wake: () => c && c.resume && c.resume() };
})();
