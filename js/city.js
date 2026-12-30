// Talihli v2 · minyatür İstanbul haritasının yerleşimi
// Izgara: i batıdan doğuya, j kuzeyden güneye. Boğaz i = 20–25 şeridinde kuzeyden güneye akar.
// Ekranda Karadeniz sağ üstte, Marmara sol altta; Avrupa yakası Boğaz'ın sol üstünde, Anadolu sağ altında.

export const W = 46, H = 51;
export const TW = 64, TH = 32;
export const WATER = { i0: 20, i1: 25, seaJ: 39 };
export const PROM = { A: 19, B: 26 };
export const COL_ROADS = [3, 8, 13, 18, 27, 32, 37, 42];
export const ROW_ROADS = [7, 15, 23, 31];
export const BRIDGE_J = 23;
export const SEGS = [0, 8, 16, 24, 32];          // her semt şeridi 7 sıra
const COLS = { A1: 16, A2: 11, A3: 6, A4: 1, B1: 30, B2: 35, B3: 40 };

export const DISTRICTS = [
  { name: "Sarıyer", side: "A", seg: 0 }, { name: "İstinye", side: "A", seg: 1 }, { name: "Bebek", side: "A", seg: 2 },
  { name: "Nişantaşı", side: "A", seg: 3 }, { name: "Beşiktaş", side: "A", seg: 4 },
  { name: "Beykoz", side: "B", seg: 0 }, { name: "Kanlıca", side: "B", seg: 1 }, { name: "Çengelköy", side: "B", seg: 2 },
  { name: "Üsküdar", side: "B", seg: 3 }, { name: "Kadıköy", side: "B", seg: 4 },
];
// Büyükada: Marmara'da, haritanın güneyinde bir elips
export const ISLAND = { ci: 10, cj: 44.5, a: 6.5, b: 3.6 };
export const onIsland = (i, j) => ((i + 0.5 - ISLAND.ci) / ISLAND.a) ** 2 + ((j + 0.5 - ISLAND.cj) / ISLAND.b) ** 2 <= 1;
export function districtAt(i, j) {
  if (j >= WATER.seaJ) return { name: "Büyükada", yaka: "Adalar" };
  const side = i < WATER.i0 ? "A" : "B";
  let seg = 0;
  for (let k = 0; k < SEGS.length; k++) if (j >= SEGS[k] - 1) seg = k;
  const d = DISTRICTS.find((x) => x.side === side && x.seg === seg);
  return { name: d ? d.name : "", yaka: side === "A" ? "Avrupa yakası" : "Anadolu yakası" };
}

// Konut kalemleri ve haritadaki görünüşleri
export const HOME_SPRITE = {
  "ev-istanbul": "ev-apartman", "ev-ist-besiktas": "ev-kule", "ev-ist-kadikoy": "ev-apartman",
  "ev-ist-sariyer": "ev-mustakil", "ev-ist-beykoz": "ev-villa", "ev-ist-bebek": "ev-apartman", "ev-ist-yali": "ev-yali",
  "ev-ada-kosk": "ev-tas", "arsa-beykoz": null, "ev-dik-beykoz": "ev-villa",
};

// Şehir yapıları: tıklanınca çekmecede ne açılacağı (view) ve görseli (sprite)
// view: { tab } bir sekme açar; { ids } belirli kalemler; { cat } bir kategori; { group } bir alt grup; { save } birikim kalemleri
export const PLACES = {
  banka:     { name: "Banka", sprite: "banka", note: "Kasadaki parayı burada değerlendirirsin: mevduat, fon, döviz, altın, gümüş, kripto. Emlak, işletme ve at için alttaki Yatırım menüsü.", view: { tab: "save" } },
  kuyumcu:   { name: "Kuyumcu", sprite: "kuyumcu", note: "Gram altın, çeyrek altın ve gümüş al; kendi kuyumcu dükkânını da açabilirsin.", view: { save: ["gram", "ceyrek", "gumus"] } },
  simit:     { name: "Simitçi", sprite: "simit", note: "Sıcak simit.", view: { ids: ["simit"] } },
  kafe:      { name: "Kafe", sprite: "kafe", note: "Kahve iç ya da bir kahve zinciri bayiliği aç: ay başında gelir getirir.", view: { ids: ["latte", "isletme-kafe"] } },
  doner:     { name: "Dönerci", sprite: "doner", note: "Döner, İskender. Dükkân açarsan ay başında gelir getirir.", view: { ids: ["tavuk-doner", "et-doner", "iskender-hd", "iskender-baydoner", "iskender-bucuk", "isletme-doner"] } },
  steak:     { name: "Steakhouse", sprite: "steak", note: "Et restoranı.", view: { ids: ["nusret-burger", "nusret-kuzu-kafes"] } },
  meyhane:   { name: "Meyhane", sprite: "meyhane", note: "Rakı, meze, Boğaz.", view: { group: "Meyhane" } },
  fine:      { name: "Fine dining", sprite: "fine", note: "Michelin yıldızlı tadım menüleri.", view: { ids: ["revithia", "turk-tadim", "turk-masa"] } },
  gece:      { name: "Gece kulübü", sprite: "gece", note: "Boğaz'da bir gece.", view: { group: "Gece kulübü" } },
  bar:       { name: "Bar", sprite: "bar", note: "Fıçı bira iç ya da kendi barını aç: ay başında gelir getirir.", view: { group: "Bar" } },
  sinema:    { name: "Sinema", sprite: "sinema", note: "Film bileti al ya da bir mini sinema salonu aç: ay başında gelir getirir.", view: { group: "Sinema" } },
  ofis:      { name: "İş yerin", sprite: "ofis", fallback: "ev-kule", note: "Maaşlı çalıştığın yer. Hafta içi 09.00–18.00 arası buradasın.", view: { tab: "is" } },
  okul:      { name: "Okul", sprite: "okul", fallback: "ev-apartman", hidden: true, note: "Senin yaptırdığın okul.", view: { tab: "hayir" } },
  hastane:   { name: "Hastane", sprite: "hastane", fallback: "ev-kule", hidden: true, note: "Senin yaptırdığın hastane.", view: { tab: "hayir" } },
  plaj:      { name: "Plaj", sprite: "plaj", fallback: "park", note: "Büyükada'da bir plaj. Kıyılar satılamaz; işletmesini bir sezonluğuna kiralayabilirsin.", view: { ids: ["isletme-plaj"] } },
  spor:      { name: "Spor salonu", sprite: "spor", fallback: "ev-apartman", note: "Aylık üyelik al ya da kendi salonunu aç: ay başında gelir getirir.", view: { group: "Spor salonu" } },
  teknoloji: { name: "Teknoloji mağazası", sprite: "teknoloji", note: "Telefon, bilgisayar, oyun konsolu. Kendi teknoloji şirketini de kurabilirsin: ay başında gelir getirir.", view: { cat: "teknoloji" } },
  galeri:    { name: "Otomobil galerisi", sprite: "galeri", note: "Al, galeriye sat ya da ikinci ele ilan ver. Arabaların evinin garajına girer.", view: { cat: "otomobil", garage: true } },
  showroom:  { name: "Lüks otomobil showroom'u", sprite: "showroom", note: "Premium ve süper spor. Al, sat, ilana koy.", view: { cat: "luks-otomobil", garage: true } },
  butik:     { name: "Butik", sprite: "butik", note: "Çanta. Euro fiyatlı, kurla değişir.", view: { group: "Çanta" } },
  mucevher:  { name: "Mücevherci", sprite: "mucevher", note: "Takı.", view: { group: "Takı" } },
  saat:      { name: "Saat butiği", sprite: "saat", note: "Saat. Euro fiyatlı, kurla değişir.", view: { group: "Saat" } },
  otel:      { name: "Otel ve spa", sprite: "otel", note: "Boğaz'da spa günü, yılbaşı gecesi.", view: { ids: ["spa-bogaz", "otel-yilbasi"] } },
  seyahat:   { name: "Özel uçuş terminali", sprite: "terminal", note: "Business class, özel jet, helikopter, gulet, Kapadokya ve lüks tatiller: Bora Bora, Maldivler, Serengeti, Courchevel. Tatil fiyatları iki kişilik, uçuş dahil değil.", view: { ids: ["business-ny", "jet-mykonos", "jet-dubai", "heli-tur", "heli-r44", "gulet-kasim", "gulet-hafta", "balon", "balon-konfor", "tatil-dubai", "tatil-santorini", "tatil-maldivler", "tatil-courchevel", "tatil-safari", "tatil-borabora", "tatil-maldivler-oo"] } },
  akaryakit: { name: "Akaryakıt istasyonu", sprite: "akaryakit", note: "Benzinli ve dizel araçlar için.", view: { ids: ["depo"] } },
  sarj:      { name: "Şarj istasyonu", sprite: "sarj", note: "Yalnızca elektrikli aracın varsa şarj alabilirsin.", view: { ids: ["sarj-ac", "sarj-dc", "sarj-hpc"] } },
  vakif:     { name: "Vakıf ve aşevi", sprite: "vakif", note: "İyilik: kira desteği, burs, döner dağıtımı.", view: { tab: "give" } },
  iskele:    { name: "Vapur iskelesi", sprite: "iskele", note: "İstanbulkart ile vapur, metro, otobüs.", view: { ids: ["istanbulkart"] } },
};

// Parsel atamaları: her sütun × semt şeridinde iki parsel (alt 0 ve 1)
// home: konut kalemi; place: şehir yapısı; decor: komşu ev; park; landmark: tanıtım yapısı (tıklanmaz)
const ASSIGN = {
  0: { A1: [["home", "ev-ist-sariyer"], ["place", "meyhane"]], A2: [["home", "ev-ist-sariyer"], ["park"]], A3: [["decor", "ev-villa"], ["home", "ev-ist-sariyer"]], A4: [["decor", "ev-tas"], ["decor", "ev-mustakil"]],
       B1: [["home", "ev-ist-beykoz"], ["home", "arsa-beykoz"]], B2: [["park"], ["home", "ev-ist-beykoz"]], B3: [["home", "ev-ist-beykoz"], ["home", "arsa-beykoz"]] },
  1: { A1: [["home", "ev-istanbul"], ["decor", "ev-mustakil"]], A2: [["place", "sarj"], ["place", "okul", "ev-apartman"]], A3: [["home", "ev-istanbul"], ["decor", "ev-mustakil"]], A4: [["decor", "ev-apartman"], ["park"]],
       B1: [["decor", "ev-mustakil"], ["place", "akaryakit"]], B2: [["home", "arsa-beykoz"], ["home", "arsa-beykoz"]], B3: [["park"], ["decor", "ev-mustakil"]] },
  2: { A1: [["yali", "ev-ist-yali"], ["home", "ev-ist-bebek"]], A2: [["place", "steak"], ["home", "ev-ist-bebek"]], A3: [["place", "gece"], ["decor", "ev-tas"]], A4: [["park"], ["place", "ofis", "ev-kule"]],
       B1: [["home", "ev-istanbul"], ["decor", "ev-apartman"]], B2: [["place", "vakif"], ["decor", "ev-mustakil"]], B3: [["place", "hastane", "ev-apartman"], ["park"]] },
  3: { A1: [["place", "otel"], ["place", "kuyumcu"]], A2: [["place", "butik"], ["place", "showroom"]], A3: [["place", "fine"], ["place", "seyahat"]], A4: [["place", "mucevher"], ["place", "saat"]],
       B1: [["home", "ev-istanbul"], ["park"]], B2: [["place", "spor"], ["home", "ev-istanbul"]], B3: [["home", "ev-istanbul"], ["landmark", "cami"]] },
  4: { A1: [["place", "simit"], ["home", "ev-ist-besiktas"]], A2: [["place", "banka"], ["home", "ev-ist-besiktas"]], A3: [["place", "teknoloji"], ["home", "ev-ist-besiktas"]], A4: [["place", "galeri"], ["landmark", "galata"]],
       B1: [["place", "kafe"], ["place", "doner"]], B2: [["home", "ev-ist-kadikoy"], ["place", "bar"]], B3: [["home", "ev-ist-kadikoy"], ["place", "sinema"]] },
};
// Parseller: { kind, ref, i, j, garage:{i,j}, pad:{i,j} }
export const SLOTS = [];
export const HOME_PARCELS = {};   // kalem id → parsel listesi (sırayla doldurulur)
export const PLACE_AT = {};       // yer id → parsel
for (const [seg, cols] of Object.entries(ASSIGN)) {
  const j0 = SEGS[seg];
  for (const [col, subs] of Object.entries(cols)) {
    const pi = COLS[col];
    subs.forEach(([kind, ref, decor], sub) => {
      const j = j0 + sub * 3;
      let s;
      if (kind === "yali") {
        // Yalı suyun kıyısında; karşısındaki parsel garaj ve pist için ayrılır
        s = { kind: "home", ref, i: PROM.A, j, w: 2, garage: { i: pi + 1, j: j + 2 }, pad: { i: pi, j }, annex: true };
      } else {
        s = { kind, ref, i: pi, j, w: 2, garage: { i: pi + 1, j: j + 2 }, pad: pi >= 3 ? { i: pi - 2, j } : null };
      }
      if (decor) s.decor = decor;
      s.key = `${kind}:${ref || "park"}:${s.i}:${s.j}`;
      s.district = districtAt(s.i, s.j);
      SLOTS.push(s);
      if (s.kind === "home") (HOME_PARCELS[ref] = HOME_PARCELS[ref] || []).push(s);
      if (s.kind === "place") PLACE_AT[ref] = s;
    });
  }
}
// Vapur iskelesi: Beşiktaş kıyısında, suya doğru uzanır
{
  const s = { kind: "place", ref: "iskele", i: PROM.A + 0.2, j: 34.2, w: 1.6, garage: { i: 0, j: 0 }, pad: null, water: true };
  s.key = "place:iskele"; s.district = districtAt(17, 34);
  SLOTS.push(s); PLACE_AT.iskele = s;
}
// Büyükada: üç köşk ve bir plaj (adada araba yok, garaj yok)
for (const [kind, ref, i, j] of [["home", "ev-ada-kosk", 6, 42], ["home", "ev-ada-kosk", 9, 42], ["home", "ev-ada-kosk", 12, 42], ["place", "plaj", 9, 45]]) {
  const s = { kind, ref, i, j, w: 2, garage: { i: -50, j: -50 }, pad: null, island: true };
  s.key = `${kind}:${ref}:${i}:${j}`; s.district = districtAt(i, j);
  SLOTS.push(s);
  if (kind === "home") (HOME_PARCELS[ref] = HOME_PARCELS[ref] || []).push(s); else PLACE_AT[ref] = s;
}
export const ISLAND_PIER = { i: 11.6, j: 40.3, w: 1.6 };
// Parsellerin sırası: kuzeyden güneye
for (const list of Object.values(HOME_PARCELS)) list.sort((a, b) => a.j - b.j || a.i - b.i);
// Arsaya dikilen ev aynı parselleri paylaşır
HOME_PARCELS["ev-dik-beykoz"] = HOME_PARCELS["arsa-beykoz"];
for (const list of Object.values(HOME_PARCELS)) list.forEach((p, k) => { p.idx = k; });

// Zemin tipi
export function tileType(i, j) {
  if (i < 0 || j < 0 || i >= W || j >= H) return "void";
  if (j >= WATER.seaJ) {
    if (!onIsland(i, j)) return "water";
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !onIsland(i + a, j + b)) ? "prom" : "grass";
  }
  const inWater = i >= WATER.i0 && i <= WATER.i1;
  if (j === BRIDGE_J && (inWater || i === PROM.A || i === PROM.B)) return inWater ? "bridge" : "road";
  if (inWater) return "water";
  if (i === PROM.A || i === PROM.B) return "prom";
  const c = COL_ROADS.includes(i), r = ROW_ROADS.includes(j);
  if (c && r) return "cross";
  if (c) return "roadc";
  if (r) return "roadr";
  return "grass";
}
export const isRoad = (t) => t === "roadc" || t === "roadr" || t === "cross" || t === "road" || t === "bridge";

// Ağaçlar: bahçe şeritleri ve parsellerin arasındaki boş sıralar (deterministik)
function rnd(i, j, k = 0) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const TREES = [];
function treeKind(i, j) {
  const r = rnd(i, j, 9);
  const coast = Math.abs(i - 22.5) < 6 || j > 34;
  if (coast && r < 0.08) return "palmiye";
  return r < 0.42 ? "cinar" : r < 0.72 ? "selvi" : "fistik";
}
{
  const used = new Set();
  const mark = (i, j) => used.add(`${i},${j}`);
  for (const s of SLOTS) {
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) mark(s.i + a, s.j + b);
    mark(s.garage.i, s.garage.j);
    if (s.kind === "place") mark(s.i, s.j + 2);
    if (s.annex) for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) mark(s.garage.i - 1 + a, s.j + b);
  }
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    if (tileType(i, j) !== "grass" || used.has(`${i},${j}`)) continue;
    const r = rnd(i, j);
    if (r < 0.55) {
      const n = r < 0.18 ? 2 : 1;
      for (let k = 0; k < n; k++) TREES.push({ x: i + 0.25 + rnd(i, j, k + 1) * 0.5, y: j + 0.25 + rnd(i, j, k + 7) * 0.5, s: 0.8 + rnd(i, j, k + 3) * 0.5, kind: treeKind(i, j), hue: rnd(i, j, 11) });
    }
  }
}
// Rıhtım lambaları
export const LAMPS = [];
for (let j = 1; j < WATER.seaJ; j += 3) {
  if (j !== BRIDGE_J) { LAMPS.push({ x: PROM.A + 0.82, y: j + 0.5 }); LAMPS.push({ x: PROM.B + 0.18, y: j + 0.5 }); }
}

// Rıhtım bankları ve sokak süsleri
export const BENCHES = [];
for (let j = 2; j < WATER.seaJ; j += 3) {
  if (j === BRIDGE_J || (j >= 15 && j <= 18) || (j >= 33 && j <= 36)) continue;
  BENCHES.push({ x: PROM.A + 0.5, y: j + 0.5 });
  BENCHES.push({ x: PROM.B + 0.5, y: j + 0.5 });
}
export const FLOWERS = [];
for (const s of SLOTS) if (s.kind === "place" && !s.water) FLOWERS.push({ x: s.i + 0.5, y: s.j + 2.5 });
export const STOPS = [{ x: 18.82, y: 26.5 }, { x: 27.18, y: 30.5 }, { x: 13.82, y: 12.5 }, { x: 32.18, y: 20.5 }];
// Boğaz'daki yapılar
export const KIZ_KULESI = { i: 26.6, j: 39.5, w: 1.5 };
export const GULET_AT = { x: 21.3, y: 18.6 };
export const PIER_B = { i: 24.2, j: 34.2, w: 1.6 };
