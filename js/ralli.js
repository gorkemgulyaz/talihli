// Talihli · ralli takımı: araç al, Türkiye Ralli Şampiyonası takviminde yarış, derece yaptıkça marka değerlenir; her rallinin gideri var.
// Kaynaklar ve oyun kuralları data.js RALLI'de.
import { RALLI } from "./data.js?v=202612301049";
import { quotes, getItem, pushLog, fmtShort, dayToDate, ralliValue, itemPrice } from "./engine.js?v=202612301049";

export function ralliState(s) {
  if (!s.ralli) s.ralli = { team: null, cars: [], gider: 0, deger: 0 };
  for (const c of s.ralli.cars) if (!c.places) c.places = [0, 0, 0];
  return s;
}
export const hasTeam = (s) => Boolean(s.ralli && s.ralli.cars.length);

export function addRalliCar(s, id, unitCost) {
  ralliState(s);
  const n = s.ralli.cars.length + 1;
  s.ralli.cars.push({ id, no: n, cost: unitCost, day: s.day, runs: 0, dnf: 0, places: [0, 0, 0], spent: 0, last: null });
  return s.ralli.cars.length - 1;
}

export function ralliOfDay(day) {
  const d = dayToDate(day);
  return RALLI.takvim.find((r) => r.ay === d.getMonth() && r.gun === d.getDate()) || null;
}
export function nextRalli(day) {
  for (let k = 0; k < 370; k++) { const r = ralliOfDay(day + k); if (r) return { day: day + k, ralli: r }; }
  return null;
}
export const ralliGider = (q) => RALLI.giderEur * q.eur.buy;

function rng(seed) {
  let h = 1779033703;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

// Her gün çağrılır: ralli günüyse takımdaki her araç yarışır
export function ralliDaily(s, market) {
  if (!hasTeam(s) || s.finished) return null;
  const r = ralliOfDay(s.day);
  if (!r) return null;
  const q = quotes(market, s.day), cost = ralliGider(q), results = [];
  s.ralli.cars.forEach((c, i) => {
    const paid = Math.min(cost, Math.max(0, s.cash));
    s.cash -= paid; c.spent += paid; s.ralli.gider += paid;
    s.ev.spent += paid; s.ev.lines["ralli-gider"] = (s.ev.lines["ralli-gider"] || 0) + paid;
    const rnd = rng(`ralli:${s.seed}:${s.day}:${i}`);
    c.runs += 1; c.last = s.day;
    let place = null;
    if (rnd() >= RALLI.dnf) {
      const w = RALLI.agirlik, tot = w.reduce((a, b) => a + b, 0);
      let x = rnd() * tot;
      place = 1;
      for (let k = 0; k < w.length; k++) { x -= w[k]; if (x < 0) { place = k + 1; break; } }
    } else c.dnf += 1;
    const before = ralliValue(c);
    if (place && place <= 3) c.places[place - 1] += 1;
    const gain = ralliValue(c) - before;
    s.ralli.deger += gain;
    pushLog(s, `${s.ralli.team || "Takımın"} #${c.no}, ${r.name}: ${place ? `${place}.` : "yarışı bitiremedi"}${gain > 0 ? ` (marka +${fmtShort(gain)})` : ""} · gider −${fmtShort(paid)}`);
    results.push({ car: c, place, gain, paid });
  });
  return { ralli: r, results };
}

export function sellRalliCar(s, i) {
  ralliState(s);
  const c = s.ralli.cars[i];
  if (!c || s.finished) return { ok: false };
  const value = ralliValue(c);
  s.cash += value;
  s.ralli.cars.splice(i, 1);
  s.bought[c.id] = Math.max(0, (s.bought[c.id] || 0) - 1);
  s.spent[c.id] = Math.max(0, (s.spent[c.id] || 0) - (c.cost || 0));
  s.income.satis = (s.income.satis || 0) + value;
  pushLog(s, `${s.ralli.team || "Ralli"} #${c.no} satıldı: +${fmtShort(value)}`);
  return { ok: true, amount: value };
}
export const ralliPrice = (market, day) => itemPrice(getItem("ralli-fabia"), quotes(market, day));
