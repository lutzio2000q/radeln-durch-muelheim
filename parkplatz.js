'use strict';
// Parkplätze: Striche der Stellplätze und abgestellte Autos. Lage, Abstand und Winkel der Buchten stammen aus dem Luftbild (werkzeuge/2z_stellplaetze.py), welche Bucht gerade besetzt ist, ist erfunden.
const Parkplatz = (() => {
  // Reihe: Ecke der ersten Bucht an der Gasse, Richtung, Anzahl, Teilung, Winkel der Buchten, Tiefe, Striche, Belegung
  const lesen = (r, X, Z) => { const w = r[2] / 1000, t = w + r[5] / 1000; return { x: X + r[0] / 10, z: Z + r[1] / 10, ux: Math.cos(w), uz: Math.sin(w), dx: Math.cos(t), dz: Math.sin(t), n: r[3], p: r[4] / 10, l: r[6] / 10, striche: r[7], voll: r[8] / 10 }; };

  /** Weiße Striche zwischen den Buchten, dem Boden angelegt */
  function striche(N, idx, reihen, X, Z, ecke, farbe, art) {
    N.art = art;
    for (const r of reihen) {
      const R = lesen(r, X, Z); if (!R.striche) continue; N.quer = [-R.dz, R.dx, 0]; const qx = -R.dz * .055, qz = R.dx * .055;
      for (let i = 0; i <= R.n; i++) {
        const x = R.x + R.ux * R.p * i, z = R.z + R.uz * R.p * i, P = [.15, R.l * .5, R.l - .1].map(v => [ecke(N, x + R.dx * v - qx, z + R.dz * v - qz, .12, farbe, 0, v), ecke(N, x + R.dx * v + qx, z + R.dz * v + qz, .12, farbe, .11, v)]);
        for (let k = 1; k < 3; k++) { const [a, b] = P[k - 1], [c, d] = P[k]; idx.push(a, b, c, b, d, c); }
      }
    }
  }

  /** Abgestellte Autos; r = Zufall der Kachel, frei(x, z, c, s) prüft den Platz, stellen(x, z, Winkel, Art, Farbe) stellt das Auto hin */
  function autos(reihen, X, Z, r, frei, stellen) {
    for (const q of reihen) {
      const R = lesen(q, X, Z), a = Math.atan2(-R.dz, R.dx);
      for (let i = 0; i < R.n; i++) {
        const da = r() < R.voll, vor = r() < .72 ? 0 : Math.PI, art = r(), farbe = r() * 12 | 0, dreh = (r() - .5) * .05, tief = R.l * .5 + (r() - .5) * .3; if (!da) continue;
        const x = R.x + R.ux * R.p * (i + .5) + R.dx * tief, z = R.z + R.uz * R.p * (i + .5) + R.dz * tief; if (frei(x, z, R.dx, R.dz)) stellen(x, z, a + vor + dreh, art < .45 ? 0 : art < .9 ? 1 : 2, farbe);
      }
    }
  }
  return { striche, autos };
})();
