'use strict';
// Oberleitung über Bahn, Straßenbahn und Stadtbahn (werkzeuge/2t_oberleitung.py): Masten, Ausleger und Querjoche je Kachel als ein Netz, Fahrdraht und Tragseil als einfache Linien. Auf dem Handy nur in der Nähe und ohne Tragseil an der Straßenbahn.
const Oberleitung = (() => {
  const WEIT = FERN ? 240 : 520, DRAHTWEIT = FERN ? 130 : 300, STAHL = [.36, .40, .38], ROHR = [.52, .54, .53], ISO = [.30, .13, .08], TRAM_ = [.30, .33, .32];
  let stoff = null, linie = null;
  function lesen(T, o, X, Z) { T.leitung = o ? { X, Z, o } : null; }
  /** Vierkant zwischen zwei Punkten: b Breite unten, b2 oben */
  function stab(p, n, c, ix, a, e, b, b2, f) {
    const d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map(v => v / l), s = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], q = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], ql = Math.hypot(...q), v = q.map(w => w / ql), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const [s1, s2, m] of [[v, w, 1], [w, v, -1]]) for (const r of [1, -1]) { const k = p.length / 3; for (const [P, br] of [[a, b / 2], [e, b2 / 2]]) for (const o of [-1, 1]) { p.push(P[0] + (s1[0] * r + s2[0] * o) * br, P[1] + (s1[1] * r + s2[1] * o) * br, P[2] + (s1[2] * r + s2[2] * o) * br); n.push(s1[0] * r, s1[1] * r, s1[2] * r); c.push(...f); } if (r * m > 0) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  function bauen(T, gr, sperren) {
    const L = T.leitung; if (!L) return; const { X, Z, o } = L, p = [], n = [], c = [], ix = [], S = (...a) => stab(p, n, c, ix, ...a), x_ = v => X + v / 10, z_ = v => Z + v / 10;
    const m = o.m || []; for (let i = 0; i < m.length; i += 5) { const [art, x, z, y1] = [m[i], x_(m[i + 1]), z_(m[i + 2]), m[i + 4] / 10], auf = Ruhrbruecken.oben(x, z, y1), y0 = auf ? auf.y : m[i + 3] / 10, f = auf ? auf.f : art ? TRAM_ : STAHL; S([x, y0, z], [x, y1, z], art ? .24 : .34, art ? .14 : .2, f); S([x, y0, z], [x, y0 + (art ? .45 : .35), z], art ? .34 : .7, art ? .32 : .66, art ? f : [.55, .54, .5]); sperren(x, z, .05); }
    const a = o.a || []; for (let i = 0; i < a.length; i += 6) { // Ausleger: Stützrohr, Spitzenrohr, Seitenhalter
      const art = a[i], x = x_(a[i + 1]), z = z_(a[i + 2]), y = a[i + 3] / 10, e = [x_(a[i + 4]), z_(a[i + 5])], l = Math.hypot(e[0] - x, e[1] - z) || 1, ux = (e[0] - x) / l, uz = (e[1] - z) / l, P = (s, h) => [x + ux * s, y + h, z + uz * s];
      if (art) { S(P(0, .62), P(l + .3, .42), .07, .055, ROHR); if (l > 2.4) S(P(0, 1.15), P(l * .72, .5), .02, .02, ROHR); S(P(l, .42), P(l, .02), .03, .03, ISO); }
      else { S(P(.1, .35), P(l, 1.42), .07, .06, ROHR); S(P(.1, 1.72), P(l, 1.42), .045, .045, ROHR); S(P(.12, .36), P(.5, .5), .13, .13, ISO); S(P(.12, 1.72), P(.5, 1.69), .11, .11, ISO); S(P(Math.max(.4, l * .45), .82), P(l + .55, .42), .045, .04, ROHR); S(P(l + .5, .42), P(l, .03), .03, .025, ROHR); }
    }
    const j = o.j || []; for (let i = 0; i < j.length; i += 7) { // Querjoch: zwei Masten, Fachwerkträger, an jedem Gleis hängt der Draht am Träger
      const A = [x_(j[i]), z_(j[i + 1])], B = [x_(j[i + 2]), z_(j[i + 3])], y = j[i + 4] / 10, l = Math.hypot(B[0] - A[0], B[1] - A[1]), P = (s, h) => [A[0] + (B[0] - A[0]) * s / l, y + h, A[1] + (B[1] - A[1]) * s / l];
      S([A[0], j[i + 5] / 10, A[1]], [A[0], y + .75, A[1]], .4, .3, STAHL); S([B[0], j[i + 6] / 10, B[1]], [B[0], y + .75, B[1]], .4, .3, STAHL); S(P(0, .7), P(l, .7), .12, .12, STAHL); S(P(0, .05), P(l, .05), .12, .12, STAHL); const k = Math.max(2, Math.round(l / (FERN ? 3 : 1.6))); for (let q = 0; q < k; q++) S(P(l * q / k, q % 2 ? .05 : .7), P(l * (q + 1) / k, q % 2 ? .7 : .05), .06, .06, STAHL); sperren(...A, .05); sperren(...B, .05);
    }
    for (const v of o.r || []) altgleis(v.map((q, i) => i % 2 ? z_(q) : x_(q)), p, n, c, ix);
    T.signale = []; const s_ = o.s || []; for (let i = 0; i < s_.length; i += 6) signal(s_[i], x_(s_[i + 1]), z_(s_[i + 2]), s_[i + 3] / 10, s_[i + 4] / 10, s_[i + 5] / 1000, S, T); for (const s of T.signale) sperren(s.x, s.z, .05);
    T.leitungNetz = new THREE.Group(); T.leitungNetz.userData.leitung = true; if (ix.length) { const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); stoff ||= pbr({ vertexColors: true, roughness: .6, metalness: .25 }); const k = new THREE.Mesh(g, stoff); k.receiveShadow = true; T.leitungNetz.add(k); T.leitungMast = k; }
    const q = [], faden = l => { for (const v of l || []) for (let i = 3; i < v.length; i += 3) q.push(x_(v[i - 3]), v[i - 1] / 10, z_(v[i - 2]), x_(v[i]), v[i + 2] / 10, z_(v[i + 1])); }; faden(o.d); faden(o.t);
    if (q.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); linie ||= draht(); T.leitungDraht = new THREE.LineSegments(g, linie); T.leitungNetz.add(T.leitungDraht); }
    gr.add(T.leitungNetz); T.leitung = null;
  }
  /** Stillgelegtes Gleis: rostige Schienen, morsche Schwellen mit Lücken, dazwischen wächst Gras */
  function altgleis(v, p, n, c, ix) {
    const eck = (A, f, ny = 1) => { const k = p.length / 3; for (const q of A) { p.push(...q); n.push(0, ny, 0); c.push(...f); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }; let rest = 0;
    for (let i = 2; i < v.length; i += 2) { const [ax, az, bx, bz] = [v[i - 2], v[i - 1], v[i], v[i + 1]], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, O = (s, q, h) => { const x = ax + ux * s - uz * q, z = az + uz * s + ux * q; return [x, H(x, z) + h, z]; };
      for (const o of [-.72, .72]) { const r = [.095 + .025 * Math.sin(ax), .042, .022]; eck([O(0, o + .035, .13), O(l, o + .035, .13), O(l, o - .035, .13), O(0, o - .035, .13)], r); for (const w of [-1, 1]) { const a = [O(0, o + w * .035, .13), O(l, o + w * .035, .13), O(l, o + w * .05, .0), O(0, o + w * .05, .0)]; eck(w < 0 ? a : a.reverse(), [.06, .028, .017]); } }
      for (; rest < l; rest += FERN ? 1.3 : .68) { const b = Math.sin((ax + ux * rest) * 7.7 + (az + uz * rest) * 3.1); if (b > .72) continue; const g = .055 + .02 * b, e = 1.22 + .06 * b; eck([O(rest - .13, e, .05), O(rest + .13, e, .05), O(rest + .13, -e, .05), O(rest - .13, -e, .05)], [g * 1.25, g, g * .72]); } rest -= l; }
  }
  // ---------- Signale: 0 Ks, 1 Lichthauptsignal, 2 Vorsignal, 3 Fahrsignal der Straßenbahn, 4 Hauptsignal der Stadtbahn. Schirm zeigt dem Zug entgegen
  const SCHWARZ = [.02, .02, .022], WEISS = [.8, .8, .78], ROT_ = [.62, .03, .03], GRAU = [.45, .47, .46];
  function signal(art, x, z, y0, y, kurs, S, T) {
    const fx = Math.sin(kurs), fz = -Math.cos(kurs), tram = art > 2, h = tram ? 2.9 : art === 2 ? 4.3 : 5, P = (vor, seite, hoch) => [x + fx * vor - fz * seite, y + hoch, z + fz * vor + fx * seite], b = tram ? .3 : art === 1 ? .62 : .5, hs = art === 3 ? .62 : art === 4 ? .7 : art === 1 ? 1.3 : art === 2 ? .8 : 1.1;
    S([x, y0, z], P(0, 0, h - .1), tram ? .09 : .15, tram ? .08 : .13, GRAU); if (!tram) S([x, y0, z], [x, y0 + .3, z], .5, .48, [.55, .54, .5]);
    for (const [v, m, f] of [[-.13, 1, SCHWARZ], [-.03, 1.16, tram || art === 2 ? SCHWARZ : WEISS]]) for (const u of [-.25, .25]) S(P(v, u * b * m, h - hs * (m - 1) / 2), P(v, u * b * m, h + hs + hs * (m - 1) / 2), .1, .1, f); // Schirm aus zwei Leisten, dahinter der helle Rand
    S(P(-.13, 0, h), P(-.13, 0, h + hs), b * .62, b * .62, SCHWARZ);
    if (art < 2) { S(P(-.09, 0, 2.1), P(-.09, 0, 2.9), .17, .17, WEISS); S(P(-.1, 0, 2.38), P(-.1, 0, 2.62), .172, .172, ROT_); } // Mastschild weiß-rot-weiß
    if (art === 2) { S(P(-.09, 0, 2), P(-.09, 0, 2.9), .3, .3, WEISS); for (const o of [-1, 1]) S(P(-.24, o * .13, 2.06), P(-.24, -o * .13, 2.84), .05, .05, SCHWARZ); } // Vorsignaltafel
    const L = (seite, hoch) => P(-.13 - b * .33, seite, h + hoch), R = [2.6, .10, .06], G = [.10, 2.4, .8], O = [2.6, 1.5, .15], W = [2, 1.92, 1.7], reihe = (dx, dy) => [-1, 0, 1].map(i => [L(i * dx, hs / 2 + i * dy), W]);
    T.signale.push({ art, x, z, y, fx, fz, frei: false, rot: art === 3 ? reihe(.085, 0) : art === 2 ? [[L(-.12, .26), O], [L(.12, .54), O]] : art === 1 ? [[L(0, .92), R]] : [[L(0, hs * .72), R]], gruen: art === 3 ? reihe(0, .13) : art === 2 ? [[L(-.12, .26), G], [L(.12, .54), G]] : art === 1 ? [[L(-.13, .62), G]] : [[L(-.0, hs * .3), G]] });
  }
  let lichter = null; const LMAX = 240;
  function lichtNetz() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.3, '#ffffffee'); v.addColorStop(.42, '#ffffff55'); v.addColorStop(1, '#fff0'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    const G = new THREE.BufferGeometry(); for (const k of ['position', 'color']) G.setAttribute(k, new THREE.BufferAttribute(new Float32Array(LMAX * 3), 3)); lichter = new THREE.Points(G, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, size: .5, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    lichter.material.onBeforeCompile = m => { m.vertexShader = m.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize=max(gl_PointSize,3.2);\n#include <logdepthbuf_vertex>'); }; lichter.frustumCulled = false; szene.add(lichter);
  }
  /** Steht oder fährt auf dem Gleis zwischen a und b schon ein anderer Zug in dieselbe Richtung? */
  function besetzt(Z, a, b) {
    const w = Z.linie.weg; for (const Y of Verkehr.zuege) { if (Y === Z || Y.k !== Z.k || Y.tram !== Z.tram || Y.tief > 1 || Math.hypot(Y.x - Z.x, Y.z - Z.z) > b - Z.s + Y.lang) continue; const P = Y.punkte; for (let s = a + 6; s < Math.min(b, Z.linie.M.lang); s += 18) { const o = w.ort(s); for (let i = 0; i < P.length; i += 2) { const p = P[i], dx = p.x - o.x, dz = p.z - o.z; if (Math.abs(dx * o.uz - dz * o.ux) < 1.5 && Math.abs(dx * o.ux + dz * o.uz) < 10 && Math.abs(p.y - o.y) < 2.5 && Math.sin(p.kurs) * o.ux - Math.cos(p.kurs) * o.uz > .3) return true; } } } return false;
  }
  /** Grün, wenn ein Zug in dieser Richtung auf das Signal zufährt, nicht gerade am Bahnsteig wartet und der Abschnitt bis zum nächsten Signal frei ist; sonst Rot. Z.signal: dort hält der Zug */
  function schalten(R) {
    const da = []; for (const T of kacheln.values()) if (T.signale && T.signale.length && abstand(T, R.x, R.z) < 350) for (const s of T.signale) if (Math.hypot(s.x - R.x, s.z - R.z) < (s.art > 2 ? 160 : 420)) { s.frei = false; da.push(s); }
    const bue = []; for (const T of kacheln.values()) if (T.lichtzeichen && abstand(T, R.x, R.z) < 220) for (const s of T.lichtzeichen) { const l = Bahnschutz.licht(s, .4); if (l) bue.push([s, l]); }
    if (!da.length && !bue.length) { if (lichter) lichter.visible = false; return; }
    for (const Z of Verkehr.zuege || []) {
      Z.signal = null; if (Z.tief > 1) continue; const w = Z.linie.weg, weit = Z.tram ? 60 : 900, vorn = []; for (let v = 0; v < weit; v += 12) { const s0 = Z.s + v; if (s0 > Z.linie.M.lang) break; const a = w.ort(s0); for (const s of da) { if (s.art > 2 !== Z.tram || vorn.some(e => e[0] === s)) continue; const dx = s.x - a.x, dz = s.z - a.z; if (dx * dx + dz * dz > 190) continue; const vor = dx * a.ux + dz * a.uz; if (vor < -1 && v < 12 || Math.abs(vor) > 7 || Math.abs(dx * a.uz - dz * a.ux) > (Z.tram ? 8.5 : 3.6) || s.fx * a.ux + s.fz * a.uz < .7 || Math.abs(s.y - a.y) > 3) continue; vorn.push([s, s0 + vor]); } }
      const halten = vorn.filter(e => e[0].art !== 2 && e[0].art !== 3); vorn.sort((a, b) => a[1] - b[1]); let zu = false; // Vorsignal und Fahrsignal gelten für sich
      for (const [s, s0] of vorn) { if (s.art === 2 || s.art === 3) { if (!Z.halt && !zu) s.frei = true; continue; } const n = halten.find(e => e[1] > s0 + 30), bis = Math.min(n ? n[1] : s0 + 700, s0 + 1200); if (!zu && besetzt(Z, s0, bis)) { zu = true; Z.signal = s0; } if (!Z.halt && !zu) s.frei = true; }
      if (zu) for (const [s, s0] of vorn) if (s.art === 2 && s0 < Z.signal && !halten.some(e => e[1] > s0 && e[1] < Z.signal - 1)) s.frei = false; // kündigt Halt an
    }
    if (!lichter) lichtNetz(); const P = lichter.geometry.attributes.position, C = lichter.geometry.attributes.color; let n = 0; for (const s of da) { if ((kam.position.x - s.x) * s.fx + (kam.position.z - s.z) * s.fz > .1) continue; for (const [o, f] of s.frei ? s.gruen : s.rot) if (n < LMAX) { P.setXYZ(n, ...o); C.setXYZ(n++, ...f); } }
    for (const [s, [o, f]] of bue) if ((kam.position.x - s.x) * s.fx + (kam.position.z - s.z) * s.fz < 0 && n < LMAX) { P.setXYZ(n, ...o); C.setXYZ(n++, ...f); }
    lichter.visible = n > 0; lichter.geometry.setDrawRange(0, n); P.needsUpdate = C.needsUpdate = true;
  }
  /** Dünne dunkle Linie, die mit der Entfernung verblasst; sonst wirkte sie weit weg viel zu dick */
  function draht(W = DRAHTWEIT, nah = 16, farbe = '#15171a') {
    const m = new THREE.LineBasicMaterial({ color: farbe, transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vD;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvD=-mvPosition.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;').replace('#include <opaque_fragment>', `diffuseColor.a*=min(1.,${nah.toFixed(1)}/max(vD,1.)+.10)*(1.-smoothstep(${(W * .7).toFixed(1)},${W.toFixed(1)},vD));\n#include <opaque_fragment>`); }; return m;
  }
  let uhr = 0;
  function bild(dt, R) { uhr -= dt; if (uhr > 0) return; uhr = .4; schalten(R); for (const T of kacheln.values()) if (T.leitungNetz) { const d = abstand(T, R.x, R.z); T.leitungNetz.visible = d < WEIT; if (T.leitungDraht) T.leitungDraht.visible = d < DRAHTWEIT; } }
  return { lesen, bauen, bild, stab, draht };
})();
