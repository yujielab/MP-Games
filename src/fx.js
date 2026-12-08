/* 走遍美国： FX layer. Juice for the board: big numbers, flying cash, reward screens, banners, cards, shields, sound.
   No game rules here. The UI calls window.FX; every call is safe to make, never throws, and returns a Promise that
   resolves when the effect is over (at once when motion is reduced). Contract: SPEC.md §5. Notes: notes/fx.md.
   Craft rules used throughout: anticipation → overshoot → settle, staggered layers, transform/opacity only,
   pooled particle nodes with a global cap, every effect removes its own DOM. */
window.FX = (() => {
  'use strict';

  /* ------------------------------------------------------------------ state, timing, helpers */
  let fast = false, reducedFlag = false, mutedFlag = false;
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const R = () => reducedFlag || mq.matches;
  const D = (ms) => Math.round(ms * (fast ? 0.5 : 1));
  const done = () => Promise.resolve();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = {
    out: 'cubic-bezier(.16,1,.3,1)',          // expo-ish out: fast start, soft land
    back: 'cubic-bezier(.34,1.56,.64,1)',     // overshoot
    in: 'cubic-bezier(.55,0,.85,.35)',        // accelerate into a target
    inOut: 'cubic-bezier(.65,0,.35,1)',
    snap: 'cubic-bezier(.2,.9,.25,1.25)',
  };
  const PARTY = ['#ffc928', '#ff5d73', '#37b6e6', '#5fd08a', '#b98cff', '#ff8f3d'];
  const TONES = {
    gold: ['#ffe27a', '#ffb000', '#8a5300'], red: ['#ff6a5c', '#c8322b', '#5e0f0a'],
    blue: ['#5d9bff', '#1c4bb8', '#0b2160'], purple: ['#e070c0', '#8a2c9a', '#3a0f44'],
  };
  const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // The display fonts are small subsets. A title whose characters are not all in them would mix two typefaces, so such
  // titles fall back to one heavy sans (class fx-plain) instead.
  const cov = {};
  let cctx = null;
  function covered(fam, text) {
    try {
      if (!cctx) cctx = document.createElement('canvas').getContext('2d');
      const ready = !document.fonts || document.fonts.status === 'loaded';
      for (const ch of String(text)) {
        if (ch.charCodeAt(0) < 0x2e80) continue;
        const key = fam + ch;
        if (cov[key] === undefined) {
          let same = 0;
          for (const fb of ['monospace', 'serif']) {
            cctx.font = `40px ${fb}`; const a = cctx.measureText(ch).width;
            cctx.font = `40px "${fam}", ${fb}`; if (cctx.measureText(ch).width === a) same++;
          }
          const ok = same < 2;
          if (ready || ok) cov[key] = ok; else return false;
        }
        if (!cov[key]) return false;
      }
      return true;
    } catch (e) { return false; }
  }
  const disp = (text, fam) => (covered(fam || 'ZB Sign', text) ? '' : ' fx-plain');

  // where to aim: an Element (its centre), {x, y}, or the middle of the screen
  // Accepted: an Element, {x, y}, or {left, top, width, height} (a DOMRect). For an Element, in order:
  //  1. the centre of its border box (getBoundingClientRect, so 3D transforms on the board are included);
  //  2. if it is 0×0 (e.g. the board's .tok anchors), the centre of the union of its visible descendants (the piece);
  //  3. if it has none but is rendered (getClientRects non-empty), its own point;
  //  4. otherwise (display:none / detached) the centre of the nearest ancestor with a size;
  //  5. only then the middle of the screen.
  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  function pt(t) {
    try {
      if (t && t.getBoundingClientRect) {
        const r = t.getBoundingClientRect();
        if (r.width || r.height) return centre(r);
        if (t.querySelectorAll) {
          let u = null;
          const kids = t.querySelectorAll('*');
          for (let k = 0; k < kids.length && k < 80; k++) {
            const q = kids[k].getBoundingClientRect();
            if (!q.width || !q.height) continue;
            u = u ? { left: Math.min(u.left, q.left), top: Math.min(u.top, q.top), right: Math.max(u.right, q.right), bottom: Math.max(u.bottom, q.bottom) } : { left: q.left, top: q.top, right: q.right, bottom: q.bottom };
          }
          if (u) return { x: (u.left + u.right) / 2, y: (u.top + u.bottom) / 2 };
        }
        if (t.isConnected && t.getClientRects && t.getClientRects().length) return { x: r.left, y: r.top };
        for (let a = t.parentElement; a; a = a.parentElement) {
          const q = a.getBoundingClientRect();
          if (q.width && q.height) return centre(q);
        }
      }
      if (t && isFinite(t.x) && isFinite(t.y)) return { x: +t.x, y: +t.y };
      if (t && isFinite(t.left) && isFinite(t.top)) return { x: +t.left + (+t.width || 0) / 2, y: +t.top + (+t.height || 0) / 2 };
    } catch (e) { /* fall through */ }
    return { x: innerWidth / 2, y: innerHeight * 0.42 };
  }

  // Web Animations with a guaranteed resolve (finish, cancel or a timeout if the tab is throttled)
  function anim(el, frames, o) {
    return new Promise((res) => {
      if (!el || !el.animate) return res();
      let a;
      try { a = el.animate(frames, Object.assign({ fill: 'forwards' }, o)); } catch (e) { return res(); }
      let fin = false;
      const end = () => { if (!fin) { fin = true; res(a); } };
      a.onfinish = end; a.oncancel = end;
      setTimeout(end, (o.duration || 0) + (o.delay || 0) + 400);
    });
  }

  // the layer everything is drawn in, above the game and its own overlays
  let layer = null;
  function L() {
    if (layer && layer.isConnected) return layer;
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    return layer;
  }
  // the top layer: banners, toasts, versus and tally always draw above an open reward overlay (R27)
  let top = null;
  function LT() {
    if (top && top.isConnected) return top;
    top = document.createElement('div');
    top.className = 'fx-layer fx-top';
    top.setAttribute('aria-hidden', 'true');
    document.body.appendChild(top);
    return top;
  }
  function h(cls, html, parent) {
    const el = document.createElement('div');
    el.className = cls;
    if (html) el.innerHTML = html;
    (parent || L()).appendChild(el);
    return el;
  }

  /* ------------------------------------------------------------------ particle pool (capped, reused) */
  const CAP = 170, pool = {};
  let live = 0;
  function take(kind) {
    if (live >= CAP) return null;
    live++;
    const list = pool[kind] || (pool[kind] = []);
    let el = list.pop();
    if (!el) {
      el = document.createElement('i');
      el.className = 'fx-p fx-' + kind;
      if (kind === 'bill') el.innerHTML = '<b>$</b>';
    }
    L().appendChild(el);
    return el;
  }
  function give(kind, el) {
    if (!el) return;
    live = Math.max(0, live - 1);
    try { el.getAnimations && el.getAnimations().forEach((a) => a.cancel()); } catch (e) { /* ok */ }
    el.remove();
    el.style.cssText = '';
    const list = pool[kind] || (pool[kind] = []);
    if (list.length < 60) list.push(el);
  }
  // fire-and-forget particle: animate then return to the pool
  function spark(kind, frames, o, style) {
    const el = take(kind);
    if (!el) return done();
    if (style) for (const k in style) el.style.setProperty(k, style[k]);
    return anim(el, frames, o).then(() => give(kind, el));
  }
  const tr = (x, y, extra) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${extra || ''}`;

  // a ring of little four-point stars around a point
  function sparkles(x, y, n, radius, colors) {
    if (R()) return done();
    const all = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rnd(-0.3, 0.3), r = radius * rnd(0.55, 1.15), s = rnd(0.5, 1.2);
      const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r, d = D(rnd(520, 820));
      all.push(spark('star', [
        { transform: tr(x, y, ' scale(0) rotate(0deg)'), opacity: 1 },
        { transform: tr(x + (ex - x) * 0.7, y + (ey - y) * 0.7, ` scale(${s * 1.25}) rotate(90deg)`), opacity: 1, offset: 0.45 },
        { transform: tr(ex, ey, ' scale(0) rotate(180deg)'), opacity: 0 },
      ], { duration: d, easing: ease.out, delay: D(rnd(0, 120)) }, { '--c': colors ? colors[k % colors.length] : '#fff6c2' }));
    }
    return Promise.all(all);
  }

  /* ------------------------------------------------------------------ sound: Web Audio, synthesized */
  const VOL = 0.42;
  let ac = null, master = null, noiseBuf = null;
  const last = {};
  function unlock() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 6;
        master = ac.createGain();
        master.gain.value = mutedFlag ? 0 : VOL;
        master.connect(comp); comp.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { /* no audio */ }
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));

  function env(g, t, vol, att, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(type, f0, f1, t, dur, vol, o) {
    o = o || {};
    const n = ac.createOscillator(), g = ac.createGain();
    n.type = type;
    n.frequency.setValueAtTime(f0, t);
    if (f1) n.frequency.exponentialRampToValueAtTime(f1, t + (o.glide || dur));
    if (o.detune) n.detune.value = o.detune;
    env(g, t, vol, o.att || 0.006, dur);
    let out = g;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + dur); g.connect(f); out = f; }
    n.connect(g); out.connect(master);
    n.start(t); n.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, type, f0, f1, q, att) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q || 0.8;
    env(g, t, vol, att || 0.004, dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.6); s.stop(t + dur + 0.05);
  }
  const SFX = {
    coin(t, k) { const p = Math.pow(2, clamp(k || 0, 0, 16) / 12); osc('triangle', 1318 * p, 0, t, 0.08, 0.16); osc('sine', 1976 * p, 0, t + 0.045, 0.22, 0.13); },
    coins(t) { for (let k = 0; k < 6; k++) SFX.coin(t + k * 0.055 + Math.random() * 0.02, k * 1.5); },
    cash(t) { noise(t, 0.06, 0.25, 'bandpass', 3200, 0, 2); osc('sine', 1568, 0, t + 0.05, 0.5, 0.16); osc('sine', 2093, 0, t + 0.05, 0.6, 0.12); osc('triangle', 3136, 0, t + 0.05, 0.3, 0.05); SFX.coin(t + 0.12, 4); },
    whoosh(t) { noise(t, 0.38, 0.3, 'bandpass', 350, 2600, 1.4, 0.14); },
    pop(t) { osc('sine', 340, 1100, t, 0.09, 0.3, { glide: 0.06 }); noise(t, 0.02, 0.08, 'highpass', 4000); },
    tick(t) { osc('square', 2600, 0, t, 0.022, 0.05, { lp: 5000 }); },
    win(t) { [523, 659, 784, 1047].forEach((f, k) => { osc('triangle', f, 0, t + k * 0.08, k === 3 ? 0.6 : 0.16, 0.18); osc('sine', f * 2, 0, t + k * 0.08, 0.2, 0.05); }); },
    lose(t) { [392, 330, 262].forEach((f, k) => osc('sawtooth', f, f * 0.97, t + k * 0.17, k === 2 ? 0.5 : 0.16, 0.09, { lp: 1300 })); },
    fanfare(t) {
      const brass = (f, s, d, v) => { osc('sawtooth', f, 0, t + s, d, v, { lp: 2600, lp1: 900, att: 0.02, detune: -7 }); osc('sawtooth', f, 0, t + s, d, v, { lp: 2600, lp1: 900, att: 0.02, detune: 7 }); };
      brass(392, 0, 0.12, 0.07); brass(392, 0.13, 0.12, 0.07); brass(392, 0.26, 0.12, 0.07);
      [523, 659, 784].forEach((f) => brass(f, 0.4, 0.85, 0.06));
      SFX.bonus(t + 0.42);
    },
    boom(t) { noise(t, 0.9, 0.7, 'lowpass', 900, 70, 0.7); osc('sine', 120, 36, t, 0.55, 0.55); },
    shield(t) { [1046, 1318, 1568, 2093, 2637].forEach((f, k) => osc('sine', f, 0, t + k * 0.05, 1.0, 0.07, { detune: rnd(-8, 8), att: 0.03 })); osc('sine', 420, 1700, t, 0.35, 0.06); },
    card(t) { noise(t, 0.05, 0.22, 'highpass', 2400); noise(t + 0.075, 0.07, 0.16, 'bandpass', 1700, 900, 1.2); },
    dice(t) { for (let k = 0; k < 8; k++) noise(t + k * 0.045 + Math.random() * 0.02, 0.025, 0.25 * (1 - k * 0.08), 'bandpass', 2400 + Math.random() * 900, 0, 3); osc('sine', 210, 140, t + 0.36, 0.08, 0.2); },
    step(t) { osc('sine', 330, 210, t, 0.07, 0.16); },
    alarm(t) { osc('square', 880, 0, t, 0.09, 0.07, { lp: 3000 }); osc('square', 1175, 0, t + 0.11, 0.09, 0.06, { lp: 3000 }); },
    heart(t) { osc('sine', 95, 48, t, 0.16, 0.55); osc('sine', 85, 45, t + 0.2, 0.14, 0.38); },
    bonus(t) { [1318, 1568, 1976, 2637].forEach((f, k) => osc('sine', f, 0, t + k * 0.05, 0.22, 0.12)); },
  };
  const recent = (n) => !!(ac && last[n] && ac.currentTime - last[n] < 0.35);
  function sfx(name, arg) {
    if (mutedFlag || !ac || !master || ac.state !== 'running') return;
    const f = SFX[name];
    if (!f) return;
    const now = ac.currentTime;
    if (name === 'tick' && recent('alarm')) return; // the countdown ring already marked this second
    if (name !== 'coin' && last[name] && now - last[name] < 0.04) return; // no machine-gun doubles
    last[name] = now;
    try { f(now + 0.005, arg); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ small things */
  const shaking = new WeakMap();
  function shake(strength) {
    if (R()) return done();
    const s = clamp(+strength || 1, 1, 3), el = document.querySelector('.app') || document.body, a = 3 + s * 3.5;
    const prev = shaking.get(el);
    if (prev) try { prev.cancel(); } catch (e) { /* ok */ }
    const fr = [];
    const n = 7 + s * 2;
    for (let k = 0; k <= n; k++) {
      const f = 1 - k / n, d = a * f * f;
      fr.push({ transform: k === n ? 'none' : `translate(${(k % 2 ? 1 : -1) * d * rnd(0.6, 1)}px,${rnd(-0.7, 0.7) * d}px) rotate(${(k % 2 ? -1 : 1) * d * 0.08}deg)` });
    }
    try {
      const an = el.animate(fr, { duration: D(260 + s * 110), easing: 'linear' });
      shaking.set(el, an);
      return new Promise((r) => { an.onfinish = an.oncancel = r; setTimeout(r, 900); });
    } catch (e) { return done(); }
  }

  function flash(color) {
    if (R()) return done();
    const el = h('fx-flash');
    el.style.background = color || '#fff';
    return anim(el, [{ opacity: 0 }, { opacity: 0.6, offset: 0.18 }, { opacity: 0 }], { duration: D(380), easing: 'ease-out' }).then(() => el.remove());
  }

  const pulsing = new WeakMap();
  function pulse(el, k) {
    if (R() || !el || !el.animate) return done();
    const now = performance.now();
    if (pulsing.get(el) > now - 90) return done(); // the stream of coins keeps it bouncing without restarting every frame
    pulsing.set(el, now);
    const s = k || 1.1;
    return anim(el, [{ transform: 'scale(1)' }, { transform: `scale(${s})`, offset: 0.35 }, { transform: `scale(${1 - (s - 1) * 0.3})`, offset: 0.7 }, { transform: 'scale(1)' }],
      { duration: D(320), easing: 'ease-out', composite: 'add', fill: 'none' });
  }

  /* ------------------------------------------------------------------ countTo: rolling digits */
  const counting = new WeakMap();
  function countTo(el, from, to, o) {
    o = o || {};
    const fmt = typeof o.format === 'function' ? o.format : money;
    if (!el) return done();
    from = +from || 0; to = +to || 0;
    const tok = {};
    counting.set(el, tok);
    const ms = o.ms != null ? D(o.ms) : D(clamp(380 + Math.log10(Math.abs(to - from) + 1) * 220, 400, 1300));
    if (R() || ms <= 16 || from === to) { el.textContent = fmt(to); return done(); }
    return new Promise((res) => {
      const t0 = performance.now();
      let shown = null;
      const step = (now) => {
        if (counting.get(el) !== tok) return res();
        const p = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3);
        const v = Math.round(from + (to - from) * e);
        if (v !== shown) { el.textContent = fmt(v); shown = v; }
        if (p < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (counting.get(el) === tok) { el.textContent = fmt(to); } res(); }, ms + 600);
    });
  }

  /* ------------------------------------------------------------------ bigNumber */
  const SIZE = { s: 38, m: 56, l: 80, xl: 112 };
  function bigNumber(amount, o) {
    o = o || {};
    amount = +amount || 0;
    const tone = o.tone || (amount < 0 ? 'loss' : 'gain');
    const abs = Math.abs(amount), sign = tone === 'loss' ? '-' : '+';
    const size = SIZE[o.size] ? o.size : abs < 100 ? 's' : abs < 300 ? 'm' : abs < 1000 ? 'l' : 'xl';
    const p = pt(o.at);
    if (R()) {
      const el = h('fx-num fx-num-r t-' + tone, `<span class="fx-num-v"><span class="fx-num-s">${sign}${money(abs)}</span><span class="fx-num-f">${sign}${money(abs)}</span></span>`);
      el.style.transform = tr(clamp(p.x, 60, innerWidth - 60), clamp(p.y, 40, innerHeight - 40));
      el.style.setProperty('--fs', Math.min(SIZE[size], 56) + 'px');
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 900 }).then(() => el.remove());
      return done();
    }
    let fs = Math.min(SIZE[size], innerWidth * 0.26);
    const big = size === 'l' || size === 'xl' || tone === 'gold';
    const wrap = h('fx-num t-' + tone + ' z-' + size);
    wrap.style.setProperty('--fs', fs + 'px');
    wrap.innerHTML = (big && tone !== 'loss' ? '<i class="fx-rays"></i>' : '') + '<i class="fx-glow"></i>'
      + '<span class="fx-num-v"><span class="fx-num-g"><span class="fx-num-s"></span><span class="fx-num-f"></span>'
      + (o.mult > 1 ? `<span class="fx-mult">x${o.mult | 0}</span>` : '') + '</span></span>'
      + (o.label ? `<span class="fx-num-l${disp(o.label)}">${esc(o.label)}</span>` : '');
    const v = wrap.querySelector('.fx-num-v'), s1 = v.querySelector('.fx-num-s'), s2 = v.querySelector('.fx-num-f');
    const write = (n) => { const t = sign + money(n); s1.textContent = t; s2.textContent = t; };
    // measure the final width once (layout width ignores transforms), shrink to fit a narrow screen, keep it on screen
    write(abs);
    const extra = o.mult > 1 ? 0.6 : 0.1;
    let w = v.firstChild.offsetWidth + fs * extra;
    if (w > innerWidth - 24) { fs *= (innerWidth - 24) / w; wrap.style.setProperty('--fs', fs + 'px'); w = innerWidth - 24; }
    const x = clamp(p.x, w / 2 + 12, innerWidth - w / 2 - 12), y = clamp(p.y, fs * (o.mult > 1 ? 1.3 : 0.9), innerHeight - fs * 1.4);
    wrap.style.transform = tr(x, y);
    write(0);
    const total = D({ s: 950, m: 1150, l: 1600, xl: 2100 }[size]), popAt = 0.16;
    const rise = { s: 46, m: 60, l: 70, xl: 80 }[size];
    // body: wind up small, burst past full size, settle, hold, then drift up and fade
    const body = anim(v, [
      { transform: 'scale(.15) translateY(30%)', opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: 'scale(1.32) translateY(-4%)', opacity: 1, offset: popAt, easing: 'ease-in-out' },
      { transform: 'scale(.92)', opacity: 1, offset: popAt + 0.07, easing: 'ease-in-out' },
      { transform: 'scale(1.04)', opacity: 1, offset: popAt + 0.13, easing: 'ease-in-out' },
      { transform: 'scale(1)', opacity: 1, offset: popAt + 0.19 },
      { transform: 'scale(1)', opacity: 1, offset: 0.8, easing: ease.in },
      { transform: `translateY(-${rise}px) scale(.86)`, opacity: 0 },
    ], { duration: total, easing: 'linear' });
    const glow = wrap.querySelector('.fx-glow');
    anim(glow, [{ opacity: 0, transform: 'scale(.3)', easing: ease.out }, { opacity: 1, transform: 'scale(1.1)', offset: popAt }, { opacity: 0.6, transform: 'scale(1)', offset: 0.7 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: total, easing: 'linear' });
    const rays = wrap.querySelector('.fx-rays');
    if (rays) anim(rays, [{ opacity: 0, transform: 'scale(.4) rotate(0deg)', easing: ease.out }, { opacity: 0.95, transform: 'scale(1) rotate(20deg)', offset: popAt + 0.05 }, { opacity: 0.7, transform: 'scale(1.05) rotate(60deg)', offset: 0.78 }, { opacity: 0, transform: 'scale(1.2) rotate(75deg)' }], { duration: total, easing: 'linear' });
    // the count runs while it pops, so it lands on the final value just as it settles
    const countMs = total * (popAt + 0.26);
    setTimeout(() => {
      sfx(tone === 'loss' ? 'pop' : big ? 'bonus' : 'pop');
      if (big && tone !== 'loss') sparkles(x, y, size === 'xl' ? 14 : 10, fs * 1.6, ['#fff6c2', '#ffc928', '#ffffff']);
    }, total * popAt * 0.7);
    const t0 = performance.now(), clock = v.getAnimations ? v.getAnimations()[0] : null;
    let lastTick = 0;
    const step = (now) => {
      // follow the pop animation's own clock, so the digits land exactly as it settles
      const ct = clock && clock.currentTime != null ? clock.currentTime : now - t0;
      const q = clamp(ct / countMs, 0, 1), e = 1 - Math.pow(1 - q, 2.4);
      write(abs * e);
      if (big && tone !== 'loss' && now - lastTick > 70 && q < 1) { lastTick = now; sfx('coin', q * 12); }
      if (q < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => write(abs), countMs + 50);
    const label = wrap.querySelector('.fx-num-l');
    if (label) anim(label, [{ opacity: 0, transform: 'translate(-50%,10px) scale(.8)' }, { opacity: 0, transform: 'translate(-50%,10px) scale(.8)', offset: popAt + 0.08, easing: ease.back }, { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: popAt + 0.2 }, { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: 0.8, easing: ease.in }, { opacity: 0, transform: `translate(-50%,-${rise}px) scale(.9)` }], { duration: total, easing: 'linear' });
    const badge = wrap.querySelector('.fx-mult');
    if (badge) {
      const at = popAt + 0.3;
      anim(badge, [{ opacity: 0, transform: 'scale(3.2) rotate(-30deg)' }, { opacity: 0, transform: 'scale(3.2) rotate(-30deg)', offset: at, easing: 'cubic-bezier(.5,0,.9,.5)' }, { opacity: 1, transform: 'scale(.86) rotate(-8deg)', offset: at + 0.06, easing: 'ease-out' }, { opacity: 1, transform: 'scale(1.1) rotate(-12deg)', offset: at + 0.1, easing: 'ease-in-out' }, { opacity: 1, transform: 'scale(1) rotate(-10deg)', offset: at + 0.14 }, { opacity: 1, transform: 'scale(1) rotate(-10deg)', offset: 0.8 }], { duration: total, easing: 'linear' });
      setTimeout(() => { sfx('pop'); sfx('coin', 10); anim(v, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 160, composite: 'add', fill: 'none' }); }, total * (at + 0.06));
    }
    return body.then(() => wrap.remove());
  }

  /* ------------------------------------------------------------------ cashBurst: bills & coins burst, arc, stream in */
  function cashBurst(from, to, o) {
    o = o || {};
    if (R()) return done();
    const a = pt(from), b = pt(to), tone = o.tone || 'gain';
    const amt = Math.abs(+o.amount || 0);
    const n = clamp(o.count | 0 || Math.round(4 + Math.log10(amt + 10) * 3), 3, 18);
    const toEl = to && to.getBoundingClientRect ? to : null;
    const arrivals = [];
    const lead = D(tone === 'loss' ? 120 : 240);
    if (tone === 'loss') sfx('whoosh'); else sfx('cash');
    for (let k = 0; k < n; k++) {
      const kind = k % 3 === 2 ? 'coin' : 'bill';
      // burst point: a fan around the source, biased upward so it reads as a spray
      const ang = -Math.PI / 2 + rnd(-1.25, 1.25), r = rnd(36, 92);
      const bx = a.x + Math.cos(ang) * r, by = a.y + Math.sin(ang) * r * 0.85;
      // control point for the arc: pull sideways off the straight line, up first
      const mx = (bx + b.x) / 2 + rnd(-80, 80), my = Math.min(by, b.y) - rnd(40, 130);
      const spin = rnd(-540, 540), tilt = rnd(-30, 30), sc = kind === 'coin' ? rnd(0.85, 1.1) : rnd(0.9, 1.15);
      const burst = D(rnd(220, 320)), hang = D(rnd(40, 110)), fly = D(rnd(380, 520)), delay = k * D(52);
      const total = burst + hang + fly;
      const fr = [{ offset: 0, transform: tr(a.x, a.y, ` rotate(${tilt}deg) scale(.2)`), opacity: 0 }, { offset: 0.04, opacity: 1 }];
      const o1 = burst / total, o2 = (burst + hang) / total;
      fr.push({ offset: o1, transform: tr(bx, by, ` rotate(${tilt + spin * 0.25}deg) scale(${sc * 1.15})`), opacity: 1, easing: 'ease-in-out' });
      fr.push({ offset: o2, transform: tr(bx + rnd(-6, 6), by + 8, ` rotate(${tilt + spin * 0.35}deg) scale(${sc})`), opacity: 1, easing: ease.in });
      // sample the quadratic arc so the flight curves instead of cutting straight
      for (let s = 1; s <= 4; s++) {
        const u = s / 5, x = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * mx + u * u * b.x, y = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * my + u * u * b.y;
        fr.push({ offset: o2 + (1 - o2) * u, transform: tr(x, y, ` rotate(${tilt + spin * (0.35 + u * 0.65)}deg) scale(${sc * (1 - u * 0.35)})`), opacity: 1 });
      }
      fr.push({ offset: 1, transform: tr(b.x, b.y, ` rotate(${tilt + spin}deg) scale(${sc * 0.5})`), opacity: 0.2 });
      const el = take(kind);
      if (!el) continue;
      if (kind === 'bill' && tone === 'loss') el.classList.add('fx-red'); else el.classList.remove('fx-red');
      const idx = k;
      arrivals.push(anim(el, fr, { duration: total, delay: lead * 0 + delay, easing: 'linear' }).then(() => {
        give(kind, el);
        sfx('coin', (idx / Math.max(1, n - 1)) * 12);
        if (toEl) pulse(toEl, 1.08);
        spark('star', [{ transform: tr(b.x, b.y, ' scale(.2)'), opacity: 1 }, { transform: tr(b.x, b.y, ' scale(1.5) rotate(90deg)'), opacity: 0 }], { duration: D(300), easing: ease.out }, { '--c': tone === 'loss' ? '#ffd0c8' : '#fff6c2' });
      }));
    }
    // source pop: a little flash ring where the money leaves
    const ring = take('ring');
    if (ring) anim(ring, [{ transform: tr(a.x, a.y, ' scale(.2)'), opacity: 0.9 }, { transform: tr(a.x, a.y, ' scale(1.8)'), opacity: 0 }], { duration: D(420), easing: ease.out }, null).then(() => give('ring', ring));
    return Promise.all(arrivals).then(() => {});
  }

  /* ------------------------------------------------------------------ icons (our own drawings) */
  const ICON = {
    cash: '<svg viewBox="0 0 64 64"><g stroke="#14161a" stroke-width="2.2" stroke-linejoin="round"><rect x="6" y="26" width="46" height="26" rx="4" fill="#3fae6a" transform="rotate(-10 29 39)"/><rect x="10" y="20" width="46" height="26" rx="4" fill="#5fd08a" transform="rotate(-4 33 33)"/><rect x="12" y="16" width="46" height="26" rx="4" fill="#8be3a9"/><circle cx="35" cy="29" r="8" fill="#e8ffef"/></g><text x="35" y="33.5" text-anchor="middle" font-size="12" font-weight="900" fill="#14161a" font-family="Arial,sans-serif">$</text></svg>',
    energy: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ffc928" stroke="#14161a" stroke-width="2.4"/><circle cx="32" cy="32" r="20" fill="#ffe27a"/><path d="M35 10 L18 36 H30 L27 54 L46 26 H34 Z" fill="#fff" stroke="#14161a" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 100 112"><defs><clipPath id="fxsc"><path d="M50 6C62 14 77 16 91 14C93 52 85 84 50 105C15 84 7 52 9 14C23 16 38 14 50 6Z"/></clipPath></defs><path d="M50 2C63 10 79 12 95 10C97 54 88 88 50 110C12 88 3 54 5 10C21 12 37 10 50 2Z" fill="#ffc928" stroke="#14161a" stroke-width="3"/><g clip-path="url(#fxsc)"><rect width="100" height="112" fill="#1c4bb8"/><rect width="100" height="38" fill="#c8322b"/><rect y="38" width="100" height="4" fill="#fff"/><path d="M0 0H100V20Q50 34 0 20Z" fill="#fff" opacity=".14"/></g><path d="M50 6C62 14 77 16 91 14C93 52 85 84 50 105C15 84 7 52 9 14C23 16 38 14 50 6Z" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M50 50L55.6 63.2L69.8 64.4L59 73.8L62.3 87.8L50 80.4L37.7 87.8L41 73.8L30.2 64.4L44.4 63.2Z" fill="#fff" stroke="#14161a" stroke-width="2" stroke-linejoin="round"/><text x="50" y="30" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" font-family="Arial,sans-serif" letter-spacing="1">ZB</text></svg>',
    card: '<svg viewBox="0 0 64 64"><rect x="12" y="8" width="36" height="48" rx="6" fill="#c8322b" stroke="#14161a" stroke-width="2.4" transform="rotate(-10 30 32)"/><rect x="18" y="8" width="36" height="48" rx="6" fill="#fff" stroke="#14161a" stroke-width="2.4"/><rect x="18" y="8" width="36" height="13" rx="6" fill="#ffc928" stroke="#14161a" stroke-width="2.4"/><path d="M36 28l3.2 6.6 7.2 1-5.2 5 1.3 7.2L36 44.4l-6.5 3.4 1.3-7.2-5.2-5 7.2-1Z" fill="#ffc928" stroke="#14161a" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    trophy: '<svg viewBox="0 0 64 64"><g stroke="#14161a" stroke-width="2.4" stroke-linejoin="round"><path d="M14 12h-8c0 12 5 18 12 19M50 12h8c0 12-5 18-12 19" fill="none"/><path d="M16 8h32v12c0 12-7 20-16 20S16 32 16 20Z" fill="#ffc928"/><path d="M28 40h8v8h-8Z" fill="#e5a400"/><rect x="18" y="48" width="28" height="9" rx="2" fill="#8a5300"/></g><path d="M22 12v8c0 6 3 11 7 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>',
  };

  // the default picture on a card: a postage stamp with a star, in the card's colour
  const STAMP = '<svg viewBox="0 0 120 100"><defs><radialGradient id="fxstg" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'
    + '<g transform="rotate(-6 60 50)"><rect x="22" y="8" width="76" height="84" rx="4" fill="#fff" stroke="#d6dde2" stroke-width="2" stroke-dasharray="4 3"/>'
    + '<rect x="30" y="16" width="60" height="68" rx="3" style="fill:var(--tc)"/><rect x="30" y="16" width="60" height="68" rx="3" fill="url(#fxstg)"/>'
    + '<path d="M60 30l6 12.6 13.8 1.8-10.1 9.6 2.6 13.7L60 61.1l-12.3 6.6 2.6-13.7-10.1-9.6 13.8-1.8Z" fill="#fff"/>'
    + '<path d="M36 76h48" stroke="#fff" stroke-width="2" opacity=".6"/></g>'
    + '<g fill="none" stroke="#14161a" stroke-width="1.6" opacity=".28"><circle cx="92" cy="72" r="16"/><path d="M74 66q9-5 18 0t18 0M74 72q9-5 18 0t18 0M74 78q9-5 18 0t18 0"/></g></svg>';

  /* ------------------------------------------------------------------ fireworks */
  function fireworks(x, y, n) {
    if (R()) return done();
    n = clamp(n | 0 || 1, 1, 6);
    const all = [];
    for (let k = 0; k < n; k++) {
      const cx = (isFinite(x) ? x : innerWidth / 2) + (k ? rnd(-110, 110) : 0), cy = (isFinite(y) ? y : innerHeight * 0.35) + (k ? rnd(-70, 50) : 0);
      all.push(wait(k * D(rnd(180, 300))).then(() => burst(cx, cy, PARTY[(Math.random() * PARTY.length) | 0], PARTY[(Math.random() * PARTY.length) | 0])));
    }
    return Promise.all(all).then(() => {});
  }
  function burst(x, y, c1, c2) {
    // rocket trail rising into the burst point
    const rise = D(260), all = [];
    all.push(spark('trail', [{ transform: tr(x, y + 140, ' scaleY(1.4)'), opacity: 0 }, { transform: tr(x, y + 80, ' scaleY(1.4)'), opacity: 1, offset: 0.3 }, { transform: tr(x, y, ' scaleY(.3)'), opacity: 0.8 }], { duration: rise, easing: 'cubic-bezier(.2,.6,.4,1)' }, { '--c': c1 }));
    return wait(rise).then(() => {
      sfx('pop');
      const fl = take('flare');
      if (fl) { fl.style.setProperty('--c', c1); all.push(anim(fl, [{ transform: tr(x, y, ' scale(.2)'), opacity: 1 }, { transform: tr(x, y, ' scale(1.6)'), opacity: 0 }], { duration: D(420), easing: ease.out }).then(() => give('flare', fl))); }
      // two rings of embers (outer fast, inner slower) so the burst has depth, then glitter that drifts down
      const m = 22, R0 = rnd(95, 135);
      for (let ringK = 0; ringK < 2; ringK++) {
        const cnt = ringK ? 12 : m, rad = ringK ? R0 * 0.55 : R0;
        for (let k = 0; k < cnt; k++) {
          const a = (k / cnt) * Math.PI * 2 + rnd(-0.08, 0.08) + ringK * 0.2, r = rad * rnd(0.85, 1.1), deg = (a * 180) / Math.PI;
          const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r, d = D(rnd(850, 1150));
          all.push(spark('ember', [
            { transform: tr(x, y, ` rotate(${deg}deg) scaleX(.3)`), opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)' },
            { transform: tr(x + (ex - x) * 0.82, y + (ey - y) * 0.82, ` rotate(${deg}deg) scaleX(1.4)`), opacity: 1, offset: 0.32 },
            { transform: tr(ex, ey + 16, ` rotate(${deg + (Math.cos(a) > 0 ? 25 : -25)}deg) scaleX(.6)`), opacity: 0.9, offset: 0.68 },
            { transform: tr(ex, ey + 44, ` rotate(${deg + (Math.cos(a) > 0 ? 50 : -50)}deg) scaleX(.15)`), opacity: 0 },
          ], { duration: d, easing: 'linear' }, { '--c': ringK ? c2 : c1 }));
        }
      }
      for (let k = 0; k < 8; k++) {
        const gx = x + rnd(-R0, R0) * 0.8, gy = y + rnd(-R0, R0) * 0.5;
        all.push(spark('star', [{ transform: tr(gx, gy, ' scale(0)'), opacity: 1 }, { transform: tr(gx, gy + 10, ' scale(.9) rotate(45deg)'), opacity: 1, offset: 0.3 }, { transform: tr(gx + rnd(-10, 10), gy + rnd(60, 100), ' scale(.3) rotate(180deg)'), opacity: 0 }], { duration: D(rnd(900, 1300)), delay: D(rnd(150, 350)), easing: 'ease-in' }, { '--c': k % 2 ? c1 : '#fff6c2' }));
      }
      return Promise.all(all);
    });
  }

  /* ------------------------------------------------------------------ banner */
  let bannerNow = null;
  function banner(text, o) {
    o = o || {};
    const tone = TONES[o.tone] ? o.tone : 'gold';
    if (R()) {
      const el = h('fx-banner fx-banner-r b-' + tone, null, LT());
      el.innerHTML = `<div class="fx-bn-band"><div class="fx-bn-t${disp(text)}"><span class="fx-bn-s">${esc(text)}</span><span class="fx-bn-f">${esc(text)}</span></div>${o.sub ? `<div class="fx-bn-sub">${esc(o.sub)}</div>` : ''}</div>`;
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1200 }).then(() => el.remove());
      return done();
    }
    if (bannerNow) bannerNow.cut();
    const el = h('fx-banner b-' + tone + (o.pulse ? ' fx-pulse' : ''), null, LT());
    el.innerHTML = (o.pulse ? '<i class="fx-vig"></i>' : '') + '<div class="fx-bn-band"><i class="fx-bn-sheen"></i>' + '<i class="fx-streak"></i>'.repeat(6)
      + `<div class="fx-bn-t${disp(text, 'ZB Logo')}"><span class="fx-bn-s">${esc(text)}</span><span class="fx-bn-f">${esc(text)}</span></div>${o.sub ? `<div class="fx-bn-sub${disp(o.sub)}">${esc(o.sub)}</div>` : ''}</div>`;
    const band = el.querySelector('.fx-bn-band'), t = band.querySelector('.fx-bn-t'), sub = band.querySelector('.fx-bn-sub');
    // `ms` is the whole time on screen (in + hold + out), so a caller that waits `ms` sees it gone
    const inMs = D(340), outMs = D(280), total = D(o.ms > 0 ? o.ms : o.pulse ? 1900 : 1500);
    const hold = Math.max(D(160), total - inMs - outMs - D(60));
    if (o.pulse) {
      // heartbeat: lub-dub on the band, a red vignette breathing at the edges, a low thump each beat
      const beat = D(760), beats = Math.max(1, Math.floor(hold / beat));
      setTimeout(() => {
        anim(t, [{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.12 }, { transform: 'scale(1)', offset: 0.26 }, { transform: 'scale(1.05)', offset: 0.38 }, { transform: 'scale(1)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: beat, iterations: beats, composite: 'add', fill: 'none' });
        anim(el.querySelector('.fx-vig'), [{ opacity: 0.35 }, { opacity: 1, offset: 0.12 }, { opacity: 0.5, offset: 0.26 }, { opacity: 0.85, offset: 0.38 }, { opacity: 0.35 }], { duration: beat, iterations: beats, fill: 'none' });
        for (let k = 0; k < beats; k++) setTimeout(() => sfx('heart'), k * beat);
      }, inMs);
      anim(el.querySelector('.fx-vig'), [{ opacity: 0 }, { opacity: 0.35 }], { duration: inMs });
    }
    let cut = false, cutter = null;
    const me = { cut() { cut = true; if (cutter) cutter(); } };
    bannerNow = me;
    sfx('whoosh');
    setTimeout(() => { sfx(tone === 'red' ? 'boom' : 'pop'); }, inMs * 0.55);
    anim(band, [{ transform: 'skewY(-4deg) scaleY(0) scaleX(.6)', opacity: 0 }, { transform: 'skewY(-4deg) scaleY(1.15) scaleX(1.02)', opacity: 1, offset: 0.55 }, { transform: 'skewY(-4deg) scale(1)', opacity: 1 }], { duration: inMs, easing: ease.out });
    anim(t, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(2.6)', opacity: 0, offset: 0.25 }, { transform: 'scale(.9)', opacity: 1, offset: 0.7 }, { transform: 'scale(1.05)', offset: 0.85 }, { transform: 'scale(1)', opacity: 1 }], { duration: inMs + D(180), easing: ease.out });
    if (sub) anim(sub, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'translateY(14px)', opacity: 0, offset: 0.5 }, { transform: 'translateY(0)', opacity: 1 }], { duration: inMs + D(260), easing: ease.out });
    band.querySelectorAll('.fx-streak').forEach((s, k) => {
      const y = rnd(8, 92), w = rnd(60, 200);
      s.style.top = y + '%'; s.style.width = w + 'px';
      anim(s, [{ transform: `translateX(-${w + 40}px)`, opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { transform: `translateX(${innerWidth + 40}px)`, opacity: 0 }], { duration: D(rnd(420, 700)), delay: D(k * 70 + rnd(0, 120)), easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'none', iterations: 2 });
    });
    anim(band.querySelector('.fx-bn-sheen'), [{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(120%) skewX(-20deg)' }], { duration: D(900), delay: inMs, easing: ease.inOut });
    if (tone === 'red' || tone === 'gold') { const p = { x: innerWidth / 2, y: innerHeight * 0.4 }; setTimeout(() => sparkles(p.x, p.y, 12, Math.min(innerWidth * 0.45, 260), ['#fff6c2', '#ffffff', TONES[tone][0]]), inMs * 0.6); }
    return new Promise((res) => {
      let gone = false;
      const out = () => {
        if (gone) return; gone = true;
        if (bannerNow === me) bannerNow = null;
        anim(t, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'translateX(40px) scale(1.15)', opacity: 0 }], { duration: outMs, easing: ease.in });
        const v = el.querySelector('.fx-vig');
        if (v) anim(v, [{ opacity: 0.35 }, { opacity: 0 }], { duration: outMs + D(60) });
        anim(band, [{ transform: 'skewY(-4deg) scale(1)', opacity: 1 }, { transform: 'skewY(-4deg) scaleY(0) scaleX(1.1)', opacity: 0 }], { duration: outMs, delay: D(60), easing: ease.in })
          .then(() => { el.remove(); res(); });
      };
      cutter = out;
      if (cut) out();
      setTimeout(out, inMs + hold);
    });
  }

  /* ------------------------------------------------------------------ cardReveal */
  const CARD_TONE = { gain: 'var(--good)', green: 'var(--good)', loss: 'var(--fate)', red: 'var(--fate)', fate: 'var(--fate)', fun: 'var(--fun)', purple: 'var(--fun)', blue: 'var(--ne)', gold: '#e59a00', chance: '#e59a00' };
  function art(a) {
    if (!a) return '';
    if (/^\s*</.test(a)) return a;
    if (/^[\w-]+$/.test(a) && document.getElementById(a)) return `<svg class="art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><use href="#${a}"/></svg>`;
    return '';
  }
  function cardReveal(o) {
    o = o || {};
    // the deck decides the card's colour when the tab names it; otherwise the tone does
    const tab = String(o.tab || '');
    const col = /命运/.test(tab) ? CARD_TONE.fate : /机会/.test(tab) ? CARD_TONE.chance : CARD_TONE[o.tone] || CARD_TONE.chance;
    const amt = o.amount == null || o.amount === '' ? null : +o.amount;
    if (R()) {
      const el = h('fx-card-r', `<b>${esc(o.title || o.tab || '')}</b>${amt != null ? ` <span>${amt < 0 ? '-' : '+'}${money(Math.abs(amt))}</span>` : ''}`);
      el.style.setProperty('--tc', col);
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1400 }).then(() => el.remove());
      return done();
    }
    const wrap = h('fx-card' + (o.art ? ' has-art' : ''));
    wrap.style.setProperty('--tc', col);
    const neg = amt != null && (amt < 0 || o.tone === 'loss');
    wrap.innerHTML = '<i class="fx-rays fx-card-rays"></i><div class="fx-card-in">'
      + '<div class="fx-cf fx-back"><div class="fx-back-in"><span class="fx-back-q">?</span><span class="fx-back-l">走遍美国</span></div></div>'
      + `<div class="fx-cf fx-front"><div class="fx-tab${disp(o.tab || '机会')}">${esc(o.tab || '机会')}</div>`
      + (o.art ? `<div class="fx-card-art pv">${art(o.art)}</div>` : `<div class="fx-card-emb">${STAMP}</div>`)
      + `<div class="fx-card-t${disp(o.title || '')}">${esc(o.title || '')}</div>`
      + (o.text ? `<div class="fx-card-x">${esc(o.text)}</div>` : '')
      + (o.sub ? `<div class="fx-card-sub">${esc(o.sub)}</div>` : '')
      + (amt != null || o.mult > 1 ? '<div class="fx-card-foot">' + (amt != null ? `<div class="fx-card-a ${neg ? 'neg' : ''}"><span></span></div>` : '')
        + (o.mult > 1 ? `<div class="fx-card-m">x${o.mult | 0}</div>` : '') + '</div>' : '')
      + '<i class="fx-card-shine"></i></div></div>';
    wrap.style.pointerEvents = 'auto';
    const card = wrap.querySelector('.fx-card-in');
    const cw = Math.min(250, innerWidth * 0.68);
    wrap.style.setProperty('--cw', cw + 'px');
    const flyIn = D(320), flip = D(460), hold = D(o.hold != null ? o.hold : 750), out = D(300);
    sfx('whoosh');
    let skip = null;
    const skipP = new Promise((r) => { skip = r; });
    wrap.addEventListener('pointerdown', () => skip(), { once: true });
    return (async () => {
      anim(wrap, [{ opacity: 0 }, { opacity: 1 }], { duration: flyIn * 0.4, fill: 'none' });
      await anim(card, [{ transform: 'translateY(70vh) rotate(-24deg) rotateY(180deg) scale(.5)' }, { transform: 'translateY(-14px) rotate(3deg) rotateY(180deg) scale(1.03)', offset: 0.75 }, { transform: 'translateY(0) rotate(0deg) rotateY(180deg) scale(1)' }], { duration: flyIn, easing: ease.out });
      sfx('card');
      // anticipation: a small squash before the turn
      const flipP = anim(card, [{ transform: 'rotateY(180deg) scale(1)' }, { transform: 'rotateY(180deg) scale(.94,1.04)', offset: 0.18 }, { transform: 'rotateY(80deg) scale(1.12)', offset: 0.55 }, { transform: 'rotateY(-12deg) scale(1.08)', offset: 0.8 }, { transform: 'rotateY(0deg) scale(1)' }], { duration: flip, easing: 'cubic-bezier(.45,0,.3,1)' });
      // the amount starts popping as soon as the face turns toward us, so it is readable right after the flip
      await wait(flip * 0.6);
      sfx('pop');
      const rays = wrap.querySelector('.fx-card-rays');
      anim(rays, [{ opacity: 0, transform: 'scale(.5) rotate(0deg)' }, { opacity: 0.85, transform: 'scale(1) rotate(30deg)', offset: 0.3 }, { opacity: 0.5, transform: 'scale(1.05) rotate(90deg)' }], { duration: hold + out, easing: 'ease-out' });
      anim(wrap.querySelector('.fx-card-shine'), [{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(130%) skewX(-18deg)' }], { duration: D(700), easing: ease.inOut });
      const c = card.getBoundingClientRect();
      sparkles(c.left + c.width / 2, c.top + c.height / 2, 12, c.width * 0.75, ['#fff6c2', '#ffffff', '#ffc928']);
      const av = wrap.querySelector('.fx-card-a');
      if (av) {
        const sp = av.firstChild;
        anim(av, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.35)', opacity: 1, offset: 0.45 }, { transform: 'scale(.95)', offset: 0.75 }, { transform: 'scale(1)', opacity: 1 }], { duration: D(380), easing: ease.out });
        countTo(sp, Math.abs(amt) * 0.4, Math.abs(amt), { ms: 380, format: (v) => (neg ? '-' : '+') + money(v) });
        if (!neg) setTimeout(() => sfx('coins'), D(100)); else sfx('lose');
      }
      const m = wrap.querySelector('.fx-card-m');
      if (m) {
        setTimeout(() => sfx('pop'), D(330));
        anim(m, [{ transform: 'scale(3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(3) rotate(-30deg)', opacity: 0, offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'scale(.88) rotate(-6deg)', opacity: 1, offset: 0.72, easing: 'ease-out' }, { transform: 'scale(1.08) rotate(-9deg)', offset: 0.86 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1 }], { duration: D(520), easing: 'linear' });
      }
      await flipP;
      await Promise.race([wait(hold), skipP]);
      anim(rays, [{ opacity: 0.5 }, { opacity: 0 }], { duration: out });
      anim(wrap, [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: out });
      await anim(card, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-10px) scale(1.04)', offset: 0.3 }, { transform: 'translateY(-40vh) scale(.4) rotate(12deg)' }], { duration: out, easing: ease.in });
      wrap.remove();
    })().catch(() => wrap.remove());
  }

  /* ------------------------------------------------------------------ shieldReveal */
  function shieldReveal(o) {
    o = o || {};
    if (R()) {
      const el = h('fx-card-r', `<b>新防护罩!</b>${o.count ? ` <span>×${o.count | 0}</span>` : ''}`);
      el.style.setProperty('--tc', 'var(--ne)');
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1300 }).then(() => el.remove());
      return done();
    }
    const wrap = h('fx-shield');
    wrap.innerHTML = '<i class="fx-dim"></i><i class="fx-rays fx-sh-rays"></i>'
      + `<div class="fx-rib fx-sh-rib"><span class="${disp('新防护罩!', 'ZB Logo')}">新防护罩!</span></div>`
      + `<div class="fx-case"><i class="fx-case-glass"></i><div class="fx-emb">${ICON.shield}</div><i class="fx-case-clip"><i class="fx-case-shine"></i></i><i class="fx-case-base"></i></div>`
      + (o.count ? `<div class="fx-sh-n${disp('防护罩')}">防护罩 ×${o.count | 0}</div>` : '');
    wrap.style.pointerEvents = 'auto';
    const dim = wrap.querySelector('.fx-dim'), rays = wrap.querySelector('.fx-sh-rays'), rib = wrap.querySelector('.fx-sh-rib');
    const kase = wrap.querySelector('.fx-case'), glass = wrap.querySelector('.fx-case-glass'), emb = wrap.querySelector('.fx-emb'), base = wrap.querySelector('.fx-case-base'), cnt = wrap.querySelector('.fx-sh-n');
    let skip = null;
    const skipP = new Promise((r) => { skip = r; });
    wrap.addEventListener('pointerdown', () => skip(), { once: true });
    return (async () => {
      anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: D(260) });
      sfx('whoosh');
      anim(rib, [{ transform: 'translateY(-60px) scale(.6)', opacity: 0 }, { transform: 'translateY(6px) scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: D(420), easing: ease.out });
      await wait(D(200));
      sfx('shield');
      anim(rays, [{ opacity: 0, transform: 'scale(.4) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(40deg)', offset: 0.3 }, { opacity: 0.8, transform: 'scale(1.05) rotate(160deg)' }], { duration: D(2600), easing: 'ease-out' });
      // the emblem spins in edge-on several turns, slowing, and lands with a bounce
      await anim(emb, [{ transform: 'translateY(-38vh) rotateY(0deg) scale(.3)', opacity: 0 }, { transform: 'translateY(-6vh) rotateY(900deg) scale(.9)', opacity: 1, offset: 0.55 }, { transform: 'translateY(8px) rotateY(1060deg) scale(1.12)', offset: 0.82 }, { transform: 'translateY(0) rotateY(1080deg) scale(1)', opacity: 1 }], { duration: D(900), easing: 'cubic-bezier(.25,.6,.3,1)' });
      sfx('pop');
      const c = emb.getBoundingClientRect();
      sparkles(c.left + c.width / 2, c.top + c.height / 2, 14, c.width * 1.1, ['#ffffff', '#bfe3ff', '#ffc928']);
      // the glass case closes around it
      anim(base, [{ transform: 'scaleX(.2)', opacity: 0 }, { transform: 'scaleX(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: D(300), easing: ease.out });
      await anim(glass, [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(.96)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: D(340), easing: ease.out });
      sfx('tick');
      anim(kase.querySelector('.fx-case-shine'), [{ transform: 'translateX(-150%) skewX(-20deg)' }, { transform: 'translateX(150%) skewX(-20deg)' }], { duration: D(650), easing: ease.inOut });
      if (cnt) anim(cnt, [{ transform: 'translateY(12px) scale(.7)', opacity: 0 }, { transform: 'translateY(0) scale(1.1)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: D(380), easing: ease.out });
      await Promise.race([wait(D(800)), skipP]);
      // fly to the owner's panel
      const k = kase.getBoundingClientRect(), dst = pt(o.to);
      const dx = dst.x - (k.left + k.width / 2), dy = dst.y - (k.top + k.height / 2);
      sfx('whoosh');
      anim(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: D(420) });
      anim(rays, [{ opacity: 0.8 }, { opacity: 0 }], { duration: D(300) });
      anim(rib, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: D(260) });
      if (cnt) anim(cnt, [{ opacity: 1 }, { opacity: 0 }], { duration: D(200) });
      await anim(kase, [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(0,-16px) scale(1.06)', offset: 0.2 }, { transform: `translate(${dx}px,${dy}px) scale(.16) rotate(-14deg)`, opacity: 0.6 }], { duration: D(560), easing: ease.in });
      sfx('coin', 8);
      if (o.to && o.to.getBoundingClientRect) pulse(o.to, 1.14);
      sparkles(dst.x, dst.y, 8, 34, ['#ffffff', '#bfe3ff']);
      wrap.remove();
    })().catch(() => wrap.remove());
  }

  /* ------------------------------------------------------------------ impact on a tile */
  function impact(target, o) {
    o = o || {};
    if (R()) return done();
    const p = pt(target), kind = o.kind || 'land';
    const tone = o.tone || (kind === 'raid' ? '#c8322b' : kind === 'build' ? '#ffc928' : '#c9b48c');
    const all = [];
    const dust = kind === 'raid' ? 12 : kind === 'build' ? 7 : 5;
    const smoke = kind === 'raid' ? '#9c8a70' : kind === 'build' ? '#fff1c0' : '#d9c9a8';
    // the tile itself recoils: pressed down, then springs back
    if (target && target.animate) anim(target, kind === 'raid'
      ? [{ transform: 'translate(0,0)' }, { transform: 'translate(0,5px) scale(.94)', offset: 0.18 }, { transform: 'translate(0,-2px) scale(1.02)', offset: 0.5 }, { transform: 'translate(0,0)' }]
      : [{ transform: 'scale(1)' }, { transform: 'scale(.95)', offset: 0.25 }, { transform: 'scale(1.04)', offset: 0.6 }, { transform: 'scale(1)' }],
    { duration: D(kind === 'raid' ? 520 : 380), easing: 'ease-out', composite: 'add', fill: 'none' });
    // dust puffs settle in a flattened ring (the board leans back, so the ring is an ellipse)
    for (let k = 0; k < dust; k++) {
      const a = (k / dust) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(26, kind === 'raid' ? 62 : 44), s = rnd(0.8, 1.5);
      const ex = p.x + Math.cos(a) * r, ey = p.y + Math.sin(a) * r * 0.5;
      all.push(spark('dust', [{ transform: tr(p.x, p.y, ' scale(.3)'), opacity: 0.95 }, { transform: tr(ex, ey - 6, ` scale(${s})`), opacity: 0.75, offset: 0.4 }, { transform: tr(ex + (ex - p.x) * 0.25, ey - 18, ` scale(${s * 1.4})`), opacity: 0 }], { duration: D(rnd(600, 900)), easing: ease.out }, { '--c': smoke }));
    }
    const ring = take('ring');
    if (ring) { ring.style.setProperty('--c', kind === 'raid' ? '#fff' : tone); all.push(anim(ring, [{ transform: tr(p.x, p.y, ' scale(.3,.15)'), opacity: 1 }, { transform: tr(p.x, p.y, ' scale(2.4,1.2)'), opacity: 0 }], { duration: D(480), easing: ease.out }).then(() => give('ring', ring))); }
    if (kind === 'raid') {
      sfx('boom'); shake(2); flash('rgba(200,50,43,.28)');
      const wave = take('ring');
      if (wave) { wave.style.setProperty('--c', 'rgba(255,255,255,.9)'); all.push(anim(wave, [{ transform: tr(p.x, p.y, ' scale(.5,.25)'), opacity: 1 }, { transform: tr(p.x, p.y, ' scale(4,2)'), opacity: 0 }], { duration: D(650), delay: D(60), easing: ease.out }).then(() => give('ring', wave))); }
      // crack flash: white star of jagged lines
      const cr = take('crack');
      if (cr) all.push(anim(cr, [{ transform: tr(p.x, p.y, ' scale(.4) rotate(0deg)'), opacity: 1 }, { transform: tr(p.x, p.y, ' scale(1.2) rotate(8deg)'), opacity: 1, offset: 0.25 }, { transform: tr(p.x, p.y, ' scale(1.3) rotate(10deg)'), opacity: 0 }], { duration: D(520), easing: ease.out }).then(() => give('crack', cr)));
      // debris chips fly up and fall with gravity
      for (let k = 0; k < 12; k++) {
        const vx = rnd(-120, 120), up = rnd(70, 150), fall = rnd(30, 80), rot = rnd(-720, 720), d = D(rnd(650, 950));
        all.push(spark('chip', [
          { transform: tr(p.x, p.y, ' rotate(0deg) scale(1)'), opacity: 1 },
          { transform: tr(p.x + vx * 0.5, p.y - up, ` rotate(${rot * 0.5}deg) scale(1)`), opacity: 1, offset: 0.4, easing: 'cubic-bezier(.4,0,1,1)' },
          { transform: tr(p.x + vx, p.y + fall, ` rotate(${rot}deg) scale(.7)`), opacity: 0 },
        ], { duration: d, easing: 'cubic-bezier(0,.4,.6,1)' }, { '--c': k % 3 ? tone : '#6b5a45' }));
      }
    } else if (kind === 'build') {
      sfx('pop'); setTimeout(() => sfx('bonus'), D(120));
      sparkles(p.x, p.y - 20, 10, 54, ['#fff6c2', '#ffc928', '#ffffff']);
      for (let k = 0; k < 6; k++) {
        const x = p.x + rnd(-26, 26);
        all.push(spark('star', [{ transform: tr(x, p.y, ' scale(.3)'), opacity: 1 }, { transform: tr(x, p.y - rnd(60, 110), ' scale(1) rotate(180deg)'), opacity: 0 }], { duration: D(rnd(600, 900)), delay: D(k * 50), easing: ease.out }, { '--c': '#ffe27a' }));
      }
    } else {
      sfx('step');
    }
    return Promise.all(all).then(() => {});
  }

  /* ------------------------------------------------------------------ reward screen (queued, accessible) */
  let rewardChain = Promise.resolve();
  function reward(o) {
    const run = () => showReward(o || {}).catch(() => {});
    const p = rewardChain.then(run, run);
    rewardChain = p;
    return p;
  }
  function itemHTML(it) {
    const k = it.kind || 'cash';
    const ic = k === 'html' ? (it.html || '') : (ICON[k] || ICON.cash);
    let val = '';
    if (it.amount != null && it.amount !== '') val = k === 'cash' ? money(+it.amount) : (k === 'energy' ? '+' : '×') + (+it.amount | 0);
    return `<div class="fx-it k-${esc(k)}"><i class="fx-it-glow"></i><div class="fx-it-ic">${ic}</div>`
      + (val ? `<b class="fx-it-v" data-v="${+it.amount || 0}">${esc(val)}</b>` : '')
      + (it.label ? `<small>${esc(it.label)}</small>` : '') + '</div>';
  }
  async function showReward(o) {
    const items = Array.isArray(o.items) ? o.items.slice(0, 6) : [];
    const ribbon = o.ribbon || o.title || '奖励';
    const title = o.ribbon && o.title ? o.title : '';
    if (R()) {
      const el = h('fx-card-r', `<b>${esc(ribbon)}</b> ${items.map((it) => esc(it.label || (it.amount != null ? (it.kind === 'cash' ? money(+it.amount) : '+' + it.amount) : ''))).join(' · ')}`);
      el.style.setProperty('--tc', '#e59a00');
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1600 }).then(() => el.remove());
      return;
    }
    const prevFocus = document.activeElement;
    const box = document.createElement('div');
    box.className = 'fx-rw';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    const id = 'fxrw' + Math.random().toString(36).slice(2, 7);
    box.setAttribute('aria-labelledby', id);
    const auto = +o.auto > 0 ? +o.auto : 0;
    box.innerHTML = '<i class="fx-dim"></i><i class="fx-rays fx-rw-rays"></i><div class="fx-rw-box">'
      + `<div class="fx-rib"><span id="${id}" class="${disp(ribbon, 'ZB Logo')}">${esc(ribbon)}</span></div>`
      + (title ? `<div class="fx-rw-title${disp(title)}">${esc(title)}</div>` : '')
      + `<div class="fx-rw-items n${items.length}">${items.map(itemHTML).join('')}</div>`
      + `<button type="button" class="fx-rw-btn${disp(o.button || '收取')}"><span>${esc(o.button || '收取')}</span>${auto ? '<i class="fx-rw-auto"></i>' : ''}</button>`
      + '</div>';
    document.body.appendChild(box);
    const dim = box.querySelector('.fx-dim'), rays = box.querySelector('.fx-rw-rays'), rib = box.querySelector('.fx-rib'), ttl = box.querySelector('.fx-rw-title');
    const its = [...box.querySelectorAll('.fx-it')], btn = box.querySelector('.fx-rw-btn');
    btn.style.opacity = '0';
    let collected = false, collect;
    const got = new Promise((r) => { collect = () => { if (!collected) { collected = true; r(); } }; });
    btn.addEventListener('click', collect);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); collect(); }
      if (e.key === 'Tab') { e.preventDefault(); btn.focus(); }
    });
    try { btn.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    // intro
    anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: D(260), easing: 'ease-out' });
    sfx('whoosh');
    anim(rays, [{ opacity: 0, transform: 'scale(.3) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(30deg)', offset: 0.15 }, { opacity: 1, transform: 'scale(1) rotate(200deg)' }], { duration: 9000, easing: 'linear' });
    await anim(rib, [{ transform: 'translateY(-50vh) scale(.8)', opacity: 0 }, { transform: 'translateY(10px) scale(1.06,.94)', opacity: 1, offset: 0.65 }, { transform: 'translateY(-4px) scale(.98,1.03)', offset: 0.85 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: D(520), easing: ease.out });
    sfx('fanfare');
    if (ttl) anim(ttl, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: D(320), easing: ease.out });
    // fireworks on the sides while the screen is up
    let fwOn = true;
    (async () => {
      let k = 0;
      while (fwOn && k < 5 && box.isConnected) {
        burst(k % 2 ? innerWidth * rnd(0.78, 0.9) : innerWidth * rnd(0.1, 0.22), innerHeight * rnd(0.14, 0.3), PARTY[k % PARTY.length], PARTY[(k + 2) % PARTY.length]);
        k++;
        await wait(D(rnd(480, 760)));
      }
    })();
    // items pop in one by one, each with sparkles and a rising note
    for (let k = 0; k < its.length; k++) {
      const it = its[k];
      await wait(D(k ? 170 : 60));
      sfx('pop'); sfx('coin', k * 3);
      anim(it, [{ transform: 'translateY(30px) scale(0) rotate(-12deg)', opacity: 0 }, { transform: 'translateY(-8px) scale(1.18) rotate(4deg)', opacity: 1, offset: 0.6 }, { transform: 'translateY(2px) scale(.96) rotate(-1deg)', offset: 0.82 }, { transform: 'translateY(0) scale(1) rotate(0deg)', opacity: 1 }], { duration: D(460), easing: ease.out });
      anim(it.querySelector('.fx-it-glow'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.2)', offset: 0.4 }, { opacity: 0.7, transform: 'scale(1)' }], { duration: D(600), easing: ease.out });
      const r = it.getBoundingClientRect();
      setTimeout(() => sparkles(r.left + r.width / 2, r.top + r.height * 0.4, 8, r.width * 0.7, ['#fff6c2', '#ffffff', '#ffc928']), D(200));
      const v = it.querySelector('.fx-it-v');
      if (v && it.classList.contains('k-cash')) countTo(v, 0, +v.dataset.v, { ms: 600 });
    }
    await wait(D(160));
    anim(btn, [{ transform: 'translateY(24px) scale(.5)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.1)', opacity: 1, offset: 0.65 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: D(380), easing: ease.out }).then(() => { btn.style.opacity = ''; btn.classList.add('fx-breathe'); });
    let autoT = null;
    if (auto) {
      anim(btn.querySelector('.fx-rw-auto'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: auto, easing: 'linear' });
      autoT = setTimeout(collect, auto);
    }
    await got;
    clearTimeout(autoT);
    fwOn = false;
    btn.classList.remove('fx-breathe');
    btn.disabled = true;
    sfx('cash');
    anim(btn, [{ transform: 'scale(1)' }, { transform: 'scale(.88)', offset: 0.35 }, { transform: 'scale(1.05)', offset: 0.7 }, { transform: 'scale(1)', opacity: 0 }], { duration: D(300), easing: ease.out });
    // items fly to the HUD; cash items also shed a stream of bills
    const dst = pt(o.to), toEl = o.to && o.to.getBoundingClientRect ? o.to : null;
    const flights = its.map((it, k) => {
      const r = it.getBoundingClientRect();
      const dx = dst.x - (r.left + r.width / 2), dy = dst.y - (r.top + r.height / 2);
      if (it.classList.contains('k-cash')) cashBurst({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, o.to || dst, { count: 8, amount: +(it.querySelector('.fx-it-v') || {}).dataset?.v || 100 });
      return anim(it, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(0,-18px) scale(1.1)', opacity: 1, offset: 0.25 }, { transform: `translate(${dx}px,${dy}px) scale(.18) rotate(${k % 2 ? 20 : -20}deg)`, opacity: 0.4 }], { duration: D(560), delay: D(k * 90 + 100), easing: ease.in }).then(() => {
        if (toEl) pulse(toEl, 1.14);
        sfx('coin', 8 + k * 2);
      });
    });
    anim(rib, [{ opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], { duration: D(300), easing: ease.in });
    if (ttl) anim(ttl, [{ opacity: 1 }, { opacity: 0 }], { duration: D(200) });
    // the backdrop clears while the prizes are in the air, so nothing empty lingers (R34)
    box.style.pointerEvents = 'none';
    const flyEnd = D((its.length - 1) * 90 + 100 + 560);
    anim(dim, [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: flyEnd, easing: 'ease-in' });
    anim(rays, [{ opacity: 1 }, { opacity: 0 }], { duration: Math.max(D(260), flyEnd * 0.6), composite: 'replace' });
    await Promise.all(flights);
    box.remove();
    try { if (prevFocus && prevFocus.focus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ok */ }
  }


  /* ------------------------------------------------------------------ toast: someone else's reward, non-modal */
  const toastQ = [];
  let toastLive = 0;
  function toastBox() {
    let b = LT().querySelector('.fx-toasts');
    if (!b) { b = document.createElement('div'); b.className = 'fx-toasts'; LT().appendChild(b); }
    return b;
  }
  function toast(o) {
    o = o || {};
    if (R()) { showToast(o).catch(() => {}); return done(); }
    return new Promise((res) => { toastQ.push([o, res]); pumpToasts(); });
  }
  function pumpToasts() {
    while (toastLive < 2 && toastQ.length) {
      const [o, res] = toastQ.shift();
      toastLive++;
      showToast(o).catch(() => {}).then(() => { toastLive--; res(); pumpToasts(); });
    }
  }
  function miniItem(it) {
    const k = it.kind || 'cash';
    const ic = k === 'html' ? (it.html || '') : (ICON[k] || ICON.cash);
    let val = it.label || '';
    if (it.amount != null && it.amount !== '') val = k === 'cash' ? money(+it.amount) : (k === 'energy' ? '+' : '×') + (+it.amount | 0);
    return `<span class="fx-ti k-${esc(k)}"><i>${ic}</i>${val ? `<b>${esc(val)}</b>` : ''}</span>`;
  }
  async function showToast(o) {
    const who = o.who || {}, name = typeof who === 'string' ? who : who.name || '';
    const color = (typeof who === 'object' && who.color) || 'var(--yellow)';
    const tone = TONES[o.tone] ? o.tone : 'gold';
    const items = Array.isArray(o.items) ? o.items.slice(0, 4) : [];
    const el = document.createElement('div');
    el.className = 'fx-toast b-' + tone;
    el.style.setProperty('--wc', color);
    el.innerHTML = (name ? `<span class="fx-tw"><i></i><b class="${disp(name)}">${esc(name)}</b></span>` : '')
      + `<span class="fx-tt${disp(o.title || '')}">${esc(o.title || '')}</span>`
      + (items.length ? `<span class="fx-tis">${items.map(miniItem).join('')}</span>` : '');
    toastBox().appendChild(el);
    if (R()) {
      await anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1400 });
      el.remove();
      return;
    }
    const inMs = D(260), hold = D(860), outMs = D(240);
    sfx('pop');
    await anim(el, [{ transform: 'translateY(-130%) scale(.9)', opacity: 0 }, { transform: 'translateY(6%) scale(1.02)', opacity: 1, offset: 0.7 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: inMs, easing: ease.out });
    el.querySelectorAll('.fx-ti').forEach((n, k) => anim(n, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: D(260), delay: D(k * 70), easing: ease.out, fill: 'backwards' }));
    if (items.some((it) => (it.kind || 'cash') === 'cash')) setTimeout(() => sfx('coin', 6), D(80));
    await wait(hold);
    await anim(el, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-60%) scale(.96)', opacity: 0 }], { duration: outMs, easing: ease.in });
    el.remove();
  }

  /* ------------------------------------------------------------------ versus: the duel opens with a face-off */
  function badgeHTML(side) {
    side = side || {};
    return `<div class="fx-vb" style="--vc:${esc(side.color || 'var(--yellow)')}"><div class="fx-vb-c">${side.html || ''}</div><b class="${disp(side.name || '')}">${esc(side.name || '')}</b></div>`;
  }
  function versus(o) {
    o = o || {};
    const el = h('fx-vs', null, LT());
    el.innerHTML = `<i class="fx-vs-p l" style="--vc:${esc((o.left || {}).color || 'var(--p0)')}"></i><i class="fx-vs-p r" style="--vc:${esc((o.right || {}).color || 'var(--p1)')}"></i>`
      + '<i class="fx-streak"></i>'.repeat(6)
      + `<div class="fx-vs-row"><div class="fx-vs-side l">${badgeHTML(o.left)}</div><div class="fx-vs-x"><span class="fx-bn-s">VS</span><span class="fx-bn-f">VS</span></div><div class="fx-vs-side r">${badgeHTML(o.right)}</div></div>`
      + (o.sub ? `<div class="fx-vs-sub${disp(o.sub)}">${esc(o.sub)}</div>` : '');
    const q = (c) => el.querySelector(c);
    if (R()) { anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1400 }).then(() => el.remove()); return done(); }
    const total = D(1800);
    sfx('whoosh');
    anim(q('.fx-vs-p.l'), [{ transform: 'translateX(-105%) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)', offset: 0.18, easing: 'ease-in-out' }, { transform: 'translateX(0) skewX(-12deg)', offset: 0.84, easing: ease.in }, { transform: 'translateX(-105%) skewX(-12deg)' }], { duration: total, easing: 'linear' });
    anim(q('.fx-vs-p.r'), [{ transform: 'translateX(105%) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)', offset: 0.18, easing: 'ease-in-out' }, { transform: 'translateX(0) skewX(-12deg)', offset: 0.84, easing: ease.in }, { transform: 'translateX(105%) skewX(-12deg)' }], { duration: total, easing: 'linear' });
    const sideIn = (sel, dir) => anim(q(sel), [{ transform: `translateX(${dir * 70}vw) scale(.8)`, opacity: 0 }, { transform: `translateX(${dir * 70}vw) scale(.8)`, opacity: 0, offset: 0.08, easing: 'cubic-bezier(.2,.9,.3,1.15)' }, { transform: `translateX(${-dir * 3}vw) scale(1.06)`, opacity: 1, offset: 0.28, easing: 'ease-out' }, { transform: 'translateX(0) scale(1)', opacity: 1, offset: 0.36 }, { transform: 'translateX(0) scale(1)', opacity: 1, offset: 0.84, easing: ease.in }, { transform: `translateX(${dir * 70}vw) scale(.9)`, opacity: 0 }], { duration: total, easing: 'linear' });
    sideIn('.fx-vs-side.l', -1); sideIn('.fx-vs-side.r', 1);
    anim(q('.fx-vs-x'), [{ transform: 'scale(4) rotate(-20deg)', opacity: 0 }, { transform: 'scale(4) rotate(-20deg)', opacity: 0, offset: 0.3, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'scale(.85) rotate(-6deg)', opacity: 1, offset: 0.4, easing: 'ease-out' }, { transform: 'scale(1.08) rotate(-9deg)', offset: 0.46 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1, offset: 0.52 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1, offset: 0.84 }, { transform: 'scale(1.6) rotate(-8deg)', opacity: 0 }], { duration: total, easing: 'linear' });
    if (o.sub) anim(q('.fx-vs-sub'), [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'translateY(16px)', opacity: 0, offset: 0.45 }, { transform: 'translateY(0)', opacity: 1, offset: 0.58, easing: 'ease-out' }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], { duration: total, easing: 'linear' });
    el.querySelectorAll('.fx-streak').forEach((st, k) => {
      const w = rnd(80, 220); st.style.top = rnd(25, 75) + '%'; st.style.width = w + 'px';
      anim(st, [{ transform: `translateX(-${w + 40}px)`, opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { transform: `translateX(${innerWidth + 40}px)`, opacity: 0 }], { duration: D(rnd(380, 560)), delay: total * 0.4 + D(k * 50), easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'none' });
    });
    setTimeout(() => {
      sfx('boom'); shake(2);
      const c = q('.fx-vs-x').getBoundingClientRect();
      sparkles(c.left + c.width / 2, c.top + c.height / 2, 14, Math.min(innerWidth * 0.3, 160), ['#fff6c2', '#ffffff', '#ffc928']);
    }, total * 0.4);
    return wait(total).then(() => el.remove());
  }

  /* ------------------------------------------------------------------ tally: the end-of-game settle */
  function tally(o) {
    o = o || {};
    const L0 = o.left || {}, R0 = o.right || {};
    const a = +L0.amount || 0, b = +R0.amount || 0;
    const margin = o.margin != null ? Math.abs(+o.margin || 0) : Math.abs(a - b);
    // `winner` ('left' | 'right' | null = tie) beats the amounts: a monopoly can be won with less worth
    const hasW = Object.prototype.hasOwnProperty.call(o, 'winner') && o.winner !== undefined;
    const winSide = hasW ? (o.winner === 'left' ? 'l' : o.winner === 'right' ? 'r' : '') : a === b ? '' : a > b ? 'l' : 'r';
    const big = Math.max(Math.abs(a), Math.abs(b));
    const word = !winSide ? '平局' : margin < Math.max(300, big * 0.08) ? '险胜' : '大胜';
    // `stamp` is the whole stamp text when given (e.g. '垄断', '险胜 $600')
    const stampText = o.stamp != null && o.stamp !== '' ? String(o.stamp) : !winSide ? word : `${word} ${money(margin)}`;
    const col = (side, cls) => `<div class="fx-tc ${cls}${winSide === cls ? ' win' : ''}" style="--vc:${esc(side.color || 'var(--yellow)')}"><span class="fx-tc-n"><i></i><b class="${disp(side.name || '')}">${esc(side.name || '')}</b></span><b class="fx-tc-v">$0</b></div>`;
    const el = h('fx-tally', null, LT());
    el.innerHTML = '<i class="fx-dim"></i><div class="fx-tl-card">'
      + `<div class="fx-tl-t${disp(o.title || '终局结算')}">${esc(o.title || '终局结算')}</div>`
      + `<div class="fx-tl-row">${col(L0, 'l')}<i class="fx-tl-sep"></i>${col(R0, 'r')}</div>`
      + `<div class="fx-stamp${disp(stampText)}">${esc(stampText)}</div></div>`;
    const q = (c) => el.querySelector(c);
    const vl = q('.fx-tc.l .fx-tc-v'), vr = q('.fx-tc.r .fx-tc-v');
    if (R()) {
      vl.textContent = money(a); vr.textContent = money(b);
      anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 1600 }).then(() => el.remove());
      return done();
    }
    el.style.pointerEvents = 'auto'; // nothing underneath can be clicked while it plays
    const total = D(1600), timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    anim(q('.fx-dim'), [{ opacity: 0 }, { opacity: 0.8, offset: 0.12 }, { opacity: 0.8, offset: 0.86 }, { opacity: 0 }], { duration: total, easing: 'linear' });
    anim(q('.fx-tl-card'), [{ transform: 'translateY(30px) scale(.85)', opacity: 0, easing: ease.out }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.15 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.86, easing: ease.in }, { transform: 'translateY(-20px) scale(.96)', opacity: 0 }], { duration: total, easing: 'linear' });
    later(() => {
      // both worths roll up together, coins ticking higher as they climb
      countTo(vl, 0, a, { ms: 620 }); countTo(vr, 0, b, { ms: 620 });
      let k = 0; const tk = setInterval(() => { sfx('coin', k++); if (k > 8 || !el.isConnected) clearInterval(tk); }, D(70));
    }, total * 0.12);
    later(() => {
      const w = winSide && q('.fx-tc.' + winSide);
      if (w) { anim(w, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'scale(1.06)' }], { duration: D(300), easing: ease.out }); }
      anim(q('.fx-stamp'), [{ transform: 'rotate(-12deg) scale(3)', opacity: 0 }, { transform: 'rotate(-12deg) scale(.88)', opacity: 1, offset: 0.55, easing: 'ease-out' }, { transform: 'rotate(-12deg) scale(1.06)', offset: 0.78 }, { transform: 'rotate(-12deg) scale(1)', opacity: 1 }], { duration: D(320), easing: 'cubic-bezier(.5,0,.9,.5)' });
      setTimeout(() => { sfx('boom'); shake(1); }, D(170));
      if (w) { const r = w.getBoundingClientRect(); setTimeout(() => sparkles(r.left + r.width / 2, r.top + r.height / 2, 12, r.width * 0.7, ['#fff6c2', '#ffffff', '#ffc928']), D(180)); }
    }, total * 0.55);
    // a tap skips to the end: final numbers, then a quick fade
    return new Promise((res) => {
      let over = false;
      const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); el.remove(); res(); };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (over) return;
        timers.forEach(clearTimeout);
        try { el.getAnimations({ subtree: true }).forEach((x) => x.cancel()); } catch (err) { /* ok */ }
        countTo(vl, a, a); countTo(vr, b, b);
        anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: D(160) }).then(end);
      });
      setTimeout(end, total);
    });
  }

  /* ------------------------------------------------------------------ countdown ring around a button */
  function ring(el, ms) {
    const nil = { set() {}, stop() {} };
    if (!el || !el.getBoundingClientRect) return nil;
    const wrap = h('fx-cd');
    wrap.innerHTML = '<svg viewBox="0 0 100 100"><circle class="fx-cd-bg" cx="50" cy="50" r="46"/><circle class="fx-cd-fg" cx="50" cy="50" r="46" pathLength="100"/></svg>';
    const fg = wrap.querySelector('.fx-cd-fg');
    let frac = 1, manual = false, stopped = false, lastSec = null, raf = 0, lastPos = 0;
    const t0 = performance.now();
    const place = () => {
      const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) + 14;
      wrap.style.transform = tr(r.left + r.width / 2 - d / 2, r.top + r.height / 2 - d / 2);
      wrap.style.width = wrap.style.height = d + 'px';
      wrap.style.display = r.width || r.height ? '' : 'none';
    };
    const paint = () => {
      fg.style.strokeDashoffset = String(100 - frac * 100);
      const c = frac > 0.5 ? '#1d8a4b' : frac > 0.22 ? '#e5a400' : '#c43c2e';
      fg.style.stroke = c;
      wrap.classList.toggle('fx-cd-hot', frac <= 0.22);
    };
    const loop = (now) => {
      if (stopped) return;
      if (now - lastPos > 200) { lastPos = now; place(); }
      if (!manual && ms > 0) {
        frac = clamp(1 - (now - t0) / ms, 0, 1);
        const sec = Math.ceil((frac * ms) / 1000);
        if (sec !== lastSec) { if (lastSec !== null && sec <= 5 && sec > 0) { if (!recent('tick')) sfx('alarm'); if (!R()) anim(wrap, [{ transform: wrap.style.transform + ' scale(1)' }, { transform: wrap.style.transform + ' scale(1.08)' }, { transform: wrap.style.transform + ' scale(1)' }], { duration: 260, fill: 'none' }); } lastSec = sec; }
      }
      paint();
      raf = requestAnimationFrame(loop);
    };
    place(); paint();
    raf = requestAnimationFrame(loop);
    return {
      set(f) {
        manual = true;
        const nf = clamp(+f || 0, 0, 1);
        if (Math.floor(nf * 25) !== Math.floor(frac * 25) && nf <= 0.2 && nf < frac) sfx('alarm');
        frac = nf; paint();
      },
      stop() { if (stopped) return; stopped = true; cancelAnimationFrame(raf); wrap.remove(); },
    };
  }

  /* ------------------------------------------------------------------ settings */
  function setMuted(b) {
    mutedFlag = !!b;
    if (master && ac) try { master.gain.setTargetAtTime(mutedFlag ? 0 : VOL, ac.currentTime, 0.02); } catch (e) { /* ok */ }
  }

  /* ------------------------------------------------------------------ public API, every call guarded */
  const guard = (fn, fallback) => function () {
    try {
      const r = fn.apply(null, arguments);
      return r && typeof r.then === 'function' ? r.then(() => undefined, () => undefined) : r;
    } catch (e) {
      try { console.warn('FX:', e); } catch (_) { /* ok */ }
      return fallback ? fallback() : done();
    }
  };
  const api = {
    setFast: guard((b) => { fast = !!b; }, () => undefined),
    setReduced: guard((b) => { reducedFlag = !!b; }, () => undefined),
    setMuted: guard(setMuted, () => undefined),
    muted: () => mutedFlag,
    fast: () => fast,
    reduced: () => R(),
    bigNumber: guard(bigNumber),
    cashBurst: guard(cashBurst),
    countTo: guard(countTo, () => done()),
    reward: guard(reward),
    banner: guard(banner),
    cardReveal: guard(cardReveal),
    shieldReveal: guard(shieldReveal),
    toast: guard(toast),
    versus: guard(versus),
    tally: guard(tally),
    impact: guard(impact),
    fireworks: guard(fireworks),
    shake: guard(shake),
    flash: guard(flash),
    pulse: guard(pulse),
    ring: guard(ring, () => ({ set() {}, stop() {} })),
    sfx: guard((n, a) => { sfx(n, a); }, () => undefined),
    money,
  };

  /* ------------------------------------------------------------------ ?fxdemo: a panel to review every effect */
  function demo() {
    const css = document.createElement('style');
    css.textContent = '.fx-demo{position:fixed;right:8px;bottom:8px;z-index:2000;max-width:min(360px,calc(100vw - 16px));max-height:46vh;overflow:auto;background:rgba(20,22,26,.92);color:#fff;border-radius:12px;padding:8px;font:12px/1.3 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)}'
      + '.fx-demo h4{margin:6px 2px 4px;font-size:11px;color:#ffc928;letter-spacing:.06em}.fx-demo button{margin:2px;padding:5px 8px;border:0;border-radius:7px;background:#3a414a;color:#fff;font:12px system-ui}.fx-demo button.on{background:#ffc928;color:#14161a}'
      + '.fx-demo .ctr{display:inline-block;min-width:70px;padding:3px 6px;border-radius:6px;background:#fff;color:#14161a;font:700 15px var(--f-num)}.fx-demo.min>*:not(.fx-demo-t){display:none}';
    document.head.appendChild(css);
    const p = document.createElement('div');
    p.className = 'fx-demo';
    document.body.appendChild(p);
    const chip = (k) => document.querySelectorAll('.chip')[k] || { x: 60 + k * 120, y: 40 };
    const ctr = document.createElement('span');
    ctr.className = 'ctr'; ctr.textContent = '$1,500';
    let ctrV = 1500;
    const goBtn = () => document.querySelector('.fx-demo .go') || p;
    let ringH = null;
    const groups = [
      ['settings', [
        ['fast', (b) => { api.setFast(!api.fast()); b.classList.toggle('on', api.fast()); }],
        ['reduced', (b) => { reducedFlag = !reducedFlag; b.classList.toggle('on', reducedFlag); }],
        ['muted', (b) => { api.setMuted(!api.muted()); b.classList.toggle('on', api.muted()); }],
        ['hide', () => p.classList.toggle('min')],
      ]],
      ['bigNumber', [
        ['+$60 s', () => api.bigNumber(60, { at: chip(0), label: '工资' })],
        ['+$240 m', () => api.bigNumber(240, { label: '机会卡' })],
        ['-$180 toll x2', () => api.bigNumber(-180, { tone: 'loss', mult: 2, label: '过路费' })],
        ['+$650 l x3', () => api.bigNumber(650, { mult: 3, label: '过路费' })],
        ['$2,400 xl gold', () => api.bigNumber(2400, { tone: 'gold', label: '旅行基金', size: 'xl' })],
        ['-$1,200 xl', () => api.bigNumber(-1200, { tone: 'loss', label: '地标过路费', size: 'xl', mult: 5 })],
      ]],
      ['cashBurst / countTo', [
        ['gain → chip0', () => { const to = chip(0); api.bigNumber(300, { label: '经过起点' }); return api.cashBurst({ x: innerWidth / 2, y: innerHeight / 2 }, to, { amount: 300 }); }],
        ['loss chip1 → mid', () => api.cashBurst(chip(1), { x: innerWidth / 2, y: innerHeight * 0.55 }, { tone: 'loss', amount: 500 })],
        ['toll chip0 → chip2', () => api.cashBurst(chip(0), chip(2), { amount: 900, count: 16 })],
        ['countTo +800', () => { const v = ctrV; ctrV += 800; return api.countTo(ctr, v, ctrV); }],
        ['countTo -350', () => { const v = ctrV; ctrV -= 350; return api.countTo(ctr, v, ctrV); }],
      ]],
      ['reward', [
        ['bounty (human)', () => api.reward({ ribbon: '悬赏完成', title: '收一次过路费', items: [{ kind: 'cash', amount: 150, label: '奖金' }, { kind: 'energy', amount: 2, label: '能量' }], to: chip(0) })],
        ['big (4 items)', () => api.reward({ ribbon: '大奖!', title: '旅行基金到手', items: [{ kind: 'cash', amount: 1250, label: '旅行基金' }, { kind: 'energy', amount: 3, label: '能量' }, { kind: 'shield', amount: 1, label: '防护罩' }, { kind: 'trophy', label: '成就' }], to: chip(0) })],
        ['AI auto 1.8s', () => api.reward({ ribbon: '悬赏完成', title: '电脑 · 经过起点', items: [{ kind: 'cash', amount: 120, label: '奖金' }, { kind: 'energy', amount: 1 }], auto: 1800, to: chip(1) })],
        ['card item', () => api.reward({ ribbon: '新卡片', items: [{ kind: 'card', label: '免费升级' }], button: '好的', to: chip(0) })],
      ]],
      ['round 2', [
        ['toast AI', () => api.toast({ title: '完成悬赏 · 收一次过路费', items: [{ kind: 'cash', amount: 150 }, { kind: 'energy', amount: 2 }], who: { name: '小蓝', color: 'var(--p1)' } })],
        ['toast ×3', () => { api.toast({ title: '领走旅行基金', items: [{ kind: 'cash', amount: 1250 }], who: { name: '电脑', color: 'var(--p1)' }, tone: 'gold' }); api.toast({ title: '新防护罩', items: [{ kind: 'shield', amount: 1 }], who: { name: '小绿', color: 'var(--p2)' }, tone: 'blue' }); return api.toast({ title: '能量 +3', items: [{ kind: 'energy', amount: 3 }], who: { name: '小红', color: 'var(--p0)' } }); }],
        ['versus', () => api.versus({ left: { name: '小红', color: 'var(--p0)', html: (document.querySelector('.chip .badge') || {}).outerHTML || '' }, right: { name: '电脑', color: 'var(--p1)', html: (document.querySelectorAll('.chip .badge')[1] || {}).outerHTML || '' }, sub: '30 回合 · 约 20 分钟' })],
        ['tally close', () => api.tally({ left: { name: '小红', color: 'var(--p0)', amount: 8460 }, right: { name: '电脑', color: 'var(--p1)', amount: 8400 }, margin: 60 })],
        ['tally big', () => api.tally({ left: { name: '小红', color: 'var(--p0)', amount: 3120 }, right: { name: '电脑', color: 'var(--p1)', amount: 11440 }, margin: 8320, title: '30 回合结束' })],
        ['最后一掷! pulse', () => api.banner('最后一掷!', { tone: 'red', pulse: true, sub: '这是你的最后一次机会' })],
        ['赛点! pulse', () => api.banner('赛点!', { tone: 'purple', pulse: true, sub: '再拿下旧金山就垄断获胜', ms: 2200 })],
        ['banner over reward', () => { api.reward({ ribbon: '悬赏完成', items: [{ kind: 'cash', amount: 120 }], auto: 1500, to: chip(1) }); setTimeout(() => api.banner('决胜时刻', { tone: 'red', sub: '最后 3 回合' }), 900); }],
        ['tok anchor', () => { const t = document.querySelector('.tok'); return Promise.all([api.bigNumber(-50, { at: t, label: '过路费' }), api.cashBurst(t, chip(1), { tone: 'loss', amount: 50 })]); }],
      ]],
      ['banner', [
        ['x3 倍率! gold', () => api.banner('x3 倍率!', { tone: 'gold', sub: '这一步的收支都翻三倍' })],
        ['对子! blue', () => api.banner('对子!', { tone: 'blue', sub: '再掷一次' })],
        ['决胜时刻 red', () => api.banner('决胜时刻', { tone: 'red', sub: '最后 3 回合 · 过路费翻倍', ms: 2200 })],
        ['拆迁! purple', () => api.banner('拆迁!', { tone: 'purple' })],
      ]],
      ['cards & shield', [
        ['chance +$200', () => api.cardReveal({ tab: '机会', title: '中了州彩票', text: '幸运女神眷顾，领取奖金。', amount: 200, tone: 'chance' })],
        ['fate -$150 x3', () => api.cardReveal({ tab: '命运', title: '超速罚单', text: '在 66 号公路上开太快了。', amount: -150, mult: 3, tone: 'fate' })],
        ['fun card', () => api.cardReveal({ tab: '机会', title: '拆迁队', text: '选一座对手的城市降一级。', tone: 'fun' })],
        ['shield ×2', () => api.shieldReveal({ count: 2, to: chip(0) })],
      ]],
      ['impact & misc', [
        ['raid', () => api.impact(document.querySelector('.board .top, .board > *:nth-child(9)') || { x: innerWidth / 2, y: innerHeight * 0.33 }, { kind: 'raid' })],
        ['build', () => api.impact({ x: innerWidth / 2, y: innerHeight * 0.33 }, { kind: 'build' })],
        ['land', () => api.impact({ x: innerWidth / 2, y: innerHeight * 0.33 }, { kind: 'land' })],
        ['fireworks ×3', () => api.fireworks(innerWidth / 2, innerHeight * 0.3, 3)],
        ['shake 1', () => api.shake(1)], ['shake 3', () => api.shake(3)],
        ['flash', () => api.flash('#fff')], ['pulse chip0', () => api.pulse(chip(0))],
        ['ring 8s', () => { if (ringH) ringH.stop(); ringH = api.ring(goBtn(), 8000); setTimeout(() => ringH && ringH.stop(), 8600); }],
      ]],
      ['sfx', ['coin', 'coins', 'cash', 'whoosh', 'pop', 'tick', 'win', 'lose', 'fanfare', 'boom', 'shield', 'card', 'dice', 'step', 'alarm', 'bonus', 'heart'].map((n) => [n, () => api.sfx(n)])],
    ];
    const t = document.createElement('div');
    t.className = 'fx-demo-t';
    t.innerHTML = '<b style="color:#ffc928">FX demo</b> ';
    const go = document.createElement('button');
    go.className = 'go'; go.textContent = 'GO'; go.style.cssText = 'width:46px;height:46px;border-radius:50%;background:#ffc928;color:#14161a;font-weight:900';
    t.appendChild(go); t.appendChild(document.createTextNode(' ')); t.appendChild(ctr);
    p.appendChild(t);
    for (const [g, list] of groups) {
      const hd = document.createElement('h4'); hd.textContent = g; p.appendChild(hd);
      for (const [label, fn] of list) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.fx = label;
        b.addEventListener('click', () => { try { fn(b); } catch (e) { console.error(e); } });
        p.appendChild(b);
      }
    }
    api._demo = groups;
  }
  try {
    if (/[?&]fxdemo\b/.test(location.search)) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demo); else setTimeout(demo, 0);
    }
  } catch (e) { /* ok */ }

  return api;
})();
