/* Everything that is heard and not seen: the street behind the door, the house by itself, and how each man knocks and walks.
   Real recordings only (audio/world.py cuts them, docs/مصادر الأصوات.md says where each comes from).
   Nothing here knows who is دخيل: a man's knock and his step hang on his name alone, and the street is chosen before anybody is looked at. */
window.EAR = (function () {
  var E = window.ENG, out = null, door = null, wind = null, menu = null, near = 0, live = {}, kept = {}, order = [], day = 1, night = false, wait = { pipe: 60, wood: 25, walk: 40, turn: 20, gust: 18, hum: 5, menu: 7 }, hum = 0, humTo = 0, acc = 0, played = [];
  function any(a) { return a[Math.random() * a.length | 0]; }
  function mix(a, b) { return a + (b - a) * Math.random(); }

  /* ---- the street. f: the file. d: on which days. k: 0 common, 1 rare, 2 once in a game. s: sort, two of a sort never follow each other.
     v: how loud, lp: how far (the lower the further), go: from which side to which, cut: may break off */
  var STREET = [
    { f: 'o-car', d: [1, 2], k: 0, s: 'car', v: [.40, .61], lp: [1300, 2600], go: 1 }, { f: 'o-city', d: [1], k: 0, s: 'city', v: [.29, .43], lp: [900, 1500] },
    { f: 'o-crick', d: [1, 2], k: 0, s: 'bug', v: [.32, .50], lp: [5000, 8000] }, { f: 'o-crick2', d: [3], k: 1, s: 'bug', v: [.36, .50], lp: [5000, 8000] },
    { f: 'o-dog', d: [1, 2, 3], k: 0, s: 'dog', v: [.32, .58], lp: [1000, 2200] }, { f: 'o-dogcut', d: [3, 4], k: 1, s: 'dog', v: [.50, .72], lp: [1800, 3000] }, { f: 'o-doglie', d: [4], k: 2, s: 'dog', v: [.72, .90], lp: [2600, 3400], pan: .1 },
    { f: 'o-cdoor', d: [1, 2, 3], k: 0, s: 'cardoor', v: [.40, .61], lp: [1200, 2400] }, { f: 'o-copen', d: [3, 4], k: 1, s: 'cardoor', v: [.43, .61], lp: [1500, 2600] }, { f: 'o-horn', d: [2, 3], k: 1, s: 'car', v: [.25, .40], lp: [700, 1200] },
    { f: 'o-bike', d: [2, 4], k: 1, s: 'car', v: [.36, .54], lp: [1000, 2000] }, { f: 'o-truck', d: [2, 3, 5], k: 1, s: 'car', v: [.43, .61], lp: [900, 1600], go: 1 }, { f: 'o-skid', d: [3, 5], k: 1, s: 'car', v: [.29, .43], lp: [900, 1500] },
    { f: 'o-train', d: [1, 2, 4], k: 1, s: 'train', v: [.25, .40], lp: [600, 1000], go: 1 }, { f: 'o-late', d: [6], k: 2, s: 'train', v: [.47, .61], lp: [1400, 2000], go: 1 },
    { f: 'o-pops', d: [2, 3, 4], k: 0, s: 'shot', v: [.36, .58], lp: [600, 1100] }, { f: 'o-shot', d: [4, 5], k: 1, s: 'shot', v: [.43, .61], lp: [700, 1100] },
    { f: 'o-radio', d: [2, 3], k: 1, s: 'voice', v: [.25, .40], lp: [1200, 1800] }, { f: 'o-nobody', d: [5], k: 2, s: 'voice', v: [.36, .47], lp: [1500, 2200] },
    { f: 'o-thund', d: [3, 5, 6], k: 1, s: 'sky', v: [.47, .68], lp: [500, 900] }, { f: 'o-grit', d: [3, 4, 5, 6, 7], k: 0, s: 'dust', v: [.40, .61], lp: [4000, 7000] },
    { f: 'o-sheet', d: [3, 4, 5, 6, 7], k: 0, s: 'metal', v: [.32, .54], lp: [1200, 2600] }, { f: 'o-rope', d: [4, 5, 6, 7], k: 0, s: 'metal', v: [.29, .47], lp: [1500, 3000] }, { f: 'o-groan', d: [5, 6, 7], k: 1, s: 'metal', v: [.29, .43], lp: [500, 800] },
    { f: 'o-knock', d: [2, 3, 4, 5], k: 1, s: 'door', v: [.43, .61], lp: [700, 1200] }, { f: 'o-doors', d: [4], k: 2, s: 'door', v: [.72, .90], lp: [1800, 2400], from: -.8, to: -.15 }, { f: 'o-keys', d: [4, 5], k: 1, s: 'door', v: [.36, .54], lp: [2200, 3600] },
    { f: 'o-whist', d: [3], k: 2, s: 'man', v: [.32, .43], lp: [1400, 2000], pan: -.6 }, { f: 'o-whist2', d: [5], k: 2, s: 'man', v: [.32, .43], lp: [1200, 1700], pan: .7 }, { f: 'o-laugh', d: [4], k: 2, s: 'man', v: [.36, .47], lp: [900, 1300], pan: -.35 }, { f: 'o-cough', d: [5], k: 2, s: 'man', v: [.47, .61], lp: [2200, 3000], pan: 0 },
    { f: 'o-steps', d: [3, 4, 5, 6, 7], k: 1, s: 'feet', v: [.43, .65], lp: [1800, 3000] }, { f: 'o-two', d: [6], k: 2, s: 'feet', v: [.54, .68], lp: [2200, 3000], from: -.9, to: .9 }, { f: 'o-sweep', d: [5], k: 2, s: 'feet', v: [.40, .54], lp: [2200, 3200], pan: .3 },
    { f: 'o-nail', d: [5, 7], k: 1, s: 'thing', v: [.22, .32], lp: [1800, 2600] }, { f: 'o-mbox', d: [6], k: 2, s: 'thing', v: [.29, .40], lp: [2400, 3600] }, { f: 'o-tape', d: [4], k: 2, s: 'thing', v: [.36, .47], lp: [3000, 4200], pan: 0 }, { f: 'o-case', d: [2, 3, 4], k: 1, s: 'thing', v: [.43, .61], lp: [1500, 2600] }, { f: 'o-dial', d: [5], k: 2, s: 'thing', v: [.29, .40], lp: [1000, 1500], pan: -.4 },
    { f: 'o-birds', d: [2], k: 2, s: 'sky', v: [.36, .47], lp: [4000, 6000] }, { f: 'o-crack', d: [6, 7], k: 0, s: 'fire', v: [.36, .58], lp: [1600, 3200], pan: -.4 }
  ];
  /* one thing for each look. Nothing comes back within eight looks, two of a sort never follow, and now and then there is only wind */
  function choose(S) {
    var M = S.ear = S.ear || { last: [], once: [], sort: '', none: 0 }, none = S.day === 7 ? .4 : 1 / 6, L, sum = 0;
    if (!M.none && Math.random() < none) { M.none = 1; M.sort = ''; return null; }
    L = STREET.filter(function (q) { return q.d.indexOf(S.day) >= 0 && q.s !== M.sort && M.last.indexOf(q.f) < 0 && M.once.indexOf(q.f) < 0; }); if (!L.length) { M.none = 1; return null; }
    L = L.map(function (q) { var w = q.k === 0 ? 1 : q.k === 1 ? .4 : .3; sum += w; return [q, w]; }); var r = Math.random() * sum, q = L[L.length - 1][0]; for (var i = 0; i < L.length; i++) if ((r -= L[i][1]) <= 0) { q = L[i][0]; break; }
    M.none = 0; M.sort = q.s; M.last.push(q.f); if (M.last.length > 8) M.last.shift(); if (q.k === 2) M.once.push(q.f); return q;
  }

  /* ---- the way out: whatever is outside goes through the wood of the door, and the wood opens as the eye comes near */
  function ready() {
    var A = E.ac(); if (!A) return null; if (out && out.context === A) return A; out = A.createGain(); door = A.createBiquadFilter(); door.type = 'lowpass'; door.frequency.value = 420; out.gain.value = .5; out.connect(door).connect(E.bus('amb')); return A;
  }
  function get(f) { // the street is long: only the last few recordings are kept
    if (kept[f]) return kept[f]; order.push(f); if (order.length > 7) delete kept[order.shift()];
    return kept[f] = SND(f).then(function (b) { return E.ac().decodeAudioData(b); }).catch(function (e) { delete kept[f]; console.warn('snd', f, e); });
  }
  function voice(buf, o) { // o: v, lp, rate, pan, to, at, len, loop, bus
    var A = E.ac(), s = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(), p = A.createStereoPanner(), t = A.currentTime + (o.at || 0), d = buf.duration / (o.rate || 1);
    s.buffer = buf; s.playbackRate.value = o.rate || 1; q.type = 'lowpass'; q.frequency.value = o.lp || 9000; p.pan.value = o.pan || 0; if (o.to !== undefined) { p.pan.setValueAtTime(o.pan, t); p.pan.linearRampToValueAtTime(o.to, t + d); }
    g.gain.value = o.v; s.connect(q).connect(p).connect(g).connect(o.bus || E.bus('fx')); if (o.loop) { s.loop = true; s.start(t, Math.random() * buf.duration); } else { s.start(t); if (o.len) { g.gain.setValueAtTime(o.v, t + o.len); g.gain.linearRampToValueAtTime(.0001, t + o.len + .05); s.stop(t + o.len + .06); } } return { s: s, g: g, q: q, p: p };
  }
  var now = null;
  function event(q, late) {
    if (!q || !ready()) return; var pan = q.pan !== undefined ? q.pan + mix(-.1, .1) : mix(-.8, .8), a = { v: mix(q.v[0], q.v[1]), lp: mix(q.lp[0], q.lp[1]), rate: mix(.95, 1.05), pan: q.from !== undefined ? q.from : q.go ? (pan < 0 ? -.9 : .9) : pan, bus: out, at: late };
    if (q.from !== undefined) a.to = q.to; else if (q.go) a.to = -a.pan; get(q.f).then(function (b) { if (b && E.ac() && out) now = voice(b, a); });
  }
  function look(S) { var q = choose(S); played.push(q ? q.f : 'هوا'); if (now && now.g) { var A = E.ac(); now.g.gain.setTargetAtTime(.0001, A.currentTime, .5); now = null; } event(q, mix(.7, 2.6)); return q ? q.f : null; }

  /* ---- each man's knock: [when, what part of the hand, how hard]. h: knuckles, s: fingertips, m: something of metal, r: the palm rubs, n: a nail */
  var KNOCK = {
    salem: [[0, 'h', 1], [.62, 'h', .95], [1.32, 'h', .5]], rayan: [[0, 's', .8], [.11, 's', .9], [.22, 's', .9], [.33, 's', 1], [.45, 's', 1]], faris: [[0, 'h', .9], [1.55, 'h', .8]], nader: [[0, 'h', .9], [.5, 'h', .9]],
    mazen: [[0, 'h', .9], [.2, 'h', 1], [.4, 'h', 1], [.6, 'h', .9]], tariq: [[0, 'h', .7], [.56, 'h', .6], [.95, 'r', 1]], adel: [[0, 'm', .9], [.42, 'm', 1], [.86, 'm', .9]], yousef: [[0, 'h', 1.1], [.34, 'h', 1.1], [.68, 'h', 1.15]],
    hani: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return [i * .21, 'h', .8]; }), zaki: [[0, 'h', .8], [.18, 'h', .9], [.62, 'h', 1], [1.06, 'h', .8], [1.24, 'h', .9]], idris: [[0, 'n', 1], [.85, 'h', .6]], wael: [[0, 'h', .95]],
    lone: [[0, 's', .5], [.17, 's', .6], [.31, 's', .55], [.5, 's', .7], [.63, 's', .6], [.82, 's', .75]]
  }, RATE = { mazen: .84, yousef: .8, tariq: .92, rayan: 1.12, lone: .8, hani: 1.06, salem: .9 }, PART = { h: ['k-hard0', 'k-hard1', 'k-hard2', 'k-hard3', 'k-hard4'], s: ['k-soft0', 'k-soft1', 'k-soft2'], m: ['k-metal'], r: ['k-rub'], n: ['k-nail'] };
  function part(n, o) { var b = E.sound.has(n); if (b) voice(b, o); }
  function knock(id, v, lp, pan) {
    if (!ready()) return 0; var K = KNOCK[id] || KNOCK.nader, r = RATE[id] || 1, slow = mix(.95, 1.06), was = '', end = 0;
    K.forEach(function (k) { var L = PART[k[1]], n = any(L.length > 1 ? L.filter(function (x) { return x !== was; }) : L); was = n; end = k[0] * slow; part(n, { v: v * k[2] * mix(.88, 1.08), lp: lp, rate: r * mix(.97, 1.03), pan: pan || 0, at: end + mix(0, .012) }); }); return end;
  }
  /* and how he walks. p: on what, r: how light, gap: seconds between steps, drag: his foot is pulled, last: only the last ones are heard */
  var WALK = {
    salem: { p: 'boot', r: .82, gap: [.62, .46], v: 1 }, rayan: { p: 'step', r: 1.16, gap: [.3], v: .9 }, faris: { p: 'step', r: 1, gap: [.5, .5, 1.1], v: .9 }, nader: { p: 'boot', r: 1, gap: [.5], v: .7 }, mazen: { p: 'boot', r: .78, gap: [.56], v: 1.1 }, tariq: { p: 'step', r: .9, gap: [.72], v: .8, drag: 1 },
    adel: { p: 'boot', r: .88, gap: [.72], v: .9 }, yousef: { p: 'boot', r: 1.14, gap: [.52], v: .95 }, hani: { p: 'boot', r: 1.02, gap: [.44], v: .75 }, zaki: { p: 'step', r: 1.1, gap: [.5], v: .5 }, idris: { p: 'step', r: 1.22, gap: [.34], v: .7 }, wael: { p: 'step', r: .95, gap: [.6], v: .95, last: 1 }, lone: { p: 'boot', r: .72, gap: [.95], v: .8 }
  };
  function walk(id, n, v0, v1, lp, pan) { // seconds until he stands
    if (!ready()) return 0; var W = WALK[id] || WALK.nader, t = 0;
    for (var i = 0; i < n; i++) { var k = n > 1 ? i / (n - 1) : 1, v = (v0 + (v1 - v0) * k) * W.v * (W.last ? (i < n - 2 ? .12 : 1) : 1) * mix(.85, 1.1); part(W.p + (Math.random() * 4 | 0), { v: v, lp: lp, rate: W.r * mix(.96, 1.04), pan: pan || 0, at: t }); if (W.drag) part('drag', { v: v * .8, lp: lp, rate: mix(.9, 1.1), pan: pan || 0, at: t + .22 }); t += W.gap[i % W.gap.length] * mix(.96, 1.05); }
    return t;
  }

  /* ---- the house. A thing sounds from where it stands: quieter with distance, duller through a wall */
  function room(x, y) { return x < -1.6 ? 1 : x < 0 ? 2 : y > 4 ? 3 : 0; }
  function place(x, y) { var P = E.P, dx = x - P.x, dz = -y - P.z, d = Math.hypot(dx, dz), same = room(x, y) === room(P.x, -P.z); return { d: d, same: same, v: (same ? 1 : .55) / (1 + Math.pow(d, 1.4) * .22), lp: same ? 6000 : 1100, pan: d < .3 ? 0 : Math.max(-.8, Math.min(.8, (dx * Math.cos(E.P.yaw) - dz * Math.sin(E.P.yaw)) / d * .8)) }; }
  function bed(n, v, o) { // a sound that goes on: its loudness is only steered
    var b = E.sound.has(n), q = live[n], A = E.ac(); if (!b) return; if (!q) { if (v < .002) return; q = live[n] = voice(b, { v: .0001, loop: true, lp: 6000, bus: E.bus('amb') }); } q.g.gain.setTargetAtTime(Math.max(.0001, v), A.currentTime, .5); if (o) { q.q.frequency.setTargetAtTime(o.lp, A.currentTime, .3); q.p.pan.setTargetAtTime(o.pan, A.currentTime, .2); }
  }
  var STORM = [0, .30, .32, .35, .38, .35, .30, .11], HOLES = [[-7.6, 6.3], [2.6, 8.1]], PIPES = [[-1.2, 5.5], [3.4, 8], [-1.5, 1.5]];
  function tick(dt, S, spots) { // S: the game, spots: where each guest rests
    var A = ready(); if (!A) return; day = S.day; night = S.phase === 'night'; Object.keys(wait).forEach(function (k) { wait[k] -= dt; });
    if ((acc += dt) > .15) {
      acc = 0; var a = place(2.4, 4.75), w = HOLES.map(function (q) { return place(q[0], q[1]); }).sort(function (p, q) { return q.v - p.v; })[0], u = place(.6, .05); hum += (humTo - hum) * .04;
      bed('storm', STORM[day] * (night ? .8 : 1) * (1 + near * .5), { lp: 1500 + near * 3800 + (night ? 0 : 900), pan: 0 }); bed('h-fridge', .4 * hum * a.v, a); bed('h-sand', (.12 + .035 * day) * (day === 7 ? .3 : 1) * w.v, w); bed('h-under', .36 * u.v * (day === 7 ? .4 : 1), u); bed('o-fire', day === 6 && near > .05 ? .22 * near : 0, { lp: 2600, pan: -.4 });
      door.frequency.setTargetAtTime(420 + 5600 * near * near, A.currentTime, .12); out.gain.setTargetAtTime(.5 + .5 * near, A.currentTime, .15);
    }
    if (wait.hum < 0) { humTo = humTo ? 0 : 1; wait.hum = humTo ? mix(70, 130) : mix(60, 150); var c = place(2.4, 4.75); part('h-click', { v: .3 * c.v, lp: c.lp, pan: c.pan }); }
    if (E.mode !== 'walk') return; // while somebody talks the house keeps quiet
    if (wait.gust < 0) { wait.gust = mix(24, 60); E.snd('gusts', mix(.12, .2) * (day === 7 ? .4 : 1), mix(.9, 1.1), 2200, 'amb'); }
    if (wait.pipe < 0) { wait.pipe = mix(70, 170) * (night ? .8 : 1.4); hear('h-pipe' + (Math.random() * 3 | 0), any(PIPES), .3); }
    if (wait.wood < 0) { wait.wood = night ? mix(22, 60) : mix(70, 150); var R = room(E.P.x, -E.P.z), W = [[-4.6, 6], [-.8, 3], [2.6, 2], [2.4, 6.4]].filter(function (q) { return room(q[0], q[1]) !== R; }); hear('h-wood' + (Math.random() * 4 | 0), any(W), .5); }
    var L = S.guests.filter(function (g) { var s = spots[g.id]; s = (night ? s.q : s.p).at; return room(s[0], s[1]) !== room(E.P.x, -E.P.z); });
    if (wait.walk < 0) { wait.walk = night ? mix(35, 80) : mix(60, 130); if (L.length) { var g = any(L), s = (night ? spots[g.id].q : spots[g.id].p).at, p = place(s[0], s[1]); walk(g.id, 3 + (Math.random() * 3 | 0), .55 * p.v + .05, .5 * p.v + .04, 1000, p.pan); } }
    if (wait.turn < 0) { wait.turn = mix(18, 45); if (night && S.guests.length) { var h = any(S.guests), z = spots[h.id].q.at; hear('h-turn' + (Math.random() * 2 | 0), z, .4); } }
  }
  function hear(n, at, v) { var p = place(at[0], at[1]); part(n, { v: v * p.v * mix(.8, 1.15), lp: p.lp, pan: p.pan, rate: mix(.94, 1.06) }); }
  /* outside, over the street and the roofs: only the wind, sand and what is left of the town. k: how near the wind is */
  var AIR = { alone: [.30, .05, 0], carried: [.13, .10, 0], innocent: [.24, .16, 0], together: [.09, .03, 0] };
  function outside(dt, kind, k) { if (!ready() || (acc += dt) < .15) return; acc = 0; var a = AIR[kind]; door.frequency.value = 6000; out.gain.value = .9; bed('storm', a[0] * k, { lp: 1500 + 1500 * k, pan: 0 }); bed('h-sand', a[1] * k, { lp: 3000, pan: .2 }); bed('h-under', .10 * k, { lp: 900, pan: 0 }); }
  function lean(k) { near = k; }
  function quiet() { Object.keys(live).forEach(function (k) { try { live[k].s.stop(); } catch (e) {} }); live = {}; if (now) { try { now.s.stop(); } catch (e) {} now = null; } near = 0; hum = humTo = 0; wait.hum = 4; }

  /* ---- the first page: the wind behind the door, and the street of the first days now and then */
  var bag = [];
  function first(dt) { // called while the first page is open
    var A = ready(); if (!A || A.state !== 'running') return; if ((acc += dt) > .3) { acc = 0; bed('storm', .36, { lp: 3600, pan: 0 }); bed('h-under', .2, { lp: 1800, pan: .3 }); door.frequency.value = 2200; out.gain.value = .8; }
    if (wait.menu < 0) { wait.menu = mix(11, 21); if (!bag.length) bag = STREET.filter(function (q) { return q.k < 2 && q.d[0] < 5; }).sort(function () { return Math.random() - .5; }); event(bag.pop(), 0); } wait.menu -= dt;
  }
  return { outside: outside, event: event, look: look, knock: knock, walk: walk, tick: tick, lean: lean, quiet: quiet, first: first, choose: choose, STREET: STREET, KNOCK: KNOCK, WALK: WALK, get played() { return played; }, get beds() { return live; } };
})();
