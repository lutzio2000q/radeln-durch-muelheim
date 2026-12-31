'use strict';
// Besonderes Wetter: Gewitter mit Blitz und Donner, Morgennebel im Ruhrtal, Regenbogen nach dem Regen.
// Gewählt in den Einstellungen; bei „Wie draußen“ kommt es von selbst, wenn es draußen so ist.
const Wetter = (() => {
  /** Zu jedem Wetter die Tageszeit, auf der es aufbaut */
  const GRUND = { gewitter: 3, morgen: 0, bogen: 1 }, NAMEN = { gewitter: 'Gewitter', morgen: 'Morgennebel', bogen: 'Regenbogen' }, RUHIG = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ANDERS = {
    gewitter: { licht: '#c9d6ea', kraft: .6, um: .40, bel: .80, nebel: [.17, .20, .25, .0022], hof: [0, 0, 0], nacht: .5, raum: .7, saett: .92 },
    morgen: { ...ZEITEN[1], az: 112, licht: '#ffd6ac', kraft: 9, bel: .70, nebel: [.70, .67, .68, .0010], hof: [1.25, .85, .52], nacht: .04, raum: .8, saett: 1.02 },
    bogen: { licht: '#ffdfb4', kraft: 12, nebel: [.52, .53, .58, .0010], hof: [1.5, .95, .5], nacht: .12, wolken: .35, saett: 1.12, nassDazu: .85 } };
  let art = GRUND[merk.lies('radzeit')] != null ? merk.lies('radzeit') : '';
  const gilt = () => art && GRUND[art] === zeit ? art : '';
  /** Licht und Luft zur Tageszeit nr */
  const licht = nr => art && GRUND[art] === nr ? { ...ZEITEN[nr], ...ANDERS[art], n: NAMEN[art] } : ZEITEN[nr];
  /** Wetter wählen, leer = keins; sagt, ob sich etwas geändert hat */
  function stellen(w) { const neu = GRUND[w] != null ? w : '', anders = neu !== art; art = neu; return anders; }
  const donnert = () => regen.visible && (gilt() === 'gewitter' || !!Jahr.wetter && Jahr.wetter.text === 'Gewitter');

  // ---------- Gewitter
  const STUECKE = 150; let strahl = null, naechster = 0, schlag = null, donner = [], hatBlitz = false; const weissblau = new THREE.Color(.72, .80, 1), farbe = new THREE.Color();
  function strahlBauen() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STUECKE * 12), 3).setUsage(THREE.DynamicDrawUsage)); const i = []; for (let k = 0; k < STUECKE; k++) i.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3); g.setIndex(i); strahl = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6, 9), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); strahl.frustumCulled = false; strahl.renderOrder = 4; strahl.visible = false; szene.add(strahl); }
  /** Gezackte Linie von a nach b: jede Hälfte wieder halbiert und zur Seite geschoben */
  function zacken(a, b, tiefe, weit) { let L = [a, b]; for (let t = 0; t < tiefe; t++, weit *= .52) { const N = [L[0]]; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; N.push([(p[0] + q[0]) / 2 + (Math.random() - .5) * weit, (p[1] + q[1]) / 2 + (Math.random() - .5) * weit * .4], q); } L = N; } return L; }
  function einschlag(R) {
    if (!strahl) strahlBauen(); const vorn = Math.random() < .7, w = R.kurs + (vorn ? (Math.random() - .5) * 1.5 : Math.random() * 6.283), d = 500 + Math.random() ** 1.4 * 4200, x = R.x + Math.sin(w) * d, z = R.z - Math.cos(w) * d, unten = H(Math.max(-8990, Math.min(2990, x)), Math.max(-4990, Math.min(9990, z))) - 5, oben = unten + 650 + Math.random() * 350;
    // in der Ebene quer zum Blick: (Seite, Höhe)
    const haupt = zacken([(Math.random() - .5) * 420, oben], [0, unten], 6, 210), linien = [[haupt, 1]]; for (let i = 0; i < 3; i++) { const k = 8 + Math.random() * 38 | 0, p = haupt[k], s = Math.random() < .5 ? -1 : 1, l = 90 + Math.random() * 190; linien.push([zacken(p, [p[0] + s * l, Math.max(unten, p[1] - l * (.7 + Math.random()))], 4, 70), .45]); }
    const P = strahl.geometry.attributes.position, sx = Math.cos(w), sz = Math.sin(w), breit = 1.1 + d * .0011; let n = 0;
    for (const [L, b] of linien) for (let i = 1; i < L.length && n < STUECKE; i++, n++) { const [a, p] = L[i - 1], [c, q] = L[i], e = breit * b * (1 - .5 * i / L.length); [[a - e, p], [a + e, p], [c - e, q], [c + e, q]].forEach(([s, y], k) => P.setXYZ(n * 4 + k, x + sx * s, y, z + sz * s)); }
    strahl.geometry.setDrawRange(0, n * 6); P.needsUpdate = true; schlag = { t: 0, stark: .14 + 1 / (1 + (d / 1500) ** 2) }; donner.push({ in: d / 343, d, seite: Math.sin(w - R.kurs) });
  }
  function gewitter(dt, R) {
    const an = donnert() && !R.unten; if (an) { if (!naechster) naechster = 2.5; naechster -= dt; if (naechster <= 0) { einschlag(R); naechster = 5 + Math.random() * 12; } } else naechster = 0;
    for (const d of donner) if ((d.in -= dt) <= 0) Klang.rufen('donner', Math.min(420, 50 + d.d * .11), d.seite); donner = donner.filter(d => d.in > 0);
    let h = 0; if (schlag) { const t = schlag.t += dt; h = (Math.exp(-t * 7) + (t > .36 ? .55 * Math.exp(-(t - .36) * 6) : 0)) * schlag.stark * (RUHIG ? .25 : 1); strahl.visible = an && t < .75; strahl.material.opacity = Math.min(1, Math.exp(-t * 5) + (t > .36 ? .6 * Math.exp(-(t - .36) * 6) : 0)); if (t > 1.4 || !an) { schlag = null; strahl.visible = false; h = 0; } }
    if (!h && !hatBlitz) return; hatBlitz = h > 0; const z = licht(zeit); // höchstens zweimal kurz hell je Einschlag, nie ein Dauerflackern
    for (const l of csm.lights) { l.intensity = z.kraft + h * 7; l.color.copy(farbe.set(z.licht)); if (h) l.color.lerp(weissblau, Math.min(1, h * 2)); } szene.environmentIntensity = 1 + h * 2.6; himmel.material.uniforms.uStaerke.value = z.um * (1 + h * 3.2); U.uNebel.value.set(...z.nebel.slice(0, 3).map(v => v * (1 + h * 2.2)), U.uNebel.value.w);
  }

  // ---------- Morgennebel: liegt auf dem tiefsten Gelände ringsum, also auf der Ruhr und ihren Wiesen
  let nebelT = 0, sohle = null, zielY = 0, zielD = 0;
  function dunst(dt, R) {
    if ((nebelT -= dt) <= 0) { nebelT = 1.5; let soll = 0;
      if (gilt() === 'morgen') soll = 1; else if (Jahr.wetter && zeit < 2 && !regen.visible) { const { tag, sek } = Fahrplan.jetzt(), m = new Date(tag * 864e5).getUTCMonth(), frueh = sek > 18000 && sek < 35000 && (m > 7 && m < 11 || m > 1 && m < 5) && Jahr.wetter.wolken < .7; soll = Jahr.wetter.nebel ? .9 : Jahr.wetter.sicht < 5000 ? .6 : frueh ? .5 : 0; }
      if (soll) { let y = 1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = R.x + i * 230, z = R.z + j * 230; if (x > -8990 && x < 2990 && z > -4990 && z < 9990) y = Math.min(y, H(x, z)); } zielY = y + 1.2; if (sohle == null) sohle = zielY; if (zielY > 52) soll *= .4; }
      zielD = soll * .015; }
    const D = U.uDunst.value; if (!zielD && !D.x) { sohle = null; return; } if (zielD && !D.x) D.x = zielD; D.x += (zielD - D.x) * Math.min(1, dt * .8); if (!zielD && D.x < 1e-4) D.x = 0; sohle += Math.max(-dt * 6, Math.min(dt * 6, zielY - sohle)); D.y = sohle; D.z = 1 / 7;
  }

  // ---------- Regenbogen: 42 Grad um den Punkt gegenüber der Sonne, der zweite schwächer mit umgekehrten Farben
  let kuppel = null, bogenBis = 0, bogenK = 0, letzteZeit = -1, warRegen = false, gemeldet = false;
  function kuppelBauen() {
    kuppel = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uSonne: U.uSonne, uK: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 uSonne;uniform float uK;
vec3 bunt(float t){vec3 c=vec3(smoothstep(.45,.80,t)+.35*(1.-smoothstep(0.,.16,abs(t-.06))),smoothstep(.22,.48,t)*(1.-smoothstep(.62,.92,t)),(1.-smoothstep(.28,.52,t))*.95);return c*smoothstep(-.12,.10,t)*(1.-smoothstep(.90,1.10,t));}
void main(){vec3 r=normalize(d);float w=acos(clamp(dot(r,-uSonne),-1.,1.))*57.29578,o=smoothstep(-.02,.05,r.y);
 vec3 c=mix(vec3(.33),bunt((w-40.)/2.6),.8)*smoothstep(39.6,40.6,w)*(1.-smoothstep(42.2,43.,w))*.34+bunt((53.6-w)/3.4)*.07+vec3(.06,.065,.07)*(1.-smoothstep(38.,40.6,w));
 float dunkel=.30*(1.-smoothstep(46.,92.,w))*smoothstep(-.02,.10,r.y);gl_FragColor=vec4(c*o,dunkel)*uK;}` }));
    kuppel.renderOrder = -9; // nicht „transparent“, sonst käme er nach den Bäumen und Häusern
    kuppel.frustumCulled = false; szene.add(kuppel);
  }
  function regenbogen(dt, R, melde) {
    if (zeit !== letzteZeit) { if (warRegen && zeit < 2 && !(Jahr.wetter && Jahr.wetter.wolken > .85)) bogenBis = performance.now() + 24e4; letzteZeit = zeit; } warRegen = regen.visible || warRegen && zeit === 3; if (zeit !== 3 && !regen.visible) warRegen = false;
    const tief = U.uSonne.value.y < .64 && zeit < 2, an = !R.unten && tief && (gilt() === 'bogen' || performance.now() < bogenBis); bogenK += ((an ? 1 : 0) - bogenK) * Math.min(1, dt * (an ? .7 : 1.6)); if (bogenK < .004) { bogenK = 0; if (kuppel) kuppel.visible = false; if (!an) gemeldet = false; return; }
    if (!kuppel) kuppelBauen(); kuppel.visible = true; kuppel.position.copy(himmel.position); kuppel.material.uniforms.uK.value = bogenK;
    if (!gemeldet && bogenK > .3) { gemeldet = true; const w = Math.atan2(-U.uSonne.value.x, U.uSonne.value.z) * 57.29578; melde('Ein Regenbogen! Schau nach ' + ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round((w + 360) / 45) % 8] + '.', 5000); }
  }
  function bild(dt, R, melde) { gewitter(dt, R); dunst(dt, R); regenbogen(dt, R, melde); }
  return { bild, stellen, licht, GRUND, NAMEN, get art() { return gilt(); }, get zahl() { return { art: gilt(), dunst: U.uDunst.value.toArray().map(v => +v.toFixed(4)), bogen: +bogenK.toFixed(2), donner: donner.length, blitz: !!schlag }; }, /** nur für Prüfungen */ einschlag };
})();
