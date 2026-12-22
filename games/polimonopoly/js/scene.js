// ============ 主题：浅色 / 深色 / 跟随系统 ============
'use strict';

const Theme = {
  key: 'pm-theme',
  get() { try { return localStorage.getItem(this.key) || 'system'; } catch (e) { return 'system'; } },
  set(mode) {
    try { localStorage.setItem(this.key, mode); } catch (e) { /* 忽略 */ }
    this.apply(mode);
  },
  apply(mode) {
    const root = document.documentElement;
    if (mode === 'light' || mode === 'dark') root.dataset.theme = mode; else delete root.dataset.theme;
    document.querySelectorAll('[data-theme-btn]').forEach(b => b.classList.toggle('on', b.dataset.themeBtn === mode));
    if (typeof Board2D !== 'undefined') Board2D.onTheme();
  },
  init() {
    this.apply(this.get());
    document.querySelectorAll('[data-theme-btn]').forEach(b => { b.onclick = () => this.set(b.dataset.themeBtn); });
  },
};
