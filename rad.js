'use strict';
// Fahrrad mit Fahrerfigur. Vorne ist -z, Nullpunkt mittig zwischen den Rädern am Boden.
let rad = null;
const JACKEN = ['#f2b705', '#d3302a', '#2f7de0', '#35a04c', '#f07a22', '#8a4fd0', '#e55a9c', '#1fa9a4']; // je Mitfahrendem eine
const radTeile = { matten: new Map(), leuchten: [], figur: null, zyl: new THREE.CylinderGeometry(1, 1, 1, 16) }; // teilen sich alle Räder
/** Feste Teile einer Gruppe je Material zu einem Netz zusammenfassen: ein Rad braucht so Dutzende statt Hunderte Zeichenaufrufe */
function buendeln(g) {
  const nach = new Map(), v = new THREE.Vector3(), N = new THREE.Matrix3(); for (const k of [...g.children]) if (k.isMesh) { k.updateMatrix(); (nach.get(k.material) || nach.set(k.material, []).get(k.material)).push(k); g.remove(k); }
  for (const [m, l] of nach) {
    const p = [], n = [], ix = []; for (const k of l) { const e = k.geometry, P = e.attributes.position, Q = e.attributes.normal, ab = p.length / 3; N.getNormalMatrix(k.matrix); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(k.matrix); p.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); n.push(v.x, v.y, v.z); } for (const i of e.index.array) ix.push(ab + i); if (e !== radTeile.zyl) e.dispose(); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setIndex(ix); const k = new THREE.Mesh(e, m); k.castShadow = true; g.add(k);
  }
}
function radBauen(nr = 0) {
  const F = radTeile.figur ||= Object.fromEntries(Object.entries(MOD.figur).map(([k, v]) => [k, netzAus(v)]));
  const g = new THREE.Group(), merke = (k, f) => radTeile.matten.get(k) || radTeile.matten.set(k, f()).get(k), mat = (c, r = .55, m = 0, doppelt = false) => merke([c, r, m, doppelt].join(), () => pbr({ color: c, roughness: r, metalness: m, side: doppelt ? THREE.DoubleSide : THREE.FrontSide }));
  const lack = mat('#0a3f94', .22, .35), schwarz = mat('#131416', .75), chrom = mat('#b9bec3', .22, .95), haut = mat('#c98f6b', .5), hose = mat('#1d2836', .8), helm = mat('#e9e9e6', .25), schuh = mat('#8a2d22', .6), sohle = mat('#e6e4de', .7), haare = mat('#2a1c14', .7), ruck = mat('#22303f', .7);
  const leuchte = (c, k) => merke('leuchte' + c, () => { const m = pbr({ color: c, roughness: .3, emissive: c, emissiveIntensity: k }); radTeile.leuchten.push([m, k]); return m; });
  const zyl = radTeile.zyl, hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  const legen = (m, a, b, r) => { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(hoch, v.divideScalar(l)); m.scale.set(r, l, r); return m; };
  const stab = (a, b, r, m, ziel = g) => { const s = legen(new THREE.Mesh(zyl, m), a, b, r); s.castShadow = true; ziel.add(s); return s; };
  const ball = (p, r, m, ziel = g, s = [1, 1, 1]) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); k.position.set(...p); k.scale.set(...s); k.castShadow = true; ziel.add(k); return k; };
  const reifen = ziel => {
    const w = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(.325, .0205, 14, 64), schwarz); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
    const f = new THREE.Mesh(new THREE.TorusGeometry(.302, .0095, 8, 64), chrom); f.rotation.y = Math.PI / 2; w.add(f);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b2 = a + (i & 1 ? .35 : -.35), x = i & 2 ? .028 : -.028; stab([x, Math.cos(b2) * .025, Math.sin(b2) * .025], [0, Math.cos(a) * .3, Math.sin(a) * .3], .0011, chrom, w); }
    stab([-.05, 0, 0], [.05, 0, 0], .022, chrom, w); buendeln(w); ziel.add(w); return w;
  };
  const R = .345, hinten = reifen(g); hinten.position.set(0, R, .53);
  const lenker = new THREE.Group(); lenker.position.set(0, 0, -.4); g.add(lenker); g.lenker = lenker;
  const vorn = reifen(lenker); vorn.position.set(0, R, -.15);
  const tret = [0, .3, .06], sattel = [0, .84, .24], kopf = [0, .82, -.36], achse = [0, R, .53];
  stab(tret, sattel, .017, lack); stab(tret, [0, .7, -.39], .02, lack); stab([0, .78, .22], kopf, .017, lack); stab([0, .69, -.39], kopf, .023, lack);
  for (const s of [-.055, .055]) { stab(tret, [s, R, .53], .01, lack); stab([0, .76, .21], [s, R, .53], .009, lack); stab([s, R, -.15], [s * .8, .68, 0], .012, lack, lenker); }
  stab([0, .84, .24], [0, .95, .27], .013, chrom); ball([0, .965, .28], .1, schwarz, g, [.75, .32, 1.35]);
  stab([0, .68, 0], [0, 1.02, .05], .014, chrom, lenker); stab([-.28, 1.04, .08], [.28, 1.04, .08], .012, chrom, lenker);
  for (const s of [-1, 1]) stab([s * .28, 1.04, .08], [s * .3, 1.03, .2], .017, schwarz, lenker);
  ball([.12, 1.075, .08], .03, chrom, lenker, [1, .7, 1]);
  ball([0, .9, -.03], .04, leuchte('#fff1cf', 1.2), lenker); ball([0, .72, .66], .025, leuchte('#ff1808', .9));
  stab([0, .75, .3], [0, .75, .72], .035, schwarz).scale.z *= .25; stab([-.05, R, .53], [-.05, .74, .55], .006, schwarz); stab([.05, R, .53], [.05, .74, .55], .006, schwarz);
  for (const [z, von, bis] of [[-.55, -.5, 1.75], [.53, -.9, 1.3]]) { // Schutzbleche
    const p = [], n = [], ix = [], ri = .353, zi = z < 0 ? lenker : g, z0 = z < 0 ? -.15 : .53; for (let i = 0; i <= 24; i++) { const a = von + (bis - von) * i / 24, s = Math.sin(a), c = Math.cos(a); for (let k = 0; k <= 4; k++) { const q = (k / 2 - 1), rr = ri + .012 * (1 - q * q); p.push(q * .029, R + c * rr, z0 + s * rr); n.push(q * .6, c, s); if (i && k) { const D = p.length / 3 - 1; ix.push(D - 6, D - 5, D - 1, D - 5, D, D - 1); } } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setIndex(ix); const m = new THREE.Mesh(e, mat('#15171a', .3, .2, true)); m.castShadow = true; zi.add(m);
  }
  for (const s of [-.028, .028]) stab([s, R + .1, .7], [s * 1.2, .745, .62], .005, schwarz);
  buendeln(lenker); buendeln(g);
  const blatt = new THREE.Mesh(new THREE.TorusGeometry(.085, .008, 6, 24), chrom); blatt.rotation.y = Math.PI / 2; blatt.position.set(.05, tret[1], tret[2]); g.add(blatt);
  stab([.05, tret[1] + .085, tret[2]], [.05, R + .035, .53], .004, schwarz); stab([.05, tret[1] - .085, tret[2]], [.05, R - .035, .53], .004, schwarz);
  const koerper = new THREE.Group(); g.add(koerper); const teil = (geo, m, ziel) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; ziel.add(k); return k; };
  const jacke = teil(F.jacke, null, koerper); g.faerben = n => { jacke.material = mat(JACKEN[n % JACKEN.length], .62); }; g.faerben(nr);
  teil(F.hose, hose, koerper); teil(F.handschuh, schwarz, koerper); teil(F.rucksack, ruck, koerper);
  const kopfG = new THREE.Group(); kopfG.position.set(0, 1.5, -.05); koerper.add(kopfG); for (const [n, m] of [['haut', haut], ['helm', helm], ['haare', haare]]) teil(F[n], m, kopfG).position.set(0, -1.5, .05);
  const beine = [-1, 1].map(s => ({ s, ober: teil(F.schenkel, hose, g), unter: teil(F.wade, hose, g), fuss: new THREE.Group(), kurbel: stab([0, 0, 0], [0, 1, 0], .01, chrom), pedal: teil(new THREE.BoxGeometry(.09, .022, .085), schwarz, g) })); for (const b of beine) { teil(F.schuh, schuh, b.fuss); teil(F.sohle, sohle, b.fuss); g.add(b.fuss); }
  let winkel = 0;
  g.treten = (dreh, roll, lenk) => {
    winkel += dreh; blatt.rotation.x = -winkel; hinten.rotation.x -= roll; vorn.rotation.x -= roll; lenker.rotation.y = lenk;
    for (const b of beine) {
      const a = winkel + (b.s > 0 ? 0 : Math.PI), py = tret[1] + Math.cos(a) * .165, pz = tret[2] - Math.sin(a) * .165, x = b.s * .118;
      legen(b.kurbel, [b.s * .07, tret[1], tret[2]], [b.s * .078, py, pz], .011); b.pedal.position.set(x, py, pz);
      const neig = -.12 - .16 * Math.sin(a), fy0 = py + .035, fz0 = pz + .06, cn = Math.cos(neig), sn = Math.sin(neig); b.fuss.position.set(x, fy0, fz0); b.fuss.rotation.x = neig; b.pedal.rotation.x = neig;
      const fy = fy0 + .095 * cn - .05 * sn, fz = fz0 + .095 * sn + .05 * cn, hy = .975, hz = .2, o = .43, u = .40, dy = fy - hy, dz = fz - hz, L = Math.min(Math.hypot(dy, dz), o + u - .004), c = Math.acos(Math.max(-1, Math.min(1, (o * o + L * L - u * u) / (2 * o * L)))), w0 = Math.atan2(dz, dy);
      const kn = [w0 + c, w0 - c].map(q => [hy + Math.cos(q) * o, hz + Math.sin(q) * o]).sort((p, q) => p[1] - q[1])[0], hx = b.s * .092;
      b.ober.position.set(hx, hy, hz); b.ober.rotation.set(Math.atan2(-(kn[1] - hz), -(kn[0] - hy)), 0, (x - hx) / .43); b.unter.position.set(x, kn[0], kn[1]); b.unter.rotation.x = Math.atan2(-(fz - kn[1]), -(fy - kn[0]));
    }
  };
  g.licht = n => { for (const [m, k] of radTeile.leuchten) m.emissiveIntensity = k * (.15 + n * 5); };
  g.abbauen = () => { szene.remove(g); const teilt = new Set([zyl, ...Object.values(F)]); g.traverse(o => o.isMesh && !teilt.has(o.geometry) && o.geometry.dispose()); };
  g.koerper = koerper; g.kopf = kopfG; g.treten(0, 0, 0); szene.add(g); return g;
}
