// ============ 背景音乐与音效：Web Audio 实时合成，无需音频文件 ============
// 音乐：主页一首大厅曲，每一轮按轮数谱一首（调性、速度、主奏音色、鼓点、旋律都不同）；冲刺阶段加快、鼓点加密。
// 音效：掷骰、赢选区、升级、收过路费、入狱、买旗、抽卡、特工、组阁等短声。音乐和音效各自开关。
'use strict';

const Sound = (() => {
  let ctx = null, musicBus = null, sfxBus = null, noise = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.24; sfxBus.connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // 一个带包络的振荡器
  function voice(t, f, type, peak, decay, dest) {
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(peak, t + 0.006); gn.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + decay + 0.02);
    return o;
  }
  // 一段滤波噪声（鼓、骰子、刷卡声）
  function hiss(t, freq, q, peak, decay, dest, sweepTo) {
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.frequency.setValueAtTime(freq, t); bp.Q.value = q;
    if (sweepTo) bp.frequency.exponentialRampToValueAtTime(sweepTo, t + decay);
    gn.gain.setValueAtTime(peak, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    s.connect(bp); bp.connect(gn); gn.connect(dest); s.start(t); s.stop(t + decay + 0.02);
  }
  function thump(t, dest, peak = 0.5) { const o = voice(t, 120, 'sine', peak, 0.22, dest); o.frequency.exponentialRampToValueAtTime(55, t + 0.12); }
  return { ensure, get ctx() { return ctx; }, get musicBus() { return musicBus; }, get sfxBus() { return sfxBus; }, hz, voice, hiss, thump };
})();

const Music = (() => {
  const KEY = 'pm-music';
  const { hz, voice, hiss, thump } = Sound;
  // ---------- 曲目生成：主页一首，每一轮按轮数谱一首（同一轮永远是同一首，不同轮一定不同） ----------
  // 调式：melody 是旋律用的音阶，parent 是配和弦用的七声音阶
  const MODES = [
    { name: '大调五声', melody: [0, 2, 4, 7, 9], parent: [0, 2, 4, 5, 7, 9, 11] },
    { name: '小调五声', melody: [0, 3, 5, 7, 10], parent: [0, 2, 3, 5, 7, 8, 10] },
    { name: 'Dorian', melody: [0, 2, 3, 5, 7, 9, 10], parent: [0, 2, 3, 5, 7, 9, 10] },
    { name: '和声小调', melody: [0, 2, 3, 5, 7, 8, 11], parent: [0, 2, 3, 5, 7, 8, 11] },
    { name: '混合利底亚', melody: [0, 2, 4, 5, 7, 9, 10], parent: [0, 2, 4, 5, 7, 9, 10] },
    { name: '佩洛格风', melody: [0, 1, 3, 7, 8], parent: [0, 1, 3, 5, 7, 8, 10] },
    { name: '大调', melody: [0, 2, 4, 5, 7, 9, 11], parent: [0, 2, 4, 5, 7, 9, 11] },
  ];
  const LEADS = ['铜锣', '竹笛', '拨弦', '木琴'];
  const DRUMS = ['D.TTD.T.', 'D..TD.T.', 'D.T.DTT.', 'DT.TD.TT', 'D.TD..T.', 'D..DT.T.'];   // D=咚 T=哒
  const PROGS = [[0, 5, 3, 4], [0, 3, 4, 0], [0, 4, 5, 3], [5, 3, 0, 4], [0, 6, 5, 4], [0, 3, 6, 4], [0, 2, 3, 4]];
  const RHYTHMS = ['x.xxx.x.', 'xx.x.xx.', 'x..xx.x.', 'x.x.xxx.', 'xxx..x.x', 'x.xx.x..', '.xx.x.xx'];
  const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function compose(id) {
    const home = id === 'home', n = home ? 0 : id;
    const r = rng(home ? 20261009 : n * 7919 + 17), pick = a => a[Math.floor(r() * a.length)];
    const mode = home ? MODES[0] : MODES[(n * 5 + 2) % MODES.length];
    const lead = home ? '木琴' : LEADS[(n * 3 + 1) % LEADS.length];
    const drum = home ? 'D...T...' : DRUMS[(n * 7) % DRUMS.length];
    const key = home ? 5 : (n * 5 + 7) % 12;                     // 每轮换一个调
    const bpm = home ? 92 : 104 + ((n * 11) % 5) * 6;            // 104–128 拍
    const tonic = 48 + (key > 5 ? key - 12 : key);               // 主音落在 F#2–F3，旋律不会太尖
    const prog = home ? [0, 3, 0, 4] : pick(PROGS);
    const bars = [...prog, ...prog.slice(0, 3), 4];              // 8 小节，最后一小节回属和弦
    const chordOf = d => [0, 2, 4].map(k => tonic + mode.parent[(d + k) % 7] + 12 * Math.floor((d + k) / 7));
    const scale = []; for (let o = 1; o <= 2; o++) mode.melody.forEach(x => scale.push(tonic + 12 * o + x)); scale.push(tonic + 36);
    const near = (m, set) => set.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
    const rA = home ? 'x..x.x..' : pick(RHYTHMS), rB = home ? 'x.x...x.' : pick(RHYTHMS);
    const melody = [];
    let idx = Math.floor(scale.length / 2) - 2;
    bars.forEach((d, b) => {
      const chordTones = scale.filter(m => chordOf(d).some(c => (m - c) % 12 === 0));
      const mask = b === 4 || b === 5 ? rB : rA;
      for (let e = 0; e < 8; e++) {
        if (b === 7) { melody.push(e === 0 ? near(scale[idx], scale.filter(m => (m - tonic) % 12 === 0)) : 0); continue; }   // 收在主音
        if (mask[e] !== 'x') { melody.push(0); continue; }
        idx = Math.max(2, Math.min(scale.length - 3, idx + pick([-2, -1, -1, 1, 1, 2, 0])));
        let m = scale[idx];
        if (e === 0 || e === 4) { m = near(m, chordTones); idx = scale.indexOf(m); }   // 强拍落在和弦音
        melody.push(m);
      }
    });
    const bass = home ? 'sparse' : pick(['pump', 'walk', 'sparse']);
    return { id, name: home ? '主页 · 大厅曲' : `第 ${n} 轮 · ${KEYS[key]} ${mode.name} · ${lead} · ${bpm} 拍`, bpm, mode, lead, drum, bars, chordOf, melody, bass, home };
  }

  // ---------- 演奏 ----------
  function leadNote(t, m, lead, bus) {
    const f = hz(m);
    if (lead === '铜锣') { voice(t, f, 'sine', 0.17, 0.55, bus); voice(t, f * 2.76, 'sine', 0.04, 0.25, bus); }
    else if (lead === '木琴') { voice(t, f, 'sine', 0.16, 0.35, bus); voice(t, f * 4, 'sine', 0.03, 0.08, bus); }
    else if (lead === '拨弦') { voice(t, f, 'square', 0.05, 0.28, bus); voice(t, f * 2, 'triangle', 0.04, 0.18, bus); }
    else {   // 竹笛：慢起音、轻微颤音
      const ctx = Sound.ctx, o = ctx.createOscillator(), gn = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); lfo.frequency.value = 5.5; lg.gain.value = f * 0.008;
      lfo.connect(lg); lg.connect(o.frequency);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.13, t + 0.05); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(gn); gn.connect(bus); o.start(t); lfo.start(t); o.stop(t + 0.52); lfo.stop(t + 0.52);
    }
  }
  let track = compose('home'), timer = null, step = 0, nextT = 0, sprint = false, pending = null;
  let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
  function play(i, t) {
    const bus = Sound.musicBus, bar = i >> 3, e = i & 7, d = track.bars[bar], chord = track.chordOf(d), root = chord[0] - 12;
    const m = track.melody[i]; if (m) leadNote(t, m, track.lead, bus);
    const b = { pump: [root, 0, 0, root, root + 7, 0, root + 12, 0], walk: [root, 0, chord[1] - 12, 0, root + 7, 0, chord[1] - 12 + 12, 0], sparse: [root, 0, 0, 0, root + 7, 0, 0, 0] }[track.bass][e];
    if (b) voice(t, hz(b), 'triangle', 0.22, track.bass === 'sparse' ? 0.6 : 0.32, bus);
    if (track.home ? e === 0 : (e === 2 || e === 6)) chord.forEach(n => voice(t, hz(n), 'triangle', track.home ? 0.025 : 0.035, track.home ? 0.9 : 0.18, bus));
    const pat = sprint && !track.home ? track.drum.replace(/\./g, (c, k) => (k % 2 ? 'T' : c)) : track.drum;
    if (pat[e] === 'D') thump(t, bus, track.home ? 0.3 : 0.5); else if (pat[e] === 'T') hiss(t, 1900, 1.3, track.home ? 0.15 : 0.28, 0.07, bus);
  }
  function tick() {
    const ctx = Sound.ctx, eighth = 60 / (track.bpm + (sprint && !track.home ? 18 : 0)) / 2;
    while (nextT < ctx.currentTime + 0.25) { play(step, nextT); nextT += eighth; step = (step + 1) % 64; }
  }
  // 换曲：先淡出，再从头播新曲并淡入
  function setTrack(id) {
    if ((pending || track).id === id) return;
    const next = compose(id);
    pending = next;
    if (!timer || !Sound.ctx) { track = next; pending = null; step = 0; button(); return; }
    const g = Sound.musicBus.gain, now = Sound.ctx.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0.0001, now + 0.5);
    setTimeout(() => {
      if (pending !== next) return;
      track = next; pending = null; step = 0; nextT = Sound.ctx.currentTime + 0.05;
      const t2 = Sound.ctx.currentTime; g.cancelScheduledValues(t2); g.setValueAtTime(0.0001, t2); g.linearRampToValueAtTime(0.16, t2 + 0.8);
      button();
    }, 520);
  }
  function start() {
    if (!on || !Sound.ensure() || timer) return;
    step = 0; nextT = Sound.ctx.currentTime + 0.08;
    Sound.musicBus.gain.setValueAtTime(0.16, Sound.ctx.currentTime);
    timer = setInterval(tick, 50);
  }
  function stop() { clearInterval(timer); timer = null; }
  function button() {
    const b = document.getElementById('btn-music'); if (!b) return;
    b.textContent = on ? '🎵 音乐：开' : '🎵 音乐：关'; b.setAttribute('aria-pressed', on);
    b.title = on ? `正在播放：${(pending || track).name}` : '背景音乐已关闭';
  }
  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* 忽略 */ }
    if (on) start(); else stop();
    button();
  }
  return { start, stop, toggle, button, setTrack, compose, setSprint(v) { sprint = !!v; }, playing: () => !!timer,
    state: () => ({ on, sprint, playing: !!timer, audio: Sound.ctx ? Sound.ctx.state : 'none', step, track: (pending || track).name }) };
})();

const Sfx = (() => {
  const KEY = 'pm-sfx';
  const { hz, voice, hiss, thump } = Sound;
  let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } })();
  const last = {};
  const notes = (t, ms, type, peak, decay, gap) => ms.forEach((m, k) => voice(t + k * gap, hz(m), type, peak, decay, Sound.sfxBus));
  const SOUNDS = {
    dice: t => { for (let k = 0; k < 6; k++) hiss(t + k * 0.07 + Math.random() * 0.03, 2600 + Math.random() * 1500, 4, 0.35, 0.04, Sound.sfxBus); },
    diceStop: t => { thump(t, Sound.sfxBus, 0.35); hiss(t, 1200, 2, 0.2, 0.05, Sound.sfxBus); },
    seat: t => { thump(t, Sound.sfxBus, 0.6); notes(t + 0.08, [84, 91], 'sine', 0.2, 0.5, 0.09); },
    up: t => notes(t, [72, 76, 79, 84], 'triangle', 0.18, 0.3, 0.07),
    coin: t => notes(t, [88, 95], 'sine', 0.16, 0.25, 0.06),
    jail: t => { notes(t, [67, 64, 60], 'square', 0.06, 0.3, 0.14); hiss(t + 0.45, 500, 0.8, 0.4, 0.3, Sound.sfxBus); },
    flag: t => notes(t, [72, 76, 79, 84], 'square', 0.07, 0.35, 0.1),
    card: t => hiss(t, 900, 1.5, 0.3, 0.22, Sound.sfxBus, 3500),
    fate: t => notes(t, [69, 75], 'sine', 0.16, 0.6, 0.18),
    agent: t => notes(t, [52, 53, 52, 53], 'triangle', 0.22, 0.2, 0.17),
    ding: t => notes(t, [91], 'sine', 0.18, 0.4, 0),
    fanfare: t => { notes(t, [67, 72, 76], 'square', 0.06, 0.25, 0.1); notes(t + 0.3, [79, 84], 'square', 0.07, 0.6, 0); },
    gov: t => { notes(t, [60, 64, 67, 72], 'square', 0.06, 0.3, 0.12); notes(t + 0.5, [72, 76, 79, 84], 'triangle', 0.12, 1.2, 0); },
    duel: t => { for (let k = 0; k < 8; k++) hiss(t + k * 0.05, 1500, 1, 0.2 + k * 0.02, 0.05, Sound.sfxBus); thump(t + 0.42, Sound.sfxBus); },
    tip: t => notes(t, [84, 88], 'sine', 0.08, 0.15, 0.06),
  };
  function play(name) {
    if (!on || !SOUNDS[name] || document.hidden || !Sound.ensure()) return;
    const now = performance.now();
    if (now - (last[name] || 0) < 90) return;   // 同一种声音不要连发
    last[name] = now;
    SOUNDS[name](Sound.ctx.currentTime + 0.01);
  }
  function button() {
    const b = document.getElementById('btn-sfx'); if (!b) return;
    b.textContent = on ? '🔔 音效：开' : '🔕 音效：关'; b.setAttribute('aria-pressed', on);
  }
  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* 忽略 */ }
    button(); if (on) play('ding');
  }
  return { play, toggle, button, enabled: () => on };
})();

// 切到别的分页时整体暂停，回来再继续
document.addEventListener('visibilitychange', () => {
  const ctx = Sound.ctx; if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});
