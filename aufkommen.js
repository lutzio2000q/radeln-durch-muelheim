'use strict';
// Wie viel ist gerade los? Echte Zählwerte: Autobahnen nach den Dauerzählstellen der Bundesanstalt für Straßen- und Verkehrswesen (Stundenwerte 2025, je Richtung und Tagesart), Stadtstraßen nach dem Lärmaktionsplan der Stadt (Autos am Tag) mit dem Tagesgang gezählter Bundesstraßen im Umkreis.
const Aufkommen = (() => {
  let D = null, L = null, gilt = -1; const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), DURCH = { 5829: 3, 5002: 3, 5065: 3, 5639: 3 };
  const laden = async () => { try { D = await holen('verkehr.json'); } catch { D = null; } };
  const artVon = tag => { const w = (tag + 4) % 7; return w === 0 || Fahrplan.feiertag(tag) ? 3 : w === 6 ? 2 : w === 5 ? 1 : 0; };
  /** Tagesart und Stunde: die echte Uhrzeit wie bei Bus und Bahn. Wer von Hand Tag, Abend oder Nacht einstellt und draußen ist es ganz anders, bekommt den Verkehr, der dazu passt. */
  function lage(zeit) {
    const { tag, sek } = Fahrplan.jetzt(), n = Math.floor(sek / 20) + zeit * 1e5 + tag * 1e6; if (n === gilt) return L; gilt = n; let h = sek / 3600; const d = Menue.draussen(new Date(Fahrplan.ms));
    if (zeit === 2 && d !== 2 && h > 6 && h < 21.5) h = 23; else if (zeit === 1 && (h < 5 || h > 9 && h < 15.5 || h > 22.5)) h = 19; else if ((zeit === 0 || zeit === 3) && (h < 5 || h >= 21.5)) h = 11;
    return L = { tag, h, a: [artVon(tag - 1), artVon(tag), artVon(tag + 1)] };
  }
  /** Stundenwerte zwischen den Stundenmitten verbinden, über Mitternacht mit dem Nachbartag */
  const wert = (l, f) => { const u = l.h - .5, i = Math.floor(u), g = u - i, w = k => k < 0 ? f(l.a[0])[k + 24] : k > 23 ? f(l.a[2])[k - 24] : f(l.a[1])[k]; return w(i) * (1 - g) + w(i + 1) * g; };
  const rausch = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  // ---------- Autobahn: welche Zählstelle gilt hier, in welche Richtung fährt man?
  function stelle(w) {
    if (w.zst) return w.zst; const a = w.p[0], b = w.p[w.p.length - 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let nr, ux, uz; // ux, uz: grobe Richtung 1 der Autobahn (Osten oder Norden)
    if (z < 700) { nr = x < -5725 ? 5829 : x < -2360 ? 5830 : x < 353 ? 5831 : x < 1879 ? 5832 : 5833; ux = .966; uz = .259 * (x < -2360 ? -1 : 1); }
    else if (Math.abs(dx * .488 + dz * .873) / l > .8) { nr = z < 7000 ? 5002 : 5065; ux = -.488; uz = -.873; }
    else { nr = x < -5200 ? 5039 : x < -4000 ? 5639 : x < 2000 ? 5911 : 5912; ux = .87; uz = -.49; }
    const r = dx * ux + dz * uz > 0 ? 0 : 1, spuren = w.spuren || Math.max(1, Math.round((w.b - 3) / 3.7)); return w.zst = { nr, r, spuren, rampe: spuren < 2 || w.b < 8.5, durch: DURCH[nr] || 2, ux: r ? -ux : ux, uz: r ? -uz : uz };
  }
  /** Lage auf einer Zählstelle: Autos in der Stunde, Anteil Lastwagen, Auslastung, Stau von 0 bis 1. Ob es sich staut, ist an jedem Tag und in jeder Stunde etwas anders. */
  let merke = new Map(), merkt = -1;
  function bahn(s, zeit) {
    const l = lage(zeit); if (merkt !== gilt) { merkt = gilt; merke = new Map(); } const k = s.nr * 2 + s.r, da = merke.get(k); if (da) return da; const B = D.bahn[s.nr], q = wert(l, a => B.kfz[a][s.r]), last = q / B.voll[s.r], t = l.h * 1.5, i = Math.floor(t), g = t - i, n = j => rausch(l.tag * 31 + j * 7 + s.r * 3 + (s.nr < 5900 ? 1 : 2)) * 2 - 1, laune = n(i) * (1 - g) + n(i + 1) * g;
    const stau = klemme((last + laune * .11 - .92) / .09, 0, 1), frei = 27.5 - 5 * last ** 3, e = { q, lkw: wert(l, a => B.lkw[a][s.r]) / 100, last, stau, v: frei * (1 - stau) + 6.5 * stau }; merke.set(k, e); return e;
  }

  // ---------- Stadt
  /** Autos am Tag auf dieser Straße */
  function amTag(w) {
    if (w.dtv != null) return w.dtv; const e = D && w.n && D.strassen[w.n]; if (typeof e === 'number') return w.dtv = e;
    if (e) { const [x, z] = w.p[w.p.length >> 1]; let best = 1e18, v = 0; for (let i = 0; i < e.length; i += 3) { const d = (e[i] - x) ** 2 + (e[i + 1] - z) ** 2; if (d < best) { best = d; v = e[i + 2]; } } return w.dtv = v; }
    return w.dtv = w.k === HAUPT ? w.n ? w.b >= 11 ? 8000 : 4500 : 3000 : w.k === WOHN ? w.b >= 7 ? 1300 : 750 : 100;
  }
  /** Autos in der Stunde, beide Richtungen zusammen (Autobahn: diese Fahrbahn) */
  const menge = (w, zeit) => { if (!D) return w.k === AUTOBAHN ? 2500 : w.k === HAUPT ? 900 : 70; if (w.k === AUTOBAHN) { const s = stelle(w), e = bahn(s, zeit); return s.rampe ? e.q * .13 : e.q; } return amTag(w) * wert(lage(zeit), a => D.gang[a]) / 1000; };
  /** Autos auf 100 Metern: Menge durch Tempo, in der Stadt mit den Halten an den Ampeln */
  const dichte = (w, zeit) => menge(w, zeit) / 36 / (w.k === AUTOBAHN ? D && !stelle(w).rampe ? bahn(stelle(w), zeit).v : 16 : w.k === HAUPT ? 9.5 : 7.5);
  /** Anteil der Lastwagen: Autobahn wie gezählt; in der Stadt ein Drittel der Bundesstraßen, nur wo viel fährt */
  const lkw = (w, zeit) => !D ? .08 : w.k === AUTOBAHN ? bahn(stelle(w), zeit).lkw : w.k === HAUPT && w.b >= 6.5 && amTag(w) > 7000 ? wert(lage(zeit), a => D.lkw[a]) / 300 : 0;
  return { laden, lage, stelle, bahn, amTag, menge, dichte, lkw, get da() { return !!D; } };
})();
