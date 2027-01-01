'use strict';
// Angler am Ruhrufer: sitzen auf dem Klappstuhl oder stehen, werfen ab und zu neu aus, manchmal beißt einer. Die Plätze sind frei gewählt, abseits von Brücken, Wehren und Schleusen.
const Angler = (() => {
  const PI = Math.PI, zz = (a, b) => a + Math.random() * (b - a), klemm = (v, a, b) => Math.min(b, Math.max(a, v)), weich = f => { f = klemm(f, 0, 1); return f * f * (3 - 2 * f); };
  // Stelle am Ufer, Richtung zum Wasser (0 = Norden, im Uhrzeigersinn), sitzt, großer Schirm
  const PLAETZE = [[-5732, -986, .79, 1, 1], [-5076, -1054, .39, 0, 0], [-4752, -794, 0, 1, 0], [-4420, -832, 0, 0, 0], [-4260, -768, 5.89, 1, 1], [-3526, 218, 3.93, 1, 0], [-3354, 1596, 5.5, 1, 1], [-3008, 2350, 0, 1, 0], [-2700, 2466, 0, 1, 1], [-2307, 2742, .79, 0, 0]];
  const JACKE = ['#4c5a3a', '#5b4a35', '#2f4a5c', '#6d6a58', '#3d4638'].map(f => new THREE.Color(f)), SICHT = FERN ? 150 : 260;
  let alle = null, leute = null, schnur = null, pose = null, uhr = 0, suche = 0;
  const kiste = (b, h, t, x, y, z) => new THREE.BoxGeometry(b, h, t).translate(x, y, z), rohr = (a, b, r, n = 5) => new THREE.CylinderGeometry(1, 1, 1, n).applyMatrix4(Mannschaft.stab(new THREE.Vector3(...a), new THREE.Vector3(...b), r));
  /** Stuhl, Eimer, Gerätekasten, Kescher und mancher Schirm; vorn ist -z */
  function zeug(A) {
    const T = [], grau = '#3a3f42', gruen = '#3f5540'; if (A.sitzt) { T.push([kiste(.46, .035, .42, 0, .385, .04), gruen], [kiste(.46, .46, .03, 0, 0, 0).rotateX(.22).translate(0, .66, .3), gruen]); for (const s of [-1, 1]) T.push([rohr([s * .23, 0, -.16], [s * .23, .4, .24], .013), grau], [rohr([s * .23, 0, .26], [s * .23, .4, -.16], .013), grau], [rohr([s * .23, .38, .22], [s * .23, .88, .35], .013), grau]); }
    T.push([new THREE.CylinderGeometry(.15, .12, .27, 12, 1, true).translate(.62, .135, .05), '#d9d6cc'], [new THREE.CylinderGeometry(.13, .13, .01, 12).translate(.62, .2, .05), '#33424a'], [kiste(.42, .2, .24, -.68, .1, .22), '#2d5a3c'], [kiste(.43, .05, .25, -.68, .22, .22), '#1d2b22'], [rohr([-.5, .02, -.35], [-.95, .05, .95], .012), grau]); { const r = new THREE.TorusGeometry(.2, .012, 5, 16).rotateX(PI / 2 - .05).translate(-.44, .05, -.53); T.push([r, grau]); }
    if (A.schirm) { T.push([rohr([-.35, 0, .62], [-.2, 2.05, .3], .018), grau], [new THREE.SphereGeometry(1.25, 14, 5, 0, 2 * PI, 0, 1.05).scale(1, .62, 1).rotateX(.16).translate(-.2, 1.32, .28), gruen]); }
    const m = new THREE.Mesh(Wehre.netz(T), pbr({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
  }
  const ziehen = A => { const r = zz(6, 11), a = A.w + zz(-.35, .35); A.zx = A.x + Math.sin(a) * r; A.zz = A.z - Math.cos(a) * r; if (!Kanu.nass(A.zx, A.zz)) { A.zx = A.x + Math.sin(A.w) * 5; A.zz = A.z - Math.cos(A.w) * 5; } A.yw = H(A.zx, A.zz); };
  function einrichten([x, z, w, sitzt, schirm], i) { const s = Math.sin(w), c = -Math.cos(w); let r = 0; while (r < 5 && !Kanu.nass(x + s * r, z + c * r)) r += .1; const A = { x: x + s * (r - .85), z: z + c * (r - .85), w, sitzt, schirm, saat: (i * .283 + .07) % 1, t: -1, warte: zz(8, 40), biss: 0, ph: 0 }; A.y = H(A.x, A.z); A.m = zeug(A); A.m.position.set(A.x, A.y, A.z); A.m.rotation.y = -w; szene.add(A.m); ziehen(A); return A; }
  /** Schnur von der Rutenspitze zur Pose: durchhängend, in zwei Stücken je Angler */
  function netze() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PLAETZE.length * 18), 3).setUsage(THREE.DynamicDrawUsage)); schnur = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#e8ecec', transparent: true, opacity: .55 })); schnur.frustumCulled = false; szene.add(schnur);
    const T = [[new THREE.SphereGeometry(.05, 10, 5, 0, 7, 0, PI / 2), '#d8331f'], [new THREE.SphereGeometry(.05, 10, 5, 0, 7, PI / 2, PI / 2), '#f2f0e8'], [new THREE.CylinderGeometry(.007, .007, .14, 5).translate(0, .1, 0), '#d8331f']]; pose = new THREE.InstancedMesh(Wehre.netz(T), pbr({ vertexColors: true, roughness: .5 }), PLAETZE.length); pose.frustumCulled = false; szene.add(pose); leute = new Mannschaft.Gruppe(PLAETZE.length);
  }
  const M4 = new THREE.Matrix4(), spitze = new THREE.Vector3();
  function bild(dt, R, zeit, melde) {
    uhr += dt; alle ||= PLAETZE.map(() => null); let n = 0; if ((suche -= dt) < 0) { suche = 1; PLAETZE.forEach((P, i) => { const d = Math.hypot(P[0] - R.x, P[1] - R.z); if (!alle[i] && d < SICHT && Flotte.A && fertigUm(P[0], P[1], 14)) { if (!leute) netze(); alle[i] = einrichten(P, i); } const A = alle[i]; if (A) { A.da = d < SICHT && (zeit !== 2 || i % 3 === 0) && !(zeit === 3 && !A.schirm); A.m.visible = A.da; } }); }
    if (!leute) return; leute.leeren(R.x, R.z); const p = schnur.geometry.attributes.position; schnur.position.set(leute.x, 0, leute.z); pose.position.copy(schnur.position);
    for (const A of alle) {
      if (!A || !A.da) continue; const weit = Math.hypot(A.x - R.x, A.z - R.z); A.warte -= dt; if (A.t < 0 && A.warte < 0) { if (A.biss < 1 && Math.random() < .3) { A.biss = 3; A.warte = 3; } else { A.t = 0; A.biss = 0; } } A.biss = Math.max(0, A.biss - dt);
      let art = A.sitzt ? 'angelSitz' : 'angelSteh', takt = (uhr * .11 + A.saat) % 1, wurf = false; if (A.t >= 0) { A.t += dt / 2.6; if (A.t >= 1) { A.t = -1; A.warte = zz(25, 70); } else { wurf = true; if (A.t > .55 && !A.neu) { A.neu = true; ziehen(A); } art = A.sitzt ? 'wurfSitz' : 'wurfSteh'; takt = A.t * .98; } } if (!wurf) { if (A.neu && weit < 25) Klang.platsch(.25 * (1 - weit / 25)); A.neu = false; }
      const k = A.w + (A.winkt > 0 ? .25 : 0); leute.dazu(art, takt, A.x, A.y, A.z, k, JACKE[A.saat * 50 % 5 | 0], A.saat); Mannschaft.rute(art, takt, spitze); const s = Math.sin(k), c = Math.cos(k), sx = A.x + c * spitze.x - s * spitze.z, sz = A.z + s * spitze.x + c * spitze.z, sy = A.y + spitze.y;
      let f = 1; if (wurf) f = A.t < .3 ? 1 - A.t / .3 : A.t < .55 ? 0 : weich((A.t - .55) / .3); const bogen = wurf && A.t > .55 ? Math.sin(f * PI) * 1.6 : 0, yw = A.yw + .02 + Math.sin(uhr * 1.6 + A.saat * 9) * .015 - (A.biss > 0 ? .07 + .06 * Math.sin(uhr * 17) : 0), ex = sx + (A.zx - sx) * f, ez = sz + (A.zz - sz) * f, ey = (sy - .5) + (yw - sy + .5) * f + bogen;
      const P = []; for (let i = 0; i < 4; i++) { const g = i / 3; P.push([sx + (ex - sx) * g - leute.x, sy + (ey - sy) * g - Math.sin(g * PI) * .35 * f, sz + (ez - sz) * g - leute.z]); } for (let i = 0; i < 3; i++) { p.setXYZ(n * 6 + i * 2, ...P[i]); p.setXYZ(n * 6 + i * 2 + 1, ...P[i + 1]); } pose.setMatrixAt(n, M4.makeTranslation(ex - leute.x, ey, ez - leute.z)); n++;
      if (weit < 9 && melde && Math.abs(R.v) < 5 && !A.gruss) { A.gruss = true; melde(A.sitzt ? 'Petri Heil!' : 'Ein Angler nickt dir zu'); } else if (weit > 60) A.gruss = false;
    }
    schnur.visible = n > 0; schnur.geometry.setDrawRange(0, n * 6); p.needsUpdate = true; pose.visible = n > 0; pose.count = n; pose.instanceMatrix.needsUpdate = true; leute.fertig();
  }
  /** Ein Platz ist fest: weder Rad noch Fußgänger fahren durch den Stuhl */
  const blockt = (x, z) => !!alle && alle.some(A => A && A.da && Math.abs(A.x - x) < 1 && Math.abs(A.z - z) < 1 && Math.hypot(A.x - x, A.z - z) < .55);
  return { bild, blockt, PLAETZE, get alle() { return alle; }, /** nur für Prüfungen */ werfen() { for (const A of alle || []) if (A) { A.t = 0; A.biss = 0; } } };
})();
