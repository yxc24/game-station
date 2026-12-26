/* 保险箱的附加玩法：电子锁、弹子锁、夜班任务（有巡逻）、工具、每日一箱 */
const award = Toy.badges($('badges'), [
  { id: 'dial', name: '好耳朵', how: '打开一个转盘锁' }, { id: 'pad', name: '算得出来', how: '打开一个电子锁' }, { id: 'pin', name: '手很稳', how: '撬开一个弹子锁' }, { id: 'hard', name: '高手', how: '三种锁的高手难度都打开过' }, { id: 'lucky', name: '蒙对了', how: '电子锁三次以内猜中' },
  { id: 'ghost', name: '来去无声', how: '完成一个任务，警觉始终不到 20' }, { id: 'three', name: '三颗星', how: '一个任务拿到三颗星' }, { id: 'last', name: '博物馆之夜', how: '完成最后一个任务' }, { id: 'daily', name: '每日一箱', how: '打开今天的箱子' }, { id: 'loot', name: '藏品满架', how: '收齐 24 件战利品' }
], S, persist);
const has = id => S.tools.includes(id), SKIN = { dial: ['#4d7364', '#33544a', '#1f382f'], pad: ['#6b7280', '#434955', '#262a33'], pin: ['#8a4a45', '#642f2d', '#3b1917'] };
function dress() { const c = SKIN[kind]; [...$('steel').children].forEach((s, i) => s.setAttribute('stop-color', c[i])); ['dial', 'pad', 'pin'].forEach(k => { $('f_' + k).style.display = k === kind ? '' : 'none'; }); $('howto').textContent = { dial: '按提示的方向慢慢转。经过正确的数字时，会有一声更沉的「咔」，听诊器也会跳一下。停在那里，再往反方向转，这一位就锁住了。最后一位找到后，直接拉把手。拖转盘、滚滚轮，或按 ← → 都可以。', pad: '猜四位密码。每次输完按 ✓：绿灯表示数字和位置都对，黄灯表示数字对、位置不对。灯的顺序和数字的顺序无关。', pin: '按住一根弹子把它顶上去，缺口对准黄线时松手。每次只有一根是「咬住」的，顶它的时候声音更沉、动得更慢；别的松手就掉。电脑上按住 1 到 6 也行。' }[kind]; }
function alt() { dress(); if (kind === 'pad') padFresh(); else pinFresh(); }

/* ---------- 电子锁 ---------- */
let P = null; const PAD = { easy: { pool: 6, tries: 9 }, mid: { pool: 10, tries: 8 }, hard: { pool: 10, tries: 8, rep: true } }, KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
$('f_pad').innerHTML = `<rect x="98" y="92" width="404" height="330" rx="16" fill="#14171c" stroke="#8b93a3" stroke-width="3"/><rect x="118" y="110" width="196" height="56" rx="8" fill="#0b1a14"/><g id="padTxt"></g>` + KEYS.map((k, i) => { const x = 118 + i % 3 * 67, y = 180 + (i / 3 | 0) * 57; return `<g class="pk" data-k="${k}"><rect x="${x}" y="${y}" width="62" height="50" rx="8" fill="${k === '✓' ? '#2f7a4b' : k === '⌫' ? '#6b3a34' : '#3a404c'}" stroke="#7d8596" stroke-width="1.500"/><text x="${x + 31}" y="${y + 34}" text-anchor="middle" font-size="26" font-weight="600" fill="#f1f3f7" font-family="system-ui">${k}</text><rect class="dust" x="${x + 14}" y="${y + 8}" width="34" height="34" rx="17" fill="#ffe9b0" opacity="0"/></g>`; }).join('') + '<g id="padLog"></g>';
function padFresh() { const c = PAD[L.id], code = []; while (code.length < 4) { const d = rand() * c.pool | 0, v = c.pool === 6 ? d + 1 : d; if (c.rep || !code.includes(v)) code.push(v); } P = { code, cur: '', log: [], ok: false, c, dust: false }; padDraw(); say(c.pool === 6 ? '四个不同的数字，只用到 1 到 6。' : c.rep ? '0 到 9，数字可能重复。' : '四个不同的数字，0 到 9。'); }
function padScore(g) { let a = 0, b = 0; const x = [], y = []; for (let i = 0; i < 4; i++) if (+g[i] === P.code[i]) a++; else { x.push(+g[i]); y.push(P.code[i]); } x.forEach(d => { const i = y.indexOf(d); if (i >= 0) { b++; y.splice(i, 1); } }); return [a, b]; }
function padKey(k) {
  if (open || busy || !P || P.ok) return; Toy.init(); if (!start) start = performance.now(); Toy.tone(k === '✓' ? 1180 : 880 + (+k || 0) * 22, { type: 'square', vol: .07, dur: .06 }); Toy.noise({ f: 2200, vol: .12, dur: .012 }); noiseMade(7); spike(.12);
  if (k === '⌫') P.cur = P.cur.slice(0, -1); else if (k !== '✓') { if (P.cur.length < 4) P.cur += k; } else {
    if (P.cur.length < 4) { say('要输满四位。'); return; } const [a, b] = padScore(P.cur); P.log.push([P.cur, a, b]);
    if (a === 4) { P.ok = true; if (P.log.length <= 3) award('lucky'); [880, 1175, 1568].forEach((f, i) => Toy.tone(f, { t: .08 + i * .08, type: 'square', vol: .07, dur: .12 })); say('密码对了，拉把手。'); spike(1); }
    else { Toy.tone(220, { t: .08, type: 'square', vol: .08, dur: .18 }); const left = P.c.tries - P.log.length; if (left <= 0) { const was = P.code.join(''); noiseMade(35, true); padFresh(); say(`锁死了，刚才是 ${was}。密码换了新的，重新来。`); return; } say(`${a} 个全对，${b} 个位置不对。还能试 ${left} 次。`); P.cur = ''; }
  } padDraw();
}
function padDraw() {
  $('padTxt').innerHTML = [0, 1, 2, 3].map(i => `<text x="${146 + i * 47}" y="150" text-anchor="middle" font-size="36" font-family="ui-monospace,Menlo,monospace" fill="${P.ok ? '#7ff0b4' : '#ffcf6b'}">${P.cur[i] || '–'}</text>`).join('');
  $('padLog').innerHTML = `<text x="336" y="126" font-size="17" fill="#aab2c2" font-family="system-ui">试过 ${P.log.length} / ${P.c.tries}</text>` + P.log.map(([g, a, b], i) => `<text x="336" y="${158 + i * 31}" font-size="22" fill="#f1f3f7" font-family="ui-monospace,Menlo,monospace" letter-spacing="3">${g}</text>` + [0, 1, 2, 3].map(k => `<circle cx="${420 + k * 19}" cy="${150 + i * 31}" r="6.500" fill="${k < a ? '#4fd07f' : k < a + b ? '#f3c241' : 'none'}" stroke="#6b7280" stroke-width="1.500"/>`).join('')).join('');
  document.querySelectorAll('.pk').forEach(g => g.querySelector('.dust').setAttribute('opacity', P.dust && P.code.includes(+g.dataset.k) && /\d/.test(g.dataset.k) ? .38 : 0)); lamps();
}
$('f_pad').addEventListener('pointerdown', e => { const g = e.target.closest('.pk'); if (!g || e.button) return; e.preventDefault(); g.classList.remove('hit'); void g.getBoundingClientRect(); g.classList.add('hit'); padKey(g.dataset.k); });

/* ---------- 弹子锁 ---------- */
let N = null, pinHold = null, pinRaf = 0, pinT = 0; const PIN = { easy: { n: 4, v: .62, tol: .075 }, mid: { n: 5, v: .8, tol: .055 }, hard: { n: 6, v: 1, tol: .042, drop: true } }, LINE = 262, TRAVEL = 96;
$('f_pin').innerHTML = `<rect x="86" y="96" width="428" height="320" rx="14" fill="#c79a48" stroke="#f3d68a" stroke-width="3"/><rect x="104" y="262" width="392" height="136" rx="10" fill="#8a6320"/><g id="pins"></g><path d="M96 ${LINE}H504" stroke="#ffe27a" stroke-width="3" stroke-dasharray="10 6"/><text x="110" y="122" font-size="16" fill="#4d3308" font-family="system-ui" id="pinTip"></text>`;
function pinFresh() { const c = PIN[L.id], order = [...Array(c.n).keys()].sort(() => rand() - .5); N = { c, order, at: 0, p: order.map(() => ({ h: 0, s: .34 + rand() * .46, set: false })) }; pinDraw(); lamps(); say('从左到右按住试一试，找出咬住的那根。'); }
const binding = () => N.order[N.at], pinTol = () => N.c.tol * (has('pick') ? 1.5 : 1);
function pinDraw() {
  const n = N.c.n, w = 380 / n; $('pinTip').textContent = `固定了 ${N.at} / ${n}`;
  $('pins').innerHTML = N.p.map((p, i) => { const x = 110 + w * i + w / 2, up = p.h * TRAVEL, top = LINE + p.s * TRAVEL - up, near = Math.abs(p.h - p.s) < pinTol(), drv = p.set ? LINE - 50 : top - 48; return `<g class="pin" data-i="${i}"><rect x="${x - w / 2 + 2}" y="128" width="${w - 4}" height="270" fill="transparent"/><rect x="${x - 17}" y="132" width="34" height="230" rx="5" fill="#3d2a0b"/><path d="M${x} 134${Array.from({ length: 8 }, (_, k) => `L${x + (k % 2 ? 11 : -11)} ${134 + (drv - 134) * (k + .5) / 8}`).join('')}L${x} ${drv}" fill="none" stroke="#d8d5cc" stroke-width="2.500"/><rect x="${x - 14}" y="${drv}" width="28" height="46" rx="4" fill="${p.set ? '#7ff0b4' : '#d5d9e0'}"/><rect x="${x - 14}" y="${p.set ? LINE + 3 : top}" width="28" height="${Math.max(24, 118 - p.s * TRAVEL)}" rx="6" fill="${near && !p.set ? '#ffe27a' : '#e58b4a'}"/><text x="${x}" y="390" text-anchor="middle" font-size="17" font-weight="700" fill="#ffe9b0" font-family="system-ui">${i + 1}</text></g>`; }).join('');
}
function pinDown(i, src) { if (open || busy || !N || pinHold || i >= N.c.n || N.p[i].set || N.at >= N.c.n) return; Toy.init(); if (!start) start = performance.now(); pinHold = { i, src, was: false }; Toy.noise({ f: 2600, vol: .16, dur: .015 }); if (!pinRaf) { pinT = 0; pinRaf = requestAnimationFrame(pinLoop); } }
function pinUp(src) {
  if (!pinHold || pinHold.src !== src) return; const i = pinHold.i, p = N.p[i]; pinHold = null;
  if (Math.abs(p.h - p.s) >= pinTol()) return; if (i !== binding()) { say(`${i + 1} 号没有咬住，松手就掉了。换一根。`); return; }
  p.set = true; p.h = p.s; N.at++; Toy.tone(210, { vol: .5, dur: .1, to: 120 }); Toy.noise({ f: 1500, vol: .4, dur: .03 }); Toy.buzz(25); spike(.9); lamps(); say(N.at >= N.c.n ? '全部固定，拉把手。' : `${i + 1} 号固定了。还有 ${N.c.n - N.at} 根。`);
}
function pinLoop(ts) {
  pinRaf = 0; if (kind !== 'pin' || !N) return; const dt = pinT ? Math.min(.04, (ts - pinT) / 1000) : .016; pinT = ts; let live = false;
  N.p.forEach((p, i) => {
    if (p.set) return; if (pinHold && pinHold.i === i) {
      live = true; const bind = i === binding(), old = p.h; p.h = Math.min(1, p.h + N.c.v * (bind ? .62 : 1) * dt); if ((old * 14 | 0) !== (p.h * 14 | 0)) { bind ? Toy.tone(150, { vol: .3, dur: .05, to: 110 }) : Toy.noise({ f: 3000, vol: .09, dur: .01 }); noiseMade(3); spike(bind ? .3 : .1); }
      const near = Math.abs(p.h - p.s) < pinTol(); if (near && !pinHold.was) { pinHold.was = true; Toy.noise({ f: 1900, q: 2, vol: bind ? .4 : .14, dur: .025 }); if (bind) spike(.7); }
      if (p.h >= 1) { pinHold = null; Toy.tone(120, { vol: .3, dur: .1 }); noiseMade(8); if (N.c.drop && N.at) { const q = N.order[--N.at]; N.p[q].set = false; lamps(); say(`顶过头了，${q + 1} 号也震掉了。`); } else say('顶过头了。看到缺口对准黄线就松手。'); }
    } else if (p.h > 0) { live = true; p.h = Math.max(0, p.h - 3.4 * dt); }
  }); pinDraw(); if (live) pinRaf = requestAnimationFrame(pinLoop);
}
$('f_pin').addEventListener('pointerdown', e => { const g = e.target.closest('.pin'); if (!g || e.button) return; e.preventDefault(); pinDown(+g.dataset.i, 'p' + e.pointerId); }); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => pinUp('p' + e.pointerId))); addEventListener('blur', () => { if (pinHold) pinUp(pinHold.src); });
document.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; if (kind === 'pad') { const k = e.key === 'Backspace' ? '⌫' : e.key === 'Enter' && !e.target.closest('button,a') && !P.ok ? '✓' : /^\d$/.test(e.key) ? e.key : ''; if (k) { e.preventDefault(); padKey(k); } } else if (kind === 'pin' && /^[1-6]$/.test(e.key)) pinDown(+e.key - 1, 'k' + e.key); });
document.addEventListener('keyup', e => pinUp('k' + e.key));

/* ---------- 工具 ---------- */
const TOOLS = [
  { id: 'amp', name: '好听诊器', cost: 400, note: '转盘锁的真声更响，波形更高。' }, { id: 'oil', name: '石墨粉', cost: 500, note: '开锁的动静小四成。' }, { id: 'pick', name: '细撬针', cost: 600, note: '弹子锁的缺口宽一半。' }, { id: 'tip', name: '内应的电话', cost: 450, note: '保安走近时，早一秒多提醒你。' },
  { id: 'dust', name: '指纹粉', cost: 90, use: 1, note: '电子锁上显出按过的数字。' }, { id: 'drill', name: '小电钻', cost: 220, use: 1, note: '直接打通当前这一位，很吵。' }
];
function shop() { $('cash').textContent = S.cash; $('shop').innerHTML = TOOLS.map(t => { const own = !t.use && has(t.id), n = S.kit[t.id] || 0; return `<div class="good"><span>${t.name}${t.use && n ? `　有 ${n}` : ''}<small>${t.note}</small></span><button class="btn" type="button" data-buy="${t.id}" ${own || S.cash < t.cost ? 'disabled' : ''}>${own ? '有了' : '$' + t.cost}</button></div>`; }).join(''); kitBtns(); }
$('shop').onclick = e => { const b = e.target.closest('[data-buy]'); if (!b) return; const t = TOOLS.find(x => x.id === b.dataset.buy); if (S.cash < t.cost) return; Toy.init(); S.cash -= t.cost; if (t.use) S.kit = { ...S.kit, [t.id]: (S.kit[t.id] || 0) + 1 }; else S.tools = [...S.tools, t.id]; Toy.tone(1200, { type: 'triangle', vol: .15, dur: .2, to: 1800 }); persist(); shop(); };
function kitBtns() { const d = S.kit.dust || 0, r = S.kit.drill || 0; $('useDust').hidden = kind !== 'pad' || !d; $('useDust').textContent = `撒指纹粉（${d}）`; $('useDrill').hidden = !r; $('useDrill').textContent = `用电钻（${r}）`; }
$('useDust').onclick = () => { if (busy || open || kind !== 'pad' || P.dust || !S.kit.dust) return; S.kit = { ...S.kit, dust: S.kit.dust - 1 }; P.dust = true; Toy.init(); Toy.noise({ f: 3000, vol: .2, dur: .4, atk: .1 }); padDraw(); say('亮起来的就是用到的数字。'); persist(); shop(); };
$('useDrill').onclick = () => {
  if (busy || open || !S.kit.drill) return; if (kind === 'dial' ? stage >= L.n - 1 : kind === 'pad' ? P.ok : N.at >= N.c.n) { say('这一步用不上电钻了。'); return; } S.kit = { ...S.kit, drill: S.kit.drill - 1 }; Toy.init(); if (!start) start = performance.now(); Toy.tone(160, { type: 'sawtooth', vol: .22, dur: .8, to: 230 }); Toy.noise({ f: 2600, vol: .35, dur: .8 }); spike(1); noiseMade(30, true);
  if (kind === 'dial') { stage++; found = false; say(`钻通了：${code[stage - 1]}。接着找第 ${stage + 1} 位，${dirName(need())}转。`); lamps(); } else if (kind === 'pad') { const g = [0, 1, 2, 3].find(i => !(P.known || []).includes(i)); P.known = [...(P.known || []), g]; say(`看到线路了：第 ${g + 1} 位是 ${P.code[g]}。`); } else { const q = N.p[binding()]; q.set = true; q.h = q.s; N.at++; pinDraw(); lamps(); say(N.at >= N.c.n ? '全部固定，拉把手。' : '钻掉一根。'); } persist(); shop();
};

/* ---------- 夜班任务 ---------- */
const JOBS = [
  { name: '街角当铺', locks: ['dial:easy'], sec: 120, pay: 150, calm: [11, 16] }, { name: '牙医诊所', locks: ['pad:easy'], sec: 120, pay: 200, calm: [11, 16] }, { name: '老公寓 702', locks: ['pin:easy'], sec: 100, pay: 220, calm: [9, 14] }, { name: '珠宝店后门', locks: ['pin:mid', 'dial:easy'], sec: 190, pay: 420, calm: [9, 14] },
  { name: '海边画廊', locks: ['pad:mid', 'dial:mid'], sec: 270, pay: 700, calm: [8, 13] }, { name: '赌场金库', locks: ['pin:mid', 'pad:mid', 'dial:mid'], sec: 360, pay: 1100, calm: [8, 12] }, { name: '城市银行', locks: ['dial:hard', 'pad:hard'], sec: 400, pay: 1600, calm: [7, 11] }, { name: '博物馆之夜', locks: ['pin:hard', 'pad:hard', 'dial:hard'], sec: 540, pay: 2600, calm: [6, 10] }
];
let J = null, jobT = 0; const kinds = { dial: '转盘', pad: '电子', pin: '弹子' }, stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), mmss = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function jobs() { const done = i => S.jobs[i]; $('jobs').innerHTML = JOBS.map((j, i) => { const lock = i > 0 && !done(i - 1); return `<div class="good"><span>${j.name}　${done(i) ? stars(done(i)) : ''}<small>${lock ? '先完成上一个' : j.locks.map(l => kinds[l.split(':')[0]]).join('、') + `锁，${mmss(j.sec)}，$${j.pay}`}</small></span><button class="btn" type="button" data-job="${i}" ${lock || J ? 'disabled' : ''}>${done(i) ? '再去' : '出发'}</button></div>`; }).join(''); $('quit').hidden = !J; }
$('jobs').onclick = e => { const b = e.target.closest('[data-job]'); if (!b || busy || J) return; Toy.init(); const j = JOBS[+b.dataset.job], now = performance.now(); J = { i: +b.dataset.job, j, step: 0, alert: 0, peak: 0, end: now + j.sec * 1000, phase: 'calm', until: now + (j.calm[0] + 2) * 1000 }; daily = false; jobLock(); clearInterval(jobT); jobT = setInterval(guard, 100); jobs(); $('hud').hidden = false; };
function jobLock() { const [k, l] = J.j.locks[J.step].split(':'); setKind(k, LEVELS.find(x => x.id === l)); }
function guard() {
  if (!J) return; const now = performance.now(); if (now > J.until && !J.won) {
    if (J.phase === 'calm') { J.phase = 'near'; J.until = now + (has('tip') ? 3400 : 2100); for (let i = 0; i < (has('tip') ? 6 : 4); i++) Toy.tone(95, { t: i * .5, vol: .16 + i * .05, dur: .07, to: 60 }); } else if (J.phase === 'near') { J.phase = 'here'; J.until = now + 3000 + Math.random() * 1700; } else { J.phase = 'calm'; J.until = now + (J.j.calm[0] + Math.random() * (J.j.calm[1] - J.j.calm[0])) * 1000; }
  }
  if (J.phase === 'calm') J.alert = Math.max(0, J.alert - .35); document.querySelector('.stage').dataset.guard = J.phase; const left = (J.end - now) / 1000;
  $('gTxt').textContent = J.won ? '开了！' : { calm: J.j.name + '，没人', near: '有脚步声…', here: '保安在门口，别出声！' }[J.phase]; $('gTime').textContent = mmss(Math.max(0, left)); $('gBar').style.width = J.alert + '%';
  if (!J.won && left <= 0) fail('时间到，天亮了。');
}
// 只有保安在门口时出声才会被注意到；loud：很吵，什么时候都会
function noiseMade(n, loud) { if (!J || J.won || open) return; if (J.phase !== 'here' && !loud) return; J.alert = Math.min(100, J.alert + n * (has('oil') ? .6 : 1) * (J.phase === 'here' ? 1 : .6)); J.peak = Math.max(J.peak, J.alert); if (J.alert >= 100) fail('被发现了，快跑！'); }
function fail(t) { [0, .22, .44].forEach(x => Toy.tone(900, { t: x, type: 'square', vol: .1, dur: .18, to: 600 })); Toy.buzz(200); endJob(); say(t + '这趟白跑了。'); Toy.toast(t); }
function endJob() { clearInterval(jobT); J = null; document.querySelector('.stage').dataset.guard = ''; $('hud').hidden = true; if (pinHold) pinHold = null; jobs(); setKind(S.kind, LEVELS.find(l => l.id === S.lvl)); }
$('quit').onclick = () => { if (busy || !J) return; endJob(); say('撤了。'); };
// 每开一个锁走一次；返回 true 表示这次不发战利品（后面还有锁）
function opened(sec) {
  award(kind); if (L.id === 'hard') { S.hards = [...new Set([...S.hards, kind])]; if (S.hards.length === 3) award('hard'); }
  if (J) { if (J.step < J.j.locks.length - 1) return true; J.won = true; const left = (J.end - performance.now()) / 1000 / J.j.sec, st = 1 + (J.peak < 50) + (left > .35); S.jobs = { ...S.jobs, [J.i]: Math.max(st, S.jobs[J.i] || 0) }; S.cash += J.j.pay; if (J.peak < 20) award('ghost'); if (st === 3) award('three'); if (J.i === JOBS.length - 1) award('last'); J.st = st; shop(); return false; }
  if (daily) { const d = today(), first = S.daily.day !== d; if (first || sec < S.daily.sec) S.daily = { day: d, sec: +sec.toFixed(1) }; if (first) { S.cash += 300; award('daily'); } dailyTxt(); } else S.cash += { easy: 20, mid: 60, hard: 150 }[L.id]; shop(); return false;
}
function afterOpen() { if (!J) return; if (J.won) { const { j, st } = J; setTimeout(() => { if (!J) return; endJobSoft(); say(`${j.name}完成，${stars(st)}，$${j.pay} 到手。`); }, 1500); } else { J.step++; setTimeout(() => { if (!J) return; $('safe').classList.remove('open'); busy = true; setTimeout(() => { busy = false; if (J) jobLock(); }, 1000); }, 900); } }
function endJobSoft() { clearInterval(jobT); J = null; document.querySelector('.stage').dataset.guard = ''; $('hud').hidden = true; jobs(); }

/* ---------- 每日一箱 ---------- */
let daily = false; const today = () => new Date().toLocaleDateString('sv'); function dailyTxt() { const d = S.daily.day === today(); $('daily').textContent = d ? `今天 ${S.daily.sec} 秒，再试一次` : '开今天的箱子（$300）'; }
$('daily').onclick = () => { if (busy || J) return; Toy.init(); daily = true; let h = [...today()].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0; seedFn = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; num = pos = 0; draw(); setKind(['dial', 'pad', 'pin'][rand() * 3 | 0], LEVELS[1], true); say('今天的箱子，所有人都是同一个密码。' + $('msg').textContent); };
dailyTxt(); shop(); jobs();
