'use strict';
// Luftschiff vom Flughafen: startet tagsüber zu jeder vollen Stunde zu einer Runde über die Stadt und steht dazwischen am Ankermast. Die Uhr des Geräts bestimmt den Ort, deshalb sehen es alle in der Gruppe an derselben Stelle.
const Luftschiff = (() => {
  const MAST = [880, 3215], HOCH = 325, TEMPO = 15, STEIGEN = 110, LANG = 58, DICK = 8.2, zyl = (a, b, l, x, y, z) => new THREE.CylinderGeometry(a, b, l, 10).rotateX(Math.PI / 2).translate(x, y, z);
  // Runde: Rhein-Ruhr-Zentrum, Heißen, Innenstadt, Styrum, Speldorf, Wasserbahnhof, Saarn, Mintard
  const bahn = new THREE.CatmullRomCurve3([MAST, [1950, 1300], [1900, -350], [100, -150], [-2500, 250], [-4400, -1450], [-5500, 800], [-3351, 1138], [-2900, 3700], [-1400, 5700], [150, 4700]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); bahn.arcLengthDivisions = 600;
  let g = null, rotoren = [], lichter = [], weg, dauer, boden; const p = new THREE.Vector3(), q = new THREE.Vector3(), weich = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); };

  function huelle() {
    const c = document.createElement('canvas'); c.width = c.height = FERN ? 512 : 1024; const s = c.getContext('2d'); s.scale(c.width / 1024, c.width / 1024); s.fillStyle = '#f1f3f5'; s.fillRect(0, 0, 1024, 1024);
    s.fillStyle = '#0a4a8c'; s.fillRect(372, 0, 280, 1024); s.fillStyle = '#d9a514'; s.fillRect(360, 0, 12, 1024); s.fillRect(652, 0, 12, 1024); s.strokeStyle = '#00000012'; s.lineWidth = 3; for (let i = 0; i < 16; i++) { s.beginPath(); s.moveTo(i * 64, 0); s.lineTo(i * 64, 1024); s.stroke(); }
    s.fillStyle = '#0a4a8c'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.font = '800 104px Overpass,sans-serif'; for (const [x, w] of [[262, -1], [762, 1]]) { s.save(); s.translate(x, 500); s.rotate(w * Math.PI / 2); s.fillText('MÜLHEIM', 0, 0, 560); s.restore(); } // auf beiden Seiten richtig herum
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function bauen() {
    g = new THREE.Group(); const n = 22, form = Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return new THREE.Vector2(DICK * Math.sqrt(Math.max(0, f < .6 ? 1 - ((.6 - f) / .6) ** 2.3 : 1 - ((f - .6) / .4) ** 2)) + .001, (f - .5) * LANG); });
    const dazu = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; }, grau = pbr({ color: '#c9ced3', roughness: .6 }), blau = pbr({ color: '#0a4a8c', roughness: .6, side: THREE.DoubleSide }), glas = pbr({ color: '#18222b', roughness: .15 }), dunkel = pbr({ color: '#33383d', roughness: .7, side: THREE.DoubleSide });
    dazu(new THREE.LatheGeometry(form, FERN ? 24 : 36).rotateX(-Math.PI / 2), pbr({ map: huelle(), roughness: .45 }));
    const flosse = new THREE.Shape([[0, 0], [11, 0], [9.5, 7.5], [3.5, 7.5]].map(a => new THREE.Vector2(...a))), blatt = new THREE.ExtrudeGeometry(flosse, { depth: .5, bevelEnabled: false }).translate(-11, 0, -.25).rotateY(-Math.PI / 2); // Leitwerk am Heck
    for (const w of [0, 2.2, -2.2]) dazu(blatt.clone().translate(0, 3.6, LANG * .5 - 14).rotateZ(w), blau);
    dazu(new THREE.CapsuleGeometry(1.25, 6.5, 4, 10).rotateX(Math.PI / 2).translate(0, -DICK - .7, -7), grau); dazu(new THREE.BoxGeometry(2.56, .85, 6.6).translate(0, -DICK - .55, -7.4), glas);
    for (const x of [-1, 1]) { dazu(zyl(.55, .4, 2.4, x * 4.6, -DICK + .7, -4), grau); dazu(new THREE.BoxGeometry(3.6, .16, .5).translate(x * 3, -DICK + .7, -4), grau); const r = dazu(new THREE.BoxGeometry(3.4, .22, .06), dunkel); r.position.set(x * 4.6, -DICK + .7, -2.7); rotoren.push(r); }
    for (const [f, x, y, z] of [['#ff2a1a', -DICK, 0, -6], ['#19ff5a', DICK, 0, -6], ['#ffffff', 0, 0, LANG / 2 + .2], ['#ff2a1a', 0, -DICK - 2.1, -7]]) { const l = dazu(new THREE.SphereGeometry(.35, 8, 6), new THREE.MeshBasicMaterial({ color: f })); l.position.set(x, y, z); lichter.push(l); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .5, 11, 8).translate(0, 5.5, 0), grau); weg = bahn.getLength(); dauer = weg / TEMPO; bahn.getTangentAt(0, q); const l = Math.hypot(q.x, q.z); boden = H(...MAST); mast.position.set(MAST[0] + q.x / l * (LANG / 2 + .6), H(MAST[0] + q.x / l * 30, MAST[1] + q.z / l * 30), MAST[1] + q.z / l * (LANG / 2 + .6)); szene.add(g, mast);
  }
  /** Ort zur Sekunde s nach der vollen Stunde; bei Nacht und Regen bleibt es am Mast */
  function stellen(s, zeit, dt = 0) {
    const fliegt = zeit < 2 && s < dauer, m = fliegt ? s * TEMPO : 0, hoch = fliegt ? Math.min(weich(s / STEIGEN), weich((dauer - s) / STEIGEN)) : 0, f = Math.min(1, m / weg);
    bahn.getPointAt(f, p); bahn.getTangentAt(f, q); g.position.set(p.x, boden + DICK + 2.6 + (HOCH - boden) * hoch + (fliegt ? Math.sin(s * .23) * 1.2 * hoch : 0), p.z);
    g.rotation.set(fliegt ? .16 * (weich((s - 4) / 25) * (1 - weich((s - STEIGEN + 25) / 25)) - weich((s - dauer + STEIGEN) / 25) * (1 - weich((s - dauer + 25) / 25))) : 0, -Math.atan2(q.x, -q.z), 0, 'YXZ');
    if (fliegt) for (const r of rotoren) r.rotation.z += dt * 23; for (const l of lichter) l.visible = zeit > 0; if (zeit > 0) lichter[3].visible = s % 1.4 < .2;
  }
  function bild(dt, zeit) { if (!g) bauen(); stellen(Date.now() / 1000 % 3600, zeit, dt); }
  return { bild, stellen, get ort() { return g && g.position; }, get dauer() { return dauer; } };
})();
