'use strict';
// Verkehrsinseln mitten auf Straßen mit Gegenverkehr: flache Köpfe mit Bordstein, dazwischen der Durchgang für Fußgänger, davor das blaue Schild „rechts vorbei“.
// Lage aus OpenStreetMap, Länge, Breite und Belag aus dem Luftbild (werkzeuge/2z_inseln.py). Autos und Busse halten daneben Abstand.
const Verkehrsinsel = (() => {
  const HOCH = .19, FLACH = 4, BRAUN = hell('#8d6a4c', 1.15), HELL = hell('#ffffff', 1.12), WIESE = new THREE.Color(1.25, .74, .95), RUNDUM = 6;
  /** T.inseln: Mittellinie p, halbe Breite b, Belag art (0 Pflaster, 1 rot, 2 Gras, 3 Beet, 4 ebener Durchgang), Schild 1 am Anfang, 2 am Ende */
  function lesen(T, d, X, Z) {
    T.inseln = (d.vi || []).map(([l, b, art, schild]) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([X + l[i] / 20, Z + l[i + 1] / 20]); let lang = 0; for (let i = 1; i < p.length; i++) lang += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const a = p[0], e = p[p.length - 1], w = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; return { p, b: b / 100, art, schild, lang, x: (a[0] + e[0]) / 2, z: (a[1] + e[1]) / 2, ux: (e[0] - a[0]) / w, uz: (e[1] - a[1]) / w }; }).filter(I => I.p.length > 1 && I.lang > .2);
  }
  /** Schilder für strassenbild.js: am freien Ende, dem Verkehr zugewandt, der darauf zufährt */
  function schilder(T) {
    return T.inseln.flatMap(I => { const aus = [], n = I.p.length - 1; for (const [bit, i, j] of [[1, 0, 1], [2, n, n - 1]]) if (I.schild & bit) { const l = Math.hypot(I.p[j][0] - I.p[i][0], I.p[j][1] - I.p[i][1]) || 1, ux = (I.p[j][0] - I.p[i][0]) / l, uz = (I.p[j][1] - I.p[i][1]) / l, tief = Math.min(.75, I.lang * .4); aus.push({ x: I.p[i][0] + ux * tief, z: I.p[i][1] + uz * tief, a: Math.atan2(-uz, -ux) }); } return aus; });
  }
  /** Umriss: außen rund, zum Durchgang hin gerade; r = halbe Breite */
  function umriss(I, r, kurz) {
    const p = I.p, n = p.length, quer = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, re = [], li = [], tief = Math.min(I.b, I.lang * .45);
    const punkte = []; let s = 0; for (let i = 0; i < n; i++) { if (i) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), t = Math.max(1, Math.ceil(l / 1.5)), q = quer(i); for (let k = 1; k < t; k++) punkte.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / t, ...q, s + l * k / t]); s += l; } punkte.push([p[i][0], p[i][1], ...quer(i), s]); }
    const bei = u => { let k = 1; while (k < punkte.length - 1 && punkte[k][4] < u) k++; const a = punkte[k - 1], b = punkte[k], f = Math.max(0, Math.min(1, (u - a[4]) / (b[4] - a[4] || 1))); return a.map((v, i) => v + (b[i] - v) * f); }, setzen = (u, w) => { const [x, z, qx, qz] = bei(u); re.push([x + qx * w, z + qz * w]); li.push([x - qx * w, z - qz * w]); };
    const vorn = I.schild & 1, hinten = I.schild & 2, rand = I.b - r; if (vorn) for (let k = 0; k <= RUNDUM; k++) { const a = k / RUNDUM * Math.PI / 2; setzen(rand + (tief - rand) * (1 - Math.cos(a)), Math.max(.02, r * Math.sin(a))); } else setzen(kurz ? rand : 0, r);
    for (const q of punkte) if (q[4] > (vorn ? tief : rand) + .3 && q[4] < I.lang - (hinten ? tief : rand) - .3) setzen(q[4], r);
    if (hinten) for (let k = RUNDUM; k >= 0; k--) { const a = k / RUNDUM * Math.PI / 2; setzen(I.lang - rand - (tief - rand) * (1 - Math.cos(a)), Math.max(.02, r * Math.sin(a))); } else setzen(I.lang - (kurz ? rand : 0), r);
    return [re, li];
  }
  /** Köpfe und Durchgänge in das Netz der Wege; ecke = bodenEcke */
  function malen(T, N, s, ecke) {
    for (const I of T.inseln) {
      const eben = I.art === FLACH, y = eben ? .15 : HOCH, [re, li] = umriss(I, eben ? I.b : I.b - .15, true), n = re.length; N.quer = [-I.uz, I.ux, 0];
      const uv = (x, z) => [(x - I.x) * -I.uz + (z - I.z) * I.ux, (x - I.x) * I.ux + (z - I.z) * I.uz], legen = (x, z, h, f) => ecke(N, x, z, h, f, ...uv(x, z)), streifen = (A, B) => { for (let i = 1; i < A.length; i++) s.push(A[i - 1], A[i], B[i - 1], A[i], B[i], B[i - 1]); };
      N.art = [[E.verbund, E.verbund, E.rasen, E.wald, E.gehweg][I.art], 5, I.b + 1, .5]; const f = [WEISS, ROT, WIESE, BRAUN, HELL][I.art]; streifen(re.map(([x, z]) => legen(x, z, y, f)), li.map(([x, z]) => legen(x, z, y, f)));
      if (eben) continue; const [ra, la] = umriss(I, I.b, false), m = Math.min(n, ra.length); if (m !== n) continue; N.art = [E.beton, 3, I.b + 1, .5]; const kante = (I2, A2, dreh) => { const oben = I2.map(([x, z]) => legen(x, z, y, WEISS)), rand = A2.map(([x, z]) => legen(x, z, y - .01, WEISS)), unten = A2.map(([x, z]) => legen(x, z, .1, hell('#ffffff', .72))); dreh ? (streifen(oben, rand), streifen(rand, unten)) : (streifen(rand, oben), streifen(unten, rand)); };
      kante(re, ra, false); kante(li, la, true); for (const [i, da] of [[0, I.schild & 1], [n - 1, I.schild & 2]]) if (!da) i ? kante([li[i], re[i]].reverse(), [la[i], ra[i]].reverse(), false) : kante([li[i], re[i]], [la[i], ra[i]], false); // gerade Kante am Durchgang
    }
  }
  /** Autos und Busse: rechts an der Insel vorbei. P.li und P.re sind die Grenzen ihrer Spur, gemessen von der Straßenmitte nach rechts. o läuft dem Wagen voraus: die Grenze gilt, bis er selbst vorbei ist */
  function seite(P, o, wunsch) {
    P.insel = P.knapp = 0; const gross = P.bus || P.lkw, B = gross ? 1.27 : P.masse ? P.masse.HALB : .92, hinten = gross ? 7 : P.masse ? P.masse.LANG * .6 : 3, weit = 9 + (P.v || 0) * 1.4; let l = null; for (const [a, b] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]]) { const T = kachelBei(o.x + a, o.z + b); if (T && T.inseln && T.inseln.length && !(l ||= []).includes(T)) l.push(T); } if (!l) return;
    const g = B + (P.lkw ? .5 : B > 1.2 ? .2 : .35), ist = (P.z - o.z) * o.ux - (P.x - o.x) * o.uz, weg = e => { e = Math.min(1.3, Math.max(0, e)); P.knapp = Math.max(P.knapp, e); return e; }; // ist der Wagen selbst noch zu nah, lenkt er stärker
    for (const T of l) for (const I of T.inseln) { const dx = I.x - o.x, dz = I.z - o.z, vor = dx * o.ux + dz * o.uz, h = I.lang / 2; if (vor - h > weit || (I.x - P.x) * o.ux + (I.z - P.z) * o.uz + h < -hinten || Math.abs(I.ux * o.ux + I.uz * o.uz) < .8) continue; const quer = dz * o.ux - dx * o.uz; if (Math.abs(quer) > 4) continue; P.insel = Math.max(P.insel, 1 / Math.max(1.5, vor - h)); if (wunsch > quer - .3) P.li = Math.max(P.li, quer + I.b + g + weg(quer + I.b + g - ist)); else P.re = Math.min(P.re, quer - I.b - g - weg(ist - quer + I.b + g)); }
  }
  /** Radfahrer mit s m Abstand rechts der Straßenmitte: an der Insel weiter rechts */
  function rad(o, s) { const T = kachelBei(o.x, o.z); if (!T || !T.inseln || !T.inseln.length) return s; for (const I of T.inseln) { const dx = I.x - o.x, dz = I.z - o.z, vor = dx * o.ux + dz * o.uz, h = I.lang / 2; if (vor - h > 7 || vor + h < -2) continue; const quer = dz * o.ux - dx * o.uz; if (Math.abs(quer) < 4 && s > quer - .3) s = Math.max(s, quer + I.b + .6); } return s; }
  /** Hier steht ein Kopf, luft m mehr ringsum: nichts davon darf bewachsen oder zugeparkt sein */
  const besetzt = (T, x, z, luft = 0) => !!T.inseln && T.inseln.some(I => { const dx = x - I.x, dz = z - I.z; return Math.abs(dx * I.ux + dz * I.uz) < I.lang / 2 + luft && Math.abs(dz * I.ux - dx * I.uz) < I.b + luft; });
  return { lesen, schilder, malen, seite, rad, besetzt };
})();
