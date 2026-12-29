'use strict';
// Mein Rad: Art des Rades, Farben für Rahmen, Jacke und Helm. Die Wahl bleibt gespeichert und geht beim gemeinsamen Fahren an die anderen.
const MeinRad = (() => {
  // watt/kraft: Tretleistung normal und mit Schwung, motor: Hilfe bis 25 km/h, roll/luft/wild: Widerstände auf Straße, durch Wind, auf Wiese und Wegen, vorn: wie weit das Rad länger ist
  const ARTEN = {
    stadt: { n: 'Stadtrad', satz: 'Mit Schutzblechen und Gepäckträger, gut auf jedem Weg.', watt: 230, kraft: 420, motor: 0, masse: 85, roll: .07, luft: .0042, wild: .5, lenk: 1, vorn: 0 },
    ebike: { n: 'E-Bike', satz: 'Der Motor hilft bis 25 km/h mit. Bergauf geht es fast so leicht wie in der Ebene.', watt: 230, kraft: 420, motor: 420, masse: 100, roll: .07, luft: .0042, wild: .45, lenk: 1, vorn: 0 },
    lasten: { n: 'Lastenrad', satz: 'Mit großer Kiste vorn. Etwas träger und mit weitem Bogen beim Lenken.', watt: 240, kraft: 430, motor: 0, masse: 125, roll: .08, luft: .005, wild: .6, lenk: .8, vorn: 1.05 },
    renn: { n: 'Rennrad', satz: 'Leicht und schnell auf Asphalt, mühsam auf Wiesen und Waldwegen.', watt: 290, kraft: 520, motor: 0, masse: 80, roll: .05, luft: .0033, wild: 1.1, lenk: 1.05, vorn: 0 },
  };
  const JACKE = [['Gelb', '#f2b705'], ['Rot', '#d3302a'], ['Blau', '#2f7de0'], ['Grün', '#35a04c'], ['Orange', '#f07a22'], ['Lila', '#8a4fd0'], ['Rosa', '#e55a9c'], ['Türkis', '#1fa9a4'], ['Weiß', '#e4e5e2'], ['Schwarz', '#23272d']];
  const HELM = [['Weiß', '#e9e9e6'], ['Schwarz', '#1b1d20'], ['Rot', '#c22a25'], ['Blau', '#1f66c4'], ['Gelb', '#f0c012'], ['Grün', '#2f9247'], ['Rosa', '#df5a98'], ['Silber', '#9aa3ab']];
  const RAHMEN = [['Blau', '#0a3f94'], ['Schwarz', '#17191c'], ['Rot', '#a8161c'], ['Weiß', '#e3e4e0'], ['Grün', '#1d5a38'], ['Türkis', '#12857f'], ['Orange', '#d9641a'], ['Silber', '#8f979e']];
  const namen = Object.keys(ARTEN), zahl = (v, l) => Number.isInteger(v) && v >= 0 && v < l.length ? v : null; let wahl = lesen(null), offen = false;
  try { wahl = lesen(JSON.parse(merk.lies('radmein'))); } catch { }
  /** Vier Nummern (Art, Rahmen, Jacke, Helm) prüfen; Jacke null: Farbe nach der Nummer in der Gruppe */
  function lesen(l) { l = Array.isArray(l) ? l : []; return [zahl(l[0], namen) ?? 0, zahl(l[1], RAHMEN) ?? 0, zahl(l[2], JACKE), zahl(l[3], HELM) ?? 0]; }
  const bau = l => ({ art: namen[l[0]], lack: RAHMEN[l[1]][1], jacke: l[2] == null ? null : JACKE[l[2]][1], helm: HELM[l[3]][1] });
  /** Räder der anderen Radler in der Stadt: meist Stadträder, manche mit Motor, einige Rennräder und Lastenräder */
  function zufall() { const r = Math.random(), z = l => Math.random() * l.length | 0; return bau([r < .5 ? 0 : r < .78 ? 1 : r < .9 ? 3 : 2, z(RAHMEN), z(JACKE), z(HELM)]); }
  function wechseln() {
    merk.setz('radmein', JSON.stringify(wahl)); if (!rad) return; const alt = rad, sicht = alt.koerper.visible, nr = Mit.ich ? Mit.ich.nr : 0; rad = radBauen(nr, bau(wahl)); rad.position.copy(alt.position); rad.rotation.copy(alt.rotation); rad.koerper.visible = sicht; rad.licht(ZEITEN[zeit].nacht);
    for (const k of alt.lenker.children.filter(k => k.userData.inDerHand)) { k.position.add(rad.griff).sub(alt.griff); rad.lenker.add(k); } alt.abbauen(); if (Mit.lage === 'faehrt') Mit.ruf({ a: 'rad', r: wahl });
  }
  function farben(titel, l, i) {
    const r = document.createElement('div'); r.className = 'm-farben'; const malen = () => [...r.children].forEach((b, k) => b.setAttribute('aria-pressed', k === (wahl[i] ?? 0)));
    l.forEach(([n, c], k) => { const b = document.createElement('button'); b.style.background = c; b.title = n; b.setAttribute('aria-label', `${titel}: ${n}`); b.onclick = () => { wahl[i] = k; malen(); wechseln(); }; r.append(b); }); malen();
    const s = document.createElement('section'), h = document.createElement('h3'); h.textContent = titel; s.append(h, r); return s;
  }
  function seite(e) {
    offen = true; const satz = document.createElement('p'), sagen = () => { satz.textContent = ARTEN[namen[wahl[0]]].satz; };
    const a = Menue.wahlreihe('Rad', namen.map((k, i) => [i, ARTEN[k].n]), () => wahl[0], i => { wahl[0] = i; sagen(); wechseln(); const t = document.getElementById('m-t-rad'); if (t) t.children[1].textContent = ARTEN[namen[i]].n; }); sagen(); a.classList.add('m-raeder'); a.append(satz); e.append(a, farben('Rahmen', RAHMEN, 1), farben('Jacke', JACKE, 2), farben('Helm', HELM, 3));
  }
  const anbinden = () => Menue.anbauen('rad', 'Mein Rad', ARTEN[namen[wahl[0]]].n, seite);
  return { ARTEN, anbinden, lesen, bau, zufall, wechseln, get wahl() { return wahl; }, get jetzt() { return ARTEN[namen[wahl[0]]]; }, get schau() { return offen && Menue.offen === 'rad'; } };
})();
