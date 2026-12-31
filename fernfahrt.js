'use strict';
// Fahren auf der Autobahn: Abstand nach dem Tempo des Vordermanns, Überholen und Wiedereinscheren, Stop-and-go bei Stau. Dazu die Lastwagen: Sattelzüge auf der Autobahn, kleinere auch in der Stadt. Keine echten Firmen.
const Fernfahrt = (() => {
  const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), zz = (a, b) => a + Math.random() * (b - a), S = w => Aufkommen.stelle(w), haupt = w => w.k === AUTOBAHN && !S(w).rampe; let uhr = 0;
  /** Mitte der Spur i, gezählt von links */
  const mitte = (w, i) => { const n = S(w).spuren, s = Math.min(3.75, (w.b - 1.9) / n); return -w.b / 2 + 1.2 + s * (klemme(i, 0, n - 1) + .5); };
  function einordnen(P) { const s = S(P.q.w), r = Math.min(s.durch, s.spuren) - 1; P.sp = P.lkw || Math.random() < .5 ? r : Math.random() * (r + 1) | 0; P.spw = P.q.w; }
  /** Wo soll der Wagen quer zur Fahrbahn fahren? An Stellen, an denen sich die Zahl der Spuren ändert, gilt die nächstliegende. */
  function spur(w, P) {
    if (P.sp == null || !P.spw) { if (P.s == null) einordnen(P); else { P.sp = S(w).spuren - 1; P.spw = w; } }
    if (P.spw !== w) { const n = S(w).spuren; if (!haupt(P.spw)) P.sp = n - 1; else if (n !== S(P.spw).spuren || Math.abs(P.spw.b - w.b) > .6) { let best = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs(mitte(w, i) - P.s); if (d < best) { best = d; P.sp = i; } } } P.spw = w; }
    return mitte(w, P.sp);
  }
  /** Fährt der Wagen gerade auf die Autobahn auf? Meter bis zur Fahrbahn, sonst 999 */
  function auffahrt(P) { if (P.takt % 8 === 1 || P.einf == null) { P.einf = 999; if (P.q.w.k === AUTOBAHN && !haupt(P.q.w)) { const e = Leben.voraus(P.q, 130, w => w.k === AUTOBAHN).find(e => haupt(e.w)); if (e) P.einf = e.s; } } return P.einf; }
  const wunsch = P => (P.lkw ? 23.4 : S(P.q.w).nr < 5900 && S(P.q.w).nr > 5800 ? 27.8 : 32.5) * (P.lkw ? .97 + (P.eile - .99) * .25 : P.eile);
  /** Neues Tempo: soll ist die Obergrenze aus Kurve, Ampel am Ende der Abfahrt und Ähnlichem */
  function tempo(P, soll, dt, fahrzeuge, fx, fz, zeit) {
    const w = P.q.w, s = S(w), auf = !haupt(w), E = Aufkommen.da ? Aufkommen.bahn(s, zeit) : { stau: 0, last: .5 }; let v0 = auf ? Math.min(wunsch(P), 17 + Math.max(0, 90 - P.einf) * .1) : wunsch(P) * (1 - .14 * E.last ** 4);
    if (E.stau) { const welle = .5 + .5 * Math.sin((P.x * s.ux + P.z * s.uz + 4.4 * uhr) / 66), langsam = 1.6 + 12 * welle ** 1.5; v0 = v0 * (1 - E.stau) + Math.min(v0, langsam) * E.stau; }
    const v = P.v, vorn = P.lkw ? 1.4 : 2.2, hinten = P.lkw ? P.lkw > 1 ? 15.2 : 7.3 : 2.2, da = [-1, 0, 1].map(() => ({ g: 999, v: 99, hg: 999, hv: 0 }));
    for (const e of fahrzeuge) {
      if (e === P || e.von === P) continue; const dx = e.x - P.x, dz = e.z - P.z, vor = dx * fx + dz * fz; if (vor > 125 || vor < -70 || Math.abs(e.y - P.y) > 2.5 || Math.cos(e.kurs - P.kurs) < .5) continue; const A = e.von || e, quer = dx * -fz + dz * fx; if (Math.abs(quer) > 8 + vor * vor / 650) continue; const Ah = A.sp != null && A.q && haupt(A.q.w), zu = auf ? Ah && P.einf < 80 && vor > 0 && vor < 50 && A.sp === S(A.q.w).spuren - 1 : !Ah && A.einf < 80 && vor > 2 && vor < 45 && quer > 0 && P.sp === s.spuren - 1; // Reißverschluss an der Auffahrt: wer vorn ist, fährt zuerst
      const ds = !auf && Ah ? A.s + A.aus - P.s : quer; if (Math.abs(ds) > 5.6 && !zu) continue; const l = zu || Math.abs(ds) < 1.95 ? 1 : ds < 0 ? 0 : 2, halb = A.lkw || e.dienst ? 1.5 : 2.2;
      if (vor > 0) { const g = vor - halb - vorn; if (g < da[l].g) { da[l].g = g; da[l].v = e.v; } } else { const g = -vor - halb - hinten; if (g < da[l].hg) { da[l].hg = g; da[l].hv = e.v; } }
    }
    const M = da[1], amax = P.lkw ? .7 : 1.7, folge = (g, u, z) => { const x = 2.4 + Math.max(0, z * (P.lkw ? 1.5 : 1.15) + z * (z - u) / (2 * Math.sqrt(amax * 2.4))); return (x / Math.max(.4, g)) ** 2; };
    let a = amax * (1 - (v / Math.max(1, v0)) ** 4 - folge(M.g, M.v, v)); if (M.g < .6) a = -8; if (soll < v) a = Math.min(a, (soll - v) * 1.6); if (!auf) wechseln(P, w, s, da, v0, E, folge); return Math.max(0, v + klemme(a, -8, amax) * dt);
  }
  function wechseln(P, w, s, [L, M, R], v0, E, folge) {
    if (uhr < (P.spAb || 0) || P.takt % 9) return; const v = P.v, n = s.spuren, r = Math.min(s.durch, n) - 1, frei = o => o.g > 3 + v * .55 && o.g > 4 + (v - o.v) * 3 && o.hg > 3 + o.hv * .45 + Math.max(0, o.hv - v) * 3.2, neu = d => { P.sp += d; P.spAb = uhr + zz(4, 9); P.zieht = [d, uhr + 3]; };
    if (P.sp > r) { if (frei(L)) neu(-1); return; } // Beschleunigungsstreifen: einfädeln
    if (P.sp > 0 && !P.lkw && M.g < 14 + v * 1.9 && M.v < v0 - 1.8 && frei(L) && (L.g > M.g + 12 || L.v > M.v + 1.5)) return neu(-1);
    if (P.sp < r && E.last < .93 && !E.stau && frei(R) && (R.g > 24 + v * 2.6 || R.v > v0 - .5) && Math.random() < .4) return neu(1);
  }
  const schwenk = P => P.zieht && uhr < P.zieht[1] ? P.zieht[0] : 0;

  // ---------- Lastwagen: der Bezugspunkt ist die Vorderachse, Hinterachse und Auflieger laufen nach
  const FARBEN = ['#f4f4f0', '#e4e6e6', '#c3ccd4', '#f0e6cc', '#aebfa6', '#93aac4', '#d79a86', '#c94a3c', '#f4f4f0', '#dcb75a'].map(f => new THREE.Color(f)), GLAS = [.07, .1, 0], d = '#1a1d1f', RAD = '#17191a'; let netze = null, brems = null;
  const reifen = new THREE.CylinderGeometry(1, 1, 1, 20, 1), rad = (x, z, r = .5, b = .32) => [[reifen, RAD, [x, r, z], [r, b, r], [.85, 0, 0], [Math.PI / 2, 0, 0]], [reifen, '#9aa0a1', [x, r, z + Math.sign(z) * .012], [r * .52, b, r * .52], MET, [Math.PI / 2, 0, 0]]];
  function kabine(L, y1, B) { // vorn bei +1.4, L = Länge
    const F = new THREE.Shape(), a = 1.4; F.moveTo(a - L, .95); F.lineTo(a - .04, .95); F.lineTo(a, 1.5); F.lineTo(a - .1, y1 - .55); F.lineTo(a - .42, y1); F.lineTo(a - L, y1 + (y1 > 3 ? .28 : 0)); F.closePath(); const h = y1 > 3 ? 1.06 : .62, t = [[new THREE.ExtrudeGeometry(F, { depth: 1, bevelEnabled: false }), '#ffffff', [0, 0, -B], [1, 1, B * 2], LACK]];
    t.push([kiste, '#0d1114', [a - .045 - (y1 > 3 ? 0 : .02), 1.62 + h / 2, 0], [.05, h, B * 1.82], GLAS, [0, 0, y1 > 3 ? .071 : .16]], [kiste, d, [a - .02, .72, 0], [.12, .5, B * 1.96], PLA], [kiste, d, [a + .0, 1.24, 0], [.05, .3, B * 1.3], PLA], [kiste, '#6b7173', [a + .012, 1.24, 0], [.05, .03, B * 1.24], MET], [kiste, d, [a - .1, 1.68 + h, 0], [.22, .05, B * 1.9], PLA], [kiste, d, [a - L / 2, .7, 0], [L - .3, .5, B * 1.7], PLA]);
    for (const z of [-1, 1]) t.push([kiste, '#10161a', [a - .72, y1 > 3 ? 2.12 : 1.94, z * (B - .012)], [.86, h * .72, .03], GLAS], [kiste, d, [a - 1.24, 1.75, z * (B - .012)], [.02, 1.5, .03], PLA], [kiste, d, [a - .2, 1.55, z * (B - .012)], [.02, 1.1, .03], PLA], [kiste, '#5d6365', [a - .72, .82, z * (B + .01)], [.7, .06, .1], MET], [kiste, d, [a - 1.4, 1.06, z * (B - .01)], [1.3, .1, .05], PLA], [kiste, d, [a - .12, y1 > 3 ? 2.15 : 1.95, z * (B + .15)], [.12, h * .72, .2], PLA], [kiste, '#fff6dc', [a + .035, .78, z * (B - .33)], [.04, .2, .4], [.2, 0, 9]], [kiste, '#e8a33a', [a - .1, 1.0, z * (B - .01)], [.16, .1, .03], [.3, 0, .6]]); return t;
  }
  const ruecklicht = (x, B, y = .95) => [-1, 1].flatMap(z => [[kiste, '#e01212', [x - .015, y, z * (B - .28)], [.04, .15, .42], [.3, 0, 1.6]], [kiste, '#f2f2f0', [x - .012, y + .3, z * (B - .06)], [.03, .07, .1], [.4, 0, .2]]]);
  function formen() {
    const B = 1.24, zug = [...kabine(2.25, 3.45, B), [kiste, d, [-2.2, .82, 0], [4.4, .24, .86], PLA], [kiste, '#2b2f31', [-3.2, 1.05, 0], [1, .16, 1], MET], ...[-1, 1].flatMap(z => [...rad(0, z * 1.04), ...rad(-3.7, z * .98, .5, .56), [kiste, '#b9bfc0', [-1.9, .72, z * .98], [1.3, .52, .5], MET], [kiste, d, [-3.7, 1.08, z * 1], [1.16, .05, .6], PLA]])];
    const h = -12.05, v = 1.55, lang = v - h, auf = [[kiste, '#ffffff', [(v + h) / 2, 2.62, 0], [lang, 2.74, 2.5], [.62, 0, 0]], [kiste, d, [(v + h) / 2, 1.16, 0], [lang - .06, .2, 2.46], PLA], [kiste, d, [-4.6, .93, 0], [9, .24, .9], PLA], [kiste, '#ffffff', [h - .012, 2.62, 0], [.03, 2.6, 2.36], [.5, .2, 0]], [kiste, '#3a3e40', [h - .03, 2.62, 0], [.03, 2.6, .05], PLA], [kiste, '#c9cdcc', [h + .3, .52, 0], [.1, .14, 2.3], MET], [kiste, '#33383a', [(v + h) / 2, 3.97, 0], [lang + .02, .06, 2.54], PLA]];
    for (const z of [-1, 1]) { for (const x of [-6.4, -7.7, -9]) auf.push(...rad(x, z * 1.02, .5, .4)); auf.push([kiste, '#8b9192', [-3.6, .66, z * 1.12], [3.4, .1, .04], MET], [kiste, '#8b9192', [-3.6, .92, z * 1.12], [3.4, .1, .04], MET], [kiste, '#565c5e', [-1.5, .7, z * .82], [.14, .9, .14], MET], [kiste, d, [-10.6, .82, z * .95], [1.5, .46, .5], PLA], [kiste, '#d7b53a', [(v + h) / 2, 1.27, z * 1.258], [lang - .1, .05, .01], [.4, 0, .1]]); for (let i = 1; i < 7; i++) auf.push([kiste, '#9ea3a3', [h + lang * i / 7, 2.6, z * 1.256], [.05, 2.6, .012], [.6, 0, 0]]); } auf.push(...ruecklicht(h, B));
    const s = -7.15, solo = [...kabine(1.95, 2.66, 1.18), [kiste, d, [-3.4, .8, 0], [7, .24, .84], PLA], [kiste, '#ffffff', [(-.8 + s) / 2, 2.3, 0], [-.8 - s, 2.4, 2.4], [.55, 0, 0]], [kiste, d, [(-.8 + s) / 2, 1.05, 0], [-.8 - s, .14, 2.36], PLA], [kiste, '#ffffff', [s - .012, 2.3, 0], [.03, 2.26, 2.26], [.5, .2, 0]], [kiste, '#3a3e40', [s - .03, 2.3, 0], [.03, 2.26, .05], PLA], [kiste, '#8b9192', [s + .2, .5, 0], [.1, .12, 2.1], MET], ...[-1, 1].flatMap(z => [...rad(0, z * 1, .46, .3), ...rad(-4.7, z * .94, .46, .52), [kiste, '#8b9192', [-2.4, .74, z * 1.08], [2.6, .1, .04], MET]]), ...ruecklicht(s, 1.18, .86)];
    return [zug, auf, solo].flatMap(t => [form(t.filter(e => e[1] === '#ffffff')), form(t.filter(e => e[1] !== '#ffffff'))]); // Lack getrennt: nur Kabine und Aufbau bekommen Farbe
  }
  function aufbauen(max) {
    netze = formen().map((g, i) => { const m = new THREE.InstancedMesh(g, dingMat, max); if (i % 2 === 0) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; szene.add(m); return m; });
    brems = new THREE.InstancedMesh(form([-1, 1].map(z => [kiste, '#ffffff', [0, 0, z * .96], [.05, .17, .44]])), Robotaxi.BREMSROT, max); brems.frustumCulled = false; brems.count = 0; brems.visible = false; szene.add(brems);
  }
  function lkwAus(P, art) { P.lkw = art; P.taxi = false; P.art = 0; P.links = false; P.farben = [Math.random() * FARBEN.length | 0, Math.random() * FARBEN.length | 0]; P.punkte = []; P.masse = art > 1 ? { LANG: 16.5, HALB: 1.25, VORN: 1.4, RAD: 3.7 } : { LANG: 8.6, HALB: 1.2, VORN: 1.4, RAD: 4.7 }; P.hx = P.hz = P.ax = P.az = null; stellen(P, 0); return P; }
  /** Zugmaschine und Auflieger hinter der Vorderachse nachziehen, Punkte für die anderen Wagen */
  function stellen(P, dt) {
    const zieh = (x, z, hx, hz, l, kurs) => { if (hx == null) return [x - Math.sin(kurs) * l, z + Math.cos(kurs) * l]; const dx = x - hx, dz = z - hz, k = Math.hypot(dx, dz) || 1; return [x - dx / k * l, z - dz / k * l]; }, art = P.lkw > 1, rs = art ? 3.7 : 4.7, hoch = (x, z, alt) => { const y = Leben.hoehe(x, z, P.h); return alt == null || !dt || Math.abs(y - alt) > 2 ? y : alt + (y - alt) * Math.min(1, dt * 10); };
    [P.hx, P.hz] = zieh(P.x, P.z, P.hx, P.hz, rs, P.kurs); P.hy = hoch(P.hx, P.hz, P.hy); P.rumpf = Math.atan2(P.x - P.hx, P.hz - P.z); P.nickV = Math.atan2(P.y - P.hy, rs); const ux = Math.sin(P.rumpf), uz = -Math.cos(P.rumpf), pkt = (x, z, k) => ({ x, z, y: P.y, v: P.v, kurs: k, eile: 1, dienst: true, von: P, wart: 0, haelt: false }); P.punkte.length = 0; P.punkte.push(pkt(P.x, P.z, P.rumpf));
    if (art) { const kx = P.x - ux * 3.2, kz = P.z - uz * 3.2; [P.ax, P.az] = zieh(kx, kz, P.ax, P.az, 7.7, P.rumpf); P.ay = hoch(P.ax, P.az, P.ay); P.kx = kx; P.kz = kz; P.ky = P.y + (P.hy - P.y) * 3.2 / 3.7; P.anh = Math.atan2(kx - P.ax, P.az - kz); P.nickA = Math.atan2(P.ky - P.ay, 7.7); const ax = Math.sin(P.anh), az = -Math.cos(P.anh); for (const e of [3.3, 6.9, 10.5]) P.punkte.push(pkt(kx - ax * e, kz - az * e, P.anh)); P.ex = kx - ax * 12.1; P.ez = kz - az * 12.1; P.ey = P.ay - Math.sin(P.nickA) * 4.4; }
    else { for (const e of [2.9, 5.7]) P.punkte.push(pkt(P.x - ux * e, P.z - uz * e, P.rumpf)); P.ex = P.x - ux * 7.2; P.ez = P.z - uz * 7.2; P.ey = P.hy - Math.sin(P.nickV) * 2.5; }
  }
  function setzen(m, x, y, z, kurs, nick, f, x0, z0) { const i = m.count++, w = Math.PI / 2 - kurs, c = Math.cos(w), s = Math.sin(w), cn = Math.cos(nick), sn = Math.sin(nick); m.instanceMatrix.array.set([c * cn, sn, -s * cn, 0, -c * sn, cn, s * sn, 0, s, 0, c, 0, x - x0, y, z - z0, 1], i * 16); if (f && m.instanceColor) m.instanceColor.array.set([f.r, f.g, f.b], i * 3); }
  function zeichnen(autos, x0, z0, dt, max) {
    uhr += dt; if (!netze) { if (!autos.some(P => P.lkw)) return; aufbauen(max); } for (const m of [...netze, brems]) { m.count = 0; m.position.set(x0, 0, z0); }
    for (const P of autos) { if (!P.lkw || netze[0].count + netze[4].count >= max) continue; for (const k of [0, 1]) if (P.lkw > 1) { setzen(netze[k], P.x, P.y, P.z, P.rumpf, P.nickV, FARBEN[P.farben[0]], x0, z0); setzen(netze[2 + k], P.kx, P.ky, P.kz, P.anh, P.nickA, FARBEN[P.farben[1]], x0, z0); } else setzen(netze[4 + k], P.x, P.y, P.z, P.rumpf, P.nickV, FARBEN[P.farben[1]], x0, z0); if (P.licht >= 2) setzen(brems, P.ex, P.ey + (P.lkw > 1 ? .95 : .86), P.ez, P.lkw > 1 ? P.anh : P.rumpf, 0, null, x0, z0); }
    for (const m of [...netze, brems]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }
  /** Steht hier ein Lastwagen? */
  function trifft(P, x, z, y) { if (Math.abs(P.y - y) > 2.6 || Math.hypot(P.x - x, P.z - z) > 20) return false; const in2 = (mx, mz, k, v, h) => { const dx = x - mx, dz = z - mz, s = Math.sin(k), c = -Math.cos(k), l = dx * s + dz * c; return l < v && l > h && Math.abs(dx * -c + dz * s) < 1.4; }; return in2(P.x, P.z, P.rumpf, 1.55, P.lkw > 1 ? -4.4 : -7.3) || P.lkw > 1 && in2(P.kx, P.kz, P.anh, 1.6, -12.2); }
  return { haupt, auffahrt, spur, tempo, schwenk, wunsch, lkwAus, stellen, zeichnen, trifft };
})();
