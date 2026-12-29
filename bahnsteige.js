'use strict';
// Bahnsteigdächer des Hauptbahnhofs und der S-Bahnhöfe Styrum und Mülheim West: Lage, Größe und Farbe nach dem Luftbild, Stützen, Bänke, Wetterschutz und Namensschilder
const Bahnsteige = (() => {
  // dach: Mittellinie x, z, x, z, Breite; treppen: Aufgänge aus der Unterführung, dort stehen die Stützen paarweise daneben
  const HALTE = [
    { n: 'Mülheim (Ruhr) Hbf', m: [-2627, 173.5], farbe: '#8f928f', licht: null, daecher: [
      { dach: [-2648.3, 157, -2597.9, 170.4, 11], treppen: [[-2637, 160.4, -2628.7, 162.7], [-2608.7, 167.5, -2618.6, 164.8], [-2621.6, 167.6, -2618, 167]] },
      { dach: [-2654, 176.2, -2603.4, 190.6, 10.8], treppen: [[-2642.9, 180.1, -2635.4, 182.4], [-2614.7, 187.6, -2623.7, 185.1], [-2632.9, 179.7, -2636, 179]] }] },
    { n: 'Mülheim (Ruhr)-Styrum', m: [-4903, -1874], farbe: '#e6e6df', licht: null, daecher: [
      { dach: [-4929.5, -1895, -4886.5, -1872.2, 7], treppen: [[-4916, -1887, -4908, -1883]] },
      { dach: [-4937.4, -1879.9, -4869, -1843.9, 7.7], treppen: [[-4924, -1871, -4916, -1867]] }] },
    { n: 'Mülheim (Ruhr) West', m: [-3642, -780], farbe: '#55524f', licht: '#a9aeb0', daecher: [
      { dach: [-3663.9, -793.9, -3641.3, -755.3, 10.8], treppen: [[-3655, -778, -3659, -784], [-3652, -772, -3648, -765]] },
      { dach: [-3642.9, -806.2, -3620.9, -767.7, 10.6], treppen: [[-3634, -790, -3638, -796], [-3631, -784, -3627, -777]] }] }];
  const HOCH = 3.7, STAHL = [.5, .5, 0], GRAU = '#5b6165'; let warten = 0;
  const strecke = (x, z, [ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az), t = Math.min(l, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) / l; return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); };
  /** Stützen, Bänke und Schilder eines Dachs festlegen: t entlang, q quer */
  function planen(D) {
    const [ax, az, bx, bz, b] = D.dach, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.round(l / 8), P = (t, q) => [ax + ux * t - uz * q, az + uz * t + ux * q]; Object.assign(D, { l, ux, uz, P, b, stuetzen: [], baenke: [], namen: [], schutz: [], n });
    const nah = (t, r) => D.treppen.some(s => strecke(...P(t, 0), s) < r);
    for (let i = 0; i < n; i++) { const t = l * (i + .5) / n; if (nah(t, 3)) D.stuetzen.push([t, b / 2 - 1], [t, 1 - b / 2]); else { D.stuetzen.push([t, 0]); if (t + 4 < l && !nah(t + 3, 4.2)) (i % 3 === 1 ? D.schutz : i % 3 === 2 ? D.baenke : D.namen).push(t + 4); } }
    D.fest = [...D.stuetzen.map(([t, q]) => [t, q, .16, .16]), ...D.baenke.map(t => [t, 0, 1.3, .3]), ...D.schutz.map(t => [t, 0, 1.6, .1])];
  }
  for (const h of HALTE) h.daecher.forEach(planen);
  function blockt(x, z, y) {
    for (const h of HALTE) if (Math.abs(x - h.m[0]) < 60 && Math.abs(z - h.m[1]) < 60) for (const D of h.daecher) { const [ax, az] = D.dach, t = (x - ax) * D.ux + (z - az) * D.uz, q = -(x - ax) * D.uz + (z - az) * D.ux; if (t < 0 || t > D.l || Math.abs(q) > D.b / 2 || Math.abs(y - H(x, z)) > 1.6) continue; for (const [a, c, l, w] of D.fest) if (Math.abs(t - a) < l + .25 && Math.abs(q - c) < w + .25) return true; } return false;
  }
  function tafel(text) { const c = leinwand(1024, 128, g => { g.fillStyle = '#16337a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.font = '600 76px Overpass, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 68, 984); }), t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return pbr({ map: t, roughness: .5 }); }
  function bauen(h) {
    const [mx, mz] = h.m, G = new THREE.Group(), teile = [], schilder = [];
    for (const D of h.daecher) {
      const w = -Math.atan2(D.uz, D.ux), y0 = t => H(...D.P(t, 0)), Y = t => y0(0) + (y0(D.l) - y0(0)) * t / D.l + HOCH, ort = (t, q, y) => { const [x, z] = D.P(t, q); return [x - mx, y, z - mz]; }, r = [0, w, 0], k = (t, q, y, lang, hoch, breit, farbe, art = STAHL) => teile.push([kiste, farbe, ort(t, q, y), [lang, hoch, breit], art, r]);
      for (let i = 0, n = Math.ceil(D.l / 12); i < n; i++) { const a = D.l * (i + .5) / n, s = D.l / n + .02; k(a, 0, Y(a) + .1, s, .2, D.b, '#b9bab4', [.7, 0, 0]); k(a, 0, Y(a) + .22, s, .05, D.b - .3, h.farbe, [.8, 0, 0]); if (h.licht && i && i < n - 1) k(a, 0, Y(a) + .26, s * .8, .06, D.b * .42, h.licht, [.5, .1, 0]); for (const q of [-1, 1]) { k(a, q * D.b / 2, Y(a) + .06, s, .42, .1, '#d9d9d3', [.6, 0, 0]); k(a, q * D.b * .28, Y(a) - .03, s - 1.6, .05, .14, '#fff6dc', [.4, 0, .8]); } k(a, 0, Y(a) - .12, s, .24, .22, GRAU); }
      for (const [t, q] of D.stuetzen) { const g = H(...D.P(t, q)); k(t, q, (g + Y(t)) / 2, .22, Y(t) - g, .22, GRAU); if (!q) for (const v of [-1, 1]) { const o = ort(t, v * D.b * .2, Y(t) - .22); teile.push([kiste, GRAU, o, [.14, .16, D.b * .42], STAHL, r]); } }
      for (const t of D.baenke) { const g = y0(t); for (const v of [-1.05, -.35, .35, 1.05]) k(t + v, 0, g + .46, .56, .05, .46, '#3c5a86', [.45, 0, 0]); k(t, 0, g + .4, 2.6, .06, .1, GRAU); for (const v of [-.9, .9]) k(t + v, 0, g + .2, .08, .4, .3, GRAU); }
      for (const t of D.schutz) { const g = y0(t); k(t, 0, g + 1.15, 3, 1.7, .04, '#a9c0c4', [.1, .2, 0]); for (const v of [-1.5, 0, 1.5]) k(t + v, 0, g + 1.05, .07, 2.1, .09, GRAU); k(t, 0, g + 2.1, 3.1, .08, .1, GRAU); }
      for (const t of D.namen) { k(t, 0, Y(t) - .75, 3.7, .52, .06, '#c9cbc6'); for (const v of [-1.5, 1.5]) k(t + v, 0, Y(t) - .3, .05, .5, .05, GRAU); for (const s of [0, 1]) schilder.push([ort(t, s ? -.04 : .04, Y(t) - .75), w + s * Math.PI]); }
    }
    const K = new THREE.Mesh(form(teile), dingMat); K.castShadow = K.receiveShadow = true; G.add(K); const mat = tafel(h.n), F = new THREE.PlaneGeometry(3.6, .45); for (const [p, w] of schilder) { const f = new THREE.Mesh(F, mat); f.position.set(...p); f.rotation.y = w; G.add(f); }
    G.position.set(mx, 0, mz); szene.add(G); h.g = G;
  }
  function bild(R) { if (warten-- > 0) return; warten = 20; for (const h of HALTE) { const w = Math.hypot(R.x - h.m[0], R.z - h.m[1]); if (h.g) h.g.visible = w < (FERN ? 330 : 700); else if (w < (FERN ? 300 : 600)) return bauen(h); } }
  /** Die einfachen grauen Dächer der Karte an diesen Stellen entfallen, sie lägen über den gebauten */
  function lesen(d, X, Z) { const D = HALTE.flatMap(h => h.daecher); d.b = d.b.filter(b => { if (b[3] !== 3 || !Array.isArray(b[8])) return true; const p = b[8], n = p.length / 2; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] / 10 / n; z += p[i + 1] / 10 / n; } return !D.some(q => strecke(X + x, Z + z, q.dach) < 4); }); }
  return { bild, blockt, lesen, HALTE };
})();
