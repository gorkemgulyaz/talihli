// Talihli · kayıt, hesap, çerez izni ve ölçüm (v0.1)
import { firebaseConfig } from "./firebase-config.js?v=202612301049";
import { isValidState } from "./engine.js?v=202612301049";
import { GA_ID } from "./analytics-config.js?v=202612301049";

const LS_GAME = "talihli:v2:game";
const LS_CONSENT = "talihli:v1:consent"; // "granted" | "denied"

let fb = null;          // Firebase modülü (yalnızca yapılandırma varsa yüklenir)
let uid = null;
let guest = true;       // misafirin oyunu yalnızca tarayıcıda; buluta Google'la girenlerinki yazılır (Firestore günlük yazma sınırı)
let saveTimer = null;
let pendingState = null;
let hold = false;       // Google'a geçişte oyuncu hangi oyunu tutacağını seçene kadar bulut kaydı durur
let pendingUid = null;  // seçimden sonra kullanılacak hesap
const listeners = new Set();

export const hasCloud = () => Boolean(firebaseConfig);

// ---------- Yerel kayıt ----------
function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* gizli sekme vb. */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* yok say */ } }

export function loadLocal() {
  try {
    const s = JSON.parse(lsGet(LS_GAME));
    return isValidState(s) ? s : null;
  } catch { return null; }
}
function saveLocal(s) { lsSet(LS_GAME, JSON.stringify(s)); }
export function clearLocal() { lsDel(LS_GAME); }

// ---------- Hesap ----------
export function onAccount(cb) { listeners.add(cb); return () => listeners.delete(cb); }
function emit(info) { listeners.forEach((cb) => cb(info)); }

export async function initCloud() {
  if (!hasCloud()) { emit({ mode: "local" }); return { mode: "local" }; }
  fb = await import("./vendor/fb.js?v=202612301049");
  fb.initFirebase(firebaseConfig);
  fb.onUser((u) => {
    if (!hold) { uid = u ? u.uid : null; guest = !u || u.isAnonymous; }
    emit({ mode: "cloud", user: u ? { uid: u.uid, anonymous: u.isAnonymous, email: u.email, name: u.displayName } : null });
  });
  const user = await fb.ensureUser();
  uid = user.uid; guest = user.isAnonymous;
  if (consent() === "granted") enableTracking();
  return { mode: "cloud", user };
}

export async function loadGame() {
  if (fb && uid) {
    try {
      const g = await fb.loadGame(uid);
      if (isValidState(g)) return g;
    } catch (e) { console.warn("Bulut kaydı okunamadı", e); }
  }
  return loadLocal();
}

// Açılış: bulut ve tarayıcı kaydı birlikte. Aynı oyunsa (aynı başlangıç) daha ileride olan sessizce seçilir;
// farklı oyunlarsa ask:true döner ve oyuncuya sorulur (Görkem 15 Ara).
export async function loadBoth() {
  let cloud = null;
  const local = loadLocal();
  // Eski misafir kayıtları için: tarayıcıda oyun yoksa buluttaki okunur
  if (fb && uid && !(guest && local)) {
    try { const g = await fb.loadGame(uid); if (isValidState(g)) cloud = g; }
    catch (e) { console.warn("Bulut kaydı okunamadı", e); if (!guest) hold = true; } // okunamayan kaydın üstüne bu oturumda yazılmaz
  }
  if (!cloud || !local) return { game: cloud || local, cloud, local };
  if (cloud.startedAt === local.startedAt) return { game: (local.day || 0) > (cloud.day || 0) ? local : cloud, cloud, local };
  return { game: null, cloud, local, ask: true };
}
// Seçilen kayıt etkin olur ve buluta yazılır; seçilmeyen yedek olarak tarayıcıda kalır
export function keepChoice(chosen, other) {
  try { if (other) lsSet(LS_GAME + ":yedek", JSON.stringify(other)); } catch (e) { /* yer yok */ }
  saveGame(chosen, { now: true });
}

// ---------- Haftalık sıralama ----------
export const canBoard = () => Boolean(fb && uid && fb.submitScore);
export async function submitScore(seed, entry) {
  if (!canBoard()) throw new Error("bulut yok");
  await fb.submitScore(seed, uid, entry);
}
export async function topScores(seed, n = 50) { return canBoard() ? fb.topScores(seed, n) : []; }
export async function myScore(seed) { return canBoard() ? fb.myScore(seed, uid) : null; }
export async function removeScore(seed) { if (canBoard()) await fb.removeScore(seed, uid); }
export const myUid = () => uid;

export function saveGame(s, { now = false } = {}) {
  saveLocal(s);
  if (!fb || !uid || hold || guest) return Promise.resolve(false);
  pendingState = s;
  clearTimeout(saveTimer);
  const flush = async () => {
    clearTimeout(saveTimer);
    const st = pendingState; pendingState = null;
    if (!st) return false;
    lastCloud = Date.now();
    try { await fb.saveGame(uid, JSON.parse(JSON.stringify(st))); return true; }
    catch (e) { console.warn("Bulut kaydı yazılamadı", e); return false; }
  };
  // Tarayıcıya her seferinde, buluta en çok dakikada bir (Firestore ücretsiz günlük yazma sınırı); sekme gizlenince hemen.
  flushNow = flush;
  if (now) return flush();
  saveTimer = setTimeout(flush, Math.max(4000, CLOUD_MS - (Date.now() - lastCloud)));
  return Promise.resolve(true);
}
const CLOUD_MS = 60000;
let lastCloud = 0, flushNow = null;
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && pendingState && flushNow && !hold) flushNow(); });

// Misafiri Google'a bağlar. Google hesabı daha önce kullanılmışsa o hesaba geçilir ve
// o hesapta kayıtlı oyun da döner (cloud); oyuncu seçene kadar hiçbir şey üstüne yazılmaz.
export async function linkGoogle() {
  if (!fb) return null;
  hold = true;
  let res;
  try { res = await fb.linkGoogle(); }
  catch (e) { hold = false; throw e; }
  let cloud = null, unread = false;
  if (res.switched) {
    try { const g = await fb.loadGame(res.user.uid); if (isValidState(g)) cloud = g; }
    catch (e) { console.warn("Hesaptaki kayıt okunamadı", e); unread = true; }
  }
  if (cloud) pendingUid = res.user.uid;
  else { uid = res.user.uid; guest = false; hold = unread; } // hesaptaki okunamadıysa üstüne yazılmaz, sayfa yenilenince yeniden denenir
  track("login", { method: "google" });
  const u = res.user;
  emit({ mode: "cloud", user: { uid: u.uid, anonymous: u.isAnonymous, email: u.email, name: u.displayName } });
  return { ...res, cloud };
}

// Geçişte seçim: keep=true bu cihazdaki oyunu hesaba yazar; false hesaptakini açar (sayfa yenilenir).
export function chooseAccountGame(keep, s) {
  if (!hold) return;
  uid = pendingUid; pendingUid = null; guest = false; hold = false;
  if (keep && s) saveGame(s, { now: true });
  else if (!keep) clearLocal();
}

export async function logout() {
  if (!fb) return;
  await fb.logout();
  clearLocal();
  await fb.ensureUser();
}

export async function deleteAccount() {
  clearTimeout(saveTimer); pendingState = null;
  clearLocal();
  if (!fb) return;
  await fb.deleteAccount();
  await fb.ensureUser();
}

// ---------- Çerez izni ve ölçüm ----------
export function consent() { return lsGet(LS_CONSENT); }
export function setConsent(v) {
  lsSet(LS_CONSENT, v);
  if (v === "granted") enableTracking();
  else if (v === "denied") { disableTracking(); clearAnalyticsCookies(); }
}
// Ölçüm iki yoldan biriyle çalışır: Firebase Analytics (firebaseConfig.measurementId) ya da doğrudan gtag (GA_ID).
// İkisi de izin verilmeden yüklenmez. Google Consent Mode v2: varsayılan her şey "denied"; izinle yalnızca analytics_storage açılır.
let gtagReady = false;
function gtag() { (window.dataLayer = window.dataLayer || []).push(arguments); }
const gaId = () => (firebaseConfig && firebaseConfig.measurementId) || GA_ID;
async function enableTracking() {
  if (fb && firebaseConfig?.measurementId) {
    try { await fb.enableAnalytics(); } catch (e) { console.warn("Analytics başlatılamadı", e); }
    return;
  }
  if (!GA_ID || !/^G-[A-Z0-9]{4,}$/.test(GA_ID)) return;
  delete window[`ga-disable-${GA_ID}`];
  if (gtagReady) { gtag("consent", "update", { analytics_storage: "granted" }); return; }
  gtagReady = true;
  window.gtag = gtag;
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  gtag("consent", "update", { analytics_storage: "granted" });
  gtag("set", "ads_data_redaction", true);
  gtag("js", new Date());
  gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const sc = document.createElement("script");
  sc.async = true;
  sc.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  sc.onerror = () => console.warn("Analytics yüklenemedi (reklam engelleyici olabilir)");
  document.head.appendChild(sc);
}
function disableTracking() {
  if (fb && firebaseConfig?.measurementId && fb.disableAnalytics) fb.disableAnalytics();
  if (gtagReady) gtag("consent", "update", { analytics_storage: "denied" });
  if (gaId()) window[`ga-disable-${gaId()}`] = true;
}
function clearAnalyticsCookies() {
  // İzin geri alınınca _ga çerezlerini sil; Analytics bir sonraki açılışta yüklenmez.
  const host = location.hostname;
  document.cookie.split(";").map((c) => c.trim().split("=")[0])
    .filter((n) => n === "_ga" || n.startsWith("_ga_"))
    .forEach((n) => {
      for (const d of [host, "." + host]) document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`;
      document.cookie = `${n}=; Max-Age=0; path=/`;
    });
}
export function track(name, params = {}) {
  if (consent() !== "granted") return;
  if (fb && firebaseConfig?.measurementId) fb.track(name, params);
  else if (gtagReady) gtag("event", name, params);
}
// Hesap altyapısı yoksa da izinli kullanıcı için ölçüm başlasın
if (!firebaseConfig && consent() === "granted") enableTracking();
