// ============ 行动卡、特殊事件、国际事务 ============
'use strict';

// 对指定政党的玩家执行 fn
function P(g, ids, fn) { g.byParty(ids).forEach(fn); }

// ---------------- 行动卡 ----------------
// when: 'turn' 自己回合掷骰前 | 'any' 自己回合或磋商时 | 'react' 被动（受攻击时自动询问）
// parties: 适用政党（null=任何政党）；不适用者不能使用，但适用者可在磋商时以标价强制买断
const ACTION_CARDS = [
  {
    id: 'apology', name: '道歉', price: 40, parties: ['DAP', 'GPS'], when: 'any', copies: 1,
    desc: '公开道歉，永久解除「行动党不能与GPS结盟」的公开规则。',
    use: async (g, u) => { g.liftBan('DAP', 'GPS'); return true; },
  },
  {
    id: 'frame', name: '政治陷害', price: 30, parties: null, when: 'turn', copies: 2,
    desc: '陷害一名敌对玩家入狱2回合。',
    use: async (g, u) => {
      const t = await g.chooseEnemy(u, '选择要陷害入狱的玩家'); if (!t) return false;
      await g.jail(t, 2, '政治陷害', u); return true;
    },
  },
  {
    id: 'keris', name: '马来舞剑', price: 30, parties: ['UMNO'], when: 'turn', copies: 1,
    desc: '巫统青年团大会上舞剑：自己马来票+30，华人票-10。',
    use: async (g, u) => { g.v(u, 'M', 30); g.v(u, 'C', -10); return true; },
  },
  {
    id: 'noprinciple', name: '毫无原则', price: 50, parties: null, when: 'any', copies: 1,
    desc: '无视规则结盟：永久解除所有涉及本党的公开结盟禁令。',
    use: async (g, u) => { g.liftBansOf(u.party); return true; },
  },
  {
    id: 'media', name: '操控媒体', price: 35, parties: null, when: 'react', copies: 2,
    desc: '取消效果：当你成为行动卡或事件的针对目标时，可抵消一次该效果。',
    use: null,
  },
  {
    id: 'lalang', name: '茅草行动', price: 45, parties: null, when: 'turn', copies: 1,
    desc: '1987年式大逮捕：选择两名敌对玩家，各入狱1回合。',
    use: async (g, u) => {
      const a = await g.chooseEnemy(u, '茅草行动：选择第一名目标'); if (!a) return false;
      await g.jail(a, 1, '茅草行动', u);
      const b = await g.chooseEnemy(u, '茅草行动：选择第二名目标', [a]);
      if (b) await g.jail(b, 1, '茅草行动', u);
      return true;
    },
  },
  {
    id: 'isa', name: '内安法令', price: 50, parties: null, when: 'turn', copies: 1,
    desc: '无需审讯扣留：一名敌对玩家入狱3回合。',
    use: async (g, u) => {
      const t = await g.chooseEnemy(u, '选择内安法令扣留对象'); if (!t) return false;
      await g.jail(t, 3, '内安法令', u); return true;
    },
  },
  {
    id: 'sulu', name: '苏禄军入侵', price: 30, parties: null, when: 'turn', copies: 1,
    desc: '2013年拿笃事件：沙巴所有选区降一级；使用者东马土著票+10（团结抗敌）。',
    use: async (g, u) => { g.stateLevel('沙巴', -1); g.v(u, 'B', 10); return true; },
  },
  {
    id: 'parliament', name: '关闭国会/重开国会', price: 40, parties: null, when: 'turn', copies: 1,
    desc: '国会关闭时：暂停磋商与组阁判定2回合；若已关闭则重开。使用者随即前往皇宫觐见。',
    use: async (g, u) => {
      if (g.parliamentClosed > 0) { g.parliamentClosed = 0; g.log('🏛️ 国会重开！'); }
      else { g.parliamentClosed = 2; g.log('🏛️ 国会关闭2回合：暂停磋商与组阁判定。'); }
      await g.moveTo(u, 37, false, true); return true;
    },
  },
  {
    id: 'mco', name: 'MCO', price: 30, parties: null, when: 'turn', copies: 1,
    desc: '行动管制令：所有其他玩家下一次掷骰只能掷1颗骰子。',
    use: async (g, u) => { g.players.filter(p => p !== u).forEach(p => { p.nextDice = 1; }); return true; },
  },
  {
    id: 'blackout', name: '停电投票', price: 45, parties: null, when: 'turn', copies: 1,
    desc: '点票时突然停电：夺取一个敌对玩家的1级选区。',
    use: async (g, u) => {
      const cells = g.board.filter(c => c.type === 'seat' && c.owner != null && c.level === 1 && g.isEnemy(u, g.player(c.owner)));
      const c = await g.chooseCell(u, cells, '选择要夺取的1级选区'); if (!c) return false;
      if (!(await g.protectSeat(g.player(c.owner), c, '停电投票')) || !(await g.harm(g.player(c.owner), '停电投票'))) return true;
      g.transferSeat(c, u); return true;
    },
  },
  {
    id: 'report', name: '举报', price: 35, parties: null, when: 'turn', copies: 2,
    desc: '向反贪会举报：指定一个敌对政党的选区，反贪会特工立刻移到那里，调查选区的主人（对方可用「操控媒体」抵消）。',
    use: async (g, u) => {
      if (g.agent == null) { g.log('（本局没有反贪会特工）'); return false; }
      const cells = g.board.filter(c => c.type === 'seat' && c.owner != null && g.isEnemy(u, g.player(c.owner)) && g.player(c.owner).jail === 0);
      const c = await g.chooseCell(u, cells, '举报：特工要去调查哪个选区？'); if (!c) return false;
      g.agent = c.i; g.ui.render(g);
      await g.investigate(g.player(c.owner), c, `${u.name} 举报`);
      return true;
    },
  },
  {
    id: 'intel', name: '线人情报', price: 30, parties: null, when: 'turn', copies: 2,
    desc: '指定一个敌对政党，打探它一条生效中的密令（优先胜利条件）。玩家打探到的只有自己知道；电脑打探到的会公开爆料。对方可用「操控媒体」抵消。',
    use: async (g, u) => {
      // 还没被 u 知道、也还没被公开的密令（记录的是在对方 hidden 里的位置）
      const unknown = t => t.hidden.map((r, i) => i).filter(i => !(t.exposed || []).includes(i) && !((u.known || {})[t.id] || []).includes(i));
      const cands = g.players.filter(q => g.isEnemy(u, q) && unknown(q).length);
      if (!cands.length) { g.log('（敌对政党的密令你都已经知道了）'); return false; }
      let t;
      if (u.isAI) { const hs = cands.filter(q => !q.isAI); t = hs.length ? hs[Math.floor(Math.random() * hs.length)] : AI.pickEnemy(g, u, cands); }   // 电脑优先打探真人玩家
      else t = await g.ui.choose('🔎 线人情报：打探哪个政党？', cands.map(q => ({ label: `${q.name}（还有 ${unknown(q).length} 条密令你不知道）`, value: q })), { cancel: '取消' });
      if (!t) return false;
      if (!(await g.harm(t, '线人情报'))) return true;
      const pool = unknown(t), wins = pool.filter(i => t.hidden[i].kind === 'win');
      const pickFrom = wins.length ? wins : pool, i = pickFrom[Math.floor(Math.random() * pickFrom.length)], rule = t.hidden[i];
      if (u.isAI) {
        t.exposed = [...(t.exposed || []), i];
        g.log(`🔎 ${u.name} 的线人爆料：${t.name} 的密令是「${rule.text}」`);
        g.cast('card', `线人爆料：${t.name} 的密令`, `「${rule.text}」（${u.name} 打探到并公开）`, u);
      } else {
        u.known = { ...(u.known || {}), [t.id]: [...((u.known || {})[t.id] || []), i] };
        g.log(`🔎 ${u.name} 派线人打探了 ${t.name}`);
        await g.ui.alert(`🔎 线人情报 · ${t.name}`, `你的线人打探到 <b>${t.name}</b> 的一条密令：<div class="evcard"><div class="title">${rule.kind === 'win' ? '★ 胜利条件' : '⚙️ 被动特性'}</div><div class="fx">${rule.text}</div></div><p class="muted">只有你知道。之后在玩家面板看${t.name}时会显示在「已知密令」里。</p>`, '知道了');
      }
      return true;
    },
  },
  {
    id: 'antihop', name: '反跳槽法', price: 35, parties: null, when: 'react', copies: 2,
    desc: '被动：有人用「停电投票」「派钱」抢你的选区，或向你的选区下战书决斗时，可打出抵消（决斗时对方也不用付挑战费）。',
    use: null,
  },
  {
    id: 'byelection', name: '补选', price: 35, parties: null, when: 'turn', copies: 2,
    desc: '指定一个正在坐牢的敌对政党的选区，归零变回无主（对方拿不回投入的选票）。对方可用「操控媒体」抵消。',
    use: async (g, u) => {
      const cells = g.board.filter(c => c.type === 'seat' && c.owner != null && g.player(c.owner).jail > 0 && g.isEnemy(u, g.player(c.owner)));
      const c = await g.chooseCell(u, cells, '补选：哪个选区重新选举？'); if (!c) return false;
      const owner = g.player(c.owner);
      if (!(await g.harm(owner, '补选'))) return true;
      g.log(`🗳️ ${owner.name} 身陷囹圄，${c.name} 举行补选`); g.releaseSeat(c, false); return true;
    },
  },
  {
    id: 'gerrymander', name: '重划选区', price: 25, parties: null, when: 'turn', copies: 2,
    desc: '指定一个无主选区，把门槛中最多 10 千别族群的票改成你最强的族群票（永久改变该选区）。',
    use: async (g, u) => {
      const cells = g.board.filter(c => c.type === 'seat' && c.owner == null && ['M', 'C', 'I', 'B'].some(t => t !== g.maxType(u) && c.req[t] > 0));
      const c = u.isAI ? AI.gerryTarget(g, u) : await g.chooseCell(u, cells, '重划选区：改哪个无主选区？');
      if (!c) { if (!cells.length) g.log('（没有可以重划的无主选区）'); return false; }
      const mine = g.maxType(u); let left = 10;
      ['M', 'C', 'I', 'B'].filter(t => t !== mine).sort((a, b) => c.req[b] - c.req[a]).forEach(t => { const x = Math.min(left, c.req[t]); c.req[t] -= x; c.req[mine] += x; left -= x; });
      g.log(`🗺️ ${c.name} 重划选区，${10 - left} 千门槛改为${VT_NAME[mine]}：${fmtReq(c.req)}`); g.ui.render(g); return true;
    },
  },
  {
    id: 'pollfix', name: '民调造假', price: 20, parties: null, when: 'turn', copies: 2,
    desc: '你的下一场小游戏（回合末小游戏或抢旗赛）成绩加两成。',
    use: async (g, u) => { if (u.pollBoost) { g.log('（民调造假已经生效中）'); return false; } u.pollBoost = true; return true; },
  },
  {
    id: 'money', name: '派钱', price: 40, parties: null, when: 'turn', copies: 2,
    desc: '强制交易：以选区门槛1.3倍的选票（任意类型），强制收购一个敌对玩家的1~2级选区。',
    use: async (g, u) => {
      const cells = g.board.filter(c => c.type === 'seat' && c.owner != null && c.level <= 2 && g.isEnemy(u, g.player(c.owner)) && g.totalVotes(u) >= Math.ceil(c.total * 1.3));
      const c = await g.chooseCell(u, cells, '选择要强制收购的选区（需支付门槛×1.3）'); if (!c) return false;
      const owner = g.player(c.owner);
      if (!(await g.protectSeat(owner, c, '派钱收购')) || !(await g.harm(owner, '派钱收购'))) return true;
      g.payTo(u, owner, Math.ceil(c.total * 1.3), null);
      g.transferSeat(c, u); return true;
    },
  },
  {
    id: 'pardon', name: '元首特赦', price: 40, parties: null, when: 'react', copies: 2,
    desc: '免死金牌：在狱中时可立即出狱；或在被陷害入狱时抵消入狱。',
    use: null,
  },
  {
    id: 'rumor', name: '散播谣言', price: 25, parties: null, when: 'turn', copies: 2,
    desc: '陷害他人失去选票：目标失去其最多的一类选票的15%（至少5千）。',
    use: async (g, u) => {
      const t = await g.chooseEnemy(u, '选择散播谣言的对象'); if (!t) return false;
      if (!(await g.harm(t, '散播谣言'))) return true;
      const k = g.maxType(t); g.v(t, k, -Math.max(5, Math.round(t.votes[k] * 0.15))); return true;
    },
  },
  {
    id: 'casino', name: '关闭赌场', price: 30, parties: ['PAS'], when: 'turn', copies: 1,
    desc: '伊党主张关闭赌场：所有华人政党华人票-10，使用者马来票+10。',
    use: async (g, u) => { P(g, GROUP.CHINESE, p => g.v(p, 'C', -10)); g.v(u, 'M', 10); return true; },
  },
  {
    id: 'jawi', name: '爪夷文', price: 25, parties: ['UMNO', 'PAS', 'BERSATU', 'PEJUANG', 'AMANAH'], when: 'turn', copies: 1,
    desc: '2019年华小爪夷书法课争议：使用者马来票+15；所有华人政党华人票-8（但也激起华社团结，各得万能+3）。',
    use: async (g, u) => { g.v(u, 'M', 15); P(g, GROUP.CHINESE, p => { g.v(p, 'C', -8); g.v(p, 'W', 3); }); return true; },
  },
  {
    id: 'phantom', name: '幽灵选票', price: 30, parties: null, when: 'turn', copies: 2,
    desc: '获得25千任选类型选票；但有25%几率被揭发，选票没收并入狱1回合。',
    use: async (g, u) => {
      const t = await g.chooseType(u, '幽灵选票：选择要增加的选票类型');
      if (Math.random() < 0.25) { g.log(`👻 ${u.name} 的幽灵选票被揭发！`); await g.jail(u, 1, '幽灵选票', null, true); }
      else g.v(u, t, 25);
      return true;
    },
  },
  {
    id: 'mosquito', name: '蚊子脚车', price: 20, parties: null, when: 'turn', copies: 1,
    desc: '被蚊子脚车党拦路：一名敌对玩家退回起点（不领取过起点奖励）。',
    use: async (g, u) => {
      const t = await g.chooseEnemy(u, '选择退回起点的玩家'); if (!t) return false;
      if (!(await g.harm(t, '蚊子脚车'))) return true;
      t.pos = 0; g.log(`🚲 ${t.name} 被拦下，退回起点。`); return true;
    },
  },
  {
    id: 'flood', name: '闪电水灾', price: 35, parties: null, when: 'turn', copies: 1,
    desc: '解散国会、在水灾季提前大选：所有2级以上的选区降一级；吉兰丹/登嘉楼/彭亨选区的主人每区失去5千万能票。',
    use: async (g, u) => {
      g.board.filter(c => c.type === 'seat' && c.level >= 2).forEach(c => { c.level--; });
      g.board.filter(c => c.type === 'seat' && c.owner != null && ['吉兰丹', '登嘉楼', '彭亨'].includes(c.state)).forEach(c => g.v(g.player(c.owner), 'W', -5));
      g.log('🌊 国会解散！所有2级以上选区降一级。'); return true;
    },
  },
  {
    id: 'bumi', name: '土著议程', price: 25, parties: ['UMNO', 'PAS', 'BERSATU', 'PEJUANG', 'AMANAH', 'GPS', 'GRS'], when: 'turn', copies: 1,
    desc: '使用者马来票+15，东马土著票+15。',
    use: async (g, u) => { g.v(u, 'M', 15); g.v(u, 'B', 15); return true; },
  },
  {
    id: '5g', name: '设立5G', price: 30, parties: null, when: 'turn', copies: 2,
    desc: '升级自己的一个选区（免费，最高3级）。',
    use: async (g, u) => {
      const cells = g.seatsOf(u).filter(c => c.level < 3);
      const c = await g.chooseCell(u, cells, '选择要升级的选区'); if (!c) return false;
      c.level++; g.log(`📶 ${u.name} 升级 ${c.name} 至 ${c.level} 级`); return true;
    },
  },
  {
    id: 'gst', name: 'GST', price: 30, parties: null, when: 'turn', copies: 1,
    desc: '开征消费税：每名其他玩家向你缴纳5千万能票；但民怨使你马来票与华人票各-5%。',
    use: async (g, u) => {
      g.players.filter(p => p !== u).forEach(p => g.payTo(p, u, 5, 'W'));
      g.vp(u, 'M', -0.05); g.vp(u, 'C', -0.05); return true;
    },
  },
  {
    id: 'uec', name: '承认统考', price: 30, parties: ['DAP', 'MCA', 'GERAKAN', 'PKR'], when: 'turn', copies: 1,
    desc: '承认独中统考文凭：使用者华人票+25，马来票-8。',
    use: async (g, u) => { g.v(u, 'C', 25); g.v(u, 'M', -8); return true; },
  },
  {
    id: 'secret', name: '秘密行动', price: 35, parties: null, when: 'turn', copies: 2,
    desc: '特别会议：立即召开一次政党磋商，且使用者本次可多执行2个磋商动作。',
    use: async (g, u) => { await g.negotiation(true, u); return true; },
  },
  {
    id: 'intl', name: '国际事务', price: 0, parties: null, when: 'instant', copies: 3,
    desc: '抽到时立即触发一则随机国际事务，影响所有政党。',
    use: null,
  },
];

// ---------------- 特殊事件（命运格） ----------------
// v: 背景是否已核实；bg: 背景简述；fx 描述在 text
const EVENTS = [
  { name: '鸡奸案', v: 1, bg: '1998年与2008年安华两度被控鸡奸，1998年案引发烈火莫熄运动。',
    text: '公正党入狱2回合；但同情票涌现：公正党马来票+15%、华人票+10%；国阵各党华人票-5%。',
    fx: async g => { const p = g.byParty(['PKR'])[0]; if (p) { await g.jail(p, 2, '鸡奸案'); g.vp(p, 'M', 0.15); g.vp(p, 'C', 0.10); } P(g, GROUP.BN, x => g.vp(x, 'C', -0.05)); } },
  { name: '一马贪污', v: 1, bg: '一马发展公司（1MDB）资金被挪用，前首相纳吉2020年被判有罪。',
    text: '巫统所有选票-15%；马华、国大党万能票-10%；希盟各党万能票+8。',
    fx: async g => { P(g, ['UMNO'], p => VT.forEach(t => g.vp(p, t, -0.15))); P(g, ['MCA', 'MIC'], p => g.vp(p, 'W', -0.10)); P(g, GROUP.PH, p => g.v(p, 'W', 8)); } },
  { name: '政治海啸', v: 1, bg: '2008年大选国阵失去国会三分之二多数，并丢失槟城、雪兰莪、霹雳、吉打、吉兰丹州政权。',
    text: '国阵成员在槟城、雪兰莪、霹雳、吉打的选区降一级；希盟各党华人票+15、印度票+10。',
    fx: async g => { ['槟城', '雪兰莪', '霹雳', '吉打'].forEach(s => g.stateLevel(s, -1, p => GROUP.BN.includes(p.party))); P(g, GROUP.PH, p => { g.v(p, 'C', 15); g.v(p, 'I', 10); }); } },
  { name: '马来海啸', v: 1, bg: '2018年第14届大选，大量马来选票流向希盟与伊党，国阵首次失去联邦政权。',
    text: '巫统马来票-20%；土团、公正党、诚信党马来票+15；伊党马来票+8。',
    fx: async g => { P(g, ['UMNO'], p => g.vp(p, 'M', -0.20)); P(g, ['BERSATU', 'PKR', 'AMANAH'], p => g.v(p, 'M', 15)); P(g, ['PAS'], p => g.v(p, 'M', 8)); } },
  { name: '马来觉醒', v: 1, bg: '2018—2019年巫统与伊党联办「马来人崛起」「团结大集会」等以马来穆斯林权益为主题的集会。',
    text: '巫统、伊党马来票+15；行动党、公正党马来票-15%；诚信党马来票-10。',
    fx: async g => { P(g, ['UMNO', 'PAS'], p => g.v(p, 'M', 15)); P(g, ['DAP', 'PKR'], p => g.vp(p, 'M', -0.15)); P(g, ['AMANAH'], p => g.v(p, 'M', -10)); } },
  { name: '宫保鸡丁', v: 0, bg: '谐音梗：「宫」指皇宫、「保」指保住、「鸡丁」指纳吉和慕尤丁，讽刺两人靠王宫保住政权。',
    text: '席位最多的政党获得一张「元首特赦」（被皇宫保住）；巫统和土团各得5千万能票。',
    fx: async g => { const top = [...g.players].sort((a, b) => g.seatsOf(b).length - g.seatsOf(a).length || g.totalVotes(b) - g.totalVotes(a))[0]; top.cards.push('pardon'); g.logs.push(`　└ ${top.name} 获得「元首特赦」`); P(g, ['UMNO', 'BERSATU'], p => g.v(p, 'W', 5)); } },
  { name: '喜来登政变', v: 1, bg: '2020年2月土团退出希盟、公正党部分议员出走，希盟政府垮台。',
    text: '土团立即退出所在联盟（成为独立政党）；若公正党与土团都在场，公正党随机一个选区转归土团；希盟各党万能票-10%。',
    fx: async g => { const b = g.byParty(['BERSATU'])[0]; if (b && b.coal) g.leaveCoalition(b, true, true); const k = g.byParty(['PKR'])[0]; if (b && k) { const s = g.seatsOf(k); if (s.length) g.transferSeat(s[Math.floor(Math.random() * s.length)], b); } P(g, GROUP.PH, p => g.vp(p, 'W', -0.10)); } },
  { name: 'Bersih集会', v: 1, bg: '2007年起净选盟多次举行要求公平选举的集会。',
    text: '当前最大联盟（执政方）各党华人票-10%；其余玩家华人票+8、万能票+5；吉隆坡选区若有主人则升一级。',
    fx: async g => { const gov = g.govPlayers(); g.players.forEach(p => { if (gov.includes(p)) g.vp(p, 'C', -0.10); else { g.v(p, 'C', 8); g.v(p, 'W', 5); } }); g.stateLevel('吉隆坡', +1); } },
  { name: '513', v: 1, bg: '1969年大选后发生五一三种族冲突，国会暂停，由国家行动理事会执政至1971年。',
    text: '国会暂停2回合（暂停磋商与组阁判定）；所有玩家华人票-10%、马来票-5%。',
    fx: async g => { g.parliamentClosed = Math.max(g.parliamentClosed, 2); g.players.forEach(p => { g.vp(p, 'C', -0.10); g.vp(p, 'M', -0.05); }); } },
  { name: '濒海战舰丑闻', v: 1, bg: '国防部斥资数十亿令吉的濒海战斗舰项目，至2022年仍未交付一艘。',
    text: '巫统马来票-10%、万能票-15；霹雳（红土坎船厂）选区若属国阵则降一级。',
    fx: async g => { P(g, ['UMNO'], p => { g.vp(p, 'M', -0.10); g.v(p, 'W', -15); }); g.stateLevel('霹雳', -1, p => GROUP.BN.includes(p.party)); } },
  { name: '刘特佐', v: 1, bg: '一马公司案核心人物刘特佐至今在逃。',
    text: '抽到者获得刘特佐的30千万能票；但有50%几率被追查：没收并入狱2回合。巫统万能票-10%。',
    fx: async g => { const d = g.drawer; if (Math.random() < 0.5) { g.log('🕵️ 资金被追查！'); await g.jail(d, 2, '刘特佐', null, true); } else g.v(d, 'W', 30); P(g, ['UMNO'], p => g.vp(p, 'W', -0.10)); } },
  { name: '蒙古女郎', v: 1, bg: '2006年蒙古籍翻译员阿尔丹杜雅遭杀害，案件与鲉鱼级潜艇采购案相关联。',
    text: '巫统马来票-10%、华人票-15%；国阵其他成员华人票-10%。',
    fx: async g => { P(g, ['UMNO'], p => { g.vp(p, 'M', -0.10); g.vp(p, 'C', -0.15); }); P(g, ['MCA', 'MIC'], p => g.vp(p, 'C', -0.10)); } },
  { name: '公寓养牛', v: 1, bg: '2011—2012年国家养牛中心（NFC）贷款被指用于购买公寓，森美兰金马士养牛计划成为丑闻。',
    text: '巫统马来票-10%；伊党马来票+8；森美兰选区若属国阵则降一级。',
    fx: async g => { P(g, ['UMNO'], p => g.vp(p, 'M', -0.10)); P(g, ['PAS'], p => g.v(p, 'M', 8)); g.stateLevel('森美兰', -1, p => GROUP.BN.includes(p.party)); } },
  { name: '沙砂分裂', v: 1, bg: '沙巴、砂拉越要求落实《1963年马来西亚协议》；2018年砂州成员党退出国阵组成GPS。',
    text: '沙巴、砂拉越选区若属半岛政党则降一级；GPS、GRS东马土著票+20；其他玩家东马土著票-20%。',
    fx: async g => { ['沙巴', '砂拉越'].forEach(s => g.stateLevel(s, -1, p => !GROUP.EM.includes(p.party))); g.players.forEach(p => { if (GROUP.EM.includes(p.party)) g.v(p, 'B', 20); else g.vp(p, 'B', -0.20); }); } },
  { name: '大水灾', v: 1, bg: '2014年东海岸大水灾、2021年巴生谷大水灾，政府救灾反应饱受批评。',
    text: '吉兰丹、登嘉楼、彭亨所有选区降一级；执政方各党万能票-10。',
    fx: async g => { ['吉兰丹', '登嘉楼', '彭亨'].forEach(s => g.stateLevel(s, -1)); g.govPlayers().forEach(p => g.v(p, 'W', -10)); } },
  { name: 'TIMAH', v: 1, bg: '2021年本地威士忌品牌「Timah」被伊党等指冒犯穆斯林，内阁最终允许保留名称。',
    text: '伊党马来票+10、华人票-10；行动党华人票+5。',
    fx: async g => { P(g, ['PAS'], p => { g.v(p, 'M', 10); g.v(p, 'C', -10); }); P(g, ['DAP'], p => g.v(p, 'C', 5)); } },
  { name: '性爱光碟', v: 1, bg: '2008年马华蔡细历性爱光碟曝光后辞职，后来却当选马华总会长；2019年亦有部长被指涉性爱视频。',
    text: '马华华人票-15%，但「浪子回头」万能票+10；公正党马来票-5%。',
    fx: async g => { P(g, ['MCA'], p => { g.vp(p, 'C', -0.15); g.v(p, 'W', 10); }); P(g, ['PKR'], p => g.vp(p, 'M', -0.05)); } },
  { name: 'Love in the air', v: 1, bg: '2013年大选马华候选人翻唱《Love is in the Air》宣传视频被网民嘲讽，马华该届议席减半。',
    text: '马华华人票-10%；行动党华人票+10。',
    fx: async g => { P(g, ['MCA'], p => g.vp(p, 'C', -0.10)); P(g, ['DAP'], p => g.v(p, 'C', 10)); } },
  { name: 'Lynas', v: 1, bg: '2011—2012年彭亨关丹莱纳斯稀土厂引发「绿色盛会」反稀土运动。',
    text: '彭亨选区若属执政方则降一级；行动党、公正党华人票+10。',
    fx: async g => { const gov = g.govPlayers(); g.stateLevel('彭亨', -1, p => gov.includes(p)); P(g, ['DAP', 'PKR'], p => g.v(p, 'C', 10)); } },
  { name: '哆啦A梦', v: 1, bg: '2020年行动管制令期间，妇女部海报建议妻子学「哆啦A梦」的声音跟丈夫说话，引发嘲讽。',
    text: '土团马来票-5%、华人票-10%；执政方各党万能票-8。',
    fx: async g => { P(g, ['BERSATU'], p => { g.vp(p, 'M', -0.05); g.vp(p, 'C', -0.10); }); g.govPlayers().forEach(p => g.v(p, 'W', -8)); } },
  { name: '纳吉拜年', v: 1, bg: '纳吉以「阿Jib哥」形象向华社拜年拉票，但2013年大选华人选票仍大幅流向反对党。',
    text: '巫统花费10千万能票，华人票+5；行动党华人票+10。',
    fx: async g => { P(g, ['UMNO'], p => { g.v(p, 'W', -10); g.v(p, 'C', 5); }); P(g, ['DAP'], p => g.v(p, 'C', 10)); } },
  { name: '海底隧道', v: 1, bg: '槟城海底隧道计划涉贪案，林冠英于2020年被起诉。',
    text: '行动党华人票-10%、万能票-10；槟城选区若属行动党则降一级。',
    fx: async g => { P(g, ['DAP'], p => { g.vp(p, 'C', -0.10); g.v(p, 'W', -10); }); g.stateLevel('槟城', -1, p => p.party === 'DAP'); } },
  { name: '拉曼大学', v: 1, bg: '拉曼大学学院由马华创办；2018年希盟政府要求其与马华脱钩并调整拨款，引发争议。',
    text: '马华华人票+15；行动党华人票-8。',
    fx: async g => { P(g, ['MCA'], p => g.v(p, 'C', 15)); P(g, ['DAP'], p => g.v(p, 'C', -8)); } },
  { name: '潜水艇', v: 1, bg: '2002年鲉鱼级潜艇采购案被指涉及巨额佣金，法国司法机构曾展开调查。',
    text: '巫统万能票-10；抽到者可选一名玩家失去8千万能票（翻旧账）。',
    fx: async g => { P(g, ['UMNO'], p => g.v(p, 'W', -10)); const t = await g.chooseEnemy(g.drawer, '潜水艇：翻谁的旧账？'); if (t && await g.harm(t, '潜水艇')) g.v(t, 'W', -8); } },
  { name: '温水杀菌', v: 1, bg: '2020年3月卫生部长阿当峇峇称喝温水可以杀死冠病病毒，遭医学界驳斥。',
    text: '巫统万能票-8；执政方各党所有选票-3%。',
    fx: async g => { P(g, ['UMNO'], p => g.v(p, 'W', -8)); g.govPlayers().forEach(p => VT.forEach(t => g.vp(p, t, -0.03))); } },
  { name: '国会粗话', v: 1, bg: '2018年8月7日，国阵京那巴当岸国会议员邦莫达在下议院辩论时对希盟议员喊出「F*** you」，两个月后在国会公开道歉。',
    text: '抽到者选择一名玩家对骂：双方各失去其最多类型选票的5千。',
    fx: async g => { const d = g.drawer; const t = await g.chooseEnemy(d, '国会粗话：选择对骂对象'); g.v(d, g.maxType(d), -5); if (t) g.v(t, g.maxType(t), -5); } },
  { name: '吊销酒牌', v: 1, bg: '2020年吉隆坡市政局宣布禁止杂货店、便利店和中药行售卖烈酒，时任联邦直辖区部长为巫统的安努亚慕萨。',
    text: '巫统、伊党华人票-15%；马华华人票-5%；吉隆坡选区若属国阵或国盟则降一级。',
    fx: async g => { P(g, ['UMNO', 'PAS'], p => g.vp(p, 'C', -0.15)); P(g, ['MCA'], p => g.vp(p, 'C', -0.05)); g.stateLevel('吉隆坡', -1, p => [...GROUP.BN, ...GROUP.PN].includes(p.party)); } },
  { name: '支持塔利班', v: 1, bg: '2021年8月伊党国际事务委员会主席发文祝贺塔利班「胜利」，引发抨击。',
    text: '伊党华人、印度、东马土著票各-20%；马来票+5。',
    fx: async g => { P(g, ['PAS'], p => { ['C', 'I', 'B'].forEach(t => g.vp(p, t, -0.20)); g.v(p, 'M', 5); }); } },
  { name: '倒汤悬案', v: 1, bg: '2021年6月，甲洞一名炖汤小贩称遭3名警员勒索3000令吉、炖汤也被倒掉，引起全国关注；他其后改口撤回报案，后又坚称确实遭勒索。同年8月他被控报假案，最后被判守行为两年。',
    text: '一名随机玩家莫名失去10千随机选票，真相无人知晓；抽到者借题发挥得5千万能票。',
    fx: async g => { const t = g.players[Math.floor(Math.random() * g.players.length)]; g.v(t, VT[Math.floor(Math.random() * 5)], -10); g.v(g.drawer, 'W', 5); } },
  { name: '最后一里路', v: 1, bg: '指承认独中统考文凭。2015年马华魏家祥称政府全面承认统考「只差一步」；2018年大选国阵首次把统考（附带条件）写进竞选宣言，宣称要走完「最后一里路」，被林冠英讥为「走不完的最后一里路」，此后成了「永远差一步」的代名词。',
    text: '永远差一步：抽到者移到前方最近无主选区的前一格（不执行格子效果）；华人政党各得5千华人票（又燃起希望）。',
    fx: async g => {
      const d = g.drawer; P(g, GROUP.CHINESE, p => g.v(p, 'C', 5));
      if (d.jail > 0) return;
      for (let k = 1; k < 50; k++) {
        const c = g.board[(d.pos + k) % 50];
        if (c.type === 'seat' && c.owner == null) {
          if (k === 1) { g.logs.push(`　└ ${d.name} 已经在 ${c.name} 前一格，还是差一步`); return; }
          await g.moveTo(d, (d.pos + k - 1) % 50, true, false); g.logs.push(`　└ ${d.name} 停在 ${c.name} 前一格，永远差一步`); return;
        }
      }
      g.log('已无无主选区。');
    } },
  { name: '红衫军', v: 1, bg: '2015年9月16日「马来人尊严集会」（红衫军），部分参与者进入茨厂街引发紧张。',
    text: '巫统马来票+10、华人票-20%；马华华人票-10%；吉隆坡选区若属国阵则降一级。',
    fx: async g => { P(g, ['UMNO'], p => { g.v(p, 'M', 10); g.vp(p, 'C', -0.20); }); P(g, ['MCA'], p => g.vp(p, 'C', -0.10)); g.stateLevel('吉隆坡', -1, p => GROUP.BN.includes(p.party)); } },
  { name: '教师强奸玩笑', v: 1, bg: '2021年中学生艾茵在TikTok揭发老师在课堂开强奸玩笑，引发全国讨论。',
    text: '所有玩家万能票-3；希盟各党（年轻选民）万能票+8。',
    fx: async g => { g.players.forEach(p => g.v(p, 'W', -3)); P(g, GROUP.PH, p => g.v(p, 'W', 8)); } },
  { name: '童婚不算强奸', v: 1, bg: '2017年巫统籍国会议员沙布丁在辩论中称强奸犯可与受害者结婚，并称部分12岁女孩已适合结婚。',
    text: '巫统华人、印度票各-10%，马来票-5%；槟城选区若属巫统则降一级。',
    fx: async g => { P(g, ['UMNO'], p => { g.vp(p, 'C', -0.10); g.vp(p, 'I', -0.10); g.vp(p, 'M', -0.05); }); g.stateLevel('槟城', -1, p => p.party === 'UMNO'); } },
  { name: '我的大哥中国', v: 1, bg: '2021年外长希山慕丁访华时称中国为「大哥」，遭批评有失外交分寸。',
    text: '巫统马来票-8%；公正党（带头批评）马来票+5。',
    fx: async g => { P(g, ['UMNO'], p => g.vp(p, 'M', -0.08)); P(g, ['PKR'], p => g.v(p, 'M', 5)); } },
  { name: '回中国论', v: 1, bg: '「滚回中国」等言论屡次出现，引发华社反弹。',
    text: '巫统、伊党、土团马来票+5、华人票-25%；行动党、马华、民政华人票+10。',
    fx: async g => { P(g, ['UMNO', 'PAS', 'BERSATU'], p => { g.v(p, 'M', 5); g.vp(p, 'C', -0.25); }); P(g, GROUP.CHINESE, p => g.v(p, 'C', 10)); } },
  { name: 'Is a prank', v: 1, bg: '泛指大马网红爱拍恶作剧影片、出事后用一句「It’s a prank」带过。例如2021年10月，有YouTuber把外卖骑手骗到士毛月的墓园送餐，遭网民炮轰。',
    text: '恶作剧！两名随机玩家互换位置（不触发格子效果）。',
    fx: async g => { const ps = [...g.players].sort(() => Math.random() - 0.5); if (ps.length >= 2) { const t = ps[0].pos; ps[0].pos = ps[1].pos; ps[1].pos = t; g.log(`🤡 ${ps[0].name} 与 ${ps[1].name} 互换位置`); } } },
  { name: '马华抖音', v: 1, bg: '马华近年经营中文TikTok账号拉拢年轻选民；2025年5月，马华称账号至少9个视频被无预警下架，在马新两地看不到。',
    text: '马华华人票+10、万能票+5；若马华不在场，所有华人政党华人票+3。',
    fx: async g => { const m = g.byParty(['MCA']); if (m.length) m.forEach(p => { g.v(p, 'C', 10); g.v(p, 'W', 5); }); else P(g, GROUP.CHINESE, p => g.v(p, 'C', 3)); } },
  { name: '青蛙跳', v: 1, bg: '政客跳槽（「青蛙」）屡次改变政权，国会于2022年通过反跳槽法。',
    text: '抽到者可立即改投任一联盟或退出联盟（无需对方首领同意，但仍受公开规则限制），并获得5千万能票。',
    fx: async g => { await g.frogJump(g.drawer); g.v(g.drawer, 'W', 5); } },
  { name: '我爱华人', v: 1, bg: '巫统的达祖丁以冒犯华社的言论闻名，2015年10月曾扬言要「掌掴」到国外投诉的华人。据称他在2016年一场新春团拜上高喊「我爱华人，华人也爱我」，澄清自己不是种族主义者（这句原话与日期未核实）。',
    text: '抽到者若为马来政党：华人票+10；否则：马来票+10。',
    fx: async g => { const d = g.drawer; if (GROUP.MALAY.includes(d.party)) g.v(d, 'C', 10); else g.v(d, 'M', 10); } },
  { name: 'Disneyland', v: 1, bg: '2022年马六甲州行政议员称迪士尼乐园将落户马六甲，后被证实并无此事，沦为笑柄。',
    text: '马六甲选区的主人每区失去8千万能票。',
    fx: async g => { g.board.filter(c => c.type === 'seat' && c.state === '马六甲' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', -8)); } },
  { name: '共产行动党', v: 1, bg: '行动党长期被政敌抹黑为「共产党」。',
    text: '行动党马来票-30%；巫统、伊党马来票+5。',
    fx: async g => { P(g, ['DAP'], p => g.vp(p, 'M', -0.30)); P(g, ['UMNO', 'PAS'], p => g.v(p, 'M', 5)); } },
  { name: '断槟城供水', v: 1, bg: '吉打州务大臣（伊党）沙努西多次就慕达河水源争议扬言向槟城收费或断水。',
    text: '伊党马来票+8、华人票-15%；槟城选区的主人华人票+8；吉打选区若属伊党则升一级。',
    fx: async g => { P(g, ['PAS'], p => { g.v(p, 'M', 8); g.vp(p, 'C', -0.15); }); g.board.filter(c => c.type === 'seat' && c.state === '槟城' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'C', 8)); g.stateLevel('吉打', +1, p => p.party === 'PAS'); } },
  { name: '取消过路费', v: 1, bg: '希盟2018年竞选宣言承诺逐步取消大道收费，执政后未能兑现。',
    text: '希盟各党万能票-10%、马来票-5%。',
    fx: async g => { P(g, GROUP.PH, p => { g.vp(p, 'W', -0.10); g.vp(p, 'M', -0.05); }); } },
  { name: 'LGBT', v: 1, bg: 'LGBT议题在马来西亚屡成政治攻防焦点，政治人物相关言论常引发争议。',
    text: '伊党、巫统马来票+8；行动党、公正党马来票-8%。',
    fx: async g => { P(g, ['PAS', 'UMNO'], p => g.v(p, 'M', 8)); P(g, ['DAP', 'PKR'], p => g.vp(p, 'M', -0.08)); } },
  { name: 'PTPTN', v: 1, bg: '希盟曾承诺月薪未达4000令吉者可延后偿还国家高教基金贷款，执政后引发争议。',
    text: '希盟各党万能票-8；抽到者（讨好年轻人）万能票+10。',
    fx: async g => { P(g, GROUP.PH, p => g.v(p, 'W', -8)); g.v(g.drawer, 'W', 10); } },
  { name: '华人用筷子', v: 1, bg: '2021年12月马哈迪称华人用筷子吃饭等因素使其未完全融入社会，引发争议。',
    text: '祖国斗士党华人票-30%；土团华人票-10%；行动党华人票+8。',
    fx: async g => { P(g, ['PEJUANG'], p => g.vp(p, 'C', -0.30)); P(g, ['BERSATU'], p => g.vp(p, 'C', -0.10)); P(g, ['DAP'], p => g.v(p, 'C', 8)); } },
  { name: '6万年基因', v: 1, bg: '有学者声称马来人DNA可追溯至约6万年前，被引用于「谁是原住民」的争论，但未获学术期刊证实。',
    text: '所有马来政党马来票+6；所有玩家华人票-3%。',
    fx: async g => { P(g, GROUP.MALAY, p => g.v(p, 'M', 6)); g.players.forEach(p => g.vp(p, 'C', -0.03)); } },
  { name: '拿回新加坡', v: 1, bg: '2022年马哈迪称马来西亚应要求归还新加坡及廖内群岛，引发两国舆论反弹。',
    text: '祖国斗士党马来票+8、华人票-15%；柔佛选区的主人万能票-5。',
    fx: async g => { P(g, ['PEJUANG'], p => { g.v(p, 'M', 8); g.vp(p, 'C', -0.15); }); g.board.filter(c => c.type === 'seat' && c.state === '柔佛' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', -5)); } },
  { name: '竞选宣言并非圣经论', v: 1, bg: '2018年马哈迪称竞选宣言「不是圣经」，被视为为未兑现承诺开脱。',
    text: '希盟各党万能票-8%；土团、祖国斗士党万能票-5%。',
    fx: async g => { P(g, GROUP.PH, p => g.vp(p, 'W', -0.08)); P(g, ['BERSATU', 'PEJUANG'], p => g.vp(p, 'W', -0.05)); } },
  { name: 'MH370', v: 1, bg: '2014年3月8日马航MH370航班失联，举国哀悼。',
    text: '全国哀悼：所有选区停收选票1回合；执政方各党万能票-5。',
    fx: async g => { g.rentFreeze = Math.max(g.rentFreeze, 1); g.govPlayers().forEach(p => g.v(p, 'W', -5)); } },
  { name: '关闭华小', v: 1, bg: '2019—2021年间有团体入禀法庭或发表言论要求废除母语学校，引发华社反弹。',
    text: '行动党、马华、民政华人票+15；其他马来政党华人票-15%。',
    fx: async g => { P(g, GROUP.CHINESE, p => g.v(p, 'C', 15)); P(g, GROUP.MALAY, p => g.vp(p, 'C', -0.15)); } },
  { name: '卖国产车', v: 1, bg: '2017年国阵政府将宝腾49.9%股权售予中国吉利，马哈迪批评「出卖国产车」。',
    text: '巫统马来票-10%；祖国斗士党马来票+8。',
    fx: async g => { P(g, ['UMNO'], p => g.vp(p, 'M', -0.10)); P(g, ['PEJUANG'], p => g.v(p, 'M', 8)); } },
  { name: '椰子巫师', v: 1, bg: '2014年「国家巫师」在吉隆坡国际机场用椰子作法寻找MH370，成为国际笑柄。',
    text: '巫师作法：抽到者被随机传送到棋盘任一格，并执行该格效果（不领过起点奖励）。',
    fx: async g => { await g.moveTo(g.drawer, Math.floor(Math.random() * 50), false, true); } },
  { name: '炸香蕉存钱买钻石', v: 1, bg: '讽刺前首相夫人罗斯玛。网民流传她被问到如何买得起奢侈品时说是「从小开始储蓄」，引来大量模因；2011年一枚约2440万令吉（约800万美元）的钻戒风波更让她成为话题，珠宝商事后称她只是看过、没有买下。（「炸香蕉」与储蓄原话未找到出处）',
    text: '巫统万能票-15；抽到者若非巫统则得5千万能票。',
    fx: async g => { P(g, ['UMNO'], p => g.v(p, 'W', -15)); if (g.drawer.party !== 'UMNO') g.v(g.drawer, 'W', 5); } },
  { name: '联合国使用马来文发言', v: 1, bg: '2022年9月首相依斯迈沙必里在联合国大会以马来语发表国家声明。',
    text: '巫统马来票+12；所有马来政党马来票+3。',
    fx: async g => { P(g, ['UMNO'], p => g.v(p, 'M', 12)); P(g, GROUP.MALAY, p => g.v(p, 'M', 3)); } },
  { name: '海外选票', v: 1, bg: '2018年大选大批海外选民自费回国投票（#PulangMengundi）。',
    text: '所有非执政方玩家万能票+8。',
    fx: async g => { const gov = g.govPlayers(); g.players.filter(p => !gov.includes(p)).forEach(p => g.v(p, 'W', 8)); } },
  { name: '赵明福跳楼悬案', v: 1, bg: '2009年行动党政治秘书赵明福在反贪会雪州办事处坠楼身亡，死因至今未明。',
    text: '行动党华人票+15；巫统、马华华人票-10%。',
    fx: async g => { P(g, ['DAP'], p => g.v(p, 'C', 15)); P(g, ['UMNO', 'MCA'], p => g.vp(p, 'C', -0.10)); } },
  { name: '烈火莫熄', v: 1, bg: '1998年安华被革职后爆发「烈火莫熄」（Reformasi）改革运动。',
    text: '公正党马来票+15、万能票+10；若公正党在狱中则立即出狱。',
    fx: async g => { P(g, ['PKR'], p => { g.v(p, 'M', 15); g.v(p, 'W', 10); if (p.jail > 0) { p.jail = 0; g.log(`🔥 ${p.name} 出狱！`); } }); } },
  { name: 'Super ring', v: 1, bg: '2020年纳吉晒吃「Super Ring」零食嘲讽政敌，其被判有罪后反遭网民以同一零食嘲讽。',
    text: '巫统马来票+5、华人票-10%；抽到者若非巫统得3千万能票。',
    fx: async g => { P(g, ['UMNO'], p => { g.v(p, 'M', 5); g.vp(p, 'C', -0.10); }); if (g.drawer.party !== 'UMNO') g.v(g.drawer, 'W', 3); } },
  { name: '华人还要什么', v: 1, bg: '2013年大选后《马来前锋报》以「华人还要什么？」作头版标题。',
    text: '马华华人票-20%；巫统马来票+8。',
    fx: async g => { P(g, ['MCA'], p => g.vp(p, 'C', -0.20)); P(g, ['UMNO'], p => g.v(p, 'M', 8)); } },
  { name: 'Gangnam style', v: 1, bg: '2013年国阵在槟城新春活动请来PSY，纳吉问「准备好迎接国阵吗？」群众高喊「No!」。',
    text: '国阵各党华人票-10%；槟城选区若属国阵则降一级。',
    fx: async g => { P(g, GROUP.BN, p => g.vp(p, 'C', -0.10)); g.stateLevel('槟城', -1, p => GROUP.BN.includes(p.party)); } },
  { name: '投蓝啊不然Tarik lesen', v: 0, bg: '相传国阵在古来夜市拜票时对小贩说，不投蓝就吊销执照。',
    text: '若抽到者为国阵政党：向每名其他玩家收取3千万能票；否则国阵各党华人票-5%。',
    fx: async g => { const d = g.drawer; if (GROUP.BN.includes(d.party)) g.players.filter(p => p !== d).forEach(p => g.payTo(p, d, 3, 'W')); else P(g, GROUP.BN, p => g.vp(p, 'C', -0.05)); } },
  { name: '举白旗', v: 1, bg: '2021年7月疫情期间民间发起「举白旗」求助运动，民众互助。',
    text: '执政方各党万能票-10%；所有玩家各拿出3千万能票，全部送给选票最少的玩家。',
    fx: async g => { g.govPlayers().forEach(p => g.vp(p, 'W', -0.10)); const poor = g.poorest(); g.players.filter(p => p !== poor).forEach(p => g.payTo(p, poor, 3, 'W')); } },
  { name: '侮辱皇室', v: 1, bg: '多名政治人物曾因涉嫌侮辱皇室被以煽动法令调查。',
    text: '抽到者失言：入狱1回合（可用元首特赦/操控媒体抵消）。',
    fx: async g => { await g.jail(g.drawer, 1, '侮辱皇室'); } },
  { name: '华人富有论', v: 1, bg: '2020年7月，前首相马哈迪接受香港《亚洲时报》访问时称大马华人「是富有的一群」、多住在城市，认为这是「不健康的趋势」，引发华社批评。',
    text: '华人政党华人票-5%；马来政党马来票+5。',
    fx: async g => { P(g, GROUP.CHINESE, p => g.vp(p, 'C', -0.05)); P(g, GROUP.MALAY, p => g.v(p, 'M', 5)); } },
  { name: '反对盆舞节', v: 1, bg: '2022年宗教部长（伊党）劝穆斯林勿参加日本盆舞节，雪兰莪苏丹公开驳斥并请其亲自出席。',
    text: '伊党华人票-15%、马来票-5%，万能票-10（被皇室训斥）。',
    fx: async g => { P(g, ['PAS'], p => { g.vp(p, 'C', -0.15); g.vp(p, 'M', -0.05); g.v(p, 'W', -10); }); } },
  { name: '造王者', v: 1, bg: '2022年第15届大选出现悬峙国会，GPS与GRS成为组阁关键的「造王者」。',
    text: 'GPS、GRS东马土著票+20、万能票+10。',
    fx: async g => { P(g, GROUP.EM, p => { g.v(p, 'B', 20); g.v(p, 'W', 10); }); } },
  { name: '基督教没受过教育论', v: 1, bg: '2016年伊党主席哈迪撰文称基督教传教士向沙巴、砂拉越内陆「未受教育」的人传教，引发东马不满。',
    text: '伊党东马土著票-30%；沙巴、砂拉越选区若属伊党则降一级。',
    fx: async g => { P(g, ['PAS'], p => g.vp(p, 'B', -0.30)); ['沙巴', '砂拉越'].forEach(s => g.stateLevel(s, -1, p => p.party === 'PAS')); } },
  { name: 'Mat rempit', v: 1, bg: '非法赛车族「Mat Rempit」问题长期存在，曾有政党组织拉拢飞车族。',
    text: '巫统马来票+5但万能票-5；随机一名玩家被飞车抢夺5千万能票。',
    fx: async g => { P(g, ['UMNO'], p => { g.v(p, 'M', 5); g.v(p, 'W', -5); }); const t = g.players[Math.floor(Math.random() * g.players.length)]; g.v(t, 'W', -5); } },
  { name: '买贵了没有贪污', v: 1, bg: '2016年联邦土地发展局（Felda）以远高于市价的价格收购印尼Eagle High种植公司37%股权；2019年前主席伊萨沙末为交易辩护，称有回售保障、目的是扩大土地储备。「买贵了没有贪污」是对这类辩解的讽刺说法。',
    text: '巫统马来票-8%；土团马来票+5。',
    fx: async g => { P(g, ['UMNO'], p => g.vp(p, 'M', -0.08)); P(g, ['BERSATU'], p => g.v(p, 'M', 5)); } },
  { name: '砍伐猫山王', v: 1, bg: '2020年彭亨劳勿州政府清除「非法」猫山王榴莲园，与华裔园主爆发冲突。',
    text: '彭亨选区若属国阵则降一级；行动党华人票+10；巫统华人票-10%。',
    fx: async g => { g.stateLevel('彭亨', -1, p => GROUP.BN.includes(p.party)); P(g, ['DAP'], p => g.v(p, 'C', 10)); P(g, ['UMNO'], p => g.vp(p, 'C', -0.10)); } },
  // ---------- 2023–2026 新事件（2026-10 加入；背景与来源见 EVENTS.md） ----------
  { name: '六州选举', v: 1, bg: '2023年8月六州选举维持原状：希盟国阵保住雪兰莪、槟城、森美兰；国盟保住吉打、吉兰丹、登嘉楼，并拿下登嘉楼全部32席。',
    text: '吉打、吉兰丹、登嘉楼的选区主人每区+5千马来票；雪兰莪、槟城、森美兰的选区主人每区+5千万能票。',
    fx: async g => g.board.filter(c => c.type === 'seat' && c.owner != null).forEach(c => {
      if (['吉打', '吉兰丹', '登嘉楼'].includes(c.state)) g.v(g.player(c.owner), 'M', 5);
      if (['雪兰莪', '槟城', '森美兰'].includes(c.state)) g.v(g.player(c.owner), 'W', 5);
    }) },
  { name: '撤控不等于无罪', v: 1, bg: '2023年9月，高庭对副首相阿末扎希的47项控状，准予「撤销控罪但不等于无罪释放」（DNAA）。',
    text: '巫统万能票+12；但舆论反弹：巫统华人票、印度票各-20%。',
    fx: async g => P(g, ['UMNO'], p => { g.v(p, 'W', 12); g.vp(p, 'C', -0.2); g.vp(p, 'I', -0.2); }) },
  { name: '刑期减半', v: 1, bg: '2024年2月，赦免局把前首相纳吉的刑期从12年减为6年，罚款从2.1亿减为5000万令吉。',
    text: '所有正在坐牢的政党刑期减半（向下取整）；巫统马来票+8。',
    fx: async g => { g.players.filter(p => p.jail > 0).forEach(p => { p.jail = Math.floor(p.jail / 2); g.logs.push(`　└ ${p.name} 刑期减为 ${p.jail} 回合${p.jail ? '' : '，当场出狱'}`); }); P(g, ['UMNO'], p => g.v(p, 'M', 8)); } },
  { name: '柴油涨价', v: 1, bg: '2024年6月西马柴油津贴合理化，柴油从每升2.15涨到3.35令吉；沙巴、砂拉越、纳闽暂不受影响。',
    text: '西马政党各-5千万能票；GPS、GRS不受影响，另得5千东马票。',
    fx: async g => g.players.forEach(p => { if (['GPS', 'GRS'].includes(p.party)) g.v(p, 'B', 5); else g.v(p, 'W', -5); }) },
  { name: '六议员倒戈', v: 1, bg: '2024年，六名土团国会议员公开支持首相安华；土团修改党章想让他们出缺，下议院议长裁定不必出缺。',
    text: '土团的一个1级选区倒向席位最多阵营里的最大党（土团可用「反跳槽法」或「操控媒体」抵消）；土团没有1级选区则改失10千万能票。',
    fx: async g => {
      const b = g.byParty(['BERSATU'])[0]; if (!b) { g.logs.push('　└ 本局没有土团'); return; }
      const c = g.seatsOf(b).filter(x => x.level === 1).sort((x, y) => y.total - x.total)[0];
      let to = null; for (const u of g.units()) { to = u.members.filter(m => m !== b).sort((x, y) => g.seatsOf(y).length - g.seatsOf(x).length)[0]; if (to) break; }
      if (!c || !to) { g.v(b, 'W', -10); return; }
      if (!(await g.protectSeat(b, c, '六议员倒戈')) || !(await g.harm(b, '六议员倒戈'))) return;
      g.transferSeat(c, to);
    } },
  { name: '党选风暴', v: 1, bg: '2025年5月公正党党选，拉菲兹在署理主席之争中输给努鲁依莎，随后辞去经济部长。',
    text: '公正党-10千万能票；抽到者+5千万能票（看戏）。',
    fx: async g => { P(g, ['PKR'], p => g.v(p, 'W', -10)); g.v(g.drawer, 'W', 5); } },
  { name: '下台安华集会', v: 1, bg: '2025年7月，国盟在独立广场举办「下台安华」集会，主办方目标30万人，警方估计约1.8万人。',
    text: '国盟各党+5千马来票（号称30千，实到5千）；希盟各党-3千万能票。',
    fx: async g => { P(g, GROUP.PN, p => g.v(p, 'M', 5)); P(g, GROUP.PH, p => g.v(p, 'W', -3)); } },
  { name: 'RON95一块九九', v: 1, bg: '2025年9月起实施BUDI95计划，持驾照的大马公民可用每升1.99令吉购买RON95汽油。',
    text: '执政方（席位最多的阵营）各党+8千万能票。',
    fx: async g => g.govPlayers().forEach(p => g.v(p, 'W', 8)) },
  { name: '采矿执照视频', v: 1, bg: '2024–2025年，一系列视频指沙巴多名州议员涉及采矿执照贿款；反贪会称视频经大量剪辑、不可靠，最终两人被控。',
    text: '沙巴选区的主人每区-5千万能票；抽到者可选一名敌对政党-8千万能票（翻旧账）。',
    fx: async g => {
      g.board.filter(c => c.type === 'seat' && c.state === '沙巴' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', -5));
      const t = await g.chooseEnemy(g.drawer, '采矿执照视频：翻谁的旧账？'); if (t && await g.harm(t, '采矿执照视频')) g.v(t, 'W', -8);
    } },
  { name: '保险箱里的一亿七', v: 1, bg: '2025年3月，反贪会调查前首相依斯迈沙必里，在多个「安全屋」起获约1.7亿令吉现金与金条，并把他列为嫌疑人。',
    text: '巫统-10千万能票；反贪会特工立刻移到巫统等级最高的选区调查（没有特工时改为再-5千）。',
    fx: async g => {
      const u = g.byParty(['UMNO'])[0]; if (!u) return;
      g.v(u, 'W', -10);
      const c = g.seatsOf(u).sort((a, b) => b.level - a.level || b.total - a.total)[0];
      if (g.agent != null && c) { g.flush(); g.agent = c.i; g.ui.render(g); await g.investigate(u, c, '保险箱里的一亿七'); }
      else g.v(u, 'W', -5);
    } },
  { name: '砂州天然气', v: 1, bg: '2025年5月，砂拉越与国油达成协议，砂拉越石油公司（Petros）成为州内唯一的天然气整合商。',
    text: 'GPS+15千东马票；其他政党各-2千万能票。',
    fx: async g => g.players.forEach(p => { if (p.party === 'GPS') g.v(p, 'B', 15); else g.v(p, 'W', -2); }) },
  { name: '沙巴州选', v: 1, bg: '2025年11月沙巴州选，GRS赢得29席保住州政权，民兴党25席紧追，希盟只赢1席。',
    text: 'GRS+15千东马票；希盟在沙巴的选区每区-5千万能票。',
    fx: async g => { P(g, ['GRS'], p => g.v(p, 'B', 15)); g.board.filter(c => c.type === 'seat' && c.state === '沙巴' && c.owner != null && GROUP.PH.includes(g.player(c.owner).party)).forEach(c => g.v(g.player(c.owner), 'W', -5)); } },
  { name: '居家服刑', v: 1, bg: '2026年9月，最高元首恩准前首相纳吉以居家方式服完剩余刑期，条件是缴清5000万令吉罚款；此前高庭曾驳回他依「御准附加文件」居家服刑的申请。',
    text: '所有正在坐牢的政党立即出狱，但各缴10千选票罚款；巫统马来票+8。',
    fx: async g => { g.players.filter(p => p.jail > 0).forEach(p => { p.jail = 0; g.payTo(p, null, 10, 'W'); g.logs.push(`　└ ${p.name} 缴罚款后居家服刑，立即出狱`); }); P(g, ['UMNO'], p => g.v(p, 'M', 8)); } },
  { name: '双包严端', v: 1, bg: '2026年4月，森美兰四大部落首领宣布罢黜严端端姑慕赫力兹，6月另立端姑纳扎鲁丁；州政府与总检察署不承认，案件在法庭审理中。',
    text: '森美兰政局不稳：森美兰所有选区降一级（最低1级）。',
    fx: async g => g.stateLevel('森美兰', -1) },
  { name: '撤销行政议员', v: 1, bg: '2026年9月，森美兰严端撤销10名州行政议员的委任；总检察长表示符合州宪法，被撤职者入禀法庭挑战。',
    text: '执政方（席位最多的阵营）各党-6千万能票；在森美兰有选区的政党每区再-5千。',
    fx: async g => { g.govPlayers().forEach(p => g.v(p, 'W', -6)); g.board.filter(c => c.type === 'seat' && c.state === '森美兰' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', -5)); } },
];

// ---------------- 国际事务 ----------------
const INTL_EVENTS = [
  { name: '亚洲金融风暴', bg: '1997年亚洲金融危机，令吉暴跌。', text: '所有玩家万能票-15%。',
    fx: async g => g.players.forEach(p => g.vp(p, 'W', -0.15)) },
  { name: '全球金融海啸', bg: '2008年全球金融危机。', text: '所有玩家万能票-10%；执政方各党再-5。',
    fx: async g => { g.players.forEach(p => g.vp(p, 'W', -0.10)); g.govPlayers().forEach(p => g.v(p, 'W', -5)); } },
  { name: '新冠大流行', bg: '2020年全球冠病疫情。', text: '所有选区停收选票1回合；所有玩家各类选票-5%。',
    fx: async g => { g.rentFreeze = Math.max(g.rentFreeze, 1); g.players.forEach(p => VT.forEach(t => g.vp(p, t, -0.05))); } },
  { name: '中美贸易战', bg: '2018年起中美贸易摩擦，部分电子制造业订单转移至东南亚。', text: '槟城、柔佛选区的主人每区万能票+6。',
    fx: async g => g.board.filter(c => c.type === 'seat' && ['槟城', '柔佛'].includes(c.state) && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', 6)) },
  { name: '国际油价暴跌', bg: '2014—2016年国际油价大跌，产油州收入锐减。', text: '砂拉越、沙巴、登嘉楼选区的主人每区万能票-6。',
    fx: async g => g.board.filter(c => c.type === 'seat' && ['砂拉越', '沙巴', '登嘉楼'].includes(c.state) && c.owner != null).forEach(c => g.v(g.player(c.owner), 'W', -6)) },
  { name: '印尼烟霾', bg: '印尼森林大火造成的跨境烟霾多次笼罩马来西亚。', text: '所有玩家下一次掷骰只能掷2颗骰子。',
    fx: async g => g.players.forEach(p => { p.nextDice = Math.min(p.nextDice || 3, 2); }) },
  { name: '声援巴勒斯坦', bg: '马来西亚朝野长期声援巴勒斯坦。', text: '所有马来政党马来票+10；其他政党马来票+3。',
    fx: async g => g.players.forEach(p => g.v(p, 'M', GROUP.MALAY.includes(p.party) ? 10 : 3)) },
  { name: '东海岸铁路', bg: '中国「一带一路」下的东海岸衔接铁路计划。', text: '吉兰丹、登嘉楼、彭亨所有有主选区升一级。',
    fx: async g => ['吉兰丹', '登嘉楼', '彭亨'].forEach(s => g.stateLevel(s, +1)) },
  { name: '新加坡水供争议', bg: '马新两国就1962年供水协议的水价长期争议。', text: '柔佛选区的主人每区马来票+5。',
    fx: async g => g.board.filter(c => c.type === 'seat' && c.state === '柔佛' && c.owner != null).forEach(c => g.v(g.player(c.owner), 'M', 5)) },
  { name: '南海主权争端', bg: '南中国海主权争议涉及沙巴、砂拉越海域。', text: 'GPS、GRS东马土著票+8；其他玩家万能票-3。',
    fx: async g => g.players.forEach(p => GROUP.EM.includes(p.party) ? g.v(p, 'B', 8) : g.v(p, 'W', -3)) },
  { name: '美国关税风暴', bg: '2025年美国对多国（包括马来西亚）征收「对等关税」；大马的税率8月从24%调降到19%，10月双方签署对等贸易协定。', text: '所有玩家万能票-8；华人政党华人票-5%；执政方各党再+5千（谈判有成）。',
    fx: async g => { g.players.forEach(p => g.v(p, 'W', -8)); P(g, GROUP.CHINESE, p => g.vp(p, 'C', -0.05)); g.govPlayers().forEach(p => g.v(p, 'W', 5)); } },
  { name: '羽球奥运奖牌', bg: '大马羽球选手屡在奥运夺牌，举国欢腾。', text: '举国团结：所有玩家各类选票+3。',
    fx: async g => g.players.forEach(p => VT.forEach(t => g.v(p, t, 3))) },
  { name: '外国元首国事访问', bg: '外国元首访问并觐见最高元首。', text: '此刻停留在皇宫格的玩家万能票+15；若无人，则抽到者+5。',
    fx: async g => { const at = g.players.filter(p => p.pos === 37); if (at.length) at.forEach(p => g.v(p, 'W', 15)); else g.v(g.drawer, 'W', 5); } },
];

// ---------------- 竞选总部道具 ----------------
// 道具在掷骰前使用；每党最多持有 3 件
const SHOP_ITEMS = [
  { id: 'bus', name: '竞选巴士', icon: '🚌', price: 25, desc: '本回合多掷一颗骰子。' },
  { id: 'poll', name: '精准民调', icon: '🎯', price: 35, desc: '本回合不掷骰，自己决定走 1–12 步。' },
  { id: 'jet', name: '包机', icon: '✈️', price: 45, desc: '本回合不掷骰，直接飞到任意一格（不领过起点奖励）并执行该格效果。' },
  { id: 'block', name: '路障', icon: '🚧', price: 20, desc: '在任意一格放路障，第一个停在那里的敌对政党要付你 15 千票。' },
  { id: 'promo', name: '双倍宣传', icon: '📢', price: 25, desc: '启动后，下一次有人在你的选区缴付选票时金额翻倍。' },
];
const ITEM_BY_ID = Object.fromEntries(SHOP_ITEMS.map(i => [i.id, i]));
const ITEM_MAX = 3;

// ============ 政党专属技能（一局一次，自己回合掷骰前使用） ============
// ready(g, p)：现在能不能用；use(g, p)：执行，返回 false 表示取消（不算用掉）
const skillUpgrade = (g, p, st) => { g.seatsOf(p).filter(c => c.state === st && c.level < 3).forEach(c => { c.level++; g.logs.push(`　└ ${c.name} 升至 ${c.level} 级`); }); };
const PARTY_SKILLS = {
  PKR: { icon: '🔥', name: '烈火莫熄', desc: '立即出狱（若在狱中），并获得一张「元首特赦」。',
    ready: () => true,
    use: async (g, p) => { if (p.jail > 0) { p.jail = 0; g.logs.push(`　└ ${p.name} 立即出狱`); } p.cards.push('pardon'); g.logs.push(`　└ ${p.name} 获得「元首特赦」`); return true; } },
  DAP: { icon: '💰', name: '全民捐款', desc: '每拥有 1 个选区得 5 千万能票和 5 千华人票，两种各至少 15 千。',
    ready: () => true, use: async (g, p) => { const n = Math.max(15, 5 * g.seatsOf(p).length); g.v(p, 'W', n); g.v(p, 'C', n); return true; } },
  AMANAH: { icon: '🕊️', name: '温和路线', desc: '获得 15 千马来票；本回合起 3 回合内，交给敌对政党的过路费减半。',
    ready: () => true, use: async (g, p) => { g.v(p, 'M', 15); p.halfRentUntil = g.round + 2; g.logs.push(`　└ 到第 ${g.round + 2} 回合为止，${p.name} 交给敌对政党的过路费减半`); return true; } },
  UMNO: { icon: '🏛️', name: '老字号机器', desc: '最多 3 个自家选区各升一级（1 级升 2 级，2 级升 3 级），并获得 10 千马来票。',
    ready: (g, p) => g.seatsOf(p).some(c => c.level < 3),
    // 先升 2 级的（升到 3 级收得最多，还成了不能被挑战的铁票区），再按门槛高低
    use: async (g, p) => { g.seatsOf(p).filter(c => c.level < 3).sort((a, b) => b.level - a.level || b.total - a.total).slice(0, 3).forEach(c => { c.level++; g.logs.push(`　└ ${c.name} 升至 ${c.level} 级`); }); g.v(p, 'M', 10); return true; } },
  MCA: { icon: '🧧', name: '华社募款', desc: '华人票 +25 千。', ready: () => true, use: async (g, p) => { g.v(p, 'C', 25); return true; } },
  MIC: { icon: '🪔', name: '印裔团结', desc: '印度票 +15 千。', ready: () => true, use: async (g, p) => { g.v(p, 'I', 15); return true; } },
  BERSATU: { icon: '📣', name: '全国巡回', desc: '马来票 +25 千。', ready: () => true, use: async (g, p) => { g.v(p, 'M', 25); return true; } },
  PAS: { icon: '🕌', name: '党大会', desc: '免费拿下一个吉兰丹或登嘉楼的无主选区；没有的话改得 30 千马来票。',
    ready: () => true,
    use: async (g, p) => {
      const free = g.board.filter(c => c.type === 'seat' && c.owner == null && (c.state === '吉兰丹' || c.state === '登嘉楼'));
      if (!free.length) { g.v(p, 'M', 30); return true; }
      const c = await g.chooseCell(p, free, '党大会：免费拿下哪个选区？'); if (!c) return false;
      c.owner = p.id; c.level = 1; c.invested = {}; g.logs.push(`　└ ${p.name} 免费拿下 ${c.name}`); if (g.ui.fx) g.ui.fx('won', c, p); return true;
    } },
  GERAKAN: { icon: '🏙️', name: '槟城情结', desc: '自家槟城选区各升一级，华人票 +15 千。', ready: () => true, use: async (g, p) => { skillUpgrade(g, p, '槟城'); g.v(p, 'C', 15); return true; } },
  GPS: { icon: '🌿', name: '砂拉越优先', desc: '自家砂拉越选区各升一级，东马土著票 +20 千。', ready: () => true, use: async (g, p) => { skillUpgrade(g, p, '砂拉越'); g.v(p, 'B', 20); return true; } },
  GRS: { icon: '🌄', name: '沙巴人治沙巴', desc: '自家沙巴选区各升一级，东马土著票 +15 千。', ready: () => true, use: async (g, p) => { skillUpgrade(g, p, '沙巴'); g.v(p, 'B', 15); return true; } },
  PEJUANG: { icon: '🧭', name: '老马识途', desc: '不掷骰，直接移动到任意一格并执行该格效果（不领过起点奖励）。',
    ready: () => true,
    use: async (g, p) => {
      const t = p.isAI ? AI.jetTarget(g, p) : await g.ui.choose('🧭 老马识途：去哪一格？', g.board.filter(c => c.i !== p.pos && c.type !== 'jail').map(c => ({ label: g.cellLabel(c), value: c })), { cancel: '取消' });
      if (!t) return false;
      p.skipRoll = true; g.ui.render(g); await g.moveTo(p, t.i, false, true); return true;
    } },
};

// ---------------- 最后冲刺：命运格换成冲刺事件 ----------------
const SPRINT_EVENTS = [
  { name: '最后一天拉票', bg: '投票日前夕，各党全力冲刺。',
    text: '选区越少的政党拿得越多：每党获得 (30 - 4×选区数) 千万能票，至少 5 千。',
    fx: async g => g.players.forEach(p => g.v(p, 'W', Math.max(5, 30 - 4 * g.seatsOf(p).length))) },
  { name: '选民倒戈', bg: '领先阵营传出内讧，游离选民转向。',
    text: '领先阵营中选区最多的政党所有选票 -15%；选票最少的政党 +20 千万能票。',
    fx: async g => { const u = g.units()[0]; if (u && u.seats) { const top = [...u.members].sort((a, b) => g.seatsOf(b).length - g.seatsOf(a).length)[0]; VT.forEach(t => g.vp(top, t, -0.15)); } g.v(g.poorest(), 'W', 20); } },
  { name: '临时候选人', bg: '抽到者在最后关头派出空降候选人。',
    text: '抽到者可以免费拿下一个无主选区；如果已经没有无主选区，改得 20 千万能票。',
    fx: async g => { const d = g.drawer; const free = g.board.filter(c => c.type === 'seat' && c.owner == null); const c = await g.chooseCell(d, free, '选择要免费拿下的无主选区'); if (c) { c.owner = d.id; c.level = 1; c.invested = {}; g.logs.push(`🗳️ ${d.name} 空降拿下 ${c.name}`); if (g.ui.fx) g.ui.fx('won', c, d); } else g.v(d, 'W', 20); } },
  { name: '选前派糖', bg: '各党在最后一周加码竞选承诺。', text: '所有政党各得 10 千万能票。',
    fx: async g => g.players.forEach(p => g.v(p, 'W', 10)) },
  { name: '丑闻爆料', bg: '投票前夕突然爆出旧丑闻。',
    text: '抽到者选择一名敌对政党：对方随机一个 1 级选区归零重选（对方拿回投入的选票）；对方没有 1 级选区时，改为失去 15 千万能票。',
    fx: async g => { const t = await g.chooseEnemy(g.drawer, '丑闻爆料：选择目标'); if (!t || !(await g.harm(t, '丑闻爆料'))) return; const s = g.seatsOf(t).filter(c => c.level === 1); if (s.length) g.releaseSeat(s[Math.floor(Math.random() * s.length)], true); else g.v(t, 'W', -15); } },
  { name: '民心逆转', bg: '民调显示落后者支持度急升。',
    text: '选区与民心旗合计最少的政党获得 1 面民心旗（已有 3 面则改得 20 千万能票）。',
    fx: async g => { const p = [...g.players].sort((a, b) => (g.seatsOf(a).length + a.flags) - (g.seatsOf(b).length + b.flags))[0]; if (p.flags < FLAG_MAX) { p.flags++; g.logs.push(`🚩 ${p.name} 获得 1 面民心旗`); } else g.v(p, 'W', 20); } },
];
