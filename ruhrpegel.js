'use strict';
// Echter Wasserstand der Ruhr: Pegel Schloßbrücke Mülheim (Wasserstraßen- und Schifffahrtsverwaltung, pegelonline.wsv.de). Er wird einmal beim Laden geholt, höchstens alle 15 Minuten, ohne Angaben zum Spieler.
// Gehoben oder gesenkt wird nur der Stau zwischen dem Kahlenbergwehr und dem Raffelberg: Oberhalb und unterhalb gilt dieser Pegel nicht. Ohne Antwort bleibt alles wie in den Höhendaten.
const Ruhrpegel = (() => {
  const URL = 'https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations/36fb2c81-5fc0-4f2c-8f37-347c822a4b59/W/currentmeasurement.json', FRISCH = 9e5, ALT = 3 * 36e5;
  const NORMAL = 31.9, TIEF = 31.6, HOCH = 32.45, SAAT = [-3340, 480], WARTEN = 2500; // außerhalb dieser Grenzen stünden Wege und Stege im Wasser oder trocken
  let wahl = merk.lies('radpegel') === 'normal' ? 'normal' : 'echt', stand = null, spiegel = null, frage = null, tafel = null;
  const lesen = () => { try { const s = JSON.parse(merk.lies('radpegelwert')); return s && Number.isFinite(s.w) && Number.isFinite(s.t) ? s : null; } catch { return null; } };
  async function holen() {
    const alt = lesen(), jung = s => s && Date.now() - s.geholt < FRISCH; if (jung(alt)) return alt; const a = new AbortController(), t = setTimeout(() => a.abort(), 9000);
    try { const r = await fetch(URL, { signal: a.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }), j = r.ok ? await r.json() : {}, w = +j.value, z = Date.parse(j.timestamp); if (!(w > 25 && w < 45) || !Number.isFinite(z)) throw Error('ohne Wert'); const s = { w, t: z, geholt: Date.now() }; merk.setz('radpegelwert', JSON.stringify(s)); return s; }
    catch { return alt && Date.now() - alt.t < ALT ? alt : null; } finally { clearTimeout(t); }
  }
  if (wahl === 'echt') frage = holen();
  /** Den Stau auf den Wert w bringen (m über NN): alle zusammenhängenden Wasserpunkte bekommen dieselbe Höhe; Uferpunkte daneben, die tiefer lägen, werden mitgehoben, damit nichts über das Land steht */
  function stellen(w) {
    const ziel = Math.round(w / HS), lo = Math.round(31.6 / HS), hi = Math.round(31.95 / HS), da = new Uint8Array(HD.length), rand = [], o = Math.round((SAAT[1] - HZ) / HR) * HN + Math.round((SAAT[0] - HX) / HR), l = [o]; if (HD[o] < lo || HD[o] > hi) return false; da[o] = 1;
    for (let i = 0; i < l.length; i++) for (const d of [1, -1, HN, -HN]) { const n = l[i] + d; if (!da[n] && HD[n] >= lo && HD[n] <= hi) { da[n] = 1; l.push(n); } }
    let ring = l; for (let r = 0; r < 2; r++) { const neu = []; for (const i of ring) for (const d of [1, -1, HN, -HN, HN + 1, HN - 1, 1 - HN, -1 - HN]) { const n = i + d; if (da[n] || HD[n] >= ziel) continue; da[n] = 1; neu.push(n); } rand.push(...neu); ring = neu; }
    for (const i of l) HD[i] = ziel; for (const i of rand) HD[i] = Math.max(HD[i], ziel); spiegel = ziel * HS; for (const W of Wehre.WEHR) if (W.art === 'walze') W.o += Math.max(0, spiegel - NORMAL); /* die Walzen am Raffelberg halten dagegen */ return true;
  }
  /** Nach dem Laden der Höhen, bevor die Karte gebaut wird: kurz auf die Antwort warten; kommt sie später, gilt sie beim nächsten Start */
  async function laden() { if (wahl !== 'echt') return; stand = await Promise.race([frage, new Promise(f => setTimeout(f, WARTEN, null))]); if (stand) stellen(Math.min(HOCH, Math.max(TIEF, stand.w))); }
  const zahl = (w, n = 2) => w.toFixed(n).replace('.', ','), uhr = t => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(t);
  const satz = () => { if (wahl !== 'echt') return ''; if (!stand) return 'Der Pegel antwortet gerade nicht, die Ruhr steht wie gewöhnlich.'; const d = Math.round((stand.w - NORMAL) * 100); return `Schloßbrücke um ${uhr(stand.t)} Uhr: ${zahl(stand.w)} m über NN, ${Math.abs(d) < 4 ? 'wie gewöhnlich' : `${Math.abs(d)} cm ${d > 0 ? 'höher' : 'niedriger'} als gewöhnlich`}.${stand.w > HOCH ? ' Hochwasser: Im Spiel steigt die Ruhr nur so weit, dass die Uferwege frei bleiben.' : ''}`; };

  // ---------- Pegellatte im Wasser und Tafel am Ufer vor der Schloßbrücke
  const LATTE = [-3321.6, 664], TAFEL = [-3309, 664.4], U0 = 31, U1 = 35;
  function bauen() {
    const g = new THREE.Group(), c = leinwand(512, 1024, k => {
      k.fillStyle = '#f3f3ee'; k.fillRect(0, 0, 128, 1024); const m = 1024 / (U1 - U0); k.textBaseline = 'middle'; k.textAlign = 'center'; for (let i = 0; i < (U1 - U0) * 10; i++) { const y = 1024 - (i + 1) * m / 10; k.fillStyle = '#16181b'; if (i % 2) k.fillRect(0, y, 62, m / 10); else for (let j = 0; j < 5; j += 2) k.fillRect(0, y + j * m / 50, 34, m / 50); if (i % 5 === 0) { const h = U0 + i / 10; k.font = `800 ${i % 10 ? 34 : 54}px Overpass, Arial, sans-serif`; k.fillStyle = i % 10 ? '#16181b' : '#c41f1a'; k.fillText(i % 10 ? '5' : String(h), 95, 1024 - i * m / 10 - (i ? 0 : 30)); } }
      k.translate(128, 0); k.fillStyle = '#1c3f73'; k.fillRect(0, 0, 384, 300); k.strokeStyle = '#fff'; k.lineWidth = 5; k.strokeRect(9, 9, 366, 282); k.fillStyle = '#fff'; k.font = '800 46px Overpass, Arial, sans-serif'; k.fillText('Ruhrpegel', 192, 54); k.font = '600 29px Overpass, Arial, sans-serif'; k.fillText('Schloßbrücke Mülheim', 192, 100); k.font = '800 74px Overpass, Arial, sans-serif'; k.fillText(stand ? zahl(stand.w) + ' m' : zahl(NORMAL) + ' m', 192, 178); k.font = '600 27px Overpass, Arial, sans-serif'; k.fillText(stand ? `über NN, heute ${uhr(stand.t)} Uhr` : 'über NN, gewöhnlich', 192, 246); k.fillStyle = '#7d8386'; k.fillRect(0, 310, 384, 200);
    }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const stoff = pbr({ map: t, roughness: .6, side: THREE.DoubleSide });
    const platte = (b, h, x, y, z, w, [u0, v0, u1, v1]) => { const e = new THREE.PlaneGeometry(b, h), a = e.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? u1 : u0, a.getY(i) ? v1 : v0); const o = new THREE.Mesh(e, stoff); o.position.set(x, y, z); o.rotation.y = w; o.castShadow = o.receiveShadow = true; g.add(o); };
    const ost = Math.PI / 2, y = H(...TAFEL); for (const s of [1, -1]) platte(.34, U1 - U0, LATTE[0] + s * .05, (U0 + U1) / 2, LATTE[1], s * ost, [0, 0, .25, 1]); platte(1.28, 1, TAFEL[0] + .05, y + 1.75, TAFEL[1], ost, [.25, 1 - 300 / 1024, 1, 1]); platte(1.28, 1, TAFEL[0] - .02, y + 1.75, TAFEL[1], -ost, [.4, 1 - 480 / 1024, .8, 1 - 330 / 1024]);
    const T = [[kiste, '#6d7376', [LATTE[0], (U0 + U1) / 2 - .6, LATTE[1]], [.07, U1 - U0 + 1.3, .2], [.4, .6, 0]], ...[-.5, .5].map(s => [rohr, '#7d8386', [TAFEL[0] - .05, y + 1, TAFEL[1] + s], [.035, 2.6, .035], [.4, .6, 0]])], o = new THREE.Mesh(form(T), dingMat); o.castShadow = o.receiveShadow = true; g.add(o); szene.add(g); return g;
  }
  function bild(R) { const da = Math.hypot(R.x - LATTE[0], R.z - LATTE[1]) < (FERN ? 160 : 260); if (da && !tafel) tafel = bauen(); if (tafel) tafel.visible = da; }
  return { laden, bild, satz, stellen, NORMAL, get wahl() { return wahl; }, set wahl(w) { wahl = w; merk.setz('radpegel', w); }, get spiegel() { return spiegel; }, get stand() { return stand; } };
})();
