'use strict';
// Grafikkern: Qualitätsstufen, Texturen, Materialien, Himmel, Licht, Nachbearbeitung.
const FERN = matchMedia('(pointer:coarse)').matches;
const HANDY = FERN && Math.min(screen.width, screen.height) < 740; // kleiner Schirm, wenig Speicher: beim Flug weniger und kleinere Luftbilder
const STUFEN = {
  niedrig: { tex: 512, boden: 512, kaskaden: 1, karte: 1024, schattenWeit: 55, ao: 0, strahlen: 0, gras: 0, baumNah: 20, sicht: 420, punkte: 1.4, msaa: 0 },
  mittel: { tex: 512, boden: 1024, kaskaden: 2, karte: 1536, schattenWeit: 120, ao: 0, strahlen: 0, gras: .45, baumNah: 34, sicht: 600, punkte: 1.25, msaa: 2 },
  hoch: { tex: 1024, boden: 1024, kaskaden: 3, karte: 2048, schattenWeit: 210, ao: 1, strahlen: 1, gras: 1, baumNah: 55, sicht: 850, punkte: 1.5, msaa: 4 },
  ultra: { tex: 1024, boden: 1024, kaskaden: 3, karte: 4096, schattenWeit: 300, ao: 1, strahlen: 1, gras: 1.7, baumNah: 85, sicht: 1050, punkte: 2, msaa: 4 }
};
const merk = { lies: k => { try { return localStorage.getItem(k); } catch { return null; } }, setz: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
let stufe = merk.lies('radgrafik'); if (!STUFEN[stufe]) { // ohne eigene Wahl nach der Grafikkarte richten
  let karte = ''; try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); karte = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { }
  stufe = FERN ? 'niedrig' : /Intel|UHD|Iris|Vega \d|SwiftShader|llvmpipe|Basic Render/i.test(karte) && !/Arc/i.test(karte) ? 'mittel' : 'hoch';
}
const Q = { ...STUFEN[stufe] };
if (HANDY) { Q.tex = Q.boden = 512; Q.karte = Math.min(Q.karte, 1536); Q.msaa = Math.min(Q.msaa, 2); Q.sicht = Math.min(Q.sicht, 600); } // auch bei höherer Wahl: ein Telefon beendet die Seite, wenn ihr Speicher zu groß wird
if (FERN) { // Wurde das Spiel zuletzt mittendrin beendet, war der Speicher zu knapp: eine Woche lang sparsamer
  if (merk.lies('radlauf')) merk.setz('radabbruch', Date.now()); const da = an => merk.setz('radlauf', an ? 1 : ''); da(!document.hidden); document.addEventListener('visibilitychange', () => da(!document.hidden)); addEventListener('pagehide', () => da(false));
  if (Date.now() - merk.lies('radabbruch') < 6048e5) for (const [k, v] of Object.entries({ sicht: 330, punkte: 1.1, karte: 1024, msaa: 0, boden: 512 })) Q[k] = Math.min(Q[k], v);
}

const holen = async n => { const r = await fetch('daten/' + n); if (!r.ok) throw Error(n + ' ' + r.status); return r.json(); };
const fortschritt = { alle: 0, da: 0 };
const zaehlen = p => { fortschritt.alle++; return p.then(v => { fortschritt.da++; return v; }); };
const json = u => zaehlen(fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); }));
const foto = u => zaehlen(new Promise((ja, nein) => { const b = new Image(); b.onload = () => ja(b); b.onerror = () => nein(Error(u)); b.src = u; }));
const handybild = n => foto('bilder/' + (HANDY ? 'klein/' : '') + n); // halb so große Fassung für Telefone (3b_handybilder.py)
/** Nach dem Hochladen zur Grafikkarte braucht niemand mehr das Bild im Arbeitsspeicher */
function einmal(t) { t.onUpdate = () => { const { width, height } = t.image; t.image = { width, height }; t.onUpdate = null; }; return t; }
/** Auf Handy und Tablet auch die Netzdaten; nur für Netze, die später niemand mehr liest oder ändert */
function sparsam(g) { if (!FERN) return; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) a?.onUpload(function () { this.array = null; }); }
function zufall(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function leinwand(w, h, f, lesen) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (f) f(c.getContext('2d', lesen ? { willReadFrequently: true } : undefined), w, h); return c; }
function auspacken(s, Typ) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Typ(u.buffer); }

const szene = new THREE.Scene();
const bild = new THREE.WebGLRenderer({ canvas: document.getElementById('bild'), antialias: false, powerPreference: 'high-performance' });
bild.outputColorSpace = THREE.LinearSRGBColorSpace; bild.toneMapping = THREE.NoToneMapping; bild.info.autoReset = false;
bild.shadowMap.enabled = true; bild.shadowMap.type = THREE.PCFSoftShadowMap;
const kam = new THREE.PerspectiveCamera(60, 1, .22, 40000);
const csm = new THREE.CSM({ camera: kam, parent: szene, cascades: Q.kaskaden, maxFar: Q.schattenWeit, mode: 'practical', shadowMapSize: Q.karte, lightDirection: new THREE.Vector3(-.5, -.7, -.4).normalize(), lightIntensity: 3, lightNear: 1, lightFar: 900, lightMargin: 260, shadowBias: -.00012 });
csm.fade = Q.kaskaden > 1; csm.lights.forEach((l, i) => { l.shadow.normalBias = .025 + i * .07; });

// ---------- Gemeinsame Uniforms
const LAMPEN = 12;
const U = {
  uDunst: { value: new THREE.Vector4(0, 0, .15, 0) }, // Bodennebel: Dichte, Höhe der Talsohle, 1/Dicke (wetter.js)
  uFern: { value: 1 }, // wie weit man durch den Dunst sieht: 1 klar, 0 gar nicht (horizont.js)
  uFlut: { value: 0 }, // Flutlicht auf Sportplätzen (sport.js)
  uZeit: { value: 0 }, uJahr: { value: new THREE.Vector4() }, uNass: { value: 0 }, // uJahr: Herbst, kahl, frisch, Schnee (jahreszeit.js)
  uNacht: { value: 0 }, uWolken: { value: .8 }, uFa: { value: null }, uNr: { value: null },
  uSonne: { value: new THREE.Vector3(0, 1, 0) }, uNebel: { value: new THREE.Vector4(1, 1, 1, .001) }, uHof: { value: new THREE.Color() }, uRaumlicht: { value: 1 },
  uLampen: { value: Array.from({ length: LAMPEN }, () => new THREE.Vector4()) }, uSchein: { value: new THREE.Vector4() }, uScheinR: { value: new THREE.Vector3(0, 0, -1) }, uRad: { value: new THREE.Vector3() }, uBaumNah: { value: Q.baumNah }
};
const EBENEN = ['rasen', 'wald', 'pfad', 'schotter', 'asphalt', 'asphalt_alt', 'gehweg', 'kopfstein', 'verbund', 'putz', 'ziegel', 'klinker', 'dach', 'flachdach', 'beton', 'acker', 'hecke', 'rinde'];
const E = Object.fromEntries(EBENEN.map((n, i) => [n, i]));

const GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uFa,uNr; uniform vec4 uJahr,uDunst; uniform float uZeit,uNass,uNacht,uWolken,uRaumlicht,uFern; uniform vec3 uSonne,uHof,uScheinR,uRad; uniform vec4 uNebel,uSchein; uniform vec4 uLampen[${LAMPEN}];
varying vec3 vWelt,vWN; float gSonne=1.; float gGlanz=.04; float gRaum=1.;float gF90=1.;float gSchnee=1.;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return rausch(p)*.5+rausch(p*2.03+7.1)*.27+rausch(p*4.1+3.7)*.15+rausch(p*8.3+1.3)*.08;}
struct Stoff{vec3 f;vec2 n;float r;};
Stoff stoffG(float e,vec2 uv,vec2 dx,vec2 dy){Stoff s;s.f=textureGrad(uFa,vec3(uv,e),dx,dy).rgb;vec3 q=textureGrad(uNr,vec3(uv,e),dx,dy).rgb;s.n=q.xy*2.-1.;s.r=q.z;return s;}
Stoff mische(Stoff a,Stoff b,float k){a.f=mix(a.f,b.f,k);a.n=mix(a.n,b.n,k);a.r=mix(a.r,b.r,k);return a;}
const mat2 DR=mat2(.8,.6,-.6,.8);
// Zwei gegeneinander gedrehte Lagen, damit sich keine Kachel sichtbar wiederholt
Stoff stoff2(float e,vec2 uv,vec2 dx,vec2 dy){float k=smoothstep(.38,.62,rausch(uv*.31+e*3.));Stoff a=stoffG(e,uv,dx,dy);if(k<.01)return a;Stoff b=stoffG(e,DR*uv*.87+.37,DR*dx*.87,DR*dy*.87);b.n=b.n*DR;return mische(a,b,k);}
float mass(float e){return e<.5?2.3:e<1.5?3.2:e<2.5?2.4:e<3.5?1.9:e<4.5?2.6:e<5.5?4.2:e<6.5?2.2:e<7.5?1.7:e<8.5?1.6:e<9.5?3.2:e<10.5?1.35:e<11.5?1.3:e<12.5?3.4:e<13.5?2.4:e<14.5?3.:e<15.5?4.:e<16.5?1.5:1.2;}
// Schnee bleibt auf allem liegen, was nach oben zeigt; gSchnee: wie viel davon das Material behält
void schnee(inout vec3 c,inout float ra,inout float me,inout vec3 n){float s=uJahr.w*gSchnee;if(s<.01)return;vec3 g=normalize(vWN);float r=rausch(vWelt.xz*1.3),k=s*smoothstep(.34,.62,n.y*.45+g.y*.55+(r-.5)*.22);k*=smoothstep(0.,.35,s+(fbm(vWelt.xz*.6)-.5)*.5*(1.-s));c=mix(c,vec3(.545,.60,.68)*(.90+.10*rausch(vWelt.xz*.45)+.07*r),k);ra=mix(ra,.86,k);me*=1.-k;n=normalize(mix(n,g,k*.72));}
float wolken(vec2 p){return mix(1.,.22+.78*smoothstep(.40,.56,fbm(p*.0021+uZeit*vec2(.0035,.0014))),uWolken);}
vec3 nachtlicht(vec3 f,vec3 n,vec3 v,float ra,float gl){vec3 s=vec3(0.);vec3 r=reflect(-v,n);
 for(int i=0;i<${LAMPEN};i++){vec4 L=uLampen[i];if(L.w<=0.)continue;vec3 d=L.xyz-vWelt;float q=dot(d,d);d*=inversesqrt(q);float k=smoothstep(.08,.75,d.y)*L.w/(q+3.);s+=vec3(1.,.70,.40)*k*(f*max(dot(n,d),0.)+pow(max(dot(r,d),0.),mix(500.,6.,sqrt(ra)))*mix(3.,.04,sqrt(ra))*(gl*4.+.1));}
 if(uSchein.w>0.){vec3 d=uSchein.xyz-vWelt;float q=dot(d,d);d*=inversesqrt(q);float k=smoothstep(.86,.975,dot(-d,uScheinR))*uSchein.w/(q*.22+2.5);s+=vec3(1.,.93,.80)*k*f*(max(dot(n,d),0.)*.7+.3);}
 return s*uNacht;}
// Dunst: nimmt in der Ferne langsamer zu (uFern), sonst wäre hinter vier Kilometern nichts mehr zu sehen
vec3 nebel(vec3 c){vec3 z=vWelt-cameraPosition;float d=length(z);vec3 r=z/d;float q=pow(d*uNebel.w,1.35),f=1.-exp(-q/pow(1.+q*uFern,.78));f*=mix(1.,.55,smoothstep(0.,.35,r.y));if(uDunst.x>0.){float a=max((cameraPosition.y-uDunst.y)*uDunst.z,-1.),b=max((vWelt.y-uDunst.y)*uDunst.z,-1.),k=b-a,m=abs(k)>.01?(exp(-a)-exp(-b))/k:exp(-a);f=1.-(1.-f)*exp(-uDunst.x*d*m*(.45+1.1*rausch(vWelt.xz*.011+uZeit*vec2(.011,.005))));}return mix(c,uNebel.rgb+uHof*pow(max(dot(r,uSonne),0.),7.),f);}
`;
// In die Lichtschleife eingreifen: Wolkenschatten auf die Sonne, durchscheinendes Laub
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gSonne;');
const LAUBLICHT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) * .62 + .38 ) + pow( saturate( dot( -geometryViewDir, directLight.direction ) ), 3. ) * .32;').replace('reflectedLight.directSpecular += irradiance * BRDF_GGX', 'reflectedLight.directSpecular += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_GGX');
if (!LAUBLICHT.includes('* .62') || !LAUBLICHT.includes('directSpecular += saturate')) console.error('Laublicht passt nicht zur three-Fassung');

/** Standardmaterial mit Kaskadenschatten, Nebel, Nachtlicht. flick(shader) kann weiter eingreifen. */
function pbr(o, flick, art = '', laub = false) {
  const m = new THREE.MeshStandardMaterial(o); csm.setupMaterial(m); const grund = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    grund(s); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt,vWN;uniform float uZeit;')
      .replace('#include <fog_vertex>', `vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
      wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
      #endif
      vWelt=(modelMatrix*wp_).xyz;vWN=normalize(mat3(modelMatrix)*wn_);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <lights_fragment_begin>', 'gSonne=wolken(vWelt.xz);\n#include <lights_fragment_begin>')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gRaum;reflectedLight.indirectSpecular*=mix(gRaum,1.,.3)*mix(1.,.30,step(.9,uNacht));')
      .replace('#include <opaque_fragment>', 'if(uNacht>.01)outgoingLight+=nachtlicht(diffuseColor.rgb,inverseTransformDirection(normal,viewMatrix),normalize(cameraPosition-vWelt),roughnessFactor,gGlanz);\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=nebel(gl_FragColor.rgb);');
    if (laub) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', LAUBLICHT);
    flick && flick(s);
  };
  m.customProgramCacheKey = () => 'rad' + art + laub; return m;
}
const EIGEN = { // Stellen, an denen eigene Oberflächen eingesetzt werden
  farbe: '#include <map_fragment>', rau: '#include <roughnessmap_fragment>', metall: '#include <metalnessmap_fragment>', normale: '#include <normal_fragment_maps>', leucht: '#include <emissivemap_fragment>', licht: '#include <lights_physical_fragment>'
};
const einsetzen = (s, code, kopf = '') => {
  s.fragmentShader = s.fragmentShader.replace('void main() {', kopf + '\nvoid main() {').replace(EIGEN.farbe, code + '\nschnee(alb,ra,me,nW);diffuseColor.rgb=alb;').replace('#include <color_fragment>', '').replace(EIGEN.rau, 'float roughnessFactor=clamp(ra,.03,1.);').replace(EIGEN.metall, 'float metalnessFactor=me;')
    .replace(EIGEN.normale, 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);').replace(EIGEN.leucht, 'totalEmissiveRadiance+=em;').replace(EIGEN.licht, '#include <lights_physical_fragment>\nmaterial.specularColor=mix(vec3(gGlanz),diffuseColor.rgb,metalnessFactor);material.specularF90=mix(min(gF90,.06+.94*smoothstep(.9,.35,roughnessFactor)),1.,metalnessFactor);');
};
const ACHSEN = 'vec3 N=normalize(vWN),T=abs(N.y)>.998?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N)),B=cross(N,T);vec3 V=normalize(cameraPosition-vWelt);float ent=distance(cameraPosition,vWelt);vec3 alb=vec3(.5),em=vec3(0.),nW=N;float ra=.8,me=0.;';
const NASS = 'float pf=uNass*smoothstep(.95,.999,N.y)*smoothstep(.575,.625,fbm(vWelt.xz*.21)+PFUETZE+(rausch(vWelt.xz*2.3)-.5)*.05);alb*=1.-uNass*.42*POROES;ra=mix(ra,mix(ra*.55,.03,pf),uNass);nt*=1.-pf*.97;';
const nass = (pf, po) => NASS.replace('PFUETZE', pf).replace('POROES', po);

// ---------- Boden
function bodenMaterial(t1, t2, golf = false) {
  const m = pbr({}, s => {
    s.uniforms.uS1 = { value: t1 }; s.uniforms.uS2 = { value: t2 }; s.uniforms.uFeld = Felder.tafel;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;' + (golf ? 'attribute vec2 golf;varying vec2 vGolf;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=uv;' + (golf ? 'vGolf=golf;' : ''));
    einsetzen(s, ACHSEN + `
    vec2 x=vWelt.xz*vec2(1.,-1.),dx=dFdx(x),dy=dFdy(x);vec3 a1=texture2D(uS1,vG).rgb,a2=texture2D(uS2,vG).rgb;
    float r1=rausch(vWelt.xz*1.7),r2=fbm(vWelt.xz*.045),r3=rausch(vWelt.xz*.35);
    float wald=smoothstep(.3,.7,a1.r+(r1-.5)*.7),pfl=smoothstep(.38,.62,a1.g),was=smoothstep(.40,.60,a1.b+(r3-.5)*.12),ack=smoothstep(.3,.7,a2.r+(r1-.5)*.4),sand=smoothstep(.3,.7,a2.g+(r1-.5)*.5),asp=smoothstep(.36,.64,a2.b);float hang=was*(1.-smoothstep(.945,.985,N.y+(r1-.5)*.02));was-=hang;   // steiles Ufer: Steinböschung statt Wasser am Hang
    Stoff g=stoff2(0.,x/2.3,dx/2.3,dy/2.3);
    g.f=mix(g.f,vec3(dot(g.f,vec3(.3,.6,.1))),.16)*mix(vec3(.74,.66,.80),vec3(1.22,.92,1.05),r2)*mix(.84,1.12,r3);g.f=mix(g.f,g.f*vec3(1.35,1.08,.75),smoothstep(.58,.8,fbm(vWelt.xz*.13+9.))*.55);
    ${golf ? `{float k=(r1-.5)*.5,fw=smoothstep(-.35,.35,vGolf.x+k),gn=smoothstep(-.2,.2,vGolf.y+k*.4),kr=smoothstep(-1.7,-1.4,vGolf.y+k*.5)*(1.-gn),st=sin(dot(vWelt.xz,vec2(.83,.56))*.62),l=dot(g.f,vec3(.3,.6,.1));   // Golf: Bahnen in Mähstreifen, um das Grün ein Kragen
      g.f=mix(g.f,mix(g.f,vec3(.66,1.12,.40)*l,.75)*(.98+.13*smoothstep(-.25,.25,st)),max(fw,kr));g.f=mix(g.f,vec3(.068,.122,.038)*(.93+.14*r2+.07*smoothstep(-.2,.2,sin(dot(vWelt.xz,vec2(-.56,.83))*3.1))),gn*.92);g.n*=1.-.75*gn-.25*fw;}` : ''}
    ${Felder.BODEN}
    if(wald>.01){Stoff s=stoff2(1.,x/3.2,dx/3.2,dy/3.2);s.f*=mix(vec3(.42,.50,.44),vec3(.72,.76,.72),r3);g=mische(g,s,wald);}
    if(sand>.01)g=mische(g,stoff2(2.,x/2.4,dx/2.4,dy/2.4),sand);${golf ? 'g.f=mix(g.f,g.f*vec3(1.40,1.48,1.62),sand);' : ''}
    if(asp>.01){Stoff s=stoff2(4.,x/2.6,dx/2.6,dy/2.6);s.f*=mix(.85,1.3,r2)*mix(.94,1.05,r3);g=mische(g,s,asp);}
    if(pfl>.01){Stoff s=stoffG(8.,x/1.6,dx/1.6,dy/1.6);s.f*=mix(.82,1.12,r3)*mix(.9,1.1,r2);s.f=mix(vec3(dot(s.f,vec3(.35,.5,.15)))*vec3(.80,.81,.83),s.f,smoothstep(.78,.92,a1.g/max(pfl,.01)));g=mische(g,s,pfl);}
    if(hang>.01){Stoff s=stoffG(5.,x/2.1,dx/2.1,dy/2.1);s.f=vec3(dot(s.f,vec3(.35,.5,.15)))*mix(vec3(.62,.60,.55),vec3(.92,.90,.84),r3);g=mische(g,s,hang);}
    if(uJahr.x+uJahr.y+uJahr.z>.01){float gr=(1.-wald)*(1.-ack)*(1.-sand)*(1.-asp)*(1.-pfl),lb=max(uJahr.x,uJahr.y*.75),bl=smoothstep(.62,.80,rausch(vWelt.xz*5.7)*.6+rausch(vWelt.xz*11.3+5.)*.4)*lb;vec3 lf=mix(vec3(.30,.13,.035),vec3(.38,.24,.06),rausch(vWelt.xz*7.1+2.));
      g.f=mix(g.f,g.f*mix(vec3(1.),vec3(1.10,.92,.80),uJahr.y),gr);g.f=mix(g.f,g.f*vec3(.92,1.12,.80),gr*uJahr.z*.8);g.f=mix(g.f,g.f*mix(vec3(1.6,1.10,.70),vec3(1.15,.95,.78),uJahr.y)+lf*mix(.07,.03,uJahr.y),wald*lb);lf=mix(lf,vec3(dot(lf,vec3(.4,.5,.1)))*vec3(1.05,.86,.66),uJahr.y*.75);g.f=mix(g.f,lf,bl*(wald*.42+gr*.26*smoothstep(.50,.72,r2)));}
    gSchnee=(1.-smoothstep(.02,.25,was))*mix(1.,.72,max(asp,pfl)*smoothstep(.35,.65,r3));alb=g.f;float hart=max(asp,pfl);ra=max(g.r,mix(.92,.66,hart));vec2 nt=g.n;
    ${nass('-.06-.4*(1.-hart)', '1.')}
    nt*=1.-smoothstep(40.,220.,ent)*.7;
    if(was>.01){float d=max(ent,1.),gl=clamp(11./d,.03,1.);vec2 w=vec2(0.);
      for(int i=0;i<4;i++){float f=.55*pow(1.9,float(i)),am=1./f;vec2 di=vec2(sin(float(i)*2.4),cos(float(i)*2.4)),q=vWelt.xz*f+di*uZeit*(.5+.25*float(i));float e=.12;float c=rausch(q);w+=vec2(rausch(q+vec2(e,0.))-c,rausch(q+vec2(0.,e))-c)/e*am*f*.055;}
      vec3 wf=mix(vec3(.020,.034,.026),vec3(.045,.055,.035),smoothstep(.62,.40,a1.b));alb=mix(alb,wf,was);ra=mix(ra,.045+.12*(1.-gl),was);nt=mix(nt,w*mix(.35,1.,gl)*vec2(1.,-1.),was);}
    gGlanz=mix(.018,.03,max(was,pf));gF90=mix(mix(.04,.5,uNass),1.,max(was,pf));
    nW=normalize(N+vec3(nt.x,0.,-nt.y)*mix(1.,.9,was));`, 'varying vec2 vG;uniform sampler2D uS1,uS2;uniform highp sampler2D uFeld;' + (golf ? 'varying vec2 vGolf;' : ''));
  }, golf ? 'bodengolf' : 'boden'); m.weg = () => { csm.shaders.delete(m); t1.dispose(); t2.dispose(); m.dispose(); }; return m;
}

// ---------- Straßen: uv = (quer, längs) in Metern, art = (Ebene, Typ, halbe Breite, Zufall)
// Typ: 0 Weltkoordinaten, 1 Fahrbahn, 2 Farbe, 3 Bordstein, 4 Stahl, 5 am Verlauf ausgerichtet, 6 Schwellen im Schotter
const strassenCode = ACHSEN + `
  float eb=floor(vArt.x+.5),mm=mass(eb);int typ=int(vArt.y+.5);vec2 x=typ==5?vU:vWelt.xz*vec2(1.,-1.);vec2 dx=dFdx(x)/mm,dy=dFdy(x)/mm;x/=mm;
  float zw=floor(vArt.w*64.+.5)/64.;Stoff g;if(eb>5.5&&eb<8.5)g=stoffG(eb,x,dx,dy);else g=stoff2(eb,x,dx,dy);float r1=fbm(vWelt.xz*.16),r2=rausch(vWelt.xz*2.1),r3=rausch(vWelt.xz*.6+4.);if(eb==6.)g.f*=vec3(.92,1.,1.1);else if(eb==8.)g.f*=vec3(.9,1.,1.17);else if(eb==5.)g.f=mix(g.f,vec3(dot(g.f,vec3(.3,.5,.2)))*vec3(.99,1.,1.02),.8);alb=g.f*vColor;ra=max(g.r,.66);vec2 nt=g.n;float aq=abs(vU.x);vec3 Tq=normalize(vec3(vQ.x,0.,vQ.y)+1e-5);
  if(typ==1||typ==2){
    float alt=smoothstep(.52,.62,fbm(vWelt.xz*.055+31.));if(alt>.01&&eb<4.5){vec2 y=vWelt.xz*vec2(1.,-1.);Stoff s=stoffG(5.,y/4.2,dFdx(y)/4.2,dFdy(y)/4.2);s.f=mix(s.f,vec3(dot(s.f,vec3(.3,.5,.2)))*vec3(.99,1.,1.02),.8)*vColor;alt*=.55;alb=mix(alb,s.f*1.02,alt);nt=mix(nt,s.n,alt);ra=mix(ra,s.r,alt);}
    alb*=mix(.80,1.16,r1);
    if(vArt.z>2.){float sp=smoothstep(.55,.0,abs(abs(aq-vArt.z*.5)-.72))*vQ.z;alb*=1.-.13*sp;ra-=.10*sp;}
    float ra2=smoothstep(.55,.0,vArt.z-aq)*vQ.z;alb*=1.-.28*ra2*(.5+.5*r3);
    if(typ==1&&vArt.z>2.2&&vArt.w<.75){float ri=smoothstep(.30,.29,vArt.z-aq)*smoothstep(.5,.9,vQ.z);float fu=smoothstep(.015,.0,abs(vArt.z-aq-.30))+smoothstep(.012,.0,abs(fract(vU.y/.5)-.5)*.5-.238)*ri*step(ent,45.);alb=mix(alb,vec3(.19,.185,.175)*(.8+.35*r2),ri*.8);alb*=1.-.5*clamp(fu,0.,1.)*vQ.z;}
    if(typ==2){float ab=smoothstep(.30,.55,r2*.55+g.r*.25+r3*.35+(1.-ra2)*.0);alb=mix(alb,vec3(.68,.68,.66)*vColor*(.88+.2*r2),.35+.6*ab);ra=mix(ra,.55,.7);nt*=.5;}
  }else if(typ==3){float q=aq-vArt.z+.14;alb=vec3(.34,.33,.315)*(.75+.4*r2)*mix(.9,1.1,hash(vec2(floor(vU.y),zw)));alb*=1.-.55*smoothstep(.018,.0,abs(fract(vU.y)-.5)-.488+.0);alb*=mix(.55,1.,smoothstep(0.,.05,q));nt*=.6;nW=normalize(N-Tq*sign(vU.x)*.9*smoothstep(.09,.0,q));ra=.75;N=nW;}
  else if(typ==4){alb=vec3(.42,.40,.38);me=.9;ra=.28+.2*r2;}
  else if(typ==6){float k=fract(vU.y/.62);float sw=smoothstep(.30,.27,abs(k-.5))*smoothstep(1.32,1.28,aq);alb=mix(alb*(.75+.4*r3),vec3(.17,.16,.15)*(.8+.3*r2),sw);if(aq<.95)alb*=vec3(.92,.80,.70);nt*=1.-sw*.8;}
  else{alb*=mix(.80,1.14,r1)*mix(.93,1.06,r3);if(typ==5&&vArt.z>0.){alb*=1.-.25*smoothstep(.35,.0,vArt.z-aq)*vQ.z;float fl=smoothstep(.62,.66,rausch(vWelt.xz*5.3))*smoothstep(.6,.75,rausch(vWelt.xz*.9+8.));alb*=1.-.13*fl;}}
  ${nass('.02-.10*step(4.5,float(typ))', '1.')}
  nt*=1.-smoothstep(30.,160.,ent)*.8;
  if(uJahr.w>.01){float q=vArt.z-aq,spur=smoothstep(.62,.12,abs(abs(aq-vArt.z*.5)-.72))*step(2.,vArt.z);gSchnee=typ==4?0.:typ==1||typ==2?clamp(.42-spur*.55+smoothstep(.55,.1,q)*.55+(r3-.5)*.5,.0,.9)*(vArt.z>3.2?.62:1.):typ==5?clamp(.80-smoothstep(.2,.9,q)*.35*r1-(r3-.5)*.3,.25,.9):typ==0?clamp(.52+(r1-.5)*.5+(r3-.5)*.5,.2,.85):.85;alb*=mix(1.,.72,uJahr.w*(1.-gSchnee));}
  gF90=typ==4?1.:mix(mix(.12,.6,uNass),1.,pf);gGlanz=mix(.03,.04,uNass);
  vec3 Lq=vec3(Tq.z,0.,-Tq.x);nW=normalize(N+(typ==5?Tq*nt.x+Lq*-nt.y*-1.:vec3(nt.x,0.,-nt.y))*.85);`;
const strassenKopf = 'varying vec4 vArt;varying vec2 vU;varying vec3 vQ,vColor;';
function strassenMaterial(o, art) {
  return pbr(o, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 art;attribute vec3 farbe,quer;attribute vec2 uvm;varying vec4 vArt;varying vec2 vU;varying vec3 vQ,vColor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArt=art;vU=uvm;vQ=quer;vColor=farbe;');
    einsetzen(s, strassenCode, strassenKopf);
  }, art);
}
const wegMat = strassenMaterial({ depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, 'weg');
const deckMat = strassenMaterial({ side: THREE.DoubleSide }, 'deck');

// ---------- Häuser: art = (Ebene, Typ, Türfeld, Schalter), wand = (Länge, Höhe, Stockhöhe, Zufall)
// Typ: 0 schlicht, 1 Fassade, 2 Ladenzeile unten, 3 Dach, 4 Halle, 5 Glas, 6 Hecke, 7 Metall
const HAUSKOPF = 'varying vec4 vArt,vWand;varying vec2 vU;varying vec3 vColor;' + `
vec3 zimmer(vec2 p,vec3 d,vec2 g,float z,out float tiefe){ // Blick in einen Raum hinter dem Fenster
  vec3 r=vec3(d.xy,max(d.z,.05));float tx=((r.x>0.?g.x:-g.x)-p.x)/(abs(r.x)<1e-4?1e-4:r.x),ty=((r.y>0.?g.y:0.)-p.y)/(abs(r.y)<1e-4?1e-4:r.y),tz=3.4/r.z,t=min(min(tx,ty),tz);vec3 q=vec3(p,0.)+r*t;tiefe=q.z;
  vec3 w=mix(vec3(.62,.56,.47),vec3(.55,.58,.60),fract(z*7.7));w=mix(w,vec3(.60,.44,.34),step(.8,fract(z*3.1)));
  vec3 c=t==ty?(r.y>0.?vec3(.75):vec3(.28,.19,.12)):w;
  if(t==tz){vec2 s=fract(q.xy*vec2(.9,1.)+z*9.);if(s.x>.25&&s.x<.8&&q.y<1.9*step(.4,fract(z*5.))+.75)c=mix(c,vec3(.22,.15,.10)+.35*hash2(floor(q.xy*3.)+z).xyx,.8);}
  return c*mix(1.,.45,clamp(q.z/3.4,0.,1.));}
`;
const HAUSCODE = ACHSEN + `
  float eb=floor(vArt.x+.5),mm=mass(eb);int typ=int(vArt.y+.5);vec2 dx=dFdx(vU),dy=dFdy(vU);vec3 Vt=vec3(dot(V,T),dot(V,B),max(dot(V,N),.02));
  Stoff g;if(typ==6||eb==9.)g=stoff2(eb,vU/mm,dx/mm,dy/mm);else g=stoffG(eb,vU/mm,dx/mm,dy/mm);alb=g.f*vColor;ra=g.r;vec2 nt=g.n;float z=floor(vWand.w*997.+.5)/997.;
  float fern=1.-smoothstep(60.,170.,ent);
  if(typ==1||typ==2||typ==4){
    float len=vWand.x,h=vWand.y,sh=vWand.z;vec2 p0=vU;
    float fleck=fbm(p0*vec2(.55,.35)+z*31.),lauf=rausch(vec2(p0.x*2.3+z*50.,p0.y*.22));
    alb*=mix(.86,1.06,fleck)*mix(.93,1.03,lauf);alb*=mix(vec3(.62,.60,.55),vec3(1.),smoothstep(-.1,1.1,p0.y+fleck*.5));alb*=1.-.22*smoothstep(1.1,.0,h-p0.y);
    if(typ!=4&&p0.y<.42){alb=mix(alb,vec3(.23,.225,.22)*(.8+.4*fleck),step(.35,fract(z*13.)));nW=N;}
    float nx=max(1.,floor(len/(typ==4?4.6:mix(2.35,2.9,fract(z*3.7)))+.35)),cw=len/nx,st=floor(p0.y/sh),ns=floor(h/sh+.25),ci=floor(p0.x/cw);vec2 p=vec2(p0.x-(ci+.5)*cw,p0.y-st*sh);float zz=hash(vec2(ci+z*91.,st+z*37.));
    float fa=fract(z*7.3),fw=mix(.50,.78,step(.62,fa)),y0=.90,y1=min(2.26,sh-.38);bool tuer=typ!=4&&st==0.&&abs(ci-vArt.z)<.5,laden=typ==2&&st==0.;
    if(typ==4){fw=cw*.5-.35;y0=sh*.55;y1=sh*.86;}
    if(fa>.35&&fa<.5&&ci==floor(nx*.5)&&nx>2.&&st>0.&&typ!=4){fw=.62;y0=.06;}             // Balkontüren
    if(laden){fw=cw*.5-.16;y0=.32;y1=min(2.75,sh-.25);tuer=tuer||(ci==floor(nx*.5));}
    if(tuer){if(!laden)fw=.56;y0=.03;y1=laden?y1:2.18;}
    bool da=len>1.5&&st>=0.&&st<ns&&st*sh+y1<h-.12&&fw>.2&&cw>fw*2.+.24;
    if(vArt.w>0.&&p0.y>h-vArt.w*.62){float hoch=(st*sh+y1-h+vArt.w*.62)/vArt.w;da=da&&abs((ci+.5)*cw-len*.5)+fw+.25<len*.5*(1.-hoch);}
    if(typ!=4&&fa<.28&&st>0.){float si=smoothstep(.13,.11,p.y);alb=mix(alb,vec3(.62,.60,.56),si*.7);nt.y+=(smoothstep(.13,.10,p.y)-smoothstep(.10,.07,p.y))*1.2*fern;gRaum*=1.-.35*smoothstep(-.35,.0,p.y-sh)*fern;}
    if(da){
      vec2 di=vec2(abs(p.x)-fw,max(y0-p.y,p.y-y1));float dr=max(di.x,di.y);
      if(dr>0.){ // Wand rund ums Fenster
        if(typ!=4&&!tuer&&!laden){float ba=smoothstep(.012,.0,max(abs(p.x)-fw-.07,abs(p.y-y0+.035)-.035));alb=mix(alb,vec3(.46,.45,.43),ba);nt.y+=ba*.5*smoothstep(y0-.03,y0,p.y);
          float un=step(abs(p.x),fw+.05)*step(p.y,y0-.07);alb*=1.-un*.24*exp(-(y0-.07-p.y)*2.2)*(.5+lauf*.8);}
        if(fa>.72&&typ!=4&&!laden&&!tuer&&dr<.11){alb=mix(alb,vec3(.66,.64,.60),.85);}
        gRaum*=1.-.25*smoothstep(.10,.0,dr);
      }else{
        float tief=tuer?.22:.15;vec2 q=p-Vt.xy/Vt.z*tief*fern;gRaum*=.72;
        if(abs(q.x)>fw||q.y<y0||q.y>y1){ // Laibung
          alb*=.82;ra=.9;nt=vec2(0.);nW=abs(q.x)>fw?-T*sign(q.x):(q.y<y0?B:-B);nW=normalize(nW+N*.25);gRaum*=q.y>y1?.55:.8;N=nW;T=vec3(0.);B=vec3(0.);
        }else{
          float br=laden?.055:.075,mi=laden?(cw>3.2?abs(abs(q.x)-fw*.36):9.):(fw>.6&&!tuer?abs(q.x-(fa>.85?fw*.3:0.)):9.),ob=laden?abs(q.y-y1+.52):9.;
          float ra1=min(min(fw-abs(q.x),min(q.y-y0,y1-q.y)),min(mi,ob)+br*.45);bool holz=tuer&&!laden;
          vec3 rf=laden?vec3(.06,.065,.07):mix(vec3(.80,.80,.78),mix(vec3(.10,.10,.11),vec3(.20,.11,.06),step(.93,fract(z*23.))),step(.80,fract(z*23.)));nt=vec2(0.);
          float roll=(typ!=4&&!laden&&!tuer)?(zz<.07?1.:zz<.25?fract(zz*37.)*.75:0.):0.;roll=max(roll,(uNacht>.5&&zz>.25&&zz<.58&&!laden&&!tuer&&typ!=4)?1.:0.);
          float yr=y1-roll*(y1-y0);
          if(q.y>yr&&roll>.02){float l=mix(fract(q.y/.055),.5,smoothstep(.15,.5,length(vec2(dx.y,dy.y))/.055));alb=mix(vec3(.66,.65,.62),vec3(.52,.50,.45),step(.6,fract(z*41.)))*(.80+.2*smoothstep(0.,.35,l));nt.y=(l-.5)*.9*(1.-smoothstep(10.,35.,ent));ra=.55;gRaum*=.9;}
          else if(ra1<br){alb=rf;ra=.35;nt=vec2(0.);nt.x=fw-abs(q.x)<br?sign(q.x)*-.0:0.;}
          else if(holz&&(q.y<1.0||abs(q.x)>.26)){vec3 tf=mix(vec3(.12,.07,.04),mix(vec3(.55,.55,.53),mix(vec3(.05,.10,.07),vec3(.20,.03,.03),step(.8,fract(z*57.))),step(.55,fract(z*57.))),step(.35,fract(z*57.)));alb=tf;ra=.42;float k=max(abs(q.x)-.34,abs(q.y-.55)-.32);nt.x+=smoothstep(.03,.0,abs(k))*.5*fern;if(abs(q.x-.40)<.02&&abs(q.y-1.02)<.09){alb=vec3(.7);me=1.;ra=.25;}}
          else{ // Glas
            float t2;vec3 zi=zimmer(vec2(q.x,q.y),-Vt*vec3(1.,1.,-1.),vec2(max(cw*.5,fw+.1),sh-.15),zz,t2);bool an=laden?zz>.12:zz>(typ==4?.75:.60);
            vec3 li=mix(vec3(1.,.70,.40),vec3(1.,.88,.70),fract(zz*19.));if(fract(zz*53.)>.93)li=vec3(.55,.70,1.);if(laden)li=vec3(1.,.92,.80);
            vec3 hell=zi;float gard=(typ!=4&&!laden)?step(.35,fract(zz*11.))*smoothstep(-.02,.02,abs(q.x)-fw*mix(.35,.75,fract(zz*29.))):0.;hell=mix(hell,vec3(.80,.77,.70)*(.78+.22*sin(q.x*70.)*(1.-smoothstep(6.,22.,ent))),gard);
            if(laden&&t2>.0){vec2 f=vec2(q.x*4.2,q.y*2.4),w=floor(f),b2=abs(fract(f)-.5);float wa=step(q.y,1.65)*step(.3,hash(w+z*7.))*step(max(b2.x,b2.y),.40);vec3 wf=mix(vec3(.55,.42,.30),vec3(.35,.42,.48),hash(w+z*3.))*(.5+.8*hash(w+z*5.));wf=mix(wf,vec3(.65,.16,.10),step(.88,hash(w+z*11.)));hell=mix(hell,wf,wa*.8);hell=mix(hell,vec3(.75,.70,.62),step(abs(q.x),fw*.5)*step(q.y,1.9)*step(1.0,q.y)*step(.6,fract(z*77.)));}
            em=hell*mix(vec3(.10,.105,.11)*uRaumlicht*(laden?2.6:1.),li*(an?(laden?.42:.26):.004),step(.5,uNacht))*mix(1.,.9,uNacht);
            alb=vec3(.012);ra=.035;gGlanz=.13;nt=(hash2(vec2(ci,st)+z)-.5)*.018+(vec2(rausch(p0*1.3+z*9.),rausch(p0*1.3+z*5.+4.))-.5)*.012;gRaum=.9;
          }
        }
      }
    }else if(typ==4){float l=fract(p0.x/.33);nt.x+=(smoothstep(.1,.2,l)-smoothstep(.6,.7,l)-.4)*.5*fern;ra=.45;}
  }else if(typ==3){ // Dach: Moos, Dachfenster, Solaranlagen
    float r1=fbm(vU*.35+z*20.);alb*=mix(.72,1.12,r1);alb=mix(alb,vec3(.055,.065,.03),smoothstep(.62,.8,fbm(vU*.8+z*7.))*.55*step(.4,fract(z*5.)));
    float len=vWand.x,h=vWand.y;float cw=4.2,ci=floor(vU.x/cw);vec2 p=vec2(vU.x-(ci+.5)*cw,vU.y-h*.52);float zz=hash(vec2(ci,z*77.));
    if(vArt.w>1.5&&h>3.){vec2 r=vec2(min(vU.x,len-vU.x)-.7,min(vU.y-.7,h-vU.y-.5));if(min(r.x,r.y)>0.){vec2 k=fract(vec2(vU.x/1.03,(vU.y-.7)/1.66)),d=min(k,1.-k)*vec2(1.03,1.66);float ra1=min(d.x,d.y);float sf=1.-smoothstep(15.,45.,ent);alb=mix(vec3(.030,.034,.052),ra1<.025?vec3(.45):vec3(.010,.013,.030)*(1.+.6*step(.93,fract(vU.x/.17))+.4*step(.95,fract(vU.y/.17))),sf);ra=ra1<.025?.3:.10;gGlanz=.05;nt*=0.;}}
    else if(vArt.w>.5&&zz>.45&&h>3.&&vU.x>1.2&&vU.x<len-1.2){vec2 d=abs(p)-vec2(.39,.59);float k=max(d.x,d.y);if(k<.06){nt*=0.;if(k>-.035){alb=vec3(.07);ra=.35;}else{alb=vec3(.02);ra=.04;gGlanz=.14;em=vec3(1.,.74,.45)*.7*uNacht*step(.8,fract(zz*17.));}}}
  }else if(typ==5){alb=vColor;ra=.05;gGlanz=.16;nt*=0.;em=vec3(.9,.95,1.)*.5*uNacht;}
  else if(typ==6){float r1=fbm(vWelt.xz*.7+vWelt.y);alb*=mix(.55,1.15,r1);nt*=1.3;gRaum=smoothstep(-.3,.9,vU.y/max(vWand.y,.1))*.6+.4;ra=.75;}
  else if(typ==7){alb=vColor;ra=.42;me=.55;nt*=0.;}
  else if(typ==10||typ==12){ // Bretter: senkrecht, mit Schalter waagerecht; 12: Tür
    bool quer=vArt.w>.5;float br=quer?.145:.125;vec2 q=quer?vU.yx:vU;float i=floor(q.x/br),k=fract(q.x/br),nah=1.-smoothstep(9.,34.,ent),w=hash(vec2(i,z*61.));float ma=rausch(vec2(q.x*38.+w*90.,q.y*1.6+w*17.)),wet=fbm(vU*.7+z*23.);
    alb=vColor*mix(1.,mix(.74,1.2,w)*mix(.82,1.12,ma),.35+.65*nah)*mix(.80,1.08,wet);float fu=smoothstep(.0,.07,k)*smoothstep(1.,.93,k);alb*=mix(.86,mix(.34,1.,fu),nah);ra=.78;nt=vec2(quer?0.:(.5-fu)*sign(k-.5)*.5,quer?(.5-fu)*sign(k-.5)*.5:0.)*nah;
    if(typ==12){vec2 d=min(vU,vWand.xy-vU);if(min(d.x,vWand.y-vU.y)<.065){alb=vec3(.62,.60,.55);nt*=0.;}if(abs(vU.x-.17)<.022&&abs(vU.y-1.02)<.06){alb=vec3(.6);me=.9;ra=.3;}if(vU.y>1.25&&d.x>.24&&vWand.y-vU.y>.2){alb=vec3(.015,.018,.02);ra=.06;gGlanz=.12;nt*=0.;em=vec3(1.,.70,.38)*.3*step(.5,uNacht)*step(.8,z);}}
  }
  else if(typ==11){ // Laubenfenster mit Sprossen und Gardinen
    vec2 d=min(vU,vWand.xy-vU);float ra1=min(min(d.x,d.y),abs(vU.x-vWand.x*.5)+.022);nt*=0.;if(ra1<.05){alb=vec3(.74,.73,.70);ra=.45;}else{vec2 q=vU-Vt.xy/Vt.z*.10;float gard=step(vWand.x*.5-abs(q.x-vWand.x*.5),vWand.x*.20)+step(vWand.y-q.y,.16);alb=mix(vec3(.018),vec3(.32,.29,.25)*(.8+.2*sin(q.x*62.)),min(gard,1.)*.8);ra=.06;gGlanz=.12;em=mix(vec3(1.,.72,.40),vec3(.9,.45,.2),min(gard,1.)*.5)*.42*step(.5,uNacht)*step(.8,z);}
  }
  else if(typ==13&&vArt.w>2.5){alb=vColor;ra=.06;gGlanz=.14;nt*=0.;em=vec3(1.,.72,.42)*mix(.16,.42,hash(floor(vWelt.xz*.33)+floor(vWelt.y*.3)))*uNacht;} // Glas, nachts erleuchtet
  else if(typ==13){float st=vArt.w<1.5?1.:.8;alb*=mix(.84,1.06,fbm(vU*.5+z*9.));em=alb*(vArt.w<1.5?mix(vec3(1.5,.88,.27),vec3(1.05,.55,.15),clamp((vWelt.y-39.)/11.,0.,1.)):vec3(1.05,.90,.86))*st*uNacht;} // angestrahlter Stein, 1: gelb von unten, 2: weiß
  else if(typ==9){vec2 k=fract(vU/vWand.xy),d=min(k,1.-k)*vWand.xy;float ra1=min(d.x,d.y),sf=1.-smoothstep(15.,45.,ent);vec2 zc=abs(fract(vU/vec2(.171,.166))-.5);alb=mix(vec3(.024,.028,.044),ra1<.022?vec3(.42):vec3(.009,.012,.026)*(1.+.9*step(.46,max(zc.x,zc.y))*(1.-smoothstep(6.,18.,ent))),sf);ra=ra1<.022?.4:.09;gGlanz=.07;nt*=0.;} // Solarmodule, vWand.xy: Größe eines Moduls
  else if(typ==8){bool la=vArt.w>1.5;vec2 ab=la?vec2(.135,9.):vArt.w>.5?vec2(.12,9.):vec2(.055,.2),st=la?vec2(.09,.08):vArt.w>.5?vec2(.016,.05):vec2(.006,.009),q=vec2(abs(fract(vU.x/ab.x)-.5)*ab.x,vArt.w>.5?max(min(vU.y,vWand.y-vU.y),0.):abs(fract(vU.y/ab.y)-.5)*ab.y),fw=fwidth(vU)*.5;
    float de=max(clamp((st.x*.5-q.x)/max(fw.x,.0008)+.5,0.,1.)*min(1.,st.x/max(fw.x*2.,.0001)),clamp((st.y*.5-q.y)/max(fw.y,.0008)+.5,0.,1.)*min(1.,st.y/max(fw.y*2.,.0001)));de=max(de,smoothstep(.02,.12,fw.x/ab.x)*st.x/ab.x*1.6);
    if(de<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;alb=vColor;ra=la?.8:.45;me=la?0.:.35;nt*=0.;}
  else{alb*=mix(.82,1.06,fbm(vU*.5+z*9.));if(abs(N.y)<.5)alb*=mix(.7,1.,smoothstep(-.1,.8,vU.y));}
  if(N.y>.95){${nass('.05', '1.')}}else{alb*=1.-uNass*.22;ra=mix(ra,ra*.75,uNass);}
  if(typ==6)alb*=mix(vec3(1.),vec3(1.05,.80,.72),uJahr.y*.8);gSchnee=typ==9?.55:typ==5?.25:typ==7?.8:1.;
  nt*=1.-smoothstep(25.,140.,ent)*.85;nW=normalize(N+T*nt.x+B*nt.y);`;
const hausMat = pbr({}, s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 art,wand;attribute vec3 farbe;attribute vec2 uvm;varying vec4 vArt,vWand;varying vec2 vU;varying vec3 vColor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArt=art;vWand=wand;vU=uvm;vColor=farbe;');
  einsetzen(s, HAUSCODE, HAUSKOPF);
}, 'haus');

// Kleinteile mit Eckenfarbe; rm = (Rauheit, Metall, Leuchten)
const dingMat = pbr({ vertexColors: true }, s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rm;varying vec3 vR;varying float vRi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rm;vRi=0.;\n#ifdef USE_INSTANCING\nfloat hg=instanceMatrix[1].y;vRi=hg>1.004&&hg<1.02?0.:hg<.996&&hg>.98?1.:instanceMatrix[0].x;\n#endif');
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vR;varying float vRi;\nvoid main() {').replace(EIGEN.rau, 'float roughnessFactor=mix(vR.x,vR.x*.7,uNass);').replace(EIGEN.metall, 'float metalnessFactor=vR.y;').replace(EIGEN.leucht, `{float w=uJahr.w*smoothstep(.62,.9,normalize(vWN).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.545,.60,.68),w*(1.-step(.05,vR.z)));}float k=vR.z;if(k>1.9&&k<4.1){float ph=mod(uZeit/26.+step(.707,abs(vRi))*.5,1.);float an=k<2.5?step(.5,ph):k<3.5?step(.95,ph)+step(.44,ph)*step(ph,.5):step(ph,.44);totalEmissiveRadiance+=diffuseColor.rgb*an*mix(5.,2.2,uNacht);diffuseColor.rgb*=.12;}else totalEmissiveRadiance+=diffuseColor.rgb*k*smoothstep(.2,.5,uNacht);`);
}, 'ding');

// ---------- Himmel und Tageszeiten
const HIM = { uDunst: U.uDunst, uBild: { value: null }, uDreh: { value: 0 }, uStaerke: { value: 1 }, uBodenfarbe: { value: new THREE.Color(.12, .12, .1) }, uUmgebung: { value: 0 }, uScheibe: { value: new THREE.Color() }, uSonne: U.uSonne, uNebel: U.uNebel, uHof: U.uHof };
const kuppelMat = u => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...HIM, uUmgebung: { value: u } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}',
  fragmentShader: `varying vec3 d;uniform sampler2D uBild;uniform float uDreh,uStaerke,uUmgebung;uniform vec3 uBodenfarbe,uSonne,uScheibe,uHof;uniform vec4 uNebel,uDunst;
  void main(){vec3 r=normalize(d);float el=asin(clamp(r.y,-1.,1.))*57.29578,u=fract(atan(r.x,-r.z)/6.2831853-uDreh);vec3 c=texture2D(uBild,vec2(u,clamp(1.-(90.-el)/93.955,.002,.998))).rgb;c*=c*8.;if(uStaerke<.05)c=min(c,vec3(3.));c*=uStaerke;
  if(uUmgebung>.5){c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),.38);c=mix(c,uBodenfarbe,smoothstep(.02,-.04,r.y));}
  else{float s=max(dot(r,uSonne),0.);c+=uScheibe*(smoothstep(.99985,.99996,s)*60.+pow(s,1800.)*3.+pow(s,60.)*.06);vec3 nf=uNebel.rgb+uHof*pow(s,7.);c=mix(c,nf,smoothstep(.13,-.01,r.y)*.92);if(uDunst.x>0.)c=mix(c,nf,1.-exp(-uDunst.x*exp(-max((cameraPosition.y-uDunst.y)*uDunst.z,-1.))/(uDunst.z*max(r.y,.004))));}
  gl_FragColor=vec4(c,1.);}`
});
const himmel = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), kuppelMat(0)); himmel.renderOrder = -10; himmel.frustumCulled = false; szene.add(himmel);
const umSzene = new THREE.Scene(); umSzene.add(new THREE.Mesh(himmel.geometry, kuppelMat(1)));
const pmrem = new THREE.PMREMGenerator(bild);
const ZEITEN = [
  { n: 'Tag', b: 'tag', az: 152, hoch: 0, licht: '#ffe9c8', kraft: 17, himmel: 1.05, um: 1.35, bel: .56, nebel: [.60, .70, .86, .0006], hof: [.55, .45, .30], wolken: .75, nacht: 0, nass: 0, boden: [.26, .27, .20], raum: 1, saett: 1.08 },
  { n: 'Abend', b: 'abend', az: 262, hoch: 9.5, licht: '#ff9a4d', kraft: 10, himmel: 1.0, um: 1.35, bel: .72, nebel: [.62, .46, .40, .0013], hof: [2.2, 1.0, .35], wolken: .15, nacht: .55, nass: 0, boden: [.20, .14, .10], raum: .6, saett: 1.1 },
  { n: 'Nacht', b: 'nacht', az: 165, hoch: 34, licht: '#9db8ff', kraft: .30, himmel: .016, um: .15, bel: 2.2, nebel: [.012, .017, .028, .0016], hof: [.012, .016, .024], wolken: .3, nacht: 1, nass: 0, boden: [.05, .045, .04], raum: 0, saett: .95 },
  { n: 'Regen', b: 'regen', az: 200, hoch: 48, licht: '#dfe7f0', kraft: 1.1, himmel: .95, um: 1.0, bel: .74, nebel: [.44, .49, .55, .0024], hof: [.05, .05, .05], wolken: 0, nacht: .30, nass: 1, boden: [.13, .14, .13], raum: .8, saett: .96 }];
let zeit = 0, umgebung = null, HI = null; const himmelBilder = {};
async function tageszeit(n) {
  const nr = n % ZEITEN.length, z = Wetter.licht(nr); let hell = 1; if (!himmelBilder[z.b]) { const t = einmal(new THREE.Texture(await handybild(`himmel_${z.b}.jpg`))); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; himmelBilder[z.b] = t; }
  zeit = nr; const h = HI[z.b], ho = (z.hoch || h.sonne_hoch) / 57.29578, a = z.az / 57.29578; U.uSonne.value.set(Math.sin(a) * Math.cos(ho), Math.sin(ho), -Math.cos(a) * Math.cos(ho));
  HIM.uBild.value = himmelBilder[z.b]; for (const m of [himmel.material, umSzene.children[0].material]) { m.uniforms.uBild.value = himmelBilder[z.b]; m.uniforms.uDreh.value = (z.az - h.sonne_az) / 360; m.uniforms.uStaerke.value = z.himmel; }
  umSzene.children[0].material.uniforms.uStaerke.value = z.um; HIM.uBodenfarbe.value.setRGB(...z.boden); if (nr === 2) HIM.uBodenfarbe.value.multiplyScalar(.12); HIM.uScheibe.value.set(z.licht).multiplyScalar(nr === 3 ? 0 : nr === 2 ? .02 : 1);
  U.uNebel.value.set(...z.nebel); if (FERN || Q.sicht < 500) U.uNebel.value.w *= 1.7; U.uHof.value.setRGB(...z.hof); U.uNacht.value = z.nacht; { const w = Jahr.himmel(nr); U.uNass.value = Math.max(w.nass, z.nassDazu || 0); regen.visible = w.regen; U.uWolken.value = z.wolken * w.wolken; U.uNebel.value.w *= w.nebel; U.uFern.value = [1, .8, .8, .03][nr] / Math.max(1, w.nebel) ** 2; hell = w.hell; } U.uRaumlicht.value = z.raum;
  csm.lightDirection.copy(U.uSonne.value).negate(); csm.lights.forEach(l => { l.color.set(z.licht); l.intensity = z.kraft; l.shadow.radius = nr === 3 ? 6 : 1.6; });
  const alt = umgebung; umgebung = pmrem.fromScene(umSzene, 0, .1, 200); szene.environment = umgebung.texture; if (alt) alt.dispose();
  fin.uniforms.uBel.value = z.bel * hell; fin.uniforms.uSaett.value = z.saett; if (rad) rad.licht(z.nacht); const k = document.getElementById('b-licht'); if (k) k.textContent = Jahr.wetter ? 'Draußen' : nr === 3 && !regen.visible ? 'Schneefall' : z.n;
}

// ---------- Regen: fallende Tropfen rund um die Kamera
const regen = (() => {
  const g = new THREE.InstancedBufferGeometry(), r = zufall(9), n = FERN ? 1200 : 3200, a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uZeit: U.uZeit }, vertexShader: `attribute vec4 iR;uniform float uZeit;varying float a;void main(){vec3 b=vec3(26.,14.,26.);vec3 p=iR.xyz*b;p.y-=uZeit*(8.5+iR.w*2.5);p.x+=uZeit*1.1;p=cameraPosition+mod(p-cameraPosition,b)-b*.5;vec3 z=p-cameraPosition;float d=length(z);vec3 s=normalize(cross(z,vec3(0.,1.,0.)));p+=s*position.x*(.0018+d*.0005)+vec3(-.05,.42,0.)*position.y;a=.20*smoothstep(.6,2.,d)*(1.-smoothstep(8.,13.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.75,.80,.86,a);}' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 5; szene.add(m); return m;
})();

// ---------- Nachbearbeitung
const vollS = new THREE.Scene(), vollK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), voll = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); voll.frustumCulled = false; vollS.add(voll);
const lauf = (m, ziel) => { voll.material = m; bild.setRenderTarget(ziel); bild.render(vollS, vollK); };
const filter = (u, f, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + f, ...o });
const IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const aoM = filter({ tT: null, uPi: new THREE.Matrix4(), uP: new THREE.Matrix4(), uG: new THREE.Vector2(), uSeite: 1 }, `uniform sampler2D tT;uniform mat4 uPi,uP;uniform vec2 uG;uniform float uSeite;${IGN}
  vec3 ort(vec2 u){vec4 p=uPi*vec4(vec3(u,texture2D(tT,u).r)*2.-1.,1.);return p.xyz/p.w;}
  void main(){vec2 v=(floor(v/uG)+.5)*uG;float z=texture2D(tT,v).r;if(z>=1.){gl_FragColor=vec4(1.,6000.,0.,1.);return;}vec3 p=ort(v),r=ort(v+vec2(uG.x,0.))-p,l=p-ort(v-vec2(uG.x,0.)),o=ort(v+vec2(0.,uG.y))-p,u=p-ort(v-vec2(0.,uG.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(o.z)<abs(u.z)?o:u));float R=1.25,ra=min(R*uP[1][1]*.5/-p.z,.22),ph=ign(gl_FragCoord.xy)*6.2832,s=0.;
  for(int i=0;i<14;i++){float a=(float(i)+.5)/14.,w=ph+float(i)*2.39996;vec3 q=ort(v+vec2(cos(w)/uSeite,sin(w))*ra*a)-p;float vv=dot(q,q),vn=dot(q,n)-.015-.0025*-p.z,f=max(R*R-vv,0.);s+=f*f*f*max(vn/(vv+.02),0.);}
  float A=max(0.,1.-s*5.*1.5/(pow(R,6.)*14.));gl_FragColor=vec4(mix(A,1.,smoothstep(60.,130.,-p.z)),-p.z,0.,1.);}`);
const aoB = filter({ tA: null, uG: new THREE.Vector2() }, `uniform sampler2D tA;uniform vec2 uG;void main(){vec2 c=texture2D(tA,v).rg;float s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=texture2D(tA,v+(vec2(i,j)+.5)*uG).rg;float k=exp(-abs(q.g-c.g)/(.03*c.g+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/max(w,.001),c.g,0.,1.);}`);
const runterM = filter({ t: null, uG: new THREE.Vector2(), uErst: 0 }, `uniform sampler2D t;uniform vec2 uG;uniform float uErst;vec3 h(vec2 o){vec3 c=min(texture2D(t,v+o*uG).rgb,vec3(60.));return uErst>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}
  void main(){vec3 c=h(vec2(0.))*.125+(h(vec2(-2,2))+h(vec2(2,2))+h(vec2(-2,-2))+h(vec2(2,-2)))*.03125+(h(vec2(0,2))+h(vec2(-2,0))+h(vec2(2,0))+h(vec2(0,-2)))*.0625+(h(vec2(-1,1))+h(vec2(1,1))+h(vec2(-1,-1))+h(vec2(1,-1)))*.125;gl_FragColor=vec4(c,1.);}`);
const hochM = filter({ t: null, uG: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 uG;vec3 h(float x,float y){return texture2D(t,v+vec2(x,y)*uG).rgb;}void main(){gl_FragColor=vec4((h(0.,0.)*4.+(h(1.,0.)+h(-1.,0.)+h(0.,1.)+h(0.,-1.))*2.+h(1.,1.)+h(-1.,1.)+h(1.,-1.)+h(-1.,-1.))/16.*.85,1.);}`, { blending: THREE.AdditiveBlending, transparent: true });
const strahlM = filter({ t: null, tT: null, uO: new THREE.Vector2() }, `uniform sampler2D t,tT;uniform vec2 uO;${IGN}void main(){vec2 d=(uO-v)/28.*.85;vec2 p=v+d*ign(gl_FragCoord.xy);vec3 s=vec3(0.);float w=1.;for(int i=0;i<28;i++){vec2 q=clamp(p,.001,.999);vec2 e=(q-uO)*vec2(1.6,1.);s+=min(max(texture2D(t,q).rgb-1.2,0.),vec3(5.))*step(1.,texture2D(tT,q).r)*w*exp(-dot(e,e)*9.);w*=.955;p+=d;}gl_FragColor=vec4(s/18.,1.);}`);
const fin = filter({ t: null, tT: null, tA: null, tB: null, tS: null, uG: new THREE.Vector2(), uBel: .4, uSaett: 1, uAo: 0, uStr: 0, uTempo: 0, uFarbe: new THREE.Color(), uZeit: 0, uScharf: .22 }, `uniform sampler2D t,tA,tB,tS,tT;uniform vec2 uG;uniform float uBel,uSaett,uAo,uStr,uTempo,uZeit,uScharf;uniform vec3 uFarbe;${IGN}
  vec3 film(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 m=v-.5;float rr=dot(m,m);vec3 c=texture2D(t,v).rgb;
  vec3 n=texture2D(t,v+vec2(uG.x,0.)).rgb+texture2D(t,v-vec2(uG.x,0.)).rgb+texture2D(t,v+vec2(0.,uG.y)).rgb+texture2D(t,v-vec2(0.,uG.y)).rgb;vec3 sc=c+(c-n*.25)*uScharf*4./(1.+4.*abs(c-n*.25)*uBel);c=max(mix(c,sc,.6),0.);
  if(uTempo>.01){vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,v-m*rr*uTempo*.032*float(i)).rgb;c=mix(c,s/6.,smoothstep(.10,.32,rr));}
  if(uAo>.5&&texture2D(tT,v).r<1.){float a=texture2D(tA,v).r;c*=mix(vec3(a),vec3(1.),clamp(dot(c,vec3(.33))*uBel*.55,0.,.55));}
  c=mix(c,texture2D(tB,v).rgb,.055);c+=texture2D(tS,v).rgb*uFarbe*uStr;c*=uBel*(1.-rr*.62);c=film(c*1.55);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSaett);c=mix(c*vec3(.96,.99,1.05),c*vec3(1.035,1.0,.965),smoothstep(.05,.75,l));
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));gl_FragColor=vec4(c+(ign(gl_FragCoord.xy+fract(uZeit)*61.)-.5)*.013,1.);}`);
let Z = null, schaerfe = Math.min(devicePixelRatio, Q.punkte);
function groesse() {
  bild.setPixelRatio(schaerfe); bild.setSize(innerWidth, innerHeight, false); kam.aspect = innerWidth / innerHeight; kam.fov = innerWidth < innerHeight ? 74 : 60; kam.updateProjectionMatrix(); csm.updateFrustums();
  if (Z) for (const r of [Z.haupt, Z.ao, Z.ao2, Z.strahl, ...Z.mip]) r.dispose();
  const W = bild.domElement.width, H = bild.domElement.height, hf = { type: THREE.HalfFloatType, depthBuffer: false }, R = (n, o = hf) => new THREE.WebGLRenderTarget(Math.max(1, W >> n), Math.max(1, H >> n), o);
  const tiefe = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); Z = { W, H, haupt: R(0, { type: THREE.HalfFloatType, samples: Q.msaa, depthTexture: tiefe }), ao: R(1), ao2: R(1), strahl: R(2), mip: [1, 2, 3, 4, 5, 6].map(i => R(i)) };
}
const sp = new THREE.Vector3(), blickR = new THREE.Vector3(); let takt3 = 0;
function zeichnen(tempo = 0) {
  bild.info.reset(); kam.updateMatrixWorld(); csm.update(); takt3++;
  csm.lights.forEach((l, i) => { l.shadow.autoUpdate = i === 0 || Q.kaskaden === 1; if (i) l.shadow.needsUpdate = l.shadow.needsUpdate || takt3 % (i + 1) === 0; });
  bild.setRenderTarget(Z.haupt); bild.render(szene, kam); const T = Z.haupt.depthTexture;
  bild.shadowMap.enabled = false;
  if (Q.ao) { aoM.uniforms.tT.value = T; aoM.uniforms.uPi.value.copy(kam.projectionMatrixInverse); aoM.uniforms.uP.value.copy(kam.projectionMatrix); aoM.uniforms.uG.value.set(1 / Z.W, 1 / Z.H); aoM.uniforms.uSeite.value = kam.aspect; lauf(aoM, Z.ao); aoB.uniforms.tA.value = Z.ao.texture; aoB.uniforms.uG.value.set(2 / Z.W, 2 / Z.H); lauf(aoB, Z.ao2); }
  let q = Z.haupt; Z.mip.forEach((m, i) => { runterM.uniforms.t.value = q.texture; runterM.uniforms.uG.value.set(1 / q.width, 1 / q.height); runterM.uniforms.uErst.value = i ? 0 : 1; lauf(runterM, m); q = m; });
  kam.getWorldDirection(blickR); const vorn = blickR.dot(U.uSonne.value), mitS = Q.strahlen && vorn > .05 && zeit < 2; if (mitS) { sp.copy(kam.position).addScaledVector(U.uSonne.value, 1000).project(kam); strahlM.uniforms.t.value = Z.mip[0].texture; strahlM.uniforms.tT.value = T; strahlM.uniforms.uO.value.set(sp.x * .5 + .5, sp.y * .5 + .5); lauf(strahlM, Z.strahl); }
  bild.autoClear = false; for (let i = Z.mip.length - 1; i > 0; i--) { hochM.uniforms.t.value = Z.mip[i].texture; hochM.uniforms.uG.value.set(1 / Z.mip[i].width, 1 / Z.mip[i].height); lauf(hochM, Z.mip[i - 1]); } bild.autoClear = true;
  const f = fin.uniforms; f.t.value = Z.haupt.texture; f.tT.value = T; f.tA.value = Z.ao2.texture; f.tB.value = Z.mip[0].texture; f.tS.value = Z.strahl.texture; f.uG.value.set(1 / Z.W, 1 / Z.H); f.uAo.value = Q.ao; f.uStr.value = mitS ? klemm3(vorn) * (zeit ? .16 : .09) : 0; f.uFarbe.value.copy(csm.lights[0].color); f.uTempo.value = tempo; f.uZeit.value = U.uZeit.value;
  lauf(fin, null); bild.shadowMap.enabled = true;
}
const klemm3 = v => Math.min(1, Math.max(0, (v - .05) * 2));

async function texturenLaden() {
  const [H] = await Promise.all([json('bilder/bilder.json')]); HI = H.himmel; const g = Q.tex, ordner = g === 1024 ? '1k' : '512', gl = bild.getContext(), an = bild.capabilities.getMaxAnisotropy(), ext = gl.getExtension('EXT_texture_filter_anisotropic');
  const reihe = async (end, srgb) => {
    const b = await Promise.all(EBENEN.map(e => foto(`bilder/${ordner}/${e}${end}.jpg`))), T = new THREE.DataArrayTexture(null, g, g, b.length), t = gl.createTexture(), A = gl.TEXTURE_2D_ARRAY;
    bild.state.reset(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(A, t); gl.texStorage3D(A, Math.log2(g) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, g, g, b.length); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    b.forEach((q, i) => gl.texSubImage3D(A, 0, 0, 0, i, g, g, 1, gl.RGBA, gl.UNSIGNED_BYTE, q)); gl.generateMipmap(A);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(A, k, v); if (ext) gl.texParameterf(A, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(an, Q.tex === 1024 ? 8 : 4));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.bindTexture(A, null); const p = bild.properties.get(T); p.__webglTexture = t; p.__webglInit = true; bild.state.reset(); return T;
  };
  [U.uFa.value, U.uNr.value] = await Promise.all([reihe('', true), reihe('_n', false)]);
}
