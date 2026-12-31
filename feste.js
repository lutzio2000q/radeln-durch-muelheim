'use strict';
// Feste im Jahr: nach dem Kalender oder in den Einstellungen gewählt. Hier Silvester mit Feuerwerk über der ganzen Stadt, die Plätze stehen in festplatz.js.
// Ort, Zeit und Art der Raketen ergeben sich aus der Uhr: Wer zusammen fährt, sieht über sich dieselben.
const Feste = (() => {
  const NAMEN = { datum: 'Nach Kalender', markt: 'Wochenmarkt', kirmes: 'Kirmes', weihnacht: 'Weihnachtsmarkt', silvester: 'Silvester', karneval: 'Karneval', aus: 'Keine' }, SPAR = FERN || stufe === 'niedrig', PI = Math.PI;
  let wahl = merk.lies('radfest') || 'datum'; if (!NAMEN[wahl]) wahl = 'datum';
  const wuerfel = (a, b, c) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  /** Uhr in Mülheim: Monat 1–12, Tag, Sekunden seit Mitternacht */
  const uhr = () => { const { tag, sek } = Fahrplan.jetzt(), d = new Date(tag * 864e5); return { jahr: d.getUTCFullYear(), monat: d.getUTCMonth() + 1, tag: d.getUTCDate(), sek }; };

  // ---------- Feuerwerk: jede Rakete steigt, platzt und verglüht im Eckenprogramm
  const NAH = SPAR ? 10 : 22, WEIT = SPAR ? 16 : 36, FUNKEN = SPAR ? 110 : 240, SPUR = SPAR ? 3 : 6, TAKT = 1.25, FELD = 190, STEIGT = 1.7;
  const FARBEN = [[1, .20, .10], [1, .72, .22], [.25, 1, .35], [.30, .50, 1], [1, .30, .85], [.95, .95, 1], [.65, .25, 1], [.20, .95, 1], [1, .50, .10]];
  let feuer = null, weite = null, raketen = [], ferneR = [], letzter = -1, blitz = 0, blitzF = [1, 1, 1], hatLicht = false, schau = false, hoch = 0;
  function netzBauen(P, K, S, gross) {
    const n = P * K * S, r = zufall(23), a = new Float32Array(n * 4), b = new Float32Array(n * 2); let o = 0;
    for (let p = 0; p < P; p++) for (let k = 0; k < K; k++) { const u = r() * 2 - 1, w = r() * 2 * PI, z = r(), q = k / K; for (let s = 0; s < S; s++, o++) { a[o * 4] = u; a[o * 4 + 1] = w; a[o * 4 + 2] = z; a[o * 4 + 3] = q; b[o * 2] = p; b[o * 2 + 1] = s; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aF', new THREE.BufferAttribute(a, 4)); g.setAttribute('aR', new THREE.BufferAttribute(b, 2));
    const v4 = () => Array.from({ length: P }, () => new THREE.Vector4(0, 0, 0, -999)), v3 = () => Array.from({ length: P }, () => new THREE.Vector3(1, 1, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uFein: { value: 1 }, uNebel: U.uNebel, uOrt: { value: v4() }, uArt: { value: v4() }, uA: { value: v3() }, uB: { value: v3() } },
      vertexShader: `attribute vec4 aF;attribute vec2 aR;uniform float uT,uFein;uniform vec4 uNebel,uOrt[${P}],uArt[${P}];uniform vec3 uA[${P}],uB[${P}];varying vec3 vF;
void main(){int i=int(aR.x+.5);vec4 o=uOrt[i],k=uArt[i];float art=k.x,t=uT-o.w,z=t-aR.y*(art>1.5&&art<2.5?.045:.018),l=0.;vec3 p=o.xyz,f=vec3(0.);float gr=${gross.toFixed(1)};
 if(t<0.){ // Aufstieg mit Funkenschweif
  float n=aF.w*${K}.;if(t>-${STEIGT.toFixed(2)}&&n<14.){float s=clamp(1.+(t-n*.018-aR.y*.004)/${STEIGT.toFixed(2)},0.,1.);s=1.-(1.-s)*(1.-s);p.y=mix(o.y-k.w,o.y,s);p.x+=sin(s*9.+o.x)*.7+(aF.z-.5)*n*.05;l=(1.-n/14.)*.8;f=vec3(1.,.62,.25);gr*=.45;}
 }else if(z>=0.&&z<k.z){
  float r=sqrt(1.-aF.x*aF.x);vec3 d=vec3(r*cos(aF.y),aF.x,r*sin(aF.y));float v=k.y*(.9+.2*aF.z),zug=2.1,fall=3.2;bool innen=art>2.5&&art<3.5&&aF.w<.4;
  if(art>.5&&art<1.5){d=vec3(cos(aF.y),(aF.z-.5)*.06,sin(aF.y));float w=o.x*.7;d.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*d.xy;v=k.y;} // Ring
  if(art>1.5&&art<2.5){d.y=abs(d.y)*.75+.1;v*=.72;zug=1.35;fall=7.5;}                                                          // Goldregen
  if(innen)v*=.45;
  p+=d*v*(1.-exp(-zug*z))/zug;p.y-=fall*.5*z*z/(1.+.28*z);
  float e=z/k.z;l=pow(1.-e,1.5)*(1.-aR.y/${(S + .6).toFixed(1)});f=innen?uB[i]:mix(uA[i],uB[i],art>3.5?smoothstep(.25,.6,e):0.);f=mix(vec3(1.),f,smoothstep(0.,.12,z)*.97);l*=1.+2.*exp(-z*8.);
  if(art>3.5&&art<4.5){float h=fract(sin(floor(uT*22.)+aF.y*91.7+aF.z*37.)*4375.5);l*=mix(1.,step(.62,h)*2.4,smoothstep(.3,.45,e));}                 // Knistern
 }
 vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;gl_Position=l>.004?projectionMatrix*m:vec4(0.,0.,2.,1.);float g=gr*620./max(d,1.);gl_PointSize=uFein*clamp(g,1.4,9.);vF=f*l*min(1.,.35+g*.5)*3.*exp(-d*uNebel.w*.22);}`,
      fragmentShader: 'varying vec3 vF;void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.25,r);gl_FragColor=vec4(vF*k,min(1.,k*max(vF.r,max(vF.g,vF.b))));}' }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; szene.add(m); return m;
  }
  /** Wie viel gerade in die Luft geht, 0 bis 1 */
  function staerke() {
    if (wahl === 'silvester') return .7; if (wahl !== 'datum') return 0; const { monat, tag, sek } = uhr(), h = sek / 3600;
    if (monat === 12 && tag === 31) return h < 17 ? 0 : h < 23.75 ? .05 + .10 * (h - 17) / 6.75 : .15 + .25 * (h - 23.75) * 4; if (monat === 1 && tag === 1) return h < .35 ? 1 : h < 3 ? Math.max(0, 1 - (h - .35) / 1.1) * .9 + (h < 3 ? .04 : 0) : 0; return 0;
  }
  const JETZT0 = Math.floor(Date.now() / 1e5) * 1e5, sekunden = () => (Fahrplan.ms - JETZT0) / 1000; // klein halten, damit die Grafikkarte genau rechnet
  function zuenden(M, i, x, z, r, t, weit) {
    const y = H(Math.max(-8990, Math.min(2990, x)), Math.max(-4990, Math.min(9990, z))), hoch = 62 + r[2] * 74, art = r[3] < .42 ? 0 : r[3] < .54 ? 1 : r[3] < .74 ? 2 : r[3] < .88 ? 3 : 4, a = FARBEN[r[4] * FARBEN.length | 0], b = FARBEN[r[5] * FARBEN.length | 0], u = M.material.uniforms, wucht = 66 + r[6] * 62;
    u.uOrt.value[i].set(x, y + hoch, z, t); u.uArt.value[i].set(art, wucht, art === 2 ? 4.2 : 2.3 + r[7] * .9, hoch); u.uA.value[i].set(...art === 2 ? [1, .62, .20] : a); u.uB.value[i].set(...art === 2 ? [1, .42, .1] : art === 4 ? [1, .85, .55] : b);
    return { t, x, y: y + hoch, z, art, wucht, f: art === 2 ? [1, .62, .2] : a, knall: false, pfiff: weit, weit };
  }
  let naechste = 0, naechsteF = 0;
  function feuerwerk(R, dt) {
    const st = zeit === 0 || R.unten ? 0 : staerke(), jetzt = sekunden(), lebt = raketen.some(r => r && jetzt - r.t < 5); nachthimmel(st); if (!st && !lebt) { if (feuer) feuer.visible = weite.visible = false; licht(0); return; }
    if (!feuer) { feuer = netzBauen(NAH, FUNKEN, SPUR, 1.7); weite = netzBauen(WEIT, SPAR ? 26 : 40, 1, 2.6); }
    // Jeder Abschnitt von TAKT Sekunden: welche Felder der Stadt eine Rakete starten
    const nr = Math.floor(jetzt / TAKT), voll = Math.floor(Fahrplan.ms / 1000 / TAKT); if (nr !== letzter && st) { letzter = nr; const i0 = Math.floor(R.x / FELD), j0 = Math.floor(R.z / FELD);
      for (let i = i0 - 3; i <= i0 + 3; i++) for (let j = j0 - 3; j <= j0 + 3; j++) { const r = Array.from({ length: 9 }, (_, k) => wuerfel(i * 31 + k, j * 17 - k, voll)); const x = (i + r[1]) * FELD, z = (j + r[8]) * FELD, d = Math.hypot(x - R.x, z - R.z), alt = raketen[naechste]; const vorn = Math.cos(Math.atan2(x - R.x, -(z - R.z)) - R.kurs); if (d < 60 || r[0] > st * (SPAR ? .34 : .6) * (vorn > .62 ? 1 : .28) * (1 - d / 640) || alt && jetzt - alt.t < 3.6) continue; raketen[naechste] = zuenden(feuer, naechste, x, z, r, jetzt + STEIGT + r[7] * TAKT, false); naechste = (naechste + 1) % NAH; }
      for (let k = 0; k < WEIT * st * .32; k++) { const r = Array.from({ length: 9 }, (_, q) => wuerfel(k * 7 + q, 4711 - q, voll)), w = r[0] * 2 * PI, d = 650 + r[1] * r[1] * 7000; ferneR[naechsteF] = zuenden(weite, naechsteF, R.x + Math.sin(w) * d, R.z + Math.cos(w) * d, r, jetzt + STEIGT + r[7] * TAKT, true); naechsteF = (naechsteF + 1) % WEIT; } }
    for (const M of [feuer, weite]) { M.visible = true; M.material.uniforms.uT.value = jetzt; M.material.uniforms.uFein.value = Math.max(1, document.getElementById('bild').height / 760); }
    // Licht auf die Stadt, Knall mit der Verzögerung des Schalls
    let hell = 0; for (const r of raketen) { if (!r) continue; const a = jetzt - r.t, d = Math.hypot(r.x - R.x, r.z - R.z, r.y - R.y); if (a > -STEIGT && !r.pfiff) { r.pfiff = true; if (d < 260) Klang.rufen('rakete', d * .6, seite(R, r)); } if (a > 0 && !r.knall) { r.knall = true; if (d < 1100) Klang.rufen(r.art === 4 ? 'knistern' : 'knall', d, seite(R, r)); } if (a > 0 && a < 2.4) { const k = Math.exp(-a * 2.4) * (1 - Math.exp(-a * 30)) / (1 + d * d / 32000); if (k > hell * .6) blitzF = r.f; hell += k; } }
    licht(Math.min(1.6, hell)); schau = st > .3 && raketen.some(r => r && jetzt - r.t < 3) && !(Math.abs(R.v) > .4);
  }
  const seite = (R, r) => { const w = Math.atan2(r.x - R.x, -(r.z - R.z)) - R.kurs; return Math.sin(w); };
  const cA = new THREE.Color(), cB = new THREE.Color();
  let dunkel = 0; const nachthimmel = st => { const d = zeit === 2 ? Math.min(1, st * 1.6) * .93 : 0; if (!d && !dunkel) return; dunkel = d; himmel.material.uniforms.uStaerke.value = ZEITEN[zeit].um * (1 - d); }; // Feuerwerk vor dunklerem Himmel
  function licht(h) { if (h < .004 && !hatLicht) return; const Z = ZEITEN[zeit]; hatLicht = h >= .004; for (const l of csm.lights) { l.intensity = Z.kraft + h * 2.6; l.color.copy(cA.set(Z.licht)); if (hatLicht) l.color.lerp(cB.setRGB(...blitzF), Math.min(.85, h * 2.6 / (h * 2.6 + Math.min(1, Z.kraft)))); } }

  // ---------- Der Jahreswechsel: die letzten zehn Sekunden, Glocken
  let gesagt = '', glocke = 0;
  function jahreswechsel(R, melde) {
    const { jahr, monat, tag, sek } = uhr(), sag = (k, s, ms) => { if (gesagt !== k) { gesagt = k; melde(s, ms); } }; if (wahl !== 'datum' && wahl !== 'silvester') return;
    if (monat === 12 && tag === 31) { const rest = 86400 - sek; if (rest <= 10) sag('z' + Math.ceil(rest), String(Math.ceil(rest)), 1300); else if (rest <= 180 && rest > 170 && zeit === 0) sag('n', 'Gleich ist Mitternacht. Stell im Menü auf „Nacht“, dann siehst du das Feuerwerk.', 7000); }
    if (monat === 1 && tag === 1 && sek < 900) { if (sek < 20) sag('neu', `Frohes neues Jahr ${jahr}!`, 9000); if (!R.unten && performance.now() > glocke) { glocke = performance.now() + 1150 + Math.random() * 500; Klang.rufen('turmglocke', 60 + Math.random() * 90, Math.random() * 1.6 - .8); } }
  }
  function bild(dt, R, melde) { schau = false; feuerwerk(R, dt); Festplatz.bild(dt, R, wahl, melde); hoch += ((schau ? .34 : 0) - hoch) * Math.min(1, dt * (schau ? .8 : 2.5)); if (hoch < .002) hoch = 0; jahreswechsel(R, melde); }
  function stellen(w) { wahl = NAMEN[w] ? w : 'datum'; merk.setz('radfest', wahl); letzter = -1; }
  return { bild, stellen, staerke, NAMEN, get wahl() { return wahl; }, /** Wer beim Feuerwerk stehen bleibt, schaut langsam nach oben */ get hoch() { return hoch; }, get zahl() { const t = sekunden(); return { nah: raketen.filter(r => r && t - r.t < 4).length, fern: ferneR.filter(r => r && t - r.t < 4).length, hell: hatLicht }; } };
})();
