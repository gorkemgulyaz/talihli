// Talihli · at yarışı: alınan taylar pazar günleri Veliefendi'de koşar.
// Gerçek olan: ikramiye tutarları, derece dağılımı, jokey payı, at sahibi primi (data.js RACE).
// Oyun kuralı olan: koşudaki at sayısı, dinlenme süresi, sonucu belirleyen rastgelelik, tayın yaşı.
import { RACE, SIM } from "./data.js?v=202612301049";
import { getItem, pushLog, dayToDate, quotes, hashStr, mulberry32 } from "./engine.js?v=202612301049";

const tl = (n) => Math.round(n).toLocaleString("tr-TR");

export function horseState(s) {
  if (!s.horses) {
    s.horses = [];
    for (const [id, n] of Object.entries(s.bought || {})) {
      const it = getItem(id);
      if (it && it.look === "at") for (let k = 0; k < Math.min(n, 20); k++) s.horses.push(newHorse(id, s.horses.length, s.day));
    }
  }
  for (const h of s.horses) { if (!h.cost) { const it = getItem(h.id); h.cost = it ? it.price : 0; } if (!h.places) h.places = [h.wins || 0, 0, 0]; }
  if (s.raceWatch === undefined) s.raceWatch = true;
  s.income.yaris = s.income.yaris || 0;
  return s;
}
function newHorse(id, i, day, cost) { return { id, name: `Tay ${i + 1}`, day, last: null, on: true, runs: 0, wins: 0, earned: 0, cost: cost || 0 }; }
// Satın alınan tayları ekler, ilk yeni tayın sırasını döner
export function addHorses(s, id, n, unitCost) {
  const first = s.horses.length;
  for (let k = 0; k < n; k++) s.horses.push(newHorse(id, s.horses.length, s.day, unitCost));
  return first;
}

// 2027 → 3 yaş takvimi, sonraki yıllar → 4 yaş ve üstü
export function ageSet(day) { return RACE.ages[Math.min(RACE.ages.length - 1, Math.max(0, dayToDate(day).getFullYear() - 2027))]; }
function isBig(d, big) {
  if (d.getDay() !== 0 || d.getMonth() !== big.month) return false;
  if (big.first) return d.getDate() <= 7;
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() + 7 > last;
}
export function raceOfDay(day) {
  const d = dayToDate(day);
  if (d.getDay() !== 0) return null;
  const set = ageSet(day);
  return isBig(d, set.big) ? { kind: "big", ...set.big } : { kind: "weekly", ...set.weekly };
}
const canRun = (h, day, race) => h.on && day > h.day && (race.kind === "big" || h.last == null || day - h.last >= RACE.rest);

// Bir atın sıradaki koşusu (gösterim için)
export function nextRaceFor(s, h) {
  for (let d = s.day + 1; d <= s.day + 70; d++) {
    const r = raceOfDay(d);
    if (r && canRun(h, d, r)) return { day: d, race: r };
  }
  return null;
}
// Önümüzdeki büyük koşu
export function nextBig(s) {
  for (let d = s.day + 1; d <= s.day + 400; d++) { const r = raceOfDay(d); if (r && r.kind === "big") return { day: d, race: r }; }
  return null;
}

// Pazar günü: koşabilecek atlar koşar, sonuç kasaya yazılır
export function raceDaily(s, market) {
  if (!s.horses || !s.horses.length || s.finished) return null;
  const race = raceOfDay(s.day);
  if (!race) return null;
  const mine = s.horses.map((h, i) => ({ h, i })).filter((x) => canRun(x.h, s.day, race));
  if (!mine.length) return null;
  const q = quotes(market, s.day);
  const rnd = mulberry32(hashStr(`yaris:${s.seed}:${s.day}`));
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const n = Math.max(RACE.field, mine.length + 4);
  const pool = RACE.rivals.slice();
  for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
  const field = mine.map(({ h, i }) => ({ name: h.name, mine: true, idx: i, perf: (RACE.rating[h.id] || 0) + gauss() }));
  for (let k = 0; field.length < n; k++) field.push({ name: pool[k % pool.length], mine: false, perf: gauss() });
  const nums = field.map((_, k) => k + 1);
  for (let k = nums.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [nums[k], nums[j]] = [nums[j], nums[k]]; }
  field.forEach((f, k) => { f.no = nums[k]; f.pace = (rnd() - 0.5) * 0.7; });
  field.sort((a, b) => b.perf - a.perf);
  field.forEach((f, k) => { f.place = k + 1; });
  const prize = Math.round((race.prize * q.cpi * SIM.boost) / 1000) * 1000; // getiri çarpanı (oyun kuralı)
  const results = [];
  let fameUp = false;
  for (const f of field.filter((x) => x.mine)) {
    const h = s.horses[f.idx], p = f.place;
    const gross = p <= RACE.share.length ? prize * RACE.share[p - 1] : 0;
    const jockey = gross * (RACE.jockey[p - 1] || 0);
    const bonus = p === 1 ? prize * RACE.owner : 0;
    const net = Math.round(gross - jockey + bonus);
    s.cash += net; s.income.yaris += net;
    h.runs += 1; h.last = s.day; h.earned += net; if (p === 1) h.wins += 1;
    if (!h.places) h.places = [h.wins - (p === 1 ? 1 : 0), 0, 0];
    if (p <= 3) h.places[p - 1] += 1;
    if (p === 1 && race.kind === "big" && (s.fame || 0) < 5) { s.fame = (s.fame || 0) + 1; fameUp = true; }
    pushLog(s, `${h.name}, ${race.name}: ${p}. ${net ? `(+${tl(net)} TL)` : ""}`.trim());
    results.push({ name: h.name, idx: f.idx, place: p, gross, jockey, bonus, net });
  }
  return { day: s.day, race: { ...race, prize }, field, results, fameUp };
}
