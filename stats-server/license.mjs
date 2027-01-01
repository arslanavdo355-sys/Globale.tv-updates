// Globale.tv TV Premium: one payment (default 9,99 €) opens Premium for life on one device.
// Modes (env MODE, changeable on Render without an app update):
//   full_free (default): launch phase. Every feature is free for everyone, nothing is sold, /pay only
//                        explains that the app is free now. No trial, no time limit.
//   free:                sales on. Basic playback stays free; advanced features need Premium.
// Payment runs on Stripe Checkout (card, PayPal, Apple Pay, Google Pay). Stripe is the source of truth:
// paid status is rebuilt from the device's succeeded payments, so a lost data file never loses a customer.
//
// store: get(mac) -> record, set(mac, fields) merges fields into the record.
// Env: MODE, STRIPE_SECRET_KEY (sk_live_… / sk_test_…), PUBLIC_URL (https://globale-stats.onrender.com),
// PRICE_CENTS (default 999), LICENSE_SIGN_KEY (base64 Ed25519 seed; the TV app holds the matching public
// key and accepts only answers signed with it), SELLER_NAME, SELLER_ADDRESS, SELLER_EMAIL (legal pages).
//
// Security: the TV never decides on its own that it is Premium. Every /api/license answer is signed
// (Ed25519) over the device MAC, the mode, the paid flag, the server time and a fresh random nonce from the
// TV, so a copied answer does not work on another TV, an edited answer fails the signature, and an old
// answer cannot be passed off as a new one. Payments count only when Stripe says they succeeded, were made
// for this MAC, and were not refunded or disputed. Checkout amounts are set here, never by the phone.
import crypto from "node:crypto";
import { html, legalPage, legalTitle, pickLang, esc, euro, TERMS_VERSION } from "./pages.mjs";
export { TERMS_VERSION };

const DAY = 864e5;
const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const STRIPE = process.env.STRIPE_API || "https://api.stripe.com/v1/"; // overridable for tests

const env = (k, d) => process.env[k] || d;
const FOREVER = Date.parse("2099-12-31T23:59:59Z");
export const mode = () => (env("MODE", "full_free") === "free" ? "free" : "full_free");

let signKey = null;
function signer() {
  if (signKey !== null) return signKey;
  const seed = env("LICENSE_SIGN_KEY", "");
  try {
    const raw = Buffer.from(seed, "base64");
    if (raw.length !== 32) throw new Error("LICENSE_SIGN_KEY must be a base64 32-byte seed");
    const der = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), raw]);
    signKey = crypto.createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  } catch (e) { if (seed) console.error("licence key", e.message); signKey = false; }
  return signKey;
}
/** { payload, sig }: payload is the exact JSON text that was signed. */
export function signed(obj) {
  const payload = JSON.stringify(obj);
  const k = signer();
  return { payload, sig: k ? crypto.sign(null, Buffer.from(payload), k).toString("base64") : "" };
}
// A charge that was refunded or disputed does not count.
const chargeOk = (ch) => !ch || typeof ch === "string" || (!ch.refunded && !ch.disputed && (ch.amount_refunded || 0) < (ch.amount || 1));
const priceCents = () => +env("PRICE_CENTS", 999);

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
        const s = await stripe("checkout/sessions/" + encodeURIComponent(id) + "?expand[]=payment_intent.latest_charge");
        if (s.metadata?.device !== mac) continue; // a session of another TV never counts here
        const pi = s.payment_intent && typeof s.payment_intent === "object" ? s.payment_intent : null;
        if (s.payment_status === "paid" && (!pi || (pi.status === "succeeded" && chargeOk(pi.latest_charge)))) pays[pi ? pi.id : s.payment_intent || s.id] = s.created * 1000;
        else if (pi && !chargeOk(pi.latest_charge)) delete pays[pi.id];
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
      const j = await stripe("payment_intents/search?limit=100&expand[]=data.latest_charge&query=" + encodeURIComponent(q));
      const found = {}; const bad = [];
      for (const p of j.data || []) { if (p.metadata?.device === mac && chargeOk(p.latest_charge)) found[p.id] = p.created * 1000; else bad.push(p.id); }
      cache.set(mac, { at: Date.now(), found, bad });
    } catch (e) { if (!c) throw e; }
  }
  Object.assign(pays, cache.get(mac)?.found || {});
  // Refunded or disputed payments found by search are taken away again, also from the stored record.
  const bad = (cache.get(mac)?.bad || []).filter((id) => id in pays);
  if (bad.length) { for (const id of bad) delete pays[id]; store.set(mac, { pays }); }
  // Lifetime: one valid payment opens Premium for ever.
  return Object.keys(pays).length ? FOREVER : 0;
}

export async function handleLicense(req, res, url, send, store) {
  const p = url.pathname;
  const mac = String(url.searchParams.get("id") || "").toUpperCase().trim();
  const model = String(url.searchParams.get("m") || "").replace(/[^\w .-]/g, "").slice(0, 30);

  // The TV asks for its status: the mode and whether this device paid, signed for this request.
  if (p === "/api/license") {
    const cors = { "access-control-allow-origin": "*" };
    if (!MAC.test(mac)) { send(res, 400, "Bad Request", cors); return true; }
    const now = Date.now();
    const rec = store.get(mac) || {};
    if (!rec.firstSeen) store.set(mac, { firstSeen: now });
    let until = 0;
    // Stripe is asked only when payments can exist (sales on, or this device paid before).
    if (mode() === "free" || rec.paidUntil || (rec.pending || []).length) {
      try { until = await paidUntil(mac, store); } catch { until = rec.paidUntil || 0; }
      if (rec.paidUntil !== until) store.set(mac, { paidUntil: until });
    }
    const paid = until > now;
    const nonce = String(url.searchParams.get("n") || "").replace(/[^0-9a-f]/gi, "").slice(0, 64);
    const lic = signed({ v: 2, mac, mode: mode(), paid, now, nonce });
    send(res, 200, { lic: lic.payload, sig: lic.sig, mode: mode(), paid, now, price: euro(priceCents()) }, cors);
    return true;
  }

  // The phone opened the QR code: MAC and model are already filled in, nothing to type.
  if (p === "/pay") {
    const lang = pickLang(url, req);
    if (!MAC.test(mac)) { html(res, 400, "<h1>Geçersiz QR kod</h1><p class=muted>TV'deki Premium sayfasındaki QR kodu tekrar okutun.</p>", lang); return true; }
    if (mode() !== "free") {
      // Launch phase: nothing is sold. The page says so instead of taking money.
      html(res, 200, `<h1>Globale.tv</h1><div class=card><span class=badge>ŞİMDİ ÜCRETSİZ</span><p>Şu anda Globale.tv'nin tüm özellikleri ücretsiz ve süre sınırı olmadan açık. Ödeme yapmanıza gerek yok.</p><p class=muted>İleride gelişmiş özellikler isteğe bağlı Premium ile açılacak: tek seferlik ${euro(priceCents())}, ömür boyu, abonelik yok. Bu değişiklik önceden uygulamada duyurulur.</p></div><p class=muted><a href="/legal/terms?l=${lang}">Şartlar</a> · <a href="/legal/privacy?l=${lang}">Gizlilik</a> · <a href="/legal/imprint?l=${lang}">Künye</a></p>`, lang);
      return true;
    }
    let until = 0; try { until = await paidUntil(mac, store); } catch {}
    const owned = until > Date.now() ? `<div class=ok>✓ Bu TV'de Premium ömür boyu açık.</div>` : "";
    html(res, 200, `<h1>Globale.tv Premium</h1><div class=muted>Smart TV uygulaması için Premium · ömür boyu (tek ödeme)</div>
<div class=card><div class=k>BU TV İÇİN</div><div class=k style="margin-top:10px">MAC ADRESİ / CİHAZ KİMLİĞİ</div><div class=v>${esc(mac)}</div>${model ? `<div class=k>CİHAZ</div><div class=v>${esc(model)}</div>` : ""}${owned}</div>
<div class=card><div class=price>${euro(priceCents())}</div><div class=muted>Tek ödeme · bu TV'de ömür boyu · abonelik yok</div>
<ul><li>Tam ekranda hızlı kanal değiştirme (▲▼, CH+/CH−, numara)</li><li>Sınırsız oynatma listesi, otomatik güncelleme</li><li>Gelişmiş EPG, geri izleme, hatırlatıcılar, kaldığı yerden devam</li><li>Çoklu ekran, temalar, gelişmiş görüntü/ses/altyazı ayarları</li><li>Ebeveyn kontrolü, yedekleme, QR kumanda</li></ul>
<p class=muted><b>Önemli:</b> Globale.tv yalnızca bir medya oynatıcıdır. Hiçbir kanal, film, dizi ya da oynatma listesi satmaz, sunmaz veya içermez. Premium yalnızca uygulamanın ek özelliklerini açar.</p>
<form method=get action="/pay/go"><input type=hidden name=id value="${esc(mac)}">${model ? `<input type=hidden name=m value="${esc(model)}">` : ""}
<label class=chk><input type=checkbox name=ok value=1 required> <span><a href="/legal/terms?l=tr" target=_blank>Kullanım ve satış şartlarını</a> ve <a href="/legal/privacy?l=tr" target=_blank>gizlilik bildirimini</a> okudum. Premium'un ödemeden hemen sonra bu TV'de açılmasını istiyorum; bununla <b>cayma hakkımın sona erdiğini</b> biliyorum.</span></label>
<button type=submit>Güvenli öde</button></form><div class=muted style="margin-top:10px;text-align:center">Kredi kartı · PayPal · Apple Pay · Google Pay<br>Ödeme Stripe'ın güvenli sayfasında yapılır, kart bilgisi bize gelmez.<br><a href="/legal/terms">Şartlar</a> · <a href="/legal/privacy">Gizlilik</a> · <a href="/legal/imprint">Künye</a></div></div>`, lang);
    return true;
  }

  // Legal pages linked from the payment page and the TV app.
  if (p === "/legal/terms" || p === "/legal/privacy" || p === "/legal/imprint") {
    const kind = p.split("/")[2], lang = pickLang(url, req);
    html(res, 200, legalPage(kind, lang), lang, legalTitle(kind, lang));
    return true;
  }

  if (p === "/pay/go") {
    if (!MAC.test(mac)) { html(res, 400, "<h1>Geçersiz QR kod</h1>"); return true; }
    // Nothing is sold in the launch phase, and never without the consent box.
    if (mode() !== "free" || url.searchParams.get("ok") !== "1") {
      res.writeHead(303, { location: "/pay?id=" + encodeURIComponent(mac) + (model ? "&m=" + encodeURIComponent(model) : ""), "cache-control": "no-store" }); res.end(); return true;
    }
    const consent = new Date().toISOString() + " terms " + TERMS_VERSION;
    const name = "Globale.tv Premium · ömür boyu";
    const base = env("PUBLIC_URL", "https://globale-stats.onrender.com");
    try {
      const s = await stripe("checkout/sessions", {
        mode: "payment",
        "payment_method_types[0]": "card", // card also brings Apple Pay and Google Pay on phones
        "payment_method_types[1]": "paypal",
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][unit_amount]": String(priceCents()),
        "line_items[0][price_data][product_data][name]": name,
        "line_items[0][price_data][product_data][description]": "TV: " + mac + (model ? " · " + model : ""),
        client_reference_id: mac.replace(/:/g, ""),
        "metadata[device]": mac,
        "metadata[model]": model,
        "metadata[consent]": consent,
        "payment_intent_data[metadata][consent]": consent,
        "payment_intent_data[metadata][device]": mac,
        "payment_intent_data[metadata][model]": model,
        "payment_intent_data[description]": name + " · " + mac,
        "custom_text[submit][message]": "Bu ödeme şu TV için: " + mac + ". Ödeme bitince TV birkaç saniyede Premium olur. Dijital hizmet hemen başladığı için cayma hakkı sona erer (şartlar: " + base + "/legal/terms).",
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
