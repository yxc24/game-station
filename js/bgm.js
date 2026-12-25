/* ============ 共用背景音乐：Web Audio 实时合成，无需音频文件 ============
   用法：<script src="../../js/bgm.js" data-track="blackjack"></script>
   - 每个页面一首曲子（见 TRACKS），第一次点击或按键后开始播放（浏览器的规定）。
   - 开关存在 localStorage「gs-music」，全站共用。页面里有 [data-bgm-toggle] 就用它，
     否则在「← Game Station」旁边放一个 ♪ 按钮。
   - 大马政坛大富翁、Snack Dash、唱片机自带音乐，保险箱要安静听声音，都不用这个文件。 */
(() => {
  'use strict';
  const KEY = 'gs-music';
  const { track: trackId, place: placing } = document.currentScript.dataset;   // data-place：below 宽屏也放在返回按钮下面；beside 横屏手机也放右边

  /* ---------- 曲谱 ----------
     每个字符串是一小节，用空格分成若干格（格数要能整除 16）；「.」是休止。
     prog：每小节的和弦级数；lead / arp / bass 的数字是音阶级数（0 = 主音，可为负或超过一个八度）。
     bass 和 arp 相对当前和弦根音，lead 相对主音。鼓：x 重、o 轻。 */
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10];
  const PENTA = [0, 2, 4, 7, 9], HIRA = [0, 2, 3, 7, 8], BLUES = [0, 3, 5, 6, 7, 10];
  const TRACKS = {
    // 主页：清晨、疏落的琴声
    home: {
      bpm: 64, root: 53, scale: MAJOR, prog: [0, 5, 3, 4, 0, 2, 3, 0], chord: 4, wet: 0.5,
      pad: 0.05, bass: ['0 . . .'], bassType: 'sub', bassVol: 0.16,
      lead: { type: 'koto', scale: PENTA, oct: 1, vol: 0.13, bars: [
        '4 . . 3 . . 2 .', '. . 3 . . . . .', '1 . . 2 . . 3 .', '. . . . 2 . . .',
        '5 . . 4 . . 3 .', '. . 2 . 3 . . .', '1 . . . 2 . 1 .', '0 . . . . . . .'] }
    },
    // 牛市牌局：慵懒的爵士 lo-fi，适合慢慢想牌
    'bull-run': {
      bpm: 76, swing: 0.16, root: 53, scale: MAJOR, prog: [1, 4, 0, 5, 1, 4, 2, 5], chord: 4, wet: 0.25,
      keys: { type: 'ep', vol: 0.055, bars: ['x . . . . . x .', '. . x . x . . .'] },
      bass: ['0 . . 0 4 . . .', '0 . . 2 . . 4 .'], bassType: 'round', bassVol: 0.2,
      kick: 'x . . . . . . x . . x . . . . .', snare: '. . . . o . . . . . . . o . . .', hat: 'o . o . o . o o',
      lead: { type: 'ep', scale: PENTA, oct: 1, vol: 0.075, bars: [
        '. . 4 . 3 . 2 .', '. 3 . . 1 . . .', '. . 2 . 3 . 4 .', '5 . . 4 . . . .',
        '. . 5 . 4 . 3 .', '. 2 . . 3 . . .', '. . 1 . 2 . 3 .', '2 . . . . . . .'] }
    },
    // Neon Dragon：合成器浪潮，持续推进
    'neon-dragon': {
      bpm: 112, root: 45, scale: MINOR, prog: [0, 0, 5, 5, 2, 2, 6, 6], chord: 3, wet: 0.25,
      pad: 0.03, padType: 'sawtooth', bass: ['0 0 0 0 0 0 7 0'], bassType: 'saw', bassVol: 0.12,
      arp: { type: 'saw', oct: 2, vol: 0.03, bars: ['0 2 4 7 4 2 0 2 4 7 9 7 4 2 4 2'] },
      kick: 'x . . . x . . . x . . . x . . .', snare: '. . . . x . . . . . . . x . . .', hat: '. o . o . o . o',
      lead: { type: 'saw', oct: 2, vol: 0.05, bars: [
        '4 . . 3 . . 2 .', '4 . . . . . . .', '5 . . 4 . . 2 .', '0 . . . . . . .',
        '4 . . 6 . . 4 .', '7 . . . 6 . 4 .', '6 . . 5 . . 3 .', '1 . . . . . . .'] }
    },
    // 元素进化：远古山谷，手鼓和笛声
    'elemental-evolution': {
      bpm: 84, root: 50, scale: DORIAN, prog: [0, 0, 3, 3, 6, 6, 0, 0], chord: 3, wet: 0.5,
      pad: 0.045, bass: ['0 . . . 0 . . .'], bassType: 'sub', bassVol: 0.18,
      arp: { type: 'mallet', oct: 1, vol: 0.045, bars: ['0 . 4 . 2 . 4 .', '7 . 4 . 2 . 4 .'] },
      tom: 'x . . o . . x . o . x . . o o .',
      lead: { type: 'flute', oct: 1, vol: 0.075, bars: [
        '4 . . . 6 . 7 .', '6 . . . 4 . . .', '. . 5 . 4 . 3 .', '5 . . . . . . .',
        '6 . . . 8 . 7 .', '6 . 5 . 3 . . .', '4 . . . 3 . 1 .', '0 . . . . . . .'] }
    },
    // EmojiMon：掌机冒险的方波小调
    emojimon: {
      bpm: 118, root: 48, scale: MAJOR, prog: [0, 4, 5, 3, 0, 4, 3, 4], chord: 3, wet: 0.08,
      arp: { type: 'chip', oct: 1, vol: 0.02, bars: ['0 2 4 2 0 2 4 2'] },
      bass: ['0 . 4 . 0 . 4 .'], bassType: 'chipbass', bassVol: 0.13,
      snare: '. . o . . . o .', hat: 'o . o . o . o .',
      lead: { type: 'chip', oct: 2, vol: 0.04, bars: [
        '4 . 2 4 7 . 4 .', '6 . 4 . 1 . . .', '5 . 4 5 7 . 5 .', '3 . 5 . 3 . . .',
        '4 . 2 4 7 . 9 .', '8 . 6 . 4 . . .', '5 4 3 . 5 4 3 .', '1 . 3 . 4 . . .'] }
    },
    // IGNIS：深夜酒吧，慢蓝调
    'zippo-lighter': {
      bpm: 58, swing: 0.2, root: 45, scale: DORIAN, prog: [0, 0, 3, 0, 4, 3, 0, 4], chord: 4, wet: 0.4,
      keys: { type: 'ep', vol: 0.05, bars: ['x . . . . . . .', '. . . x . . . .'] },
      bass: ['0 . 2 . 4 . 5 .', '7 . 5 . 4 . 2 .'], bassType: 'round', bassVol: 0.2,
      brush: 'o . . . x . . o o . . . x . . .',
      lead: { type: 'mute', scale: BLUES, oct: 1, vol: 0.055, bars: [
        '. . 5 . 4 . . .', '. . 2 . 1 . 0 .', '. . . . . . . .', '1 2 . . 4 . . .',
        '. 6 . 5 . 4 . .', '3 . 2 . 1 . . .', '0 . . . . . . .', '. . . . . . . .'] }
    },
    // 木鱼：寺里的早晨，长音和很少的笛声，给敲击声留地方
    'wooden-fish': {
      bpm: 50, root: 50, scale: MAJOR, prog: [0, 0, 3, 0, 5, 3, 4, 0], chord: 3, wet: 0.6,
      pad: 0.03, bass: ['0 . . .'], bassType: 'sub', bassVol: 0.12,
      lead: { type: 'flute', scale: PENTA, oct: 1, vol: 0.045, bars: [
        '4 . . . 3 . . .', '. . . . . . . .', '5 . . . 4 . 3 .', '. . . . . . . .',
        '2 . . . 3 . . .', '1 . . . . . . .', '2 . . 1 . . . .', '0 . . . . . . .'] }
    },
    // 机械键盘：轻轻的 lo-fi，不盖过按键声
    keyboard: {
      bpm: 72, swing: 0.16, root: 51, scale: MAJOR, prog: [3, 2, 1, 0, 3, 4, 5, 5], chord: 4, wet: 0.3,
      keys: { type: 'ep', vol: 0.035, bars: ['x . . . . . x .', '. . x . . . . .'] },
      bass: ['0 . . 0 4 . . .'], bassType: 'round', bassVol: 0.13,
      kick: 'x . . . . . . x . . x . . . . .', brush: '. . . . x . . . . . . . x . . .',
      lead: { type: 'vibes', scale: PENTA, oct: 1, vol: 0.035, bars: [
        '. . 5 . 4 . . .', '. . . . 3 . 4 .', '2 . . . . . . .', '. . . . . . . .',
        '. . 4 . 5 . 7 .', '. . 6 . . . 5 .', '4 . . . . . . .', '. . . . . . . .'] }
    },
    // Royal Blackjack：赌场休息室摇摆乐，行走贝斯
    blackjack: {
      bpm: 112, swing: 0.3, root: 46, scale: DORIAN, prog: [0, 3, 0, 0, 3, 3, 1, 4], chord: 4, wet: 0.25,
      keys: { type: 'ep', vol: 0.045, bars: ['. . . x . . . .', 'x . . x . . . .'] },
      bass: ['0 . 2 . 4 . 5 .', '7 . 6 . 4 . 2 .'], bassType: 'round', bassVol: 0.19,
      ride: 'x . x o x . x o', brush: '. . x . . . x .',
      lead: { type: 'vibes', oct: 2, vol: 0.055, bars: [
        '4 . 3 2 . . 4 .', '. 5 . . 3 . . .', '2 . 3 4 . . . .', '. . . . . . . .',
        '5 . 4 3 . . 5 .', '. 7 . 6 . . 5 .', '3 . 1 . 3 . 5 .', '4 . . . . . . .'] }
    },
    // 议会之路：轻快的木琴和手鼓
    'monopoly-malaysia': {
      bpm: 100, root: 55, scale: MAJOR, prog: [0, 3, 0, 4, 5, 3, 4, 0], chord: 3, wet: 0.2,
      arp: { type: 'pluck', oct: 0, vol: 0.045, bars: ['. 2 4 . . 2 4 .'] },
      bass: ['0 . . . 4 . 0 .'], bassType: 'round', bassVol: 0.17,
      tom: 'x . . o . . o . x . o . . . o .', shaker: 'o . x . o . x .',
      lead: { type: 'mallet', scale: PENTA, oct: 1, vol: 0.1, bars: [
        '2 . 3 4 . 3 2 .', '3 . . 4 5 . . .', '4 . 3 2 . 1 2 .', '1 . . . 3 . . .',
        '4 . 5 6 . 5 4 .', '3 . . 5 4 . . .', '3 . 2 1 . 2 1 .', '0 . . . . . . .'] }
    },
    // 炸弹人：紧张又俏皮的街机曲
    bomberman: {
      bpm: 128, root: 45, scale: MINOR, prog: [0, 0, 5, 6, 0, 0, 3, 4], chord: 3, wet: 0.08,
      arp: { type: 'chip', oct: 2, vol: 0.016, bars: ['0 . 2 . 4 . 2 .'] },
      bass: ['0 0 . 0 7 . 0 .', '0 0 . 0 4 . 2 .'], bassType: 'chipbass', bassVol: 0.13,
      kick: 'x . . . x . . .', snare: '. . o . . . o .', hat: 'o o o o o o o o',
      lead: { type: 'chip', oct: 2, vol: 0.035, bars: [
        '0 . 2 . 4 . 2 .', '3 2 . 1 . . . .', '5 . 4 . 2 . 4 .', '3 . . . 1 . . .',
        '0 . 2 . 4 . 7 .', '6 4 . 3 . . . .', '3 . 5 . 7 . 5 .', '6 . 4 . . . . .'] }
    },
    // Soccer Showdown：看台上的桑巴鼓和拍手
    'soccer-showdown': {
      bpm: 116, root: 48, scale: MAJOR, prog: [0, 0, 3, 4, 5, 3, 4, 4], chord: 3, wet: 0.3,
      keys: { type: 'brass', vol: 0.03, bars: ['x . . x . . x .', '. . x . . x . .'] },
      bass: ['0 . . 0 4 . 0 .'], bassType: 'round', bassVol: 0.18,
      kick: 'x . . x x . . x', clap: '. . . . x . . . . . . . x . x .', shaker: 'x o o x x o o x x o o x x o o x', tom: '. . o . . o . . . . o . o . o .',
      lead: { type: 'brass', oct: 1, vol: 0.05, bars: [
        '4 . 4 . 5 . 4 .', '2 . . . . . . .', '3 . 3 . 4 . 5 .', '4 . . . . . . .',
        '7 . 7 . 6 . 5 .', '5 . 4 . 3 . . .', '4 . 4 . 5 . 6 .', '4 . . . . . . .'] }
    },
    // Ninja Fortune：月夜古筝与太鼓
    'ninja-fortune-slots': {
      bpm: 92, root: 50, scale: MINOR, prog: [0, 0, 5, 0, 3, 5, 4, 0], chord: 3, wet: 0.35,
      pad: 0.022, bass: ['0 . . . 0 . . .'], bassType: 'sub', bassVol: 0.16,
      taiko: 'x . . . . . o . x . . o . . o o', hat: '. . o . . . o .',
      arp: { type: 'koto', oct: 1, vol: 0.035, bars: ['0 . 4 . 7 . 4 .'] },
      lead: { type: 'koto', scale: HIRA, oct: 1, vol: 0.11, bars: [
        '5 . 4 3 . . 2 .', '3 . . . . . . .', '4 . 3 2 . . 1 .', '0 . . . 2 3 . .',
        '5 . 6 7 . . 6 .', '5 . 4 . 3 . . .', '4 3 2 . 1 . 2 .', '0 . . . . . . .'] }
    }
  };
  const T = TRACKS[trackId];
  if (!T) return;
  const cut = s => s.split(' ');
  const cutAll = v => (Array.isArray(v) ? v : [v]).map(cut);
  const DRUMS = ['kick', 'snare', 'hat', 'clap', 'tom', 'taiko', 'brush', 'ride', 'shaker'].filter(d => T[d]).map(d => [d, cut(T[d])]);
  const bassBars = T.bass && cutAll(T.bass), leadBars = T.lead && cutAll(T.lead.bars);
  const arpBars = T.arp && cutAll(T.arp.bars), keyBars = T.keys && cutAll(T.keys.bars);

  /* ---------- 音频图 ---------- */
  let ctx = null, out = null, dry = null, wet = null, noise = null;
  const LEVEL = 0.75;
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    dry = ctx.createGain(); dry.connect(out);
    wet = ctx.createGain(); wet.gain.value = T.wet;
    const len = ctx.sampleRate * 2.2 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const rev = ctx.createConvolver(); rev.buffer = ir; dry.connect(wet); wet.connect(rev); rev.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (deg, scale, oct) => T.root + scale[((deg % scale.length) + scale.length) % scale.length] + 12 * (Math.floor(deg / scale.length) + oct);

  // 一个带包络的振荡器；cutoff 给低通滤波，sweep 是滤波终点
  function osc(t, f, type, vol, dur, { atk = 0.005, cutoff = 0, sweep = 0, detune = 0, hold = false } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    if (hold) g.gain.setValueAtTime(vol, t + Math.max(atk, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let tail = o;
    if (cutoff) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cutoff, t);
      if (sweep) lp.frequency.exponentialRampToValueAtTime(sweep, t + dur * 0.7);
      o.connect(lp); tail = lp;
    }
    tail.connect(g); g.connect(dry); o.start(t); o.stop(t + dur + 0.03);
    return o;
  }
  function hit(t, freq, q, vol, dur, type = 'bandpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dry); s.start(t); s.stop(t + dur + 0.02);
  }
  function boom(t, from, to, vol, dur) { osc(t, from, 'sine', vol, dur).frequency.exponentialRampToValueAtTime(to, t + dur * 0.5); }

  const VOICE = {
    koto(t, m, v) { const f = hz(m); osc(t, f, 'sawtooth', v * 0.7, 1.3, { atk: 0.003, cutoff: Math.min(f * 7, 9000), sweep: f * 1.2 }); osc(t, f, 'triangle', v, 1.6, { atk: 0.003 }); },
    pluck(t, m, v) { const f = hz(m); osc(t, f, 'triangle', v, 0.4); osc(t, f * 2, 'sine', v * 0.4, 0.2); },
    mallet(t, m, v) { const f = hz(m); osc(t, f, 'sine', v, 0.5, { atk: 0.003 }); osc(t, f * 4, 'sine', v * 0.22, 0.09, { atk: 0.002 }); },
    vibes(t, m, v) { const f = hz(m); osc(t, f, 'sine', v, 1.4); osc(t, f * 4, 'sine', v * 0.15, 0.4); },
    ep(t, m, v) { const f = hz(m); osc(t, f, 'sine', v, 1.5); osc(t, f, 'triangle', v * 0.4, 0.8, { detune: 5 }); osc(t, f * 3, 'sine', v * 0.12, 0.2); },
    chip(t, m, v) { osc(t, hz(m), 'square', v, 0.2, { atk: 0.002, hold: true }); },
    saw(t, m, v) { const f = hz(m); osc(t, f, 'sawtooth', v, 0.4, { cutoff: f * 6, sweep: f * 1.5, detune: -7 }); osc(t, f, 'sawtooth', v, 0.4, { cutoff: f * 6, sweep: f * 1.5, detune: 7 }); },
    flute(t, m, v) { const f = hz(m), o = osc(t, f, 'triangle', v, 1.1, { atk: 0.09, hold: true }), l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.007; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.2); l.stop(t + 1.15); },
    mute(t, m, v) { const f = hz(m); osc(t, f, 'sawtooth', v, 0.9, { atk: 0.05, cutoff: f * 3, sweep: f * 1.6, hold: true }); },
    brass(t, m, v) { const f = hz(m); osc(t, f, 'sawtooth', v, 0.36, { atk: 0.025, cutoff: f * 4, hold: true, detune: -6 }); osc(t, f, 'sawtooth', v, 0.36, { atk: 0.025, cutoff: f * 4, hold: true, detune: 6 }); }
  };
  const BASS = {
    sub: (t, f, v) => { osc(t, f, 'sine', v, 1.6, { atk: 0.02 }); osc(t, f * 2, 'triangle', v * 0.25, 0.9); },
    round: (t, f, v) => { osc(t, f, 'triangle', v, 0.5, { cutoff: 700 }); osc(t, f, 'sine', v * 0.7, 0.55); },
    saw: (t, f, v) => osc(t, f, 'sawtooth', v, 0.24, { cutoff: 900, sweep: 180, hold: true }),
    chipbass: (t, f, v) => osc(t, f, 'triangle', v * 1.3, 0.22, { hold: true })
  };
  const DRUM = {
    kick: (t, a) => boom(t, 130, 45, 0.36 * a, 0.26),
    snare: (t, a) => { hit(t, 1900, 0.7, 0.2 * a, 0.14); osc(t, 190, 'triangle', 0.09 * a, 0.09); },
    hat: (t, a) => hit(t, 8000, 0.8, 0.07 * a, 0.045, 'highpass'),
    clap: (t, a) => { [0, 0.012, 0.026].forEach(d => hit(t + d, 1300, 1.4, 0.2 * a, 0.09)); },
    tom: (t, a) => { boom(t, 175, 95, 0.24 * a, 0.28); hit(t, 900, 1, 0.06 * a, 0.04); },
    taiko: (t, a) => { boom(t, 105, 52, 0.42 * a, 0.5); hit(t, 420, 0.8, 0.1 * a, 0.07); },
    brush: (t, a) => hit(t, 3400, 0.5, 0.075 * a, 0.17),
    ride: (t, a) => { hit(t, 9500, 2, 0.05 * a, 0.22, 'highpass'); osc(t, 5200, 'sine', 0.006 * a, 0.25); },
    shaker: (t, a) => hit(t, 6200, 1.5, 0.055 * a, 0.05)
  };

  /* ---------- 编排：8 小节一轮；每第 4 轮主旋律休息，避免听腻 ---------- */
  const STEP = 60 / T.bpm / 4;
  let bar = 0, step = 0, nextT = 0, timer = 0;
  const at = (cells, s) => { const w = 16 / cells.length; return s % w ? '.' : cells[s / w]; };
  function playStep(b, s, t) {
    const inLoop = b % T.prog.length, loop = Math.floor(b / T.prog.length), deg = T.prog[inLoop];
    if (T.swing && s % 4 === 2) t += STEP * T.swing * 2;
    const tones = Array.from({ length: T.chord }, (_, i) => note(deg + i * 2, T.scale, 0));
    if (T.pad && s === 0) tones.forEach((m, i) => { const f = hz(m); osc(t, f, T.padType || 'triangle', T.pad, STEP * 18, { atk: STEP * 5, cutoff: 1100, hold: true, detune: i % 2 ? 6 : -6 }); });
    if (keyBars && at(keyBars[b % keyBars.length], s) !== '.') tones.forEach((m, i) => VOICE[T.keys.type](t + i * 0.008, m, T.keys.vol));
    if (bassBars) { const c = at(bassBars[b % bassBars.length], s); if (c !== '.') BASS[T.bassType](t, hz(note(deg + +c, T.scale, T.root >= 50 ? -2 : -1)), T.bassVol); }
    if (arpBars) { const c = at(arpBars[b % arpBars.length], s); if (c !== '.') VOICE[T.arp.type](t, note(deg + +c, T.scale, T.arp.oct), T.arp.vol); }
    if (leadBars && loop % 4 !== 3) { const c = at(leadBars[b % leadBars.length], s); if (c !== '.') VOICE[T.lead.type](t, note(+c, T.lead.scale || T.scale, T.lead.oct), T.lead.vol); }
    if (b > 0 || !T.lead) DRUMS.forEach(([d, cells]) => { const c = at(cells, s); if (c !== '.') DRUM[d](t, c === 'x' ? 1 : 0.55); });
  }
  function tick() {
    if (ctx.state !== 'running') return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.08;   // 卡顿或刚恢复时重新对拍，不补播
    while (nextT < ctx.currentTime + 0.3) {
      playStep(bar, step, nextT); nextT += STEP;
      if (++step === 16) { step = 0; bar++; }
    }
  }

  /* ---------- 开关 ---------- */
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  const buttons = new Set();
  function paint() {
    buttons.forEach(b => {
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? '背景音乐：开' : '背景音乐：关';
      b.setAttribute('aria-label', '背景音乐');
      b.classList.toggle('bgm-off', !on);
    });
  }
  function start() {
    if (!on || document.hidden || (!ctx && !build())) return;
    if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(LEVEL, ctx.currentTime, 0.5);
    if (!timer) timer = setInterval(tick, 80);
  }
  function stop() {
    clearInterval(timer); timer = 0;
    if (!ctx) return;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  }
  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    paint(); on ? start() : stop();
  }
  // 浏览器要求先有操作才能出声：没在播放时，每次操作都试一次
  const kick = e => {
    if (e.target.closest && e.target.closest('.bgm-btn, [data-bgm-toggle]')) return;
    if (on && (!ctx || ctx.state !== 'running')) start();
  };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, kick, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { clearInterval(timer); timer = 0; ctx.suspend(); } else start();
  });

  /* ---------- 按钮 ---------- */
  const NOTE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path class="bgm-slash" d="M3 3l18 18"/></svg>';
  function mount() {
    const css = document.createElement('style');
    css.textContent = '.bgm-slash{display:none}.bgm-off .bgm-slash{display:inline}.bgm-off svg{opacity:.65}' +
      '.bgm-btn{position:fixed;z-index:99999;display:flex;align-items:center;justify-content:center;padding:0;margin:0;cursor:pointer;touch-action:manipulation}' +
      '.bgm-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}';
    document.head.appendChild(css);
    let own = document.querySelector('[data-bgm-toggle]');
    const back = document.querySelector('a[href="../../index.html"]');
    if (own) own.innerHTML = NOTE;
    else {
      own = document.createElement('button'); own.type = 'button'; own.className = 'bgm-btn'; own.innerHTML = NOTE;
      document.body.appendChild(own);
      // 外观和位置跟着「← Game Station」走；横屏手机上放在它下面，其余放右边
      const place = () => {
        if (!back) { own.style.top = own.style.left = '14px'; own.style.width = own.style.height = '36px'; return; }
        const r = back.getBoundingClientRect(), cs = getComputedStyle(back), below = placing === 'beside' ? false : innerHeight <= 520 ? innerWidth > innerHeight : placing === 'below' && innerWidth > 640;
        const size = Math.max(32, Math.round(r.height));
        Object.assign(own.style, {
          width: size + 'px', minWidth: size + 'px', height: size + 'px', flex: 'none', color: cs.color, background: cs.backgroundColor, border: cs.border, borderRadius: cs.borderRadius,
          left: (below ? r.left : r.right + 8) + 'px', top: (below ? r.bottom + 8 : r.top + (r.height - size) / 2) + 'px'
        });
      };
      place(); addEventListener('resize', place); addEventListener('load', place);
    }
    own.addEventListener('click', e => { e.stopPropagation(); toggle(); if (e.detail) own.blur(); });   // 鼠标点完就放开焦点，免得空格键再次触发
    buttons.add(own); paint();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount();
  window.GSMusic = { toggle, get on() { return on; }, get playing() { return !!timer && ctx.state === 'running'; }, get ctx() { return ctx; }, get out() { return out; } };
})();
