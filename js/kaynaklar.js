// Kaynaklar sayfası: data.js'teki tek kaynaktan üretilir.
import { DATA_DATE, JACKPOT, MACRO, ITEMS, SIM, MAX_YEARS, SCENARIOS, TAX, JOB, PARTNER, GECIM, KREDI, VERGI, ADVISOR, CHILD, RACE, RESALE, RALLI, VENTURE_SOURCE, jackpotTax } from "./data.js?v=202612301049";
import { fmtTL2, fmtNum } from "./engine.js?v=202612301049";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pct = (v) => `%${fmtNum(v * 100, 2)}`;

const macroRows = [
  ["Büyük ikramiye (oyunun kasası)", `${fmtNum(JACKPOT.value)} TL`, JACKPOT.date, JACKPOT.source],
  ["İkramiye vergisi (ilk gün kesilir)", `${fmtNum(jackpotTax())} TL (%${TAX.rate * 100}, ${fmtNum(TAX.istisna)} TL istisna)`, TAX.date, TAX.source],
  ["Maaş (başlangıçta çalışıyorsun)", `${fmtNum(JOB.salary)} TL/ay net`, JOB.date, JOB.source],
  ["Eski sevgiline aylık aktarım", `${fmtNum(PARTNER.monthly)} TL/ay`, "oyun kuralı", PARTNER.source],
  ["Finans danışmanı ücreti", `yıllık %${ADVISOR.feeYear * 100}`, "oyun kuralı", ADVISOR.source],
  ["At yarışı, haftalık koşu (3 yaş)", `${fmtNum(RACE.ages[0].weekly.prize)} TL birincilik`, RACE.ages[0].weekly.date, RACE.ages[0].weekly.source],
  ["At yarışı, büyük koşu (3 yaş)", `${fmtNum(RACE.ages[0].big.prize)} TL birincilik`, RACE.ages[0].big.date, RACE.ages[0].big.source],
  ["At yarışı, haftalık koşu (4 yaş ve üstü)", `${fmtNum(RACE.ages[1].weekly.prize)} TL birincilik`, RACE.ages[1].weekly.date, RACE.ages[1].weekly.source],
  ["At yarışı, büyük koşu (4 yaş ve üstü)", `${fmtNum(RACE.ages[1].big.prize)} TL birincilik`, RACE.ages[1].big.date, RACE.ages[1].big.source],
  ["At yarışı derece ikramiyeleri", "birincinin %100 / %40 / %20 / %10 / %5'i", "2026", RACE.shareSource],
  ["Jokey payı", "%10 / %7 / %5 / %5 / %5", "2018 yönetmeliği", RACE.jockeySource],
  ["At sahibi primi", `birinciliğe %${RACE.owner * 100}`, "2025", RACE.ownerSource],
  ["Koşu kuralları", `${RACE.field} at, ${RACE.rest} gün dinlenme`, "oyun kuralı", `Tay 2027'de 3 yaşında kabul edilir. Rekor tay ortalama taydan hızlı kabul edilir. İkramiyeler oyunun enflasyonuyla artar. ${RACE.costNote}`],
  ["Getiri çarpanı (kripto ve işletmeler hariç)", `${SIM.boost} kat`, "oyun kuralı", SIM.boostSource],
  ["İşletmelerin geri dönüşü", `ortalama ${SIM.isletmeOrtAy} ay`, "oyun kuralı", SIM.isletmeSource],
  ["Ev satışında kâr", `%${Math.round(SIM.evKarOrani * 100)}, en az ${fmtNum(SIM.evMinKar)} TL`, "oyun kuralı", SIM.evMinKarSource],
  ["Yaşam gideri: temel geçim", `${fmtNum(GECIM.temel)} TL/ay`, GECIM.temelDate, GECIM.temelSource],
  ["Yaşam gideri: oturduğun evin aidatı", `${fmtNum(GECIM.aidatIl)} TL/ay (İstanbul ort.)`, GECIM.aidatDate, GECIM.aidatSource],
  ["Yaşam gideri: araç sigortası", `kasko yıllık %${fmtNum(GECIM.kasko * 100, 1)} + trafik ${fmtNum(GECIM.trafik)} TL`, GECIM.aracDate, GECIM.aracSource],
  ["Yaşam gideri: helikopter", `${fmtNum(GECIM.heliUsd)} $/yıl`, GECIM.heliDate, GECIM.heliSource],
  ["Yaşam gideri: yat bakımı", `fiyatın yıllık %${fmtNum(GECIM.yat * 100)}'i`, GECIM.yatDate, GECIM.yatSource],
  ["İhtiyaç kredisi faizi", `yıllık %${fmtNum(KREDI.ihtiyac.rate * 100, 2)}, ${KREDI.ihtiyac.months} ay`, KREDI.date, `${KREDI.rateSource} ${KREDI.ihtiyac.note}`],
  ["Ticari kredi faizi", `yıllık %${fmtNum(KREDI.ticari.rate * 100, 2)}, ${KREDI.ticari.months} ay`, KREDI.date, `${KREDI.rateSource} ${KREDI.ticari.note}`],
  ["Konut kredisi faizi", `yıllık %${fmtNum(KREDI.konut.rate * 100, 2)}, ${KREDI.konut.months} ay`, KREDI.date, `${KREDI.rateSource} ${KREDI.konut.note}`],
  ["Kira gelir vergisi", `istisna ${fmtNum(VERGI.kiraIstisna)} TL, götürü gider %${VERGI.goturu * 100}`, "2026", VERGI.kiraSource],
  ["Emlak vergisi", "konut binde 2, arsa binde 6", "2026", VERGI.emlakSource],
  ["Değerli konut vergisi", `${fmtNum(VERGI.dkvEsik)} TL üstü binde 3 / 6 / 10`, "2026", VERGI.dkvSource],
  ["Zorunlu deprem sigortası (DASK)", `teminat ${fmtNum(VERGI.daskTeminat)} TL × binde 2,82`, "Kasım 2026", VERGI.daskSource],
  ["Motorlu taşıtlar vergisi", "oyunda yok", "—", VERGI.mtvNot],
  ["Arkadaşlardan iş teklifi", "en erken 2 ay işsizlikten sonra, en fazla 6 ayda bir", "oyun kuralı", "İş teklifleri yalnızca işin yokken, işten ayrıldıktan en az 60 gün sonra ve son iş teklifinden en az 6 ay sonra gelir."],
  ["Eşyaların ikinci el satışı", "yeni fiyatın %50–90'ı", "oyun kuralı", RESALE.source],
  ["At değeri", "alışın %70'i + 1.lik %25, 2.lik %10, 3.lük %5 (en fazla 5 katı)", "oyun kuralı", RESALE.horseSource],
  ["Ralli takvimi", `yılda ${RALLI.takvim.length} ralli`, "2026 sezonu", RALLI.takvimSource],
  ["Ralli başına gider", `${fmtNum(RALLI.giderEur)} € (araç başına)`, "2026", RALLI.giderSource],
  ["Ralli sonuçları", `%${RALLI.dnf * 100} bitirememe, ilk üç ~%31`, "oyun kuralı", RALLI.sonucSource],
  ["Ralli takımı değeri", "alışın %85'i + 1.lik %40, 2.lik %20, 3.lük %10 (en fazla 5 katı)", "oyun kuralı", RALLI.degerSource],
  ["Arkadaş ortaklıkları", "düşük, orta, yüksek risk", "oyun kuralı", `${VENTURE_SOURCE} ${RESALE.ventureSource}`],
  ["Evlat edinilen çocuğun aylık gideri", `${fmtNum(CHILD.monthly)} TL/ay`, CHILD.date, CHILD.source],
  ["Yıllık enflasyon (TÜFE)", pct(MACRO.tufeYillik.v), MACRO.tufeYillik.date, MACRO.tufeYillik.source],
  ["TL mevduat faizi", pct(MACRO.mevduatFaizi.v), MACRO.mevduatFaizi.date, MACRO.mevduatFaizi.source],
  ["Mevduat stopajı", pct(MACRO.stopaj.v), MACRO.stopaj.date, MACRO.stopaj.source],
  ["Gram gümüş (alış / satış)", `${fmtTL2(MACRO.gumus.buy)} / ${fmtTL2(MACRO.gumus.sell)}`, MACRO.gumus.date, MACRO.gumus.source],
  ["Bitcoin", `${fmtNum(MACRO.btc.usd, 2)} $`, MACRO.btc.date, MACRO.btc.source],
  ["Ethereum", `${fmtNum(MACRO.eth.usd, 2)} $`, MACRO.eth.date, MACRO.eth.source],
  ["Para piyasası fonu, haftalık getiri", pct(MACRO.ppfHaftalik.v), MACRO.ppfHaftalik.date, MACRO.ppfHaftalik.source],
  ["Politika faizi beklentisi (12 ay sonra)", pct(MACRO.faizBeklenti12Ay.v), MACRO.faizBeklenti12Ay.date, MACRO.faizBeklenti12Ay.source],
  ["Dolar (al / boz)", `${fmtTL2(MACRO.usd.buy)} / ${fmtTL2(MACRO.usd.sell)}`, MACRO.usd.date, MACRO.usd.source],
  ["Euro (al / boz)", `${fmtTL2(MACRO.eur.buy)} / ${fmtTL2(MACRO.eur.sell)}`, MACRO.eur.date, MACRO.eur.source],
  ["Gram altın (al / boz)", `${fmtTL2(MACRO.gram.buy)} / ${fmtTL2(MACRO.gram.sell)}`, MACRO.gram.date, MACRO.gram.source],
  ["Çeyrek altın (al / boz)", `${fmtTL2(MACRO.ceyrek.buy)} / ${fmtTL2(MACRO.ceyrek.sell)}`, MACRO.ceyrek.date, MACRO.ceyrek.source],
  ["Konut fiyat endeksi, yıllık", pct(MACRO.kfeYillik.v), MACRO.kfeYillik.date, MACRO.kfeYillik.source],
  ["Yeni kiracı kira endeksi, yıllık", pct(MACRO.ykkeYillik.v), MACRO.ykkeYillik.date, MACRO.ykkeYillik.source],
  ["Net asgari ücret", fmtTL2(MACRO.asgariNet.v), MACRO.asgariNet.date, MACRO.asgariNet.source],
];

const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
  rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 1 ? ' class="num"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")
}</tbody></table>`;

const itemRows = ITEMS.map((i) => [
  i.name,
  i.type === "home" ? `${fmtTL2(i.price)} · kira ${fmtTL2(i.rent)}/ay` : i.eur ? `${i.eur.toLocaleString("tr-TR")} € (oyunda euro kuruyla)` : i.usd ? `${i.usd.toLocaleString("tr-TR")} $ (oyunda dolar kuruyla)` : fmtTL2(i.price),
  i.date,
  i.source + (i.type === "biz" ? ` — Oyunda ${fmtNum(i.game, 1)} ayda kendini öder (oyun kuralı).` : "") + (i.note ? ` — Not: ${i.note}` : ""),
]);

const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const scenarioRows = SCENARIOS.map((x) => [
  `${x.who}: ${x.text}`,
  x.item ? `${byId[x.item] ? byId[x.item].name : x.item} (kalem fiyatı)` : x.kind === "job" ? `ortalama net ücretin ${x.pay} katı` : x.kind === "fame" ? "ücretsiz" : x.kind === "partner" ? `${fmtTL2(PARTNER.monthly)}/ay` : fmtTL2(x.price),
  x.item ? (byId[x.item] || {}).date || "" : x.date || "",
  x.item ? "Yukarıdaki kalemin kaynağı" : x.source,
]);

document.getElementById("sources").innerHTML = `
  <p class="updated">Fiyatlar ${esc(DATA_DATE)} tarihinde toplandı.</p>
  <h2>Kasa ve piyasa</h2>
  ${table(["Kalem", "Değer", "Tarih", "Kaynak"], macroRows)}
  <h2>Kalemler</h2>
  ${table(["Kalem", "Başlangıç fiyatı", "Tarih", "Kaynak"], itemRows)}
  <h2>İstekler ve olaylar</h2>
  <p>Ayın 6'sında ve 20'sinde bir istek ya da teklif kartı çıkar; tanındıkça 13'ünde ve 27'sinde de. Arkadaşların ortaklık teklif eder; işin yoksa iş de teklif ederler. Kabul edebilir, geri çevirebilir ya da görmezden gelebilirsin; 3 oyun günü içinde seçmezsen görmezden gelmiş sayılırsın. Aynı istek en erken 12 ay sonra yine gelebilir.</p>
  ${table(["İstek", "Tutar", "Tarih", "Kaynak"], scenarioRows)}
  <h2>Oyun senaryosu nasıl işler?</h2>
  <p>Oyun 1 Ocak 2027'de başlar. Harcama kalemlerinin fiyatı her ay oyunun enflasyonuyla artar; ortalama aylık artış son yıllık TÜFE'den türetildi (yaklaşık ${pct(SIM.tufeAylik)}). Mevduat faizi yıl boyunca bugünkü düzeyden piyasa katılımcılarının 12 ay sonrası beklentisine doğru iner. Dolar, son altı aydaki ortalama artış yönünde ama her gün oynayarak ilerler; altının ons fiyatı yönsüz oynar. Ev değeri ve kiralar TCMB endekslerinin son yıllık artışı yönünde ilerler. Oyunda kripto dışındaki her kazanç aracının getirisi kaynaktaki verinin ${SIM.boost} katı alınır: mevduat ve fon faizi, hisse fonu ve dolar eğilimi (euro, altın ve gümüş dolarla birlikte), konut değer artışı, kira ve at yarışı ikramiyesi. Kripto kaynaktaki oynaklıkla kalır. İşletmeler ortalama ${SIM.isletmeOrtAy} ayda kendini öder; bir ev alış fiyatının %${Math.round(SIM.evKarOrani * 100)} fazlasına satılır, kâr en az ${fmtNum(SIM.evMinKar)} TL (oyun kuralı). Oynaklıklar oyun için seçilmiştir. Aynı hafta oynayan herkes aynı senaryoyu görür.</p>
  <p>Yıl bitince oyun ${MAX_YEARS} yıla kadar (2027–2031) sürdürülebilir. İkinci yıldan sonra aynı eğilimler devam eder, mevduat faizi beklenti düzeyinde kalır. Bu yıllar tamamen senaryodur; hiçbir veriye dayanmaz.</p>
  <p>Araçların ikinci el değeri, alış fiyatından başlayıp Cardata ikinci el fiyat endeksinin eğilimiyle ayda yaklaşık ${pct(-SIM.aracIkinciElAylik)} düşer (Aralık 2025: 103,4 → Temmuz 2026: 100,4; tr.motor1.com). Galeriye satış bu değerin %${Math.round(SIM.aracSatisOrani * 100)}'i ve anındadır; ikinci ele ilan verilirse değerin tamamı ${SIM.aracIlanGun} gün sonra gelir. Kesinti oranı ve ilan süresi oyun kuralıdır.</p>
  <p>Bunlar tahmin değildir; gerçek bir karar için kullanılmamalıdır.</p>`;
