'use strict';
const $ = id => document.getElementById(id), KEY = 'gs-lighter', TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const S = Toy.load(KEY, { design: 'classic', color: 'gold', flame: 'natural', shape: 'natural', size: 60, engrave: '', fuel: 100, flint: 100, endless: false, wind: 'none', item: 'candle', text: {}, lit: 0, streak: 0, bestStreak: 0, used: {}, show: 0, hunt: 0, lanterns: 0, badges: [] });
let saveT = 0; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => Toy.save(KEY, S), 300); };
addEventListener('pagehide', () => Toy.save(KEY, S));

let P = [], raf = 0, last = 0, grip = null, swipe = 0, H = null;

/* ---------- 外观 ---------- */
const COLORS = [   // 暗边、高光、本色、中间、暗
  ['gold', '金', '#6d4510', '#fff0b8', '#e3b04b', '#b87d24'], ['silver', '银', '#55585f', '#ffffff', '#c9ccd2', '#8f949d'], ['obsidian', '黑曜石', '#050506', '#8b8f9a', '#33353b', '#17181b'], ['matte', '哑光黑', '#1b1b1c', '#4a4a4c', '#343436', '#29292a'],
  ['cobalt', '钴蓝', '#0c1f5c', '#a8c8ff', '#2f66d8', '#1a409c'], ['crimson', '深红', '#4c0808', '#ffb0a0', '#c22b26', '#841512'], ['emerald', '祖母绿', '#053c2a', '#a8f0cc', '#1f9668', '#0f6345'], ['rose', '玫瑰金', '#8a4a43', '#ffeae2', '#eab0a2', '#c57f72'], ['copper', '旧铜', '#3c1f10', '#f2b98c', '#a7633a', '#5f7a66'],
  ['iridescent', '变色龙', '#5b2a9d', '#ffe28a', '#e2559b', '#3aa7c9']
].map(([id, name, d, h, b, m]) => ({ id, name, color: b, c: [d, h, b, m, d, b] }));
const big = (ch, y = 480, s = 120) => `<text x="300" y="${y}" text-anchor="middle" font-size="${s}" font-family="Georgia,'Songti SC','Noto Serif SC',serif" font-weight="700" fill="#000" fill-opacity=".5">${ch}</text><text x="301.500" y="${y + 2}" text-anchor="middle" font-size="${s}" font-family="Georgia,'Songti SC','Noto Serif SC',serif" font-weight="700" fill="none" stroke="#fff" stroke-opacity=".28">${ch}</text>`;
const fill = (p, o) => `<rect x="200" y="200" width="200" height="400" fill="url(#${p})" opacity="${o}"/>`;
const fire = o => { let d = 'M200 600'; for (let i = 0; i < 6; i++) { const x = 200 + i * 34, h = [150, 205, 170, 220, 160, 195][i]; d += `C${x + 2} ${600 - h * .5} ${x + 20} ${600 - h * .55} ${x + 14} ${600 - h}C${x + 34} ${600 - h * .6} ${x + 40} ${600 - h * .45} ${x + 34} ${600 - h * .3}`; } return `<path d="${d}V600z" fill="#000" opacity="${o}"/>`; };
const DESIGNS = [
  { id: 'classic', name: '素面', body: '', lid: '' }, { id: 'venetian', name: '竖纹', body: fill('pVen', .22), lid: fill('pVen', .22) }, { id: 'ace', name: '黑桃', body: big('♠', 500, 150), lid: '' },
  { id: 'dragon', name: '龍', body: big('龍', 508, 132), lid: '' }, { id: 'fa', name: '發', body: `<rect x="238" y="366" width="124" height="160" rx="10" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="5"/>` + big('發', 484, 104), lid: '' }, { id: 'carbon', name: '碳纤', body: fill('pCarbon', .3), lid: fill('pCarbon', .3) },
  { id: 'geo', name: '菱格', body: fill('pGeo', .28), lid: fill('pGeo', .28) }, { id: 'fire', name: '烈焰', body: fire(.42), lid: '' }, { id: 'star', name: '星空', body: fill('pStar', .4), lid: fill('pStar', .4) }
];
// 外焰、中焰、焰心、根部
const FLAMES = [
  { id: 'natural', name: '橙', color: '#ff9327', p: ['#ff6a12', '#ffb43a', '#fff3c4', '#3c78ff'] }, { id: 'bunsen', name: '蓝', color: '#2f7dff', p: ['#1c4dff', '#4aa2ff', '#dff2ff', '#1330d8'] }, { id: 'chemical', name: '绿', color: '#39c94f', p: ['#13a63b', '#7cf06a', '#f4ffd0', '#0b7fb0'] },
  { id: 'void', name: '紫', color: '#a04cf5', p: ['#7a22e8', '#d271ff', '#ffe9ff', '#3524c8'] }, { id: 'plasma', name: '粉', color: '#ff4f9a', p: ['#f02a7c', '#ff8dbb', '#fff0f5', '#8428d8'] }, { id: 'ice', name: '白', color: '#e4f6ff', p: ['#8fd4ec', '#d8f5ff', '#ffffff', '#57a4e0'] },
  { id: 'rainbow', name: '彩虹', color: 'conic-gradient(#f55,#fd5,#5d7,#5bf,#b6f,#f55)', rainbow: true, p: ['#f55', '#fd5', '#fff', '#5bf'] }
];
const SHAPES = [{ id: 'natural', name: '自然', w: 1, h: 1, sp: 1 }, { id: 'torch', name: '喷射', w: .55, h: 1.45, sp: 2.4 }, { id: 'wild', name: '狂野', w: 1.25, h: .95, sp: 1.6, tongues: 3 }];
let col, pal, shape;
const colors = ts => pal.rainbow ? [0, 40, 80, 200].map((d, i) => `hsl(${(ts * 90 + d) % 360} 95% ${i === 2 ? 90 : 60}%)`) : pal.p;
$('teeth').innerHTML = Array.from({ length: 18 }, (_, i) => `<path d="M362 251v7" transform="rotate(${i * 20} 362 272)"/>`).join('');
$('holes').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${248 + i % 4 * 24}" cy="${278 + (i / 4 | 0) * 26}" r="7"/>`).join('');
Toy.muteButton($('mute')); const goTab = Toy.tabs($('tabs'));
Toy.seg($('design'), DESIGNS, S.design, d => { S.design = d.id; $('bodyArt').innerHTML = d.body; $('lidArt').innerHTML = d.lid; persist(); });
Toy.seg($('color'), COLORS, S.color, c => { col = c; S.color = c.id; [...$('metal').children].forEach((s, i) => s.setAttribute('stop-color', c.c[i])); $('mark').setAttribute('fill', /obsidian|matte/.test(c.id) ? '#e9dcc4' : '#000'); persist(); });
Toy.seg($('flame'), FLAMES, S.flame, f => { pal = f; S.flame = f.id; persist(); });
Toy.seg($('shape'), SHAPES, S.shape, s => { shape = s; S.shape = s.id; persist(); });
const engrave = () => { $('mark').textContent = S.engrave; $('mark').setAttribute('font-size', S.engrave.length > 7 ? 18 : 25); }; $('engrave').value = S.engrave; $('engrave').oninput = () => { S.engrave = $('engrave').value; engrave(); persist(); if (S.engrave) award('engrave'); }; engrave();

/* ---------- 成就 ---------- */
const award = Toy.badges($('badges'), [
  { id: 'first', name: '第一把火', how: '点着打火机' }, { id: 'streak', name: '百发百中', how: '连续 10 次一打就着' }, { id: 'wind', name: '风中不灭', how: '大风里连烧 20 秒' }, { id: 'toss', name: '稳稳接住', how: '抛接一次，火没有灭' },
  { id: 'golden', name: '金黄酥脆', how: '烤出刚刚好的棉花糖' }, { id: 'chef', name: '两面都熟', how: '烤肉两面都刚好' }, { id: 'defuse', name: '拆弹专家', how: '在爆炸前吹灭引线' }, { id: 'letgo', name: '放下了', how: '烧掉一张写着字的纸条' },
  { id: 'lantern', name: '漫天灯火', how: '放飞 9 盏孔明灯' }, { id: 'show', name: '手比眼快', how: '花式 30 秒拿到 400 分' }, { id: 'hunt', name: '摸黑高手', how: '40 秒内点亮 8 根蜡烛' }, { id: 'all', name: '什么都点过', how: '9 样东西全部点一遍' }, { id: 'engrave', name: '我的打火机', how: '刻上自己的字' }
], S, persist);
const stats = () => { $('sLit').textContent = S.lit; $('sStreak').textContent = S.bestStreak; $('sItems').textContent = Object.keys(S.used).length + ' / 9'; $('showBest').textContent = S.show; $('huntBest').textContent = S.hunt ? ` 最快 ${S.hunt} 秒。` : ''; };

/* ---------- 打火机 ---------- */
const WICK = [284, 246]; let open = false, lit = false, litAt = 0, shield = false, wheelRot = 0, lean = 0, push = 0, toss = null, mode = '', shown = 0, tNow = performance.now();
const burnBed = Toy.bed({ f: 320 }), windBed = Toy.bed({ f: 500, q: 1.2, type: 'bandpass' }), fuseBed = Toy.bed({ f: 4200, type: 'highpass' });
let capT = 0; function say(t, ms = 3200) { $('cap').textContent = t; clearTimeout(capT); if (ms) capT = setTimeout(() => { $('cap').textContent = ''; }, ms); }
const snd = {
  open() { Toy.noise({ f: 3200, vol: .35, dur: .02 }); Toy.tone(2480, { vol: .16, dur: 1.1, to: 2440 }); Toy.tone(3710, { vol: .07, dur: .6 }); Toy.tone(320, { type: 'triangle', vol: .25, dur: .06, to: 140 }); },
  close() { Toy.noise({ f: 1700, vol: .45, dur: .03 }); Toy.tone(1820, { vol: .13, dur: .6, to: 1790 }); Toy.tone(240, { type: 'triangle', vol: .4, dur: .08, to: 90 }); },
  strike(ok) { Toy.noise({ f: 2600, q: .6, vol: .5, dur: .09, to: 5200 }); Toy.noise({ t: .03, f: 6000, vol: .2, dur: .05 }); if (ok) Toy.noise({ t: .07, f: 420, q: .5, vol: .5, dur: .28, atk: .04, to: 180 }); },
  blow() { Toy.noise({ f: 500, q: .5, vol: .5, dur: .4, atk: .08, to: 180 }); }, bang() { Toy.tone(110, { vol: 1, dur: .8, to: 24 }); Toy.noise({ f: 300, q: .3, vol: 1, dur: .9, type: 'lowpass' }); },
  boom() { Toy.tone(90, { vol: .6, dur: .4, to: 35 }); Toy.noise({ f: 900, q: .3, vol: .4, dur: .5 }); for (let i = 0; i < 14; i++) Toy.noise({ t: .25 + Math.random() * .8, f: rnd(3000, 7000), vol: .1, dur: .02 }); }, hiss() { Toy.noise({ f: 5000, vol: .14, dur: 1.1, atk: .1, type: 'highpass' }); }
};
function buttons() { $('bLid').textContent = open ? '合上' : '开盖'; $('bStrike').disabled = !open; $('bBlow').disabled = false; $('bToss').textContent = toss ? '接！' : '抛起来'; $('bToss').classList.toggle('main', !!toss); }
function gauges() { $('fuel').style.width = S.fuel + '%'; $('flint').style.width = S.flint + '%'; }
function lid(v = !open) { if (toss || mode === 'hunt') return; Toy.init(); open = v; $('toy').classList.toggle('opened', open); open ? snd.open() : snd.close(); Toy.buzz(12); if (!open && lit) douse(); act(open ? 'O' : 'C'); buttons(); }
function douse() { if (!lit) return; lit = false; for (let i = 0; i < 7; i++) puff(...wick(), .5); wake(); }
function strike() {
  if (toss || mode === 'hunt') return; Toy.init(); if (!open) { say('先把盖子打开。'); return; }
  wheelRot += 70; $('wheel').style.transform = `rotate(${wheelRot}deg)`; Toy.buzz(15); wake();
  const dry = S.fuel <= 0, worn = S.flint <= 0; for (let i = 0; i < (worn ? 0 : 16); i++) spark(346, 262, rnd(-330, -90), rnd(-150, 40), .32);
  if (!S.endless && mode !== 'show') { S.flint = Math.max(0, S.flint - 1.1); gauges(); persist(); }
  const w = gustNow(), p = dry || worn ? 0 : mode === 'show' ? 1 : (S.flint < 15 ? .45 : .92) * (w > .55 && !shield ? .4 : 1), ok = lit || Math.random() < p; snd.strike(ok && !lit);
  if (lit) return;
  if (!ok) { S.streak = 0; say(dry ? '没油了，去加一点。' : worn ? '火石磨光了，换一颗。' : w > .55 && !shield ? '风太大，竖起挡风板再试。' : S.flint < 15 ? '火石快磨完了，多打几下。' : '没着，再来一下。'); act('F'); return; }
  lit = true; litAt = performance.now(); S.lit++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); if (S.streak >= 10) award('streak'); award('first'); stats(); persist(); act('L');
}
function blow() { Toy.init(); if (mode === 'hunt') return; snd.blow(); push = 1.6; wake(); if (lit) { douse(); act('B'); } if (it) blowItem(); }
function wick() { if (!toss) return WICK; const { y, r } = tossPose(), a = r * Math.PI / 180, dx = WICK[0] - 300, dy = WICK[1] - 430; return [300 + dx * Math.cos(a) - dy * Math.sin(a), 430 + y + dx * Math.sin(a) + dy * Math.cos(a)]; }

/* 抛接：升空一圈再落下，快到手里时点一下 */
const FLY = 1150; function tossPose() { const u = Math.min(1.12, (tNow - toss.t) / FLY); return { u, y: -4 * 250 * u * (1 - u), r: 360 * Math.min(1, u) + (u > 1 ? (u - 1) * 220 : 0) }; }
function throwIt() {
  if (mode === 'hunt') return; Toy.init(); if (toss) { grab(); return; }
  tNow = performance.now(); toss = { t: tNow, wasLit: lit, tried: false }; Toy.noise({ f: 700, vol: .2, dur: .25, atk: .05, to: 1800 }); say('落下来时点一下接住！', 1200); buttons(); wake();
}
function grab() { if (toss.tried) return; const u = tossPose().u; if (u < .74) { toss.tried = true; say('太早了！'); return; } toss = null; pose(); snd.close(); Toy.buzz(25); say('接住了！'); if (lit) award('toss'); act('T'); buttons(); }
function drop() { toss = null; pose(); Toy.noise({ f: 900, vol: .6, dur: .1 }); Toy.tone(160, { vol: .5, dur: .15, to: 70 }); [.12, .22].forEach(t => Toy.noise({ t, f: 1500, vol: .25, dur: .03 })); if (lit) douse(); if (open) { open = false; $('toy').classList.remove('opened'); } say('掉桌上了。'); act('F'); buttons(); }
function pose() { if (toss) { const p = tossPose(); $('lighter').setAttribute('transform', `translate(0 ${p.y.toFixed(1)}) rotate(${p.r.toFixed(1)} 300 430)`); $('shade').setAttribute('opacity', .2); } else { $('lighter').removeAttribute('transform'); $('shade').setAttribute('opacity', .6); } }

/* ---------- 风 ---------- */
const WINDS = [{ id: 'none', name: '没风', v: 0 }, { id: 'breeze', name: '微风', v: .3 }, { id: 'gale', name: '大风', v: .72 }]; let windV = 0;
Toy.seg($('wind'), WINDS, S.wind, w => { windV = w.v; S.wind = w.id; persist(); });
const gustNow = () => windV && windV * (.75 + .45 * Math.sin(tNow / 1300) * Math.sin(tNow / 3100) + .2 * Math.sin(tNow / 370));
$('shield').onclick = () => { shield = !shield; $('shield').setAttribute('aria-pressed', String(shield)); $('toy').classList.toggle('shield', shield); Toy.init(); Toy.noise({ f: 1400, vol: .2, dur: .04 }); wake(); };
$('endless').setAttribute('aria-pressed', String(S.endless)); $('endless').onclick = () => { S.endless = !S.endless; $('endless').setAttribute('aria-pressed', String(S.endless)); if (S.endless) { S.fuel = S.flint = 100; gauges(); } persist(); };
$('refill').onclick = () => { Toy.init(); if (lit) { say('先灭了火再加油。'); return; } for (let i = 0; i < 5; i++) Toy.tone(420 + i * 90, { t: i * .13, vol: .14, dur: .1, to: 300 + i * 90 }); S.fuel = 100; gauges(); persist(); say('油加满了。'); };
$('reflint').onclick = () => { Toy.init(); Toy.noise({ f: 2600, vol: .3, dur: .02 }); Toy.noise({ t: .18, f: 1600, vol: .3, dur: .03 }); S.flint = 100; gauges(); persist(); say('换上新火石了。'); };
$('size').value = S.size; $('sizeV').textContent = S.size + '%'; $('size').oninput = () => { S.size = +$('size').value; $('sizeV').textContent = S.size + '%'; persist(); };
let micS = null; $('mic').onclick = async () => {
  if (micS) { micS.stream.getTracks().forEach(t => t.stop()); micS = null; $('mic').setAttribute('aria-pressed', 'false'); return; }
  const ctx = Toy.init();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an);
    const me = micS = { stream, hot: 0 }, d = new Uint8Array(an.frequencyBinCount); $('mic').setAttribute('aria-pressed', 'true'); say('对着麦克风吹一口。声音只在这台设备上分析，不会录下来。', 5000);
    const hear = () => { if (micS !== me) return; an.getByteFrequencyData(d); let v = 0; for (let i = 1; i < 9; i++) v += d[i]; me.hot = v / 8 > 195 ? me.hot + 1 : 0; if (me.hot === 4) { me.hot = -25; blow(); } setTimeout(hear, 35); }; hear();
  } catch (e) { say('没有拿到麦克风权限。'); }
};

/* ---------- 花式 ---------- */
const MOVES = [
  { name: '连抛', seq: 'TT', ms: 4200, pts: 90 }, { name: '抛完收火', seq: 'LTC', ms: 4200, pts: 80 }, { name: '抛接', seq: 'T', ms: 1, pts: 50 }, { name: '起死回生', seq: 'LBL', ms: 2600, pts: 45, how: '点着、吹灭、再点着' },
  { name: '连环扣', seq: 'OCOC', ms: 1800, pts: 40, how: '快速开合两次' }, { name: '闪灯', seq: 'OLC', ms: 1500, pts: 35, how: '开盖、打火、合上' }, { name: '快开快点', seq: 'OL', ms: 650, pts: 20, how: '开盖后马上打火' }
];
$('moves').innerHTML = MOVES.map(m => `<li>${m.name}<span>${m.how || { TT: '连续接住两次', LTC: '点着、抛接、合上', T: '抛起来接住' }[m.seq]}，${m.pts} 分</span></li>`).join('');
let acts = [], chain = 0, chainAt = 0, score = 0, showEnd = 0;
function act(k) {
  const now = performance.now(); if (k === 'F') { acts = []; chain = 0; return; } acts.push({ k, t: now }); acts = acts.slice(-6);
  for (const m of MOVES) {
    const tail = acts.slice(-m.seq.length); if (tail.map(a => a.k).join('') !== m.seq || now - tail[0].t > Math.max(m.ms, 1) || tail.some(a => a.used === m)) continue;
    tail.forEach(a => { a.used = m; }); chain = now - chainAt < 4000 ? chain + 1 : 1; chainAt = now; const pts = Math.round(m.pts * (1 + .25 * (chain - 1)));
    floats.push({ s: `${m.name} +${pts}` + (chain > 1 ? `  ${chain} 连击` : ''), t: now }); floats = floats.slice(-4); wake(); if (mode === 'show') { score += pts; $('hud').textContent = `${score} 分`; } break;
  }
}
let floats = [], showT = 0;
$('goShow').onclick = () => {
  Toy.init(); if (mode === 'show') { endShow(); return; } if (mode === 'hunt') endHunt(); mode = 'show'; score = 0; chain = 0; acts = []; setItem(null); if (open) { open = false; lit = false; $('toy').classList.remove('opened'); } buttons();
  showEnd = performance.now() + 30000; $('goShow').textContent = '结束'; $('hud').textContent = '0 分'; say('开始！开盖、打火、抛接，随你怎么连。'); clearInterval(showT);
  showT = setInterval(() => { const l = Math.ceil((showEnd - performance.now()) / 1000); if (l <= 0) endShow(); else $('goShow').textContent = `结束（${l} 秒）`; }, 200);
};
function endShow() { clearInterval(showT); mode = ''; $('goShow').textContent = '再来一次'; const rec = score > S.show; if (rec) S.show = score; if (score >= 400) award('show'); say(`花式 30 秒：${score} 分${rec ? '，新纪录！' : ''}`, 6000); $('hud').textContent = ''; stats(); persist(); setItem(S.item); }

/* ---------- 粒子 ---------- */

const spark = (x, y, vx, vy, life, c = '#ffd27a', g = 420, s = 2) => P.push({ k: 's', x, y, vx, vy, l: life, m: life, c, g, s });
const puff = (x, y, a = .4, s = 7) => P.push({ k: 'p', x: x + rnd(-4, 4), y, vx: rnd(-10, 10), vy: rnd(-60, -34), l: 1.9, m: 1.9, a, s });
function burst(x, y, c) { const n = 74, p = rnd(150, 230); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.05, .05), v = p * rnd(.72, 1); P.push({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(1, 1.7), m: 1.7, c: i % 5 ? c : '#fff', g: 90, s: 2.6, drag: 1.5 }); } snd.boom(); }

/* ---------- 可以点的东西 ----------
   x,y 是着火点；down 的东西身体往下长，拿到火边会横过来，其余往上长。 */
const ITEMS = [
  { id: 'candle', name: '蜡烛', len: 150, down: 1, note: '点着后能烧一分多钟。吹一口会灭。' }, { id: 'spark', name: '仙女棒', len: 200, down: 1, note: '点着后拖着它画圈。' }, { id: 'rocket', name: '烟花', len: 170, down: 1, note: '点着引线，它会自己飞上去。' },
  { id: 'marsh', name: '棉花糖', len: 220, down: 1, cook: 13, note: '离火近一点烤，烤到金黄就拿开，再久会焦。' }, { id: 'bbq', name: '烤肉', len: 220, down: 1, cook: 9, two: 1, note: '两面都要烤。点一下它翻面。' }, { id: 'cig', name: '香烟', len: 130, down: 1, note: '点着后按「吹一口」吐烟圈。吸烟有害健康，这根除外。' },
  { id: 'tnt', name: 'TNT', len: 130, down: 1, note: '引线烧 3 秒。来得及的话，吹灭它。' }, { id: 'note', name: '纸条', len: 130, text: '写点想烧掉的事', note: '写下一件烦心事，烧掉它。' }, { id: 'lamp', name: '孔明灯', len: 150, text: '写一个愿望', note: '点着后等它鼓起来，会自己飘走。' }
];
let it = null, itemDef = ITEMS[0], sky = [], respawn = 0;
const paintItems = Toy.seg($('items'), ITEMS, S.item, d => { itemDef = d; S.item = d.id; persist(); $('itemNote').textContent = d.note; const w = $('wish'); w.hidden = !d.text; if (d.text) { w.placeholder = d.text; w.value = S.text[d.id] || ''; } $('eat').hidden = !d.cook; if (mode === '') setItem(d.id); });
function setItem(id) { clearTimeout(respawn); fuseBed.set(0); if (!id) { it = null; return; } const d = ITEMS.find(x => x.id === id), hx = d.down ? 512 : 486, hy = d.down ? 586 - d.len : 560; it = { d, x: hx, y: hy, hx, hy, a: 0, heat: 0, lit: false, burn: 0, cook: [0, 0], side: 0, born: performance.now() }; $('toFire').textContent = '凑到火上'; wake(); }
$('wish').oninput = () => { S.text = { ...S.text, [itemDef.id]: $('wish').value }; persist(); wake(); };
$('again').onclick = () => { if (mode === '') setItem(S.item); }; $('toFire').onclick = () => { if (!it || mode) return; Toy.init(); it.auto = !it.auto; $('toFire').textContent = it.auto ? '拿开' : '凑到火上'; if (it.auto && !lit) say('先把火打着。'); wake(); };
function gone(ms) { const id = it.d.id; it = null; respawn = setTimeout(() => { if (!it && mode === '') setItem(S.item); }, ms); $('toFire').textContent = '凑到火上'; return id; }
function used() { if (!S.used[it.d.id]) { S.used = { ...S.used, [it.d.id]: 1 }; if (Object.keys(S.used).length === ITEMS.length) award('all'); stats(); persist(); } }
function ignite() {
  it.lit = true; used(); if (!it.d.cook) it.auto = false; $('toFire').textContent = it.auto ? '拿开' : '凑到火上';
  const t = { candle: '蜡烛亮了。', spark: '拖着它画个圈！', rocket: '退后！', cig: '点着了。', tnt: '引线着了！快吹灭它！', note: '烧掉了。', lamp: '等它鼓起来…' }[it.d.id]; if (t) say(t); snd.hiss(); if (/rocket|tnt|spark/.test(it.d.id)) fuseBed.set(.16);
}
function blowItem() {
  const k = it.d.id; if (k === 'cig' && it.lit) { P.push({ k: 'r', x: it.x - 30, y: it.y - 30, vx: -46, vy: -26, l: 2.6, m: 2.6 }); return; }
  if (!it.lit && !it.fire) return; if (k === 'candle' || k === 'tnt' || it.fire) { if (k === 'tnt') { award('defuse'); say('吹灭了，好险。'); fuseBed.set(0); it.burn = 0; } it.lit = it.fire = false; it.heat = 0; for (let i = 0; i < 8; i++) puff(it.x, it.y, .5); }
}
function eat() {
  if (!it || !it.d.cook || mode) return; Toy.init(); const c = it.cook, avg = it.d.two ? c : [c[0]]; const g = v => v < 35 ? 0 : v < 62 ? 1 : v <= 88 ? 2 : 3, r = avg.map(g);
  [0, .16, .32].forEach(t => Toy.noise({ t, f: 1300, q: 1, vol: .25, dur: .05 }));
  if (r.every(x => x === 2)) { say(it.d.two ? '两面刚好，外焦里嫩！' : '金黄酥脆，完美。'); award(it.d.two ? 'chef' : 'golden'); } else if (r.includes(3)) say('焦了，一股炭味。'); else if (r.includes(0)) say(it.d.two ? '有一面还是生的…' : '还是凉的，就是颗糖。'); else say('还行，再烤一会儿会更好。'); used(); gone(900);
}
$('eat').onclick = eat;
const flameH = () => (38 + S.size * .92) * shape.h * (S.fuel < 12 && !S.endless ? .35 + S.fuel / 18 : 1);
function stepItem(dt) {
  if (!it) return; const k = it.d.id, w = wick(), F = [w[0] + lean * 30, w[1] - flameH() * .6], held = grip && grip.item;
  if (!held && !it.fly) { const near = it.auto, tx = near ? F[0] + 6 : it.hx, ty = near ? F[1] : it.hy; it.x += (tx - it.x) * Math.min(1, dt * 7); it.y += (ty - it.y) * Math.min(1, dt * 7); }
  const want = it.d.down && (held || it.auto) && it.y < 420 ? -1.28 : 0; it.a += (want - it.a) * Math.min(1, dt * 9);
  const dist = Math.hypot(it.x - F[0], (it.y - F[1]) * .75), hot = lit && !toss && dist < 52;
  if (it.d.cook) {
    if (hot) { const r = it.d.cook * (1.3 - dist / 52) * (.6 + S.size / 120); it.cook[it.side] += r * dt; used(); if (Math.random() < dt * 9) { puff(it.x, it.y, .16, 5); Toy.noise({ f: rnd(3000, 6000), vol: .05, dur: .02 }); } }
    if (it.fire) it.cook[it.side] += dt * 22; if (!it.fire && it.cook[it.side] > 104 && it.cook[it.side] < 130) { it.fire = true; say('着火了！快吹！'); }
    const v = it.cook[it.side], z = v < 35 ? 0 : v < 62 ? 1 : v <= 88 ? 2 : 3; if (z !== it.z) { it.z = z; if (hot && z) say(['', '开始变色了…', '刚刚好，快拿开！', '过头了，焦了。'][z]); } if (v > 175) it.fire = false; return;
  }
  if (!it.lit) { it.heat = hot ? it.heat + dt : Math.max(0, it.heat - dt); if (it.heat > .45) ignite(); return; }
  it.burn += dt; const b = it.burn, gust = gustNow();
  if (k === 'candle') { it.hy = 586 - 150 + Math.min(105, b * 1.15); if (b > 92) { say('蜡烛烧完了。'); for (let i = 0; i < 8; i++) puff(it.x, it.y); gone(900); } else if (gust > .75 && !shield && Math.random() < dt * 1.5) { it.lit = false; it.heat = 0; for (let i = 0; i < 6; i++) puff(it.x, it.y); say('风把蜡烛吹灭了。'); } }
  else if (k === 'spark') { const p = along(Math.min(1, b / 13) * 130); for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, v = rnd(40, 210); spark(...p, Math.cos(a) * v, Math.sin(a) * v, rnd(.18, .5), pick(['#fff4c8', '#ffd270', '#ffb04a', colors(tNow / 1000)[1]]), 160, 1.8); } P.push({ k: 'g', x: p[0], y: p[1], vx: 0, vy: 0, l: .8, m: .8 }); if (b > 13) { fuseBed.set(0); say('放完了。'); gone(800); } }
  else if (k === 'rocket') { if (b < 1.3) { spark(...along(-14 + b * 10), rnd(-60, 60), rnd(-60, 30), .25); } else if (!it.fly) { it.fly = 1; it.vy = -160; it.vx = rnd(-55, -10); it.a = 0; Toy.tone(900, { vol: .13, dur: .85, to: 2600 }); fuseBed.set(0); } else { it.vy -= 620 * dt; it.y += it.vy * dt; it.x += it.vx * dt; for (let i = 0; i < 3; i++) spark(...along(120), rnd(-40, 40), rnd(60, 200), .4, '#ffb04a'); if (it.y < Math.max(view.y0 + 110, 110)) { const x = it.x, y = it.y, c = ['#ff5d5d', '#ffd24a', '#6fe08a', '#63b8ff', '#d58bff']; burst(x, y, pick(c)); setTimeout(() => { burst(x + rnd(-90, 90), y + rnd(0, 70), pick(c)); wake(); }, 340); gone(2000); } } }
  else if (k === 'cig') { if (Math.random() < dt * 7) puff(...along(b), .22, 5); if (b > 60) { say('抽完了。'); gone(800); } }
  else if (k === 'tnt') { spark(...along(-24 + b * 8), rnd(-70, 70), rnd(-90, 20), .25); if (b > 3) { fuseBed.set(0); snd.bang(); Toy.buzz(200); for (let i = 0; i < 80; i++) { const a = Math.random() * TAU, v = rnd(80, 520); spark(it.x, it.y, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, 1), pick(['#ffdf8a', '#ff8a2a', '#ff5420']), 300, 4); } for (let i = 0; i < 16; i++) puff(it.x + rnd(-60, 60), it.y + rnd(-40, 40), .6, 22); lit = false; $('white').classList.add('on'); setTimeout(() => $('white').classList.remove('on'), 60); $('toy').classList.add('quake'); setTimeout(() => $('toy').classList.remove('quake'), 520); say('轰！'); gone(2200); } }
  else if (k === 'note') { const e = Math.min(1, b / 4.2); for (let i = 0; i < 2; i++) spark(it.x + rnd(-48, 48), it.y - e * 130, rnd(-20, 20), rnd(-130, -40), rnd(.4, 1), '#ff9a3c', -60, 1.7); if (Math.random() < .3) puff(it.x + rnd(-40, 40), it.y - e * 130, .2); if (e >= 1) { if ((S.text.note || '').trim()) { award('letgo'); say('烧掉了，就当没有这件事。'); } gone(1200); } }
  else if (k === 'lamp' && b > 2.4) { sky.push({ x: it.x, y: it.y, s: 1, t: S.text.lamp || '', p: Math.random() * 9, vx: rnd(-7, 7) }); sky = sky.slice(-14); S.lanterns++; if (S.lanterns >= 9) award('lantern'); persist(); say('飘走了。'); gone(1400); }
}
// 离着火点 d 远的位置
const along = d => [it.x - Math.sin(it.a) * d, it.y + Math.cos(it.a) * d];

/* ---------- 画 ---------- */
const cv = $('fx'), C = cv.getContext('2d'), dark = document.createElement('canvas'), DK = dark.getContext('2d'); let view = { s: 1, ox: 0, oy: 0, x0: 0, y0: 0, x1: 600, y1: 640 };
function fit() { const w = $('stage').clientWidth, h = $('stage').clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = dark.width = w * d; cv.height = dark.height = h * d; const s = Math.min(w / 600, h / 640), ox = (w - 600 * s) / 2, oy = (h - 640 * s) / 2; view = { s, ox, oy, d, x0: -ox / s, y0: -oy / s, x1: (w - ox) / s, y1: (h - oy) / s }; wake(); }
addEventListener('resize', fit); new ResizeObserver(fit).observe($('stage'));
function tongue(g, x, y, h, w, ln, c, t, seed) {
  const n = Math.sin(t * 8 + seed) * .5 + Math.sin(t * 19 + seed * 3) * .3 + Math.sin(t * 31 + seed * 7) * .2, H = h * (1 + n * .07);
  [[1, c[0], .75], [.76, c[1], .85], [.46, c[2], .95]].forEach(([k, cc, a], i) => {
    const hh = H * k, ww = w * (.45 + k * .55), tx = x + ln * hh * .9 + n * w * .3 * k, ty = y - hh, G = g.createLinearGradient(x, y, x, ty); G.addColorStop(0, c[3]); G.addColorStop(i ? .16 : .24, cc); G.addColorStop(1, cc);
    g.globalAlpha = a; g.fillStyle = G; g.beginPath(); g.moveTo(x, y + 3); g.bezierCurveTo(x - ww, y - hh * .08, x - ww * .8 + ln * hh * .3, y - hh * .5, tx, ty); g.bezierCurveTo(x + ww * .8 + ln * hh * .3, y - hh * .5, x + ww, y - hh * .08, x, y + 3); g.fill();
  }); g.globalAlpha = 1;
}
function glow(g, x, y, r, c, a) { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, c); G.addColorStop(1, 'transparent'); g.globalAlpha = a; g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function flame(x, y, h, w, ln, c, t, seed = 0, tongues = 1) {
  C.save(); C.globalCompositeOperation = 'lighter'; glow(C, x + ln * h * .5, y - h * .5, h * 2.6, c[0], .3 + Math.sin(t * 13 + seed) * .025); C.globalCompositeOperation = 'source-over'; C.shadowColor = c[0]; C.shadowBlur = 16 * view.s * view.d;
  if (tongues > 1) [-1, 1].forEach(s => tongue(C, x + s * w * .55, y, h * (.62 + .12 * Math.sin(t * 11 + s)), w * .7, ln + s * .16, c, t, seed + s * 4)); tongue(C, x, y, h, w, ln, c, t, seed); C.restore();
}
const mix = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u)), rgb = c => `rgb(${c})`;
function toast2(v, raw) { const st = [[0, raw], [40, [244, 214, 160]], [75, [203, 130, 52]], [100, [92, 48, 20]], [130, [26, 20, 18]]]; for (let i = 1; i < st.length; i++) if (v <= st[i][0]) return mix(st[i - 1][1], st[i][1], (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return [26, 20, 18]; }
function rr(x, y, w, h, r, f) { C.fillStyle = f; C.beginPath(); C.roundRect(x, y, w, h, r); C.fill(); }
function hgrad(x, w, a, b, c) { const g = C.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, a); g.addColorStop(.35, b); g.addColorStop(1, c); return g; }
function words(s, x, y, w, size, c) { C.fillStyle = c; C.textAlign = 'center'; const n = Math.floor(w / size), L = []; for (let i = 0; i < s.length; i += n) L.push(s.slice(i, i + n)); C.font = `${size}px "Kaiti SC", KaiTi, serif`; L.slice(0, 4).forEach((l, i) => C.fillText(l, x, y + i * size * 1.3)); }
function drawLamp(x, y, s, t, u, text) { C.save(); C.translate(x, y); C.scale(s, s); const w = 34 + 18 * u; const g = C.createRadialGradient(0, -30, 6, 0, -60, 115); g.addColorStop(0, u ? '#ffe9a0' : '#d8c6a4'); g.addColorStop(1, u ? '#d9551e' : '#a48a63'); C.fillStyle = g; C.beginPath(); C.moveTo(-26, -8); C.bezierCurveTo(-w - 6, -60, -w, -135, 0, -138); C.bezierCurveTo(w, -135, w + 6, -60, 26, -8); C.closePath(); C.fill(); C.strokeStyle = 'rgba(90,40,10,.6)'; C.lineWidth = 2; C.strokeRect(-26, -9, 52, 4); if (text) words(text, 0, -88, 52, 13, 'rgba(70,20,5,.85)'); C.restore(); }
function drawItem(t) {
  if (!it) return; const k = it.d.id, L = it.d.len, c = colors(t), ln = lean * .8; const [dx, dy] = [it.x, it.y]; C.save(); C.translate(dx, dy); C.rotate(it.a);
  if (k === 'candle') { const l = Math.max(36, L - Math.min(105, it.burn * 1.15)); C.fillStyle = '#3a2a1c'; C.fillRect(-1.5, -2, 3, 14); rr(-15, 10, 30, l - 10, 5, hgrad(-15, 30, '#cdb58e', '#fff6e2', '#bfa67c')); if (it.burn > 3) { rr(-17, 12, 8, 30, 4, '#f6e8ca'); rr(8, 11, 7, 20, 4, '#eadab6'); } rr(-28, l - 6, 56, 8, 3, '#9a7434'); }
  if (k === 'spark') { const b = it.lit ? Math.min(130, it.burn * 10) : 0; C.fillStyle = '#7d7a76'; C.fillRect(-1.2, b, 2.4, L - b); rr(-3.500, b, 7, 130 - b, 3, '#8c8a90'); }
  if (k === 'rocket') { C.fillStyle = '#b99663'; C.fillRect(6, 30, 4, L - 30); if (!it.fly) { C.strokeStyle = '#cfc6b4'; C.lineWidth = 2; C.beginPath(); C.moveTo(0, it.burn * 10); C.quadraticCurveTo(-8, 16, 0, 26); C.stroke(); } rr(-13, 24, 26, 78, 4, hgrad(-13, 26, '#7d1420', '#e8404a', '#8d1a26')); C.fillStyle = '#ffd24a'; C.fillRect(-13, 48, 26, 7); C.fillRect(-13, 72, 26, 7); C.beginPath(); C.moveTo(-17, 25); C.lineTo(0, 0); C.lineTo(17, 25); C.fill(); }
  if (k === 'marsh') { C.fillStyle = '#7a5532'; C.fillRect(-2, 0, 4, L); const q = toast2(it.cook[0], [255, 250, 244]); rr(-20, -20, 40, 44, 13, hgrad(-20, 40, rgb(mix(q, [0, 0, 0], .16)), rgb(mix(q, [255, 255, 255], .25)), rgb(mix(q, [0, 0, 0], .2)))); }
  if (k === 'bbq') { C.fillStyle = '#a98352'; C.fillRect(-2, -34, 4, L + 34); [-30, 2, 34].forEach((y, i) => { const q = toast2(it.cook[it.side] * (.94 + i * .06), i === 1 ? [226, 178, 96] : [216, 104, 98]); rr(-21, y, 42, 27, 8, rgb(q)); if (it.cook[it.side] > 45) { C.strokeStyle = 'rgba(30,12,4,.6)'; C.lineWidth = 3; C.beginPath(); C.moveTo(-13, y + 6); C.lineTo(-5, y + 21); C.moveTo(4, y + 6); C.lineTo(12, y + 21); C.stroke(); } }); }
  if (k === 'cig') { const b = Math.min(70, it.burn * 1.1); rr(-7, b, 14, 95 - b, 2, hgrad(-7, 14, '#cfcac0', '#fff', '#c9c3b8')); rr(-7, 92, 14, 38, 2, hgrad(-7, 14, '#a8692f', '#dda15e', '#a5652c')); if (it.lit) { rr(-7, b - 4, 14, 7, 2, '#ff6a24'); rr(-6, b - 12, 12, 9, 3, '#8f8a84'); } }
  if (k === 'tnt') { C.strokeStyle = '#cfc6b4'; C.lineWidth = 3; C.beginPath(); C.moveTo(0, -24 + (it.lit ? it.burn * 8 : 24)); C.lineTo(0, 12); C.stroke(); rr(-19, 10, 38, 120, 6, hgrad(-19, 38, '#7c1616', '#dd3a30', '#7c1616')); rr(-19, 50, 38, 34, 0, '#f3e6c6'); C.fillStyle = '#8d1a16'; C.font = '800 15px system-ui'; C.textAlign = 'center'; C.fillText('TNT', 0, 73); }
  if (k === 'note') { const e = it.lit ? Math.min(1, it.burn / 4.2) : 0; C.beginPath(); C.moveTo(-55, -130); C.lineTo(55, -130); for (let i = 0; i <= 11; i++) C.lineTo(55 - i * 10, -e * 130 + (e ? Math.sin(i * 2.3 + it.burn * 5) * 6 : 0)); C.closePath(); C.fillStyle = '#f4ead2'; C.fill(); C.save(); C.clip(); for (let i = 1; i < 6; i++) { C.fillStyle = 'rgba(80,110,160,.25)'; C.fillRect(-55, -130 + i * 23, 110, 1); } words(S.text.note || '', 0, -96, 96, 19, '#33291f'); C.restore(); if (e) { C.strokeStyle = '#3a1c0c'; C.lineWidth = 7; C.stroke(); C.strokeStyle = '#ff8a2c'; C.lineWidth = 2; C.stroke(); } }
  C.restore();
  if (k === 'lamp') drawLamp(dx, dy, 1, t, it.lit ? Math.min(1, it.burn / 2) : 0, S.text.lamp);
  const wc = FLAMES[0].p;
  if (it.lit && k === 'candle') flame(dx, dy + 2, 42, 10, ln, wc, t, 3); if (it.lit && k === 'lamp') flame(dx, dy - 4, 24, 9, 0, wc, t, 5); if (it.fire) flame(dx, dy + 8, 62, 24, ln, wc, t, 8, 3);
  if (it.lit && k === 'note') for (let i = -2; i < 3; i++) flame(dx + i * 20, dy - Math.min(1, it.burn / 4.2) * 130 + 4, 30 + i % 2 * 8, 10, ln * .6, wc, t, i + 6);
}
function drawP(dt) {
  C.save(); P = P.filter(p => (p.l -= dt) > 0);
  for (const p of P) {
    p.vy += (p.g || 0) * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; const u = p.l / p.m;
    if (p.k === 's') { C.globalAlpha = Math.min(1, u * 1.6); C.strokeStyle = p.c; C.lineWidth = p.s; C.beginPath(); C.moveTo(p.x, p.y); C.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); C.stroke(); }
    else if (p.k === 'p') { p.vx += lean * 60 * dt; C.globalAlpha = p.a * u * .6; C.fillStyle = '#d9d2c8'; C.beginPath(); C.arc(p.x, p.y, p.s * (2.6 - u * 1.6), 0, TAU); C.fill(); }
    else if (p.k === 'r') { C.globalAlpha = u * .5; C.strokeStyle = '#e6e0d6'; C.lineWidth = 7 * u + 2; C.beginPath(); C.ellipse(p.x, p.y, 12 + (1 - u) * 44, 9 + (1 - u) * 34, -.4, 0, TAU); C.stroke(); }
    else { C.globalAlpha = u * .55; C.fillStyle = '#ffd890'; C.beginPath(); C.arc(p.x, p.y, 3.5 * u, 0, TAU); C.fill(); }
  } C.restore();
}
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
function frame(ts) {
  raf = 0; const dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts; tNow = performance.now(); const t = tNow / 1000;
  C.setTransform(1, 0, 0, 1, 0, 0); C.clearRect(0, 0, cv.width, cv.height); C.setTransform(view.s * view.d, 0, 0, view.s * view.d, view.ox * view.d, view.oy * view.d);
  if (mode === 'hunt') { hunt(dt, t); drawP(dt); raf = requestAnimationFrame(frame); return; }
  const g = gustNow(), eff = shield ? g * .12 : g; push *= Math.exp(-dt * 5); lean += (clamp(eff * 1.15 + push + swipe, -1.4, 1.6) - lean) * Math.min(1, dt * 9); swipe *= Math.exp(-dt * 7);
  windBed.set(g * .5, 350 + g * 700); burnBed.set(lit ? .1 + S.size / 260 : 0);
  if (toss) { const u = tossPose().u; if (u > 1.1) drop(); else if (lit && Math.random() < .5) { const w = wick(); spark(w[0], w[1] - 12, rnd(-20, 20), rnd(-20, 40), .45, colors(t)[1], 0, 3); } } pose();
  sky = sky.filter(l => l.y > view.y0 - 40); for (const l of sky) { l.y -= 26 * dt * (.5 + l.s * .5); l.x += (l.vx + Math.sin(t * .7 + l.p) * 6 + eff * 30) * dt; l.s = Math.max(.2, l.s - dt * .06); C.save(); C.globalCompositeOperation = 'lighter'; glow(C, l.x, l.y - 50 * l.s, 130 * l.s, '#ff8a30', .3); C.restore(); drawLamp(l.x, l.y, l.s, t, 1, l.s > .5 ? l.t : ''); }
  if (lit) {
    if (!S.endless && mode !== 'show') { S.fuel = Math.max(0, S.fuel - dt * .35 * (.4 + S.size / 100)); if (t - shown > .5) { shown = t; gauges(); persist(); } if (!S.fuel) { douse(); say('油烧完了。'); } }
    if (eff > .8 && Math.random() < dt * 1.4) { douse(); say('被风吹灭了。竖起挡风板试试。'); act('F'); } if (S.wind === 'gale' && tNow - litAt > 20000) award('wind');
  }
  drawItemBehind(t); if (lit) { const w = wick(); flame(w[0], w[1], flameH(), 17 * shape.w * (.7 + S.size / 160), lean + (toss ? -.3 : 0), colors(t), t * shape.sp, 0, shape.tongues); }
  stepItem(dt); drawP(dt);
  floats = floats.filter(f => tNow - f.t < 1500); floats.forEach((f, i) => { const u = (tNow - f.t) / 1500; C.globalAlpha = Math.min(1, (1 - u) * 3); C.fillStyle = '#ffe2ac'; C.font = '700 26px system-ui, sans-serif'; C.textAlign = 'center'; C.shadowColor = '#000'; C.shadowBlur = 8; C.fillText(f.s, 300, 130 - u * 40 - (floats.length - 1 - i) * 32); C.shadowBlur = 0; C.globalAlpha = 1; });
  if (lit || toss || P.length || it && (it.lit || it.fire || it.auto || Math.abs(it.x - it.hx) + Math.abs(it.y - it.hy) + Math.abs(it.a) * 50 > .6) || grip || sky.length || floats.length || windV || push > .02) raf = requestAnimationFrame(frame);
}
const drawItemBehind = t => drawItem(t);

/* ---------- 手 ---------- */
const at = e => { const r = $('stage').getBoundingClientRect(); return [(e.clientX - r.left - view.ox) / view.s, (e.clientY - r.top - view.oy) / view.s]; };
const onItem = (x, y) => { if (!it || it.fly || mode) return false; const L = it.d.len * (it.d.down ? 1 : -1), e = along(L), vx = e[0] - it.x, vy = e[1] - it.y, u = clamp(((x - it.x) * vx + (y - it.y) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - it.x - vx * u, y - it.y - vy * u) < (it.d.down ? 34 : 60); };
$('stage').addEventListener('pointerdown', e => {
  if (e.button || grip) return; e.preventDefault(); Toy.init(); if (document.activeElement !== document.body) document.activeElement.blur(); const [x, y] = at(e);
  if (mode === 'hunt') { huntTap(x, y, e.pointerType === 'touch'); grip = { id: e.pointerId, hunt: 1, dy: e.pointerType === 'touch' ? 46 : 0 }; $('stage').setPointerCapture(e.pointerId); return; }
  if (toss) { grab(); return; }
  if (onItem(x, y)) { grip = { id: e.pointerId, item: 1, dx: it.x - x, dy: it.y - y, sx: x, sy: y }; it.auto = false; $('toFire').textContent = '凑到火上'; }
  else if (e.target.id === 'lidHit') { lid(); return; }
  else if (open && e.target.id === 'wheelHit') grip = { id: e.pointerId, wheel: 1, sy: y, done: 0 };
  else if (e.target.closest('#lighter')) grip = { id: e.pointerId, body: 1, sy: y };
  else return; $('stage').setPointerCapture(e.pointerId); wake();
});
let px = 0; $('stage').addEventListener('pointermove', e => {
  const [x, y] = at(e); if (mode === 'hunt') { if (H && (!grip || grip.id === e.pointerId)) huntMove(x, y - (grip ? grip.dy : 0)); return; }
  if (!grip && lit) { if (Math.abs(x - WICK[0]) < 130 && y > 60 && y < 260) swipe = clamp(swipe + (x - px) * .012, -1.1, 1.1); px = x; return; } px = x; if (!grip || grip.id !== e.pointerId) return;
  if (grip.item && it) { it.x = x + grip.dx; it.y = y + grip.dy; grip.moved = grip.moved || Math.hypot(x - grip.sx, y - grip.sy) > 6; wake(); }
  if (grip.wheel && !grip.done && y - grip.sy > 14) { grip.done = 1; strike(); }
  if (grip.body && grip.sy - y > 60) { grip = null; throwIt(); }
});
['pointerup', 'pointercancel'].forEach(n => $('stage').addEventListener(n, e => { if (!grip || grip.id !== e.pointerId) return; const g = grip; grip = null; if (g.wheel && !g.done && n === 'pointerup') strike(); if (g.item && !g.moved && it && it.d.two) { it.side ^= 1; Toy.noise({ f: 900, vol: .2, dur: .05 }); say(it.side ? '翻到另一面。' : '翻回来了。'); } wake(); }));
$('bLid').onclick = () => lid(); $('bStrike').onclick = strike; $('bBlow').onclick = blow; $('bToss').onclick = throwIt;
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.matches('input')) return; const onBtn = e.target.closest('button,a');
  if (e.key === 'Escape' && mode === 'hunt') { endHunt(); return; } if ((e.key === ' ' || e.key === 'Enter') && onBtn) return;
  const f = { ' ': () => toss ? grab() : lid(), Enter: strike, b: blow, t: throwIt }[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (f) { e.preventDefault(); f(); }
});

/* ---------- 黑屋寻烛 ---------- */
$('goHunt').onclick = () => {
  if (mode === 'hunt') { endHunt(); return; } Toy.init(); if (mode === 'show') endShow(); if (toss) { toss = null; pose(); } lit = false; setItem(null); burnBed.set(.12); windBed.set(0);
  mode = 'hunt'; $('toy').classList.add('hunting'); $('goHunt').textContent = '出来'; const c = [], mx = 40; let guard = 0, far = Math.min(150, (view.x1 - view.x0) / 4.5);
  while (c.length < 8) { const p = { x: rnd(view.x0 + mx, view.x1 - mx), y: rnd(view.y0 + 110, view.y1 - 80), h: rnd(26, 52), lit: 0, heat: 0 }; if (c.every(q => Math.hypot(q.x - p.x, q.y - p.y) > far)) c.push(p); else if (++guard > 60) { guard = 0; far *= .85; } }
  H = { c, x: 300, y: 420, on: true, t0: tNow = performance.now(), gust: performance.now() + rnd(4000, 6000), moved: 0, phase: 0 }; say('找到 8 根蜡烛，把火凑过去。', 4000); wake();
};
function huntMove(x, y) { H.moved += Math.hypot(x - H.x, y - H.y); H.x = x; H.y = y; }
function huntTap(x, y, touch) { if (H.end) return; if (touch) y -= 46; if (!H.on) { const ok = Math.random() < .72; snd.strike(ok); for (let i = 0; i < 12; i++) spark(H.x, H.y, rnd(-150, 150), rnd(-150, 50), .3); if (ok) { H.on = true; say('着了，继续找。', 1500); } else say('没着，再打一下。', 0); return; } huntMove(x, y); }
function endHunt() { mode = ''; H = null; $('toy').classList.remove('hunting'); $('goHunt').textContent = '再进一次'; $('hud').textContent = ''; $('cap').textContent = ''; windBed.set(0); setItem(S.item); wake(); }
function hunt(dt, t) {
  const now = tNow, n = H.c.filter(c => c.lit).length, sec = ((H.end || now) - H.t0) / 1000; $('hud').textContent = `${n} / 8　${sec.toFixed(1)}`; let ln = 0;
  if (!H.end) {
    if (!H.phase && now > H.gust) { H.phase = 1; H.gust = now + 850; say('起风了，别动！', 0); windBed.set(.3, 600); }
    else if (H.phase === 1 && now > H.gust) { H.phase = 2; H.gust = now + 1200; H.moved = 0; windBed.set(.8, 1100); }
    else if (H.phase === 2) { ln = 1; if (H.on && H.moved > 30) { H.on = false; for (let i = 0; i < 6; i++) puff(H.x, H.y, .5); Toy.noise({ f: 500, vol: .4, dur: .2 }); } if (now > H.gust) { H.phase = 0; H.gust = now + rnd(3500, 6500); windBed.set(0); if (H.on) say(''); } }
    if (!H.on && H.phase !== 1) $('cap').textContent = $('cap').textContent.startsWith('没着') ? $('cap').textContent : '火灭了，点一下重新打火。';
    if (H.on) for (const c of H.c) if (!c.lit && Math.hypot(c.x - H.x, c.y - 6 - (H.y - 14)) < 34) { c.heat += dt; if (c.heat > .22) { c.lit = 1; Toy.tone(523 * 1.122 ** H.c.filter(q => q.lit).length, { type: 'triangle', vol: .2, dur: .5 }); Toy.buzz(20); } }
    if (H.c.every(c => c.lit)) { H.end = now; windBed.set(0); const s = +sec.toFixed(1), rec = !S.hunt || s < S.hunt; if (rec) S.hunt = s; if (s <= 40) award('hunt'); stats(); persist(); say(`全亮了！${s} 秒${rec ? '，新纪录' : ''}。`, 0); [523, 659, 784, 1047].forEach((f, i) => Toy.tone(f, { t: i * .12, type: 'triangle', vol: .18, dur: .7 })); const me = H; setTimeout(() => { if (H === me) endHunt(); }, 4500); }
  }
  for (const c of H.c) { rr(c.x - 9, c.y, 18, c.h, 4, hgrad(c.x - 9, 18, '#b59c74', '#fff3da', '#a88f68')); C.fillStyle = '#2a1d12'; C.fillRect(c.x - 1, c.y - 7, 2, 8); rr(c.x - 16, c.y + c.h - 3, 32, 6, 3, '#8a672c'); }
  DK.setTransform(1, 0, 0, 1, 0, 0); DK.globalCompositeOperation = 'source-over'; DK.clearRect(0, 0, dark.width, dark.height); DK.globalAlpha = H.end ? .35 : .965; DK.fillStyle = '#060403'; DK.fillRect(0, 0, dark.width, dark.height); DK.globalAlpha = 1; DK.setTransform(C.getTransform()); DK.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const G = DK.createRadialGradient(x, y, r * .1, x, y, r); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(.5, 'rgba(0,0,0,.65)'); G.addColorStop(1, 'transparent'); DK.fillStyle = G; DK.fillRect(x - r, y - r, r * 2, r * 2); }; const fl = Math.sin(t * 11) * 3 + Math.sin(t * 27) * 2;
  if (H.on) hole(H.x, H.y - 20, 150 + fl); H.c.forEach(c => { if (c.lit) hole(c.x, c.y - 14, 112 + fl); }); C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.drawImage(dark, 0, 0); C.restore();
  H.c.forEach((c, i) => { if (c.lit) flame(c.x, c.y - 4, 30, 8, ln * .5, FLAMES[0].p, t, i); }); if (H.on) flame(H.x, H.y, 48, 12, ln, colors(t), t); else { C.fillStyle = '#8d8577'; C.beginPath(); C.arc(H.x, H.y, 4, 0, TAU); C.fill(); }
  if (H.phase) { C.strokeStyle = 'rgba(200,215,225,.35)'; C.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = view.y0 + (i + .5) * (view.y1 - view.y0) / 9, w = view.x1 - view.x0, x = view.x0 + ((t * (H.phase === 2 ? 900 : 380) + i * 173) % (w + 200)) - 200; C.beginPath(); C.moveTo(x, y); C.quadraticCurveTo(x + 70, y - 12, x + 160, y); C.stroke(); } }
}
gauges(); stats(); buttons(); fit(); setItem(S.item); say('点盖子打开它。', 5000);
