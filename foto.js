'use strict';
// Fotomodus: Die Kamera kreist frei um das Rad. Ziehen dreht, zwei Finger oder Mausrad ändern den Abstand, die Fahrt ruht so lange.
const Foto = (() => {
  const $ = i => document.getElementById(i), finger = new Map(); let S, an = false, w = 0, neig = .16, weit = 5, hoch = 0, mitRad = true, bild = null, url = '';
  function auf() {
    if (an || !S.unterwegs()) return; an = true; S.halt(); w = S.R.kurs + 2.5; neig = .16; const W = Fahrgast.dabei; weit = W ? W.blick[0][0] : Trecker.fahr ? Trecker.fahr.kam.nah : Trecker.an ? 9.5 : MeinRad.jetzt.vorn ? 5.8 : 4.8; hoch = 0; $('hud').hidden = true; $('foto').hidden = false; $('f-bild').hidden = true; zeigen();
  }
  function zu() { if (!an) return; an = false; finger.clear(); weglegen(); $('foto').hidden = true; $('hud').hidden = false; S.halt(); }
  const zeigen = () => { $('f-rad').textContent = (mitRad ? 'Ohne ' : 'Mit ') + (Kanu.an ? 'Kanu' : Trecker.an ? Trecker.fahr ? Trecker.fahr.name : 'Trecker' : 'Rad'); };
  /** Kamera um das Rad; true: Der Fotomodus bestimmt das Bild */
  function kamera(kam, R, boden) {
    if (!an) return false; const c = Math.cos(neig), W = Fahrgast.dabei, [mx, my, mz] = W ? W.mitte() : [R.x, R.y + R.hub, R.z], y0 = my + (W ? W.auge ?? 1.6 : 1.05) + hoch; // unterwegs mit Bus, Bahn, Schiff oder Luftschiff kreist die Kamera um das Fahrzeug
    let y = y0 + Math.sin(neig) * weit; const x = mx + Math.sin(w) * c * weit, z = mz - Math.cos(w) * c * weit; y = Math.max(y, boden(x, z, y) + .25);
    kam.up.set(0, 1, 0); kam.position.set(x, y, z); kam.lookAt(mx, y0, mz); rad.visible = mitRad && !Kanu.an && !Trecker.an; Kanu.zeigen(mitRad); Trecker.zeigen(mitRad); if (mitRad) rad.koerper.visible = true; return true;
  }
  function ziehen(e) {
    const a = finger.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1], andere = [...finger].find(([i]) => i !== e.pointerId);
    if (andere) { const [bx, by] = andere[1], l0 = Math.hypot(a[0] - bx, a[1] - by), l1 = Math.hypot(e.clientX - bx, e.clientY - by); if (l0 > 10 && l1 > 10) abstand(l0 / l1); hoch = Math.min(Math.max(12, weit * .5), Math.max(-.8, hoch + dy * weit * .0008)); }
    else { w += dx * .0065; neig = Math.min(1.45, Math.max(-.25, neig + dy * .005)); }
    a[0] = e.clientX; a[1] = e.clientY;
  }
  const abstand = f => { weit = Math.min(Fahrgast.dabei ? 180 : 60, Math.max(1.4, weit * f)); };
  function ausloesen() {
    if (!an || !$('f-bild').hidden) return; S.zeichnen(); const q = S.leinwand, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = q.width; c.height = q.height; g.drawImage(q, 0, 0); // gleich nach dem Zeichnen, sonst ist die Leinwand leer
    const s = Math.max(11, Math.round(Math.min(c.width, c.height) / 58)); g.font = `600 ${s}px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = 'right'; g.shadowColor = '#000a'; g.shadowBlur = s * .4; g.fillStyle = '#ffffffd9'; g.fillText('Radeln durch Mülheim · Karte © OpenStreetMap-Mitwirkende', c.width - s, c.height - s);
    c.toBlob(b => { if (!b || !an) return; bild = new File([b], 'radeln-durch-muelheim.jpg', { type: 'image/jpeg' }); url = URL.createObjectURL(b); $('f-schau').src = url; const teilt = teilbar(); $('f-sichern').textContent = teilt ? 'Sichern oder teilen' : 'Sichern'; $('f-bild').hidden = false; }, 'image/jpeg', .93);
  }
  const teilbar = () => FERN && navigator.canShare && navigator.canShare({ files: [bild] });
  function sichern() { if (!bild) return; if (teilbar()) { navigator.share({ files: [bild] }).then(weglegen, () => { }); return; } const a = document.createElement('a'); a.href = url; a.download = bild.name; a.click(); setTimeout(weglegen, 300); }
  function weglegen() { if (url) URL.revokeObjectURL(url); url = ''; bild = null; $('f-bild').hidden = true; $('f-schau').removeAttribute('src'); }
  function taste(e) {
    if (!an) return false; const k = e.key, offen = !$('f-bild').hidden; if (k === 'Escape' || e.code === 'KeyF' && !e.repeat) { if (offen) weglegen(); else zu(); } else if (k === 'Enter' || k === ' ') { if (e.target.tagName === 'BUTTON') return true; if (offen) sichern(); else ausloesen(); }
    else if (k === 'ArrowLeft') w += .06; else if (k === 'ArrowRight') w -= .06; else if (k === 'ArrowUp') neig = Math.min(1.45, neig + .04); else if (k === 'ArrowDown') neig = Math.max(-.25, neig - .04); else if (k === '+') abstand(.92); else if (k === '-') abstand(1.08); else if (e.code === 'KeyL') S.licht(); else return true; e.preventDefault(); return true;
  }
  function anbinden(s) {
    S = s; const F = $('f-flaeche'); F.addEventListener('pointerdown', e => { F.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); }); F.addEventListener('pointermove', ziehen); for (const a of ['pointerup', 'pointercancel']) F.addEventListener(a, e => finger.delete(e.pointerId));
    F.addEventListener('wheel', e => { e.preventDefault(); abstand(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025)); }, { passive: false });
    $('b-foto').onclick = auf; $('f-zu').onclick = zu; $('f-los').onclick = ausloesen; $('f-licht').onclick = S.licht; $('f-rad').onclick = () => { mitRad = !mitRad; zeigen(); }; $('f-weg').onclick = weglegen; $('f-sichern').onclick = sichern;
  }
  /** Mit dem Gamepad drehen und näher heran */
  const drehen = (dx, dy, dl) => { w -= dx; neig = Math.min(1.45, Math.max(-.25, neig + dy)); if (dl) abstand(1 + dl); };
  return { anbinden, auf, zu, kamera, taste, ausloesen, sichern, drehen, get an() { return an; }, get offen() { return an && !$('f-bild').hidden; }, weglegen, get lage() { return { w, neig, weit, hoch, mitRad }; } };
})();
