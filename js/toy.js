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
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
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
    s.connect(b); b.connect(env(t, vol, atk, dur)); s.start(t, Math.random() * 0.4, atk + dur + 0.02);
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
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 忽略 */ } };

  // 鼠标点完按钮就放开焦点，免得接着按空格又触发它
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.detail) b.blur(); });
  return { init, tone, noise, muteButton, onMute, load, save, seg, buzz, get ctx() { return ctx; }, get out() { return out; }, get muted() { return muted; } };
})();
