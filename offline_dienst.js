'use strict';
// Dienst des Browsers für „Ohne Internet spielen“ (offline.js meldet ihn erst an, wenn jemand das Spiel aufs Gerät lädt).
// Jede Datei liegt mit ihrer Prüfsumme im Speicher. So passen Programm und Karten immer zusammen, auch wenn es online schon eine neuere Fassung gibt.
//   _fertig = vollständig geladene Fassung, _jetzt = Fassung, mit der gerade gespielt wird
const SPEICHER = 'radeln-offline', BASIS = self.registration.scope, WURZEL = new URL(BASIS).pathname, WARTEN = 2500; let fertig = null, jetzt = null;
const platz = (pfad, summe) => BASIS + pfad + '?h=' + encodeURIComponent(summe);
const rein = r => new Response(r.body, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } });
const lesen = async (L, n) => { const r = await L.match(BASIS + n); return r ? r.json() : null; };
async function holen(pfad, summe, ms) { const a = new AbortController(), t = ms && setTimeout(() => a.abort(), ms); try { const r = await fetch(BASIS + pfad, { cache: summe ? 'no-cache' : 'no-store', signal: a.signal, ...(summe ? { integrity: 'sha256-' + summe } : {}) }); if (!r.ok) throw Error(pfad + ' ' + r.status); return ms ? new Response(await r.blob(), { headers: r.headers }) : r; } finally { clearTimeout(t); } }

/** Beim Öffnen: Ist das Netz da und gibt es eine neue Fassung, gilt ab jetzt die neue; sonst die gespeicherte */
async function oeffnen(L) {
  let neu = null; if (navigator.onLine !== false) try { neu = await (await holen('offline.json', '', WARTEN)).json(); if (neu.stand === fertig.stand) neu = null; else { const s = neu.d['index.html'][0]; await L.put(platz('index.html', s), rein(await holen('index.html', s, WARTEN))); } } catch { neu = null; }
  jetzt = neu || fertig; await L.put(BASIS + '_jetzt', new Response(JSON.stringify(jetzt)));
}
async function liefern(e, pfad) {
  try {
    if (!await caches.has(SPEICHER)) return fetch(e.request); const L = await caches.open(SPEICHER); fertig ||= await lesen(L, '_fertig'); if (!fertig) return fetch(e.request);
    if (e.request.mode === 'navigate' && pfad === 'index.html') await oeffnen(L); jetzt ||= await lesen(L, '_jetzt') || fertig; const d = jetzt.d[pfad]; if (!d) return fetch(e.request);
    const da = await L.match(platz(pfad, d[0])); if (da) return rein(da);
    try { const r = await holen(pfad, d[0]); e.waitUntil(L.put(platz(pfad, d[0]), rein(r.clone())).catch(() => { })); return r; }
    catch { const alt = fertig.d[pfad] && await L.match(platz(pfad, fertig.d[pfad][0])); if (alt) return rein(alt); }
  } catch { }
  return fetch(e.request);
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'neu') fertig = null; if (e.data === 'weg') fertig = jetzt = null; });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASIS) || u.searchParams.has('h')) return; const pfad = decodeURIComponent(u.pathname.slice(WURZEL.length)) || 'index.html'; if (pfad === 'offline.json') return;
  e.respondWith(liefern(e, pfad));
});
