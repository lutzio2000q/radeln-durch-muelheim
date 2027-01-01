'use strict';
// Echte Felder: Feldfrucht je Schlag (werkzeuge/felder/, Thünen-Institut, Ackerkulturen 2024, CC BY 4.0), Wachstum nach den mittleren Eintrittstagen rund um Mülheim (Deutscher Wetterdienst, Phänologie).
// Der Boden zeigt Reihen und Fahrgassen (grafik.js), hoher Bestand bekommt eine Hülle je Kachel, neben dem Rad stehen einzelne Pflanzen (nicht auf dem Handy).
const Felder = (() => {
  const ART = 13, SORTEN = 4, BREIT = ART * SORTEN, [LEER, WEIZEN, GERSTE, SOMMER, MAIS, RAPS, RUEBEN, KARTOFFELN, ACKERGRAS, GEMUESE, BOHNEN, BRACHE, WIESE] = Array(ART).keys();
  const REIHE = [.7, .28, .28, .28, .75, .36, .5, .75, .3, .55, .45, .9, 1], GASSE = [0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0], VERSATZ = [-6, -2, 2, 6];
  // Tag des Jahres, Höhe in m, Deckung, Farbe, Anteil Blüten oder Ähren, deren Farbe. Dazwischen wird gemischt; zwei Zeilen dicht hintereinander sind Ernte oder Umbruch.
  const GRUEN = '#4f7229', STROH = '#b39a62', ZEIGT = '#8a7a4c', KAL = {
    [LEER]: [[1, 0, 0, STROH, 0, STROH]],
    [WEIZEN]: [[1, .07, .38, '#4d6c2b', 0, GRUEN], [60, .1, .5, '#4d702a', 0, GRUEN], [95, .2, .85, '#467026', 0, GRUEN], [136, .75, 1, '#4d7430', .25, '#6a8440'], [164, .85, 1, '#66803a', .6, '#849050'], [179, .84, 1, '#9c8c44', .9, '#b59c52'], [193, .82, 1, '#a08144', 1, '#b8934f'], [198, .8, 1, '#a08144', 1, '#b8934f'], [199, .13, .55, '#c0a468', 0, STROH], [228, .11, .5, '#a99160', 0, STROH], [229, 0, 0, STROH, 0, STROH], [296, 0, 0, GRUEN, 0, GRUEN], [312, .04, .16, '#58802e', 0, GRUEN], [340, .06, .3, '#4f702c', 0, GRUEN]],
    [GERSTE]: [[1, .08, .42, '#506c2c', 0, GRUEN], [60, .12, .55, '#50702c', 0, GRUEN], [91, .24, .9, '#497028', 0, GRUEN], [121, .8, 1, '#56793a', .5, '#7f9458'], [150, .92, 1, '#7a8644', .8, '#a09a58'], [165, .9, 1, '#a59248', 1, '#c4ab66'], [179, .88, 1, '#a88e52', 1, '#c2a86a'], [180, .13, .55, '#c4aa6c', 0, STROH], [212, .11, .5, '#a99462', 0, STROH], [213, 0, 0, STROH, 0, STROH], [286, 0, 0, GRUEN, 0, GRUEN], [304, .05, .22, '#5a822f', 0, GRUEN], [340, .08, .38, '#51702d', 0, GRUEN]],
    [SOMMER]: [[1, .22, .5, '#6b6a3a', 0, GRUEN], [58, .16, .35, '#6d6440', 0, GRUEN], [59, 0, 0, GRUEN, 0, GRUEN], [90, .02, .08, '#5b8430', 0, GRUEN], [117, .2, .8, '#4b7729', 0, GRUEN], [143, .75, 1, '#54793a', .4, '#7d9156'], [175, .85, 1, '#928c49', .9, '#b39d5a'], [200, .82, 1, '#b2975a', 1, '#c9ae6e'], [207, .82, 1, '#b2975a', 1, '#c9ae6e'], [208, .13, .5, '#bfa468', 0, STROH], [238, .1, .4, '#a08c5c', 0, STROH], [255, .1, .4, '#5c8230', 0, GRUEN], [285, .7, 1, '#527a2c', .5, '#c9b429'], [318, .7, .95, '#5a7a33', .2, '#b3a53c'], [345, .35, .7, '#6c7039', 0, GRUEN]],
    [MAIS]: [[1, .2, .2, '#94825a', 0, STROH], [98, .16, .14, '#8d7b56', 0, STROH], [99, 0, 0, GRUEN, 0, GRUEN], [131, 0, .02, '#628a2e', 0, GRUEN], [150, .25, .25, '#557f28', 0, GRUEN], [166, .75, .7, '#456f22', 0, GRUEN], [192, 2.1, 1, '#3f681f', .15, '#8c8a4a'], [203, 2.5, 1, '#406820', .6, '#a08c4e'], [232, 2.6, 1, '#4d6c26', .7, '#8f7745'], [255, 2.5, 1, '#7c7a3a', .8, '#8a6f42'], [264, 2.45, 1, '#8b7f45', .8, '#8a6f42'], [265, .22, .24, '#a8935f', 0, STROH], [340, .2, .2, '#988660', 0, STROH]],
    [RAPS]: [[1, .15, .8, '#3f6038', 0, GRUEN], [64, .22, .92, '#41673a', 0, GRUEN], [77, .55, 1, '#4b7336', .1, '#8fa23a'], [94, 1.1, 1, '#55793a', .45, '#bba50c'], [104, 1.35, 1, '#5b7c38', .95, '#c6ac06'], [124, 1.45, 1, '#5f8038', .8, '#c2a90a'], [134, 1.45, 1, '#5b7c3a', .08, '#c8bd3a'], [165, 1.45, 1, '#6c8345', 0, GRUEN], [187, 1.4, 1, '#8f8250', .3, '#9c8a58'], [205, 1.35, 1, '#8d7a50', .4, '#94805a'], [206, .2, .35, '#a8946a', 0, STROH], [226, .12, .4, '#6d7a40', 0, GRUEN], [234, 0, 0, GRUEN, 0, GRUEN], [250, .01, .05, '#5b8432', 0, GRUEN], [283, .14, .7, '#46703a', 0, GRUEN]],
    [RUEBEN]: [[1, 0, 0, GRUEN, 0, GRUEN], [124, .02, .06, '#588430', 0, GRUEN], [150, .3, .7, '#477526', 0, GRUEN], [175, .48, 1, '#3f7022', 0, GRUEN], [290, .5, 1, '#4b7028', 0, GRUEN], [327, .42, .9, '#5f7232', 0, GRUEN], [328, 0, .05, '#6a7238', 0, GRUEN]],
    [KARTOFFELN]: [[1, .25, .6, '#6a6b3a', 0, GRUEN], [84, .2, .45, '#6e6640', 0, GRUEN], [85, 0, 0, GRUEN, 0, GRUEN], [130, .06, .15, '#507a2a', 0, GRUEN], [160, .5, .95, '#466f26', .2, '#d8d6de'], [185, .55, 1, '#48702a', .15, '#d8d6de'], [215, .5, .9, '#5c7634', 0, GRUEN], [240, .3, .6, '#857a48', 0, GRUEN], [258, .1, .2, '#8a7850', 0, STROH], [259, 0, 0, GRUEN, 0, GRUEN], [280, .06, .4, '#5a8230', 0, GRUEN], [315, .35, .9, '#5a7a33', .15, '#c4b438']],
    [ACKERGRAS]: [[1, .08, .9, '#4c6a2c', 0, GRUEN], [80, .12, 1, '#4c7229', 0, GRUEN], [129, .42, 1, '#507a2b', .15, '#8b8f5a'], [130, .07, .9, '#75853f', 0, GRUEN], [168, .33, 1, '#4d7629', .1, '#8f5f7c'], [169, .07, .9, '#76853f', 0, GRUEN], [212, .32, 1, '#4d742a', .12, '#8f5f7c'], [213, .07, .9, '#78833f', 0, GRUEN], [262, .26, 1, '#4d742a', 0, GRUEN], [263, .07, .9, '#6c813a', 0, GRUEN]],
    [GEMUESE]: [[1, .3, .4, '#4a6a48', 0, GRUEN], [75, .2, .3, '#56704a', 0, GRUEN], [76, 0, 0, GRUEN, 0, GRUEN], [115, .06, .2, '#5b8a38', 0, GRUEN], [150, .28, .7, '#4f8232', 0, GRUEN], [186, .32, .8, '#4e7d34', 0, GRUEN], [187, .02, .08, '#5b8a38', 0, GRUEN], [225, .3, .75, '#4a7638', 0, GRUEN], [290, .36, .7, '#486c44', 0, GRUEN]],
    [BOHNEN]: [[1, .07, .35, '#4f6c2c', 0, GRUEN], [58, .08, .35, '#50692e', 0, GRUEN], [59, 0, 0, GRUEN, 0, GRUEN], [90, .05, .15, '#5a8236', 0, GRUEN], [125, .55, .9, '#517a38', 0, GRUEN], [142, .95, 1, '#517836', .16, '#b9bba4'], [168, 1.2, 1, '#54783a', .1, '#7f8468'], [198, 1.15, 1, '#5e5c38', .3, '#40382a'], [222, 1.05, .95, '#4e4430', .3, '#332a20'], [223, .15, .35, '#6e604a', 0, STROH], [250, 0, 0, GRUEN, 0, GRUEN], [300, .03, .12, '#58802e', 0, GRUEN]],
    [BRACHE]: [[1, .3, .85, '#6f6a42', 0, STROH], [95, .2, .85, '#5f7238', 0, GRUEN], [140, .5, .95, '#567a34', .2, '#d8d2c0'], [170, .75, 1, '#647c3c', .35, '#b9526a'], [205, .8, 1, '#7a7c44', .3, '#7f7ab0'], [245, .65, .95, '#867b4a', .1, '#c0b48a'], [300, .45, .9, '#746e44', 0, STROH]],
    [WIESE]: [[1, 0, 0, GRUEN, 0, GRUEN]]
  };
  const daten = new Float32Array(BREIT * 3 * 4), tafel = { value: new THREE.DataTexture(daten, BREIT, 3, THREE.RGBAFormat, THREE.FloatType) }, zahl = new Map(), ton = h => { if (!zahl.has(h)) zahl.set(h, new THREE.Color(h)); return zahl.get(h); }; let tag = 1;
  for (const k in KAL) for (const e of KAL[k]) { e[3] = ton(e[3]); e[5] = ton(e[5]); }
  /** Zustand einer Frucht an einem Tag: [Höhe, Deckung, Farbe, Anteil Blüte, Blütenfarbe] */
  function stand(art, t) {
    const L = KAL[art], n = L.length; t = ((t - 1) % 365 + 365) % 365 + 1; let i = n - 1; for (let k = 0; k < n; k++) if (L[k][0] <= t) i = k; if (L[0][0] > t) i = n - 1; const a = L[i], b = L[(i + 1) % n], lang = (b[0] - a[0] + 365) % 365 || 365, f = n < 2 ? 0 : ((t - a[0] + 365) % 365) / lang, m = (u, v) => u + (v - u) * f;
    return [m(a[1], b[1]), m(a[2], b[2]), a[3].clone().lerp(b[3], f), m(a[4], b[4]), a[5].clone().lerp(b[5], a[4] < .02 ? 1 : b[4] < .02 ? 0 : f)];
  }
  /** Alle Früchte auf diesen Tag stellen */
  function stellen(t) {
    tag = t; for (let a = 0; a < ART; a++) for (let s = 0; s < SORTEN; s++) { const [h, d, f, k, b] = stand(a, t + VERSATZ[s]), i = (a * SORTEN + s) * 4, j = i + BREIT * 4, l = j + BREIT * 4; daten.set([f.r, f.g, f.b, d], i); daten.set([h, REIHE[a], k, GASSE[a]], j); daten.set([b.r, b.g, b.b, 0], l); }
    tafel.value.needsUpdate = true; if (typeof kacheln !== 'undefined') { for (const T of kacheln.values()) { zeigen(T); if (T.fertig) ballen(T); } mitte = null; kachelStand++; }
  }
  const hoehe = (art, sorte) => daten[(BREIT + art * SORTEN + sorte) * 4], HOCH = .34;
  const zeigen = T => { if (T.bestand) T.bestand.visible = T.schlaege.some(s => hoehe(s.art, s.sorte) > HOCH); };

  const lesen = (T, l, X, Z) => { T.schlaege = (l || []).map(([art, winkel, sorte, ...R]) => ({ art, winkel, sorte, R })); };
  const ring = (g, R, s, o) => { for (const r of R) { for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo']((r[i] / 10 + o) * s, (r[i + 1] / 10 + o) * s); g.closePath(); } };
  const kante = (a, b, c, d) => a === c && (a <= 0 || a >= K * 10) || b === d && (b <= 0 || b >= K * 10); // liegt auf der Kachelgrenze
  const farbe = F => `rgb(${190 + F.art * 5},${Math.round(F.winkel / 3)},${F.sorte * 20})`, blatt = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); }; let heft = null;
  /** Frucht, Reihenrichtung und Sorte in die Mischkarte: Rot 190 + 5 · Frucht, Grün Winkel, Blau Sorte. Weiche Ränder fallen weg, damit dort keine falsche Frucht entsteht; zwischen zwei Schlägen bleibt so eine Furche */
  function malen(g, T, s) {
    if (T.schlaege.length) malenFelder(g, T, s); const F = frisch.get(T.kx + ',' + T.kz); if (F) for (let i = 0; i < F.length; i++) if (F[i]) { g.fillStyle = `rgb(190,${F[i] - 1},20)`; g.fillRect(i % MP, i / MP | 0, 1, 1); }
  }
  function malenFelder(g, T, s) {
    const L = T.schlaege.filter(F => F.art !== WIESE), n = g.canvas.width; if (!L.length) return; if (!heft || heft.canvas.width !== n) heft = blatt(n); heft.clearRect(0, 0, n, n); const gut = new Set();
    for (const F of L) { heft.beginPath(); ring(heft, F.R, s, 0); heft.fillStyle = farbe(F); heft.fill('evenodd'); gut.add(190 + F.art * 5 | Math.round(F.winkel / 3) << 8 | F.sorte * 20 << 16); }
    const b = heft.getImageData(0, 0, n, n), q = new Uint32Array(b.data.buffer); for (let i = 0; i < q.length; i++) if (q[i] && (q[i] >>> 24 !== 255 || !gut.has(q[i] & 0xffffff))) q[i] = 0; heft.putImageData(b, 0, 0); g.drawImage(heft.canvas, 0, 0);
  }
  // ---------- Mit dem Grubber bearbeitet: je Kachel ein Raster mit 1 + Fahrtrichtung / 3 Grad, geht Zeile für Zeile in die Mischkarte auf der Grafikkarte
  const MP = 512, frisch = new Map(); let flicken = null;
  /** Ist der Boden hier frei für den Grubber? Schlag oder null */
  const brach = (x, z) => { const T = kachelBei(x, z); if (!T || !T.schlaege) return null; const a = (x - T.kx * K) * 10, b = (z - T.kz * K) * 10, F = T.schlaege.find(F => drin(F.R, a, b)); return F && offen(F.art, F.sorte) ? F : null; };
  const offen = (art, sorte) => { const h = hoehe(art, sorte), d = daten[(art * SORTEN + sorte) * 4 + 3]; return art > 0 && art < ACKERGRAS && (h < .03 && d < .1 || h > .09 && h < .24 && d < .6 && (tag > 175 || art === MAIS)); };
  /** Streifen von a nach b in Fahrtrichtung kurs bearbeiten; gibt die neue Fläche in m² zurück */
  function arbeiten(a, b, kurs, breit) {
    const s = K / MP, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, w = Math.floor((Math.atan2(-Math.cos(kurs), Math.sin(kurs)) * 180 / Math.PI + 360) % 180 / 3) + 1, r = breit / 2 + 1; let n = 0;
    for (let kx = Math.floor((Math.min(a[0], b[0]) - r) / K); kx <= Math.floor((Math.max(a[0], b[0]) + r) / K); kx++) for (let kz = Math.floor((Math.min(a[1], b[1]) - r) / K); kz <= Math.floor((Math.max(a[1], b[1]) + r) / K); kz++) {
      const X = kx * K, Z = kz * K, T = kachelBei(X + 1, Z + 1); if (!T || !T.misch || !T.schlaege || !T.schlaege.length) continue; const k = kx + ',' + kz; let G = frisch.get(k); if (!G) frisch.set(k, G = new Uint8Array(MP * MP)); const grenz = v => Math.max(0, Math.min(MP - 1, v)), laeufe = []; let F = null;
      for (let j = grenz(Math.floor((Math.min(a[1], b[1]) - r - Z) / s)); j <= grenz(Math.floor((Math.max(a[1], b[1]) + r - Z) / s)); j++) { let ab = -1; const i1 = grenz(Math.floor((Math.max(a[0], b[0]) + r - X) / s)); for (let i = grenz(Math.floor((Math.min(a[0], b[0]) - r - X) / s)); i <= i1 + 1; i++) {
        let ja = false; if (i <= i1) { const x = (i + .5) * s, z = (j + .5) * s, dx = x + X - a[0], dz = z + Z - a[1], q = dx * ux + dz * uz; if (q > -.8 && q < l + .3 && Math.abs(dz * ux - dx * uz) < breit / 2) { if (!F || !drin(F.R, x * 10, z * 10)) F = T.schlaege.find(F => drin(F.R, x * 10, z * 10)); if (ja = !!F && offen(F.art, F.sorte)) { if (!G[j * MP + i]) n++; G[j * MP + i] = w; } } }
        if (ja && ab < 0) ab = i; if (!ja && ab >= 0) { laeufe.push([ab, j, i - ab]); ab = -1; } } }
      flicken ||= new THREE.DataTexture(new Uint8Array(4), 1, 1); laeufe.forEach(([i, j, m], q) => { const d = new Uint8Array(m * 4); for (let e = 0; e < m; e++) d.set([190, w - 1, 20, 255], e * 4); flicken.image = { data: d, width: m, height: 1 }; T.misch.generateMipmaps = q === laeufe.length - 1; spiel.bild.copyTextureToTexture(flicken, T.misch, null, new THREE.Vector2(i, MP - 1 - j)); });
    }
    if (n) mitte = null; return n * s * s;
  }
  /** Karte für Gras und Halme: 3 heißt Feldfrucht, höhere Werte Gras */
  function wuchs(g, T, s, o) { for (const F of T.schlaege) { g.beginPath(); ring(g, F.R, s, o); g.fillStyle = F.art === WIESE ? '#707070' : F.art === BRACHE ? '#c8c8c8' : '#030303'; g.fill('evenodd'); } }

  // ---------- Boden: wird in bodenMaterial eingesetzt (grafik.js), Reihen in Fahrtrichtung des Schleppers, Fahrgassen alle 21 m
  const BODEN = `
    if(ack>.01){vec2 sz=vec2(textureSize(uS2,0)),q=vG*sz-.5+(vec2(r1,rausch(vWelt.xz*1.9+31.))-.5)*.9;ivec2 i0=ivec2(floor(q)),im=ivec2(sz)-1;vec3 c=vec3(0.);
      for(int i=0;i<4;i++){vec3 e=texelFetch(uS2,clamp(i0+ivec2(i&1,i>>1),ivec2(0),im),0).rgb;if(e.r>c.r)c=e;}
      int ty=int(floor((c.r*255.-190.)/5.+.5)),so=clamp(int(c.b*255./20.+.5),0,3);if(ty<0||ty>11)ty=0;ivec2 ix=ivec2(ty*4+so,0);vec4 A=texelFetch(uFeld,ix,0),P=texelFetch(uFeld,ix+ivec2(0,1),0);vec3 C=texelFetch(uFeld,ix+ivec2(0,2),0).rgb;
      float w=floor(c.g*255.+.5)*.0523599,pp=max(length(dx),length(dy));vec2 ri=vec2(cos(w),sin(w)),uv=vec2(dot(vWelt.xz,ri),dot(vWelt.xz,vec2(-ri.y,ri.x)));mat2 D=mat2(ri.x,ri.y,ri.y,-ri.x);
      Stoff s=stoff2(15.,uv/4.,(dx*D)/4.,(dy*D)/4.);float fl=1.-smoothstep(.10,.42,pp),kn=clamp(dot(g.f,vec3(.3,.6,.1))*11.,.3,2.),rt=abs(fract(uv.y/P.y)-.5)*2.,fein=rausch(vWelt.xz*7.),gro=rausch(vWelt.xz*vec2(1.1,1.3)+7.);
      s.f*=mix(.95,.80+.32*rt,fl*(1.-A.a*.5))*mix(.84,1.14,r2);
      float k=mix(A.a,smoothstep(A.a+.34,A.a-.34,rt+(fein*.6+gro*.4-.5)*.9),.85*(1.-smoothstep(.22,.6,pp/P.y)));k=mix(k,1.,smoothstep(.93,1.,A.a));
      float ga=P.w*smoothstep(.36,.17,abs(abs(mod(uv.y,21.)-10.5)-.95)-pp*.25)*(1.-smoothstep(.5,2.2,pp));k*=1.-ga*.92*step(.05,A.a);s.f*=1.-ga*.18;
      if(ty==0&&so==1){float gr=mix(.62,abs(fract(uv.y/.62+(r1-.5)*.25)-.5)*2.,fl);s.f*=vec3(.60,.55,.52)*mix(.62,1.12,gr);s.r=.95;}   // frisch gegrubbert
      float hd=smoothstep(.3,.5,P.x);vec3 pl=A.rgb*mix(.80,1.18,r2)*mix(.86,1.12,r3)*mix(.70,1.16,mix(.5,fein*.6+gro*.4,1.-smoothstep(.1,.5,pp)));pl*=mix(1.,.62+.38*smoothstep(1.,.3,rt),fl*.6)*mix(.62,1.2,min(1.,kn*.62));
      pl=mix(pl,C*mix(.78,1.1,gro),clamp(P.z*(1.-hd)*mix(1.,.45+1.1*fein,1.-smoothstep(.08,.4,pp)),0.,1.))*mix(1.,.36,hd);s.f=mix(s.f*mix(1.,.6,hd),pl,k*mix(1.,.6,hd));s.n*=1.-.55*k;s.r=mix(s.r,.85,k);if(ty==11)s.f=mix(s.f,g.f*1.05,.45);g=mische(g,s,ack);}`;

  // ---------- Hülle über hohem Bestand: Oberfläche und Rand, die Höhe kommt aus der Tafel
  const nahe = { value: new THREE.Vector4(0, 0, 20, 0) }; let stoff = null; // Mitte und Halbmesser der einzelnen Pflanzen; dort liegt die Hülle tiefer
  function material() {
    return stoff ||= pbr({}, s => {
      s.uniforms.uFeld = tafel; s.uniforms.uFn = nahe; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aF;uniform highp sampler2D uFeld;uniform vec4 uFn;varying vec3 vF;varying vec2 vY;varying float vN;').replace('#include <begin_vertex>', `float fh=texelFetch(uFeld,ivec2(int(aF.x+.5),1),0).x;vN=mix(1.,smoothstep(uFn.z-6.,uFn.z+2.,distance(position.xz,uFn.xy)),uFn.w);fh=fh<${HOCH}?0.:fh*mix(.02,mix(1.,.92,uFn.w),vN);vF=aF;vY=vec2(aF.y,fh);vec3 transformed=position;transformed.y+=fh>0.?aF.y*fh+aF.y*.05*sin(uZeit*1.3+position.x*.21+position.z*.13):-4.;`);
      einsetzen(s, ACHSEN + `int ix=int(vF.x+.5);vec4 A=texelFetch(uFeld,ivec2(ix,0),0),P=texelFetch(uFeld,ivec2(ix,1),0);vec3 C=texelFetch(uFeld,ivec2(ix,2),0).rgb;float w=vF.z*.0174533,oben=step(.35,N.y),pp=ent*.0016;vec2 x=vWelt.xz*vec2(1.,-1.);vec2 ri=vec2(cos(w),sin(w));
        float v=dot(vWelt.xz,vec2(-ri.y,ri.x)),l=dot(vWelt.xz,vec2(-N.z,N.x)),rt=abs(fract(v/P.y)-.5)*2.,r2=fbm(vWelt.xz*.045),r3=rausch(vWelt.xz*.35),fl=1.-smoothstep(.15,.6,pp/P.y),kn=clamp(dot(stoff2(0.,x/1.3,dFdx(x)/1.3,dFdy(x)/1.3).f,vec3(.3,.6,.1))*11.,.25,2.2),fein=mix(rausch(vWelt.xz*13.)*.55+rausch(vWelt.xz*29.)*.45,smoothstep(.22,.78,rausch(vec2(l*17.+vWelt.y*1.7,vWelt.y*1.1))*.42+rausch(vec2(l*43.-vWelt.y*3.1,vWelt.y*2.))*.36+rausch(vec2(l*97.,vWelt.y*3.))*.22),1.-oben),gro=rausch(vWelt.xz*vec2(1.1,1.3)+7.);
        float nk=uFn.w*(1.-smoothstep(uFn.z-7.,uFn.z+1.,distance(vWelt.xz,uFn.xy)+(gro-.5)*3.));if(nk>.5)discard;float halm=rausch(vec2(l*9.,3.))*.3+rausch(vec2(l*29.+vWelt.y*2.,5.))*.4+rausch(vec2(l*71.,7.))*.3;if(oben<.5&&vY.x>(vY.y>1.6?.70+.44*halm:.92+.12*halm))discard;
        alb=A.rgb*mix(.80,1.18,r2)*mix(.86,1.12,r3)*mix(.62,1.22,fein)*mix(1.,mix(.55,1.12,min(kn,1.6)*.7),oben);float kopf=mix(smoothstep(.62,.95,vY.x),1.,oben);alb=mix(alb,C*mix(.78,1.12,gro),clamp(P.z*(ix/4==4?.5:1.)*kopf*(.4+1.1*fein),0.,1.));
        float ga=P.w*smoothstep(.36,.17,abs(abs(mod(v,21.)-10.5)-.95))*(1.-smoothstep(.5,2.2,pp*3.));alb*=mix(mix(.50,1.,smoothstep(0.,.7,vY.x))*mix(.72,1.2,fein),mix(1.,.66+.34*smoothstep(1.,.25,rt),fl)*(1.-.62*ga),oben);alb*=mix(1.,.38,min(1.,nk*2.));gRaum=mix(mix(.35,1.,vY.x),1.,oben);
        nW=normalize(mix(N,vec3(0.,1.,0.),.35)+vec3(fein-.5,0.,gro-.5)*.5);ra=.8;gGlanz=.02;gF90=.12;gSchnee=.7;`, 'uniform highp sampler2D uFeld;uniform vec4 uFn;varying vec3 vF;varying vec2 vY;varying float vN;');
    }, 'feld');
  }
  function bauen(T, gr, X, Z) {
    ballen(T);
    const L = T.schlaege.filter(s => s.art && s.art !== WIESE && s.art !== ACKERGRAS); if (!L.length) return; const p = [], n = [], a = [], ix = [], LANG = FERN ? 30 : 15; const up = new THREE.Vector3();
    for (const F of L) {
      const id = F.art * SORTEN + F.sorte, ringe = F.R.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i] / 10, r[i + 1] / 10)); return o; }), P = ringe.flat(), nr = new Map(), punkt = (x, z) => { const k = Math.round(x * 20) + '|' + Math.round(z * 20); let i = nr.get(k); if (i == null) { up.set(H(X + x - 7.5, Z + z) - H(X + x + 7.5, Z + z), 15, H(X + x, Z + z - 7.5) - H(X + x, Z + z + 7.5)).normalize(); i = p.length / 3; nr.set(k, i); p.push(X + x, H(X + x, Z + z), Z + z); n.push(up.x, up.y, up.z); a.push(id, 1, F.winkel); } return i; };
      let D; try { D = THREE.ShapeUtils.triangulateShape(ringe[0], ringe.slice(1)).map(t => t.map(i => P[i])); } catch { continue; }
      const mitteV = (u, v) => new THREE.Vector2((u.x + v.x) / 2, (u.y + v.y) / 2), lang = (u, v) => Math.hypot(u.x - v.x, u.y - v.y) > LANG; let rest = 60000;
      while (D.length && rest-- > 0) { const [A, B, C] = D.pop(), ab = lang(A, B), bc = lang(B, C), ca = lang(C, A), z = ab + bc + ca; if (!z) { const f = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x), q = [A, B, C].map(e => punkt(e.x, e.y)); f < 0 ? ix.push(...q) : ix.push(q[0], q[2], q[1]); continue; }
        const [U, V, W, uv, vw, wu] = z === 1 ? ab ? [A, B, C, 1, 0, 0] : bc ? [B, C, A, 1, 0, 0] : [C, A, B, 1, 0, 0] : z === 2 ? !ca ? [A, B, C, 1, 1, 0] : !ab ? [B, C, A, 1, 1, 0] : [C, A, B, 1, 1, 0] : [A, B, C, 1, 1, 1], M = mitteV(U, V); if (z === 1) D.push([U, M, W], [M, V, W]); else { const N = mitteV(V, W); if (z === 2) D.push([M, V, N], [U, M, N], [U, N, W]); else { const O = mitteV(W, U); D.push([U, M, O], [M, V, N], [O, N, W], [M, N, O]); } } }
      ringe.forEach((r, nrR) => { const m = r.reduce((s, q, i) => { const t = r[(i + 1) % r.length]; return s + q.x * t.y - t.x * q.y; }, 0) * (nrR ? -1 : 1) > 0 ? 1 : -1; for (let i = 0; i < r.length; i++) {
        const A = r[i], B = r[(i + 1) % r.length]; if (kante(A.x * 10, A.y * 10, B.x * 10, B.y * 10)) continue; const l = Math.hypot(B.x - A.x, B.y - A.y); if (l < .05) continue; let t = 1; while (l / t > LANG) t *= 2; const nx = (B.y - A.y) / l * m, nz = -(B.x - A.x) / l * m, k = p.length / 3;
        for (let j = 0; j <= t; j++) { const x = X + A.x + (B.x - A.x) * j / t, z = Z + A.y + (B.y - A.y) * j / t, h = H(x, z); for (const o of [0, 1]) { p.push(x, h, z); n.push(nx, 0, nz); a.push(id, o, F.winkel); } }
        for (let j = 0; j < t; j++) { const u = k + j * 2; m > 0 ? ix.push(u, u + 1, u + 2, u + 1, u + 3, u + 2) : ix.push(u, u + 2, u + 1, u + 1, u + 2, u + 3); } } });
    }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['aF', a]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 3; const m = T.bestand = new THREE.Mesh(g, material()); m.receiveShadow = true; zeigen(T); gr.add(m);
  }

  // ---------- Einzelne Pflanzen rund um das Rad, in Reihen; Lage und Frucht liest der Shader aus einer kleinen Karte
  const GF = 128, GN = 256; let halme = null, karte = null, hoeheT = null, U1 = null, mitte = null, malG = null;
  function halmeBauen() {
    const r = zufall(23), P = [], I = [], B = 6; for (let b = 0; b < B; b++) { const o = P.length / 3; for (const [t, q] of [[0, -1], [0, 1], [.55, -1], [.55, 1], [.86, -1], [.86, 1], [1, 0]]) P.push(q, t, b < B - 1 ? b * 1.2 : 7); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4, o + 4, o + 5, o + 6); }
    const g = new THREE.InstancedBufferGeometry(), n = Math.round(13000 * Math.min(1.3, Q.gras)), iG = new Float32Array(n * 4); for (let i = 0; i < iG.length; i++) iG[i] = r(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); g.setAttribute('iG', new THREE.InstancedBufferAttribute(iG, 4)); g.instanceCount = n;
    karte = new THREE.DataTexture(new Uint8Array(GN * GN * 4), GN, GN, THREE.RGBAFormat); karte.minFilter = karte.magFilter = THREE.NearestFilter; malG = blatt(GN);
    const gh = Math.ceil(GF / HR) + 3; hoeheT = new THREE.DataTexture(new Float32Array(gh * gh), gh, gh, THREE.RedFormat, THREE.FloatType);
    U1 = { uFeld: tafel, uFm: { value: karte }, uHt: { value: hoeheT }, uHo: { value: new THREE.Vector3(HX, HZ, HR) }, uGo: { value: new THREE.Vector2() }, uGc: { value: new THREE.Vector2() }, uGr: { value: Q.gras < 1 ? 25 : 34 } };
    const m = pbr({ side: THREE.DoubleSide }, s => {
      Object.assign(s.uniforms, U1); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 iG;uniform highp sampler2D uHt,uFeld;uniform sampler2D uFm;uniform vec3 uHo,uRad;uniform vec2 uGo,uGc;uniform float uGr;uniform vec4 uJahr;varying vec3 vC;varying float vT;
        // je Frucht: Anteil Blätter am Stängel, Ausladung in m je m Höhe, Durchhang, Blattbreite in m
        const vec4 WU[13]=vec4[13](vec4(0.),vec4(0.,.08,.10,.0034),vec4(0.,.12,.32,.0034),vec4(0.,.11,.22,.0034),vec4(.74,.27,.85,.036),vec4(.50,.17,.05,.007),vec4(0.,.80,.80,.050),vec4(.3,.60,.55,.034),vec4(0.,.32,.30,.005),vec4(.1,.65,.55,.050),vec4(.60,.13,.40,.024),vec4(.1,.25,.30,.005),vec4(0.));
        float hoch(vec2 w){vec2 q=(w-uHo.xy)/uHo.z;ivec2 i=ivec2(floor(q));vec2 f=fract(q);float a=texelFetch(uHt,i,0).r,b=texelFetch(uHt,i+ivec2(1,0),0).r,c=texelFetch(uHt,i+ivec2(0,1),0).r,d=texelFetch(uHt,i+ivec2(1,1),0).r;return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`)
        .replace('#include <begin_vertex>', `vec2 gg=iG.xy*uGr,gw=gg+uGr*floor((uGc-gg)/uGr+.5);vec4 fm=texture2D(uFm,(gw-uGo)/${GF}.);int id=int(fm.r*255.+.5),ty=id/4;float da=step(.5,fm.a),df=distance(gw,uGc)/(uGr*.5);vec4 A=texelFetch(uFeld,ivec2(id,0),0),P=texelFetch(uFeld,ivec2(id,1),0);vec3 C=texelFetch(uFeld,ivec2(id,2),0).rgb;vec4 F=WU[clamp(ty,0,12)];
          float w=fm.g*255.*.0174533;vec2 qu=vec2(-sin(w),cos(w));float v=dot(gw,qu),vn=(floor(v/P.y)+.5)*P.y+(iG.z-.5)*P.y*.22;gw+=qu*(vn-v);float ga=abs(abs(mod(vn,21.)-10.5)-.95);if(P.w>.5&&ga<.3)da=0.;if(iG.w>A.a*.9+.12||fract(iG.w*71.)<uJahr.w*.88)da=0.;
          float gh=P.x*(.86+.26*fract(iG.w*37.))*da*(1.-smoothstep(.80,1.,df));gh=max(0.,gh-.12*uJahr.w);float t=position.y,b=position.z;if(ty==5&&t>.1&&t<1.)t=.68+(t-.55)*.6;float az=b*2.4+iG.z*6.2832,st=step(6.5,b),hb=F.x*b/6.*(1.-st),br=F.w*(1.+df*1.6);
          float re=F.y*gh*(.55+.45*fract(iG.w*11.+b*.37))*(1.-st)+(F.x<.01?.05:0.);vec2 dir=vec2(cos(az),sin(az)),sei=vec2(-dir.y,dir.x);float wb=br*(F.x>.01||F.z>.5?mix(.55,1.,smoothstep(0.,.5,t))*mix(1.,.6,t):1.)*(st>.5?.35:1.);if(P.z>.02&&t>.7)wb=max(wb,(ty==5?(t>.75?.021:.010):ty==4?.012:.0065)*(1.+df)*min(1.,P.z*1.6));
          vec3 lp=vec3(0.);lp.xz=dir*(re*t+(F.x<.01?.05*fract(b*.61+iG.x*9.):0.))+sei*position.x*wb;lp.y=gh*(hb+(1.-hb)*t*(F.x>.01&&st<.5?(ty==5?.86:.62):1.)*(1.-F.z*t*(1.-st)*.55));
          float wi=sin(uZeit*1.6+gw.x*.35+gw.y*.22)+.4*sin(uZeit*3.7+gw.x*1.3);lp.xz+=vec2(.8,.6)*wi*.055*lp.y;vec2 dr=gw+lp.xz-uRad.xz;float dl=length(dr);lp.xz+=dr/max(dl,.01)*smoothstep(.55,.0,dl)*.25*t;lp.y*=mix(.4,1.,smoothstep(.1,.5,dl));lp*=step(.004,gh);
          vec3 transformed=lp+vec3(gw.x,hoch(gw),gw.y);vT=t;float kp=smoothstep(ty==5?.64:.5,ty==5?.74:.86,t)*(ty==4?st:1.)*min(1.,P.z*1.4);vC=mix(A.rgb*mix(.22,1.,min(1.,hb+t*.8))*(.82+.36*fract(iG.w*53.)),C*(.68+.34*fract(iG.w*29.+b*.31)),kp);`);
      einsetzen(s, `vec3 N=vec3(0.,1.,0.),nW=normalize(mix(vec3(0.,1.,0.),vWN,.3)),em=vec3(0.);vec3 alb=vC*.88*mix(.86,1.12,rausch(vWelt.xz*.35));float ra=.62,me=0.;gSchnee=.12;gRaum=mix(.55,1.,vT);gGlanz=.02;gF90=.1;`, 'varying vec3 vC;varying float vT;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=vec3(0.,0.,1.);vec3 nonPerturbedNormal=normal;');
    }, 'halme', true);
    halme = new THREE.Mesh(g, m); halme.frustumCulled = false; halme.receiveShadow = true; halme.visible = false; szene.add(halme);
  }
  /** Karte und Gelände unter den Pflanzen nachführen, wenn sich das Rad bewegt hat */
  function nachfuehren(x, z, kurs) {
    if (!Q.gras || HANDY) return; const vx = x + Math.sin(kurs) * 9, vz = z - Math.cos(kurs) * 9; if (U1) U1.uGc.value.set(vx, vz); nahe.value.set(vx, vz, Q.gras < 1 ? 11 : 15, halme && halme.visible ? 1 : 0);
    if (mitte && Math.hypot(mitte[0] - x, mitte[1] - z) < 14 && mitte[2] === kachelStand) return; mitte = [x, z, kachelStand]; const nah = []; for (const T of kacheln.values()) if (T.schlaege && T.schlaege.length && T.wuchs && T.kx * K < x + 60 && (T.kx + 1) * K > x - 60 && T.kz * K < z + 60 && (T.kz + 1) * K > z - 60) nah.push(T);
    if (!nah.length) { if (halme) halme.visible = false; return; } if (!halme) halmeBauen(); U1.uGc.value.set(vx, vz); const s = GF / GN, x0 = Math.floor((x - GF / 2) / s) * s, z0 = Math.floor((z - GF / 2) / s) * s, d = karte.image.data; let da = 0; d.fill(0); U1.uGo.value.set(x0, z0);
    for (const T of nah) { const X = T.kx * K, Z = T.kz * K; malG.setTransform(1, 0, 0, 1, 0, 0); malG.clearRect(0, 0, GN, GN); malG.setTransform(1 / s, 0, 0, 1 / s, (X - x0) / s, (Z - z0) / s); let n = 0; for (const F of T.schlaege) if (F.art && F.art !== WIESE) { malG.beginPath(); ring(malG, F.R, 1, 0); malG.fillStyle = farbe(F); malG.fill('evenodd'); n++; } if (!n) continue;
      const G = frisch.get(T.kx + ',' + T.kz), q = malG.getImageData(0, 0, GN, GN).data, W = T.wuchs, m = T.wuchsN, f = m / (K + 80), i0 = Math.max(0, Math.ceil((X - x0) / s)), i1 = Math.min(GN, Math.ceil((X + K - x0) / s)), j0 = Math.max(0, Math.ceil((Z - z0) / s)), j1 = Math.min(GN, Math.ceil((Z + K - z0) / s));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const o = (j * GN + i) * 4, art = (q[o] - 190) / 5; if (q[o + 3] < 255 || art < 1 || art > 11 || art % 1) continue; const w = W[((z0 + (j + .5) * s - Z + 40) * f | 0) * m + ((x0 + (i + .5) * s - X + 40) * f | 0)]; if (w !== 3 && art !== BRACHE || !w) continue; if (G && G[((z0 + (j + .5) * s - Z) / K * MP | 0) * MP + ((x0 + (i + .5) * s - X) / K * MP | 0)]) continue; d[o] = art * SORTEN + Math.min(3, Math.round(q[o + 2] / 20)); d[o + 1] = q[o + 1] * 3; d[o + 3] = 255; da++; } }
    karte.needsUpdate = true; halme.visible = da > 40; const h = hoeheT.image, u = Math.min(HN - h.width, Math.max(0, Math.floor((x0 - HX) / HR) - 1)), v = Math.min(HM - h.height, Math.max(0, Math.floor((z0 - HZ) / HR) - 1)); for (let j = 0; j < h.height; j++) for (let i = 0; i < h.width; i++) h.data[j * h.width + i] = HD[(v + j) * HN + u + i] * HS; hoeheT.needsUpdate = true; U1.uHo.value.set(HX + u * HR, HZ + v * HR, HR);
  }
  // ---------- Strohballen nach der Ernte, ein paar Tage lang auf einem Teil der Getreidefelder
  const ERNTE = { [WEIZEN]: 199, [GERSTE]: 180, [SOMMER]: 208 }, wuerfel = (a, b, c = 0) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  const nummer = F => F.art * 7919 + F.winkel * 31 + F.sorte, liegt = F => { const d = tag + VERSATZ[F.sorte] - ERNTE[F.art]; return d >= 0 && d < 13 && wuerfel(nummer(F), 5) < .65; };
  const drin = (R, x, z) => { let n = false; for (const r of R) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) n = !n; return n; };
  function ballen(T) {
    if (!T.dinge || !T.schlaege) return; const l = [], X = T.kx * K, Z = T.kz * K; for (const F of T.schlaege) if (ERNTE[F.art] && liegt(F)) {
      const w = F.winkel * Math.PI / 180, c = Math.cos(w), s = Math.sin(w); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; const r = F.R[0]; for (let i = 0; i < r.length; i += 2) { const x = X + r[i] / 10, z = Z + r[i + 1] / 10, u = x * c + z * s, v = z * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      for (let k = Math.ceil(v0 / 21); k * 21 < v1; k++) for (let j = Math.floor(u0 / 48); j * 48 < u1; j++) { const u = (j + wuerfel(j, k, 1) * .7) * 48, v = k * 21 + (wuerfel(j, k, 2) - .5) * 3, x = u * c - v * s, z = u * s + v * c; if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => { const q = x + a - X, y = z + b - Z; return q > 0 && y > 0 && q < K && y < K && drin(F.R, q * 10, y * 10); })) l.push(x, H(x, z) - .05, z, wuerfel(j, k, 3) * 6.28, .94 + wuerfel(j, k, 4) * .12, 1, 0, 0); } }
    if (l.length) T.dinge.ballen = l; else delete T.dinge.ballen;
  }

  // ---------- Trecker: werktags bei Tageslicht ab und zu auf einem Feld in der Nähe, mit Grubber auf Stoppeln und offenem Boden, mit der Spritze in den Fahrgassen
  const TEMPO = 2.7; let laut = false, schlepper = null, fahrt = null, sucht = 0, halt = 0;
  function geraet(F) { const h = hoehe(F.art, F.sorte), d = daten[(F.art * SORTEN + F.sorte) * 4 + 3]; if (!F.art || F.art === ACKERGRAS || F.art === BRACHE || F.art === WIESE || tag < 55 || tag > 322) return null; if (h < .03 && d < .1 || h > .1 && h < .24 && d < .6 && tag > 175 && !(ERNTE[F.art] && liegt(F))) return 'grubber'; return REIHE[F.art] < .4 && h > .12 && h < .75 && tag < 165 ? 'spritze' : null; }
  /** Bahnen über das Feld: erst jede zweite, auf dem Rückweg die übrigen; an den Enden Halbkreise. Punkte [x, z, Weg] */
  function bahnen(F, X, Z, art) {
    const w = F.winkel * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), G = art === 'spritze' ? 21 : 6, rand = art === 'spritze' ? 15 : 11, R = F.R.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) { const x = X + r[i] / 10, z = Z + r[i + 1] / 10; o.push([x * c + z * s, z * c - x * s]); } return o; }), vs = R[0].map(p => p[1]), v0 = Math.min(...vs), v1 = Math.max(...vs), B = [];
    for (let v = art === 'spritze' ? (Math.ceil((v0 - 4.5) / 21) + .5) * 21 : v0 + 6; v < v1 - 5; v += G) { const q = []; for (const r of R) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[1] > v) !== (b[1] > v)) q.push(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); }); q.sort((a, b) => a - b); let g = null; for (let i = 0; i + 1 < q.length; i += 2) if (!g || q[i + 1] - q[i] > g[1] - g[0]) g = [q[i], q[i + 1]]; if (g && g[1] - g[0] > 60 + 2 * rand) B.push([g[0] + rand, g[1] - rand, v]); }
    if (B.length < 2) return null; const L = art === 'spritze' ? B : [...B.filter((_, i) => i % 2 === 0), ...B.filter((_, i) => i % 2).reverse()], P = [], dazu = (u, v) => { const x = u * c - v * s, z = u * s + v * c, l = P.at(-1); P.push([x, z, l ? l[2] + Math.hypot(x - l[0], z - l[1]) : 0]); };
    L.forEach(([a, b, v], i) => { const hin = i % 2 === 0, [p, q] = hin ? [a, b] : [b, a], N = L[i + 1]; if (!i) dazu(p, v); if (!N) return dazu(q, v); const m = hin ? Math.max(q, N[1]) : Math.min(q, N[0]), r = (N[2] - v) / 2; dazu(m, v); for (let k = 1; k <= 10; k++) { const f = Math.PI * k / 10; dazu(m + Math.sin(f) * Math.abs(r) * (hin ? 1 : -1), v + r - Math.cos(f) * r); } });
    { const [x, z] = P[0], l = P.at(-1); P.push([x, z, l[2] + Math.hypot(x - l[0], z - l[1])]); } return { P, lang: P.at(-1)[2] }; // zurück zum Anfang, dann von vorn
  }
  function bild(dt, R, zeit) {
    if (fahrt && Math.hypot(fahrt.x - R.x, fahrt.z - R.z) > 700) fahrt = null; const { tag: heute, sek } = Fahrplan.jetzt(), frei = zeit === 2 || zeit === 3 && (sek < 8 * 3600 || sek > 18.5 * 3600) || (heute + 4) % 7 === 0 || Fahrplan.feiertag(heute); if (frei) fahrt = null;
    if (!fahrt && !frei && (sucht -= dt) < 0) { sucht = 2.5; let weit = 420; const teil = Math.floor(sek / 7200);
      for (const T of kacheln.values()) { if (!T.schlaege || !T.schlaege.length || !T.fertig || abstand(T, R.x, R.z) > weit) continue; const X = T.kx * K, Z = T.kz * K; for (const F of T.schlaege) { if (wuerfel(nummer(F), heute, teil) > .34) continue; const art = geraet(F); if (!art) continue; const r = F.R[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } x = X + x / r.length / 5; z = Z + z / r.length / 5; const d = Math.hypot(x - R.x, z - R.z); if (d > weit) continue; const B = F['bahn' + art] ??= bahnen(F, X, Z, art); if (B) { weit = d; fahrt = { ...B, art, x, z, tag, ab: wuerfel(nummer(F), 9) * B.lang }; } } } halt = 0; }
    if (fahrt && fahrt.tag !== tag) fahrt = null; if (!fahrt) { if (schlepper) schlepper.g.visible = false; if (laut && !Trecker.an) Klang.trecker(1, 0); laut = false; return; }
    const S = schlepper ||= Trecker.bauen(), P = fahrt.P, W = (sek * TEMPO + fahrt.ab - halt) % fahrt.lang, ort = w => { w = Math.max(0, Math.min(fahrt.lang - .01, w)); let a = 0, b = P.length - 1; while (b - a > 1) { const m = a + b >> 1; P[m][2] <= w ? a = m : b = m; } const f = (w - P[a][2]) / (P[b][2] - P[a][2] || 1); return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]; };
    const w = (W + fahrt.lang) % fahrt.lang, [hx, hz] = ort(w), [vx, vz] = ort((w + 2.45) % fahrt.lang), l = Math.hypot(vx - hx, vz - hz) || 1, sx = (vx - hx) / l, sz = (vz - hz) / l; const q = (R.x - hx) * sx + (R.z - hz) * sz, s = Math.abs((R.z - hz) * sx - (R.x - hx) * sz), steht = q > -1 && q < 11 && s < 3.2; if (steht) halt += dt * TEMPO;
    const g = S.g, y0 = H(hx, hz), y1 = H(hx + sx * 2.45, hz + sz * 2.45); fahrt.x = hx; fahrt.z = hz; g.visible = true; g.rotation.set(Math.atan2(y1 - y0, 2.45), -Math.atan2(sx, -sz), Math.atan2(H(hx - sz * .9, hz + sx * .9) - H(hx + sz * .9, hz - sx * .9), 1.8), 'YXZ'); g.position.set(hx + sx * .5, y0, hz + sz * .5); S.stellen(w, 0, fahrt.art === 'grubber' ? 1 : 0, fahrt.art); const weit = Math.hypot(hx - R.x, hz - R.z); laut = weit < 110; if (laut && !Trecker.an) Klang.trecker(steht ? 1 : 1.75, .55 * (1 - weit / 110) ** 2);
  }
  /** Steht hier gerade der Trecker oder ein Ballen? */
  const liegtBallen = (x, z) => { const T = kachelBei(x, z), L = T && T.dinge && T.dinge.ballen; if (L) for (let i = 0; i < L.length; i += 8) if ((L[i] - x) ** 2 + (L[i + 2] - z) ** 2 < .7) return true; return false; };
  const blockt = (x, z, r = .4) => { if (liegtBallen(x, z)) return true; if (!schlepper || !schlepper.g.visible) return false; const g = schlepper.g, a = -g.rotation.y, dx = x - g.position.x, dz = z - g.position.z, q = dx * Math.sin(a) - dz * Math.cos(a), s = Math.abs(dx * Math.cos(a) + dz * Math.sin(a)); return q > -4.2 - r && q < 2.8 + r && s < (q < -.9 ? fahrt && fahrt.art === 'grubber' ? 2.8 : 1.1 : 1.2) + r; };
  return { bild, blockt, brach, offen, arbeiten,  lesen, malen, wuchs, bauen, ballen, stellen, stand, nachfuehren, tafel, BODEN, KAL, get tag() { return tag; }, get fahrt() { return fahrt; } };
})();
