'use strict';
// Stadtrundfahrt mit dem Robotaxi: die Halte in Fahrtreihenfolge (kürzeste Runde, 44 km) und der Kameraflug zum Gebäude. Gefahren wird in robotaxi.js.
// Die Blickpunkte sind mit werkzeuge/pruefen/t_tourblick.js berechnet: freie Sicht zwischen Häusern und Bäumen hindurch. Wo die Straße keine hat, fliegt die Kamera ein Stück voraus.
const Rundfahrt = (() => {
  // Name, Ortsteil, Halt am Straßenrand [x, z], Kamera [x, z, Meter über dem Boden], Blick auf [x, z, Meter über dem Boden]
  const HALTE = [
    ['Altes Rathaus Heißen', 'Heißen', [18.5, -19.1], [18.5, -19.1, 3.4], [-20, -27, 6]],
    ['St. Marien-Hospital', 'Stadtmitte', [-2522.6, 729.2], [-2522.6, 729.2, 3.4], [-2575, 762, 11]],
    ['Max-Planck-Institut für Kohlenforschung', 'Kahlenberg', [-2785.3, 1732.4], [-2785.3, 1732.4, 3.4], [-2765.7, 1699, 6.7]],
    ['Haus Urge', 'Kahlenberg', [-2977.1, 2037.7], [-2976.5, 2041.4, 19.3], [-2985, 2073, 8.5]],
    ['Bismarckturm', 'Kahlenberg', [-3106.8, 2057.3], [-3106.8, 2057.3, 3.4], [-3089, 2117, 10.4]],
    ['Wasserbahnhof', 'Schleuseninsel', [-3384.9, 1109.7], [-3384.9, 1109.7, 3.4], [-3372, 1142, 5]],
    ['Petrikirche', 'Altstadt', [-2927.5, 698.5], [-2927.5, 698.5, 10], [-2866, 686, 21]],
    ['Kunstmuseum Alte Post', 'Stadtmitte', [-2899.7, 382.2], [-2884, 403.9, 9.4], [-2901.4, 373.7, 8]],
    ['MedienHaus', 'Stadtmitte', [-2899.7, 382.2], [-2860, 446, 14], [-2912, 431, 10]],
    ['Rathaus', 'Stadtmitte', [-3061.3, 476.7], [-3061.3, 476.7, 26], [-3150, 470, 26]],
    ['Amtsgericht', 'Stadtmitte', [-3089.4, 57.8], [-3077.8, 46.9, 21.4], [-3141, 30, 10]],
    ['Friedrich-Wilhelms-Hütte', 'Stadtmitte', [-3388.7, -254], [-3388.7, -254, 10], [-3375, -170, 11]],
    ['St. Mariae Rosenkranz', 'Styrum', [-3972.4, -1365.4], [-3972.4, -1365.4, 3.4], [-3909, -1424, 27]],
    ['Röhrenwerke', 'Styrum', [-3082.1, -1397.1], [-3100, -1430, 45], [-3190, -1617, 10]],
    ['Schloss Styrum', 'Styrum', [-4710.7, -1355.9], [-4718.2, -1295.8, 8.5], [-4740, -1258, 6.7]],
    ['Aquarius Wassermuseum', 'Styrum', [-4710.7, -1355.9], [-4741.5, -1236.9, 41], [-4677.6, -1200, 22]],
    ['Theater an der Ruhr', 'Speldorf', [-6916.2, -799.9], [-6916.2, -799.9, 6], [-7012, -785, 5]],
    ['Rennbahn Raffelberg', 'Speldorf', [-6332, -803], [-6527.2, -663.3, 8.2], [-6573, -584, 6]],
    ['Camera Obscura', 'Broich', [-3805.6, 317.9], [-3862, 410, 14], [-3907, 383, 13.5]],
    ['Ringlokschuppen', 'Broich', [-3716.5, 404.8], [-3804.6, 495, 15.8], [-3870, 495, 6.3]],
    ['Schloß Broich', 'Broich', [-3605.6, 657.5], [-3605.6, 657.5, 3.4], [-3668, 615, 8]],
    ['Dorfkirche Saarn', 'Saarn', [-3249.8, 3201.2], [-3249.8, 3201.2, 6], [-3268, 3235, 10.8]],
    ['Kloster Saarn', 'Saarn', [-3090.5, 3356.6], [-3090.5, 3356.6, 16], [-3040, 3318, 10.8]],
    ['Die Fünte', 'Heißen', [-153.9, 374.8], [-153.9, 374.8, 3.4], [-140.5, 350, 3.6]],
    ['Rhein-Ruhr-Zentrum', 'Heißen', [2383.5, -586.2], [2311.3, -557.9, 43.4], [2170, -520, 8]]
  ].map(([n, teil, halt, kamera, blick]) => ({ n, teil, halt, kamera, blick }));
  const HALTEN = 8, weich = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); }; let F = null;

  /** Steht zwischen Kamera und Gebäude ein Haus? */
  const sicht = (P, B, r) => { const l = Math.hypot(B[0] - P[0], B[2] - P[2]); for (let s = 0; s < l - r; s += 3) { const f = s / l; if (dachHoehe(P[0] + (B[0] - P[0]) * f, P[2] + (B[2] - P[2]) * f) > P[1] + (B[1] - P[1]) * f - 1) return false; } return true; };
  /** Hängen in P oder dicht davor Äste vor dem Bild? */
  const kahl = (P, B) => { const l = Math.hypot(B[0] - P[0], B[1] - P[1], B[2] - P[2]), T = new Set([-24, 0, 24].flatMap(a => [-24, 0, 24].map(b => kachelBei(P[0] + a, P[2] + b)))); for (const t of T) if (t && t.dinge) for (let a = 0; a < 6; a++) { const D = t.dinge['b' + a]; if (D && a !== 4) for (let i = 0; i < D.length; i += 8) { const s = D[i + 5]; for (let w = 0; w < Math.min(l, 26); w += 4) { const f = w / l, u = Math.hypot(P[0] + (B[0] - P[0]) * f - D[i], P[2] + (B[2] - P[2]) * f - D[i + 2]), v = P[1] + (B[1] - P[1]) * f - D[i + 1]; if (u < (w > 8 ? 2.4 : 5.6) * s && v > 0 && v < 17 * s) return false; } } } return true; };
  /** Kameraflug zum Halt o beginnen */
  function los(o) {
    const [x, z, h] = o.kamera, [bx, bz, bh] = o.blick, B = [bx, H(bx, bz) + bh, bz]; let P = [x, H(x, z) + h, z];
    if (innerWidth < innerHeight) for (const k of [1.6, 1.45, 1.3, 1.15]) { const l = Math.hypot(x - bx, z - bz), q = [bx + (x - bx) * k, 0, bz + (z - bz) * k]; q[1] = Math.max(H(q[0], q[2]) + h, P[1]) + (k - 1) * l * .25; if (dachHoehe(q[0], q[2]) < q[1] - 2 && sicht(q, B, Math.min(l * .7, 45)) && kahl(q, B)) { P = q; break; } } // hochkant weiter weg, damit das Gebäude aufs Bild passt
    { const u = P[0] - bx, w = P[2] - bz; B[1] -= Math.hypot(u, w) * .05; if (innerWidth < innerHeight) { B[0] += w * .07; B[2] -= u * .07; } } F = { P, B, t: 0, auf: 0, hub: null, ein: 0 };
  }
  /** Lage der Kamera im Flug: a kommt vom Blick auf das Taxi und wird verändert; false, wenn gerade nichts zu zeigen ist */
  function kamera(a, dt) {
    if (!F) return false; const { P, B } = F, weit = Math.hypot(P[0] - a.x, P[2] - a.z);
    if (F.hub == null) { F.ein = Math.min(5, 2.2 + weit / 45); F.hub = 0; for (let f = .1; f < .95; f += .05) { const x = a.x + (P[0] - a.x) * f, z = a.z + (P[2] - a.z) * f; F.hub = Math.max(F.hub, (Math.max(dachHoehe(x, z), H(x, z)) + 3 - a.y - (P[1] - a.y) * f) / Math.sin(f * Math.PI)); } } // über Dächer hinweg
    F.t += dt; if (F.ab != null) { F.ab += dt; if (F.ab > F.ein) { F = null; return false; } } else if (F.t > F.ein + HALTEN) F.ab = 0;
    const f = F.ab == null ? weich(F.t / F.ein) : weich(1 - F.ab / F.ein), w = (F.t - F.ein - HALTEN / 2) * .009, c = Math.cos(w), s = Math.sin(w), dx = P[0] - B[0], dz = P[2] - B[2], g = weich(f * 1.25), q = (u, v, k = f) => u + (v - u) * k; // langsam seitlich am Gebäude vorbei
    a.x = q(a.x, B[0] + dx * c - dz * s); a.z = q(a.z, B[2] + dx * s + dz * c); a.y = q(a.y, P[1]) + F.hub * Math.sin(f * Math.PI); a.bx = q(a.bx, B[0], g); a.by = q(a.by, B[1], g); a.bz = q(a.bz, B[2], g); return true;
  }
  return { HALTE, los, kamera, /** gleich wieder zum Taxi zurück */ zurueck() { if (F && F.ab == null) { const f = weich(F.t / F.ein); F.ein = Math.min(F.ein, 2.5); F.ab = f >= 1 ? 0 : (1 - F.t / F.ein) * F.ein; if (!(F.ab >= 0)) F.ab = 0; } }, aus() { F = null; }, /** wird gerade etwas gezeigt? */ get zeigt() { return !!F; }, get bleibt() { return !!F && F.ab == null; } };
})();
