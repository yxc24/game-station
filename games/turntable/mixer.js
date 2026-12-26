/* 唱片机的混音台：滤波、回声、循环、标记点、鼓垫、录音、猜歌、成就 */
let quiz = null, loops = 0;
const award = Toy.badges($('badges'), [
  { id: 'first', name: '落针', how: '放第一张唱片' }, { id: 'end', name: '听到最后', how: '一张唱片从头放到尾' }, { id: 'all', name: '翻遍唱片架', how: '八张唱片都放过' }, { id: 'scratch', name: '手感来了', how: '累计搓碟 20 秒' },
  { id: 'back', name: '倒着听', how: '倒放 10 秒' }, { id: 'loop', name: '再来一遍', how: '用循环让一段转 8 圈' }, { id: 'cue', name: '四个标记', how: '给一张唱片设满四个标记点' }, { id: 'rec', name: '第一盘带子', how: '录下自己的混音' }, { id: 'quiz', name: '一耳就懂', how: '猜歌五题全对' }, { id: 'own', name: '自带唱片', how: '放一首自己的歌' }
], S, persist);
if (!S.heard) S.heard = {}; if (!S.cues) S.cues = {};

/* ---------- 效果 ---------- */
let F = null; const FX = { low: 0, high: 0, filt: 0, echo: 0 };
function wire(ctx) {
  const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), send = ctx.createGain(), dl = ctx.createDelay(2), fb = ctx.createGain(), an = ctx.createAnalyser();
  lo.type = 'lowshelf'; lo.frequency.value = 180; hi.type = 'highshelf'; hi.frequency.value = 4200; lp.type = 'lowpass'; lp.frequency.value = 20000; hp.type = 'highpass'; hp.frequency.value = 10; lp.Q.value = hp.Q.value = 2.5; send.gain.value = 0; fb.gain.value = .52; dl.delayTime.value = .4; an.fftSize = 256;
  node.connect(lo); lo.connect(hi); hi.connect(lp); lp.connect(hp); hp.connect(Toy.out); hp.connect(send); send.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(Toy.out); hp.connect(an); F = { lo, hi, lp, hp, send, dl, an, d: new Uint8Array(an.frequencyBinCount) }; setFx();
}
function setFx() {
  if (!F) return; const t = Toy.ctx.currentTime, g = (p, v) => p.setTargetAtTime(v, t, .03); g(F.lo.gain, FX.low); g(F.hi.gain, FX.high); g(F.send.gain, FX.echo / 130); g(F.dl.delayTime, 45 / ((rec && rec.bpm) || 100));
  g(F.lp.frequency, FX.filt < 0 ? 20000 * (180 / 20000) ** (-FX.filt / 100) : 20000); g(F.hp.frequency, FX.filt > 0 ? 10 * (5000 / 10) ** (FX.filt / 100) : 10);
}
const fxTxt = { low: v => (v > 0 ? '+' : '') + v, high: v => (v > 0 ? '+' : '') + v, filt: v => v < 0 ? '闷 ' + -v : v > 0 ? '薄 ' + v : '不变', echo: v => v + '%' };
Object.keys(FX).forEach(k => { const i = $('x_' + k), o = i.nextElementSibling; const p = () => { FX[k] = +i.value; o.textContent = fxTxt[k](FX[k]); setFx(); }; i.oninput = p; i.ondblclick = () => { i.value = 0; p(); }; p(); });
$('fxReset').onclick = () => Object.keys(FX).forEach(k => { $('x_' + k).value = 0; $('x_' + k).oninput(); });

/* ---------- 手法 ---------- */
$('rev').onclick = () => { rev = !rev; $('rev').setAttribute('aria-pressed', String(rev)); };
$('brake').onclick = () => { if (!motor) return; motor = false; brake = true; paint(); say('刹车。再点「播放」接着转。'); };
$('spin').onclick = () => { if (needle) omega = -7; };
let loopLen = 0; const beatSec = () => 60 / ((rec && rec.bpm) || 120), LOOPS = [{ id: 'l0', name: '不循环', n: 0 }, { id: 'l1', name: '1 拍', n: 1 }, { id: 'l4', name: '4 拍', n: 4 }, { id: 'l8', name: '8 拍', n: 8 }, { id: 'l16', name: '16 拍', n: 16 }];
const paintLoop = Toy.seg($('loop'), LOOPS, 'l0', l => { loopLen = l.n; setLoop(); });
function setLoop() {
  loops = 0; if (!loopLen || !rec || !needle) { tell({ loop: null }); return; } const b = beatSec(), off = rec.file ? 0 : .15, a = off + Math.floor((pos * dur - off) / b) * b; tell({ loop: [Math.max(0, a) / dur, Math.min(1, (a + b * loopLen) / dur)] });
}
function clearLoop() { if (loopLen) { loopLen = 0; paintLoop('l0'); } tell({ loop: null }); }
const cueKey = () => rec && rec.id === 'own' ? 'own:' + rec.name : rec.id, cues = () => S.cues[cueKey()] || [];
function paintCues() { if (!rec) return; const c = cues(); [...$('cues').children].forEach((b, i) => { const on = c[i] != null; b.setAttribute('aria-pressed', String(on)); b.textContent = on ? fmt(c[i] * dur) : '＋ ' + 'QWER'[i]; }); $('cueClr').disabled = !c.some(x => x != null); }
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function cue(i) {
  if (quiz) return; const c = [...cues()]; if (c[i] == null) { if (!needle) { say('先把唱针放下，再设标记点。'); return; } c[i] = pos; S.cues = { ...S.cues, [cueKey()]: c }; persist(); if ([0, 1, 2, 3].every(k => c[k] != null)) award('cue'); paintCues(); Toy.noise({ f: 2400, vol: .12, dur: .02 }); return; }
  if (!needle) { armTo = null; arm = angOf(R_OUT - c[i] * (R_OUT - R_IN)); motor = true; paint(); drop(); return; } clearLoop(); tell({ pos: c[i] }); pos = c[i];
}
$('cues').innerHTML = '<button class="btn" type="button"></button>'.repeat(4); [...$('cues').children].forEach((b, i) => { b.onclick = () => cue(i); }); $('cueClr').onclick = () => { const c = { ...S.cues }; delete c[cueKey()]; S.cues = c; persist(); paintCues(); };

/* ---------- 鼓垫 ---------- */
const PADS = [
  ['大鼓', () => { Toy.tone(150, { vol: .9, dur: .3, to: 42 }); }], ['小鼓', () => { Toy.noise({ f: 1900, q: .6, vol: .6, dur: .15 }); Toy.tone(200, { type: 'triangle', vol: .3, dur: .09 }); }], ['踩镲', () => Toy.noise({ f: 8500, type: 'highpass', vol: .3, dur: .05 })], ['拍手', () => [0, .012, .027].forEach(t => Toy.noise({ t, f: 1300, q: 1.3, vol: .5, dur: .11 }))],
  ['牛铃', () => { Toy.tone(562, { type: 'square', vol: .13, dur: .26 }); Toy.tone(845, { type: 'square', vol: .11, dur: .2 }); }], ['汽笛', () => [0, .13, .26].forEach((t, i) => [311, 370, 466].forEach(f => Toy.tone(f, { t, type: 'sawtooth', vol: .085, dur: i === 2 ? .62 : .09, atk: .008 })))], ['激光', () => Toy.tone(2600, { type: 'sawtooth', vol: .16, dur: .34, to: 110 })], ['欢呼', () => { Toy.noise({ f: 1500, q: .5, vol: .4, dur: 1.5, atk: .25, to: 1100 }); for (let i = 0; i < 9; i++) Toy.tone(700 + Math.random() * 500, { t: Math.random() * .8, vol: .03, dur: .4, to: 1200 }); }]
];
$('pads').innerHTML = PADS.map((p, i) => `<button type="button">${p[0]}<small>${i + 1}</small></button>`).join('');
function pad(i) { Toy.init(); PADS[i][1](); Toy.buzz(12); const b = $('pads').children[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); }
[...$('pads').children].forEach((b, i) => { b.onpointerdown = e => { e.preventDefault(); pad(i); }; b.onclick = e => { if (!e.detail) pad(i); }; });
document.addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input[type=text]')) return; const n = +e.key; if (n >= 1 && n <= 8) pad(n - 1); const c = 'qwer'.indexOf(e.key.toLowerCase()); if (e.key.length === 1 && c >= 0) cue(c); });

/* ---------- 录音 ---------- */
let tape = null, tapeUrl = ''; $('tape').onclick = async () => {
  if (tape) { tape.stop(); return; } if (!window.MediaRecorder) { say('这个浏览器不能录音。'); return; }
  try { await audio(); const d = Toy.ctx.createMediaStreamDestination(); Toy.out.connect(d); const m = tape = new MediaRecorder(d.stream), parts = [], t0 = Date.now(); m.ondataavailable = e => parts.push(e.data);
    const tick = setInterval(() => { $('tape').textContent = '停止录音 ' + fmt((Date.now() - t0) / 1000); }, 300);
    m.onstop = () => { clearInterval(tick); Toy.out.disconnect(d); tape = null; $('tape').textContent = '重新录'; $('tape').setAttribute('aria-pressed', 'false'); const b = new Blob(parts, { type: m.mimeType }); if (tapeUrl) URL.revokeObjectURL(tapeUrl); tapeUrl = URL.createObjectURL(b); $('tapeOut').hidden = false; $('tapeA').src = tapeUrl; $('tapeDl').href = tapeUrl; $('tapeDl').download = '我的混音.' + (/mp4/.test(m.mimeType) ? 'm4a' : 'webm'); award('rec'); };
    m.start(500); $('tape').setAttribute('aria-pressed', 'true'); $('tape').textContent = '停止录音 0:00'; if (Toy.muted) say('现在是静音，录下来也没有声音。');
  } catch (e) { tape = null; say('录不了：' + (e.message || e)); }
};

/* ---------- 猜歌 ---------- */
const TWIST = [{ r: -1, t: '倒着放' }, { r: .55, t: '慢放' }, { r: 1.8, t: '快放' }, { r: -1.5, t: '倒着快放' }, { r: 1, f: -78, t: '隔着墙听' }];
$('qGo').onclick = () => { if (quiz) { quitQuiz(); return; } Toy.init(); $('fxReset').click(); clearLoop(); if (rev) $('rev').click(); quiz = { n: 0, ok: 0, score: 0, back: rec.file ? RECORDS[0] : rec, order: [...RECORDS].sort(() => Math.random() - .5).slice(0, 5), tw: [...TWIST].sort(() => Math.random() - .5) }; $('qGo').textContent = '不玩了'; round(); };
async function round() {
  const q = quiz, r = q.order[q.n], tw = q.tw[q.n]; q.open = false; $('qMsg').textContent = `第 ${q.n + 1} 题，正在准备唱片…`; $('qOpt').replaceChildren(); motor = false; lift();
  let data; try { [data] = await Promise.all([getPress(r), audio()]); } catch (e) { quitQuiz(); say('放不出声音：' + (e.message || e)); return; } if (quiz !== q) return;
  choose({ id: 'quiz', name: '？？？', file: true, data, bpm: r.bpm, wax: '#2a2b2e', label: ['#8b8b8b', '#e9e6de'], room: '#77736b' }); await new Promise(f => setTimeout(f, 420)); if (quiz !== q) return;
  q.rate = tw.r; FX.filt = tw.f || 0; setFx(); arm = angOf(R_OUT - (.3 + Math.random() * .4) * (R_OUT - R_IN)); armTo = null; motor = true; omega = tw.r; paint(); drop(); q.t = performance.now(); q.open = true; $('qMsg').textContent = `第 ${q.n + 1} 题：${tw.t}。这是哪一张？`;
  const opts = [r, ...RECORDS.filter(x => x !== r).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5);
  $('qOpt').replaceChildren(...opts.map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = o.name; b.onclick = () => answer(o, r, b); return b; }));
}
function answer(o, r) {
  const q = quiz; if (!q || !q.open) return; q.open = false; const ok = o === r, sec = (performance.now() - q.t) / 1000, add = ok ? Math.max(40, Math.round(200 - sec * 10)) : 0; q.score += add; if (ok) q.ok++; [...$('qOpt').children].forEach(b => { b.disabled = true; if (b.textContent === r.name) b.setAttribute('aria-pressed', 'true'); });
  ok ? [784, 1047].forEach((f, i) => Toy.tone(f, { t: i * .1, type: 'triangle', vol: .2, dur: .3 })) : Toy.tone(180, { type: 'square', vol: .1, dur: .3, to: 120 }); $('qMsg').textContent = ok ? `对了，是「${r.name}」。+${add}` : `是「${r.name}」。听听原速的：`; q.rate = 1; FX.filt = 0; setFx();
  setTimeout(() => { if (quiz !== q) return; if (++q.n < 5) { round(); return; } const rec2 = q.score > (S.quiz || 0); if (rec2) S.quiz = q.score; if (q.ok === 5) award('quiz'); persist(); const t = `猜对 ${q.ok} 题，${q.score} 分${rec2 ? '，新纪录' : ''}。`; quitQuiz(); $('qMsg').textContent = t; }, ok ? 1700 : 3600);
}
function quitQuiz() { const q = quiz; quiz = null; lift(); motor = false; armTo = A_REST; after = null; $('qGo').textContent = '再来一轮'; $('qOpt').replaceChildren(); $('qMsg').textContent = ''; $('fxReset').click(); choose(q.back); paint(); }
$('qBest').textContent = S.quiz ? `最高 ${S.quiz} 分。` : '';

/* ---------- 每一帧：电平灯、累计 ---------- */
let lastPos = 0, scr = S.scr || 0, backT = 0, meterT = 0; const LED = [...document.querySelectorAll('#leds rect')];
function mixFrame(ts, dt) {
  if (hold && !hold.arm && needle && Math.abs(omega) > .3) { scr += dt; if (scr > 20) award('scratch'); S.scr = scr; } if (needle && motor && omega < -.5) { backT += dt; if (backT > 10) award('back'); }
  if (loopLen && needle && pos < lastPos - .2 * loopLen * beatSec() / dur && omega > 0 && ++loops >= 8) award('loop'); lastPos = pos;
  if (ts - meterT < 45) return; meterT = ts; let a = 0, b = 0; if (F && needle) { F.an.getByteFrequencyData(F.d); for (let i = 1; i < 9; i++) a = Math.max(a, F.d[i]); for (let i = 14; i < 60; i++) b = Math.max(b, F.d[i]); }
  LED.forEach((r, i) => { const col = i >= 12, k = i % 12, v = (col ? b * 1.12 : a) / 255 * 12.5; r.setAttribute('opacity', k < v ? 1 : .16); });
  const bpm = rec && rec.bpm && !quiz ? Math.round(rec.bpm * Math.abs(omega)) : 0; $('now').textContent = quiz ? '' : `${fmt(pos * dur)} / ${fmt(dur)}` + (bpm ? `　${bpm} BPM` : '');
}
