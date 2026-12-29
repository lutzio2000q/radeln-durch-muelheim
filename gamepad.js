'use strict';
// Gamepad: linker Stick lenkt, rechte Schultertaste hinten tritt, linke bremst. Wird erst abgefragt, wenn eines verbunden ist.
const Pad = (() => {
  let S, da = false, alt = [], zustand = { lenk: false, gas: false, bremse: false, kraft: false }, halten = 0; const TOT = .16;
  function los() { if (zustand.lenk) S.tipp.lenk = 0; if (zustand.gas) S.tipp.gas = false; if (zustand.bremse) S.tipp.bremse = false; if (zustand.kraft) S.tasten.delete('kraft'); zustand = { lenk: false, gas: false, bremse: false, kraft: false }; }
  const taste = (key, code = key) => ({ key, code, repeat: false, target: document.body, preventDefault() { } });
  function bild(dt) {
    if (!da) return; const p = [...navigator.getGamepads()].find(g => g && g.connected && g.buttons.length > 9); if (!p) { los(); da = false; return; }
    const druck = p.buttons.map(b => b.pressed || b.value > .35), neu = i => druck[i] && !alt[i], x = p.axes[0] || 0, y = p.axes[1] || 0, wert = v => Math.abs(v) < TOT ? 0 : Math.sign(v) * ((Math.abs(v) - TOT) / (1 - TOT)) ** 1.4; let lenk = wert(x); if (druck[14]) lenk = -1; if (druck[15]) lenk = 1;
    if (Foto.an) { los(); Foto.drehen((lenk || wert(p.axes[2] || 0)) * dt * 1.8, (wert(y) || wert(p.axes[3] || 0)) * dt * 1.2, ((druck[6] ? 1 : 0) - (druck[7] ? 1 : 0)) * dt * .9); if (neu(0)) if (Foto.offen) Foto.sichern(); else Foto.ausloesen(); if (neu(1) || neu(9)) if (Foto.offen) Foto.weglegen(); else Foto.zu(); }
    else if (!S.unterwegs()) { los(); const r = (druck[13] || y > .6 ? 1 : 0) - (druck[12] || y < -.6 ? 1 : 0); halten = r ? halten + dt : 0; if (r && (halten === dt || halten > .45)) { if (halten > .45) halten = .3; Menue.taste(taste(r > 0 ? 'ArrowDown' : 'ArrowUp')); } if (neu(0)) { const e = document.activeElement; if (e && e !== document.body) e.click(); else S.los(); } if (neu(1) || neu(9)) Menue.taste(taste('Escape')); }
    else if (S.frei()) {
      if (lenk || zustand.lenk) { S.tipp.lenk = lenk; zustand.lenk = !!lenk; } const gas = druck[7] || druck[0], bremse = druck[6] || druck[1], kraft = druck[5];
      if (gas !== zustand.gas) S.tipp.gas = zustand.gas = gas; if (bremse !== zustand.bremse) S.tipp.bremse = zustand.bremse = bremse; if (kraft !== zustand.kraft) { zustand.kraft = kraft; S.tasten[kraft ? 'add' : 'delete']('kraft'); }
      if (neu(2)) S.tun(); if (neu(10)) Mitnahme.uebernehmen(); if (neu(3)) S.kamera(); if (neu(4)) S.klingeln(); if (neu(8)) S.plan(); if (neu(9)) S.anhalten(); if (neu(12)) S.licht(); if (neu(13)) Foto.auf();
    } else { los(); if (neu(1) || neu(8) || neu(9)) S.planZu(); }
    alt = druck;
  }
  function anbinden(s) { S = s; addEventListener('gamepadconnected', () => { if (!da) S.melde('Gamepad verbunden'); da = true; document.body.classList.add('mitpad'); }); addEventListener('gamepaddisconnected', () => { S.melde('Gamepad getrennt'); los(); document.body.classList.remove('mitpad'); }); if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) da = true; }
  return { anbinden, bild };
})();
