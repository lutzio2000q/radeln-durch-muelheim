'use strict';
// Räume der U18: Hallen, Gänge, Treppen, Rolltreppen und Bahnsteige unter der Erde. Grundrisse nach OpenStreetMap, Aussehen nach Fotos (Daten in unten_orte.js).
// Alles besteht aus Streifen: von a nach b, b breit nach jeder Seite, Fußboden y an beiden Enden, darüber h Meter Luft (d: feste Deckenhöhe; keins von beiden: offener Himmel). Wände entstehen von selbst, wo an einen Streifen kein anderer grenzt.
const Unten = (() => {
  const HIMMEL = 1e6, ORTE = [], RAD = .25;
  /** Rahmen einer Haltestelle: P(t, q) = t Meter entlang, q Meter nach rechts */
  const rahmen = (ox, oz, dx, dz) => { const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return (t, q) => [ox + ux * t - uz * q, oz + uz * t + ux * q]; };
  const streifen = P => (k, t0, q0, t1, q1, y0, y1, b, o = {}) => ({ k, p: [...P(t0, q0), ...P(t1, q1)], y: [y0, y1], b, ...o });
  function fertigMachen(O) {
    if (O.fertig) return; O.fertig = true; for (const F of O.F) { const [ax, az, bx, bz] = F.p, l = Math.hypot(bx - ax, bz - az); F.l = l; F.ux = (bx - ax) / l; F.uz = (bz - az) / l; if (F.y[0] == null) F.y[0] = H(ax, az) + .06; if (F.y[1] == null) F.y[1] = H(bx, bz) + .06; F.fahrbar = F.k !== 'gleis' && !F.zu; }
  }
  const nah = (O, x, z, r = 0) => Math.abs(x - O.m[0]) < O.r + r && Math.abs(z - O.m[1]) < O.r + r;
  const bei = (F, x, z, r = .03) => { const dx = x - F.p[0], dz = z - F.p[1], t = dx * F.ux + dz * F.uz; return t < -r || t > F.l + r || Math.abs(dz * F.ux - dx * F.uz) > F.b + r ? null : t; };
  const hoehe = (F, t) => F.y[0] + (F.y[1] - F.y[0]) * Math.min(1, Math.max(0, t / F.l)), decke = (F, t) => F.d ?? (F.h ? hoehe(F, t) + F.h : HIMMEL);
  const treffer = (O, x, z, y, r) => { let best = null, bd = .95; for (const F of O.F) { if (!F.fahrbar) continue; const t = bei(F, x, z, r); if (t == null) continue; const h = hoehe(F, t), d = Math.abs(h - y) - (O.teilen && F.k !== 'boden' ? .1 : 0); if (d < bd) { bd = d; best = { F, t, h }; } } return best; }; // im Einkaufszentrum liegt unter jeder Treppe Fußboden: an ihrem Fuß gewinnt die Treppe
  /** Liegt der Punkt vor einem offenen Ende, durch das man hinein und hinaus fährt? */
  const mund = (O, x, z, y) => O.F.some(F => { if (!F.offen) return false; const dx = x - F.p[0], dz = z - F.p[1], t = dx * F.ux + dz * F.uz, q = Math.abs(dz * F.ux - dx * F.uz); if (F.seite && F.seite * (dz * F.ux - dx * F.uz) > 0 && t > .1 && t < F.l + .1 && q < F.b + .5) return Math.abs(hoehe(F, t) - y) < 1.1; /* eine Längsseite offen: 1 rechts, -1 links */ if (F.frei && t > -.1 && t < F.l + .1 && q < F.b + 1.6) return Math.abs(hoehe(F, t) - y) < 1.1; if (q > F.b + .1) return false; return F.offen.includes('a') && t < .05 && t > -1.6 && Math.abs(F.y[0] - y) < 1.1 || F.offen.includes('b') && t > F.l - .05 && t < F.l + 1.6 && Math.abs(F.y[1] - y) < 1.1; });
  /** Der Ort an dieser Stelle; wo sich zwei überlappen (Hauptbahnhof und Forum), der, in dessen Räumen sie liegt */
  const ort = (x, z) => { let erst = null; for (const O of ORTE) if (nah(O, x, z)) { fertigMachen(O); if (O.F.some(F => bei(F, x, z) != null)) return O; erst ||= O; } return erst; };

  // ---------- Fahren
  function boden(x, z, y) { const O = ort(x, z); if (!O) return null; const t = treffer(O, x, z, y); return t ? { y: t.h - .09, deck: true, mitte: true, trog: true, unten: true, treppe: t.F.k === 'treppe' || t.F.k === 'rolle' ? Math.atan2(t.F.ux * (t.F.y[0] - t.F.y[1]), -t.F.uz * (t.F.y[0] - t.F.y[1])) : null } : null; }
  function blockt(x, z, y, R) {
    let O = ort(x, z); if (!O) return false; const Q = ort(R.x, R.z); if (Q && Q !== O && nah(Q, x, z) && !O.F.some(F => bei(F, x, z) != null)) O = Q;
    if (treffer(O, x, z, y)) {
      for (const [a, b, r, h] of O.fest || []) if (Math.hypot(x - a, z - b) < r + RAD && Math.abs(h - y) < 1.5) return true; for (const [a, b, r, h, ring] of O.klotz || []) if (Math.abs(h - y) < 1.5 && Math.abs(x - a) < r && Math.abs(z - b) < r && drin(ring, x, z)) return true;
      for (let i = 0; i < 8; i++) { const px = x + Math.cos(i * .7854) * RAD, pz = z + Math.sin(i * .7854) * RAD; if (!treffer(O, px, pz, y, .02) && !mund(O, px, pz, y)) return true; } return false;
    }
    if (treffer(O, R.x, R.z, R.y)) return !mund(O, x, z, y);
    for (const [ring, u, o] of O.massiv) if (y > u && y < o && drin(ring, x, z)) return true; return false;
  }
  const drin = (r, x, z) => { for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length]; if ((bx - ax) * (z - az) - (bz - az) * (x - ax) < 0) return false; } return true; }; // Ring im Sinn der Uhr von oben (x nach Osten, z nach Süden)
  /** Rolltreppen tragen das Rad: Verschiebung je Sekunde */
  function traegt(R) { const O = ort(R.x, R.z), t = O && treffer(O, R.x, R.z, R.y); if (!t || t.F.k !== 'rolle' || !t.F.lauf) return null; return [t.F.ux * t.F.lauf, t.F.uz * t.F.lauf]; }

  // ---------- Kamera
  /** Unter- und Oberkante des Raums an dieser Stelle, in dem die Höhe y liegt */
  function raum(O, x, z, y) { let u = -HIMMEL, o = -HIMMEL; for (const F of O.F) { const t = bei(F, x, z); if (t == null) continue; const h = hoehe(F, t), d = decke(F, t); if (h > y + .5 || d < y - .1) continue; u = Math.max(u, h); o = Math.max(o, d); } return o > -HIMMEL ? [u, o] : null; }
  /** Wie weit und zwischen welchen Steigungen darf die Kamera hinter dem Rad stehen? null, wenn das Rad nicht in einem Raum ist */
  function sicht(R, s, c, l, auge) {
    const O = ort(R.x, R.z); if (!O || !treffer(O, R.x, R.z, R.y)) return null; let auf = 1e9, ab = -1e9, w = l; const n = -Math.tan(R.nick);
    for (let q = .3; q <= l + .3; q += .3) { let a = auf, b = ab, zu = false; for (const e of [-.25, .25]) { const x = R.x - s * q - c * e, z = R.z - c * q + s * e, r = raum(O, x, z, auge + n * q); if (!r) { if (!mund(O, x, z, R.y + n * q)) zu = true; continue; } if (q > .8 && Verkehr.blockt(x, z, R.y)) { zu = true; continue; } a = Math.min(a, (r[1] - .3 - auge) / q); b = Math.max(b, (r[0] + .45 - auge) / q); } if (zu || b > a) { w = q - .45; break; } auf = a; ab = b; }
    return { l: Math.max(.8, Math.min(l, w)), auf, ab };
  }
  /** Gleis einer Haltestelle an dieser Stelle: Lage auf der Achse und Höhe der Schiene. So fährt die Bahn sichtbar durch die Station, statt im Tunnel zu verschwinden. */
  function schiene(x, z) { const O = ort(x, z); if (!O) return null; let b = null, bd = 2.4; for (const F of O.F) { if (F.k !== 'gleis') continue; const dx = x - F.p[0], dz = z - F.p[1], t = dx * F.ux + dz * F.uz, q = dz * F.ux - dx * F.uz - (F.q || 0); if (t < 0 || t > F.l || Math.abs(q) > bd) continue; bd = Math.abs(q); b = { x: x + F.uz * q, z: z - F.ux * q, y: hoehe(F, t), ux: F.ux, uz: F.uz }; } return b; }
  /** Kamera beim Mitfahren in einer Halle: Abstand, Seite und Höhe, bei denen sie im Raum bleibt; null unter freiem Himmel */
  function wagensicht(x, y, z, q, k, l, h) { const O = ort(x, z), r = O && raum(O, x, z, y + 1); if (!r || r[1] > 1e5) return null; let best = null; for (const s of [q, 2 * k - q]) { const sx = Math.sin(s), sz = -Math.cos(s); let w = 2, o = r[1]; for (let i = 2; i <= l; i += .5) { const e = raum(O, x + sx * i, z + sz * i, y + 1.6); if (!e) break; w = i; o = Math.min(o, e[1]); } if (!best || w > best.l + 3) best = { l: Math.max(2.5, w - .6), h: Math.min(h, o - .45), sx, sz }; } return best; }
  const innen = R => { const O = ort(R.x, R.z); return O && treffer(O, R.x, R.z, R.y) ? O : null; };

  // ---------- Löcher im Gelände
  const schnitt = (p, ax, az, bx, bz, s) => { const e = [], d = ([x, z]) => ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * s; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = d(a), v = d(b); if (u >= 0) e.push(a); if (u > 0 && v < 0 || u < 0 && v > 0) { const f = u / (u - v); e.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } return e; };
  const inhalt = p => { let f = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; f += a[0] * b[1] - b[0] * a[1]; } return Math.abs(f) / 2; };
  /** Vieleck ohne den konvexen Ring: übrig bleiben konvexe Stücke */
  function ohne(p, ring) { let m = p; for (let i = 0; i < ring.length && m.length > 2; i++) m = schnitt(m, ...ring[i], ...ring[(i + 1) % ring.length], 1); if (m.length < 3 || inhalt(m) < 1e-4) return [p]; const l = []; m = p; for (let i = 0; i < ring.length; i++) { const k = [...ring[i], ...ring[(i + 1) % ring.length]], a = schnitt(m, ...k, -1); if (a.length > 2 && inhalt(a) > 1e-4) l.push(a); m = schnitt(m, ...k, 1); if (m.length < 3) break; } return l; }
  function schneiden(T, X, Z, loch) {
    const L = []; for (const O of ORTE) for (const r of O.loch) { const xs = r.map(p => p[0]), zs = r.map(p => p[1]), k = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; if (k[0] < X + K && k[2] > X && k[1] < Z + K && k[3] > Z) L.push([r, k]); } if (!L.length) return loch;
    loch ||= { weg: new Set(), rest: [], dach: [] }; let teile = []; for (let i = 0; i < loch.rest.length; i += 6) teile.push([0, 2, 4].map(j => [loch.rest[i + j], loch.rest[i + j + 1]])); const n = K / HR;
    for (const [, k] of L) for (let j = Math.max(0, Math.floor((k[1] - Z) / HR)); j <= Math.min(n - 1, Math.floor((k[3] - Z) / HR)); j++) for (let i = Math.max(0, Math.floor((k[0] - X) / HR)); i <= Math.min(n - 1, Math.floor((k[2] - X) / HR)); i++) { const c = j * n + i; if (loch.weg.has(c)) continue; loch.weg.add(c); const x = X + i * HR, z = Z + j * HR; teile.push([[x, z], [x, z + HR], [x + HR, z]], [[x + HR, z], [x, z + HR], [x + HR, z + HR]]); }
    for (const [r] of L) teile = teile.flatMap(p => ohne(p, r)); loch.rest = [];
    for (const p of teile) for (let i = 2; i < p.length; i++) { const [a, b, c] = [p[0], p[i - 1], p[i]], s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(s) < 1e-5) continue; for (const q of s < 0 ? [a, b, c] : [a, c, b]) loch.rest.push(...q); } return loch;
  }
  /** Öffnung in den Wänden eines amtlichen 3D-Hauses, durch die ein Gang hinausführt: tore = [x, z, Richtung nach außen, halbe Breite, Oberkante] */
  function tore(D) {
    for (const O of ORTE) for (const [x, z] of O.dachweg || []) D.F = D.F.filter(([R]) => { const r = R[0]; let da = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][2] > z !== r[j][2] > z && x < (r[j][0] - r[i][0]) * (z - r[i][2]) / (r[j][2] - r[i][2]) + r[i][0]) da = !da; if (da) D.innen = []; return !da; }); // Parkhaus: das Dach baut der Ort selbst
    for (const O of ORTE) for (const g of O.dachloch || []) for (const [R, K] of D.F) { const mx = g.reduce((s, p) => s + p[0], 0) / g.length, mz = g.reduce((s, p) => s + p[1], 0) / g.length, r = R[0]; let da = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][2] > mz !== r[j][2] > mz && mx < (r[j][0] - r[i][0]) * (mz - r[i][2]) / (r[j][2] - r[i][2]) + r[i][0]) da = !da; if (da && Math.max(...r.map(p => p[1])) - Math.min(...r.map(p => p[1])) < .3) { R.push(g.map(([x, z]) => [x, r[0][1], z])); K.push(g.map(() => 0)); } } // Glasdach
    for (const O of ORTE) for (const [x, z, nx, nz, b, y] of O.tore || []) D.seiten = D.seiten.flatMap(s => {
      const d = p => (p[0] - x) * nx + (p[1] - z) * nz, q = p => (p[1] - z) * nx - (p[0] - x) * nz, u = q(s.a), v = q(s.e); if (s.art > 1 || Math.min(Math.abs(d(s.a)), Math.abs(d(s.e))) > 1.8 || Math.abs(v - u) < .05 || Math.min(u, v) > b || Math.max(u, v) < -b) return [s];
      const g = [(-b - u) / (v - u), (b - u) / (v - u)].map(f => Math.min(1, Math.max(0, f))).sort((a, b) => a - b), hoch = t => { const o = s.oben; let i = 1; while (i < o.length - 1 && o[i][0] < t) i++; const [t0, y0] = o[i - 1], [t1, y1] = o[i]; return y0 + (y1 - y0) * (t - t0) / (t1 - t0 || 1); };
      return [[0, g[0]], [...g, 1], [g[1], 1]].filter(([f, h]) => (h - f) * s.l > .04).map(([f, h, tor]) => { const p = k => [0, 1].map(i => s.a[i] + (s.e[i] - s.a[i]) * k), t0 = f * s.l, t1 = h * s.l, oben = [[0, hoch(t0)], ...s.oben.filter(o => o[0] > t0 + .01 && o[0] < t1 - .01).map(o => [o[0] - t0, o[1]]), [t1 - t0, hoch(t1)]]; return { ...s, a: p(f), e: p(h), l: t1 - t0, oben, min: Math.min(...oben.map(o => o[1])), ...(tor ? { art: 3, fuss: y } : {}) }; });
    }); return D;
  }
  /** Wegpunkte der Karte berichtigen, wo ein Weg gegen eine Wand oder über ein Gleis liefe: punkte = [x, z, neue Höhe (0: Punkt entfällt), neues x, neues z] */
  function richten(d, L, X, Z) { for (const w of d.w) { const p = w[4], h = Array.isArray(w[5]) && w[5].length ? w[5] : null; for (let i = p.length - 2; i >= 0; i -= 2) { const e = L.find(e => Math.abs(X + p[i] / 10 - e[0]) < .16 && Math.abs(Z + p[i + 1] / 10 - e[1]) < .16); if (!e || w[0] < 3 || w[0] > 8) continue; if (!e[2]) { p.splice(i, 2); if (h) h.splice(i / 2, 1); continue; } if (h) h[i / 2] = Math.round(e[2] * 10); if (e.length > 3) { p[i] = Math.round((e[3] - X) * 10); p[i + 1] = Math.round((e[4] - Z) * 10); } } } }
  /** Was die Karte im Innern einer Haltestelle zeichnet (Tunnelwege, Bänke, Signale), entfällt: Es steht hier schon */
  function lesen(T, d, X, Z) {
    const l = ORTE.filter(O => O.m[0] + O.r > X && O.m[0] - O.r < X + K && O.m[1] + O.r > Z && O.m[1] - O.r < Z + K).flatMap(O => O.leer || []); if (!l.length) return; const ab = ORTE.flatMap(O => O.haus || []), mitte = r => [0, 1].map(i => r.reduce((n, p) => n + p[i], 0) / r.length); if (ab.some(r => r[0][0] > X && r[0][0] < X + K && r[0][1] > Z && r[0][1] < Z + K)) d.b = d.b.filter(b => { if (b[3] !== 5) return true; const r = haus3d(b[4], X, Z).ring[0], p = Array.isArray(r[0]) ? r : r.reduce((l, v, i) => (i % 2 ? l[l.length - 1].push(Z + v / 10) : l.push([X + v / 10]), l), []), [x, z] = mitte(p); return !ab.some(r => drin(r, x, z)); }); /* Gebäude, das die Haltestelle selbst baut */ const weg = (x, z) => l.some(r => drin(r, X + x / 10, Z + z / 10));
    richten(d, ORTE.flatMap(O => O.punkte || []), X, Z); const bleibt = d.w.map(w => { if (w[4].length < 4) return false; for (let i = 0; i < w[4].length; i += 2) if (!weg(w[4][i], w[4][i + 1])) return true; return false; }); if (d.t && !Array.isArray(d.t) && typeof d.t === 'object') { const t = {}; let n = 0; bleibt.forEach((b, i) => { if (b) { if (d.t[i] != null) t[n] = d.t[i]; n++; } }); d.t = t; } else if (d.t) { const t = [...d.t].filter((_, i) => bleibt[i]); d.t = typeof d.t === 'string' ? t.join('') : t; } d.w = d.w.filter((_, i) => bleibt[i]); d.o = d.o.filter(o => !weg(o[1], o[2])); d.b = d.b.filter(b => { const p = b.find(e => Array.isArray(e) && e.length > 5); if (!p) return true; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return !weg(x * 2 / p.length, z * 2 / p.length); });
    if (d.z) d.z = d.z.filter(([, , x1, z1, x2, z2]) => { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 10); for (let i = 0; i <= n; i++) if (weg(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n)) return false; return true; }); // kein Gartenzaun vor dem Eingang
    const st = ORTE.flatMap(O => O.stutz || []), da = (x, z) => st.some(r => drin(r, X + x / 10, Z + z / 10)); if (st.length) for (const w of d.w) for (const vorn of [0, 1]) { // Wege enden vor der ersten Stufe, statt mit ihrem runden Ende darüberzuragen
      const p = w[4], h = w[5], n = p.length / 2, um = Array.isArray(h) && h.length === n, i = vorn ? 0 : n - 1, s = vorn ? 1 : -1; if (n < 2 || !da(p[2 * i], p[2 * i + 1])) continue; let k = i; while (k >= 0 && k < n && da(p[2 * k], p[2 * k + 1])) k += s; if (k < 0 || k >= n) continue;
      const a = k - s, fest = st.find(r => r.h != null && drin(r, X + p[2 * a] / 10, Z + p[2 * a + 1] / 10)); let u = 0, o = 1; for (let j = 0; j < 9; j++) { const f = (u + o) / 2; if (da(p[2 * k] + (p[2 * a] - p[2 * k]) * f, p[2 * k + 1] + (p[2 * a + 1] - p[2 * k + 1]) * f)) o = f; else u = f; } p[2 * a] = Math.round(p[2 * k] + (p[2 * a] - p[2 * k]) * u); p[2 * a + 1] = Math.round(p[2 * k + 1] + (p[2 * a + 1] - p[2 * k + 1]) * u); if (um) h[a] = Math.round(fest ? fest.h * 10 : h[k] + (h[a] - h[k]) * u);
      if (vorn) { p.splice(0, 2 * a); if (um) h.splice(0, a); } else { p.splice(2 * a + 2); if (um) h.splice(a + 1); } }
    if (d.e) { const tr = ORTE.flatMap(O => O.troege || []); d.e = d.e.filter(e => !(e.g || []).some(g => tr.some(r => drin(r, X + g[1] / 100, Z + g[2] / 100)))); } // Gleiströge, die eine Haltestelle ersetzt
    if (d.ol) { const o = { ...d.ol }; for (const [k, n] of [['m', 5], ['a', 6], ['s', 6]]) if (o[k]) { const v = o[k]; o[k] = v.filter((_, j) => { const e = j - j % n; return !weg(v[e + 1], v[e + 2]); }); }
      const dr = ORTE.flatMap(O => O.draht || []), im = (x, z) => dr.some(r => drin(r, X + x / 10, Z + z / 10)); if (dr.length) for (const k of ['d', 't']) if (o[k]) o[k] = o[k].flatMap(v => { const l = [[]]; for (let i = 0; i < v.length; i += 3) if (im(v[i], v[i + 1])) l.push([]); else l[l.length - 1].push(v[i], v[i + 1], v[i + 2]); return l.filter(q => q.length > 3); }); // Fahrdraht unter der Decke entfällt
      d.ol = o; }
  }
  /** Kein Gras über Halle und Schacht */
  function malen(g, ton, s, X, Z, o) { g.fillStyle = ton; for (const O of ORTE) for (const r of [...O.loch, ...O.massiv.map(m => m[0])]) { g.beginPath(); r.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - X + o) * s, (z - Z + o) * s)); g.closePath(); g.fill(); } }
  /** Im Loch wächst und steht nichts */
  function reservieren(T, M, stelle, X, Z) { for (const O of ORTE) for (const r of [...O.loch, ...O.massiv.map(m => m[0])]) { const xs = r.map(p => p[0]), zs = r.map(p => p[1]); for (let x = Math.max(X - 39, Math.min(...xs)); x <= Math.min(X + K + 39, Math.max(...xs)); x += .4) for (let z = Math.max(Z - 39, Math.min(...zs)); z <= Math.min(Z + K + 39, Math.max(...zs)); z += .4) if (drin(r, x, z)) M[stelle(x, z)] = 12; } }
  /** Liegt der Punkt in einem Gebäude der U-Bahn? Dort zeichnet die Karte keine Mauer hinein */
  const imBau = (x, z) => ORTE.some(O => nah(O, x, z) && O.massiv.some(m => drin(m[0], x, z)));
  const kaesten = () => ORTE.flatMap(O => (O.kaesten || O.loch).flatMap(r => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]));

  // ---------- Bau
  let stoffe = null;
  function stoff() {
    if (stoffe) return stoffe; const tex = (n, f) => { const t = new THREE.CanvasTexture(leinwand(n, n, f)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, r = zufall(77), korn = (g, n, s, a) => { for (let i = 0; i < a; i++) { g.fillStyle = r() < .5 ? '#00000006' : '#ffffff0c'; g.fillRect(r() * n, r() * n, s, s); } };
    const wand = tex(256, g => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 256, 256); korn(g, 256, 5, 900); g.fillStyle = '#c4c4c0'; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 64, 256, 2); g.fillRect(i * 64, 0, 2, 256); } }); // 4 × 4 Platten auf 2 m
    const boden = tex(256, g => { g.fillStyle = '#e9e9e6'; g.fillRect(0, 0, 256, 256); korn(g, 256, 4, 1600); g.strokeStyle = '#bdbdb8'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254); g.strokeRect(128, -4, 200, 264); g.strokeRect(-4, 128, 264, 200); });
    const lamellen = tex(128, g => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { g.fillStyle = '#9c9c98'; g.fillRect(0, i * 16, 128, 2); } }), beton = tex(256, g => { g.fillStyle = '#efefec'; g.fillRect(0, 0, 256, 256); korn(g, 256, 9, 700); g.fillStyle = '#00000014'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256); });
    const oval = tex(256, g => { g.fillStyle = '#e8e2cc'; g.fillRect(0, 0, 256, 256); korn(g, 256, 3, 900); g.fillStyle = '#4b4a45'; for (const [x, y] of [[64, 32], [192, 96], [64, 160], [192, 224], [192, -32], [64, 288]]) { g.beginPath(); g.ellipse(x, y, 57, 26, 0, 0, 7); g.fill(); } }); // Ovale wie in Heißen Kirche
    const T = { wand, boden, decke: lamellen, stufe: beton, stein: beton, oval }; stoffe = { innen: {}, aussen: {} };
    for (const k in T) { stoffe.innen[k] = new THREE.MeshBasicMaterial({ map: T[k], vertexColors: true, fog: false }); stoffe.aussen[k] = pbr({ map: T[k], vertexColors: true, roughness: .85 }); stoffe.innen[k].shadowSide = stoffe.aussen[k].shadowSide = THREE.DoubleSide; }
    stoffe.aussen.glas = pbr({ color: '#b9cdd2', roughness: .08, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false }); stoffe.innen.licht = stoffe.aussen.licht = new THREE.MeshBasicMaterial({ color: '#fff8e8', fog: false }); return stoffe;
  }
  const MASS = { wand: 2, boden: 1.2, decke: 1.6, stufe: 2.5, stein: 3, oval: 3.2, glas: 1 };

  function bauen(O) {
    fertigMachen(O); stoff(); for (const k in O.stoffe || {}) if (!stoffe[O.stoffe[k][4] || 'innen'][k]) { const [b, h, mass, f, art] = O.stoffe[k], v = FERN ? .5 : 1, c = new THREE.CanvasTexture(leinwand(b * v, h * v, g => { g.scale(v, v); f(g, b, h); })); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.colorSpace = THREE.SRGBColorSpace; c.anisotropy = 4; stoffe[art || 'innen'][k] = art ? pbr({ map: c, vertexColors: true, roughness: .9 }) : new THREE.MeshBasicMaterial({ map: c, vertexColors: true, fog: false }); MASS[k] = mass; }
    const [mx, mz] = O.m, G = new THREE.Group(), netze = {}, teile = [], c0 = new THREE.Color(); O.rollen = [];
    const netz = (art, k) => netze[art + '.' + k] ||= { art, k, p: [], n: [], c: [], u: [] };
    /** Viereck aus vier Ecken im Umlauf, Normale n, Farbe, Helligkeit je Ecke */
    const platte = (aussen, k, e, n, farbe, uv, ton = 1) => {
      const N = netz(aussen ? 'aussen' : 'innen', k), t = Array.isArray(ton) ? ton : [ton, ton, ton, ton]; c0.set(farbe); const [a, b, c] = e, kx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ky = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), kz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      for (const i of kx * n[0] + ky * n[1] + kz * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { N.p.push(e[i][0] - mx, e[i][1], e[i][2] - mz); N.n.push(...n); N.c.push(c0.r * t[i], c0.g * t[i], c0.b * t[i]); N.u.push(uv[i][0] / MASS[k], uv[i][1] / MASS[k]); }
    };
    const flach = (aussen, k, e, oben, farbe, ton) => platte(aussen, k, e, [0, oben, 0], farbe, e.map(p => [p[0], p[2]]), ton);
    /** Balken zwischen zwei Punkten */
    const balken = (A, B, w, h, farbe, art = [.5, .4, 0]) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz); teile.push([kiste, farbe, [(A[0] + B[0]) / 2 - mx, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 - mz], [l, h, w], art, [0, -Math.atan2(dz, dx), Math.atan2(dy, Math.hypot(dx, dz))]]); };
    const quader = (P, t, q, y0, y1, lt, lq, farbe, art = [.7, 0, 0]) => { const [x, z] = P(t, q), [x1, z1] = P(t + 1, q); teile.push([kiste, farbe, [x - mx, (y0 + y1) / 2, z - mz], [lt, y1 - y0, lq], art, [0, -Math.atan2(z1 - z, x1 - x), 0]]); };
    /** Stationsname: weiße Schrift auf Blau, von beiden Seiten lesbar */
    const schild = (P, t, q, y, breit = 3, draussen) => { const [x, z] = P(t, q), [x1, z1] = P(t + 1, q), w = -Math.atan2(z1 - z, x1 - x); const art = draussen ? 'aussen' : 'innen', tafel = (O.tafel ||= {})[art] ||= (() => { const c = leinwand(1024, 128, g => { const [grund, schrift] = !draussen && O.farben.tafel || ['#1b5fae', '#fff']; g.fillStyle = grund; g.fillRect(0, 0, 1024, 128); g.fillStyle = schrift; g.font = '600 74px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(O.n, 512, 68, 980); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return stoffe[art]['tafel' + O.n] = draussen ? pbr({ map: t, roughness: .5 }) : new THREE.MeshBasicMaterial({ map: t, fog: false }); })(); for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(breit, breit / 8), tafel); m.rotation.y = w + s * Math.PI; m.position.set(x - mx + Math.sin(m.rotation.y) * .03, y, z - mz + Math.cos(m.rotation.y) * .03); G.add(m); } quader(P, t, q, y - breit / 16 - .03, y + breit / 16 + .03, breit + .06, .04, '#4c5358'); };
    /** Mast mit dem weißen U auf Blau */
    const umast = (P, t, q) => { const [x, z] = P(t, q), [x1, z1] = P(t, q + 1), y = H(x, z), w = -Math.atan2(z1 - z, x1 - x); teile.push([rohr, '#8b9094', [x - mx, y + 1.9, z - mz], [.05, 3.8, .05], MET]); quader(P, t, q, y + 3.25, y + 4.15, .16, .9, '#e9eaea'); stoffe.aussen.umast ||= (() => { const m = new THREE.CanvasTexture(leinwand(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b5fae'; g.fillRect(8, 8, 112, 112); g.strokeStyle = '#fff'; g.lineWidth = 19; g.beginPath(); g.moveTo(41, 26); g.lineTo(41, 72); g.arc(64, 72, 23, Math.PI, 0, true); g.lineTo(87, 26); g.stroke(); })); m.colorSpace = THREE.SRGBColorSpace; return pbr({ map: m, roughness: .5 }); })(); for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.86, .86), stoffe.aussen.umast); m.rotation.y = w + s * Math.PI; m.position.set(x - mx + Math.sin(m.rotation.y) * .09, y + 3.7, z - mz + Math.cos(m.rotation.y) * .09); G.add(m); } };
    /** Eigenes Wandbild: f malt ein Feld von w mal h Metern, das sich längs wiederholt */
    const muster = (k, w, h, f) => { const n = k + O.n; if (!stoffe.innen[n]) { const c = new THREE.CanvasTexture(leinwand(1024, 512, g => { g.scale(1024 / w, 512 / h); f(g); })); c.wrapS = THREE.RepeatWrapping; c.colorSpace = THREE.SRGBColorSpace; c.anisotropy = 4; stoffe.innen[n] = new THREE.MeshBasicMaterial({ map: c, vertexColors: true, fog: false }); MASS[n] = 1; } return n; };
    const Q = O.farben, stelle = (F, t, q) => [F.p[0] + F.ux * t - F.uz * q, F.p[1] + F.uz * t + F.ux * q];
    const GELAENDER = (A, B, glas) => { const l = Math.hypot(B[0] - A[0], B[2] - A[2]); if (l < .3) return; const hoch = (p, h) => [p[0], p[1] + h, p[2]], n = Math.max(1, Math.round(l / 1.3)), an = f => A.map((v, i) => v + (B[i] - v) * f); if (glas) { balken(hoch(A, 1.04), hoch(B, 1.04), .1, .12, '#c4cacc', MET); balken(hoch(A, .06), hoch(B, .06), .06, .08, '#7f868a', MET); for (let i = 0; i <= n; i++) { const p = an(i / n); balken(p, hoch(p, 1), .06, .06, '#8d9497', MET); } /* glas: Stoff der Scheiben */ platte(false, glas, [hoch(A, .1), hoch(B, .1), hoch(B, .98), hoch(A, .98)], [(B[2] - A[2]) / l, 0, (A[0] - B[0]) / l], '#ffffff', [[0, 0], [1, 0], [1, 1], [0, 1]]); return; } balken(hoch(A, 1), hoch(B, 1), .06, .06, Q.stahl || '#8d9499'); for (const h of [.25, .5, .75]) balken(hoch(A, h), hoch(B, h), .025, .025, Q.stahl || '#8d9499'); for (let i = 0; i <= n; i++) { const p = an(i / n); balken(p, hoch(p, 1), .05, .05, Q.stahl || '#8d9499'); } };

    const kreis = O.F.map(F => [...stelle(F, F.l / 2, 0), Math.hypot(F.l / 2, F.b) + .8]); // nur Nachbarn, die sich berühren können, werden verglichen
    for (const F of O.F) { const ab = teile.length, K = kreis[O.F.indexOf(F)], NB = O.F.filter((E, i) => E !== F && Math.hypot(kreis[i][0] - K[0], kreis[i][1] - K[1]) < kreis[i][2] + K[2]);
      const a = F.aussen ?? (O.aussen || !(F.h || F.d)), dunkel = F.dunkel ? t => 1 - F.dunkel * Math.min(1, t / F.l) : () => 1, W = F.wand || Q.wand, ecke = (t, q, y) => { const [x, z] = stelle(F, t, q); return [x, y, z]; };
      // Boden
      if (F.belag) { const E = [ecke(0, -F.b, F.y[0]), ecke(F.l, -F.b, F.y[1]), ecke(F.l, F.b, F.y[1]), ecke(0, F.b, F.y[0])], [k, ux, uz] = F.belag; platte(a, k, E, [0, 1, 0], F.boden, E.map(([x, , z]) => [x * ux + z * uz, z * ux - x * uz]), .9); } // eigener Belag, längs der Achse (ux, uz) verlegt
      else if (F.k === 'boden' && !F.nackt) flach(a, Q.belag || 'boden', [ecke(0, -F.b, F.y[0]), ecke(F.l, -F.b, F.y[1]), ecke(F.l, F.b, F.y[1]), ecke(0, F.b, F.y[0])], 1, F.boden || Q.boden, .9);
      if (F.k === 'gleis') { flach(a, 'stein', [ecke(0, -F.b, F.y[0]), ecke(F.l, -F.b, F.y[1]), ecke(F.l, F.b, F.y[1]), ecke(0, F.b, F.y[0])], 1, '#4d4640', [0, F.l, F.l, 0].map(t => .55 * dunkel(t))); if (!F.dunkel) for (const q of F.spur ? [-F.spur, F.spur] : [-.72, .72]) balken(ecke(0, F.q + q, F.y[0] + .1), ecke(F.l, F.q + q, F.y[1] + .1), .07, .14, '#7d7f80', [.35, .8, 0]); }
      if (F.k === 'treppe') { const n = Math.max(1, Math.round(Math.abs(F.y[1] - F.y[0]) / .172)), auf = F.y[1] > F.y[0], u = F.l / n, v = Math.abs(F.y[1] - F.y[0]) / n, S = F.boden || Q.stufe || '#b9b8b2';
        for (let i = 0; i < n; i++) { const t0 = auf ? i * u : F.l - i * u, t1 = auf ? t0 + u : t0 - u, y = Math.min(...F.y) + i * v, o = y + v, r = auf ? 1 : -1; platte(a, 'stufe', [ecke(t0, -F.b, y), ecke(t0, F.b, y), ecke(t0, F.b, o), ecke(t0, -F.b, o)], [-F.ux * r, 0, -F.uz * r], S, [[-F.b, y], [F.b, y], [F.b, o], [-F.b, o]], .62); flach(a, 'stufe', [ecke(t0, -F.b, o), ecke(t1, -F.b, o), ecke(t1, F.b, o), ecke(t0, F.b, o)], 1, S, .95); flach(a, 'stufe', [ecke(t0, -F.b, o + .004), ecke(t0 + .05 * r, -F.b, o + .004), ecke(t0 + .05 * r, F.b, o + .004), ecke(t0, F.b, o + .004)], 1, F.kante || Q.kante || '#3a3c3d', 1); }
        for (const q of [-F.b + .1, F.b - .1]) { balken(ecke(0, q, F.y[0] + .95), ecke(F.l, q, F.y[1] + .95), .05, .05, Q.stahl || '#8d9499'); } }
      if (F.k === 'rolle') {
        const n = Math.ceil(F.l / .4) + 1, g = form([[kiste, '#55595c', [0, -.1, 0], [.4, .2, 1], [.5, .6, 0]], [kiste, '#d9b21c', [-.185, .002, 0], [.02, .004, 1], PLA]]), m = new THREE.InstancedMesh(g, dingMat, n), auf = F.y[1] > F.y[0]; m.frustumCulled = false; m.receiveShadow = true; G.add(m); O.rollen.push({ F, m, n, auf }); F.lauf ??= 0; F.phase = 0;
        for (const s of [-1, 1]) { const q = s * (F.b - .06), P = (t, h) => ecke(t, q, hoehe(F, t) + h); balken(P(0, .12), P(F.l, .12), .1, .3, '#9aa1a5'); balken(P(F.naht === 'a' ? 0 : -.1, .92), P(F.l + (F.naht === 'b' ? 0 : .1), .92), .09, .07, '#17191a', PLA); platte(a, 'stein', [P(0, .2), P(F.l, .2), P(F.l, .9), P(0, .9)], [-F.uz * -s, 0, F.ux * -s], '#aebfc4', [[0, 0], [F.l, 0], [F.l, .7], [0, .7]], .8); platte(a, 'stein', [P(0, .2), P(F.l, .2), P(F.l, .9), P(0, .9)], [-F.uz * s, 0, F.ux * s], '#aebfc4', [[0, 0], [F.l, 0], [F.l, .7], [0, .7]], .8); for (const [t, h] of [[0, F.y[0]], [F.l, F.y[1]]]) if (F.naht !== (t ? 'b' : 'a')) balken(ecke(t, q, h), ecke(t, q, h + .95), .1, .1, '#9aa1a5'); }
        for (const [t, y] of [[-.25, F.y[0]], [F.l + .25, F.y[1]]]) if (F.naht !== (t < 0 ? 'a' : 'b')) teile.push([kiste, '#7e8589', (p => [p[0] - mx, p[1], p[2] - mz])(ecke(t, 0, y + .008)), [.5, .012, F.b * 2 - .2], MET, [0, -Math.atan2(F.uz, F.ux), 0]]);
      }
      // Wände
      const kanten = [['l', F.l, e => [e, -F.b], F.uz, -F.ux], ['r', F.l, e => [e, F.b], -F.uz, F.ux], ['a', 2 * F.b, e => [0, e - F.b], -F.ux, -F.uz], ['b', 2 * F.b, e => [F.l, e - F.b], F.ux, F.uz]];
      for (const [name, lang, tq, nx, nz] of kanten) {
        if (F.offen?.includes(name)) continue; const n = Math.max(1, Math.round(lang / .2)), laeufe = [], vor = (name === 'a' || name === 'b') && O.knick || .07; // an Knicken klaffen die Stücke etwas
        const wert = (r, e) => { const [t, q] = tq(e), [x, z] = stelle(F, t, q); if (r[0] === F) return r[1] ? F.bis ?? F.d ?? (F.h ? hoehe(F, t) + F.h : Math.max(H(x + nx * .1, z + nz * .1), hoehe(F, t)) + 1) : hoehe(F, t); const E = r[0], u = (x + nx * .07 - E.p[0]) * E.ux + (z + nz * .07 - E.p[1]) * E.uz; return r[1] ? decke(E, u) : hoehe(E, u); };
        for (let i = 0; i < n; i++) {
          const e = (i + .5) * lang / n, [t, q] = tq(e), [x, z] = stelle(F, t, q), ox = x + nx * vor, oz = z + nz * vor, y = hoehe(F, t); let st = [[[F, 0], [F, 1]]], tief = false, eben = false;
          for (const E of NB) { const u = bei(E, ox, oz, 0); if (u == null) continue; const h = hoehe(E, u), d = decke(E, u); if (Math.abs(h - y) < .35 && E.k !== 'gleis') eben = true; if (h < y - .6 && d > y + .3 && E.k !== 'gleis') tief = true;
            st = st.flatMap(([v, w]) => { const lo = wert(v, e), hi = wert(w, e), l = []; if (h > lo + .06) l.push([v, h < hi ? [E, 0] : w]); if (d < hi - .06) l.push([d > lo ? [E, 1] : v, w]); return h >= hi || d <= lo ? [[v, w]] : l; }); }
          if (F.gel) st = []; const rand = F.gel ? !eben : tief && !eben && F.k !== 'gleis', id = st.map(s => s.map(r => O.F.indexOf(r[0]) + '.' + r[1]).join('-')).join('|') + (rand ? 'g' : ''), v = laeufe[laeufe.length - 1]; if (v && v.id === id) v.e1 = (i + 1) * lang / n; else laeufe.push({ id, st, rand, e0: i * lang / n, e1: (i + 1) * lang / n });
        }
        for (const { st, rand, e0, e1 } of laeufe) {
          const [x0, z0] = stelle(F, ...tq(e0)), [x1, z1] = stelle(F, ...tq(e1)), t0 = dunkel(tq(e0)[0]), t1 = dunkel(tq(e1)[0]), seite = Math.abs(nx) > Math.abs(nz) ? .78 : .9;
          for (const [v, w] of st) { const s = v[0] === F && !v[1] && F.k !== 'boden' ? .25 : 0, u0 = wert(v, e0) - s, u1 = wert(v, e1) - s, o0 = wert(w, e0), o1 = wert(w, e1); if (Math.max(o0 - u0, o1 - u1) < .08) continue;
            platte(a, F.stoff || 'wand', [[x0, u0, z0], [x1, u1, z1], [x1, o1, z1], [x0, o0, z0]], [-nx, 0, -nz], F.k === 'gleis' && !F.wand ? '#8a8a86' : W, [[e0, u0], [e1, u1], [e1, o1], [e0, o0]], [.86 * seite * t0, .86 * seite * t1, seite * t1, seite * t0]);
            if (!F.h && F.d == null && F.bis == null && w[0] === F) { const fuss = (x, z, o) => F.knapp ? o - 1.4 : H(x, z) - .4, D = .22, X0 = x0 + nx * D, Z0 = z0 + nz * D, X1 = x1 + nx * D, Z1 = z1 + nz * D; flach(a, 'stein', [[x0, o0, z0], [x1, o1, z1], [X1, o1, Z1], [X0, o0, Z0]], 1, Q.kappe || '#b5b4ae', 1); platte(a, 'stein', [[X0, fuss(X0, Z0, o0), Z0], [X1, fuss(X1, Z1, o1), Z1], [X1, o1, Z1], [X0, o0, Z0]], [nx, 0, nz], Q.bruestung || '#a5a49d', [[e0, 0], [e1, 0], [e1, 1.4], [e0, 1.4]], 1); for (const [X, Z, x, z, o, r] of [[X0, Z0, x0, z0, o0, -1], [X1, Z1, x1, z1, o1, 1]]) platte(a, 'stein', [[x, fuss(X, Z, o), z], [X, fuss(X, Z, o), Z], [X, o, Z], [x, o, z]], [r * (x1 - x0) / (lang || 1), 0, r * (z1 - z0) / (lang || 1)], Q.bruestung || '#a5a49d', [[0, 0], [.2, 0], [.2, 1.4], [0, 1.4]], 1); }
          }
          if (rand) { const r = F.k === 'boden' ? 0 : 0; GELAENDER([x0 - nx * .06, hoehe(F, tq(e0)[0]) + r, z0 - nz * .06], [x1 - nx * .06, hoehe(F, tq(e1)[0]) + r, z1 - nz * .06], F.glas); }
        }
      }
      if (!F.h && F.d == null && F.fahrbar && F.offen) for (const [n, t, y] of [['a', .15, F.y[0]], ['b', F.l - .15, F.y[1]]]) if (F.offen.includes(n)) teile.push([kiste, Q.kappe || '#b5b4ae', (p => [p[0] - mx, p[1], p[2] - mz])(ecke(t, 0, y - .82)), [.3, 1.6, 2 * F.b + .1], [.8, 0, 0], [0, -Math.atan2(F.uz, F.ux), 0]]); // Schwelle: schließt den Spalt, wo das Gelände neben der ersten Stufe tiefer liegt
      // Decke, wo kein höherer Raum nach oben offen steht
      if ((F.h || F.d) && !F.dach) {
        const n = Math.max(1, Math.round(F.l / .5)), m = Math.max(1, Math.round(F.b * 2 / .5)), offen = []; let alt = null;
        for (let i = 0; i < n; i++) { let id = '', l = []; const t = (i + .5) * F.l / n, y = decke(F, t) + .15; for (let j = 0; j < m; j++) { const [x, z] = stelle(F, t, (j + .5) * 2 * F.b / m - F.b), frei = NB.some(E => { const u = bei(E, x, z, 0); return u != null && hoehe(E, u) < y && decke(E, u) > y; }); id += frei ? 1 : 0; if (!frei) { const v = l[l.length - 1]; if (v && v[1] === j) v[1] = j + 1; else l.push([j, j + 1]); } } if (alt && alt.id === id) alt.i1 = i + 1; else offen.push(alt = { id, l, i0: i, i1: i + 1 }); }
        for (const { l, i0, i1 } of offen) for (const [j0, j1] of l) { const t0 = i0 * F.l / n, t1 = i1 * F.l / n, q0 = j0 * 2 * F.b / m - F.b, q1 = j1 * 2 * F.b / m - F.b; flach(a, F.deckenstoff || 'decke', [ecke(t0, q0, decke(F, t0)), ecke(t1, q0, decke(F, t1)), ecke(t1, q1, decke(F, t1)), ecke(t0, q1, decke(F, t0))], -1, F.decke || Q.decke, [t0, t1, t1, t0].map(t => .86 * dunkel(t))); }
        if (F.licht) for (let t = 1.5; t < F.l - 1; t += F.licht) for (const q of F.lichtQ || [0]) { const p = ecke(t, q, decke(F, t) - .035); teile.push([kiste, '#fff6e0', [p[0] - mx, p[1], p[2] - mz], [1.5, .05, .16], [.4, 0, 1.4], [0, -Math.atan2(F.uz, F.ux), 0]]); }
      }
      if (F.aussen) for (let i = ab; i < teile.length; i++) teile[i].draussen = true;
    }
    if (O.dazu) O.dazu({ G, O, umast, muster, schild, platte, flach, balken, quader, teile, mx, mz, rahmen });
    for (const N of Object.values(netze)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(N.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(N.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(N.u, 2)); const m = new THREE.Mesh(g, stoff()[N.art][N.k]); m.castShadow = N.k !== 'glas' && !(O.teilen && N.art === 'innen'); m.receiveShadow = N.art === 'aussen'; m.userData.innen = N.art === 'innen'; G.add(m); }
    const oben = O.teilen ? e => e.draussen || e[2][1] > O.oben : () => true; // was auf dem Dach steht, bleibt auch von weitem zu sehen
    for (const [l, drin] of [[teile.filter(oben), false], [teile.filter(e => !oben(e)), true]]) if (l.length) { const m = new THREE.Mesh(form(l), dingMat); m.castShadow = !drin; m.receiveShadow = true; m.userData.innen = drin; G.add(m); }
    G.position.set(mx, 0, mz); szene.add(G); O.g = G;
  }

  /** Große Orte geben ihren Speicher wieder frei, wenn man weit weg ist */
  function weg(O) { szene.remove(O.g); O.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.userData.geliehen) o.geometry.dispose(); }); for (const k in O.stoffe || {}) if (!ORTE.some(E => E !== O && E.g && E.stoffe && k in E.stoffe)) for (const a of ['innen', 'aussen']) if (stoffe[a][k]) { stoffe[a][k].map.dispose(); stoffe[a][k].dispose(); delete stoffe[a][k]; } O.g = null; O.rollen = []; if (O.weg) O.weg(); }
  let warten = 0; const M4 = new THREE.Matrix4(), QU = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
  function bild(dt, R) {
    warten--; for (const O of ORTE) if (O.gross && O.g && O.gross(R) > (O.weit || 320) + 100) weg(O);
    for (const O of ORTE) {
      const w = O.gross ? O.gross(R) : Math.hypot(R.x - O.m[0], R.z - O.m[1]) - O.r; const weit = O.weit || (FERN ? 130 : 260); if (w > weit) { if (O.g) O.g.visible = false; continue; } if (!O.g) { if (w < weit * .85 && warten < 0) { warten = 12; bauen(O); } continue; } O.g.visible = true; if (O.teilen) O.teilen(R, dt);
      for (const { F, m, n, auf } of O.rollen) { // Stufen wandern; die Treppe läuft an, wenn man sie betritt, und zwar in dessen Richtung
        const t = bei(F, R.x, R.z), da = t != null && Math.abs(hoehe(F, t) - R.y) < 1, Z = F.mit; if (F.fest) F.lauf = F.fest * .5; else if (da && !F.belegt) F.lauf = Z?.belegt ? Z.lauf : t < F.l / 2 ? .5 : -.5; if (da && Z) Z.lauf = F.lauf; F.belegt = da; m.visible = w < 40; if (!m.visible) continue;
        F.phase = (F.phase + F.lauf * dt / .4 % 1 + 1) % 1; const u = auf ? 0 : Math.PI; QU.setFromEuler(EU.set(0, -Math.atan2(F.uz, F.ux) + u, 0)); V2.set(1, 1, F.b * 2 - .22); const hoch = Math.max(...F.y), unten = Math.min(...F.y);
        for (let i = 0; i < n; i++) { const s = (i - 1 + F.phase) * .4 + .2, y = Math.min(hoch - .012, Math.max(unten - .01, F.y[0] + (F.y[1] - F.y[0]) * s / F.l + .085)); M4.compose(V1.set(F.p[0] + F.ux * s - O.m[0], y, F.p[1] + F.uz * s - O.m[1]), QU, V2); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true;
      }
    }
    if (stoffe) { const k = .55 / fin.uniforms.uBel.value; for (const n in stoffe.innen) stoffe.innen[n].color.setScalar(k); } // innen ist es zu jeder Tageszeit gleich hell
  }
  return { stoffe: stoff, tore, schiene, wagensicht, imBau, lesen, malen, ORTE, rahmen, streifen, boden, blockt, traegt, sicht, innen, schneiden, reservieren, kaesten, bild, treffer, bauen };
})();
