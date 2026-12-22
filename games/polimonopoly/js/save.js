// ============ 存档 ============
// 在 claude.ai 上打开时存到个人私有数据（data/users/<id>/…，只有自己看得到）；
// 直接用浏览器打开本地文件时存到浏览器 localStorage。
'use strict';

const SAVE_SLOTS = [
  { id: 'auto', name: '自动存档' },
  { id: 'slot1', name: '存档一' },
  { id: 'slot2', name: '存档二' },
  { id: 'slot3', name: '存档三' },
];

const SaveStore = {
  backend: null, db: null, uid: null, queue: Promise.resolve(), ready: null,

  init() {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      try {
        if (window.claude && typeof window.claude.use === 'function') {
          const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
          const uid = user ? await user.id() : null;
          if (db && uid) { this.db = db; this.uid = uid; this.backend = 'db'; return; }
        }
      } catch (e) { /* 回落到本地存储 */ }
      this.backend = this.localOk() ? 'local' : 'none';
    })();
    return this.ready;
  },
  localOk() { try { localStorage.setItem('pm-test', '1'); localStorage.removeItem('pm-test'); return true; } catch (e) { return false; } },
  ref(slot) { return this.db.doc(`data/users/${this.uid}/pm-save-${slot}`); },

  // 写入按顺序排队，同一存档不会并发写
  write(slot, snap) {
    const body = {
      json: JSON.stringify(snap), savedAt: new Date().toISOString(),
      summary: `第${Math.ceil(snap.round / snap.settings.negotiateEvery)}轮·第${snap.round}回合 · ${snap.players.length}党 · 轮到${snap.players[snap.turnIdx].name}`,
    };
    const job = this.queue.then(async () => {
      await this.init();
      if (this.backend === 'db') await this.ref(slot).set(body);
      else if (this.backend === 'local') localStorage.setItem('pm-save-' + slot, JSON.stringify(body));
      else throw new Error('此浏览器不允许保存数据');
    });
    this.queue = job.catch(() => {});
    return job;
  },
  async read(slot) {
    await this.init();
    try {
      if (this.backend === 'db') { const s = await this.ref(slot).get(); return s.exists ? s.data() : null; }
      if (this.backend === 'local') { const t = localStorage.getItem('pm-save-' + slot); return t ? JSON.parse(t) : null; }
    } catch (e) { return null; }
    return null;
  },
  async remove(slot) {
    await this.init();
    try {
      if (this.backend === 'db') await this.ref(slot).delete();
      else if (this.backend === 'local') localStorage.removeItem('pm-save-' + slot);
    } catch (e) { /* 忽略 */ }
  },
  // 小份的个人资料（例如剧本挑战的最佳星级）
  async getDoc(key) {
    await this.init();
    try {
      if (this.backend === 'db') { const s = await this.db.doc(`data/users/${this.uid}/pm-${key}`).get(); return s.exists ? s.data() : null; }
      if (this.backend === 'local') { const t = localStorage.getItem('pm-' + key); return t ? JSON.parse(t) : null; }
    } catch (e) { return null; }
    return null;
  },
  async setDoc(key, obj) {
    await this.init();
    if (this.backend === 'db') await this.db.doc(`data/users/${this.uid}/pm-${key}`).set(obj);
    else if (this.backend === 'local') localStorage.setItem('pm-' + key, JSON.stringify(obj));
  },
  where() { return { db: '你的 claude.ai 账户（仅自己可见）', local: '此浏览器', none: '（无法保存）' }[this.backend] || '…'; },
};
