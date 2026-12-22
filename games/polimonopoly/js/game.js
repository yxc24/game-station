// ============ 游戏引擎 ============
'use strict';

const CARD_BY_ID = Object.fromEntries(ACTION_CARDS.map(c => [c.id, c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weightedType(base) {
  const tot = VT.reduce((s, t) => s + (base[t] || 0), 0);
  let r = Math.random() * tot;
  for (const t of VT) { r -= base[t] || 0; if (r < 0) return t; }
  return 'W';
}

class Game {
  constructor(config, ui) {
    this.ui = ui;
    this.settings = { ...DEFAULT_SETTINGS, ...config.settings };
    this.board = buildBoard();
    this.coalitions = INIT_COALITIONS.map(c => ({ ...c, pm: null, dpm: null }));
    this.bans = INIT_BANS.map(b => ({ ...b, active: true }));
    // 新开局抽签决定出手顺序；读档时保持存档里的顺序
    this.drawLots = !config.ordered;
    const cfgs = config.ordered ? config.players : shuffle([...config.players]);
    this.players = cfgs.map((cfg, idx) => {
      const party = PARTIES[cfg.party];
      // 密令：抽 hiddenCount 条胜利条件，再抽 1 条被动特性
      const pool = shuffle([...HIDDEN_POOL[cfg.party]]);
      const hidden = pool.filter(r => r.kind === 'win').slice(0, this.settings.hiddenCount).concat(pool.filter(r => r.kind !== 'win').slice(0, 1));
      return {
        id: idx, party: cfg.party, name: cfg.name || party.name, isAI: !!cfg.isAI,
        color: party.color, short: party.short,
        votes: { ...party.votes }, cards: [], pos: 0, jail: 0, nextDice: 0, flags: 0, items: [], promo: false, extraDice: 0,
        coal: party.coal, hidden,
      };
    });
    // 「位子不够分」的上限随政党数而定；吃亏的人数（6 党）给抽到的政党补偿万能票
    GOV_LIMIT.n = this.govLimit();
    const comp = MAXP_COMP[this.players.length];
    if (comp) this.players.forEach(p => { if (p.hidden.some(r => r.maxp)) p.votes.W += comp; });
    // 移除没有成员的初始联盟
    this.coalitions = this.coalitions.filter(c => this.players.some(p => p.coal === c.id));
    this.turnIdx = 0; this.round = 1; this.over = false;
    this.parliamentClosed = 0; this.rentFreeze = 0;
    this.hold = {}; this.logs = []; this.pending = new Map(); this.turnStart = 0; this.landed = null;
    this.actionDeck = []; this.eventDeck = []; this.intlDeck = [];
    this.nego = null; this.drawer = null; this.coalSeq = 0;
    this.dice = [1, 1, 1]; this.diceParty = -1;
    this.flag = null; this.traps = {}; this.sprint = false; this.sprintDeck = [];
    this.stats = Game.newStats(); this.tradeRound = null;
    this.agent = this.settings.agent ? AGENT_START : null;
    this.tally = Game.newTally(); this.history = [];
    this.vacant = []; this.stGov = {}; this.scenario = config.scenario || null;
  }
  // 终局回顾用的全局统计，以及每回合结束时各党的有效席位
  static newTally() { return { jail: {}, paid: {}, got: {}, agent: {}, mini: {}, cards: {}, steps: {}, duel: {}, flags: {}, states: {}, bye: {}, pledgeOk: {}, pledgeFail: {} }; }
  count(key, p, n = 1) { if (p && n > 0) this.tally[key][p.id] = (this.tally[key][p.id] || 0) + n; }
  // 电脑的小游戏成绩按难度调整：简单打八五折，狡猾加一成
  aiScore(mg, p) {
    const s = mg.ai(), f = { easy: 0.85, hard: 1.1 }[AI.lv(this, p)] || 1;
    return mg.better === 'high' ? s * f : s / f;
  }
  // 电脑行动的等待时间（毫秒）：快进时统一缩短
  pace() { return this.settings.fast ? 120 : this.settings.aiSpeed; }
  // 本轮颁奖用的统计：走的步数、交的过路费、收的过路费
  static newStats() { return { steps: {}, paid: {}, got: {}, won: {}, up: {}, jail: {}, mini: {}, cards: {}, flag: {}, duel: {} }; }
  addStat(key, p, n) { if (p && n > 0) this.stats[key][p.id] = (this.stats[key][p.id] || 0) + n; }

  // ---------- 查询 ----------
  player(id) { return this.players[id]; }
  get current() { return this.players[this.turnIdx]; }
  get lap() { return Math.ceil(this.round / this.settings.negotiateEvery); }
  byParty(ids) { return this.players.filter(p => ids.includes(p.party)); }
  seatsOf(p) { return this.board.filter(c => c.type === 'seat' && c.owner === p.id); }
  coal(cid) { return this.coalitions.find(c => c.id === cid); }
  membersOf(cid) { return this.players.filter(p => p.coal === cid); }
  coalSeats(cid) { return this.membersOf(cid).reduce((s, p) => s + this.effSeats(p), 0); }
  // 组阁用的有效席位：选区 + 民心旗
  effSeats(p) { return this.seatsOf(p).length + (p.flags || 0); }
  isAlly(a, b) { return a !== b && a.coal != null && a.coal === b.coal; }
  isEnemy(a, b) { return a !== b && !this.isAlly(a, b); }
  totalVotes(p) { return VT.reduce((s, t) => s + p.votes[t], 0); }
  maxType(p) { return VT.filter(t => t !== 'W').reduce((a, b) => (p.votes[a] >= p.votes[b] ? a : b)); }
  poorest() { return this.players.reduce((a, b) => (this.totalVotes(a) <= this.totalVotes(b) ? a : b)); }
  // 「位子不够分」密令的上限：执政联盟最多几个政党
  govLimit() { return govLimit(this.players.length); }
  // 门槛的叫法：开了「前三轮需三分之二多数」时前三轮叫「三分之二」，否则叫「过半」
  needWord() { return this.settings.stageRule && this.lap <= 3 ? '三分之二' : '过半'; }
  threshold() { return (this.settings.stageRule && this.lap <= 3) ? Math.ceil(TOTAL_SEATS * 2 / 3) : Math.floor(TOTAL_SEATS / 2) + 1; }
  // 阵营单位：联盟或独立政党
  units() {
    const u = this.coalitions.map(c => ({ key: c.id, name: c.name, coal: c, members: this.membersOf(c.id) })).filter(x => x.members.length);
    this.players.filter(p => !p.coal).forEach(p => u.push({ key: 'solo' + p.id, name: p.name + '（独立）', coal: null, members: [p] }));
    u.forEach(x => {
      x.flags = x.members.reduce((s, p) => s + (p.flags || 0), 0);
      x.seats = x.members.reduce((s, p) => s + this.effSeats(p), 0);
    });
    return u.sort((a, b) => b.seats - a.seats);
  }
  // 执政方：选区最多的阵营（同票则无）
  govPlayers() {
    const u = this.units();
    if (!u.length || u[0].seats === 0 || (u[1] && u[1].seats === u[0].seats)) return [];
    return u[0].members;
  }
  leaderOf(cid) {
    const m = this.membersOf(cid);
    const c = this.coal(cid);
    if (c && c.pm != null && m.some(p => p.id === c.pm)) return this.player(c.pm);
    return m.sort((a, b) => this.seatsOf(b).length - this.seatsOf(a).length || this.totalVotes(b) - this.totalVotes(a))[0];
  }
  domType(cell) { return ['M', 'C', 'I', 'B'].reduce((a, b) => (cell.req[a] >= cell.req[b] ? a : b)); }
  hiddenPassive(p, key) { return p.hidden.find(r => r.kind === 'passive' && r[key]); }

  // ---------- 日志与选票变动 ----------
  // 公屏：重要动作与效果的广播
  cast(kind, title, text, p) { if (this.ui.broadcast && !(this.over && this.ui.game !== this)) this.ui.broadcast(this, { kind, title, text: text || '', color: p ? p.color : null }); }
  log(msg) { if (this.over && this.ui.game !== this) return; this.logs.push(msg); this.ui.render(this); }
  v(p, t, d) {
    if (!p || !d) return;
    const before = p.votes[t];
    p.votes[t] = Math.max(0, Math.round(before + d));
    const real = p.votes[t] - before;
    if (!real) return;
    const m = this.pending.get(p.id) || {};
    m[t] = (m[t] || 0) + real; this.pending.set(p.id, m);
  }
  vp(p, t, pct) { if (p) this.v(p, t, Math.round(p.votes[t] * pct)); }
  flush() {
    if (this.pending.size && this.ui.floatDeltas) this.ui.floatDeltas(this, this.pending);
    for (const [id, m] of this.pending) {
      const parts = VT.filter(t => m[t]).map(t => `${VT_SHORT[t]}${m[t] > 0 ? '+' : ''}${m[t]}`);
      if (parts.length) this.logs.push(`　└ ${this.player(id).name}：${parts.join(' ')}`);
    }
    this.pending.clear();
    this.syncStates();
    this.ui.render(this);
  }

  // ---------- 支付 ----------
  // 从 from 付出 amt 千票（优先 pref 类型，其次万能，再其次最多的类型）给 to（null=銀行）
  payTo(from, to, amt, pref) {
    let left = Math.round(amt);
    const order = [];
    if (pref) order.push(pref);
    if (!order.includes('W')) order.push('W');
    VT.filter(t => !order.includes(t)).sort((a, b) => from.votes[b] - from.votes[a]).forEach(t => order.push(t));
    for (const t of order) {
      if (left <= 0) break;
      const x = Math.min(left, from.votes[t]);
      if (x > 0) { this.v(from, t, -x); if (to) this.v(to, t, x); left -= x; }
    }
    return Math.round(amt) - left;
  }
  seatReq(p, cell) {
    const r = { ...cell.req };
    const d = this.hiddenPassive(p, 'discount');
    if (d && r[d.discount]) r[d.discount] = Math.ceil(r[d.discount] * 0.8);
    return r;
  }
  canAffordReq(p, req) {
    let short = 0;
    for (const t of ['M', 'C', 'I', 'B']) short += Math.max(0, req[t] - p.votes[t]);
    return short <= p.votes.W;
  }
  payReq(p, req) {
    const spent = {};
    let short = 0;
    for (const t of ['M', 'C', 'I', 'B']) {
      const x = Math.min(req[t], p.votes[t]);
      if (x) { this.v(p, t, -x); spent[t] = x; }
      short += req[t] - x;
    }
    if (short) { this.v(p, 'W', -short); spent.W = short; }
    return spent;
  }
  upgradeCost(cell) { return Math.ceil(cell.total * UPGRADE_RATE); }
  rentOf(cell, payer) {
    if (this.rentFreeze > 0) return 0;
    const owner = this.player(cell.owner);
    let r = cell.total * RENT_RATE[cell.level];
    const rs = this.hiddenPassive(owner, 'rentState');
    r *= 1 + (rs && rs.rentState === cell.state ? 0.5 : 0) + (this.settings.stateGov && this.stGov[cell.state] === owner.id ? STATE_GOV_RENT : 0);
    if (this.isAlly(owner, payer)) r *= this.settings.allyRent;
    else if (payer.halfRentUntil >= this.round) r *= 0.5;   // 诚信党技能「温和路线」
    if (this.sprint) r *= 2;
    return Math.round(r);
  }

  // ---------- 选区操作 ----------
  stateLevel(st, delta, filter) {
    this.board.filter(c => c.type === 'seat' && c.state === st && c.owner != null && (!filter || filter(this.player(c.owner)))).forEach(c => {
      const nl = Math.max(1, Math.min(3, c.level + delta));
      if (nl !== c.level) { c.level = nl; this.logs.push(`　└ ${c.name}（${this.player(c.owner).name}）${delta > 0 ? '升' : '降'}至${nl}级`); }
    });
  }
  transferSeat(cell, to) {
    const from = cell.owner != null ? this.player(cell.owner) : null;
    cell.owner = to.id; cell.invested = {};
    this.logs.push(`🗳️ ${cell.name} 由 ${from ? from.name : '无主'} 转归 ${to.name}`);
  }
  releaseSeat(cell, refund) {
    const owner = this.player(cell.owner);
    if (refund) VT.forEach(t => cell.invested[t] && this.v(owner, t, cell.invested[t]));
    this.logs.push(`🏚️ ${owner.name} 失去 ${cell.name}，选区归零重选`);
    cell.owner = null; cell.level = 0; cell.invested = {};
    if (this.settings.byElection && !this.vacant.some(x => x.i === cell.i)) this.vacant.push({ i: cell.i, ex: owner.id });
  }

  // ---------- 联盟与公开规则 ----------
  banned(pa, pb) { return this.bans.some(b => b.active && ((b.a === pa && b.b === pb) || (b.a === pb && b.b === pa))); }
  canJoin(p, cid) {
    for (const m of this.membersOf(cid)) if (m !== p && this.banned(p.party, m.party)) return { ok: false, reason: `公开规则：${PARTIES[p.party].name}不能与${PARTIES[m.party].name}结盟` };
    return { ok: true };
  }
  canPair(p, q) { return !this.banned(p.party, q.party); }
  liftBan(a, b) {
    this.bans.forEach(x => { if (x.active && ((x.a === a && x.b === b) || (x.a === b && x.b === a))) { x.active = false; this.logs.push(`📜 公开规则解除：${x.text}`); } });
  }
  liftBansOf(pid) {
    this.bans.forEach(x => { if (x.active && (x.a === pid || x.b === pid)) { x.active = false; this.logs.push(`📜 公开规则解除：${x.text}`); } });
  }
  // forced：被事件逼着离开，不算跳槽
  leaveCoalition(p, announce = true, forced = false) {
    const cid = p.coal; if (!cid) return;
    const c = this.coal(cid);
    const hop = HOP_PENALTY && !forced && this.membersOf(cid).length >= 2;
    p.coal = null;
    if (c.pm === p.id) c.pm = null;
    if (c.dpm === p.id) c.dpm = null;
    if (announce) this.logs.push(`🚪 ${p.name} 退出${c.name}`);
    if (!this.membersOf(cid).length) this.coalitions = this.coalitions.filter(x => x.id !== cid);
    if (hop) this.hopPenalty(p);
  }
  // 跳槽代价：主动退出两党以上的联盟，失去等级最低的一个选区（没有选区就不罚）
  hopCost(p) { return HOP_PENALTY && p.coal && this.membersOf(p.coal).length >= 2 ? this.seatsOf(p).sort((a, b) => a.level - b.level || a.i - b.i)[0] || null : null; }
  hopPenalty(p) {
    const cell = this.seatsOf(p).sort((a, b) => a.level - b.level || a.i - b.i)[0];
    if (!cell) return;
    this.logs.push(`🐸 跳槽代价：${p.name} 退出联盟，${cell.name} 的选民不买账`);
    this.releaseSeat(cell, false);
  }
  joinCoalition(p, cid) {
    if (p.coal === cid) return;
    this.leaveCoalition(p, true);
    p.coal = cid;
    this.logs.push(`🤝 ${p.name} 加入${this.coal(cid).name}`);
  }
  createCoalition(name, members) {
    const id = 'C' + (++this.coalSeq);
    const palette = ['#7048e8', '#d6336c', '#2b8a3e', '#e67700', '#1098ad', '#5c7cfa'];
    this.coalitions.push({ id, name, color: palette[this.coalSeq % palette.length], pm: null, dpm: null });
    members.forEach(p => { this.leaveCoalition(p, true); p.coal = id; });
    this.logs.push(`🆕 ${members.map(p => p.name).join('、')} 组成「${name}」`);
    return id;
  }

  // ---------- 选择（人类走界面，电脑走AI） ----------
  async chooseEnemy(u, title, exclude = []) {
    const c = this.players.filter(p => this.isEnemy(u, p) && !exclude.includes(p));
    if (!c.length) { this.log('（没有可选择的敌对玩家）'); return null; }
    if (u.isAI) return AI.pickEnemy(this, u, c);
    return this.ui.choose(title, c.map(p => ({ label: `${p.name}（${this.seatsOf(p).length}席）`, value: p })), { cancel: '取消' });
  }
  async chooseCell(u, cells, title) {
    if (!cells.length) { this.log('（没有符合条件的选区）'); return null; }
    if (u.isAI) return AI.pickCell(this, u, cells);
    return this.ui.choose(title, cells.map(c => ({ label: `${c.name}（${c.state}·${c.level}级${c.owner != null ? '·' + this.player(c.owner).name : ''}）`, value: c })), { cancel: '取消' });
  }
  async chooseType(u, title) {
    if (u.isAI) return AI.pickType(this, u);
    return (await this.ui.choose(title, VT.map(t => ({ label: VT_NAME[t], value: t })))) || 'W';
  }
  async ask(p, kind, ctx, text) {
    if (p.isAI) { await sleep(this.pace() / 2); return AI.approve(this, p, kind, ctx); }
    return this.ui.confirm(`请【${p.name}】决定`, text);
  }
  // 被针对时：可用「操控媒体」抵消。返回 true 表示效果照常生效
  async harm(target, src, info = {}) {
    const i = target.cards.indexOf('media');
    if (i < 0) return true;
    const use = target.isAI ? AI.useMedia(this, target, src, info) : await this.ui.confirm(`请【${target.name}】决定`, `你成为「${src}」的目标。是否打出「操控媒体」抵消？`);
    if (!use) return true;
    target.cards.splice(i, 1);
    this.log(`📺 ${target.name} 打出「操控媒体」，抵消了「${src}」！`);
    return false;
  }
  // 自家选区被抢时：可用「反跳槽法」抵消。返回 true 表示照常进行
  async protectSeat(owner, cell, src) {
    const i = owner.cards.indexOf('antihop');
    if (i < 0) return true;
    const use = owner.isAI ? true : await this.ui.confirm(`请【${owner.name}】决定`, `「${src}」要抢走你的 ${cell.name}。是否打出「反跳槽法」抵消？`, '打出', '不用');
    if (!use) return true;
    owner.cards.splice(i, 1);
    this.log(`🛡️ ${owner.name} 打出「反跳槽法」，${cell.name} 保住了！（抵消「${src}」）`);
    this.cast('card', `${owner.name} 打出「反跳槽法」`, `${cell.name} 保住了，抵消「${src}」`, owner);
    return false;
  }
  async jail(p, n, src, by = null, noBlock = false) {
    if (!noBlock) {
      const i = p.cards.indexOf('pardon');
      if (i >= 0) {
        const use = p.isAI ? true : await this.ui.confirm(`请【${p.name}】决定`, `「${src}」要把你关进监狱。是否打出「元首特赦」免死金牌？`);
        if (use) { p.cards.splice(i, 1); this.log(`👑 ${p.name} 获元首特赦，免于入狱！`); return; }
      }
      if (!(await this.harm(p, src))) return;
    }
    if (this.hiddenPassive(p, 'jailShort')) n = Math.max(1, n - 1);
    p.jail = n; p.pos = 12; this.count('jail', p); this.addStat('jail', p, 1);
    this.log(`🔒 ${p.name} 因「${src}」入狱 ${n} 回合`);
    this.cast('jail', `${p.name} 入狱 ${n} 回合`, `原因：${src}`, p);
    this.taunt(p, 'jail');
  }

  // ---------- 牌堆 ----------
  drawActionId() {
    if (!this.actionDeck.length) {
      ACTION_CARDS.filter(c => c.id !== 'report' || this.agent != null).forEach(c => { for (let k = 0; k < c.copies; k++) this.actionDeck.push(c.id); });
      shuffle(this.actionDeck);
    }
    return this.actionDeck.pop();
  }
  async drawAction(p) {
    const id = this.drawActionId();
    const card = CARD_BY_ID[id];
    if (id === 'intl') { this.log(`🌏 ${p.name} 抽到「国际事务」！`); await this.intl(p); return; }
    p.cards.push(id);
    this.log(`🃏 ${p.name} 获得行动卡「${card.name}」`);
    this.cast('chance', `${p.name} 抽到行动卡「${card.name}」`, card.desc, p);
    await this.ui.showCard(card, p);
  }
  async drawEvent(p) {
    if (this.sprint) return this.drawSprintEvent(p);
    if (!this.eventDeck.length) this.eventDeck = shuffle(EVENTS.map((e, i) => i));
    const ev = EVENTS[this.eventDeck.pop()];
    this.drawer = p;
    this.log(`📰 命运事件「${ev.name}」：${ev.text}`);
    this.cast('fate', `命运 · ${ev.name}`, ev.text, p);
    await this.ui.showEvent(ev, p, '命运');
    await ev.fx(this);
    this.flush();
  }
  async intl(p) {
    if (!this.intlDeck.length) this.intlDeck = shuffle(INTL_EVENTS.map((e, i) => i));
    const ev = INTL_EVENTS[this.intlDeck.pop()];
    this.drawer = p;
    this.log(`🌏 国际事务「${ev.name}」：${ev.text}`);
    this.cast('intl', `国际事务 · ${ev.name}`, ev.text, p);
    await this.ui.showEvent(ev, p, '国际事务');
    await ev.fx(this);
    this.flush();
  }

  // ---------- 行动卡使用 ----------
  cardUsableBy(p, id) {
    const c = CARD_BY_ID[id];
    return !c.parties || c.parties.includes(p.party);
  }
  async useCard(p, id) {
    const c = CARD_BY_ID[id];
    if (!c.use || !this.cardUsableBy(p, id)) return false;
    const i = p.cards.indexOf(id); if (i < 0) return false;
    p.cards.splice(i, 1);
    this.log(`🎴 ${p.name} 使用行动卡「${c.name}」：${c.desc}`);
    this.cast('card', `${p.name} 打出「${c.name}」`, c.desc, p);
    if (p.isAI) await this.ui.showCardUse(c, p);
    this.drawer = p;
    const ok = await c.use(this, p);
    if (!ok) { p.cards.push(id); this.log('　└ 取消使用'); } else { this.count('cards', p); this.addStat('cards', p, 1); }
    this.flush();
    return ok;
  }

  // ---------- 主流程 ----------
  // ---------- 存档 ----------
  // 存档总是在某位玩家的回合开始前取得，读档后从该回合继续
  snapshot() {
    return {
      v: 1, settings: this.settings,
      players: this.players.map(p => ({ party: p.party, name: p.name, isAI: p.isAI, votes: p.votes, cards: p.cards, pos: p.pos, jail: p.jail, nextDice: p.nextDice, coal: p.coal, flags: p.flags, items: p.items, promo: p.promo, skillUsed: !!p.skillUsed, halfRentUntil: p.halfRentUntil || 0, known: p.known || {}, exposed: p.exposed || [], pollBoost: !!p.pollBoost, pledge: p.pledge || null,
        hidden: p.hidden.map(r => HIDDEN_POOL[p.party].indexOf(r)) })),
      board: this.board.map(c => (c.type === 'seat' ? { o: c.owner, l: c.level, inv: c.invested, rq: c.req } : null)),
      coalitions: this.coalitions, bans: this.bans.map(b => b.active),
      turnIdx: this.turnIdx, round: this.round, parliamentClosed: this.parliamentClosed, rentFreeze: this.rentFreeze,
      hold: this.hold, logs: this.logs.slice(-150), actionDeck: this.actionDeck, eventDeck: this.eventDeck, intlDeck: this.intlDeck,
      coalSeq: this.coalSeq, dice: this.dice, flag: this.flag, traps: this.traps, sprint: this.sprint, sprintDeck: this.sprintDeck,
      stats: this.stats, tradeRound: this.tradeRound, agent: this.agent, tally: this.tally, history: this.history, vacant: this.vacant, scenario: this.scenario,
    };
  }
  static fromSnapshot(s, ui) {
    const g = new Game({ players: s.players.map(p => ({ party: p.party, name: p.name, isAI: p.isAI })), settings: s.settings, ordered: true, scenario: s.scenario || null }, ui);
    g.players.forEach((p, i) => {
      const d = s.players[i];
      Object.assign(p, { votes: { ...d.votes }, cards: [...d.cards], pos: d.pos, jail: d.jail, nextDice: d.nextDice, coal: d.coal, flags: d.flags || 0, items: [...(d.items || [])], promo: !!d.promo, skillUsed: !!d.skillUsed, halfRentUntil: d.halfRentUntil || 0, known: JSON.parse(JSON.stringify(d.known || {})), exposed: [...(d.exposed || [])], pollBoost: !!d.pollBoost, pledge: d.pledge || null });
      p.hidden = d.hidden.map(k => HIDDEN_POOL[p.party][k]).filter(Boolean);
    });
    s.board.forEach((b, i) => { if (b) Object.assign(g.board[i], { owner: b.o, level: b.l, invested: { ...b.inv } }, b.rq ? { req: { ...b.rq } } : {}); });
    g.coalitions = s.coalitions.map(c => ({ ...c }));
    g.bans.forEach((b, i) => { b.active = s.bans[i]; });
    Object.assign(g, { turnIdx: s.turnIdx, round: s.round, parliamentClosed: s.parliamentClosed, rentFreeze: s.rentFreeze, hold: { ...s.hold },
      logs: [...s.logs], actionDeck: [...s.actionDeck], eventDeck: [...s.eventDeck], intlDeck: [...s.intlDeck], coalSeq: s.coalSeq, dice: [...s.dice] });
    Object.assign(g, { flag: s.flag ?? null, traps: { ...(s.traps || {}) }, sprint: !!s.sprint, sprintDeck: [...(s.sprintDeck || [])] });
    g.stats = { ...Game.newStats(), ...(s.stats ? JSON.parse(JSON.stringify(s.stats)) : {}) }; g.tradeRound = s.tradeRound ?? null;
    if (s.agent !== undefined) g.agent = s.agent;
    if (s.tally) g.tally = { ...Game.newTally(), ...JSON.parse(JSON.stringify(s.tally)) };
    g.history = (s.history || []).map(h => ({ r: h.r, s: [...h.s] }));
    g.vacant = (s.vacant || []).map(x => ({ ...x })); g.stGov = g.calcStates();
    g.turnStart = g.logs.length; g.resumed = true;
    return g;
  }

  async start() {
    if (this.resumed) this.log(`📂 读取存档，从「${this.current.name}」的回合继续。`);
    else {
      this.log('🇲🇾 大选开始！各党从起点出发。');
      this.history.push({ r: 0, s: this.players.map(() => 0) });
      if (this.drawLots) {
        this.log(`🎋 抽签决定出手顺序：${this.players.map((p, k) => `${k + 1}. ${p.name}`).join('　')}`);
        this.cast('info', '抽签决定出手顺序', this.players.map((p, k) => `${k + 1}. ${p.short}`).join('  '), null);
        if (this.ui.lottery) await this.ui.lottery(this);
      }
      if (this.settings.flags) this.placeFlag(true);
      this.scheduleTrade();
      await this.ui.revealSecrets(this);
      if (this.scenario && this.ui.scenarioIntro) await this.ui.scenarioIntro(this);
      await this.choosePledges();
      await this.negotiation(false);
    }
    while (!this.over) {
      await this.byElections();
      this.lastSnap = this.snapshot();
      this.ui.autosave(this);
      await this.turn(this.current);
      if (this.over) break;
      await this.byElections();
      if (this.current.isAI) { // 留时间看清电脑的操作
        if (this.ui.stepMode()) await this.ui.waitContinue(this);
        else await sleep(this.pace() * 0.8);
      }
      this.turnIdx = (this.turnIdx + 1) % this.players.length;
      if (this.turnIdx === 0) await this.endRound();
    }
  }

  async turn(p) {
    this.turnStart = this.logs.length; this.landed = null;
    this.ui.render(this);
    this.log(`—— ${p.name} 的回合 ——`);
    if (p.jail > 0) {
      const stay = await this.jailTurn(p);
      if (stay) return;
    }
    for (let extra = 0; ; extra++) {
      // 掷骰前：使用行动卡与道具，并选择普通骰或专属骰
      let choice = 'normal';
      if (p.isAI) { await sleep(this.pace() * 0.5); await AI.preRoll(this, p); choice = AI.chooseDice(this, p); }
      else choice = await this.ui.waitRoll(this, p) || 'normal';
      if (this.over || p.jail > 0) return;
      if (p.skipRoll) { p.skipRoll = false; this.flush(); break; }   // 包机：已经飞到目的地并结算
      let steps;
      if (p.fixedSteps) {
        steps = p.fixedSteps; p.fixedSteps = 0; this.dice = [steps]; this.diceParty = -1;
        this.log(`🎯 ${p.name} 用精准民调，走 ${steps} 步`);
      } else {
        const n = (p.nextDice || 3) + (p.extraDice || 0); p.nextDice = 0; p.extraDice = 0;
        this.dice = Array.from({ length: n }, () => rnd(6) + 1); this.diceParty = -1;
        const pd = PARTY_DICE[p.party];
        if (choice === 'party' && pd) { this.dice[0] = pd.faces[rnd(6)]; this.diceParty = 0; }
        steps = this.dice.reduce((a, b) => a + b, 0);
        if (this.ui.rollDice) await this.ui.rollDice(this, !p.isAI && this.settings.manualDice);
        this.log(`🎲 ${p.name} 掷出 ${this.dice.join('+')} = ${steps}${this.diceParty === 0 ? `（第一颗为「${pd.name}」）` : ''}`);
        const bonus = this.diceParty === 0 && pd.bonus && pd.bonus[this.dice[0]];
        if (bonus) { Object.entries(bonus).forEach(([t, a]) => this.v(p, t, a)); this.log(`　· ${pd.name}掷出 ${this.dice[0]}：额外获得选票`); this.flush(); }
      }
      if (p.isAI) await sleep(this.pace() / 4);
      await this.moveSteps(p, steps);
      await this.land(p);
      this.flush();
      // 三颗骰子点数相同：多掷一次（每回合最多加掷两次）
      const triple = this.dice.length === 3 && this.dice.every(d => d === this.dice[0]);
      if (!triple || this.over || p.jail > 0 || extra >= 2) break;
      this.log(`🎯 三同骰（${this.dice.join('·')}）！${p.name} 再掷一次`);
      this.cast('dice', `三同骰！${p.name} 再掷一次`, `掷出 ${this.dice.join(' · ')}`, p);
      if (p.isAI) await sleep(this.pace() * 0.6);
    }
  }

  async jailTurn(p) {
    if (!p.isAI) this.tip('jail');
    const opts = [];
    if (p.party === 'PKR' && this.canSkill(p)) opts.push({ label: `发动政党技能「${PARTY_SKILLS[p.party].name}」：${PARTY_SKILLS[p.party].desc}`, value: 'skill' });
    if (p.cards.includes('pardon')) opts.push({ label: '打出「元首特赦」立即出狱', value: 'pardon' });
    if (this.totalVotes(p) >= 25) opts.push({ label: '支付25千选票保释（任意类型）', value: 'bail' });
    opts.push({ label: `继续坐牢（剩余${p.jail}回合）`, value: 'stay' });
    let c;
    if (p.isAI) { await sleep(this.pace() * 0.6); c = AI.jailChoice(this, p, opts.map(o => o.value)); }
    else c = await this.ui.choose(`${p.name} 身陷囹圄`, opts);
    if (c === 'skill' && await this.useSkill(p) && p.jail === 0) return false;
    if (c === 'pardon') { p.cards.splice(p.cards.indexOf('pardon'), 1); p.jail = 0; this.log(`👑 ${p.name} 获元首特赦出狱`); return false; }
    if (c === 'bail') { this.payTo(p, null, 25, 'W'); p.jail = 0; this.log(`💸 ${p.name} 保释出狱`); this.flush(); return false; }
    p.jail--; this.log(`🔒 ${p.name} 坐牢中（剩余${p.jail}回合）`);
    return true;
  }

  async moveSteps(p, steps) {
    this.addStat('steps', p, steps); this.count('steps', p, steps);
    const delay = p.isAI ? (this.settings.fast ? 40 : Math.max(70, this.pace() / 7)) : 150;
    for (let k = 0; k < steps; k++) {
      p.pos = (p.pos + 1) % 50;
      if (p.pos === 0) await this.passGo(p);
      this.ui.render(this);
      await sleep(delay);
      if (p.pos === this.flag) {
        if (k < steps - 1) await this.flagPass(p);   // 经过：全员抢旗小游戏
        else await this.flagStop(p);                 // 正好停在旗上：直接获得买旗机会
      }
    }
  }
  async moveTo(p, pos, collectGo, doLand) {
    if (collectGo && pos < p.pos) await this.passGo(p);
    p.pos = pos;
    this.log(`➡️ ${p.name} 移动到 ${this.board[pos].name}`);
    if (pos === this.flag) await this.flagStop(p);
    if (doLand) await this.land(p);
  }
  async passGo(p) {
    const t = weightedType(PARTIES[p.party].base);
    const amt = 20 + rnd(16);
    this.log(`🏁 ${p.name} 经过起点：获得 ${amt} 千${VT_NAME[t]} + 10 千万能票`);
    this.v(p, t, amt); this.v(p, 'W', 10);
    const gb = this.hiddenPassive(p, 'goBonus');
    if (gb) this.v(p, gb.goBonus.t, gb.goBonus.n);
    this.flush();
    await this.drawAction(p);
  }

  async land(p) {
    const cell = this.board[p.pos];
    this.landed = p.pos;
    this.log(`📍 ${p.name} 停在 ${cell.name}${cell.type === 'seat' ? '（' + cell.state + '）' : ''}`);
    const trap = this.traps[p.pos];
    if (trap != null && trap !== p.id && this.isEnemy(p, this.player(trap))) {
      const o = this.player(trap); delete this.traps[p.pos];
      const paid = this.payTo(p, o, 15, null);
      this.log(`🚧 ${p.name} 撞上 ${o.name} 的路障，付 ${paid} 千票`);
      this.cast('item', `${p.name} 撞上路障`, `${o.name} 的路障生效，收取 ${paid} 千票`, o);
      this.flush();
    }
    switch (cell.type) {
      case 'shop': await this.shop(p); break;
      case 'seat': await this.landSeat(p, cell); break;
      case 'chance': await this.drawAction(p); break;
      case 'fate': await this.drawEvent(p); break;
      case 'intl': this.log(`🌏 ${p.name} 来到国际事务格`); await this.intl(p); break;
      case 'reward': case 'penalty': {
        if (cell.spin) { await this.spinCell(p, cell); break; }
        if (cell.type === 'penalty') {
          const t = this.maxType(p), a = 10 + rnd(11);
          this.log(`⚠️ ${cell.name}：${p.name} 失去 ${a} 千${VT_NAME[t]}`); this.v(p, t, -a);
        } else {
          const t = weightedType(PARTIES[p.party].base), a = 15 + rnd(16);
          this.log(`🎉 ${cell.name}：${p.name} 获得 ${a} 千${VT_NAME[t]}`); this.v(p, t, a);
        }
        break;
      }
      case 'jail': {
        this.log(`🏢 ${p.name} 探访监狱`);
        if (this.settings.jailFee) {
          for (const q of this.players.filter(q => q !== p && q.jail > 0)) {
            if (this.isAlly(p, q)) { q.jail = 0; this.log(`🔓 ${p.name} 解救了盟友 ${q.name}！`); }
            else { this.payTo(p, q, 5, 'W'); this.log(`　└ ${p.name} 向狱中的 ${q.name} 支付5千选票（同情票）`); }
          }
        }
        break;
      }
      case 'palace': {
        const enemies = this.players.filter(q => q !== p && q.pos === 37 && q.jail === 0 && this.isEnemy(p, q));
        if (enemies.length) { this.log(`👑 ${p.name} 觐见时遇上 ${enemies.map(q => q.name).join('、')}，打扰觐见，罚10千万能票`); this.v(p, 'W', -10); }
        else {
          this.log(`👑 ${p.name} 觐见最高元首，获得20千万能票`); this.v(p, 'W', 20);
          if (Math.random() < 0.2) { p.cards.push('pardon'); this.log(`　└ 并获赐「元首特赦」卡！`); }
        }
        break;
      }
      default: break;
    }
    this.flush();
  }

  async landSeat(p, cell) {
    if (!p.isAI) this.tip('seat');
    if (cell.owner == null) {
      const req = this.seatReq(p, cell);
      if (!this.canAffordReq(p, req)) { this.log(`${p.name} 来到 ${cell.name}，但选票不足以竞选`); return; }
      const want = p.isAI ? AI.decideBuy(this, p, cell, req) : await this.ui.confirm(`竞选 ${cell.name}（${cell.state}）？`,
        `所需：${fmtReq(req)}（不足部分以万能票补上）<br>你目前：${fmtVotes(p.votes)}`);
      if (want) {
        cell.invested = this.payReq(p, req); cell.owner = p.id; cell.level = 1; this.addStat('won', p, 1);
        if (this.ui.fx) this.ui.fx('won', cell, p);
        this.log(`🗳️ ${p.name} 赢得 ${cell.name}！`);
        this.taunt(p, 'winSeat');
        this.cast('seat', `${p.name} 赢得 ${cell.name}`, `${cell.state} · 投入 ${fmtReq(req)}`, p);
      }
      return;
    }
    const owner = this.player(cell.owner);
    if (owner === p) {
      if (cell.level >= 3) { this.log(`${p.name} 视察自己的选区 ${cell.name}（已满级）`); return; }
      const cost = this.upgradeCost(cell);
      if (this.totalVotes(p) < cost) return;
      const want = p.isAI ? AI.decideUpgrade(this, p, cell, cost) : await this.ui.confirm(`升级 ${cell.name}？`,
        `花费 ${cost} 千选票（优先${VT_NAME[this.domType(cell)]}，再用万能票）将选区升至 ${cell.level + 1} 级。<br>收取选票：${this.rentPreview(cell, cell.level)} → ${this.rentPreview(cell, cell.level + 1)}`);
      if (want) {
        const before = { ...p.votes };
        this.payTo(p, null, cost, this.domType(cell));
        VT.forEach(t => { const d = before[t] - p.votes[t]; if (d > 0) cell.invested[t] = (cell.invested[t] || 0) + d; });
        cell.level++; this.addStat('up', p, 1);
        if (this.ui.fx) this.ui.fx('up', cell, p);
        this.log(`⬆️ ${p.name} 把 ${cell.name} 升至 ${cell.level} 级`);
        this.cast('seat', `${p.name} 把 ${cell.name} 升至 ${cell.level} 级`, `收取选票提高到 ${this.rentPreview(cell, cell.level)} 千`, p);
      }
      return;
    }
    // 他人选区
    let rent = this.rentOf(cell, p);
    if (rent > 0 && owner.promo) { rent *= 2; owner.promo = false; this.log(`📢 ${owner.name} 的「双倍宣传」生效，收取选票翻倍！`); }
    if (rent <= 0) { this.log(`${p.name} 途经 ${cell.name}（${owner.name}），免收选票`); return; }
    const paid = this.payTo(p, owner, rent, this.domType(cell));
    this.addStat('paid', p, paid); this.addStat('got', owner, paid); this.count('paid', p, paid); this.count('got', owner, paid);
    if (this.ui.sfx) this.ui.sfx('coin');
    this.taunt(p, 'payRent'); this.taunt(owner, 'getRent');
    this.log(`💰 ${p.name} 在 ${cell.name} 向 ${owner.name} 缴付 ${paid} 千选票${this.isAlly(p, owner) ? '（友党价）' : ''}`);
    if (paid < rent) {
      const mine = this.seatsOf(p).sort((a, b) => a.total * a.level - b.total * b.level);
      if (mine.length) { this.log(`😵 ${p.name} 选票不足！`); this.releaseSeat(mine[0], false); }
    }
    this.flush();
    await this.maybeDuel(p, owner, cell);
  }

  // ---------- 选区决斗 ----------
  async maybeDuel(p, owner, cell) {
    if (!this.settings.duel || !this.isEnemy(p, owner) || cell.owner !== owner.id || cell.level >= 3) return;
    const fee = Math.ceil(cell.total * 0.1);
    if (this.totalVotes(p) < fee) return;
    const want = p.isAI ? AI.decideDuel(this, p, owner, cell, fee)
      : await this.ui.confirm(`向 ${owner.name} 发起选区决斗？`,
        `挑战 <b>${cell.name}</b>（${cell.state}·${cell.level}级）。先付挑战费 ${fee} 千票给 ${owner.name}。<br>
         决斗结果三选一：<b>归你</b>（选区转到你名下，降为1级）/ <b>重选</b>（选区归零，对方拿回当初投入的选票）/ <b>保留</b>（对方保住选区）。<br>
         3级选区是铁票区，不能挑战。`, '发起决斗', '算了');
    if (!want) return;
    if (!(await this.protectSeat(owner, cell, '选区决斗'))) return;
    this.payTo(p, owner, fee, null);
    const game = DUELS[rnd(DUELS.length)];
    this.log(`⚔️ ${p.name} 付 ${fee} 千票向 ${owner.name} 下战书，争夺 ${cell.name}！决斗项目：${game.name}`);
    this.flush();
    const r = await game.play(this, p, owner, cell);
    const verdict = { take: `🏆 ${cell.name} 归 ${p.name}！`, reset: `🔄 ${cell.name} 归零重选，${owner.name} 拿回投入的选票`, keep: `🛡️ ${owner.name} 保住了 ${cell.name}` }[r.result];
    r.lines.forEach(l => this.logs.push('　· ' + l));
    this.log(verdict);
    this.cast('duel', `决斗 · ${p.name} vs ${owner.name}`, `${game.name}：${verdict}`, p);
    if (r.result === 'keep') { this.taunt(owner, 'duelWin'); this.taunt(p, 'duelLose'); } else { this.taunt(p, 'duelWin'); this.taunt(owner, 'duelLose'); }
    this.count('duel', r.result === 'take' ? p : r.result === 'keep' ? owner : null);
    if (r.result !== 'keep') this.addStat('duel', p, 1);
    if (r.result === 'take') { this.transferSeat(cell, p); cell.level = 1; this.addStat('won', p, 1); if (this.ui.fx) this.ui.fx('won', cell, p); }
    else if (r.result === 'reset') this.releaseSeat(cell, true);
    this.flush();
    await this.ui.showDuel(this, p, owner, cell, game, r, verdict);
  }
  // 决斗中的选择：人类弹窗，电脑随机
  async duelPick(p, title, options) {
    if (p.isAI) { await sleep(this.pace() / 3); return options[rnd(options.length)].value; }
    return this.ui.choose(title, options);
  }
  // 转盘格：先决定结果，再由界面播放转盘动画
  async spinCell(p, cell) {
    const segs = SPINS[cell.type];
    const idx = rnd(segs.length);
    if (this.ui.spin) await this.ui.spin(this, p, cell, segs, idx);
    const others = this.players.filter(q => q !== p);
    const detail = segs[idx].run(this, p, others);
    this.log(`🎡 ${cell.name}转盘：${p.name} 转到「${segs[idx].label}」`);
    this.logs.push('　· ' + detail);
    this.cast('spin', `${cell.name}转盘：${p.name} 转到第${idx + 1}格`, `${segs[idx].label}。结果：${detail}`, p);
  }
  // ---------- 政党专属技能（一局一次） ----------
  canSkill(p) { const sk = PARTY_SKILLS[p.party]; return !!(this.settings.skills && sk && !p.skillUsed && sk.ready(this, p)); }
  async useSkill(p) {
    if (!this.canSkill(p)) return false;
    const sk = PARTY_SKILLS[p.party];
    this.drawer = p;
    const at = this.logs.length;
    const ok = await sk.use(this, p);
    if (!ok) { this.flush(); return false; }
    p.skillUsed = true;
    this.logs.splice(at, 0, `⚡ ${p.name} 发动政党技能「${sk.name}」：${sk.desc}`);   // 放在技能效果的明细前面
    this.cast('skill', `${p.name} 发动「${sk.icon} ${sk.name}」`, sk.desc, p);
    this.flush();
    return true;
  }

  // ---------- 民心旗 ----------
  // first：开局第一面旗不放在 1–12 号格，免得先手玩家一步就拿到
  placeFlag(first = false) {
    const cand = this.board.filter(c => ![0, 12, 25, 37].includes(c.i) && c.i !== this.flag && !this.players.some(p => p.pos === c.i) && !(first && c.i <= 12));
    this.flag = cand[rnd(cand.length)].i;
    this.log(`🚩 民心旗插到了 ${this.board[this.flag].name}（${this.flag}号格）`);
  }
  async flagStop(p) {
    if (!this.settings.flags || this.flag == null || p.pos !== this.flag) return;
    this.log(`🚩 ${p.name} 正好停在民心旗上，获得买旗机会`);
    await this.flagOffer(p);
  }
  // 经过民心旗：全员抢旗小游戏，经过者成绩加成 FLAG_RACE_BONUS、平手算赢；冠军获得买旗机会
  async flagPass(p) {
    if (!this.settings.flags || this.flag == null) return;
    const mg = MINIGAMES[rnd(MINIGAMES.length)];
    const ctx = { mg, mode: 'flag', passer: p, modeName: `抢旗赛（${p.name} 经过民心旗）` };
    this.log(`🚩 ${p.name} 经过民心旗，触发抢旗赛「${mg.name}」！`);
    this.cast('flag', `抢旗赛「${mg.name}」`, `${p.name} 经过民心旗。冠军获得买旗机会；${p.name} 成绩加成 ${FLAG_RACE_BONUS * 100}%，平手算赢`, p);
    if (this.ui.miniIntro) await this.ui.miniIntro(this, ctx);
    const raw = {}, scores = {};
    for (const q of this.players) raw[q.id] = (!q.isAI && this.ui.miniPlay) ? await this.ui.miniPlay(this, ctx, q) : this.aiScore(mg, q);
    this.players.forEach(q => { scores[q.id] = q === p ? raw[q.id] * (mg.better === 'high' ? 1 + FLAG_RACE_BONUS : 1 - FLAG_RACE_BONUS) : raw[q.id]; });
    this.applyPollBoost(mg, scores);
    const val = id => (mg.better === 'high' ? scores[id] : -scores[id]);
    const best = Math.max(...this.players.map(q => val(q.id)));
    const top = this.players.filter(q => val(q.id) === best);
    const winner = top.includes(p) ? p : top[rnd(top.length)];
    ctx.winner = winner; ctx.raw = raw; this.count('mini', winner); this.addStat('mini', winner, 1);
    this.players.forEach(q => this.logs.push(`　· ${q.name}：${mg.fmt(scores[q.id])}${q === p ? '（含经过者加成）' : ''}${q === winner ? '　🏆' : ''}`));
    this.log(`🏆 抢旗赛冠军：${winner.name}`);
    this.taunt(winner, 'miniWin');
    if (this.ui.miniResult) await this.ui.miniResult(this, ctx, scores, {});
    await this.flagOffer(winner);
  }
  async flagOffer(p) {
    if (this.flag == null) return;
    if (!p.isAI) this.tip('flag');
    if (p.flags >= FLAG_MAX) { this.log(`🚩 ${p.name} 已有 ${FLAG_MAX} 面民心旗，不能再买`); return; }
    if (this.totalVotes(p) < FLAG_PRICE) { this.log(`🚩 ${p.name} 选票不足 ${FLAG_PRICE} 千，买不起民心旗`); return; }
    const want = p.isAI ? AI.decideFlag(this, p)
      : await this.ui.confirm(`🚩 民心旗 · 请【${p.name}】决定`, `花 ${FLAG_PRICE} 千选票（任意类型）买下一面民心旗？<br>每面民心旗在组阁时算 <b>+1 席</b>，每党最多 ${FLAG_MAX} 面。你现有 ${p.flags} 面。`, '买下', '不买');
    if (!want) { this.log(`🚩 ${p.name} 没有买民心旗，旗子留在原地`); return; }
    this.payTo(p, null, FLAG_PRICE, 'W'); p.flags++; this.count('flags', p); this.addStat('flag', p, 1);
    this.log(`🚩 ${p.name} 买下民心旗！（共 ${p.flags} 面，组阁时 +${p.flags} 席）`);
    this.cast('flag', `${p.name} 买下民心旗`, `组阁时 +1 席 · 现有 ${p.flags} 面`, p);
    this.taunt(p, 'flag');
    if (this.ui.fx) this.ui.fx('flag', this.board[this.flag], p);
    this.flag = null; this.log('🚩 民心旗已被买走，下一轮开始时会在新的地点出现');
    this.flush();
  }

  // ---------- 竞选总部与道具 ----------
  async shop(p) {
    this.log(`🏪 ${p.name} 来到竞选总部`);
    if (p.items.length >= ITEM_MAX) { this.log(`　· 道具已满（${ITEM_MAX} 件）`); return; }
    const id = p.isAI ? AI.shopPick(this, p) : await this.ui.shop(this, p);
    const it = id && ITEM_BY_ID[id];
    if (!it || this.totalVotes(p) < it.price) { this.log(`　· ${p.name} 没有购买`); return; }
    this.payTo(p, null, it.price, 'W'); p.items.push(id);
    this.log(`🛍️ ${p.name} 花 ${it.price} 千票买了「${it.name}」`);
    this.cast('shop', `${p.name} 在竞选总部买了「${it.name}」`, it.desc, p);
    this.flush();
  }
  cellLabel(c) {
    const o = c.type === 'seat' && c.owner != null ? this.player(c.owner).name : null;
    return `${c.i}号 ${c.name}${c.type === 'seat' ? `（${c.state}·${o || '无主'}）` : ''}${c.i === this.flag ? ' 🚩民心旗' : ''}`;
  }
  async useItem(p, id) {
    const i = p.items.indexOf(id); if (i < 0) return false;
    const it = ITEM_BY_ID[id];
    let target = null;
    if (id === 'poll') {
      target = p.isAI ? AI.pollSteps(this, p) : await this.ui.choose('🎯 精准民调：这回合走几步？', Array.from({ length: 12 }, (_, k) => ({ label: `${k + 1} 步 → ${this.cellLabel(this.board[(p.pos + k + 1) % 50])}`, value: k + 1 })), { cancel: '取消' });
      if (!target) return false;
    }
    if (id === 'jet' || id === 'block') {
      const cells = this.board.filter(c => c.i !== p.pos && (id === 'block' || c.type !== 'jail'));
      target = p.isAI ? (id === 'jet' ? AI.jetTarget(this, p) : AI.blockTarget(this, p))
        : await this.ui.choose(id === 'jet' ? '✈️ 包机：飞去哪一格？' : '🚧 路障：放在哪一格？', cells.map(c => ({ label: this.cellLabel(c), value: c })), { cancel: '取消' });
      if (!target) return false;
    }
    p.items.splice(i, 1);
    this.log(`${it.icon} ${p.name} 使用道具「${it.name}」`);
    this.cast('item', `${p.name} 使用「${it.name}」`, it.desc, p);
    if (id === 'bus') p.extraDice = (p.extraDice || 0) + 1;
    if (id === 'poll') p.fixedSteps = target;
    if (id === 'promo') p.promo = true;
    if (id === 'block') { this.traps[target.i] = p.id; this.log(`🚧 ${p.name} 在 ${target.name} 放了路障`); }
    if (id === 'jet') { p.skipRoll = true; this.ui.render(this); await this.moveTo(p, target.i, false, true); }
    this.flush();
    return true;
  }

  // ---------- 最后冲刺 ----------
  async checkSprint() {
    if (!this.settings.sprint || this.sprint) return;
    const u = this.units()[0], need = this.threshold(), d = this.settings.doomRounds;
    const close = u && u.seats >= need - 3;
    if (!close && !(d && this.lap >= d)) return;
    this.sprint = true;
    this.tip('sprint');
    const why = close ? `${u.name} 已有 ${u.seats} 席，离${this.needWord()}只差 ${Math.max(0, need - u.seats)} 席` : `已到第 ${this.lap} 轮，国家灭亡在即`;
    this.log(`🔥 投票日倒数开始！${why}`);
    this.cast('sprint', '投票日倒数开始！', `${why}。收取选票翻倍，命运格改为冲刺事件。`, null);
    const viewer = this.players.find(q => !q.isAI) || this.players[0];
    await this.ui.showEvent({ name: '🔥 投票日倒数', bg: why + '。', text: '从现在起：选区收取的选票翻倍；命运格改为冲刺事件；每回合结束时，选票最少的政党获得 15 千万能票同情票；小游戏奖励翻倍。' }, viewer, '最后冲刺');
  }
  async drawSprintEvent(p) {
    if (!this.sprintDeck.length) this.sprintDeck = shuffle(SPRINT_EVENTS.map((e, i) => i));
    const ev = SPRINT_EVENTS[this.sprintDeck.pop()];
    this.drawer = p;
    this.log(`🔥 冲刺事件「${ev.name}」：${ev.text}`);
    this.cast('sprint', `冲刺事件 · ${ev.name}`, ev.text, p);
    await this.ui.showEvent(ev, p, '冲刺事件');
    await ev.fx(this);
    this.flush();
  }

  // ---------- 回合末小游戏 ----------
  async miniGame() {
    const mg = MINIGAMES[rnd(MINIGAMES.length)];
    const ps = this.players, units = this.units().filter(u => u.members.length);
    const r = Math.random();
    let mode = 'ffa';
    if (ps.length >= 3 && r < 0.3 && units.length >= 2) mode = 'team';
    else if (ps.length >= 3 && r < 0.5) mode = 'solo';
    const solo = mode === 'solo' ? [...ps].sort((a, b) => this.effSeats(b) - this.effSeats(a) || this.totalVotes(b) - this.totalVotes(a))[0] : null;
    const ctx = { mg, mode, solo, units: mode === 'team' ? units : null, modeName: { ffa: '全员混战', team: '联盟对抗', solo: `1 对全体（${solo ? solo.name : ''} 被围攻）` }[mode] };
    this.log(`🎮 回合末小游戏「${mg.name}」· ${ctx.modeName}`);
    this.cast('mini', `小游戏「${mg.name}」`, `${ctx.modeName}：${mg.rule}`, null);
    if (this.ui.miniIntro) await this.ui.miniIntro(this, ctx);
    const scores = {};
    for (const p of ps) scores[p.id] = (!p.isAI && this.ui.miniPlay) ? await this.ui.miniPlay(this, ctx, p) : this.aiScore(mg, p);
    this.applyPollBoost(mg, scores);
    const val = id => (mg.better === 'high' ? scores[id] : -scores[id]);
    const mult = this.sprint ? 2 : 1, reward = {};
    let summary = '';
    if (mode === 'ffa') {
      const order = [...ps].sort((a, b) => val(b.id) - val(a.id));
      [15, 8, 4].forEach((a, k) => { if (order[k]) reward[order[k].id] = a * mult; });
      summary = `冠军 ${order[0].name}`; this.count('mini', order[0]);
    } else if (mode === 'team') {
      const avg = u => u.members.reduce((s, m) => s + val(m.id), 0) / u.members.length;
      const best = [...units].sort((a, b) => avg(b) - avg(a))[0];
      best.members.forEach(m => { reward[m.id] = 10 * mult; this.count('mini', m); });
      summary = `${best.name} 获胜`;
    } else {
      const others = ps.filter(q => q !== solo);
      const oAvg = others.reduce((s, q) => s + val(q.id), 0) / others.length;
      if (val(solo.id) > oAvg) { reward[solo.id] = 20 * mult; this.count('mini', solo); summary = `${solo.name} 以一敌众获胜`; }
      else { others.forEach(q => { reward[q.id] = 6 * mult; }); summary = `围攻成功，${solo.name} 落败`; }
    }
    ps.forEach(p => this.logs.push(`　· ${p.name}：${mg.fmt(scores[p.id])}${reward[p.id] ? `　+${reward[p.id]}千万能票` : ''}`));
    Object.entries(reward).forEach(([id, a]) => { this.v(this.player(+id), 'W', a); this.addStat('mini', this.player(+id), 1); });
    this.log(`🏆 小游戏结果：${summary}`);
    this.cast('mini', `小游戏「${mg.name}」：${summary}`, Object.entries(reward).map(([id, a]) => `${this.player(+id).name} +${a}`).join('、'), null);
    Object.keys(reward).forEach(id => this.taunt(this.player(+id), 'miniWin'));
    if (this.ui.miniResult) await this.ui.miniResult(this, ctx, scores, reward);
    this.flush();
  }

  // 「民调造假」：下一场小游戏成绩加两成，用完即止
  applyPollBoost(mg, scores) {
    this.players.filter(q => q.pollBoost).forEach(q => {
      scores[q.id] = mg.better === 'high' ? scores[q.id] * 1.2 : scores[q.id] / 1.2;
      q.pollBoost = false;
      this.logs.push(`　· 📊 ${q.name} 的「民调造假」生效：成绩加两成`);
    });
  }

  // ---------- 政治交易时间 ----------
  // 每轮随机挑一个回合，在该回合结束时触发（第一轮避开第1回合）
  scheduleTrade() {
    const every = this.settings.negotiateEvery, first = (this.lap - 1) * every + 1;
    const from = this.lap === 1 && every > 1 ? first + 1 : first;
    this.tradeRound = from + rnd(first + every - from);
  }
  async tradeTime() {
    const ps = this.players;
    if (ps.length < 2) return;
    const a = ps[rnd(ps.length)];
    let b; do { b = ps[rnd(ps.length)]; } while (b === a);
    const kinds = TRADE_KINDS.filter(k => !k.ok || k.ok(this, a, b));
    const kind = kinds[rnd(kinds.length)];
    this.log(`🎰 政治交易时间！老虎机停在：${a.name} → ${kind.name} → ${b.name}`);
    if (this.ui.tradeSlot) await this.ui.tradeSlot(this, a, kind, b);
    const detail = kind.run(this, a, b);
    this.logs.push('　· ' + detail);
    this.cast('trade', `政治交易时间：${a.name} → ${kind.name} → ${b.name}`, detail, a);
    if (kind.id === 'gift') { this.taunt(a, 'tradeLose'); this.taunt(b, 'tradeGain'); }
    else { this.taunt(a, 'tradeSwap'); this.taunt(b, 'tradeSwap'); }
    this.flush();
  }

  // ---------- 反贪会特工 ----------
  // 每回合结束掷 1 颗骰子前进（冲刺阶段两次），停在有主选区就调查主人
  async agentTurn() {
    for (let k = 0; k < (this.sprint ? 2 : 1) && !this.over; k++) {
      const n = rnd(6) + 1;
      this.log(`🕵️ 反贪会特工掷出 ${n}`);
      for (let s = 0; s < n; s++) { this.agent = (this.agent + 1) % 50; this.ui.render(this); await sleep(this.settings.fast ? 50 : this.ui.humans && this.ui.humans().length ? 150 : 100); }
      const cell = this.board[this.agent];
      if (cell.type === 'seat' && cell.owner != null) await this.investigate(this.player(cell.owner), cell, '反贪会特工');
      else { this.log(`🕵️ 特工来到 ${cell.name}，没有调查对象`); this.cast('agent', `反贪会特工来到 ${cell.name}`, '这一格没有调查对象', null); }
    }
  }
  async investigate(p, cell, src) {
    const fine = AGENT_FINE[cell.level] || AGENT_FINE[1];
    this.log(`🕵️ 反贪会调查 ${p.name}（${cell.name}·${cell.level}级）`); this.count('agent', p);
    this.cast('agent', `反贪会调查 ${p.name}`, `${src}：${cell.name}（${cell.level}级）。配合调查交 ${fine} 千票，或赌一把：一半机会入狱 ${AGENT_JAIL} 回合`, p);
    if (p.jail > 0) { this.log(`　└ ${p.name} 已在狱中，调查暂缓`); return; }
    if (!(await this.harm(p, '反贪会调查', { fine }))) {
      this.agent = rnd(50); this.ui.render(this);
      this.log(`　└ 特工被甩到 ${this.board[this.agent].name}（${this.agent}号格）`);
      return;
    }
    if (!p.isAI) this.tip('agent');
    const can = this.totalVotes(p) >= fine;
    const choice = p.isAI ? AI.agentChoice(this, p, fine) : await this.ui.choose(`🕵️ 反贪会调查【${p.name}】`, [
      { label: `配合调查：交 ${fine} 千票${can ? '' : '（选票不足）'}`, value: 'pay', disabled: !can },
      { label: `赌一把：50% 没事，50% 入狱 ${AGENT_JAIL} 回合`, value: 'gamble' },
    ], { text: `特工停在你的选区 <b>${cell.name}</b>（${cell.level}级）。${p.cards.includes('pardon') ? '你有「元首特赦」，赌输了可以用它免于入狱。' : ''}` });
    if (choice === 'pay' && can) {
      this.payTo(p, null, fine, null);
      this.log(`　└ ${p.name} 配合调查，交出 ${fine} 千票`);
      this.cast('agent', `${p.name} 配合调查`, `交出 ${fine} 千票`, p);
      this.taunt(p, 'agentPay');
    } else if (Math.random() < 0.5) {
      this.log(`　└ ${p.name} 赌一把：查无实据，全身而退！`);
      this.cast('agent', `${p.name} 赌赢了`, '查无实据，全身而退', p);
      this.taunt(p, 'agentClear');
    } else {
      this.log(`　└ ${p.name} 赌一把：罪证确凿！`);
      const i = p.cards.indexOf('pardon');
      const use = i >= 0 && (p.isAI || await this.ui.confirm(`请【${p.name}】决定`, `反贪会要把你关进监狱 ${AGENT_JAIL} 回合。是否打出「元首特赦」免于入狱？`));
      if (use) { p.cards.splice(i, 1); this.log(`👑 ${p.name} 获元首特赦，免于入狱！`); }
      else await this.jail(p, AGENT_JAIL, '反贪会调查', null, true);
    }
    this.flush();
  }

  // ---------- 回合颁奖（每轮结束） ----------
  async lapAwards() {
    const list = !this.settings.awards ? [] : AWARDS.map(aw => {
      const m = this.stats[aw.stat];
      const best = Math.max(0, ...this.players.map(p => m[p.id] || 0));
      return { ...aw, value: best, winners: best > 0 ? this.players.filter(p => (m[p.id] || 0) === best) : [] };
    }).filter(aw => aw.winners.length);
    if (list.length) {
      this.log(`🏅 第 ${this.lap} 轮颁奖`);
      list.forEach(aw => {
        aw.winners.forEach(p => this.v(p, 'W', AWARD_PRIZE));
        this.logs.push(`　· ${aw.icon}「${aw.name}」${aw.winners.map(p => p.name).join('、')}（${aw.fmt(aw.value)}）+${AWARD_PRIZE}千万能票`);
      });
      this.cast('award', `第 ${this.lap} 轮颁奖`, list.map(aw => `${aw.name}：${aw.winners.map(p => p.name).join('、')}`).join('；'), null);
    }
    const pledges = this.settlePledges();
    if ((list.length || pledges.length) && this.ui.awards) await this.ui.awards(this, list, pledges);
    this.flush();
    this.stats = Game.newStats();
  }

  // ---------- 竞选宣言 ----------
  pledgeNeed(pl) { const k = pl.scale ? this.settings.negotiateEvery / 5 : 1; return Math.max(pl.max != null ? 0 : 1, Math.round((pl.max != null ? pl.max : pl.need) * k)); }
  pledgeText(pl) { return pl.text(this.pledgeNeed(pl)); }
  pledgeReward(pl) { return [pl.votes ? `${pl.votes} 千万能票` : '', pl.card ? `${pl.card} 张行动卡` : ''].filter(Boolean).join(' + '); }
  // 目前进度：{ now, need, ok, limit（true 表示「不能超过」类） }
  pledgeProgress(p) {
    const pl = PLEDGE_BY_ID[p.pledge]; if (!pl) return null;
    const now = (this.stats[pl.stat] || {})[p.id] || 0, need = this.pledgeNeed(pl), limit = pl.max != null;
    return { pl, now, need, limit, ok: limit ? now <= need : now >= need };
  }
  async choosePledges() {
    if (!this.settings.pledges) return;
    const pool = PLEDGES.filter(pl => !pl.on || pl.on(this.settings));
    for (const p of this.players) {
      const opts = shuffle([...pool]).slice(0, 3);
      const id = p.isAI || !this.ui.pledge ? AI.pickPledge(this, p, opts) : await this.ui.pledge(this, p, opts);
      p.pledge = id || opts[0].id;
      const pl = PLEDGE_BY_ID[p.pledge];
      this.logs.push(`📜 ${p.name} 的竞选宣言：${pl.icon}「${pl.name}」${this.pledgeText(pl)}`);
    }
    this.ui.render(this);
  }
  settlePledges() {
    if (!this.settings.pledges) return [];
    const out = [];
    this.players.forEach(p => {
      const pr = this.pledgeProgress(p); if (!pr) return;
      const { pl } = pr;
      if (pr.ok) {
        if (pl.votes) this.v(p, 'W', pl.votes);
        for (let k = 0; k < (pl.card || 0); k++) { let id; do { id = this.drawActionId(); } while (id === 'intl'); p.cards.push(id); }
        this.logs.push(`📜 ${p.name} 兑现宣言「${pl.name}」：获得 ${this.pledgeReward(pl)}`);
      } else {
        this.payTo(p, null, PLEDGE_FAIL, this.maxType(p));
        this.logs.push(`📜 ${p.name} 的宣言「${pl.name}」跳票：失去 ${PLEDGE_FAIL} 千票`);
      }
      this.count(pr.ok ? 'pledgeOk' : 'pledgeFail', p);
      out.push({ p, ...pr });
      p.pledge = null;
    });
    if (out.length) this.cast('award', '竞选宣言结算', out.map(x => `${x.p.short} ${x.ok ? '✅' : '❌'}`).join('  '), null);
    return out;
  }

  // ---------- 州政权 ----------
  calcStates() {
    const out = {};
    if (!this.settings.stateGov) return out;
    const n = {};
    this.board.forEach(c => { if (c.type === 'seat' && c.owner != null) { const k = c.state + '|' + c.owner; n[k] = (n[k] || 0) + 1; } });
    Object.entries(n).forEach(([k, v]) => { const [st, o] = k.split('|'); if (stateNeed(st) && v >= stateNeed(st)) out[st] = +o; });
    return out;
  }
  statesOf(p) { return Object.keys(this.stGov).filter(st => this.stGov[st] === p.id); }
  // 选区归属变动后核对州政权，有变化就公告（由 flush 调用）
  syncStates() {
    if (!this.settings.stateGov) return;
    const now = this.calcStates(), old = this.stGov;
    this.stGov = now;
    new Set([...Object.keys(old), ...Object.keys(now)]).forEach(st => {
      if (old[st] === now[st]) return;
      if (now[st] != null) {
        const p = this.player(now[st]);
        this.logs.push(`🏛️ ${p.name} 组成${st}州政府！${st}的选区收票 +${STATE_GOV_RENT * 100}%，每轮领 ${STATE_GOV_GRANT} 千州拨款`);
        this.cast('state', `${p.name} 执政${st}`, `拿下${st}过半选区：收票 +${STATE_GOV_RENT * 100}%，每轮领州拨款`, p);
        if (!p.isAI) this.tip('state');
        this.count('states', p);
      } else {
        const p = this.player(old[st]);
        this.logs.push(`🏚️ ${p.name} 的${st}州政府垮台`);
        this.cast('state', `${st}州政府垮台`, `${p.name} 在${st}的选区不再过半`, p);
      }
    });
  }
  stateGrants() {
    if (!this.settings.stateGov) return;
    this.players.forEach(p => {
      const sts = this.statesOf(p); if (!sts.length) return;
      this.v(p, 'W', STATE_GOV_GRANT * sts.length);
      this.logs.push(`🏛️ 州拨款：${p.name} 执政 ${sts.join('、')}，获得 ${STATE_GOV_GRANT * sts.length} 千万能票`);
    });
    this.flush();
  }

  // ---------- 补选竞标 ----------
  // 变回无主的选区由各党暗标：出价最高的拿下（1 级），照价付票；刚失去它的政党和坐牢的政党不能参加
  async byElections() {
    while (this.vacant.length && !this.over) {
      const { i, ex } = this.vacant.shift();
      const cell = this.board[i];
      if (cell.owner != null) continue;
      const min = Math.ceil(cell.total * BYE_MIN);
      const who = this.players.filter(p => p.id !== ex && p.jail === 0 && this.totalVotes(p) >= min);
      this.log(`📮 ${cell.name}（${cell.state}）举行补选，各党暗标（底价 ${min} 千票）`);
      if (!who.length) { this.log('　└ 没有政党出得起底价，选区保持无主'); continue; }
      if (who.some(p => !p.isAI)) this.tip('bye');
      const bids = {};
      for (const p of who) {
        const b = p.isAI || !this.ui.bid ? AI.bid(this, p, cell, min) : await this.ui.bid(this, p, cell, min);
        bids[p.id] = b >= min ? Math.min(Math.round(b), this.totalVotes(p)) : 0;
      }
      const top = Math.max(...Object.values(bids));
      const rows = who.map(p => ({ p, bid: bids[p.id] })).sort((a, b) => b.bid - a.bid);
      rows.forEach(r => this.logs.push(`　· ${r.p.name}：${r.bid ? r.bid + ' 千' : '不参加'}`));
      let winner = null;
      if (top > 0) {
        // 同价：选区较少的政党优先，再同就抽签
        const tied = shuffle(rows.filter(r => r.bid === top).map(r => r.p)).sort((a, b) => this.seatsOf(a).length - this.seatsOf(b).length);
        winner = tied[0];
        const before = { ...winner.votes };
        this.payTo(winner, null, top, this.domType(cell));
        cell.invested = {}; VT.forEach(t => { const d = before[t] - winner.votes[t]; if (d > 0) cell.invested[t] = d; });
        cell.owner = winner.id; cell.level = 1; this.addStat('won', winner, 1); this.count('bye', winner);
        if (this.ui.fx) this.ui.fx('won', cell, winner);
        this.log(`📮 ${winner.name} 以 ${top} 千票赢得 ${cell.name} 补选`);
        this.cast('seat', `${winner.name} 赢得 ${cell.name} 补选`, `出价 ${top} 千票，${rows.filter(r => r.bid).length} 党竞标`, winner);
        this.taunt(winner, 'winSeat');
      } else this.log(`📮 ${cell.name} 补选流标，选区保持无主`);
      this.flush();
      if (this.ui.bidResult) await this.ui.bidResult(this, cell, rows, winner, min);
    }
  }

  // 新手提示：界面决定要不要显示（每种只出现一次）
  tip(key) { if (this.ui.tip) this.ui.tip(key); }

  // ---------- 嘴炮台词（只有电脑政党会说） ----------
  taunt(p, kind) {
    if (!this.settings.taunts || !p || !p.isAI || !this.ui.say) return;
    const pool = TAUNTS[kind];
    if (!pool || Math.random() > 0.55) return;
    const line = pool[rnd(pool.length)];
    this.logs.push(`💬 ${p.name}：「${line}」`);
    this.ui.say(this, p, line);
  }

  rentPreview(cell, level) { return Math.round(cell.total * RENT_RATE[level]); }

  // ---------- 回合结束：胜负判定、磋商 ----------
  async endRound() {
    if (this.rentFreeze > 0) this.rentFreeze--;
    const every = this.settings.minigame;
    if (every && this.round % every === 0) await this.miniGame();
    if (this.settings.tradeTime && this.round === this.tradeRound) await this.tradeTime();
    await this.checkSprint();
    if (this.sprint) { const pp = this.poorest(); this.v(pp, 'W', 15); this.log(`🔥 同情票：${pp.name} 获得 15 千万能票`); this.flush(); }
    if (this.agent != null) await this.agentTurn();
    this.history.push({ r: this.round, s: this.players.map(p => this.effSeats(p)) });
    if (this.parliamentClosed > 0) {
      this.parliamentClosed--;
      this.log(`🏛️ 国会关闭中，本回合不进行组阁判定（剩余${this.parliamentClosed}回合）`);
    } else {
      this.checkWin();
      if (this.over) return;
    }
    if (this.round % this.settings.negotiateEvery === 0) await this.lapAwards();
    this.round++;
    const d = this.settings.doomRounds;
    if (d && this.lap > d) {
      this.over = true;
      this.log('💀 已过' + d + '轮仍未能组成政府——国家灭亡，全体玩家失败！');
      this.ui.gameOver(this, { type: 'doom' });
      return;
    }
    if ((this.round - 1) % this.settings.negotiateEvery === 0) {
      this.log(`📅 进入第 ${this.lap} 轮`);
      this.scheduleTrade();
      if (this.settings.flags && this.flag == null) { this.placeFlag(); this.cast('flag', '民心旗出现了！', `插在 ${this.board[this.flag].name}（${this.flag}号格），经过就能用 ${FLAG_PRICE} 千票买下`, null); }
      this.stateGrants();
      await this.choosePledges();
      await this.negotiation(false);
    }
  }

  // 临门一脚：联盟过了门槛、要组阁时，握有关键席位（少了它就不过半）却赢不了的电脑，有一半机会当场退出
  walkout() {
    const need = this.threshold();
    for (const u of this.units()) {
      if (u.seats < need || !u.coal || u.members.length < 2) continue;
      const gov = this.govFor(u.members, u.coal);
      const m = u.members.find(m => m.isAI && AI.shrewd(this, m) && u.seats - this.effSeats(m) < need && !this.checkRules(m, gov).every(r => r.ok));
      if (!m || Math.random() >= WALKOUT_CHANCE) continue;
      this.log(`💥 ${m.name} 临门一脚翻脸：在${u.name}里拿不到想要的，宣布退出！`);
      this.cast('gov', `${m.name} 临门一脚翻脸！`, `${u.name}眼看就要组阁，${m.name}拿不到想要的，宣布退出`, m);
      this.leaveCoalition(m, true);
    }
  }
  checkWin() {
    this.walkout();
    const need = this.threshold();
    const units = this.units();
    const seen = new Set();
    for (const u of units) {
      if (u.seats >= need) {
        seen.add(u.key);
        this.hold[u.key] = (this.hold[u.key] || 0) + 1;
        this.log(`📊 ${u.name} 拥有 ${u.seats} 席，已过门槛 ${need} 席（维持 ${this.hold[u.key]}/${this.settings.winHold} 回合）`);
        if (this.hold[u.key] >= this.settings.winHold) {
          const res = this.formGov(u);
          if (res) return;
          this.hold[u.key] = 0;
        }
      }
    }
    Object.keys(this.hold).forEach(k => { if (!seen.has(k)) delete this.hold[k]; });
  }

  govFor(members, coal, pmOverride, dpmOverride) {
    const ms = [...members].sort((a, b) => this.seatsOf(b).length - this.seatsOf(a).length || this.totalVotes(b) - this.totalVotes(a));
    const valid = id => id != null && ms.some(m => m.id === id);
    const pm = valid(pmOverride) ? pmOverride : (coal && valid(coal.pm) ? coal.pm : ms[0].id);
    let dpm = valid(dpmOverride) && dpmOverride !== pm ? dpmOverride : (coal && valid(coal.dpm) && coal.dpm !== pm ? coal.dpm : null);
    if (dpm == null) { const x = ms.find(m => m.id !== pm); dpm = x ? x.id : null; }
    return { members: ms, pm, dpm, rank: ms.map(m => m.id), coal };
  }
  checkRules(p, gov) {
    return p.hidden.filter(r => r.kind === 'win').map(r => ({ text: r.text, ok: r.check(this, p, gov) }));
  }
  formGov(u) {
    const gov = this.govFor(u.members, u.coal);
    const results = gov.members.map(m => { const rules = this.checkRules(m, gov); return { p: m, rules, ok: rules.every(r => r.ok) }; });
    const winners = results.filter(r => r.ok);
    this.cast('gov', `${u.name} 尝试组阁`, `${u.seats} 席 · 首相 ${this.player(gov.pm).name}`, gov.members[0]);
    this.log(`🏛️ ${u.name} 尝试组阁：首相 ${this.player(gov.pm).name}${gov.dpm != null ? '，副首相 ' + this.player(gov.dpm).name : ''}`);
    if (!winners.length) {
      this.log('💥 组阁失败！联盟内没有任何政党满足自己的密令，政局继续动荡……');
      return false;
    }
    this.over = true;
    this.ui.gameOver(this, { type: 'win', unit: u, gov, results });
    return true;
  }

  // ---------- 政党磋商 ----------
  async negotiation(special, by = null) {
    if (this.parliamentClosed > 0 && !special) { this.log('🏛️ 国会关闭，本轮磋商取消'); return; }
    if (this.nego) { if (by) this.nego.actions[by.id] = (this.nego.actions[by.id] || 0) + 2; return; }
    const actions = {};
    this.players.forEach(p => { actions[p.id] = this.settings.negotiateActions + (by === p ? 2 : 0); });
    this.nego = { actions, special, logStart: this.logs.length };
    this.turnStart = this.logs.length;
    this.log(special ? `🤫 ${by.name} 召开特别会议！` : `🤝 第 ${this.lap} 轮政党磋商开始`);
    for (const p of shuffle(this.players.filter(p => p.isAI))) {
      await AI.negotiate(this, p);
      this.flush();
    }
    if (this.players.some(p => !p.isAI)) await this.ui.negotiation(this);
    this.nego = null;
    this.log('🤝 磋商结束');
  }
  spend(p) {
    if (!this.nego) return true;
    if ((this.nego.actions[p.id] || 0) <= 0) return false;
    this.nego.actions[p.id]--; return true;
  }
  actionsLeft(p) { return this.nego ? (this.nego.actions[p.id] || 0) : 0; }

  // 申请加入联盟（需联盟首领同意）
  async negoJoin(p, cid) {
    const c = this.coal(cid); if (!c || p.coal === cid) return '无效操作';
    const chk = this.canJoin(p, cid); if (!chk.ok) return chk.reason;
    if (!this.spend(p)) return '磋商次数已用完';
    const leader = this.leaderOf(cid);
    const ok = await this.ask(leader, 'join', { joiner: p, cid }, `${p.name}（${this.seatsOf(p).length}席）申请加入${c.name}。你是否同意？`);
    if (!ok) { this.log(`❌ ${leader.name} 拒绝 ${p.name} 加入${c.name}`); return '被拒绝'; }
    this.joinCoalition(p, cid); this.flush(); return '成功';
  }
  // 邀请某政党加入我方联盟 / 与独立政党组成新联盟
  async negoInvite(p, q, name) {
    if (q === p || (p.coal && q.coal === p.coal)) return '无效操作';
    if (p.coal) { const chk = this.canJoin(q, p.coal); if (!chk.ok) return chk.reason; }
    else if (!this.canPair(p, q)) return '公开规则禁止两党结盟';
    if (!this.spend(p)) return '磋商次数已用完';
    const target = p.coal ? this.coal(p.coal).name : `新联盟「${name}」`;
    const ok = await this.ask(q, 'invite', { inviter: p, cid: p.coal }, `${p.name} 邀请你加入${target}${q.coal ? `（你将退出${this.coal(q.coal).name}${this.hopCost(q) ? `，并失去 ${this.hopCost(q).name}` : ''}）` : ''}。是否同意？`);
    if (!ok) { this.log(`❌ ${q.name} 拒绝了 ${p.name} 的邀请`); return '被拒绝'; }
    if (p.coal) this.joinCoalition(q, p.coal);
    else this.createCoalition(name || `${p.short}-${q.short}联盟`, [p, q]);
    this.flush(); return '成功';
  }
  negoLeave(p) {
    if (!p.coal) return '你不在任何联盟中';
    if (!this.spend(p)) return '磋商次数已用完';
    this.leaveCoalition(p, true); this.flush(); return '成功';
  }
  // 提名首相、副首相（需联盟过半成员同意）
  async negoPM(p, pmId, dpmId) {
    if (!p.coal) return '你不在任何联盟中';
    const c = this.coal(p.coal);
    const ms = this.membersOf(p.coal);
    if (!ms.some(m => m.id === pmId) || (dpmId != null && !ms.some(m => m.id === dpmId)) || pmId === dpmId) return '人选无效';
    if (!this.spend(p)) return '磋商次数已用完';
    const text = `${p.name} 提议${c.name}的首相人选为【${this.player(pmId).name}】${dpmId != null ? '，副首相为【' + this.player(dpmId).name + '】' : ''}。你是否支持？`;
    let yes = 1;
    for (const m of ms.filter(m => m !== p)) {
      if (await this.ask(m, 'pm', { proposer: p, pm: pmId, dpm: dpmId, cid: p.coal }, text)) yes++;
    }
    if (yes * 2 > ms.length) {
      c.pm = pmId; c.dpm = dpmId;
      this.log(`👔 ${c.name}议定：首相 ${this.player(pmId).name}${dpmId != null ? '，副首相 ' + this.player(dpmId).name : ''}（${yes}/${ms.length} 支持）`);
      return '成功';
    }
    this.log(`❌ ${c.name}首相提名未获过半支持（${yes}/${ms.length}）`);
    return '未获通过';
  }
  // 交易：deal = { give:{votes,cards,seats}, get:{votes,cards,seats} }，由 p 发起，q 同意
  validDeal(p, q, deal) {
    const chk = (who, side) => VT.every(t => (side.votes[t] || 0) <= who.votes[t] && (side.votes[t] || 0) >= 0)
      && side.cards.every(id => who.cards.filter(x => x === id).length >= side.cards.filter(x => x === id).length)
      && side.seats.every(i => this.board[i].owner === who.id);
    return chk(p, deal.give) && chk(q, deal.get);
  }
  dealText(deal, p, q) {
    const f = side => {
      const parts = [];
      const vs = VT.filter(t => side.votes[t]).map(t => `${side.votes[t]}千${VT_NAME[t]}`);
      if (vs.length) parts.push(vs.join('、'));
      if (side.cards.length) parts.push('行动卡「' + side.cards.map(id => CARD_BY_ID[id].name).join('」「') + '」');
      if (side.seats.length) parts.push('选区' + side.seats.map(i => this.board[i].name).join('、'));
      return parts.join('；') || '（无）';
    };
    return `${p.name} 给出：${f(deal.give)}<br>${q.name} 给出：${f(deal.get)}`;
  }
  async negoTrade(p, q, deal) {
    if (p === q) return '无效操作';
    if (!this.validDeal(p, q, deal)) return '交易内容无效（持有不足）';
    const empty = s => !VT.some(t => s.votes[t]) && !s.cards.length && !s.seats.length;
    if (empty(deal.give) && empty(deal.get)) return '交易内容为空';
    if (!this.spend(p)) return '磋商次数已用完';
    const ok = await this.ask(q, 'trade', { proposer: p, deal }, `交易提议：<br>${this.dealText(deal, p, q)}<br>是否接受？`);
    if (!ok) { this.log(`❌ ${q.name} 拒绝了 ${p.name} 的交易`); return '被拒绝'; }
    const move = (from, to, side) => {
      VT.forEach(t => { if (side.votes[t]) { this.v(from, t, -side.votes[t]); this.v(to, t, side.votes[t]); } });
      side.cards.forEach(id => { from.cards.splice(from.cards.indexOf(id), 1); to.cards.push(id); });
      side.seats.forEach(i => { const c = this.board[i]; c.owner = to.id; c.invested = {}; });
    };
    move(p, q, deal.give); move(q, p, deal.get);
    this.log(`🤝 交易达成：${this.dealText(deal, p, q).replace('<br>', '；')}`);
    const sensitive = [deal.give, deal.get].some(s => s.seats.length || VT.some(t => s.votes[t]));
    if (this.settings.tradeRisk && sensitive && Math.random() < 0.15) {
      const victim = Math.random() < 0.5 ? p : q;
      this.log(`😡 交易曝光，选民不满！${victim.name} 临阵换帅，所有选票-20%`);
      VT.forEach(t => this.vp(victim, t, -0.2));
    }
    this.flush(); return '成功';
  }
  // 强制买断：卡片不适用于持有者、但适用于买方
  forceBuyable(p) {
    const out = [];
    this.players.filter(q => q !== p).forEach(q => q.cards.forEach((id, i) => {
      const c = CARD_BY_ID[id];
      if (c.parties && c.parties.includes(p.party) && !c.parties.includes(q.party) && this.totalVotes(p) >= c.price) out.push({ q, id, c });
    }));
    return out;
  }
  negoForceBuy(p, q, id) {
    const c = CARD_BY_ID[id];
    if (!this.forceBuyable(p).some(x => x.q === q && x.id === id)) return '不可强制买断';
    if (!this.spend(p)) return '磋商次数已用完';
    this.payTo(p, q, c.price, 'W');
    q.cards.splice(q.cards.indexOf(id), 1); p.cards.push(id);
    this.log(`💼 ${p.name} 以标价 ${c.price} 千选票强制买断 ${q.name} 的「${c.name}」`);
    this.flush(); return '成功';
  }
  // 青蛙跳：无需同意换联盟
  async frogJump(p) {
    const opts = this.coalitions.filter(c => c.id !== p.coal && this.canJoin(p, c.id).ok).map(c => ({ label: `跳到${c.name}（${this.coalSeats(c.id)}席）`, value: c.id }));
    if (p.coal) opts.push({ label: '退出联盟成为独立政党', value: '__leave' });
    opts.push({ label: '留在原地', value: null });
    const choice = p.isAI ? AI.frog(this, p, opts.map(o => o.value)) : await this.ui.choose(`🐸 青蛙跳：你要跳去哪里？${this.hopCost(p) ? `（离开现在的联盟会失去 ${this.hopCost(p).name}）` : ''}`, opts);
    if (choice === '__leave') this.leaveCoalition(p, true);
    else if (choice) this.joinCoalition(p, choice);
    this.flush();
  }
}

// 转盘：竞选集会、政府拨款（奖励）；选民不满（惩罚）
const between = (a, b) => a + rnd(b - a + 1);
function pickOthers(list, n) { return shuffle([...list]).slice(0, n); }
const SPINS = {
  reward: [
    { label: '奖励 15–30千', run(g, p) { const t = weightedType(PARTIES[p.party].base), a = between(15, 30); g.v(p, t, a); return `${p.name} +${a}千${VT_NAME[t]}`; } },
    { label: '奖励 10–20千，另外2名玩家各失 5–10千', run(g, p, o) {
      const t = weightedType(PARTIES[p.party].base), a = between(10, 20); g.v(p, t, a);
      const hit = pickOthers(o, 2).map(q => { const k = g.maxType(q), x = between(5, 10); g.v(q, k, -x); return `${q.name} -${x}`; });
      return `${p.name} +${a}千${VT_NAME[t]}；${hit.join('、')}`;
    } },
    { label: '奖励 5–15千，其他所有玩家各失 5–15千', run(g, p, o) {
      const t = weightedType(PARTIES[p.party].base), a = between(5, 15); g.v(p, t, a);
      const hit = o.map(q => { const x = between(5, 15); g.v(q, g.maxType(q), -x); return `${q.name} -${x}`; });
      return `${p.name} +${a}千${VT_NAME[t]}；${hit.join('、')}`;
    } },
  ],
  penalty: [
    { label: '损失 15–30千', run(g, p) { const t = g.maxType(p), a = between(15, 30); g.v(p, t, -a); return `${p.name} -${a}千${VT_NAME[t]}`; } },
    { label: '损失 10–20千，另外2名玩家各得 5–10千', run(g, p, o) {
      const t = g.maxType(p), a = between(10, 20); g.v(p, t, -a);
      const gain = pickOthers(o, 2).map(q => { const k = weightedType(PARTIES[q.party].base), x = between(5, 10); g.v(q, k, x); return `${q.name} +${x}`; });
      return `${p.name} -${a}千${VT_NAME[t]}；${gain.join('、')}`;
    } },
    { label: '损失 5–15千，其他所有玩家各得 3–8千', run(g, p, o) {
      const t = g.maxType(p), a = between(5, 15); g.v(p, t, -a);
      const gain = o.map(q => { const x = between(3, 8); g.v(q, weightedType(PARTIES[q.party].base), x); return `${q.name} +${x}`; });
      return `${p.name} -${a}千${VT_NAME[t]}；${gain.join('、')}`;
    } },
  ],
};

// 政治交易时间：老虎机中间一格的四种交易（a 是第一格的政党，b 是第三格的政党）
const TRADE_KINDS = [
  { id: 'seats', name: '交换选区', icon: '🔁', desc: '双方各随机拿出一个选区互换（保留等级）',
    ok: (g, a, b) => g.seatsOf(a).length > 0 && g.seatsOf(b).length > 0,
    run(g, a, b) {
      const sa = g.seatsOf(a), sb = g.seatsOf(b), ca = sa[rnd(sa.length)], cb = sb[rnd(sb.length)];
      ca.owner = b.id; ca.invested = {}; cb.owner = a.id; cb.invested = {};
      return `${a.name} 的 ${ca.name} 与 ${b.name} 的 ${cb.name} 互换`;
    } },
  { id: 'votes', name: '交换选票', icon: '🗳️', desc: '双方的全部选票互换',
    run(g, a, b) {
      const va = { ...a.votes }, vb = { ...b.votes };
      VT.forEach(t => { g.v(a, t, vb[t] - va[t]); g.v(b, t, va[t] - vb[t]); });
      return `${a.name}（${VT.reduce((s, t) => s + va[t], 0)}千）与 ${b.name}（${VT.reduce((s, t) => s + vb[t], 0)}千）的选票全部互换`;
    } },
  { id: 'gift', name: '送出 10% 选票', icon: '🎁', desc: '第一格的政党把每种选票的 10% 送给第三格的政党',
    run(g, a, b) {
      let n = 0;
      VT.forEach(t => { const x = Math.round(a.votes[t] * 0.1); if (x) { g.v(a, t, -x); g.v(b, t, x); n += x; } });
      return `${a.name} 送给 ${b.name} 共 ${n} 千票`;
    } },
  { id: 'pos', name: '互换位置', icon: '🔀', desc: '两党的棋子互换位置（不执行格子效果）',
    ok: (g, a, b) => !a.jail && !b.jail && a.pos !== b.pos,
    run(g, a, b) {
      [a.pos, b.pos] = [b.pos, a.pos];
      return `${a.name} 移到 ${g.board[a.pos].name}，${b.name} 移到 ${g.board[b.pos].name}`;
    } },
];

// 决斗项目：每项返回 { result: 'take' | 'reset' | 'keep', lines: [过程] }
const DUELS = [
  {
    name: '掷骰比大小', rule: '双方各掷两颗骰子。挑战者多3点以上：归挑战者；多1–2点：重选；平手或输：保留。',
    async play(g, a, b) {
      await g.duelPick(a, `${a.name}：掷骰比大小`, [{ label: '🎲 掷骰！', value: 1 }]);
      const ra = [rnd(6) + 1, rnd(6) + 1], rb = [rnd(6) + 1, rnd(6) + 1];
      const sa = ra[0] + ra[1], sb = rb[0] + rb[1], d = sa - sb;
      return { result: d >= 3 ? 'take' : d >= 1 ? 'reset' : 'keep', lines: [`${a.name} 掷出 ${ra.join('+')}=${sa}`, `${b.name} 掷出 ${rb.join('+')}=${sb}`] };
    },
  },
  {
    name: '剪刀石头布（三局两胜）', rule: '挑战者2:0获胜：归挑战者；2:1获胜：重选；选区主人获胜：保留。平手重来。',
    async play(g, a, b) {
      const H = [{ label: '✊ 石头', value: 0 }, { label: '✌️ 剪刀', value: 1 }, { label: '🖐 布', value: 2 }];
      const N = ['石头', '剪刀', '布'];
      let wa = 0, wb = 0, n = 0; const lines = [];
      while (wa < 2 && wb < 2 && n < 12) {
        n++;
        const x = await g.duelPick(a, `${a.name}：第${n}局出什么？（${wa}:${wb}）`, H);
        const y = await g.duelPick(b, `${b.name}：第${n}局出什么？（${wb}:${wa}）`, H);
        const res = x === y ? '平' : ((x + 1) % 3 === y ? a.name + '胜' : b.name + '胜');
        if (res === a.name + '胜') wa++; else if (res === b.name + '胜') wb++;
        lines.push(`第${n}局：${N[x]} 对 ${N[y]} → ${res}（${wa}:${wb}）`);
      }
      return { result: wa >= 2 ? (wb === 0 ? 'take' : 'reset') : 'keep', lines };
    },
  },
  {
    name: '猜单双', rule: '掷两次骰子，挑战者每次猜点数和的单双。猜中两次：归挑战者；猜中一次：重选；全错：保留。',
    async play(g, a) {
      let hit = 0; const lines = [];
      for (let k = 1; k <= 2; k++) {
        const guess = await g.duelPick(a, `${a.name}：第${k}次，猜单还是双？`, [{ label: '单', value: 1 }, { label: '双', value: 0 }]);
        const d = [rnd(6) + 1, rnd(6) + 1], s = d[0] + d[1], ok = s % 2 === guess;
        if (ok) hit++;
        lines.push(`第${k}次：猜${guess ? '单' : '双'}，掷出 ${d.join('+')}=${s}（${s % 2 ? '单' : '双'}）${ok ? '✔' : '✘'}`);
      }
      return { result: hit === 2 ? 'take' : hit === 1 ? 'reset' : 'keep', lines };
    },
  },
  {
    name: '民调对决', rule: '双方民调 = 随机1–100 + 该选区主要族群选票÷4（最多+30）。挑战者领先20以上：归挑战者；领先1–19：重选；否则：保留。',
    async play(g, a, b, cell) {
      await g.duelPick(a, `${a.name}：民调对决`, [{ label: '📊 公布民调！', value: 1 }]);
      const t = g.domType(cell);
      const bonus = p => Math.min(30, Math.floor(p.votes[t] / 4));
      const xa = rnd(100) + 1, xb = rnd(100) + 1, sa = xa + bonus(a), sb = xb + bonus(b), d = sa - sb;
      return { result: d >= 20 ? 'take' : d >= 1 ? 'reset' : 'keep',
        lines: [`${a.name} 民调 ${xa}+${bonus(a)}（${VT_NAME[t]}加成）=${sa}`, `${b.name} 民调 ${xb}+${bonus(b)}=${sb}`] };
    },
  },
];

function fmtReq(req) { return ['M', 'C', 'I', 'B'].filter(t => req[t]).map(t => `${VT_SHORT[t]}${req[t]}`).join(' '); }
function fmtVotes(v) { return VT.map(t => `${VT_SHORT[t]}${v[t]}`).join(' '); }
