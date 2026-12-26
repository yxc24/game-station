/* 木鱼的附加玩法：布置（功德换摆设、换景）、环境声、跟敲、求签、每日记录 */

/* ---------- 成就 ---------- */
const award = Toy.badges($('badges'), [
  { id: 'first', name: '开口', how: '敲第一下' }, { id: 'lap', name: '一圈念珠', how: '一天敲满 108 下' }, { id: 'zen', name: '入定', how: '稳稳地敲出入定' }, { id: 'zen60', name: '坐得住', how: '连续入定一分钟' },
  { id: 'incense', name: '一炷香', how: '等一炷香烧完' }, { id: 'week', name: '七日', how: '连续七天都来敲' }, { id: 'lot', name: '问一问', how: '求一支签' }, { id: 'top', name: '上上签', how: '抽到上上签' },
  { id: 'cat', name: '有猫了', how: '请来一只猫' }, { id: 'full', name: '布置齐全', how: '所有摆设都请来' }, { id: 'song', name: '合拍', how: '跟敲拿到「稳」以上' }, { id: 'fc', name: '一下不漏', how: '跟敲全程没有漏' }, { id: 'k10', name: '一万下', how: '累计敲满 10000' }
], S, persist);

/* ---------- 换景 ---------- */
const SCENES = [
  { id: 'day', name: '黄昏', w: ['#f0dca6', '#dcbc7b', '#b98d50'], s: ['#2d6159', '#1b4640', '#123431'] }, { id: 'dawn', name: '清晨', w: ['#fff3e0', '#f6c9b4', '#9fb7c9'], s: ['#5d7f86', '#35565f', '#1f3b43'] },
  { id: 'night', name: '月夜', w: ['#31477a', '#1d2c55', '#0f1834'], s: ['#25335c', '#161f3e', '#0c1226'], moon: 1 }, { id: 'rain', name: '下雨', w: ['#b9c6c0', '#8fa39d', '#5f756f'], s: ['#44605a', '#29423e', '#172b29'], fall: 'rain' },
  { id: 'snow', name: '下雪', w: ['#f2f6fa', '#d2dde8', '#9db0c4'], s: ['#5a7188', '#36495e', '#1f2d3e'], fall: 'snow' }, { id: 'autumn', name: '落叶', w: ['#ffe2a0', '#eda456', '#b35a2a'], s: ['#7a4a2c', '#4b2b1b', '#2a170f'], fall: 'leaf' }
];
const sceneCv = $('view'), sg = sceneCv.getContext('2d'); let scene = SCENES[0], bits = [], sceneRaf = 0, sceneT = 0;
function sceneFrame(ts) {
  sceneRaf = 0; const box = $('stage').getBoundingClientRect(), W = 300, dt = Math.min(.05, (ts - sceneT) / 1000 || .016); sceneT = ts; if (sceneCv.width !== W) sceneCv.width = sceneCv.height = W; if (!box.width) return;
  sg.clearRect(0, 0, W, W); if (scene.moon) { sg.fillStyle = '#fbf3d2'; sg.beginPath(); sg.arc(196, 84, 27, 0, 7); sg.fill(); sg.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 26; i++) { const a = .35 + .65 * Math.abs(Math.sin(ts / 1400 + i * 2)); sg.globalAlpha = a; sg.fillRect((i * 83) % 300, (i * 47) % 200, 1.8, 1.8); } sg.globalAlpha = 1; }
  const f = scene.fall; if (f) {
    while (bits.length < (f === 'rain' ? 70 : f === 'snow' ? 60 : 16)) bits.push({ x: Math.random() * W, y: Math.random() * W, p: Math.random() * 9, v: .7 + Math.random() * .6 });
    for (const b of bits) { b.y += dt * b.v * (f === 'rain' ? 420 : f === 'snow' ? 34 : 42); b.x += f === 'rain' ? -dt * 40 : Math.sin(ts / 900 + b.p) * dt * 22; if (b.y > W) { b.y = -8; b.x = Math.random() * W; } if (b.x < 0) b.x += W;
      if (f === 'rain') { sg.strokeStyle = 'rgba(235,245,245,.6)'; sg.lineWidth = 1.2; sg.beginPath(); sg.moveTo(b.x, b.y); sg.lineTo(b.x - 1.4, b.y + 13); sg.stroke(); } else if (f === 'snow') { sg.fillStyle = '#fff'; sg.beginPath(); sg.arc(b.x, b.y, 1.5 + b.v, 0, 7); sg.fill(); }
      else { sg.save(); sg.translate(b.x, b.y); sg.rotate(ts / 700 + b.p); sg.fillStyle = b.p > 4 ? '#b8381c' : '#d9701f'; sg.beginPath(); sg.ellipse(0, 0, 7, 3.2, 0, 0, 7); sg.fill(); sg.restore(); } }
  }
  if (f || scene.moon) sceneRaf = requestAnimationFrame(sceneFrame);
}
Toy.seg($('scene'), SCENES, S.scene || 'day', s => { scene = s; S.scene = s.id; bits = []; const st = document.documentElement.style; s.w.forEach((c, i) => st.setProperty('--v' + (i + 1), c)); s.s.forEach((c, i) => st.setProperty('--s' + (i + 1), c)); if (!sceneRaf) sceneRaf = requestAnimationFrame(sceneFrame); persist(); });

/* ---------- 环境声 ---------- */
const BEDS = [{ id: 'rain', name: '雨', b: Toy.bed({ f: 3800, q: .4, type: 'bandpass' }), v: .11 }, { id: 'wind', name: '风', b: Toy.bed({ f: 420, q: 1.1, type: 'bandpass' }), v: .5 }, { id: 'brook', name: '溪', b: Toy.bed({ f: 1150, q: .8, type: 'bandpass' }), v: .13 }, { id: 'bug', name: '虫', v: .035 }];
if (!S.amb) S.amb = {}; const amb = id => (S.amb[id] || 0) / 100;
$('amb').innerHTML = BEDS.map(b => `<label class="slide">${b.name} <input type="range" min="0" max="100" value="${S.amb[b.id] || 0}" data-amb="${b.id}"><output>${S.amb[b.id] || 0}</output></label>`).join('');
$('amb').oninput = e => { const i = e.target; Toy.init(); S.amb = { ...S.amb, [i.dataset.amb]: +i.value }; i.nextElementSibling.textContent = i.value; beds(); persist(); };
function beds() { BEDS.forEach(b => { if (b.b) b.b.set(amb(b.id) * b.v * (b.id === 'wind' ? .75 + .35 * Math.sin(performance.now() / 2600) : 1), b.id === 'wind' ? 380 + 160 * Math.sin(performance.now() / 3900) : 0); }); }
document.addEventListener('pointerdown', () => setTimeout(beds, 60), { once: true }); document.addEventListener('keydown', () => setTimeout(beds, 60), { once: true });
setInterval(() => { if (!Toy.ctx || document.hidden) return; if (amb('wind')) beds(); if (amb('bug') && Math.random() < .6) { const f = 4100 + Math.random() * 500; for (let i = 0; i < 4; i++) Toy.tone(f, { t: i * .06, vol: .035 * amb('bug'), dur: .03 }); } if (amb('brook') && Math.random() < .5) Toy.tone(500 + Math.random() * 600, { vol: .03 * amb('brook'), dur: .07, to: 900 + Math.random() * 700 }); }, 700);

/* ---------- 功德换摆设 ---------- */
const DECOR = [
  { id: 'lamp', name: '莲花灯', cost: 108, note: '一对，会轻轻闪。', svg: [[150, 440], [612, 440]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle cy="-16" r="26" fill="#ffd27a" opacity=".28" class="blink"/><path d="M-24-4q-2-16 10-20 2 8 4 14 2-16 10-24 8 8 10 24 2-6 4-14 12 4 10 20-10 14-24 14T-24-4z" fill="#f29bb0"/><path d="M-12 8q-6-14 12-34 18 20 12 34z" fill="#ffd0da"/><circle cy="-10" r="5" fill="#fff3c0"/></g>`).join('') },
  { id: 'lantern', name: '灯笼', cost: 216, note: '挂在左上角。', top: 1, svg: `<g class="sway" style="transform-origin:62px -60px"><path d="M62-400V40" stroke="#3d1d0d" stroke-width="3"/><rect x="42" y="38" width="40" height="8" rx="2" fill="#caa04a"/><ellipse cx="62" cy="82" rx="46" ry="38" fill="#c9301f"/><path d="M62 44v76M38 50q-14 32 0 64M86 50q14 32 0 64" stroke="#8d1a12" stroke-width="2.500" fill="none"/><rect x="42" y="118" width="40" height="8" rx="2" fill="#caa04a"/><path d="M54 126v24M62 126v30M70 126v24" stroke="#d9a93f" stroke-width="3"/></g>` },
  { id: 'chime', name: '风铃', cost: 324, note: '起风时会响，也可以点它。', top: 1, svg: `<g class="sway" id="chime" style="transform-origin:176px -60px;cursor:pointer"><path d="M176-400V22" stroke="#3d1d0d" stroke-width="2"/><path d="M148 58q0-38 28-38t28 38z" fill="#9fd4d6" fill-opacity=".9" stroke="#e8ffff" stroke-width="2"/><path d="M158 44q8-10 18-10" stroke="#fff" stroke-width="3" fill="none"/><path d="M176 40v44" stroke="#f1e9d6" stroke-width="1.500"/><rect x="167" y="84" width="18" height="46" fill="#f1e9d6"/><path d="M171 94h10M171 102h10M171 110h10" stroke="#a63a1e" stroke-width="2"/></g>` },
  { id: 'cat', name: '橘猫', cost: 520, note: '敲得稳，它就打呼噜。点它会叫。', svg: `<g id="cat" style="cursor:pointer"><path d="M118 426q-26 0-24-20 4-10 14-2" fill="none" stroke="#c9732a" stroke-width="13" stroke-linecap="round"/><path d="M112 428c-6-70 14-106 48-106s54 36 50 106z" fill="#e8923d"/><path d="M138 428c-2-46 6-62 22-62s24 16 22 62z" fill="#fbe6cb"/><path d="M118 372h16M114 390h16M196 372h12" stroke="#c0661f" stroke-width="5" stroke-linecap="round"/><path d="M122 296l-4-40 30 18zM198 296l4-40-30 18z" fill="#e8923d"/><path d="M127 284l-2-18 14 9zM193 284l2-18-14 9z" fill="#f7b9a4"/><ellipse cx="160" cy="304" rx="45" ry="37" fill="#e8923d"/><path d="M160 268v14M149 270l2 12M171 270l-2 12" stroke="#c0661f" stroke-width="4" stroke-linecap="round"/><ellipse cx="160" cy="320" rx="20" ry="14" fill="#fbe6cb"/><path d="M155 312h10l-5 6z" fill="#b5493c"/><path d="M160 318q-1 7-8 6M160 318q1 7 8 6" stroke="#6b3516" stroke-width="2" fill="none"/><g id="catEyes" stroke="#3b1c0a" stroke-width="3.500" fill="none" stroke-linecap="round"><path d="M133 302q8-7 16 0M171 302q8-7 16 0"/></g><path d="M126 316l-18-4M126 322l-18 3M194 316l18-4M194 322l18 3" stroke="#fff1dc" stroke-width="1.500"/></g>` },
  { id: 'monk', name: '小沙弥', cost: 888, note: '每 3 秒帮你敲一下小木鱼，功德 +1。', svg: `<g id="monk"><path d="M548 428c0-74 18-110 56-110s60 36 60 110z" fill="#8c7a5e"/><path d="M604 318l-20 24 22 34 18-36z" fill="#f1e2c4"/><path d="M566 428q30-44 76-40" stroke="#6d5d45" stroke-width="5" fill="none"/><circle cx="604" cy="278" r="43" fill="#f3c9a0"/><path d="M572 256q30-30 64 0" stroke="#d9ab80" stroke-width="3" fill="none" opacity=".6"/><g fill="#c78f62"><circle cx="594" cy="246" r="2.500"/><circle cx="604" cy="243" r="2.500"/><circle cx="614" cy="246" r="2.500"/></g><path d="M580 280q8 7 16 0M612 280q8 7 16 0" stroke="#3b1c0a" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M597 298q7 7 14 0" stroke="#a5523c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="574" cy="292" r="7" fill="#eda58a" opacity=".6"/><circle cx="634" cy="292" r="7" fill="#eda58a" opacity=".6"/></g>` },
  { id: 'halo', name: '佛光', cost: 1888, note: '在木鱼背后慢慢转。', back: 1, svg: `<g class="spin" style="transform-origin:380px 260px" opacity=".5">${Array.from({ length: 24 }, (_, i) => `<path d="M380 260l-9-250h18z" fill="#ffe08a" opacity="${i % 2 ? .75 : .4}" transform="rotate(${i * 15} 380 260)"/>`).join('')}</g>` }
];
if (!S.own2) S.own2 = []; if (!S.hide) S.hide = []; S.spent = S.spent || 0; const purse = () => S.total - S.spent;
function decor() {
  const on = DECOR.filter(d => S.own2.includes(d.id) && !S.hide.includes(d.id)), put = f => on.filter(f).map(d => d.svg).join('');
  $('dBack').innerHTML = put(d => d.back); $('dMid').innerHTML = put(d => !d.back && d.id !== 'lamp'); $('dFront').innerHTML = put(d => d.id === 'lamp'); shop();
}
function shop() {
  $('purse').textContent = purse(); $('shop').innerHTML = DECOR.map(d => { const own = S.own2.includes(d.id); return `<div class="good"><span>${d.name}<small>${d.note}</small></span><button class="btn" type="button" data-buy="${d.id}" ${!own && purse() < d.cost ? 'disabled' : ''} aria-pressed="${own && !S.hide.includes(d.id)}">${own ? (S.hide.includes(d.id) ? '摆出来' : '收起来') : d.cost}</button></div>`; }).join('');
}
$('shop').onclick = e => {
  const b = e.target.closest('[data-buy]'); if (!b) return; const d = DECOR.find(x => x.id === b.dataset.buy); Toy.init();
  if (S.own2.includes(d.id)) S.hide = S.hide.includes(d.id) ? S.hide.filter(x => x !== d.id) : [...S.hide, d.id];
  else { if (purse() < d.cost) return; S.spent += d.cost; S.own2 = [...S.own2, d.id]; ring(.25); Toy.toast(`请来了${d.name}`); if (d.id === 'cat') award('cat'); if (S.own2.length === DECOR.length) award('full'); }
  decor(); persist();
};
const has = id => S.own2.includes(id) && !S.hide.includes(id);
const chime = () => [1568, 2093, 2637, 3136].sort(() => Math.random() - .5).slice(0, 3).forEach((f, i) => Toy.tone(f, { t: i * .13 + Math.random() * .05, vol: .07, dur: 1.6 }));
const meow = () => { Toy.tone(520, { type: 'triangle', vol: .2, dur: .34, to: 880, glide: .13, atk: .05 }); Toy.tone(870, { t: .16, type: 'triangle', vol: .16, dur: .32, to: 460, atk: .03 }); const e = $('catEyes'); if (e) { e.innerHTML = '<circle cx="141" cy="300" r="5" fill="#3b1c0a"/><circle cx="179" cy="300" r="5" fill="#3b1c0a"/>'; setTimeout(() => { if (e.isConnected) e.innerHTML = '<path d="M133 302q8-7 16 0M171 302q8-7 16 0"/>'; }, 1300); } };
setInterval(() => {
  if (document.hidden) return; if (has('chime') && Math.random() < .12 + amb('wind') * .4 && Toy.ctx) chime();
  if (has('monk') && !game) { S.n++; S.total++; note1(1); if (Toy.ctx) Toy.tone(980, { vol: .1, dur: .05, to: 900 }); const m = $('monk'); if (m) replay(m, 'nod'); paint(); persist(); }
  if (zen && has('cat') && Toy.ctx) for (let i = 0; i < 14; i++) Toy.noise({ t: i * .06, f: 130, q: 2, vol: .16, dur: .03 });
}, 3000);

/* ---------- 每日记录 ---------- */
if (!S.log) S.log = {}; if (S.n && !S.log[S.day]) S.log[S.day] = S.n;
function note1(n) { S.log[S.day] = (S.log[S.day] || 0) + n; const k = Object.keys(S.log); if (k.length > 40) delete S.log[k.sort()[0]]; if (S.n >= LAP) award('lap'); if (S.total >= 10000) award('k10'); }
const dayAt = b => { const d = new Date(); d.setDate(d.getDate() - b); return d.toLocaleDateString('sv'); };
function streak() { let n = 0, b = S.log[dayAt(0)] ? 0 : 1; while (S.log[dayAt(b)]) { n++; b++; } return n; }
function chart() {
  const v = Array.from({ length: 14 }, (_, i) => S.log[dayAt(13 - i)] || 0), top = Math.max(1, ...v), n = streak(); if (n >= 7) award('week');
  $('chart').innerHTML = v.map((x, i) => `<i style="height:${x ? Math.max(4, x / top * 100) : 1.5}%" title="${dayAt(13 - i)}：${x}"></i>`).join(''); $('streak').textContent = n; $('avg').textContent = Math.round(v.reduce((a, b) => a + b, 0) / Math.max(1, v.filter(Boolean).length)); $('bestDay').textContent = top > 1 ? top : 0;
}

/* ---------- 求签 ---------- */
const LOTS = [
  ['上上', '云开恰见一轮满，风过全无半点尘', '该来的都在路上了。放心去做，结果会比你想的好。'], ['上上', '旧树逢春新叶出，扁舟得水满帆行', '搁了很久的事，现在是重新开始的好时候。'], ['上上', '灯前一卷翻将尽，窗外三更月正圆', '再坚持一小段就到了。别在最后一页合上书。'],
  ['上', '山路虽弯终到寺，溪声不断自成歌', '绕了点路，不过方向是对的。'], ['上', '邻家送笋清晨到，恰有新炊待客尝', '会有人在刚好的时候帮你一把，记得说谢谢。'], ['上', '小雨初收泥尚软，此时栽树最相宜', '条件不完美，但正适合起步。'], ['上', '石上清泉慢慢滴，不知何日已成潭', '每天一点点就好，别急着数。'],
  ['中', '半壶老酒留明月，一盏新茶待故人', '不必赶。给想见的人发个消息吧。'], ['中', '棋到中盘云雾起，且停一子看全局', '先别急着决定，睡一觉再看。'], ['中', '船到桥头须转舵，非关水急是心急', '难的不是事情，是你太想快点结束它。'], ['中', '檐下蛛丝风又破，朝来依旧织如初', '做坏了就再做一次，没有人在计分。'], ['中', '花开花落皆由日，莫向枝头问短长', '有些事不归你管，把力气留给归你管的。'],
  ['下', '夜行忘带灯和伞，且借茅檐坐一宵', '今天不宜硬撑。早点休息，明天再说。'], ['下', '锅中饭熟人贪睡，一缕焦香过短墙', '有件小事你忘了。现在就去看一眼。'], ['下', '风高莫放千寻线，收得纸鸢看晚霞', '先收一收，保住手里的。也没什么不好。'], ['下下', '鞋里有沙行不远，停来倒尽再登山', '那件一直硌着你的事，先处理它。处理完就转运了。']
];
let lotState = 0, shakes = 0;
function lotBtn() { $('draw').textContent = lotState ? '摇一摇签筒' : S.lotDay === today() ? '再求一支（18 功德）' : '求今天的签'; $('draw').disabled = !lotState && S.lotDay === today() && purse() < 18; }
$('draw').onclick = () => { Toy.init(); if (lotState === 1) { shake(); return; } if (S.lotDay === today()) { if (purse() < 18) return; S.spent += 18; shop(); } S.lotDay = today(); persist(); lotState = 1; shakes = 0; $('lotBox').hidden = false; $('slip').style.transform = ''; $('lot').innerHTML = '<p class="dim">心里想着要问的事，摇动签筒。</p>'; lotBtn(); };
function shake() {
  if (lotState !== 1) return; shakes++; replay($('tube'), 'shake'); for (let i = 0; i < 6; i++) Toy.noise({ t: i * .035 + Math.random() * .02, f: 1500 + Math.random() * 1500, q: 3, vol: .3, dur: .02 }); $('slip').style.transform = `translateY(${-shakes * 13}px)`;
  if (shakes < 6) return; lotState = 2; $('slip').style.transform = 'translate(74px, -36px) rotate(74deg)'; Toy.noise({ t: .25, f: 1900, q: 4, vol: .5, dur: .05 }); const k = Math.random() * LOTS.length | 0, [g, p, x] = LOTS[k];
  setTimeout(() => { $('lot').innerHTML = `<div class="paper"><b>第 ${k + 1} 签　${g}</b><p>${p.replace('，', '，<br>')}。</p><small>${x}</small></div>`; ring(.22); award('lot'); if (g === '上上') award('top'); $('lotBox').hidden = true; lotState = 0; lotBtn(); }, 1100);
}
$('lotBox').addEventListener('pointerdown', e => { e.stopPropagation(); Toy.init(); shake(); });

/* ---------- 跟敲 ----------
   每小节 8 格：x 木鱼，o 铜磬。旋律 mel 用五声音阶级数。 */
const PENT = [0, 2, 4, 7, 9], SONGS = [
  { id: 'a', name: '晨钟', bpm: 72, root: 62, bars: ['o...x...', 'x...x...', 'x...x...', 'x...x.x.', 'o...x...', 'x.x.x...', 'x...x.x.', 'x.x.x...', 'o...x...', 'x.x.x.x.', 'x...x...', 'x.x.o...'], mel: ['0.2.3...', '4.3.2...', '3.2.0...', '1.......', '0.2.4...', '5.4.3...', '2.3.1...', '0.......'] },
  { id: 'b', name: '下山', bpm: 100, root: 60, bars: ['o.x.x.x.', 'x.x.x.x.', 'x.xxx.x.', 'x.x.o...', 'o.x.x.xx', 'x.x.x.x.', 'x.xxx.xx', 'x...o...', 'x.xxx.xx', 'x.x.xxx.', 'xx.xx.x.', 'x.x.o.o.', 'x.xxx.xx', 'x.x.xxx.', 'xxx.xxx.', 'o...o...'], mel: ['4.5.7.5.', '4...2...', '3.2.3.5.', '4.......', '7.5.4.2.', '3...5...', '4.2.1.2.', '0.......'] },
  { id: 'c', name: '赶集', bpm: 128, root: 64, bars: ['o.x.x.x.', 'x.xxx.x.', 'x.x.xxx.', 'x.xxo...', 'xx.xx.x.', 'xx.xx.o.', 'xxx.xxx.', 'x.x.o.o.', 'x.xxx.xx', 'xxx.x.o.', 'xx.xx.xx', 'o.x.o.x.', 'xxxxx.x.', 'xxxxx.o.', 'xx.xxxx.', 'x.x.o.o.', 'xxxxxxx.', 'o.xxo.xx', 'xxxxxxxx', 'o...o...'], mel: ['4.4.5.7.', '8.7.5...', '7.5.4.5.', '2.......', '4.2.4.5.', '7...9...', '8.7.5.4.', '5.......'] }
];
let song = SONGS[0], game = null; const track = $('track'), tg = track.getContext('2d'); if (!S.songs) S.songs = {};
Toy.seg($('songs'), SONGS, 'a', s => { song = s; bestSong(); });
function bestSong() { const b = S.songs[song.id]; $('songBest').textContent = b ? `最好：${b.g}，${b.s} 分。` : '还没敲过这首。'; }
$('goSong').onclick = () => { if (game) { endSong(true); return; } Toy.init(); auto(false); setZen(false); const step = 30000 / song.bpm, t0 = performance.now() + 2600, notes = []; song.bars.forEach((b, i) => [...b].forEach((c, k) => { if (c !== '.') notes.push({ t: t0 + (i * 8 + k) * step, bowl: c === 'o' }); })); game = { t0, step, notes, mel: 0, score: 0, combo: 0, best: 0, ok: 0, miss: 0, pts: 0, tag: '', tagT: 0 }; track.hidden = false; $('goSong').textContent = '停下'; $('state').textContent = '圆点到圈里时敲下去。'; requestAnimationFrame(songFrame); };
function judge(bowl) {
  const now = performance.now(), n = game.notes.find(n => !n.done && n.bowl === bowl && Math.abs(n.t - now) < 150); if (!n) return; const d = Math.abs(n.t - now); n.done = 1; n.hit = now; game.ok++; game.combo++; game.best = Math.max(game.best, game.combo); const good = d < 65; game.pts += good ? 1 : .6; game.score += Math.round((good ? 100 : 60) * (1 + Math.min(50, game.combo) / 50)); game.tag = good ? '正' : n.t > now ? '早了点' : '晚了点'; game.tagT = now;
}
function songFrame(ts) {
  if (!game) return; const now = performance.now(), W = track.clientWidth, H = track.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (track.width !== (W * d | 0)) { track.width = W * d; track.height = H * d; } tg.setTransform(d, 0, 0, d, 0, 0); tg.clearRect(0, 0, W, H);
  const cx = Math.min(110, W * .2), y = H / 2 + 6, sp = (W - cx) / 2100; tg.fillStyle = 'rgba(10,26,24,.86)'; tg.beginPath(); tg.roundRect(0, 14, W, H - 16, 12); tg.fill(); tg.strokeStyle = '#a9bdb2'; tg.lineWidth = 3; tg.beginPath(); tg.arc(cx, y, 24, 0, 7); tg.stroke();
  for (; ;) { const i = game.mel, bar = song.mel[(i >> 3) % song.mel.length], t = game.t0 + i * game.step; if (t > now + 120 || i >= song.bars.length * 8) break; game.mel++; const c = bar[i % 8]; if (c !== '.') { const m = +c, f = 440 * 2 ** ((song.root + PENT[m % 5] + 12 * (m / 5 | 0) - 69) / 12); Toy.tone(f, { t: Math.max(0, (t - now) / 1000), type: 'triangle', vol: .11, dur: .9 }); Toy.tone(f * 2, { t: Math.max(0, (t - now) / 1000), vol: .03, dur: .4 }); } }
  for (const n of game.notes) {
    if (!n.done && now - n.t > 150) { n.done = 1; game.miss++; game.combo = 0; game.tag = '漏了'; game.tagT = now; } if (n.done && !(n.hit && now - n.hit < 180)) continue; const x = n.hit ? cx : cx + (n.t - now) * sp; if (x > W + 30) break; const r = (n.bowl ? 20 : 17) * (n.hit ? 1 + (now - n.hit) / 220 : 1);
    tg.globalAlpha = n.hit ? 1 - (now - n.hit) / 180 : 1; tg.fillStyle = n.bowl ? '#e8c15c' : '#c8683a'; tg.beginPath(); tg.arc(x, y, r, 0, 7); tg.fill(); tg.fillStyle = '#24140a'; tg.font = '700 15px system-ui'; tg.textAlign = 'center'; tg.fillText(n.bowl ? '磬' : '鱼', x, y + 5); tg.globalAlpha = 1;
  }
  tg.fillStyle = '#f1e9d6'; tg.font = '700 17px system-ui'; tg.textAlign = 'right'; tg.fillText(`${game.score}　${game.combo} 连`, W - 14, 36); if (now - game.tagT < 500) { tg.textAlign = 'left'; tg.fillText(game.tag, 12, 36); }
  if (now > game.t0 + song.bars.length * 8 * game.step + 700) endSong(false); else requestAnimationFrame(songFrame);
}
function endSong(quit) {
  const g = game; game = null; track.hidden = true; $('goSong').textContent = '开始跟敲'; if (quit) { $('state').textContent = '停下了。'; return; }
  const acc = g.pts / g.notes.length, gr = acc > .93 ? '入神' : acc > .8 ? '稳' : acc > .6 ? '还行' : '乱', old = S.songs[song.id], add = Math.round(acc * 60 * (song.bpm / 72)); if (!old || g.score > old.s) S.songs = { ...S.songs, [song.id]: { s: g.score, g: gr } }; S.total += add; S.n += add; note1(add); if (acc > .8) award('song'); if (!g.miss) award('fc');
  $('state').textContent = $('songOut').textContent = `${gr}：${g.score} 分，最长 ${g.best} 连，漏 ${g.miss} 下。功德 +${add}`; ring(.25); bestSong(); paint(); shop(); persist();
}

/* ---------- 呼吸 ---------- */
let breathT = 0; $('breath').onclick = () => { const on = !breathT; clearInterval(breathT); breathT = 0; $('breath').setAttribute('aria-pressed', String(on)); document.body.classList.toggle('breathing', on); $('breathTxt').textContent = ''; if (!on) return; const t0 = performance.now(); const tick = () => { const s = (performance.now() - t0) / 1000 % 12; $('breathTxt').textContent = s < 4 ? '吸' : s < 6 ? '停' : '呼'; }; tick(); breathT = setInterval(tick, 200); };
decor(); lotBtn(); chart(); beds();
