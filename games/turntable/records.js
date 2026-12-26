/* 唱片曲目：全部现场合成，没有音频文件。
   每小节 16 格；字符串用空格分格，数字是音阶级数，「.」休止，鼓 x 重 o 轻。
   form 是编排：每个字母一段（2 小节一组和弦），写明哪些声部进来。 */
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PEN = [0, 2, 4, 7, 9];
const RECORDS = [
  {
    id: 'bus', name: '末班巴士', by: 'Lo-fi · 76 BPM', wax: '#17181b', label: ['#e9b44c', '#7d3f1c'], room: '#c98b4b',
    bpm: 76, swing: .17, root: 53, scale: MAJ, prog: [1, 4, 0, 5], sevenths: true,
    chord: { v: 'ep', vol: .075, bars: ['x . . . . . x .', '. . x . . . . .'] }, bass: { v: 'round', vol: .3, bars: ['0 . . 0 4 . . .', '0 . . 2 . . 4 .'] },
    drums: { kick: 'x . . . . . . x . . x . . . . .', snare: '. . . . x . . . . . . . x . . .', hat: 'o . o . o . o o' },
    lead: { v: 'ep', vol: .13, oct: 1, scale: PEN, bars: ['. . 4 . 3 . 2 .', '. 3 . . 1 . . .', '. . 2 . 3 . 4 .', '5 . . 4 . 2 . .'] },
    lead2: ['7 . 5 . 4 . . 3', '. . 4 . . 5 . .', '4 . 3 . 2 . 1 .', '2 . . . . . . .'],
    form: ['c', 'cb', 'cbd', 'cbdl', 'cbdl', 'cbdm', 'cb', 'cbdm', 'cbdl', 'c']
  },
  {
    id: 'sea', name: '海边的星期天', by: 'Bossa nova · 124 BPM', wax: '#1f7f8c', label: ['#f7ead0', '#e2664a'], room: '#6fb0ae',
    bpm: 124, root: 50, scale: MAJ, prog: [0, 0, 1, 4, 2, 5, 1, 4], sevenths: true,
    chord: { v: 'nylon', vol: .085, bars: ['x . . x . . x .', '. . x . . x . .'] }, bass: { v: 'round', vol: .3, bars: ['0 . . 4 4 . . 0'] },
    drums: { hat: 'x o x o x o x o', rim: 'x . . x . . x . . . x . . x . .', kick: 'x . . . . . o . x . . . . . o .' },
    lead: { v: 'flute', vol: .13, oct: 1, bars: ['4 . . 2 . . 4 .', '. . 6 . 5 . 4 .', '3 . . 1 . . 3 .', '. . 5 . 4 . . .', '6 . . 4 . . 6 .', '. . 8 . 7 . 5 .', '5 . 4 . 3 . 1 .', '2 . . . . . . .'] },
    lead2: ['. . 7 . 6 . 4 .', '6 . . . . . . .', '. . 5 . 4 . 3 .', '4 . . . . . . .', '. . 9 . 8 . 6 .', '7 . 5 . . . . .', '. 3 . 5 . 7 . 5', '4 . . 6 . . . .'],
    form: ['cb', 'cbd', 'cbdl', 'cbdl', 'cbdm', 'cbd', 'cbdl', 'cbdm', 'cb']
  },
  {
    id: 'neon', name: '霓虹公路', by: 'Synthwave · 108 BPM', wax: '#c2267c', label: ['#1b1040', '#38d6e8'], room: '#6a4ba8',
    bpm: 108, root: 45, scale: MIN, prog: [0, 5, 2, 6],
    chord: { v: 'pad', vol: .05, bars: ['x . . . . . . .'] }, bass: { v: 'saw', vol: .2, bars: ['0 0 0 0 0 0 7 0'] }, arp: { v: 'pluck', vol: .055, oct: 2, bars: ['0 2 4 7 4 2 0 2 4 7 9 7 4 2 4 2'] },
    drums: { kick: 'x . . . x . . . x . . . x . . .', clap: '. . . . x . . . . . . . x . . .', hat: '. o . o . o . o' },
    lead: { v: 'saw', vol: .09, oct: 1, bars: ['4 . . 3 . . 2 .', '4 . . 5 . . 7 .', '6 . . 4 . . 2 .', '1 . . . 3 . . .'] },
    lead2: ['7 . . . 6 . 7 .', '9 . 7 . 5 . 4 .', '4 . . 6 . . 4 .', '3 . 1 . . . . .'],
    form: ['ca', 'cab', 'cabd', 'cabdl', 'cabdl', 'cabdm', 'ca', 'cabdm', 'cabdl', 'ca']
  },
  {
    id: 'tea', name: '雨后茶馆', by: '古筝 · 66 BPM', wax: '#8f1f1a', label: ['#efe3c6', '#2f5d4a'], room: '#7f9a7c',
    bpm: 66, root: 50, scale: MAJ, prog: [0, 3, 5, 4],
    chord: { v: 'pad', vol: .03, bars: ['x . . . . . . .'] }, bass: { v: 'koto', vol: .13, bars: ['0 . . . 4 . . .', '0 . . . . . 4 .'] }, arp: { v: 'koto', vol: .05, oct: 0, bars: ['. 2 . 4 . 7 . 4', '. 4 . 7 . 4 . 2'] },
    drums: { rim: '. . . . . . . . . . . . o . . .' },
    lead: { v: 'koto', vol: .19, oct: 1, scale: PEN, bars: ['4 . . 3 2 . . .', '3 . 4 5 . . . .', '6 . 5 4 . . 3 .', '2 . . . . . 1 2'] },
    lead2: ['7 7 6 5 . . 6 .', '5 . 4 . 3 . . .', '4 . . 5 4 3 2 .', '3 . 1 . 0 . . .'],
    form: ['a', 'abc', 'abcl', 'abcm', 'abc', 'abcdl', 'abcdm', 'a']
  },
  {
    id: 'disco', name: '周五晚上', by: 'Disco · 114 BPM', wax: '#e0a51f', label: ['#fff1cf', '#c22f4e'], room: '#b8566b',
    bpm: 114, root: 45, scale: DOR, prog: [0, 0, 3, 3, 0, 0, 5, 4], sevenths: true,
    chord: { v: 'nylon', vol: .075, bars: ['. . x . . . x . . . x . . x . .'] }, bass: { v: 'slap', vol: .27, bars: ['0 . 7 0 . 7 0 . 0 7 . 7 4 . 6 .', '0 . 7 0 . 7 0 . 0 . 7 . 4 5 6 .'] },
    drums: { kick: 'x . . . x . . . x . . . x . . .', clap: '. . . . x . . . . . . . x . . .', open: '. . x . . . x . . . x . . . x .', hat: 'o . o . o . o .' },
    lead: { v: 'brass', vol: .085, oct: 1, bars: ['4 . 4 . . 3 4 .', '. . 6 . 4 . . .', '7 . 7 . . 6 7 .', '. . 4 . 3 . 1 .'] },
    lead2: ['. . 7 8 . 7 . 4', '6 . . . 4 . . .', '. . 7 8 . 9 . 8', '7 . 6 . 4 . . .'],
    form: ['db', 'dbc', 'dbcl', 'dbcm', 'db', 'dbcl', 'dbcm', 'dbc', 'dbcl', 'd']
  },
  {
    id: 'chip', name: '存档点', by: 'Chiptune · 140 BPM', wax: '#3fae5a', label: ['#101820', '#ffe14d'], room: '#5b8fc9',
    bpm: 140, root: 48, scale: MAJ, prog: [0, 4, 5, 3],
    bass: { v: 'chip', vol: .1, bars: ['0 . 0 . 7 . 0 .', '0 . 0 . 7 . 4 .'] }, arp: { v: 'chip', vol: .04, oct: 1, bars: ['0 2 4 7 0 2 4 7 0 2 4 7 0 2 4 7'] },
    drums: { kick: 'x . . . . . x . x . . . . . . .', snare: '. . . . x . . . . . . . x . . o', hat: 'x . o . x . o . x . o . x . o .' },
    lead: { v: 'chip', vol: .075, oct: 2, bars: ['4 . 2 . 4 . 7 .', '6 . 4 . . . 1 .', '2 . 4 . 5 . 7 .', '5 . 3 . 4 . . .'] },
    lead2: ['7 . 7 8 9 . 7 .', '8 . 6 . 4 . . .', '5 . 5 6 7 . 5 .', '3 4 5 . 7 . . .'],
    form: ['a', 'ab', 'abd', 'abdl', 'abdl', 'abdm', 'abdm', 'a', 'abdl', 'abdm', 'ab']
  },
  {
    id: 'deep', name: '深海电台', by: 'Ambient · 58 BPM', wax: '#12344f', label: ['#9fd8e6', '#0d2233'], room: '#2f6480',
    bpm: 58, root: 43, scale: MAJ, prog: [0, 4, 2, 3],
    chord: { v: 'pad', vol: .055, bars: ['x . . . . . . .'] }, bass: { v: 'round', vol: .2, bars: ['0 . . . . . . .'] }, arp: { v: 'bell', vol: .05, oct: 2, bars: ['. . 4 . . . 1 .', '. 7 . . . 4 . .', '. . . 2 . . . 8', '. 4 . . . . 6 .'] },
    lead: { v: 'bell', vol: .08, oct: 1, bars: ['4 . . . . . 6 .', '. . . . 8 . . .', '7 . . . . . 4 .', '. . . . . . . .'] },
    lead2: ['9 . . . 8 . . .', '. . 6 . . . . .', '4 . . . 6 . . .', '. . 1 . . . . .'],
    form: ['c', 'cba', 'cbal', 'cbam', 'cba', 'cbal', 'c']
  },
  {
    id: 'two', name: '凌晨两点', by: 'Deep house · 122 BPM', wax: '#4a2b7a', label: ['#f2c6ff', '#26123f'], room: '#4d4a78',
    bpm: 122, root: 41, scale: DOR, prog: [0, 0, 5, 3], sevenths: true,
    chord: { v: 'organ', vol: .05, bars: ['. . . x . . x . . . . x . . . .', '. . . x . . x . . . x . . . x .'] }, bass: { v: 'round', vol: .32, bars: ['0 . . 0 . . 7 . . 0 . . 4 . 6 .'] },
    drums: { kick: 'x . . . x . . . x . . . x . . .', open: '. . x . . . x . . . x . . . x .', clap: '. . . . x . . . . . . . x . . .', rim: '. . . o . . . . . o . . . . o .' },
    lead: { v: 'ep', vol: .11, oct: 2, bars: ['. . 4 . . 3 . .', '1 . . . . . . .', '. . 4 . . 6 . .', '4 . 3 . 1 . . .'] },
    lead2: ['7 . . 6 . . 4 .', '. . 3 . 4 . . .', '6 . . 4 . . 3 .', '. . 1 . . . . .'],
    form: ['d', 'db', 'dbc', 'dbcl', 'dbc', 'cl', 'dbcm', 'dbcl', 'dbcm', 'db', 'd']
  }
];

// 把一张唱片渲染成声音数据。整首一次渲染会越长越慢（所有音符都挂在同一张图上），
// 所以每 2 小节渲染一块，带着余音叠加起来。
const CHUNK = 2, TAIL = 2.6;
async function pressRecord(r) {
  const SR = 44100, BAR = 240 / r.bpm, bars = r.form.length * 4, ch = [0, 1].map(() => new Float32Array(Math.ceil((bars * BAR + TAIL + .2) * SR)));
  const starts = []; for (let b = 0; b < bars; b += CHUNK) starts.push(b);
  const worker = async () => {
    for (let b; (b = starts.shift()) !== undefined;) {
      const buf = await pressBars(r, b, SR), at = Math.round(b * BAR * SR);
      ch.forEach((d, c) => { const s = buf.getChannelData(c), n = Math.min(s.length, d.length - at); for (let i = 0; i < n; i++) d[at + i] += s[i]; });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return level(ch, SR, true);
}
function pressBars(r, from, SR) {
  const STEP = 60 / r.bpm / 4, BAR = STEP * 16;
  const ac = new OfflineAudioContext(2, Math.ceil((CHUNK * BAR + TAIL + .15) * SR), SR), mix = ac.createGain(); mix.connect(ac.destination);
  const ir = ac.createBuffer(2, SR * 1.6 | 0, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const rev = ac.createConvolver(), wet = ac.createGain(); rev.buffer = ir; wet.gain.value = .3; mix.connect(wet); wet.connect(rev); rev.connect(ac.destination);
  const nb = ac.createBuffer(1, SR / 2, SR), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const midi = (deg, oct = 0, sc = r.scale) => r.root + sc[((deg % sc.length) + sc.length) % sc.length] + 12 * (Math.floor(deg / sc.length) + oct);
  const env = (t, v, a, d, hold) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); if (hold) g.gain.setValueAtTime(v, t + a + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(mix); return g; };
  const osc = (t, f, type, v, d, { a = .004, lp = 0, lpTo = 0, det = 0, hold = false, to = 0 } = {}) => {
    const o = ac.createOscillator(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .5);
    const g = env(t, v, a, d, hold);
    if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(lp, t); if (lpTo) b.frequency.exponentialRampToValueAtTime(lpTo, t + d * .7); o.connect(b); b.connect(g); } else o.connect(g);
    o.start(t); o.stop(t + a + d + .02); return o;
  };
  const hit = (t, f, q, v, d, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, v, .001, d)); s.start(t); s.stop(t + d + .03); };
  const V = {
    ep(t, f, v) { osc(t, f, 'sine', v, 1.5); osc(t, f, 'triangle', v * .4, .8, { det: 5 }); osc(t, f * 3, 'sine', v * .13, .2); },
    nylon(t, f, v) { osc(t, f, 'sawtooth', v * .5, .5, { lp: f * 5, lpTo: f * 1.3 }); osc(t, f, 'triangle', v, .6); },
    flute(t, f, v) { const o = osc(t, f, 'triangle', v, .7, { a: .06, hold: true }), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 5.2; g.gain.value = f * .007; l.connect(g); g.connect(o.frequency); l.start(t + .15); l.stop(t + .8); },
    pad(t, f, v) { [-8, 8].forEach(det => osc(t, f, 'sawtooth', v, BAR * .95, { a: BAR * .15, lp: 900, det, hold: true })); },
    saw(t, f, v) { [-7, 7].forEach(det => osc(t, f, 'sawtooth', v * .6, .4, { lp: Math.min(f * 6, 8000), lpTo: f * 1.5, det })); },
    pluck(t, f, v) { osc(t, f, 'square', v * .6, .18, { lp: Math.min(f * 5, 9000), lpTo: f }); },
    round(t, f, v) { osc(t, f, 'triangle', v, .5, { lp: 700 }); osc(t, f, 'sine', v * .7, .55); },
    slap(t, f, v) { osc(t, f, 'sawtooth', v * .55, .17, { lp: 2200, lpTo: 260 }); osc(t, f, 'sine', v, .2); },
    brass(t, f, v) { [-6, 6].forEach(det => osc(t, f, 'sawtooth', v * .7, .24, { a: .015, lp: f * 3, lpTo: f * 5, det, hold: true })); },
    chip(t, f, v) { osc(t, f, 'square', v, .11, { hold: true }); },
    bell(t, f, v) { osc(t, f, 'sine', v, 2.2); osc(t, f * 2.76, 'sine', v * .3, 1.1); osc(t, f * 5.4, 'sine', v * .1, .4); },
    organ(t, f, v) { [1, 2, 3].forEach((k, i) => osc(t, f * k, 'sine', v * [1, .6, .35][i], .2, { a: .006, hold: true })); },
    koto(t, f, v) { osc(t, f, 'sawtooth', v * .6, 1.2, { lp: Math.min(f * 7, 9000), lpTo: f * 1.2 }); osc(t, f, 'triangle', v, 1.6); }
  };
  const D = {
    kick: (t, a) => osc(t, 130, 'sine', .5 * a, .28, { to: 45 }), open: (t, a) => hit(t, 7200, .7, .1 * a, .17, 'highpass'), snare: (t, a) => { hit(t, 1900, .7, .26 * a, .14); osc(t, 190, 'triangle', .13 * a, .09); },
    hat: (t, a) => hit(t, 8000, .8, .09 * a, .045, 'highpass'), clap: (t, a) => [0, .012, .026].forEach(d => hit(t + d, 1300, 1.4, .27 * a, .1)), rim: (t, a) => { osc(t, 1700, 'triangle', .1 * a, .03); hit(t, 2600, 3, .12 * a, .025); }
  };
  const cells = s => s.split(' '), at = (s, k) => { const c = cells(s), w = 16 / c.length; return k % w ? '.' : c[k / w]; };
  const low = r.root >= 50 ? -2 : -1;
  for (let b = from; b < from + CHUNK; b++) {
    const parts = r.form[b >> 2], deg = r.prog[b % r.prog.length], has = k => parts.includes(k), t0 = (b - from) * BAR + .15;
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * STEP + (r.swing && k % 4 === 2 ? STEP * r.swing * 2 : 0); let c;
      if (has('c') && r.chord && at(r.chord.bars[b % r.chord.bars.length], k) !== '.') (r.sevenths ? [0, 2, 4, 6] : [0, 2, 4]).forEach((x, i) => V[r.chord.v](t + (r.chord.v === 'pad' ? 0 : i * .009), hz(midi(deg + x)), r.chord.vol));
      if (has('b') && r.bass && (c = at(r.bass.bars[b % r.bass.bars.length], k)) !== '.') (r.bass.v === 'saw' ? (f => osc(t, f, 'sawtooth', r.bass.vol, .22, { lp: 900, lpTo: 180, hold: true })) : (f => V[r.bass.v](t, f, r.bass.vol)))(hz(midi(deg + +c, low)));
      if (has('a') && r.arp && (c = at(r.arp.bars[b % r.arp.bars.length], k)) !== '.') V[r.arp.v](t, hz(midi(deg + +c, r.arp.oct)), r.arp.vol);
      const L = has('l') ? r.lead.bars : has('m') ? r.lead2 : null;
      if (L && (c = at(L[b % L.length], k)) !== '.') V[r.lead.v](t, hz(midi(+c, r.lead.oct, r.lead.scale || r.scale)), r.lead.vol);
      if (has('d')) for (const d in r.drums) { c = at(r.drums[d], k); if (c !== '.') D[d](t, c === 'x' ? 1 : .55); }
    }
  }
  return ac.startRendering();
}
// 把响度拉到差不多，换唱片时不会忽大忽小。soft：用软削波压住尖峰（自己合成的唱片用）
function level(ch, sr, soft = false) {
  let sum = 0, peak = 0; const a = ch[0]; for (let i = 0; i < a.length; i += 7) { sum += a[i] * a[i]; peak = Math.max(peak, Math.abs(a[i])); }
  const g = Math.min(.17 / (Math.sqrt(sum / (a.length / 7)) || 1), soft ? 8 : .95 / (peak || 1), 8);
  ch.forEach(d => { for (let i = 0; i < d.length; i++) d[i] = soft ? Math.tanh(d[i] * g) : d[i] * g; });
  return { ch, sr, dur: ch[0].length / sr };
}
