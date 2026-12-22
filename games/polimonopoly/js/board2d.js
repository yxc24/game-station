// ============ 2D 棋盘：画布印刷格子 + 平面图层（棋子、骰子、公屏、特效）============
'use strict';

const Board2D = (() => {
  const S = 160;                 // 每格贴图像素
  const COLS = 13, ROWS = 14;
  const F_BODY = '"Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const F_NUM = '"Barlow Condensed","DIN Alternate","Arial Narrow",sans-serif';
  const F_DISP = '"ZCOOL QingKe HuangYou","Noto Sans SC","PingFang SC",sans-serif';
  const VCOL = { M: '#1f8a5b', C: '#c9374f', I: '#d9731a', B: '#187c8c', W: '#6a4bc4' };
  const ICON = { start: '🏁', jail: '🔒', palace: '👑', chance: '🃏', fate: '📰', reward: '🎉', penalty: '⚠️', intl: '🌏', shop: '🏪' };
  const BG = { start: '#f2b52b', jail: '#e9edf3', palace: '#f6e2a8', chance: '#fff0bf', fate: '#ece2ff', reward: '#dcf4e6', penalty: '#ffe0e4', intl: '#d7e8ff', shop: '#cdeee9' };
  const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const CAST = { flag: ['民心旗', '#c8102e'], shop: ['总部', '#0b7285'], item: ['道具', '#0b7285'], sprint: ['冲刺', '#e8590c'], mini: ['小游戏', '#7048e8'], card: ['行动卡', '#7c5cd6'], chance: ['机会', '#d99a00'], fate: ['命运', '#9b4dca'], intl: ['国际事务', '#1c7ed6'], seat: ['选区', '#1f8a5b'], duel: ['决斗', '#c8102e'], jail: ['监狱', '#6b7280'], dice: ['骰子', '#e3a008'], spin: ['转盘', '#0c8599'], gov: ['组阁', '#c8102e'], trade: ['交易时间', '#d6336c'], award: ['颁奖', '#e3a008'], agent: ['反贪会', '#3b4a6b'], skill: ['技能', '#c2255c'], info: ['公告', '#e3a008'] };

  let stageEl = null, followKey = '';
  let flagEl = null, g = null, sig = '', wrap, canvas, ov, tip, screen, ring, diceEls = [], casts = [], turnKey = '';
  const pawns = {};

  // ---------- 工具 ----------
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const tileOf = i => { const [r, c] = cellPos(i); return { r, c, x: c - 1, y: r - 1 }; };
  const pctX = u => (u / COLS * 100).toFixed(3) + '%';
  const pctY = u => (u / ROWS * 100).toFixed(3) + '%';
  function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function fit(x, text, maxW, size, weight, fam) { let s = size; do { x.font = `${weight} ${s}px ${fam}`; s -= 1; } while (x.measureText(text).width > maxW && s > 8); }
  function mix(hex, other, k) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    const ch = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  }

  // ---------- 画布：棋盘 ----------
  function drawEmblem(x, cx, cy, R, color) {
    x.save(); x.fillStyle = color;
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.arc(cx + R * 0.32, cy, R * 0.84, 0, Math.PI * 2, true); x.fill('evenodd');
    x.beginPath();
    for (let k = 0; k < 28; k++) { const r = k % 2 ? R * 0.34 : R * 0.8, a = -Math.PI / 2 + k * Math.PI / 14; x.lineTo(cx + R * 1.55 + r * Math.cos(a), cy + r * Math.sin(a)); }
    x.closePath(); x.fill(); x.restore();
  }
  function drawCenter(x) {
    const dark = isDark();
    const X0 = S, Y0 = S, W = 11 * S, H = 12 * S;
    const grd = x.createRadialGradient(X0 + W / 2, Y0 + H * 0.55, 50, X0 + W / 2, Y0 + H / 2, W * 0.8);
    if (dark) { grd.addColorStop(0, '#1b2b5e'); grd.addColorStop(1, '#0a1330'); } else { grd.addColorStop(0, '#fffaf0'); grd.addColorStop(1, '#efe4c8'); }
    x.fillStyle = grd; rr(x, X0 + 6, Y0 + 6, W - 12, H - 12, 18); x.fill();
    // 宋锦式菱格与金边
    const gold = dark ? 'rgba(242,181,43,' : 'rgba(170,120,20,';
    x.save(); rr(x, X0 + 6, Y0 + 6, W - 12, H - 12, 18); x.clip();
    x.strokeStyle = gold + '.09)'; x.lineWidth = 2;
    for (let d = -H; d < W + H; d += 64) { x.beginPath(); x.moveTo(X0 + d, Y0); x.lineTo(X0 + d + H, Y0 + H); x.stroke(); x.beginPath(); x.moveTo(X0 + d, Y0 + H); x.lineTo(X0 + d + H, Y0); x.stroke(); }
    x.restore();
    x.strokeStyle = gold + '.9)'; x.lineWidth = 6; rr(x, X0 + 30, Y0 + 30, W - 60, H - 60, 14); x.stroke();
    x.lineWidth = 2; rr(x, X0 + 44, Y0 + 44, W - 88, H - 88, 10); x.stroke();
    x.fillStyle = gold + '.9)';
    for (let k = X0 + 80; k < X0 + W - 60; k += 56) for (const yy of [Y0 + 37, Y0 + H - 37]) { x.save(); x.translate(k, yy); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); }
    for (let k = Y0 + 80; k < Y0 + H - 60; k += 56) for (const xx of [X0 + 37, X0 + W - 37]) { x.save(); x.translate(xx, k); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); }
    // 骰盘（木框绿绒）
    const cy = 7.85 * S, tw = 5.4 * S, th = 2.2 * S, tx = X0 + W / 2 - tw / 2, ty = cy - th / 2;
    x.fillStyle = '#5b3a1d'; rr(x, tx - 14, ty - 14, tw + 28, th + 28, 34); x.fill();
    x.fillStyle = '#7a5230'; rr(x, tx - 6, ty - 6, tw + 12, th + 12, 28); x.fill();
    const felt = x.createRadialGradient(tx + tw / 2, ty + th / 2, 20, tx + tw / 2, ty + th / 2, tw / 1.6);
    felt.addColorStop(0, '#22805c'); felt.addColorStop(1, '#0e3f2f');
    x.fillStyle = felt; rr(x, tx, ty, tw, th, 24); x.fill();
    // 标题
    const titleY = 10.7 * S;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `150px ${F_DISP}`;
    x.fillStyle = dark ? 'rgba(0,0,0,.35)' : 'rgba(120,80,10,.16)'; x.fillText('大马政坛大富翁', X0 + W / 2 + 75, titleY + 6);
    x.fillStyle = dark ? '#f6f1e3' : '#1b2a52'; x.fillText('大马政坛大富翁', X0 + W / 2 + 70, titleY);
    drawEmblem(x, X0 + W / 2 - 640, titleY, 62, dark ? '#f2b52b' : '#c48b0c');
    x.font = `600 44px ${F_BODY}`; x.fillStyle = dark ? '#c9d2e6' : '#6b5a33';
    x.fillText('33 个选区 · 17 席过半 · 组成政府', X0 + W / 2, titleY + 1.15 * S);
  }
  // 选区建筑：1级小屋、2级楼房、3级金顶塔楼
  function drawBuilding(x, cx, base, level) {
    x.save(); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineJoin = 'round';
    if (level >= 3) {
      x.fillRect(cx - 7, base - 20, 14, 20);
      x.beginPath(); x.arc(cx, base - 20, 8, Math.PI, 0); x.fillStyle = '#f2b52b'; x.fill();
      x.fillRect(cx - 1, base - 34, 2, 8);
    } else {
      const h = level === 2 ? 17 : 10;
      x.fillRect(cx - 10, base - h, 20, h);
      x.beginPath(); x.moveTo(cx - 13, base - h); x.lineTo(cx, base - h - 10); x.lineTo(cx + 13, base - h); x.closePath(); x.fill();
    }
    x.restore();
  }
  function drawTile(x, cell) {
    const { r, c } = tileOf(cell.i);
    const X = (c - 1) * S + 5, Y = (r - 1) * S + 5, w = S - 10, h = S - 10;
    const corner = [0, 12, 25, 37].includes(cell.i);
    x.save();
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    x.fillStyle = cell.type === 'seat' ? '#fffdf6' : BG[cell.type] || '#fff';
    rr(x, X, Y, w, h, 12); x.fill(); x.restore();
    x.save(); rr(x, X, Y, w, h, 12); x.clip();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (cell.type === 'seat') {
      const o = cell.owner != null && g ? g.player(cell.owner) : null;
      if (o) { x.fillStyle = mix(o.color, '#fffdf6', 0.82); x.fillRect(X, Y, w, h); }
      x.fillStyle = STATES[cell.state]; x.fillRect(X, Y, w, 30);
      const sg = g && g.stGov && g.stGov[cell.state] != null ? g.player(g.stGov[cell.state]) : null;   // 州政权：州名色带换成执政党的颜色
      if (sg) { x.fillStyle = sg.color; x.fillRect(X, Y, w, 30); }
      x.fillStyle = sg ? '#fff' : '#1d2433'; x.font = `600 18px ${F_BODY}`; x.textAlign = 'left'; x.fillText((sg ? '🏛️' : '') + cell.state, X + 9, Y + 16);
      x.textAlign = 'right'; if (sg) x.fillStyle = '#fff'; x.font = `700 18px ${F_NUM}`; x.globalAlpha = .55; x.fillText(String(cell.i), X + w - 8, Y + 16); x.globalAlpha = 1;
      x.textAlign = 'center'; x.fillStyle = '#16213a';
      fit(x, cell.name, w - 14, 30, 700, F_BODY); x.fillText(cell.name, X + w / 2, Y + 60);
      x.font = `700 25px ${F_NUM}`;
      const parts = ['M', 'C', 'I', 'B'].filter(t => cell.req[t]).map(t => ({ t, s: String(cell.req[t]), w: x.measureText(String(cell.req[t])).width + 16 }));
      let px = X + w / 2 - (parts.reduce((a, p) => a + p.w, 0) + (parts.length - 1) * 6) / 2;
      parts.forEach(p => {
        x.fillStyle = VCOL[p.t]; x.beginPath(); x.arc(px + 6, Y + 98, 6, 0, Math.PI * 2); x.fill();
        x.textAlign = 'left'; x.fillText(p.s, px + 14, Y + 99); px += p.w + 6;
      });
      if (o) {
        x.fillStyle = o.color; x.fillRect(X, Y + h - 32, w, 32);
        x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `700 19px ${F_BODY}`; x.fillText(o.short, X + 9, Y + h - 15);
        drawBuilding(x, X + w - 22, Y + h - 5, cell.level);
        if (cell.level >= 2) drawBuilding(x, X + w - 48, Y + h - 5, 1);
      }
    } else {
      if (cell.type === 'jail') { x.strokeStyle = 'rgba(40,50,70,.22)'; x.lineWidth = 6; for (let k = X + 16; k < X + w; k += 22) { x.beginPath(); x.moveTo(k, Y); x.lineTo(k, Y + h); x.stroke(); } }
      if (cell.type === 'start') { const sg = x.createLinearGradient(X, Y, X + w, Y + h); sg.addColorStop(0, '#f7c948'); sg.addColorStop(1, '#e09a00'); x.fillStyle = sg; x.fillRect(X, Y, w, h); }
      x.font = `${corner ? 64 : 54}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      x.fillText(ICON[cell.type] || '★', X + w / 2, Y + h * 0.4);
      x.fillStyle = cell.type === 'start' ? '#2a1a00' : '#16213a';
      if (corner) fit(x, cell.name, w - 12, 34, 400, F_DISP); else fit(x, cell.name, w - 12, 25, 700, F_BODY);
      x.fillText(cell.name, X + w / 2, Y + h * 0.8);
      x.textAlign = 'right'; x.font = `700 17px ${F_NUM}`; x.globalAlpha = .5; x.fillText(String(cell.i), X + w - 8, Y + 15); x.globalAlpha = 1;
    }
    x.restore();
  }
  function drawBoard() {
    const x = canvas.getContext('2d'), W = COLS * S, H = ROWS * S;
    x.clearRect(0, 0, W, H);
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#22356d'); bg.addColorStop(1, '#101b40');
    x.fillStyle = bg; rr(x, 0, 0, W, H, 34); x.fill();
    drawCenter(x);
    (g ? g.board : buildBoard()).forEach(cell => drawTile(x, cell));
  }

  // ---------- 图层元素 ----------
  const dieHtml = n => (n >= 1 && n <= 6) ? Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[n - 1].includes(k) ? 'on' : ''}"></i>`).join('') : `<b class="dnum">${n}</b>`;
  function build(stage) {
    stageEl = stage;
    stage.innerHTML = `<div class="bwrap" id="bwrap">
        <canvas class="bcanvas" width="${COLS * S}" height="${ROWS * S}"></canvas>
        <div class="ov">
          <div class="screen2d"><div class="scr-top"><span class="scr-tag"></span><span class="scr-turn"></span><span class="scr-live">● LIVE</span></div>
            <div class="scr-title"></div><div class="scr-text"></div><ul class="scr-ticker"></ul></div>
          <div class="landring hidden"></div>
          <div class="flag2d hidden"><span class="pole"></span><span class="pennant">民心</span></div>
          <div class="agent2d hidden" title="反贪会特工"><div class="hop"><span>🕵️</span></div></div>
          <div class="sprint-badge">🔥 投票日倒数</div>
          <div class="dice2d">${[0, 1, 2].map(() => `<div class="d2"><div class="d2face">${dieHtml(1)}</div></div>`).join('')}</div>
          <div class="dsum"></div>
        </div>
        <div class="gl-tip hidden"></div>
      </div>`;
    wrap = stage.querySelector('#bwrap'); canvas = wrap.querySelector('canvas'); ov = wrap.querySelector('.ov'); flagEl = wrap.querySelector('.flag2d');
    tip = wrap.querySelector('.gl-tip'); screen = wrap.querySelector('.screen2d'); ring = wrap.querySelector('.landring');
    diceEls = [...wrap.querySelectorAll('.d2')];
    wrap.addEventListener('pointermove', hover);
    wrap.addEventListener('pointerleave', () => tip.classList.add('hidden'));
    wrap.addEventListener('click', e => { const c = pick(e); if (c && g) UI.cellInfo(g.board[c.i]); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (g) drawBoard(); });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => g && drawBoard());
  }
  function pick(e) {
    const rect = wrap.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) / rect.width * COLS) + 1, r = Math.floor((e.clientY - rect.top) / rect.height * ROWS) + 1;
    if (!g) return null;
    return g.board.find(cell => { const p = cellPos(cell.i); return p[0] === r && p[1] === c; }) || null;
  }
  let hoverAt = 0;
  function hover(e) {
    const now = performance.now(); if (now - hoverAt < 50 || !g) return; hoverAt = now;
    const c = pick(e);
    if (!c) { tip.classList.add('hidden'); return; }
    const o = c.type === 'seat' && c.owner != null ? g.player(c.owner) : null;
    tip.innerHTML = c.type === 'seat'
      ? `<b>${esc(c.name)}</b> <span>${esc(c.state)}</span><br>门槛 ${fmtReq(c.req)}<br>${o ? `<i style="background:${o.color}"></i>${esc(o.name)} · ${c.level}级 · 收 ${g.rentPreview(c, c.level)} 千` : '无主 · 可竞选'}`
      : `<b>${esc(c.name)}</b>`;
    if (c.i === g.agent) tip.innerHTML += '<br>🕵️ 反贪会特工在这里';
    const rect = wrap.getBoundingClientRect();
    const left = e.clientX - rect.left + 14, top = e.clientY - rect.top + 14;
    tip.style.left = Math.min(left, rect.width - 200) + 'px'; tip.style.top = Math.min(top, rect.height - 80) + 'px';
    tip.classList.remove('hidden');
  }

  // ---------- 公屏 ----------
  function drawScreen() {
    const cur = casts[0] || { kind: 'info', title: '大选开始', text: '行动卡、事件、国际事务与选区竞选都会在这里公布。' };
    const [label, col] = CAST[cur.kind] || CAST.info;
    screen.style.setProperty('--kc', col);
    screen.querySelector('.scr-tag').textContent = '公屏 · ' + label;
    screen.querySelector('.scr-title').textContent = cur.title;
    screen.querySelector('.scr-text').textContent = cur.text || '';
    screen.querySelector('.scr-ticker').innerHTML = casts.slice(1, 4).map(c => { const [lb, cc] = CAST[c.kind] || CAST.info; return `<li><b style="background:${cc}">${esc(lb)}</b>${esc(c.title)}</li>`; }).join('');
    drawTurn();
  }
  function drawTurn() { if (screen && g) screen.querySelector('.scr-turn').textContent = g.over ? '大选结束' : `第${g.lap}轮 · 第${g.round}回合 · 轮到 ${g.current.name}`; }

  // ---------- 与游戏同步 ----------
  function setGame(game, stage) {
    if (!wrap || !stage.contains(wrap)) build(stage);
    g = game; sig = ''; casts = []; turnKey = '';
    Object.keys(pawns).forEach(k => { pawns[k].remove(); delete pawns[k]; });
    ov.querySelectorAll('.f2d,.stamp2d,.say2d,.dstop').forEach(el => el.remove()); wrap.classList.remove('dice-live');
    setDice(g.dice, false);
    drawBoard(); drawScreen(); update(game);
  }
  function update(game) {
    if (game !== g || !wrap) return;
    const s = g.board.map(c => (c.type === 'seat' ? `${c.owner ?? '-'}${c.level}${c.req.M}.${c.req.C}.${c.req.I}.${c.req.B}` : '')).join(',') + JSON.stringify(g.stGov || {}) + (isDark() ? 'd' : 'l');
    if (s !== sig) { sig = s; drawBoard(); }
    const tk = `${g.round}:${g.turnIdx}:${g.over}`;
    if (tk !== turnKey) { turnKey = tk; drawTurn(); }
    const groups = {};
    g.players.forEach(p => { (groups[p.pos] = groups[p.pos] || []).push(p); });
    g.players.forEach(p => {
      let el = pawns[p.id];
      if (!el) {
        el = document.createElement('div'); el.className = 'pawn2d';
        el.innerHTML = `<div class="hop"><span class="pdisc">${esc(p.short.slice(0, 3))}</span></div>`;
        el.style.setProperty('--c', p.color); ov.appendChild(el); pawns[p.id] = el;
      }
      const grp = groups[p.pos], k = grp.indexOf(p), t = tileOf(p.pos), n = grp.length;
      const cols = Math.min(3, n), rows = Math.ceil(n / 3);
      const cx = t.x + 0.5 + ((k % 3) - (cols - 1) / 2) * 0.3, cy = t.y + 0.62 + (Math.floor(k / 3) - (rows - 1) / 2) * 0.28;
      el.style.left = pctX(cx); el.style.top = pctY(cy);
      el.classList.toggle('active', p === g.current && !g.over);
      el.classList.toggle('jailed', p.jail > 0);
      if (el.dataset.pos !== String(p.pos)) {
        if (el.dataset.pos !== undefined) { const h = el.firstChild; h.classList.remove('hopping'); void h.offsetWidth; h.classList.add('hopping'); }
        el.dataset.pos = p.pos;
      }
    });
    // 民心旗、路障、冲刺
    if (g.flag != null) { const t = tileOf(g.flag); flagEl.style.left = pctX(t.x + 0.22); flagEl.style.top = pctY(t.y + 0.5); flagEl.classList.remove('hidden'); }
    else flagEl.classList.add('hidden');
    const traps = Object.keys(g.traps || {});
    ov.querySelectorAll('.trap2d').forEach(el => { if (!traps.includes(el.dataset.i)) el.remove(); });
    traps.forEach(i => {
      let el = ov.querySelector(`.trap2d[data-i="${i}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'trap2d'; el.dataset.i = i; el.textContent = '🚧'; ov.appendChild(el); }
      const t = tileOf(+i), o = g.player(g.traps[i]);
      el.style.left = pctX(t.x + 0.8); el.style.top = pctY(t.y + 0.45); el.style.setProperty('--c', o ? o.color : '#888'); el.title = `${o ? o.name : ''} 的路障`;
    });
    const ag = ov.querySelector('.agent2d');
    if (g.agent != null) {
      const t = tileOf(g.agent); ag.style.left = pctX(t.x + 0.76); ag.style.top = pctY(t.y + 0.26); ag.classList.remove('hidden');
      if (ag.dataset.pos !== String(g.agent)) {
        if (ag.dataset.pos !== undefined) { const h = ag.firstChild; h.classList.remove('hopping'); void h.offsetWidth; h.classList.add('hopping'); }
        ag.dataset.pos = g.agent;
      }
    } else ag.classList.add('hidden');
    wrap.classList.toggle('sprint', !!g.sprint);
    follow(false);
    if (g.landed != null) { const t = tileOf(g.landed); ring.style.left = pctX(t.x); ring.style.top = pctY(t.y); ring.style.setProperty('--c', g.current.color); ring.classList.remove('hidden'); }
    else ring.classList.add('hidden');
  }

  // ---------- 骰子 ----------
  function setDice(vals, rolling) {
    while (diceEls.length < vals.length) {   // 竞选巴士可能多出一颗骰子
      const d = document.createElement('div'); d.className = 'd2'; d.innerHTML = '<div class="d2face"></div>';
      wrap.querySelector('.dice2d').appendChild(d); diceEls.push(d);
    }
    diceEls.forEach((d, k) => {
      d.classList.toggle('gone', k >= vals.length);
      if (k < vals.length) d.firstChild.innerHTML = dieHtml(vals[k]);
      d.classList.toggle('rolling', !!rolling);
      const party = g && k === g.diceParty;
      d.classList.toggle('party', !!party);
      if (party) d.style.setProperty('--c', g.current.color);
    });
  }
  // manual：玩家亲手停骰子——骰子一直跳，按「停」（或空格）才落定；点数仍是随机的
  function roll(game, manual, ms = 850) {
    const vals = game.dice;
    return new Promise(res => {
      const sum = wrap.querySelector('.dsum'); sum.textContent = '';
      const jumble = () => setDice(vals.map(() => 1 + Math.floor(Math.random() * 6)), true);
      const toss = () => diceEls.forEach(d => { d.classList.remove('rolling'); void d.offsetWidth; d.style.setProperty('--dr', (Math.random() * 40 - 20).toFixed(0) + 'deg'); });
      toss(); jumble();
      const iv = setInterval(jumble, 75);
      const settle = () => {
        clearInterval(iv); setDice(vals, false);
        sum.textContent = `${vals.join(' + ')} = ${vals.reduce((a, b) => a + b, 0)}`;
        if (vals.length === 3 && vals.every(v => v === vals[0])) sum.textContent += '　三同！';
        res();
      };
      if (!manual) { setTimeout(settle, ms); return; }
      wrap.classList.add('dice-live');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'dstop'; btn.innerHTML = '✋ 停！<small>空格</small>';
      ov.appendChild(btn);
      let auto = 0;
      const stop = () => {
        if (!btn.isConnected) return;
        btn.remove(); clearTimeout(auto); UI.diceStop = null;
        wrap.classList.remove('dice-live'); toss(); jumble();
        setTimeout(settle, 380);
      };
      btn.onclick = e => { e.stopPropagation(); stop(); };
      auto = setTimeout(stop, 8000);   // 忘了按也会自己停
      UI.diceStop = stop;
    });
  }

  // ---------- 特效 ----------
  function stamp(i) {
    const t = tileOf(i), el = document.createElement('div'); el.className = 'stamp2d';
    el.style.left = pctX(t.x + 0.5); el.style.top = pctY(t.y + 0.5); el.innerHTML = '<span>✗</span>';
    ov.appendChild(el); setTimeout(() => el.remove(), 1600);
  }
  function float(game, pending) {
    if (game !== g) return;
    for (const [id, m] of pending) {
      const parts = VT.filter(k => m[k]).sort((a, b) => Math.abs(m[b]) - Math.abs(m[a])).slice(0, 2);
      const pe = pawns[id]; if (!parts.length || !pe) continue;
      const el = document.createElement('div'); el.className = 'f2d';
      el.style.left = pe.style.left; el.style.top = pe.style.top;
      el.innerHTML = parts.map(k => `<b class="${m[k] > 0 ? 'up' : 'down'}">${m[k] > 0 ? '+' : ''}${m[k]}<small>${VT_SHORT[k]}</small></b>`).join('');
      ov.appendChild(el); setTimeout(() => el.remove(), 1700);
    }
  }
  function broadcast(game, c) {
    if (game !== g) return;
    casts = [c, ...casts].slice(0, 5); drawScreen();
    screen.classList.remove('flash'); void screen.offsetWidth; screen.classList.add('flash');
  }
  function confetti(colors) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    const ctx = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
    const ps = Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: Math.random() * 2 - 1, vy: 2 + Math.random() * 3, r: Math.random() * 6.28, vr: Math.random() * 0.2 - 0.1, c: colors[Math.floor(Math.random() * colors.length)], w: 6 + Math.random() * 6 }));
    let f = 0;
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); ctx.restore(); });
      if (++f < 260) requestAnimationFrame(tick); else cv.remove();
    };
    tick();
  }
  function flagFx(i) {
    const t = tileOf(i), el = document.createElement('div'); el.className = 'flagburst';
    el.style.left = pctX(t.x + 0.5); el.style.top = pctY(t.y + 0.5); el.innerHTML = '<span>🚩</span>';
    ov.appendChild(el); setTimeout(() => el.remove(), 1500);
  }
  // 放大时把当前棋子（没有就用落点）卷到框中间；force 用于刚改完缩放
  function follow(force) {
    if (!g || !stageEl || !stageEl.classList.contains('zoomed') || stageEl.scrollWidth <= stageEl.clientWidth + 2) return;
    const p = g.current, key = `${p.id}:${p.pos}`;
    if (!force && key === followKey) return;
    followKey = key;
    const t = tileOf(p.pos), W = wrap.clientWidth, H = wrap.clientHeight;
    stageEl.scrollTo({ left: (t.x + 0.5) / COLS * W - stageEl.clientWidth / 2, top: (t.y + 0.5) / ROWS * H - stageEl.clientHeight / 2, behavior: force ? 'auto' : 'smooth' });
  }

  // 嘴炮台词：棋子上方的对话气泡
  function say(pid, text, color) {
    const pe = pawns[pid]; if (!pe || !ov) return;
    ov.querySelectorAll(`.say2d[data-p="${pid}"]`).forEach(el => el.remove());
    const el = document.createElement('div'); el.className = 'say2d'; el.dataset.p = pid;
    const x = parseFloat(pe.style.left) / 100 * COLS, y = parseFloat(pe.style.top) / 100 * ROWS;
    if (x < 2) el.classList.add('l'); else if (x > COLS - 2) el.classList.add('r');
    // 同一格附近已有气泡时往上叠，避免互相遮住
    const near = [...ov.querySelectorAll('.say2d')].filter(o => Math.abs(parseFloat(o.style.left) / 100 * COLS - x) < 1 && Math.abs(parseFloat(o.style.top) / 100 * ROWS - y) < 1).length;
    el.style.setProperty('--k', near);
    el.style.left = pe.style.left; el.style.top = pe.style.top; el.style.setProperty('--c', color);
    el.innerHTML = `<span>${esc(text)}</span>`;
    ov.appendChild(el); setTimeout(() => el.remove(), 2800);
  }
  function onTheme() { if (g && wrap) { sig = ''; update(g); } }

  return { setGame, update, roll, stamp, float, broadcast, confetti, onTheme, flagFx, say, follow };
})();
