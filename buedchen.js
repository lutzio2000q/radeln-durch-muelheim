'use strict';
// Büdchen und Eisdielen: Standorte aus OpenStreetMap (2n_buedchen.py). Theke, Auslage und Verkäufer sind erfunden. Anhalten, Taste E oder Knopf: gemischte Tüte oder Eis für unterwegs.
const Buedchen = (() => {
  const zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0], BUDE = 1, EIS = 2, B = 1.2, TIEF = .74;
  const SORTEN = [['Erdbeere', '#e8798f'], ['Schokolade', '#4a2a1a'], ['Vanille', '#f3e2ae'], ['Pistazie', '#a9bf7a'], ['Zitrone', '#f4ee9c'], ['Haselnuss', '#a9794d'], ['Himbeere', '#c12f5a'], ['Waldmeister', '#6fbf4a'], ['Schlumpf', '#5aa9e0'], ['Stracciatella', '#ece7dc']];
  let leute = [], suche = 0, uhr = 0, stoff = null, muster = null, netze = null; const haende = { tuete: null, eis: null };
  const fest = s => { let q = 7; for (const c of String(s)) q = q * 31 + c.charCodeAt(0) | 0; return Math.abs(q); };

  // ---------- Bilder: Regale, Schriftzüge, Aushänge in einer Tafel
  const TAFEL = { regal: [0, 0, 512, 272], eisregal: [512, 0, 512, 272], b0: [0, 272, 512, 60], b1: [512, 272, 512, 60], b2: [0, 332, 512, 60], b3: [512, 332, 512, 60], zeitung: [0, 392, 128, 120], eiskarte: [128, 392, 96, 120], eisbecher: [224, 392, 288, 120] };
  function tafel() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let k = 1; const r = () => { k = k * 16807 % 2147483647; return k / 2147483647; }, wahl = l => l[r() * l.length | 0], BUNT = ['#d3302a', '#f2b705', '#2f7de0', '#35a04c', '#f07a22', '#8a4fd0', '#e55a9c', '#f4f0e4', '#1c1c1e'];
    // Regal: Bonbongläser, Tüten, Flaschen, Hefte
    g.fillStyle = '#5d4630'; g.fillRect(0, 0, 512, 272); for (let y = 0; y < 4; y++) {
      const o = y * 68, u = o + 62; g.fillStyle = '#3a2b1d'; g.fillRect(0, o, 512, 62); g.fillStyle = '#a88a62'; g.fillRect(0, u, 512, 6);
      for (let x = 4; x < 500;) { if (y === 0) { const w = 15 + r() * 5; g.fillStyle = wahl(['#7a4a1e', '#2d5a34', '#c8d6d8', '#8c1c1c', '#d99a2b']); g.fillRect(x, o + 22, w - 4, 40); g.fillRect(x + (w - 4) / 2 - 3, o + 8, 6, 16); g.fillStyle = '#f0e8d4'; g.fillRect(x, o + 36, w - 4, 13); x += w; }
        else if (y === 1 || y === 2) { const w = 38; g.fillStyle = 'rgba(214,226,228,.85)'; g.fillRect(x, o + 10, w - 5, 52); g.fillStyle = wahl(['#d3302a', '#e8e4da', '#24262a']); g.fillRect(x + 2, o + 5, w - 9, 7); const a = wahl(BUNT), b = wahl(BUNT); for (let i = 0; i < 46; i++) { g.fillStyle = r() < .6 ? a : b; g.beginPath(); g.arc(x + 4 + r() * (w - 13), o + 20 + r() * 38, 2.6 + r() * 1.6, 0, 7); g.fill(); } x += w; }
        else { const w = 30 + r() * 12; g.fillStyle = wahl(BUNT); g.fillRect(x, o + 12, w - 3, 50); g.fillStyle = wahl(['#fff', '#f2d34a', '#1c1c1e']); g.fillRect(x + 4, o + 18, w - 11, 9); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, o + 32, w - 11, 18); x += w; } }
    }
    // Eisdiele: Fliesen, Waffeltürme, Becher, Kaffeemaschine
    g.fillStyle = '#e9e4d8'; g.fillRect(512, 0, 512, 272); g.strokeStyle = '#cfc8b8'; for (let x = 512; x < 1024; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 272); g.stroke(); } for (let y = 0; y < 272; y += 24) { g.beginPath(); g.moveTo(512, y); g.lineTo(1024, y); g.stroke(); }
    g.fillStyle = '#8b6b48'; for (const y of [92, 190]) g.fillRect(530, y, 476, 7); for (let i = 0; i < 9; i++) { g.fillStyle = '#c98f4b'; for (let n = 0; n < 5; n++) { g.beginPath(); g.moveTo(548 + i * 26 - 9, 40 + n * 9); g.lineTo(548 + i * 26 + 9, 40 + n * 9); g.lineTo(548 + i * 26, 72 + n * 9 > 92 ? 92 : 72 + n * 9); g.fill(); } } for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(150,180,190,.8)'; g.fillRect(800 + i * 17, 58, 12, 34); }
    g.fillStyle = '#b9bec2'; g.fillRect(860, 122, 120, 68); g.fillStyle = '#2a2d30'; g.fillRect(872, 146, 96, 30); g.fillStyle = '#9c1c1c'; g.fillRect(860, 122, 120, 12); for (let i = 0; i < 8; i++) { g.fillStyle = ['#e8798f', '#4a2a1a', '#f3e2ae', '#a9bf7a'][i % 4]; g.fillRect(548 + i * 34, 140, 22, 50); g.fillStyle = '#fff'; g.fillRect(551 + i * 34, 156, 16, 14); }
    const schrift = (n, text, grund, farbe, art) => { const [x, y, w, h] = TAFEL[n]; g.fillStyle = grund; g.fillRect(x, y, w, h); g.fillStyle = farbe; g.font = art; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2 + 3); };
    schrift('b0', 'Büdchen', '#14532d', '#fff4d6', '700 46px Georgia,serif'); schrift('b1', 'Trinkhalle', '#7a1420', '#fff4e4', '700 44px Overpass,sans-serif'); schrift('b2', 'Kiosk', '#1d3557', '#ffffff', '800 44px Overpass,sans-serif'); schrift('b3', 'Eis', '#f7f2ea', '#c12f5a', 'italic 700 54px Georgia,serif');
    { const [x, y] = TAFEL.zeitung; g.fillStyle = '#efece4'; g.fillRect(x, y, 128, 120); g.fillStyle = '#17191c'; g.font = '700 20px Georgia,serif'; g.fillText('Ruhrblatt', x + 64, y + 16); g.fillStyle = '#8f9499'; g.fillRect(x + 10, y + 32, 62, 42); g.fillStyle = '#5a5e62'; for (let i = 0; i < 9; i++) { g.fillRect(x + 80, y + 34 + i * 9, 38 - i % 3 * 5, 3); if (i < 4) g.fillRect(x + 10, y + 82 + i * 9, 60 - i % 2 * 9, 3); } }
    { const [x, y] = TAFEL.eiskarte; g.fillStyle = '#e9f4fb'; g.fillRect(x, y, 96, 120); g.fillStyle = '#c12f5a'; g.font = '700 18px Overpass,sans-serif'; g.fillText('Eis', x + 48, y + 14); ['#4a2a1a', '#e8798f', '#f2b705', '#35a04c', '#f3e2ae', '#8a4fd0'].forEach((f, i) => { const u = x + 18 + i % 3 * 30, v = y + 32 + (i / 3 | 0) * 46; g.fillStyle = f; g.beginPath(); g.roundRect(u - 8, v, 16, 26, 7); g.fill(); g.fillStyle = '#d9b77f'; g.fillRect(u - 2, v + 26, 4, 10); }); }
    { const [x, y] = TAFEL.eisbecher; g.fillStyle = '#2a2320'; g.fillRect(x, y, 288, 120); g.fillStyle = '#f3e2ae'; g.font = '600 15px Georgia,serif'; g.textAlign = 'left'; SORTEN.slice(0, 10).forEach(([n], i) => g.fillText(n, x + 14 + (i / 5 | 0) * 140, y + 18 + i % 5 * 21)); }
    const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const bild2 = () => stoff ||= pbr({ map: tafel(), roughness: .55, emissive: '#fff', emissiveIntensity: 1, side: THREE.DoubleSide }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=texture2D(map,vMapUv).rgb*(.05+uNacht*.55);'); }, 'buedchen');

  // ---------- Formen: +x zeigt von der Wand weg, 0 = Gehweg
  const kegel = new THREE.CylinderGeometry(1, .05, 1, 14), dachF = () => new THREE.BoxGeometry(1, 1, 1), HOLZF = '#7d5a36';
  function markise(a, b) { const t = [], w = Math.atan2(.22, .92), n = 10, br = 2 * (B + .06) / n; for (let i = 0; i < n; i++) { const z = -(B + .06) + (i + .5) * br, f = i % 2 ? a : b; t.push([kiste, f, [TIEF + .46, 2.235, z], [.98, .018, br], PLA, [0, 0, -w]], [kiste, f, [TIEF + .93, 2.06, z], [.012, .15, br], PLA]); } return t; }
  const gestell = (front, rahmen) => [[kiste, front, [TIEF - .02, .36, 0], [.05, 1.36, 2 * B], [.6, .05, 0]], ...[-B, B].map(z => [kiste, front, [TIEF / 2, .36, z], [TIEF, 1.36, .05], [.6, .05, 0]]), [kiste, rahmen, [TIEF / 2, 2.62, 0], [TIEF + .1, .08, 2 * B + .12], LACK], ...[-B, B].map(z => [kiste, rahmen, [TIEF - .02, 1.68, z], [.07, 1.84, .07], LACK]), ...[-B, B].map(z => [kiste, front, [TIEF / 2 - .03, 1.68, z], [TIEF - .06, 1.84, .03], [.7, 0, 0]]), [kiste, '#fff0cf', [TIEF / 2, 2.27, 0], [.12, .03, 1.7], [.3, 0, 7]]];
  const glasig = [.12, .1, 0], FORMEN = {
    bude: () => form([...gestell('#d9cdb4', '#3b4a40'), [kiste, HOLZF, [TIEF + .02, 1.07, 0], [.42, .05, 2 * B + .06], HOLZ], ...markise('#f4efe2', '#2d6a44'), ...auslage(5)]),
    bude1: () => form([...gestell('#b9552f', '#e9e3d6'), [kiste, '#8f9599', [TIEF + .02, 1.07, 0], [.42, .05, 2 * B + .06], MET], ...markise('#f4efe2', '#a3222a'), ...auslage(9)]),
    bude2: () => form([...gestell('#e8e6df', '#24426b'), [kiste, HOLZF, [TIEF + .02, 1.07, 0], [.42, .05, 2 * B + .06], HOLZ], ...markise('#f4efe2', '#2b558f'), ...auslage(13)]),
    diele: () => { const t = gestell('#f3ede2', '#c9a6a6'); for (let i = 0; i < 10; i++) { const z = -1.02 + i % 5 * .37 + .02, x = TIEF - .02 + (i / 5 | 0) * .2 - .1, y = 1.12 - (i / 5 | 0) * .05; t.push([kiste, '#c9cdd0', [x, y - .03, z], [.18, .06, .33], MET], [kugelF, SORTEN[i][1], [x, y, z], [.075, .05, .14], [.55, 0, 0]]); } t.push(...[-1.16, .62].map(z => [kiste, '#c9cdd0', [TIEF + .2, 1.2, z], [.025, .3, .025], MET]), [kiste, '#dfeaee', [TIEF + .1, 1.355, -.27], [.24, .012, 1.82], glasig], [kiste, '#d5d9db', [TIEF + .05, 1.04, 0], [.4, .05, 2 * B], MET], [kiste, HOLZF, [TIEF + .02, 1.09, .98], [.4, .05, .42], HOLZ]); t.push(...markise('#fbf7f0', '#d77f97')); return form(t); },
    zeitungen: () => form([[kiste, '#3b3f42', [.16, .55, 0], [.26, 1.1, .7], MET], [kiste, '#3b3f42', [.3, .12, 0], [.12, .24, .7], MET]]),
    truhe: () => form([[kiste, '#eef2f3', [.34, .42, 0], [.6, .84, 1.1], LACK], [kiste, '#3f8fc4', [.645, .42, 0], [.012, .5, 1.0], PLA], [kiste, '#bcd4dc', [.34, .86, 0], [.56, .03, 1.04], glasig], [kiste, '#d3302a', [.34, .885, 0], [.03, .02, 1.04], PLA]]),
    tuetenschild: () => form([[rohr, '#e6e1d6', [.32, .05, 0], [.26, .1, .26], PLA], [kegel, '#d29a55', [.32, .62, 0], [.21, 1.05, .21], PLA], ...[.24, .5, .76].map(y => [rohr, '#a8713a', [.32, .12 + y * .98, 0], [.05 + .165 * y, .025, .05 + .165 * y], PLA]), [kugelF, SORTEN[0][1], [.32, 1.24, 0], [.23, .2, .23], [.45, 0, 0]], [kugelF, SORTEN[2][1], [.32, 1.5, 0], [.2, .18, .2], [.45, 0, 0]], [kugelF, '#c12f2a', [.32, 1.69, 0], [.05, .05, .05], LACK]]),
    muelleimer: () => form([[rohr, '#4b5a50', [.24, .42, 0], [.19, .84, .19], MET], [rohr, '#20262a', [.24, .85, 0], [.17, .03, .17], PLA]]),
    rollo: () => form([...Array.from({ length: 13 }, (_, i) => [kiste, i % 2 ? '#a7adb0' : '#969ca0', [TIEF + .035, 1.13 + i * .093, 0], [.025, .092, 2 * B - .06], MET])]),
  };
  /** Bonbongläser, Lutscher und Kleinkram auf der Theke */
  function auslage(s) { const t = [], F = ['#d3302a', '#f2b705', '#35a04c', '#e55a9c', '#2f7de0', '#f07a22', '#24262a']; for (let i = 0; i < 4; i++) { const z = -1.02 + i * .2, f = F[(s + i * 3) % 7]; t.push([rohr, f, [TIEF + .08, 1.17, z], [.07, .15, .07], [.25, 0, 0]], [rohr, '#e6e3da', [TIEF + .08, 1.26, z], [.055, .035, .055], MET]); } t.push([rohr, '#e9e4d8', [TIEF + .1, 1.13, .98], [.06, .08, .06], PLA]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .035 + i % 3 * .02, x = TIEF + .1 + Math.cos(a) * r, z = .98 + Math.sin(a) * r, y = 1.3 + i % 3 * .035; t.push([kiste, '#fff', [x, y - .07, z], [.006, .12, .006], PLA], [kugelF, F[(s + i) % 7], [x, y, z], [.024, .024, .024], [.3, 0, 0]]); } return t; }

  // ---------- Kachel
  function lesen(T, y, X, Z) { T.buden = []; for (const q of y || []) if (q[0] === 2) { const [, x, z, a, art, name, frei] = q, b = { x: X + x / 10, z: Z + z / 10, a: a / 1000, art, name, frei: frei || 0 }; b.s = fest(name + x + z); b.c = Math.cos(b.a); b.n = Math.sin(b.a); b.kurs = b.a + Math.PI / 2; T.buden.push(b); } }
  /** Punkt vor der Theke: u = Abstand von der Wand, v = seitlich */
  const ort = (b, u, v) => [b.x + b.c * u - b.n * v, b.z + b.n * u + b.c * v], lokal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c + dz * b.n, -dx * b.n + dz * b.c]; };
  /** Theke, Truhe und Zeitungsständer sind feste Hindernisse, auch auf schmalen Gehwegen */
  const blockt = (x, z, y) => { const T = kachelBei(x, z); if (!T || !T.buden) return false; for (const b of T.buden) { if (b.y === undefined || Math.abs(b.y - y) > 2) continue; const [u, v] = lokal(b, x, z); if (u > -.3 && u < TIEF + .35 && v > -B - (b.frei & 2 ? b.art === EIS ? .7 : 1.3 : .15) && v < B + (b.frei & 1 ? .9 : .15)) return true; } return false; };
  const besetzt = (T, x, z) => T.buden.some(b => { const [u, v] = lokal(b, x, z); return u > -1 && u < 4 && Math.abs(v) < 2.8; });
  function bauen(T, gr, sperre) {
    if (!T.buden.length) return; const l = [], rollos = [], p = [], n = [], u = [], ix = [];
    const flaeche = (b, name, x, y0, y1, z0, z1, y) => { const [tx, ty, tw, th] = TAFEL[name], k = p.length / 3; for (const [zz2, yy, s, t] of [[z0, y0, 1, 1], [z1, y0, 0, 1], [z1, y1, 0, 0], [z0, y1, 1, 0]]) { const [X, Z] = ort(b, x, zz2); p.push(X, y + yy, Z); n.push(b.c, 0, b.n); u.push((tx + 1 + s * (tw - 2)) / 1024, 1 - (ty + 1 + t * (th - 2)) / 512); } ix.push(k, k + 2, k + 1, k, k + 3, k + 2); };
    for (const b of T.buden) {
      const y = b.y = Math.max(...[[TIEF, -B], [TIEF, B], [TIEF + .3, 0]].map(q => H(...ort(b, ...q)))) + .02, eis = b.art === EIS, stell = (name, v) => l.push([name, ...((q => [q[0], y, q[1]])(ort(b, .02, v))), -b.a, 1]);
      stell(eis ? 'diele' : ['bude', 'bude1', 'bude2'][b.s % 3], 0); if (eis) rollos.push(['rollo', b.x, y, b.z, -b.a, 1]);
      flaeche(b, eis ? 'eisregal' : 'regal', .06, 1.05, 2.28, -B + .03, B - .03, y); flaeche(b, eis ? 'b3' : 'b' + b.s % 3, TIEF + .065, 2.3, 2.6, -B - .04, B + .04, y);
      const v0 = B + .5; if (b.frei & 1) { if (eis) stell('tuetenschild', v0); else { stell('zeitungen', v0); for (const [y0, x] of [[.72, .325], [.34, .325]]) for (const v of [-.17, .17]) flaeche(b, 'zeitung', x, y0, y0 + .32, v0 + v - .15, v0 + v + .15, y); } }
      if (b.frei & 2) { if (eis) stell('muelleimer', -v0 + .1); else { stell('truhe', -v0 - .2); flaeche(b, 'eiskarte', .685, .2, .66, -v0 - .4, -v0, y); } }
      const s = (v0, v1, t) => { for (let v = v0; v <= v1 + .01; v += .4) for (let x = .1; x <= t; x += .3) sperre(...ort(b, x, v), .2); }; s(-B, B, TIEF + .1); if (b.frei & 1) s(B + .2, B + .8, .4); if (b.frei & 2) s(-B - (eis ? .6 : 1.2), -B - .2, eis ? .3 : .6);
    }
    T.budennetz = new THREE.Group(); T.budennetz.add(Sport.zusammen(l, FORMEN)); if (rollos.length) { T.budenrollo = Sport.zusammen(rollos, FORMEN); T.budennetz.add(T.budenrollo); }
    const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setIndex(ix); const m = new THREE.Mesh(g, bild2()); m.receiveShadow = true; T.budennetz.add(m); gr.add(T.budennetz);
  }

  // ---------- Was man mitnimmt
  function eisForm(kugeln, voll) { // voll 0–1: wie viel noch da ist
    const t = [], rest = kugeln.length + .9, da = voll * rest; if (da > .05) t.push([kegel, '#cf9650', [0, -.075 + .06 * Math.max(0, .9 - da), 0], [.03 * Math.min(1, .3 + da), .15 * Math.min(1, da / .9), .03 * Math.min(1, .3 + da)], [.75, 0, 0]]);
    kugeln.forEach((f, i) => { const g = Math.min(1, da - .9 - i); if (g > .08) t.push([kugelF, f, [i === 1 ? .012 : i === 2 ? -.008 : 0, .012 + i * .045, 0], [.036, .034 * (.35 + .65 * g), .036], [.45, 0, 0]]); }); return t.length ? form(t) : null;
  }
  const stielForm = (f, voll) => form([[kiste, '#dcc08c', [0, -.045, 0], [.012, .11, .005], HOLZ], [kiste, f, [0, .02 + .055 * voll, 0], [.05, Math.max(.008, .115 * voll), .024], [.35, 0, 0]], ...(voll > .5 ? [[kiste, '#f3e2ae', [0, .02 + .118 * voll, 0], [.046, .008, .021], PLA]] : [])]);
  const tuetenForm = () => { const t = [], F = ['#d3302a', '#f2b705', '#35a04c', '#e55a9c', '#24262a', '#f07a22']; for (let i = 0; i < 7; i++) t.push([kiste, i % 2 ? '#f6f2ea' : '#e0566f', [-.054 + i * .018, -.12, 0], [.018, .2, .06], PLA]); for (let i = 0; i < 9; i++) t.push([kugelF, F[i % 6], [-.045 + i % 5 * .022, -.018 + i % 2 * .012, (i % 3 - 1) * .015], [.014, .012, .014], [.35, 0, 0]]); t.push([rohr, '#f6f2ea', [0, .0, 0], [.004, .06, .004], PLA]); return form(t); };
  function anbringen(was, geo) { const h = haende[was]; if (h.m) { h.m.geometry.dispose(); h.m.geometry = geo; return; } h.m = new THREE.Mesh(geo, dingMat); h.m.castShadow = true; h.m.userData.inDerHand = true; h.m.position.set(...(was === 'eis' ? [.29, 1.125, .1] : [-.335, 1.0, .15])).add(rad.griff); rad.lenker.add(h.m); }
  function weg(was) { const h = haende[was]; if (h && h.m) { h.m.parent && h.m.parent.remove(h.m); h.m.geometry.dispose(); } haende[was] = null; }
  const LANG = { eis: 210, stiel: 150, tuete: 330 };
  function essen(dt, R) {
    const e = haende.eis; if (e) { e.t += dt; const voll = Math.max(0, 1 - e.t / (e.stiel ? LANG.stiel : LANG.eis)), stufe = Math.ceil(voll * 14); if (stufe !== e.stufe) { e.stufe = stufe; const g = voll <= .02 ? null : e.stiel ? stielForm(e.stiel, voll) : eisForm(e.kugeln, voll); if (g) anbringen('eis', g); else weg('eis'); } }
    const t = haende.tuete; if (t) { t.t += dt; if (t.t > LANG.tuete) weg('tuete'); else { const s = t.m; t.v = (t.v || 0) + (-(t.w || 0) * 60 - (t.v || 0) * 2.4 + (R.neig || 0) * 40 + Math.abs(R.v) * (Math.random() - .5) * 2.2) * dt; t.w = Math.max(-.6, Math.min(.6, (t.w || 0) + t.v * dt)); s.rotation.z = t.w; } }
  }
  const TUETE = ['„Tach! Einmal gemischte Tüte, bitte schön.“', '„Na, wat darf et sein? Hier, deine Tüte.“', '„Glück auf! Lakritz is extra viel drin.“', '„Bitte schön. Und fahr vorsichtig!“', '„Einmal bunt gemischt. Lass dir schmecken!“'], NACHT = ['„Nabend! So spät noch unterwegs? Hier, deine Tüte.“', '„Nabend! Wir haben noch auf. Lass dir schmecken.“'], STIEL = ['„Eis am Stiel, kommt sofort. Bitte schön!“', '„Einmal aus der Truhe. Schnell, bevor et schmilzt!“'];
  let melden = () => {};
  function gruessen(b, text) { melden(text); b.gruss = uhr + 2.6; Klang.rufen('kasse', 2, 0); }
  function anbieten(b, R, zeit) {
    if (b.art === EIS) { const e = haende.eis, n = e && !e.stiel ? e.kugeln.length : 0; if (n > 2 && e.t < 30) return;
      Tun.biete(n && n < 3 && e.t < 45 ? 'Noch eine Kugel holen' : 'Eis holen', () => { const alt = haende.eis; if (alt && !alt.stiel && alt.kugeln.length < 3 && alt.t < 45) { const [name, f] = nehmen(SORTEN.filter(s => !alt.kugeln.includes(s[1]))); alt.kugeln.push(f); alt.t = 0; alt.stufe = -1; gruessen(b, `„Und noch eine Kugel ${name} obendrauf!“`); } else { weg('eis'); const l = [...SORTEN].sort(() => Math.random() - .5).slice(0, 2); haende.eis = { kugeln: l.map(s => s[1]), t: 0, stufe: -1 }; gruessen(b, `„Einmal ${l[0][0]} und ${l[1][0]}, bitte schön!“`); } }, 1.4); return; }
    if (!haende.tuete) Tun.biete('Gemischte Tüte holen', () => { haende.tuete = { t: 0 }; anbringen('tuete', tuetenForm()); gruessen(b, nehmen(zeit === 2 ? NACHT : TUETE)); Klang.rufen('tuete', 2, 0); }, 1.4);
    else if (!haende.eis) Tun.biete('Eis am Stiel holen', () => { haende.eis = { stiel: nehmen(['#4a2a1a', '#e8798f', '#f2a23a', '#6fbf4a']), t: 0, stufe: -1 }; gruessen(b, nehmen(STIEL)); }, 1.4);
  }

  // ---------- Verkäufer und Kunden
  function person(b, u, v, kurs, o = {}) { const [x, z] = ort(b, u, v), art = Math.random() < .5 ? 'mann' : 'frau'; return { b, art, x, y: b.y, z, kurs, gr: art === 'mann' ? zz(.97, 1.03) : zz(.93, .99), ph: 0, weite: 0, sitz: 0, saat: Math.random(), von: 'buedchen', nick: 0, ...o }; }
  function bestand(R, zeit) {
    leute = leute.filter(P => Math.hypot(P.x - R.x, P.z - R.z) < 90 && !P.fort);
    for (const T of kacheln.values()) { if (!T.fertig || !T.budennetz) continue; const nah = abstand(T, R.x, R.z) < 170; T.budennetz.visible = nah; if (!nah) continue; if (T.budenrollo) T.budenrollo.visible = zeit === 2;
      for (const b of T.buden) { if (Math.hypot(b.x - R.x, b.z - R.z) > 75) continue; const zu = b.art === EIS && zeit === 2, da = leute.filter(P => P.b === b); if (zu) { da.forEach(P => P.fort = true); continue; }
        if (!da.some(P => P.wirt)) leute.push(person(b, .36, .28, b.kurs, { wirt: true }));
        if (b.kunden === undefined || uhr > b.naechste) { const n = zeit === 0 ? nehmen([0, 1, 1, 2]) : zeit === 1 ? nehmen([0, 0, 1, 2]) : 0; b.naechste = uhr + zz(25, 70); const fern = Math.hypot(b.x - R.x, b.z - R.z) > 38; if (b.kunden === undefined || fern) { da.forEach(P => { if (!P.wirt) P.fort = true; }); b.kunden = n; for (let i = 0; i < n; i++) leute.push(person(b, i ? 1.75 : 1.5, i ? -.75 : -.35, b.kurs + Math.PI + zz(-.25, .25) + (i ? .5 : 0))); } }
      } }
  }
  /** Jedes Bild; R = Rad des Spielers */
  function bild(dt, R, zeit, faehrt) {
    uhr += dt; if (uhr > suche) { suche = uhr + .5; bestand(R, zeit); } if (rad && rad.lenker) essen(dt, R);
    for (const P of leute) { const b = P.b, d = Math.hypot(P.x - R.x, P.z - R.z), wink = q => Math.atan2(Math.sin(q), Math.cos(q)); let z = P.wirt ? b.kurs : P.grund ??= P.kurs; if (P.wirt && d < 9) { const a = wink(Math.atan2(R.x - P.x, P.z - R.z) - b.kurs); z = b.kurs + Math.max(-.7, Math.min(.7, a)); } P.kurs += wink(z - P.kurs) * Math.min(1, dt * 4); const gruss = P.wirt && b.gruss > uhr; P.nick += ((gruss ? .10 + Math.sin(uhr * 5) * .05 : Math.max(0, Math.sin(uhr * .7 + P.saat * 40)) * .04) - P.nick) * Math.min(1, dt * 6); }
    if (!faehrt || Math.abs(R.v) > .6) return; for (const T of kacheln.values()) if (T.fertig && T.budennetz && T.budennetz.visible) for (const b of T.buden) { if (b.art === EIS && zeit === 2) continue; const [u, v] = lokal(b, R.x, R.z); if (u > .5 && u < 3.6 && Math.abs(v) < 2.2 && Math.abs(R.y - b.y) < 1.5) anbieten(b, R, zeit); }
  }
  /** Zeichen für Minikarte und Stadtplan: Markise oder Eistüte im runden Feld */
  function zeichen(g, x, y, art, r) {
    g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fillStyle = art === EIS ? '#c12f5a' : '#14633a'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#fff'; g.stroke();
    if (art === EIS) { g.fillStyle = '#ffd9a0'; g.beginPath(); g.moveTo(-3.4, .4); g.lineTo(3.4, .4); g.lineTo(0, 7.4); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -2.2, 4, 0, 7); g.fill(); }
    else { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#ffc9c0'; g.fillRect(-6 + i * 3, -5.4, 3, 4.6); } g.fillStyle = '#fff'; g.fillRect(-5, 1.6, 10, 3.8); g.fillRect(-5, -1, 1.2, 4); g.fillRect(3.8, -1, 1.2, 4); }
    g.restore();
  }
  return { zeichen, blockt, melder: f => melden = f, lesen, besetzt, bauen, bild, ort, lokal, haende, weg, FORMEN, get leute() { return leute; } };
})();
