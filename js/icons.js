// Talihli · ikonlar (satır içi SVG, harici dosya yok)
const P = {
  horse: '<path d="M6 20l1.2-5.4c.3-1.4-.2-2.8-1.3-3.7L4.5 9.7l2.8-.6L9 6.2l1.6-2.2.8 2c2.8.6 5.2 2.4 6.4 5l1.7 3.6c.4.9-.1 1.9-1 2.1l-.8.2c-.7.2-1.5-.1-1.9-.7L13.6 13"/><path d="M10.3 20l.9-3.6"/><circle cx="9.2" cy="8.6" r=".6" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke-width="2.2"/>',
  minus: '<path d="M5 12h14" stroke-width="2.2"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke-width="2"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke-width="2"/>',
  simit: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M7.5 7.8l.6.4M16 7.4l-.5.6M17.2 15.6l-.6-.4M8.2 16.8l.4-.6M12 4.6v.8"/>',
  card: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 14.5h4"/>',
  fuel: '<path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M4 20h11M7 8h5"/><path d="M14 10h2a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9l-2.5-2.5"/>',
  gamepad: '<path d="M7 9h10a4 4 0 0 1 3.9 4.9l-.6 2.6a2.2 2.2 0 0 1-3.8 1L14.8 15H9.2l-1.7 2.5a2.2 2.2 0 0 1-3.8-1l-.6-2.6A4 4 0 0 1 7 9z"/><path d="M8.5 11.5v3M7 13h3M15.5 12.2h.01M17 13.6h.01"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 18.5h18"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.6"/><path d="M11 18h2"/>',
  car: '<path d="M4 15.5V13l2-4.6A2 2 0 0 1 7.8 7h8.4a2 2 0 0 1 1.8 1.4L20 13v2.5a1 1 0 0 1-1 1h-1M6 16.5H5a1 1 0 0 1-1-1M4.5 12.5h15"/><circle cx="8" cy="16.5" r="1.7"/><circle cx="16" cy="16.5" r="1.7"/><path d="M9.7 16.5h4.6"/>',
  home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  food: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M3 19.5h18M9 7.5c0-1 1-1.5 1-2.5M13 7.5c0-1 1-1.5 1-2.5"/>',
  watch: '<circle cx="12" cy="12" r="5.5"/><path d="M9 6.8L9.8 3h4.4l.8 3.8M9 17.2l.8 3.8h4.4l.8-3.8M12 9.8V12l1.6 1"/>',
  plane: '<path d="M10.5 4.5l1.5-1 1.5 1V10l7 4v2l-7-2v4l2 1.5V21l-3.5-1L8.5 21v-1.5l2-1.5v-4l-7 2v-2l7-4z"/>',
  heli: '<path d="M3 5h14M10 5v3M5 12a5 4 0 0 1 10 0v2H7a2 2 0 0 1-2-2zM15 12h5l1-2M8 16l-1 3h8l-1-3"/>',
  boat: '<path d="M3 15h18l-3 4H6zM12 3v11M12 4l6 9h-6M12 6l-5 7h5"/>',
  chart: '<path d="M4 19.5h16M6 16l4-5 3 3 5-7"/><path d="M15 7h3v3"/>',
  silver: '<path d="M4 17.5l2-6h5l2 6zM11 17.5l2-6h5l2 6z"/><path d="M8 9.5l1-3M12 8.5V5M16 9.5l-1-3"/>',
  crypto: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 7.5v9M9.5 8h4a2 2 0 0 1 0 4h-4h4.5a2 2 0 0 1 0 4H9.5M11 6v2M11 16v2"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  bag: '<path d="M5 9h14l-1.2 10.5a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  ring: '<circle cx="12" cy="14.5" r="5.5"/><path d="M9.5 6l2.5-2.5L14.5 6l-2.5 3z"/>',
  heart: '<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>',
  bank: '<path d="M3.5 9.5L12 4.5l8.5 5M5 10v7M9.7 10v7M14.3 10v7M19 10v7M3.5 19.5h17"/>',
  usd: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.4-.9-1.4-1.5-2.6-1.5-1.5 0-2.6.8-2.6 2s1.1 1.7 2.6 2.1c1.5.4 2.7.9 2.7 2.2s-1.2 2.1-2.7 2.1c-1.3 0-2.3-.6-2.7-1.6M12 6.5v1.3M12 16.2v1.3"/>',
  eur: '<circle cx="12" cy="12" r="8.5"/><path d="M15.2 8.6a4 4 0 1 0 0 6.8M7.6 11h5.4M7.6 13.2h5.4"/>',
  gold: '<path d="M4 17.5l2-6h5l2 6zM11 17.5l2-6h5l2 6zM7.5 11.5l2-6h5l2 6"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9.2v5.6"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="13.6" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/>',
  fast: '<path d="M4 6v12l8-6zM12 6v12l8-6z" fill="currentColor" stroke="none"/>',
  receipt: '<path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  gym: '<path d="M3.5 12h17" stroke-width="2"/><rect x="5" y="8" width="3" height="8" rx="1"/><rect x="16" y="8" width="3" height="8" rx="1"/><path d="M3.5 10.5v3M20.5 10.5v3" stroke-width="2"/>',
  sound: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 7a7 7 0 0 1 0 10"/>',
  mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 10l4 4M20 10l-4 4"/>',
  back: '<path d="M14.5 5.5L8 12l6.5 6.5" stroke-width="2"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5a7 7 0 0 1 14 0"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  spark: '<path d="M12 3.5l1.6 5.2 5.4 1.6-5.4 1.6L12 17.1l-1.6-5.2L5 10.3l5.4-1.6z"/>',
};

// Dekor şekilleri (özgün): 5 yapraklı çiçek, yuvarlak artı, halka, daire
const SH = {
  flower: (() => {
    let d = "";
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      const cx = 50 + Math.cos(a) * 22, cy = 50 + Math.sin(a) * 22;
      d += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="22"/>`;
    }
    return d + '<circle cx="50" cy="50" r="18"/>';
  })(),
  plus: '<path d="M38 8h24a6 6 0 0 1 6 6v18a6 6 0 0 0 6 6h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H74a6 6 0 0 0-6 6v18a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V74a6 6 0 0 0-6-6H14a6 6 0 0 1-6-6V44a6 6 0 0 1 6-6h12a6 6 0 0 0 6-6V14a6 6 0 0 1 6-6z"/>',
  ring: '<path fill-rule="evenodd" d="M50 4a46 46 0 1 1 0 92 46 46 0 0 1 0-92zm0 24a22 22 0 1 0 0 44 22 22 0 0 0 0-44z"/>',
  dot: '<circle cx="50" cy="50" r="46"/>',
};
export function shape(name, cls = "") {
  return `<svg class="shape ${cls}" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">${SH[name] || SH.dot}</svg>`;
}

export function icon(name, cls = "ic") {
  const body = P[name] || P.info;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
