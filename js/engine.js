// Talihli · oyun motoru (v0.1)
// Saf mantık: DOM yok. Piyasa, senaryo tohumundan tarayıcıda üretilir;
// aynı haftada oynayan herkes aynı piyasayı görür.

import { GAME_DAYS, MAX_YEARS, GAME_START, JACKPOT, MACRO, SIM, ITEMS, SAVINGS, SCENARIOS, RESALE, GECIM, RALLI } from "./data.js?v=202612301049";
import { kiraKaydet, daskNew, daskSold } from "./finans.js?v=202612301049";

export const STATE_VERSION = 1;

// ---------- Rastgelelik ----------
export function hashStr(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rnd) {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Haftalık senaryo kimliği: ISO hafta, ör. "2026-W49"
export function weeklySeed(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

// ---------- Takvim ----------
export function dayToDate(day) {
  return new Date(GAME_START.y, GAME_START.m, GAME_START.d + day);
}
// Oyun yılı: years = 1 → 1 Ocak 2028'de biter; her "devam" bir yıl ekler.
export function endDay(years = 1) {
  return Math.round((new Date(GAME_START.y + years, GAME_START.m, GAME_START.d) - new Date(GAME_START.y, GAME_START.m, GAME_START.d)) / 864e5);
}
export const yearOfDay = (day) => dayToDate(day).getFullYear();
export function monthIndex(day) {
  const d = dayToDate(day);
  return (d.getFullYear() - GAME_START.y) * 12 + d.getMonth();
}

// ---------- Piyasa ----------
// Her gün için: enflasyon endeksi, mevduat faizi, kurlar, ons, konut ve kira endeksi.
export function buildMarket(seed) {
  const rnd = mulberry32(hashStr("talihli:" + seed));
  const months = 13;
  const cpi = [1], depo = [SIM.mevduatBaslangic], kfe = [1], ykke = [1];
  for (let m = 1; m < months; m++) {
    const inf = Math.max(0.003, SIM.tufeAylik + gauss(rnd) * SIM.tufeAylikSapma);
    cpi.push(cpi[m - 1] * (1 + inf));
    const target = SIM.mevduatBaslangic + (SIM.mevduatHedef - SIM.mevduatBaslangic) * (m / 12);
    depo.push(Math.max(0.05, target + gauss(rnd) * SIM.mevduatAylikSapma));
    kfe.push(kfe[m - 1] * (1 + SIM.kfeAylik * SIM.boost + gauss(rnd) * SIM.konutAylikSapma));
    ykke.push(ykke[m - 1] * (1 + SIM.ykkeAylik + gauss(rnd) * SIM.konutAylikSapma));
  }
  const n = GAME_DAYS + 1;
  const usd = new Float64Array(n), eurusd = new Float64Array(n), ons = new Float64Array(n);
  usd[0] = 1; eurusd[0] = 1; ons[0] = 1;
  const usdDrift = (Math.pow(1 + SIM.usdAylik, 12 / 365) - 1) * SIM.boost; // getiri çarpanı (oyun kuralı)
  for (let d = 1; d < n; d++) {
    usd[d] = usd[d - 1] * (1 + usdDrift + gauss(rnd) * SIM.usdGunlukOynaklik);
    eurusd[d] = eurusd[d - 1] * (1 + gauss(rnd) * SIM.eurUsdGunlukOynaklik);
    ons[d] = ons[d - 1] * (1 + gauss(rnd) * SIM.onsGunlukOynaklik);
  }
  // Yeni araçlar ayrı rastgele akışla üretilir; eski kur ve altın yolu değişmez.
  const rnd2 = mulberry32(hashStr("talihli:v2:" + seed));
  const ag = new Float64Array(n), btc = new Float64Array(n), eth = new Float64Array(n), hisse = new Float64Array(n), ppf = new Float64Array(n);
  ag[0] = btc[0] = eth[0] = hisse[0] = ppf[0] = 1;
  const hisseDrift = (Math.pow(1 + SIM.tufeAylik, 12 / 365) - 1) * SIM.boost;
  const ppfOran = (SIM.ppfYillikBaslangic / SIM.mevduatBaslangic) * SIM.boost;
  for (let d = 1; d < n; d++) {
    const common = gauss(rnd2); // kripto birlikte hareket eder
    ag[d] = ag[d - 1] * (1 + 0.6 * (ons[d] / ons[d - 1] - 1) + gauss(rnd2) * SIM.gumusGunlukOynaklik * 0.8);
    btc[d] = btc[d - 1] * (1 + common * SIM.btcGunlukOynaklik);
    eth[d] = eth[d - 1] * (1 + (0.8 * common + 0.6 * gauss(rnd2)) * SIM.ethGunlukOynaklik);
    hisse[d] = hisse[d - 1] * (1 + hisseDrift + gauss(rnd2) * SIM.hisseFonGunlukOynaklik);
    const m = Math.min(monthIndex(d - 1), months - 1);
    ppf[d] = ppf[d - 1] * (1 + (depo[m] * ppfOran) / 365);
  }
  // 2. yıldan sonrası ayrı akışla uzatılır; ilk yılın yolu değişmez. Aynı eğilimler sürer, mevduat hedef düzeyde kalır.
  const rnd3 = mulberry32(hashStr("talihli:ext:" + seed));
  const totalMonths = MAX_YEARS * 12 + 1;
  for (let m = months; m < totalMonths; m++) {
    const inf = Math.max(0.003, SIM.tufeAylik + gauss(rnd3) * SIM.tufeAylikSapma);
    cpi.push(cpi[m - 1] * (1 + inf));
    depo.push(Math.max(0.05, SIM.mevduatHedef + gauss(rnd3) * SIM.mevduatAylikSapma));
    kfe.push(kfe[m - 1] * (1 + SIM.kfeAylik * SIM.boost + gauss(rnd3) * SIM.konutAylikSapma));
    ykke.push(ykke[m - 1] * (1 + SIM.ykkeAylik + gauss(rnd3) * SIM.konutAylikSapma));
  }
  const N = endDay(MAX_YEARS) + 1;
  const ext = (arr) => { const out = new Float64Array(N); out.set(arr); return out; };
  const U = ext(usd), EU = ext(eurusd), O = ext(ons), AG = ext(ag), BTC = ext(btc), ETH = ext(eth), H = ext(hisse), P = ext(ppf);
  for (let d = n; d < N; d++) {
    U[d] = U[d - 1] * (1 + usdDrift + gauss(rnd3) * SIM.usdGunlukOynaklik);
    EU[d] = EU[d - 1] * (1 + gauss(rnd3) * SIM.eurUsdGunlukOynaklik);
    O[d] = O[d - 1] * (1 + gauss(rnd3) * SIM.onsGunlukOynaklik);
    const common = gauss(rnd3);
    AG[d] = AG[d - 1] * (1 + 0.6 * (O[d] / O[d - 1] - 1) + gauss(rnd3) * SIM.gumusGunlukOynaklik * 0.8);
    BTC[d] = BTC[d - 1] * (1 + common * SIM.btcGunlukOynaklik);
    ETH[d] = ETH[d - 1] * (1 + (0.8 * common + 0.6 * gauss(rnd3)) * SIM.ethGunlukOynaklik);
    H[d] = H[d - 1] * (1 + hisseDrift + gauss(rnd3) * SIM.hisseFonGunlukOynaklik);
    const m = Math.min(monthIndex(d - 1), totalMonths - 1);
    P[d] = P[d - 1] * (1 + (depo[m] * ppfOran) / 365);
  }
  return { seed, cpi, depo, kfe, ykke, usd: U, eurusd: EU, ons: O, ag: AG, btc: BTC, eth: ETH, hisse: H, ppf: P };
}

export function quotes(market, day) {
  const m = Math.min(monthIndex(day), market.cpi.length - 1);
  const u = market.usd[day], e = market.eurusd[day], o = market.ons[day];
  const goldIdx = u * o; // gram altın ≈ ons × kur
  return {
    month: m,
    cpi: market.cpi[m],
    depoRate: market.depo[m] * SIM.boost,   // getiri çarpanı (oyun kuralı)
    depoReal: market.depo[m],
    kfe: market.kfe[m],
    ykke: market.ykke[m],
    usd: { buy: MACRO.usd.buy * u, sell: MACRO.usd.sell * u },
    eur: { buy: MACRO.eur.buy * u * e, sell: MACRO.eur.sell * u * e },
    gram: { buy: MACRO.gram.buy * goldIdx, sell: MACRO.gram.sell * goldIdx },
    ceyrek: { buy: MACRO.ceyrek.buy * goldIdx, sell: MACRO.ceyrek.sell * goldIdx },
    gumus: { buy: MACRO.gumus.buy * u * market.ag[day], sell: MACRO.gumus.sell * u * market.ag[day] },
    btc: { buy: MACRO.btc.usd * market.btc[day] * MACRO.usd.buy * u * (1 + SIM.kriptoMakas), sell: MACRO.btc.usd * market.btc[day] * MACRO.usd.sell * u * (1 - SIM.kriptoMakas) },
    eth: { buy: MACRO.eth.usd * market.eth[day] * MACRO.usd.buy * u * (1 + SIM.kriptoMakas), sell: MACRO.eth.usd * market.eth[day] * MACRO.usd.sell * u * (1 - SIM.kriptoMakas) },
    ppf: { buy: market.ppf[day], sell: market.ppf[day] },
    hisse: { buy: market.hisse[day], sell: market.hisse[day] },
    ppfRate: market.depo[m] * (SIM.ppfYillikBaslangic / SIM.mevduatBaslangic) * SIM.boost,
  };
}

export function itemPrice(item, q) {
  if (item.fixed) return item.price; // sabit fiyatlı kalem (yalı): oyun boyunca başlangıç fiyatı
  if (item.type === "home") return item.price * q.kfe;
  if (item.eur) return item.eur * q.eur.buy; // euro fiyatlı kalem: kurla değişir
  if (item.usd) return item.usd * q.usd.buy; // dolar fiyatlı kalem
  return item.price * q.cpi;
}
export function homeRent(item, q) {
  return item.rent * q.ykke * SIM.boost; // getiri çarpanı (oyun kuralı)
}

// ---------- Durum ----------
export function newGame(seed) {
  return {
    v: STATE_VERSION,
    seed,
    startedAt: Date.now(),
    day: 0,
    finished: false,
    cash: JACKPOT.value,
    bought: {},      // id -> adet (harcama + iyilik)
    spent: {},       // id -> toplam TL
    homes: {},       // id -> adet
    homeCost: {},    // id -> toplam alış TL
    pendingSales: [], // { id, value, readyDay, kind: "ev" | "arac" }
    savings: Object.fromEntries(SAVINGS.map((x) => [x.id, 0])),
    savingsCost: Object.fromEntries(SAVINGS.map((x) => [x.id, 0])),
    income: { faiz: 0, kira: 0 },
    live: {},        // id -> oturulan ev adedi
    mainHome: null,  // sahnede görünen ev
    cars: [],        // [{ id, at }]
    biz: {},         // işletmeler: id → [{ cost, day, cpi0, g0, earned }]
    bizBook: {},     // işletme dökümü: id → { in, earned, out }
    bizBookFrom: 0,  // döküm hangi günden beri tutuluyor
    plots: {},       // haritadaki parseller: konut id → parsel sırası listesi (ilk live[id] tanesi oturulan)
    avatar: null,    // "kadin" | "erkek"
    ev: { seen: {}, spent: 0, lines: {}, loans: [], active: null }, // aile ve çevre olayları (events.js)
    log: [],
  };
}

export function isValidState(s) {
  return s && s.v === STATE_VERSION && typeof s.cash === "number" && typeof s.day === "number" && s.savings && s.bought;
}

const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const getItem = (id) => ITEM_BY_ID[id];
// Sıralama ve vitrin için başlangıç fiyatı (TL)
export const basePrice = (i) => (i.eur ? i.eur * MACRO.eur.buy : i.usd ? i.usd * MACRO.usd.buy : i.price);
// Araç ikinci el piyasa değeri: alış fiyatı, Cardata endeksinin aylık nominal eğilimiyle (SIM.aracIkinciElAylik)
export const vehicleValue = (c, day) => (c.cost || 0) * Math.pow(1 + SIM.aracIkinciElAylik, Math.max(0, (day ?? c.day ?? 0) - (c.day || 0)) / 30);
export const galleryValue = (c, day) => vehicleValue(c, day) * SIM.aracSatisOrani;
export const ownedVehicles = (s, id) => s.cars.filter((c) => c.id === id);
export function sellVehicle(s, id, mode = "galeri") {
  const idx = s.cars.map((c) => c.id).lastIndexOf(id);
  if (idx < 0 || s.finished) return { ok: false };
  const c = s.cars[idx];
  const market = vehicleValue(c, s.day);
  const value = mode === "ilan" ? market : market * SIM.aracSatisOrani;
  s.cars.splice(idx, 1);
  s.bought[id] = Math.max(0, (s.bought[id] || 0) - 1);
  s.spent[id] = Math.max(0, (s.spent[id] || 0) - value); // harcama net maliyeti gösterir
  if (mode === "ilan") {
    s.pendingSales.push({ id, value, readyDay: s.day + SIM.aracIlanGun, kind: "arac" });
    pushLog(s, `${getItem(id).name} ikinci ele ilana kondu`);
  } else {
    s.cash += value;
    s.income.aracSatis = (s.income.aracSatis || 0) + value;
    pushLog(s, `${getItem(id).name} galeriye satıldı: +${fmtShort(value)}`);
  }
  return { ok: true, amount: value, loss: (c.cost || 0) - value, mode, days: mode === "ilan" ? SIM.aracIlanGun : 0 };
}

// ---------- Oturulan evler ve garaj ----------
// s.live[id]: o kalemden kaç evde oturuluyor (kira gelmez). s.cars: [{ id, at }] — at: oturulan ev id'si ya da null (sokakta).
export const livingIn = (s) => Object.keys(s.live || {}).filter((id) => s.live[id] > 0);
export const rentedCount = (s, id) => (s.homes[id] || 0) - ((s.live && s.live[id]) || 0);
function reparkCars(s) {
  const homes = livingIn(s);
  for (const c of s.cars) if (c.at && !homes.includes(c.at)) c.at = null;
  if (homes.length) for (const c of s.cars) if (!c.at) c.at = s.mainHome && homes.includes(s.mainHome) ? s.mainHome : homes[0];
  if (!homes.includes(s.mainHome)) s.mainHome = homes[0] || null;
}
export function setLive(s, id, on) {
  const item = getItem(id);
  if (!item || item.type !== "home" || item.arsa || s.finished) return { ok: false };
  const n = s.homes[id] || 0;
  const cur = s.live[id] || 0;
  if (on) {
    if (cur >= n) return { ok: false, reason: "bos" };
    s.live[id] = cur + 1;
    s.mainHome = id;
    for (const c of s.cars) c.at = id; // arabalar yeni oturduğun eve taşınır
    pushLog(s, `${item.name}: artık burada oturuyorsun`);
  } else {
    if (!cur) return { ok: false };
    s.live[id] = cur - 1;
    if (!s.live[id]) delete s.live[id];
    pushLog(s, `${item.name}: kiraya verildi`);
  }
  reparkCars(s);
  return { ok: true };
}
export function setMainHome(s, id) {
  if (!livingIn(s).includes(id)) return { ok: false };
  s.mainHome = id;
  for (const c of s.cars) c.at = id;
  return { ok: true };
}

// Eski kayıtları yeni alanlarla tamamla
export function migrate(s) {
  if (!s) return s;
  for (const sv of SAVINGS) { if (s.savings[sv.id] === undefined) s.savings[sv.id] = 0; if (s.savingsCost[sv.id] === undefined) s.savingsCost[sv.id] = 0; }
  s.live = s.live || {};
  s.cars = s.cars || [];
  if (s.mainHome === undefined) s.mainHome = null;
  // Eski kayıtta alınmış arabalar garaja
  if (!s.cars.length) for (const [id, n] of Object.entries(s.bought || {})) {
    const it = getItem(id);
    if (it && it.vehicle) for (let k = 0; k < Math.min(n, 60); k++) s.cars.push({ id, at: null });
  }
  for (const c of s.cars) if (c.cost === undefined) c.cost = (s.spent[c.id] || 0) / Math.max(1, s.bought[c.id] || 1);
  s.cars = s.cars.filter((c) => getItem(c.id));
  for (const id of Object.keys(s.homes || {})) if (!getItem(id)) { delete s.homes[id]; delete s.homeCost[id]; delete s.live[id]; }
  s.biz = s.biz || {};
  if (!s.bizBook) {
    // Döküm bu sürümle başladı: eski kayıtta elindeki şubelerin alışı yazılır, kazanç bugünden itibaren sayılır
    s.bizBook = {};
    s.bizBookFrom = s.day;
    s.bizBookBase = s.income.isletme || 0;
    for (const [id, list] of Object.entries(s.biz)) for (const b of list) { b.earned = b.earned || 0; bookOf(s, id).in += b.cost; }
  }
  s.plots = s.plots || {};
  s.income.isletme = s.income.isletme || 0;
  s.ev = s.ev || { seen: {}, spent: 0, lines: {}, loans: [], active: null };
  if (s.mainHome && !getItem(s.mainHome)) s.mainHome = null;
  reparkCars(s);
  return s;
}

export function pushLog(s, text) {
  s.log.unshift({ day: s.day, text });
  if (s.log.length > 40) s.log.length = 40;
}

// Harcama / iyilik
export function hasLook(s, look) {
  return (s.cars || []).some((c) => { const it = getItem(c.id); return it && it.look === look; });
}

export function buyItem(s, market, id, qty = 1) {
  const item = getItem(id);
  if (!item || s.finished) return { ok: false, reason: "yok" };
  const q = quotes(market, s.day);
  if (item.type === "home") {
    const price = itemPrice(item, q);
    if (s.cash < price) return { ok: false, reason: "para" };
    s.cash -= price;
    s.homes[id] = (s.homes[id] || 0) + 1;
    s.homeCost[id] = (s.homeCost[id] || 0) + price;
    pushLog(s, `${item.name} alındı`);
    daskNew(s, market, id);
    let moved = false;
    if (!livingIn(s).length && !item.arsa) { s.live[id] = 1; s.mainHome = id; reparkCars(s); moved = true; }
    return { ok: true, amount: price, qty: 1, moved };
  }
  if (item.type === "biz") {
    const own = (s.biz[id] || []).length;
    if (own >= SIM.isletmeMaks) return { ok: false, reason: "maks" };
    const price = itemPrice(item, q);
    const n = Math.min(Math.max(1, qty), SIM.isletmeMaks - own, Math.floor(s.cash / price));
    if (n <= 0) return { ok: false, reason: "para" };
    s.cash -= price * n;
    s.biz[id] = s.biz[id] || [];
    for (let k = 0; k < n; k++) s.biz[id].push({ cost: price, day: s.day, cpi0: q.cpi, g0: q.gram.sell, earned: 0 });
    bookOf(s, id).in += price * n;
    pushLog(s, `${n > 1 ? n + " × " : ""}${item.name}`);
    return { ok: true, amount: price * n, qty: n };
  }
  if (item.needs && !hasLook(s, item.needs)) return { ok: false, reason: "arac" };
  const unit = itemPrice(item, q);
  const room = item.vehicle ? SIM.aracMaks - s.cars.length : Infinity;
  if (room <= 0) return { ok: false, reason: "garaj" };
  const n = Math.min(qty, Math.floor(s.cash / unit), room);
  if (n <= 0) return { ok: false, reason: "para" };
  const total = unit * n;
  s.cash -= total;
  if (item.vehicle) {
    const at = s.mainHome || null;
    for (let k = 0; k < n; k++) s.cars.push({ id, at, cost: unit, day: s.day });
  }
  s.bought[id] = (s.bought[id] || 0) + n;
  s.spent[id] = (s.spent[id] || 0) + total;
  pushLog(s, `${n > 1 ? n + " × " : ""}${item.name}`);
  return { ok: true, amount: total, qty: n };
}

// İşletme: aylık gelir = alış ÷ oyundaki geri dönüş süresi (item.game, ortalama 5 ay; oyun kuralı), alıştan sonra enflasyonla büyür.
// Kuyumcuda geri dönüş altın stoğu dışındaki kısma göre (stok elde kalır). Devir: alışın %80'i (oyun kuralı).
// İşletme dökümü: id → { in: yatırılan, earned: kazandırdığı, out: devirden gelen } (bizBookFrom gününden beri)
export function bookOf(s, id) {
  if (!s.bizBook) s.bizBook = {};
  return (s.bizBook[id] = s.bizBook[id] || { in: 0, earned: 0, out: 0 });
}
export const bizBaseShare = (item) => (item.stock ? 1 - item.stock / item.price : 1);
export const bizMonthly = (item, b, q) => ((b.cost * bizBaseShare(item)) / (item.game || item.payback)) * (q.cpi / (b.cpi0 || 1));
// Devir değeri: alışın %80'i. Stoklu işletmede (kuyumcu) stok bugünkü altın fiyatıyla, sabit gider %80'iyle.
export function bizValue(b, item, q) {
  if (item && item.stock && q && q.gram) {
    const share = item.stock / item.price;
    return b.cost * share * (q.gram.sell / (b.g0 || q.gram.sell)) + b.cost * (1 - share) * SIM.isletmeDevirOrani;
  }
  return b.cost * SIM.isletmeDevirOrani;
}
export function sellBiz(s, id, market) {
  const list = s.biz[id];
  if (!list || !list.length || s.finished) return { ok: false };
  const b = list.pop();
  if (!list.length) delete s.biz[id];
  const value = bizValue(b, getItem(id), market ? quotes(market, s.day) : null);
  s.cash += value;
  bookOf(s, id).out += value;
  pushLog(s, `${getItem(id).name}: devredildi +${fmtShort(value)}`);
  return { ok: true, amount: value, loss: b.cost - value };
}

// At: alışın %70'i, her 1.lik +%25, 2.lik +%10, 3.lük +%5; en fazla 5 katı (oyun kuralı)
export function horseValue(h) {
  const it = getItem(h.id);
  const cost = h.cost || (it ? it.price : 0);
  const pl = h.places || [h.wins || 0, 0, 0];
  return cost * Math.min(RESALE.horse.max, RESALE.horse.base + RESALE.horse.per.reduce((a, r, k) => a + r * (pl[k] || 0), 0));
}
export function sellHorse(s, i) {
  const h = s.horses && s.horses[i];
  if (!h || s.finished) return { ok: false };
  const value = horseValue(h);
  s.horses.splice(i, 1);
  s.bought[h.id] = Math.max(0, (s.bought[h.id] || 0) - 1);
  s.spent[h.id] = Math.max(0, (s.spent[h.id] || 0) - value);
  s.cash += value;
  s.income.satis = (s.income.satis || 0) + value;
  pushLog(s, `${h.name} satıldı: +${fmtShort(value)}`);
  return { ok: true, amount: value, name: h.name };
}

// Eşyalar (telefon, saat, çanta, takı, yat…): bugünkü yeni fiyatın RESALE oranıyla anında satılır (oyun kuralı).
export const resaleRate = (item) => (item && item.type === "spend" && !item.vehicle && item.look !== "at" && item.look !== "ralli" ? RESALE.groups[item.group] || 0 : 0);
// Ralli aracı + marka değeri (oyun kuralı, data.js RALLI.deger)
export function ralliValue(c) {
  const pl = c.places || [0, 0, 0], d = RALLI.deger;
  return (c.cost || 0) * Math.min(d.max, d.base + d.per.reduce((a, r, k) => a + r * (pl[k] || 0), 0));
}
export const isGoods = (item) => resaleRate(item) > 0;
export const goodsUnitValue = (item, q) => itemPrice(item, q) * resaleRate(item);
// Yaşam giderleri (aylık): temel geçim + oturduğun evin aidatı + araç sigortaları + helikopter sabit gideri + yat bakımı (kaynaklar GECIM'de)
export function livingCosts(s, q) {
  const out = { gecim: GECIM.temel * q.cpi, aidat: 0, arac: 0, heli: 0, yat: 0 };
  for (const [id, n] of Object.entries(s.live || {})) {
    const it = getItem(id);
    if (!it || !n || GECIM.aidatYok.includes(id)) continue;
    out.aidat += (GECIM.aidat[it.yer] ?? GECIM.aidatIl) * q.cpi * n;
  }
  for (const c of s.cars || []) {
    const it = getItem(c.id);
    if (!it) continue;
    if (it.look === "helikopter") out.heli += (GECIM.heliUsd * q.usd.buy) / 12;
    else out.arac += (vehicleValue(c, s.day) * GECIM.kasko + GECIM.trafik * q.cpi) / 12;
  }
  for (const [id, n] of Object.entries(s.bought || {})) {
    const it = getItem(id);
    if (!it || it.look !== "yat" || !n) continue;
    out.yat += (itemPrice(it, q) * n * GECIM.yat) / 12;   // bugünkü fiyatın %5'i / yıl
  }
  out.total = out.gecim + out.aidat + out.arac + out.heli + out.yat;
  return out;
}
export const GIDER_LABELS = { gecim: "Temel geçim", aidat: "Aidat", arac: "Araç sigortası", heli: "Helikopter sabit gideri", yat: "Yat bakımı" };
export function ownedGoods(s) {
  return Object.entries(s.bought || {}).filter(([id, n]) => n > 0 && isGoods(getItem(id))).map(([id, n]) => ({ item: getItem(id), n }));
}
export function sellGoods(s, market, id, n = 1) {
  const item = getItem(id);
  if (!isGoods(item) || s.finished) return { ok: false };
  const have = s.bought[id] || 0;
  const k = Math.min(have, Math.max(1, Math.floor(n)));
  if (k <= 0) return { ok: false };
  const unit = goodsUnitValue(item, quotes(market, s.day));
  const value = unit * k;
  s.bought[id] = have - k;
  s.spent[id] = Math.max(0, (s.spent[id] || 0) - value);
  s.cash += value;
  s.income.satis = (s.income.satis || 0) + value;
  pushLog(s, `${k > 1 ? k + " × " : ""}${item.name} ikinci ele satıldı: +${fmtShort(value)}`);
  return { ok: true, amount: value, qty: k };
}

// Ev satışı: alıcı bulma süresi sonunda para gelir.
// Ev satış değeri: alışın %50 fazlası (kâr en az 8 milyon TL); piyasa daha yüksekse piyasa değeri (oyun kuralı). Arsa piyasa değeriyle.
export function homeFloor(s, id) {
  const it = getItem(id), n = (s.homes || {})[id] || 0;
  if (!it || it.arsa || !n) return 0;
  const avg = (s.homeCost[id] || 0) / n;
  return avg + Math.max(SIM.evMinKar, avg * SIM.evKarOrani);
}
export const homeUnitValue = (s, id, q) => Math.max(itemPrice(getItem(id), q), homeFloor(s, id));
export function sellHome(s, market, id) {
  const item = getItem(id);
  if (!item || !s.homes[id] || s.finished) return { ok: false };
  const q = quotes(market, s.day);
  const value = homeUnitValue(s, id, q);
  const avgCost = s.homeCost[id] / s.homes[id];
  s.homes[id] -= 1;
  s.homeCost[id] -= avgCost;
  if ((s.live[id] || 0) > s.homes[id]) { s.live[id] = s.homes[id]; if (!s.live[id]) delete s.live[id]; }
  if (s.homes[id] === 0) { delete s.homes[id]; delete s.homeCost[id]; }
  reparkCars(s);
  s.pendingSales.push({ id, value, readyDay: s.day + SIM.konutSatisGun });
  daskSold(s, id);
  pushLog(s, `${item.name} satışa çıktı`);
  return { ok: true, amount: value };
}

// Birikim: TL tutarıyla alım, tutar ya da tümüyle satış
export function savePrice(id, q) {
  if (id === "mevduat") return { buy: 1, sell: 1 };
  return q[id];
}
export function buySaving(s, market, id, tl) {
  if (s.finished) return { ok: false };
  const q = quotes(market, s.day);
  const amount = Math.min(tl, s.cash);
  if (amount < 1) return { ok: false, reason: "para" };
  const p = savePrice(id, q);
  let units = amount / p.buy;
  if (id === "ceyrek") units = Math.floor(units);
  if (units <= 0) return { ok: false, reason: "para" };
  const cost = units * p.buy;
  s.cash -= cost;
  s.savings[id] += units;
  s.savingsCost[id] += cost;
  pushLog(s, `${SAVINGS.find((x) => x.id === id).name}: +${fmtShort(cost)}`);
  return { ok: true, amount: cost };
}
export function sellSaving(s, market, id, fraction = 1) {
  if (s.finished || s.savings[id] <= 0) return { ok: false };
  const q = quotes(market, s.day);
  const p = savePrice(id, q);
  let units = s.savings[id] * fraction;
  if (id === "ceyrek") units = Math.max(1, Math.floor(units));
  if (units <= 0) return { ok: false };
  units = Math.min(units, s.savings[id]);
  const value = units * p.sell;
  const costShare = s.savingsCost[id] * (units / s.savings[id]);
  s.savings[id] -= units;
  s.savingsCost[id] -= costShare;
  if (s.savings[id] < 1e-9) { s.savings[id] = 0; s.savingsCost[id] = 0; }
  s.cash += value;
  pushLog(s, `${SAVINGS.find((x) => x.id === id).name} bozduruldu: ${fmtShort(value)}`);
  return { ok: true, amount: value };
}

// Bir oyun günü ilerlet
// Yıl bitince (ya da erken bitirilince) oyuna devam: yıl dolduysa bir yıl eklenir.
export function canContinue(s) {
  return s.finished && !(s.day >= endDay(MAX_YEARS));
}
export function continueGame(s) {
  if (!canContinue(s)) return { ok: false };
  if (s.day >= endDay(s.years || 1)) s.years = (s.years || 1) + 1;
  s.finished = false;
  pushLog(s, `${yearOfDay(s.day)} başladı`);
  return { ok: true, year: yearOfDay(s.day) };
}

export function stepDay(s, market) {
  if (s.finished) return [];
  const events = [];
  const qPrev = quotes(market, s.day);
  // Faiz: günlük, net (stopaj düşülmüş)
  if (s.savings.mevduat > 0) {
    const net = s.savings.mevduat * (qPrev.depoRate * (1 - MACRO.stopaj.v)) / 365;
    s.savings.mevduat += net;
    s.income.faiz += net;
  }
  s.day += 1;
  const q = quotes(market, s.day);
  // Değer değişimi: piyasa varlıkları (mevduat hariç; o faizde) ve konutlar. Ay özetindeki toplam kazanca girer.
  let mtm = 0;
  for (const sv of SAVINGS) { if (sv.id === "mevduat" || !s.savings[sv.id]) continue; mtm += s.savings[sv.id] * (savePrice(sv.id, q).sell - savePrice(sv.id, qPrev).sell); }
  s.income.piyasa = (s.income.piyasa || 0) + mtm;
  let hv = 0;
  for (const [id, n] of Object.entries(s.homes)) { const it = getItem(id); if (it && !it.fixed) { const f = homeFloor(s, id); hv += (Math.max(itemPrice(it, q), f) - Math.max(itemPrice(it, qPrev), f)) * n; } }
  s.income.emlak = (s.income.emlak || 0) + hv;
  // Ay başı: kira
  if (q.month !== qPrev.month) {
    let rent = 0;
    for (const id of Object.keys(s.homes)) rent += homeRent(getItem(id), qPrev) * rentedCount(s, id);
    if (rent > 0) {
      s.cash += rent;
      s.income.kira += rent;
      kiraKaydet(s, rent);
      events.push({ type: "kira", amount: rent });
      pushLog(s, `Kira geldi: +${fmtShort(rent)}`);
    }
    let biz = 0;
    for (const [id, list] of Object.entries(s.biz || {})) {
      const it = getItem(id); if (!it) continue;
      let sub = 0;
      for (const b of list) { const m = bizMonthly(it, b, qPrev); b.earned = (b.earned || 0) + m; sub += m; }
      bookOf(s, id).earned += sub;
      biz += sub;
    }
    if (biz > 0) {
      s.cash += biz;
      s.income.isletme = (s.income.isletme || 0) + biz;
      events.push({ type: "isletme", amount: biz });
      pushLog(s, `İşletme geliri: +${fmtShort(biz)}`);
    }
    events.push({ type: "ay", month: q.month });
  }
  // Ev satışları
  s.pendingSales = s.pendingSales.filter((p) => {
    if (s.day >= p.readyDay) {
      s.cash += p.value;
      if (p.kind === "arac") s.income.aracSatis = (s.income.aracSatis || 0) + p.value;
      events.push({ type: "satis", amount: p.value, id: p.id, kind: p.kind || "ev" });
      pushLog(s, `${getItem(p.id).name} satıldı: +${fmtShort(p.value)}`);
      return false;
    }
    return true;
  });
  if (s.day >= endDay(s.years || 1)) {
    s.finished = true;
    events.push({ type: "bitti" });
  }
  return events;
}

// ---------- Özet ----------
export function summary(s, market) {
  const q = quotes(market, s.day);
  let spend = 0, give = 0;
  for (const [id, tl] of Object.entries(s.spent)) {
    const it = getItem(id);
    if (!it) continue;
    if (it.type === "give") give += tl; else spend += tl;
  }
  if (s.ev) spend += s.ev.spent || 0;
  const loaned = s.ev ? s.ev.loans.filter((l) => !l.settled).reduce((a, l) => a + l.amount, 0) : 0;
  let homesValue = 0;
  for (const [id, n] of Object.entries(s.homes)) homesValue += homeUnitValue(s, id, q) * n;
  const pending = s.pendingSales.filter((p) => p.kind !== "arac").reduce((a, p) => a + p.value, 0);
  const pendingCars = s.pendingSales.filter((p) => p.kind === "arac").reduce((a, p) => a + p.value, 0);
  let savingsValue = 0;
  for (const sv of SAVINGS) savingsValue += s.savings[sv.id] * savePrice(sv.id, q).sell;
  const vehiclesValue = s.cars.reduce((a, c) => a + vehicleValue(c, s.day), 0) + pendingCars;
  let bizVal = 0, bizMonth = 0;
  for (const [id, list] of Object.entries(s.biz || {})) { const it = getItem(id); for (const b of list) { bizVal += bizValue(b, it, q); if (it) bizMonth += bizMonthly(it, b, q); } }
  const goodsValue = ownedGoods(s).reduce((a, g) => a + g.n * goodsUnitValue(g.item, q), 0);
  const horsesValue = (s.horses || []).reduce((a, h) => a + horseValue(h), 0);
  const venturesValue = (s.ventures || []).filter((v) => !v.done).reduce((a, v) => a + v.amount, 0);
  const borc = (s.krediler || []).reduce((a, k) => a + (k.left || 0), 0);
  const ralliVal = ((s.ralli && s.ralli.cars) || []).reduce((a, c) => a + ralliValue(c), 0);
  const wealth = s.cash + homesValue + pending + savingsValue + vehiclesValue + bizVal + goodsValue + horsesValue + venturesValue + ralliVal - borc;
  return {
    q, spend, give, homesValue, pending, savingsValue, vehiclesValue, bizValue: bizVal, bizMonth, goodsValue, horsesValue, venturesValue, wealth, loaned, borc, ralliValue: ralliVal,
    realWealth: wealth / q.cpi,
    dailyIdle: s.cash * (q.depoRate * (1 - MACRO.stopaj.v)) / 365,
  };
}

const EV_LINES = { "kira-vergisi": "Kira gelir vergisi", "emlak-vergisi": "Emlak vergisi", "degerli-konut": "Değerli konut vergisi", "dask": "DASK (deprem sigortası)", "kredi-faiz": "Kredi faizi", "ralli-gider": "Ralli giderleri", "gecim-ay": "Yaşam giderleri", "eski-sevgili-ay": "Eski sevgiline aylık aktarım", "cocuk-ay": "Çocuğunun okul giderleri", "danisman-ay": "Finans danışmanı ücreti" };
export function topPurchases(s, n = 8) {
  const ev = Object.entries((s.ev && s.ev.lines) || {}).map(([id, tl]) => ({ item: { name: EV_LINES[id] || (SCENARIOS.find((x) => x.id === id) || {}).line || id }, qty: 1, tl }));
  return Object.entries(s.spent)
    .map(([id, tl]) => ({ item: getItem(id), qty: s.bought[id], tl }))
    .filter((p) => p.item)
    .concat(ev)
    .sort((a, b) => b.tl - a.tl)
    .slice(0, n);
}

// ---------- Biçim ----------
const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtTL = (v) => `${nf0.format(Math.round(v))} TL`;
export const fmtTL2 = (v) => `${nf2.format(v)} TL`;
export const fmtNum = (v, d = 0) => new Intl.NumberFormat("tr-TR", { maximumFractionDigits: d }).format(v);
export function fmtShort(v) {
  const a = Math.abs(v);
  if (a >= 1e9) return `${fmtNum(v / 1e9, 2)} milyar TL`;
  if (a >= 1e6) return `${fmtNum(v / 1e6, 1)} milyon TL`;
  if (a >= 1e4) return `${fmtNum(v / 1e3, 0)} bin TL`;
  return fmtTL(v);
}
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export function fmtGameDate(day) {
  const d = dayToDate(day);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export const monthName = (i) => MONTHS[i];
