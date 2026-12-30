// Talihli · ses: tarayıcıda üretilen müzik ve efektler (dosya yok)
// Müzik: J. S. Bach, Prelüd Do majör BWV 846 (1722, kamu malı), ilk 19 ölçünün arpej kalıbı, döngü.
// Konuşma sesi: anlamsız heceler; formant süzgeçli testere dalga (gerçek bir dil ya da kayıt değil).
const KEY = "talihli.ses";
let ac = null, master = null, musicBus = null, sfxBus = null;
let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();
let musicTimer = null, nextT = 0, step = 0;

const BARS = [
  [60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76],
  [60, 64, 69, 76, 81], [60, 62, 66, 69, 74], [59, 62, 67, 74, 79], [59, 60, 64, 67, 72],
  [57, 60, 64, 67, 72], [50, 57, 62, 66, 72], [55, 59, 62, 67, 71], [55, 58, 64, 67, 73],
  [53, 57, 62, 69, 74], [53, 56, 62, 65, 71], [52, 55, 60, 67, 72], [52, 53, 57, 60, 65],
  [50, 53, 57, 60, 65], [43, 50, 55, 59, 65], [48, 52, 55, 60, 64],
];
const SIX = 0.2; // on altılık süre (sn)
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function ensure() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = new AC();
  master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination);
  musicBus = ac.createGain(); musicBus.gain.value = 0.14;
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
  musicBus.connect(lp); lp.connect(master);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);
  return ac;
}

// İlk dokunuşta çağrılır (tarayıcılar sesi kullanıcı etkileşimi olmadan başlatmaz)
export function unlock() {
  if (!ensure()) return;
  if (ac.state === "suspended") ac.resume();
  if (on) startMusic();
}
export const isOn = () => on;
export function setOn(v) {
  on = v;
  try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) { /* depolama kapalı */ }
  if (!ensure()) return;
  master.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, 0.05);
  if (v) { if (ac.state === "suspended") ac.resume(); startMusic(); } else stopMusic();
}

// ---------- Müzik ----------
function piano(m, t, dur, vel) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
  o.type = "triangle"; o.frequency.value = hz(m);
  o2.type = "sine"; o2.frequency.value = hz(m) * 2;
  const g2 = ac.createGain(); g2.gain.value = 0.25;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicBus);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
function schedule() {
  while (nextT < ac.currentTime + 0.4) {
    const bar = BARS[Math.floor(step / 16) % BARS.length], k = step % 16, h = k % 8;
    const idx = h < 2 ? h : 2 + ((h - 2) % 3);
    const bass = h < 2;
    piano(bar[idx], nextT, bass ? (h === 0 ? SIX * 8 : SIX * 7) : 1.1, bass ? 0.5 : 0.32);
    nextT += SIX; step++;
  }
}
function startMusic() {
  if (musicTimer || !ac) return;
  nextT = ac.currentTime + 0.1;
  musicTimer = setInterval(schedule, 120);
}
function stopMusic() { clearInterval(musicTimer); musicTimer = null; }

// ---------- Efektler ----------
function tone(f, t, d, type = "sine", v = 0.3, f2 = null) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.02);
}
const ready = () => on && ensure() && ac.state !== "closed";

export function blip() { if (!ready()) return; const t = ac.currentTime; tone(880, t, 0.09, "sine", 0.25, 1320); tone(1320, t + 0.08, 0.1, "sine", 0.2); }
export function coin() { if (!ready()) return; const t = ac.currentTime; tone(1568, t, 0.08, "square", 0.08); tone(2093, t + 0.06, 0.16, "square", 0.07); }
export function ring() {
  if (!ready()) return;
  const t = ac.currentTime;
  for (let k = 0; k < 2; k++) for (let n = 0; n < 8; n++) { tone(440, t + k * 0.6 + n * 0.05, 0.045, "sine", 0.12); tone(480, t + k * 0.6 + n * 0.05, 0.045, "sine", 0.12); }
}
export function fanfare() {
  if (!ready()) return;
  const t = ac.currentTime;
  [72, 76, 79, 84, 79, 84].forEach((m, k) => tone(hz(m), t + k * 0.11, k === 5 ? 0.6 : 0.16, "triangle", 0.25));
}
const VOWELS = [[800, 1200], [400, 2000], [300, 2300], [450, 800], [350, 900], [600, 1700]];
const VOICE = { patron: 110, akraba: 200, kanal: 160, partner: 240, cocuk: 330 };
// Anlamsız konuşma: hece hece, rastgele ünlü ve perde
export function babble(who = "akraba", n = 12) {
  if (!ready()) return;
  const base = VOICE[who] || 180;
  let t = ac.currentTime + 0.02;
  for (let k = 0; k < n; k++) {
    const d = 0.06 + Math.random() * 0.06, [f1, f2] = VOWELS[Math.floor(Math.random() * VOWELS.length)];
    const o = ac.createOscillator(), g = ac.createGain(), b1 = ac.createBiquadFilter(), b2 = ac.createBiquadFilter(), mix = ac.createGain();
    o.type = "sawtooth";
    const f = base * (0.85 + Math.random() * 0.45);
    o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (0.9 + Math.random() * 0.25), t + d);
    b1.type = "bandpass"; b1.frequency.value = f1; b1.Q.value = 6;
    b2.type = "bandpass"; b2.frequency.value = f2; b2.Q.value = 8;
    o.connect(b1); o.connect(b2); b1.connect(mix); b2.connect(mix); mix.gain.value = 1.6;
    mix.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.start(t); o.stop(t + d + 0.02);
    t += d + (k % 4 === 3 ? 0.09 : 0.015);
  }
}

// ---------- At yarışı: start zili, nal sesi, kalabalık ----------
let noiseBuf = null, raceNodes = [];
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  return noiseBuf;
}
export function raceStart() {
  if (!ready()) return;
  const t = ac.currentTime;
  for (let k = 0; k < 6; k++) tone(1250, t + k * 0.07, 0.06, "square", 0.06);
}
// Dörtnala: sürü halinde düşük, süzgeçli tıkırtılar; sona doğru kalabalık uğultusu yükselir
export function gallop(sec = 7) {
  if (!ready()) return;
  raceStop();
  const t0 = ac.currentTime + 0.02, end = t0 + sec;
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; lp.connect(sfxBus);
  for (let t = t0, k = 0; t < end; k++) {
    const beat = [0, 0.09, 0.18, 0.27][k % 4];
    for (let h = 0; h < 3; h++) {
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = noise(); s.connect(g); g.connect(lp);
      const at = t + beat + h * 0.031 + Math.random() * 0.012;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.55, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
      s.start(at, Math.random() * 0.8, 0.09);
      raceNodes.push(s);
    }
    if (k % 4 === 3) t += 0.42;
  }
  const crowd = ac.createBufferSource(), bp = ac.createBiquadFilter(), cg = ac.createGain();
  crowd.buffer = noise(); crowd.loop = true; bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.7;
  crowd.connect(bp); bp.connect(cg); cg.connect(sfxBus);
  cg.gain.setValueAtTime(0.0001, t0); cg.gain.exponentialRampToValueAtTime(0.05, t0 + sec * 0.5); cg.gain.exponentialRampToValueAtTime(0.32, end); cg.gain.exponentialRampToValueAtTime(0.0001, end + 1.4);
  crowd.start(t0); crowd.stop(end + 1.5);
  raceNodes.push(crowd);
}
export function raceStop() {
  for (const n of raceNodes) { try { n.stop(); } catch (e) { /* zaten bitti */ } }
  raceNodes = [];
}
