'use strict';
// Betrieb auf Sport- und Spielplätzen. Felder, Linien und Sandflächen sind im Luftbild gemessen (2m_sport.py); die Spielgeräte sind am Luftbild abgelesen (2z_spielplaetze.py), wer gerade spielt, ist erfunden.
const Sport = (() => {
  const VIEL = FERN || stufe === 'niedrig', WEIT = VIEL ? 95 : 130, zz = (a, b) => a + Math.random() * (b - a), nehmen = l => l[Math.random() * l.length | 0], wink = d => Math.atan2(Math.sin(d), Math.cos(d)), klemme = (v, a, b) => Math.max(a, Math.min(b, v));
  const NUR = 0, FUSSBALL = 1, OHNE = 2, TENNIS = 3, KORB = 4, BEACH = 5, HOCKEY = 6, BAHNEN = 7, BOLZ = 8;
  let stoff = null, netzStoff = null, baelle = null, sitze = null, schlaeger = null, stoecke = null, leute = [], spiele = [], uhr = 0, suche = 0, flut = U.uFlut, RR = null;

  // ---------- Beläge und Linien: ein Zeichenaufruf je Kachel. uv = Meter auf dem Feld, vS = (Art, halbe Länge, halbe Breite, Strafraum), vB = (Belag, Helligkeit im Luftbild, Flutlicht)
  const LINIEN = `
    float w_(float d){return max(fwidth(d),.004);}
    float li(float d,float b){float w=w_(d);return clamp((b-abs(d))/w+.5,0.,1.)*min(1.,2.*b/w);}
    float bis(float d,float b){float w=w_(d);return clamp((b-abs(d))/w+.5,0.,1.);}
    float recht(vec2 q,vec2 h,float b){return max(li(q.x-h.x,b)*bis(q.y,h.y+b),li(q.y-h.y,b)*bis(q.x,h.x+b));}
    float linien(int ar,vec2 p,vec3 m){vec2 q=abs(p);float L=m.x,B=m.y,t=m.z,l=0.;
      if(ar==1){l=max(recht(q,vec2(L,B),.06),li(p.x,.06)*bis(p.y,B));bool gross=L>38.;float hb=gross?20.16:B*.62;if(gross)l=max(l,max(li(length(p)-9.15,.06),bis(length(p),.12)));
        if(t>3.){l=max(l,max(li(q.x-L+t,.06)*bis(q.y,hb),li(q.y-hb,.06)*bis(q.x-L+t*.5,t*.5)));if(gross){l=max(l,max(li(q.x-L+5.5,.06)*bis(q.y,9.16),li(q.y-9.16,.06)*bis(q.x-L+2.75,2.75)));vec2 e=vec2(q.x-L+11.,q.y);l=max(l,max(bis(length(e),.11),li(length(e)-9.15,.06)*step(e.x,11.-t)));}}
        l=max(l,li(length(q-vec2(L,B))-1.,.05)*step(q.x,L)*step(q.y,B));}
      else if(ar==6){l=max(recht(q,vec2(L,B),.0375),li(p.x,.0375)*bis(p.y,B));l=max(l,li(q.x-L+22.9,.0375)*bis(p.y,B));vec2 e=vec2(q.x-L,max(q.y-1.83,0.));l=max(l,li(length(e)-14.63,.0375)*step(q.x,L));l=max(l,bis(length(vec2(q.x-L+6.4,q.y)),.075));}
      else if(ar==3){l=max(recht(q,vec2(11.885,5.485),.035),li(q.y-4.115,.03)*bis(p.x,11.885));l=max(l,max(li(q.x-6.4,.03)*bis(p.y,4.115),li(p.y,.03)*bis(p.x,6.4)));l=max(l,li(p.y,.03)*bis(q.x-11.8,.1));}
      else if(ar==4){vec2 h=vec2(L,B)-.7;l=recht(q,h,.03);if(L>9.)l=max(l,max(li(p.x,.03)*bis(p.y,h.y),li(length(p)-1.8,.03)));else q=vec2(p.x<0.?q.x:-q.x,q.y);
        l=max(l,max(li(q.x-h.x+5.8,.03)*bis(q.y,2.45),li(q.y-2.45,.03)*bis(q.x-h.x+2.9,2.9)));l=max(l,li(length(vec2(q.x-h.x+5.8,q.y))-1.8,.03)*step(q.x,h.x-5.8));float r=min(6.75,h.y-.35);l=max(l,li(length(vec2(q.x-h.x+1.575,q.y))-r,.03)*step(q.x,h.x-1.575));l=max(l,li(q.y-r,.03)*step(h.x-1.575,q.x)*step(q.x,h.x));}
      else if(ar==8){vec2 h=vec2(L,B)-.6;l=max(recht(q,h,.05),max(li(p.x,.05)*bis(p.y,h.y),li(length(p)-min(3.,B*.3),.05)));float r=B*.52;l=max(l,li(length(vec2(q.x-h.x,q.y))-r,.05)*step(q.x,h.x));}
      else if(ar==7){float k=p.x-.35;l=li(k-1.22*floor(k/1.22+.5),.025)*step(-.1,k)*step(k,7.);}
      return l;}`;
  function belag() {
    if (stoff) return stoff;
    return stoff = pbr({}, s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS;attribute vec3 aB;varying vec4 vS;varying vec3 vB;varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;vB=aB;vF=uv;');
      einsetzen(s, ACHSEN + `int ar=int(vS.x+.5),be=int(vB.x+.5);vec2 x=vWelt.xz*vec2(1.,-1.),dx=dFdx(x),dy=dFdy(x);float r1=fbm(vWelt.xz*.09),r2=rausch(vWelt.xz*2.1),r3=rausch(vWelt.xz*.35);
        Stoff g;vec2 nt;float fein=1.-smoothstep(12.,60.,ent);
        if(be==0){g=stoff2(0.,x/1.3,dx/1.3,dy/1.3);float h=dot(g.f,vec3(.3,.6,.1));alb=vec3(.046,.096,.030)*mix(.72,1.28,clamp(h*5.,0.,1.))*mix(.93,1.07,r1);ra=.7;nt=g.n*.5;}
        else if(be==2||be==3){g=stoff2(2.,x/2.2,dx/2.2,dy/2.2);float h=dot(g.f,vec3(.35,.5,.15));alb=(be==2?vec3(.235,.105,.068):vec3(.255,.074,.040))*mix(.72,1.35,clamp(h*2.6,0.,1.))*mix(.88,1.10,r1)*mix(.95,1.05,r3);if(be==3){vec2 q=abs(vF);float sp=smoothstep(2.6,.6,abs(q.x-12.3))*smoothstep(4.,1.,q.y);alb*=1.-.16*sp;}ra=.9;nt=g.n*.5;}
        else if(be==4||be==5){float k=rausch(vWelt.xz*46.)*fein+.5*(1.-fein);alb=(be==4?vec3(.215,.045,.036):vec3(.020,.078,.235))*mix(.86,1.14,k)*mix(.90,1.08,r1);ra=.78;nt=vec2(0.);}
        else{g=stoff2(4.,x/2.6,dx/2.6,dy/2.6);alb=g.f*mix(.95,1.35,r1);ra=.85;nt=g.n;}
        alb*=mix(.86,1.16,clamp((vB.y-95.)/80.,0.,1.));float l=linien(ar,vF,vS.yzw)*mix(1.,.72,r2);alb=mix(alb,vec3(.70,.70,.68),l*(be==2?.6:.92));ra=mix(ra,.6,l);
        ${nass('-.02', '1.')}
        em+=alb*vB.z*uFlut;gF90=mix(.12,.6,uNass);gGlanz=.025;nW=normalize(N+vec3(nt.x,0.,-nt.y)*fein);`, 'varying vec4 vS;varying vec3 vB;varying vec2 vF;uniform float uFlut;' + LINIEN);
    }, 'sport');
  }
  /** Fläche auf das Gelände legen: jedes Stück liegt genau in einem Dreieck des Geländes und kann deshalb nicht einsinken */
  function legen(N, ring, werte, fein, ab) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const s = HR / fein, i0 = Math.floor((x0 - HX) / s), i1 = Math.floor((x1 - HX) / s), j0 = Math.floor((z0 - HZ) / s), j1 = Math.floor((z1 - HZ) / s), schnitt = (P, a, b) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dp = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), dq = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (dp >= 0) o.push(p); if (dp >= 0 !== dq >= 0) { const f = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } return o; };
    for (let j = j0; j <= j1; j++) {
      let streif = null; const zo = HZ + j * s, zu = zo + s; streif = schnitt(schnitt(ring, [0, zo], [1, zo]), [1, zu], [0, zu]); if (streif.length < 3) continue;
      for (let i = i0; i <= i1; i++) {
        const xl = HX + i * s, xr = xl + s, A = [xl, zo], B = [xr, zo], C = [xl, zu], D = [xr, zu], zelle = schnitt(schnitt(streif, [xl, 1], [xl, 0]), [xr, 0], [xr, 1]); if (zelle.length < 3) continue;
        for (const [a, b] of [[C, B], [B, C]]) { // Diagonale B–C wie im Gelände
          const P = schnitt(zelle, b, a); if (P.length < 3) continue; const V = P.map(p => new THREE.Vector2(p[0] - xl, p[1] - zo)), m = [0, 0]; for (const p of P) { m[0] += p[0] / P.length; m[1] += p[1] / P.length; }
          const w = werte(m[0], m[1]); if (!w) continue; const basis = N.p.length / 3; for (const [x, z] of P) { const [u, v] = w.uv(x, z); N.p.push(x, H(x, z) + ab, z); const nx = H(x - 4, z) - H(x + 4, z), nz = H(x, z - 4) - H(x, z + 4), l = Math.hypot(nx, 8, nz); N.n.push(nx / l, 8 / l, nz / l); N.u.push(u, v); N.s.push(...w.s); N.b.push(...w.b); }
          for (const [e, f, g] of THREE.ShapeUtils.triangulateShape(V, [])) { const q = (V[f].x - V[e].x) * (V[g].y - V[e].y) - (V[f].y - V[e].y) * (V[g].x - V[e].x); if (Math.abs(q) < 1e-6) continue; q > 0 ? N.i.push(basis + e, basis + g, basis + f) : N.i.push(basis + e, basis + f, basis + g); }
        }
      }
    }
  }
  const abstandRing = (x, z, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], ux = b[0] - a[0], uz = b[1] - a[1], f = klemme(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - ux * f, z - a[1] - uz * f)); } return d; };

  /** Daten der Kachel lesen (vor allem anderen, damit Bäume und Gras Platz lassen) */
  function lesen(T, y, X, Z) {
    T.felder = []; T.geraete = []; if (!y) return; const punkte = r => { const l = []; for (let i = 0; i < r.length; i += 2) l.push([X + r[i] / 10, Z + r[i + 1] / 10]); return l; };
    for (const q of y) {
      if (q[0] === 1) { for (const [art, x, z, a, l = 0] of q[1]) T.geraete.push({ art, x: X + x / 10, z: Z + z / 10, a: a / 1000, l: l / 10 }); continue; }
      if (q[0] > 1) continue; // Büdchen, Gärten, Straßenbild haben eigene Module
      const [, art, belag, hell, ringe, [x, z, a, l, b, straf], plaetze, merk] = q, F = { art, belag, hell, ringe: ringe.map(punkte), x: X + x / 10, z: Z + z / 10, a: a / 1000, l: l / 10, b: b / 10, straf: straf / 10, merk, id: X + x + ':' + (Z + z) + ':' + art };
      F.plaetze = art === TENNIS ? plaetze.map(p => ({ x: X + p[0] / 10, z: Z + p[1] / 10, a: p[2] / 1000 })) : []; T.felder.push(F);
    }
  }
  /** Malt die Beläge in eine der Karten der Kachel (Gras weg, fester Boden) */
  function malen(g, T, farbe, s, X, Z, o, nur) { g.fillStyle = farbe; for (const F of T.felder) { if (nur && !nur(F)) continue; for (const R of F.ringe) { g.beginPath(); R.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - X + o) * s, (z - Z + o) * s)); g.closePath(); g.fill(); } } }
  const GROESSE = [0, 2.6, 3.4, 2.9, 1.9, .9, 1.7, 2.1, 1.8, 1.5, 1.6, .8, 2.6, 1.3, 2.2, 1.6, 1.3, 1.4], BAHN = 17;
  /** Abstand zum Gerät; die Seilbahn ist eine Strecke */
  const vom = (G, x, z) => { if (G.art !== BAHN) return Math.hypot(G.x - x, G.z - z); const c = Math.cos(G.a), s = Math.sin(G.a), u = klemme((x - G.x) * c + (z - G.z) * s, -G.l / 2, G.l / 2); return Math.hypot(x - G.x - c * u, z - G.z - s * u); };
  /** steht hier ein Gerät, Tor oder Netz? Dann wächst kein Baum */
  function besetzt(T, x, z) { for (const G of T.geraete) if (vom(G, x, z) < GROESSE[G.art] + 1) return true; for (const F of T.felder) { const c = Math.cos(F.a), s = Math.sin(F.a), u = (x - F.x) * c + (z - F.z) * s, v = -(x - F.x) * s + (z - F.z) * c; if (Math.abs(u) < F.l / 2 + 1 && Math.abs(v) < F.b / 2 + 1) return true; } return false; }
  /** liegt hier ein Spielfeld? Spaziergänger gehen außen herum */
  const feld = (x, z) => { const T = kachelBei(x, z); if (!T || !T.felder) return false; for (const F of T.felder) { const c = Math.cos(F.a), s = Math.sin(F.a); if (F.ringe.length && F.art !== BAHNEN && Math.abs((x - F.x) * c + (z - F.z) * s) < F.l / 2 + .5 && Math.abs(-(x - F.x) * s + (z - F.z) * c) < F.b / 2 + .5) return true; } return false; };
  const NAMEN = [, 'schaukel', 'turm', 'pyramide', 'wippe', 'federtier', 'karussell', 'nest', 'sandkasten', 'reck', 'tischtennis', 'bank', 'rutsche', 'spielhaus', 'klettern', 'balken', 'trampolin'], BUNT = { 2: 4, 5: 4, 12: 3, 13: 3, 14: 2 }; // so viele Ausführungen gibt es
  /** Beläge, Tore, Netze und Geräte der Kachel aufstellen */
  function bauen(T, gr, dazu, sperre) {
    const fest = [], ding = (n, x, y, z, w, g = 1) => { if (n === 'bank') return dazu(n, x, y, z, w, g); if (MITNETZ.includes(n)) dazu(n, x, y, z, w, g); if (n !== 'netz') fest.push([n, x, y, z, w, g]); }; // nur Netze und Bänke kommen aus dem Vorrat
    const N = { p: [], n: [], u: [], s: [], b: [], i: [] };
    for (const F of T.felder) {
      const c = Math.cos(F.a), s = Math.sin(F.a), L = F.l / 2, B = F.b / 2, ort = (u, v) => [F.x + c * u - s * v, F.z + s * u + c * v], fl = F.merk & 1 ? 1 : 0;
      const eigen = { uv: (x, z) => [(x - F.x) * c + (z - F.z) * s, -(x - F.x) * s + (z - F.z) * c], s: [F.art, L, B, F.straf], b: [F.belag, F.hell, fl] };
      const plaetze = F.plaetze.map(P => { const pc = Math.cos(P.a), ps = Math.sin(P.a); return { P, uv: (x, z) => [(x - P.x) * pc + (z - P.z) * ps, -(x - P.x) * ps + (z - P.z) * pc], s: [TENNIS, 11.885, 5.485, 0], b: [F.belag, F.hell, fl] }; });
      const aussen = F.art === BAHNEN ? F.ringe.length > 1 ? huelle(F.ringe) : F.ringe[0] : null, schmal = F.b < 16;
      if (aussen) eigen.uv = schmal ? (x, z) => [B - ((x - F.x) * -s + (z - F.z) * c), 0] : (x, z) => [abstandRing(x, z, aussen), 0];
      for (const R of F.ringe) legen(N, R, plaetze.length ? (x, z) => { let b = null, d = 1e9; for (const q of plaetze) { const e = Math.hypot(q.P.x - x, q.P.z - z); if (e < d) { d = e; b = q; } } return b; } : () => eigen, plaetze.length ? 2 : 1, .045);
      const stellen = (name, u, v, w, g = 1) => { const [x, z] = ort(u, v); ding(name, x, H(x, z), z, F.a * -1 + w, g); return [x, z]; }, linie = (u0, v0, u1, v1) => sperre(...ort(u0, v0), ...ort(u1, v1));
      if (F.art === FUSSBALL || F.art === OHNE) { const gross = F.l > 78, name = gross ? 'tor' : 'torklein', h = gross ? 3.66 : 2.5, e = F.art === OHNE ? L - Math.min(4, L * .1) : L; F.tor = e; F.hoch = gross ? 2.44 : 2; for (const r of [-1, 1]) { stellen(name, r * (e + .06), 0, r > 0 ? 0 : Math.PI); for (const v of [-h, h]) linie(r * e, v, r * (e + 1.6), v); linie(r * (e + 1.7), -h, r * (e + 1.7), h); } }
      if (F.art === HOCKEY) { F.tor = L; F.hoch = 2.1; for (const r of [-1, 1]) { stellen('torhockey', r * (L + .05), 0, r > 0 ? 0 : Math.PI); linie(r * (L + 1.2), -1.83, r * (L + 1.2), 1.83); } }
      if (F.art === BOLZ && F.l > 14) { F.tor = L - .5; F.hoch = 2; for (const r of [-1, 1]) { stellen('bolztor', r * (L - .35), 0, r > 0 ? 0 : Math.PI); linie(r * (L - .1), -1.6, r * (L - .1), 1.6); } }
      if (F.art === KORB) for (const r of F.l > 18 ? [-1, 1] : [1]) { const [x, z] = stellen('korbball', r * (L - .1), 0, r > 0 ? 0 : Math.PI); sperre(x, z, x, z); }
      if (F.art === BEACH) { stellen('beachnetz', 0, 0, 0); for (const v of [-4.6, 4.6]) linie(0, v, 0, v); }
      for (const P of F.plaetze) { ding('tennisnetz', P.x, H(P.x, P.z), P.z, -P.a); const pc = Math.cos(P.a), ps = Math.sin(P.a); sperre(P.x + ps * 6.4, P.z - pc * 6.4, P.x - ps * 6.4, P.z + pc * 6.4); }
      if (F.merk & 1) for (const [u, v] of [[-.27, -1], [.27, -1], [-.27, 1], [.27, 1]]) for (const ab of [2.6, 3.8, 5, 6.2, 7.6]) { const [x, z] = ort(u * F.l, v * (B + ab)); if (T.maske[((z - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - T.kx * K + 40) * T.ms | 0)] === 0 && !T.felder.some(Q => Q !== F && Math.abs((x - Q.x) * Math.cos(Q.a) + (z - Q.z) * Math.sin(Q.a)) < Q.l / 2 + .5 && Math.abs(-(x - Q.x) * Math.sin(Q.a) + (z - Q.z) * Math.cos(Q.a)) < Q.b / 2 + .5)) { ding('flutlicht', x, H(x, z), z, -F.a + (v < 0 ? -Math.PI / 2 : Math.PI / 2)); sperre(x, z, x, z); break; } }
    }
    // Ballfangzäune hinter Toren und Grundlinien, nur wo Platz ist
    const zaun = []; for (const F of T.felder) { const setz = (P, u, breit) => { const c = Math.cos(P.a), s = Math.sin(P.a), n = Math.round(breit / 6); for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * 6, x = P.x + c * u - s * v, z = P.z + s * u + c * v; let ok = x > T.kx * K + 3 && x < T.kx * K + K - 3 && z > T.kz * K + 3 && z < T.kz * K + K - 3 && !zaun.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.6); for (let k = -3; ok && k <= 3; k += .5) if (T.maske[((z + c * k - T.kz * K + 40) * T.ms | 0) * T.MP + ((x - s * k - T.kx * K + 40) * T.ms | 0)] & 27) ok = false; if (!ok || T.felder.some(Q => Q !== F && Q.art !== BAHNEN && Math.abs((x - Q.x) * Math.cos(Q.a) + (z - Q.z) * Math.sin(Q.a)) < Q.l / 2 && Math.abs(-(x - Q.x) * Math.sin(Q.a) + (z - Q.z) * Math.cos(Q.a)) < Q.b / 2)) continue; zaun.push([x, z]); ding('ballfang', x, Math.min(H(x - s * 3, z + c * 3), H(x + s * 3, z - c * 3)), z, -P.a); sperre(x + s * 3, z - c * 3, x - s * 3, z + c * 3); } };
      if ((F.art === FUSSBALL || F.art === HOCKEY) && F.l > 60) for (const r of [-1, 1]) setz(F, r * (F.l / 2 + 4), 30); for (const P of F.plaetze) for (const r of [-1, 1]) setz(P, r * 17.6, 18); }
    for (const G of T.geraete) { const y = H(G.x, G.z); G.y = y; const n = NAMEN[G.art], c = Math.cos(G.a), s = Math.sin(G.a), wahl = BUNT[G.art] ? Math.abs(Math.round(G.x * 7.3 + G.z * 13.1)) % BUNT[G.art] : 0;
      if (G.art === BAHN) { const at = u => [G.x + c * u, G.z + s * u], h = G.l / 2, [a, b] = [-h, h].map(u => H(...at(u))), m = Math.max(1, Math.round(G.l)); G.y0 = a; G.y1 = b; for (const u of [-h, h]) { const [x, z] = at(u); ding('bock', x, H(x, z), z, -G.a); for (const v of [-.9, .9]) sperre(x - s * v, z + c * v, x - s * v, z + c * v); } for (let i = 0; i < m; i++) { const f = (i + .5) / m, [x, z] = at((f - .5) * G.l); ding('seil', x, a + (b - a) * f + 3 - Math.sin(f * Math.PI) * .25, z, -G.a, G.l / m); } continue; }
      ding(n + (wahl || ''), G.x, y, G.z, -G.a); const li = (u, v, u2, v2) => sperre(G.x + c * u - s * v, G.z + s * u + c * v, G.x + c * u2 - s * v2, G.z + s * u2 + c * v2);
      if (G.art === 1 || G.art === 7) { li(-1.9, -.9, -1.9, .9); li(1.9, -.9, 1.9, .9); } else if (G.art === 2) li(-.8, 0, .8, 0); else if (G.art === 4) li(-1.4, 0, 1.4, 0); else if (G.art === 9) { li(-1.1, 0, -1.1, 0); li(1.1, 0, 1.1, 0); } else if (G.art === 10) li(-1.3, 0, 1.3, 0); else if (G.art === 12) li(-1, 0, 2.6, 0); else if (G.art === 13) li(-.5, 0, .5, 0); else if (G.art === 14) { li(-1.5, -.6, 1.5, -.6); li(-1.5, .6, 1.5, .6); } else if (G.art === 15) li(-1.2, 0, 1.2, 0); else if (G.art === 16) continue; else li(0, 0, 0, 0); }
    if (N.i.length) { const g = new THREE.BufferGeometry(); for (const [n, k, a] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['aS', 's', 4], ['aB', 'b', 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(N[k], a)); g.setIndex(N.i); const m = new THREE.Mesh(g, belag()); m.receiveShadow = true; gr.add(m); }
    if (fest.length) { T.sportnetz = zusammen(fest); gr.add(T.sportnetz); }
  }
  /** Alle festen Geräte der Kachel in einem Stück: ein Zeichenaufruf statt vieler */
  const MITNETZ = ['tor', 'torklein', 'torhockey', 'beachnetz', 'tennisnetz', 'ballfang'], FORMV = new Map();
  function zusammen(l, W = GERAETE) {
    let FORM = FORMV.get(W); if (!FORM) FORMV.set(W, FORM = {}); // je Modul eigene Namen
    let n = 0; for (const q of l) { const g = FORM[q[0]] ||= W[q[0]](); n += g.attributes.position.count; } const p = new Float32Array(n * 3), no = new Int8Array(n * 3), c = new Uint8Array(n * 3), rm = new Float32Array(n * 3); let k = 0;
    for (const [name, x, y, z, w, gr] of l) { const A = FORM[name].attributes, P = A.position.array, N = A.normal.array, C = A.color.array, R = A.rm.array, co = Math.cos(w), si = Math.sin(w); for (let i = 0; i < P.length; i += 3, k += 3) { p[k] = x + (co * P[i] + si * P[i + 2]) * gr; p[k + 1] = y + P[i + 1] * gr; p[k + 2] = z + (co * P[i + 2] - si * P[i]) * gr; no[k] = (co * N[i] + si * N[i + 2]) * 127; no[k + 1] = N[i + 1] * 127; no[k + 2] = (co * N[i + 2] - si * N[i]) * 127; for (let j = 0; j < 3; j++) { c[k + j] = Math.min(255, C[i + j] * 255 + .5); rm[k + j] = R[i + j]; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('rm', new THREE.BufferAttribute(rm, 3)); const m = new THREE.Mesh(g, dingMat); m.castShadow = m.receiveShadow = true; return m;
  }
  /** Außenring aus den beiden Hälften einer Laufbahn: die Punkte, die am weitesten draußen liegen */
  function huelle(R) { const P = R.flat().map(([x, z]) => [x, z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), k = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), u = [], o = []; for (const p of P) { while (u.length > 1 && k(u[u.length - 2], u[u.length - 1], p) <= 0) u.pop(); u.push(p); } for (const p of P.reverse()) { while (o.length > 1 && k(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } return [...u.slice(0, -1), ...o.slice(0, -1)]; }

  // ---------- Formen. x zeigt entlang des Feldes nach außen, z quer
  const RO = '#c8232b', GE = '#e9b51c', BL = '#1f5fa8', GR = '#3c7a3a', HO = '#9a6f42', ST = '#8d9598', WE = '#f1f1ee';
  const duenn = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  function stab(a, b, r, farbe, art = MET) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q); return [r > .03 ? rohr : duenn, farbe, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, l, r], art, [e.x, e.y, e.z]]; }
  const tor = (b, h, t, r = .06) => [stab([0, 0, -b], [0, h, -b], r, WE, LACK), stab([0, 0, b], [0, h, b], r, WE, LACK), stab([0, h, -b - r], [0, h, b + r], r, WE, LACK), stab([t, .03, -b], [t, .03, b], r * .5, ST), ...[-b, b].flatMap(z => [stab([0, .03, z], [t, .03, z], r * .5, ST), stab([0, h, z], [t * .42, h, z], r * .4, ST), stab([t * .42, h, z], [t, .03, z], r * .4, ST)])];
  /** Netzflächen: Vierecke mit uv in Metern */
  function netz(vierecke) { const p = [], n = [], u = [], ix = []; for (const V of vierecke) { const o = p.length / 3, a = new THREE.Vector3(...V[0]), b = new THREE.Vector3(...V[1]), c = new THREE.Vector3(...V[3]), k = b.clone().sub(a), l = c.clone().sub(a), q = k.clone().cross(l).normalize(); V.forEach((e, i) => { p.push(...e); n.push(q.x, q.y, q.z); const d = new THREE.Vector3(...e).sub(a); u.push(d.dot(k) / k.length(), d.dot(l) / l.length()); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
  const tornetz = (b, h, t) => netz([[[t * .42, h, -b], [t * .42, h, b], [t, .03, b], [t, .03, -b]], [[0, h, -b], [0, h, b], [t * .42, h, b], [t * .42, h, -b]], ...[-b, b].map(z => [[0, 0, z], [t, 0, z], [t * .42, h, z], [0, h, z]])]);
  const maschen = (name, weite, faden, farbe) => pbr({ side: THREE.DoubleSide }, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTu=uv;');
    einsetzen(s, `gSchnee=0.;vec2 q=vTu/${weite},w=max(fwidth(q),vec2(1e-4)),d=abs(fract(q)-.5),b=vec2(${faden}/${weite}*.5);vec2 k=clamp((b-(.5-d))/w+.5,0.,1.)*min(vec2(1.),2.*b/w);float de=1.-(1.-k.x)*(1.-k.y);if(de<=ign(gl_FragCoord.xy)*.98+.01)discard;vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=vec3(${farbe});float ra=.8,me=0.;gGlanz=.02;`, IGNF + 'varying vec2 vTu;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  }, name);
  const SCHAUKEL = [...[-1.9, 1.9].flatMap(x => [stab([x, 0, -.95], [x, 2.35, 0], .045, HO, HOLZ), stab([x, 0, .95], [x, 2.35, 0], .045, HO, HOLZ)]), stab([-2.05, 2.35, 0], [2.05, 2.35, 0], .05, HO, HOLZ)];
  const kegelF = (g => { g.computeVertexNormals(); return g; })(new THREE.ConeGeometry(1, 1, 4, 1).toNonIndexed()), tierF = new THREE.SphereGeometry(1, 12, 9);
  /** Podest mit Leiter und Rutsche nach +x; mit Dach in einer Farbe, ohne Dach oder nur als Rutsche */
  function turm(dach, klein, rand = GE) {
    const P = [[-.6, -.6], [-.6, .6], [.6, -.6], [.6, .6]].map(([x, z]) => klein ? [x * .7 + .15, z * .55] : [x, z]), hoch = klein ? 2.05 : dach ? 2.7 : 2.3, t = P.map(([x, z]) => stab([x, 0, z], [x, hoch, z], klein ? .035 : .055, klein ? ST : HO, klein ? MET : HOLZ)); t.push([kiste, klein ? ST : HO, [klein ? .1 : 0, 1.4, 0], klein ? [1, .06, .7] : [1.3, .07, 1.3], klein ? MET : HOLZ]); if (dach) t.push([kegelF, dach, [0, 3.0, 0], [1.15, .75, 1.15], LACK, [0, Math.PI / 4, 0]]);
    for (const z of klein ? [-.33, .33] : [-.6, .6]) for (const y of [1.65, 1.95]) t.push(stab([klein ? -.27 : -.6, y, z], [klein ? .57 : .6, y, z], .025, rand, LACK)); for (const z of [-.28, .28]) t.push(stab([-1.15, 0, z], [-.62, 1.5, z], .03, klein ? ST : HO, klein ? MET : HOLZ)); for (let i = 1; i < 6; i++) t.push(stab([-1.15 + i * .09, i * .25, -.28], [-1.15 + i * .09, i * .25, .28], .02, ST));
    if (klein) for (const z of [-.28, .28]) t.push(stab([-.62, 1.4, z], [-.3, 1.4, z], .03, ST)); const w = Math.atan2(1.08, 2.0); t.push([kiste, '#b9c0c4', [1.62, .89, 0], [2.29, .03, .46], [.25, .85, 0], [0, 0, -w]], [kiste, '#b9c0c4', [2.95, .33, 0], [.62, .03, .46], [.25, .85, 0]]); for (const z of [-.25, .25]) t.push([kiste, rand, [1.62, .97, z], [2.29, .2, .04], LACK, [0, 0, -w]], [kiste, rand, [2.95, .42, z], [.62, .18, .04], LACK]); t.push(stab([2.9, 0, 0], [2.9, .33, 0], .04, ST)); return form(t);
  }
  const GERAETE = {
    schaukel: () => form(SCHAUKEL), nest: () => form(SCHAUKEL),
    ...Object.fromEntries([RO, BL, GR, null].map((f, i) => ['turm' + (i || ''), () => turm(f)])), ...Object.fromEntries([GE, RO, BL].map((f, i) => ['rutsche' + (i || ''), () => turm(null, 1, f)])),
    ...Object.fromEntries([RO, GR, BL].map((f, i) => ['spielhaus' + (i || ''), () => form([[kiste, HO, [0, .12, 0], [1.6, .1, 1.5], HOLZ], [kiste, HO, [-.7, .65, 0], [.05, 1, 1.4], HOLZ], ...[-.68, .68].flatMap(z => [[kiste, HO, [0, .42, z], [1.4, .55, .05], HOLZ], [kiste, HO, [0, 1.1, z], [1.4, .1, .05], HOLZ], [kiste, HO, [-.45, .85, z], [.5, .45, .05], HOLZ]]), ...[-.5, .5].map(z => [kiste, HO, [.7, .65, z], [.05, 1, .42], HOLZ]), ...[-1, 1].map(r => [kiste, f, [0, 1.42, r * .42], [1.75, .05, 1.02], LACK, [r * .62, 0, 0]]), ...[-.7, .7].flatMap(x => [[kiste, HO, [x, 1.25, 0], [.04, .24, 1], HOLZ], [kiste, HO, [x, 1.45, 0], [.04, .2, .5], HOLZ]])])])),
    klettern: () => { const t = []; for (const x of [-1.6, 0, 1.6]) for (const z of [-.65, .65]) t.push(stab([x, 0, z], [x, 2.25, z], .055, HO, HOLZ)); for (const z of [-.65, .65]) t.push(stab([-1.7, 2.2, z], [1.7, 2.2, z], .05, HO, HOLZ)); for (let i = 0; i < 6; i++) t.push(stab([.1 + i * .28, 2.2, -.65], [.1 + i * .28, 2.2, .65], .02, ST), stab([-1.6, .3 + i * .32, -.65], [-1.6, .3 + i * .32, .65], .024, GE, LACK)); for (let i = 0; i < 5; i++) t.push(stab([-1.45 + i * .3, .1, .65], [-1.45 + i * .3, 2.2, .65], .014, RO, PLA), stab([-1.6, .3 + i * .42, .65], [0, .3 + i * .42, .65], .014, RO, PLA)); return form(t); }, // Hangelleiter, Sprossen und Kletternetz
    klettern1: () => { const t = [], hoch = [[1, 2], [2, 3], [1, 2]], da = new Set(), w = .85, zu = (a, b) => { const k = a.join() + '|' + b.join(); if (!da.has(k)) { da.add(k); t.push(stab(a.map((q, i) => i === 1 ? q * w : (q - (i ? 1 : 1.5)) * w), b.map((q, i) => i === 1 ? q * w : (q - (i ? 1 : 1.5)) * w), .024, [RO, BL, GE][(a[0] + a[2]) % 3], LACK)); } }; hoch.forEach((r, i) => r.forEach((n, j) => { for (let y = 0; y < n; y++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { zu([i + a, y, j + b], [i + a, y + 1, j + b]); if (!a) zu([i, y + 1, j + b], [i + 1, y + 1, j + b]); if (!b) zu([i + a, y + 1, j], [i + a, y + 1, j + 1]); } })); return form(t); }, // Würfel aus Rohren
    balken: () => form([stab([-1.35, .42, 0], [1.35, .42, 0], .09, HO, HOLZ), stab([-1.05, 0, 0], [-1.05, .42, 0], .07, HO, HOLZ), stab([1.05, 0, 0], [1.05, .42, 0], .07, HO, HOLZ)]),
    trampolin: () => form([[new THREE.CylinderGeometry(1, 1, 1, 24), BL, [0, .05, 0], [1.1, .06, 1.1], PLA], [new THREE.CylinderGeometry(1, 1, 1, 24), '#1d2023', [0, .065, 0], [.85, .06, .85], PLA]]),
    bock: () => form([...[-1, 1].flatMap(r => [stab([-.35, 0, r * 1.05], [0, 3.15, r * .12], .06, HO, HOLZ), stab([.35, 0, r * 1.05], [0, 3.15, r * .12], .06, HO, HOLZ)]), stab([0, 3.1, -.3], [0, 3.1, .3], .07, HO, HOLZ)]), seil: () => form([stab([-.52, 0, 0], [.52, 0, 0], .012, ST)]),
    pyramide: () => { const t = [stab([0, 0, 0], [0, 4.2, 0], .07, ST)], E = [0, 1, 2, 3].map(i => [Math.cos(i * 1.571 + .785) * 2.7, Math.sin(i * 1.571 + .785) * 2.7]); for (let k = 0; k < 8; k++) { const f = k / 8; for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4], y = f * 4.1 + .12, g = 1 - f; t.push(stab([a[0] * g, y, a[1] * g], [b[0] * g, y, b[1] * g], .016, RO, PLA)); } } for (const [x, z] of E) t.push(stab([x, .05, z], [0, 4.2, 0], .022, RO, PLA)); for (let i = 0; i < 4; i++) for (const f of [.33, .67]) { const a = E[i], b = E[(i + 1) % 4]; t.push(stab([a[0] + (b[0] - a[0]) * f, .05, a[1] + (b[1] - a[1]) * f], [0, 4.2, 0], .014, RO, PLA)); } return form(t); },
    wippe: () => form([[kiste, ST, [0, .22, 0], [.24, .44, .3], MET]]),
    ...Object.fromEntries([GR, RO, GE, BL].map((f, i) => ['federtier' + (i || ''), () => form([[rohr, '#6b6f73', [0, .18, 0], [.09, .36, .09], MET], [tierF, f, [0, .52, 0], [.42, .2, .16], LACK], [tierF, f, [.36, .74, 0], [.17, .17, .13], LACK], [tierF, WE, [.45, .79, .08], [.035, .035, .03], LACK], [tierF, WE, [.45, .79, -.08], [.035, .035, .03], LACK], stab([.2, .68, -.24], [.2, .68, .24], .018, GE, LACK), [kiste, HO, [-.1, .72, 0], [.3, .03, .26], HOLZ]])])),
    karussell: () => form([[new THREE.CylinderGeometry(1, 1, 1, 20), BL, [0, .16, 0], [1.25, .06, 1.25], LACK], [rohr, ST, [0, .45, 0], [.06, .9, .06], MET], ...[0, 1, 2, 3].flatMap(i => { const c = Math.cos(i * 1.571), s = Math.sin(i * 1.571); return [stab([c * 1.1, .18, s * 1.1], [c * 1.1, .85, s * 1.1], .025, GE, LACK), stab([c * 1.1, .85, s * 1.1], [0, .85, 0], .022, GE, LACK)]; })]),
    sandkasten: () => form([[-1.4, 0, .16, 2.96], [1.4, 0, .16, 2.96], [0, -1.4, 2.7, .16], [0, 1.4, 2.7, .16]].map(([x, z, a, b]) => [kiste, HO, [x, .14, z], [a, .28, b], HOLZ])),
    reck: () => form([stab([-1.1, 0, 0], [-1.1, 2, 0], .05, ST), stab([1.1, 0, 0], [1.1, 1.5, 0], .05, ST), stab([0, 0, 0], [0, 2, 0], .05, ST), stab([-1.1, 1.9, 0], [0, 1.9, 0], .022, WE), stab([0, 1.4, 0], [1.1, 1.4, 0], .022, WE)]),
    tischtennis: () => form([[kiste, '#2f5d4a', [0, .73, 0], [2.74, .07, 1.525], PLA], [kiste, WE, [0, .767, 0], [2.74, .004, .02], PLA], ...[-.755, .755].map(z => [kiste, WE, [0, .767, z], [2.74, .004, .02], PLA]), [kiste, ST, [0, .84, 0], [.015, .15, 1.7], MET], ...[-.85, .85].map(x => [kiste, '#a5a29a', [x, .35, 0], [.16, .7, 1.1], [.85, 0, 0]])]),
    tor: () => form(tor(3.66, 2.44, 1.9)), torklein: () => form(tor(2.5, 2, 1.5, .05)), torhockey: () => form([...tor(1.83, 2.14, 1.2, .04), [kiste, '#2b3a4a', [1.15, .23, 0], [.04, .46, 3.66], PLA]]),
    bolztor: () => form([stab([0, 0, -1.5], [0, 2, -1.5], .05, ST), stab([0, 0, 1.5], [0, 2, 1.5], .05, ST), stab([0, 2, -1.55], [0, 2, 1.55], .05, ST), ...Array.from({ length: 13 }, (_, i) => stab([.45, .05, -1.5 + i * .25], [.45, 2, -1.5 + i * .25], .012, ST)), ...[.05, 2].map(y => stab([.45, y, -1.5], [.45, y, 1.5], .03, ST)), ...[-1.5, 1.5].flatMap(z => [stab([0, 2, z], [.45, 2, z], .025, ST), stab([0, .05, z], [.45, .05, z], .025, ST)])]),
    korbball: () => form([stab([0, 0, 0], [0, 3, 0], .07, ST), stab([0, 3, 0], [-1.1, 3.35, 0], .05, ST), [kiste, WE, [-1.2, 3.45, 0], [.04, 1.05, 1.8], PLA], [kiste, RO, [-1.225, 3.25, 0], [.01, .05, .6], PLA], [kiste, RO, [-1.225, 3.65, 0], [.01, .05, .6], PLA], [new THREE.TorusGeometry(.225, .012, 6, 18), '#e0561c', [-1.5, 3.05, 0], [1, 1, 1], MET, [Math.PI / 2, 0, 0]]]),
    beachnetz: () => form([stab([0, 0, -4.7], [0, 2.5, -4.7], .05, BL, LACK), stab([0, 0, 4.7], [0, 2.5, 4.7], .05, BL, LACK), [kiste, GE, [0, 2.4, 0], [.02, .07, 9.2], PLA], [kiste, GE, [0, 1.45, 0], [.02, .05, 9.2], PLA]]),
    tennisnetz: () => form([stab([0, 0, -6.4], [0, 1.07, -6.4], .045, GR, LACK), stab([0, 0, 6.4], [0, 1.07, 6.4], .045, GR, LACK), [kiste, WE, [0, .97, 0], [.025, .06, 12.7], PLA], [kiste, WE, [0, .48, 0], [.02, .92, .05], PLA], [kiste, GR, [.9, .24, 7.6], [.45, .06, 1.4], LACK], [kiste, GR, [.9, .12, 7.1], [.4, .24, .05], LACK], [kiste, GR, [.9, .12, 8.1], [.4, .24, .05], LACK]]),
    ballfang: () => form([stab([0, 0, -3], [0, 4, -3], .035, '#4d5a50', LACK), stab([0, 0, 3], [0, 4, 3], .035, '#4d5a50', LACK), stab([0, 4, -3], [0, 4, 3], .018, '#4d5a50', LACK), stab([0, .08, -3], [0, .08, 3], .014, '#4d5a50', LACK)]),
    flutlicht: () => form([[mastR, '#9aa2a5', [0, 8, 0], [.16, 16, .16], MET], [kiste, '#9aa2a5', [0, 15.9, 0], [.1, .1, 2.4], MET], ...[-.9, -.3, .3, .9].flatMap(z => [[kiste, '#50565a', [.12, 16.1, z], [.24, .36, .46], MET, [0, 0, -.5]], [kiste, '#eaf0ff', [.225, 16.04, z], [.03, .30, .40], [.3, 0, 20], [0, 0, -.5]]])]),
  };
  async function laden() {
    const w = FERN ? .6 : 1; netzStoff = maschen('maschen', '.12', '.006', '.62'); const eng = maschen('maschen2', '.045', '.007', '.02'), draht = maschen('maschen3', '.05', '.0035', '.045,.07,.05');
    for (const [n, geo, max, weit, m] of [['tor', tornetz(3.66, 2.44, 1.9), 10, 170, netzStoff], ['torklein', tornetz(2.5, 2, 1.5), 10, 140, netzStoff], ['torhockey', tornetz(1.83, 2.14, 1.2), 4, 140, netzStoff], ['beachnetz', netz([[[0, 1.45, -4.6], [0, 1.45, 4.6], [0, 2.4, 4.6], [0, 2.4, -4.6]]]), 6, 110, netzStoff], ['tennisnetz', netz([[[0, .05, -6.35], [0, .05, 6.35], [0, .95, 6.35], [0, .95, -6.35]]]), 24, 130, eng], ['ballfang', netz([[[0, .08, -3], [0, .08, 3], [0, 4, 3], [0, 4, -3]]]), 90, 100, draht]]) new Schwarm(n, geo, m, max, weit * w, { schluessel: 'netz' + n });
    // Bewegliches: Bälle, Schaukelsitze, Wippbalken, Schläger
    const viele = (geo, mat, max, sch = true) => { const m = new THREE.InstancedMesh(geo, mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = sch; m.receiveShadow = true; m.count = 0; m.visible = false; szene.add(m); return m; };
    baelle = viele(new THREE.SphereGeometry(1, 14, 10), pbr({}, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iF;varying vec3 vO,vFa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vFa=iF;'); einsetzen(s, 'vec3 N=normalize(vWN),nW=N,em=vec3(0.),alb=vFa;float ra=.5,me=0.;if(vFa.r>.6&&vFa.b>.6){vec3 a=abs(normalize(vO));float f=step(.80,max(a.x,max(a.y,a.z)))+step(.90,(a.x+a.y+a.z)*.5774)*.9;alb*=1.-.9*min(f,1.);}gGlanz=.04;', 'varying vec3 vO,vFa;'); }, 'ball'), 40);
    baelle.geometry.setAttribute('iF', new THREE.InstancedBufferAttribute(new Float32Array(120), 3));
    const kette = [-.24, .24].map(x => stab([x, 0, 0], [x, -1.85, 0], .008, ST));
    sitze = { seilbahn: viele(form([stab([0, 0, 0], [0, -2.2, 0], .014, '#22262a', PLA), [kiste, ST, [0, .02, 0], [.3, .1, .05], MET], [new THREE.CylinderGeometry(1, 1, 1, 14), RO, [0, -2.22, 0], [.17, .05, .17], PLA]]), dingMat, 4), schaukel: viele(form([...kette, [kiste, '#25282b', [0, -1.86, 0], [.52, .04, .2], PLA]]), dingMat, 28), nest: viele(form([...[-.55, .55].flatMap(x => [stab([x, 0, 0], [x * .9, -1.75, -.5], .009, ST), stab([x, 0, 0], [x * .9, -1.75, .5], .009, ST)]), [new THREE.TorusGeometry(.58, .045, 6, 22), RO, [0, -1.78, 0], [1, 1, 1], PLA, [Math.PI / 2, 0, 0]], ...[-.35, -.12, .12, .35].flatMap(q => [stab([q, -1.79, -.45], [q, -1.79, .45], .012, '#22262a', PLA), stab([-.45, -1.79, q], [.45, -1.79, q], .012, '#22262a', PLA)])]), dingMat, 8), wippe: viele(form([[kiste, GE, [0, 0, 0], [2.9, .08, .2], LACK], ...[-1, 1].flatMap(r => [stab([r * .95, .04, -.18], [r * .95, .32, -.18], .016, ST), stab([r * .95, .04, .18], [r * .95, .32, .18], .016, ST), stab([r * .95, .32, -.2], [r * .95, .32, .2], .018, ST)])]), dingMat, 10) };
    stoecke = viele(form([stab([0, 0, 0], [0, -.88, 0], .014, '#1d2126', PLA), stab([0, -.88, 0], [0, -.93, -.10], .02, WE, PLA)]), dingMat, 16, false);
    schlaeger = viele(form([[rohr, '#22262a', [0, .1, 0], [.014, .22, .014], PLA], [new THREE.TorusGeometry(.13, .011, 6, 18), RO, [0, .38, 0], [1, 1.25, 1], PLA], ...[-.08, -.03, .03, .08].map(x => [kiste, WE, [x, .38, 0], [.003, .28, .003], PLA]), ...[-.1, -.04, .04, .1].map(y => [kiste, WE, [0, .38 + y, 0], [.23, .003, .003], PLA])]), dingMat, 16, false);
  }

  // ---------- Menschen
  const TEAM = [0, 1, 2, 3, 4, 5], mensch = (x, z, extra) => { const W = { art: Math.random() < .5 ? 'mann' : 'frau', gr: 1, ph: Math.random() * 6, weite: 0, v: 0, sitz: 0, kurs: zz(0, 6.28), x, z, y: (extra && extra.boden || H(x, z)) + .05, saat: Math.random(), von: true, ab: .05, ...extra }; leute.push(W); return W; };
  /** Kinder: kleiner, in bunter Kleidung */
  const kind = (x, z, extra) => mensch(x, z, { gr: zz(.62, .80), saat: 12 + Math.random() * .98, ...extra });
  /** W mit dem Gesäß auf (x, y, z) setzen, um nick nach hinten gelehnt */
  const hocken = (W, x, y, z, kurs, nick = 0) => { const h = .43 * W.gr, s = Math.sin(nick) * h; W.kurs = kurs; W.nick = nick; W.x = x + Math.sin(kurs) * s; W.z = z - Math.cos(kurs) * s; W.y = y - Math.cos(nick) * h; W.weite = 0; W.sitz = 1; };
  function lauf(W, zx, zz2, tempo, dt, drehe = 9) {
    const dx = zx - W.x, dz = zz2 - W.z, d = Math.hypot(dx, dz), soll = d < .15 ? 0 : Math.min(tempo, d * 2.6); W.v += (soll - W.v) * Math.min(1, dt * 5); if (d > .1) W.kurs += wink(Math.atan2(dx, -dz) - W.kurs) * Math.min(1, dt * drehe);
    const g = Math.min(d, W.v * dt); if (d > .01) { W.x += dx / d * g; W.z += dz / d * g; } schritt(W, dt); return d;
  }
  function schritt(W, dt) { W.ph += W.v * dt * (W.v > 2.4 ? 3.1 : 4.3) / W.gr; W.weite += (Math.min(1.5, W.v / 1.9 + (W.v > .2 ? .2 : 0)) - W.weite) * Math.min(1, dt * 8); W.y = (W.boden || H(W.x, W.z)) + W.ab + (W.sprung || 0); }
  const steh = (W, dt, blick) => { W.v = 0; if (blick != null) W.kurs += wink(blick - W.kurs) * Math.min(1, dt * 5); schritt(W, dt); };
  const ort = (F, u, v) => [F.x + Math.cos(F.a) * u - Math.sin(F.a) * v, F.z + Math.sin(F.a) * u + Math.cos(F.a) * v], hin = (F, x, z) => [(x - F.x) * Math.cos(F.a) + (z - F.z) * Math.sin(F.a), -(x - F.x) * Math.sin(F.a) + (z - F.z) * Math.cos(F.a)];
  const ton = (was, R, x, z) => { const d = Math.hypot(x - R.x, z - R.z); if (d < 75) Klang.rufen(was, d, Math.sin(Math.atan2(x - R.x, -(z - R.z)) - R.kurs)); };

  /** Fußball, Hockey und Bolzplatz: beide Mannschaften halten ihre Ordnung, die nächsten gehen zum Ball, gespielt wird nach vorn */
  function mannschaft(F) {
    const L = F.tor || F.l / 2, B = F.b / 2, n = F.l > 78 ? VIEL ? 5 : 7 : F.l > 40 ? 5 : 3, halle = F.halle ? { boden: F.y } : null, jung = F.art === BOLZ || F.art === OHNE && F.belag !== 0 || F.l < 60 || Math.random() < .45, t1 = Math.random() * 5 | 0, t2 = (t1 + 1 + Math.random() * 4 | 0) % 5 + (F.art === HOCKEY ? 0 : 0), S = [];
    const PLAETZE = n > 5 ? [[-.97, 0], [-.6, -.45], [-.6, .45], [-.3, 0], [-.15, -.55], [-.12, .55], [.12, 0]] : n > 3 ? [[-.97, 0], [-.55, -.4], [-.55, .4], [-.15, .1], [.1, -.2]] : [[-.95, 0], [-.4, -.35], [-.2, .35]];
    for (const [r, t] of [[1, t1], [-1, t2]]) PLAETZE.forEach(([u, v], i) => { const [x, z] = ort(F, u * r * L * .8, v * B); S.push(mensch(x, z, { art: 'mann', gr: jung ? zz(.72, .92) : zz(.96, 1.04), saat: F.art === BOLZ ? 12 + Math.random() * .98 : 5 + (i ? t : 5) + Math.random() * .98, r, pu: u, pv: v, tw: !i, stock: F.art === HOCKEY, ...halle, tempo: jung ? zz(3.6, 4.6) : zz(4.6, 6) })); });
    const ball = { x: F.x, z: F.z, y: 0, ...halle, vx: 0, vy: 0, vz: 0, r: F.art === HOCKEY ? .04 : .11, f: F.art === HOCKEY ? [.8, .5, .05] : [.75, .75, .72] };
    return { F, S, ball, L, B, ruhe: 1.5, bei: null, takt(dt, R) {
      const b = ball, [bu, bv] = hin(F, b.x, b.z); this.ruhe -= dt;
      if (this.ruhe > 0) { b.vx = b.vz = 0; for (const W of S) { const [x, z] = ort(F, W.pu * W.r * L * .8, W.pv * B); if (lauf(W, x, z, 2.6, dt) < .4) W.kurs += wink(Math.atan2(b.x - W.x, -(b.z - W.z)) - W.kurs) * Math.min(1, dt * 4); } if (this.ruhe < dt * 2) this.bei = null; return; }
      for (const r of [1, -1]) {
        let nah = null, zwei = null, d1 = 1e9, d2 = 1e9; for (const W of S) if (W.r === r && !W.tw) { const d = Math.hypot(W.x - b.x - b.vx * .35, W.z - b.z - b.vz * .35); if (d < d1) { zwei = nah; d2 = d1; nah = W; d1 = d; } else if (d < d2) { zwei = W; d2 = d; } }
        for (const W of S) if (W.r === r) {
          if (W.sperre > 0) W.sperre -= dt; let zu, zv, tempo = W.tempo; const eigen = -r * L;
          if (W.tw) { zu = eigen + r * klemme(Math.abs(bu - eigen) * .08, .5, 4); zv = klemme(bv * .35, -F.b * .06 - 1, F.b * .06 + 1); tempo = 4; if (Math.abs(bu - eigen) < L * .22 && Math.hypot(bu - zu, bv - zv) < 5) { zu = bu; zv = bv; } }
          else if (W === nah && !(this.bei && this.bei.r === r && this.bei !== W)) { zu = bu + (b.vx * Math.cos(F.a) + b.vz * Math.sin(F.a)) * .3; zv = bv + (-b.vx * Math.sin(F.a) + b.vz * Math.cos(F.a)) * .3; tempo = W.tempo * (W.sperre > 0 ? .3 : 1.05); }
          else { zu = klemme(W.pu * r * L * .75 + bu * .55 + r * (this.bei && this.bei.r === r ? L * .12 : 0), -L * .94, L * .94); zv = klemme(W.pv * B * .85 + bv * .3 + Math.sin(uhr * .3 + W.saat * 40) * 2, -B * .92, B * .92); tempo = Math.hypot(...hin(F, W.x, W.z).map((q, i) => q - [zu, zv][i])) > 8 ? W.tempo * .85 : 2.4; }
          const [x, z] = ort(F, zu, zv); lauf(W, x, z, tempo, dt, 7); if (W.v < .5) W.kurs += wink(Math.atan2(b.x - W.x, -(b.z - W.z)) - W.kurs) * Math.min(1, dt * 4);
          if (!(W.sperre > 0) && b.y < 1 && Math.hypot(b.x - W.x, b.z - W.z) < (W.tw ? 1.2 : .75)) this.ballan(W, bu, bv, R);
        }
      }
      if (this.bei) { const W = this.bei; W.haelt -= dt; const s = Math.sin(W.kurs), c = -Math.cos(W.kurs), vor = .55 + Math.sin(W.ph * 2) * .14; b.x += (W.x + s * vor - b.x) * Math.min(1, dt * 14); b.z += (W.z + c * vor - b.z) * Math.min(1, dt * 14); b.vx = s * W.v; b.vz = c * W.v; b.y = 0; b.vy = 0;
        const [wu, wv] = hin(F, W.x, W.z), zt = [W.r * L - wu, -wv]; const [x, z] = ort(F, wu + zt[0], wv + zt[1] * .6 + Math.sin(uhr + W.saat * 9) * 4); lauf(W, x, z, W.tempo * .82, dt * .6, 4); if (W.haelt < 0) this.spielen(W, wu, wv, R); }
      else { const br = Math.exp(-dt * (b.y > .02 ? .12 : .75)); b.vx *= br; b.vz *= br; b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; b.vy = b.vy < -1.6 ? -b.vy * .5 : 0; } b.x += b.vx * dt; b.z += b.vz * dt; }
      b.dreh = (b.dreh || 0) + Math.hypot(b.vx, b.vz) * dt / b.r;
      const [u, v] = hin(F, b.x, b.z); if (Math.abs(u) > L) { const h = F.halle ? 1.42 : F.l > 78 && F.art !== HOCKEY ? 3.6 : F.art === BOLZ ? 1.45 : F.art === HOCKEY ? 1.8 : 2.45; if (Math.abs(v) < h && b.y < F.hoch) { ton(jung ? 'jubelkind' : 'jubel', R, b.x, b.z); this.ruhe = 5; this.bei = null; const g = Math.sign(u); for (const W of S) if (W.r === g) W.freut = 3; setTimeout(() => { [b.x, b.z] = [F.x, F.z]; b.y = 0; }, 1600); } else { this.aus(Math.sign(u) * L * .92, klemme(v, -B * .5, B * .5) * .5); } }
      else if (Math.abs(v) > B) this.aus(u, Math.sign(v) * (B - .3));
      for (const W of S) if (W.freut > 0) { W.freut -= dt; W.sprung = Math.abs(Math.sin(uhr * 7 + W.saat * 9)) * .28; } else W.sprung = 0;
    }, ballan(W, bu, bv, R) { if (this.bei && this.bei.r === W.r) return; if (this.bei) { if (Math.random() < .6) { W.sperre = .8; return; } this.bei.sperre = 1; } this.bei = W; W.haelt = W.tw ? .7 : zz(.35, 2.1); if (Math.hypot(ball.vx, ball.vz) > 7) ton('schuss', R, W.x, W.z); },
    spielen(W, u, v, R) { // Schuss aufs Tor oder Pass zum am besten stehenden Mitspieler
      this.bei = null; W.sperre = .7; const b = ball, weit = W.r * L - u, los = (zu, zv, hoch, tempo) => { const [x, z] = ort(F, zu, zv), d = Math.hypot(x - b.x, z - b.z) || 1, t = klemme(tempo, 5, 24); b.vx = (x - b.x) / d * t; b.vz = (z - b.z) / d * t; b.vy = hoch; W.kurs = Math.atan2(b.vx, -b.vz); ton('schuss', R, b.x, b.z); };
      if (Math.abs(weit) < Math.min(20, L * .5) && !W.tw) { los(W.r * L * 1.03, zz(-1, 1) * (F.halle ? 2 : F.l > 78 ? 5 : 3), zz(0, 4.5), zz(15, 22) * (jung ? .8 : 1)); return; }
      let wahl = null, g = -1e9; for (const M of S) if (M.r === W.r && M !== W && !M.tw) { const [mu, mv] = hin(F, M.x, M.z), d = Math.hypot(mu - u, mv - v); if (d < 4 || d > 42) continue; let eng = 9; for (const Q of S) if (Q.r !== W.r) eng = Math.min(eng, Math.hypot(Q.x - M.x, Q.z - M.z)); const w = (mu - u) * W.r * .6 + eng * 1.4 - Math.abs(d - 15) * .4 + Math.random() * 7; if (w > g) { g = w; wahl = [mu + W.r * 2.5, mv, d]; } }
      if (wahl) los(wahl[0], wahl[1], wahl[2] > 22 ? zz(4, 6.5) : 0, 4.5 + wahl[2] * .72); else los(W.r * L * .8, zz(-.6, .6) * B, 4, 14);
    }, aus(u, v) { [ball.x, ball.z] = ort(F, u, v); ball.vx = ball.vy = ball.vz = ball.y = 0; this.bei = null; if (Math.random() < .35) ton('pfiff', RR, ball.x, ball.z); } };
  }

  /** Training in der Sporthalle, zu jeder Tages- und Nachtzeit: Trainingsspiel, der Trainer geht am Rand mit, zwei laufen sich zwischen den Hütchen warm */
  const HALLEN = [];
  function training(F) {
    const m = mannschaft(F), da = (u, v, extra) => { const [x, z] = ort(F, u, v); return mensch(x, z, { boden: F.y, art: 'mann', ...extra }); }, trainer = da(0, -11.75, { gr: 1.02, saat: .37 }), warm = [0, 1].map(i => da(-14 + i * 6, 11.9, { gr: .97, saat: 5 + i * 2 + .4, u: -14 + i * 6, r: 1, tempo: 2.9 - i * .25 })); let pfeife = 9;
    return { F, S: [...m.S, trainer, ...warm], teile: [m], takt(dt, R) {
      m.takt(dt, R); const b = m.ball, [bu] = hin(F, b.x, b.z), zu = klemme(bu * .6, -11, 11), [tu] = hin(F, trainer.x, trainer.z); if (Math.abs(zu - tu) > (trainer.v > .3 ? .5 : 3)) lauf(trainer, ...ort(F, zu, -11.75), 1.5, dt); else steh(trainer, dt, Math.atan2(b.x - trainer.x, -(b.z - trainer.z))); if ((pfeife -= dt) < 0) { pfeife = zz(18, 40); ton('pfiff', R, trainer.x, trainer.z); }
      for (const W of warm) { W.u += W.r * W.tempo * dt; if (Math.abs(W.u) > 17) { W.r = -Math.sign(W.u); W.u = 17 * Math.sign(W.u); } lauf(W, ...ort(F, W.u + W.r * .8, 11.95 + Math.sin(W.u * 1.571) * .3), W.tempo, dt); }
    } };
  }

  /** Hin und her über ein Netz: Tennis, Beachvolleyball, Tischtennis. hoch = Scheitel über der Linie */
  function gegenueber(P, m) {
    const S = [], b = { x: P.x, z: P.z, y: 1, r: m.r, f: m.f, vx: 0, vz: 0 }, je = m.je || 1; for (const r of [-1, 1]) for (let i = 0; i < je; i++) { const v = je > 1 ? (i - .5) * m.b : 0, [x, z] = ort(P, r * m.l, v); S.push(mensch(x, z, { gr: m.kinder ? zz(.75, .92) : zz(.95, 1.04), r, v0: v, kurs: Math.atan2(-Math.cos(P.a) * r, Math.sin(P.a) * r), schlaeger: m.schlaeger, ab: m.ab ?? .05, ...m.extra })); }
    const Q = { F: P, S, ball: b, t: 0, dauer: 1, seite: 1, von: [-m.l, 0], zu: [m.l, 0], pause: 1 };
    const schlag = R => { Q.seite = -Q.seite; Q.von = Q.zu; const fehler = Math.random() < m.fehler; Q.zu = [Q.seite * m.l * zz(.82, 1.05), zz(-.5, .5) * m.b * (fehler ? 1.7 : 1)]; Q.ende = fehler; Q.dauer = (Math.abs(Q.zu[0] - Q.von[0]) / m.tempo) * zz(.9, 1.15); Q.t = 0; ton(m.ton, R, b.x, b.z); Q.auf = false; };
    Q.takt = (dt, R) => {
      if (Q.pause > 0) { Q.pause -= dt; b.y = -9; for (const W of S) { const [x, z] = ort(P, W.r * m.l, W.v0); lauf(W, x, z, 1.4, dt); if (W.v < .2) W.kurs += wink(Math.atan2(P.x - W.x, -(P.z - W.z)) - W.kurs) * Math.min(1, dt * 5); } if (Q.pause <= 0) { Q.seite = Math.random() < .5 ? 1 : -1; Q.zu = [Q.seite * m.l, 0]; schlag(R); } return; }
      Q.t += dt / Q.dauer; const f = Math.min(1, Q.t), u = Q.von[0] + (Q.zu[0] - Q.von[0]) * f, v = Q.von[1] + (Q.zu[1] - Q.von[1]) * f, sp = m.springt; let y; if (sp && f > sp) { const q = (f - sp) / (1 - sp); y = 4 * m.nach * q * (1 - q) + q * m.h; if (!Q.auf) { Q.auf = true; if (m.tonAuf) ton(m.tonAuf, R, b.x, b.z); } } else { const q = sp ? f / sp : f; y = m.h * (1 - q) + (sp ? 0 : m.h * q) + 4 * m.hoch * q * (1 - q); }
      const [x, z] = ort(P, u, v); b.dreh = (b.dreh || 0) + dt * 20; b.x = x; b.z = z; b.y = y + (m.tisch || 0);
      for (const W of S) { const dran = W.r === Math.sign(Q.zu[0]) && (je < 2 || Math.sign(Q.zu[1] || 1) === Math.sign(W.v0)), vz = dran ? klemme(Q.zu[1] - .45 * W.r * -1, -m.b * .8, m.b * .8) : W.v0; const [x2, z2] = ort(P, W.r * (m.l + (dran ? .35 : 0)), vz); lauf(W, x2, z2, m.lauf, dt, 0); W.kurs += wink(Math.atan2(b.x - W.x, -(b.z - W.z)) - W.kurs) * Math.min(1, dt * 6); W.hieb = dran && f > .8 ? (f - .8) * 5 : Math.max(0, (W.hieb || 0) - dt * 3); W.sprung = m.sprung && dran && f > .85 ? Math.sin((f - .85) / .15 * 3.14) * .35 : 0; }
      if (f >= 1) { if (Q.ende) { Q.pause = zz(2, 4.5); } else schlag(R); }
    };
    return Q;
  }
  const TENNISART = { l: 11.6, b: 6, r: .045, f: [.55, .75, .05], tempo: 17, hoch: 1.0, h: .85, springt: .8, nach: .9, fehler: .16, ton: 'tennis', tonAuf: null, lauf: 4.4, schlaeger: 1 }, TTART = { l: 2.05, b: 1.1, r: .02, f: [.9, .9, .88], tempo: 4.6, hoch: .22, h: .24, springt: .74, nach: .16, fehler: .12, ton: 'pingpong', tonAuf: 'pingpong', lauf: 1.8, tisch: .77 }, BEACHART = { l: 4.6, b: 3.6, r: .105, f: [.85, .70, .15], tempo: 5.4, hoch: 2.4, h: 1.9, fehler: .2, ton: 'volley', lauf: 3.4, je: 2, sprung: true, extra: {} };

  /** Körbe werfen: reihum, der Ball springt zurück */
  function koerbe(F) {
    const S = [], n = 2 + Math.random() * 3 | 0, L = F.l / 2 - 1.6, b = { x: F.x, z: F.z, y: 1, r: .12, f: [.60, .22, .06], vx: 0, vz: 0 }; for (let i = 0; i < n; i++) { const [x, z] = ort(F, L - zz(3, 6), (i / n - .4) * Math.min(9, F.b * .8)); S.push(mensch(x, z, { gr: zz(.85, 1.05) })); }
    const Q = { F, S, ball: b, wer: S[0], art: 'hat', t: 0 };
    Q.takt = (dt, R) => {
      const [kx, kz] = ort(F, L, 0), W = Q.wer; Q.t += dt;
      if (Q.art === 'hat') { const s = Math.sin(W.kurs), c = -Math.cos(W.kurs); if (Q.t < 1.8) { const f = Math.abs(Math.sin(Q.t * 6.5)); b.x = W.x + s * .4 + Math.cos(W.kurs) * .2; b.z = W.z + c * .4 + Math.sin(W.kurs) * .2; b.y = .12 + f * .75; if (f < .12 && !Q.tipp) { Q.tipp = 1; ton('prellen', R, b.x, b.z); } else if (f > .5) Q.tipp = 0; } else { b.x = W.x + s * .25; b.z = W.z + c * .25; b.y = 1.3 + (Q.t - 1.8) * 1.5; W.sprung = Math.max(0, Math.sin((Q.t - 1.8) * 5)) * .3; } if (Q.t > 2.4) { Q.art = 'fliegt'; Q.t = 0; Q.von = [b.x, b.y, b.z]; Q.trifft = Math.random() < .5; W.sprung = 0; } }
      else if (Q.art === 'fliegt') { const f = Q.t / 1.05, zx = kx + (Q.trifft ? 0 : zz(-.02, .02) + .2), y1 = Q.trifft ? 3.05 : 3.2; b.x = Q.von[0] + (zx - Q.von[0]) * f; b.z = Q.von[2] + (kz - Q.von[2]) * f; b.y = Q.von[1] + (y1 - Q.von[1]) * f + 4 * 1.35 * f * (1 - f); if (f >= 1) { Q.art = 'springt'; Q.t = 0; Q.von = [b.x, b.y, b.z]; Q.hol = nehmen(S); Q.zu = ort(F, L - zz(1.5, 4), zz(-2.5, 2.5)); ton(Q.trifft ? 'korb' : 'brett', R, b.x, b.z); } }
      else { const f = Math.min(1, Q.t / 1.7); b.x = Q.von[0] + (Q.zu[0] - Q.von[0]) * f; b.z = Q.von[2] + (Q.zu[1] - Q.von[2]) * f; const g = Q.t; b.y = .12 + Math.abs(Math.cos(Math.min(g * 2.1, 12))) * 2.9 * Math.exp(-g * 1.1); if (Q.t > .4) { const d = lauf(Q.hol, Q.zu[0], Q.zu[1], 3.4, dt); if (d < .5 && f >= 1) { Q.wer = Q.hol; Q.art = 'zurueck'; Q.t = 0; Q.platz = ort(F, L - zz(3, 6.4), zz(-.42, .42) * Math.min(9, F.b)); } } }
      if (Q.art === 'zurueck') { const W2 = Q.wer, d = lauf(W2, Q.platz[0], Q.platz[1], 2.2, dt); b.x = W2.x + Math.sin(W2.kurs) * .4; b.z = W2.z - Math.cos(W2.kurs) * .4; b.y = .15 + Math.abs(Math.sin(Q.t * 7)) * .7; if (d < .4) { Q.art = 'hat'; Q.t = 0; } }
      for (const W of S) if (!(Q.art === 'zurueck' && W === Q.wer) && !(Q.art === 'springt' && W === Q.hol)) steh(W, dt, Math.atan2((W === Q.wer ? kx : b.x) - W.x, -((W === Q.wer ? kz : b.z) - W.z))); b.dreh = (b.dreh || 0) + dt * 6;
    };
    return Q;
  }

  /** Läuferinnen und Läufer auf der Rundbahn, in einer der Bahnen */
  function runden(F) {
    const S = [], ring = huelle(F.ringe), lang = []; let l = 0; for (let i = 0; i < ring.length; i++) { lang.push(l); l += Math.hypot(ring[(i + 1) % ring.length][0] - ring[i][0], ring[(i + 1) % ring.length][1] - ring[i][1]); }
    let mx = 0, mz = 0; for (const p of ring) { mx += p[0] / ring.length; mz += p[1] / ring.length; } for (let i = 0, n = 2 + Math.random() * 4 | 0; i < n; i++) S.push(mensch(ring[0][0], ring[0][1], { s: zz(0, l), tempo: zz(2.5, 4.4), nach: zz(1.2, 5.8), gr: zz(.94, 1.04) }));
    return { F, S, takt(dt) { for (const W of S) { W.s = (W.s + W.tempo * dt) % l; let i = lang.length - 1; while (lang[i] > W.s) i--; const a = ring[i], b = ring[(i + 1) % ring.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = (W.s - lang[i]) / d, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, r = Math.hypot(mx - x, mz - z) || 1; const nx = x + (mx - x) / r * W.nach, nz = z + (mz - z) / r * W.nach, da = Math.hypot(nx - W.x, nz - W.z); if (da > 5) { W.x = nx; W.z = nz; } if (da > .001) W.kurs += wink(Math.atan2(nx - W.x, -(nz - W.z)) - W.kurs) * Math.min(1, dt * 6); W.x += (nx - W.x) * Math.min(1, dt * 6); W.z += (nz - W.z) * Math.min(1, dt * 6); W.v = W.tempo; schritt(W, dt); } } };
  }

  // ---------- Spielplatz: jedes Gerät hat höchstens ein, zwei Kinder; der Rest spielt Fangen
  const SITZ = { 1: [[-.95], [.95]], 7: [[0]] };
  function spielplatz(G, id) {
    const S = [], Q = { F: { x: 0, z: 0, l: 20, b: 20, a: 0 }, S, G, id }; for (const g of G) { Q.F.x += g.x / G.length; Q.F.z += g.z / G.length; }
    const punkt = (g, u, v) => [g.x + Math.cos(g.a) * u - Math.sin(g.a) * v, g.z + Math.sin(g.a) * u + Math.cos(g.a) * v];
    for (const g of G) {
      if (g.art === 1 || g.art === 7) for (const [u] of SITZ[g.art]) if (Math.random() < .55) { const W = kind(...punkt(g, u, 0), { tut: 'schaukelt', g, u, sitz: g.art === 1 ? 1 : 1, ph: 0 }); W.schwung = zz(.45, .85); S.push(W); }
      if (g.art === BAHN && Math.random() < .75) S.push(kind(...punkt(g, -g.l / 2 - .6, 1), { tut: 'gleitet', g, t: zz(-3, 0) }));
      if (g.art === 14 && Math.random() < .55) S.push(kind(...punkt(g, -1.85, 0), { tut: 'steigt', g, t: zz(0, 9) }));
      if ((g.art === 2 || g.art === 12) && Math.random() < .8) for (let i = 0; i < (Math.random() < .5 ? 2 : 1); i++) S.push(kind(...punkt(g, -2 - i, 0), { tut: 'rutscht', g, t: -i * 4 }));
      if (g.art === 4 && Math.random() < .6) for (const r of [-1, 1]) S.push(kind(...punkt(g, r * 1.2, 0), { tut: 'wippt', g, u: r * 1.18, sitz: 1 }));
      if (g.art === 5 && Math.random() < .4) S.push(kind(g.x, g.z, { tut: 'federt', g, sitz: 1, gr: zz(.56, .66) }));
      if (g.art === 6 && Math.random() < .5) for (const w of [0, 2.1]) S.push(kind(g.x, g.z, { tut: 'dreht', g, w }));
      if (g.art === 3 && Math.random() < .6) S.push(kind(g.x, g.z, { tut: 'klettert', g, w: (Math.random() * 4 | 0) * 1.571 + .785, t: zz(0, 9) }));
      if (g.art === 8 && Math.random() < .6) S.push(kind(...punkt(g, .4, .3), { tut: 'buddelt', g, sitz: 1, gr: zz(.55, .66) }));
    }
    if (Math.random() < .6) { const n = 2 + Math.random() * 2 | 0, l = []; for (let i = 0; i < n; i++) { const W = kind(Q.F.x + zz(-5, 5), Q.F.z + zz(-5, 5), { tut: 'fangen', tempo: zz(2.4, 3.3) }); S.push(W); l.push(W); } Q.jagd = l; l[0].faengt = true; }
    if (Math.random() < .5) S.push(mensch(Q.F.x + zz(-6, 6), Q.F.z + zz(-6, 6), { tut: 'schaut' }));
    Q.takt = (dt, R) => { for (const W of S) {
      const g = W.g, bo = g ? g.y + .02 : 0;
      if (W.tut === 'schaukelt') { const w = g.phase ||= {}, k = W.u, a = Math.sin(uhr * 2.25 + W.saat * 9) * W.schwung; w[k] = a; const [x, z] = punkt(g, W.u, Math.sin(a) * 1.83); hocken(W, x, bo + 2.33 - Math.cos(a) * 1.83, z, g.a + Math.PI, a * .9); }
      else if (W.tut === 'wippt') { const a = Math.sin(uhr * 1.5 + g.x) * .2; g.kipp = a; const [x, z] = punkt(g, W.u * Math.cos(a), 0); hocken(W, x, bo + .52 + Math.sin(a) * W.u, z, Math.atan2(g.x - x, -(g.z - z)), a * Math.sign(W.u)); }
      else if (W.tut === 'federt') { const a = Math.sin(uhr * 5 + g.x) * .10; const [x, z] = punkt(g, -.1 + a, 0); hocken(W, x, bo + .73, z, g.a + Math.PI / 2, a); }
      else if (W.tut === 'dreht') { const w = (g.dreh ||= 0) + W.w; W.x = g.x + Math.cos(w) * .8; W.z = g.z + Math.sin(w) * .8; W.y = bo + .19; W.kurs = Math.atan2(g.x - W.x, -(g.z - W.z)); W.weite = 0; }
      else if (W.tut === 'klettert') { W.t += dt; const h = (1 - Math.cos(W.t * .35)) * 1.25, f = 1 - h / 4.1, x = g.x + Math.cos(g.a + W.w) * 2.7 * f * .72, z = g.z + Math.sin(g.a + W.w) * 2.7 * f * .72; W.x = x + Math.cos(g.a + W.w) * .22; W.z = z + Math.sin(g.a + W.w) * .22; W.y = bo + h; W.kurs = Math.atan2(g.x - W.x, -(g.z - W.z)); W.ph = W.t * 3; W.weite = .7 * Math.abs(Math.sin(W.t * .35)); W.nick = .22; }
      else if (W.tut === 'steigt') { W.t += dt; const h = Math.max(0, Math.sin(W.t * .4)) * 1.1, [x, z] = punkt(g, -1.86, Math.sin(W.saat * 20) * .3); W.x = x; W.z = z; W.y = bo + h; W.kurs = g.a + Math.PI / 2; W.ph = W.t * 3; W.weite = h > .02 ? .6 * Math.abs(Math.cos(W.t * .4)) : 0; W.nick = .08; }
      else if (W.tut === 'gleitet') { // hinunter auf dem Teller, zu Fuß zurück
        W.t += dt; const lang = g.l / 3.6 + 1.2, auf = f => { g.faehrt = f; const u = (f - .5) * g.l, [x, z] = punkt(g, u, 0); return [x, g.y0 + (g.y1 - g.y0) * f + 2.97 - Math.sin(f * Math.PI) * .25, z]; };
        if (W.t < 0) { g.pendel = 0; auf(.04); steh(W, dt); } else if (W.t < lang) { const q = W.t / lang, f = .04 + (q < .3 ? q * q / .51 : (q - .15) / .85) * .92, [x, y, z] = auf(f); g.pendel = Math.sin(W.t * 2.4) * .08; hocken(W, x, y - 2.17, z, g.a + Math.PI / 2, 0); if (!W.quiekt) { W.quiekt = 1; ton('kinder', R, x, z); } }
        else { W.sitz = 0; W.nick = 0; W.quiekt = 0; W.y = H(W.x, W.z) + .05; g.pendel = 0; const [x, z] = punkt(g, -g.l / 2 + .8, .9), d = lauf(W, x, z, 2.2, dt); auf(Math.max(.04, Math.min(.96, ((W.x - g.x) * Math.cos(g.a) + (W.z - g.z) * Math.sin(g.a)) / g.l + .5))); if (d < .4 || W.t > lang + 40) W.t = -zz(1, 3); } }
      else if (W.tut === 'buddelt') hocken(W, W.x, bo + .06, W.z, W.kurs, -.15 + Math.sin(uhr * 1.3 + W.saat * 9) * .1);
      else if (W.tut === 'rutscht') { W.t += dt; W.sitz = 0; W.nick = 0; if (W.t < 0) { const [x, z] = punkt(g, -2.2, .5); lauf(W, x, z, 1.5, dt); } else if (W.t < 3) { const f = W.t / 3, [x, z] = punkt(g, -1.3 + f * .6, 0); W.x = x; W.z = z; W.y = bo + f * 1.45; W.kurs = g.a + Math.PI / 2; W.ph = W.t * 7; W.weite = .7; W.nick = .15; } else if (W.t < 4) { const [x, z] = punkt(g, -.7 + (W.t - 3) * 1.1, 0); W.x = x; W.z = z; W.y = bo + 1.45; W.ph += dt * 6; W.weite = .5; } else if (W.t < 5.6) { const f = (W.t - 4) / 1.6, u = .45 + f * f * 2.5; const [x, z] = punkt(g, u, 0); hocken(W, x, bo + Math.max(.36, 1.45 - (u - .6) * .54), z, g.a + Math.PI / 2, .25); if (!W.quiekt) { W.quiekt = 1; if (Math.random() < .5) ton('kinder', R, x, z); } } else { W.y = H(W.x, W.z) + .05; const s = W.t < 8.4 ? 1.4 * (W.seite ||= Math.random() < .5 ? 1.6 : -1.6) : 0, [x, z] = W.t < 7 ? punkt(g, 3.4, s) : W.t < 9.5 ? punkt(g, -.3, s * 1.1) : punkt(g, -1.9, 0); const d = lauf(W, x, z, 2.3, dt); if (W.t > 9.5 && d < .4 || W.t > 16) { W.t = Math.random() < .25 ? -3 : 0; W.quiekt = 0; } } }
      else if (W.tut === 'fangen') { const l = Q.jagd, F = l.find(q => q.faengt); let zx, zz2; if (W.faengt) { let o = null, d = 1e9; for (const q of l) if (q !== W && q.frei !== uhr) { const e = Math.hypot(q.x - W.x, q.z - W.z); if (e < d) { d = e; o = q; } } zx = o.x; zz2 = o.z; if (d < .8 && !(W.warte > uhr)) { W.faengt = false; o.faengt = true; o.warte = uhr + 1.4; ton('kinder', R, W.x, W.z); } } else { const dx = W.x - F.x, dz = W.z - F.z, d = Math.hypot(dx, dz) || 1, mx = Q.F.x - W.x, mz = Q.F.z - W.z, m = Math.hypot(mx, mz) || 1, k = d < 6 ? 1 : .2, h = Math.max(0, m - 7) * .3; zx = W.x + dx / d * 3 * k + mx / m * h * 3 + Math.sin(uhr + W.saat * 20); zz2 = W.z + dz / d * 3 * k + mz / m * h * 3 + Math.cos(uhr * .8 + W.saat * 30); }
        if (W.warte > uhr) { steh(W, dt); continue; } const ax = W.x, az = W.z; lauf(W, zx, zz2, W.tempo * (W.faengt ? 1.06 : 1), dt, 6); for (const q of G) { const e = Math.hypot(W.x - q.x, W.z - q.z), r = q.art === BAHN ? 0 : GROESSE[q.art] * .8 + .2; if (e < r && e > .01) { W.x = q.x + (W.x - q.x) / e * r; W.z = q.z + (W.z - q.z) / e * r; } } const ug = untergrund(W.x, W.z); if (ug === 'haus' || ug === 'wasser' || ug === 'strasse') { W.x = ax; W.z = az; W.v = 0; } }
      else if (W.tut === 'schaut') { let o = null, d = 1e9; for (const q of S) if (q !== W && q.gr < .9) { const e = Math.hypot(q.x - W.x, q.z - W.z); if (e < d) { d = e; o = q; } } steh(W, dt, o ? Math.atan2(o.x - W.x, -(o.z - W.z)) : null); }
      if (Math.random() < dt * .012 && W.gr < .9) ton('kinder', R, W.x, W.z);
    } for (const g of G) if (g.art === 6) g.dreh = (g.dreh || 0) + (S.some(W => W.g === g) ? dt * 1.5 : 0); };
    return Q;
  }

  // ---------- Bestand: wer spielt wo? Einmal ausgelost bleibt es so, bis man weit weg war
  const los = new Map(); // je Platz: Glückszahl, gilt für diese Fahrt
  function bestand(R, zeit) {
    const alt = spiele; spiele = spiele.filter(Q => Math.hypot(Q.F.x - R.x, Q.F.z - R.z) < WEIT + 40 + Q.F.l / 2 && Q.zeit === zeit); if (spiele.length !== alt.length) { const da = new Set(spiele.flatMap(Q => Q.S)); leute = leute.filter(W => da.has(W)); }
    for (const F of HALLEN) if (Math.hypot(F.x - R.x, F.z - R.z) < 62 && !spiele.some(Q => Q.id === F.id)) { const Q = training(F); Q.id = F.id; Q.zeit = zeit; spiele.push(Q); }
    const max = VIEL ? 20 : 44; if (leute.length > max) return;
    const dabei = new Set(spiele.map(Q => Q.id)), l = [], glueck = id => { if (!los.has(id)) los.set(id, Math.random()); return los.get(id); };
    for (const T of kacheln.values()) { if (!T.fertig || !T.felder || abstand(T, R.x, R.z) > WEIT + 60) continue;
      for (const F of T.felder) { const e = Math.hypot(F.x - R.x, F.z - R.z) - F.l * .45; if (e < WEIT && !dabei.has(F.id)) l.push([e, F.id, F]); }
      if (T.geraete.length) { T.spielplaetze ||= gruppen(T.geraete); for (const g of T.spielplaetze) { const e = Math.hypot(g[0].x - R.x, g[0].z - R.z); if (e < Math.min(WEIT, 100) && !dabei.has(g.id)) l.push([e, g.id, null, g]); } } }
    l.sort((a, b) => a[0] - b[0]);
    for (const [, id, F, g] of l) {
      if (leute.length > max) break; const q = glueck(id); let Q = null; if (zeit === 2 && !(F && F.merk & 1)) continue; // nachts nur Training unter Flutlicht
     
      if (g) { if (q < (zeit === 3 ? .06 : zeit === 1 ? .35 : .85)) Q = g.length === 1 && g[0].art === 10 ? q < .5 ? gegenueber(g[0], { ...TTART, kinder: q < .25 }) : null : spielplatz(g, id); }
      else if (zeit === 3 && !(F.belag === 0 && q < .3)) Q = null;
      else if ((F.art === FUSSBALL || F.art === HOCKEY) && q < (F.belag === 0 || F.belag === 5 ? .85 : .4) || F.art === OHNE && q < .4 || F.art === BOLZ && F.tor && q < .6) Q = mannschaft(F);
      else if (F.art === TENNIS) { const S = [], P = F.plaetze.filter((_, i) => (q * 97 + i * .618) % 1 < .5).slice(0, 5).map(p => gegenueber(p, { ...TENNISART, extra: { saat: 11 + Math.random() * .98 } })); if (P.length) Q = { F, S: P.flatMap(p => p.S), teile: P, takt(dt, R) { for (const p of P) p.takt(dt, R); } }; }
      else if (F.art === KORB && q < .6) Q = koerbe(F); else if (F.art === BEACH && q < .5) Q = gegenueber(F, BEACHART); else if (F.art === BAHNEN && F.ringe.length > 1 && q < .7) Q = runden(F);
      if (Q) { Q.id = id; Q.zeit = zeit; spiele.push(Q); } else spiele.push({ id, F: F || { x: g[0].x, z: g[0].z, l: 10 }, S: [], zeit, takt() {} });
    }
  }
  /** Geräte, die beieinander stehen, sind ein Spielplatz */
  function gruppen(G) { const l = [], frei = new Set(G); for (const g of G) { if (!frei.has(g)) continue; const s = [g]; frei.delete(g); for (let i = 0; i < s.length; i++) for (const q of frei) if (Math.hypot(q.x - s[i].x, q.z - s[i].z) < 16 && q.art !== 10 && s[i].art !== 10) { s.push(q); frei.delete(q); } s.id = 'g' + g.x.toFixed(1) + ':' + g.z.toFixed(1); l.push(s); } return l; }

  const Mx = new THREE.Matrix4(), Vx = new THREE.Vector3(), Qx = new THREE.Quaternion(), Ex = new THREE.Euler(0, 0, 0, 'YXZ'), Gx = new THREE.Vector3();
  function setzen(m, x, y, z, rx, ry, rz, g = 1) { if (m.count >= m.instanceMatrix.count) return -1; Mx.compose(Vx.set(x - m.position.x, y, z - m.position.z), Qx.setFromEuler(Ex.set(rx, ry, rz)), Gx.setScalar(g)); Mx.toArray(m.instanceMatrix.array, m.count * 16); return m.count++; }
  function bild(dt, R, zeit) {
    if (!sitze) return; RR = R; uhr += dt; if (uhr > suche) { suche = uhr + .6; bestand(R, zeit); } const hell = zeit === 2 ? .3 : zeit === 1 ? .12 : 0; /* Flutlicht */ flut.value += (hell - flut.value) * Math.min(1, dt * .8);
    const beweglich = [baelle, sitze.schaukel, sitze.nest, sitze.wippe, sitze.seilbahn, schlaeger, stoecke], ax = Math.round(R.x / 200) * 200, az = Math.round(R.z / 200) * 200; for (const m of beweglich) { m.count = 0; m.position.set(ax, 0, az); }
    for (const Q of spiele) Q.takt(dt, R); for (const p of [...spiele.flatMap(Q => Q.teile || [Q]), ...Schule.baelle.map(ball => ({ ball }))]) { if (p.ball && p.ball.y > -1) { const b = p.ball, i = setzen(baelle, b.x, (b.boden || H(b.x, b.z)) + .05 + b.r + b.y, b.z, 0, Math.atan2(b.vx || 0, -(b.vz || 0)) * -1, 0, b.r); if (i >= 0) { const w = -(b.dreh || 0); Mx.fromArray(baelle.instanceMatrix.array, i * 16).multiply(new THREE.Matrix4().makeRotationX(w % 6.283)).toArray(baelle.instanceMatrix.array, i * 16); baelle.geometry.attributes.iF.array.set(b.f, i * 3); } } }
    for (const W of leute) { if (W.stock) { const s = Math.sin(W.kurs), c = -Math.cos(W.kurs); setzen(stoecke, W.x + s * .22 - c * .24, W.y + .95 * W.gr, W.z + c * .22 + s * .24, .42 + Math.sin(W.ph) * W.weite * .1, -W.kurs, .12, W.gr); } if (W.schlaeger) { const s = Math.sin(W.kurs), c = -Math.cos(W.kurs), h = W.hieb || 0, u = .30, v = .22 + h * .15; setzen(schlaeger, W.x + s * v - c * u, W.y + (.92 + h * .28) * W.gr, W.z + c * v + s * u, -.9 + h * .7, -W.kurs, -.5, 1); } }
    for (const T of kacheln.values()) { if (T.sportnetz) T.sportnetz.visible = abstand(T, R.x, R.z) < (FERN ? 150 : 260); if (!T.fertig || !T.geraete || !T.geraete.length || abstand(T, R.x, R.z) > 130) continue; for (const g of T.geraete) { if (g.art === BAHN && g.y1 !== undefined && Math.hypot(g.x - R.x, g.z - R.z) < 130) { const f = g.faehrt ?? .04, u = (f - .5) * g.l; setzen(sitze.seilbahn, g.x + Math.cos(g.a) * u, g.y0 + (g.y1 - g.y0) * f + 2.97 - Math.sin(f * Math.PI) * .25, g.z + Math.sin(g.a) * u, 0, -g.a, g.pendel || 0); continue; } if (g.art !== 1 && g.art !== 7 && g.art !== 4 || Math.hypot(g.x - R.x, g.z - R.z) > (g.art === 4 ? 90 : 130)) continue; if (g.art === 4) { setzen(sitze.wippe, g.x, g.y + .48, g.z, 0, -g.a, g.kipp ?? .17); continue; } for (const [u] of SITZ[g.art]) { const a = g.phase ? g.phase[u] || 0 : 0; setzen(g.art === 1 ? sitze.schaukel : sitze.nest, g.x + Math.cos(g.a) * u, g.y + 2.33, g.z + Math.sin(g.a) * u, -a, -g.a, 0); } } }
    for (const m of beweglich) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } baelle.geometry.attributes.iF.needsUpdate = true;
  }
  return { laden, lesen, malen, besetzt, feld, bauen, zusammen, bild, HALLEN, get leute() { return leute; }, get spiele() { return spiele; }, los, lauf, steh, ton };
})();
