'use strict';
// Das amtliche Radverkehrsnetz NRW: Wegweiser und Knotenpunkte in der Welt, Netz und Themenrouten auf den Karten, eine Themenroute abfahren.
// Die Daten (daten/radnetz.json) macht werkzeuge/2b_radnetz.py.
// Nach außen: Radnetz.zeigen(an) schaltet das Netz auf den Karten, waehlen(name | null) hebt eine Themenroute hervor, fahren(name) und beenden() führen auf ihr.
const Radnetz = (() => {
  const $ = i => document.getElementById(i), PI = Math.PI, wink = d => Math.atan2(Math.sin(d), Math.cos(d)), ROT = '#c4161c', SCHRIFT = 'Overpass,"Segoe UI",sans-serif';
  let an = merk.lies('radnetz') !== 'aus', spiel = null, netz = [], knoten = [], aussen = [], routen = [], pfosten = [], raster = new Map(), wahl = null, fahrt = null, karte = null, fertig; const geladen = new Promise(f => fertig = f);
  const km = m => (m < 9950 ? (m / 1000).toFixed(1).replace('.', ',') : Math.round(m / 1000)) + ' km';

  // ---------- Laden: Punktzüge stehen als Dezimeter-Schritte in der Datei
  function zug(l, ab = 0) { const p = []; let x = 0, z = 0; for (let i = ab; i < l.length; i += 2) p.push([(x += l[i]) / 10, (z += l[i + 1]) / 10]); return p; }
  function linie(p, art) {
    const w = new Path2D(), k = [1e9, 1e9, -1e9, -1e9]; p.forEach(([x, z], i) => { w[i ? 'lineTo' : 'moveTo'](x, z); k[0] = Math.min(k[0], x); k[1] = Math.min(k[1], z); k[2] = Math.max(k[2], x); k[3] = Math.max(k[3], z); }); return { w, k, art };
  }
  async function laden() {
    const d = await holen('radnetz.json'); netz = d.netz.map(l => linie(zug(l, 1), l[0])); aussen = d.aussen.map(([nr, x, z]) => ({ nr, x, z }));
    knoten = d.knoten.map(([nr, x, z, name, n]) => ({ nr, x, z, name, nach: n.filter((_, i) => !(i % 2)).map((q, i) => [q, n[i * 2 + 1]]) }));
    routen = d.routen.map(([name, kurz, farbe, l]) => { const teile = l.map(([p, a]) => { const q = zug(p), s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return { p: q, s, lang: s[s.length - 1], ab: a.filter((_, i) => !(i % 2)).map((v, i) => [v, a[i * 2 + 1] / 100]), bild: linie(q) }; }); return { name, kurz, farbe, teile, km: Math.round(teile.reduce((m, t) => m + t.lang, 0) / 100) / 10 }; });
    pfosten = d.schilder.map(([x, z, art, ...r]) => ({ x: x / 10, z: z / 10, art, r })); for (const p of pfosten) { const s = Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20); raster.set(s, [...raster.get(s) || [], p]); }
    bedienung(); fertig(); return api;
  }
  /** Pfosten in einer Kachel (für Zusammenstöße) und: Würde hier ein Baum oder Strauch ein Schild verdecken? */
  const inKachel = (kx, kz) => pfosten.filter(p => Math.floor(p.x / K) === kx && Math.floor(p.z / K) === kz).flatMap(p => p.art === 2 ? [-.62, .62].map(u => ({ x: p.x + Math.cos(p.r[1] / 100) * u, z: p.z + Math.sin(p.r[1] / 100) * u })) : [p]);
  const verdeckt = (x, z) => { const a = Math.floor(x / 20), b = Math.floor(z / 20); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const p of raster.get(i + ',' + j) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 8) return true; return false; };

  // ---------- Schilder: je Pfosten ein Netz und eine Textur, gebaut beim Näherkommen und danach wieder freigegeben
  function formen() {
    const p = [], n = [], u = [], ix = [];
    /** Rechteck mit Mitte c, r = Richtung nach rechts für den Betrachter; uv = [links, unten, rechts, oben] */
    const platte = (c, r, b, h, [u0, v0, u1, v1], oben = [0, 1, 0]) => { const i = p.length / 3, q = [r[1] * oben[2] - r[2] * oben[1], r[2] * oben[0] - r[0] * oben[2], r[0] * oben[1] - r[1] * oben[0]]; for (const [s, t, a, e] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { p.push(...[0, 1, 2].map(k => c[k] + r[k] * s * b / 2 + oben[k] * t * h / 2)); n.push(...q); u.push(a, e); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const rohr = (x, z, y0, y1, ra, uv) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, e = (i + 1) / 8 * 2 * PI, k = p.length / 3; for (const [w, y] of [[a, y0], [e, y0], [e, y1], [a, y1]]) { p.push(x + Math.sin(w) * ra, y, z + Math.cos(w) * ra); n.push(Math.sin(w), 0, Math.cos(w)); u.push(uv[0], uv[1]); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
    const netz = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const M = new THREE.Mesh(g, m); M.castShadow = true; return M; };
    return { platte, rohr, netz, leer: () => !p.length };
  }
  const stoff = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return pbr({ map: t, roughness: .35 }, null, 'schild'); };
  const rahmen = (g, x, y, b, h, r, w) => { g.beginPath(); g.roundRect(x + w / 2 + 3, y + w / 2 + 3, b - w - 6, h - w - 6, r); g.lineWidth = w; g.strokeStyle = ROT; g.stroke(); };
  /** Fahrrad als Strichbild, Mitte (x, y), Breite b */
  function radbild(g, x, y, b, farbe = ROT, links = false) {
    g.save(); g.translate(x, y); g.scale(b / 100 * (links ? -1 : 1), b / 100); g.strokeStyle = farbe; g.lineWidth = 5.5; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (const q of [-28, 28]) { g.moveTo(q + 20, 12); g.arc(q, 12, 20, 0, 7); } for (const l of [[-28, 12, -14, -16, 18, -16, -2, 12, -28, 12], [-2, 12, -17, -23], [-24, -24, -10, -24], [28, 12, 15, -27, 26, -30]]) { g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); } g.stroke(); g.restore();
  }
  function nummernfeld(g, x, y, b, nr) { // roter Grund, Zahl im weißen Ring
    g.fillStyle = ROT; g.beginPath(); g.roundRect(x, y, b, b, b * .12); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = b * .06; g.beginPath(); g.arc(x + b / 2, y + b / 2, b * .38, 0, 7); g.stroke(); g.font = `800 ${b * .44}px ${SCHRIFT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, x + b / 2, y + b * .535);
  }
  const FB = 512, FH = 122, EH = 60, MASS = 1.6 / FB; // Pfeilwegweiser in Bildpunkten, Meter je Punkt
  /** Einschübe unter dem Wegweiser: nächste Knotenpunkte und Themenrouten. Liefert die Breite. */
  function einschub(g, x, y, kn, rt) {
    const zeichne = s => { let b = 0; for (const nr of kn) { if (s) nummernfeld(s, x + b + 3, y + 3, 54, nr); b += 60; } for (const k of rt) { const R = routen.find(r => r.kurz === k); g.font = `800 28px ${SCHRIFT}`; const w = Math.max(54, g.measureText(k).width + 20); if (b + w + 6 > FB) break; if (s) { s.fillStyle = R.farbe; s.beginPath(); s.roundRect(x + b + 3, y + 3, w, 54, 6); s.fill(); s.fillStyle = '#fff'; s.font = `800 28px ${SCHRIFT}`; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(k, x + b + 3 + w / 2, y + 32); } b += w + 6; } return b; };
    const b = zeichne(null); if (!b) return 0; g.fillStyle = '#fff'; g.fillRect(x, y, b, EH); zeichne(g); return b;
  }
  /** Eine Seite einer Fahne. rechts: die Pfeilspitze zeigt für den Betrachter nach rechts. */
  function fahne(g, y, zeilen, rechts) {
    g.fillStyle = '#fff'; g.fillRect(0, y, FB, FH); rahmen(g, 0, y, FB, FH, 10, 6); const sp = q => rechts ? FB - q : q; g.fillStyle = ROT; g.beginPath(); g.moveTo(sp(8), y + FH / 2); g.lineTo(sp(44), y + 8); g.lineTo(sp(72), y + 8); g.lineTo(sp(36), y + FH / 2); g.lineTo(sp(72), y + FH - 8); g.lineTo(sp(44), y + FH - 8); g.closePath(); g.fill();
    radbild(g, sp(104), y + FH / 2, 62, ROT, !rechts); const l = rechts ? 20 : 146, r = rechts ? FB - 146 : FB - 20; g.fillStyle = ROT; g.textBaseline = 'middle';
    zeilen.forEach(([n, e], i) => { const v = y + (zeilen.length > 1 ? 37 + i * 51 : 64); g.font = `600 43px ${SCHRIFT}`; g.textAlign = 'right'; g.fillText(e, r, v); const b = g.measureText(e).width; g.textAlign = 'left'; g.fillText(n, l, v, r - l - b - 14); });
  }
  function pfeilwegweiser(p) {
    const [kp, arme] = p.r, je = FH + EH, hoch = arme.length * 2 * je + 176, f = formen(), breiten = [], mass = FERN ? .6 : 1;
    const c = leinwand(Math.round(FB * mass), Math.round(hoch * mass), g => { g.scale(mass, mass); g.fillStyle = '#9a9ea0'; g.fillRect(0, 0, FB, hoch); arme.forEach(([, z, kn, rt], i) => [true, false].forEach((re, k) => { const y = (i * 2 + k) * je; fahne(g, y, z, re); breiten[i] = einschub(g, 0, y + FH, kn, rt); })); const y = hoch - 176; if (kp) { nummernfeld(g, 0, y + 8, 160, kp); g.fillStyle = ROT; g.fillRect(0, y + 150, 160, 20); g.fillStyle = '#fff'; g.font = `600 19px ${SCHRIFT}`; g.textAlign = 'center'; g.fillText('Knotenpunkt', 80, y + 159); } });
    const uv = (x0, y0, x1, y1) => [x0 / FB, 1 - y1 / hoch, x1 / FB, 1 - y0 / hoch], grau = uv(300, hoch - 90, 301, hoch - 89), ebenen = [];
    // Fahnen in fast entgegengesetzter Richtung teilen sich eine Höhe, sonst stehen sie übereinander
    arme.forEach((a, i) => { let e = ebenen.find(e => e.every(j => Math.abs(wink((arme[j][0] - a[0]) / 100)) > 1.75)); if (!e) ebenen.push(e = []); e.push(i); }); let y = 2.35;
    for (const e of ebenen) { const ein = e.some(i => breiten[i]) ? EH * MASS + .015 : 0, m = y + ein + FH * MASS / 2;
      for (const i of e) { const k = arme[i][0] / 100, d = [Math.sin(k), 0, -Math.cos(k)], q = [-d[2], 0, d[0]], b = FB * MASS, ort = (t, h, s) => [d[0] * t + q[0] * s, h, d[2] * t + q[2] * s], hier = (.05 + b / 2), oben = i * 2 * je;
        // Rechts vom Pfeil stehend zeigt die Spitze nach rechts, auf der anderen Seite nach links
        f.platte(ort(hier, m, .013), d, b, FH * MASS, uv(0, oben, FB, oben + FH)); f.platte(ort(hier, m, -.013), d.map(v => -v), b, FH * MASS, uv(0, oben + je, FB, oben + je + FH));
        f.platte(ort(hier, m + FH * MASS / 2, 0), d, b, .026, grau, q.map(v => -v)); f.platte(ort(hier, m - FH * MASS / 2, 0), d, b, .026, grau, q); f.platte(ort(.05 + b, m, 0), q.map(v => -v), .026, FH * MASS, grau);
        if (breiten[i]) { const w = breiten[i] * MASS, h = y + EH * MASS / 2; f.platte(ort(.05 + w / 2, h, .01), d, w, EH * MASS, uv(0, oben + FH, breiten[i], oben + je)); f.platte(ort(.05 + w / 2, h, -.01), d.map(v => -v), w, EH * MASS, uv(0, oben + je + FH, breiten[i], oben + 2 * je)); } }
      y += ein + FH * MASS + .05; }
    f.rohr(0, 0, 0, y + (kp ? .1 : .06), .038, grau); if (kp) { const h = .5, m = y + .05 + h / 2, y0 = hoch - 170; for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4 + (arme[0][0] / 100), r = [Math.cos(w), 0, Math.sin(w)]; f.platte([-r[2] * h * .47, m, r[0] * h * .47], r, h * .94, h, uv(0, y0, 160, y0 + 163)); } f.platte([0, m + h / 2, 0], [1, 0, 0], h * .9, h * .9, uv(4, y0 + 4, 8, y0 + 8), [0, 0, -1]); }
    return f.netz(stoff(c));
  }
  function tafel(p) { // Übersichtstafel mit dem Kartenausschnitt rund um den Knotenpunkt
    const [kp, w] = p.r, k = p.w = w / 100, W = 768, B = 1.5, Hh = B * .75, o = knoten.filter(q => q.nr === kp).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], f = formen();
    const c = leinwand(W, W * .75 + 8, g => {
      g.fillStyle = '#eef0e4'; g.fillRect(0, 0, W, 584); const s = .078, mx = W / 2, mz = 310, X = x => mx + (x - o.x) * s, Z = z => mz + (z - o.z) * s; if (karte) { const [b, P0, PS] = karte; g.drawImage(b, X(P0[0]), Z(P0[1]), b.width / PS * s, b.height / PS * s); g.fillStyle = '#ffffff70'; g.fillRect(0, 0, W, 584); }
      g.save(); g.translate(X(0), Z(0)); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; for (const l of netz) { g.strokeStyle = l.art > 3 ? ROT : '#c4161c90'; g.lineWidth = (l.art > 3 ? 5 : 2.4) / s; g.stroke(l.w); } g.restore();
      for (const q of [...knoten, ...aussen]) nummernfeld(g, X(q.x) - 17, Z(q.z) - 17, 34, q.nr); g.strokeStyle = '#0b4a9c'; g.lineWidth = 6; g.beginPath(); g.arc(mx, mz, 32, 0, 7); g.stroke(); g.fillStyle = '#0b4a9c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 25px ${SCHRIFT}`; g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText('Standort', mx, mz + 52); g.fillText('Standort', mx, mz + 52);
      g.fillStyle = ROT; g.fillRect(0, 0, W, 84); nummernfeld(g, 10, 6, 72, kp); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `800 35px ${SCHRIFT}`; g.fillText('Knotenpunkt ' + kp + (o.name ? ' · ' + o.name : ''), 98, 45, W - 112);
      g.fillStyle = '#fffffff0'; g.fillRect(0, 530, W, 46); g.fillStyle = '#222'; g.font = `600 26px ${SCHRIFT}`; g.fillText('Nächste Knotenpunkte:  ' + o.nach.map(([n, l]) => `${n} (${km(l)})`).join('   '), 16, 555, W - 32); g.fillStyle = '#8d9496'; g.fillRect(0, 576, W, 8);
    });
    const r = [-Math.cos(k), 0, -Math.sin(k)], v = [Math.sin(k), 0, -Math.cos(k)], grau = [.5, .004, .5, .004], ort = (t, y, s) => [r[0] * t + v[0] * s, y, r[2] * t + v[2] * s], m = .92 + Hh / 2; // schaut in Richtung k zum Weg
    f.platte(ort(0, m, .02), r, B, Hh, [0, 8 / 584, 1, 1]); f.platte(ort(0, m, -.02), r.map(q => -q), B, Hh, grau); f.platte(ort(0, m + Hh / 2, 0), r, B, .04, grau, v.map(q => -q)); for (const t of [-1, 1]) { f.platte(ort(t * B / 2, m, 0), v.map(q => -q * t), .04, Hh, grau); const [x, , z] = ort(t * .62, 0, -.05); f.rohr(x, z, -.2, m + Hh / 2 + .05, .03, grau); }
    return f.netz(stoff(c));
  }
  /** Zwischenwegweiser: weiße Tafel mit rotem Rand, Rad und Pfeil. Alle in der Nähe stecken zusammen in einem Netz. In spitzen Kehren drehen sich die beiden Tafeln voneinander weg, damit jeder nur seine sieht. */
  let zwStoff = null, zwNetz = null, zwListe = '';
  function zwischenBild() {
    return stoff(leinwand(5 * 128, 136, g => {
      g.fillStyle = '#9a9ea0'; g.fillRect(0, 0, 640, 136); for (let i = -2; i <= 2; i++) { const x = (i + 2) * 128; g.fillStyle = '#fff'; g.fillRect(x, 0, 128, 128); rahmen(g, x, 0, 128, 128, 12, 6); radbild(g, x + (i < -1 ? 78 : i > 1 ? 50 : 64), 94, 58, ROT, i < 0); g.strokeStyle = g.fillStyle = ROT; g.lineWidth = 13; g.lineJoin = 'miter'; g.save(); g.translate(x + 64, 0); if (i < 0) g.scale(-1, 1); const a = Math.abs(i); g.beginPath();
        if (!a) { g.moveTo(0, 66); g.lineTo(0, 34); g.stroke(); spitze(g, 0, 14, 0); } else if (a === 1) { g.moveTo(-16, 68); g.lineTo(-16, 50); g.lineTo(6, 32); g.stroke(); spitze(g, 22, 18, PI * .28); } else { g.moveTo(-34, 68); g.lineTo(-34, 36); g.lineTo(14, 36); g.stroke(); spitze(g, 38, 36, PI / 2); } g.restore(); }
    }));
  }
  function spitze(g, x, y, w) { g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(0, -3); g.lineTo(19, 26); g.lineTo(-19, 26); g.closePath(); g.fill(); g.restore(); }
  function zwischenBauen(l) {
    if (zwNetz) { szene.remove(zwNetz); zwNetz.geometry.dispose(); zwNetz = null; } if (!l.length) return; zwStoff ||= zwischenBild(); const f = formen(), grau = [.5, .02, .5, .02], G = .5;
    for (const p of l) { const y = H(p.x, p.z), [k0, a0, k1, a1] = p.r, d = wink((k1 - k0) / 100), stapel = Math.abs(d) < 2.5, weg = Math.sign(d) * Math.max(0, Math.min(.6, (1.45 - Math.abs(d)) / 2)); f.rohr(p.x, p.z, y, y + 2.82, .032, grau);
      [[k0, a0], [k1, a1]].forEach(([k, a], i) => { const w = k / 100 + (i ? weg : -weg), r = [Math.cos(w), 0, Math.sin(w)], v = [-Math.sin(w), 0, Math.cos(w)], ort = s => [p.x + v[0] * s, y + 2.52 - (stapel ? i * (G + .03) : 0), p.z + v[2] * s]; f.platte(ort(.05), r, G, G, [(a + 2) / 5, 8 / 136, (a + 3) / 5, 1]); f.platte(ort(.035), r.map(q => -q), G, G, grau); }); } // v zeigt dem Ankommenden entgegen
    zwNetz = f.netz(zwStoff); szene.add(zwNetz);
  }
  const gebaut = new Map(), weg = m => { szene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); };
  function schilderSetzen(x, z) {
    const nah = [], zw = []; for (const p of pfosten) { const d = Math.hypot(p.x - x, p.z - z); if (d > 150) continue; const T = kachelBei(p.x, p.z); if (!T || !T.fertig) continue; if (p.art === 1) d < 110 && zw.push(p); else nah.push([d, p]); }
    nah.sort((a, b) => a[0] - b[0]); const soll = nah.filter(([d, p]) => d < (p.art === 2 ? 70 : 125)).slice(0, FERN ? 5 : 8).map(e => e[1]); let neu = 0;
    for (const [p, m] of gebaut) if (!soll.includes(p) && !nah.some(e => e[1] === p && e[0] < 145 && gebaut.size <= 9)) { weg(m); gebaut.delete(p); }
    for (const p of soll) if (!gebaut.has(p) && !neu++) { const m = p.art === 2 ? tafel(p) : pfeilwegweiser(p); m.position.set(p.x, H(p.x, p.z), p.z); szene.add(m); gebaut.set(p, m); } // höchstens einer je Aufruf, sonst ruckelt es
    const s = zw.map(p => p.x).join(); if (s !== zwListe) { zwListe = s; zwischenBauen(zw); } return neu;
  }

  // ---------- Karten
  /** Netz und gewählte Route in Weltkoordinaten; mal = Bildpunkte je Meter, feld = sichtbarer Ausschnitt */
  function malen(g, mal, [x0, z0, x1, z1], duenn = 1) {
    const da = ({ k }) => k[0] < x1 && k[2] > x0 && k[1] < z1 && k[3] > z0, R = fahrt ? fahrt.route : wahl; g.lineJoin = g.lineCap = 'round';
    if (an) { const l = netz.filter(da); g.globalAlpha = R ? .45 : .85; g.strokeStyle = '#fff'; g.lineWidth = 5.4 * duenn / mal; for (const e of l) if (e.art > 3) g.stroke(e.w); g.strokeStyle = ROT; for (const e of l) { g.lineWidth = (e.art > 3 ? 3.2 : 1.7) * duenn / mal; g.stroke(e.w); } }
    if (R) { g.globalAlpha = 1; for (const [f, w] of [['#fff', 9], [R.farbe, 6]]) { g.strokeStyle = f; g.lineWidth = w * duenn / mal; for (const t of R.teile) if (da(t.bild)) g.stroke(t.bild.w); } } g.globalAlpha = 1;
  }
  function minikarte(g, x, z) { if (!an && !fahrt && !wahl) return; const m = g.getTransform(), s = Math.hypot(m.a, m.b); malen(g, s, [x - 170, z - 170, x + 170, z + 170], 2); if (!an) return; g.save(); for (const q of knoten) if (Math.hypot(q.x - x, q.z - z) < 170) { const u = m.a * q.x + m.c * q.z + m.e, v = m.b * q.x + m.d * q.z + m.f; g.setTransform(1, 0, 0, 1, 0, 0); marke(g, u, v, 19, q.nr); } g.restore(); }
  function marke(g, u, v, r, nr) { g.fillStyle = ROT; g.strokeStyle = '#fff'; g.lineWidth = r * .2; g.beginPath(); g.arc(u, v, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${r * 1.15}px ${SCHRIFT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, u, v + r * .08); g.textBaseline = 'alphabetic'; }
  /** Auf dem Stadtplan; k rechnet Weltpunkte in Bildpunkte um. Erst die Linien unter die Schrift, am Ende die Knotennummern. */
  function stadtplan(g, k, mal, W, Hh, oben) {
    if (oben) { if (an) for (const q of mal > .07 ? [...knoten, ...aussen] : knoten) { const [u, v] = k(q.x, q.z); if (u > -20 && v > -20 && u < W + 20 && v < Hh + 20) marke(g, u, v, mal > .12 ? 12 : 9, q.nr); } return; }
    const [u, v] = k(0, 0); g.save(); g.translate(u, v); g.scale(mal, mal); malen(g, mal, [-u / mal, -v / mal, (W - u) / mal, (Hh - v) / mal]); g.restore();
  }

  // ---------- Eine Themenroute abfahren
  /** Nächster Punkt eines Zugs, wahlweise nur bis 70 m um den Streckenmeter um; Sprünge kosten dann etwas, sonst wechselt man in Kehren auf das Stück gegenüber */
  function lot(t, x, z, um = null, weite = 70) {
    let best = { d: 1e9 }, g = 1e9; const a = um == null ? 0 : um - weite, b = um == null ? 1e9 : um + weite; for (let i = 1; i < t.p.length; i++) { if (t.s[i] < a || t.s[i - 1] > b) continue; const [ax, az] = t.p[i - 1], ux = t.p[i][0] - ax, uz = t.p[i][1] - az, f = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), px = ax + ux * f, pz = az + uz * f, d = Math.hypot(x - px, z - pz), s = t.s[i - 1] + (t.s[i] - t.s[i - 1]) * f, w = d + (um == null ? 0 : Math.abs(s - um) * .25); if (w < g) { g = w; best = { d, x: px, z: pz, s, kurs: Math.atan2(ux, -uz) }; } } return best;
  }
  const finden = n => routen.find(r => r.name === n || r.kurz === n);
  /** Start am nächsten Punkt der Route; wer schon auf ihr steht, fährt von dort los. Liefert false, wenn es die Route nicht gibt. */
  function fahren(name) {
    const route = finden(name); if (!route || !spiel) return false; const { R } = spiel; let best = null;
    for (const t of route.teile) { let q = lot(t, R.x, R.z); if (spiel.vonGrenze(q.x, q.z) > 200) { q = { d: 1e9 }; t.p.forEach(([x, z], i) => { const d = Math.hypot(x - R.x, z - R.z); if (d < q.d && spiel.vonGrenze(x, z) < 200) q = lot(t, x, z, t.s[i], 1), q.d = d; }); } if (q.d < 1e9 && (!best || q.d < best.q.d)) best = { t, q }; } if (!best) return false;
    const { t, q } = best, hin = q.d > 25; fahrt = { route, t, s: q.s, r: q.s < t.lang / 2 ? 1 : -1, neu: true, hin, zurueck: 0, abseits: false }; if (!hin && Math.abs(Math.cos(q.kurs - R.kurs)) > .3) fahrt.r = Math.cos(q.kurs - R.kurs) > 0 ? 1 : -1;
    wahl = route; if ($('rn-wahl')) $('rn-wahl').value = route.name; if (hin) spiel.reisen(q.x, q.z); else spiel.planZu(); if (!spiel.unterwegs()) spiel.los(); spiel.melde(route.name); knopf(); return true;
  }
  function beenden() { fahrt = null; $('rn-fahrt').hidden = true; knopf(); }
  const RICHTUNG = w => { const a = Math.abs(w), s = w > 0 ? 'rechts' : 'links'; return a < 1.05 ? 'halb ' + s : a < 2.2 ? s : 'scharf ' + s; }, meter = d => d < 950 ? Math.max(10, Math.round(d / 10) * 10) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  /** Laufend: wo auf der Route, was kommt als Nächstes? */
  function fuehren() {
    if (!fahrt) return; const { R } = spiel, F = fahrt, t = F.t; if (spiel.reist()) return;
    if (F.neu) { F.neu = false; const q = lot(t, R.x, R.z, F.s); if (q.d < 1e9) { F.s = q.s; if (F.hin) spiel.stellen(R.x, R.z, F.r > 0 ? q.kurs : wink(q.kurs + PI), R.y); } $('rn-fahrt').hidden = false; $('rn-fahrt').style.borderColor = F.route.farbe; $('rn-name').textContent = F.route.name; }
    let q = lot(t, R.x, R.z, F.s); if (q.d > 25) { const w = lot(t, R.x, R.z); if (w.d < Math.min(20, q.d - 5) || q.d > 1e8) q = w; }
    F.abseits = q.d > (F.abseits ? 18 : 30); if (F.abseits) { q = lot(t, R.x, R.z); const k = Math.atan2(q.x - R.x, -(q.z - R.z)); return tafelText(wink(k - R.kurs), 'Zurück zur Route', meter(q.d) + ' entfernt'); }
    const ds = (q.s - F.s) * F.r; F.s = q.s; if (Math.abs(ds) < 8) { F.zurueck = Math.max(0, F.zurueck - ds); if (F.zurueck > 25) { F.r *= -1; F.zurueck = 0; } } // wer umkehrt, wird in die andere Richtung geführt
    const rest = F.r > 0 ? t.lang - F.s : F.s; if (rest < 12) { spiel.melde(F.route.name + ': Ende der Strecke'); return beenden(); }
    let naechste = null; for (const [s, w] of t.ab) { const d = (s - F.s) * F.r; if (d > 2 && (!naechste || d < naechste[0])) naechste = [d, w * F.r]; }
    const noch = `noch ${km(rest)}`; if (!naechste || naechste[0] > 400) tafelText(0, naechste ? `${meter(naechste[0])} dem Weg folgen` : 'Dem Weg folgen', noch); else tafelText(naechste[1], naechste[0] < 18 ? 'Jetzt ' + RICHTUNG(naechste[1]) : `In ${meter(naechste[0])} ${RICHTUNG(naechste[1])}`, noch);
  }
  let text = ''; function tafelText(w, a, b) { const s = Math.round(w * 10) + a + b; if (s === text) return; text = s; $('rn-pfeil').style.transform = `rotate(${w}rad)`; $('rn-was').textContent = a; $('rn-rest').textContent = b; }

  // ---------- Bedienung im Stadtplan und Anzeige beim Fahren
  function bedienung() {
    const st = document.createElement('style'); st.textContent = `#rn{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 78px);display:flex;flex-wrap:wrap;gap:6px}#rn>*{box-shadow:0 1px 6px #0005}#rn-an[aria-pressed=true]{background:${ROT};color:#fff}#rn-wahl{font:inherit;font-weight:600;color:var(--tinte);font-size:16px;height:44px;max-width:min(300px,100%);border:0;border-left:8px solid #8fa3b8;border-radius:8px;padding:2px 6px 0 8px;background:#fff}#rn-wahl:focus-visible{outline:3px solid var(--gelb);outline-offset:2px}#rn-los{background:var(--gelb)}@media(max-width:700px){#rn-wahl{order:-1;flex:0 1 100%}}
#rn-fahrt{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:#fff;border-left:8px solid;border-radius:10px;padding:6px 6px 5px 12px;max-width:calc(100vw - 24px);line-height:1.2;box-shadow:0 1px 8px #0005}#rn-pfeil{flex:none;width:34px;height:34px;transition:transform .25s}#rn-was{font-weight:800;font-size:18px;white-space:nowrap}#rn-fahrt small{font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rn-aus{background:#e6ebf1}
body.tippen #rn-fahrt{bottom:182px}@media(max-height:520px){body.tippen #rn-fahrt{bottom:80px;padding:2px 4px 2px 10px}body.tippen #rn-fahrt small{font-size:13px}}`; document.head.append(st);
    const e = (art, id, t) => { const q = document.createElement(art); q.id = id; if (t) q.textContent = t; return q; }, k = e('div', 'rn'), b = e('button', 'rn-an', 'Radnetz'), w = e('select', 'rn-wahl'), l = e('button', 'rn-los', 'Route fahren'); w.setAttribute('aria-label', 'Themenroute hervorheben');
    w.append(new Option('Themenroute wählen', ''), ...routen.map(r => new Option(`${r.name} (${Math.round(r.km)} km)`, r.name))); k.append(b, w, l); $('flaeche').append(k);
    b.onclick = () => zeigen(!an); w.onchange = () => { waehlen(w.value || null); w.blur(); }; l.onclick = () => fahrt && fahrt.route === wahl ? beenden() : wahl && fahren(wahl.name); w.addEventListener('keydown', q => q.stopPropagation());
    const f = e('div', 'rn-fahrt'); f.hidden = true; f.innerHTML = `<svg id="rn-pfeil" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 2 30 17h-8v15h-10V17H4z" fill="${ROT}"/></svg><div><div id="rn-was"></div><small><span id="rn-rest"></span> · <span id="rn-name"></span></small></div>`; const x = e('button', 'rn-aus', 'Ende'); x.onclick = beenden; f.append(x); $('hud').append(f); knopf();
  }
  function knopf() { if (!$('rn')) return; $('rn-an').setAttribute('aria-pressed', an); $('rn-los').hidden = !wahl; $('rn-los').textContent = fahrt && fahrt.route === wahl ? 'Führung beenden' : 'Route fahren'; $('rn-wahl').style.borderColor = wahl ? wahl.farbe : '#8fa3b8'; if (spiel && spiel.planOffen()) spiel.planZeichnen(); }
  function zeigen(neu = true) { an = !!neu; merk.setz('radnetz', an ? 'an' : 'aus'); knopf(); return an; }
  /** Route auf den Karten hervorheben, auf dem Stadtplan so, dass sie ganz zu sehen ist */
  function waehlen(name) {
    wahl = name ? finden(name) || null : null; if (fahrt && fahrt.route !== wahl) beenden(); if ($('rn-wahl')) $('rn-wahl').value = wahl ? wahl.name : ''; const G = $('gross');
    if (wahl && spiel && G.clientWidth) { const k = [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...wahl.teile.map(t => t.bild.k[i]))), P = spiel.plan; P.x = (k[0] + k[2]) / 2; P.z = (k[1] + k[3]) / 2; P.s = Math.min(1, (G.clientWidth - 50) / (k[2] - k[0]), (G.clientHeight - 130) / (k[3] - k[1])); P.z += 35 / P.s; } knopf(); return !!wahl;
  }
  const anbinden = s => { spiel = s; };
  const api = {
    laden, geladen, anbinden, inKachel, verdeckt, schilderSetzen, minikarte, stadtplan, fuehren, fahren, beenden, zeigen, waehlen, set karte(k) { karte = k; }, get an() { return an; }, get fahrt() { return fahrt; }, get wahl() { return wahl && wahl.name; },
    get routen() { return routen.map(({ name, kurz, farbe, km }) => ({ name, kurz, farbe, km })); }, get knoten() { return knoten; }, get pfosten() { return pfosten; }, get gebaut() { return gebaut; }, get ziele() { return [...new Map(knoten.map(k => [k.nr, { n: 'Knotenpunkt ' + k.nr, x: k.x, z: k.z, i: 'Radverkehrsnetz' + (k.name ? ', ' + k.name : '') }])).values()]; }
  };
  return api;
})();
