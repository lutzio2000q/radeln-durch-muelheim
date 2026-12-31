'use strict';
// Beete und Formgehölze in den Parks aus 2z_parks.py. Umrisse nach dem Luftbild, die Blumen darin sind passend erfunden und wechseln mit der Jahreszeit.
// Arten: 1 Wechselflor (Frühling Tulpen, Sommer bunt, Winter Stiefmütterchen), 2 Rosen, 3 Stauden, 4 Lavendel, 5 Heide, 6 Gräser. Rand: 0 keiner, 1 Steinkante, 2 niedrige Hecke.
const Parks = (() => {
  const bruch = v => v - Math.floor(v), RESERVE = 128;
  let stoff = null;

  function lesen(T, pk, X, Z) {
    if (!pk) { T.park = null; return; } const w = r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push([X + r[i] / 10, Z + r[i + 1] / 10]); return p; };
    T.park = { B: pk[0].map(([art, r, rand = 0, sorte = 0]) => ({ art, ring: w(r), rand, sorte })), K: pk[1].map(([x, z, d, h, form]) => ({ x: X + x / 10, z: Z + z / 10, r: d / 20, h: h / 10, form })), I: (pk[2] || []).map(w), L: (pk[3] || []).map(([a, b, c, d, br, h]) => ({ a: [X + a / 10, Z + b / 10], b: [X + c / 10, Z + d / 10], br: br / 10, h: h / 10 })) }; const O = [...T.park.I, ...(pk[4] || []).map(w)];
    if (O.length) T.wege = T.wege.filter(w => w.k < 4 || w.h || !O.some(R => { const a = w.p[0], b = w.p[w.p.length - 1], m = w.p[w.p.length >> 1]; return drin((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, R) || drin(m[0], m[1], R) && drin(a[0], a[1], R); })); // im Heckenlabyrinth liegt durchgehend Kies, am Anne-Frank-Platz verlaufen die Wege längst anders
  }
  const drin = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
  const irrgarten = (T, x, z) => T.park.I.some(R => { const [[x0, z0], [x1, z1]] = [[0, 1].map(i => Math.min(...R.map(p => p[i]))), [0, 1].map(i => Math.max(...R.map(p => p[i])))]; return x > x0 - .6 && x < x1 + .6 && z > z0 - .6 && z < z1 + .6; });
  /** Die Wege im Park sind nach dem Luftbild breiter geworden: Stämme rücken an den Rand */
  function ausweichen(b, M, stelle) { const q = M[stelle(b[0], b[1])]; if (!(q & 8) || q & 18) return b; for (const r of [.7, 1.3, 1.9, 2.6, 3.3]) for (let k = 0; k < 8; k++) { const x = b[0] + Math.cos(k * .7854) * r, z = b[1] + Math.sin(k * .7854) * r; if (!(M[stelle(x, z)] & 31)) return [x, z, ...b.slice(2)]; } return b; }
  /** In den Beeten wachsen keine zufälligen Büsche */
  function reservieren(T, M, stelle) {
    if (!T.park) return; for (const { ring } of T.park.B) { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x1 = Math.max(...xs), z1 = Math.max(...zs); for (let x = Math.min(...xs); x <= x1; x += .4) for (let z = Math.min(...zs); z <= z1; z += .4) if (drin(x, z, ring)) { const i = stelle(x, z); if (i >= 0 && i < M.length) M[i] |= RESERVE; } }
    for (const k of T.park.K) { const i = stelle(k.x, k.z); if (i >= 0 && i < M.length) M[i] |= RESERVE; }
  }

  // ---------- Pflanzen: acht Sorten übereinander in einer Tafel, jede vier Meter lang; die ersten drei sind das Wechselflor zu verschiedenen Jahreszeiten
  const SOMMER = 0, TULPEN = 1, WINTER = 2, ROSEN = 3, STAUDEN = 4, LAVENDEL = 5, HEIDE = 6, GRAS = 7, SORTE = [0, SOMMER, ROSEN, STAUDEN, LAVENDEL, HEIDE, GRAS], HOCH = [.38, .38, .38, .85, .95, .55, .32, 1.25], REIHE = [.34, .34, .34, .62, .55, .5, .36, .7], ZEILE = [120, 120, 120, 230, 240, 150, 100, 320], AB = ZEILE.map((_, i) => ZEILE.slice(0, i).reduce((a, b) => a + b, 0)), GANZ = 1400;
  function tafel() {
    const Q2 = FERN ? 512 : 1024, c = document.createElement('canvas'); c.width = Q2; c.height = Q2 / 1024 * GANZ; const g = c.getContext('2d'); g.scale(Q2 / 1024, Q2 / 1024); let k = 23; const r = (a = 0, b = 1) => { k = k * 16807 % 2147483647; return a + k / 2147483647 * (b - a); }, wahl = l => l[r() * l.length | 0];
    const rund = (x, f) => { for (const o of [0, 1024, -1024]) if (x + o > -90 && x + o < 1114) f(x + o); };
    const blatt = (x, y, l, b, w, f) => rund(x, x => { g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -b, l, 0); g.quadraticCurveTo(l * .5, b, 0, 0); g.fill(); g.restore(); }), ton = (h, s, l) => `hsl(${h + r(-7, 7)},${s + r(-6, 6)}%,${l + r(-5, 5)}%)`, punkt = (x, y, q, f) => rund(x, x => { g.fillStyle = f; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }), stiel = (x, y, x2, y2, b, f) => rund(x, o => { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.moveTo(o, y); g.lineTo(o + x2 - x, y2); g.stroke(); });
    const bluete = (x, y, q, f, mitte) => { for (let a = 0; a < 7; a++) punkt(x + Math.cos(a * .9) * q * .6, y + Math.sin(a * .9) * q * .55, q * .45, f); if (mitte) punkt(x, y, q * .3, mitte); };
    for (let n = 0; n < 8; n++) { const u = AB[n] + ZEILE[n] - 2, o = AB[n] + 3, H1 = ZEILE[n]; g.save(); g.beginPath(); g.rect(0, AB[n] + 2, 1024, H1 - 3); g.clip();
      const laub = (m, hoch, h, s, l, lang = 24, breit = 9) => { for (let j = 0; j < m; j++) { const y = r(0, hoch); blatt(r(0, 1024), u - y, r(lang * .7, lang * 1.2), r(breit * .7, breit * 1.3), r(-3.3, .2), ton(h, s, l + y / hoch * 9)); } }, block = x => Math.floor(x / 256) % 4;
      if (n === SOMMER) { laub(640, 78, 108, 40, 22); for (let j = 0; j < 330; j++) { const x = r(0, 1024); bluete(x, u - r(48, 108), r(6, 10), wahl([['#d3202c', '#e23a34'], ['#f3b51d', '#f6c93c'], ['#f7f1ea', '#f4d9e2'], ['#d8459a', '#c23a86']][block(x)]), '#f0c83a'); } }
      if (n === TULPEN) { for (let j = 0; j < 260; j++) blatt(r(0, 1024), u, r(44, 82), r(7, 12), -Math.PI / 2 + r(-.4, .4), ton(125, 30, 32)); for (let j = 0; j < 190; j++) { const x = r(0, 1024), y = u - r(70, 104); stiel(x, u, x, y, 3, '#5f8a42'); const f = [['#d6222b', '#b81a24'], ['#f2c024', '#eaa916'], ['#f4efe8', '#e9dfe0'], ['#7c3d8e', '#a04a9c']][block(x)]; rund(x, x => { g.fillStyle = f[0]; g.beginPath(); g.ellipse(x, y, 7.5, 11, 0, 0, 7); g.fill(); g.fillStyle = f[1]; g.beginPath(); g.ellipse(x + 3, y + 1, 3.5, 9, .2, 0, 7); g.fill(); }); } }
      if (n === WINTER) { laub(420, 40, 112, 34, 21, 20, 8); for (let j = 0; j < 240; j++) { const x = r(0, 1024); bluete(x, u - r(22, 56), r(6, 9), wahl([['#6a3d9a', '#4b2c80'], ['#f0c437', '#e6b020'], ['#f3f0ea', '#e6e2ee'], ['#8f2a3a', '#a8364a']][block(x)]), '#2b1c2e'); } }
      if (n === ROSEN) for (let i = 0; i < 10; i++) { const x = i * 102.4 + 51, f = [['#b81f2c', '#9c1723'], ['#e79aac', '#dc829a'], ['#efe6d6', '#e6d6c0'], ['#e6b850', '#dca63a'], ['#c8486a', '#b43a5c']][i >> 1]; for (let j = 0; j < 7; j++) stiel(x, u, x + r(-42, 42), u - r(90, 170), 3.4, '#4f4a2c'); for (let j = 0; j < 120; j++) { const y = r(22, 176), b = 46 * Math.sin(Math.min(1, y / 90) * 1.5); blatt(x + r(-b, b), u - y, r(17, 27), r(9, 14), r(-3.4, .3), ton(118, 32, 19 + y * .05)); } for (let j = 0; j < 9; j++) { const y = u - r(96, 204), a = x + r(-42, 42); bluete(a, y, r(7, 11), f[j % 2], f[(j + 1) % 2]); } }
      if (n === STAUDEN) { for (let j = 0; j < 900; j++) { const x = r(0, 1024), h = r(4, 150) * (.65 + .35 * Math.sin(x * .0368)); blatt(x, u - h, r(22, 38), r(7, 11), r(-3, -.1), ton(x % 341 < 170 ? 104 : 126, 34, 21 + h * .08)); } for (let j = 0; j < 74; j++) { const x = r(0, 1024), a = Math.floor(x / 171) % 6, y = u - r(105, 225) * (.72 + .28 * Math.sin(x * .0368)); stiel(x, u - 40, x, y, 2.5, '#55773a'); if (a === 0 || a === 3) for (let q = 0; q < 9; q++) punkt(x + r(-4, 4), y + q * 5, r(3, 5), a ? '#6b5bb8' : '#a24fa8'); else { bluete(x, y, r(9, 13), ['', '#efb322', '#d06aa4', '', '#f4eee2', '#d8542c'][a], '#4a2b1a'); } } }
      if (n === LAVENDEL) { for (let j = 0; j < 900; j++) { const x = r(0, 1024); blatt(x, u - r(0, 30), r(40, 74), r(2.6, 4.2), -Math.PI / 2 + r(-.7, .7), ton(130, 13, 44)); } for (let j = 0; j < 330; j++) { const x = r(0, 1024), a = r(-.35, .35), l = r(88, 138); stiel(x, u - 30, x + Math.sin(a) * l, u - Math.cos(a) * l, 1.8, '#8a9a6c'); for (let q = 0; q < 6; q++) punkt(x + Math.sin(a) * (l - q * 6), u - Math.cos(a) * (l - q * 6), r(3, 4.6), wahl(['#7a62b8', '#8d74c8', '#6a54a6'])); } }
      if (n === HEIDE) { for (let j = 0; j < 1100; j++) { const x = r(0, 1024), h = r(0, 70); blatt(x, u - h * .6, r(16, 30), r(3, 5), -Math.PI / 2 + r(-.8, .8), ton(96, 24, 24 + h * .1)); } for (let j = 0; j < 1500; j++) { const x = r(0, 1024); punkt(x, u - r(26, 90) * (.78 + .22 * Math.sin(x * .049)), r(2, 3.6), wahl([['#b0578f', '#c06a9e'], ['#e9dfe6', '#d9c6d6'], ['#8f3f78', '#a45490'], ['#c67fb0', '#b46a9c']][block(x)])); } }
      if (n === GRAS) { for (let i = 0; i < 9; i++) { const x = i * 114 + 50; for (let j = 0; j < 90; j++) { const a = r(-.75, .75); blatt(x + a * 16, u, r(130, 245), r(3, 5), -Math.PI / 2 + a, ton(82, 30, 40)); } for (let j = 0; j < 9; j++) { const a = r(-.45, .45), l = r(225, 300), x2 = x + Math.sin(a) * l, y2 = u - Math.cos(a) * l; stiel(x, u, x2, y2, 2, '#b4a86c'); for (let q = 0; q < 9; q++) punkt(x2 - Math.sin(a) * q * 7, y2 + Math.cos(a) * q * 7, r(3, 5.5), wahl(['#d8c79a', '#c9b485'])); } } }
      g.restore(); }
    const t = einmal(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // aP: x Bewegung im Wind, y Wechselflor, z 1 Lavendel, 2 Heide, 3 Gräser. Rosen, Stauden und Lavendel blühen nur im Sommer und Herbst
  const blattwerk = () => stoff ||= pbr({ map: tafel(), side: THREE.DoubleSide, roughness: .8 }, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP;uniform vec4 uJahr;varying float vImmer,vBlust;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.y-=aP.y*(uJahr.y>.5?${((AB[WINTER] - AB[SOMMER]) / GANZ).toFixed(5)}:uJahr.z>.5?${((AB[TULPEN] - AB[SOMMER]) / GANZ).toFixed(5)}:0.);vImmer=max(aP.y,aP.z>.5&&aP.z<2.5?1.:0.);vBlust=aP.y<.5&&aP.z<1.5?1.:0.;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wi=sin(uZeit*1.7+position.x*.9+position.z*1.3)*.03*aP.x;transformed.x+=wi;transformed.z+=wi*.6;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vImmer,vBlust;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);if(tx.a<.42)discard;vec3 pf=tx.rgb/max(tx.a,.2);float pl=dot(pf,vec3(.3,.6,.1));if(vBlust>.5&&max(uJahr.y,uJahr.z)>.5&&(max(pf.r,pf.b)>pf.g*1.1||pl>.42))discard;pf=mix(vec3(pl),pf,.94);pf=mix(pf,(pl*.8+.05)*vec3(1.18,.90,.62),max(uJahr.y,uJahr.x*.45)*(1.-vImmer)*.88);diffuseColor.rgb*=max(pf,vec3(0.))*.52;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\ngGlanz=.02;');
  }, 'parkblumen', true);

  /** Reihen längs und quer durch das Beet, an der längsten Kante ausgerichtet; jede Reihe besteht aus schrägen Karten, so ist es von allen Seiten dicht */
  function pflanzen(B) {
    const p = [], n = [], u = [], w = [], ix = [];
    for (const b of B) {
      const P = b.ring, s = SORTE[b.art] ?? SOMMER, z0 = bruch(P[0][0] * 1.37 + P[0][1] * 2.11), h0 = HOCH[s], t0 = 1 - (AB[s] + 3) / GANZ, t1 = 1 - (AB[s] + ZEILE[s] - 2) / GANZ; let best = 0, c0 = 1, n0 = 0;
      for (let i = 0; i < P.length; i++) { const a = P[i], e = P[(i + 1) % P.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l > best) { best = l; c0 = (e[0] - a[0]) / l; n0 = (e[1] - a[1]) / l; } }
      for (const [c, sn] of [[c0, n0], [-n0, c0]]) {
      const Q = P.map(([x, z]) => [x * c + z * sn, -x * sn + z * c]), v0 = Math.min(...Q.map(q => q[1])), v1 = Math.max(...Q.map(q => q[1])), rand = b.rand === 2 ? .3 : b.rand ? .16 : .08, m = Math.max(1, Math.round((v1 - v0 - 2 * rand) / (REIHE[s] * (FERN ? 2.3 : 1.7)))), ab = (v1 - v0 - 2 * rand) / m, stueck = s === SOMMER ? 1 : s === ROSEN ? .8 : 2.4;
      for (let i = 0; i < m; i++) {
        const v = v0 + rand + ab * (i + .5), X = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], e = Q[(k + 1) % Q.length]; if (a[1] > v !== e[1] > v) X.push(a[0] + (e[0] - a[0]) * (v - a[1]) / (e[1] - a[1])); } X.sort((a, e) => a - e);
        for (let k = 0; k + 1 < X.length; k += 2) { const l0 = X[k] + rand, l1 = X[k + 1] - rand; if (l1 - l0 < .15) continue; const zahl = Math.max(1, Math.round((l1 - l0) / stueck)), dl = (l1 - l0) / zahl;
          for (let j = 0; j < zahl; j++) { const q0 = l0 + dl * j, q1 = q0 + dl, zf = bruch(z0 * 91 + i * .618 + j * .377), h = h0 * (.88 + zf * .24), farb = s === SOMMER ? (b.sorte ? b.sorte - 1 : (Math.floor(z0 * 4) + (c === c0 ? Math.min(i, m - 1 - i) : Math.min(j, zahl - 1 - j)) % 2) % 4) + .02 + zf * .1 : s === ROSEN ? .8 * (Math.floor(bruch(Math.sin(Math.floor((q0 - l0) / 4.2) * 12.9 + Math.floor(i / 6) * 78.2 + z0 * 9) * 43758.5) * 5)) + .01 : zf * 4;
            for (const [a, e] of [[-.05, -.2], [.05, .2]]) { const k0 = p.length / 3; for (const [q, y, d, tt] of [[q0, 0, a, t1], [q1, 0, a, t1], [q1, h, e, t0], [q0, h, e, t0]]) { const vv = v + d * Math.min(1, ab / .5), x = q * c - vv * sn, z = q * sn + vv * c; p.push(x, H(x, z) + .03 + y, z); n.push(-sn * e * 1.2, .95, c * e * 1.2); u.push(farb / 4 + (q - q0) / 4 * (s === SOMMER ? Math.min(1, .9 / dl) : s === ROSEN ? Math.min(1, .78 / dl) : 1), tt); w.push(y ? 1 : 0, s === SOMMER ? 1 : 0, s === LAVENDEL ? 1 : s === HEIDE ? 2 : s === GRAS ? 3 : 0); } ix.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); } } }
      } }
    }
    if (!ix.length) return null; const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('aP', new THREE.BufferAttribute(Uint8Array.from(w), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, blattwerk()); m.receiveShadow = true; return m;
  }

  // ---------- Einfassung und geschnittene Gehölze (im Hausnetz)
  function rand(G, b) {
    const P = b.ring, hecke = b.rand === 2, h = hecke ? .34 : .07, br = hecke ? .3 : .12, f = hecke ? hell('#fff', .74) : hell('#d8d2c6', 1.2); let fl = 0; for (let i = 0; i < P.length; i++) { const a = P[i], e = P[(i + 1) % P.length]; fl += a[0] * e[1] - e[0] * a[1]; } const t = fl > 0 ? 1 : -1;
    for (let i = 0; i < P.length; i++) { const a = P[i], e = P[(i + 1) % P.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < .08) continue; const ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, nx = -uz * t, nz = ux * t, z = Math.max(1, Math.round(l / 3)); G.art = hecke ? [E.hecke, 6, -1, 0] : [E.beton, 0, -1, 0]; G.wand = [l, h, 0, bruch(a[0] * .71)];
      for (let k = 0; k < z; k++) { const s0 = l * k / z, s1 = l * (k + 1) / z, C = (s, q, y) => { const x = a[0] + ux * s + nx * q, w = a[1] + uz * s + nz * q; return [x, H(x, w) + y, w]; }; // q: nach innen
        G.platte([C(s0, 0, -.2), C(s1, 0, -.2), C(s1, 0, h), C(s0, 0, h)], [-nx, 0, -nz], f, [[s0, -.2], [s1, -.2], [s1, h], [s0, h]]); G.platte([C(s0, br, -.1), C(s1, br, -.1), C(s1, br, h), C(s0, br, h)], [nx, 0, nz], f, [[s0, -.1], [s1, -.1], [s1, h], [s0, h]]); G.platte([C(s0, 0, h), C(s1, 0, h), C(s1, br, h), C(s0, br, h)], [0, 1, 0], f); } }
  }
  /** Form 0 Kugel, 1 Kegel, 2 Säule, 3 Würfel */
  function gehoelz(G, k) {
    const f = hell('#fff', .74), y0 = H(k.x, k.z), z = bruch(k.x * .37 + k.z * .73), n = k.form === 3 ? 4 : FERN ? 8 : 12; G.art = [E.hecke, 6, -1, 0]; G.wand = [1, k.h, 0, z];
    if (k.form === 3) { const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [k.x + a * k.r, k.z + b * k.r]); for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4], hin = [(a[0] + b[0]) / 2 - k.x, 0, (a[1] + b[1]) / 2 - k.z]; G.platte([[a[0], y0 - .3, a[1]], [b[0], y0 - .3, b[1]], [b[0], y0 + k.h, b[1]], [a[0], y0 + k.h, a[1]]], hin, f, [[0, -.3], [2 * k.r, -.3], [2 * k.r, k.h], [0, k.h]]); } G.platte(e.map(p => [p[0], y0 + k.h, p[1]]), [0, 1, 0], f); return; }
    const S = k.form === 1 ? [[1, -.1], [.98, .06], [.62, .42], [.3, .75], [.02, 1]] : k.form === 2 ? [[.86, -.1], [1, .12], [.97, .7], [.62, .93], [.02, 1]] : [[.62, -.08], [.9, .15], [1, .4], [.9, .68], [.58, .9], [.02, 1]], R = [];
    S.forEach(([a, b], j) => { const r = [], v = S[Math.min(j + 1, S.length - 1)], u = S[Math.max(j - 1, 0)], dy = (v[1] - u[1]) * k.h, dr = (u[0] - v[0]) * k.r, l = Math.hypot(dy, dr) || 1; for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, e = 1 + .05 * Math.sin(w * 3 + z * 9 + j), c = Math.cos(w), s = Math.sin(w); r.push(G.ecke(k.x + c * k.r * a * e, y0 + b * k.h, k.z + s * k.r * a * e, c * dy / l, dr / l, s * dy / l, f, w * k.r, b * k.h)); } R.push(r); });
    for (let j = 1; j < R.length; j++) for (let i = 1; i <= n; i++) G.i.push(R[j - 1][i - 1], R[j][i - 1], R[j - 1][i], R[j - 1][i], R[j][i - 1], R[j][i]);
  }
  /** Laubengang: weiße Pfosten, zwei Balken, Latten quer */
  function laube(G, l, sperren) {
    const f = hell('#ecebe6', 1.1), L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), ux = (l.b[0] - l.a[0]) / L, uz = (l.b[1] - l.a[1]) / L, n = Math.max(1, Math.round(L / 2.6)), ort = (s, q) => [l.a[0] + ux * s - uz * q, l.a[1] + uz * s + ux * q], q0 = l.br / 2 - .3, Y = Array.from({ length: n + 1 }, (_, i) => Math.max(...[-q0, q0].map(q => H(...ort(L * i / n, q)))) + l.h), y = s => { const u = Math.min(n - .001, Math.max(0, s / L * n)), i = u | 0; return Y[i] + (Y[i + 1] - Y[i]) * (u - i); }; G.art = [E.beton, 0, -1, 0]; G.wand = [L, l.h, 0, .3];
    const balken = (s0, q0, s1, q1, b, h, dy) => { const d = Math.hypot(s1 - s0, q1 - q0), c = (s1 - s0) / d, e = (q1 - q0) / d, P = (t, v, o) => { const s = t ? s1 : s0, q = t ? q1 : q0, [x, z] = ort(s - e * v, q + c * v); return [x, y(s) + dy + o, z]; }, N = v => [(-e * ux - c * uz) * v, 0, (-e * uz + c * ux) * v]; for (const v of [-1, 1]) G.platte([P(0, v * b / 2, 0), P(1, v * b / 2, 0), P(1, v * b / 2, h), P(0, v * b / 2, h)], N(v), f); G.platte([P(0, -b / 2, h), P(1, -b / 2, h), P(1, b / 2, h), P(0, b / 2, h)], [0, 1, 0], f); G.platte([P(0, -b / 2, 0), P(1, -b / 2, 0), P(1, b / 2, 0), P(0, b / 2, 0)], [0, -1, 0], f); };
    for (let i = 0; i <= n; i++) for (const q of [-q0, q0]) { const s = L * i / n, [x, z] = ort(s, q), u = H(x, z) - .2, o = y(s); for (let k = 0; k < 4; k++) { const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * .06, z + b * .06]), a = e[k], b = e[(k + 1) % 4]; G.platte([[a[0], u, a[1]], [b[0], u, b[1]], [b[0], o, b[1]], [a[0], o, a[1]]], [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z], f); } sperren(x, z, .1); }
    for (const q of [-q0, q0]) for (let i = 0; i < n; i++) balken(L * i / n, q, L * (i + 1) / n, q, .1, .16, 0); for (let s = .2, d = FERN ? .9 : .5; s < L; s += d) balken(s, -l.br / 2, s, l.br / 2, .05, .12, .16);
  }
  function bauen(T, gr, G, sperren) {
    const t = T.park; if (!t) return; for (const b of t.B) if (b.rand) rand(G, b); for (const l of t.L) laube(G, l, sperren); for (const k of t.K) { gehoelz(G, k); for (let a = -k.r * .6; a <= k.r * .61; a += .5) for (let b = -k.r * .6; b <= k.r * .61; b += .5) sperren(k.x + a, k.z + b, .1); }
    const m = pflanzen(t.B); if (m) { gr.add(T.parkbeete = m); m.geometry.computeBoundingSphere(); }
  }
  /** Blumen nur in der Nähe zeichnen */
  function bild(R) { for (const T of kacheln.values()) if (T.parkbeete) { const s = T.parkbeete.geometry.boundingSphere; T.parkbeete.visible = Math.hypot(s.center.x - R.x, s.center.z - R.z) - s.radius < (FERN ? 75 : 150); } }
  return { lesen, irrgarten, ausweichen, reservieren, bauen, bild };
})();
