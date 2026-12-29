'use strict';
// Wehre und Schleusen an der Ruhr: Walzen und Klappen mit überströmendem Wasser, Schleusentore in Mülheim und am Raffelberg. Lage aus OpenStreetMap, Aussehen nach den Luftbildern.
const Wehre = (() => {
  const BETON = '#b3aea3', STAHL = '#5d6a70', HELL = '#c4cacc', SICHT = 750, zz = (a, b) => a + Math.random() * (b - a);
  // p: Krone des Wehrs, links davon (von p[0] nach p.at(-1) gesehen) liegt das Unterwasser; o: Oberkante, u: Unterwasser, f: Länge des Schaums, s: Stärke des Schaums, art: klappe | walze | mauer
  const WEHR = [
    { art: 'klappe', p: [[-3427.9, 2176], [-3405.4, 2154]], o: 37.1, u: 34.5, f: 9, s: .4 }, { art: 'klappe', p: [[-3402.1, 2150.6], [-3379.9, 2128]], o: 37.1, u: 34.5, f: 9, s: .4 }, { art: 'mauer', p: [[-3375.5, 2126.1], [-3365.8, 2108.9], [-3349.1, 2079.5]], o: 37.08, u: 34.6, f: 7, s: .3 },
    { art: 'walze', p: [[-6047.4, -1219.6], [-6045.3, -1200.6]], o: 32.2, u: 27.2, f: 0 }, { art: 'walze', p: [[-6050, -1241.4], [-6047.9, -1224.2]], o: 32.2, u: 27.2, f: 0 }, { art: 'walze', p: [[-6052.5, -1263.8], [-6050.4, -1246.2]], o: 32.2, u: 27.2, f: 0 }, { art: 'walze', p: [[-6053, -1268.8], [-6055, -1285.9]], o: 32, u: 27.2, f: 26, s: 1 }, { art: 'mauer', p: [[-6072.8, -1263.4], [-6066.2, -1206.5]], o: 27.34, u: 27, f: 0, b: .8 },
    { art: 'mauer', p: [[-3488.8, 765.2], [-3491.5, 776.7], [-3500.5, 824.4], [-3511.1, 874.2], [-3512.4, 881.8], [-3509, 954.5], [-3510, 964.4], [-3508.7, 985], [-3509.1, 1024.7], [-3510.8, 1032.8], [-3511.8, 1052.9], [-3510.1, 1056.8], [-3508.7, 1075.5], [-3507.6, 1200.7], [-3509.3, 1244.3], [-3512.7, 1274], [-3519, 1302.5], [-3527.6, 1325.3]], o: 34.72, u: 34, f: 0, b: .7 }];
  let teile = null, schaum = null, uhr = 0; const flach = g => g.index ? g.toNonIndexed() : g;
  function netz(l) { let n = 0; l = l.map(([g, f]) => { g = flach(g); n += g.attributes.position.count; return [g, new THREE.Color(f)]; }); const p = new Float32Array(n * 3), no = new Float32Array(n * 3), c = new Float32Array(n * 3); let k = 0; for (const [g, f] of l) { p.set(g.attributes.position.array, k * 3); no.set(g.attributes.normal.array, k * 3); for (let i = 0; i < g.attributes.position.count; i++) c.set([f.r, f.g, f.b], (k + i) * 3); k += g.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(no, 3)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o; }
  /** Kiste zwischen zwei Punkten: b breit, von y0 bis y1, q seitlich versetzt */
  function balken(a, e, b, y0, y1, q = 0, extra = 0) { const dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz), w = Math.atan2(dx, dz); return new THREE.BoxGeometry(b, y1 - y0, l + extra).translate(q, 0, 0).rotateY(w).translate((a[0] + e[0]) / 2, (y0 + y1) / 2, (a[1] + e[1]) / 2); }
  const saeule = (x, z, r, y0, y1) => new THREE.CylinderGeometry(r, r, y1 - y0, 8).translate(x, (y0 + y1) / 2, z);

  function schaumbild() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); // nahtlos in beiden Richtungen
    for (let i = 0; i < 5200; i++) { const x = Math.random() * 256, y = Math.random() * 512, r = zz(.8, 3.2), h = r * zz(1.2, 5); g.fillStyle = `rgba(255,255,255,${zz(.08, .5)})`; for (const dx of [0, x < 8 ? 256 : x > 248 ? -256 : 0]) for (const dy of [0, y < 16 ? 512 : y > 496 ? -512 : 0]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, h, 0, 0, 7); g.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  /** Weißes Wasser, das dem Gefälle folgt und nach unten ausläuft */
  function strudel(W) {
    const p = [], uv = [], c = [], idx = []; let s = 0; const N = Math.max(4, Math.round(W.f / 1.6)); W.p.forEach((a, i) => { const v = W.p[Math.max(0, i - 1)], n = W.p[Math.min(W.p.length - 1, i + 1)], l = Math.hypot(n[0] - v[0], n[1] - v[1]), nx = (n[1] - v[1]) / l, nz = -(n[0] - v[0]) / l; if (i) s += Math.hypot(a[0] - W.p[i - 1][0], a[1] - W.p[i - 1][1]); for (let k = 0; k <= N; k++) { const d = k / N * W.f, x = a[0] + nx * d, z = a[1] + nz * d; p.push(x, Math.max(k ? H(x, z) : W.o - .12, W.u - .1) + .1, z); uv.push(s / 5, d / 9); const f = k / N; c.push(1, 1, 1, W.s * (f < .1 ? .55 + f * 4 : (1 - f) ** .8)); } if (i) for (let k = 0; k < N; k++) { const q = (i - 1) * (N + 1) + k, r = q + N + 1; idx.push(q, r, q + 1, q + 1, r, r + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, schaum); o.renderOrder = 3; return o;
  }
  /** Feiner machen, damit das weiße Wasser dem Gelände folgt */
  const fein = p => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  function gelaender(T, a, e, y) { const l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / 1.8)); for (const h of [.55, 1.05]) T.push([balken(a, e, .05, y + h - .025, y + h + .025), HELL]); for (let i = 0; i <= n; i++) T.push([saeule(a[0] + (e[0] - a[0]) * i / n, a[1] + (e[1] - a[1]) * i / n, .03, y, y + 1.05), HELL]); }

  function wehr(W) {
    const T = [], g = new THREE.Group(); for (let i = 1; i < W.p.length; i++) {
      const a = W.p[i - 1], e = W.p[i]; if (W.art === 'mauer') { T.push([balken(a, e, W.b || 1.3, W.u - 1.5, W.o, 0, .3), BETON]); continue; }
      if (W.art === 'klappe') { T.push([balken(a, e, .5, W.u - 1.5, W.o, 0), STAHL]); T.push([balken(a, e, .9, W.o - .1, W.o + .06, 0), HELL]); T.push([balken(a, e, .25, W.u - 1.5, W.o - .7, -.9), STAHL]); continue; }
      const l = Math.hypot(e[0] - a[0], e[1] - a[1]), w = Math.atan2(e[0] - a[0], e[1] - a[1]), r = (W.o - W.u + .6) / 2; T.push([new THREE.CylinderGeometry(r, r, l - .4, 20).rotateX(Math.PI / 2).rotateY(w).translate((a[0] + e[0]) / 2, W.o - r, (a[1] + e[1]) / 2), '#5a4f49']); for (const f of [.02, .34, .66, .98]) T.push([new THREE.CylinderGeometry(r + .07, r + .07, .18, 20).rotateX(Math.PI / 2).rotateY(w).translate(a[0] + (e[0] - a[0]) * f, W.o - r, a[1] + (e[1] - a[1]) * f), '#6d625a']); // Walze quer im Wasser
    }
    const o = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .75 })); o.castShadow = o.receiveShadow = true; g.add(o); if (W.f) g.add(strudel({ ...W, p: fein(W.p) })); return g;
  }
  /** Stemmtor: zwei Flügel, die sich gegen das Oberwasser stemmen, mit Laufsteg und Kurbeln */
  function stemmtor(T, a, m, e, unten, oben) { for (const [p, q] of [[a, m], [m, e]]) { T.push([balken(p, q, .32, unten, oben), '#3d4a45']); for (let y = unten + .7; y < oben - .3; y += 1.1) T.push([balken(p, q, .5, y, y + .16), '#2e3834']); T.push([balken(p, q, .9, oben, oben + .08, 0), '#8a8579']); gelaender(T, p, q, oben + .08); } for (const p of [a, e]) T.push([saeule(p[0], p[1], .32, unten, oben + .1), '#2e3834']); }
  function schleuseMuelheim() {
    const T = [], y = 37.62, u = 31, w = 36.5; stemmtor(T, [-3341.7, 1065.4], [-3338.8, 1067.6], [-3335.9, 1065.4], 34.5, 37.9); stemmtor(T, [-3341, 1018.3], [-3338, 1020.2], [-3335.1, 1018.3], u, 37.9);
    for (const [x, s] of [[-3341.75, -1], [-3335.75, 1]]) { T.push([balken([x + s * .35, 1012], [x + s * .35, 1071], .7, u, y), BETON]); T.push([balken([x + s * .35, 1012], [x + s * .35, 1071], .9, y, y + .06), '#a39f94']); } // Kammerwände mit Deckstein
    for (const [x0, x1] of [[-3352.6, -3341.4], [-3335.4, -3322.4]]) T.push([balken([x0, 1006.3], [x1, 1006.3], 2.8, 30.5, 37.1), BETON]); for (const [x, s] of [[-3341.4, -1], [-3335.4, 1]]) T.push([balken([x + s * .3, 1004.9], [x + s * .3, 1013], .6, 30.5, 37.1), BETON]); // Unterhaupt unter der Brücke
    T.push([balken([-3341.6, 1005.4], [-3335.2, 1005.4], .4, u - .5, 36.6), '#3d4a45']); for (let y = u + .8; y < 36.4; y += 1.1) T.push([balken([-3341.6, 1005.3], [-3335.2, 1005.3], .4, y, y + .16), '#2e3834']); for (const x of [-3341.2, -3338.4, -3335.6]) T.push([balken([x, 1005.05], [x, 1005.4], .28, u - .5, 36.6), '#2e3834']); T.push([balken([-3341.6, 1006.2], [-3335.2, 1006.2], 2.7, 36.6, 36.68), '#8a8579']); // Untertor vor der Straßenbrücke, genau dort, wo das Gelände (Raster 5 m) vom Unterwasser ansteigt
    for (const [x, z] of [[-3343.6, 1064], [-3334, 1064], [-3343, 1021.5], [-3333.2, 1021.5]]) { T.push([saeule(x, z, .16, 37, 38.5), '#2f6b45']); T.push([new THREE.TorusGeometry(.34, .035, 5, 14).rotateX(Math.PI / 2).translate(x, 38.5, z), '#23282b']); } // Winden
    const o = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .8 })); o.castShadow = o.receiveShadow = true; const g = new THREE.Group(); g.add(o); return g;
  }
  function schleuseRaffelberg() {
    const T = [], o1 = [-6620.2, -1063.4], o2 = [-6622.1, -1048.2], w1 = [-6784.4, -1083], w2 = [-6786.2, -1067.8]; T.push([balken(o1, o2, .6, 26, 33.1), '#4c5a60']); T.push([balken(o1, o2, 1.1, 33.1, 33.2), '#8a8579']); gelaender(T, o1, o2, 33.2);
    // Hubtor im Westen: zwei Türme, Querträger mit Steg, Torblatt
    const hoch = 40.5; for (const p of [w1, w2]) for (const d of [-1.3, 1.3]) T.push([saeule(p[0] + d, p[1], .28, 25, hoch), '#6b777c']); for (const d of [-1.3, 1.3]) T.push([balken([w1[0] + d, w1[1]], [w2[0] + d, w2[1]], .35, hoch - .7, hoch), '#6b777c']); T.push([balken(w1, w2, 2.8, hoch, hoch + .12), '#8a8579']); for (const d of [-1.4, 1.4]) gelaender(T, [w1[0] + d, w1[1]], [w2[0] + d, w2[1]], hoch + .12); T.push([balken(w1, w2, .7, 24.5, 32.6), '#4c5a60']); for (let y = 26; y < 32; y += 1.5) T.push([balken(w1, w2, .95, y, y + .2), '#3d4a4f']);
    const o = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .7, metalness: .2 })); o.castShadow = o.receiveShadow = true; const g = new THREE.Group(); g.add(o); return g;
  }
  /** Schwimmstege der Rudervereine am Bootshaus, Umrisse aus dem Luftbild */
  function stege() {
    const T = [], g = new THREE.Group(); for (const [a, e, b, f, finger] of [
      [[-2165.8, 2807.4], [-2156.4, 2830.4], 3.2, '#a8a599', [[-2164, 2807.7, -2159.7, 2806], [-2161, 2816, -2156.5, 2814.5], [-2159.5, 2820, -2155, 2818.8], [-2156, 2828.7, -2151.3, 2827.1]]],
      [[-2176, 2779.4], [-2167.1, 2801.1], 2.5, '#62696e', [[-2173.7, 2782, -2171, 2781], [-2171.7, 2786.9, -2168.3, 2785.5], [-2169.3, 2792.3, -2166, 2791.1], [-2167.3, 2797.7, -2164, 2796.5]]]]) {
      const y = H((a[0] + e[0]) / 2, (a[1] + e[1]) / 2) + .32; T.push([balken(a, e, b, y - .1, y), f], [balken(a, e, b - .3, y - .5, y - .1), '#4b5053']); for (const [x1, z1, x2, z2] of finger) { const l = Math.hypot(x2 - x1, z2 - z1), hoch = Math.max(y, H(x2 + (x2 - x1) / l * .9, z2 + (z2 - z1) / l * .9)), k = new THREE.BoxGeometry(2, .1, l + .6).rotateX(-Math.atan2(hoch - y, l)).rotateY(Math.atan2(x2 - x1, z2 - z1)).translate((x1 + x2) / 2, (y + hoch) / 2 - .06, (z1 + z2) / 2); T.push([k, f]); }
    }
    for (const [x, z, l, b, f, w] of [[-2170.2, 2797.9, 9.2, .75, '#eef0f0', .39], [-2175.6, 2784.4, 5.6, .6, '#c4342b', -.42]]) T.push([new THREE.SphereGeometry(1, 14, 6, 0, 6.2832, 1.57, 1.57).scale(b / 2, .3, l / 2).rotateY(w).translate(x, H(x, z) + .28, z), f], [new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(b / 2, 1, l / 2).rotateY(w).translate(x, H(x, z) + .27, z), '#8b6b45']);
    const o = new THREE.Mesh(netz(T), pbr({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; g.add(o); return g;
  }
  function bild(dt, R, zeit) {
    if (!teile) { schaum = new THREE.MeshBasicMaterial({ map: schaumbild(), transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide }); teile = [...WEHR.map(W => ({ m: W.p[W.p.length >> 1], r: Math.hypot(W.p[0][0] - W.p.at(-1)[0], W.p[0][1] - W.p.at(-1)[1]) / 2, bau: () => wehr(W), laut: W.f ? W.p : null })), { m: [-3338, 1043], r: 30, bau: schleuseMuelheim }, { m: [-2164, 2805], r: 15, bau: stege }, { m: [-6703, -1068], r: 90, bau: schleuseRaffelberg }]; }
    let nah = 0; for (const t of teile) { const w = Math.hypot(t.m[0] - R.x, t.m[1] - R.z) - t.r; if (w > SICHT) { if (t.g) t.g.visible = false; continue; } if (!t.g) { if (!kachelBei(t.m[0], t.m[1])) continue; t.g = t.bau(); szene.add(t.g); } t.g.visible = true; if (t.laut) nah = Math.max(nah, Math.max(0, 1 - Math.max(0, w) / 140) ** 2); }
    uhr += dt; schaum.map.offset.y = -(uhr * .42) % 1; schaum.color.set(['#e4edee', '#99a0a6', '#2f363c', '#b4bdc0'][zeit]); Klang.rauschen && Klang.rauschen(nah);
  }
  return { bild, WEHR, netz, balken, saeule };
})();
