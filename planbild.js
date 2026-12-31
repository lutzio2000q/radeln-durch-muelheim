'use strict';
// Luftbilder im Stadtplan: heute und sieben alte Jahrgänge bis 1926, als Kacheln unter Namen und Zeichen. Geladen wird nur, was gerade zu sehen ist, und erst nach dem Antippen.
// Dazu zwei uralte Landkarten 1:25 000: die Neuaufnahme (Blatt Mülheim 1892 aufgenommen) und die Uraufnahme (Nachbarblatt Essen 1843, Rheinland ab 1842, daher „um 1843“).
// Quellen: Luftbilder Regionalverband Ruhr, geodaten.metropoleruhr.de, Datenlizenz Deutschland Namensnennung 2.0; Landkarten Geobasis NRW, www.wms.nrw.de, Datenlizenz Deutschland Zero 2.0
const Planbild = (() => {
  const $ = id => document.getElementById(id), DIENST = 'https://geodaten.metropoleruhr.de/', LAND = 'https://www.wms.nrw.de/geobasis/', E0 = 355707, N0 = 5700086, KLEIN = 250, GROSS = 8000, PIXEL = 512, ZUGLEICH = FERN ? 4 : 6, VORRAT = FERN ? 70 : 160;
  const JAHRE = [{ t: 'Karte' }, ...Luftbild.JAHRE.slice(1), { t: '1892', d: 'wms_nw_neuaufnahme', e: 'nw_neuaufnahme', karte: 'Landkarte von 1892 (Preußische Neuaufnahme)' }, { t: 'um 1843', d: 'wms_nw_uraufnahme', e: 'nw_uraufnahme_rw', karte: 'Landkarte um 1843 (Preußische Uraufnahme)' }];
  const punkte = J => J.karte ? 640 : PIXEL, bilder = new Map(); let jahr = 0, laeuft = 0, takt = 0, fehler = 0, warte = [], neu = () => {}, bald = 0;
  const name = (e, s, i, j) => e + '|' + s + ',' + i + ',' + j, nochmal = () => { if (!bald) bald = requestAnimationFrame(() => { bald = 0; if (!$('plan').hidden) neu(); }); };
  function holen([, J, s, i, j]) {
    const k = name(J.e, s, i, j), x = E0 + i * s, y = N0 - j * s, b = new Image(), v = { zuletzt: takt }, px = punkte(J); bilder.set(k, v); laeuft++; if (!J.karte) b.crossOrigin = 'anonymous'; b.referrerPolicy = 'no-referrer';
    b.onload = () => { laeuft--; fehler = 0; v.b = b; weiter(); if (J === JAHRE[jahr]) nochmal(); };
    b.onerror = () => { laeuft--; v.weg = true; setTimeout(() => bilder.delete(k), 8000); if (++fehler === 6 && jahr) { waehlen(0); $('p-quelle').textContent = `Die ${J.karte ? 'alten Karten' : 'Luftbilder'} sind gerade nicht erreichbar`; $('p-quelle').hidden = false; } weiter(); };
    b.src = `${J.karte ? LAND : DIENST}${J.d}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${J.e}&STYLES=&SRS=EPSG:25832&BBOX=${x},${y - s},${x + s},${y}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
  }
  function weiter() { while (laeuft < ZUGLEICH && warte.length) { const w = warte.shift(); if (!bilder.has(name(w[1].e, w[2], w[3], w[4]))) holen(w); } }
  /** Unter den Plan: mitte = { x, z, s Bildpunkte je Meter }, W und Hh Größe in Bildpunkten, d Dichte des Bildschirms */
  function malen(g, mitte, W, Hh, d) {
    if (!jahr) { warte = []; return false; } takt++; const J = JAHRE[jahr], s0 = mitte.s, X0 = mitte.x - W / 2 / s0, Z0 = mitte.z - Hh / 2 / s0, X1 = X0 + W / s0, Z1 = Z0 + Hh / s0; let s = J.karte ? KLEIN * 2 : KLEIN; while (s < GROSS && punkte(J) / s > s0 * Math.min(d, 1.5) * 1.35) s *= 2;
    g.fillStyle = J.karte ? '#e6dfcd' : '#8d9488'; g.fillRect(0, 0, W, Hh); warte = []; for (let t = GROSS; t >= s; t /= 2) for (let i = Math.floor(X0 / t); i * t < X1; i++) for (let j = Math.floor(Z0 / t); j * t < Z1; j++) { // erst grob, dann fein darüber
      const v = bilder.get(name(J.e, t, i, j)); if (v) { v.zuletzt = takt; if (v.b) { const x = Math.floor((i * t - X0) * s0 * d) / d, y = Math.floor((j * t - Z0) * s0 * d) / d, b = Math.ceil(((i + 1) * t - X0) * s0 * d) / d, c = Math.ceil(((j + 1) * t - Z0) * s0 * d) / d; g.drawImage(v.b, x, y, b - x, c - y); } } else if (t === s || t === Math.min(GROSS, s * 4)) warte.push([(t === s ? 1e6 : 0) + Math.hypot((i + .5) * t - mitte.x, (j + .5) * t - mitte.z), J, t, i, j]); }
    warte.sort((a, b) => a[0] - b[0]); weiter(); if (bilder.size > VORRAT) for (const [k, v] of [...bilder].filter(([, v]) => v.b && v.zuletzt < takt).sort((a, b) => a[1].zuletzt - b[1].zuletzt).slice(0, bilder.size - VORRAT)) bilder.delete(k); return true;
  }
  function waehlen(n) { jahr = n; fehler = 0; const l = $('p-jahre'); [...l.children].forEach((b, i) => { b.classList.toggle('an', i === n); b.setAttribute('aria-pressed', i === n); }); l.children[n].scrollIntoView({ block: 'nearest', inline: 'center' }); $('p-quelle').hidden = !n; $('p-quelle').textContent = JAHRE[n].karte ? JAHRE[n].karte + ', Geobasis NRW, dl-de/zero-2-0' : 'Luftbild ' + (n === 1 ? '' : JAHRE[n].t + ' ') + '© Regionalverband Ruhr, dl-de/by-2-0'; neu(); }
  function bereit(zeichnen) { neu = zeichnen; const l = $('p-jahre'); JAHRE.forEach((J, i) => { const b = document.createElement('button'); b.textContent = J.t; b.onclick = () => { waehlen(i); b.blur(); }; if (!i) b.className = 'an'; b.setAttribute('aria-pressed', !i); l.append(b); }); }
  return { malen, bereit, waehlen, get jahr() { return jahr; }, /** Nur Karte und heutiges Bild zeigen die heutigen Radrouten und Büdchen */ get frueher() { return jahr > 1; }, /** Auf den Landkarten stehen alte Namen, heutige Straßennamen würden sie verdecken */ get landkarte() { return !!JAHRE[jahr].karte; }, get offen() { return laeuft + warte.length; } };
})();
