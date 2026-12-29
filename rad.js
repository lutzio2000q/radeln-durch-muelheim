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
/** o: { art: stadt, ebike, lasten oder renn; lack, jacke, helm: Farben }; ohne Jacke zählt die Nummer */
function radBauen(nr = 0, o = {}) {
  const art = o.art || 'stadt', renn = art === 'renn', last = art === 'lasten', motor = art === 'ebike', LZ = renn ? -.31 : -.4, VZ = last ? -1.76 : LZ - .15; // Drehpunkt des Lenkers und Vorderachse
  const F = radTeile.figur ||= Object.fromEntries(Object.entries(MOD.figur).map(([k, v]) => [k, netzAus(v)]));
  const g = new THREE.Group(), merke = (k, f) => radTeile.matten.get(k) || radTeile.matten.set(k, f()).get(k), mat = (c, r = .55, m = 0, doppelt = false) => merke([c, r, m, doppelt].join(), () => pbr({ color: c, roughness: r, metalness: m, side: doppelt ? THREE.DoubleSide : THREE.FrontSide }));
  const lack = mat(o.lack || '#0a3f94', .22, .35), schwarz = mat('#131416', .75), chrom = mat('#b9bec3', .22, .95), haut = mat('#c98f6b', .5), hose = mat('#1d2836', .8), helm = mat(o.helm || '#e9e9e6', .25), schuh = mat('#8a2d22', .6), sohle = mat('#e6e4de', .7), haare = mat('#2a1c14', .7), ruck = mat('#22303f', .7);
  const leuchte = (c, k) => merke('leuchte' + c, () => { const m = pbr({ color: c, roughness: .3, emissive: c, emissiveIntensity: k }); radTeile.leuchten.push([m, k]); return m; });
  const zyl = radTeile.zyl, hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  const legen = (m, a, b, r) => { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(hoch, v.divideScalar(l)); m.scale.set(r, l, r); return m; };
  const stab = (a, b, r, m, ziel = g) => { const s = legen(new THREE.Mesh(zyl, m), a, b, r); s.castShadow = true; ziel.add(s); return s; };
  const ball = (p, r, m, ziel = g, s = [1, 1, 1]) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); k.position.set(...p); k.scale.set(...s); k.castShadow = true; ziel.add(k); return k; };
  const kasten = (p, s, m, ziel = g, rx = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(...s), m); k.position.set(...p); k.rotation.x = rx; k.castShadow = true; ziel.add(k); return k; };
  const reifen = (ziel, r = .3455) => {
    const dick = renn ? .0135 : motor ? .025 : .0205, w = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(r - dick, dick, 14, 64), schwarz); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t);
    const f = new THREE.Mesh(new THREE.TorusGeometry(r - .0435, renn ? .014 : .0095, 8, 64), chrom); f.rotation.y = Math.PI / 2; w.add(f);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b2 = a + (i & 1 ? .35 : -.35), x = i & 2 ? .028 : -.028; stab([x, Math.cos(b2) * .025, Math.sin(b2) * .025], [0, Math.cos(a) * (r - .0455), Math.sin(a) * (r - .0455)], .0011, chrom, w); }
    stab([-.05, 0, 0], [.05, 0, 0], .022, chrom, w); buendeln(w); ziel.add(w); return w;
  };
  const R = .345, hinten = reifen(g); hinten.position.set(0, R, .53);
  const lenker = new THREE.Group(); lenker.position.set(0, 0, LZ); g.add(lenker); g.lenker = lenker; g.griff = new THREE.Vector3(0, renn ? -.15 : 0, renn ? -.13 : 0); // Lage der Griffe gegenüber dem Stadtrad
  const gabel = last ? new THREE.Group() : lenker; if (last) { gabel.position.set(0, 0, VZ); g.add(gabel); } const RV = last ? .255 : R, vorn = reifen(gabel, last ? .2555 : undefined); vorn.position.set(0, RV, last ? 0 : -.15);
  const tret = [0, .3, .06], sattel = [0, .84, .24], kopf = [0, .82, LZ + .04], hl = renn ? .8 : 1, U = [0, .7, LZ + .01];
  stab(tret, sattel, .017 * hl, lack); stab([0, .78, .22], kopf, .017 * hl, lack); stab([0, last ? .3 : .69, LZ + (last ? -.06 : .01)], kopf, .023 * hl, lack);
  if (!last) stab(tret, U, motor ? .034 : renn ? .021 : .02, lack);
  if (motor) { const t = f => [0, tret[1] + (U[1] - tret[1]) * f + .02, tret[2] + (U[2] - tret[2]) * f + .012]; stab(t(.16), t(.82), .031, schwarz); ball(tret, .088, schwarz, g, [.62, 1, 1]); kasten([.07, 1.075, .07], [.075, .014, .05], schwarz, lenker, .5); for (const [z, a] of [[.53, g], [-.15, lenker]]) stab([-.046, R, z], [-.041, R, z], .085, chrom, a); }
  if (last) { // Lastenrad: Rahmen läuft tief unter der Kiste zum kleinen Vorderrad
    const holz = mat('#9a6c3c', .62), innen = mat('#6e4a28', .8), kiste = mat('#2f7a4b', .7), pappe = mat('#b98d5a', .85), a = [0, .27, -.52], b = [0, .27, -1.36], c = [0, .6, VZ + .08];
    stab(tret, a, .026, lack); stab(a, b, .03, lack); stab(b, c, .026, lack); stab([0, .52, VZ + .06], c, .024, lack); stab([-.12, .25, LZ - .1], [-.12, .25, VZ], .007, chrom);
    kasten([0, .315, -.94], [.56, .02, .82], innen); for (const s of [-1, 1]) kasten([s * .29, .52, -.94], [.02, .43, .86], holz); kasten([0, .49, -.52], [.58, .37, .02], holz); kasten([0, .53, -1.36], [.58, .45, .02], holz); for (const s of [-1, 1]) for (const z of [-.53, -1.35]) stab([s * .29, .3, z], [s * .29, .75, z], .014, chrom);
    kasten([-.1, .48, -1.12], [.3, .3, .36], pappe); kasten([.12, .43, -.74], [.28, .2, .3], kiste); for (const [x, z, f] of [[.05, -.78, '#c93a2a'], [.14, -.7, '#d9a11d'], [.2, -.8, '#5a9b35'], [.08, -.67, '#5a9b35'], [.17, -.66, '#c93a2a']]) ball([x, .55, z], .045, mat(f, .5));
  }
  for (const s of [-.055, .055]) { stab(tret, [s, R, .53], .01 * hl, lack); stab([0, .76, .21], [s, R, .53], .009, lack); if (last) stab([s, RV, 0], [s * .8, .56, .07], .012, lack, gabel); else stab([s, R, -.15], [s * .8, .68, 0], .012, renn ? schwarz : lack, lenker); }
  stab([0, .84, .24], [0, .95, .27], .013, chrom); ball([0, .965, .28], .1, schwarz, g, renn ? [.62, .24, 1.4] : [.75, .32, 1.35]);
  if (renn) { // Rennlenker: Vorbau, gerader Oberlenker, Bremsgriffe und Bogen nach unten
    stab([0, .68, 0], [0, .87, .035], .014, schwarz, lenker); stab([0, .865, .035], [0, .875, .0], .016, schwarz, lenker); stab([-.27, .872, .02], [.27, .872, .02], .014, schwarz, lenker);
    for (const s of [-1, 1]) { const b = [[.27, .872, .02], [.285, .862, -.03], [.29, .82, -.065], [.29, .765, -.05], [.29, .74, .0], [.29, .738, .07]]; for (let i = 1; i < b.length; i++) stab([s * b[i - 1][0], b[i - 1][1], b[i - 1][2]], [s * b[i][0], b[i][1], b[i][2]], .0145, schwarz, lenker); stab([s * .285, .862, -.02], [s * .285, .905, -.075], .017, schwarz, lenker); stab([s * .285, .9, -.075], [s * .292, .8, -.085], .006, chrom, lenker); }
  } else {
    stab([0, .68, 0], [0, 1.02, .05], .014, chrom, lenker); stab([-.28, 1.04, .08], [.28, 1.04, .08], .012, chrom, lenker);
    for (const s of [-1, 1]) stab([s * .28, 1.04, .08], [s * .3, 1.03, .2], .017, schwarz, lenker);
    ball([.12, 1.075, .08], .03, chrom, lenker, [1, .7, 1]);
  }
  const weiss = leuchte('#fff1cf', 1.2); if (last) ball([0, .62, -1.385], .04, weiss); else ball(renn ? [0, .82, -.0] : [0, .9, -.03], renn ? .022 : .04, weiss, lenker); ball(renn ? [0, .8, .275] : [0, .72, .66], renn ? .018 : .025, leuchte('#ff1808', .9));
  if (!renn) { stab([0, .75, .3], [0, .75, .72], .035, schwarz).scale.z *= .25; stab([-.05, R, .53], [-.05, .74, .55], .006, schwarz); stab([.05, R, .53], [.05, .74, .55], .006, schwarz); }
  for (const [z, von, bis] of renn ? [] : [[-.55, -.5, 1.75], [.53, -.9, 1.3]]) { // Schutzbleche
    const p = [], n = [], ix = [], vr = z < 0, ri = (vr ? RV : R) + .008, ym = vr ? RV : R, zi = vr ? gabel : g, z0 = vr ? last ? 0 : -.15 : .53; for (let i = 0; i <= 24; i++) { const a = von + (bis - von) * i / 24, s = Math.sin(a), c = Math.cos(a); for (let k = 0; k <= 4; k++) { const q = (k / 2 - 1), rr = ri + .012 * (1 - q * q); p.push(q * .029, ym + c * rr, z0 + s * rr); n.push(q * .6, c, s); if (i && k) { const D = p.length / 3 - 1; ix.push(D - 6, D - 5, D - 1, D - 5, D, D - 1); } } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setIndex(ix); const m = new THREE.Mesh(e, mat('#15171a', .3, .2, true)); m.castShadow = true; zi.add(m);
  }
  if (!renn) for (const s of [-.028, .028]) stab([s, R + .1, .7], [s * 1.2, .745, .62], .005, schwarz);
  buendeln(lenker); if (last) buendeln(gabel); buendeln(g);
  const blatt = new THREE.Mesh(new THREE.TorusGeometry(.085, .008, 6, 24), chrom); blatt.rotation.y = Math.PI / 2; blatt.position.set(.05, tret[1], tret[2]); g.add(blatt);
  stab([.05, tret[1] + .085, tret[2]], [.05, R + .035, .53], .004, schwarz); stab([.05, tret[1] - .085, tret[2]], [.05, R - .035, .53], .004, schwarz);
  const koerper = new THREE.Group(), rumpf = new THREE.Group(), beuge = renn ? .4 : 0; g.add(koerper); koerper.add(rumpf); rumpf.rotation.x = -beuge; rumpf.position.set(0, .975, .2).sub(new THREE.Vector3(0, .975, .2).applyAxisAngle(new THREE.Vector3(1, 0, 0), -beuge)); // auf dem Rennrad um die Hüfte nach vorn gebeugt
  const teil = (geo, m, ziel) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; ziel.add(k); return k; };
  const jacke = teil(F.jacke, null, rumpf); g.faerben = n => { jacke.material = mat(o.jacke || JACKEN[n % JACKEN.length], .62); }; g.faerben(nr);
  teil(F.hose, hose, rumpf); teil(F.handschuh, schwarz, rumpf); teil(F.rucksack, ruck, rumpf);
  const kopfG = new THREE.Group(); kopfG.position.set(0, 1.5, -.05); kopfG.rotation.x = beuge * .8; rumpf.add(kopfG); for (const [n, m] of [['haut', haut], ['helm', helm], ['haare', haare]]) teil(F[n], m, kopfG).position.set(0, -1.5, .05);
  const beine = [-1, 1].map(s => ({ s, ober: teil(F.schenkel, hose, g), unter: teil(F.wade, hose, g), fuss: new THREE.Group(), kurbel: stab([0, 0, 0], [0, 1, 0], .01, chrom), pedal: teil(new THREE.BoxGeometry(.09, .022, .085), schwarz, g) })); for (const b of beine) { teil(F.schuh, schuh, b.fuss); teil(F.sohle, sohle, b.fuss); g.add(b.fuss); }
  let winkel = 0;
  g.treten = (dreh, roll, lenk) => {
    winkel += dreh; blatt.rotation.x = -winkel; hinten.rotation.x -= roll; vorn.rotation.x -= roll; lenker.rotation.y = lenk; if (last) { gabel.rotation.y = lenk; vorn.rotation.x -= roll * .35; }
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
  /** Rad ohne Fahrer */ g.leer = an => { if (koerper.visible === an) koerper.visible = !an; for (const b of beine) b.ober.visible = b.unter.visible = b.fuss.visible = !an; };
  g.koerper = koerper; g.kopf = kopfG; g.treten(0, 0, 0); szene.add(g); return g;
}
