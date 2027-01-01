'use strict';
// Hauptmenü: ein Radwegweiser, auf dessen Tafeln die Menüpunkte stehen; dahinter läuft die Stadt weiter. Während der Fahrt öffnet es mit Esc.
const Menue = (() => {
  const $ = i => document.getElementById(i), seiten = new Map(); let S, offen = '', pause = false, zuletzt = null, wahl = 0, stellung = merk.lies('radzeit') || '0', gestellt = -1;
  // Name, Stadtteil, x, z, Blickrichtung in Grad (0 = Norden), Bild
  const ORTE = [['Heißener Marktplatz', 'Heißen', 0, 0, 90, 'markt'], ['Schloßstraße', 'Innenstadt', -2895, 488, 236, 'schlossstr'], ['Ruhrbrücke des RS1', 'Radschnellweg', -3300, 332, 265, 'rs1'], ['Ruhrufer am Wasserbahnhof', 'Schleuseninsel', -3390, 1219, 4, 'wasserbahnhof'], ['MüGa-Park', 'Broich', -3611, 531, 225, 'muega'], ['Kloster Saarn', 'Saarn', -2961, 3341, 286, 'saarn'],
    ['Witthausbusch', 'Holthausen', -1892, 2194, 207, 'witthausbusch'], ['Luftschiffhalle', 'Flughafen', 1116, 2850, 155, 'flughafen'], ['Mausegattsiedlung', 'Heißen', -80, 568, 56, 'mausegatt'], ['Schlosspark Styrum', 'Styrum', -4743, -1314, 175, 'styrum'], ['Raffelbergpark', 'Speldorf', -6975, -890, 207, 'raffelberg'], ['Ruhrtalbrücke', 'Mintard', -2147, 6332, 39, 'mintard']];
  // Name, was man dort macht, Bild und id, Aufruf in spiel.js
  const AUSFLUEGE = [
    ['Auf dem Wasser', ['Weiße Flotte', 'an Bord auf der Ruhr', 'schiff', 'mitschiff'], ['Kanu', 'auf der Ruhr paddeln', 'kanu', 'mitkanu'], ['Tretboot', 'vom Stadthafen los', 'tret', 'mittret'], ['Stand-up-Paddeln', 'bloß nicht wackeln', 'sup', 'mitsup'], ['Drachenboot', '250 m im Takt', 'drache', 'mitdrache'], ['Jetski', 'mit Vollgas um die Bojen', 'jet', 'mitjet'], ['Wasserski', 'hinter dem Motorboot', 'ski', 'mitski'], ['Bananenboot', 'zu fünft festhalten', 'banane', 'mitbanane']],
    ['In der Luft', ['Luftschiff', 'über die Stadt', 'flug', 'mitfliegen'], ['Ballonfahrt', 'mit dem Wind', 'ballon', 'mitballon']],
    ['An Land', ['U 18', 'als Gast oder Fahrer', 'u18', 'mitbahn'], ['Robotaxi', 'Stadtrundfahrt', 'robo', 'mitrobo'], ['Trecker', 'über die Felder', 'trecker', 'mittrecker'], ['Schlittenfahren', 'durch den Schnee', 'schlitten', 'mitschlitten']]];
  const neu = (art, was = {}, ...drin) => { const e = Object.assign(document.createElement(art), was); e.append(...drin); return e; };
  const tafel = (id, text, wert) => { const e = $(id); if (!e) return; e.children[0].textContent = text; e.children[1].textContent = wert || ''; };

  /** Sonnenstand über Mülheim: Tag, Dämmerung oder Nacht wie draußen */
  function draussen(d = new Date()) {
    const tag = d / 864e5 - 10957.5, g = (357.529 + .98560028 * tag) / 57.29578, l = (280.459 + .98564736 * tag + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) / 57.29578, sd = .39777 * Math.sin(l);
    const stern = (18.697374558 + 24.06570982441908 * tag) * 15 + 6.93, ra = Math.atan2(.91748 * Math.sin(l), Math.cos(l)) * 57.29578, h = Math.asin(.78180 * sd + .62354 * Math.sqrt(1 - sd * sd) * Math.cos((stern - ra) / 57.29578)) * 57.29578;
    const w = Jahr.wetter; return w && w.trueb && h > -3 ? 3 : h > 7 ? 0 : h > -6 ? 1 : 2; // bedeckter Himmel und Regen sehen gleich aus, Tropfen gibt es nur bei Regen
  }
  function zeitStellen(w, senden = true) { stellung = String(w); merk.setz('radzeit', stellung); const neues = Wetter.stellen(w); gestellt = w === 'echt' ? draussen() : Wetter.GRUND[w] ?? +w; if (gestellt !== zeit || neues) S.zeit(gestellt, senden); wetter(); }
  /** Bei „Wie draußen“ das echte Wetter holen, sonst vergessen; nur bei einer Änderung neu einstellen */
  const wetter = () => Jahr.echt(stellung === 'echt').then(neues => { if (!neues || !S) return; if (stellung === 'echt') gestellt = draussen(); S.zeit(stellung === 'echt' ? gestellt : zeit, false); const p = $('m-draussen'); if (p) p.textContent = Jahr.satz; });
  setInterval(() => { if (stellung !== 'echt' || !S || document.hidden) return; if (zeit !== gestellt) { stellung = String(zeit); merk.setz('radzeit', stellung); wetter(); return; } wetter(); const n = draussen(); if (n !== zeit) { gestellt = n; S.zeit(n, false); } }, 60000);

  // ---------- Seiten
  function wahlreihe(titel, l, jetzt, tun, dazu) {
    const r = neu('div', { className: 'm-wahl' }), malen = () => [...r.children].forEach((b, i) => b.setAttribute('aria-pressed', l[i][0] === jetzt()));
    for (const [w, n] of l) r.append(neu('button', { textContent: n, onclick: () => { tun(w); malen(); } })); malen(); const f = neu('section', {}, neu('h3', { textContent: titel }), r); if (dazu) f.append(neu('p', { textContent: dazu })); return f;
  }
  function einstellungen(e) {
    e.append(wahlreihe('Tageszeit und Wetter', [...ZEITEN.map((z, i) => [String(i), z.n]), ...Object.entries(Wetter.NAMEN), ['echt', 'Wie draußen']], () => stellung === 'echt' && zeit === gestellt ? 'echt' : Wetter.art || String(zeit), zeitStellen, '„Wie draußen“ richtet sich nach der echten Uhrzeit, dem Sonnenstand und dem echten Wetter in Mülheim (Deutscher Wetterdienst).'), neu('p', { id: 'm-draussen', textContent: Jahr.satz }));
    e.append(wahlreihe('Jahreszeit', Object.entries(Jahr.NAMEN), () => Jahr.wahl, w => { Jahr.stellen(w); S.zeit(zeit, false); }, 'Bei „Schnee“ wird aus „Regen“ Schneefall.'));
    { const hin = neu('button', { id: 'm-fest', textContent: 'Zum Fest fahren', onclick: () => { const o = Festplatz.ankunft(Feste.wahl); if (o) S.fortsetzen({ x: o[0], z: o[1], kurs: o[2] / 57.29578 }); } }), zeig = () => { hin.hidden = !Festplatz.ankunft(Feste.wahl); };
      const f = wahlreihe('Feste und Märkte', Object.entries(Feste.NAMEN), () => Feste.wahl, w => { Feste.stellen(w); zeig(); if (w === 'silvester' && zeit !== 2) zeitStellen(2); }, '„Nach Kalender“ richtet sich nach Tag und Uhrzeit: Wochenmärkte an den Markttagen, Kirmes im Juli, Weihnachtsmarkt im Advent, Feuerwerk an Silvester, Karneval um Rosenmontag. Alles andere gilt das ganze Jahr.'); zeig(); f.append(hin); e.append(f); }
    e.append(wahlreihe('Wasserstand der Ruhr', [['echt', 'Wie draußen'], ['normal', 'Gewöhnlich']], () => Ruhrpegel.wahl, w => { if (w === Ruhrpegel.wahl) return; Ruhrpegel.wahl = w; S.neuLaden(); }, '„Wie draußen“ hebt und senkt die Ruhr zwischen Schloßbrücke und Raffelberg nach dem echten Pegel. Beim Umstellen lädt das Spiel kurz neu.'), neu('p', { textContent: Ruhrpegel.satz() }));
    e.append(wahlreihe('Kamera', [[0, 'Hinter dem Rad'], [1, 'Weiter weg'], [2, 'Über den Lenker']], S.kamera, S.kameraSetzen));
    const r = neu('input', { type: 'range', min: 0, max: 100, step: 5, id: 'm-ton', value: Klang.an ? Math.round(Klang.staerke() * 100) : 0 }), z = neu('output'), zeigen = () => { z.textContent = +r.value ? r.value + ' %' : 'Aus'; r.style.setProperty('--v', r.value + '%'); };
    r.oninput = () => { Klang.staerke(r.value / 100); zeigen(); }; r.onchange = () => +r.value && Klang.klingel(1); zeigen(); e.append(neu('section', {}, neu('h3', {}, neu('label', { htmlFor: 'm-ton', textContent: 'Lautstärke' })), neu('div', { className: 'm-regler' }, r, z)));
    e.append(wahlreihe('Grafik', Object.keys(STUFEN).map(k => [k, k[0].toUpperCase() + k.slice(1)]), () => stufe, k => k !== stufe && S.grafik(k), 'Beim Umstellen lädt das Spiel kurz neu. Ruckelt es, wähle eine Stufe niedriger.'), Offline.abschnitt());
  }
  /** Kachel mit Vorschaubild, Name und einer Zeile Text */
  function kachel(bild, n, text, onclick, id = '') { const c = neu('canvas', { width: 400, height: 225 }); foto(`bilder/${bild}.jpg`).then(f => c.getContext('2d').drawImage(f, 0, 0, 400, 225), () => c.classList.add('leer')); return neu('button', { id, onclick }, c, neu('b', { textContent: n }), neu('span', { textContent: text })); }
  const ausfluege = e => e.append(...AUSFLUEGE.map(([wo, ...l]) => neu('section', { className: 'm-gruppe' }, neu('h3', { textContent: wo }), neu('div', { className: 'm-orte' }, ...l.map(([n, text, b, tun]) => kachel('ausflug_' + b, n, text, () => S[tun](), 'm-t-' + b))))));
  function orte(e) {
    const l = neu('div', { className: 'm-orte' }), malen = () => [...l.children].forEach((b, i) => b.setAttribute('aria-pressed', i === wahl)); e.append(neu('button', { id: 'm-plan', textContent: 'Straße oder Ort auf dem Stadtplan suchen', onclick: S.plan }), l);
    ORTE.forEach(([n, teil, x, zz, k, b], i) => l.append(kachel('ort_' + b, n, teil, () => { wahl = i; malen(); S.hin(x, zz, k / 57.29578); })));
    malen(); e.append(neu('button', { id: 'm-hier', textContent: 'Hier losfahren', onclick: S.los }));
  }
  const seite = (name, titel, bauen) => seiten.set(name, { titel, bauen });
  seite('orte', 'Startort', orte); seite('ausfluege', 'Ausflüge', ausfluege); seite('einstellungen', 'Einstellungen', einstellungen); seite('steuerung', 'Steuerung'); seite('quellen', 'Quellen und Lizenzen');
  /** Eine weitere Tafel am Wegweiser, die eine Seite öffnet */
  function anbauen(name, text, wert, bauen) { seite(name, text, bauen); const b = neu('button', { id: 'm-t-' + name, disabled: $('zusammen').disabled, onclick: () => blaettern(name) }, neu('b', { textContent: text }), neu('span', { textContent: wert || '' })); $('m-t-einstellungen').before(b); }
  function blaettern(name) {
    const alt = offen; offen = name; $('m-seite').hidden = !name; $('m-tafeln').hidden = !!name; $('start').classList.toggle('blaettert', !!name); $('m-frei').textContent = '';
    for (const f of document.querySelectorAll('#m-inhalt>[data-seite]')) f.hidden = f.dataset.seite !== name;
    if (name) { const s = seiten.get(name); $('m-titel').textContent = s.titel; if (s.bauen) s.bauen($('m-frei')); $('m-inhalt').scrollTop = 0; if (!FERN) $('m-zurueck').focus({ focusVisible: false }); } else { beschriften(); const b = alt && $('m-t-' + alt); if (b && !FERN) b.focus({ focusVisible: false }); }
  }

  // ---------- Tafeln
  function beschriften() {
    if (!S || !S.bereit()) return; const ort = S.ort(); tafel('los', pause ? 'Weiterfahren' : 'Losfahren', ort); $('weiter').hidden = pause || !zuletzt; if (zuletzt) tafel('weiter', 'Letzte Fahrt', zuletzt.s || 'fortsetzen');
    $('m-t-orte').children[1].textContent = pause ? 'woanders hin' : 'aussuchen'; const km = S.R.weg / 1000; $('m-stand').textContent = km < .1 ? 'Die ganze Stadt, vom Heißener Marktplatz bis Mintard. Kein Ziel, keine Uhr, einfach losfahren.' : `Schon ${km.toFixed(1).replace('.', ',')} km durch Mülheim geradelt.`; $('m-name').textContent = pause ? 'Pause' : 'Radeln durch Mülheim';
  }
  function laden(p) { $('los').style.setProperty('--da', p + '%'); tafel('los', 'Lädt …', p + ' %'); }
  function bereit() { $('los').classList.add('da'); for (const b of $('m-schilder').children) b.disabled = false; beschriften(); if (!FERN && document.activeElement === document.body && !$('start').hidden) $('los').focus({ focusVisible: false }); }
  function auf() { pause = true; $('start').hidden = false; blaettern(''); beschriften(); if (!FERN) $('los').focus({ focusVisible: false }); }
  function zu() { $('start').hidden = true; if (offen) blaettern(''); wahl = -1; if (document.activeElement) document.activeElement.blur(); }
  /** Tasten im Menü: Pfeile wandern über die Tafeln, Esc geht zurück */
  function taste(e) {
    if (e.key === 'Escape') { if (offen) blaettern(''); else if (pause) S.los(); return; }
    if (e.key === 'Enter' && document.activeElement === document.body && !$('los').disabled && !offen) { S.los(); e.preventDefault(); return; }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || document.activeElement.type === 'range') return; const l = [...(offen ? $('m-seite') : $('m-tafeln')).querySelectorAll('button,a,input')].filter(b => !b.disabled && b.offsetParent), i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length].focus({ focusVisible: true }); e.preventDefault();
  }
  function anbinden(s) {
    S = s; try { const a = JSON.parse(localStorage.getItem('radmuelheim')); if (a && Number.isFinite(a.x) && Math.hypot(a.x, a.z) > 60) zuletzt = a; } catch { }
    for (const n of ['orte', 'ausfluege', 'einstellungen', 'steuerung', 'quellen']) $('m-t-' + n).onclick = () => blaettern(n); $('m-zurueck').onclick = () => blaettern(''); $('weiter').onclick = () => S.fortsetzen(zuletzt);
  }
  return { anbinden, laden, bereit, auf, zu, taste, beschriften, seite, anbauen, blaettern, wahlreihe, draussen, wetter, zeitGewechselt: () => { stellung = Wetter.art || String(zeit); merk.setz('radzeit', stellung); wetter(); }, get startzeit() { return gestellt = stellung === 'echt' ? draussen() : Wetter.GRUND[stellung] ?? klemmeZeit(+stellung); }, get offen() { return offen; }, ORTE };
  function klemmeZeit(n) { return Number.isInteger(n) && n >= 0 && n < ZEITEN.length ? n : 0; }
})();
