'use strict';
{
const $ = i => document.getElementById(i), klemm = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const dreh = d => ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
const melde = (() => { let t; return (s, ms = 2600) => { $('meldung').textContent = s; $('meldung').style.opacity = 1; clearTimeout(t); t = setTimeout(() => $('meldung').style.opacity = 0, ms); }; })();

addEventListener('resize', groesse); groesse();

// ---------- Übersicht: Stadtplan und Gelände in der Ferne
let grenze = null, teile = [], ziele = [], strassenInfo = new Map(), planBild, P0, PS;
function planMalen(ueb) {
  const x0 = HX, z0 = HZ, b = (HN - 1) * HR, h = (HM - 1) * HR, s = (FERN ? 2048 : 3600) / Math.max(b, h); P0 = [x0, z0]; PS = s;
  return leinwand(Math.round(b * s), Math.round(h * s), (g, W, HH) => {
    const zieh = p => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo']((p[i] - x0) * s, (p[i + 1] - z0) * s); }, art = a => ueb.filter(e => e[0] === a);
    g.fillStyle = '#cdd5bd'; g.fillRect(0, 0, W, HH); g.lineJoin = g.lineCap = 'round';
    zieh(grenze); g.closePath(); g.fillStyle = '#e4e6d2'; g.fill();
    g.fillStyle = '#a5c08a'; for (const e of art('wald')) { zieh(e[1]); g.fill(); } g.fillStyle = '#7db3d8'; for (const e of art('wasser')) { zieh(e[1]); g.fill(); }
    const strich = (a, f, w) => { g.strokeStyle = f; g.lineWidth = Math.max(w * s, .8); for (const e of art(a)) { zieh(e[1]); g.stroke(); } };
    strich('wohn', '#b9b5a8', 12); strich('wohn', '#fff', 8); strich('bahn', '#6b6b6b', 6); strich('strasse', '#b58b2d', 22); strich('strasse', '#ffdf80', 16); strich('autobahn', '#a34b2a', 30); strich('autobahn', '#ee8a5c', 22);
    g.setLineDash([26 * s * 3, 14 * s * 3]); strich('stadtteil', '#6b4d8a80', 9); g.setLineDash([]); zieh(grenze); g.closePath(); g.strokeStyle = '#6b4d8a'; g.lineWidth = 22 * s; g.stroke();
  });
}
function ferne(ueb) {
  const f = Math.round(100 / HR), n = Math.ceil((HN - 1) / f), m = Math.ceil((HM - 1) / f), p = [], u = [], ix = [], b = (HN - 1) * HR, h = (HM - 1) * HR;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = HX + Math.min(i * f, HN - 1) * HR, z = HZ + Math.min(j * f, HM - 1) * HR; p.push(x, H(x, z) - 3, z); u.push((x - HX) / b, 1 - (z - HZ) / h); if (i && j) { const D = j * (n + 1) + i, C = D - 1, B = D - n - 1, A = B - 1; ix.push(A, C, B, B, C, D); } }
  const tr = [...(ueb.find(e => e[0] === 'troege')?.[1] || []), ...Unten.kaesten()], w = f * HR; for (let t = 0; t < tr.length; t += 4) for (let j = Math.floor((tr[t + 1] - HZ) / w); j <= Math.ceil((tr[t + 3] - HZ) / w); j++) for (let i = Math.floor((tr[t] - HX) / w); i <= Math.ceil((tr[t + 2] - HX) / w); i++) { const k = (j * (n + 1) + i) * 3; if (p[k + 1] != null) p[k + 1] = H(p[k], p[k + 2]) - 11; } // unter den Gleiströgen tiefer, sonst schaute es darin heraus
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = HANDY ? 1024 : 2048, malen = nur => { const c = leinwand(N, N, k => {
    const zug = p => { k.beginPath(); for (let i = 0; i < p.length; i += 2) k[i ? 'lineTo' : 'moveTo']((p[i] - HX) / b * N, (p[i + 1] - HZ) / h * N); }; k.lineCap = k.lineJoin = 'round';
    const r = zufall(5); if (nur) k.clearRect(0, 0, N, N); else { k.fillStyle = '#4c6227'; k.fillRect(0, 0, N, N); } if (!nur) for (let i = 0; i < 5000; i++) { k.fillStyle = ['#566a2c40', '#43582340', '#6b6a3a30', '#3d512040'][r() * 4 | 0]; k.beginPath(); k.ellipse(r() * N, r() * N, 5 + r() * 26, 5 + r() * 18, r() * 3, 0, 7); k.fill(); }
    const strich = (a, f, w) => { k.strokeStyle = f; k.lineWidth = w; for (const e of ueb) if (e[0] === a) { zug(e[1]); k.stroke(); } }, mal = (a, f) => { k.fillStyle = f; for (const e of ueb) if (e[0] === a) { zug(e[1]); k.fill(); } };
    if (!nur) { strich('wohn', '#7d705f', 9); strich('wohn', '#53632f', 4); mal('wald', '#2f4319'); } mal('wasser', nur ? '#59686f' : '#2b3a33'); strich('strasse', nur ? '#4d4f50c0' : '#4d4f50', nur ? 1.8 : 2.5); strich('autobahn', '#55585a', nur ? 3.4 : 4);
  });
  const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, t = malen();
  const malt = { value: 0 }, nah = { value: SICHT * .8 }, mat = pbr({ map: t, roughness: .95 }, s => { Object.assign(s.uniforms, { uSicht: nah, uMalt: malt, uKachel: Horizont.uKachel, uDecke: Horizont.uDecke, uDeckeOrt: Horizont.uDeckeOrt }); s.fragmentShader = s.fragmentShader.replace('void main() {', Horizont.BODEN + 'uniform float uSicht,uMalt;uniform sampler2D uKachel;void main() {').replace('#include <emissivemap_fragment>', 'if(uNacht>.3)totalEmissiveRadiance+=fernlicht(vWelt.xz,distance(vWelt,cameraPosition),decke(vWelt.xz).r);').replace('#include <map_fragment>', 'if(distance(vWelt.xz,uRad.xz)<uSicht||uMalt>.5&&uSicht>0.&&texture2D(uKachel,(floor(vWelt.xz/500.)+vec2(18.5,10.5))/vec2(24.,30.)).r>.5)discard;\nif(uMalt>.5){vec4 k=texture2D(map,vMapUv);diffuseColor.rgb=fernboden(vWelt.xz,distance(vWelt,cameraPosition))*(1.-k.a)+k.rgb;}else{\n#include <map_fragment>\ndiffuseColor.rgb*=mix(.75,1.2,fbm(vWelt.xz*.02));\n{float gr=smoothstep(.0,.05,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)),wa=smoothstep(.0,.06,diffuseColor.b-diffuseColor.g);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(1.),vec3(1.5,.95,.65),max(uJahr.x,uJahr.y*.7)),gr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.545,.60,.68)*mix(1.,.55,gr*fbm(vWelt.xz*.05)),uJahr.w*.9*(1.-wa));}}'); }, 'ferne');
  const M = new THREE.Mesh(g, mat); M.frustumCulled = false; M.name = 'ferne'; M.userData.sicht = nah; szene.add(M);
  // Sobald die Bodenbedeckung da ist (horizont.js), kommt der Boden von dort; gemalt werden dann nur noch Straßen und Gewässer
  M.userData.malen = () => { const neu = malen(true); neu.premultiplyAlpha = true; mat.map.dispose(); mat.map = neu; malt.value = 1; };
}
const imVieleck = (p, x, z) => { let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) d = !d; return d; };
const RANDSTREIFEN = 460; // so weit reicht die Karte über die Stadtgrenze hinaus (450 m in 1_auslesen.py), die Brücken dort sollen ganz befahrbar sein
const hinterRand = (x, z) => vonGrenze(x, z) > RANDSTREIFEN + 25;
const vonGrenze = (x, z) => { if (imVieleck(grenze, x, z)) return 0; let m = 1e9; for (let i = 0, j = grenze.length - 2; i < grenze.length; j = i, i += 2) { const ax = grenze[j], az = grenze[j + 1], ux = grenze[i] - ax, uz = grenze[i + 1] - az, f = klemm(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1); m = Math.min(m, Math.hypot(x - ax - ux * f, z - az - uz * f)); } return m; };

// ---------- Straßenschilder
const schildTex = new Map(), schilder = [], schildPfahl = pbr({ color: '#8d9496', roughness: .4, metalness: .7 }), rueckMat = pbr({ color: '#9aa0a2', roughness: .5, metalness: .4 });
function schildBild(n) {
  if (!schildTex.has(n)) {
    if (schildTex.size > 90) { const [k, v] = schildTex.entries().next().value; schildTex.delete(k); v.map.dispose(); v.dispose(); }
    const c = leinwand(512, 80, g => { g.fillStyle = '#0b4a9c'; g.fillRect(0, 0, 512, 80); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(5, 5, 502, 70); g.fillStyle = '#fff'; g.font = '600 46px Overpass,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 256, 44, 474); });
    const t = einmal(new THREE.CanvasTexture(c)); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; schildTex.set(n, pbr({ map: t, roughness: .35 }, null, 'schild'));
  } const m = schildTex.get(n); schildTex.delete(n); schildTex.set(n, m); return m;
}
for (let i = 0; i < 16; i++) {
  const g = new THREE.Group(), pf = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, 3.1, 10), schildPfahl); pf.position.y = 1.55; g.add(pf);
  g.tafeln = [2.95, 2.62].map(y => { const t = new THREE.Group(); t.position.y = y; const e = new THREE.PlaneGeometry(1.9, .3), a = new THREE.Mesh(e), b = new THREE.Mesh(e); a.position.z = .02; b.position.z = -.02; b.rotation.y = Math.PI; const kern = new THREE.Mesh(new THREE.BoxGeometry(1.92, .32, .034), rueckMat); kern.castShadow = true; t.add(a, b, kern); a.schild = b.schild = true; g.add(t); return t; }); g.visible = false; szene.add(g); schilder.push(g);
}
function schilderSetzen() {
  const l = []; for (const T of kacheln.values()) if (T.schilder && abstand(T, R.x, R.z) < 130) for (const s of T.schilder) { const d = (s.x - R.x) ** 2 + (s.z - R.z) ** 2; if (d < 16900) l.push([d, s]); }
  l.sort((a, b) => a[0] - b[0]);
  schilder.forEach((g, i) => { const s = l[i] && l[i][1]; g.visible = !!s; if (!s || g.s === s) return; g.s = s; g.position.set(s.x, s.y ?? H(s.x, s.z), s.z); [[s.a, s.wa], [s.b, s.wb]].forEach(([n, w], k) => { const m = schildBild(n); g.tafeln[k].rotation.y = -w; g.tafeln[k].children.forEach(p => p.schild && (p.material = m)); }); });
}

// ---------- Ladenschilder: was es dort gibt, ohne Firmennamen; Farbe und Schrift nach dem Ort
const ladenTex = new Map(), laeden = [], LT = [['#ffffff', '#1a2430'], ['#1d3557', '#ffffff'], ['#7a1420', '#fff4e4'], ['#f2c230', '#221c10'], ['#14532d', '#f5f1e2'], ['#222428', '#f0e6cf'], ['#e8e2d4', '#7a1420'], ['#c2410c', '#ffffff']];
function ladenBild(l) {
  const q = Math.abs(Math.round(l.x * 3 + l.z * 5)) % 32, s = l.n + '|' + l.b + '|' + q; if (!ladenTex.has(s)) {
    if (ladenTex.size > 70) { const [k, v] = ladenTex.entries().next().value; ladenTex.delete(k); v.map.dispose(); v.dispose(); }
    const [grund, schrift] = l.art === 'pharmacy' ? ['#ffffff', '#c8102e'] : LT[q % LT.length], w = Math.min(1024, Math.round(l.b / .62 * 96)), art = ['800 58px Overpass,sans-serif', '600 56px Georgia,serif', '600 60px Overpass,sans-serif', 'italic 600 56px Georgia,serif'][q >> 3];
    const c = leinwand(w, 96, g => { g.fillStyle = grund; g.fillRect(0, 0, w, 96); g.fillStyle = schrift; g.font = art; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l.n, w / 2, 52, w - 40); }), t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    ladenTex.set(s, pbr({ map: t, roughness: .3, emissive: '#fff', emissiveMap: t, emissiveIntensity: 1 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=texture2D(map,vMapUv).rgb*(.02+uNacht*.8);'); }, 'laden'));
  } const m = ladenTex.get(s); ladenTex.delete(s); ladenTex.set(s, m); return m;
}
{ const kern = new THREE.BoxGeometry(1, .62, .14), vorne = new THREE.PlaneGeometry(1, .62); for (let i = 0; i < 26; i++) { const g = new THREE.Group(), k = new THREE.Mesh(kern, rueckMat), v = new THREE.Mesh(vorne, rueckMat); v.position.z = .074; k.castShadow = true; g.add(k, v); g.v = v; g.visible = false; szene.add(g); laeden.push(g); } }
// Hausnummern neben den Haustüren: ein Netz für die nächsten Schilder, Ziffern aus einer Tafel
const NR = 48, nrNetz = (() => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0b4a9c'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.font = '700 100px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'0123456789abcdef'].forEach((s, i) => g.fillText(s, i * 64 + 32, 70));
  const t = einmal(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.BufferGeometry(), n = NR * 6; for (const [k, m] of [['position', 3], ['normal', 3], ['uv', 2]]) o.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4 * m), m).setUsage(THREE.DynamicDrawUsage));
  const ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); o.setIndex(ix); const m = new THREE.Mesh(o, pbr({ map: t, roughness: .4, side: THREE.DoubleSide })); m.frustumCulled = false; szene.add(m); return m;
})(); let nrStand = '';
function nummernSetzen() {
  const l = []; for (const T of kacheln.values()) if (T.hausnr && abstand(T, R.x, R.z) < 60) for (const s of T.hausnr) { const d = (s[0][0] - R.x) ** 2 + (s[0][2] - R.z) ** 2; if (d < 3600) l.push([d, s]); }
  l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, NR); const stand = l.map(e => e[1][0][0].toFixed(1) + e[1][2]).sort().join(); if (stand === nrStand) return; nrStand = stand;
  const g = nrNetz.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; let i = 0;
  for (const [, [q, v, nr]] of l) { const z = [...nr.toLowerCase()].filter(s => '0123456789abcdef'.includes(s)).slice(0, 4), b = .2, h = .42; [' ', ...z, ' '].forEach((s, k, a) => { const rand = s === ' ', weit = z.length * b / 2, x0 = rand ? (k ? weit : -weit - .06) : (k - 1) * b - weit, x1 = rand ? x0 + .06 : x0 + b, t = rand ? 0 : '0123456789abcdef'.indexOf(s) / 16, t1 = rand ? .002 : t + 1 / 16; for (const [x, y, tu, tv] of [[x0, -h / 2, t, 0], [x1, -h / 2, t1, 0], [x1, h / 2, t1, 1], [x0, h / 2, t, 1]]) { p.setXYZ(i, q[0] + v[1] * x, q[1] + y, q[2] - v[0] * x); n.setXYZ(i, v[0], 0, v[1]); u.setXY(i++, tu, tv); } }); }
  p.needsUpdate = n.needsUpdate = u.needsUpdate = true; g.setDrawRange(0, i / 4 * 6);
}
function laedenSetzen() {
  const l = []; for (const T of kacheln.values()) if (T.laeden && T.laeden.length && abstand(T, R.x, R.z) < 150) for (const s of T.laeden) { const d = (s.x - R.x) ** 2 + (s.z - R.z) ** 2; if (d < 22500) l.push([d, s]); }
  l.sort((a, b) => a[0] - b[0]); laeden.forEach((g, i) => { const s = l[i] && l[i][1]; g.visible = !!s; if (!s || g.s === s) return; g.s = s; g.position.set(s.x + Math.cos(s.w) * .16, H(s.x, s.z) + (s.y || 3.08), s.z + Math.sin(s.w) * .16); g.rotation.y = Math.PI / 2 - s.w; g.scale.x = s.b * .92; g.v.material = ladenBild(s); });
}

// ---------- Eingabe
const tasten = new Set(), tipp = { lenk: 0, gas: false, bremse: false }; let faehrt = false, kameraArt = +merk.lies('radkamera') % 3 || 0;
const TASTE = { ArrowUp: 'vor', KeyW: 'vor', ArrowDown: 'rueck', KeyS: 'rueck', Space: 'bremse', ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ShiftLeft: 'kraft', ShiftRight: 'kraft' };
addEventListener('keydown', e => {
  if (!$('plan').hidden) { if (e.key === 'Escape') planZu(); return; }
  if (!$('gruppe').hidden) { if (e.key === 'Escape') Mit.zu(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (Foto.taste(e)) return; if (!faehrt) return Menue.taste(e); if (e.key === 'Escape') return anhalten();
  if (TASTE[e.code]) { tasten.add(TASTE[e.code]); e.preventDefault(); if (document.activeElement !== document.body) document.activeElement.blur(); return; }
  if (e.repeat) return; if (e.code === 'KeyM') e.preventDefault(); ({ KeyM: planAuf, KeyC: kameraWechsel, KeyG: grafikWechsel, KeyL: zeitWechsel, KeyB: klingeln, KeyN: tonWechsel, KeyR: zurueck, KeyT: Mit.auf, KeyE: Tun.los, KeyU: Mitnahme.uebernehmen, KeyJ: Luftbild.weiter, KeyX: Robotaxi.rufen, KeyF: Foto.auf }[e.code] || (() => {}))();
});
addEventListener('keyup', e => tasten.delete(TASTE[e.code])); addEventListener('blur', () => { tasten.clear(); tipp.gas = tipp.bremse = false; tipp.lenk = 0; });
if (FERN) document.body.classList.add('tippen');
{ const L = $('lenk'), z = e => { const r = L.getBoundingClientRect(); tipp.lenk = klemm((e.clientX - r.left - r.width / 2) / 48, -1, 1); $('knauf').style.transform = `translateX(${tipp.lenk * 42}px)`; }, aus = () => { tipp.lenk = 0; $('knauf').style.transform = ''; };
  L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); z(e); }); L.addEventListener('pointermove', e => L.hasPointerCapture(e.pointerId) && z(e)); L.addEventListener('pointerup', aus); L.addEventListener('pointercancel', aus);
  for (const k of ['gas', 'bremse']) { $(k).addEventListener('pointerdown', e => { $(k).setPointerCapture(e.pointerId); tipp[k] = true; }); for (const a of ['pointerup', 'pointercancel']) $(k).addEventListener(a, () => tipp[k] = false); } }
addEventListener('contextmenu', e => FERN && e.preventDefault());
// Zwei Daumen auf dem Bildschirm sind Lenken und Treten, kein Aufziehen der Seite: Safari beachtet dafür weder touch-action noch den Kopf der Seite zuverlässig
if (FERN) {
  const halt = e => { if (e.cancelable) e.preventDefault(); }, fest = { passive: false }, kopf = document.querySelector('meta[name=viewport]'), normal = kopf.content, V = window.visualViewport; let finger = 0, uhr = 0;
  for (const a of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(a, halt, fest);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) halt(e); }, fest); for (const a of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(a, e => { finger = e.touches.length; if (!finger) pruefen(); }, { passive: true });
  /** Ist die Seite doch vergrößert oder verschoben (Drehen, Tastatur, alter Stand beim Neuladen), kommt sie von selbst zurück */
  const pruefen = () => { clearTimeout(uhr); uhr = setTimeout(() => { if (finger || document.activeElement?.tagName === 'INPUT') return; if (V && V.scale > 1.01) { kopf.content = normal + ',minimum-scale=1'; setTimeout(() => { kopf.content = normal; }, 120); } if (scrollX || scrollY || V && (V.offsetTop > 1 || V.offsetLeft > 1)) scrollTo(0, 0); }, 250); };
  if (V) for (const a of ['resize', 'scroll']) V.addEventListener(a, pruefen); for (const a of ['orientationchange', 'pageshow', 'focusout']) addEventListener(a, pruefen); pruefen();
}

function zeitWechsel() { const z = (zeit + 1) % ZEITEN.length; Wetter.stellen(''); tageszeit(z).then(Menue.zeitGewechselt); Mit.ruf({ a: 'zeit', z }); }
function klingeln() { if (Fuehrerstand.an) return Klang.bimmel(true, 4); laeuten(1); Leben.klingeln(); Tiere.klingeln(); Vogelwelt.klingeln(); Mit.ruf({ a: 'klingel' }); }
const laeuten = Klang.klingel;
function tonWechsel() { const an = Klang.umschalten(); melde(an ? 'Ton eingeschaltet' : 'Ton ausgeschaltet'); }
function kameraWechsel() { kameraArt = (kameraArt + 1) % 3; merk.setz('radkamera', kameraArt); melde(Ballon.sitzt ? ['Kamera neben dem Ballon', 'Kamera weiter weg', 'Blick aus dem Korb'][kameraArt] : Fahrgast.dabei ? ['Kamera hinter dem Fahrzeug', 'Kamera weiter weg', 'Blick nach vorn'][kameraArt] : Trecker.fahr ? ['Kamera hinter ' + Trecker.fahr.dem, 'Kamera weiter weg', Trecker.fahr.innen][kameraArt] : Trecker.an ? ['Kamera hinter dem Trecker', 'Kamera weiter weg', 'Blick aus der Kabine'][kameraArt] : Kanu.fahr ? ['Kamera hinter ' + Kanu.fahr.dem, 'Kamera weiter weg', Kanu.fahr.innen][kameraArt] : Kanu.an ? ['Kamera hinter dem Kanu', 'Kamera weiter weg', 'Blick aus dem Kanu'][kameraArt] : ['Kamera hinter dem Rad', 'Kamera weiter weg', 'Blick über den Lenker'][kameraArt]); }

// ---------- Fahren
const R = { x: 0, z: 0, y: 0, hub: 0, kurs: Math.PI / 2, v: 0, lenk: 0, neig: 0, nick: 0, weg: 0, wo: 0, stoesse: 0, gleitet: 0, klemmt: 0 };
function stellen(x, z, kurs, h) { Aufzug.abbrechen(); Fahrgast.abbrechen(); Kanu.abbrechen(); Trecker.abbrechen(); R.x = x; R.z = z; R.v = 0; R.lenk = R.neig = 0; if (kurs != null) R.kurs = kurs; R.y = h ?? H(x, z); R.hub = 0; kamKurs = R.kurs; kamPos = null; }
function zurueck() { const w = naechsterWeg(R.x, R.z, w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE); if (w) stellen(w.x, w.z, Math.abs(dreh(w.kurs - R.kurs)) > Math.PI / 2 ? w.kurs + Math.PI : w.kurs, w.h); }
const frei = (x, z) => { if (Verkehr.blockt(x, z, R.y) || Aufzug.blockt(x, z) || Buedchen.blockt(x, z, R.y) || Festplatz.blockt(x, z, R.y) || Tanken.blockt(x, z, R.y) || Maerkte.blockt(x, z, R.y) || Strom.blockt(x, z, R.y) || Ufer.blockt(x, z, R.y) || Bruecken.blockt(x, z, R.y) || Ruhrbruecken.blockt(x, z, R.y) || Viadukt.blockt(x, z, R.y) || Fachwerk.blockt(x, z, R.y) || Promenade.blockt(x, z, R.y) || Ubahn.blockt(x, z, R.y) || Hafen.blockt(x, z, R.y) || Denkmaeler.blockt(x, z, R.y) || Drachen.blockt(x, z) || Angler.blockt(x, z) || Ballon.blockt(x, z) || Felder.blockt(x, z) || Trecker.blockt(x, z) || Bahnsteige.blockt(x, z, R.y) || Unten.blockt(x, z, R.y, R)) return false; const u = untergrund(x, z), f = fahrflaeche(x, z, R.y); if (f.unten) return true; if (f.trog ? Math.abs(f.y - R.y) > .9 : R.trog && f.y > R.y + .9) return false; /* Wand eines Gleistrogs */ if (R.deck && R.y > H(x, z) + .85 && (!f.deck && !(R.y < f.y + .95 && wegHier(x, z) && wegHier(R.x, R.z)) || f.y < R.y - .9 && !(f.treppe != null && f.y > R.y - 2.6 && Math.cos(f.treppe - R.kurs) > .4))) return false; /* Geländer, auch über der Treppe nebenan; vom Rand auf den Weg, auf dem man ohnehin fährt, geht es hinunter, nur in Treppenrichtung geht es hinunter */ if (f.deck && f.y > H(x, z) + 2.5) return true; if (u === 'wasser' && !f.deck) { if (Math.abs(R.v) > 1) melde('Da geht es ins Wasser'); return false; } return u !== 'haus' && ((f.deck ? f.mitte : wegHier(x, z)) || !imDamm(x, z, f.y)); };
let warnung = 0;
/** Wer am Geländer oder an einer Wand entlangrutscht und trotzdem eine Sekunde lang voll dagegen lenkt, will umdrehen: abbremsen und das Rad auf der Stelle herumheben, bis der Weg frei ist. */
const U0 = { seite: 0, t: 0, kurs: 0, streift: false, dreht: 0 };
function umsetzen(dt, gas) {
  const seite = (gas || R.v > .5 || U0.dreht) && R.v > -.1 && Math.abs(R.lenk) > .8 ? Math.sign(R.lenk) : 0; if (!seite || seite !== U0.seite) { Object.assign(U0, { seite, t: 0, kurs: R.kurs, streift: false, dreht: 0 }); return false; }
  if (U0.dreht) { R.kurs = dreh(R.kurs + seite * 2 * dt); U0.dreht += 2 * dt; const fx = Math.sin(R.kurs), fz = -Math.cos(R.kurs); if (U0.dreht > .6 && frei(R.x + fx * .7, R.z + fz * .7) && frei(R.x + fx * 1.2, R.z + fz * 1.2) || U0.dreht > 7) { U0.dreht = U0.t = 0; U0.kurs = R.kurs; U0.streift = false; return false; } return true; }
  if ((U0.t += dt) < 1) return false; if (!U0.streift || dreh(R.kurs - U0.kurs) * seite > .3) { U0.t = 0; U0.kurs = R.kurs; U0.streift = false; return false; }
  if (R.v > 1.7) { R.v -= 5 * dt; return false; } U0.dreht = .01; return true;
}
function fahren(dt) {
  if (Aufzug.schritt(dt, R)) return;
  if (Fahrgast.schritt(dt, R, klemm((tasten.has('rechts') ? 1 : 0) - (tasten.has('links') ? 1 : 0) + tipp.lenk, -1, 1))) return;
  const t = tasten, gas = t.has('vor') || tipp.gas, kraft = t.has('kraft'), brems = t.has('bremse') || tipp.bremse || t.has('rueck');
  const ziel = klemm((t.has('rechts') ? 1 : 0) - (t.has('links') ? 1 : 0) + tipp.lenk, -1, 1); if (Kanu.schritt(dt, R, ziel, gas, kraft, brems, t.has('rueck') || tipp.bremse) || Trecker.schritt(dt, R, ziel, gas, kraft, brems, t.has('rueck') || tipp.bremse)) return; R.lenk += (ziel - R.lenk) * Math.min(1, dt * 5);
  const fx = Math.sin(R.kurs), fz = -Math.cos(R.kurs), belag = R.deck ? 'strasse' : untergrund(R.x, R.z);
  const eben = d => { const h = fahrflaeche(R.x + fx * d, R.z + fz * d, R.y).y; return Math.abs(h - R.y) > .6 ? R.y : h; }, hv = eben(.55), hh = eben(-.55), steig = klemm((hv - hh) / 1.1, -.3, .3);
  let a = 0; const w = Math.abs(R.v), Q = MeinRad.jetzt;
  if (gas) a += R.v < 0 ? 5 : Math.min(2.6, ((kraft ? Q.kraft : Q.watt) + Q.motor * klemm((7.1 - w) / .7, 0, 1)) / (Q.masse * Math.max(w, 1.4)));
  if (gas && steig > .02 && w < 2.6) a += 9.81 * steig * .9; // im kleinen Gang kommt man jeden Berg hoch
  if (brems) { if (R.v > .15) a -= 6; else if (t.has('rueck') || tipp.bremse) a -= R.v > -1.3 ? 1.6 : 0; }
  a -= 9.81 * steig * (gas || w > .6 ? 1 : 0); a -= Math.sign(R.v) * ((belag === 'strasse' ? Q.roll : Q.wild) + Q.luft * w * w + (gas || w > 1.5 ? 0 : .5));
  const v0 = R.v; R.v = klemm(R.v + a * dt, -1.5, 19); if (!gas && !brems && Math.sign(v0) !== Math.sign(R.v) && w < .6) R.v = 0; if (brems && v0 > 0 && R.v < 0) R.v = 0;
  const rate = R.lenk * 1.75 * Q.lenk / (1 + Math.abs(R.v) * .16) * klemm(Math.abs(R.v) / 1.6, 0, 1) * Math.sign(R.v || 1); R.kurs = dreh(R.kurs + rate * dt);
  // Hindernisse: erst geradeaus, sonst mit der kleinsten Ausweichrichtung daran entlanggleiten, sonst stehen bleiben
  const weit = Math.abs(R.v) * dt, hin = R.kurs + (R.v < 0 ? Math.PI : 0); let x = R.x, z = R.z; R.gleitet = 0;
  if (umsetzen(dt, gas)) R.v = 0;
  else if (!frei(x, z)) { x += Math.sin(hin) * weit; z -= Math.cos(hin) * weit; }
  else if (weit > 1e-5) {
    const w1 = R.lenk < 0 ? -1 : 1, bug = R.v > 0 ? .6 + Q.vorn : .6; let auf = false;
    for (const a of [0, .2, .45, .8, 1.15]) { for (const s of a ? [w1, -w1] : [1]) { const k = hin + a * s, sx = Math.sin(k), sz = -Math.cos(k); if (!frei(x + sx * (weit + bug), z + sz * (weit + bug)) || !frei(x + sx * weit * Math.cos(a), z + sz * weit * Math.cos(a))) continue; const c = Math.cos(a); x += sx * weit * c; z += sz * weit * c; if (a) { R.gleitet = a; if (s * R.v * R.lenk < 0) U0.streift = true; R.kurs = dreh(R.kurs + s * Math.min(a, dt * 2.6) * Math.sign(R.v)); R.v *= 1 - a * 1.6 * dt; } auf = true; break; } if (auf) break; }
    if (!auf) { if (Math.abs(R.v) > .6) R.stoesse++; R.v *= -.15; R.klemmt = .5; }
  }
  if ((R.klemmt -= dt) > 0 && (gas || t.has('rueck') || tipp.bremse)) R.kurs = dreh(R.kurs + R.lenk * 1.5 * dt); // vor der Wand das Rad umsetzen
  if (vonGrenze(x, z) > RANDSTREIFEN && vonGrenze(x, z) > vonGrenze(R.x, R.z)) { x = R.x; z = R.z; R.v *= .5; R.klemmt = .5; if (performance.now() > warnung) { warnung = performance.now() + 3000; melde('Hier hört Mülheim auf'); } }
  const s = Math.hypot(x - R.x, z - R.z); R.weg += s; R.x = x; R.z = z;
  const trag = Unten.traegt(R); if (trag && frei(R.x + trag[0] * dt, R.z + trag[1] * dt)) { x = R.x += trag[0] * dt; z = R.z += trag[1] * dt; }
  const f = fahrflaeche(x, z, R.y); R.deck = f.deck; R.unten = !!f.unten; R.trog = f.trog; const soll = f.y + (belag === 'strasse' ? .11 : .02); R.y += (soll - R.y) * Math.min(1, dt * (Math.abs(soll - R.y) > .5 ? 9 : 22)); R.hub += (platteUeber(x, z, f.y) - R.hub) * Math.min(1, dt * 9); if (R.hub < .005) R.hub = 0;
  R.neig += (klemm(-Math.atan(R.v * rate / 9.81), -.6, .6) - R.neig) * Math.min(1, dt * 7); R.nick += (Math.atan(steig) - R.nick) * Math.min(1, dt * 9); R.steht = Math.abs(R.v) < .3;
  R.brems = brems; R.tritt = gas ? (kraft ? 1.35 : 1.15) : 0; rad.treten(gas ? Math.max(R.v, 1) * dt * (kraft ? 1.35 : 1.15) : 0, R.v * dt / .345, -R.lenk * .5 / (1 + Math.abs(R.v) * .25)); if (belag !== 'strasse') rad.koerper.position.y = Math.sin(R.weg * 9) * .008 * Math.min(1, w / 3); else rad.koerper.position.y = 0;
}
let schauWinkel = 2.2, kamKurs = R.kurs, kamPos = null, kamWeit = 99, kreis = 11; const blick = new THREE.Vector3(), soll = new THREE.Vector3();
let vorFlug = null; // Standort der Kamera am Taxi, solange sie auf der Stadtrundfahrt zu einem Gebäude fliegt
function kamera(dt, t) {
  rad.position.set(R.x, R.y + R.hub, R.z); rad.rotation.set(R.nick, -R.kurs, R.neig, 'YXZ'); rad.visible = !Kanu.an && !Drachen.an && !Trecker.an || MeinRad.schau; Kanu.zeigen(!MeinRad.schau); rad.koerper.visible = (kameraArt < 2 || !faehrt) && (!Kanu.fahr && !Trecker.fahr || MeinRad.schau); { const F = Kanu.fahr || Trecker.fahr, W = F && !MeinRad.schau && F.rad; if (W) { rad.position.set(W[0], W[1], W[2]); rad.rotation.set(0, -W[3], .05, 'YXZ'); rad.visible = true; } if (!Fahrgast.dabei && !!W !== leer) rad.leer(leer = !!W); } // das eigene Rad wartet an Land
  if (!faehrt) { // im Menü kreist die Kamera um das Rad und weicht Hauswänden aus
    schauWinkel += dt * (MeinRad.schau ? .32 : .07); const a = schauWinkel, c = Math.cos(a), s = Math.sin(a), hoch = innerHeight > innerWidth; const schmal = MeinRad.schau && !hoch && innerHeight < 521; let l = MeinRad.schau ? hoch || schmal ? 7 : 4.6 : 11; for (let q = 1.5; q < l; q += .5) if (untergrund(R.x + c * q, R.z + s * q) === 'haus') { l = Math.max(2.2, q - .8); break; } kreis += (l - kreis) * Math.min(1, dt * (l < kreis ? 6 : .8));
    kam.up.set(0, 1, 0); kam.position.set(R.x + c * kreis, 0, R.z + s * kreis); kam.position.y = Math.max(H(kam.position.x, kam.position.z), R.y) + 1.4 + kreis * .25; kam.lookAt(R.x, R.y + 1.6, R.z); kam.setViewOffset(innerWidth, innerHeight, hoch ? 0 : -innerWidth * (schmal ? .38 : .19), hoch ? innerHeight * .31 : 0, innerWidth, innerHeight); return;
  }
  if (kam.view && kam.view.enabled) kam.clearViewOffset();
  if (Foto.kamera(kam, R, (x, z, y) => fahrflaeche(x, z, y).y)) { kamKurs = R.kurs; kamPos = null; return; }
  { const a = Fahrgast.kamera(dt, kameraArt, vorFlug || kam.position.toArray()); if (a) { vorFlug = Rundfahrt.zeigt ? [a.x, a.y, a.z] : null; Rundfahrt.kamera(a, dt); rad.koerper.visible = true; if (Fahrgast.drin !== leer) rad.leer(leer = Fahrgast.drin); else if (leer) rad.koerper.visible = false; kam.up.set(0, 1, 0); kam.position.set(a.x, a.y, a.z); kam.lookAt(blick.set(a.bx, a.by, a.bz)); kamKurs = R.kurs; kamPos = null; return; } }
  if (kameraArt === 2 && Trecker.an && !Trecker.fahr) { const s = Math.sin(R.kurs), c = -Math.cos(R.kurs); kam.position.set(R.x + s * .34, R.y + 2.42, R.z + c * .34); kam.up.set(0, 1, 0); kam.lookAt(R.x + s * 10, R.y + .9 + Math.tan(R.nick) * 10, R.z + c * 10); kam.rotateZ(R.neig * .7); return; }
  if (kameraArt === 2) { const s = Math.sin(R.kurs), c = -Math.cos(R.kurs); const KA = Trecker.fahr ? Trecker.fahr.kam : Kanu.an ? Kanu.kam : null, vom = KA ? KA.vorn : -.2; kam.position.set(R.x + s * vom, R.y + R.hub + (KA ? KA.auge : 1.55), R.z + c * vom); kam.up.set(0, 1, 0); kam.lookAt(R.x + s * 10, R.y + R.hub - (KA ? KA.tief : 1.2) + Math.tan(R.nick) * 10, R.z + c * 10); if (Feste.hoch) kam.rotateX(Feste.hoch); kam.rotateZ(R.neig * .5); return; }
  { const a = Aufzug.kamera(); if (a) { soll.set(a.x, a.hoch ?? R.y + a.y, a.z); if (!kamPos) kamPos = soll.clone(); if (a.innen && Math.abs(kamPos.y - soll.y) > 2) kamPos.copy(soll); kamPos.lerp(soll, Math.min(1, dt * 2.6)); if (!a.innen) kamPos.y = Math.max(kamPos.y, H(kamPos.x, kamPos.z) + 1); kam.up.set(0, 1, 0); kam.position.copy(kamPos); kam.lookAt(blick.set(R.x, R.y + 1.2, R.z)); kamKurs = R.kurs; return; } }
  kamKurs += dreh(R.kurs - kamKurs) * Math.min(1, dt * 3.2); const KB = Trecker.fahr ? Trecker.fahr.kam : Kanu.an ? Kanu.kam : null, TR = Trecker.an && !KB; let l = kameraArt ? TR ? 17 : KB ? KB.fern : 11 : (TR ? 9.2 : KB ? KB.nah : 4.6) + Math.abs(R.v) * .09; const s = Math.sin(kamKurs), c = -Math.cos(kamKurs);
  const auge = R.y + R.hub + 1.25, un = Unten.sicht(R, s, c, l, auge);
  if (un) { // in den Räumen der U18: nur so weit zurück, wie Wände und Decke es erlauben
    kamWeit = un.l < kamWeit ? Math.max(un.l, Math.min(kamWeit, l) - dt * 25) : Math.min(un.l, kamWeit + dt * 4); l = Math.min(l, kamWeit); soll.set(R.x - s * l, Math.min(Math.max(R.y + R.hub + 1.55 + l * (kameraArt ? .3 : .13) - Math.tan(R.nick) * l * .7, auge + un.ab * l), auge + un.auf * l), R.z - c * l);
    if (!kamPos) kamPos = soll.clone(); kamPos.x = soll.x; kamPos.z = soll.z; kamPos.y += (soll.y - kamPos.y) * Math.min(1, dt * 9); kamPos.y = Math.min(Math.max(kamPos.y, auge + un.ab * l), auge + un.auf * l); kam.position.copy(kamPos); kam.lookAt(blick.set(R.x + s * 2, R.y + R.hub + 1.25 + Math.tan(R.nick) * 1.5, R.z + c * 2)); return;
  }
  const D = decken(R.x, R.z, R.y, l + 1);
  if (!R.deck || D.haus) for (let q = 1; q < l; q += .5) if (untergrund(R.x - s * q, R.z - c * q) === 'haus' && untergrund(R.x, R.z) !== 'haus') { l = kamWeit = Math.max(1.8, q - .4); break; }
  if (R.deck && !D.haus) { const y1 = kameraArt ? 5 : 2.15; for (let q = 1; q < l + .5; q += .5) if (dachHoehe(R.x - s * q, R.z - c * q) > R.y + 1.2 + (y1 - 1.2) * Math.min(1, q / l)) { l = Math.max(1.8, q - .7); break; } } // Häuser dicht neben der Brücke
  // Unter Decks und in Durchfahrten: tief genug, dass keine Decke, und hoch genug, dass keine Böschung zwischen Rad und Kamera steht. Geht beides nicht, rückt sie heran
  let auf = 1e9, ab = -1e9, weit = 99;
  if (D.length) for (let q = .5; q <= l; q += .5) { const x = R.x - s * q, z = R.z - c * q, f = fahrflaeche(x, z, R.y + q * .25).y, u = decke(D, x, z, f), o = u < 1e8 ? Math.min(auf, Math.max(.1, u - .3 - auge) / (q + .4)) : auf, t = Math.max(ab, (Math.max(f, D.damm) + .35 - auge) / q); if ((t > o || D.damm > auge + q * .5) && q > 1.5) { weit = q - .5; break; } auf = o; ab = t; }
  kamWeit = weit < kamWeit ? Math.max(weit, Math.min(kamWeit, l) - dt * 25) : Math.min(weit, kamWeit + dt * 6); l = Math.min(l, kamWeit); const hoechst = auge + auf * l;
  const hx = R.x - s * l, hz = R.z - c * l; soll.set(hx, Math.max(R.y + R.hub + (kameraArt ? Math.min(TR ? 7 : KB && KB.hochFern || 5, 1.75 + l * .3) : TR ? 3.7 : KB ? KB.hoch : 2.15) - Math.tan(R.nick) * l * .5, fahrflaeche(hx, hz, R.y + 1).y + 1), hz); soll.y = Math.min(Math.max(soll.y, auge + ab * l), hoechst);
  if (!kamPos) kamPos = soll.clone(); kamPos.x = soll.x; kamPos.z = soll.z; kamPos.y += (soll.y - kamPos.y) * Math.min(1, dt * 7); if (kamPos.y > hoechst) kamPos.y += (hoechst - kamPos.y) * Math.min(1, dt * 20); kam.position.copy(kamPos); kam.lookAt(blick.set(R.x + s * 2, R.y + R.hub + 1.25 + Math.tan(R.nick) * 1.5, R.z + c * 2)); if (Feste.hoch) kam.rotateX(Feste.hoch);
}

// ---------- Anzeige
const adressen = new Map(); // Straße -> [[Nummer, x, z], …], kommt nach dem Start
const gezeigt = new Set(); let strasse = '', hTimer;
function ortAnzeigen() {
  if (Kanu.an) { const [n, u] = Kanu.titel(R); strasse = n; $('strasse').textContent = n; $('teil').textContent = u; $('herkunft').style.opacity = 0; return; }
  if (Fahrgast.dabei) { const [n, u] = Fahrgast.dabei.titel(); strasse = n; $('strasse').textContent = n; $('teil').textContent = u; $('herkunft').style.opacity = 0; return; }
  const w = naechsterWeg(R.x, R.z, w => w.n && w.k < BAHN && (R.deck ? !!w.h : !w.h || w.h[0] < R.y + 3), 28); let n = w ? w.w.n : 'Abseits der Straßen'; if (Math.hypot(R.x, R.z) < 28) n = 'Heißener Marktplatz';
  let nr = '', bd = 1600; if (n !== 'Heißener Marktplatz' && w && w.w.k <= ZUFAHRT) for (const q of adressen.get(n) || []) { const d = (q[1] - R.x) ** 2 + (q[2] - R.z) ** 2; if (d < bd) { bd = d; nr = q[0]; } } // nur Häuser dieser Straße
  const teil = teile.find(t => imVieleck(t.p, R.x, R.z)); $('teil').textContent = Trecker.an ? Trecker.titel() : (teil ? teil.n : 'Hinter der Stadtgrenze') + (nr ? ` · nahe Hausnummer ${nr}` : '');
  const a = naechsterWeg(R.x, R.z, w => w.k === AUTOBAHN, 6); if (a && !(a.h && a.h > R.y + 3) && Math.abs(R.v) > 1 && performance.now() > warnung) { warnung = performance.now() + 15000; melde('Vorsicht, Autobahn! Hier dürfte kein Rad fahren'); }
  if (n !== strasse) { strasse = n; $('strasse').textContent = n; const i = !FERN && strassenInfo.get(n); /* auf dem Handy bleibt der Platz frei */ if (i && i[3] && !gezeigt.has(n)) { gezeigt.add(n); $('herkunft').textContent = i[3]; $('herkunft').hidden = false; $('herkunft').style.top = $('schild').offsetHeight + 28 + 'px'; $('herkunft').style.opacity = 1; clearTimeout(hTimer); hTimer = setTimeout(() => $('herkunft').style.opacity = 0, 10000); } else if (i || w) $('herkunft').style.opacity = 0; }
}
const mk = $('karte').getContext('2d');
function minikarte() {
  const g = mk, s = 1.05 * 184 / 200 * 2 * .9, B = 368; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c9d5b5'; g.fillRect(0, 0, B, B); g.translate(B / 2, B * .6); g.rotate(-kamKurs); g.scale(s, s); g.translate(-R.x, -R.z);
  for (const T of kacheln.values()) if (T.karte && abstand(T, R.x, R.z) < 170) g.drawImage(T.karte, T.kx * K - .3, T.kz * K - .3, K + .6, K + .6);
  Radnetz.minikarte(g, R.x, R.z); Robotaxi.malen(g, (x, z) => [x, z], 5);
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 5; g.strokeStyle = '#fff'; const co = Math.cos(-kamKurs) * s, si = Math.sin(-kamKurs) * s;
  for (const T of kacheln.values()) if (T.fertig && T.buden && abstand(T, R.x, R.z) < 110) for (const b of T.buden) { const u = B / 2 + (b.x - R.x) * co - (b.z - R.z) * si, v = B * .6 + (b.x - R.x) * si + (b.z - R.z) * co; if (Math.hypot(u - B / 2, v - B / 2) < 168) Buedchen.zeichen(g, u, v, b.art, 17); }
  g.lineWidth = 5; g.strokeStyle = '#fff'; for (const p of Mit.punkte()) { let u = B / 2 + (p.x - R.x) * co - (p.z - R.z) * si, v = B * .6 + (p.x - R.x) * si + (p.z - R.z) * co; const w = Math.hypot(u - B / 2, v - B / 2), am = w > 158; if (am) { u = B / 2 + (u - B / 2) * 158 / w; v = B / 2 + (v - B / 2) * 158 / w; } g.fillStyle = p.farbe; g.beginPath(); g.arc(u, v, am ? 11 : 14, 0, 7); g.stroke(); g.fill(); }
  g.setTransform(1, 0, 0, 1, B / 2, B * .6); g.rotate(R.kurs - kamKurs); g.fillStyle = '#d8232a'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -22); g.lineTo(15, 16); g.lineTo(0, 7); g.lineTo(-15, 16); g.closePath(); g.stroke(); g.fill();
  g.setTransform(1, 0, 0, 1, B / 2, B / 2); g.rotate(-kamKurs); g.fillStyle = '#072c5e'; g.font = '800 34px Overpass,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(0, -154); g.rotate(kamKurs); g.fillText('N', 0, 2);
}

// ---------- Stadtplan
const plan = { x: 0, z: 0, s: .2 }, G = $('gross'), gg = G.getContext('2d');
function planZeichnen() {
  const d = Math.min(devicePixelRatio, 2), W = G.clientWidth, Hh = G.clientHeight; if (!W) return; G.width = W * d; G.height = Hh * d; const g = gg; g.setTransform(d, 0, 0, d, 0, 0);
  const k = (x, z) => [W / 2 + (x - plan.x) * plan.s, Hh / 2 + (z - plan.z) * plan.s]; g.fillStyle = '#cdd5bd'; g.fillRect(0, 0, W, Hh); g.imageSmoothingQuality = 'high'; const [a, b] = k(...P0); if (!Planbild.malen(g, plan, W, Hh, d)) g.drawImage(planBild, a, b, planBild.width / PS * plan.s, planBild.height / PS * plan.s); const heute = !Planbild.frueher; if (heute) Radnetz.stadtplan(g, k, plan.s, W, Hh);
  g.textAlign = 'center'; g.lineJoin = 'round'; const text = (n, x, z, f, c) => { const [u, v] = k(x, z); if (u < -80 || v < -20 || u > W + 80 || v > Hh + 20) return; g.font = f; g.strokeStyle = '#ffffffe0'; g.lineWidth = 4; g.strokeText(n, u, v); g.fillStyle = c; g.fillText(n, u, v); };
  if (plan.s > .16) for (const o of ziele) if (o.ort) { const [u, v] = k(o.x, o.z); g.fillStyle = '#d8232a'; g.beginPath(); g.arc(u, v, 4, 0, 7); g.fill(); if (plan.s > .3) text(o.n, o.x, o.z - 9 / plan.s, '600 13px Overpass,sans-serif', '#7c1418'); }
  for (const t of teile) text(t.n, t.x, t.z, '800 17px Overpass,sans-serif', '#4a2f66'); if (plan.s > .7 && !Planbild.landkarte) for (const o of ziele) if (!o.ort && !o.bude) text(o.n, o.x, o.z, '400 13px Overpass,sans-serif', '#12202f');
  if (heute && plan.s > .16) for (const o of ziele) if (o.bude) { const [u, v] = k(o.x, o.z); if (u < -20 || v < -20 || u > W + 20 || v > Hh + 20) continue; Buedchen.zeichen(g, u, v, o.bude, plan.s > .45 ? 11 : 7); if (plan.s > .9) text(o.n, o.x, o.z - 17 / plan.s, '600 13px Overpass,sans-serif', '#7a1420'); }
  for (const p of Mit.punkte()) { const [u, v] = k(p.x, p.z); g.save(); g.translate(u, v); g.rotate(p.kurs); g.fillStyle = p.farbe; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); text(p.name, p.x, p.z - 18 / plan.s, '800 14px Overpass,sans-serif', '#12202f'); }
  if (heute) Radnetz.stadtplan(g, k, plan.s, W, Hh, true); Robotaxi.malen(g, k, 5); const [u, v] = k(R.x, R.z); g.save(); g.translate(u, v); g.rotate(R.kurs); g.fillStyle = '#0b4a9c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
}
Planbild.bereit(planZeichnen);
function planAuf() { $('plan').hidden = false; tasten.clear(); $('suche').value = ''; $('treffer').hidden = true; if (Robotaxi.mit) $('meldung').style.opacity = 0; $('suche').placeholder = Robotaxi.mit ? 'Wohin? Straße, Ort oder Tipp auf die Karte' : 'Straße, Hausnummer oder Ort'; plan.x = R.x; plan.z = R.z; plan.s = Math.max(.13, Math.min(G.clientWidth, G.clientHeight) / 4500); planZeichnen(); if (!FERN) $('suche').focus(); }
function planZu() { $('plan').hidden = true; $('suche').blur(); letzte = performance.now(); }
function zoomen(f, u = G.clientWidth / 2, v = G.clientHeight / 2) { const n = klemm(plan.s * f, .04, 1.6), du = u - G.clientWidth / 2, dv = v - G.clientHeight / 2; plan.x += du / plan.s - du / n; plan.z += dv / plan.s - dv / n; plan.s = n; planZeichnen(); }
G.addEventListener('wheel', e => { e.preventDefault(); zoomen(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }, { passive: false }); $('plus').onclick = () => zoomen(1.5); $('minus').onclick = () => zoomen(1 / 1.5);
{ const z = new Map(); let weg = 0;
  G.addEventListener('pointerdown', e => { G.setPointerCapture(e.pointerId); if (!z.size) weg = 0; z.set(e.pointerId, [e.offsetX, e.offsetY]); });
  G.addEventListener('pointermove', e => { const a = z.get(e.pointerId); if (!a) return; const b = [e.offsetX, e.offsetY]; weg += Math.hypot(b[0] - a[0], b[1] - a[1]); if (z.size === 1) { plan.x -= (b[0] - a[0]) / plan.s; plan.z -= (b[1] - a[1]) / plan.s; planZeichnen(); } else { const c = [...z.entries()].find(q => q[0] !== e.pointerId)[1], v = Math.hypot(a[0] - c[0], a[1] - c[1]), n = Math.hypot(b[0] - c[0], b[1] - c[1]); if (v > 5) zoomen(n / v, c[0], c[1]); } z.set(e.pointerId, b); });
  G.addEventListener('pointerup', e => { const n = z.size; z.delete(e.pointerId); if (n === 1 && weg < 8) reisen(plan.x + (e.offsetX - G.clientWidth / 2) / plan.s, plan.z + (e.offsetY - G.clientHeight / 2) / plan.s); }); G.addEventListener('pointercancel', e => z.delete(e.pointerId)); }
const norm = s => s.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/str\.|strasse/g, 'str').replace(/[^a-z0-9]/g, '');
function suchen() {
  const q = norm($('suche').value), T = $('treffer'); T.textContent = ''; T.hidden = !q; if (!q) return []; const l = ziele.filter(z => z.s.includes(q)).sort((a, b) => a.s.indexOf(q) - b.s.indexOf(q) || a.n.localeCompare(b.n, 'de')).slice(0, 14);
  const m = $('suche').value.match(/^(.*?[^\d\s])\s*(\d+\s*[a-z]?)\s*$/i); if (m) { const s = norm(m[1]), nr = m[2].replace(/\s/g, '').toLowerCase(), f = []; for (const [n, a] of adressen) if (norm(n).includes(s)) for (const h of a) if (h[0].toLowerCase().startsWith(nr)) f.push({ n: `${n} ${h[0]}`, i: 'Hausnummer', x: h[1], z: h[2], str: n, g: (h[0].toLowerCase() === nr ? 0 : 1) + (norm(n).startsWith(s) ? 0 : 2) }); l.unshift(...f.sort((a, b) => a.g - b.g || a.n.localeCompare(b.n, 'de', { numeric: true })).slice(0, 10)); }
  for (const o of l) { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = o.n; b.append(n, o.ort ? 'Ort' : o.i || 'Straße'); b.onclick = () => zumZiel(o); T.append(b); } if (!l.length) { T.textContent = 'Nichts gefunden. Vielleicht anders geschrieben?'; T.style.padding = '12px'; } else T.style.padding = ''; return l;
}
$('suche').addEventListener('input', suchen); $('suche').addEventListener('keydown', e => { if (e.key === 'Enter') { const l = suchen(); if (l[0]) zumZiel(l[0]); } });
let reise = null, leer = false;
const zumZiel = o => { if (Robotaxi.mit) { planZu(); Robotaxi.nach(o.x, o.z, o.n); return; } reisen(o.x, o.z, o.ort || o.bude ? null : o.str || o.n); if (o.bude && reise) { reise.bude = true; reise.kurs = o.k; } };
function reisen(x, z, name) { if (vonGrenze(x, z) > 250) return melde('Das liegt außerhalb von Mülheim'); if (Robotaxi.mit && !$('plan').hidden) { planZu(); Robotaxi.nach(x, z, name); return; } planZu(); stellen(x, z); reise = { name }; melde('Einen Moment …'); }
/** Beim Einsteigen: zur Gruppe springen, wenn sie weiter weg ist, oder daneben, wenn man genau in jemandem stünde */
function dazu() { const l = Mit.punkte().map(p => [Math.hypot(p.x - R.x, p.z - R.z), p.id]).sort((a, b) => a[0] - b[0]); if (l.length && (l[0][0] < 1.1 || l[0][0] > 60)) zuFreund(l[0][1]); }
function zuFreund(id) { const f = Mit.wo(id); if (!f) return; if (!$('plan').hidden) planZu(); stellen(f.x, f.z, f.kurs, f.y); reise = { freund: id }; melde('Einen Moment …'); }
function nebenFreund(f) {
  R.y = f.y; const deck = fahrflaeche(f.x, f.z, f.y).deck, s = Math.sin(f.kurs), c = -Math.cos(f.kurs), belegt = Mit.punkte(); R.deck = deck;
  for (const [vor, seit] of [[-.4, 1.5], [-.4, -1.5], [-3, 0], [-3, 1.6], [-3, -1.6], [-5.5, 0], [3, 1.5], [3, -1.5], [-5.5, 1.6], [-8, 0]]) { const x = f.x + s * vor - c * seit, z = f.z + c * vor + s * seit; if (belegt.some(p => Math.hypot(p.x - x, p.z - z) < 1.1)) continue; const q = fahrflaeche(x, z, f.y); if (Math.abs(q.y - f.y) < .7 && !!q.deck === !!deck && frei(x, z)) return stellen(x, z, f.kurs, q.y); }
  stellen(f.x - s * 2.5, f.z - c * 2.5, f.kurs, f.y); if (!frei(R.x, R.z)) zurueck();
}
function ankommen() {
  if (reise.freund) { const f = Mit.wo(reise.freund); if (f) { if (Math.hypot(f.x - R.x, f.z - R.z) > 60) stellen(f.x, f.z, f.kurs, f.y); if (!fertigUm(R.x, R.z, 130)) return; nebenFreund(f); reise = null; $('meldung').style.opacity = 0; strasse = ''; return; } }
  if (!fertigUm(R.x, R.z, 130)) return; if (reise.genau) return angekommen(); if (reise.bude && frei(R.x, R.z)) { stellen(R.x, R.z, reise.kurs); return angekommen(); } const ok = w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE; const w = reise.name && naechsterWeg(R.x, R.z, w => ok(w) && w.n === reise.name, 400) || naechsterWeg(R.x, R.z, ok); if (w) stellen(w.x, w.z, reise.kurs != null && Math.cos(w.kurs - reise.kurs) < 0 ? w.kurs + Math.PI : w.kurs, w.h); angekommen();
}
/** Vom Menü oder vom Flugplatz aus geradewegs ins Luftschiff */
function mitfliegen() { const m = Luftschiff.zumMast(); stellen(m.x, m.z, m.kurs); reise = { genau: true, los: true, dann: () => Luftschiff.einsteigen(R) }; melde('Einen Moment …'); Klang.wecken(); }
/** Vom Menü aus an Bord der Weißen Flotte: ans Ufer neben das wartende Schiff am Wasserbahnhof */
function mitschiff() { const p = Flotte.bereitlegen(); stellen(...p); reise = { genau: true, los: true, dann: () => Flotte.anBord(R) }; melde('Einen Moment …'); Klang.wecken(); }
/** Vom Menü aus in die U18: am Rhein-Ruhr-Zentrum auf den Bahnsteig, der nächste Zug zum Hauptbahnhof fährt gleich ein */
async function mitrobo() { melde('Einen Moment …'); const p = await Robotaxi.bereitlegen(R); if (!p) return; stellen(...p); reise = { genau: true, los: true, dann: Robotaxi.anBord }; Klang.wecken(); }
function mitkanu() { stellen(...Kanu.start()); reise = { genau: true, los: true, dann: () => Kanu.losfahren(R) }; melde('Einen Moment …'); Klang.wecken(); }
function mitschlitten() { const warm = !Schlitten.liegt(); if (warm) { Jahr.stellen('schnee'); tageszeit(zeit); } stellen(...Schlitten.start()); reise = { genau: true, los: true, dann: () => Schlitten.losfahren(R, warm) }; melde(warm ? 'Es schneit in Mülheim …' : 'Einen Moment …'); Klang.wecken(); }
function mitwasser(a) { stellen(...Wassersport.start(a)); reise = { genau: true, los: true, dann: () => Wassersport.losfahren(R, a) }; melde('Einen Moment …'); Klang.wecken(); }
function mitballon() { stellen(...Ballon.start()); reise = { genau: true, los: true, dann: () => Ballon.einsteigen(R) }; melde('Einen Moment …'); Klang.wecken(); }
function mittret() { stellen(...Tretboot.start()); reise = { genau: true, los: true, dann: () => Tretboot.losfahren(R) }; melde('Einen Moment …'); Klang.wecken(); }
function mittrecker() { stellen(...Trecker.start()); reise = { genau: true, los: true, dann: () => Trecker.losfahren(R) }; melde('Einen Moment …'); Klang.wecken(); }
function mitdrache() { stellen(...Drachen.start()); reise = { genau: true, los: true, dann: () => Drachen.losfahren(R) }; melde('Einen Moment …'); Klang.wecken(); }
function mitbahn() { const p = Mitnahme.bahnsteig(); if (!p) return melde('Der Fahrplan fehlt gerade'); stellen(...p); reise = { genau: true, los: true, dann: () => Mitnahme.abholen(R) }; melde('Einen Moment …'); Klang.wecken(); }
function angekommen() { const { los: f, dann } = reise; reise = null; $('meldung').style.opacity = 0; strasse = ''; kreis = 11; ortAnzeigen(); if (f) los(); else if (!faehrt) Menue.beschriften(); if (dann) dann(); }
$('b-plan').onclick = $('karte').onclick = planAuf; $('zu').onclick = planZu; $('b-licht').onclick = zeitWechsel; $('b-kamera').onclick = kameraWechsel; $('b-klingel').onclick = klingeln; $('tun').onclick = Tun.los; Aufzug.melder(melde); Flotte.melder(melde); Mitnahme.melder({ melde, vonGrenze, reisen, kamera: n => n == null ? kameraArt : kameraArt = n }); $('b-fahren').onclick = Mitnahme.uebernehmen; { const luft = { melde, reisen, frei, mitfliegen, strasse: (x, z) => naechsterWeg(x, z, w => w.n && w.k <= ZUFAHRT, 70)?.w.n || '', ortsteil: (x, z) => teile.find(t => imVieleck(t.p, x, z))?.n , vonGrenze }; Luftschiff.melder(luft); Ballon.anbinden(luft); } $('b-landen').onclick = () => Ballon.sitzt ? Ballon.landen() : Luftschiff.landen(); Robotaxi.melder({ versetzen: (p, dann) => { stellen(...p); reise = { genau: true, dann }; melde('Einen Moment …'); }, melde, planAuf, stellen, frei, R, strasse: (x, z) => naechsterWeg(x, z, w => w.n && w.k <= ZUFAHRT, 30)?.w.n || '', orte: () => ziele.filter(o => o.ort) }); $('b-taxi').onclick = Robotaxi.rufen; Buedchen.melder(melde); Gaerten.melder(melde); $('b-menue').onclick = anhalten;
addEventListener('resize', () => !$('plan').hidden && planZeichnen());

// ---------- Ablauf
/** Wo es nach dem Neuladen weitergeht: aus dem Kanu am nächsten Weg */
const ufer = () => { const o = Kanu.an && naechsterWeg(R.x, R.z, w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE && !w.h) || R; return { x: +o.x.toFixed(1), z: +o.z.toFixed(1) }; };
const stand = () => ({ ...ufer(), kurs: +R.kurs.toFixed(3), weg: Math.round(R.weg), zeit, h: R.deck ? +R.y.toFixed(1) : null });
// Nimmt das Gerät dem Spiel die Grafikkarte weg, neu laden statt stehen bleiben (höchstens einmal je Minute)
bild.domElement.addEventListener('webglcontextlost', () => { merken(); if (Date.now() - merk.lies('radneustart') > 6e4) { merk.setz('radneustart', Date.now()); location.reload(); } });
const merken = () => { if (Aufzug.fahrt || Fahrgast.dabei) return; let s = strasse; if (Kanu.an) { const u = ufer(), w = naechsterWeg(u.x, u.z, w => w.k > AUTOBAHN && w.k < BAHN && w.k !== TREPPE && !w.h, 400); if (!w || Kanu.nass(u.x, u.z)) return; s = w.w.n || 'An der Ruhr'; } try { localStorage.setItem('radmuelheim', JSON.stringify({ ...stand(), s })); } catch {} };
function los() { faehrt = true; Klang.wecken(); Menue.zu(); $('hud').hidden = false; kamPos = null; kamKurs = R.kurs; }
/** Fahrt unterbrechen und das Menü zeigen */
function anhalten() { if (!faehrt) return; merken(); faehrt = false; R.v = 0; tasten.clear(); tipp.gas = tipp.bremse = false; tipp.lenk = 0; $('hud').hidden = true; Menue.auf(); }
$('los').onclick = los;
let letzte = performance.now(), planTakt = 0, takt = 0, langsam = 0, deckel = false, probe = 0, probeZeit = [], bereit = false, weiter = false, unterRad = 'asphalt';
function runde(t) {
  requestAnimationFrame(runde); const dt = Math.min(.05, (t - letzte) / 1000), roh = t - letzte; letzte = t; if (!$('plan').hidden) { Klang.bild(null); if (Mit.dabei && t > planTakt) { planTakt = t + 400; planZeichnen(); } return; }
  Pad.bild(dt); U.uZeit.value = t / 1000 % 3600; nachladenBei(t); weiterbauen(bereit && !reise ? (FERN ? 4 : 6) : 40, R.x, R.z);
  if (!bereit) { const l = [...kacheln.values()].filter(T => abstand(T, R.x, R.z) < 300), f = l.filter(T => T.fertig).length; Menue.laden(Math.round(80 + 20 * f / Math.max(1, l.length))); if (!fertigUm(R.x, R.z, 300)) return; bereit = true; if (untergrund(R.x, R.z) === 'haus') zurueck(); ortAnzeigen(); Menue.bereit(); if (weiter) los(); Mit.fortsetzen(); }
  if (reise) ankommen(); else if (faehrt && fertigUm(R.x, R.z, 5)) for (let i = 0, n = Math.max(1, Math.ceil(dt / .017)); i < n; i++) fahren(dt / n);
  if (faehrt && !reise) { if (takt % 12 === 0) unterRad = Klang.boden(R.x, R.z, R.deck); Klang.bild({ x: R.x, z: R.z, v: Kanu.an || Trecker.an ? 0 : R.v, gas: R.tritt > 0, kraft: R.tritt > 1.2, brems: R.brems, boden: unterRad, zeit }); } else if (!faehrt) Klang.bild({ x: R.x, z: R.z, v: 0, gas: false, kraft: false, brems: 0, boden: unterRad, zeit });
  if (bereit && !reise) { Ubahn.bild(R); Bahnsteige.bild(R); Unten.bild(dt, R); Ruhrpegel.bild(R); Zentrum.bild(dt, R); Denkmaeler.bild(dt, R, faehrt && !Kanu.an && !Fahrgast.dabei && !R.deck && !R.unten ? melde : null); Oberleitung.bild(dt, R); Strom.bild(dt, R); Fuehrerstand.setzen(tasten.has('vor') || tipp.gas, tasten.has('bremse') || tasten.has('rueck') || tipp.bremse); Verkehr.bild(dt, R, zeit); Schule.bild(dt, R, zeit); Sport.bild(dt, R, zeit); Buedchen.bild(dt, R, zeit, faehrt); Gaerten.bild(dt, R, zeit); Parks.bild(R); Friedhof.bild(R); Strassenbild.bild(dt, R, zeit); Leben.bild(dt, R, zeit); Vogelwelt.bild(dt, R, zeit, faehrt && !R.unten ? melde : null); Dienste.bild(dt, R, zeit); Rettung.bild(dt, R, zeit); Tiere.bild(dt, R, zeit); Jahr.bild(dt, R); Horizont.bild(R, hinterRand); Wetter.bild(dt, R, melde); Feste.bild(dt, R, melde); Mitnahme.bild(dt, R, zeit, faehrt); Robotaxi.bild(dt, R, faehrt, kameraArt); Autobahn.bild(R); Flughafen.bild(dt, R, zeit); Luftschiff.bild(dt, zeit, R, faehrt, Mit.punkte(), tasten.has('vor') || tipp.gas, tasten.has('bremse') || tasten.has('rueck') || tipp.bremse); Aufzug.bild(dt, R, faehrt, Mit.punkte()); Promenade.bild(R); Wehre.bild(dt, R, zeit); Ufer.bild(dt, R, zeit); Klang.plaetschern(Baeche.bild(dt, R, zeit, kacheln.values())); Flotte.bild(dt, R, zeit, faehrt, Mit.punkte(), t / 1000, tasten.has('vor') || tipp.gas); Kanu.bild(dt, R, zeit, faehrt); Tretboot.bild(dt, R, zeit, faehrt); Wassersport.bild(dt, R, zeit, faehrt); Angler.bild(dt, R, zeit, faehrt && !Fahrgast.dabei ? melde : null); Ballon.bild(dt, R, zeit, faehrt && !R.unten && !Fahrgast.dabei && R.v < 4 ? melde : null, faehrt, tasten.has('vor') || tipp.gas, tasten.has('bremse') || tasten.has('rueck') || tipp.bremse, Mit.punkte()); Drachen.bild(dt, R, zeit, faehrt, t / 1000, tasten.has('vor') || tipp.gas); Ruderer.bild(dt, R, zeit); Felder.bild(dt, R, zeit); Trecker.bild(dt, R, faehrt); Schlitten.bild(dt, R, zeit, faehrt); Wasserschilder.bild(dt, R); Tun.bild(faehrt && !Aufzug.fahrt); Fahrplan.bild(R, t / 1000); }
  kamera(dt, t / 1000); Mit.bild(roh / 1000); Wassersport.besatzung(R); Schlitten.besatzung(R); himmel.position.copy(kam.position); U.uRad.value.set(R.x, R.y, R.z);
  const s = Math.sin(R.kurs), c = -Math.cos(R.kurs); U.uSchein.value.set(R.x + s * .5, R.y + .95, R.z + c * .5, zeit && !Drachen.an ? (zeit === 2 ? 9 : 5) : 0); U.uScheinR.value.set(s, -.13, c).normalize();
  if (faehrt && ++takt % 5 === 0) { $('kmh').textContent = Math.round(Math.abs(Fahrgast.tempo ?? R.v) * 3.6); minikarte(); Radnetz.fuehren(); if (takt % 15 === 0) { ortAnzeigen(); $('weg').textContent = (R.weg / 1000).toFixed(1).replace('.', ',') + ' km'; $('hoehe').textContent = Math.round(R.y) + ' m ü. NHN'; } if (takt % 180 === 0) merken(); } if (takt % 20 === 0 || reise) { schilderSetzen(); laedenSetzen(); nummernSetzen(); Radnetz.schilderSetzen(R.x, R.z); lampenSetzen(R.x, R.z); } umgebungFuellen(R.x, R.z, R.kurs);
  if (document.visibilityState === 'visible' && bereit && !reise) { if (roh > (deckel ? 45 : 29) && roh < 250) langsam += roh > 45 ? 2 : 1; else langsam = Math.max(0, langsam - .6); if (roh < 24 && deckel && ++flott > 60) { deckel = false; flott = 0; }
    // Handys im Stromsparmodus zeigen höchstens 30 Bilder je Sekunde. Erst nachsehen, ob es ohne Zeichnen schneller ginge; nur dann ist das Gerät wirklich zu langsam und das Bild wird gröber
    if (probe) { if (--probe < 5) probeZeit.push(roh); if (!probe) { probeZeit.sort((a, b) => a - b); deckel = probeZeit[2] > 26; probeZeit = []; langsam = flott = 0; if (!deckel) sparen(); } }
    else if (langsam > 90 && !window.festeGrafik) { langsam = 0; if (deckel) sparen(); else probe = 9; } }
  if (!probe) zeichnen(faehrt && kameraArt < 3 ? Math.max(0, Math.abs(R.v) - 6.5) / 7 : 0);
}
/** Bei zu wenig Bildern je Sekunde schrittweise entlasten */
let flott = 0, sparstufe = 0; function sparen() {
  const s = sparstufe++; if (s < 2) { schaerfe = Math.max(.9, schaerfe * .82); groesse(); } else if (s === 2) { Q.ao = 0; Q.strahlen = 0; } else if (s === 3 && vorrat.gras) vorrat.gras.m.visible = false; else if (s === 4) { SICHT = Math.min(SICHT, 520); csm.lights.forEach((l, i) => { if (i) l.shadow.autoUpdate = false; }); } else if (s < 7) { schaerfe = Math.max(.75, schaerfe * .85); groesse(); }
}
function grafikWechsel() { const n = Object.keys(STUFEN); grafikSetzen(n[(n.indexOf(stufe) + 1) % n.length]); }
function grafikSetzen(n) { stufe = n; merk.setz('radgrafik', stufe); merken(); try { sessionStorage.setItem('radweiter', JSON.stringify({ ...stand(), faehrt })); } catch { } location.reload(); }
let naechstes = 0; function nachladenBei(t) { if (t > naechstes || reise) { naechstes = t + 400; nachladen(R.x, R.z); } }
async function start(heiss) {
  try {
    const zeige = setInterval(() => { if (!fortschritt.fertig) Menue.laden(Math.round(80 * fortschritt.da / Math.max(8, fortschritt.alle))); }, 120);
    const [hz, ueb, str] = await Promise.all([...['hoehen.json', 'uebersicht.json', 'strassen.json'].map(n => zaehlen(holen(n))), texturenLaden(), zaehlen(Radnetz.laden().catch(e => console.warn('ohne Radnetz', e)))]); hoehenSetzen(hz); await Ruhrpegel.laden(); grenze = ueb.find(e => e[0] === 'grenze')[1]; DACHFARBEN = (ueb.find(e => e[0] === 'dachfarben') || [0, [], []]).slice(1); stadtDateien = new Set(ueb.find(e => e[0] === 'kacheln')[1]);
    teile = ueb.filter(e => e[0] === 'stadtteil').map(e => ({ p: e[1], n: e[2], x: e[3], z: e[4] })); for (const s of str) strassenInfo.set(s[0], s);
    ziele = [...ueb.filter(e => e[0] === 'ort').map(e => ({ n: e[2], x: e[1][0], z: e[1][1], ort: true })), ...str.map(s => ({ n: s[0], x: s[1], z: s[2], i: s[4] })), ...Radnetz.ziele]; ziele.forEach(z => z.s = norm(z.n)); for (const [x, z, art, n, k] of (ueb.find(e => e[0] === 'buden') || [0, []])[1]) ziele.push({ n: n || 'Büdchen', x, z, i: art === 2 ? 'Eisdiele' : 'Büdchen', bude: art, k, s: norm(n + (art === 2 ? ' Eisdiele Eis' : ' Büdchen Kiosk Trinkhalle Bude')) }); ziele = ziele.filter((z, i) => !z.ort || !ziele.some((o, j) => j < i && o.ort && o.s === z.s && Math.hypot(o.x - z.x, o.z - z.z) < 300)); // „Schloss“ und „Schloß“ nur einmal
   
    await Promise.all([naturLaden(), Leben.laden(), Sport.laden(), Tiere.laden(), Fahrplan.laden(), Autobahn.laden(), Aufkommen.laden()]); setTimeout(() => Horizont.laden().catch(e => console.warn('ohne Horizont', e)), 1500); holen('vogelwelt.json').then(Vogelwelt.laden).catch(e => console.warn('ohne Vogelarten', e)); holen('denkmal.json').then(j => Denkmaeler.laden(j, ziele, norm)).catch(e => console.warn('ohne Denkmäler', e)); holen('adressen.json').then(a => { for (const [s, l] of Object.entries(a)) adressen.set(s, Array.from({ length: l.length / 3 }, (_, i) => l.slice(i * 3, i * 3 + 3))); }, () => {}); rad = radBauen(0, MeinRad.bau(MeinRad.wahl)); planBild = planMalen(ueb); Radnetz.karte = [planBild, P0, PS]; ferne(ueb);
    fortschritt.fertig = true; clearInterval(zeige); let alt = heiss && heiss.x != null ? heiss : null; if (!alt) try { alt = JSON.parse(sessionStorage.getItem('radweiter')); sessionStorage.removeItem('radweiter'); } catch { }
    stellen(0, 0, Math.PI / 2); if (alt) { stellen(alt.x, alt.z, alt.kurs, alt.h ?? undefined); R.weg = alt.weg; } else { try { R.weg = JSON.parse(localStorage.getItem('radmuelheim')).weg || 0; } catch {} } await tageszeit(alt ? alt.zeit : Menue.startzeit); Menue.wetter(); weiter = alt && alt.faehrt; letzte = performance.now();
    requestAnimationFrame(runde);
  } catch (e) { console.error(e); $('los').textContent = 'Laden fehlgeschlagen'; }
}
Mit.anbinden({ R, melde, laeuten, los, zu: zuFreund, dazu, unterwegs: () => faehrt, pause: () => !faehrt || !!reise || !$('plan').hidden, halt: () => { tasten.clear(); tipp.gas = tipp.bremse = false; tipp.lenk = 0; $('knauf').style.transform = ''; } });
Radnetz.anbinden({ R, plan, melde, reisen, stellen, los, planZu, planZeichnen, vonGrenze, unterwegs: () => faehrt, reist: () => !!reise, planOffen: () => !$('plan').hidden });
Kanu.anbinden({ stellen, melde, frei, vonGrenze }); Trecker.anbinden({ stellen, melde, frei, vonGrenze, rand: RANDSTREIFEN, kamera: () => kameraArt }); Drachen.anbinden({ stellen, melde }); Tretboot.anbinden({ stellen, melde }); Wassersport.anbinden({ stellen, melde }); Schlitten.anbinden({ stellen, melde, frei, vonGrenze });
Menue.anbinden({ R, los, mitfliegen, mitballon, mitjet: () => mitwasser('jet'), mitski: () => mitwasser('ski'), mitbanane: () => mitwasser('banane'), mitsup: () => mitwasser('sup'), mitschlitten, mitkanu, mittret, mitdrache, mittrecker, mitschiff, mitbahn, mitrobo, bereit: () => bereit, ort: () => strasse, plan: planAuf, kamera: () => kameraArt, kameraSetzen: n => { kameraArt = n; merk.setz('radkamera', n); }, grafik: grafikSetzen, neuLaden: () => grafikSetzen(stufe),
  zeit: (z, senden) => { tageszeit(z); if (senden) Mit.ruf({ a: 'zeit', z, w: Wetter.art }); }, hin: (x, z, kurs) => { stellen(x, z, kurs); reise = { kurs }; }, fortsetzen: a => { stellen(a.x, a.z, a.kurs, a.h ?? undefined); reise = { genau: true, los: true }; Klang.wecken(); } }); MeinRad.anbinden(); const loslassen = () => { tasten.clear(); tipp.gas = tipp.bremse = false; tipp.lenk = 0; $('knauf').style.transform = ''; };
Foto.anbinden({ R, unterwegs: () => faehrt && !reise && $('plan').hidden, halt: loslassen, licht: zeitWechsel, zeichnen: () => zeichnen(0), leinwand: bild.domElement });
Pad.anbinden({ tipp, tasten, los, tun: Tun.los, kamera: kameraWechsel, klingeln, plan: planAuf, planZu, anhalten, licht: zeitWechsel, melde, unterwegs: () => faehrt, frei: () => !reise && $('plan').hidden && $('gruppe').hidden });
const heiss = window.claude?.hot; heiss?.snapshot?.(stand); if (heiss?.ready) heiss.ready(start); else start(heiss?.data);
window.spiel = { frei, imVieleck, get teile() { return teile; }, vonGrenze, umfeld: () => { schilderSetzen(); laedenSetzen(); nummernSetzen(); while (Radnetz.schilderSetzen(R.x, R.z)); lampenSetzen(R.x, R.z); ortAnzeigen(); }, R, fahren, tasten, stellen, reisen, zumZiel, los, tageszeit, planAuf, plan, anhalten, kamera: n => kameraArt = n, bereit: () => bereit && !reise && !bauliste.length, bild };
}
