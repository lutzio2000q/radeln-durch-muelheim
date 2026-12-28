'use strict';
// Fahrende Autos, Linienbusse, Straßenbahnen und Züge rund um den Spieler. Autos und Busse halten Abstand, beachten Ampeln und Vorfahrt und überholen Räder mit Platz; Busse und Bahnen fahren nach dem Fahrplan (fahrplan.js). Nur auf dem eigenen Gerät.
const Verkehr = (() => {
  const VIEL = FERN || stufe === 'niedrig' ? .5 : stufe === 'mittel' ? .75 : 1, MAX = Math.round(20 * VIEL), MAXBAHN = Math.round(12 * VIEL), WEIT = FERN ? 190 : 260, NAH = FERN ? 14 : 30;
  const zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0], wink = d => Math.atan2(Math.sin(d), Math.cos(d)), klemme = (v, a, b) => Math.max(a, Math.min(b, v));
  let autos = [], busse = [], fahrzeuge = [], zuege = [], uhr = 0, suche = 0, zuletzt = null, netze = null, schein = null, dach = null, staende = []; const belegt = new Map();
  const strasse = (w, r = 1) => w.k <= WOHN && w.b >= 3.4 && (w.k === AUTOBAHN || w.n || w.k === HAUPT) && !(w.einbahn && r < 0), schiene = k => w => w.k === k;

  /** Taxistände aus daten/taxi.json (werkzeuge/2c_taxi.py): je Stand die Plätze [x, z, Richtung]; welt.js stellt dort wartende Taxis auf */
  async function laden() { try { staende = (await zaehlen(holen('taxi.json'))).map(([, , l]) => l.map(([x, z, a]) => [x / 10, z / 10, a / 100])); } catch (e) { console.warn('Ohne Taxistände:', e.message); } }

  // ---------- Autos: gleiche Formen wie die geparkten, dazu rollende Räder und Licht
  class Kolonne {
    constructor(v, max) {
      const g = new THREE.BufferGeometry(); for (const k in v.m.geometry.attributes) g.setAttribute(k, v.m.geometry.attributes[k]); g.index = v.m.geometry.index; this.iR = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.iR.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iRoll', this.iR);
      const m = this.m = new THREE.InstancedMesh(g, v.m.material, max); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; this.c = v.c; this.max = max; szene.add(m);
    }
    dazu(P, x0, z0) { if (this.n >= this.max) return; const A = this.m.instanceMatrix.array, k = this.n * 16, w = Math.PI / 2 - P.kurs, c = Math.cos(w), s = Math.sin(w), cn = Math.cos(P.nick), sn = Math.sin(P.nick), f = this.c[P.farbe % this.c.length]; A[k] = c * cn; A[k + 1] = sn; A[k + 2] = -s * cn; A[k + 3] = 0; A[k + 4] = -c * sn; A[k + 5] = cn; A[k + 6] = s * sn; A[k + 7] = 0; A[k + 8] = s; A[k + 9] = 0; A[k + 10] = c; A[k + 11] = 0; A[k + 12] = P.x - x0; A[k + 13] = P.y; A[k + 14] = P.z - z0; A[k + 15] = 1; this.m.instanceColor.array.set([f.r, f.g, f.b], this.n * 3); this.iR.array.set([P.roll, P.licht], this.n * 2); this.n++; }
    fertig(x, z) { const m = this.m; m.position.set(x, 0, z); m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = this.iR.needsUpdate = true; } }
  }
  function aufbauen() {
    netze = [0, 1, 2].map(i => [new Kolonne(vorrat['nah' + i], 12), new Kolonne(vorrat['fern' + i], MAX + MAXBAHN + 2)]); dach = new THREE.InstancedMesh(vorrat.taxischild.m.geometry, dingMat, 16); dach.frustumCulled = false; dach.castShadow = true; dach.count = 0; dach.visible = false; szene.add(dach);
    const g = new THREE.PlaneGeometry(11, 5.2).rotateX(-Math.PI / 2).translate(7.2, .17, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float q=abs(u.y-.5)*2.,b=mix(.42,1.,u.x);float k=smoothstep(b,b*.25,q)*smoothstep(0.,.1,u.x)*pow(1.-u.x,1.4);gl_FragColor=vec4(vec3(1.,.90,.72)*k*.13,1.);}' });
    schein = new THREE.InstancedMesh(g, m, MAX + MAXBAHN + 4); schein.frustumCulled = false; schein.count = 0; schein.visible = false; szene.add(schein);
  }
  /** Fahrspur: Abstand nach rechts von der Mitte */
  function spur(w, P) {
    if (w.k === AUTOBAHN && w.spuren) { const s = Math.min(3.75, (w.b - 1.9) / w.spuren); return -w.b / 2 + 1.2 + s * (P.links && w.spuren > 1 ? w.spuren - 1.5 : w.spuren - .5); } // rechts, zum Überholen eine Spur weiter links; der Standstreifen bleibt frei
    if (w.k === AUTOBAHN || w.einbahn) return w.b < 5.6 ? 0 : P.links ? -(w.b / 2 - 1.6) : w.b / 2 - 1.6;
    return w.k === WOHN && w.b >= 7 ? .9 : w.b < 11 ? Math.max(.9, w.b / 4) : w.b / 2 - 1.6;
  }
  /** Wunschtempo: erlaubtes Tempo aus OpenStreetMap, auf schmalen Straßen vorsichtiger */
  const tempo = (w, P) => w.k === AUTOBAHN ? (P.links ? 29 : 23) * P.eile : (w.k === HAUPT ? w.tempo ? Math.min(w.tempo, 16) : 13 : Math.min(w.tempo || 8, w.b < 5 ? 6.5 : w.b < 7 ? 9 : 13)) * P.eile;
  function wagen(q) { const P = { q, art: Math.random() < .45 ? 0 : Math.random() < .85 ? 1 : 2, farbe: Math.random() * 12 | 0, eile: zz(.88, 1.1), links: q.w.k === AUTOBAHN && Math.random() < .35, v: 0, roll: 0, licht: 0, nick: 0, aus: 0, wart: 0, frei: 0, weg2: 0 }, o = Leben.punkt(q), s = spur(q.w, P); if (q.w.k !== AUTOBAHN && Math.random() < .08) { P.taxi = true; P.art = TAXI.art; P.farbe = TAXI.farbe; } P.x = o.x - o.uz * s; P.z = o.z + o.ux * s; P.kurs = Math.atan2(o.ux, -o.uz); P.y = Leben.hoehe(P.x, P.z, o.h); P.h = o.h; P.v = tempo(q.w, P) * .8; return P; }
  /** Kreuzungen einer Kachel: Punkte, an denen mindestens drei Straßenstücke zusammenkommen */
  function kreuzungen(T) {
    if (T.kreuz) return T.kreuz; const M = new Map(); for (const w of T.wege) { if (!(w.k <= WOHN) || w.k === AUTOBAHN) continue; w.p.forEach(([x, z], i) => { const s = Math.round(x * 2) + ',' + Math.round(z * 2), e = M.get(s) || { x, z, n: 0, haupt: 0, h: w.h ? w.h[i] : null }; const n = i && i < w.p.length - 1 ? 2 : 1; e.n += n; if (w.k === HAUPT) e.haupt += n; M.set(s, e); }); }
    const L = T.dinge.ampel || []; T.kreuz = [...M.values()].filter(e => e.n > 2); for (const e of T.kreuz) { e.gemischt = e.haupt > 0 && e.haupt < e.n; for (let i = 0; i < L.length; i += 8) if (Math.hypot(L[i] - e.x, L[i + 2] - e.z) < 24) { e.ampel = true; break; } } return T.kreuz;
  }
  /** Gleiche Schaltung wie die gezeichneten Ampeln (dingMat in grafik.js): grün, wenn unter .44 */
  const gruen = kurs => (U.uZeit.value / 26 + (Math.abs(Math.sin(kurs)) > .707 ? .5 : 0)) % 1 < .44;
  function vorfahrt(P, fx, fz, soll) {
    if (P.weg2 < P.frei || P.q.w.k === AUTOBAHN) return soll; let best = null, bd = 38;
    for (const [dx, dz] of [[0, 0], [fx * 35, fz * 35]]) { const T = kachelBei(P.x + dx, P.z + dz); if (!T || !T.fertig || !T.wege || dx && T === kachelBei(P.x, P.z)) continue; for (const e of kreuzungen(T)) { const ex = e.x - P.x, ez = e.z - P.z, vor = ex * fx + ez * fz; if (vor < 5 || vor > bd || Math.abs(ex * -fz + ez * fx) > 4.5 || (e.h == null) !== (P.h == null)) continue; bd = vor; best = e; } }
    if (!best) return soll; if (P.blau) { belegt.set(best, { P, bis: uhr + 2.2 }); return bd < 16 ? Math.min(soll, best.ampel && !gruen(P.kurs) ? 5.5 : 8.5) : soll; } const halt = Math.max(0, bd - 9.5), bis = Math.sqrt(2 * 2.6 * halt), drin = () => { P.frei = P.weg2 + bd + (P.bus ? 21 : 14); };
    const E = belegt.get(best); if (E && E.P.blau && E.P !== P && E.bis > uhr && halt > .8 && Math.abs(Math.sin(E.P.kurs - P.kurs)) > .5) { P.anAmpel = true; return Math.min(soll, bis); } // Einsatzwagen kreuzt
    if (best.ampel) { if (gruen(P.kurs) || P.v > 4 && halt < P.v * .55) { if (halt < 2) drin(); return soll; } P.anAmpel = true; return Math.min(soll, bis); }
    const B = belegt.get(best), voll = B && B.P !== P && B.bis > uhr && !B.P.weg, vor = !best.gemischt || P.q.w.k === HAUPT; if (best.gemischt && P.q.w.k === HAUPT) { if (bd < 32) belegt.set(best, { P, bis: uhr + 1.6 }); if (halt < 2) drin(); return soll; }
    if (voll && P.wart < 7) return Math.min(soll, bis); if (halt < 6) { belegt.set(best, { P, bis: uhr + 3 }); if (halt < 1.5) drin(); } return Math.min(soll, Math.max(vor ? 5 : 3, bis));
  }
  /** Geparkte Autos neben der Fahrbahn: wie weit links und rechts der Mitte ist Platz, und wo beginnt die nächste Engstelle auf der eigenen Seite? */
  function enge(P, o) {
    P.li = -9; P.re = 9; P.engBei = 99; if (P.q.w.k !== WOHN || P.h != null || !P.q.T) return; const T = P.q.T, luft = P.bus && !P.klein ? 2.4 + Math.min(.7, P.linie.weg.knick(P.bei - 8, P.bei + 6)) : 2.02; for (const n of ['auto0', 'auto1', 'auto2']) { const L = T.dinge && T.dinge[n]; if (!L) continue; for (let i = 0; i < L.length; i += 8) { const ex = L[i] - o.x, ez = L[i + 2] - o.z; if (ex * ex + ez * ez > 480) continue; const vor = ex * o.ux + ez * o.uz, lat = -ex * o.uz + ez * o.ux; if (vor < (P.bus ? -15 : -9) || Math.abs(lat) > 5.5 || Math.abs(lat) < 1) continue; if (lat > 0) { if (vor < 10 + P.v) P.re = Math.min(P.re, lat - luft); if (vor > -2) P.engBei = Math.min(P.engBei, vor); } else if (vor < 10 + P.v) P.li = Math.max(P.li, lat + luft); } }
  }
  /** Kommen sich beide in den nächsten zweieinhalb Sekunden zu nah, wenn sie so weiterfahren? */
  const kreuzt = (P, e, ex, ez, fx, fz) => { const v = Math.max(P.v, 2), a = Math.sin(e.kurs) * e.v - fx * v, b = -Math.cos(e.kurs) * e.v - fz * v; for (let t = .4; t < 2.6; t += .4) if (Math.hypot(ex + a * t, ez + b * t) < 2.8) return true; return false; };
  /** Kommt jemand entgegen, bevor wir an einem haltenden Wagen vorbei wären? */
  const gegenverkehr = (P, fx, fz, weit) => fahrzeuge.some(g => { if (g === P || g.von === P || g.y - P.y > 2 || Math.cos(g.kurs - P.kurs) > -.4) return false; const gx = g.x - P.x, gz = g.z - P.z, v = gx * fx + gz * fz; return v > 0 && v < weit + 30 + g.v * 3 && Math.abs(gx * -fz + gz * fx) < 9 && !(g.v < .3 && v > weit + 9 && (g.wart || 0) < P.wart); });
  function fahren(P, dt, R, zeit, hindernisse) {
    const q = P.q, o = P.bus ? busOrt(P) : Leben.punkt(q); if ((P.takt = (P.takt | 0) + 1) % 6 === 1) enge(P, o); const wunsch = P.bus ? busSpur(P) : spur(q.w, P); let ziel = P.li > P.re ? (P.li + P.re) / 2 : klemme(wunsch, P.li, P.re); if (P.radRechts) ziel = Math.min(ziel, P.s); P.s = P.s == null ? ziel : P.s + klemme(ziel - P.s, -1.2 * dt, 1.2 * dt);
    const s = P.s + P.aus, zx = o.x - o.uz * s, zz2 = o.z + o.ux * s, dx = zx - P.x, dz = zz2 - P.z, d = Math.hypot(dx, dz), ab = wink(Math.atan2(dx, -dz) - P.kurs), fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs), schau = klemme(3.2 + P.v * .45, 3.6, 14);
    let soll = tempo(q.w, P) * klemme(1.12 - Math.abs(ab) * 1.5, .28, 1); P.anAmpel = false; if (!P.tief) soll = vorfahrt(P, fx, fz, soll); if (P.dienst) soll = Dienste.tempo(P, soll, dt, R); if (P.bus) soll = busTempo(P, soll, d, dt); let ueber = 0, zurueck = false, um = 0, rechts = 0; const schmal = P.re < .95;
    if (P.blau) { P.fest = Math.abs(P.v) < .9 && !P.steht ? (P.fest || 0) + dt : Math.max(0, (P.fest || 0) - dt * .5); if (P.fest > 5) { P.brav = uhr + 5; P.fest = 0; } }
    if (P.blau && uhr > (P.brav || 0)) { const [t, nah] = Rettung.gasse(P, fahrzeuge, fx, fz, (P.z - o.z) * o.ux - (P.x - o.x) * o.uz); um = t - P.s; ueber = Math.abs(um) > .05 ? 1 : 0; if (ueber && nah < 16) soll = Math.min(soll, 8); }
    else if (!P.tief && q.w.k !== AUTOBAHN) { const w = Rettung.platz(P, fx, fz), luft = w ? Math.min(1.1, P.re - P.s, q.w.b / 2 - (P.bus ? 1.35 : 1.05) - P.s) : 0; if (w && luft > .3) { rechts = luft; soll = Math.min(soll, w < 26 ? 0 : 3.6); if (w < 26) P.anAmpel = true; } } // Blaulicht: rechts ran und anhalten, wenn Platz ist, sonst weiterfahren
    for (const e of P.tief ? [] : hindernisse) { if (e === P || e.von === P) continue; const ex = e.x - P.x, ez = e.z - P.z, vor = ex * fx + ez * fz; if (vor < -4.5 || vor > 45) continue; const quer = ex * -fz + ez * fx, auto = e.eile != null; if (Math.abs(e.y - P.y) > 2.2) continue; const gegen = auto && Math.cos(e.kurs - P.kurs) < -.4 && !((e.bus || P.bus) && vor < 13 && Math.abs(quer) < 1.6 && P.wart < (P.bus ? 2.5 : 9)); if (P.bus && e.rad && vor > -10 && vor < 3.4 && quer > .8 && quer < 3.1) P.radNeben = true;
      if (schmal && auto && P.wart < 5 && vor < 24 && vor > 3 && Math.abs(quer) < 3.4 && Math.cos(e.kurs - P.kurs) < -.6 && P.engBei > 3 && P.engBei < 20) soll = Math.min(soll, Math.sqrt(2 * 2.5 * Math.max(0, P.engBei - 7.5))); // Engstelle auf unserer Seite: Gegenverkehr zuerst
      const breit = P.blau && auto ? P.masse.HALB + .92 : (auto || e.zug ? 1.75 : 1.45) + (P.bus ? .25 : 0) + (e.dienst ? .3 : 0), haelt = e.dienst && e.haelt && vor > -4 && vor < 26 && Math.abs(ab) < .8 && Math.abs(quer) < 4 && !P.dienst, vorn = haelt && P.s + P.aus + quer - 2.5, passt = haelt && !P.bus && vorn > Math.max(P.li, .95 - q.w.b / 2) - .1 && (P.aus < -1 && vor < 9 || !gegenverkehr(P, fx, fz, vor)), knapp = e.rad && Math.abs(e.v) < .6 || passt; if (passt) { ueber = 1; um = Math.min(um, vorn - P.s); soll = Math.min(soll, 4.5); } // Müllwagen und Paketwagen halten: vorbei, wenn Platz ist und niemand entgegenkommt
      if (e.rad && vor < 30 && Math.abs(quer) < 3.4 && e.v < 7 && !q.w.einbahn && !q.w.rad && Math.abs(ab) < (P.aus < -.2 ? 1 : .2)) { let leer = true; for (const g of fahrzeuge) if (g !== P && g.von !== P && g.y - P.y < 2 && Math.cos(g.kurs - P.kurs) < -.4) { const gx = g.x - P.x, gz = g.z - P.z, gv = gx * fx + gz * fz; if (gv > 0 && gv < 75 && !(g.v < .3 && gv > vor + 6 && g.wart < P.wart)) leer = false; } if (leer) ueber = 1; }
      if (P.blau && P.durch && uhr > (P.brav || 0) && auto && !e.blau && vor > 0 && !gegen && Math.abs(quer) < breit) { const l = Math.abs(um + P.s - ((P.z - o.z) * o.ux - (P.x - o.x) * o.uz)); if (vor < 4.8 + l && P.v < 1 && P.fest < 3.2 && !fahrzeuge.some(g => { if (g === P || g.von === P) return false; const gx = g.x - P.x, gz = g.z - P.z, gv = gx * fx + gz * fz; return gv < 0 && gv > -P.masse.LANG - 3 && Math.abs(gx * -fz + gz * fx) < 2.2; })) zurueck = true; soll = Math.min(soll, Math.max(1.8, (vor - 5.5 - l * 2) * .8)); continue; } // Rettungsgasse: langsam daran vorbeiziehen, notfalls erst etwas zurück
      if (vor > (P.bus && P.wart > 6 ? 3 : 0) && !gegen && Math.abs(quer) < (P.bus && vor < 2.9 ? 1.4 : breit)) { const vorbei = ueber && knapp && vor > (passt ? 5 : 4.2), luecke = vor - (auto ? e.dienst ? e.haelt && !P.dienst ? 9 : 6.4 : 5.2 : e.zug ? 3.6 : knapp ? 6.5 : 3.4) - (P.bus ? .9 : 0); if (e.ich && P.wart > 2.5 && uhr > (P.hupt || 0)) { P.hupt = uhr + zz(5, 9); Klang.hupe(vor); } if (ueber && knapp && vor < 6 && P.wart > 2 && !P.bus && !fahrzeuge.some(g => { if (g === P) return false; const gx = g.x - P.x, gz = g.z - P.z, gv = gx * fx + gz * fz; return gv < 0 && gv > -7 && Math.abs(gx * -fz + gz * fx) < 1.9; })) zurueck = true; // erst etwas zurücksetzen, um herumzukommen
        soll = Math.min(soll, vorbei ? 2.2 : luecke < .3 ? 0 : Math.sqrt(2 * 3 * luecke) * .8 + (e.v || 0) * Math.max(0, Math.cos(e.kurs - P.kurs)) * .7); if ((e.haelt || P.bus && e.anAmpel) && vor < 14) P.anAmpel = true; }
      if (e.bus && !P.bus && vor > -3 && vor < 22) { const c = Math.cos(e.kurs - P.kurs); if (c > -.94 && c < .96 && e.v > .5 && Math.abs(ex * -Math.cos(e.kurs) - ez * Math.sin(e.kurs)) > 2.3 && kreuzt(P, e, ex, ez, fx, fz) && P.wart < 6) soll = 0; }
      if (P.bus && auto && !e.bus && vor > 0 && vor < 26 && Math.abs(quer) < 14) { const c = Math.cos(e.kurs - P.kurs); if (c > -.96 && c < .7 && e.v > 1.5 && Math.abs(quer) > 1.4 && kreuzt(P, e, ex, ez, fx, fz)) soll = Math.min(soll, Math.max(0, vor - 7) * .5); } } // Bus hat Vortritt, bremst aber, wenn es eng wird
    P.aus += klemme((ueber ? P.bus ? -3 : um || -2.6 : rechts) - P.aus, -(P.blau ? 2.2 : 1.3) * dt, (P.blau ? 2.2 : 1.3) * dt); const v0 = P.v; if (zurueck) soll = -1.2; P.v = P.v + klemme(soll - P.v, -7 * dt, 2.3 * dt); if (!zurueck && P.v < 0 && soll <= 0) P.v = 0; P.wart = P.v < .3 && !P.anAmpel ? P.wart + dt : 0; if (P.wart > 22 && !P.bus) P.weg = Math.hypot(P.x - R.x, P.z - R.z) > 45;
    const dr = klemme(ab * 3.2, -1, 1) * klemme(P.v / 5, 0, 1.1) * (P.klein ? 1.7 : 1) * dt * Math.min(1, Math.abs(ab) * 6); P.kurs = wink(P.kurs + dr); const g = P.v * dt; P.x += Math.sin(P.kurs) * g; P.z -= Math.cos(P.kurs) * g; P.weg2 += g; P.roll -= g / .33; const vorwaerts = g + (schau - d) * Math.min(1, dt * 5) * (P.v > .3 ? 1 : 0); if (P.bus) { if (d < schau && P.v > 0) P.bei += vorwaerts; busKoerper(P, zeit, v0, dt); return; } if (d < schau && P.v > 0 && !Leben.weiter(q, vorwaerts, strasse, true)) P.ende = true; if (P.ende) { P.v = Math.min(P.v, Math.max(0, d - 2)); if (P.v < .5) P.weg = !P.dienst || !sichtbar(P.x, P.z); } if (d > 32) P.weg = true;
    P.h = o.h; const c = Math.sin(P.kurs) * 1.3, e = -Math.cos(P.kurs) * 1.3, a = Leben.hoehe(P.x + c, P.z + e, o.h), b = Leben.hoehe(P.x - c, P.z - e, o.h), y = (a + b) / 2, t = Math.min(1, dt * 12); P.y += (y - P.y) * (Math.abs(y - P.y) > 2 ? 1 : t); P.nick += (klemme(Math.atan2(a - b, 2.6), -.35, .35) - P.nick) * t; P.licht = (zeit ? 1 : 0) + (P.v < v0 - .6 * dt || P.v < .2 ? 2 : 0);
  }

  // ---------- Bahnen: folgen genau dem Gleis, jeder Wagen hängt an zwei Punkten der gefahrenen Spur
  const formen = {};
  function wagenForm(art, kopf) {
    const s = art + kopf; if (art === 'ubahn') return Stadtbahn.form(); if (formen[s]) return formen[s]; const tram = art === 'tram', rrx = art === 'rrx', L = tram ? 9.2 : 19.5, B = tram ? 1.16 : 1.42, u = tram ? .30 : .62, o = tram ? 3.35 : 4.1, f = tram ? '#f0c419' : rrx ? '#dfe3e6' : '#c4161c', grau = '#d9dbd8', dunkel = '#14181c', teile = [], b0 = -L / 2 + .25, b1 = L / 2 - .25, k0 = kopf ? 1.5 : 0;
    const P = new THREE.Shape(); const r = .34; P.moveTo(-B, u); P.lineTo(B, u); P.lineTo(B, o - r); P.quadraticCurveTo(B, o, B - r, o); P.lineTo(-B + r, o); P.quadraticCurveTo(-B, o, -B, o - r); P.closePath(); const lang = b1 - k0 - b0, prof = new THREE.ExtrudeGeometry(P, { depth: 1, bevelEnabled: false, curveSegments: 4 }).rotateY(Math.PI / 2); teile.push([prof, f, [b0, 0, 0], [lang, 1, 1], LACK]);
    teile.push([kiste, grau, [(b0 + b1 - k0) / 2, o - .02, 0], [lang - .02, .1, B * 1.5], PLA], [kiste, '#2a2e31', [0, u - .06, 0], [L - 1.2, .24, B * 1.7], PLA]);
    const fy = tram ? 1.98 : 2.72, fh = tram ? 1.02 : .92; teile.push([kiste, dunkel, [(b0 + b1 - k0) / 2, fy, 0], [lang - .1, fh + .1, B * 2 + .012], [.12, .1, 0]]); const n = Math.floor((lang - .4) / 1.62), dx = (lang - .4) / n; for (let i = 0; i < n; i++) for (const z of [-1, 1]) { const tuer = tram ? i % 3 === 1 : i % 5 === 2, x = b0 + .2 + dx * (i + .5); if (tuer) teile.push([kiste, '#e9eae6', [x, (u + fy + fh / 2) / 2 + .05, z * (B + .008)], [dx * .9, fy + fh / 2 - u, .03], LACK], [kiste, '#2b3138', [x, (u + fy + fh / 2) / 2 + .16, z * (B + .026)], [dx * .74, fy + fh / 2 - u - .35, .012], [.1, 0, 5]]); else teile.push([kiste, '#39434c', [x, fy, z * (B + .012)], [dx - .16, fh - .1, .012], [.08, 0, 5]]); }
    if (kopf) { const G = new THREE.BoxGeometry(1, 1, 1, 1, 3, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { const y = p.getY(i) + .5; p.setX(i, .5 - Math.max(0, y - .3) * .62); p.setZ(i, p.getZ(i) * .84); } G.computeVertexNormals(); teile.push([G, f, [b1 - k0 / 2, (u + o) / 2 - .03, 0], [k0, o - u - .06, B * 2], LACK]);
      const nh = o - u - .06, xv = y => b1 - k0 / 2 + k0 * (.5 - Math.max(0, (y - (u + .0)) / nh - .3) * .62); const y0 = tram ? 1.42 : 2.1, y1 = o - .42, wv = Math.atan2(xv(y0) - xv(y1), y1 - y0); teile.push([kiste, '#0d1114', [(xv(y0) + xv(y1)) / 2 + .005, (y0 + y1) / 2, 0], [.04, Math.hypot(y1 - y0, xv(y0) - xv(y1)), B * 1.52], [.06, 0, 0], [0, 0, wv]]); teile.push([kiste, '#ffb000', [xv(y1 + .16) + .02, y1 + .16, 0], [.05, .2, B * 1.05], [.4, 0, 1.6], [0, 0, wv]]);
      for (const z of [-1, 1]) teile.push([kugelF, '#fff6dc', [b1 - .01, u + .52, z * B * .58], [.05, .1, .13], [.2, 0, 9]], [kugelF, '#c01010', [b1 - .01, u + .74, z * B * .58], [.04, .055, .07], [.3, 0, .8]]); }
    for (const x of [b0 - .12].concat(kopf ? [] : [b1 + .12])) teile.push([kiste, '#1b1d1f', [x, (u + o) / 2, 0], [.36, o - u - .3, B * 1.72], PLA]); for (const x of [-L * .27, L * .27]) { teile.push([kiste, '#202326', [x, u * .62, 0], [2.3, u * .8, 1.5], PLA]); for (const e of [-.85, .85]) for (const z of [-.72, .72]) teile.push([rohr, '#3a3d3f', [x + e, .3, z], [.3, .12, .3], MET, [Math.PI / 2, 0, 0]]); }
    if (!kopf || !tram) teile.push([kiste, '#33383b', [0, o + .18, 0], [1.9, .22, 1.3], PLA], [rohr, '#55595b', [-.35, o + .62, 0], [.02, 1.15, .02], MET, [0, 0, .85]], [rohr, '#55595b', [-.32, o + 1.22, 0], [.02, .95, .02], MET, [0, 0, -.8]], [kiste, '#2b2d2e', [.02, o + 1.55, 0], [.18, .04, 1.5], MET]);
    return formen[s] = { g: form(teile), L };
  }
  const zugArt = M => Stadtbahn.ist(M) ? 'ubahn' : M.art === 1 ? 'tram' : /^RE(1|6|11)$/.test(M.linie) ? 'rrx' : 'zug';

  // ---------- Linienfahrten: gemeinsamer Teil von Bahnen und Bussen
  const lauf = N => { const M = N.F.M, L = { F: N.F, M, tag: N.tag, weg: new Linien.Weg(M), hi: 0, steht: false, wartet: 0, ende: 0 }; while (L.hi < M.bei.length && M.bei[L.hi] < N.s + (N.s > M.bei[0] ? 6 : 0) && !(L.hi === 0 && N.s <= M.bei[0] + .1)) L.hi++; if (!M.rein && N.s <= M.bei[0] + .1) L.steht = true; return L; };
  /** Geschwindigkeit nach Plan bis zur nächsten Haltestelle, dort halten bis zur Abfahrtszeit. s: Stelle des Wagens auf dem Linienweg, mehr: so weit hinter dem Mast hält er */
  function nachPlan(L, s, v, dt, vmax, vmin, brems, dauer, mehr) {
    const M = L.M, t = Fahrplan.zeitAm(L.tag), n = M.bei.length, plan = i => L.F.t0 + L.F.P.soll[i + M.rein], letzter = L.hi >= n - 1 && M.lang < M.bei[n - 1] + 3 + Math.abs(mehr);
    if (L.steht) { if (L.gast) return 0; /* jemand steigt ein oder aus */ L.wartet += dt; if (L.mit && String(L.F.id).startsWith('ruf:') && !letzter && (L.ab === L.hi || L.wartet > dauer)) { L.steht = false; L.wartet = 0; L.hi++; return vmax; } /* gerufen: Es geht los, sobald man sitzt */ if (L.eilt > 0) { L.eilt -= dt; if (!letzter && L.wartet > 4) { L.eilt = 0; L.steht = false; L.wartet = 0; L.hi++; return vmax; } } /* dahinter steht ein gerufener Wagen: Platz machen */ if (L.lockt > 0 && L.wartet < 45) { L.lockt -= dt; return 0; } if (letzter) { L.ende += dt; return 0; } if (t < plan(L.hi) - .1 && L.wartet < 170 || L.wartet < dauer && (L.hi > 0 || M.rein)) return 0; /* auch verspätet bleibt Zeit zum Einsteigen */ L.steht = false; L.wartet = 0; L.hi++; }
    if (L.hi >= n) { if (s > M.lang - 4) L.ende += 1; return vmax; } const d = Math.min(M.bei[L.hi] + mehr, M.lang - .2) - s; /* am Ende des Weges nicht weiter vor */ if (d < .6 && v < 1 || d < -1.5) { L.steht = true; L.wartet = 0; return 0; }
    const rest = plan(L.hi) - dauer - t; return Math.min(rest > 2 ? klemme(d / rest * 1.12, vmin, vmax) : vmax, Math.sqrt(2 * brems * Math.max(0, d)) + .12);
  }
  /** Sieht man diese Stelle gerade? Dort soll nichts auftauchen oder verschwinden. */
  const blick = new THREE.Vector3(), sichtbar = (x, z, weit = 230) => { const dx = x - kam.position.x, dz = z - kam.position.z, d = Math.hypot(dx, dz); if (d < 35) return true; if (d > weit) return false; kam.getWorldDirection(blick); return dx * blick.x + dz * blick.z > .5 * d * Math.hypot(blick.x, blick.z); };

  function zugBauen(N) {
    if (Fernzug.ist(N.F.M)) return fernBauen(N); const M = N.F.M, tram = M.art === 1, art = zugArt(M), u18 = art === 'ubahn', n = u18 ? 4 : tram ? 3 : M.linie[0] === 'S' ? 4 : 3, L = lauf(N), Z = { linie: L, tram, k: tram ? TRAM : BAHN, teile: [], s: N.s, v: 0, ende: 0, vmax: tram ? M.linie[0] === 'U' ? 17 : 12.5 : 27 }; let lang = 0; for (let i = 0; i < n; i++) lang += wagenForm(art, i === 0 || i === n - 1 ? 1 : 0).L; Z.lang = lang; Z.mehr = u18 ? lang / 2 - 1 : tram ? 2 : lang / 2;
    if (L.steht) Z.s = Math.min(M.lang, M.bei[0] + Z.mehr); else if (N.s > 1) Z.v = Z.vmax * .6; for (let i = 0; i < n; i++) { const kopf = i === 0 || i === n - 1, f = wagenForm(art, kopf ? 1 : 0), m = new THREE.Mesh(f.g, dingMat); m.castShadow = m.receiveShadow = true; m.umgedreht = u18 ? i % 2 === 1 : i === n - 1; if (kopf) Linien.beschriften(m, u18 ? 'ubahn' : tram ? 'tram' : 'zug', M); szene.add(m); Z.teile.push({ m, L: f.L }); } stellen(Z); return Z;
  }
  /** ICE, Eurostar, Flixtrain, Güterzug: fahren durch, im Schnitt so schnell wie im Fahrplan */
  function fernBauen(N) {
    const M = N.F.M, p = N.F.P.soll, Z = { linie: lauf(N), tram: false, fern: true, k: BAHN, teile: [], s: N.s, v: 0, ende: 0, vmax: klemme(M.lang / Math.max(60, p[p.length - 1] - p[0]), 14, 44), mehr: 0, lang: 0 }; Z.v = Z.vmax; for (const w of Fernzug.reihe(M, N.F.id)) { const m = new THREE.Mesh(w.g, dingMat); m.castShadow = !FERN; m.receiveShadow = true; m.umgedreht = !!w.um; szene.add(m); Z.teile.push({ m, L: w.L }); Z.lang += w.L; } stellen(Z); return Z;
  }
  function stellen(Z) {
    const w = Z.linie.weg, an = s => w.ort(Math.max(0, s)); let s = Z.s; Z.punkte = [];
    for (const { m, L } of Z.teile) { const a = an(s - L * .23), b = an(s - L * .77), dx = a.x - b.x, dz = a.z - b.z, tief = Math.min(a.tief, b.tief); m.visible = tief < 30 && s > L * .5 && s - L * .5 < Z.linie.M.lang; m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.rotation.set(0, Math.atan2(-dz, dx) + (m.umgedreht ? Math.PI : 0), Math.atan2(a.y - b.y, Math.hypot(dx, dz)) * (m.umgedreht ? -1 : 1), 'YXZ'); if (tief < 16 && m.visible) for (const t of [.12, .37, .63, .88]) { const p = an(s - L * t); Z.punkte.push({ x: p.x, z: p.z, y: p.y, zug: true, v: Z.v, kurs: Math.atan2(dx, -dz), haelt: Z.linie.steht, von: Z }); } s -= L; }
    const p = an(Z.s), h = an(Z.s - 2); Z.x = p.x; Z.z = p.z; Z.y = p.y; Z.tief = p.tief; if (Math.hypot(p.x - h.x, p.z - h.z) > .3) Z.kurs = Math.atan2(p.x - h.x, -(p.z - h.z)); else Z.kurs ??= Math.atan2(p.ux, -p.uz);
  }
  function ziehen(Z, dt, R) {
    const L = Z.linie, tram = Z.tram; let soll = Math.min(nachPlan(L, Z.s, Z.v, dt, Z.vmax, tram ? 5 : 9, tram ? .9 : .6, tram ? 11 : 28, Z.mehr + (Z.zu && Z.zu[0] === L.hi ? Z.zu[1] : 0)), tram ? L.weg.kurven(Z.s, Z.vmax, .9, .9, 4) : 99); Z.halt = L.steht ? 1 : 0; const fx = Math.sin(Z.kurs), fz = -Math.cos(Z.kurs), vorn = e => { const ex = e.x - Z.x, ez = e.z - Z.z; return [ex * fx + ez * fz, Math.abs(ex * -fz + ez * fx)]; };
    if (Z.tief < 1 && !Fahrgast.dabei) { const [rv, rq] = vorn(R); if (rv > -1 && rv < (tram ? 55 : 90) && rq < (tram ? 2 : 1.8) && Math.abs(R.y - Z.y) < 2.5 && !(Z.teile[0].L === Stadtbahn.L && R.y > Z.y + .6)) { soll = Math.min(soll, Math.sqrt(2 * (tram ? 2.2 : 3) * Math.max(0, rv - 5))); if (uhr > (Z.laeutet || 0) && !L.steht) { Z.laeutet = uhr + 2.2; Klang.bimmel(tram, rv); } } // Rad auf dem Gleis; auf dem Hochbahnsteig der U18 steht man auch dicht an der Kante sicher
      if (tram) for (const P of fahrzeuge) { const [vor, quer] = vorn(P); if (vor > 0 && vor < 30 && quer < (P.bus ? 2.3 : 1.9) && Math.abs(P.y - Z.y) < 2) soll = Math.min(soll, Math.sqrt(2 * 1.6 * Math.max(0, vor - 5))); }
      for (const Y of zuege) if (Y !== Z && Y.k === Z.k) for (const p of Y.punkte) { const [vor, quer] = vorn(p); if (vor > 0 && vor < (tram ? 60 : 160) && quer < 1.5 && Math.cos(p.kurs - Z.kurs) > .3 && Math.abs(p.y - Z.y) < 2) soll = Math.min(soll, Math.sqrt(2 * .9 * Math.max(0, vor - 7)) + p.v * .6); } }
    Z.v = Math.max(0, Z.v + klemme(soll - Z.v, -(tram ? 2.6 : 3.2) * dt, (tram ? 1.0 : .7) * dt)); if (Z.v < .13 && soll < .13) Z.v = 0; Z.s = Math.min(L.M.lang + (L.M.weiter && !tram ? Z.lang + 5 : 0), Z.s + Z.v * dt); /* am Kartenrand fährt der Zug hinaus */ stellen(Z);
  }
  const abbauen = Z => { for (const t of Z.teile) szene.remove(t.m); };

  // ---------- Busse: gelenkt wie Autos (P ist die Vorderachse), der Aufbau läuft an der Hinterachse nach
  function busBauen(N) {
    const M = N.F.M, klein = !!M.abruf, F = klein ? Linien.TAXIBUS : Linien.BUS, L = lauf(N), s = L.steht ? Math.max(1, M.bei[0] - F.VORN + .3) : N.s, a = L.weg.ort(s), P = { bus: true, klein, F, linie: L, bei: s + 4, q: { T: a.T, w: a.w }, eile: klein ? 1.2 : .95, farbe: 0, v: L.steht ? 0 : 7, roll: 0, licht: 0, nick: 0, aus: 0, wart: 0, frei: 0, weg2: 0, punkte: [], stau: 0 }; P.s = busSpur(P);
    P.x = a.x - a.uz * P.s; P.z = a.z + a.ux * P.s; P.kurs = Math.atan2(a.ux, -a.uz); P.y = Leben.hoehe(P.x, P.z, a.h); P.h = a.h; const b = L.weg.ort(Math.max(0, s - F.RAD)); P.hx = b.x - b.uz * P.s; P.hz = b.z + b.ux * P.s; if (Math.hypot(P.x - P.hx, P.z - P.hz) < 2) { P.hx = P.x - a.ux * F.RAD; P.hz = P.z - a.uz * F.RAD; }
    P.hy = Leben.hoehe(P.hx, P.hz, b.h); P.m = klein ? new THREE.Group() : new THREE.Mesh(Linien.bus(/^(75|9|SB9|DL|E4)/.test(M.linie) ? 1 : 0), dingMat); P.m.castShadow = P.m.receiveShadow = true; Linien.beschriften(P.m, klein ? 'taxi' : 'bus', M); /* der Taxibus selbst wird mit den Autos gezeichnet */ szene.add(P.m); busStellen(P); return P;
  }
  const busOrt = P => { const o = P.linie.weg.ort(P.bei); P.q.w = o.w; P.q.T = o.T; return o; };
  /** Abstand von der Straßenmitte: rechte Spur, vor engen Rechtskurven ausholen, an der Haltestelle an den Rand */
  function busSpur(P) {
    const W = P.linie.weg, M = P.linie.M; let sum = 0; for (const e of [-6, -3, 0, 3, 6]) { const s = P.bei + e, w = W.m(Math.round(s)); let o = w.b < 4.6 || w.einbahn && w.b < 5.6 ? 0 : w.einbahn || w.b >= 11 ? w.b / 2 - 1.9 : w.b / 4; const G = w.gleise; if (G) o = G[0] != null ? G[0] : Math.max(o, G[1] + 2.75); // im eigenen Gleis, nie im Gegengleis
      if (W.knick(s - 8, s + 8) > .8) o = Math.min(o, -.2); sum += o; } let s = sum / 5; const h = M.bei[P.linie.hi], w = W.m(Math.round(P.bei)); if (h != null && P.bei > h - 20 && P.bei < h + 5 && w.b >= 4.6 && w.k <= WOHN && !(w.gleise && w.gleise[0] != null)) s = Math.max(s, w.b / 2 - 1.55); return s;
  }
  function busTempo(P, soll, d, dt) {
    const L = P.linie, s = P.bei - d; P.sIst = s; soll = Math.min(soll, nachPlan(L, s, P.v, dt, 14, 4.5, P.klein ? 1.6 : 1, P.klein ? 4 : 10, .3 - P.F.VORN), L.weg.kurven(s, Math.max(P.v, 6), P.klein ? 2.4 : 1.5, P.klein ? 1.8 : 1.2, 3)); if (L.steht) { P.anAmpel = true; P.wart = 0; }
    if (!P.tief && P.v > .2) { const l = []; for (const e of [spiel.R, ...Leben.leute, ...Leben.raeder]) if (Math.abs(e.x - P.x) < 24 && Math.abs(e.z - P.z) < 24 && Math.abs(e.y - P.y) < 2) l.push(e); // wer in der Kurve auf unserem Weg steht, liegt nicht geradeaus
      if (l.length) for (let a = 4; a < 8 + P.v * P.v / 5; a += 1.5) { const o = L.weg.ort(s + a), x = o.x - o.uz * P.s, z = o.z + o.ux * P.s; if (l.some(e => Math.hypot(e.x - x, e.z - z) < 1.95)) { soll = Math.min(soll, Math.sqrt(2 * 2.8 * Math.max(0, a - 4.6)) * .85); break; } } }
    P.radRechts = P.radNeben; P.radNeben = false; if (P.radRechts && !L.steht && L.weg.knick(s - 5, s + 14) > .22 && (P.radWart = (P.radWart || 0) + dt) < 20) soll = Math.min(soll, P.v > 2 ? P.v - 2 : 0); else if (!P.radRechts) P.radWart = 0; return soll; // Rad rechts neben dem Bus: erst vorbeilassen, dann abbiegen
  }
  function busKoerper(P, zeit, v0, dt) {
    const o = P.linie.weg.ort(Math.max(0, P.sIst || 0)); P.h = o.h; let dx = P.x - P.hx, dz = P.z - P.hz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; P.hx = P.x - dx * P.F.RAD; P.hz = P.z - dz * P.F.RAD; const hh = P.linie.weg.ort(Math.max(0, (P.sIst || 0) - P.F.RAD)).h, t = Math.min(1, dt * 10), y1 = Leben.hoehe(P.x, P.z, P.h), y2 = Leben.hoehe(P.hx, P.hz, hh); P.y += (y1 - P.y) * (Math.abs(y1 - P.y) > 2 ? 1 : t); P.hy += (y2 - P.hy) * (Math.abs(y2 - P.hy) > 2 ? 1 : t);
    P.nick = Math.atan2(P.y - P.hy, P.F.RAD); P.licht = (zeit ? 1 : 0) + (P.v < v0 - .6 * dt || P.v < .2 ? 2 : 0); P.stau = P.v < .3 && !P.linie.steht && !P.anAmpel ? P.stau + dt : 0; if (P.bei > P.linie.M.lang - 1) { P.linie.ende += dt; P.v = Math.max(0, P.v - 3 * dt); } busStellen(P);
  }
  function busStellen(P) {
    const F = P.F, dx = (P.x - P.hx) / F.RAD, dz = (P.z - P.hz) / F.RAD, k = F.LANG / 2 - F.HINTEN; P.rumpf = Math.atan2(dx, -dz); P.mx = P.hx + dx * k; P.mz = P.hz + dz * k; P.m.position.set(P.mx, P.hy + (P.y - P.hy) * k / F.RAD, P.mz); P.m.visible = !(P.tief = P.linie.weg.ort(Math.max(0, (P.sIst ?? P.bei) + 2)).tief > 0 && P.linie.weg.ort(Math.max(0, (P.sIst ?? P.bei) - 8)).tief > 0); /* im Tunnel unter dem Hauptbahnhof */ P.m.rotation.set(0, Math.atan2(-dz, dx), P.nick, 'YXZ');
    P.punkte.length = 0; if (!P.tief) for (const e of P.klein ? [1.1, -1.1] : [5, 2.6, .2, -2.2, -4.4]) P.punkte.push({ x: P.mx + dx * e, z: P.mz + dz * e, y: P.y, v: P.v, kurs: P.rumpf, eile: 1, bus: !P.klein, klein: P.klein, von: P, wart: P.wart, haelt: P.linie.steht });
  }

  // ---------- Bestand
  const MAXL = stufe === 'niedrig' ? [2, 2, 1, 1, 1] : FERN || stufe === 'mittel' ? [3, 3, 2, 1, 1] : [4, 5, 2, 2, 2], fort = new Set(); // höchstens so viele Busse, Straßenbahnen, Züge, Taxibusse, durchfahrende Züge zugleich
  function linienverkehr(R, neu) {
    const bleibt = (e, x, z, L, lang) => { if (L.mit) return true; if (e.teile && e.s > L.M.lang + e.lang) { fort.add(L.F.id); return false; } const d = Math.hypot(x - R.x, z - R.z), spaet = L.hi < L.M.bei.length ? Fahrplan.zeitAm(L.tag) - L.F.t0 - L.F.P.soll[L.hi + L.M.rein] : 0; if (d > WEIT + 130 + lang) return false; if ((L.ende > 15 || spaet > 240 || e.stau > 45) && (!sichtbar(x, z) || L.ende > 240 && d > 40)) { fort.add(L.F.id); return false; } return true; };
    zuege = zuege.filter(Z => bleibt(Z, Z.x, Z.z, Z.linie, Z.lang) || abbauen(Z)); busse = busse.filter(P => bleibt(P, P.mx, P.mz, P.linie, 12) || szene.remove(P.m) && false); if (fort.size > 300) fort.clear();
    const da = new Set([...zuege, ...busse].map(e => e.linie.F.id)), kleine = busse.filter(P => P.klein).length, zahl = [busse.length - kleine, zuege.filter(Z => Z.tram).length, zuege.filter(Z => !Z.tram && !Z.fern).length, kleine, zuege.filter(Z => Z.fern).length];
    for (const N of Fahrplan.nahe(R.x, R.z, WEIT + 70, 150)) {
      const M = N.F.M, k = M.art, sorte = M.abruf ? 3 : k === 2 && !M.ids.length ? 4 : k, t = Fahrplan.zeitAm(N.tag) - N.F.t0 - N.F.P.soll[0]; if (zahl[sorte] >= MAXL[sorte] || da.has(N.F.id) || fort.has(N.F.id)) continue; const anfang = !M.rein && N.s <= M.bei[0] + .1; if (anfang && k === 0 && t < -45) continue;
      if (neu ? N.d < (anfang ? 4 : 14) : sichtbar(N.x, N.z) && !(anfang && t > -25)) continue; const T = kachelBei(N.x, N.z); if (!T || !T.fertig || !T.wege) continue;
      if (k) { const Z = zugBauen(N); if (Z.fern && !neu && Z.punkte.some(p => sichtbar(p.x, p.z)) || Z.punkte.some(p => zuege.some(Y => Y.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 2 && Math.abs(q.y - p.y) < 2)) || Math.hypot(p.x - R.x, p.z - R.z) < (anfang ? 1.9 : 5))) { abbauen(Z); continue; } zuege.push(Z); if (Z.tram) autos = autos.filter(a => !Z.punkte.some(p => Math.hypot(a.x - p.x, a.z - p.z) < 4)); }
      else { const P = busBauen(N); if (!P.tief && !P.linie.weg.m(Math.round(N.s)).treffer || P.punkte.some(p => Math.hypot(p.x - R.x, p.z - R.z) < (anfang ? 2.2 : 7) || autos.some(a => Math.hypot(a.x - p.x, a.z - p.z) < 6.5) || busse.some(B => B.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 5)) || zuege.some(Z => Z.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 2.6)))) { szene.remove(P.m); continue; } busse.push(P); }
      zahl[sorte]++;
    }
  }
  // ---------- U18 auf Ruf: ein zusätzlicher Zug außerhalb des Fahrplans, der von der Haltestelle aus ganz normal weiterfährt
  let rufe = 0; const u18 = new Map();
  /** Bahnsteig der U18, auf dem man steht: { M, i, da: kommt oder hält dort gerade ein Zug? } */
  function steig(R) {
    let best = null; for (const M of Fahrplan.muster) if (M.linie === 'U18' && (!u18.has(M.ziel) || u18.get(M.ziel).M === M)) {
      if (!u18.has(M.ziel)) { if ([...u18.values()].some(e => e.M.ids.join() === M.ids.join())) continue; u18.set(M.ziel, { M, weg: new Linien.Weg(M) }); } const { weg } = u18.get(M.ziel);
      for (let i = 0; i < M.bei.length - 1; i++) { const [x, z, ux, uz] = Fahrplan.punktBei(M, M.bei[i]), dx = R.x - x, dz = R.z - z; if (dx * dx + dz * dz > 3200) continue; for (let s = -48; s <= 48; s += 3) { const o = weg.ort(Math.max(0, M.bei[i] + s)), a = (R.x - o.x) * o.ux + (R.z - o.z) * o.uz, q = Math.abs((R.z - o.z) * o.ux - (R.x - o.x) * o.uz); if (Math.abs(a) < 1.8 && q > 1.3 && q < 8.5 && R.y > o.y + .55 && R.y < o.y + 1.7 && (!best || q < best.q)) best = { M, i, q }; } }
    }
    if (best) best.da = zuege.some(Z => Z.linie.M.linie === 'U18' && Z.linie.M.ids.join() === best.M.ids.join() && Z.s > best.M.bei[best.i] - 420 && Z.linie.hi <= best.i); return best;
  }
  function rufen(M, i, nah) {
    const { tag, sek } = Fahrplan.jetzt(), P = M.profile[0], anfang = !i && !M.rein; for (const d of anfang ? [0] : nah ? [nah, 150] : [110, 170, 250, 90]) {
      const s = anfang ? 0 : M.bei[i] + 28 - d; if (s < 0) continue; const an = Fahrplan.punktBei(M, s); if (d && !nah && d !== 90 && !Unten.schiene(an[0], an[1]) && sichtbar(an[0], an[1], 260)) continue; const F = { M, P, t0: sek + d / 14 + 14 - P.soll[i + M.rein], id: 'ruf:' + ++rufe }, Z = zugBauen({ F, s, tag });
      if (Z.punkte.some(p => zuege.some(Y => Y.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 3 && Math.abs(q.y - p.y) < 2)))) { abbauen(Z); continue; } zuege.push(Z); return Z;
    }
    return null;
  }
  /** Kommt oder hält an diesem Halt gerade ein Wagen dieser Linie in diese Richtung? */
  const kommt = (M, i) => [...busse, ...zuege].some(v => { const N = v.linie.M; if (N.linie !== M.linie) return false; const n = Fahrplan.halte[M.ids[i]][0], [, , ux, uz] = Fahrplan.punktBei(M, M.bei[i]), k = N.ids.findIndex((h, j) => { if (Fahrplan.halte[h][0] !== n) return false; const p = Fahrplan.punktBei(N, N.bei[j]); return p[2] * ux + p[3] * uz > .2; }); return k >= 0 && v.linie.hi <= k && (v.bus ? v.bei : v.s) > N.bei[k] - 500; });
  /** Bus, Straßenbahn oder Zug außerhalb des Fahrplans zum Halt i herbeirufen, den Zug a Meter hinter den Haltepunkt, also dorthin, wo man steht; er taucht möglichst außer Sicht auf und fährt danach ganz normal weiter */
  function herbei(M, i, a = 0) {
    const { tag, sek } = Fahrplan.jetzt(), P = M.profile[0], anfang = !i && !M.rein, bahn = M.art === 2, weg = i ? M.bei[i] - M.bei[i - 1] - 15 : 1e9, plaetze = (anfang ? [0] : bahn ? [300, 360, 240, 180] : [170, 240, 320, 120]).map(d => anfang ? 0 : M.bei[i] + (bahn ? a : 0) - d).filter(s => s >= 0); if (!anfang && !plaetze.length) plaetze.push(0); if (!bahn) plaetze.sort((a, b) => (M.bei[i] - a > weg) - (M.bei[i] - b > weg)); // lieber hinter dem vorigen Halt, sonst hält er dort noch einmal
    for (const zwang of [false, true]) for (const s of plaetze) {
      const [x, z] = Fahrplan.punktBei(M, s), tief = M.tief.some(([a, b]) => s > a && s < b) && !Unten.schiene(x, z); if (!zwang && !anfang && !tief && sichtbar(x, z, 260)) continue;
      const N = { F: { M, P, t0: sek + (M.bei[i] - s) / 13 + (anfang ? 20 : 14) - P.soll[i + M.rein], id: 'ruf:' + ++rufe }, s, tag }, voll = (p, l, d) => l.some(Y => Y.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < d && Math.abs(q.y - p.y) < 2));
      if (M.art) { const Z = zugBauen(N); if (Z.punkte.some(p => voll(p, zuege, 3))) { abbauen(Z); continue; } if (Z.tram) autos = autos.filter(a => !Z.punkte.some(p => Math.hypot(a.x - p.x, a.z - p.z) < 4)); if (bahn && a) Z.zu = [i, a]; zuege.push(Z); return Z; }
      const B = busBauen(N); if (!B.tief && !B.linie.weg.m(Math.round(s)).treffer || B.punkte.some(p => Math.hypot(p.x - spiel.R.x, p.z - spiel.R.z) < 2.2 || voll(p, busse, 5) || voll(p, zuege, 2.6))) { szene.remove(B.m); continue; } autos = autos.filter(a => !B.punkte.some(p => Math.hypot(a.x - p.x, a.z - p.z) < 6.5)); busse.push(B); return B;
    }
    return null;
  }
  function bestand(R, zeit) {
    const neu = !zuletzt || Math.hypot(zuletzt[0] - R.x, zuletzt[1] - R.z) > 120; zuletzt = [R.x, R.z]; autos = autos.filter(P => !P.weg && Math.hypot(P.x - R.x, P.z - R.z) < WEIT + 25 && !(P.q.T && P.q.T.weg) || P.dienst && Dienste.weg(P)); const menge = zeit === 2 ? .4 : zeit === 1 ? .85 : 1;
    linienverkehr(R, neu);
    const setzen = (gewicht, ziel, da) => { for (let n = 0, m = neu ? 24 : 2; n < m && da < ziel; n++) { const q = Leben.stelle(R.x, R.z, neu ? 18 : WEIT * .62, WEIT, gewicht); if (!q) return; if (q.w.einbahn) q.r = 1; if (n === 0) ziel = Math.min(ziel, Math.max(1, q.dichte * VIEL * menge)); if (da >= ziel) return; const P = wagen(q); if (autos.some(a => Math.hypot(a.x - P.x, a.z - P.z) < 13) || busse.some(b => Math.hypot(b.mx - P.x, b.mz - P.z) < 17)) continue; autos.push(P); da++; } };
    const bahn = autos.filter(P => P.q.w.k === AUTOBAHN).length; setzen(w => strasse(w) && w.k !== AUTOBAHN ? w.k === HAUPT ? .9 : .28 : 0, MAX * menge, autos.filter(P => !P.dienst).length - bahn); setzen(w => w.k === AUTOBAHN ? 1.3 : 0, MAXBAHN * menge, bahn); const D = Dienste.bestand(R, zeit, neu, autos, wagen, sichtbar); if (D) autos.push(D); const E = Rettung.bestand(R, neu, autos, wagen, sichtbar); if (E) autos.push(E);
    for (const [e, b] of belegt) if (b.bis < uhr) belegt.delete(e);
  }
  function schildAufDach(G, [u, h], n, x0, z0) { const w = Math.PI / 2 - G.kurs, c = Math.cos(w), s = Math.sin(w), cn = Math.cos(G.nick), sn = Math.sin(G.nick), v = u * cn - h * sn; dach.instanceMatrix.array.set([c * cn, sn, -s * cn, 0, -c * sn, cn, s * sn, 0, s, 0, c, 0, G.x - x0 + c * v, G.y + u * sn + h * cn, G.z - z0 - s * v, 1], n * 16); }
  let draengTakt = 0;
  /** Steht ein gerufener Bus oder Zug hinter einem anderen fest, der auf seine Abfahrtszeit wartet, fährt der vordere gleich los */
  function draengeln(dt) {
    if ((draengTakt -= dt) > 0) return; draengTakt = 1; const alle = [...busse, ...zuege].filter(V => V.linie); for (const V of alle) { if (!String(V.linie.F.id).startsWith('ruf:') || V.linie.steht || Math.abs(V.v) > .6) continue; const p = V.punkte[0]; for (const W of alle) { if (W === V || !W.linie.steht || W.linie.gast || W.linie.mit) continue; if (W.punkte.some(q => Math.hypot(q.x - p.x, q.z - p.z) < (V.linie.M.art ? 60 : 34))) W.linie.eilt = 3; } }
  }
  function bild(dt, R, zeit) {
    draengeln(dt);
    if (!netze) { if (!vorrat.nah0) return; aufbauen(); } uhr += dt; Fahrplan.takt(dt); if (uhr > suche) { suche = uhr + .45; bestand(R, zeit); }
    const ich = { x: R.x, z: R.z, y: R.y, v: R.v, kurs: R.kurs, rad: true, ich: true }, hindernisse = [...(Fahrgast.dabei ? [] : [ich]), ...(fahrzeuge = [...autos.flatMap(P => P.punkte || P), ...busse.flatMap(P => P.punkte)]), ...zuege.flatMap(Z => Z.punkte)]; for (const P of Mit.dabei ? Mit.punkte() : []) hindernisse.push({ x: P.x, z: P.z, y: P.y, v: P.v, kurs: P.kurs, rad: true }); for (const P of Leben.raeder) hindernisse.push({ x: P.x, z: P.z, y: P.y, v: P.v, kurs: P.kurs, rad: true }); for (const P of Leben.leute) if (!P.fest) hindernisse.push(P); for (const P of Dienste.leute) if (P.tut !== 'mit') hindernisse.push(P); const x0 = Math.round(R.x / 200) * 200, z0 = Math.round(R.z / 200) * 200; if (dt) { for (const P of autos) { fahren(P, dt, R, zeit, hindernisse); if (P.dienst) Dienste.takt(P, dt, R); } for (const P of busse) fahren(P, dt, R, zeit, hindernisse); for (const Z of zuege) ziehen(Z, dt, R); }
    for (const a of netze) for (const g of a) g.n = 0; let laut = 0, seite = 0, sn = 0, dn = 0; for (const P of [...autos, ...busse]) { if (P.tief) continue; const d = Math.hypot(P.x - kam.position.x, P.z - kam.position.z); if (!P.dienst && (!P.bus || P.klein)) { const art = P.klein ? 2 : P.art, [n, f] = netze[art], G = P.klein ? { x: P.mx, y: P.m.position.y, z: P.mz, kurs: P.rumpf, nick: P.nick, farbe: TAXI.farbe, roll: P.roll, licht: P.licht } : P; (d < NAH && n.n < n.max ? n : f).dazu(G, x0, z0); if ((P.taxi || P.klein) && dn < 16) schildAufDach(G, TAXI.dach[art], dn++, x0, z0); } const l = (.25 + P.v / 14) * (P.bus && !P.klein ? 1.7 : 1) / (1 + d * d * .012); if (l > .01) { const k = Math.atan2(P.x - R.x, -(P.z - R.z)) - R.kurs; laut += l; seite += Math.sin(k) * l; }
      if (zeit && sn < schein.instanceMatrix.count) { const A = schein.instanceMatrix.array, k = sn++ * 16, w = Math.PI / 2 - P.kurs, c = Math.cos(w), s = Math.sin(w), cn = Math.cos(P.nick), si = Math.sin(P.nick); A.set([c * cn, si, -s * cn, 0, 0, 1, 0, 0, s, 0, c, 0, P.x - x0, P.y, P.z - z0, 1], k); } }
    for (const a of netze) for (const g of a) g.fertig(x0, z0); dach.position.set(x0, 0, z0); dach.count = dn; dach.visible = dn > 0; if (dn) dach.instanceMatrix.needsUpdate = true; schein.position.set(x0, 0, z0); schein.count = sn; schein.visible = sn > 0; if (sn) schein.instanceMatrix.needsUpdate = true;
    let zl = 0; for (const Z of zuege) { let d = 1e9; for (const p of Z.punkte) d = Math.min(d, Math.hypot(p.x - R.x, p.z - R.z)); zl = Math.max(zl, (.1 + Z.v / Z.vmax) / (1 + d * d * .004) * (Z.tram ? .7 : 1.2)); } Klang.verkehr(laut, laut ? seite / laut : 0, zl);
  }
  /** Steht oder fährt hier gerade etwas, in das man nicht hineinfahren soll? */
  function blockt(x, z, y) { if (!besetzt(x, z, y)) return false; const R = spiel.R, a = besetzt(R.x, R.z, y); return !a || (x - a.x) ** 2 + (z - a.z) ** 2 < (R.x - a.x) ** 2 + (R.z - a.z) ** 2; } // wer schon drinsteckt, kommt immer heraus
  function besetzt(x, z, y) {
    const W = Rettung.trifft(x, z, y); if (W) return W;
    for (const P of autos) { if (P.dienst) { if (Dienste.trifft(P, x, z, y)) return { x: P.mx, z: P.mz }; continue; } const dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz > 9 || Math.abs(P.y - y) > 1.8) continue; const s = Math.sin(P.kurs), c = -Math.cos(P.kurs); if (Math.abs(dx * s + dz * c) < 2.25 && Math.abs(dx * -c + dz * s) < 1.0) return P; }
    for (const P of busse) { if (P.tief) continue; const dx = x - P.mx, dz = z - P.mz; if (dx * dx + dz * dz > 42 || Math.abs(P.y - y) > 2.4) continue; const s = Math.sin(P.rumpf), c = -Math.cos(P.rumpf); if (Math.abs(dx * s + dz * c) < P.F.LANG / 2 + .1 && Math.abs(dx * -c + dz * s) < P.F.HALB + .12) return { x: P.mx, z: P.mz }; }
    for (const Z of zuege) for (const p of Z.punkte) if (Math.abs(p.y - y) < 2.5 && (x - p.x) ** 2 + (z - p.z) ** 2 < 2.4) return p; return null;
  }
  return { laden, bild, blockt, steig, rufen, kommt, herbei, gruen, get staende() { return staende; }, get autos() { return autos; }, get busse() { return busse; }, /** Autos und die Stücke der Busse */ get fahrzeuge() { return fahrzeuge; }, get zuege() { return zuege; }, /** Alle Linienfahrzeuge */ get linien() { return [...busse, ...zuege]; },
    /** Nach einem Sprung der Uhr: alle Linienfahrzeuge neu nach Plan aufstellen */ linienNeu() { for (const P of busse) szene.remove(P.m); for (const Z of zuege) abbauen(Z); busse = []; zuege = []; fort.clear(); zuletzt = null; } };
})();
