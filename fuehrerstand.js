'use strict';
// Selbst fahren: Wer in der U 18 oder in der Straßenbahn sitzt, kann in den Führerstand wechseln. „Treten“ gibt Fahrstrom, „Bremse“ bremst. Steht der Zug richtig an der Haltestelle, gehen die Türen von selbst auf. Wie im Original passt eine Fahrsperre auf: Vor Kurven, stehenden Zügen und am Ende der Strecke bremst sie, wenn man zu schnell ist.
const Fuehrerstand = (() => {
  const $ = id => document.getElementById(id), klemme = (v, a, b) => Math.min(b, Math.max(a, v)), OFFEN = 5.5; let Z = null, L = null, spiel = {}, gas = false, brems = false, laeuft = true, strom = 0, druck = 0, tuer = 0, warnt = 0, grund = '', profil = [], frei = { d: 999, v: 0 }, freiTakt = 0, kamVor = 0, uhr = 0, halte = 0, genau = 0, u18 = true;
  const kurz = i => (Fahrplan.halte[L.M.ids[i]] || [L.M.ziel])[0].replace('Mülheim Hauptbahnhof', 'Hauptbahnhof'), ziel = i => Math.min(L.M.bei[i] + Z.mehr, L.M.lang - .2), letzter = () => L.hi >= L.M.bei.length - 1, spielraum = () => u18 ? 12 : 8;

  // ---------- Strecke
  /** Erlaubtes Tempo in km/h je zehn Meter: 80 auf freier Strecke, 70 im Tunnel, in Kurven je nach Halbmesser */
  function grenzen(z) {
    const { weg, M } = z.linie, n = Math.ceil(M.lang / 10) + 1, oben = u18 ? 80 : 50, unten = u18 ? 30 : 15, kurz = u18 ? 22 : 9, roh = [];
    for (let i = 0; i < n; i++) { const s = i * 10, w = Math.abs(weg.knick(s - 12, s + 12)); roh.push(Math.min(M.tief.some(([a, b]) => s > a && s < b) ? Math.min(oben, 70) : oben, w < .04 ? oben : Math.max(unten, Math.floor(Math.sqrt(24 / w) * .36) * 10))); }
    const p = roh.map((_, i) => Math.min(...roh.slice(Math.max(0, i - 2), i + 3)));
    for (let a = 0; a < n;) { let b = a; while (b < n && p[b] === p[a]) b++; const nachbar = [p[a - 1], p[b]].filter(q => q < p[a]); if (nachbar.length && b - a < (nachbar.length > 1 ? kurz : 8)) { p.fill(Math.max(...nachbar), a, b); while (a && p[a - 1] === p[a]) a--; } else a = b; } // für ein paar Meter lohnt kein schnelleres Schild
    return p;
  }
  const schild = s => profil[klemme(Math.floor(s / 10), 0, profil.length - 1)];
  /** Es gilt, bis auch der letzte Wagen vorbei ist */
  const erlaubt = () => { let e = 99; for (let s = Z.s; s > Z.s - Z.lang; s -= 10) e = Math.min(e, schild(Math.max(0, s))); return e; };
  function naechstes() { const j = schild(Z.s); for (let d = 0; d < 400; d += 10) { const w = schild(Z.s + d); if (w < j) return { v: w, d: Math.max(0, Math.floor(Z.s / 10) * 10 + d - Z.s) }; } return null; }

  // ---------- Fahren; ruft verkehr.js statt des Fahrplans auf
  function fahren(z, dt, voraus) {
    if (!laeuft) return; uhr += dt; const M = L.M, n = M.bei.length;
    if (L.steht) {
      z.v = strom = 0; druck = 1; if (tuer > 0) { if (gas) tuer = Math.min(tuer, 1); if ((tuer -= dt) <= 0) { tuer = 0; if (!letzter()) { spiel.melde('Türen zu, Fahrt frei'); if (Klang.gong) Klang.gong(1); } } return; }
      if (!gas || letzter()) return; L.steht = false; L.wartet = 0; L.hi++; tafelSetzen();
    }
    strom += klemme((gas && !brems ? 1 : 0) - strom, -3 * dt, 1.5 * dt); druck = brems ? Math.min(1.5, Math.max(druck, .35) + dt * 1.1) : Math.max(0, druck - dt * 3); if ((freiTakt -= dt) < 0) { freiTakt = .2; frei = voraus(z, Math.min(260, 60 + z.v * z.v / 1.6)); } else frei.d -= (z.v - frei.v) * dt;
    const v = z.v, schluss = Math.min(M.lang - .2, ziel(n - 1) + 5); let sicher = Math.sqrt(2.1 * Math.max(0, schluss - z.s)) + .1, warum = 'Ende der Strecke'; const nimm = (w, t) => { if (w < sicher) { sicher = w; warum = t; } };
    nimm(erlaubt() / 3.6 + 2.2, 'Zu schnell'); for (let d = 10; d < 400; d += 10) { const e = schild(z.s + d) / 3.6; if (e < 22) nimm(Math.sqrt(e * e + 2 * Math.max(0, d - 6)) + 2.2, 'Zu schnell für die Kurve'); } nimm(Math.sqrt(2.2 * Math.max(0, frei.d - 9)) + frei.v * .9, u18 ? 'Rotes Signal, vor dir steht ein Zug' : 'Achtung, da steht jemand im Gleis');
    const hilft = v > sicher; if (hilft && v - sicher > .25 && uhr > warnt) { warnt = uhr + 7; spiel.melde(warum + ': die Bahn bremst selbst'); } if (hilft) grund = warum; else if (v < sicher - 1) grund = '';
    const o = z.linie.weg, steigung = (o.ort(z.s).y - o.ort(Math.max(0, z.s - 12)).y) / 12; let a = (hilft ? 0 : strom * Math.min(1.15, 9.5 / Math.max(v, 1))) - druck * 1.15 - (hilft ? klemme((v - sicher) * 1.6 + .9, .9, 2.4) : 0); if (v > .1) a -= .03 + v * v * .0004 + klemme(steigung, -.05, .05) * 4;
    z.v = Math.max(0, v + a * dt); if (z.v < .06 && !gas) z.v = 0; z.s += z.v * dt; if (z.s >= schluss) { z.s = schluss; z.v = 0; }
    const d = ziel(L.hi) - z.s; if (!z.v && (!gas || letzter() && d < 1) && Math.abs(d) <= spielraum()) return halten(d);
    if (d < -spielraum() - 1 && !letzter()) { spiel.melde(kurz(L.hi) + ' ausgelassen. Nächster Halt: ' + kurz(L.hi + 1)); L.hi++; tafelSetzen(); }
  }
  function halten(d) {
    const c = Math.abs(d); L.steht = true; L.wartet = 0; tuer = OFFEN; halte++; if (c <= 2) genau++; if (Klang.gong) Klang.gong();
    spiel.melde(letzter() ? `Endstation. ${genau} von ${halte} Mal punktgenau gehalten` : c <= 2 ? 'Punktgenau gehalten!' : c <= 6 ? 'Gut gehalten' : `Gehalten, ${Math.round(c)} Meter ${d > 0 ? 'zu früh' : 'zu weit'}`);
  }

  // ---------- Übernehmen und abgeben
  const darf = v => !v.F && v.linie.M.art === 1;
  function nehmen(v) {
    if (Z) ab(true); else { kamVor = spiel.kamera(); halte = genau = 0; } Z = v; L = v.linie; u18 = Stadtbahn.ist(L.M); L.fuehrt = fahren; strom = druck = 0; tuer = L.steht ? 1.5 : 0; frei = { d: 999, v: 0 }; warnt = uhr + 3; profil = grenzen(v); spiel.kamera(2); document.body.classList.add('fuehrer'); tafelSetzen(); takt = 0; spiel.melde(FERN ? '„Treten“ gibt Strom, „Bremse“ hält an' : 'Hoch gibt Strom, runter bremst');
  }
  function ab(wechsel) { if (!Z) return; L.fuehrt = null; L.wartet = 0; Z = L = null; if (tafel) tafel.visible = false; if (wechsel) return; if (spiel.kamera() === 2) spiel.kamera(kamVor); document.body.classList.remove('fuehrer'); if (Klang.antrieb) Klang.antrieb(0, 0); zeigen(false); }

  // ---------- Haltetafel, ein Stück hinter dem Haltepunkt: So sieht man sie vom Führerstand aus noch, wenn man richtig steht
  let tafel = null;
  function tafelSetzen() {
    if (!tafel) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#111'; g.fillRect(17, 13, 9, 38); g.fillRect(38, 13, 9, 38); g.fillRect(24, 28, 16, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      tafel = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), pbr({ map: t, roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35, side: THREE.DoubleSide })), m = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.1, .06), pbr({ color: '#4c5357', roughness: .6 })); p.position.set(0, 2.1, 0); m.position.set(0, 1.05, -.05); tafel.add(p, m); szene.add(tafel); }
    const o = L.weg.ort(ziel(L.hi)), y = o.y + (u18 ? Stadtbahn.BODEN : 0), wo = q => [o.x + o.ux * 4.5 - o.uz * q, o.z + o.uz * 4.5 + o.ux * q], steig = q => { const [x, z] = wo(q); return Unten.boden(x, z, y + .3) ? y : Leben.hoehe(x, z, y + .3); }; let q = u18 ? 2.3 : 1.9, h = steig(q); if (u18 && Math.abs(steig(-q) - y) < Math.abs(h - y) - .1) { q = -q; h = steig(q); } if (Math.abs(h - y) > 1.6) h = y - (u18 ? Stadtbahn.BODEN : 0);
    const [x, z] = wo(q); tafel.position.set(x, h, z); tafel.rotation.y = Math.atan2(-o.ux, -o.uz); tafel.visible = true;
  }

  // ---------- Pult und Fensterrahmen als Bild über dem Spiel, nur beim Blick nach vorn
  let raum = null, fest, pult, da = false, gross = '', takt = 0, X = null;
  function zeigen(an) { if (an === da) return; da = an; if (raum) raum.style.display = an ? '' : 'none'; document.body.classList.toggle('pult', an); }
  function masse() {
    const W = innerWidth, H = innerHeight; if (FERN && H > W) { const r = Math.min(64, W * .16), fuss = 146; return { W, H, r, dh: fuss + 2 * r + 34, cy: fuss + r + 8, b: Math.min(W - 16, 430), hebel: false }; }
    const dh = FERN && H < 520 ? Math.max(116, H * .3) : klemme(H * .27, 128, 220), r = dh * .41, b = FERN ? Math.min(W - 2 * 194, 520) : Math.min(W - 40, r * 6.6); return { W, H, r, dh, cy: dh * .48, b, hebel: W - b > 600 };
  }
  function bauen() {
    if (!raum) { raum = document.createElement('div'); raum.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:-1;overflow:hidden;display:none'; fest = document.createElement('canvas'); pult = document.createElement('canvas'); for (const c of [fest, pult]) { c.style.cssText = 'position:absolute;left:0;bottom:0'; raum.append(c); } $('jahr').parentElement.prepend(raum); const d = raum.nextElementSibling; if (d && d.tagName === 'CANVAS' && !d.id) d.after(raum); /* über dem Tunnelbild */ }
    X = masse(); const { W, H, dh, r, cy, b } = X, k = X.k = Math.min(FERN ? 1.5 : 2, devicePixelRatio || 1), g = fest.getContext('2d'); fest.width = W * k; fest.height = H * k; fest.style.width = W + 'px'; fest.style.height = H + 'px'; pult.width = W * k; pult.height = (dh + 20) * k; pult.style.width = W + 'px'; pult.style.height = dh + 20 + 'px'; document.body.style.setProperty('--pult', Math.round(dh) + 'px');
    g.setTransform(k, 0, 0, k, 0, 0); const p = klemme(W * .03, 9, 46), o = klemme(H * .035, 8, 34), y0 = H - dh, lauf = (y1, y2, ...f) => { const v = g.createLinearGradient(0, y1, 0, y2); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
    const scheibe = () => { g.moveTo(p + 20, o); g.lineTo(W - p - 20, o); g.quadraticCurveTo(W - p, o, W - p, o + 20); g.lineTo(W - p * 1.7, y0 + 24); g.quadraticCurveTo(W / 2, y0 - 6, p * 1.7, y0 + 24); g.lineTo(p, o + 20); g.quadraticCurveTo(p, o, p + 20, o); };
    g.beginPath(); g.rect(0, 0, W, H); scheibe(); const s = g.createLinearGradient(0, 0, W, 0); s.addColorStop(0, '#4d555a'); s.addColorStop(p * 1.3 / W, '#2a2f32'); s.addColorStop(1 - p * 1.3 / W, '#2a2f32'); s.addColorStop(1, '#4d555a'); g.fillStyle = s; g.fill('evenodd'); g.beginPath(); scheibe(); g.closePath(); g.strokeStyle = '#0a0c0d'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#7a848a55'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#15181a'; g.lineCap = 'round'; g.lineWidth = klemme(W * .004, 2.5, 6); g.beginPath(); g.moveTo(W * .5, y0 + 12); g.lineTo(W * .2, y0 + 1); g.stroke(); g.lineWidth *= .55; g.beginPath(); g.moveTo(W * .43, y0 + 3); g.lineTo(W * .14, y0 - 8); g.stroke(); // Scheibenwischer
    const tisch = () => { g.beginPath(); g.moveTo(0, y0 + 26); g.quadraticCurveTo(W / 2, y0 - 8, W, y0 + 26); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); }; tisch(); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 14; g.fillStyle = lauf(y0, H, '#5d666b', '#3d4448', '#2b3033', '#1c1f21'); g.fill(); g.restore(); g.save(); tisch(); g.clip(); g.fillStyle = '#ffffff10'; g.beginPath(); g.moveTo(0, y0 + 30); g.quadraticCurveTo(W / 2, y0 - 4, W, y0 + 30); g.lineTo(W, y0 + 38); g.quadraticCurveTo(W / 2, y0 + 5, 0, y0 + 38); g.fill(); g.restore();
    g.save(); g.shadowColor = '#000c'; g.shadowBlur = 16; g.shadowOffsetY = 4; g.fillStyle = lauf(H - cy - r - 10, H - cy + r + 10, '#23282b', '#101214'); g.beginPath(); g.roundRect(W / 2 - b / 2, H - cy - r - 9, b, 2 * r + 18, 14); g.fill(); g.restore(); g.strokeStyle = '#6c757a'; g.lineWidth = 1.2; g.stroke();
    if (X.hebel) { // rechts Schalter und Leuchtmelder, links der Fahrhebel (bewegt sich, siehe zeichnen)
      const x = W / 2 + b / 2 + 34, y = H - cy; ['#2f9e4f', '#d8a21a', '#e8e8e4'].forEach((f, i) => { const q = x + i * 38; if (q > W - 24) return; g.fillStyle = '#0e1011'; g.beginPath(); g.arc(q, y - r * .42, 13, 0, 7); g.fill(); const v = g.createRadialGradient(q - 3, y - r * .42 - 3, 1, q, y - r * .42, 10); v.addColorStop(0, '#fff'); v.addColorStop(.35, f); v.addColorStop(1, '#222'); g.fillStyle = v; g.beginPath(); g.arc(q, y - r * .42, 9.5, 0, 7); g.fill(); });
      for (let i = 0; i < 3; i++) { const q = x + i * 38; if (q > W - 24) break; g.fillStyle = '#0e1011'; g.beginPath(); g.roundRect(q - 10, y + r * .1, 20, 32, 4); g.fill(); g.fillStyle = lauf(y + r * .1, y + r * .1 + 32, '#8b9499', '#3d4549'); g.beginPath(); g.roundRect(q - 7, y + r * .1 + (i % 2 ? 14 : 3), 14, 15, 3); g.fill(); } }
  }
  /** Tacho, Anzeigen und Hebel */
  function zeichnen() {
    const { W, dh, r, cy, b, k } = X, g = pult.getContext('2d'), hoch = dh + 20, my = hoch - cy, mx = W / 2, MAX = u18 ? 100 : 60, v = Z.v * 3.6, e = erlaubt(), kom = naechstes(), d = ziel(L.hi) - Z.s, w = q => (135 + 270 * klemme(q / MAX, 0, 1)) * Math.PI / 180, text = (t, x, y, px, f, fett = 700, art = 'center', breit) => { g.font = `${fett} ${px}px Overpass,sans-serif`; g.fillStyle = f; g.textAlign = art; g.fillText(t, x, y, breit); };
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, hoch); g.textBaseline = 'middle';
    // Tacho
    g.fillStyle = '#0a0c0d'; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); g.strokeStyle = '#9aa4a9'; g.lineWidth = r * .05; g.beginPath(); g.arc(mx, my, r * .975, 0, 7); g.stroke(); g.lineWidth = r * .07; g.strokeStyle = '#c3272b'; g.beginPath(); g.arc(mx, my, r * .87, w(e), w(MAX)); g.stroke(); g.strokeStyle = '#2f9e4f'; g.beginPath(); g.arc(mx, my, r * .87, w(0), w(e)); g.stroke();
    for (let q = 0; q <= MAX; q += u18 ? 10 : 5) { const a = w(q), c = Math.cos(a), s = Math.sin(a), voll = q % (u18 ? 20 : 10) === 0; g.strokeStyle = '#e9edef'; g.lineWidth = voll ? 2 : 1; g.beginPath(); g.moveTo(mx + c * r * .82, my + s * r * .82); g.lineTo(mx + c * r * (voll ? .7 : .75), my + s * r * (voll ? .7 : .75)); g.stroke(); if (voll) text(q, mx + c * r * .55, my + s * r * .55 + 1, r * .19, '#dfe5e8', 600); }
    text(Math.round(v), mx, my + r * .52, r * .34, v > e + 3 ? '#ff6a5e' : '#fff', 800); text('km/h', mx, my + r * .78, r * .15, '#aab4b9', 600); { const a = w(v); g.strokeStyle = '#ffb21a'; g.lineCap = 'round'; g.lineWidth = r * .055; g.beginPath(); g.moveTo(mx - Math.cos(a) * r * .14, my - Math.sin(a) * r * .14); g.lineTo(mx + Math.cos(a) * r * .8, my + Math.sin(a) * r * .8); g.stroke(); g.fillStyle = '#2c3235'; g.beginPath(); g.arc(mx, my, r * .11, 0, 7); g.fill(); }
    // links: wie weit noch bis zur Haltetafel
    const lx = mx - b / 2 + 9, lb = b / 2 - r - 18, ly = my - r + 1, lh = 2 * r - 2, feld = x => { g.fillStyle = '#06202c'; g.beginPath(); g.roundRect(x, ly, lb, lh, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke(); }, px = klemme(Math.min(lb * .125, lh * .15), 10, 18); feld(lx);
    const c = lx + lb / 2, rein = lb - 12, noetig = d > 0 ? Z.v * Z.v / 2 / Math.max(1, d) : 0, steht = L.steht, rat = steht ? tuer > 0 ? 'Türen offen' : letzter() ? 'Endstation' : 'Abfahrt!' : grund ? 'Sicherung bremst' : noetig > .72 ? 'Jetzt bremsen' : Z.v < .1 && d > spielraum() && d < 60 ? 'Noch vorziehen' : '';
    text(steht ? 'Haltestelle' : 'Nächster Halt', c, ly + lh * .13, px * .82, '#8fc3d6', 600, 'center', rein); text(kurz(L.hi), c, ly + lh * .31, px * 1.12, '#fff', 700, 'center', rein); text(steht ? '' : d > 995 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.abs(d) < 30 ? Math.abs(d).toFixed(0) + ' m' : Math.round(d / 10) * 10 + ' m', c, ly + lh * .52, px * 1.65, '#ffd84a', 800, 'center', rein); if (rat) text(rat, c, ly + lh * (steht ? .55 : .7), px * (steht ? 1.3 : 1.02), rat[0] === 'T' || rat[0] === 'A' ? '#7fe08f' : '#ff9d3c', 700, 'center', rein);
    if (!steht) { const f = q => lx + lb - 12 - (lb - 24) * .12 - (lb - 24) * .88 * Math.sign(q) * Math.sqrt(Math.min(1, Math.abs(q) / 800)), y = ly + lh * .88; g.strokeStyle = '#3c6473'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx + 12, y); g.lineTo(lx + lb - 12, y); g.stroke(); g.strokeStyle = '#49c265'; g.lineWidth = 9; g.lineCap = 'butt'; g.beginPath(); g.moveTo(f(4), y); g.lineTo(f(-4), y); g.stroke(); const x = f(klemme(d, -12, 800)); g.fillStyle = u18 ? '#f2c500' : '#fff'; g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x - 5, y - 7); g.lineTo(x - 5, y + 7); g.fill(); }
    // rechts: erlaubtes Tempo, das nächste Schild, Türen und Signal
    const rx = mx + r + 9, m = rx + lb / 2; feld(rx); const tafel_ = (t, x, y, q) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = '#d2232a'; g.lineWidth = q * .24; g.beginPath(); g.arc(x, y, q * .86, 0, 7); g.stroke(); text(t, x, y + q * .08, q * .92, '#111', 800); }, R = Math.min(lh * .25, lb * .23), naht = kom && kom.d < Math.max(120, Z.v * 12); tafel_(e, naht ? rx + lb * .3 : m, ly + lh * .33, R); if (naht) { tafel_(kom.v, rx + lb * .73, ly + lh * .27, R * .66); text(kom.d < 8 ? 'jetzt' : 'in ' + Math.ceil(kom.d / 10) * 10 + ' m', rx + lb * .73, ly + lh * .49, px * .8, '#cfe4ec', 600, 'center', lb * .46); }
    const lampe = (x, an, f, t) => { g.fillStyle = an ? f : '#17333d'; if (an) { g.shadowColor = f; g.shadowBlur = 8; } g.beginPath(); g.arc(x, ly + lh * .72, px * .42, 0, 7); g.fill(); g.shadowBlur = 0; text(t, x, ly + lh * .88, px * .74, an ? '#fff' : '#6d8a94', 600, 'center', lb * .46); }; lampe(rx + lb * .28, tuer > 0, '#ffb21a', 'Türen'); const rot = frei.d < Math.max(70, Z.v * 9); lampe(rx + lb * .72, true, rot ? '#ff3b30' : '#3ddc68', rot ? 'Halt' : 'frei');
    if (X.hebel) { const hx = mx - b / 2 - 62, l = r * .82, q = klemme(strom - druck / 1.5, -1, 1), y = my - q * l * .82; g.fillStyle = '#0b0d0e'; g.beginPath(); g.roundRect(hx - 9, my - l - 8, 18, 2 * l + 16, 9); g.fill(); g.strokeStyle = '#596267'; g.lineWidth = 1; g.stroke(); text('Fahren', hx - 36, my - l * .8, 13, '#c5ced2', 600, 'right'); text('Bremsen', hx - 36, my + l * .8, 13, '#c5ced2', 600, 'right'); g.fillStyle = '#7d878c'; g.fillRect(hx - 4, Math.min(y, my), 8, Math.abs(y - my)); const G = g.createLinearGradient(hx - 26, y - 10, hx - 26, y + 12); G.addColorStop(0, '#5b1a1a'); G.addColorStop(.3, '#c2302c'); G.addColorStop(1, '#5a1414'); g.fillStyle = G; g.beginPath(); g.roundRect(hx - 27, y - 10, 54, 21, 10); g.fill(); }
  }
  /** Jedes Bild, solange man fährt */
  function bild(dt, zeit, an, tief) {
    laeuft = an; const innen = spiel.kamera() === 2 && an; if (Klang.antrieb) Klang.antrieb(an ? Z.v : 0, strom); if (innen) { const g = innerWidth + 'x' + innerHeight + devicePixelRatio; if (g !== gross || !raum) { gross = g; bauen(); takt = 0; } } zeigen(innen); if (!innen) return;
    const q = -Math.tan(klemme(Fahrgast.seite, -1.3, 1.3)) * innerHeight / 2 / Math.tan(kam.fov * Math.PI / 360); raum.style.transform = Math.abs(q) > .5 ? `translateX(${q.toFixed(1)}px)` : ''; const hell = tief || zeit === 2 ? .5 : zeit === 1 ? .75 : 1; if (fest.hell !== hell) { fest.hell = hell; fest.style.filter = hell < 1 ? `brightness(${hell})` : ''; }
    if ((takt -= dt) <= 0) { takt = FERN ? .09 : .05; zeichnen(); }
  }
  return { nehmen, ab, bild, darf, setzen: (g, b) => { gas = g; brems = b; }, melder: s => { spiel = s; }, get an() { return !!Z; }, get titel() { const d = Math.round(ziel(L.hi) - Z.s); return [kurz(L.hi), L.steht ? tuer > 0 ? 'Türen offen' : letzter() ? 'Endstation' : 'Abfahrt frei' : (d > 30 ? 'noch ' + Math.round(d / 10) * 10 : d >= 0 ? 'noch ' + d : -d) + (d < 0 ? ' m zu weit' : ' m') + ' · erlaubt ' + erlaubt()]; }, get stand() { return Z && { s: Z.s, v: Z.v, d: ziel(L.hi) - Z.s, hi: L.hi, steht: L.steht, tuer, erlaubt: erlaubt(), naechstes: naechstes(), frei: frei.d, grund, halte, genau, letzter: letzter() }; }, get profil() { return profil; } };
})();
