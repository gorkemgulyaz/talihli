// Talihli v2 · uygulama: izometrik İstanbul haritası, çekmece paneli, alt menü
import { CATEGORIES, SPEND_CATS, ITEMS, SAVINGS, SAVE_STEPS, DATA_DATE, JACKPOT, MACRO, SIM, MAX_YEARS, TAX, JOB, PARTNER, GECIM, ADVISOR, CHILD, BUILD, RACE, INVEST_SEGS, RESALE, VENTURE_RISK, jackpotTax } from "./data.js?v=202612301049";
import {
  buildMarket, newGame, weeklySeed, stepDay, quotes, summary, buyItem, sellHome, buySaving, sellSaving,
  itemPrice, homeRent, savePrice, fmtTL, fmtTL2, fmtNum, fmtShort, fmtGameDate, dayToDate, monthName, getItem,
  migrate, setLive, setMainHome, livingIn, basePrice, sellVehicle, ownedVehicles, vehicleValue, galleryValue, hasLook,
  endDay, canContinue, continueGame, yearOfDay, bizMonthly, bizValue, sellBiz, monthIndex,
  ownedGoods, goodsUnitValue, sellGoods, resaleRate, horseValue, sellHorse, ralliValue, homeUnitValue, homeFloor, bizBaseShare, livingCosts, GIDER_LABELS,
} from "./engine.js?v=202612301049";
import { maybeStart, resolve as evResolve, tick as evTick, scenario, scenarioPrice, sellVenture, EVENT_WAIT } from "./events.js?v=202612301049";
import { horseState, addHorses, raceDaily, nextRaceFor, nextBig, ageSet } from "./races.js?v=202612301049";
import { ralliState, addRalliCar, ralliDaily, nextRalli, ralliGider, sellRalliCar } from "./ralli.js?v=202612301049";
import { RALLI } from "./data.js?v=202612301049";
import { KREDI, VERGI } from "./data.js?v=202612301049";
import { finansState, takeLoan, buyHomeWithLoan, closeLoan, kredLimit, kredRate, annuity, ltvFor, activeLoans, debt, vergiYuku, emlakYillik, daskPrim, VERGI_LABELS } from "./finans.js?v=202612301049";
import { BADGES, checkBadges, badgeCount } from "./badges.js?v=202612301049";
import { lifeState, applyTax, quitJob, endPartner, setAdvisor, applyAdoption, buildHouse, startCharity, lifeDaily, lifeMonthly, salaryNow } from "./life.js?v=202612301049";
import * as sfx from "./audio.js?v=202612301049";
import { PLACES, PLACE_AT, HOME_PARCELS, districtAt } from "./city.js?v=202612301049";
import { createCity, PERF } from "./iso.js?v=202612301049";
import { icon, shape } from "./icons.js?v=202612301049";
import * as store from "./store.js?v=202612301049";
import { drawReceipt, canvasToBlob } from "./receipt.js?v=202612301049";

// ---------- Ayarlar ----------
const DAY_MS = 30000;                // 1× hızda bir oyun günü 30 sn
// Sitenin kök adresi; GitHub Pages gibi alt klasörden sunulsa da doğru link üretir
const KOK = location.origin + location.pathname.replace(/[^/]*$/, "");
const SITE = location.protocol === "https:" && !/claude/.test(location.host) ? KOK.replace(/^https:\/\//, "").replace(/\/$/, "") : "gorkemgulyaz.github.io/talihli";
const DOCK_ICONS = { spend: "bag", invest: "chart", own: "home", give: "heart", fis: "receipt" };

// ---------- Durum ----------
let S = null, M = null;
let speed = 1, acc = 0, lastT = 0;
let view = null;           // { kind: "tab", tab, seg? } | { kind: "place", id } | { kind: "parcel", id, idx }
let investSeg = "piyasa";  // Yatırım sekmesinde son açılan bölüm
let monthSnap = null, skipMonths = false;
let city = null;
const filt = { cat: null, group: "hepsi", brand: "hepsi", q: "", sort: "asc", afford: false };
const SPEND = ITEMS.filter((i) => i.type === "spend");
const SHOP = SPEND.filter((i) => i.look !== "at" && i.look !== "ralli");   // Harca vitrini: tüketim ve eşya (tay ve ralli aracı Yatırım › Yarış'ta)
const RALLI_ITEMS = SPEND.filter((i) => i.look === "ralli");
const TAYS = SPEND.filter((i) => i.look === "at");
const BIZ = ITEMS.filter((i) => i.type === "biz");
const HOMES = ITEMS.filter((i) => i.type === "home" && !i.built);
const shown = { cash: 0 };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = () => matchMedia("(max-width: 760px)").matches;
export const BUILD_ID = "202612301049"; // tools/stamp.mjs yayında sürüm yazar
const PREVIEW = window.TALIHLI_PREVIEW === true; // önizleme kopyası: hesap kapalı, kaydet bandı yine görünür

// ---------- Başlat ----------
async function init() {
  $("#dataDate").textContent = DATA_DATE;
  for (const box of $$("[data-shapes]")) box.innerHTML = box.dataset.shapes.split(",").map((p) => { const [n, c] = p.split(":"); return shape(n, c); }).join("");
  setupSpeed();
  setupDock();
  setupDrawer();
  setupMapControls();
  setupSheet();
  setupModals();
  setupConsent();
  $("#panel").addEventListener("click", onPanelClick);
  $("#panel").addEventListener("toggle", (e) => { const d = e.target; if (d && d.dataset && d.dataset.dokum) { if (d.open) openDok.add(d.dataset.dokum); else openDok.delete(d.dataset.dokum); } }, true);
  $("#panel").addEventListener("keydown", (e) => {
    if (!e.target.classList.contains("qty")) return;
    if (e.key === "Enter") { e.preventDefault(); const r = e.target.closest("[data-row]"), b = r && ($("[data-act=save][data-own]", r) || $("[data-act=buy]", r)); if (b && !b.disabled) b.click(); }
    if (e.key !== "Escape") e.stopPropagation();
  });
  $("#panel").addEventListener("input", (e) => { if (e.target.classList.contains("qty")) { onQtyInput(e.target); return; } if (e.target.id === "search") { filt.q = e.target.value; renderList(); } });
  $("#finishBtn").addEventListener("click", () => (S && S.finished && canContinue(S) ? resume() : finish(true)));
  $("#accountBtn").addEventListener("click", openAccount);
  $("#evCard").addEventListener("click", onEventClick);
  $("#gBannerGo").addEventListener("click", onLinkGoogle);
  $("#gBannerLater").addEventListener("click", () => { try { localStorage.setItem("talihli.kaydetSonra", String(monthIndex(S ? S.day : 0))); } catch (e) { /* depolama kapalı */ } checkSaveBanner(); });
  $("#hudMore").addEventListener("click", () => { const h = $("#hudCash"); const on = !h.classList.contains("is-open"); h.classList.toggle("is-open", on); $("#hudMore").setAttribute("aria-expanded", String(on)); });
  store.onAccount(renderAccountChip);
  renderAccountChip({ mode: store.hasCloud() ? "cloud" : "local" });
  document.addEventListener("click", onTipClick);
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", () => { lastT = performance.now(); });

  city = createCity({
    canvas: $("#city"),
    getState: () => S,
    onPick: (tg) => { if (tg) openTarget(tg, { fromMap: true }); else if (isMobile()) closeDrawer(); },
    onHover: showTip,
    hudTarget: () => {
      const c = $("#city").getBoundingClientRect(), h = $("#cash").getBoundingClientRect();
      return { x: h.left - c.left + Math.min(60, h.width / 2), y: h.top - c.top + h.height / 2 };
    },
  });
  new ResizeObserver(() => city.resize()).observe($("#city"));
  city.ready.then(() => $("#mapWrap").classList.add("is-ready"));

  try { await store.initCloud(); } catch (e) { console.warn("Hesap altyapısı başlatılamadı", e); }
  const both = await store.loadBoth();
  let saved = both.game;
  if (both.ask) saved = await askSaveChoice(both.cloud, both.local);
  // Meydan okuma linki: ?meydan=<senaryo>&kim=<ad> aynı senaryoyu açar
  const prm = new URLSearchParams(location.search);
  const dare = /^[0-9]{4}-W[0-9]{2}$/.test(prm.get("meydan") || "") ? prm.get("meydan") : null;
  const dareBy = (prm.get("kim") || "").replace(/[<>"]/g, "").slice(0, 22);
  const seed = dare || weeklySeed();
  $("#introSeed").textContent = dare ? `${dareBy || "Bir arkadaşın"} seni ${seed} senaryosuna çağırdı: aynı yılı oyna, fişleri karşılaştırın.` : `Bu haftanın senaryosu: ${seed}`;
  if (dare) store.track("meydan_ac", { senaryo: seed });
  if (saved && !saved.finished) $("#resumeBtn").hidden = false;
  try { $("#playerName").value = localStorage.getItem("talihli.ad") || ""; } catch (e) { /* depolama kapalı */ }
  $("#introForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#playerName").value.trim().slice(0, 22);
    if (!name) { $("#playerName").focus(); return; }
    try { localStorage.setItem("talihli.ad", name); } catch (err) { /* depolama kapalı */ }
    sfx.unlock();
    const btn = e.submitter || $("#introForm button");
    wipe({ currentTarget: btn }, () => { const g = newGame(seed); g.name = name; g.avatar = Math.random() < 0.5 ? "kadin" : "erkek"; g.job = { employed: true, since: 0 }; start(g, true); });
  });
  $("#resumeBtn").addEventListener("click", (e) => { sfx.unlock(); wipe(e, () => start(saved, false)); });
  setupSound();
  setupOnboarding();
  setupUpdateCheck();
  if (takeAutoResume() && saved && !saved.finished) start(saved, false);
  else openOverlay("#intro");
  requestAnimationFrame(loop);
  // Yerel test kancası (yalnızca localhost)
  if (location.hostname === "localhost") window.__t = { S: () => S, ev: () => showEvent(), open: (id) => openTarget({ kind: "place", id }), months() { skipMonths = false; }, days(n) { skipMonths = true; raceFast = n > 1; for (let k = 0; k < n && !S.finished; k++) { handleEvents(stepDay(S, M)); dailyScenario(); } raceFast = false; refresh(); } };
}

function start(state, fresh) {
  S = ralliState(horseState(lifeState(migrate(state))));
  if (!S.avatar) S.avatar = "kadin";
  for (const it of HOMES) plotsOf(it.id);
  M = buildMarket(S.seed);
  if (city) city.reset();
  speed = 1; acc = 0;
  monthSnap = snapshot();
  wHist = [];
  shown.cash = S.cash;
  closeOverlay("#intro");
  renderAccountChip({});
  $("#seedLabel").textContent = S.seed;
  updateSpeedUI();
  refresh();
  if (view) renderPanel();
  showEvent();
  store.saveGame(S, { now: true });
  if (fresh) { store.track("oyun_basla", { senaryo: S.seed }); showTicket(); }
}

function wipe(e, fn) {
  const w = $("#wipe");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { fn(); return; }
  const r = e.currentTarget.getBoundingClientRect();
  w.style.setProperty("--wx", `${r.left + r.width / 2}px`);
  w.style.setProperty("--wy", `${r.top + r.height / 2}px`);
  w.classList.remove("is-run"); void w.offsetWidth; w.classList.add("is-run");
  setTimeout(fn, 380);
  setTimeout(() => w.classList.remove("is-run"), 950);
}

// Dokunmatikte düğmeye kendiliğinden odak verilmez: odak halkası "basılı kalmış" gibi görünüyordu
let touchInput = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
document.addEventListener("pointerdown", (e) => { touchInput = e.pointerType !== "mouse"; }, { capture: true, passive: true });
document.addEventListener("keydown", () => { touchInput = false; }, { capture: true });
function softFocus(sel) { if (!touchInput) $(sel).focus({ preventScroll: true }); }

// ---------- Döngü ----------
let cityAcc = 0;
const fullOverlayOpen = () => !!document.querySelector(".overlay--full:not([hidden])");
function loop(t) {
  const dt = Math.min(250, t - (lastT || t));
  lastT = t;
  if (S && !S.finished && speed > 0 && !anyOverlayOpen() && document.visibilityState === "visible") {
    acc += dt * speed;
    let changed = false;
    while (acc >= DAY_MS && !S.finished) {
      acc -= DAY_MS;
      handleEvents(stepDay(S, M));
      if (!S.finished) dailyScenario();
      changed = true;
      if (anyOverlayOpen()) { acc = 0; break; }
    }
    if (changed) { refresh(); store.saveGame(S); }
  }
  if (S) { renderClock(); tweenHero(dt); liveWealth(S.finished ? 0.5 : acc / DAY_MS); eventTimer(); }
  // Harita: tam ekran pencere açıkken çizilmez; dokunmatik cihazda saniyede en fazla PERF.fps kare
  cityAcc = fullOverlayOpen() ? 0 : cityAcc + dt;
  if (city && cityAcc >= 1000 / PERF.fps - 4) {
    try { city.frame(cityAcc, S ? (S.finished ? 0.5 : acc / DAY_MS) : 0.2); } catch (err) { console.error(err); }
    cityAcc = 0;
  }
  requestAnimationFrame(loop);
}
function handleEvents(events) {
  for (const e of events) {
    if (e.type === "kira") { toast(`Kira geldi: +${fmtShort(e.amount)}`, "home"); city.onRent(); }
    if (e.type === "isletme") { toast(`İşletme geliri: +${fmtShort(e.amount)}`, "food"); city.onIncome(Object.keys(S.biz || {}).map((id) => getItem(id).place)); }
    if (e.type === "satis") toast(`${getItem(e.id).name} ${e.kind === "arac" ? "ikinci elde " : ""}satıldı: +${fmtShort(e.amount)}`, e.kind === "arac" ? "car" : "home");
    if (e.type === "ay" && !S.finished) {
      for (const x of lifeMonthly(S, M)) {
        if (x.type === "maas") { toast(`Maaş yattı: +${fmtShort(x.amount)}`, "card"); sfx.coin(); }
        if (x.type === "danisman" && x.moved > 0) toast(`Danışmanın ${fmtShort(x.moved)} mevduata koydu.`, "bank");
        if (x.type === "gecim") toast(`Yaşam giderlerin ödendi: −${fmtShort(x.amount)}`, "receipt");
        if (x.type === "kredi") toast(`Kredi taksitleri: −${fmtShort(x.amount)}`, "bank");
        if (x.type === "vergi") toast(`Vergi ödendi: −${fmtShort(x.amount)}`, "receipt");
        if (x.type === "dask") toast(`DASK poliçen yenilendi: −${fmtShort(x.amount)}`, "home");
      }
      showMonth(e.month);
    }
    if (e.type === "bitti") finish(false);
  }
}

// ---------- Saat ve hız ----------
const WEEKDAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
function phaseOf(day) {
  const d = dayToDate(day), next = dayToDate(day + 1);
  if (S.finished || day >= endDay(S.years || 1)) return { t: "Yıl bitti", hot: true };
  if (d.getDate() === 1 && d.getMonth() === 0) return { t: "Yılbaşı", hot: true };
  if (d.getDate() === 1) return Object.keys(S.homes).length ? { t: "Kira günü", hot: true } : { t: "Ay başı" };
  if (next.getDate() === 1) return { t: "Ay sonu" };
  if (d.getDay() === 0 || d.getDay() === 6) return { t: "Hafta sonu" };
  return { t: WEEKDAYS[d.getDay()] };
}
let lastClockDay = -1;
let lastYearBar = "";
function renderClock() {
  const y0 = endDay((S.years || 1) - 1), y1 = endDay(S.years || 1);
  const frac = S.finished && S.day >= y1 ? 1 : Math.min(1, (S.day - y0 + (S.finished ? 0 : acc / DAY_MS)) / (y1 - y0));
  const yb = frac.toFixed(4);
  if (yb !== lastYearBar) { lastYearBar = yb; $("#yearBar").style.transform = `scaleX(${yb})`; }
  const hour = Math.floor((7 + (S.finished ? 0.5 : acc / DAY_MS) * 24) % 24);
  const ht = `${String(hour).padStart(2, "0")}:00`;
  if ($("#gameHour").textContent !== ht) $("#gameHour").textContent = ht;
  if (lastClockDay !== S.day) {
    lastClockDay = S.day;
    const fd = fmtGameDate(S.day).split(" ");
    if (innerWidth <= 400 && fd.length === 3) fd[1] = fd[1].slice(0, 3);
    $("#gameDate").textContent = fd.join(" ");
    const p = phaseOf(S.day), el = $("#gamePhase");
    el.textContent = p.t; el.classList.toggle("is-hot", Boolean(p.hot));
  }
}
function setupSpeed() {
  for (const b of $$(".speed__btn")) {
    if (b.dataset.speed === "0") b.innerHTML = icon("pause");
    b.addEventListener("click", () => { speed = Number(b.dataset.speed); updateSpeedUI(); });
  }
}
function updateSpeedUI() { for (const b of $$(".speed__btn")) b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === speed)); }
function onKey(e) {
  if (!S || anyOverlayOpen() || e.target.closest("input, textarea")) return;
  if (e.code === "Space" && e.target === document.body) { e.preventDefault(); speed = speed === 0 ? 1 : 0; updateSpeedUI(); }
  const n = { Digit1: 1, Digit2: 2, Digit3: 4, Digit4: 8 }[e.code];
  if (n && !e.target.closest("button")) { speed = n; updateSpeedUI(); }
  if (e.key === "Escape" && view) closeDrawer();
}

// ---------- Alt menü ve çekmece ----------
function setupDock() {
  $("#dock").innerHTML = CATEGORIES.map((c) =>
    `<button class="dock__btn${c.short ? " dock__btn--long" : ""}" type="button" data-tab="${c.id}" aria-pressed="false" aria-label="${esc(c.label)}">${icon(DOCK_ICONS[c.id])}<span>${esc(c.label)}</span>${c.id === "fis" ? `<b class="dock__count mono" id="fabCount">0</b>` : ""}</button>`).join("");
  $("#dock").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b || !S) return;
    if (view && view.kind === "tab" && view.tab === b.dataset.tab) { closeDrawer(); return; }
    if (b.dataset.tab === "give") { openTarget({ kind: "place", id: "vakif" }); return; }
    openTab(b.dataset.tab);
  });
}
function setupDrawer() {
  $("#drawerClose").innerHTML = icon("close");
  $("#drawerClose").addEventListener("click", closeDrawer);
  $("#drawerAll").addEventListener("click", () => openTab("spend"));
}
function openTab(tab, seg) {
  if (tab === "invest") investSeg = seg || investSeg;
  view = tab === "invest" ? { kind: "tab", tab, seg: investSeg } : { kind: "tab", tab };
  if (city) city.select(null);
  showDrawer();
}
// Haritadaki bir yeri ya da parseli aç
function openTarget(tg, { fromMap = false } = {}) {
  if (!S) return;
  view = tg.kind === "place" ? { kind: "place", id: tg.id } : { kind: "parcel", id: tg.id, idx: tg.idx || 0 };
  city.select(tg);
  showDrawer();
  if (!fromMap || isMobile()) city.focus(tg, drawerOffset());
  store.track("yer_ac", { yer: tg.kind === "place" ? tg.id : `ev:${tg.id}` });
}
// Panel açıkken hedefin haritanın görünen kısmında ortalanması için kaydırma
function drawerOffset() {
  const d = $("#drawer");
  if (d.hidden) return { x: 0, y: 0 };
  if (!isMobile()) return { x: Math.round(d.offsetWidth / 2), y: 0 };
  const hudBottom = $("#hudCash").offsetTop + $("#hudCash").offsetHeight;
  return { x: 0, y: Math.round((d.offsetHeight - hudBottom) / 2) };
}
let drawerKey = "";
function showDrawer() {
  const d = $("#drawer");
  const wasHidden = d.hidden;
  const key = view ? `${view.kind}:${view.tab || view.id}:${view.seg || ""}:${view.idx ?? ""}` : "";
  const swap = !wasHidden && key !== drawerKey;
  drawerKey = key;
  d.hidden = false;
  $("#mapWrap").classList.add("has-drawer");
  for (const b of $$(".dock__btn")) {
    const t = b.dataset.tab;
    const on = view && ((view.kind === "tab" && view.tab === t) || (view.kind === "place" && ((t === "invest" && view.id === "banka") || (t === "give" && view.id === "vakif"))));
    b.setAttribute("aria-pressed", String(Boolean(on)));
  }
  renderPanel();
  $("#drawerBody").scrollTop = 0;
  if (swap) for (const el of [$("#drawerBody"), $(".drawer__titles")]) { el.classList.remove("is-swap"); void el.offsetWidth; el.classList.add("is-swap"); }
  if (wasHidden) $("#drawerTitle").focus({ preventScroll: true });
}
function closeDrawer() {
  view = null;
  drawerKey = "";
  setSheet(false, false);
  $("#drawer").hidden = true;
  $("#mapWrap").classList.remove("has-drawer");
  for (const b of $$(".dock__btn")) b.setAttribute("aria-pressed", "false");
  if (city) city.select(null);
}

// ---------- Alt panel (mobil): başlığından tutup yukarı çekince büyür, aşağı çekince küçülür ya da kapanır ----------
let sheetTall = false;
function sheetMax() {
  const d = $("#drawer"), stack = $("#mapStack");
  // Açılış animasyonundaki kayma ölçümü bozmasın: dönüşümsüz yerleşimden hesapla
  const par = d.offsetParent || $("#mapWrap");
  const top = $(".top").getBoundingClientRect().bottom, bottom = par.getBoundingClientRect().top + d.offsetTop + d.offsetHeight;
  // Bekleyen istek kartı varsa büyük panelin üstünde ona yer kalır
  const card = $$("#mapStack > *").some((c) => !c.hidden && c.offsetHeight > 0);
  const gap = card ? stack.offsetHeight + 16 : 8;
  return Math.max(240, Math.round(bottom - top - gap));
}
function sheetHalf() {
  const d = $("#drawer"), prev = d.style.height;
  d.style.height = ""; const h = d.offsetHeight; d.style.height = prev;
  return h;
}
function setSheet(tall, animate = true) {
  const d = $("#drawer"), wrap = $("#mapWrap");
  sheetTall = Boolean(tall) && isMobile() && !d.hidden;
  if (animate) {
    d.classList.add("is-snapping"); wrap.classList.add("sheet-anim");
    clearTimeout(setSheet.t);
    setSheet.t = setTimeout(() => { d.classList.remove("is-snapping"); wrap.classList.remove("sheet-anim"); }, 320);
  }
  if (sheetTall) { const h = sheetMax(); d.style.height = `${h}px`; wrap.style.setProperty("--sheet-h", `${h}px`); }
  else { d.style.height = ""; wrap.style.removeProperty("--sheet-h"); }
  wrap.classList.toggle("sheet-tall", sheetTall);
  const g = $("#drawerGrab");
  g.setAttribute("aria-expanded", String(sheetTall));
  g.setAttribute("aria-label", sheetTall ? "Paneli küçült" : "Paneli büyüt");
}
function setupSheet() {
  const d = $("#drawer"), wrap = $("#mapWrap");
  let g = null, noClickUntil = 0;
  d.addEventListener("pointerdown", (e) => {
    if (!isMobile() || e.button > 0 || !e.target.closest(".drawer__head, .drawer__grab")) return;
    g = { id: e.pointerId, y0: e.clientY, h0: d.offsetHeight, half: sheetHalf(), max: sheetMax(), moved: false, ly: e.clientY, lt: e.timeStamp, v: 0, grab: Boolean(e.target.closest(".drawer__grab")) };
  });
  d.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dy = e.clientY - g.y0;
    if (!g.moved) {
      if (Math.abs(dy) < 6) return;
      g.moved = true;
      try { d.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
      d.classList.add("is-dragging"); d.classList.remove("is-snapping"); wrap.classList.remove("sheet-anim");
    }
    const h = Math.max(72, Math.min(g.max, g.h0 - dy));
    d.style.height = `${h}px`; wrap.style.setProperty("--sheet-h", `${h}px`);
    const dt = Math.max(1, e.timeStamp - g.lt);
    g.v = 0.7 * g.v + 0.3 * ((g.ly - e.clientY) / dt);   // px/ms, yukarı +
    g.ly = e.clientY; g.lt = e.timeStamp;
    e.preventDefault();
  });
  const end = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null;
    d.classList.remove("is-dragging");
    if (!s.moved) return;
    noClickUntil = performance.now() + 400;
    const h = d.offsetHeight;
    if (e.type === "pointerup" && (h < s.half * 0.6 || (s.v < -0.8 && h < s.half))) { closeDrawer(); return; }
    setSheet(s.v > 0.4 || (s.v > -0.4 && h > (s.half + s.max) / 2));
  };
  d.addEventListener("pointerup", end);
  d.addEventListener("pointercancel", end);
  // Sürükleme bitince parmağın altındaki düğmeye tıklama gitmesin
  d.addEventListener("click", (e) => { if (performance.now() < noClickUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  $("#drawerGrab").addEventListener("click", () => setSheet(!sheetTall));
  addEventListener("resize", () => { if (sheetTall) setSheet(isMobile(), false); });
}

// ---------- Harita denetimleri ----------
function setupMapControls() {
  $("#zoomIn").innerHTML = icon("plus"); $("#zoomOut").innerHTML = icon("minus"); $("#homeBtn").innerHTML = icon("home");
  $("#zoomIn").addEventListener("click", () => city.zoomBy(1.25));
  $("#zoomOut").addEventListener("click", () => city.zoomBy(0.8));
  $("#homeBtn").addEventListener("click", () => {
    if (!city.focusHome(drawerOffset())) toast("Henüz evin yok. Satılık bir eve tıkla ya da Yatırım › Emlak'tan seç.", "home");
  });
  $("#fullBtn").addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", syncFull);
  syncFull();
}
function toggleFull() {
  const on = !document.body.classList.contains("is-full");
  if (on) {
    document.body.classList.add("is-full");
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  } else {
    document.body.classList.remove("is-full");
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }
  syncFull();
  store.track("tam_ekran", { acik: on ? 1 : 0 });
}
function syncFull() {
  if (!document.fullscreenElement && document.body.classList.contains("is-full") && syncFull.wasNative) document.body.classList.remove("is-full");
  syncFull.wasNative = Boolean(document.fullscreenElement);
  const on = document.body.classList.contains("is-full");
  const b = $("#fullBtn");
  b.innerHTML = icon(on ? "shrink" : "expand");
  b.setAttribute("aria-label", on ? "Tam ekrandan çık" : "Tam ekran");
  b.setAttribute("aria-pressed", String(on));
  if (city) requestAnimationFrame(() => city.resize());
}

// Fareyle üstüne gelince kısa bilgi
function showTip(tg, x, y, same) {
  const tip = $("#cityTip");
  if (!tg || !S) { tip.hidden = true; return; }
  if (!same) {
    let html;
    if (tg.kind === "place") html = `<b>${esc(PLACES[tg.id].name)}</b><span>${esc(PLACES[tg.id].note)}</span>`;
    else {
      const it = getItem(tg.id), q = quotes(M, S.day), st = parcelStatus(tg.id, tg.idx);
      html = `<b>${esc(it.name)}</b><span>${st === "sale" ? "satılık" : st === "live" ? "burada oturuyorsun" : "kirada"} · ${fmtShort(itemPrice(it, q))} · kira ${fmtShort(homeRent(it, q))}/ay</span>`;
    }
    tip.innerHTML = html + `<i>tıkla</i>`;
  }
  tip.hidden = false;
  const r = $("#mapWrap").getBoundingClientRect();
  tip.style.left = `${Math.min(r.width - 260, x + 16)}px`;
  tip.style.top = `${Math.min(r.height - 80, y + 14)}px`;
}

// ---------- Parseller ----------
// Aynı parselleri paylaşan kalemler (arsa ve üstüne dikilen ev) birbirinin yerini almaz
function takenBy(id, list) {
  const t = new Set();
  for (const [oid, ol] of Object.entries(HOME_PARCELS)) if (oid !== id && ol === list) for (const x of (S.plots && S.plots[oid]) || []) t.add(x);
  if (list === HOME_PARCELS["arsa-beykoz"]) for (const b of S.builds || []) if (b.kind === "ev" && !b.finished) t.add(b.idx);
  return t;
}
function plotsOf(id) {
  const list = HOME_PARCELS[id] || [];
  const n = (S.homes && S.homes[id]) || 0;
  const taken = takenBy(id, list);
  let p = ((S.plots && S.plots[id]) || []).filter((x, k, a) => Number.isInteger(x) && x < list.length && a.indexOf(x) === k && !taken.has(x));
  const want = Math.min(n, list.length - taken.size);
  for (let k = 0; p.length < want && k < list.length; k++) if (!p.includes(k) && !taken.has(k)) p.push(k);
  p = p.slice(0, want);
  S.plots[id] = p;
  return p;
}
function parcelStatus(id, idx) {
  const p = plotsOf(id), k = p.indexOf(idx);
  if (k < 0) return "sale";
  return k < ((S.live && S.live[id]) || 0) ? "live" : "rent";
}
function moveTo(arr, v, pos) { const k = arr.indexOf(v); if (k >= 0) arr.splice(k, 1); arr.splice(Math.max(0, Math.min(pos, arr.length)), 0, v); }

// ---------- Servet ----------
let lastLive = "";
function liveWealth(frac) {
  const q0 = quotes(M, S.day), q1 = quotes(M, Math.min(endDay(MAX_YEARS), S.day + 1));
  const L = (a, b) => a + (b - a) * frac;
  let v = S.cash;
  for (const [id, n] of Object.entries(S.homes)) v += L(homeUnitValue(S, id, q0), homeUnitValue(S, id, q1)) * n;
  v += S.pendingSales.reduce((a, p) => a + p.value, 0);
  for (const c of S.cars) v += vehicleValue(c, S.day);
  for (const [id, list] of Object.entries(S.biz || {})) { const it = getItem(id); for (const b of list) v += bizValue(b, it, q0); }
  for (const g of ownedGoods(S)) v += g.n * goodsUnitValue(g.item, q0);
  for (const h of S.horses || []) v += horseValue(h);
  for (const x of S.ventures || []) if (!x.done) v += x.amount;
  v -= debt(S);
  for (const sv of SAVINGS) {
    const u = S.savings[sv.id];
    if (!u) continue;
    if (sv.id === "mevduat") v += u * (1 + q0.depoRate * (1 - MACRO.stopaj.v) / 365 * frac);
    else v += u * L(savePrice(sv.id, q0).sell, savePrice(sv.id, q1).sell);
  }
  const txt = fmtTL(v);
  if (txt !== lastLive) { lastLive = txt; $("#wealth").textContent = txt; }
  const ow = $("#ownWealth"); if (ow && ow.textContent !== txt) ow.textContent = txt;
  wealthMove(S.day + frac, v);
}
// Toplam servetin son bir oyun günündeki hareketi: yeşil ▲ / kırmızı ▼
let wHist = [], lastMove = "";
function wealthMove(t, v) {
  if (!wHist.length || t - wHist[wHist.length - 1].t >= 0.05 || t < wHist[wHist.length - 1].t) {
    if (wHist.length && t < wHist[wHist.length - 1].t) wHist = [];
    wHist.push({ t, v });
    while (wHist.length > 2 && wHist[1].t <= t - 1) wHist.shift();
  }
  const base = wHist[0].v, d = v - base, pct = base ? (d / base) * 100 : 0;
  const dir = Math.abs(pct) < 0.005 ? "flat" : d > 0 ? "up" : "down";
  const txt = dir === "flat" ? "→ değişmedi" : `${dir === "up" ? "▲ +" : "▼ −"}${fmtShort(Math.abs(d))} · %${fmtNum(Math.abs(pct), 2)}`;
  const key = dir + txt;
  if (key === lastMove) return;
  lastMove = key;
  for (const el of [$("#wealthDelta"), $("#ownDelta")]) { if (!el) continue; el.textContent = txt; el.dataset.dir = dir; }
  $("#wealth").dataset.dir = dir;
  const ow = $("#ownWealth"); if (ow) ow.dataset.dir = dir;
}

// ---------- Çizim ----------
function refresh() {
  if (!S) return;
  const fb = $("#finishBtn");
  const t = !S.finished ? "Yılı bitir, fişi kes" : canContinue(S) ? nextYearLabel() : `${MAX_YEARS} yıllık senaryo bitti`;
  if (fb.textContent !== t) fb.textContent = t;
  fb.disabled = S.finished && !canContinue(S);
  const sum = summary(S, M);
  for (const b of checkBadges(S, sum)) { toast(`Rozet: ${b.name}. ${b.desc.replace(/\.$/, "")} hedefini tamamladın.`, "spark"); sfx.coin(); store.track("rozet", { rozet: b.id }); }
  $("#realWealth").textContent = fmtTL(sum.realWealth);
  $("#idle").textContent = `+${fmtTL(sum.dailyIdle)} / gün`;
  if (view && ((view.kind === "parcel" && view.id === "arsa-beykoz") || (view.kind === "place" && (PLACES[view.id] || {}).view && ["hayir", "give", "is"].includes(PLACES[view.id].view.tab)) || (view.kind === "tab" && (view.tab === "own" || (view.tab === "invest" && view.seg === "at"))))) {
    if (refresh.day !== S.day) { refresh.day = S.day; renderPanelSoon(); }
  }
  if (view) refreshPanel(sum.q);
  renderTicker(sum.q);
  renderLog();
  renderTotals(sum);
  updateEvent();
  checkSaveBanner();
}
// Panel yeniden çizilirken parmak ekrandaysa dokunuş kaybolmasın: çizim parmak kalkınca yapılır
let pressing = false, pendingRender = false;
addEventListener("pointerdown", () => { pressing = true; }, { capture: true, passive: true });
const releasePress = () => { pressing = false; if (pendingRender) { pendingRender = false; setTimeout(renderPanel, 0); } };
addEventListener("pointerup", releasePress, { capture: true, passive: true });
addEventListener("pointercancel", releasePress, { capture: true, passive: true });
function renderPanelSoon() { if (pressing) pendingRender = true; else renderPanel(); }
function tweenHero(dt) {
  const diff = S.cash - shown.cash;
  if (Math.abs(diff) < 1) shown.cash = S.cash; else shown.cash += diff * Math.min(1, dt / 120);
  const el = $("#cash"), txt = fmtTL(shown.cash);
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.toggle("is-low", S.cash < 1_000_000);
}

// Panel yeniden çizilirken adet kutusundaki yazı (qtyVal) ve imleç korunur
function renderPanel() {
  const a = document.activeElement, id = a && a.classList && a.classList.contains("qty") ? a.dataset.qid : null, at = id ? a.selectionStart : 0;
  drawPanel();
  const inp = id && $(`#panel .qty[data-qid="${id}"]`);
  if (inp) { inp.focus({ preventScroll: true }); try { inp.setSelectionRange(at, at); } catch (e) { /* desteklenmiyor */ } }
}
function drawPanel() {
  if (!S || !view) return;
  const q = quotes(M, S.day);
  const panel = $("#panel"), paper = $("#livePaper");
  const isFis = view.kind === "tab" && view.tab === "fis";
  panel.hidden = isFis; paper.hidden = !isFis;
  $("#drawerAll").hidden = !(view.kind === "place" && (PLACES[view.id].view.ids || PLACES[view.id].view.group));
  let eyebrow = "", title = "", html = "";
  if (view.kind === "tab") {
    title = { spend: "harca", invest: "yatırım", own: "sahip olduklarım", fis: "fiş" }[view.tab] || "";
    eyebrow = { spend: "tüketim ve eşya", invest: "para kazandıran her şey", own: "elindeki her şey · hepsi satılabilir", fis: S.seed }[view.tab] || "";
    if (view.tab === "spend") html = spendHTML();
    if (view.tab === "invest") html = investHTML(view.seg || investSeg);
    if (view.tab === "own") html = ownHTML();
  } else if (view.kind === "place") {
    const pl = PLACES[view.id], s = PLACE_AT[view.id];
    title = pl.name.toLocaleLowerCase("tr");
    eyebrow = s ? `${s.district.name} · ${s.district.yaka}` : "";
    html = `<p class="group__note place__note">${esc(pl.note)}</p>` + placeHTML(pl.view, view.id);
  } else if (view.kind === "parcel" && (view.id === "arsa-beykoz" || view.id === "ev-dik-beykoz")) {
    const p = HOME_PARCELS["arsa-beykoz"][view.idx];
    title = "beykoz'da arsa";
    eyebrow = `${p.district.name} · ${p.district.yaka}`;
    html = arsaHTML(view.idx);
  } else if (view.kind === "parcel") {
    const it = getItem(view.id), p = HOME_PARCELS[view.id][view.idx];
    const st = parcelStatus(view.id, view.idx);
    title = it.name.toLocaleLowerCase("tr");
    eyebrow = `${p.district.name} · ${p.district.yaka}`;
    html = `<p class="parcel__status parcel__status--${st}">${st === "sale" ? "satılık" : st === "live" ? (S.mainHome === view.id && plotsOf(view.id)[0] === view.idx ? "burada oturuyorsun · evin" : "burada oturuyorsun") : "senin · kirada"}</p>
      <div class="rows">${rowHome(it, view.idx)}</div>
      <p class="group__note">Ev değeri TCMB konut endeksi, kira yeni kiracı kira endeksi yönünde değişir. Oturduğun evden kira gelmez; arabaların bu evin garajına girer. Kiraya verdiğin evin kirası her ayın 1'inde kasaya girer. Satış ${SIM.konutSatisGun} gün sürer.</p>
      <div id="pending"></div>`;
  }
  $("#drawerEyebrow").textContent = eyebrow;
  $("#drawerTitle").textContent = title;
  if (!isFis) { panel.innerHTML = html; panel.classList.remove("is-drill", "is-l1", "anim-fwd", "anim-back"); drillLevel = null; renderList(q); }
  refreshPanel(q);
}

function placeHTML(v, placeId) {
  if (v.tab === "save") return saveHTML();
  if (v.tab === "give") return `<div class="rows">${ITEMS.filter((i) => i.type === "give" && !i.build).map((i) => rowItem(i)).join("")}</div>
    <h3 class="group__sub">adını yaşat</h3>
    <div class="rows">${ITEMS.filter((i) => i.build).map((i) => rowItem(i)).join("")}</div>
    ${buildsHTML()}
    <p class="group__note">Oyun içinde; gerçek bağış yapılmaz. Tutarlar kaynaklı rakamlardan hesaplandı; inşaat süreleri oyun kuralıdır.</p>`;
  if (v.tab === "is") return jobHTML();
  if (v.tab === "hayir") return buildsHTML() || `<p class="group__note">Henüz bir okul ya da hastane yaptırmadın. İyilik menüsünde "adını yaşat" bölümüne bak.</p>`;
  if (v.save) {
    const biz = BIZ.filter((b) => b.place === placeId);
    return `<div class="savesum" id="saveSum"></div><div class="rows">${v.save.map((id) => rowSave(SAVINGS.find((x) => x.id === id))).join("")}</div>
      ${biz.length ? `<h3 class="group__sub">işletme sahibi ol</h3><div class="rows">${biz.map(rowBiz).join("")}</div><p class="group__note">${esc(bizNote())}</p>` : ""}`;
  }
  let items = [];
  if (v.ids) items = v.ids.map(getItem).filter(Boolean);
  else if (v.group) items = SPEND.filter((i) => i.group === v.group);
  else if (v.cat) items = SPEND.filter((i) => i.cat === v.cat);
  for (const b of BIZ) if (b.place === placeId && !items.includes(b)) items.push(b);
  let html = v.garage ? `<section class="group garage" id="garage" hidden></section>` : "";
  const biz = items.filter((i) => i.type === "biz"), rest = items.filter((i) => i.type !== "biz");
  if (v.cat) {
    for (const g of [...new Set(rest.map((i) => i.group))]) {
      const list = rest.filter((i) => i.group === g).sort((a, b) => basePrice(a) - basePrice(b));
      html += `<h3 class="group__sub">${esc(g)} <small>${list.length}</small></h3><div class="rows">${list.map((i) => rowItem(i)).join("")}</div>`;
    }
  } else html += `<div class="rows">${rest.map((i) => rowItem(i)).join("")}</div>`;
  if (biz.length) html += `<h3 class="group__sub">işletme sahibi ol</h3><div class="rows">${biz.map(rowBiz).join("")}</div>
    <p class="group__note">${esc(bizNote())}</p>`;
  return html;
}
function bizNote() {
  return `İşletmeler oyunda ortalama ${SIM.isletmeOrtAy} ayda kendini öder: her birinin süresi satırında yazar (oyun kuralı). Aylık gelir enflasyonla büyür; garanti değildir. Aynı işletmeden en fazla ${SIM.isletmeMaks} şube. Satarsan alışın %${Math.round(SIM.isletmeDevirOrani * 100)}'i hemen gelir; kuyumcunun altın stoğu bugünkü değeriyle (oyun kuralı).`;
}
function saveHTML() {
  let html = `<p class="group__note">Başlangıç fiyatları gerçek ve tarihlidir; sonrası bu haftanın oyun senaryosudur, tahmin ya da yatırım tavsiyesi değildir. Kripto dışındaki getiriler gerçeğin ${SIM.boost} katıdır (oyun kuralı). Al ve sat fiyatları ayrıdır. Mevduat faizi her gün stopaj (%${fmtNum(MACRO.stopaj.v * 100, 1)}) düşülerek işler.</p><div class="savesum" id="saveSum"></div>`;
  for (const g of [...new Set(SAVINGS.map((x) => x.group))]) {
    html += `<h3 class="group__sub">${esc(g)}</h3>
      ${g === "Kripto" ? `<p class="group__note">Kripto gerçek oynaklığıyla kalır; günde %3–5 hareket bu senaryoda olağandır.</p>` : ""}
      ${g === "Faiz ve fon" ? `<p class="group__note">Hisse senedi fonu gerçek borsa verisi değil, senaryo endeksidir.</p>` : ""}
      <div class="rows">${SAVINGS.filter((x) => x.group === g).map(rowSave).join("")}</div>`;
  }
  return html;
}
// ---------- Yatırım: piyasa · emlak · işletme · at ----------
function segHTML(seg) {
  return `<div class="seg" role="tablist" aria-label="Yatırım türü">${INVEST_SEGS.map((x) => `<button class="seg__btn" type="button" role="tab" data-act="seg" data-seg="${x.id}" aria-selected="${x.id === seg}">${esc(x.label)}</button>`).join("")}</div>`;
}
function investHTML(seg) {
  const sg = INVEST_SEGS.find((x) => x.id === seg) || INVEST_SEGS[0];
  let html = segHTML(sg.id);
  if (sg.id === "piyasa") return html + saveHTML();
  html += `<p class="group__note">${esc(sg.note)}</p>`;
  if (sg.id === "emlak") {
    const homes = [...HOMES].sort((a, b) => a.price - b.price);
    return html + `<div class="rows">${homes.map((i) => rowHome(i, null)).join("")}</div>
      <div id="pending"></div>
      <p class="group__note">Ev değeri TCMB konut endeksi yönünde, kira yeni kiracı kira endeksiyle değişir; ikisi de oyunda gerçeğin ${SIM.boost} katı hızla (oyun kuralı). Oturduğun evden kira gelmez. Satış ${SIM.konutSatisGun} gün sürer; bir ev alış fiyatının %${Math.round(SIM.evKarOrani * 100)} fazlasına satılır, kâr en az ${fmtShort(SIM.evMinKar)}; piyasa daha yüksekse piyasa değerinden (oyun kuralı). Haritada satılık evlerin üstünde "satılık" yazar.</p>`;
  }
  if (sg.id === "isletme") {
    const sum = summary(S, M);
    return html + `<div class="rows">${[...BIZ].sort((a, b) => basePrice(a) - basePrice(b)).map(rowBiz).join("")}</div>
      <p class="group__note">${sum.bizMonth ? `İşletmelerinin bu ayki geliri ~${fmtShort(sum.bizMonth)}. ` : ""}${esc(bizNote())}</p>`;
  }
  if (sg.id === "kredi") return html + krediHTML();
  // yarış: at + ralli
  return html + `<h3 class="group__sub">at yarışı</h3><div class="rows">${TAYS.map((i) => rowItem(i)).join("")}</div>` + horsesHTML(true)
    + `<h3 class="group__sub">ralli takımı</h3><div class="rows">${RALLI_ITEMS.map((i) => rowItem(i)).join("")}</div>` + ralliHTML(true);
}
// ---------- Krediler ----------
function krediRow(kind, steps) {
  const k = KREDI[kind], lim = kredLimit(S, kind, M), r = kredRate(kind, M, S.day);
  const btns = steps.filter((x) => x > 0).map((x) => {
    const amt = Math.min(x, lim), pay = annuity(amt, r, k.months);
    return `<button class="btn btn--buy btn--sm" data-act="kredi" data-kind="${kind}" data-tl="${Math.round(amt)}" title="Ayda ${fmtTL(pay)}, ${k.months} ay" ${S.finished || amt < 100000 ? "disabled" : ""}>${fmtShort(amt).replace(" TL", "")}</button>`;
  }).join("");
  return `<article class="row row--kredi"><div class="row__icon">${icon(kind === "ticari" ? "chart" : "bank")}</div><div class="row__body">
    <h3 class="row__name">${esc(k.label)}</h3>
    <p class="row__meta"><b class="mono">yıllık %${fmtNum(r * 100, 2)}</b><span class="mono">${k.months} ay</span><span class="mono">çekilebilir ${fmtShort(lim)}</span><span class="src" title="${esc(KREDI.rateSource + " " + k.note)}">${esc(KREDI.date)}</span></p>
    <p class="group__note">${esc(k.note)}</p></div>
    <div class="row__actions row__actions--trade"><span class="act__grp">${lim >= 100000 ? `<span class="act__cap">çek</span>${btns}` : `<span class="mono muted">${kind === "ticari" && !Object.keys(S.biz || {}).length ? "önce bir işletme aç" : "limit doldu"}</span>`}</span></div></article>`;
}
function loansHTML() {
  const list = (S.krediler || []).map((k, i) => ({ k, i })).filter(({ k }) => k.left > 0.5);
  if (!list.length) return "";
  return `<h3 class="group__sub">borçların <small>${list.length}</small></h3><div class="rows">${list.map(({ k, i }) => {
    const left = Math.max(0, k.months - Math.round(k.paid / Math.max(1, k.payment)));
    return ownRow({ ic: "bank", brand: k.home ? esc(getItem(k.home).name) : "", name: esc(KREDI[k.kind].label), val: `−${fmtTL(k.left)}`,
      meta: `<span class="mono">ayda ${fmtShort(k.payment)}</span><span class="mono">yıllık %${fmtNum(k.rate * 100, 2)}</span><span class="mono">~${left} taksit kaldı</span>${k.faiz ? `<span class="mono down">faiz −${fmtShort(k.faiz)}</span>` : ""}`,
      acts: `<button class="btn btn--sell btn--sm" data-act="kredi-kapat" data-i="${i}" ${S.cash < k.left ? "disabled" : ""} title="Kalan borcu kasadan öde">Kapat · ${fmtShort(k.left)}</button>` });
  }).join("")}</div><p class="group__note">Taksitler her ayın 1'inde kasadan düşer; kasa yetmezse mevduattan, o da yetmezse eksik kalan borca eklenir (oyun kuralı).</p>`;
}
function krediHTML() {
  const k = KREDI.konut;
  return `<div class="rows">${krediRow("ihtiyac", KREDI.ihtiyac.steps)}${krediRow("ticari", [10000000, 25000000, kredLimit(S, "ticari", M)])}
    <article class="row row--kredi"><div class="row__icon">${icon("home")}</div><div class="row__body"><h3 class="row__name">${esc(k.label)}</h3>
    <p class="row__meta"><b class="mono">yıllık %${fmtNum(kredRate("konut", M, S.day) * 100, 2)}</b><span class="mono">${k.months} ay</span><span class="src" title="${esc(KREDI.rateSource + " " + k.note)}">${esc(KREDI.date)}</span></p>
    <p class="group__note">${esc(k.note)} Emlak'ta ya da haritada bir evde "Krediyle al" de.</p></div>
    <div class="row__actions"><button class="btn btn--buy btn--sm" data-act="seg" data-seg="emlak">Emlak'a git</button></div></article></div>
    ${loansHTML()}`;
}
// ---------- Sahip olduklarım: her şey tek yerde, hepsi satılabilir ----------
const OWN_PARTS = [
  { k: "cash", label: "kasa", c: "o-cash" }, { k: "piyasa", label: "piyasa", c: "o-m" }, { k: "emlak", label: "emlak", c: "o-h" },
  { k: "isletme", label: "işletme", c: "o-b" }, { k: "arac", label: "araç", c: "o-v" }, { k: "esya", label: "eşya", c: "o-g" },
  { k: "at", label: "at", c: "o-a" }, { k: "ortak", label: "ortaklık", c: "o-p" },
];
function ownRow({ ic, brand, name, meta, val, acts, cls = "", detail = "" }) {
  return `<article class="row row--own ${cls}"><div class="row__icon">${icon(ic)}</div><div class="row__body">
    <h3 class="row__name">${brand ? `<span class="row__brand">${brand}</span>` : ""}${name}</h3>
    <p class="row__meta">${val ? `<b class="mono">${val}</b>` : ""}${meta || ""}</p>${detail}</div>
    <div class="row__actions">${acts || ""}</div></article>`;
}
function ownSection(title, count, rows, note = "") {
  if (!rows.length) return "";
  return `<h3 class="group__sub">${esc(title)} <small>${count}</small></h3><div class="rows">${rows.join("")}</div>${note ? `<p class="group__note">${note}</p>` : ""}`;
}
// İşletme dökümü: yatırdığın, kazandırdığı, devirden gelen, devir değeri, net; şube şube ayrıntı
const openDok = new Set();
function bizDokum(id, list, it, q, val) {
  const bk = (S.bizBook || {})[id] || { in: 0, earned: 0, out: 0 };
  const net = bk.earned + bk.out + val - bk.in;
  const sgn = (v) => `${v >= 0 ? "+" : "−"}${fmtShort(Math.abs(v))}`;
  const subeler = list.map((b, k) => `<li><span>${k + 1}. şube · ${esc(fmtGameDate(b.day))}</span><span class="mono">yatırdın ${fmtShort(b.cost)}</span><span class="mono up">kazandırdı +${fmtShort(b.earned || 0)}</span><span class="mono">ayda ~${fmtShort(bizMonthly(it, b, q))}</span></li>`).join("");
  return `<dl class="dokum mono">
      <div><dt>yatırdın</dt><dd>${fmtShort(bk.in)}</dd></div>
      <div><dt>kazandırdı</dt><dd class="up">+${fmtShort(bk.earned)}</dd></div>
      ${bk.out ? `<div><dt>devirden gelen</dt><dd class="up">+${fmtShort(bk.out)}</dd></div>` : ""}
      <div><dt>devir değeri</dt><dd>${fmtShort(val)}</dd></div>
      <div class="dokum__net"><dt>net</dt><dd class="${net >= 0 ? "up" : "down"}">${sgn(net)}</dd></div>
    </dl>${list.length > 1 ? `<details class="dokum__sube" data-dokum="${id}"${openDok.has(id) ? " open" : ""}><summary>şube şube</summary><ul>${subeler}</ul></details>` : ""}`;
}
function ownHTML() {
  const q = quotes(M, S.day), sum = summary(S, M);
  const parts = { cash: S.cash, piyasa: sum.savingsValue, emlak: sum.homesValue + sum.pending, isletme: sum.bizValue, arac: sum.vehiclesValue, esya: sum.goodsValue, at: sum.horsesValue, ortak: sum.venturesValue };
  const tot = Math.max(1, sum.wealth);
  const vis = OWN_PARTS.filter((p) => parts[p.k] > 0);
  let html = `<section class="ownsum" aria-label="Toplam servet">
    <p class="ownsum__label">toplam servetin</p>
    <p class="ownsum__value mono" id="ownWealth">${fmtTL(sum.wealth)}</p>
    <p class="ownsum__delta mono" id="ownDelta"></p>
    <div class="ownsum__bar">${vis.map((p) => `<i class="${p.c}" style="flex:${parts[p.k]}" title="${esc(p.label)}: ${fmtTL(parts[p.k])}"></i>`).join("")}</div>
    <div class="ownsum__legend mono">${vis.map((p) => `<span><i class="${p.c}"></i>${esc(p.label)} %${fmtNum((parts[p.k] / tot) * 100, 0)}</span>`).join("")}</div>
  </section>`;
  // Kasa
  html += ownSection("kasa", "", [ownRow({ ic: "coin", name: "Nakit", val: fmtTL(S.cash), meta: `<span>Kasadaki para faiz kazanmaz; enflasyon karşısında erir.</span>`, acts: `<button class="btn btn--buy btn--sm" data-act="goto-invest" data-seg="piyasa">Yatırıma git</button>` })]);
  // Piyasa
  const holds = SAVINGS.filter((sv) => S.savings[sv.id] > 0).map((sv) => {
    const p = savePrice(sv.id, q), units = S.savings[sv.id], value = units * p.sell;
    const cost = sv.id === "mevduat" ? units - (S.income.faiz || 0) : S.savingsCost[sv.id];
    const pl = cost > 0 ? value / cost - 1 : 0;
    const amt = sv.id === "mevduat" ? `yıllık %${fmtNum(q.depoRate * 100, 1)}` : `${fmtNum(units, sv.dec ?? 2)} ${sv.unit}`;
    return ownRow({ ic: sv.icon, name: esc(sv.name), val: fmtTL(value), meta: `<span class="mono">${amt}</span>${cost > 0 ? plTxt(pl) : ""}`,
      acts: sellFracs(sv.id) });
  });
  html += ownSection("piyasa", holds.length, holds);
  // Emlak
  const homes = Object.keys(S.homes).filter((id) => S.homes[id] > 0).map((id) => {
    const it = getItem(id), n = S.homes[id], lv = S.live[id] || 0;
    const rent = it.arsa ? 0 : homeRent(it, q) * (n - lv);
    const unit = homeUnitValue(S, id, q), floor = homeFloor(S, id) > itemPrice(it, q);
    return ownRow({ ic: "home", brand: esc([it.yer, it.semt].filter(Boolean).join(" · ")), name: esc(it.name), val: fmtTL(unit * n),
      meta: `<span class="owned">${n} ${it.arsa ? "arsa" : "ev"}${lv ? ` · ${lv} oturuyorsun` : ""}${!it.arsa && n - lv ? ` · ${n - lv} kirada` : ""}</span>${rent ? `<span class="mono up">kira ${fmtShort(rent)}/ay</span>` : ""}${floor ? `<span class="mono up">alışın %${Math.round(SIM.evKarOrani * 100)} fazlasına satılır</span>` : ""}`,
      acts: `<button class="btn btn--sell btn--sm" data-act="sellhome" data-id="${id}" title="Satış ${SIM.konutSatisGun} gün sürer">1 ${it.arsa ? "arsa" : "ev"} sat · ${fmtShort(unit)}</button><button class="btn btn--ghost btn--sm btn--map" data-act="gotohome" data-id="${id}" aria-label="Haritada göster">${icon("pin")}</button>` });
  });
  const ph = S.pendingSales.filter((p) => p.kind !== "arac");
  html += ownSection("emlak", homes.length, homes, (ph.length ? `Satıştakiler: ${ph.map((p) => `${esc(getItem(p.id).name)} (${fmtShort(p.value)}, ${p.readyDay - S.day} gün)`).join(" · ")}. ` : "") + (homes.length ? `Ev satışı ${SIM.konutSatisGun} gün sürer; oturduğun ev en son satılır. Bir ev, alış fiyatının %${Math.round(SIM.evKarOrani * 100)} fazlasına satılır, kâr en az ${fmtShort(SIM.evMinKar)}; piyasa daha yüksekse piyasa değerinden (oyun kuralı).` : ""));
  if (!homes.length && ph.length) html += `<p class="group__note">Satıştaki evler: ${ph.map((p) => `${esc(getItem(p.id).name)} (${fmtShort(p.value)}, ${p.readyDay - S.day} gün)`).join(" · ")}</p>`;
  // İşletmeler
  const biz = Object.entries(S.biz || {}).filter(([, l]) => l.length).map(([id, list]) => {
    const it = getItem(id), mon = list.reduce((a, b) => a + bizMonthly(it, b, q), 0), val = list.reduce((a, b) => a + bizValue(b, it, q), 0);
    const last = bizValue(list[list.length - 1], it, q);
    return ownRow({ ic: it.icon, brand: esc(S.bizNames[id] || ""), name: esc(it.name), val: fmtTL(val),
      meta: `<span class="owned">${list.length} şube</span><span class="mono up">gelir ~${fmtShort(mon)}/ay</span>`,
      detail: bizDokum(id, list, it, q, val),
      acts: `<button class="btn btn--sell btn--sm" data-act="sellbiz" data-id="${id}" title="Bir şubeyi sat: ${fmtTL(last)} hemen">1 şube sat · ${fmtShort(last)}</button>` });
  });
  const fromNote = S.bizBookFrom > 0 ? ` Döküm şu tarihten beri tutuluyor: ${fmtGameDate(S.bizBookFrom)}. Öncesinde işletmelerin toplam +${fmtShort(S.bizBookBase || 0)} kazandırmıştı.` : "";
  html += ownSection("işletmeler", biz.length, biz, biz.length ? `Net: kazandırdığı + devirden gelen + elindeki şubelerin devir değeri − yatırdığın. Satarsan alışın %80'i hemen gelir; kuyumcunun altın stoğu bugünkü değeriyle (oyun kuralı).${fromNote}` : "");
  // Borçlar
  html += loansHTML();
  // Atlar
  if (S.horses && S.horses.length) html += horsesHTML(false);
  if (S.ralli && S.ralli.cars.length) html += ralliHTML(false);
  // Araçlar
  const groups = {};
  for (const c of S.cars) (groups[c.id] = groups[c.id] || []).push(c);
  const cars = Object.keys(groups).map((id) => {
    const it = getItem(id), last = groups[id][groups[id].length - 1], mv = vehicleValue(last, S.day), gv = galleryValue(last, S.day);
    return ownRow({ ic: it.look === "helikopter" ? "heli" : "car", brand: esc(it.brand || ""), name: esc(it.name), val: fmtTL(groups[id].reduce((a, c) => a + vehicleValue(c, S.day), 0)),
      meta: `<span class="owned">${groups[id].length} tane</span><span>ikinci el</span>`,
      acts: `<button class="btn btn--sell btn--sm" data-act="sellcar" data-mode="galeri" data-id="${id}" title="Galeriye sat: ${fmtTL(gv)} hemen">Galeriye sat · ${fmtShort(gv)}</button><button class="btn btn--ghost btn--sm" data-act="sellcar" data-mode="ilan" data-id="${id}" title="İlana koy: ${fmtTL(mv)}, ${SIM.aracIlanGun} gün içinde">İlana koy · ${fmtShort(mv)}</button>` });
  });
  const pc = S.pendingSales.filter((p) => p.kind === "arac");
  html += ownSection("araçlar", S.cars.length, cars, (cars.length ? `Galeriye satarsan değerin %${Math.round(SIM.aracSatisOrani * 100)}'i hemen; ilana koyarsan tamamı ${SIM.aracIlanGun} gün içinde gelir.` : "") + (pc.length ? ` İlandakiler: ${pc.map((p) => `${esc(getItem(p.id).name)} (${fmtShort(p.value)}, ${p.readyDay - S.day} gün)`).join(" · ")}` : ""));
  // Eşyalar
  const goods = ownedGoods(S).map(({ item: it, n }) => {
    const unit = goodsUnitValue(it, q);
    return ownRow({ ic: it.icon, brand: esc(it.brand || ""), name: esc(it.name), val: fmtTL(unit * n),
      meta: `<span class="owned">${fmtNum(n)} adet</span><span class="mono">ikinci el %${Math.round(resaleRate(it) * 100)}</span>`,
      acts: `<button class="btn btn--sell btn--sm" data-act="sellgoods" data-id="${it.id}" data-n="1">1 sat · ${fmtShort(unit)}</button>${n > 1 ? `<button class="btn btn--sell btn--sm" data-act="sellgoods" data-id="${it.id}" data-n="${n}">Tümünü sat</button>` : ""}` });
  });
  html += ownSection("eşyalar", goods.length, goods, goods.length ? "İkinci el oranı bugünkü yeni fiyatın yüzdesidir; satış anında olur (oyun kuralı)." : "");
  // Ortaklıklar
  const vs = (S.ventures || []).map((v, i) => ({ v, i }));
  const active = vs.filter((x) => !x.v.done).map(({ v, i }) => {
    const sc = scenario(v.id), r = VENTURE_RISK[(sc || {}).risk] || VENTURE_RISK.orta;
    return ownRow({ ic: sc ? sc.icon : "user", brand: esc(sc ? sc.who : ""), name: esc(sc ? sc.line : "Ortaklık"), val: fmtTL(v.amount),
      meta: `<span>koyduğun</span><span class="owned">${esc(r.label)}</span><span class="mono">sonuç ${fmtGameDate(v.due)}</span>`,
      acts: `<button class="btn btn--sell btn--sm" data-act="sellvent" data-i="${i}" title="Hisseni arkadaşına geri sat: koyduğunun ${yuzde(RESALE.venture)} hemen">Hisseni sat · ${fmtShort(v.amount * RESALE.venture)}</button>` });
  });
  const done = vs.filter((x) => x.v.done).slice(-3).reverse().map(({ v }) => {
    const sc = scenario(v.id), gain = (v.payout || 0) - v.amount;
    return ownRow({ ic: sc ? sc.icon : "user", brand: esc(sc ? sc.who : ""), name: esc(sc ? sc.line : "Ortaklık"), val: fmtTL(v.payout || 0),
      meta: `<span>${v.sold ? "hisseni sattın" : v.payout ? "sonuçlandı" : "battı"}</span><span class="mono ${gain >= 0 ? "up" : "down"}">${gain >= 0 ? "▲ +" : "▼ −"}${fmtShort(Math.abs(gain))}</span>`, cls: "is-done" });
  });
  html += ownSection("ortaklıklar", active.length, active.concat(done), active.length ? `Sonuç gününde koyduğun para sonuca göre katlanır ya da batar; olasılıklar oyun kuralıdır. Hisseni erken satarsan koyduğunun ${yuzde(RESALE.venture)} gelir.` : "");
  // Hayatın
  html += lifeHTML();
  html += badgesHTML();
  return html;
}
// "%60'ı", "%80'i": Türkçe iyelik eki sayının okunuşuna göre
function yuzde(frac) {
  const n = Math.round(frac * 100), last = n % 10, tens = n - last;
  const ones = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u" };
  const tn = { 0: "ü", 10: "u", 20: "si", 30: "u", 40: "ı", 50: "si", 60: "ı", 70: "i", 80: "i", 90: "ı" };
  return `%${n}'${last ? ones[last] : tn[tens] || "i"}`;
}
// Kâr/zarar: yeşil ▲ / kırmızı ▼; çok küçükse yön yok
function plTxt(pl) {
  const v = pl * 100;
  if (Math.abs(v) < 0.05) return `<span class="mono">%0</span>`;
  return `<span class="mono ${v > 0 ? "up" : "down"}">${v > 0 ? "▲ +" : "▼ −"}%${fmtNum(Math.abs(v), 1)}</span>`;
}
function sellFracs(id) {
  return `<span class="act__cap">sat</span><button class="btn btn--sell btn--sm" data-act="unsave" data-id="${id}" data-frac="0.25" aria-label="Çeyreğini sat">¼</button><button class="btn btn--sell btn--sm" data-act="unsave" data-id="${id}" data-frac="0.5" aria-label="Yarısını sat">½</button><button class="btn btn--sell btn--sm" data-act="unsave" data-id="${id}" data-frac="1">tümü</button>`;
}
function spendHTML() {
  return `<div class="drillhead" id="drillHead">
      <button class="drillhead__back" type="button" data-f="back" aria-label="Kategorilere dön">${icon("back")}<span>kategoriler</span></button>
      <div class="drillhead__t"><h3 id="drillTitle"></h3><span class="count mono" id="drillCount"></span></div>
    </div>
    <section class="group garage" id="garage" hidden></section>
    <div class="catgrid" id="catGrid">${SPEND_CATS.map(catTile).join("")}</div>
    <div class="filters">
      <div class="filters__bar">
        <input class="search" id="search" type="search" placeholder="her şeyde ara: latte, rolex, togg…" value="${esc(filt.q)}" aria-label="Ara" autocomplete="off">
        <button class="chip" data-f="sort" data-v="asc" aria-pressed="${filt.sort === "asc"}">ucuzdan</button>
        <button class="chip" data-f="sort" data-v="desc" aria-pressed="${filt.sort === "desc"}">pahalıdan</button>
        <button class="chip chip--live" data-f="afford" aria-pressed="${filt.afford}">kasama yetenler</button>
      </div>
      <div class="chips" id="groupChips"></div>
      <div class="chips" id="brandChips"></div>
    </div>
    <div class="listhead"><h3 class="group__title" id="listTitle"></h3><span class="count" id="count"></span></div>
    <p class="group__note" id="catNote"></p>
    <div class="rows" id="list"></div>`;
}
function catTile(c) {
  const items = SHOP.filter((i) => i.cat === c.id);
  const ps = items.map(basePrice);
  const short = (v) => fmtShort(v).replace(" TL", "").replace(",0 ", " ");
  return `<button class="cat" data-f="cat" data-v="${c.id}" aria-pressed="${filt.cat === c.id}">
    <span class="cat__icon">${icon(c.icon)}</span><span class="cat__name">${esc(c.label)}</span>
    <span class="cat__meta mono">${items.length} kalem · ${short(Math.min(...ps))}–${short(Math.max(...ps))} TL</span></button>`;
}
const norm = (x) => x.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
function renderList(q = quotes(M, S.day)) {
  const list = $("#list");
  if (!list) return;
  const nq = norm(filt.q.trim()), searching = Boolean(nq);
  const cat = SPEND_CATS.find((c) => c.id === filt.cat);
  // arama her şeyde: harcama, işletme, tay, ev ve arsa, iyilik; vitrin yalnızca tüketim ve eşya
  const pool = searching ? SPEND.concat(BIZ, HOMES, ITEMS.filter((i) => i.type === "give")) : !cat ? SHOP : SHOP.filter((i) => i.cat === cat.id);
  setDrill(searching || cat ? 1 : 0, searching ? `"${filt.q.trim()}"` : cat ? cat.label : "");
  const groups = [...new Set(pool.map((i) => i.group))];
  if (!groups.includes(filt.group)) filt.group = "hepsi";
  const gc = $("#groupChips");
  gc.hidden = searching || !cat || groups.length < 2;
  gc.innerHTML = gc.hidden ? "" : ["hepsi", ...groups].map((g) => `<button class="chip" data-f="group" data-v="${esc(g)}" aria-pressed="${filt.group === g}">${esc(g)}<small>${g === "hepsi" ? pool.length : pool.filter((i) => i.group === g).length}</small></button>`).join("");
  const inGroup = pool.filter((i) => searching || filt.group === "hepsi" || i.group === filt.group);
  const brands = [...new Set(inGroup.filter((i) => i.brand).map((i) => i.brand))].sort((a, b) => a.localeCompare(b, "tr"));
  if (filt.brand !== "hepsi" && !brands.includes(filt.brand)) filt.brand = "hepsi";
  const bc = $("#brandChips");
  bc.hidden = searching || !cat || brands.length < 2;
  bc.innerHTML = bc.hidden ? "" : ["hepsi", ...brands].map((b) => `<button class="chip chip--brand" data-f="brand" data-v="${esc(b)}" aria-pressed="${filt.brand === b}">${esc(b === "hepsi" ? "tüm markalar" : b)}<small>${b === "hepsi" ? inGroup.length : inGroup.filter((i) => i.brand === b).length}</small></button>`).join("");
  const items = inGroup.filter((i) => (searching || filt.brand === "hepsi" || i.brand === filt.brand)
    && (!searching || norm(`${i.brand || ""} ${i.name} ${i.group} ${i.yer || ""} ${i.semt || ""} ${(SPEND_CATS.find((c) => c.id === i.cat) || {}).label || ""}`).includes(nq))
    && (!filt.afford || itemPrice(i, q) <= S.cash));
  items.sort((a, b) => (filt.sort === "asc" ? basePrice(a) - basePrice(b) : basePrice(b) - basePrice(a)));
  $("#listTitle").textContent = searching ? `"${filt.q.trim()}"` : cat ? cat.label : "hepsi";
  $("#catNote").textContent = searching ? "Tüm kategorilerde arandı." : cat ? cat.note : "Bir kategori seç ya da ara. Haritadaki yapılara tıklayınca da listeleri açılır.";
  $("#count").textContent = `${items.length} kalem`;
  $("#drillCount").textContent = `${items.length} kalem`;
  $$("#catGrid .cat").forEach((x) => x.setAttribute("aria-pressed", String(!searching && x.dataset.v === filt.cat)));
  const showCat = filt.q.trim() || !filt.cat;
  list.innerHTML = items.length ? items.map((i) => (i.type === "biz" ? rowBiz(i) : i.type === "home" ? rowHome(i, null) : rowItem(i, showCat))).join("") : `<p class="empty">Bu filtrede bir şey yok.</p>`;
  list.classList.remove("is-swap"); void list.offsetWidth; list.classList.add("is-swap");
  refreshPanel(q);
}

// Mobilde Harca iki adımlı: önce kategoriler, seçince yalnızca o kategorinin listesi (geri düğmeli başlıkla)
let drillLevel = null;
function setDrill(level, title) {
  const panel = $("#panel");
  const on = isMobile();
  panel.classList.toggle("is-drill", on);
  panel.classList.toggle("is-l1", on && level === 1);
  $("#drillTitle").textContent = title;
  if (!on) { drillLevel = null; return; }
  if (drillLevel !== null && drillLevel !== level) {
    $("#drawerBody").scrollTop = 0;
    panel.classList.remove("anim-fwd", "anim-back"); void panel.offsetWidth;
    panel.classList.add(level ? "anim-fwd" : "anim-back");
  }
  drillLevel = level;
}

function placeOf(item) {
  if (!item) return null;
  if (item.type === "biz") return item.place;
  for (const [id, pl] of Object.entries(PLACES)) {
    const v = pl.view;
    if ((v.ids && v.ids.includes(item.id)) || (v.group && v.group === item.group && item.cat) || (v.cat && v.cat === item.cat)) return id;
  }
  if (item.type === "give") return "vakif";
  return null;
}
// ---------- Satın alımda adet / tutar kutusu ----------
// Oyuncu istediği sayıyı yazar; bakiye yetiyorsa işlem yapılır, yetmiyorsa altta en fazla ne kadar alabileceği çıkar.
const qtyVal = {};
const QINFO = `<p class="row__qinfo" data-qinfo role="status" hidden></p>`;
const digits = (v) => Number(String(v || "").replace(/\D/g, "").slice(0, 15)) || 0;
function qtyInput(id, label, ph, tl = false) {
  return `<input class="qty${tl ? " qty--tl" : ""}" type="text" inputmode="numeric" enterkeyhint="done" autocomplete="off" maxlength="19" data-qid="${id}" placeholder="${ph}" aria-label="${esc(label)}" value="${qtyVal[id] ? fmtNum(qtyVal[id], 0) : ""}">`;
}
// { max, unit, why }: bakiye ve oyun sınırlarına göre alınabilecek en fazla adet (birikimde TL)
function buyLimit(id, q) {
  const item = getItem(id);
  if (!item) {
    const p = savePrice(id, q).buy, cash = Math.max(0, Math.floor(S.cash));
    return id === "ceyrek" ? { tl: true, max: Math.floor(Math.floor(S.cash / p) * p), min: Math.ceil(p), why: "para" } : { tl: true, max: cash, min: 1, why: "para" };
  }
  const unit = itemPrice(item, q), byCash = Math.max(0, Math.floor(S.cash / unit));
  if (item.type === "biz") { const left = Math.max(0, SIM.isletmeMaks - ((S.biz || {})[id] || []).length); return { unit, max: Math.min(byCash, left), why: left < byCash ? "sube" : "para" }; }
  if (item.vehicle) { const left = Math.max(0, SIM.aracMaks - S.cars.length); return { unit, max: Math.min(byCash, left), why: left < byCash ? "arac" : "para" }; }
  return { unit, max: byCash, why: "para" };
}
// Kutunun altındaki bilgi satırı. Yazılan sayı uygunsa true döner.
function updateQty(row, q = quotes(M, S.day)) {
  const inp = $(".qty", row), info = $("[data-qinfo]", row);
  if (!inp || !info) return true;
  const n = digits(inp.value), id = inp.dataset.qid;
  if (!n) { info.hidden = !(inp.value && true); if (inp.value) info.textContent = "En az 1 yazmalısın."; inp.classList.toggle("is-over", !!inp.value); return !inp.value; }
  const L = buyLimit(id, q), item = getItem(id);
  const name = L.tl ? "TL" : item.type === "biz" ? "şube" : item.look === "at" ? "tay" : item.vehicle || item.look === "ralli" ? "araç" : "adet";
  const fmtMax = `${fmtNum(L.max, 0)} ${name}`;
  let html = "", ok = true;
  if (n > L.max) {
    ok = false;
    const head = L.why === "sube" ? `Bir işletmeden en fazla ${SIM.isletmeMaks} şube açılabiliyor.` : L.why === "arac" ? `Garaj sınırı ${SIM.aracMaks} araç, sende ${S.cars.length} tane var.` : "Bakiyen yetmiyor.";
    const verb = L.tl ? "yatırabilirsin" : item.type === "biz" ? "açabilirsin" : item.type === "give" ? "bağışlayabilirsin" : "alabilirsin";
    html = L.max > 0 ? `<span>${head} En fazla <b>${fmtMax}</b> ${verb}.</span><button class="btn btn--ghost btn--sm" type="button" data-act="qmax" data-id="${id}" data-n="${L.max}">en fazlasını yaz</button>`
      : `<span>${L.why === "para" ? `Bakiyen 1 ${L.tl ? "çeyreğe" : "tanesine"} yetmiyor.` : `${head} Yer kalmadı.`}</span>`;
  } else if (L.tl && n < L.min) { ok = false; html = `<span>Çeyrek altın tane ile alınır, en az ${fmtTL(L.min)} yaz.</span>`; }
  else if (!L.tl) html = `<span>${fmtNum(n, 0)} ${name} · <b>${fmtTL(L.unit * n)}</b></span>`;
  if (info.innerHTML !== html) info.innerHTML = html;
  info.hidden = !html;
  info.classList.toggle("is-over", !ok); inp.classList.toggle("is-over", !ok); inp.setAttribute("aria-invalid", String(!ok));
  return ok;
}
function onQtyInput(inp) {
  const before = inp.value.slice(0, inp.selectionStart).replace(/\D/g, "").length, raw = inp.value.replace(/\D/g, "").slice(0, 15);
  const txt = raw ? (Number(raw) ? fmtNum(Number(raw), 0) : "0") : "";
  if (inp.value !== txt) {
    inp.value = txt;
    let k = 0, seen = 0;
    while (k < txt.length && seen < before) { if (/\d/.test(txt[k])) seen++; k++; }
    try { inp.setSelectionRange(k, k); } catch (e) { /* desteklenmiyor */ }
  }
  qtyVal[inp.dataset.qid] = digits(txt);
  const row = inp.closest("[data-row]");
  if (row && S) updateQty(row);
}
function clearQty(id) {
  delete qtyVal[id];
  for (const inp of $$(`#panel .qty[data-qid="${id}"]`)) { inp.value = ""; const r = inp.closest("[data-row]"); if (r) updateQty(r); }
}
function rowItem(i, showCat = false) {
  const catLabel = showCat && i.cat ? (SPEND_CATS.find((c) => c.id === i.cat) || {}).label : "";
  const pl = showCat ? placeOf(i) : null;
  return `<article class="row row--${i.type}" data-row="${i.id}">
    <div class="row__icon">${icon(i.icon)}</div>
    <div class="row__body">
      <h3 class="row__name">${i.brand ? `<span class="row__brand">${esc(i.brand)}</span>` : ""}${esc(i.name)}</h3>
      <p class="row__meta"><b class="mono" data-f="price"></b>${i.eur ? `<span class="mono">${i.eur.toLocaleString("tr-TR")} €</span>` : i.usd ? `<span class="mono">${i.usd.toLocaleString("tr-TR")} $</span>` : ""}<span data-f="owned"></span>${catLabel ? `<span class="tag-cat">${esc(catLabel)} · ${esc(i.group)}</span>` : ""}<span class="src" title="${esc(i.source)}">${esc(i.date)}</span></p>
    </div>
    <div class="row__actions">
      ${i.build || i.dream ? "" : qtyInput(i.id, `${i.name}: kaç adet`, "adet")}
      <button class="btn btn--buy btn--sm" data-act="${i.build ? "charity" : "buy"}" data-id="${i.id}">${i.build ? "Yaptır" : i.type === "give" ? "Bağışla" : "Al"}</button>
      ${i.vehicle ? `<button class="btn btn--sell btn--sm" data-act="sellcar" data-mode="galeri" data-id="${i.id}" hidden>Galeriye sat</button><button class="btn btn--ghost btn--sm" data-act="sellcar" data-mode="ilan" data-id="${i.id}" hidden>İlana koy</button>` : ""}
      ${pl && PLACE_AT[pl] ? `<button class="btn btn--ghost btn--sm btn--map" data-act="goto" data-place="${pl}" aria-label="Haritada göster: ${esc(PLACES[pl].name)}">${icon("pin")}</button>` : ""}
    </div>
    ${i.build || i.dream ? "" : QINFO}
  </article>`;
}
function rowBiz(i) {
  return `<article class="row row--biz" data-row="${i.id}">
    <div class="row__icon">${icon(i.icon)}</div>
    <div class="row__body">
      <h3 class="row__name">${esc(i.name)}</h3>
      <p class="row__meta"><b class="mono" data-f="price"></b>${i.usd ? `<span class="mono">${i.usd.toLocaleString("tr-TR")} $</span>` : ""}<span class="mono" data-f="income"></span>${i.rule ? `<span class="tag-cat" title="Gerçek bir geri dönüş verisi yok">oyun kuralı</span>` : ""}<span data-f="owned"></span><span class="src" title="${esc(i.source)}">${esc(i.date)}</span></p>
    </div>
    <div class="row__actions">
      ${qtyInput(i.id, `${i.name}: kaç şube`, "şube")}
      <button class="btn btn--buy btn--sm" data-act="buy" data-id="${i.id}">Aç</button>
      <button class="btn btn--sell btn--sm" data-act="sellbiz" data-id="${i.id}" hidden>Sat</button>
      ${view && view.kind === "place" ? "" : `<button class="btn btn--ghost btn--sm btn--map" data-act="goto" data-place="${i.place}" aria-label="Haritada göster">${icon("pin")}</button>`}
    </div>
    ${QINFO}
  </article>`;
}
function rowHome(i, idx) {
  const parcel = idx != null;
  return `<article class="row row--home" data-row="${i.id}" ${parcel ? `data-idx="${idx}"` : ""}>
    <div class="row__icon">${icon("home")}</div>
    <div class="row__body">
      <h3 class="row__name">${i.yer ? `<span class="row__brand">${esc([i.yer, i.semt].filter(Boolean).join(" · "))}</span>` : ""}${esc(i.name)}</h3>
      <p class="row__meta"><b class="mono" data-f="price"></b><span class="mono" data-f="rent"></span><span data-f="owned"></span><span class="src" title="${esc(i.source)}">${esc(i.date)}</span></p>
    </div>
    <div class="row__actions">
      <span class="live" data-f="livectl"></span>
      <button class="btn btn--buy btn--sm" data-act="buy" data-id="${i.id}" data-qty="1">${parcel ? "Bu evi al" : "Al"}</button>
      ${i.arsa ? "" : `<button class="btn btn--ghost btn--sm" data-act="buy" data-loan="1" data-id="${i.id}" data-qty="1" title="Konut kredisiyle: peşinat kasadan, kalanı ${KREDI.konut.months} ay taksit">Krediyle al</button>`}
      <button class="btn btn--sell btn--sm" data-act="sellhome" data-id="${i.id}" title="Alışın %${Math.round(SIM.evKarOrani * 100)} fazlasına satılır, kâr en az ${fmtShort(SIM.evMinKar)} (oyun kuralı)">${parcel ? "Bu evi sat" : "Sat"} · <span data-f="sellv"></span></button>
      ${parcel ? "" : `<button class="btn btn--ghost btn--sm btn--map" data-act="gotohome" data-id="${i.id}" aria-label="Haritada göster">${icon("pin")}</button>`}
    </div>
  </article>`;
}
function rowSave(sv) {
  const steps = `<span class="act__cap">yatır</span>` + SAVE_STEPS.map((tl) => `<button class="btn btn--buy btn--sm" data-act="save" data-id="${sv.id}" data-tl="${tl}" aria-label="${fmtShort(tl)} yatır">${fmtShort(tl).replace(" TL", "")}</button>`).join("");
  return `<article class="row row--save" data-row="${sv.id}">
    <div class="row__icon">${icon(sv.icon)}</div>
    <div class="row__body"><h3 class="row__name">${sv.name}</h3>
      <p class="row__meta"><span class="mono" data-f="quote"></span><b class="mono" data-f="value"></b><span class="mono" data-f="pl"></span></p></div>
    <div class="row__actions row__actions--trade"><span class="act__grp act__grp--own">${qtyInput(sv.id, `${sv.name}: yatırılacak tutar, TL`, "tutar, TL", true)}<button class="btn btn--buy btn--sm" data-act="save" data-own="1" data-id="${sv.id}">Yatır</button></span>${QINFO}<span class="act__grp">${steps}</span><span class="act__grp">${sellFracs(sv.id)}</span></div>
  </article>`;
}

function refreshPanel(q) {
  for (const row of $$("#panel [data-row]")) {
    const qi = $(".qty", row);
    if (qi && qi.value) updateQty(row, q);
    const id = row.dataset.row, item = getItem(id);
    if (item && item.type === "biz") {
      const p = itemPrice(item, q), own = (S.biz && S.biz[id]) || [];
      setText(row, "price", fmtTL(p));
      const mon = own.reduce((a, b) => a + bizMonthly(item, b, q), 0);
      const earned = ((S.bizBook || {})[id] || {}).earned || 0;
      setText(row, "income", own.length ? `ayda ~${fmtShort(mon)} gelir${earned ? ` · şimdiye kadar +${fmtShort(earned)}` : ""}` : `ayda ~${fmtShort((p * bizBaseShare(item)) / item.game)} gelir · ${fmtNum(item.game, 1)} ayda öder`);
      setText(row, "owned", own.length ? `<span class="owned">${own.length} şube</span>` : "", true);
      const bb = $("[data-act=buy]", row);
      bb.disabled = S.finished || S.cash < p || own.length >= SIM.isletmeMaks;
      if (bb.textContent !== (own.length ? "Şube aç" : "Aç")) bb.textContent = own.length ? "Şube aç" : "Aç";
      const sb = $("[data-act=sellbiz]", row);
      sb.hidden = !own.length || S.finished;
      if (own.length) sb.title = `Bir şubeyi sat: ${fmtTL(bizValue(own[own.length - 1], item, q))} hemen`;
    } else if (item && item.type !== "home") {
      const p = itemPrice(item, q);
      setText(row, "price", p < 1000 ? fmtTL2(p) : fmtTL(p));
      if (item.vehicle) {
        const own = ownedVehicles(S, id), last = own[own.length - 1];
        const mv = last ? vehicleValue(last, S.day) : 0, gv = last ? galleryValue(last, S.day) : 0;
        setText(row, "owned", own.length ? `<span class="owned">${own.length} tane · ikinci el ${fmtShort(mv)}</span>` : "", true);
        for (const sb of $$("[data-act=sellcar]", row)) {
          sb.hidden = !own.length || S.finished;
          sb.title = !own.length ? "" : sb.dataset.mode === "ilan" ? `İlana koy: ${fmtTL(mv)}, ${SIM.aracIlanGun} gün içinde gelir` : `Galeriye sat: ${fmtTL(gv)} hemen`;
        }
      } else {
        const n = S.bought[id] || 0;
        const lock = item.needs && !hasLook(S, item.needs);
        setText(row, "owned", lock ? `<span class="need">elektrikli araç gerekiyor</span>` : n ? `<span class="owned">${fmtNum(n)} ${item.look === "at" ? "tay" : item.look === "ralli" ? "araç" : "adet"}${resaleRate(item) ? " · sahip olduklarım'dan satılır" : ""}</span>` : "", true);
        row.classList.toggle("is-locked", !!lock);
      }
      for (const b of $$("[data-act=buy]", row)) b.disabled = S.finished || S.cash < p;
    } else if (item && item.type === "home") {
      const p = itemPrice(item, q);
      setText(row, "price", fmtTL(p));
      setText(row, "rent", item.arsa ? "arsa · kira yok" : `kira ${fmtTL(homeRent(item, q))}/ay`);
      const n = S.homes[id] || 0, lv = S.live[id] || 0;
      const idx = row.dataset.idx != null ? Number(row.dataset.idx) : null;
      let ctl = "";
      if (idx != null) {
        const st = parcelStatus(id, idx);
        const isMain = st === "live" && S.mainHome === id && plotsOf(id)[0] === idx;
        ctl = S.finished ? "" : [
          st === "rent" ? `<button class="chip chip--live" data-act="live" data-id="${id}">burada otur</button>` : "",
          st === "live" ? `<button class="chip" data-act="unlive" data-id="${id}">kiraya ver</button>` : "",
          st === "live" && !isMain ? `<button class="chip" data-act="main" data-id="${id}">evim burası</button>` : "",
        ].join("");
        setText(row, "owned", st === "sale" ? (n ? `<span class="owned">bu semtte ${n} ${item.arsa ? "arsan" : "evin"} var</span>` : "") : "", true);
        for (const bb of $$("[data-act=buy]", row)) { bb.hidden = st !== "sale"; bb.disabled = S.finished || S.cash < (bb.dataset.loan ? p * (1 - ltvFor(p)) : p); }
        $("[data-act=sellhome]", row).hidden = st === "sale";
        if (n && st !== "sale") setText(row, "sellv", fmtShort(homeUnitValue(S, id, q)));
      } else {
        setText(row, "owned", !n ? "" : `<span class="owned">${n} ev${lv ? ` · ${lv} oturuyorsun` : ""}${n - lv ? ` · ${n - lv} kirada` : ""}</span>`, true);
        for (const bb of $$("[data-act=buy]", row)) bb.disabled = S.finished || S.cash < (bb.dataset.loan ? p * (1 - ltvFor(p)) : p);
        $("[data-act=sellhome]", row).hidden = !n;
        if (n) setText(row, "sellv", fmtShort(homeUnitValue(S, id, q)));
      }
      setText(row, "livectl", item.arsa ? "" : ctl, true);
      if (item.arsa && n && idx == null) setText(row, "owned", `<span class="owned">${n} arsan var</span><span class="owned__hint">Üstüne ev dikmek için haritada arsaya dokun</span>`, true);
    } else {
      const sv = SAVINGS.find((x) => x.id === id);
      if (!sv) continue;
      const p = savePrice(id, q), units = S.savings[id], value = units * p.sell;
      if (id === "mevduat") {
        setText(row, "quote", `yıllık %${fmtNum(q.depoRate * 100, 1)} · net %${fmtNum(q.depoRate * (1 - MACRO.stopaj.v) * 100, 1)}`);
        setText(row, "value", units ? fmtTL(value) : "");
        setText(row, "pl", S.income.faiz ? `<span class="up">faiz +${fmtShort(S.income.faiz)}</span>` : "", true);
      } else {
        if (id === "ppf") setText(row, "quote", `pay ${fmtNum(p.buy, 4)} TL · yıllık ~%${fmtNum(q.ppfRate * 100, 1)}`);
        else if (id === "hisse") setText(row, "quote", `pay ${fmtNum(p.buy, 4)} TL · yılbaşından ${p.buy >= 1 ? "+" : ""}%${fmtNum((p.buy - 1) * 100, 1)}`);
        else setText(row, "quote", `al ${fmtTL2(p.buy)} · boz ${fmtTL2(p.sell)}`);
        setText(row, "value", units ? `${fmtNum(units, sv.dec ?? 2)} ${sv.unit} = ${fmtTL(value)}` : "");
        const cost = S.savingsCost[id];
        if (units && cost) setText(row, "pl", plTxt(value / cost - 1), true);
        else setText(row, "pl", "", true);
      }
      for (const b of $$("[data-act=save]", row)) b.disabled = S.finished || S.cash < (id === "ceyrek" ? p.buy : 1);
      for (const b of $$("[data-act=unsave]", row)) b.disabled = S.finished || units <= 0;
    }
  }
  const ss = $("#saveSum");
  if (ss) {
    const tot = SAVINGS.reduce((a, sv) => a + S.savings[sv.id] * savePrice(sv.id, q).sell, 0);
    const cost = SAVINGS.reduce((a, sv) => a + (sv.id === "mevduat" ? S.savings[sv.id] - S.income.faiz : S.savingsCost[sv.id]), 0);
    const parts = SAVINGS.map((sv) => ({ sv, v: S.savings[sv.id] * savePrice(sv.id, q).sell })).filter((x) => x.v > 0);
    const html = tot > 0
      ? `<div class="savesum__top"><span>birikimin</span><b class="mono">${fmtTL(tot)}</b><span class="mono ${tot >= cost ? "up" : "down"}">${tot >= cost ? "+" : ""}${fmtShort(tot - cost)}</span></div>
         <div class="savesum__bar">${parts.map((x) => `<i style="flex:${x.v}" title="${esc(x.sv.name)}: ${fmtTL(x.v)}" class="c-${x.sv.group === "Kripto" ? "k" : x.sv.group === "Kıymetli maden" ? "m" : x.sv.group === "Döviz" ? "d" : "f"}"></i>`).join("")}</div>
         <div class="savesum__legend mono">${parts.map((x) => `<span>${esc(x.sv.name)} %${fmtNum((x.v / tot) * 100, 0)}</span>`).join("")}</div>`
      : `<p class="group__note">Henüz birikimin yok. Kasadaki para faiz kazanmıyor.</p>`;
    if (ss.dataset.html !== html) { ss.dataset.html = html; ss.innerHTML = html; }
  }
  const gar = $("#garage");
  if (gar) {
    const groups = {};
    for (const c of S.cars) (groups[c.id] = groups[c.id] || []).push(c);
    const pc = S.pendingSales.filter((p) => p.kind === "arac");
    const ids = Object.keys(groups);
    gar.hidden = !ids.length && !pc.length;
    const html = gar.hidden ? "" : `<div class="listhead"><h3 class="group__title">garajın</h3><span class="count">${S.cars.length} araç</span></div>
      <p class="group__note">İkinci el değeri Cardata endeksinin eğilimiyle ayda ~%${fmtNum(-SIM.aracIkinciElAylik * 100, 2)} düşer. Galeriye satarsan %${Math.round(SIM.aracSatisOrani * 100)}'i hemen; ikinci ele ilan verirsen tamamı ${SIM.aracIlanGun} gün içinde gelir.</p>
      <div class="rows">${ids.map((id) => {
        const it = getItem(id), last = groups[id][groups[id].length - 1];
        const mv = vehicleValue(last, S.day), gv = galleryValue(last, S.day);
        return `<article class="row row--spend"><div class="row__icon">${icon(it.look === "helikopter" ? "heli" : "car")}</div>
          <div class="row__body"><h3 class="row__name">${it.brand ? `<span class="row__brand">${esc(it.brand)}</span>` : ""}${esc(it.name)}</h3>
          <p class="row__meta"><b class="mono">${fmtTL(mv)}</b><span>ikinci el</span><span class="owned">${groups[id].length} tane</span></p></div>
          <div class="row__actions"><button class="btn btn--sell btn--sm" data-act="sellcar" data-mode="galeri" data-id="${id}">Galeriye sat · ${fmtShort(gv)}</button><button class="btn btn--ghost btn--sm" data-act="sellcar" data-mode="ilan" data-id="${id}">İlana koy · ${fmtShort(mv)}</button></div></article>`;
      }).join("")}</div>
      ${pc.length ? `<p class="group__note">İlandaki araçlar: ${pc.map((p) => `${esc(getItem(p.id).name)} (${fmtShort(p.value)}, ${p.readyDay - S.day} gün)`).join(" · ")}</p>` : ""}`;
    if (gar.dataset.html !== html) { gar.dataset.html = html; gar.innerHTML = html; }
  }
  const pend = $("#pending");
  if (pend) {
    const ph = S.pendingSales.filter((p) => p.kind !== "arac");
    const html = ph.length ? `<p class="group__note">Satıştaki evler: ${ph.map((p) => `${esc(getItem(p.id).name)} (${fmtShort(p.value)}, ${p.readyDay - S.day} gün)`).join(" · ")}</p>` : "";
    if (pend.innerHTML !== html) pend.innerHTML = html;
  }
}
function setText(row, f, v, html = false) {
  const el = row.querySelector(`[data-f="${f}"]`);
  if (!el) return;
  if (html) { if (el.innerHTML !== v) el.innerHTML = v; } else if (el.textContent !== v) el.textContent = v;
}

let tickerDay = -1;
function renderTicker(q) {
  if (tickerDay === S.day && $("#ticker").childElementCount) return;
  tickerDay = S.day;
  const q0 = quotes(M, 0);
  const ch = (a, b) => { const v = (b / a - 1) * 100; return Math.abs(v) < 0.05 ? "" : ` <i class="${v >= 0 ? "up" : "down"}">${v >= 0 ? "▲" : "▼"}%${fmtNum(Math.abs(v), 1)}</i>`; };
  const items = [
    `dolar <b>${fmtTL2(q.usd.buy)}</b>${ch(q0.usd.buy, q.usd.buy)}`,
    `euro <b>${fmtTL2(q.eur.buy)}</b>${ch(q0.eur.buy, q.eur.buy)}`,
    `gram altın <b>${fmtTL(q.gram.buy)}</b>${ch(q0.gram.buy, q.gram.buy)}`,
    `gümüş <b>${fmtTL2(q.gumus.buy)}</b>${ch(q0.gumus.buy, q.gumus.buy)}`,
    `bitcoin <b>${fmtShort(q.btc.buy)}</b>${ch(q0.btc.buy, q.btc.buy)}`,
    `mevduat <b>%${fmtNum(q.depoRate * 100, 1)}</b>`,
    `fiyatlar yılbaşından beri <b>+%${fmtNum((q.cpi - 1) * 100, 1)}</b>`,
    `simit <b>${fmtTL2(itemPrice(getItem("simit"), q))}</b>`,
    `istanbul'da ev <b>${fmtShort(itemPrice(getItem("ev-istanbul"), q))}</b>`,
  ].map((t) => `<span>${t}</span><span aria-hidden="true">✳</span>`).join("");
  $("#ticker").innerHTML = items + items;
}
function renderLog() {
  const ol = $("#log");
  const items = S.log.slice(0, 30);
  const key = items.length ? `${items.length}:${items[0].day}:${items[0].text}` : "0";
  if (ol.dataset.key === key) return;
  ol.dataset.key = key;
  ol.innerHTML = items.length ? items.map((l) => `<li><time>${shortDate(l.day)}</time><span>${esc(l.text)}</span></li>`).join("")
    : `<li class="paper__empty">Henüz bir şey almadın. Kasada ${fmtShort(JACKPOT.value)} var.</li>`;
  const fc = $("#fabCount");
  if (fc) fc.textContent = String(S.log.length);
}
function renderTotals(sum) {
  $("#paperTotals").innerHTML = `
    <div><span>Harcama (net)</span><span>${fmtTL(sum.spend)}</span></div>
    <div><span>İyilik</span><span>${fmtTL(sum.give)}</span></div>
    ${sum.loaned ? `<div><span>Verdiğin borç (dönmedi)</span><span>${fmtTL(sum.loaned)}</span></div>` : ""}
    <div><span>Evler</span><span>${fmtTL(sum.homesValue + sum.pending)}</span></div>
    ${sum.bizValue ? `<div><span>İşletmeler (devir değeri)</span><span>${fmtTL(sum.bizValue)}</span></div>` : ""}
    <div><span>Birikim</span><span>${fmtTL(sum.savingsValue)}</span></div>
    ${sum.vehiclesValue ? `<div><span>Araçlar (ikinci el)</span><span>${fmtTL(sum.vehiclesValue)}</span></div>` : ""}
    ${sum.goodsValue ? `<div><span>Eşyalar (ikinci el)</span><span>${fmtTL(sum.goodsValue)}</span></div>` : ""}
    ${sum.horsesValue ? `<div><span>Atlar</span><span>${fmtTL(sum.horsesValue)}</span></div>` : ""}
    ${sum.venturesValue ? `<div><span>Ortaklıklar (koyduğun)</span><span>${fmtTL(sum.venturesValue)}</span></div>` : ""}
    <div><span>Kasa</span><span>${fmtTL(S.cash)}</span></div>
    ${sum.borc ? `<div><span>Kredi borcu</span><span>−${fmtTL(sum.borc)}</span></div>` : ""}
    <div class="big"><span>Toplam servet</span><span>${fmtTL(sum.wealth)}</span></div>
    <button class="btn btn--ghost btn--block" type="button" id="boardOpen">Bu haftanın sıralaması</button>`;
}
function shortDate(day) { const d = dayToDate(day); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`; }

// ---------- Eylemler ----------
function onPanelClick(e) {
  const f = e.target.closest("button[data-f]");
  if (f && !f.dataset.act) {
    const v = f.dataset.v;
    if (f.dataset.f === "back") { filt.cat = null; filt.group = "hepsi"; filt.brand = "hepsi"; if (filt.q) { filt.q = ""; $("#search").value = ""; } }
    if (f.dataset.f === "cat") { filt.cat = filt.cat === v && !filt.q ? null : v; filt.group = "hepsi"; filt.brand = "hepsi"; if (filt.q) { filt.q = ""; $("#search").value = ""; } }
    if (f.dataset.f === "group") { filt.group = v; filt.brand = "hepsi"; }
    if (f.dataset.f === "afford") { filt.afford = !filt.afford; f.setAttribute("aria-pressed", String(filt.afford)); }
    if (f.dataset.f === "brand") filt.brand = v;
    if (f.dataset.f === "sort") { filt.sort = v; $$('[data-f="sort"]').forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === v))); }
    renderList();
    return;
  }
  const b = e.target.closest("button[data-act]");
  if (!b || !S) return;
  const id = b.dataset.id, act = b.dataset.act;
  if (act === "goto") { openTarget({ kind: "place", id: b.dataset.place }); return; }
  if (act === "seg") { investSeg = b.dataset.seg; view = { kind: "tab", tab: "invest", seg: investSeg }; showDrawer(); return; }
  if (act === "goto-invest") { openTab("invest", b.dataset.seg); return; }
  if (act === "gotohome") {
    const p = plotsOf(id), list = HOME_PARCELS[id];
    const idx = p.length ? p[0] : [...list.keys()][0];
    openTarget({ kind: "parcel", id, idx });
    return;
  }
  if (S.finished) return;
  if (act === "kredi") {
    const r = takeLoan(S, M, b.dataset.kind, Number(b.dataset.tl));
    if (!r.ok) { toast(r.reason === "limit" ? "Bu kredi için limitin yetmiyor." : "Kredi çekilemedi.", "info", "warn"); return; }
    toast(`${KREDI[b.dataset.kind].label}: +${fmtShort(r.amount)} kasada. Ayda ${fmtShort(r.loan.payment)} taksit, ${r.loan.months} ay.`, "bank"); sfx.coin();
    store.track("kredi_cek", { tur: b.dataset.kind, tutar: Math.round(r.amount) }); afterAction(); return;
  }
  if (act === "kredi-kapat") {
    const r = closeLoan(S, Number(b.dataset.i));
    if (!r.ok) { toast("Kasada kalan borcu kapatacak para yok.", "info", "warn"); return; }
    toast(`Kredi kapatıldı: −${fmtShort(r.amount)}.`, "bank"); store.track("kredi_kapat", {}); afterAction(); return;
  }
  if (act === "qmax") { const r = b.closest("[data-row]"), inp = r && $(".qty", r); if (inp) { inp.value = b.dataset.n; onQtyInput(inp); } return; }
  const qrow = b.closest("[data-row]"), qinp = qrow && (act === "buy" || b.dataset.own) ? $(".qty", qrow) : null;
  if (qinp && !updateQty(qrow)) { qinp.classList.remove("is-shake"); void qinp.offsetWidth; qinp.classList.add("is-shake"); $("[data-qinfo]", qrow).scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
  const want = qinp ? digits(qinp.value) : 0;
  if (b.dataset.own && !want) { qinp.focus(); return; }
  if (act === "charity") {
    const it = getItem(id), cost = itemPrice(it, quotes(M, S.day));
    if (S.cash < cost) { toast("Kasada bunun için yeterli para yok.", "info", "warn"); return; }
    openNameModal({
      title: it.build === "okul" ? "okulun adı ne olsun?" : "hastanenin adı ne olsun?",
      note: `${fmtTL(cost)}. Bina ${it.buildDays} gün sonra açılır (oyun kuralı) ve haritada adıyla görünür.`,
      value: `${S.name || "Talihli"} ${it.build === "okul" ? "İlkokulu" : "Hastanesi"}`, ok: "temeli at",
      onOk: (nm) => { const r = startCharity(S, M, id, nm); if (!r.ok) return; toast(`${nm} için temel atıldı.`, "heart"); sfx.coin(); store.track("hayir_yap", { kalem: id }); afterAction(); },
    });
    return;
  }
  if (act === "build") {
    const r = buildHouse(S, M, Number(b.dataset.idx));
    if (!r.ok) { if (r.reason === "para") toast("Kasada bunun için yeterli para yok.", "info", "warn"); return; }
    toast(`İnşaat başladı: −${fmtShort(r.amount)}. ${BUILD.evDays} günde biter.`, "home"); sfx.coin(); store.track("ev_dik", {}); afterAction(); return;
  }
  if (act === "quit") { openJob(true); return; }
  if (act === "partner-end") { endPartner(S); toast("Yollarınızı ayırdın. Aylık aktarım durdu.", "heart"); afterAction(); return; }
  if (act === "advisor") { const on = b.dataset.on === "1"; setAdvisor(S, on); toast(on ? "Finans danışmanı tuttun. Ay başında kasandaki fazlayı mevduata koyar." : "Danışmanla çalışmayı bıraktın.", "bank"); afterAction(); return; }
  if (act === "horse-on") { const h = S.horses[+b.dataset.i]; if (h) { h.on = !h.on; toast(h.on ? `${h.name} koşulara yazıldı.` : `${h.name} dinlenmeye alındı.`, "horse"); } afterAction(); return; }
  if (act === "horse-name") { const h = S.horses[+b.dataset.i]; if (h) openNameModal({ title: "atına ad ver", note: "Koşularda bu adla çıkar.", value: h.name, ok: "tamam", onOk: (v) => { h.name = v.slice(0, 22); afterAction(); } }); return; }
  if (act === "ralli-name") { openNameModal({ title: "takımına ad ver", note: "Ralli sonuçlarında bu adla görünür.", value: S.ralli.team || "", ok: "tamam", onOk: (v) => { S.ralli.team = v.slice(0, 22) || null; afterAction(); } }); return; }
  if (act === "race-watch") { S.raceWatch = !S.raceWatch; toast(S.raceWatch ? "Atın koşarken yarışı izleyeceksin." : "Koşular arka planda; sonuç bildirim olarak gelir.", "horse"); afterAction(); return; }
  if (act === "goto-at") { openTab("invest", "at"); return; }
  if (act === "adopt") { if (applyAdoption(S)) { toast(`Başvurun alındı. ${CHILD.wait} gün içinde çocuğun yanında olacak.`, "heart"); store.track("evlat_basvuru", {}); } afterAction(); return; }
  if (act === "buy") {
    const it = getItem(id);
    if (it && it.type === "biz" && !((S.biz || {})[id] || []).length && !S.bizNames[id]) {
      openNameModal({ title: "işletmene bir isim ver", note: "Şube açtıkça haritadaki ismin büyür.", value: `${S.name || "Talihli"} ${bizShort(it)}`, ok: "aç", onOk: (nm) => { S.bizNames[id] = nm; b.click(); } });
      return;
    }
    if (it && it.arsa) {
      const free = HOME_PARCELS["arsa-beykoz"].length - takenBy("arsa-beykoz", HOME_PARCELS["arsa-beykoz"]).size - (S.plots["arsa-beykoz"] || []).length;
      if (free <= 0) { toast("Satılık arsa kalmadı.", "info", "warn"); return; }
    }
    if (it && it.dream && S.cash < itemPrice(it, quotes(M, S.day))) { toast(`Kasan bunun ancak %${fmtNum((S.cash / itemPrice(it, quotes(M, S.day))) * 100, 1)}'i kadar.`, "bolt", "warn"); return; }
  }
  const row = b.closest(".row");
  const idx = row && row.dataset.idx != null ? Number(row.dataset.idx) : null;
  const item = getItem(id);
  let res;
  if (act === "buy") {
    const before = item && item.type === "home" ? plotsOf(id).slice() : null;
    res = b.dataset.loan && item && item.type === "home" ? buyHomeWithLoan(S, M, id) : buyItem(S, M, id, want || 1);
    if (res.ok && want) clearQty(id);
    if (res.ok && res.loan) toast(`Konut kredisi: peşinat ${fmtShort(res.down)}, ayda ${fmtShort(res.loan.payment)} taksit, ${res.loan.months} ay.`, "bank");
    if (res.ok) {
      sfx.coin();
      store.track("kalem_al", { kalem: id, adet: res.qty, tutar: Math.round(res.amount) });
      if (item.type === "home") {
        const p = S.plots[id] = before;
        const list = HOME_PARCELS[id];
        if (idx != null && !p.includes(idx) && p.length < list.length && !takenBy(id, list).has(idx)) p.push(idx); else plotsOf(id);
        if (item.arsa) toast("Arsa senin. Üstüne ev dikmek için haritada arsaya dokun.", "home");
        else if (res.moved) { moveTo(p, idx != null ? idx : p[p.length - 1], 0); toast("İlk evin: burada oturuyorsun. Arabaların bu evin garajına girer.", "home"); }
        else toast(`${item.name} alındı. Kiraya verdin; kirası ay başında gelir.`, "home");
        const at = idx != null ? idx : p[p.length - 1];
        city.spend({ kind: "parcel", id, idx: at }, `−${fmtShort(res.amount)}`);
        if (view && view.kind === "tab") city.focus({ kind: "parcel", id, idx: at }, drawerOffset());
      } else {
        const pl = placeOf(item);
        if (pl) city.spend({ kind: "place", id: pl }, `−${fmtShort(res.amount)}`);
        if (item.fly) city.fly(item.fly);
        if (item.id.startsWith("balon")) city.fly("balon");
        if (item.look === "helikopter") toast(livingIn(S).length ? `${item.name} evinin pistine iniyor.` : `${item.name} alındı. Bir eve geçince bahçende pist açılır.`, "heli");
        else if (item.vehicle) toast(livingIn(S).length ? `${item.name} yolda: evinin garajına giriyor.` : `${item.name} sokağa park etti. Bir ev alırsan garajına girer.`, "car");
        else if (item.type === "biz") toast(`${res.qty > 1 ? res.qty + " şube " : ""}${item.name}: ay başında gelir getirecek.`, "food");
        else if (item.look === "at") onHorseBought(item, res.qty || 1, res.amount / (res.qty || 1));
        else if (item.look === "ralli") onRalliBought(item, res.qty || 1, res.amount / (res.qty || 1));
        else if (item.id === "doner-dagit") toast("Döner standı vakfın önüne kuruldu; mahalleli sırada.", "food");
      }
    }
  } else if (act === "sellcar") {
    res = sellVehicle(S, id, b.dataset.mode || "galeri");
    if (res.ok) {
      const ic = item.look === "helikopter" ? "heli" : "car";
      if (res.mode === "ilan") toast(`${item.name} ikinci ele ilana kondu. ${res.days} gün içinde ${fmtShort(res.amount)} gelecek.`, ic);
      else toast(`${item.name} galeriye satıldı: +${fmtShort(res.amount)} (${fmtShort(res.loss)} kayıp)`, ic);
      store.track("kalem_sat", { kalem: id, tutar: Math.round(res.amount), yol: res.mode });
    }
  } else if (act === "sellbiz") {
    res = sellBiz(S, id, M);
    if (res.ok) { toast(`Bir şube satıldı: +${fmtShort(res.amount)}`, item.icon || "food"); store.track("kalem_sat", { kalem: id, tutar: Math.round(res.amount), yol: "devir" }); }
  } else if (act === "sellgoods") {
    res = sellGoods(S, M, id, Number(b.dataset.n || 1));
    if (res.ok) { toast(`${res.qty > 1 ? res.qty + " × " : ""}${item.name} ikinci ele satıldı: +${fmtShort(res.amount)}`, item.icon || "bag"); sfx.coin(); store.track("kalem_sat", { kalem: id, tutar: Math.round(res.amount), yol: "ikinci-el" }); }
  } else if (act === "sellhorse") {
    res = sellHorse(S, Number(b.dataset.i));
    if (res.ok) { toast(`${res.name} satıldı: +${fmtShort(res.amount)}`, "horse"); sfx.coin(); store.track("kalem_sat", { kalem: "at", tutar: Math.round(res.amount) }); }
  } else if (act === "sellralli") {
    res = sellRalliCar(S, Number(b.dataset.i));
    if (res.ok) { toast(`Ralli aracı ve markadaki payı satıldı: +${fmtShort(res.amount)}`, "car"); sfx.coin(); store.track("kalem_sat", { kalem: "ralli", tutar: Math.round(res.amount) }); }
  } else if (act === "sellvent") {
    res = sellVenture(S, Number(b.dataset.i));
    if (res.ok) { toast(`Hisseni geri sattın: +${fmtShort(res.amount)}`, "coin"); store.track("ortaklik_sat", { tutar: Math.round(res.amount) }); }
  } else if (act === "live") {
    res = setLive(S, id, true);
    if (res.ok) {
      const p = plotsOf(id);
      if (idx != null) moveTo(p, idx, 0);
      toast(`Artık ${loc(item.semt || item.yer || "İstanbul")} oturuyorsun. Arabaların bu evin garajına geçiyor.`, "home");
    }
  } else if (act === "unlive") {
    res = setLive(S, id, false);
    if (res.ok) {
      const p = plotsOf(id);
      if (idx != null) moveTo(p, idx, S.live[id] || 0);
      toast(livingIn(S).length ? "Kiraya verildi. Kirası ay başında gelir." : "Kiraya verildi. Artık kiradasın; arabaların sokakta.", "home");
    }
  } else if (act === "main") {
    res = setMainHome(S, id);
    if (res.ok && idx != null) moveTo(plotsOf(id), idx, 0);
  } else if (act === "sellhome") {
    const p = plotsOf(id);
    const target = idx != null && p.includes(idx) ? idx : p[p.length - 1];
    if (target != null && p.indexOf(target) < (S.live[id] || 0)) { setLive(S, id, false); moveTo(p, target, S.live[id] || 0); }
    res = sellHome(S, M, id);
    if (res.ok) {
      const k = p.indexOf(target); if (k >= 0) p.splice(k, 1);
      toast(`Satışa çıktı. ${SIM.konutSatisGun} gün içinde ${fmtShort(res.amount)} gelecek.`, "home");
      store.track("kalem_sat", { kalem: id, tutar: Math.round(res.amount) });
    }
  } else if (act === "save") {
    res = buySaving(S, M, id, b.dataset.own ? want : Number(b.dataset.tl));
    if (res.ok && b.dataset.own) { clearQty(id); toast(`${fmtTL(res.amount)} yatırdın.`, "bank"); sfx.coin(); }
    if (res.ok) { store.track("birikim_al", { arac: id, tutar: Math.round(res.amount) }); if (view && view.kind === "place") city.spend({ kind: "place", id: view.id }, `−${fmtShort(res.amount)}`); }
  } else if (act === "unsave") {
    res = sellSaving(S, M, id, Number(b.dataset.frac));
    if (res.ok) store.track("birikim_boz", { arac: id, tutar: Math.round(res.amount) });
  }
  if (!res || !res.ok) {
    if (res && res.reason === "para") toast("Kasada bunun için yeterli para yok.", "info", "warn");
    if (res && res.reason === "arac") toast("Önce bir elektrikli araç al. Galeride Togg, Tesla ve diğerleri var.", "car", "warn");
    if (res && res.reason === "garaj") toast(`En fazla ${SIM.aracMaks} aracın olabiliyor. Yer açmak için birini sat.`, "car", "warn");
    if (res && res.reason === "maks") toast(`Bu işletmeden en fazla ${SIM.isletmeMaks} şube açabilirsin.`, "info", "warn");
    return;
  }
  if (row && row.isConnected) { row.classList.remove("is-flash"); void row.offsetWidth; row.classList.add("is-flash"); }
  if (view && (view.kind === "parcel" || (view.kind === "tab" && (view.tab === "own" || (view.tab === "invest" && view.seg === "at"))))) renderPanel();
  refresh();
  store.saveGame(S);
}
function loc(il) {
  const v = [...il.toLocaleLowerCase("tr")].filter((c) => "aeıioöuü".includes(c)).pop();
  const hard = "çfhkpsşt".includes(il.toLocaleLowerCase("tr").slice(-1));
  return `${il}'${hard ? "t" : "d"}${"aıou".includes(v) ? "a" : "e"}`;
}

// ---------- Ay özeti ----------
function snapshot() {
  const sum = summary(S, M);
  const I = S.income;
  return { day: S.day, wealth: sum.wealth, out: sum.spend + sum.give, cpi: sum.q.cpi, usd: sum.q.usd.buy, gram: sum.q.gram.buy,
    maas: I.maas || 0, faiz: I.faiz || 0, kira: I.kira || 0, isletme: I.isletme || 0, yaris: I.yaris || 0, ortaklik: I.ortaklik || 0, deger: (I.piyasa || 0) + (I.emlak || 0),
    bizE: Object.fromEntries(Object.entries(S.bizBook || {}).map(([id, b]) => [id, b.earned])),
    gider: Object.values(S.giderler || {}).reduce((a, b) => a + b, 0), giderE: { ...(S.giderler || {}) },
    vergi: Object.values(((S.vergi || {}).paid) || {}).reduce((a, b) => a + b, 0), faizK: I.kredFaiz || 0,
    ralliD: (S.ralli && S.ralli.deger) || 0, ralliG: (S.ralli && S.ralli.gider) || 0 };
}
function showMonth(newMonth) {
  const prev = monthSnap, now = snapshot();
  monthSnap = now;
  if (skipMonths || !prev) return;
  const finished = monthName((newMonth + 11) % 12);
  const pct = (a, b) => (b / a - 1) * 100, cls = (v) => (v >= 0 ? "up" : "down"), sign = (v) => (v >= 0 ? "+" : "−");
  const dW = now.wealth - prev.wealth;
  const inf = pct(prev.cpi, now.cpi), usd = pct(prev.usd, now.usd), gold = pct(prev.gram, now.gram);
  $("#monthScene").dataset.tone = ["koyu", "mavi", "acik", "kagit"][(newMonth - 1) % 4];
  $("#monthTitle").textContent = `${finished} bitti.`;
  $("#monthTitle").style.animation = "none"; void $("#monthTitle").offsetWidth; $("#monthTitle").style.animation = "";
  $("#monthEyebrow").textContent = `ay özeti · ${((newMonth + 11) % 12) + 1}/12`;
  // Toplam kazanç: maaş ve yatırım gelirleri + yatırımlarının değer değişimi
  const parts = [["Maaş", "maas"], ["Faiz", "faiz"], ["Kira", "kira"], ["İşletmeler", "isletme"], ["At yarışı", "yaris"], ["Ortaklıklar", "ortaklik"], ["Ralli markası", "ralliD"], ["Ralli giderleri", "ralliG", -1], ["Yatırımlarının değeri", "deger"], ["Yaşam giderleri", "gider", -1], ["Vergi ve sigorta", "vergi", -1], ["Kredi faizi", "faizK", -1]]
    .map(([l, k, sg]) => [l, ((now[k] || 0) - (prev[k] || 0)) * (sg || 1)]).filter(([, v]) => Math.abs(v) >= 1);
  const giderLines = Object.keys(GIDER_LABELS).map((k) => [k, ((now.giderE || {})[k] || 0) - ((prev.giderE || {})[k] || 0)]).filter(([, v]) => v >= 1)
    .map(([k, v]) => `<div class="sub"><dt>${esc(GIDER_LABELS[k])}</dt><dd class="down">−${fmtShort(v)}</dd></div>`).join("");
  const total = parts.reduce((a, [, v]) => a + v, 0);
  $("#monthTotal").innerHTML = `<span>bu ay net kazancın</span><b class="mono ${cls(total)}">${total >= 0 ? "▲ +" : "▼ −"}${fmtShort(Math.abs(total))}</b>`;
  // İşletmeler satırının altında işletme işletme döküm
  const bizLines = Object.entries(now.bizE || {}).map(([id, e]) => [id, e - ((prev.bizE || {})[id] || 0)]).filter(([, v]) => v >= 1)
    .map(([id, v]) => { const it = getItem(id); return `<div class="sub"><dt>${esc(S.bizNames[id] || (it ? bizShort(it) : id))}${(S.biz[id] || []).length > 1 ? ` · ${S.biz[id].length} şube` : ""}</dt><dd class="up">+${fmtShort(v)}</dd></div>`; }).join("");
  $("#monthStats").innerHTML = parts.map(([l, v]) => `<div><dt>${l}</dt><dd class="${cls(v)}">${sign(v)}${fmtShort(Math.abs(v))}</dd></div>${l === "İşletmeler" ? bizLines : l === "Yaşam giderleri" ? giderLines : ""}`).join("") + `
    <div><dt>Servetin</dt><dd class="${cls(dW)}">${sign(dW)}${fmtShort(Math.abs(dW))}</dd></div>
    <div><dt>Harcadın ve verdin</dt><dd>${fmtShort(now.out - prev.out)}</dd></div>
    <div><dt>Fiyatlar</dt><dd>%${fmtNum(inf, 1)} arttı</dd></div>
    <div><dt>Dolar</dt><dd class="${cls(usd)}">${sign(usd)}%${fmtNum(Math.abs(usd), 1)}</dd></div>
    <div><dt>Gram altın</dt><dd class="${cls(gold)}">${sign(gold)}%${fmtNum(Math.abs(gold), 1)}</dd></div>`;
  $("#monthNote").textContent = S.cash > 0.25 * JACKPOT.value ? `Kasanda hâlâ ${fmtShort(S.cash)} duruyor; nakit enflasyon karşısında erir. Yatırım'a bak.` : `Yılın ${12 - ((newMonth + 11) % 12) - 1} ayı kaldı.`;
  $("#monthContinue").textContent = `${monthName(newMonth % 12)} ile devam et`;
  $("#skipMonths").checked = skipMonths;
  openOverlay("#monthModal");
  softFocus("#monthContinue");
}

// ---------- Bitiş ve fiş ----------
function finish(manual) {
  if (!S) return;
  if (manual && !S.finished) { S.finished = true; S.log.unshift({ day: S.day, text: "Yıl erken bitirildi" }); }
  hideEvent();
  store.saveGame(S, { now: true });
  refresh();
  const canvas = $("#receiptCanvas");
  drawReceipt(canvas, S, M, SITE);
  if (document.fonts) document.fonts.load('860 40px "Archivo"').then(() => drawReceipt(canvas, S, M, SITE));
  store.track("yil_bitir", { gun: S.day, servet_milyon: Math.round(summary(S, M).wealth / 1e6) });
  const cb = $("#continueBtn");
  cb.hidden = !canContinue(S); cb.textContent = nextYearLabel();
  renderBoard();
  openOverlay("#receiptModal");
}
// ---------- Haftalık sıralama ----------
function netScore() {
  const sum = summary(S, M), vy = vergiYuku(S, M);
  return { wealth: Math.round(sum.wealth - vy.toplam), real: Math.round((sum.wealth - vy.toplam) / sum.q.cpi), vergi: vy.toplam };
}
async function renderBoard(where = "#board") {
  const box = $(where);
  if (!box || !S) return;
  const seed = S.seed, net = netScore();
  if (!store.canBoard()) {
    box.innerHTML = `<h3 class="board__title">bu haftanın sıralaması</h3><p class="group__note">${PREVIEW ? "Önizlemede sıralama kapalı; canlı sitede çalışır." : "Sıralama için bağlantı gerekiyor."}</p>`;
    return;
  }
  box.innerHTML = `<h3 class="board__title">bu haftanın sıralaması · <span class="mono" style="text-transform:none">${esc(seed)}</span></h3><p class="group__note">Yükleniyor…</p>`;
  let list = [], mine = null;
  try { [list, mine] = await Promise.all([store.topScores(seed, 20), store.myScore(seed)]); }
  catch (e) { box.innerHTML = `<h3 class="board__title">bu haftanın sıralaması</h3><p class="group__note">Sıralama şu an açılamadı.</p>`; return; }
  const me = store.myUid();
  const rank = list.findIndex((x) => x.uid === me) + 1;
  const rows = list.slice(0, 10).map((x, i) => `<li class="${x.uid === me ? "is-me" : ""}"><span class="mono">${i + 1}.</span><span>${esc(x.name)}</span><span class="mono">${fmtShort(x.wealth)}</span></li>`).join("");
  const canJoin = S.finished;
  box.innerHTML = `<h3 class="board__title">bu haftanın sıralaması · <span class="mono" style="text-transform:none">${esc(seed)}</span></h3>
    ${rows ? `<ol class="board__list">${rows}</ol>` : `<p class="group__note">Bu senaryoda henüz kimse yok. İlk sen ol.</p>`}
    ${mine ? `<p class="group__note">Listede <b>${esc(mine.name)}</b> adıyla ${rank ? `${rank}. sıradasın` : "varsın (ilk 20'nin dışında)"}: ${fmtTL(mine.wealth)}.</p>` : ""}
    <p class="group__note">Sıralama yıl sonu net servetine göre: krediler ve ödenecek vergiler (şu an ~${fmtShort(net.vergi)}) düşülür. Senin net servetin ${fmtTL(net.wealth)}.</p>
    <div class="board__actions">
      ${canJoin ? `<button class="btn btn--accent btn--sm" type="button" data-board="join">${mine ? "Sıramı güncelle" : "Sıralamaya katıl"}</button>` : `<span class="group__note">Yılı bitirince katılabilirsin.</span>`}
      ${mine ? `<button class="btn btn--ghost btn--sm" type="button" data-board="leave">Listeden çık</button>` : ""}
      <button class="btn btn--ghost btn--sm" type="button" data-board="dare">Arkadaşına meydan oku</button>
    </div>
    ${canJoin && !mine ? `<p class="group__note">Katılırsan oyundaki adın (<b>${esc(S.name || "")}</b>) ve net servetin bu senaryoyu oynayan herkese görünür.</p>` : ""}`;
}
async function onBoardClick(e) {
  const b = e.target.closest("[data-board]");
  if (!b || !S) return;
  const what = b.dataset.board, box = b.closest(".board");
  if (what === "join") {
    const net = netScore();
    b.disabled = true;
    try {
      await store.submitScore(S.seed, { name: (S.name || "Talihli").slice(0, 22), wealth: net.wealth, real: net.real, day: S.day, years: S.years || 1, badges: badgeCount(S) });
      store.track("siralama_katil", { senaryo: S.seed });
      toast("Sıralamaya katıldın.", "spark");
    } catch (err) { toast("Sıralamaya yazılamadı. Biraz sonra tekrar dener misin?", "info", "warn"); }
    renderBoard("#" + box.id);
  }
  if (what === "leave") { try { await store.removeScore(S.seed); toast("Listeden çıktın."); } catch (err) { /* sessiz */ } renderBoard("#" + box.id); }
  if (what === "dare") {
    const url = `${KOK}?meydan=${encodeURIComponent(S.seed)}&kim=${encodeURIComponent((S.name || "").slice(0, 22))}`;
    const text = `1 milyar TL ile ${S.seed} senaryosunda ${fmtShort(netScore().wealth)} net servetle bitirdim. Aynı yılı sen oyna:`;
    store.track("meydan_paylas", {});
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (err) { if (err.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast("Meydan okuma linki kopyalandı.", "spark"); }
    catch (err) { toast(url, "info"); }
  }
}
// İki ayrı oyun bulunduysa (bulut ve bu tarayıcı): oyuncu seçer, seçilmeyen yedek olarak saklanır
function askSaveChoice(cloud, local) {
  return new Promise((resolve) => {
    const card = (g, where, key) => {
      let w = 0; try { w = summary(g, buildMarket(g.seed)).wealth; } catch (e) { w = g.cash; }
      const sum = { wealth: w };
      return `<button class="savecard" type="button" data-pick="${key}"><span class="savecard__where mono">${where}</span><b>${esc(g.name || "Talihli")}</b><span class="mono">${esc(fmtGameDate(g.day))} · ${g.day}. gün</span><span class="mono">kasa ${fmtShort(g.cash)} · servet ${fmtShort(sum.wealth)}</span></button>`;
    };
    $("#saveBody").innerHTML = `<p>Hesabında ve bu tarayıcıda iki ayrı oyun var. Hangisiyle devam edelim?</p>
      <div class="savecards">${card(local, "bu tarayıcıda", "local")}${card(cloud, "hesabında", "cloud")}</div>
      <p class="group__note">Seçmediğin oyun bu tarayıcıda yedek olarak saklanır.</p>`;
    for (const b of $$("[data-pick]", $("#saveBody"))) b.addEventListener("click", () => {
      const keep = b.dataset.pick === "local" ? local : cloud, other = keep === local ? cloud : local;
      store.keepChoice(keep, other);
      store.track("kayit_secim", { secim: b.dataset.pick });
      closeOverlay("#saveModal");
      resolve(keep);
    });
    openOverlay("#saveModal");
  });
}
function resume() {
  const r = continueGame(S);
  if (!r.ok) return;
  closeOverlay("#receiptModal");
  toast(`${r.year} başladı. Evlerin, arabaların ve birikimin seninle.`, "spark");
  showEvent();
  store.track("yil_devam", { yil: r.year });
  store.saveGame(S, { now: true });
  refresh(); if (view) renderPanel();
}
function nextYearLabel() { return S.day >= endDay(S.years || 1) ? `${yearOfDay(S.day)}'e devam et` : "kaldığın yerden devam et"; }
async function shareReceipt() {
  const blob = await canvasToBlob($("#receiptCanvas"));
  const file = new File([blob], "talihli-fis.png", { type: "image/png" });
  const text = `1 milyar TL'm olsa böyle yapardım. Sen olsan ne yapardın? ${KOK}`;
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); store.track("fis_paylas", { yontem: "paylas" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  downloadReceipt();
}
async function downloadReceipt() {
  const blob = await canvasToBlob($("#receiptCanvas"));
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: "talihli-fis.png" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  store.track("fis_paylas", { yontem: "indir" });
}

// ---------- Katmanlar ----------
function setupModals() {
  for (const b of $$("[data-close]")) { b.innerHTML = icon("close"); b.addEventListener("click", () => closeOverlay(b.closest(".overlay"))); }
  $("#monthContinue").addEventListener("click", () => { skipMonths = $("#skipMonths").checked; closeOverlay("#monthModal"); });
  $("#shareBtn").addEventListener("click", shareReceipt);
  $("#downloadBtn").addEventListener("click", downloadReceipt);
  $("#continueBtn").addEventListener("click", resume);
  $("#raceOk").addEventListener("click", () => closeOverlay("#raceModal"));
  $("#againBtn").addEventListener("click", () => { closeOverlay("#receiptModal"); closeDrawer(); openOverlay("#intro"); $("#resumeBtn").hidden = true; });
  for (const o of $$(".overlay")) o.addEventListener("click", (e) => { if (e.target === o && o.id !== "intro" && o.id !== "monthModal" && o.id !== "saveModal") closeOverlay(o); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-board]")) onBoardClick(e); if (e.target.closest("#boardOpen")) { openOverlay("#boardModal"); renderBoard("#board2"); } });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = $$(".overlay").find((o) => !o.hidden);
    if (open && open.id === "monthModal") $("#monthContinue").click();
    else if (open && open.id !== "intro" && open.id !== "saveModal") closeOverlay(open);
  });
}
function openOverlay(sel) { const el = typeof sel === "string" ? $(sel) : sel; el.hidden = false; }
function closeOverlay(sel) {
  const el = typeof sel === "string" ? $(sel) : sel;
  el.hidden = true; lastT = performance.now();
  if (el.id === "accountModal" && accountChoice) resolveAccountChoice(true);
  if (el.id === "raceModal") { cancelAnimationFrame(raceAnim); sfx.raceStop(); }
}
function anyOverlayOpen() { return $$(".overlay").some((o) => !o.hidden) || !$("#coach").hidden; }
function onTipClick(e) {
  const t = e.target.closest(".tip");
  $$(".tip[data-open]").forEach((x) => { if (x !== t) x.removeAttribute("data-open"); });
  if (t) t.toggleAttribute("data-open");
}
function toast(text, ic = "spark", kind = "") {
  const el = document.createElement("div");
  el.className = `toast ${kind ? "toast--" + kind : ""}`;
  el.innerHTML = `${icon(ic)}<span>${esc(text)}</span>`;
  $("#toasts").appendChild(el);
  while ($("#toasts").childElementCount > 3) $("#toasts").firstElementChild.remove();
  setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 260); }, 2800);
}

// ---------- Aile ve çevre olayları ----------
function dailyScenario() {
  for (const e of lifeDaily(S, M)) {
    if (view) setTimeout(renderPanel, 0);
    if (e.type === "ev-bitti") { toast(e.moved ? "Arsandaki evin bitti; artık orada oturuyorsun." : "Arsandaki evin bitti. Kiraya verdin.", "home"); sfx.fanfare(); }
    if (e.type === "hayir-acildi") { toast(`${e.b.name} açıldı.`, "heart"); sfx.fanfare(); }
    if (e.type === "cocuk-geldi") { toast("Evlat edinme süreci tamamlandı. Çocuğun artık seninle.", "heart"); sfx.babble("cocuk", 6); }
  }
  const race = raceDaily(S, M);
  if (race) onRace(race);
  const ral = ralliDaily(S, M);
  if (ral) onRalli(ral);
  for (const e of evTick(S, M)) {
    if (e.type === "olay-gecti") hideEvent();
    if (e.type === "borc-dondu") toast(`${e.sc.who} borcunu ödedi: +${fmtShort(e.amount)}`, "coin");
    if (e.type === "borc-batti") toast(`${e.sc.who} borcunu ödeyemedi. ${fmtShort(e.amount)} gitti.`, "info", "warn");
    if (e.type === "ortaklik") {
      const line = e.sc ? e.sc.line : "Ortaklık", g = e.v.payout - e.v.amount;
      if (!e.v.payout) toast(`${line} battı. Koyduğun ${fmtShort(e.v.amount)} gitti.`, "info", "warn");
      else toast(`${line} sonuçlandı: +${fmtShort(e.v.payout)} (${g >= 0 ? "kâr" : "zarar"} ${fmtShort(Math.abs(g))})`, "coin", g >= 0 ? "" : "warn");
      if (e.v.payout > e.v.amount) sfx.coin();
      if (view && view.kind === "tab" && view.tab === "own") renderPanelSoon();
    }
  }
  const sc = maybeStart(S);
  if (sc) { showEvent(); eventSound(sc); store.track("olay_goster", { olay: sc.id }); }
}
function showEvent() {
  const card = $("#evCard"), a = S && !S.finished && S.ev && S.ev.active;
  const sc = a && scenario(a.id);
  if (!sc) { card.hidden = true; return; }
  const item = sc.item ? getItem(sc.item) : null;
  card.innerHTML = `
    <button class="evcard__mini" type="button" data-ev="expand"><span class="evcard__icon">${icon(sc.icon)}</span><span><b>${esc(sc.who)}</b> yanıt bekliyor</span><span class="evcard__go">yanıtla</span></button>
    <div class="evcard__head">
      <span class="evcard__icon">${icon(sc.icon)}</span>
      <p class="evcard__who">${esc(sc.who)}</p>
      <button class="evcard__x" type="button" data-ev="ignore" aria-label="Görmezden gel">${icon("close")}</button>
    </div>
    <p class="evcard__text">${esc(a.again && sc.again ? sc.again : sc.text)}</p>
    <p class="evcard__price"><b class="mono" id="evPrice"></b>${item ? `<span>${esc(item.name)}</span>` : ""}</p>
    ${evNote(sc) ? `<p class="evcard__note">${esc(evNote(sc))}</p>` : ""}
    <div class="evcard__actions">
      <button class="btn btn--accent btn--sm" type="button" data-ev="yes">${esc(sc.yes)}</button>
      <button class="btn btn--ghost btn--sm" type="button" data-ev="no">${esc(sc.no)}</button>
    </div>
    <div class="evcard__time" aria-hidden="true"><i id="evTime"></i></div>`;
  card.hidden = false;
  card.classList.remove("is-in", "is-out"); void card.offsetWidth; card.classList.add("is-in");
  updateEvent();
  if (sheetTall) setSheet(true, false);
}
function evNote(sc) {
  if (sc.kind === "venture") { const r = VENTURE_RISK[sc.risk] || VENTURE_RISK.orta; return `${r.label[0].toLocaleUpperCase("tr")}${r.label.slice(1)}. Sonuç yaklaşık ${sc.months} ay sonra: para katlanabilir ya da batabilir (olasılıklar oyun kuralı). Erken çıkarsan koyduğunun ${yuzde(RESALE.venture)} döner.`; }
  if (sc.kind === "job") return "Kabul edersen hafta içi 09.00–18.00 iş yerindesin; maaş her ay başı kasana girer. İstediğin zaman istifa edersin.";
  return sc.note || "";
}
function hideEvent() {
  const card = $("#evCard");
  if (card.hidden) return;
  card.classList.add("is-out");
  setTimeout(() => { if (card.classList.contains("is-out")) { card.hidden = true; card.classList.remove("is-out"); if (sheetTall) setSheet(true); } }, 220);
}
// Tutar ve "kasan yetmiyor" durumu: fiyatlar her gün değiştiği için her yenilemede
function updateEvent() {
  const card = $("#evCard"), a = S && S.ev && S.ev.active;
  if (card.hidden || !a) return;
  const sc = scenario(a.id), p = scenarioPrice(S, M, sc), yes = $("[data-ev=yes]", card);
  $("#evPrice").textContent = sc.kind === "partner" ? `ayda ${fmtTL(PARTNER.monthly)}` : sc.kind === "job" ? `ayda ~${fmtTL(JOB.salary * (sc.pay || 1) * quotes(M, S.day).cpi)} maaş` : fmtTL(p);
  $("#evPrice").parentElement.hidden = sc.kind === "fame";
  const short = S.cash < p;
  yes.disabled = short || S.finished;
  yes.title = short ? "Kasada yeterli para yok" : "";
}
// Kartın altındaki çizgi: kalan süre (oyun zamanı)
function eventTimer() {
  const a = S.ev && S.ev.active, bar = $("#evTime");
  if (!a || !bar) return;
  const left = (a.until + 1 - (S.day + acc / DAY_MS)) / (EVENT_WAIT + 1);
  bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left)).toFixed(3)})`;
}
function onEventClick(e) {
  const b = e.target.closest("[data-ev]");
  if (!b || !S || !S.ev || !S.ev.active || S.finished) return;
  const choice = b.dataset.ev, id = S.ev.active.id, sc = scenario(id);
  if (choice === "expand") { closeDrawer(); return; }
  const res = evResolve(S, M, choice);
  if (!res.ok) {
    if (res.reason === "para") toast("Kasada bunun için yeterli para yok.", "info", "warn");
    if (res.reason === "maks") toast(`Bu işletmeden en fazla ${SIM.isletmeMaks} şube açabilirsin.`, "info", "warn");
    return;
  }
  store.track("olay_sec", { olay: id, secim: choice, tutar: Math.round(res.amount || 0) });
  hideEvent();
  try { eventFeedback(choice, sc, res); } catch (err) { console.error(err); }
  refresh();
  if (view) renderPanel();
  store.saveGame(S);
}
function eventFeedback(choice, sc, res) {
  if (choice === "yes") {
    const item = sc.item ? getItem(sc.item) : null;
    const pl = item && sc.kind === "buy" ? placeOf(item) : null;
    if (pl) city.spend({ kind: "place", id: pl }, `−${fmtShort(res.amount)}`);
    if (item && item.vehicle && sc.kind === "buy") toast(livingIn(S).length ? `${item.name} yolda: evinin garajına giriyor.` : `${item.name} sokağa park etti.`, "car");
    else if (sc.kind === "loan") toast(`${sc.who} ${fmtShort(res.amount)} aldı. Bakalım geri ödeyecek mi?`, "coin");
    else if (sc.kind === "fame") toast(`Röportaj verdin. Bilinirlik ${S.fame || 0}/5`, sc.icon);
    else if (sc.kind === "partner") toast(`Eski sevgilinle yeniden birliktesin. Her ay ${fmtShort(PARTNER.monthly)} aktarırsın.`, sc.icon);
    else if (sc.kind === "venture") toast(`Ortak oldun: −${fmtShort(res.amount)}. Sonuç yaklaşık ${sc.months} ay sonra; Sahip olduklarım › ortaklıklar.`, "coin");
    else if (sc.kind === "job") toast(`Yeniden maaşlı çalışıyorsun: ayda ~${fmtShort(salaryNow(S, M))}.`, "card");
    else toast(`${sc.line || (item && item.name) || sc.who}: −${fmtShort(res.amount)}`, sc.icon);
  } else if (choice === "no") toast(sc.noLog ? `${sc.noLog}.` : "Geri çevirdin.", "info");
}

// ---------- Hesap ----------
let account = { mode: "local" };
function renderAccountChip(info) {
  account = { ...account, ...info };
  const btn = $("#accountBtn");
  const u = account.user, saved = account.mode === "cloud" && u && !u.anonymous;
  const label = saved ? playerName(u) : account.mode === "cloud" ? "Misafir · kaydet" : "Misafir";
  btn.innerHTML = `<span class="account__avatar">${icon("user")}${account.mode === "cloud" ? `<span class="account__dot ${saved ? "account__dot--ok" : ""}"></span>` : ""}</span><span class="account__label">${esc(label)}</span>`;
  btn.setAttribute("aria-label", saved ? `Hesabım: ${label}` : "Hesap: misafir olarak oynuyorsun");
  btn.title = saved ? label : "Hesap";
  checkSaveBanner();
}
// Hesap çipinde e-posta değil, oyuncunun açılışta yazdığı ad görünür
function playerName(u) {
  let local = "";
  try { local = localStorage.getItem("talihli.ad") || ""; } catch (e) { /* depolama kapalı */ }
  const google = u && u.name ? u.name.split(" ")[0] : "";
  return (S && S.name) || local || google || "Hesabım";
}
// 2. ay bittikten sonra misafir oyuncuya altta "Google ile kaydet" bandı; "Sonra" derse 3 ay sonra yine
function checkSaveBanner() {
  const el = $("#gBanner");
  const guest = PREVIEW || (account.mode === "cloud" && (!account.user || account.user.anonymous));
  let show = false;
  if (S && guest && !S.finished) {
    let later = -99;
    try { later = Number(localStorage.getItem("talihli.kaydetSonra") ?? -99); } catch (e) { /* depolama kapalı */ }
    const m = monthIndex(S.day);
    show = m >= 2 && m >= later + 3;
  }
  if (el.hidden === !show) return;
  el.hidden = !show;
  if (show) { el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in"); store.track("kaydet_bandi"); }
}
function avatarPicker() {
  return S ? `<p class="group__note">Avatarın</p><div class="avatar-pick">${["kadin", "erkek"].map((g) => `<button class="avatar-pick__btn" type="button" data-setavatar="${g}" aria-pressed="${S.avatar === g}"><img src="img/iso/av-${g}-on.webp" alt="" width="40" height="120"><span>${g === "kadin" ? "Kadın" : "Erkek"}</span></button>`).join("")}</div>` : "";
}
function openAccount() {
  const body = $("#accountBody");
  if (account.mode !== "cloud") {
    body.innerHTML = `${avatarPicker()}<p>Hesap özelliği yayında açılacak. Şimdilik oyunun yalnızca bu tarayıcıda saklanıyor.</p>
      <div class="sheet__actions"><button class="btn btn--danger" id="resetLocal" type="button">Oyunu sıfırla</button></div>`;
    $("#resetLocal").addEventListener("click", () => {
      const b = $("#resetLocal");
      if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Emin misin? Tekrar bas"; return; }
      store.clearLocal(); location.reload();
    });
  } else if (!account.user || account.user.anonymous) {
    body.innerHTML = `${avatarPicker()}<p>Misafir olarak oynuyorsun. Google ile kaydedersen oyunun başka cihazda da açılır.</p>
      <p>Hesapta yalnızca giriş bilgin ve oyun kaydın tutulur. <a href="aydinlatma-metni.html">Aydınlatma metni</a></p>
      <div class="sheet__actions"><button class="btn btn--accent" id="linkGoogle" type="button">Google ile kaydet</button></div>`;
    $("#linkGoogle").addEventListener("click", onLinkGoogle);
  } else {
    body.innerHTML = `${avatarPicker()}<p><b>${esc(playerName(account.user))}</b> olarak oynuyorsun. Oyunun ${account.user.email ? `<b>${esc(account.user.email)}</b> ` : ""}Google hesabında saklanıyor.</p>
      <div class="sheet__actions"><button class="btn btn--ghost" id="logout" type="button">Çıkış yap</button><button class="btn btn--danger" id="deleteAcc" type="button">Hesabımı ve kaydımı sil</button></div>`;
    $("#logout").addEventListener("click", async () => { await store.logout(); location.reload(); });
    $("#deleteAcc").addEventListener("click", onDeleteAccount);
  }
  for (const b of $$("[data-setavatar]", body)) b.addEventListener("click", () => {
    S.avatar = b.dataset.setavatar; store.saveGame(S);
    $$("[data-setavatar]", body).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    store.track("avatar_sec", { avatar: S.avatar });
  });
  openOverlay("#accountModal");
}
let accountChoice = null; // Google hesabında başka oyun varken seçim bekleniyor
async function onLinkGoogle() {
  if (PREVIEW) { toast("Önizlemede Google girişi kapalı; canlı sitede çalışır.", "info", "warn"); return; }
  let res;
  try { res = await store.linkGoogle(); }
  catch (e) {
    if (e && (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request")) return;
    toast(e && e.code === "auth/popup-blocked" ? "Tarayıcı giriş penceresini engelledi. İzin verip tekrar dener misin?" : "Giriş yapılamadı. Tekrar dener misin?", "info", "warn");
    return;
  }
  if (!res) return;
  renderAccountChip({});
  checkSaveBanner();
  if (res.cloud) { askAccountGame(res.cloud); return; }
  const saved = S ? await store.saveGame(S, { now: true }) : true;
  closeOverlay("#accountModal");
  if (saved) toast("Kaydedildi. Oyunun artık Google hesabında.");
  else toast("Giriş yaptın ama oyun şu an hesabına yazılamadı. Bu tarayıcıda kayıtlı, birazdan yeniden denenecek.", "info", "warn");
}
// Bu Google hesabında daha önce oynanmış bir oyun var: hangisi kalsın?
function askAccountGame(cloud) {
  if (!S) { store.chooseAccountGame(false); autoResumeNext(); location.reload(); return; }
  const line = (g) => `${fmtGameDate(g.day)} · kasada ${fmtShort(g.cash)}`;
  accountChoice = cloud;
  $("#accountBody").innerHTML = `<p>Bu Google hesabında daha önce oynadığın bir oyun var. Hangisi kalsın?</p>
    <div class="sheet__actions sheet__actions--stack">
      <button class="btn btn--accent" type="button" data-choice="keep">Bu oyunu kaydet<small class="btn__sub mono">${esc(line(S))}</small></button>
      <button class="btn btn--ghost" type="button" data-choice="cloud">Hesaptakini aç<small class="btn__sub mono">${esc(line(cloud))}</small></button>
    </div>
    <p class="group__note">Seçmediğin oyun silinir.</p>`;
  for (const b of $$("[data-choice]", $("#accountBody"))) b.addEventListener("click", () => resolveAccountChoice(b.dataset.choice === "keep"));
  openOverlay("#accountModal");
}
function resolveAccountChoice(keep) {
  if (!accountChoice) return;
  accountChoice = null;
  store.chooseAccountGame(keep, S);
  store.track("hesap_secim", { secim: keep ? "bu_cihaz" : "hesap" });
  if (keep) { closeOverlay("#accountModal"); toast("Kaydedildi. Oyunun artık Google hesabında."); return; }
  autoResumeNext();
  toast("Hesaptaki oyun açılıyor.");
  setTimeout(() => location.reload(), 600);
}
// Sayfayı kod yenilediğinde açılış ekranı yerine oyun kaldığı yerden sürsün
function autoResumeNext() { try { sessionStorage.setItem("talihli.otoDevam", "1"); } catch (e) { /* depolama kapalı */ } }
function takeAutoResume() {
  try { const v = sessionStorage.getItem("talihli.otoDevam"); sessionStorage.removeItem("talihli.otoDevam"); return v === "1"; }
  catch (e) { return false; }
}
async function onDeleteAccount() {
  const b = $("#deleteAcc");
  if (b.dataset.confirm !== "1") { b.dataset.confirm = "1"; b.textContent = "Emin misin? Geri alınamaz, tekrar bas"; return; }
  try { await store.deleteAccount(); location.reload(); }
  catch (e) { toast(e && e.code === "auth/requires-recent-login" ? "Güvenlik için önce çıkış yapıp tekrar giriş yap, sonra sil." : "Silinemedi. Tekrar dener misin?", "info", "warn"); }
}

// ---------- Çerez ----------
function setupConsent() {
  const bar = $("#consent");
  if (!store.consent()) bar.hidden = false;
  $("#consentAccept").addEventListener("click", () => { store.setConsent("granted"); bar.hidden = true; });
  $("#consentDeny").addEventListener("click", () => { store.setConsent("denied"); bar.hidden = true; });
  $("#cookiePrefs").addEventListener("click", () => { bar.hidden = false; });
}
// ---------- Yeni sürüm ----------
// Açık sekme eski sürümde kalmasın: 2 dakikada bir ve sekmeye dönünce version.json'a bakılır (önbelleksiz).
// version.json'da force: true ise sorulmadan kaydedip yeniler (tools/stamp.mjs --force).
function setupUpdateCheck() {
  if (BUILD_ID === "dev") return;
  let shown = false;
  const check = async () => {
    if (shown || document.visibilityState !== "visible") return;
    try {
      const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      const { v, force } = await r.json();
      if (!v || v === BUILD_ID) return;
      shown = true;
      // Zorunlu güncelleme: oyunu kaydet, kendiliğinden yenile. Aynı sürüm için bir kez dener; olmazsa bant.
      let tried = null;
      try { tried = sessionStorage.getItem("talihli.zorunlu"); } catch (e) { /* gizli sekme */ }
      if (force && tried !== v) {
        try { sessionStorage.setItem("talihli.zorunlu", v); } catch (e) { /* yok */ }
        if (S) { store.saveGame(S, { now: true }); autoResumeNext(); }
        toast("Oyun güncelleniyor, kaldığın yerden devam edeceksin.", "spark");
        store.track("zorunlu_guncelleme");
        setTimeout(() => location.reload(), 1500);
      } else showUpdateBar();
    } catch (e) { /* çevrimdışı */ }
  };
  setInterval(check, 2 * 60 * 1000);
  document.addEventListener("visibilitychange", check);
  setTimeout(check, 15000);
}
function showUpdateBar() {
  const el = document.createElement("section");
  el.className = "updatebar"; el.setAttribute("role", "status");
  el.innerHTML = `<p><b>Yeni sürüm hazır.</b> Oyunun kayıtlı; yenileyince kaldığın yerden devam edersin.</p><button class="btn btn--accent btn--sm" type="button">yenile</button>`;
  el.querySelector("button").addEventListener("click", () => { if (S) { store.saveGame(S, { now: true }); autoResumeNext(); } setTimeout(() => location.reload(), 800); });
  document.body.appendChild(el);
  store.track("yeni_surum_bandi");
}

// ---------- Ses ----------
function setupSound() {
  const b = $("#soundBtn");
  const paint = () => { const on = sfx.isOn(); b.innerHTML = icon(on ? "sound" : "mute"); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Sesi kapat" : "Sesi aç"); b.title = on ? "Ses açık" : "Ses kapalı"; };
  b.addEventListener("click", () => { sfx.setOn(!sfx.isOn()); paint(); store.track("ses", { acik: sfx.isOn() }); });
  document.addEventListener("pointerdown", () => sfx.unlock(), { once: true });
  paint();
}
function eventSound(sc) {
  if (sc.kind === "fame") { sfx.blip(); setTimeout(() => sfx.babble("kanal", 14), 250); return; }
  if (sc.kind === "partner") { sfx.blip(); setTimeout(() => sfx.babble("partner", 10), 250); return; }
  sfx.ring(); setTimeout(() => sfx.babble(sc.who.includes("Okul") ? "kanal" : "akraba", 12), 1300);
}

// ---------- Açılış: bilet, konfeti, vergi, kısa tanıtım, iş kararı ----------
function setupOnboarding() {
  $("#ticketGo").addEventListener("click", () => {
    const tax = applyTax(S);
    monthSnap = snapshot(); wHist = []; // ay özeti ve servet oku vergiyi kayıp saymasın
    closeOverlay("#ticketModal"); stopConfetti();
    shown.cash = JACKPOT.value;
    refresh(); store.saveGame(S, { now: true });
    toast(`İkramiye vergisi kesildi: −${fmtShort(tax)}`, "receipt", "warn");
    setTimeout(() => startCoach(), 900);
  });
  $("#coachNext").addEventListener("click", () => coachStep(coach.k + 1));
  $("#coachSkip").addEventListener("click", endCoach);
  $("#nameForm").addEventListener("submit", (e) => { e.preventDefault(); const v = $("#nameInput").value.trim(); if (!v) return; closeOverlay("#nameModal"); const f = nameCb; nameCb = null; if (f) f(v.slice(0, 28)); });
  window.addEventListener("resize", () => { if (!$("#coach").hidden) coachStep(coach.k); });
}
function showTicket() {
  const no = String(Math.abs(hashStr(S.seed + S.name)) % 900000 + 100000);
  $("#ticketNo").textContent = no.replace(/(\d{3})(\d{3})/, "$1 $2");
  $("#ticketName").textContent = S.name || "";
  const tax = jackpotTax();
  $("#ticketSum").innerHTML = `
    <div><dt>büyük ikramiye</dt><dd>${fmtTL(JACKPOT.value)}</dd></div>
    <div><dt>vergi (%${Math.round(TAX.rate * 100)}, ${fmtTL(TAX.istisna)} istisna)</dt><dd class="down">−${fmtTL(tax)}</dd></div>
    <div class="big"><dt>kasana geçen</dt><dd>${fmtTL(JACKPOT.value - tax)}</dd></div>`;
  $("#ticketNote").textContent = "Şans oyunu ikramiyelerinde vergi ödemeden önce kesilir (VİVK md. 16). 2027 istisnası açıklanmadığı için 2026 tutarı kullanıldı.";
  openOverlay("#ticketModal");
  $("#ticket").classList.remove("is-win"); void $("#ticket").offsetWidth; $("#ticket").classList.add("is-win");
  sfx.fanfare();
  startConfetti();
  softFocus("#ticketGo");
}
function hashStr(t) { let h = 2166136261; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h | 0; }
let confettiRaf = 0;
function startConfetti() {
  const cv = $("#confetti"), cx = cv.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const cols = ["#d8ff3c", "#2433ff", "#f3f3ee", "#ff6b4a", "#a9bcff"];
  const ps = Array.from({ length: 160 }, () => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height * 0.6, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, w: (6 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  const tick = (t) => {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.02 * dpr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
    if (t - t0 < 6000) confettiRaf = requestAnimationFrame(tick); else cx.clearRect(0, 0, cv.width, cv.height);
  };
  confettiRaf = requestAnimationFrame(tick);
}
function stopConfetti() { cancelAnimationFrame(confettiRaf); const cv = $("#confetti"); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); }

const COACH = [
  { el: "#hudCash", text: "Kasan burada. Vergiden sonra kalan para bu. Harcadıkça azalır; faiz, kira ve işletme geliriyle artar." },
  { el: "#city", text: "Burası senin İstanbul'un. Dükkânlara ve evlere dokun; alışveriş oradan da açılır. Güneyde Büyükada var." },
  { el: "#dock", text: "Alt menü: Harca'da tüketim ve eşya, Yatırım'da piyasa, emlak, işletme ve at, Sahip olduklarım'da elindeki her şey ve satışı. Aradığını bulamazsan Harca'daki arama kutusu her şeyde arar." },
  { el: ".speed", text: "Zaman burada. Bir oyun günü 30 saniye; istersen durdur ya da 8 katına çıkar." },
  { el: "#accountBtn", text: "Profilin ve kaydın burada. Ses düğmesi hemen yanında." },
];
const coach = { k: 0 };
function startCoach() { if (!S) return; $("#coach").hidden = false; coachStep(0); }
function coachStep(k) {
  if (k >= COACH.length) { endCoach(); return; }
  coach.k = k;
  const c = COACH[k], el = $(c.el), hole = $("#coachHole"), card = $("#coachCard");
  const r = el.getBoundingClientRect(), pad = c.el === "#city" ? -40 : 6;
  Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
  $("#coachStep").textContent = `${k + 1} / ${COACH.length}`;
  $("#coachText").textContent = c.text;
  $("#coachNext").textContent = k === COACH.length - 1 ? "anladım" : "ileri";
  const below = r.top + r.height / 2 < innerHeight / 2;
  const cw = Math.min(340, innerWidth - 24);
  card.style.width = `${cw}px`;
  card.style.left = `${Math.max(12, Math.min(innerWidth - cw - 12, r.left + r.width / 2 - cw / 2))}px`;
  card.style.top = below ? `${Math.min(innerHeight - 190, r.bottom + 14 + (pad < 0 ? pad : 0))}px` : "";
  card.style.bottom = below ? "" : `${Math.max(12, innerHeight - r.top + 14 + (pad < 0 ? pad : 0))}px`;
  if (c.el === "#city") { card.style.top = `${innerHeight * 0.32}px`; card.style.bottom = ""; }
  softFocus("#coachNext");
}
function endCoach() { $("#coach").hidden = true; lastT = performance.now(); store.track("tanitim_bitti", { adim: coach.k + 1 }); setTimeout(() => openJob(false), 300); }

// İş: ilk gün kararı ya da sonradan istifa. İstifa dersen patron kibarca kalmanı ister.
function openJob(later) {
  if (!S || !S.job || !S.job.employed) return;
  const pay = salaryNow(S, M);
  $("#jobTitle").textContent = later ? "istifa mı?" : "yarın işe gidiyor musun?";
  $("#jobBody").innerHTML = `<p>Maaşlı çalışıyorsun: ayda yaklaşık <b>${fmtTL(pay)}</b> net. Çalışırsan maaşın her ay başı kasaya girer; hafta içi 09.00–18.00 arası haritada iş yerindesin.</p>
    <p class="group__note">Ortalama net ücret (DİSK-AR hesabı, Haziran 2026); oyunda her ay enflasyonla artar. Kaynaklar sayfasında ayrıntı var.</p>
    <div class="sheet__actions"><button class="btn btn--buy" type="button" data-job="stay">${later ? "vazgeç, devam" : "çalışmaya devam"}</button><button class="btn btn--danger" type="button" data-job="quit">istifa et</button></div>`;
  openOverlay("#jobModal");
  $("#jobBody").onclick = (e) => {
    const b = e.target.closest("[data-job]");
    if (!b) return;
    const a = b.dataset.job;
    if (a === "stay") { closeOverlay("#jobModal"); store.track("is_karar", { secim: "devam" }); if (!later && !isMobile()) openTab("spend"); return; }
    if (a === "quit") { bossTalk(); return; }
    if (a === "rest") { quitJob(S); closeOverlay("#jobModal"); toast("Rest çektin. Artık işin yok; maaş da yok.", "spark"); store.track("is_karar", { secim: "istifa" }); afterAction(); if (!isMobile() && !view) openTab("spend"); return; }
    if (a === "ikna") { closeOverlay("#jobModal"); toast("İkna oldun. İşe devam.", "card"); store.track("is_karar", { secim: "ikna" }); if (!later && !isMobile()) openTab("spend"); }
  };
}
function bossTalk() {
  $("#jobTitle").textContent = "patronun yazıyor…";
  $("#jobBody").innerHTML = `<div class="chat"><p class="chat__who mono">patronun</p>
      <p class="chat__msg">${esc(S.name || "")}, istifa etmek istediğini duydum. Lütfen bir daha düşün. Ekip sana alışık, işler senin sayende yürüyor. Kalmanı çok isteriz.</p></div>
    <div class="sheet__actions"><button class="btn btn--danger" type="button" data-job="rest">rest çek, istifa et</button><button class="btn btn--buy" type="button" data-job="ikna">peki, kalıyorum</button></div>`;
  sfx.blip(); setTimeout(() => sfx.babble("patron", 16), 220);
}
let nameCb = null;
function openNameModal({ title, note, value, ok, onOk }) {
  $("#nameTitle").textContent = title; $("#nameNote").textContent = note || "";
  $("#nameInput").value = value || ""; $("#nameOk").textContent = ok || "tamam";
  nameCb = onOk; openOverlay("#nameModal");
  setTimeout(() => { $("#nameInput").focus(); $("#nameInput").select(); }, 50);
}
function afterAction() { refresh(); if (view) renderPanel(); store.saveGame(S); }
function bizShort(it) { return { doner: "Döner", kafe: "Kahve", bar: "Bar", sinema: "Sinema", spor: "Spor", akaryakit: "Petrol", otel: "Otel", plaj: "Beach", kuyumcu: "Kuyumculuk", teknoloji: "Teknoloji" }[it.place] || "İşletme"; }

// ---------- At yarışı ----------
function onHorseBought(item, n, unitCost) {
  const first = addHorses(S, item.id, n, unitCost);
  const h = S.horses[first];
  openNameModal({
    title: "tayına bir ad ver", note: "Pazar günleri Veliefendi'de bu adla koşacak.", value: h.name, ok: "tamam",
    onOk: (v) => {
      h.name = v.slice(0, 22);
      const nx = nextRaceFor(S, h);
      toast(nx ? `${h.name} antrenmanda. İlk koşusu ${fmtGameDate(nx.day)}.` : `${h.name} antrenmanda.`, "horse");
      afterAction();
    },
  });
}
function horsesHTML(inInvest) {
  const big = nextBig(S), q = quotes(M, S.day);
  const has = S.horses && S.horses.length;
  const rows = has ? S.horses.map((h, i) => {
    const it = getItem(h.id), nx = h.on ? nextRaceFor(S, h) : null, val = horseValue(h);
    const when = h.on ? (nx ? `sıradaki koşu ${fmtGameDate(nx.day)} · ${esc(nx.race.name)}` : "") : "dinleniyor, koşmuyor";
    return `<article class="row row--life row--horse"><div class="row__icon">${icon("horse")}</div><div class="row__body">
      <h3 class="row__name">${esc(h.name)} <button class="linkbtn" type="button" data-act="horse-name" data-i="${i}">adını değiştir</button></h3>
      <p class="row__meta"><b class="mono">${fmtTL(val)}</b><span class="mono">${h.runs} koşu · ${(h.places || [h.wins, 0, 0]).join("/")} (1./2./3.) · ${fmtShort(h.earned)} kazanç</span>${val > (h.cost || 0) ? `<span class="mono up">▲ alışın %${fmtNum((val / h.cost - 1) * 100, 0)} üstünde</span>` : ""}<span>${when}</span><span class="src" title="${esc(it ? it.source : "")}">${esc(it && it.id === "at-tay-rekor" ? "rekor tay" : "elit tay")}</span></p>
    </div><div class="row__actions"><button class="btn ${h.on ? "btn--ghost" : "btn--buy"} btn--sm" data-act="horse-on" data-i="${i}">${h.on ? "Dinlendir" : "Koştur"}</button><button class="btn btn--sell btn--sm" data-act="sellhorse" data-i="${i}" title="${esc(RESALE.horseSource)}">Sat · ${fmtShort(val)}</button></div></article>`;
  }).join("") : "";
  const set = ageSet(S.day);
  const rules = `Koşular pazar günleri ${esc(RACE.place)}'nda: ${esc(set.weekly.name)}, birincilik ${fmtShort(set.weekly.prize * q.cpi * SIM.boost)}.${big ? ` Büyük koşu ${fmtGameDate(big.day)}: ${esc(big.race.name)}, birincilik ${fmtShort(big.race.prize * quotes(M, big.day).cpi * SIM.boost)}.` : ""} İkramiyeler gerçeğin ${SIM.boost} katı (oyun kuralı). Bir at iki koşu arasında ${RACE.rest} gün dinlenir, büyük koşuda beklemez. İkramiyeden jokey payı düşülür, birinciliğe %${RACE.owner * 100} at sahibi primi eklenir. ${esc(RACE.costNote)} At derece yaptıkça değerlenir: alışın %70'i, her birincilik +%25, ikincilik +%10, üçüncülük +%5; en fazla alışın 5 katı (oyun kuralı).`;
  const watch = `<div class="sheet__actions"><button class="btn btn--ghost btn--sm" type="button" data-act="race-watch" aria-pressed="${S.raceWatch ? "true" : "false"}">${S.raceWatch ? "Yarışı izliyorsun · kapat" : "Yarışı izle · aç"}</button></div>`;
  if (!has) return inInvest ? `<p class="group__note">${rules}</p>` : "";
  return `<h3 class="group__sub">atların <small>${S.horses.length}</small></h3><div class="rows">${rows}</div>${inInvest ? `<p class="group__note">${rules}</p>` : ""}${watch}`;
}
// ---------- Ralli takımı ----------
function onRalliBought(item, n, unitCost) {
  for (let k = 0; k < n; k++) addRalliCar(S, item.id, unitCost);
  const nx = nextRalli(S.day);
  const ask = !S.ralli.team;
  const done = () => { toast(nx ? `${S.ralli.team || "Takımın"} hazır. İlk yarış ${fmtGameDate(nx.day)}: ${nx.ralli.name}.` : "Takımın hazır.", "car"); afterAction(); };
  if (!ask) { done(); return; }
  openNameModal({ title: "ralli takımına ad ver", note: "Markan bu adla yarışır; kazandıkça değeri artar.", value: "", ok: "tamam", onOk: (v) => { S.ralli.team = v.slice(0, 22) || null; done(); } });
}
function ralliHTML(inInvest) {
  const q = quotes(M, S.day), has = S.ralli && S.ralli.cars.length, nx = nextRalli(S.day);
  const rules = `Takvim: 2026 Türkiye Ralli Şampiyonası'nın 7 ayağı (Marmaris, Bodrum, Bursa, Nevşehir, Eskişehir, Kocaeli, İstanbul); oyunda her yıl aynı tarihler (oyun kuralı). Her ralli araç başına ${fmtShort(ralliGider(q))} gider (${fmtNum(RALLI.giderEur)} €; servis, sigorta, yakıt, lastik). Sonuçlar oyun kuralı: %${RALLI.dnf * 100} bitirememe, ilk üçe girme ~%31. Para ödülü yok; takımın değeri derecelerle artar: alışın %${RALLI.deger.base * 100}'i, her birincilik +%${RALLI.deger.per[0] * 100}, ikincilik +%${RALLI.deger.per[1] * 100}, üçüncülük +%${RALLI.deger.per[2] * 100}; en fazla alışın ${RALLI.deger.max} katı (oyun kuralı).`;
  if (!has) return inInvest ? `<p class="group__note">${rules}</p>` : "";
  const rows = S.ralli.cars.map((c, i) => {
    const it = getItem(c.id), val = ralliValue(c);
    const last = c.last != null ? ` · son yarış ${fmtGameDate(c.last)}` : "";
    return `<article class="row row--life row--horse"><div class="row__icon">${icon("car")}</div><div class="row__body">
      <h3 class="row__name">${esc(S.ralli.team || "Ralli takımı")} #${c.no} <button class="linkbtn" type="button" data-act="ralli-name">takım adını değiştir</button></h3>
      <p class="row__meta"><b class="mono">${fmtTL(val)}</b><span class="mono">${c.runs} ralli · ${c.places.join("/")} (1./2./3.) · ${c.dnf} bitiremedi</span><span class="mono down">gider ${fmtShort(c.spent)}</span>${val > (c.cost || 0) ? `<span class="mono up">▲ alışın %${fmtNum((val / c.cost - 1) * 100, 0)} üstünde</span>` : ""}<span>${nx ? `sıradaki ${fmtGameDate(nx.day)} · ${esc(nx.ralli.name)}` : ""}${last}</span><span class="src" title="${esc(it ? it.source : "")}">Rally2</span></p>
    </div><div class="row__actions"><button class="btn btn--sell btn--sm" data-act="sellralli" data-i="${i}" title="${esc(RALLI.degerSource)}">Sat · ${fmtShort(val)}</button></div></article>`;
  }).join("");
  return `<h3 class="group__sub">ralli takımın <small>${S.ralli.cars.length}</small></h3><div class="rows">${rows}</div>${inInvest ? `<p class="group__note">${rules}</p>` : ""}`;
}
function onRalli(r) {
  if (view) setTimeout(renderPanel, 0);
  store.track("ralli", { ralli: r.ralli.name, derece: r.results.map((x) => x.place || 0).join(",") });
  for (const x of r.results) {
    const who = `${S.ralli.team || "Takımın"} #${x.car.no}`;
    if (!x.place) toast(`${r.ralli.name}: ${who} yarışı bitiremedi. Gider −${fmtShort(x.paid)}`, "car", "warn");
    else toast(`${r.ralli.name}: ${who} ${x.place}. oldu${x.gain > 0 ? `, marka +${fmtShort(x.gain)}` : ""}. Gider −${fmtShort(x.paid)}`, "car");
    if (x.gain > 0) sfx.fanfare();
  }
}
function onRace(r) {
  if (view) setTimeout(renderPanel, 0);
  const watch = S.raceWatch && !anyOverlayOpen() && document.visibilityState === "visible" && !raceFast;
  store.track("at_kosu", { kosu: r.race.kind, derece: r.results.map((x) => x.place).join(",") });
  if (watch) { showRace(r); return; }
  for (const x of r.results) {
    toast(x.net ? `${x.name} ${x.place}. oldu: +${fmtShort(x.net)}` : `${x.name} ${x.place}. oldu, ikramiye yok.`, "horse");
    if (x.net) sfx.coin();
  }
  if (r.fameUp) toast("Büyük koşuyu kazandın; herkes seni konuşuyor. Bilinirliğin arttı.", "spark");
}
let raceFast = false, raceAnim = 0;
function showRace(r) {
  const n = r.field.length, mineNames = r.results.map((x) => x.name);
  $("#raceEyebrow").textContent = `${RACE.place} · ${fmtGameDate(r.day)}`;
  $("#raceTitle").textContent = r.race.name;
  $("#raceMeta").textContent = `${r.race.track} · ${n} at · birincilik ${fmtTL(r.race.prize)}`;
  const byNo = r.field.slice().sort((a, b) => a.no - b.no);
  $("#raceTrack").innerHTML = byNo.map((f) => `<div class="lane${f.mine ? " is-mine" : ""}" data-no="${f.no}"><span class="lane__no mono">${f.no}</span><div class="lane__run"><span class="lane__horse">${icon("horse")}${f.mine ? `<b>${esc(f.name)}</b>` : ""}</span></div></div>`).join("");
  $("#raceResult").hidden = true; $("#raceOk").hidden = true; $("#raceSkip").hidden = false;
  openOverlay("#raceModal");
  // Bitiş sıraları: kazanan 1'de biter, arkadakiler performans farkı kadar geç
  const order = r.field.slice().sort((a, b) => a.place - b.place);
  let T = 1; order.forEach((f, k) => { if (k) T += 0.008 + 0.03 * Math.min(1, order[k - 1].perf - f.perf); f.T = T; });
  const Tmax = T, Tend = Math.min(Tmax, 1.03), D = 7000 * Tend, lanes = Object.fromEntries([...$$(".lane", $("#raceTrack"))].map((el) => [el.dataset.no, el.querySelector(".lane__horse")]));
  const pos = (f, t) => { const u = Math.min(1, t / f.T); return Math.min(1, u + f.pace * u * (1 - u)); };
  const call = (txt) => { $("#raceCall").textContent = txt; };
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t0 = 0, said = 0;
  const finish = () => {
    cancelAnimationFrame(raceAnim); sfx.raceStop();
    for (const f of r.field) { lanes[f.no].style.setProperty("--x", pos(f, Tend).toFixed(4)); if (f.mine) lanes[f.no].classList.add("is-late"); }
    call(`${order[0].name} birinci!`);
    showRaceResult(r, order);
  };
  $("#raceSkip").onclick = finish;
  if (reduce) { finish(); return; }
  call("Atlar start makinesinde…"); sfx.raceStart();
  setTimeout(() => {
    sfx.gallop(D / 1000);
    const step = (now) => {
      if (!t0) t0 = now;
      const t = Math.min(Tend, ((now - t0) / D) * Tend);
      for (const f of r.field) { const x = pos(f, t); lanes[f.no].style.setProperty("--x", x.toFixed(4)); if (f.mine) lanes[f.no].classList.toggle("is-late", x > 0.5); }
      const ranks = r.field.slice().sort((a, b) => pos(b, t) - pos(a, t)), lead = ranks[0];
      const me = ranks.findIndex((f) => f.mine);
      if (said === 0 && t > 0.05) { said = 1; call("Start verildi!"); }
      if (said === 1 && t > 0.35) { said = 2; call(`${lead.name} önde${me > 0 ? `, ${ranks[me].name} ${me + 1}. sırada` : ""}.`); }
      if (said === 2 && t > 0.7) { said = 3; call(`Son düzlük! ${lead.name} önde${me > 0 ? `, ${ranks[me].name} ${me + 1}.` : ""}`); }
      if (t < Tend) raceAnim = requestAnimationFrame(step); else finish();
    };
    raceAnim = requestAnimationFrame(step);
  }, 700);
}
function showRaceResult(r, order) {
  $("#raceSkip").hidden = true;
  const top = order.slice(0, 5).map((f) => `<li class="${f.mine ? "is-mine" : ""}"><span class="mono">${f.place}.</span><span>${esc(f.name)}</span><span class="mono">${fmtShort(r.race.prize * RACE.share[f.place - 1])}</span></li>`).join("");
  const mine = r.results.map((x) => x.net
    ? `<p><b>${esc(x.name)} ${x.place}. oldu.</b> İkramiye ${fmtTL(x.gross)}, jokey payı −${fmtTL(x.jockey)}${x.bonus ? `, at sahibi primi +${fmtTL(x.bonus)}` : ""}. Kasana <b class="mono">+${fmtTL(x.net)}</b> geçti.</p>`
    : `<p><b>${esc(x.name)} ${x.place}. oldu.</b> İlk beşe giremedi, ikramiye yok.</p>`).join("");
  $("#raceResult").innerHTML = `<ol class="race__top">${top}</ol>${mine}${r.fameUp ? `<p>Büyük koşuyu kazandın; haber kanalları seni konuşuyor. Bilinirliğin arttı.</p>` : ""}`;
  $("#raceResult").hidden = false; $("#raceOk").hidden = false; softFocus("#raceOk");
  const best = Math.min(...r.results.map((x) => x.place));
  if (best === 1) sfx.fanfare(); else if (r.results.some((x) => x.net)) sfx.coin();
  refresh(); store.saveGame(S);
}

// ---------- Hayatın (Sahip olduklarım sekmesi) ----------
function stars(n) { return "★".repeat(n) + "☆".repeat(5 - n); }
function lifeHTML() {
  const pay = salaryNow(S, M), q = quotes(M, S.day);
  const ch = S.child, left = ch.applied != null && ch.joined == null ? Math.max(0, ch.applied + CHILD.wait - S.day) : 0;
  const row = (ic, name, meta, act) => `<article class="row row--life"><div class="row__icon">${icon(ic)}</div><div class="row__body"><h3 class="row__name">${name}</h3><p class="row__meta">${meta}</p></div><div class="row__actions">${act || ""}</div></article>`;
  const lc = livingCosts(S, q);
  const vy = vergiYuku(S, M), vp = Object.values((S.vergi || {}).paid || {}).reduce((a, b) => a + b, 0);
  const ey = emlakYillik(S, q), dasks = ((S.vergi || {}).dask || []).length;
  const vergiSrc = [VERGI.kiraSource, VERGI.emlakSource, VERGI.dkvSource, VERGI.daskSource, VERGI.mtvNot].join(" ");
  const lcParts = Object.keys(GIDER_LABELS).filter((k) => lc[k] >= 1).map((k) => `<span class="mono">${esc(GIDER_LABELS[k].toLocaleLowerCase("tr"))} ~${fmtShort(lc[k])}</span>`).join("");
  const lcSrc = [GECIM.temelSource, GECIM.aidatSource, GECIM.aracSource, GECIM.heliSource, GECIM.yatSource].join(" ");
  return `<h3 class="group__sub">hayatın</h3><div class="rows">
    ${row("receipt", `Yaşam giderin <span class="mono">ayda ~${fmtShort(lc.total)}</span>`, `${lcParts}<span>Her ay başı kasadan düşer; ev, araba, helikopter, yat aldıkça artar.</span>${S.giderler ? `<span class="mono">şimdiye kadar −${fmtShort(Object.values(S.giderler).reduce((a, b) => a + b, 0))}</span>` : ""}<span class="src" title="${esc(lcSrc)}">kaynaklar</span>`)}
    ${row("receipt", `Vergi ve sigorta <span class="mono">${vp ? `şimdiye kadar −${fmtShort(vp)}` : "henüz ödeme yok"}</span>`, `${vy.toplam >= 1 ? `<span class="mono down">ödenecek ~${fmtShort(vy.toplam)}</span>` : ""}${vy.buYil >= 1 ? `<span class="mono">kira geliri vergisi gelecek Mart'ta beyan</span>` : ""}${ey.emlak >= 1 ? `<span class="mono">emlak vergisi yılda ~${fmtShort(ey.emlak)}${ey.dkv ? ` + değerli konut ~${fmtShort(ey.dkv)}` : ""} (1 Ocak'taki evlerine göre)</span>` : ""}${dasks ? `<span class="mono">${dasks} DASK poliçesi, yılda ~${fmtShort(daskPrim(q) * dasks)}</span>` : ""}<span>Kira vergisi Mart ve Temmuz, emlak vergisi Mayıs ve Kasım, değerli konut vergisi Şubat ve Ağustos'ta kesilir.</span><span class="src" title="${esc(vergiSrc)}">kaynaklar</span>`)}
    ${row("card", S.job.employed ? "Maaşlı çalışıyorsun" : "İşin yok", S.job.employed ? `<span class="mono">ayda ~${fmtShort(pay)} maaş</span><span class="src" title="${esc(JOB.source)}">${esc(JOB.date)}</span>` : "<span>Şu an çalışmıyorsun. Arkadaşların iş teklif edebilir.</span>", S.job.employed ? `<button class="btn btn--sell btn--sm" data-act="quit">İstifa et</button>` : "")}
    ${row("spark", `Bilinirlik <span class="mono">${stars(S.fame || 0)}</span>`, `<span>Röportaj verdikçe artar; tanındıkça borç isteyen de çoğalır.</span>`)}
    ${S.partner.on ? row("heart", "Eski sevgilinle birliktesin", `<span class="mono">ayda ${fmtShort(PARTNER.monthly)} aktarım</span>`, `<button class="btn btn--sell btn--sm" data-act="partner-end">Ayrıl</button>`) : ""}
    ${row("bank", S.advisor.on ? "Finans danışmanın var" : "Finans danışmanı tut", `<span>Ay başında kasandaki fazlayı mevduata koyar; ücret yıllık %${fmtNum(ADVISOR.feeYear * 100, 0)}.</span><span class="src" title="${esc(ADVISOR.source)}">oyun kuralı</span>`, S.advisor.on ? `<button class="btn btn--sell btn--sm" data-act="advisor" data-on="0">Bırak</button>` : `<button class="btn btn--buy btn--sm" data-act="advisor" data-on="1">Tut</button>`)}
    ${row("heart", ch.joined != null ? "Çocuğun seninle" : ch.applied != null ? "Evlat edinme başvurun sürüyor" : "Evlat edin", ch.joined != null ? `<span class="mono">ayda ~${fmtShort(CHILD.monthly * q.cpi)} okul gideri</span>` : ch.applied != null ? `<span class="mono">yaklaşık ${left} gün kaldı</span>` : `<span>Başvuru ücretsizdir; oyunda ${CHILD.wait} günde sonuçlanır (gerçekte yaklaşık bir yıl).</span><span class="src" title="${esc(CHILD.source)}">oyun kuralı</span>`, ch.applied == null ? `<button class="btn btn--buy btn--sm" data-act="adopt">Başvur</button>` : "")}
  </div>`;
}
function badgesHTML() {
  const n = badgeCount(S);
  return `<h3 class="group__sub">rozetlerin <small>${n}/${BADGES.length}</small></h3><div class="badges">${BADGES.map((b) => {
    const d = (S.badges || {})[b.id];
    return `<div class="badge ${d != null ? "is-on" : ""}" title="${esc(b.desc)}"><span class="badge__ic">${icon(b.icon)}</span><span class="badge__name">${esc(b.name)}</span><span class="badge__desc">${d != null ? esc(fmtGameDate(d)) : esc(b.desc)}</span></div>`;
  }).join("")}</div>`;
}
function buildsHTML() {
  const list = (S.builds || []).filter((b) => b.kind !== "ev");
  if (!list.length) return "";
  return `<h3 class="group__sub">yaptırdıkların</h3><div class="rows">${list.map((b) => `<article class="row row--life"><div class="row__icon">${icon("heart")}</div><div class="row__body"><h3 class="row__name">${esc(b.name)}</h3><p class="row__meta"><span class="mono">${b.finished ? "açık" : `inşaat · ${Math.max(0, b.done - S.day)} gün kaldı`}</span></p></div><div class="row__actions"><button class="btn btn--ghost btn--sm btn--map" data-act="goto" data-place="${b.kind}" aria-label="Haritada göster">${icon("pin")}</button></div></article>`).join("")}</div>`;
}
function jobHTML() {
  if (!S.job.employed) return `<p class="group__note">Burası eski iş yerin. Şu an çalışmıyorsun; arkadaşların iş teklif edebilir.</p>`;
  return `<div class="rows"><article class="row row--life"><div class="row__icon">${icon("card")}</div><div class="row__body"><h3 class="row__name">Maaşlı çalışıyorsun</h3><p class="row__meta"><span class="mono">ayda ~${fmtShort(salaryNow(S, M))} maaş</span><span class="src" title="${esc(JOB.source)}">${esc(JOB.date)}</span></p></div><div class="row__actions"><button class="btn btn--sell btn--sm" data-act="quit">İstifa et</button></div></article></div>
    <p class="group__note">Hafta içi 09.00–18.00 arası buradasın. Maaşın her ay başı kasaya girer.</p>`;
}
function arsaHTML(idx) {
  const arsa = getItem("arsa-beykoz"), q = quotes(M, S.day);
  const mine = plotsOf("arsa-beykoz").includes(idx), built = plotsOf("ev-dik-beykoz").includes(idx);
  const b = (S.builds || []).find((x) => x.kind === "ev" && !x.finished && x.idx === idx);
  const cost = Math.round(BUILD.evM2 * BUILD.evTL * q.cpi);
  if (built) return `<div class="rows">${rowHome(getItem("ev-dik-beykoz"), idx)}</div><p class="group__note">Kendi diktiğin ev. Değeri konut endeksiyle değişir.</p><div id="pending"></div>`;
  if (b) return `<p class="parcel__status parcel__status--live">inşaat sürüyor · ${Math.max(0, b.done - S.day)} gün kaldı</p><p class="group__note">${BUILD.evM2} m² müstakil ev. Bitince oturabilir ya da kiraya verebilirsin.</p>`;
  if (mine) return `<p class="parcel__status parcel__status--live">senin arsan</p>
    <div class="rows"><article class="row row--life"><div class="row__icon">${icon("home")}</div><div class="row__body"><h3 class="row__name">Arsana ${BUILD.evM2} m² müstakil ev dik</h3><p class="row__meta"><b class="mono">${fmtTL(cost)}</b><span>${BUILD.evDays} günde biter</span><span class="src" title="${esc(getItem("ev-dik-beykoz").source)}">2026</span></p></div><div class="row__actions"><button class="btn btn--buy btn--sm" data-act="build" data-idx="${idx}" ${S.cash < cost ? "disabled" : ""}>Ev dik</button></div></article></div>
    <p class="group__note">Arsa + inşaat, bölgedeki hazır evden ucuza gelir: Beykoz'da ortalama bir ev ${fmtShort(itemPrice(getItem("ev-ist-beykoz"), q))}, arsa ve inşaat birlikte ~${fmtShort(itemPrice(arsa, q) + cost)}.</p>`;
  return `<p class="parcel__status">satılık arsa</p><div class="rows">${rowHome(arsa, idx)}</div><p class="group__note">Arsayı al, sonra üstüne ev dik. Satmak istersen konut endeksiyle değişen değerinden satarsın.</p><div id="pending"></div>`;
}

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

init();
