'use strict';
// Die gelbe U18: hochflurige Stadtbahn, zwei gekuppelte Gelenkwagen. Alle vier Hälften sind gleich: vorn Führerstand mit Kupplung, hinten der Balg über dem mittleren Drehgestell.
const Stadtbahn = (() => {
  const L = 13.5, B = 1.325, BODEN = .9, GELB = '#f2c500'; let g = null; // B: halbe Breite, BODEN: Fußboden über dem Ursprung, eben mit dem Bahnsteig
  const ist = M => M.art === 1 && M.linie === 'U18';
  function form1() {
    if (g) return g; const u = .52, o = 3.42, r = .42, b0 = -L / 2 + .3, b1 = L / 2 - .22, k0 = 1.15, t = [], glas = [.07, .1, 0], hell = [.08, 0, 5], lang = b1 - k0 - b0, mitte = (b0 + b1 - k0) / 2, dunkel = '#14181c';
    const P = new THREE.Shape(); P.moveTo(-B + .08, u); P.lineTo(B - .08, u); P.lineTo(B, u + .5); P.lineTo(B, o - r); P.quadraticCurveTo(B, o, B - r, o); P.lineTo(-B + r, o); P.quadraticCurveTo(-B, o, -B, o - r); P.lineTo(-B, u + .5); P.closePath();
    t.push([new THREE.ExtrudeGeometry(P, { depth: 1, bevelEnabled: false, curveSegments: 5 }).rotateY(Math.PI / 2), GELB, [b0, 0, 0], [lang, 1, 1], LACK], [kiste, '#8f9693', [mitte, o - .01, 0], [lang - .05, .07, B * 1.35], PLA], [kiste, '#2a2e31', [0, u - .07, 0], [L - 1.4, .3, B * 1.75], PLA]);
    for (const z of [-1, 1]) t.push([kiste, '#33383a', [mitte, 1.0, z * (B + .003)], [lang, .07, .012], PLA]); // schmale dunkle Leiste in Bodenhöhe
    // Seite: F Fenster, T Doppeltür, G Lüftungsgitter der Geräte hinter dem Führerstand
    let x = b0 + .12; for (const [art, w] of [['F', 1.5], ['T', 1.45], ['F', 1.75], ['F', 1.75], ['T', 1.45], ['F', 1.75], ['G', .75], ['S', .85]]) {
      for (const z of [-1, 1]) { const q = z * (B + .008), m = x + w / 2;
        if (art === 'T') { t.push([kiste, '#d9ad00', [m, 1.93, q], [w - .06, 2.1, .02], LACK], [kiste, '#25292b', [m, 1.93, q + z * .008], [.03, 2.06, .012], PLA]); for (const s of [-1, 1]) t.push([kiste, '#2f383f', [m + s * w * .235, 2.1, q + z * .012], [w * .36, 1.36, .012], hell]); }
        else if (art === 'G') { t.push([kiste, '#1c1f20', [m, 2.15, q], [w - .14, .95, .02], PLA]); for (let i = 0; i < 6; i++) t.push([kiste, '#5e6668', [m, 1.76 + i * .15, q + z * .012], [w - .2, .035, .012], MET]); }
        else t.push([kiste, dunkel, [m, 2.13, q], [w - .14, 1.1, .02], glas], [kiste, '#39434c', [m, art === 'S' ? 2.13 : 2.03, q + z * .012], [w - .26, art === 'S' ? .96 : .76, .012], art === 'S' ? glas : hell]);
      } x += w; }
    // Führerstand: steile Scheibe, darunter gelb mit Stoßfänger und Kupplung
    { const G = new THREE.BoxGeometry(1, 1, 1, 1, 4, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { const y = p.getY(i) + .5; p.setX(i, .5 - Math.max(0, y - .4) * .5); p.setZ(i, p.getZ(i) * .86); } G.computeVertexNormals(); t.push([G, GELB, [b1 - k0 / 2, (u + o) / 2 - .02, 0], [k0, o - u - .04, B * 2], LACK]); }
    const nh = o - u - .04, vorn = y => b1 - k0 / 2 + k0 * (.5 - Math.max(0, (y - u) / nh - .4) * .5), schraeg = (y0, y1, b, dick, farbe, art, vor = .01) => { const w = Math.atan2(vorn(y0) - vorn(y1), y1 - y0); t.push([kiste, farbe, [(vorn(y0) + vorn(y1)) / 2 + vor, (y0 + y1) / 2, 0], [dick, Math.hypot(y1 - y0, vorn(y0) - vorn(y1)), b], art, [0, 0, w]]); };
    schraeg(1.62, 2.78, B * 1.62, .04, '#0d1114', glas); schraeg(2.84, 3.2, B * 1.5, .05, '#0d1114', glas); schraeg(1.64, 2.76, .05, .05, '#24282a', PLA, .02);
    t.push([kiste, '#2b2f31', [b1 - .02, .82, 0], [.14, .26, B * 1.7], PLA], [kiste, '#3a3f42', [b1 + .1, .62, 0], [.32, .2, .34], MET], [kiste, '#22262a', [b1 + .2, .62, 0], [.1, .3, .42], MET]);
    for (const z of [-1, 1]) t.push([kugelF, '#fff6dc', [b1 - .01, 1.24, z * B * .62], [.05, .11, .11], [.2, 0, 9]], [kugelF, '#c01010', [b1 - .01, 1.24, z * B * .43], [.04, .07, .07], [.3, 0, .8]]);
    // Balg und Drehgestelle; das mittlere teilen sich beide Hälften
    t.push([kiste, '#1b1d1f', [b0 - .15, (u + o) / 2 + .02, 0], [.42, o - u - .22, B * 1.78], PLA]); for (const [x, halb] of [[L * .27, 0], [b0 - .1, 1]]) { t.push([kiste, '#202326', [x, .4, 0], [halb ? 1.2 : 2.5, .42, 1.6], PLA]); for (const e of halb ? [.9] : [-.95, .95]) for (const z of [-.72, .72]) t.push([rohr, '#3a3d3f', [x + e, .33, z], [.33, .12, .33], MET, [Math.PI / 2, 0, 0]]); }
    t.push([kiste, '#4a5052', [1.2, o + .13, 0], [2.6, .2, 1.5], PLA], [kiste, '#33383b', [-2.6, o + .1, 0], [1.7, .16, 1.2], PLA], [rohr, '#55595b', [-2.95, o + .5, 0], [.02, 1.0, .02], MET, [0, 0, .85]], [rohr, '#55595b', [-2.92, o + 1.02, 0], [.02, .85, .02], MET, [0, 0, -.8]], [kiste, '#2b2d2e', [-2.6, o + 1.31, 0], [.18, .04, 1.4], MET]);
    return g = { g: form(t), L };
  }
  return { ist, form: form1, L, B, BODEN };
})();
