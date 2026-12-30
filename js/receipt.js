// Talihli · yıl sonu fişi (1080×1920, hikâye boyutu)
import { JACKPOT } from "./data.js?v=202612301049";
const netStart = (s) => JACKPOT.value - (s.taxPaid || 0);
import { summary, topPurchases, fmtGameDate, fmtNum, fmtShort } from "./engine.js?v=202612301049";

const W = 1080, H = 1920;
// Palet: x/13 video dili
const PAPER = "#f3f3ee", INK = "#111214", MUTED = "#6f7178", MINT = "#2433ff", BG = "#2433ff", LEMON = "#d8ff3c", LIGHT = "#a9bcff";
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const SANS = '"Archivo", ui-sans-serif, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

function wide(ctx, on) { if ("fontStretch" in ctx) ctx.fontStretch = on ? "expanded" : "normal"; } // + "expanded" anahtar sözcüğü font tanımında
function flower(ctx, cx, cy, r, color, rot = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * Math.PI / 180;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, r * 0.44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function ring(ctx, cx, cy, r, w, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, r - w / 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

function tl(v) { return `${fmtNum(Math.round(v))} TL`; }

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 3 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

export function drawReceipt(canvas, s, market, siteHost) {
  const ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  const sum = summary(s, market);

  // arka plan: düz mavi + özgün şekiller
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  flower(ctx, W - 40, 90, 260, LIGHT, 0.3);
  ring(ctx, 70, H - 330, 150, 70, "#1a26d9");
  flower(ctx, W - 120, H - 300, 70, LEMON, 0.9);

  // kâğıt
  const px = 110, py = 150, pw = W - px * 2, ph = H - py - 170, zig = 22;
  ctx.save();
  ctx.shadowColor = "rgba(17,18,20,0.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.beginPath();
  ctx.moveTo(px, py);
  for (let x = px; x < px + pw; x += zig) { ctx.lineTo(x + zig / 2, py - zig / 2); ctx.lineTo(x + zig, py); }
  ctx.lineTo(px + pw, py + ph);
  for (let x = px + pw; x > px; x -= zig) { ctx.lineTo(x - zig / 2, py + ph + zig / 2); ctx.lineTo(x - zig, py + ph); }
  ctx.closePath();
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.restore();

  const L = px + 60, R = px + pw - 60;
  let y = py + 90;
  ctx.textBaseline = "alphabetic";

  // başlık
  ctx.fillStyle = INK; ctx.textAlign = "center";
  wide(ctx, true); ctx.font = `860 expanded 72px ${SANS}`;
  ctx.fillText("talihli", W / 2, y);
  wide(ctx, false);
  y += 46;
  ctx.font = `400 26px ${MONO}`; ctx.fillStyle = MUTED;
  ctx.fillText(`${fmtGameDate(0)} – ${fmtGameDate(s.day)}`, W / 2, y);
  y += 36;
  ctx.fillText(`Senaryo ${s.seed}`, W / 2, y);
  y += 40;
  dashed(ctx, L, R, y); y += 56;

  // açılış
  row(ctx, L, R, y, "BÜYÜK İKRAMİYE", tl(JACKPOT.value), { bold: true }); y += 50;
  if (s.taxPaid) { row(ctx, L, R, y, "Vergi (%20)", "−" + tl(s.taxPaid), { size: 28, color: MUTED }); y += 50; } else y += 14;

  // alınanlar
  ctx.textAlign = "left"; ctx.font = `600 24px ${MONO}`; ctx.fillStyle = MUTED;
  ctx.fillText("ALDIKLARIM", L, y); y += 44;
  const top = topPurchases(s, 9 - (s.taxPaid ? 1 : 0) - (sum.loaned > 0 ? 1 : 0) - (sum.borc > 0 ? 1 : 0));
  if (!top.length) {
    ctx.font = `400 28px ${MONO}`; ctx.fillStyle = MUTED;
    ctx.fillText("Hiçbir şey almadım.", L, y); y += 44;
  }
  for (const p of top) {
    const qty = p.qty > 1 ? `${fmtNum(p.qty)}× ` : "";
    row(ctx, L, R, y, qty + p.item.name, tl(p.tl), { size: 28 });
    y += 44;
  }
  const homes = Object.entries(s.homes);
  for (const [id, n] of homes.slice(0, 3)) {
    const name = id.startsWith("ev-") ? `${n > 1 ? n + "× " : ""}${labelHome(id)}` : id;
    row(ctx, L, R, y, name, "EVİM", { size: 28 }); y += 44;
  }
  y += 10; dashed(ctx, L, R, y); y += 56;

  // toplamlar
  row(ctx, L, R, y, "Harcadım", tl(sum.spend), { size: 30 }); y += 50;
  row(ctx, L, R, y, "İyilik yaptım", tl(sum.give), { size: 30, color: sum.give > 0 ? MINT : INK }); y += 50;
  if (sum.loaned > 0) { row(ctx, L, R, y, "Borç verdim (dönmedi)", tl(sum.loaned), { size: 30 }); y += 50; }
  row(ctx, L, R, y, "Evlerim", tl(sum.homesValue + sum.pending), { size: 30 }); y += 50;
  const other = (sum.vehiclesValue || 0) + (sum.bizValue || 0);
  if (other > 0) { row(ctx, L, R, y, sum.bizValue ? (sum.vehiclesValue ? "Araçlarım + işletmelerim" : "İşletmelerim") : "Araçlarım (ikinci el)", tl(other), { size: 30 }); y += 50; }
  row(ctx, L, R, y, "Birikimim", tl(sum.savingsValue), { size: 30 }); y += 50;
  row(ctx, L, R, y, "Kasada", tl(s.cash), { size: 30 }); y += 50;
  if (sum.borc > 0) { row(ctx, L, R, y, "Kredi borcum", "−" + tl(sum.borc), { size: 30 }); y += 50; }
  row(ctx, L, R, y, "Maaş ve yatırım gelirleri", tl(s.income.faiz + s.income.kira + (s.income.isletme || 0) + (s.income.maas || 0) + (s.income.yaris || 0) + (s.income.ortaklik || 0)), { size: 30 }); y += 30;
  dashed(ctx, L, R, y); y += 70;

  row(ctx, L, R, y, "TOPLAM SERVET", tl(sum.wealth), { bold: true, size: 38 }); y += 56;
  row(ctx, L, R, y, "Başlangıç fiyatlarıyla", tl(sum.realWealth), { size: 28, color: MUTED }); y += 70;

  // tek cümle
  const real = sum.realWealth / netStart(s) - 1;
  ctx.textAlign = "center"; ctx.fillStyle = INK; ctx.font = `800 34px ${SANS}`;
  const verdict = real >= 0
    ? `Enflasyona rağmen %${fmtNum(real * 100, 1)} büyüttüm.`
    : `Enflasyondan sonra %${fmtNum(-real * 100, 1)} eridi.`;
  ctx.fillText(verdict, W / 2, y); y += 50;
  const nb = Object.keys(s.badges || {}).length;
  const extra = [sum.give > 0 ? `${fmtShort(sum.give)} iyiliğe gitti.` : "", nb ? `${nb} rozet kazandım.` : ""].filter(Boolean).join(" ");
  if (extra) {
    ctx.font = `400 28px ${SANS}`; ctx.fillStyle = MUTED;
    ctx.fillText(extra, W / 2, y);
  }

  // dekoratif çizgiler (barkod değil)
  const by = py + ph - 170;
  let bx = L;
  const rnd = seedRand(s.seed);
  ctx.fillStyle = INK;
  while (bx < R) { const w = 2 + Math.floor(rnd() * 6); ctx.fillRect(bx, by, w, 70); bx += w + 3 + Math.floor(rnd() * 6); }
  ctx.textAlign = "center"; ctx.font = `400 22px ${MONO}`; ctx.fillStyle = MUTED;
  ctx.fillText("Bu bir simülasyondur. Gerçek para ve ödül yoktur.", W / 2, by + 112);

  // alt
  wide(ctx, true);
  ctx.fillStyle = PAPER; ctx.font = `860 expanded 52px ${SANS}`;
  ctx.fillText("sen olsan ne yapardın?", W / 2, H - 84);
  wide(ctx, false);
  ctx.fillStyle = LEMON; ctx.font = `700 30px ${MONO}`;
  ctx.fillText(siteHost, W / 2, H - 36);
}

function labelHome(id) {
  return { "ev-istanbul": "İstanbul'da ev", "ev-izmir": "İzmir'de ev", "ev-ankara": "Ankara'da ev" }[id] || "Ev";
}

function row(ctx, L, R, y, left, right, { bold = false, size = 30, color = INK } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 700 : 400} ${size}px ${MONO}`;
  ctx.textAlign = "right";
  ctx.fillText(right, R, y);
  const rw = ctx.measureText(right).width;
  ctx.textAlign = "left";
  ctx.fillText(fitText(ctx, left, R - L - rw - 30), L, y);
}

function dashed(ctx, L, R, y) {
  ctx.save(); ctx.strokeStyle = MUTED; ctx.setLineDash([10, 10]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); ctx.restore();
}

function seedRand(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
}

export function canvasToBlob(canvas) {
  return new Promise((res) => canvas.toBlob(res, "image/png"));
}
