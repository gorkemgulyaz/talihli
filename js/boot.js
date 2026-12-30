// Talihli · açılış: oyunun ağır dosyaları (kod, görsel, font) ücretsiz CDN'den gelir, Firebase aylık 10 GB sınırı dolmaz.
// CDN 4 saniyede cevap vermezse her şey sitenin kendisinden yüklenir. Adresi tools/stamp.mjs --cdn=… yazar.
const CDN = "";
// Eski adresten (talihli.web.app) yönlendirilen oyuncunun tarayıcı kaydı adresin # kısmında gelir (sunucuya gitmez).
// Yalnızca o adresten gelirse ve bu tarayıcıda oyun yoksa alınır.
if (location.hash.startsWith("#tasi=")) {
  try {
    const from = new URL(document.referrer || "about:blank").origin;
    if (from === "https://talihli.web.app" || from === "https://talihli.firebaseapp.com" || from === "https://talihli.pages.dev" || location.hostname === "localhost") {
      const d = JSON.parse(decodeURIComponent(location.hash.slice(6)));
      if (!localStorage.getItem("talihli:v2:game")) for (const [k, v] of Object.entries(d)) if (/^talihli[.:]/.test(k) && typeof v === "string") localStorage.setItem(k, v);
    }
  } catch (e) { console.warn("Kayıt taşınamadı", e); }
  history.replaceState(null, "", location.pathname + location.search);
}
// Eski adres (talihli.web.app): Cloudflare'deki asıl adres bu ağda açılıyorsa oraya gönderir, kaydı da taşır.
// pages.dev Türkiye'de bazı ağlarda engelli; açılmıyorsa oyun burada açılır, kimse hata sayfası görmez.
const ANA = "https://talihli.pages.dev";
const ESKI = /^talihli\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
async function anaAdres() {
  if (!ESKI) return false;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 3500);
  let acik = false;
  try { await fetch(`${ANA}/version.json?t=${Date.now()}`, { mode: "no-cors", cache: "no-store", credentials: "omit", signal: stop.signal }); acik = true; } catch (e) { /* bu ağda kapalı */ }
  clearTimeout(t);
  if (!acik) return false;
  const d = {};
  let n = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (/^talihli[.:]/.test(k) && !/:yedek$/.test(k)) { d[k] = localStorage.getItem(k); n++; }
    }
  } catch (e) { n = 0; }
  location.replace(`${ANA}/${location.search}${n ? "#tasi=" + encodeURIComponent(JSON.stringify(d)) : ""}`);
  return true;
}
async function boot() {
  if (await anaAdres()) return;
  let ok = false;
  if (CDN) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);
    try { ok = (await fetch(`${CDN}/ok.json?t=${Date.now()}`, { signal: stop.signal, credentials: "omit" })).ok; } catch (e) { /* CDN yok */ }
    clearTimeout(t);
  }
  window.TALIHLI_CDN = ok ? CDN : "";
  const local = () => { window.TALIHLI_CDN = ""; return import("./app.js?v=202612301049"); };
  if (!ok) return local();
  return import(`${CDN}/js/app.js${new URL(import.meta.url).search}`).catch((e) => { console.warn("CDN açılmadı", e); return local(); });
}
boot();
