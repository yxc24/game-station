// Bull Run balance simulator: plays N runs with a heuristic bot and prints clear rate per quarter.
// Run from repo root:  node games/bull-run/tools/balance-sim.js games/bull-run/index.html 1000   (TR=1 adds per-trader stats, NOPACKS=1 stops the bot buying packs and reports)
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const RUNS = +process.argv[3] || 400;
const overrides = process.argv[4] ? fs.readFileSync(process.argv[4], 'utf8') : '';
const js = html.slice(html.indexOf('const $ = s =>'), html.indexOf('/* ---------- Actions'));
const sim = String.raw`
${overrides}
function interestCap() { return hasTrader("dividend") ? 10 : 5; }
function subsets(hand) {
  const out = [], n = hand.length;
  for (let m = 1; m < (1 << n); m++) {
    let k = 0; for (let b = m; b; b &= b - 1) k++;
    if (k > 5) continue;
    out.push(hand.filter((_, i) => m & (1 << i)));
  }
  return out;
}
function scoreHand(cards, real) {
  const ev = evaluate(cards), ctx = { type: ev.type, count: cards.length };
  let { chips, mult } = handBase(ev.type);
  for (const c of ev.scoring) {
    if (c.sector === S.halted) continue;
    const v = cardChips(c); chips += v;
    if (isEarnings(c)) { const e = earningsEffect(c, v, real); chips += e.chips; mult += e.mult; if (real) S.money += e.money; }
    const rt = ratingEffect(c);
    if (rt) { if (rt.chips) chips += rt.chips; if (rt.mult) mult += rt.mult; if (rt.xmult) mult = Math.round(mult * rt.xmult * 10) / 10; if (real) memeDelists(c); }
    for (const t of S.traders) { const d = TRADER_MAP[t.id]; if (!d.card) continue;
      const r = d.card(c, ctx, t); if (!r) continue;
      if (r.chips) chips += r.chips; if (r.mult) mult += r.mult; if (r.money && real) S.money += r.money; }
  }
  for (const t of S.traders) { const d = TRADER_MAP[t.id]; if (!d.hand) continue;
    const r = d.hand(ctx, t); if (r) { if (r.chips) chips += r.chips; if (r.mult) mult += r.mult; } }
  let zero = false;
  for (const t of S.traders) { const d = TRADER_MAP[t.id]; if (!d.final) continue;
    if (t.id === 'gambler' && !real) { mult *= 2.25; continue; }
    const r = d.final(ctx, t); if (!r) continue;
    if (r.zero) zero = true; else mult = Math.round(mult * r.xmult * 10) / 10; }
  if (bossActive('hike')) mult = Math.max(1, Math.floor(mult * HIKE_FACTOR));
  return { score: zero ? 0 : Math.floor(chips * mult), ev };
}
const typeCount = {};
function drawKeep(best) {
  const strong = ['three','straight','flush','full','four','sflush'].includes(best.ev.type);
  if (strong) return best.ev.scoring.map(c => c.id);
  const bySec = [0,1,2,3].map(si => S.hand.filter(c => c.sector === si && si !== S.halted));
  const fl = bySec.sort((a, b) => b.length - a.length)[0];
  if (fl.length >= 4 || (fl.length === 3 && S.discardsLeft >= 2)) return fl.map(c => c.id);
  // straight draw: 4 distinct ranks inside a 5-wide window
  const ranks = [...new Set(S.hand.map(c => c.rank))];
  for (let lo = 10; lo >= 1; lo--) {
    const win = ranks.filter(r => (r >= lo && r <= lo + 4) || (lo === 1 && r === 14));
    if (win.length >= 4) { const used = new Set(); return S.hand.filter(c => win.includes(c.rank) && !used.has(c.rank) && used.add(c.rank)).map(c => c.id); }
  }
  return best.ev.scoring.map(c => c.id);
}
function playBlind() {
  resetBlind();
  while (S.handsLeft > 0 && S.score < S.target) {
    let best = null;
    for (const sub of subsets(S.hand)) { const r = scoreHand(sub, false); if (!best || r.score > best.score) best = { ...r, cards: sub }; }
    const need = S.target - S.score;
    if (best.score < need && S.discardsLeft > 0 && best.score * S.handsLeft < need * 1.15) {
      const keep = new Set(drawKeep(best));
      const toss = S.hand.filter(c => !keep.has(c.id)).sort((a, b) => cardChips(a) - cardChips(b)).slice(0, 5);
      if (toss.length) {
        const ids = new Set(toss.map(c => c.id));
        S.hand = S.hand.filter(c => !ids.has(c.id)); S.discardsLeft--;
        S.traders.forEach(t => { const d = TRADER_MAP[t.id]; if (d.onDiscard) d.onDiscard(t); });
        marketTick(true); drawUp(); continue;
      }
    }
    // play only the scoring cards plus kickers to cycle (kickers = lowest cards) unless scalper
    const ids = new Set(best.cards.map(c => c.id));
    S.hand = S.hand.filter(c => !ids.has(c.id));
    const r = scoreHand(best.cards, true);
    typeCount[r.ev.type] = (typeCount[r.ev.type] || 0) + 1;
    S.score += r.score; S.handsLeft--; S.firstHand = false;
    marketTick(true); if (bossActive('short')) crashTopSector();
    if (S.score < S.target) drawUp();
  }
  return S.score >= S.target;
}
const PRIO = PRIO_OVERRIDE || ['gambler','trend','hedge','compound','retail','insider','quant','techfan','shopper','value','oil','dipbuyer','scalper','banker','earnhunter','shortking','dividend'];
// The bot rates its highest cards and takes insider files by a fixed order; it never borrows.
const packs = {};
const REPORT_RANK = ['rate_growth', 'rate_meme', 'rate_blue', 'split', 'upgrade', 'rate_yield'];
const INSIDER_RANK = ['shortstorm', 'lbo', 'restructure', 'takeover', 'private', 'qe'];
function useReportSim(r) {
  const plain = S.hand.slice().sort((a, b) => (r.id === 'split' ? !!b.rating - !!a.rating : !!a.rating - !!b.rating) || b.rank - a.rank);
  r.use(plain.slice(0, r.max));
}
function usePack(kind, fav) {
  if (kind === 'etf') { const o = packOptions(kind).sort((a, b) => (fav.indexOf(a) + 99) % 99 - (fav.indexOf(b) + 99) % 99); S.levels[o[0]]++; return; }
  dealPackHand();
  if (kind === 'report') { const o = packOptions(kind).filter(r => REPORT_RANK.includes(r.id)).sort((a, b) => REPORT_RANK.indexOf(a.id) - REPORT_RANK.indexOf(b.id)); if (o[0]) useReportSim(o[0]); return; }
  const o = packOptions(kind).sort((a, b) => INSIDER_RANK.indexOf(a.id) - INSIDER_RANK.indexOf(b.id))[0];
  if (o.id === 'takeover' && S.money > 8) return;
  o.use(o.max ? S.hand.slice().sort((a, b) => !!b.rating - !!a.rating || b.rank - a.rank).slice(0, 1) : []);
}
function shop() {
  for (let roll = 0; roll < 2; roll++) {
    const items = rollShop();
    items.filter(i => i.kind === 'trader').sort((a, b) => PRIO.indexOf(a.id) - PRIO.indexOf(b.id)).forEach(it => {
      if (S.traders.length < S.slots && S.money >= it.cost) { S.traders.push({ id: it.id }); S.money -= it.cost; }
    });
    const fav = Object.entries(S.played || {}).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    items.filter(i => i.kind === 'etf').forEach(it => {
      if (S.money >= it.cost && fav.slice(0, 3).includes(it.id)) { S.levels[it.id]++; S.money -= it.cost; }
    });
    if (!process_nopacks) items.filter(i => i.kind === 'pack' && S.money >= i.cost).forEach(it => { S.money -= it.cost; packs[it.id] = (packs[it.id] || 0) + 1; usePack(it.id, fav); });
    if (!process_nopacks) items.filter(i => i.kind === 'report' && REPORT_RANK.indexOf(i.id) >= 0 && S.money >= i.cost + 5).forEach(it => { S.money -= it.cost; dealPackHand(); useReportSim(REPORT_MAP[it.id]); });
    if (S.traders.length < S.slots && S.money >= REROLL + 4) S.money -= REROLL; else break;
  }
}
function run() {
  S = { ...freshState(), played: {} };
  for (let i = 0; i < 24; i++) marketTick(true);
  while (S.ante <= 8) {
    const before = { ...typeCount };
    const ok = playBlind();
    for (const k in typeCount) S.played[k] = (S.played[k] || 0) + typeCount[k] - (before[k] || 0);
    if (!ok) return { ante: S.ante, blind: S.blind, boss: S.blind === 2 ? S.boss.id : null, tr: S.traders.map(t => t.id) };
    S.money += BLIND_REWARD[S.blind] + S.handsLeft + Math.min(interestCap(), Math.floor(Math.max(0, S.money - S.debt) / 5)) + (hasTrader('dividend') ? 2 : 0) + heldIncome() - Math.ceil(S.debt * MARGIN_RATE);
    if (S.money < 0) return { ante: S.ante, blind: S.blind, boss: 'margin', tr: S.traders.map(t => t.id) };
    while (S.debt >= MARGIN_STEP && S.money >= MARGIN_STEP + 4) { S.debt -= MARGIN_STEP; S.money -= MARGIN_STEP; }
    shop();
    S.blind++;
    if (S.blind > 2) { S.blind = 0; S.ante++; S.boss = pick(BOSSES); const r = Math.random(); S.regime = r < 0.38 ? 'bull' : r < 0.72 ? 'range' : 'bear'; }
  }
  return { ante: 9, tr: S.traders.map(t => t.id) };
}
const res = [];
for (let i = 0; i < RUNS; i++) res.push(run());
const reach = [];
for (let a = 1; a <= 9; a++) reach.push(res.filter(r => r.ante >= a).length / RUNS);
console.log('clear ante:', reach.slice(1).map((p, i) => 'A' + (i + 1) + ' ' + (p * 100).toFixed(0) + '%').join('  '));
const byBlind = {}; res.filter(r => r.ante <= 8).forEach(r => { const k = r.blind === 2 ? 'boss:' + r.boss : ['small','big'][r.blind]; byBlind[k] = (byBlind[k] || 0) + 1; });
console.log('packs opened per run:', Object.entries(packs).map(([k, v]) => k + ' ' + (v / RUNS).toFixed(1)).join(', '));
console.log('deaths by blind:', JSON.stringify(byBlind));
if (SHOW_TRADERS) { const rows = TRADERS.map(T => { const w = res.filter(r => r.tr.includes(T.id)); return [T.id, w.length, w.reduce((a, r) => a + r.ante, 0) / (w.length || 1)]; }).sort((a, b) => b[2] - a[2]);
  console.log('trader → runs held, avg final ante:\n' + rows.map(r => '  ' + r[0].padEnd(10) + String(r[1]).padStart(5) + '  ' + r[2].toFixed(2)).join('\n')); }
const tot = Object.values(typeCount).reduce((a, b) => a + b, 0);
console.log('hand mix:', Object.entries(typeCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(1) + '%').join(', '));
`;
const ctx = { console, Math, Object, JSON, document: {}, renderMarket() {}, PRIO_OVERRIDE: null, REROLL: 5, process_nopacks: !!process.env.NOPACKS, RUNS, SHOW_TRADERS: !!process.env.TR };
vm.createContext(ctx);
vm.runInContext(js + sim, ctx);
