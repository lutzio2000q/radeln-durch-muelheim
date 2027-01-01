'use strict';
// Die Stadt: Gelände, Straßen und Häuser, kachelweise aus daten/ gebaut.
const K = 500; let SICHT = Q.sicht;
const [AUTOBAHN, HAUPT, WOHN, ZUFAHRT, FUSS, PFAD, TREPPE, RADWEG, FUSSZONE, BAHN, TRAM] = Array(11).keys();
const [F_WOHN, F_ACKER, F_GRAS, F_WALD, F_GEWERBE, F_GARTEN, F_SPORT, F_PFLASTER, F_SAND, F_WASSER, F_BUSCH, F_PARKPLATZ] = Array(12).keys();
const FLAECHE = ['#d9dccb', '#dcd3a8', '#bcd49a', '#94b67c', '#d0cdc4', '#c3d6a6', '#aed08f', '#d8d3c8', '#e2d7b2', '#7db3d8', '#a9c48e', '#c9c9c9', '#c4cda6', '#d3d2cd', '#a9c48e', '#d9b9c4']; // 14 Sträucher und 15 Blumenbeete im Park (2z_parks.py)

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
/** Zahlenreihe, die beim Anhängen wächst: braucht viel weniger Speicher als ein Array und lässt sich direkt hochladen */
class Reihe {
  constructor(Typ) { this.f = new Typ(96); this.length = 0; }
  push() { const m = arguments.length; let n = this.length, f = this.f; if (n + m > f.length) { f = new f.constructor(Math.max(f.length * 2, n + m)); f.set(this.f); this.f = f; } for (let i = 0; i < m; i++) f[n++] = arguments[i]; this.length = n; }
  get fertig() { return this.f.slice(0, this.length); }
}
class Netz {
  constructor() { for (const k of 'pcuawq') this[k] = new Reihe(Float32Array); this.n = new Reihe(Int8Array); this.i = new Reihe(Uint32Array); this.art = [0, 0, 0, 0]; this.wand = [0, 0, 0, 0]; this.quer = [1, 0, 0]; }
  ecke(x, y, z, nx, ny, nz, f, u = x, v = -z) { this.p.push(x, y, z); this.n.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127)); this.c.push(f.r, f.g, f.b); this.u.push(u, v); this.a.push(...this.art); this.w.push(...this.wand); this.q.push(...this.quer); return this.p.length / 3 - 1; }
  /** Vieleck mit Hinweis, wohin die Außenseite zeigt; ohne uv in Metern entlang der Fläche */
  platte(P, hin, f, uv) {
    const a = P[0], b = P[1], c = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const um = nx * hin[0] + ny * hin[1] + nz * hin[2] < 0; if (um) { nx = -nx; ny = -ny; nz = -nz; }
    let T = [1, 0, 0], B = [0, 0, -1]; if (Math.abs(ny) < .998) { const h = Math.hypot(nz, nx); T = [nz / h, 0, -nx / h]; B = [ny * T[2], nz * T[0] - nx * T[2], -ny * T[0]]; }
    const k = P.map((q, i) => this.ecke(q[0], q[1], q[2], nx, ny, nz, f, uv ? uv[i][0] : q[0] * T[0] + q[2] * T[2], uv ? uv[i][1] : q[0] * B[0] + q[1] * B[1] + q[2] * B[2]));
    for (let i = 2; i < k.length; i++) um ? this.i.push(k[0], k[i], k[i - 1]) : this.i.push(k[0], k[i - 1], k[i]);
  }
  /** Ebenes Vieleck mit Löchern; n: Normale, UV(p): Lage auf der Fläche */
  flaeche(ringe, n, f, UV) {
    if (ringe.length === 1 && ringe[0].length === 3) { this.platte(ringe[0], n, f, ringe[0].map(UV)); return; }
    const h = Math.hypot(n[0], n[2]) || 1, e = Math.abs(n[1]) < .998 ? [n[2] / h, 0, -n[0] / h] : [1, 0, 0], g = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], eben = p => new THREE.Vector2(p[0] * e[0] + p[1] * e[1] + p[2] * e[2], p[0] * g[0] + p[1] * g[1] + p[2] * g[2]);
    const R = ringe.map(r => r.map(eben)), al = ringe.flat(), al2 = R.flat(), i0 = this.p.length / 3; for (const p of al) { const [u, v] = UV(p); this.ecke(p[0], p[1], p[2], n[0], n[1], n[2], f, u, v); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(R[0], R.slice(1))) { const A = al2[a], B = al2[b], C = al2[c], d = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); if (Math.abs(d) < 1e-7) continue; d > 0 ? this.i.push(i0 + a, i0 + b, i0 + c) : this.i.push(i0 + a, i0 + c, i0 + b); }
  }
  mesh(mat, weg) {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(), F = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a.fertig, s, norm));
    F('position', this.p, 3); F('normal', this.n, 3, true); F('farbe', this.c, 3); F('uvm', this.u, 2); F('art', this.a, 4); weg ? F('quer', this.q, 3) : F('wand', this.w, 4);
    g.setIndex(new THREE.BufferAttribute(this.p.length > 196605 ? this.i.fertig : Uint16Array.from(this.i.fertig), 1)); sparsam(g); Object.assign(this, new Netz()); /* sonst bleiben die Rohdaten jedes Viertels liegen */ return new THREE.Mesh(g, mat);
  }
}
let DACHFARBEN = [[], []]; // aus dem Luftbild: Schrägdächer und Flachdächer
const farbe = s => new THREE.Color(s), hell = (s, k) => farbe(s).multiplyScalar(k), WEISS = farbe('#fff');
const FURTROT = new THREE.Color(1.75, .34, .42), STAHL = farbe('#59646a'), ROT = new THREE.Color(1.42, .74, .565);

/** Wie dick darf die Platte einer Brücke sein? Über niedrigen Durchfahrten dünner, damit man sich nicht den Kopf stößt. */
function deckDicke(w, wege) {
  let luft = 9; for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], ux = bx - ax, uz = bz - az, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    for (const v of wege) if (v !== w && v.k > AUTOBAHN && v.k < BAHN) for (let j = 1; j < v.p.length; j++) { const [cx, cz] = v.p[j - 1], [dx, dz] = v.p[j]; if (Math.max(cx, dx) < x0 || Math.min(cx, dx) > x1 || Math.max(cz, dz) < z0 || Math.min(cz, dz) > z1) continue;
      const vx = dx - cx, vz = dz - cz, det = ux * vz - uz * vx; if (Math.abs(det) < 1e-6) continue; const f = ((cx - ax) * vz - (cz - az) * vx) / det, g = ((cx - ax) * uz - (cz - az) * ux) / det; if (f < 0 || f > 1 || g < 0 || g > 1) continue;
      const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz), e = Math.min(4, (w.b + 1.2 + v.b * .5) / 2 * lu / Math.max(.2 * lu, Math.abs(det) / lv)) / lv; // der untere Weg kann unter der Platte noch steigen
      for (const q of [g, g - e, g + e]) { const k = Math.max(0, Math.min(1, q)), d = w.h[i - 1] + (w.h[i] - w.h[i - 1]) * f - (v.h ? v.h[j - 1] + (v.h[j] - v.h[j - 1]) * k : H(cx + vx * k, cz + vz * k)); if (d > 1.2) luft = Math.min(luft, d); } } }
  return Math.min(.8, Math.max(.3, luft - 2.25));
}
/** Punktzug (x,z,h?) auf Schrittweite verdichten und mit Querrichtung versehen. */
function zug(pts, hs, schritt = 6, enden) {
  const q = [], n0 = pts.length - 1, nah = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3;
  if (n0 > 1) { const da = [0]; for (let i = 1; i < n0; i++) if (!nah(pts[i], pts[da[da.length - 1]])) da.push(i); while (da.length > 1 && nah(pts[da[da.length - 1]], pts[n0])) da.pop(); da.push(n0); if (da.length <= n0) { pts = da.map(i => pts[i]); hs = hs && da.map(i => hs[i]); } } // Reststücke an Kachelgrenzen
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
/** Linien aus der Karte ohne Knicke: kleine Zacken fallen weg, Ecken werden zu Bögen, die höchstens 35 cm abweichen. Punkte, an denen andere Wege anschließen, bleiben. Dieselbe Rechnung steht in werkzeuge/2z_ecken.py. */
function glaetten(wege) {
  const oft = new Map(), key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10); for (const w of wege) for (const p of w.p) oft.set(key(p), (oft.get(key(p)) || 0) + 1);
  const knick = (a, b, c) => { const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; return Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz) * 57.29578; };
  for (const w of wege) {
    if (w.h || w.k < HAUPT || w.k > RADWEG || w.k === TREPPE || w.kreis || w.p.length < 3) continue;
    const p = w.p.slice(), fest = p.map((q, i) => !i || i === p.length - 1 || oft.get(key(q)) > 1);
    for (let i = 1; i < p.length - 1;) {
      const a = knick(p[i - 1], p[i], p[i + 1]), sx = p[i + 1][0] - p[i - 1][0], sz = p[i + 1][1] - p[i - 1][1], ab = Math.abs(sx * (p[i][1] - p[i - 1][1]) - sz * (p[i][0] - p[i - 1][0])) / (Math.hypot(sx, sz) || 1);
      const zack = !fest[i] && Math.abs(a) > 4 && ab < .6 && [i - 1, i + 1].some(j => { if (j < 1 || j > p.length - 2 || Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) >= 15) return false; const v = knick(p[j - 1], p[j], p[j + 1]); return a * v < 0 && Math.abs(v) > 4; });
      if (zack) { p.splice(i, 1); fest.splice(i, 1); i = Math.max(1, i - 1); } else i++;
    }
    const q = [p[0]]; for (let i = 1; i < p.length - 1; i++) {
      const a = Math.abs(knick(p[i - 1], p[i], p[i + 1])), ux = p[i - 1][0] - p[i][0], uz = p[i - 1][1] - p[i][1], vx = p[i + 1][0] - p[i][0], vz = p[i + 1][1] - p[i][1], lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
      const m = fest[i] || a < 5 || a > 80 ? 0 : Math.min(lu * (fest[i - 1] ? .9 : .5), lv * (fest[i + 1] ? .9 : .5), .7 / Math.sin(a / 114.59156)); if (m < .5) { q.push(p[i]); continue; }
      const n = Math.max(2, Math.ceil(a / 9)); for (let k = 0; k <= n; k++) { const f = k / n, g = (1 - f) * (1 - f), h = f * f; q.push([p[i][0] + ux / lu * m * g + vx / lv * m * h, p[i][1] + uz / lu * m * g + vz / lv * m * h]); }
    }
    q.push(p[p.length - 1]); w.p = q;
  }
}
/** Zug auf dem Boden: Wo das Gelände darunter gekrümmt ist, liegen die Punkte dichter, sonst stäche es durch die Fahrbahn. */
function bodenzug(w, h, enden) {
  const grob = zug(w.p, null, 6, enden), Y = (p, o) => H(p.x + p.qx * o, p.z + p.qz * o); let q = grob;
  const krumm = grob.map((c, i) => { if (!i) return 0; const a = grob[i - 1]; let m = 0; for (const o of [-h, -h / 2, 0, h / 2, h]) for (const f of [.25, .5, .75]) { const x = (a.x + a.qx * o) * (1 - f) + (c.x + c.qx * o) * f, z = (a.z + a.qz * o) * (1 - f) + (c.z + c.qz * o) * f; m = Math.max(m, Math.abs(H(x, z) - Y(a, o) * (1 - f) - Y(c, o) * f)); } return m; });
  if (krumm.some(m => m > .05)) { const p = [[grob[0].x, grob[0].z]]; for (let i = 1; i < grob.length; i++) { const a = grob[i - 1], c = grob[i], n = krumm[i] > .05 ? Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / (krumm[i] > .2 ? .8 : 1.5)) : 1; for (let k = 1; k <= n; k++) p.push([a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n]); } q = zug(p, null, 6.1, enden); }
  let quer = 0; if (h > .8) for (const p of q) for (const s of [-1, 1]) quer = Math.max(quer, Math.abs(Y(p, h / 2 * s) - (Y(p, 0) + Y(p, h * s)) / 2)); q.quer = quer > .05 ? Math.max(4, Math.ceil(h * 2 / (quer > .15 ? .8 : 2.5))) : 2; return q;
}
/** Band entlang des Zugs; l und r sind die Abstände der Ränder von der Mitte. */
function band(N, idx, q, l, r, dy, f, art, ab = 0) { // ab: so viel weiter außen rechnet der Belag
  let vor = null; const nq = r - l > 2 ? q.quer || 2 : r - l > 1.2 && q.quer > 2 ? 2 : 1, teile = Array.from({ length: nq + 1 }, (_, i) => l + (r - l) * i / nq); N.art = art;
  for (const p of q) {
    N.quer = [p.qx, p.qz, p.frei ?? 1];
    const R = teile.map(d => { const x = p.x + p.qx * d, z = p.z + p.qz * d; return p.h == null ? bodenEcke(N, x, z, dy, f, d + ab, p.s) : N.ecke(x, p.h + dy, z, 0, 1, 0, f, d + ab, p.s); });
    if (vor) for (let i = 1; i < R.length; i++) idx.push(vor[i - 1], vor[i], R[i - 1], vor[i], R[i], R[i - 1]);
    vor = R;
  }
}
/** Autobahnspuren: [Zahl, linke Randlinie, rechte Randlinie, Spurbreite], Abstände von der Wegmitte. Der Standstreifen liegt rechts */
const spuren = w => { const n = w.spuren || Math.max(1, Math.round((w.b - 3) / 3.7)), spur = Math.min(3.75, (w.b - 1.9) / n), li = -w.b / 2 + 1.2; return [n, li, li + n * spur, spur]; };
/** Lage neben einer Autobahn: [Abstand nach rechts, Höhe, Richtung x, z] oder null, wenn der Punkt nicht daneben liegt */
function neben(v, x, z) { let best = null, bd = 30; for (let i = 1; i < v.p.length; i++) { const [ax, az] = v.p[i - 1], [bx, bz] = v.p[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, t = (x - ax) * ux + (z - az) * uz, q = (z - az) * ux - (x - ax) * uz; if (t > 0 && t < l && Math.abs(q) < bd) { bd = Math.abs(q); best = [q, v.h ? v.h[i - 1] + (v.h[i] - v.h[i - 1]) * t / l : H(x, z), ux, uz]; } } return best; }
/** Autobahn: durchgezogene Randlinien und Leitlinien zwischen den Spuren, 6 m lang alle 18 m. Wo eine Auffahrt einmündet, bleiben die Randlinien auf den Spuren der anderen Fahrbahn weg; im Keil dazwischen liegt eine Sperrfläche */
function autobahnLinien(N, idx, w, h, dy, art, wege) {
  const [n, li, re, spur] = spuren(w), f = zug(w.p, w.h, 3, w.enden), andere = wege.filter(v => v !== w && v.k === AUTOBAHN);
  const stadt = wege.filter(v => !v.h && (v.k === HAUPT || v.k === WOHN)), quer = (x, z) => stadt.some(v => v.p.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = v.p[i - 1], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - ax - ux * t, z - az - uz * t) < v.b / 2 + .8; })); // auf der Kreuzung am Ende der Rampe gibt es keine Randlinien
  const belegt = (x, z, y) => !w.h && quer(x, z) || andere.some(v => { const q = neben(v, x, z), m = q && spuren(v); return q && Math.abs(q[1] - y) < 3 && q[0] > m[1] && q[0] < m[2] + .22; });
  for (const o of [li, re]) { let s = []; const ab = () => { if (s.length > 1) band(N, idx, s, o - .08, o + .08, dy, WEISS, art); s = []; }; for (const p of f) if (belegt(p.x + p.qx * o, p.z + p.qz * o, p.h ?? H(p.x, p.z))) ab(); else s.push(p); ab(); }
  for (let j = 1; j < n; j++) for (let i = 3; i + 3 < f.length; i += 6) if (f[i + 1].s - f[i].s > 1.5 && (w.h || !quer(f[i + 2].x, f[i + 2].z) && !quer(f[i].x, f[i].z))) band(N, idx, f.slice(i, i + 3), li + j * spur - .07, li + j * spur + .07, dy, WEISS, art);
  const q = andere.length ? zug(w.p, w.h, .8) : f;
  for (const v of andere) for (const ende of [0, 1]) { // Rampe rechts neben einer Fahrbahn, mit der sie einen Endpunkt teilt
    const a = w.p[ende ? w.p.length - 1 : 0], b = v.p[ende ? v.p.length - 1 : 0]; const m = spuren(v); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .7) { // oder der Weg wechselt mitten im Keil (Kachelgrenze, Brückenende): dann muss er sich vom Ende her öffnen
      const [g0, g1] = [1, Math.min(14, q.length - 2)].map(i => { const p = q[ende ? q.length - 1 - i : i], u = p && neben(v, p.x + p.qx * li, p.z + p.qz * li); return u && u[2] * p.tx + u[3] * p.tz > .9 ? u[0] - m[2] : NaN; }); if (!(g0 > -4 && g1 > g0 + .15)) continue; }
    const grenze = v.b / 2 - m[2] + 1.05; let letzter = -9;
    for (let i = 0; i < q.length; i++) { const p = q[ende ? q.length - 1 - i : i], x = p.x + p.qx * li, z = p.z + p.qz * li, u = neben(v, x, z); if (!u || Math.abs(u[1] - (p.h ?? H(x, z))) > 1) continue; const g = u[0] - m[2], s = Math.abs(p.s - (ende ? q[q.length - 1].s : 0)); if (g > grenze || s > 160) break; if (g < .75 || s - letzter < 3.1) continue; letzter = s;
      const [, , ux, uz] = u, L = g - .16, spitze = -L * .42; N.art = art; N.quer = [-uz, ux, 1]; // Pfeile zeigen dem Verkehr entgegen
      const e = (quer, laengs) => { const X = x + uz * quer + ux * laengs, Z = z - ux * quer + uz * laengs, uu = u[0] - quer; return p.h == null ? bodenEcke(N, X, Z, dy + .002, WEISS, uu, s + laengs) : N.ecke(X, p.h + dy + .002, Z, 0, 1, 0, WEISS, uu, s + laengs); };
      const bein = (l, lv, rr, rv) => { const A = e(l, lv), B = e(rr, rv), C = e(l, lv + .85), D = e(rr, rv + .85); idx.push(A, B, C, B, D, C); }; bein(g - .08, 0, g / 2, spitze); bein(g / 2, spitze, .08, 0); } }
}
/** Treppe mit echten Stufen: Trittflächen in der Mitte der Schräge, auf der das Rad fährt, dazwischen Setzstufen, vorn eine helle Kante */
/** Prüfer: Liegt dieser Punkt eines Weges oder einer Treppe schon auf Fahrbahn oder Gehsteig einer Straße? In den Stadtdaten reichen sie bis zur Straßenmitte. */
function strassenPruefer(w, wege) {
  const nah = wege.filter(v => v !== w && !v.h && v.k <= ZUFAHRT && v.k !== AUTOBAHN && v.p.some((e, i) => { const [ax, az] = v.p[Math.max(0, i - 1)], r = 20 + Math.hypot(e[0] - ax, e[1] - az) / 2, x = (e[0] + ax) / 2, z = (e[1] + az) / 2; return w.p.some(o => Math.hypot(x - o[0], z - o[1]) < r); }));
  return (x, z, y) => nah.length > 0 && Math.abs(y - H(x, z)) < .2 && nah.some(v => v.p.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = v.p[i - 1], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz, f = ((x - ax) * ux + (z - az) * uz) / l2; if (!(l2 > .001) || f < 0 || f > 1) return false; /* doppelte Punkte zählen nicht, sonst läge alles auf der Straße */ const o = ((x - ax) * -uz + (z - az) * ux) / Math.sqrt(l2); return o > -v.b / 2 - v.gl + .15 && o < v.b / 2 + v.gr - .15; }));
}
/** Wegpunkte dort ergänzen, wo der Weg den Straßenraum erreicht: genau da hört seine Platte auf */
function amStrassenrand(w, pruef) {
  const p = [w.p[0]], hs = [w.h[0]]; let vor = pruef(w.p[0][0], w.p[0][1], w.h[0]);
  for (let i = 1; i < w.p.length; i++) {
    const a = w.p[i - 1], c = w.p[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(l / .5));
    for (let j = 1; j <= n; j++) { const f = j / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, y = w.h[i - 1] + (w.h[i] - w.h[i - 1]) * f, da = pruef(x, z, y); if (da !== vor && j < n) { p.push([x, z]); hs.push(y); } vor = da; }
    p.push(c); hs.push(w.h[i]);
  }
  return [p, hs];
}
function stufen(B, w, h, dy, wege) { // Wo die Treppe unten bis zur Straßenmitte eingetragen ist, enden die Stufen am Gehweg
  const aufStrasse = strassenPruefer(w, wege);
  let l = 0, dh = 0; const Y = p => H(p[0], p[1]); for (let i = 1; i < w.p.length; i++) { l += Math.hypot(w.p[i][0] - w.p[i - 1][0], w.p[i][1] - w.p[i - 1][1]); dh += Math.abs(w.h ? w.h[i] - w.h[i - 1] : Y(w.p[i]) - Y(w.p[i - 1])); }
  const q = zug(w.p, w.h, Math.min(.9, Math.max(.26, l / Math.max(1, dh / .165)))), P = (p, s, y) => [p.x + p.qx * s, y, p.z + p.qz * s], hin = [0, 1, 0]; if (!w.h) for (const p of q) p.h = H(p.x, p.z);
  // Am Hang steigt das Gras auch zur Seite an: Jede Stufe liegt so hoch, dass es auf der Bergseite nicht durchsticht, höchstens 16 cm höher
  const T = w.h ? null : q.map(p => Math.max(...[-h, -h / 2, h / 2, h].map(s => H(p.x + p.qx * s, p.z + p.qz * s)))), heb = q.map((c, i) => T && i ? Math.min(.16, Math.max(0, Math.max(T[i - 1], T[i]) + .02 - (q[i - 1].h + c.h) / 2 - dy)) : 0), hub = i => Math.max(heb[i], heb[i + 1] || 0);
  let vor = null; const flach = [E.beton, 5, 0, w.z], kante = hell('#fff', .8), stirn = hell('#fff', .72);
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], c = q[i], m = (a.h + c.h) / 2 + dy + heb[i], u = c.h - a.h; if (aufStrasse((a.x + c.x) / 2, (a.z + c.z) / 2, m - dy - heb[i])) { vor = null; continue; } B.quer = [a.qx, a.qz, 0]; B.art = flach; B.platte([P(a, -h, m), P(c, -h, m), P(c, h, m), P(a, h, m)], hin, WEISS);
    if (vor != null && Math.abs(vor - m) > .01) { const auf = m > vor ? -1 : 1; B.platte([P(a, -h, Math.min(vor, m)), P(a, h, Math.min(vor, m)), P(a, h, Math.max(vor, m)), P(a, -h, Math.max(vor, m))], [a.tx * auf, 0, a.tz * auf], stirn); }
    if (Math.abs(u) > .05) { const [v, r] = u > 0 ? [a, 1] : [c, -1], k = { ...v, x: v.x + v.tx * .05 * r, z: v.z + v.tz * .05 * r }; B.platte([P(v, -h, m + .004), P(k, -h, m + .004), P(k, h, m + .004), P(v, h, m + .004)], hin, kante); }
    for (const s of [-h, h]) { const v = Math.sign(s), n = [a.qx * v, 0, a.qz * v]; if (w.h) { B.platte([P(a, s, a.h - .1), P(c, s, c.h - .1), P(c, s, m), P(a, s, m)], n, stirn); continue; }
      const o = s + v * .15, g = p => Math.min(p.h, H(p.x + p.qx * o, p.z + p.qz * o)) - .15, ya = a.h + dy + .1 + hub(i - 1), yc = c.h + dy + .1 + hub(i); // Wange: schräge Kante neben den Stufen
      B.platte([P(a, o, g(a)), P(c, o, g(c)), P(c, o, yc), P(a, o, ya)], n, stirn); B.platte([P(a, s, ya), P(c, s, yc), P(c, o, yc), P(a, o, ya)], hin, WEISS); B.platte([P(a, s, Math.min(ya, m) - .02), P(c, s, Math.min(yc, m) - .02), P(c, s, yc), P(a, s, ya)], [-n[0], 0, -n[2]], stirn);
      for (const [p, i2, r] of [[a, i === 1, -1], [c, i === q.length - 1, 1]]) if (i2) B.platte([P(p, s, g(p)), P(p, o, g(p)), P(p, o, r < 0 ? ya : yc), P(p, s, r < 0 ? ya : yc)], [p.tx * r, 0, p.tz * r], stirn); }
    vor = m;
  }
}
function bodenEcke(N, x, z, dy, f, u, v) { const a = H(x - 6, z) - H(x + 6, z), b = H(x, z - 6) - H(x, z + 6), l = Math.hypot(a, 12, b); return N.ecke(x, H(x, z) + dy, z, a / l, 12 / l, b / l, f, u, v); }
function kappe(N, idx, p, r, dy, f, art) {
  N.art = art; N.quer = [p.qx, p.qz, 0]; const e = (x, z) => bodenEcke(N, x, z, dy, f, (x - p.x) * p.qx + (z - p.z) * p.qz, p.s + (x - p.x) * p.tx + (z - p.z) * p.tz), m = e(p.x, p.z), k = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; k.push(e(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)); }
  for (let i = 0; i < 12; i++) idx.push(m, k[(i + 1) % 12], k[i]);
}
/** Oberfläche eines Weges: [Ebene, Typ, halbe Breite, Zufall], Farbton */
function belag(k, h, z, was) {
  if (was === Rennbahn.SAND) return [[E.pfad, 0, h, z], hell('#a8988c', 1.12)]; const c = was & 7; if (was & 8) return [c === 2 && h < 3 ? [E.verbund, 5, h, z] : c === 2 || c === 3 ? [E.beton, 5, h, z] : [E.asphalt, 5, h, .5], c < 2 ? hell('#fff', .62) : WEISS]; // Radschnellweg RS1: dunkler, glatter Asphalt
  if (k <= WOHN && c < 2) return [[z < .82 || k < WOHN ? E.asphalt : E.asphalt_alt, 1, h, z], WEISS]; if (k === TREPPE) return [[E.beton, 5, h, z], WEISS]; if (k >= BAHN) return [[E.schotter, 6, h, z], WEISS];
  if (c === 1) return k === RADWEG ? [[E.asphalt, 5, h, z], WEISS] : [[E.asphalt_alt, k === ZUFAHRT ? 1 : 5, h, k === ZUFAHRT ? .9 : z], WEISS]; if (c === 3) return [[E.beton, 5, h, z], WEISS]; if (c === 4) return [[E.kopfstein, 5, h, z], WEISS];
  if (c === 5) return [[E.pfad, 0, h, z], hell('#dde2ea', 1.25)]; if (c === 6) return [[E.pfad, 0, h, z], WEISS]; if (c === 7) return [[E.beton, 5, h, z], hell('#8a6a48', 1.5)];
  if (k === RADWEG) return [[E.verbund, 5, h, z], ROT]; if (k === FUSSZONE) return [[c || z >= .5 ? E.verbund : E.kopfstein, 5, h, z], WEISS]; if (k === PFAD) return [[z < .6 ? E.pfad : E.schotter, 0, h, z], WEISS];
  if (k === ZUFAHRT && !c && z < .5) return [[E.asphalt_alt, 1, h, .9], WEISS]; return [[z < .7 || k <= ZUFAHRT ? E.verbund : E.gehweg, 5, h, z], WEISS];
}
/** Linien auf dem RS1: weiße Ränder, innen grün begleitet, in der Mitte Striche; ältere Abschnitte haben nur die weißen Ränder */
const GRUENLINIE = farbe('#1f9a6b');
function rs1Linien(N, idx, w, h, hoch) {
  if (!(w.belag & 8) || (w.belag & 7) > 1 || w.b < 2.4) return; const q = zug(w.p, w.h, 4), alt = w.belag & 16, art = [E.asphalt, 2, h, w.z]; if (q.length < 2) return;
  const linie = (a, b, f) => { for (const s of [-1, 1]) band(N, idx, q, s > 0 ? a : -b, s > 0 ? b : -a, hoch, f, art); };
  linie(h - .3, h - .1, WEISS); if (!alt) linie(h - .48, h - .3, GRUENLINIE);
  if (!alt) { const f = zug(w.p, w.h, 1.5); for (let i = 1; i + 1 < f.length; i += 3) band(N, idx, [f[i], f[i + 1]], -.05, .05, hoch, WEISS, art); }
}
/** Echte Fahrbahnmarkierungen (2h_markierungen.py): je fünf Zahlen x, z, Richtung, Länge, Art */
function markierungen(N, idx, m, X, Z, T) {
  N.art = [E.asphalt, 2, 3, .5];
  for (let i = 0; i < m.length; i += 5) {
    const x = X + m[i] / 20, z = Z + m[i + 1] / 20, w = m[i + 2] / 200, l = m[i + 3] / 10, a = m[i + 4], c = Math.cos(w), s = Math.sin(w); N.quer = [-s, c, 0];
    const e = (u, v) => bodenEcke(N, x + c * u - s * v, z + s * u + c * v, .12, WEISS, v, u), insel = T.inseln.length > 0 && Verkehrsinsel.besetzt(T, x, z, l / 2), feld = (u0, u1, h) => { const n = Math.max(1, Math.round((u1 - u0) / (insel ? .4 : 3))); let p = e(u0, -h), q = e(u0, h); for (let k = 1; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, um = u - (u1 - u0) * .5 / n, p1 = e(u, -h), q1 = e(u, h); if (!insel || !Verkehrsinsel.besetzt(T, x + c * um, z + s * um, .1)) idx.push(p, q1, p1, p, q, q1); p = p1; q = q1; } };
    const flaeche = P => { const k = P.map(([u, v]) => e(u, v)); for (let j = 2; j < k.length; j++) idx.push(k[0], k[j], k[j - 1]); };
    if (Fachwerk.striche(x, z)) continue; // Brücken mit eigenen Linien (fachwerk.js)
    if (a < 8) { const h = [.06, .125, .25][a & 3]; if (a & 4) { const n = Math.max(1, Math.round((l + .25) / .75)), g = (l + .25) / n; for (let k = 0; k < n; k++) feld(-l / 2 + k * g, -l / 2 + k * g + .5, h); } else feld(-l / 2, l / 2, h); continue; }
    const r = a & 7, ab = r & 1 ? -1.1 : .2; feld(-2.5, r & 1 ? .7 : ab + .02, .075); // Pfeil, 5 m lang: 1 geradeaus, 2 links, 4 rechts
    if (r & 1) flaeche([[.6, -.26], [2.5, 0], [.6, .26]]);
    for (const [b, t] of [[2, -1], [4, 1]]) if (r & b) { const P = t < 0 ? f => f : f => f.map(([u, v]) => [u, -v]).reverse(); flaeche(P([[ab, -.075], [ab + 1.1, -.45], [ab + 1.1, -.25], [ab, .075]])); flaeche(P([[ab + .85, -.72], [ab + 2.3, -.8], [ab + 1.25, -.05]])); }
  }
}
/** Solaranlagen (2i_solar.py): je sieben Zahlen x, z, Richtung der Traufe, Module entlang, hinauf, Höhe, Neigung; auf flachen Dächern einzeln aufgeständerte Reihen */
function solar(N, v, X, Z) {
  for (let i = 0; i < v.length; i += 7) {
    const w = v[i + 2] / 200, c = Math.cos(w), s = Math.sin(w), quer = v[i + 6] >= 100, g = (v[i + 6] % 100) * Math.PI / 180, mb = quer ? 1.66 : 1.03, mh = quer ? 1.03 : 1.66, flach = g < .12, a = flach ? .17 : g, nu = v[i + 3], nv = v[i + 4], y = v[i + 5] / 100;
    N.art = [E.beton, 9, 0, 0]; N.wand = [mb, mh, 0, 0];
    const feld = (v0, h, n) => { const P = (u, k) => { const q = v0 + k * mh * Math.cos(a); return [X + v[i] / 20 + c * u - s * q, h + k * mh * Math.sin(a), Z + v[i + 1] / 20 + s * u + c * q]; }, L = nu * mb, H = n * mh, hin = [s * Math.sin(a), Math.cos(a), -c * Math.sin(a)]; N.platte([P(0, 0), P(L, 0), P(L, n), P(0, n)], hin, WEISS, [[0, 0], [L, 0], [L, H], [0, H]]);
      if (flach) { N.art = [E.beton, 7, 0, 0]; const r = [P(0, n), P(L, n)]; N.platte([r[0], r[1], [r[1][0], h - .1, r[1][2]], [r[0][0], h - .1, r[0][2]]], [-s, 0, c], hell('#8d9499', .8)); N.art = [E.beton, 9, 0, 0]; } };
    if (flach) for (let k = 0; k < nv; k++) feld(k * mh, y + .14, 1); else feld(0, y + .09, nv);
  }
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

/** Amtliches 3D-Haus aus seinem Text (siehe text() in werkzeuge/haeuser3d.py): Wände mit Oberkante, innere Wände, Dachflächen. Höhen über NHN; ring in dm ab Kachelecke. */
function haus3d(s, X, Z) {
  let i = 0; const c1 = () => { const c = s.charCodeAt(i++); return c - (c > 92 ? 36 : 35); }, zahl = () => { if (s.charCodeAt(i) === 33) { i++; return (c1() * 91 + c1()) * 91 + c1() - 376000; } return c1() * 91 + c1() - 4140; }, nr = () => { const k = c1(); return k < 90 ? k : zahl(); };
  const y0 = zahl() / 10, dx0 = zahl() + 2500, dz0 = zahl() + 2500, D = { traufe: y0 + zahl() / 100, first: -1e9, seiten: [], innen: [], F: [], ring: [] }, V = [];
  for (let n = nr(); n > 0; n--) { const a = X + dx0 / 10 + zahl() / 100, b = Z + dz0 / 10 + zahl() / 100, h = y0 + zahl() / 100; V.push([a, h, b]); }
  for (let r = nr(); r > 0; r--) {
    const W = [], ring = []; for (let n = nr(); n > 0; n--) { const k = nr(), w = { art: k & 3, flach: k & 4 }, p = V[nr()]; w.a = [p[0], p[2]]; if (w.art !== 2) { w.P = [p]; for (let j = (k >> 3) + 1; j > 0; j--) w.P.push(V[nr()]); if (w.art === 3) w.fuss = y0 + zahl() / 100; } W.push(w); const a = (p[0] - X) * 10, b = (p[2] - Z) * 10, m = ring.length; if (!m || Math.abs(a - ring[m - 2]) + Math.abs(b - ring[m - 1]) > .5) ring.push(a, b); }
    D.ring.push(ring);
    for (const w of W) { if (w.art === 2) continue; const q = w.P[w.P.length - 1], e = w.e = [q[0], q[2]], dx = e[0] - w.a[0], dz = e[1] - w.a[1], l = w.l = Math.hypot(dx, dz); if (l < .1) continue; w.n = [-dz / l, dx / l]; w.oben = w.P.map(p => [((p[0] - w.a[0]) * dx + (p[2] - w.a[1]) * dz) / l, p[1]]); w.min = Math.min(...w.oben.map(p => p[1])); D.seiten.push(w); }
  }
  for (let n = nr(); n > 0; n--) { const P = []; for (let k = nr(); k > 0; k--) P.push(V[nr()]); D.innen.push(P); }
  for (let n = nr(); n > 0; n--) { const R = [], K = []; for (let k = nr(); k > 0; k--) { const r = [], f = []; for (let m = nr(); m > 0; m--) { const q = nr(); r.push(V[q >> 1]); f.push(q & 1); } R.push(r); K.push(f); } for (const p of R[0]) D.first = Math.max(D.first, p[1]); D.F.push([R, K]); }
  return D;
}
/** Normale eines ebenen Vielecks, Länge 1 */
function normale(P) {
  let nx = 0, ny = 0, nz = 0; const [x0, y0, z0] = P[0];
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; nx += (p[1] - q[1]) * (p[2] + q[2] - 2 * z0); ny += (p[2] - q[2]) * (p[0] + q[0] - 2 * x0); nz += (p[0] - q[0]) * (p[1] + q[1] - 2 * y0); }
  const l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l];
}
/** Dachfläche an ihren freien Kanten verlängern: Traufe 42 cm, Ortgang 20 cm, obere Kante eines Pultdachs 16 cm. Liefert neue Ringe und Kantenangaben. */
function ueberstand(R, K, n, mal) {
  const steil = Math.hypot(n[0], n[2]), [x0, y0, z0] = R[0][0], R2 = [], K2 = [];
  for (let ri = 0; ri < R.length; ri++) {
    const r = R[ri], m = r.length, t = r.map((p, i) => { const q = r[(i + 1) % m], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; });
    const d = t.map(([tx, tz], i) => { if (!K[ri][i]) return 0; const w = (tx * n[2] - tz * n[0]) / steil; return mal * (w > .5 ? .42 : w < -.5 ? .16 : .2); }), neu = [];
    for (let i = 0; i < m; i++) {
      const v = (i + m - 1) % m, [ax, az] = t[v], [bx, bz] = t[i], x = r[i][0], z = r[i][2], kreuz = ax * bz - az * bx;
      if (Math.abs(kreuz) < .12) { if (Math.abs(d[v] - d[i]) > .01) neu.push([x - az * d[v], z + ax * d[v], i, 0]); neu.push([x - bz * d[i], z + bx * d[i], i, K[ri][i]]); continue; }
      const px = x - az * d[v], pz = z + ax * d[v], s = ((x - bz * d[i] - px) * bz - (z + bx * d[i] - pz) * bx) / kreuz, vx = px + ax * s - x, vz = pz + az * s - z, g = Math.min(1, 1.1 / (Math.hypot(vx, vz) || 1)); neu.push([x + vx * g, z + vz * g, i, K[ri][i]]);
    }
    for (let i = 0; i < neu.length; i++) { const p = neu[i], q = neu[(i + 1) % neu.length]; if (p[2] !== q[2] && (q[0] - p[0]) * t[p[2]][0] + (q[1] - p[1]) * t[p[2]][1] <= 0) return [R, K.map(k => k.map(() => 0))]; } // eine Kante würde sich umkehren: ohne Überstand
    R2.push(neu.map(([x, z]) => [x, y0 - (n[0] * (x - x0) + n[2] * (z - z0)) / n[1], z])); K2.push(neu.map(p => p[3]));
  }
  return [R2, K2];
}

/** Baut eine Kachel in kleinen Schritten, damit das Bild nicht ruckelt. */
function* bauen(T, d) {
  const [kx, kz] = [T.kx, T.kz], X = kx * K, Z = kz * K, r = zufall(kx * 7919 + kz * 104729), gr = T.gruppe, cx = X + K / 2, cz = Z + K / 2;
  const welt = fl => { const p = []; for (let i = 0; i < fl.length; i += 2) p.push([X + fl[i] / 10, Z + fl[i + 1] / 10]); return p; };
  Aufzug.wege(kx, kz, d); Bahnsteige.lesen(d, X, Z); Unten.lesen(T, d, X, Z);
  Rennbahn.vor(d, X, Z);
  T.fb = d.fb;
  T.wege = d.w.map(([k, b, n, f, fl, hs, e0, e1], i) => ({ nr: i, tempo: Strassenbild.tempo(d.t && d.t[i]), rad: !!d.t && d.t[i] === 'F', enden: e0 || e1 ? [e0, e1] : null, k, b: b / 10, n: d.n[n] || '', bruecke: f & 1, einbahn: f & 2, gasse: f & 4, kreis: f & 8, belag: f >> 4 & 63, spuren: k ? 0 : f >> 10, gl: n >= 0 && (k === HAUPT || k === WOHN) && (hs || !(f >> 10 & 1)) ? 1.9 : 0, gr: n >= 0 && (k === HAUPT || k === WOHN) && (hs || !(f >> 11 & 1)) ? 1.9 : 0, // gl, gr: Breite des Gehwegs links und rechts
    // gasse: Durchfahrt, auch wenn sie genau auf der Naht zweier Häuser liegt
    p: welt(fl), h: hs ? hs.map(v => v / 10) : null, z: (r() * 64 | 0) / 64 }));
  glaetten(T.wege);
  T.fremd = (d.d || []).map(([b, k, fl, hs]) => ({ k, b: b / 10, n: '', p: welt(fl), h: hs ? hs.map(v => v / 10) : null })); // Wege der Nachbarkachel, die durch Häuser dieser Kachel führen
  // Decks verschiedener Wege, die einander fortsetzen, bekommen im Knick eine gemeinsame Schnittkante, sonst klafft außen ein Keil
  { const an = []; for (const w of T.wege) if (w.h) for (const e of [0, 1]) { const i = e ? w.p.length - 1 : 0, [x, z] = w.p[i], [x1, z1] = w.p[e ? i - 1 : 1], l = Math.hypot(x1 - x, z1 - z) || 1; an.push({ w, e, x, z, h: w.h[i], ux: (x1 - x) / l, uz: (z1 - z) / l }); }
    for (const A of an) { let g = -.5; for (const C of an) { if (C.w === A.w || Math.abs(C.x - A.x) > .15 || Math.abs(C.z - A.z) > .15 || Math.abs(C.h - A.h) > .3) continue; const c = A.ux * C.ux + A.uz * C.uz; if (c < g) { g = c; A.mit = C; } } }
    for (const A of an) { const C = A.mit; if (!C || C.mit !== A || A.w.enden?.[A.e]) continue; const v = A.e ? 1 : -1; (A.w.enden ||= [0, 0])[A.e] = Math.atan2((C.uz - A.uz) * v, (C.ux - A.ux) * v) * 1000 || 1; } }
  T.haltelinien = []; if (d.m) for (let i = 0; i < d.m.length; i += 5) if (d.m[i + 4] === 2) T.haltelinien.push([X + d.m[i] / 20, Z + d.m[i + 1] / 20, d.m[i + 2] / 200, d.m[i + 3] / 10]); if (d.hl) for (let i = 0; i < d.hl.length; i += 4) T.haltelinien.push([X + d.hl[i] / 20, Z + d.hl[i + 1] / 20, d.hl[i + 2] / 200, d.hl[i + 3] / 10, 1]); // Haltelinien, für den Verkehr; hl: errechnete Haltepunkte, wo weder Linie noch Mast steht (nicht gemalt)
  T.nummern = d.h.map(([x, z, s]) => [X + x / 10, Z + z / 10, s]); T.hausnr = [];
  T.schilder = d.s.map(([x, z, a, wa, b, wb]) => ({ x: X + x / 10, z: Z + z / 10, a: d.n[a], wa: wa / 100, b: d.n[b], wb: wb / 100 }));
  Verkehrsinsel.lesen(T, d, X, Z); Golf.lesen(T, d, X, Z); Wahrzeichen.lesen(d, X, Z); Ufer.lesen(T, X, Z); Ubahn.lesen(T, d, X, Z); Hafen.lesen(T, d, X, Z); Sport.lesen(T, d.y, X, Z); Buedchen.lesen(T, d.y, X, Z); Tanken.lesen(T, d.tk, X, Z); Maerkte.lesen(T, d.mk, d.wb, X, Z); Gaerten.lesen(T, d.y, X, Z); Parks.lesen(T, d.pk, X, Z); Friedhof.lesen(T, d.fr, X, Z, d.ft); Strassenbild.lesen(T, d.y, X, Z); Trog.lesen(T, d.e, X, Z); Baeche.lesen(T, d.ba, X, Z); Oberleitung.lesen(T, d.ol, X, Z); Gleisbett.lesen(T, d.sb, X, Z); Felder.lesen(T, d.ak, X, Z);
  T.laeden = d.l.map(([x, z, w, b, n, art, y]) => ({ x: X + x / 10, z: Z + z / 10, w: w / 100, b: b / 10, n, art, y: y / 10 }));
  const D = T.dinge = {}, ding = (n, x, y, z, w, g = 1, h = 1, neig = 0, f = 0) => (D[n] = D[n] || []).push(x, y, z, w, g, h, neig, f);
  Bruecken.umleiten(T.wege); Ruhrbruecken.ebnen(T.wege); Viadukt.ebnen(T.wege); Fachwerk.ebnen(T.wege); Fachwerk.putzen(d, X, Z); T.decks = []; T.daemme = []; T.gaenge = []; Ubahn.decks(T, X, Z); Bahnsteige.decks(T, X, Z); Hafen.decks(T, X, Z); Ufer.decks(T, X, Z); Bruecken.decks(T, X, Z); Ruhrbruecken.decks(T, X, Z); Viadukt.decks(T, X, Z); Fachwerk.decks(T, X, Z);
  const vieleck = (g, p, s) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo']((p[i] / 20 + 40) * s, (p[i + 1] / 20 + 40) * s); g.closePath(); }; // Ecken aus 2z_ecken.py
  const pfad = (g, ringe, s, o = 0) => { g.beginPath(); for (const R of ringe) { for (let i = 0; i < R.length; i += 2) g[i ? 'lineTo' : 'moveTo']((R[i] / 10 + o) * s, (R[i + 1] / 10 + o) * s); g.closePath(); } };
  const linie = (g, w, s, o = 0) => { g.beginPath(); w.p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - X + o) * s, (z - Z + o) * s)); };
  const eckig = ([x, z, hl, hq, a]) => { const c = Math.cos(a / 1000), s = Math.sin(a / 1000); return [[-hl, -hq], [hl, -hq], [hl, hq], [-hl, hq]].flatMap(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
  const drei = new Map(); for (const b of d.b) if (b[3] === 5) drei.set(b, Unten.tore(haus3d(b[4], X, Z))); yield;
  const umriss = b => b[3] === 5 ? drei.get(b).ring : b[3] === 1 || b[3] === 2 ? [eckig(b[8])] : b.slice(8);
  d.b = d.b.filter(b => b[3] !== 5 || !Wahrzeichen.baumkrone(welt(umriss(b)[0]), X, Z));
  const flaechenMalen = (g, toene, s, o) => { for (const [a, ...R] of d.f) { const f = toene[a]; if (f) { g.fillStyle = f; pfad(g, R, s, o); g.fill('evenodd'); } } };

  // Boden: zwei Mischkarten. Rest ist Rasen.
  const px = Q.boden, s1 = px / K, s2 = 512 / K, rund = g => { g.lineCap = g.lineJoin = 'round'; }, L = '#000';
  const haeuserPflastern = (g, s) => { for (const b of d.b) { pfad(g, umriss(b), s); g.lineWidth = (b[6] & 1 ? 9 : b[0] === 1 ? .8 : 1.3) * s; g.stroke(); if (b[0] === 0 && b[6] & 2) { const R = umriss(b)[0]; let x = 0, z = 0; for (let i = 0; i < R.length; i += 2) { x += R[i]; z += R[i + 1]; } x *= .2 / R.length; z *= .2 / R.length; g.beginPath(); g.moveTo(x * s, z * s); g.lineTo((x + Math.cos(b[5] / 100) * 13) * s, (z + Math.sin(b[5] / 100) * 13) * s); g.lineWidth = 1.3 * s; g.stroke(); } } };
  const k1 = leinwand(px, px, g => { rund(g); g.fillStyle = L; g.fillRect(0, 0, px, px); flaechenMalen(g, [L, L, L, '#f00', L, L, L, '#0f0', L, '#00f', '#c00', L, '#800', '#0b0', '#c00', '#f00'], s1, 0); Sport.malen(g, T, '#0b0', s1, X, Z, 0, F => F.belag > 1); g.strokeStyle = '#0b0'; haeuserPflastern(g, s1); });
  const k2 = leinwand(512, 512, g => { rund(g); g.fillStyle = L; g.fillRect(0, 0, 512, 512); flaechenMalen(g, [L, L, L, L, '#00c', L, L, L, '#0f0', L, L, '#00f', L, L, L, L], s2, 0); Felder.malen(g, T, s2); g.strokeStyle = L; haeuserPflastern(g, s2); });
  yield;
  {
    const tex = c => { const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }, n = K / HR + 1, p = [], no = [], u = [], ix = [], loch = Unten.schneiden(T, X, Z, Trog.schneiden(T, X, Z));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = X + i * HR, z = Z + j * HR, v = new THREE.Vector3(H(x - 7.5, z) - H(x + 7.5, z), 15, H(x, z - 7.5) - H(x, z + 7.5)).normalize();
      p.push(x, H(x, z), z); no.push(v.x, v.y, v.z); u.push(i / (n - 1), 1 - j / (n - 1));
      if (i && j && !loch?.weg.has((j - 1) * (n - 1) + i - 1)) { const D = j * n + i, C = D - 1, B = D - n, A = B - 1; ix.push(A, C, B, B, C, D); }
    }
    if (loch) for (let i = 0; i < loch.rest.length; i += 2) { const x = loch.rest[i], z = loch.rest[i + 1], v = new THREE.Vector3(H(x - 7.5, z) - H(x + 7.5, z), 15, H(x, z - 7.5) - H(x, z + 7.5)).normalize(); ix.push(p.length / 3); p.push(x, H(x, z), z); no.push(v.x, v.y, v.z); u.push((x - X) / K, 1 - (z - Z) / K); } // Reste der Zellen rund um einen Gleistrog
    if (loch) for (let i = 0; i < loch.dach.length; i += 3) { const [x, z, y] = [loch.dach[i], loch.dach[i + 1], loch.dach[i + 2]]; ix.push(p.length / 3); p.push(x, y, z); no.push(0, 1, 0); u.push((x - X) / K, 1 - (z - Z) / K); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const golf = Golf.abstaende(T, p); if (golf) g.setAttribute('golf', new THREE.BufferAttribute(golf, 2));
    const m = new THREE.Mesh(g, T.bodenMat = bodenMaterial(tex(k1), T.misch = tex(k2), !!golf)); m.receiveShadow = true; gr.add(m); Felder.bauen(T, gr, X, Z);
  }
  yield;

  // Bewuchs: Rot = Waldbäume, Grün = Gartenbäume, Blau = Gebüsch; danach Gras (Höhe als Helligkeit)
  const WN = 512, ws = WN / (K + 80), wc = leinwand(WN, WN), wg = wc.getContext('2d', { willReadFrequently: true });
  const frei = (stein, haus) => { wg.strokeStyle = wg.fillStyle = L; for (const w of T.wege) { linie(wg, w, ws, 40); wg.lineWidth = (w.b + (istStrasse(w.k) && w.n ? 3.8 : .2) + stein) * ws; wg.stroke(); if (haus > 4 && w.h && w.k !== AUTOBAHN && w.k < BAHN) { wg.lineWidth = (w.b + 10) * ws; for (let i = 1; i < w.p.length; i++) if (Math.max(w.h[i - 1] - H(...w.p[i - 1]), w.h[i] - H(...w.p[i])) > .6) { linie(wg, { p: [w.p[i - 1], w.p[i]] }, ws, 40); wg.stroke(); } } /* keine Kronen im Deck */ } for (const b of d.b) { pfad(wg, umriss(b), ws, 40); wg.fill(); wg.lineWidth = haus * ws; wg.stroke(); } wg.lineWidth = (.2 + stein) * ws; for (const p of [...d.fb || [], ...d.gw || []]) { vieleck(wg, p, ws); wg.fill(); wg.stroke(); } };
  rund(wg); wg.fillStyle = L; wg.fillRect(0, 0, WN, WN); flaechenMalen(wg, ['#0f0', L, L, '#f00', L, '#0f0', L, L, L, L, '#0ff', L, '#00f', L, '#40f', L], ws, 40); frei(3, 5); Baeche.malen(wg, T, L, ws, X, Z, 40, 1.4); const gruen = wg.getImageData(0, 0, WN, WN).data; yield;
  wg.fillStyle = '#707070'; wg.fillRect(0, 0, WN, WN); flaechenMalen(wg, ['#6a6a6a', '#1c1c1c', '#c0c0c0', '#2c2c2c', '#242424', '#707070', '#484848', L, L, L, '#a0a0a0', L, '#3c3c3c', L, '#2c2c2c', L], ws, 40); Felder.wuchs(wg, T, ws, 40); Sport.malen(wg, T, L, ws, X, Z, 40); Golf.malen(wg, T, L, ws, 40); Gaerten.malen(wg, T, L, ws, X, Z, 40, 'wiese'); Baeche.wuchs(wg, T, ws, X, Z, 40); frei(.4, 3.4); Trog.malen(wg, T, L, ws, X, Z, 40); Unten.malen(wg, L, ws, X, Z, 40); Gleisbett.malen(wg, T, L, ws, X, Z, 40);
  { const q = wg.getImageData(0, 0, WN, WN).data, W = T.wuchs = new Uint8Array(WN * WN); T.wuchsN = WN; for (let i = 0; i < W.length; i++) W[i] = q[i * 4]; wc.width = wc.height = 0; }
  yield;

  // Karte für Zusammenstöße: Rot = Hindernis, Grün = Wasser, Blau = befestigt (halb) oder Weg (voll), mit 40 m Rand
  const MP = 1024, ms = MP / (K + 80), mc = leinwand(MP, MP), mg = mc.getContext('2d', { willReadFrequently: true }); rund(mg);
  mg.fillStyle = L; mg.fillRect(0, 0, MP, MP); flaechenMalen(mg, [, , , , , , , '#000080', , '#0f0', , '#000080', , '#000080'], ms, 40); Sport.malen(mg, T, '#000080', ms, X, Z, 40, F => F.belag > 1);
  const zaeune = Wahrzeichen.mauern(d.z.map(([a, h, x1, z1, x2, z2, y1, y2]) => [a, h / 10, X + x1 / 10, Z + z1 / 10, X + x2 / 10, Z + z2 / 10, y1 / 10, y2 / 10]), X, Z).filter(([a, , x1, z1, x2, z2]) => a !== 1 || !Bruecken.oben((x1 + x2) / 2, (z1 + z2) / 2)); T.mauern = []; /* die Mittelwand einer Brücke gehört aufs Deck (bruecken.js) */ const bruch = zaeune.filter(z => z[0] === 9).map(z => z.slice(2, 6)), steinwand = [], segAbstand = (x, z, x1, z1, x2, z2) => { const u = x2 - x1, v = z2 - z1, f = Math.min(1, Math.max(0, ((x - x1) * u + (z - z1) * v) / (u * u + v * v || 1))); return Math.hypot(x - x1 - u * f, z - z1 - v * f); };
  mg.strokeStyle = '#f00'; mg.lineCap = 'butt'; for (const [a, , x1, z1, x2, z2, y1] of zaeune) { if (y1 && a !== 9) continue; mg.beginPath(); mg.moveTo((x1 - X + 40) * ms, (z1 - Z + 40) * ms); mg.lineTo((x2 - X + 40) * ms, (z2 - Z + 40) * ms); mg.lineWidth = (a ? .55 : .9) * ms; mg.stroke(); } mg.lineCap = 'round'; Gaerten.malen(mg, T, '#f00', ms, X, Z, 40, 'zaun'); Gaerten.malen(mg, T, '#f00', ms, X, Z, 40, 'haus');
  mg.fillStyle = '#f00'; mg.lineWidth = 1.2 * ms; for (const b of d.b) if (b[3] < 3 || b[3] === 5) { pfad(mg, umriss(b), ms, 40); mg.fill('evenodd'); mg.stroke(); } // mit Rand, damit niemand in schmalen Spalten zwischen Häusern steckt
  const tief = [], hochoben = []; for (const w of T.wege) if (w.h) for (let i = 1; i < w.p.length; i++) (Math.min(w.h[i - 1] - H(...w.p[i - 1]), w.h[i] - H(...w.p[i])) < 2.6 ? tief : hochoben).push([w, w.p[i - 1], w.p[i]]);
  const rand9 = d.r.map(([b, h, ...p]) => ({ b: b / 10, h, p: welt(p) })); // h: 0 am Boden, sonst [halbe Deckbreite, Klasse, Höhe je Punkt] in Dezimetern
  const bahnen = T.wege.flatMap(w => w.h ? w.p.slice(1).map((p, i) => [w, w.p[i], p, w.b / 2 + (istStrasse(w.k) && w.k !== AUTOBAHN && w.n ? 1.7 : w.bruecke ? .35 : .1), w.h[i], w.h[i + 1]]) : []);
  // Durchgehender Belag auf Brücken mit Gleisen in der Fahrbahn (werkzeuge/2v_belag.py): Streifen, auf denen man fährt; darauf brauchen Gleise und Wege keine eigene Platte
  const streifen = (d.bd || []).map(([x, z, h, u, v, k, b, br]) => [{ k: ZUFAHRT, b: b / 5, n: ' ', bruecke: br }, [X + x / 10, Z + z / 10], [X + u / 10, Z + v / 10], b / 10, h / 100, k / 100]); bahnen.push(...streifen);
  const aufBelag = (x, z, h) => streifen.some(([, a, b, r2, ha, hb]) => { const ux = b[0] - a[0], uz = b[1] - a[1], f = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1); return f > -.02 && f < 1.02 && Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < r2 - .1 && Math.abs(ha + (hb - ha) * f - h) < .45; });
  for (const v of rand9) if (v.h.length) { v.k = v.h[1]; for (let i = 1; i < v.p.length; i++) bahnen.push([v, v.p[i - 1], v.p[i], v.h[0] / 10, v.h[i + 1] / 10, v.h[i + 2] / 10]); } // Decks aus Nachbarkacheln, soweit sie hereinreichen
  mg.strokeStyle = '#0000e0'; for (const [w, a, b] of tief) if (w.k < BAHN) { linie(mg, { p: [a, b] }, ms, 40); mg.lineWidth = Math.max(1.8, w.b + (istStrasse(w.k) && w.k && w.n ? 2.8 : 0)) * ms; mg.stroke(); }
  mg.strokeStyle = '#00f'; for (const w of [...T.wege, ...rand9]) if (!w.h && !(w.k >= BAHN)) { linie(mg, w, ms, 40); mg.lineWidth = Math.max(1.8, w.b) * ms; mg.stroke(); }
  if (d.u) { mg.fillStyle = '#00f'; for (let i = 0; i < d.u.length; i += 8) { mg.beginPath(); for (let j = 0; j < 8; j += 2) mg.lineTo((d.u[i + j] / 20 + 40) * ms, (d.u[i + j + 1] / 20 + 40) * ms); mg.fill(); } }
  mg.fillStyle = '#00f'; for (const p of d.fb || []) { vieleck(mg, p, ms); mg.fill(); }
  if (d.i) { mg.fillStyle = '#00f'; for (const [x, z, ri, ra] of d.i) { mg.beginPath(); mg.arc((x / 20 + 40) * ms, (z / 20 + 40) * ms, ra / 10 * ms, 0, 7); if (ri) mg.arc((x / 20 + 40) * ms, (z / 20 + 40) * ms, ri / 10 * ms, 0, 7); mg.fill('evenodd'); } } // auf Kreiseln stehen weder Bäume noch Laternen im Asphalt
  mg.strokeStyle = '#f00'; mg.lineCap = 'butt'; mg.lineWidth = .55 * ms; for (const [a, , x1, z1, x2, z2, y1] of zaeune) if ((a === 5 || a === 3) && !y1) { mg.beginPath(); mg.moveTo((x1 - X + 40) * ms, (z1 - Z + 40) * ms); mg.lineTo((x2 - X + 40) * ms, (z2 - Z + 40) * ms); mg.stroke(); } // Beton- und Schallschutzwände stehen dicht neben Fahrbahn und Gehweg
  const M = T.maske = new Uint8Array(MP * MP); T.ms = ms; T.MP = MP; { const q = mg.getImageData(0, 0, MP, MP).data; for (let i = 0; i < M.length; i++) { const b = q[i * 4 + 2]; M[i] = b > 200 ? (b > 240 ? 44 : 12) : /* 8: Weg, 32: ebenerdiger Weg */ (q[i * 4] > 127 ? 1 : 0) | (q[i * 4 + 1] > 127 ? 2 : 0) | (b > 90 ? 4 : 0); } mc.width = mc.height = 0; }
  const stelle = (x, z) => ((z - Z + 40) * ms | 0) * MP + ((x - X + 40) * ms | 0), sperren = (x, z, r2 = .3) => { for (let a = -r2; a <= r2 + .01; a += .5) for (let b = -r2; b <= r2 + .01; b += .5) { const i = stelle(x + a, z + b); if (!(M[i] & 8)) M[i] = 1; } };
  for (const p of Radnetz.inKachel(kx, kz)) sperren(p.x, p.z, .05);
  for (const [x, z] of Wahrzeichen.staemme) if (x > X - 38 && x < X + K + 38 && z > Z - 38 && z < Z + K + 38) sperren(x, z, .05);
  Gaerten.reservieren(T, M, stelle); Parks.reservieren(T, M, stelle); Friedhof.reservieren(T, M, stelle); Trog.reservieren(T, M, stelle); Unten.reservieren(T, M, stelle, X, Z);
  yield;

  for (const [w, [ax, az], [bx, bz]] of [...hochoben, ...tief]) { // 16: hier liegt eine Rampe oder Brücke darüber
    const l = Math.hypot(bx - ax, bz - az), qx = -(bz - az) / (l || 1), qz = (bx - ax) / (l || 1), h = w.b / 2 + (w.n ? 1.7 : .35) + .4; for (let s = 0; s <= l; s += .5) for (let q = -h; q <= h; q += .5) { const x = ax + (bx - ax) * s / (l || 1) + qx * q, z = az + (bz - az) * s / (l || 1) + qz * q; if (x > X - 39 && x < X + K + 39 && z > Z - 39 && z < Z + K + 39) M[stelle(x, z)] |= 16; }
  }

  /** Standhöhe für Laternen, Ampeln, Masten und Schilder: am Rand eines Decks obenauf statt darunter; null, wenn sie mitten durch eine Fahrbahn ragen würden */
  const standhoehe = (x, z, hoch) => { const g = H(x, z); if (!(M[stelle(x, z)] & 16)) return g; let y = g, neben = 0; for (const [v, a, b, r2, ha, hb] of bahnen) { const ux = b[0] - a[0], uz = b[1] - a[1], f = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), d = Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f), h = ha + (hb - ha) * f; if (f < 0 || f > 1 || d > r2 + 1.2 || h < g + .1 || h - g > hoch + .8) continue; if (d > r2) { if (h > g + 1 && neben && neben !== v) return null; neben = v; continue; } if (v.k >= BAHN || d < v.b / 2 - .1) return null; y = Math.max(y, h + .08); } return y; }; // neben: im Spalt zwischen zwei Decks
  for (const s of T.schilder) s.y = standhoehe(s.x, s.z, 2.7) ?? undefined;

  // Stämme gehen vor: geparkte Autos und erdachte Laternen weichen ihnen aus (64: Stamm)
  const vermessen = typeof d.g[0] === 'string', baeume = vermessen ? baeumeLesen(d.g, X, Z, zufall(kx * 31 + kz * 977)).map(b => d.pw ? Parks.ausweichen(b, M, stelle) : b).filter(([x, z]) => !(M[stelle(x, z)] & 26) && !Rennbahn.besetzt(x, z) && !Sport.besetzt(T, x, z) && !Buedchen.besetzt(T, x, z) && !Tanken.besetzt(T, x, z) && !Wahrzeichen.besetzt(x, z) && !Maerkte.besetzt(T, x, z) && !Strassenbild.besetzt(T, x, z) && !Baeche.besetzt(T, x, z)) : [];
  for (const [x, z, art] of baeume) if (art !== 4) { sperren(x, z, .05); M[stelle(x, z)] |= 64; }
  const stammDort = (x, z, c, t) => { for (let u = -2.4; u <= 2.41; u += .48) for (let k = -1; k <= 1.01; k += .5) if (M[stelle(x + c * u + t * k, z - t * u + c * k)] & 64) return true; return false; };
  yield;

  // Kreuzungen und Querungen suchen, dann Autos, Laternen, Ampeln und Bänke aufstellen
  const knoten = new Map(), kreuz = []; for (const w of T.wege) if (w.k < BAHN && !w.h) w.p.forEach(([x, z], i) => { const s = Math.round(x * 2) + ',' + Math.round(z * 2), e = knoten.get(s) || [x, z, 0, 0]; e[2] += i && i < w.p.length - 1 ? 2 : 1; if (w.k <= ZUFAHRT) e[3] = Math.max(e[3], w.b); knoten.set(s, e); });
  for (const e of knoten.values()) if (e[2] > 2) kreuz.push(e); const nahKreuz = (x, z, a) => { for (const e of kreuz) if ((e[0] - x) ** 2 + (e[1] - z) ** 2 < a * a) return true; return false; };
  const strecken = []; [...T.wege, ...rand9].forEach((w, n) => { for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], ux = w.p[i][0] - ax, uz = w.p[i][1] - az; strecken.push([ax, az, ux, uz, ux * ux + uz * uz || 1, Math.max(1.8, w.b) / 2 + 1.05, n]); } });
  const aufWeg = (x, z, c, s, eigen) => strecken.some(([ax, az, ux, uz, l2, b, n]) => { if (n === eigen || Math.abs(x - ax) > Math.abs(ux) + b + 3 || Math.abs(z - az) > Math.abs(uz) + b + 3) return false; for (const t of [-1.9, -.9, 0, .9, 1.9]) { const px = x + c * t - ax, pz = z + s * t - az, f = Math.min(1, Math.max(0, (px * ux + pz * uz) / l2)); if ((px - ux * f) ** 2 + (pz - uz * f) ** 2 < b * b) return true; } return false; });
  // Mülleimer an Straßen, in Fußgängerzonen und auf gepflasterten Plätzen; in Parks und an Waldwegen einfache Körbe
  const imRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const inStadt = (x, z) => T.wege.some(w => (w.k <= WOHN || w.k === FUSSZONE) && w.n && w.p.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = w.p[i - 1], ux = bx - ax, uz = bz - az, f = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - ax - ux * f, z - az - uz * f) < w.b / 2 + 5; })) || d.f.some(([a, r]) => a === F_PFLASTER && imRing((x - X) * 10, (z - Z) * 10, r));
  const quer = [], osmL = [], haltL = []; for (const [a, x0, z0, w0, e, ...nr] of d.o) {
    const x = X + x0 / 10, z = Z + z0 / 10, w = w0 / 100, y = Ubahn.hoch(x, z) ?? Steige.hoch(x, z) ?? (a === 'b' ? H(x, z) : standhoehe(x, z, a === 'l' ? 5.6 : 3.2)); if (a === 'z' || a === 'f') { quer.push([a, x, z, w, e / 10]); if (a === 'z') (T.zebras ||= []).push({ x, z, c: Math.cos(w), s: Math.sin(w), h: e / 20 }); continue; } if (y == null) continue;
    if (a === 'l') { osmL.push([x, z]); ding('laterne', x, y, z, -w); sperren(x, z, .05); } else if (a === 'a') { ding('ampel', x, y, z, -w, 1, e === 1 ? 1.01 : e === 2 ? .99 : 1); /* Schaltgruppe steckt in der Höhe, die Lampen lesen sie dort ab */ if (nr[0]) ding('ampelarm', x, y, z, -w, 1, e === 1 ? 1.01 : e === 2 ? .99 : 1); sperren(x, z, .05); }
    else if (a === 'h') { ding('halt', x, y, z, -w); sperren(x, z, .05); haltL.push([x, z]); if (nr.length) (T.halte ||= []).push([nr, x, y, z, w]); if (e) { const v = e === 2 ? -3.2 : 3.2, hx = x - Math.cos(w) * 1.6 - Math.sin(w) * v, hz = z - Math.sin(w) * 1.6 + Math.cos(w) * v; // e: 1 Unterstand vor, 2 hinter dem Mast
      if (![-1.8, 0, 1.8].some(i => M[stelle(hx - Math.sin(w) * i, hz + Math.cos(w) * i)] & 25)) { ding('haus', hx, H(hx, hz), hz, -w + Math.PI / 2); for (let i = -1.8; i <= 1.8; i += .6) sperren(hx - Math.sin(w) * i - Math.cos(w) * .5, hz + Math.cos(w) * i - Math.sin(w) * .5, .05); } } }
    else if (a === 'b') { const c = Math.cos(w), s = Math.sin(w); ding(e === 1 ? 'bankplatte' : 'bank', x, e ? Math.min(y, H(x + c * .6, z + s * .6)) + .1 : y, z, -w); for (const u of [-.6, 0, .6]) sperren(x - s * u, z + c * u, .05); } // e: 1 im Grünen auf einer Platte, 2 auf dem Gehsteig
    else { const meg = a === 'p' && inStadt(x, z); ding(meg ? 'meg' : { p: 'korb', d: 'post' }[a], x, y, z, -w); sperren(x, z, meg ? .3 : .05); }
  }
  if (d.bs) Bahnschutz.stellen(T, d.bs, X, Z, ding, sperren, (x, z, art) => art ? standhoehe(x, z, 3.2) ?? H(x, z) : H(x, z), (x, z) => (M[stelle(x, z)] & 25) === 1 || untergrund(x, z) === 'haus');
  const r0 = r; // Auf Straßen mit Stützmauer oder flacher Rampe stehen sie auf der Fahrbahn; dort zählen die Ecken aller Wege, nicht nur der ebenerdigen
  const ecken = new Map(), rh = zufall(kx * 131 + kz * 7717); for (const w of T.wege) if (w.k < BAHN) w.p.forEach(([x, z], i) => { const s = Math.round(x * 2) + ',' + Math.round(z * 2), e = ecken.get(s) || [x, z, 0]; e[2] += i && i < w.p.length - 1 ? 2 : 1; ecken.set(s, e); });
  const nahEcke = (x, z, a) => { for (const e of ecken.values()) if (e[2] > 2 && (e[0] - x) ** 2 + (e[1] - z) ** 2 < a * a) return true; return false; };
  for (const [nr, w] of T.wege.entries()) {
    if (w.h && (w.bruecke || w.k === FUSSZONE) || w.k !== FUSSZONE && (!w.n || w.k !== HAUPT && w.k !== WOHN)) continue;
    const r = w.h ? rh : r0, q = zug(w.p, w.h, 6.2), lang = q.length ? q[q.length - 1].s : 0; let seite = r() < .5 ? 1 : -1, lam = 12;
    for (const [i, p] of q.entries()) {
      if (w.h) { const hoch = p.h - H(p.x, p.z); if (hoch > 2.3 || hoch < -.3) continue; }
      if (w.h && p.s > lam) { const o = -seite * (w.b / 2 + 1.5), x = p.x + p.qx * o, z = p.z + p.qz * o, y = standhoehe(x, z, 5.6); if (y != null && Math.abs(y - p.h) < .3 && !(M[stelle(x, z)] & 33) && !nahEcke(x, z, 7) && !Radnetz.verdeckt(x, z)) { seite = -seite; lam = p.s + 30; if (!osmL.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < 600)) { ding('laterne', x, y, z, Math.atan2(p.qz * seite, -p.qx * seite)); sperren(x, z, .05); } } }
      else if (p.s > lam) { const steig = seite > 0 ? w.gl : w.gr; if (!steig && !T.nummern.some(n => (n[0] - p.x) ** 2 + (n[1] - p.z) ** 2 < 900)) { seite = -seite; lam = p.s + 6; continue; } const o = -seite * (w.b / 2 + (steig ? 1.55 : .6)), x = p.x + p.qx * o, z = p.z + p.qz * o; if (!(M[stelle(x, z)] & 25) && !Radnetz.verdeckt(x, z)) { seite = -seite; lam = p.s + 30; if (!osmL.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < 600)) { ding('laterne', x, H(x, z), z, Math.atan2(p.qz * seite, -p.qx * seite)); sperren(x, z, .05); } } }
      if (w.k !== WOHN || w.b < 4.5 || p.s < 9 || p.s > lang - 9) continue;
      for (const s of [1, -1]) {
        if (r() > .42 || !(s < 0 ? w.gl : w.gr)) continue; const o = s * (w.b >= 7 ? w.b / 2 - 1.05 : w.b / 2 + .2), x = p.x + p.qx * o, z = p.z + p.qz * o;
        if ((w.h ? nahEcke : nahKreuz)(x, z, 9) || quer.some(e => (e[1] - x) ** 2 + (e[2] - z) ** 2 < 90) || M[stelle(x + p.qx * s, z + p.qz * s)] & (w.h ? 1 : 17) || x - X < 3 || z - Z < 3 || X + K - x < 3 || Z + K - z < 3 || aufWeg(x, z, p.tx, p.tz, nr)) continue;
        if (haltL.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < 300) || Verkehrsinsel.besetzt(T, x, z, 5) || Fahrplan.busweg(p.x, p.z) && (s < 0 || w.b < 12)) continue; // Linienbusse brauchen Platz
        const a = Math.atan2(-p.tz, p.tx) + (s > 0 ? 0 : Math.PI), c = Math.cos(a), t = Math.sin(a), art = r(); if (stammDort(x, z, c, t)) continue; let v, h; if (w.h) { const e = q[Math.max(0, i - 1)], g = q[Math.min(q.length - 1, i + 1)], n = (g.h - e.h) / Math.max(1, g.s - e.s) * 1.3 * s; if (Math.abs(n) > .16) continue; v = p.h + n; h = p.h - n; } else { v = H(x + c * 1.3, z - t * 1.3); h = H(x - c * 1.3, z + t * 1.3); }
        ding('auto' + (art < .45 ? 0 : art < .9 ? 1 : 2), x, (v + h) / 2 + .1, z, a + (r() - .5) * .03, 1, 1, Math.atan2(v - h, 2.6), r() * 12 | 0);
        for (let u = -1.9; u <= 1.91; u += .4) for (let k = -.7; k <= .71; k += .35) M[stelle(x + c * u + t * k, z - t * u + c * k)] = 1;
      }
    }
  }
  // Autos auf Parkplätzen (parkplatz.js)
  if (d.pr) Parkplatz.autos(d.pr, X, Z, zufall(kx * 257 + kz * 6151), (x, z, c, s) => { if (Festplatz.raum(x, z)) return false; for (const u of [-2, -1, 0, 1, 2]) for (const k of [-.75, 0, .75]) if (M[stelle(x + c * u - s * k, z + s * u + c * k)] & 89) return false; return true; }, (x, z, a, art, farbe) => {
    const c = Math.cos(a), t = Math.sin(a), v = H(x + c * 1.3, z - t * 1.3), h = H(x - c * 1.3, z + t * 1.3); ding('auto' + art, x, (v + h) / 2 + .1, z, a, 1, 1, Math.atan2(v - h, 2.6), farbe);
    for (let u = -1.9; u <= 1.91; u += .4) for (let k = -.7; k <= .71; k += .35) M[stelle(x + c * u + t * k, z - t * u + c * k)] = 1;
  });
  yield;

  // Straßen am Boden, in Schichten übereinander
  const N = new Netz(), S = Array.from({ length: 8 }, () => []), B = new Netz(), G = new Netz(), Y = new Netz(); let zahl = 0;
  const aufFahrbahn = (x, z, h) => bahnen.some(([v, a, b, , ha, hb]) => { if (v.k > FUSSZONE || v.k === TREPPE) return false; const ux = b[0] - a[0], uz = b[1] - a[1], f = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1); return f > -.02 && f < 1.02 && Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < v.b / 2 + (istStrasse(v.k) && v.n ? .6 : -.35) && Math.abs(ha + (hb - ha) * f - h) < .45; });
  const platten = bahnen.filter(([v, a, b, , ha, hb]) => v.k !== TRAM || !(aufFahrbahn(...a, ha) && aufFahrbahn(...b, hb))); // Gleise auf einer Fahrbahn haben keine eigene Platte
  let nahe = platten; const innen = (w, x, z, h, luft = .9, hoehe = 1.2, tiefer = hoehe) => nahe.some(([v, a, b, r2, ha, hb]) => { if (v === w || luft <= 0 && v.k === BAHN && w.k !== BAHN || Math.min(ha, hb) > h + hoehe || Math.max(ha, hb) < h - tiefer) return false; const ux = b[0] - a[0], uz = b[1] - a[1], f = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), y = ha + (hb - ha) * f; return f > -.05 && f < 1.05 && y < h + hoehe && y > h - tiefer && Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < r2 + luft; });
  /** Liegt hier ein anderes Deck in gleicher Höhe? Anders als innen() ohne Zugabe an dessen Enden, damit das Geländer am Übergang zweier Wege nicht abreißt */
  const deckBei = (w, x, z, h, luft) => nahe.some(([v, a, b, r2, ha, hb]) => { if (v === w || v.k === BAHN && w.k !== BAHN || Math.min(ha, hb) > h + .85 || Math.max(ha, hb) < h - .85) return false; const ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz) || 1, f = ((x - a[0]) * ux + (z - a[1]) * uz) / (l * l), y = ha + (hb - ha) * f; return f * l > -.02 && (f - 1) * l < .02 && Math.abs(y - h) < .85 && Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f) < r2 + luft; });
  const rand = p => { const a = p.x - X, b = p.z - Z; return a < .1 || b < .1 || a > K - .1 || b > K - .1; };
  /** Geht der Weg hier fast geradeaus auf einer Rampe weiter? Dann bekommt er kein rundes Ende, das über deren Fahrbahn läge */
  const glatt = (w, p) => { const l = T.wege.filter(v => v !== w && v.k <= ZUFAHRT && [v.p[0], v.p[v.p.length - 1]].some(e => Math.abs(e[0] - p.x) + Math.abs(e[1] - p.z) < .6)); if (l.length !== 1 || !l[0].h) return false; const arm = v => { const vorn = Math.abs(v.p[0][0] - p.x) + Math.abs(v.p[0][1] - p.z) < .6, [a, b] = vorn ? [v.p[0], v.p[1]] : [v.p[v.p.length - 1], v.p[v.p.length - 2]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, [ax, az] = arm(w), [bx, bz] = arm(l[0]); return ax * bx + az * bz < -.95; };
  const gitter = (P, Q2, y0, y1, s0, s1, art, f) => { for (const t of [1, -1]) { Y.art = [E.beton, 8, 0, art]; Y.wand = [s1 - s0, y1 - y0, 0, 0]; const hin = [(Q2[2] - P[2]) * t, 0, (P[0] - Q2[0]) * t]; Y.platte([[P[0], P[1] + y0, P[2]], [Q2[0], Q2[1] + y0, Q2[2]], [Q2[0], Q2[1] + y1, Q2[2]], [P[0], P[1] + y1, P[2]]], hin, f, [[s0, 0], [s1, 0], [s1, y1 - y0], [s0, y1 - y0]]); } };
  Gleisbett.bauen(T, N, S[0]);
  /** Handlauf neben einer Treppe: Pfosten und ein runder Holm, von Punkt zu Punkt; frei(p) sagt, ob dort Platz ist */
  const handlauf = (q, s, frei) => { const v = Math.sign(s), P = (p, y, k = 0) => [p.x + p.qx * (s + v * k), y, p.z + p.qz * (s + v * k)], geht = q.map(frei); G.art = [E.beton, 7, -1, 0];
    for (let i = 0, j; i < q.length; i = j + 1) { j = i; if (!geht[i]) continue; while (j + 1 < q.length && geht[j + 1]) j++; if (q[j].s - q[i].s < 1.2) continue;
      for (let k = i; k <= j; k++) { const p = q[k], u = p.h - .1, o = p.h + 1; for (const t of [1, -1]) { G.platte([P(p, u, -.022), P(p, u, .022), P(p, o, .022), P(p, o, -.022)], [p.tx * t, 0, p.tz * t], STAHL); const e = r => [p.x + p.qx * s + p.tx * r, 0, p.z + p.qz * s + p.tz * r], [x0, , z0] = e(-.022), [x1, , z1] = e(.022); G.platte([[x0, u, z0], [x1, u, z1], [x1, o, z1], [x0, o, z0]], [p.qx * t, 0, p.qz * t], STAHL); }
        if (k === j) break; const c = q[k + 1], hin = [p.qx * v, 0, p.qz * v]; for (const [y, d] of [[.97, .03], [.5, .018]]) { for (const t of [1, -1]) G.platte([P(p, p.h + y - d, d * t), P(c, c.h + y - d, d * t), P(c, c.h + y + d, d * t), P(p, p.h + y + d, d * t)], [hin[0] * t, 0, hin[2] * t], STAHL); G.platte([P(p, p.h + y + d, -d), P(c, c.h + y + d, -d), P(c, c.h + y + d, d), P(p, p.h + y + d, d)], [0, 1, 0], STAHL); } } } };
  /** Vieleck auf dem Boden, in Dreiecke geteilt, bis es dem Gelände folgt */
  const stueck = (p, s, y, art, f = WEISS) => {
    const R = []; for (let i = 0; i < p.length; i += 2) R.push(new THREE.Vector2(p[i] / 20, p[i + 1] / 20)); N.art = art; N.quer = [1, 0, 0]; const da = new Map(), ecke = q => { const k = q.x.toFixed(2) + ',' + q.y.toFixed(2); let e = da.get(k); if (e === undefined) da.set(k, e = bodenEcke(N, X + q.x, Z + q.y, y, f, q.x, -q.y)); return e; };
    const teilen = (a, b, c, n) => { const l = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], m = Math.max(...l), y3 = (a, b) => H(X + (a.x + b.x) / 2, Z + (a.y + b.y) / 2) - (H(X + a.x, Z + a.y) + H(X + b.x, Z + b.y)) / 2; if (n > 9 || m < 4 && (m < .9 || Math.max(y3(a, b), y3(b, c), y3(c, a)) < .035)) { const v = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); s.push(ecke(a), ecke(v > 0 ? c : b), ecke(v > 0 ? b : c)); return; } if (l[1] === m) [a, b, c] = [b, c, a]; else if (l[2] === m) [a, b, c] = [c, a, b]; const h = a.clone().lerp(b, .5); teilen(a, h, c, n + 1); teilen(h, b, c, n + 1); };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(R, [])) teilen(R[a], R[b], R[c], 0);
  };
  // Ausgerundete Straßenecken mit Bordstein und Gehweg dahinter (2z_ecken.py)
  for (const p of d.gw || []) stueck(p, S[0], .1, [E.gehweg, 5, 3, .5]);
  for (const p of d.mi || []) stueck(p, S[0], .1, [E.verbund, 5, 3, .5], ROT); // gepflasterte Mittelstreifen (2y_mittelstreifen.py)
  const eckenMalen = () => { for (const p of d.fb || []) stueck(p, S[5], .113, [E.asphalt, 1, 3, .5]); // nach den Fahrbahnen: deckt deren alte Rinne zu
    for (const p of d.fk || []) { const u = []; for (let i = 0; i < p.length; i += 2) u.push([X + p[i] / 20, Z + p[i + 1] / 20]); const q = bodenzug({ p: u }, .3); if (q.length < 2) continue; band(N, S[1], q, -.14, .05, .1, WEISS, [E.beton, 3, .14, .5]); for (const v of q) v.frei = nahKreuz(v.x, v.z, 9) ? 0 : 1; if (q.some(v => v.frei)) band(N, S[5], q, 0, .5, .116, WEISS, [E.asphalt, 1, 3, .5], -3); } };
  const arme = new Map(); for (const w of T.wege) if (w.k <= WOHN && !w.h) w.p.forEach(([x, z], i) => { const s = Math.round(x * 2) + ',' + Math.round(z * 2); arme.set(s, (arme.get(s) || 0) + (i && i < w.p.length - 1 ? 2 : 1)); }); const zweig = p => (arme.get(Math.round(p.x * 2) + ',' + Math.round(p.z * 2)) || 0) > 2; // an Kreuzungen kein rundes Gehwegende: es ragte über die andere Fahrbahn hinaus
  const ecke2 = [...d.fb || [], ...d.gz || []].map(p => { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); e = Math.max(e, p[i + 1]); } return [p, a, b, c, e]; });
  /** Gehweg und Bordstein enden am Rand der Querstraße, sonst drückten sie sich auf unebenem Boden durch den Asphalt: die Abschnitte je Seite, null ohne Unterbrechung */
  const laeufe = (w, q, h) => {
    if (!q.some(p => p.frei === 0)) return null; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of q) { x0 = Math.min(x0, p.x - h - 2); x1 = Math.max(x1, p.x + h + 2); z0 = Math.min(z0, p.z - h - 2); z1 = Math.max(z1, p.z + h + 2); }
    const nah = [], fb = ecke2.filter(([, a, b, c, e]) => X + a / 20 < x1 && X + c / 20 > x0 && Z + b / 20 < z1 && Z + e / 20 > z0); for (const v of T.wege) if (v !== w && v.k <= WOHN && !v.h) for (let i = 1, r = v.b / 2 - .15; i < v.p.length; i++) { const [ax, az] = v.p[i - 1], [bx, bz] = v.p[i]; if (Math.min(ax, bx) - r < x1 && Math.max(ax, bx) + r > x0 && Math.min(az, bz) - r < z1 && Math.max(az, bz) + r > z0) nah.push([ax, az, bx - ax, bz - az, r * r]); }
    const drin = (x, z) => nah.some(([ax, az, ux, uz, r]) => { const l = Math.hypot(ux, uz) || 1, t = ((x - ax) * ux + (z - az) * uz) / (l * l), zu = 1.2 / l; return t >= -zu && t <= 1 + zu && (x - ax - ux * t) ** 2 + (z - az - uz * t) ** 2 < r; }) || fb.some(([p, a, b, c, e]) => { const u = (x - X) * 20, v = (z - Z) * 20; if (u < a || u > c || v < b || v > e) return false; let o = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > v !== p[j + 1] > v && u < (p[j] - p[i]) * (v - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; });
    const zu = (p, s) => { if (p.frei !== 0) return 0; let n = 0; for (const o of [.05, .95, 1.85]) n += drin(p.x + p.qx * s * (h + o), p.z + p.qz * s * (h + o)); const x = p.x + p.qx * s * (h + .95) - X, z = p.z + p.qz * s * (h + .95) - Z; return n === 3 ? 2 : n && (x < 0 || z < 0 || x > K || z > K) ? 1 : 0; }, /* 2: ganz im Asphalt, 1: halb und jenseits des Kachelrands, dort liegt er tiefer */ zwischen = (a, b, t) => { const o = { frei: 0 }; for (const k of ['x', 'z', 'qx', 'qz', 's']) o[k] = a[k] + (b[k] - a[k]) * t; return o; }, aus = {}; let weg = false;
    for (const s of [-1, 1]) { const l = aus[s] = []; let u = [], vor = null, war = 2; const fertig = () => { if (u.length > 1) { u.quer = q.quer; u.tief = war; l.push(u); } u = []; };
      for (const p of q) { const n = vor ? Math.max(1, Math.ceil(Math.hypot(p.x - vor.x, p.z - vor.z) / .75)) : 1; for (let k = 1; k <= n; k++) { const c = k < n ? zwischen(vor, p, k / n) : p, z = (vor && (vor.frei === 0 || p.frei === 0) || p.frei === 0) ? zu(k < n ? c : { ...p, frei: 0 }, s) : 0; if (z !== war) { let m = c; if (vor) { let a = (k - 1) / n, b = k / n; for (let i = 0; i < 4; i++) { const t = (a + b) / 2; if (zu(zwischen(vor, p, t), s) === z) b = t; else a = t; } m = zwischen(vor, p, z ? b : a); } if (z) weg = true; if (war < 2) { u.push(m); fertig(); } if (z < 2) u.push(m); } if (z < 2 && k === n && u[u.length - 1] !== p) u.push(p); war = z; } vor = p; } fertig(); }
    return weg ? aus : null;
  };
  for (const w of T.wege) {
    const h = w.b / 2, steig = w.gl || w.gr, [art, ton] = belag(w.k, h, w.z, w.belag), geh = [w.z < .75 ? E.gehweg : E.verbund, 5, h + 1.9, w.z], ST = [E.beton, 4, 0, 0];
    if (!w.h) {
      const q = bodenzug(w, h + (steig ? 1.9 : 0), w.enden); if (q.length < 2) continue; const enden = [q[0], q[q.length - 1]].filter(p => !rand(p) && !glatt(w, p)); for (const p of q) p.frei = nahKreuz(p.x, p.z, h + 5.5) ? 0 : 1;
      if (steig) { const l = laeufe(w, q, h), kante = [E.beton, 3, h + .14, w.z]; if (!l) band(N, S[0], q, -h - w.gl, h + w.gr, .1, WEISS, geh); if (w.gl && w.gr) enden.forEach(p => zweig(p) || kappe(N, S[0], p, h + 1.9, .1, WEISS, geh));
        for (const s of [-1, 1]) if (s < 0 ? w.gl : w.gr) for (const u of l ? l[s] : [q]) { const dy = u.tief ? .085 : .1; if (l) band(N, S[0], u, s > 0 ? h - .1 : -h - 1.9, s > 0 ? h + 1.9 : .1 - h, dy, WEISS, geh); band(N, S[1], u, s > 0 ? h - .05 : -h - .14, s > 0 ? h + .14 : -h + .05, dy, WEISS, kante); } }
      if ((w.belag & 25) === 25 && w.b < 6) band(N, S[1], q, -h - 1, h + 1, .1, hell('#fff', .62), [E.schotter, 5, h + 1, w.z]); // alter Abschnitt des RS1: Schotterstreifen neben der Fahrbahn
      if (w.k === TREPPE) { stufen(B, w, h, .11, T.wege); const f = zug(w.p, null, 1.6); for (const p of f) p.h = H(p.x, p.z) + .1; const hs = f.map(p => p.h);
        if (Math.max(...hs) - Math.min(...hs) > .75) { const str = strassenPruefer(w, T.wege); for (const s of [-1, 1]) handlauf(f, s * (h + .075), p => !str(p.x, p.z, p.h - .1) && ![.35, .8].some(o => M[stelle(p.x + p.qx * s * (h + o), p.z + p.qz * s * (h + o))] & 24) && !deckBei(w, p.x + p.qx * s * (h + .3), p.z + p.qz * s * (h + .3), p.h, 0)); } } else if (w.k !== TRAM) { const s = S[w.k === ZUFAHRT ? 3 : w.k === WOHN ? 4 : w.k <= HAUPT ? 5 : 2]; band(N, s, q, -h, h, .11, ton, art); if (w.k !== BAHN) enden.forEach(p => { let t = 0; for (const v of T.wege) if (v.k === TREPPE) for (const [e, f] of [[v.p[0], v.p[1]], [v.p[v.p.length - 1], v.p[v.p.length - 2]]]) if (Math.abs(e[0] - p.x) + Math.abs(e[1] - p.z) < .3) t = Math.abs((f[0] - e[0]) * p.tx + (f[1] - e[1]) * p.tz) > .9 * Math.hypot(f[0] - e[0], f[1] - e[1]) ? 2 : t || 1; if (t < 2) kappe(N, s, p, h, t ? .065 : .11, ton, art); }); } // vor einer Treppe schaut das runde Wegende nicht aus den Stufen
      if (w.k >= BAHN) for (const o of [-.72, .72]) band(N, S[7], q, o - .035, o + .035, .13, WEISS, ST);
      const M2 = [E.asphalt, 2, h, w.z];
      if (w.k === AUTOBAHN) autobahnLinien(N, S[6], w, h, .12, M2, T.wege); else if (w.k === HAUPT && w.b >= 6) {
        const f = zug(w.p, null, 3), l = f[f.length - 1].s; if (!(w.belag & 32)) for (let i = 3; i + 4 < f.length; i += 3) if (f[i + 1].s - f[i].s > 2 && f[i].s < l - 9 && !nahKreuz(f[i].x, f[i].z, 10)) band(N, S[6], [f[i], f[i + 1]], -.06, .06, .12, WEISS, M2);
      }
      rs1Linien(N, S[6], w, h, .12);
    } else {
      // Brücken und Rampen
      const aufStrasse = w.k === FUSS || w.k === RADWEG || w.k === TREPPE ? strassenPruefer(w, T.wege) : null, [wp, wh] = aufStrasse ? amStrassenrand(w, aufStrasse) : [w.p, w.h];
      const q = zug(wp, wh, 6, w.enden), lose = [w.p[0], w.p[w.p.length - 1]].map(p => !T.wege.some(v => v !== w && v.p.some(e => Math.abs(e[0] - p[0]) + Math.abs(e[1] - p[1]) < .3))), g = steig ? 1.7 : w.bruecke ? .35 : .1, b = h + g, SEIT = [E.beton, 0, 0, 0], dick = w.bruecke ? deckDicke(w, T.wege) : 0;
      // Gleise auf einer angehobenen Fahrbahn brauchen keine eigene Platte
      const nr = d.bs ? d.bs.findIndex((v, i) => !(i % 2) && v === w.nr) : -1, ohneRand = nr < 0 ? 0 : d.bs[nr + 1];
      const drauf = q.map(p => (w.k === FUSS || w.k === RADWEG) && (streifen.length > 0 && aufBelag(p.x, p.z, p.h)) || aufStrasse && aufStrasse(p.x, p.z, p.h) || w.k === TRAM && (p.h - H(p.x, p.z) < .45 && M[stelle(p.x, p.z)] & 8 || Ruhrbruecken.gepflastert(p.x, p.z) || aufFahrbahn(p.x, p.z, p.h))), ohne = i => drauf[i - 1] && drauf[i];
      for (let i = 1, j; i < q.length; i = j) { j = i + 1; while (j < q.length && ohne(j) === ohne(i)) j++; if (!ohne(i)) band(B, B.i, q.slice(i - 1, j), ohneRand & 1 ? -h : -b, ohneRand & 2 ? h : b, w.k === TREPPE ? -.02 : .08, WEISS, steig ? geh : [E.beton, 5, 0, w.z]); }
      if (w.k === TREPPE) { stufen(B, w, h, .12, T.wege); for (let i = 1, j; i < q.length; i = j) { j = i + 1; while (j < q.length && ohne(j) === ohne(i)) j++; if (!ohne(i)) for (const s of [-1, 1]) band(B, B.i, q.slice(i - 1, j), s < 0 ? -b : h, s < 0 ? -h : b, .1, WEISS, [E.beton, 5, 0, w.z]); } } else if (w.k !== TRAM && !drauf.some(Boolean)) band(B, B.i, q, -h, h, .12, ton, art); else for (let i = 1, j; i < q.length; i = j) { j = i + 1; while (j < q.length && ohne(j) === ohne(i)) j++; if (!ohne(i)) band(B, B.i, q.slice(i - 1, j), -h, h, .12, ton, art); } // Straßenbahn auf eigener Brücke oder Rampe: Schotter, auf der Fahrbahn nicht
      if (!w.bruecke && w.k <= ZUFAHRT) { // liegt die Rampe kaum über dem Boden, schaut er stellenweise hindurch: dort denselben Belag auch auf ihn legen
        const u = bodenzug(w, b, w.enden), lang = [0], s = S[w.k === ZUFAHRT ? 3 : w.k === WOHN ? 4 : 5]; for (let i = 1; i < w.p.length; i++) lang.push(lang[i - 1] + Math.hypot(w.p[i][0] - w.p[i - 1][0], w.p[i][1] - w.p[i - 1][1]));
        const flach = p => { let i = 1; while (i < lang.length - 1 && lang[i] < p.s) i++; const f = Math.min(1, (p.s - lang[i - 1]) / (lang[i] - lang[i - 1] || 1)), y = w.h[i - 1] + (w.h[i] - w.h[i - 1]) * f; return [-1, -.6, -.3, 0, .3, .6, 1].some(o => H(p.x + p.qx * o * b, p.z + p.qz * o * b) > y - .12); };
        for (let i = 0, j; i < u.length; i = j + 1) { j = i; if (!flach(u[i])) continue; while (j + 1 < u.length && flach(u[j + 1])) j++; if (j === i) continue; const t = u.slice(i, j + 1); t.quer = u.quer; if (steig) band(N, S[0], t, -b, b, .1, WEISS, geh); band(N, s, t, -h, h, .11, ton, art); }
      }
      if (w.k >= BAHN) for (const o of [-.72, .72]) band(B, B.i, q, o - .035, o + .035, .16, WEISS, ST); if (w.k === AUTOBAHN) autobahnLinien(B, B.i, w, h, .145, [E.asphalt, 2, h, w.z], T.wege);
      if (w.k === HAUPT && w.b >= 6 && !(w.bruecke && w.p.every(p => Fachwerk.striche(p[0], p[1])))) { const f = zug(w.p, w.h, 3); for (let i = 1; i + 1 < f.length; i += 3) band(B, B.i, [f[i], f[i + 1]], -.06, .06, .135, WEISS, [E.asphalt, 2, h, w.z]); }
      rs1Linien(B, B.i, w, h, .135); let letzter = 0; const zaun = [[], []]; // je Seite: Stücke von rund .75 m für das Geländer
      const schliessen = (A, C, s, weit, stufe) => { // Platte neben dem Rand
        const u = Math.sign(s) * (weit + .1), O = (p, k, y) => [p.x + p.qx * (s + k), y, p.z + p.qz * (s + k)]; B.art = [E.beton, 5, 0, 0]; for (const [y, n] of [[.07, 1], [-stufe, -1]]) B.platte([O(A, -u * .02, A.h + y), O(C, -u * .02, C.h + y), O(C, u, C.h + y), O(A, u, A.h + y)], [0, n, 0], WEISS);
        B.platte([O(A, u, A.h - stufe), O(C, u, C.h - stufe), O(C, u, C.h + .07), O(A, u, A.h + .07)], [A.qx * s, 0, A.qz * s], WEISS); const p0 = O(A, u * .5, 0), p1 = O(C, u * .5, 0); T.decks.push([p0[0], p0[2], A.h, p1[0], p1[2], C.h, Math.abs(u) / 2 + .12, dick, Math.abs(u) / 2 + .1]); };
      for (let i = 1; i < q.length; i++) {
        if (ohne(i)) { zaun[0].push(null); zaun[1].push(null); continue; } const a = q[i - 1], c = q[i]; (w.k !== BAHN ? T.decks : T.daemme).push([a.x, a.z, a.h, c.x, c.z, c.h, b, dick, h, w.k === TREPPE]);
        const u0 = Math.min(a.x, c.x) - b - 3, u1 = Math.max(a.x, c.x) + b + 3, v0 = Math.min(a.z, c.z) - b - 3, v1 = Math.max(a.z, c.z) + b + 3; nahe = platten.filter(([, p, q, r2]) => Math.min(p[0], q[0]) - r2 < u1 && Math.max(p[0], q[0]) + r2 > u0 && Math.min(p[1], q[1]) - r2 < v1 && Math.max(p[1], q[1]) + r2 > v0); // nur Decks in der Nähe
        const eig = w.bruecke && (Bruecken.eigen((a.x + c.x) / 2, (a.z + c.z) / 2) || Ruhrbruecken.eigen((a.x + c.x) / 2, (a.z + c.z) / 2) || Viadukt.eigen((a.x + c.x) / 2, (a.z + c.z) / 2) || Fachwerk.eigen((a.x + c.x) / 2, (a.z + c.z) / 2)); if (eig) { zaun[0].push(null); zaun[1].push(null); continue; } // Träger, Pfeiler und Geländer aus bruecken.js und ruhrbruecken.js
        for (const s of [-b, b]) {
          const P = (p, y) => [p.x + p.qx * s, y, p.z + p.qz * s], hin = [a.qx * s, 0, a.qz * s], ga = H(a.x + a.qx * s, a.z + a.qz * s), gc = H(c.x + c.qx * s, c.z + c.qz * s);
          if (Unten.imBau((a.x + c.x) / 2 + a.qx * s, (a.z + c.z) / 2 + a.qz * s)) { zaun[s > 0 ? 1 : 0].push(null); continue; }
          let mulde = 0; if (!w.bruecke) for (const f of [.2, .4, .6, .8]) mulde = Math.max(mulde, Math.min(ga, a.h) * (1 - f) + Math.min(gc, c.h) * f - H(a.x + (c.x - a.x) * f + a.qx * s, a.z + (c.z - a.z) * f + a.qz * s)); // Boden sackt dazwischen ab: Mauer tiefer
          const ua = w.bruecke ? a.h - dick : Math.min(ga, a.h) - .3 - mulde, uc = w.bruecke ? c.h - dick : Math.min(gc, c.h) - .3 - mulde;
          if (!w.bruecke && M[stelle((a.x + c.x) / 2 + a.qx * (s + Math.sign(s) * .4), (a.z + c.z) / 2 + a.qz * (s + Math.sign(s) * .4))] & 8 && (Math.max(a.h - ga, c.h - gc) < .75 || innen(w, (a.x + c.x) / 2 + a.qx * (s + Math.sign(s) * .4), (a.z + c.z) / 2 + a.qz * (s + Math.sign(s) * .4), (a.h + c.h) / 2))) { zaun[s > 0 ? 1 : 0].push(null); continue; } // hier mündet ein anderer Weg: keine Mauer davor
          if (bruch.length && !w.bruecke && bruch.some(v => segAbstand((a.x + c.x) / 2 + a.qx * s, (a.z + c.z) / 2 + a.qz * s, v[0], v[1], v[2], v[3]) < 2.6)) { // Mauer über dem Leinpfad: Bruchstein mit Abdeckung statt Beton
            const y = p => p.h - .1; steinwand.push([[P(a, ua), P(c, uc), P(c, y(c)), P(a, y(a))], hin, a.s, c.s]); B.art = [SEIT[0], 5, 0, 0]; B.quer = [a.tx, a.tz, 0]; B.platte([P(a, y(a)), P(c, y(c)), P(c, c.h + .08), P(a, a.h + .08)], hin, WEISS);
          } else { B.art = [SEIT[0], 5, 0, 0]; B.quer = [a.tx, a.tz, 0]; B.platte([P(a, ua), P(c, uc), P(c, c.h + .08), P(a, a.h + .08)], hin, WEISS); }
          // Rand in kurzen Stücken: Spalten zu Decks daneben schließen, Stücke für das Geländer sammeln
          const teile = Math.max(1, Math.round((c.s - a.s) / .75)), bei = f => { const o = {}; for (const e of ['x', 'z', 'h', 'qx', 'qz', 's']) o[e] = a[e] + (c[e] - a[e]) * f; return o; }; let luecke = -1, weit = 0, stufe = .25;
          const lage = (j, erst = 1) => { const m = bei((j + .5) / teile), fall = m.h - ((T.troege.length ? Trog.grund(T, m.x + m.qx * s, m.z + m.qz * s) : null) ?? H(m.x + m.qx * s, m.z + m.qz * s)), hoch = fall > .8, neben = (k, ...a) => innen(w, m.x + m.qx * (s + Math.sign(s) * k), m.z + m.qz * (s + Math.sign(s) * k), m.h, ...a);
            // schmaler Spalt zu einem Deck daneben: mit einer Platte schließen
            const dicht = neben(.05, 0, .35), spalt = w.k !== BAHN && !dicht && [.45, .9, 1.3, 1.8].find(k => (k < 1 || hoch) && neben(k, 0, hoch ? .85 : .35)) || 0;
            if (dicht && hoch && erst && w.k !== BAHN) for (const i of [j - 1, j + 1]) { const n = i >= 0 && i < teile && lage(i, 0); if (n && n[0] > .45 && neben(n[0], 0, .85) && !neben(n[0] - .4, 0, .35)) return n; } // am Brückenkopf ragt die eigene, breitere Fortsetzung in den Spalt
            const kann = !spalt && ![0, .3, .9].some(k => deckBei(w, m.x + m.qx * (s + Math.sign(s) * k), m.z + m.qz * (s + Math.sign(s) * k), m.h, k ? 0 : -.1)); return [spalt, hoch && kann, spalt && !neben(spalt, 0, .35) ? .9 : .25, kann && (hoch || !(M[stelle(m.x + m.qx * (s + Math.sign(s) * .5), m.z + m.qz * (s + Math.sign(s) * .5))] & 8)), fall]; }; // Wege gleicher Breite, die einander fortsetzen, öffnen das Geländer nicht
          const lagen = [...Array(teile)].map((_, j) => lage(j)); for (let i = 1, j; i < teile; i = j + 1) { j = i; while (j < teile && lagen[j][1]) j++; if (j > i && j - i < 4 && j < teile && lagen[i - 1][0] && lagen[j][0]) for (let k = i; k < j; k++) lagen[k] = lagen[lagen[i - 1][0] > lagen[j][0] ? i - 1 : j]; } // kleines Loch zwischen zwei Platten: mit schließen
          for (let j = 0; j <= teile; j++) {
            const [spalt, offen, tief, kann, fall] = j < teile ? lagen[j] : [0, false]; if (j < teile) zaun[s > 0 ? 1 : 0].push({ i, A: bei(j / teile), C: bei((j + 1) / teile), g: offen, kann, fall });
            { if (spalt) { if (luecke < 0) { luecke = j; weit = 0; stufe = .25; } weit = Math.max(weit, spalt); stufe = Math.max(stufe, tief); }
              if (!spalt && luecke >= 0) { schliessen(bei(luecke / teile), bei(j / teile), s, weit, stufe); luecke = -1; }
            }
          }
        }
        for (const [p, n] of [[a, 0], [c, 1]]) if (lose[n] && p === (n ? q[q.length - 1] : q[0]) && p.h - H(p.x, p.z) > .8 && !rand(p) && !drauf[n ? q.length - 1 : 0] && ![0, h + .9].some(e => [0, -.6 * h, .6 * h].some(o => innen(w, p.x + p.tx * (n ? e : -e) + p.qx * o, p.z + p.tz * (n ? e : -e) + p.qz * o, p.h, o ? 0 : .9)))) gitter([p.x - p.qx * b, p.h, p.z - p.qz * b], [p.x + p.qx * b, p.h, p.z + p.qz * b], .1, 1.06, 0, b * 2, 1, STAHL); // Rampe endet in der Luft: Geländer quer
        for (const [p, t] of [[a, -1], [c, 1]]) if (lose[t > 0 ? 1 : 0] && p === (t > 0 ? q[q.length - 1] : q[0]) && !rand(p)) { // loses Ende: Stirnwand, sonst sieht man in die hohle Rampe
          const E = (s, y) => [p.x + p.qx * s, y ?? (w.bruecke ? p.h - .8 : Math.min(p.h, H(p.x + p.qx * s, p.z + p.qz * s)) - .3), p.z + p.qz * s]; B.art = [SEIT[0], 5, 0, 0]; B.quer = [p.qx, p.qz, 0]; B.platte([E(-b), E(b), E(b, p.h + .08), E(-b, p.h + .08)], [p.tx * t, 0, p.tz * t], WEISS);
        }
        if (w.bruecke) {
          const P = (p, s) => [p.x + p.qx * s, p.h - dick, p.z + p.qz * s]; B.art = [E.beton, 5, 0, 0]; B.platte([P(a, -b), P(c, -b), P(c, b), P(a, b)], [0, -1, 0], hell('#fff', .7));
          const bo = H(c.x, c.z);
          if (c.h - bo > 4 && c.s - letzter > Math.max(24, (c.h - bo) * 1.6) && !(M[stelle(c.x, c.z)] & 4)) {
            letzter = c.s; const o = Math.min(b * .55, 2.5);
            for (const s of [-o, o]) { const mx = c.x + c.qx * s, mz = c.z + c.qz * s; if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => M[stelle(mx + i, mz + j)] & 8) || T.wege.some(v => v.k >= BAHN && !v.h && v.p.some((e, i) => { if (!i) return false; const g = v.p[i - 1], ux = e[0] - g[0], uz = e[1] - g[1], f = Math.min(1, Math.max(0, ((mx - g[0]) * ux + (mz - g[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(mx - g[0] - ux * f, mz - g[1] - uz * f) < 2.4; })) || nahe.some(([v, g, e, r2, ha, hb]) => { if (v === w || Math.min(ha, hb) > c.h - 1.5) return false; const ux = e[0] - g[0], uz = e[1] - g[1], f = Math.min(1, Math.max(0, ((mx - g[0]) * ux + (mz - g[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(mx - g[0] - ux * f, mz - g[1] - uz * f) < r2 + .6; })) continue; sperren(mx, mz, .5); (T.stuetzen ||= []).push([mx, mz, bo, c.h]); // keine Stützen auf Wegen, Gleisen und tieferen Decks
              for (let i2 = 0; i2 < 10; i2++) { const e = k => { const t = k / 10 * 6.2832; return [mx + Math.cos(t) * .5, mz + Math.sin(t) * .5]; }, [x1, z1] = e(i2), [x2, z2] = e(i2 + 1); B.platte([[x1, bo - 2, z1], [x2, bo - 2, z2], [x2, c.h - dick + .1, z2], [x1, c.h - dick + .1, z1]], [x1 + x2 - 2 * mx, 0, z1 + z2 - 2 * mz], WEISS); } }
          }
        }
      }
      // Geländer je Seite am Stück: überall dort, wo es hinuntergeht und kein anderes Deck anschließt; kurze Lücken schließen, am Ende bis zum Gelände auslaufen lassen, keine einzelnen Stummel
      for (const [n, L] of zaun.entries()) {
        const s = n ? b : -b, g = L.map(e => !!e && e.g), P = (p, y, k = 0) => [p.x + p.qx * (s + k), y, p.z + p.qz * (s + k)];
        for (let i = 0; i < L.length; i++) { if (!g[i]) continue; let j = i + 1; while (j < L.length && !g[j] && L[j] && L[j].kann) j++; if (j - i < 8 && g[j]) while (i < j) g[i++] = true; }
        for (const r of [1, -1]) for (let i = r > 0 ? 0 : L.length - 1, m = 0; i >= 0 && i < L.length; i += r) if (g[i]) m = 6; else if (m && L[i] && L[i].kann && L[i].fall > .4) { g[i] = true; m--; } else m = 0;
        if (w.k === TREPPE && Math.max(...q.map(p => p.h)) - Math.min(...q.map(p => p.h)) > .75) for (let i = 0, j; i < L.length; i = j) { // geht es daneben nicht hinunter: Handlauf statt Geländer
          if (g[i] || !L[i] || !L[i].kann) { j = i + 1; continue; } j = i; while (j < L.length && !g[j] && L[j] && L[j].kann) j++; const f = [L[i].A]; for (let k = i; k < j; k++) if (L[k].C.s - f[f.length - 1].s > 1.5 || k === j - 1) f.push(L[k].C); for (const p of f) { const a = q[L[i].i - 1]; p.tx ??= a.tx; p.tz ??= a.tz; } nahe = platten; handlauf(f, s, () => true); }
        for (let i = 0, j; i < L.length; i = j) {
          if (!g[i]) { j = i + 1; continue; } j = i; let tiefst = 0; while (j < L.length && g[j]) tiefst = Math.max(tiefst, L[j++].fall);
          const zuL = i ? L[i - 1] && !L[i - 1].kann : !lose[0], zuR = j < L.length ? L[j] && !L[j].kann : !lose[1]; if (j - i < 4 && zuL && zuR && (i || j < L.length)) { // Loch zwischen zwei Decks: Platte statt Geländer
            nahe = platten; const A = L[i].A, C = L[j - 1].C, weit = [.45, .9, 1.3, 1.8].find(k => [[A, 0], [C, 0], [A, -1], [C, 1]].some(([p, v]) => { const o = s + Math.sign(s) * k; return deckBei(w, p.x + p.qx * o + (C.x - A.x) / (C.s - A.s || 1) * v, p.z + p.qz * o + (C.z - A.z) / (C.s - A.s || 1) * v, p.h, 0); }));
            if (weit) { for (let k = i, m; k < j; k = m) { m = k + 1; while (m < j && L[m].i === L[k].i) m++; schliessen(L[k].A, L[m - 1].C, s, weit, .25); } continue; }
          }
          if (j - i < 3 && tiefst < 1.2 && !(i === 0 && !lose[0]) && !(j === L.length && !lose[1])) continue;
          for (let k = i, m; k < j; k = m) { m = k + 1; while (m < j && L[m].i === L[k].i) m++; const A = L[k].A, C = L[m - 1].C, u = Math.sign(s) * .05, hin = [A.qx * s, 0, A.qz * s];
            const TON = Ruhrbruecken.ton(A.x, A.z) || Bruecken.ton(A.x, A.z); gitter(P(A, A.h), P(C, C.h), .1, 1.06, A.s, C.s, 1, TON);
            G.art = [E.beton, 7, -1, 0]; for (const t of [1, -1]) G.platte([P(A, A.h + 1.04, u * t), P(C, C.h + 1.04, u * t), P(C, C.h + 1.12, u * t), P(A, A.h + 1.12, u * t)], [hin[0] * t, 0, hin[2] * t], TON); G.platte([P(A, A.h + 1.12, -u), P(C, C.h + 1.12, -u), P(C, C.h + 1.12, u), P(A, A.h + 1.12, u)], [0, 1, 0], TON); }
        }
      }
    }
    nahe = bahnen; if (++zahl % 30 === 0) yield;
  }
  eckenMalen(); if (T.inseln.length) Verkehrsinsel.malen(T, N, S[6], bodenEcke);
  Viadukt.bauen(T, B, G, X, Z, { gitter, ding, sperren }); Fachwerk.bauen(T, B, G, X, Z, { gitter, ding, sperren }); Ruhrbruecken.bauen(T, B, G, X, Z, { gitter, ding, sperren }); Bruecken.bauen(T, B, G, X, Z, { gitter, ding, sperren, belegt: (x, z, b = 44) => [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].some(([i, j]) => M[stelle(x + i, z + j)] & b) });
  if (d.bl) { // Belag bis an die Bordsteine: liegt über den Rändern der Platten und unter den Fahrbahnen
    const [p, ix] = d.bl, A = [E.asphalt, 5, 0, .3], P = (i, y) => [X + p[i * 3] / 10, p[i * 3 + 2] / 100 + y, Z + p[i * 3 + 1] / 10]; B.quer = [1, 0, 0];
    for (let i = 0; i < ix.length; i += 3) { const l = [ix[i], ix[i + 1], ix[i + 2]]; B.art = A; B.platte(l.map(k => P(k, .1)), [0, 1, 0], WEISS); const q = P(l[0], 0); if (q[1] - H(q[0], q[2]) > 3) { B.art = [E.beton, 5, 0, 0]; B.platte(l.map(k => P(k, -.8)), [0, -1, 0], hell('#fff', .7)); } }
    for (const [v, a, b, r, ha, hb] of streifen) T.decks.push([a[0], a[1], ha, b[0], b[1], hb, r, v.bruecke ? .8 : 0, r]);
    for (const [art, b, ...m] of d.bm || []) { const u = [], hs = []; for (let i = 0; i < m.length; i += 3) { u.push([X + m[i] / 10, Z + m[i + 1] / 10]); hs.push(m[i + 2] / 100); }
      const M2 = [E.asphalt, art === 1 ? 5 : 2, 3, .5], q = zug(u, hs, art === 2 ? .5 : 3); if (art < 2) band(B, B.i, q, -b, b, art ? .145 : .155, art ? FURTROT : WEISS, M2); else for (let i = 0; i + 1 < q.length; i += 2) band(B, B.i, [q[i], q[i + 1]], -b, b, .155, WEISS, M2); }
  }
  if (T.troege.length) { Trog.bauen(T, { N, S, B, gitter }); yield; }
  for (const [a, x, z, w, b] of quer) { // Zebrastreifen und gestrichelte Furten
    const c = Math.cos(w), s = Math.sin(w), h = b / 2; N.art = [E.asphalt, 2, h, .5]; N.quer = [-s, c, 0];
    const feld = (u0, u1, v0, v1) => { const e = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => bodenEcke(N, x + c * u - s * v, z + s * u + c * v, .12, WEISS, v, u)); S[6].push(e[0], e[2], e[1], e[0], e[3], e[2]); };
    if (a === 'z') for (let v = -h + .3; v + .5 < h; v += 1) feld(-2, 2, v, v + .5); else for (let v = -h + .15; v + .5 < h; v += .75) { feld(-2.1, -1.98, v, v + .5); feld(1.98, 2.1, v, v + .5); }
    if (a === 'z') for (const t of [1, -1]) { const zx = x - s * (h + .7) * t - c * 2.4 * t, zz = z + c * (h + .7) * t - s * 2.4 * t; if (!(M[stelle(zx, zz)] & 25)) { ding('zebra', zx, H(zx, zz), zz, -w + (t > 0 ? 0 : Math.PI)); sperren(zx, zz, .05); } }
  }
  // Asphalt zwischen zwei Richtungsfahrbahnen, wo das Luftbild keinen Mittelstreifen zeigt (2h_markierungen.py)
  if (d.u) { N.art = [E.asphalt, 1, 3, .5]; N.quer = [1, 0, 0]; for (let i = 0; i < d.u.length; i += 8) { const e = [0, 2, 4, 6].map(j => bodenEcke(N, X + d.u[i + j] / 20, Z + d.u[i + j + 1] / 20, .111, WEISS, d.u[i + j] / 20, d.u[i + j + 1] / 20)), a = (d.u[i + 2] - d.u[i]) * (d.u[i + 5] - d.u[i + 1]) - (d.u[i + 3] - d.u[i + 1]) * (d.u[i + 4] - d.u[i]); a < 0 ? S[5].push(e[0], e[1], e[2], e[0], e[2], e[3]) : S[5].push(e[0], e[2], e[1], e[0], e[3], e[2]); } }
  // Kreisverkehre: Asphalt und Pflasterringe über Gehweg und Gras, Bordstein um die Insel (2k_kreisel.py)
  for (const [x0, z0, i0, a0, art] of d.i || []) {
    const mx = X + x0 / 20, mz = Z + z0 / 20, ri = i0 / 10, ra = a0 / 10, n = Math.max(20, Math.round(ra * 4)), ton = art === 2 ? new THREE.Color(1.5, .95, .8) : WEISS;
    const ring = (r0, r1, s, y, a, f) => { const m = Math.max(1, Math.round((r1 - r0) / 1.6)); N.art = a; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n * 6.2832, l = r0 + (r1 - r0) * j / m, o = r0 + (r1 - r0) * (j + 1) / m, cx = mx + Math.cos(u) * o, cz = mz + Math.sin(u) * o, w0 = ra * .3 + 1; if (cx < X - w0 || cz < Z - w0 || cx > X + K + w0 || cz > Z + K + w0) continue; const e = (k, r) => { const w = k / n * 6.2832, c = Math.cos(w), q = Math.sin(w); N.quer = [c, q, 0]; /* jede Kachel malt genau bis zu ihrem Rand */ return bodenEcke(N, Math.min(X + K, Math.max(X, mx + c * r)), Math.min(Z + K, Math.max(Z, mz + q * r)), y, f, r - (r0 + r1) / 2, w * ra); }; const A = e(i, l), B = e(i + 1, l), C = e(i + 1, o), D = e(i, o); s.push(A, B, C, A, C, D); } };
    ring(ri, ra, S[5], art ? .115 : .112, art ? [E.verbund, 5, ra, .4] : [E.asphalt, 1, ra, .5], ton); if (ri || art) ring(ri ? ri - .02 : ra, (ri || ra) + .16, S[6], .125, [E.beton, 3, ra, .5], WEISS);
  }
  if (d.q) for (const p of d.q) { const R = []; for (let i = 0; i < p.length; i += 2) R.push(new THREE.Vector2(p[i] / 20, p[i + 1] / 20)); N.art = [E.asphalt, 5, 3, .5]; N.quer = [1, 0, 0]; const k = R.map(q => bodenEcke(N, X + q.x, Z + q.y, .115, FURTROT, q.x, -q.y)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(R, [])) { const f = (R[b].x - R[a].x) * (R[c].y - R[a].y) - (R[b].y - R[a].y) * (R[c].x - R[a].x); S[5].push(k[a], k[f > 0 ? c : b], k[f > 0 ? b : c]); } }
  if (d.m) markierungen(N, S[6], d.m, X, Z, T); // unter Verkehrsinseln keine Striche
  if (d.pr) Parkplatz.striche(N, S[6], d.pr, X, Z, bodenEcke, WEISS, [E.asphalt, 2, 3, .5]);
  for (const s of S.slice(0, 6)) for (let i = 0; i < s.length; i += 3) N.i.push(s[i], s[i + 1], s[i + 2]);
  const wm = N.mesh(wegMat, true); if (wm) {
    wm.renderOrder = 2; wm.receiveShadow = true; gr.add(wm);
    if (S[6].length + S[7].length) { const g = new THREE.BufferGeometry(); g.attributes = wm.geometry.attributes; g.boundingSphere = wm.geometry.boundingSphere; g.setIndex([...S[6], ...S[7]]); sparsam(g); const o = new THREE.Mesh(g, wegMat); o.renderOrder = 2.1; o.receiveShadow = true; gr.add(T.linien = o); } // Linien und Schienen erst nach dem Asphalt aller Kacheln, sonst deckt die Nachbarkachel sie am Rand zu
  }
  const bm = B.mesh(deckMat, true); if (bm) { bm.castShadow = bm.receiveShadow = true; gr.add(bm); }
  yield;

  // Hecken, Mauern, Zäune
  Hafen.bauen(T, G, X, Z); Baeche.bauen(T, gr, G, (x, z) => gruen[4 * (((z - Z + 40) * ws | 0) * WN + ((x - X + 40) * ws | 0))] > 127); G.wand = [0, 0, 0, 0]; for (const [q, hin, s0, s1] of steinwand) { const M = .42; G.art = [E.kopfstein, 0, -1, 0]; G.platte(q, hin, Leinpfad.STEIN, q.map((p, i) => [(i % 3 ? s1 : s0) * M, p[1] * M])); }
  for (const [a, h, x1, z1, x2, z2, y1, y2] of zaeune) { if (!h && a === 1) continue;
    if (a > 19) { Rennbahn.stueck(G, a, h, x1, z1, x2, z2, (x, z) => M[stelle(x, z)] & 8); continue; } if (a === 9 && T.wege.some(w => w.k === TREPPE && w.h && w.p.some((p, i) => { if (!i) return false; const q = w.p[i - 1], d = Math.hypot(x2 - x1, z2 - z1) || 1; return [.6, 1.6].some(o => segAbstand((x1 + x2) / 2 - (z2 - z1) / d * o, (z1 + z2) / 2 + (x2 - x1) / d * o, q[0], q[1], p[0], p[1]) < w.b / 2); }))) continue; /* hier führt eine Treppe die Mauer hinunter, ihre Seiten sind selbst aus Bruchstein */ if (a > 7) { Leinpfad.stueck(G, a, h, x1, z1, x2, z2, y1, y2); continue; } if (a > 2) { Autobahn.zaun(G, a, h, x1, z1, x2, z2, y1, y2); continue; }
    const l = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(l / 3)), ux = (x2 - x1) / (l || 1), uz = (z2 - z1) / (l || 1), z = Math.round(r() * 996) / 997, b = a ? .12 : h < .6 || T.park && Parks.irrgarten(T, x1, z1) ? .17 : .36; if (l < .3) continue;
    for (let i = 0; i < n; i++) {
      const s0 = i / n * l, s1 = (i + 1) / n * l, P = (s, q, y) => { const x = x1 + ux * s, w = z1 + uz * s; return [x - uz * q, H(x, w) + y, w + ux * q]; }; let auf = false; for (let k = 0; k <= 4; k++) { const p = P(s0 + (s1 - s0) * k / 4, 0, 0); if (M[stelle(p[0], p[2])] & 8) auf = true; } if (auf) continue; if (a === 1 && h > .35 && h < 1.6 && s1 - s0 > .9) { const p = P((s0 + s1) / 2, 0, h); T.mauern.push([...p, Math.atan2(ux, -uz)]); } // Sitzplätze für Katzen
      if (a === 2) { gitter(P(s0, 0, 0), P(s1, 0, 0), .04, h, s0, s1, 0, z < .5 ? farbe('#1f3a2a') : farbe('#2b3034')); G.art = [E.beton, 7, -1, 0]; for (const t of [1, -1]) G.platte([P(s0, .03 * t, 0), P(s0 + .06, .03 * t, 0), P(s0 + .06, .03 * t, h + .05), P(s0, .03 * t, h + .05)], [-uz * t, 0, ux * t], z < .5 ? farbe('#1f3a2a') : farbe('#2b3034')); continue; }
      const t = a ? WEISS : hell('#fff', .8), w = .06 * Math.sin(s0 + z * 9) * (a ? 0 : 1); G.art = [a ? z < .5 ? E.beton : E.ziegel : E.hecke, a ? 0 : 6, -1, 0]; G.wand = [l, h, 0, z];
      for (const q of [1, -1]) G.platte([P(s0, b * q, -.3), P(s1, b * q, -.3), P(s1, b * q * (a ? 1 : .86), h + w), P(s0, b * q * (a ? 1 : .86), h + w)], [-uz * q, 0, ux * q], t, [[s0 * q, -.3], [s1 * q, -.3], [s1 * q, h], [s0 * q, h]]);
      G.platte([P(s0, -b * (a ? 1 : .86), h + w), P(s1, -b * (a ? 1 : .86), h + w), P(s1, b * (a ? 1 : .86), h + w), P(s0, b * (a ? 1 : .86), h + w)], [0, 1, 0], t); for (const [s, q] of [[s0, -1], [s1, 1]]) if (q < 0 ? !i : i === n - 1) G.platte([P(s, -b, -.3), P(s, b, -.3), P(s, b, h + w), P(s, -b, h + w)], [ux * q, 0, uz * q], t);
    }
  }
  yield;

  // Häuser
  const PUTZ = ['#f1ece2', '#e9dcc3', '#dcd6cb', '#f4f1ea', '#e6cfa3', '#cfc9be', '#c98d6d', '#ece6da', '#dcc79f', '#c3cdd0', '#b9775f', '#e7d6b2', '#d9b8a0', '#b7c4b2'].map(s => hell(s, 1.45)), DACH = ['#8a4232', '#6f3527', '#3a3c42', '#46423f', '#8f4a34', '#2f3338', '#9a5238'].map(s => hell(s, 3)), wahl = a => a[r() * a.length | 0], GRAU = farbe('#8e9296');
  zahl = 0; T.dach = [];
  for (const b of d.b) {
    const [typ, fb, hw10, dach, hd10, front, fahne, rc] = b, D = drei.get(b), hd = D ? 0 : hd10 / 10, z = Math.round(r() * 996) / 997, R = umriss(b).map(welt), mx = R[0].reduce((s, p) => s + p[0], 0) / R[0].length, mz = R[0].reduce((s, p) => s + p[1], 0) / R[0].length;
    let base = !D && Steige.hoch(mx, mz) || H(mx, mz), hw = D ? D.traufe - base : hw10 / 10, oben = base + hw; const hs = R[0].map(p => H(...p)), unten = Math.min(base, ...hs) - .4, halle = typ === 3 && fahne & 8 || fahne & 8, fx = Math.cos(front / 100), fz = Math.sin(front / 100); if (dach !== 3) T.dach.push([Math.min(...R[0].map(p => p[0])), Math.max(...R[0].map(p => p[0])), Math.min(...R[0].map(p => p[1])), Math.max(...R[0].map(p => p[1])), D ? D.first : oben + hd * .6, R[0]]);
    let eb = E.putz, fw = fb ? hell(fb, 1.45) : wahl(PUTZ); if (!fb && typ === 0) { const q = r(); if (q > .9) { eb = E.klinker; fw = hell(r() < .5 ? '#fff' : '#ffd9c4', 1.9 + r() * 1.4); } else if (q > .62) { eb = E.ziegel; fw = hell('#fff', .85 + r() * .4); } } if (typ === 2) { eb = E.ziegel; fw = hell('#ffe8cc', 1.1); } if (halle) { eb = E.beton; fw = hell(wahl(['#dfe3e4', '#cfd6da', '#e8e6df', '#9fb0ba']), 1.5); }
    if (dach === 4) { // gläserne Kuppel
      const rr = Math.max(...R[0].map(p => Math.hypot(p[0] - mx, p[1] - mz))), hh = rr * .62, pt = (i, j) => { const a = i / 16 * 6.2832, t = j / 5 * 1.5708; return [mx + Math.cos(a) * Math.cos(t) * rr, base + 2.4 + Math.sin(t) * hh, mz + Math.sin(a) * Math.cos(t) * rr]; }, fa = [farbe('#1d3036'), farbe('#24383d')];
      G.art = [E.beton, 5, -1, 0]; for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) { const A = pt(i, j), C = pt(i + 1, j + 1); G.platte(j < 4 ? [A, pt(i + 1, j), C, pt(i, j + 1)] : [A, pt(i + 1, j), C], [A[0] - mx, 2, A[2] - mz], fa[i + j & 1]); }
      G.art = [E.beton, 7, -1, 0]; for (let i = 0; i < 16; i += 2) { const A = pt(i, 0), v = [-(A[2] - mz) / rr * .15, (A[0] - mx) / rr * .15]; G.platte([[A[0] - v[0], unten, A[2] - v[1]], [A[0] + v[0], unten, A[2] + v[1]], [A[0] + v[0], A[1], A[2] + v[1]], [A[0] - v[0], A[1], A[2] - v[1]]], [A[0] - mx, 0, A[2] - mz], STAHL); }
      continue;
    }
    if (!D && Wahrzeichen.doppelt(R[0], X, Z)) continue;
    const kenne = Wahrzeichen.suchen(R[0], X, Z), bekannt = kenne && (D || kenne.dachbau) /* freie Dächer haben keine 3D-Daten */ && kenne, mk = bekannt && bekannt.mass || 1; if (bekannt) { Wahrzeichen.bauen(bekannt, G, base, D, R[0]); if (bekannt.ersetzt) continue; [eb, fw] = bekannt.wand; } // bekanntes Gebäude, nach Fotos gebaut
    let stock = 1, sh = hw; const wt = bekannt ? +!!bekannt.fenster : typ === 1 || typ === 2 ? 0 : halle ? 4 : fahne & 1 ? 2 : 1, felder = l => Math.max(1, Math.floor(l / (wt === 4 ? 4.6 : 2.35 + .55 * (z * 3.7 % 1)) + .35));
    // Seiten sammeln: a und e in Laufrichtung der Fassade (links nach rechts, von außen gesehen)
    const seiten = D ? D.seiten : []; if (!D) R.forEach((ring, ri) => { let fl = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; fl += p[0] * q[1] - q[0] * p[1]; } const o = (fl > 0 ? 1 : -1) * (ri ? -1 : 1); for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < .1) continue; const n = [dz * o / l, -dx * o / l], vor = dx * n[1] - dz * n[0] > 0; seiten.push({ a: vor ? p : q, e: vor ? q : p, n, l }); } });
    if (dach === 3) { // Dach auf Pfosten
      { const s = seiten.reduce((p, q) => q.l > p.l ? q : p), ux = (s.e[0] - s.a[0]) / s.l, uz = (s.e[1] - s.a[1]) / s.l, L = R[0].map(p => (p[0] - s.a[0]) * ux + (p[1] - s.a[1]) * uz), Q = R[0].map(p => (p[1] - s.a[1]) * ux - (p[0] - s.a[0]) * uz), m = (Math.min(...Q) + Math.max(...Q)) / 2, P = l => [s.a[0] + ux * l - uz * m, s.a[1] + uz * l + ux * m]; T.gaenge.push([...P(Math.min(...L)), oben - .35, ...P(Math.max(...L)), oben - .35, (Math.max(...Q) - Math.min(...Q)) / 2, 0]); }
      for (const { a, e, n, l } of seiten) { G.art = [E.beton, 7, -1, 0]; const hin = [n[0], 0, n[1]]; G.platte([[a[0], oben - .35, a[1]], [e[0], oben - .35, e[1]], [e[0], oben, e[1]], [a[0], oben, a[1]]], hin, GRAU); if (l > 2) for (const [vx, vz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) G.platte([[-1], [1], [1], [-1]].map(([t], i) => [a[0] - n[0] * .3 + vx * .06 + vz * t * .06, i < 2 ? unten : oben - .1, a[1] - n[1] * .3 + vz * .06 + vx * t * .06]), [vx, 0, vz], STAHL); }
    } else {
      let tuer = null, best = .35; if (typ === 0 || typ === 3) for (const s of seiten) { const g = (s.n[0] * fx + s.n[1] * fz) * Math.min(1, s.l / 5); if (s.l > 2.4 && g > best && (!D || !s.art && s.min - H((s.a[0] + s.e[0]) / 2 + s.n[0] * .8, (s.a[1] + s.e[1]) / 2 + s.n[1] * .8) > 2.35)) { best = g; tuer = s; } }
      if (tuer) { // am Hang beginnt das Erdgeschoss an der Haustür, zur Talseite schaut der Keller heraus; das Dach bleibt auf seiner Höhe
        const { a, e, n, l } = tuer, u = (Math.floor(felder(l) * .5) + .5) / felder(l), dort = H(a[0] + (e[0] - a[0]) * u + n[0] * .8, a[1] + (e[1] - a[1]) * u + n[1] * .8);
        if (Math.abs(dort - base) > .15) { base = Math.max(base - 3.5, Math.min(base + 5, dort + .03)); if (!D && oben < base + 2.5) { if (dach !== 3) T.dach[T.dach.length - 1][4] += base + 2.5 - oben; oben = base + 2.5; } hw = oben - base; }
      }
      stock = Math.max(1, Math.round(hw / (halle ? 5.5 : 2.9))); sh = Math.max(1, hw) / stock; if (D) { if (tuer && tuer.min - base > 2.35 && sh < 2.35) sh = Math.min(2.9, tuer.min - base); if (fahne & 1 && hw > 4.9) sh = Math.min(2.95, Math.max(2.75, sh)); }
      // Durchfahrten: wo ein Weg durchs Haus führt, Wand öffnen und innen auskleiden
      let ax0 = 1e9, ax1 = -1e9, az0 = 1e9, az1 = -1e9; for (const p of R[0]) { ax0 = Math.min(ax0, p[0]); ax1 = Math.max(ax1, p[0]); az0 = Math.min(az0, p[1]); az1 = Math.max(az1, p[1]); }
      const drin = (x, z) => { let q = false; for (const g2 of R) for (let i = 0, j = g2.length - 1; i < g2.length; j = i++) if (g2[i][1] > z !== g2[j][1] > z && x < (g2[j][0] - g2[i][0]) * (z - g2[i][1]) / (g2[j][1] - g2[i][1]) + g2[i][0]) q = !q; return q; };
      const drunter = (w, x, z, nx, nz) => drin(x, z) || w.gasse && (drin(x + nx * w.b * .3, z + nz * w.b * .3) || drin(x - nx * w.b * .3, z - nz * w.b * .3));
      const imHaus = w => { let l = 0; for (let i = 1; i < w.p.length; i++) { const [px, pz] = w.p[i - 1], [qx, qz] = w.p[i]; if (Math.max(px, qx) < ax0 || Math.min(px, qx) > ax1 || Math.max(pz, qz) < az0 || Math.min(pz, qz) > az1) continue; const wl = Math.hypot(qx - px, qz - pz), n = Math.max(1, Math.ceil(wl / .2)); for (let k = 0; k < n; k++) if (drunter(w, px + (qx - px) * (k + .5) / n, pz + (qz - pz) * (k + .5) / n, (pz - qz) / wl, (qx - px) / wl)) l += wl / n; } return l; };
      const nahHaus = w => w.p.some((p, i) => { const q = w.p[i ? i - 1 : 0]; return Math.max(p[0], q[0]) > ax0 - .5 && Math.min(p[0], q[0]) < ax1 + .5 && Math.max(p[1], q[1]) > az0 - .5 && Math.min(p[1], q[1]) < az1 + .5; }), treffen = (p, w) => w.p.some(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) < .3);
      const dort = [...T.wege, ...T.fremd, ...Unten.ORTE.flatMap(O => O.gassen || [])].filter(w => w.k < BAHN && nahHaus(w)), offen = Unten.ORTE.some(O => (O.dachweg || []).some(p => drin(...p))) ? [] : dort.filter(w => imHaus(w) > (drin(...w.p[0]) || drin(...w.p[w.p.length - 1]) ? 1.5 : .3)); // Weg endet an der Haustür: Wand zulassen …
      if (offen.length) for (const w of dort) if (!offen.includes(w) && [w.p[0], w.p[w.p.length - 1]].some(p => offen.some(o => treffen(p, o)))) offen.push(w); // … geht er dahinter weiter, nicht
      const gang = []; for (const w of offen) for (let i = 1; i < w.p.length; i++) {
        const [px, pz] = w.p[i - 1], [qx, qz] = w.p[i]; if (Math.max(px, qx) < ax0 - .5 || Math.min(px, qx) > ax1 + .5 || Math.max(pz, qz) < az0 - .5 || Math.min(pz, qz) > az1 + .5) continue;
        const dx = qx - px, dz = qz - pz, wl = Math.hypot(dx, dz); if (wl < .05) continue; let boden = w.h ? Math.max(w.h[i - 1], w.h[i]) : Math.max(H(px, pz), H(qx, qz)); if (wl > 10 && !w.h) { let m = -1e9; for (let f = 0, n = Math.ceil(wl / 4); f <= n; f++) { const x = px + dx * f / n, z = pz + dz * f / n; if (drin(x, z)) m = Math.max(m, H(x, z)); } if (m > -1e9) boden = m; }
        if (boden > base + hw - 1) continue; // führt übers Dach
        gang.push({ px, pz, qx, qz, dx, dz, wl, tx: dx / wl, tz: dz / wl, hb: Math.max(1.8, w.b) / 2 + .35, boden, yo: Math.min(hw, boden - base + (w.b < 3.2 ? 2.9 : 3.8)), c0: 0, c1: 0, innen: (x, z) => drunter(w, x, z, -dz / wl, dx / wl) });
      }
      // In diesem Gang? Die Wände des einen dürfen nicht im anderen stehen.
      const imGang = (g, x, z, luft) => { const a = (x - g.px) * g.tx + (z - g.pz) * g.tz; return a > -.05 && a < g.wl + .05 && Math.abs((x - g.px) * -g.tz + (z - g.pz) * g.tx) < g.hb - luft; };
      const naht = (g, x, z, vor) => { let best = -.2, c = 0; for (const o of gang) if (o !== g) for (const [ox, oz, v] of [[o.px, o.pz, -1], [o.qx, o.qz, 1]]) { if (Math.abs(ox - x) + Math.abs(oz - z) > .3) continue; const ux = o.tx * v * vor, uz = o.tz * v * vor, k = ux * g.tx + uz * g.tz; if (k > best) { best = k; c = (ux * g.tz - uz * g.tx) / (1 + k) * vor; } } return Math.max(-2, Math.min(2, c)); }; // Gehrung am Knick
      for (const g of gang) { g.c0 = naht(g, g.px, g.pz, 1); g.c1 = naht(g, g.qx, g.qz, -1); }
      for (let r3 = 0; r3 < 3; r3++) for (const g of gang) for (const o of gang) if (o.yo > g.yo && o.boden - g.boden < 1.5 && [0, .5, 1].some(f => imGang(g, o.px + o.dx * f, o.pz + o.dz * f, 0) || imGang(o, g.px + g.dx * f, g.pz + g.dz * f, 0))) g.yo = o.yo; // eine Decke für alle verbundenen Gänge
      for (const g of gang) for (const o of gang) if (o.boden - g.boden >= 1.5 && [0, .5, 1].some(f => imGang(g, o.px + o.dx * f, o.pz + o.dz * f, -1) || imGang(o, g.px + g.dx * f, g.pz + g.dz * f, -1))) g.yo = Math.max(g.boden - base + 2.3, Math.min(g.yo, o.boden - base - .3)); // darüber führt noch einer
      for (const g of gang) {
        const { px, pz, dx, dz, wl, tx, tz, hb, yo } = g, ganz = yo > hw - .5, fuss = g.boden > unten + 1.8 ? g.boden - .3 : unten, st = [[0, g.c0], [1, g.c1]], auf = hb - .12; let da = 0; for (let k = 0, n = Math.ceil(wl / .25); k < n; k++) da += g.innen(px + dx * (k + .5) / n, pz + dz * (k + .5) / n); if (!da) continue;
        for (const s of seiten) { const ex = s.e[0] - s.a[0], ez = s.e[1] - s.a[1], det = dx * ez - dz * ex; 
          let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[(s.a[0] - px) * tx + (s.a[1] - pz) * tz, ex * tx + ez * tz, -.25, wl + .25], [(s.a[1] - pz) * tx - (s.a[0] - px) * tz, ez * tx - ex * tz, -auf, auf]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) t1 = -1; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } // so viel der Wand steht im Gang
          if ((t1 - t0) * s.l > .03) (s.tore = s.tore || []).push([t0 * s.l, t1 * s.l, ganz ? hw : yo]);
          if (Math.abs(det) < 1e-6) continue; const f = ((s.a[0] - px) * ez - (s.a[1] - pz) * ex) / det, u = ((s.a[0] - px) * dz - (s.a[1] - pz) * dx) / det; if (f < -.25 / wl || f > 1 + .25 / wl || u < 0 || u > 1) continue; st.push([Math.min(1, Math.max(0, f)), Math.max(-4, Math.min(4, (dx * ex + dz * ez) / (dx * ez - dz * ex || 1e-6)))]); }
        st.sort((a, b) => a[0] - b[0]); for (let k = 1; k < st.length; k++) {
          const [f0, c0] = st[k - 1], [f1, c1] = st[k]; if ((f1 - f0) * wl < .15 || !g.innen(px + dx * (f0 + f1) / 2, pz + dz * (f0 + f1) / 2)) continue;
          const oy = base + (ganz ? hw : yo), Q3 = (a, o, y) => [px + tx * a - tz * o, y, pz + tz * a + tx * o]; G.art = [eb, 0, -1, 0]; G.wand = [0, 0, 0, z]; T.gaenge.push([px + dx * f0 - tx * .7, pz + dz * f0 - tz * .7, ganz ? oy - .5 : oy, px + dx * f1 + tx * .7, pz + dz * f1 + tz * .7, ganz ? oy - .5 : oy, hb, 0]); // für die Kamera, samt Traufe
          for (const o of [-hb, hb]) { const a0 = f0 * wl + c0 * o, a1 = f1 * wl + c1 * o, n = Math.max(1, Math.ceil((a1 - a0) / .4)); let von = -1; if (a1 - a0 < .02) continue;
            for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * (j + .5) / n, x = px + tx * a - tz * o, q = pz + tz * a + tx * o, zu = j < n && drin(x - tz * o * .3, q + tx * o * .3) && !gang.some(v => v !== g && Math.abs(v.boden - g.boden) < 1.6 && imGang(v, x, q, .06)); if (zu) { if (von < 0) von = j; continue; } if (von < 0) continue;
              const s0 = a0 + (a1 - a0) * von / n, s1 = a0 + (a1 - a0) * j / n; von = -1; G.platte([Q3(s0, o, fuss), Q3(s1, o, fuss), Q3(s1, o, oy), Q3(s0, o, oy)], [tz * o, 0, -tx * o], fw); } }
          if (!ganz) { G.art = [E.putz, 0, -1, 0]; G.platte([Q3(f0 * wl - c0 * hb, -hb, oy), Q3(f1 * wl - c1 * hb, -hb, oy), Q3(f1 * wl + c1 * hb, hb, oy), Q3(f0 * wl + c0 * hb, hb, oy)], [0, -1, 0], WEISS); }
        }
      }
      if (D && (wt === 1 || wt === 2)) { // gebogene Wände: viele kurze Stücke hintereinander teilen sich die Fensterachsen
        const n = seiten.length, an = i => { const s = seiten[i], v = seiten[(i + n - 1) % n]; return s !== v && [s, v].every(w => !w.art && w !== tuer && w.l < 2.7) && Math.abs(v.e[0] - s.a[0]) + Math.abs(v.e[1] - s.a[1]) < .1 && v.n[0] * s.n[0] + v.n[1] * s.n[1] > .75 && Math.abs(v.min - s.min) < .4; };
        const eins = seiten.findIndex((_, i) => !an(i)), i0 = Math.max(0, eins); for (let k = 0; k < n;) { const l = [seiten[(i0 + k) % n]]; while (++k < n && an((i0 + k) % n)) l.push(seiten[(i0 + k) % n]); const L = l.reduce((a, w) => a + w.l, 0); if (l.length < 3 || L < 3) continue; let u = 0; for (const w of l) { w.bogen = [L, u]; u += w.l; } }
      }
      const hwG = hw, stockG = stock, wtG = wt; for (const s of seiten) {
        const { a, e, n, l } = s, wt = s.blind ? 0 : wtG /* bekanntes Gebäude: eigene Fenster auf dieser Wand */, [lw, ub] = s.bogen || [l, 0], hw = D ? s.min - base : hwG, stock = D ? Math.max(1, Math.floor(hw / sh + .25)) : stockG, tf = s === tuer && !s.tore ? Math.floor(felder(l) * .5) : -1, hin = [n[0], 0, n[1]];
        if (D) { // über der niedrigsten Stelle: Giebel und schräge Oberkanten; an Nachbarhäusern ohne Fenster
          const O = s.oben, Q = (u, y) => [a[0] + (e[0] - a[0]) * u / l, y, a[1] + (e[1] - a[1]) * u / l], hg = !s.art && O.length === 3 && Math.abs(O[0][1] - O[2][1]) < .3 && Math.abs(O[1][0] - l / 2) < .13 * l ? O[1][1] - s.min : 0, yb = s.art === 3 ? Math.min(s.fuss, s.min) : s.min;
          G.art = [eb, wt === 2 ? 1 : wt, -1, hg > 1.2 ? hg : 0]; G.wand = [s.art ? 1.4 : l, hw + (hg > 1.2 ? hg * .62 : 0), sh, z];
          for (let i = 1; i < O.length; i++) { const [u0, y0] = O[i - 1], [u1, y1] = O[i], P = [[u0, yb], [u1, yb]]; if (y1 > yb + .02) P.push([u1, y1]); if (y0 > yb + .02) P.push([u0, y0]); if (P.length > 2 && u1 - u0 > .02) G.platte(P.map(p => Q(...p)), hin, fw, P.map(([u, y]) => [u * mk, (y - base) * mk])); }
          if (s.art === 1 && s.min > unten) G.platte([Q(0, unten), Q(l, unten), Q(l, s.min), Q(0, s.min)], hin, fw, [[0, unten - base], [l, unten - base], [l, hw], [0, hw]]);
          if (s.art) continue;
        }
        G.art = [eb, wt, tf, 0]; G.wand = [lw, hw, sh, z];
        // Je Fensterachse: im Hang liegende Stockwerke ohne Fenster (+), zur Talseite sichtbare Kellergeschosse mit Fenstern (-)
        const achsen = s.bogen ? 1 : felder(l), lage = []; if (wt) for (let c = 0; c < achsen; c++) { const g = [.15, .85].map(k => { const f = (c + k) / achsen; return H(a[0] + (e[0] - a[0]) * f + n[0] * .3, a[1] + (e[1] - a[1]) * f + n[1] * .3) - base; }), hoch = Math.max(...g); let k = 0; if (c !== tf) { while (k < stock && hoch > k * sh + .7) k++; if (!k && wt < 4) k = -Math.max(0, Math.floor((-hoch - .1) / sh)); } lage.push(k); }
        const stueck = (u0, u1, y0, y1, tiefer = 0) => { if (u1 - u0 < .02 || y1 - y0 < .02) return; const q = (u, y) => [a[0] + (e[0] - a[0]) * u / l, base + y, a[1] + (e[1] - a[1]) * u / l]; G.platte([q(u0, y0), q(u1, y0), q(u1, y1), q(u0, y1)], hin, fw, [[ub + u0, y0 + tiefer], [ub + u1, y0 + tiefer], [ub + u1, y1 + tiefer], [ub + u0, y1 + tiefer]].map(q => mk === 1 ? q : [q[0] * mk, q[1] * mk])); };
        const teil = (u0, u1, y0, y1) => { if (!lage.some(k => k)) return stueck(u0, u1, y0, y1); for (let c = 0, d; c < achsen; c = d) { d = c + 1; while (d < achsen && lage[d] === lage[c]) d++; const k = lage[c], p = Math.max(u0, c * l / achsen), q = Math.min(u1, d * l / achsen), y = k > 0 ? Math.max(y0, Math.min(y1, k * sh)) : y0; if (k > 0) { G.art = [eb, 0, -1, 0]; stueck(p, q, y0, y); } if (k < 0) { G.art = [eb, 1, -1, 0]; G.wand = [lw, hw - k * sh, sh, z]; } else G.art = [eb, wt, tf, 0]; stueck(p, q, y, y1, k < 0 ? -k * sh : 0); G.art = [eb, wt, tf, 0]; G.wand = [lw, hw, sh, z]; } };
        if (!s.tore) teil(0, l, unten - base, hw); else { let u = 0; for (const [t0, t1, ty] of s.tore.sort((p, q) => p[0] - q[0])) { if (t1 <= u) continue; const v = Math.max(u, t0); teil(u, v, unten - base, hw); teil(v, t1, Math.min(hw, ty - .12), hw); u = t1; } teil(u, l, unten - base, hw); }
        const ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, P = (u, y, t) => [a[0] + ux * u + n[0] * t, base + y, a[1] + uz * u + n[1] * t], cw = l / felder(l);
        const platte = (u0, u1, y0, y1, t, f, art) => { G.art = art; G.wand = [0, 0, 0, z]; G.platte([P(u0, y1, 0), P(u1, y1, 0), P(u1, y1, t), P(u0, y1, t)], [0, 1, 0], f); G.platte([P(u0, y0, 0), P(u1, y0, 0), P(u1, y0, t), P(u0, y0, t)], [0, -1, 0], f); G.platte([P(u0, y0, t), P(u1, y0, t), P(u1, y1, t), P(u0, y1, t)], hin, f); G.platte([P(u0, y0, 0), P(u0, y0, t), P(u0, y1, t), P(u0, y1, 0)], [-ux, 0, -uz], f); G.platte([P(u1, y0, 0), P(u1, y0, t), P(u1, y1, t), P(u1, y1, 0)], [ux, 0, uz], f); };
        if (tf >= 0 && wt === 1) { const m = (tf + .5) * cw; platte(m - .85, m + .85, 2.36, 2.46, .95, GRAU, [E.beton, 7, -1, 0]); platte(m - .75, m + .75, -.35, .04, .55, WEISS, [E.beton, 0, -1, 0]); }
        if (tf >= 0) { const q = T.nummern.find(q => q[0] > ax0 && q[0] < ax1 && q[1] > az0 && q[1] < az1 && drin(q[0], q[1])), u = (tf + 1) * cw; if (q && u < l - .2) T.hausnr.push([P(u, 1.95, .05), n, q[2]]); } // Hausnummer neben der Tür
        if (wt === 2 && l > 4 && tf >= 0) platte(.2, l - .2, sh - .28, sh - .12, .35, hell('#fff', 1), [E.beton, 0, -1, 0]);
        if (fahne & 4 && stock > 2 && l > 9 && s !== tuer && wt === 1) for (let c = 1; c < felder(l) - 1; c += 3) for (let k = 1; k < stock; k++) { const u0 = c * cw + .05, u1 = (c + 1) * cw - .05 + cw * .4, y = k * sh; if (s.tore && s.tore.some(([a, b, ty]) => u1 > a - .3 && u0 < b + .3 && y < ty + .6)) continue; /* keiner vor einer Durchfahrt */ if ([u0, (u0 + u1) / 2, u1].some(u => { const p = P(u, 0, 1); return M[stelle(p[0], p[2])] & 16 || H(p[0], p[2]) > base + y - 1.2; })) continue; /* kein Balkon über einer Rampe oder im Hang */ platte(u0, u1, y - .16, y, 1.35, hell('#fff', .95), [E.beton, 0, -1, 0]); platte(u0, u1, y + .1, y + .95, 1.35, hell(z < .5 ? '#eceae4' : '#b4b3ad', 1), [E.putz, 0, -1, 0]); }
        if ((D ? s.flach && hw > .4 : dach === 0) && typ !== 1) { G.art = [E.beton, 7, -1, 0]; G.platte([P(-.03, hw - .16, .05), P(l + .03, hw - .16, .05), P(l + .03, hw + .03, .05), P(-.03, hw + .03, .05)], hin, GRAU); }
      }
    }
    const nurS = +rc && DACHFARBEN[0][(rc & 31) - 1], rcF = +rc ? DACHFARBEN[1][(rc >> 5) - 1] && hell(DACHFARBEN[1][(rc >> 5) - 1], 3) : rc && hell(rc, 3), zf = bekannt ? bekannt.dach : nurS ? hell(nurS, 3) : +rc || !rc ? wahl(DACH) : hell(rc, 3), fenster = z > .3 ? 1 : 0;
    if (D) {
      const RAND = hell('#fff', .55), tief = p => [p[0], p[1] - .17, p[2]];
      for (const P of D.innen) { // Wände über einem tieferen Dach
        const n = normale(P), h = Math.hypot(n[0], n[2]); if (h < .9) continue; const e = [n[2] / h, -n[0] / h], U = P.map(p => p[0] * e[0] + p[2] * e[1]), u0 = Math.min(...U), l = Math.max(...U) - u0, y0 = Math.min(...P.map(p => p[1])), H1 = Math.max(...P.map(p => p[1])) - y0, voll = P.length === 4 && l > 3 && H1 > 2.3 && y0 > base + 1.5;
        G.art = [eb, wt === 2 ? 1 : wt, -1, 0]; G.wand = [voll ? l : 1.4, H1, sh, z]; G.flaeche([P], n, fw, p => [(p[0] * e[0] + p[2] * e[1] - u0) * mk, (p[1] - (voll ? y0 - .43 : base)) * mk]);
      }
      let first = null;
      for (const [R0, K0] of D.F) {
        let n = normale(R0[0]); if (n[1] < 0) n = n.map(v => -v); const eigen = Math.hypot(n[0], n[2]) > .13 && K0.some(k => k.some(f => f)), [R, K2] = eigen ? ueberstand(R0, K0, n, bekannt && bekannt.rand || (typ === 1 ? .45 : 1)) : [R0, K0], al = R.flat(), h = Math.hypot(n[0], n[2]), eben = n[1] > .9962, helm = !eben && bekannt && bekannt.helm && bekannt.helm(R0[0], base), blech = !!helm || !eben && (halle || typ === 3) && n[1] > .95;
        if (eben) { G.art = [E.flachdach, 0, -1, 0]; G.wand = [0, 0, 0, z]; G.flaeche(R, n, rcF || hell('#fff', 1.3), p => [p[0], -p[2]]); continue; }
        const e = [n[2] / h, 0, -n[0] / h], g = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], uv = p => [p[0] * e[0] + p[2] * e[2], p[0] * g[0] + p[1] * g[1] + p[2] * g[2]], Q2 = al.map(uv), u0 = Math.min(...Q2.map(q => q[0])), v0 = Math.min(...Q2.map(q => q[1])), br = Math.max(...Q2.map(q => q[0])) - u0, lang = Math.max(...Q2.map(q => q[1])) - v0;
        G.art = blech ? [E.flachdach, 0, -1, 0] : [E.dach, 3, -1, typ === 0 && z > .3 && al.length === 4 && Math.abs(Math.hypot(R[0][0][0] - R[0][1][0], R[0][0][2] - R[0][1][2]) - Math.hypot(R[0][2][0] - R[0][3][0], R[0][2][2] - R[0][3][2])) < .8 ? 1 : 0]; G.wand = blech ? [0, 0, 0, z] : [br, lang, 0, z];
        G.flaeche(R, n, helm ? helm : blech ? rcF || (nurS ? hell(nurS, 2.6) : hell('#fff', 1.15)) : zf, p => { const q = uv(p); return [q[0] - u0, q[1] - v0]; });
        if (eigen) { // Dachüberstand: Untersicht, Rinne und Ortgang
          G.art = [E.putz, 0, -1, 0]; G.wand = [0, 0, 0, z]; G.flaeche(R.map(r => r.map(tief)), n.map(v => -v), RAND, p => [p[0], -p[2]]);
          R.forEach((r, ri) => r.forEach((p, i) => { if (!K2[ri][i]) return; const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz); if (l < .1) return; const rinne = Math.abs(q[1] - p[1]) < .06 * l; G.art = [rinne ? E.beton : E.putz, rinne ? 7 : 0, -1, 0]; G.platte([tief(p), tief(q), q, p], [-dz, 0, dx], rinne ? GRAU : RAND); }));
        }
        for (const r of R0) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l > 2.4 && Math.min(p[1], q[1]) > D.first - .15 && (!first || l > first[2])) first = [p, q, l, n]; }
      }
      if (typ === 0 && !bekannt && first && r() < .75) { // Schornstein neben dem First
        const [p, q, l, n] = first, h = Math.hypot(n[0], n[2]), c = (q[0] - p[0]) / l, s = (q[2] - p[2]) / l, f = .25 + r() * .5, w = .25 + r() * .5, cx = p[0] + (q[0] - p[0]) * f + n[0] / h * w, cz = p[2] + (q[2] - p[2]) * f + n[2] / h * w, y1 = D.first, P = (u, v, y) => [cx + u * c - v * s, y, cz + u * s + v * c];
        G.art = [E.klinker, 0, -1, 0]; G.wand = [1, 9, 0, z]; for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) G.platte([[-1, y1 - 1.4], [1, y1 - 1.4], [1, y1 + .75], [-1, y1 + .75]].map(([t, y]) => P(ux * .38 + uz * t * .38, uz * .3 + ux * t * .3, y)), [ux * c - uz * s, 0, ux * s + uz * c], hell('#fff', 1.6)); G.art = [E.beton, 0, -1, 0]; G.platte([P(-.42, -.34, y1 + .75), P(.42, -.34, y1 + .75), P(.42, .34, y1 + .75), P(-.42, .34, y1 + .75)], [0, 1, 0], WEISS);
      }
    } else if (dach === 1 || dach === 2) {
      const [x0, z0, hl, hq, a] = [X + b[8][0] / 10, Z + b[8][1] / 10, b[8][2] / 10, b[8][3] / 10, b[8][4] / 1000], c = Math.cos(a), s = Math.sin(a), e = typ === 1 ? .12 : .42, P = (u, v, y) => [x0 + u * c - v * s, y, z0 + u * s + v * c], D2 = .17;
      const tr = oben - e * hd / hq, y1 = oben + hd, f = dach === 1 ? hl + .22 : Math.max(0, hl - hq), U = dach === 1 ? hl + .22 : hl + e, tief = p => [p[0], p[1] - D2, p[2]], RAND = hell('#fff', .55), quad = (A, B2, hin, f2, art) => { G.art = art; G.wand = [0, 0, 0, z]; G.platte([tief(A), tief(B2), B2, A], hin, f2); };
      for (const t of [1, -1]) {
        const A = P(-U, t * (hq + e), tr), B2 = P(U, t * (hq + e), tr), C = P(f, 0, y1), E2 = P(-f, 0, y1), lang = Math.hypot(hq + e, y1 - tr), fl = f > .05 ? [A, B2, C, E2] : [A, B2, C], hin = [-s * t, .3, c * t], u = f > .05 ? [[0, 0], [2 * U, 0], [U + f, lang], [U - f, lang]] : [[0, 0], [2 * U, 0], [U, lang]];
        G.art = [E.dach, 3, -1, typ === 0 ? fenster : 0]; G.wand = [2 * U, lang, 0, z]; G.platte(fl, hin, zf, t > 0 ? u.map(([p, q]) => [2 * U - p, q]) : u); G.art = [E.putz, 0, -1, 0]; G.platte(fl.map(tief), [s * t, -1, -c * t], RAND);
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
      const al = v2.flat(), i0 = G.p.length / 3; for (const p of al) G.ecke(p.x, oben, p.y, 0, 1, 0, +rc && rcF || hell('#fff', 1.3)); const dr = THREE.ShapeUtils.triangulateShape(v2[0], v2.slice(1)); for (const [a, b2, c] of dr) G.i.push(i0 + a, i0 + c, i0 + b2);
      if (dach === 3) { const i1 = G.p.length / 3; for (const p of al) G.ecke(p.x, oben - .35, p.y, 0, -1, 0, hell('#fff', 1.2)); for (const [a, b2, c] of dr) G.i.push(i1 + a, i1 + b2, i1 + c); }
    }
    if (++zahl % 25 === 0) yield;
  }
  if (d.v) solar(G, d.v, X, Z);
  Friedhof.bauen(T, gr); Parks.bauen(T, gr, G, sperren); if (T.garten) { yield; yield* Gaerten.bauen(T, gr, { G, Y, gitter, M, stelle, sperren, dach: rc => +rc ? DACHFARBEN[1][(rc >> 5) - 1] ? hell(DACHFARBEN[1][(rc >> 5) - 1], 3) : null : rc ? hell(rc, 3) : null }); }
  if (T.buden.length) { yield; Buedchen.bauen(T, gr, sperren); }
  if (T.tanken.length) { yield; Tanken.bauen(T, gr, sperren); }
  if (T.maerkte.length || T.wagenbox.length) { yield; Maerkte.bauen(T, gr, sperren); }
  if (T.leitung) { yield; Oberleitung.bauen(T, gr, sperren); } Rennbahn.bauen(T, gr, sperren);
  if (T.strasse.length) { yield; yield* Strassenbild.bauen(T, gr, sperren, (x, z) => M[stelle(x, z)] & 93); }
  if (T.felder.length || T.geraete.length) { yield; Sport.bauen(T, gr, ding, (a, b, c, e) => { const l = Math.hypot(c - a, e - b); for (let s = 0; s <= l + .01; s += .5) sperren(a + (c - a) * s / (l || 1), b + (e - b) * s / (l || 1), .2); }); }
  const hm = G.mesh(hausMat); if (hm) { hm.castShadow = hm.receiveShadow = true; gr.add(hm); } const ym = Y.mesh(hausMat); if (ym) { ym.receiveShadow = true; gr.add(ym); }
  yield;

  // Bäume: vermessene Einzelbäume, dazu Unterholz und Gartenbüsche; ohne Vermessung wachsen Wald und Gärten zufällig
  const fern = [], setzen = (x, z, art, s, hf) => { const y = H(x, z) - .05, w = r() * 6.283, t = r(); ding('b' + art, x, y, z, w, s, hf, 0, t * 6 | 0); fern.push([x, y, z, s, w, art, t, hf]); };
  const pflanzen = (x, z, art, s) => { if (M[stelle(x, z)] & 155 || x < X || z < Z || x >= X + K || z >= Z + K || Radnetz.verdeckt(x, z) || Strassenbild.besetzt(T, x, z)) return; setzen(x, z, art, s, .88 + r() * .28); if (art < 4) sperren(x, z, .05); };
  const laub = () => { const q = r(); return q < .45 ? 0 : q < .72 ? 1 : 2; };
  for (let i = 0; i < baeume.length; i++) { setzen(...baeume[i]); if (i % 1500 === 1499) yield; }
  Golf.bauen(T, ding); if (T.garten) for (const [x, z, s] of T.garten.busch) pflanzen(x, z, 4, s);
  if (!vermessen) for (let i = 0; i < d.g.length; i += 3) pflanzen(X + d.g[i] / 10, Z + d.g[i + 1] / 10, d.g[i + 2] ? 3 : laub(), .55 + r() * .4);
  const bruchteil = v => v - Math.floor(v), wo = FERN ? 11 : 8, wst = (x, z) => 4 * (((z - Z + 40) * ws | 0) * WN + ((x - X + 40) * ws | 0));
  for (let z = Z; z < Z + K; z += wo) for (let x = X; x < X + K; x += wo) {
    const a = x + r() * wo, b = z + r() * wo, m = wst(a, b), zu = r(), q = r();
    if (vermessen) { if (zu < (gruen[m] > 127 ? .30 : gruen[m + 1] > 127 && gruen[m + 2] > 127 ? .45 : gruen[m + 1] > 127 ? .03 : 0)) pflanzen(a, b, 4, .45 + q * .8); continue; }
    if (gruen[m] > 127) { if (zu < .86) pflanzen(a, b, q < .5 ? 1 : q < .74 ? 0 : q < .9 ? 2 : 3, .85 + r() * .75); else pflanzen(a, b, 4, .5 + r() * .7); } else if (gruen[m + 1] > 127 && zu < .17) { if (q < .5) pflanzen(a, b, 4, .5 + r() * .8); else pflanzen(a, b, q < .92 ? laub() : 3, .3 + r() * .35); }
  }
  if (vermessen) { const wb = FERN ? 3 : 2.3, rb = zufall(kx * 613 + kz * 89); for (let z = Z; z < Z + K; z += wb) for (let x = X; x < X + K; x += wb) { const a = x + rb() * wb, b = z + rb() * wb, q = rb(), m = wst(a, b); if (gruen[m + 2] < 128 || gruen[m + 1] > 89) continue; if (gruen[m] > 40) { if (q < .6) pflanzen(a, b, 4, .42 + bruchteil(q * 7.3) * .5); } else if (q < .42) pflanzen(a, b, 4, .22 + q * 1.05); } } // Beete und Sträucher in den Gärten und Parks
  yield; fernBaeume(fern, cx, cz, gr);
  yield;

  // Bildchen für die Minikarte
  T.karte = leinwand(320, 320, g => {
    const s = .64; rund(g); g.fillStyle = '#dfe2d2'; g.fillRect(0, 0, 320, 320); flaechenMalen(g, FLAECHE, s, 0); Baeche.malen(g, T, '#9cc3dc', s, X, Z, 0);
    Sport.malen(g, T, '#9cc686', s, X, Z, 0, F => F.belag < 2); Sport.malen(g, T, '#dba489', s, X, Z, 0, F => F.belag > 1 && F.belag < 5); Sport.malen(g, T, '#93b7dc', s, X, Z, 0, F => F.belag === 5);
    Gaerten.malen(g, T, '#a0968c', s, X, Z, 0, 'karte'); g.fillStyle = '#a0968c'; for (const b of d.b) { pfad(g, umriss(b), s); g.fill('evenodd'); }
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
  for (const T of kacheln.values()) if (T.linien) T.linien.visible = SICHT > 700 || abstand(T, x, z) < 260; // auf dem Handy: Linien nur in der Nähe
  for (const [s, T] of kacheln) if (abstand(T, x, z) > SICHT + 260) {
    kacheln.delete(s); szene.remove(T.gruppe); T.weg = true;
    T.gruppe.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry) o.geometry.dispose(); }); if (T.bodenMat) T.bodenMat.weg(); kachelStand++;
  }
  for (const s of dateien.keys()) { const [i, j] = s.split('_').map(Number); if (Math.hypot(i * 3000 + 1500 - x, j * 3000 + 1500 - z) > 4500) dateien.delete(s); }
}
/** Kacheln im Umkreis r neu bauen, z. B. wenn ein Parkplatz zum Festplatz wird */
function kachelNeu(x, z, r) {
  for (const [s, T] of kacheln) if (!T.leer && abstand(T, x, z) < r) { kacheln.delete(s); szene.remove(T.gruppe); T.weg = true; T.gruppe.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry) o.geometry.dispose(); }); if (T.bodenMat) T.bodenMat.weg(); kachelStand++; }
}
function weiterbauen(ms, x, z) {
  const ende = performance.now() + ms;
  while (bauliste.length && performance.now() < ende) {
    let T = bauliste[0]; for (const q of bauliste) if (abstand(q, x, z) < abstand(T, x, z)) T = q;
    if (T.weg || T.bau.next().done) { bauliste.splice(bauliste.indexOf(T), 1); T.bau = null; if (!T.weg) { szene.add(T.gruppe); T.gruppe.traverse(o => { o.updateMatrixWorld(); if (o.isMesh) o.matrixAutoUpdate = false; }); kachelStand++; } }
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
  const raum = Unten.boden(x, z, y); if (raum) return raum;
  const g = H(x, z), auf = Math.abs(g - y) < .3 && wegHier(x, z) ? .4 : .75; let deck = null, bd = 1e9, bm = 1e9, treppe = null, graben = null; // wer auf einem Weg fährt, steigt nicht auf die Rampe daneben
  // von mehreren Rampen übereinander zählt die, auf der man schon fährt
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
    const T = kachelBei(x + dx, z + dz); if (!T || !T.decks || dx + dz && T === kachelBei(x, z)) continue;
    for (const [ax, az, ah, bx, bz, bh, b, , fb, stufen, trog] of T.decks) {
      const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); if (f < -.15 || f > 1.15) continue;
      const k = Math.min(1, Math.max(0, f)), q = Math.hypot(x - ax - ux * f, z - az - uz * f); if (q > b) continue;
      const h = ah + (bh - ah) * k; if (!(h < y + auf && (h > g - .5 || g > y + 1.5 || trog))) continue; if (trog) { if (graben == null || h > graben) graben = h; continue; } if (q < Math.max(fb, .9)) bm = Math.min(bm, Math.abs(h - y)); const fern = Math.abs(h - y) + (f === k ? 0 : .4); /* neben dem Ende eines Stücks zählt eher das, auf dem man wirklich steht */ if (fern < bd) { bd = fern; deck = h; treppe = stufen ? Math.atan2(ux * (ah - bh), -uz * (ah - bh)) : null; } // Treppe: Kurs nach unten
    }
  }
  if (graben != null && !(deck > graben + 1.5)) return { y: graben, deck: true, mitte: true, treppe: null, trog: true }; // Boden eines Gleistrogs, außer man fährt auf einer Brücke darüber
  return deck == null ? { y: g, deck: false } : { y: g > deck && g < deck + .5 ? g : deck, deck: true, mitte: bm < Math.abs(deck - y) + .3, treppe }; // in Kurven zählt jedes der angrenzenden Stücke als Fahrbahn
}
const wegHier = (x, z) => { const T = kachelBei(x, z); return !!(T && T.maske && T.maske[((z - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - T.kx * K + 40) * T.ms | 0)] & 32); };
/** Steckt man hier in einer aufgeschütteten Rampe oder stößt den Kopf an einer niedrigen Brücke an? */
function imDamm(x, z, y) {
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
    const T = kachelBei(x + dx, z + dz); if (!T || !T.decks || dx + dz && T === kachelBei(x, z)) continue;
    for (const L of [T.decks, T.daemme]) for (const [ax, az, ah, bx, bz, bh, b, frei] of L) {
      if (Math.max(ah, bh) < y + .75) continue; const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); if (f < 0 || f > 1 || Math.hypot(x - ax - ux * f, z - az - uz * f) > b) continue;
      const h = ah + (bh - ah) * f; if (h > y + .75 && (!frei || h - frei < y + 1.7)) return true;
    }
  }
  return false;
}
/** Alles, was im Umkreis r über einem Fahrer auf Höhe y hängt: Decks und Decken von Hausdurchfahrten */
function decken(x, z, y, r) {
  const l = []; for (const T of kacheln.values()) { if (!T.decks || abstand(T, x, z) > r) continue;
    for (const L of [T.decks, T.daemme]) for (const d of L) if (Math.max(d[2], d[5]) > y + 1.2 && Math.min(d[0], d[3]) - d[6] < x + r && Math.max(d[0], d[3]) + d[6] > x - r && Math.min(d[1], d[4]) - d[6] < z + r && Math.max(d[1], d[4]) + d[6] > z - r) l.push(d);
    for (const d of T.gaenge) if (d[2] > y + 1.2 && Math.min(d[0], d[3]) - d[6] < x + r && Math.max(d[0], d[3]) + d[6] > x - r && Math.min(d[1], d[4]) - d[6] < z + r && Math.max(d[1], d[4]) + d[6] > z - r) l.push(d), l.haus = true; }
  return l;
}
/** Unterkante der niedrigsten Decke aus decken() über einem Punkt; l.damm: Oberkante eines massiven Damms dort */
function decke(l, x, z, y) {
  let u = 1e9; l.damm = -1e9; for (const [ax, az, ah, bx, bz, bh, b, dick, voll] of l) { const ux = bx - ax, uz = bz - az, f = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1); if (f < 0 || f > 1 || Math.hypot(x - ax - ux * f, z - az - uz * f) > b) continue; const h = ah + (bh - ah) * f - dick; if (voll && !dick) l.damm = Math.max(l.damm, h); else if (h > y + 1.2 && h < u) u = h; }
  return u;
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
/** Wie hoch ragt an dieser Stelle ein Haus auf? (für die Kamera auf Brücken) */
function dachHoehe(x, z) {
  let h = -1e9;
  for (const [dx, dz] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const T = kachelBei(x + dx, z + dz); if (!T || !T.dach || dx + dz && T === kachelBei(x, z)) continue;
    for (const [x0, x1, z0, z1, oben, R] of T.dach) { if (x < x0 || x > x1 || z < z0 || z > z1 || oben < h) continue; let q = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > z !== R[j][1] > z && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) q = !q; if (q) h = oben; } }
  return h;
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
