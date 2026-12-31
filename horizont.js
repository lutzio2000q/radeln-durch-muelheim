'use strict';
// Der Horizont: Gelände, Wälder, Städte und Flüsse rund 25 km um Mülheim, dazu die großen Bauwerke der Nachbarstädte (daten/horizont.json, bilder/horizont.webp, werkzeuge/2z_horizont.py).
// Ein Netz für alles; hohe Häuser der eigenen Stadt stehen mit darin und verschwinden, sobald ihre Kachel gebaut ist.
const Horizont = (() => {
  const PI = Math.PI, SPAR = FERN || stufe === 'niedrig', uDecke = { value: null }, uDeckeOrt = { value: new THREE.Vector4(0, 0, 1, 1) }, uKachel = { value: null };
  const leinwandBild = document.getElementById('bild');
  let netz = null, rotor = null, lichter = null, D = null;
  const farbe = (() => { const m = new Map(); return h => { let c = m.get(h); if (!c) { const f = new THREE.Color('#' + h); m.set(h, c = [f.r, f.g, f.b]); } return c; }; })();

  // ---------- Farben des Bodens aus der Bodenbedeckung (Rot Häuser, Grün Bäume, Blau Wasser)
  const BODEN = `uniform sampler2D uDecke;uniform vec4 uDeckeOrt;
vec3 decke(vec2 p){return texture2D(uDecke,(p-uDeckeOrt.xy)/uDeckeOrt.zw).rgb;}
vec3 fernlicht(vec2 p,float d,float haus){vec2 q=p/46.;float k=1.-smoothstep(3000.,7000.,d),h=hash(floor(q)),w=length(fract(q)-.5);return mix(vec3(1.,.62,.28),vec3(.95,.9,.75),step(.8,fract(h*7.)))*haus*mix(.05,step(.62,h)*smoothstep(.16,.02,w)*2.6,k)*smoothstep(.35,.9,uNacht);}
vec3 fernboden(vec2 p,float d){vec3 a=decke(p);float k=1.-smoothstep(2500.,9000.,d);vec2 q=DR*p/vec2(260.,190.);float s=hash(floor(q+rausch(p*.0011)*3.));
 vec3 feld=mix(vec3(.075,.125,.022),s<.42?vec3(.11,.155,.032):s<.68?vec3(.058,.10,.02):s<.88?vec3(.27,.21,.085):vec3(.13,.09,.05),mix(.35,.9,k));
 vec3 wald=vec3(.026,.052,.011)*mix(1.,.6+.8*rausch(p*.045),k),dach=mix(vec3(.17,.145,.125),vec3(.15,.155,.16),smoothstep(.55,.95,a.r));
 {float w=hash(floor(p/370.+rausch(p*.004)))*1.57;vec2 r=mat2(cos(w),-sin(w),sin(w),cos(w))*p/vec2(21.,16.),f=abs(fract(r)-.5);float h=hash(floor(r));vec3 e=max(f.x-.34,f.y-.31)<0.&&h>.22?(h<.5?vec3(.17,.082,.052):h<.8?vec3(.10,.10,.11):vec3(.24,.225,.20)):mix(vec3(.055,.085,.022),vec3(.13,.13,.13),smoothstep(.5,.9,a.r));dach=mix(dach,e*1.15,k*k*.8);}
 dach*=.8+.4*rausch(p*.009);float o=max(0.,1.-a.r-a.g-a.b);
 float gr=clamp(1.-a.r-a.b,0.,1.);vec3 c=(feld*o+wald*a.g)/max(o+a.g,.001);c=mix(c,c*vec3(1.5,.95,.65),max(uJahr.x,uJahr.y*.7)*.8);
 c=mix(c,dach,a.r/max(a.r+a.g+o,.001));c=mix(c,vec3(.545,.60,.68)*mix(1.,.45,a.g*(.5+.5*rausch(p*.03))),uJahr.w*.9);
 c*=mix(1.,.68,clamp(a.r+a.g,0.,1.)*(1.-uJahr.w*.7)); // Häuser und Bäume werfen Schatten aufeinander
 return mix(c,mix(vec3(.02,.03,.03),uNebel.rgb*.42,.75),smoothstep(.25,.7,a.b));}
`;

  // ---------- Sammler für das Netz
  class Netz {
    constructor() { this.p = new Reihe(Float32Array); this.n = new Reihe(Int8Array); this.f = new Reihe(Uint8Array); this.o = new Reihe(Float32Array); this.i = new Reihe(Uint32Array); }
    ecke(x, y, z, nx, ny, nz, c, m) { const k = this.n.length / 3; this.p.push(x, y, z); this.n.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127)); this.f.push(...c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255))); this.o.push(m[0], m[1], m[2]); return k; }
    drei(a, b, c) { this.i.push(a, b, c); }
    /** Drehkörper: profil = [[Radius, Höhe, Farbe], …] von unten nach oben */
    dreh(x, y, z, profil, n, m) {
      for (let k = 0; k + 1 < profil.length; k++) { const [r0, h0] = profil[k], [r1, h1, c] = profil[k + 1], l = Math.hypot(h1 - h0, r0 - r1) || 1, ny = (r0 - r1) / l, nr = (h1 - h0) / l; let alt = null;
        for (let i = 0; i <= n; i++) { const reihe = []; { const w = i / n * 2 * PI, s = Math.sin(w), q = Math.cos(w); reihe.push(this.ecke(x + s * r0, y + h0, z + q * r0, s * nr, ny, q * nr, c, m), this.ecke(x + s * r1, y + h1, z + q * r1, s * nr, ny, q * nr, c, m)); } if (alt) { this.drei(alt[0], reihe[0], alt[1]); this.drei(alt[1], reihe[0], reihe[1]); } alt = reihe; } }
    }
    /** Stab mit drei Seiten zwischen zwei Punkten */
    stab(a, b, r, c, m) {
      const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), e = d.map(v => v / l), u = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], sl = Math.hypot(...s), S = s.map(v => v / sl), V = [e[1] * S[2] - e[2] * S[1], e[2] * S[0] - e[0] * S[2], e[0] * S[1] - e[1] * S[0]];
      const P = [0, 1, 2, 3].map(k => { const w = k / 4 * 2 * PI + PI / 4; return S.map((v, i) => v * Math.cos(w) + V[i] * Math.sin(w)); });
      for (let k = 0; k < 4; k++) { const q = P[k], w = P[(k + 1) % 4], n = q.map((v, i) => (v + w[i]) * .707), E = (p, o) => this.ecke(p[0] + o[0] * r, p[1] + o[1] * r, p[2] + o[2] * r, ...n, c, m), A = E(a, q), B = E(a, w), C = E(b, q), F = E(b, w); this.drei(A, B, C); this.drei(C, B, F); }
    }
    /** Haus: Umriss mit Höhe je Ecke, Wände bis zum Boden */
    haus(r, unten, c, m) {
      const n = r.length / 3; let fl = 0; for (let i = 0, j = n - 1; i < n; j = i++) fl += r[j * 3] * r[i * 3 + 1] - r[i * 3] * r[j * 3 + 1]; const dach = c.map(v => v * .72), z = fl > 0 ? 1 : -1; // Reihenfolge der Ecken im Raum (x, z)
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = r[i * 3], z0 = r[i * 3 + 1], x1 = r[j * 3], z1 = r[j * 3 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < .3) continue; const nx = (z1 - z0) / l * z, nz = (x0 - x1) / l * z, A = this.ecke(x0, unten, z0, nx, 0, nz, c, m), B = this.ecke(x1, unten, z1, nx, 0, nz, c, m), C = this.ecke(x0, r[i * 3 + 2], z0, nx, 0, nz, c, m), E = this.ecke(x1, r[j * 3 + 2], z1, nx, 0, nz, c, m); if (z > 0) { this.drei(A, C, B); this.drei(C, E, B); } else { this.drei(A, B, C); this.drei(C, B, E); } }
      const V = []; for (let i = 0; i < n; i++) V.push(new THREE.Vector2(r[i * 3], r[i * 3 + 1])); const k = V.map((v, i) => this.ecke(v.x, r[i * 3 + 2], v.y, 0, 1, 0, dach, [m[0], m[1], 2]));
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V, [])) { const s = (V[b].x - V[a].x) * (V[d].y - V[a].y) - (V[b].y - V[a].y) * (V[d].x - V[a].x); s > 0 ? this.drei(k[a], k[d], k[b]) : this.drei(k[a], k[b], k[d]); }
    }
  }

  // ---------- Bauwerke: [Art, x, z, Boden, Höhe, …]
  const ROT = farbe('a03a2b'), WEISS = farbe('d9d5cd'), BETON = farbe('b3aea4'), STAHL = farbe('8c9296');
  const ringel = (r0, h0, r1, h1, n) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.floor(i / 2), t = (a + i % 2) / n; return [r0 + (r1 - r0) * t, h0 + (h1 - h0) * t, a % 2 ? WEISS : ROT]; });
  const BAU = {
    schornstein(N, x, y, z, h, m) { const r = 1.5 + h * .021, o = r * .58, t = h >= 95 ? .68 : 1, q = r + (o - r) * t; N.dreh(x, y, z, [[r, 0, BETON], [q, h * t, BETON], ...(t < 1 ? ringel(q, h * t, o, h, 5) : []), [0, h, farbe('3a3a3a')]], SPAR ? 6 : 10, m); },
    kuehlturm(N, x, y, z, h, m) { const c = farbe('b9b6ae'), R = h * .37; N.dreh(x, y, z, [[1, 0], [.86, .2], [.72, .42], [.61, .64], [.575, .78], [.59, .9], [.62, 1]].map(([r, t]) => [r * R, t * h, c]), SPAR ? 12 : 20, m); N.dreh(x, y, z, [[.62 * R, h, c], [.5 * R, h - 4, farbe('4b4b49')], [0, h - 4, farbe('4b4b49')]], SPAR ? 12 : 20, m); },
    funkturm(N, x, y, z, h, m) { N.dreh(x, y, z, [[h * .03, 0, BETON], [h * .019, h * .60, BETON], [h * .052, h * .615, BETON], [h * .055, h * .64, STAHL], [h * .02, h * .645, BETON], [h * .018, h * .675, BETON], [h * .044, h * .68, BETON], [h * .044, h * .695, STAHL], [h * .016, h * .70, BETON], [h * .013, h * .77, BETON], ...ringel(h * .009, h * .77, h * .004, h, 6), [0, h, ROT]], SPAR ? 7 : 12, m); },
    rheinturm(N, x, y, z, h, m) { N.dreh(x, y, z, [[9, 0, BETON], [5, 30, BETON], [4.2, 156, BETON], [9, 162, BETON], [17.5, 168, STAHL], [17.5, 174, BETON], [13, 180, STAHL], [4, 184, BETON], [3, 196, BETON], ...ringel(1.8, 196, .8, h, 4), [0, h, ROT]], 14, m); },
    mast(N, x, y, z, h, m) { N.dreh(x, y, z, ringel(h > 100 ? 2.2 : 1.2, 0, .7, h, h > 100 ? 9 : 5), 4, m); },
    gasometer(N, x, y, z, h, m) { const c = farbe('66625c'), d = farbe('545049'); N.dreh(x, y, z, [[33.8, 0, c], ...Array.from({ length: 14 }, (_, i) => [i % 2 ? 34.3 : 33.8, h * .9 * (Math.floor(i / 2) + (i % 2 ? .94 : 1)) / 7, i % 2 ? c : d]).sort((a, b) => a[1] - b[1]), [33.8, h * .9, c], [26, h * .95, d], [12, h * .985, d], [0, h, d]], 24, m); },
    foerderturm(N, x, y, z, h, m) { const c = farbe('6d3a30'), b = h * .11, o = y + h * .84; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { N.stab([x + i * b, y, z + j * b], [x + i * b * .7, o, z + j * b * .7], .9, c, m); N.stab([x + i * b * .8, o, z + j * h * .03], [x + h * .5, y, z + j * h * .13], 1.1, c, m); } for (const t of [.25, .5, .75]) { const r = b * (1 - .36 * t), v = y + h * t; for (let k = 0; k < 4; k++) { const w = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = w[k], q = w[(k + 1) % 4]; N.stab([x + p[0] * r, v, z + p[1] * r], [x + q[0] * r, v, z + q[1] * r], .6, c, m); } } for (const j of [-1, 1]) for (let k = 0; k < 8; k++) { const w = k / 8 * 2 * PI, v = (k + 1) / 8 * 2 * PI, r = h * .075; N.stab([x + Math.cos(w) * r, o + r + Math.sin(w) * r, z + j * 2.5], [x + Math.cos(v) * r, o + r + Math.sin(v) * r, z + j * 2.5], .5, c, m); } },
    tetraeder(N, x, y, z, h, m) { const c = farbe('c3c8cb'), k = 60, r = k / Math.sqrt(3), P = [0, 1, 2].map(i => [x + Math.sin(i * 2 * PI / 3) * r, y + 9, z + Math.cos(i * 2 * PI / 3) * r]), S = [x, y + 9 + k * .8165, z], M = (a, b) => a.map((v, i) => (v + b[i]) / 2); for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; N.stab(a, b, .9, c, m); N.stab(a, S, .9, c, m); N.stab([a[0], y, a[2]], a, .9, BETON, m); N.stab(M(a, b), M(b, S), .6, c, m); N.stab(M(a, b), M(a, S), .6, c, m); N.stab(M(a, S), M(b, S), .6, c, m); N.stab(M(a, b), M(b, P[(i + 2) % 3]), .6, c, m); } },
    pylon(N, x, y, z, h, m) { N.dreh(x, y, z, [[2.6, 0, WEISS], [1.8, h, WEISS], [0, h, WEISS]], 6, m); },
    kirchturm(N, x, y, z, h, m) { N.dreh(x, y, z, [[5.6, 0, farbe('8a6152')], [5.6, h * .58, farbe('8a6152')], [0, h, farbe('46554f')]], 4, m); },
    windrad(N, x, y, z, h, m) { N.dreh(x, y, z, [[2.1, 0, WEISS], [1.2, h, WEISS], [0, h, WEISS]], 6, m); N.stab([x - 3.5 * WIND[0], y + h + 1, z - 3.5 * WIND[1]], [x + 6 * WIND[0], y + h + 1, z + 6 * WIND[1]], 1.8, WEISS, m); }
  };
  const WIND = [-.83, .56]; // dorthin schauen die Windräder: nach Südwesten

  function bauen() {
    const N = new Netz(), { um, ringe, faktor, hoehen, mitte: [mx, mz, ax, az], bauten } = D, zeichen = c => c - (c > 92 ? 36 : 35), W = Float32Array.from({ length: um * ringe }, (_, k) => (zeichen(hoehen.charCodeAt(k * 2)) * 91 + zeichen(hoehen.charCodeAt(k * 2 + 1))) / 10 - 20), HOCH = (i, j) => W[i * um + j % um];
    hoehe = (x, z) => { const u = (x - mx) / ax, v = (z - mz) / az, s = Math.max(Math.abs(u), Math.abs(v)); if (s < 1) return H(x, z) - 1.5; const a = Math.min(Math.log(s) / Math.log(faktor), ringe - 1.01), p = u / s, q = v / s, k = q <= -.9999 ? (p + 1) * 30 : p >= .9999 ? 60 + (q + 1) * 37.5 : q >= .9999 ? 135 + (1 - p) * 30 : 195 + (1 - q) * 37.5, i = a | 0, j = k | 0, f = a - i, g = k - j; return (HOCH(i, j) * (1 - g) + HOCH(i, j + 1) * g) * (1 - f) + (HOCH(i + 1, j) * (1 - g) + HOCH(i + 1, j + 1) * g) * f - 1; };
    const kante = j => { j %= um; const l = 60, h = 75; return j < l ? [-1 + 2 * j / l, -1] : j < l + h ? [1, -1 + 2 * (j - l) / h] : j < 2 * l + h ? [1 - 2 * (j - l - h) / l, 1] : [-1, 1 - 2 * (j - 2 * l - h) / h]; };
    const schritt = SPAR ? 3 : 1, reihe = [-1, ...Array.from({ length: ringe }, (_, i) => i).filter(i => i % (SPAR ? 2 : 1) === 0 || i === ringe - 1)], M = [1e7, 1e7, 0], n = um / schritt, F = [1, 1, 1], P = reihe.map(i => Array.from({ length: n + 1 }, (_, k) => { const j = k * schritt, [u, v] = kante(j), s = i < 0 ? .985 : faktor ** i, x = mx + u * ax * s, z = mz + v * az * s; return [x, i < 1 ? H(Math.min(Math.max(x, mx - ax), mx + ax - 1), Math.min(Math.max(z, mz - az), mz + az - 1)) - (i < 0 ? 9 : 3) : HOCH(i, j), z]; }));
    for (let a = 0; a < P.length; a++) for (let k = 0; k <= n; k++) { const p = P[a][k], l = P[a][(k + n - 1) % n], r = P[a][(k + 1) % n], o = P[Math.min(a + 1, P.length - 1)][k], i = P[Math.max(a - 1, 0)][k], U = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], V = [o[0] - i[0], o[1] - i[1], o[2] - i[2]], q = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], L = Math.hypot(...q) * (q[1] < 0 ? -1 : 1) || 1; N.ecke(p[0], p[1], p[2], q[0] / L, q[1] / L, q[2] / L, F, M); }
    for (let a = 0; a + 1 < P.length; a++) for (let k = 0; k < n; k++) { const A = a * (n + 1) + k, B = A + 1, C = A + n + 1, E = C + 1; N.drei(A, B, C); N.drei(B, E, C); }
    const raeder = [], rot = [];
    for (const b of bauten) {
      if (typeof b[0] === 'number') { const drin = b[3] || b[4], hoch = b[7] - b[2]; if (SPAR && !drin && hoch < 48) continue; N.haus(b.slice(5), drin ? b[2] : b[2] - 6, farbe(b[1]), [drin ? b[3] : 1e7, drin ? b[4] : 1e7, b[0] ? 2 : 1]); if (!drin && hoch > 100 || hoch > 60) rot.push(b[5], b[7] + 2, b[6]); continue; }
      const [art, x, z, y, h] = b, drin = b[b.length - 1], m = drin ? [x, z, 2] : [1e7, 1e7, 2]; if (SPAR && !drin && h < 60 && art !== 'tetraeder' && art !== 'foerderturm') continue;
      BAU[art](N, x, y - 2, z, h + 2, m); if (art === 'windrad') raeder.push([x + 6.6 * WIND[0], y + h + 1, z + 6.6 * WIND[1], b[5] / 2]); if (h >= 90 || art === 'windrad') rot.push(x, y + h + 2, z);
    }
    const g = new THREE.BufferGeometry(), v = N.n.length / 3; g.setAttribute('position', new THREE.BufferAttribute(N.p.fertig, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.n.fertig, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(N.f.fertig, 3, true)); g.setAttribute('aOrt', new THREE.BufferAttribute(N.o.fertig, 3)); g.setIndex(new THREE.BufferAttribute(v > 65535 ? N.i.fertig : new Uint16Array(N.i.fertig), 1));
    const mat = pbr({ vertexColors: true, roughness: .92 }, s => {
      Object.assign(s.uniforms, { uDecke, uDeckeOrt, uKachel });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOrt;uniform sampler2D uKachel;varying float vArt;').replace('#include <project_vertex>', '#include <project_vertex>\nvArt=aOrt.z;if(aOrt.x<1e6&&texture2D(uKachel,(floor(aOrt.xy/500.)+vec2(18.5,10.5))/vec2(24.,30.)).r>.5)gl_Position=vec4(0.,0.,2.,1.);');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vArt;\n' + BODEN + 'void main() {float weit_=distance(vWelt,cameraPosition);').replace('#include <color_fragment>', `
vec3 nachts=vec3(0.);if(vArt<.5){diffuseColor.rgb=fernboden(vWelt.xz,weit_);if(uNacht>.3)nachts=fernlicht(vWelt.xz,weit_,decke(vWelt.xz).r);}
else{diffuseColor.rgb*=vColor;vec3 gn=normalize(vWN);if(vArt<1.5){vec2 q=vec2(dot(vWelt.xz,vec2(-gn.z,gn.x))/3.4,vWelt.y/3.3);float k=1.-smoothstep(900.,2600.,weit_),f=step(.3,fract(q.y))*step(.22,fract(q.x));diffuseColor.rgb*=mix(.82,mix(1.05,.42,f),k);nachts=vec3(1.,.70,.36)*mix(.10,f*step(.72,hash(floor(q)))*.9,k)*smoothstep(.35,.9,uNacht);}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.545,.60,.68),uJahr.w*smoothstep(.5,.9,gn.y)*.9);}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=nachts;');
    }, 'horizont'); mat.side = THREE.DoubleSide;
    netz = new THREE.Mesh(g, mat); netz.frustumCulled = false; netz.name = 'horizont'; szene.add(netz);
    // Flügel der Windräder: drehen sich im Eckenprogramm
    { const p = [], ix = []; for (let k = 0; k < 3; k++) { const w = k / 3 * 2 * PI, s = Math.sin(w), c = Math.cos(w), e = (u, v) => p.push(u * c + v * s, v * c - u * s, 0), o = p.length / 3; e(-.012, 0); e(.03, .12); e(.004, 1); e(-.012, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); q.setIndex(ix);
      const rm = pbr({ color: '#d9d5cd', roughness: .6, side: THREE.DoubleSide }, s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float w=-uZeit*1.25+instanceMatrix[3].x;transformed.xy=mat2(cos(w),-sin(w),sin(w),cos(w))*transformed.xy;}'); s.fragmentShader = s.fragmentShader; }, 'rotor');
      rotor = new THREE.InstancedMesh(q, rm, raeder.length); const A = new THREE.Object3D(); raeder.forEach(([x, y, z, r], i) => { A.position.set(x, y, z); A.rotation.set(0, Math.atan2(WIND[0], WIND[1]), 0); A.scale.setScalar(r); A.updateMatrix(); rotor.setMatrixAt(i, A.matrix); }); rotor.frustumCulled = false; szene.add(rotor); }
    // Rote Warnlichter auf allem, was sehr hoch ist
    { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(rot, 3));
      const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uZeit: U.uZeit, uNacht: U.uNacht, uNebel: U.uNebel, uFein: { value: 1 } }, vertexShader: 'uniform float uZeit,uNacht,uFein;uniform vec4 uNebel;varying float vL;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;gl_Position=projectionMatrix*m;gl_PointSize=uFein*clamp(9000./d,2.2,7.);float t=fract(uZeit*.45+fract(position.x*.013)*.15);vL=(.35+.65*smoothstep(0.,.12,t)*smoothstep(.62,.5,t))*smoothstep(.4,.9,uNacht)*exp(-d*uNebel.w*.045);}',
        fragmentShader: 'varying float vL;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(2.6,.16,.06)*vL*smoothstep(.5,.1,r),1.);}' });
      lichter = new THREE.Points(q, lm); lichter.frustumCulled = false; lichter.visible = false; szene.add(lichter); }
    return { ecken: v, dreiecke: N.i.length / 3, raeder: raeder.length, lichter: rot.length / 3 };
  }
  // ---------- Häuser- und Baumgruppen gleich hinter den gebauten Kacheln, damit die Stadt dort nicht plötzlich flach wird
  const RASTER = 60, SAUM = FERN ? 850 : stufe === 'niedrig' ? 900 : stufe === 'mittel' ? 1300 : 1900, MEHR = FERN ? 900 : 5200;
  let hoehe = null, plan = null, gruppen = null, stand = -1, wo = null;
  function gruppenBauen() {
    const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const machen = (N, name, fr, licht = '') => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(N.p.fertig, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.n.fertig, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(N.f.fertig, 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(N.i.fertig), 1));
      const m = pbr({ vertexColors: true, roughness: .9 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + fr).replace('#include <emissivemap_fragment>', licht); }, name), I = new THREE.InstancedMesh(g, m, MEHR); I.frustumCulled = false; I.count = 0; I.name = name; szene.add(I); return I; };
    const O = [0, 0, 0], N = new Netz(), wand = farbe('aaa294'), wand2 = farbe('8d8071'), daecher = ['693c30', '46464a', '5c372c', '4f4e52', '3c3d41'].map(farbe);
    [[-17, -15, 11, 9, 0], [4, -17, 9, 10, 0], [-19, 9, 12, 9, 1], [1, 12, 10, 9, 0], [19, 3, 9, 13, 1]].forEach(([x, z, b, t, q], i) => { if (FERN && i === 3) return; const h = 6 + i % 3, f = h + 4, c = i % 2 ? wand2 : wand, d = daecher[i], x0 = x - b / 2, x1 = x + b / 2, z0 = z - t / 2, z1 = z + t / 2;
      const E = (p, n, k) => p.map(e => N.ecke(...e, ...n, k, O)), F = (p, n, k) => { const e = E(p, n, k); for (let a = 1; a + 1 < e.length; a++) N.drei(e[0], e[a], e[a + 1]); };
      if (q) { F([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], c); F([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], c); F([[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, f, z], [x1, h, z1]], [1, 0, 0], c); F([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, f, z], [x0, h, z0]], [-1, 0, 0], c); F([[x0, h, z1], [x1, h, z1], [x1, f, z], [x0, f, z]], [0, .75, .66], d); F([[x1, h, z0], [x0, h, z0], [x0, f, z], [x1, f, z]], [0, .75, -.66], d); }
      else { F([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x, f, z1], [x0, h, z1]], [0, 0, 1], c); F([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x, f, z0], [x1, h, z0]], [0, 0, -1], c); F([[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], c); F([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], c); F([[x1, h, z1], [x1, h, z0], [x, f, z0], [x, f, z1]], [.66, .75, 0], d); F([[x0, h, z0], [x0, h, z1], [x, f, z1], [x, f, z0]], [-.66, .75, 0], d); } });
    const B = new Netz(), gruen = ['2a4417', '33501d', '243c18'].map(farbe), S = FERN ? 5 : 6; [[-17, -14, 9, 13], [6, -18, 8, 15], [-6, 6, 10, 16], [16, 2, 8, 12], [-21, 17, 8, 12], [11, 20, 9, 14]].forEach(([x, z, r, h], i) => { if (FERN && i > 3) return; const c = gruen[i % 3], P = [[.8, .22], [1, .5], [.62, .86]].map(([a, t]) => Array.from({ length: S }, (_, k) => { const w = (k + i * .3 + t) / S * 2 * PI; return B.ecke(x + Math.sin(w) * r * a, h * t, z + Math.cos(w) * r * a, Math.sin(w) * (1 - t * .7), t * .9, Math.cos(w) * (1 - t * .7), c.map(v => v * (.55 + t * .6)), O); })), s = B.ecke(x, h, z, 0, 1, 0, c.map(v => v * 1.15), O); for (let k = 0; k < S; k++) { const q = (k + 1) % S; for (let a = 0; a < 2; a++) { B.drei(P[a][k], P[a][q], P[a + 1][k]); B.drei(P[a][q], P[a + 1][q], P[a + 1][k]); } B.drei(P[2][k], P[2][q], s); } });
    const schnee = 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.545,.60,.68),uJahr.w*smoothstep(.35,.8,normalize(vWN).y)*.85);';
    gruppen = { hash, haus: machen(N, 'fernhaus', 'diffuseColor.rgb*=.8+.4*hash(floor(vWelt.xz/9.));' + schnee, 'if(uNacht>.3&&abs(vWN.y)<.3){vec2 q=floor(vec2(dot(vWelt.xz,vec2(-vWN.z,vWN.x)),vWelt.y)/vec2(3.2,2.9));totalEmissiveRadiance+=vec3(1.,.68,.34)*step(.7,hash(q+floor(vWelt.xz/40.)))*.75*smoothstep(.35,.9,uNacht);}'), baum: machen(B, 'fernbaum', 'diffuseColor.rgb*=.75+.5*rausch(vWelt.xz*.09);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.9,.95,.6),max(uJahr.x,uJahr.y*.7)*.8);' + schnee) };
  }
  function gruppenStellen(x, z) {
    const { hash, haus, baum } = gruppen, A = haus.instanceMatrix.array, B = baum.instanceMatrix.array, weit = SICHT + SAUM, n = Math.ceil(weit / RASTER), i0 = Math.round(x / RASTER), j0 = Math.round(z / RASTER), [bx, bz, bw, bh] = plan.ort; let a = 0, b = 0;
    const setzen = (M, k, px, y, pz, w, s, h) => { const c = Math.cos(w) * s, q = Math.sin(w) * s; k *= 16; M[k] = c; M[k + 1] = 0; M[k + 2] = -q; M[k + 3] = 0; M[k + 4] = 0; M[k + 5] = h; M[k + 6] = 0; M[k + 7] = 0; M[k + 8] = q; M[k + 9] = 0; M[k + 10] = c; M[k + 11] = 0; M[k + 12] = px; M[k + 13] = y; M[k + 14] = pz; M[k + 15] = 1; };
    for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { const px = (i + .5) * RASTER, pz = (j + .5) * RASTER, d = Math.hypot(px - x, pz - z); if (d > weit || d < SICHT * .5) continue; if (da(px, pz) && !draussen(i, j, px, pz)) continue;
      const u = (px - bx) / bw * plan.b | 0, v = (pz - bz) / bh * plan.h | 0; if (u < 0 || v < 0 || u >= plan.b || v >= plan.h) continue; const q = (v * plan.b + u) * 4, hs = plan.d[q] / 255, bm = plan.d[q + 1] / 255, w = plan.d[q + 2] / 255, r = hash(i, j); if (w > .12) continue; const duenn = d > weit - 350 ? (weit - d) / 350 : 1; if (r > duenn) continue;
      if (hs > .22 + hash(j, i) * .25 && a < MEHR) setzen(A, a++, px, hoehe(px, pz), pz, Math.floor(r * 8) * PI / 4 + .2, .95 + hs * .4, .8 + hs * hs * (.2 + hash(i + 9, j) * .75));
      if (bm > .18 + hash(i, j + 5) * .35 && b < MEHR) setzen(B, b++, px + 8, hoehe(px, pz) - 1.5, pz - 6, r * 6.3, .85 + bm * .45, .7 + bm * .55); }
    haus.count = a; baum.count = b; for (const I of [haus, baum]) I.instanceMatrix.needsUpdate = true;
  }
  const merker = new Map(), draussen = (i, j, x, z) => { const k = i * 4096 + j; let v = merker.get(k); if (v == null) merker.set(k, v = aussen(x, z)); return v; }; // hinter dem Kartenrand sind auch gebaute Kacheln leer
  const da = (x, z) => { const T = kacheln.get(Math.floor(x / K) + ',' + Math.floor(z / K)); return !!T && T.fertig && !T.leer && !T.bau; };
  let maasse = null;
  async function laden() {
    const [j, b] = await Promise.all([holen('horizont.json'), foto('bilder/horizont.webp')]); D = j; await new Promise(f => setTimeout(f, 0));
    const t = new THREE.Texture(b); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = SPAR ? 4 : 8; t.needsUpdate = true; uDecke.value = t; uDeckeOrt.value.set(...D.bild);
    { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(b, 0, 0); plan = { b: b.width, h: b.height, d: k.getImageData(0, 0, b.width, b.height).data, ort: D.bild }; c.width = c.height = 1; }
    uKachel.value = new THREE.DataTexture(new Uint8Array(24 * 30), 24, 30, THREE.RedFormat); uKachel.value.needsUpdate = true; maasse = bauen(); gruppenBauen(); szene.getObjectByName('ferne')?.userData.malen(); D = null;
  }
  let aussen = null; // (x, z): liegt der Punkt hinter dem Kartenrand? (spiel.js)
  function bild(R, hinterRand) {
    aussen = hinterRand;
    if (!netz) return; const oben = !R.unten, k = kam.position, hoch = !FERN || k.y - H(k.x, k.z) > 14; netz.visible = rotor.visible = oben; lichter.visible = oben && U.uNacht.value > .4; lichter.material.uniforms.uFein.value = Math.max(1, leinwandBild.height / 700);
    if (stand !== kachelStand) { const d = uKachel.value.image.data; for (let j = 0; j < 30; j++) for (let i = 0; i < 24; i++) d[j * 24 + i] = da((i - 18) * K + 1, (j - 10) * K + 1) ? 255 : 0; uKachel.value.needsUpdate = true; stand = kachelStand; wo = null; }
    gruppen.haus.visible = gruppen.baum.visible = oben && hoch; if (oben && hoch && (!wo || Math.hypot(wo[0] - R.x, wo[1] - R.z) > 200)) { wo = [R.x, R.z]; gruppenStellen(R.x, R.z); }
  }
  return { laden, bild, BODEN, uKachel, uDecke, uDeckeOrt, get netz() { return netz; }, get maasse() { return maasse; }, get gruppen() { return gruppen; }, hoehe: (x, z) => hoehe(x, z) };
})();
