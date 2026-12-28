'use strict';
// Leinpfad an der Ruhr (werkzeuge/2r_leinpfad.py): Bruchsteinmauer unter der Mendener Straße, niedrige Uferkante aus Naturstein mit Grasbüscheln, Fender am Bootshaus.
const Leinpfad = (() => {
  const STEIN = hell('#c9c2b4', .62), KRONE = hell('#d6d0c2', .8), KANTE = hell('#cfc8ba', .78), GRAS = hell('#fff', .8), HANG = hell('#fff', .8), GUMMI = farbe('#17191a');
  /** Ein Stück Uferkante (8, h = Streifen bis zum Weg) oder Mauer (9) ins Netz der Kachel; rechts der Laufrichtung liegt das Land, ya und ye sind die Oberkanten */
  function stueck(G, art, h, x1, z1, x2, z2, ya, ye) {
    const l = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / l, uz = (z2 - z1) / l; if (!(l > .2)) return; const laengs = ux * x1 + uz * z1; // Muster läuft über die Stücke weiter
    const ort = (s, q) => [x1 + ux * s - uz * q, z1 + uz * s + ux * q], P = (s, q, y) => { const [x, z] = ort(s, q); return [x, y, z]; }, zumWasser = [uz, 0, -ux], oben = [0, 1, 0]; G.wand = [0, 0, 0, 0];
    if (art === 9) {
      const kopf = (s, y) => Math.max(y, H(...ort(s, .5)) + .12), a = kopf(0, ya), b = kopf(l, ye), f = Math.min(H(...ort(0, -.3)), H(...ort(l, -.3))) - .5, M = .42;
      G.art = [E.kopfstein, 0, -1, 0]; G.platte([P(0, -.3, f), P(l, -.3, f), P(l, -.16, b), P(0, -.16, a)], zumWasser, STEIN, [[laengs * M, f * M], [(laengs + l) * M, f * M], [(laengs + l) * M, b * M], [laengs * M, a * M]]);
      G.art = [E.beton, 0, -1, 0]; for (const [q, y0, y1] of [[-.24, -.14, .05]]) G.platte([P(0, q, a + y0), P(l, q, b + y0), P(l, q, b + y1), P(0, q, a + y1)], zumWasser, KRONE); G.platte([P(0, -.24, a + .05), P(l, -.24, b + .05), P(l, .22, b + .05), P(0, .22, a + .05)], oben, KRONE);
      G.art = [E.wald, 0, -1, 0]; const hinten = s => Math.min(kopf(s, s ? ye : ya), H(...ort(s, 3.4)) + .03); G.platte([P(0, .2, a + .02), P(l, .2, b + .02), P(l, 3.4, hinten(l)), P(0, 3.4, hinten(0))], oben, HANG);
      for (const [s, y] of [[0, a], [l, b]]) { G.art = [E.kopfstein, 0, -1, 0]; const w = s ? 1 : -1; G.platte([P(s, -.3, f), P(s, 3.4, f), P(s, 3.4, hinten(s)), P(s, .2, y), P(s, -.16, y)].slice(0, 4), [ux * w, 0, uz * w], STEIN); } return;
    }
    const a = ya - .06, b = ye - .06, tief = Math.min(H(...ort(0, -1.6)), H(...ort(l, -1.6))) - .3, M = .5; G.art = [E.kopfstein, 0, -1, 0];
    G.platte([P(0, -.12, tief), P(l, -.12, tief), P(l, -.05, b), P(0, -.05, a)], zumWasser, KANTE, [[laengs * M, tief * M], [(laengs + l) * M, tief * M], [(laengs + l) * M, b * M], [laengs * M, a * M]]);
    G.platte([P(0, -.05, a), P(l, -.05, b), P(l, .42, b + .02), P(0, .42, a + .02)], oben, KANTE, [[laengs * M, 0], [(laengs + l) * M, 0], [(laengs + l) * M, .47 * M], [laengs * M, .47 * M]]);
    if (Math.hypot(x1 + 2135, z1 - 2818) < 55 && Math.floor(laengs / 7) !== Math.floor((laengs + l) / 7)) { G.art = [E.beton, 5, -1, 0]; for (let i = 0; i < 8; i++) { const w = [i, i + 1].map(k => k / 8 * 6.2832), R = w.map(v => [-.36 + Math.cos(v) * .24, a - .42 + Math.sin(v) * .24]), m = (w[0] + w[1]) / 2; G.platte([P(.4, ...R[0]), P(1.3, ...R[0]), P(1.3, ...R[1]), P(.4, ...R[1])], [-uz * Math.cos(m), Math.sin(m), ux * Math.cos(m)], GUMMI); if (i % 2) for (const e of [.4, 1.3]) G.platte([P(e, -.36, a - .42), P(e, ...R[0]), P(e, ...R[1])], [ux * (e > 1 ? 1 : -1), 0, uz * (e > 1 ? 1 : -1)], GUMMI); } }
    if (h > .5) { G.art = [E.rasen, 0, -1, 0]; G.platte([P(0, .42, a), P(l, .42, b), P(l, h, b + .04), P(0, h, a + .04)], oben, GRAS); }
  }
  return { stueck, STEIN };
})();
