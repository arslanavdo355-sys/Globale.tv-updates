// Stalker (MAC portal) helper for the Globale Player web app (iPhone).
// Browsers cannot talk to most Stalker portals: they are http only, send no CORS
// headers and want STB headers (Cookie mac=..., MAG User-Agent) that a web page
// cannot set. This relay makes those calls server-side, and relays the stream
// over https. Media URLs are only relayed when this server signed them itself
// (they came from a portal's create_link answer), so it is not an open proxy.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import { gzipSync } from "node:zlib";

const SECRET = process.env.SP_SECRET || randomBytes(32).toString("hex");
const ORIGINS = ["https://arslanavdo355-sys.github.io", ...(process.env.SP_ORIGINS || "").split(",").filter(Boolean)];
const UA = "Mozilla/5.0 (QtEmbedded; U; Linux; C) AppleWebKit/533.3 (KHTML, like Gecko) MAG200 stbapp ver: 2 rev: 250 Safari/533.3";
const LINK_TTL = 12 * 3600e3;
const MAX_API = 25 * 1024 * 1024;
const MAX_STREAMS_IP = 3, MAX_STREAMS = 40;
const streams = new Map(); let streamTotal = 0;

function cors(req) {
  const o = req.headers.origin;
  const h = { "access-control-allow-headers": "range", "access-control-expose-headers": "content-length,content-range" };
  if (o && ORIGINS.includes(o)) h["access-control-allow-origin"] = o; else h["access-control-allow-origin"] = ORIGINS[0];
  h.vary = "origin";
  return h;
}
// Media is signed, so any player (Chromecast, AirPlay TV, VLC) may fetch it.
function corsAny() { return { "access-control-allow-origin": "*", "access-control-allow-headers": "range", "access-control-expose-headers": "content-length,content-range" }; }
function bad(res, req, code, msg) {
  res.writeHead(code, { "content-type": "text/plain", "cache-control": "no-store", ...cors(req) });
  res.end(msg);
}
function blockedHost(u) {
  if (process.env.SP_ALLOW_LOCAL === "1") return false;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80")) return true;
  return false;
}
function parseUrl(s) {
  try { const u = new URL(s); if (u.protocol !== "http:" && u.protocol !== "https:") return null; if (blockedHost(u)) return null; return u; } catch { return null; }
}
const sig = (s) => createHmac("sha256", SECRET).update(s).digest("base64url").slice(0, 32);
function signed(base, url, mac) {
  const e = Date.now() + LINK_TTL;
  const q = new URLSearchParams({ u: url, m: mac || "", e: String(e) });
  q.set("s", sig(q.get("u") + "|" + q.get("m") + "|" + e));
  return base + "/sp/m?" + q.toString();
}
function checkSig(q) {
  const u = q.get("u") || "", m = q.get("m") || "", e = q.get("e") || "", s = q.get("s") || "";
  if (!u || !e || +e < Date.now()) return false;
  const want = Buffer.from(sig(u + "|" + m + "|" + e)), got = Buffer.from(s);
  return want.length === got.length && timingSafeEqual(want, got);
}
function stbHeaders(mac, token, referer, model) {
  const m = /^[A-Za-z0-9]{3,12}$/.test(model || "") ? model : "MAG250";
  const h = {
    "user-agent": UA.replace("MAG200", m === "MAG250" ? "MAG200" : m),
    "x-user-agent": `Model: ${m}; Link: WiFi`,
    accept: "*/*",
    cookie: `mac=${encodeURIComponent(mac)}; stb_lang=en; timezone=Europe%2FBerlin`,
  };
  if (token) h.authorization = "Bearer " + token;
  if (referer) h.referer = referer;
  return h;
}
const cleanCmd = (c) => String(c || "").replace(/^(ffmpeg|ffrt\d?|auto)\s+/i, "").trim();
function publicBase(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0];
  return proto + "://" + req.headers.host;
}

// GET /sp/call?u=<portal endpoint url with query>&mac=..&t=<token>
async function call(req, res, q) {
  const u = parseUrl(q.get("u") || "");
  const mac = (q.get("mac") || "").trim();
  if (!u || !/(portal\.php|load\.php)$/i.test(u.pathname) || !/^[0-9A-Fa-f:]{12,17}$/.test(mac)) return bad(res, req, 400, "Bad Request");
  const referer = u.origin + u.pathname.replace(/[^/]*$/, "").replace(/(server\/|)$/, "") + "c/";
  let r;
  try {
    r = await fetch(u, { headers: stbHeaders(mac, q.get("t") || "", referer, q.get("model") || ""), redirect: "follow", signal: AbortSignal.timeout(25000) });
  } catch { return bad(res, req, 502, "portal unreachable"); }
  const len = +(r.headers.get("content-length") || 0);
  if (len > MAX_API) return bad(res, req, 413, "too big");
  let text = "";
  try { const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > MAX_API) return bad(res, req, 413, "too big"); text = buf.toString("utf8"); } catch { return bad(res, req, 502, "read error"); }
  // create_link: hand back a signed https relay link next to the real one.
  if (/action=create_link/i.test(u.search)) {
    try {
      const j = JSON.parse(text);
      let link = cleanCmd(j && j.js && j.js.cmd);
      if (link && parseUrl(link)) {
        const live = /type=itv/i.test(u.search);
        let hlsLink = link;
        if (live) hlsLink = link.replace(/([?&]extension=)ts\b/i, "$1m3u8");
        j.js.gp_direct = link;
        j.js.gp_proxy = signed(publicBase(req), hlsLink, mac);
        if (hlsLink !== link) j.js.gp_proxy_ts = signed(publicBase(req), link, mac);
        text = JSON.stringify(j);
      }
    } catch {}
  }
  const h = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(req) };
  // Channel lists can be many MB: gzip makes them 5-10x smaller on the phone.
  if (text.length > 1024 && /\bgzip\b/.test(String(req.headers["accept-encoding"] || ""))) {
    const z = gzipSync(text, { level: 5 });
    res.writeHead(r.status, { ...h, "content-encoding": "gzip", "content-length": z.length });
    return res.end(z);
  }
  res.writeHead(r.status, h);
  res.end(text);
}

function rewritePlaylist(body, baseUrl, req, mac) {
  const pb = publicBase(req);
  const abs = (x) => { try { return new URL(x, baseUrl).toString(); } catch { return x; } };
  return body.split(/\r?\n/).map((line) => {
    const l = line.trim();
    if (!l) return line;
    if (l.startsWith("#")) return line.replace(/URI="([^"]+)"/g, (_, x) => `URI="${signed(pb, abs(x), mac)}"`);
    return signed(pb, abs(l), mac);
  }).join("\n");
}

// GET /sp/m?u=..&m=..&e=..&s=..  (signed media relay: playlists, segments, VOD files)
async function media(req, res, q, ip) {
  if (!checkSig(q)) return bad(res, req, 403, "Forbidden");
  const u = parseUrl(q.get("u"));
  if (!u) return bad(res, req, 400, "Bad Request");
  const mac = q.get("m") || "";
  const n = streams.get(ip) || 0;
  if (n >= MAX_STREAMS_IP || streamTotal >= MAX_STREAMS) return bad(res, req, 429, "busy");
  streams.set(ip, n + 1); streamTotal++;
  let done = false;
  const release = () => { if (done) return; done = true; streamTotal--; const k = (streams.get(ip) || 1) - 1; if (k <= 0) streams.delete(ip); else streams.set(ip, k); };
  res.on("close", release);
  const ac = new AbortController();
  res.on("close", () => ac.abort());
  const h = mac ? stbHeaders(mac, "", "") : { "user-agent": UA };
  if (req.headers.range) h.range = req.headers.range;
  let r;
  try { r = await fetch(u, { headers: h, redirect: "follow", signal: ac.signal }); } catch { release(); return bad(res, req, 502, "stream unreachable"); }
  const ct = r.headers.get("content-type") || "";
  const isList = /mpegurl/i.test(ct) || /\.m3u8?(\?|$)/i.test(r.url) || /\.m3u8?(\?|$)/i.test(u.pathname);
  if (isList && r.ok) {
    let text;
    try { text = await r.text(); } catch { release(); return bad(res, req, 502, "read error"); }
    if (text.length > 2 * 1024 * 1024 || !text.trimStart().startsWith("#EXTM3U")) {
      if (!text.trimStart().startsWith("#EXTM3U")) { release(); return bad(res, req, 415, "not a playlist"); }
    }
    const out = rewritePlaylist(text, r.url, req, mac);
    res.writeHead(200, { "content-type": "application/vnd.apple.mpegurl", "cache-control": "no-store", ...corsAny() });
    res.end(out); release();
    return;
  }
  const hdr = { "cache-control": "no-store", ...corsAny() };
  for (const k of ["content-type", "content-length", "content-range", "accept-ranges"]) { const v = r.headers.get(k); if (v) hdr[k] = v; }
  res.writeHead(r.status, hdr);
  if (!r.body) { res.end(); release(); return; }
  Readable.fromWeb(r.body).on("error", () => res.destroy()).pipe(res);
}

export async function handleStalker(req, res, url, ip) {
  if (!url.pathname.startsWith("/sp/")) return false;
  if (req.method === "OPTIONS") { res.writeHead(204, { ...cors(req), "access-control-allow-methods": "GET" }); res.end(); return true; }
  if (req.method !== "GET") { bad(res, req, 405, "Method Not Allowed"); return true; }
  if (url.pathname === "/sp/call") { await call(req, res, url.searchParams); return true; }
  if (url.pathname === "/sp/m") { await media(req, res, url.searchParams, ip); return true; }
  if (url.pathname === "/sp/ping") { res.writeHead(200, { "content-type": "text/plain", ...cors(req) }); res.end("ok"); return true; }
  return false;
}
