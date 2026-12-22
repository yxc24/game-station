// ============ 电脑玩家 ============
'use strict';

const AI = {
  winRules(p) { return p.hidden.filter(r => r.kind === 'win'); },
  // 密令中「执政联盟不能有X」的政党
  hates(p) {
    return p.hidden.filter(r => r.kind === 'win' && r.text.startsWith('执政联盟中不能有'))
      .map(r => PARTY_IDS.find(id => r.text.endsWith(PARTIES[id].name)));
  },
  // 这批成员和 p 合不来：里面有密令说不能共处的政党，或者抽到「位子不够分」而联盟会超员。
  // members 可以是整个联盟（含不含 p 都行）；只传一个外人 [q] 而 p 已有联盟时，当作把 q 拉进 p 的联盟
  conflictsWith(g, p, members) {
    const h = this.hates(p);
    if (members.some(m => m !== p && h.includes(m.party))) return true;
    if (!p.hidden.some(r => r.maxp)) return false;
    const joining = members.length === 1 && members[0] !== p && p.coal && members[0].coal !== p.coal;
    const size = joining ? g.membersOf(p.coal).length + 1 : new Set([...members, p]).size;
    return size > g.govLimit();
  },
  unitSeatsOf(g, p) { return p.coal ? g.coalSeats(p.coal) : g.seatsOf(p).length; },
  // 电脑难度：easy 简单 / normal 普通 / hard 狡猾（p.aiLevel 只给模拟测试单独指定用）
  lv(g, p) { return (p && p.aiLevel) || g.settings.aiLevel || 'normal'; },
  // 自己胜利密令要求的州（「本党在X至少拥有N个选区」）
  wantStates(p) { return p.hidden.filter(h => h.kind === 'win').flatMap(h => ((h.text.match(/^本党在(.+?)至少拥有/) || [])[1] || '').split('或')).filter(Boolean); },
  // 假设由 members 组阁，p 能不能满足自己全部胜利密令
  wouldWin(g, p, members, coal) { return g.checkRules(p, g.govFor(members, coal)).every(r => r.ok); },
  // 精明：普通、狡猾难度的电脑会算「我在这里赢不赢得了」，不白帮别人凑席位（简单难度照旧老实；快国家灭亡时也不计较）
  shrewd(g, p) { return this.lv(g, p) !== 'easy' && !(g.settings.doomRounds && g.lap >= g.settings.doomRounds - 1); },
  // 快过半：离门槛 2 席以内
  nearMajority(g, seats) { return seats >= g.threshold() - 2; },
  // 加入 c 是不是去帮别人凑数：加入后快过半，自己却赢不了
  helpsOthers(g, p, c) { return this.shrewd(g, p) && this.nearMajority(g, g.coalSeats(c.id) + g.effSeats(p)) && !this.wouldWin(g, p, [...g.membersOf(c.id), p], c); },
  // 所在联盟快过半、自己却赢不了：先提名自己要位子 → 改投能赢的联盟 → 自己是关键（少了它就不过半）才退出
  async demand(g, p, left) {
    if (!p.coal || !this.nearMajority(g, g.coalSeats(p.coal))) return;
    const ms = () => g.membersOf(p.coal), fails = () => g.checkRules(p, g.govFor(ms(), g.coal(p.coal))).filter(r => !r.ok);
    let f = fails(); if (!f.length) return;
    if (f.some(x => /首相/.test(x.text)) && left() && ms().length > 1) {
      const all = ms(), others = all.filter(m => m !== p).sort((a, b) => g.seatsOf(b).length - g.seatsOf(a).length), gov = g.govFor(all, g.coal(p.coal));
      if (f.some(x => /必须出任首相，/.test(x.text))) await g.negoPM(p, p.id, others[0].id);
      else if (f.some(x => /首相或副首相/.test(x.text))) await g.negoPM(p, gov.pm === p.id ? others[0].id : gov.pm, p.id);
      else { const alt = all.find(m => this.pmOk(g, p, p.coal, m.id, (all.find(x => x !== m) || {}).id)); if (alt) await g.negoPM(p, alt.id, (all.find(x => x !== alt) || {}).id ?? null); }
      f = fails(); if (!f.length) return;
    }
    const opts = g.coalitions.filter(k => k.id !== p.coal && g.canJoin(p, k.id).ok && !this.conflictsWith(g, p, g.membersOf(k.id)) && this.wouldWin(g, p, [...g.membersOf(k.id), p], k))
      .sort((a, b) => g.coalSeats(b.id) - g.coalSeats(a.id));
    for (const k of opts) { if (!left()) break; if ((await g.negoJoin(p, k.id)) === '成功') return; }
    if (p.coal && left() && g.coalSeats(p.coal) - g.effSeats(p) < g.threshold()) g.negoLeave(p);
  },

  // 最具威胁的敌人：所在阵营席位最多，其次本身席位最多
  pickEnemy(g, u, cands) {
    return [...cands].sort((a, b) => (this.unitSeatsOf(g, b) - this.unitSeatsOf(g, a)) || (g.seatsOf(b).length - g.seatsOf(a).length) || (g.totalVotes(b) - g.totalVotes(a)))[0];
  },
  pickCell(g, u, cells) {
    // 先挑自己密令要的州
    const want = this.wantStates(u), pref = cells.filter(c => want.includes(c.state));
    if (pref.length) cells = pref;
    const val = c => c.total * c.level || c.total;
    // 狡猾：优先打领先阵营的选区
    const lead = c => (this.lv(g, u) === 'hard' && c.owner != null ? this.unitSeatsOf(g, g.player(c.owner)) : 0);
    return [...cells].sort((a, b) => lead(b) - lead(a) || val(b) - val(a) || b.total - a.total)[0];
  },
  // 最缺的选票类型：以尚无主的选区所需为准
  pickType(g, u) {
    const need = { M: 0, C: 0, I: 0, B: 0 };
    g.board.filter(c => c.type === 'seat' && c.owner == null).forEach(c => ['M', 'C', 'I', 'B'].forEach(t => { need[t] += Math.max(0, c.req[t] - u.votes[t]); }));
    const t = ['M', 'C', 'I', 'B'].reduce((a, b) => (need[a] >= need[b] ? a : b));
    return need[t] > 0 ? t : 'W';
  },

  decideBuy(g, p, cell, req) {
    if (this.wantStates(p).includes(cell.state)) return true;   // 密令要的州：买得起就买
    if (this.stateStep(g, p, cell)) return true;                // 再拿一席就能组州政府
    const cost = Object.values(req).reduce((a, b) => a + b, 0), lv = this.lv(g, p);
    if (lv === 'easy' && Math.random() < 0.2) return false;
    return g.totalVotes(p) - cost >= { easy: 40, normal: 15, hard: 10 }[lv];
  },
  decideUpgrade(g, p, cell, cost) { return g.totalVotes(p) - cost >= { easy: 90, normal: 60, hard: 45 }[this.lv(g, p)]; },
  // 是否发起选区决斗：有余票、对方阵营接近过半时更积极
  decideDuel(g, p, owner, cell, fee) {
    if (g.totalVotes(p) - fee < 50) return false;
    const threat = this.unitSeatsOf(g, owner) >= g.threshold() - 4, lv = this.lv(g, p);
    let prob = lv === 'hard' ? (threat ? 0.95 : 0.5) : (threat ? 0.75 : 0.4) * (lv === 'easy' ? 0.4 : 1);
    if (lv !== 'easy' && g.stGov[cell.state] === owner.id) prob = Math.min(1, prob + 0.2);   // 拆对手的州政府
    return Math.random() < prob;
  },
  // 拿下这个选区后，就在该州过半（组成州政府）
  stateStep(g, p, cell) {
    const need = stateNeed(cell.state);
    return !!(g.settings.stateGov && need && g.stGov[cell.state] !== p.id && g.seatsOf(p).filter(c => c.state === cell.state).length + 1 >= need);
  },
  // 补选暗标：平常只肯出门槛的五到八成；密令要的州、能组州政府、阵营快过半时出得更高
  bid(g, p, cell, min) {
    const lv = this.lv(g, p), tot = g.totalVotes(p);
    let worth = cell.total * (0.55 + Math.random() * 0.3);
    if (this.wantStates(p).includes(cell.state) && !g.seatsOf(p).some(c => this.wantStates(p).includes(c.state))) worth = cell.total * 1.1;
    if (this.stateStep(g, p, cell)) worth *= 1.25;
    if (this.unitSeatsOf(g, p) >= g.threshold() - 3) worth *= 1.3;
    if (lv === 'easy') worth *= 0.8;
    const b = Math.min(Math.round(worth), tot - { easy: 60, normal: 35, hard: 25 }[lv]);
    return b >= min ? b : 0;
  },
  // 竞选宣言：按目前处境估一个把握，挑「把握 × 奖励」最高的；简单难度随便选
  pickPledge(g, p, opts) {
    if (this.lv(g, p) === 'easy') return opts[rnd(opts.length)].id;
    const seats = g.seatsOf(p), free = g.board.filter(c => c.type === 'seat' && c.owner == null).length, tot = g.totalVotes(p);
    const odds = pl => ({
      expand: free >= 8 && tot >= 120 ? 0.6 : free >= 3 && tot >= 90 ? 0.3 : 0.1,
      build: seats.filter(c => c.level < 3).length >= 2 && tot >= 110 ? 0.4 : 0.1,
      clean: p.jail > 0 ? 0 : 0.8, poll: 0.4,
      rent: seats.reduce((s, c) => s + g.rentOf(c, { halfRentUntil: 0 }), 0) >= 40 ? 0.5 : 0.15,
      thrift: free >= 20 ? 0.6 : 0.25, tour: 0.4,
      cards: p.cards.length >= 2 ? 0.6 : 0.25, flag: g.flag != null && tot >= FLAG_PRICE + 30 ? 0.2 : 0.05, duel: tot >= 100 ? 0.25 : 0.1,
    }[pl.id] ?? 0.3);
    const val = pl => odds(pl) * ((pl.votes || 0) + (pl.card || 0) * 20) - (1 - odds(pl)) * PLEDGE_FAIL;
    return [...opts].sort((a, b) => val(b) - val(a))[0].id;
  },
  // ---------- 派对玩法 ----------
  chooseDice(g, p) {
    const pd = PARTY_DICE[p.party]; if (!pd) return 'normal';
    const avg = pd.faces.reduce((x, y) => x + y, 0) / 6;
    return Math.random() < (avg >= 3.9 ? 0.6 : 0.35) ? 'party' : 'normal';
  },
  // 被针对时要不要打出「操控媒体」：丢选区、坐牢一定用；小额损失留着不用
  useMedia(g, p, src, info) {
    const spare = p.cards.filter(id => id === 'media').length >= 2;
    switch (src) {
      case '反贪会调查': return info.fine >= 20 || g.totalVotes(p) - info.fine < 60 || spare;
      case '散播谣言': { const k = g.maxType(p); return Math.max(5, Math.round(p.votes[k] * 0.15)) >= (spare ? 10 : 15); }
      case '蚊子脚车': return p.pos >= (spare ? 20 : 30);
      case '潜水艇': return spare;
      default: return true;   // 停电投票、派钱收购、丑闻爆料，以及所有入狱
    }
  },
  // 反贪会调查：选票宽裕就交钱；选票紧，或自家阵营快过半（坐牢不影响席位）就赌一把
  agentChoice(g, p, fine) {
    const tot = g.totalVotes(p);
    if (tot < fine || tot - fine < 60) return 'gamble';
    const mine = g.units().find(u => u.members.includes(p));
    if (mine && mine.seats >= g.threshold() - 3) return 'gamble';
    return Math.random() < 0.75 ? 'pay' : 'gamble';
  },
  decideFlag(g, p) { return g.totalVotes(p) - FLAG_PRICE >= { easy: 50, normal: 20, hard: 5 }[this.lv(g, p)]; },
  shopPick(g, p) {
    const tot = g.totalVotes(p);
    const opts = SHOP_ITEMS.filter(i => tot - i.price >= 70);
    if (!opts.length || Math.random() < 0.25) return null;
    return opts[Math.floor(Math.random() * opts.length)].id;
  },
  // 前方 1–12 步内最值得停的格子：民心旗 > 买得起的无主选区
  pollSteps(g, p) {
    // 先找 12 步内、密令要的州里买得起的无主选区
    const want = this.wantStates(p);
    for (let k = 1; k <= 12; k++) { const c = g.board[(p.pos + k) % 50]; if (c.type === 'seat' && c.owner == null && want.includes(c.state) && g.canAffordReq(p, g.seatReq(p, c))) return k; }
    let best = null, bestV = 0;
    for (let k = 1; k <= 12; k++) {
      const c = g.board[(p.pos + k) % 50];
      let v = 0;
      if (c.i === g.flag && p.flags < FLAG_MAX && g.totalVotes(p) >= FLAG_PRICE + 20) v = 100;
      else if (c.type === 'seat' && c.owner == null && g.canAffordReq(p, g.seatReq(p, c))) v = c.total;
      else if (c.type === 'seat' && c.owner != null && g.isEnemy(p, g.player(c.owner))) v = -c.total * c.level;
      if (v > bestV) { bestV = v; best = k; }
    }
    return best;
  },
  jetTarget(g, p) {
    if (g.flag != null && p.flags < FLAG_MAX && g.totalVotes(p) >= FLAG_PRICE + 20) return g.board[g.flag];
    const seats = g.board.filter(c => c.type === 'seat' && c.owner == null && g.canAffordReq(p, g.seatReq(p, c)));
    return seats.sort((a, b) => b.total - a.total)[0] || null;
  },
  blockTarget(g, p) {
    const enemies = g.players.filter(q => g.isEnemy(p, q));
    if (!enemies.length) return null;
    const e = this.pickEnemy(g, p, enemies);
    return g.board[(e.pos + 10) % 50];
  },
  async useItems(g, p) {
    let moved = false;
    for (const id of [...p.items]) {
      if (g.over || p.jail > 0 || p.skipRoll) break;
      let go = false;
      if (id === 'bus') go = !moved && Math.random() < 0.5;
      if (id === 'poll') go = !moved && this.pollSteps(g, p) != null && Math.random() < 0.7;
      if (id === 'jet') go = !moved && this.jetTarget(g, p) != null && Math.random() < 0.6;
      if (id === 'block') go = Math.random() < 0.5;
      if (id === 'promo') go = !p.promo && g.seatsOf(p).length >= 2;
      if (go && await g.useItem(p, id)) { if (['bus', 'poll', 'jet'].includes(id)) moved = true; await sleep(g.pace() / 3); }
    }
  },
  jailChoice(g, p, opts) {
    if (opts.includes('skill')) return 'skill';
    if (opts.includes('pardon')) return 'pardon';
    if (opts.includes('bail') && g.totalVotes(p) > 120) return 'bail';
    return 'stay';
  },
  frog(g, p, opts) {
    const coals = opts.filter(o => o && o !== '__leave' && !this.conflictsWith(g, p, g.membersOf(o)));
    const cur = p.coal ? g.coalSeats(p.coal) : g.seatsOf(p).length;
    const best = coals.sort((a, b) => g.coalSeats(b) - g.coalSeats(a))[0];
    if (best && g.coalSeats(best) > cur + 2) return best;
    if (p.coal && this.conflictsWith(g, p, g.membersOf(p.coal))) return '__leave';
    return null;
  },

  // 模拟首相提名是否符合自己的密令
  pmOk(g, p, cid, pm, dpm) {
    const gov = g.govFor(g.membersOf(cid), g.coal(cid), pm, dpm);
    return this.winRules(p).filter(r => /首相/.test(r.text)).every(r => r.check(g, p, gov));
  },
  valueOf(g, p, side) {
    let v = 0;
    const need = this.pickType(g, p);
    VT.forEach(t => { v += (side.votes[t] || 0) * (t === need ? 1.3 : t === 'W' ? 1.1 : 1); });
    side.cards.forEach(id => { v += Math.max(15, CARD_BY_ID[id].price * 0.6); });
    side.seats.forEach(i => { const c = g.board[i]; v += c.total * (0.8 + 0.5 * c.level) + 25; });
    return v;
  },

  approve(g, p, kind, ctx) {
    const sh = this.shrewd(g, p), need = g.threshold();
    if (kind === 'join') {
      const members = [...g.membersOf(ctx.cid), ctx.joiner];
      if (this.conflictsWith(g, p, members)) return false;
      if (this.hates(ctx.joiner).some(h => g.membersOf(ctx.cid).some(m => m.party === h))) return false;
      // 精明：加入后就过半、而自己却赢不了的，不让对方入伙
      if (sh && g.coalSeats(ctx.cid) + g.effSeats(ctx.joiner) >= need && !this.wouldWin(g, p, members, g.coal(ctx.cid))) return false;
      const pmRule = this.winRules(p).some(r => r.text.startsWith('本党必须出任首相'));
      if (pmRule && g.seatsOf(ctx.joiner).length > g.seatsOf(p).length + 1) return Math.random() < 0.3;
      return Math.random() < 0.9;
    }
    if (kind === 'invite') {
      const inv = ctx.inviter;
      const targetMembers = ctx.cid ? [...g.membersOf(ctx.cid), p] : [inv, p];
      if (this.conflictsWith(g, p, targetMembers)) return false;
      const targetSeats = (ctx.cid ? g.coalSeats(ctx.cid) : g.seatsOf(inv).length);
      // 精明：加上自己就快过半的，只去能让自己赢的地方；自己的联盟快过半、自己又会赢，就不走
      if (sh) {
        const there = this.wouldWin(g, p, targetMembers, ctx.cid ? g.coal(ctx.cid) : null), tSeats = targetMembers.reduce((s, m) => s + g.effSeats(m), 0);
        const here = p.coal ? this.wouldWin(g, p, g.membersOf(p.coal), g.coal(p.coal)) : false;
        if (this.nearMajority(g, tSeats)) { if (!there) return false; if (!p.coal || !here) return Math.random() < 0.9; }
        else if (p.coal && here && this.nearMajority(g, g.coalSeats(p.coal))) return false;
      }
      if (!p.coal) return true;
      const cur = g.coalSeats(p.coal) - g.seatsOf(p).length;
      if (this.conflictsWith(g, p, g.membersOf(p.coal))) return true;
      return targetSeats > cur + 3 && Math.random() < 0.7;
    }
    if (kind === 'pm') return this.pmOk(g, p, ctx.cid, ctx.pm, ctx.dpm) && (ctx.pm === p.id || Math.random() < 0.85);
    if (kind === 'trade') {
      const gain = this.valueOf(g, p, ctx.deal.give), loss = this.valueOf(g, p, ctx.deal.get);
      let ally = g.isAlly(p, ctx.proposer) ? 1.0 : 1.15;
      // 狡猾：不轻易跟领先阵营做交易
      if (this.lv(g, p) === 'hard' && !g.isAlly(p, ctx.proposer) && g.units()[0].members.includes(ctx.proposer)) ally = 1.4;
      return gain >= loss * ally;
    }
    return false;
  },

  // 掷骰前使用行动卡（每回合最多2张）
  // 「重划选区」：找一个改完门槛就买得起、现在还买不起的无主选区（先挑密令要的州）
  gerryTarget(g, p) {
    const mine = g.maxType(p), want = this.wantStates(p);
    const after = c => { const r = { ...g.seatReq(p, c) }; let left = 10; ['M', 'C', 'I', 'B'].filter(t => t !== mine).sort((a, b) => r[b] - r[a]).forEach(t => { const x = Math.min(left, r[t]); r[t] -= x; r[mine] += x; left -= x; }); return r; };
    const cands = g.board.filter(c => c.type === 'seat' && c.owner == null && !g.canAffordReq(p, g.seatReq(p, c)) && g.canAffordReq(p, after(c)));
    return cands.sort((a, b) => want.includes(b.state) - want.includes(a.state) || b.total - a.total)[0] || null;
  },
  // 电脑什么时候发动政党技能
  skillNow(g, p) {
    const own = st => g.seatsOf(p).filter(c => c.state === st && c.level < 3).length, late = g.round >= 8;
    switch (p.party) {
      case 'UMNO': return g.seatsOf(p).filter(c => c.level < 3).length >= 3 || (late && g.seatsOf(p).some(c => c.level < 3));
      case 'DAP': return g.seatsOf(p).length >= 3 || late;
      case 'PAS': return late || g.board.some(c => c.type === 'seat' && c.owner == null && (c.state === '吉兰丹' || c.state === '登嘉楼'));
      case 'GPS': return own('砂拉越') > 0 || late;
      case 'GRS': return own('沙巴') > 0 || late;
      case 'GERAKAN': return own('槟城') > 0 || g.round >= 10;
      case 'PEJUANG': return g.round >= 3 && !!this.jetTarget(g, p);
      case 'PKR': return g.round >= 10;
      default: return g.round >= 3;   // 马华、国大党、土团、诚信党
    }
  },
  async preRoll(g, p) {
    if (g.canSkill(p) && this.skillNow(g, p)) { await g.useSkill(p); await sleep(g.pace() / 3); if (p.skipRoll) return; }
    let used = 0;
    const enemies = g.players.filter(q => g.isEnemy(p, q));
    const topEnemy = enemies.length ? this.pickEnemy(g, p, enemies) : null;
    const need = g.threshold(), lv = this.lv(g, p);
    const attack = ['frame', 'isa', 'lalang', 'rumor', 'mosquito', 'blackout', 'money', 'report'];
    for (const id of [...p.cards]) {
      if (used >= 2 || p.jail > 0 || g.over) break;
      const c = CARD_BY_ID[id];
      if (!c.use || c.when === 'react' || !g.cardUsableBy(p, id) || id === 'apology' || id === 'noprinciple') continue;
      let go = false;
      switch (id) {
        case 'keris': case 'uec': case 'bumi': case 'jawi': case 'casino': case 'gst': go = true; break;
        case 'phantom': go = g.totalVotes(p) < 180 || Math.random() < 0.4; break;
        case 'frame': case 'isa': case 'lalang': case 'rumor': case 'mosquito':
          go = !!topEnemy && (lv === 'hard' || this.unitSeatsOf(g, topEnemy) >= this.unitSeatsOf(g, p) || Math.random() < 0.4); break;
        case 'blackout': go = g.board.some(c2 => c2.type === 'seat' && c2.owner != null && c2.level === 1 && g.isEnemy(p, g.player(c2.owner))); break;
        case 'money': go = g.totalVotes(p) > 150 && g.board.some(c2 => c2.type === 'seat' && c2.owner != null && c2.level <= 2 && g.isEnemy(p, g.player(c2.owner))); break;
        case '5g': go = g.seatsOf(p).some(c2 => c2.level < 3); break;
        case 'mco': go = Math.random() < 0.5; break;
        case 'sulu': { const s = g.board.filter(c2 => c2.state === '沙巴' && c2.owner != null); go = s.length && s.every(c2 => g.isEnemy(p, g.player(c2.owner))); break; }
        case 'flood': { const hi = g.board.filter(c2 => c2.type === 'seat' && c2.level >= 2); go = hi.filter(c2 => g.isEnemy(p, g.player(c2.owner))).length > hi.filter(c2 => !g.isEnemy(p, g.player(c2.owner))).length + 1; break; }
        case 'parliament': {
          const u = g.units(); const mine = u.find(x => x.members.includes(p));
          if (g.parliamentClosed > 0) go = mine && mine.seats >= need;
          else go = u.some(x => !x.members.includes(p) && x.seats >= need - 2);
          break;
        }
        case 'secret': go = Math.random() < 0.3; break;
        case 'byelection': go = g.board.some(c2 => c2.type === 'seat' && c2.owner != null && g.player(c2.owner).jail > 0 && g.isEnemy(p, g.player(c2.owner))); break;
        case 'gerrymander': go = !!this.gerryTarget(g, p); break;
        case 'pollfix': go = !p.pollBoost && g.settings.minigame > 0 && Math.random() < 0.5; break;
        case 'intel': go = g.players.some(q => !q.isAI && g.isEnemy(p, q)) ? Math.random() < 0.6 : Math.random() < 0.25; break;
        case 'report': go = !!topEnemy && g.agent != null && g.seatsOf(topEnemy).some(c2 => c2.level >= (lv === 'hard' ? 1 : 2)) && Math.random() < { easy: 0.25, normal: 0.6, hard: 0.9 }[lv]; break;
        default: go = false;
      }
      if (go && lv === 'easy' && attack.includes(id) && Math.random() < 0.5) go = false;   // 简单：攻击卡常常留着不用
      if (go) { await g.useCard(p, id); used++; await sleep(g.pace() / 3); }
    }
    if (!g.over && p.jail === 0) await this.useItems(g, p);
  },

  // 磋商
  async negotiate(g, p) {
    const left = () => g.actionsLeft(p) > 0;
    // 0) 联盟快过半、自己却赢不了 → 要位子 / 改投 / 关键时退出
    if (this.shrewd(g, p)) await this.demand(g, p, left);
    // 1) 所在联盟有死敌 → 退出
    if (p.coal && this.conflictsWith(g, p, g.membersOf(p.coal)) && left()) g.negoLeave(p);
    // 2) 使用解除禁令的卡
    for (const id of ['apology', 'noprinciple']) {
      if (p.cards.includes(id) && g.cardUsableBy(p, id) && g.bans.some(b => b.active && (b.a === p.party || b.b === p.party)) && Math.random() < 0.5) await g.useCard(p, id);
    }
    // 3) 独立政党：寻找最大且可加入的联盟
    if (!p.coal && left()) {
      const cands = g.coalitions.filter(c => g.canJoin(p, c.id).ok && !this.conflictsWith(g, p, g.membersOf(c.id)) && !this.helpsOthers(g, p, c))
        .sort((a, b) => g.coalSeats(b.id) - g.coalSeats(a.id) || g.membersOf(b.id).length - g.membersOf(a.id).length);
      for (const c of cands) {
        if (!left()) break;
        if ((await g.negoJoin(p, c.id)) === '成功') break;
      }
      if (!p.coal && left()) {
        const q = g.players.find(q => q !== p && !q.coal && g.canPair(p, q) && !this.conflictsWith(g, p, [q]));
        if (q) await g.negoInvite(p, q, `${p.short}-${q.short}联盟`);
      }
    }
    // 3b) 所在联盟难以过半 → 投靠更有希望的联盟
    if (p.coal && left()) {
      const need = g.threshold(), mine = g.coalSeats(p.coal), own = g.seatsOf(p).length;
      const better = g.coalitions.filter(c => c.id !== p.coal && g.canJoin(p, c.id).ok && !this.conflictsWith(g, p, g.membersOf(c.id)) && !this.helpsOthers(g, p, c))
        .sort((a, b) => g.coalSeats(b.id) - g.coalSeats(a.id))[0];
      if (better) {
        const theirs = g.coalSeats(better.id);
        const tips = theirs < need && theirs + own >= need;
        const bigger = theirs > mine + 3 && g.lap >= 3 && Math.random() < 0.5;
        if (mine < need && (tips || bigger)) await g.negoJoin(p, better.id);
      }
    }
    // 4) 联盟首领：挖角能让本联盟过半的政党
    if (p.coal && left() && g.leaderOf(p.coal) === p) {
      const need = g.threshold(), mine = g.coalSeats(p.coal);
      if (mine < need) {
        const q = g.players.filter(q => q.coal !== p.coal && g.canJoin(q, p.coal).ok && !this.conflictsWith(g, p, [q]) && mine + g.seatsOf(q).length >= need)
          .sort((a, b) => g.seatsOf(a).length - g.seatsOf(b).length)[0];
        if (q) await g.negoInvite(p, q);
      }
    }
    // 4b) 联盟首领：招揽独立政党
    if (p.coal && left() && g.leaderOf(p.coal) === p && Math.random() < 0.6) {
      const q = g.players.find(q => !q.coal && g.canJoin(q, p.coal).ok && !this.conflictsWith(g, p, [q]));
      if (q) await g.negoInvite(p, q);
    }
    // 5) 首相人选
    if (p.coal && left()) {
      const c = g.coal(p.coal);
      const ms = g.membersOf(p.coal).sort((a, b) => g.seatsOf(b).length - g.seatsOf(a).length);
      const wantsPM = this.winRules(p).some(r => /首相/.test(r.text) && !r.text.startsWith('政府'));
      const mePM = c.pm === p.id || (c.pm == null && ms[0] === p);
      if (ms.length > 1 && ((wantsPM && c.pm !== p.id && g.seatsOf(p).length >= g.seatsOf(ms[0]).length - 1) || (c.pm == null && ms[0] === p))) {
        const dpm = ms.find(m => m !== p);
        await g.negoPM(p, p.id, dpm ? dpm.id : null);
      } else if (!mePM && !this.pmOk(g, p, p.coal, c.pm, c.dpm) && left()) {
        // 当前人选违反自己的密令 → 提议符合的人选
        const alt = ms.find(m => this.pmOk(g, p, p.coal, m.id, (ms.find(x => x !== m) || {}).id));
        if (alt) await g.negoPM(p, alt.id, (ms.find(x => x !== alt) || {}).id ?? null);
      }
    }
    // 6) 强制买断适用于本党的行动卡
    for (const x of g.forceBuyable(p)) {
      if (!left()) break;
      if (g.totalVotes(p) - x.c.price >= 60) g.negoForceBuy(p, x.q, x.id);
    }
    // 7) 向盟友交换缺少的选票（以1.2倍万能票换取）
    if (p.coal && left() && Math.random() < 0.5) {
      const t = this.pickType(g, p);
      if (t !== 'W') {
        const ally = g.membersOf(p.coal).filter(m => m !== p).sort((a, b) => b.votes[t] - a.votes[t])[0];
        const amt = 15;
        if (ally && ally.votes[t] >= amt + 20 && p.votes.W >= Math.ceil(amt * 1.2)) {
          const deal = { give: { votes: { W: Math.ceil(amt * 1.2) }, cards: [], seats: [] }, get: { votes: { [t]: amt }, cards: [], seats: [] } };
          await g.negoTrade(p, ally, deal);
        }
      }
    }
  },
};
