'use strict';
// Tiere: Katzen in den Wohnstraßen (man kann sie streicheln), Rehe, Füchse, Igel und Eichhörnchen, dazu Damwild und alte Haustierrassen im Arche-Park Witthausbusch. Nur rund um den Spieler und nur auf dem eigenen Gerät.
const Tiere = (() => {
  const VIEL = FERN || stufe === 'niedrig' ? .6 : 1, WEIT = 72, zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0], wink = d => Math.atan2(Math.sin(d), Math.cos(d)), klemme = (v, a, b) => Math.min(b, Math.max(a, v));
  let netze = null, katzen = [], wild = [], hof = null, uhr = 0, suche = 0, klingel = 0, zuletzt = null, startKatze = false, ruf = 6;
  // Beinlänge, größte Zahl, Schritt am Boden: daraus folgt, wie schnell die Beine gehen, damit die Füße nicht rutschen
  const ART = { katze: [.19, 6], katzeS: [.19, 6], katzeL: [.19, 6], reh: [.56, 14], geweih: [.56, 3], fuchs: [.27, 2], igel: [.05, 3], hoernchen: [.055, 4], schaf: [.46, 8], ziege: [.5, 8], kaninchen: [.07, 7], huhn: [.155, 9], pute: [.3, 3], pente: [.11, 6], pferd: [1.1, 20], reiter: [1.1, 12], kuh: [.88, 12] };

  // ---------- Formen und Fell
  const zahlen = (P, i) => `vec4[${P.length}](${P.map(p => `vec4(${p.slice(i, i + 4).map(v => v.toFixed(3)).join()})`).join()})`;
  // Gelenke (gel / 32): 1 Vorderbein, 2 Hinterbein, 3 Kopf und Hals, 4 Schwanz; Rest = Stärke. iP = Schrittphase, Schrittweite, Kopf senken, Zufall; iQ = Kopf drehen, Schwanz heben, Galopp, zusammenrollen
  const KNOCHEN = P => `attribute float teil,gel;attribute vec2 fell;attribute vec4 iP,iQ;varying vec4 vT;varying vec3 vO;const vec4 G1[${P.length}]=${zahlen(P, 0)};const vec4 G2[${P.length}]=${zahlen(P, 4)};const vec4 G3[${P.length}]=${zahlen(P, 8)};
    void dr(inout vec3 p,inout vec3 n,vec2 m,float a){float c=cos(a),s=sin(a);p.yz-=m;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c)+m;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}`;
  const GANG = `vec3 objectNormal=normal,p_=position;vO=position;vT=vec4(teil,iP.w,fell);{int a=int(teil+.5)/8;float gk=floor(gel/32.+.001),w=(gel-gk*32.)/31.,l=iP.y,ga=iQ.z,re=p_.x>0.?1.:0.;vec4 A=G1[a],B=G2[a],C=G3[a];
    if(gk>.5&&gk<2.5){bool h=gk>1.5;float f=iP.x+(h?mix(3.1416,2.7,ga):0.)+re*mix(3.1416,.55,ga);vec2 k=h?B.zw:B.xy,m=h?A.zw:A.xy;float u=k.x>.001?smoothstep(k.x+.15*m.x,k.x-.15*m.x,p_.y):0.;dr(p_,objectNormal,k,-u*max(cos(f),0.)*l*mix(.95,1.25,ga));dr(p_,objectNormal,m,w*sin(f)*l*mix(.42,.80,ga));}
    else if(gk>2.5&&gk<3.5){dr(p_,objectNormal,C.xy,-w*iP.z);if(a>2)p_.yz=C.xy+(p_.yz-C.xy)*(1.+max(iP.z-.6,0.)*.62*w);float y=iQ.x*w,c=cos(y),s=sin(y);vec2 q=vec2(p_.x,p_.z-C.y);p_.xz=vec2(q.x*c-q.y*s,q.x*s+q.y*c+C.y);objectNormal.xz=vec2(objectNormal.x*c-objectNormal.z*s,objectNormal.x*s+objectNormal.z*c);}
    else if(gk>3.5){float e=length(vec3(p_.x,p_.yz-C.zw));dr(p_,objectNormal,C.zw,-w*iQ.y*(.55+e*1.6));if(a<3||a==5||a>13)p_.x+=sin(uZeit*2.1+iP.w*40.+e*7.)*e*.2*w;}
    if(a==6){if(gk>.5)p_=mix(p_,vec3(p_.x*.5,.05,p_.z*.3),iQ.w*w);p_.z*=1.-.2*iQ.w;}}`;
  const FELL = `int q=int(vT.x+.5),a=q/8,t=q-a*8;float z=vT.y,u=vT.z,v=vT.w,fl=fbm(vO.xy*46.+vO.z*31.),f2=fbm(vO.zy*17.+z*37.);gSchnee=0.;vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=vec3(.4);float ra=.9,me=0.;
    if(a<3){bool tux=z<.45,ge=z>=.45&&z<.62,ro=z>=.62&&z<.76,gr=z>=.76&&z<.84,dr=z>=.84&&z<.92;float str=smoothstep(.42,.62,abs(fract(v*13.+f2*.55)-.5)*2.);
      alb=tux||z>=.92?vec3(.0105,.0098,.0105):ge?mix(vec3(.030,.021,.014),vec3(.150,.105,.063),str):ro?mix(vec3(.235,.085,.022),vec3(.43,.20,.062),str):gr?vec3(.085,.092,.108):mix(vec3(.012),vec3(.34,.13,.03),step(.52,f2));
      float we=tux||dr?1.:ge||ro?step(.5,fract(floor(z*200.+.5)*.37)):0.;alb=mix(alb,vec3(.66,.645,.61),smoothstep(.34,.66,u+(fl-.5)*.22)*we);
      if(t==1){float d=u;alb=mix(ge?vec3(.10,.16,.03):vec3(.27,.22,.03),vec3(.006),smoothstep(.50,.62,d));ra=.12;gGlanz=.06;em=alb*uNacht*.9*smoothstep(.55,.40,d);}if(t==2){alb=tux||ro||dr?vec3(.42,.17,.15):vec3(.02);ra=.45;}}
    else if(a==3){bool dam=z>1.;alb=dam?(z>1.82?vec3(.050,.036,.027):vec3(.255,.125,.050)):vec3(.225,.105,.046);alb=mix(alb,alb*vec3(1.25,1.4,1.6)+.05,v*.8);if(dam&&z<1.82){vec2 g=vec2(vO.z*15.,vO.y*17.+.5*floor(vO.z*15.));float s=length(fract(g)-.5-.2*(vec2(rausch(floor(g)),rausch(floor(g)+7.))-.5));alb=mix(alb,vec3(.60,.55,.46),smoothstep(.27,.19,s)*smoothstep(.53,.60,vO.y)*step(-.32,vO.z)*step(vO.y,.76));}
      alb=mix(alb,vec3(.62,.58,.50),u*.9);if(dam)alb=mix(alb,vec3(.03),smoothstep(.72,.80,vO.z*2.05+.08)*step(abs(vO.x),.022));if(t==1){alb=vec3(.010,.007,.006);ra=.1;gGlanz=.06;}if(t==2){alb=vec3(.014);ra=.35;}if(vO.y<.045)alb=vec3(.02);}
    else if(a==4){alb=mix(vec3(.20,.135,.075),vec3(.42,.34,.24),fl);ra=.6;}
    else if(a==5){alb=mix(vec3(.40,.135,.030),vec3(.27,.10,.035),f2);alb=mix(alb,vec3(.62,.58,.52),u);alb=mix(alb,vec3(.018,.014,.012),v);if(t==1){alb=mix(vec3(.30,.17,.03),vec3(.008),smoothstep(.5,.6,u));ra=.12;em=alb*uNacht*.7;}if(t==2){alb=vec3(.01);ra=.3;}}
    else if(a==6){float st=fbm(vec2(atan(vO.x,vO.y+.02)*26.,vO.z*190.));alb=vO.z<-.076-.12*max(0.,vO.y-.05)||vO.y<.026?vec3(.17,.105,.06):mix(vec3(.030,.021,.015),vec3(.42,.34,.23),smoothstep(.42,.66,st));if(t==1||t==2){alb=vec3(.008);ra=.15;}}
    else if(a==7){alb=mix(vec3(.30,.092,.024),vec3(.17,.052,.018),f2);alb=mix(alb,vec3(.60,.56,.50),u);if(t==1){alb=vec3(.008);ra=.1;}}
    else if(a==8){bool wa=z<1.;alb=(wa?vec3(.56,.51,.41):vec3(.60,.575,.52))*(.66+.5*fl);alb=mix(alb,wa?vec3(.014,.012,.012):vec3(.60,.52,.45),clamp(u,0.,1.));alb=mix(alb,wa?vec3(.014,.012,.012):vec3(.42,.36,.30),v);if(t==1){alb=vec3(.02,.013,.008);ra=.15;}if(t==3){alb=mix(vec3(.17,.125,.08),vec3(.38,.31,.22),smoothstep(.15,.6,u));ra=.6;}}
    else if(a==9){alb=mix(vec3(.105,.049,.022),vec3(.058,.029,.015),f2);alb=mix(alb,vec3(.48,.43,.36),u);alb=mix(alb,vec3(.04,.024,.016),v*.7);if(t==1){alb=vec3(.02,.013,.008);ra=.15;}if(t==2)alb=vec3(.05,.035,.03);if(t==3){alb=mix(vec3(.05,.038,.028),vec3(.13,.10,.075),fl);ra=.55;}}
    else if(a==10){alb=mix(vec3(.21,.15,.108),vec3(.13,.088,.062),f2);alb=mix(alb,vec3(.026,.018,.015),v*.9);alb=mix(alb,vec3(.62),u);if(t==1){alb=vec3(.03,.012,.01);ra=.12;}}
    else if(a==11){vec3 g=z<.7?vec3(.62,.60,.55):vec3(.44,.23,.06);vec2 w=vec2(vO.z*44.+vO.y*13.,vO.y*48.);w.x+=.5*mod(floor(w.y),2.);alb=mix(g,vec3(.012,.014,.016),smoothstep(.27,.17,length((fract(w)-vec2(.5,.35))*vec2(1.,.75)))*step(.25,fbm(floor(w)*.7+z*9.))*step(.13,vO.y)*step(vO.y,.40));if(vO.y>.40&&t==0)alb=mix(alb,vec3(.02),.5*step(.5,fl));alb=mix(alb,vec3(.13,.155,.19),u);if(t==4){alb=vec3(.52,.025,.02);ra=.55;}if(t==1){alb=vec3(.02,.008,.004);ra=.15;}}
    else if(a==12){float b=vO.z>.12&&vO.y>.42?smoothstep(.80,.84,v)*smoothstep(.93,.90,v):smoothstep(.74,.82,fract(v*15.+f2*.4))*smoothstep(1.,.95,fract(v*15.+f2*.4))*.8;alb=mix(vec3(.63,.61,.56),vec3(.014),b);alb=mix(alb,vO.y<.3?vec3(.42,.24,.17):vec3(.50,.13,.11),u);if(t==4){alb=mix(vec3(.46,.035,.03),vec3(.16,.22,.36),step(.70,vO.y)*step(-.32,vO.z));ra=.55;}}
    else if(a==14){float hu=smoothstep(.10,.05,vO.y),m=0.;vec3 di=vec3(.011,.009,.008);alb=z<.42?vec3(.150,.056,.020):z<.62?vec3(.215,.078,.026):z<.78?vec3(.052,.024,.013):z<.90?vec3(.40,.39,.375):vec3(.013,.011,.011);float fu=step(.42,z)*step(z,.62);alb*=.86+.24*f2;if(z>=.78&&z<.90)alb*=mix(.72,1.,smoothstep(.3,.6,fbm(vO.zy*9.+vO.x*7.+z*50.)));
      alb=mix(alb,di,v*(1.-.75*fu)*(z>=.78&&z<.90?.75:1.));alb=mix(alb,di*2.,u);float s1=fract(z*37.),s2=fract(z*61.);if(s1>.45&&vO.z>.3||s2>.6&&vO.z<-.3)alb=mix(alb,vec3(.60,.57,.52),smoothstep(.27,.23,vO.y+.02*fl));if(s2>.35)alb=mix(alb,vec3(.62,.59,.54),smoothstep(.024,.016,abs(vO.x)+(s1>.5?0.:smoothstep(1.86,1.80,vO.y)*.03))*smoothstep(1.62,1.66,vO.y)*smoothstep(1.90,1.86,vO.y)*step(vO.z,-1.12));alb=mix(alb,vec3(.045,.036,.028),hu);ra=.52;gGlanz=.05;
      if(t==1){alb=vec3(.008,.005,.004);ra=.1;gGlanz=.06;}if(t==2){alb=vec3(.008);ra=.5;}if(t==3){alb=fu>.5?vec3(.20,.085,.03):z>=.78&&z<.90?vec3(.30,.29,.28):di*1.3;alb*=.7+.6*fbm(vec2(vO.z*60.,vO.y*9.));ra=.6;}}
    else if(a==15){float k=floor(z*6.);vec3 ja=k<1.?vec3(.45,.02,.022):k<2.?vec3(.022,.075,.34):k<3.?vec3(.62,.44,.03):k<4.?vec3(.03,.17,.055):k<5.?vec3(.60,.59,.55):vec3(.03,.032,.036),ka=k<2.?vec3(.60,.59,.55):k<4.?vec3(.022,.05,.22):vec3(.40,.02,.022);ra=.6;alb=v<.23?ja:v<.5?(fract(z*13.)>.4?vec3(.62,.60,.55):vec3(.05,.055,.07)):v<.77?vec3(.010,.009,.009):vec3(.50,.27,.17);if(v>=.23&&v<.77&&v>.5){ra=.25;gGlanz=.05;}if(v<.23&&fract(z*29.)>.5)alb=mix(alb,ka,step(.5,fract(vO.y*3.4+.2)));if(t==2){alb=ka;ra=.3;}if(t==3){alb=vO.y>1.49?vec3(.030,.014,.008):vec3(.045,.03,.02);if(vO.y<1.52&&vO.y>1.36&&abs(vO.z+.03)<.2)alb=vec3(.045,.03,.02);ra=.4;}}
    else if(a==16){float fb=fbm(vO.zy*vec2(1.7,2.1)+vec2(z*40.,vO.x*1.2+z*17.)),w=smoothstep(.485,.515,fb+.10*step(.9,-vO.z)-.10*smoothstep(.62,.45,vO.y));bool ho=z<.62,ro=z>=.62&&z<.82;vec3 du=ho?vec3(.012,.011,.011):vec3(.17,.055,.024);alb=ho||ro?mix(vec3(.60,.57,.51),du,w):mix(vec3(.19,.085,.035),vec3(.13,.058,.026),f2);if(vO.z<-1.12&&abs(vO.x)<.035&&vO.y>1.05&&(ho||ro))alb=vec3(.60,.57,.51);alb=mix(alb,vO.y<.7&&vO.y>.4&&vO.z<.8?vec3(.52,.30,.25):vec3(.5,.47,.42),v);alb=mix(alb,ho?vec3(.03,.025,.024):vec3(.30,.17,.14),u);alb=mix(alb,vec3(.05,.042,.034),smoothstep(.09,.05,vO.y));alb*=1.-.35*smoothstep(.5,.2,vO.y)*fl;ra=.75;if(t==1){alb=vec3(.008,.006,.005);ra=.1;gGlanz=.06;}if(t==3){alb=mix(vec3(.45,.40,.31),vec3(.05,.045,.04),smoothstep(.13,.19,abs(vO.x)));ra=.45;}}
    else{alb=mix(vec3(.020,.028,.040),vec3(.034,.052,.072),f2);if(u>.8)alb=vec3(.10,.055,.03);else alb=mix(alb,vec3(.66,.64,.60),smoothstep(.15,.35,u));if(t==4){alb=vec3(.07,.085,.075);ra=.4;}if(t==1){alb=vec3(.006);ra=.12;}}
    if(t==0&&a!=6)alb*=a==14||a==15?.93+.14*fl:.80+.42*fl;gRaum=mix(.6,1.,smoothstep(0.,.3,vO.y));if(gGlanz<.05)gGlanz=.022;alb*=1.-uNass*.2;`;
  class Trupp {
    constructor(d, m, tiefe, max) {
      const g = netzAus(d), i4 = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('teil', new THREE.BufferAttribute(auspacken(d.t, Uint8Array), 1)); g.setAttribute('gel', new THREE.BufferAttribute(auspacken(d.g, Uint8Array), 1)); g.setAttribute('fell', new THREE.BufferAttribute(auspacken(d.w, Uint8Array), 2, true)); g.setAttribute('iP', this.iP = i4()); g.setAttribute('iQ', this.iQ = i4());
      const o = this.m = new THREE.InstancedMesh(g, m, max); o.customDepthMaterial = tiefe; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.visible = false; this.max = max; this.n = 0; szene.add(o);
    }
    leer(x, z) { this.n = 0; this.x = Math.round(x / 200) * 200; this.z = Math.round(z / 200) * 200; }
    /** nick: Körper vorn anheben (Hang, Sprung, Baumstamm) */
    dazu(E, dy = 0) {
      if (this.n >= this.max) return; const A = this.m.instanceMatrix.array, k = this.n * 16, g = E.gr || 1, co = Math.cos(E.kurs) * g, si = Math.sin(E.kurs) * g, cn = Math.cos(E.neig || 0), sn = Math.sin(E.neig || 0);
      A[k] = co; A[k + 1] = 0; A[k + 2] = si; A[k + 3] = 0; A[k + 4] = -si * sn; A[k + 5] = g * cn; A[k + 6] = co * sn; A[k + 7] = 0; A[k + 8] = -si * cn; A[k + 9] = -g * sn; A[k + 10] = co * cn; A[k + 11] = 0; A[k + 12] = E.x - this.x; A[k + 13] = E.y + dy; A[k + 14] = E.z - this.z; A[k + 15] = 1;
      this.iP.array.set([E.ph || 0, E.weite || 0, E.nick || 0, E.saat], this.n * 4); this.iQ.array.set([E.dreh || 0, E.schwanz || 0, E.galopp || 0, E.rund || 0], this.n * 4); this.n++;
    }
    fertig() { const m = this.m; m.position.set(this.x, 0, this.z); m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = this.iP.needsUpdate = this.iQ.needsUpdate = true; } }
  }
  async function laden() {
    const D = await json('bilder/tiere.json'), K = KNOCHEN(D.punkte), an = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (s.vertexShader.includes('uZeit') ? '' : 'uniform float uZeit;') + K).replace('#include <beginnormal_vertex>', GANG).replace('#include <begin_vertex>', 'vec3 transformed=p_;'); };
    const m = pbr({}, s => { an(s); einsetzen(s, FELL, 'varying vec4 vT;varying vec3 vO;'); }, 'tiere'), tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    tiefe.onBeforeCompile = s => { s.uniforms.uZeit = U.uZeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;' + K).replace('#include <begin_vertex>', GANG + 'vec3 transformed=p_;'); }; tiefe.customProgramCacheKey = () => 'tiefeTiere';
    const T = {}; for (const n of D.arten) T[n] = new Trupp(D[n], m, tiefe, ART[n][1]); fleckBauen(); netze = T;
  }

  /** Weicher dunkler Fleck unter jedem Tier: der gerechnete Schatten setzt bei so kleinen Körpern erst neben den Füßen an */
  let fleck = null; const FLECK = { katze: [.11, .24], katzeS: [.12, .17], katzeL: [.13, .24], reh: [.22, .46], fuchs: [.13, .30], igel: [.10, .14], hoernchen: [.05, .08], schaf: [.27, .52], ziege: [.23, .46], kaninchen: [.10, .16], huhn: [.10, .12], pute: [.19, .24], pente: [.11, .16], pferd: [.30, .72], kuh: [.36, .72] };
  function fleckBauen() { const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vP;void main(){float r=1.-dot(vP,vP);if(r<=0.)discard;gl_FragColor=vec4(0.,0.,0.,.88*r);}' }); fleck = new THREE.InstancedMesh(g, m, 48); fleck.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fleck.frustumCulled = false; fleck.count = 0; fleck.visible = false; szene.add(fleck); }
  function flecken(E, art) { if (fleck.count >= 48 || E.was === 'klettert') return; const A = fleck.instanceMatrix.array, k = fleck.count++ * 16, g = E.gr || 1, c = Math.cos(E.kurs), s = Math.sin(E.kurs), n = Math.tan(E.galopp > .3 ? 0 : E.neig || 0), y = E.oben || E.mauer || H(E.x, E.z) + (E.band || .015); let [b, l] = FLECK[art]; b *= 1.55; l *= 1.4; A.set([c * b * g, 0, s * b * g, 0, 0, 1, 0, 0, -s * l * g, -n * l * g, c * l * g, 0, E.x - fleck.position.x, y + .012, E.z - fleck.position.z, 1], k); }

  // ---------- Bewegen
  /** Boden unter den Pfoten: Straßen und Wege liegen als Band etwas über dem Gelände, Plätze nicht */
  const band = (x, z) => { const w = naechsterWeg(x, z, w => !w.h && w.k !== BAHN, 9); return w && w.d < w.w.b / 2 + (w.w.gl || w.w.gr) ? .11 : .015; };
  const hoehe = (x, z) => H(x, z) + band(x, z), offen = (x, z) => { const u = untergrund(x, z); return u !== 'haus' && u !== 'wasser'; };
  const bahn = (x, z) => { const w = naechsterWeg(x, z, w => w.k <= ZUFAHRT || w.k >= BAHN, 9); return !!w && w.d < w.w.b / 2 + .4; };
  /** Freie Strecke von l Metern in Richtung a? */
  const streckeFrei = (x, z, a, l, auto) => { for (let s = Math.min(1, l); s <= l; s += 1.2) { const u = x + Math.sin(a) * s, v = z - Math.cos(a) * s; if (!offen(u, v) || auto && bahn(u, v)) return false; } return true; };
  /** Auf (zx, zz) zu laufen; liefert die Entfernung dorthin */
  function lauf(E, zx, zz2, tempo, dt, wende = 5, bleibt) {
    const dx = zx - E.x, dz = zz2 - E.z, d = Math.hypot(dx, dz), ab = d > .05 ? wink(Math.atan2(dx, -dz) - E.kurs) : 0; E.kurs = wink(E.kurs + klemme(ab * wende, -wende, wende) * dt); const soll = d > .06 ? Math.min(tempo, d * 3 + .1) * Math.max(.12, 1 - Math.abs(ab) * .75) : 0; E.v += klemme(soll - E.v, -9 * dt, (tempo > 3 ? 14 : 2.6) * dt);
    const x = E.x + Math.sin(E.kurs) * E.v * dt, z = E.z - Math.cos(E.kurs) * E.v * dt; if (bleibt ? bleibt(x, z) : offen(x, z)) { E.x = x; E.z = z; } else { E.v *= .5; E.fest = (E.fest || 0) + dt; } return d;
  }
  /** Beine, Höhe und Neigung nachführen */
  function beine(E, art, dt, steh) {
    const [bein] = ART[art], g = E.gr || 1, l = bein * g, voll = 3.2 * Math.sqrt(9.81 * l) * .62, sprint = klemme((E.v / voll - .55) * 3, 0, 1); E.galopp = (E.galopp || 0) + (sprint - (E.galopp || 0)) * Math.min(1, dt * 6); const w = klemme(E.v / (Math.sqrt(9.81 * l) * .55), 0, 1.1); E.weite = (E.weite || 0) + (w - (E.weite || 0)) * Math.min(1, dt * 9);
    const schritt = 4 * (.42 + .38 * E.galopp) * Math.max(.45, E.weite) * l * (1 + 1.5 * E.galopp); E.ph = ((E.ph || 0) + E.v * dt * 6.283 / schritt) % 6.283;
    if (steh != null) { E.y += (steh - E.y) * Math.min(1, dt * 12); return; }
    if (E.bx == null || Math.abs(E.bx - E.x) + Math.abs(E.bz - E.z) > .25) { E.bx = E.x; E.bz = E.z; E.band = band(E.x, E.z); } const y = H(E.x, E.z) + E.band; if (E.vy != null) { E.vy -= 9.81 * dt; E.y += E.vy * dt; if (E.y <= y) { E.y = y; E.vy = null; } } else E.y += (y - E.y) * Math.min(1, dt * 12); if (Math.abs(y - E.y) > 3) E.y = y;
    const c = Math.sin(E.kurs) * l * .8, s = -Math.cos(E.kurs) * l * .8, hang = art === 'huhn' || art === 'pute' || art === 'pente' ? 0 : klemme((H(E.x + c, E.z + s) - H(E.x - c, E.z - s)) / (l * 1.6), -.5, .5), hopp = E.galopp * Math.sin(E.ph + .6) * (l > .8 ? .06 : .16); E.neig = (E.neig || 0) + (Math.atan(hang) + hopp - (E.neig || 0)) * Math.min(1, dt * 10);
  }
  const hub = E => E.galopp > .02 ? E.galopp * Math.max(0, Math.sin(E.ph + 2.2)) * (E.gr || 1) * E.bein * .32 : 0;
  function schauen(E, R, dt, weit, ruhig = 1) { // Kopf zum Rad drehen oder sich umsehen
    const a = wink(Math.atan2(R.x - E.x, -(R.z - E.z)) - E.kurs), d = Math.hypot(R.x - E.x, R.z - E.z); let ziel = 0; if (d < weit && Math.abs(a) < 2.3) ziel = klemme(a, -1.15, 1.15); else { if (Math.random() < dt * .35 * ruhig) E.blick = zz(-.9, .9); ziel = E.blick || 0; } E.dreh = (E.dreh || 0) + (ziel - (E.dreh || 0)) * Math.min(1, dt * 4.5);
  }
  const nicken = (E, z, dt, t = 5) => { E.nick = (E.nick || 0) + (z - (E.nick || 0)) * Math.min(1, dt * t); }, heben = (E, z, dt) => { E.schwanz = (E.schwanz || 0) + (z - (E.schwanz || 0)) * Math.min(1, dt * 3); };
  /** Fluchtrichtung: weg vom Rad, wo Platz ist */
  function fluchtweg(E, R, l, auto) { const weg = Math.atan2(E.x - R.x, -(E.z - R.z)); let b = weg; for (const w of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { if (streckeFrei(E.x, E.z, weg + w, l, auto)) { b = weg + w; break; } } E.flucht = b; }
  const gefahr = (E, R, nah, mal, ruf) => { const dx = E.x - R.x, dz = E.z - R.z, d = Math.hypot(dx, dz), v = Math.abs(R.v); if (Math.abs(E.y - R.y) > 3.5) return false; if (klingel > .6 && d < ruf) return true; const zu = v > .3 ? (dx * Math.sin(R.kurs) - dz * Math.cos(R.kurs)) / (d || 1) : 0; return d < nah + v * mal * Math.max(0, zu); };
  const wegdruecken = (E, R, r) => { const dx = E.x - R.x, dz = E.z - R.z, d = Math.hypot(dx, dz); if (d < r && Math.abs(E.y - R.y) < 1.4) { const k = d || 1; E.x = R.x + (d ? dx / k : 1) * r; E.z = R.z + dz / k * r; } };

  // ---------- Katzen
  const fell = () => Math.random(); // unter .45 Tuxedo, dann getigert, rot, grau, dreifarbig, schwarz
  const neueKatze = (x, z, o = {}) => ({ art: 'katze', bein: .19, x, z, y: hoehe(x, z), kurs: zz(0, 6.28), v: 0, saat: fell(), gr: zz(.94, 1.12), pose: nehmen(['S', 'S', 'L', '']), was: 'ruht', zeit: zz(4, 22), zahm: Math.random(), ...o });
  function katzenplatz(R, ab, bis) {
    if (Math.random() < .4) { // auf einer Gartenmauer
      const l = []; for (const T of kacheln.values()) if (T.fertig && T.mauern && abstand(T, R.x, R.z) < bis) for (const m of T.mauern) { const d = Math.hypot(m[0] - R.x, m[2] - R.z); if (d > ab && d < bis) l.push(m); }
      if (l.length) { const [x, y, z, laengs] = nehmen(l); if (!katzen.some(K => Math.hypot(K.x - x, K.z - z) < 12)) { const pose = Math.random() < .5 ? 'L' : 'S'; return neueKatze(x, z, { y, mauer: y, pose, kurs: laengs + (pose === 'L' ? Math.random() < .5 ? 0 : Math.PI : (Math.random() < .5 ? 1 : -1) * Math.PI / 2) }); } }
    }
    const q = Leben.stelle(R.x, R.z, ab, bis, w => (w.k === WOHN || w.k === ZUFAHRT) && !w.h ? 1 : 0); if (!q) return null; const o = Leben.punkt(q), s = (q.w.b / 2 + (q.w.gl || q.w.gr || .4) + zz(-.3, 3.2)) * (Math.random() < .5 ? 1 : -1), x = o.x - o.uz * s, z = o.z + o.ux * s;
    if (!offen(x, z) || !offen(x + .4, z) || !offen(x - .4, z) || !offen(x, z + .4) || !offen(x, z - .4) || bahn(x, z)) return null; if (katzen.some(K => Math.hypot(K.x - x, K.z - z) < 14)) return null; return neueKatze(x, z);
  }
  /** führt der Weg (Richtung a, Länge l) durch das Rad? */
  const amRad = (R, x, z, a, l) => { const ux = Math.sin(a), uz = -Math.cos(a), dx = R.x - x, dz = R.z - z, t = Math.max(0, Math.min(l, dx * ux + dz * uz)); return Math.hypot(dx - ux * t, dz - uz * t) < 1 && dx * ux + dz * uz > 0; };
  function streicheln(K) { K.was = 'schmust'; K.zeit = 9; K.seite = 1; K.um = 0; K.fest = 0; Klang.schnurren(8.5); }
  function katze(K, dt, R) {
    const dx = K.x - R.x, dz = K.z - R.z, d = Math.hypot(dx, dz), v = Math.abs(R.v); K.zeit -= dt;
    if (K.was === 'schmust') { // am Vorderrad entlangstreichen, Schwanz hoch
      if (v > .7 || K.zeit < 0) { K.was = 'ruht'; K.pose = K.mauer ? 'S' : ''; K.zeit = v > .7 ? 1.5 : 7; if (v < .7) Klang.rufen('miau', d, 0); } else {
        K.pose = ''; heben(K, 1.75, dt); nicken(K, -.18 + Math.sin(uhr * 2.6) * .2, dt); K.dreh = (K.dreh || 0) + (Math.sin(uhr * 1.7) * .5 - (K.dreh || 0)) * Math.min(1, dt * 3);
        if (K.mauer) { K.v = 0; beine(K, 'katze', dt, K.mauer); return; } const s = Math.sin(R.kurs), c = -Math.cos(R.kurs), l = K.links ?? (K.links = (dx * -c + dz * s) > 0 ? 1 : -1), a = K.um % 2 ? -.25 : .85, zx = R.x + s * a - c * l * .42, zz2 = R.z + c * a + s * l * .42; if (lauf(K, zx, zz2, K.um ? .42 : 1.3, dt, 5, (x, z) => offen(x, z)) < .16) K.um++; beine(K, 'katze', dt); return; } }
    K.links = undefined;
    if (K.was !== 'flieht' && (gefahr(K, R, v > 1.6 ? 2.3 : .5, .58, 9) && (v > 1.6 || klingel > .6) || autoNah(K))) { fluchtweg(K, R, 6, true); K.was = 'flieht'; K.zeit = zz(1.1, 2); K.pose = ''; if (K.mauer) { K.mauer = 0; K.vy = 1.6; } }
    if (K.was === 'flieht') { heben(K, .25, dt); nicken(K, .05, dt); K.dreh = 0; if (!offen(K.x + Math.sin(K.flucht) * 1.2, K.z - Math.cos(K.flucht) * 1.2)) K.flucht += dt * 6; lauf(K, K.x + Math.sin(K.flucht) * 5, K.z - Math.cos(K.flucht) * 5, 6.4, dt, 9); beine(K, 'katze', dt); if (K.zeit < 0) { K.was = 'ruht'; K.zeit = zz(3, 7); K.blick = 0; } return; }
    if (K.was === 'geht') { heben(K, .55, dt); nicken(K, .08, dt); schauen(K, R, dt, 7); const r = lauf(K, K.zx, K.zz, K.tempo, dt, 3.5); beine(K, 'katze', dt); if (r < .25 || K.zeit < 0 || K.fest > 1) { K.was = 'ruht'; K.fest = 0; K.pose = nehmen(['S', 'S', 'L', '']); K.zeit = zz(6, 24); } wegdruecken(K, R, .6); return; }
    // sitzt, liegt oder steht; dabei schauen, putzen, dösen
    K.v = Math.max(0, K.v - dt * 5); beine(K, 'katze', dt, K.mauer || null); heben(K, K.pose ? 0 : .3, dt); const putzt = K.pose === 'S' && K.putz > uhr; if (putzt) { nicken(K, .75 + Math.sin(uhr * 7) * .16, dt, 9); K.dreh += ((K.zahm < .5 ? .5 : -.5) - K.dreh) * Math.min(1, dt * 3); } else { nicken(K, 0, dt); schauen(K, R, dt, 15); if (K.pose === 'S' && d > 5 && Math.random() < dt * .07) K.putz = uhr + zz(3, 7); }
    wegdruecken(K, R, .6); if (d < 2.3 && v < .5 && Math.abs(K.y - R.y) < 1.9) Tun.biete('Katze streicheln', () => streicheln(K), 1);
    if (!K.mauer && v < .4 && d < 11 && d > 2.4 && K.zahm < .45 && !putzt && K.warten !== R.halt && uhr - R.halt > 2.5) { K.warten = R.halt; const a = Math.atan2(dx, -dz); K.zx = R.x + Math.sin(a) * 1.2; K.zz = R.z - Math.cos(a) * 1.2; if (offen(K.zx, K.zz)) { K.was = 'geht'; K.pose = ''; K.tempo = .8; K.zeit = 16; if (Math.random() < .7) Klang.rufen('miau', d, 0); } return; }
    if (K.zeit < 0) { if (K.mauer) { K.pose = K.pose === 'L' ? 'S' : 'L'; K.zeit = zz(12, 40); return; } for (let n = 0; n < 5; n++) { const a = zz(0, 6.28), l = zz(1.5, 7); if (streckeFrei(K.x, K.z, a, l, true) && !amRad(R, K.x, K.z, a, l)) { K.zx = K.x + Math.sin(a) * l; K.zz = K.z - Math.cos(a) * l; K.was = 'geht'; K.pose = ''; K.tempo = Math.random() < .3 ? .32 : zz(.55, .85); K.zeit = 20; return; } } K.pose = nehmen(['S', 'L']); K.zeit = zz(8, 20); }
  }
  const autoNah = K => { if (K.mauer) return false; for (const A of Verkehr.fahrzeuge) { const dx = K.x - A.x, dz = K.z - A.z; if (dx * dx + dz * dz < 9 && A.v > .5) return true; } return false; };

  // ---------- Wildtiere
  const STAMM = ['b0', 'b1', 'b2', 'b3', 'b5'];
  function baeume(x, z, r) { const l = []; for (const T of kacheln.values()) { if (!T.dinge || !T.fertig || abstand(T, x, z) > r) continue; for (const n of STAMM) { const L = T.dinge[n]; if (L) for (let i = 0; i < L.length; i += 8) if (Math.abs(L[i] - x) < r && Math.abs(L[i + 2] - z) < r) l.push([L[i], L[i + 1], L[i + 2], L[i + 4]]); } } return l; }
  const ruhig = (x, z, r) => { if (untergrund(x, z) !== '') return false; for (let i = 0; i < 8; i++) if (untergrund(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r) !== '') return false; return true; };
  const inGehege = (x, z, r) => GEHEGE.some(G => Math.hypot(x - G.m[0], z - G.m[1]) < G.r + r);
  function wildSetzen(R, zeit, neu) {
    const da = a => wild.filter(E => E.art === a).length, a = zz(0, 6.28), l = neu ? zz(18, 66) : zz(40, 70), x = R.x + Math.cos(a) * l, z = R.z + Math.sin(a) * l, p = (tag, abend, nacht, regen) => Math.random() < [tag, abend, nacht, regen][zeit]; if (inGehege(x, z, 25)) return;
    const w = Math.random(); if (w < .4) { if (da('hoernchen') < 3 * VIEL && p(.8, .35, 0, .25)) { const B = baeume(x, z, 14).filter(b => b[3] > .55); if (B.length > 1) { const b = nehmen(B), c = zz(0, 6.28), r = zz(1.2, 4), u = b[0] + Math.cos(c) * r, v = b[2] + Math.sin(c) * r; if (untergrund(u, v) === '') wild.push({ art: 'hoernchen', bein: .055, x: u, z: v, y: hoehe(u, v), kurs: zz(0, 6.28), v: 0, saat: Math.random(), gr: zz(1, 1.2), was: 'frisst', zeit: zz(1, 5), baum: b }); } } }
    else if (w < .7) { if (!da('reh') && p(.22, .85, .7, .3) && ruhig(x, z, 9) && baeume(x, z, 26).length > 7) { const n = 1 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { const u = x + zz(-4, 4), v = z + zz(-4, 4); if (ruhig(u, v, 3)) wild.push({ art: 'reh', bein: .56, x: u, z: v, y: hoehe(u, v), kurs: zz(0, 6.28), v: 0, saat: Math.random(), gr: i && Math.random() < .3 ? .72 : zz(.94, 1.04), was: 'frisst', zeit: zz(3, 12), nick: 1.5 }); } } }
    else if (w < .84) { if (!da('fuchs') && p(.05, .5, .7, .08) && ruhig(x, z, 2.5)) wild.push({ art: 'fuchs', bein: .27, x, z, y: hoehe(x, z), kurs: zz(0, 6.28), v: 0, saat: Math.random(), gr: zz(.95, 1.08), was: 'geht', zeit: 0 }); }
    else if (da('igel') < 2 && p(0, .5, .9, .12) && ruhig(x, z, 1.2)) wild.push({ art: 'igel', bein: .05, x, z, y: hoehe(x, z), kurs: zz(0, 6.28), v: 0, saat: Math.random(), gr: zz(.9, 1.15), was: 'geht', zeit: 0 });
  }
  function ziel(E, a, b, ok = (x, z) => untergrund(x, z) === '') { for (let n = 0; n < 6; n++) { const w = E.kurs + zz(-1.6, 1.6) * (1 + n * .3), l = zz(a, b), x = E.x + Math.sin(w) * l, z = E.z - Math.cos(w) * l; if (ok(x, z) && streckeFrei(E.x, E.z, w, l)) { E.zx = x; E.zz = z; return true; } } return false; }
  function wildtier(E, dt, R) {
    const d = Math.hypot(E.x - R.x, E.z - R.z); E.zeit -= dt; if (E.art === 'hoernchen') return hoernchen(E, dt, R, d); if (E.art === 'igel') return igel(E, dt, R, d);
    const reh = E.art === 'reh', scheu = reh ? 15 : 10; if (E.was !== 'flieht' && gefahr(E, R, Math.abs(R.v) > .5 ? scheu : scheu * .6, 1.1, 42)) { fluchtweg(E, R, 14); E.was = 'flieht'; E.zeit = zz(6, 9); if (reh) { for (const e of wild) if (e !== E && e.art === 'reh' && e.was !== 'flieht' && Math.hypot(e.x - E.x, e.z - E.z) < 25) { e.was = 'flieht'; e.flucht = E.flucht + zz(-.3, .3); e.zeit = E.zeit; } if (Math.random() < .3) Klang.rufen('reh', d); } }
    if (E.was === 'flieht') { nicken(E, reh ? -.1 : .1, dt); heben(E, reh ? .9 : 0, dt); E.dreh = 0; const s = Math.sin(E.flucht), c = -Math.cos(E.flucht); if (!offen(E.x + s * 3, E.z + c * 3)) E.flucht += dt * 4 * (E.saat < .5 ? 1 : -1); lauf(E, E.x + s * 6, E.z + c * 6, reh ? 9.5 : 7, dt, 5); beine(E, E.art, dt); if (E.zeit < 0) { E.was = d < 45 ? 'flieht' : 'frisst'; E.zeit = 4; } return; }
    const wach = d < 34; if (E.was === 'geht') { if (E.zx == null && !ziel(E, 4, reh ? 9 : 26)) { E.was = 'frisst'; E.zeit = 4; return; } nicken(E, reh ? .35 : .15, dt); heben(E, 0, dt); schauen(E, R, dt, 30); if (lauf(E, E.zx, E.zz, reh ? .75 : 1.75, dt, 2.4) < .5 || E.fest > .6) { E.zx = null; E.fest = 0; if (reh || Math.random() < .35) { E.was = 'frisst'; E.zeit = zz(4, reh ? 16 : 7); } } }
    else { E.v = Math.max(0, E.v - dt * 3); if (Math.random() < dt * (wach ? .5 : .12)) E.auf = uhr + zz(2, 5); const auf = E.auf > uhr; nicken(E, reh ? auf ? -.12 : 1.62 : auf ? 0 : .75, dt, 2.6); if (auf) schauen(E, R, dt, 40); else E.dreh += (Math.sin(uhr * .7 + E.saat * 9) * .25 - (E.dreh || 0)) * Math.min(1, dt * 2); if (E.zeit < 0) { E.was = 'geht'; E.zx = null; } }
    beine(E, E.art, dt);
  }
  function igel(E, dt, R, d) {
    const angst = d < 1.1 + Math.abs(R.v) * .5 || klingel > .6 && d < 6; if (angst) E.zu = uhr + 4; const zu = E.zu > uhr; E.rund = (E.rund || 0) + ((zu ? 1 : 0) - (E.rund || 0)) * Math.min(1, dt * 7); if (!zu) { if (E.zx == null) ziel(E, 1.5, 6); if (E.zx != null && (lauf(E, E.zx, E.zz, .16, dt, 1.5) < .1 || E.fest > .5 || E.zeit < 0)) { E.zx = null; E.fest = 0; E.zeit = 40; } nicken(E, .1 + Math.sin(uhr * 3) * .1, dt); } else E.v = 0; beine(E, 'igel', dt); wegdruecken(E, R, .5);
  }
  function hoernchen(E, dt, R, d) {
    const [bx, by, bz, bg] = E.baum, r = .2 * bg + .05; if (E.was !== 'klettert' && E.was !== 'flieht' && gefahr(E, R, Math.abs(R.v) > .5 ? 7 : 3.4, .8, 16)) { E.was = 'flieht'; E.zeit = 6; }
    if (E.was === 'flieht') { nicken(E, 0, dt); heben(E, -.7, dt); const a = Math.atan2(E.z - bz, E.x - bx); if (lauf(E, bx + Math.cos(a) * r, bz + Math.sin(a) * r, 5, dt, 12) < .22 || E.zeit < 0) { E.was = 'klettert'; E.w = a; E.hoch = 0; E.oben = zz(4, 6.5) * bg; } beine(E, 'hoernchen', dt); return; }
    if (E.was === 'klettert') { const v = E.hoch > E.oben ? 0 : E.halt > uhr ? 0 : 2.3; if (Math.random() < dt * .5 && E.hoch > 1.5) E.halt = uhr + zz(.4, 1.2); E.hoch += v * dt; E.w += v * dt * (E.saat < .5 ? .55 : -.55); E.x = bx + Math.cos(E.w) * (r + .02); E.z = bz + Math.sin(E.w) * (r + .02); E.y = by + E.hoch; E.kurs = Math.atan2(bx - E.x, -(bz - E.z)); E.neig = 1.5; E.v = v; E.ph += v * dt * 40; E.weite = v ? 1 : 0; heben(E, -.4, dt); if (E.hoch > E.oben) E.weg = true; return; }
    if (E.was === 'geht') { heben(E, -.45, dt); nicken(E, 0, dt); const g = lauf(E, E.zx, E.zz, 1.7, dt, 8); E.galopp = 1; beine(E, 'hoernchen', dt); if (g < .12 || E.zeit < 0) { E.was = 'frisst'; E.zeit = zz(1.5, 6); } return; }
    E.v = 0; beine(E, 'hoernchen', dt); heben(E, 0, dt); nicken(E, .35 + Math.sin(uhr * 11) * .12, dt, 9); E.dreh = 0; if (E.zeit < 0) { const a = zz(0, 6.28), l = zz(.8, 4), x = bx + Math.cos(a) * l, z = bz + Math.sin(a) * l; if (untergrund(x, z) === '') { E.zx = x; E.zz = z; E.was = 'geht'; E.zeit = 5; } else E.zeit = 1; }
  }

  // ---------- Arche-Park Witthausbusch: Umrisse aus OpenStreetMap, Arten und Plätze nach der Chronik des Tiergeheges (wie viele Tiere es sind, ist geschätzt)
  const GEHEGE = [
    { n: 'wild', r: 72, m: [-1812, 2170], ring: [[-1796.5, 2133.1], [-1815.9, 2138], [-1838.7, 2142.6], [-1838.4, 2149.5], [-1845.4, 2149.9], [-1845.7, 2143], [-1859.2, 2145.3], [-1862.2, 2187.2], [-1830.3, 2236], [-1776.7, 2234.5], [-1755.1, 2232], [-1754.5, 2229.2], [-1787.3, 2195.3], [-1800.1, 2179.4]], leute: [...Array(9)].map((_, i) => ['reh', i < 2 ? 1.1 + i * .2 : i === 5 ? 1.9 : 1.3 + i * .05, i < 2 ? 1.34 : i > 6 ? .9 : 1.16, i < 2]), scheu: 7 },
    { n: 'wiese', r: 20, m: [-2124, 1998], ring: [[-2117.4, 1985.4], [-2133.6, 1998.5], [-2139.1, 2002.9], [-2129.9, 2013.9], [-2123.2, 2008.1], [-2117.6, 2007.4], [-2113.8, 2003.6], [-2117.5, 1999.9], [-2111, 1994.9], [-2113, 1991.1]], leute: [.2, .5, .8, 1.2, 1.5, 1.8].map((s, i) => ['schaf', s, i === 2 ? .7 : 1]), zahm: 1 },
    { n: 'kletterberg', r: 20, m: [-2094, 1994], ring: [[-2092.5, 1977.6], [-2110.9, 1990.9], [-2111, 1994.9], [-2108.4, 1998.7], [-2104.1, 1999], [-2095.7, 2009], [-2094, 2007.5], [-2091.6, 2010.2], [-2087.4, 2007.1], [-2088.3, 2006], [-2081.6, 2000.7], [-2080, 2002.8], [-2077.3, 2001.6], [-2076.4, 2000.5]], leute: [.1, .3, .45, .6, .75, .9].map((s, i) => ['ziege', s, i > 3 ? .62 : zz(.92, 1.05)]), zahm: 1, felsen: [[-2100.5, 1992.5, 1.15, .8], [-2099, 1993.6, .95, .48], [-2101.9, 1991.6, .85, .38], [-2100, 1991, .7, .26]] },
    { n: 'scharrbereich', r: 20, m: [-2120, 2016], ring: [[-2136, 2019.5], [-2128.1, 2030.3], [-2107.7, 2015], [-2105.9, 2012.7], [-2103, 2009.5], [-2104.1, 2002.8], [-2111.3, 2002], [-2113.8, 2003.6], [-2117.6, 2007.4], [-2123.2, 2008.1], [-2129.9, 2013.9]], leute: [...[.1, .25, .4, .55, .65, .8, .95].map(s => ['huhn', s, zz(.95, 1.1)]), ['pute', .3, 1], ['pute', .8, .92], ...[.1, .4, .7, .9].map(s => ['pente', s, 1]), ...[.2, .4, .6, .8].map(s => ['kaninchen', s, zz(.85, 1.1)])], zahm: .5 }
  ];
  const drin = (P, x, z) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
  const rand = (P, x, z) => { let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], ux = P[i][0] - ax, uz = P[i][1] - az, f = klemme(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1); m = Math.min(m, Math.hypot(x - ax - ux * f, z - az - uz * f)); } return m; };
  const DICK = { pferd: 1.25, kuh: 1.3, reh: .75, schaf: .62, ziege: .6, pute: .35, huhn: .2, pente: .22, kaninchen: .2 }, TEMPO = { pferd: 1.1, kuh: .7, reh: .8, schaf: .55, ziege: .75, pute: .4, huhn: .45, pente: .35, kaninchen: .9 }, SENK = { pferd: 1.34, kuh: 1.08, reh: 1.62, schaf: 1.05, ziege: 1.2, huhn: 1.5, pute: 1.5, pente: 1.5, kaninchen: .5 };
  function gehegeBauen(G) {
    G.tiere = []; const p = (d, n = 60) => { for (let i = 0; i < n; i++) { const a = zz(0, 6.28), r = Math.sqrt(Math.random()) * G.r, x = G.m[0] + Math.cos(a) * r, z = G.m[1] + Math.sin(a) * r; if (drin(G.ring, x, z) && rand(G.ring, x, z) > d && offen(x, z) && !(G.felsen || []).some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + .3)) return [x, z]; } return null; }; G.platz = p;
    for (const [art, saat, gr, bock] of G.leute) { const o = p(DICK[art]); if (o) G.tiere.push({ art, bein: art === 'pferd' || art === 'kuh' ? .35 : ART[art][0], x: o[0], z: o[1], y: hoehe(...o), kurs: zz(0, 6.28), v: 0, saat, gr, bock, was: 'frisst', zeit: zz(1, 14), nick: 0, ph: zz(0, 6) }); }
    if (G.felsen) { // Kletterfelsen, zwei Ziegen stehen oben
      const g = new THREE.Group(), stein = pbr({ color: '#6b675e', roughness: .95 }); for (const [x, z, r, h] of G.felsen) { const k = new THREE.SphereGeometry(1, 18, 12), P = k.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), n = 1 + .11 * Math.sin(a * 5 + x) * Math.cos(c * 4 + z) + .06 * Math.sin(b * 8 + a * 6 + x) + .03 * Math.sin(a * 14 + c * 11); P.setXYZ(i, a * n * r, (b > .62 ? .62 + (b - .62) * .15 : b) * n * h * 1.45, c * n * r * .85); } k.computeVertexNormals(); const m = new THREE.Mesh(k, stein); m.position.set(x, H(x, z), z); m.rotation.y = x * 3; m.castShadow = m.receiveShadow = true; g.add(m); }
      szene.add(G.fels = g); for (const [i, f] of [[0, 0], [1, 1]]) { const E = G.tiere[i], q = G.felsen[f]; if (E) Object.assign(E, { x: q[0], z: q[1], y: H(q[0], q[1]) + q[3] * .93, oben: H(q[0], q[1]) + q[3] * .93, kurs: 2.4 + i * 2 }); }
    }
  }
  function gehegeWeg(G) { if (G.fels) { szene.remove(G.fels); G.fels.traverse(o => o.geometry && o.geometry.dispose()); G.fels = null; } G.tiere = null; }
  function insasse(E, G, dt, R) {
    E.zeit -= dt; const d = Math.hypot(E.x - R.x, E.z - R.z), ok = (x, z) => drin(G.ring, x, z) && rand(G.ring, x, z) > DICK[E.art] * .8 && offen(x, z) && !(G.felsen || []).some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + .25), klein = DICK[E.art] < .4;
    if (E.oben) { nicken(E, 0, dt); schauen(E, R, dt, 40); E.v = 0; beine(E, E.art, dt, E.oben); return; }
    if (G.scheu && d < G.scheu + Math.abs(R.v) && E.was !== 'flieht' || klingel > .6 && d < 14 && E.was !== 'flieht') { let b = null, bd = 0; for (let n = 0; n < 8; n++) { const p = G.platz(DICK[E.art] + .3, 20); if (p && Math.hypot(p[0] - R.x, p[1] - R.z) > bd) { bd = Math.hypot(p[0] - R.x, p[1] - R.z); b = p; } } if (b) { E.was = 'flieht'; [E.zx, E.zz] = b; E.zeit = 5; } }
    if (E.was === 'flieht') { nicken(E, -.1, dt); heben(E, .6, dt); E.dreh = 0; if (lauf(E, E.zx, E.zz, TEMPO[E.art] * 6, dt, 5, ok) < 1 || E.zeit < 0 || E.fest > .5) { E.was = 'frisst'; E.fest = 0; E.zeit = zz(3, 9); } }
    else if (E.was === 'geht') { nicken(E, klein ? Math.sin(E.ph * 2) * .12 : .15, dt, 9); heben(E, 0, dt); schauen(E, R, dt, klein ? 0 : 12); if (lauf(E, E.zx, E.zz, TEMPO[E.art] * (E.eilig ? 1.6 : 1), dt, 2.8, ok) < .3 || E.fest > .7 || E.zeit < 0) { E.was = 'frisst'; E.fest = 0; E.zeit = zz(3, klein ? 8 : 18); E.auf = E.eilig ? uhr + 9 : 0; E.eilig = false; } }
    else {
      E.v = Math.max(0, E.v - dt * 3); if (Math.random() < dt * (d < 14 ? .4 : .1)) E.auf = uhr + zz(2, 6); const auf = E.auf > uhr; nicken(E, auf ? 0 : SENK[E.art] + (klein ? Math.sin(uhr * 9 + E.saat * 30) * .22 : Math.sin(uhr * 2 + E.saat * 30) * .04), dt, klein ? 9 : 2.6); if (auf) schauen(E, R, dt, 25); else E.dreh = (E.dreh || 0) * (1 - Math.min(1, dt * 2));
      if (G.zahm && d < 16 && d > 2.6 && Math.abs(R.v) < 1 && Math.random() < dt * .22 * G.zahm) { const dx = R.x - E.x, dz = R.z - E.z; for (let f = 1; f > .15; f -= .08) { const x = E.x + dx * f, z = E.z + dz * f; if (ok(x, z)) { E.zx = x; E.zz = z; E.was = 'geht'; E.eilig = true; E.zeit = 25; break; } } } // neugierig an den Zaun
      else if (E.zeit < 0) { const p = klein || Math.random() < .6 ? [E.x + zz(-4, 4), E.z + zz(-4, 4)] : G.platz(DICK[E.art]); if (p && ok(...p)) { [E.zx, E.zz] = p; E.was = 'geht'; E.zeit = 25; } else E.zeit = .5; }
    }
    for (const e of G.tiere) if (e !== E) { const dx = E.x - e.x, dz = E.z - e.z, q = dx * dx + dz * dz, m = (DICK[E.art] + DICK[e.art]) * .8; if (q < m * m && q > 1e-4) { const l = Math.sqrt(q), s = (m - l) * Math.min(1, dt * 3), x = E.x + dx / l * s, z = E.z + dz / l * s; if (ok(x, z)) { E.x = x; E.z = z; } } }
    beine(E, E.art, dt); if (E.art === 'kaninchen' && E.v > .2) E.galopp = 1;
  }

  // ---------- Bestand und Bild
  function bestand(R, zeit) {
    const neu = !zuletzt || Math.hypot(zuletzt[0] - R.x, zuletzt[1] - R.z) > 90; zuletzt = [R.x, R.z]; const fern = E => Math.hypot(E.x - R.x, E.z - R.z) > WEIT + 22; katzen = katzen.filter(K => !fern(K) && !K.weg); wild = wild.filter(E => !fern(E) && !E.weg);
    if (!startKatze && fertigUm(0, 0, 40) && Math.hypot(R.x, R.z) < 60) { startKatze = true; const s = Math.sin(R.kurs), c = -Math.cos(R.kurs); for (const [a, b] of [[4.2, 1.7], [4.2, -1.7], [3.2, 2.2], [5.5, -2.4], [6.5, 1.5]]) { const x = R.x + s * a - c * b, z = R.z + c * a + s * b; if (offen(x, z) && !bahn(x, z)) { katzen.push(neueKatze(x, z, { saat: .21, pose: 'S', zahm: .1, zeit: 60, kurs: Math.atan2(R.x - x, -(R.z - z)) })); break; } } } // am Heißener Marktplatz wartet eine Tuxedo-Katze
    const ziel = Math.round(4 * VIEL * (zeit === 3 ? .4 : 1)); for (let n = 0; n < (neu ? 14 : 2) && katzen.length < ziel; n++) { const K = katzenplatz(R, neu ? 9 : 38, 66); if (K) katzen.push(K); }
    for (let n = 0; n < (neu ? 30 : 2); n++) wildSetzen(R, zeit, neu);
    for (const G of GEHEGE) { const d = Math.hypot(R.x - G.m[0], R.z - G.m[1]); if (!G.tiere && d < G.r + (G.weit || 75) && fertigUm(G.m[0], G.m[1], G.r)) gehegeBauen(G); else if (G.tiere && d > G.r + (G.weit || 75) + 35) gehegeWeg(G); }
  }
  /** Stimmen aus der Nähe */
  function stimme(R, zeit) {
    const l = []; for (const G of GEHEGE) if (G.tiere) for (const E of G.tiere) { const d = Math.hypot(E.x - R.x, E.z - R.z), s = { schaf: 'schaf', ziege: 'ziege', huhn: 'huhn', pute: 'pute', pente: 'ente', kuh: 'kuh', pferd: Math.random() < .5 ? 'schnauben' : 'pferd' }[E.art]; if (s && d < (G.weit ? 90 : 55) && (zeit !== 2 || Math.random() < .1)) l.push([s, d, E]); } for (const E of wild) if (E.art === 'fuchs' && zeit === 2 && Math.random() < .2) l.push(['fuchs', Math.hypot(E.x - R.x, E.z - R.z), E]); for (const K of katzen) if (K.was === 'ruht' && Math.random() < .12) l.push(['miau', Math.hypot(K.x - R.x, K.z - R.z), K]);
    if (l.length) { const [s, d, E] = nehmen(l), a = Math.atan2(E.x - R.x, -(E.z - R.z)) - R.kurs; Klang.rufen(s, d, Math.sin(a)); } return zz(3, 9);
  }
  /** Jedes Bild; R = Rad des Spielers */
  function bild(dt, R, zeit) {
    if (!netze) return; uhr += dt; klingel = Math.max(0, klingel - dt * .7); if (Math.abs(R.v) > .4 || R.halt == null) R.halt = uhr; if (uhr > suche) { suche = uhr + .5; bestand(R, zeit); } if (uhr > ruf) ruf = uhr + stimme(R, zeit);
    const T = netze; for (const k in T) T[k].leer(R.x, R.z); fleck.position.set(T.katze.x, 0, T.katze.z); fleck.count = 0;
    for (const K of katzen) { katze(K, dt, R); T['katze' + K.pose].dazu(K, hub(K)); flecken(K, 'katze' + K.pose); } for (const E of wild) { wildtier(E, dt, R); T[E.art].dazu(E, hub(E)); flecken(E, E.art); }
    for (const G of GEHEGE) if (G.tiere) for (const E of G.tiere) { insasse(E, G, dt, R); T[E.art].dazu(E, hub(E)); flecken(E, E.art); if (E.bock) T.geweih.dazu(E, hub(E)); }
    for (const E of Rennbahn.pferde(dt, R, zeit)) { T.pferd.dazu(E, E.hub); if (E.reiter) { const s = E.saat; E.saat = E.rs; T.reiter.dazu(E, E.hub); E.saat = s; } if (Math.abs(E.x - R.x) + Math.abs(E.z - R.z) < 90) flecken(E, 'pferd'); }
    for (const k in T) T[k].fertig(); fleck.visible = fleck.count > 0; fleck.instanceMatrix.needsUpdate = true;
  }
  return { laden, bild, klingeln: () => { klingel = 1; }, GEHEGE, get fleck() { return fleck; }, neueKatze, streicheln, get katzen() { return katzen; }, get wild() { return wild; }, get netze() { return netze; } };
})();
