// ============ 基础数据：选票、政党、联盟、选区、棋盘、规则 ============
'use strict';

// 选票类型（单位：千票）
const VT = ['M', 'C', 'I', 'B', 'W'];
const VT_NAME = { M: '马来票', C: '华人票', I: '印度票', B: '东马土著票', W: '万能票' };
const VT_SHORT = { M: '马', C: '华', I: '印', B: '东', W: '万' };

// 政党族群基础（影响过起点时抽到的选票类型）
const PARTIES = {
  PKR:     { name: '公正党',     short: '公正', color: '#22b8cf', coal: 'PH', base: { M: 3, C: 2, I: 2, B: 1, W: 2 }, votes: { M: 70, C: 40, I: 30, B: 15, W: 50 } },
  DAP:     { name: '行动党',     short: '行动', color: '#e03131', coal: 'PH', base: { M: 1, C: 6, I: 2, B: 1, W: 1 }, votes: { M: 15, C: 120, I: 25, B: 20, W: 30 } },
  AMANAH:  { name: '诚信党',     short: '诚信', color: '#fd7e14', coal: 'PH', base: { M: 5, C: 1, I: 1, B: 0, W: 2 }, votes: { M: 90, C: 25, I: 15, B: 5, W: 45 } },
  UMNO:    { name: '巫统',       short: '巫统', color: '#a61e4d', coal: 'BN', base: { M: 6, C: 0, I: 0, B: 1, W: 2 }, votes: { M: 140, C: 10, I: 10, B: 15, W: 30 } },
  MCA:     { name: '马华',       short: '马华', color: '#1c7ed6', coal: 'BN', base: { M: 0, C: 6, I: 1, B: 1, W: 2 }, votes: { M: 10, C: 110, I: 10, B: 15, W: 35 } },
  MIC:     { name: '国大党',     short: '国大', color: '#5c940d', coal: 'BN', base: { M: 1, C: 1, I: 6, B: 0, W: 2 }, votes: { M: 20, C: 20, I: 100, B: 5, W: 45 } },
  BERSATU: { name: '土团',       short: '土团', color: '#f06595', coal: 'PN', base: { M: 5, C: 1, I: 1, B: 1, W: 2 }, votes: { M: 110, C: 15, I: 10, B: 20, W: 50 } },
  PAS:     { name: '伊党',       short: '伊党', color: '#087f5b', coal: 'PN', base: { M: 7, C: 0, I: 0, B: 0, W: 2 }, votes: { M: 150, C: 5, I: 5, B: 5, W: 30 } },
  GERAKAN: { name: '民政',       short: '民政', color: '#5f3dc4', coal: 'PN', base: { M: 1, C: 5, I: 2, B: 0, W: 2 }, votes: { M: 15, C: 100, I: 25, B: 5, W: 40 } },
  GPS:     { name: '砂拉越政党联盟GPS', short: 'GPS', color: '#f59f00', coal: null, base: { M: 1, C: 2, I: 0, B: 6, W: 1 }, votes: { M: 10, C: 40, I: 2, B: 130, W: 30 } },
  GRS:     { name: '沙巴人民联盟GRS', short: 'GRS', color: '#0b7285', coal: null, base: { M: 1, C: 2, I: 0, B: 6, W: 1 }, votes: { M: 20, C: 30, I: 2, B: 120, W: 35 } },
  PEJUANG: { name: '祖国斗士党', short: '斗士', color: '#495057', coal: null, base: { M: 6, C: 0, I: 1, B: 1, W: 2 }, votes: { M: 120, C: 10, I: 10, B: 10, W: 50 } },
};
const PARTY_IDS = Object.keys(PARTIES);

// 政党分组（供事件使用）
const GROUP = {
  PH: ['PKR', 'DAP', 'AMANAH'],
  BN: ['UMNO', 'MCA', 'MIC'],
  PN: ['BERSATU', 'PAS', 'GERAKAN'],
  EM: ['GPS', 'GRS'],
  MALAY: ['UMNO', 'PAS', 'BERSATU', 'AMANAH', 'PEJUANG'],
  CHINESE: ['DAP', 'MCA', 'GERAKAN'],
};

const INIT_COALITIONS = [
  { id: 'PH', name: '希盟', color: '#e03131' },
  { id: 'BN', name: '国阵', color: '#1c3faa' },
  { id: 'PN', name: '国盟', color: '#0c8599' },
];

// 州
const STATES = {
  玻璃市: '#ffe066', 吉打: '#ffd8a8', 槟城: '#b2f2bb', 霹雳: '#a5d8ff', 雪兰莪: '#ffc9c9',
  吉隆坡: '#e599f7', 森美兰: '#c5f6fa', 马六甲: '#fcc2d7', 柔佛: '#d0bfff', 砂拉越: '#ffec99',
  沙巴: '#96f2d7', 吉兰丹: '#ffa8a8', 登嘉楼: '#99e9f2', 彭亨: '#c0eb75',
};

// 选区：[名称, 州, 马来, 华人, 印度, 东马土著]  —— 门槛为游戏数值（千票），仅参考选区族群特征，并非真实选民数据
const SEATS = {
  1:  ['加央', '玻璃市', 25, 4, 1, 0],
  3:  ['亚罗士打', '吉打', 22, 10, 2, 0],
  4:  ['浮罗交怡', '吉打', 30, 2, 1, 0],
  6:  ['居林', '吉打', 20, 8, 6, 0],
  7:  ['峇东埔', '槟城', 28, 7, 2, 0],
  9:  ['峇眼', '槟城', 8, 28, 4, 0],
  10: ['江沙', '霹雳', 28, 8, 3, 0],
  11: ['怡保东', '霹雳', 5, 32, 5, 0],
  13: ['双溪', '霹雳', 18, 12, 14, 0],
  15: ['瓜拉雪兰莪', '雪兰莪', 30, 10, 6, 0],
  16: ['莎阿南', '雪兰莪', 38, 4, 6, 0],
  18: ['八打灵再也', '雪兰莪', 16, 26, 8, 0],
  19: ['巴生', '雪兰莪', 12, 24, 16, 0],
  20: ['仁保', '森美兰', 34, 8, 8, 0],
  22: ['芙蓉', '森美兰', 14, 26, 12, 0],
  23: ['马接', '马六甲', 40, 8, 4, 0],
  24: ['马六甲市', '马六甲', 14, 36, 4, 0],
  26: ['巴莪', '柔佛', 40, 14, 2, 0],
  28: ['新山', '柔佛', 26, 26, 6, 0],
  29: ['古来', '柔佛', 10, 40, 5, 0],
  31: ['加帛', '砂拉越', 2, 4, 0, 50],
  32: ['诗巫', '砂拉越', 2, 36, 0, 20],
  33: ['古晋', '砂拉越', 2, 40, 0, 18],
  35: ['仙本那', '沙巴', 10, 2, 0, 48],
  36: ['兵南邦', '沙巴', 0, 14, 0, 46],
  38: ['亚庇', '沙巴', 0, 40, 0, 22],
  40: ['话望生', '吉兰丹', 56, 4, 2, 0],
  41: ['哥打巴鲁', '吉兰丹', 56, 8, 0, 0],
  43: ['马江', '登嘉楼', 64, 2, 0, 0],
  44: ['瓜拉登嘉楼', '登嘉楼', 58, 8, 0, 0],
  46: ['北根', '彭亨', 64, 4, 2, 0],
  47: ['文冬', '彭亨', 28, 36, 6, 0],
  49: ['武吉免登', '吉隆坡', 14, 50, 10, 0],
};

// 棋盘（0-49，共50格）
const SPECIAL_CELLS = {
  0: { type: 'start', name: '起点' },
  12: { type: 'jail', name: '监狱' },
  25: { type: 'intl', name: '国际事务' },
  37: { type: 'palace', name: '皇宫' },
  2: { type: 'chance', name: '机会' }, 14: { type: 'shop', name: '竞选总部' }, 30: { type: 'chance', name: '机会' }, 42: { type: 'chance', name: '机会' },
  8: { type: 'fate', name: '命运' }, 21: { type: 'fate', name: '命运' }, 34: { type: 'shop', name: '竞选总部' }, 45: { type: 'fate', name: '命运' }, 48: { type: 'fate', name: '命运' },
  17: { type: 'reward', name: '竞选集会', spin: true }, 39: { type: 'reward', name: '政府拨款', spin: true },
  5: { type: 'penalty', name: '选委会罚款' }, 27: { type: 'penalty', name: '选民不满', spin: true },
};

function buildBoard() {
  const cells = [];
  for (let i = 0; i < 50; i++) {
    if (SEATS[i]) {
      const [name, state, M, C, I, B] = SEATS[i];
      cells.push({ i, type: 'seat', name, state, req: { M, C, I, B }, total: M + C + I + B, owner: null, level: 0, invested: {} });
    } else {
      cells.push({ i, ...SPECIAL_CELLS[i] });
    }
  }
  return cells;
}

// 选区等级对应的租金比例（相对于门槛总票数）
const RENT_RATE = [0, 0.2, 0.5, 0.9];
const UPGRADE_RATE = 0.5;
const TOTAL_SEATS = 33;

// ============ 公开规则（可被行动卡改变） ============
const INIT_BANS = [
  { a: 'DAP', b: 'GPS', lift: '道歉', text: '行动党不能与GPS结盟（除非使用「道歉」卡）' },
  { a: 'UMNO', b: 'PKR', lift: '毫无原则', text: '巫统不能与公正党合作（除非使用「毫无原则」卡）' },
  { a: 'PAS', b: 'DAP', lift: '毫无原则', text: '伊党不能与行动党结盟（除非使用「毫无原则」卡）' },
  // 2026-10 平衡调整：拿掉「土团—行动党」「斗士党—巫统」（对方密令池里仍有对应条件）；新增以下两条
  { a: 'AMANAH', b: 'PAS', lift: '毫无原则', text: '诚信党不能与伊党结盟（除非使用「毫无原则」卡）' },
  { a: 'GRS', b: 'BERSATU', lift: '毫无原则', text: 'GRS不能与土团结盟（除非使用「毫无原则」卡）' },
];

// ============ 隐藏规则（密令） ============
// kind: 'win' 胜利条件（组阁时检验）；'passive' 被动特性
// 密令。胜利条件带 hint(g, p, gov)：返回 { now: 目前情况, tip: 没达成时的建议 }，供「密令进度」显示
const HR_NAME = id => g => (g.players.find(q => q.party === id) ? PARTIES[id].name : null);
const HR_POS = (g, id) => (id != null ? g.player(id).name : '（无）');
const HR = {
  PM: () => ({ kind: 'win', text: '本党必须出任首相，才算胜利', check: (g, p, gov) => gov.pm === p.id,
    hint: (g, p, gov) => ({ now: `阵营目前的首相人选：${HR_POS(g, gov.pm)}${gov.coal && gov.coal.pm == null ? '（未议定，默认由选区最多的政党出任）' : ''}`,
      tip: gov.coal ? '下一轮磋商用「提名首相/副首相」推自己（需联盟过半同意），或拿下比盟友更多的选区。' : '独立时你就是首相，但要靠自己凑够过半很难，可以组新联盟并提名自己。' }) }),
  PM_OR_DPM: () => ({ kind: 'win', text: '本党必须出任首相或副首相，才算胜利', check: (g, p, gov) => gov.pm === p.id || gov.dpm === p.id,
    hint: (g, p, gov) => ({ now: `首相人选：${HR_POS(g, gov.pm)}，副首相人选：${HR_POS(g, gov.dpm)}`,
      tip: '下一轮磋商用「提名首相/副首相」把自己列为副首相，或成为联盟里选区第二多的政党。' }) }),
  TOP2: () => ({ kind: 'win', text: '本党必须是执政联盟中选区数前二大的政党', check: (g, p, gov) => gov.rank.indexOf(p.id) < 2,
    hint: (g, p, gov) => ({ now: `你在阵营里按选区排第 ${gov.rank.indexOf(p.id) + 1}（${g.seatsOf(p).length} 席）`,
      tip: '多拿选区超过盟友，或者换到一个你能排进前二的联盟。' }) }),
  NO_PMDPM: (pid) => ({ kind: 'win', text: `政府的首相与副首相都不能来自${PARTIES[pid].name}`, check: (g, p, gov) => ![gov.pm, gov.dpm].some(id => id != null && g.player(id).party === pid),
    hint: (g, p, gov) => ({ now: `首相人选：${HR_POS(g, gov.pm)}，副首相人选：${HR_POS(g, gov.dpm)}`,
      tip: `在磋商中提名其他政党当首相和副首相，别让${PARTIES[pid].name}坐上这两个位子。` }) }),
  NOT_WITH: (pid) => ({ kind: 'win', text: `执政联盟中不能有${PARTIES[pid].name}`, check: (g, p, gov) => !gov.members.some(m => m.party === pid),
    hint: (g, p, gov) => ({ now: !HR_NAME(pid)(g) ? `本局没有${PARTIES[pid].name}，这条自动满足` : `你的阵营里${gov.members.some(m => m.party === pid) ? '有' : '没有'}${PARTIES[pid].name}`,
      tip: `别和${PARTIES[pid].name}结盟；如果它在你的联盟里，可以退出另组联盟。` }) }),
  MIN_SEATS: (n) => ({ kind: 'win', text: `本党至少拥有 ${n} 个选区`, check: (g, p) => g.seatsOf(p).length >= n,
    hint: (g, p) => ({ now: `目前 ${g.seatsOf(p).length} 席 / 需要 ${n} 席`, tip: '停在无主选区时竞选；也可以用「派钱」「停电投票」或选区决斗抢别人的选区。' }) }),
  // 某州（或几个州合计）至少 n 席；sts 可以是一个州名或州名数组，例如 ['柔佛', '彭亨'] 写成「柔佛或彭亨」
  STATE: (sts, n) => {
    const list = [].concat(sts), name = list.join('或'), inSt = c => list.includes(c.state);
    return { kind: 'win', text: `本党在${name}至少拥有 ${n} 个选区`, check: (g, p) => g.seatsOf(p).filter(inSt).length >= n,
      hint: (g, p) => {
        const cells = g.board.filter(c => c.type === 'seat' && inSt(c)), free = cells.filter(c => c.owner == null);
        const others = cells.filter(c => c.owner != null && c.owner !== p.id);
        return { now: `在${name}目前 ${cells.filter(c => c.owner === p.id).length} 席 / 需要 ${n} 席`,
          tip: free.length ? `${name}还有无主选区：${free.map(c => `${c.name}（${c.i}号）`).join('、')}，走到就能竞选。`
            : others.length ? `${name}的选区都被占了，可以用决斗、「派钱」或「停电投票」去抢：${others.map(c => `${c.name}（${g.player(c.owner).name}）`).join('、')}。` : `${name}的选区都在你手上。` };
      } };
  },
  // 位子不够分：执政联盟的政党数不能超过上限（上限随本局政党数而定，见 govLimit）
  MAX_PARTIES: () => ({ kind: 'win', maxp: true, get text() { return `位子不够分：执政联盟不能超过 ${GOV_LIMIT.n} 个政党`; },
    check: (g, p, gov) => gov.members.length <= g.govLimit(),
    hint: (g, p, gov) => ({ now: `你的阵营目前有 ${gov.members.length} 个政党 / 上限 ${g.govLimit()} 个`,
      tip: gov.members.length > 1 ? '联盟太挤了：别再拉人进来；也可以退出，改投或另组一个小一点的联盟（退出两党以上的联盟会失去一个选区）。' : '' }) }),
  GO_BONUS: (t, n) => ({ kind: 'passive', text: `每次经过起点额外获得 ${n} 千${VT_NAME[t]}`, goBonus: { t, n } }),
  RENT_STATE: (st) => ({ kind: 'passive', text: `本党在${st}的选区收取的选票 ×1.5`, rentState: st }),
  JAIL_SHORT: () => ({ kind: 'passive', text: '坐牢时间减少1回合（烈火莫熄）', jailShort: true }),
  DISCOUNT: (t) => ({ kind: 'passive', text: `竞选时所需${VT_NAME[t]}打八折`, discount: t }),
};

// 「位子不够分」的上限：4–6 党 3 个，7–8 党 4 个，9–11 党 5 个，12 党 6 个（模拟调出来的：抽到与没抽到的胜率差在 4 点以内）
const govLimit = n => (n >= 12 ? 6 : n >= 9 ? 5 : n >= 7 ? 4 : 3);
const GOV_LIMIT = { n: 3 };          // 本局的上限，开局时由 Game 设定，供密令文字显示
// 6 党局里这条密令明显吃亏，抽到的政党开局补偿万能票（千）
const MAXP_COMP = { 6: 30 };
// 跳槽代价：主动退出两党以上的联盟，失去等级最低的一个选区
const HOP_PENALTY = true;
// 临门一脚翻脸：要组阁时，握有关键席位却赢不了的电脑（普通、狡猾难度）当场退出的机率
const WALKOUT_CHANCE = 0.5;

// 密令池：每党 3–4 条本党的胜利条件 + 「位子不够分」 + 被动特性；开局抽 2 条胜利条件和 1 条被动特性
// （2026-10 两次平衡调整：先把「某州至少 2 席」改为 1 席；改成固定抽 2 条胜利条件后，再放宽弱党、收紧斗士党和土团）
const HIDDEN_POOL = {
  PKR:     [HR.NO_PMDPM('UMNO'), HR.PM(), HR.STATE(['雪兰莪', '吉隆坡'], 1), HR.MAX_PARTIES(), HR.GO_BONUS('W', 10), HR.JAIL_SHORT()],
  DAP:     [HR.MIN_SEATS(3), HR.STATE(['槟城', '霹雳'], 1), HR.NOT_WITH('PAS'), HR.MAX_PARTIES(), HR.RENT_STATE('槟城'), HR.DISCOUNT('C')],
  AMANAH:  [HR.STATE(['雪兰莪', '柔佛'], 1), HR.MIN_SEATS(3), HR.PM_OR_DPM(), HR.MAX_PARTIES(), HR.GO_BONUS('M', 10), HR.DISCOUNT('M')],
  UMNO:    [HR.PM_OR_DPM(), HR.STATE(['柔佛', '彭亨', '马六甲'], 1), HR.NOT_WITH('BERSATU'), HR.MAX_PARTIES(), HR.GO_BONUS('M', 15), HR.RENT_STATE('彭亨')],
  MCA:     [HR.MIN_SEATS(3), HR.NOT_WITH('DAP'), HR.STATE(['柔佛', '马六甲'], 1), HR.MAX_PARTIES(), HR.DISCOUNT('C'), HR.GO_BONUS('C', 10)],
  MIC:     [HR.MIN_SEATS(3), HR.STATE(['霹雳', '雪兰莪'], 1), HR.NOT_WITH('PAS'), HR.MAX_PARTIES(), HR.GO_BONUS('I', 15), HR.DISCOUNT('I')],
  BERSATU: [HR.PM_OR_DPM(), HR.NOT_WITH('DAP'), HR.STATE(['柔佛', '吉打'], 1), HR.MAX_PARTIES(), HR.JAIL_SHORT(), HR.GO_BONUS('W', 10)],
  PAS:     [HR.NOT_WITH('DAP'), HR.STATE(['吉兰丹', '登嘉楼'], 1), HR.STATE(['登嘉楼', '吉打'], 1), HR.MAX_PARTIES(), HR.RENT_STATE('吉兰丹'), HR.GO_BONUS('M', 15)],
  GERAKAN: [HR.STATE(['槟城', '吉打'], 1), HR.MIN_SEATS(3), HR.NOT_WITH('DAP'), HR.MAX_PARTIES(), HR.DISCOUNT('C'), HR.GO_BONUS('W', 10)],
  GPS:     [HR.STATE(['砂拉越', '沙巴'], 1), HR.NOT_WITH('PAS'), HR.MIN_SEATS(3), HR.MAX_PARTIES(), HR.RENT_STATE('砂拉越'), HR.GO_BONUS('B', 15)],
  GRS:     [HR.STATE(['沙巴', '砂拉越'], 1), HR.PM_OR_DPM(), HR.MIN_SEATS(3), HR.MAX_PARTIES(), HR.RENT_STATE('沙巴'), HR.GO_BONUS('B', 15)],
  PEJUANG: [HR.NO_PMDPM('PKR'), HR.PM(), HR.STATE(['吉打', '玻璃市'], 1), HR.MAX_PARTIES(), HR.GO_BONUS('M', 10)],
};

const DEFAULT_SETTINGS = {
  hiddenCount: 2,        // 每党生效的胜利密令条数（另外固定再抽 1 条被动特性）
  negotiateEvery: 5,     // 每多少回合进行一次政党磋商（=1轮）
  negotiateActions: 3,   // 每党每次磋商可执行的动作数
  winHold: 1,            // 过半需维持的回合数
  stageRule: false,      // 前三轮需要2/3多数
  doomRounds: 12,        // X轮后国家灭亡（0=关闭）
  allyRent: 0.3,         // 友党收取比例（0=免费）
  duel: true,            // 敌对玩家到访后可发起选区决斗
  minigame: 1,           // 每几回合进行一次回合末小游戏（0=关闭）
  flags: true,           // 民心旗
  sprint: true,          // 最后冲刺「投票日倒数」
  tradeTime: true,       // 政治交易时间（每轮随机一次的老虎机）
  awards: true,          // 每轮结束颁三个小奖
  taunts: true,          // 电脑政党冒出嘴炮台词
  manualDice: true,      // 玩家亲手停骰子
  agent: true,           // 反贪会特工
  tips: true,            // 新手提示：每种玩法第一次出现时说明
  skills: true,          // 政党专属技能（一局一次）
  aiLevel: 'normal',     // 电脑难度：easy 简单 / normal 普通 / hard 狡猾
  tradeRisk: true,       // 交易选区/选票可能引发选民不满
  jailFee: true,         // 监狱探访：敌对玩家付票，同盟可解救
  aiMode: 'auto',        // auto 自动推进；step 每个电脑回合结束需点击继续
  aiSpeed: 900,          // 电脑行动节奏（毫秒）
  fast: false,           // 快进电脑回合：跳过电脑的弹窗与慢动画
  stateGov: true,        // 州政权：拿下一州过半选区，收票加五成并领州拨款
  byElection: true,      // 补选竞标：变回无主的选区由各党暗标
  pledges: true,         // 竞选宣言：每轮选一个小目标
};

// ============ 州政权 ============
// 一个政党拿下某州过半的选区，就组成州政府：该州自家选区收票加五成，每轮开始领一笔州拨款。
// 只有一个选区的州（玻璃市、吉隆坡）不设州政府。
const STATE_SEATS = Object.values(SEATS).reduce((m, s) => { m[s[1]] = (m[s[1]] || 0) + 1; return m; }, {});
const stateNeed = st => (STATE_SEATS[st] >= 2 ? Math.floor(STATE_SEATS[st] / 2) + 1 : 0);   // 0 = 不设州政府
const STATE_GOV_RENT = 0.5;    // 收票加成（与「某州收票×1.5」密令相加，不相乘）
const STATE_GOV_GRANT = 10;    // 每轮开始，每个州政权得到的万能票（千）

// ============ 补选竞标 ============
const BYE_MIN = 0.5;           // 底价：选区门槛总票数的五成（任意类型选票）

// ============ 竞选宣言 ============
// 每轮开始时每党从 3 张里选 1 张，轮末结算：达成得奖励，没达成扣 PLEDGE_FAIL 千票。
// stat：本轮统计的项目；need：至少要多少；max：最多只能多少；scale：随「每几回合一轮」按比例调整
const PLEDGE_FAIL = 10;
const PLEDGES = [
  { id: 'expand', icon: '🗳️', name: '开疆拓土', text: n => `本轮新拿下 ${n} 个选区`, stat: 'won', need: 2, votes: 30 },
  { id: 'build', icon: '🏗️', name: '深耕基层', text: n => `本轮亲自升级选区 ${n} 次`, stat: 'up', need: 1, votes: 20 },
  { id: 'clean', icon: '🧼', name: '清廉承诺', text: () => '本轮不入狱', stat: 'jail', max: 0, votes: 12 },
  { id: 'poll', icon: '📈', name: '民调领先', text: n => `本轮在小游戏拿到 ${n} 次奖励`, stat: 'mini', need: 3, votes: 15, card: 1, on: s => s.minigame === 1 },
  { id: 'rent', icon: '🏦', name: '财源广进', text: n => `本轮收过路费满 ${n} 千`, stat: 'got', need: 40, scale: true, votes: 25 },
  { id: 'thrift', icon: '🪙', name: '节俭竞选', text: n => `本轮交的过路费不超过 ${n} 千`, stat: 'paid', max: 10, scale: true, votes: 20 },
  { id: 'tour', icon: '🚌', name: '走遍全国', text: n => `本轮掷骰走满 ${n} 步`, stat: 'steps', need: 55, scale: true, votes: 20 },
  { id: 'cards', icon: '🎴', name: '主动出击', text: n => `本轮打出 ${n} 张行动卡`, stat: 'cards', need: 2, votes: 10, card: 1 },
  { id: 'flag', icon: '🚩', name: '民心所向', text: () => '本轮买下 1 面民心旗', stat: 'flag', need: 1, votes: 30, on: s => s.flags },
  { id: 'duel', icon: '⚔️', name: '下战书', text: () => '本轮打赢 1 场选区决斗（抢到或逼成重选）', stat: 'duel', need: 1, votes: 35, on: s => s.duel },
];
const PLEDGE_BY_ID = Object.fromEntries(PLEDGES.map(x => [x.id, x]));

// ============ 剧本挑战（单人） ============
// party：你扮演的政党；ai：电脑政党；settings：盖过默认规则；setup(g, me)：开局后的额外布置
// stars：三颗星的条件。第一颗固定是获胜；后两颗要在获胜的前提下才算，check(g, me, res)
const SCEN_WIN = { text: '组阁时你的胜利密令全部达成（获胜）', check: () => true };
const SCEN_PM = (g, me, res) => res.gov.pm === me.id;
const SCENARIOS = [
  { id: 'snap', icon: '⚡', name: '闪电大选', party: 'PKR', ai: ['UMNO', 'PAS', 'DAP', 'BERSATU', 'GPS'],
    desc: '国会任期只剩 3 轮（15 回合）。到时还组不成政府，国家灭亡，全体失败。',
    settings: { doomRounds: 3 },
    stars: [SCEN_WIN, { text: '12 回合内组阁', check: g => g.round <= 12 }, { text: '由你出任首相', check: SCEN_PM }] },
  { id: 'kingmaker', icon: '🌿', name: '东马造王者', party: 'GPS', ai: ['PKR', 'UMNO', 'PAS', 'DAP', 'GRS'],
    desc: '你是不属于任何联盟的砂拉越政党，半岛三大阵营都要拉拢你。挑一边进政府，同时守住家乡。',
    stars: [SCEN_WIN, { text: '组阁时你执政砂拉越（州政权）', check: (g, me) => g.stGov['砂拉越'] === me.id }, { text: '出任首相或副首相', check: (g, me, res) => res.gov.pm === me.id || res.gov.dpm === me.id }] },
  { id: 'underdog', icon: '🥊', name: '逆风翻盘', party: 'MCA', ai: ['UMNO', 'DAP', 'PAS', 'PKR', 'GERAKAN'],
    desc: '上届惨败：你的开局选票只有平常的六成，每个对手还各先占了一个选区，而且电脑是狡猾难度。',
    settings: { aiLevel: 'hard' },
    setup: (g, me) => {
      VT.forEach(t => { me.votes[t] = Math.round(me.votes[t] * 0.6); });
      g.players.filter(p => p !== me).forEach(p => { const free = g.board.filter(c => c.type === 'seat' && c.owner == null && c.total <= 50); const c = free[Math.floor(Math.random() * free.length)]; if (c) { c.owner = p.id; c.level = 1; } });
    },
    stars: [SCEN_WIN, { text: '组阁时你至少有 5 个选区', check: (g, me) => g.seatsOf(me).length >= 5 }, { text: '20 回合内组阁', check: g => g.round <= 20 }] },
  { id: 'lonewolf', icon: '🐺', name: '各自为政', party: 'PEJUANG', ai: ['PKR', 'UMNO', 'BERSATU', 'DAP', 'PAS'],
    desc: '旧联盟全部解散，所有政党从独立开始，一切靠磋商重新谈。',
    setup: g => { g.players.forEach(p => { p.coal = null; }); g.coalitions = []; },
    stars: [SCEN_WIN, { text: '由你出任首相', check: SCEN_PM }, { text: '18 回合内组阁', check: g => g.round <= 18 }] },
  { id: 'states', icon: '🏛️', name: '州州为营', party: 'UMNO', ai: ['PKR', 'DAP', 'BERSATU', 'PAS', 'GRS'],
    desc: '中央谈不拢，就先把州一个个拿下。靠州政权的收票和拨款撑起整场选战。',
    stars: [SCEN_WIN, { text: '组阁时你执政 2 个州', check: (g, me) => g.statesOf(me).length >= 2 }, { text: '组阁时你执政 3 个州', check: (g, me) => g.statesOf(me).length >= 3 }] },
];
const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map(x => [x.id, x]));

// ============ 政党专属骰子（可代替一颗普通骰子） ============
// bonus：掷到该面时额外获得的选票
const PARTY_DICE = {
  PKR:     { name: '烈火莫熄骰', faces: [1, 3, 3, 4, 4, 6], bonus: { 6: { W: 5 } } },
  DAP:     { name: '稳健骰', faces: [3, 3, 4, 4, 5, 5] },
  AMANAH:  { name: '温和骰', faces: [2, 2, 4, 4, 5, 6], bonus: { 2: { M: 4 } } },
  UMNO:    { name: '老字号骰', faces: [1, 1, 1, 7, 7, 7] },
  MCA:     { name: '华社骰', faces: [2, 2, 3, 3, 4, 6], bonus: { 2: { C: 5 } } },
  MIC:     { name: '印裔骰', faces: [1, 1, 4, 4, 6, 6], bonus: { 1: { I: 5 } } },
  BERSATU: { name: '青蛙骰', faces: [0, 2, 4, 6, 6, 6], bonus: { 0: { W: 5 } } },
  PAS:     { name: '稳守骰', faces: [0, 0, 6, 6, 6, 6], bonus: { 0: { M: 5 } } },
  GERAKAN: { name: '槟城骰', faces: [2, 3, 3, 4, 4, 5], bonus: { 5: { C: 5 } } },
  GPS:     { name: '砂州骰', faces: [2, 2, 2, 6, 6, 6], bonus: { 6: { B: 5 } } },
  GRS:     { name: '沙州骰', faces: [1, 1, 5, 5, 6, 6], bonus: { 1: { B: 5 } } },
  PEJUANG: { name: '老马骰', faces: [1, 1, 1, 1, 10, 10] },
};
const FLAG_PRICE = 40, FLAG_MAX = 3;

// 政党难度：2026-11 加入州政权、补选竞标、竞选宣言并重新平衡后，8000 局电脑对战（6 党）中「组阁时自己的胜利密令全部达成」的比例（%）
// 只是参考：真人玩法不同，数字会有出入。重新平衡后用 PARTY=1 node tools/sim.js 4000 更新
const PARTY_WINRATE = { MCA: 50, GERAKAN: 49, MIC: 49, AMANAH: 48, PEJUANG: 47, GPS: 46, GRS: 46, DAP: 45, PKR: 45, UMNO: 45, BERSATU: 44, PAS: 44 };
const partyLevel = id => (PARTY_WINRATE[id] >= 48 ? ['容易', 1] : PARTY_WINRATE[id] >= 46 ? ['普通', 2] : ['偏难', 3]);
const FLAG_RACE_BONUS = 0.05;   // 抢旗赛中经过者的成绩加成

// ============ 反贪会特工 ============
const AGENT_START = 13;              // 开局位置（监狱旁）
const AGENT_FINE = [0, 10, 20, 30];  // 「配合调查」按选区等级交的选票
const AGENT_JAIL = 2;                // 「赌一把」输了入狱回合数

// ============ 每轮颁奖 ============
const AWARD_PRIZE = 10;
const AWARDS = [
  { id: 'run', stat: 'steps', icon: '🏃', name: '最会跑场', desc: '这一轮走得最远', fmt: n => `走了 ${n} 步` },
  { id: 'payer', stat: 'paid', icon: '💸', name: '派钱王', desc: '这一轮交过路费最多', fmt: n => `交了 ${n} 千票` },
  { id: 'rent', stat: 'got', icon: '🏦', name: '收租王', desc: '这一轮收过路费最多', fmt: n => `收了 ${n} 千票` },
];

// ============ 嘴炮台词 ============
// 只用通用的竞选口号与段子，不引用任何真实人物说过的话
const TAUNTS = {
  payRent: ['这是政治迫害！', '我要求彻查！', '选民会记住这一天的！', '这笔账我记下了。', '下次轮到你来我的选区！', '强烈谴责！'],
  getRent: ['谢谢支持，欢迎再来！', '民心所向！', '这就是实力。', '选票自己会说话。', '欢迎光临我的票仓！'],
  winSeat: ['人民的选择！', '这一区，我们守定了！', '感谢选民！', '稳了稳了！', '胜利属于人民！'],
  jail: ['我是清白的！', '这是政治阴谋！', '我会回来的！', '法庭见！', '公道自在人心！'],
  duelWin: ['不服来战！', '实力说明一切。', '还有谁？'],
  duelLose: ['这次不算！', '我要上诉！', '裁判有问题！'],
  tradeGain: ['天降横财！', '天意如此！', '谢谢老虎机！'],
  tradeLose: ['这是黑箱作业！', '我抗议！', '不公平！'],
  tradeSwap: ['这也行？', '换就换，谁怕谁！', '老虎机也搞政治？'],
  miniWin: ['冠军就是我！', '手速也是政治实力！', '承让承让！'],
  flag: ['民心在我！', '旗开得胜！', '这面旗我收下了！'],
  agentPay: ['我会全力配合调查。', '欢迎调查，问心无愧！', '这是选择性执法！'],
  agentClear: ['清者自清！', '早就说了我是清白的！', '查不到什么的。'],
};
