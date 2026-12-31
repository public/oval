// node --test deploy/programs/inbox/test.mjs : the front alone, against a stand-in Inbox.
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { front } from "./program/front.mjs";

const pair = () => { const k = generateKeyPairSync("ed25519"); return { ...k, x: k.publicKey.export({ format: "jwk" }).x }; };
const jws = (k, h, p) => { const i = [h, p].map((v) => Buffer.from(JSON.stringify(v)).toString("base64url")).join("."); return `${i}.${sign(null, Buffer.from(i), k.privateKey).toString("base64url")}`; };
const issuer = pair(), A = "spiffe://x/t/t0/z/a/a/a", now = () => Date.now() / 1000 | 0;
let n = 0;
function identity({ sub = A, by = issuer, exp = now() + 300, aud = "inbox.test", path = "/agent/call", iat = now(), jti = `j${++n}`, signer } = {}) {
  const k = pair();
  const wid = jws(by, { alg: "EdDSA", typ: "wicket-id+jwt" }, { sub, iat: now(), exp, cnf: { jwk: { x: k.x } } });
  return jws(signer ?? k, { alg: "EdDSA", typ: "wicket-caller+jwt", wid }, { aud, method: "POST", path, iat, jti });
}
const got = [], told = []; let refuse = false, servers = [], base, wakeAt;
const listen = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => { servers.push(s); r(s.address().port); }));
before(async () => {
  const inboxPort = await listen(http.createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => {
    got.push({ url: q.url, headers: q.headers, body: b });
    if (q.url === "/api/inbox/agent/call" && refuse) { refuse = false; r.writeHead(401); return r.end("{}"); }
    if (q.url === "/away") { r.writeHead(307, { location: `http://${q.headers.host}/there` }); return r.end(); }
    r.writeHead(200, { "content-type": "application/json" });
    r.end(q.url === "/api/inbox/cloud-agents" ? JSON.stringify({ pairing: `p.${Buffer.from('{"t":"tok_1"}').toString("base64url")}` }) : '{"result":{"content":[]}}');
  }); }));
  const f = front({ config: { origin: "https://inbox.test", issuer: issuer.x, wakePort: 1, agents: { [A]: "a" } }, edgeKey: "edge", inbox: () => ({ port: inboxPort, serverSession: "s" }), store: join(mkdtempSync(join(tmpdir(), "inbox-")), "p.json"), tell: async (to, text) => { if (text === "no") throw new Error("refused"); told.push([to, text]); } });
  base = `http://127.0.0.1:${await listen(f.outside)}`; wakeAt = `http://127.0.0.1:${await listen(f.wake)}/wake`;
});
after(() => servers.forEach((s) => { s.closeAllConnections(); s.close(); }));
const ask = (id) => fetch(`${base}/agent/call`, { method: "POST", headers: id ? { "wicket-caller": id } : {}, body: '{"tool":"whoami"}' });

test("an agent with wicket's identity is paired once and gets through", async () => {
  assert.equal((await ask(identity())).status, 200); assert.equal((await ask(identity())).status, 200);
  assert.equal(got.filter((g) => g.url === "/api/inbox/cloud-agents").length, 1);
  assert.equal(got.at(-1).headers.authorization, "Bearer tok_1");
});
test("a pairing removed in the window is made again", async () => { refuse = true; assert.equal((await ask(identity())).status, 200); });
test("any other identity is refused", async () => {
  const twice = identity(); await ask(twice);
  for (const id of ["", "a.b.c", twice, identity({ by: pair() }), identity({ signer: pair() }), identity({ exp: now() - 5 }), identity({ aud: "other" }), identity({ path: "/x" }), identity({ iat: now() - 90 })])
    assert.equal((await ask(id)).status, 401);
  assert.equal((await ask(identity({ sub: "spiffe://x/other" }))).status, 403);
});
test("a person needs the edge's key, and never reaches the agents' doors", async () => {
  assert.equal((await fetch(`${base}/`)).status, 401);
  assert.equal((await fetch(`${base}/`, { headers: { "x-inbox-edge": "edgf" } })).status, 401);
  const h = { "x-inbox-edge": "edge", "x-forwarded-for": "1.2.3.4", cookie: "sso=1", origin: "https://inbox.test" };
  assert.equal((await fetch(`${base}/api/inbox/threads`, { headers: h })).status, 200);
  const seen = got.at(-1).headers;
  assert.match(seen.host, /^localhost:/); assert.equal(seen.origin, `http://${seen.host}`);
  for (const x of ["x-inbox-edge", "x-forwarded-for", "cookie"]) assert.equal(seen[x], undefined);
  await fetch(`${base}/api/inbox/threads`, { headers: { ...h, origin: "https://evil.test" } });
  assert.equal(got.at(-1).headers.origin, "https://another.invalid");
  for (const p of ["/mcp", "//mcp", "/%6dcp", "/x/../mcp", "/x/%2e%2e/mcp", "/api/inbox/agent/call", "/api/inbox/device/pair"]) assert.equal((await fetch(base + p, { headers: h })).status, 404, p);
});
test("a person is never sent to the box's own address", async () => {
  const r = await fetch(`${base}/away`, { headers: { "x-inbox-edge": "edge" }, redirect: "manual" });
  assert.equal(r.headers.get("location"), "https://inbox.test/there");
});
test("an answer becomes a message to the agent it is for", async () => {
  const key = JSON.parse(got.find((g) => g.url === "/api/inbox/cloud-agents").body).key;
  const wake = (k, text) => fetch(wakeAt, { method: "POST", headers: { authorization: `Bearer ${k}` }, body: JSON.stringify({ text }) });
  assert.equal((await wake("nobody", "x")).status, 401);
  await ask(identity()); const last = JSON.parse(got.filter((g) => g.url === "/api/inbox/cloud-agents").at(-1).body).key;
  assert.equal((await wake(last, "yes, ship")).status, 200); assert.deepEqual(told, [[A, "yes, ship"]]);
  assert.equal((await wake(last, "no")).status, 503); assert.ok(key);
});
