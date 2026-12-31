'use strict';
// Bäume, Gras, Autos und Straßenmöbel. Nahe Dinge kommen aus gemeinsamen Vorräten, ferne Bäume sind Tafeln.
let BAUM, MOD; const vorrat = {}, LEER = new THREE.Vector3();
const BLATT = { t: { linde: [.62, .66, .50], eiche: [.58, .60, .42], birke: [.72, .74, .50], kiefer: [.46, .52, .40], busch: [.58, .62, .46], waldbaum: [.60, .66, .46] } };
const ARTEN = ['linde', 'eiche', 'birke', 'kiefer', 'busch', 'waldbaum'];

function netzAus(d) {
  const g = new THREE.BufferGeometry(), P = auspacken(d.p, Int16Array), N = auspacken(d.n, Int8Array), p = new Float32Array(P.length), s = d.m / 32767; for (let i = 0; i < P.length; i++) p[i] = P[i] * s;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  if (d.u) { const U2 = auspacken(d.u, Int16Array), u = new Float32Array(U2.length); for (let i = 0; i < u.length; i++) u[i] = U2[i] / 32767 * d.um; g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
  if (d.a) g.setAttribute('ao', new THREE.BufferAttribute(auspacken(d.a, Uint8Array), 1, true)); g.setIndex(new THREE.BufferAttribute(auspacken(d.i, Uint16Array), 1)); return g;
}
/** Teile zu einer Form verbinden: [Geometrie, Farbe, [x,y,z], [sx,sy,sz], [Rauheit, Metall, Leuchten], [rx,ry,rz]] */
function form(teile) {
  const pos = [], nor = [], col = [], rm = [], c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [geo, farbe, o, gr = [1, 1, 1], art = [.6, 0, 0], dr = [0, 0, 0]] of teile) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M.compose(new THREE.Vector3(...o), q.setFromEuler(new THREE.Euler(...dr)), new THREE.Vector3(...gr))); c.set(farbe);
    for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (let i = 0; i < g.attributes.position.count; i++) { col.push(c.r, c.g, c.b); rm.push(...art); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('rm', new THREE.Float32BufferAttribute(rm, 3)); return g;
}
const kiste = new THREE.BoxGeometry(1, 1, 1), glocke = new THREE.SphereGeometry(1, 8, 5), rohr = new THREE.CylinderGeometry(1, 1, 1, 10, 1), kugelF = new THREE.SphereGeometry(1, 14, 10), mastR = new THREE.CylinderGeometry(.62, 1, 1, 10, 1, true);
const MET = [.45, .7, 0], LACK = [.4, .1, 0], PLA = [.6, 0, 0], HOLZ = [.75, 0, 0];
// Bank: Sitzfläche zeigt nach +x, Lehne steht bei -x
const BANK = [...[0, 1, 2, 3].map(i => [kiste, '#7d5a3a', [-.21 + i * .125, .45, 0], [.105, .04, 1.8], HOLZ]), ...[0, 1, 2].map(i => [kiste, '#7d5a3a', [-.30 - i * .035, .62 + i * .125, 0], [.035, .1, 1.8], HOLZ, [0, 0, .26]]), ...[-.7, .7].flatMap(z => [[kiste, '#2d3236', [-.02, .21, z], [.44, .05, .05], MET], [kiste, '#2d3236', [.16, .21, z], [.05, .43, .05], MET], [kiste, '#2d3236', [-.2, .21, z], [.05, .43, .05], MET], [kiste, '#2d3236', [-.33, .66, z], [.03, .5, .05], MET, [0, 0, .26]]])];
/** „TAXI“ aus flachen Leisten auf beiden Seiten einer Tafel, die nach ±x schaut: Mitte in Höhe y, Abstand x, Schrifthöhe h */
const taxiSchrift = (x, y, h, f) => [1, -1].flatMap(s => [[0, .42, .68, .17, 0], [0, -.08, .17, .84, 0], [.51, 0, .17, 1.04, -.34], [.85, 0, .17, 1.04, .34], [.68, -.2, .36, .15, 0], [1.42, 0, .17, 1.14, .55], [1.42, 0, .17, 1.14, -.55], [1.98, 0, .17, 1, 0]].map(([a, o, b, l, w]) => [kiste, f, [s * x, y + o * h, s * (.86 - a) * h], [.006, l * h, b * h], [.6, 0, 0], [s * w, 0, 0]])); // T T A A A X X I: Mitte, Höhe, Breite, Länge, Neigung
const FORMEN = {
  taxischild: () => form([[kiste, '#ffd21f', [0, .10, 0], [.12, .15, .46], [.35, 0, 1.6]], [kiste, '#17191b', [0, .012, 0], [.10, .025, .40], PLA], ...taxiSchrift(.062, .10, .115, '#141414')]),
  laterne: () => form([[mastR, '#7e8683', [0, 2.9, 0], [.085, 5.8, .085], MET], [rohr, '#7e8683', [0, .45, 0], [.105, .9, .105], MET], [rohr, '#7e8683', [.42, 5.86, 0], [.032, .9, .032], MET, [0, 0, Math.PI / 2 - .12]], [kiste, '#6d7472', [1.05, 5.93, 0], [.74, .09, .25], LACK, [0, 0, .06]], [kiste, '#ffe0b0', [1.08, 5.875, 0], [.56, .03, .19], [.3, 0, 14], [0, 0, .06]]]),
  // Zwei Glocken an Krummstäben auf einem hohen Mast, wie auf der Schloßbrücke
  kandelaber: () => { const f = '#3f9f99', t = [[mastR, f, [0, 3.2, 0], [.085, 6.4, .085], MET], [rohr, f, [0, .5, 0], [.11, 1, .11], MET], [rohr, f, [0, 5.95, 0], [.1, .16, .1], MET]], b = [[0, 6.2], [.13, 6.62], [.42, 6.92], [.75, 6.86], [.94, 6.6], [.98, 6.3]]; for (const s of [1, -1]) { for (let i = 1; i < b.length; i++) { const [x0, y0] = b[i - 1], [x1, y1] = b[i], l = Math.hypot(x1 - x0, y1 - y0); t.push([rohr, f, [s * (x0 + x1) / 2, (y0 + y1) / 2, 0], [.034, l * 1.08, .034], MET, [0, 0, -s * Math.atan2(x1 - x0, y1 - y0)]]); } t.push([mastR, f, [s * .98, 6.2, 0], [.1, .24, .1], MET], [mastR, f, [s * .98, 6, 0], [.27, .22, .27], MET], [glocke, '#ffe9c4', [s * .98, 5.9, 0], [.22, .15, .22], [.3, 0, 9]]); } return form(t); },
  ampel: () => {
    const t = [[mastR, '#8b918f', [0, 1.75, 0], [.075, 3.5, .075], MET]], dach = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, Math.PI * .5, Math.PI);
    t.push([kiste, '#15181a', [-.13, 2.95, 0], [.17, .92, .31], PLA], [kiste, '#e9e9e4', [-.05, 2.95, 0], [.02, 1.02, .41], PLA]);
    [['#ff2010', 3.24, 2], ['#ffb000', 2.95, 3], ['#10ff70', 2.66, 4]].forEach(([f, y, k]) => { t.push([rohr, f, [-.222, y, 0], [.105, .02, .105], [.25, 0, k], [0, 0, Math.PI / 2]], [dach, '#101214', [-.29, y, 0], [.12, .16, .12], PLA, [Math.PI, 0, Math.PI / 2]]); });
    return form([...t, [kiste, '#e8c31c', [.0, 1.15, .1], [.12, .2, .07], PLA]]);
  },
  /** Hoher Mast mit Ausleger nach links über die Fahrbahn, steht um den niedrigen Ampelmast herum */
  ampelarm: () => {
    const G = '#8b918f', t = [[mastR, G, [0, 2.75, 0], [.095, 5.5, .095], MET]], b = [[5.4, 0], [5.72, -.22], [5.86, -.6], [5.92, -3.9]], dach = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, Math.PI * .5, Math.PI);
    for (let i = 1; i < b.length; i++) { const [y0, z0] = b[i - 1], [y1, z1] = b[i], l = Math.hypot(y1 - y0, z1 - z0); t.push([rohr, G, [0, (y0 + y1) / 2, (z0 + z1) / 2], [.058, l * 1.04, .058], MET, [Math.atan2(z1 - z0, y1 - y0), 0, 0]]); }
    t.push([kiste, '#15181a', [-.13, 5.42, -3.8], [.17, .92, .31], PLA], [kiste, '#e9e9e4', [-.05, 5.42, -3.8], [.02, 1.22, .62], PLA], [kiste, '#15181a', [-.044, 5.42, -3.8], [.012, 1.28, .68], PLA]);
    [['#ff2010', 5.71, 2], ['#ffb000', 5.42, 3], ['#10ff70', 5.13, 4]].forEach(([f, y, k]) => { t.push([rohr, f, [-.222, y, -3.8], [.105, .02, .105], [.25, 0, k], [0, 0, Math.PI / 2]], [dach, '#101214', [-.29, y, -3.8], [.12, .16, .12], PLA, [Math.PI, 0, Math.PI / 2]]); });
    return form(t);
  },
  halt: () => form([[rohr, '#8b918f', [0, 1.35, 0], [.035, 2.7, .035], MET], [rohr, '#f2c811', [0, 2.72, 0], [.235, .03, .235], LACK, [Math.PI / 2, 0, 0]], [rohr, '#0b6b3a', [0, 2.72, 0], [.25, .024, .25], LACK, [Math.PI / 2, 0, 0]], ...[-1, 1].flatMap(s => [[kiste, '#0b6b3a', [-.07, 2.72, s * .018], [.045, .24, .006], LACK], [kiste, '#0b6b3a', [.07, 2.72, s * .018], [.045, .24, .006], LACK], [kiste, '#0b6b3a', [0, 2.72, s * .018], [.1, .045, .006], LACK]]), [kiste, '#f4f4f2', [0, 1.55, 0], [.36, .5, .03], LACK]]),
  haus: () => form([...[[-1.9, -.65], [-1.9, .65], [1.9, -.65], [0, -.65]].map(([x, z]) => [kiste, '#3c4246', [x, 1.2, z], [.07, 2.4, .07], MET]), [kiste, '#3c4246', [0, 2.44, 0], [4.2, .1, 1.7], MET], [kiste, '#dfe3e4', [0, 2.38, 0], [4.0, .03, 1.5], [.4, 0, .9]], [kiste, '#7a5638', [-.2, .48, -.4], [2.4, .05, .36], HOLZ], [kiste, '#3c4246', [-1.1, .23, -.4], [.05, .46, .3], MET], [kiste, '#3c4246', [.7, .23, -.4], [.05, .46, .3], MET], [kiste, '#e8ecee', [1.9, 1.2, 0], [.09, 1.75, 1.1], [.2, 0, 1.6]], [kiste, '#b4552c', [1.952, 1.2, 0], [.01, 1.6, .98], [.3, 0, 1.2]], [kiste, '#3c4246', [0, .08, -.65], [3.8, .06, .05], MET]]),
  scheibe: () => { const g = new THREE.BufferGeometry(), p = [], n = []; for (const [a, b, c] of [[[-1.87, .15, -.65], [1.87, .15, -.65], 0], [[-1.9, .15, -.62], [-1.9, .15, .62], 1]]) { const q = [a, b, [b[0], 2.3, b[2]], [a[0], 2.3, a[2]]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); n.push(...(c ? [1, 0, 0] : [0, 0, 1])); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; },
  /** Rundballen aus Stroh, liegt auf der Seite */
ballen: () => form([[new THREE.CylinderGeometry(1, 1, 1, 14, 1), '#b8995a', [0, .66, 0], [.68, 1.2, .68], [.9, 0, 0], [0, 0, Math.PI / 2]], ...[-1, 1].flatMap(s => [.6, .42, .22].map((r, i) => [new THREE.CircleGeometry(1, 10), i % 2 ? '#a58748' : '#c9ab69', [s * (.604 + i * .004), .66, 0], [r, r, 1], [.9, 0, 0], [0, s * Math.PI / 2, 0]]))]),
  bank: () => form(BANK), bankplatte: () => form([...BANK, [kiste, '#6b655b', [0, -.25, 0], [1.24, .5, 2.2], [.9, 0, 0]]]), // Platte reicht bis an den Wegrand, Oberkante bei 0
  korb: () => form([[rohr, '#6a7276', [.24, .55, 0], [.028, 1.1, .028], MET], [mastR, '#d9641a', [0, .72, 0], [.2, .55, .2], PLA, [Math.PI, 0, 0]], [rohr, '#1b1d1e', [0, .985, 0], [.19, .02, .19], PLA], [rohr, '#d9641a', [0, 1.02, 0], [.21, .03, .21], PLA]]),
  /** Mülleimer mit Presse: blauer Kasten, Edelstahlklappe, orange Streifen, Fußpedal; vorn ist +x. Nach einem Foto vom Stadthafen */
  meg: () => {
    const BL = '#1b2470', OR = '#ee7a22', ST = '#a9a697', WE = '#f3f3ee', L = [.38, .15, 0], E = [.35, .75, 0], teile = [], S = [[.13, .245, .27, .27], [.62, .275, .285, .29], [.86, .305, .29, .3], [1.2, .305, .29, .3], [1.27, .295, .285, .25], [1.3, .27, .26, .17]]; // Höhe, halbe Breite, Tiefe hinten, vorn
    const p = [], n = [], u = new THREE.Vector3(), v = new THREE.Vector3(), eck = ([y, b, h, f]) => [[f, y, b], [f, y, -b], [-h, y, -b], [-h, y, b]], vier = (a, b, c, d) => { u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); u.cross(v).normalize(); for (const q of [a, b, c, a, c, d]) { p.push(...q); n.push(u.x, u.y, u.z); } };
    for (let i = 1; i < S.length; i++) { const a = eck(S[i - 1]), b = eck(S[i]); for (let k = 0; k < 4; k++) vier(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]); } const o = eck(S[S.length - 1]); vier(o[0], o[1], o[2], o[3]);
    const K = new THREE.BufferGeometry(); K.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); K.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    teile.push([K, BL, [0, 0, 0], [1, 1, 1], L], [kiste, ST, [0, .065, 0], [.5, .13, .48], E], [kiste, '#77756b', [.29, .07, 0], [.12, .02, .24], E], // Sockel und Pedal
      [kiste, ST, [.297, 1.02, 0], [.012, .36, .52], E], [kiste, '#1b1c1d', [.302, 1.0, 0], [.006, .27, .44], PLA], [kiste, '#bdb9a9', [.305, 1.0, 0], [.008, .255, .425], E], [rohr, '#d5d2c6', [.325, 1.09, 0], [.012, .26, .012], E, [Math.PI / 2, 0, 0]], [kiste, '#20242c', [.303, 1.175, .14], [.006, .03, .07], PLA], [kiste, '#22e08a', [.303, 1.175, .03], [.006, .032, .035], [.3, 0, 1.4]], // Klappe mit Griff, Solarfeld, grünes Licht
      [kiste, OR, [.299, .8, 0], [.008, .045, .42], L], [kiste, ST, [.294, .6, .0], [.01, .15, .19], E], [kiste, '#d9d6c9', [.299, .6, .0], [.008, .115, .15], PLA], [kiste, '#141414', [.304, .605, -.03], [.004, .022, .022], PLA]); // Streifen und Aschenbecher
    for (const s of [1, -1]) for (const [y, h] of [[1.06, .24], [.24, .16]]) teile.push([kiste, OR, [-.1, y, s * (y > .8 ? .307 : .262)], [.09, h, .008], L]);
    return form(teile);
  },
  post: () => form([[kiste, '#f2c200', [0, 1.02, 0], [.36, .62, .5], LACK], [rohr, '#f2c200', [0, 1.33, 0], [.18, .5, .1], LACK, [Math.PI / 2, 0, 0]], [kiste, '#17181a', [.182, 1.2, 0], [.01, .035, .34], PLA], [kiste, '#17181a', [.182, 1.0, .02], [.01, .1, .2], PLA], [kiste, '#4a4f52', [0, .36, 0], [.09, .72, .09], MET]]),
  zebra: () => form([[rohr, '#8b918f', [0, 1.2, 0], [.03, 2.4, .03], MET], [kiste, '#1552a8', [0, 2.35, 0], [.03, .6, .6], LACK], [kiste, '#f4f4f2', [-.018, 2.35, 0], [.006, .4, .44], LACK, [0, 0, 0]], [kiste, '#15181a', [-.024, 2.34, .02], [.006, .22, .05], LACK, [.2, 0, 0]], [kugelF, '#15181a', [-.022, 2.48, -.01], [.006, .03, .03], LACK], ...[-.14, -.05, .04, .13].map(z => [kiste, '#15181a', [-.024, 2.2, z], [.006, .06, .045], LACK])])
};

/** Vorrat gleicher Dinge rund um den Spieler */
class Schwarm {
  constructor(name, geo, mat, max, weite, o = {}) {
    const m = this.m = new THREE.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.castShadow = !!o.schatten; m.receiveShadow = o.empf !== false; Object.assign(this, { name, max, weite, ab: o.ab || 0, farben: o.farben }); if (o.tiefe) m.customDepthMaterial = o.tiefe;
    if (o.farben) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.c = o.farben.map(f => new THREE.Color(...[].concat(f))); } szene.add(m); vorrat[o.schluessel || name] = this;
  }
  fuellen(x, z, ax, az) {
    const m = this.m, A = m.instanceMatrix.array, w2 = this.weite ** 2, a2 = this.ab ** 2; let n = 0; m.position.set(ax, 0, az);
    for (const T of kacheln.values()) {
      const L = T.dinge && T.dinge[this.name]; if (!L || !T.gruppe.parent || abstand(T, x, z) > this.weite) continue;
      for (let i = 0; i < L.length && n < this.max; i += 8) { // x, y, z, Drehung, Größe, Höhe, Neigung, Farbe
        const d = (L[i] - x) ** 2 + (L[i + 2] - z) ** 2; if (d > w2 || d < a2) continue; const c = Math.cos(L[i + 3]), s = Math.sin(L[i + 3]), g = L[i + 4], k = n * 16, cn = Math.cos(L[i + 6]), sn = Math.sin(L[i + 6]);
        A[k] = c * cn * g; A[k + 1] = sn * g; A[k + 2] = -s * cn * g; A[k + 3] = 0; A[k + 4] = -c * sn * g; A[k + 5] = cn * g * L[i + 5]; A[k + 6] = s * sn * g; A[k + 7] = 0; A[k + 8] = s * g; A[k + 9] = 0; A[k + 10] = c * g; A[k + 11] = 0; A[k + 12] = L[i] - ax; A[k + 13] = L[i + 1]; A[k + 14] = L[i + 2] - az; A[k + 15] = 1;
        if (this.farben) { const f = this.c[L[i + 7] % this.c.length], q = m.instanceColor.array; q[n * 3] = f.r; q[n * 3 + 1] = f.g; q[n * 3 + 2] = f.b; } n++;
      }
    }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}
const LACKE = ['#c9cdd0', '#1b1d21', '#6f767b', '#5c1216', '#142d54', '#e4e4e1', '#2f3940', '#23402c', '#8a8f92', '#9c1c1c', '#d8d5cc', '#0d1016', '#e6d2b5']; // das letzte nur für Taxibusse: Hellelfenbein, RAL 1015
const TAXI = { farbe: 12, dach: { 2: [.35, 1.92] } }; // Taxibus: Lage des Dachschilds
const TOENE = [[1, 1, 1], [1.12, 1.08, .92], [.88, .95, .85], [1.18, 1.10, .80], [.80, .88, .84], [1.05, .98, .8]];
const WIND = 'vec3 bp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float wi=sin(uZeit*1.1+bp.x*.13+bp.z*.17)+.5*sin(uZeit*2.3+bp.x*.31);transformed.xz+=vec2(.8,.6)*wi*pow(max(position.y,0.)*.1,1.7)*.14;vWeg=distance(cameraPosition.xz,bp.xz)/uBaumNah;vSo=vec3(fract(sin(dot(floor(bp.xz*4.),vec2(12.9898,78.233)))*43758.5453),fract(sin(dot(floor(bp.xz*4.),vec2(39.346,11.135)))*24634.6345),0.);';
// Laub durchs Jahr: so.x, so.y Zufall je Baum, im = immergrün. Im Herbst verfärbt sich jeder Baum zu seiner Zeit, im Winter bleiben die Zweige, im Frühling blühen einzelne
const LAUBJAHR = `vec3 laubjahr(vec3 alb,vec3 bl,vec3 so,float im,float fl){float l=dot(bl,vec3(.3,.6,.1));if(im>.5)return alb;
 if(uJahr.x>.01){vec3 z=so.x<.34?vec3(1.05,.70,.10):so.x<.62?vec3(1.0,.42,.07):so.x<.82?vec3(.62,.30,.10):vec3(.72,.12,.05);z=mix(z,vec3(.95,.72,.16),fl*.45);float st=smoothstep(so.y*.62,so.y*.62+.38,uJahr.x*mix(.80,1.,fl));alb=mix(alb,z*l*1.25,st*(so.y>.93?.35:1.));}
 if(uJahr.z>.01){alb=mix(alb,alb*vec3(1.22,1.16,.72),uJahr.z);if(so.y>.90)alb=mix(alb,(so.x<.5?vec3(.80,.72,.70):vec3(.78,.50,.56))*(.55+l),uJahr.z*step(.34,fl));}
 return alb;}`;
const IGNF = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';

function autoForm(d, fern, nr) {
  const g = netzAus(fern ? d.fern : d.nah), n = g.attributes.position.count, P = [...g.attributes.position.array], N = [...g.attributes.normal.array].map(v => v / 127), U2 = Array(n * 2).fill(0), T = Array(n * 2).fill(0).map((_, i) => i & 1 ? 0 : nr), I = [...g.index.array], [v, h, r] = d.rad, k = fern ? 10 : 22;
  for (const x of [v, h]) for (const s of [-1, 1]) for (const [r2, tief] of [[r, .0], [r, .21]].slice(0, 1)) {
    const a = P.length / 3, za = s * (d.w - .02), zi = s * (d.w - .24); P.push(x, r, za + s * -.02); N.push(0, 0, s); U2.push(0, 0); T.push(nr, 1);
    for (let i = 0; i <= k; i++) { const w = i / k * 6.28318, c = Math.cos(w), t = Math.sin(w); P.push(x + c * r2, r + t * r2, za); N.push(c * .4, t * .4, s); U2.push(c, t); T.push(nr, 1); P.push(x + c * r2, r + t * r2, zi); N.push(c, t, 0); U2.push(c * 1.02, t * 1.02); T.push(nr, 1); }
    for (let i = 0; i < k; i++) { const p = a + 1 + i * 2; s > 0 ? I.push(a, p, p + 2, p, p + 1, p + 2, p + 1, p + 3, p + 2) : I.push(a, p + 2, p, p, p + 2, p + 1, p + 1, p + 2, p + 3); }
  }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); e.setAttribute('teil', new THREE.Float32BufferAttribute(T, 2)); e.setIndex(I); return e;
}
let blattTex, fernU, grasU;
async function naturLaden() {
  const tex = (b, srgb, art = 8) => { const t = einmal(new THREE.Texture(b)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = art; t.needsUpdate = true; return t; };
  const [B, M, auto, maske, ff, fn, ...zw] = await Promise.all([json('bilder/baeume.json'), json('bilder/modelle.json'), ...['auto.jpg', 'auto_maske.png', 'fern_farbe.webp', 'fern_normale.webp', 'zweig_linde.png', 'zweig_eiche.png', 'zweig_birke.png', 'zweig_kiefer.png'].map(n => /maske|normale/.test(n) ? handybild(n) : foto('bilder/' + n))]);
  BAUM = B; MOD = M; blattTex = zw.map(b => tex(b, true, 4)); const A2C = Q.msaa > 0;

  // Nahe Bäume
  const flug = 'attribute float ao;varying float vAo,vWeg;varying vec2 vTu;varying vec3 vSo;uniform float uBaumNah;';
  const weg = 'if(ign(gl_FragCoord.xy)>1.-smoothstep(.84,1.,vWeg))discard;';
  const holz = pbr({}, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + flug).replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vTu=uv;' + WIND);
    einsetzen(s, weg + ACHSEN + 'vec2 u=vTu*vec2(2.,.6);Stoff g=stoffG(17.,u,dFdx(u),dFdy(u));alb=g.f*1.5;ra=.9;gRaum=vAo;nW=normalize(N+T*g.n.x*.8);', IGNF + 'varying float vAo,vWeg;varying vec2 vTu;');
  }, 'holz');
  ARTEN.forEach((a, i) => {
    const t = blattTex[[0, 1, 2, 3, 0, 0][i]], ton = BLATT.t[a], immer = { value: i === 3 ? 1 : 0 };
    const laub = pbr({ side: THREE.DoubleSide, alphaToCoverage: A2C }, s => {
      s.uniforms.uBl = { value: t }; s.uniforms.uTon = { value: new THREE.Color(...ton) }; s.uniforms.uImm = immer;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + flug).replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vTu=uv;' + WIND + 'transformed+=normal*sin(uZeit*2.7+dot(position,vec3(3.1,2.3,4.7)))*.03;');
      einsetzen(s, weg + `vec4 bl=texture2D(uBl,vTu);float fl=fract(sin(dot(floor(vTu*9.),vec2(12.9898,78.233)))*43758.5453);if(uImm<.5&&(uJahr.y>.5?bl.g>bl.r*1.02:uJahr.x>.75&&fl>1.75-uJahr.x))discard;${A2C ? 'float al=smoothstep(.34,.34+max(fwidth(bl.a),.02),bl.a);if(al<=0.)discard;diffuseColor.a=al;' : 'if(bl.a<.42)discard;'}vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=laubjahr(bl.rgb*uTon*vColor,bl.rgb,vSo,uImm,fl)*mix(.45,1.,vAo);gSchnee=uImm>.5?1.:.55;float ra=.62,me=0.;gRaum=mix(.5,1.,vAo);gSchatten=1.;gGlanz=.03;`, IGNF + 'varying float vAo,vWeg;varying vec2 vTu;varying vec3 vSo;uniform float uImm;uniform sampler2D uBl;uniform vec3 uTon;float gSchatten;' + LAUBJAHR);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    }, 'laub' + A2C, true);
    const G = B.arten[i].teile, max = i === 4 ? 420 : i === 5 ? Math.max(260, NAHE * 1.4 | 0) : 260;
    new Schwarm('b' + i, netzAus(G.holz), holz, max, Q.baumNah + 12, { schluessel: 'holz' + i }); new Schwarm('b' + i, netzAus(G.laub), laub, max, Q.baumNah + 12, { schluessel: 'laub' + i, farben: TOENE });
  });

  // Ferne Bäume als Tafeln mit acht Ansichten
  fernU = { uFf: { value: tex(ff, true, 4) }, uFn: { value: tex(fn, false, 2) }, uBr: { value: B.arten.map(a => new THREE.Vector2(a.br, a.bh || a.br * 2)) }, uTo: { value: ARTEN.map(a => new THREE.Vector3(...BLATT.t[a])) } };
  // Kahle Krone aus der Ferne: Äste fächern sich vom Stamm nach außen auf, immer mindestens etwa einen Bildpunkt breit; was enger als zwei Bildpunkte läge, entfällt
  const GEAEST = `float geaest(vec2 p,float px,float n){float r=length(p),a=atan(p.x,p.y)+(rausch(p*5.+n)-.5)*.34+(rausch(p*17.+n)-.5)*.09,s=0.;
    for(int i=0;i<6;i++){float g=float(i),N=i==0?2.4:i==1?4.1:i==2?4.7:i==3?9.5:i==4?10.7:19.,ab=i==0?0.:i<3?.16:i<5?.3:.46,b=i==0?.0075:i<3?.0042:i<5?.0024:.0016,neig=i==1?.75:i==2?-.75:i==3?-1.3:i==4?1.3:0.;if(r/N<2.*px)continue;
      float u=(a+neig*(r-ab))*N+n*(g+1.),z=floor(u),h1=hash(vec2(z,n+g)),h2=hash(vec2(z+31.,n-g)),d=abs(fract(u)-.3-.4*h2)/N*r,an=ab+h1*.16,en=i==0?.55+.4*h2:an+.2+.32*h2;if(r<an||r>en)continue;
      float w=max(b*(1.-.75*(r-an)/(en-an)),.42*px);s=max(s,1.-smoothstep(max(0.,w-.3*px),w+.4*px,d));}return s;}`;
  const FV = 'attribute vec4 iA,iB;varying vec2 vU1,vU2;varying vec4 vF;varying vec3 vTo,vSo;uniform vec2 uBr[6];uniform vec3 uTo[6];';
  const FB = zu => `vec3 bp=iA.xyz+modelMatrix[3].xyz;vec2 r=normalize((${zu}).xz);int ar=int(iB.y);vec2 br=uBr[ar]*iA.w;vec3 transformed=iA.xyz+vec3(r.y,0.,-r.x)*position.x*br.x+vec3(0.,position.y*br.y*iB.w,0.);
    float k=(atan(r.x,r.y)-iB.x)/6.2831853*8.,k0=floor(k),lu=position.x*.5+.5;vF=vec4(k-k0,distance(cameraPosition.xz,bp.xz),iB.x,position.y);vec2 lv=vec2(lu*.984+.008,1.-(float(ar)+1.-position.y*.984-.008)/6.);vU1=vec2((mod(k0,8.)+lv.x)/8.,lv.y);vU2=vec2((mod(k0+1.,8.)+lv.x)/8.,lv.y);
    vec3 f=vec3(fract(iB.z*7.),fract(iB.z*13.),fract(iB.z*29.));vTo=uTo[ar]*mix(vec3(.82,.88,.80),vec3(1.18,1.10,.92),f.x);vSo=vec3(fract(sin(dot(floor(bp.xz*4.),vec2(12.9898,78.233)))*43758.5453),fract(sin(dot(floor(bp.xz*4.),vec2(39.346,11.135)))*24634.6345),ar==3?1.:0.);`;
  const fern = pbr({ side: THREE.DoubleSide, alphaToCoverage: A2C }, s => {
    Object.assign(s.uniforms, fernU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FV).replace('#include <begin_vertex>', FB('cameraPosition-bp'));
    einsetzen(s, `float ig=ign(gl_FragCoord.xy);if(ig<=1.-smoothstep(.84,1.,vF.y/uBaumNah))discard;bool ohneLaub=uJahr.y>.5&&vSo.z<.5;float px=fwidth(vF.w);vec2 q=(ohneLaub?.5:fract(ig*7.31+.13))<smoothstep(.25,.75,vF.x)?vU2:vU1;float lo=clamp(log2(vF.y*.012),0.,4.);vec4 bl=textureLod(uFf,q,lo);float fl=fract(sin(dot(floor(q*vec2(420.,300.)),vec2(12.9898,78.233)))*43758.5453);bool kahl=ohneLaub&&(bl.a<.45||bl.g>bl.r*1.02);if(kahl)bl.a=geaest(vec2((fract(vU1.x*8.)-.008)/.984-.5,vF.w-.12),px,vSo.x*37.+vF.z*3.)*smoothstep(.22,.5,textureLod(uFf,q,3.).a);
      ${A2C ? 'float al=smoothstep(.30,.62,bl.a*(1.+lo*.25));if(al<=.02)discard;diffuseColor.a=al;' : 'if(bl.a*(1.+lo*.25)<.45)discard;'}
      vec3 o=normalize(textureLod(uFn,q,lo).rgb*2.-1.);float c=cos(vF.z),si=sin(vF.z);vec3 nW=vec3(o.x*c+o.z*si,o.y,-o.x*si+o.z*c),em=vec3(0.),alb=kahl?vec3(.115,.095,.080)*(ohneLaub?1.:.8+.4*fl):laubjahr(bl.rgb*vTo,bl.rgb,vSo,vSo.z,fl);gSchnee=vSo.z>.5?.42:kahl?.45:0.;float ra=.75,me=0.;gRaum=mix(.45,1.,smoothstep(.1,.8,vF.w));gGlanz=.02;`, IGNF + 'varying vec2 vU1,vU2;varying vec4 vF;varying vec3 vTo,vSo;uniform sampler2D uFf,uFn;uniform float uBaumNah;' + LAUBJAHR + GEAEST);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=vec3(0.,0.,1.);vec3 nonPerturbedNormal=normal;');
  }, 'fern' + A2C, true);
  const fernTiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  fernTiefe.onBeforeCompile = s => { Object.assign(s.uniforms, U, fernU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSonne;' + FV).replace('#include <begin_vertex>', FB('uSonne')); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vU1,vU2;varying vec4 vF;varying vec3 vSo;uniform vec4 uJahr;uniform sampler2D uFf;void main() {vec4 b=texture2D(uFf,vF.x>.5?vU2:vU1);if(b.a<.45||uJahr.y>.5&&vSo.z<.5&&b.g>b.r*1.02&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>.34)discard;'); };
  const tafel = new THREE.BufferGeometry(); tafel.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); tafel.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); tafel.setIndex([0, 1, 2, 0, 2, 3]);
  Object.assign(fernU, { mat: fern, tiefe: fernTiefe, tafel });

  // Autos
  const at = tex(auto, true), am = tex(maske, false); const autoMat = pbr({}, s => {
    s.uniforms.uAt = { value: at }; s.uniforms.uAm = { value: am };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 teil,iRoll;varying vec2 vTeil,vTu;varying vec3 vO,vOn;varying float vLi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTeil=teil;vTu=uv;vO=position;vOn=normal;vLi=iRoll.y;if(teil.y>.5){float rc=cos(iRoll.x),rs=sin(iRoll.x);vTu=vec2(uv.x*rc-uv.y*rs,uv.x*rs+uv.y*rc);}'); // iRoll: Raddrehung und Licht (+4 Blinker links, +8 rechts), nur bei fahrenden Autos gesetzt
    einsetzen(s, `vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=vColor;float ra=.24,me=.25,ent=distance(cameraPosition,vWelt);gGlanz=.05;
      if(vTeil.y>.5){float r=length(vTu),a=atan(vTu.y,vTu.x);float sp=smoothstep(.55,.35,abs(fract(a/1.2566+.5)-.5)*2.*(1.+r*.3));bool fe=r<.70;alb=fe?mix(vec3(.02),vec3(.55),max(sp,smoothstep(.60,.64,r))*step(.12,r)+step(r,.12)):vec3(.018);gSchnee=0.;ra=fe?.32:.85;me=fe?.7:0.;gGlanz=.03;}
      else{vec3 n=normalize(vOn);float y=clamp(vO.y/2.05,0.,1.);vec2 q=vec2(-1.);if(abs(n.z)>.6)q=vec2((vO.x+2.6)/5.2,(1.-y)*.5);else if(n.x>.3)q=vec2((1.1-vO.z)/4.4,.5+(1.-y)*.5);else if(n.x<-.3)q=vec2(.5+(vO.z+1.1)/4.4,.5+(1.-y)*.5);
        if(q.x>=0.){vec2 u=vec2(clamp(q.x,.001,.999),1.-(vTeil.x+clamp(q.y,.001,.999))/3.);float lo=clamp(log2(ent*.22),0.,6.);vec3 c=textureLod(uAt,u,lo).rgb,m=textureLod(uAm,u,lo).rgb;alb=mix(c,vColor*c*4.4,smoothstep(.3,.7,m.r));if(m.g>.5){alb=vec3(.012,.016,.018);ra=.04;me=0.;gGlanz=.10;}else if(m.b>.5){ra=.12;me=0.;gGlanz=.08;float bl=floor(vLi*.25+.01),li=vLi-bl*4.;bool br=li>1.5;float an=br?li-2.:li;if(n.x>.3)em=vec3(1.,.93,.78)*an*mix(1.2,5.,uNacht);else if(n.x<-.3)em=vec3(1.,.03,.015)*(an*.5+(br?2.2:0.));if(bl>2.5?abs(vO.z)>.56:bl>.5&&(bl>1.5?vO.z:-vO.z)>.56){em=vec3(2.1,.55,.0);alb=vec3(.5,.16,.0);}}else if(m.r<.5){ra=.6;me=0.;}}
        alb*=mix(.55,1.,smoothstep(.15,.75,vO.y))*mix(1.,.93,fbm(vO.xz*3.+vWelt.xz));gRaum=mix(.35,1.,smoothstep(.1,.7,vO.y));}
      ra=mix(ra,ra*.6,uNass);`, 'varying vec2 vTeil,vTu;varying vec3 vO,vOn;varying float vLi;uniform sampler2D uAt,uAm;');
  }, 'auto');
  M.autos.forEach((a, i) => { new Schwarm('auto' + i, autoForm(a, 0, i), autoMat, 40, FERN ? 16 : 32, { schluessel: 'nah' + i, schatten: true, farben: LACKE }); new Schwarm('auto' + i, autoForm(a, 1, i), autoMat, 260, FERN ? 170 : 300, { schluessel: 'fern' + i, ab: FERN ? 16 : 32, schatten: true, farben: LACKE }); });
  new Schwarm('robotaxi', FORMEN.robotaxi(), dingMat, 1, 1, { schluessel: 'nah3', farben: ['#ffffff'] }); new Schwarm('robotaxi', FORMEN.robotaxiFern(), dingMat, 1, 1, { schluessel: 'fern3', farben: ['#ffffff'] }); // fahren nur im Verkehr (verkehr.js)
  // Straßenmöbel
  const w = FERN ? .55 : 1; for (const [n, max, weit] of [['laterne', 420, 380], ['kandelaber', 40, 380], ['ampel', 90, 260], ['ampelarm', 40, 260], ['halt', 40, 160], ['haus', 24, 200], ['ballen', FERN ? 110 : 240, 330], ['bank', 80, 110], ['bankplatte', 80, 110], ['korb', 60, 90], ['meg', 40, 110], ['post', 12, 120], ['zebra', 30, 130], ['taxischild', 1, 150], ['golffahne', 40, 330], ['prellbock', 40, 260], ['andreas', 16, 200], ['andreasblitz', 8, 200], ['andreaslicht', 8, 220], ['andreasblitzlicht', 8, 220], ['schranke', 8, 240], ['umlauf', 12, 140]]) new Schwarm(n, FORMEN[n](), dingMat, max, weit * w, { schatten: true });
  new Schwarm('haus', FORMEN.scheibe(), pbr({ color: '#0d1214', roughness: .04, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }, null, 'scheibe'), 24, 200 * w, { schluessel: 'scheibe', empf: false });
  if (Q.gras) grasBauen();
}

// ---------- Gras rund um den Spieler; Höhe und Bewuchs liest der Shader aus Texturen
const GF = 128, GN = 256; let grasMaske, grasHoehe, grasMitte = null;
function grasBauen() {
  const r = zufall(11), P = [], NN = [], UV = [], I = [], HB = 6;
  for (let b = 0; b < HB; b++) { const a = r() * 6.28, d = Math.sqrt(r()) * .13, x = Math.cos(a) * d, z = Math.sin(a) * d, w = r() * 6.28, br = .0065 + r() * .005, h = .55 + r() * .6, bg = .25 + r() * .5, c = Math.cos(w), s = Math.sin(w), o = P.length / 3; for (const [t, q] of [[0, -1], [0, 1], [.55, -.8], [.55, .8], [1, 0]]) { const bi = bg * t * t * .28; P.push(x + c * q * br - s * bi, t * h, z + s * q * br + c * bi); NN.push(-s * .4, 1, c * .4); UV.push(q, t); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const g = new THREE.InstancedBufferGeometry(), n = Math.round(26000 * Q.gras), iG = new Float32Array(n * 4); for (let i = 0; i < n; i++) { iG[i * 4] = r(); iG[i * 4 + 1] = r(); iG[i * 4 + 2] = r() * 6.28; iG[i * 4 + 3] = r(); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.setAttribute('iG', new THREE.InstancedBufferAttribute(iG, 4)); g.instanceCount = n;
  grasMaske = new THREE.DataTexture(new Uint8Array(GN * GN), GN, GN, THREE.RedFormat); grasMaske.minFilter = grasMaske.magFilter = THREE.LinearFilter; const gh = Math.ceil(GF / HR) + 3; grasHoehe = new THREE.DataTexture(new Float32Array(gh * gh), gh, gh, THREE.RedFormat, THREE.FloatType); grasHoehe.needsUpdate = true;
  grasU = { uGm: { value: grasMaske }, uHt: { value: grasHoehe }, uHo: { value: new THREE.Vector3(HX, HZ, HR) }, uGo: { value: new THREE.Vector2() }, uGc: { value: new THREE.Vector2() }, uGr: { value: 50 } };
  const m = pbr({ side: THREE.DoubleSide }, s => {
    Object.assign(s.uniforms, grasU);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 iG;uniform sampler2D uGm;uniform highp sampler2D uHt;uniform vec3 uHo,uRad;uniform vec2 uGo,uGc;uniform float uGr;varying vec2 vTu;varying float vHo;
      float hoch(vec2 w){vec2 q=(w-uHo.xy)/uHo.z;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float a=texelFetch(uHt,i,0).r,b=texelFetch(uHt,i+ivec2(1,0),0).r,c=texelFetch(uHt,i+ivec2(0,1),0).r,d=texelFetch(uHt,i+ivec2(1,1),0).r;return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`)
      .replace('#include <begin_vertex>', `vec2 gg=iG.xy*uGr,gw=gg+uGr*floor((uGc-gg)/uGr+.5);float dm=texture2D(uGm,(gw-uGo)/${GF}.).r,df=distance(gw,uGc)/(uGr*.5);float gh=(dm<.12||iG.w>dm*1.7+.12)?0.:mix(.05,.30,smoothstep(.45,.95,dm))*(.65+.7*fract(iG.w*17.))*(1.-smoothstep(.72,1.,df));
      float gc=cos(iG.z),gs=sin(iG.z);vec3 lp=position;float br=1.+df*2.2;lp.xz*=mix(1.,br,.5);vec3 transformed=vec3(lp.x*gc-lp.z*gs,lp.y*gh,lp.x*gs+lp.z*gc);float wi=sin(uZeit*1.7+gw.x*.35+gw.y*.22)+.4*sin(uZeit*4.1+gw.x*1.3);transformed.xz+=vec2(.8,.6)*wi*.16*gh*lp.y*lp.y;
      vec2 dr=gw+transformed.xz-uRad.xz;float dl=length(dr);transformed.xz+=dr/max(dl,.01)*smoothstep(.45,.0,dl)*.2*lp.y;transformed.y*=mix(.35,1.,smoothstep(.1,.45,dl));transformed*=step(.001,gh);transformed+=vec3(gw.x,hoch(gw),gw.y);vTu=vec2(uv.x,uv.y);vHo=gh;`);
    einsetzen(s, `vec3 N=vec3(0.,1.,0.),nW=normalize(mix(vec3(0.,1.,0.),vWN,.45)),em=vec3(0.);float r2=fbm(vWelt.xz*.045),r3=rausch(vWelt.xz*.35);vec3 alb=vec3(.078,.115,.026)*mix(vec3(.74,.66,.80),vec3(1.22,.92,1.05),r2)*mix(.86,1.12,r3)*mix(.55,1.55,vTu.y);float ra=.6,me=0.;alb*=mix(vec3(1.),vec3(1.10,.88,.80),uJahr.y)*mix(vec3(1.),vec3(.92,1.12,.80),uJahr.z*.8);gSchnee=0.;gRaum=mix(.6,1.,vTu.y);gGlanz=.02;gF90=.1;`, 'varying vec2 vTu;varying float vHo;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=vec3(0.,0.,1.);vec3 nonPerturbedNormal=normal;');
  }, 'gras', true);
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; szene.add(M); vorrat.gras = { m: M };
}
function grasNachfuehren(x, z) {
  if (!grasU) return; const f = 9; grasU.uGc.value.set(x + Math.sin(R0.kurs) * f, z - Math.cos(R0.kurs) * f);
  if (grasMitte && Math.hypot(grasMitte[0] - x, grasMitte[1] - z) < 14 && grasMitte[2] === kachelStand) return; grasMitte = [x, z, kachelStand]; const s = GF / GN, x0 = Math.floor((x - GF / 2) / s) * s, z0 = Math.floor((z - GF / 2) / s) * s, d = grasMaske.image.data; d.fill(0); grasU.uGo.value.set(x0, z0);
  for (const T of kacheln.values()) { if (!T.wuchs) continue; const X = T.kx * K, Z2 = T.kz * K, i0 = Math.max(0, Math.ceil((X - x0) / s)), i1 = Math.min(GN, Math.ceil((X + K - x0) / s)), j0 = Math.max(0, Math.ceil((Z2 - z0) / s)), j1 = Math.min(GN, Math.ceil((Z2 + K - z0) / s)), W = T.wuchs, n = T.wuchsN, q = n / (K + 80); for (let j = j0; j < j1; j++) { const r = ((z0 + (j + .5) * s - Z2 + 40) * q | 0) * n; for (let i = i0; i < i1; i++) d[j * GN + i] = W[r + ((x0 + (i + .5) * s - X + 40) * q | 0)]; } }
  grasMaske.needsUpdate = true;
  const h = grasHoehe.image, u = Math.min(HN - h.width, Math.max(0, Math.floor((x0 - HX) / HR) - 1)), v = Math.min(HM - h.height, Math.max(0, Math.floor((z0 - HZ) / HR) - 1)); // Ausschnitt des Geländes unter dem Gras
  for (let j = 0; j < h.height; j++) for (let i = 0; i < h.width; i++) h.data[j * h.width + i] = HD[(v + j) * HN + u + i] * HS; grasHoehe.needsUpdate = true; grasU.uHo.value.set(HX + u * HR, HZ + v * HR, HR);
}

// ---------- Vorräte nachfüllen und die nächsten Laternen leuchten lassen
/** In dichtem Wald rückt der Wechsel vom Modell zur Tafel näher heran, damit nicht zu viele Modelle zu zeichnen sind. */
const NAHE = Math.round((Q.baumNah + 12) ** 1.7 / 4);
function waldDichte(x, z, sprung) {
  const w = Q.baumNah + 12, ringe = new Uint16Array(w + 1 >> 1); let n = 0, i = 0;
  for (const T of kacheln.values()) if (T.dinge && T.gruppe.parent && abstand(T, x, z) < w) for (const a of [0, 1, 2, 3, 5]) { const L = T.dinge['b' + a]; if (L) for (let i = 0; i < L.length; i += 8) { const d = (L[i] - x) ** 2 + (L[i + 2] - z) ** 2; if (d < w * w) ringe[Math.sqrt(d) / 2 | 0]++; } }
  while (i < ringe.length && n + ringe[i] <= NAHE) n += ringe[i++]; const u = U.uBaumNah, ziel = Math.min(Q.baumNah, Math.max(16, i * 2 - 12));
  u.value = Math.max(u.value - 2.5, Math.min(u.value + 2.5, ziel)); n = 0; for (let k = 0; k < (u.value + 12) / 2 && k < ringe.length; k++) n += ringe[k]; if (sprung || n > NAHE * 1.3) u.value = ziel; // sonst gleitend, damit der Übergang nicht springt
  for (let a = 0; a < 6; a++) vorrat['holz' + a].weite = vorrat['laub' + a].weite = u.value + 12;
}
const R0 = { kurs: 0 }; let vorOrt = null, kachelStand = 0; const lampenNah = [];
function umgebungFuellen(x, z, kurs) {
  R0.kurs = kurs; grasNachfuehren(x, z); Felder.nachfuehren(x, z, kurs); if (vorOrt && Math.hypot(vorOrt[0] - x, vorOrt[1] - z) < 5 && vorOrt[2] === kachelStand) return; waldDichte(x, z, !vorOrt || Math.hypot(vorOrt[0] - x, vorOrt[1] - z) > 40); vorOrt = [x, z, kachelStand];
  const ax = Math.round(x / 200) * 200, az = Math.round(z / 200) * 200; for (const k in vorrat) vorrat[k].fuellen && vorrat[k].fuellen(x, z, ax, az);
  lampenNah.length = 0; for (const T of kacheln.values()) { const L = T.dinge && T.dinge.laterne; if (L && T.gruppe.parent && abstand(T, x, z) < 90) for (let i = 0; i < L.length; i += 8) { const d = Math.hypot(L[i] - x, L[i + 2] - z); if (d < 90) lampenNah.push([L[i] + Math.cos(L[i + 3]) * 1.08, L[i + 1] + 5.85, L[i + 2] - Math.sin(L[i + 3]) * 1.08]); } const D = T.dinge && T.dinge.kandelaber; if (D && T.gruppe.parent && abstand(T, x, z) < 90) for (let i = 0; i < D.length; i += 8) if (Math.hypot(D[i] - x, D[i + 2] - z) < 90) lampenNah.push([D[i], D[i + 1] + 5.9 * D[i + 4], D[i + 2]]); }
}
function lampenSetzen(x, z) {
  if (!U.uNacht.value) return; for (const l of lampenNah) l[3] = Math.hypot(l[0] - x, l[2] - z); lampenNah.sort((a, b) => a[3] - b[3]); const grenze = lampenNah[LAMPEN] ? lampenNah[LAMPEN][3] : 85;
  U.uLampen.value.forEach((v, i) => { const l = lampenNah[i]; l ? v.set(l[0], l[1], l[2], 46 * Math.min(1, Math.max(0, (grenze - l[3]) / 8 + .02))) : v.set(0, 0, 0, 0); });
}
/** Tafelnetz für die fernen Bäume einer Kachel; L: x, y, z, Größe, Drehung, Art, Zufall, Höhenfaktor */
function fernBaeume(L, cx, cz, gr) {
  if (!L.length) return; const n = L.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); let u = 1e9, o = -1e9;
  L.forEach((b, i) => { A.set([b[0] - cx, b[1], b[2] - cz, b[3]], i * 4); B.set([b[4], b[5], b[6], b[7]], i * 4); u = Math.min(u, b[1]); o = Math.max(o, b[1] + 26); });
  const g = new THREE.InstancedBufferGeometry(); g.index = fernU.tafel.index; for (const k of ['position', 'normal']) g.setAttribute(k, fernU.tafel.attributes[k]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (u + o) / 2, 0), 372 + (o - u) / 2);
  const m = new THREE.Mesh(g, fernU.mat); m.position.set(cx, 0, cz); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = fernU.tiefe; gr.add(m);
}
