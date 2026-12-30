'use strict';
// Tankstellen: Standorte und Dächer aus OpenStreetMap und dem 3D-Modell der Stadt (2z_tanken.py). Farbband, Zapfsäulen und Preistafel sind erfunden, ohne Firmennamen und Firmenfarben (2z_namen.py); die Preise sind erfunden.
const Tanken = (() => {
  // Sorte: [Farbe des Bandes, Streifen darunter, Schrift]
  const MARKE = { Sorte1: ['#2f6f73', '#e6e2d6', '#ffffff'], Sorte2: ['#4a5560', '#c9a25a', '#ffffff'], Sorte3: ['#7a4636', '#eadfc8', '#ffffff'], Sorte4: ['#e9e6dc', '#5d6b3c', '#2f3a34'] };
  const NAMEN = Object.keys(MARKE), LANG = 2.3, HALB = .6; let stoff = null;

  // ---------- Bild: Namen, Preistafeln, Farbbänder
  function tafel() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.textBaseline = 'middle';
    NAMEN.forEach((n, i) => { const [a, b, s] = MARKE[n], x = i % 4 * 256, y = (i / 4 | 0) * 96; g.fillStyle = a; g.fillRect(x, y, 256, 96); g.fillStyle = b; g.fillRect(x, y + 82, 256, 14); g.fillStyle = s; g.font = '800 58px Overpass,sans-serif'; g.textAlign = 'center'; g.fillText('Tankstelle', x + 128, y + 46, 236); g.fillStyle = a; g.fillRect(528 + i * 44, 300, 40, 157); g.fillStyle = b; g.fillRect(528 + i * 44, 457, 40, 37); });
    [[1.699, 1.639, 1.579], [1.729, 1.669, 1.599], [1.689, 1.629, 1.569], [1.719, 1.659, 1.609]].forEach((p, i) => { const x = i * 128; g.fillStyle = '#eceeec'; g.fillRect(x, 288, 128, 224); ['Super', 'Super E10', 'Diesel'].forEach((s, k) => { const y = 294 + k * 73; g.fillStyle = '#23272b'; g.font = '700 17px Overpass,sans-serif'; g.textAlign = 'left'; g.fillText(s, x + 8, y + 11); g.fillStyle = '#121416'; g.fillRect(x + 7, y + 22, 114, 44); g.fillStyle = '#ffd9a0'; g.font = '700 40px Overpass,sans-serif'; g.textAlign = 'right'; g.fillText(p[k].toFixed(2).replace('.', ','), x + 101, y + 47); g.font = '700 21px Overpass,sans-serif'; g.fillText('9', x + 116, y + 36); }); });
    const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const bild = () => stoff ||= pbr({ map: tafel(), roughness: .5, emissive: '#fff', emissiveIntensity: 1 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=texture2D(map,vMapUv).rgb*(.02+uNacht*.6);'); }, 'tanken');

  // ---------- Formen: x längs der Insel, 0 = Boden
  const saeule = (x, f) => [[kiste, '#e9ebea', [x, .98, 0], [.82, 1.66, .5], LACK], [kiste, f, [x, 1.9, 0], [.86, .24, .54], LACK], [kiste, '#3a3f44', [x, .24, 0], [.84, .18, .52], PLA], ...[-1, 1].flatMap(s => [[kiste, '#15191c', [x, 1.5, s * .253], [.6, .34, .02], [.25, .1, 0]], [kiste, '#bfe3c6', [x, 1.54, s * .266], [.42, .16, .008], [.3, 0, 3]], ...[['#1d1f21', -.27], ['#2f7d43', 0], ['#1d1f21', .27]].flatMap(([h, d]) => [[kiste, h, [x + d, 1.03, s * .3], [.09, .26, .1], PLA], [rohr, '#1b1d1f', [x + d + .07, .72, s * .3], [.018, .62, .018], PLA], [kiste, '#8f9599', [x + d, 1.05, s * .255], [.2, .4, .012], MET]])])];
  const FORMEN = { licht: () => form([[kiste, '#f6f4ea', [0, -.03, 0], [1.5, .05, .5], [.4, 0, 6]]]), ...Object.fromEntries(NAMEN.map((n, i) => ['insel' + i, () => { const f = MARKE[n][0]; return form([[kiste, '#b9b6ae', [0, .06, 0], [2 * LANG, .16, 2 * HALB], [.85, 0, 0]], ...[-1, 1].map(s => [kiste, '#e2c52c', [s * (LANG - .02), .1, 0], [.06, .1, 2 * HALB + .02], PLA]), ...saeule(-1.25, f), ...saeule(1.25, f), ...[-1, 1].map(s => [rohr, '#9aa0a4', [s * (LANG - .2), .52, 0], [.05, .9, .05], MET]), [kiste, '#2f3a40', [.45, .5, 0], [.36, .72, .36], PLA], [kiste, '#7fa6bf', [-.42, .36, 0], [.3, .3, .3], PLA]]); }])),
    ...Object.fromEntries(NAMEN.map((n, i) => ['tafel' + i, () => form([[kiste, MARKE[n][0], [0, 3.7, 0], [1.75, 3.3, .3], LACK], ...[-1, 1].map(s => [kiste, '#7e858a', [s * .7, 1.1, 0], [.16, 2.3, .16], MET]), [kiste, '#a7a49c', [0, .05, 0], [2, .16, .7], [.9, 0, 0]]])])) };
  const pfosten = h => FORMEN['pf' + h] ? 'pf' + h : (FORMEN['pf' + h] = () => form([[rohr, '#d9dcdb', [0, h / 20, 0], [.13, h / 10, .13], LACK]]), 'pf' + h);

  // ---------- Kachel
  function lesen(T, l, X, Z) { T.tanken = (l || []).map(([n, hoch, ring, inseln, tafel]) => { const R = []; for (let i = 0; i < ring.length; i += 2) R.push([X + ring[i] / 10, Z + ring[i + 1] / 10]); if (R.length > 3 && Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) < .05) R.pop(); const ort = ([x, z, a]) => ({ x: X + x / 10, z: Z + z / 10, a: a / 1000 }); return { n, nr: Math.max(0, NAMEN.indexOf(n)), hoch: hoch / 10, R, ring, inseln: inseln.map(ort), tafel: tafel ? ort(tafel) : null }; }); }
  const in_ = (o, x, z, l, b) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.a), s = Math.sin(o.a); return Math.abs(dx * c + dz * s) < l && Math.abs(dz * c - dx * s) < b; };
  const blockt = (x, z, y) => { const T = kachelBei(x, z); if (!T || !T.tanken) return false; for (const s of T.tanken) if (s.y !== undefined && Math.abs(s.y - y) < 3 && (s.inseln.some(i => in_(i, x, z, LANG + .25, HALB + .25)) || s.tafel && in_(s.tafel, x, z, 1.15, .55))) return true; return false; };
  /** Hier stehen weder Bäume noch Stadtmöbel */
  const besetzt = (T, x, z) => T.tanken.some(s => s.inseln.some(i => in_(i, x, z, LANG + 1, HALB + 1)) || s.tafel && in_(s.tafel, x, z, 2, 1.5));
  function bauen(T, gr, sperre) {
    if (!T.tanken.length) return; const l = [], p = [], n = [], u = [], ix = [];
    const feld = (a, b, y0, y1, hin, [tx, ty, tw, th]) => { const k = p.length / 3; for (const [q, y, s, t] of [[a, y0, 0, 1], [b, y0, 1, 1], [b, y1, 1, 0], [a, y1, 0, 0]]) { p.push(q[0], y, q[1]); n.push(hin[0], 0, hin[1]); u.push((tx + s * tw) / 1024, 1 - (ty + t * th) / 512); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (const s of T.tanken) {
      const R = s.R, roh = s.ring.length / 2, mx = Array.from({ length: roh }, (_, i) => s.ring[2 * i] / 10).reduce((a, b) => a + b, 0) / roh + T.kx * K, mz = Array.from({ length: roh }, (_, i) => s.ring[2 * i + 1] / 10).reduce((a, b) => a + b, 0) / roh + T.kz * K, y = s.y = H(mx, mz), oben = y + s.hoch, name = [s.nr % 4 * 256 + 2, (s.nr / 4 | 0) * 96 + 2, 252, 92], band = [532 + s.nr * 44, 302, 32, 190];
      let fl = 0; R.forEach((a, i) => { const b = R[(i + 1) % R.length]; fl += a[0] * b[1] - b[0] * a[1]; }); const v = fl > 0 ? 1 : -1, seiten = [];
      R.forEach((a, i) => { const b = R[(i + 1) % R.length], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l0 < .3) return; const t = [(b[0] - a[0]) / l0, (b[1] - a[1]) / l0], hin = [t[1] * v, -t[0] * v], [A, B] = v > 0 ? [b, a] : [a, b], raus = (q, d, e) => [q[0] + hin[0] * d + (B[0] - A[0]) / l0 * e, q[1] + hin[1] * d + (B[1] - A[1]) / l0 * e]; feld(raus(A, .09, -.09), raus(B, .09, .09), oben - .78, oben + .1, hin, band); seiten.push([l0, A, B, raus]); });
      seiten.sort((a, b) => b[0] - a[0]); const weit = s.tafel ? ([, A, B]) => Math.hypot((A[0] + B[0]) / 2 - s.tafel.x, (A[1] + B[1]) / 2 - s.tafel.z) : () => 0; for (const [l0, A, B, raus] of seiten.filter(q => q[0] > 4).sort((a, b) => weit(a) - weit(b)).slice(0, 3)) { const hin = [raus([0, 0], 1, 0), 0][0]; feld(raus(A, .12, l0 / 2 - 1), raus(A, .12, l0 / 2 + 1), oben - .72, oben + .04, hin, name); }
      for (const i of s.inseln) { const g = H(i.x, i.z) - .01; l.push(['insel' + s.nr, i.x, g, i.z, -i.a, 1], [pfosten(Math.round((oben - .35 - g) * 10)), i.x, g, i.z, 0, 1]); const c = Math.cos(i.a), q = Math.sin(i.a); for (const d of [-1.9, 1.9]) l.push(['licht', i.x - q * d, oben - .36, i.z + c * d, -i.a, 1]); for (let k = -LANG; k <= LANG + .01; k += .46) for (const w of [-.35, .35]) sperre(i.x + c * k - q * w, i.z + q * k + c * w, .3); }
      if (s.tafel) { const o = s.tafel, g = H(o.x, o.z), c = Math.cos(o.a), q = Math.sin(o.a); l.push(['tafel' + s.nr, o.x, g, o.z, -o.a, 1]); for (const t of [1, -1]) { const P = e => [o.x + c * e * t - q * .165 * t, o.z + q * e * t + c * .165 * t], hin = [-q * t, c * t], a = P(-.82), b = P(.82); feld(a, b, g + 4.68, g + 5.29, hin, name); feld(P(-.74), P(.74), g + 2.12, g + 4.62, hin, [s.nr % 4 * 128, 288, 128, 224]); } for (const e of [-.8, 0, .8]) sperre(o.x + c * e, o.z + q * e, .4); }
    }
    const e = Sport.zusammen(l, FORMEN); gr.add(e); const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setIndex(ix); const m = new THREE.Mesh(g, bild()); m.receiveShadow = true; gr.add(m); T.tankennetz = [e, m];
  }
  return { lesen, besetzt, blockt, bauen, NAMEN };
})();
