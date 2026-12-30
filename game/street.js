/* The street outside, as the eye in the door sees it. Blender draws it once for each day with every kind of light by itself
   (blender/scripts/street.py); here they are put together live, so a lamp can fail, a window can go dark and a fire can burn.
   The man across the street lets people in too. What happens to him is told only here. */
window.STREET = (function () {
  var T3 = THREE, W = 12, F = 5, tex = {}, info = {}, scene = null, u = null, cam = null, day = 0, look = 0, t = 0, plan = null, folk = [], next = 6, flash = 0, wait = 14, lamp = 1, lampTo = 1, wins = [];
  /* what he sees there, three times a day, in the order he looks */
  var SAY = {
    1: ['الشارع فاضي. {p=.6}شباك واحد قدامك منوّر.', 'جارك اللي قدامك واقف عند شباكه. {p=.6}هو بعد ما نام.', 'قدام بابه جزمة وحدة. {p=.6}عايش لحاله، مثلك.'],
    2: ['في شباك جارك ظلّين. {p=.7}أمس كان واحد.', 'فتح بابه لواحد، وسكّره بسرعة.', 'جارك رفع يده لك. {p=.8}ما رفعت يدك.'],
    3: ['السيارة في نص الشارع بابها مفتوح. {p=.6}من أمس.', 'عدّيت الجزم عند باب جارك. {p=.6}ثلاث.', 'على الجدران أوراق جديدة. {p=.6}كلها وجوه.'],
    4: ['كل شبابيك جارك منوّرة.', 'يضحكون عنده. {p=.8}ما تسمعهم، بس تشوفهم.', 'واقفين عند الشبابيك. {p=1}ووجيههم صوبك.'],
    5: ['بيت جارك طفى.', 'بابه مفتوح، والجزم مكانها.', 'انتظرت نوره يرجع. {p=.8}ما رجع.'],
    6: ['بيت جارك يحترق.', 'محد طلع منه. {p=.8}ولا أحد يطفيها.', 'فيه واحد واقف قدام النار. {p=.8}ما يتحرك.'],
    7: ['ما بقى من بيت جارك إلا الجدار.', 'فيه نور يمشي داخل البيت المحروق.', 'كل البيوت طفت. {p=.9}الحين أنت الشباك المنوّر.']
  };
  /* his windows: how many stand in each, at each of the three looks. 9 lifts his hand */
  var HIS = { 1: [[0], [1], [1]], 2: [[2], [1], [9]], 3: [[1, 1], [2, 0], [1, 2]], 4: [[2, 1, 1, 2], [2, 3, 2, 1], [3, 3, 3, 3]] };
  /* who stands in the street: [x, y] of his feet; to: where he walks */
  var OUT = { '2-1': [{ at: [11.6, -11], to: [8.4, -11.5], gone: 1 }], '3-0': [{ at: [3.6, -26] }], '4-1': [{ at: [-5.6, -11] }], '5-1': [{ at: [8.4, -11.7] }], '5-2': [{ at: [4.6, -24] }, { at: [5.5, -31] }], '6-2': [{ at: [8.9, -10.6] }], '7-0': [{ at: [4.7, -30] }, { at: [3.9, -36] }], '7-2': [{ at: [-1.2, -11] }, { at: [6.9, -11] }] };
  var GLSL = [
    'varying vec2 v; uniform sampler2D A, B; uniform vec4 wn[12], ws[12], fg[5], fs[5]; uniform vec3 mul, mul2; uniform float t, dust, fire, flash, burnt, red;',
    'float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }',
    'float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }',
    'float fbm(vec2 p) { return n(p) * .5 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .2; }',
    'float rod(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)) - r; }',
    'float man(vec2 p, float walk, float arm) { float s = sin(walk) * .13 * step(.001, walk); float d = length((p - vec2(0., .925)) * vec2(1.15, 1.)) - .068;',
    '  d = min(d, rod(p, vec2(0., .78), vec2(0., .52), .105)); d = min(d, rod(p, vec2(-.09, .79), vec2(.09, .79), .055)); d = min(d, rod(p, vec2(-.045, .5), vec2(-.05 - s, .03), .048)); d = min(d, rod(p, vec2(.045, .5), vec2(.05 + s, .03), .048));',
    '  d = min(d, rod(p, vec2(-.135, .77), vec2(-.165 + s * .6, .44), .034)); return min(d, rod(p, vec2(.135, .77), mix(vec2(.165 - s * .6, .44), vec2(.25 + .03 * sin(t * 5.), 1.04), arm), .034)); }',
    'void main() {',
    '  vec4 a = texture2D(A, v), b = texture2D(B, v); vec3 la = pow(a.rgb, vec3(2.2)) * mul; float win = pow(b.r, 2.2), sky = pow(b.g, 2.2), far = b.b, z = -16. * log(max(1. - far, 1e-4)); vec3 body = vec3(0.), blaze = vec3(0.); float smoke = 0.;',
    '  for (int i = 0; i < 12; i++) { vec4 q = wn[i]; if (q.z <= 0.) break; vec2 p = (v - q.xy) / q.zw; float in_ = smoothstep(1.02, .96, max(abs(p.x), abs(p.y))), spill = smoothstep(2.6, .9, length(p)); win *= mix(1., ws[i].x, max(in_, spill));',
    '    if (ws[i].y > .5 && in_ > 0.) { float k = 1.; for (int j = 0; j < 3; j++) { if (float(j) + .5 > ws[i].y) break; float x = ws[i].y < 1.5 ? .1 : (float(j) - (ws[i].y - 1.) * .5) * .62; vec2 m = (p - vec2(x + .03 * sin(t * .5 + float(i + j) * 2.), -2.35 - .10 * float(j))) / vec2(1.9, 1.62) * .72; k = min(k, smoothstep(-.012, .03, man(m, 0., j == 0 ? ws[i].z : 0.))); } win *= mix(.045, 1., k); }',
    '    if (ws[i].w > 0.) { vec2 g = p - vec2(.7 * sin(t * .35 + float(i)), -.1); win += ws[i].w * in_ * .5 * exp(-dot(g, g) * 5.); }',
    '    if (fire > 0. && ws[i].w < 0.) { vec2 g = vec2(p.x, p.y + 1.); float f = fbm(vec2(p.x * 1.9 + float(i) * 9., p.y * 1.1 - t * 1.9)), e = smoothstep(1.25, .15, abs(p.x + (f - .5) * .9 * g.y)) * smoothstep(3.4, .1, g.y - f * 2.2) * step(-1., p.y); e *= smoothstep(.25, .7, f + .35 - g.y * .12); blaze += e * mix(vec3(1., .22, .03), vec3(1., .72, .25), e * smoothstep(1.6, 0., g.y)) * 1.5; smoke = max(smoke, smoothstep(2.2, .2, abs(p.x)) * smoothstep(.6, 3., g.y) * smoothstep(14., 4., g.y) * fbm(vec2(p.x * .8, p.y * .5 - t * .8))); } }',
    '  float gust = fbm(vec2(v.x * 3. - t * .10, v.y * 5. + t * .015)), haze = 1. - exp(-z * dust * (.55 + 1.1 * gust));',
    '  vec3 col = la.r * vec3(1., .72, .42) * .55 + la.g * vec3(.25, .72, .62) * .75 + la.b * vec3(1., .30, .07) * 2.4 + win * mul2.r * vec3(1., .70, .36) * .9 + sky * mul2.g * vec3(.05, .16, .13) * .55;',
    '  vec3 air = vec3(.018, .05, .042) * (1. + flash * 2.6 * smoothstep(.2, .9, v.y)) + vec3(.30, .085, .016) * fire * mul.b * smoothstep(.85, .1, v.x) * (.5 + .8 * v.y);',
    '  col = mix(col, vec3(.012, .012, .011), smoke * .75); col = mix(col, air, haze) + blaze * (1. - haze * .5);',
    '  float veil = fbm(vec2(v.x * 2.2 - t * .16, v.y * 3.4 + t * .02)); col = mix(col, vec3(.190, .040, .020) + la.r * vec3(.36, .085, .035), red * .80 * smoothstep(.36, .70, veil) * smoothstep(.72, .12, v.y) * smoothstep(1., 12., z));',
    '  for (int i = 0; i < 5; i++) { vec4 q = fg[i]; if (q.z <= 0. || q.w > far + .012) continue; vec2 p = (v - q.xy) / q.z; if (abs(p.x) > .5 || p.y < -.05 || p.y > 1.2) continue; float k = (1. - smoothstep(-.006, .012, man(vec2(p.x * fs[i].y, p.y), fs[i].x, fs[i].z))) * fs[i].w; col = mix(col, mix(vec3(.004), air, 1. - exp(16. * log(max(1. - q.w, 1e-4)) * dust)), k); }',
    '  for (int i = 0; i < 2; i++) { float s = 26. + 22. * float(i); vec2 p = v * s + vec2(-t * (2.6 + 1.7 * float(i)) + sin(v.y * 9. + t) * .6, t * .35), c = floor(p), f = fract(p) - .5 - .3 * (vec2(h(c), h(c + 9.)) - .5); col += mix(vec3(.32, .27, .19), vec3(.42, .13, .07), red * .6) * la.r * step(.90 - dust * 1.6, h(c + 3.)) * smoothstep(.16, .0, length(f * vec2(.45, 1.))) * .35; }',
    '  if (fire > 0.) { vec2 p = v * 22. + vec2(sin(v.y * 14. + t) * .5, -t * 2.4), c = floor(p), f = fract(p) - .5; col += vec3(1., .4, .08) * step(.965, h(c)) * smoothstep(.13, 0., length(f)) * smoothstep(.5, .15, v.x) * (.5 + .5 * sin(t * 9. + h(c) * 40.)); }',
    '  gl_FragColor = vec4(col, 1.);',
    '}'].join('\n');

  function make() {
    var V4 = function () { return new T3.Vector4(); }, many = function (n) { for (var a = []; a.length < n;) a.push(V4()); return a; }; scene = new T3.Scene();
    u = { A: { value: null }, B: { value: null }, wn: { value: many(W) }, ws: { value: many(W) }, fg: { value: many(F) }, fs: { value: many(F) }, mul: { value: new T3.Vector3() }, mul2: { value: new T3.Vector3() }, t: { value: 0 }, dust: { value: .02 }, fire: { value: 0 }, flash: { value: 0 }, burnt: { value: 0 }, red: LIGHT.U.red };
    var o = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: GLSL })); o.frustumCulled = false; o.renderOrder = -9; scene.add(o);
  }
  function picture(name) { return tex[name] || (tex[name] = new Promise(function (ok, no) { new T3.TextureLoader().load('street/' + name + '.webp', function (x) { x.colorSpace = T3.NoColorSpace; x.generateMipmaps = false; x.minFilter = T3.LinearFilter; ok(x); }, undefined, no); })); }
  function spot(x, y, z) { var p = new T3.Vector3(x, z, -y).project(cam); return [p.x * .5 + .5, p.y * .5 + .5]; }
  /* the street of a day, at its first, second or third look */
  async function show(d, n, c) {
    if (!scene) make(); cam = c; cam.updateMatrixWorld(); d = Math.max(1, Math.min(7, d)); var got = await Promise.all([picture(d + '-a'), picture(d + '-b'), info[d] || fetch('street/' + d + '.json').then(function (r) { return r.json(); })]);
    if (day && day !== d) ['a', 'b'].forEach(function (k) { var o = day + '-' + k; if (tex[o]) { tex[o].then(function (x) { x.dispose(); }); delete tex[o]; } });
    info[d] = got[2]; day = d; look = n % 3; plan = got[2]; u.A.value = got[0]; u.B.value = got[1]; u.dust.value = d === 6 ? .034 : .02 + .006 * d; u.fire.value = d === 6 ? 1 : 0; lamp = lampTo = 1; next = 3 + Math.random() * 4; wait = 9 + Math.random() * 12;
    var his = plan.his.map(function (q) { return q.join(); }), H = (HIS[d] || [])[look] || [], k = 0; wins = plan.win.slice(0, W).map(function (q) { var mine = his.indexOf(q.join()) >= 0; return { q: q, mine: mine, men: mine ? H[k++] || 0 : 0, on: 1, to: 1, walk: 0 }; });
    if (d >= 6) plan.his.forEach(function (q) { if (wins.length < W) wins.push({ q: q, mine: true, men: 0, on: 1, to: 1, walk: d === 6 ? -1 : look === 1 ? 1 : 0 }); });
    wins.forEach(function (w, i) { var q = w.q, a = spot(q[0] - q[3] / 2, q[1], q[2]), b = spot(q[0] + q[3] / 2, q[1], q[2] + q[4]); u.wn.value[i].set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2); }); for (var i = wins.length; i < W; i++) u.wn.value[i].set(0, 0, 0, 0);
    folk = (OUT[d + '-' + look] || []).map(function (o) { return { x: o.at[0], y: o.at[1], to: o.to, gone: o.gone, k: 1, step: 0, stay: o.to ? 1.2 : 1e9 }; });
  }
  function passer() { // somebody crosses. The later the day, the more likely he stops half way
    var far = Math.random() < .45, s = Math.random() < .5 ? -1 : 1, y = far ? -26 - Math.random() * 10 : -11.05; folk.push({ x: far ? 4.6 - s * 1.9 : -s * 15, y: y, to: [far ? 4.6 + s * 1.9 : s * 15, y], gone: 1, k: far ? 0 : 1, step: .1, stay: 0, halt: Math.random() < day * .12 ? .25 + Math.random() * .5 : 9 });
  }
  function tick(dt) {
    if (!plan) return; t += dt; u.t.value = t; if ((next -= dt) < 0) { // something small, again and again
      next = 5 + Math.random() * 7; var r = Math.random(), w = wins[Math.random() * wins.length | 0]; if (r < .45 && folk.length < F && day !== 5) passer(); else if (r < .75 && w && w.walk >= 0 && !w.mine) { w.to = w.to > .5 ? .03 : 1; } else if (r < .9) lampTo = .15; else if (w && !w.mine && w.walk >= 0) w.men = w.men ? 0 : 1;
    }
    if (lampTo < 1 && Math.random() < dt * 1.5) lampTo = 1; lamp += (lampTo - lamp) * Math.min(1, dt * 14); if ((wait -= dt) < 0) { wait = 16 + Math.random() * 22; flash = 1; } flash = Math.max(0, flash - dt * .7);
    u.flash.value = flash * flash * (.6 + .4 * Math.sin(t * 23)); var f = plan.top, burn = .82 + .12 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + .06 * Math.sin(t * 17); u.mul.value.set(.96 + .04 * Math.sin(t * 13) * Math.sin(t * 2.3), lamp * (.97 + .03 * Math.sin(t * 47)), burn); u.mul2.value.set(1, 1 + u.flash.value * 1.6, 0);
    wins.forEach(function (w, i) { w.on += (w.to - w.on) * Math.min(1, dt * 9); u.ws.value[i].set(w.on, w.men === 9 ? 1 : w.men, w.men === 9 ? Math.max(0, Math.min(1, Math.sin(t * .8 - .6) * 2)) : 0, w.walk); });
    folk = folk.filter(function (m) {
      if (m.stay > 0) m.stay -= dt; else if (m.to) { var dx = m.to[0] - m.x, dy = m.to[1] - m.y, d = Math.hypot(dx, dy), v = 1.05 * dt; if (m.halt < 9 && !m.way) m.way = d; if (m.way && d < m.way * (1 - m.halt)) { m.halt = 9; m.way = 0; m.stay = 5 + Math.random() * 5; m.step = 0; } else if (d < v) { m.to = null; m.out = m.gone; m.step = 0; } else { m.x += dx / d * v; m.y += dy / d * v; m.step += dt * 6.2; m.side = Math.abs(dx) > Math.abs(dy); } }
      m.k += ((m.out ? 0 : 1) - m.k) * Math.min(1, dt * 2.5); return !(m.out && m.k < .03);
    });
    for (var i = 0; i < F; i++) { var m = folk[i], q = u.fg.value[i]; if (!m) { q.set(0, 0, 0, 0); continue; } var low = m.y < -9 && m.y > -13 ? -.31 : -.45, a = spot(m.x, m.y, low), b = spot(m.x, m.y, low + 1.74), z = -m.y - .17; q.set(a[0], a[1], b[1] - a[1], 1 - Math.exp(-(z - .25) / 16)); u.fs.value[i].set(m.stay > 0 || !m.to ? 0 : m.step + .01, m.side && m.step ? 1.5 : 1.05, 0, m.k); }
  }
  return { SAY: SAY, show: show, tick: tick, get scene() { return scene; }, get state() { return { day: day, look: look, wins: wins, folk: folk }; }, passer: passer };
})();
