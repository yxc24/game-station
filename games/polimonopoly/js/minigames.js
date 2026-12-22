// ============ 回合末小游戏「民调擂台」============
// 每个小游戏：play(box) 由玩家在弹窗里操作并返回分数；ai() 给电脑生成成绩。
// better: 'high' 分数越高越好；'low' 越低越好。
'use strict';

const MG_sleep = ms => new Promise(r => setTimeout(r, ms));
const MG_rand = (a, b) => a + Math.random() * (b - a);

const MINIGAMES = [
  {
    id: 'mic', name: '抢麦克风', icon: '🎤', better: 'low',
    rule: '等待按钮变成绿色的「讲！」，越快点击越好。太早点击算抢跑，罚 1000 毫秒。共 3 次，取平均。',
    fmt: s => `${Math.round(s)} 毫秒`,
    ai: () => (Math.random() < 0.08 ? 1000 : 0) / 3 + MG_rand(260, 470),
    async play(box) {
      const times = [];
      for (let k = 0; k < 3; k++) {
        times.push(await new Promise(res => {
          box.innerHTML = `<div class="mg-note">第 ${k + 1} / 3 次</div><button class="mg-big wait" type="button">准备……</button>`;
          const b = box.querySelector('button');
          let go = false, t0 = 0;
          const timer = setTimeout(() => { go = true; t0 = performance.now(); b.className = 'mg-big go'; b.textContent = '讲！'; }, MG_rand(1200, 3200));
          b.onclick = () => {
            if (!go) { clearTimeout(timer); b.className = 'mg-big bad'; b.textContent = '抢跑！+1000'; setTimeout(() => res(1000), 700); return; }
            const ms = performance.now() - t0; b.textContent = `${Math.round(ms)} 毫秒`; b.onclick = null; setTimeout(() => res(ms), 600);
          };
        }));
      }
      return times.reduce((a, b) => a + b, 0) / times.length;
    },
  },
  {
    id: 'flyer', name: '派传单', icon: '📄', better: 'high',
    rule: '指针来回摆动，在它经过中间绿色区域时点击（或按空格）。共 5 次，越接近正中分数越高，满分 500。',
    fmt: s => `${Math.round(s)} 分`,
    ai: () => Array.from({ length: 5 }, () => MG_rand(50, 96)).reduce((a, b) => a + b, 0),
    async play(box) {
      let total = 0;
      for (let k = 0; k < 5; k++) {
        total += await new Promise(res => {
          box.innerHTML = `<div class="mg-note">第 ${k + 1} / 5 张 · 已得 ${Math.round(total)} 分</div>
            <div class="mg-bar"><i class="zone"></i><i class="needle"></i></div><button class="mg-big go" type="button">派！</button>`;
          const needle = box.querySelector('.needle'), b = box.querySelector('button');
          const speed = 0.9 + k * 0.25; let pos = 0, dir = 1, last = performance.now(), raf, done = false;
          const step = now => { pos += dir * (now - last) * 0.1 * speed; last = now; if (pos > 100) { pos = 100; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } needle.style.left = pos + '%'; raf = requestAnimationFrame(step); };
          raf = requestAnimationFrame(step);
          const stop = () => {
            if (done) return; done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
            const sc = Math.max(0, 100 - Math.abs(pos - 50) * 2); b.textContent = `+${Math.round(sc)}`; b.disabled = true; setTimeout(() => res(sc), 550);
          };
          const key = e => { if (e.code === 'Space') { e.preventDefault(); stop(); } };
          window.addEventListener('keydown', key); b.onclick = stop;
        });
      }
      return total;
    },
  },
  {
    id: 'promise', name: '记住竞选承诺', icon: '📜', better: 'high',
    rule: '5 条竞选承诺会依次亮出 3.5 秒，然后按原来的顺序点回来。每条位置正确得 20 分，越快完成另有加分。',
    fmt: s => `${Math.round(s)} 分`,
    ai: () => { let k = 0; for (let i = 0; i < 5; i++) if (Math.random() < 0.72) k++; return k * 20 + MG_rand(0, 12); },
    async play(box) {
      const POOL = ['🏠 可负担屋', '🛣️ 废除过路费', '🎓 免费教育', '🏥 医疗改革', '💰 现金援助', '🍚 稳定物价', '🚆 东铁通车', '💡 电费回扣'];
      const seq = [...POOL].sort(() => Math.random() - 0.5).slice(0, 5);
      box.innerHTML = `<div class="mg-note">记住顺序！</div><ol class="mg-seq">${seq.map(s => `<li>${s}</li>`).join('')}</ol>`;
      await MG_sleep(3500);
      return new Promise(res => {
        const opts = [...POOL].sort(() => Math.random() - 0.5);
        const picked = []; const t0 = performance.now();
        const draw = () => {
          box.innerHTML = `<div class="mg-note">依次点击（${picked.length}/5）</div>
            <ol class="mg-seq picked">${picked.map(s => `<li>${s}</li>`).join('')}</ol>
            <div class="mg-grid">${opts.map((s, i) => `<button type="button" data-i="${i}" ${picked.includes(s) ? 'disabled' : ''}>${s}</button>`).join('')}</div>`;
          box.querySelectorAll('[data-i]').forEach(b => {
            b.onclick = () => {
              picked.push(opts[+b.dataset.i]);
              if (picked.length < 5) return draw();
              const right = picked.filter((s, i) => s === seq[i]).length;
              const bonus = Math.max(0, 12 - (performance.now() - t0) / 1000) * 1;
              box.innerHTML = `<div class="mg-note">答对 ${right} / 5</div><ol class="mg-seq">${seq.map((s, i) => `<li class="${picked[i] === s ? 'ok' : 'no'}">${s}</li>`).join('')}</ol>`;
              setTimeout(() => res(right * 20 + bonus), 1100);
            };
          });
        };
        draw();
      });
    },
  },
  {
    id: 'combo', name: '拉票连击', icon: '👊', better: 'high',
    rule: '10 秒内，屏幕会亮出节日、食物或文化符号，判断它最能拉到哪个族群的票，点对应的选票按钮（也可按键盘 1–4）。答对 +1，答错 -1。',
    fmt: s => `${Number.isInteger(s) ? s : s.toFixed(1)} 下`,
    ai: () => Math.round(MG_rand(8, 16)),
    async play(box) {
      const K = [['M', '马来票'], ['C', '华人票'], ['I', '印度票'], ['B', '东马票']];
      // 只放各族群自己的节日、食物、艺术与服饰；各族都有的（椰浆饭、拉茶等）不放，免得答案有争议
      const CUES = [
        ['M', '🌙', '开斋节'], ['M', '🐄', '哈芝节'], ['M', '🍛', '仁当'], ['M', '🍮', '马来糕点'], ['M', '🪁', '马来风筝'],
        ['M', '🎭', '吉兰丹皮影戏'], ['M', '🥋', '马来武术（Silat）'], ['M', '📜', '班顿诗'], ['M', '🎩', '宋谷帽'], ['M', '🛖', '高脚屋'],
        ['C', '🎆', '农历新年'], ['C', '🥮', '中秋节'], ['C', '🐉', '端午节'], ['C', '🥗', '捞生'], ['C', '🍲', '肉骨茶'],
        ['C', '🍡', '冬至汤圆'], ['C', '🦁', '舞狮'], ['C', '🥁', '二十四节令鼓'], ['C', '🧧', '红包'], ['C', '🖌️', '春联'],
        ['I', '🪔', '屠妖节'], ['I', '🦚', '大宝森节'], ['I', '🍚', 'Ponggal 节'], ['I', '🍌', '香蕉叶饭'], ['I', '🥞', '印度煎饼（Thosai）'],
        ['I', '🎨', '彩色米画（Kolam）'], ['I', '🥻', '纱丽'], ['I', '💃', '婆罗多舞'], ['I', '🌼', '茉莉花环'], ['I', '⛰️', '黑风洞'],
        ['B', '🌾', '卡达山丰收节（Kaamatan）'], ['B', '🎊', '达雅节（Gawai）'], ['B', '🎋', '竹筒鸡'], ['B', '🐟', '生鱼片（Hinava）'], ['B', '🏘️', '长屋'],
        ['B', '🎸', '沙贝琴（Sape）'], ['B', '🕺', '竹竿舞'], ['B', '🦜', '犀鸟'], ['B', '🏹', '吹箭'], ['B', '🦅', '苏马朵舞'],
      ];
      return new Promise(res => {
        let score = 0, cue = CUES[Math.floor(Math.random() * CUES.length)], last = '', end = performance.now() + 10000, timer;
        const draw = () => {
          box.innerHTML = `<div class="mg-note">剩余 <b class="mg-time"></b> 秒 · 得分 ${score}</div>
            <div class="mg-cue"><span class="mg-cue-ico">${cue[1]}</span><b>${cue[2]}</b></div>
            <div class="mg-last">${last}</div>
            <div class="mg-keys">${K.map(([t, n], i) => `<button type="button" data-k="${i}" class="bgk-${t}">${i + 1}<br>${n}</button>`).join('')}</div>`;
          box.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => hit(+b.dataset.k); });
          tick();
        };
        const tick = () => { const el = box.querySelector('.mg-time'); if (el) el.textContent = Math.max(0, (end - performance.now()) / 1000).toFixed(1); };
        const hit = k => {
          if (performance.now() > end) return;
          const ok = K[k][0] === cue[0];
          score += ok ? 1 : -1;
          last = ok ? `<span class="ok">✔ ${cue[2]}</span>` : `<span class="no">✘ ${cue[2]} 是${K.find(x => x[0] === cue[0])[1]}</span>`;
          let n; do { n = CUES[Math.floor(Math.random() * CUES.length)]; } while (n === cue); cue = n;
          draw();
        };
        const key = e => { const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (k >= 0) { e.preventDefault(); hit(k); } };
        window.addEventListener('keydown', key);
        timer = setInterval(() => {
          tick();
          if (performance.now() >= end) { clearInterval(timer); window.removeEventListener('keydown', key); box.innerHTML = `<div class="mg-note">时间到！</div><div class="mg-target">${score} 下</div>`; setTimeout(() => res(Math.max(0, score)), 900); }
        }, 100);
        draw();
      });
    },
  },
  {
    id: 'count', name: '点票', icon: '🧮', better: 'high',
    rule: '10 秒内判断每张选票有没有效：只有在一个格子里打 ✗ 才算有效（本游戏规定）。点「✔ 有效」或「✘ 废票」（也可按键盘 1 / 2 或 ← / →）。判对 +1，判错 −1。',
    fmt: s => `${Number.isInteger(s) ? s : s.toFixed(1)} 张`,
    ai: () => Math.round(MG_rand(6, 13)),
    async play(box) {
      const SYM = ['◆', '●', '▲', '■'];
      // 废票的五种样子；why 是判错时的说明
      const BAD = [
        { k: 'tick', why: '打勾 ✓ 不算' }, { k: 'double', why: '两个格子都打了 ✗' }, { k: 'blank', why: '空白票' },
        { k: 'outside', why: '✗ 打在格子外' }, { k: 'scribble', why: '格子被涂黑' },
      ];
      const make = () => {
        const pick = Math.floor(Math.random() * 4);
        if (Math.random() < 0.55) return { ok: true, why: '一个格子里打 ✗', marks: SYM.map((_, i) => (i === pick ? 'x' : '')), out: -1 };
        const b = BAD[Math.floor(Math.random() * BAD.length)], marks = ['', '', '', ''];
        let out = -1;
        if (b.k === 'tick') marks[pick] = 'v';
        if (b.k === 'double') { marks[pick] = 'x'; marks[(pick + 1 + Math.floor(Math.random() * 3)) % 4] = 'x'; }
        if (b.k === 'outside') out = pick;
        if (b.k === 'scribble') marks[pick] = 's';
        return { ok: false, why: b.why, marks, out };
      };
      const paper = v => `<div class="mg-ballot">${SYM.map((sy, i) => `<div class="mg-brow"><span class="mg-bname">候选人 ${'ABCD'[i]} ${sy}</span>${v.out === i ? '<span class="mg-bout">✗</span>' : '<span class="mg-bout"></span>'}<span class="mg-bbox ${v.marks[i] === 's' ? 'scr' : ''}">${{ x: '✗', v: '✓' }[v.marks[i]] || ''}</span></div>`).join('')}</div>`;
      return new Promise(res => {
        let score = 0, cur = make(), last = '', end = performance.now() + 10000, timer;
        const draw = () => {
          box.innerHTML = `<div class="mg-note">剩余 <b class="mg-time"></b> 秒 · 得分 ${score}</div>${paper(cur)}<div class="mg-last">${last}</div>
            <div class="mg-move"><button type="button" class="mg-ok" data-v="1">✔ 有效<br><small>1 / ←</small></button><button type="button" class="mg-bad" data-v="0">✘ 废票<br><small>2 / →</small></button></div>`;
          box.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => judge(b.dataset.v === '1'); });
          tick();
        };
        const tick = () => { const el = box.querySelector('.mg-time'); if (el) el.textContent = Math.max(0, (end - performance.now()) / 1000).toFixed(1); };
        const judge = valid => {
          if (performance.now() > end) return;
          const right = valid === cur.ok; score += right ? 1 : -1;
          last = right ? `<span class="ok">✔ 判对了（${cur.why}）</span>` : `<span class="no">✘ 判错：${cur.ok ? '这张有效' : `这张是废票，${cur.why}`}</span>`;
          cur = make(); draw();
        };
        const key = e => { const k = { Digit1: true, ArrowLeft: true, Digit2: false, ArrowRight: false }[e.code]; if (k !== undefined) { e.preventDefault(); judge(k); } };
        window.addEventListener('keydown', key);
        timer = setInterval(() => {
          tick();
          if (performance.now() >= end) { clearInterval(timer); window.removeEventListener('keydown', key); box.innerHTML = `<div class="mg-note">时间到！</div><div class="mg-target">${score} 张</div>`; setTimeout(() => res(Math.max(0, score)), 900); }
        }, 100);
        draw();
      });
    },
  },
  {
    id: 'crowd', name: '数人头', icon: '👥', better: 'low',
    rule: '集会人群会出现 2.5 秒，估计有多少人。误差越小越好。',
    fmt: s => `误差 ${Math.round(s)} 人`,
    ai: () => Math.abs(MG_rand(-1, 1) * MG_rand(5, 28)),
    async play(box) {
      const n = 40 + Math.floor(Math.random() * 90);
      box.innerHTML = `<div class="mg-note">数一数！</div><canvas class="mg-crowd" width="520" height="260"></canvas>`;
      const cv = box.querySelector('canvas'), x = cv.getContext('2d');
      const cols = ['#e03131', '#1c7ed6', '#087f5b', '#f59f00', '#a61e4d', '#22b8cf'];
      for (let i = 0; i < n; i++) {
        const px = 14 + Math.random() * 492, py = 20 + Math.random() * 228;
        x.fillStyle = cols[i % cols.length]; x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#f1d3b3'; x.beginPath(); x.arc(px, py - 9, 5, 0, Math.PI * 2); x.fill();
      }
      await MG_sleep(2500);
      return new Promise(res => {
        box.innerHTML = `<div class="mg-note">你估计有多少人？</div>
          <div class="mg-guess"><input type="range" min="20" max="160" value="80" id="mg-range"><b id="mg-val">80</b></div>
          <button class="mg-big go" type="button">确定</button>`;
        const r = box.querySelector('#mg-range'), v = box.querySelector('#mg-val');
        r.oninput = () => { v.textContent = r.value; };
        box.querySelector('button').onclick = () => {
          const err = Math.abs(+r.value - n);
          box.innerHTML = `<div class="mg-note">实际 ${n} 人，你猜 ${r.value}</div><div class="mg-target">误差 ${err}</div>`;
          setTimeout(() => res(err), 1100);
        };
      });
    },
  },
  {
    id: 'dodge', name: '躲记者', icon: '🎙️', better: 'low',
    rule: '记者的话筒从天而降！12 秒内左右移动躲开（键盘 ← → 或 A D，按住屏幕下方按钮，或在画面上拖动）。被话筒堵到的次数越少越好。',
    fmt: s => `被堵 ${Number.isInteger(s) ? s : s.toFixed(1)} 次`,
    ai: () => Math.round(MG_rand(0.3, 1) * MG_rand(2, 7)),
    async play(box) {
      const W = 520, H = 300, PW = 44, DUR = 12000;
      box.innerHTML = `<div class="mg-note">剩余 <b class="mg-time">12.0</b> 秒 · 被堵 <b class="mg-hits">0</b> 次</div>
        <canvas class="mg-dodge" width="${W}" height="${H}"></canvas>
        <div class="mg-move"><button type="button" data-d="-1">◀</button><button type="button" data-d="1">▶</button></div>`;
      const cv = box.querySelector('canvas'), x = cv.getContext('2d');
      const timeEl = box.querySelector('.mg-time'), hitsEl = box.querySelector('.mg-hits');
      let px = W / 2, dir = 0, aim = null, hits = 0, safeUntil = 0, mics = [], nextSpawn = 0;
      const keys = new Set();
      const keyDir = () => (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
      const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
      const down = e => { const k = KEY[e.code]; if (k) { e.preventDefault(); keys.add(k); aim = null; } };
      const up = e => { const k = KEY[e.code]; if (k) keys.delete(k); };
      window.addEventListener('keydown', down); window.addEventListener('keyup', up);
      box.querySelectorAll('[data-d]').forEach(b => {
        const d = +b.dataset.d;
        b.onpointerdown = e => { e.preventDefault(); dir = d; aim = null; };
        b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (dir === d) dir = 0; };
      });
      const toX = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
      cv.onpointerdown = e => { aim = toX(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = e => { if (e.buttons || e.pointerType === 'mouse') aim = toX(e); };
      const t0 = performance.now(); let last = t0;
      return new Promise(res => {
        // 物理按 16 毫秒小步推进，掉帧时也不会让话筒穿过人
        const step = (dt, el) => {
          const d = keyDir() || dir;
          if (d) px += d * dt * 0.42;
          else if (aim != null) px += Math.max(-dt * 0.42, Math.min(dt * 0.42, aim - px));
          px = Math.max(PW / 2, Math.min(W - PW / 2, px));
          if (el >= nextSpawn) {   // 越到后面话筒越密、越快
            // 约三分之一的话筒瞄准你当下的位置：站着不动会被堵
            const mx = Math.random() < 0.35 ? px + (Math.random() - 0.5) * 30 : 16 + Math.random() * (W - 32);
            mics.push({ x: Math.max(16, Math.min(W - 16, mx)), y: -20, v: 0.17 + Math.random() * 0.1 + el / DUR * 0.17 });
            nextSpawn = el + Math.max(120, 430 - el / DUR * 320);
          }
          mics.forEach(m => { m.y += m.v * dt; });
          if (t0 + el > safeUntil) {
            const hit = mics.find(m => !m.done && m.y > H - 58 && m.y < H - 10 && Math.abs(m.x - px) < PW / 2 + 8);
            if (hit) { hit.done = true; hits++; safeUntil = t0 + el + 500; hitsEl.textContent = hits; }
          }
          mics = mics.filter(m => m.y < H + 30 && !m.done);
        };
        const frame = now => {
          const el = Math.min(DUR, now - t0);
          for (let t = last - t0; t < el; t = Math.min(el, t + 16)) step(Math.min(16, el - t), Math.min(el, t + 16));
          last = t0 + el;
          x.clearRect(0, 0, W, H);
          x.fillStyle = '#f4efe2'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#d8ccae'; x.fillRect(0, H - 12, W, 12);
          x.textAlign = 'center'; x.textBaseline = 'middle';
          x.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
          mics.forEach(m => x.fillText('🎤', m.x, m.y));
          x.globalAlpha = now < safeUntil && Math.floor(now / 90) % 2 ? 0.35 : 1;
          x.font = '40px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
          x.fillText('🏃', px, H - 34); x.globalAlpha = 1;
          timeEl.textContent = Math.max(0, (DUR - el) / 1000).toFixed(1);
          if (el < DUR) { requestAnimationFrame(frame); return; }
          window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
          box.innerHTML = `<div class="mg-note">时间到！</div><div class="mg-target">被堵 ${hits} 次</div>`;
          setTimeout(() => res(hits), 900);
        };
        requestAnimationFrame(frame);
      });
    },
  },
];
