// ============ 界面 ============
'use strict';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 棋盘坐标：13列 × 14行，起点在左上角，顺时针
function cellPos(i) {
  if (i <= 12) return [1, i + 1];
  if (i <= 25) return [i - 12 + 1, 13];
  if (i <= 37) return [14, 13 - (i - 25)];
  return [14 - (i - 37), 1];
}

const UI = {
  game: null, rollResolve: null, busy: false,

  // ---------- 通用对话框 ----------
  dialog(html, wide = false) {
    const ov = document.createElement('div'); ov.className = 'overlay';
    const d = document.createElement('div'); d.className = 'dialog' + (wide ? ' wide' : '');
    d.innerHTML = html; ov.appendChild(d); document.body.appendChild(ov);
    return { ov, d, close: () => ov.remove() };
  },
  choose(title, options, opt = {}) {
    return new Promise(res => {
      const dl = this.dialog(`<h3>${esc(title)}</h3>${opt.text ? `<div>${opt.text}</div>` : ''}<div class="opts"></div>${opt.cancel ? `<div class="btns"><button data-x>${opt.cancel}</button></div>` : ''}`);
      const box = dl.d.querySelector('.opts');
      options.forEach(o => {
        const b = document.createElement('button'); b.textContent = o.label; b.disabled = !!o.disabled;
        b.onclick = () => { dl.close(); res(o.value); }; box.appendChild(b);
      });
      const x = dl.d.querySelector('[data-x]'); if (x) x.onclick = () => { dl.close(); res(null); };
    });
  },
  confirm(title, html, yes = '同意', no = '拒绝') {
    return new Promise(res => {
      const dl = this.dialog(`<h3>${esc(title)}</h3><div>${html}</div><div class="btns"><button data-n>${no}</button><button class="primary" data-y>${yes}</button></div>`);
      dl.d.querySelector('[data-y]').onclick = () => { dl.close(); res(true); };
      dl.d.querySelector('[data-n]').onclick = () => { dl.close(); res(false); };
    });
  },
  alert(title, html, btn = '好的') {
    return new Promise(res => {
      const dl = this.dialog(`<h3>${esc(title)}</h3><div>${html}</div><div class="btns"><button class="primary" data-y>${btn}</button></div>`);
      dl.d.querySelector('[data-y]').onclick = () => { dl.close(); res(); };
    });
  },
  toast(msg, ms = 2500) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), ms);
  },
  humans() { return this.game ? this.game.players.filter(p => !p.isAI) : []; },

  // ---------- 新手提示 ----------
  TIPS: {
    goal: '目标：你的联盟要凑够过半席位（右上角「组阁门槛」），而且你自己的密令都要满足，才算赢。',
    roll: '轮到你了：点「普通骰」或本党的专属骰，骰子跳动时点「✋ 停！」或按空格。掷骰前可以先用手上的行动卡和道具。',
    seat: '选区：无主的可以用选票竞选（族群票不够时用万能票补）；自己的可以升级；别人的要交过路费，友党打折。',
    card: '行动卡会留在手上，在自己回合掷骰前点「使用」。每张卡的完整效果，在棋盘下方的「玩家面板」里看得到。',
    items: '道具也在掷骰前使用：竞选巴士多掷一颗骰、精准民调自选步数、包机直接飞到任意一格。',
    nego: '政党磋商：每轮一次，可以结盟、提名首相、交易选票和选区。不熟悉的话，直接点「结束磋商」也没关系。',
    mini: '回合末小游戏：所有政党一起比，成绩前几名得万能票。电脑的成绩是自动给的。',
    flagrace: '抢旗赛：有人经过民心旗时触发，经过的人成绩稍有加成。冠军可以买下民心旗。',
    flag: '民心旗：每面在组阁时算 1 席，每党最多 3 面。买下后，下一轮才会在新地点出现。',
    shop: '竞选总部：每次停下可以买一件道具，最多持有 3 件，在自己回合掷骰前使用。',
    agent: '反贪会调查：交钱最稳；赌一把有一半机会没事、一半机会坐牢。手上有「操控媒体」可以甩开特工。',
    trade: '政治交易时间：老虎机随机抽两个政党和一种交易，结果立即生效，谁都可能被抽中。',
    sprint: '投票日倒数：过路费翻倍，命运格改为冲刺事件，选票最少的政党每回合有同情票。最后关头了！',
    jail: '坐牢中：可以付 25 千选票保释，或打出「元首特赦」，也可以等刑期结束。',
    skill: '政党技能：每个政党有一个一局只能用一次的技能，在自己回合掷骰前按「⚡」按钮使用。各党的技能在棋盘下方的玩家面板里看得到。',
    hop: '跳槽代价：主动退出两党以上的联盟（包括改投别的联盟），会失去自己等级最低的一个选区。结盟前先想清楚。',
    state: '州政权：一个政党拿下某州过半的选区，就组成州政府。该州自家选区收票加五成，每轮开始领 10 千州拨款；被抢到不再过半就垮台。',
    bye: '补选竞标：选区变回无主时，各党同时秘密出价，最高的拿下并照价付票。任何类型的选票都能出，底价是门槛的一半。',
    pledge: '竞选宣言：每轮开始选一个小目标，轮末结算。达成有奖，没达成扣 10 千票。进度显示在回合面板的「📜」标签上。',
    awards: '每轮颁奖：走得最远、交过路费最多、收过路费最多的政党各得 10 千万能票。',
  },
  tipQueue: [], tipNow: null, tipMem: [],
  tipsSeen() { try { return JSON.parse(localStorage.getItem('pm-tips') || '[]'); } catch (e) { return this.tipMem; } },
  markTip(key) {
    const s = this.tipsSeen(); if (!s.includes(key)) s.push(key);
    try { localStorage.setItem('pm-tips', JSON.stringify(s)); } catch (e) { this.tipMem = s; }
  },
  tip(key) {
    const g = this.game;
    if (!g || !g.settings.tips || !this.humans().length || !this.TIPS[key]) return;
    if (this.tipsSeen().includes(key) || this.tipNow === key || this.tipQueue.includes(key)) return;
    this.tipQueue.push(key);
    if (!this.tipNow) this.nextTip();
  },
  nextTip() {
    const box = $('#tipbox'), key = this.tipQueue.shift();
    this.tipNow = key || null;
    if (!key) { box.hidden = true; return; }
    this.markTip(key);
    box.innerHTML = `<b>💡 新手提示</b><p>${esc(this.TIPS[key])}</p>
      <div class="tip-btns"><button class="small" data-off>不再显示提示</button><button class="small primary" data-ok>知道了${this.tipQueue.length ? `（还有 ${this.tipQueue.length} 条）` : ''}</button></div>`;
    box.hidden = false;
    box.querySelector('[data-ok]').onclick = () => this.nextTip();
    box.querySelector('[data-off]').onclick = () => {
      if (this.game) this.game.settings.tips = false;
      Object.keys(this.TIPS).forEach(k => this.markTip(k));
      this.tipQueue = []; this.nextTip();
    };
    this.sfx('tip');
  },
  sfx(name) { if (typeof Sfx !== 'undefined') Sfx.play(name); },

  // ---------- 政党图鉴（选党参考） ----------
  partyCard(id) {
    const P = PARTIES[id], pd = PARTY_DICE[id], sk = PARTY_SKILLS[id], [lv, stars] = partyLevel(id);
    const coal = P.coal ? INIT_COALITIONS.find(c => c.id === P.coal).name : '独立';
    const bans = INIT_BANS.filter(b => b.a === id || b.b === id).map(b => b.text.replace(/（.*）$/, ''));
    const tot = VT.reduce((s, t) => s + P.votes[t], 0);
    return `<div class="dex-card" style="--pc:${P.color}">
      <div class="dex-head"><div><b class="dex-name">${esc(P.name)}</b><div class="muted small">开局联盟：${esc(coal)}</div></div>
        <span class="dex-lv lv${stars}" title="电脑对战模拟胜率 ${PARTY_WINRATE[id]}%">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} ${lv}<small>模拟胜率 ${PARTY_WINRATE[id]}%</small></span></div>
      <div class="dex-row"><span class="dex-k">开局选票</span><span>${VT.map(t => `<span class="v-${t}">${VT_SHORT[t]}${P.votes[t]}</span>`).join(' ')} <span class="muted">共 ${tot} 千</span></span></div>
      ${pd ? `<div class="dex-row"><span class="dex-k">专属骰</span><span>${esc(pd.name)}：${pd.faces.join(' ')}${pd.bonus ? `<span class="muted small">（${Object.entries(pd.bonus).map(([f, b]) => `掷 ${f} 得 ${Object.entries(b).map(([t, a]) => `${a}千${VT_NAME[t]}`).join('、')}`).join('；')}）</span>` : ''}</span></div>` : ''}
      ${sk ? `<div class="dex-row"><span class="dex-k">政党技能</span><span><b>${sk.icon} ${esc(sk.name)}</b>：${esc(sk.desc)}</span></div>` : ''}
      <div class="dex-row"><span class="dex-k">候选密令</span><ul class="dex-sec">${HIDDEN_POOL[id].map(r => `<li class="${r.kind}">${r.kind === 'win' ? '★' : '⚙️'} ${esc(r.maxp ? '位子不够分：执政联盟不能超过上限（4–6 党局 3 个，7–8 党 4 个，9–11 党 5 个，12 党 6 个）' : r.text)}</li>`).join('')}</ul></div>
      <div class="dex-row"><span class="dex-k">公开禁令</span><span>${bans.length ? bans.map(esc).join('；') : '<span class="muted">没有</span>'}</span></div>
    </div>`;
  },
  showParty(id) {
    this.alert(`📚 ${PARTIES[id].name}`, this.partyCard(id) + `<p class="muted small">★ 是胜利条件，⚙️ 是被动特性；开局从候选密令里抽 2 条胜利条件和 1 条被动特性。「位子不够分」每个政党都可能抽到。难度来自电脑对战模拟，只供参考。</p>`, '知道了');
  },

  // ---------- 卡牌与事件展示 ----------
  cardHtml(c) {
    return `<div class="evcard"><div class="kind">行动卡 · 标价 ${c.price} 千票${c.parties ? ' · 适用：' + c.parties.map(id => PARTIES[id].name).join('、') : ' · 所有政党适用'}</div>
      <div class="title">${esc(c.name)}</div><div class="fx">${esc(c.desc)}</div></div>`;
  },
  fast() { return !!(this.game && this.game.settings.fast); },
  stepMode() { return this.game && this.game.settings.aiMode === 'step' && this.humans().length > 0; },
  // 展示卡牌/事件：人类玩家或「逐步」模式需点击继续；「自动」模式下电脑的展示几秒后自动关闭
  present(title, html, p, autoMs, toastHtml) {
    if (!p.isAI || this.stepMode()) return this.alert(title, html, '继续');
    if (!this.humans().length || this.fast()) { this.toast(toastHtml, 3500); return Promise.resolve(); }
    return new Promise(res => {
      const dl = this.dialog(`<h3>${esc(title)}</h3>${html}<div class="btns"><button class="primary" data-y>继续</button></div>`);
      const done = () => { if (dl.ov.isConnected) { dl.close(); res(); } };
      dl.d.querySelector('[data-y]').onclick = done;
      setTimeout(done, Math.max(1600, autoMs));
      dl.ov.onclick = e => { if (e.target === dl.ov) done(); };   // 点弹窗外面也能关
    });
  },
  showCard(card, p) {
    if (!p.isAI) this.tip('card');
    return this.present(`🃏 ${p.name} 抽到机会卡`, this.cardHtml(card) + `<p class="muted">已加入${esc(p.name)}的手牌。</p>`, p,
      this.game.settings.aiSpeed * 2, `<b>${esc(p.name)} 获得行动卡「${esc(card.name)}」</b>`);
  },
  showEvent(ev, p, kind) {
    const html = `<div class="evcard"><div class="kind">${kind}${ev.v === 0 ? ' · 背景未核实' : ''}</div><div class="title">${esc(ev.name)}</div>
      <div class="bg">${esc(ev.bg)}</div><div class="fx">${esc(ev.text)}</div></div><p class="muted">抽到者：${esc(p.name)}</p>`;
    return this.present(kind, html, p, this.game.settings.aiSpeed * 3.2, `<b>${esc(ev.name)}</b>：${esc(ev.text)}`);
  },
  showCardUse(card, p) {
    return this.present(`🎴 ${p.name} 使用行动卡`, this.cardHtml(card), p, this.game.settings.aiSpeed * 2,
      `<b>${esc(p.name)} 使用「${esc(card.name)}」</b><br>${esc(card.desc)}`);
  },
  // 决斗结果
  showDuel(g, a, b, cell, game, r, verdict) {
    const html = `<div class="evcard"><div class="kind">选区决斗 · ${esc(cell.name)}（${esc(cell.state)}）</div>
      <div class="title">⚔️ ${esc(a.name)} vs ${esc(b.name)}</div>
      <div class="bg">项目：${esc(game.name)}。${esc(game.rule)}</div>
      <ul class="duel-lines">${r.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="fx duel-${r.result}">${esc(verdict)}</div></div>`;
    if (!a.isAI || !b.isAI) return this.alert('选区决斗', html, '继续');
    return this.present('选区决斗', html, a, g.settings.aiSpeed * 4, `<b>⚔️ ${esc(a.name)} vs ${esc(b.name)}</b>：${esc(verdict)}`);
  },
  // 每回合开始自动存档
  autosave(g) {
    const st = $('#save-status');
    SaveStore.write('auto', g.lastSnap)
      .then(() => { if (UI.game === g) st.textContent = `已自动存档（第${g.round}回合）`; })
      .catch(() => { st.textContent = '自动存档失败'; });
  },
  async saveDialog() {
    const g = this.game; if (!g || !g.lastSnap) return;
    const rows = await Promise.all(SAVE_SLOTS.filter(s => s.id !== 'auto').map(async s => ({ s, d: await SaveStore.read(s.id) })));
    const slot = await this.choose('存档', rows.map(({ s, d }) => ({ label: `${s.name}：${d ? d.summary + ' · ' + new Date(d.savedAt).toLocaleString() + '（覆盖）' : '空'}`, value: s.id })),
      { cancel: '取消', text: `保存的是本回合开始时（轮到 ${esc(g.current.name)}）的进度。存在${esc(SaveStore.where())}。每回合也会自动存档。` });
    if (!slot) return;
    try { await SaveStore.write(slot, g.lastSnap); this.toast('💾 已存档'); }
    catch (e) { this.alert('存档失败', esc(e.message || e)); }
  },
  // 「逐步」模式：电脑回合结束后等待点击继续
  waitContinue(g) { return new Promise(res => { this.contResolve = res; this.render(g); }); },
  doContinue() { const r = this.contResolve; if (!r) return; this.contResolve = null; r(); },
  secretHtml(p, passiveOnly = false) {
    return `<ul class="secret">${p.hidden.filter(r => !passiveOnly || r.kind !== 'win').map(r => `<li><span class="tag">${r.kind === 'win' ? '胜利条件' : '被动特性'}</span>${esc(r.text)}</li>`).join('')}</ul>
      <p class="muted">密令只有你知道，且不能改变。你可以在磋商中虚张声势，谎称自己有或没有某项密令。</p>`;
  },
  async showSecret(p) {
    // 多人同机才需要请别人回避
    const ok = this.humans().length < 2 || await this.confirm(`【${p.name}】的密令`, '请其他玩家回避屏幕，然后点击「显示」。', '显示', '取消');
    if (ok) await this.alert(`【${p.name}】的密令`, this.game ? this.progressHtml(this.game, p) + this.secretHtml(p, true) : this.secretHtml(p), '知道了');
  },
  // 密令进度：假设现在由 p 所在的阵营组阁，逐条检查胜利密令
  secretProgress(g, p) {
    const u = g.units().find(x => x.members.includes(p));
    const gov = g.govFor(u.members, u.coal);
    const rows = p.hidden.filter(r => r.kind === 'win').map(r => ({ text: r.text, ok: r.check(g, p, gov), ...(r.hint ? r.hint(g, p, gov) : {}) }));
    return { u, need: g.threshold(), rows, done: rows.filter(r => r.ok).length };
  },
  // 谁的密令进度可以显示：单人时就是那位玩家；多人同机时只显示轮到的玩家
  secretViewer(g) {
    const hs = this.humans();
    if (hs.length === 1) return hs[0];
    return g.current && !g.current.isAI ? g.current : null;
  },
  progressHtml(g, p) {
    const sp = this.secretProgress(g, p);
    if (!sp.rows.length) return '<div class="sprog"><div class="sprog-row ok"><span class="sprog-mark">✅</span><div><b>你的密令都是被动特性，没有胜利条件</b><div class="muted small">只要你所在的阵营组阁，你就算赢。</div></div></div></div>';
    const gap = sp.need - sp.u.seats;
    return `<div class="sprog"><div class="sprog-head">如果现在由你的阵营组阁（${esc(sp.u.name)}：${sp.u.seats} / ${sp.need} 席${gap > 0 ? `，还差 ${gap} 席` : `，已达${g.needWord()}门槛`}）：</div>
      ${sp.rows.map(r => `<div class="sprog-row ${r.ok ? 'ok' : 'no'}"><span class="sprog-mark">${r.ok ? '✅' : '❌'}</span><div><b>${esc(r.text)}</b>
        ${r.now ? `<div class="muted small">${esc(r.now)}</div>` : ''}${!r.ok && r.tip ? `<div class="sprog-tip">💡 ${esc(r.tip)}</div>` : ''}</div></div>`).join('')}
      <div class="muted small">${sp.done === sp.rows.length ? `胜利密令全部达成：只要阵营达到${g.needWord()}门槛就能赢。` : `还有 ${sp.rows.length - sp.done} 条没达成；就算阵营组阁，你也不算赢。`}</div></div>`;
  },
  async revealSecrets(g) {
    const hs = g.players.filter(p => !p.isAI);
    if (!hs.length) return;
    for (const p of hs) {
      await this.alert('分发密令', `请【${esc(p.name)}】（${PARTIES[p.party].name}）上前查看自己的密令，其他玩家请回避。`, '我是' + p.name);
      await this.alert(`【${p.name}】的密令`, this.secretHtml(p), '我记住了');
    }
  },

  // ---------- 掷骰等待 ----------
  waitRoll(g, p) {
    this.tip('goal'); this.tip('roll'); if (p.items.length) this.tip('items'); if (g.settings.skills) this.tip('skill');
    return new Promise(res => { this.rollResolve = res; this.render(g); });
  },
  doRoll(kind = 'normal') { const r = this.rollResolve; if (!r || this.busy) return; this.rollResolve = null; r(kind); },
  async humanUseItem(p, id) {
    if (this.busy || !this.rollResolve) return;
    this.busy = true; this.render(this.game);
    await this.game.useItem(p, id);
    this.busy = false;
    if (p.skipRoll || p.jail > 0 || this.game.over) this.doRoll(); else this.render(this.game);
  },
  // 竞选总部：选购一件道具
  shop(g, p) {
    this.tip('shop');
    return new Promise(res => {
      const tot = g.totalVotes(p);
      const dl = this.dialog(`<h3>🏪 竞选总部 · ${esc(p.name)}</h3>
        <p class="muted">每次到访可买一件道具（任意类型选票付款），最多持有 ${ITEM_MAX} 件，掷骰前使用。你有 ${tot} 千票、${p.items.length} 件道具。</p>
        <div class="shop-list">${SHOP_ITEMS.map(it => `<div class="shop-row"><span class="shop-ico">${it.icon}</span>
          <div><b>${esc(it.name)}</b><br><span class="muted small">${esc(it.desc)}</span></div>
          <button class="primary" data-buy="${it.id}" ${tot < it.price ? 'disabled' : ''}>${it.price} 千</button></div>`).join('')}</div>
        <div class="btns"><button data-x>不买，离开</button></div>`);
      dl.d.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => { dl.close(); res(b.dataset.buy); }; });
      dl.d.querySelector('[data-x]').onclick = () => { dl.close(); res(null); };
    });
  },
  // ---------- 回合末小游戏 ----------
  miniIntro(g, ctx) {
    this.tip(ctx.mode === 'flag' ? 'flagrace' : 'mini');
    if (!this.humans().length) { this.toast(`🎮 小游戏「${esc(ctx.mg.name)}」· ${esc(ctx.modeName)}`, 2500); return Promise.resolve(); }
    const teams = ctx.mode === 'team' ? `<p>${ctx.units.map(u => `<b style="color:${u.coal ? u.coal.color : u.members[0].color}">${esc(u.name)}</b>：${u.members.map(m => esc(m.name)).join('、')}`).join('<br>')}</p>` : '';
    const prize = ctx.mode === 'flag' ? `冠军获得购买民心旗的机会（${FLAG_PRICE} 千票）。经过者 ${esc(ctx.passer.name)} 成绩加成 ${FLAG_RACE_BONUS * 100}%，平手算经过者赢。` : ctx.mode === 'ffa' ? '第一名 +15、第二名 +8、第三名 +4 千万能票' : ctx.mode === 'team' ? '平均成绩最好的阵营，每党 +10 千万能票' : `${esc(ctx.solo.name)} 胜过其他人平均成绩则 +20；否则其他每党各 +6 千万能票`;
    return this.alert(`${ctx.mode === 'flag' ? '🚩 抢旗赛' : '🎮 民调擂台'} · ${ctx.mg.name}`, `<div class="evcard mini-card"><div class="kind">${esc(ctx.modeName)}</div>
      <div class="title">${ctx.mg.icon} ${esc(ctx.mg.name)}</div><div class="fx">${esc(ctx.mg.rule)}</div>
      <div class="bg">奖励：${prize}${g.sprint && ctx.mode !== 'flag' ? '（冲刺阶段翻倍）' : ''}</div></div>${teams}`, '开始');
  },
  miniPlay(g, ctx, p) {
    return new Promise(res => {
      const dl = this.dialog(`<h3>${ctx.mg.icon} ${esc(ctx.mg.name)} · 轮到【${esc(p.name)}】</h3>
        <p class="muted">${esc(ctx.mg.rule)}</p><div class="mg-box"><button class="mg-big go" type="button" data-go>我准备好了</button></div>`);
      const box = dl.d.querySelector('.mg-box');
      dl.d.querySelector('[data-go]').onclick = async () => {
        const score = await ctx.mg.play(box);
        box.innerHTML = `<div class="mg-note">你的成绩</div><div class="mg-target">${esc(ctx.mg.fmt(score))}</div>`;
        setTimeout(() => { dl.close(); res(score); }, 1300);
      };
    });
  },
  miniResult(g, ctx, scores, reward) {
    if (!this.humans().length) return Promise.resolve();
    this.sfx('fanfare');
    const val = id => (ctx.mg.better === 'high' ? scores[id] : -scores[id]);
    const flag = ctx.mode === 'flag';
    const order = [...g.players].sort((a, b) => val(b.id) - val(a.id));
    if (flag) order.sort((a, b) => (b === ctx.winner) - (a === ctx.winner));   // 平手时经过者排第一
    const rows = order.map((p, k) => `<tr><td>${k + 1}</td><td style="color:${p.color}"><b>${esc(p.name)}</b>${p.isAI ? '' : ' 🙋'}${flag && p === ctx.passer ? ' <span class="muted small">经过者</span>' : ''}</td>
      <td>${esc(ctx.mg.fmt(scores[p.id]))}${flag && p === ctx.passer ? `<br><span class="muted small">原始 ${esc(ctx.mg.fmt(ctx.raw[p.id]))}，加成 ${FLAG_RACE_BONUS * 100}%</span>` : ''}</td>
      <td>${flag ? (p === ctx.winner ? '<b class="flagc">🚩 买旗机会</b>' : '—') : reward[p.id] ? `<b class="v-W">+${reward[p.id]} 千</b>` : '—'}</td></tr>`).join('');
    return this.alert(`🏆 ${ctx.mg.name} · 结果`, `<p class="muted">${esc(ctx.modeName)}</p><div class="table-wrap"><table class="win"><tr><th>名次</th><th>政党</th><th>成绩</th><th>${flag ? '结果' : '奖励'}</th></tr>${rows}</table></div>`, '继续');
  },
  async humanUseSkill(p) {
    if (this.busy || !this.rollResolve) return;
    this.busy = true; this.render(this.game);
    await this.game.useSkill(p);
    this.busy = false;
    if (p.skipRoll || p.jail > 0 || this.game.over) this.doRoll(); else this.render(this.game);
  },
  async humanUseCard(p, id) {
    if (this.busy || !this.rollResolve) return;
    this.busy = true; this.render(this.game);
    await this.game.useCard(p, id);
    this.busy = false;
    if (p.jail > 0 || this.game.over) this.doRoll(); else this.render(this.game);
  },

  // ---------- 棋盘缩放（窄屏用）：放大后棋盘在自己的框里拖动，并跟着当前棋子 ----------
  ZOOMS: [1, 1.5, 2, 2.5],
  setZoom(step) {
    let z = 1;
    try { z = +localStorage.getItem('pm-zoom') || 1; } catch (e) { /* 忽略 */ }
    if (step === 0) z = 1;
    else if (step) { const i = this.ZOOMS.indexOf(z); z = this.ZOOMS[Math.max(0, Math.min(this.ZOOMS.length - 1, (i < 0 ? 0 : i) + step))]; }
    if (!this.ZOOMS.includes(z)) z = 1;
    try { localStorage.setItem('pm-zoom', z); } catch (e) { /* 忽略 */ }
    const st = $('#stage'); st.style.setProperty('--zoom', z); st.classList.toggle('zoomed', z > 1);
    document.querySelector('.zoomval').textContent = Math.round(z * 100) + '%';
    if (this.game) Board2D.follow(true);
  },
  // ---------- 棋盘 ----------
  buildBoard(g) { Board2D.setGame(g, $('#stage')); this.boardReady = true; this.centerKey = this.sidebarKey = null; },
  cellInfo(c) {
    const g = this.game;
    if (c.type !== 'seat') {
      const txt = { start: '经过起点：抽取选票（随机类型20–35千）+10千万能票，并抽一张行动卡。', jail: '被陷害入狱者关押于此，暂停行动。探访时：狱中若有敌对玩家需付5千票；若有盟友则可解救。', palace: '若无敌对玩家在此：觐见得20千万能票（20%几率获赐元首特赦）。若有敌对玩家在此：打扰觐见，罚10千万能票。', chance: '抽取一张行动卡（可能是立即触发的「国际事务」）。', fate: '触发一则特殊事件（冲刺阶段改为冲刺事件）。', shop: `竞选总部：每次停留可买一件道具（最多持有 ${ITEM_MAX} 件）：` + SHOP_ITEMS.map(i => `${i.icon}${i.name} ${i.price}千`).join('、') + '。', intl: '触发一则随机国际事务，影响所有政党。', reward: '转动转盘：① 奖励15–30千 ② 奖励10–20千，另外2名玩家各失5–10千 ③ 奖励5–15千，其他所有玩家各失5–15千。', penalty: c.spin ? '转动转盘：① 损失15–30千 ② 损失10–20千，另外2名玩家各得5–10千 ③ 损失5–15千，其他所有玩家各得3–8千。' : '失去10–20千最多类型的选票。' }[c.type];
      this.alert(`${c.i}号格 · ${c.name}`, txt + (c.i === g.flag ? `<br><br>🚩 民心旗插在这里：经过即可用 ${FLAG_PRICE} 千票买下，组阁时 +1 席。` : '') + (c.i === g.agent ? '<br><br>🕵️ 反贪会特工在这里。' : '')); return;
    }
    const o = c.owner != null ? g.player(c.owner) : null;
    this.alert(`${c.name}（${c.state}）`, `竞选门槛：${fmtReq(c.req)}（共 ${c.total} 千票）<br>
      主人：${o ? esc(o.name) + ' · ' + c.level + '级' : '无'}<br>
      收取选票：1级 ${g.rentPreview(c, 1)} · 2级 ${g.rentPreview(c, 2)} · 3级 ${g.rentPreview(c, 3)}（友党×${g.settings.allyRent}）<br>
      升级费用：${g.upgradeCost(c)} 千票${g.settings.stateGov ? '<br>' + (stateNeed(c.state) ? `${esc(c.state)}州政权：${g.stGov[c.state] != null ? `<b>${esc(g.player(g.stGov[c.state]).name)}</b> 执政（收票 +${STATE_GOV_RENT * 100}%）` : `还没有（要拿下 ${STATE_SEATS[c.state]} 席中的 ${stateNeed(c.state)} 席）`}` : `${esc(c.state)}只有一个选区，不设州政府`) : ''}${c.i === g.agent ? '<br>🕵️ 反贪会特工在这里。' : ''}`);
  },

  // ---------- 中央面板 ----------
  renderCenter(g) {
    const p = g.current;
    const sv = g.over ? null : this.secretViewer(g), svp = sv ? this.secretProgress(g, sv) : null;
    const waiting = !!this.rollResolve && !p.isAI;
    const hand = !p.isAI ? p.cards.map(id => {
      const c = CARD_BY_ID[id];
      const usable = waiting && !this.busy && c.use && (c.when === 'turn' || c.when === 'any') && g.cardUsableBy(p, id);
      const why = !g.cardUsableBy(p, id) ? '（不适用于本党，可出售）' : c.when === 'react' ? '（被动）' : '';
      return `<span class="acard${g.cardUsableBy(p, id) ? '' : ' unusable'}" title="${esc(c.desc)}"><b>${esc(c.name)}</b>${why}${usable ? `<button class="small primary" data-use="${id}">使用</button>` : ''}</span>`;
    }).join('') : `<span class="muted">电脑持有 ${p.cards.length} 张行动卡</span>`;
    const lineHtml = l => `<div class="${/^　└/.test(l) ? 'fx' : ''}">${esc(l)}</div>`;
    const news = g.logs.slice(g.turnStart).slice(-14);
    const newsHtml = news.map(lineHtml).join('') || '<div class="muted">等待行动…</div>';
    const logHtml = this.historyOpen ? g.logs.slice(Math.max(0, g.turnStart - 150), g.turnStart).map(lineHtml).join('') : '';
    const turnKey = g.round + ':' + g.turnIdx;
    const enter = this.lastTurnKey !== turnKey; this.lastTurnKey = turnKey;
    const html = `
      <div class="status">
        <span class="round">第<b>${g.lap}</b>轮 · 第<b>${g.round}</b>回合</span>
        <span class="pills">
          <span class="pill">组阁门槛 ${g.threshold()}/${TOTAL_SEATS} 席</span>
          <span class="pill${g.parliamentClosed > 0 ? ' warn' : ''}">国会${g.parliamentClosed > 0 ? '关闭（剩' + g.parliamentClosed + '回合）' : '开放'}</span>
          ${g.sprint ? '<span class="pill sprint">🔥 投票日倒数 · 收租×2</span>' : ''}
          ${g.flag != null ? `<span class="pill">🚩 民心旗在 ${g.flag} 号格</span>` : ''}
          ${g.agent != null ? `<span class="pill">🕵️ 特工在 ${g.agent} 号格</span>` : ''}
          ${g.rentFreeze > 0 ? '<span class="pill warn">选区停收中</span>' : ''}
          ${g.settings.doomRounds ? `<span class="pill">第 ${g.settings.doomRounds} 轮后国家灭亡</span>` : ''}
          ${g.scenario && SCENARIO_BY_ID[g.scenario] ? `<span class="pill scen" title="${esc(SCENARIO_BY_ID[g.scenario].stars.map((x, k) => '★'.repeat(k + 1) + ' ' + x.text).join('　'))}">🎬 ${esc(SCENARIO_BY_ID[g.scenario].name)}</span>` : ''}
          ${sv && g.pledgeProgress(sv) ? (() => { const pr = g.pledgeProgress(sv); return `<span class="pill pledge ${pr.ok ? 'ok' : ''}" title="${esc(g.pledgeText(pr.pl))}。达成得 ${esc(g.pledgeReward(pr.pl))}，没达成扣 ${PLEDGE_FAIL} 千票">📜 ${esc(pr.pl.name)} ${pr.now}/${pr.need}${pr.limit ? '（上限）' : ''}</span>`; })() : ''}
        </span>
      </div>
      <div class="turnbar${enter ? ' enter' : ''}" style="--pc:${p.color}">
        <div><div class="who">${esc(p.name)}</div><div class="role">${p.isAI ? '电脑' : '玩家'} · ${p.coal ? esc(g.coal(p.coal).name) : '独立'}${p.jail > 0 ? ` · <span class="tag-jail">狱中（剩${p.jail}回合）</span>` : ''}</div></div>
        <div class="rollsum" title="上一次掷骰"><small>骰子</small>${g.dice.reduce((a, b) => a + b, 0)}</div>
      </div>
      <div class="controls">
        ${this.contResolve ? `<button class="primary big" id="btn-cont">▶ 继续（下一位：${esc(g.players[(g.turnIdx + 1) % g.players.length].name)}）</button>`
          : `<button class="primary big" id="btn-roll" ${waiting && !this.busy ? '' : 'disabled'} title="快捷键：空格">🎲 普通骰 ×${(p.nextDice || 3) + (p.extraDice || 0)}</button>
             ${g.settings.skills && PARTY_SKILLS[p.party] && !p.isAI ? (() => { const sk = PARTY_SKILLS[p.party]; return `<button class="big skill-btn" id="btn-skill" style="--pc:${p.color}" ${waiting && !this.busy && g.canSkill(p) ? '' : 'disabled'} title="${esc(sk.desc)}">⚡ ${sk.icon} ${esc(sk.name)}<small>${p.skillUsed ? '本局已用' : sk.ready(g, p) ? '一局一次' : '现在用不了'}</small></button>`; })() : ''}
             ${PARTY_DICE[p.party] ? `<button class="big pdie-btn" id="btn-roll-party" style="--pc:${p.color}" ${waiting && !this.busy ? '' : 'disabled'} title="用专属骰代替一颗普通骰">🎲 ${esc(PARTY_DICE[p.party].name)}<small>${PARTY_DICE[p.party].faces.join(' ')}</small></button>` : ''}`}
        <span class="seg" title="电脑回合的推进方式"><button id="m-auto" class="${g.settings.aiMode === 'step' ? '' : 'on'}">▶ 自动</button><button id="m-step" class="${g.settings.aiMode === 'step' ? 'on' : ''}">⏸ 逐步</button></span>
        <button id="m-fast" class="${g.settings.fast ? 'on fast-on' : ''}" aria-pressed="${!!g.settings.fast}" title="快进电脑回合：跳过电脑的弹窗与慢动画">⏩ 快进${g.settings.fast ? '中' : ''}</button>
        ${sv ? `<button id="btn-secret" class="${svp.done === svp.rows.length ? 'sec-ok' : 'sec-no'}" title="密令进度：点开看详情">🔏 密令${svp.rows.length ? ` ${svp.done}/${svp.rows.length}` : '：无胜利条件'}${this.humans().length > 1 ? `（${esc(sv.short)}）` : ''}</button>` : ''}
        ${g.over && this.lastRes ? '<button class="primary" id="btn-recap">📊 战报</button>' : ''}
      </div>
      <div class="hand">${hand || '<span class="muted">没有行动卡</span>'}${!p.isAI ? p.items.map(id => { const it = ITEM_BY_ID[id]; return `<span class="acard item" title="${esc(it.desc)}">${it.icon} <b>${esc(it.name)}</b>${waiting && !this.busy ? `<button class="small primary" data-item="${id}">使用</button>` : ''}</span>`; }).join('') : ''}
        ${p.promo ? '<span class="acard item">📢 双倍宣传已启动</span>' : ''}</div>
      <div class="news" id="news"><div class="news-h">选情快报 · 最新动态</div>${newsHtml}</div>
      <details class="history" id="history" ${this.historyOpen ? 'open' : ''}><summary>历史记录</summary><div class="log" id="log">${logHtml}</div></details>`;
    // 内容和上次一样就不重建（电脑走棋时每一步都会叫一次重画）
    const key = html + this.busy + !!this.rollResolve + !!this.contResolve + (sv ? sv.id : '');
    if (!enter && key === this.centerKey) return;
    this.centerKey = key;
    $('#center').innerHTML = html;
    const nw = $('#news'); nw.scrollTop = nw.scrollHeight;
    const lg = $('#log'); lg.scrollTop = lg.scrollHeight;
    $('#history').ontoggle = e => { if (this.historyOpen === e.target.open) return; this.historyOpen = e.target.open; this.centerKey = null; this.renderCenter(g); };
    const rb = $('#btn-roll'); if (rb) rb.onclick = () => this.doRoll('normal');
    const rp = $('#btn-roll-party'); if (rp) rp.onclick = () => this.doRoll('party');
    const sk = $('#btn-skill'); if (sk) sk.onclick = () => this.humanUseSkill(p);
    document.querySelectorAll('[data-item]').forEach(b => { b.onclick = () => this.humanUseItem(p, b.dataset.item); });
    const cb = $('#btn-cont'); if (cb) cb.onclick = () => this.doContinue();
    $('#m-auto').onclick = () => { g.settings.aiMode = 'auto'; this.doContinue(); this.render(g); };
    $('#m-step').onclick = () => { g.settings.aiMode = 'step'; this.render(g); };
    $('#m-fast').onclick = () => {
      g.settings.fast = !g.settings.fast;
      try { localStorage.setItem('pm-fast', g.settings.fast ? 'on' : 'off'); } catch (e) { /* 忽略 */ }
      this.render(g);
    };
    const sb = $('#btn-secret'); if (sb) sb.onclick = () => this.showSecret(sv);
    const rc = $('#btn-recap'); if (rc) rc.onclick = () => this.showRecap(g, this.lastRes);
    document.querySelectorAll('[data-use]').forEach(b => { b.onclick = () => this.humanUseCard(p, b.dataset.use); });
  },

  // ---------- 侧栏 ----------
  coalHtml(g) {
    const need = g.threshold();
    return g.units().map(u => {
      const col = u.coal ? u.coal.color : u.members[0].color;
      const gov = u.members.length ? g.govFor(u.members, u.coal) : null;
      return `<div class="coal"><div class="head"><span style="color:${col}">${esc(u.name)}</span><span class="n">${u.seats}<small> / ${need}</small></span></div>
        <div class="bar"><span style="width:${u.seats / TOTAL_SEATS * 100}%;background:${col}"></span><i style="left:${need / TOTAL_SEATS * 100}%" title="组阁门槛"></i></div>
        <div class="chips">${u.members.map(m => `<span class="chip" style="background:${m.color}">${esc(m.short)} ${g.seatsOf(m).length}${m.flags ? '+🚩' + m.flags : ''}</span>`).join('')}${u.flags ? `<span class="muted small">（含民心旗 ${u.flags} 面）</span>` : ''}</div>
        ${u.coal && u.members.length > 1 ? `<div class="govline">首相 ${esc(g.player(gov.pm).name)}${u.coal.pm == null ? '（默认最大党）' : ''}${gov.dpm != null ? ' · 副首相 ' + esc(g.player(gov.dpm).name) : ''}</div>` : ''}
      </div>`;
    }).join('');
  },
  // 国会半圆议席图：33个座位按阵营从左到右排列
  hemicycle(g) {
    const rows = [{ r: 54, n: 9 }, { r: 76, n: 11 }, { r: 98, n: 13 }];
    const pos = [];
    rows.forEach(({ r, n }) => { for (let k = 0; k < n; k++) { const a = Math.PI - (Math.PI * k) / (n - 1); pos.push({ a, x: 120 + r * Math.cos(a), y: 112 - r * Math.sin(a) }); } });
    pos.sort((p1, p2) => p2.a - p1.a);
    const colors = [];
    g.units().forEach(u => u.members.forEach(m => g.seatsOf(m).forEach(() => colors.push(m.color))));
    const need = g.threshold();
    const top = g.units()[0];
    const na = Math.PI - Math.PI * (need - 0.5) / TOTAL_SEATS;
    const dots = pos.map((p, k) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7" fill="${colors[k] || 'var(--line)'}"/>`).join('');
    return `<svg class="hemi" viewBox="0 0 240 124" role="img" aria-label="国会议席分布">
      ${dots}
      <line class="need" x1="${(120 + 42 * Math.cos(na)).toFixed(1)}" y1="${(112 - 42 * Math.sin(na)).toFixed(1)}" x2="${(120 + 110 * Math.cos(na)).toFixed(1)}" y2="${(112 - 110 * Math.sin(na)).toFixed(1)}" stroke-width="1.5" stroke-dasharray="3 2"/>
      <text class="big" x="120" y="104" text-anchor="middle" font-size="26">${top ? top.seats : 0}</text>
      <text class="lbl" x="120" y="120" text-anchor="middle" font-size="9">${top && top.seats ? esc(top.name) + ' · ' : ''}${g.needWord()}需 ${need} 席</text>
    </svg>`;
  },
  // 玩家面板：选中政党的完整资料（选票、选区、行动卡、道具、专属骰、本轮统计）
  panelPlayer(g) {
    const pinned = this.panelPid != null ? g.player(this.panelPid) : null;
    if (pinned) return pinned;
    return g.current.isAI ? (this.humans()[0] || g.current) : g.current;
  },
  playerPanel(g) {
    const p = this.panelPlayer(g), tot = g.totalVotes(p);
    const tabs = g.players.map(q => `<button class="pp-tab${q === p ? ' on' : ''}" data-pp="${q.id}" style="--c:${q.color}" aria-pressed="${q === p}">${esc(q.short)}${q.isAI ? '' : ' 🙋'}</button>`).join('')
      + `<button class="pp-tab follow${this.panelPid == null ? ' on' : ''}" data-pp="follow" title="自动显示轮到的玩家">跟随回合</button>`;
    const status = [
      p.coal ? esc(g.coal(p.coal).name) : '独立', p.isAI ? '电脑' : '玩家', `位于 ${p.pos}号 ${esc(g.board[p.pos].name)}`,
      p.jail > 0 ? `<b class="stamp">狱中（剩 ${p.jail} 回合）</b>` : '',
      p.promo ? '📢 双倍宣传已启动' : '', p.nextDice ? `下回合掷 ${p.nextDice} 颗骰` : '', p.extraDice ? `本回合多 ${p.extraDice} 颗骰` : '',
    ].filter(Boolean).join(' · ');
    const votes = VT.map(t => `<div class="pp-vrow"><span class="v-${t}">${VT_NAME[t]}</span><span class="pp-vbar"><i class="bg-${t}" style="width:${tot ? p.votes[t] / tot * 100 : 0}%"></i></span><b>${p.votes[t]}</b></div>`).join('');
    const seats = g.seatsOf(p).sort((a, b) => a.i - b.i);
    const seatRows = seats.map(c => `<tr><td><b>${esc(c.name)}</b> <span class="muted small">${c.i}号</span></td><td>${esc(c.state)}${g.stGov[c.state] === p.id ? ' 🏛️' : ''}</td>
      <td class="lv">${'★'.repeat(c.level)}<span class="muted">${'☆'.repeat(3 - c.level)}</span></td><td class="num">${Math.round(g.rentPreview(c, c.level) * (g.stGov[c.state] === p.id ? 1 + STATE_GOV_RENT : 1))}</td>
      <td class="num">${c.level >= 3 ? '<span class="muted">满级</span>' : g.upgradeCost(c)}</td></tr>`).join('');
    const counts = {}; p.cards.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    const WHEN = { turn: '自己回合掷骰前使用', any: '磋商或回合中随时使用', react: '被针对时自动询问', instant: '抽到立即触发' };
    const cards = p.isAI ? `<p class="muted">电脑的行动卡不公开（持有 ${p.cards.length} 张）。</p>`
      : (Object.entries(counts).map(([id, n]) => { const c = CARD_BY_ID[id]; return `<div class="pp-item${g.cardUsableBy(p, id) ? '' : ' unusable'}">
          <div class="pp-ih"><b>🃏 ${esc(c.name)}${n > 1 ? ` ×${n}` : ''}</b><span class="muted small">标价 ${c.price} 千 · ${WHEN[c.when] || ''}</span></div>
          <div>${esc(c.desc)}</div>${c.parties ? `<div class="muted small">适用：${c.parties.map(x => PARTIES[x].name).join('、')}${g.cardUsableBy(p, id) ? '' : '（不适用于本党，可在磋商时被强制买断）'}</div>` : ''}</div>`; }).join('')
        || '<p class="muted">没有行动卡。经过起点或停在机会格可以抽卡。</p>');
    const items = p.items.map(id => { const it = ITEM_BY_ID[id]; return `<div class="pp-item item"><div class="pp-ih"><b>${it.icon} ${esc(it.name)}</b><span class="muted small">买价 ${it.price} 千 · 掷骰前使用</span></div><div>${esc(it.desc)}</div></div>`; }).join('')
      || `<p class="muted">没有道具（最多 ${ITEM_MAX} 件，可在竞选总部 14、34 号格购买）。</p>`;
    const pd = PARTY_DICE[p.party];
    const dice = pd ? `<div class="pp-dice"><b>${esc(pd.name)}</b> ${pd.faces.map(f => `<span class="pp-face">${f}</span>`).join('')}
      ${pd.bonus ? `<span class="muted small">${Object.entries(pd.bonus).map(([f, b]) => `掷 ${f}：${Object.entries(b).map(([t, a]) => `+${a}千${VT_NAME[t]}`).join('、')}`).join('；')}</span>` : ''}</div>` : '';
    const st = g.stats || { steps: {}, paid: {}, got: {} };
    // 已知密令：公开爆料的，加上你自己的线人打探到的
    const viewer = this.secretViewer(g);
    const knownIdx = p === viewer ? [] : [...new Set([...(p.exposed || []), ...((viewer && viewer.known || {})[p.id] || [])])];
    const intelHtml = p === viewer ? ((p.exposed || []).length ? `<h4>⚠️ 已被爆料的密令</h4>${p.exposed.map(i => `<div class="pp-item intel">「${esc(p.hidden[i].text)}」<span class="muted small">所有人都知道了</span></div>`).join('')}` : '')
      : knownIdx.length ? `<h4>🔎 已知密令</h4>${knownIdx.map(i => `<div class="pp-item intel"><b>${p.hidden[i].kind === 'win' ? '★' : '⚙️'} ${esc(p.hidden[i].text)}</b><span class="muted small">${(p.exposed || []).includes(i) ? '公开爆料' : '你的线人打探到'}</span></div>`).join('')}` : '';
    return `<div class="box ppanel" style="--pc:${p.color}">
      <h3>玩家面板 <span class="muted">点政党切换，也可以点下方政党卡</span></h3>
      <div class="pp-tabs" role="group" aria-label="选择政党">${tabs}</div>
      <div class="pp-head"><div><div class="pp-name">${esc(p.name)}</div><div class="muted small">${status}</div></div>
        <div class="pp-big"><b>${g.seatsOf(p).length}</b><small>席</small>${p.flags ? `<span class="flagc"> +🚩${p.flags}</span>` : ''}<br><span class="muted small">共 ${tot} 千票</span></div></div>
      <div class="pp-grid">
        <section><h4>选票 <span class="muted small">千票</span></h4>${votes}${dice ? `<h4>专属骰</h4>${dice}` : ''}
          ${g.settings.skills && PARTY_SKILLS[p.party] ? `<h4>政党技能 <span class="muted small">${p.skillUsed ? '本局已用' : '一局一次'}</span></h4><div class="pp-item${p.skillUsed ? ' unusable' : ''}"><b>${PARTY_SKILLS[p.party].icon} ${esc(PARTY_SKILLS[p.party].name)}</b><div>${esc(PARTY_SKILLS[p.party].desc)}</div></div>` : ''}
          ${g.settings.stateGov ? `<h4>州政权 <span class="muted small">收票 +${STATE_GOV_RENT * 100}%，每轮 ${STATE_GOV_GRANT} 千拨款</span></h4><div class="muted small">${g.statesOf(p).length ? g.statesOf(p).map(st => `<b class="stchip">🏛️ ${esc(st)}</b>`).join(' ') : '还没有。拿下一个州过半的选区就能执政。'}</div>` : ''}
          ${g.pledgeProgress(p) ? (() => { const pr = g.pledgeProgress(p); return `<h4>竞选宣言 <span class="muted small">本轮</span></h4><div class="pp-item"><b>${pr.pl.icon} ${esc(pr.pl.name)}</b>　${pr.now} / ${pr.need}${pr.limit ? '（不能超过）' : ''} ${pr.ok ? '✅' : ''}<div>${esc(g.pledgeText(pr.pl))}</div><div class="muted small">达成得 ${esc(g.pledgeReward(pr.pl))}；没达成扣 ${PLEDGE_FAIL} 千票</div></div>`; })() : ''}
          ${g.settings.awards ? `<h4>本轮颁奖统计</h4><div class="muted small">走了 ${st.steps[p.id] || 0} 步 · 交过路费 ${st.paid[p.id] || 0} 千 · 收过路费 ${st.got[p.id] || 0} 千</div>` : ''}</section>
        <section><h4>选区 <span class="muted small">${seats.length} 个${p.flags ? `，另有民心旗 ${p.flags} 面（组阁时各算 1 席）` : ''}</span></h4>
          ${seats.length ? `<div class="table-wrap"><table class="pp-seats"><tr><th>选区</th><th>州</th><th>等级</th><th class="num">过路费</th><th class="num">升级</th></tr>${seatRows}</table></div>
          <p class="muted small">过路费为基础值${g.settings.stateGov ? '（已算州政权加成）' : ''}；友党按 ${g.settings.allyRent * 100}% 收取${g.sprint ? '，冲刺阶段翻倍' : ''}。</p>` : '<p class="muted">还没有选区。</p>'}</section>
        <section><h4>行动卡</h4>${cards}<h4>道具</h4>${items}${intelHtml}</section>
      </div>${p === this.secretViewer(g) && !g.over ? `<h4 class="pp-sec-h">🔏 密令进度</h4>${this.progressHtml(g, p)}` : ''}</div>`;
  },
  renderSidebar(g) {
    const players = g.players.map(p => {
      const tot = g.totalVotes(p) || 1;
      return `<div class="pcard${p === g.current ? ' cur' : ''}${p === this.panelPlayer(g) ? ' sel' : ''}" data-pp="${p.id}" role="button" tabindex="0" title="在玩家面板查看" style="border-color:${p.color}">
        <div class="t"><span class="nm">${esc(p.name)} <span class="muted small">${p.isAI ? '电脑' : '玩家'}${p.jail > 0 ? ' · 狱中' + p.jail : ''}</span></span><span class="seats">${g.seatsOf(p).length}<small> 席</small>${p.flags ? `<small class="flagc"> +🚩${p.flags}</small>` : ''}</span></div>
        <div class="muted">${p.coal ? esc(g.coal(p.coal).name) : '独立'} · 共 ${g.totalVotes(p)} 千票 · 行动卡 ${p.cards.length}${p.items.length ? ' · 道具 ' + p.items.map(id => ITEM_BY_ID[id].icon).join('') : ''}</div>
        <div class="vbar">${VT.map(t => `<span class="bg-${t}" style="width:${p.votes[t] / tot * 100}%"></span>`).join('')}</div>
        <div class="votes">${VT.map(t => `<span class="v-${t}" title="${VT_NAME[t]}"><small>${VT_SHORT[t]}</small>${p.votes[t]}</span>`).join('')}</div>
      </div>`;
    }).join('');
    const html = `${this.playerPanel(g)}
      <div class="box"><h3>国会议席 <span class="muted">共 ${TOTAL_SEATS} 席</span></h3>${this.hemicycle(g)}${this.coalHtml(g)}</div>
      <div class="box"><h3>公开规则</h3><ul class="bans">${g.bans.map(b => `<li class="${b.active ? '' : 'off'}">${esc(b.text)}</li>`).join('')}</ul></div>
      <div class="box"><h3>政党与选票 <span class="muted">千票</span></h3>${players}</div>`;
    if (html === this.sidebarKey) return;   // 侧栏内容没变就不重建
    this.sidebarKey = html;
    $('#sidebar').innerHTML = html;
    $('#sidebar').querySelectorAll('[data-pp]').forEach(el => {
      const pick = () => { const v = el.dataset.pp; this.panelPid = v === 'follow' ? null : +v; this.sidebarKey = null; this.renderSidebar(g); };
      el.onclick = pick;
      if (el.tagName !== 'BUTTON') el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
    });
  },
  // 一帧里不管叫多少次都只重画一次（写一行日志就会叫一次）；页面在后台时 rAF 不跑，用定时器兜底
  render(g) {
    if (!g || g !== this.game || !this.boardReady) return;
    if (this.renderQueued) return;
    this.renderQueued = true;
    const run = () => { if (!this.renderQueued) return; this.renderQueued = false; clearTimeout(to); this.renderNow(this.game); };
    const to = setTimeout(run, 80);
    requestAnimationFrame(run);
  },
  renderNow(g) {
    if (!g || g !== this.game || !this.boardReady) return;
    Board2D.update(g); this.renderCenter(g); this.renderSidebar(g);
    Music.setSprint(g.sprint); Music.setTrack(g.over ? 'home' : g.lap);
  },
  // 公屏广播
  CAST_KIND: { flag: ['民心旗', '#c8102e'], shop: ['总部', '#0b7285'], item: ['道具', '#0b7285'], sprint: ['冲刺', '#e8590c'], mini: ['小游戏', '#7048e8'], card: ['行动卡', '#7c5cd6'], chance: ['机会', '#d99a00'], fate: ['命运', '#9b4dca'], intl: ['国际事务', '#1c7ed6'], seat: ['选区', '#1f8a5b'],
    duel: ['决斗', '#c8102e'], jail: ['监狱', '#6b7280'], dice: ['骰子', '#e3a008'], spin: ['转盘', '#0c8599'], gov: ['组阁', '#c8102e'], trade: ['交易时间', '#d6336c'], award: ['颁奖', '#e3a008'], agent: ['反贪会', '#3b4a6b'], skill: ['技能', '#c2255c'], state: ['州政权', '#b7791f'] },
  broadcast(g, c) {
    if (g !== this.game) return;
    const [label, color] = this.CAST_KIND[c.kind] || ['公告', '#e3a008'];
    this.casts = [{ ...c, label, color }, ...(this.casts || [])].slice(0, 5);
    const snd = { skill: 'up', chance: 'card', card: 'card', item: 'card', fate: 'fate', intl: 'fate', sprint: 'fate', jail: 'jail', duel: 'duel', shop: 'coin' }[c.kind]
      || (c.kind === 'agent' && c.title.startsWith('反贪会调查') ? 'agent' : null);
    if (snd) this.sfx(snd);
    Board2D.broadcast(g, c);
  },
  // 转盘：结果由引擎先决定，这里只负责播放
  spin(g, p, cell, segs, idx) {
    if (!this.humans().length || (p.isAI && this.fast() && !this.stepMode())) return Promise.resolve();
    const colors = cell.type === 'reward' ? ['#1f8a5b', '#d99a00', '#6a4bc4'] : ['#c8102e', '#d9731a', '#8a3046'];
    return new Promise(res => {
      const dl = this.dialog(`<h3>🎡 ${esc(cell.name)}转盘 · ${esc(p.name)}</h3>
        <div class="wheel-wrap"><div class="pointer"></div>
          <div class="wheel" style="background:conic-gradient(${colors[0]} 0 120deg, ${colors[1]} 120deg 240deg, ${colors[2]} 240deg 360deg)">
            ${[0, 1, 2].map(i => `<b style="transform: rotate(${i * 120 + 60}deg) translateY(-64px) rotate(${-(i * 120 + 60)}deg)">${i + 1}</b>`).join('')}
          </div><div class="hub"></div></div>
        <ol class="seg-list">${segs.map((s, i) => `<li style="--sc:${colors[i]}">${esc(s.label)}</li>`).join('')}</ol>
        <div class="btns"><button class="primary" data-go>${p.isAI ? '转动中…' : '🎡 转动转盘'}</button></div>`);
      const go = dl.d.querySelector('[data-go]'), wheel = dl.d.querySelector('.wheel');
      const close = () => { if (dl.ov.isConnected) { dl.close(); res(); } };
      const finish = () => {
        dl.d.querySelectorAll('.seg-list li')[idx].classList.add('hit');
        go.disabled = false; go.textContent = '继续'; go.onclick = close;
        if (p.isAI && !this.stepMode()) setTimeout(close, Math.max(1500, g.settings.aiSpeed * 2));
      };
      const start = () => {
        go.disabled = true; go.textContent = '转动中…';
        const target = idx * 120 + 60 + (Math.random() * 70 - 35);
        wheel.style.transform = `rotate(${1800 + 360 - target}deg)`;
        setTimeout(finish, 2700);
      };
      if (p.isAI) { go.disabled = true; setTimeout(start, 350); } else go.onclick = start;
    });
  },
  // 开局抽签：签筒里的签一支支翻开，签号就是出手顺序（顺序由引擎先洗好）
  lottery(g) {
    const ps = g.players;
    if (!this.humans().length) { this.toast(`🎋 <b>抽签决定顺序</b>：${ps.map((p, k) => `${k + 1}. ${esc(p.short)}`).join('　')}`, 4000); return Promise.resolve(); }
    const deal = [...ps].sort(() => Math.random() - 0.5);   // 揭签的先后随便，签号才是顺序
    return new Promise(res => {
      const dl = this.dialog(`<h3>🎋 抽签决定出手顺序</h3>
        <p class="muted">每个政党从签筒抽一支签，签号就是整局的出手顺序。</p>
        <div class="lots">${deal.map(p => `<div class="lot" data-id="${p.id}" style="--c:${p.color}"><span class="lot-stick">?</span><b>${esc(p.short)}</b></div>`).join('')}</div>
        <div class="lot-order"></div>
        <div class="btns"><button class="primary" data-go>🎋 抽签！</button></div>`);
      const go = dl.d.querySelector('[data-go]');
      go.onclick = () => {
        go.disabled = true; go.textContent = '抽签中…';
        deal.forEach((p, k) => setTimeout(() => {
          const el = dl.d.querySelector(`.lot[data-id="${p.id}"]`);
          el.querySelector('.lot-stick').textContent = ps.indexOf(p) + 1; el.classList.add('open'); this.sfx('tip');
          if (k === deal.length - 1) {
            dl.d.querySelector('.lot-order').innerHTML = '出手顺序：' + ps.map((q, i) => `<span style="color:${q.color}">${i + 1} ${esc(q.short)}</span>`).join(' → ');
            go.disabled = false; go.textContent = '开始大选'; go.onclick = () => { dl.close(); res(); }; }
        }, 450 * (k + 1)));
      };
    });
  },
  // 政治交易时间：三轴老虎机，结果由引擎先决定，这里依次停下三格
  tradeSlot(g, a, kind, b) {
    this.tip('trade');
    if (!this.humans().length || (a.isAI && b.isAI && this.fast() && !this.stepMode())) { this.toast(`🎰 <b>政治交易时间</b>：${esc(a.name)} → ${esc(kind.name)} → ${esc(b.name)}`, 3500); return Promise.resolve(); }
    const chip = p => `<span class="slot-party" style="--c:${p.color}">${esc(p.short)}</span>`;
    const kindHtml = k => `<span class="slot-kind">${k.icon}<br>${esc(k.name)}</span>`;
    const ps = g.players;
    return new Promise(res => {
      const dl = this.dialog(`<h3>🎰 政治交易时间！</h3>
        <p class="muted">老虎机三格依次停下：<b>第一个政党</b> → <b>交易方式</b> → <b>第二个政党</b>。结果立即生效。</p>
        <div class="slot3"><div class="reel" data-r="0"></div><div class="reel mid" data-r="1"></div><div class="reel" data-r="2"></div></div>
        <ul class="slot-legend">${TRADE_KINDS.map(k => `<li data-k="${k.id}">${k.icon} <b>${esc(k.name)}</b>：${esc(k.desc)}</li>`).join('')}</ul>
        <div class="slot-result"></div>
        <div class="btns"><button class="primary" data-go>🎰 拉杆！</button></div>`);
      const reels = [...dl.d.querySelectorAll('.reel')], go = dl.d.querySelector('[data-go]');
      const faces = [() => chip(ps[Math.floor(Math.random() * ps.length)]), () => kindHtml(TRADE_KINDS[Math.floor(Math.random() * TRADE_KINDS.length)]), () => chip(ps[Math.floor(Math.random() * ps.length)])];
      const final = [chip(a), kindHtml(kind), chip(b)];
      reels.forEach((r, i) => { r.innerHTML = faces[i](); });
      const close = () => { if (dl.ov.isConnected) { dl.close(); res(); } };
      const pull = () => {
        go.disabled = true; go.textContent = '转动中…';
        const ivs = reels.map((r, i) => setInterval(() => { r.innerHTML = faces[i](); }, 70));
        [900, 1700, 2500].forEach((t, i) => setTimeout(() => {
          clearInterval(ivs[i]); reels[i].innerHTML = final[i]; reels[i].classList.add('stopped'); this.sfx('ding');
          if (i === 1) dl.d.querySelector(`[data-k="${kind.id}"]`).classList.add('hit');
          if (i === 2) {
            dl.d.querySelector('.slot-result').innerHTML = `<b style="color:${a.color}">${esc(a.name)}</b> → ${esc(kind.name)} → <b style="color:${b.color}">${esc(b.name)}</b>`;
            go.disabled = false; go.textContent = '继续'; go.onclick = close;
            if (!this.stepMode() && a.isAI && b.isAI) setTimeout(close, Math.max(2500, g.settings.aiSpeed * 3));
          }
        }, t));
      };
      go.onclick = pull;
    });
  },
  // 每轮颁奖
  awards(g, list, pledges = []) {
    this.tip('awards'); this.sfx('fanfare');
    const html = (list.length ? `<div class="award-list">${list.map(aw => `<div class="award-row"><span class="award-ico">${aw.icon}</span>
      <div><b>${esc(aw.name)}</b> <span class="muted small">${esc(aw.desc)}</span><br>${aw.winners.map(p => `<b style="color:${p.color}">${esc(p.name)}</b>`).join('、')} · ${esc(aw.fmt(aw.value))}</div>
      <span class="award-prize">+${AWARD_PRIZE} 千</span></div>`).join('')}</div><p class="muted">奖品为万能票。并列时每党都有奖。</p>` : '')
      + (pledges.length ? `<h4>📜 竞选宣言结算</h4><div class="award-list">${pledges.map(x => `<div class="award-row"><span class="award-ico">${x.ok ? '✅' : '❌'}</span>
      <div><b style="color:${x.p.color}">${esc(x.p.name)}</b>${x.p.isAI ? '' : ' 🙋'} · ${x.pl.icon} ${esc(x.pl.name)}<br><span class="muted small">${esc(g.pledgeText(x.pl))}（${x.now} / ${x.need}）</span></div>
      <span class="award-prize ${x.ok ? '' : 'bad'}">${x.ok ? '+' + esc(g.pledgeReward(x.pl)) : '−' + PLEDGE_FAIL + ' 千'}</span></div>`).join('')}</div>` : '');
    if (!this.humans().length || this.fast()) {
      const mine = pledges.filter(x => !x.p.isAI).map(x => `你的宣言「${esc(x.pl.name)}」${x.ok ? '兑现 ✅' : '跳票 ❌'}`).join('；');
      this.toast(`🏅 <b>第 ${g.lap} 轮结算</b>：${list.map(aw => `${esc(aw.name)} ${aw.winners.map(p => esc(p.name)).join('、')}`).join('；')}${mine ? '<br>' + mine : ''}`, 4500); return Promise.resolve();
    }
    return this.alert(`🏅 第 ${g.lap} 轮结算`, html, '继续');
  },
  // 竞选宣言：三选一
  pledge(g, p, opts) {
    this.tip('pledge');
    return new Promise(res => {
      const dl = this.dialog(`<h3>📜 第 ${g.lap} 轮竞选宣言 · 请【${esc(p.name)}】选一张</h3>
        <p class="muted">这一轮（${g.settings.negotiateEvery} 回合）的小目标。轮末结算：达成得奖励，没达成扣 ${PLEDGE_FAIL} 千票。</p>
        <div class="pledge-list">${opts.map(pl => `<button type="button" class="pledge-card" data-id="${pl.id}"><span class="pledge-ico">${pl.icon}</span>
          <b>${esc(pl.name)}</b><span>${esc(g.pledgeText(pl))}</span><em>达成：${esc(g.pledgeReward(pl))}</em></button>`).join('')}</div>`);
      dl.d.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => { dl.close(); res(b.dataset.id); }; });
    });
  },
  // 补选竞标：人类出价
  bid(g, p, cell, min) {
    return new Promise(res => {
      const tot = g.totalVotes(p), mine = g.seatsOf(p).filter(c => c.state === cell.state).length, need = stateNeed(cell.state);
      const hint = g.settings.stateGov && need ? (mine + 1 >= need && g.stGov[cell.state] !== p.id ? `<br>💡 你在${esc(cell.state)}已有 ${mine} 席，拿下它就能组成州政府。` : `<br><span class="muted small">${esc(cell.state)}州政权要 ${STATE_SEATS[cell.state]} 席中的 ${need} 席，你有 ${mine} 席。</span>`) : '';
      const dl = this.dialog(`<h3>📮 补选竞标 · ${esc(cell.name)}（${esc(cell.state)}）</h3>
        <div>各党同时秘密出价，最高的拿下这个选区（1 级）并照价付票；同价时选区较少的政党优先。任何类型的选票都能出。<br>
        平常竞选的门槛：${fmtReq(cell.req)}（共 ${cell.total} 千）。底价 <b>${min}</b> 千，你有 <b>${tot}</b> 千票。${hint}</div>
        <div class="bid-row"><input type="range" min="${min}" max="${tot}" value="${Math.min(tot, Math.round(cell.total * 0.7))}" step="1" aria-label="出价"><output></output></div>
        <div class="btns"><button data-n>不参加</button><button class="primary" data-y>出价</button></div>`);
      const r = dl.d.querySelector('input'), o = dl.d.querySelector('output');
      const show = () => { o.textContent = `${r.value} 千票（门槛的 ${Math.round(r.value / cell.total * 100)}%）`; };
      r.oninput = show; show();
      dl.d.querySelector('[data-y]').onclick = () => { dl.close(); res(+r.value); };
      dl.d.querySelector('[data-n]').onclick = () => { dl.close(); res(0); };
    });
  },
  bidResult(g, cell, rows, winner, min) {
    const line = `<b>📮 ${esc(cell.name)} 补选</b>：${winner ? `${esc(winner.name)} 以 ${rows[0].bid} 千票拿下` : '流标'}`;
    if (!this.humans().length || this.fast() || !rows.some(r => !r.p.isAI)) { this.toast(line, 3500); return Promise.resolve(); }
    return this.alert(`📮 ${cell.name} 补选开标`, `<div class="table-wrap"><table class="win"><tr><th>政党</th><th>出价</th><th></th></tr>${rows.map(r => `<tr><td style="color:${r.p.color}"><b>${esc(r.p.name)}</b>${r.p.isAI ? '' : ' 🙋'}</td><td>${r.bid ? r.bid + ' 千' : '<span class="muted">不参加</span>'}</td><td>${r.p === winner ? '🏆 当选' : ''}</td></tr>`).join('')}</table></div>
      <p class="muted small">底价 ${min} 千。只有当选的政党付票。</p>`, '继续');
  },
  // ---------- 剧本挑战 ----------
  scenarioIntro(g) {
    const sc = SCENARIO_BY_ID[g.scenario]; if (!sc) return Promise.resolve();
    return this.alert(`🎬 剧本挑战 · ${sc.name}`, `<div class="evcard"><div class="kind">${sc.icon} 剧本</div><div class="title">${esc(sc.name)}</div><div class="fx">${esc(sc.desc)}</div></div>
      <ul class="scen-stars">${sc.stars.map((x, k) => `<li><b>${'★'.repeat(k + 1)}</b> ${esc(x.text)}</li>`).join('')}</ul><p class="muted small">第一颗星是获胜；后两颗要在获胜的前提下才算。</p>`, '开始');
  },
  scenarioStars(g, res) {
    const sc = SCENARIO_BY_ID[g.scenario], me = g.players.find(p => !p.isAI);
    if (!sc || !me) return null;
    const won = res.type === 'win' && res.results.some(r => r.ok && r.p === me);
    const got = sc.stars.map((x, k) => won && (k === 0 || x.check(g, me, res)));
    return { sc, got, n: got.filter(Boolean).length };
  },
  // 棋盘图层钩子
  async rollDice(g, manual) { this.render(g); this.sfx('dice'); await Board2D.roll(g, manual, g.current.isAI ? (this.fast() ? 250 : 600) : 850); this.sfx('diceStop'); },
  say(g, p, text) { if (g === this.game) Board2D.say(p.id, text, p.color); },
  fx(kind, cell) {
    if (kind === 'won' || kind === 'up') Board2D.stamp(cell.i);
    if (kind === 'flag') Board2D.flagFx(cell.i);
    this.sfx({ won: 'seat', up: 'up', flag: 'flag' }[kind]);
  },
  floatDeltas(g, pending) { if (g === this.game) Board2D.float(g, pending); },

  // ---------- 政党磋商面板 ----------
  negotiation(g) {
    this.tip('nego'); if (g.players.some(p => !p.isAI && p.coal && g.membersOf(p.coal).length >= 2)) this.tip('hop');
    return new Promise(res => {
      const dl = this.dialog('', true);
      const logStart = g.nego.logStart;
      const st = { who: null, act: 'join', msg: '' };
      const hs = () => g.players.filter(p => !p.isAI);
      const draw = () => {
        const avail = hs();
        if (!st.who || !avail.includes(st.who)) st.who = avail.find(p => g.actionsLeft(p) > 0) || avail[0];
        const p = st.who;
        const left = g.actionsLeft(p);
        dl.d.innerHTML = `
          <h3>🤝 政党磋商 · 第 ${g.lap} 轮${g.nego.special ? '（特别会议）' : ''}</h3>
          <p class="muted">玩家可以私下或公开商量、献议、威胁、诱惑。谈妥后在这里执行：组成/离开联盟、决定首相人选、交易行动卡/选区/选票。交易选区或选票有可能引发选民不满。</p>
          <div class="nego">
            <div>
              ${this.coalHtml(g)}
              <h4 style="margin:8px 0 4px">磋商记录</h4>
              <div class="nlog" id="nlog">${g.logs.slice(logStart).map(l => `<div>${esc(l)}</div>`).join('') || '<span class="muted">（暂无）</span>'}</div>
            </div>
            <div class="form">
              <label>发起政党
                <select id="n-who">${avail.map(q => `<option value="${q.id}" ${q === p ? 'selected' : ''}>${esc(q.name)}（剩余${g.actionsLeft(q)}次）</option>`).join('')}</select>
                <button class="small" id="n-secret">🔏 我的密令</button>
              </label>
              ${(() => { const adv = this.negoAdvice(g, p); return adv.length ? `<div class="advice"><div class="advice-h">💡 推荐动作 <span class="muted small">按你的阵营和密令算出；同意机会是按电脑的想法估计的</span></div>
                ${adv.map((a, k) => { const ch = this.consentChance(g, p, a); return `<div class="advice-row${a.star ? ' star' : ''}"><div><b>${a.star ? '⭐ ' : ''}${esc(a.text)}</b><div class="muted small">${esc(a.note)}</div>${ch ? `<span class="chance c-${ch.cls}">${esc(ch.text)}</span>` : ''}</div><button class="small" data-adv="${k}">填好</button></div>`; }).join('')}</div>` : ''; })()}
              <label>动作
                <select id="n-act">
                  ${[['join', '申请加入联盟'], ['invite', p.coal ? '邀请政党加入我方联盟' : '与其他政党组成新联盟'], ['leave', '退出联盟'], ['pm', '提名首相/副首相'], ['trade', '交易（选票/行动卡/选区）'], ['force', '强制买断行动卡'], ['card', '使用行动卡']]
                    .map(([v, t]) => `<option value="${v}" ${st.act === v ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </label>
              <div id="n-fields">${this.negoFields(g, p, st)}</div>
              <div class="btns" style="justify-content:flex-start">
                <button class="primary" id="n-go" ${left > 0 || st.act === 'card' ? '' : 'disabled'}>执行</button>
                <span class="result">${esc(st.msg)}</span>
              </div>
            </div>
          </div>
          <div class="btns"><button class="danger" id="n-end">结束磋商</button></div>`;
        const nl = dl.d.querySelector('#nlog'); nl.scrollTop = nl.scrollHeight;
        dl.d.querySelector('#n-who').onchange = e => { st.who = g.player(+e.target.value); st.msg = ''; draw(); };
        dl.d.querySelector('#n-act').onchange = e => { st.act = e.target.value; st.msg = ''; draw(); };
        const adv = this.negoAdvice(g, p);
        dl.d.querySelectorAll('[data-adv]').forEach(b => { b.onclick = () => { const a = adv[+b.dataset.adv]; st.act = a.act; st.fill = a.fill; st.msg = '已填好，确认后按「执行」'; draw(); }; });
        if (st.fill) { Object.entries(st.fill).forEach(([sel, v]) => { const el = dl.d.querySelector(sel); if (el) el.value = v; }); st.fill = null; }
        dl.d.querySelector('#n-secret').onclick = () => this.showSecret(p);
        const tsel = dl.d.querySelector('#t-target');
        if (tsel) tsel.onchange = e => { st.target = +e.target.value; draw(); };
        dl.d.querySelectorAll('[data-fb]').forEach(b => { b.onclick = async () => { const [qid, id] = b.dataset.fb.split(':'); st.msg = g.negoForceBuy(p, g.player(+qid), id); draw(); }; });
        dl.d.querySelectorAll('[data-nc]').forEach(b => { b.onclick = async () => { await g.useCard(p, b.dataset.nc); st.msg = '已使用'; draw(); }; });
        dl.d.querySelector('#n-go').onclick = async () => {
          const job = this.negoExec(g, p, st, dl.d);   // 先读表单（同步读取），再刷新画面，免得填好的内容被清空
          st.msg = '处理中…'; draw();
          st.msg = await job;
          this.toast(`🤝 ${esc(st.msg)}`, 2500);
          this.render(g); draw();
        };
        dl.d.querySelector('#n-end').onclick = () => { dl.close(); this.render(g); res(); };
      };
      draw();
    });
  },
  // 磋商帮手：按 p 的阵营与胜利密令推荐几步动作；fill 是点「填好」时要选上的表单值
  negoAdvice(g, p) {
    const need = g.threshold(), hates = AI.hates(p), out = [];
    const mine = g.units().find(u => u.members.includes(p));
    const seatsOf = ms => ms.reduce((t, m) => t + g.effSeats(m), 0);
    const judge = (members, coal) => g.checkRules(p, g.govFor(members, coal)).filter(r => !r.ok);
    const describe = (label, members, coal, joining) => {
      const seats = seatsOf(members), fails = judge(members, coal), major = seats >= need;
      const pmFail = fails.some(f => /首相/.test(f.text));
      return {
        score: (major ? (fails.length ? 60 : 100) : 20) + seats - mine.seats, star: major && !fails.length,
        text: `${label}：${joining ? `加入后共 ${seats} 席` : `阵营 ${mine.seats} → ${seats} 席`}${major ? `，达到${g.needWord()}` : `（还差 ${need - seats} 席）`}`,
        note: fails.length ? `你的密令还差：${fails.map(f => f.text).join('；')}${pmFail ? '。可以接着提名自己。' : ''}` : '你的胜利密令全部达成',
      };
    };
    // 邀请别人加入（我在联盟里）或组新联盟（我是独立政党）
    g.players.filter(q => q !== p && (!p.coal || q.coal !== p.coal) && !hates.includes(q.party)).forEach(q => {
      if (p.coal ? !g.canJoin(q, p.coal).ok : !g.canPair(p, q)) return;
      const members = p.coal ? [...g.membersOf(p.coal), q] : [p, q];
      out.push({ ...describe(`邀请${q.name}${p.coal ? '加入' : '组新联盟'}`, members, p.coal ? g.coal(p.coal) : null), act: 'invite', fill: { '#f-q': q.id } });
    });
    // 申请加入别的联盟
    g.coalitions.filter(c => c.id !== p.coal && g.canJoin(p, c.id).ok && !g.membersOf(c.id).some(m => hates.includes(m.party))).forEach(c => {
      out.push({ ...describe(`申请加入${c.name}`, [...g.membersOf(c.id), p], c, true), act: 'join', fill: { '#f-coal': c.id } });
    });
    out.sort((a, b) => b.score - a.score);
    const picks = out.filter(x => x.score > 20).slice(0, 3);
    // 补密令：首相人选、不能共处的政党
    const fails = judge(mine.members, mine.coal);
    if (p.coal && fails.some(f => /出任首相/.test(f.text))) picks.unshift({ star: false, text: '提名自己当首相', note: '需要联盟过半成员同意。', act: 'pm', fill: { '#f-pm': p.id } });
    const ban = fails.find(f => /都不能来自/.test(f.text));
    if (p.coal && ban && !fails.some(f => /出任首相/.test(f.text))) picks.unshift({ star: false, text: '改提名首相人选', note: `避开「${ban.text}」里说的政党，例如提名自己。`, act: 'pm', fill: { '#f-pm': p.id } });
    if (p.coal && fails.some(f => f.text.startsWith('位子不够分'))) picks.unshift({ star: false, text: '联盟超员了', note: `你的密令要求执政联盟不超过 ${g.govLimit()} 个政党，现在有 ${mine.members.length} 个。别再拉人；必要时退出另组小联盟（会失去一个选区）。`, act: 'leave', fill: {} });
    if (p.coal && mine.members.some(m => m !== p && hates.includes(m.party))) picks.unshift({ star: false, text: '退出联盟', note: '联盟里有你密令说不能共处的政党，留下来组阁你也不算赢。', act: 'leave', fill: {} });
    return picks.slice(0, 4);
  },
  // 估计对方会不会同意：把电脑的判断逻辑跑 40 次取比例（它带随机成分）
  consentChance(g, p, a) {
    const trial = fn => { let ok = 0; for (let k = 0; k < 40; k++) if (fn()) ok++; return ok / 40; };
    let r = null;
    if (a.act === 'leave') return { text: '不需要同意', cls: 'na' };
    if (a.act === 'invite') {
      const q = g.player(a.fill['#f-q']); if (!q.isAI) return { text: '要问真人玩家', cls: 'na' };
      r = trial(() => AI.approve(g, q, 'invite', { inviter: p, cid: p.coal }));
    } else if (a.act === 'join') {
      const cid = a.fill['#f-coal'], leader = g.leaderOf(cid); if (!leader.isAI) return { text: '要问真人玩家', cls: 'na' };
      r = trial(() => AI.approve(g, leader, 'join', { joiner: p, cid }));
    } else if (a.act === 'pm') {
      const ms = g.membersOf(p.coal), others = ms.filter(m => m !== p);
      if (others.some(m => !m.isAI)) return { text: '要问联盟里的真人玩家', cls: 'na' };
      r = trial(() => 2 * (1 + others.filter(m => AI.approve(g, m, 'pm', { proposer: p, pm: a.fill['#f-pm'], dpm: null, cid: p.coal })).length) > ms.length);
    }
    if (r == null) return null;
    const lv = r >= 0.7 ? ['高', 'hi'] : r >= 0.35 ? ['中', 'mid'] : ['低', 'lo'];
    return { text: `同意机会：${lv[0]}（约 ${Math.round(r * 100)}%）`, cls: lv[1] };
  },
  // 跳槽代价的提醒：p 现在退出联盟会失去哪个选区
  hopWarn(g, p) {
    const c = g.hopCost(p);
    return c ? `<p class="warn">⚠️ 跳槽代价：退出现在的联盟，你会失去 <b>${esc(c.name)}</b>（${c.level} 级）。</p>` : '';
  },
  negoFields(g, p, st) {
    const others = g.players.filter(q => q !== p);
    switch (st.act) {
      case 'join': {
        const cs = g.coalitions.filter(c => c.id !== p.coal);
        if (!cs.length) return '<p class="muted">没有其他联盟。</p>';
        return `<label>目标联盟 <select id="f-coal">${cs.map(c => `<option value="${c.id}">${esc(c.name)}（${g.coalSeats(c.id)}席${g.canJoin(p, c.id).ok ? '' : '·受公开规则禁止'}）</option>`).join('')}</select></label>
          <p class="muted">需联盟首领（首相人选或最大党）同意。可以先通过交易给出好处。</p>${this.hopWarn(g, p)}`;
      }
      case 'invite': {
        const qs = others.filter(q => !p.coal || q.coal !== p.coal);
        return `<label>邀请对象 <select id="f-q">${qs.map(q => `<option value="${q.id}">${esc(q.name)}（${q.coal ? esc(g.coal(q.coal).name) : '独立'}·${g.seatsOf(q).length}席）</option>`).join('')}</select></label>
          ${p.coal ? '' : `<label>新联盟名称 <input id="f-name" value="${esc(p.short)}联盟"></label>`}
          <p class="muted">需对方同意；对方会退出原联盟（挖角），并因为跳槽失去一个选区。</p>`;
      }
      case 'leave': return p.coal ? `<p>退出「${esc(g.coal(p.coal).name)}」，成为独立政党。</p>${this.hopWarn(g, p)}` : '<p class="muted">你目前是独立政党。</p>';
      case 'pm': {
        if (!p.coal) return '<p class="muted">你必须先加入联盟。</p>';
        const ms = g.membersOf(p.coal);
        const opt = sel => ms.map(m => `<option value="${m.id}" ${sel === m.id ? 'selected' : ''}>${esc(m.name)}（${g.seatsOf(m).length}席）</option>`).join('');
        return `<label>首相 <select id="f-pm">${opt(p.id)}</select></label>
          <label>副首相 <select id="f-dpm"><option value="">（无）</option>${opt(null)}</select></label>
          <p class="muted">需联盟过半成员同意（包括你自己）。未议定时默认由最大党出任首相。</p>`;
      }
      case 'trade': {
        if (!others.length) return '';
        const q = g.player(st.target != null && st.target !== p.id ? st.target : others[0].id);
        st.target = q.id;
        const side = (who, pre) => `
          <div class="vin">${VT.map(t => `<span>${VT_NAME[t]}</span><input type="number" min="0" max="${who.votes[t]}" value="0" data-${pre}v="${t}">`).join('')}</div>
          <div class="list">${who.cards.map((id, i) => `<label><input type="checkbox" data-${pre}c="${i}"> 卡「${esc(CARD_BY_ID[id].name)}」</label>`).join('<br>') || '<span class="muted">无行动卡</span>'}</div>
          <div class="list">${g.seatsOf(who).map(c => `<label><input type="checkbox" data-${pre}s="${c.i}"> 选区 ${esc(c.name)}（${c.level}级）</label>`).join('<br>') || '<span class="muted">无选区</span>'}</div>`;
        return `<label>交易对象 <select id="t-target">${others.map(o => `<option value="${o.id}" ${o === q ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
          <div class="trade"><fieldset><legend>我给出</legend>${side(p, 'g')}</fieldset><fieldset><legend>我索取（${esc(q.name)}）</legend>${side(q, 'r')}</fieldset></div>`;
      }
      case 'force': {
        const list = g.forceBuyable(p);
        return list.length ? list.map(x => `<div>${esc(x.q.name)} 的「${esc(x.c.name)}」· 标价 ${x.c.price} <button class="small" data-fb="${x.q.id}:${x.id}">买断</button></div>`).join('')
          : '<p class="muted">没有可强制买断的卡（卡片须适用于本党、且不适用于持有者）。</p>';
      }
      case 'card': {
        const cs = [...new Set(p.cards)].filter(id => CARD_BY_ID[id].when === 'any' && g.cardUsableBy(p, id));
        return cs.length ? cs.map(id => `<div>「${esc(CARD_BY_ID[id].name)}」${esc(CARD_BY_ID[id].desc)} <button class="small" data-nc="${id}">使用</button></div>`).join('')
          : '<p class="muted">磋商期间可使用的卡：「道歉」「毫无原则」。其他行动卡请在自己回合掷骰前使用。</p>';
      }
      default: return '';
    }
  },
  async negoExec(g, p, st, d) {
    const val = s => d.querySelector(s) && d.querySelector(s).value;
    switch (st.act) {
      case 'join': return val('#f-coal') ? g.negoJoin(p, val('#f-coal')) : '无效';
      case 'invite': return val('#f-q') ? g.negoInvite(p, g.player(+val('#f-q')), (val('#f-name') || '').trim() || null) : '无效';
      case 'leave': return g.negoLeave(p);
      case 'pm': return g.negoPM(p, +val('#f-pm'), val('#f-dpm') === '' ? null : +val('#f-dpm'));
      case 'trade': {
        const q = g.player(st.target);
        const read = (who, pre) => ({
          votes: Object.fromEntries(VT.map(t => [t, Math.max(0, Math.floor(+d.querySelector(`[data-${pre}v="${t}"]`).value || 0))])),
          cards: [...d.querySelectorAll(`[data-${pre}c]:checked`)].map(x => who.cards[+x.dataset[pre + 'c']]),
          seats: [...d.querySelectorAll(`[data-${pre}s]:checked`)].map(x => +x.dataset[pre + 's']),
        });
        return g.negoTrade(p, q, { give: read(p, 'g'), get: read(q, 'r') });
      }
      default: return '请直接点击列表中的按钮';
    }
  },

  // ---------- 结局 ----------
  // 终局回顾：结果 / 趣味奖项 / 席位走势，三个分页
  RECAP_AWARDS: [
    { key: 'got', icon: '🏦', name: '收租王', fmt: n => `收了 ${n} 千票过路费` },
    { key: 'paid', icon: '💸', name: '派钱王', fmt: n => `交了 ${n} 千票过路费` },
    { key: 'jail', icon: '🔒', name: '监狱常客', fmt: n => `入狱 ${n} 次` },
    { key: 'agent', icon: '🕵️', name: '反贪会熟客', fmt: n => `被调查 ${n} 次` },
    { key: 'mini', icon: '🎮', name: '小游戏之王', fmt: n => `夺冠 ${n} 次` },
    { key: 'cards', icon: '🃏', name: '出牌狂', fmt: n => `打出 ${n} 张行动卡` },
    { key: 'steps', icon: '🏃', name: '最会跑场', fmt: n => `走了 ${n} 步` },
    { key: 'duel', icon: '⚔️', name: '决斗王', fmt: n => `赢了 ${n} 场决斗` },
    { key: 'flags', icon: '🚩', name: '民心旗收藏家', fmt: n => `买了 ${n} 面民心旗` },
  ],
  recapAwards(g) {
    const t = g.tally || {};
    return this.RECAP_AWARDS.map(aw => {
      const m = t[aw.key] || {}, best = Math.max(0, ...g.players.map(p => m[p.id] || 0));
      return { ...aw, value: best, winners: best > 0 ? g.players.filter(p => (m[p.id] || 0) === best) : [] };
    }).filter(aw => aw.winners.length);
  },
  recapHeadline(g, res) {
    if (res.type === 'doom') return { html: '<p class="recap-head">💀 迟迟无法组成政府，国家灭亡。全体玩家失败！</p>', text: '💀 迟迟无法组成政府，国家灭亡，全体失败。' };
    const win = res.results.filter(r => r.ok).map(r => r.p);
    const pm = g.player(res.gov.pm).name, dpm = res.gov.dpm != null ? g.player(res.gov.dpm).name : null;
    return {
      html: `<p class="recap-head">🏛️ <b>${esc(res.unit.name)}</b> 以 ${res.unit.seats} 席组成政府！<br>首相：${esc(pm)}${dpm ? ' · 副首相：' + esc(dpm) : ''}</p>
        <p>🏆 胜利者：<b>${win.map(p => esc(p.name)).join('、')}</b>${win.some(p => !p.isAI) ? '　🎉 你赢了！' : this.humans().length ? '　（你没有赢）' : ''}</p>
        <p class="muted">执政联盟中未满足密令的政党虽然执政，但不算胜利。</p>`,
      text: `🏛️ ${res.unit.name} 以 ${res.unit.seats} 席组成政府，首相 ${pm}${dpm ? '，副首相 ' + dpm : ''}\n🏆 胜利者：${win.map(p => p.name).join('、')}`,
    };
  },
  recapText(g, res) {
    const aws = this.recapAwards(g);
    return [`🇲🇾 大马政坛大富翁 · 战报（第${g.lap}轮·第${g.round}回合）`, this.recapHeadline(g, res).text,
      '各党席位：' + [...g.players].sort((a, b) => g.effSeats(b) - g.effSeats(a)).map(p => `${p.name} ${g.seatsOf(p).length}${p.flags ? '+🚩' + p.flags : ''}`).join('、'),
      ...(aws.length ? ['趣味奖项：', ...aws.map(aw => `${aw.icon} ${aw.name}：${aw.winners.map(p => p.name).join('、')}（${aw.fmt(aw.value)}）`)] : []),
    ].join('\n');
  },
  // 席位走势：每回合结束时各党的有效席位（含民心旗），一党一条线
  seatChart(g) {
    const H = g.history || [];
    if (H.length < 2) return '<p class="muted">对局太短，还画不出走势。</p>';
    const W = 640, HT = 280, L = 34, R = 84, T = 14, B = 30;
    const maxY = Math.max(4, ...H.flatMap(h => h.s)) + 1;
    const x = i => L + (W - L - R) * i / (H.length - 1), y = v => T + (HT - T - B) * (1 - v / maxY);
    const ticks = []; for (let v = 0; v <= maxY; v += maxY > 20 ? 5 : maxY > 8 ? 2 : 1) ticks.push(v);
    const me = g.players.find(p => !p.isAI);
    // 线尾标签：按最终席位排开，避免重叠
    // 先往下推开，再从底部往上收，标签尽量贴近自己那条线
    const ends = g.players.map(p => ({ p, y0: y(H[H.length - 1].s[p.id]) })).sort((a, b) => a.y0 - b.y0 || a.p.id - b.p.id);
    ends.forEach(e => { e.y = e.y0; });
    for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + 13);
    const floor = HT - B + 4;
    if (ends.length && ends[ends.length - 1].y > floor) {
      ends[ends.length - 1].y = floor;
      for (let k = ends.length - 2; k >= 0; k--) ends[k].y = Math.min(ends[k].y, ends[k + 1].y - 13);
    }
    const step = Math.max(1, Math.ceil(H.length / 10));
    const svg = `<svg class="seatchart" viewBox="0 0 ${W} ${HT}" role="img" aria-label="各政党每回合席位走势">
      ${ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      ${H.map((h, i) => (i % step === 0 || i === H.length - 1) ? `<text class="tick" x="${x(i)}" y="${HT - 10}" text-anchor="middle">${h.r}</text>` : '').join('')}
      ${g.players.filter(p => p !== me).concat(me ? [me] : []).map(p => `<polyline class="sline${p === me ? ' me' : ''}" style="stroke:${p.color}" points="${H.map((h, i) => `${x(i).toFixed(1)},${y(h.s[p.id]).toFixed(1)}`).join(' ')}"/>
        <circle class="send" cx="${x(H.length - 1)}" cy="${y(H[H.length - 1].s[p.id])}" r="4" style="fill:${p.color}"/>`).join('')}
      ${ends.map(e => `<path class="elead" style="stroke:${e.p.color}" d="M${W - R + 5},${e.y0} L${W - R + 10},${e.y} L${W - R + 18},${e.y}"/><text class="elbl" x="${W - R + 21}" y="${e.y + 4}">${esc(e.p.short)} ${H[H.length - 1].s[e.p.id]}</text>`).join('')}
      <line class="xhair" x1="0" x2="0" y1="${T}" y2="${HT - B}" visibility="hidden"/>
      <rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${HT - T - B}"/>
    </svg>`;
    const legend = g.players.map(p => `<span><i style="background:${p.color}"></i>${esc(p.short)}${p === me ? '（你）' : ''}</span>`).join('');
    const table = `<details class="recap-table"><summary>数据表</summary><div class="table-wrap"><table class="win"><tr><th>回合</th>${g.players.map(p => `<th>${esc(p.short)}</th>`).join('')}</tr>
      ${H.map(h => `<tr><td>${h.r === 0 ? '开局' : h.r}</td>${h.s.map(v => `<td class="num">${v}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
    return `<p class="muted small">每个政党每回合结束时的席位（含民心旗），横轴是回合。组阁看的是整个联盟的合计席位，见「结果」。鼠标移到图上（或用方向键）查看每回合数字。</p>
      <div class="chart-legend">${legend}</div><div class="chart-wrap" tabindex="0">${svg}<div class="chart-tip" hidden></div></div>${table}`;
  },
  bindSeatChart(root, g) {
    const wrap = root.querySelector('.chart-wrap'); if (!wrap) return;
    const H = g.history, svg = wrap.querySelector('svg'), hair = svg.querySelector('.xhair'), tip = wrap.querySelector('.chart-tip');
    const W = 640, L = 34, R = 84, T = 14;
    let idx = H.length - 1;
    const show = i => {
      idx = Math.max(0, Math.min(H.length - 1, i));
      const px = L + (W - L - R) * idx / (H.length - 1);
      hair.setAttribute('x1', px); hair.setAttribute('x2', px); hair.setAttribute('visibility', 'visible');
      const h = H[idx];
      tip.textContent = '';
      const head = document.createElement('div'); head.className = 'ct-head'; head.textContent = h.r === 0 ? '开局' : `第 ${h.r} 回合`; tip.appendChild(head);
      [...g.players].sort((a, b) => h.s[b.id] - h.s[a.id]).forEach(p => {
        const row = document.createElement('div'); row.className = 'ct-row';
        const key = document.createElement('i'); key.style.background = p.color;
        const v = document.createElement('b'); v.textContent = h.s[p.id];
        const n = document.createElement('span'); n.textContent = p.short;
        row.append(key, v, n); tip.appendChild(row);
      });
      const rect = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const left = rect.left - wr.left + px / W * rect.width;
      tip.hidden = false;
      tip.style.left = Math.min(Math.max(0, left + 12), wr.width - tip.offsetWidth) + 'px';
      tip.style.top = (T / 280 * rect.height) + 'px';
    };
    const hide = () => { tip.hidden = true; hair.setAttribute('visibility', 'hidden'); };
    svg.querySelector('.hit').addEventListener('pointermove', e => {
      const rect = svg.getBoundingClientRect(), vx = (e.clientX - rect.left) / rect.width * W;
      show(Math.round((vx - L) / (W - L - R) * (H.length - 1)));
    });
    svg.querySelector('.hit').addEventListener('pointerleave', hide);
    wrap.addEventListener('focus', () => show(idx));
    wrap.addEventListener('blur', hide);
    wrap.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(idx + (e.key === 'ArrowRight' ? 1 : -1)); }
    });
  },
  gameOver(g, res) {
    this.rollResolve = null; this.lastRes = res;
    this.render(g);
    this.sfx(res.type === 'win' ? 'gov' : 'jail');
    const ss = this.scenarioStars(g, res);
    if (ss) SaveStore.getDoc('stars').then(d => { d = d || {}; if ((d[ss.sc.id] || 0) < ss.n) { d[ss.sc.id] = ss.n; return SaveStore.setDoc('stars', d); } }).catch(() => {});
    if (res.type === 'win') Board2D.confetti(res.results.filter(r => r.ok).map(r => r.p.color).concat(['#e3a008', '#c8102e', '#ffffff']));
    this.showRecap(g, res);
  },
  showRecap(g, res, tab = 'result') {
    const head = this.recapHeadline(g, res);
    const table = `<div class="table-wrap"><table class="win"><tr><th>政党</th><th>席位</th><th>密令</th></tr>${g.players.map(p => {
      const r = res.results && res.results.find(x => x.p === p);
      const rules = p.hidden.map(h => {
        const chk = r && r.rules.find(x => x.text === h.text);
        return `${chk ? (chk.ok ? '✅' : '❌') : (h.kind === 'win' ? '▫️' : '⚙️')} ${esc(h.text)}`;
      }).join('<br>');
      return `<tr><td style="color:${p.color}"><b>${esc(p.name)}</b>${p.isAI ? '' : ' 🙋'}</td><td>${g.seatsOf(p).length}${p.flags ? ` +🚩${p.flags}` : ''}</td><td>${rules}</td></tr>`;
    }).join('')}</table></div>`;
    const aws = this.recapAwards(g);
    const awardsHtml = aws.length ? `<div class="award-list">${aws.map(aw => `<div class="award-row"><span class="award-ico">${aw.icon}</span>
        <div><b>${esc(aw.name)}</b><br>${aw.winners.map(p => `<b style="color:${p.color}">${esc(p.name)}</b>${p.isAI ? '' : ' 🙋'}`).join('、')}</div>
        <span class="recap-val">${esc(aw.fmt(aw.value))}</span></div>`).join('')}</div>`
      : '<p class="muted">这局太短，还没有人拿到奖项。</p>';
    const TABS = [['result', '结果'], ['awards', '趣味奖项'], ['chart', '席位走势']];
    const dl = this.dialog(`<h3>大选结束 · 第${g.lap}轮第${g.round}回合</h3>
      <div class="recap-tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
      <section data-pane="result">${head.html}${(() => { const ss = this.scenarioStars(g, res); return ss ? `<div class="scen-result"><b>🎬 ${esc(ss.sc.name)}</b> <span class="scen-n">${'★'.repeat(ss.n)}${'☆'.repeat(3 - ss.n)}</span><ul class="scen-stars">${ss.sc.stars.map((x, k) => `<li class="${ss.got[k] ? 'ok' : 'no'}">${ss.got[k] ? '✅' : '▫️'} ${esc(x.text)}</li>`).join('')}</ul></div>` : ''; })()}${table}</section>
      <section data-pane="awards">${awardsHtml}</section>
      <section data-pane="chart">${this.seatChart(g)}</section>
      <div class="btns"><span class="copy-note muted small"></span><button id="go-copy">📋 复制战报</button><button id="go-close">查看棋盘</button><button class="primary" id="go-again">再来一局</button></div>`, true);
    const pick = k => {
      dl.d.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k));
      dl.d.querySelectorAll('[data-pane]').forEach(s => { s.hidden = s.dataset.pane !== k; });
    };
    dl.d.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => pick(b.dataset.tab); });
    pick(tab);
    this.bindSeatChart(dl.d, g);
    dl.d.querySelector('#go-copy').onclick = () => {
      const text = this.recapText(g, res), note = dl.d.querySelector('.copy-note');
      const fallback = () => {
        note.textContent = '无法直接复制，请手动选取下面的文字：';
        if (!dl.d.querySelector('.copy-box')) { const ta = document.createElement('textarea'); ta.className = 'copy-box'; ta.readOnly = true; ta.value = text; dl.d.querySelector('.btns').before(ta); }
        const ta = dl.d.querySelector('.copy-box'); ta.focus(); ta.select();
      };
      try { navigator.clipboard.writeText(text).then(() => { note.textContent = '已复制，可以贴到聊天里了。'; }, fallback); } catch (e) { fallback(); }
    };
    dl.d.querySelector('#go-close').onclick = () => dl.close();
    dl.d.querySelector('#go-again').onclick = () => Setup.reset();
  },

  // ---------- 规则说明 ----------
  showRules() {
    this.alert('游戏规则', `<div class="rules">
      <h4>目标</h4><ul><li>玩家以政党身份参选。每回合结束时，若某联盟（或独立政党）的选区总数过半（${Math.floor(TOTAL_SEATS / 2) + 1}/${TOTAL_SEATS}），即尝试组阁。</li>
      <li>组阁时，联盟中满足自己全部「胜利条件」密令的政党获胜；若无人满足，组阁失败，游戏继续。</li>
      <li>密令：每党开局抽 2 条胜利条件和 1 条被动特性。其中「位子不够分」每个政党都可能抽到：执政联盟不能超过 ${this.game ? this.game.govLimit() : govLimit(6)} 个政党（上限随本局政党数而定）。</li>
      <li>可选：过半需维持X回合；前三轮需三分之二多数；X轮后仍无政府则国家灭亡、全体失败。</li></ul>
      <h4>回合</h4><ul><li>掷骰前可使用行动卡与道具；然后掷3颗骰子前进，也可以用本党「专属骰」代替其中一颗。经过起点获得随机选票与一张行动卡。</li>
      <li>政党专属技能：每个政党有一个一局只能用一次的技能，自己回合掷骰前使用（公正党坐牢时也能用来出狱）。</li>
      <li>开局抽签决定出手顺序。电脑难度分三档：简单（小游戏较弱、较少出攻击卡）、普通、狡猾（小游戏较强，攻击卡、举报和决斗集中打领先阵营，不帮别人凑够过半）。</li>
      <li>民心旗：正好停在旗上，直接获得买旗机会（${FLAG_PRICE} 千票）；只是经过旗子，则全体政党进行抢旗小游戏，经过者成绩加成 ${FLAG_RACE_BONUS * 100}%、平手算赢，冠军获得买旗机会。第一面旗不会插在 1–12 号格；每面在组阁时算 +1 席，每党最多 ${FLAG_MAX} 面。被买走后，下一轮开始时在新地点出现。</li>
      <li>竞选总部（14、34号格）：停下时可买一件道具：${SHOP_ITEMS.map(i => i.name).join('、')}。</li>
      <li>每回合结束有「民调擂台」小游戏（全员混战 / 联盟对抗 / 1对全体），按成绩发选票。</li>
      <li>政治交易时间：每轮随机一个回合结束时转动三轴老虎机（政党 → 交易方式 → 政党），交换选区、交换全部选票、送出 10% 选票或互换位置，立即生效。</li>
      <li>反贪会特工：每回合结束时掷 1 颗骰子前进（冲刺阶段两次），停在谁的选区就调查谁。被调查方二选一：按选区等级交 ${AGENT_FINE.slice(1).join('/')} 千票，或赌一把（50% 没事，50% 入狱 ${AGENT_JAIL} 回合）。可用「操控媒体」甩开特工；行动卡「举报」能把特工直接引到敌对政党的选区。</li>
      <li>州政权：一个政党拿下某州过半的选区（2 席州要 2 席，3 席州要 2 席，4 席州要 3 席；玻璃市、吉隆坡只有一席，不设州政府），该州自家选区收票 +${STATE_GOV_RENT * 100}%，每轮开始领 ${STATE_GOV_GRANT} 千万能票州拨款。不再过半就垮台。</li>
      <li>补选竞标：选区变回无主时（决斗重选、补选卡、付不起过路费、跳槽代价等），各党同时秘密出价，最高的拿下（1 级）并照价付票，底价是门槛的 ${BYE_MIN * 100}%，任何类型的选票都能出。刚失去它的政党和坐牢的政党不能参加；同价时选区较少的优先。</li>
      <li>竞选宣言：每轮开始每党从 3 张宣言里选 1 张当本轮目标（所有人都看得到），轮末结算：达成得奖励，没达成扣 ${PLEDGE_FAIL} 千票。</li>
      <li>每轮颁奖：每轮结束时，走得最远（最会跑场）、交过路费最多（派钱王）、收过路费最多（收租王）的政党各得 ${AWARD_PRIZE} 千万能票。</li>
      <li>最后冲刺：任一阵营离过半只差3席，或到达灭亡前最后一轮时开始。收租翻倍，命运格改为冲刺事件，选票最少的政党每回合得15千同情票，小游戏奖励翻倍。</li>
      <li>选区：无主时可用选票竞选（不足的族群票可用万能票补）；自己的选区可花票升级（最高3级）；他人的选区需缴付选票（友党打折）。</li>
      <li>机会：抽行动卡（「国际事务」卡抽到即触发）。命运：触发特殊事件。国际事务（第25格）：触发随机国际事务，影响所有政党。竞选集会、政府拨款、选民不满：转动转盘决定奖惩。选委会罚款：失票。</li><li>三颗骰子点数相同可以再掷一次（每回合最多加掷两次）。</li>
      <li>监狱：入狱者暂停行动，可用元首特赦或支付25千票保释。皇宫：觐见得票，若敌对玩家在场则受罚。</li></ul>
      <h4>政党磋商</h4><ul><li>每${this.game ? this.game.settings.negotiateEvery : 5}回合（1轮）进行一次，每党有若干动作次数：加入/退出联盟、邀请结盟、提名首相副首相、交易选票/行动卡/选区、强制买断行动卡。</li>
      <li>公开规则限制结盟，可被「道歉」「毫无原则」卡解除。</li>
      <li>电脑（普通、狡猾难度）不白帮别人凑席位：联盟快过半而自己的密令达不成时，会先提名自己要首相或副首相，要不到就改投；如果少了它联盟就不过半，它会退出。联盟过了门槛要组阁的那一刻，这种握有关键席位的电脑还有一半机会临门一脚翻脸。</li>
      <li>跳槽代价：主动退出两党以上的联盟（退出、改投别的联盟、被挖角、青蛙跳），会失去自己等级最低的一个选区；手上没有选区就不罚。被事件逼着退出的不算。</li>
      <li>行动卡若不适用于持有人的政党，适用的政党可在磋商时按标价强制买断。</li></ul>
      <h4>选票</h4><ul><li>马来票、华人票、印度票、东马土著票、万能票（可当任何一种使用），单位为千票。</li></ul>
      <p class="muted">本游戏为政治讽刺桌游，事件取材自公开新闻报道，效果数值为游戏设计，不代表对任何人物或政党的评价。</p>
      <p><button class="small" data-tipreset>重新显示新手提示</button> <span class="muted small" data-tipdone></span></p></div>`);
    const tr = document.querySelector('.overlay:last-of-type [data-tipreset]');
    if (tr) tr.onclick = () => {
      try { localStorage.removeItem('pm-tips'); } catch (e) { /* 忽略 */ }
      this.tipMem = []; if (this.game) this.game.settings.tips = true;
      document.querySelector('.overlay:last-of-type [data-tipdone]').textContent = '好了，每种玩法第一次出现时会再提示一次。';
    };
  },
};

// ============ 开局设置 ============
const Setup = {
  rows: [],
  defaults: ['PKR', 'UMNO', 'PAS', 'DAP', 'BERSATU', 'GPS', 'MCA', 'GRS', 'AMANAH', 'MIC', 'GERAKAN', 'PEJUANG'],
  init() {
    const pc = $('#player-count');
    for (let n = 2; n <= 12; n++) pc.innerHTML += `<option ${n === 6 ? 'selected' : ''}>${n}</option>`;
    this.rows = this.defaults.map((party, i) => ({ party, name: '', isAI: i !== 0 }));
    pc.onchange = () => this.draw();
    this.draw();
    $('#btn-start').onclick = () => this.start();
    $('#party-dex').innerHTML = PARTY_IDS.map(id => UI.partyCard(id)).join('');
    $('#btn-rules').onclick = () => UI.showRules();
    $('#btn-music').onclick = () => Music.toggle(); Music.button();
    // 主页曲：浏览器要求先有一次点击或按键才能出声
    const kick = () => { Music.start(); document.removeEventListener('pointerdown', kick); document.removeEventListener('keydown', kick); };
    document.addEventListener('pointerdown', kick); document.addEventListener('keydown', kick);
    document.querySelectorAll('[data-zoom]').forEach(b => { b.onclick = () => UI.setZoom(+b.dataset.zoom); });
    UI.setZoom(null);
    $('#btn-sfx').onclick = () => Sfx.toggle(); Sfx.button();
    document.querySelectorAll('[data-preset]').forEach(b => { b.onclick = () => this.preset(b.dataset.preset); });
    $('#btn-restart').onclick = async () => { if (await UI.confirm('重新开始', '确定放弃当前对局？（自动存档仍保留，可在开局画面继续）', '确定', '取消')) this.reset(); };
    $('#btn-save').onclick = () => UI.saveDialog();
    Theme.init();
    this.drawSaves(); this.drawScenarios();
  },
  draw() {
    const n = +$('#player-count').value;
    const box = $('#player-rows'); box.innerHTML = '';
    this.rows.slice(0, n).forEach((r, i) => {
      const d = document.createElement('div'); d.className = 'player-row'; d.style.borderLeftColor = PARTIES[r.party].color;
      d.innerHTML = `<b>${i + 1}</b>
        <span class="psel"><select>${PARTY_IDS.map(id => `<option value="${id}" ${id === r.party ? 'selected' : ''}>${PARTIES[id].name}（${PARTIES[id].coal ? INIT_COALITIONS.find(c => c.id === PARTIES[id].coal).name : '独立'}）· ${partyLevel(id)[0]}</option>`).join('')}</select><button type="button" class="small" data-info title="看这个政党的骰子、技能、密令和难度" aria-label="政党介绍">ℹ️</button></span>
        <input placeholder="${PARTIES[r.party].name}" value="${esc(r.name)}">
        <span class="seg"><button class="${r.isAI ? '' : 'on'}" data-h>🙋 玩家</button><button class="${r.isAI ? 'on' : ''}" data-a>🤖 电脑</button></span>`;
      d.querySelector('select').onchange = e => {
        const np = e.target.value; const j = this.rows.findIndex(x => x.party === np);
        if (j >= 0) this.rows[j].party = r.party; // 交换，保证不重复
        r.party = np; this.draw();
      };
      d.querySelector('input').oninput = e => { r.name = e.target.value; };
      d.querySelector('[data-info]').onclick = () => UI.showParty(r.party);
      d.querySelector('[data-h]').onclick = () => { r.isAI = false; this.draw(); };
      d.querySelector('[data-a]').onclick = () => { r.isAI = true; this.draw(); };
      box.appendChild(d);
    });
  },
  reset() {
    if (UI.game) UI.game.over = true;
    UI.game = null; UI.rollResolve = null; UI.contResolve = null; UI.busy = false; UI.diceStop = null; UI.panelPid = null; UI.lastRes = null;
    Music.setSprint(false); Music.setTrack('home');
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    $('#game').classList.add('hidden'); $('#setup').classList.remove('hidden');
    ['#btn-restart', '#btn-save'].forEach(s => $(s).classList.add('hidden')); $('#save-status').textContent = '';
    window.scrollTo(0, 0);
    this.drawSaves(); this.drawScenarios();
  },
  async drawSaves() {
    const box = $('#save-list');
    const rows = await Promise.all(SAVE_SLOTS.map(async s => ({ s, d: await SaveStore.read(s.id) })));
    const have = rows.filter(r => r.d);
    box.innerHTML = (have.length ? have.map(({ s, d }) => `<div class="save-row"><div><b>${s.name}</b><br><span class="muted">${esc(d.summary)} · ${new Date(d.savedAt).toLocaleString()}</span></div>
        <div class="save-btns"><button class="primary" data-load="${s.id}">读取</button><button data-del="${s.id}">删除</button></div></div>`).join('')
      : '<p class="muted">还没有存档。开始游戏后每回合会自动存档，也可以随时点上方「💾 存档」保存到存档一至三。</p>')
      + `<p class="muted small">存档位置：${esc(SaveStore.where())}</p>`;
    box.querySelectorAll('[data-load]').forEach(b => { b.onclick = () => this.load(b.dataset.load); });
    box.querySelectorAll('[data-del]').forEach(b => { b.onclick = async () => { if (await UI.confirm('删除存档', '确定删除这个存档？', '删除', '取消')) { await SaveStore.remove(b.dataset.del); this.drawSaves(); } }; });
  },
  async load(slot) {
    const d = await SaveStore.read(slot);
    if (!d) { UI.alert('读取失败', '找不到这个存档。'); return; }
    let g;
    try { g = Game.fromSnapshot(JSON.parse(d.json), UI); }
    catch (e) { UI.alert('读取失败', '存档内容无法解析：' + esc(e.message || e)); return; }
    this.launch(g);
  },
  launch(g) {
    UI.game = g;
    $('#setup').classList.add('hidden'); $('#game').classList.remove('hidden');
    ['#btn-restart', '#btn-save'].forEach(s => $(s).classList.remove('hidden'));
    UI.buildBoard(g); UI.renderNow(g);
    Music.start();   // 点「开始大选」或「读取」时开始播放（浏览器要求先有点击）
    g.start().catch(e => { console.error(e); UI.alert('出错了', esc(e.stack || e)); });
  },
  // 预设：新手简易只留核心规则；完整派对恢复默认
  preset(kind) {
    const easy = kind === 'easy';
    ['flags', 'duel', 'tradeTime', 'agent', 'tradeRisk', 'skills', 'stateGov', 'byElection', 'pledges'].forEach(k => { $('#s-' + k).checked = !easy; });
    ['sprint', 'awards', 'taunts', 'manualDice', 'tips', 'jailFee'].forEach(k => { $('#s-' + k).checked = true; });
    $('#s-stageRule').checked = false;
    $('#s-minigame').value = easy ? '2' : '1';
    $('#s-aiLevel').value = easy ? 'easy' : 'normal';
    $('#preset-note').textContent = easy ? '已套用「新手简易」：电脑难度简单；关闭民心旗、决斗、政治交易时间、反贪会特工、政党技能、州政权、补选竞标、竞选宣言和交易风险，小游戏每 2 回合一次。' : '已套用「完整派对」：所有玩法都开启，电脑难度普通。';
    document.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b.dataset.preset === kind));
  },
  readSettings() {
    const s = {};
    ['hiddenCount', 'negotiateEvery', 'negotiateActions', 'winHold', 'doomRounds', 'aiSpeed'].forEach(k => { s[k] = Math.max(0, parseInt($('#s-' + k).value, 10) || 0); });
    s.negotiateEvery = Math.max(1, s.negotiateEvery); s.winHold = Math.max(1, s.winHold); s.hiddenCount = Math.max(1, s.hiddenCount);
    s.allyRent = parseFloat($('#s-allyRent').value);
    ['stageRule', 'duel', 'tradeRisk', 'jailFee'].forEach(k => { s[k] = $('#s-' + k).checked; });
    s.aiMode = $('#s-aiMode').value;
    s.aiLevel = $('#s-aiLevel').value;
    try { s.fast = localStorage.getItem('pm-fast') === 'on'; } catch (e) { s.fast = false; }
    s.minigame = +$('#s-minigame').value;
    ['flags', 'sprint', 'tradeTime', 'awards', 'taunts', 'manualDice', 'agent', 'tips', 'skills', 'stateGov', 'byElection', 'pledges'].forEach(k => { s[k] = $('#s-' + k).checked; });
    return s;
  },
  // 剧本挑战：固定政党与开局，按表现评 1–3 星
  async drawScenarios() {
    const box = $('#scenario-list'); if (!box) return;
    const best = (await SaveStore.getDoc('stars').catch(() => null)) || {};
    box.innerHTML = SCENARIOS.map(sc => `<div class="scen-card" style="--pc:${PARTIES[sc.party].color}"><div class="scen-h"><span class="scen-ico">${sc.icon}</span><div><b>${esc(sc.name)}</b><div class="muted small">你扮演 ${esc(PARTIES[sc.party].name)} · 电脑${{ easy: '简单', normal: '普通', hard: '狡猾' }[(sc.settings || {}).aiLevel || 'normal']}</div></div>
        <span class="scen-n" title="最佳成绩">${'★'.repeat(best[sc.id] || 0)}${'☆'.repeat(3 - (best[sc.id] || 0))}</span></div>
      <p>${esc(sc.desc)}</p><ul class="scen-stars">${sc.stars.map((x, k) => `<li><b>${'★'.repeat(k + 1)}</b> ${esc(x.text)}</li>`).join('')}</ul>
      <button type="button" class="primary" data-scen="${sc.id}">开始挑战</button></div>`).join('');
    box.querySelectorAll('[data-scen]').forEach(b => { b.onclick = () => this.startScenario(b.dataset.scen); });
  },
  startScenario(id) {
    const sc = SCENARIO_BY_ID[id], form = this.readSettings();
    const players = [{ party: sc.party, name: PARTIES[sc.party].name, isAI: false }].concat(sc.ai.map(party => ({ party, name: PARTIES[party].name, isAI: true })));
    const settings = { ...DEFAULT_SETTINGS, aiMode: form.aiMode, aiSpeed: form.aiSpeed, fast: form.fast, tips: form.tips, taunts: form.taunts, manualDice: form.manualDice, ...(sc.settings || {}) };
    const g = new Game({ players, settings, scenario: id }, UI);
    if (sc.setup) sc.setup(g, g.players.find(p => !p.isAI));
    g.stGov = g.calcStates();
    this.launch(g);
  },
  start() {
    const n = +$('#player-count').value;
    const players = this.rows.slice(0, n).map(r => ({ party: r.party, name: r.name.trim() || PARTIES[r.party].name, isAI: r.isAI }));
    this.launch(new Game({ players, settings: this.readSettings() }, UI));
  },
};

window.addEventListener('DOMContentLoaded', () => Setup.init());
// 空格或回车：继续 / 掷骰子（没有对话框时）
window.addEventListener('keydown', e => {
  if (UI.diceStop && !e.repeat && ['Space', 'Enter'].includes(e.code) && !document.querySelector('.overlay')) { e.preventDefault(); UI.diceStop(); return; }
  if (!UI.game || document.querySelector('.overlay') || !['Space', 'Enter'].includes(e.code) || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
  e.preventDefault();
  if (UI.contResolve) UI.doContinue(); else UI.doRoll();
});
