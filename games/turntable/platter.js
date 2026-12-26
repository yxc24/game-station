// 唱片的「声音」：按转速读取整张唱片，可以快放、慢放、倒放（搓碟）。
class Platter extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ch = null; this.len = 0; this.ratio = 1; this.pos = 0; this.rate = 0; this.want = 0; this.gain = 0; this.down = false; this.n = 0; this.loop = null;
    this.port.onmessage = ({ data: d }) => {
      if (d.ch) { this.ch = d.ch; this.len = d.ch[0].length; this.ratio = d.sr / sampleRate; this.pos = 0; this.loop = null; }
      if ('pos' in d) this.pos = Math.max(0, Math.min(d.pos, 1)) * this.len;
      if ('loop' in d) this.loop = d.loop && this.len ? [d.loop[0] * this.len, d.loop[1] * this.len] : null;
      if ('rate' in d) this.want = d.rate;
      if ('down' in d) this.down = d.down;
    };
  }
  process(_, [out]) {
    const L = out[0], R = out[1] || out[0], len = this.len;
    if (this.ch && (this.down || this.gain > 0.001)) {
      const a = this.ch[0], b = this.ch[1] || a;
      for (let i = 0; i < L.length; i++) {
        this.rate += (this.want - this.rate) * 0.004;                      // 约 5 毫秒跟上手的动作
        this.gain += ((this.down ? 1 : 0) - this.gain) * 0.01;
        const p = this.pos;
        if (p >= 0 && p < len - 1) {
          const k = p | 0, f = p - k, g = this.gain * Math.min(1, Math.abs(this.rate) * 4);   // 转得越慢声音越小
          L[i] = (a[k] + (a[k + 1] - a[k]) * f) * g; R[i] = (b[k] + (b[k + 1] - b[k]) * f) * g;
        }
        let q = p + this.rate * this.ratio; const l = this.loop; if (l) { if (p < l[1] && q >= l[1]) q -= l[1] - l[0]; else if (p >= l[0] && q < l[0]) q += l[1] - l[0]; }
        this.pos = Math.max(0, Math.min(len, q));
      }
    }
    if (++this.n % 8 === 0 && len) this.port.postMessage({ pos: this.pos / len, end: this.down && this.pos >= len - 1 });
    return true;
  }
}
registerProcessor('platter', Platter);
