'use strict';
// Supermärkte und Baumärkte: Eingang mit Vordach und Namen, Einkaufswagen und Wagenboxen (2z_maerkte.py). Seite und Lage nach Luftbild, Aussehen nachempfunden, ohne Firmenzeichen.
const Maerkte = (() => {
  // Name: [Farbe, Schrift, Streifen, Aufschrift]
  const MARKE = { Aldi: ['#12306e', '#ffffff', '#e8762c', 'Aldi Süd'], Lidl: ['#0c50a0', '#ffe14a', '#d3202c'], Rewe: ['#bf1626', '#ffffff', '#8f0f1c'], Edeka: ['#f5d21c', '#1b4c98', '#1b4c98'], Netto: ['#f8dc12', '#c8182a', '#1d1f22'], Penny: ['#c0151f', '#ffffff', '#f3c81a'], Kaufland: ['#f1f1ee', '#c0151f', '#c0151f'], Metro: ['#15356d', '#f9d91c', '#f9d91c'], toom: ['#c3202a', '#ffffff', '#f1f1ee', 'toom Baumarkt'], Hagebau: ['#dd6417', '#ffffff', '#2c3034', 'Hagebaumarkt'], denns: ['#5b852c', '#ffffff', '#e9efdc', 'denn’s Biomarkt'], Denge: ['#f1f1ee', '#b5302a', '#3f7f45', 'Denge Dümpten'] };
  const NAMEN = Object.keys(MARKE), nr = n => Math.max(0, NAMEN.indexOf(n)); let stoff = null;

  // ---------- Bild: Namen und Glasfront
  function tafel() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.textBaseline = 'middle'; g.textAlign = 'center';
    NAMEN.forEach((n, i) => { const [a, s, b, t] = MARKE[n], x = i % 4 * 256, y = (i / 4 | 0) * 80; g.fillStyle = a; g.fillRect(x, y, 256, 80); g.fillStyle = s; g.font = '800 56px Overpass,sans-serif'; g.fillText(t || n, x + 128, y + 43, 236); });
    // Glasfront 12 m x 3 m: 85 Bildpunkte je Meter, Schiebetür in der Mitte
    const y = 248, h = 256, v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, '#6f7b80'); v.addColorStop(.35, '#4a5458'); v.addColorStop(1, '#2c3336'); g.fillStyle = v; g.fillRect(0, y, 1024, h);
    let z = 7; const w = () => (z = z * 16807 % 2147483647) / 2147483647;
    for (let k = 0; k < 9; k++) { const x = 30 + k * 116; if (Math.abs(x + 45 - 512) < 100) continue; g.fillStyle = '#5a5f5e'; g.fillRect(x, y + 92, 90, 140); for (let r = 0; r < 4; r++) for (let q = 0; q < 11; q++) { g.fillStyle = `hsl(${w() * 360 | 0} ${28 + w() * 30 | 0}% ${38 + w() * 22 | 0}%)`; g.fillRect(x + 3 + q * 7.8, y + 98 + r * 34, 6.4, 16 + w() * 10); } }
    g.fillStyle = '#e9ecdf'; for (let k = 0; k < 12; k++) g.fillRect(20 + k * 85, y + 26, 54, 5);
    g.fillStyle = 'rgba(190,208,216,.16)'; for (let k = 0; k < 7; k++) { const x = 60 + k * 150; g.beginPath(); g.moveTo(x + 60, y); g.lineTo(x + 105, y); g.lineTo(x + 5, y + h); g.lineTo(x - 40, y + h); g.fill(); }
    g.fillStyle = '#d9dcda'; g.fillRect(0, y, 1024, 9); g.fillRect(0, y + h - 12, 1024, 12); g.fillRect(0, y + 58, 1024, 6); for (let k = 0; k <= 12; k++) if (Math.abs(k * 85.3 - 512) > 90 || k === 6) g.fillRect(k * 85.3 - 3.5, y, 7, h); for (const x of [400, 616]) g.fillRect(x, y, 9, h);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (const x of [424, 528]) for (let k = 0; k < 6; k++) g.fillRect(x + k * 14, y + 142, 8, 5); g.fillStyle = '#2f8a4e'; g.fillRect(480, y + 66, 65, 20); g.fillStyle = '#fff'; g.font = '700 14px Overpass,sans-serif'; g.fillText('Eingang', 512, y + 77);
    const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const bild = () => stoff ||= pbr({ map: tafel(), roughness: .35, emissive: '#fff', emissiveIntensity: 1 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=texture2D(map,vMapUv).rgb*(.02+uNacht*.75);'); }, 'maerkte');

  // ---------- Formen: x längs der Wand, z nach draußen, 0 = Boden
  const wagen = (x, f) => [[kiste, '#a9aeb1', [x, .62, 0], [.72, .03, .5], MET], ...[-1, 1].map(s => [kiste, '#b4b9bc', [x, .79, s * .26], [.78, .3, .012], MET]), [kiste, '#b4b9bc', [x + .4, .78, 0], [.012, .28, .5], MET], [kiste, f, [x - .43, 1, 0], [.05, .06, .56], PLA], [kiste, '#8b9194', [x - .02, .2, 0], [.8, .04, .44], MET], ...[-1, 1].map(s => [kiste, '#8b9194', [x - .34, .52, s * .22], [.04, .9, .03], MET]), [kiste, '#2b2e30', [x, .08, 0], [.82, .1, .42], PLA]];
  const reihe = (n, x, f) => Array.from({ length: n }, (_, k) => wagen(x + k * .27, f)).flat();
  const FORMEN = { licht: () => form([[kiste, '#f6f4ea', [0, 0, 0], [1.3, .04, .3], [.4, 0, 6]]]), ...Object.fromEntries(NAMEN.flatMap((n, i) => [['wagen' + i, () => form(reihe(9, -1.05, MARKE[n][0]))], ['box' + i, () => { const f = MARKE[n][0]; return form([...[-1, 1].flatMap(s => [-1, 1].map(t => [kiste, '#8b9296', [s * 2.35, 1.1, t * 1.2], [.07, 2.2, .07], MET])), [kiste, '#c7d3d8', [0, 2.24, 0], [4.9, .05, 2.6], [.12, .1, 0]], ...[-1, 1].map(t => [kiste, f, [0, 2.2, t * 1.3], [4.94, .16, .05], LACK]), [kiste, '#b9c8ce', [-2.36, 1.2, 0], [.03, 1.5, 2.3], [.12, .1, 0]], ...[-1, 0, 1].map(t => [kiste, '#8b9296', [0, .3, t * 1.2], [4.5, .05, .05], MET]), ...reihe(11, -1.6, f).map(q => [q[0], q[1], [q[2][0], q[2][1], q[2][2] - .6], q[3], q[4]]), ...reihe(7, -1.6, f).map(q => [q[0], q[1], [q[2][0], q[2][1], q[2][2] + .6], q[3], q[4]])]); }]])) };
  /** Vordach mit Stützen, w = halbe Breite in dm */
  const vordach = (i, w) => { const k = 'dach' + i + '_' + w; FORMEN[k] ||= () => { const [f, , b] = MARKE[NAMEN[i]], h = w / 10 + .25; return form([[kiste, '#dfe2e0', [0, 3.13, 1.05], [2 * h, .14, 2.1], [.7, 0, 0]], [kiste, f, [0, 3.82, 1.05], [2 * h, 1.25, 2.1], LACK], [kiste, b, [0, 3.28, 1.07], [2 * h + .04, .14, 2.12], LACK], [kiste, '#c9cdca', [0, 4.47, 1.05], [2 * h + .06, .06, 2.16], [.6, .3, 0]], ...[-1, 1].map(s => [rohr, '#b9bfc2', [s * (h - .2), 1.55, 1.9], [.08, 3.1, .08], MET]), [kiste, '#4c5154', [0, .015, .9], [3, .02, 1.3], [.95, 0, 0]]]); }; return k; };

  // ---------- Kachel
  function lesen(T, m, b, X, Z) { T.maerkte = (m || []).map(([n, x, z, a, w, s]) => ({ n, x: X + x / 10, z: Z + z / 10, a: a / 1000, w, s })); T.wagenbox = (b || []).map(([x, z, a, n]) => ({ n, x: X + x / 10, z: Z + z / 10, a: a / 1000 })); }
  /** Punkt vor der Wand: l längs (rechts von innen gesehen), d nach draußen */
  const vor = (m, l, d) => { const c = Math.cos(m.a), s = Math.sin(m.a); return [m.x + c * d - s * l, m.z + s * d + c * l]; };
  const reihen = m => m.s ? [[...vor(m, m.s * (m.w / 10 + 2.6), .75), m.a, 1.7, .4]] : [];
  const in_ = (x, z, [ox, oz, a, l, b], r) => { const dx = x - ox, dz = z - oz, c = Math.cos(a), s = Math.sin(a); return Math.abs(dz * c - dx * s) < l + r && Math.abs(dx * c + dz * s) < b + r; };
  const teile = T => [...T.maerkte.flatMap(m => [...reihen(m), ...[-1, 1].map(s => [...vor(m, s * (m.w / 10 + .05), 1.9), m.a, .1, .1])]), ...T.wagenbox.map(b => [b.x, b.z, b.a + Math.PI / 2, 2.45, 1.3])];
  const blockt = (x, z, y) => { const T = kachelBei(x, z); if (!T || !T.marktfest) return false; for (const f of T.marktfest) if (in_(x, z, f, .2) && Math.abs(H(f[0], f[1]) - y) < 3) return true; return false; };
  /** Hier stehen weder Bäume noch Stadtmöbel */
  const besetzt = (T, x, z) => T.maerkte.some(m => in_(x, z, [...vor(m, 0, 1.5), m.a, m.w / 10 + (m.s ? 4.5 : 1), 2.5], 0)) || T.wagenbox.some(b => in_(x, z, [b.x, b.z, b.a + Math.PI / 2, 2.5, 1.3], 1));
  function bauen(T, gr, sperre) {
    if (!T.maerkte.length && !T.wagenbox.length) return; const l = [], p = [], n = [], u = [], ix = []; T.marktfest = teile(T);
    const feld = (m, b, y0, y1, d, [tx, ty, tw, th]) => { const k = p.length / 3, c = Math.cos(m.a), s = Math.sin(m.a); for (const [q, y, e, t] of [[b, y0, 0, 1], [-b, y0, 1, 1], [-b, y1, 1, 0], [b, y1, 0, 0]]) { const [x, z] = vor(m, q, d); p.push(x, y, z); n.push(c, 0, s); u.push((tx + e * tw) / 1024, 1 - (ty + t * th) / 512); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (const m of T.maerkte) {
      const i = nr(m.n), w = m.w / 10, y = [-w, -w / 2, 0, w / 2, w].map(q => H(...vor(m, q, 1.2))).sort((a, b) => a - b)[2], dreh = Math.PI / 2 - m.a; l.push([vordach(i, m.w), m.x, y, m.z, dreh, 1]);
      feld(m, w, y - .02, y + 3.06, .17, [512 - w * 85.3, 248, w * 170.6, 256]); const b = Math.min(1.9, w + .1), tx = i % 4 * 256, ty = (i / 4 | 0) * 80; feld(m, w + .25, y + 3.36, y + 4.44, 2.115, [tx + 2, ty + 2, 4, 76]); feld(m, b, y + 3.38, y + 3.38 + b * .55, 2.13, [tx + 2, ty + 2, 252, 76]);
      for (const q of w > 3 ? [-w / 2, w / 2] : [0]) { const [x, z] = vor(m, q, 1.1); l.push(['licht', x, y + 3.03, z, dreh, 1]); }
      for (const [x, z] of reihen(m)) l.push(['wagen' + i, x, H(x, z), z, dreh, 1]);
    }
    for (const b of T.wagenbox) l.push(['box' + nr(b.n), b.x, H(b.x, b.z), b.z, -b.a, 1]);
    for (const [x, z, a, q, d] of T.marktfest) for (let e = -q; e <= q + .01; e += .45) for (const t of d > 1 ? [-.9, 0, .9] : [0]) sperre(x - Math.sin(a) * e + Math.cos(a) * t, z + Math.cos(a) * e + Math.sin(a) * t, q > .2 ? .42 : .15);
    const e = Sport.zusammen(l, FORMEN); gr.add(e); T.marktnetz = [e]; if (!ix.length) return;
    const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setIndex(ix); const m = new THREE.Mesh(g, bild()); m.receiveShadow = true; gr.add(m); T.marktnetz.push(m);
  }
  return { lesen, besetzt, blockt, bauen, NAMEN };
})();
