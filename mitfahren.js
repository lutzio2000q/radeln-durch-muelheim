'use strict';
// Zusammen fahren. Die Browser verbinden sich über WebRTC direkt miteinander, PeerJS vermittelt nur den ersten Kontakt.
// Jeder hat eine zufällige Kennung und eine eigene Verbindung zu jedem anderen. Einer hält zusätzlich die „Tür“: Er ist
// unter dem Fahrtcode erreichbar und nennt Neuen die Kennungen der Gruppe. Geht er, übernimmt ein anderer die Tür.
const Mit = (() => {
  const $ = i => document.getElementById(i), VOR = 'radtour1-', VIELE = JACKEN.length, ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const geht = !!window.RTCPeerConnection && !window.claude; // Claude-Seiten lassen kein WebRTC zu
  const uhr = () => performance.now(), wuerfeln = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => ZEICHEN[b % ZEICHEN.length]).join('');
  const sauber = s => (typeof s === 'string' ? s : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 16) || 'Gast', nummer = n => Number.isInteger(n) && n >= 0 && n < VIELE ? n : 0;
  const sitzung = { lies: () => { try { return sessionStorage.getItem('radgruppe'); } catch { return null; } }, setz: c => { try { c ? sessionStorage.setItem('radgruppe', c) : sessionStorage.removeItem('radgruppe'); } catch { } } };
  let spiel = null, lage = 'aus', lauf = 0, code = '', ich = null, selbst = null, tuer = null, tuerVersuch = 0, uhrwerk = 0, takte = 0, wach = 0, letzter = '', letzterT = 0, springen = false, getroffen = false;
  const andere = new Map(), verloren = new Map(), gegangen = new Map(), versuche = new Map(), gemeldet = new Set(); // je Kennung

  // ---------- Verbindungen
  const neuerPeer = id => new Peer(id, { debug: 0, ...window.mitfahrServer });
  const senden = (a, d) => { try { if (a.leitung.open && !(a.leitung.dataChannel?.bufferedAmount > 30000)) a.leitung.send(d); } catch { } };
  const alle = d => { for (const a of andere.values()) senden(a, d); };
  const wer = () => ({ a: 'wer', l: [...andere.keys()], t: tuer ? 1 : 0 });
  /** Peer, der seine Verbindung zum Vermittler selbst erneuert */
  function anmelden(id, l) {
    return new Promise((ja, nein) => {
      const p = neuerPeer(id); let da = false; const zeit = setTimeout(() => { if (!da) { p.destroy(); nein(Error('netz')); } }, 14000);
      p.on('open', () => { clearTimeout(zeit); if (l !== lauf) return p.destroy(); if (!da) { da = true; ja(p); } });
      p.on('disconnected', () => setTimeout(() => { if (l === lauf && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 2500));
      p.on('error', e => { if (!da) { clearTimeout(zeit); p.destroy(); nein(Error(e.type === 'unavailable-id' ? 'belegt' : 'netz')); } else if (l === lauf && e.type === 'unavailable-id') { p.destroy(); if (p === tuer) tuer = null; else if (p === selbst) wiederkommen(); } });
    });
  }
  function rufen(id) { if (!selbst || selbst.destroyed || selbst.disconnected || id === ich.id || andere.has(id) || uhr() - (versuche.get(id) || -1e9) < 7000) return; versuche.set(id, uhr()); leitung(selbst.connect(id, { serialization: 'json', reliable: false })); }
  function leitung(c) {
    if (!c) return; const l = lauf, zeit = setTimeout(() => { if (c.open || l !== lauf) return; c.close(); if (!andere.has(c.peer) && !verloren.has(c.peer) && !gemeldet.has(c.peer)) { gemeldet.add(c.peer); spiel.melde('Zu einem aus der Gruppe klappt keine direkte Verbindung'); } }, 14000);
    c.on('open', () => { clearTimeout(zeit); if (l !== lauf) return c.close(); c.send({ a: 'ich', n: ich.name, nr: ich.nr, r: MeinRad.wahl }); });
    c.on('data', d => { if (l === lauf && d && typeof d === 'object') hoeren(c, d); });
    c.on('close', () => { clearTimeout(zeit); if (l === lauf) getrennt(c); }); c.on('error', () => { });
  }
  function hoeren(c, d) {
    const id = c.peer; let a = andere.get(id);
    if (d.a === 'ich') {
      if (a && a.leitung !== c && a.leitung.open && uhr() - a.gehoert < 2500 && a.leitung.connectionId < c.connectionId) return setTimeout(() => c.close(), 500); // beide haben gleichzeitig angerufen: eine Leitung genügt
      if (!a) { if (andere.size >= VIELE - 1) return c.close(); a = { id, staende: [], versatz: null, t: -1, zeigtY: 0, tuer: 0, klingelt: 0 }; andere.set(id, a); a.neu = true; }
      const alt = a.leitung; a.leitung = c; a.gehoert = uhr(); a.name = sauber(d.n); umbauen(a, d.r); faerben(a, nummer(d.nr)); verloren.delete(id); gegangen.delete(id); if (alt && alt !== c) setTimeout(() => alt.close(), 500);
      if (a.neu) { a.neu = false; getroffen = true; spiel.melde(`${a.name} fährt mit`); letzter = ''; senden(a, wer()); } 
      if (a.nr === ich.nr && ich.id > id) { ich.nr = freieNummer([...andere.values()]); rad.faerben(ich.nr); alle({ a: 'ich', n: ich.name, nr: ich.nr, r: MeinRad.wahl }); }
      return liste();
    }
    if (!a || a.leitung !== c) return; a.gehoert = uhr();
    if (d.a === 's') stand(a, d.s);
    else if (d.a === 'rad') umbauen(a, d.r);
    else if (d.a === 'wer') { a.tuer = d.t ? 1 : 0; if (Array.isArray(d.l)) for (const i of d.l.slice(0, VIELE)) if (typeof i === 'string' && i.length < 60 && ich.id < i && !andere.has(i) && andere.size < VIELE - 1 && uhr() - (gegangen.get(i) || -1e9) > 30000) rufen(i); }
    else if (d.a === 'drachen') Drachen.hoeren(a, d);
    else if (d.a === 'klingel') { if (uhr() - a.klingelt > 400) { a.klingelt = uhr(); const w = wo(id), s = w ? Math.hypot(w.x - spiel.R.x, w.z - spiel.R.z) : 1e9; if (s < 120) spiel.laeuten(Math.min(1, 1.1 / (1 + s / 14))); } }
    else if (d.a === 'zeit') { if (Number.isInteger(d.z) && d.z >= 0 && d.z < ZEITEN.length) { const w = Wetter.GRUND[d.w] === d.z ? d.w : '', anders = Wetter.stellen(w); if (anders || d.z !== zeit) { tageszeit(d.z); spiel.melde(`${a.name} hat umgestellt: ${Wetter.licht(d.z).n}`); } } }
    else if (d.a === 'weg') { gegangen.set(id, uhr()); weg(a, `${a.name} ist abgestiegen`); }
  }
  function getrennt(c) { const a = andere.get(c.peer); if (a && a.leitung === c) { verloren.set(a.id, uhr()); versuche.delete(a.id); weg(a, `Verbindung zu ${a.name} verloren`); } }
  function weg(a, text) { andere.delete(a.id); Kanu.freundWeg(a); Trecker.freundWeg(a); if (a.rad) a.rad.abbauen(); if (a.schild) a.schild.remove(); setTimeout(() => a.leitung.close(), 300); spiel.melde(text); liste(); }
  const freieNummer = l => { const b = new Set(l.map(a => a.nr)); for (let i = 0; i < VIELE; i++) if (!b.has(i)) return i; return 0; };
  /** Radart und Farben des anderen; bei einer Änderung wird sein Rad neu gebaut */
  function umbauen(a, r) { const l = MeinRad.lesen(r), s = l.join(); if (s === a.radwahl) return; a.radwahl = s; a.bau = MeinRad.bau(l); if (a.rad) { a.rad.abbauen(); a.rad = null; } }
  function faerben(a, nr) { a.nr = nr; if (a.rad) a.rad.faerben(nr); if (a.schild) a.schild.style.borderColor = JACKEN[nr]; }

  // ---------- Die Tür: unter dem Fahrtcode erreichbar
  async function tuerOeffnen() {
    const l = lauf, p = await anmelden(VOR + code, l); if (l !== lauf) return p.destroy(); tuer = p;
    p.on('connection', c => c.on('open', () => { c.send({ a: 'tuer', voll: andere.size >= VIELE - 1, l: [ich, ...andere.values()].map(a => [a.id, a.nr]), z: zeit }); setTimeout(() => c.close(), 5000); }));
  }
  function anklopfen() {
    return new Promise((ja, nein) => {
      const c = selbst.connect(VOR + code, { serialization: 'json', reliable: false }), zeit = setTimeout(() => { aus(); nein(Error('leitung')); }, 16000), falsch = e => { if (e.type === 'peer-unavailable' && String(e.message).endsWith(VOR + code)) { aus(); nein(Error('unbekannt')); } }, aus = () => { clearTimeout(zeit); selbst?.off('error', falsch); setTimeout(() => c.close(), 300); };
      selbst.on('error', falsch); c.on('error', () => { }); c.on('data', d => { if (d && d.a === 'tuer') { aus(); ja(d); } });
    });
  }

  // ---------- Fahrt beginnen, mitfahren, verlassen
  const FEHLER = { netz: 'Der Vermittlungsdienst antwortet nicht. Bist du mit dem Internet verbunden?', unbekannt: 'Unter diesem Code fährt gerade niemand. Stimmt der Code, und habt ihr dieselbe Fassung des Spiels?', leitung: 'Die Fahrt gibt es, aber eine direkte Verbindung kommt nicht zustande. Oft hilft ein anderes Netz, zum Beispiel WLAN statt Mobilfunk.', voll: `Diese Fahrt ist mit ${VIELE} Leuten schon voll.` };
  async function beginnen(neu, c, still, mal = 0) { // still: nach einer Unterbrechung zur eigenen Fahrt zurück
    if (typeof Peer === 'undefined') return text('Das Programmstück für die Verbindung fehlt. Bist du online?'); aufraeumen(); const l = ++lauf; lage = 'sucht'; ich = { id: 'rad-' + wuerfeln(14).toLowerCase(), name: sauber($('g-name').value), nr: 0 }; try { localStorage.setItem('radname', $('g-name').value.slice(0, 16)); } catch { } text(neu ? 'Fahrt wird eröffnet …' : still ? 'Verbindung wird wiederhergestellt …' : 'Fahrt wird gesucht …'); liste();
    try {
      const p = await anmelden(ich.id, l); if (l !== lauf) return p.destroy(); selbst = p; p.on('connection', leitung); let gruender = neu;
      if (!neu) { code = c; try { const d = await anklopfen(); if (l !== lauf) return; if (d.voll) throw Error('voll'); const da = (Array.isArray(d.l) ? d.l : []).slice(0, VIELE).filter(e => Array.isArray(e) && typeof e[0] === 'string' && e[0].length < 60).map(e => ({ id: e[0], nr: nummer(e[1]) })); ich.nr = freieNummer(da); if (Number.isInteger(d.z) && ZEITEN[d.z] && d.z !== zeit) tageszeit(d.z); springen = !still; getroffen = false; lage = 'faehrt'; for (const e of da) rufen(e.id); setTimeout(() => { if (l === lauf && da.length && !getroffen) { aufraeumen(); text(FEHLER.leitung); liste(); } }, 16000); } catch (e) { if (!still || e.message !== 'unbekannt') throw e; gruender = true; } }
      if (gruender) for (let i = 0; ; i++) { if (neu) code = wuerfeln(5); try { await tuerOeffnen(); break; } catch (e) { if (e.message !== 'belegt' || i > 3) throw e; if (still) throw e; } }
      if (l !== lauf) return; lage = 'faehrt'; rad.faerben(ich.nr); sitzung.setz(code); wach = uhr(); clearInterval(uhrwerk); uhrwerk = setInterval(takt, 100); text(''); liste();
    } catch (e) { if (l === lauf) { if (still && e.message !== 'voll' && mal < 8) { aufraeumen(); const m = lauf; lage = 'sucht'; liste(); return void setTimeout(() => m === lauf && beginnen(false, c, true, mal + 1), 4000); } aufraeumen(); text(FEHLER[e.message] || FEHLER.netz); liste(); } }
  }
  const wiederkommen = () => { const c = code; if (lage === 'faehrt') beginnen(false, c, true); };
  function aufraeumen() { lauf++; clearInterval(uhrwerk); lage = 'aus'; for (const a of andere.values()) { senden(a, { a: 'weg' }); Kanu.freundWeg(a); Trecker.freundWeg(a); if (a.rad) a.rad.abbauen(); if (a.schild) a.schild.remove(); } andere.clear(); for (const m of [verloren, gegangen, versuche, gemeldet]) m.clear(); const p = [selbst, tuer]; selbst = tuer = null; setTimeout(() => p.forEach(q => q && q.destroy()), 250); if (rad) rad.faerben(0); }
  function verlassen() { aufraeumen(); sitzung.setz(''); text('Du fährst wieder allein.'); liste(); }

  // ---------- Takt: eigenen Stand senden, Gruppe zusammenhalten
  const rund = (v, n) => +v.toFixed(n);
  function takt() {
    const t = uhr(), R = spiel.R, ruht = document.hidden || spiel.pause(); if (t - wach > 20000) { for (const a of andere.values()) a.gehoert = Math.max(a.gehoert, t - 9000); } wach = t; // nach dem Aufwachen erst einmal zuhören
    const s = [rund(R.x, 2), rund(R.y + R.hub, 2), rund(R.z, 2), rund(R.kurs, 3), rund(R.lenk, 2), rund(R.neig, 3), rund(R.nick, 3), Ballon.sitzt ? Ballon.kode() : Drachen.an ? Drachen.kode() : Trecker.an ? Trecker.kode(R) : Kanu.an ? Kanu.kode(ruht ? {} : R) : ruht ? 0 : rund(R.tritt || 0, 2)], k = s.join(); if (k !== letzter || t - letzterT > 500) { letzter = k; letzterT = t; alle({ a: 's', s: [Math.round(t), ...s] }); }
    for (const a of andere.values()) if (t - a.gehoert > 12000) getrennt(a.leitung);
    if (++takte % 20) return; if (takte % 40 === 0) alle(wer());
    for (const [id, seit] of verloren) if (t - seit > 120000) verloren.delete(id); else rufen(id);
    if (!tuer && t - tuerVersuch > 9000 && ![...andere.values()].some(a => a.tuer || a.id < ich.id)) { tuerVersuch = t; tuerOeffnen().catch(() => { }); }
    if (!$('gruppe').hidden) liste();
  }
  function stand(a, s) {
    if (!Array.isArray(s) || s.length !== 9 || !s.every(Number.isFinite) || Math.abs(s[1]) > 3e4 || Math.abs(s[3]) > 3e4 || Math.abs(s[2]) > 2000 || s[0] <= a.t) return; const d = uhr() - s[0]; a.versatz = a.versatz == null || d < a.versatz || d - a.versatz > 3000 ? d : a.versatz + (d - a.versatz) * .01;
    a.t = s[0]; const l = a.staende; if (l.length && Math.hypot(l[l.length - 1][1] - s[1], l[l.length - 1][3] - s[3]) > 40) l.length = 0; l.push(s); if (l.length > 30) l.shift(); if (springen) { springen = false; const l = lauf; setTimeout(() => l === lauf && spiel.dazu(), 700); }
  }

  // ---------- Anzeige
  const wo = id => { const a = andere.get(id), s = a && a.staende[a.staende.length - 1]; return s ? { x: s[1], y: s[2], z: s[3], kurs: s[4] } : null; };
  const dreh = d => Math.atan2(Math.sin(d), Math.cos(d)), v = new THREE.Vector3();
  /** Stand zu einem Zeitpunkt etwas in der Vergangenheit: so gleitet das Rad zwischen zwei Meldungen, statt zu springen */
  function zwischen(a) {
    const l = a.staende, t = uhr() - a.versatz - 220; let i = l.length - 1; while (i > 0 && l[i][0] > t) i--; const p = l[i], q = l[i + 1] || p; if (q === p) { const o = l[i - 1]; if (!o || t < p[0]) return p; const f = Math.min(250, t - p[0]) / Math.max(50, p[0] - o[0]); return p.map((w, j) => j > 0 && j < 4 ? w + (w - o[j]) * f : w); }
    const f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))); return p.map((w, j) => j === 4 ? w + dreh(q[4] - w) * f : w + (q[j] - w) * f);
  }
  function bild(dt) {
    if (!andere.size) return; kam.updateMatrixWorld(); const R = spiel.R, W = innerWidth, B = innerHeight;
    for (const a of andere.values()) {
      if (!a.staende.length) continue; const s = zwischen(a), [, x, y, z] = s, d = Math.hypot(x - R.x, z - R.z), nah = d < Math.min(SICHT, 380), kode = a.staende.at(-1)[8], ballon = kode >= 40 && kode < 50, trecker = Trecker.istLand(kode), drache = kode >= 20 && kode < 30, paddelt = kode >= 10; if (drache) Drachen.freund(a, x, z, kode); if (!paddelt || trecker || kode >= 20 && kode < 50) Kanu.freundWeg(a); /* ab 50: andere Boote, siehe Kanu.art */ if (!trecker) Trecker.freundWeg(a);
      if (nah && !a.rad) { a.rad = radBauen(a.nr, a.bau); a.vx = x; a.vz = z; }
      if (a.rad) { a.rad.visible = nah && !paddelt; if (nah) { a.rad.position.set(x, y, z); a.rad.rotation.set(s[7], -s[4], s[6], 'YXZ'); const dx = x - a.vx, dz = z - a.vz, weit = Math.abs(dx) + Math.abs(dz) > 20 ? 0 : dx * Math.sin(s[4]) - dz * Math.cos(s[4]), tempo = dt > 0 ? Math.abs(weit) / dt : 0; if (drache || ballon); else if (trecker) Trecker.freund(a, dt, x, y, z, s[4], s[6], s[7], s[5], a.tempo || 0, kode, nah); else if (paddelt) Kanu.freund(a, dt, x, y, z, s[4], s[6], a.tempo || 0, kode, nah, { lenk: s[5], nick: s[7], kode }); else a.rad.treten(s[8] ? Math.max(tempo, 1) * dt * Math.min(1.35, s[8]) : 0, weit / .345, -s[5] * .5 / (1 + tempo * .25)); a.tempo = weit > 0 ? tempo : 0; } else { if (a.kanu) a.kanu.g.visible = false; if (a.trecker) a.trecker.g.visible = false; } a.vx = x; a.vz = z; }
      if (!a.schild) { a.schild = document.createElement('div'); a.schild.style.borderColor = JACKEN[a.nr]; $('schilder').append(a.schild); }
      v.set(x, y + 2.05 + d * .012, z).project(kam); const da = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && d < 1500 && d > .5; a.schild.hidden = !da; if (da) { const t = a.name + (d > 30 ? ` · ${weite(d)}` : ''); if (a.schild.textContent !== t) a.schild.textContent = t; a.schild.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * B).toFixed(1)}px) translate(-50%,-100%)`; }
    }
  }
  const weite = d => d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  const punkte = () => [...andere.values()].filter(a => a.staende.length).map(a => { const s = zwischen(a); return { id: a.id, x: s[1], y: s[2], z: s[3], v: a.tempo || 0, kurs: s[4], name: a.name, farbe: JACKEN[a.nr], kanu: s[8] >= 9, ballon: a.staende.at(-1)[8] >= 40 && a.staende.at(-1)[8] < 50 ? a.staende.at(-1)[8] - 40 : null }; });

  // ---------- Fenster „Zusammen fahren“
  const text = s => { $('g-text').textContent = s; $('g-text').hidden = !s; };
  function liste() {
    const drin = lage === 'faehrt'; $('g-rein').hidden = drin; $('g-drin').hidden = !drin; for (const k of ['g-neu', 'g-mit']) $(k).disabled = lage === 'sucht'; $('b-gruppe').textContent = drin ? `Gruppe: ${andere.size + 1}` : 'Gruppe'; $('g-zu').textContent = drin && !spiel.unterwegs() ? 'Losfahren' : 'Schließen'; if (!drin) return; $('g-zeig').textContent = code;
    const L = $('g-liste'), zeilen = new Map([...L.children].map(e => [e.dataset.id, e])), soll = [{ id: 'ich', name: ich.name + ' (du)', nr: ich.nr }, ...andere.values()];
    for (const a of soll) { let e = zeilen.get(a.id); if (!e) { e = document.createElement('li'); e.dataset.id = a.id; e.append(document.createElement('i'), document.createElement('b'), document.createElement('span')); if (a.id !== 'ich') { const k = document.createElement('button'); k.textContent = 'Hinspringen'; k.onclick = () => { zu(); if (!spiel.unterwegs()) spiel.los(); spiel.zu(a.id); }; e.append(k); } L.append(e); } zeilen.delete(a.id); const w = a.id !== 'ich' && wo(a.id); e.children[0].style.background = JACKEN[a.nr]; e.children[1].textContent = a.name; e.children[2].textContent = w ? weite(Math.hypot(w.x - spiel.R.x, w.z - spiel.R.z)) : ''; }
    for (const e of zeilen.values()) e.remove(); $('g-leer').hidden = !!andere.size;
  }
  function auf() { if (!geht) return; $('gruppe').hidden = false; spiel.halt(); liste(); if (lage === 'aus' && !FERN) $('g-name').focus(); }
  function zu() { $('gruppe').hidden = true; if (document.activeElement) document.activeElement.blur(); }
  function anbinden(s) {
    spiel = s; if (!geht) { for (const e of [$('zusammen'), $('b-gruppe'), ...document.querySelectorAll('.g-taste')]) e.hidden = true; return; }
    try { $('g-name').value = localStorage.getItem('radname') || ''; } catch { }
    $('zusammen').onclick = $('b-gruppe').onclick = auf; $('g-zu').onclick = () => { zu(); if (lage === 'faehrt' && !spiel.unterwegs()) spiel.los(); }; $('g-neu').onclick = () => beginnen(true); $('g-raus').onclick = verlassen;
    $('g-form').onsubmit = e => { e.preventDefault(); const c = $('g-code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return text('Der Code hat fünf Zeichen.'); beginnen(false, c); };
    $('g-kopie').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(code); } catch { const r = document.createRange(); r.selectNodeContents($('g-zeig')); getSelection().removeAllRanges(); getSelection().addRange(r); try { ok = document.execCommand('copy'); } catch { ok = false; } } $('g-kopie').textContent = ok ? 'Kopiert' : 'Bitte abtippen'; setTimeout(() => $('g-kopie').textContent = 'Kopieren', 1800); };
    addEventListener('pagehide', () => { if (lage === 'faehrt') { alle({ a: 'weg' }); for (const p of [selbst, tuer]) if (p) p.disconnect(); } });
  }
  /** Nach dem Neuladen, etwa beim Wechsel der Grafikstufe, zur eigenen Fahrt zurückkehren */
  const fortsetzen = () => { const c = geht && sitzung.lies(); if (c && /^[A-Z0-9]{5}$/.test(c)) beginnen(false, c, true); };
  return { anbinden, fortsetzen, bild, punkte, wo, auf, zu, ruf: d => alle(d), get dabei() { return andere.size; }, get lage() { return lage; }, get code() { return code; }, get andere() { return andere; }, get tuer() { return !!tuer; }, get ich() { return ich; } };
})();
