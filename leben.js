'use strict';
// Leben in der Stadt: Spaziergänger, Wartende, Leute auf Bänken, Hunde, andere Radfahrer, Enten, Schwäne, Tauben und Möwen. Alles nur rund um den Spieler und nur auf dem eigenen Gerät.
const Leben = (() => {
  const VIEL = FERN || stufe === 'niedrig' ? .45 : stufe === 'mittel' ? .7 : 1, MAX = Math.round(34 * VIEL), WEIT = FERN ? 85 : 115, NAH = FERN ? 10 : 20;
  const zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0], wink = d => Math.atan2(Math.sin(d), Math.cos(d));
  let netze = null, leute = [], hunde = [], raeder = [], voegel = [], enten = [], uhr = 0, suche = 0, zuletzt = null, klingel = 0;
  // Wie belebt ist welcher Weg? (Leute je 100 m)
  const DICHTE = { [HAUPT]: .5, [WOHN]: .45, [ZUFAHRT]: .1, [FUSS]: 1.1, [PFAD]: .8, [FUSSZONE]: 5 };
  const gehbar = w => DICHTE[w.k] && (w.k > WOHN || w.gl || w.gr), fahrbar = (w, r = 1) => !(w.einbahn && r < 0 && w.k <= WOHN) && (w.k === RADWEG || w.k === WOHN || w.k === ZUFAHRT && w.b > 3 || w.k === HAUPT || w.k === FUSS && w.b >= 3);

  // ---------- Formen
  const GELENK = `attribute float teil;attribute vec4 iP;varying float vTeil,vSaat;varying vec3 vO;
    void dr(inout vec3 p,inout vec3 n,float y,float a){float c=cos(a),s=sin(a);p.y-=y;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p.y+=y;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}`;
  // iP = Schrittphase, Schrittweite, Sitzen (1) oder Schirm in der Hand (-1), Zufall. Positive Winkel schwingen nach vorn (-z).
  const GANG = `vec3 objectNormal=normal,p_=position;vTeil=teil;vSaat=iP.w;vO=position;{float se=p_.x<0.?-1.:1.,ph=iP.x+(se<0.?3.14159:0.),w=iP.y,si=max(iP.z,0.),sh=p_.x>0.?max(-iP.z,0.):0.;
    bool bein=teil>2.5&&teil<4.5,hand=teil>.5&&teil<1.5&&p_.y<1.,henkel=teil>4.5&&p_.x>.2;
    if(bein){float b=smoothstep(.99,.84,p_.y)*smoothstep(0.,.05,abs(p_.x)),k=smoothstep(.57,.43,p_.y);dr(p_,objectNormal,.50,-k*(w*(.14+1.0*pow(max(cos(ph),0.),1.5))+si*1.5));dr(p_,objectNormal,.92,b*(sin(ph)*w*.46+si*1.48));}
    else if(teil<.5||hand||henkel){float a=hand||henkel?1.:smoothstep(.165,.205,abs(p_.x))*smoothstep(1.47,1.36,p_.y)*smoothstep(.78,.82,p_.y),u=hand||henkel?1.:a*smoothstep(1.17,1.08,p_.y);dr(p_,objectNormal,1.13,u*(.16+w*.30*(1.-sh)+si*.75+sh*1.75));dr(p_,objectNormal,1.39,a*(-sin(ph)*w*.50*(1.-sh)+si*.35+sh*.35));
      if(a<.5&&position.y<.95)dr(p_,objectNormal,.95,smoothstep(.95,.62,position.y)*(sin(iP.x)*w*.36*clamp(position.x*9.,-1.,1.)+si*1.45*smoothstep(.95,.80,position.y))*step(.5,1.-a));if(henkel&&(si+sh>.5||iP.w>=12.))p_=vec3(.2,1.,0.);}
    p_.y-=w*.028*pow(sin(iP.x),2.)+si*.42;}`;
  const FLUG = `vec3 objectNormal=normal,p_=position;vTeil=teil;vSaat=iP.w;vO=position;{float f=iP.y;
    if(teil>2.5){float s=p_.x<0.?-1.:1.,l=abs(p_.x)-.03,a=sin(iP.x)*.95+.15;vec3 zu=vec3(s*(.046+l*.02),.142-l*.05,-.03+l*.52+position.z*.35),of=vec3(s*(.03+l*cos(a)),p_.y+l*sin(a),p_.z);p_=mix(zu,of,f);objectNormal=normalize(mix(vec3(s,.6,0.),vec3(-s*sin(a),cos(a),0.),f));}
    else{if(teil>1.5&&position.y<.09)p_=mix(p_,vec3(p_.x,.07+p_.y*.2,.05),f);dr(p_,objectNormal,.10,iP.z*(1.-f)*smoothstep(.09,.13,p_.y));}}`;
  const LAUF = `vec3 objectNormal=normal,p_=position;vTeil=teil;vSaat=iP.w;vO=position;{float b=smoothstep(.40,.26,p_.y),v=p_.z<0.?1.:-1.,se=p_.x<0.?-1.:1.;dr(p_,objectNormal,.40,0.);p_.z-=sin(iP.x+(v*se>0.?0.:3.14159))*iP.y*.13*b;p_.y+=max(0.,cos(iP.x+(v*se>0.?0.:3.14159)))*iP.y*.05*smoothstep(.2,.0,position.y);if(p_.z>.27)p_.x+=sin(uZeit*9.+iP.w*20.)*.05*(p_.z-.27)*8.;}`;
  const RUHE = 'vec3 objectNormal=normal,p_=position;vTeil=teil;vSaat=iP.w;vO=position;';
  const KOPF = 'varying float vTeil,vSaat;varying vec3 vO;';
  function stoff(name, beweg, farbe, rau = '.8') {
    const an = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (s.vertexShader.includes('uZeit') ? '' : 'uniform float uZeit;') + GELENK).replace('#include <beginnormal_vertex>', beweg).replace('#include <begin_vertex>', 'vec3 transformed=p_;'); };
    const m = pbr({}, s => { an(s); einsetzen(s, `gSchnee=0.;vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=vec3(.5);float ra=${rau},me=0.,z=vSaat;int t=int(vTeil+.5);${farbe}gRaum=mix(.55,1.,smoothstep(.0,.35,vO.y));gGlanz=.03;alb*=1.-uNass*.2;if(z>=5.&&z<12.)em+=alb*uFlut*.75;`, KOPF + 'uniform float uFlut;'); }, name);
    const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); tiefe.onBeforeCompile = s => { s.uniforms.uZeit = U.uZeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;' + GELENK).replace('#include <begin_vertex>', beweg + 'vec3 transformed=p_;'); }; tiefe.customProgramCacheKey = () => 'tiefe' + name;
    return { m, tiefe };
  }
  const MENSCH = `const vec3 J[10]=vec3[10](vec3(.02,.03,.07),vec3(.10,.10,.11),vec3(.26,.03,.03),vec3(.05,.10,.06),vec3(.30,.24,.15),vec3(.02,.07,.16),vec3(.33,.32,.30),vec3(.10,.045,.02),vec3(.42,.22,.02),vec3(.13,.05,.12));const vec3 HO[5]=vec3[5](vec3(.025,.04,.09),vec3(.015,.016,.02),vec3(.13,.10,.065),vec3(.06,.065,.07),vec3(.05,.08,.15));const vec3 HR[6]=vec3[6](vec3(.018,.011,.007),vec3(.055,.028,.013),vec3(.18,.10,.04),vec3(.30,.29,.28),vec3(.012,.012,.013),vec3(.11,.035,.012));const vec3 HT[4]=vec3[4](vec3(.55,.33,.23),vec3(.46,.26,.17),vec3(.24,.12,.07),vec3(.60,.38,.28));
    const vec3 TR[7]=vec3[7](vec3(.50,.02,.02),vec3(.03,.12,.42),vec3(.62,.62,.60),vec3(.66,.42,.01),vec3(.02,.24,.07),vec3(.60,.20,.01),vec3(.60,.62,.62));const vec3 KI[8]=vec3[8](vec3(.60,.05,.05),vec3(.05,.22,.55),vec3(.70,.45,.02),vec3(.08,.38,.12),vec3(.62,.12,.34),vec3(.04,.38,.42),vec3(.65,.24,.02),vec3(.26,.10,.42));
    bool warn=z>2.&&z<3.,sp=z>=5.&&z<12.,ki=z>=12.,rett=z>4.&&z<5.,blau=z>3.&&z<4.;int hi=int(fract(z*5.1)*6.);if(hi==3&&z>=5.)hi=1;vec3 tr=TR[clamp(int(z)-5,0,6)];/* 2–3 Müllabfuhr, 3–4 Paketboten (dienste.js), 5–9 Mannschaften, 10 Torwart, 11 Tennis, ab 12 Kinder (sport.js) */if(sp&&t==3){float y=vO.y;if(y>.56)alb=int(z)==11?vec3(.62):mix(tr*.35,vec3(.02),step(6.,z)*step(z,8.));else if(y>.36||int(z)==11)alb=HT[int(fract(z*13.7)*4.)];else alb=mix(tr,vec3(.6),step(abs(y-.33),.014));ra=.8;}else if(sp&&t==0){alb=tr*(.88+.24*fbm(vO.xy*18.+z*9.));if(int(z)<10)alb=mix(alb,vec3(.6)-tr*.55,step(abs(vO.x),.045)*step(abs(vO.y-1.24),.05)*step(0.,vO.z));ra=.7;}else if(ki&&t==0){alb=KI[int(fract(z*7.31)*8.)]*(.86+.28*fbm(vO.xy*22.+z*9.));if(fract(z*3.7)<.4)alb=mix(alb,KI[int(fract(z*9.13)*8.)],step(.5,fract(vO.y*9.)));ra=.85;}else if(rett&&(t==0||t==3)){float y=vO.y;vec3 g=vec3(.62,.66,.05),s=vec3(.58);bool san=z>4.4&&z<4.7;alb=t==0?(san?vec3(.52,.025,.02):vec3(.012,.016,.030)):(san?vec3(.45,.022,.018):vec3(.014,.017,.026));if(t==0){float q=min(abs(y-1.03),abs(y-1.24));if(z<4.7){alb=mix(alb,g,step(q,.034));alb=mix(alb,s,step(q,.013));}else alb=mix(alb,s,step(abs(y-1.26),.03)*step(abs(vO.x),.15));}else if(z<4.7){alb=mix(alb,g,step(abs(y-.30),.034));alb=mix(alb,s,step(abs(y-.30),.013));}alb*=.88+.24*fbm(vO.xy*24.+z*9.);ra=.85;}
    else if(t==0){alb=warn?vec3(.75,.15,.008):blau?vec3(.018,.045,.10):J[int(fract(z*7.31)*10.)];float r=length(vO.xz*vec2(1.,1.2));if(warn)alb=mix(alb,vec3(.62),step(min(abs(vO.y-1.20),abs(vO.y-1.02)),.026));else if(!blau&&fract(z*3.7)<.3)alb=mix(alb,vec3(.42),step(abs(vO.y-1.22),.035)*step(abs(vO.x),.17));alb*=.86+.28*fbm(vO.xy*22.+z*9.);if(vO.z<-.07&&abs(vO.x)<.007)alb*=.45;ra=.85;}
    else if(t==1){alb=HT[int(fract(z*13.7)*4.)];if(vO.y>1.5&&vO.z<-.04){float e=length(vec2(abs(vO.x)-.031,(vO.y-1.655)*1.5));alb=mix(alb,vec3(.55),smoothstep(.015,.010,e));alb=mix(alb,vec3(.02),smoothstep(.010,.007,e));alb=mix(alb,HR[hi],smoothstep(.006,.003,abs(vO.y-1.683+abs(abs(vO.x)-.034)*.25))*step(abs(abs(vO.x)-.034),.021));alb=mix(alb,vec3(.42,.10,.09),smoothstep(.007,.003,abs(vO.y-1.578))*step(abs(vO.x),.024));}ra=.5;gGlanz=.04;}
    else if(t==2){alb=HR[hi]*(.75+.5*fbm(vec2(atan(vO.x,vO.z)*14.,vO.y*5.)));ra=.55;}
    else if(t==3){alb=(warn?mix(vec3(.75,.15,.008),vec3(.62),step(min(abs(vO.y-.38),abs(vO.y-.26)),.024)):blau?vec3(.025,.028,.034):HO[int(fract(z*11.9)*5.)])*(.85+.3*fbm(vO.xy*30.));ra=.9;}
    else if(t==4){alb=fract(z*17.)<.4?vec3(.42,.41,.38):vec3(.035,.025,.02);if(vO.y<.02)alb=vec3(.3);ra=.6;}
    else{alb=ki?KI[int(fract(z*23.3)*8.)]:J[int(fract(z*23.3)*10.)]*.8;ra=.6;}`;
  const GEFIEDER = {
    ente: 'bool er=fract(z*7.)<.55;if(t==0){alb=er?mix(vec3(.30,.29,.27),vec3(.10,.045,.03),smoothstep(-.03,-.10,vO.z)):vec3(.17,.105,.06)*(.6+.8*step(.5,fbm(vO.xz*60.)));if(vO.z>.16)alb=er?vec3(.03):alb*1.4;}else if(t==1)alb=er?mix(vec3(.6),vec3(.01,.09,.045),smoothstep(.168,.176,vO.y)):vec3(.16,.10,.06);else alb=er?vec3(.42,.36,.05):vec3(.36,.17,.04);ra=.5;',
    schwan: 'alb=t==0?vec3(.80,.79,.75)*(.9+.12*fbm(vO.zy*24.)):mix(vec3(.62,.19,.03),vec3(.02),step(-.525,vO.z));ra=.7;',
    taube: 'bool mo=z>2.;alb=t==0?vec3(.14,.15,.175):t==1?mix(vec3(.05,.10,.08),vec3(.10,.10,.13),smoothstep(.16,.20,vO.y)):t==2?vec3(.32,.10,.08):vec3(.19,.20,.225)*(1.-.75*step(.6,fract(abs(vO.z-.02)*17.))*step(.5,1.-step(.12,abs(vO.x))))*(1.-.6*step(.24,abs(vO.x)));if(mo)alb=t==3?mix(vec3(.55,.56,.58),vec3(.03),step(.27,abs(vO.x))):t==2?vec3(.55,.33,.03):vec3(.78);ra=.7;',
    hund: 'vec3 a=fract(z*7.)<.3?vec3(.022,.018,.016):fract(z*7.)<.6?vec3(.20,.11,.045):fract(z*7.)<.8?vec3(.36,.27,.17):vec3(.10,.05,.025);alb=t==2?vec3(.01):a*(.8+.4*fbm(vO.zy*26.));if(t==0&&fract(z*3.)<.4)alb=mix(alb,vec3(.55),smoothstep(.36,.30,vO.y)*.8);ra=.85;'
  };
  class Truppe { // gleiche Figuren in einem Zeichenaufruf
    constructor(d, st, max) {
      const g = netzAus(d); g.setAttribute('teil', new THREE.BufferAttribute(auspacken(d.t, Uint8Array), 1)); this.iP = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.iP.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.iP);
      const m = this.m = new THREE.InstancedMesh(g, st.m, max); m.customDepthMaterial = st.tiefe; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; this.max = max; szene.add(m);
    }
    leer(x, z) { this.n = 0; this.x = Math.round(x / 200) * 200; this.z = Math.round(z / 200) * 200; }
    /** kurs wie beim Rad: 0 = Norden, vorne ist -z */
    dazu(x, y, z, kurs, gr, a, b, c, d, nick = 0) { if (this.n >= this.max) return; const A = this.m.instanceMatrix.array, k = this.n * 16, co = Math.cos(kurs) * gr, si = Math.sin(kurs) * gr, cn = Math.cos(nick), sn = Math.sin(nick); A[k] = co; A[k + 1] = 0; A[k + 2] = si; A[k + 3] = 0; A[k + 4] = -si * sn; A[k + 5] = gr * cn; A[k + 6] = co * sn; A[k + 7] = 0; A[k + 8] = -si * cn; A[k + 9] = -gr * sn; A[k + 10] = co * cn; A[k + 11] = 0; A[k + 12] = x - this.x; A[k + 13] = y; A[k + 14] = z - this.z; A[k + 15] = 1; this.iP.array.set([a, b, c, d], this.n * 4); this.n++; }
    fertig() { const m = this.m; m.position.set(this.x, 0, this.z); m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; this.iP.needsUpdate = true; } }
  }
  async function laden() {
    const D = await json('bilder/leute.json'), me = stoff('mensch', GANG, MENSCH), T = {}; for (const a of ['mann', 'frau', 'wanderer', 'schuelerin']) { const ranzen = a === 'wanderer' || a === 'schuelerin'; T[a] = new Truppe(D[a], me, ranzen ? 16 : 24); T[a + 'F'] = new Truppe(D[a + 'F'], me, ranzen ? MAX : MAX + 40); }
    for (const [a, b, n] of [['ente', RUHE, 14], ['schwan', RUHE, 4], ['taube', FLUG, 30], ['hund', LAUF, 6]]) T[a] = new Truppe(D[a], stoff(a, b, GEFIEDER[a]), n);
    const s = T.schirm = new THREE.InstancedMesh(form([[new THREE.CylinderGeometry(.03, .56, .2, 10, 1, true), '#ffffff', [.12, 2.04, -.09], [1, 1, 1], [.5, 0, 0], [.12, 0, .08]], [rohr, '#22262a', [.18, 1.69, -.205], [.008, .86, .008], [.4, .6, 0], [.268, 0, .143]]]), dingMat.clone(), MAX); s.material = schirmStoff(); s.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); s.frustumCulled = false; s.castShadow = true; s.count = 0; s.visible = false; szene.add(s); netze = T;
  }
  const schirmStoff = () => pbr({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }, null, 'schirm');

  // ---------- Wege finden
  const stueck = (w, i) => Math.hypot(w.p[i + 1][0] - w.p[i][0], w.p[i + 1][1] - w.p[i][1]);
  /** Zufällige Stelle auf passenden Wegen zwischen a und b Metern Entfernung, nach Belebtheit gewichtet */
  function stelle(x, z, a, b, gewicht) {
    let sum = 0, wahl = null; for (const T of kacheln.values()) { if (!T.fertig || !T.wege || abstand(T, x, z) > b) continue; for (const w of T.wege) { const g = w.belag === Rennbahn.SAND ? 0 : gewicht(w); if (!g) continue; for (let i = 0; i < w.p.length - 1; i++) { const p = w.p[i], q = w.p[i + 1], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, d = Math.hypot(mx - x, mz - z); if (d < a || d > b) continue; const m = g * Math.min(60, stueck(w, i)); sum += m; if (Math.random() * sum < m) wahl = { T, w, i }; } } }
    if (wahl) { wahl.f = Math.random() * stueck(wahl.w, wahl.i); wahl.r = Math.random() < .5 ? 1 : -1; wahl.dichte = sum / 100; } return wahl;
  }
  /** Summe der Gewichte im Umkreis, je hundert Meter Straße */
  function summe(x, z, b, gewicht) { let sum = 0; for (const T of kacheln.values()) { if (!T.fertig || !T.wege || abstand(T, x, z) > b) continue; for (const w of T.wege) { const g = gewicht(w); if (g) for (let i = 0; i < w.p.length - 1; i++) { const p = w.p[i], q = w.p[i + 1]; if (Math.hypot((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z) < b) sum += g * stueck(w, i); } } } return sum / 100; }
  /** Stellen, an denen Straßen von außen in den Umkreis b führen, je Fahrtrichtung eine */
  function eintritte(x, z, b, passt) {
    const l = []; for (const T of kacheln.values()) { if (!T.fertig || !T.wege || abstand(T, x, z) > b) continue; for (const w of T.wege) { if (!passt(w)) continue; for (let i = 0; i < w.p.length - 1; i++) { const [ax, az] = w.p[i], dx = w.p[i + 1][0] - ax, dz = w.p[i + 1][1] - az, A = dx * dx + dz * dz, B = (ax - x) * dx + (az - z) * dz, C = (ax - x) ** 2 + (az - z) ** 2 - b * b, D = B * B - A * C; if (A < .01 || D <= 0) continue; for (const s of [-1, 1]) { const t = (-B + s * Math.sqrt(D)) / A; if (t >= 0 && t <= 1 && passt(w, -s)) l.push({ T, w, i, r: -s, f: t * Math.sqrt(A) }); } } } } return l;
  }
  /** Am Ende eines Weges: welcher geht hier weiter? */
  function anschluss(x, z, h, passt, alt) {
    const l = [], da = new Set(); for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const T = kachelBei(x + dx, z + dz); if (!T || !T.wege || da.has(T)) continue; da.add(T);
      for (const w of T.wege) { if (!passt(w)) continue; for (let i = 0; i < w.p.length; i++) { if (Math.abs(w.p[i][0] - x) > .7 || Math.abs(w.p[i][1] - z) > .7 || Math.abs((w.h ? w.h[i] : H(x, z)) - h) > 1.2) continue; if (i < w.p.length - 1 && passt(w, 1)) l.push({ T, w, i, r: 1, f: 0 }); if (i > 0 && passt(w, -1)) l.push({ T, w, i: i - 1, r: -1, f: stueck(w, i - 1) }); } } }
    const n = l.filter(q => q.w !== alt.w || q.r === alt.r && Math.abs(q.i - alt.i) > 1); return n.length ? n : null;
  }
  const richtung = q => { const a = q.w.p[q.i], b = q.w.p[q.i + 1]; return Math.atan2((b[0] - a[0]) * q.r, -(b[1] - a[1]) * q.r); };
  /** Am Ende von q: null = hier hört die Straße auf, false = keine passende Richtung, sonst das nächste Wegstück */
  function wahl(q, vorn, passt, geradeaus, innen) {
    const j = innen ? q.i + (vorn ? 1 : 0) : vorn ? q.w.p.length - 1 : 0, [x, z] = q.w.p[j], h = q.w.h ? q.w.h[j] : H(x, z), k = richtung(q); let a = anschluss(x, z, h, passt, q); if (innen) a = [...(a || []).filter(e => !e.w.kreis), { T: q.T, w: q.w, i: q.i + q.r, r: q.r, f: vorn ? 0 : stueck(q.w, q.i - 1) }]; if (!a) return null;
    if (q.w.kreis && geradeaus === true && !q.ziel) { const raus = a.filter(e => !e.w.kreis), rund = a.filter(e => e.w.kreis); if (raus.length && rund.length) a = Math.random() < .45 ? raus : rund; } // im Kreisverkehr an jeder Ausfahrt neu entscheiden
    if (geradeaus === true && passt.menge && !q.ziel) { let g = a.map(e => { const d = Math.abs(wink(richtung(e) - k)); return d > 2.3 ? 0 : (passt.menge(e.w) + 4) * (d < .5 ? 1.5 : d < 1.2 ? 1 : .8); }), r = Math.random() * g.reduce((s, v) => s + v, 0); if (!r) return false; const i = g.findIndex(v => v && (r -= v) <= 0); return a[i < 0 ? g.findIndex(v => v) : i]; } // Autos: dorthin, wo viel gefahren wird, geht es öfter
    if (geradeaus) { const Z = q.ziel; /* wer ein Ziel hat, biegt dorthin ab */ a = a.map(e => [Z ? Math.abs(wink(richtung(e) - Math.atan2(Z[0] - x, z - Z[1]))) * .75 + (Math.abs(wink(richtung(e) - k)) > 2.2 ? 3 : 0) + Math.random() * .1 : Math.abs(wink(richtung(e) - k)) + Math.random() * .9 + (e.w.n && e.w.n === q.w.n ? -.5 : 0), e]).filter(e => geradeaus === true ? e[0] < (Z ? 3 : 2.3) : Math.abs(wink(richtung(e[1]) - k)) < geradeaus).sort((u, v) => u[0] - v[0]).map(e => e[1]).slice(0, 1); if (!a.length) return false; } else { const g = a.filter(e => Math.abs(wink(richtung(e) - k)) < 2.4); if (g.length) a = g; }
    return nehmen(a);
  }
  /** Geht am nächsten Punkt eines Kreisverkehrs eine Straße ab? Der Ring ist in den Karten oft ein einziger Weg, die Ausfahrten liegen mittendrin */
  function ausfahrt(q, vorn, passt) {
    const j = q.i + (vorn ? 1 : 0), M = q.w.raus ||= new Map(), A = M.get(passt) || M.set(passt, []).get(passt); if (A[j] != null) return A[j]; const [x, z] = q.w.p[j], a = anschluss(x, z, q.w.h ? q.w.h[j] : H(x, z), passt, q), da = !!a && a.some(e => !e.w.kreis);
    if (da || [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([u, v]) => kachelBei(x + u, z + v)?.wege)) A[j] = da; return da;
  }
  /** Der Weg der nächsten Meter als gerade Stücke: s = Abstand, kurs, w, neu = hier beginnt ein anderer Weg. Die Richtung an Kreuzungen steht damit fest (q.dann), so kann ein Wagen rechtzeitig blinken */
  function voraus(q, weit, passt) {
    const c = { T: q.T, w: q.w, i: q.i, r: q.r, f: q.f, ziel: q.ziel }, L = []; let s = 0, D = 0, neu = false; if (q.f < 0 || q.f > stueck(q.w, q.i)) return L;
    while (s < weit && L.length < 60) {
      const o = punkt(c), l = stueck(c.w, c.i), rest = c.r > 0 ? l - c.f : c.f; L.push({ s, kurs: richtung(c), w: c.w, T: c.T, x: o.x, z: o.z, neu }); s += rest; neu = false; const innen = c.r > 0 ? c.i < c.w.p.length - 2 : c.i > 0; if (innen && !(c.w.kreis && ausfahrt(c, c.r > 0, passt))) { c.i += c.r; c.f = c.r > 0 ? 0 : stueck(c.w, c.i); continue; }
      const vorn = c.r > 0; let d = (q.dann ||= [])[D]; if (!gilt(d, c, vorn)) { q.dann.length = D; const e = wahl(c, vorn, passt, true, innen); if (!e) break; q.dann.push(d = { alt: c.w, i: c.i, vorn, ziel: c.ziel, e }); } D++; neu = d.e.w !== c.w; c.T = d.e.T; c.w = d.e.w; c.i = d.e.i; c.r = d.e.r; c.f = d.e.f;
    } return L;
  }
  const gilt = (d, q, vorn) => !!d && d.alt === q.w && d.i === q.i && d.vorn === vorn && d.ziel === q.ziel && !d.e.T.weg;
  /** q auf seinem Weg um s Meter weiterschieben; false, wenn es nicht weitergeht */
  function weiter(q, s, passt, geradeaus) { // geradeaus: true oder größter Knick (Gleise)
    q.f += s * q.r;
    for (let n = 0; n < 8; n++) {
      const l = stueck(q.w, q.i); if (q.f >= 0 && q.f <= l) return true; const vorn = q.f > l, rest = vorn ? q.f - l : -q.f;
      const innen = vorn ? q.i < q.w.p.length - 2 : q.i > 0; if (innen && !(geradeaus === true && q.w.kreis && ausfahrt(q, vorn, passt))) { q.i += vorn ? 1 : -1; q.f = vorn ? rest : stueck(q.w, q.i) - rest; continue; }
      const D = q.dann && q.dann.shift(); let e; if (gilt(D, q, vorn)) e = D.e; else { q.dann = null; e = wahl(q, vorn, passt, geradeaus, innen); if (e === null) { q.r = -q.r; q.f = vorn ? l : 0; return !geradeaus; } if (!e) return false; }
      q.T = e.T; q.w = e.w; q.i = e.i; q.r = e.r; q.f = e.f + rest * e.r;
    } return true;
  }
  const punkt = q => { const a = q.w.p[q.i], b = q.w.p[q.i + 1], l = stueck(q.w, q.i) || 1, f = Math.min(1, Math.max(0, q.f / l)), ux = (b[0] - a[0]) / l * q.r, uz = (b[1] - a[1]) / l * q.r; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, ux, uz, h: q.w.h ? q.w.h[q.i] + (q.w.h[q.i + 1] - q.w.h[q.i]) * f : null }; };
  const hoehe = (x, z, h) => h != null ? fahrflaeche(x, z, h + .2).y + .11 : H(x, z) + (untergrund(x, z) === 'strasse' ? .11 : .03);

  // ---------- Menschen
  /** Abstand von der Wegmitte: auf dem Gehweg neben der Straße, sonst rechts auf dem Weg */
  const spur = (q, eigen) => q.w.k <= WOHN ? (q.w.b / 2 + 1.35) * (!q.w.gl === !q.w.gr ? eigen.seite * q.r : q.w.gr ? 1 : -1) : Math.max(.15, Math.min(1.6, q.w.b / 2 - .45)) * eigen.streu;
  function person(q, mit) {
    const art = Math.random() < .46 ? 'frau' : q.w.k === PFAD && Math.random() < .5 ? 'wanderer' : 'mann', P = { q, art, gr: zz(.92, 1.05) * (art === 'frau' ? .96 : 1), tempo: zz(1.05, 1.5), ph: Math.random() * 6, saat: Math.random(), seite: Math.random() < .5 ? 1 : -1, streu: zz(.25, 1), aus: 0, weite: 1, v: 0, sitz: 0 };
    if (mit) { P.zu = mit; P.tempo = mit.tempo; } const o = punkt(q), s = spur(q, P) + (mit ? .65 : 0); P.x = o.x - o.uz * s; P.z = o.z + o.ux * s; P.kurs = Math.atan2(o.ux, -o.uz); P.y = hoehe(P.x, P.z, o.h); return P;
  }
  /** Auf Plätzen ohne eingezeichnete Wege: quer über das Pflaster von Punkt zu Punkt */
  /** Ausgerundete Ecken und Einmündungen (fb, Zwanzigstel Meter) gehören zur Fahrbahn */
  const aufEcke = (T, x, z) => { if (!T.fb) return false; const u = (x - T.kx * K) * 20, v = (z - T.kz * K) * 20; for (const r of T.fb) { if (Math.abs(r[0] - u) > 900 || Math.abs(r[1] - v) > 900) continue; let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > v !== r[j + 1] > v && u < (r[j] - r[i]) * (v - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; if (c) return true; } return false; };
  /** Wer plaudert und ein Auto aufhält, geht nach kurzer Zeit von der Fahrbahn auf den nächsten freien Fleck */
  function platzMachen(P, dt) {
    if (!P.raus) {
      if ((P.takt = (P.takt | 0) + 1) % 10) return false; const vor = Verkehr.fahrzeuge.some(A => { const dx = P.x - A.x, dz = P.z - A.z; if (dx * dx + dz * dz > 200 || Math.abs(P.y - A.y) > 1.8 || A.v > 1.5) return false; const s = Math.sin(A.kurs), c = -Math.cos(A.kurs), v = dx * s + dz * c; return v > -2 && v < 12 && Math.abs(dz * s - dx * c) < 2.3; });
      P.steht = vor ? (P.steht || 0) + dt * 10 : 0; if (P.steht < 1.8) return false;
      for (let r = 1; r < 14 && !P.raus; r += .8) for (let n = 0; n < 14; n++) { const a = n * .4488 + P.saat, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, u = untergrund(x, z); if (u !== 'haus' && u !== 'wasser' && !fahrbahn(x, z)) { P.raus = [x, z]; break; } }
      if (!P.raus) { P.weg = true; return false; }
    }
    const dx = P.raus[0] - P.x, dz = P.raus[1] - P.z, d = Math.hypot(dx, dz), g = Math.min(d, 1.5 * dt); if (d < .1) { P.raus = null; P.steht = 0; return false; }
    P.x += dx / d * g; P.z += dz / d * g; P.y = H(P.x, P.z) + (untergrund(P.x, P.z) === 'strasse' ? .11 : .03); P.kurs += wink(Math.atan2(dx, -dz) - P.kurs) * Math.min(1, dt * 6); P.v = 1.5; P.weite += (1 - P.weite) * Math.min(1, dt * 7); P.ph += P.v * dt * 4.3 / P.gr; return true;
  }
  const imTrog = (x, z) => { const T = kachelBei(x, z); return !!T && !!T.troege && T.troege.length > 0 && Trog.grund(T, x, z) != null; }, gepflastert = (x, z) => untergrund(x, z) === 'strasse' && !imTrog(x, z) && !fahrbahn(x, z) && !Sport.feld(x, z), fahrbahn = (x, z) => { for (const T of kacheln.values()) if (T.wege && abstand(T, x, z) < 1 && aufEcke(T, x, z)) return true; let nah = false; naechsterWeg(x, z, w => { if (w.k > ZUFAHRT || nah) return false; const r = w.b / 2 + .6; for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], ux = w.p[i][0] - ax, uz = w.p[i][1] - az, f = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); if ((x - ax - ux * f) ** 2 + (z - az - uz * f) ** 2 < r * r) { nah = true; break; } } return false; }, 9); return nah || !!naechsterWeg(x, z, w => w.k === TRAM, 2.1) || autobahn(x, z); }, autobahn = (x, z) => { const w = naechsterWeg(x, z, w => w.k === AUTOBAHN, 24); return !!w && w.d < w.w.b / 2 + 14; }; // Standstreifen und Mittelstreifen sind kein Platz
  function platzweg(x, z, weit) { for (let n = 0; n < 7; n++) { const a = zz(0, 6.28), l = zz(6, weit), u = x + Math.cos(a) * l, v = z + Math.sin(a) * l; let gut = true; for (let s = 1.5; s <= l && gut; s += 1.5) gut = gepflastert(x + Math.cos(a) * s, z + Math.sin(a) * s); if (gut) return [[x, z], [u, v]]; } return null; }
  function platzleute(R, ab, zahl) {
    for (let n = 0; n < (ab < 9 ? 50 : 14) && zahl > 0; n++) { const a = zz(0, 6.28), r = Math.sqrt(Math.random()) * 80, x = R.x + Math.cos(a) * r, z = R.z + Math.sin(a) * r; if (r < ab || !gepflastert(x, z)) continue; const T = kachelBei(x, z);
      if (Math.random() < .35) { const k = 2 + (Math.random() < .3 ? 1 : 0), d = zz(0, 6.28); for (let i = 0; i < k; i++) { const w = d + i * 6.283 / k, u = x + Math.cos(w) * .55, v = z + Math.sin(w) * .55, P = person({ w: { k: FUSSZONE, b: 2, p: [[u, v], [u + 1, v]] }, i: 0, f: 0, r: 1, T }); Object.assign(P, { fest: 'plausch', platz: true, x: u, z: v, y: H(u, v) + .02, kurs: Math.atan2(-Math.cos(w), Math.sin(w)), weite: 0 }); leute.push(P); zahl--; } }
      else { const p = platzweg(x, z, 34); if (p) { const P = person({ w: { k: FUSSZONE, b: 1.2, p }, i: 0, f: 0, r: 1, T }); P.platz = true; leute.push(P); zahl--; } } }
  }
  /** Steht jemand vor einem haltenden Wagen, warten beide aufeinander: einen freien Platz daneben aussuchen */
  function beiseite(P) {
    const belegt = (x, z, B) => ['haus', 'wasser'].includes(untergrund(x, z)) || Verkehr.fahrzeuge.some(A => { const dx = x - A.x, dz = z - A.z, s = Math.sin(A.kurs), c = -Math.cos(A.kurs); return A !== B && dx * dx + dz * dz < 20 && Math.abs(dx * s + dz * c) < 2.6 && Math.abs(-dx * c + dz * s) < 1.15; });
    for (const A of Verkehr.fahrzeuge) { const dx = P.x - A.x, dz = P.z - A.z; if (A.v > .3 || dx * dx + dz * dz > 81 || Math.abs(P.y - A.y) > 1.8) continue; const s = Math.sin(A.kurs), c = -Math.cos(A.kurs), v = dx * s + dz * c, q = -dx * c + dz * s, raum = A.bus ? 1.95 : 1.7; if (v < -.6 || Math.abs(q) > raum) continue;
      const e = q < 0 ? -1 : 1, zu = e => belegt(P.x - c * (e * raum - q), P.z + s * (e * raum - q), A); P.platzFuer = { A, e: v > 2.4 && zu(e) && !zu(-e) ? -e : e, t: 0, da: 0 }; return true; }
    return false;
  }
  /** Vor einem Auto am Rand warten (1); wer schon davor steht, geht zur nächsten Seite hinaus (2). Warten beide aufeinander, macht der Fußgänger Platz (3) */
  function autoWarten(P, ux, uz, dt) {
    const L = P.platzFuer; if (L) { const s = Math.sin(L.A.kurs), c = -Math.cos(L.A.kurs), dx = P.x - L.A.x, dz = P.z - L.A.z, v = dx * s + dz * c, q = -dx * c + dz * s; L.t += dt; if (L.t > 9 || L.da > 4 || v < -2.4 || v > 10) P.platzFuer = null; else if (!L.da && q * L.e < (L.A.bus ? 1.95 : 1.7)) { P.wegX = -c * L.e; P.wegZ = s * L.e; return 3; } else { L.da += dt; return 1; } } // beiseite gehen und den Wagen erst vorbeilassen
    for (const A of Verkehr.fahrzeuge) { const dx = P.x - A.x, dz = P.z - A.z; if (dx * dx + dz * dz > 400 || Math.abs(P.y - A.y) > 1.8) continue; const s = Math.sin(A.kurs), c = -Math.cos(A.kurs), drin = (x, z, b, l) => { const v = x * s + z * c; return v > -2.7 && v < 2.7 + l && Math.abs(-x * c + z * s) < b; };
      const b = A.bus ? 1.6 : 1.15; if (drin(dx, dz, b, .3)) { P.imWeg = A.v < .3 ? (P.imWeg || 0) + dt : 0; if (P.imWeg > 2 && beiseite(P)) { P.imWeg = 0; return 1; } const q = -dx * c + dz * s < 0 ? -1 : 1; P.wegX = -c * q; P.wegZ = s * q; return 2; } if (drin(dx, dz, b + .15, A.v * 1.3)) continue; if (drin(dx + ux * .8, dz + uz * .8, b + .15, A.v * 1.3)) { P.wartet = (P.wartet || 0) + dt;
        if (P.wartet > 3 && beiseite(P)) { P.wartet = 0; return 1; }
        return P.wartet > 9 && A.v < .3 && !drin(dx + ux * .8, dz + uz * .8, b, .3) ? 0 : 1; } }
    P.wartet = P.imWeg = 0; return 0;
  }
  /** Am Bordstein warten, solange die Autos Grün haben; wer schon auf der Straße ist, geht zu Ende */
  function ampelWarten(P, ux, uz) { if (P.rot ? P.takt % 6 : Math.abs(P.x - P.rx) + Math.abs(P.z - P.rz) < .35) return P.rot ? 1 : 0; P.rx = P.x; P.rz = P.z; P.rot = Verkehr.fussRot(P.x + ux, P.z + uz, ux, uz) && !fahrbahn(P.x, P.z) && fahrbahn(P.x + ux * 1.1, P.z + uz * 1.1); return P.rot ? 1 : 0; }
  function gehen(P, dt, R) {
    let zx, zz2, h; const q = P.q;
    if (P.fest) { if (P.platz && platzMachen(P, dt)) return; P.v = 0; P.weite += (0 - P.weite) * Math.min(1, dt * 5); return; }
    if (P.zu) { const L = P.zu; const c = Math.cos(L.kurs), s = Math.sin(L.kurs); if ((P.takt = (P.takt | 0) + 1) % 8 === 0) P.hinter = L.h == null && untergrund(L.x + c * .66 + s * .5, L.z + s * .66 - c * .5) === 'haus' || L.q.w.h && L.q.w.b < 1.9; zx = P.hinter ? L.x - s * .95 : L.x + c * .66; zz2 = P.hinter ? L.z + c * .95 : L.z + s * .66; h = L.h; } // zu zweit nebeneinander, an engen Stellen hintereinander
    else {
      const o = punkt(q), s = spur(q, P); let a = P.aus; // Hindernissen seitlich ausweichen: Autos, Laternen, Bänke
      if ((P.takt = (P.takt | 0) + 1) % 6 === 0 && o.h == null) { const st = (s < 0 ? -1 : 1); P.weich = 0; for (const e of [0, .5, -.6, 1, -1.2, 1.6]) { const w = s + st * e; if (untergrund(o.x + o.ux * .9 - o.uz * w, o.z + o.uz * .9 + o.ux * w) !== 'haus') { P.weich = st * e; break; } } }
      const w = s + (P.weich || 0) + a; zx = o.x - o.uz * w; zz2 = o.z + o.ux * w; h = o.h;
    }
    P.h = h; let dx = zx - P.x, dz = zz2 - P.z, d = Math.hypot(dx, dz);
    // Kommt das Rad? Zur Seite gehen, beim Klingeln schon von Weitem
    const rx = P.x - R.x, rz = P.z - R.z, rd = Math.hypot(rx, rz), fx = Math.sin(R.kurs), fz = -Math.cos(R.kurs), vor = rx * fx + rz * fz, quer = rx * -fz + rz * fx, warn = klingel > 0 ? 22 : 7; let flucht = 0;
    if (Math.abs(R.v) > .8 && vor > -.5 && vor < warn && Math.abs(quer) < 1.35 && Math.abs(P.y - R.y) < 2) flucht = 1; if (flucht) { const s = quer < 0 ? -1 : 1, n = 1.9 - Math.abs(quer); zx = P.x - fz * s * n; zz2 = P.z + fx * s * n; if (untergrund(zx, zz2) === 'haus' || untergrund(zx, zz2) === 'wasser') { zx = P.x + fz * s * n; zz2 = P.z - fx * s * n; } dx = zx - P.x; dz = zz2 - P.z; d = Math.hypot(dx, dz); }
    if (P.takt % 4 === 0 || P.zu) { const g = d > .02 ? Bahnschutz.zuFuss(P, dx / d, dz / d) : 0; P.gleis = g === 1 && !flucht ? 1 : 0; P.eilig = g === 2; } const soll = flucht || P.eilig && d > .3 ? 2.3 : Math.min(P.tempo * 1.7, d * 2.5 + (P.zu ? P.zu.v : 0) * .6), halt = d > .02 ? P.gleis || autoWarten(P, dx / d, dz / d, dt) || (flucht || P.zu || P.h != null ? 0 : ampelWarten(P, dx / d, dz / d)) : 0, geht = halt === 1 ? 0 : halt === 3 ? 1.2 * dt : Math.min(d, soll * dt); if (halt === 3) { dx = P.wegX * d; dz = P.wegZ * d; } if (halt === 2) { P.x += P.wegX * dt * 2; P.z += P.wegZ * dt * 2; } if (d > .02) { P.x += dx / d * geht; P.z += dz / d * geht; const k = Math.atan2(dx, -dz); P.kurs += wink((d > .15 || flucht ? k : P.kurs) - P.kurs) * Math.min(1, dt * (flucht ? 9 : 5)); }
    if (rd < .62 && Math.abs(P.y - R.y) < 1.6) { const l = rd || 1, e = (rx * dz - rz * dx < 0 ? -1 : 1) * dt; P.x = R.x + rx / l * .62 - rz / l * e; P.z = R.z + rz / l * .62 + rx / l * e; } // niemand steckt im Rad, wer dagegenläuft, geht außen herum
    P.v += ((dt ? geht / dt : 0) - P.v) * Math.min(1, dt * 8); P.weite += (Math.min(1.15, P.v / 1.25) - P.weite) * Math.min(1, dt * 7); P.ph += P.v * dt * 4.3 / P.gr; if (!P.zu && d < 1.1 && !flucht) { if (P.platz) { q.f += P.tempo * dt; if (q.f > stueck(q.w, 0) - .3) { const p = platzweg(P.x, P.z, 34); if (p) { q.w.p = p; q.f = 0; } else P.weg = true; } } else if (!weiter(q, P.tempo * dt, gehbar, !!q.ziel)) { if (q.ziel) q.ziel = null; else P.weg = true; } }
    const y = P.platz ? H(P.x, P.z) + .02 : hoehe(P.x, P.z, h); P.y += (y - P.y) * Math.min(1, dt * 10); if (Math.abs(y - P.y) > 2.5) P.y = y;
  }
  /** Leute, die sitzen oder warten: auf Bänken und an Haltestellen */
  function rastplaetze(x, z) {
    const l = []; for (const T of kacheln.values()) { if (!T.dinge || !T.fertig || abstand(T, x, z) > WEIT) continue; for (const [n, art] of [['bank', 1], ['bankplatte', 1], ['halt', 0]]) { const L = T.dinge[n]; if (L) for (let i = 0; i < L.length; i += 8) { const d = Math.hypot(L[i] - x, L[i + 2] - z); if (d < WEIT && d > 12) l.push({ x: L[i], y: L[i + 1], z: L[i + 2], w: L[i + 3], bank: art, id: L[i] + ',' + L[i + 2] }); } } } return l;
  }
  function hinsetzen(o, T) {
    const q = { w: { k: FUSS, b: 2, p: [[o.x, o.z], [o.x + 1, o.z]] }, i: 0, f: 0, r: 1, T }, P = person(q), s = zz(-.5, .5), c = Math.cos(o.w), t = Math.sin(o.w); P.fest = o.id; P.weite = 0; // Bank: Lehne bei -x, also Blick nach +x
    if (o.bank) { P.x = o.x + c * -.10 + t * s; P.z = o.z - t * -.10 + c * s; P.y = o.y + .02; P.kurs = Math.atan2(c, t); P.sitz = 1; } else { const a = zz(1, 2.6) * (Math.random() < .5 ? -1 : 1), r = zz(0, .4); P.x = o.x + t * a - c * r; P.z = o.z + c * a + t * r; if (untergrund(P.x, P.z) === 'haus') return null; P.y = hoehe(P.x, P.z, null); P.kurs = zz(0, 6.28); } if (Unten.imBau(P.x, P.z)) return null; /* nicht über einem Treppenschacht */ return P;
  }

  // ---------- Andere Radfahrer
  function radler(q) { const g = radBauen(1 + Math.random() * 7 | 0, MeinRad.zufall()), P = { q, g, v: 0, tempo: zz(3.6, 5.6), lenk: 0, neig: 0, weg2: 0 }, o = punkt(q); P.x = o.x; P.z = o.z; P.kurs = richtung(q); P.y = hoehe(o.x, o.z, o.h); g.visible = false; return P; }
  function radeln(P, dt, R) {
    const q = P.q, o = punkt(q), k0 = q.w.k, s = k0 <= WOHN ? Verkehrsinsel.rad(o, Math.max(.6, q.w.b / 2 - (k0 === WOHN ? q.w.b >= 7 ? 2.7 : 1.7 : .9))) : Math.max(0, Math.min(.9, q.w.b / 2 - .7)), zx = o.x - o.uz * s, zz2 = o.z + o.ux * s, dx = zx - P.x, dz = zz2 - P.z, d = Math.hypot(dx, dz), k = Math.atan2(dx, -dz), ab = wink(k - P.kurs);
    let soll = P.tempo * Math.max(.35, 1 - Math.abs(ab) * .8); const fx = Math.sin(P.kurs), fz = -Math.cos(P.kurs); for (const e of [R, ...raeder, ...leute, ...Verkehr.fahrzeuge]) { if (e === P) continue; const ex = e.x - P.x, ez = e.z - P.z, vor = ex * fx + ez * fz, qu = Math.abs(ex * -fz + ez * fx); if ((e.bus || e.klein) && vor > .2 && vor < 9 && qu < 1.9 && Math.cos(e.kurs - P.kurs) < -.5 && Math.abs(e.y - P.y) < 2) { const l = .7 * dt, u = P.x - fz * l, v = P.z + fx * l; if (untergrund(P.x - fz * .9, P.z + fx * .9) !== 'haus') { P.x = u; P.z = v; } } if (P.klemmt > 3 && e.eile && e.v < .3 && vor > -1 && vor < 7 && qu < 1.75 && Math.abs(e.y - P.y) < 2 && Math.cos(e.kurs - P.kurs) < .5) { if (!P.seit) { const h = u => untergrund(P.x - fz * u, P.z + fx * u) === 'haus'; P.seit = ex * -fz + ez * fx > 0 ? -1 : 1; if (h(1.8 * P.seit) && !h(-1.8 * P.seit)) P.seit *= -1; } P.x -= fz * .7 * dt * P.seit; P.z += fx * .7 * dt * P.seit; } /* Nase an Nase mit einem Auto: absteigen und daran vorbeischieben */ if (vor > .2 && vor < 6 && qu < (e.eile ? 1.5 : .8) && Math.abs(e.y - P.y) < 2) soll = Math.min(soll, Math.max(0, (vor - (e.eile ? 3.4 : 1.7)) * 1.2)); }
    if (k0 <= WOHN) { const h = Verkehr.radHalt(P, q.w); if (h != null) soll = Math.min(soll, Math.sqrt(2 * 2 * Math.max(0, h - .2))); } // rote Ampel, Vorfahrt der Hauptstraße
    { const h = Bahnschutz.mitRad(P, fahrbar); if (h != null) soll = Math.min(soll, Math.sqrt(2 * 2.4 * Math.max(0, h - .1))); } // die Bahn hat Vorrang
    P.klemmt = P.v < .25 ? (P.klemmt || 0) + dt : Math.max(0, (P.klemmt || 0) - dt * 2); if (!P.klemmt) P.seit = 0;
    P.v += Math.max(-4 * dt, Math.min(1.3 * dt, soll - P.v)); P.weg2 += P.v * dt; const dr = Math.max(-1.9 * dt, Math.min(1.9 * dt, ab * dt * 4)); P.kurs = wink(P.kurs + dr); P.x += Math.sin(P.kurs) * P.v * dt; P.z -= Math.cos(P.kurs) * P.v * dt; if (d < 4.5 && !weiter(q, P.v * dt + Math.max(0, 3.2 - d) * dt * 4, fahrbar, true)) P.weg = true; if (d > 14) P.weg = true;
    const y = hoehe(P.x, P.z, o.h); P.y += (y - P.y) * Math.min(1, dt * 12); const vy = hoehe(P.x + Math.sin(P.kurs) * .55, P.z - Math.cos(P.kurs) * .55, o.h); P.nick = (P.nick || 0) + (Math.atan(Math.max(-.4, Math.min(.4, (vy - y) / .55))) - (P.nick || 0)) * Math.min(1, dt * 8);
    P.neig += (Math.max(-.4, Math.min(.4, -dr / (dt || 1) * P.v / 9.81)) - P.neig) * Math.min(1, dt * 5); P.g.position.set(P.x, P.y, P.z); P.g.rotation.set(P.nick, -P.kurs, P.neig, 'YXZ'); P.g.visible = true; P.g.treten(P.v > .4 && P.nick > -.03 ? P.v * dt * 1.15 : 0, P.v * dt / .345, -dr / (dt || 1) * .3);
  }

  // ---------- Vögel
  const nass = (x, z, r) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (untergrund(x + a, z + b) !== 'wasser') return false; return true; };
  function entenSetzen(x, z) {
    for (let n = 0; n < 26; n++) { const a = zz(0, 6.28), r = zz(18, WEIT), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (!nass(u, v, 3.5)) continue; const wer = Vogelwelt.wasserart(u, v), schwan = wer ? wer.art === 'schwan' : Math.random() < .22, zahl = wer ? wer.zahl : schwan ? 2 : 2 + Math.random() * 4 | 0; for (let i = 0; i < zahl; i++) { const p = u + zz(-2, 2), q = v + zz(-2, 2); if (nass(p, q, 1) && !(Drachen.belegt && Drachen.zone(p, q, 1))) enten.push({ x: p, z: q, y: H(p, q), kurs: zz(0, 6.28), soll: zz(0, 6.28), v: 0, schwan, art: wer ? wer.art : null, gross: schwan || !!wer && /ans|kanada/.test(wer.art), saat: Math.random(), hx: u, hz: v }); } return; }
  }
  function schwimmen(E, dt) {
    { // vor dem Kanu und vor Ruderbooten schwimmen sie zur Seite, der Rumpf schiebt nie über sie
      const K = Kanu.an ? { x: Kanu.boot.g.position.x, z: Kanu.boot.g.position.z, s: Math.sin(spiel.R.kurs), c: -Math.cos(spiel.R.kurs), l: 2.4, v: spiel.R.v, w: 2.6 } : null, B = [K, ...Ruderer.nah].find(B => B && Math.abs(E.x - B.x) + Math.abs(E.z - B.z) < 40 && (B === K || B.v > .3) && (() => { const dx = E.x - B.x, dz = E.z - B.z, l = dx * B.s + dz * B.c; return l > -B.l - 1 && l < B.l + 1.6 + Math.abs(B.v) * 2.5 && Math.abs(-dx * B.c + dz * B.s) < (B.w || 4.4); })());
      if (B) { const sx = B.s, sz = B.c, dx = E.x - B.x, dz = E.z - B.z, l = dx * sx + dz * sz, q = -dx * sz + dz * sx; E.seite = E.seite && Math.abs(q) < 1 ? E.seite : q < 0 ? -1 : 1; E.soll = Math.atan2(-sz * E.seite + sx * .35, -(sx * E.seite + sz * .35)); E.kurs = wink(E.kurs + wink(E.soll - E.kurs) * Math.min(1, dt * 5)); E.tempo = 1.7; E.v = Math.max(E.v, 1.3); const eng = E.schwan ? 1.25 : 1; if (Math.abs(l) < B.l + .6 && Math.abs(q) < eng) { const m = Math.min(eng - Math.abs(q), dt * 3) * E.seite, u = E.x - sz * m, v = E.z + sx * m; if (untergrund(u, v) === 'wasser') { E.x = u; E.z = v; } } } else E.seite = 0;
    }
    if (Math.random() < dt * .25) { E.soll = zz(0, 6.28); E.tempo = Math.random() < .35 ? 0 : zz(.15, .5); } if (Math.hypot(E.x - E.hx, E.z - E.hz) > 13) E.soll = Math.atan2(E.hx - E.x, -(E.hz - E.z)); const fx = Math.sin(E.kurs), fz = -Math.cos(E.kurs); if (untergrund(E.x + fx * 1.6, E.z + fz * 1.6) !== 'wasser') { E.soll = E.kurs + 2; E.v = Math.min(E.v, .1); }
    for (const e of enten) if (e !== E) { const dx = E.x - e.x, dz = E.z - e.z, d = Math.hypot(dx, dz), m = E.gross || e.gross ? 1.3 : .6; if (d < m && d > .01) { E.x += dx / d * dt * .3; E.z += dz / d * dt * .3; } }
    E.kurs = wink(E.kurs + wink(E.soll - E.kurs) * Math.min(1, dt * .8)); E.v += ((E.tempo || 0) - E.v) * Math.min(1, dt); const u = E.x + fx * E.v * dt, v = E.z + fz * E.v * dt; if (untergrund(u, v) === 'wasser' && !(Drachen.belegt && Drachen.zone(u, v, 1) && !Drachen.zone(E.x, E.z, 1))) { E.x = u; E.z = v; } else E.v = 0;
  }
  function taubenSetzen(x, z) { const q = stelle(x, z, 22, 75, w => !w.h && (w.k === FUSSZONE ? 5 : w.k === FUSS ? .4 : 0)); if (!q) return; const o = punkt(q); if (Math.random() * 5 > q.dichte * 5 + 1) return; for (let i = 0, n = 5 + Math.random() * 5 | 0; i < n; i++) { const u = o.x + zz(-2.2, 2.2), v = o.z + zz(-2.2, 2.2); if (untergrund(u, v) === 'strasse') voegel.push({ x: u, z: v, y: hoehe(u, v, null), kurs: zz(0, 6.28), soll: zz(0, 6.28), flug: 0, pick: 0, ph: Math.random() * 6, saat: Math.random(), schar: q }); } }
  function moewenSetzen(x, z) { const a = zz(0, 6.28), r = zz(20, 60); for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) voegel.push({ moewe: true, mx: x + Math.cos(a) * r, mz: z + Math.sin(a) * r, r: zz(9, 26), hoch: zz(13, 30), w: zz(0, 6.28), dreh: (Math.random() < .5 ? 1 : -1) * zz(.18, .34), ph: Math.random() * 6, saat: 2 + Math.random(), flug: 1, pick: 0, x, z, y: 0 }); }
  function vogel(V, dt, R) {
    if (V.moewe) { V.w += V.dreh * dt; V.x = V.mx + Math.cos(V.w) * V.r; V.z = V.mz + Math.sin(V.w) * V.r; V.y = H(V.mx, V.mz) + V.hoch + Math.sin(V.w * 2.3 + V.ph) * 1.6; V.kurs = Math.atan2(-Math.sin(V.w) * V.dreh, -Math.cos(V.w) * V.dreh); V.schlag = (V.schlag || 0) + dt * (Math.sin(uhr * .5 + V.ph * 9) > .1 ? 13 : 0); return; }
    const dx = V.x - R.x, dz = V.z - R.z, d = Math.hypot(dx, dz);
    if (!V.auf && (d < 4.2 && Math.abs(R.v) > .8 || klingel > .6 && d < 11)) { for (const e of voegel) if (e.schar === V.schar && !e.auf) { e.auf = zz(.01, .35); e.kurs = Math.atan2(e.x - R.x, -(e.z - R.z)) + zz(-.7, .7); } if (!V.auf) V.auf = .01; }
    if (V.auf) { V.auf += dt; if (V.auf > .36) { V.flug = Math.min(1, V.flug + dt * 7); V.v = Math.min(8.5, (V.v || 1.5) + dt * 7); V.schlag = (V.schlag || 0) + dt * 34; V.kurs += Math.sin(V.auf * .9 + V.ph) * dt * .5; V.x += Math.sin(V.kurs) * V.v * dt; V.z -= Math.cos(V.kurs) * V.v * dt; V.y += dt * Math.max(.5, 4.4 - V.auf * .5); if (V.auf > 9) V.weg = true; } return; }
    if (Math.random() < dt * .8) { V.soll = V.kurs + zz(-1.6, 1.6); V.lauf = Math.random() < .5 ? zz(.3, 1.1) : 0; } V.pick += ((Math.sin(uhr * 5 + V.ph * 7) > .55 && !(V.lauf > 0) ? -1 : 0) - V.pick) * Math.min(1, dt * 14); V.kurs += wink(V.soll - V.kurs) * Math.min(1, dt * 4);
    if ((V.lauf -= dt) > 0) { const u = V.x + Math.sin(V.kurs) * .35 * dt, v = V.z - Math.cos(V.kurs) * .35 * dt; if (untergrund(u, v) === 'strasse') { V.x = u; V.z = v; V.y = hoehe(u, v, null); } }
  }

  // ---------- Bestand und Bild
  function bestand(R, zeit) {
    const fern = (o, w = WEIT + 14) => Math.hypot(o.x - R.x, o.z - R.z) > w || o.q && o.q.T && o.q.T.weg || Sport.HALLEN.some(F => { const x = o.x - F.x, z = o.z - F.z, c = Math.cos(F.a), s = Math.sin(F.a); return Math.abs(x * c + z * s) < 38 && Math.abs(z * c - x * s) < 37; }); /* auf dem Spielfeld der Sporthalle spaziert niemand */ for (const P of leute) if (fern(P) || P.zu && P.zu.weg) P.weg = true; leute = leute.filter(P => !P.weg); hunde = hunde.filter(h => leute.includes(h.zu)); raeder = raeder.filter(P => { if (!P.weg && !fern(P, WEIT + 40)) return true; P.g.abbauen(); return false; }); enten = enten.filter(e => !fern(e)); voegel = voegel.filter(v => !v.weg && !fern(v, 130));
    const neu = !zuletzt || Math.hypot(zuletzt[0] - R.x, zuletzt[1] - R.z) > 90, ab = neu ? 6 : 48, menge = zeit === 2 ? .22 : zeit === 3 ? .5 : 1; zuletzt = [R.x, R.z];
    const probe = stelle(R.x, R.z, 0, WEIT, w => gehbar(w) ? DICHTE[w.k] : 0), ziel = probe ? Math.min(MAX, Math.round(probe.dichte * VIEL * menge)) : 0, laufend = leute.filter(P => !P.fest && !P.platz).length;
    for (let n = 0, m = neu ? 40 : 3; n < m && laufend + n < ziel; n++) { const q = stelle(R.x, R.z, ab, WEIT, w => gehbar(w) ? DICHTE[w.k] : 0); if (!q) break; const P = person(q); if (untergrund(P.x, P.z) === 'haus' && q.w.h == null) continue; leute.push(P); if (Math.random() < .28 && q.w.k > ZUFAHRT) { const M = person(q, P); leute.push(M); n++; } else if ((q.w.k === PFAD || q.w.k === FUSS) && Math.random() < .3 && hunde.length < 5) hunde.push({ zu: P, x: P.x, z: P.z, y: P.y, kurs: P.kurs, ph: 0, saat: Math.random(), gr: zz(.55, 1.05), v: 0 }); }
    const amPlatz = leute.filter(P => P.platz).length; if (amPlatz < 11 * VIEL * menge) platzleute(R, neu ? 5 : 40, neu ? 11 * VIEL * menge : 1);
    const sitzend = leute.filter(P => P.fest && !P.platz), frei = zeit > 1 ? [] : rastplaetze(R.x, R.z).filter(o => !sitzend.some(P => P.fest === o.id) && (neu || Math.hypot(o.x - R.x, o.z - R.z) > 48)); for (let n = 0; n < (neu ? 7 : 1) && sitzend.length + n < 9 * VIEL && frei.length; n++) { const o = frei.splice(Math.random() * frei.length | 0, 1)[0]; if (Math.random() < .5) { const P = hinsetzen(o, kachelBei(o.x, o.z)); if (P) leute.push(P); } }
    if (raeder.length < (VIEL < .6 ? 1 : VIEL < 1 ? 2 : 4) * (zeit === 2 ? .5 : 1)) { const q = stelle(R.x, R.z, neu ? 25 : 70, WEIT + 20, w => fahrbar(w) ? w.k === RADWEG ? 4 : w.k === FUSS ? 1.2 : w.k === HAUPT ? .7 : .6 : 0); if (q && q.w.einbahn && q.w.k <= WOHN) q.r = 1; if (q) raeder.push(radler(q)); }
    if (enten.length < 12 * VIEL + 4) entenSetzen(R.x, R.z); if (zeit < 2 && voegel.filter(v => !v.moewe).length < 4) taubenSetzen(R.x, R.z); if (zeit < 2 && voegel.filter(v => v.moewe).length < 2 && (!Vogelwelt.da || Vogelwelt.monat('moewe') > .15) && Klang.umwelt.wasser + (enten.length ? .3 : 0) > .2) moewenSetzen(R.x, R.z);
  }
  const SCHIRME = ['#15181c', '#8c1c1c', '#1d3b6e', '#2b5c3a', '#c9a227', '#6a6f75'].map(f => new THREE.Color(f));
  /** Jedes Bild; R = Rad des Spielers */
  function bild(dt, R, zeit) {
    if (!netze) return; uhr += dt; klingel = Math.max(0, klingel - dt * .7); if (uhr > suche) { suche = uhr + .5; bestand(R, zeit); }
    const T = netze; for (const k in T) if (k !== 'schirm') T[k].leer(R.x, R.z); const sm = T.schirm; let sn = 0; sm.position.set(T.mann.x, 0, T.mann.z);
    for (const P of [...Dienste.leute, ...Sport.leute, ...Buedchen.leute, ...Zentrum.leute, ...Gaerten.leute, ...Schule.leute, ...Flotte.leute, ...Festplatz.leute, ...leute]) { if (!P.von) gehen(P, dt, R); const d = Math.hypot(P.x - kam.position.x, P.z - kam.position.z), g = T[P.art + (d < NAH ? '' : 'F')].n < T[P.art + (d < NAH ? '' : 'F')].max ? T[P.art + (d < NAH ? '' : 'F')] : T[P.art + 'F']; const schirm = zeit === 3 && !P.sitz && !P.von && P.saat < .8; g.dazu(P.x, P.y, P.z, P.kurs, P.gr, P.ph, P.weite, P.sitz || (schirm ? -1 : 0), P.saat, P.nick || 0);
      if (schirm && sn < MAX) { const A = sm.instanceMatrix.array, k = sn * 16, c = Math.cos(P.kurs), s = Math.sin(P.kurs); A.set([c, 0, s, 0, 0, P.gr, 0, 0, -s, 0, c, 0, P.x - sm.position.x, P.y, P.z - sm.position.z, 1], k); const f = SCHIRME[P.saat * 60 % 6 | 0]; sm.instanceColor.array.set([f.r, f.g, f.b], sn * 3); sn++; } }
    sm.count = sn; sm.visible = sn > 0; if (sn) { sm.instanceMatrix.needsUpdate = true; sm.instanceColor.needsUpdate = true; }
    for (const h of hunde) { const L = h.zu, c = Math.cos(L.kurs), s = Math.sin(L.kurs), zx = L.x + c * .75 + s * .7, zz2 = L.z + s * .75 - c * .7, dx = zx - h.x, dz = zz2 - h.z, d = Math.hypot(dx, dz), v = Math.min(3, d * 2.2), g = Math.min(d, v * dt); if (d > .05) { h.x += dx / d * g; h.z += dz / d * g; h.kurs += wink((d > .2 ? Math.atan2(dx, -dz) : L.kurs) - h.kurs) * Math.min(1, dt * 6); } h.v += ((dt ? g / dt : 0) - h.v) * Math.min(1, dt * 8); h.ph += h.v * dt * 8 / h.gr; const y = hoehe(h.x, h.z, L.h); h.y += (y - h.y) * Math.min(1, dt * 10); T.hund.dazu(h.x, h.y, h.z, h.kurs, h.gr, h.ph, Math.min(1.2, h.v), 0, h.saat); }
    for (const P of raeder) radeln(P, dt, R); for (const E of enten) { schwimmen(E, dt); if (!E.art || E.schwan || E.art === 'stockente') T[E.schwan ? 'schwan' : 'ente'].dazu(E.x, E.y + .02 + Math.sin(uhr * 1.7 + E.saat * 9) * .008, E.z, E.kurs, E.schwan ? 1 : 1.15, 0, 0, 0, E.saat); }
    for (const V of voegel) { vogel(V, dt, R); if (!V.moewe || !Vogelwelt.da) T.taube.dazu(V.x, V.y, V.z, V.kurs, V.moewe ? 2.1 : 1.1, V.schlag || 0, V.flug, V.pick * .9, V.saat, V.auf ? .25 * V.flug : 0); }
    for (const k in T) if (k !== 'schirm') T[k].fertig();
  }
  const klingeln = () => { klingel = 1; };
  /** Enten von einem Stück Wasser nehmen, bevor dort Boote starten */
  const entenWeg = drin => { enten = enten.filter(E => !drin(E.x, E.z)); };
  return { laden, bild, klingeln, entenWeg, get leute() { return leute; }, get raeder() { return raeder; }, get enten() { return enten; }, get voegel() { return voegel; }, get hunde() { return hunde; }, get netze() { return netze; }, hoehe, punkt, weiter, voraus, stelle, summe, eintritte, spur, gehbar, person, dazu: P => leute.push(P) };
})();
