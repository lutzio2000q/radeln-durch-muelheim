'use strict';
// Luftbilder beim Mitflug im Luftschiff: heute und sieben alte Jahrgänge, in Kacheln auf das Gelände gelegt. Nah am Betrachter fein, weiter weg grob; geladen wird nur, was im Blick liegt.
// Quelle: Regionalverband Ruhr, geodaten.metropoleruhr.de, Datenlizenz Deutschland Namensnennung 2.0
const Luftbild = (() => {
  const $ = id => document.getElementById(id), klemm = (v, a, b) => Math.min(b, Math.max(a, v));
  const DIENST = 'https://geodaten.metropoleruhr.de/', E0 = 355707, N0 = 5700086, GROB = 4000, FEIN = 250, PIXEL = HANDY ? 384 : 512, ZUGLEICH = HANDY ? 4 : 6, VORRAT = HANDY ? 60 : 190, NAH = HANDY ? .8 : 1.15, WEIT = HANDY ? 6000 : 9000, WECHSEL = .9;
  const JAHRE = [{ t: 'Spiel' }, { t: 'Heute', d: 'dop/dop', e: 'dop' }, ...['1998', '1990', '1969', '1963', '1952', '1934', '1926'].map(j => ({ t: j, d: 'lubi/lubi_' + j, e: 'lubi_' + j }))];
  let jahr = 0, an = false, gruppe = null, leer = null, laeuft = 0, fehler = 0, takt = 0, ferne = null, sicht0 = 0, dunst = 0, duenn = -1, melde = () => {}; const stuecke = new Map(), bilder = new Map(), wunsch = []; // bilder: 'ebene|größe,i,j' → { t: Textur, zuletzt } oder { laedt }
  const ohne = { value: 0 }; // 1: Wo ein Luftbild fehlt, liegt Grün, weil darunter kein grobes Gelände mehr ist
  const quelle = () => JAHRE[jahr || 1]; // im Spielbild liegt das heutige Luftbild nur in der Ferne

  function stueck(s, i, j) {
    const n = s > 600 ? 20 : 14, p = [], u = [], ix = [], x0 = i * s, z0 = j * s, w = n + 3; // ringsum hängt eine Schürze herab, damit zwischen groben und feinen Stücken nichts klafft
    for (let b = -1; b <= n + 1; b++) for (let a = -1; a <= n + 1; a++) { const fx = klemm(a / n, 0, 1), fz = klemm(b / n, 0, 1), x = x0 + fx * s, z = z0 + fz * s; p.push(x, H(x, z) - (a < 0 || b < 0 || a > n || b > n ? s * .05 : 0), z); u.push(fx, 1 - fz); if (a >= 0 && b >= 0) { const d = (b + 1) * w + a + 1; ix.push(d - w - 1, d - 1, d - w, d - w, d - 1, d); } }
    const g = new THREE.BufferGeometry(), no = new Float32Array(p.length); for (let k = 1; k < no.length; k += 3) no[k] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere();
    const q = { tA: { value: leer }, tB: { value: leer }, rA: { value: new THREE.Vector4(1, 1, 0, 0) }, rB: { value: new THREE.Vector4(1, 1, 0, 0) }, uF: { value: 1 }, uO: ohne };
    const m = pbr({ map: leer, roughness: 1 }, f => { Object.assign(f.uniforms, q); f.fragmentShader = f.fragmentShader.replace('void main() {', 'uniform sampler2D tA,tB;uniform vec4 rA,rB;uniform float uF,uO;void main() {').replace('#include <map_fragment>', 'vec3 bA=texture2D(tA,vMapUv*rA.xy+rA.zw).rgb,bB=texture2D(tB,vMapUv*rB.xy+rB.zw).rgb,bM=mix(bA,bB,uF);if(min(bM.r,min(bM.g,bM.b))>.99){if(uO<.5)discard;bM=vec3(.17,.2,.1);}diffuseColor.rgb=bM*.78;'); }, 'luftbild');
    const o = new THREE.Mesh(g, m); o.layers.enable(1); o.visible = false; gruppe.add(o); return { o, q, s, i, j, a: null, b: null, f: 1 };
  }
  const name = (e, s, i, j) => e + '|' + s + ',' + i + ',' + j;
  function holen(J, s, i, j) {
    const k = name(J.e, s, i, j), x = E0 + i * s, y = N0 - j * s, b = new Image(), v = { laedt: true, zuletzt: takt }; bilder.set(k, v); laeuft++; b.crossOrigin = 'anonymous';
    b.onload = () => { laeuft--; fehler = 0; const t = new THREE.Texture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; v.laedt = false; v.t = t; };
    b.onerror = () => { laeuft--; bilder.delete(k); if (++fehler === 8) { melde('Die Luftbilder sind gerade nicht erreichbar'); if (jahr) setzen(0); } }; const px = s < 400 && !HANDY ? 640 : PIXEL;
    b.src = `${DIENST}${J.d}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${J.e}&STYLES=&SRS=EPSG:25832&BBOX=${x},${y - s},${x + s},${y}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
  }
  /** Das beste schon geladene Bild für ein Stück: sein eigenes oder ein Ausschnitt aus einem gröberen */
  function bestes(J, s, i, j) { let f = 1, u = 0, v = 0; for (let g = s, a = i, b = j; g <= GROB; g *= 2) { const T = bilder.get(name(J.e, g, a, b)); if (T && T.t) { T.zuletzt = takt; return { t: T.t, r: [f, f, u, v] }; } u = (u + (a & 1)) / 2; v = (v + (b & 1 ? 0 : 1)) / 2; f /= 2; a >>= 1; b >>= 1; } return null; }
  function waehlen(x, y, z) {
    const soll = [], teil = (s, i, j) => { const mx = (i + .5) * s, mz = (j + .5) * s, w = Math.hypot(Math.max(0, Math.abs(x - mx) - s / 2), Math.max(0, Math.abs(z - mz) - s / 2)); if (w > WEIT) return; const d = Math.hypot(w, y - H(klemm(x, i * s, i * s + s), klemm(z, j * s, j * s + s))); if (s > FEIN && d < s * NAH) { for (const a of [0, 1]) for (const b of [0, 1]) teil(s / 2, i * 2 + a, j * 2 + b); return; } soll.push([s, i, j, d]); };
    const x1 = HX + (HN - 1) * HR, z1 = HZ + (HM - 1) * HR; for (let i = Math.floor(HX / GROB); i * GROB < x1; i++) for (let j = Math.floor(HZ / GROB); j * GROB < z1; j++) teil(GROB, i, j); return soll;
  }
  function setzen(n) {
    if (n === jahr) return; const welt = !jahr !== !n; jahr = n; fehler = 0; const zeigen = () => { kam.layers.set(jahr ? 1 : 0); if (gruppe) gruppe.position.y = jahr ? 0 : -2.5; if (ferne) { ferne.userData.sicht.value = jahr ? 0 : sicht0; } }; if (welt && an) { const c = bild.domElement; c.style.opacity = 0; setTimeout(() => { zeigen(); c.style.opacity = 1; }, 220); } else zeigen();
    anzeigen(); if (jahr) { const g = $('jahr'); g.textContent = JAHRE[jahr].t; g.style.transition = 'none'; g.style.opacity = 1; setTimeout(() => { g.style.transition = 'opacity 1.4s'; g.style.opacity = 0; }, 1300); }
  }
  function anzeigen() { const l = $('jahre'); l.hidden = !an; if (!l.firstChild) JAHRE.forEach((J, i) => { const b = document.createElement('button'); b.textContent = J.t; b.onclick = () => { setzen(i); b.blur(); }; l.append(b); }); [...l.children].forEach((b, i) => b.classList.toggle('an', i === jahr)); { const b = l.children[jahr]; l.scrollLeft = b.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; } $('quelle').textContent = '© OpenStreetMap · Stadt Mülheim an der Ruhr' + (an ? ' · Luftbild: Regionalverband Ruhr (dl-de/by-2-0)' : ''); }
  /** Beim Mitflug in jedem Bild */
  function zeigen(dt, x, y, z) {
    if (!gruppe) { gruppe = new THREE.Group(); szene.add(gruppe); const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#5b6a42'; g.fillRect(0, 0, 2, 2); leer = new THREE.CanvasTexture(c); leer.colorSpace = THREE.SRGBColorSpace; ferne = szene.getObjectByName('ferne'); if (ferne) sicht0 = ferne.userData.sicht.value; himmel.layers.enable(1); if (ferne) ferne.layers.enable(1); szene.traverse(o => { if (o.isLight) o.layers.enable(1); }); bild.domElement.style.transition = 'opacity .2s'; }
    if (!an) { an = true; duenn = -1; gruppe.visible = true; gruppe.position.y = jahr ? 0 : -2.5; anzeigen(); }
    if (U.uNebel.value.w !== duenn) { dunst = U.uNebel.value.w; duenn = U.uNebel.value.w = dunst * .45; } const J = quelle(); if (takt++ % 12 === 0) {
      const soll = waehlen(x, y, z), da = new Set(); wunsch.length = 0;
      for (const [s, i, j, d] of soll) { const k = s + ',' + i + ',' + j; da.add(k); if (!stuecke.has(k)) stuecke.set(k, stueck(s, i, j)); for (let g = s, a = i, b = j; g <= GROB; g *= 2, a >>= 1, b >>= 1) if (g === s || g >= 2000) { const T = bilder.get(name(J.e, g, a, b)); if (T) T.zuletzt = takt; else wunsch.push([g >= 2000 ? d - 1e5 - g : d, g, a, b]); } }
      wunsch.sort((a, b) => a[0] - b[0]); for (const [k, S] of stuecke) if (!da.has(k)) { gruppe.remove(S.o); S.o.geometry.dispose(); S.o.material.dispose(); stuecke.delete(k); }
      if (bilder.size > VORRAT) for (const [k, v] of [...bilder].filter(([, v]) => v.t && takt - v.zuletzt > 240).sort((a, b) => a[1].zuletzt - b[1].zuletzt).slice(0, bilder.size - VORRAT)) { if ([...stuecke.values()].some(S => S.a && S.a.t === v.t || S.b && S.b.t === v.t)) continue; v.t.dispose(); bilder.delete(k); }
    }
    while (laeuft < ZUGLEICH && wunsch.length) { const [, s, i, j] = wunsch.shift(); if (!bilder.has(name(J.e, s, i, j))) holen(J, s, i, j); }
    for (const S of stuecke.values()) { const B = S.f >= 1 ? bestes(J, S.s, S.i, S.j) : null; if (B && (!S.b || S.b.t !== B.t)) { S.a = S.b; S.b = B; S.f = S.a ? 0 : 1; const A = S.a || B; S.q.tA.value = A.t; S.q.rA.value.set(...A.r); S.q.tB.value = B.t; S.q.rB.value.set(...B.r); } S.f = Math.min(1, S.f + dt / WECHSEL); S.q.uF.value = S.f * S.f * (3 - 2 * S.f); S.o.visible = !!S.b; }
    ohne.value = jahr ? 1 : 0; if (ferne && jahr && takt % 6 === 0) { let r = WEIT * .85; for (const S of stuecke.values()) if (!S.b) r = Math.min(r, Math.hypot(Math.max(0, Math.abs(x - (S.i + .5) * S.s) - S.s / 2), Math.max(0, Math.abs(z - (S.j + .5) * S.s) - S.s / 2))); ferne.userData.sicht.value = r; } // so weit ringsum schon Bilder liegen, kommt das grobe Gelände weg, sonst schaute es in Tälern grün hindurch
  }
  function aus() { if (!an) return; an = false; U.uNebel.value.w = dunst; if (jahr) { jahr = 0; kam.layers.set(0); if (ferne) { ferne.userData.sicht.value = sicht0; } } gruppe.visible = false; for (const S of stuecke.values()) { gruppe.remove(S.o); S.o.geometry.dispose(); S.o.material.dispose(); } stuecke.clear(); wunsch.length = 0; for (const v of bilder.values()) if (v.t) v.t.dispose(); bilder.clear(); bild.domElement.style.opacity = 1; anzeigen(); }
  const weiter = () => { if (an) setzen((jahr + 1) % JAHRE.length); };
  return { zeigen, aus, setzen, weiter, JAHRE, melder: f => { melde = f; }, get jahr() { return jahr; }, get an() { return an; }, get offen() { return wunsch.length + laeuft; }, get stuecke() { return stuecke; } };
})();
