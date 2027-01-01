'use strict';
// Jahreszeiten nach Datum oder nach Wahl: frisches Grün und Blüten, Herbstlaub, kahle Bäume, Schnee. Dazu auf Wunsch das echte Wetter (Deutscher Wetterdienst über Bright Sky).
// U.uJahr = (Herbst, kahl, frisch, Schnee), je 0 bis 1; die Farben machen grafik.js und natur.js.
const Jahr = (() => {
  const NAMEN = { datum: 'Nach Datum', fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter', schnee: 'Schnee' }, FEST = { fruehling: [0, 0, 1, 0], sommer: [0, 0, 0, 0], herbst: [1, 0, 0, 0], winter: [0, 1, 0, 0], schnee: [0, 1, 0, 1] };
  let wahl = merk.lies('radjahr') || 'datum', wetter = null, melde = () => {}, geholt = 0, flocken = null, blaetter = null; if (!NAMEN[wahl]) wahl = 'datum';
  const FELDTAG = { fruehling: 112, sommer: 189, herbst: 284, winter: 20, schnee: 20 }, tagDesJahres = (d = new Date()) => (Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5 + 1; // Felder (felder.js): Raps in Blüte, reifer Weizen, Maisernte
  const rampe = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  /** Werte zum Tag des Jahres in Mülheim: Laubfall bis Ende November, Austrieb ab Ende März */
  function nachDatum(d = new Date()) {
    const t = (Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5; // 0 = 1. Januar
    return [t > 330 ? 0 : rampe(t, 262, 296), t > 330 || t < 84 ? 1 : 0, t < 84 ? 0 : 1 - rampe(t, 120, 155), 0];
  }
  function anwenden() {
    const j = (FEST[wahl] || nachDatum()).slice(); if (wetter) { if (wetter.schnee > .1 && j[1] < 1) j[3] = wetter.schnee * .5; else j[3] = Math.max(j[3], wetter.schnee); }
    U.uJahr.value.set(...j); Felder.stellen(FELDTAG[wahl] || tagDesJahres()); if (vorrat.gras) vorrat.gras.m.visible = j[3] < .5;
  }
  function stellen(w) { wahl = NAMEN[w] ? w : 'datum'; merk.setz('radjahr', wahl); anwenden(); }

  // ---------- Schneeflocken und fallende Blätter rund um die Kamera
  function teilchen(n, breit, fall, treib, farbe, form) {
    const g = new THREE.InstancedBufferGeometry(), r = zufall(17), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uZeit: U.uZeit, uNacht: U.uNacht }, vertexShader: `attribute vec4 iR;uniform float uZeit;varying float a,z;varying vec2 q;void main(){vec3 b=vec3(30.,14.,30.),p=iR.xyz*b;float t=uZeit*(${fall}+iR.w*${fall * .5});p.y-=t;p.x+=uZeit*${treib}+sin(uZeit*(.7+iR.w)+iR.x*40.)*.45;p.z+=cos(uZeit*(.6+iR.y)+iR.z*40.)*.45;p=cameraPosition+mod(p-cameraPosition,b)-b*.5;
      float d=distance(p,cameraPosition),w=uZeit*(1.+iR.w*2.)+iR.x*30.;vec2 e=position.xy;q=e;z=iR.w;e=mat2(cos(w),sin(w),-sin(w),cos(w))*e;vec4 v=viewMatrix*vec4(p,1.);v.xy+=e*${breit}*vec2(1.,${form ? '.35+.65*abs(sin(w*1.3))' : '1.'})*(.7+.6*iR.y);a=smoothstep(.5,1.6,d)*(1.-smoothstep(10.,15.,d));gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float a,z;varying vec2 q;uniform float uNacht;void main(){float r=${form ? 'abs(q.x)*(1.3+q.y*.5)+abs(q.y)*.55' : 'length(q)'};float k=a*(1.-smoothstep(${form ? '.8,.95' : '.35,1.'},r));if(k<.02)discard;gl_FragColor=vec4(${farbe}*mix(1.,.10,uNacht),k);}` }));
    m.frustumCulled = false; m.renderOrder = 5; m.visible = false; szene.add(m); return m;
  }
  function bild(dt, R) {
    const j = U.uJahr.value, faellt = wetter ? wetter.flocken : wahl === 'schnee' && zeit === 3, laub = j.x > .35 && !faellt;
    if (faellt && !flocken) flocken = teilchen(FERN ? 1300 : 3400, '.022', .9, .5, 'vec3(.93,.95,1.)', 0); if (laub && !blaetter) blaetter = teilchen(FERN ? 26 : 60, '.05', .55, .35, 'mix(vec3(.62,.30,.05),vec3(.70,.52,.10),z)', 1);
    if (flocken) flocken.visible = !!faellt; if (blaetter) blaetter.visible = laub && untergrundNah(R); schmuck(R, dt);
  }
  let nahT = 0, nahBaum = false; const untergrundNah = R => { if (performance.now() > nahT) { nahT = performance.now() + 900; let n = 0; const T = kachelBei(R.x, R.z); if (T && T.dinge) for (const a of [0, 1, 2, 5]) { const L = T.dinge['b' + a]; if (L) for (let i = 0; i < L.length && n < 3; i += 8) if ((L[i] - R.x) ** 2 + (L[i + 2] - R.z) ** 2 < 900) n++; } nahBaum = n > 1; } return nahBaum; };

  // ---------- Advent bis Dreikönig: Tannenbäume auf den Plätzen und Sterne an den Laternen der Einkaufsstraßen
  const BAEUME = [[13, 9, 8.5, 1], [-2816, 560, 10], [-3180, 330, 9], [-5350, 1395, 8]]; let baeume = null, sterne = null, sternT = 0;
  const advent = (d = new Date()) => { const m = d.getMonth(), t = d.getDate(); if (m === 0) return t <= 6; if (m === 11) return true; const erster = new Date(d.getFullYear(), 11, 24); erster.setDate(24 - (erster.getDay() || 7) - 21 + (erster.getDay() ? 0 : 7)); return d >= erster; };
  function schmuck(R) {
    if (performance.now() < sternT) return; sternT = performance.now() + 1500; const an = Feste.wahl === 'weihnacht' || wahl === 'datum' ? Feste.wahl === 'weihnacht' || advent() : wahl === 'winter' || wahl === 'schnee'; if (!an) { if (baeume) baeume.visible = false; if (sterne) sterne.visible = false; return; }
    if (!sterne) {
      const t = [], L = [.3, 0, 7]; for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; t.push([new THREE.ConeGeometry(.085, .42, 4), '#ffd27a', [Math.cos(w) * .24, Math.sin(w) * .24, 0], [1, 1, .6], L, [0, 0, w - Math.PI / 2]]); } t.push([kugelF, '#ffd27a', [0, 0, 0], [.13, .13, .1], L]);
      sterne = new THREE.InstancedMesh(form(t), dingMat, 60); sterne.frustumCulled = false; szene.add(sterne);
    }
    const l = [], M = new THREE.Matrix4(); for (const T of kacheln.values()) if (T.dinge && T.dinge.laterne && T.laeden && abstand(T, R.x, R.z) < 170) { const D = T.dinge.laterne; for (let i = 0; i < D.length; i += 8) { const d = Math.hypot(D[i] - R.x, D[i + 2] - R.z); if (d < 170 && T.laeden.some(q => Math.hypot(q.x - D[i], q.z - D[i + 2]) < 34)) l.push([d, D[i], D[i + 1], D[i + 2], D[i + 3]]); } }
    l.sort((a, b) => a[0] - b[0]); sterne.count = Math.min(60, l.length); sterne.visible = sterne.count > 0; for (let i = 0; i < sterne.count; i++) { const [, x, y, z, w] = l[i]; M.makeRotationY(w).setPosition(x + Math.cos(w) * .42, y + 4.6, z - Math.sin(w) * .42); sterne.setMatrixAt(i, M); } sterne.instanceMatrix.needsUpdate = true;
    if (!baeume) baeume = new THREE.Group(), szene.add(baeume); baeume.visible = true; for (const [i, [x, z, h, fest]] of BAEUME.entries()) { const nah = Math.hypot(x - R.x, z - R.z) < 420, da = baeume.children.find(c => c.nr === i); if (nah && !da) { const T = kachelBei(x, z); if (!T || !T.fertig) continue; const m = new THREE.Mesh(tanne(h, i), dingMat); m.castShadow = true; m.nr = i; const p = fest ? [x, z] : platz(x, z); m.position.set(p[0], Leben.hoehe(p[0], p[1], H(p[0], p[1])), p[1]); baeume.add(m); } else if (!nah && da) { baeume.remove(da); da.geometry.dispose(); } }
  }
  /** Freier Fleck nahe der gewünschten Stelle: weg von Fahrbahn und Häusern */
  function platz(x, z) { for (let r = 0; r < 34; r += 2.5) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if ([[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].every(([p, q]) => { const u = untergrund(X + p, Z + q); return u !== 'haus' && u !== 'wasser' && u !== 'strasse'; })) return [X, Z]; if (!r) break; } return [x, z]; }
  function tanne(h, s) {
    const r = zufall(31 + s), t = [[rohr, '#4a3524', [0, h * .06, 0], [.13, h * .12, .13], HOLZ]], n = 13; for (let i = 0; i < n; i++) { const f = i / n; t.push([new THREE.ConeGeometry(1, 1, 13, 1, true), ['#1d3a20', '#22432a', '#1a351f'][i % 3], [0, h * (.12 + f * .82) + h * .07, 0], [h * .23 * (1 - f * .9), h * .25 * (1 - f * .45), h * .23 * (1 - f * .9)], [.9, 0, 0], [0, i * .7, 0]]); }
    for (let i = 0; i < 95; i++) { const f = r() ** 1.35, w = r() * 6.283, b = h * .222 * (1 - f * .92) * (.86 + r() * .1); t.push([kugelF, i % 7 ? '#ffd58a' : '#c8202a', [Math.cos(w) * b, h * (.14 + f * .82), Math.sin(w) * b], i % 7 ? [.045, .045, .045] : [.09, .09, .09], i % 7 ? [.3, 0, 9] : [.25, .3, 0]]); }
    t.push([new THREE.OctahedronGeometry(.26), '#ffe09a', [0, h * 1.05, 0], [1, 1.3, .5], [.3, 0, 8]]); return form(t);
  }

  // ---------- Echtes Wetter: nur bei „Wie draußen“, alle 15 Minuten, ohne persönliche Angaben
  const TEXT = { 'clear-day': 'klar', 'clear-night': 'klar', 'partly-cloudy-day': 'heiter', 'partly-cloudy-night': 'leicht bewölkt', cloudy: 'bewölkt', fog: 'neblig', wind: 'windig', rain: 'Regen', sleet: 'Schneeregen', snow: 'Schnee', hail: 'Hagel', thunderstorm: 'Gewitter' };
  async function holen(url) { const a = new AbortController(), t = setTimeout(() => a.abort(), 9000); try { const r = await fetch(url, { signal: a.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
  function deuten(w) {
    const z = v => Number.isFinite(v) ? v : 0, ic = String(w.icon || ''), nass = z(w.precipitation_30) + z(w.precipitation_10) > 0, kalt = Number.isFinite(w.temperature) && w.temperature < 1.5, schnee = ic === 'snow' || w.condition === 'snow', regnet = ic === 'rain' || ic === 'sleet' || ic === 'hail' || ic === 'thunderstorm' || nass && !schnee;
    return { text: TEXT[ic] || 'wechselhaft', grad: Number.isFinite(w.temperature) ? Math.round(w.temperature) : null, regnet: regnet && !schnee, nass: regnet && !schnee ? 1 : w.condition === 'rain' ? .55 : 0, flocken: schnee, schnee: schnee ? kalt ? 1 : .45 : 0, trueb: z(w.cloud_cover) >= 85 || regnet || schnee, wolken: Math.min(1, z(w.cloud_cover) / 80), sicht: Number.isFinite(w.visibility) ? w.visibility : 2e4, nebel: ic === 'fog' || z(w.visibility) > 0 && w.visibility < 1500 };
  }
  async function wetterHolen(sofort) {
    if (!sofort && performance.now() - geholt < 9e5) return; geholt = performance.now();
    const [w] = await Promise.allSettled([holen('https://api.brightsky.dev/current_weather?lat=51.43&lon=6.88')]);
    if (w.status === 'fulfilled' && w.value.weather) { wetter = deuten(w.value.weather); Object.assign(wetter, { stand: Date.now() }); } else if (!wetter || Date.now() - wetter.stand > 72e5) wetter = null; return wetter;
  }
  /** Wie draußen ein oder aus */
  async function echt(an) { if (!an) { if (wetter) { wetter = null; anwenden(); return true; } return false; } const alt = JSON.stringify(wetter); await wetterHolen(!wetter); anwenden(); return JSON.stringify(wetter) !== alt; }
  /** Niederschlag und Nässe zur gewählten Tageszeit nr; im Schnee wird aus „Regen“ Schneefall */
  function himmel(nr) {
    const j = U.uJahr.value; if (wetter) return { regen: wetter.regnet, nass: wetter.nass, wolken: nr ? 1 : .35 + .65 * wetter.wolken, nebel: wetter.nebel ? 5 : wetter.sicht < 6000 ? 2 : 1, hell: nr === 3 && !wetter.regnet ? 1.3 : 1 };
    const s = nr === 3 && j.w > .5; return { regen: nr === 3 && !s, nass: nr === 3 && !s ? 1 : 0, wolken: 1, nebel: s ? 1.5 : 1, hell: s ? 1.15 : 1 };
  }
  return { stellen, anwenden, himmel, bild, echt, NAMEN, advent, nachDatum, deuten, melder: s => { melde = s.melde; }, get zahl() { return { sterne: sterne && sterne.count, baeume: baeume && baeume.children.map(b => [b.position.x, b.position.y, b.position.z].map(v => +v.toFixed(1))) }; }, get wahl() { return wahl; }, /** Tag des Jahres, zu dem die gewählte Jahreszeit passt */ get tag() { return FELDTAG[wahl] || tagDesJahres(); }, get wetter() { return wetter; }, /** nur für Prüfungen */ setzWetter(w) { wetter = w; anwenden(); }, get satz() { return wetter ? `Draußen: ${wetter.grad != null ? String(wetter.grad).replace('-', '−') + ' °C, ' : ''}${wetter.text}.` : ''; } };
})();
Jahr.anwenden();
