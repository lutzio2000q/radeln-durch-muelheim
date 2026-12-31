'use strict';
// Sicherung der Bahnstrecken: Die Bahn hat Vorrang vor Autos, Rädern und Fußgängern (StVO § 19, BOStrab § 20), und die Straßenbahn bremst für alles, was auf ihrem Gleis steht.
// Dazu die Formen für Prellbock, Andreaskreuz, Lichtzeichen und Schranke; wo sie stehen, sagt "bs" in den Kacheln (werkzeuge/2z_bahnschutz.py).
const Bahnschutz = (() => {
  // ---------- Raum, den eine Bahn in den nächsten Sekunden braucht: Punkte alle zwei Meter vom Heck bis weit vor die Spitze
  const Z4 = 4, SCHAU = 6; let raum = new Map(), takt = 0; const zelle = (x, z) => (Math.floor(x / Z4) + 5000) * 20000 + Math.floor(z / Z4) + 5000;
  const halb = Z => Z.tram ? Z.linie.M.linie === 'U18' ? 1.33 : 1.17 : 1.5;
  function merken(zuege, dt, R) {
    if ((takt -= dt) > 0) return; takt = .2; raum = new Map();
    for (const Z of zuege) {
      if (Z.tief > 6 || Math.hypot(Z.x - R.x, Z.z - R.z) > 420 + Z.lang) continue; const w = Z.linie.weg, b = halb(Z); Z.klemmt = Z.v < .25 && !Z.halt ? (Z.klemmt || 0) + .2 : 0;
      const weit = Z.halt ? 2 : Z.klemmt > 3 ? 1 : Math.max(9, Z.v * SCHAU + 5); // an der Haltestelle und wenn sie selbst feststeckt, dürfen die anderen vorbei
      for (let s = -Z.lang; s <= weit; s += 2) { const S = Z.s + s; if (S < 0 || S > Z.linie.M.lang) continue; const o = w.ort(S); if (o.tief > 1 || Math.abs(o.x - R.x) > 230 || Math.abs(o.z - R.z) > 230) continue; const k = zelle(o.x, o.z), l = raum.get(k), p = { x: o.x, z: o.z, y: o.y, ux: o.ux, uz: o.uz, b, vor: s, Z }; if (l) l.push(p); else raum.set(k, [p]); }
    }
  }
  /** Liegt der Punkt im Weg einer kommenden oder stehenden Bahn? luft: halbe eigene Breite dazu */
  function liegt(x, z, y, luft, gilt) {
    if (!raum.size) return null; let best = null; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = raum.get(zelle(x + i * Z4, z + j * Z4)); if (l) for (const p of l) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.ux + dz * p.uz) < 1.1 + (p.vor <= -p.Z.lang + 1 ? 0 : .2) && Math.abs(dz * p.ux - dx * p.uz) < p.b + luft && Math.abs(y - p.y) < 2.2 && (!gilt || gilt(p)) && (!best || p.vor < best.vor)) best = p; } } return best;
  }
  // ---------- Gleise unter den Rädern: angehalten wird vor dem ersten, nicht zwischen zweien
  function aufGleis(x, z, y) {
    const T = kachelBei(x, z); if (!T || !T.fertig || !T.wege) return false; if (!T.gleisZellen) { const M = T.gleisZellen = new Map(); for (const w of T.wege) if (w.k >= BAHN) for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az))); for (let j = 0; j <= n; j++) M.set(Math.round(ax + (bx - ax) * j / n) * 1e5 + Math.round(az + (bz - az) * j / n), w.h ? w.h[i] : null); } }
    if (!T.gleisZellen.size) return false; const X = Math.round(x), Z = Math.round(z); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { const h = T.gleisZellen.get((X + i) * 1e5 + Z + j); if (h !== undefined && (h == null || Math.abs(h - y) < 2.5)) return true; } return false;
  }
  /** Weg eines Wagens als Punkte alle anderthalb Meter: [x, z, ux, uz, Strecke] */
  function pfad(P, o, passt, weit) {
    const l = [], dazu = (x, z, ux, uz) => { const v = l[l.length - 1]; l.push([x, z, ux, uz, v ? v[4] + Math.hypot(x - v[0], z - v[1]) : 0]); }, s = P.s + (P.aus || 0), fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs); dazu(P.x, P.z, fx, fz);
    if (P.bus) { const W = P.linie.weg, a = P.sIst ?? P.bei; for (let i = 1.5; i < weit; i += 1.5) { const p = W.ort(a + i); dazu(p.x - p.uz * s, p.z + p.ux * s, p.ux, p.uz); } return l; }
    const ex = o.x - o.uz * s - P.x, ez = o.z + o.ux * s - P.z, d = Math.hypot(ex, ez); for (let i = 1.5; i < d; i += 1.5) dazu(P.x + ex * i / d, P.z + ez * i / d, ex / d, ez / d);
    const L = Leben.voraus(P.q, weit, passt); for (let i = 0; i < L.length; i++) { const e = L[i], bis = i + 1 < L.length ? L[i + 1].s : weit, ux = Math.sin(e.kurs), uz = -Math.cos(e.kurs); for (let a = 0; a < bis - e.s; a += 1.5) dazu(e.x + ux * a - uz * s, e.z + uz * a + ux * s, ux, uz); } return l;
  }
  /** Autos und Busse: Tempo so, dass vor dem Gleis gehalten wird, solange eine Bahn kommt. Wer schon darauf steht oder nicht mehr halten kann, räumt es */
  function tempo(P, soll, o, passt, nase) {
    if (!raum.size) return soll; if (P.takt % 3 === 0) {
      P.gleis = null; const y = P.y, B = P.bus ? 1.3 : P.lkw ? 1.3 : .9, fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs); if ([nase - .2, 0, -1.8].some(a => liegt(P.x + fx * a, P.z + fz * a, y, B - .1))) return soll;
      const l = pfad(P, o, passt, 10 + Math.min(26, P.v * 2.6)); for (let i = 1; i < l.length; i++) { const [x, z, ux, uz, s] = l[i]; if (s < nase * .6) continue;
        const p = liegt(x, z, y, B + .1, p => { const c = ux * p.ux + uz * p.uz; return Math.abs(c) < .93 || c > 0 && p.vor < Math.max(5, p.Z.v * 2.5) || c < 0; }); if (!p) continue; if (P.lkw && p.Z.klemmt > 1) break;
        let j = i; while (j > 0 && l[j][4] > s - 7 && aufGleis(l[j][0], l[j][1], y)) j--; const da = j > 0 && l[j][4] > s - 7 && l[j][4] > nase ? l[j][4] : s; P.gleis = P.weg2 + Math.min(da, s - .5); break; } }
    if (P.weicht) soll = Math.min(soll, P.weicht > .12 ? 3.2 : 6); if (P.gleis == null) return soll; const rest = P.gleis - P.weg2 - nase - .7; if (rest < -1.2 || P.v > 3 && rest < P.v * P.v / 13) return soll; P.anAmpel = true; return Math.min(soll, Math.sqrt(2 * 2.6 * Math.max(0, rest)));
  }
  /** Neben einer Bahn, die fast in gleicher Richtung liegt: so weit zur Seite, dass beide aneinander vorbeipassen. Kommt sie im selben Streifen entgegen, geht es zum Rand, notfalls ein Stück darüber */
  function seite(P, o, wunsch) {
    P.weicht = 0; if (!raum.size) return; const B = P.bus || P.lkw ? 1.32 : .95, rand = Math.max(.2, P.q.w.b / 2 - B + .15), eigen = wunsch, weit = 10 + P.v * 2.6; for (let a = -5; a < weit; a += 2.5) for (const q of [-3, 0, 3]) { const l = raum.get(zelle(o.x + o.ux * a - o.uz * q, o.z + o.uz * a + o.ux * q)); if (l) for (const p of l) { const c = p.ux * o.ux + p.uz * o.uz, gegen = c < 0; if (Math.abs(p.y - P.y) > 2.2 || Math.abs(c) < .93 || a > 14 && !gegen) continue; const dx = p.x - o.x, dz = p.z - o.z, lat = dz * o.ux - dx * o.uz, da = Math.abs(lat - eigen), luft = p.b + B + .15, jetzt = lat - (P.s ?? eigen), neben = !gegen && a < 6 && Math.abs(jetzt) > 1.7 && Math.abs(jetzt) < 4.5; if (!neben && (da > 4.5 || da < 1.2 && !gegen)) continue; const mehr = gegen ? .7 : 0; if (gegen && Math.abs(jetzt) < luft - .35) P.weicht = Math.max(P.weicht, 1 / Math.max(1, a)); // fährt eine Bahn schon neben uns, wird nicht zu ihr hinübergezogen
      if (gegen ? lat + luft > rand + mehr && lat - luft > -rand : neben ? jetzt > 0 : lat > eigen) P.re = Math.min(P.re, Math.max(-rand, lat - luft)); else P.li = Math.max(P.li, Math.min(rand + mehr, lat + luft)); } }
  }
  /** Fußgänger: 1 = am Gleis warten, 2 = steht schon darauf und geht zügig weiter, 0 = frei */
  function zuFuss(P, ux, uz) { if (!raum.size) return 0; if (liegt(P.x, P.z, P.y, .45)) return 2; for (const a of [.5, 1.1, 1.8]) if (liegt(P.x + ux * a, P.z + uz * a, P.y, .7)) return 1; return 0; }
  /** Fahrräder: Meter bis zum Gleis, vor dem gewartet wird, sonst null */
function mitRad(P, passt) {
    if (!raum.size) return null; if ((P.gt = (P.gt || 0) + 1) % 4 === 1) { P.gleis = null; if (!liegt(P.x, P.z, P.y, .35)) { const q = P.q, L = Leben.voraus(q, 4 + P.v * 2, passt), k0 = q.w.k, s = L.length ? (P.x - L[0].x) * Math.cos(L[0].kurs) + (P.z - L[0].z) * Math.sin(L[0].kurs) : 0; let ab = 0; const o = L[0]; if (o) ab = Math.max(0, (o.x - P.x) * Math.sin(P.kurs) - (o.z - P.z) * Math.cos(P.kurs));
      const da = (x, z, a) => { if (P.gleis == null && liegt(x, z, P.y, .5)) P.gleis = P.weg2 + a; }, fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs); for (let a = .8; a < Math.min(ab, 8); a += .9) da(P.x + fx * a, P.z + fz * a, a); for (let i = 0; i < L.length && P.gleis == null; i++) { const e = L[i], bis = i + 1 < L.length ? L[i + 1].s : 4 + P.v * 2, ux = Math.sin(e.kurs), uz = -Math.cos(e.kurs); for (let a = 0; a < bis - e.s; a += .9) da(e.x + ux * a - uz * s, e.z + uz * a + ux * s, ab + e.s + a); } } }
    if (P.gleis == null) return null; const d = P.gleis - P.weg2; return d < .2 || P.v > 2 && d < P.v * P.v / 9 ? null : Math.max(0, d - 1.3);
  }

  // ---------- Die Bahn selbst fährt auf Sicht: Meter bis zum ersten Auto, Rad oder Menschen, der dann noch auf ihrem Gleis wäre
  function frei(Z, weit, alle) { // vorausgerechnet wird nur, wie weit jemand zur Seite hinausfährt; wer vor ihr herfährt, bleibt vor ihr
    if ((Z.sieht = (Z.sieht || 0) - 1) > 0) return Z.blick - Z.s; Z.sieht = 3; const w = Z.linie.weg, b = halb(Z) + .12, nah = alle.filter(e => Math.abs(e.x - Z.x) < weit + 4 && Math.abs(e.z - Z.z) < weit + 4 && Math.abs(e.y - Z.y) < 2.5); Z.blick = Z.s + 999; if (!nah.length) return 999;
    for (let a = .8; a < weit; a += 1.4) { const o = w.ort(Z.s + a), t = Math.min(1.6, Math.max(0, a - 2.5) / Math.max(2, Z.v)); for (const e of nah) { const c = Math.sin(e.kurs), d = -Math.cos(e.kurs), v = (e.v || 0) * t * (d * o.ux - c * o.uz), dx = o.x - e.x + o.uz * v, dz = o.z - e.z - o.ux * v, [L, H] = e.bus ? [1.5, 1.27] : e.eile != null ? [2.15, .88] : e.rad ? [.8, .25] : [.2, .2]; const p = Math.max(0, Math.abs(dx * c + dz * d) - L), q = Math.max(0, Math.abs(dz * c - dx * d) - H); if (p * p + q * q < b * b) { Z.blick = Z.s + a; Z.wer = e; Z.vorV = Math.max(0, (e.v || 0) * (c * o.ux + d * o.uz)); return a; } } } return 999;
  }

  // ---------- Formen; +x zeigt in Fahrtrichtung derer, für die sie gelten, beim Prellbock vom Gleis weg
  const WS = '#f1f1ec', RT = '#c01418', GR = '#8b918f', SW = '#15181a';
  const kreuz = y => [1, -1].flatMap(s => [[kiste, RT, [-.05 + s * .012, y, 0], [.02, 1.24, .17], LACK, [s * .82, 0, 0]], [kiste, WS, [-.05 + s * .012, y, 0], [.028, .74, .178], LACK, [s * .82, 0, 0]]]), mast = h => [[mastR, GR, [0, h / 2, 0], [.05, h, .05], MET]];
  const blitz = y => [[kiste, WS, [-.075, y, 0], [.012, .42, .2], LACK], [kiste, RT, [-.084, y + .1, .012], [.006, .19, .035], LACK, [.35, 0, 0]], [kiste, RT, [-.084, y, 0], [.006, .035, .12], LACK, [.5, 0, 0]], [kiste, RT, [-.084, y - .1, -.012], [.006, .19, .035], LACK, [.35, 0, 0]]];
  const lampen = y => [[kiste, SW, [-.07, y, 0], [.05, .84, .44], PLA], [kiste, WS, [-.05, y, 0], [.03, .9, .5], PLA], ...[.2, -.2].flatMap(d => [[rohr, '#1d1513', [-.1, y + d, 0], [.12, .02, .12], [.25, 0, 0], [0, 0, Math.PI / 2]], [kiste, SW, [-.16, y + d + .13, 0], [.14, .015, .24], PLA]])];
  Object.assign(FORMEN, {
    prellbock: () => form([...[-.72, .72].flatMap(z => [[kiste, '#5b4a40', [-.35, .52, z], [1.75, .13, .1], MET, [0, 0, .62]], [kiste, '#5b4a40', [.32, .5, z], [.12, 1, .1], MET], [kiste, '#5b4a40', [-.3, .16, z], [2.1, .12, .1], MET], [rohr, '#3a3d3f', [-.02, 1.06, z * 1.2], [.17, .1, .17], MET, [0, 0, Math.PI / 2]]]), [kiste, RT, [.12, 1.06, 0], [.16, .36, 2.5], LACK], ...[-.95, -.32, .32, .95].map(z => [kiste, WS, [.115, 1.06, z], [.18, .37, .3], LACK]), [kiste, '#4a4038', [.3, .2, 0], [.3, .16, 2.3], HOLZ], [rohr, GR, [.3, 1.35, 0], [.03, .7, .03], MET], [kiste, WS, [.28, 1.78, 0], [.02, .4, .62], LACK], [kiste, RT, [.268, 1.78, 0], [.01, .28, .5], LACK]]),
    andreas: () => form([...mast(2.75), ...kreuz(2.35)]), andreasblitz: () => form([...mast(3.1), ...kreuz(2.7), ...blitz(2.7)]),
    andreaslicht: () => form([...mast(3.2), ...kreuz(2.8), ...lampen(1.82)]), andreasblitzlicht: () => form([...mast(3.2), ...kreuz(2.8), ...blitz(2.8), ...lampen(1.82)]),
    schranke: () => form([[kiste, '#c9ccca', [0, .5, 0], [.42, 1, .5], LACK], [kiste, SW, [0, 1.03, 0], [.46, .06, .54], PLA], [kiste, '#4c5154', [0, .95, .36], [.16, .26, .6], MET], ...[0, 1, 2, 3, 4, 5, 6].map(i => [kiste, i % 2 ? WS : RT, [0, 1.25 + i * .66, .05 - i * .05], [.06, .67, .11], LACK, [-.075, 0, 0]])]), // offen, der Baum steht fast senkrecht
    umlauf: () => form([...[0, -1.15].map(z => [rohr, RT, [0, .52, z], [.03, 1.04, .03], LACK]), ...[1.02, .55].map(y => [rohr, WS, [0, y, -.575], [.028, 1.15, .028], LACK, [Math.PI / 2, 0, 0]])]),
  });
  const NAMEN = ['prellbock', 'andreas', 'andreaslicht', 'schranke', 'umlauf'];
  /** Aufstellen, was in den Kacheln unter "bs" steht; haus(x, z): steht dort ein Gebäude? */
  function stellen(T, l, X, Z, ding, sperren, hoehe, haus) {
    for (const [art, x0, z0, w0, y0, e] of l) {
      const x = X + x0 / 10, z = Z + z0 / 10, w = w0 / 100, c = Math.cos(w), s = Math.sin(w), y = y0 != null ? y0 / 10 : hoehe(x, z, art); if (y == null) continue;
      if (art === 0) { if (e && [[0, 0], [5, 0], [3, 2], [3, -2]].some(([a, b]) => haus(x + c * a - s * b, z + s * a + c * b))) continue; ding('prellbock', x, y, z, -w); for (let i = -1.2; i <= 1.2; i += .4) sperren(x - s * i, z + c * i, .15); continue; }
      const um = art > 2 && (art === 3 ? e > 0 : e < 0) ? Math.PI : 0; ding(NAMEN[art].replace('andreas', art < 3 && e ? 'andreasblitz' : 'andreas'), x, y, z, um - w); sperren(x, z, .1); if (art === 4) for (const i of [.4, .8, 1.15]) sperren(x + s * i * Math.sign(e), z - c * i * Math.sign(e), .05);
      if (art === 2) (T.lichtzeichen ||= []).push({ x, z, y, fx: c, fz: s, an: 0, oben: [x - c * .13, y + 2.02, z - s * .13], unten: [x - c * .13, y + 1.62, z - s * .13] });
    }
  }
  /** Lichtzeichen am Übergang: dunkel, solange nichts kommt; elf Sekunden vor der Bahn erst Gelb, dann Rot, bis sie vorbei ist. dt: Sekunden seit dem letzten Mal */
  function licht(s, dt) {
    let da = false; for (let a = 1.5; a < 20 && !da; a += 1.5) for (const q of [1.5, 4.5]) if (liegt(s.x + s.fx * a + s.fz * q, s.z + s.fz * a - s.fx * q, s.y, 1)) { da = true; break; }
    if (!da) for (const Z of Verkehr.zuege) { if (Z.tief > 1 || !Z.linie.weg || Z.v < .5 || Math.hypot(Z.x - s.x, Z.z - s.z) > 200) continue; for (let v = 0; v < Z.v * 11 + 6 && !da; v += 5) { const o = Z.linie.weg.ort(Z.s + v), x = o.x - s.x, z = o.z - s.z, a = x * s.fx + z * s.fz; da = a > 1 && a < 20 && Math.abs(x * s.fz - z * s.fx - 3) < 5 && Math.abs(o.y - s.y) < 3; } if (da) break; }
    s.an = da ? s.an + dt : 0; return !da ? null : s.an < 3 ? [s.unten, [2.6, 1.5, .15]] : [s.oben, [2.6, .1, .06]];
  }
  return { stellen, licht, merken, liegt, tempo, seite, zuFuss, mitRad, frei, aufGleis };
})();
