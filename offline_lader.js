'use strict';
// Arbeiter neben dem Spiel: lädt für offline.js die fehlenden Dateien, vergleicht die Prüfsummen und legt sie ab, ohne dass das Bild ruckelt.
let halt = false; const pause = ms => new Promise(f => setTimeout(f, ms));
onmessage = async ({ data: a }) => {
  if (a === 'halt') { halt = true; return; } const { basis, speicher, weg, zugleich } = a, platz = (p, s) => basis + p + '?h=' + encodeURIComponent(s); let da = 0, takt = 0, ende = '';
  const mehr = n => { da += n; if (performance.now() - takt > 250) { takt = performance.now(); postMessage({ da }); } };
  try {
    const L = await caches.open(speicher);
    const datei = async ([p, [s, g]]) => {
      let n = 0; try {
        const r = await fetch(platz(p, s), { cache: 'no-store' }); if (!r.ok) throw Error('netz'); const teile = [], l = r.body.getReader();
        for (;;) { const { done, value } = await l.read(); if (done) break; if (halt) { l.cancel(); throw Error('halt'); } teile.push(value); n += value.length; mehr(value.length); }
        const b = new Blob(teile), h = new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())); if (btoa(String.fromCharCode(...h)) !== s) throw Error('summe'); await L.put(platz(p, s), new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); mehr(g - n);
      } catch (e) { mehr(-n); throw e; }
    };
    const arbeiten = async () => { while (weg.length && !ende) { const d = weg.shift(); for (let v = 0; ; v++) { try { if (halt) throw Error('halt'); await datei(d); break; } catch (e) { if (e.name === 'QuotaExceededError') ende = 'voll'; else if (halt) ende = 'halt'; else if (v >= 5) ende = e.message === 'summe' ? 'summe' : 'netz'; if (ende) return; await pause(Math.min(8000, 600 * 2 ** v)); } } } };
    await Promise.all(Array.from({ length: zugleich }, arbeiten));
  } catch (e) { ende = e.name === 'QuotaExceededError' ? 'voll' : 'dienst'; }
  postMessage({ da, fertig: true, ende });
};
