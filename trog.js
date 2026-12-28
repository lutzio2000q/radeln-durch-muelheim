'use strict';
// Gleiströge und Tunnelmünder (werkzeuge/troege.py): Hier kommt die Bahn aus dem Tunnel und fährt in einem Graben mit senkrechten Wänden nach oben.
// Das Geländeraster kennt ihn nicht: Im Bodennetz sind die Zellen ausgeschnitten, Boden, Wände, Tor und der Anfang des Tunnels kommen von hier.
const Trog = (() => {
  const TOR = 4.6; // lichte Höhe
  function lesen(T, e, X, Z) {
    T.troege = (e || []).map(t => ({
      bahn: t.b, zellen: t.c || [], rest: t.d || [],
      boden: (t.f || []).map((v, i) => v / 100 + (i % 3 ? i % 3 === 1 ? Z : 0 : X)),
      wand: Array.from({ length: (t.w || []).length / 7 }, (_, i) => { const v = t.w.slice(i * 7, i * 7 + 7); return { a: [X + v[0] / 100, Z + v[1] / 100], b: [X + v[2] / 100, Z + v[3] / 100], ha: v[4] / 100, hb: v[5] / 100, ende: v[6] === 2 }; }),
      gleise: (t.g || []).map(([innen, ...v]) => ({ innen, p: Array.from({ length: v.length / 3 }, (_, i) => [X + v[i * 3] / 100, Z + v[i * 3 + 1] / 100]), h: Array.from({ length: v.length / 3 }, (_, i) => v[i * 3 + 2] / 100) })),
      tor: t.t ? { x: X + t.t[0] / 100, z: Z + t.t[1] / 100, h: t.t[2] / 100, rx: t.t[3], rz: t.t[4], von: t.t[5] / 100, bis: t.t[6] / 100, o0: t.t[7] / 100, o1: t.t[8] / 100, i0: t.t[9] / 100, i1: t.t[10] / 100, tief: t.t[11] / 100, hi: t.t[12] / 100, dach: t.t[13] } : null,
      dach: (t.r || []).map((v, i) => v / 100 + (i % 3 ? i % 3 === 1 ? Z : 0 : X)), saum: Array.from({ length: (t.s || []).length / 8 }, (_, i) => t.s.slice(i * 8, i * 8 + 8).map((v, k) => v / 100 + (k > 3 ? 0 : k % 2 ? Z : X))),
    }));
    T.trogGleise = T.troege.flatMap(t => t.gleise.map(g => ({ k: t.bahn ? BAHN : TRAM, b: 2.6, n: '', p: g.p, h: g.h, innen: g.innen })));
  }
  /** Bodennetz: diese Zellen (5 m) fallen weg, dafür kommen die Reste rund um den Trog und der Deckel flacher Tunnelröhren (x, z, Höhe) */
  function schneiden(T, X, Z) { if (!T.troege.length) return null; const weg = new Set(), rest = [], dach = []; for (const t of T.troege) { for (const c of t.zellen) weg.add(c); for (let i = 0; i < t.rest.length; i += 2) rest.push(X + t.rest[i] / 100, Z + t.rest[i + 1] / 100); dach.push(...t.dach); } return { weg, rest, dach }; }
  /** Höhe des Trogbodens an dieser Stelle, sonst null: Das Geländeraster weiß nichts vom Trog */
  function grund(T, x, z) {
    let tief = null; for (const t of T.troege) { const B = t.boden; t.rahmen ??= B.reduce((r, v, i) => { const k = i % 3; if (k < 2) { r[k] = Math.min(r[k], v); r[k + 2] = Math.max(r[k + 2], v); } return r; }, [1e9, 1e9, -1e9, -1e9]); const r = t.rahmen; if (x < r[0] || z < r[1] || x > r[2] || z > r[3]) continue;
      for (let i = 0; i < B.length; i += 9) { const ax = B[i], az = B[i + 1], ux = B[i + 3] - ax, uz = B[i + 4] - az, vx = B[i + 6] - ax, vz = B[i + 7] - az, n = ux * vz - uz * vx; if (Math.abs(n) < 1e-6) continue; const f = ((x - ax) * vz - (z - az) * vx) / n, g = (ux * (z - az) - uz * (x - ax)) / n; if (f < 0 || g < 0 || f + g > 1) continue; const h = B[i + 2] + (B[i + 5] - B[i + 2]) * f + (B[i + 8] - B[i + 2]) * g; if (tief == null || h < tief) tief = h; } }
    return tief;
  }
  /** Liegt eine Brücke etwa auf dieser Höhe über der Trogkante? Dann endet der Zaun davor. */
  function bruecke(T, x, z, y) { for (const [ax, az, ah, bx, bz, bh, b, , , , trog] of T.decks) { if (trog) continue; const ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz || 1, f = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l)), h = ah + (bh - ah) * f; if (h > y - .8 && h < y + 1.6 && Math.hypot(x - ax - ux * f, z - az - uz * f) < b + .05) return h; } return null; }
  const dreiecke = (t, f) => { for (let i = 0; i < t.boden.length; i += 9) f(t.boden.slice(i, i + 9)); };
  /** Stücke des Deckels, die über das Gelände ragen */
  const ragt = (t, f) => { for (let i = 0; i < t.dach.length; i += 9) { const q = t.dach.slice(i, i + 9); if ((q[2] + q[5] + q[8]) / 3 - H((q[0] + q[3] + q[6]) / 3, (q[1] + q[4] + q[7]) / 3) > .1) f(q); } };
  function malen(g, T, ton, s, X, Z, o) { g.fillStyle = g.strokeStyle = ton; g.lineWidth = .7 * s; const eck = q => { g.beginPath(); for (const i of [0, 3, 6]) g[i ? 'lineTo' : 'moveTo']((q[i] - X + o) * s, (q[i + 1] - Z + o) * s); g.closePath(); g.fill(); g.stroke(); }; for (const t of T.troege) { dreiecke(t, eck); ragt(t, eck); } }
  /** Im Trog wächst und steht nichts, sein Rand ist eine Wand */
  function reservieren(T, M, stelle) {
    const fuellen = wert => ([ax, az, , bx, bz, , cx, cz]) => { const n = Math.ceil(Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - ax, cz - az), Math.hypot(cx - bx, cz - bz)) / .35); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const k = stelle(ax + (bx - ax) * i / n + (cx - ax) * j / n, az + (bz - az) * i / n + (cz - az) * j / n); M[k] = wert === 16 ? M[k] | 16 : wert; } };
    for (const t of T.troege) {
      dreiecke(t, fuellen(12)); for (let i = 0; i < t.dach.length; i += 9) { const q = t.dach.slice(i, i + 9); fuellen(16)([q[0], q[1], 0, q[3], q[4], 0, q[6], q[7]]); } // Baumstämme auf dem Deckel ragten in die Röhre
      ragt(t, q => fuellen(9)([q[0], q[1], 0, q[3], q[4], 0, q[6], q[7]])); // hier ist er im Weg
      const ring = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (let s = 0; s <= l + .3; s += .4) for (const q of [.1, .45, .8]) { const f = Math.min(1, s / l), i = stelle(a[0] + (b[0] - a[0]) * f + nx * q, a[1] + (b[1] - a[1]) * f + nz * q); if (!(M[i] & 8)) M[i] = 1; } };
      for (const w of t.wand) if (!w.ende && Math.max(Math.abs(H(...w.a) - w.ha), Math.abs(H(...w.b) - w.hb)) > .5) ring(w.a, w.b);
      if (t.tor) { const { x, z, rx, rz, von, bis } = t.tor, P = k => [x - rz * k, z + rx * k]; for (let k = von; k <= bis; k += .4) for (const q of [-1, -.6, -.2, .2, .5]) { const p = P(k); M[stelle(p[0] + rx * q, p[1] + rz * q)] = 9; } }
    }
  }
  function bauen(T, { N, S, B, gitter }) {
    const SEITE = [E.beton, 0, 0, 0], WAND = hell('#fff', .82), KRAGEN = hell('#fff', 1.02);
    for (const t of T.troege) {
      N.art = [E.schotter, 5, 99, .4]; N.quer = [1, 0, 0]; const GRUND = hell('#fff', .74); dreiecke(t, q => { const k = [0, 3, 6].map(i => N.ecke(q[i], q[i + 2], q[i + 1], 0, 1, 0, GRUND, q[i], q[i + 1])); S[0].push(k[0], k[1], k[2]); });
      for (const g of t.gleise) {
        if (g.innen && Unten.schiene((g.p[0][0] + g.p[1][0]) / 2, (g.p[0][1] + g.p[1][1]) / 2)) continue; const q = zug(g.p, g.h, 7), ton = g.innen ? hell('#fff', .16) : hell('#fff', .8); if (q.length < 2) continue;
        band(N, S[2], q, -1.35, 1.35, .05, ton, [E.schotter, 6, 1.35, .5]); for (const o of [-.72, .72]) band(N, S[7], q, o - .035, o + .035, .15, g.innen ? hell('#fff', .3) : WEISS, [E.beton, 4, 0, 0]);
        if (!g.innen) for (let i = 1; i < q.length; i++) { const a = q[i - 1], c = q[i]; T.decks.push([a.x, a.z, a.h, c.x, c.z, c.h, 2.6, 0, 2.6, false, true]); }
      }
      let s = 0; for (const w of t.wand) {
        const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (l < .02) continue; const ta = H(...w.a), tb = H(...w.b), nx = (w.b[1] - w.a[1]) / l, nz = -(w.b[0] - w.a[0]) / l, tiefe = Math.max(ta - w.ha, tb - w.hb), P = (e, y, q = 0) => [w[e][0] + nx * q, y, w[e][1] + nz * q]; // n zeigt aus dem Trog heraus
        if (tiefe > .25) {
          const oa = Math.max(ta, w.ha) + .16, ob = Math.max(tb, w.hb) + .16; B.art = SEITE; B.platte([P('a', w.ha - .1), P('b', w.hb - .1), P('b', ob), P('a', oa)], [-nx, 0, -nz], WAND, [[s, 0], [s + l, 0], [s + l, ob - w.hb], [s, oa - w.ha]]);
          const n = Math.max(1, Math.ceil(l / .15)), da = k => { const f = (k + .5) / n; return bruecke(T, w.a[0] + (w.b[0] - w.a[0]) * f + nx * .17, w.a[1] + (w.b[1] - w.a[1]) * f + nz * .17, ta + (tb - ta) * f); }, unter = w.ende ? [] : Array.from({ length: n }, (_, k) => da(k) != null);
          if (unter.some(Boolean)) { // hier führt eine Brücke hinüber: Kragen und Zaun nur in den freien Stücken
            for (let i = 0, j; i < n; i = j) { j = i + 1; while (j < n && unter[j] === unter[i]) j++; if (unter[i]) continue; const R = (k, y, q) => { const f = k / n; return [w.a[0] + (w.b[0] - w.a[0]) * f + nx * q, oa + (ob - oa) * f + y, w.a[1] + (w.b[1] - w.a[1]) * f + nz * q]; };
              B.platte([R(i, 0, 0), R(j, 0, 0), R(j, 0, .34), R(i, 0, .34)], [0, 1, 0], KRAGEN); B.platte([R(i, 0, .34), R(j, 0, .34), R(j, -.4, .34), R(i, -.4, .34)], [nx, 0, nz], KRAGEN); if (tiefe > .9) gitter(R(i, 0, .17), R(j, 0, .17), 0, 1, s + l * i / n, s + l * j / n, 1, STAHL); }
          } else if (!w.ende) { B.platte([P('a', oa), P('b', ob), P('b', ob, .34), P('a', oa, .34)], [0, 1, 0], KRAGEN); B.platte([P('a', oa, .34), P('b', ob, .34), P('b', Math.min(tb, H(...[P('b', 0, .34)].map(p => [p[0], p[2]])[0])) - .25, .34), P('a', Math.min(ta, H(...[P('a', 0, .34)].map(p => [p[0], p[2]])[0])) - .25, .34)], [nx, 0, nz], KRAGEN); if (tiefe > .9) gitter(P('a', oa, .17), P('b', ob, .17), 0, 1, s, s + l, 1, STAHL); }
        } else if (Math.max(w.ha - ta, w.hb - tb) > .12) { // der Boden liegt hier über dem Gelände: Stützmauer nach außen
          B.art = SEITE; B.platte([P('a', Math.min(ta, w.ha) - .3), P('b', Math.min(tb, w.hb) - .3), P('b', w.hb + .12), P('a', w.ha + .12)], [nx, 0, nz], WAND); if (!w.ende) { B.platte([P('a', w.ha + .12), P('b', w.hb + .12), P('b', w.hb + .12, -.3), P('a', w.ha + .12, -.3)], [0, 1, 0], KRAGEN); B.platte([P('a', w.ha + .12, -.3), P('b', w.hb + .12, -.3), P('b', w.hb - .05, -.3), P('a', w.ha - .05, -.3)], [-nx, 0, -nz], KRAGEN); if (Math.max(w.ha - ta, w.hb - tb) > .8) gitter(P('a', w.ha + .12, -.15), P('b', w.hb + .12, -.15), 0, 1, s, s + l, 1, STAHL); }
        }
        s += l;
      }
      for (const [ax, az, bx, bz, ha, hb, ga, gb] of t.saum) { const l = Math.hypot(bx - ax, bz - az) || 1; B.art = SEITE; B.platte([[ax, Math.min(ga, ha) - .3, az], [bx, Math.min(gb, hb) - .3, bz], [bx, hb, bz], [ax, ha, az]], [(bz - az) / l, 0, -(bx - ax) / l], WAND); }
      if (t.tor) tor(B, t.tor, gitter);
    }
  }
  function tor(B, o, gitter) {
    const nx = -o.rz, nz = o.rx, P = (k, y, v = 0) => [o.x + nx * k + o.rx * v, y, o.z + nz * k + o.rz * v], gelaende = Math.max(H(...ort(P(o.von + .3, 0, -1.5))), H(...ort(P((o.von + o.bis) / 2, 0, -1.5))), H(...ort(P(o.bis - .3, 0, -1.5)))), luft = Math.min(...[0, .2, .4, .6, .8, 1].flatMap(f => [o.o0 + (o.i0 - o.o0) * f, (o.o0 + o.o1 + (o.i0 + o.i1 - o.o0 - o.o1) * f) / 2, o.o1 + (o.i1 - o.o1) * f].map(k => H(...ort(P(k, 0, -.6 - o.tief * f))) - o.h - (o.hi - o.h) * f - .25))), licht = o.dach ? 4.3 : Math.min(TOR, Math.max(3.9, luft)), oben = Math.max(gelaende + .45, o.h + licht + .55), o0 = Math.max(o.von + .3, o.o0), o1 = Math.min(o.bis - .3, o.o1), hin = [o.rx, 0, o.rz], WAND = hell('#fff', .9), v = .12;
    B.art = [E.beton, 0, 0, 0]; const feld = (a, b, y0, y1) => B.platte([P(a, y0, v), P(b, y0, v), P(b, y1, v), P(a, y1, v)], hin, WAND, [[a, y0 - o.h], [b, y0 - o.h], [b, y1 - o.h], [a, y1 - o.h]]);
    feld(o.von - .2, o0, o.h - .1, oben); feld(o1, o.bis + .2, o.h - .1, oben); feld(o0, o1, o.h + licht, oben);
    const a = o.von - .2, b = o.bis + .2; B.platte([P(a, oben, v), P(b, oben, v), P(b, oben, -.35), P(a, oben, -.35)], [0, 1, 0], hell('#fff', 1.02)); B.platte([P(a, oben, -.35), P(b, oben, -.35), P(b, o.h + licht, -.35), P(a, o.h + licht, -.35)], [-o.rx, 0, -o.rz], WAND); for (const [k, r] of [[a, -1], [b, 1]]) B.platte([P(k, o.h, v), P(k, oben, v), P(k, oben, -.35), P(k, o.h, -.35)], [nx * r, 0, nz * r], WAND);
    gitter(P(a, oben, -.1), P(b, oben, -.1), 0, 1, 0, b - a, 1, STAHL);
    if (Unten.schiene(...ort(P((o0 + o1) / 2 + (o0 < -3 ? 1.9 : -1.9), 0, -4)))) return; // dahinter liegt eine gebaute Station
    // Tunnel: wird nach innen dunkel
    const n = 6, i0 = o.i0 + (o0 - o.o0), i1 = o.i1 + (o1 - o.o1), Q = (f, seite, y) => { const k = seite < 0 ? o0 + (i0 - o0) * f : o1 + (i1 - o1) * f, h = o.h + (o.hi - o.h) * f; return P(k, h + y, v - o.tief * f); }; B.art = [E.beton, 0, 0, 0];
    for (let j = 0; j < n; j++) { const f = j / n, g = (j + 1) / n, ton = hell('#fff', .3 * (1 - f) ** 2.2 + .012); B.platte([Q(f, -1, -.1), Q(g, -1, -.1), Q(g, -1, licht), Q(f, -1, licht)], [nx, 0, nz], ton); B.platte([Q(f, 1, -.1), Q(g, 1, -.1), Q(g, 1, licht), Q(f, 1, licht)], [-nx, 0, -nz], ton); B.platte([Q(f, -1, licht), Q(g, -1, licht), Q(g, 1, licht), Q(f, 1, licht)], [0, -1, 0], ton); B.platte([Q(f, -1, 0), Q(g, -1, 0), Q(g, 1, 0), Q(f, 1, 0)], [0, 1, 0], hell('#fff', .22 * (1 - f) ** 2.2 + .01)); }
    B.platte([Q(1, -1, -.1), Q(1, 1, -.1), Q(1, 1, licht), Q(1, -1, licht)], hin, hell('#fff', .006));
  }
  const ort = p => [p[0], p[2]];
  return { grund, lesen, schneiden, malen, reservieren, bauen };
})();
