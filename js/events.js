// Talihli · aile ve çevre olayları
// Ayın belli günlerinde bir istek kartı çıkar. Oyun durmaz; oyuncu kabul eder, reddeder ya da görmezden gelir.
import { SCENARIOS, VENTURE_RISK, RESALE } from "./data.js?v=202612301049";
import { quotes, itemPrice, buyItem, dayToDate, monthIndex, pushLog, fmtShort, getItem } from "./engine.js?v=202612301049";

export const EVENT_DAYS = [6, 20];   // ayın kaçında olay çıkar (bilinirlik arttıkça 13 ve 27 de eklenir)
export const eventDays = (s) => EVENT_DAYS.concat((s.fame || 0) >= 1 ? [13] : [], (s.fame || 0) >= 2 ? [27] : []);
export const EVENT_WAIT = 3;         // kaç oyun günü beklenir; sonra "görmezden gelindi"
const REPEAT_MONTHS = 12;            // aynı istek en erken kaç ay sonra yine gelir

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function evState(s) {
  if (!s.ev) s.ev = { seen: {}, spent: 0, lines: {}, loans: [], active: null };
  return s.ev;
}
export const scenario = (id) => SCENARIOS.find((x) => x.id === id);

// Kartta gösterilecek tutar (fiyatı olan kalemlerde bugünkü fiyat)
export function scenarioPrice(s, market, sc) {
  if (sc.kind === "fame" || sc.kind === "partner" || sc.kind === "job") return 0;
  const q = quotes(market, s.day);
  if (sc.kind === "venture") return Math.round((sc.price * q.cpi) / 1000) * 1000;
  if (sc.item) return itemPrice(getItem(sc.item), q);
  if (sc.kind === "bill") return Math.round(sc.price * q.cpi);
  return sc.price;
}

// İş teklifi: yalnızca işin yokken, işten ayrıldıktan en az 60 gün sonra ve son iş teklifinden (hangisi olursa) en az 6 ay sonra (oyun kuralı)
const JOB_WAIT_DAYS = 60, JOB_GAP_MONTHS = 6;
function jobOfferOk(s, ev, m) {
  if (!s.job || s.job.employed) return false;
  if (s.day - (s.job.quit || 0) < JOB_WAIT_DAYS) return false;
  for (const x of SCENARIOS) if (x.kind === "job" && ev.seen[x.id] && m - ev.seen[x.id].month < JOB_GAP_MONTHS) return false;
  return true;
}
function eligible(s) {
  const ev = evState(s), m = monthIndex(s.day);
  return SCENARIOS.filter((sc) => {
    if (sc.fame && (s.fame || 0) < sc.fame) return false;
    if (sc.kind === "partner" && s.partner && s.partner.on) return false;
    if (sc.kind === "job" && !jobOfferOk(s, ev, m)) return false;                         // iş teklifi seyrek: işsizken, 2 ay sonra, 6 ayda bir
    if (sc.kind === "venture" && (s.ventures || []).some((v) => v.id === sc.id && !v.done)) return false;
    if (sc.item && !getItem(sc.item)) return false;
    const seen = ev.seen[sc.id];
    if (!seen) return true;
    if (m - seen.month < (sc.repeat || REPEAT_MONTHS)) return false;
    if (seen.choice === "yes" && (sc.kind === "gift" || sc.kind === "buy")) return false;   // istediğini aldıysa bir daha istemez
    if (sc.kind === "loan" && ev.loans.some((l) => !l.settled)) return false;              // borç açıkken yenisini istemez
    return true;
  });
}

// Her gün çağrılır: zamanı geldiyse yeni olay başlatır, döndürür
export function maybeStart(s) {
  const ev = evState(s);
  if (s.finished || ev.active) return null;
  if (!eventDays(s).includes(dayToDate(s.day).getDate())) return null;
  let list = eligible(s);
  if ((s.fame || 0) >= 2) list = list.concat(list.filter((x) => x.kind === "loan")); // ünlüysen borç isteyen çok
  if (!list.length) return null;
  const first = list.find((x) => x.first && !ev.seen[x.id]);
  const sc = first || list[hash(`${s.seed}:${s.day}`) % list.length];
  ev.active = { id: sc.id, day: s.day, until: s.day + EVENT_WAIT, again: Boolean(ev.seen[sc.id]) };
  return sc;
}

// choice: "yes" | "no" | "ignore"
export function resolve(s, market, choice) {
  const ev = evState(s), a = ev.active;
  if (!a) return { ok: false };
  const sc = scenario(a.id);
  if (!sc) { ev.active = null; return { ok: false }; }
  const who = sc.who.toLocaleLowerCase("tr");
  if (choice === "yes") {
    const price = scenarioPrice(s, market, sc);
    if (sc.kind === "buy") {
      const res = buyItem(s, market, sc.item, 1);
      if (!res.ok) return res;
    } else {
      if (s.cash < price) return { ok: false, reason: "para" };
      s.cash -= price;
      if (sc.kind === "fame") {
        s.fame = Math.min(5, (s.fame || 0) + 1);
        pushLog(s, `${sc.who}: röportaj verdin. Bilinirlik ${s.fame}/5`);
      } else if (sc.kind === "partner") {
        s.partner = { on: true, since: s.day };
        pushLog(s, "Eski sevgilinle yeniden birliktesin");
      } else if (sc.kind === "job") {
        s.job = { employed: true, since: s.day, pay: sc.pay || 1, via: sc.id };
        pushLog(s, `${sc.line}: kabul ettin, yeniden maaşlı çalışıyorsun`);
      } else if (sc.kind === "venture") {
        const r = VENTURE_RISK[sc.risk] || VENTURE_RISK.orta;
        const u = (hash(`${s.seed}:${s.day}:${sc.id}:ortak`) % 10000) / 10000;
        let k = 0, c = r.p[0];
        while (k < r.p.length - 1 && u >= c) { k += 1; c += r.p[k]; }
        (s.ventures = s.ventures || []).push({ id: sc.id, amount: price, day: s.day, due: s.day + Math.round(sc.months * 30), k, mult: r.m[k], done: false });
        pushLog(s, `${sc.line}: −${fmtShort(price)}`);
      } else if (sc.kind === "loan") {
        const h = hash(`${s.seed}:${s.day}:borc`);
        ev.loans.push({ id: sc.id, amount: price, day: s.day, due: s.day + 180 + (h % 181), back: h % 2 === 0, settled: false });
        pushLog(s, `${sc.line}: −${fmtShort(price)}`);
      } else {
        ev.spent += price;
        ev.lines[sc.id] = (ev.lines[sc.id] || 0) + price;
        pushLog(s, `${sc.line}: −${fmtShort(price)}`);
      }
    }
    ev.seen[sc.id] = { day: s.day, month: monthIndex(s.day), choice };
    ev.active = null;
    return { ok: true, sc, amount: price };
  }
  pushLog(s, choice === "no" ? (sc.noLog || `${sc.who} isteğini geri çevirdin`) : `${sc.who}: görmezden geldin`);
  ev.seen[sc.id] = { day: s.day, month: monthIndex(s.day), choice };
  ev.active = null;
  void who;
  return { ok: true, sc, amount: 0 };
}

// Ortaklık hissesini sonuçtan önce arkadaşına geri sat: koyduğunun %60'ı (oyun kuralı)
export function sellVenture(s, i) {
  const v = (s.ventures || [])[i];
  if (!v || v.done || s.finished) return { ok: false };
  const value = v.amount * RESALE.venture;
  v.done = true; v.sold = true; v.payout = value;
  s.cash += value;
  s.income.ortaklik = (s.income.ortaklik || 0) + value - v.amount;
  const sc = scenario(v.id);
  pushLog(s, `${sc ? sc.line : "Ortaklık"}: hisseni geri sattın +${fmtShort(value)}`);
  return { ok: true, amount: value, sc };
}

// Her gün: süresi dolan kart, vadesi gelen borçlar ve sonuçlanan ortaklıklar
export function tick(s, market) {
  const ev = evState(s), out = [];
  for (const v of s.ventures || []) {
    if (v.done || s.day < v.due) continue;
    v.done = true;
    v.payout = Math.round(v.amount * v.mult);
    s.cash += v.payout;
    s.income.ortaklik = (s.income.ortaklik || 0) + v.payout - v.amount;
    const sc = scenario(v.id);
    pushLog(s, `${sc ? sc.line : "Ortaklık"} sonuçlandı: ${v.payout ? `+${fmtShort(v.payout)}` : "battı"}`);
    out.push({ type: "ortaklik", v, sc });
  }
  if (ev.active && s.day > ev.active.until) { const r = resolve(s, market, "ignore"); if (r.ok) out.push({ type: "olay-gecti", sc: r.sc }); }
  for (const l of ev.loans) {
    if (l.settled || s.day < l.due) continue;
    l.settled = true;
    const sc = scenario(l.id);
    if (l.back) {
      s.cash += l.amount;
      pushLog(s, `${sc ? sc.who : "Borç"} borcunu ödedi: +${fmtShort(l.amount)}`);
      out.push({ type: "borc-dondu", amount: l.amount, sc });
    } else {
      pushLog(s, `${sc ? sc.who : "Borç"} borcunu ödeyemedi`);
      out.push({ type: "borc-batti", amount: l.amount, sc });
    }
  }
  return out;
}

export function openLoans(s) {
  return (s.ev ? s.ev.loans : []).filter((l) => !l.settled).reduce((a, l) => a + l.amount, 0);
}
