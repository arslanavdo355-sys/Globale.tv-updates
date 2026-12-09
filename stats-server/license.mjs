// Globale.tv TV Premium: 14-day trial per device, then a one-time payment = 1 year.
// Payment runs on Stripe Checkout (card, PayPal, Apple Pay, Google Pay). Stripe is the source of
// truth for payments: the paid-until date is rebuilt from the device's succeeded payments, so a
// lost data file never loses a customer's year. Only STRIPE_SECRET_KEY is needed, no webhook.
//
// store: get(mac) -> record, set(mac, fields) merges fields into the record.
// Env: STRIPE_SECRET_KEY (sk_live_… / sk_test_…), PUBLIC_URL (https://globale-stats.onrender.com),
// PRICE_CENTS (campaign, default 999), NORMAL_PRICE_CENTS (default 1999),
// CAMPAIGN_END (ISO date, e.g. 2027-03-31; empty = campaign runs until you set it).

const DAY = 864e5;
const YEAR = 365 * DAY;
const TRIAL = 14 * DAY;
const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const STRIPE = process.env.STRIPE_API || "https://api.stripe.com/v1/"; // overridable for tests

const env = (k, d) => process.env[k] || d;
function campaignOn() { const e = env("CAMPAIGN_END", ""); return !e || Date.now() < Date.parse(e + "T23:59:59Z"); }
function priceCents() { return campaignOn() ? +env("PRICE_CENTS", 999) : +env("NORMAL_PRICE_CENTS", 1999); }
const euro = (c) => (c / 100).toFixed(2).replace(".", ",") + " €";

async function stripe(path, form) {
  const key = env("STRIPE_SECRET_KEY", "");
  if (!key) throw new Error("Stripe is not configured");
  const r = await fetch(STRIPE + path, {
    method: form ? "POST" : "GET",
    headers: { authorization: "Bearer " + key, ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || "Stripe error " + r.status);
  return j;
}

// Paid-until for a device. Two sources, merged and de-duplicated by payment id:
// 1. Checkout sessions this server opened for the device (store.pending). They are read directly
//    from Stripe, so a payment counts the moment it succeeds: the TV turns Premium within seconds.
// 2. Stripe search over succeeded payments with metadata device=MAC, so nothing is lost when the
//    data file is wiped (search can lag up to a minute, which is why 1. exists).
const cache = new Map();
async function paidUntil(mac, store) {
  const rec = store.get(mac) || {};
  const pays = { ...(rec.pays || {}) };
  let pending = rec.pending || [];
  if (pending.length) {
    const left = [];
    for (const id of pending) {
      try {
        const s = await stripe("checkout/sessions/" + encodeURIComponent(id));
        if (s.metadata?.device !== mac) continue; // a session of another TV never counts here
        if (s.payment_status === "paid") pays[s.payment_intent || s.id] = s.created * 1000;
        else if (s.status === "open" && Date.now() - s.created * 1000 < DAY) left.push(id);
      } catch { left.push(id); }
    }
    if (left.length !== pending.length || Object.keys(pays).length !== Object.keys(rec.pays || {}).length)
      store.set(mac, { pending: left, pays });
    pending = left;
  }
  const c = cache.get(mac);
  if (!c || Date.now() - c.at > (c.found ? 6e4 : 15e3)) {
    const q = `status:'succeeded' AND metadata['device']:'${mac}'`;
    try {
      const j = await stripe("payment_intents/search?limit=100&query=" + encodeURIComponent(q));
      const found = {};
      for (const p of j.data || []) found[p.id] = p.created * 1000;
      cache.set(mac, { at: Date.now(), found });
    } catch (e) { if (!c) throw e; }
  }
  Object.assign(pays, cache.get(mac)?.found || {});
  let until = 0;
  // Each payment adds a year; paying early extends from the current end, nothing is lost.
  for (const t of Object.values(pays).sort((a, b) => a - b)) until = Math.max(until, t) + YEAR;
  return until;
}

function html(res, status, body) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Globale.tv Premium</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b1020;color:#eef2f7}main{max-width:460px;margin:0 auto;padding:28px 20px}
h1{font-size:26px;margin:8px 0 4px}.card{background:#141b2e;border:1px solid #26314d;border-radius:18px;padding:18px;margin:16px 0}.k{font-size:12px;letter-spacing:1px;color:#8b98b5;font-weight:700}
.v{font-size:20px;font-weight:700;margin:2px 0 10px;word-break:break-all}.price{font-size:44px;font-weight:800;color:#facc15}.muted{color:#9aa6c0;font-size:15px;line-height:1.5}
.camp{color:#fb923c;font-weight:700}a.btn,button{display:block;width:100%;text-align:center;background:#facc15;color:#1a1300;font-weight:800;font-size:19px;border:0;border-radius:14px;padding:16px;margin-top:14px;text-decoration:none}
ul{padding-left:20px;line-height:1.7}.ok{color:#7be3a4}</style></head><body><main>${body}</main></body></html>`);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function handleLicense(req, res, url, send, store) {
  const p = url.pathname;
  const mac = String(url.searchParams.get("id") || "").toUpperCase().trim();
  const model = String(url.searchParams.get("m") || "").replace(/[^\w .-]/g, "").slice(0, 30);

  // The TV asks for its status. Trial start: the earliest of what the server and the TV remember.
  if (p === "/api/license") {
    const cors = { "access-control-allow-origin": "*" };
    if (!MAC.test(mac)) { send(res, 400, "Bad Request", cors); return true; }
    const t = +url.searchParams.get("t") || 0;
    const now = Date.now();
    let start = store.get(mac)?.trialStart || now;
    if (t > Date.parse("2026-01-01") && t < start) start = t;
    if (store.get(mac)?.trialStart !== start) store.set(mac, { trialStart: start });
    let until = 0;
    try { until = await paidUntil(mac, store); } catch { until = store.get(mac)?.paidUntil || 0; }
    if (until && store.get(mac)?.paidUntil !== until) store.set(mac, { paidUntil: until });
    send(res, 200, {
      trialEnds: start + TRIAL, paidUntil: until, now,
      price: euro(priceCents()), normalPrice: euro(+env("NORMAL_PRICE_CENTS", 1999)),
      campaign: campaignOn() && priceCents() < +env("NORMAL_PRICE_CENTS", 1999), campaignEnds: env("CAMPAIGN_END", "") ? Date.parse(env("CAMPAIGN_END") + "T23:59:59Z") : 0,
    }, cors);
    return true;
  }

  // The phone opened the QR code: MAC and model are already filled in, nothing to type.
  if (p === "/pay") {
    if (!MAC.test(mac)) { html(res, 400, "<h1>Geçersiz QR kod</h1><p class=muted>TV'deki Premium sayfasındaki QR kodu tekrar okutun.</p>"); return true; }
    let until = 0; try { until = await paidUntil(mac, store); } catch {}
    const camp = campaignOn() && priceCents() < +env("NORMAL_PRICE_CENTS", 1999);
    const q = "id=" + encodeURIComponent(mac) + (model ? "&m=" + encodeURIComponent(model) : "");
    html(res, 200, `<h1>Globale.tv Premium</h1><div class=muted>Smart TV uygulaması için 1 yıllık Premium</div>
<div class=card><div class=k>BU TV İÇİN</div><div class=k style="margin-top:10px">MAC ADRESİ / CİHAZ KİMLİĞİ</div><div class=v>${esc(mac)}</div>${model ? `<div class=k>CİHAZ</div><div class=v>${esc(model)}</div>` : ""}
${until > Date.now() ? `<div class=ok>✓ Bu TV ${new Date(until).toLocaleDateString("tr-TR")} tarihine kadar Premium. Ödersen 1 yıl daha eklenir.</div>` : ""}</div>
<div class=card><div class=price>${euro(priceCents())}</div><div class=muted>1 yıl · tek ödeme · otomatik yenileme yok</div>${camp ? `<div class=camp>Kampanya fiyatı${env("CAMPAIGN_END", "") ? " (" + new Date(env("CAMPAIGN_END")).toLocaleDateString("tr-TR") + " tarihine kadar)" : ""}. Sonra ${euro(+env("NORMAL_PRICE_CENTS", 1999))} / yıl.</div>` : ""}
<ul><li>Ayarların tamamı (12 bölüm)</li><li>Profiller, çocuk modu, PIN ve kategori kilidi</li><li>Program rehberi, geri izleme, hatırlatıcılar</li><li>Çoklu ekran, izleme geçmişi, yedekleme</li></ul>
<a class=btn href="/pay/go?${q}">Güvenli öde</a><div class=muted style="margin-top:10px;text-align:center">Kredi kartı · PayPal · Apple Pay · Google Pay<br>Ödeme Stripe'ın güvenli sayfasında yapılır, kart bilgisi bize gelmez.</div></div>`);
    return true;
  }

  if (p === "/pay/go") {
    if (!MAC.test(mac)) { html(res, 400, "<h1>Geçersiz QR kod</h1>"); return true; }
    const base = env("PUBLIC_URL", "https://globale-stats.onrender.com");
    try {
      const s = await stripe("checkout/sessions", {
        mode: "payment",
        "payment_method_types[0]": "card", // card also brings Apple Pay and Google Pay on phones
        "payment_method_types[1]": "paypal",
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][unit_amount]": String(priceCents()),
        "line_items[0][price_data][product_data][name]": "Globale.tv Premium · 1 yıl",
        "line_items[0][price_data][product_data][description]": "TV: " + mac + (model ? " · " + model : ""),
        client_reference_id: mac.replace(/:/g, ""),
        "metadata[device]": mac,
        "metadata[model]": model,
        "payment_intent_data[metadata][device]": mac,
        "payment_intent_data[metadata][model]": model,
        "payment_intent_data[description]": "Globale.tv Premium 1 yıl · " + mac,
        "custom_text[submit][message]": "Bu ödeme şu TV için: " + mac + ". Ödeme bitince TV birkaç saniyede Premium olur.",
        locale: "auto",
        success_url: base + "/pay/ok?id=" + encodeURIComponent(mac) + "&s={CHECKOUT_SESSION_ID}",
        cancel_url: base + "/pay?id=" + encodeURIComponent(mac) + (model ? "&m=" + encodeURIComponent(model) : ""),
      });
      const rec = store.get(mac) || {};
      store.set(mac, { pending: [...(rec.pending || []), s.id].slice(-5) });
      res.writeHead(303, { location: s.url, "cache-control": "no-store" }); res.end();
    } catch (e) {
      html(res, 503, "<h1>Ödeme şu an açılamıyor</h1><p class=muted>Lütfen biraz sonra tekrar deneyin.</p>");
      console.error("checkout", e.message);
    }
    return true;
  }

  if (p === "/pay/ok") {
    const sid = String(url.searchParams.get("s") || "");
    if (MAC.test(mac) && /^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) {
      const rec = store.get(mac) || {};
      if (!(rec.pending || []).includes(sid)) store.set(mac, { pending: [...(rec.pending || []), sid].slice(-5) });
      try { await paidUntil(mac, store); } catch {}
    }
    html(res, 200, `<h1 class=ok>✓ Ödeme alındı</h1><div class=card><div class=k>TV</div><div class=v>${esc(mac)}</div><p class=muted>TV'niz birkaç saniye içinde Premium olur. Olmazsa TV'de Ayarlar › Premium › Durumu yenile'ye basın.<br>Teşekkürler!</p></div>`);
    return true;
  }
  return false;
}
