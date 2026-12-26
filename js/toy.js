/* ============ 小模拟器共用：音效合成、静音、存档、选项按钮 ============
   音效全部用 Web Audio 实时合成。第一次操作后才会出声（浏览器的规定）。 */
const Toy = (() => {
  'use strict';
  const MUTE = 'gs-toy-mute';
  let ctx = null, out = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem(MUTE) === '1'; } catch (e) { /* 无痕模式 */ }

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10;
      out.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
    return ctx;
  }
  function env(t, vol, atk, dur) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dur);
    g.connect(out); return g;
  }
  // 一个音：to 是滑到的频率
  function tone(f, { t = 0, type = 'sine', vol = 0.3, dur = 0.2, atk = 0.002, to = 0, glide = dur } = {}) {
    if (muted || !init()) return;
    t += ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
    o.connect(env(t, vol, atk, dur)); o.start(t); o.stop(t + atk + dur + 0.02);
  }
  // 一声滤过的噪声：敲击、摩擦、咔哒
  function noise({ t = 0, f = 2000, q = 1, type = 'bandpass', vol = 0.3, dur = 0.05, atk = 0.001, to = 0 } = {}) {
    if (muted || !init()) return;
    t += ctx.currentTime;
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
    s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(b); b.connect(env(t, vol, atk, dur)); s.start(t, Math.random() * 1.5, atk + dur + 0.02);
  }

  const onMute = [];
  function muteButton(btn) {
    const paint = () => { btn.textContent = muted ? '音效：关' : '音效：开'; btn.setAttribute('aria-pressed', String(!muted)); };
    btn.onclick = () => {
      muted = !muted;
      try { localStorage.setItem(MUTE, muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
      if (out) out.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
      paint(); onMute.forEach(f => f(muted));
    };
    paint();
  }

  function load(key, def) {
    try { return { ...def, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch (e) { return { ...def }; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 忽略 */ } }

  // 一组单选按钮：opts = [{ id, name, color? }]
  function seg(box, opts, cur, pick) {
    if (!opts.some(o => o.id === cur)) cur = opts[0].id;
    box.classList.add('seg'); box.setAttribute('role', 'group');
    box.replaceChildren(...opts.map(o => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.id = o.id;
      if (o.color) { const s = document.createElement('span'); s.className = 'sw'; s.style.background = o.color; b.append(s); }
      b.append(o.name);
      b.onclick = () => { paint(o.id); pick(o); };
      return b;
    }));
    const paint = id => [...box.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    paint(cur);
    const now = opts.find(o => o.id === cur); pick(now); return paint;
  }
  // 持续的背景声（风、雨、火）：set(音量) 随时改
  function bed({ f = 800, q = .7, type = 'lowpass' } = {}) {
    let g = null, b = null;
    return {
      set(v, freq) {
        if (!g) {
          if (!v || !init()) return;
          const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
          g = ctx.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start();
        }
        g.gain.setTargetAtTime(v, ctx.currentTime, .12); if (freq) b.frequency.setTargetAtTime(freq, ctx.currentTime, .1);
      }
    };
  }
  // 面板分页：<section data-tab="id" data-name="名字">
  function tabs(nav, pick) {
    const secs = [...document.querySelectorAll('[data-tab]')]; nav.className = 'tabs'; nav.setAttribute('role', 'tablist');
    const go = id => { secs.forEach(s => { s.hidden = s.dataset.tab !== id; }); [...nav.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.to === id))); if (pick) pick(id); };
    nav.replaceChildren(...secs.map(s => { const b = document.createElement('button'); b.type = 'button'; b.dataset.to = s.dataset.tab; b.setAttribute('role', 'tab'); b.textContent = s.dataset.name; b.onclick = () => go(s.dataset.tab); return b; }));
    go(secs[0].dataset.tab); return go;
  }
  let toastEl = null;
  function toast(t) { if (toastEl) toastEl.remove(); const el = toastEl = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.append(el); setTimeout(() => el.remove(), 2800); }
  // 成就：list = [{ id, name, how }]，存在 S.badges 里；返回 award(id)
  function badges(box, list, S, save) {
    if (!Array.isArray(S.badges)) S.badges = [];
    const paint = () => { box.innerHTML = `<h2>成就 ${list.filter(b => S.badges.includes(b.id)).length} / ${list.length}</h2><ul class="badges">` + list.map(b => `<li class="${S.badges.includes(b.id) ? 'got' : ''}"><span><b>${b.name}</b><small>${b.how}</small></span></li>`).join('') + '</ul>'; };
    paint();
    return id => {
      const b = list.find(x => x.id === id); if (!b || S.badges.includes(id)) return;
      S.badges.push(id); save(); paint(); toast('成就：' + b.name); [784, 988, 1318].forEach((f, i) => tone(f, { t: i * .09, type: 'triangle', vol: .12, dur: .35 }));
    };
  }
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 忽略 */ } };

  // 鼠标点完按钮就放开焦点，免得接着按空格又触发它
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.detail) b.blur(); });
  return { init, tone, noise, muteButton, onMute, load, save, seg, bed, tabs, toast, badges, buzz, get ctx() { return ctx; }, get out() { return out; }, get muted() { return muted; } };
})();
