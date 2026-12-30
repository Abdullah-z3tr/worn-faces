/* The seven days: who knocks, who stays, what you look at, and what is missing in the morning.
   The rules are in rules.js, the words in story.js and news.js, the speaking in talk.js, the pictures in people.js. */
window.GAME = (function () {
  var E = window.ENG, $ = E.$, K = window.TALK, Y = window.STORY.men, N = window.NEWS, R = window.RULES, T3 = THREE;
  var SAVE = 'wujuh7', DAYS = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع'], EYE = 1.62;
  var G = { on: false, hold: null };
  var S = null, men = {}, things = [], busy = false, shot = null, peep = null, caller = null, quietFor = 0, rest = 0, falling = false, exam = null, opening = false;

  /* what you ask of him, what the news said to look for, and what is said over the picture */
  var SIGN = {
    teeth: { seen: 'فمه', ask: 'افتح فمك', hint: 'صف ثاني', look: 'فمه مفتوح قدامك.' },
    nails: { seen: 'أظافره', ask: 'وريني أظافرك', hint: 'خط أسود', look: 'مد لك أصابعه.' },
    eyes: { seen: 'عيونه', ask: 'طالع في النور', hint: 'حدقة واسعة', look: 'قرّبت الشمعة من عيونه.' },
    ear: { seen: 'ورا أذنه', ask: 'لف راسك', hint: 'درز ورا الأذن', look: 'لف راسه، ورفعت شعره.' },
    palm: { seen: 'كفه', ask: 'افتح كفك', hint: 'كف بلا خطوط', look: 'فتح كفه تحت النور.' },
    shadow: { seen: 'ظل يده', ask: 'حرّك يدك قدام الشمعة', hint: 'ظل يتأخر', look: 'يده تتحرك، وظلها على الجدار.' }
  };
  /* where a guest can rest. at: x, y on the plan. lamp: his candle, x, y and height of the flame. wall: where his shadow falls */
  /* every man has a place of his own, made for the way he sits, so nobody ever sinks into a sofa or into somebody else.
     p: by day, q: by night. at: where his hips are. dir, turn: the way he faces and how far from it he turns to you, in degrees. h: how high he lies.
     lamp: his candle [x, y, how high the light] and the wall that takes his shadow (pane: there is a window behind him, so only the floor takes it). seat: blankets under him [how high, colour]. far: talk to him from this distance. item: where the thing he leaves behind lies */
  var SPOT = {
    salem: { p: { at: [1.99, 1.09], dir: 90, turn: 38, lamp: [1.2, 1.35, .3], wall: ['y', 0] }, q: { at: [2.62, .79], dir: 90, turn: 14, h: .455 }, item: [1.99, .66, .46] },
    hani: { p: { at: [2.83, .87], dir: 90, turn: 38 }, q: { at: [-1.1, 4.95], lamp: [-.5, 4.5, .3], wall: ['x', -1.6] }, item: [2.83, .66, .46] },
    zaki: { p: { at: [4.17, 1.30], dir: 180, turn: 38, lamp: [3.95, 2.72, .3], wall: ['x', 5.2] }, q: { at: [4.72, 2.5], lamp: [4.1, 2.75, .3], wall: ['x', 5.2] }, item: [4.55, 1.30, .46] },
    rayan: { p: { at: [.42, 3.4], dir: 0, turn: 42, lamp: [.95, 2.85, .3], wall: ['x', .02] }, q: { at: [.40, 3.3], dir: 0, turn: 14, lamp: [1.05, 2.85, .3], wall: ['x', .02] }, item: [.32, 3.4, 0] },
    tariq: { p: { at: [1.55, 3.72], dir: -90, turn: 60 }, q: { at: [1.55, 3.70], dir: -90, turn: 50 }, item: [1.55, 3.7, 0] },
    faris: { p: { at: [-.45, 4.4], dir: 180, turn: 48, lamp: [-1.1, 4.1, .3], wall: ['x', -.12] }, q: { at: [-.52, 4.4], dir: 180, turn: 42, lamp: [-1.1, 4.1, .3], wall: ['x', -.12] }, item: [-.36, 4.4, 0] },
    mazen: { p: { at: [-1.15, 3.5], dir: 0, turn: 45, lamp: [-.7, 3.1, .3], wall: ['x', -1.6] }, q: { at: [-1.23, 3.5], dir: 0, turn: 45, lamp: [-.7, 3.1, .3], wall: ['x', -1.6] }, item: [-1.3, 3.5, 0] },
    yousef: { p: { at: [-.85, .46], dir: 90, turn: 34, seat: [.19, '#3b4a3a'], lamp: [-.4, .95, .3], wall: ['y', 0] }, q: { at: [-.85, .45], dir: 90, turn: 40, lamp: [-.4, 1.0, .3], wall: ['y', 0] }, item: [-.85, .4, 0] },
    nader: { p: { at: [1.93, 7.25], dir: 180, turn: 40 }, q: { at: [1.0, 7.0], dir: 0, turn: 60 }, item: [2.15, 6.8, .76] },
    idris: { p: { at: [3.02, 7.21], dir: 0, turn: 40 }, q: { at: [3.9, 7.65], lamp: [3.85, 6.9, .3], wall: ['y', 8.2] }, item: [2.85, 6.8, .76] },
    adel: { p: { at: [-6.77, 5.04], dir: 90, turn: 34, lamp: [-5.95, 5.2, .3], wall: ['y', 4.14] }, q: { at: [-6.2, 5.7], dir: 45, turn: 16, lamp: [-5.6, 5.1, .3], wall: ['y', 4.14] }, item: [-6.77, 4.6, .44] },
    wael: { p: { at: [-7.26, 6.4], dir: 0, turn: 42, seat: [.135, '#5c3022'], lamp: [-6.75, 6.0, .3], wall: ['x', -7.7], pane: 1 }, q: { at: [-7.25, 6.6], dir: 0, turn: 50, lamp: [-6.7, 6.1, .3], wall: ['x', -7.7], pane: 1 }, item: [-7.35, 6.4, 0] }
  };
  /* in the dark one of them may be up. at: where he stands, dir: what he looks at, turn: how far round him you can stand */
  var STANDS = { tv: { at: [2.6, 2.85], dir: 65, turn: 80 }, hall: { at: [1.45, 2.3], dir: -110, turn: 60 }, fridge: { at: [2.5, 5.3], dir: -90, turn: 95 }, end: { at: [-.85, 5.15], dir: -90, turn: 60 }, bed: { at: [-2.5, 5.5], dir: 180, turn: 60 } };
  var BED = [-5.6, 5.75], DOOR = [.6, 0], SCREEN = [3.13, 3.9, 1.3], CHAIR = [3.65, .5];

  /* ---- keeping the game */
  /* ?door=salem on the owner's own machine: straight to that man's knock, and the saved game is left alone */
  var TRY = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (location.search.match(/[?&]door=([a-z]+)/) || [])[1]; if (!Y[TRY]) TRY = null;
  function keep() { if (TRY) return; try { localStorage[SAVE] = JSON.stringify(S); } catch (e) {} }
  function saved() { if (TRY) return null; try { var q = JSON.parse(localStorage[SAVE]); return q && q.v === 2 && q.things ? q : null; } catch (e) { return null; } }
  function forget() { if (TRY) return; try { localStorage.removeItem(SAVE); } catch (e) {} }
  function fresh() { S = R.fresh(Math.random); S.step = 'dawn'; S.met = 0; S.things = []; S.luck = Math.random() * 6 | 0; if (TRY) { S.order = [TRY]; S.phase = 'night'; S.step = 'line'; } }

  /* ---- modes */
  function hold(m) {
    G.hold = m === 'walk' ? null : m; E.mode = m; $('hud').classList.toggle('quiet', m !== 'walk'); $('dot').style.opacity = m === 'walk' ? 1 : 0; $('hud').classList.remove('count');
    if (m === 'walk') { shot = null; for (var k in men) men[k].spoken = false; K.hush(); closeExam(); E.lock(); } else if (document.pointerLockElement) document.exitPointerLock();
  }
  /* every scene runs through here: one at a time, and leaving the game ends it quietly */
  function run(f) {
    if (busy || rest > 0) return; busy = true;
    Promise.resolve().then(f).then(function () { busy = false; rest = .7; }, function (e) {
      if (e === K.STOP) return; console.error(e); busy = false; if (!G.on) return; if (peep && peep.man) PEOPLE.drop(peep.man); peep = null; $('fade').style.opacity = 0; $('card').classList.add('hide'); hold('walk');
    });
  }
  function load(p) { return K.hang(function (ok) { p.then(function (v) { ok({ v: v }); }, function (e) { ok({ e: e }); }); }).then(function (r) { if (r.e) throw r.e; return r.v; }); }
  function fade(on) { $('fade').style.opacity = on ? 1 : 0; return K.wait(.62); }
  function pips() { var b = $('pips'), max = R.CFG.energy[S.day]; b.textContent = 'الطاقة'; for (var i = 0; i < max; i++) { var u = document.createElement('i'); if (i >= S.energy) u.className = 'no'; b.appendChild(u); } b.setAttribute('aria-label', 'الطاقة ' + S.energy + ' من ' + max); b.classList.remove('hide'); }
  /* a line is not said twice in one game while there is another to say */
  function once(name, L, fits) { var U = S.used = S.used || {}, u = U[name] = U[name] || [], all = L.map(function (x, i) { return i; }).filter(function (i) { return !fits || fits(L[i]); }), c = all.filter(function (i) { return u.indexOf(i) < 0; }); if (!c.length) { c = all; u.length = 0; } var i = c[Math.random() * c.length | 0]; u.push(i); return L[i]; }
  /* each rule is said once, when it is needed. All of them stand in the pause page */
  var TEACH = {
    door: 'اللي تدخله *يبات عندك*، {p=.5}وما تقدر تفحصه إلا *من بكرة*.', exam: 'كل فحص *بنقطة طاقة*. {p=.5}والعلامة *مو دليل أكيد*: اسأله عنها، يمكن لها سبب.', expel: ' *ومحد بيقول لك* صح ولا غلط.',
    sleep: 'قبل ما تنام: {p=.5}إذا صار في البيت *دخيلين*، *يموت إنسان* كل ليلة. {p=.6}ولا تبقى *بدون إنسان حي* معك.', dead: 'ما يروح أحد بالليل إلا وعندك *دخيلين على الأقل*. {p=.6}فكّر مين هم قبل الليلة.'
  };
  function teach(k) { var T = S.taught = S.taught || {}; if (T[k] || TRY) return ''; T[k] = 1; return TEACH[k]; }
  function named(line, id) { return line.replace(/%name%/g, Y[id].name); }

  /* ---- the camera while somebody talks: it turns to him, comes down to his height and stands at an arm's length */
  function wide() { return innerWidth / innerHeight > 1.15; }
  function between(ax, ay, x, y) { for (var d = Math.hypot(ax - x, ay - y), n = 0, s = .6; s < d; s += .08) if (E.solid(x + (ax - x) * s / d, y + (ay - y) * s / d)) n++; return n; } // how much furniture stands in the way
  function aim(x, y, h, o) {
    o = o || {}; var w = wide(), half = o.half || (w ? .5 : .66), P = E.P, d = Math.hypot(P.x - x, -P.z - y), to = null, most = o.far || 1.6, a0 = Math.atan2(-P.z - y, P.x - x), kept = o.dir !== undefined, d0 = kept ? o.dir * Math.PI / 180 : 0, off = Math.atan2(Math.sin(a0 - d0), Math.cos(a0 - d0)), lim = kept ? (o.turn + 8) * Math.PI / 180 : 9; if (kept) a0 = d0 + Math.max(-lim, Math.min(lim, off));
    if (o.near && (d < 1.25 || d > most + .5 || Math.abs(kept ? off : 0) > lim || between(P.x, -P.z, x, y))) { var least = 99; for (var k = 0; k < 21 && least; k++) for (var r = most; r > 1.1 && least; r -= .15) { if (kept && Math.abs(a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3 - d0) > lim + .05) continue; var a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3, q = [x + r * Math.cos(a), y + r * Math.sin(a)], n = E.solid(q[0], q[1]) ? 99 : between(q[0], q[1], x, y); if (n < least) { least = n; to = q; } } }
    if (o.man) o.man.spoken = true; shot = { man: o.man, x: x, y: y, h: h - (o.flat ? 0 : w ? .06 : half * .42), half: half, side: w && !o.flat ? .36 : 0, eye: o.eye || EYE, to: to };
  }
  function moveCamera(dt) {
    var c = E.cam, P = E.P, k = 1 - Math.exp(-dt * 5); if (!shot) return;
    if (shot.to) { P.x += (shot.to[0] - P.x) * k; P.z += (-shot.to[1] - P.z) * k; }
    c.position.x += (P.x - c.position.x) * k; c.position.z += (P.z - c.position.z) * k; c.position.y += (shot.eye - c.position.y) * k;
    if (shot.man && shot.man.now) { var e = shot.man.eyesAt(); shot.x = e[0]; shot.y = -e[2]; }
    var dx = shot.x - c.position.x, dz = -shot.y - c.position.z, d = Math.hypot(dx, dz), fov = Math.max(16, Math.min(78, 2 * Math.atan(shot.half / d) * 180 / Math.PI));
    var yaw = Math.atan2(-dx, -dz) - Math.atan(shot.side * c.aspect * Math.tan(fov * Math.PI / 360)), pitch = Math.atan2(shot.h - c.position.y, d);
    P.yaw += Math.atan2(Math.sin(yaw - P.yaw), Math.cos(yaw - P.yaw)) * k; P.pitch += (pitch - P.pitch) * k; c.fov += (fov - c.fov) * k; c.rotation.set(P.pitch, P.yaw, 0); c.updateProjectionMatrix();
  }
  function snap() { for (var i = 0; i < 4; i++) moveCamera(9); } // straight to where the camera is going, while it is black
  async function standUp() { K.hush(); closeExam(); if (shot) { shot.eye = EYE; shot.to = null; } await K.wait(.35); hold('walk'); }
  function baseFov() { return innerWidth < innerHeight ? E.SET.fov + 14 : E.SET.fov; }
  function stand(x, y, tx, ty) { var P = E.P; P.x = x; P.z = -y; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), ty - y); P.pitch = -.1; E.cam.position.set(x, EYE, -y); E.cam.rotation.set(P.pitch, P.yaw, 0); E.cam.fov = baseFov(); E.cam.updateProjectionMatrix(); }

  /* ---- the eye in the door: the stairs drawn through a bent round glass */
  var lens = null;
  function makeLens() {
    var rt = new T3.WebGLRenderTarget(720, 720, { samples: 2, type: T3.HalfFloatType }), scene = new T3.Scene(), flat = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), cam = new T3.PerspectiveCamera(92, 1, .05, 30);
    var u = { t: { value: rt.texture }, a: { value: 1 }, c: { value: new T3.Vector2() }, r: { value: .9 }, lit: { value: 1 } };
    scene.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({
      uniforms: u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: [
        'varying vec2 v; uniform sampler2D t; uniform float a, r, lit; uniform vec2 c;',
        'float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }',
        'float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }',
        'void main() {',
        '  vec2 p = (v - c) * vec2(a, 1.) / r; float q = length(p); vec3 col = vec3(.012, .008, .006);',
        '  if (q < 1.) { vec2 s = p * (.56 + .44 * q * q), k = s * .012 * q, z = .5 + .5 * s;',
        '    col = pow(vec3(texture2D(t, z + k).r, texture2D(t, z).g, texture2D(t, z - k).b), vec3(1. / 2.2)) * lit * mix(1., .10, smoothstep(.55, 1., q)); }',
        '  else { col = mix(col, vec3(.16, .10, .055) * (.5 + .5 * n(p * 30.)), smoothstep(1.10, 1., q)); col *= .55 + .45 * smoothstep(-.6, .9, p.y + p.x * -.3); }',
        '  gl_FragColor = vec4(col, 1.); }'].join('\n')
    })));
    cam.position.set(DOOR[0], 1.5, .17); cam.rotation.set(-.02, Math.PI, 0); return { rt: rt, scene: scene, flat: flat, cam: cam, u: u };
  }
  G.draw = function () {
    if (FILM.on) { FILM.draw(); return true; }
    if (!peep) return false; var L = lens || (lens = makeLens()), r = E.R, u = L.u;
    u.a.value = innerWidth / innerHeight; if (wide()) { u.r.value = .86; u.c.value.set(-.46, 0); } else { u.r.value = Math.min(.62, .92 * u.a.value); u.c.value.set(0, .97 - u.r.value); }
    u.lit.value = peep.lit * (.95 + .05 * Math.sin(E.t * 31) * Math.sin(E.t * 7));
    r.setRenderTarget(L.rt); r.render(STREET.scene, L.cam); r.setRenderTarget(null); r.render(L.scene, L.flat); return true;
  };
  async function toDoor(id, pose) { // goes to the eye; whoever is there stands before it
    await fade(true); hold('talk'); E.snd('lid', .4); EAR.look(S); peep = { lit: 0, to: 1, man: null }; S.eye = ((S.eye === undefined ? -1 : S.eye) + 1) % 3; await load(STREET.show(S.day, S.eye, (lens || (lens = makeLens())).cam)); E.P.x = .6; E.P.z = -.45;
    if (id && pose !== 'late') await comes(id, pose);
    await fade(false); await K.wait(.5);
  }
  async function comes(id, pose) {
    var m = peep.man = await load(PEOPLE.make(id, 'stand')); m.out = true; m.tint.setRGB(.86, .68, .47); if (pose) { m.g.scale.setScalar(pose.big); m.put(DOOR[0], pose.y); } else m.put(DOOR[0], -.98); STREET.scene.add(m.root);
  }
  async function fromDoor() { K.hush(); await fade(true); if (peep && peep.man) PEOPLE.drop(peep.man); peep = null; stand(.75, .75, .7, 0); }
  async function walksOff() { var p = peep; K.hush(); p.to = .12; await K.wait(.9); var who = p.man ? p.man.id : 'lone'; if (p.man) { PEOPLE.drop(p.man); p.man = null; } await K.wait(EAR.walk(who, 6, .4, .08, 1300) + .2); p.to = 1; await K.wait(1.3); }

  /* ---- people in the flat */
  async function settle(g, pose) { // puts him in his place: awake by day, lying or turned away by night
    var m = men[g.id], up = !pose && S.phase === 'night' && STANDS[g.at], as = pose || (up ? 'stand' : S.phase === 'night' ? 'q' : 'p'), p = up || SPOT[g.id][as]; if (!m) { m = await load(PEOPLE.make(g.id, 'p')); if (men[g.id]) { PEOPLE.drop(m); m = men[g.id]; } else men[g.id] = m; }
    m.worn.value = [0, .22, .45, .66, .84, 1][Math.min(5, S.day - g.day)] || 0; await load(m.pose(as)); m.put(p.at[0], p.at[1], p); if (!m.root.parent) E.W.horror.s.add(m.root);
  }
  async function everyone() { for (var i = 0; i < S.guests.length; i++) try { await settle(S.guests[i]); } catch (e) { if (e === K.STOP) throw e; console.error(e); } furnish(); uses(); } // one picture that will not load does not stop the morning
  /* the house at night: while you look through the eye somebody gets up, or lies down again. Any of them may, so it says nothing of who he is */
  async function stir(where) {
    if (S.phase !== 'night') return; var was = null, L, g, k; for (var i = 0; i < S.guests.length; i++) { g = S.guests[i]; if (g.at) { was = g; delete g.at; } if (men[g.id] && men[g.id].now.name !== 'q' && (g.day < S.day || where)) await settle(g); }
    L = S.guests.filter(function (g) { return where || g !== was && g.day < S.day; }); if (was) ajar('fridge', false);
    if (S.day > 1 && L.length && (where || !S.stood || Math.random() < .7)) { g = L[Math.random() * L.length | 0]; k = Object.keys(STANDS).filter(function (q) { return q !== S.stood && q !== 'bed'; }); g.at = S.stood = where || k[Math.random() * k.length | 0]; await settle(g); if (g.at === 'fridge') { ajar('kitchen', true); ajar('fridge', true); } }
    uses(); keep();
  }
  function ajar(n, on) { var d = E.part(n); if (d) { d.to = d.a = on ? d.open : 0; d.o.rotation.y = d.a; } }
  function gone(id) { if (men[id]) { PEOPLE.drop(men[id]); delete men[id]; } }
  function furnish() { // what the missing left behind
    things.forEach(PEOPLE.unthing);
    things = S.things.map(function (q) { var p = SPOT[q.id].item, o = PEOPLE.thing('things/' + q.id + '.webp', p[0], p[1], p[2]); E.W.horror.s.add(o); return o; });
  }
  function uses() { // everything a hand can do now
    var U = E.USE, day = function () { return S.phase === 'day'; }; E.base(); E.BLOCK.length = 0;
    U.push({ x: SCREEN[0], y: SCREEN[1], h: 1.2, r: 2.7, get t() { return S.news === S.day ? 'شوف الأخبار مرة ثانية' : 'شوف الأخبار'; }, fn: function () { run(news); } });
    U.push({ x: CHAIR[0], y: CHAIR[1], h: .7, r: 1.7, t: 'اجلس على الكنب', when: day, fn: function () { run(sit); } });
    U.push({ x: -4.3, y: 6.6, h: .6, r: 2, t: 'نم', fn: function () { run(TRY ? again : bed); } });
    U.push({ x: DOOR[0], y: DOOR[1], h: 1.5, r: 1.35, thru: 1, get t() { return caller ? 'شوف مين يدق' : 'طالع من العين السحرية'; }, fn: function () { run(caller ? visitor : nobody); } });
    S.guests.forEach(function (g) { var m = men[g.id], as = m ? m.now.name : S.phase === 'night' ? 'q' : 'p', w = as === 'stand' ? STANDS[g.at] || SPOT[g.id].q : SPOT[g.id][as], p = w.at, t = as !== 'stand' && w.turn && !w.h ? w.dir * Math.PI / 180 : null; E.BLOCK.push({ x: p[0] + (t === null ? 0 : .28 * Math.cos(t)), y: p[1] + (t === null ? 0 : .28 * Math.sin(t)) }); U.push({ x: p[0], y: p[1], h: as === 'stand' ? 1.45 : .95, r: 2, man: 1, t: (as === 'q' ? 'شوف ' : 'كلّم ') + Y[g.id].name, fn: function () { run(function () { return as === 'p' ? chat(g) : whisper(g); }); } }); });
    var ph = PHOTOS.AT[S.day - 1]; PHOTOS.show(S.day); if (ph) U.push({ x: PHOTOS.X, y: ph[0], h: ph[1], r: 1.7, t: 'شوف الصور', when: day, fn: function () { run(photos); } });
    S.things.forEach(function (q) { var p = SPOT[q.id].item; U.push({ x: p[0], y: p[1], h: p[2] + .2, r: 1.8, t: 'شوف ' + Y[q.id].item, fn: function () { run(function () { return lookAt(q); }); } }); });
  }
  /* the wall over the desk: one more photograph each morning, and one question about you */
  async function photos() {
    var T = window.STORY.photos, Q = T[S.day], p = PHOTOS.AT[S.day - 1], me = S.self = S.self || {}; hold('talk'); aim(PHOTOS.X, p[0], p[1], { half: .17, flat: 1, eye: 1.52 }); shot.side = wide() ? .34 : 0; shot.to = [-2.62, 6.52]; E.snd('page', .4); await K.wait(.6);
    if (me[S.day] !== undefined) await K.speak('', T.again); else { await K.speak('', Q.see); await K.speak('', Q.ask, { hold: true }); var c = await K.choose([{ t: Q.a[0], v: 0 }, { t: Q.a[1], v: 1 }]); me[S.day] = c; keep(); await K.speak('', Q.end[c]); }
    await standUp();
  }
  async function lookAt(q) { hold('talk'); var p = SPOT[q.id].item; aim(p[0], p[1], p[2] + .2, { near: 1, half: .5, eye: p[2] + .85 }); await K.wait(.5); E.snd('i-' + q.id, .5); await K.speak('', q.how === 'killed' ? Y[q.id].itemLeft : Y[q.id].trace); await standUp(); }

  /* ---- talking to a guest. Every question has two answers */
  function latest(g) { // the last thing that happened in the house since they spoke
    for (var i = S.gone.length - 1; i >= (g.heard || 0); i--) if (/^(killed|expelled)$/.test(S.gone[i].how) && !(g.spoke || {})[S.gone[i].how]) return S.gone[i]; return null;
  }
  /* in the dark: the one who is up answers where he stands, the one who lies is asleep, or has his eyes shut */
  async function whisper(g) {
    var m = men[g.id], M = Y[g.id], Q = window.STORY.night[g.id], w = g.at ? STANDS[g.at] : SPOT[g.id].q, p = w.at, say = { man: m, hold: true }, c, off; hold('talk');
    off = w.dir === undefined ? 0 : Math.abs(Math.atan2(Math.sin(Math.atan2(-E.P.z - p[1], E.P.x - p[0]) - w.dir * Math.PI / 180), Math.cos(Math.atan2(-E.P.z - p[1], E.P.x - p[0]) - w.dir * Math.PI / 180)));
    if (g.at && off > (w.turn + 12) * Math.PI / 180) await fade(true); // round him, not through him
    aim(p[0], p[1], g.at ? 1.6 : m.eye + (w.h || 0), { near: 1, man: m, dir: g.at ? w.dir : undefined, turn: w.turn, far: g.at ? 1.7 : undefined, eye: g.at ? EYE : Math.min(EYE, m.eye + (w.h || 0) + .55) }); if ($('fade').style.opacity > 0) { snap(); await fade(false); } await K.wait(.45);
    if (!g.at) {
      await K.speak('', once('asleep', N.asleep), { hold: true }); if (!await K.choose([{ t: 'خلّه نايم', v: 0 }, { t: 'صحّه', v: 1 }])) return standUp();
      K.hush(); await fade(true); E.snd('cloth', .4); await settle(g, 'p'); uses(); return chat(g, true);
    }
    await K.speak(M.name, Q.say, say); c = await K.choose([{ t: 'وش مصحّيك؟', v: 1 }, { t: 'ارجع نم.', v: 0 }]);
    if (c) { await K.speak(M.name, Q.ask, say); if (await K.choose([{ t: 'خلك هنا.', v: 1 }, { t: 'ارجع نم.', v: 0 }])) return standUp(); }
    await K.speak(M.name, Q.back, { man: m }); K.hush(); await fade(true); if (g.at === 'fridge') ajar('fridge', false); delete g.at; await settle(g); uses(); keep(); shot = null; await fade(false); hold('walk');
  }
  /* what he tells next: his first story, then the others, and the thing he hides comes sooner to a kind host or when little time is left */
  function tale(g, M) {
    var T = g.tales = g.tales || Array.from({ length: g.told || 0 }, function (x, i) { return i; }), n = M.story.length, k = -1, i; if (g.toldOn === S.day) return null;
    if (T.indexOf(n) < 0 && (S.day === 7 || S.day > 4 && T.length || g.warm && T.length > 1)) k = n; else for (i = 0; i <= n && k < 0; i++) if (T.indexOf(i) < 0) k = i;
    if (k < 0 && T.indexOf(n + 1) < 0) k = n + 1;
    if (k < 0) return null; T.push(k); var both = k === n && S.day > 5; if (both) T.push(n + 1); g.told = T.length; g.toldOn = S.day; keep(); return both ? M.secret[0].concat(M.secret[1]) : [].concat(k < n ? M.story[k] : M.secret[k - n]);
  }
  async function chat(g, dark) {
    var m = men[g.id], M = Y[g.id], w = SPOT[g.id].p, p = w.at, say = { man: m, hold: true }, why = noExam(g), out = R.canExpel(g), c = 'talk';
    var exam = { t: out ? 'افحص شي ثاني' : 'افحصه', v: 'exam', note: 'نقطة طاقة' }, fate = { t: 'القرار', v: 'fate' }, end = { t: 'خلاص', v: 'end', k: 'end' };
    hold('talk'); m.watch = true; m.look('y', 0, 2);
    aim(p[0], p[1], m.eye, { near: 1, eye: Math.min(EYE, m.eye + (w.far ? .5 : .3)), dir: w.dir, turn: w.turn, far: w.far, man: m }); if (dark) { snap(); await fade(false); } await K.wait(.45);
    var before = await first(g, m, say); if (before === 'gone') return;
    if (before) c = await K.choose([{ t: 'سولف معه', v: 'talk' }, !why ? exam : out ? fate : end], M.name);
    if (c === 'talk') {
      var words = tale(g, M), two = !why ? [exam, out ? fate : end] : out ? [{ t: 'شوف اللي فحصته', v: 'seen' }, fate] : null;
      if (words) await K.speak(M.name, words, two ? say : { man: m }); else await K.speak('', M.name + ' قال اللي عنده اليوم.', { hold: !!two }); c = two ? await K.choose(two) : 'end';
    }
    if ((c === 'exam' || c === 'seen') && await inspect(g, m, c === 'seen') && await expel(g, m)) return;
    if (c === 'fate') { await K.speak('', 'وش قرارك في ' + M.name + '؟', { hold: true }); if (await K.choose([{ t: 'يبقى', v: 0 }, { t: 'اطلع برا', v: 1 }]) && await expel(g, m)) return; }
    m.watch = false; await standUp(); if (S.phase === 'day' && why && !out) E.say(why, 3.5);
  }
  /* what he has to say before anything else: what you told him at the door, who is missing, what he asks for, what he heard, what he thinks of another */
  async function first(g, m, say) {
    var M = Y[g.id], H = window.STORY.house[g.id], ev = latest(g), day = S.phase === 'day', L = S.guests.filter(function (q) { return q !== g; }), c;
    if (g.mind && g.mind.length && !g.recalled) { g.recalled = 1; keep(); await K.speak(M.name, M.recall[g.mind[g.mind.length - 1]], say); return true; }
    g.heard = S.gone.length;
    if (ev) { (g.spoke = g.spoke || {})[ev.how] = 1; keep(); await K.speak(M.name, named(ev.how === 'killed' ? M.killed : M.expelled, ev.id), say); return true; }
    if (!day) return false;
    if (S.beg === g.id) {
      await K.speak(M.name, H.beg, say); c = await K.choose([{ t: 'الباب مفتوح لك.', v: 1 }, { t: 'ما أفتح لك.', v: 0 }]); S.beg = 1; keep();
      if (!c) { await K.speak(M.name, H.stay, say); return true; }
      await K.speak(M.name, H.go, { man: m }); await fade(true); R.letGo(S, g); await goes(g, 'سكّر الباب وراه بنفسه. سمعت خطوتين، وبعدها ما سمعت شي.'); return 'gone';
    }
    if (g.blamed === 1) { g.blamed = 2; keep(); await K.speak(M.name, H.hurt, say); return true; }
    if (S.day >= 3 && S.blamed !== S.day && !g.blames && L.length > 1) { // one of them each day. He may well be wrong
      var who = L[Math.random() * L.length | 0]; S.blamed = S.day; g.blames = who.id; if (!who.blamed) who.blamed = 1; keep();
      await K.speak(M.name, named(H.blame, who.id), say); c = await K.choose([{ t: 'بنتبه له.', v: 1 }, { t: 'خلّه في حاله.', v: 0 }]); await K.speak(M.name, c ? H.ok : H.no, say); return true;
    }
    return false;
  }
  function noExam(g) { return S.phase !== 'day' ? 'الفحص بالنهار' : g.day >= S.day ? 'تقدر تفحصه من بكرة' : S.news !== S.day ? 'شوف الأخبار عشان تعرف وش تفحص' : S.energy < 1 ? 'ما بقى فيك طاقة للفحص' : !R.left(S, g).length ? 'فحصت فيه كل شي' : ''; }

  /* one sign, one point. You see it and judge it yourself: nothing on the page says what it means */
  async function inspect(g, m, before) {
    var M = Y[g.id], L = (before ? Object.keys(g.seen) : R.left(S, g)).reverse(), k = 0, rule = before ? '' : teach('exam'), i = 0, n = Object.keys(g.seen).length; // the newest sign first
    $('hud').classList.add('count'); if (rule) await K.speak('', rule); await K.speak('', before ? 'وش تبغى تشوف مرة ثانية؟' : 'وش تفحص؟', { hold: true });
    for (; !k && i < L.length; i++) k = await K.choose([before ? { t: SIGN[L[i]].seen, v: L[i] } : { t: SIGN[L[i]].ask, v: L[i], note: 'تدوّر على: ' + SIGN[L[i]].hint }, i < L.length - 1 ? { t: 'شي ثاني', v: 0 } : { t: 'رجوع', v: 0, k: 'end' }]); if (!k) return false;
    var pic = await load(PEOPLE.image('people/close/' + g.id + (k === 'shadow' ? '-hand' : '-' + k + '-' + (S.men[g.id].sign[k] ? 1 : 0)) + '.webp')); // before the point is spent
    if (!before) { if (!R.exam(S, g, k)) return false; pips(); keep(); if (n < M.exam.length) await K.speak(M.name, M.exam[n], { man: m }); }
    E.snd('look', .42); openExam(pic, k, S.men[g.id].sign[k]); await K.speak('', SIGN[k].look + (rule ? ' احكم بنفسك.' : ''), { hold: true });
    var c = await K.choose([{ t: 'اسأله عنها', v: 1 }, { t: 'خلاص', v: 0, k: 'end' }]); closeExam();
    if (!c) return false; await K.speak(M.name, S.men[g.id].sign[k] ? M.excuse[k] : M.clean, { man: m, hold: true }); return K.choose([{ t: 'طيب.', v: false }, { t: 'اطلع برا', v: true }]);
  }
  function openExam(pic, k, on) { exam = { img: pic, late: k === 'shadow' ? (on ? .85 : 0) : -1, t: 0, dark: null }; drawExam(0); $('exam').classList.remove('hide'); }
  function closeExam() { exam = null; $('exam').classList.add('hide'); }
  function drawExam(dt) {
    var c = $('exam').firstElementChild, g = c.getContext('2d'); if (!exam || (exam.late < 0 && exam.t)) return; exam.t += dt || .001;
    if (exam.late < 0) { g.drawImage(exam.img, 0, 0, c.width, c.height); return; }
    // his arm before the candle, and its shadow on the wall. A shadow that is late shows only while he moves
    if (!exam.dark) { var d = exam.dark = document.createElement('canvas'), q = d.getContext('2d'); d.width = exam.img.width; d.height = exam.img.height; q.drawImage(exam.img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#120804'; q.fillRect(0, 0, d.width, d.height); }
    var t = exam.t, f = .94 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3), l = g.createRadialGradient(330, 250, 20, 330, 250, 430), swing = function (u) { return .30 * Math.tanh(2.6 * Math.sin(u * 1.35)); };
    l.addColorStop(0, 'rgb(' + [176, 112, 58].map(function (v) { return v * f | 0; }) + ')'); l.addColorStop(.55, 'rgb(' + [96, 54, 28].map(function (v) { return v * f | 0; }) + ')'); l.addColorStop(1, '#1a0d07'); g.fillStyle = l; g.fillRect(0, 0, c.width, c.height);
    var arm = function (img, a, x, y, k, alpha, blur) { g.save(); g.globalAlpha = alpha; g.filter = blur ? 'blur(' + blur + 'px)' : 'none'; g.translate(x, y); g.rotate(a); g.scale(k, k); g.drawImage(img, -245, -722); g.restore(); };
    arm(exam.dark, swing(t - exam.late), 430, 548, .76, .72, 3); arm(exam.img, swing(t), 215, 540, .72, 1, 0);
  }
  async function expel(g, m) {
    var M = Y[g.id]; await K.speak('', 'العاصفة برا، والباب ما ينفتح له مرتين.' + teach('expel'), { hold: true });
    if (!await K.choose([{ t: 'طلّعه', v: 1, k: 'no' }, { t: 'خلّه يجلس', v: 0, k: 'yes' }])) return false;
    R.expel(S, g); if (g.id === 'idris') S.things.push({ id: g.id, how: 'expelled' }); keep(); await K.speak(M.name, M.out, { man: m }); await fade(true); await goes(g, M.trace); return true;
  }
  async function goes(g, heard) { keep(); gone(g.id); K.hush(); shot = null; await doorSounds(false, g.id); furnish(); uses(); stand(.9, .8, .6, 0); await fade(false); await K.speak('', heard); hold('walk'); }
  /* nobody is seen walking through the door: it is only heard */
  async function doorSounds(coming, id) { // by his own step
    E.snd('lock', .55); await K.wait(.7); E.snd('open', .6, .95, 4200); await K.wait(.7);
    await K.wait(Math.min(3.4, EAR.walk(id, 5, coming ? .2 : .5, coming ? .5 : .16, coming ? 2600 : 1600)));
    E.snd('shut', .6, .95, 3400); await K.wait(.55); E.snd('lock', .55, .94); await K.wait(.5);
  }

  /* ---- how to play: one short page before the first morning. The rules come by themselves when they are needed, and stand together in the pause page */
  async function lesson() {
    if (!E.SET.asked) { E.SET.asked = 1; if (await K.card('الكلام واضح؟', ['هذا حجم كلام اللعبة. تقدر تغيّره بعدين من الإعدادات.'], [['واضح', 0], ['كبّره', 1]])) E.SET.text = 2; E.save(); }
    return K.card('كيف تلعب', ['*سبع ليالي* في شقتك. يدقون بابك، *وأنت تقرر* مين يدخل.', [['W A S D', 'تمشي'], ['الماوس', 'تلتفت'], ['Shift', 'تسرع'], ['E', 'تفتح، وتكلّم، وتشوف من العين السحرية'], ['1 و 2', 'تختار ردك، أو اضغطه بالماوس'], ['Tab', 'يذكّرك وش تسوي الحين'], ['Esc', 'توقف، والقواعد، والإعدادات']], 'ما فيها قفزات مفاجئة ولا صرخات.'], [['ابدأ', 1]]);
  }
  function rules() {
    return K.card('كيف تعيش سبع ليالي', [[
      ['الصبح', 'شوف *الأخبار* في تلفزيون الصالة. من اليوم الثاني تعطيك *علامة جديدة*.'],
      ['النهار', 'كلّم ضيوفك ببلاش. الفحص *بنقطة طاقة*، وللي *بات عندك ليلة*.'],
      ['العلامة', '*مو دليل أكيد*. اسمع قصته، يمكن لها سبب.'],
      ['الطرد', 'بعد *فحص واحد* على الأقل. ومحد بيقول لك صح ولا غلط.'],
      ['النوم', 'لما تخلص طاقتك. وإذا ما تبغى تفحص، اجلس على كنب الصالة وتخلص.'],
      ['الليل', 'يدق الباب. شوف من العين السحرية، واسأل، وقرر: ادخل أو امشِ.'],
      ['الخطر', '*دخيلين في البيت يقتلون إنسان* كل ليلة. ولا تبقى *بدون إنسان حي*.']]], [['رجوع', 1]]);
  }

  /* ---- the day. What happened in the night is told in the room itself, not on a black page */
  async function dawn() {
    hold('talk'); $('fade').style.opacity = 1; TV.set(true, S.day); TVN.set(true, S.day); mood(); S.guests.forEach(function (g) { delete g.at; }); if (S.day === 1) { $('dayname').classList.remove('on'); await lesson(); await K.wait(.5); EAR.knock('nader', .55, 650, -.5); await K.wait(1.5); await K.speak('', 'تصحى على دق. {p=.7}مو بابك، باب الجار.', { hold: true }); E.snd('open', .34, .9, 800); await K.wait(1.7); E.snd('shut', .38, .85, 700); await K.wait(.8); await K.speak('', 'انفتح، {p=.6}وتسكّر، {p=.8}وسكت كل شي.'); K.hush(); } stand(-3.4, 5.2, -7.4, 7.2);
    var L; if (S.day === 1) L = ['العاصفة الحمرا وصلت مع الفجر، {p=.6}ومحد يدري متى تروح.', 'أنت لحالك في الشقة، {p=.6}وكل ليلة بيدق بابك أحد. {p=.6}بعضهم ناس. {p=.9}وبعضهم لابس وجه ناس.'];
    else if (S.dead) L = [named(once('dead', N.nights.dead), S.dead)].concat(teach('dead') || []);
    else { var q = once('quiet', N.nights.quiet, function (q) { return !q.door || E.part(q.door) && !E.part(q.door).to; }); L = [q.t]; if (q.door) ajar(q.door, true); }
    if (S.day > 3 && !S.beg) { var B = S.guests.filter(function (g) { return g.told; }); if (B.length > 1 && (S.day > 4 || Math.random() < .5)) { S.beg = B[Math.random() * B.length | 0].id; L = L.concat('طول الليل وواحد من ضيوفك يهمس عند باب الشقة. ' + Y[S.beg].name + ' يبغى يكلمك.'); } }
    await everyone(); if (S.dead) { var p = SPOT[S.dead].item; aim(p[0], p[1], p[2] + .12, { near: 1, half: .62, eye: p[2] + 1.0 }); snap(); } // the morning opens on what he left
    if ($('dayname').classList.contains('on')) { $('dayname').classList.remove('on'); await K.wait(.6); } $('dayname').textContent = 'اليوم ' + DAYS[S.day]; $('dayname').classList.add('on'); await K.wait(1.7); $('dayname').classList.remove('on'); await K.wait(.6); await fade(false); await K.wait(.5); await K.speak('', L); K.hush();
    S.step = 'day'; S.dead = null; keep(); pips(); if (shot) await standUp(); else hold('walk'); K.goal('شوف الأخبار', 'تلفزيون الصالة');
  }
  async function news() {
    var D = N.days[S.day]; hold('talk'); var w = wide(); aim(SCREEN[0], SCREEN[1], SCREEN[2] - (w ? 0 : .34), { half: w ? .62 : .84, flat: 1, eye: 1.45 }); shot.side = w ? .3 : 0; shot.to = [SCREEN[0], 2.72]; E.snd('tv', .3); await K.wait(.6);
    for (var i = 0; i < D.items.length; i++) { TVN.show(i); await K.speak('المذيع', D.items[i].t); }
    TVN.show(-1); if (S.phase === 'day') { R.watch(S); keep(); }
    if (S.phase === 'day' && !S.guests.some(function (g) { return R.canExam(S, g); })) { await K.speak('', 'ما عندك أحد تفحصه اليوم.', { hold: true }); if (await K.choose([{ t: 'اجلس لين يجي الليل', v: 1 }, { t: 'تمشّى في الشقة', v: 0 }])) return dusk(true); }
    await standUp(); if (S.phase === 'day') K.goal(D.goal, !S.guests.some(function (g) { return R.canExam(S, g); }) ? 'اجلس على الكنب لين يجي الليل' : S.energy ? 'افحص ضيوفك، أو اجلس على الكنب' : 'خلصت طاقتك. نم');
  }
  async function refuseTo(t) { await K.wait(.05); E.say(t, 3.5); }
  async function sit() {
    if (S.news !== S.day) return refuseTo('شوف الأخبار أول');
    if (S.energy && S.guests.some(function (g) { return R.canExam(S, g) && R.left(S, g).length; })) {
      hold('talk'); await K.speak('', 'باقي فيك طاقة. {p=.4}إذا جلست راح اليوم كله.', { hold: true }); if (!await K.choose([{ t: 'اجلس', v: 1, k: 'yes' }, { t: 'لا', v: 0, k: 'no' }])) return hold('walk');
    }
    await dusk(true);
  }
  async function bed() {
    if (S.phase === 'day') { if (S.news !== S.day) return refuseTo('شوف الأخبار أول'); if (S.energy) return refuseTo('ما يجيك نوم وباقي فيك طاقة. افحص أحد، أو اجلس على الكنب'); return dusk(false); }
    if (S.step === 'ask') return deepNight(); // the night was already counted
    if (caller) return refuseTo('فيه أحد يدق الباب'); if (S.step === 'line') return refuseTo('الليل توه بدأ'); await sleep();
  }
  async function dusk(chair) {
    hold('talk'); await fade(true); shot = null; S.energy = 0; S.phase = 'night'; S.step = 'line'; S.met = 0; S.sat = (S.sat || 0) + 1; keep(); pips();
    E.snd(chair ? 'sit' : 'cloth', .4); if (chair) { stand(3.65, .95, 2.7, 3.9); E.cam.position.y = 1.16; await fade(false); falling = true; LIGHT.go(2); await K.speak('', once('wait', N.wait)); K.hush(); await fade(true); falling = false; } // from the chair: the light goes while you sit
    await everyone(); mood(); if (chair) stand(3.2, 1.25, 1.2, 1.6); else stand(BED[0], BED[1], -1.7, 5.4); quietFor = 5; caller = null; await fade(false); if (!chair) { await K.wait(.4); await K.speak('', once('woke', N.woke)); K.hush(); }
    hold('walk'); K.goal(S.day === R.CFG.days ? 'آخر ليلة' : 'الليل', S.day === R.CFG.days ? 'اللي تدخله الليلة ما فيه نهار تفحصه' : 'بيدق الباب. شوف مين من العين السحرية');
  }

  /* ---- the night: they knock one after the other, and leave if nobody comes */
  function knocking(dt) {
    if (S.phase !== 'night' || S.step !== 'line' || busy) return; var L = R.line(S);
    if (S.met >= L.length) { S.step = 'bed'; keep(); if (TRY) K.goal('كلّم ' + Y[TRY].name, 'وإذا خلصت روح نم وجرّب من جديد'); else K.goal('محد يدق الحين', 'روح نم'); return; }
    if (!caller) { if ((quietFor -= dt) <= 0) caller = { id: L[S.met], n: 0, t: 0 }; return; }
    if ((caller.t -= dt) > 0) return;
    if (caller.n++ >= 9) { answered(false); E.say('راح اللي كان عند الباب', 3); return; }
    var P = E.P, d = Math.hypot(P.x - DOOR[0], P.z); EAR.knock(caller.id, Math.max(.26, .66 - d * .055), P.x < -.1 || -P.z > 4.1 ? 1200 : 4200, Math.max(-.7, Math.min(.7, ((DOOR[0] - P.x) * Math.cos(P.yaw) + P.z * Math.sin(P.yaw)) / Math.max(1, d)))); caller.t = 6.5 + Math.random() * 3; if (caller.n === 1) E.say('أحد يدق الباب', 3);
  }
  function answered(yes) { var id = caller.id; if (yes) { R.enter(S, id); var g = R.guest(S, id); g.heard = S.gone.length; } else R.refuse(S, id); caller = null; S.met++; quietFor = 5 + Math.random() * 3; keep(); }
  /* at the door you talk: a box, two answers, and what he says next hangs on what you said. The last two answers are always the same */
  async function visitor() {
    var id = caller.id, M = Y[id], T = M.talk, first = S.met === 0 && S.looked !== S.day && !TRY, at = 'start', tone = 0, mind = [], q, c, m, who = 'واحد عند الباب', hear = function (t) { if ([].concat(t).join(' ').indexOf(M.name) >= 0) who = M.name; return t; }; if (!caller.n) MENU.note('men', id);
    if (first) { // every night the first look finds the house across the street, and then the one who knocked comes before the glass
      await toDoor(id, 'late'); await K.speak('', STREET.SAY[S.day][S.eye]); S.looked = S.day; K.hush(); peep.to = 0; await K.wait(1.1); await comes(id); peep.to = 1; await K.wait(1);
    } else await toDoor(id);
    m = peep.man; if (S.day > 3 && !TRY) await K.speak(who, hear(window.STORY.late[id]), { man: m });
    for (;;) {
      q = T[at]; hear(q.say); var rule = !q.a && teach('door'); await K.speak(who, q.say, { man: m, hold: !rule }); if (rule) await K.speak('', rule, { hold: true }); if (!q.a) break;
      var two = R.shuffle(q.a, Math.random); c = await K.choose(two.map(function (a) { return { t: a[0], v: a }; })); tone += c[2]; if (c[3] && mind.indexOf(c[3]) < 0) mind.push(c[3]); at = c[1];
      m.mood = ''; if (c[2] < 0) m.look(Math.random() < .5 ? 'd' : 'y', Math.random() < .5 ? 13 : -12, 1.1); else if (c[2] > 0) m.look('t', 5, 1.4); await K.wait(c[2] < 0 ? .7 : .35); // he takes it in before he answers
    }
    c = await K.choose([{ t: 'ادخل', v: 'in', k: 'yes' }, { t: 'امشِ', v: 'out', k: 'no' }]); var way = tone >= 0 ? 'warm' : 'cold', say = { man: m };
    if (c === 'out') { await K.speak(who, M.no[way], say); answered(false); await walksOff(); await fromDoor(); await stir(); if (TRY) { await fade(false); return again(); } await fade(false); return hold('walk'); }
    await K.speak(who, M.yes[way], say); await fromDoor(); answered(true); R.guest(S, id).mind = mind; R.guest(S, id).warm = tone > 0; keep(); await stir(); await doorSounds(true, id); await settle(R.guest(S, id), 'p'); uses(); await fade(false); hold('walk');
  }
  async function again() { // the end of a try: another go at the same door, or the menu
    hold('talk'); var c = await K.card('تجربة الباب', ['كل رد يفتح كلام غيره. جرّب ردود ثانية وشوف وش يتغير.'], [['دقة ثانية', 1], ['القائمة', 0]]); if (!c) return leave();
    clear(); fresh(); await begin(); busy = true;
  }
  async function nobody() { await toDoor(null); await K.speak('', STREET.SAY[S.day][S.eye]); await fromDoor(); if (Math.random() < .5) await stir(); await fade(false); hold('walk'); }
  async function sleep() {
    hold('talk'); await fade(true); var rule = S.guests.length && teach('sleep'); if (rule) { await K.speak('', rule); K.hush(); await K.wait(.4); }
    if (S.day % 2 === 0 && S.up !== S.day && S.guests.length) { // something is heard, and it is for you to go or to stay
      S.up = S.day; var U = once('up', N.up); keep(); await K.speak('', U.t, { hold: true });
      if (await K.choose([{ t: 'قم شوف', v: 1 }, { t: 'خلك في فراشك', v: 0 }])) { K.hush(); await stir(U.at); stand(BED[0], BED[1], -1.7, 5.4); await fade(false); hold('walk'); return K.goal('شوف وش الصوت', 'وإذا خلصت ارجع نم'); }
      await K.speak('', N.stay); K.hush();
    }
    var dead = R.night(S, Math.random); if (dead) { S.things.push({ id: dead, how: 'killed' }); gone(dead); } S.dead = dead; S.step = 'ask'; keep(); await K.wait(.8); await deepNight();
  }
  /* before dawn of the third, fifth and seventh day a man asks one question */
  async function deepNight() {
    hold('talk'); $('fade').style.opacity = 1; $('dayname').classList.remove('on'); var lost = R.asks(S) && R.alone(S); if (lost || S.day >= R.CFG.days) FILM.prepare(S, R.ending(S, lost)).catch(function (e) { console.warn('film', e); }); // from here on nothing changes any more: the film is made while the man at the door talks
    if (R.asks(S)) {
      var Q = N.lone[S.day]; await K.speak('', N.dawn[S.day]); K.hush(); await K.wait(EAR.knock('lone', .7, 2400) + 1.2); await toDoor('lone', { big: 1.16, y: -.72 });
      var say = { hold: true }, who = 'رجل عند الباب', A = S.answers = S.answers || {}, last = A[S.day - 2], old = Q.before && last !== undefined ? Q.before[last] : ''; if (S.day === 7 && last === 0 && A[3] !== 0) old = old.replace(' مرة أخرى', '');
      await K.speak(who, (old ? [old] : []).concat(Q.door), say); var c = await K.choose(Q.ask.map(function (a, i) { return { t: a.t, v: i }; })); A[S.day] = c; keep(); await K.speak(who, Q.ask[c].r); K.hush(); await K.wait(2.2);
      if (R.alone(S)) { await K.speak(who, Q.fail); peep.to = 0; await K.wait(1.6); await fromDoor(); return finish(true); }
      await K.speak(who, Q.lie && c === 0 ? Q.lie : Q.pass); await walksOff(); await fromDoor();
    }
    if (!R.next(S)) return finish(false); S.step = 'dawn'; keep(); await dawn();
  }

  /* ---- the end. Only here is it told who was who: first the film (film.js), then everybody on one page */
  var END = {
    alone: ['نفَس واحد', 'ما نجيت. ما بقى معك إنسان حي، واللي ورا الباب سمعها.', 'محد يعرف متى انفتح الباب.'],
    carried: ['سكتت العاصفة', 'نجيت، بس %names% وطلع معك للشارع.', 'فيه وجه راح لبيته، وصاحبه ما راح.'],
    innocent: ['الباب اللي ما ينفتح مرتين', 'نجيت، وكل اللي معك ناس. بس %names% وأنت طلّعته للعاصفة.', 'آثاره تلف حول البيت، وتوقف عند بابك.'],
    together: ['سبعة أيام', 'نجيت، وكل اللي معك ناس.', 'فتحت الباب بيدك، وطلعتوا للشارع سوا. ولا واحد فيكم التفت ورا.']
  };
  async function showFilm(kind, T) { // the flat is left behind, and the town is seen from above. Whatever goes wrong here, the page with the names still comes
    await fade(true); K.hush(); closeExam(); $('pips').classList.add('hide'); K.goal(''); hold('talk'); EAR.quiet(); PEOPLE.clear(); men = {}; peep = shot = caller = null; TV.set(false, S.day); TVN.set(false, S.day);
    try { await load(FILM.play(S, kind, T, function () { $('fade').style.opacity = 0; })); } catch (e) { if (e === K.STOP) throw e; console.warn('film', e); }
    $('fade').style.opacity = 0; EAR.quiet(); FILM.stop();
  }
  $('film').onclick = function () { FILM.skip(); };
  async function finish(lost) {
    var kind = R.ending(S, lost), T = END[kind], HOW = { refused: 'ما فتحت له', expelled: 'طردته', left: 'فتحت له وراح', killed: 'قتلوه بالليل' }, rows = [], AFTER = window.STORY.after, sort = ['killed', 'expelled', 'left', 'refused'], who, many;
    S.order.forEach(function (id) { var a = S.gone.filter(function (q) { return q.id === id; })[0], b = R.guest(S, id); if (a || b) rows.push([Y[id].name, (S.men[id].imp ? 'دخيل' : 'إنسان') + '، ' + (a ? HOW[a.how] : lost ? 'كان معك' : 'طلع معك'), S.men[id].imp, MENU.look(id, S.men[id].imp), a && a.how === 'refused' ? '' : AFTER[id], b ? (S.men[id].imp ? 0 : 1) : 2 + sort.indexOf(a.how)]); });
    rows.sort(function (p, q) { return p[5] - q[5]; }); rows.cast = true; // whoever went out with you stands first
    who = kind === 'carried' ? S.guests.filter(function (g) { return S.men[g.id].imp; }) : S.gone.filter(function (g) { return g.how === 'expelled' && !S.men[g.id].imp; }); many = who.length > 1; T = T.map(function (t) { t = t.replace('%names%', who.map(function (g) { return Y[g.id].name; }).join(' و') + (kind === 'carried' ? (many ? ' كانوا دخلاء،' : ' كان دخيل،') : (many ? ' كانوا ناس،' : ' كان إنسان،'))); return many ? t.replace('وطلع معك', 'وطلعوا معك').replace('طلّعته للعاصفة', 'طلّعتهم للعاصفة') : t; });
    MENU.note('ends', kind);
    await showFilm(kind, T);
    hold('talk'); var c = await K.card(T[0], [T[1]].concat(T[2] || [], S.self && S.self[6] !== undefined ? window.STORY.photos.last[S.self[6]] : [], [rows]), [['من جديد', 1], ['القائمة', 0]]); forget();
    if (c) { clear(); fresh(); keep(); await begin(); } else leave();
  }

  /* ---- the light of the hour */
  /* the day goes by as the energy goes: morning, a dusty afternoon, and dusk when none is left */
  function hour() { var all = R.CFG.energy[S.day]; return 2 * (all - S.energy) / all; }
  function mood() { var day = S.phase === 'day'; LIGHT.day(S.day); LIGHT.go(day ? hour() : 3, true); }

  /* ---- every picture */
  function common(dt) { K.step(dt); EAR.lean(peep ? peep.lit : 0); EAR.tick(dt, S, SPOT); rest -= dt; if (S.phase === 'day' && !falling) LIGHT.go(hour()); var c = peep && lens ? lens.cam.position : E.cam.position; if (peep) STREET.tick(dt); if (peep) peep.lit += (peep.to - peep.lit) * (1 - Math.exp(-dt * 4)); PEOPLE.tick(dt, c.x, c.z, E.SET.shadow, c.y); PHOTOS.tick(); }
  G.scene = function (dt) {
    if (!S) return; if (FILM.on) { K.step(dt); return FILM.tick(dt); } common(dt); moveCamera(dt); drawExam(dt);
  };
  G.tick = function (dt) {
    if (!S) return; common(dt); knocking(dt); var c = E.cam, f = baseFov();
    if (Math.abs(c.fov - f) > .05) { c.fov += (f - c.fov) * (1 - Math.exp(-dt * 7)); c.updateProjectionMatrix(); }
  };
  var open_ = false; $('how').onclick = async function () { if (open_) return; open_ = true; $('pause').classList.add('hide'); try { await rules(); if (E.mode === 'pause') $('pause').classList.remove('hide'); } finally { open_ = false; } };
  G.key = function (e) { if (FILM.on && /^(KeyE|Enter|Space|NumpadEnter)$/.test(e.code) && $('card').classList.contains('hide') && E.mode !== 'pause') { FILM.skip(); return true; } if (open_) { if (e.code === 'Escape') $('card').querySelector('button').click(); return true; } if (G.on && E.mode === 'walk' && e.code === 'Tab') { e.preventDefault(); K.remind(); return true; } return G.on && E.mode !== 'walk' && E.mode !== 'pause' && K.key(e); };
  G.paused = function () { $('swap').classList.toggle('hide', G.on); $('psave').classList.toggle('hide', !G.on); $('how').classList.toggle('hide', !G.on); $('pgoal').textContent = G.on ? K.goalText : ''; };

  /* ---- starting and leaving */
  function clear() { // nothing of a game stays behind
    K.stop(); FILM.stop(); EAR.quiet(); busy = falling = false; rest = 0; peep = shot = caller = null; closeExam(); PEOPLE.clear(); men = {}; things.forEach(PEOPLE.unthing); things = []; TVN.show(-1); E.BLOCK.length = 0; $('dayname').classList.remove('on');
    ['front', 'kitchen', 'fridge'].forEach(function (n) { var p = E.part(n); if (p) { p.to = p.a = 0; p.o.rotation.y = 0; } });
  }
  function leave() { if (G.on) { G.on = false; G.hold = null; clear(); $('pips').classList.add('hide'); $('hud').classList.add('hide'); $('hud').classList.remove('quiet'); $('fade').style.opacity = 0; $('dot').style.opacity = 1; E.mode = 'menu'; $('menu').classList.remove('hide'); E.size(); if (E.ac()) E.ac().resume(); } menu(); }
  G.leave = leave; G.ENDS = END;
  async function begin() {
    busy = true; $('pips').classList.add('hide'); if (S.step === 'dawn') return dawn(); if (S.step === 'ask') return deepNight();
    hold('talk'); $('fade').style.opacity = 1; TV.set(true, S.day); TVN.set(true, S.day); mood(); stand(-3.4, 5.2, -7.4, 7.2); await everyone(); $('dayname').classList.remove('on'); if (TRY) await lesson(); pips(); quietFor = 4; await fade(false); hold('walk');
    if (S.phase === 'day') K.goal(S.news === S.day ? N.days[S.day].goal : 'شوف الأخبار', S.news === S.day ? '' : 'تلفزيون الصالة'); else K.goal('الليل', S.step === 'line' ? 'بيدق الباب' : 'روح نم');
  }
  async function start(old) {
    if (opening) return; opening = true;
    try {
      var q = saved(); if (!old && q && !await K.card('تبدأ من جديد؟', ['لعبتك محفوظة عند اليوم ' + DAYS[q.day] + '، وبتنمسح.'], [['ابدأ من جديد', 1], ['رجوع', 0]])) return;
      clear(); if (old && q) S = q; else fresh(); G.on = true; $('fade').style.opacity = 1; $('dayname').textContent = 'أجهز الشقة...'; $('dayname').classList.add('on'); await E.enter('horror');
      if (E.ver() !== 'horror') { G.on = false; $('fade').style.opacity = 0; $('dayname').classList.remove('on'); return; } keep(); E.R.localClippingEnabled = true; run(begin);
    } finally { opening = false; }
  }
  function menu() { var q = saved(), b = $('cont'); b.disabled = !q; b.title = q ? 'اليوم ' + DAYS[q.day] : ''; }
  $('play').onclick = function () { start(false); }; $('cont').onclick = function () { start(true); };
  ['wujuhSave', 'wujuhDays'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); menu(); // saves of the old rules do not fit

  if (/[?&]dev/.test(location.search)) G.dev = { get S() { return S; }, set S(v) { S = v; }, get busy() { return busy; }, get resting() { return rest > 0; }, get caller() { return caller; }, get quiet() { return quietFor; }, set quiet(v) { quietFor = v; }, get peep() { return peep; }, men: function () { return men; }, SPOT: SPOT, STANDS: STANDS, stir: stir, whisper: whisper, dusk: dusk, dawn: dawn, finish: finish, deepNight: deepNight, run: run, begin: begin, clear: clear, everyone: everyone, hold: hold, stand: stand, settle: settle, uses: uses, chat: chat, news: news, visitor: visitor, sleep: sleep, openExam: openExam };
  return G;
})();
