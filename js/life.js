// Talihli · hayat: ikramiye vergisi, maaş ve iş, eski sevgili, evlat edinme, finans danışmanı, inşaatlar
import { JOB, PARTNER, ADVISOR, CHILD, BUILD, jackpotTax } from "./data.js?v=202612301049";
import { quotes, itemPrice, getItem, pushLog, fmtShort, summary, monthIndex, dayToDate, livingCosts } from "./engine.js?v=202612301049";
import { finansState, finansMonthly, daskNew } from "./finans.js?v=202612301049";

export function lifeState(s) {
  if (s.job === undefined) s.job = { employed: false, since: 0 };     // eski kayıtlar: işsiz başlar
  if (s.fame === undefined) s.fame = 0;
  if (!s.partner) s.partner = { on: false };
  if (!s.advisor) s.advisor = { on: false };
  if (!s.child) s.child = { applied: null, joined: null };
  if (!s.builds) s.builds = [];
  if (!s.bizNames) s.bizNames = {};
  if (!s.income) s.income = {};
  if (!s.badges) s.badges = {};
  finansState(s);
  return s;
}
const evLine = (s, id, tl) => { s.ev.spent += tl; s.ev.lines[id] = (s.ev.lines[id] || 0) + tl; };

// İlk gün bitmeden vergi kesilir (yeni oyunlarda bir kez)
export function applyTax(s) {
  if (s.taxPaid) return 0;
  const tax = jackpotTax();
  s.cash -= tax;
  s.taxPaid = tax;
  pushLog(s, `İkramiye vergisi (%20): −${fmtShort(tax)}`);
  return tax;
}

export const salaryNow = (s, market) => Math.round(JOB.salary * ((s.job && s.job.pay) || 1) * quotes(market, s.day).cpi);

export function quitJob(s) {
  if (!s.job.employed) return false;
  s.job = { employed: false, since: s.job.since, quit: s.day };
  pushLog(s, "İşten istifa ettin");
  return true;
}
export function endPartner(s) {
  if (!s.partner.on) return false;
  s.partner = { on: false, ended: s.day };
  pushLog(s, "Eski sevgilinle yollarınızı ayırdın");
  return true;
}
export function setAdvisor(s, on) {
  s.advisor = on ? { on: true, since: s.day } : { on: false };
  pushLog(s, on ? "Finans danışmanı tuttun" : "Finans danışmanınla çalışmayı bıraktın");
}
export function applyAdoption(s) {
  if (s.child.applied != null) return false;
  s.child = { applied: s.day, joined: null };
  pushLog(s, "Evlat edinme başvurusu yaptın");
  return true;
}

// Arsaya ev dik: arsa parselden çıkar, inşaat başlar; bitince "ev-dik-beykoz" olur
export function buildHouse(s, market, idx) {
  const plots = s.plots["arsa-beykoz"] || [];
  if (!plots.includes(idx)) return { ok: false };
  const q = quotes(market, s.day);
  const cost = Math.round(BUILD.evM2 * BUILD.evTL * q.cpi);
  if (s.cash < cost) return { ok: false, reason: "para" };
  const n = s.homes["arsa-beykoz"] || 0;
  const land = n ? (s.homeCost["arsa-beykoz"] || 0) / n : 0;
  s.cash -= cost;
  plots.splice(plots.indexOf(idx), 1);
  s.homes["arsa-beykoz"] = n - 1;
  s.homeCost["arsa-beykoz"] = Math.max(0, (s.homeCost["arsa-beykoz"] || 0) - land);
  if (!s.homes["arsa-beykoz"]) { delete s.homes["arsa-beykoz"]; delete s.homeCost["arsa-beykoz"]; }
  s.builds.push({ kind: "ev", idx, start: s.day, done: s.day + BUILD.evDays, cost, land });
  pushLog(s, `Arsana ev dikiliyor: −${fmtShort(cost)}`);
  return { ok: true, amount: cost };
}
// Okul ya da hastane: parası şimdi ödenir, bina inşaat süresi sonunda açılır
export function startCharity(s, market, id, name) {
  const it = getItem(id);
  if (!it || !it.build) return { ok: false };
  const p = itemPrice(it, quotes(market, s.day));
  if (s.cash < p) return { ok: false, reason: "para" };
  s.cash -= p;
  s.bought[id] = (s.bought[id] || 0) + 1;
  s.spent[id] = (s.spent[id] || 0) + p;
  s.builds.push({ kind: it.build, id, name, start: s.day, done: s.day + it.buildDays });
  pushLog(s, `${name} için temel atıldı: −${fmtShort(p)}`);
  return { ok: true, amount: p };
}
export const buildOf = (s, kind) => (s.builds || []).filter((b) => b.kind === kind);

// Her gün: biten inşaatlar, evlat edinme
export function lifeDaily(s, market) {
  const out = [];
  for (const b of s.builds) {
    if (b.finished || s.day < b.done) continue;
    b.finished = true;
    if (b.kind === "ev") {
      const id = "ev-dik-beykoz";
      s.homes[id] = (s.homes[id] || 0) + 1;
      s.homeCost[id] = (s.homeCost[id] || 0) + b.cost + b.land;
      if (market) daskNew(s, market, id);
      (s.plots[id] = s.plots[id] || []).push(b.idx);
      const living = Object.values(s.live || {}).some((v) => v > 0);
      if (!living) { s.live[id] = 1; s.mainHome = id; }
      pushLog(s, "Arsandaki evin bitti");
      out.push({ type: "ev-bitti", moved: !living });
    } else {
      pushLog(s, `${b.name} açıldı`);
      out.push({ type: "hayir-acildi", b });
    }
  }
  if (s.child.applied != null && s.child.joined == null && s.day >= s.child.applied + CHILD.wait) {
    s.child.joined = s.day;
    pushLog(s, "Evlat edinme süreci tamamlandı: çocuğun artık seninle");
    out.push({ type: "cocuk-geldi" });
  }
  return out;
}

// Her ay başı (stepDay'in "ay" olayından sonra): maaş, eski sevgiliye aktarım, çocuk gideri, danışman
export function lifeMonthly(s, market) {
  const q = quotes(market, s.day), out = [];
  if (s.job.employed) {
    const pay = Math.round(JOB.salary * (s.job.pay || 1) * q.cpi);
    s.cash += pay;
    s.income.maas = (s.income.maas || 0) + pay;
    pushLog(s, `Maaş yattı: +${fmtShort(pay)}`);
    out.push({ type: "maas", amount: pay });
  }
  // Krediler, vergi takvimi, DASK
  out.push(...finansMonthly(s, market));
  // Yaşam giderleri: temel geçim + yaşam tarzı (aidat, araç sigortası, helikopter, yat); kasada ne varsa o kadar düşer
  {
    const c = livingCosts(s, q), paid = Math.min(Math.round(c.total), Math.max(0, s.cash));
    if (paid > 0) {
      s.cash -= paid; evLine(s, "gecim-ay", paid);
      s.giderler = s.giderler || {};
      const k = c.total > 0 ? paid / c.total : 0;
      for (const key of ["gecim", "aidat", "arac", "heli", "yat"]) if (c[key]) s.giderler[key] = (s.giderler[key] || 0) + c[key] * k;
      pushLog(s, `Yaşam giderleri: −${fmtShort(paid)}`);
      out.push({ type: "gecim", amount: paid, parts: c });
    }
  }
  if (s.partner.on) {
    const tl = PARTNER.monthly;
    const paid = Math.min(tl, Math.max(0, s.cash));
    s.cash -= paid; evLine(s, "eski-sevgili-ay", paid);
    pushLog(s, `Eski sevgiline aylık aktarım: −${fmtShort(paid)}`);
    out.push({ type: "partner", amount: paid });
  }
  if (s.child.joined != null) {
    const tl = Math.min(Math.round(CHILD.monthly * q.cpi), Math.max(0, s.cash));
    s.cash -= tl; evLine(s, "cocuk-ay", tl);
    out.push({ type: "cocuk", amount: tl });
  }
  if (s.advisor.on) {
    const sum = summary(s, market);
    const managed = s.savings.mevduat || 0;
    const fee = Math.min(Math.round(managed * ADVISOR.feeYear / 12), Math.max(0, s.cash));
    if (fee > 0) { s.cash -= fee; evLine(s, "danisman-ay", fee); }
    const extra = s.cash - sum.wealth * ADVISOR.keep;
    if (extra > 10000) {
      s.cash -= extra; s.savings.mevduat += extra; s.savingsCost.mevduat = (s.savingsCost.mevduat || 0) + extra;
      pushLog(s, `Danışmanın ${fmtShort(extra)} mevduata koydu`);
    }
    out.push({ type: "danisman", fee, moved: Math.max(0, extra) });
  }
  return out;
}

// Avatar hafta içi 09–18 arası iş yerinde
export function atWork(s, hour) {
  if (!s || !s.job || !s.job.employed) return false;
  const wd = dayToDate(s.day).getDay();
  return wd >= 1 && wd <= 5 && hour >= 9 && hour < 18;
}
export { monthIndex };
