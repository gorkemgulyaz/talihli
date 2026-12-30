// Talihli · rozetler: hedefler; kazanılınca bildirim, Sahip olduklarım'da ve fişte görünür
import { getItem } from "./engine.js?v=202612301049";

const homesCount = (s) => Object.entries(s.homes || {}).reduce((a, [id, n]) => a + ((getItem(id) || {}).arsa ? 0 : n), 0);
const bizMax = (s) => Math.max(0, ...Object.values(s.biz || {}).map((l) => l.length));
const tatil = (s) => Object.keys(s.bought || {}).filter((id) => id.startsWith("tatil-") && s.bought[id] > 0).length;

export const BADGES = [
  { id: "patron", name: "Patron", icon: "food", desc: "İlk işletmeni aç.", test: (s) => Object.values(s.biz || {}).some((l) => l.length) },
  { id: "zincir", name: "Zincir", icon: "chart", desc: "Bir işletmeyi 5 şubeye çıkar.", test: (s) => bizMax(s) >= 5 },
  { id: "ev-sahibi", name: "Ev sahibi", icon: "home", desc: "İlk evini al.", test: (s) => homesCount(s) >= 1 },
  { id: "emlak-krali", name: "Emlak kralı", icon: "home", desc: "Aynı anda 5 evin olsun.", test: (s) => homesCount(s) >= 5 },
  { id: "yali", name: "Boğaz'da yalı", icon: "boat", desc: "Boğaz'da tarihi bir yalı al.", test: (s) => (s.homes || {})["ev-ist-yali"] > 0 },
  { id: "gokyuzu", name: "Gökyüzü", icon: "heli", desc: "Kendi helikopterini al.", test: (s) => (s.cars || []).some((c) => (getItem(c.id) || {}).look === "helikopter") },
  { id: "bora-bora", name: "Bora Bora", icon: "plane", desc: "Bora Bora'ya git.", test: (s) => (s.bought || {})["tatil-borabora"] > 0 },
  { id: "dunya-turu", name: "Dünya turu", icon: "plane", desc: "3 farklı lüks tatile çık.", test: (s) => tatil(s) >= 3 },
  { id: "birincilik", name: "Birincilik", icon: "horse", desc: "Atın bir koşuyu kazansın.", test: (s) => (s.horses || []).some((h) => (h.wins || 0) > 0) },
  { id: "hayirsever", name: "Hayırsever", icon: "heart", desc: "İyiliğe 10 milyon TL ver.", test: (s, sum) => (sum.give || 0) >= 10000000 },
  { id: "adini-yasat", name: "Adını yaşat", icon: "heart", desc: "Bir okul ya da hastane yaptır.", test: (s) => (s.builds || []).some((b) => b.kind !== "ev") },
  { id: "unlu", name: "Ünlü", icon: "spark", desc: "Bilinirliğin 5 yıldıza çıksın.", test: (s) => (s.fame || 0) >= 5 },
  { id: "kredi", name: "Kaldıraç", icon: "bank", desc: "İlk kredini çek.", test: (s) => (s.krediler || []).length > 0 },
  { id: "milyarder", name: "İki milyar", icon: "coin", desc: "Servetin 2 milyar TL'yi geçsin.", test: (s, sum) => sum.wealth >= 2000000000 },
  { id: "sifir", name: "Hepsi bitti", icon: "receipt", desc: "Kasada 100 bin TL'den az kalsın.", test: (s) => s.day > 0 && s.cash < 100000 },
];

// Yeni kazanılanları döndürür, s.badges'e gün olarak yazar
export function checkBadges(s, sum) {
  if (!s.badges) s.badges = {};
  const out = [];
  for (const b of BADGES) {
    if (s.badges[b.id] != null) continue;
    let ok = false;
    try { ok = b.test(s, sum); } catch (e) { ok = false; }
    if (ok) { s.badges[b.id] = s.day; out.push(b); }
  }
  return out;
}
export const badgeCount = (s) => Object.keys(s.badges || {}).length;
