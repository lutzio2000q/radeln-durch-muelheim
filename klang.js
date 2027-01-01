'use strict';
// Geräusche. Alles entsteht im Browser aus Rauschen und Tönen, es gibt keine Tondateien: Wind, Reifen, Freilauf, Kette, Regen, Vögel, Wasser, ferner Verkehr, Klingel.
const Klang = (() => {
  let platschB = null, GESAMT = 1.7 * (+merk.lies('radlaut') || 1); let ac = null, summe, hall, aus = merk.lies('radton') === 'aus', laeufer = {}, naechsterRuf = 0, umwelt = { gruen: 0, wasser: 0, strasse: 0, haeuser: 0 }, pause = false;
  const zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0];
  /** Tonpuffer füllen und auf gleiche mittlere Stärke bringen, damit die Regler vergleichbar sind */
  const puffer = (sek, f, staerke = .2) => { const n = sek * ac.sampleRate | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); f(d, ac.sampleRate); let s = 0; for (const v of d) s += v * v; const k = staerke / Math.sqrt(s / n || 1); for (let i = 0; i < n; i++) d[i] *= k; return b; };
  /** Ende und Anfang ineinander blenden, damit die Schleife nicht knackt */
  const nahtlos = (d, k) => { for (let i = 0; i < k; i++) { const f = i / k; d[i] = d[i] * Math.sqrt(f) + d[d.length - k + i] * Math.sqrt(1 - f); } return d.length - k; };
  const filter = (art, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = art; b.frequency.value = f; b.Q.value = q; return b; };
  function schleife(name, buf, ...f) {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf.b || buf; s.loop = true; if (buf.ende) s.loopEnd = buf.ende / ac.sampleRate; g.gain.value = 0; let k = s; for (const x of f) k = k.connect(x); k.connect(g).connect(summe); s.start(0, Math.random() * s.buffer.duration * .9); laeufer[name] = { s, f, g: g.gain, a: g };
  }
  function bauen() {
    const presse = ac.createDynamicsCompressor(); presse.threshold.value = -16; presse.ratio.value = 5; summe = ac.createGain(); summe.gain.value = aus ? 0 : GESAMT; const tief = filter('highpass', 75); summe.connect(tief).connect(presse).connect(ac.destination);
    const sr = ac.sampleRate; let ende;
    const weiss = { b: puffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ende = nahtlos(d, 4000); }) }; weiss.ende = ende;
    const braun = { b: puffer(5, d => { let v = 0; for (let i = 0; i < d.length; i++) { v = v * .996 + (Math.random() * 2 - 1) * .06; d[i] = v; } ende = nahtlos(d, 20000); }) }; braun.ende = ende;
    // Kies und Laub: viele einzelne Knackser
    const kies = puffer(3, d => { for (let n = 0; n < 1500; n++) { const o = Math.random() * d.length | 0, l = zz(.0006, .006) * sr, a = zz(.05, 1) ** 3, f = zz(900, 5200) / sr * 6.283; for (let i = 0; i < l * 4; i++) d[(o + i) % d.length] += a * Math.exp(-i / l) * Math.sin(i * f + n) * .8; } });
    const blasen = puffer(4, d => { for (let n = 0; n < 420; n++) { const o = Math.random() * d.length | 0, f = zz(420, 1700), l = zz(.012, .045), a = zz(.1, 1) ** 2.2 * .5; let w = 0; for (let i = 0; i < l * sr * 3; i++) { w += f * (1 + i / (l * sr) * .18) / sr * 6.283; d[(o + i) % d.length] += a * Math.min(1, i / 40) * Math.exp(-i / (l * sr)) * Math.sin(w); } } });
    // Pflasterfugen: ein Meter Fahrt je Durchlauf bei 1 m/s, sechs Meter lang
    const fugen = puffer(6, d => { for (let m = 0; m < 6; m += zz(.10, .15)) { const o = m * sr | 0, a = zz(.35, 1), f = zz(85, 190); for (let i = 0; i < sr * .06; i++) d[(o + i) % d.length] += a * Math.exp(-i / (sr * .011)) * (Math.sin(i / sr * 6.283 * f) + (Math.random() - .5) * .5); } });
    const klacken = (jeM, schaerfe) => puffer(2, d => { const n = Math.round(jeM * 2); for (let k = 0; k < n; k++) { const o = k * d.length / n | 0, a = k % 2 ? 1 : .8; for (let i = 0; i < sr * .01; i++) d[(o + i) % d.length] += a * Math.exp(-i / (sr * schaerfe)) * (Math.random() * 2 - 1); } });
    schleife('wind', braun, filter('bandpass', 420, .5)); schleife('ohr', weiss, filter('bandpass', 900, .6)); schleife('reifen', weiss, filter('bandpass', 700, .9), filter('lowpass', 2600));
    schleife('kies', kies, filter('highpass', 500), filter('lowpass', 6500)); schleife('gras', weiss, filter('bandpass', 2600, .5)); schleife('fugen', fugen, filter('lowpass', 900));
    schleife('freilauf', klacken(11, .0011), filter('bandpass', 3900, 1.6)); schleife('kette', klacken(5, .002), filter('bandpass', 2300, 1.2)); schleife('bremse', weiss, filter('bandpass', 1900, 5));
    schleife('regen', weiss, filter('highpass', 1400), filter('lowpass', 9000)); schleife('tropfen', kies, filter('highpass', 1800)); schleife('wasser', braun, filter('bandpass', 520, .6)); schleife('auto', braun, filter('bandpass', 240, .6)); schleife('auto2', weiss, filter('bandpass', 900, .5)); schleife('zug', braun, filter('bandpass', 330, .5)); for (const n of ['auto', 'auto2']) if (ac.createStereoPanner) { const L = laeufer[n], p = L.p = ac.createStereoPanner(); L.a.disconnect(); L.a.connect(p).connect(summe); } schleife('ferne', braun, filter('bandpass', 170, .5)); schleife('motor', klacken(17, .012), filter('lowpass', 210)); schleife('diesel', puffer(1, d => { for (let k = 0; k < 26; k++) { const o = k / 26 * sr | 0, a = [1, .8, .93, .76][k % 4]; for (let i = 0; i < sr * .034; i++) d[(o + i) % d.length] += a * Math.exp(-i / (sr * .008)) * (Math.sin(i / sr * 6.283 * 68) + .55 * Math.sin(i / sr * 6.283 * 139) + (Math.random() - .5) * .3); } }), filter('lowpass', 680)); schleife('schraube', braun, filter('bandpass', 380, .7)); schleife('antrieb', puffer(1, d => { for (let i = 0; i < d.length; i++) { const p = i / d.length * 6.283; d[i] = Math.sin(p * 110) + .5 * Math.sin(p * 220) + .35 * Math.sin(p * 331) + .2 * Math.sin(p * 552); } }), filter('lowpass', 1500)); schleife('brenner', weiss, filter('bandpass', 620, .5)); schleife('wehr', weiss, filter('bandpass', 620, .35), filter('lowpass', 2600)); schleife('bach', blasen, filter('highpass', 380), filter('lowpass', 3200)); schleife('laub', weiss, filter('bandpass', 3300, .4));
    schleife('grillen', puffer(2, d => { for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) { const o = (k / 3 + j * .034 + (k & 1) * .02) * sr | 0; for (let i = 0; i < sr * .022; i++) d[(o + i) % d.length] += Math.sin(i / (sr * .022) * Math.PI) * Math.sin(i / sr * 6.283 * 4350) * .6; } }));
    hall = ac.createConvolver(); { const n = 1.1 * sr | 0, b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * .16)); } hall.buffer = b; } const hg = ac.createGain(); hg.gain.value = .22; hall.connect(hg).connect(summe);
  }
  /** Muss aus einem Tastendruck oder Tippen heraus geschehen, vorher erlauben Browser keinen Ton */
  function wecken() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bauen(); } if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch { ac = null; } return !!ac; }
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => { if (ac ? ac.state === 'suspended' : navigator.userActivation?.isActive) wecken(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  const stell = (n, v, t = .12) => laeufer[n].g.setTargetAtTime(v, ac.currentTime, t), dreh1 = (p, v, t = .08) => p.setTargetAtTime(v, ac.currentTime, t);

  // ---------- Einzelne Laute
  /** Ein Ton mit Tonhöhenverlauf: f = [[Zeit, Hz], …], laut = Spitze */
  function laut(ziel, t, f, dauer, spitze, art = 'sine', an = .012) { const o = ac.createOscillator(), g = ac.createGain(); o.type = art; f.forEach(([s, h], i) => o.frequency[i ? 'exponentialRampToValueAtTime' : 'setValueAtTime'](h, t + s)); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(spitze, t + an); g.gain.setValueAtTime(spitze, t + Math.max(an, dauer * .55)); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); o.connect(g).connect(ziel); o.start(t); o.stop(t + dauer + .02); }
  /** Platz in der Umgebung: Richtung und Entfernung; weit weg klingt leiser und dumpfer */
  function platz(weit, seite = zz(-1, 1)) { const g = ac.createGain(), f = filter('lowpass', 9000 / (1 + weit * .035)), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = seite * .85; g.gain.value = 1 / (1 + weit * .09); g.connect(f).connect(p).connect(summe); p.connect(hall); setTimeout(() => p.disconnect(), 9000); return g; }
  /** kurzes Rauschen, z. B. wenn ein Ball aufkommt */
  let kurz = null; function rausche(ziel, t, dauer, f, spitze) { kurz ||= puffer(.5, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); const s = ac.createBufferSource(), g = ac.createGain(), b = filter('bandpass', f, .8); s.buffer = kurz; g.gain.setValueAtTime(spitze * 4, t); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); s.connect(b).connect(g).connect(ziel); s.start(t, Math.random() * .2, dauer + .02); }
  /** Rufe ohne Worte: n Stimmen zwischen den Tonhöhen a und b, die hochgehen und wieder fallen */
  function rufe(z, t, n, a, b, k, l) { for (let i = 0; i < n; i++) { const f = zz(a, b), d = zz(k, l), s = t + zz(0, .35), v = filter('bandpass', zz(850, 1500), 1.6), w = filter('peaking', zz(2300, 2900), 2); w.gain.value = 8; v.connect(w).connect(z); laut(v, s, [[0, f * .85], [d * .25, f * zz(1.15, 1.45)], [d * .6, f * zz(1.05, 1.3)], [d, f * .75]], d, .17 / Math.sqrt(n), 'sawtooth', .05); } }
  /** Melodie: [Stufe, Schläge], Dauer eines Schlags, Grundton; dazu Begleitung [Ton, Schlag] je Takt */
  function lied(z, t, noten, schlag, grund, ton, bass = [], takt = 4) { const leiter = [0, 2, 4, 5, 7, 9, 11]; let s = 0; for (const [n, d] of noten) { const q = n - 1, o = Math.floor(q / 7), h = leiter[((q % 7) + 7) % 7] + o * 12; ton(grund * 2 ** (h / 12), t + s * schlag, d * schlag); s += d; } for (let b = 0; bass.length && b < s - .5; b += takt) for (const [f, k] of bass) if (b + k < s) laut(z, t + (b + k) * schlag, [[0, f], [.16, f]], .2, .05, 'triangle', .01); }
  const LAUTE = {
    meise(z, t) { const h = zz(.94, 1.08), n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { laut(z, t + i * .27, [[0, 4300 * h], [.1, 4200 * h]], .11, .05); laut(z, t + i * .27 + .13, [[0, 3350 * h], [.1, 3300 * h]], .12, .05); } },
    fink(z, t) { const h = zz(.95, 1.06); let s = 0; for (let i = 0; i < 11; i++) { laut(z, t + s, [[0, (5400 - i * 190) * h], [.05, (3700 - i * 130) * h]], .06, .045); s += .125 - i * .005; } laut(z, t + s, [[0, 2600 * h], [.07, 4700 * h], [.17, 2300 * h]], .19, .055); },
    amsel(z, t) { let s = 0; for (let i = 0, n = 4 + Math.random() * 4 | 0; i < n; i++) { const a = zz(1700, 2700), d = zz(.12, .3); laut(z, t + s, [[0, a], [d * .5, a * zz(.8, 1.3)], [d, a * zz(.85, 1.15)]], d, .06, 'sine', .03); s += d + zz(.01, .07); } for (let i = 0; i < 4; i++) laut(z, t + s + i * .045, [[0, zz(4200, 6200)], [.035, zz(3600, 5600)]], .04, .016); },
    spatz(z, t) { for (let i = 0, n = 2 + Math.random() * 5 | 0; i < n; i++) { const a = zz(3000, 4300), s = t + i * zz(.16, .24); laut(z, s, [[0, a], [.025, a * 1.35], [.08, a * .8]], .09, .035, 'triangle', .006); } },
    taube(z, t) { [[0, .28, 430], [.36, .62, 500], [1.05, .42, 455], [1.62, .22, 440], [1.9, .3, 425]].forEach(([s, d, f]) => { laut(z, t + s, [[0, f * .93], [d * .4, f], [d, f * .92]], d, .085, 'sine', .06); laut(z, t + s, [[0, f * 1.86], [d, f * 1.84]], d, .008, 'sine', .06); }); },
    kraehe(z, t) { const b = filter('bandpass', 1300, 1.4); b.connect(z); for (let i = 0, n = 2 + Math.random() * 2 | 0; i < n; i++) laut(b, t + i * .48, [[0, 560], [.08, 640], [.28, 470]], .3, .14, 'sawtooth', .025); },
    kauz(z, t) { laut(z, t, [[0, 790], [.25, 860], [.8, 760]], .85, .06, 'sine', .15); for (let i = 0; i < 5; i++) laut(z, t + 2.6 + i * .12, [[0, 800], [.09, 820]], .1, .04, 'sine', .03); laut(z, t + 3.25, [[0, 800], [.3, 880], [1.1, 740]], 1.15, .065, 'sine', .12); },
    ente(z, t) { const b = filter('bandpass', 1150, 1.8); b.connect(z); for (let i = 0, n = 2 + Math.random() * 5 | 0; i < n; i++) laut(b, t + i * .24, [[0, 270], [.04, 330], [.16, 235]], .17, .17 * (1 - i * .1), 'sawtooth', .012); },
    // Feuerwerk und Glocken, siehe feste.js: der Schall braucht seine Zeit
    // Festmusik: alte Volkslieder („O Tannenbaum“, „O du lieber Augustin“) und eine eigene Polka; Stufe der Tonleiter, Schläge
    glockenspiel(z, t) { lied(z, t, [[-3, .5], [1, .75], [1, .25], [1, 1], [2, .5], [3, .75], [3, .25], [3, 1.5], [3, .5], [2, .5], [3, .5], [4, 1], [0, 1], [2, 1], [1, 1.2]], .56, 698, (f, s, d) => { laut(z, s, [[0, f], [d, f]], d * 1.7, .07, 'sine', .004); laut(z, s, [[0, f * 4.02], [.1, f * 4]], .22, .022, 'sine', .003); }); },
    orgel(z, t) { lied(z, t, [[5, 1.5], [6, .5], [5, .5], [4, .5], [3, 1], [1, 1], [1, 1], [2, 1], [-3, 1], [-3, 1], [3, 1], [1, 1], [1, 1], [5, 1.5], [6, .5], [5, .5], [4, .5], [3, 1], [1, 1], [1, 1], [2, 1], [-3, 1], [-3, 1], [1, 2]], .3, 523, (f, s, d) => { for (const [k, a, art] of [[1, .035, 'square'], [2, .02, 'square'], [1.004, .02, 'triangle']]) laut(z, s, [[0, f * k], [d, f * k]], d * .92, a, art, .02); }, [[131, 0], [196, 1], [196, 2]], 3); },
    polka(z, t) { lied(z, t, [[1, .5], [3, .5], [5, 1], [5, .5], [6, .5], [5, 1], [4, .5], [4, .5], [4, 1], [3, .5], [3, .5], [3, 1], [1, .5], [3, .5], [5, 1], [5, .5], [6, .5], [5, 1], [4, .5], [3, .5], [2, .5], [2, .5], [1, 1.5]], .42, 466, (f, s, d) => { laut(z, s, [[0, f], [d, f]], d * .85, .05, 'sawtooth', .025); laut(z, s, [[0, f * 1.26], [d, f * 1.26]], d * .85, .02, 'sawtooth', .025); }, [[117, 0], [233, .5], [175, 1], [233, 1.5]], 2); if (Math.random() < .5) rufe(z, t + zz(1, 4), 7, 190, 420, .5, .9); },
    donner(z, t, weit) { // Krachen in der Nähe, sonst langes Rollen
      const k = (1 + weit * .09) * .5, nah = Math.max(0, 1 - weit / 160), dauer = 3.2 + Math.random() * 2.2, s = ac.createBufferSource(), f = filter('lowpass', 210 + nah * 500), g = ac.createGain(), n = 64, l = new Float32Array(n); kurz ||= puffer(.5, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
      let w = 0; for (let i = 0; i < n; i++) { const q = i / (n - 1); if (Math.random() < .28) w = .4 + Math.random() * .8; w *= .87; l[i] = (w + .25) * Math.min(1, q * (4 + nah * 60)) * (1 - q) ** 1.5 * 5 * k; } l[n - 1] = 0; s.buffer = kurz; s.loop = true; s.playbackRate.value = .35; g.gain.value = 0; g.gain.setValueCurveAtTime(l, t, dauer); s.connect(f).connect(g).connect(z); s.start(t, Math.random() * .3); s.stop(t + dauer + .1); f.frequency.setValueAtTime(210 + nah * 500, t); f.frequency.exponentialRampToValueAtTime(90, t + dauer);
      if (nah > .2) { rausche(z, t, .22, 1500, nah * 1.6); rausche(z, t + .09, .4, 600, nah * 1.4); } },
    knall(z, t, weit) { t += weit / 343; laut(z, t, [[0, 120], [.05, 62], [.5, 34]], .6, .9 + weit * .012, 'sine', .004); rausche(z, t, .32, 420, .35 + weit * .006); rausche(z, t + .05, .45, 180, .3 + weit * .005); for (let i = 0; i < 3; i++) rausche(z, t + .35 + i * zz(.15, .4), .4, 130, .10 + weit * .002); },
    knistern(z, t, weit) { t += weit / 343; laut(z, t, [[0, 130], [.4, 40]], .5, .6 + weit * .01, 'sine', .004); rausche(z, t, .25, 500, .25 + weit * .004); for (let i = 0; i < 26; i++) rausche(z, t + .7 + Math.random() * 1.3, .03, zz(2200, 5200), zz(.04, .16) * (1 + weit * .02)); },
    rakete(z, t) { laut(z, t, [[0, 900], [.5, 2300], [1.35, 3100]], 1.4, .05, 'sine', .15); rausche(z, t, .5, 2600, .05); },
    turmglocke(z, t) { const g = zz(.97, 1.03) * nehmen([196, 220, 261.6, 293.7]); [[.5, .5, 5.5], [1, .55, 4.2], [1.19, .35, 3.4], [1.5, .22, 2.6], [2, .4, 2.8], [2.51, .14, 1.6], [3.01, .12, 1.3], [4.1, .07, .8]].forEach(([f, a, d]) => laut(z, t, [[0, g * f], [d, g * f * .999]], d, a * .7, 'sine', .006)); rausche(z, t, .04, 1800, .1); },
    // echte Arten, siehe vogelwelt.js
    rotkehlchen(z, t) { let s = 0; for (let i = 0, n = 3 + Math.random() * 3 | 0; i < n; i++) { const a = zz(3200, 6800), k = 2 + Math.random() * 5 | 0, d = zz(.05, .16); for (let j = 0; j < k; j++) { const f = a * (1 - j * zz(.02, .07)); laut(z, t + s, [[0, f], [d * .5, f * zz(.86, 1.16)], [d, f * zz(.8, 1)]], d, .032, 'sine', .015); s += d * .92; } s += zz(.02, .12); } },
    blaumeise(z, t) { const h = zz(.96, 1.05); for (let i = 0; i < 2 + Math.random() * 2 | 0; i++) laut(z, t + i * .15, [[0, 7200 * h], [.1, 6800 * h]], .11, .035); for (let i = 0; i < 9; i++) laut(z, t + .45 + i * .058, [[0, 4700 * h], [.045, 4300 * h]], .05, .04, 'sine', .008); },
    singdrossel(z, t) { let s = 0; for (let m = 0, n = 2 + Math.random() * 2 | 0; m < n; m++) { const a = zz(2100, 3600), b = a * zz(.7, 1.4), c = a * zz(.75, 1.3), d = zz(.13, .24), k = 2 + Math.random() * 3 | 0; for (let i = 0; i < k; i++) { laut(z, t + s, [[0, a], [d * .45, b], [d, c]], d, .062, 'sine', .015); s += d + .09; } s += zz(.25, .45); } },
    zaunkoenig(z, t) { let s = 0; const satz = (n, a, b, d) => { for (let i = 0; i < n; i++) { laut(z, t + s, [[0, a], [d * .7, b]], d, .042, 'sine', .006); s += d; } }; satz(5, 5200, 4100, .1); satz(3, 6300, 4600, .13); satz(18, 5000, 4300, .042); satz(4, 4300, 6100, .11); satz(12, 4600, 3900, .05); },
    zilpzalp(z, t) { for (let i = 0, n = 6 + Math.random() * 6 | 0; i < n; i++) { const a = Math.random() < .5 ? 5300 : 4300; laut(z, t + i * .31, [[0, a * 1.3], [.035, a * .9], [.1, a]], .11, .04, 'sine', .006); } },
    moench(z, t) { let s = 0; for (let i = 0; i < 9; i++) { const a = zz(2800, 5200), d = zz(.05, .1); laut(z, t + s, [[0, a], [d, a * zz(.8, 1.25)]], d, .02, 'sine', .01); s += d; } for (let i = 0; i < 6; i++) { const a = [2500, 3100, 2300, 2900, 2100, 2700][i] * zz(.95, 1.06), d = zz(.13, .2); laut(z, t + s, [[0, a], [d * .5, a * 1.16], [d, a * .92]], d, .06, 'sine', .02); s += d + .015; } },
    star(z, t) { laut(z, t, [[0, 6400], [.55, 2600]], .6, .035, 'sine', .08); let s = .7; for (let i = 0; i < 16; i++) { laut(z, t + s, [[0, zz(2200, 5600)], [.03, zz(1800, 4600)]], .035, .02, 'triangle', .005); s += zz(.035, .08); } laut(z, t + s, [[0, 2100], [.2, 4300], [.45, 1900]], .48, .035, 'sine', .05); },
    gruenfink(z, t) { for (let i = 0; i < 12; i++) laut(z, t + i * .07, [[0, 3900], [.04, 3400]], .055, .034, 'sine', .008); const o = []; for (let i = 0; i < 26; i++) o.push([i * .022, i % 2 ? 4300 : 3300]); laut(z, t + 1.05, o, .58, .035, 'sine', .08); },
    stieglitz(z, t) { let s = 0; for (let i = 0; i < 4 + Math.random() * 6; i++) { const a = zz(4200, 6200); laut(z, t + s, [[0, a], [.03, a * 1.18], [.07, a * .84]], .075, .034, 'sine', .007); s += zz(.08, .15); } },
    gimpel(z, t) { for (const s of [0, .9 + Math.random() * .6]) laut(z, t + s, [[0, 2350], [.25, 2150]], .28, .045, 'sine', .05); },
    kleiber(z, t) { const n = 5 + Math.random() * 5 | 0; if (Math.random() < .5) for (let i = 0; i < n; i++) laut(z, t + i * .19, [[0, 1900], [.12, 3100]], .14, .055, 'sine', .02); else for (let i = 0; i < 3; i++) laut(z, t + i * .24, [[0, 2500], [.05, 3000], [.1, 2350]], .11, .06, 'triangle', .008); },
    buntspecht(z, t) { for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) laut(z, t + i * .75, [[0, 2300], [.015, 3900], [.05, 2500]], .06, .075, 'triangle', .004); },
    trommeln(z, t) { const f = zz(620, 900); for (let i = 0; i < 13; i++) { laut(z, t + i * .043, [[0, f], [.018, f * .7]], .035, .12 * Math.exp(-i * .1), 'triangle', .002); rausche(z, t + i * .043, .014, 1500, .03 * Math.exp(-i * .1)); } },
    gruenspecht(z, t) { for (let i = 0, n = 9 + Math.random() * 6 | 0; i < n; i++) { const a = 1750 - i * 45; laut(z, t + i * (.15 - i * .002), [[0, a * .85], [.04, a * 1.15], [.11, a * .8]], .12, .085 * (1 - i * .04), 'triangle', .01); } },
    bachstelze(z, t) { for (const s of [0, .13]) laut(z, t + s, [[0, 5600], [.035, 6900], [.08, 4300]], .09, .045, 'sine', .006); },
    tuerkentaube(z, t) { for (let k = 0; k < 3; k++) [[0, .22, 520], [.27, .42, 600], [.78, .24, 500]].forEach(([s, d, f]) => laut(z, t + k * 1.35 + s, [[0, f * .92], [d * .4, f], [d, f * .9]], d, .07, 'sine', .05)); },
    dohle(z, t) { for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) laut(z, t + i * .3, [[0, 1250], [.03, 1900], [.12, 1050]], .14, .065, 'triangle', .008); },
    elster(z, t) { const b = filter('bandpass', 2600, 1.3); b.connect(z); for (let i = 0, n = 6 + Math.random() * 7 | 0; i < n; i++) laut(b, t + i * .082, [[0, 1350], [.02, 1650], [.05, 1200]], .055, .13, 'sawtooth', .005); },
    haeher(z, t) { const b = filter('bandpass', 2300, 1.1); b.connect(z); for (const s of Math.random() < .5 ? [0] : [0, .55]) { for (const f of [710, 1130, 1490]) laut(b, t + s, [[0, f], [.08, f * 1.2], [.4, f * .88]], .42, .06, 'sawtooth', .03); rausche(b, t + s, .4, 2400, .05); } },
    kanada(z, t) { const b = filter('bandpass', 900, 1.5); b.connect(z); for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) laut(b, t + i * zz(.4, .6), [[0, 330], [.09, 370], [.13, 610], [.3, 500]], .32, .15, 'sawtooth', .02); },
    graugans(z, t) { const b = filter('bandpass', 1050, 1.4); b.connect(z); for (let i = 0; i < 3; i++) laut(b, t + i * .24, [[0, 420], [.05, 690], [.17, 430]], .19, .13 * (1 - i * .2), 'sawtooth', .015); },
    nilgans(z, t) { const b = filter('bandpass', 1300, 1.2); b.connect(z); for (let i = 0, n = 5 + Math.random() * 6 | 0; i < n; i++) laut(b, t + i * .16, [[0, 300], [.03, 390], [.1, 280]], .11, .13, 'sawtooth', .01); },
    blaesshuhn(z, t) { const h = zz(.95, 1.1); laut(z, t, [[0, 900 * h], [.02, 1350 * h], [.08, 980 * h]], .1, .08, 'triangle', .005); if (Math.random() < .3) laut(z, t + .7, [[0, 3600], [.03, 2900]], .035, .06, 'triangle', .003); },
    teichhuhn(z, t) { const b = filter('bandpass', 1500, 1.6); b.connect(z); laut(b, t, [[0, 620], [.06, 1250], [.3, 700]], .33, .13, 'sawtooth', .012); },
    reiher(z, t) { const b = filter('bandpass', 1050, 1.1); b.connect(z); laut(b, t, [[0, 420], [.06, 520], [.34, 330]], .37, .18, 'sawtooth', .02); rausche(b, t, .3, 1200, .06); },
    eisvogel(z, t) { for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) laut(z, t + i * .22, [[0, 7300], [.12, 6500]], .13, .05, 'sine', .012); },
    bussard(z, t) { laut(z, t, [[0, 2300], [.12, 2850], [.75, 1650]], .85, .06, 'triangle', .05); laut(z, t, [[0, 2320], [.12, 2880], [.75, 1670]], .85, .02, 'sawtooth', .05); },
    segler(z, t) { const o = []; for (let i = 0; i < 40; i++) o.push([i * .014, (i % 2 ? 5400 : 4500) - i * 18]); laut(z, t, o, .58, .04, 'triangle', .1); },
    schwalbe(z, t) { let s = 0; for (let i = 0; i < 9; i++) { const a = zz(3000, 5600); laut(z, t + s, [[0, a], [.03, a * 1.25], [.06, a * .85]], .065, .028, 'sine', .006); s += zz(.06, .12); } },
    kranich(z, t) { const b = filter('bandpass', 1000, 1); b.connect(z); for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) { const a = zz(560, 760), l = [[0, a * .8], [.06, a]], s = i * zz(.35, .7); for (let k = 1; k < 13; k++) l.push([.06 + k * .036, a * (k % 2 ? 1.07 : .97)]); laut(b, t + s, l, .56, .17, 'sawtooth', .03); laut(z, t + s, l, .56, .03, 'triangle', .03); } },
    miau(z, t) { const h = zz(.9, 1.2), d = zz(.45, .8), b = filter('bandpass', 1100, 2.2); b.frequency.setValueAtTime(800, t); b.frequency.linearRampToValueAtTime(2100 * h, t + d * .35); b.frequency.linearRampToValueAtTime(1000, t + d); b.connect(z); laut(b, t, [[0, 470 * h], [d * .3, 760 * h], [d * .6, 700 * h], [d, 430 * h]], d, .16, 'sawtooth', .06); laut(z, t, [[0, 470 * h], [d * .3, 760 * h], [d, 430 * h]], d, .025, 'sine', .06); },
    schaf(z, t) { const f = zz(260, 360), d = zz(.7, 1.1), b = filter('bandpass', 950, 1.3), l = [[0, f * .9]]; b.connect(z); for (let s = .06; s < d; s += .055) l.push([s, f * (Math.round(s / .055) % 2 ? 1.06 : .95) * (1 - s / d * .15)]); laut(b, t, l, d, .19, 'sawtooth', .05); },
    ziege(z, t) { const f = zz(380, 520), d = zz(.5, .9), b = filter('bandpass', 1500, 1.5), l = [[0, f * .9]]; b.connect(z); for (let s = .05; s < d; s += .042) l.push([s, f * (Math.round(s / .042) % 2 ? 1.12 : .9) * (1 - s / d * .2)]); laut(b, t, l, d, .17, 'sawtooth', .03); },
    huhn(z, t) { const b = filter('bandpass', 1300, 1.6); b.connect(z); let s = 0; const n = 2 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) { laut(b, t + s, [[0, 420], [.03, 640], [.08, 380]], .09, .11, 'sawtooth', .008); s += zz(.17, .34); } if (Math.random() < .5) laut(b, t + s, [[0, 480], [.12, 980], [.34, 520]], .36, .15, 'sawtooth', .03); },
    pute(z, t) { const b = filter('bandpass', 1000, 1.2); b.connect(z); for (let i = 0; i < 12; i++) laut(b, t + i * .062, [[0, 980 - i * 38], [.05, 520 - i * 14]], .058, .13, 'sawtooth', .006); },
    fuchs(z, t) { const b = filter('bandpass', 900, 1); b.connect(z); for (let i = 0; i < 3; i++) laut(b, t + i * .42, [[0, 520], [.06, 760], [.2, 400]], .22, .13, 'sawtooth', .015); },
    reh(z, t) { const b = filter('bandpass', 620, 1.1); b.connect(z); for (const s of [0, .9]) laut(b, t + s, [[0, 260], [.05, 380], [.24, 190]], .27, .2, 'sawtooth', .015); },
    schuss(z, t) { laut(z, t, [[0, 210], [.07, 75]], .1, .4, 'sine', .003); rausche(z, t, .03, 1400, .12); },
    prellen(z, t) { laut(z, t, [[0, 125], [.09, 62]], .13, .34, 'sine', .003); rausche(z, t, .02, 900, .06); },
    volley(z, t) { laut(z, t, [[0, 260], [.05, 135]], .08, .22, 'sine', .003); rausche(z, t, .03, 1100, .10); },
    tennis(z, t) { laut(z, t, [[0, 720], [.03, 390]], .07, .2, 'triangle', .002); rausche(z, t, .025, 2200, .10); },
    pingpong(z, t) { laut(z, t, [[0, 1500], [.012, 1180]], .035, .11, 'triangle', .001); },
    korb(z, t) { rausche(z, t, .22, 3200, .10); laut(z, t + .02, [[0, 420], [.05, 380]], .12, .05, 'triangle', .004); },
    brett(z, t) { laut(z, t, [[0, 300], [.06, 190]], .16, .24, 'triangle', .003); laut(z, t + .05, [[0, 830], [.1, 800]], .22, .03, 'sine', .004); },
    kasse(z, t) { laut(z, t, [[0, 1980]], .5, .06, 'sine', .003); laut(z, t + .09, [[0, 2640]], .7, .05, 'sine', .003); },
    tuete(z, t) { for (let i = 0; i < 6; i++) rausche(z, t + i * .07 + Math.random() * .04, .05, 3600 + Math.random() * 2400, .10); },
    pfiff(z, t) { const d = zz(.3, .7), l = [[0, 2350]]; for (let s = .02; s < d; s += .024) l.push([s, Math.round(s / .024) % 2 ? 2480 : 2300]); laut(z, t, l, d, .11, 'sine', .02); laut(z, t, l.map(([s, f]) => [s, f * 1.505]), d, .03, 'sine', .02); },
    jubel(z, t) { rufe(z, t, 6, 170, 330, .8, 1.5); }, jubelkind(z, t) { rufe(z, t, 6, 380, 620, .7, 1.4); },
    gong(z, t) { for (const [s, f] of [[0, 659], [.55, 523], [1.1, 587], [1.65, 392]]) { laut(z, t + s, [[0, f]], 1.5, .16, 'sine', .012); laut(z, t + s, [[0, f * 2.01]], .8, .05, 'sine', .01); } },
    kinder(z, t) { rufe(z, t, 1 + Math.random() * 2 | 0, 430, 720, .22, .5); },
    galopp(z, t) { for (const [s, a] of [[0, .8], [.10, 1], [.2, .75]]) { laut(z, t + s, [[0, 118 * zz(.92, 1.1)], [.05, 58]], .09, .24 * a, 'sine', .003); rausche(z, t + s, .035, 520, .075 * a); } },
    hufe(z, t) { for (const s of [0, .3]) { laut(z, t + s, [[0, 135], [.045, 72]], .075, .15, 'sine', .003); rausche(z, t + s, .03, 640, .05); } },
    schnauben(z, t) { for (let i = 0; i < 9; i++) rausche(z, t + i * .045, .055, 900 - i * 45, .10 * (1 - i * .08)); },
    pferd(z, t) { const f = zz(620, 760), d = zz(1.3, 1.8), b = filter('bandpass', 1500, 1.1), l = [[0, f * .8]]; b.connect(z); for (let s = .06; s < d; s += .062) l.push([s, f * (1.5 - s / d * 1.05) * (Math.round(s / .062) % 2 ? 1.10 : .93)]); laut(b, t, l, d, .15, 'sawtooth', .08); },
    kuh(z, t) { const f = zz(105, 140), d = zz(1.3, 2.1), b = filter('bandpass', 420, 1.1); b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(720, t + d * .45); b.frequency.linearRampToValueAtTime(380, t + d); b.connect(z); laut(b, t, [[0, f * .85], [d * .3, f * 1.12], [d * .75, f * 1.18], [d, f * .8]], d, .34, 'sawtooth', .14); },
    moewe(z, t) { for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) laut(z, t + i * .42, [[0, 1150], [.09, 1750], [.34, 1050]], .36, .045, 'triangle', .03); }
  };
  function rufen(was, weit, seite) { if (ac && !aus && ac.state === 'running') LAUTE[was](platz(weit, seite), ac.currentTime + .03, weit); }
  /** Schnurren: tiefe, schnelle Stöße, beim Ausatmen etwas leiser */
  function schnurren(dauer) {
    if (!ac || aus || ac.state !== 'running') return; const t = ac.currentTime + .3, o = ac.createOscillator(), w = ac.createGain(), g = ac.createGain(), f = filter('lowpass', 420), f2 = filter('peaking', 130, 1); f2.gain.value = 9; o.type = 'sawtooth'; o.frequency.setValueAtTime(25, t); g.gain.setValueAtTime(.0001, t); w.gain.value = 1;
    for (let s = 0, i = 0; s < dauer; s += .95, i++) { o.frequency.linearRampToValueAtTime(i % 2 ? 23 : 27, t + s + .2); g.gain.linearRampToValueAtTime(i % 2 ? .13 : .21, t + s + .25); g.gain.linearRampToValueAtTime(.05, t + s + .93); } g.gain.linearRampToValueAtTime(.0001, t + dauer); o.connect(f).connect(f2).connect(g).connect(summe); o.start(t); o.stop(t + dauer + .1);
  }
  function klingel(l) {
    if (!wecken()) return;
    for (const [t0, k] of [[0, 1], [.09, 1], [.18, 1], [.42, 1.0], [.51, 1], [.6, 1]]) for (const [f, a] of [[2350, .11], [3740, .05], [5900, .025]]) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.frequency.value = f * k; g.gain.setValueAtTime(Math.max(.0002, a * l), t); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(summe); g.connect(hall); o.start(t); o.stop(t + .5); }
  }

  // ---------- Was gibt es rundherum zu hören?
  function horchen(x, z) {
    let b = 0, h = 0, wasser = 90; for (const T of kacheln.values()) { if (!T.dinge || abstand(T, x, z) > 45) continue; for (let a = 0; a < 5; a++) { const L = T.dinge['b' + a]; if (L) for (let i = 0; i < L.length; i += 8) if (Math.abs(L[i] - x) < 45 && Math.abs(L[i + 2] - z) < 45) b++; } }
    for (const r of [4, 10, 18, 30, 45, 70]) for (let i = 0; i < 12; i++) { const u = untergrund(x + Math.cos(i * .5236) * r, z + Math.sin(i * .5236) * r); if (u === 'wasser') wasser = Math.min(wasser, r); if (u === 'haus' && r < 40) h++; }
    const s = naechsterWeg(x, z, w => w.k <= HAUPT, 160), auto = s && s.w.k === AUTOBAHN; umwelt = { gruen: Math.min(1, b / 34), wasser: Math.max(0, 1 - wasser / 80) ** 1.5, strasse: s ? (1 - s.d / 160) ** 1.6 * (auto ? 1.5 : .8) : 0, haeuser: Math.min(1, h / 22) };
  }
  function vogelruf(zeit) {
    const u = umwelt, l = []; if (zeit === 3) return zz(9, 25);
    if (zeit === 2) { if (u.gruen > .35 && Vogelwelt.ruftKauz()) l.push('kauz'); naechsterRuf = 0; if (l.length) rufen('kauz', zz(25, 70)); return zz(14, 40); }
    const art = Vogelwelt.stimme(u, zeit); if (art) { rufen(art, zz(6, 55)); return zz(.7, 3.2) / (.35 + u.gruen + u.wasser * .5 + u.haeuser * .3) / Vogelwelt.sang; }
    for (const [n, k] of [['meise', u.gruen * 3], ['fink', u.gruen * 3], ['amsel', (u.gruen * 2 + u.haeuser) * (zeit === 1 ? 3 : 1)], ['spatz', u.haeuser * 3 + .3], ['taube', .6 + u.haeuser], ['kraehe', .5], ['ente', u.wasser * 5], ['moewe', u.wasser * 2.5]]) for (let i = 0; i < k * 4; i++) l.push(n);
    rufen(nehmen(l), zz(6, 55)); return zz(.7, 3.2) / (.35 + u.gruen + u.wasser * .5 + u.haeuser * .3);
  }
  const BODEN = { asphalt: [.16, 0, 0, 0], platten: [.15, .07, 0, 0], stein: [.12, .20, 0, 0], kies: [.05, .03, .16, .03], wiese: [.0, .05, .05, .13] };
  let hoerZeit = 0;
  /** Jedes Bild: L = { x, z, v, gas, kraft, brems, steht, boden, zeit } oder null, wenn der Stadtplan offen ist */
  function bild(L) {
    if (!ac || ac.state !== 'running') return; const t = ac.currentTime, v = L ? Math.abs(L.v) : 0, f = laeufer; if (!L !== pause) { pause = !L; dreh1(summe.gain, aus ? 0 : pause ? .5 : GESAMT, .25); } if (!L) return;
    const [ra, rf, rk, rg] = BODEN[L.boden] || BODEN.asphalt, k = Math.min(1, v / 7), nass = L.zeit === 3 ? 1 : 0;
    stell('wind', .03 + Math.min(.6, v * v * .0034)); dreh1(f.wind.f[0].frequency, 260 + v * 42); stell('ohr', Math.min(.12, Math.max(0, v - 3) ** 2 * .0011)); dreh1(f.ohr.f[0].frequency, 700 + v * 60);
    stell('reifen', k * (ra + nass * .06)); dreh1(f.reifen.f[0].frequency, (nass ? 1500 : 480) + v * 45); stell('fugen', rf * Math.min(1, v / 3.5)); dreh1(f.fugen.s.playbackRate, Math.max(.2, v)); stell('kies', rk * Math.min(1, v / 5)); dreh1(f.kies.s.playbackRate, .45 + v * .16); stell('gras', rg * k);
    const rollt = v > .5 && !L.gas; stell('freilauf', rollt ? .11 : 0, .03); dreh1(f.freilauf.s.playbackRate, Math.max(.3, v), .05); stell('kette', L.gas && v > .3 ? (L.kraft ? .05 : .03) : 0, .05); dreh1(f.kette.s.playbackRate, Math.max(.4, v)); stell('bremse', L.brems && v > 1 ? .035 * Math.min(1, v / 5) : 0, .04);
    if (t > hoerZeit) {
      hoerZeit = t + .7; horchen(L.x, L.z); const u = umwelt, tag = L.zeit < 2; stell('regen', nass * .13, .6); stell('tropfen', nass * (.05 + u.gruen * .06), .6); stell('wasser', u.wasser * .34, .8); stell('ferne', u.strasse * (L.zeit === 2 ? .07 : .16), .8); stell('laub', u.gruen * .012, .8); stell('grillen', L.zeit === 2 ? .012 + u.gruen * .03 : L.zeit === 1 ? u.gruen * .012 : 0, .8);
      if (!naechsterRuf) naechsterRuf = t + (tag ? 1 : 5);
    }
    if (naechsterRuf && t > naechsterRuf) naechsterRuf = t + vogelruf(L.zeit);
  }
  /** Vorbeifahrende Autos (Stärke, Seite -1 bis 1) und Bahnen */
  function verkehr(l, seite, zug) { if (!ac || ac.state !== 'running') return; const n = Math.min(1, l); stell('auto', n * .30); stell('auto2', n * n * .10); stell('zug', Math.min(1, zug) * .32); for (const k of ['auto', 'auto2']) if (laeufer[k].p) dreh1(laeufer[k].p.pan, seite * .8); }
  /** Schiffsdiesel und Schraubenwasser, l = 0 bis 1 */
  function schiff(l) { if (!ac || ac.state !== 'running') return; stell('motor', l * .5, .3); stell('schraube', l * .22, .3); }
  /** Fahrmotoren und Rollen der Bahn, die man selbst fährt: v in m/s, l = Fahrstrom 0 bis 1 */
  function antrieb(v, l) { if (!ac || ac.state !== 'running') return; stell('antrieb', v > .2 ? .012 + l * .055 : 0, .12); dreh1(laeufer.antrieb.s.playbackRate, .35 + v * .13, .1); stell('schraube', Math.min(1, v / 20) * .3, .2); }
  /** Rauschen eines Wehrs */
  function rauschen(l) { if (!ac || ac.state !== 'running') return; stell('wehr', l * .3, .4); }
  /** Gasbrenner des Heißluftballons */
  function brenner(l) { if (!ac || ac.state !== 'running') return; stell('brenner', l * .5, .08); }
  function plaetschern(l) { if (!ac || ac.state !== 'running') return; stell('bach', l * .2, .4); }
  /** Ein Paddel taucht ein: kurzes, weiches Platschen */
  function platsch(l) { if (!ac || aus || ac.state !== 'running') return; const t = ac.currentTime + .01, q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); q.buffer = platschB ||= puffer(.6, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); q.playbackRate.value = zz(.8, 1.1); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(zz(900, 1300), t); f.frequency.exponentialRampToValueAtTime(330, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * l, t + .035); g.gain.exponentialRampToValueAtTime(.0004, t + .42); q.connect(f).connect(g).connect(summe); q.start(t); q.stop(t + .5); }
  /** Schlag der großen Trommel im Drachenboot, in s Sekunden */
  function trommel(s, l) { if (!ac || aus || ac.state !== 'running') return; const t = ac.currentTime + Math.max(.004, s); laut(summe, t, [[0, 128], [.09, 74], [.34, 58]], .36, .34 * l, 'sine', .004); laut(summe, t, [[0, 310], [.05, 170]], .07, .10 * l, 'triangle', .002); }
  /** Schiffshorn */
  function horn(weit) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit, 0), t = ac.currentTime + .05; for (const [f, a] of [[147, .13], [185, .10], [294, .04]]) laut(z, t, [[0, f * .97], [.12, f], [1.5, f]], 1.7, a, 'sawtooth', .07); }
  /** Ein wartendes Auto hupt kurz */
  function hupe(weit) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit, 0), t = ac.currentTime + .02; for (const s of [0, .26]) for (const f of [405, 510]) laut(z, t + s, [[0, f], [.16, f]], .2, .10, 'sawtooth', .01); }
  /** Martinshorn: zwei Töne im Wechsel, einer je Aufruf; k verschiebt die Tonhöhe beim Vorbeifahren */
  function martinshorn(weit, hoch, k = 1) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit, 0), t = ac.currentTime + .02, f = (hoch ? 580 : 435) * k; for (const [m, a] of [[1, .07], [2, .03], [3, .015]]) laut(z, t, [[0, f * m], [.7, f * m]], .74, a, 'triangle', .02); }
  /** Mülltonne klappert: Deckel und Rollen */
  function klappern(weit) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit), t = ac.currentTime + .02; for (const s of [0, .13, .22, .41]) for (const [f, a] of [[92, .22], [173, .13], [410, .05]]) laut(z, t + s + zz(0, .03), [[0, f * zz(.9, 1.1)], [.09, f * .7]], .1, a, 'square', .004); }
  /** Gong an einer Haustür */
  function tuerklingel(weit) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit), t = ac.currentTime + .02; laut(z, t, [[0, 659], [.6, 657]], .7, .06, 'sine', .01); laut(z, t + .45, [[0, 523], [.8, 521]], .9, .06, 'sine', .01); }
  /** Glocke der Straßenbahn oder Pfiff des Zuges */
  function bimmel(tram, weit) { if (!ac || aus || ac.state !== 'running') return; const z = platz(weit, 0), t = ac.currentTime + .02; if (tram) for (let i = 0; i < 5; i++) for (const [f, a] of [[1180, .16], [1960, .08], [3120, .04]]) laut(z, t + i * .16, [[0, f], [.3, f]], .34, a, 'sine', .004); else for (const f of [370, 466]) laut(z, t, [[0, f], [.9, f]], 1.0, .14, 'sawtooth', .05); }
  /** Welcher Boden ist unter den Rädern? Gleiche Einteilung wie belag() in welt.js */
  function boden(x, z, deck) {
    if (!deck && untergrund(x, z) !== 'strasse') return 'wiese'; const w = naechsterWeg(x, z, w => w.k < BAHN, 7); if (!w) return 'platten'; const { k, z: s, belag: b } = w.w, c = b & 7;
    if (c) return c === 1 ? 'asphalt' : c === 4 ? 'stein' : c === 5 || c === 6 ? 'kies' : 'platten';
    return k <= WOHN || k === RADWEG || k === ZUFAHRT && s < .5 ? 'asphalt' : k === PFAD ? 'kies' : k === FUSSZONE && s < .5 ? 'stein' : 'platten';
  }
  function umschalten() { aus = !aus; merk.setz('radton', aus ? 'aus' : 'an'); if (wecken()) dreh1(summe.gain, aus ? 0 : GESAMT, .05); return !aus; }
  /** Lautstärke 0–1 setzen (0 = aus) oder abfragen */
  function staerke(v) { if (v === undefined) return GESAMT / 1.7; aus = !v; merk.setz('radton', aus ? 'aus' : 'an'); if (v) { GESAMT = 1.7 * v; merk.setz('radlaut', v); } if (wecken()) dreh1(summe.gain, aus ? 0 : GESAMT, .05); }
  /** Aufzug: Gong an der Tür (0 gerufen, 1 angekommen) und leises Summen des Antriebs */
  function gong(art) { if (!wecken()) return; const t = ac.currentTime; (art ? [[0, 660], [.28, 523]] : [[0, 880]]).forEach(([d, f]) => laut(summe, t + d, [[0, f]], .7, .05)); }
  /** Trecker: Drehzahl 1 ist Leerlauf, laut 0 bis 1 */
  function trecker(dr, l) { if (!ac || ac.state !== 'running') return; stell('diesel', l > .004 ? .02 + l * .13 : 0, .18); dreh1(laeufer.diesel.s.playbackRate, dr, .22); }
  function summen(dauer) { if (!wecken()) return; for (const [f, a] of [[96, .035], [192, .014]]) laut(summe, ac.currentTime, [[0, f * .8], [.8, f], [Math.max(1, dauer - .7), f], [dauer, f * .75]], dauer, a, 'triangle', .4); }
  return { martinshorn, trecker, platsch, trommel, schiff, antrieb, rauschen, plaetschern, brenner, horn, gong, summen, wecken, staerke, klingel, bild, horchen, verkehr, bimmel, hupe, klappern, tuerklingel, boden, umschalten, rufen, schnurren, LAUTE, get an() { return !aus; }, get ac() { return ac; }, get laeuft() { return !!ac && ac.state === 'running'; }, get summe() { return summe; }, get umwelt() { return umwelt; } };
})();
