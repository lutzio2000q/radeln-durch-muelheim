'use strict';
// Mitfahren: das Rad rollt über einen Weg an Bord, steht dort fest und wird mitgenommen, bis man wieder aussteigt. Schiff, Bus, Bahn und Luftschiff geben nur vor, wo der Platz ist und von wo die Kamera zusieht.
const Fahrgast = (() => {
  // wagen: { platz() → [x, y, z, kurs], mitte() → [x, y, z, kurs], blick: [[weit, hoch], …] Kamera von außen, nah und fern, bug() → [x, y, z] Auge für den Blick von Bord, tempo() → m/s }
  let m = null, seite = .3, art = -1; const weich = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); }, dreh = a => Math.atan2(Math.sin(a), Math.cos(a)), sicht = [0, 0, 0], ziel = [0, 0, 0]; let da = 0;
  const lang = p => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); return l; };
  const auf = (p, l, s) => { let i = 1; while (i < p.length - 1 && l[i] < s) i++; const f = Math.min(1, Math.max(0, (s - l[i - 1]) / Math.max(.01, l[i] - l[i - 1]))); return p[i].map((v, k) => p[i - 1][k] + (v - p[i - 1][k]) * f); };
  /** Einsteigen: über die Punkte in weg an Bord rollen; gleich: schon drin sitzen */
  function ein(wagen, weg, R, gleich) { if (m) return; seite = .3; da = 0; m = { wagen, s: 'ein', t: 0, weg: [[R.x, R.y, R.z], ...weg], kurs: R.kurs }; m.dauer = Math.max(2.5, lang([...m.weg, wagen.platz()]).at(-1) / 2.6 + 1); if (gleich) m.s = 'mit'; }
  /** Aussteigen: über die Punkte in weg an Land, dort in Richtung kurs stehen */
  function aus(weg, kurs, fertig) { if (!m || m.s !== 'mit') return; m.s = 'aus'; m.t = 0; m.weg = [m.wagen.platz(), ...weg]; m.ende = kurs; m.fertig = fertig; m.dauer = Math.max(2.5, lang(m.weg).at(-1) / 2.6 + 1); }
  /** true, solange jemand anderes das Rad führt. Lenken dreht dabei die Kamera um das Fahrzeug. */
  function schritt(dt, R, lenk) { if (!m) return false; R.v = R.tritt = 0; R.lenk = 0; R.brems = false; R.neig *= 1 - Math.min(1, dt * 6); R.nick *= 1 - Math.min(1, dt * 6); R.hub *= 1 - Math.min(1, dt * 9); R.deck = true; R.steht = m.s === 'mit'; seite = m.wagen.steuert ? Math.max(-1.25, Math.min(1.25, seite + (lenk ? lenk * 1.6 : -seite * 3) * dt)) : dreh(seite + lenk * dt * 1.5); /* im Führerstand geht der Blick von selbst wieder nach vorn */ return true; }
  /** Nach den Fahrzeugen: Rad an seinen Platz setzen */
  function bild(dt, R) {
    if (!m) return; m.t += dt; const P = m.wagen.platz(); if (m.s === 'mit') { [R.x, R.y, R.z, R.kurs] = P; return; }
    const p = (m.s === 'ein' ? [...m.weg, P] : m.weg).map(q => q.slice(0, 3)), l = lang(p), L = l.at(-1), s = weich(m.t / m.dauer) * L, [x, y, z] = auf(p, l, s), v = auf(p, l, Math.min(L, s + .7)), h = auf(p, l, Math.max(0, s - .4)), w = Math.hypot(x - R.x, z - R.z);
    let k = Math.atan2(v[0] - h[0], -(v[2] - h[2])); const rest = L - s; if (m.s === 'ein' && rest < 1.6) k = P[3]; if (m.s === 'aus' && rest < 1.2) k = m.ende; if (m.s === 'aus' && s < .5) k = P[3]; R.kurs += dreh(k - R.kurs) * Math.min(1, dt * 5); R.x = x; R.y += (y - R.y) * Math.min(1, dt * 14); R.z = z; rad.treten(0, w / .345, 0);
    if (m.t < m.dauer) return; if (m.s === 'ein') { m.s = 'mit'; return; } const f = m.fertig; m = null; if (f) f(); R.v = 0;
  }
  /** Standort und Blickpunkt der Kamera; n = eingestellte Kamera (0 nah, 1 fern, 2 von Bord aus) */
  function kamera(dt, n, von) {
    if (!m) return null; if (n !== art || !da) { if (!da) for (let i = 0; i < 3; i++) sicht[i] = von[i]; art = n; da = da || .001; if (n === 2) seite = 0; else if (!seite) seite = .3; } da += dt;
    const W = m.wagen, [x, y, z, k] = W.mitte(); if (n === 2 && W.bug) { const [a, b, c] = W.bug(), q = k + seite; sicht[0] = a; sicht[1] = b; sicht[2] = c; return { x: a, y: b, z: c, bx: a + Math.sin(q) * 20, by: b - (W.neig || 1.6), bz: c - Math.cos(q) * 20 }; }
    const [weit, hoch] = W.blick[n ? 1 : 0], q = k + seite + Math.PI; let sx = Math.sin(q), sz = -Math.cos(q), l = weit, h = y + hoch; const un = Unten.wagensicht(x, y, z, q, k + Math.PI, weit, h); if (un) ({ l, h, sx, sz } = un); const D = decken(x, z, y, weit + 6); // unter Brücken tiefer, vor Häusern näher heran
    if (!un) for (let s = 6; s < weit; s += 2) if (dachHoehe(x + sx * s, z + sz * s) > y + 2 + (hoch - 2) * s / weit) { l = Math.max(7, s - 2); break; }
    if (!un && D.length) for (let s = 0; s <= l + 5; s += 1.5) { const u = decke(D, x + sx * s, z + sz * s, y); if (u < 1e8) h = Math.min(h, Math.max(y + 2.2, u - .7)); }
    ziel[0] = x + sx * l; ziel[2] = z + sz * l; ziel[1] = un ? h : Math.max(h, H(ziel[0], ziel[2]) + 1.4); const f = weich(da / 2.5), g = Math.min(1, dt * 3.5); if (f < 1) for (let i = 0; i < 3; i++) sicht[i] += (ziel[i] - sicht[i]) * Math.max(g, f * f); else { sicht[0] = ziel[0]; sicht[2] = ziel[2]; sicht[1] += (ziel[1] - sicht[1]) * g; }
    return { x: sicht[0], y: sicht[1], z: sicht[2], bx: x, by: y + (W.auge ?? 1.6), bz: z };
  }
  return { ein, aus, schritt, bild, kamera, abbrechen: () => { m = null; }, get dabei() { return m ? m.wagen : null; }, get sitzt() { return !!m && m.s === 'mit'; }, /** im Wagen statt auf dem Rad */ get drin() { return !!m && !!m.wagen.innen && m.s === 'mit'; }, get rollt() { return !!m && m.s !== 'mit'; }, get tempo() { return m && m.wagen.tempo ? m.wagen.tempo() : null; }, get seite() { return seite; } };
})();
