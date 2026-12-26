'use strict';
// Die Stadt: Gelände, Straßen und Häuser, kachelweise aus daten/ gebaut.
const K = 500; let SICHT = Q.sicht;
const [AUTOBAHN, HAUPT, WOHN, ZUFAHRT, FUSS, PFAD, TREPPE, RADWEG, FUSSZONE, BAHN, TRAM] = Array(11).keys();
const [F_WOHN, F_ACKER, F_GRAS, F_WALD, F_GEWERBE, F_GARTEN, F_SPORT, F_PFLASTER, F_SAND, F_WASSER, F_BUSCH, F_PARKPLATZ] = Array(12).keys();
const FLAECHE = ['#d9dccb', '#dcd3a8', '#bcd49a', '#94b67c', '#d0cdc4', '#c3d6a6', '#aed08f', '#d8d3c8', '#e2d7b2', '#7db3d8', '#a9c48e', '#c9c9c9'];

// ---------- Höhen
let HX, HZ, HR, HN, HM, HS, HD; // Ecke, Rasterweite, Anzahl, Höhenstufe in m, Werte
/** Zeile 0 beschreibt das Raster; danach je Zeile ein Text, ein Zeichen je Punkt: Abweichung von links + oben - links oben (siehe 2_kacheln.py). */
function hoehenSetzen(z) {
  [HX, HZ, HR, HN, HM, HS] = z[0]; HD = new Uint16Array(HN * HM); const zahl = c => c - (c > 92 ? 36 : 35);
  for (let j = 0, o = 0; j < HM; j++) {
    const s = z[j + 1]; let links = j ? HD[o - HN] : 0, schraeg = links;
    for (let i = 0, k = 0; i < HN; i++, o++) {
      const c = s.charCodeAt(k++), oben = j ? HD[o - HN] : 0; let r;
      if (c === 33) { r = (zahl(s.charCodeAt(k)) * 91 + zahl(s.charCodeAt(k + 1))) * 91 + zahl(s.charCodeAt(k + 2)) - 376000; k += 3; } else r = zahl(c) - 45;
      links = HD[o] = r + (j ? i ? links + oben - schraeg : oben : i ? links : 0); schraeg = oben;
    }
  }
}
function H(x, z) {
  let u = (x - HX) / HR, v = (z - HZ) / HR;
  const i = Math.min(Math.max(u | 0, 0), HN - 2), j = Math.min(Math.max(v | 0, 0), HM - 2); u -= i; v -= j;
  const o = j * HN + i, a = HD[o], b = HD[o + 1], c = HD[o + HN], d = HD[o + HN + 1];
  return HS * (u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));
}

// ---------- Netz-Sammler: art = (Ebene, Typ, Zusatz, Zusatz), wand = (Länge, Höhe, Stockhöhe, Zufall), quer = (x, z, Rinne)
class Netz {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.a = []; this.w = []; this.q = []; this.i = []; this.art = [0, 0, 0, 0]; this.wand = [0, 0, 0, 0]; this.quer = [1, 0, 0]; }
  ecke(x, y, z, nx, ny, nz, f, u = x, v = -z) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(f.r, f.g, f.b); this.u.push(u, v); this.a.push(...this.art); this.w.push(...this.wand); this.q.push(...this.quer); return this.p.length / 3 - 1; }
  /** Vieleck mit Hinweis, wohin die Außenseite zeigt; ohne uv in Metern entlang der Fläche */
  platte(P, hin, f, uv) {
    const a = P[0], b = P[1], c = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const um = nx * hin[0] + ny * hin[1] + nz * hin[2] < 0; if (um) { nx = -nx; ny = -ny; nz = -nz; }
    let T = [1, 0, 0], B = [0, 0, -1]; if (Math.abs(ny) < .998) { const h = Math.hypot(nz, nx); T = [nz / h, 0, -nx / h]; B = [ny * T[2], nz * T[0] - nx * T[2], -ny * T[0]]; }
    const k = P.map((q, i) => this.ecke(q[0], q[1], q[2], nx, ny, nz, f, uv ? uv[i][0] : q[0] * T[0] + q[2] * T[2], uv ? uv[i][1] : q[0] * B[0] + q[1] * B[1] + q[2] * B[2]));
    for (let i = 2; i < k.length; i++) um ? this.i.push(k[0], k[i], k[i - 1]) : this.i.push(k[0], k[i - 1], k[i]);
  }
  mesh(mat, weg) {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    F('position', this.p, 3); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, v => Math.round(v * 127)), 3, true)); F('farbe', this.c, 3); F('uvm', this.u, 2); F('art', this.a, 4); weg ? F('quer', this.q, 3) : F('wand', this.w, 4);
    g.setIndex(this.i); return new THREE.Mesh(g, mat);
  }
}
const farbe = s => new THREE.Color(s), hell = (s, k) => farbe(s).multiplyScalar(k), WEISS = farbe('#fff');
const STAHL = farbe('#59646a'), ROT = new THREE.Color(1.28, .74, .66);

/** Punktzug (x,z,h?) auf Schrittweite verdichten und mit Querrichtung versehen. */
function zug(pts, hs, schritt = 6, enden) {
  const q = [], n0 = pts.length - 1, nah = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3;
  if (n0 > 1) { const da = [0]; for (let i = 1; i < n0; i++) if (!nah(pts[i], pts[da[da.length - 1]]) && !nah(pts[i], pts[n0])) da.push(i); da.push(n0); if (da.length <= n0) { pts = da.map(i => pts[i]); hs = hs && da.map(i => hs[i]); } } // Reststücke an Kachelgrenzen
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < .02) continue;
    const n = Math.max(1, Math.ceil(l / schritt));
    for (let s = q.length ? 1 : 0; s <= n; s++) { const f = s / n; q.push({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, h: hs ? hs[i] + (hs[i + 1] - hs[i]) * f : null }); }
  }
  let w = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[Math.max(0, i - 1)], b = q[i], c = q[Math.min(q.length - 1, i + 1)];
    let x1 = b.x - a.x, z1 = b.z - a.z, x2 = c.x - b.x, z2 = c.z - b.z; const l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2); w += l1; b.s = w;
    if (l1) { x1 /= l1; z1 /= l1; } if (l2) { x2 /= l2; z2 /= l2; } if (!l1) { x1 = x2; z1 = z2; } if (!l2) { x2 = x1; z2 = z1; }
    let tx = x1 + x2, tz = z1 + z2; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const m = 1 / Math.max(.6, tx * x1 + tz * z1); b.qx = -tz * m; b.qz = tx * m; b.tx = tx; b.tz = tz;
  }
  if (enden) for (const [i, w] of [[0, enden[0]], [q.length - 1, enden[1]]]) if (w && q[i]) { const b = q[i]; b.tx = b.qz = Math.cos(w / 1000); b.tz = Math.sin(w / 1000); b.qx = -b.tz; } // an der Kachelgrenze schließen beide Seiten gleich ab
  return q;
}
/** Zug auf dem Boden: Wo das Gelände darunter gekrümmt ist, liegen die Punkte dichter, sonst stäche es durch die Fahrbahn. */
function bodenzug(w, h, enden) {
  const grob = zug(w.p, null, 6, enden), Y = (p, o) => H(p.x + p.qx * o, p.z + p.qz * o); let q = grob;
  const krumm = grob.map((c, i) => { if (!i) return 0; const a = grob[i - 1]; let m = 0; for (const o of [-h, -h / 2, 0, h / 2, h]) for (const f of [.25, .5, .75]) { const x = (a.x + a.qx * o) * (1 - f) + (c.x + c.qx * o) * f, z = (a.z + a.qz * o) * (1 - f) + (c.z + c.qz * o) * f; m = Math.max(m, Math.abs(H(x, z) - Y(a, o) * (1 - f) - Y(c, o) * f)); } return m; });
  if (krumm.some(m => m > .05)) { const p = [[grob[0].x, grob[0].z]]; for (let i = 1; i < grob.length; i++) { const a = grob[i - 1], c = grob[i], n = krumm[i] > .05 ? Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / (krumm[i] > .2 ? .8 : 1.5)) : 1; for (let k = 1; k <= n; k++) p.push([a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n]); } q = zug(p, null, 6.1, enden); }
  let quer = 0; if (h > .8) for (const p of q) for (const s of [-1, 1]) quer = Math.max(quer, Math.abs(Y(p, h / 2 * s) - (Y(p, 0) + Y(p, h * s)) / 2)); q.quer = quer > .05 ? Math.max(4, Math.ceil(h * 2 / (quer > .15 ? .8 : 2.5))) : 2; return q;
}
/** Band entlang des Zugs; l und r sind die Abstände der Ränder von der Mitte. */
function band(N, idx, q, l, r, dy, f, art) {
  let vor = null; const nq = r - l > 2 ? q.quer || 2 : r - l > 1.2 && q.quer > 2 ? 2 : 1, teile = Array.from({ length: nq + 1 }, (_, i) => l + (r - l) * i / nq); N.art = art;
  for (const p of q) {
    N.quer = [p.qx, p.qz, p.frei ?? 1];
    const R = teile.map(d => { const x = p.x + p.qx * d, z = p.z + p.qz * d; return p.h == null ? bodenEcke(N, x, z, dy, f, d, p.s) : N.ecke(x, p.h + dy, z, 0, 1, 0, f, d, p.s); });
    if (vor) for (let i = 1; i < R.length; i++) idx.push(vor[i - 1], vor[i], R[i - 1], vor[i], R[i], R[i - 1]);
    vor = R;
  }
}
function bodenEcke(N, x, z, dy, f, u, v) { const a = H(x - 6, z) - H(x + 6, z), b = H(x, z - 6) - H(x, z + 6), l = Math.hypot(a, 12, b); return N.ecke(x, H(x, z) + dy, z, a / l, 12 / l, b / l, f, u, v); }
function kappe(N, idx, p, r, dy, f, art) {
  N.art = art; N.quer = [p.qx, p.qz, 0]; const e = (x, z) => bodenEcke(N, x, z, dy, f, (x - p.x) * p.qx + (z - p.z) * p.qz, p.s + (x - p.x) * p.tx + (z - p.z) * p.tz), m = e(p.x, p.z), k = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; k.push(e(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)); }
  for (let i = 0; i < 12; i++) idx.push(m, k[(i + 1) % 12], k[i]);
}
/** Oberfläche eines Weges: [Ebene, Typ, halbe Breite, Zufall], Farbton */
function belag(k, h, z) {
  if (k <= WOHN) return [[z < .82 || k < WOHN ? E.asphalt : E.asphalt_alt, 1, h, z], WEISS];
  if (k === ZUFAHRT) return z < .5 ? [[E.asphalt_alt, 1, h, .9], WEISS] : [[E.verbund, 5, h, z], WEISS];
  if (k === FUSS) return z < .35 ? [[E.asphalt_alt, 5, h, z], WEISS] : z < .7 ? [[E.verbund, 5, h, z], WEISS] : [[E.gehweg, 5, h, z], WEISS];
  if (k === PFAD) return [[z < .6 ? E.pfad : E.schotter, 0, h, z], WEISS]; if (k === TREPPE) return [[E.beton, 5, h, z], WEISS]; if (k === RADWEG) return [[E.verbund, 5, h, z], ROT];
  if (k === FUSSZONE) return [[z < .5 ? E.kopfstein : E.verbund, 5, h, z], WEISS]; return [[E.schotter, 6, h, z], WEISS];
}
const istStrasse = k => k <= WOHN;

const kacheln = new Map(), dateien = new Map();
let stadtDateien = null;
const kachelBei = (x, z) => kacheln.get(Math.floor(x / K) + ',' + Math.floor(z / K));
function datei(a, b) {
  const s = a + '_' + b;
  if (!dateien.has(s)) dateien.set(s, stadtDateien.has(s) ? holen('k_' + s + '.json').then(l => typeof l[0].g === 'number' ? holen('b_' + s + '.json').then(b => baeumeTeilen(l, b)) : l).catch(e => { dateien.delete(s); throw e; }) : Promise.resolve([]));
  return dateien.get(s);
}

// Vermessene Bäume: vier Texte je Datei (siehe werkzeuge/baeume_setzen.py), Vorschub in x, z im Streifen, Höhe, Art und Krone; in der Kachel steht nur die Anzahl
const KRONE = [8.6, 10.2, 7.3, 8.2, 3.3, 8.8], KRONEN = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 12, 13.5, 15.5, 18, 21]; // Kronendurchmesser der Modelle und der Klassen in m
function baeumeTeilen(l, [U, ...R]) {
  let a = 0, i = 0; for (const d of l) { const n = d.g, a0 = a; for (let k = 0; k < n; a++) if (U.charCodeAt(a) !== 126) k++; d.g = [U.slice(a0, a), ...R.map(s => s.slice(i, i + n))]; i += n; } return l;
}
/** Liefert [x, z, Art, Größe, Streckung] */
function baeumeLesen([U, V, W, A], X, Z, r) {
  const l = [], zahl = (s, i) => { const c = s.charCodeAt(i); return c - (c > 92 ? 36 : 35); }; let u = 0;
  for (let i = 0, a = 0; i < V.length; i++) {
    let c = zahl(U, a++); while (c === 90) { u += 90; c = zahl(U, a++); } u += c;
    const v = zahl(V, i), h = zahl(W, i) + r(), q = zahl(A, i), art = q / 15 | 0, g = KRONEN[q % 15] / KRONE[art];
    l.push([X + u % (K * 2) / 2, Z + ((u / (K * 2) | 0) * 45 + v) / 2, art, g, h / g / BAUM.arten[art].h]);
  }
  return l;
}

/** Baut eine Kachel in kleinen Schritten, damit das Bild nicht ruckelt. */
function* bauen(T, d) {
  const [kx, kz] = [T.kx, T.kz], X = kx * K, Z = kz * K, r = zufall(kx * 7919 + kz * 104729), gr = T.gruppe, cx = X + K / 2, cz = Z + K / 2;
  const welt = fl => { const p = []; for (let i = 0; i < fl.length; i += 2) p.push([X + fl[i] / 10, Z + fl[i + 1] / 10]); return p; };
  T.wege = d.w.map(([k, b, n, f, fl, hs, e0, e1]) => ({ enden: e0 || e1 ? [e0, e1] : null, k, b: b / 10, n: d.n[n] || '', bruecke: f & 1, einbahn: f & 2, p: welt(fl), h: hs ? hs.map(v => v / 10) : null, z: (r() * 64 | 0) / 64 }));
  T.nummern = d.h.map(([x, z, s]) => [X + x / 10, Z + z / 10, s]);
  T.schilder = d.s.map(([x, z, a, wa, b, wb]) => ({ x: X + x / 10, z: Z + z / 10, a: d.n[a], wa: wa / 100, b: d.n[b], wb: wb / 100 }));
  T.laeden = d.l.map(([x, z, w, b, n, art]) => ({ x: X + x / 10, z: Z + z / 10, w: w / 100, b: b / 10, n, art }));
  const D = T.dinge = {}, ding = (n, x, y, z, w, g = 1, h = 1, neig = 0, f = 0) => (D[n] = D[n] || []).push(x, y, z, w, g, h, neig, f);
  T.decks = []; T.daemme = [];
  const pfad = (g, ringe, s, o = 0) => { g.beginPath(); for (const R of ringe) { for (let i = 0; i < R.length; i += 2) g[i ? 'lineTo' : 'moveTo']((R[i] / 10 + o) * s, (R[i + 1] / 10 + o) * s); g.closePath(); } };
  const linie = (g, w, s, o = 0) => { g.beginPath(); w.p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - X + o) * s, (z - Z + o) * s)); };
  const eckig = ([x, z, hl, hq, a]) => { const c = Math.cos(a / 1000), s = Math.sin(a / 1000); return [[-hl, -hq], [hl, -hq], [hl, hq], [-hl, hq]].flatMap(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
  const umriss = b => b[3] === 1 || b[3] === 2 ? [eckig(b[8])] : b.slice(8);
  const flaechenMalen = (g, toene, s, o) => { for (const [a, ...R] of d.f) { const f = toene[a]; if (f) { g.fillStyle = f; pfad(g, R, s, o); g.fill('evenodd'); } } };

  // Boden: zwei Mischkarten. Rest ist Rasen.
  const px = Q.boden, s1 = px / K, s2 = 512 / K, rund = g => { g.lineCap = g.lineJoin = 'round'; }, L = '#000';
  const haeuserPflastern = (g, s) => { for (const b of d.b) { pfad(g, umriss(b), s); g.lineWidth = (b[6] & 1 ? 9 : b[0] === 1 ? 2 : 2.6) * s; g.stroke(); if (b[0] === 0 && b[6] & 2) { const R = umriss(b)[0]; let x = 0, z = 0; for (let i = 0; i < R.length; i += 2) { x += R[i]; z += R[i + 1]; } x *= .2 / R.length; z *= .2 / R.length; g.beginPath(); g.moveTo(x * s, z * s); g.lineTo((x + Math.cos(b[5] / 100) * 13) * s, (z + Math.sin(b[5] / 100) * 13) * s); g.lineWidth = 1.5 * s; g.stroke(); } } };
  const k1 = leinwand(px, px, g => { rund(g); g.fillStyle = L; g.fillRect(0, 0, px, px); flaechenMalen(g, [L, L, L, '#f00', L, L, L, '#0f0', L, '#00f', '#c00', L], s1, 0); g.strokeStyle = '#0f0'; haeuserPflastern(g, s1); });
  const k2 = leinwand(512, 512, g => { rund(g); g.fillStyle = L; g.fillRect(0, 0, 512, 512); flaechenMalen(g, [L, '#f00', L, L, '#00c', L, L, L, '#0f0', L, L, '#00f'], s2, 0); g.strokeStyle = L; haeuserPflastern(g, s2); });
  yield;
  {
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }, n = K / HR + 1, p = [], no = [], u = [], ix = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = X + i * HR, z = Z + j * HR, v = new THREE.Vector3(H(x - 7.5, z) - H(x + 7.5, z), 15, H(x, z - 7.5) - H(x, z + 7.5)).normalize();
      p.push(x, H(x, z), z); no.push(v.x, v.y, v.z); u.push(i / (n - 1), 1 - j / (n - 1));
      if (i && j) { const D = j * n + i, C = D - 1, B = D - n, A = B - 1; ix.push(A, C, B, B, C, D); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, T.bodenMat = bodenMaterial(tex(k1), tex(k2))); m.receiveShadow = true; gr.add(m);
  }
  yield;

  // Bewuchs: Rot = Waldbäume, Grün = Gartenbäume, Blau = Gebüsch; danach Gras (Höhe als Helligkeit)
  const WN = 512, ws = WN / (K + 80), wc = leinwand(WN, WN), wg = wc.getContext('2d', { willReadFrequently: true });
  const frei = (stein, haus) => { wg.strokeStyle = wg.fillStyle = L; for (const w of T.wege) { linie(wg, w, ws, 40); wg.lineWidth = (w.b + (istStrasse(w.k) && w.n ? 3.8 : .2) + stein) * ws; wg.stroke(); if (haus > 4 && w.h && w.k !== AUTOBAHN && w.k < BAHN) { wg.lineWidth = (w.b + 10) * ws; for (let i = 1; i < w.p.length; i++) if (Math.max(w.h[i - 1] - H(...w.p[i - 1]), w.h[i] - H(...w.p[i])) > .6) { linie(wg, { p: [w.p[i - 1], w.p[i]] }, ws, 40); wg.stroke(); } } /* keine Kronen im Deck */ } for (const b of d.b) { pfad(wg, umriss(b), ws, 40); wg.fill(); wg.lineWidth = haus * ws; wg.stroke(); } };
  rund(wg); wg.fillStyle = L; wg.fillRect(0, 0, WN, WN); flaechenMalen(wg, ['#0f0', L, L, '#f00', L, '#0f0', L, L, L, L, '#0ff', L], ws, 40); frei(3, 5); const gruen = wg.getImageData(0, 0, WN, WN).data; yield;
  wg.fillStyle = '#707070'; wg.fillRect(0, 0, WN, WN); flaechenMalen(wg, ['#6a6a6a', '#1c1c1c', '#c0c0c0', '#2c2c2c', '#242424', '#707070', '#484848', L, L, L, '#a0a0a0', L], ws, 40); frei(.4, 3.4);
  { const q = wg.getImageData(0, 0, WN, WN).data, W = T.wuchs = new Uint8Array(WN * WN); T.wuchsN = WN; for (let i = 0; i < W.length; i++) W[i] = q[i * 4]; }
  yield;

  // Karte für Zusammenstöße: Rot = Hindernis, Grün = Wasser, Blau = befestigt (halb) oder Weg (voll), mit 40 m Rand
  const MP = 1024, ms = MP / (K + 80), mc = leinwand(MP, MP), mg = mc.getContext('2d', { willReadFrequently: true }); rund(mg);
  mg.fillStyle = L; mg.fillRect(0, 0, MP, MP); flaechenMalen(mg, [, , , , , , , '#000080', , '#0f0', , '#000080'], ms, 40);
  const zaeune = d.z.map(([a, h, x1, z1, x2, z2]) => [a, h / 10, X + x1 / 10, Z + z1 / 10, X + x2 / 10, Z + z2 / 10]);
  mg.strokeStyle = '#f00'; mg.lineCap = 'butt'; for (const [a, , x1, z1, x2, z2] of zaeune) { mg.beginPath(); mg.moveTo((x1 - X + 40) * ms, (z1 - Z + 40) * ms); mg.lineTo((x2 - X + 40) * ms, (z2 - Z + 40) * ms); mg.lineWidth = (a ? .55 : .9) * ms; mg.stroke(); } mg.lineCap = 'round';
  mg.fillStyle = '#f00'; mg.lineWidth = 1.2 * ms; for (const b of d.b) if (b[3] < 3) { pfad(mg, umriss(b), ms, 40); mg.fill('evenodd'); mg.stroke(); } // mit Rand, damit niemand in schmalen Spalten zwischen Häusern steckt
  const tief = [], hochoben = []; for (const w of T.wege) if (w.h) for (let i = 1; i < w.p.length; i++) (Math.min(w.h[i - 1] - H(...w.p[i - 1]), w.h[i] - H(...w.p[i])) < 2.6 ? tief : hochoben).push([w, w.p[i - 1], w.p[i]]);
  const rand9 = d.r.map(([b, h, ...p]) => ({ b: b / 10, h, p: welt(p) }));
  mg.strokeStyle = '#0000e0'; for (const [w, a, b] of tief) if (w.k < BAHN) { linie(mg, { p: [a, b] }, ms, 40); mg.lineWidth = Math.max(1.8, w.b) * ms; mg.stroke(); }
  mg.strokeStyle = '#00f'; for (const w of [...T.wege, ...rand9]) if (!w.h && !(w.k >= BAHN)) { linie(mg, w, ms, 40); mg.lineWidth = Math.max(1.8, w.b) * ms; mg.stroke(); }
  const M = T.maske = new Uint8Array(MP * MP); T.ms = ms; T.MP = MP; { const q = mg.getImageData(0, 0, MP, MP).data; for (let i = 0; i < M.length; i++) { const b = q[i * 4 + 2]; M[i] = b > 200 ? (b > 240 ? 44 : 12) : /* 8: Weg, 32: ebenerdiger Weg */ (q[i * 4] > 127 ? 1 : 0) | (q[i * 4 + 1] > 127 ? 2 : 0) | (b > 90 ? 4 : 0); } }
  const stelle = (x, z) => ((z - Z + 40) * ms | 0) * MP + ((x - X + 40) * ms | 0), sperren = (x, z, r2 = .3) => { for (let a = -r2; a <= r2 + .01; a += .5) for (let b = -r2; b <= r2 + .01; b += .5) { const i = stelle(x + a, z + b); if (!(M[i] & 8)) M[i] = 1; } };
  for (const p of Radnetz.inKachel(kx, kz)) sperren(p.x, p.z, .05);
  yield;

  for (const [w, [ax, az], [bx, bz]] of [...hochoben, ...tief]) { // 16: hier liegt eine Rampe oder Brücke darüber
    const l = Math.hypot(bx - ax, bz - az), qx = -(bz - az) / (l || 1), qz = (bx - ax) / (l || 1), h = w.b / 2 + (w.n ? 1.7 : .35) + .4; for (let s = 0; s <= l; s += .5) for (let q = -h; q <= h; q += .5) { const x = ax + (bx - ax) * s / (l || 1) + qx * q, z = az + (bz - az) * s / (l || 1) + qz * q; if (x > X - 39 && x < X + K + 39 && z > Z - 39 && z < Z + K + 39) M[stelle(x, z)] |= 16; }
  }

  // Stämme gehen vor: geparkte Autos und erdachte Laternen weichen ihnen aus (64: Stamm)
  const vermessen = typeof d.g[0] === 'string', baeume = vermessen ? baeumeLesen(d.g, X, Z, zufall(kx * 31 + kz * 977)).filter(([x, z]) => !(M[stelle(x, z)] & 26)) : [];
  for (const [x, z, art] of baeume) if (art !== 4) { sperren(x, z, .05); M[stelle(x, z)] |= 64; }
  const stammDort = (x, z, c, t) => { for (let u = -2.4; u <= 2.41; u += .48) for (let k = -1; k <= 1.01; k += .5) if (M[stelle(x + c * u + t * k, z - t * u + c * k)] & 64) return true; return false; };
  yield;

  // Kreuzungen und Querungen suchen, dann Autos, Laternen, Ampeln und Bänke aufstellen
  const knoten = new Map(), kreuz = []; for (const w of T.wege) if (w.k < BAHN && !w.h) w.p.forEach(([x, z], i) => { const s = Math.round(x * 2) + ',' + Math.round(z * 2), e = knoten.get(s) || [x, z, 0, 0]; e[2] += i && i < w.p.length - 1 ? 2 : 1; if (w.k <= ZUFAHRT) e[3] = Math.max(e[3], w.b); knoten.set(s, e); });
  for (const e of knoten.values()) if (e[2] > 2) kreuz.push(e); const nahKreuz = (x, z, a) => { for (const e of kreuz) if ((e[0] - x) ** 2 + (e[1] - z) ** 2 < a * a) return true; return false; };
  const strecken = []; [...T.wege, ...rand9].forEach((w, n) => { for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], ux = w.p[i][0] - ax, uz = w.p[i][1] - az; strecken.push([ax, az, ux, uz, ux * ux + uz * uz || 1, Math.max(1.8, w.b) / 2 + 1.05, n]); } });
  const aufWeg = (x, z, c, s, eigen) => strecken.some(([ax, az, ux, uz, l2, b, n]) => { if (n === eigen || Math.abs(x - ax) > Math.abs(ux) + b + 3 || Math.abs(z - az) > Math.abs(uz) + b + 3) return false; for (const t of [-1.9, -.9, 0, .9, 1.9]) { const px = x + c * t - ax, pz = z + s * t - az, f = Math.min(1, Math.max(0, (px * ux + pz * uz) / l2)); if ((px - ux * f) ** 2 + (pz - uz * f) ** 2 < b * b) return true; } return false; });
  const quer = [], osmL = [], haltL = []; for (const [a, x0, z0, w0, e, ...nr] of d.o) {
    const x = X + x0 / 10, z = Z + z0 / 10, w = w0 / 100, y = H(x, z); if (a === 'z' || a === 'f') { quer.push([a, x, z, w, e / 10]); continue; }
    if (a === 'l') { osmL.push([x, z]); ding('laterne', x, y, z, -w); sperren(x, z, .05); } else if (a === 'a') { ding('ampel', x, y, z, -w); sperren(x, z, .05); }
    else if (a === 'h') { ding('halt', x, y, z, -w); sperren(x, z, .05); haltL.push([x, z]); if (nr.length) (T.halte ||= []).push([nr, x, y, z, w]); if (e) { const v = e === 2 ? -3.2 : 3.2, hx = x - Math.cos(w) * 1.6 - Math.sin(w) * v, hz = z - Math.sin(w) * 1.6 + Math.cos(w) * v; // e: 1 Unterstand vor, 2 hinter dem Mast
      if (![-1.8, 0, 1.8].some(i => M[stelle(hx - Math.sin(w) * i, hz + Math.cos(w) * i)] & 25)) { ding('haus', hx, H(hx, hz), hz, -w + Math.PI / 2); for (let i = -1.8; i <= 1.8; i += .6) sperren(hx - Math.sin(w) * i - Math.cos(w) * .5, hz + Math.cos(w) * i - Math.sin(w) * .5, .05); } } }
    else if (a === 'b') { const c = Math.cos(w), s = Math.sin(w); ding(e === 1 ? 'bankplatte' : 'bank', x, e ? Math.min(y, H(x + c * .6, z + s * .6)) + .1 : y, z, -w); for (const u of [-.6, 0, .6]) sperren(x - s * u, z + c * u, .05); } // e: 1 im Grünen auf einer Platte, 2 auf dem Gehsteig
    else { ding({ p: 'korb', d: 'post' }[a], x, y, z, -w); sperren(x, z, .05); }
  }
  for (const [nr, w] of T.wege.entries()) {
    if (w.h || w.k !== FUSSZONE && (!w.n || w.k !== HAUPT && w.k !== WOHN)) continue;
    const q = zug(w.p, null, 6.2), lang = q.length ? q[q.length - 1].s : 0; let seite = r() < .5 ? 1 : -1, lam = 12;
    for (const p of q) {
      if (p.s > lam) { const o = -seite * (w.b / 2 + 1.55), x = p.x + p.qx * o, z = p.z + p.qz * o; if (!(M[stelle(x, z)] & 25) && !Radnetz.verdeckt(x, z)) { seite = -seite; lam = p.s + 30; if (!osmL.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < 600)) { ding('laterne', x, H(x, z), z, Math.atan2(p.qz * seite, -p.qx * seite)); sperren(x, z, .05); } } }
      if (w.k !== WOHN || w.b < 4.5 || p.s < 9 || p.s > lang - 9) continue;
      for (const s of [1, -1]) {
        if (r() > .42) continue; const o = s * (w.b >= 7 ? w.b / 2 - 1.05 : w.b / 2 + .2), x = p.x + p.qx * o, z = p.z + p.qz * o;
        if (nahKreuz(x, z, 9) || quer.some(e => (e[1] - x) ** 2 + (e[2] - z) ** 2 < 90) || M[stelle(x + p.qx * s, z + p.qz * s)] & 17 || x - X < 3 || z - Z < 3 || X + K - x < 3 || Z + K - z < 3 || aufWeg(x, z, p.tx, p.tz, nr)) continue;
        if (haltL.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < 300) || Fahrplan.busweg(p.x, p.z) && (s < 0 || w.b < 12)) continue; // Linienbusse brauchen Platz
        const a = Math.atan2(-p.tz, p.tx) + (s > 0 ? 0 : Math.PI), c = Math.cos(a), t = Math.sin(a), v = H(x + c * 1.3, z - t * 1.3), h = H(x - c * 1.3, z + t * 1.3), art = r(); if (stammDort(x, z, c, t)) continue;
        ding('auto' + (art < .45 ? 0 : art < .9 ? 1 : 2), x, (v + h) / 2 + .1, z, a + (r() - .5) * .03, 1, 1, Math.atan2(v - h, 2.6), r() * 12 | 0);
        for (let u = -1.9; u <= 1.91; u += .4) for (let k = -.7; k <= .71; k += .35) M[stelle(x + c * u + t * k, z - t * u + c * k)] = 1;
      }
    }
  }
  yield;

  // Straßen am Boden, in Schichten übereinander
  const N = new Netz(), S = Array.from({ length: 8 }, () => []), B = new Netz(), G = new Netz(), Y = new Netz(); let zahl = 0;
  const bahnen = T.wege.flatMap(w => w.h ? w.p.slice(1).map((p, i) => [w, w.p[i], p, w.b / 2 + (istStrasse(w.k) && w.k !== AUTOBAHN && w.n ? 1.7 : w.bruecke ? .35 : .1), w.h[i], w.h[i + 1]]) : []);
  let nahe = bahnen; const innen = (w, x, z, h, luft = .9, hoehe = 1.2) => nahe.some(([v, a, b, r2, ha, hb]) => { if (v === w || Math.min(ha, hb) > h + hoehe || Math.max(ha, hb) < h - hoehe) return false; const ux = b[0] - a[0], uz = b[1] - a[1], f = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1); return f > -.05 && f < 1.05 && Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < r2 + luft; }) || hoehe > 1 && rand9.some(v => v.h && v.p.some((b, i) => { if (!i) return false; const a = v.p[i - 1], ux = b[0] - a[0], uz = b[1] - a[1], f = Math.min(1, Math.max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < v.b / 2 + 1.6; }));
  const rand = p => { const a = p.x - X, b = p.z - Z; return a < .1 || b < .1 || a > K - .1 || b > K - .1; };
  const gitter = (P, Q2, y0, y1, s0, s1, art, f) => { for (const t of [1, -1]) { Y.art = [E.beton, 8, 0, art]; Y.wand = [s1 - s0, y1 - y0, 0, 0]; const hin = [(Q2[2] - P[2]) * t, 0, (P[0] - Q2[0]) * t]; Y.platte([[P[0], P[1] + y0, P[2]], [Q2[0], Q2[1] + y0, Q2[2]], [Q2[0], Q2[1] + y1, Q2[2]], [P[0], P[1] + y1, P[2]]], hin, f, [[s0, 0], [s1, 0], [s1, y1 - y0], [s0, y1 - y0]]); } };
  for (const w of T.wege) {
    const h = w.b / 2, steig = istStrasse(w.k) && w.k !== AUTOBAHN && w.n, [art, ton] = belag(w.k, h, w.z), geh = [w.z < .75 ? E.gehweg : E.verbund, 5, h + 1.9, w.z], ST = [E.beton, 4, 0, 0];
    if (!w.h) {
      const q = bodenzug(w, h + (steig ? 1.9 : 0), w.enden); if (q.length < 2) continue; const enden = [q[0], q[q.length - 1]].filter(p => !rand(p)); for (const p of q) p.frei = nahKreuz(p.x, p.z, h + 5.5) ? 0 : 1;
      if (steig) { band(N, S[0], q, -h - 1.9, h + 1.9, .1, WEISS, geh); enden.forEach(p => kappe(N, S[0], p, h + 1.9, .1, WEISS, geh)); for (const s of [-1, 1]) band(N, S[1], q, s > 0 ? h - .05 : -h - .14, s > 0 ? h + .14 : -h + .05, .1, WEISS, [E.beton, 3, h + .14, w.z]); }
      if (w.k !== TRAM) { const s = S[w.k === ZUFAHRT ? 3 : w.k === WOHN ? 4 : w.k <= HAUPT ? 5 : 2]; band(N, s, q, -h, h, .11, ton, art); if (w.k !== BAHN) enden.forEach(p => kappe(N, s, p, h, .11, ton, art)); }
      if (w.k >= BAHN) for (const o of [-.72, .72]) band(N, S[7], q, o - .035, o + .035, .13, WEISS, ST);
      const M2 = [E.asphalt, 2, h, w.z];
      if (w.k <= HAUPT && w.b >= 6) {
        if (w.k === AUTOBAHN) for (const o of [-h + .4, h - .55]) band(N, S[6], q, o, o + .15, .12, WEISS, M2);
        const f = zug(w.p, null, 3), l = f[f.length - 1].s; for (let i = 3; i + 4 < f.length; i += 3) if (f[i + 1].s - f[i].s > 2 && f[i].s < l - 9 && !nahKreuz(f[i].x, f[i].z, 10)) band(N, S[6], [f[i], f[i + 1]], -.06, .06, .12, WEISS, M2);
      }
      if (w.k === TREPPE) { const f = zug(w.p, null, .4); for (const p of f) band(N, S[6], [p, { ...p, x: p.x + p.tx * .07, z: p.z + p.tz * .07 }], -h, h, .12, hell('#fff', .45), [E.beton, 0, h, w.z]); }
    } else {
      // Brücken und Rampen
      const q = zug(w.p, w.h, 6, w.enden), lose = [w.p[0], w.p[w.p.length - 1]].map(p => !T.wege.some(v => v !== w && v.p.some(e => Math.abs(e[0] - p[0]) + Math.abs(e[1] - p[1]) < .3))), g = steig ? 1.7 : w.bruecke ? .35 : .1, b = h + g, SEIT = [E.beton, 0, 0, 0];
      // Gleise auf einer angehobenen Fahrbahn brauchen keine eigene Platte
      const drauf = q.map(p => w.k === TRAM && (p.h - H(p.x, p.z) < .45 && M[stelle(p.x, p.z)] & 8 || bahnen.some(([v, a, b2, , ha, hb]) => { if (v.k > FUSSZONE || v.k === TREPPE) return false; const ux = b2[0] - a[0], uz = b2[1] - a[1], f = ((p.x - a[0]) * ux + (p.z - a[1]) * uz) / (ux * ux + uz * uz || 1); return f > -.02 && f < 1.02 && Math.hypot(p.x - a[0] - ux * f, p.z - a[1] - uz * f) < v.b / 2 + .6 && Math.abs(ha + (hb - ha) * f - p.h) < .45; }))), ohne = i => drauf[i - 1] && drauf[i];
      for (let i = 1, j; i < q.length; i = j) { j = i + 1; while (j < q.length && ohne(j) === ohne(i)) j++; if (!ohne(i)) band(B, B.i, q.slice(i - 1, j), -b, b, .08, WEISS, steig ? geh : [E.beton, 5, 0, w.z]); }
      if (w.k !== TRAM) band(B, B.i, q, -h, h, .12, ton, art);
      if (w.k >= BAHN) for (const o of [-.72, .72]) band(B, B.i, q, o - .035, o + .035, .16, WEISS, ST);
      if (w.k <= HAUPT && w.b >= 6) { const f = zug(w.p, w.h, 3); for (let i = 1; i + 1 < f.length; i += 3) band(B, B.i, [f[i], f[i + 1]], -.06, .06, .135, WEISS, [E.asphalt, 2, h, w.z]); }
      let letzter = 0;
      for (let i = 1; i < q.length; i++) {
        if (ohne(i)) continue; const a = q[i - 1], c = q[i]; (w.k < BAHN ? T.decks : T.daemme).push([a.x, a.z, a.h, c.x, c.z, c.h, b, w.bruecke ? 1 : 0, h, w.k === TREPPE]);
        const u0 = Math.min(a.x, c.x) - b - 3, u1 = Math.max(a.x, c.x) + b + 3, v0 = Math.min(a.z, c.z) - b - 3, v1 = Math.max(a.z, c.z) + b + 3; nahe = bahnen.filter(([, p, q, r2]) => Math.min(p[0], q[0]) - r2 < u1 && Math.max(p[0], q[0]) + r2 > u0 && Math.min(p[1], q[1]) - r2 < v1 && Math.max(p[1], q[1]) + r2 > v0); // nur Decks in der Nähe
        for (const s of [-b, b]) {
          const P = (p, y) => [p.x + p.qx * s, y, p.z + p.qz * s], hin = [a.qx * s, 0, a.qz * s], ga = H(a.x + a.qx * s, a.z + a.qz * s), gc = H(c.x + c.qx * s, c.z + c.qz * s);
          let mulde = 0; if (!w.bruecke) for (const f of [.2, .4, .6, .8]) mulde = Math.max(mulde, Math.min(ga, a.h) * (1 - f) + Math.min(gc, c.h) * f - H(a.x + (c.x - a.x) * f + a.qx * s, a.z + (c.z - a.z) * f + a.qz * s)); // Boden sackt dazwischen ab: Mauer tiefer
          const ua = w.bruecke ? a.h - .8 : Math.min(ga, a.h) - .3 - mulde, uc = w.bruecke ? c.h - .8 : Math.min(gc, c.h) - .3 - mulde;
          if (!w.bruecke && M[stelle((a.x + c.x) / 2 + a.qx * (s + Math.sign(s) * .4), (a.z + c.z) / 2 + a.qz * (s + Math.sign(s) * .4))] & 8 && (Math.max(a.h - ga, c.h - gc) < .75 || innen(w, (a.x + c.x) / 2 + a.qx * (s + Math.sign(s) * .4), (a.z + c.z) / 2 + a.qz * (s + Math.sign(s) * .4), (a.h + c.h) / 2))) continue; // hier mündet ein anderer Weg: keine Mauer davor
          B.art = [SEIT[0], 5, 0, 0]; B.quer = [a.tx, a.tz, 0]; B.platte([P(a, ua), P(c, uc), P(c, c.h + .08), P(a, a.h + .08)], hin, WEISS);
          // Geländer in kurzen Stücken: überall dort, wo es hinuntergeht und kein anderes Deck anschließt
          const teile = Math.max(1, Math.round((c.s - a.s) / .75)), bei = f => { const o = {}; for (const e of ['x', 'z', 'h', 'qx', 'qz', 's']) o[e] = a[e] + (c[e] - a[e]) * f; return o; }; let von = -1, luecke = -1;
          for (let j = 0; j <= teile; j++) {
            const m = bei((j + .5) / teile), offen = j < teile && m.h - H(m.x + m.qx * s, m.z + m.qz * s) > .8 && ![0, .3, .9].some(e => { const o = s + Math.sign(s) * e; return innen(w, m.x + m.qx * o, m.z + m.qz * o, m.h, 0); });
            { // schmaler Spalt zu einem Deck daneben: mit einer Platte schließen
              const o = k => innen(w, m.x + m.qx * (s + Math.sign(s) * k), m.z + m.qz * (s + Math.sign(s) * k), m.h, 0, .35), spalt = j < teile && w.k < BAHN && !o(.05) && (o(.45) || o(.9)); if (spalt && luecke < 0) luecke = j;
              if (!spalt && luecke >= 0) { const A = bei(luecke / teile), C = bei(j / teile), u = Math.sign(s), O = (p, k, y) => [p.x + p.qx * (s + k), y, p.z + p.qz * (s + k)]; luecke = -1; B.art = [E.beton, 5, 0, 0]; for (const [y, n] of [[.07, 1], [-.25, -1]]) B.platte([O(A, -u * .02, A.h + y), O(C, -u * .02, C.h + y), O(C, u, C.h + y), O(A, u, A.h + y)], [0, n, 0], WEISS); B.platte([O(A, u, A.h - .25), O(C, u, C.h - .25), O(C, u, C.h + .07), O(A, u, A.h + .07)], hin, WEISS); const p0 = O(A, u * .5, 0), p1 = O(C, u * .5, 0); T.decks.push([p0[0], p0[2], A.h, p1[0], p1[2], C.h, .62, w.bruecke ? 1 : 0, .6]); }
            }
            if (offen) { if (von < 0) von = j; continue; } if (von < 0) continue; const A = bei(von / teile), C = bei(j / teile); von = -1;
            gitter(P(A, A.h), P(C, C.h), .1, 1.06, A.s, C.s, 1, STAHL); const u = Math.sign(s) * .05, O = (p, k, y) => [p.x + p.qx * (s + k), y, p.z + p.qz * (s + k)];
            G.art = [E.beton, 7, -1, 0]; for (const t of [1, -1]) G.platte([O(A, u * t, A.h + 1.04), O(C, u * t, C.h + 1.04), O(C, u * t, C.h + 1.12), O(A, u * t, A.h + 1.12)], [hin[0] * t, 0, hin[2] * t], STAHL); G.platte([O(A, -u, A.h + 1.12), O(C, -u, C.h + 1.12), O(C, u, C.h + 1.12), O(A, u, A.h + 1.12)], [0, 1, 0], STAHL);
          }
        }
        for (const [p, n] of [[a, 0], [c, 1]]) if (lose[n] && p === (n ? q[q.length - 1] : q[0]) && p.h - H(p.x, p.z) > .8 && !rand(p) && !drauf[n ? q.length - 1 : 0] && ![0, h + .9].some(e => innen(w, p.x + p.tx * (n ? e : -e), p.z + p.tz * (n ? e : -e), p.h))) gitter([p.x - p.qx * b, p.h, p.z - p.qz * b], [p.x + p.qx * b, p.h, p.z + p.qz * b], .1, 1.06, 0, b * 2, 1, STAHL); // Rampe endet in der Luft: Geländer quer
        if (w.bruecke) {
          const P = (p, s) => [p.x + p.qx * s, p.h - .8, p.z + p.qz * s]; B.art = [E.beton, 5, 0, 0]; B.platte([P(a, -b), P(c, -b), P(c, b), P(a, b)], [0, -1, 0], hell('#fff', .7));
          const bo = H(c.x, c.z);
          if (c.h - bo > 4 && c.s - letzter > Math.max(24, (c.h - bo) * 1.6) && !(M[stelle(c.x, c.z)] & 4)) {
            letzter = c.s; const o = Math.min(b * .55, 2.5);
            for (const s of [-o, o]) { const mx = c.x + c.qx * s, mz = c.z + c.qz * s; if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => M[stelle(mx + i, mz + j)] & 8) || T.wege.some(v => v.k >= BAHN && !v.h && v.p.some((e, i) => { if (!i) return false; const g = v.p[i - 1], ux = e[0] - g[0], uz = e[1] - g[1], f = Math.min(1, Math.max(0, ((mx - g[0]) * ux + (mz - g[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(mx - g[0] - ux * f, mz - g[1] - uz * f) < 2.4; }))) continue; sperren(mx, mz, .5); // keine Stützen auf Wegen und Gleisen
              for (let i2 = 0; i2 < 10; i2++) { const e = k => { const t = k / 10 * 6.2832; return [mx + Math.cos(t) * .5, mz + Math.sin(t) * .5]; }, [x1, z1] = e(i2), [x2, z2] = e(i2 + 1); B.platte([[x1, bo - 2, z1], [x2, bo - 2, z2], [x2, c.h - .7, z2], [x1, c.h - .7, z1]], [x1 + x2 - 2 * mx, 0, z1 + z2 - 2 * mz], WEISS); } }
          }
        }
      }
    }
    nahe = bahnen; if (++zahl % 30 === 0) yield;
  }
  for (const [a, x, z, w, b] of quer) { // Zebrastreifen und gestrichelte Furten
    const c = Math.cos(w), s = Math.sin(w), h = b / 2; N.art = [E.asphalt, 2, h, .5]; N.quer = [-s, c, 0];
    const feld = (u0, u1, v0, v1) => { const e = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => bodenEcke(N, x + c * u - s * v, z + s * u + c * v, .12, WEISS, v, u)); S[6].push(e[0], e[1], e[2], e[0], e[2], e[3]); };
    if (a === 'z') for (let v = -h + .3; v + .5 < h; v += 1) feld(-2, 2, v, v + .5); else for (let v = -h + .15; v + .5 < h; v += .75) { feld(-2.1, -1.98, v, v + .5); feld(1.98, 2.1, v, v + .5); }
    if (a === 'z') for (const t of [1, -1]) { const zx = x - s * (h + .7) * t - c * 2.4 * t, zz = z + c * (h + .7) * t - s * 2.4 * t; if (!(M[stelle(zx, zz)] & 25)) { ding('zebra', zx, H(zx, zz), zz, -w + (t > 0 ? 0 : Math.PI)); sperren(zx, zz, .05); } }
  }
  for (const s of S) for (let i = 0; i < s.length; i += 3) N.i.push(s[i], s[i + 1], s[i + 2]);
  const wm = N.mesh(wegMat, true); if (wm) { wm.renderOrder = 2; wm.receiveShadow = true; gr.add(wm); }
  const bm = B.mesh(deckMat, true); if (bm) { bm.castShadow = bm.receiveShadow = true; gr.add(bm); }
  yield;

  // Hecken, Mauern, Zäune
  for (const [a, h, x1, z1, x2, z2] of zaeune) {
    const l = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(l / 3)), ux = (x2 - x1) / (l || 1), uz = (z2 - z1) / (l || 1), z = Math.round(r() * 996) / 997, b = a ? .12 : .36; if (l < .3) continue;
    for (let i = 0; i < n; i++) {
      const s0 = i / n * l, s1 = (i + 1) / n * l, P = (s, q, y) => { const x = x1 + ux * s, w = z1 + uz * s; return [x - uz * q, H(x, w) + y, w + ux * q]; }; let auf = false; for (let k = 0; k <= 4; k++) { const p = P(s0 + (s1 - s0) * k / 4, 0, 0); if (M[stelle(p[0], p[2])] & 8) auf = true; } if (auf) continue;
      if (a === 2) { gitter(P(s0, 0, 0), P(s1, 0, 0), .04, h, s0, s1, 0, z < .5 ? farbe('#1f3a2a') : farbe('#2b3034')); G.art = [E.beton, 7, -1, 0]; for (const t of [1, -1]) G.platte([P(s0, .03 * t, 0), P(s0 + .06, .03 * t, 0), P(s0 + .06, .03 * t, h + .05), P(s0, .03 * t, h + .05)], [-uz * t, 0, ux * t], z < .5 ? farbe('#1f3a2a') : farbe('#2b3034')); continue; }
      const t = a ? WEISS : hell('#fff', .8), w = .06 * Math.sin(s0 + z * 9) * (a ? 0 : 1); G.art = [a ? z < .5 ? E.beton : E.ziegel : E.hecke, a ? 0 : 6, -1, 0]; G.wand = [l, h, 0, z];
      for (const q of [1, -1]) G.platte([P(s0, b * q, -.3), P(s1, b * q, -.3), P(s1, b * q * (a ? 1 : .86), h + w), P(s0, b * q * (a ? 1 : .86), h + w)], [-uz * q, 0, ux * q], t, [[s0 * q, -.3], [s1 * q, -.3], [s1 * q, h], [s0 * q, h]]);
      G.platte([P(s0, -b * (a ? 1 : .86), h + w), P(s1, -b * (a ? 1 : .86), h + w), P(s1, b * (a ? 1 : .86), h + w), P(s0, b * (a ? 1 : .86), h + w)], [0, 1, 0], t); for (const [s, q] of [[s0, -1], [s1, 1]]) if (q < 0 ? !i : i === n - 1) G.platte([P(s, -b, -.3), P(s, b, -.3), P(s, b, h + w), P(s, -b, h + w)], [ux * q, 0, uz * q], t);
    }
  }
  yield;

  // Häuser
  const PUTZ = ['#f1ece2', '#e9dcc3', '#dcd6cb', '#f4f1ea', '#e6cfa3', '#cfc9be', '#c98d6d', '#ece6da', '#dcc79f', '#c3cdd0', '#b9775f', '#e7d6b2', '#d9b8a0', '#b7c4b2'].map(s => hell(s, 1.45)), DACH = ['#8a4232', '#6f3527', '#3a3c42', '#46423f', '#8f4a34', '#2f3338', '#9a5238'].map(s => hell(s, 3)), wahl = a => a[r() * a.length | 0], GRAU = farbe('#8e9296');
  zahl = 0;
  for (const b of d.b) {
    const [typ, fb, hw10, dach, hd10, front, fahne, rc] = b, hw = hw10 / 10, hd = hd10 / 10, z = Math.round(r() * 996) / 997, R = umriss(b).map(welt), mx = R[0].reduce((s, p) => s + p[0], 0) / R[0].length, mz = R[0].reduce((s, p) => s + p[1], 0) / R[0].length;
    const hs = R[0].map(p => H(...p)), base = H(mx, mz), unten = Math.min(base, ...hs) - .4, oben = base + hw, halle = typ === 3 && fahne & 8 || fahne & 8, fx = Math.cos(front / 100), fz = Math.sin(front / 100);
    let eb = E.putz, fw = fb ? hell(fb, 1.45) : wahl(PUTZ); if (!fb && typ === 0) { const q = r(); if (q > .9) { eb = E.klinker; fw = hell(r() < .5 ? '#fff' : '#ffd9c4', 1.9 + r() * 1.4); } else if (q > .62) { eb = E.ziegel; fw = hell('#fff', .85 + r() * .4); } } if (typ === 2) { eb = E.ziegel; fw = hell('#ffe8cc', 1.1); } if (halle) { eb = E.beton; fw = hell(wahl(['#dfe3e4', '#cfd6da', '#e8e6df', '#9fb0ba']), 1.5); }
    if (dach === 4) { // gläserne Kuppel
      const rr = Math.max(...R[0].map(p => Math.hypot(p[0] - mx, p[1] - mz))), hh = rr * .62, pt = (i, j) => { const a = i / 16 * 6.2832, t = j / 5 * 1.5708; return [mx + Math.cos(a) * Math.cos(t) * rr, base + 2.4 + Math.sin(t) * hh, mz + Math.sin(a) * Math.cos(t) * rr]; }, fa = [farbe('#1d3036'), farbe('#24383d')];
      G.art = [E.beton, 5, -1, 0]; for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) { const A = pt(i, j), C = pt(i + 1, j + 1); G.platte(j < 4 ? [A, pt(i + 1, j), C, pt(i, j + 1)] : [A, pt(i + 1, j), C], [A[0] - mx, 2, A[2] - mz], fa[i + j & 1]); }
      G.art = [E.beton, 7, -1, 0]; for (let i = 0; i < 16; i += 2) { const A = pt(i, 0), v = [-(A[2] - mz) / rr * .15, (A[0] - mx) / rr * .15]; G.platte([[A[0] - v[0], unten, A[2] - v[1]], [A[0] + v[0], unten, A[2] + v[1]], [A[0] + v[0], A[1], A[2] + v[1]], [A[0] - v[0], A[1], A[2] - v[1]]], [A[0] - mx, 0, A[2] - mz], STAHL); }
      continue;
    }
    const stock = halle ? Math.max(1, Math.round(hw / 5.5)) : Math.max(1, Math.round(hw / 2.9)), sh = hw / stock, wt = typ === 1 || typ === 2 ? 0 : halle ? 4 : fahne & 1 ? 2 : 1, felder = l => Math.max(1, Math.floor(l / (wt === 4 ? 4.6 : 2.35 + .55 * (z * 3.7 % 1)) + .35));
    // Seiten sammeln: a und e in Laufrichtung der Fassade (links nach rechts, von außen gesehen)
    const seiten = []; R.forEach((ring, ri) => { let fl = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; fl += p[0] * q[1] - q[0] * p[1]; } const o = (fl > 0 ? 1 : -1) * (ri ? -1 : 1); for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < .1) continue; const n = [dz * o / l, -dx * o / l], vor = dx * n[1] - dz * n[0] > 0; seiten.push({ a: vor ? p : q, e: vor ? q : p, n, l }); } });
    if (dach === 3) { // Dach auf Pfosten
      for (const { a, e, n, l } of seiten) { G.art = [E.beton, 7, -1, 0]; const hin = [n[0], 0, n[1]]; G.platte([[a[0], oben - .35, a[1]], [e[0], oben - .35, e[1]], [e[0], oben, e[1]], [a[0], oben, a[1]]], hin, GRAU); if (l > 2) for (const [vx, vz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) G.platte([[-1], [1], [1], [-1]].map(([t], i) => [a[0] - n[0] * .3 + vx * .06 + vz * t * .06, i < 2 ? unten : oben - .1, a[1] - n[1] * .3 + vz * .06 + vx * t * .06]), [vx, 0, vz], STAHL); }
    } else {
      let tuer = null, best = .35; if (typ === 0 || typ === 3) for (const s of seiten) { const g = (s.n[0] * fx + s.n[1] * fz) * Math.min(1, s.l / 5); if (s.l > 2.4 && g > best) { best = g; tuer = s; } }
      // Durchfahrten: wo ein Weg durchs Haus führt, Wand öffnen und innen auskleiden
      let ax0 = 1e9, ax1 = -1e9, az0 = 1e9, az1 = -1e9; for (const p of R[0]) { ax0 = Math.min(ax0, p[0]); ax1 = Math.max(ax1, p[0]); az0 = Math.min(az0, p[1]); az1 = Math.max(az1, p[1]); }
      const drin = (x, z) => { let q = false; for (const g2 of R) for (let i = 0, j = g2.length - 1; i < g2.length; j = i++) if (g2[i][1] > z !== g2[j][1] > z && x < (g2[j][0] - g2[i][0]) * (z - g2[i][1]) / (g2[j][1] - g2[i][1]) + g2[i][0]) q = !q; return q; };
      const lochlos = w => { let l = 0; for (let i = 1; i < w.p.length; i++) { const [px, pz] = w.p[i - 1], [qx, qz] = w.p[i]; if (Math.max(px, qx) < ax0 || Math.min(px, qx) > ax1 || Math.max(pz, qz) < az0 || Math.min(pz, qz) > az1) continue; const wl = Math.hypot(qx - px, qz - pz), n = Math.max(1, Math.ceil(wl / .2)); for (let k = 0; k < n; k++) if (drin(px + (qx - px) * (k + .5) / n, pz + (qz - pz) * (k + .5) / n)) l += wl / n; } return l < (drin(...w.p[0]) || drin(...w.p[w.p.length - 1]) ? 1.5 : .3); }; // Weg endet an der Haustür: Wand zulassen
      for (const w of T.wege) if (w.k < BAHN && !lochlos(w)) for (let i = 1; i < w.p.length; i++) {
        const [px, pz] = w.p[i - 1], [qx, qz] = w.p[i]; if (Math.max(px, qx) < ax0 || Math.min(px, qx) > ax1 || Math.max(pz, qz) < az0 || Math.min(pz, qz) > az1) continue;
        const dx = qx - px, dz = qz - pz, wl = Math.hypot(dx, dz) || 1, hb = Math.max(1.8, w.b) / 2 + .35, st = [[0, 0], [1, 0]]; let g3 = w.h ? Math.max(w.h[i - 1], w.h[i]) : Math.max(H(px, pz), H(qx, qz)); if (wl > 30 && !w.h) g3 = Math.max(base, H((px + qx) / 2, (pz + qz) / 2));
        const yo = Math.min(hw, g3 - base + (w.b < 3.2 ? 2.9 : 3.8)), ganz = yo > hw - .5;
        for (const s of seiten) { const ex = s.e[0] - s.a[0], ez = s.e[1] - s.a[1], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-6) continue; const f = ((s.a[0] - px) * ez - (s.a[1] - pz) * ex) / det, u = ((s.a[0] - px) * dz - (s.a[1] - pz) * dx) / det; if (f < -.25 / wl || f > 1 + .25 / wl || u < 0 || u > 1) continue; st.push([Math.min(1, Math.max(0, f)), Math.max(-4, Math.min(4, (dx * ex + dz * ez) / (dx * ez - dz * ex || 1e-6)))]); const h2 = hb / Math.max(.4, Math.abs(det) / wl / s.l) - .12; (s.tore = s.tore || []).push([Math.max(0, u * s.l - h2), Math.min(s.l, u * s.l + h2), ganz ? hw : yo]); }
        st.sort((a, b) => a[0] - b[0]); for (let k = 1; k < st.length; k++) {
          const [f0, c0] = st[k - 1], [f1, c1] = st[k]; if ((f1 - f0) * wl < .15 || !drin(px + dx * (f0 + f1) / 2, pz + dz * (f0 + f1) / 2)) continue;
          const tx = dx / wl, tz = dz / wl, Q3 = (f, o, y) => { const v = (f === f0 ? c0 : c1) * o; return [px + dx * f + tx * v - tz * o, y, pz + dz * f + tz * v + tx * o]; }, oy = base + (ganz ? hw : yo); G.art = [eb, 0, -1, 0]; G.wand = [0, 0, 0, z];
          for (const o of [-hb, hb]) if (drin(px + dx * (f0 + f1) / 2 - tz * o * 1.3, pz + dz * (f0 + f1) / 2 + tx * o * 1.3)) G.platte([Q3(f0, o, unten), Q3(f1, o, unten), Q3(f1, o, oy), Q3(f0, o, oy)], [tz * o, 0, -tx * o], fw);
          if (!ganz) { G.art = [E.putz, 0, -1, 0]; G.platte([Q3(f0, -hb, oy), Q3(f1, -hb, oy), Q3(f1, hb, oy), Q3(f0, hb, oy)], [0, -1, 0], WEISS); }
        }
      }
      for (const s of seiten) {
        const { a, e, n, l } = s, tf = s === tuer && !s.tore ? Math.floor(felder(l) * .5) : -1, hin = [n[0], 0, n[1]]; G.art = [eb, wt, tf, 0]; G.wand = [l, hw, sh, z];
        const teil = (u0, u1, y0, y1) => { if (u1 - u0 < .02 || y1 - y0 < .02) return; const q = (u, y) => [a[0] + (e[0] - a[0]) * u / l, base + y, a[1] + (e[1] - a[1]) * u / l]; G.platte([q(u0, y0), q(u1, y0), q(u1, y1), q(u0, y1)], hin, fw, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]); };
        if (!s.tore) teil(0, l, unten - base, hw); else { let u = 0; for (const [t0, t1, ty] of s.tore.sort((p, q) => p[0] - q[0])) { if (t1 <= u) continue; const v = Math.max(u, t0); teil(u, v, unten - base, hw); teil(v, t1, Math.min(hw, ty - .12), hw); u = t1; } teil(u, l, unten - base, hw); }
        const ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, P = (u, y, t) => [a[0] + ux * u + n[0] * t, base + y, a[1] + uz * u + n[1] * t], cw = l / felder(l);
        const platte = (u0, u1, y0, y1, t, f, art) => { G.art = art; G.wand = [0, 0, 0, z]; G.platte([P(u0, y1, 0), P(u1, y1, 0), P(u1, y1, t), P(u0, y1, t)], [0, 1, 0], f); G.platte([P(u0, y0, 0), P(u1, y0, 0), P(u1, y0, t), P(u0, y0, t)], [0, -1, 0], f); G.platte([P(u0, y0, t), P(u1, y0, t), P(u1, y1, t), P(u0, y1, t)], hin, f); G.platte([P(u0, y0, 0), P(u0, y0, t), P(u0, y1, t), P(u0, y1, 0)], [-ux, 0, -uz], f); G.platte([P(u1, y0, 0), P(u1, y0, t), P(u1, y1, t), P(u1, y1, 0)], [ux, 0, uz], f); };
        if (tf >= 0 && wt === 1) { const m = (tf + .5) * cw; platte(m - .85, m + .85, 2.36, 2.46, .95, GRAU, [E.beton, 7, -1, 0]); platte(m - .75, m + .75, -.35, .04, .55, WEISS, [E.beton, 0, -1, 0]); }
        if (wt === 2 && l > 4 && tf >= 0) platte(.2, l - .2, sh - .28, sh - .12, .35, hell('#fff', 1), [E.beton, 0, -1, 0]);
        if (fahne & 4 && stock > 2 && l > 9 && s !== tuer && wt === 1) for (let c = 1; c < felder(l) - 1; c += 3) for (let k = 1; k < stock; k++) { const u0 = c * cw + .05, u1 = (c + 1) * cw - .05 + cw * .4, y = k * sh; if ([u0, (u0 + u1) / 2, u1].some(u => { const p = P(u, 0, 1); return M[stelle(p[0], p[2])] & 16; })) continue; /* kein Balkon über einer Rampe */ platte(u0, u1, y - .16, y, 1.35, hell('#fff', .95), [E.beton, 0, -1, 0]); platte(u0, u1, y + .1, y + .95, 1.35, hell(z < .5 ? '#eceae4' : '#b4b3ad', 1), [E.putz, 0, -1, 0]); }
        if (dach === 0 && typ !== 1) { G.art = [E.beton, 7, -1, 0]; G.platte([P(-.03, hw - .16, .05), P(l + .03, hw - .16, .05), P(l + .03, hw + .03, .05), P(-.03, hw + .03, .05)], hin, GRAU); }
      }
    }
    const zf = rc ? hell(rc, 3) : wahl(DACH), solar = z > .9 ? 2 : z > .3 ? 1 : 0;
    if (dach === 1 || dach === 2) {
      const [x0, z0, hl, hq, a] = [X + b[8][0] / 10, Z + b[8][1] / 10, b[8][2] / 10, b[8][3] / 10, b[8][4] / 1000], c = Math.cos(a), s = Math.sin(a), e = typ === 1 ? .12 : .42, P = (u, v, y) => [x0 + u * c - v * s, y, z0 + u * s + v * c], D2 = .17;
      const tr = oben - e * hd / hq, y1 = oben + hd, f = dach === 1 ? hl + .22 : Math.max(0, hl - hq), U = dach === 1 ? hl + .22 : hl + e, tief = p => [p[0], p[1] - D2, p[2]], RAND = hell('#fff', .55), quad = (A, B2, hin, f2, art) => { G.art = art; G.wand = [0, 0, 0, z]; G.platte([tief(A), tief(B2), B2, A], hin, f2); };
      for (const t of [1, -1]) {
        const A = P(-U, t * (hq + e), tr), B2 = P(U, t * (hq + e), tr), C = P(f, 0, y1), E2 = P(-f, 0, y1), lang = Math.hypot(hq + e, y1 - tr), fl = f > .05 ? [A, B2, C, E2] : [A, B2, C], hin = [-s * t, .3, c * t], u = f > .05 ? [[0, 0], [2 * U, 0], [U + f, lang], [U - f, lang]] : [[0, 0], [2 * U, 0], [U, lang]];
        G.art = [E.dach, 3, -1, typ === 0 ? solar : 0]; G.wand = [2 * U, lang, 0, z]; G.platte(fl, hin, zf, t > 0 ? u.map(([p, q]) => [2 * U - p, q]) : u); G.art = [E.putz, 0, -1, 0]; G.platte(fl.map(tief), [s * t, -1, -c * t], RAND);
        quad(A, B2, [-s * t, 0, c * t], GRAU, [E.beton, 7, -1, 0]); if (dach === 1) { quad(B2, C, [c, 0, s], RAND, [E.putz, 0, -1, 0]); quad(A, E2, [-c, 0, -s], RAND, [E.putz, 0, -1, 0]); }
        if (dach === 1) { G.art = [eb, wt === 2 ? 1 : wt, -1, hd]; G.wand = [2 * hq, hw + hd * .62, sh, z]; const l = 2 * hq, vk = t > 0 ? 1 : -1; G.platte([P(t * hl, vk * hq, oben), P(t * hl, -vk * hq, oben), P(t * hl, 0, y1)], [t * c, 0, t * s], fw, [[0, hw], [l, hw], [l / 2, hw + hd]]); }
        else { const lw = Math.hypot(U - f, y1 - tr); G.art = [E.dach, 3, -1, 0]; G.wand = [2 * (hq + e), lw, 0, z]; const W = [P(t * U, -hq - e, tr), P(t * U, hq + e, tr), P(t * f, 0, y1)]; G.platte(W, [t * c, .3, t * s], zf); G.art = [E.putz, 0, -1, 0]; G.platte(W.map(tief), [-t * c, -1, -t * s], RAND); quad(W[0], W[1], [t * c, 0, t * s], GRAU, [E.beton, 7, -1, 0]); }
      }
      if (typ === 0 && hl > 3 && r() < .75) { const u = (r() - .5) * hl, v0 = (r() - .5) * hq * .7; G.art = [E.klinker, 0, -1, 0]; G.wand = [1, 9, 0, z]; for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) G.platte([[-1, y1 - 1.4], [1, y1 - 1.4], [1, y1 + .75], [-1, y1 + .75]].map(([t, y]) => P(u + ux * .38 + uz * t * .38, v0 + uz * .3 + ux * t * .3, y)), [ux * c - uz * s, 0, ux * s + uz * c], hell('#fff', 1.6)); G.art = [E.beton, 0, -1, 0]; G.platte([P(u - .42, v0 - .34, y1 + .75), P(u + .42, v0 - .34, y1 + .75), P(u + .42, v0 + .34, y1 + .75), P(u - .42, v0 + .34, y1 + .75)], [0, 1, 0], WEISS); }
      if (typ === 0 && hd > 2 && hl > 3.4 && z > .3 && z < .62) for (let k = 0, n = hl > 6 ? 2 : 1; k < n; k++) for (const t of [1, -1]) { // Gauben
        const u = n > 1 ? (k ? .5 : -.5) * hl : 0, vv = hq * .72, yu = oben + hd * (1 - vv / hq), yo = Math.min(y1 - .15, yu + 1.55), vi = hq * (1 - (yo - oben) / hd), g = 1.05; G.art = [eb, 1, -1, 0]; G.wand = [2 * g, 1.6 + .15, 1.6 + .3, z];
        const F0 = P(u - g, t * vv, yu), F1 = P(u + g, t * vv, yu), F2 = P(u + g, t * vv, yo), F3 = P(u - g, t * vv, yo), I0 = P(u - g, t * vi, yo), I1 = P(u + g, t * vi, yo), uv = [[0, .75], [2 * g, .75], [2 * g, 2.3], [0, 2.3]]; G.wand[1] = 2.45; G.wand[2] = 2.5; G.platte([F0, F1, F2, F3], [-s * t, 0, c * t], WEISS, t > 0 ? [uv[1], uv[0], uv[3], uv[2]] : uv);
        G.art = [E.putz, 0, -1, 0]; G.platte([F0, F3, I0], [-c, 0, -s], fw); G.platte([F1, F2, I1], [c, 0, s], fw); G.art = [E.beton, 7, -1, 0]; const V = (p, k2) => [p[0] + (-s * t) * .15 + k2 * c * .12, p[1] + .05, p[2] + c * t * .15 + k2 * s * .12]; G.platte([V(F3, -1), V(F2, 1), I1, I0], [0, 1, 0], farbe('#4a4e52')); G.platte([V(F3, -1), V(F2, 1), [F2[0], F2[1] - .1, F2[2]], [F3[0], F3[1] - .1, F3[2]]], [-s * t, 0, c * t], farbe('#4a4e52')); }
      if (typ === 2 && hl * hq > 45) { // Kirchturm
        const w = Math.min(3.2, hq * .55), y2 = y1 + 7, y3 = y2 + 11;
        for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const E3 = t => [hl + ux * w + uz * t * w, uz * w + ux * t * w], hin = [ux * c - uz * s, 0, ux * s + uz * c]; G.art = [eb, 0, -1, 0]; G.wand = [2 * w, 20, 0, z]; G.platte([P(...E3(-1), unten), P(...E3(1), unten), P(...E3(1), y2), P(...E3(-1), y2)], hin, fw); G.art = [E.dach, 3, -1, 0]; G.platte([P(...E3(-1), y2), P(...E3(1), y2), P(hl, 0, y3)], [hin[0], .5, hin[2]], hell('#3f4f4a', 3)); }
      }
    } else {
      const v2 = R.map(q => q.map(p => new THREE.Vector2(p[0], p[1]))); G.art = [E.flachdach, 0, -1, 0]; G.wand = [0, 0, 0, z];
      if (THREE.ShapeUtils.isClockWise(v2[0])) v2[0].reverse(); for (let i = 1; i < v2.length; i++) if (!THREE.ShapeUtils.isClockWise(v2[i])) v2[i].reverse();
      const al = v2.flat(), i0 = G.p.length / 3; for (const p of al) G.ecke(p.x, oben, p.y, 0, 1, 0, hell('#fff', 1.3)); const dr = THREE.ShapeUtils.triangulateShape(v2[0], v2.slice(1)); for (const [a, b2, c] of dr) G.i.push(i0 + a, i0 + c, i0 + b2);
      if (dach === 3) { const i1 = G.p.length / 3; for (const p of al) G.ecke(p.x, oben - .35, p.y, 0, -1, 0, hell('#fff', 1.2)); for (const [a, b2, c] of dr) G.i.push(i1 + a, i1 + b2, i1 + c); }
    }
    if (++zahl % 25 === 0) yield;
  }
  const hm = G.mesh(hausMat); if (hm) { hm.castShadow = hm.receiveShadow = true; gr.add(hm); } const ym = Y.mesh(hausMat); if (ym) { ym.receiveShadow = true; gr.add(ym); }
  yield;

  // Bäume: vermessene Einzelbäume, dazu Unterholz und Gartenbüsche; ohne Vermessung wachsen Wald und Gärten zufällig
  const fern = [], setzen = (x, z, art, s, hf) => { const y = H(x, z) - .05, w = r() * 6.283, t = r(); ding('b' + art, x, y, z, w, s, hf, 0, t * 6 | 0); fern.push([x, y, z, s, w, art, t, hf]); };
  const pflanzen = (x, z, art, s) => { if (M[stelle(x, z)] & 27 || x < X || z < Z || x >= X + K || z >= Z + K || Radnetz.verdeckt(x, z)) return; setzen(x, z, art, s, .88 + r() * .28); if (art < 4) sperren(x, z, .05); };
  const laub = () => { const q = r(); return q < .45 ? 0 : q < .72 ? 1 : 2; };
  for (let i = 0; i < baeume.length; i++) { setzen(...baeume[i]); if (i % 1500 === 1499) yield; }
  if (!vermessen) for (let i = 0; i < d.g.length; i += 3) pflanzen(X + d.g[i] / 10, Z + d.g[i + 1] / 10, d.g[i + 2] ? 3 : laub(), .55 + r() * .4);
  const wo = FERN ? 11 : 8, wst = (x, z) => 4 * (((z - Z + 40) * ws | 0) * WN + ((x - X + 40) * ws | 0));
  for (let z = Z; z < Z + K; z += wo) for (let x = X; x < X + K; x += wo) {
    const a = x + r() * wo, b = z + r() * wo, m = wst(a, b), zu = r(), q = r();
    if (vermessen) { if (zu < (gruen[m] > 127 ? .30 : gruen[m + 2] > 127 ? .45 : gruen[m + 1] > 127 ? .085 : 0)) pflanzen(a, b, 4, .45 + q * .8); continue; }
    if (gruen[m] > 127) { if (zu < .86) pflanzen(a, b, q < .5 ? 1 : q < .74 ? 0 : q < .9 ? 2 : 3, .85 + r() * .75); else pflanzen(a, b, 4, .5 + r() * .7); } else if (gruen[m + 1] > 127 && zu < .17) { if (q < .5) pflanzen(a, b, 4, .5 + r() * .8); else pflanzen(a, b, q < .92 ? laub() : 3, .3 + r() * .35); }
  }
  fernBaeume(fern, cx, cz, gr);
  yield;

  // Bildchen für die Minikarte
  T.karte = leinwand(320, 320, g => {
    const s = .64; rund(g); g.fillStyle = '#dfe2d2'; g.fillRect(0, 0, 320, 320); flaechenMalen(g, FLAECHE, s, 0);
    g.fillStyle = '#a0968c'; for (const b of d.b) { pfad(g, umriss(b), s); g.fill('evenodd'); }
    for (const [farb, plus] of [['#77736c', 1.4], ['#fff', 0]]) for (const w of T.wege) { if (w.k === TRAM || w.k > ZUFAHRT && !plus && w.k < BAHN) continue; linie(g, w, s); g.strokeStyle = w.k === BAHN ? '#444' : w.k > ZUFAHRT ? '#b98f5c' : plus ? farb : w.k <= HAUPT ? '#ffd968' : farb; g.lineWidth = w.k === BAHN ? 1 : w.k > ZUFAHRT ? 1 : Math.max(2.6, w.b * s) + plus; g.stroke(); }
  });
  T.fertig = true;
}

// ---------- Laden und Entladen rund um den Spieler
const bauliste = [];
const abstand = (T, x, z) => Math.hypot(Math.max(T.kx * K - x, 0, x - T.kx * K - K), Math.max(T.kz * K - z, 0, z - T.kz * K - K));
function nachladen(x, z) {
  const n = Math.ceil(SICHT / K), a = Math.floor(x / K), b = Math.floor(z / K);
  for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) {
    const s = i + ',' + j, T = { kx: i, kz: j }; if (kacheln.has(s) || abstand(T, x, z) > SICHT) continue;
    T.gruppe = new THREE.Group(); kacheln.set(s, T);
    datei(Math.floor(i / 6), Math.floor(j / 6)).then(l => {
      if (kacheln.get(s) !== T) return; const d = l.find(e => e.k[0] === i && e.k[1] === j);
      if (!d) { T.leer = T.fertig = true; return; } T.bau = bauen(T, d); bauliste.push(T);
    }).catch(() => setTimeout(() => { if (kacheln.get(s) === T) kacheln.delete(s); }, 2500));
  }
  for (const [s, T] of kacheln) if (abstand(T, x, z) > SICHT + 260) {
    kacheln.delete(s); szene.remove(T.gruppe); T.weg = true;
    T.gruppe.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry) o.geometry.dispose(); }); if (T.bodenMat) T.bodenMat.weg(); kachelStand++;
  }
  for (const s of dateien.keys()) { const [i, j] = s.split('_').map(Number); if (Math.hypot(i * 3000 + 1500 - x, j * 3000 + 1500 - z) > 4500) dateien.delete(s); }
}
function weiterbauen(ms, x, z) {
  const ende = performance.now() + ms;
  while (bauliste.length && performance.now() < ende) {
    let T = bauliste[0]; for (const q of bauliste) if (abstand(q, x, z) < abstand(T, x, z)) T = q;
    if (T.weg || T.bau.next().done) { bauliste.splice(bauliste.indexOf(T), 1); if (!T.weg) { szene.add(T.gruppe); T.gruppe.traverse(o => { o.updateMatrixWorld(); if (o.isMesh) o.matrixAutoUpdate = false; }); kachelStand++; } }
  }
}
const fertigUm = (x, z, r) => { for (const T of kacheln.values()) if (!T.fertig && abstand(T, x, z) < r) return false; return !!kachelBei(x, z); };

// ---------- Abfragen für das Fahren
/** 'haus' | 'wasser' | 'strasse' | '' */
function untergrund(x, z) {
  const E0 = kachelBei(x, z), wert = T => T.maske[((z - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - T.kx * K + 40) * T.ms | 0)]; let erg = '';
  if (E0 && E0.maske) { const m = wert(E0); if (m & 8) return 'strasse'; if (m & 1) return 'haus'; erg = m & 4 ? 'strasse' : m & 2 ? 'wasser' : ''; }
  for (const [dx, dz] of [[40, 0], [-40, 0], [0, 40], [0, -40]]) { const T = kachelBei(x + dx, z + dz); if (!T || !T.maske || T === E0) continue; const m = wert(T); if (m & 1) return 'haus'; if (m & 2 && !erg) erg = 'wasser'; }
  return erg;
}
function fahrflaeche(x, z, y) {
  const g = H(x, z), auf = Math.abs(g - y) < .3 && wegHier(x, z) ? .4 : .75; let deck = null, bd = 1e9, bm = 1e9, treppe = null; // wer auf einem Weg fährt, steigt nicht auf die Rampe daneben
  // von mehreren Rampen übereinander zählt die, auf der man schon fährt
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
    const T = kachelBei(x + dx, z + dz); if (!T || !T.decks || dx + dz && T === kachelBei(x, z)) continue;
    for (const [ax, az, ah, bx, bz, bh, b, , fb, stufen] of T.decks) {
      const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); if (f < -.15 || f > 1.15) continue;
      const k = Math.min(1, Math.max(0, f)), q = Math.hypot(x - ax - ux * f, z - az - uz * f); if (q > b) continue;
      const h = ah + (bh - ah) * k; if (!(h < y + auf && (h > g - .5 || g > y + 1.5))) continue; if (q < Math.max(fb, .9)) bm = Math.min(bm, Math.abs(h - y)); if (Math.abs(h - y) < bd) { bd = Math.abs(h - y); deck = h; treppe = stufen ? Math.atan2(ux * (ah - bh), -uz * (ah - bh)) : null; } // Treppe: Kurs nach unten
    }
  }
  return deck == null ? { y: g, deck: false } : { y: g > deck && g < deck + .5 ? g : deck, deck: true, mitte: bm < bd + .3, treppe }; // in Kurven zählt jedes der angrenzenden Stücke als Fahrbahn
}
const wegHier = (x, z) => { const T = kachelBei(x, z); return !!(T && T.maske && T.maske[((z - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - T.kx * K + 40) * T.ms | 0)] & 32); };
/** Steckt man hier in einer aufgeschütteten Rampe oder stößt den Kopf an einer niedrigen Brücke an? */
function imDamm(x, z, y) {
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
    const T = kachelBei(x + dx, z + dz); if (!T || !T.decks || dx + dz && T === kachelBei(x, z)) continue;
    for (const L of [T.decks, T.daemme]) for (const [ax, az, ah, bx, bz, bh, b, frei] of L) {
      if (Math.max(ah, bh) < y + .75) continue; const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); if (f < 0 || f > 1 || Math.hypot(x - ax - ux * f, z - az - uz * f) > b) continue;
      const h = ah + (bh - ah) * f; if (h > y + .75 && (!frei || h < y + 2.5)) return true;
    }
  }
  return false;
}
/** Wie weit liegt hier eine Platte (Gehweg oder Fahrbahn einer Rampe) über der eigenen Fahrhöhe? Das Rad rollt dann sichtbar auf ihr, statt darin zu stecken. */
function platteUeber(x, z, y) {
  let hub = 0;
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
    const T = kachelBei(x + dx, z + dz); if (!T || !T.decks || dx + dz && T === kachelBei(x, z)) continue;
    for (const [ax, az, ah, bx, bz, bh, b] of T.decks) {
      if (Math.max(ah, bh) < y + .1) continue; const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); if (f < 0 || f > 1 || Math.hypot(x - ax - ux * f, z - az - uz * f) > b) continue;
      const h = ah + (bh - ah) * f - y; if (h > .1 && h < 2.1) hub = Math.max(hub, h);
    }
  }
  return hub;
}
function naechsterWeg(x, z, wahl, max = 1e9) {
  let best = null, bd = max * max;
  for (const T of kacheln.values()) { if (!T.wege || abstand(T, x, z) > Math.sqrt(bd)) continue;
    for (const w of T.wege) { if (!wahl(w)) continue; for (let i = 1; i < w.p.length; i++) {
      const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], ux = bx - ax, uz = bz - az, f = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), px = ax + ux * f, pz = az + uz * f, d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < bd) { bd = d; best = { w, x: px, z: pz, kurs: Math.atan2(ux, -uz), d: Math.sqrt(d), h: w.h ? w.h[i - 1] + (w.h[i] - w.h[i - 1]) * f : null }; }
    } } }
  return best;
}
