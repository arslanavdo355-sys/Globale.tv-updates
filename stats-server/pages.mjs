// HTML helpers for the phone pages (payment, legal pages: terms, privacy, imprint).
// Languages: Turkish, German, English. Chosen by ?l=tr|de|en (the TV app sends its interface language
// in the QR link), otherwise by the phone's Accept-Language, otherwise English.
export const TERMS_VERSION = "2026-12-10b";
const env = (k, d) => process.env[k] || d;
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const euro = (c) => (c / 100).toFixed(2).replace(".", ",") + " €";
export const LANGS = ["tr", "de", "en"];

/** Page language from ?l= or the Accept-Language header. */
export function pickLang(url, req) {
  const q = String(url.searchParams.get("l") || "").toLowerCase().slice(0, 2);
  if (LANGS.includes(q)) return q;
  const al = String(req?.headers?.["accept-language"] || "").toLowerCase();
  for (const part of al.split(",")) { const l = part.trim().slice(0, 2); if (LANGS.includes(l)) return l; }
  return "en";
}

// Pages carry a strict Content-Security-Policy: no scripts, no foreign frames, forms only to this server.
const SEC = {
  "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY",
  "strict-transport-security": "max-age=31536000",
};
export function html(res, status, body, lang = "tr", title = "Globale.tv") {
  res.writeHead(status, SEC);
  res.end(`<!doctype html><html lang="${LANGS.includes(lang) ? lang : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b1020;color:#eef2f7}main{max-width:460px;margin:0 auto;padding:28px 20px}
h1{font-size:26px;margin:8px 0 4px}.card{background:#141b2e;border:1px solid #26314d;border-radius:18px;padding:18px;margin:16px 0}.k{font-size:12px;letter-spacing:1px;color:#8b98b5;font-weight:700}
.v{font-size:20px;font-weight:700;margin:2px 0 10px;word-break:break-all}.price{font-size:44px;font-weight:800;color:#facc15}.muted{color:#9aa6c0;font-size:15px;line-height:1.5}
.badge{display:inline-block;background:linear-gradient(135deg,#86efac,#22c55e);color:#04210f;font-weight:800;border-radius:999px;padding:4px 12px;font-size:13px;letter-spacing:.5px}
a.btn,button{display:block;width:100%;text-align:center;background:#facc15;color:#1a1300;font-weight:800;font-size:19px;border:0;border-radius:14px;padding:16px;margin-top:14px;text-decoration:none}
ul{padding-left:20px;line-height:1.7}.ok{color:#7be3a4}.warn{color:#fb923c;font-weight:700}a{color:#7cc4ff}.chk{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5;margin-top:12px}.chk input{width:22px;height:22px;flex:none;margin-top:2px}h2{font-size:19px;margin:22px 0 6px}p,li{line-height:1.6}
.langs{float:right;font-size:14px}.langs a{margin-left:8px}.langs b{margin-left:8px}</style></head><body><main>${body}</main></body></html>`);
}

/** Small language switcher for a page path. */
export function langLinks(path, lang, extra = "") {
  return `<div class=langs>${LANGS.map((l) => (l === lang ? `<b>${l.toUpperCase()}</b>` : `<a href="${path}?l=${l}${extra}">${l.toUpperCase()}</a>`)).join("")}</div>`;
}

// ---------- Legal texts ----------
const L = {
  tr: {
    terms: "Kullanım ve satış şartları", privacy: "Gizlilik bildirimi", imprint: "Künye", version: "Sürüm", mail: "E-posta",
    privacyBody: (who, addr, mail) => `<p>Sorumlu: ${who}, ${addr}, ${mail}.</p>
<h2>Hangi veriler işlenir?</h2><ul><li>Cihaz kimliği (TV'de MAC adresi), model ve uygulama sürümü: lisansı cihaza bağlamak ve uygulamanın kaç cihazda kullanıldığını saymak için (sözleşmenin ifası, meşru menfaat).</li><li>İlk ve son açılış tarihi: aktif kullanıcı sayısı için.</li><li>Premium satın alındıysa ödeme tarihi, tutarı ve Stripe ödeme numarası: lisansı doğrulamak, iade ve dolandırıcılığı yönetmek ve yasal saklama yükümlülükleri için.</li><li>Teknik erişim kayıtları (IP adresi, zaman): güvenlik ve kötüye kullanımı önlemek için kısa süre tutulur.</li></ul>
<h2>Ödeme</h2><p>Premium satışı başladığında ödemeler Stripe Payments Europe Ltd. (İrlanda) tarafından işlenir. Kart, PayPal, Apple Pay ve Google Pay bilgileri bize ulaşmaz ve sunucumuzda saklanmaz.</p>
<h2>Oynatma listeleri</h2><p>Eklediğiniz oynatma listeleri ve hesap bilgileri yalnızca cihazınızda saklanır. Web panelle eklenen listeler yalnızca cihazınıza aktarmak için panelde tutulur. İzlediğiniz kanallar bize gönderilmez. Reklam veya izleme (tracking) yoktur, veriler satılmaz.</p>
<h2>Silme</h2><p>Uygulamayı TV'den kaldırdığınızda cihazdaki tüm veriler silinir. Sunucudaki cihaz kaydının silinmesi için ${mail} adresine cihaz kimliğinizle yazın.</p>
<h2>Haklarınız</h2><p>Bilgi alma, düzeltme, silme, işlemeyi kısıtlama, itiraz ve veri taşınabilirliği haklarına sahipsiniz; ayrıca bir veri koruma denetim makamına şikâyet edebilirsiniz. Ödeme kayıtları yasal saklama süreleri boyunca tutulur.</p>`,
    termsBody: (who, mail) => `<h2>1. Hizmet</h2><p>Globale.tv, kullanıcının kendi eklediği oynatma listelerini (M3U, Xtream, Stalker) oynatan bir medya oynatıcıdır. Satıcı ${who} hiçbir kanal, film, dizi, oynatma listesi ya da içerik satmaz, sunmaz, barındırmaz veya bunlara aracılık etmez. Uygulamada içerik yoktur.</p>
<h2>2. Kullanıcının sorumluluğu</h2><p>Yalnızca kullanma hakkınız olan oynatma listelerini ve yayınları ekleyebilirsiniz. Telif hakkı ve lisans kurallarına uymak kullanıcının sorumluluğundadır. Hukuka aykırı kullanım yasaktır.</p>
<h2>3. Şu an ücretsiz</h2><p>Tanıtım döneminde uygulamanın tüm özellikleri ücretsiz ve süre sınırı olmadan kullanılabilir. Deneme süresi, otomatik ücret veya abonelik yoktur.</p>
<h2>4. İleride Premium</h2><p>İleride gelişmiş özellikler (ör. tam ekranda hızlı kanal değiştirme, sınırsız liste, gelişmiş EPG, çoklu ekran, temalar ve gelişmiş ayarlar) isteğe bağlı Premium kapsamına geçebilir ve ücretsiz kullanıcılar için kapanabilir. Temel oynatma özellikleri (canlı TV, film ve dizi, bir oynatma listesi, temel EPG, favoriler, arama) her zaman ücretsiz kalır. Premium, tek seferlik küçük bir ödemeyle (9,99 €, KDV dahil) satın alındığı cihaz için ömür boyu açılır; abonelik ve otomatik yenileme yoktur. Bu değişiklik başlamadan önce uygulamada duyurulur. Hiçbir zaman otomatik ödeme alınmaz.</p>
<h2>5. Cayma hakkı (Premium satışı başladığında)</h2><p>Tüketiciler normalde 14 gün içinde cayma hakkına sahiptir. Premium dijital bir hizmettir ve ödemeden hemen sonra açılır; ödeme sayfasında hizmetin hemen başlamasını açıkça onaylarsanız cayma hakkı sona erer. Premium teknik bir sorun nedeniyle açılmazsa ${mail} adresine yazın; sorun giderilemezse ödeme iade edilir.</p>
<h2>6. Sorumluluk</h2><p>Uygulama "olduğu gibi" sunulur. Üçüncü kişilere ait yayınların erişilebilirliği, kalitesi veya hukuka uygunluğu için sorumluluk kabul edilmez. Kast ve ağır ihmal ile hayata, vücuda ve sağlığa verilen zararlar için yasal sorumluluk saklıdır.</p>
<h2>7. Diğer</h2><p>Kullanıcının mutad meskeninin bulunduğu ülkenin tüketiciyi koruyan zorunlu hükümleri saklıdır. Alternatif uyuşmazlık çözüm kurulu önünde uyuşmazlık çözümüne katılma yükümlülüğümüz ve isteğimiz yoktur.</p>`,
  },
  de: {
    terms: "Nutzungs- und Verkaufsbedingungen", privacy: "Datenschutzerklärung", imprint: "Impressum", version: "Version", mail: "E-Mail",
    privacyBody: (who, addr, mail) => `<p>Verantwortlich: ${who}, ${addr}, ${mail}.</p>
<h2>Welche Daten werden verarbeitet?</h2><ul><li>Gerätekennung (beim Fernseher die MAC-Adresse), Modell und App-Version: um die Lizenz an das Gerät zu binden und zu zählen, auf wie vielen Geräten die App läuft (Vertragserfüllung, berechtigtes Interesse).</li><li>Datum des ersten und letzten Starts: für die Zahl aktiver Nutzer.</li><li>Bei einem Premium-Kauf Zahlungsdatum, Betrag und Stripe-Zahlungsnummer: zur Prüfung der Lizenz, für Erstattungen, Betrugsabwehr und gesetzliche Aufbewahrungspflichten.</li><li>Technische Zugriffsprotokolle (IP-Adresse, Zeit): kurzzeitig, für Sicherheit und Missbrauchsabwehr.</li></ul>
<h2>Zahlung</h2><p>Sobald Premium verkauft wird, werden Zahlungen von Stripe Payments Europe Ltd. (Irland) abgewickelt. Karten-, PayPal-, Apple-Pay- und Google-Pay-Daten erreichen uns nicht und werden nicht auf unserem Server gespeichert.</p>
<h2>Playlists</h2><p>Deine Playlists und Zugangsdaten bleiben nur auf deinem Gerät. Über das Web-Panel hinzugefügte Listen werden nur zur Übertragung auf dein Gerät im Panel gehalten. Was du ansiehst, wird nicht an uns gesendet. Keine Werbung, kein Tracking, kein Verkauf von Daten.</p>
<h2>Löschung</h2><p>Wenn du die App vom Fernseher entfernst, werden alle Daten auf dem Gerät gelöscht. Für die Löschung des Geräteeintrags auf dem Server schreibe mit deiner Gerätekennung an ${mail}.</p>
<h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Widerspruch und Datenübertragbarkeit sowie das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Zahlungsdaten werden für die gesetzlichen Aufbewahrungsfristen gespeichert.</p>`,
    termsBody: (who, mail) => `<h2>1. Leistung</h2><p>Globale.tv ist ein Mediaplayer, der vom Nutzer selbst hinzugefügte Playlists (M3U, Xtream, Stalker) abspielt. Der Anbieter ${who} verkauft, liefert, hostet oder vermittelt keine Sender, Filme, Serien, Playlists oder sonstigen Inhalte. Die App enthält keine Inhalte.</p>
<h2>2. Verantwortung des Nutzers</h2><p>Füge nur Playlists und Streams hinzu, die du rechtmäßig nutzen darfst. Die Einhaltung von Urheber- und Lizenzrechten liegt in der Verantwortung des Nutzers. Rechtswidrige Nutzung ist untersagt.</p>
<h2>3. Derzeit kostenlos</h2><p>In der Einführungsphase sind alle Funktionen der App kostenlos und ohne Zeitlimit nutzbar. Es gibt keine Testphase, keine automatische Abbuchung und kein Abo.</p>
<h2>4. Später Premium</h2><p>Später können erweiterte Funktionen (z. B. schnelles Umschalten im Vollbild, unbegrenzte Playlists, erweiterter EPG, Mehrfachbild, Themes und erweiterte Einstellungen) Teil eines optionalen Premiums werden und für kostenlose Nutzer gesperrt sein. Die Grundfunktionen (Live-TV, Filme und Serien, eine Playlist, einfacher EPG, Favoriten, Suche) bleiben immer kostenlos. Premium wird mit einer kleinen Einmalzahlung (9,99 € inkl. MwSt.) für das Gerät, auf dem es gekauft wurde, auf Lebenszeit freigeschaltet; kein Abo, keine automatische Verlängerung. Diese Änderung wird vorher in der App angekündigt. Es wird nie automatisch abgebucht.</p>
<h2>5. Widerrufsrecht (sobald Premium verkauft wird)</h2><p>Verbraucher haben grundsätzlich ein 14-tägiges Widerrufsrecht. Premium ist eine digitale Leistung, die sofort nach der Zahlung beginnt; stimmst du auf der Zahlungsseite ausdrücklich dem sofortigen Beginn zu, erlischt das Widerrufsrecht. Wird Premium wegen eines technischen Fehlers nicht freigeschaltet, schreibe an ${mail}; lässt sich der Fehler nicht beheben, wird die Zahlung erstattet.</p>
<h2>6. Haftung</h2><p>Die App wird „wie besehen“ bereitgestellt. Für Verfügbarkeit, Qualität oder Rechtmäßigkeit von Streams Dritter wird keine Haftung übernommen. Die gesetzliche Haftung für Vorsatz, grobe Fahrlässigkeit sowie Schäden an Leben, Körper und Gesundheit bleibt unberührt.</p>
<h2>7. Sonstiges</h2><p>Zwingende Verbraucherschutzvorschriften des Landes, in dem der Nutzer seinen gewöhnlichen Aufenthalt hat, bleiben unberührt. Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>`,
  },
  en: {
    terms: "Terms of use and sale", privacy: "Privacy notice", imprint: "Imprint", version: "Version", mail: "Email",
    privacyBody: (who, addr, mail) => `<p>Controller: ${who}, ${addr}, ${mail}.</p>
<h2>What data is processed?</h2><ul><li>Device ID (on TVs the MAC address), model and app version: to tie the licence to the device and to count on how many devices the app is used (performance of contract, legitimate interest).</li><li>Date of first and last start: to count active users.</li><li>If Premium is bought: payment date, amount and Stripe payment number, to verify the licence, handle refunds and fraud, and meet legal retention duties.</li><li>Technical access logs (IP address, time): kept briefly for security and abuse prevention.</li></ul>
<h2>Payment</h2><p>Once Premium is on sale, payments are processed by Stripe Payments Europe Ltd. (Ireland). Card, PayPal, Apple Pay and Google Pay details never reach us and are not stored on our server.</p>
<h2>Playlists</h2><p>Your playlists and login details stay on your device only. Lists added through the web panel are kept there only to transfer them to your device. What you watch is not sent to us. No ads, no tracking, no sale of data.</p>
<h2>Deletion</h2><p>Removing the app from the TV deletes all data on the device. To delete the device record on the server, write to ${mail} with your device ID.</p>
<h2>Your rights</h2><p>You have the right of access, rectification, erasure, restriction, objection and data portability, and the right to complain to a data protection authority. Payment records are kept for the legal retention periods.</p>`,
    termsBody: (who, mail) => `<h2>1. Service</h2><p>Globale.tv is a media player that plays playlists the user adds (M3U, Xtream, Stalker). The provider ${who} does not sell, provide, host or broker any channels, films, series, playlists or other content. The app contains no content.</p>
<h2>2. User responsibility</h2><p>Only add playlists and streams you are legally allowed to use. Respecting copyright and licences is the user's responsibility. Unlawful use is prohibited.</p>
<h2>3. Free for now</h2><p>During the launch phase, every feature of the app is free to use without a time limit. There is no trial period, no automatic charge and no subscription.</p>
<h2>4. Premium later</h2><p>Later, advanced features (e.g. fast zapping in full screen, unlimited playlists, advanced EPG, multi-screen, themes and advanced settings) may become part of an optional Premium and be locked for free users. The basic features (live TV, films and series, one playlist, basic EPG, favourites, search) always stay free. Premium unlocks with a small one-time payment (9.99 €, VAT included) for life on the device it was bought for; no subscription, no automatic renewal. This change will be announced in the app beforehand. Nothing is ever charged automatically.</p>
<h2>5. Right of withdrawal (once Premium is on sale)</h2><p>Consumers normally have a 14-day right of withdrawal. Premium is a digital service that starts right after payment; if you expressly agree to the immediate start on the payment page, the right of withdrawal ends. If Premium does not unlock because of a technical problem, write to ${mail}; if it cannot be fixed, the payment is refunded.</p>
<h2>6. Liability</h2><p>The app is provided "as is". No liability is accepted for the availability, quality or lawfulness of third-party streams. Statutory liability for intent, gross negligence and injury to life, body or health remains unaffected.</p>
<h2>7. Other</h2><p>Mandatory consumer protection rules of the user's country of habitual residence remain unaffected. We are neither willing nor obliged to take part in dispute resolution before a consumer arbitration board.</p>`,
  },
};

export function legalPage(kind, lang = "tr") {
  const t = L[lang] || L.en;
  const who = esc(env("SELLER_NAME", "[Name / company]")), addr = esc(env("SELLER_ADDRESS", "[Address]")), mail = esc(env("SELLER_EMAIL", "[Email]"));
  const q = "?l=" + lang;
  const head = (title, path) => `${langLinks(path, lang)}<h1>${title}</h1>`;
  const foot = `<p class=muted>${t.version} ${TERMS_VERSION} · <a href="/legal/terms${q}">${t.terms}</a> · <a href="/legal/privacy${q}">${t.privacy}</a> · <a href="/legal/imprint${q}">${t.imprint}</a></p>`;
  if (kind === "imprint") return head(t.imprint, "/legal/imprint") + `<div class=card><p><b>${who}</b><br>${addr}<br>${t.mail}: ${mail}</p></div>${foot}`;
  if (kind === "privacy") return head(t.privacy, "/legal/privacy") + t.privacyBody(who, addr, mail) + foot;
  return head(t.terms, "/legal/terms") + t.termsBody(who, mail) + foot;
}
export function legalTitle(kind, lang) { const t = L[lang] || L.en; return "Globale.tv · " + (t[kind] || t.terms); }
