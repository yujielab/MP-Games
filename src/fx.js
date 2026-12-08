/* 走遍美国： FX layer. Juice for the board: big numbers, flying cash, reward screens, banners, sound.
   No game rules here. The UI calls window.FX; every call is safe to make and resolves even when motion is reduced.
   Contract: SPEC.md §5. This file starts as a stub so the UI can call it before the real effects land. */
window.FX = (() => {
  'use strict';
  const done = () => Promise.resolve();
  return {
    setFast() {}, setReduced() {}, setMuted() {}, muted: () => false,
    bigNumber: done, cashBurst: done, countTo(el, from, to) { if (el) el.textContent = String(to); return done(); },
    reward: done, banner: done, cardReveal: done, shieldReveal: done, impact: done,
    fireworks() {}, shake() {}, flash() {}, sfx() {}, pulse() {}, ring() { return { set() {}, stop() {} }; },
  };
})();
