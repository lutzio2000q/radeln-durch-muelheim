'use strict';
// Haltestellen und Soll-Fahrplan (Daten: VRR, CC BY; siehe README): Uhr in Deutschland, Linienwege, Schilder an den Masten und die Anzeige der nächsten Abfahrten.
const Fahrplan = (() => {
  const TAG = 864e5, BUS = 0, FARBE = ['#a5027d', '#00843d', '#1f7a3a'], nehmen = (l, f) => { let b = null, w = 1e9; for (const e of l) { const v = f(e); if (v < w) { w = v; b = e; } } return b; };
  let D = null, muster = [], anHalt = new Map(), busfelder = new Set(), T0 = 0, listen = new Map();

  // ---------- Uhr: immer die Zeit in Deutschland, gleich wo das Gerät steht
  let probe = null, diff = 0, gilt = 0, versatz = 0; const amt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  /** { tag: Tage seit 1970, sek: Sekunden seit Mitternacht } */
  function jetzt() {
    const ms = (probe ?? Date.now()) + versatz; if (ms >= gilt || ms < gilt - 6e4) { const p = {}; for (const e of amt.formatToParts(ms)) p[e.type] = +e.value; diff = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; gilt = (Math.floor(ms / 6e4) + 1) * 6e4; }
    const l = ms + diff, tag = Math.floor(l / TAG); return { tag, sek: (l - tag * TAG) / 1000 };
  }
  /** Nur für Prüfungen: feste Zeit, die mit dem Spiel weiterläuft */
  const jetztMs = () => (probe ?? Date.now()) + versatz, uhr = ms => { probe = ms; gilt = 0; listen.clear(); }, takt = dt => { if (probe != null) probe += dt * 1000; };

  /** Vorspulen an der Haltestelle, nur für Busse, Bahnen und Schiffe auf diesem Gerät */
  const vor = sek => { versatz += sek * 1000; gilt = 0; naechstes = 0; };

  // ---------- Kalender: gilt ein Tagessatz an diesem Tag? Außerhalb der Daten zählt der Regeltag des Wochentags, Feiertage wie Sonntage
  function feiertag(tag) {
    const d = new Date(tag * TAG), j = d.getUTCFullYear(), m = d.getUTCMonth() + 1, t = d.getUTCDate(); if ([101, 501, 1003, 1101, 1225, 1226].includes(m * 100 + t)) return true;
    const a = j % 19, b = j / 100 | 0, c = j % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + l - 7 * ((a + 11 * h + 22 * l) / 451 | 0) + 114, ostern = Date.UTC(j, (n / 31 | 0) - 1, n % 31 + 1) / TAG; return [-2, 1, 39, 50, 60].includes(tag - ostern);
  }
  function planTag(tag) { const i = tag - T0; if (i >= 0 && i < D.dauer) return i; const w = (tag + 4) % 7; return D.regel[w === 0 || feiertag(tag) ? 3 : w === 6 ? 2 : w === 5 ? 1 : 0]; }
  /** Alle Fahrten eines Tages */
  function liste(tag) {
    if (listen.has(tag)) return listen.get(tag); const i = planTag(tag), an = D.tage.map(s => parseInt(s[i >> 2], 16) >> 3 - (i & 3) & 1), l = [];
    for (const M of muster) { M.heute ??= new Map(); const m = []; for (const P of M.profile) for (const g of P.gruppen) if (an[g.satz]) for (const t0 of g.ab) { const F = { M, P, t0: t0 * 60, id: tag + ':' + M.nr + ':' + P.nr + ':' + t0 }; m.push(F); l.push(F); } M.heute.set(tag, m); if (M.heute.size > 4) M.heute.delete(M.heute.keys().next().value); }
    listen.set(tag, l); if (listen.size > 3) listen.delete(listen.keys().next().value); return l;
  }

  // ---------- Laden: Wegstücke zusammensetzen, Zeiten glätten
  async function laden() {
    try { D = await zaehlen(holen('fahrplan.json')); } catch (e) { console.warn('Ohne Fahrplan:', e.message); return; }
    try { // Züge ohne Halt in Mülheim stehen in einer eigenen Datei und kommen hier dazu
      const E = await holen('fernzuege.json'), v = [D.linien.length, D.ziele.length, D.tage.length, D.wege.length]; if (E.von !== D.von || E.bis !== D.bis) throw Error('gilt für andere Tage'); for (const k of ['linien', 'ziele', 'tage', 'wege']) D[k].push(...E[k]);
      for (const [li, ziel, fahne, ids, teile, fahrten] of E.muster) D.muster.push([li + v[0], ziel + v[1], fahne, ids, teile.map(i => i + v[3]), fahrten.map(([d, g]) => [d, g.map(([s, ...a]) => [s + v[2], ...a])])]);
    } catch (e) { console.warn('Ohne Fernzüge:', e.message); }
    T0 = Date.parse(D.von + 'T00:00Z') / TAG; D.dauer = Date.parse(D.bis + 'T00:00Z') / TAG - T0 + 1;
    const stuecke = D.wege.map(([f, tief]) => { let x = f[0], z = f[1]; const p = [[x / 10, z / 10]]; for (let i = 2; i < f.length; i += 2) p.push([(x += f[i]) / 10, (z += f[i + 1]) / 10]); return { p, tief }; });
    muster = D.muster.map(([li, ziel, fahne, ids, teile, fahrten], nr) => {
      const [linie, art, abruf] = D.linien[li], x = [], z = [], s = [], bei = [], tief = []; let l = 0;
      for (const [i, n] of teile.entries()) { const w = stuecke[n], a = l; for (const [px, pz] of w.p) { const k = x.length - 1, d = k < 0 ? 0 : Math.hypot(px - x[k], pz - z[k]); if (k >= 0 && d < .02) continue; l += d; x.push(px); z.push(pz); s.push(l); } if (w.tief) for (let j = 0; j < w.tief.length; j += 2) { const t = tief[tief.length - 1]; if (t && t[1] > a + w.tief[j] - 2) t[1] = a + w.tief[j + 1]; else tief.push([a + w.tief[j], a + w.tief[j + 1]]); } if (i < ids.length) bei.push(l); }
      const raus = teile.length > ids.length, knoten = [...(fahne & 1 ? [0] : []), ...bei, ...(raus ? [l] : [])], M = { nr, linie, art, abruf, ziel: D.ziele[ziel], rein: fahne & 1, weiter: fahne & 2, ids, x: Float32Array.from(x), z: Float32Array.from(z), s: Float32Array.from(s), bei, knoten, tief, lang: l };
      M.profile = fahrten.map(([diff, gruppen], p) => { const min = [0]; for (const d of diff) min.push(min[min.length - 1] + d); const soll = []; for (let i = 0; i < min.length;) { let j = i; while (j < min.length && min[j] === min[i]) j++; for (let k = i; k < j; k++) soll.push(min[i] * 60 + 60 * (k - i + .35) / (j - i)); i = j; } return { nr: p, min, soll, gruppen: gruppen.map(([satz, ...d]) => { let t = 0; return { satz, ab: d.map(v => t += v) }; }) }; }); // mehrere Halte in derselben Minute: gleichmäßig verteilt
      ids.forEach((h, i) => { if (!anHalt.has(h)) anHalt.set(h, []); anHalt.get(h).push([M, i]); });
      if (art === BUS && !abruf) for (let i = 0; i + 1 < x.length; i++) { const d = s[i + 1] - s[i]; for (let q = 0; q <= d; q += 6) busfelder.add(feld(x[i] + (x[i + 1] - x[i]) * q / (d || 1), z[i] + (z[i + 1] - z[i]) * q / (d || 1))); }
      return M;
    });
    stil();
  }
  const feld = (x, z) => Math.round(x / 9) * 4096 + Math.round(z / 9);
  /** Fährt hier ein Linienbus? (für parkende Autos) */
  const busweg = (x, z) => { for (const a of [-5, 5]) for (const b of [-5, 5]) if (busfelder.has(feld(x + a, z + b))) return true; return false; };

  // ---------- Wo müsste welcher Wagen gerade sein?
  /** Sollstelle auf dem Linienweg; vorher und nachher null */
  function sollBei(M, P, t, vorlauf = 0) {
    const Z = P.soll, k = M.knoten; if (t < Z[0]) return !M.rein && t > Z[0] - vorlauf ? k[0] : null; if (t > Z[Z.length - 1]) return null;
    let i = 0; while (i < Z.length - 2 && Z[i + 1] < t) i++; const steht = M.rein && i === Z.length - 2 && !M.weiter ? 0 : Math.min(15, (Z[i + 1] - Z[i]) * .35), f = Math.min(1, (t - Z[i]) / Math.max(1, Z[i + 1] - Z[i] - steht)); return k[i] + (k[i + 1] - k[i]) * f;
  }
  const punktBei = (M, s) => { let a = 0, b = M.s.length - 1; while (b - a > 1) { const m = a + b >> 1; if (M.s[m] <= s) a = m; else b = m; } const l = M.s[b] - M.s[a] || 1, f = Math.max(0, Math.min(1, (s - M.s[a]) / l)), dx = M.x[b] - M.x[a], dz = M.z[b] - M.z[a]; return [M.x[a] + dx * f, M.z[a] + dz * f, dx / l, dz / l]; };
  /** Fahrten, die laut Plan jetzt höchstens weit Meter entfernt sind: [{ F, s, x, z, d, t }], t = Sekunden seit Betriebstagsbeginn */
  function nahe(x, z, weit, vorlauf) {
    if (!D) return []; const { tag, sek } = jetzt(), out = []; for (const [g, t] of [[tag, sek], [tag - 1, sek + 86400]]) for (const F of liste(g)) { if (F.M.abruf && F.M.ids.length < 2 || t < F.t0 + F.P.soll[0] - vorlauf || t > F.t0 + F.P.soll[F.P.soll.length - 1]) continue; const s = sollBei(F.M, F.P, t - F.t0, vorlauf); if (s == null) continue; const p = punktBei(F.M, s), d = Math.hypot(p[0] - x, p[1] - z); if (d < weit) out.push({ F, s, x: p[0], z: p[1], d, tag: g }); } return out.sort((a, b) => a.d - b.d);
  }
  /** Sekunden seit Beginn des Betriebstags tag */
  const zeitAm = tag => { const j = jetzt(); return j.sek + (j.tag - tag) * 86400; };

  // ---------- Abfahrten
  /** Zug, der nach seinem letzten Halt auf der Karte noch weiterfährt: Man kann bis zur Stadtgrenze mitfahren */
  const rand = M => M.art === 2 && !!M.weiter && M.lang - M.bei[M.bei.length - 1] > 600;
  /** Nächste Abfahrten an den Steigen ids: [{ linie, art, ziel, abruf, in: Sekunden, um: 'h:mm', tag }] */
  function abfahrten(ids, wieviele = 5, weit = 7200) {
    if (!D) return []; const { tag, sek } = jetzt(), out = []; for (const g of [tag - 1, tag, tag + 1]) { liste(g); const v = (g - tag) * 86400; for (const h of ids) for (const [M, i] of anHalt.get(h) || []) { const letzte = i === M.ids.length - 1 && !M.weiter; if (letzte) continue; const k = i + (M.rein ? 1 : 0); for (const F of M.heute.get(g)) { const m = F.P.min[k] * 60 + F.t0 + v, ab = F.t0 + F.P.soll[k] + v - sek; if (ab < -5 || ab > weit) continue; out.push({ M, i, linie: M.linie, art: M.art, gleis: M.art === 2 ? D.halte[h][6] : '', tief: M.tief.some(([a, b]) => M.bei[i] > a && M.bei[i] < b), ziel: M.ziel, abruf: M.abruf, mit: i < M.bei.length - 1 || rand(M) /* Mitfahren möglich */, in: ab, um: (Math.floor(m / 3600) + 24) % 24 + ':' + String(m / 60 % 60).padStart(2, '0'), tag: Math.floor(m / 86400) }); } } }
    out.sort((a, b) => a.in - b.in); const da = new Set(); return out.filter(a => { const s = a.linie + a.ziel + a.um + a.tag; return !da.has(s) && da.add(s); }).slice(0, wieviele);
  }
  const linienAn = ids => { const m = new Map(); for (const h of ids) for (const [M, i] of anHalt.get(h) || []) if (i < M.ids.length - 1 || M.weiter) m.set(M.linie, M.art * -1000 + (parseInt(M.linie) || 5000 + (parseInt(M.linie.replace(/\D/g, '')) || 0)) + (M.abruf ? 5000 : 0)); return [...m].sort((a, b) => a[1] - b[1]).map(e => e[0]); };

  // ---------- Schilder an den Masten: Name und Linien, für die nächsten Haltestellen
  const bilder = new Map(), tafeln = [], ART = new Map(), farbe = l => { if (!ART.size) for (const M of muster) ART.set(M.linie, M.art); return FARBE[ART.get(l)] || '#444'; };
  function tafelBild(ids) {
    const s = ids.join(); if (!bilder.has(s)) {
      if (bilder.size > 40) { const [k, v] = bilder.entries().next().value; bilder.delete(k); v.map.dispose(); v.dispose(); }
      const c = leinwand(512, 352, g => {
        g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, 512, 352); g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, 512, 16); g.fillRect(0, 336, 512, 16); g.textBaseline = 'middle'; const n = D.halte[ids[0]][0], worte = n.split(/(?<=[ /-])/); g.fillStyle = '#10181f'; let gr = 66, z; for (; gr > 34; gr -= 4) { g.font = `800 ${gr}px Overpass,sans-serif`; z = ['']; for (const w of worte) if (g.measureText(z[z.length - 1] + w).width < 472 || !z[z.length - 1]) z[z.length - 1] += w; else z.push(w); if (z.length <= 2 && z.every(t => g.measureText(t).width < 474)) break; }
        z.slice(0, 2).forEach((t, i) => g.fillText(t.trim(), 20, z.length > 1 ? 62 + i * (gr + 6) : 84, 474)); const L = linienAn(ids); let x = 20, y = 214; g.font = '800 46px Overpass,sans-serif'; g.textAlign = 'center'; if (!L.length) { g.textAlign = 'left'; g.font = '600 34px Overpass,sans-serif'; g.fillStyle = '#4a555e'; g.fillText('Bürgerbus und Schulbus', 20, 220); }
        const klein = L.length > 8; if (klein) g.font = '800 36px Overpass,sans-serif'; for (const l of L) { const b = Math.max(klein ? 62 : 84, g.measureText(l).width + 22), h = klein ? 46 : 60; if (x + b > 496) { x = 20; y += h + 8; if (y > 330 - h / 2) break; } g.fillStyle = farbe(l); g.beginPath(); g.roundRect(x, y - h / 2, b, h, 8); g.fill(); g.fillStyle = '#fff'; g.fillText(l, x + b / 2, y + 3); x += b + 10; }
      }), t = einmal(new THREE.CanvasTexture(c)); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; bilder.set(s, pbr({ map: t, roughness: .4 }, null, 'schild'));
    } const m = bilder.get(s); bilder.delete(s); bilder.set(s, m); return m;
  }
  function masten(x, z, weit) { const l = []; for (const T of kacheln.values()) if (T.halte && T.fertig && abstand(T, x, z) < weit) for (const h of T.halte) { const d = Math.hypot(h[1] - x, h[3] - z); if (d < weit) l.push([d, h]); } return l.sort((a, b) => a[0] - b[0]); }
  function schilder(R) {
    if (!D) return; if (!tafeln.length) { const e = new THREE.PlaneGeometry(.93, .64), k = new THREE.BoxGeometry(.95, .66, .03), km = pbr({ color: '#8d9496', roughness: .5, metalness: .5 }); for (let i = 0; i < (FERN ? 6 : 10); i++) { const g = new THREE.Group(), a = new THREE.Mesh(e), b = new THREE.Mesh(e), kern = new THREE.Mesh(k, km); a.position.set(0, 0, .018); b.position.set(0, 0, -.018); b.rotation.y = Math.PI; kern.castShadow = true; g.add(a, b, kern); g.seiten = [a, b]; g.visible = false; szene.add(g); tafeln.push(g); } }
    const l = masten(R.x, R.z, 90); tafeln.forEach((g, i) => { const h = l[i] && l[i][1]; g.visible = !!h; if (!h || g.h === h) return; g.h = h; const [ids, x, y, z, w] = h; g.position.set(x - Math.cos(w) * .53, y + 2.16, z - Math.sin(w) * .53); g.rotation.y = -w; const m = tafelBild(ids); g.seiten[0].material = g.seiten[1].material = m; }); // hängt zur Gehwegseite, über Kopfhöhe
  }

  // ---------- Anzeige der nächsten Abfahrten, wenn man an einer Haltestelle ist
  let feldAn = null, box = null, naechstes = 0;
  function stil() {
    const s = document.createElement('style'); s.textContent = `#abfahrt{position:absolute;left:14px;top:104px;width:min(330px,calc(100vw - 170px));background:#10181ff0;color:#fff;border-radius:8px;padding:9px 12px 8px;font-size:15px;line-height:1.25;opacity:0;transition:opacity .35s;pointer-events:none}#abfahrt.da{opacity:1}
#abfahrt b{display:block;font-size:16px;font-weight:800;margin-bottom:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#abfahrt div{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 9px;align-items:center}#abfahrt i{font-style:normal;font-weight:800;border-radius:4px;padding:2px 6px 0;min-width:40px;text-align:center}#abfahrt u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffc64a}#abfahrt em{font-style:normal;font-weight:600;color:#ffc64a;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}#abfahrt p{margin:0;color:#dfe6ec}#abfahrt p+div{margin-top:5px}
@media(max-width:520px){#abfahrt{width:calc(100vw - 180px);font-size:14px;padding:7px 9px 6px}#abfahrt b{font-size:15px}#abfahrt i{min-width:32px;padding:2px 4px 0}#abfahrt div{gap:4px 6px}#abfahrt u{white-space:normal;line-height:1.12;overflow-wrap:anywhere}}@media(max-height:520px){#abfahrt{width:min(270px,32vw);font-size:14px;padding:6px 9px 5px}#abfahrt b{font-size:14px;margin-bottom:3px}}`;
    document.head.append(s); box = document.createElement('div'); box.id = 'abfahrt'; box.setAttribute('role', 'status'); document.getElementById('hud').append(box);
  }
  /** Steige gleichen Namens rund um diesen Mast */
  const nachbarn = ids => { const [n, x, z] = D.halte[ids[0]]; return D.halte.map((h, i) => h[0] === n && Math.hypot(h[1] - x, h[2] - z) < 2500 ? i : -1).filter(i => i >= 0); };
  const rein = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function zeile(a) { const m = Math.floor(a.in / 60); return `<i style="background:${FARBE[a.art]}">${rein(a.linie)}</i><u>${rein(a.ziel.replace('Mülheim Hauptb', 'Hauptb'))}</u><em>${a.abruf ? 'Anruf ' + a.um : a.in < 40 ? 'jetzt' : m < 1 ? '1 min' : m < 30 ? m + ' min' : a.um}</em>`; }
  function anzeigen(R, t) {
    if (!D || !box) return; const [d, h] = masten(R.x, R.z, 24)[0] || [99], nah = h && !Fahrgast.dabei && d < (feldAn === h ? 24 : 15) && Math.abs(h[2] - R.y) < 4 && Math.abs(R.v) < 9 ? h : null;
    if (nah !== feldAn) { feldAn = nah; naechstes = 0; if (!nah) box.classList.remove('da'); } if (!nah) return; const her = document.getElementById('herkunft'), voll = her && !her.hidden && +her.style.opacity > 0; box.style.top = document.getElementById('schild').offsetHeight + 28 + (voll ? her.offsetHeight + 8 : 0) + 'px'; if (t < naechstes) return; naechstes = t + 5;
    const ids = nachbarn(nah[0]), hoch = innerHeight < 520, l = abfahrten(ids, hoch ? 3 : innerWidth < 520 ? 4 : 5, 5400), name = `<b>${rein(D.halte[nah[0][0]][0])}</b>`; let s;
    if (l.length) s = `${l[0].in > 2700 ? '<p>Gerade fährt hier wenig.</p>' : ''}<div>${l.map(zeile).join('')}</div>`; else { const [a] = abfahrten(ids, 1, 172800), { tag } = jetzt(); s = a ? `<p>${jetzt().sek < 18000 || jetzt().sek > 79200 ? 'Betriebsruhe in der Nacht.' : 'Zurzeit fährt hier nichts.'} Nächste Fahrt ${a.tag > 0 ? a.tag > 1 ? 'übermorgen' : 'morgen' : 'heute'} um ${a.um} Uhr:</p><div>${zeile({ ...a, in: 1e5 })}</div>` : anHalt.size && ids.some(i => anHalt.has(i)) ? '<p>In den nächsten Tagen fährt hier nichts.</p>' : '<p>Bürgerbus oder Schulbus: keine Zeiten im Fahrplan des Verkehrsverbunds.</p>'; }
    if (box.s !== s + name) { box.innerHTML = name + s; box.s = s + name; } box.classList.add('da');
  }
  /** Aufruf aus der Spielschleife */
  let schildTakt = 0; function bild(R, t) { if (!D) return; if (t > schildTakt || t < schildTakt - 9) { schildTakt = t + .4; schilder(R); anzeigen(R, t); } }

  /** Was man hier rufen kann: am Mast oder auf dem Bahnsteig jede Linie einmal je Ziel, die nächste Abfahrt zuerst: [{ M, i, k, gleis, in }] */
  let rufe = [], rufKey = '', rufZeit = 0;
  function rufbar(R) {
    if (!D) return []; let ids = !R.unten && feldAn && feldAn[0]; // am Bahnsteig steht kein Mast
    if (!ids) { ids = []; for (let i = 0; i < D.halte.length; i++) { const h = D.halte[i]; if (h[4] !== 2 && !(h[4] === 1 && R.unten && h[5] & 8)) continue; const dx = R.x - h[1] / 10, dz = R.z - h[2] / 10; if (dx * dx + dz * dz < 12100) ids.push(i); } }
    const mast = !R.unten && feldAn, key = ids.join() + !!R.unten + (mast ? '' : [R.x / 2 | 0, R.z / 2 | 0]), { sek } = jetzt(); if (key === rufKey && Math.abs(sek - rufZeit) < 20) return rufe; rufKey = key; rufZeit = sek; const da = new Set(), nah = [1e9, 1e9]; let nx = 0, nz = 0;
    // Bahnsteig: nur die Gleise direkt an seinen beiden Kanten
    const kante = a => { if (mast) return true; const s = a.M.bei[a.i], [x0, z0, vx, vz] = punktBei(a.M, s); a.a = (R.x - x0) * vx + (R.z - z0) * vz; /* so weit steht man vor oder hinter dem Haltepunkt */ if (Math.abs(a.a) > (a.art === 2 ? 90 : 45)) return false; const [x, z, ux, uz] = punktBei(a.M, s + a.a), dx = x - R.x, dz = z - R.z; if (!nx && !nz) { nx = -uz; nz = ux; } a.q = (dz * ux - dx * uz) * Math.sign(nx * -uz + nz * ux || 1); if (Math.abs(a.q) > 8 || Math.abs(a.q) < 1.9) return false; const k = a.q > 0 ? 1 : 0; nah[k] = Math.min(nah[k], Math.abs(a.q)); return true; };
    return rufe = ids.length ? abfahrten(ids, 1e9, 90000).filter(a => { if (!a.mit || a.abruf || a.linie === 'U18' || a.tief !== !!R.unten || !kante(a)) return false; const k = a.linie + '>' + (mast ? a.M.ids[a.i + 1] : a.q > 0); a.k = k; return !da.has(k) && da.add(k); }).filter(a => mast || Math.abs(a.q) < nah[a.q > 0 ? 1 : 0] + 1.6) : [];
  }

  return { laden, bild, takt, uhr, get ms() { return jetztMs(); }, vor, rufbar, rand, jetzt, feiertag, nahe, zeitAm, abfahrten, linienAn, busweg, punktBei, FARBE, /** Steige des Mastes, an dem man steht */ get mast() { return feldAn && feldAn[0]; }, get da() { return !!D; }, get halte() { return D ? D.halte : []; }, get muster() { return muster; }, get stand() { return D && D.stand; }, /** Tunnelmünder: [x, z, Höhe] am Tor und weiter drinnen, in dm */ get muender() { return D && D.muender || []; } };
})();
