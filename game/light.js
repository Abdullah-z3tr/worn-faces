/* The light of the flat. No colour of light is frozen into the rooms: for every place the pictures only say how much of each lamp reaches it
   (blender/scripts/bake.py, "lit"), and here each lamp gets its colour, its strength and its small unrest, and the day goes round.
   hour: 0 morning, 1 afternoon, 2 dusk, 3 night, and everything between. */
window.LIGHT = (function () {
  var V3 = THREE.Vector3, C = function (h) { return new THREE.Color(h); }, now = 0, want = 0, t = 0, U = {}, late = 0, red = .5, follow = [], held = null;
  /* five lamps in each room, and what comes from everywhere (amb), each as [colour, strength] at every hour; a lamp called tv shines with whatever is on the screen.
     sun: colour, strength, height above the ground and side it comes from, in degrees. shade: the colour that dark places have. high: what bright places lean to.
     Each room is known by its colour: mine amber against teal, the hall honey against dark green, the kitchen copper against olive, the corridor blue with one red line under the nailed door */
  var ROOMS = {
    myroom: {
      lamps: ['sky', 'lamp', 'tv', 'way', 'back'], screen: 'TV',
      hours: [
        { sky: ['#ffe0c0', .66], sun: ['#ff9440', 7.5, 31, 13], back: ['#ffb07a', .85], lamp: ['#ff8a35', 0], tv: .22, way: ['#1fb5a0', .34], amb: ['#4a9490', .28], glass: ['#ffeed8', '#ffc48c', 1.9], shade: '#123c3c', high: '#ffeed8', gain: 1.42, sat: 1.10, con: .32, dust: 1, fire: .55 },
        { sky: ['#e2b48c', .62], sun: ['#ff8440', 7.5, 20, -9], back: ['#d08a60', .85], lamp: ['#ff8a35', 0], tv: .30, way: ['#1fb5a0', .30], amb: ['#5c7c88', .34], glass: ['#ffd2a0', '#e08a50', 1.2], shade: '#2a3038', high: '#ffdcb4', gain: 1.30, sat: 1.00, con: .28, dust: 1.35, fire: .6 },
        { sky: ['#8a74a8', .62], sun: ['#e0603c', 1.9, 8, -3], back: ['#a8506a', .34], lamp: ['#ff7a2c', 1.7], tv: .42, way: ['#1aa39a', .34], amb: ['#54548c', .30], glass: ['#5c4c86', '#d8785e', 1.05], shade: '#241f4a', high: '#ffd2a6', gain: 1.50, sat: 1.00, con: .28, dust: .8, fire: 1.5 },
        { sky: ['#1f6a78', .16], sun: ['#2a8aa0', 0, 8, 0], back: ['#1b6f86', 0], lamp: ['#ff7422', .74], tv: .80, way: ['#04a39c', .8], amb: ['#17606a', .15], glass: ['#08262e', '#0d3f46', .6], shade: '#032c33', high: '#f4e2cc', gain: 1.42, sat: 1.02, con: .26, dust: .25, fire: 1.4 }
      ],
      /* the window: x of the pane, from y to y, from z to z; the boards nailed over it: height and slant */
      window: { x: -7.70, y0: 5.55, y1: 6.75, z0: .55, z1: 2.15, mid: 6.15, boards: [[.78, 3], [1.03, -5], [1.31, 2], [1.60, -3], [1.88, 6]] },
      shade: [-7.12, 7.96, 1.08], // the shade of the lamp, which glows by itself
      /* what stands in the way of the sun: x, y, z from and to */
      solid: [[-4.97, 6.15, -.1, -3.37, 8.13, .44], [-5.98, 4.2, 0, -4.5, 4.76, 2.14]],
      /* where the lamps are, for whoever sits among them: x, y, height, how far one feels it */
      at: { sky: [-7.5, 6.15, 1.4, 1.6], lamp: [-7.12, 7.96, 1.08, .55], tv: [-6.24, 7.8, .9, .62], way: [-1.7, 4.85, .5, .9] }
    },
    hall: {
      lamps: ['lamp', 'tv', 'way', 'gap', 'candle'], screen: 'TVN',
      hours: [
        { lamp: ['#ffb45c', 1.0], tv: .30, way: ['#ffd9a8', .85], gap: ['#22c0a4', .55], candle: ['#ff8a3c', .4], amb: ['#6a8a70', .30], shade: '#17362c', high: '#ffeccc', gain: 1.42, sat: 1.10, con: .30, fire: .55 },
        { lamp: ['#ffa24a', 1.05], tv: .36, way: ['#f2904c', .85], gap: ['#22b09a', .55], candle: ['#ff8a3c', .5], amb: ['#807458', .32], shade: '#2c2c22', high: '#ffdeb0', gain: 1.36, sat: 1.04, con: .28, fire: .6 },
        { lamp: ['#ff9238', 1.15], tv: .50, way: ['#9468b4', .85], gap: ['#1fae9c', .7], candle: ['#ff7f2e', .9], amb: ['#54527c', .30], shade: '#251f42', high: '#ffd4a0', gain: 1.40, sat: 1.04, con: .28, fire: 1.4 },
        { lamp: ['#e39a40', .50], tv: 1.35, way: ['#1b6f86', .30], gap: ['#18a58f', .9], candle: ['#ff7a28', 1.0], amb: ['#1f6450', .20], shade: '#0a2a22', high: '#f6e2ba', gain: 1.42, sat: 1.06, con: .26, fire: 1.4 }
      ],
      at: { lamp: [2.6, 2, 1.9, 1.0], tv: [3.13, 3.8, 1.3, .7], way: [0, 3.05, 1.2, 1.0], gap: [.6, .05, .1, .25] }
    },
    kitchen: {
      lamps: ['lamp', 'win', 'way', 'candle', 'stove'],
      hours: [
        { lamp: ['#ff9a5c', .80], win: ['#f2eec4', 1.0], way: ['#ffc27c', .6], candle: ['#ff8a3c', .4], stove: ['#ffa468', .25], amb: ['#7a8f5e', .32], shade: '#202f16', high: '#fff0d2', gain: 1.36, sat: 1.10, con: .30, fire: .55 },
        { lamp: ['#f28a50', .90], win: ['#ffa256', 1.1], way: ['#f0a05a', .6], candle: ['#ff8a3c', .5], stove: ['#ff9a5c', .3], amb: ['#86784a', .32], shade: '#2f2b14', high: '#ffdcae', gain: 1.32, sat: 1.04, con: .28, fire: .6 },
        { lamp: ['#ee7440', 1.25], win: ['#8c6680', .75], way: ['#e08a48', .5], candle: ['#ff7f2e', .9], stove: ['#e8703c', .4], amb: ['#4d4660', .30], shade: '#261c36', high: '#ffcfa4', gain: 1.40, sat: 1.04, con: .28, fire: 1.4 },
        { lamp: ['#cf663c', .72], win: ['#1a6474', .55], way: ['#c98a40', .28], candle: ['#ff7a28', 1.0], stove: ['#c8603a', .35], amb: ['#43662f', .20], shade: '#1a2612', high: '#f6dcb8', gain: 1.42, sat: 1.06, con: .26, fire: 1.4 }
      ],
      at: { lamp: [2.45, 6.57, 1.8, 1.0], win: [2.97, 8.6, 1.86, .8], way: [.65, 4.2, 1.2, .7], stove: [4.95, 6.5, 1.6, .3] }
    },
    corridor: {
      lamps: ['lamp', 'hall', 'room', 'gap', 'none'],
      hours: [
        { lamp: ['#f2a868', .30], hall: ['#ffbe72', .8], room: ['#d9e2dc', .66], gap: ['#d2432a', .7], none: ['#000', 0], amb: ['#4f86a8', .46], shade: '#142c40', high: '#ffe8cc', gain: 1.40, sat: 1.10, con: .28, fire: .55 },
        { lamp: ['#f0a060', .35], hall: ['#f2983f', .8], room: ['#e0a47c', .66], gap: ['#d2432a', .8], none: ['#000', 0], amb: ['#5a7a9c', .46], shade: '#232a38', high: '#ffd8ae', gain: 1.36, sat: 1.04, con: .28, fire: .6 },
        { lamp: ['#e88c4c', .50], hall: ['#f08c3c', .8], room: ['#76669e', .70], gap: ['#d03a22', 1.2], none: ['#000', 0], amb: ['#434f92', .40], shade: '#1e1b48', high: '#ffcfa6', gain: 1.42, sat: 1.04, con: .28, fire: 1.4 },
        { lamp: ['#b8703e', .26], hall: ['#dc8e3a', .45], room: ['#1f7a9c', .6], gap: ['#c23c24', 1.8], none: ['#000', 0], amb: ['#1d5078', .27], shade: '#0a2036', high: '#f0dcc4', gain: 1.46, sat: 1.06, con: .26, fire: 1.4 }
      ],
      at: { lamp: [-1.4, 2.75, 2.4, .6], hall: [-.1, 3.05, 1.2, 1.0], room: [-1.6, 4.85, 1.2, 1.0], gap: [-.8, .05, .1, .3] }
    }
  };
  function place(x, y) { return x > -1.62 && x <= -.06 ? 'corridor' : x <= -1.62 ? 'myroom' : y > 4.1 ? 'kitchen' : 'hall'; }
  for (var id in ROOMS) { ROOMS[id].u = { L: { value: [0, 1, 2, 3, 4, 5].map(function () { return new V3(); }) } }; ROOMS[id].now = {}; ROOMS[id].hours.forEach(function (q) { if (q.dust === undefined) q.dust = 0; }); }
  ['cSun', 'sunDir', 'cShade', 'glassA', 'glassB'].forEach(function (k) { U[k] = { value: new V3() }; }); U.time = { value: 0 }; U.pane = { value: null }; U.red = { value: 0 }; U.dots = { value: 1 };

  /* the window with its boards, white where the sun comes through. Its small copies are the soft edges further into the room */
  function pane(w) {
    var o = document.createElement('canvas'), g = o.getContext('2d'), W = w.y1 - w.y0 + 1., Z = w.z1 - w.z0 + 1.; o.width = o.height = 256; g.fillRect(0, 0, 256, 256); g.scale(256 / W, 256 / Z); g.translate(-(w.y0 - .5), w.z1 + .5); g.fillStyle = '#fff'; g.fillRect(w.y0, -w.z1, w.y1 - w.y0, w.z1 - w.z0); g.fillStyle = '#000'; g.fillRect(w.mid - .022, -w.z1, .044, w.z1 - w.z0);
    w.boards.forEach(function (b) { g.save(); g.translate(w.mid, -b[0]); g.rotate(-b[1] * Math.PI / 180); g.fillRect(-1, -.075, 2, .15); g.restore(); }); var x = new THREE.CanvasTexture(o); x.colorSpace = THREE.NoColorSpace; return x;
  }
  /* is this place in the sun: back along the ray to the window, between the boards, past the bed */
  function sunCode(r) {
    var w = r.window, n = function (v) { return v.toFixed(4); };
    return ['uniform vec3 sunDir; uniform vec3 cSun;',
      'float slab(vec3 p, vec3 d, vec3 a, vec3 b) { vec3 q = 1. / d, u = (a - p) * q, v = (b - p) * q, lo = min(u, v), hi = max(u, v); float s = max(lo.x, max(lo.y, lo.z)), e = min(hi.x, min(hi.y, hi.z)); return step(max(s, .03), e); }',
      'uniform sampler2D pane; float off_(vec3 p) { return (p.x - ' + n(w.x) + ') / max(sunDir.x, .05); } vec2 onPane(vec3 p) { vec3 q = p - sunDir * off_(p); return (vec2(-q.z, q.y) - vec2(' + n(w.y0 - .5) + ', ' + n(w.z0 - .5) + ')) / vec2(' + n(w.y1 - w.y0 + 1.) + ', ' + n(w.z1 - w.z0 + 1.) + '); }',
      'float opening(vec3 p, float wide) { float k = off_(p); if (k < 0.) return 0.; vec2 h = onPane(p); if (h.x < 0. || h.y < 0. || h.x > 1. || h.y > 1.) return 0.; return textureLod(pane, h, log2(1. + (wide + k * .011) * 120.)).r; }',
      'float sunlit(vec3 p) { float m = opening(p, .004); if (m <= 0.) return 0.; ' + r.solid.map(function (b) { return 'm *= 1. - slab(p, -sunDir, vec3(' + [b[0], b[2], -b[4]].map(n) + '), vec3(' + [b[3], b[5], -b[1]].map(n) + '));'; }).join(' ') + ' return m; }'].join('\n');
  }
  U.pane.value = pane(ROOMS.myroom.window);
  /* a surface of a room. c: its own colours; a: the first three lamps; b: two more, and hollows. Only my room has the sun, the shade of the lamp and the open computer */
  var MINE = 'k0 = vAt - vec3(-2.2, .95, -7.4); l -= b.r * L[3] * .55 * exp(-2. * dot(k0, k0)); float f = dot(normalize(vWay), -sunDir); if (f > 0. && cSun.r > .01) l += cSun * f * sunlit(vAt); k0 = vAt - vec3(SHADE); if (length(k0.xz) < .125 && abs(k0.y) < .1) l += cShade * (1.15 - 3.2 * abs(k0.y + .02)); l += L[1] * .55 * exp(-7. * dot(k0, k0));',
    DESK = 'if (vWay.x < -.5 && abs(vAt.x + 1.96) < .06 && abs(vAt.z + 7.42) < .143 && abs(vAt.y - .865) < .088) totalEmissiveRadiance = L[3] * (.55 + .35 * step(.5, fract(vAt.y * 45.)) * step(-7.46, vAt.z));';
  function skin(id, c, a, b) {
    var r = ROOMS[id], m = new THREE.MeshLambertMaterial({ map: c, emissive: 0xffffff, emissiveMap: a }), mine = id === 'myroom'; a.colorSpace = b.colorSpace = THREE.NoColorSpace;
    m.onBeforeCompile = function (s) {
      for (var k in U) s.uniforms[k] = U[k]; s.uniforms.mapB = { value: b }; s.uniforms.L = r.u.L;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vWay;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz; vWay = mat3(modelMatrix) * objectNormal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vWay; uniform sampler2D mapB; uniform vec3 L[6], cShade;\n' + (mine ? sunCode(r) : ''))
        .replace('#include <emissivemap_fragment>', '{ vec3 a = texture2D(emissiveMap, vEmissiveMapUv).rgb, b = texture2D(mapB, vEmissiveMapUv).rgb, k0; a *= a; b *= b; vec3 l = a.r * L[0] + a.g * L[1] + a.b * L[2] + b.r * L[3] + b.g * L[4] + b.b * L[5]; ' + (mine ? MINE.replace('SHADE', [r.shade[0], r.shade[2], -r.shade[1]].map(function (v) { return v.toFixed(3); })) : '') + ' totalEmissiveRadiance = diffuseColor.rgb * l; ' + (mine ? DESK : '') + ' }');
    };
    m.customProgramCacheKey = function () { return mine ? 'mine' : 'room'; }; return m;
  }
  /* something that is not in the pictures and still takes its light from a lamp of its room: the crystals, the glass */
  function goes(m, id, lamp, k) { follow.push([m, id, lamp, k]); return m; }
  /* what is behind the boards: a sky full of dust that goes by */
  function glass() {
    return new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 p; void main() { vec4 q = modelMatrix * vec4(position, 1.); p = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: 'varying vec3 p; uniform vec3 glassA, glassB; uniform float time, red; float h(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }\nvoid main() { vec2 q = vec2(-p.z, p.y); float d = n(q * vec2(1.6, 3.) + vec2(time * .5, time * .04)) * .6 + n(q * vec2(5., 8.) + vec2(time * 1.2, 0.)) * .4; vec3 c = mix(glassB, glassA, smoothstep(.5, 2.2, p.y)); c = mix(c, vec3(.62, .16, .09) * dot(c, vec3(.45, .45, .2)), red * (.18 + .55 * smoothstep(.45, .85, d)) * smoothstep(2.3, .6, p.y)); gl_FragColor = vec4(c * (.62 + .7 * d), 1.); }' });
  }
  /* grains of dust, seen only where the sun falls */
  function motes(id) {
    var r = ROOMS[id], n = 260, P = new Float32Array(n * 3), S = new Float32Array(n), g = new THREE.BufferGeometry(); for (var i = 0; i < n; i++) { P[i * 3] = -7.6 + Math.random() * 4.6; P[i * 3 + 1] = Math.random() * 2.2; P[i * 3 + 2] = -(5 + Math.random() * 3); S[i] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1));
    var o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float seed; uniform float time, dots; varying float k;\n' + sunCode(r) + '\nvoid main() { vec3 p = position; p.x += .25 * sin(time * .11 + seed * 40.); p.y = mod(p.y + time * (.012 + .02 * seed) + .06 * sin(time * .3 + seed * 90.), 2.2); p.z += .2 * sin(time * .13 + seed * 70.); k = opening(p, .01) * (.35 + .65 * pow(.5 + .5 * sin(time * (.8 + seed * 2.) + seed * 50.), 3.)); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = dots * min(1.1, (.9 + 1.2 * seed) / max(.6, -q.z)); }',
      fragmentShader: 'uniform vec3 cSun; varying float k; void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)) * k; if (a < .01) discard; gl_FragColor = vec4(cSun * .22 * a, 1.); }' })); o.frustumCulled = false; return o;
  }
  /* ---- the hour */
  function lin(q, w) { var c = C(q[0]); return new V3(c.r, c.g, c.b).multiplyScalar(w === undefined ? q[1] : w); }
  function between(L, f) { var i = Math.min(L.length - 2, Math.max(0, Math.floor(now))), k = Math.min(1, now - i); return f(L[i]).lerp(f(L[i + 1]), k); }
  function number(L, f) { var i = Math.min(L.length - 2, Math.max(0, Math.floor(now))), k = Math.min(1, now - i); return f(L[i]) + (f(L[i + 1]) - f(L[i])) * k; }
  function shown(css) { var c = C(css); c.convertLinearToSRGB(); return new V3(c.r, c.g, c.b); }
  function screen(r, tv, dt) { // the light of a television is whatever it shows
    if ((r.wait = (r.wait || 0) - dt) > 0) return; r.wait = .09; if (!r.eye) { var o = document.createElement('canvas'); o.width = 8; o.height = 5; r.eye = o.getContext('2d', { willReadFrequently: true }); r.seen = C('#4d7dff'); }
    r.eye.drawImage(tv.canvas, 0, 0, 8, 5); var d = r.eye.getImageData(0, 0, 8, 5).data, R = 0, g = 0, b = 0; for (var i = 0; i < 160; i += 4) { R += d[i]; g += d[i + 1]; b += d[i + 2]; }
    R /= 10200; g /= 10200; b /= 10200; var v = Math.min(1.3, .25 + 2.2 * (R + g + b) / 3), m = Math.max(R, g, b, .02); r.seen.setRGB(v * (.012 + .10 * R / m), v * (.105 + .13 * g / m), v * (.44 + .18 * b / m)); // always a blue screen, with something of the picture in it
  }
  var cool = new V3(), H = {};
  function tick(dt, x, y) {
    t += dt; U.time.value = t % 2000; var go = want - now, id, r, L; now += Math.sign(go) * Math.min(Math.abs(go), dt * .16);
    // the later the day of the seven, the colder every lamp, and the worse the bulbs
    cool.set(1 - .20 * late, 1 + .01 * late, 1 + .20 * late); var bad = .93 - .05 * late;
    var shake = .93 + .05 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + .03 * Math.sin(t * 23) + (Math.sin(t * .61) * Math.sin(t * .23) > bad ? -.35 * Math.random() : 0), gust = .90 + .10 * Math.sin(t * .37) * Math.sin(t * .83 + 1), flame = .88 + .12 * Math.sin(t * 8.7) * Math.sin(t * 3.1), slow = .86 + .14 * Math.sin(t * .9) * Math.sin(t * .37 + 2);
    var MOVES = { lamp: shake, candle: flame, gap: slow, sky: gust, back: gust, win: gust, hall: shake };
    for (id in ROOMS) { r = ROOMS[id]; L = r.hours; if (r.screen && window[r.screen]) screen(r, window[r.screen], dt);
      r.lamps.concat('amb').forEach(function (k, i) { var v = r.u.L.value[i]; if (k === 'tv') { var n = number(L, function (q) { return q.tv; }); r.seen ? v.set(r.seen.r * n, r.seen.g * n, r.seen.b * n) : v.set(0, 0, 0); } else v.copy(between(L, function (q) { return lin(q[k]); })).multiply(cool).multiplyScalar(MOVES[k] || 1); r.now[k] = v; }); }
    L = ROOMS.myroom.hours; U.cShade.value.copy(between(L, function (q) { return lin(q.lamp, 1.5 * Math.min(1, q.lamp[1] * 3)); })).multiplyScalar(shake); U.cSun.value.copy(between(L, function (q) { return lin(q.sun); })).multiply(cool).multiplyScalar(gust); U.red.value = red;
    U.glassA.value.copy(between(L, function (q) { return lin([q.glass[0]], q.glass[2]); })).multiply(cool); U.glassB.value.copy(between(L, function (q) { return lin([q.glass[1]], q.glass[2]); })).multiply(cool); H.dust = number(L, function (q) { return q.dust; });
    var up = number(L, function (q) { return q.sun[2]; }) * Math.PI / 180, to = (number(L, function (q) { return q.sun[3]; }) + 1.2 * Math.sin(t * .05)) * Math.PI / 180; U.sunDir.value.set(Math.cos(up) * Math.cos(to), -Math.sin(up), -Math.cos(up) * Math.sin(to));
    follow.forEach(function (q) { var v = ROOMS[q[1]].now[q[2]]; q[0].emissive.setRGB(v.x * q[3], v.y * q[3], v.z * q[3]); });
    // the last touch belongs to the room one stands in, and slides from one to the next
    L = ROOMS[place(x, y)].hours; var k = H.gain ? 1 - Math.exp(-dt * 3.2) : 1, a = between(L, function (q) { return shown(q.shade); }), b = between(L, function (q) { return shown(q.high); }); a.lerp(new V3(.10, .20, .24), .18 * late);
    H.shade = (H.shade || a.clone()).lerp(a, k); H.high = (H.high || b.clone()).lerp(b, k); ['gain', 'sat', 'con'].forEach(function (n) { var v = number(L, function (q) { return q[n]; }); H[n] = (H[n] || v) + (v - (H[n] || v)) * k; });
  }
  /* what a man at this place feels: the strongest lamp, the second, and the rest from everywhere. d: where it comes from */
  function at(x, y, h, candle, flicker) {
    var r = ROOMS[place(x, y)], R = [], rest = r.u.L.value[5].clone().multiplyScalar(.9), one = new V3(1, 1, 1), d, l;
    for (var k in r.at) { var q = r.at[k]; d = new V3(q[0] - x, q[2] - h, -(q[1] - y)); l = d.length(); R.push({ d: d.divideScalar(l), c: r.now[k] ? r.now[k].clone().multiplyScalar(q[3] * 2.2 / (l * l + .45)) : new V3() }); }
    if (candle) { d = new V3(candle[0] - x, candle[2] - h, -(candle[1] - y)); l = d.length(); R.push({ d: d.divideScalar(l), c: lin(['#ff8a3c', number(r.hours, function (q) { return q.fire; }) * flicker / (l * l + .35)]) }); } // his own candle, from below
    R.sort(function (a, b) { return b.c.dot(one) - a.c.dot(one); }); for (var i = 2; i < R.length; i++) rest.addScaledVector(R[i].c, .35); return { a: R[0], b: R[1], rest: rest };
  }
  function sum(x, y, h) { var q = at(x, y, h); return q.a.c.clone().multiplyScalar(.7).addScaledVector(q.b.c, .5).add(q.rest); } // for a flat thing on a wall or the floor
  if (/[?&]look\b/.test(location.search)) addEventListener('keydown', function (e) { if (e.code === 'KeyT' && !e.repeat) want = held = (Math.round(want) + 1) % 4; }); // only while trying the colours: T turns the hour
  return { ROOMS: ROOMS, U: U, H: H, skin: skin, glass: glass, motes: motes, goes: goes, sunCode: sunCode, tick: tick, at: at, sum: sum, place: place,
    /* the red storm outside is a trace, never a wash: a veil in the window, dust in the street. It is at its thickest in the middle of the week */
    day: function (n) { late = (Math.max(1, Math.min(7, n)) - 1) / 6; red = [.40, .55, .75, .90, .80, .60, .30][Math.max(1, Math.min(7, n)) - 1]; }, get red() { return red; },
    go: function (h, quick) { if (held !== null) return; want = h; if (quick) now = h; }, hold: function (h) { held = h; if (h !== null) want = now = h; }, get hour() { return want; }, get now() { return now; } };
})();
