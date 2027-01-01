'use strict';
// Hochspannung: Gittermasten, Portale und Leiterseile (werkzeuge/2z_strom.py). Lage und Bauart aus OpenStreetMap, Höhen sind übliche Werte. Nah mit allen Streben, weiter weg nur das Gerüst.
const Strom = (() => {
  const WEIT = FERN ? 620 : 1150, NAH = FERN ? 130 : 260, SEILWEIT = FERN ? 420 : 900, ISOWEIT = FERN ? 160 : 320, FARBE = [.30, .35, .31], HELL = [.43, .46, .44], BETON = [.52, .51, .48];
  let D = null, laedt = false, masten = [], netze = [], iso = null, isoOrte = [], seile = null, uhr = 0, stoff = null; const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), HOCH = new THREE.Vector3(0, 1, 0);
  function netz() { const p = [], n = [], c = [], ix = []; return { stab: (a, e, b, b2 = b, f = FARBE) => Oberleitung.stab(p, n, c, ix, a, e, b, b2, f), fertig() { const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); g.setIndex(ix); return g; } }; }
  /** Gittermast: vier Eckstiele bis zur Taille, darüber schlanker, Ausleger als flache Dreiecke. x quer zur Leitung */
  function mast([hoch, fuss, arme, il], fein, haengt) {
    const G = netz(), h = hoch / 10, f = fuss / 20, taille = (arme.at(-1)[0] / 10) * .82, oben = Math.max(.32, f * .16), mitte = Math.max(.55, f * .3), br = y => y < taille ? f + (mitte - f) * y / taille : mitte + (oben - mitte) * (y - taille) / (h - taille), dick = .09 + f * .028, E4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (const [a, b] of E4) { G.stab([a * f, -.4, b * f], [a * mitte, taille, b * mitte], dick * 1.5, dick * 1.1); G.stab([a * mitte, taille, b * mitte], [a * oben, h - 1.2, b * oben], dick * 1.1, dick * .8); G.stab([a * oben, h - 1.2, b * oben], [0, h, 0], dick * .8, dick * .6); G.stab([a * f * 1.01, -.6, b * f * 1.01], [a * f * 1.01, .35, b * f * 1.01], .75, .65, BETON); }
    const s = dick * (fein ? .62 : .8); let y = 0, seite = 1; while (y < h - 2) { const w = br(y), hoeher = Math.min(h - 1.3, y + Math.max(1.5, w * (fein ? 1.75 : 3.6))), v = br(hoeher); E4.forEach(([a, b], i) => { const [c, d] = E4[(i + 1) % 4]; G.stab([a * w, y, b * w], [c * v, hoeher, d * v], s); if (fein) { G.stab([c * w, y, d * w], [a * v, hoeher, b * v], s); if (w > 1.2) G.stab([a * v, hoeher, b * v], [c * v, hoeher, d * v], s); } else if (i % 2 === (seite > 0 ? 0 : 1)) G.stab([a * v, hoeher, b * v], [c * v, hoeher, d * v], s); }); seite = -seite; y = hoeher; }
    for (const [ay, l] of arme) for (const q of [-1, 1]) {
      const a = ay / 10, L = l.at(-1) / 10 * q, w = br(a), auf = Math.min(2.6, Math.abs(L) * .24 + .5), o = br(a + auf); for (const z of [-1, 1]) { G.stab([q * w, a, z * w], [L, a, 0], dick * .9, dick * .6); G.stab([q * o, a + auf, z * o], [L, a, 0], dick * .7, dick * .5); }
      const n = fein ? Math.max(2, Math.round(Math.abs(L) / 1.7)) : 0; for (let i = 1; i < n; i++) { const t = i / n, x = q * w + (L - q * w) * t, z = w * (1 - t), x2 = q * o + (L - q * o) * t, y2 = a + auf * (1 - t); G.stab([x, a, z], [x, a, -z], s * .8); for (const e of [-1, 1]) G.stab([x, a, e * z], [x2, y2, e * o * (1 - t)], s * .8); }
      if (haengt) for (const v of l) for (const d of il > 25 ? [-.2, .2] : [0]) G.stab([v / 10 * q, a, d], [v / 10 * q, a - il / 10, d * .3], .14, .14, [.16, .10, .08]);
    }
    return G.fertig();
  }
  /** Portal im Umspannwerk: zwei Stiele, Querriegel */
  function portal([hoch]) { const G = netz(), h = hoch / 10; for (const x of [-7.5, 7.5]) for (const z of [-.7, .7]) G.stab([x, -.3, z], [x, h - 1.4, 0], .22, .18, HELL); for (const y of [h - 1.6, h - .9]) G.stab([-7.6, y, 0], [7.6, y, 0], .2, .2, HELL); for (let x = -7.5; x < 7.4; x += 1.25) G.stab([x, h - 1.6, 0], [x + 1.25, h - .9, 0], .09, .09, HELL); for (const x of [-7.5, 7.5]) G.stab([x, h - 1.4, 0], [x, h + 1.8, 0], .16, .05, HELL); return G.fertig(); }

  const punkt = (m, i, j, s) => { const A = D.art[m.a], q = i < 0 ? 0 : A[2][i][1][j] * s / 10, y = i < 0 ? A[0] : A[2][i][0] - (m.ab ? 3 : A[3]); return [m.x + Math.cos(m.k) * q, m.y + y * m.e / 10, m.z + Math.sin(m.k) * q]; };
  function einrichten() {
    const m = D.m; for (let i = 0; i < m.length; i += 7) masten.push({ a: m[i], x: m[i + 1] / 10, z: m[i + 2] / 10, y: m[i + 3] / 10, k: m[i + 4] / 1000, e: m[i + 5] / 100, ab: m[i + 6] });
    stoff = pbr({ vertexColors: true, roughness: .62, metalness: .35 });
    D.art.forEach((A, a) => { for (const ab of [0, 1]) { const l = masten.filter(q => q.a === a && q.ab === ab); if (!l.length) continue; const P = !A[1]; netze.push({ l, stufen: (P ? [0] : [1, 0]).map(fein => { const I = new THREE.InstancedMesh(P ? portal(A) : mast(A, fein, !ab), stoff, Math.min(l.length, fein ? 8 : 48)); I.frustumCulled = false; I.count = 0; I.castShadow = !!fein; I.receiveShadow = true; szene.add(I); return I; }) }); } });
    const p = [], N = FERN ? 8 : 12, eins = (a, b) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; };
    for (const [i, j, f, ...s] of D.s) for (const [a1, p1, s1, a2, p2, s2] of s) {
      let a = punkt(masten[i], a1, p1, s1), b = punkt(masten[j], a2, p2, s2); const [u, v] = eins(a, b), d = f / 10; // an Abspannmasten liegt die Isolatorkette im Zug des Seils
      if (a1 >= 0) for (const [m, w] of [[masten[i], 1], [masten[j], -1]]) if (m.ab) { const L = D.art[m.a][3] / 10, q = w > 0 ? a : b, r = [q[0] + u * L * w, q[1] - L * .12, q[2] + v * L * w]; isoOrte.push([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, (q[2] + r[2]) / 2, u, v, L, w]); if (w > 0) a = r; else b = r; }
      const kabel = D.art[masten[i].a][3] > 25 && a1 >= 0 && D.art[masten[j].a][3] > 25 && a1 < 2 ? [-.2, .2] : [0]; for (const o of kabel) for (let k = 0; k < N; k++) for (const t of [k / N, (k + 1) / N]) p.push(a[0] + (b[0] - a[0]) * t - v * o, a[1] + (b[1] - a[1]) * t - 4 * d * t * (1 - t), a[2] + (b[2] - a[2]) * t + u * o);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); seile = new THREE.LineSegments(g, Oberleitung.draht(SEILWEIT, 34, '#23272a')); seile.frustumCulled = false; szene.add(seile);
    iso = new THREE.InstancedMesh(new THREE.BoxGeometry(.15, .15, 1), pbr({ color: '#2b1c17', roughness: .35 }), 160); iso.frustumCulled = false; iso.count = 0; szene.add(iso);
  }
  function ordnen(R) {
    for (const { l, stufen } of netze) { const z = stufen.map(() => 0); for (const m of l) { const d = Math.hypot(m.x - R.x, m.z - R.z); if (d > WEIT) continue; let s = stufen.length > 1 && d < NAH && z[0] < stufen[0].instanceMatrix.count ? 0 : stufen.length - 1; if (z[s] >= stufen[s].instanceMatrix.count) continue; stufen[s].setMatrixAt(z[s]++, M4.compose(new THREE.Vector3(m.x, m.y, m.z), Q4.setFromAxisAngle(HOCH, -m.k), new THREE.Vector3(1, m.e, 1))); } stufen.forEach((I, i) => { I.count = z[i]; I.visible = z[i] > 0; I.instanceMatrix.needsUpdate = true; }); }
    let n = 0; for (const [x, y, z, u, v, L, w] of isoOrte) if (n < 160 && Math.hypot(x - R.x, z - R.z) < ISOWEIT) iso.setMatrixAt(n++, M4.compose(new THREE.Vector3(x, y, z), Q4.setFromEuler(new THREE.Euler(.12 * w, Math.atan2(u, v), 0, 'YXZ')), new THREE.Vector3(1, 1, L))); iso.count = n; iso.visible = n > 0; iso.instanceMatrix.needsUpdate = true;
  }
  function bild(dt, R) { if (!D) { if (!laedt) { laedt = true; holen('strom.json').then(d => { D = d; einrichten(); }).catch(() => { setTimeout(() => laedt = false, 20000); }); } return; } uhr -= dt; if (uhr > 0) return; uhr = .7; ordnen(R); }
  /** Die vier Füße sind fest, dazwischen kommt man durch */
  const blockt = (x, z, y) => { for (const m of masten) { const dx = x - m.x, dz = z - m.z; if (dx * dx + dz * dz > 90 || Math.abs(m.y - y) > 3) continue; const c = Math.cos(m.k), s = Math.sin(m.k), u = Math.abs(dx * c + dz * s), v = Math.abs(dz * c - dx * s), f = D.art[m.a][1] / 20; if (f ? Math.abs(u - f) < .6 && Math.abs(v - f) < .6 : Math.abs(u - 7.5) < .4 && v < .9) return true; } return false; };
  /** Oberkante der Masten und Seile im Umkreis r, sonst -1e9 */
  function hoch(x, z, r) { let h = -1e9; if (!D || !masten.length) return h; const o = m => m.y + D.art[m.a][0] * m.e / 10; for (const [i, j] of D.s) { const a = masten[i], b = masten[j], u = b.x - a.x, v = b.z - a.z, f = Math.min(1, Math.max(0, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v || 1))); if (Math.hypot(a.x + u * f - x, a.z + v * f - z) < r) h = Math.max(h, o(a) + (o(b) - o(a)) * f); } return h; }
  return { bild, blockt, hoch, get masten() { return masten; } };
})();
