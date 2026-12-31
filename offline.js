'use strict';
// „Ohne Internet spielen“: lädt das ganze Spiel aufs Gerät. Welche Dateien dazugehören, steht mit Größe und Prüfsumme in offline.json (8_webseite.py), ausgeliefert werden sie von offline_dienst.js.
const Offline = (() => {
  const SPEICHER = 'radeln-offline', BASIS = new URL('./', location.href.split(/[?#]/)[0]).href, KLEIN = 10e6, geht = 'serviceWorker' in navigator && 'caches' in window && isSecureContext;
  const APFEL = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, alsApp = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
  // art: '' unbekannt, 'leer', 'laedt', 'pause', 'fertig', 'neu' (neuere Fassung im Netz), 'fremd' (keine fertige Webseite)
  const Z = { art: '', da: 0, alle: 0, netz: 0, grund: '', fassung: '' }; let M = null, laeuft = null, arbeiter = null, halt = false, kasten = null, einbauen = null, wach = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); einbauen = e; malen(); }); addEventListener('appinstalled', () => { einbauen = null; malen(); });
  const platz = (pfad, summe) => BASIS + pfad + '?h=' + encodeURIComponent(summe), mb = n => Math.max(1, Math.round(n / 1e6)) + ' MB', anhalten = () => { halt = true; arbeiter?.postMessage('halt'); };
  const lesen = async (L, n) => { const r = await L.match(BASIS + n); return r ? r.json() : null; }, ruf = t => navigator.serviceWorker.getRegistration(BASIS).then(r => r?.active?.postMessage(t));
  /** Telefone zeigen immer die kleinen Bilder, alle anderen Geräte nie */
  const braucht = p => HANDY ? !p.startsWith('bilder/1k/') : !p.startsWith('bilder/klein/');
  async function liste() { const r = await fetch(BASIS + 'offline.json', { cache: 'no-store' }); if (r.status === 404) throw Error('fremd'); if (!r.ok) throw Error('netz'); return r.json(); }
  async function fehlend(L, m) { const da = new Set((await L.keys()).map(r => r.url)); return Object.entries(m.d).filter(([p, [s]]) => braucht(p) && !da.has(platz(p, s))); }
  const summe = (l, i) => l.reduce((n, [, d]) => n + d[i], 0);

  /** Zustand feststellen; ohne Netz zählt, was auf dem Gerät liegt */
  async function pruefen() {
    if (!geht || laeuft) return; const L = await caches.has(SPEICHER) ? await caches.open(SPEICHER) : null, F = L && await lesen(L, '_fertig'); if (F) { Z.art = 'fertig'; Z.fassung = F.fassung; malen(); }
    try { M = await liste(); } catch (e) { if (!F) Z.art = e.message === 'fremd' ? 'fremd' : 'leer'; if (!F && e.message !== 'fremd') Z.grund = 'Zum Laden brauchst du einmal Internet.'; malen(); return; }
    const alle = Object.entries(M.d).filter(([p]) => braucht(p)), weg = L ? await fehlend(L, M) : alle; Z.grund = ''; Z.alle = summe(alle, 1); Z.da = Z.alle - summe(weg, 1); Z.netz = summe(weg, 2); if (laeuft) return;
    Z.art = F ? F.stand === M.stand ? weg.length ? 'pause' : 'fertig' : 'neu' : Z.da ? 'pause' : 'leer'; malen();
  }
  async function wachen(an) { try { if (!an) { wach?.release(); wach = null; } else if (!wach && !document.hidden && navigator.wakeLock) { wach = await navigator.wakeLock.request('screen'); wach.addEventListener('release', () => { wach = null; }); if (!laeuft) wachen(false); } } catch { } }
  document.addEventListener('visibilitychange', () => { if (laeuft && !laeuft.still && !document.hidden) wachen(true); });
  const GRUND = { netz: 'Die Verbindung ist abgebrochen.', summe: 'Gerade wird eine neue Fassung veröffentlicht. Versuch es in ein paar Minuten noch einmal.', voll: 'Auf dem Gerät ist nicht genug Platz frei.', halt: '', dienst: 'Dieser Browser lässt das Speichern nicht zu, zum Beispiel beim privaten Surfen.' };
  /** Alles Fehlende laden; Geladenes bleibt auch nach einer Unterbrechung liegen. still = kleine Auffrischung nebenbei */
  function laden(still = false) {
    if (laeuft) return laeuft; halt = false; Z.art = 'laedt'; Z.grund = ''; malen();
    const lauf = (async () => {
      let schluss = ''; try {
        if (!still) { navigator.storage?.persist?.().catch(() => { }); wachen(true); } await navigator.serviceWorker.register('offline_dienst.js').catch(() => { throw Error('dienst'); }); M = await liste().catch(() => { throw Error('netz'); });
        const L = await caches.open(SPEICHER), weg = await fehlend(L, M); weg.sort((a, b) => b[1][1] - a[1][1]); Z.alle = summe(Object.entries(M.d).filter(([p]) => braucht(p)), 1); Z.da = Z.alle - summe(weg, 1); malen(); const von = Z.da;
        const ende = await new Promise(ok => { const W = arbeiter = new Worker('offline_lader.js'); W.onmessage = ({ data: d }) => { Z.da = von + d.da; malen(); if (d.fertig) ok(d.ende); }; W.onerror = () => ok('netz'); W.postMessage({ basis: BASIS, speicher: SPEICHER, weg, zugleich: still ? 1 : FERN ? 3 : 6 }); if (halt) W.postMessage('halt'); }).finally(() => { arbeiter.terminate(); arbeiter = null; }); if (ende) throw Error(ende); if ((await fehlend(L, M)).length) throw Error('netz');
        await navigator.serviceWorker.ready; await L.put(BASIS + '_fertig', new Response(JSON.stringify(M))); await ruf('neu'); Z.fassung = M.fassung;
      } catch (e) { schluss = GRUND[e.message] == null ? 'netz' : e.message; if (e.name === 'QuotaExceededError') schluss = 'voll'; }
      laeuft = null; wachen(false); await pruefen(); if (schluss) { Z.grund = GRUND[schluss]; if (Z.art === 'leer' && Z.da) Z.art = 'pause'; } malen(); return !schluss;
    })(); laeuft = lauf; lauf.still = still; return lauf;
  }
  async function loeschen() { anhalten(); await laeuft; await ruf('weg').catch(() => { }); await caches.delete(SPEICHER); await navigator.serviceWorker.getRegistration(BASIS).then(r => r?.unregister()); Z.da = 0; await pruefen(); }
  /** Nach dem Start: alte Fassung wegräumen, sobald mit der neuen gespielt wird; kleine Änderungen nebenbei holen */
  async function nebenbei() {
    if (!geht || !await caches.has(SPEICHER)) return; const L = await caches.open(SPEICHER), [F, J] = await Promise.all([lesen(L, '_fertig'), lesen(L, '_jetzt')]); if (!F) return;
    if (navigator.serviceWorker.controller && J && J.stand === F.stand) { const gut = new Set(Object.entries(F.d).map(([p, [s]]) => platz(p, s)).concat(BASIS + '_fertig', BASIS + '_jetzt')); for (const r of await L.keys()) if (!gut.has(r.url)) await L.delete(r); }
    await pruefen(); klein();
  }
  const klein = () => { if ((Z.art === 'neu' || Z.art === 'pause' && Z.fassung) && Z.netz < KLEIN && !navigator.connection?.saveData) laden(true); };
  if (geht) { setTimeout(() => nebenbei().catch(() => { }), 25000); if (navigator.serviceWorker.controller && navigator.onLine === false) document.getElementById('m-fassung').textContent += ' · ohne Internet'; }

  // ---------- Abschnitt in den Einstellungen
  const $ = i => document.getElementById(i), neu = (art, was = {}, ...drin) => { const e = Object.assign(document.createElement(art), was); e.append(...drin); return e; }, knopf = (text, tun, id, wichtig) => neu('button', { id, textContent: text, onclick: tun, className: wichtig ? 'm-rot' : 'm-blass' });
  function malen() {
    if (!kasten || !kasten.isConnected) return; const b = kasten.querySelector('progress'), stand = () => `${Math.round(Z.da / 1e6)} von ${mb(Z.alle)} geladen.`; if (Z.art === 'laedt' && b && $('m-off-halt')) { b.max = Z.alle || 1; b.value = Z.da; $('m-off-da').textContent = stand(); return; } // sonst ginge der Fingertipp auf „Anhalten“ verloren
    const l = [], p = t => t && l.push(neu('p', { textContent: t })), balken = () => l.push(neu('progress', { max: Z.alle || 1, value: Z.da })), rest = () => `rund ${mb(Z.netz)} Datenmenge`;
    if (!geht) p('In diesem Browser geht das leider nicht.'); else if (Z.art === 'fremd') p('Das geht nur auf der öffentlichen Spielseite.'); else if (!Z.art) p('Einen Moment …');
    else if (Z.art === 'laedt') { balken(); l.push(neu('p', {}, neu('b', { id: 'm-off-da', textContent: stand() }), ' Du kannst dabei weiterfahren, aber lass das Spiel offen.')); l.push(knopf('Anhalten', anhalten, 'm-off-halt')); }
    else {
      if (Z.art === 'leer') { p(`Lädt die ganze Stadt auf dieses Gerät${Z.netz ? `, ${rest()}, am besten im WLAN` : ''}. Danach startet das Spiel auch ohne Netz.`); if (APFEL && !alsApp) p('Auf iPhone und iPad zuerst: Teilen-Symbol antippen, „Zum Home-Bildschirm“ wählen, das Spiel von dort öffnen und dort laden. In Safari kann das Geladene nach einiger Zeit wieder verschwinden.'); }
      if (Z.art === 'fertig') p('Fertig: Das Spiel startet auf diesem Gerät auch ohne Internet. Ohne Netz fehlen nur das echte Wetter, der echte Pegel, die Luftbilder und das Zusammenfahren.');
      if (Z.art === 'neu') p(`Es gibt eine neue Fassung, ${rest()}. Bis dahin startet ohne Netz die bisherige.`); if (Z.art === 'pause') { balken(); p(`Bisher ${Math.round(Z.da / 1e6)} von ${mb(Z.alle)} geladen, es fehlen noch ${rest()}.`); } p(Z.grund);
      if (Z.art !== 'fertig') l.push(knopf({ leer: 'Spiel aufs Gerät laden', pause: 'Weiter laden', neu: 'Neue Fassung laden' }[Z.art], () => laden(), 'm-off-laden', true)); if (einbauen) l.push(knopf('Auf den Startbildschirm', () => { const e = einbauen; einbauen = null; e.prompt(); malen(); }, 'm-off-app')); if (Z.art !== 'leer') l.push(knopf('Vom Gerät löschen', () => loeschen().catch(() => { }), 'm-off-weg'));
    }
    kasten.replaceChildren(neu('h3', { textContent: 'Ohne Internet spielen' }), ...l);
  }
  function abschnitt() { kasten = neu('section', { id: 'm-offline' }); queueMicrotask(() => { malen(); pruefen().then(klein).catch(() => { }); }); return kasten; }
  return { abschnitt, laden, loeschen, pruefen, nebenbei, get zustand() { return { ...Z, laeuft: !!laeuft }; } };
})();
