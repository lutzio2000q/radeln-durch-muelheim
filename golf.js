'use strict';
// Golfplätze Raffelberg und Selbeck: gemähte Spielbahnen, Abschläge, Grüns, Sandbunker und Fahnen (werkzeuge/2z_golf.py, Umrisse aus OpenStreetMap).
const Golf = (() => {
  FORMEN.golffahne = () => form([[rohr, '#f1efe6', [0, 1.1, 0], [.014, 2.2, .014], PLA], [kiste, '#c9212b', [.24, 1.98, 0], [.46, .34, .012], [.7, 0, 0]], [rohr, '#101210', [0, .012, 0], [.055, .02, .055], PLA]]);
  /** Rasen und Sand kommen als Bodenflächen dazu, unter Wasser, Parkplatz und Pflaster */
  function lesen(T, d, X, Z) {
    const g = d.gf; T.golf = null; if (d.go && T.wege) T.wege = T.wege.filter(w => !d.go.includes(w.nr)); if (!g) return; T.golf = { X, Z, rasen: [[], []], gruen: [] }; T.golf.fahnen = [];
    for (const [a, ...r] of g) { if (a === 4) { for (let i = 0; i < r.length; i += 2) T.golf.fahnen.push([X + r[i] / 10, Z + r[i + 1] / 10]); continue; } if (a < 3) T.golf.rasen[a >> 1].push(r); if (a === 2) T.golf.gruen.push(r); }
    if (d.golfdrin) return; d.golfdrin = true; const vorn = d.f.filter(f => f[0] !== F_SAND && f[0] !== F_WASSER && f[0] !== F_PARKPLATZ && f[0] !== F_PFLASTER), oben = d.f.filter(f => !vorn.includes(f)); d.f = [...vorn, ...g.filter(q => q[0] < 3).map(q => [F_SPORT, q.slice(1)]), ...oben, ...g.filter(q => q[0] === 3).map(q => [F_SAND, q.slice(1)])];
  }
  /** Auf den Grüns stehen keine Halme */
  function malen(g, T, farbe, s, o) { if (!T.golf) return; g.fillStyle = farbe; for (const r of T.golf.gruen) { g.beginPath(); for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo']((r[i] / 10 + o) * s, (r[i + 1] / 10 + o) * s); g.fill(); } }
  /** Abstand jedes Geländepunkts zum Rand der Bahnen und der Grüns in Metern, innen positiv: gibt auch im groben Netz glatte Mähkanten */
  function abstaende(T, p) {
    if (!T.golf) return null; const n = p.length / 3, a = new Float32Array(n * 2).fill(-20), { X, Z, rasen } = T.golf;
    rasen.forEach((l, art) => { for (const r of l) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
      for (let k = 0; k < n; k++) { const x = (p[k * 3] - X) * 10, z = (p[k * 3 + 2] - Z) * 10; if (x < x0 - 100 || x > x1 + 100 || z < z0 - 100 || z > z1 + 100) continue; let d = 1e12, in_ = false;
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ax = r[j], az = r[j + 1], u = r[i] - ax, v = r[i + 1] - az, f = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))), dx = x - ax - u * f, dz = z - az - v * f; d = Math.min(d, dx * dx + dz * dz); if (az > z !== r[i + 1] > z && x < u * (z - az) / v + ax) in_ = !in_; }
        const w = Math.sqrt(d) / 10 * (in_ ? 1 : -1), q = k * 2 + art; if (w > a[q]) a[q] = Math.min(w, 20); }
    } }); return a;
  }
  const bauen = (T, ding) => { if (T.golf) for (const [x, z] of T.golf.fahnen) ding('golffahne', x, H(x, z), z, x * 7 % 6.28); };
  return { lesen, malen, abstaende, bauen };
})();
