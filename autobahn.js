'use strict';
// Autobahn: Lärmschutzwände, Leitplanken und Betonmauern an ihren Stellen aus Karte und Luftbild, dazu Schilderbrücken und die blauen Schilder für Ausfahrten und Auffahrten.
const Autobahn = (() => {
  const ZINK = farbe('#a9b0b5'), PFOSTEN = farbe('#6d7479'), TRAEGER = farbe('#4d5559'), MAUER = hell('#c9c6bd', 1.05), WANDFARBEN = ['#8d9b86', '#b3a88f', '#98a3a6'].map(s => hell(s, 1.15)), PROFIL = FERN ? [[.42, 0], [.585, .07], [.75, 0]] : [[.42, 0], [.5, .075], [.585, .015], [.67, .075], [.75, 0]];
  let liste = [], uhr = 0; const stehen = new Map(), bilder = new Map();
  /** Ein Stück Wand (3), Leitplanke (4) oder Betonmauer (5) ins Netz der Kachel; y1, y2 nur auf Brücken. Die Fahrbahn liegt rechts der Laufrichtung */
  function zaun(G, art, h, x1, z1, x2, z2, y1, y2) {
    const l = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / l, uz = (z2 - z1) / l, a = y1 ? y1 : H(x1, z1), b = y1 ? y2 : H(x2, z2); if (!(l > .3)) return;
    const P = (s, q, y) => [x1 + ux * s - uz * q, a + (b - a) * s / l + y, z1 + uz * s + ux * q], seite = [-uz, 0, ux], unten = y1 ? art === 4 ? .05 : art === 5 ? 0 : -.5 : -.6;
    const pfahl = (s, q, br, t, y, f) => { for (const w of [1, -1]) G.platte([P(s - br, q + t * w, unten), P(s + br, q + t * w, unten), P(s + br, q + t * w, y), P(s - br, q + t * w, y)], [seite[0] * w, 0, seite[2] * w], f); for (const w of [1, -1]) G.platte([P(s + br * w, q - t, unten), P(s + br * w, q + t, unten), P(s + br * w, q + t, y), P(s + br * w, q - t, y)], [ux * w, 0, uz * w], f); };
    if (art === 4) {
      G.art = [E.beton, 7, -1, 0]; G.wand = [0, 0, 0, 0];
      for (let i = 1; i < PROFIL.length; i++) { const [y0, q0] = PROFIL[i - 1], [y3, q3] = PROFIL[i]; G.platte([P(0, q0 + .06, y0), P(l, q0 + .06, y0), P(l, q3 + .06, y3), P(0, q3 + .06, y3)], [seite[0], (q0 - q3) * -2, seite[2]], ZINK); }
      G.platte([P(0, .055, .42), P(l, .055, .42), P(l, .055, .75), P(0, .055, .75)], [-seite[0], 0, -seite[2]], ZINK); for (let s = Math.min(2, l / 2); s < l; s += 4) pfahl(s, 0, .03, .05, .72, PFOSTEN); return;
    }
    if (art === 5) { // Betonmauer: unten breit, oben schmal
      G.art = [E.beton, 5, 0, .8]; G.wand = [0, 0, 0, 0]; const Q = FERN ? [[unten, .3], [h, .13]] : [[unten, .32], [.26, .3], [.4, .19], [h, .12]];
      for (const w of [1, -1]) for (let i = 1; i < Q.length; i++) { const [y0, q0] = Q[i - 1], [y3, q3] = Q[i], n = Math.min(1, (q0 - q3) / (y3 - y0)); G.platte([P(0, q0 * w, y0), P(l, q0 * w, y0), P(l, q3 * w, y3), P(0, q3 * w, y3)], [seite[0] * w, n, seite[2] * w], MAUER); }
      G.platte([P(0, -.12, h), P(l, -.12, h), P(l, .12, h), P(0, .12, h)], [0, 1, 0], MAUER); return;
    }
    const f = WANDFARBEN[Math.abs(Math.round((x1 + z1) / 420)) % 3]; G.art = [E.beton, 0, -1, 0]; G.wand = [l, h, 0, .3];
    for (const w of [1, -1]) G.platte([P(0, .06 * w, unten), P(l, .06 * w, unten), P(l, .06 * w, h), P(0, .06 * w, h)], [seite[0] * w, 0, seite[2] * w], f, [[0, unten], [l, unten], [l, h], [0, h]]);
    G.platte([P(0, -.06, h), P(l, -.06, h), P(l, .06, h), P(0, .06, h)], [0, 1, 0], f); G.art = [E.beton, 7, -1, 0]; pfahl(0, 0, .09, .13, h + .06, TRAEGER);
  }
  function tafel(art, nr, name, weit) {
    const s = art + nr + name; if (bilder.has(s)) return bilder.get(s);
    const B = [320, 480, 256][art], T = [160, 300, 256][art], c = document.createElement('canvas'); c.width = B; c.height = T; const g = c.getContext('2d'), text = (t, x, y, p, m) => { g.font = `700 ${p}px Overpass,sans-serif`; g.fillText(t, x, y, m); }; g.fillStyle = '#fff'; g.fillRect(0, 0, B, T); g.fillStyle = '#0a4f9e'; g.beginPath(); g.roundRect(6, 6, B - 12, T - 12, 14); g.fill(); g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle';
    if (art === 0) { text('Ausfahrt', 20, 58, 46, 220); text(nr, 20, 116, 40); g.lineWidth = 15; g.beginPath(); g.moveTo(222, 128); g.lineTo(286, 64); g.stroke(); g.beginPath(); g.moveTo(298, 46); g.lineTo(250, 54); g.lineTo(290, 96); g.fill(); }
    else if (art === 1) { g.lineWidth = 9; g.beginPath(); g.moveTo(44, 118); g.lineTo(44, 40); g.moveTo(44, 92); g.quadraticCurveTo(46, 70, 80, 48); g.stroke(); text(nr, 112, 82, 62); text(name, 34, 172, 62, B - 68); text(weit + ' m', 34, 246, 50); }
    else { g.lineWidth = 11; for (const w of [-1, 1]) { g.beginPath(); g.moveTo(128 + w * 26, 34); g.lineTo(128 + w * 74, 222); g.moveTo(128 + w * 11, 34); g.lineTo(128 + w * 20, 222); g.stroke(); } g.lineWidth = 15; g.beginPath(); g.moveTo(40, 100); g.lineTo(216, 100); g.stroke(); }
    const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = { m: pbr({ map: t, roughness: .5 }), b: [2.4, 4, 1.2][art], h: [1.2, 2.5, 1.2][art] }; bilder.set(s, m); return m;
  }
  /** Tafel der Schilderbrücke: Autobahn und Ziel, auf der zweiten die nächste Ausfahrt */
  function grosse(ref, ziel, nr) {
    const s = 'b' + ref + ziel + nr; if (bilder.has(s)) return bilder.get(s);
    const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d'), text = (t, x, y, p, m) => { g.font = `700 ${p}px Overpass,sans-serif`; g.fillText(t, x, y, m); }; g.fillStyle = '#fff'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#0a4f9e'; g.beginPath(); g.roundRect(6, 6, 372, 244, 14); g.fill(); g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle';
    if (nr) { text(nr, 28, 54, 46); text(ziel, 28, 122, 58, 328); } else { g.lineWidth = 4; g.beginPath(); g.roundRect(26, 24, 118, 56, 10); g.stroke(); text(ref, 38, 55, 42, 96); text(ziel, 28, 122, 58, 328); }
    g.lineWidth = 11; g.save(); g.translate(192, 206); g.rotate(nr ? .8 : 0); g.beginPath(); g.moveTo(0, 32); g.lineTo(0, -14); g.stroke(); g.beginPath(); g.moveTo(0, -38); g.lineTo(-20, -8); g.lineTo(20, -8); g.fill(); g.restore();
    const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = pbr({ map: t, roughness: .5 }); bilder.set(s, m); return m;
  }
  const kasten = new THREE.BoxGeometry(1, 1, 1), flaeche = new THREE.PlaneGeometry(3.9, 2.6);
  /** Schilderbrücke über einer Fahrbahn: zwei Pfosten, Fachwerkträger und blaue Tafeln über den Spuren */
  function bruecke([, x, z, kurs, ref, ziel, halb, hoch, nr, name]) {
    const g = new THREE.Group(), y = hoch || H(x, z), b = halb + .95; g.position.set(x + Math.cos(kurs) * .5, y, z + Math.sin(kurs) * .5); /* links steht der Pfosten dicht am Asphalt, rechts hinter der Leitplanke */ g.rotation.y = -kurs; stahl ||= pbr({ color: '#8f979c', roughness: .5, metalness: .5 });
    const teil = (w, h, t, px, py, pz, dreh = 0) => { const m = new THREE.Mesh(kasten, stahl); m.scale.set(w, h, t); m.position.set(px, py, pz); m.rotation.z = dreh; m.castShadow = true; g.add(m); };
    for (const w of [-1, 1]) { const fuss = hoch ? 0 : H(g.position.x + Math.cos(kurs) * b * w, g.position.z + Math.sin(kurs) * b * w) - y; teil(.34, 7.5 - fuss, .34, b * w, (7.5 + fuss) / 2 - .2, 0); }
    for (const u of [6.1, 7.2]) teil(2 * b, .16, .5, 0, u, 0); const n = FERN ? 4 : 8, s = 2 * b / n; for (let i = 0; i < n; i++) teil(.09, Math.hypot(s, 1.1), .09, -b + s * (i + .5), 6.65, 0, (i % 2 ? 1 : -1) * Math.atan2(s, 1.1));
    const tafeln = [[grosse(ref, ziel, ''), nr ? -halb * .42 : 0], ...(nr ? [[grosse(ref, name, nr), halb * .42]] : [])]; for (const [m, u] of tafeln) { const f = new THREE.Mesh(flaeche, m); f.position.set(u, 6.6, .36); g.add(f); teil(3.9, 2.6, .06, u, 6.6, .31); }
    szene.add(g); return g;
  }
  let stahl; const pfosten = new THREE.CylinderGeometry(.05, .05, 1, 8).translate(0, .5, 0);
  function schild(S) {
    if (S[0] === 3) return bruecke(S); const [art, x, z, kurs, nr, name, weit] = S;
    const g = new THREE.Group(), t = tafel(art, nr, name, weit); stahl ||= pbr({ color: '#8f979c', roughness: .5, metalness: .5 }); g.position.set(x, H(x, z), z); g.rotation.y = -kurs;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(t.b, t.h), t.m), r = new THREE.Mesh(new THREE.BoxGeometry(t.b, t.h, .05), stahl); f.position.set(0, 1.9 + t.h / 2, .09); r.position.set(0, 1.9 + t.h / 2, .06); r.castShadow = true; g.add(f, r); for (const u of art === 2 ? [0] : [-t.b * .32, t.b * .32]) { const p = new THREE.Mesh(pfosten, stahl); p.position.set(u, -.3, 0); p.scale.y = 2.2 + t.h; p.castShadow = true; g.add(p); } szene.add(g); return g;
  }
  function bild(R) { if (uhr-- > 0) return; uhr = 30; for (const s of liste) { const d = Math.hypot(s[1] - R.x, s[2] - R.z), g = stehen.get(s); if (d < 320 && !g) stehen.set(s, schild(s)); else if (d > 420 && g) { szene.remove(g); stehen.delete(s); } } }
  const laden = async () => { try { liste = await holen('autobahn.json'); } catch { liste = []; } };
  return { zaun, bild, laden, get schilder() { return liste; } };
})();
