// Talihli · veri (v0.4)
// Kural: her fiyatın kaynağı ve tarihi var. Kaynağı olmayan kalem oyuna girmez.
// Fiyatlar 6 Aralık 2026'da toplandı. Ayrıntılı tablo: claude/talihli-fiyat-tablosu.md

export const DATA_DATE = "6 Aralık 2026";
export const GAME_START = { y: 2027, m: 0, d: 1 }; // 1 Ocak 2027
export const GAME_DAYS = 365; // ilk yıl
export const MAX_YEARS = 5;   // yıl bitince devam edilebilir; senaryo 5 yıl (2027–2031) üretilir (oyun kuralı)

export const JACKPOT = {
  value: 1_000_000_000,
  note: "2027 Yılbaşı Özel Çekilişi büyük ikramiyesi (çekiliş 31 Aralık 2026)",
  source: "Haberler: politikam.com, 24saatgazetesi.com, hisse.net",
  date: "Kasım 2026",
};

// ---------- Makro başlangıç değerleri ----------
export const MACRO = {
  tufeYillik: { v: 0.3008, date: "Kasım 2026", source: "TÜİK (capital.com.tr, alomaliye.com)" },
  politikaFaizi: { v: 0.36, date: "Aralık 2026 başı", source: "TCMB (milligazete.com.tr)" },
  mevduatFaizi: { v: 0.364, date: "Ekim 2026", source: "TCMB, 1–3 ay vadeli TL mevduat ortalama basit faiz (bloomberght.com)" },
  stopaj: { v: 0.175, date: "31 Aralık 2026'ya kadar", source: "6 aya kadar vadeli TL mevduat stopajı (ntv.com.tr, tgrthaber.com)" },
  faizBeklenti12Ay: { v: 0.289, date: "Kasım 2026 anketi", source: "TCMB Piyasa Katılımcıları Anketi, 12 ay sonrası politika faizi beklentisi (fintables.com)" },
  usd: { buy: 50.89, sell: 50.88, date: "3 Aralık 2026", source: "aspor.com.tr" },
  eur: { buy: 55.26, sell: 55.22, date: "3 Aralık 2026", source: "aspor.com.tr" },
  usdGecmis: { v: 46.661, date: "30 Haziran 2026", source: "bigpara.hurriyet.com.tr" },
  ons: { v: 3648.9, date: "3 Aralık 2026", source: "ekonomist.com.tr" },
  gram: { buy: 5983.49, sell: 5982.5, date: "3 Aralık 2026", source: "ekonomist.com.tr" },
  ceyrek: { buy: 10020, sell: 9900, date: "3 Aralık 2026", source: "ekonomist.com.tr" },
  btc: { usd: 52876.85, date: "3 Aralık 2026", source: "fortune.com (06:45 fiyatı)" },
  eth: { usd: 1526.07, date: "3 Aralık 2026", source: "fortune.com (06:45 fiyatı)" },
  gumus: { buy: 70.63, sell: 70.55, date: "2 Aralık 2026", source: "Gram gümüş alış/satış (altin.doviz.com)" },
  ppfHaftalik: { v: 0.0056, date: "16–20 Kasım 2026", source: "TEFAS, para piyasası şemsiye fonu haftalık getirisi (borsagundem.com)" },
  kfeYillik: { v: 0.23, date: "Ağustos 2026", source: "TCMB Konut Fiyat Endeksi (alomaliye.com)" },
  ykkeYillik: { v: 0.264, date: "Ağustos 2026", source: "TCMB Yeni Kiracı Kira Endeksi (alomaliye.com)" },
  asgariNet: { v: 28075.5, date: "2026", source: "Çalışma ve Sosyal Güvenlik Bakanlığı (csgb.gov.tr)" },
};

// "buy" = oyuncunun ödediği (satıcının satış fiyatı), "sell" = oyuncunun aldığı.

// ---------- Oyun senaryosu parametreleri ----------
// Bunlar tahmin değil, oyun parametresidir. Ortalama yönler yukarıdaki kaynaklı
// verilerden türetildi; oynaklıklar oyun için seçildi.
export const SIM = {
  tufeAylik: Math.pow(1 + MACRO.tufeYillik.v, 1 / 12) - 1, // ≈ %2,2
  tufeAylikSapma: 0.006,
  usdAylik: Math.pow(MACRO.usd.buy / MACRO.usdGecmis.v, 1 / 5.1) - 1, // ≈ %1,7 (Haz→Ara 2026)
  usdGunlukOynaklik: 0.0035,
  eurUsdGunlukOynaklik: 0.004,
  onsGunlukOynaklik: 0.011,
  mevduatBaslangic: MACRO.mevduatFaizi.v,
  mevduatHedef: MACRO.faizBeklenti12Ay.v,
  mevduatAylikSapma: 0.006,
  kfeAylik: Math.pow(1 + MACRO.kfeYillik.v, 1 / 12) - 1, // ≈ %1,74
  ykkeAylik: Math.pow(1 + MACRO.ykkeYillik.v, 1 / 12) - 1, // ≈ %1,97
  konutAylikSapma: 0.004,
  // Yeni birikim araçları (oyun parametresi; tahmin değildir)
  gumusGunlukOynaklik: 0.02,
  btcGunlukOynaklik: 0.035,
  ethGunlukOynaklik: 0.045,
  kriptoMakas: 0.005,        // alış ve satış arasında ±%0,5 (oyun kuralı)
  hisseFonGunlukOynaklik: 0.014,
  // Para piyasası fonu: başlangıç yıllık getirisi TEFAS haftalık %0,56'dan (≈ %33,8); sonra mevduat faiziyle aynı oranda değişir.
  ppfYillikBaslangic: Math.pow(1 + 0.0056, 52) - 1,
  konutSatisGun: 30, // ev satışı: alıcı bulma süresi (oyun kuralı)
  // Galeriye satış: piyasa değerinin %85'i, anında. %15 kesinti oyun kuralıdır.
  // Sonrasında değer nominal olarak sabit kalır: Cardata ikinci el endeksi 2026 ilk yarısında nominal ~-%1,3
  // (Aralık 2025: 103,4 → Haziran 2026: 102,1; tr.motor1.com), yani ikinci el fiyatları TL olarak yatay, enflasyona karşı eriyor.
  aracSatisOrani: 0.85,
  // İkinci el piyasa değeri ayda ~%0,42 nominal düşer: Cardata ikinci el endeksi Aralık 2025: 103,4 → Temmuz 2026: 100,4
  // (7 ayda -%2,9; tr.motor1.com). Galeriye satış bu değerin %85'i ve anında; ikinci ele ilan tam değer ama alıcı bulmak sürer.
  aracIkinciElAylik: Math.pow(100.4 / 103.4, 1 / 7) - 1,
  aracIlanGun: 14, // ikinci ele ilan: alıcı bulma süresi (oyun kuralı)
  aracMaks: 60,           // en fazla araç (haritada ve garajda yer; oyun kuralı)
  isletmeMaks: 5,          // aynı işletmeden en fazla 5 şube (oyun kuralı)
  // Getiri çarpanı (oyun kuralı, Görkem 15 Ara 2026): kripto dışındaki her kazanç aracının getirisi gerçek verinin 2 katı.
  // Mevduat ve fon faizi, hisse fonu ve dolar eğilimi (altın, gümüş, euro dolarla birlikte), konut değer artışı, kira, yarış ikramiyesi. İşletmeler ayrı: ortalama 5 ayda kendini öder (isletmeOrtAy).
  boost: 2,
  boostSource: "Oyun kuralı: kripto dışındaki her kazanç aracının getirisi kaynaktaki verinin 2 katı alınır (mevduat ve fon faizi, hisse fonu ve dolar eğilimi, buna bağlı euro, altın ve gümüş, konut değer artışı, kira, at yarışı ikramiyesi). Kripto kaynaktaki oynaklıkla kalır. İşletmelerde bu çarpan yerine ayrı kural geçerli (isletmeSource).",
  isletmeOrtAy: 5,         // işletmeler ortalama 5 ayda kendini öder (oyun kuralı, Görkem 15 Ara)
  isletmeSource: "Oyun kuralı: işletmeler ortalama 5 ayda kendini öder. Her işletmenin oyundaki geri dönüşü 3–6,5 ay arasında, gerçekte hızlı dönenden yavaşa sıra korunarak dağıtıldı (plaj 3, döner 4, bar 4,5, kuyumcu 5, spor 5, kahve 5,5, sinema 5,5, otel 6, akaryakıt 6,5 ay; ortalama 5). Kuyumcuda geri dönüş altın stoğu dışındaki sabit gidere göre hesaplanır; stok altın olarak elinde kalır. Teknoloji şirketi 3 ayda öder. Aylık gelir alıştan sonra enflasyonla büyür.",
  evKarOrani: 0.5,         // ev satışında %50 kâr (oyun kuralı, Görkem 15 Ara)
  evMinKar: 8000000,       // ev satışında kâr en az 8 milyon TL (oyun kuralı, Görkem 15 Ara)
  evMinKarSource: "Oyun kuralı: bir evi satarsan alış fiyatının %50 fazlasına satılır; kâr en az 8.000.000 TL'dir. Piyasa değeri daha yüksekse piyasa değerinden satılır. Arsa piyasa değeriyle satılır.",
  isletmeDevirOrani: 0.8,  // işletmeyi devredince alışın %80'i gelir (oyun kuralı)
};

// ---------- Kalemler ----------
// type: "spend" (harcama), "give" (iyilik), "home" (konut), "save" (birikim)
// price: başlangıç fiyatı (TL). Harcama ve iyilik kalemleri oyunda aylık enflasyonla artar.

// Harca sekmesinin vitrini: önce kategori, sonra alt grup ve marka.
export const SPEND_CATS = [
  { id: "yeme", label: "Yeme-içme", icon: "food", note: "Simitten yıldızlı restorana." },
  { id: "ulasim", label: "Ulaşım", icon: "card", note: "Toplu taşıma, yakıt ve elektrikli araç şarjı." },
  { id: "teknoloji", label: "Teknoloji", icon: "phone", note: "Telefon, bilgisayar, oyun konsolu." },
  { id: "otomobil", label: "Otomobil", icon: "car", note: "Gündelik markalar. Evinin önüne park eder." },
  { id: "luks-otomobil", label: "Lüks otomobil", icon: "car", note: "Premium ve süper spor. Evinin önüne park eder." },
  { id: "luks-ulasim", label: "Lüks ulaşım", icon: "plane", note: "Business class, özel jet, helikopter, mavi yolculuk. Helikopteri alırsan evinin üstünde durur, satabilirsin." },
  { id: "luks", label: "Lüks tüketim", icon: "bag", note: "Çanta, takı, saat. Euro fiyatlılar kurla değişir; Sahip olduklarım'dan ikinci ele satabilirsin. Safkan tay Yatırım › At'ta." },
  { id: "eglence", label: "Eğlence", icon: "play", note: "Sinema, bar, meyhane, gece kulübü, spor salonu. Kendi barını, sinemanı ya da salonunu Yatırım › İşletme'den açarsın." },
  { id: "deneyim", label: "Deneyim", icon: "spark", note: "Spa, otel, balon, lüks tatiller (Bora Bora, Maldivler, safari…); bir de Boğaz köprüleri hayali. Butik otel ve plaj işletmesi Yatırım › İşletme'de." },
];

export const CATEGORIES = [
  { id: "spend", label: "Harca" },
  { id: "invest", label: "Yatırım" },
  { id: "own", label: "Sahip olduklarım", short: "Varlıklar" },
  { id: "give", label: "İyilik" },
  { id: "fis", label: "Fiş" },
];
// Yatırım sekmesinin bölümleri
export const INVEST_SEGS = [
  { id: "piyasa", label: "Piyasa", note: "Mevduat, fon, döviz, altın, gümüş ve kripto. Al ve sat fiyatları ayrıdır." },
  { id: "emlak", label: "Emlak", note: "Ev al, otur ya da kiraya ver; arsa alıp üstüne ev dik. Kira her ayın 1'inde gelir." },
  { id: "isletme", label: "İşletme", note: "İşletme aç ya da satın al; her ayın 1'inde gelir getirir. Aynı işletmeden en fazla 5 şube." },
  { id: "at", label: "Yarış", note: "At: tay al, pazar günleri Veliefendi'de koşsun; dereceye girerse ikramiye kazanır. Ralli: takımını kur, Türkiye Ralli Şampiyonası'nda yarış; kazandıkça markan değerlenir." },
  { id: "kredi", label: "Kredi", note: "İhtiyaç ve ticari kredi buradan; konut kredisi Emlak'ta ev alırken. Taksitler her ayın 1'inde kasadan düşer." },
];

export const ITEMS = [
  // Günlük
  { id: "simit", type: "spend", cat: "yeme", group: "Günlük", name: "Simit", price: 30, date: "26 Eyl 2026'dan beri", source: "İstanbul fiyatı (evrensel.net, milligazete.com.tr)", icon: "simit" },
  { id: "istanbulkart", type: "spend", cat: "ulasim", group: "Toplu taşıma", name: "İstanbulkart'ta bir biniş", price: 46.2, date: "20 Tem 2026'dan beri", source: "Elektronik tam bilet (haberturk.com)", icon: "card" },
  { id: "sarj-dc", type: "spend", cat: "ulasim", group: "Şarj", brand: "ZES", name: "Elektrikli araca tam şarj, DC hızlı (62,5 kWh)", price: 811.88, date: "7 Oca 2026 tarifesi", source: "ZES DC 12,99 TL/kWh (donanimhaber.com) × 62,5 kWh (Tesla Model Y baz batarya, webtekno.com). Aralık 2026 tarifesi doğrulanamadı.", icon: "bolt", needs: "elektrik" },
  { id: "sarj-hpc", type: "spend", cat: "ulasim", group: "Şarj", brand: "ZES", name: "Elektrikli araca tam şarj, ultra hızlı HPC (62,5 kWh)", price: 1030.63, date: "7 Oca 2026 tarifesi", source: "ZES HPC 16,49 TL/kWh (donanimhaber.com) × 62,5 kWh. Aralık 2026 tarifesi doğrulanamadı.", icon: "bolt", needs: "elektrik" },
  { id: "sarj-ac", type: "spend", cat: "ulasim", group: "Şarj", brand: "ZES", name: "Elektrikli araca tam şarj, AC (62,5 kWh)", price: 624.38, date: "7 Oca 2026 tarifesi", source: "ZES AC 9,99 TL/kWh (donanimhaber.com) × 62,5 kWh. Aralık 2026 tarifesi doğrulanamadı.", icon: "bolt", needs: "elektrik" },
  { id: "depo", type: "spend", cat: "ulasim", group: "Yakıt", name: "Bir depo benzin (50 lt)", price: 3630, date: "1 Ara 2026", source: "İstanbul Avrupa, 72,60 TL/lt × 50 (Petrol Ofisi; foreks.com)", icon: "fuel" },
  // Telefon
  { id: "iphone-17e", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone 17e 256 GB", price: 72999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-17", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone 17 256 GB", price: 99999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-air", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone Air 256 GB", price: 122999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-18-pro", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone 18 Pro 256 GB", price: 137999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-18-pro-max", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone 18 Pro Max 256 GB", price: 149999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-18-pro-max-2tb", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone 18 Pro Max 2 TB", price: 255999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "iphone-duo", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Apple", name: "iPhone Duo 256 GB", price: 229999, date: "Eylül 2026", source: "Apple Türkiye (habergazetesi.com.tr)", icon: "phone" },
  { id: "galaxy-s26", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Samsung", name: "Galaxy S26 256 GB", price: 86999, date: "Kasım 2026", source: "Samsung Türkiye sitesi, 13 Kasım 2026 (politikam.com)", icon: "phone" },
  { id: "galaxy-s26-plus", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Samsung", name: "Galaxy S26+ 256 GB", price: 103999, date: "Kasım 2026", source: "Samsung Türkiye sitesi, 13 Kasım 2026 (politikam.com)", icon: "phone" },
  { id: "galaxy-s26-ultra", type: "spend", cat: "teknoloji", group: "Telefon", brand: "Samsung", name: "Galaxy S26 Ultra 256 GB", price: 132999, date: "Kasım 2026", source: "Samsung Türkiye sitesi, 13 Kasım 2026 (politikam.com)", icon: "phone" },
  // Bilgisayar
  { id: "macbook-neo", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "MacBook Neo", price: 49999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "mac-mini", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "Mac mini (M6)", price: 62499, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "macbook-air", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "MacBook Air 13 inç", price: 89999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "macbook-air-15", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "MacBook Air 15 inç", price: 99999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "imac", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "iMac (M6)", price: 104999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "macbook-pro-14", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "MacBook Pro 14 inç (M6)", price: 137999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  { id: "macbook-pro-16", type: "spend", cat: "teknoloji", group: "Bilgisayar", brand: "Apple", name: "MacBook Pro 16 inç", price: 209999, date: "Ekim 2026", source: "Apple Türkiye, 27 Ekim 2026 zammı sonrası (log.com.tr, tamindir.com)", icon: "laptop" },
  // Oyun
  { id: "ps5", type: "spend", cat: "teknoloji", group: "Oyun", brand: "Sony", name: "PlayStation 5 Dijital", price: 49000, date: "2 Ara 2026", source: "BİM kataloğu (milligazete.com.tr)", icon: "gamepad" },
  { id: "ps5-pro", type: "spend", cat: "teknoloji", group: "Oyun", brand: "Sony", name: "PlayStation 5 Pro", price: 119999, date: "Kasım 2026", source: "Mağaza fiyatı; Sony Türkiye TL fiyatı yayımlamıyor (karekod.org)", icon: "gamepad" },
  // Otomobil (vehicle: oturduğun evin önüne park eder)
  { id: "dacia-essential", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Dacia", name: "Dacia Essential TCe 100", price: 1328000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "sedan" },
  { id: "renault-clio", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Renault", name: "Renault Clio Evolution Plus TCe EDC 115", price: 1830000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "mini-5k-ps", type: "spend", cat: "otomobil", group: "Otomobil", brand: "MINI", name: "MINI Cooper 5 Kapı Paul Smith Edition", price: 3568800, date: "Kasım 2026", source: "MINI Türkiye listesi (webtekno.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "togg-t10f", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Togg", name: "Togg T10F V1 Standart Menzil", price: 1884980, date: "Aralık 2026", source: "Togg listesi (cnbce.com, webtekno.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "togg-t10x", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Togg", name: "Togg T10X V1 Standart Menzil", price: 1909048, date: "Aralık 2026", source: "Togg listesi (cnbce.com, webtekno.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "togg-t10x-v2", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Togg", name: "Togg T10X V2 RWD Uzun Menzil", price: 2411000, date: "Aralık 2026", source: "Togg listesi (cnbce.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "togg-t10x-4more", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Togg", name: "Togg T10X V2 4More Obsidiyen", price: 3218137, date: "Aralık 2026", source: "Togg listesi (cnbce.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "toyota-corolla", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Toyota", name: "Toyota Corolla 1.5 Vision Plus Multidrive S", price: 1973000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "sedan" },
  { id: "seat-ibiza", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Seat", name: "Seat Ibiza 1.0 TSI 116 PS DSG Style Plus", price: 1985100, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "nissan-juke", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Nissan", name: "Nissan Juke 1.0 DIG-T DCT Tekna Plus", price: 1999000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "suzuki-swift", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Suzuki", name: "Suzuki Swift 1.2 MHEV CVT Life", price: 2079000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "peugeot-e208", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Peugeot", name: "Peugeot E-208 GT 100 kW", price: 2080000, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "ford-puma", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Ford", name: "Ford Puma Titanium 1.0 EcoBoost 125 PS", price: 2171100, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "alfa-junior", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Alfa Romeo", name: "Alfa Romeo Junior Elettrica", price: 2474300, date: "Aralık 2026", source: "Aralık 2026 listesi (gazetebirlik.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "tesla-y", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Tesla", name: "Tesla Model Y Arkadan Çekiş", price: 2474985, date: "Aralık 2026", source: "Tesla Türkiye (cnbce.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "tesla-y-perf", type: "spend", cat: "otomobil", group: "Otomobil", brand: "Tesla", name: "Tesla Model Y Performance", price: 4966500, date: "Kasım 2026, Aralık'ta değişmedi", source: "Tesla Türkiye (cnbce.com)", icon: "car", vehicle: true, look: "elektrik" },
  { id: "mercedes-g450d", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Mercedes-Benz", name: "Mercedes-Benz G 450 d Heritage (G Serisi, 2026)", price: 23351000, date: "Aralık 2026", source: "Mercedes-Benz Türkiye Aralık 2026 listesi (webtekno.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "mercedes-amg-g63", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Mercedes-AMG", name: "Mercedes-AMG G 63 Performance (G Serisi, 2026)", price: 32292000, date: "Aralık 2026", source: "Mercedes-Benz Türkiye Aralık 2026 listesi (webtekno.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "alfa-giulia", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Alfa Romeo", name: "Alfa Romeo Giulia 2.2 Diesel 160 Sprint", eur: 57750, date: "2026", source: "Türkiye listesinde yok (Kasım 2026, webtekno.com). İtalya liste fiyatı 57.750 € (alvolante.it); Türkiye vergileri dahil değil, euro kuruyla çevrilir.", icon: "car", vehicle: true, look: "sedan" },
  { id: "alfa-giulia-qv", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Alfa Romeo", name: "Alfa Romeo Giulia Quadrifoglio 2.9 V6 520 BG", eur: 102800, date: "2026", source: "Türkiye listesinde yok. İtalya liste fiyatı 102.800 € (it.motor1.com); Türkiye vergileri dahil değil, euro kuruyla çevrilir.", icon: "car", vehicle: true, look: "sedan" },
  { id: "alfa-tonale", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Alfa Romeo", name: "Alfa Romeo Tonale Speciale Hibrit 175 BG", price: 4247400, date: "Kasım 2026", source: "Alfa Romeo Türkiye listesi (araclo.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "mercedes-a200", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Mercedes-Benz", name: "Mercedes A 200", price: 3420000, date: "Ekim 2026", source: "Mercedes-Benz Türkiye listesi, 3,42 milyon TL (teknoblog.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "bmw-1", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "BMW", name: "BMW 1 Serisi Sport Line", price: 4079500, date: "Aralık 2026", source: "BMW Türkiye listesi (cnbce.com)", icon: "car", vehicle: true, look: "hatchback" },
  { id: "bmw-3", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "BMW", name: "BMW 3 Serisi Sedan Sport Line", price: 5886300, date: "Aralık 2026", source: "BMW Türkiye listesi (cnbce.com)", icon: "car", vehicle: true, look: "sedan" },
  { id: "mercedes-s450", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Mercedes-Benz", name: "Mercedes S 450 d 4MATIC L", price: 21035000, date: "Temmuz 2026", source: "Mercedes-Benz Türkiye listesi (arabam.com)", icon: "car", vehicle: true, look: "limuzin" },
  { id: "bmw-m5", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "BMW", name: "BMW M5 Sedan", price: 25421400, date: "Aralık 2026", source: "BMW Türkiye listesi (webtekno.com)", icon: "car", vehicle: true, look: "sedan" },
  { id: "bmw-x5m", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "BMW", name: "BMW X5 M", price: 26395700, date: "Aralık 2026", source: "BMW Türkiye listesi (webtekno.com)", icon: "car", vehicle: true, look: "suv" },
  { id: "maybach-s580", type: "spend", cat: "luks-otomobil", group: "Premium", brand: "Mercedes-Benz", name: "Mercedes-Maybach S 580", price: 38485000, date: "Kasım 2026", source: "Mercedes-Benz Türkiye listesi (webtekno.com)", icon: "car", vehicle: true, look: "limuzin" },

  // Yeme-içme
  { id: "latte", type: "spend", cat: "yeme", group: "Günlük", brand: "Starbucks", name: "Caffè Latte", price: 235, date: "6 Eyl 2026", source: "Starbucks Türkiye menüsü (karekod.org)", icon: "food" },
  { id: "tavuk-doner", type: "spend", cat: "yeme", group: "Günlük", name: "Tavuk döner", price: 200, date: "Kasım 2026", source: "Menü fiyatı endeksi, ortanca; örneklem 20 işletme (karekod.org)", icon: "food" },
  { id: "et-doner", type: "spend", cat: "yeme", group: "Günlük", name: "Et döner", price: 305, date: "Kasım 2026", source: "Menü fiyatı endeksi, ortanca; örneklem 10 işletme (karekod.org)", icon: "food" },
  { id: "iskender-hd", type: "spend", cat: "yeme", group: "Kebap", brand: "HD İskender", name: "1 porsiyon İskender", price: 565, date: "6 Eyl 2026", source: "HD İskender menüsü (karekod.org)", icon: "food" },
  { id: "iskender-baydoner", type: "spend", cat: "yeme", group: "Kebap", brand: "Baydöner", name: "Tek İskender", price: 580, date: "2 Eyl 2026", source: "Baydöner menüsü (karekod.org)", icon: "food" },
  { id: "iskender-bucuk", type: "spend", cat: "yeme", group: "Kebap", brand: "Baydöner", name: "1,5 İskender", price: 750, date: "2 Eyl 2026", source: "Baydöner menüsü (karekod.org)", icon: "food" },
  { id: "nusret-burger", type: "spend", cat: "yeme", group: "Restoran", brand: "Nusr-Et", name: "Nusr-Et Burger", price: 1100, date: "6 Ara 2026'da bakıldı", source: "Yemeksepeti menüsü (yemeksepeti.com)", icon: "food" },
  { id: "nusret-kuzu-kafes", type: "spend", cat: "yeme", group: "Restoran", brand: "Nusr-Et", name: "Kuzu kafes", price: 5750, date: "6 Ara 2026'da bakıldı", source: "Yemeksepeti menüsü (yemeksepeti.com)", icon: "food" },
  { id: "revithia", type: "spend", cat: "yeme", group: "Lüks restoran", brand: "Revithia", name: "Revithia tadım menüsü (Kapadokya, 1 Michelin yıldızı)", price: 4350, date: "Aralık 2025", source: "Restoran menü fiyatı (gzt.com, politikam.com)", icon: "food" },
  { id: "turk-tadim", type: "spend", cat: "yeme", group: "Lüks restoran", brand: "TURK Fatih Tutak", name: "TURK Fatih Tutak, 14 aşamalı tadım menüsü (2 Michelin yıldızı)", price: 16500, date: "2026", source: "Restoranın rezervasyon ekranı, kişi başı (haberhurriyeti.com, restaurantsforkings.com)", icon: "food" },
  { id: "turk-masa", type: "spend", cat: "yeme", group: "Lüks restoran", brand: "TURK Fatih Tutak", name: "TURK'te 10 kişilik akşam yemeği", price: 165000, date: "2026", source: "Kişi başı tadım menüsü 16.500 TL × 10; içecek ve eşleşme hariç", icon: "food" },
  // Lüks otomobil (süper spor)
  { id: "lambo-revuelto", type: "spend", cat: "luks-otomobil", group: "Süper spor", brand: "Lamborghini", name: "Lamborghini Revuelto", price: 112000000, date: "Ağustos 2026", source: "Türkiye satış fiyatı, ilan (webtekno.com)", icon: "car", vehicle: true, look: "coupe" },
  { id: "ferrari-849", type: "spend", cat: "luks-otomobil", group: "Süper spor", brand: "Ferrari", name: "Ferrari 849 Testarossa", price: 122000000, date: "Ağustos 2026", source: "Türkiye satış fiyatı, ilan (webtekno.com)", icon: "car", vehicle: true, look: "coupe" },
  // Lüks tüketim (euro fiyatlı: oyunda euro kuruyla değişir)
  { id: "rolex-datejust", type: "spend", cat: "luks", group: "Saat", brand: "Rolex", name: "Rolex Datejust 41", eur: 8800, date: "Ocak 2026", source: "Avrupa liste fiyatı 8.800 € (italianwatchspotter.com); Türkiye TL fiyatı yayımlanmıyor, euro kuruyla çevrilir", icon: "watch" },
  { id: "rolex-submariner", type: "spend", cat: "luks", group: "Saat", brand: "Rolex", name: "Rolex Submariner", eur: 9950, date: "Ocak 2026", source: "Avrupa liste fiyatı 9.950 € (italianwatchspotter.com); Türkiye TL fiyatı yayımlanmıyor, euro kuruyla çevrilir", icon: "watch" },
  { id: "rolex-submariner-date", type: "spend", cat: "luks", group: "Saat", brand: "Rolex", name: "Rolex Submariner Date (çelik)", eur: 11200, date: "Ocak 2026", source: "Avrupa liste fiyatı 11.200 € (italianwatchspotter.com); euro kuruyla çevrilir", icon: "watch" },
  { id: "chanel-medium", type: "spend", cat: "luks", group: "Çanta", brand: "Chanel", name: "Chanel Medium Flap Bag", eur: 4900, date: "2026", source: "Paris fiyatı 4.900 € (bragmybag.com); Türkiye TL fiyatı yayımlanmıyor, euro kuruyla çevrilir", icon: "bag" },
  { id: "chanel-classic", type: "spend", cat: "luks", group: "Çanta", brand: "Chanel", name: "Chanel Classic Flap (Medium)", eur: 10500, date: "2026", source: "Avrupa butik fiyatı 10.500 € (saclab.com); euro kuruyla çevrilir", icon: "bag" },
  { id: "at-tay-ort", type: "spend", cat: "luks", group: "At", name: "Safkan Arap elit koşu tayı (2026 satış ortalaması)", price: 3969231, look: "at", date: "2026", source: "TİGEM'in 2026'daki ilk elit tay satışında 13 tay toplam 51.600.000 TL'ye satıldı; tay başına ortalama 51.600.000 ÷ 13 (oyun hesabı) (dha.com.tr). Alınca Veliefendi koşularına girer (Yatırım › At).", icon: "horse" },
  { id: "at-tay-rekor", type: "spend", cat: "luks", group: "At", name: "Aynı satışın en pahalı tayı (Ağa Fahri)", price: 8750000, look: "at", date: "2026", source: "TİGEM 2026 ilk elit tay satışının en yüksek fiyatı 8.750.000 TL (dha.com.tr). Oyunda ortalama taydan daha hızlı kabul edilir (oyun kuralı).", icon: "horse" },
  { id: "ralli-fabia", type: "spend", cat: "luks", group: "Ralli", brand: "Škoda", name: "Škoda Fabia RS Rally2 ralli otomobili (2024, yarışa hazır)", eur: 295000, look: "ralli", date: "16 Mart 2026", source: "Satılık ilan: Škoda Fabia RS Rally2, 2024, son spec, 4.200 km, 295.000 € (rallycarsforsale.net). Takımını kurar, Türkiye Ralli Şampiyonası'nda yarışırsın.", icon: "car" },
  { id: "kopru-isletme", type: "spend", cat: "deneyim", group: "Hayal", name: "Boğaz köprüleri ve otoyolların 30 yıllık işletme hakkı (paket)", usd: 5700000000, dream: true, date: "Eylül 2026", source: "İki Boğaz köprüsü ve bazı otoyollar için 30 yıllık özelleştirme kararı (euronews, 5 Eyl 2026); İdare bunun satış değil işletme hakkı devri olduğunu açıkladı (ntv.com.tr). Fiyat: 2012 ihalesinde verilen en yüksek teklif 5,7 milyar $ (bloomberght.com); yeni ihalenin bedeli belli değil.", icon: "bolt" },
  { id: "cartier-love", type: "spend", cat: "luks", group: "Takı", brand: "Cartier", name: "Cartier LOVE bilezik, zincirli, 2 pırlanta", price: 127000, date: "6 Ara 2026'da bakıldı", source: "Cartier Türkiye sitesi (cartier.com/en-tr)", icon: "ring" },
  { id: "dyson-airwrap", type: "spend", cat: "teknoloji", group: "Güzellik", brand: "Dyson", name: "Dyson Airwrap Co-anda 2x saç şekillendirici", price: 36999, date: "Ekim 2026", source: "Dyson Türkiye fiyatı (log.com.tr)", icon: "spark" },
  // Deneyim
  { id: "spa-bogaz", type: "spend", cat: "deneyim", group: "Spa", name: "Boğaz'da spa günü: hamam + masaj (120 dk)", eur: 420, date: "6 Ara 2026'da bakıldı", source: "Four Seasons Bosphorus spa paketi 420 € (fourseasons.com)", icon: "spark" },
  { id: "otel-yilbasi", type: "spend", cat: "deneyim", group: "Otel", name: "Boğaz'da lüks otelde yılbaşı gecesi (1 gece)", usd: 1459, date: "Aralık 2026", source: "Shangri-La Bosphorus 31 Ara–1 Oca paketi, iki kişi, gala yemeği dahil; ortalama gecelik 1.459 $'dan başlıyor (shangri-la.com)", icon: "home" },
  // Lüks tatil (Görkem 15 Ara): fiyatlar iki kişilik, uluslararası uçuş dahil değil; gece sayısı × gecelik fiyat oyun hesabıdır
  { id: "tatil-santorini", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "Canaves Oia", name: "Santorini'de 5 gece, mağara havuzlu süit (2 kişi)", usd: 7506, date: "2026", source: "Canaves Oia Suites, Executive Suite with Cave Pool: gecelik 1.501,26 $'dan (Mr & Mrs Smith). 5 gece ≈ 7.506 $ (oyun hesabı). Uçuş dahil değil.", icon: "plane" },
  { id: "tatil-dubai", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "Burj Al Arab", name: "Dubai'de 3 gece, Burj Al Arab'da süit (2 kişi)", usd: 4800, date: "2026", source: "MICHELIN Guide: Burj Al Arab Jumeirah'ta fiyatlar gecelik 1.600 $'dan başlıyor. 3 gece = 4.800 $ (oyun hesabı). Uçuş dahil değil.", icon: "plane" },
  { id: "tatil-maldivler", type: "spend", cat: "deneyim", group: "Lüks tatil", name: "Maldivler'de 7 gece su villası, 5★ resort, hidroplan + yarım pansiyon (2 kişi)", price: 670000, date: "Mayıs 2026", source: "Resortlife Travel (Malé'de 2006'dan beri yerel tur operatörü) 2026 fiyat dökümü: lüks, 5★ su villalı resort, hidroplan transferi, yarım pansiyon; çift için 7 gece toplam 670.000 TL. Uluslararası uçuş dahil değil.", icon: "plane" },
  { id: "tatil-courchevel", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "Aman Le Mélézin", name: "Courchevel'de 7 gece kayak tatili (2 kişi)", usd: 24598, date: "2026–2027 sezonu", source: "Aman Le Mélézin 'Mountain Escape' teklifi: kahvaltı ve günlük kayak pasosu dahil, gecelik 3.514,01 $'dan, en az 5 gece, 3 Nisan 2027'ye kadarki konaklamalar (Mr & Mrs Smith). 7 gece ≈ 24.598 $ (oyun hesabı). Uçuş dahil değil.", icon: "plane" },
  { id: "tatil-safari", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "Singita Sasakwa", name: "Serengeti'de 5 gece lüks safari, her şey dahil (2 kişi)", usd: 27200, date: "2027 sezonu", source: "Singita Sasakwa Lodge, 6 Ocak–15 Mayıs 2027: kişi başı gecelik 2.720 $ (iki kişilik odada); tüm öğünler, içecekler, günde iki safari turu ve transferler dahil (safari.com). 2 kişi × 5 gece = 27.200 $ (oyun hesabı). Uluslararası uçuş dahil değil.", icon: "plane" },
  { id: "tatil-borabora", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "St. Regis", name: "Bora Bora'da 7 gece, St. Regis Bora Bora (2 kişi)", usd: 32410, date: "2026", source: "The St. Regis Bora Bora Resort: vergiler dahil gecelik 4.630 $'dan (MICHELIN Guide otel sayfası, Temmuz tarihi). 7 gece = 32.410 $ (oyun hesabı). Uçuş dahil değil.", icon: "plane" },
  { id: "tatil-maldivler-oo", type: "spend", cat: "deneyim", group: "Lüks tatil", brand: "One&Only Reethi Rah", name: "Maldivler'de 7 gece havuzlu su villası (2 kişi)", usd: 203000, date: "2026", source: "One&Only Reethi Rah havuzlu su villası, yüksek sezonda gecelik yaklaşık 29.000 $ (The Resorts Collection, Maldivler'in en pahalı 10 oteli, 18 Mayıs 2026). 7 gece = 203.000 $ (oyun hesabı). Uçuş dahil değil.", icon: "plane" },
  { id: "balon", type: "spend", cat: "deneyim", group: "Kapadokya", name: "Kapadokya balon turu, standart (kış)", eur: 160, date: "24 Eki 2026", source: "Voyager Balloons, 1 Nisan'a kadar kış fiyatı 160 € (hemenhesap.com)", icon: "spark" },
  { id: "balon-konfor", type: "spend", cat: "deneyim", group: "Kapadokya", name: "Kapadokya balon turu, konfor (kış)", eur: 180, date: "24 Eki 2026", source: "Voyager Balloons, 16 kişilik sepet, kış fiyatı 180 € (hemenhesap.com)", icon: "spark" },

  // Lüks ulaşım (döviz fiyatlı: oyunda kurla değişir)
  { id: "business-ny", type: "spend", cat: "luks-ulasim", group: "Uçuş", brand: "THY", name: "Business class, İstanbul–New York gidiş-dönüş", usd: 4582, date: "2026", source: "THY sitesi, New York–İstanbul business başlangıç fiyatı 4.582 $ (turkishairlines.com)", icon: "plane", fly: "jet" },
  { id: "jet-mykonos", type: "spend", cat: "luks-ulasim", group: "Özel jet", name: "Özel jet, Bodrum → Mykonos (4 koltuk, tek yön)", eur: 9600, date: "6 Ara 2026'da bakıldı", source: "LunaJets örnek fiyatı, Citation Mustang, uçağın tamamı (lunajets.com)", icon: "plane", fly: "jet" },
  { id: "jet-dubai", type: "spend", cat: "luks-ulasim", group: "Özel jet", name: "Özel jet, Bodrum → Dubai (13-14 koltuk, tek yön)", eur: 45900, date: "12 Kas 2026", source: "LunaJets tahmini fiyat, Gulfstream GIV-SP, uçağın tamamı (lunajets.com)", icon: "plane", fly: "jet" },
  { id: "heli-tur", type: "spend", cat: "luks-ulasim", group: "Helikopter", name: "Özel helikopter turu, İstanbul, 15 dakika", eur: 1500, date: "2026", source: "Tur fiyatı 15 dk 1.500 € (bookfromlocals.com)", icon: "heli", fly: "heli" },
  { id: "heli-r44", type: "spend", cat: "luks-ulasim", group: "Helikopter", brand: "Robinson", name: "Robinson R44 Raven II helikopter (sıfır)", usd: 696000, date: "2026", source: "Antalya'daki satıcının ilanı 696.000 $ (controller.com); tescil ve vergiler hariç", icon: "heli", vehicle: true, look: "helikopter" },
  { id: "gulet-hafta", type: "spend", cat: "luks-ulasim", group: "Deniz", name: "Mavi yolculuk, 1 hafta özel gulet (Ağustos)", eur: 8330, date: "2026", source: "Türkiye'de haftalık yat kiralama ortalaması, Ağustos zirvesi 8.330 € (barbarosyachting.com)", icon: "boat" },
  { id: "gulet-kasim", type: "spend", cat: "luks-ulasim", group: "Deniz", name: "Mavi yolculuk, 1 hafta özel gulet (Kasım sonu)", eur: 5638, date: "2026", source: "Türkiye'de haftalık yat kiralama ortalaması, Kasım sonu 5.638 € (barbarosyachting.com)", icon: "boat" },
  { id: "yat-trawler", type: "spend", cat: "luks-ulasim", group: "Yat", name: "20 m ikinci el trawler motoryat (2017)", eur: 385000, look: "yat", date: "Aralık 2026", source: "Türkiye'de satılık ilan, 20 × 6 m, 3 kabin: 385.000 € (yachtall.com)", icon: "boat" },
  { id: "yat-numarine", type: "spend", cat: "luks-ulasim", group: "Yat", brand: "Numarine", name: "Numarine 22XP motoryat (22,6 m, 2022, ikinci el)", eur: 2400000, look: "yat", date: "Aralık 2026", source: "Satılık ilan, KDV hariç 2.400.000 € (boat24.com)", icon: "boat" },
  { id: "yat-super", type: "spend", cat: "luks-ulasim", group: "Yat", name: "35,9 m süper yat (2024)", eur: 21700000, look: "yat", date: "Aralık 2026", source: "Satılık ilan (Fransa), 35,90 × 13,60 m: 21.700.000 € (yachtall.com)", icon: "boat" },

  // Eğlence
  { id: "sinema", type: "spend", cat: "eglence", group: "Sinema", name: "Sinema bileti, 2D tam (büyük zincir)", price: 300, date: "Eylül 2026", source: "Büyük zincirlerde standart 2D tam bilet 300–415 TL; alt sınır alındı (karekod.org)", icon: "play" },
  { id: "sinema-imax", type: "spend", cat: "eglence", group: "Sinema", name: "IMAX bileti", price: 500, date: "Eylül 2026", source: "IMAX ve premium salonlarda 500 TL'nin üzerine çıkabiliyor; alt sınır alındı (karekod.org)", icon: "play" },
  { id: "bar-bira", type: "spend", cat: "eglence", group: "Bar", name: "Barda 50 cl fıçı bira", price: 180, date: "2026", source: "Barda 50 cl fıçı bira satış fiyatı 180–260 TL; alt sınır alındı (karekod.org)", icon: "food" },
  { id: "meyhane-duble", type: "spend", cat: "eglence", group: "Meyhane", name: "Meyhanede duble rakı", price: 350, date: "15 Kas 2026", source: "Duble rakı 350 TL'den başlıyor; incelenen üç meyhanenin menüsü (karekod.org)", icon: "food" },
  { id: "meyhane-aksam", type: "spend", cat: "eglence", group: "Meyhane", name: "Meyhanede iki kişilik akşam: bir şişe rakı ve meze", price: 2000, date: "2026", source: "2.000 TL'nin üzerine çıkıyor; alt sınır alındı (nomadotravel.app)", icon: "food" },
  { id: "gece-kulubu", type: "spend", cat: "eglence", group: "Gece kulübü", name: "Boğaz'da gece kulübü, kişi başı ortalama harcama", price: 6000, date: "6 Ara 2026'da bakıldı", source: "Boğaz'daki bir kulüpte ortalama harcama kişi başı 6.000 TL (mesprestiges.com)", icon: "spark" },
  { id: "spor-uyelik", type: "spend", cat: "eglence", group: "Spor salonu", name: "Zincir spor salonunda 1 aylık üyelik (en temel paket)", price: 7000, date: "28 Eyl 2026", source: "İstanbul'da şubeli bir zincirin en kapsamsız paketi aylık ortalama 7–8 bin TL; alt sınır alındı (nefes.com.tr)", icon: "gym" },
  // İşletme: alınır, ay başında gelir getirir, devredilebilir
  { id: "isletme-doner", type: "biz", cat: "yeme", place: "doner", group: "İşletme", name: "Döner dükkânı aç (küçük, tavuk döner)", price: 700000, payback: 8, game: 4, date: "29 Kas 2026", source: "Yatırım: küçük tavuk döner dükkânı 500.000–900.000 TL, örnek yatırım 700.000 TL (karekod.org). Aylık gelir: aynı kaynağın hesaplayıcısındaki örnek senaryoda basit geri dönüş 8 ay; 700.000 ÷ 8 (oyun hesabı)", icon: "food" },
  { id: "isletme-kafe", type: "biz", cat: "yeme", place: "kafe", group: "İşletme", name: "Kahve zinciri bayiliği aç", usd: 120000, payback: 36, game: 5.5, date: "Temmuz 2026", source: "Bir kahve zincirinde toplam yatırım ortalama 120–150 bin $, geri dönüş yaklaşık 36 ay (ekonomist.com.tr); alt sınır alındı, dolar kuruyla çevrilir. Aylık gelir: yatırım ÷ 36 (oyun hesabı)", icon: "food" },
  { id: "isletme-bar", type: "biz", cat: "eglence", place: "bar", group: "İşletme", name: "Küçük bar aç (40–70 m²)", price: 2500000, payback: 14.5, game: 4.5, date: "29 Kas 2026", source: "Yatırım: küçük bar 1.800.000–3.200.000 TL, örnek bütçe 2.500.000 TL. Geri dönüş: aynı kaynağın günde 50 müşterili senaryosunda 14,5 ay; vergi, amortisman ve kredi faizi hariç (karekod.org). Aylık gelir: 2.500.000 ÷ 14,5 (oyun hesabı)", icon: "food" },
  { id: "isletme-sinema", type: "biz", cat: "eglence", place: "sinema", group: "İşletme", name: "Mini sinema salonu aç", price: 1875000, payback: 36, game: 5.5, rule: true, date: "2025", source: "Yatırım: mini sinema salonu açma maliyeti 750.000–3.000.000 TL, orta nokta alındı (bilgiyedair.com, 2025). Yayımlanmış geri dönüş süresi bulunamadı; 36 ay oyun kuralıdır", icon: "play" },
  { id: "isletme-spor", type: "biz", cat: "eglence", place: "spor", group: "İşletme", name: "Spor salonu aç (300–350 m²)", price: 2320000, payback: 27, game: 5, date: "5 Oca 2026", source: "Yatırım: orta ölçekli salon anahtar teslim 1.820.000–2.820.000 TL, orta nokta alındı. Geri dönüş: iyi konumda 24–30 ay, orta nokta 27 ay (meslekmaas.com). Aylık gelir: yatırım ÷ 27 (oyun hesabı)", icon: "gym" },
  { id: "isletme-akaryakit", type: "biz", cat: "ulasim", place: "akaryakit", group: "İşletme", name: "Anayolda faal bir akaryakıt istasyonu satın al", price: 22500000, payback: 156, game: 6.5, date: "28 Tem 2026", source: "Örnek ilan: Yozgat Yerköy'de anayolda faal istasyon 22.500.000 TL (emlakjet.com). Geri dönüş: emlakjet'in satılık benzin istasyonu kategorisi için verdiği 13 yıl (%7,71 getiri); 13 × 12 = 156 ay (oyun hesabı)", icon: "fuel" },
  { id: "isletme-otel", type: "biz", cat: "deneyim", place: "otel", group: "İşletme", name: "11 odalı faal bir butik otel satın al", price: 65000000, payback: 120, game: 6, date: "11 Ağu 2026", source: "Örnek ilan: Ayvalık Cunda'da 11 odalı faal taş otel 65.000.000 TL (emlakjet.com). Geri dönüş: Türkiye'de otel yatırımında yıllık ortalama %10–15 getiri (deal-tr.com), alt sınırla 120 ay (oyun hesabı)", icon: "home" },
  { id: "isletme-kuyumcu", type: "biz", cat: "luks", place: "kuyumcu", group: "İşletme", name: "Kuyumcu dükkânı aç (30–40 m², altın stoğuyla)", price: 19640000, stock: 17500000, payback: 192.7, game: 5, date: "2026", source: "Kurulum: 30–40 m² kuyumcu için kalem kalem 16.580.000–22.700.000 TL; bunun 14–18 milyon TL'si altın, 1–2 milyon TL'si pırlanta ve gümüş stoğu. Stok dışındaki sabit giderin (dekorasyon, kasa, güvenlik, peşin kira) geri dönüşü 18–24 ay (meslekmaas.com, 2026). Oyunda orta değerler: 19.640.000 TL, stok 17.500.000 TL, sabit gider 2.140.000 TL; aylık gelir 2.140.000 ÷ 21 (oyun hesabı). Stok altın fiyatıyla değişir; devirde stok bugünkü değeriyle, sabit gider %80'iyle gelir (oyun kuralı)", icon: "gold" },
  { id: "isletme-teknoloji", type: "biz", cat: "teknoloji", place: "teknoloji", group: "İşletme", name: "Teknoloji şirketi kur (yazılım)", price: 3000000, payback: 3, game: 3, rule: true, date: "oyun kuralı", source: "Gerçek bir kaynak yok; tutarlar oyun kuralıdır: kuruluş 3.000.000 TL, ilk ay geliri 1.000.000 TL, 3 ayda kendini öder. Sonraki aylarda gelir enflasyonla büyür", icon: "laptop" },
  { id: "isletme-plaj", type: "biz", cat: "deneyim", place: "plaj", group: "İşletme", name: "Adada plaj işletmesi kirala (bir sezon)", price: 440923, payback: 6, game: 3, rule: true, date: "2026", source: "Kıyılar satılamaz, ancak kiralanır (3621 sayılı Kıyı Kanunu). Kira: Erdek'te plaj kullanım alanının 9 aylık muhammen bedeli 440.923 TL (politikam.com). Yayımlanmış kâr bulunamadı; 6 ay geri dönüş oyun kuralıdır", icon: "boat" },
  // Konut (varlık + kira). İl ortalaması: Endeksa, Ekim 2026. Kira: Türkiye ortalama kira/fiyat oranıyla hesap.
  { id: "ev-istanbul", type: "home", look: "kule", group: "İl ortalaması", il: "İstanbul", lat: 41.01, lon: 28.98, name: "İstanbul'da ortalama bir ev", price: 7739490, rent: 40861, m2: 70359, date: "Ekim 2026", source: "Endeksa il ortalaması (foreks.com); kira: Endeksa Ağustos 2026 Türkiye ort. kira 28.040 TL ÷ ort. fiyat 5.311.000 TL oranıyla hesap", icon: "home" },

  // Lüks konut: ilçe ve semt bazında (yer = ilçe, semt = mahalle)
  { id: "ev-ist-besiktas", type: "home", look: "kule", group: "Lüks", il: "İstanbul", yer: "Beşiktaş", lat: 41.043, lon: 29.007, name: "Beşiktaş'ta ortalama bir ev", price: 21276120, rent: 83154, date: "Temmuz 2026", source: "Endeksa verisi, ilçe ortalaması 177.301 TL/m² (emlakjet.com); kira: ilçenin brüt kira getirisi %4,69 ile hesap", icon: "home" },
  { id: "ev-ist-kadikoy", type: "home", look: "apartman", group: "Lüks", il: "İstanbul", yer: "Kadıköy", lat: 40.99, lon: 29.027, name: "Kadıköy'de ortalama bir ev", price: 20296800, rent: 87445, date: "Temmuz 2026", source: "Endeksa verisi, ilçe ortalaması 169.140 TL/m² (emlakjet.com); kira: ilçenin brüt kira getirisi %5,17 ile hesap", icon: "home" },
  { id: "ev-ist-sariyer", type: "home", look: "mustakil", group: "Lüks", il: "İstanbul", yer: "Sarıyer", lat: 41.167, lon: 29.05, name: "Sarıyer'de ortalama bir ev", price: 16323000, rent: 70000, date: "2026", source: "Sahibinden.com Emlak Endeksi, ilçe ortalama ev fiyatı ve ortalama kira (sozcu.com.tr)", icon: "home" },
  { id: "ev-ist-beykoz", type: "home", look: "villa", group: "Lüks", il: "İstanbul", yer: "Beykoz", lat: 41.135, lon: 29.095, name: "Beykoz'da ortalama bir ev", price: 26500000, rent: 103571, date: "Mayıs 2026", source: "İlçe ortalama konut fiyatı 26,5 milyon TL, Türkiye'nin en pahalı ilçesi (memurlar.net, Sözcü); kira: Beşiktaş brüt getirisi %4,69 ile hesap.", icon: "home" },
  { id: "ev-ada-kosk", type: "home", look: "villa", group: "Lüks", il: "İstanbul", yer: "Adalar", semt: "Büyükada", lat: 40.86, lon: 29.12, name: "Adalar'da ortalama bir köşk", price: 15226320, rent: 52000, date: "Kasım 2026", source: "emlakjet: Adalar satılık köşk ortalama fiyatı 15.226.320 TL, ortalama kira getirisi 52.000 TL", icon: "home" },
  { id: "arsa-beykoz", type: "home", arsa: true, group: "Arsa", il: "İstanbul", yer: "Beykoz", lat: 41.135, lon: 29.095, name: "Beykoz'da 511 m² arsa", price: 18500244, rent: 0, date: "20 Şub 2026", source: "Örnek ilan: Beykoz'da 511 m² arsa, 36.204 TL/m² (emlakjet.com); 511 × 36.204 (oyun hesabı). Değeri konut endeksiyle değişir.", icon: "pin" },
  { id: "ev-dik-beykoz", type: "home", built: true, look: "villa", group: "Arsa", il: "İstanbul", yer: "Beykoz", lat: 41.135, lon: 29.095, name: "Arsana diktiğin 180 m² müstakil ev", price: 22289244, rent: 87113, date: "2026", source: "Arsa 18.500.244 TL + inşaat 180 m² × 21.050 TL/m² (müstakil konut, 200 m² altı; 2026 Yapı Yaklaşık Birim Maliyetleri Tebliği, Resmî Gazete 3 Şub 2026). 180 m² ve 7 günlük inşaat süresi oyun kuralı. Kira: Beykoz ortalama evinin kira/fiyat oranıyla hesap", icon: "home" },
  { id: "ev-ist-bebek", type: "home", look: "kule", group: "Lüks", il: "İstanbul", yer: "Beşiktaş", semt: "Bebek", lat: 41.077, lon: 29.044, name: "Bebek'te 200 m² daire", price: 50000000, rent: 195417, date: "Temmuz 2026", source: "Bebek mahallesi m² fiyatı 250 bin TL'nin üzerinde (gazeteoksijen.com); 250.000 × 200 m², alt sınır; kira: Beşiktaş brüt getirisi %4,69 ile hesap", icon: "home" },
  { id: "ev-ist-yali", type: "home", look: "yali", group: "Lüks", il: "İstanbul", yer: "Boğaz kıyısı", lat: 41.085, lon: 29.055, name: "Boğaz'da tarihi bir yalı", price: 1119580000, fixed: true, rent: 4375692, date: "2026", source: "Satıştaki tarihi İstepan Yalısı'nın güncel fiyatı 22 milyon $ (haberhurriyeti.com), 3 Ara 2026 dolar kuruyla; kira: Beşiktaş brüt getirisi %4,69 ile hesap. Fiyat oyun boyunca başlangıçtaki değerde kalır (oyun kuralı).", icon: "home" },

  // İyilik (fiyatlar kaynaklı rakamlardan hesap)
  { id: "kira-destek", type: "give", group: "İyilik", name: "Bir ailenin İstanbul'da 1 yıllık kirası", price: 570240, date: "2026 3. çeyrek", source: "İstanbul 100 m² ortanca kira 47.520 TL × 12 (TCMB)", icon: "heart" },
  { id: "asgari-destek", type: "give", group: "İyilik", name: "Bir kişiye 1 yıl asgari ücret kadar destek", price: 336906, date: "2026", source: "Net asgari ücret 28.075,50 TL × 12 (csgb.gov.tr)", icon: "heart" },
  { id: "doner-dagit", type: "give", group: "İyilik", name: "Mahallede 1.000 et döner dağıt", price: 305000, date: "Kasım 2026", source: "Et döner 305 TL (menü fiyatı endeksi ortancası, örneklem 10 işletme; karekod.org) × 1.000", icon: "food" },
  { id: "burs-kiz", type: "give", group: "İyilik", name: "10 kız öğrenciye 1 yıllık üniversite bursu", price: 500000, date: "2026-27 dönemi", source: "ÇYDD üniversite bursu yıllık 50.000 TL × 10 (24saatgazetesi.com)", icon: "heart" },
  { id: "hayir-okul", type: "give", group: "Adını yaşat", build: "okul", buildDays: 7, name: "16 derslikli bir ilkokul yaptır, adını sen ver", price: 58982100, date: "2026", source: "16 derslikli ilkokul binası 2.801,99 m² (Menemen ihalesi, yenibakishaber.com) × ilkokul yapı birim maliyeti 21.050 TL/m² (2026 Yapı Yaklaşık Birim Maliyetleri Tebliği) (oyun hesabı). 7 günlük inşaat süresi oyun kuralı", icon: "heart" },
  { id: "hayir-hastane", type: "give", group: "Adını yaşat", build: "hastane", buildDays: 7, name: "50 yataklı bir hastane yaptır, adını sen ver", price: 165000000, date: "Ocak 2026", source: "Devletin yaptırdığı hastanelerde yatak başı ortalama maliyet 3,3 milyon TL (milletvekili Fikret Şahin'in hesabı, evrensel.net, 21 Oca 2026) × 50 yatak (oyun hesabı). 7 günlük inşaat süresi oyun kuralı", icon: "heart" },
  { id: "bilet-dagit", type: "give", group: "İyilik", name: "1.000 kişiye İstanbulkart'ta bir biniş", price: 46200, date: "20 Tem 2026'dan beri", source: "Tam bilet 46,20 TL × 1.000 (haberturk.com)", icon: "card" },
];

// Birikim araçları
export const SAVINGS = [
  { id: "mevduat", group: "Faiz ve fon", name: "Vadeli mevduat", unit: "TL", icon: "bank", source: "Faiz: TCMB 1–3 ay vadeli TL ortalaması; stopaj %17,5" },
  { id: "ppf", group: "Faiz ve fon", name: "Para piyasası fonu", unit: "pay", dec: 0, icon: "bank", source: "Başlangıç getirisi: TEFAS para piyasası şemsiye fonu, 16–20 Kasım 2026 haftası %0,56 (borsagundem.com); sonra mevduat faiziyle birlikte değişir. Fon vergisi oyunda düşülmez." },
  { id: "hisse", group: "Faiz ve fon", name: "Hisse senedi fonu (senaryo)", unit: "pay", dec: 0, icon: "chart", source: "Gerçek veri değil: oyun senaryosu. Borsa verisi lisans gerektirdiği için endeks kullanılmıyor." },
  { id: "usd", group: "Döviz", name: "Dolar", unit: "$", icon: "usd", source: MACRO.usd.source },
  { id: "eur", group: "Döviz", name: "Euro", unit: "€", icon: "eur", source: MACRO.eur.source },
  { id: "gram", group: "Kıymetli maden", name: "Gram altın", unit: "gr", icon: "gold", source: MACRO.gram.source },
  { id: "ceyrek", group: "Kıymetli maden", name: "Çeyrek altın", unit: "adet", dec: 0, icon: "coin", source: MACRO.ceyrek.source },
  { id: "gumus", group: "Kıymetli maden", name: "Gram gümüş", unit: "gr", icon: "silver", source: MACRO.gumus.source },
  { id: "btc", group: "Kripto", name: "Bitcoin", unit: "BTC", dec: 4, icon: "crypto", source: MACRO.btc.source },
  { id: "eth", group: "Kripto", name: "Ethereum", unit: "ETH", dec: 3, icon: "crypto", source: MACRO.eth.source },
];

export const SAVE_STEPS = [1_000_000, 10_000_000, 100_000_000];

// ---------- Aile ve çevre olayları ----------
// Ayın 6'sında ve 20'sinde biri çıkar; kart oyunu durdurmaz, 3 oyun günü içinde seçilmezse görmezden gelinmiş sayılır.
// kind: loan = borç (oyun kuralına göre geri dönebilir) · gift = başkasına hediye (senin olmaz) · buy = kalemi senin adına alır · bill = fatura
// Fiyatlı olanlar mevcut kalemlerin fiyatını kullanır; tutarı ayrıca yazılanların kaynağı yanında.
export const SCENARIOS = [
  { id: "kuzen-borc", first: true, who: "Amcanın oğlu", icon: "user", kind: "loan", price: 1000000,
    text: "Köydeki akrabalar ikramiyenin sana çıktığını duydu. Amcanın oğlu 1 milyon TL borç istiyor.",
    again: "Amcanın oğlu yine aradı. Yine 1 milyon TL istiyor.",
    yes: "Borç ver", no: "Veremem", line: "Amcanın oğluna borç",
    note: "Geri ödeyip ödemeyeceği 6–12 ay içinde belli olur.",
    date: "oyun kuralı", source: "Tutar, geri ödeme olasılığı (%50) ve süresi (6–12 ay) oyun kuralı" },
  { id: "kardes-mini", who: "Kız kardeşin", icon: "car", kind: "gift", item: "mini-5k-ps",
    text: "Kız kardeşin MINI Cooper istiyor.", again: "Kız kardeşin hâlâ MINI Cooper diyor.",
    yes: "Al", no: "Olmaz", line: "Kız kardeşine MINI Cooper", note: "Araba kız kardeşinin olur, senin garajına girmez." },
  { id: "es-canta", who: "Eşin", icon: "bag", kind: "buy", item: "chanel-medium",
    text: "Eşin Chanel çanta istiyor.", again: "Eşin çantayı yeniden hatırlattı.",
    yes: "Al", no: "Şimdi olmaz" },
  { id: "es-m5", who: "Eşin", icon: "car", kind: "buy", item: "bmw-m5",
    text: "Eşin BMW M5 istiyor.", again: "Eşin hâlâ BMW M5 diyor.",
    yes: "Al", no: "Olmaz", note: "Alırsan evinin garajına girer." },
  { id: "okul-taksit", who: "Okul", icon: "receipt", kind: "bill", price: 534303,
    text: "Çocuğunun özel okul taksidi geldi.", again: "Özel okulun yeni taksidi geldi.",
    yes: "Öde", no: "Devlet okuluna gönder", line: "Özel okul taksidi", noLog: "Çocuğunu devlet okuluna gönderdin",
    note: "Taksit, oyunun enflasyonuyla güncellenir.",
    date: "2026-27", source: "İstanbul'da bir özel kolejin ilkokul 1. sınıf yıllık ücreti 1.068.606 TL (TED İstanbul Koleji, halktv.com.tr); taksit bunun yarısı (oyun kuralı: iki taksit)" },
  { id: "komsu-kira", who: "Komşun", icon: "home", kind: "buy", item: "kira-destek",
    text: "Komşun kirasını ödeyemiyor, evden çıkmak üzere.", again: "Komşunun kirası yine birikti.",
    yes: "Bir yıllık kirasını öde", no: "Karışmam" },
  { id: "haber", who: "Haber kanalı", icon: "play", kind: "fame", voice: "kanal",
    text: "Bir haber kanalı seninle röportaj yapmak istiyor.", again: "Başka bir kanal da röportaj istiyor.",
    yes: "Röportaj ver", no: "Kabul etme", note: "Tanındıkça istekler artar: borç isteyenler de çoğalır.", repeat: 4 },
  { id: "eski-sevgili", who: "Eski sevgilin", icon: "heart", kind: "partner",
    text: "İkramiyeyi duyan eski sevgilin seninle yeniden birlikte olmak istiyor.", again: "Eski sevgilin yine kapında.",
    yes: "Birlikte olalım", no: "Geçmişte kaldı", note: "Kabul edersen ona her ay 100.000 TL aktarırsın; Sahip olduklarım › hayatın bölümünden istediğin zaman ayrılırsın.",
    date: "oyun kuralı", source: "Aylık 100.000 TL oyun kuralı" },
  { id: "lise-arkadasi", fame: 1, who: "Lise arkadaşın", icon: "user", kind: "loan", price: 250000,
    text: "Seni televizyonda gören lise arkadaşın 250.000 TL borç istiyor.", again: "Lise arkadaşın yine aradı.",
    yes: "Borç ver", no: "Veremem", line: "Lise arkadaşına borç", note: "Geri ödeyip ödemeyeceği 6–12 ay içinde belli olur.",
    date: "oyun kuralı", source: "Tutar ve geri ödeme olasılığı oyun kuralı" },
  { id: "eski-komsu", fame: 1, who: "Eski komşun", icon: "home", kind: "loan", price: 500000,
    text: "Eski komşun dükkânını kurtarmak için 500.000 TL borç istiyor.", again: "Eski komşun yine borç istiyor.",
    yes: "Borç ver", no: "Veremem", line: "Eski komşuna borç", note: "Geri ödeyip ödemeyeceği 6–12 ay içinde belli olur.",
    date: "oyun kuralı", source: "Tutar ve geri ödeme olasılığı oyun kuralı" },
  { id: "uzak-akraba", fame: 2, who: "Hiç tanımadığın bir akraban", icon: "user", kind: "loan", price: 2000000,
    text: "Adını haberlerde duyan uzak bir akraban 2 milyon TL istiyor.", again: "Uzak akraban yine aradı.",
    yes: "Borç ver", no: "Veremem", line: "Uzak akrabana borç", note: "Geri ödeyip ödemeyeceği 6–12 ay içinde belli olur.",
    date: "oyun kuralı", source: "Tutar ve geri ödeme olasılığı oyun kuralı" },
  // Arkadaşlarından ortaklık teklifleri (oyun kuralı)
  { id: "ortak-kahve", who: "Üniversiteden arkadaşın", icon: "user", kind: "venture", risk: "dusuk", price: 3000000, months: 6,
    text: "Kadıköy'de bir kahve dükkânı açmak istiyor. 3 milyon TL koyarsan seni ortak yapacak.", again: "Üniversiteden arkadaşın kahve dükkânı için yine ortak arıyor.",
    yes: "Ortak ol", no: "Geç", line: "Kahve dükkânı ortaklığı", repeat: 6,
    date: "oyun kuralı", source: "Tutar, süre ve sonuç olasılıkları oyun kuralı (düşük risk)" },
  { id: "ortak-foodtruck", who: "İş arkadaşın", icon: "food", kind: "venture", risk: "dusuk", price: 1500000, months: 4,
    text: "Sahil yolunda bir food truck işletmek istiyor. 1,5 milyon TL'ye ortak olur musun?", again: "İş arkadaşın food truck için yine ortak arıyor.",
    yes: "Ortak ol", no: "Geç", line: "Food truck ortaklığı", repeat: 6,
    date: "oyun kuralı", source: "Tutar, süre ve sonuç olasılıkları oyun kuralı (düşük risk)" },
  { id: "ortak-eticaret", who: "Mahalleden arkadaşın", icon: "bag", kind: "venture", risk: "orta", price: 2500000, months: 6,
    text: "Kendi giyim markasını internette satacak. 2,5 milyon TL'lik ortaklık teklif ediyor.", again: "Mahalleden arkadaşın giyim markası için yine ortak arıyor.",
    yes: "Ortak ol", no: "Geç", line: "E-ticaret ortaklığı", repeat: 6,
    date: "oyun kuralı", source: "Tutar, süre ve sonuç olasılıkları oyun kuralı (orta risk)" },
  { id: "ortak-uygulama", who: "Çocukluk arkadaşın", icon: "phone", kind: "venture", risk: "yuksek", price: 5000000, months: 9,
    text: "Bir mobil uygulama girişimi kuruyor. 5 milyon TL karşılığında ortaklık teklif ediyor.", again: "Çocukluk arkadaşın uygulaması için yine yatırımcı arıyor.",
    yes: "Ortak ol", no: "Geç", line: "Uygulama girişimi ortaklığı", repeat: 6,
    date: "oyun kuralı", source: "Tutar, süre ve sonuç olasılıkları oyun kuralı (yüksek risk)" },
  { id: "ortak-restoran", fame: 1, who: "Eski ev arkadaşın", icon: "food", kind: "venture", risk: "orta", price: 10000000, months: 12,
    text: "Seni televizyonda görmüş. Nişantaşı'nda bir restoran açacak; 10 milyon TL'ye ortak arıyor.", again: "Eski ev arkadaşın restoran için yine aradı.",
    yes: "Ortak ol", no: "Geç", line: "Restoran ortaklığı", repeat: 6,
    date: "oyun kuralı", source: "Tutar, süre ve sonuç olasılıkları oyun kuralı (orta risk)" },
  // Arkadaşlarından iş teklifi: yalnızca işin yokken gelir (oyun kuralı)
  { id: "is-teklif", who: "Eski iş arkadaşın", icon: "card", kind: "job", pay: 1,
    text: "Çalıştığı şirkette bir pozisyon açılmış, seni önermiş. Ortalama net ücretle başlarsın.", again: "Eski iş arkadaşın yine aradı: pozisyon hâlâ açık.",
    yes: "Kabul et", no: "Gerek yok", line: "İş teklifi", repeat: 3, noLog: "Eski iş arkadaşının iş teklifini geri çevirdin",
    date: "oyun kuralı", source: "Maaş: ortalama net ücret (DİSK-AR, Haziran 2026), oyunun enflasyonuyla güncellenir" },
  { id: "is-teklif-yonetici", fame: 1, who: "Lise arkadaşın", icon: "card", kind: "job", pay: 2,
    text: "Kurduğu şirkette seni genel müdür yardımcısı yapmak istiyor: ortalama net ücretin 2 katı.", again: "Lise arkadaşın teklifini yineledi.",
    yes: "Kabul et", no: "Gerek yok", line: "Yönetici teklifi", repeat: 4, noLog: "Lise arkadaşının iş teklifini geri çevirdin",
    date: "oyun kuralı", source: "Maaş: ortalama net ücretin 2 katı (oyun kuralı), oyunun enflasyonuyla güncellenir" },
  { id: "okul-burs", who: "Eski okulun", icon: "heart", kind: "buy", item: "burs-kiz",
    text: "Mezun olduğun okul, kız öğrencilere burs için destek istiyor.", again: "Eski okulun yine burs için aradı.",
    yes: "Burs ver", no: "Şimdi değil" },
];

// ---------- Hayat: vergi, iş, aile, danışman ----------
export const TAX = { rate: 0.2, istisna: 66935, date: "2026", source: "Şans oyunu ikramiyesinin istisnayı (2026: 66.935 TL) aşan kısmından %20 veraset ve intikal vergisi kesilir; ödeme öncesinde kesilir (VİVK md. 16; davavergi.com, alas.av.tr). 2027 istisnası henüz açıklanmadı, 2026 tutarı kullanıldı." };
export const jackpotTax = () => Math.round((JACKPOT.value - TAX.istisna) * TAX.rate);
export const JOB = { salary: 48740, date: "Haziran 2026", source: "Ortalama net ücret 48.740 TL: DİSK-AR'ın TÜİK işgücü girdi endeksine dayanan hesabı (evrensel.net, 21 Ağu 2026). Oyunda her ay oyunun enflasyonuyla güncellenir (oyun kuralı)." };
// Yaşam giderleri: her ay başı kasadan düşer (Görkem 15 Ara: yaşam tarzına göre)
export const GECIM = {
  temel: 50999, temelDate: "Kasım 2026",
  temelSource: "Türk-İş Kasım 2026 araştırması: bekâr bir çalışanın aylık yaşama maliyeti 50.998,76 TL (gıda, giyim, konut, ulaşım, eğitim, sağlık gibi zorunlu harcamalar). Oyunda her ay oyunun enflasyonuyla artar; kendi evinde otursan da aynen düşer (oyun kuralı).",
  aidat: { "Beşiktaş": 13134, "Beykoz": 11340, "Sarıyer": 11214, "Adalar": 645 }, aidatIl: 6629, aidatDate: "2025",
  aidatSource: "Toplu Yaşam Alanlarında Aidat ve Yönetim – 2025 Veri Analizi (Apsiyon, PTYD; 21 bini aşkın bina): ortalama aylık aidat Beşiktaş 13.134, Beykoz 11.340, Sarıyer 11.214, Adalar 645 TL; İstanbul ortalaması 6.629 TL. Kadıköy ve il ortalamasındaki evde İstanbul ortalaması kullanılır. Yalnızca oturduğun ev için ödenir (kiradaki evin aidatını kiracı öder); yalı ve kendi diktiğin müstakil ev site olmadığı için aidat yok (oyun kuralı). Oyunda enflasyonla artar.",
  aidatYok: ["ev-ist-yali", "ev-dik-beykoz"],
  kasko: 0.013, trafik: 7530, aracDate: "2026",
  aracSource: "Kasko: aracın değerinin yıllık %1,3'ü (Anadolu Sigorta, 2026: 2,5 milyon TL'lik araçta prim bedelin %1,3'ü; bloomberght.com). Zorunlu trafik sigortası: 2026 tarifesinde en düşük prim 7.530 TL (haber7.com). Yakıt ve şarjı ayrıca sen alırsın; motorlu taşıtlar vergisi oyunda yok.",
  heliUsd: 21901, heliDate: "13 Kas 2026",
  heliSource: "Robinson R44 yıllık sabit gideri 21.901 $ (sigorta, hangar ve diğer sabit kalemler; GlobalAir.com işletme maliyeti raporu, 13 Kasım 2026, yılda 300 uçuş saati). Uçuş saatine bağlı yakıt ve bakım oyunda yok. Dolar kuruyla çevrilir.",
  yat: 0.05, yatDate: "2026",
  yatSource: "Yat bakımı: sektörde yıllık bakım gideri genelde alış fiyatının %5–10'u kabul edilir (Boat International); alt sınır %5 alındı ve yatın bugünkü fiyatına uygulanır. Bağlama, mürettebat ve yakıt ayrı tutulur, oyunda yok.",
};
// ---------- Krediler (Görkem 15 Ara: ihtiyaç, ticari, konut) ----------
// Faizler: TCMB haftalık akım faizleri, 4 Aralık 2026 haftası (yıllık ağırlıklı ortalama). Oyunda kredi açıldığı günkü
// faizle sabit kalır; sonra açılanlarda faiz, oyundaki mevduat faiziyle aynı oranda değişir (oyun kuralı).
export const KREDI = {
  date: "4 Aralık 2026 haftası",
  rateSource: "TCMB haftalık akım faizleri, 4 Aralık 2026 haftası: ihtiyaç kredisi %60,60, ticari kredi %52,89, konut kredisi %41,10 (yıllık ağırlıklı ortalama; emlakdream.com, tasinmazhaber.com, emlakhaberajansi.com). KKDF ve BSMV oyunda yok. Oyunda kredi açıldığı günkü faizle sabit kalır; sonra açılanlarda faiz oyundaki mevduat faiziyle aynı yönde değişir (oyun kuralı).",
  ihtiyac: { label: "İhtiyaç kredisi", rate: 0.6060, months: 12, max: 5000000, steps: [1000000, 2500000, 5000000],
    note: "250 bin TL'nin üstündeki ihtiyaç kredilerinde vade en fazla 12 ay (BDDK: 125 bin TL'ye kadar 36 ay, 250 bin TL'ye kadar 24 ay). Üst sınır 5 milyon TL oyun kuralıdır." },
  ticari: { label: "Ticari kredi", rate: 0.5289, months: 24, share: 0.5,
    note: "En az bir işletmen olmalı. Üst sınır işletmelerine yatırdığının yarısı, vade 24 ay (oyun kuralı)." },
  konut: { label: "Konut kredisi", rate: 0.4110, months: 120,
    ltv: [[5000000, 0.9], [20000000, 0.5], [Infinity, 0.4]],
    note: "Kredi/değer oranı: 5 milyon TL'ye kadar %90, 20 milyon TL'ye kadar %50, üstünde %40 (BDDK, 29 Ocak 2026; hesapkurdu.com). 5 milyon altında A/B enerji sınıfı varsayıldı. Vade 120 ay (oyun kuralı)." },
};

// ---------- Vergiler ve zorunlu sigorta (Görkem 15 Ara: gerçekteki takvimle) ----------
export const VERGI = {
  // Gelir vergisi tarifesi, ücret dışı gelirler, 2026 (332 seri no.lu GVK Genel Tebliği). 2027 tarifesi açıklanmadı: dilimler oyunun enflasyonuyla büyür (oyun kuralı).
  tarife: [[190000, 0.15], [400000, 0.20], [1000000, 0.27], [5300000, 0.35], [Infinity, 0.40]],
  kiraIstisna: 58000, goturu: 0.15,
  kiraSource: "Kira geliri bir sonraki yılın Mart ayında beyan edilir, vergi Mart ve Temmuz'da iki taksitte ödenir. 2026 için konut kira istisnası 58.000 TL; götürü gider yönteminde istisna düşüldükten sonra kalan tutarın %15'i gider sayılır (alomaliye.com, PwC). Tarife: 2026 ücret dışı gelirler (190 bin TL'ye kadar %15, 400 bine kadar %20, 1 milyona kadar %27, 5,3 milyona kadar %35, üstü %40; PwC, alomaliye.com). 2027 rakamları açıklanmadığı için oyunda oyunun enflasyonuyla büyütülür; istisnanın diğer koşulları ve damga vergisi oyunda yok.",
  emlakKonut: 0.002, emlakArsa: 0.006,
  emlakSource: "Emlak vergisi her yıl 1 Ocak'taki sahipliğe göre tahakkuk eder, Mayıs ve Kasım'da iki taksitte ödenir. Büyükşehirde konut binde 2, arsa binde 6 (PwC, posta.com.tr). Vergi değeri olarak oyunda evin 1 Ocak'taki piyasa değeri kullanılır; gerçekte belediyenin belirlediği değer genelde daha düşüktür (oyun kuralı).",
  dkvEsik: 17711000, dkvDilim: [[26567000, 0.003], [35425000, 0.006], [Infinity, 0.010]],
  dkvSource: "Değerli konut vergisi 2026: bina vergi değerinin 17.711.000 TL'yi aşan kısmına artan oranlı; 26.567.000 TL'ye kadar binde 3, 35.425.000 TL'ye kadar binde 6, üstü binde 10 (Emlak Vergisi Kanunu Genel Tebliği Seri No: 88; alomaliye.com). Birden fazla değerli konutu olanlarda en düşük değerli olan muaftır. Şubat ve Ağustos'ta iki taksitte ödenir. Eşik ve dilimler oyunun enflasyonuyla büyür (oyun kuralı).",
  daskTeminat: 2605100, daskOran: 0.00282,
  daskSource: "Zorunlu deprem sigortası (DASK): bir konut için azami teminat 2.605.100 TL (Kasım 2026; hemenhesap.com), I. risk grubunda betonarme prim oranı binde 2,82 (Allianz). Oyunda her ev için azami teminat ve I. risk grubu kabul edilir; poliçe alışta başlar, her yıl yenilenir, prim enflasyonla artar. Arsaya DASK yapılmaz.",
  mtvNot: "Motorlu taşıtlar vergisi oyunda yok: araçların motor hacmi verisi tutulmuyor.",
};

// ---------- Ralli takımı (Görkem 15 Ara) ----------
// Takvim: 2026 Türkiye Ralli Şampiyonası'nın 7 ayağı; 2027 takvimi açıklanmadığı için oyunda her yıl aynı tarihler (oyun kuralı).
export const RALLI = {
  takvim: [
    { name: "Ege Rallisi", yer: "Marmaris", ay: 3, gun: 5 }, { name: "Rally Bodrum", yer: "Bodrum", ay: 4, gun: 2 },
    { name: "Yeşil Bursa Rallisi", yer: "Bursa", ay: 5, gun: 7 }, { name: "Kapadokya Rallisi", yer: "Nevşehir", ay: 7, gun: 23 },
    { name: "Eskişehir Rallisi", yer: "Eskişehir", ay: 8, gun: 20 }, { name: "Kocaeli Rallisi", yer: "Kocaeli", ay: 9, gun: 18 },
    { name: "İstanbul Rallisi", yer: "İstanbul", ay: 10, gun: 15 },
  ],
  takvimSource: "Petrol Ofisi Maxima 2026 Türkiye Ralli Şampiyonası: Ege (3–5 Nisan, Marmaris), Bodrum (30 Nisan–2 Mayıs), Yeşil Bursa (6–7 Haziran), Kapadokya (22–23 Ağustos), Eskişehir (19–20 Eylül), Kocaeli (17–18 Ekim), İstanbul (14–15 Kasım) (yeniasir.com.tr, cnnturk.com). 2027 takvimi açıklanmadı; oyunda her yıl bu tarihler kullanılır (oyun kuralı).",
  giderEur: 13900,
  giderSource: "Rally2 için yayımlanmış ralli başı gider bulunamadı. Oyunda bir rallinin gideri, Belçika BRC GR Cup'ın iki günlük ralli paketi alınır: 13.900 € (KDV hariç; servis, sigorta, yakıt ve 4 yeni lastik dahil; speed-live.it). Euro kuruyla çevrilir; ralliye katılsan da katılmasan da değil, yalnızca yarıştığın rallide ödenir (oyun kuralı).",
  // Sonuç olasılıkları (oyun kuralı): %15 yarışı bitirememe; bitirirse 1.–10. sıra ağırlıkları
  dnf: 0.15, agirlik: [12, 12, 12, 11, 10, 10, 9, 8, 8, 8],
  sonucSource: "Ralli sonuçları oyun kuralıdır: %15 olasılıkla yarışı bitiremez; bitirirse ilk üçe girme olasılığı yaklaşık %31.",
  deger: { base: 0.85, per: [0.40, 0.20, 0.10], max: 5 },
  degerSource: "Takım değeri oyun kuralıdır: araç alışın %85'i (ikinci el); marka değeri her birincilikte alışın %40'ı, ikincilikte %20'si, üçüncülükte %10'u kadar artar; en fazla alışın 5 katı. Rallide para ödülü yok; atın ikramiyesi olduğu için ralli markası daha hızlı değerlenir.",
};

export const PARTNER = { monthly: 100000, source: "Aylık 100.000 TL oyun kuralı" };
export const ADVISOR = { feeYear: 0.02, keep: 0.05, source: "Yıllık %2 ücret oyun kuralıdır; karşılaştırma: bir yatırım fonunun yıllık azami toplam gider oranı %2,19 (KAP bildirimi). Danışman, kasada servetinin %5'inden fazlası birikirse ay başında fazlasını mevduata koyar." };
// ---------- At yarışı ----------
// Tay 2027'de 3 yaşında kabul edilir, her yıl bir yaş büyür. Koşular pazar günleri; ikramiyeler oyunun enflasyonuyla artar (oyun kuralı).
export const RACE = {
  place: "Veliefendi Hipodromu",
  field: 12,  // koşudaki at sayısı (oyun kuralı)
  rest: 14,   // bir at iki koşu arasında en az bu kadar gün dinlenir (oyun kuralı); büyük koşuda beklenmez
  share: [1, 0.4, 0.2, 0.1, 0.05],
  shareSource: "TJK derece ikramiyeleri birincinin %40, %20, %10 ve %5'i. Örnek, Niğbolu Koşusu 26 Temmuz 2026: 5 milyon / 2 milyon / 1 milyon / 500 bin / 250 bin TL (habergazetesi.com.tr).",
  jockey: [0.10, 0.07, 0.05, 0.05, 0.05],
  jockeySource: "At Yarışları Yönetmeliği, 20 Aralık 2018 değişikliği: jokey payı birincilikte %10, ikincilikte %7, üçüncü–beşincide %5 (fanatik.com.tr, birgun.net); jokeyler 2026'da bu oranın değişmesini istiyor (haberturk.com).",
  owner: 0.2,
  ownerSource: "At sahibi primi %20 (TJK, 2025; ntv.com.tr). Örnek: Edip Çizmeci Koşusu birincilik 1.325.000 TL, at sahibi primi 265.000 TL (habergazetesi.com.tr, Ağustos 2026). Oyunda yalnızca birinciliğe eklenir.",
  rating: { "at-tay-ort": 0, "at-tay-rekor": 0.45 }, // oyun kuralı: rekor tay daha hızlı
  ages: [
    {
      label: "3 yaş",
      weekly: { name: "3 yaşlı Arap tayları koşusu", track: "1400 m sentetik", prize: 600000, date: "26 Temmuz 2026", source: "Veliefendi, 3 yaşlı Araplar, Maiden/DHÖW, 1400 m sentetik: birincilik 600.000 TL (habergazetesi.com.tr)." },
      big: { name: "Çanakkale Zaferi Koşusu (G1)", track: "1600 m çim", prize: 6000000, month: 7, first: true, date: "2 Ağustos 2026", source: "Veliefendi, 3 yaşlı Arap tayları, G1, 1600 m çim: birincilik 6.000.000 TL (habergazetesi.com.tr). Oyunda ağustosun ilk pazarı." },
    },
    {
      label: "4 yaş ve üstü",
      weekly: { name: "4 yaşlı Araplar · KV-6", track: "1500 m kum", prize: 695000, date: "25 Ağustos 2026", source: "Kocaeli Kartepe, 4 yaşlı Araplar, KV-6/DHT, 1500 m kum: birincilik 695.000 TL (habergazetesi.com.tr). Oyunda Veliefendi'de koşulur." },
      big: { name: "Niğbolu Koşusu (G1)", track: "2400 m çim", prize: 5000000, month: 6, first: false, date: "26 Temmuz 2026", source: "Veliefendi, 4 yaşlı Araplar, G1, 2400 m çim: 5 milyon / 2 milyon / 1 milyon / 500 bin / 250 bin TL (habergazetesi.com.tr). Oyunda temmuzun son pazarı." },
    },
  ],
  costNote: "Bakım, pansiyon ve antrenör giderleri oyunda yok: güncel bir tutar bulunamadı (oyun kuralı).",
  rivals: ["Rüzgâr Kızı", "Demirtay", "Asi Yıldız", "Kara Şimşek", "Bozkurt Bey", "Sultan Nazlı", "Toros Aslanı", "Mavi Ruh", "Yağız Bey", "Kızıl Elma", "Deli Poyraz", "Ceylan Han", "Gökçe Tay", "Dağ Yeli", "Sarı Bulut", "Çelik Bilek", "Altın Toz", "Hilal Kız", "Akıncı Bey", "Nar Çiçeği"],
};

// İkinci el satış (oyun kuralı): bugünkü yeni fiyatın yüzdesi. At, ortaklık ve kuyumcu stoğu ayrı kurala bağlı.
export const RESALE = {
  groups: { Telefon: 0.6, Bilgisayar: 0.6, Oyun: 0.6, "Güzellik": 0.5, Saat: 0.9, "Çanta": 0.85, "Takı": 0.7, Yat: 0.85 },
  horse: { base: 0.7, per: [0.25, 0.10, 0.05], max: 5 },
  venture: 0.6,
  source: "İkinci el satış oranları oyun kuralıdır ve bugünkü yeni fiyatın yüzdesi olarak hesaplanır: telefon, bilgisayar ve oyun konsolu %60, saç şekillendirici %50, saat %90, çanta %85, takı %70, yat %85. Satış anında olur. Araçların galeri ve ilan kuralı ayrıdır.",
  horseSource: "At değeri oyun kuralıdır (Görkem 15 Ara): alış fiyatının %70'i; her birincilik +%25, her ikincilik +%10, her üçüncülük +%5 (alış fiyatı üzerinden); en fazla alış fiyatının 5 katı.",
  ventureSource: "Ortaklık hissesi sonuçtan önce arkadaşına geri satılırsa koyduğunun %60'ı hemen gelir (oyun kuralı).",
};

// Arkadaşların ortaklık teklifi: koyduğun para, süre sonunda sonuca göre katlanır ya da batar (oyun kuralı).
// p: olasılıklar (batar, başa baş, kâr, büyük kâr) · m: çarpanlar
export const VENTURE_RISK = {
  dusuk: { label: "düşük risk", p: [0.15, 0.35, 0.40, 0.10], m: [0.3, 1.1, 1.8, 3] },
  orta: { label: "orta risk", p: [0.30, 0.25, 0.30, 0.15], m: [0, 1, 2.2, 4.5] },
  yuksek: { label: "yüksek risk", p: [0.45, 0.15, 0.25, 0.15], m: [0, 1, 2.5, 6] },
};
export const VENTURE_SOURCE = "Ortaklık teklifleri, tutarlar, süreler ve sonuç olasılıkları oyun kuralıdır; gerçek bir girişimin getirisi değildir. Düşük risk: %15 batar (koyduğunun %30'u döner), %35 başa baş (%110), %40 kâr (1,8 kat), %10 büyük kâr (3 kat). Orta risk: %30 batar, %25 başa baş, %30 kâr (2,2 kat), %15 büyük kâr (4,5 kat). Yüksek risk: %45 batar, %15 başa baş, %25 kâr (2,5 kat), %15 büyük kâr (6 kat). Sonuç, teklifi kabul ettiğin gün senaryoya göre belirlenir.";

export const CHILD = { monthly: 12556, wait: 3, date: "Eylül 2026", source: "Evlat edinme başvurusu ücretsizdir; gerçekte süreç yaklaşık bir yıl sürer (Aile ve Sosyal Hizmetler Bakanlığı; kadimhukuk.com.tr), oyunda 3 gün (oyun kuralı). Aylık gider: İstanbul'da iki çocuğun 9 aylık temel eğitim gideri 223–229 bin TL (evrensel.net, 10 Eyl 2026); çocuk başına ≈12.556 TL/ay (oyun hesabı, yalnızca temel okul giderleri)." };
export const BUILD = { evM2: 180, evTL: 21050, evDays: 7 };
