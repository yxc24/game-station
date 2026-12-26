/* 键盘的玩法：练打字、字雨、弹琴、录放、热力图、成就。
   同一时间只有一个玩法占着键盘：mode = { key(code, k, ch), stop() } */
const award = Toy.badges($('badges'), [
  { id: 'k1', name: '热身', how: '按满 1000 下' }, { id: 'k2', name: '磨键帽', how: '按满 20000 下' }, { id: 'wpm', name: '指尖带风', how: '练打字每分钟 40 词' }, { id: 'acc', name: '一字不差', how: '练打字正确率 100%，至少 60 键' }, { id: 'py', name: '拼音通', how: '打完一轮拼音' },
  { id: 'rain', name: '滴水不漏', how: '字雨拿到 60 分' }, { id: 'song', name: '会弹了', how: '跟着提示弹完一首' }, { id: 'songs', name: '键盘独奏', how: '四首都弹完' }, { id: 'mix', name: '混搭客', how: '一把键盘装上三种轴' }, { id: 'naked', name: '脱光光', how: '拔掉 30 个键帽' }, { id: 'tape', name: '回放', how: '录一段再放出来' }
], S, persist);
let mode = null; const stage = document.querySelector('.stage'), pickOne = a => a[Math.random() * a.length | 0];
function setMode(m) { if (mode) mode.stop(); mode = m; hint(null); stage.classList.toggle('busy', !!m); if (!m) { text = ''; show(); } }
let hinted = null; function hint(code) { if (hinted) keys.get(hinted).el.classList.remove('hint'); hinted = code && keys.has(code) ? code : null; if (hinted) keys.get(hinted).el.classList.add('hint'); }
const codeOf = new Map(); keys.forEach((k, c) => { if (k.up) { codeOf.set(k.ch, c); codeOf.set(k.up, c); } });
function onKey(code, k) {
  S.heat[code] = (S.heat[code] || 0) + 1; if (heatOn) paintHeat(); if (S.cnt >= 1000) award('k1'); if (S.cnt >= 20000) award('k2');
  if (!mode) return false; const up = k.letter ? shift() !== caps : shift(); return mode.key(code, k, k.up ? (up ? k.up : k.ch) : '') !== false;
}

/* ---------- 练打字 ---------- */
const EN = ['the kettle sings before the house wakes up', 'a small boat can cross a very wide river', 'she kept every ticket from every train she took', 'old maps are full of places that never were', 'the cat has opinions about your keyboard', 'leave the window open and let the rain talk', 'good soup takes longer than you think', 'nobody waters the plant but it keeps growing', 'we walked home slowly to make the night longer', 'the last page is always lighter than the first', 'quick hands and quiet minds type best', 'every lock has a sound it makes when it gives up'];
const PY = [['今天的风很温柔', 'jin tian de feng hen wen rou'], ['把灯留着等你回家', 'ba deng liu zhe deng ni hui jia'], ['先喝口水再说', 'xian he kou shui zai shuo'], ['下雨天适合睡觉', 'xia yu tian shi he shui jiao'], ['猫坐在键盘上不走', 'mao zuo zai jian pan shang bu zou'], ['夜里的面条特别香', 'ye li de mian tiao te bie xiang'], ['慢慢来比较快', 'man man lai bi jiao kuai'], ['这句话打完就下班', 'zhe ju hua da wan jiu xia ban'], ['月亮跟着我们走', 'yue liang gen zhe wo men zou'], ['明天的事明天再想', 'ming tian de shi ming tian zai xiang']];
const CODE = ['for (let i = 0; i < 10; i++) {', 'const sum = (a, b) => a + b;', 'if (cat.isAsleep()) return;', 'git commit -m "fix it again"', 'while (!done) { tryAgain(); }', 'let tea = await kettle.boil();', 'console.log("why?", value);', 'return items.filter(x => x.ok);'];
if (!S.typing) S.typing = {}; let lang = 'en', secs = 30; Toy.seg($('lang'), [{ id: 'en', name: '英文' }, { id: 'py', name: '拼音' }, { id: 'code', name: '代码' }], S.lang || 'en', l => { lang = S.lang = l.id; bestType(); persist(); });
Toy.seg($('secs'), [{ id: '30', name: '30 秒' }, { id: '60', name: '60 秒' }], '30', s => { secs = +s.id; bestType(); });
function bestType() { const b = S.typing[lang + secs]; $('typeBest').textContent = b ? `最好：每分钟 ${b} 词。` : ''; }
$('goType').onclick = () => { if (mode && mode.id === 'type') { setMode(null); return; } Toy.init(); setMode(typing()); };
const escH = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function typing() {
  let cur, at = 0, bad = false, ok = 0, err = 0, t0 = 0, clock = 0; const miss = {}, len = secs, L = lang; let last = '';
  const next = () => { let p; do p = pickOne(L === 'en' ? EN : L === 'py' ? PY : CODE); while ((p[1] && p[0].length > 1 && L === 'py' ? p[0] : p) === last); if (L === 'py') { last = p[0]; const tok = p[1].split(' '); cur = { s: tok.join(''), tok, zi: [...p[0]] }; } else { last = p; cur = { s: p }; } at = 0; };
  const paint = () => {
    const c = cur.s[at]; let h; if (cur.tok) { let n = 0; h = '<div class="py">' + cur.tok.map((t, i) => { const a = n; n += t.length; return `<ruby class="${at >= n ? 'done' : ''}">${cur.zi[i]}<rt>${[...t].map((q, j) => `<u class="${a + j < at ? 'done' : a + j === at ? bad ? 'bad' : 'cur' : ''}">${q}</u>`).join('')}</rt></ruby>`; }).join('') + '</div>'; }
    else h = `<div class="line2"><u class="done">${escH(cur.s.slice(0, at))}</u><u class="${bad ? 'bad' : 'cur'}">${c === ' ' ? '&nbsp;' : escH(c)}</u>${escH(cur.s.slice(at + 1))}</div>`;
    $('screen').innerHTML = h; hint(c === ' ' ? 'Space' : codeOf.get(c));
  };
  const tick = () => { const l = t0 ? len - (performance.now() - t0) / 1000 : len; $('typeNow').textContent = t0 ? `还剩 ${Math.max(0, Math.ceil(l))} 秒，每分钟 ${Math.round(ok / 5 / Math.max(1, len - l) * 60)} 词` : '打第一个键开始计时。'; if (l <= 0) end(); };
  const end = () => { const wpm = Math.round(ok / 5 / len * 60), acc = ok + err ? Math.floor(ok / (ok + err) * 100) : 0, k = L + len, rec = wpm > (S.typing[k] || 0); if (rec) S.typing = { ...S.typing, [k]: wpm }; if (wpm >= 40) award('wpm'); if (!err && ok >= 60) award('acc'); if (L === 'py' && ok > 20) award('py'); persist(); const w = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] === ' ' ? '空格' : x[0]); setMode(null); bestType(); $('typeNow').textContent = `每分钟 ${wpm} 词，正确率 ${acc}%${rec && wpm ? '，新纪录' : ''}。${w.length ? '最常打错：' + w.join('、') : ''}`; };
  next(); $('goType').textContent = '停下'; clock = setInterval(tick, 200); setTimeout(() => { if (mode) paint(); }); tick();
  return { id: 'type', stop() { clearInterval(clock); $('goType').textContent = '开始'; $('typeNow').textContent = ''; }, key(code, k, ch) { if (!ch) return; if (!t0) t0 = performance.now(); if (ch === cur.s[at]) { ok++; at++; bad = false; if (at >= cur.s.length) { Toy.tone(1320, { type: 'triangle', vol: .1, dur: .25 }); next(); } } else { err++; bad = true; miss[cur.s[at]] = (miss[cur.s[at]] || 0) + 1; Toy.tone(170, { type: 'square', vol: .05, dur: .07 }); } paint(); } };
}

/* ---------- 字雨 ---------- */
const WORDS = 'tea cat rain moon key jazz fish lamp soup kite frog wind milk salt drum leaf snow wolf gold ring sand bird fire cake star ship road bell corn mint apple tiger piano river cloud lemon stone light bread ghost music ocean paper queen robot sugar train zebra bamboo candle dragon garden jacket kitten lantern monkey noodle orange pepper puzzle rocket summer turtle velvet window yellow bicycle compass diamond holiday kingdom morning octopus penguin rainbow teapot thunder umbrella volcano whisper blanket chimney'.split(' ');
const rc = $('rain'), G = rc.getContext('2d');
$('goRain').onclick = () => { if (mode && mode.id === 'rain') { setMode(null); return; } Toy.init(); setMode(rainGame()); };
function rainGame() {
  let W = 0, H = 0, drops = [], score = 0, life = 3, level = 1, spawn = 0, last = 0, raf2 = 0, target = null, over = false, combo = 0; const pops = []; rc.hidden = false; $('goRain').textContent = '停下'; $('rainMsg').textContent = '';
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = rc.clientWidth; H = rc.clientHeight; if (rc.width !== (W * d | 0) || rc.height !== (H * d | 0)) { rc.width = W * d; rc.height = H * d; } G.setTransform(d, 0, 0, d, 0, 0); };
  const add = () => { const max = 4 + level * .7, pool = WORDS.filter(w => w.length <= max && !drops.some(d => d.w[0] === w[0])); if (!pool.length) return; const w = pickOne(pool), pw = w.length * 14 + 10; drops.push({ w, n: 0, x: 8 + Math.random() * Math.max(1, W - pw - 130), y: -10, v: (H / (11 - Math.min(6.5, level * .55))) * (.85 + Math.random() * .3) }); };
  const loop = ts => {
    if (over) return; raf2 = requestAnimationFrame(loop); const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts; size(); if ((spawn -= dt) <= 0) { add(); spawn = Math.max(.75, 2.5 - level * .17); }
    G.clearRect(0, 0, W, H); G.font = '600 23px ui-monospace, Menlo, monospace'; G.textBaseline = 'middle'; const cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue('--accent'), ink = cs.getPropertyValue('--ink');
    for (const d of [...drops]) { d.y += d.v * dt; const a = d.w.slice(0, d.n), wa = G.measureText(a).width, ww = G.measureText(d.w).width; G.fillStyle = 'rgba(255,255,255,.82)'; G.beginPath(); G.roundRect(d.x - 7, d.y - 17, ww + 14, 34, 7); G.fill(); if (d === target) { G.strokeStyle = acc; G.lineWidth = 2; G.stroke(); } G.fillStyle = acc; G.fillText(a, d.x, d.y); G.fillStyle = ink; G.fillText(d.w.slice(d.n), d.x + wa, d.y);
      if (d.y > H - 8) { drops.splice(drops.indexOf(d), 1); if (target === d) target = null; life--; combo = 0; Toy.tone(130, { vol: .4, dur: .25, to: 60 }); if (life <= 0) { end(); return; } } }
    for (const p of [...pops]) { p.t += dt; if (p.t > .6) { pops.splice(pops.indexOf(p), 1); continue; } G.globalAlpha = 1 - p.t / .6; G.fillStyle = acc; G.fillText(p.s, p.x, p.y - p.t * 30); G.globalAlpha = 1; }
    G.fillStyle = ink; G.font = '700 17px system-ui'; G.textAlign = 'right'; G.fillText(`${score} 分　${'●'.repeat(life)}${'○'.repeat(3 - life)}`, W - 6, 16); G.textAlign = 'left'; hint(target ? codeOf.get(target.w[target.n]) : null);
  };
  const end = () => { over = true; const rec = score > (S.rain || 0); if (rec) S.rain = score; if (score >= 60) award('rain'); persist(); setMode(null); $('rainMsg').textContent = `${score} 分，到第 ${level} 级${rec ? '，新纪录' : ''}。`; };
  raf2 = requestAnimationFrame(loop);
  return { id: 'rain', stop() { over = true; cancelAnimationFrame(raf2); rc.hidden = true; $('goRain').textContent = '开始'; $('rainMsg').textContent = S.rain ? `最高 ${S.rain} 分。` : ''; }, key(code, k, ch) {
    if (code === 'Backspace' || code === 'Escape') { if (target) target.n = 0; target = null; return; } ch = ch.toLowerCase(); if (!/[a-z]/.test(ch)) return; if (!target) target = drops.filter(d => d.w[0] === ch).sort((a, b) => b.y - a.y)[0] || null; else if (target.w[target.n] !== ch) { combo = 0; Toy.tone(170, { type: 'square', vol: .05, dur: .07 }); return; } if (!target) return;
    if (++target.n === target.w.length) { combo++; const pts = target.w.length + Math.min(5, combo - 1); score += pts; pops.push({ s: '+' + pts, x: target.x, y: target.y, t: 0 }); drops.splice(drops.indexOf(target), 1); target = null; [880, 1175].forEach((f, i) => Toy.tone(f, { t: i * .06, type: 'triangle', vol: .12, dur: .2 })); level = 1 + score / 30 | 0; } }, get bot() { return { drops, target }; } };
}
$('rainMsg').textContent = S.rain ? `最高 ${S.rain} 分。` : '';

/* ---------- 弹琴 ----------
   下排 Z 到 / 是低八度，上排 Q 到 ] 是高八度，黑键在它们上面一排。 */
const NOTE = {}; 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period Semicolon Slash'.split(' ').forEach((c, i) => { NOTE[c] = 60 + i; }); 'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP BracketLeft Equal BracketRight'.split(' ').forEach((c, i) => { NOTE[c] = 72 + i; });
const NAMES = ['1', '♯1', '2', '♯2', '3', '4', '♯4', '5', '♯5', '6', '♯6', '7'];
const INST = [
  { id: 'piano', name: '钢琴', p: (f, v) => { Toy.tone(f, { type: 'triangle', vol: .34 * v, dur: 1.5 }); Toy.tone(f * 2, { vol: .1 * v, dur: .9 }); Toy.tone(f * 3, { vol: .05 * v, dur: .4 }); Toy.noise({ f: f * 4, vol: .05, dur: .02 }); } }, { id: 'box', name: '八音盒', p: (f, v) => { Toy.tone(f * 2, { vol: .22 * v, dur: 2 }); Toy.tone(f * 5.4, { vol: .06 * v, dur: .5 }); } },
  { id: 'mar', name: '木琴', p: (f, v) => { Toy.tone(f, { vol: .42 * v, dur: .4 }); Toy.tone(f * 3.9, { vol: .13 * v, dur: .1 }); Toy.noise({ f: 1800, vol: .1, dur: .012 }); } }, { id: 'chip', name: '游戏机', p: (f, v) => Toy.tone(f, { type: 'square', vol: .1 * v, dur: .25 }) }, { id: 'str', name: '弦乐', p: (f, v) => [-.004, .004].forEach(d => Toy.tone(f * (1 + d), { type: 'sawtooth', vol: .07 * v, dur: 1, atk: .09 })) }
];
let inst = INST[0]; Toy.seg($('inst'), INST, S.inst || 'piano', i => { inst = i; S.inst = i.id; persist(); });
// 音高（MIDI）；旋律都是公版
const TUNES = [
  { id: 'star', name: '小星星', n: '60 60 67 67 69 69 67 65 65 64 64 62 62 60 67 67 65 65 64 64 62 67 67 65 65 64 64 62 60 60 67 67 69 69 67 65 65 64 64 62 62 60' }, { id: 'joy', name: '欢乐颂', n: '64 64 65 67 67 65 64 62 60 60 62 64 64 62 62 64 64 65 67 67 65 64 62 60 60 62 64 62 60 60' },
  { id: 'jas', name: '茉莉花', n: '64 64 67 69 72 72 69 67 67 69 67 64 64 67 69 72 72 69 67 67 69 67 67 67 67 64 67 69 69 67 64 62 64 67 64 62 60 60 62 60' }, { id: 'bday', name: '生日歌', n: '60 60 62 60 65 64 60 60 62 60 67 65 60 60 72 69 65 64 62 70 70 69 65 67 65' }
].map(t => ({ ...t, n: t.n.split(' ').map(Number) }));
const keyFor = m => Object.keys(NOTE).find(c => NOTE[c] === m); let tune = null; if (!S.tunes) S.tunes = [];
$('goPiano').onclick = () => { if (mode && mode.id === 'piano') setMode(null); else { Toy.init(); setMode(piano()); } };
$('tunes').innerHTML = TUNES.map(t => `<button class="btn" type="button" data-t="${t.id}">${t.name}</button>`).join(''); $('tunes').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; Toy.init(); if (!mode || mode.id !== 'piano') setMode(piano()); mode.learn(TUNES.find(t => t.id === b.dataset.t)); };
function piano() {
  $('goPiano').textContent = '收起钢琴'; keys.forEach((k, c) => { k.el.classList.toggle('mute', !(c in NOTE)); if (c in NOTE) { k.el.classList.toggle('sharp', NAMES[NOTE[c] % 12][0] === '♯'); k.el.querySelector('b').dataset.n = NAMES[NOTE[c] % 12]; } }); $('board').classList.add('piano'); let t = null, at = 0; const line = [];
  const paint = () => { $('screen').innerHTML = t ? `<div class="line2"><u class="done">${t.n.slice(Math.max(0, at - 8), at).map(x => NAMES[x % 12]).join(' ')}</u> <u class="cur">${at < t.n.length ? NAMES[t.n[at] % 12] : ''}</u> ${t.n.slice(at + 1, at + 9).map(x => NAMES[x % 12]).join(' ')}</div>` : `<div class="line2">${line.length ? line.slice(-16).join(' ') : '<span class="ph">按 Z 到 / 和 Q 到 ] 弹琴</span>'}</div>`; hint(t && at < t.n.length ? keyFor(t.n[at]) : null); }; setTimeout(paint);
  return { id: 'piano', learn(x) { t = x; at = 0; $('tuneMsg').textContent = `「${x.name}」：跟着亮起的键弹，不赶时间。`; paint(); }, stop() { $('goPiano').textContent = '变成钢琴'; $('board').classList.remove('piano'); keys.forEach(k => { k.el.classList.remove('mute', 'sharp'); delete k.el.querySelector('b').dataset.n; }); $('tuneMsg').textContent = ''; },
    key(code) { const m = NOTE[code]; if (m == null) return; inst.p(440 * 2 ** ((m - 69) / 12), 1); line.push(NAMES[m % 12]); if (t) { if (m === t.n[at]) at++; if (at >= t.n.length) { $('tuneMsg').textContent = `「${t.name}」弹完了！`; award('song'); if (!S.tunes.includes(t.id)) S.tunes = [...S.tunes, t.id]; if (S.tunes.length === TUNES.length) award('songs'); persist(); t = null; } } paint(); } };
}

/* ---------- 录放 ---------- */
let rec = null, tapeD = [], playing = null; const tapeBtn = () => { $('recB').textContent = rec ? '停止录制' : '录一段'; $('recB').setAttribute('aria-pressed', String(!!rec)); $('playB').textContent = playing ? '停' : '放出来'; $('playB').disabled = !tapeD.length || !!rec; $('recB').disabled = !!playing; };
$('recB').onclick = () => { Toy.init(); if (rec) { tapeD = rec.ev; rec = null; $('tapeMsg').textContent = tapeD.length ? `录了 ${tapeD.filter(e => e.d).length} 下，${(tapeD[tapeD.length - 1].t / 1000).toFixed(1)} 秒。` : '什么都没录到。'; } else { rec = { t0: performance.now(), ev: [] }; $('tapeMsg').textContent = '在录了，随便打。'; } tapeBtn(); };
const tapeLog = (code, d) => { if (rec && rec.ev.length < 4000) rec.ev.push({ t: performance.now() - rec.t0, c: code, d }); };
$('playB').onclick = () => { if (playing) { stopTape(); return; } Toy.init(); const at = tapeD[0].t; playing = tapeD.map(e => setTimeout(() => e.d ? press(e.c, 'r' + e.c) : lift('r' + e.c), e.t - at)); playing.push(setTimeout(() => { stopTape(); award('tape'); }, tapeD[tapeD.length - 1].t - at + 120)); tapeBtn(); };
function stopTape() { playing.forEach(clearTimeout); playing = null; for (const s of [...held.keys()]) if (String(s)[0] === 'r') lift(s); tapeBtn(); } tapeBtn();

/* ---------- 热力图 ---------- */
let heatOn = false; function paintHeat() { const top = Math.max(1, ...Object.values(S.heat)); keys.forEach((k, c) => k.el.style.setProperty('--heat', heatOn ? ((S.heat[c] || 0) / top) ** .6 * .85 : 0)); }
$('heat').onclick = () => { heatOn = !heatOn; $('heat').setAttribute('aria-pressed', String(heatOn)); paintHeat(); const t = Object.entries(S.heat).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => `${c === 'Space' ? '空格' : (keys.get(c).up || keys.get(c).ch)} ${n}`); $('heatMsg').textContent = heatOn && t.length ? '最常按：' + t.join('，') : ''; };
// 录放在「键盘」和「弹琴」两页都要用，跟着当前页走
const tapeHome = $('tapeBox').parentNode;
const goTab = Toy.tabs($('tabs'), id => { (id === 'piano' ? $('tapeHere') : tapeHome).append($('tapeBox')); if (mode && id !== { type: 'game', rain: 'game', piano: 'piano' }[mode.id]) setMode(null); });
