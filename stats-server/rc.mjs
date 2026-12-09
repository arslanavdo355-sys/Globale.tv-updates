// QR remote for the Smart TV app: the phone becomes a remote control and keyboard.
// A TV web app cannot open a server on the LAN (the Android app does that), so both sides meet here:
// the TV long-polls /rc/poll, the phone page sends keys and text to /rc/send. The room id is a
// random 16-hex id made by the TV and shown only in its QR code. Nothing is stored on disk.
const ID = /^[a-f0-9]{16}$/;
const KEYS = new Set(["up", "down", "left", "right", "ok", "back", "playpause", "stop", "ff", "rw", "chup", "chdown", "info", "menu", "red", "green", "yellow", "blue", "guide", "home", "volup", "voldown", "mute"]);
const rooms = new Map();
function room(id) {
  let r = rooms.get(id);
  if (!r) { r = { n: 0, ev: [], waiters: [], seen: 0, phone: 0 }; rooms.set(id, r); }
  r.seen = Date.now();
  return r;
}
setInterval(() => { const t = Date.now(); for (const [k, r] of rooms) if (t - r.seen > 36e5 && !r.waiters.length) rooms.delete(k); }, 6e5).unref();

function flush(r) {
  const w = r.waiters.splice(0);
  for (const f of w) f();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 2048) { reject(new Error("big")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

export async function handleRemote(req, res, url, send) {
  const p = url.pathname;
  const id = String(url.searchParams.get("id") || p.split("/")[2] || "").toLowerCase();
  const cors = { "access-control-allow-origin": "*" };

  // The TV waits up to 25 s for keys after event number `since`.
  if (p === "/rc/poll") {
    if (!ID.test(id)) { send(res, 400, "Bad Request", cors); return true; }
    const r = room(id);
    // since=-1: the TV just started and only wants the current position (old keys are not replayed).
    const since = +url.searchParams.get("since") || 0;
    const answer = () => {
      if (res.writableEnded) return;
      send(res, 200, { n: r.n, ev: since < 0 ? [] : r.ev.filter((e) => e.i > since), phone: r.phone }, cors);
    };
    if (r.n > since || since < 0) { answer(); return true; }
    let done = false;
    const go = () => { if (done) return; done = true; clearTimeout(t); answer(); };
    const t = setTimeout(() => { r.waiters = r.waiters.filter((f) => f !== go); go(); }, 25000);
    r.waiters.push(go);
    req.on("close", () => { r.waiters = r.waiters.filter((f) => f !== go); done = true; clearTimeout(t); });
    return true;
  }

  // The phone sends one key, or text for the field open on the TV.
  if (p === "/rc/send" && req.method === "POST") {
    if (!ID.test(id)) { send(res, 400, "Bad Request"); return true; }
    let b; try { b = JSON.parse(await readBody(req)); } catch { send(res, 400, "Bad Request"); return true; }
    const r = room(id);
    const e = { i: ++r.n };
    if (typeof b.k === "string" && KEYS.has(b.k)) e.k = b.k;
    else if (typeof b.d === "number" && b.d >= 0 && b.d <= 9) e.d = Math.floor(b.d);
    else if (typeof b.t === "string") e.t = b.t.slice(0, 300);
    else if (b.hello) e.hello = 1;
    else { r.n--; send(res, 400, "Bad Request"); return true; }
    r.phone = Date.now();
    r.ev.push(e); if (r.ev.length > 40) r.ev.splice(0, r.ev.length - 40);
    flush(r);
    send(res, 200, { ok: true });
    return true;
  }

  // The page the QR code opens on the phone.
  if (p.startsWith("/rc/") && req.method === "GET") {
    if (!ID.test(id)) { res.writeHead(400, { "content-type": "text/plain; charset=utf-8" }); res.end("Geçersiz QR kod"); return true; }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(page(id));
    return true;
  }
  return false;
}

function page(id) {
  const b = (k, label, cls = "") => `<button class="${cls}" data-k="${k}">${label}</button>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>Globale.tv QR Kumanda</title><style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#000513;color:#eef2f7;user-select:none}
main{max-width:420px;margin:0 auto;padding:16px}h1{font-size:20px;margin:4px 0 2px}.st{color:#8b98b5;font-size:14px;margin-bottom:12px}.st.ok{color:#7be3a4}
button{background:#141b2e;color:#eef2f7;border:1px solid #26314d;border-radius:16px;font-size:18px;font-weight:700;padding:14px 0;width:100%}button:active{background:#38bdf8;color:#04121c}
.row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}.dpad{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,72px);gap:8px;margin:14px 0}
.dpad button{font-size:26px}.okb{border-radius:50%;background:#1d2a48}.c4{grid-template-columns:repeat(4,1fr)}.red{background:#7f1d1d}.green{background:#14532d}.yellow{background:#713f12}.blue{background:#1e3a8a}
.kb{display:flex;gap:8px;margin-top:14px}input{flex:1;font-size:18px;padding:12px;border-radius:14px;border:1px solid #26314d;background:#0b1020;color:#fff}.kb button{width:auto;padding:12px 16px}
.digits{grid-template-columns:repeat(5,1fr)}</style></head><body><main>
<h1>Globale.tv QR Kumanda</h1><div class="st" id="st">TV'ye bağlanıyor…</div>
<div class="dpad">${b("", "", "x")}${b("up", "▲")}${b("", "", "x")}${b("left", "◀")}${b("ok", "OK", "okb")}${b("right", "▶")}${b("back", "↩")}${b("down", "▼")}${b("menu", "☰")}</div>
<div class="row">${b("chdown", "CH −")}${b("playpause", "⏯")}${b("chup", "CH +")}</div>
<div class="row">${b("rw", "⏪")}${b("stop", "⏹")}${b("ff", "⏩")}</div>
<div class="row">${b("info", "Bilgi")}${b("guide", "Rehber")}${b("home", "Ana sayfa")}</div>
<div class="row c4">${b("red", "", "red")}${b("green", "", "green")}${b("yellow", "", "yellow")}${b("blue", "", "blue")}</div>
<div class="row digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button data-d="${d}">${d}</button>`).join("")}</div>
<div class="kb"><input id="tx" placeholder="TV'ye yazı gönder (arama, şifre, adres)" autocomplete="off" autocapitalize="off"><button id="go">Gönder</button></div>
</main><script>
const ID=${JSON.stringify(id)};const st=document.getElementById("st");
function send(b){return fetch("/rc/send?id="+ID,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)}).then(r=>{st.textContent=r.ok?"Bağlı · tuşlar TV'ye gidiyor":"Gönderilemedi";st.className=r.ok?"st ok":"st"}).catch(()=>{st.textContent="Bağlantı yok";st.className="st"})}
document.querySelectorAll("button[data-k]").forEach(x=>{if(!x.dataset.k){x.style.visibility="hidden";return}x.addEventListener("click",()=>{navigator.vibrate&&navigator.vibrate(15);send({k:x.dataset.k})})});
document.querySelectorAll("button[data-d]").forEach(x=>x.addEventListener("click",()=>send({d:+x.dataset.d})));
const tx=document.getElementById("tx");function sendText(){if(tx.value){send({t:tx.value});tx.value=""}}
document.getElementById("go").addEventListener("click",sendText);tx.addEventListener("keydown",e=>{if(e.key==="Enter")sendText()});
send({hello:1});
</script></body></html>`;
}
