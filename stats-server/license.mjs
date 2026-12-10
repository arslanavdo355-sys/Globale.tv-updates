// Globale.tv TV Premium: 14-day trial per device, then one payment (PLAN=year (default): 1 year, PLAN=lifetime: for ever).
// Payment runs on Stripe Checkout (card, PayPal, Apple Pay, Google Pay). Stripe is the source of
// truth for payments: the paid-until date is rebuilt from the device's succeeded payments, so a
// lost data file never loses a customer's year. Only STRIPE_SECRET_KEY is needed, no webhook.
//
// store: get(mac) -> record, set(mac, fields) merges fields into the record.
// Env: STRIPE_SECRET_KEY (sk_live_… / sk_test_…), PUBLIC_URL (https://globale-stats.onrender.com),
// PRICE_CENTS (campaign, default 999), NORMAL_PRICE_CENTS (default 1999),
// CAMPAIGN_END (ISO date, e.g. 2027-03-31; empty = campaign runs until you set it),
// PLAN (year | lifetime, default year), LICENSE_SIGN_KEY (base64 Ed25519 seed; the TV app holds the
// matching public key and accepts only answers signed with it), SELLER_NAME, SELLER_ADDRESS, SELLER_EMAIL
// (shown on the legal pages).
//
// Security: the TV never decides on its own that it is Premium. Every /api/license answer is signed
// (Ed25519) over the device MAC, the dates, the server time and a fresh random nonce from the TV, so a
// copied answer does not work on another TV, an edited answer fails the signature, and an old answer
// cannot be passed off as a new one. Payments count only when Stripe says they succeeded, were made for
// this MAC, and were not refunded or disputed. Checkout amounts are set here, never by the phone.
import crypto from "node:crypto";

const DAY = 864e5;
const YEAR = 365 * DAY;
const TRIAL = 14 * DAY;
const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const STRIPE = process.env.STRIPE_API || "https://api.stripe.com/v1/"; // overridable for tests

const env = (k, d) => process.env[k] || d;
const LIFETIME = () => env("PLAN", "year") === "lifetime";
const FOREVER = Date.parse("2099-12-31T23:59:59Z");
export const TERMS_VERSION = "2026-12-10";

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
  let until = 0;
  // Lifetime: one payment opens Premium for ever. Year: each payment adds a year from the current end.
  const times = Object.values(pays).sort((a, b) => a - b);
  if (LIFETIME()) return times.length ? FOREVER : 0;
  for (const t of times) until = Math.max(until, t) + YEAR;
  return until;
}

function html(res, status, body) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Globale.tv Premium</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b1020;color:#eef2f7}main{max-width:460px;margin:0 auto;padding:28px 20px}
h1{font-size:26px;margin:8px 0 4px}.card{background:#141b2e;border:1px solid #26314d;border-radius:18px;padding:18px;margin:16px 0}.k{font-size:12px;letter-spacing:1px;color:#8b98b5;font-weight:700}
.v{font-size:20px;font-weight:700;margin:2px 0 10px;word-break:break-all}.price{font-size:44px;font-weight:800;color:#facc15}.muted{color:#9aa6c0;font-size:15px;line-height:1.5}
.camp{color:#fb923c;font-weight:700}a.btn,button{display:block;width:100%;text-align:center;background:#facc15;color:#1a1300;font-weight:800;font-size:19px;border:0;border-radius:14px;padding:16px;margin-top:14px;text-decoration:none}
ul{padding-left:20px;line-height:1.7}.ok{color:#7be3a4}a{color:#7cc4ff}.chk{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5;margin-top:12px}.chk input{width:22px;height:22px;flex:none;margin-top:2px}h2{font-size:19px;margin:22px 0 6px}p,li{line-height:1.6}</style></head><body><main>${body}</main></body></html>`);
}
function legalPage(kind) {
  const who = env("SELLER_NAME", "[Satıcı adı / şirket]"), addr = env("SELLER_ADDRESS", "[Adres]"), mail = env("SELLER_EMAIL", "[E-posta]");
  const life = LIFETIME();
  const foot = `<p class=muted>Sürüm ${TERMS_VERSION} · <a href="/legal/terms">Şartlar</a> · <a href="/legal/privacy">Gizlilik</a> · <a href="/legal/imprint">Künye</a></p>`;
  if (kind === "imprint") return `<h1>Künye</h1><div class=card><p><b>${esc(who)}</b><br>${esc(addr)}<br>E-posta: ${esc(mail)}</p></div>${foot}`;
  if (kind === "privacy") return `<h1>Gizlilik bildirimi</h1>
<p>Sorumlu: ${esc(who)}, ${esc(addr)}, ${esc(mail)}.</p>
<h2>Hangi veriler işlenir?</h2><ul><li>TV'nin MAC adresi / cihaz kimliği ve modeli: deneme süresini ve Premium lisansını bu TV'ye bağlamak için (sözleşmenin ifası).</li><li>Deneme başlangıç tarihi, ödeme tarihi ve Stripe ödeme numarası: lisansı doğrulamak, dolandırıcılığı ve iadeleri yönetmek için.</li><li>Teknik erişim kayıtları (IP adresi, zaman): güvenlik ve kötüye kullanımı önlemek için kısa süre tutulur.</li></ul>
<h2>Ödeme</h2><p>Ödemeler Stripe Payments Europe Ltd. (İrlanda) tarafından işlenir. Kart, PayPal, Apple Pay ve Google Pay bilgileri bize ulaşmaz; Stripe'ın gizlilik politikası geçerlidir.</p>
<h2>Oynatma listeleri</h2><p>Eklediğiniz oynatma listeleri ve hesap bilgileri yalnızca TV'nizde saklanır. Web panelle eklenen listeler yalnızca TV'nize aktarmak için panelde tutulur. İzlediğiniz kanallar bize gönderilmez.</p>
<h2>Haklarınız</h2><p>Bilgi alma, düzeltme, silme, işlemeyi kısıtlama, itiraz ve veri taşınabilirliği haklarına sahipsiniz; ayrıca bir veri koruma denetim makamına şikâyet edebilirsiniz. Talepler için: ${esc(mail)}. Ödeme kayıtları yasal saklama süreleri boyunca tutulur.</p>${foot}`;
  return `<h1>Kullanım ve satış şartları</h1>
<h2>1. Hizmet</h2><p>Globale.tv, kullanıcının kendi eklediği oynatma listelerini (M3U, Xtream, Stalker) oynatan bir medya oynatıcıdır. Satıcı ${esc(who)} hiçbir kanal, film, dizi, oynatma listesi ya da içerik satmaz, sunmaz, barındırmaz veya bunlara aracılık etmez. Uygulamada içerik yoktur.</p>
<h2>2. Kullanıcının sorumluluğu</h2><p>Yalnızca kullanma hakkınız olan oynatma listelerini ve yayınları ekleyebilirsiniz. Telif hakkı ve lisans kurallarına uymak tamamen kullanıcının sorumluluğundadır. Hukuka aykırı kullanım yasaktır; bu durumda lisans iade yapılmadan iptal edilebilir.</p>
<h2>3. Ücretsiz deneme</h2><p>Her TV 14 gün boyunca tüm özellikleri ücretsiz kullanır. Deneme bitince eklenmiş kanallar izlenmeye devam eder; kanal ekleme, tam ekranda kanal değiştirme, görüntü ve diğer ayarlar ile ek özellikler Premium gerektirir.</p>
<h2>4. Premium, fiyat ve ödeme</h2><p>Premium ${life ? "tek ödemeyle, satın alındığı TV için süresiz" : "tek ödemeyle, satın alındığı TV için 1 yıl"} geçerlidir. Abonelik veya otomatik yenileme yoktur. Fiyat ödeme sayfasında KDV dahil olarak gösterilir. Lisans, ödeme sayfasında gösterilen MAC adresli tek bir TV'ye bağlıdır ve başka cihaza devredilemez. "Süresiz", uygulama ve lisans sunucusu işletildiği sürece anlamına gelir.</p>
<h2>5. Cayma hakkı</h2><p>Tüketiciler normalde 14 gün içinde cayma hakkına sahiptir. Premium dijital bir hizmettir ve ödemeden hemen sonra açılır. Ödeme sayfasında hizmetin hemen başlamasını açıkça onaylayıp cayma hakkınızın bununla sona erdiğini kabul ettiğiniz için, hizmet başladıktan sonra cayma hakkı yoktur. Teknik bir sorun nedeniyle Premium açılmazsa ${esc(mail)} adresine yazın; sorun giderilemezse ödeme iade edilir.</p>
<h2>6. Sorumluluk</h2><p>Uygulama "olduğu gibi" sunulur. Üçüncü kişilere ait yayınların erişilebilirliği, kalitesi veya hukuka uygunluğu için sorumluluk kabul edilmez. Kast ve ağır ihmal ile hayata, vücuda ve sağlığa verilen zararlar için yasal sorumluluk saklıdır.</p>
<h2>7. Kötüye kullanım</h2><p>Lisans sistemini atlatma, değiştirme, ödemeyi geri çekme (chargeback) veya sahte ödeme girişimlerinde lisans iptal edilir.</p>
<h2>8. Diğer</h2><p>Alıcının mutad meskeninin bulunduğu ülkenin tüketiciyi koruyan zorunlu hükümleri saklıdır. AB çevrimiçi uyuşmazlık çözümü platformu: https://ec.europa.eu/consumers/odr. Alternatif uyuşmazlık çözüm kurulu önünde uyuşmazlık çözümüne katılma yükümlülüğümüz ve isteğimiz yoktur.</p>${foot}`;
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
    const nonce = String(url.searchParams.get("n") || "").replace(/[^0-9a-f]/gi, "").slice(0, 64);
    const lic = signed({ v: 1, mac, trialEnds: start + TRIAL, paidUntil: until, now, nonce });
    send(res, 200, {
      lic: lic.payload, sig: lic.sig, lifetime: LIFETIME(),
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
    const life = LIFETIME();
    const term = life ? "süresiz (tek ödeme)" : "1 yıl";
    const owned = until > Date.now()
      ? `<div class=ok>✓ Bu TV ${life || until >= FOREVER ? "süresiz Premium" : new Date(until).toLocaleDateString("tr-TR") + " tarihine kadar Premium. Ödersen 1 yıl daha eklenir"}.</div>` : "";
    html(res, 200, `<h1>Globale.tv Premium</h1><div class=muted>Smart TV uygulaması için Premium · ${term}</div>
<div class=card><div class=k>BU TV İÇİN</div><div class=k style="margin-top:10px">MAC ADRESİ / CİHAZ KİMLİĞİ</div><div class=v>${esc(mac)}</div>${model ? `<div class=k>CİHAZ</div><div class=v>${esc(model)}</div>` : ""}${owned}</div>
<div class=card><div class=price>${euro(priceCents())}</div><div class=muted>${life ? "Tek ödeme · bu TV'de süresiz · abonelik yok" : "1 yıl · tek ödeme · otomatik yenileme yok"}</div>${camp ? `<div class=camp>Kampanya fiyatı${env("CAMPAIGN_END", "") ? " (" + new Date(env("CAMPAIGN_END")).toLocaleDateString("tr-TR") + " tarihine kadar)" : ""}. Sonra ${euro(+env("NORMAL_PRICE_CENTS", 1999))}${life ? "" : " / yıl"}.</div>` : ""}
<ul><li>Kanal ekleme: M3U, Xtream, Stalker, web panel ve QR</li><li>Tam ekranda kanal değiştirme (▲▼, CH+/CH−, numara)</li><li>Ayarların tamamı, görüntü ayarları</li><li>Program rehberi, geri izleme, hatırlatıcılar</li><li>Çoklu ekran, QR kumanda, izleme geçmişi, yedekleme, ebeveyn kilidi</li></ul>
<p class=muted><b>Önemli:</b> Globale.tv yalnızca bir medya oynatıcıdır. Hiçbir kanal, film, dizi ya da oynatma listesi satmaz, sunmaz veya içermez. Premium yalnızca uygulamanın ek özelliklerini açar.</p>
<form method=get action="/pay/go"><input type=hidden name=id value="${esc(mac)}">${model ? `<input type=hidden name=m value="${esc(model)}">` : ""}
<label class=chk><input type=checkbox name=ok value=1 required> <span><a href="/legal/terms" target=_blank>Kullanım ve satış şartlarını</a> ve <a href="/legal/privacy" target=_blank>gizlilik bildirimini</a> okudum. Premium'un ödemeden hemen sonra bu TV'de açılmasını istiyorum; bununla <b>cayma hakkımın sona erdiğini</b> biliyorum.</span></label>
<button type=submit>Güvenli öde</button></form><div class=muted style="margin-top:10px;text-align:center">Kredi kartı · PayPal · Apple Pay · Google Pay<br>Ödeme Stripe'ın güvenli sayfasında yapılır, kart bilgisi bize gelmez.<br><a href="/legal/terms">Şartlar</a> · <a href="/legal/privacy">Gizlilik</a> · <a href="/legal/imprint">Künye</a></div></div>`);
    void q;
    return true;
  }

  // Legal pages linked from the payment page and the TV app.
  if (p === "/legal/terms" || p === "/legal/privacy" || p === "/legal/imprint") {
    html(res, 200, legalPage(p.split("/")[2]));
    return true;
  }

  if (p === "/pay/go") {
    if (!MAC.test(mac)) { html(res, 400, "<h1>Geçersiz QR kod</h1>"); return true; }
    if (url.searchParams.get("ok") !== "1") {
      res.writeHead(303, { location: "/pay?id=" + encodeURIComponent(mac) + (model ? "&m=" + encodeURIComponent(model) : ""), "cache-control": "no-store" }); res.end(); return true;
    }
    const consent = new Date().toISOString() + " terms " + TERMS_VERSION;
    const name = LIFETIME() ? "Globale.tv Premium · süresiz" : "Globale.tv Premium · 1 yıl";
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
