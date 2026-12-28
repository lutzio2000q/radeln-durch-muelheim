'use strict';
// Gleisbett (werkzeuge/2u_gleisbett.py): Straßenbahn und Stadtbahn auf eigenem Gleiskörper liegen im Schotter mit Schwellen oder in einer festen Decke. Auf Fahrbahnen, Wegen und Plätzen bleibt alles, wie es ist.
const Gleisbett = (() => {
  function lesen(T, l, X, Z) { T.betten = (l || []).map(([art, ...v]) => ({ art, p: Array.from({ length: v.length / 4 }, (_, i) => [X + v[i * 4] / 10, Z + v[i * 4 + 1] / 10, v[i * 4 + 2] / 10, v[i * 4 + 3] / 10]) })); }
  /** Zuerst, also unter allen Wegen. N: Netz der Wege, idx: unterste Schicht */
  function bauen(T, N, idx) {
    for (const B of T.betten || []) {
      const lang = [0]; for (let i = 1; i < B.p.length; i++) lang.push(lang[i - 1] + Math.hypot(B.p[i][0] - B.p[i - 1][0], B.p[i][1] - B.p[i - 1][1]));
      const q = bodenzug({ p: B.p }, 1.8), l = lang[lang.length - 1]; if (q.length < 2) continue; const ges = q[q.length - 1].s || 1, ton = B.art ? farbe('#cdbba8') : hell('#fff', .86); let i = 1, vor = null; N.art = B.art ? [E.asphalt_alt, 0, 2, .4] : [E.schotter, 6, 1.9, .4];
      for (const p of q) {
        const s = p.s / ges * l; while (i < lang.length - 1 && lang[i] < s) i++; const f = Math.min(1, Math.max(0, (s - lang[i - 1]) / (lang[i] - lang[i - 1] || 1))), a = B.p[i - 1], b = B.p[i], li = a[2] + (b[2] - a[2]) * f, re = a[3] + (b[3] - a[3]) * f; N.quer = [p.qx, p.qz, 1];
        const R = [-li, -li / 2, 0, re / 2, re].map(d => bodenEcke(N, p.x + p.qx * d, p.z + p.qz * d, .1, ton, d, p.s)); if (vor) for (let k = 1; k < 5; k++) idx.push(vor[k - 1], vor[k], R[k - 1], vor[k], R[k], R[k - 1]); vor = R;
      }
    }
  }
  /** Kein Gras und keine Kräuter im Bett */
  function malen(g, T, ton, s, X, Z, o) { g.strokeStyle = ton; for (const B of T.betten || []) for (let i = 1; i < B.p.length; i++) { const a = B.p[i - 1], b = B.p[i], ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz) || 1, m = (a[3] + b[3] - a[2] - b[2]) / 4; g.lineWidth = (a[2] + a[3] + .3) * s; g.beginPath(); g.moveTo((a[0] - uz / l * m - X + o) * s, (a[1] + ux / l * m - Z + o) * s); g.lineTo((b[0] - uz / l * m - X + o) * s, (b[1] + ux / l * m - Z + o) * s); g.stroke(); } }
  return { lesen, bauen, malen };
})();
