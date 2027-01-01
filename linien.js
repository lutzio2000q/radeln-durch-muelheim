'use strict';
// Linienfahrzeuge: Bus als Form, Anzeige mit Linie und Ziel und der Linienweg Meter für Meter, angeglichen an Straßen und Gleise der geladenen Kacheln. Gefahren wird in verkehr.js.
const Linien = (() => {
  const formen = {}, tafeln = new Map(), LANG = 12, VORN = 2.7, RAD = 5.9, HINTEN = LANG - VORN - RAD, HALB = 1.275, BUS = { LANG, VORN, RAD, HINTEN, HALB }, TAXIBUS = { LANG: 4.9, VORN: .83, RAD: 3.1, HINTEN: .97, HALB: .96 }; // Länge, Überhang vorn, Radstand, Überhang hinten, halbe Breite

  // ---------- Stadtbus, 12 m: Mitte im Ursprung, vorn ist +x, rechts (Türen) ist +z
  function bus(art) {
    if (formen[art]) return formen[art]; const f = art ? '#e6e8e6' : '#f0c419', unten = art ? '#8c1d22' : '#3b4146', L = LANG, B = HALB, u = .34, o = 3.02, t = [], glas = [.07, .1, 0], hell = [.08, 0, 1.7], P = new THREE.Shape(), r = .28;
    P.moveTo(-B, u); P.lineTo(B, u); P.lineTo(B, o - r); P.quadraticCurveTo(B, o, B - r, o); P.lineTo(-B + r, o); P.quadraticCurveTo(-B, o, -B, o - r); P.closePath(); t.push([new THREE.ExtrudeGeometry(P, { depth: 1, bevelEnabled: false, curveSegments: 4 }).rotateY(Math.PI / 2), f, [-L / 2 + .04, 0, 0], [L - .34, 1, 1], LACK]);
    { const G = new THREE.BoxGeometry(1, 1, 1, 1, 3, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { p.setX(i, .5 - Math.max(0, p.getY(i) + .1) * .42); p.setZ(i, p.getZ(i) * .93); } G.computeVertexNormals(); t.push([G, f, [L / 2 - .17, (u + o) / 2 - .02, 0], [.34, o - u - .05, B * 2], LACK]); }
    t.push([kiste, unten, [0, u + .1, 0], [L - .5, .24, B * 2 + .02], PLA], [kiste, '#d5d8d6', [-.4, o + .02, 0], [L - 1.6, .06, B * 1.6], PLA], [kiste, '#c6cac8', [-1.6, o + .16, 0], [2.6, .26, 1.7], PLA], [kiste, '#c6cac8', [2.4, o + .1, 0], [1.1, .16, 1.2], PLA]);
    t.push([kiste, '#12171b', [-.12, 1.86, 0], [L - .55, 1.16, B * 2 + .014], glas]); const n = 8, d = (L - .9) / n, tuer = new Set([0, 4, 7]); // Fensterband mit Türen rechts: hinten, Mitte, vorn
    for (let i = 0; i < n; i++) for (const z of [-1, 1]) { const x = -L / 2 + .42 + d * (i + .5); if (z > 0 && tuer.has(i)) { t.push([kiste, '#20262b', [x, 1.40, z * (B + .010)], [d * .94, 2.02, .03], glas]); for (const s of [-.24, .24]) t.push([kiste, '#39434c', [x + d * s, 1.42, z * (B + .028)], [d * .40, 1.80, .012], hell]); } else t.push([kiste, '#39434c', [x, 1.88, z * (B + .012)], [d - .12, .98, .012], hell]); }
    t.push([kiste, '#0d1114', [L / 2 - .012, 1.66, 0], [.06, 1.46, B * 1.78], glas, [0, 0, .045]], [kiste, '#0d1114', [L / 2 - .058, 2.66, 0], [.06, .44, B * 1.72], glas, [0, 0, .06]], [kiste, '#dfe3e2', [L / 2 + .004, .74, 0], [.03, .06, B * 1.1], MET], [kiste, '#0d1114', [-L / 2 + .03, 2.05, 0], [.03, .8, B * 1.5], glas], [kiste, unten, [-L / 2 + .02, .95, 0], [.05, .8, B * 1.2], PLA]);
    for (const z of [-1, 1]) t.push([kiste, '#fff6dc', [L / 2 + .012, .72, z * .92], [.03, .15, .36], [.2, 0, 9]], [kiste, '#c01010', [-L / 2 + .015, 1.12, z * 1.1], [.04, .42, .14], [.3, 0, 1.4]], [kiste, '#15181a', [L / 2 + .12, 2.28, z * 1.40], [.12, .40, .16], PLA], [kiste, '#15181a', [L / 2 - .02, 2.55, z * 1.32], [.26, .04, .05], PLA]);
    for (const x of [L / 2 - VORN, L / 2 - VORN - RAD]) for (const z of [-1, 1]) t.push([kiste, '#14171a', [x, .62, z * (B - .05)], [1.24, .74, .14], PLA], [rohr, '#191b1d', [x, .48, z * (B - .13)], [.48, .29, .48], [.85, 0, 0], [Math.PI / 2, 0, 0]], [rohr, '#9ea4a6', [x, .48, z * (B - .12)], [.25, .30, .25], MET, [Math.PI / 2, 0, 0]]);
    return formen[art] = form(t);
  }

  // ---------- Anzeige: Linie und Ziel in Bernstein auf Schwarz
  function schrift(text) {
    if (!tafeln.has(text)) {
      if (tafeln.size > 26) { const [k, v] = tafeln.entries().next().value; tafeln.delete(k); v.map.dispose(); v.dispose(); }
      const [nr, ziel] = text.split('|'), c = leinwand(480, 80, g => { g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, 480, 80); g.fillStyle = '#ffb21a'; g.textBaseline = 'middle'; g.font = '800 62px Overpass,sans-serif'; g.fillText(nr, 12, 46, 150); const b = Math.min(150, g.measureText(nr).width) + 34; g.font = '600 50px Overpass,sans-serif'; g.fillText(ziel, b, 45, 468 - b); }), t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tafeln.set(text, pbr({ map: t, roughness: .3, emissive: '#fff', emissiveMap: t, emissiveIntensity: 1 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=texture2D(map,vMapUv).rgb*(.02+uNacht*.8);'); }, 'laden')); // gleicher Farbstoff wie die Ladenschilder
    } const m = tafeln.get(text); tafeln.delete(text); tafeln.set(text, m); return m;
  }
  /** Flächen [x, y, z, Breite, Drehung, Neigung]; Höhe ist ein Sechstel der Breite */
  function schildForm(art) {
    const s = 'schild' + art; if (formen[s]) return formen[s]; const V = Math.PI / 2, l = { taxi: [[1.50, 1.52, 0, .85, V, .25], [-.35, 1.18, .985, 1.15, 0, 0], [-.35, 1.18, -.985, 1.15, 2 * V, 0]], bus: [[LANG / 2 - .022, 2.67, 0, 1.95, V, .06], [3.35, 2.68, HALB + .03, 1.5, 0, 0], [-LANG / 2 - .01, 2.66, 0, 1.2, -V, 0]], tram: [[3.83, 3.08, 0, 1.3, V, .3], [2.2, 2.74, 1.18, 1.35, 0, 0], [2.2, 2.74, -1.18, 1.35, 2 * V, 0]], ubahn: [[6.17, 3.02, 0, 1.75, V, .2], [3.8, 3.07, 1.345, 1.3, 0, 0], [3.8, 3.07, -1.345, 1.3, 2 * V, 0]], zug: [[8.97, 3.82, 0, 1.6, V, .3], [5.4, 3.46, 1.44, 1.6, 0, 0], [5.4, 3.46, -1.44, 1.6, 2 * V, 0]] }[art], pos = [], nor = [], uv = [], ix = [];
    for (const [x, y, z, b, dreh, neig] of l) { const g = new THREE.PlaneGeometry(b, b / 6).rotateY(dreh).rotateZ(neig).translate(x, y, z), n = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return formen[s] = g;
  }
  const beschriften = (m, art, M) => { const t = new THREE.Mesh(schildForm(art), schrift(M.linie + '|' + M.ziel.replace(/^Mülheim Hauptbahnhof$/, 'Hauptbahnhof'))); m.add(t); return t; };

  // ---------- Linienweg: jeder Meter mit Lage, Höhe und der Straße oder dem Gleis dort
  function stuecke(T) {
    if (T.linienwege) return T.linienwege; const s = [], g = []; for (const w of [...T.wege, ...(T.trogGleise || [])]) { const l = w.k >= BAHN ? g : w.k <= ZUFAHRT || w.k === FUSSZONE || w.k === RADWEG ? s : null; if (l) for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], dx = w.p[i][0] - ax, dz = w.p[i][1] - az, L = Math.hypot(dx, dz); if (L > .05) l.push([ax, az, dx / L, dz / L, L, w.h ? w.h[i - 1] : null, w.h ? w.h[i] : null, w]); } } return T.linienwege = { s, g };
  }
  function finden(T, art, x, z, ux, uz, weit, trog) { // nächstes Stück, das etwa in dieselbe Richtung läuft
    let best = null, bd = weit; for (const e of stuecke(T)[art ? 'g' : 's']) { if (trog && e[7].innen == null) continue; const vx = x - e[0], vz = z - e[1], f = Math.max(0, Math.min(e[4], vx * e[2] + vz * e[3])), d = Math.hypot(vx - e[2] * f, vz - e[3] * f); if (d > bd + .4) continue; const c = Math.abs(ux * e[2] + uz * e[3]); if (c < .75) continue; const m = d + (1 - c) * 4 + (e[7].k === FUSSZONE || e[7].k === RADWEG ? 1 : 0) - (e[7].innen != null ? .4 : 0); if (m < bd) { bd = m; best = [e, f]; } } return best;
  }
  /** Kleine Kreisverkehre, die der Linienweg mitten durchschneidet: Mitte, Bogen nach rechts, halbe Länge */
  const KLEINKREISEL = [[-626.4, -169.2, 5, 13]];
  class Weg {
    constructor(M) { this.M = M; this.t = new Map(); this.alt = null; }
    /** { x, z, ux, uz, h, y, k, b, einbahn, T, tief } am Meter i */
    m(i) {
      const da = this.t.get(i); if (da) return da; const M = this.M, s = Math.max(0, Math.min(M.lang, i)); let [x, z, ux, uz] = Fahrplan.punktBei(M, s), tief = 0; for (const [a, b] of M.tief) if (s > a && s < b) tief = Math.max(tief, Math.min(s - a < 1 && a < 1 ? 99 : s - a, b > M.lang - 1 ? 99 : b - s));
      if (M.art === 0) { let sx = 0, sz = 0; for (const e of [-3, -1.5, 0, 1.5, 3]) { const p = Fahrplan.punktBei(M, Math.max(0, Math.min(M.lang, s + e))); sx += p[0]; sz += p[1]; } const a = Fahrplan.punktBei(M, Math.max(0, s - 3)), b = Fahrplan.punktBei(M, Math.min(M.lang, s + 3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); x = sx / 5; z = sz / 5; if (l > .5) { ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l; } }
      if (M.art === 0 && !M.robo) for (const [kx, kz, a, w] of KLEINKREISEL) { const vx = x - kx, vz = z - kz, t = vx * ux + vz * uz, q = vz * ux - vx * uz; if (Math.abs(t) > w || Math.abs(q) > 4) continue; const e = Math.PI / 2 / w, r = Math.max(q, a * Math.cos(t * e) ** 2) - q, k = r > 0 ? -a * e * Math.sin(2 * t * e) : 0, l = Math.hypot(1, k); x -= uz * r; z += ux * r; [ux, uz] = [(ux - uz * k) / l, (uz + ux * k) / l]; } // rechts um die Insel herum
      const T = kachelBei(x, z), fertig = T && T.fertig && T.wege, g = fertig && !(tief > 24 && M.art) ? finden(T, M.art, x, z, ux, uz, M.art ? 1.6 : tief ? 1.5 : 4, tief && M.art) : null; if (g && !M.art) tief = 0; // Unterführungen gibt es im Spiel, lange Tunnel nicht
      const r = { x, z, ux, uz, h: null, k: WOHN, b: 6, einbahn: 0, T, tief, treffer: !!g };
      if (g) { const [e, f] = g; r.h = e[5] != null ? e[5] + (e[6] - e[5]) * f / e[4] : null; r.k = e[7].k; r.b = e[7].b; r.kreis = !!e[7].kreis; if (M.robo) r.tempo = e[7].tempo; r.innen = e[7].innen; r.einbahn = e[7].einbahn; if (M.art) { r.x = e[0] + e[2] * f; r.z = e[1] + e[3] * f; } } else if (this.alt && M.art === 0) { r.k = this.alt.k; r.b = this.alt.b; r.kreis = this.alt.kreis; r.einbahn = this.alt.einbahn; r.h = this.alt.h; }
      if (M.art === 0 && fertig) r.gleise = this.gleise(T, r);
      if (M.art) r.y = r.h != null ? r.h + (M.art === 1 ? .13 : .3) : H(r.x, r.z) - Math.min(7, tief * .13) + (M.art === 1 ? .13 : .3);
      const u = M.art ? Unten.schiene(r.x, r.z) : null; if (u) { const v = r.ux * u.ux + r.uz * u.uz < 0 ? -1 : 1; Object.assign(r, { x: u.x, z: u.z, ux: u.ux * v, uz: u.uz * v, h: u.y, y: u.y + (M.art === 1 ? .13 : .3), tief: 0, unten: true }); }
      const t = M.art && tief > 0 && !g && !u ? this.tunnel(s) : null; if (t != null) r.y = t + (M.art === 1 ? .13 : .3);
      let sicher = fertig; if (t == null && M.art && tief > 0 && tief < 60 && !g && !u) { const [a, b] = M.tief.find(([a, b]) => s > a && s < b); for (let q = Math.floor(Math.min(16, tief - 1, (b - a) / 2)); q > -4; q--) { const e = this.m(Math.round(s - a <= b - s ? a + q : b - q)); if (!e.T?.fertig) sicher = false; if (e.treffer) { if (e.innen != null) r.y = e.y; break; } } } // weiter drinnen bleibt es auf der Höhe des Tunnelanfangs
      if (g) this.alt = r; if (sicher) { this.t.set(i, r); if (this.t.size > 420) for (const k of this.t.keys()) if (Math.abs(k - i) > 200) this.t.delete(k); } return r;
    }
    /** Schienenhöhe im Tunnel: gleitet zwischen den gebauten Haltestellen und den Tunnelmündern (werkzeuge/2z_u18.py); null, wenn beides fehlt */
    tunnel(s) {
      const M = this.M, n = M.tief.findIndex(([a, b]) => s > a && s < b); if (n < 0) return null; this.tunnels ??= []; let A = this.tunnels[n];
      if (!A) {
        const [a, b] = M.tief[n], P = [], l = []; for (let q = Math.max(0, Math.floor(a) - 25); q < Math.min(M.lang, b + 25); q++) { const p = Fahrplan.punktBei(M, q), u = Unten.schiene(p[0], p[1]); P.push([q, p[0], p[1]]); if (u) l.push([q, u.y]); }
        for (const m of Fahrplan.muender) for (const i of [0, 3]) { const x = m[i] / 10, z = m[i + 1] / 10; let best = null, bd = 2; for (const p of P) { const d = Math.hypot(p[1] - x, p[2] - z); if (d < bd) { bd = d; best = p[0]; } } if (best != null && !l.some(e => Math.abs(e[0] - best) < 2)) l.push([best, m[i + 2] / 10]); }
        A = this.tunnels[n] = l.sort((p, q) => p[0] - q[0]);
      }
      if (!A.length) return null; let i = A.findIndex(e => e[0] > s); if (i < 0) return A[A.length - 1][1]; if (!i) return A[0][1];
      const [p, q] = [A[i - 1], A[i]], l = q[0] - p[0], neigung = (a, b) => a && b && b[0] - a[0] < 24 ? (b[1] - a[1]) / (b[0] - a[0]) : 0; if (l < 24) return p[1] + (q[1] - p[1]) * (s - p[0]) / l;
      const r = Math.min(20, l / 4), m0 = neigung(A[i - 2], p), m1 = neigung(q, A[i + 1]), v = (q[1] - p[1] - r * (m0 + m1) / 2) / (l - r), t = s - p[0], e = l - t; // gleichmäßig geneigt, an beiden Enden ausgerundet
      return t < r ? p[1] + m0 * t + (v - m0) * t * t / 2 / r : e < r ? q[1] - m1 * e - (v - m1) * e * e / 2 / r : p[1] + r * (m0 + v) / 2 + v * (t - r);
    }
    /** Straßenbahngleise längs der Straße: [eigenes Gleis, Gegengleis] als Abstand nach rechts von der Straßenmitte, sonst null */
    gleise(T, r) {
      const l = []; for (const [ax, az, ux, uz, L, , , w] of stuecke(T).g) { if (w.k !== TRAM) continue; const vx = r.x - ax, vz = r.z - az, f = Math.max(0, Math.min(L, vx * ux + vz * uz)), ex = ux * f - vx, ez = uz * f - vz, d = Math.hypot(ex, ez); if (d < 6 && Math.abs(ux * r.ux + uz * r.uz) > .93) l.push(-ex * r.uz + ez * r.ux); }
      l.sort((a, b) => b - a); const rand = r.b / 2 + 1.2, a = l.find(q => q < rand); if (a == null) return null; const g = l.find(q => q < a - 1.8); // das rechte ist das eigene
      const frei = o => untergrund(r.x - r.uz * (o + 1.35), r.z + r.ux * (o + 1.35)) !== 'haus'; return g != null && a > -1 ? [Math.max(a, g + (frei(g + 2.75) ? 2.75 : 2.45)), g] : a > -.6 ? [a, null] : [null, a];
    }
    /** Dazwischen gleitend */
    ort(s) { const i = Math.floor(s), f = s - i, a = this.m(i), b = this.m(i + 1), g = (u, v) => u + (v - u) * f; return { x: g(a.x, b.x), z: g(a.z, b.z), y: g(a.y, b.y), ux: a.ux, uz: a.uz, h: a.h != null && b.h != null ? g(a.h, b.h) : f < .5 ? a.h : b.h, tief: g(a.tief, b.tief), w: a, T: a.T, dicht: i >= 0 && s <= this.M.lang }; }
    /** Knick in Bogenmaß zwischen den Stellen a und b, rechts herum positiv */
    knick(a, b) { const n = s => Fahrplan.punktBei(this.M, Math.max(0, Math.min(this.M.lang, s))), p = n(a), q = n(b); return Math.atan2(p[2] * q[3] - p[3] * q[2], p[2] * q[2] + p[3] * q[3]); }
    /** Höchstgeschwindigkeit wegen Kurven auf den nächsten Metern; quer: erträgliche Querbeschleunigung */
    kurven(s, v, quer, brems, mind) { let best = v; const weit = Math.min(60, v * v / 2 / brems + 8), i0 = Math.floor(s / 2) * 2; this.kv ??= new Map(); for (let i = i0; i < s + weit; i += 2) { let k = this.kv.get(i); if (k === undefined) { const w = Math.abs(this.knick(i - 5, i + 5)); k = w < .06 ? 99 : Math.max(mind, Math.sqrt(quer * 10 / w)); this.kv.set(i, k); } if (k < 99) best = Math.min(best, Math.sqrt(k * k + 2 * brems * Math.max(0, i - s - 3))); } return best; }
  }
  return { bus, beschriften, Weg, gleise: (T, r) => Weg.prototype.gleise(T, r), BUS, TAXIBUS };
})();
