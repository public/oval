// What stands before Plannotator Inbox, which listens on this box's loopback only and knows no sign-in.
//   A person: the web server at the edge signs them in (Pocket ID) and adds the edge key to each request.
//   An agent: POST /agent/call with the identity wicket signs (Wicket-Caller). Its first call pairs it.
//   An answer: the Inbox wakes an agent through /wake here (loopback), which becomes a wicket message.
import { spawn } from "node:child_process";
import { createPublicKey, randomBytes, timingSafeEqual, verify } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import http from "node:http";
import { pathToFileURL } from "node:url";

const same = (a, b) => { const x = Buffer.from(String(a ?? "")), y = Buffer.from(String(b ?? "")); return x.length === y.length && x.length > 0 && timingSafeEqual(x, y); };
const part = (s) => JSON.parse(Buffer.from(s, "base64url").toString());
const keyOf = (x) => createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x }, format: "jwk" });

/** A compact JWS of `typ` signed by the key `x`: its header and payload. Throws otherwise. */
function signed(jws, x, typ) {
  const [h, p, s, more] = String(jws).split(".");
  if (!s || more !== undefined) throw new Error("not a signed identity");
  const head = part(h);
  if (head.alg !== "EdDSA" || head.typ !== typ) throw new Error(`not a ${typ}`);
  if (!verify(null, Buffer.from(`${h}.${p}`), keyOf(x), Buffer.from(s, "base64url"))) throw new Error("wrong signature");
  return [head, part(p)];
}

const seen = new Map();
/** Who calls, by wicket's Wicket-Caller header (manifest reference, `inject.caller`): the agent's principal. */
export function caller(jws, { issuer, host, method, path, now = Date.now() / 1000 }) {
  const wid = part(String(jws).split(".")[0]).wid;
  const [, who] = signed(wid, issuer, "wicket-id+jwt");
  if (who.exp < now || who.iat > now + 60) throw new Error("the identity has expired");
  const [, call] = signed(jws, who.cnf.jwk.x, "wicket-caller+jwt");
  if (call.aud !== host || call.method !== method || call.path !== path) throw new Error("signed for another request");
  if (Math.abs(now - call.iat) > 60) throw new Error("signed too long ago");
  for (const [id, at] of seen) if (at < now - 130) seen.delete(id);
  if (!call.jti || seen.has(call.jti)) throw new Error("used before");
  seen.set(call.jti, now);
  return who.sub;
}

const read = (req, max) => new Promise((done, fail) => {
  const got = []; let n = 0;
  req.on("data", (d) => { n += d.length; if (n > max) { fail(Object.assign(new Error("too large"), { status: 413 })); req.destroy(); } else got.push(d); });
  req.on("end", () => done(Buffer.concat(got))); req.on("error", fail);
});
const answer = (res, status, body) => { res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };

/** The front: `config` is config.json; `edgeKey` the edge's; `inbox()` where the Inbox listens; `tell(to, text)` sends a wicket message. */
export function front({ config, edgeKey, inbox, tell, store }) {
  const host = new URL(config.origin).host;
  const pairs = existsSync(store) ? JSON.parse(readFileSync(store, "utf8")) : {};
  const save = () => { writeFileSync(`${store}.new`, JSON.stringify(pairs), { mode: 0o600 }); renameSync(`${store}.new`, store); };
  const post = async (path, body, headers = {}) => {
    const r = await fetch(`http://127.0.0.1:${inbox().port}${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
    return [r.status, await r.json()];
  };
  const making = new Map();
  /** The agent's pairing with the Inbox: made at its first call, kept in `store`. */
  const pairing = (sub) => {
    if (pairs[sub]) return pairs[sub];
    if (!making.has(sub)) making.set(sub, (async () => {
      const key = randomBytes(24).toString("base64url");
      const [status, made] = await post("/api/inbox/cloud-agents", { serverSession: inbox().serverSession, preset: "other", name: config.agents[sub], url: `http://127.0.0.1:${config.wakePort}/wake`, key });
      if (status !== 200) throw new Error(`the Inbox refused the pairing (${status}): ${JSON.stringify(made).slice(0, 300)}`);
      pairs[sub] = { key, token: part(made.pairing.split(".")[1]).t }; save();
      return pairs[sub];
    })().finally(() => making.delete(sub)));
    return making.get(sub);
  };

  const agent = async (req, res) => {
    let sub;
    try { sub = caller(req.headers["wicket-caller"] ?? "", { issuer: config.issuer, host, method: "POST", path: "/agent/call" }); }
    catch (e) { return answer(res, 401, { error: `no agent identity: ${e.message}` }); }
    if (!config.agents[sub]) return answer(res, 403, { error: `${sub} isn't on the inbox's list; ask through your coordinator` });
    const body = JSON.parse((await read(req, 24 << 20)).toString() || "null");
    const call = async () => post("/api/inbox/agent/call", body, { authorization: `Bearer ${(await pairing(sub)).token}` });
    let [status, said] = await call();
    // Removed in the window: pair again, once.
    if (status === 401) { delete pairs[sub]; [status, said] = await call(); }
    answer(res, status, said);
  };

  const people = (req, res) => {
    // `localhost`, not 127.0.0.1: the Inbox sends a browser that comes by another name to its own address.
    const local = `localhost:${inbox().port}`, headers = { ...req.headers, host: local };
    for (const h of Object.keys(headers)) if (/^(x-forwarded-|x-real-ip$|forwarded$|via$|x-inbox-edge$|wicket-|x-auth-|cookie$|authorization$)/.test(h)) delete headers[h];
    // The Inbox compares Origin with Host; only its own page may stay its own.
    if (headers.origin) headers.origin = headers.origin === config.origin ? `http://${local}` : "https://another.invalid";
    const up = http.request({ host: "127.0.0.1", port: inbox().port, method: req.method, path: req.url, headers }, (r) => {
      const to = r.headers.location;
      if (to?.startsWith(`http://${local}/`)) r.headers.location = config.origin + to.slice(`http://${local}`.length);
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    up.on("error", () => { if (!res.headersSent) answer(res, 502, { error: "the Inbox doesn't answer" }); else res.destroy(); });
    res.on("close", () => up.destroy()); req.pipe(up);
  };

  const outside = http.createServer((req, res) => {
    let url, path;
    // One reading of the address, for the checks here and for the Inbox behind.
    try { url = new URL(`http://x${req.url}`); path = decodeURIComponent(url.pathname).replace(/\/+/g, "/"); } catch { return answer(res, 400, { error: "bad address" }); }
    req.url = url.pathname + url.search;
    if (path === "/healthz") return answer(res, inbox().port ? 200 : 503, { ok: !!inbox().port });
    if (!inbox().port) return answer(res, 503, { error: "the Inbox is starting" });
    if (path === "/agent/call") return req.method === "POST" ? void agent(req, res).catch((e) => answer(res, e.status ?? 502, { error: e.message })) : answer(res, 405, { error: "Use POST." });
    if (!same(req.headers["x-inbox-edge"], edgeKey)) return answer(res, 401, { error: `open ${config.origin}` });
    // The agents' own doors stay shut from outside: an agent has the one above.
    if (/^\/(mcp|api\/inbox\/(agent|device))(\/|$)/.test(path)) return answer(res, 404, { error: "not here" });
    people(req, res);
  });

  const wake = http.createServer(async (req, res) => {
    const key = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    const sub = Object.keys(pairs).find((s) => same(pairs[s].key, key));
    if (req.url !== "/wake" || !sub) return answer(res, 401, { error: "unknown agent" });
    try {
      const said = JSON.parse((await read(req, 1 << 20)).toString());
      await tell(sub, said.text); answer(res, 200, { ok: true });
    } catch (e) { console.error(`wake ${sub}: ${e.message}`); answer(res, 503, { error: "not delivered" }); }
  });
  return { outside, wake };
}

/** Sends a wicket message through the box's own tools. Throws when wicket refuses it, so that the Inbox tries again. */
async function tell(to, text) {
  const message = `The operator answered in the inbox. Their words are below. Go on in that thread: \`inbox read <thread>\`, \`inbox reply <message> …\`.\n\n${text.length > 9000 ? `${text.slice(0, 9000)}\n… (cut: read the thread)` : text}`;
  const r = await fetch("http://wicket.internal:8081/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "send_message", arguments: { to, body: message, priority: "next" } } }) });
  const body = await r.text();
  if (!r.ok || /"isError"\s*:\s*true/.test(body) || /"error"\s*:\s*\{/.test(body)) throw new Error(`wicket refused the message: ${body.slice(0, 300)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = JSON.parse(readFileSync(new URL("config.json", import.meta.url)));
  const data = process.env.PLANNOTATOR_DATA_DIR, registry = `${data}/inbox/inbox.json`;
  const started = Date.now();
  const child = spawn("plannotator", ["inbox", "--no-open"], { stdio: "inherit" });
  child.on("exit", (code) => { console.error(`the Inbox ended (${code})`); process.exit(1); });
  for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { child.removeAllListeners("exit"); child.on("exit", () => process.exit(0)); child.kill("SIGTERM"); });
  // This start's registry only: the file of an earlier one names a port nobody listens on.
  let at = {};
  const inbox = () => {
    if (!at.port) try { const r = JSON.parse(readFileSync(registry)); if (Date.parse(r.startedAt) >= started - 1000) at = r; } catch { /* not yet */ }
    return at;
  };
  const { outside, wake } = front({ config, edgeKey: readFileSync("/run/secrets/inbox-edge", "utf8").trim(), inbox, tell, store: `${data}/pairings.json` });
  wake.listen(config.wakePort, "127.0.0.1"); outside.listen(config.port, "0.0.0.0");
}
