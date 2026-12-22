// 密码门：没有有效 cookie 的请求一律只拿到密码页，拿不到任何站内文件。
// PASSWORD 是 Cloudflare secret，不写在代码里；会话密钥由 Guard 首次使用时随机生成。
import { DurableObject } from "cloudflare:workers";

const HOUR = 3600_000, DAYS = 30;
const PER_IP = 5, GLOBAL = 30; // 每小时允许输错的次数
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");

// 输错次数集中记在一个地方，换 IP、换机房都绕不过总次数限制
export class Guard extends DurableObject {
  async secret() {
    let s = await this.ctx.storage.get("secret");
    if (!s) await this.ctx.storage.put("secret", s = hex(crypto.getRandomValues(new Uint8Array(32))));
    return s;
  }
  // 先占一次名额再比对密码，并发请求也不会超
  async take(ip) {
    const now = Date.now(), s = this.ctx.storage;
    const load = async key => {
      const v = await s.get(key);
      return v && v.reset > now ? v : { n: 0, reset: now + HOUR };
    };
    const a = await load("ip:" + ip), g = await load("all");
    if (a.n >= PER_IP || g.n >= GLOBAL) return false;
    a.n++; g.n++;
    await s.put({ ["ip:" + ip]: a, all: g });
    if (!(await s.getAlarm())) await s.setAlarm(now + 2 * HOUR);
    return true;
  }
  // 输对了：退回名额
  async ok(ip) {
    const s = this.ctx.storage, g = await s.get("all");
    await s.delete("ip:" + ip);
    if (g) await s.put("all", { ...g, n: Math.max(0, g.n - 1) });
  }
  // 定期清掉过期的 IP 记录，未过期的保留
  async alarm() {
    const now = Date.now(), s = this.ctx.storage;
    let left = 0;
    for (const [k, v] of await s.list()) {
      if (k === "secret") continue;
      v.reset <= now ? await s.delete(k) : left++;
    }
    if (left) await s.setAlarm(now + HOUR);
  }
}

async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) {
  let d = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

const page = (msg, status) => new Response(`<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Game Station</title>
<style>body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;font:16px system-ui;background:#eae4d9;color:#3a352e}
form{display:grid;gap:12px;width:240px}input,button{font:inherit;padding:11px;border:1px solid #bdb5a5;border-radius:8px;background:#f6f1ea;color:inherit}button{background:#3a352e;color:#fff;cursor:pointer}p{margin:0;color:#b00020;min-height:1.4em}</style>
<form method="post" action="/_login"><label for="p">Game Station 密码</label><input id="p" name="p" type="password" inputmode="numeric" autocomplete="current-password" autofocus required><button>进入</button><p role="alert">${msg}</p></form></html>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });

let secretCache; // 每个实例只问一次 Guard

export default {
  async fetch(req, env) {
    // 没设密码就不开门
    if (!env.PASSWORD) return new Response("未配置密码", { status: 503, headers: { "cache-control": "no-store" } });
    const guard = env.GUARD.get(env.GUARD.idFromName("main"));
    const secret = secretCache ??= await guard.secret();
    // 签名里带上密码：换密码后，旧的登录全部失效
    const sign = exp => hmac(secret, `${exp}|${env.PASSWORD}`);
    const url = new URL(req.url);

    if (url.pathname === "/_login" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "local";
      if (!(await guard.take(ip))) return page("输错太多次，请一小时后再试", 429);
      let p = "";
      try { p = String((await req.formData()).get("p") || ""); } catch {}
      const [a, b] = await Promise.all([hmac(secret, p), hmac(secret, env.PASSWORD)]);
      if (!same(a, b)) return page("密码不对", 401);
      await guard.ok(ip);
      const exp = Date.now() + DAYS * 24 * HOUR;
      return new Response(null, { status: 303, headers: {
        location: "/", "cache-control": "no-store",
        "set-cookie": `gs=${exp}.${await sign(exp)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
      } });
    }

    const m = /(?:^|;\s*)gs=(\d+)\.([0-9a-f]{64})(?:;|$)/.exec(req.headers.get("cookie") || "");
    if (!m || Number(m[1]) < Date.now() || !same(m[2], await sign(m[1]))) return page("", 401);

    const r = await env.ASSETS.fetch(req), out = new Response(r.body, r);
    out.headers.set("cache-control", "private, no-cache");
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  },
};
