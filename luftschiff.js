'use strict';
// Luftschiff vom Flughafen: startet tagsüber zu jeder vollen Stunde zu einer Runde über die Stadt und steht dazwischen am Ankermast. Die Uhr des Geräts bestimmt den Ort, deshalb sehen es alle in der Gruppe an derselben Stelle.
// Am Computer und auf dem Tablet kann man mitfliegen, vom ganzen Flugplatz und vom Hauptmenü aus: dann startet es, wann man will, und kehrt danach zur Uhr zurück. Unterwegs lassen sich Luftbilder von heute bis 1926 einblenden (luftbild.js).
const Luftschiff = (() => {
  const MAST = [880, 3215], PLATZ = [940, 3330, 580], HOCH = 325, TEMPO = 15, STEIGEN = 110, LANG = 58, DICK = 8.2, zyl = (a, b, l, x, y, z) => new THREE.CylinderGeometry(a, b, l, 10).rotateX(Math.PI / 2).translate(x, y, z);
  // Runde: Rhein-Ruhr-Zentrum, Heißen, Innenstadt, Styrum, Speldorf, Wasserbahnhof, Saarn, Mintard
  const bahn = new THREE.CatmullRomCurve3([MAST, [1950, 1300], [1900, -350], [100, -150], [-2500, 250], [-4400, -1450], [-5500, 800], [-3351, 1138], [-2900, 3700], [-1400, 5700], [150, 4700]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); bahn.arcLengthDivisions = 600;
  const SCHNELL = [1, 3, 8], MAX = FERN ? 3 : 8 /* achtfach käme ein Tablet mit dem Laden nicht nach */, TUER = [0, -DICK - 1.78, -6]; const $ = id => document.getElementById(id); let spiel = {}, unter = '', halten = 0, eigen = null, schub = 1, steht = 0, melde = () => {}, warten = 0, sTempo = 0; const v = new THREE.Vector3(), fremd = new Map(); // eigen: Sekunde der eigenen Runde, null = nach der Uhr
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
    { bahn.getPointAt(0, p); g.rotation.set(0, -Math.atan2(q.x, -q.z), 0, 'YXZ'); const c = new THREE.BufferGeometry(), a = [], ix = [], y = boden + DICK + 2.6 + TUER[1]; for (const [u, w] of [[1.2, 0], [4.4, 1]]) for (const z of [-.8, .8]) { v.set(u, 0, TUER[2] + z).applyEuler(g.rotation).add(p); const h = H(v.x, v.z); a.push(v.x, w ? h + .03 : y, v.z, v.x, h - .3, v.z); } ix.push(0, 2, 4, 4, 2, 6, 0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 1, 2, 2, 1, 3); c.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(16), 2)); c.setIndex(ix); c.computeVertexNormals(); const r = new THREE.Mesh(c, dunkel); r.castShadow = r.receiveShadow = true; szene.add(r); for (const o of [...g.children]) o.layers.enable(1); } // Rampe zur Gondel
  }
  /** Ort zur Sekunde s nach der vollen Stunde; bei Nacht und Regen bleibt es am Mast */
  function stellen(s, zeit, dt = 0) {
    const fliegt = (zeit < 2 || eigen !== null) && s < dauer && s > 0, m = fliegt ? s * TEMPO : 0, hoch = fliegt ? Math.min(weich(s / STEIGEN), weich((dauer - s) / STEIGEN)) : 0, f = Math.min(1, m / weg);
    bahn.getPointAt(f, p); bahn.getTangentAt(f, q); g.position.set(p.x, boden + DICK + 2.6 + (HOCH - boden) * hoch + (fliegt ? Math.sin(s * .23) * 1.2 * hoch : 0), p.z);
    g.rotation.set(fliegt ? .16 * (weich((s - 4) / 25) * (1 - weich((s - STEIGEN + 25) / 25)) - weich((s - dauer + STEIGEN) / 25) * (1 - weich((s - dauer + 25) / 25))) : 0, -Math.atan2(q.x, -q.z), 0, 'YXZ');
    if (fliegt) for (const r of rotoren) r.rotation.z += dt * 23; for (const l of lichter) l.visible = zeit > 0; if (zeit > 0) lichter[3].visible = s % 1.4 < .2;
  }
  const ort = (x, y, z) => { v.set(x, y, z); g.updateMatrixWorld(); g.localToWorld(v); return [v.x, v.y, v.z]; }, kurs = () => -g.rotation.y, tag = () => Date.now() / 1000 % 3600;
  const wagen = {
    platz: () => [...ort(...TUER), kurs()], mitte: () => [g.position.x, g.position.y - 3, g.position.z, kurs()], blick: [[72, 16], [135, 40]], bug: () => ort(0, -DICK - 1.1, -13.4), neig: 7, auge: -11, tempo: () => sTempo,
    titel: () => { if (!(eigen > 0)) { unter = ''; return ['Luftschiff', 'Flughafen Essen/Mülheim']; } const { x, z } = g.position, s = spiel.ortsteil(x, z), n = spiel.strasse(x, z); if (n !== unter && performance.now() > halten) { unter = n; halten = performance.now() + 1200; } return [unter || s || 'Rundflug', (unter && s ? s + ' · ' : '') + 'im Luftschiff']; } /* die Straße unter dem Schiff; jeder Name bleibt lang genug zum Lesen stehen */
  };
  const draussen = () => { const [x, , z] = ort(7.5, 0, TUER[2]), [a, , b] = ort(4.4, 0, TUER[2]); return [[x, H(x, z), z], [a, H(a, b) + .05, b]]; };
  function einsteigen(R) { eigen = 0; schub = 1; warten = 25; Fahrgast.ein(wagen, draussen(), R); melde('Willkommen an Bord des Luftschiffs'); }
  /** Von überall an Bord: das Schiff steht sofort am Mast, das Rad davor (für spiel.js, das dorthin reist und dann einsteigt) */
  function zumMast() { if (!g) bauen(); Luftbild.aus(); eigen = 0; schub = 1; steht = 120; stellen(0, 0); for (const w of [15, 12, 18, 10]) { const [x, , z] = ort(w, 0, TUER[2]); if (w === 10 || spiel.frei(x, z)) return { x, z, kurs: kurs() - Math.PI / 2 }; } }
  function aussteigen() { Luftbild.aus(); steht = 90; Fahrgast.aus(draussen().reverse(), kurs() + Math.PI / 2, null); }
  /** Unterwegs von Bord: weiter geht es auf der nächsten Straße darunter */
  function landen() { const { x, z } = g.position; Luftbild.aus(); eigen = null; spiel.reisen(x, z, null); }
  function bild(dt, zeit, R, faehrt, freunde, gas, brems) {
    if (!g) bauen(); const mit = Fahrgast.dabei === wagen, sitzt = mit && Fahrgast.sitzt;
    if (eigen !== null) {
      const vor = eigen; if (sitzt && eigen === 0 && ((warten -= dt) < 0 || gas)) { eigen = .01; warten = 0; melde('Es geht los. Luftbilder: unten oder Taste J'); }
      if (eigen > 0 && (sitzt || !mit)) { if (mit && (gas || brems)) { const alt = schub; schub = Math.max(0, Math.min(MAX, schub + dt * (brems ? -1 : 1) * Math.max(.7, schub * .6))); if (!schub && alt) melde('Das Luftschiff steht in der Luft. Mit Gas geht es weiter'); } eigen += dt * (mit ? schub : 1); } if (eigen >= dauer) { eigen = 0; schub = 1; warten = 60; steht = 120; if (mit) melde('Flughafen Essen/Mülheim'); }
      if (!mit && eigen === 0 && (steht -= dt) < 0 && (tag() >= dauer || zeit > 1)) eigen = null; if (vor > 0 && eigen === 0) Luftbild.setzen(0);
    }
    if (!mit && Luftbild.an) Luftbild.aus(); // auch wenn man aus der Luft gleich aufs Schiff oder an einen anderen Ort wechselt, während das Luftschiff allein weiterfliegt
    const x = g.position.x, z = g.position.z; stellen(eigen ?? tag(), zeit, dt); if (eigen === 0) for (const r of rotoren) r.rotation.z += dt * 5; if (dt) sTempo += (Math.min(125, Math.hypot(g.position.x - x, g.position.z - z) / dt) - sTempo) * Math.min(1, dt * 3);
    if (!R) return;
    if (mit) {
      if (sitzt && eigen > 0) { const hoch = g.position.y - boden; if (hoch > 40) Luftbild.zeigen(dt, g.position.x, g.position.y, g.position.z); else Luftbild.aus(); const mehr = schub < .9 ? 1 : SCHNELL.find(k => k > schub + .1 && k <= MAX) || 1; Tun.biete(mehr === 1 ? 'Normales Tempo' : schub > 1.5 ? 'Noch schneller' : 'Schneller', () => { schub = mehr; melde({ 1: 'Normales Tempo', 3: 'Dreimal so schnell', 8: 'Achtmal so schnell' }[mehr]); }); }
      else if (sitzt) { Luftbild.aus(); Tun.biete('Aussteigen · Flughafen', aussteigen); }
    } else if (faehrt && !Fahrgast.dabei && Math.hypot(R.x - PLATZ[0], R.z - PLATZ[1]) < PLATZ[2] && Math.abs(R.y - H(R.x, R.z)) < 3) {
      const nah = Math.hypot(R.x - MAST[0], R.z - MAST[1]) < 45, amMast = !(eigen ?? (zeit < 2 && tag() < dauer ? tag() : 0)); Tun.biete('Mitfliegen · Luftschiff', nah && amMast ? () => einsteigen(R) : spiel.mitfliegen, nah ? 3 : 30);
    }
    { const f = !!(sitzt && eigen > 0); if (!Ballon.sitzt && $('b-landen').hidden === f) { $('b-landen').hidden = !f; document.body.classList.toggle('flug', f); $('gas').textContent = f ? 'Gas' : 'Treten'; } } const da = new Set(); // Freunde, die gerade mitfliegen, sitzen in ihrem eigenen Luftschiff
    for (const f of freunde || []) { if (f.ballon != null || f.y < H(f.x, f.z) + 25 || Math.hypot(f.x - g.position.x, f.z - g.position.z) < 40) continue; let F = fremd.get(f.id); if (!F) { F = g.clone(); szene.add(F); fremd.set(f.id, F); } F.rotation.set(0, -f.kurs, 0, 'YXZ'); v.set(...TUER).applyEuler(F.rotation); F.position.set(f.x - v.x, f.y - v.y, f.z - v.z); da.add(f.id); }
    for (const [id, F] of fremd) F.visible = da.has(id);
  }
  return { bild, stellen, landen, zumMast, einsteigen, melder: s => { spiel = s; melde = s.melde; Luftbild.melder(melde); }, get ort() { return g && g.position; }, get dauer() { return dauer; }, get eigen() { return eigen; }, set eigen(s) { eigen = s; }, get wagen() { return wagen; } };
})();
