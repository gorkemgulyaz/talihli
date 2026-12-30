// Talihli · finans: krediler (ihtiyaç, ticari, konut), vergiler (kira gelir vergisi, emlak vergisi, değerli konut vergisi), DASK
// Kaynaklar ve oyun kuralları data.js'te (KREDI, VERGI).
import { KREDI, VERGI } from "./data.js?v=202612301049";
import { quotes, itemPrice, getItem, pushLog, fmtShort, dayToDate, buyItem } from "./engine.js?v=202612301049";

export function finansState(s) {
  if (!s.krediler) s.krediler = [];
  if (!s.vergi) s.vergi = { paid: {}, due: [], kiraYil: {}, dask: [] };
  if (!s.vergi.dask) s.vergi.dask = [];
  if (!s.vergi.kiraYil) s.vergi.kiraYil = {};
  if (!s.vergi.due) s.vergi.due = [];
  if (!s.vergi.paid) s.vergi.paid = {};
  return s;
}

const yearOf = (day) => dayToDate(day).getFullYear();
const monthOf = (day) => dayToDate(day).getMonth();
function spend(s, key, tl) {
  if (!(tl > 0)) return 0;
  const paid = Math.min(tl, Math.max(0, s.cash));
  s.cash -= paid;
  s.ev.spent += paid;
  s.ev.lines[key] = (s.ev.lines[key] || 0) + paid;
  s.vergi.paid[key] = (s.vergi.paid[key] || 0) + paid;
  return paid;
}

// ---------- Krediler ----------
export const KINDS = ["ihtiyac", "ticari", "konut"];
export function kredRate(kind, market, day) {
  const q = quotes(market, day), q0 = quotes(market, 0);
  return KREDI[kind].rate * (q.depoReal / q0.depoReal);
}
export function annuity(L, yearRate, n) {
  const i = yearRate / 12;
  return i > 0 ? (L * i) / (1 - Math.pow(1 + i, -n)) : L / n;
}
export const debt = (s) => (s.krediler || []).reduce((a, k) => a + (k.left || 0), 0);
export const activeLoans = (s, kind) => (s.krediler || []).filter((k) => k.left > 0.5 && (!kind || k.kind === kind));

export function kredLimit(s, kind, market) {
  if (kind === "ihtiyac") return Math.max(0, KREDI.ihtiyac.max - activeLoans(s, "ihtiyac").reduce((a, k) => a + k.left, 0));
  if (kind === "ticari") {
    const invested = Object.values(s.biz || {}).flat().reduce((a, b) => a + (b.cost || 0), 0);
    return Math.max(0, invested * KREDI.ticari.share - activeLoans(s, "ticari").reduce((a, k) => a + k.left, 0));
  }
  return 0;
}
export const ltvFor = (price) => KREDI.konut.ltv.find(([lim]) => price <= lim)[1];

function openLoan(s, market, kind, amount, extra = {}) {
  const rate = kredRate(kind, market, s.day), months = KREDI[kind].months;
  const loan = { kind, amount, left: amount, rate, months, paid: 0, payment: annuity(amount, rate, months), day: s.day, faiz: 0, ...extra };
  s.krediler.push(loan);
  return loan;
}

export function takeLoan(s, market, kind, amount) {
  finansState(s);
  if (s.finished || !(amount > 0)) return { ok: false };
  if (amount > kredLimit(s, kind, market) + 1) return { ok: false, reason: "limit" };
  const loan = openLoan(s, market, kind, amount);
  s.cash += amount;
  pushLog(s, `${KREDI[kind].label}: +${fmtShort(amount)}, ${loan.months} ay`);
  return { ok: true, amount, loan };
}

// Konut kredisiyle ev al: peşinat kasadan, kalanı kredi
export function buyHomeWithLoan(s, market, id) {
  finansState(s);
  const item = getItem(id);
  if (!item || item.type !== "home" || s.finished) return { ok: false };
  const price = itemPrice(item, quotes(market, s.day));
  const L = Math.floor(price * ltvFor(price));
  if (s.cash < price - L) return { ok: false, reason: "para" };
  s.cash += L;
  const res = buyItem(s, market, id, 1);
  if (!res.ok) { s.cash -= L; return res; }
  const loan = openLoan(s, market, "konut", L, { home: id });
  pushLog(s, `Konut kredisi: +${fmtShort(L)}, ${loan.months} ay`);
  return { ...res, loan, down: price - L };
}

export function closeLoan(s, i) {
  const k = s.krediler[i];
  if (!k || !(k.left > 0) || s.finished) return { ok: false };
  if (s.cash < k.left) return { ok: false, reason: "para" };
  const amt = k.left;
  s.cash -= amt; k.paid += amt; k.left = 0; k.closed = s.day;
  pushLog(s, `${KREDI[k.kind].label} kapatıldı: −${fmtShort(amt)}`);
  return { ok: true, amount: amt };
}

// Aylık taksit: kasadan; yetmezse mevduattan; o da yetmezse ödenmeyen kısım borca eklenir
function payLoans(s, out) {
  let total = 0, faiz = 0;
  for (const k of s.krediler) {
    if (!(k.left > 0.5)) continue;
    const interest = k.left * (k.rate / 12);
    const due = Math.min(k.payment, k.left + interest);
    let paid = Math.min(due, Math.max(0, s.cash));
    s.cash -= paid;
    if (paid < due && (s.savings.mevduat || 0) > 0) {
      const take = Math.min(due - paid, s.savings.mevduat);
      s.savings.mevduat -= take; s.savingsCost.mevduat = Math.max(0, (s.savingsCost.mevduat || 0) - take); paid += take;
    }
    k.faiz += Math.min(paid, interest);
    k.left = k.left + interest - paid;
    k.paid += paid;
    if (paid < due - 1) { k.late = (k.late || 0) + 1; pushLog(s, `${KREDI[k.kind].label} taksiti eksik ödendi: ${fmtShort(due - paid)} borca eklendi`); }
    if (k.left < 1) { k.left = 0; k.closed = s.day; pushLog(s, `${KREDI[k.kind].label} bitti`); }
    total += paid; faiz += Math.min(paid, interest);
  }
  if (total > 0) {
    s.ev.lines["kredi-faiz"] = (s.ev.lines["kredi-faiz"] || 0) + faiz;
    s.ev.spent += faiz;
    s.income.kredFaiz = (s.income.kredFaiz || 0) + faiz;
    pushLog(s, `Kredi taksitleri: −${fmtShort(total)} (faiz ${fmtShort(faiz)})`);
    out.push({ type: "kredi", amount: total, faiz });
  }
}

// ---------- Vergiler ----------
export function gelirVergisi(matrah, cpi) {
  let tax = 0, prev = 0;
  for (const [lim, r] of VERGI.tarife) {
    const top = lim * cpi;
    if (matrah <= prev) break;
    tax += (Math.min(matrah, top) - prev) * r;
    prev = top;
  }
  return Math.max(0, tax);
}
export function kiraVergisi(kira, cpi) {
  const kalan = Math.max(0, kira - VERGI.kiraIstisna * cpi);
  return gelirVergisi(kalan * (1 - VERGI.goturu), cpi);
}
function dkv(value, cpi) {
  const esik = VERGI.dkvEsik * cpi;
  if (value <= esik) return 0;
  let tax = 0, prev = esik;
  for (const [lim, r] of VERGI.dkvDilim) {
    const top = lim * cpi;
    if (value <= prev) break;
    tax += (Math.min(value, top) - prev) * r;
    prev = top;
  }
  return tax;
}
// 1 Ocak'taki sahipliğe göre yıllık emlak vergisi ve değerli konut vergisi
export function emlakYillik(s, q) {
  let emlak = 0;
  const degerli = [];
  for (const [id, n] of Object.entries(s.homes || {})) {
    const it = getItem(id);
    if (!it || !n) continue;
    const v = itemPrice(it, q);
    emlak += v * n * (it.arsa ? VERGI.emlakArsa : VERGI.emlakKonut);
    if (!it.arsa) for (let k = 0; k < n; k++) if (v > VERGI.dkvEsik * q.cpi) degerli.push(v);
  }
  degerli.sort((a, b) => a - b);
  const dk = degerli.slice(1).reduce((a, v) => a + dkv(v, q.cpi), 0); // en düşük değerli olan muaf
  return { emlak, dkv: dk };
}

// DASK: her ev için yıllık poliçe, alışta başlar
export const daskPrim = (q) => VERGI.daskTeminat * VERGI.daskOran * q.cpi;
export function daskNew(s, market, id) {
  finansState(s);
  const it = getItem(id);
  if (!it || it.arsa) return 0;
  const p = daskPrim(quotes(market, s.day));
  s.vergi.dask.push({ id, due: s.day + 365 });
  return spend(s, "dask", p);
}
export function daskSold(s, id) {
  finansState(s);
  const i = s.vergi.dask.findIndex((d) => d.id === id);
  if (i >= 0) s.vergi.dask.splice(i, 1);
}

// Kira gelirini tahsil edildiği yıla yaz (engine.stepDay ay başında çağırır)
export function kiraKaydet(s, tl) {
  finansState(s);
  const y = yearOf(s.day);
  s.vergi.kiraYil[y] = (s.vergi.kiraYil[y] || 0) + tl;
}

// Ay başı: krediler, vergi takvimi, DASK yenilemesi
export function finansMonthly(s, market) {
  finansState(s);
  const out = [], q = quotes(market, s.day), y = yearOf(s.day), m = monthOf(s.day);
  payLoans(s, out);
  // Yeni yılın 1 Ocak'ı: emlak ve değerli konut vergisi tahakkuku
  if (m === 0 && s.day > 0 && s.vergi.tahakkukYil !== y) {
    s.vergi.tahakkukYil = y;
    const t = emlakYillik(s, q);
    if (t.emlak > 0) s.vergi.due.push({ k: "emlak-vergisi", y, ay: 4, tl: t.emlak / 2 }, { k: "emlak-vergisi", y, ay: 10, tl: t.emlak / 2 });
    if (t.dkv > 0) s.vergi.due.push({ k: "degerli-konut", y, ay: 1, tl: t.dkv / 2 }, { k: "degerli-konut", y, ay: 7, tl: t.dkv / 2 });
  }
  // Mart: geçen yılın kira geliri beyanı; Mart ve Temmuz taksitleri
  if (m === 2 && s.vergi.beyanYil !== y) {
    s.vergi.beyanYil = y;
    const kira = s.vergi.kiraYil[y - 1] || 0;
    const tax = kiraVergisi(kira, q.cpi);
    if (tax > 0) {
      s.vergi.due.push({ k: "kira-vergisi", y, ay: 2, tl: tax / 2 }, { k: "kira-vergisi", y, ay: 6, tl: tax / 2 });
      pushLog(s, `${y - 1} kira geliri beyan edildi: vergi ${fmtShort(tax)}, Mart ve Temmuz'da`);
    }
  }
  // Vadesi gelen taksitler
  let vergi = 0;
  for (const d of s.vergi.due) {
    if (d.done || d.y > y || (d.y === y && d.ay > m)) continue;
    const paid = spend(s, d.k, d.tl);
    d.done = true; d.paidTl = paid; vergi += paid;
  }
  s.vergi.due = s.vergi.due.filter((d) => !d.done || d.y >= y - 1);
  if (vergi > 0) { pushLog(s, `Vergi ödendi: −${fmtShort(vergi)}`); out.push({ type: "vergi", amount: vergi }); }
  // DASK yenileme
  let dask = 0;
  for (const d of s.vergi.dask) if (s.day >= d.due) { dask += spend(s, "dask", daskPrim(q)); d.due += 365; }
  if (dask > 0) { pushLog(s, `DASK yenilendi: −${fmtShort(dask)}`); out.push({ type: "dask", amount: dask }); }
  return out;
}

// Yıl sonu sıralaması için ödenmemiş vergi yükü: bekleyen taksitler + bu yılın kira geliri için doğacak vergi
export function vergiYuku(s, market) {
  finansState(s);
  const q = quotes(market, s.day), y = yearOf(s.day);
  const bekleyen = s.vergi.due.filter((d) => !d.done).reduce((a, d) => a + d.tl, 0);
  // Henüz beyan edilmemiş yılların kira geliri (Mart'ta beyan edilen yıl: beyanYil - 1)
  let buYil = 0;
  for (const [yy, kira] of Object.entries(s.vergi.kiraYil)) if (!s.vergi.beyanYil || Number(yy) >= s.vergi.beyanYil) buYil += kiraVergisi(kira, q.cpi);
  return { bekleyen, buYil, toplam: bekleyen + buYil, y };
}
export const VERGI_LABELS = { "kira-vergisi": "Kira gelir vergisi", "emlak-vergisi": "Emlak vergisi", "degerli-konut": "Değerli konut vergisi", "dask": "DASK (deprem sigortası)" };
