// Talihli v2 · izometrik İstanbul: çizim, kamera, dokunma ve hareket
import {
  W, H, TW, TH, WATER, PROM, BRIDGE_J, SLOTS, HOME_PARCELS, PLACE_AT, PLACES, HOME_SPRITE, TREES, LAMPS, DISTRICTS, SEGS,
  BENCHES, FLOWERS, STOPS, KIZ_KULESI, GULET_AT, PIER_B, ISLAND, ISLAND_PIER, tileType, isRoad,
} from "./city.js?v=202612301049";
import { ITEMS } from "./data.js?v=202612301049";

const ASSET_V = "?v=202612301049"; // tools/stamp.mjs yayında "?v=<sürüm>" yazar
// Çizim kalitesi: dokunmatik cihazda daha düşük çözünürlük ve orta yumuşatma (kasmayı azaltır).
// Deneme için localStorage "talihli.perf" = {"dpr":2,"q":"high","fps":60}
export const PERF = (() => {
  let o = {};
  try { o = JSON.parse(localStorage.getItem("talihli.perf") || "{}"); } catch (e) { /* yok */ }
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  return { dpr: o.dpr ?? (coarse ? 1.5 : 2), q: o.q ?? (coarse ? "low" : "high"), fps: o.fps ?? (coarse ? 30 : 60) };
})();
const HW = TW / 2, HH = TH / 2;
export const iso = (i, j) => ({ x: (i - j) * HW, y: (i + j) * HH });
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const C = { bg: "#16181d", limon: "#d8ff3c", mavi: "#2430ff", koyu: "#111214", kagit: "#f3efe6", walk: "#cfc8b8" };
const LOOKS = ["hatchback", "sedan", "suv", "elektrik", "limuzin", "coupe"];
// Ölçüler (dünya pikseli; bir karo 64×32)
const CAR_S = 0.15;
const PERSON_H = 15, AVATAR_H = 17.5;
const TREE_H = { cinar: 34, selvi: 38, fistik: 33, palmiye: 31 };

function hash(n) { let h = n | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function strHash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- Görseller ----------
// Görseller önce ücretsiz CDN'den (Cloudflare Pages) gelir; açılmazsa sitenin kendisinden.
// Adresi js/boot.js yoklayıp window.TALIHLI_CDN'e yazar (boşsa CDN yok).
async function loadSprites(local) {
  const cdn = window.TALIHLI_CDN ? `${window.TALIHLI_CDN}/${local}` : "";
  const base = cdn || local;
  const getMeta = (b) => fetch(`${b}sprites.json${ASSET_V}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const meta = await getMeta(base).catch(() => getMeta(local));
  const out = {};
  const names = [...Object.keys(meta), "doku-cim", "doku-asfalt", "doku-parke", "doku-deniz"];
  await Promise.all(names.map(async (name) => {
    const open = async (b) => { const im = new Image(); im.crossOrigin = "anonymous"; im.src = `${b}${name}.webp${ASSET_V}`; await im.decode(); return im; };
    let img;
    try { img = await open(base); } catch { if (!cdn) return; try { img = await open(local); } catch { return; } }
    const m = meta[name] || { w: img.naturalWidth, h: img.naturalHeight };
    if (!meta[name]) { out[name] = { img, meta: m, tex: true }; return; }
    const lv = [img];
    let prev = img;
    for (let k = 1; k <= 2; k++) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(m.w / 2 ** k)); c.height = Math.max(1, Math.round(m.h / 2 ** k));
      const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
      g.drawImage(prev, 0, 0, c.width, c.height);
      lv.push(c); prev = c;
    }
    const half = lv[1];
    const a = half.getContext("2d").getImageData(0, 0, half.width, half.height).data;
    const mask = new Uint8Array(half.width * half.height);
    for (let p = 0; p < mask.length; p++) mask[p] = a[p * 4 + 3] > 60 ? 1 : 0;
    // gece: duvar bölgesinden pencere noktaları
    const lights = [];
    for (let k = 0; k < 600 && lights.length < 10; k++) {
      const x = Math.floor(hash(strHash(name) + k * 31) * half.width), y = Math.floor((0.38 + hash(strHash(name) + k * 57) * 0.45) * half.height);
      if (mask[y * half.width + x]) lights.push({ x: x * 2, y: y * 2 });
    }
    if (typeof createImageBitmap === "function") {
      try { for (let k = 0; k < lv.length; k++) lv[k] = await createImageBitmap(lv[k]); } catch (e) { /* tarayıcı desteklemiyorsa tuval kalır */ }
    }
    out[name] = { img, lv, meta: m, mask, mw: half.width, mh: half.height, lights };
  }));
  return out;
}

// ---------- Ana nesne ----------
export function createCity({ canvas, getState, onPick, onHover, hudTarget, base = "img/iso/" }) {
  const ctx = canvas.getContext("2d");
  let SPR = {};
  let ground = null, groundScale = 1;
  let groundCache = null, groundKey = "", prevKey = "";
  const dragging = () => !!(drag && drag.moved);
  let vw = 0, vh = 0, dpr = 1;
  const cam = { x: 0, y: 0, z: 1, tx: null };
  let zMin = 0.3, zMax = 2.4;
  let t = 0;
  let nightNow = 0;
  let hover = null, selected = null;
  let drawn = [];
  const agents = { npc: [], walkers: [], prom: [], owned: new Map(), boats: [], fx: [], flyers: [], transit: [], queue: [] };
  let lastHour = -1;
  let ready = false;
  const minX = -H * HW, maxX = W * HW, minY = 0, maxY = (W + H) * HH;

  // ---------- Yol ağı ----------
  const ROAD = new Set();
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (isRoad(tileType(i, j))) ROAD.add(i * 100 + j);
  function bfs(from, to) {
    const start = from.i * 100 + from.j, goal = to.i * 100 + to.j;
    if (!ROAD.has(start) || !ROAD.has(goal)) return null;
    const prev = new Map([[start, -1]]);
    const q = [start];
    for (let h = 0; h < q.length; h++) {
      const c = q[h];
      if (c === goal) break;
      const ci = Math.floor(c / 100), cj = c % 100;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = (ci + di) * 100 + cj + dj;
        if (ROAD.has(n) && !prev.has(n)) { prev.set(n, c); q.push(n); }
      }
    }
    if (!prev.has(goal)) return null;
    const path = [];
    for (let c = goal; c !== -1; c = prev.get(c)) path.push({ i: Math.floor(c / 100), j: c % 100 });
    return path.reverse();
  }
  const roadList = [...ROAD].map((c) => ({ i: Math.floor(c / 100), j: c % 100 }));
  const edgeRoads = roadList.filter((r) => r.i === 0 || r.j === 0 || r.i === W - 1 || r.j === WATER.seaJ - 1);
  const randRoad = () => roadList[Math.floor(Math.random() * roadList.length)];

  // ---------- Boyut ve kamera ----------
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(PERF.dpr, window.devicePixelRatio || 1);
    vw = r.width; vh = r.height;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    zMin = Math.min(vw / (maxX - minX + 160), vh / (maxY - minY + 160));
    if (!cam.init) {
      cam.init = true;
      cam.z = clamp(vw < 640 ? 0.6 : 0.8, zMin, zMax);
      const c = iso(21, 31); cam.x = c.x; cam.y = c.y;
    }
    cam.z = clamp(cam.z, zMin, zMax);
    clampCam();
    const want = vw * dpr > 1400 ? 1.5 : 1;
    if (ready && (!ground || want !== groundScale)) { groundScale = want; ground = buildGround(groundScale); }
    else groundScale = want;
  }
  function clampCam() {
    const mx = (vw / 2) / cam.z, my = (vh / 2) / cam.z;
    const x0 = minX + mx - 100, x1 = maxX - mx + 100, y0 = minY + my - 140, y1 = maxY - my + 120;
    cam.x = x0 > x1 ? (minX + maxX) / 2 : clamp(cam.x, x0, x1);
    cam.y = y0 > y1 ? (minY + maxY) / 2 : clamp(cam.y, y0, y1);
  }
  const toScreen = (wx, wy) => ({ x: (wx - cam.x) * cam.z + vw / 2, y: (wy - cam.y) * cam.z + vh / 2 });
  const toWorld = (sx, sy) => ({ x: (sx - vw / 2) / cam.z + cam.x, y: (sy - vh / 2) / cam.z + cam.y });

  // ---------- Zemin (dokular, bir kez çizilir) ----------
  function buildGround(scale) {
    const pad = 70;
    const c = document.createElement("canvas");
    c.width = Math.ceil((maxX - minX + pad * 2) * scale); c.height = Math.ceil((maxY - minY + pad * 2) * scale);
    const g = c.getContext("2d");
    const base = [scale, 0, 0, scale, (-minX + pad) * scale, pad * scale];
    // karo uzayı → dünya: x = (i-j)·HW, y = (i+j)·HH
    const tile = () => { g.setTransform(...base); g.transform(HW, HH, -HW, HH, 0, 0); };
    const pat = (name, tiles, fallback) => {
      const sp = SPR[name];
      if (!sp) return fallback;
      const p = g.createPattern(sp.img, "repeat");
      p.setTransform(new DOMMatrix().scale(tiles / sp.img.naturalWidth));
      return p;
    };
    const P = { grass: pat("doku-cim", 3, "#7fa65a"), road: pat("doku-asfalt", 2, "#55585f"), walk: pat("doku-parke", 1.2, C.walk), water: pat("doku-deniz", 4, "#2f6f78") };
    tile();
    // deniz her yerde, kara üstüne
    g.fillStyle = P.water; g.fillRect(-4, -4, W + 8, H + 8);
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
      const tt = tileType(i, j);
      if (tt === "water" || tt === "bridge" || tt === "void") continue;
      g.fillStyle = tt === "grass" ? P.grass : tt === "prom" ? P.walk : P.road;
      g.fillRect(i - 0.01, j - 0.01, 1.02, 1.02);
    }
    // parsel zeminleri biraz açık
    g.fillStyle = "rgba(255,250,235,0.07)";
    for (const s of SLOTS) if (!s.water) g.fillRect(s.i, s.j, 2, 2);
    // kaldırımlar ve yol çizgileri
    const walkW = 0.15;
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
      const tt = tileType(i, j);
      if (!(tt === "roadc" || tt === "roadr" || tt === "cross" || tt === "road")) continue;
      const nb = (a, b) => isRoad(tileType(a, b));
      g.fillStyle = P.walk;
      if (!nb(i - 1, j)) g.fillRect(i, j, walkW, 1);
      if (!nb(i + 1, j)) g.fillRect(i + 1 - walkW, j, walkW, 1);
      if (!nb(i, j - 1)) g.fillRect(i, j, 1, walkW);
      if (!nb(i, j + 1)) g.fillRect(i, j + 1 - walkW, 1, walkW);
      g.fillStyle = "rgba(0,0,0,0.18)";
      if (!nb(i - 1, j)) g.fillRect(i + walkW, j, 0.025, 1);
      if (!nb(i + 1, j)) g.fillRect(i + 1 - walkW - 0.025, j, 0.025, 1);
      if (!nb(i, j - 1)) g.fillRect(i, j + walkW, 1, 0.025);
      if (!nb(i, j + 1)) g.fillRect(i, j + 1 - walkW - 0.025, 1, 0.025);
      g.fillStyle = "rgba(245,240,225,0.8)";
      if (tt === "roadc") g.fillRect(i + 0.485, j + 0.3, 0.03, 0.4);
      if (tt === "roadr" || tt === "road") g.fillRect(i + 0.3, j + 0.485, 0.4, 0.03);
      if (tt === "cross") {
        g.fillStyle = "rgba(245,240,225,0.6)";
        for (let k = 0; k < 5; k++) g.fillRect(i + 0.2 + k * 0.13, j + 0.04, 0.07, 0.13);
        for (let k = 0; k < 5; k++) g.fillRect(i + 0.04, j + 0.2 + k * 0.13, 0.13, 0.07);
      }
    }
    // kıyı köpüğü
    g.fillStyle = "rgba(230,245,250,0.55)";
    for (let j = 0; j < WATER.seaJ; j++) {
      if (j === BRIDGE_J) continue;
      g.fillRect(WATER.i0, j, 0.06, 1); g.fillRect(WATER.i1 + 1 - 0.06, j, 0.06, 1);
    }
    for (let i = 0; i < W; i++) if (i < WATER.i0 || i > WATER.i1) g.fillRect(i, WATER.seaJ, 1, 0.06);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { canvas: c, pad, scale };
  }

  // ---------- Sprite çizimi ----------
  function spriteLevel(eff) { return eff < 0.3 ? 2 : eff < 0.62 ? 1 : 0; }
  // Genel: sprite'ın (ax, ay) noktasını dünyadaki (wx, wy) noktasına oturtur
  function drawImg(name, wx, wy, s, opt = {}) {
    const sp = SPR[name];
    if (!sp || !sp.lv) return null;
    const ax = opt.ax ?? sp.meta.bx, ay = opt.ay ?? sp.meta.by;
    const lvl = spriteLevel(s * cam.z * dpr);
    const k = 2 ** lvl;
    const m = opt.mirror ? -1 : 1;
    ctx.save();
    ctx.translate(wx, wy - (opt.dz || 0));
    ctx.scale(m * s * k, s * k);
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
    ctx.drawImage(sp.lv[lvl], -ax / k, -ay / k);
    ctx.restore();
    return { name, s, bx: wx, by: wy - (opt.dz || 0), m, sp, ax, ay };
  }
  // Parselli sprite: w×w alanın alt köşesine sprite'ın alt köşesi
  function drawParcel(name, i, j, w, opt = {}) {
    const sp = SPR[name];
    if (!sp || !sp.lv) return null;
    const b = iso(i + w, j + w);
    return drawImg(name, b.x, b.y, (w * HW) / sp.meta.hw, opt);
  }
  function hitSprite(d, wx, wy) {
    const sp = d.sp;
    if (!sp) return false;
    const lx = ((wx - d.bx) / (d.m * d.s) + d.ax) / 2, ly = ((wy - d.by) / d.s + d.ay) / 2;
    const x = Math.floor(lx), y = Math.floor(ly);
    if (x < 0 || y < 0 || x >= sp.mw || y >= sp.mh) return false;
    return sp.mask[y * sp.mw + x] === 1;
  }
  // Arsa: toprak zemin, kazıklar ve tabela (görsel gelene kadar çizimle)
  function drawLot(s, owned) {
    const a = iso(s.i + 0.15, s.j + 0.15), b = iso(s.i + 1.85, s.j + 0.15), c = iso(s.i + 1.85, s.j + 1.85), d = iso(s.i + 0.15, s.j + 1.85);
    poly([a, b, c, d]); ctx.fillStyle = owned ? "#a8865a" : "#9c8a6c"; ctx.fill();
    ctx.strokeStyle = owned ? C.limon : "rgba(243,239,230,0.7)"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    const p = iso(s.i + 1.6, s.j + 1.0);
    ctx.fillStyle = "#5b4630"; ctx.fillRect(p.x - 0.8, p.y - 18, 1.6, 18);
    ctx.fillStyle = owned ? C.limon : C.kagit; ctx.fillRect(p.x - 8, p.y - 22, 16, 9);
    const m = iso(s.i + 2, s.j + 2);
    return { name: "arsa", s: 1, bx: m.x, by: m.y, m: 1, sp: null, ax: 0, ay: 40 };
  }
  // Gizli yapılar (okul, hastane) yalnızca yaptırınca görünür; inşaat sürerken yarı saydam
  function placeVisible(S, ref) {
    const pl = PLACES[ref];
    if (!pl || !pl.hidden) return true;
    const b = S && (S.builds || []).find((x) => x.kind === ref);
    return !b ? false : b.finished ? true : "insaat";
  }
  // 1 Ocak 2027 cuma: hafta içi 09–18 arası avatar iş yerinde
  const atWorkNow = (S, hour) => { if (!S || !S.job || !S.job.employed || S.finished) return false; const wd = (5 + S.day) % 7; return wd >= 1 && wd <= 5 && hour >= 9 && hour < 18; };
  let yatTop = null;
  const toScreenW = (x, y) => ({ x, y });
  const byH = (name, h) => { const sp = SPR[name]; return sp ? h / sp.meta.by : 0; };
  const byW = (name, w) => { const sp = SPR[name]; return sp ? w / sp.meta.w : 0; };

  function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y); ctx.closePath(); }
  function inPoly(pts, x, y) {
    let inside = false;
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      if ((pts[a].y > y) !== (pts[b].y > y) && x < ((pts[b].x - pts[a].x) * (y - pts[a].y)) / (pts[b].y - pts[a].y) + pts[a].x) inside = !inside;
    }
    return inside;
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function shadow(x, y, rx, ry, a = 0.22) { const p = iso(x, y); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  // ---------- Hareketli nesneler ----------
  // yön → sprite: +i ön, +j ön (ayna), −j arka, −i arka (ayna)
  function dirSprite(prefix, d) {
    if (d.i > 0) return { name: `${prefix}-on`, mirror: false };
    if (d.j > 0) return { name: `${prefix}-on`, mirror: true };
    if (d.j < 0) return { name: `${prefix}-arka`, mirror: false };
    return { name: `${prefix}-arka`, mirror: true };
  }
  function drawCar(a) {
    const look = LOOKS.includes(a.look) ? a.look : "sedan";
    const ds = dirSprite(`car-${look}`, a.dir);
    const sp = SPR[ds.name];
    if (!sp) return;
    const p = iso(a.x, a.y);
    drawImg(ds.name, p.x, p.y, CAR_S, { mirror: ds.mirror, ax: sp.meta.w * 0.5, ay: sp.meta.h * 0.68, alpha: a.alpha, dz: a.dz });
  }
  function drawPerson(a) {
    const ds = a.standing ? { name: `${a.sprite}-on`, mirror: false } : dirSprite(a.sprite, { i: 0, j: Math.sign(a.v) || 1 });
    const sp = SPR[ds.name];
    if (!sp) return;
    const p = iso(a.x, a.y);
    const bob = a.standing ? 0 : Math.abs(Math.sin(a.phase)) * 0.9;
    if (a.ring) {
      ctx.strokeStyle = C.limon; ctx.lineWidth = 1.6 / cam.z + 0.8;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 8, 4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 3.6, 1.7, 0, 0, Math.PI * 2); ctx.fill();
    drawImg(ds.name, p.x, p.y - bob, byH(ds.name, a.h || PERSON_H), { mirror: ds.mirror });
  }

  // ---------- Durumdan görünüme ----------
  function homeStatus(S) {
    const st = new Map();
    let main = null;
    if (!S) return { st, main };
    const arsaList = HOME_PARCELS["arsa-beykoz"] || [];
    for (const idx of (S.plots && S.plots["arsa-beykoz"]) || []) if (arsaList[idx]) st.set(arsaList[idx], { status: "arsa", id: "arsa-beykoz", idx, extra: 0 });
    for (const b of S.builds || []) if (b.kind === "ev" && !b.finished && arsaList[b.idx]) st.set(arsaList[b.idx], { status: "insaat", id: "ev-dik-beykoz", idx: b.idx, extra: 0, left: b.done - S.day, k: (S.day - b.start) / Math.max(1, b.done - b.start) });
    for (const [id, list] of Object.entries(HOME_PARCELS)) {
      if (id === "arsa-beykoz") continue;
      const owned = (S.plots && S.plots[id]) || [];
      const lv = (S.live && S.live[id]) || 0;
      const n = (S.homes && S.homes[id]) || 0;
      owned.forEach((idx, k) => {
        const p = list[idx];
        if (!p) return;
        st.set(p, { status: k < lv ? "live" : "rent", id, idx, extra: k === owned.length - 1 ? Math.max(0, n - owned.length) : 0 });
      });
      if (S.mainHome === id && lv > 0 && list[owned[0]]) main = list[owned[0]];
    }
    if (!main) for (const [p, v] of st) if (v.status === "live") { main = p; break; }
    return { st, main };
  }
  function garageParcel(S, itemId) {
    if (!itemId || !S) return null;
    const list = HOME_PARCELS[itemId], owned = S.plots && S.plots[itemId];
    if (!list || !owned || !owned.length || !(S.live[itemId] > 0)) return null;
    const p = list[owned[0]];
    return p && !p.island ? p : null;
  }

  // ---------- Ajanlar ----------
  function makeDriver(look) {
    const a = { x: 0, y: 0, bx: 0, by: 0, dir: { i: 0, j: 1 }, path: null, k: 0, speed: 1.9 + Math.random() * 0.4, look, lane: 0.2 };
    return a;
  }
  function placeAt(a, r) { a.bx = r.i + 0.5; a.by = r.j + 0.5; a.x = a.bx; a.y = a.by; }
  function stepAlong(a, dt) {
    if (!a.path || a.k >= a.path.length - 1) return true;
    let rem = a.speed * dt;
    while (rem > 0 && a.k < a.path.length - 1) {
      const n = a.path[a.k + 1];
      const tx = n.i + 0.5, ty = n.j + 0.5;
      const dx = tx - a.bx, dy = ty - a.by;
      const d = Math.hypot(dx, dy);
      if (d > 0.0001) a.dir = { i: Math.round(dx / d), j: Math.round(dy / d) };
      if (d <= rem) { a.bx = tx; a.by = ty; a.k++; rem -= d; }
      else { a.bx += (dx / d) * rem; a.by += (dy / d) * rem; rem = 0; }
    }
    a.dz = Math.floor(a.by) === BRIDGE_J ? deckZ(a.bx) : 0;
    a.x = a.bx + -a.dir.j * a.lane; a.y = a.by + a.dir.i * a.lane;
    return a.k >= a.path.length - 1;
  }
  let carList = [];
  function carAhead(a) {
    const di = a.dir.i, dj = a.dir.j;
    for (const b of carList) {
      if (b === a || b.heli || b.state === "home" || b.state === "spawn" || b.state === "parked") continue;
      if (b.dir.i !== di || b.dir.j !== dj) continue;
      if (Math.abs(b.x - a.x) > 0.8 || Math.abs(b.y - a.y) > 0.8) continue;
      const along = (b.x - a.x) * di + (b.y - a.y) * dj;
      const side = Math.abs((b.x - a.x) * dj - (b.y - a.y) * di);
      if (along > 0.05 && along < 0.75 && side < 0.2) return true;
    }
    return false;
  }
  function retarget(a) {
    const from = { i: Math.floor(a.bx), j: Math.floor(a.by) };
    for (let tries = 0; tries < 6; tries++) {
      const p = bfs(from, randRoad());
      if (p && p.length > 4) { a.path = p; a.k = 0; return; }
    }
  }

  function syncOwned(S) {
    if (!S) return;
    const seen = new Set();
    const byHome = new Map();
    S.cars.forEach((c) => {
      const it = ITEM[c.id];
      if (!it) return;
      seen.add(c);
      let a = agents.owned.get(c);
      const heli = it.look === "helikopter";
      if (!a) {
        a = makeDriver(it.look);
        a.car = c; a.heli = heli;
        a.state = agents.loaded ? "spawn" : "home";
        agents.owned.set(c, a);
      }
      const gp = garageParcel(S, c.at);
      if (a.gp !== gp) { a.gp = gp; if (["home", "parked", "street"].includes(a.state)) a.state = agents.loaded ? "spawn" : "home"; }
      if (gp && !heli) { const l = byHome.get(gp) || []; l.push(a); byHome.set(gp, l); }
    });
    for (const [c] of agents.owned) if (!seen.has(c)) agents.owned.delete(c);
    let street = 0;
    for (const a of agents.owned.values()) if (!a.gp && !a.heli) a.slot = street++;
    for (const [, list] of byHome) list.forEach((a, k) => { a.slot = k; });
  }
  function updateOwned(dt, hour) {
    for (const a of agents.owned.values()) {
      if (a.heli) continue;
      const gp = a.gp;
      if (!gp) {
        if (a.state !== "street") { a.state = "street"; a.bx = 18.22; a.by = 29.5 - (a.slot || 0) * 0.8; a.dir = { i: 0, j: 1 }; a.lane = 0; a.x = a.bx; a.y = a.by; a.alpha = 1; a.dz = 0; }
        continue;
      }
      const front = { i: gp.garage.i + 1, j: gp.garage.j };
      const parkSpot = (k) => ({ x: front.i + 0.24, y: gp.j + 0.4 + (k - 2) * 0.82 });
      if (a.state === "spawn") {
        let best = null;
        for (const e of edgeRoads) { const p = bfs(e, front); if (p && (!best || Math.abs(p.length - 14) < Math.abs(best.length - 14))) best = p; }
        if (best) { a.path = best; a.k = 0; placeAt(a, best[0]); a.state = "arriving"; a.alpha = 1; } else a.state = "home";
      } else if (a.state === "arriving" || a.state === "returning") {
        if (stepAlong(a, dt)) {
          if (a.slot >= 2) { const s = parkSpot(a.slot); a.x = a.bx = s.x; a.y = a.by = s.y; a.dir = { i: 0, j: 1 }; a.state = "parked"; a.dz = 0; }
          else { a.state = "entering"; a.ex = 0; }
        }
      } else if (a.state === "entering") {
        a.ex += dt * 0.85;
        a.dir = { i: -1, j: 0 }; a.dz = 0;
        a.x = lerp(front.i + 0.5, gp.garage.i + 0.5, Math.min(1, a.ex)); a.y = gp.garage.j + 0.5;
        a.alpha = clamp(1 - (a.ex - 0.6) / 0.35, 0, 1);
        gp.doorOpen = 1.0;
        if (a.ex >= 1) { a.state = "home"; a.alpha = 1; a.homeAt = t; }
      } else if (a.state === "leaving") {
        a.ex += dt * 0.85;
        a.dir = { i: 1, j: 0 }; a.dz = 0;
        a.x = lerp(gp.garage.i + 0.5, front.i + 0.5, Math.min(1, a.ex)); a.y = gp.garage.j + 0.5;
        a.alpha = clamp((a.ex - 0.05) / 0.35, 0, 1);
        gp.doorOpen = 1.0;
        if (a.ex >= 1) { a.alpha = 1; a.bx = front.i + 0.5; a.by = front.j + 0.5; a.state = "out"; a.trips = 2 + Math.floor(Math.random() * 2); a.path = null; }
      } else if (a.state === "out") {
        if (!a.path || stepAlong(a, dt)) {
          if (a.trips-- > 0) retarget(a);
          else { const p = bfs({ i: Math.floor(a.bx), j: Math.floor(a.by) }, front); if (p) { a.path = p; a.k = 0; a.state = "returning"; } else a.state = "home"; }
        }
      } else if (a.state === "home" && a.slot >= 2) {
        const s = parkSpot(a.slot); a.x = a.bx = s.x; a.y = a.by = s.y; a.dir = { i: 0, j: 1 }; a.state = "parked";
      }
    }
    const h = Math.floor(hour);
    if (h !== lastHour) {
      lastHour = h;
      if (h === 8 || h === 14) {
        const all = [...agents.owned.values()];
        const home = all.filter((a) => a.state === "home" && a.gp && !a.heli && a.slot < 2 && t - (a.homeAt || 0) > 4);
        if (home.length && !all.some((a) => a.state === "out" || a.state === "leaving")) {
          const a = home[Math.floor(Math.random() * home.length)];
          a.state = "leaving"; a.ex = 0;
        }
      }
    }
  }
  const walker = (x, y, y0, y1) => ({ x, y, y0, y1, v: (Math.random() < 0.5 ? -1 : 1) * (0.32 + Math.random() * 0.22), sprite: `yaya${1 + Math.floor(Math.random() * 8)}`, phase: Math.random() * 6 });
  function syncWalkers(st) {
    const want = new Set();
    for (const [p, v] of st) if (v.status === "rent") want.add(p);
    agents.walkers = agents.walkers.filter((w) => want.has(w.parcel));
    for (const p of want) {
      const have = agents.walkers.filter((w) => w.parcel === p).length;
      for (let k = have; k < 3; k++) {
        const x = p.annex ? PROM.A + 0.3 + Math.random() * 0.4 : p.i + 2 + (k % 2 ? 0.08 : 0.92);
        const w = walker(x, p.j - 0.5 + Math.random() * 3, p.j - 1.3, p.j + 3.3);
        w.parcel = p;
        agents.walkers.push(w);
      }
    }
  }
  function initAmbient() {
    agents.npc = [];
    for (let k = 0; k < 16; k++) {
      const a = makeDriver(LOOKS[k % LOOKS.length]);
      placeAt(a, randRoad());
      agents.npc.push(a);
    }
    const segs = { A: [[0.2, 14.6], [18.6, 22.6], [23.4, 32.8], [36.4, 38.8]], B: [[0.2, 22.6], [23.4, 33.6], [35.6, 38.8]] };
    agents.prom = [];
    for (let k = 0; k < 18; k++) {
      const side = k % 2 ? "A" : "B";
      const sg = segs[side][Math.floor(Math.random() * segs[side].length)];
      agents.prom.push(walker((side === "A" ? PROM.A : PROM.B) + 0.25 + Math.random() * 0.5, lerp(sg[0], sg[1], Math.random()), sg[0], sg[1]));
    }
    // vapurlar: biri Boğaz'dan güneye iner, biri Beşiktaş'tan Kadıköy'e geçer
    agents.boats = [{ kind: "down", x: 22.6, y: -3, v: 0.5 }, { kind: "cross", x: 21.3, y: 34.9, v: 0.32, wait: 0 }];
    agents.transit = [
      { kind: "otobus", x: 0.5, y: 15.5, v: 1.3, x0: 0.5, x1: 18.2 },
      { kind: "tramvay", x: 27.5, y: 31.5, v: 0.8, x0: 27.5, x1: 45 },
    ];
  }

  // ---------- Kare ----------
  const hourOf = (frac) => (7 + frac * 24) % 24;
  function nightOf(h) {
    if (h >= 7 && h <= 18) return 0;
    if (h > 18 && h < 21) return ((h - 18) / 3) * 0.5;
    if (h >= 21 || h < 5) return 0.5;
    return (1 - (h - 5) / 2) * 0.5;
  }
  const DECK = 26;
  // Köprü tabliyesinin yüksekliği i boyunca: rıhtımda 0'dan başlar, ilk su karesinde tam yüksekliğe çıkar, karşıda iner.
  // Kenar değerleri arasında doğrusal geçiş; arabalar ve tabliye aynı profili kullanır, böylece arabalar zıplamaz.
  const BRIDGE_EDGES = (() => {
    const e = new Map();
    e.set(PROM.A, 0); e.set(WATER.i0, DECK * 0.55);
    for (let i = WATER.i0 + 1; i <= WATER.i1; i++) e.set(i, DECK);
    e.set(PROM.B, DECK * 0.55); e.set(PROM.B + 1, 0);
    return e;
  })();
  function deckZ(x) {
    if (x <= PROM.A || x >= PROM.B + 1) return 0;
    const i = Math.floor(x), f = x - i;
    const a = BRIDGE_EDGES.get(i) ?? 0, b = BRIDGE_EDGES.get(i + 1) ?? 0;
    return a + (b - a) * f;
  }
  // Kuleler rampalarda değil, tabliyenin düz kısmında ve suyun içinde; köprünün ortasına göre simetrik
  const TOWERS = [WATER.i0 + 1.45, WATER.i1 - 0.45];
  const TOWER_H = 96;

  function frame(dt, frac) {
    if (!vw) resize();
    if (!vw) return;
    t += dt / 1000;
    const sec = Math.min(0.1, dt / 1000);
    const S = getState();
    if (cam.tx) {
      const k = reduced() ? 1 : 1 - Math.pow(0.002, sec);
      cam.x = lerp(cam.x, cam.tx.x, k); cam.y = lerp(cam.y, cam.tx.y, k); cam.z = lerp(cam.z, cam.tx.z, k);
      if (Math.hypot(cam.x - cam.tx.x, cam.y - cam.tx.y) < 0.6 && Math.abs(cam.z - cam.tx.z) < 0.003) cam.tx = null;
      clampCam();
    }
    const hour = hourOf(frac || 0);
    const night = nightOf(hour);
    nightNow = night;
    const { st, main } = homeStatus(S);
    if (ready) {
      if (!agents.npc.length) initAmbient();
      syncOwned(S);
      agents.loaded = true;
      syncWalkers(st);
      updateOwned(sec, hour);
      carList = agents.npc.concat([...agents.owned.values()]);
      for (const a of agents.npc) {
        // takip mesafesi: aynı şeritte önündeki araca 0,75 kareden fazla yaklaşma (en fazla 2,5 sn bekle, kilitlenmesin)
        const blocked = carAhead(a);
        a.wait = blocked ? (a.wait || 0) + sec : 0;
        if (blocked && a.wait < 2.5) continue;
        if (!a.path || stepAlong(a, sec)) retarget(a);
      }
      for (const w of [...agents.walkers, ...agents.prom, ...agents.queue]) {
        if (w.still) continue;
        w.y += w.v * sec; w.phase += sec * 8;
        if (w.y < w.y0) { w.y = w.y0; w.v = Math.abs(w.v); } if (w.y > w.y1) { w.y = w.y1; w.v = -Math.abs(w.v); }
      }
      for (const b of agents.boats) {
        if (b.kind === "down") { b.y += b.v * sec; if (b.y > 44) b.y = -3; }
        else { if (b.wait > 0) b.wait -= sec; else { b.x += b.v * sec; if (b.x > 24.6) { b.x = 21.3; b.wait = 6; } } }
      }
      for (const tr of agents.transit) { tr.x += tr.v * sec; if (tr.x > tr.x1) tr.x = tr.x0; }
    }

    const camT = [dpr * cam.z, 0, 0, dpr * cam.z, dpr * (vw / 2 - cam.x * cam.z), dpr * (vh / 2 - cam.y * cam.z)];
    const key = ground ? `${canvas.width}x${canvas.height}:${camT.map((v) => v.toFixed(2)).join(",")}:${groundScale}` : "";
    if (ground && !cam.tx && key === groundKey && groundCache) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(groundCache, 0, 0);
    } else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, vw, vh);
      ctx.setTransform(...camT);
      ctx.imageSmoothingQuality = PERF.q;
      if (ground) ctx.drawImage(ground.canvas, minX - ground.pad, minY - ground.pad, ground.canvas.width / ground.scale, ground.canvas.height / ground.scale);
      // kamera durgunsa zemini sakla
      if (ground && !cam.tx && !dragging() && key === prevKey) {
        if (!groundCache || groundCache.width !== canvas.width || groundCache.height !== canvas.height) { groundCache = document.createElement("canvas"); groundCache.width = canvas.width; groundCache.height = canvas.height; }
        const gc = groundCache.getContext("2d");
        gc.setTransform(1, 0, 0, 1, 0, 0); gc.clearRect(0, 0, groundCache.width, groundCache.height);
        gc.drawImage(canvas, 0, 0);
        groundKey = key;
      } else groundKey = "";
    }
    prevKey = key;
    ctx.setTransform(...camT);
    ctx.imageSmoothingQuality = PERF.q;
    if (!ready) { drawn = []; drawOverlay(S, st, main, night); return; }
    drawWater();

    const w0 = toWorld(-140, -260), w1 = toWorld(vw + 140, vh + 260);
    const vis = (x, y) => { const p = iso(x, y); return p.x > w0.x && p.x < w1.x && p.y > w0.y && p.y < w1.y; };
    const list = [];
    const pads = new Set();
    if (S) for (const c of S.cars) { const it = ITEM[c.id]; if (it && it.look === "helikopter") { const gp = garageParcel(S, c.at); if (gp && gp.pad) pads.add(gp); } }
    for (const s of SLOTS) {
      if (!vis(s.i + 1, s.j + 1) && !vis(s.i, s.j) && !vis(s.i + 2, s.j + 2)) continue;
      const info = s.kind === "home" ? st.get(s) : null;
      list.push({ d: s.water ? s.i + s.j + 1 : s.i + s.j + 2.8, kind: "slot", s, info });
      if (s.kind === "home" && info && info.status === "live" && !s.island) list.push({ d: s.garage.i + s.garage.j + 1.3, kind: "garage", s });
      if (pads.has(s)) { list.push({ d: s.pad.i + s.pad.j + 1.2, kind: "pad", s }); list.push({ d: s.pad.i + s.pad.j + 2.2, kind: "heli", s }); }
    }
    for (const tr of TREES) {
      if (!vis(tr.x, tr.y)) continue;
      let skip = false;
      for (const p of pads) if (tr.x >= p.pad.i && tr.x < p.pad.i + 2 && tr.y >= p.pad.j && tr.y < p.pad.j + 2) skip = true;
      if (!skip) list.push({ d: tr.x + tr.y, kind: "tree", o: tr });
    }
    for (const l of LAMPS) if (vis(l.x, l.y)) list.push({ d: l.x + l.y, kind: "free", name: "lamba", x: l.x, y: l.y, h: 22 });
    for (const b of BENCHES) if (vis(b.x, b.y)) list.push({ d: b.x + b.y, kind: "free", name: "bank", x: b.x, y: b.y, h: 7, mirror: true });
    for (const f of FLOWERS) if (vis(f.x, f.y)) list.push({ d: f.x + f.y, kind: "free", name: "cicek", x: f.x, y: f.y, h: 7 });
    for (const s of STOPS) if (vis(s.x, s.y)) list.push({ d: s.x + s.y, kind: "free", name: "durak", x: s.x, y: s.y, h: 18, mirror: s.x < 20 });
    for (let i = PROM.A; i <= PROM.B; i++) list.push({ d: i + BRIDGE_J + 0.5, kind: "deck", i });
    for (const x of TOWERS) {
      list.push({ d: x + BRIDGE_J - 0.15, kind: "towerBack", x });
      list.push({ d: x + BRIDGE_J + 1.6, kind: "towerFront", x });
    }
    list.push({ d: KIZ_KULESI.i + KIZ_KULESI.j + 2, kind: "kiz" });
    list.push({ d: PIER_B.i + PIER_B.j + 1, kind: "pierB" });
    list.push({ d: ISLAND_PIER.i + ISLAND_PIER.j + 1, kind: "pierAda" });
    if (S && Object.entries(S.bought || {}).some(([id, n]) => n > 0 && ITEM[id] && ITEM[id].look === "yat")) list.push({ d: 21.2 + 36.4, kind: "yat" });
    list.push({ d: GULET_AT.x + GULET_AT.y, kind: "gulet" });
    for (const a of agents.npc) if (vis(a.x, a.y)) list.push({ d: a.x + a.y + (a.dz ? 1.0 : 0), kind: "car", o: a });
    for (const a of agents.owned.values()) {
      if (a.heli || a.state === "home" || a.state === "spawn") continue;
      if (vis(a.x, a.y)) list.push({ d: a.x + a.y + (a.dz ? 1.0 : 0), kind: "car", o: a });
    }
    for (const w of [...agents.walkers, ...agents.prom, ...agents.queue]) {
      // rıhtımda yürüyenler köprü rampasının altından geçer: rampa karesindeyken çizilmez
      if (Math.floor(w.y) === BRIDGE_J && (Math.floor(w.x) === PROM.A || Math.floor(w.x) === PROM.B)) continue;
      if (vis(w.x, w.y)) list.push({ d: w.x + w.y, kind: "person", o: w });
    }
    for (const b of agents.boats) if (vis(b.x, b.y)) list.push({ d: b.x + b.y, kind: "boat", o: b });
    for (const tr of agents.transit) if (vis(tr.x, tr.y)) list.push({ d: tr.x + tr.y, kind: "transit", o: tr });
    // döner standı: döner dağıttıysan vakfın önünde, kuyrukla
    const doner = S && S.bought && S.bought["doner-dagit"] > 0 && PLACE_AT.vakif;
    if (doner) {
      const v = PLACE_AT.vakif;
      list.push({ d: v.garage.i + v.garage.j + 1.3, kind: "stand", s: v });
      if (!agents.queue.length) for (let k = 0; k < 6; k++) agents.queue.push({ x: v.garage.i + 1.12, y: v.garage.j + 0.6 + k * 0.32, v: 0, still: true, standing: false, sprite: `yaya${1 + (k % 8)}`, phase: 0, y0: 0, y1: 99 });
    } else agents.queue = [];
    const work = S && PLACE_AT.ofis && atWorkNow(S, hour);
    const spot = work ? PLACE_AT.ofis : main;
    if (spot) {
      const ax = spot.annex ? PROM.A - 0.3 : spot.i + 2.16, ay = spot.j + 1.05;
      const lux = S && Object.entries(S.bought || {}).some(([id, n]) => n > 0 && ITEM[id] && ITEM[id].cat === "luks");
      const g = S && S.avatar === "erkek" ? "erkek" : "kadin";
      list.push({ d: ax + ay, kind: "person", o: { x: ax, y: ay, standing: true, sprite: `av-${g}${lux ? "-luks" : ""}`, h: AVATAR_H, ring: true, phase: 0, v: 0 } });
    }
    list.sort((a, b) => a.d - b.d);

    drawn = [];
    for (const it of list) {
      if (it.kind === "slot") {
        const s = it.s;
        let r = null;
        if (s.kind === "home" && s.ref === "arsa-beykoz") {
          const inf = it.info;
          if (inf && inf.status === "insaat") { drawLot(s, true); r = drawParcel("ev-villa", s.i, s.j, 2, { alpha: 0.3 + 0.55 * clamp(inf.k, 0, 1) }); }
          else if (inf && inf.status !== "arsa") r = drawParcel("ev-villa", s.i, s.j, 2);
          else r = drawLot(s, Boolean(inf));
        } else if (s.kind === "home") r = drawParcel(HOME_SPRITE[s.ref], s.i, s.j, 2);
        else if (s.kind === "decor") r = drawParcel(s.ref, s.i, s.j, 2, { mirror: hash(s.i * 7 + s.j) < 0.45 });
        else if (s.kind === "park") r = drawParcel("park", s.i, s.j, 2, { mirror: hash(s.i + s.j * 3) < 0.5 });
        else if (s.kind === "landmark") r = drawParcel(s.ref, s.i, s.j, 2);
        else if (s.kind === "place") {
          const pl = PLACES[s.ref];
          const vis2 = placeVisible(S, s.ref);
          if (s.water) { const b = iso(s.i + 2.1, s.j + 0.55); r = drawImg(pl.sprite, b.x, b.y, byW(pl.sprite, 84)); }
          else if (!vis2) { drawParcel(s.decor || pl.fallback, s.i, s.j, 2, { mirror: hash(s.i * 7 + s.j) < 0.45 }); r = null; }
          else r = drawParcel(SPR[pl.sprite] || !pl.fallback ? pl.sprite : pl.fallback, s.i, s.j, 2, { alpha: vis2 === "insaat" ? 0.45 : 1 });
        }
        if (r && (s.kind === "home" || s.kind === "place")) drawn.push({ r, s, d: it.d });
        if (!r && s.kind === "place") s.top = null;
        if (r) s.top = { x: r.bx, y: r.by - r.ay * r.s };
        s.render = r;
      } else if (it.kind === "garage") {
        const s = it.s;
        if (s.doorOpen > 0) s.doorOpen -= sec;
        drawParcel(s.doorOpen > 0 ? "garaj-acik" : "garaj-kapali", s.garage.i, s.garage.j, 1);
      } else if (it.kind === "pad") drawParcel("pist", it.s.pad.i, it.s.pad.j, 2);
      else if (it.kind === "heli") { const p = iso(it.s.pad.i + 1.05, it.s.pad.j + 1.05); drawImg("helikopter", p.x, p.y, byW("helikopter", 62)); }
      else if (it.kind === "stand") drawParcel("doner-stand", it.s.garage.i, it.s.garage.j, 1);
      else if (it.kind === "tree") {
        const tr = it.o, p = iso(tr.x, tr.y);
        drawImg(tr.kind, p.x, p.y, byH(tr.kind, (TREE_H[tr.kind] || 32) * tr.s), { mirror: tr.hue < 0.5 });
      } else if (it.kind === "free") { const p = iso(it.x, it.y); drawImg(it.name, p.x, p.y, byH(it.name, it.h), { mirror: it.mirror }); }
      else if (it.kind === "car") drawCar(it.o);
      else if (it.kind === "person") drawPerson(it.o);
      else if (it.kind === "boat") {
        const b = it.o, p = iso(b.x, b.y), sp = SPR.vapur;
        if (sp) drawImg("vapur", p.x, p.y, byW("vapur", 104), { mirror: b.kind === "down", ax: sp.meta.w * 0.52, ay: sp.meta.h * 0.86, alpha: b.kind === "cross" ? clamp(Math.min(b.x - 21.3, 24.6 - b.x) / 0.4 + 0.2, 0, 1) : 1 });
      } else if (it.kind === "transit") {
        const tr = it.o, p = iso(tr.x, tr.y), sp = SPR[tr.kind];
        const a = clamp(Math.min(tr.x - tr.x0, tr.x1 - tr.x) / 0.6, 0, 1);
        if (sp) drawImg(tr.kind, p.x, p.y, byW(tr.kind, tr.kind === "otobus" ? 62 : 56), { ax: sp.meta.w * 0.5, ay: sp.meta.h * 0.8, alpha: a });
      } else if (it.kind === "deck") drawDeck(it.i);
      else if (it.kind === "towerBack") drawTower(it.x, false);
      else if (it.kind === "towerFront") drawTower(it.x, true);
      else if (it.kind === "kiz") drawParcel("kiz-kulesi", KIZ_KULESI.i, KIZ_KULESI.j, KIZ_KULESI.w);
      else if (it.kind === "pierB") { const b = iso(PIER_B.i + 2.0, PIER_B.j + 0.55); drawImg("iskele", b.x, b.y, byW("iskele", 84)); }
      else if (it.kind === "pierAda") { const b = iso(ISLAND_PIER.i + 2.0, ISLAND_PIER.j + 0.55); drawImg("iskele", b.x, b.y, byW("iskele", 84), { mirror: true }); }
      else if (it.kind === "yat") { const p = iso(21.2, 36.4), sp = SPR.gulet; if (sp) { drawImg("gulet", p.x, p.y + Math.sin(t * 1.2) * 0.6, byW("gulet", 104), { ax: sp.meta.w * 0.5, ay: sp.meta.h * 0.9, mirror: true }); yatTop = toScreenW(p.x, p.y - 40); } }
      else if (it.kind === "gulet") { const p = iso(GULET_AT.x, GULET_AT.y), sp = SPR.gulet; if (sp) drawImg("gulet", p.x, p.y + Math.sin(t * 1.4) * 0.6, byW("gulet", 92), { ax: sp.meta.w * 0.5, ay: sp.meta.h * 0.9 }); }
    }
    drawSelection();
    drawOverlay(S, st, main, night);
  }

  function drawWater() {
    ctx.save();
    ctx.beginPath();
    const pts = [iso(WATER.i0, -2), iso(WATER.i1 + 1, -2), iso(WATER.i1 + 1, WATER.seaJ), iso(W + 2, WATER.seaJ), iso(W + 2, H + 2), iso(-2, H + 2), iso(-2, WATER.seaJ), iso(WATER.i0, WATER.seaJ)];
    ctx.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y); ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = "rgba(225,245,250,0.55)"; ctx.lineWidth = 1.1;
    const buckets = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = WATER.i0; i <= WATER.i1; i++) for (let j = -1; j < H; j++) {
      const a = 0.5 + 0.5 * Math.sin(t * 1.3 + hash(i * 97 + j * 13) * 6.28);
      if (a < 0.6) continue;
      const p = iso(i + 0.3 + hash(i * 3 + j) * 0.4, j + ((t * 0.16 + hash(i + j * 41)) % 1));
      const b = buckets[Math.min(3, Math.floor((a - 0.6) / 0.1))];
      b.moveTo(p.x - 5, p.y); b.lineTo(p.x + 5, p.y);
    }
    buckets.forEach((b, k) => { ctx.globalAlpha = (k + 0.5) * 0.1 * 1.8; ctx.stroke(b); });
    ctx.restore();
  }
  function drawDeck(i) {
    const j = BRIDGE_J;
    const z0 = BRIDGE_EDGES.get(i) ?? 0, z1 = BRIDGE_EDGES.get(i + 1) ?? 0;
    const T = iso(i, j), R = iso(i + 1, j), B = iso(i + 1, j + 1), L = iso(i, j + 1);
    const up = (p, v) => ({ x: p.x, y: p.y - v });
    const inWater = i >= WATER.i0 && i <= WATER.i1;
    if (inWater) { ctx.fillStyle = "rgba(0,0,0,0.18)"; poly([{ x: T.x, y: T.y + 4 }, { x: R.x, y: R.y + 4 }, { x: B.x, y: B.y + 4 }, { x: L.x, y: L.y + 4 }]); ctx.fill(); }
    // ön yüz (j+1 kenarı) ve sağ alt uç (yalnızca rampa yükseliyorsa görünür)
    // tabliyenin kalınlığı: duvar değil, ince bir kenar (altından su görünür)
    const F = 6, b0 = Math.max(0, z0 - F), b1 = Math.max(0, z1 - F);
    ctx.fillStyle = "#9a978f"; poly([up(L, b0), up(B, b1), up(B, z1), up(L, z0)]); ctx.fill();
    if (z1 < z0) { ctx.fillStyle = "#86837c"; poly([up(R, b1), up(B, b1), up(B, z1), up(R, z1)]); ctx.fill(); }
    ctx.fillStyle = "#57585c"; poly([up(T, z0), up(R, z1), up(B, z1), up(L, z0)]); ctx.fill();
    // orta şerit çizgisi, eğime göre
    const c1 = iso(i + 0.3, j + 0.5), c2 = iso(i + 0.7, j + 0.5);
    const zc1 = z0 + (z1 - z0) * 0.3, zc2 = z0 + (z1 - z0) * 0.7;
    ctx.strokeStyle = "rgba(245,240,225,0.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(c1.x, c1.y - zc1); ctx.lineTo(c2.x, c2.y - zc2); ctx.stroke();
    // korkuluklar
    if (z0 > 0 || z1 > 0) {
      ctx.strokeStyle = "#e9e5da";
      ctx.beginPath(); let a = up(T, z0 + 4), b = up(R, z1 + 4); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); a = up(L, z0 + 4); b = up(B, z1 + 4); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Köprü kulesi: tabliyenin iki yanında birer ayak ve üstte iki kiriş.
  // Arka ayak ve kirişler arabalardan önce, ön ayak arabalardan sonra çizilir; böylece arabalar ayakların arasından geçer.
  // Yan yüzler düz renk ya da [alt, üst] renk çifti alabilir; çift verilirse yüz aşağıdan yukarı geçişli boyanır (ışık aşağıdan vuruyor gibi).
  function isoBox(i0, j0, i1, j1, z0, z1, top, left, right) {
    const up = (p, v) => ({ x: p.x, y: p.y - v });
    const R = iso(i1, j0), B = iso(i1, j1), L = iso(i0, j1), T = iso(i0, j0);
    const paint = (c) => {
      if (!Array.isArray(c)) return c;
      const a = up(B, z0), b = up(B, z1), g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); return g;
    };
    ctx.fillStyle = paint(left); poly([up(L, z0), up(B, z0), up(B, z1), up(L, z1)]); ctx.fill();
    ctx.fillStyle = paint(right); poly([up(R, z0), up(B, z0), up(B, z1), up(R, z1)]); ctx.fill();
    ctx.fillStyle = paint(top); poly([up(T, z1), up(R, z1), up(B, z1), up(L, z1)]); ctx.fill();
  }
  // Kule renkleri: gündüz gri beton; gece aşağıdan kırmızı ışıkla aydınlatılmış.
  // Gece katmanı (lacivert, %50) her şeyi karartır; kırmızı tonlar bu karartmadan sonra da parlak görünsün diye önceden açık tutulur.
  const TOWER_DAY = { top: [207, 202, 193], left: [170, 166, 158], right: [140, 137, 131] };
  const TOWER_NIGHT = { top: [235, 120, 100], leftLo: [255, 135, 105], leftHi: [205, 70, 62], rightLo: [235, 105, 85], rightHi: [175, 52, 48] };
  const mixRGB = (a, b, k) => `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * k)).join(",")})`;
  function towerColors() {
    const k = clamp(nightNow / 0.5, 0, 1);
    if (k <= 0) { const c = TOWER_DAY; return [mixRGB(c.top, c.top, 0), mixRGB(c.left, c.left, 0), mixRGB(c.right, c.right, 0)]; }
    const d = TOWER_DAY, n = TOWER_NIGHT;
    return [
      mixRGB(d.top, n.top, k),
      [mixRGB(d.left, n.leftLo, k), mixRGB(d.left, n.leftHi, k)],
      [mixRGB(d.right, n.rightLo, k), mixRGB(d.right, n.rightHi, k)],
    ];
  }
  function drawTower(x, front) {
    // ayaklar tabliyenin dışında: arka ayak yolun gerisinde, ön ayak yolun önünde, aralarında boşluk
    const w = 0.11, jb = BRIDGE_J - 0.14, jf = BRIDGE_J + 1.14;
    const col = towerColors();
    if (!front) {
      isoBox(x - w, jb - w * 2, x + w, jb, -6, TOWER_H, ...col);
      for (const z of [TOWER_H * 0.7, TOWER_H - 7]) isoBox(x - w * 0.7, jb, x + w * 0.7, jf, z, z + 7, ...col);
      isoBox(x - w * 0.8, jb, x + w * 0.8, jf, DECK - 12, DECK - 6, ...col);
    } else {
      isoBox(x - w, jf, x + w, jf + w * 2, -6, TOWER_H, ...col);
    }
  }
  function drawSelection() {
    const target = selected || hover;
    if (!target || !target.s || target.s.water) return;
    const s = target.s;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    const pts = [iso(s.i, s.j), iso(s.i + 2, s.j), iso(s.i + 2, s.j + 2), iso(s.i, s.j + 2)];
    ctx.strokeStyle = selected === target ? C.limon : "rgba(216,255,60,0.75)";
    ctx.lineWidth = (selected === target ? 2.5 + pulse * 1.5 : 1.8) / cam.z + 0.6;
    poly(pts); ctx.stroke();
  }  // Gece köprü ışıkları: direklerin dibinde kırmızı projektör ışığı ve hale, tepelerinde uyarı lambası, tabliye kenarlarında sıcak beyaz lambalar.
  function drawBridgeLights(night) {
    const at = (x, y, z) => { const p = iso(x, y); return toScreen(p.x, p.y - z); };
    const off = (q, m) => q.x < -m || q.y < -m * 3 || q.x > vw + m || q.y > vh + m;
    TOWERS.forEach((x, k) => {
      for (const j of [BRIDGE_J - 0.25, BRIDGE_J + 1.25]) {
        const base = at(x, j, 0);
        if (off(base, 60)) continue;
        // projektörün suya ve direğin çevresine yaydığı kırmızı ışık
        const hr = 26 * cam.z;
        let g0 = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, hr);
        g0.addColorStop(0, `rgba(255,70,50,${night * 0.55})`); g0.addColorStop(1, "rgba(255,70,50,0)");
        // arka ayağın dibi tabliyenin arkasında kalıyor; suya düşen ışığı yalnızca ön ayakta çiz
        if (j > BRIDGE_J) { ctx.save(); ctx.translate(base.x, base.y); ctx.scale(1, 0.5); ctx.translate(-base.x, -base.y);
        ctx.fillStyle = g0; ctx.fillRect(base.x - hr, base.y - hr, hr * 2, hr * 2); ctx.restore(); }
        const mid = at(x, j, TOWER_H * 0.45), vr = TOWER_H * 0.6 * cam.z;
        g0 = ctx.createRadialGradient(mid.x, mid.y, 0, mid.x, mid.y, vr);
        g0.addColorStop(0, `rgba(255,60,45,${night * 0.18})`); g0.addColorStop(1, "rgba(255,60,45,0)");
        ctx.save(); ctx.translate(mid.x, mid.y); ctx.scale(0.35, 1); ctx.translate(-mid.x, -mid.y);
        ctx.fillStyle = g0; ctx.fillRect(mid.x - vr, mid.y - vr, vr * 2, vr * 2); ctx.restore();
        // direk tepesinde küçük kırmızı uyarı lambası
        const top = at(x, j, TOWER_H + 1), r = 5 * cam.z, on = 0.6 + 0.4 * Math.sin(t * 2.5 + k);
        const g = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, r);
        g.addColorStop(0, `rgba(255,70,60,${night * 1.6 * on})`); g.addColorStop(1, "rgba(255,70,60,0)");
        ctx.fillStyle = g; ctx.fillRect(top.x - r, top.y - r, r * 2, r * 2);
      }
    });
    for (let x = PROM.A + 0.5; x < PROM.B + 1; x += 0.5) {
      const z = deckZ(x) + 5;
      if (z < 6) continue;
      for (const j of [BRIDGE_J, BRIDGE_J + 1]) {
        const q = at(x, j, z);
        if (off(q, 20)) continue;
        const r = 4.5 * cam.z;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        g.addColorStop(0, `rgba(255,236,200,${night * 1.3})`); g.addColorStop(1, "rgba(255,236,200,0)");
        ctx.fillStyle = g; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
    }
  }
  function drawOverlay(S, st, main, night) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (night > 0.01 && ready) {
      ctx.fillStyle = `rgba(8,12,40,${night})`; ctx.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = "lighter";
      for (const l of LAMPS) {
        const p = iso(l.x, l.y), q = toScreen(p.x, p.y - 20);
        if (q.x < -40 || q.y < -40 || q.x > vw + 40 || q.y > vh + 40) continue;
        const r = 20 * cam.z;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        g.addColorStop(0, `rgba(255,214,140,${night * 1.3})`); g.addColorStop(1, "rgba(255,214,140,0)");
        ctx.fillStyle = g; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
      for (const s of SLOTS) {
        const r = s.render;
        if (!r || !r.sp || !r.sp.lights) continue;
        for (const L of r.sp.lights) {
          const wx = r.bx + (L.x - r.ax) * r.s * r.m, wy = r.by + (L.y - r.ay) * r.s;
          const q = toScreen(wx, wy);
          if (q.x < -10 || q.y < -10 || q.x > vw + 10 || q.y > vh + 10) continue;
          ctx.fillStyle = `rgba(255,198,105,${night * 1.15})`;
          const z = Math.max(1.2, 2.2 * cam.z);
          ctx.fillRect(q.x - z / 2, q.y - z / 2, z, z);
        }
      }
      drawBridgeLights(night);
      ctx.globalCompositeOperation = "source-over";
    }
    if (!ready) {
      ctx.fillStyle = "rgba(243,239,230,0.9)"; ctx.font = "600 14px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText("istanbul yükleniyor…", vw / 2, vh / 2);
      return;
    }
    if (cam.z < 0.9) {
      const a = clamp((0.9 - cam.z) / 0.3, 0, 1) * 0.9;
      ctx.textAlign = "center"; ctx.font = `800 ${Math.round(clamp(cam.z * 26, 12, 20))}px Archivo, system-ui, sans-serif`;
      for (const d of DISTRICTS) {
        const p = iso(d.side === "A" ? 9 : 36, SEGS[d.seg] + 3.5), q = toScreen(p.x, p.y);
        ctx.fillStyle = `rgba(17,18,20,${a * 0.6})`; ctx.fillText(d.name.toLocaleLowerCase("tr"), q.x + 1, q.y + 1);
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillText(d.name.toLocaleLowerCase("tr"), q.x, q.y);
      }
      const aq = toScreen(iso(ISLAND.ci, ISLAND.cj).x, iso(ISLAND.ci, ISLAND.cj).y);
      ctx.fillStyle = `rgba(17,18,20,${a * 0.6})`; ctx.fillText("büyükada", aq.x + 1, aq.y + 1);
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillText("büyükada", aq.x, aq.y);
      const bq = toScreen(iso(22.8, 11).x, iso(22.8, 11).y);
      ctx.fillStyle = `rgba(225,245,250,${a})`; ctx.font = `italic 600 ${Math.round(clamp(cam.z * 22, 11, 17))}px Archivo, system-ui, sans-serif`;
      ctx.fillText("İstanbul Boğazı", bq.x, bq.y);
    }
    // etiketler
    ctx.textAlign = "center";
    const fs = Math.round(clamp(10 + cam.z * 3, 10, 14));
    ctx.font = `700 ${fs}px Archivo, system-ui, sans-serif`;
    const occupied = [];
    const ownedBiz = {};
    const bizName = {};
    for (const [id, list] of Object.entries((S && S.biz) || {})) { const it = ITEM[id]; if (it && list.length) { ownedBiz[it.place] = (ownedBiz[it.place] || 0) + list.length; if (S.bizNames && S.bizNames[id]) bizName[it.place] = S.bizNames[id]; } }
    const labels = [];
    for (const s of SLOTS) {
      if (!s.top) continue;
      const q = toScreen(s.top.x, s.top.y - 6);
      if (q.x < -80 || q.x > vw + 80 || q.y < -30 || q.y > vh + 40) continue;
      let text = null, bg = "rgba(17,18,20,0.84)", fg = "#f3efe6", pri = 1;
      let big = 0;
      if (s.kind === "place" && ownedBiz[s.ref]) {
        const n = ownedBiz[s.ref], nm = bizName[s.ref];
        text = nm ? (n > 1 ? `${nm} · ${n} şube` : nm) : `${PLACES[s.ref].name.toLocaleLowerCase("tr")} · senin${n > 1 ? ` ×${n}` : ""}`;
        bg = C.limon; fg = C.koyu; pri = 2; big = Math.min(8, (n - 1) * 2); // zincirleştikçe ismin büyür
      } else if (s.kind === "place" && (s.ref === "okul" || s.ref === "hastane")) {
        const b = (S.builds || []).find((x) => x.kind === s.ref);
        if (b) { text = b.finished ? b.name : `${b.name} · inşaat`; bg = C.mavi; fg = "#fff"; pri = 2; }
      } else if (s.kind === "place" && s.ref === "ofis") {
        if (S && S.job && S.job.employed) { text = "iş yerin"; bg = C.kagit; fg = C.koyu; pri = 1; }
        else if (cam.z >= 0.55) text = "ofis";
      } else if (s.kind === "place" && cam.z >= 0.55) text = PLACES[s.ref].name.toLocaleLowerCase("tr");
      if (s.kind === "home") {
        const info = st.get(s);
        if (info && info.status === "arsa") { text = "arsan"; bg = C.limon; fg = C.koyu; pri = 2; }
        else if (info && info.status === "insaat") { text = `inşaat · ${Math.max(0, info.left)} gün`; bg = C.limon; fg = C.koyu; pri = 2; }
        else if (info) { text = info.status === "live" ? (s === main ? "evin" : "oturuyorsun") : "kirada"; if (info.extra) text += ` +${info.extra}`; bg = C.limon; fg = C.koyu; pri = 2; }
        else if (cam.z >= 0.95) { text = s.ref === "arsa-beykoz" ? "satılık arsa" : "satılık"; bg = "rgba(243,239,230,0.94)"; fg = C.koyu; pri = 0; }
      }
      if (text) labels.push({ q, text, bg, fg, pri, big });
    }
    if (yatTop) { const q = toScreen(yatTop.x, yatTop.y); labels.push({ q, text: "yatın", bg: C.limon, fg: C.koyu, pri: 2, big: 0 }); yatTop = null; }
    // önce senin olanlar yerleşir; diğerleri onlarla çakışırsa gizlenir
    labels.sort((a, b) => b.pri - a.pri);
    for (const { q, text, bg, fg, pri, big } of labels) {
      ctx.font = `700 ${fs + (big || 0)}px Archivo, system-ui, sans-serif`;
      const w = ctx.measureText(text).width + 14 + (big || 0), h = fs + (big || 0) + 9;
      const box = { x: q.x - w / 2, y: q.y - h, w, h, pri };
      if (pri < 2 && occupied.some((o) => box.x < o.x + o.w && box.x + box.w > o.x && box.y < o.y + o.h && box.y + box.h > o.y)) continue;
      occupied.push(box);
      ctx.fillStyle = bg; roundRect(box.x, box.y, w, h, h / 2); ctx.fill();
      ctx.fillStyle = fg; ctx.fillText(text, q.x, q.y - h / 2 + (fs + (big || 0)) * 0.36);
    }
    // gökyüzü: jet, helikopter turu, balon
    for (const f of agents.flyers) {
      f.u += (1 / 60) * f.speed;
      if (f.kind === "jet" && SPR.jet) {
        const x = lerp(-140, vw + 140, f.u), y = lerp(vh * 0.75, vh * 0.05, f.u);
        const sp = SPR.jet, s = 150 / sp.meta.w;
        ctx.drawImage(sp.lv[0], x - sp.meta.w * s / 2, y - sp.meta.h * s / 2, sp.meta.w * s, sp.meta.h * s);
      } else if ((f.kind === "heli" || f.kind === "balon") && SPR[f.kind === "heli" ? "helikopter" : "balon"]) {
        const name = f.kind === "heli" ? "helikopter" : "balon", sp = SPR[name];
        const wx = iso(22.6 + Math.cos(f.u * 6.28) * 3.5, 22 + Math.sin(f.u * 6.28) * 8);
        const q = toScreen(wx.x, wx.y - (f.kind === "balon" ? 60 + f.u * 260 : 90));
        const s = ((f.kind === "heli" ? 62 : 46) / sp.meta.w) * cam.z;
        ctx.globalAlpha = f.kind === "balon" ? clamp((1 - f.u) * 3, 0, 1) : 1;
        ctx.drawImage(sp.lv[0], q.x - sp.meta.w * s / 2, q.y - sp.meta.h * s, sp.meta.w * s, sp.meta.h * s);
        ctx.globalAlpha = 1;
      }
    }
    agents.flyers = agents.flyers.filter((f) => f.u < 1);
    // paralar ve tutarlar
    const target = hudTarget ? hudTarget() : { x: 40, y: 40 };
    for (const f of agents.fx) {
      f.u += 1 / 60 / f.dur;
      if (f.u < 0) continue;
      const e = 1 - Math.pow(1 - Math.min(1, f.u), 3);
      if (f.kind === "coin") {
        const x = lerp(f.x, f.tx ?? target.x, e), y = lerp(f.y, f.ty ?? target.y, e) - Math.sin(e * Math.PI) * 60;
        ctx.fillStyle = C.limon; ctx.strokeStyle = C.koyu; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (f.kind === "text") {
        const q = toScreen(f.wx, f.wy);
        ctx.globalAlpha = 1 - Math.max(0, f.u - 0.6) / 0.4;
        ctx.font = "800 15px Archivo, system-ui, sans-serif";
        const w = ctx.measureText(f.text).width + 16;
        ctx.fillStyle = C.koyu; roundRect(q.x - w / 2, q.y - 40 - e * 26, w, 24, 12); ctx.fill();
        ctx.fillStyle = C.limon; ctx.fillText(f.text, q.x, q.y - 23 - e * 26);
        ctx.globalAlpha = 1;
      }
    }
    agents.fx = agents.fx.filter((f) => f.u < 1);
  }

  // ---------- Etkileşim ----------
  function pick(sx, sy) {
    const w = toWorld(sx, sy);
    for (let k = drawn.length - 1; k >= 0; k--) if (hitSprite(drawn[k].r, w.x, w.y)) return drawn[k];
    for (let k = drawn.length - 1; k >= 0; k--) {
      const s = drawn[k].s;
      if (s.water) continue;
      const pts = [iso(s.i, s.j), iso(s.i + 2, s.j), iso(s.i + 2, s.j + 2), iso(s.i, s.j + 2)];
      if (inPoly(pts, w.x, w.y)) return drawn[k];
    }
    return null;
  }
  const targetOf = (d) => (d ? (d.s.kind === "place" ? { kind: "place", id: d.s.ref, s: d.s } : { kind: "parcel", id: d.s.ref, idx: HOME_PARCELS[d.s.ref].indexOf(d.s), s: d.s }) : null);

  const ptrs = new Map();
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = canvas.getBoundingClientRect();
    if (ptrs.size === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, t0: performance.now() };
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      drag = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.z, moved: true };
      drag.w = toWorld((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    }
    cam.tx = null;
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag && drag.pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      cam.z = clamp(drag.z0 * (Math.hypot(a.x - b.x, a.y - b.y) / drag.d0), zMin, zMax);
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      cam.x = drag.w.x - (mx - vw / 2) / cam.z; cam.y = drag.w.y - (my - vh / 2) / cam.z;
      clampCam();
      return;
    }
    if (drag && !drag.pinch) {
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 7) { drag.moved = true; canvas.classList.add("is-dragging"); if (onHover) onHover(null); }
      if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); }
      return;
    }
    if (e.pointerType === "mouse") {
      const tg = targetOf(pick(e.clientX - r.left, e.clientY - r.top));
      const changed = (tg && tg.s) !== (hover && hover.s);
      hover = tg;
      canvas.style.cursor = tg ? "pointer" : "";
      if (onHover) onHover(tg, e.clientX - r.left, e.clientY - r.top, !changed);
    }
  });
  const endPtr = (e) => {
    const r = canvas.getBoundingClientRect();
    const was = drag;
    ptrs.delete(e.pointerId);
    canvas.classList.remove("is-dragging");
    if (ptrs.size === 0) drag = null;
    else if (ptrs.size === 1 && was && was.pinch) { const [p] = [...ptrs.values()]; drag = { sx: p.x, sy: p.y, cx: cam.x, cy: cam.y, moved: true }; }
    if (e.type === "pointerup" && was && !was.moved && !was.pinch && performance.now() - was.t0 < 700) {
      const tg = targetOf(pick(e.clientX - r.left, e.clientY - r.top));
      if (onPick) onPick(tg);
    }
  };
  canvas.addEventListener("pointerup", endPtr);
  canvas.addEventListener("pointercancel", endPtr);
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !drag) { hover = null; if (onHover) onHover(null); } });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const step = 90 / cam.z;
    const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k) { e.preventDefault(); cam.tx = null; cam.x += k[0]; cam.y += k[1]; clampCam(); }
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(1.2); }
    if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomAt(1 / 1.2); }
  });
  function zoomAt(f, sx = vw / 2, sy = vh / 2) {
    cam.tx = null;
    const w = toWorld(sx, sy);
    cam.z = clamp(cam.z * f, zMin, zMax);
    cam.x = w.x - (sx - vw / 2) / cam.z; cam.y = w.y - (sy - vh / 2) / cam.z;
    clampCam();
  }
  function focusSlot(s, z, offset = 0) {
    if (!s) return;
    const p = s.water ? iso(s.i + 1.2, s.j + 0.5) : iso(s.i + 1, s.j + 1);
    const zz = clamp(z || Math.max(cam.z, vw < 640 ? 0.95 : 1.15), zMin, zMax);
    // çekmece açıkken hedef haritanın görünen kısmında ortalansın (masaüstünde sağ panel → x, mobilde alt panel → y)
    const ox = typeof offset === "object" ? offset.x || 0 : offset, oy = typeof offset === "object" ? offset.y || 0 : 0;
    cam.tx = { x: p.x + ox / zz, y: p.y - 50 + oy / zz, z: zz };
  }
  const screenOf = (s) => { const p = iso(s.i + 1, s.j + 1); return toScreen(p.x, p.y - 50); };
  const slotOf = (target) => target && (target.kind === "place" ? PLACE_AT[target.id] : (HOME_PARCELS[target.id] || [])[target.idx || 0]);

  return {
    resize,
    frame,
    ready: loadSprites(base).then((s) => { SPR = s; ready = true; ground = buildGround(groundScale); }).catch((e) => { console.warn("Görseller yüklenemedi", e); ready = true; ground = buildGround(groundScale); }),
    zoomBy: (f) => zoomAt(f),
    zoomState: () => ({ z: cam.z, min: zMin, max: zMax }),
    focus(target, offset = 0) { focusSlot(slotOf(target), null, offset); },
    focusHome(offset = 0) {
      const { main } = homeStatus(getState());
      if (main) { focusSlot(main, null, offset); return true; }
      const c = iso(21, 31), zz = clamp(vw < 640 ? 0.6 : 0.8, zMin, zMax);
      const ox = typeof offset === "object" ? offset.x || 0 : offset, oy = typeof offset === "object" ? offset.y || 0 : 0;
      cam.tx = { x: c.x + ox / zz, y: c.y + oy / zz, z: zz };
      return false;
    },
    select(target) { const s = slotOf(target); selected = s ? { ...target, s } : null; },
    onRent() {
      const { st } = homeStatus(getState());
      let n = 0;
      for (const [p, v] of st) {
        if (v.status !== "rent" || n > 12) continue;
        const q = screenOf(p);
        for (let k = 0; k < 3; k++) agents.fx.push({ kind: "coin", x: q.x + (k - 1) * 8, y: q.y, u: -k * 0.12, dur: 1.1 });
        n++;
      }
    },
    onIncome(placeIds) {
      for (const id of placeIds) {
        const s = PLACE_AT[id];
        if (!s) continue;
        const q = screenOf(s);
        for (let k = 0; k < 3; k++) agents.fx.push({ kind: "coin", x: q.x + (k - 1) * 8, y: q.y, u: -k * 0.12, dur: 1.1 });
      }
    },
    spend(target, text) {
      const s = slotOf(target);
      if (!s) return;
      const p = s.water ? iso(s.i + 1, s.j + 0.5) : iso(s.i + 1, s.j + 1);
      agents.fx.push({ kind: "text", wx: p.x, wy: p.y - 60, text, u: 0, dur: 1.6 });
      const q = screenOf(s), h = hudTarget ? hudTarget() : { x: 40, y: 40 };
      for (let k = 0; k < 3; k++) agents.fx.push({ kind: "coin", x: h.x, y: h.y, tx: q.x, ty: q.y, u: -k * 0.1, dur: 0.9 });
    },
    fly(kind) { agents.flyers.push({ kind, u: 0, speed: kind === "jet" ? 0.25 : kind === "balon" ? 0.1 : 0.12 }); },
    reset() { agents.owned.clear(); agents.walkers = []; agents.queue = []; agents.loaded = false; selected = null; hover = null; },
  };
}
