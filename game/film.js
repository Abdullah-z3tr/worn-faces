/* The films at the end. The street before the door and the town behind it stand here as they are after the seventh night, and the camera goes once through them without a cut:
   from the door up over the street, over the roofs, across the square and back down. Who walks where, whose steps end where and which lamp still burns all come from what was decided in the game.
   Two things are told here that the game never tells before: everybody's steps stay in the dust, and the shadow of a stranger falls towards the sun.
   The town is made by blender/scripts/city_web.py, its colours are those of the approved stills (city.py, end-look.py). Places are written as in Blender: x, y, height. */
window.FILM = (function () {
  var E = window.ENG, V3 = THREE.Vector3, V2 = THREE.Vector2, V4 = THREE.Vector4, C = null, U = null, rt = null, small = {}, flat = null, quad = null, pass = {}, sheet = 'city/';
  function rad(d) { return d * Math.PI / 180; }
  function hex(h) { return new V3(1, 3, 5).fromArray([1, 3, 5].map(function (i) { return Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2); })); }
  function raw(h) { return new V3().fromArray([1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; })); }
  function v(a) { return new V3(a[0], a[2], -a[1]); } // from Blender's way of writing a place to the page's
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }

  /* ---- what each ending looks like. sun: from where (round, high), colour, strength. sky: the light from everywhere. lit: how many windows have a light. dust: how much lies on things, tint: its colour.
     air: how thick, lies: how high, a and b: its colour away from the sun and towards it. shade, high: what the dark and the bright lean to */
  var LOOKS = {
    alone: { sun: [190, 38, [.36, .80, .88], 1.5], sky: [.018, .085, .105], lit: .035, dust: .85, tint: [.25, .17, .14], work: 20, mine: 110, air: .0062, lies: 16, a: '#0c3f47', b: '#1c6a70', heaven: ['#1b5d63', '#031216', 5], shade: '#04262c', high: '#ffe2b4', gain: 2.6, tone: .55, sat: 1.16, con: .34, wall: 0 },
    carried: { sun: [187, 20, [1, .57, .31], 5], sky: [.20, .17, .31], lit: .10, dust: .95, tint: [.36, .17, .10], work: 6, mine: 42, air: .0043, lies: 20, a: '#7d6a86', b: '#f0a878', heaven: ['#f3b487', '#5d5a86', 5], shade: '#2b2350', high: '#ffe0b4', gain: 1.75, tone: .42, sat: 1.16, con: .34, wall: 0 },
    innocent: { sun: [186, 25, [1, .42, .18], 3.4], sky: [.15, .15, .24], lit: .05, dust: 1, tint: [.38, .16, .085], work: 5, mine: 0, air: .0062, lies: 24, a: '#54404e', b: '#dd7a3c', heaven: ['#cf7440', '#43394f', 5], shade: '#1b2036', high: '#ffd6a6', gain: 1.9, tone: .50, sat: 1.14, con: .38, wall: 0 },
    together: { sun: [190, 31, [1, .83, .60], 4.6], sky: [.30, .40, .50], lit: .05, dust: .70, tint: [.42, .22, .12], work: 0, mine: 0, air: .0021, lies: 15, a: '#7ba3b6', b: '#f3c48c', heaven: ['#f3cf9c', '#4f8db4', 11], shade: '#12324a', high: '#fff0d4', gain: 1.5, tone: .36, sat: 1.30, con: .42, wall: 1 }
  };

  /* ---- light and surfaces */
  var SEEN = [ // how much sun and sky reach a place
    'uniform highp sampler2DShadow nearD, farD, manD, impD; uniform highp sampler3D skyA, skyB, townA, townB; uniform mat4 nearM, farM, manM, impM; uniform vec3 sun, sunC, skyC, tint; uniform vec3 aLo, aHi, bLo, bHi; uniform vec2 people;',
    'float dark(highp sampler2DShadow d, mat4 m, vec3 p, float e) { vec3 q = (m * vec4(p.x, p.z, -p.y, 1.)).xyz * .5 + .5; if (any(lessThan(q, vec3(.002))) || any(greaterThan(q, vec3(.998)))) return -1.; q.z -= e; return (textureLod(d, q + vec3(.0002, .0006, 0.), 0.) + textureLod(d, q + vec3(-.0006, .0002, 0.), 0.) + textureLod(d, q + vec3(.0006, -.0002, 0.), 0.) + textureLod(d, q + vec3(-.0002, -.0006, 0.), 0.)) * .25; }',
    'float sunny(vec3 p) { float a = dark(nearD, nearM, p, .0004); if (a < 0.) a = dark(farD, farM, p, .0007); return a < 0. ? 1. : a; }',
    'vec4 cell(highp sampler3D t, vec3 p, vec3 lo, vec3 hi) { vec3 n = vec3(textureSize(t, 0)); return textureLod(t, ((p - lo) / (hi - lo) * (n - 1.) + .5) / n, 0.); }',
    // xyz: light thrown back by what the sun shines on, w: how much sky
    'vec4 round_(vec3 p, vec3 n) { vec3 i = min(p - aLo, aHi - p), j = min(p - bLo, bHi - p); float a = clamp(min(i.x, min(i.y, i.z + 1.)) / 1.5, 0., 1.), b = clamp(min(j.x, min(j.y, j.z + 3.)) / 12., 0., 1.); vec4 o = vec4(vec3(.03, .02, .015), .55 + .45 * n.z);',
    '  if (a < 1. && b > 0.) { vec4 s = cell(townA, p, bLo, bHi); vec3 c = cell(townB, p, bLo, bHi).rgb; o = mix(o, vec4(c * c * .25, max(.02, s.x + dot(s.yzw * 2. - 1., n))), b); } if (a > 0.) { vec4 s = cell(skyA, p, aLo, aHi); vec3 c = cell(skyB, p, aLo, aHi).rgb; o = mix(o, vec4(c * c * .25, max(.02, s.x + dot(s.yzw * 2. - 1., n))), a); } return o; }', ''].join('\n');
  var VERT = ['attribute vec3 nrm; attribute vec4 col; attribute vec4 how; varying vec3 vP, vN; varying vec4 vC; varying vec2 vK, vT; varying float vW; uniform float now;',
    'void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = vec3(w.x, -w.z, w.y); vec3 n = mat3(modelMatrix) * nrm; vN = vec3(n.x, -n.z, n.y); vC = col; vK = vec2(floor(how.x * 255. + .5), how.y); vT = how.zw; vW = how.x;',
    '#ifdef STEPS', '  vN = vec3(0., 0., 1.);', '#endif', '  gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n');
  var FRAG = ['varying vec3 vP, vN; varying vec4 vC; varying vec2 vK, vT; varying float vW; uniform sampler2D worn, lampsD, pic; uniform vec4 lamp[3]; uniform vec3 lampC[3]; uniform vec4 inside; uniform vec3 insideC; uniform float dustK, lit, now, mine;', SEEN,
    'float ramp(float x, float a, float b) { return clamp((x - a) / (b - a), 0., 1.); }',
    'float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }',
    'float edge(float f, float a, float b, float w) { return smoothstep(a - w, a + w, f) * (1. - smoothstep(b - w, b + w, f)); }',
    'void main() {',
    '  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), P = vP, c = pow(vC.rgb, vec3(2.2)), glow = vec3(0.); if (P.z < -.438 && P.z > -.449 && P.y < -3.95 && P.y > -10.2) N = vec3(0., 0., 1.); float kind = 0., shine = 0.; vec2 q = abs(N.z) > .6 ? P.xy : vec2(abs(N.x) > abs(N.y) ? P.y : P.x, P.z); q += vK.y * 7.;',
    '#ifdef STEPS', '  if (now < vW) discard; c = tint * .42; kind = 5.; float seen = clamp((now - vW) * 3.5, 0., 1.);', '#endif',
    '#ifdef PICTURE', '  vec4 t = texture2D(pic, vT); if (t.a < .5) discard; c = t.rgb; kind = 5.; N = normalize(vec3(0., -.5, .8));', '#endif',
    '  {', '#if KIND == 0', '  c *= 1. + vC.a * (texture2D(worn, q * vec2(1.1, .55)).r - .5) * 2.4;',
    '#elif KIND == 1 || KIND == 6', '  float a = texture2D(worn, q * .1375).r, s = texture2D(worn, vec2(q.x * .82, q.y * .045) + .37).r, l = KIND == 6 ? 0. : ramp(P.z, 1.5, -.4), g = texture2D(worn, q * 1.3).g; vec3 b = c; c = b * mix(.66, 1.18, ramp(a, .35, .68)); if (KIND == 1) c = mix(c, b * .36, ramp(s, .50, .72) * step(abs(N.z), .6)); c = mix(c, b * mix(.30, .62, ramp(texture2D(worn, q * .5).r, .3, .7)), l);',
    '#if KIND == 1', '    float hole = ramp(texture2D(worn, q * .11 + .61).r + (g - .5) * .10, .655, .675); vec2 r = q / vec2(.24, .082); r.x += .5 * mod(floor(r.y), 2.); vec2 e = fract(r), w = fwidth(r); float m = max(1. - smoothstep(.03, .05 + w.x, min(e.x, 1. - e.x)), 1. - smoothstep(.08, .12 + w.y, min(e.y, 1. - e.y))); m = mix(m, .25, clamp(max(w.x, w.y) * 1.2, 0., 1.)); c = mix(c, mix(mix(vec3(.21, .085, .055), vec3(.13, .06, .045), h3(vec3(floor(r), 3.))), vec3(.20, .18, .15), m), hole);', '#endif',
    '    c = mix(c, vec3(.02, .018, .015), texture2D(worn, q * .11).b * (KIND == 1 ? .92 : .5)); c *= .80 + .4 * g;',
    '#elif KIND == 2', '  float side = step(.5, abs(N.x)), u = mix(P.x, P.y, side), cu = u / 2.3 + vK.y * 7., cv = (P.z - 2.75) / 3.05, wall = step(abs(N.z), .5) * step(0., cv), wu = max(fwidth(u / 2.3), .001) * .7, wv = max(fwidth(cv), .001) * .7, fu = fract(cu), fv = fract(cv);',
    '    float win = edge(fu, .27, .73, wu) * edge(fv, .24, .68, wv) * wall, frame = edge(fu, .23, .77, wu) * edge(fv, .19, .72, wv) * wall, a = texture2D(worn, P.xy * .045 + P.z * .03).r, s = texture2D(worn, vec2(u * .23, P.z * .021)).r; vec3 id = vec3(floor(cu), floor(cv), floor(vK.y * 91.) * 2. + side), b = c;',
    '    c = b * (.45 + a * .9) * (.68 + s * .56) * (.7 + vK.y * .55); c = mix(c, b * 1.25, frame); c = mix(c, vec3(.014, .018, .020), win); float h = h3(id + 11.), k = floor((now + h * 60.) / (14. + h * 22.)), on = step(h3(id + k * 17.), lit) * win; vec3 z = vec3(h3(id + 5.), h3(id + 9.), 0.); glow = mix(vec3(1., .40, .11), vec3(1., .60, .26), z.x) * (1.2 + z.y * 3.2) * on * 1.35; shine = win * (1. - on);',
    '#elif KIND == 3', '  vec2 r = q / .42, e = fract(r), w = fwidth(r); float m = max(1. - smoothstep(.012, .02 + w.x, min(e.x, 1. - e.x)), 1. - smoothstep(.012, .02 + w.y, min(e.y, 1. - e.y))); m *= 1. - clamp(max(w.x, w.y) * 2., 0., 1.); c = mix(c * (.75 + .5 * texture2D(worn, q * .4).r), vec3(.05, .05, .045), m);',
    '#elif KIND == 7', '  shine = 1.;', '#endif', '  }',
    '#ifdef LAMP', '  gl_FragColor = vec4(c * mine, 1.); return;', '#endif',
    '#if KIND == 4', '  gl_FragColor = vec4(c * 2.2, 1.); return;', '#endif',
    '  if (kind != 5.) { float up = ramp(N.z, .35, .95), much = clamp(fwidth(P.x + P.y) * 2.2, 0., .8), f = ramp((texture2D(worn, P.xy * .0825 + .13).r + texture2D(worn, vec2(P.x * .8 + P.y * .6, P.y * .8 - P.x * .6) * .043).r - 1.) * .78 + .5 + (texture2D(worn, P.xy * .33).r - .5) * .35, .62 - .42 * dustK, .80 - .42 * dustK); f = mix(f, .84, much) * up; c = mix(c, tint * mix(.74, 1.2, ramp(mix(texture2D(worn, P.xy * .55).r, texture2D(worn, vec2(P.x * .8 - P.y * .6, P.x * .6 + P.y * .8) * .071).r, clamp(fwidth(P.x + P.y) * 22., .25, 1.)), .3, .72)), f); shine *= 1. - f; }',
    '  float s = max(dot(N, sun), 0.); if (s > 0.) { s *= sunny(P + N * .03); if (people.x > 0.) { float a = dark(manD, manM, P + N * .02, .0006); if (a >= 0.) s *= a; } if (people.y > 0. && N.z > .6) { float a = dark(impD, impM, P + N * .02, .0006); if (a >= 0.) s *= a; } }',
    '  vec4 r = round_(P + N * .30, N); vec3 L = sunC * s + sunC * r.rgb + skyC * r.w;',
    '  for (int i = 0; i < 3; i++) if (lamp[i].w > 0.) { vec3 d = lamp[i].xyz - P; float k = dot(d, d); d /= sqrt(k); L += lampC[i] * lamp[i].w * (max(dot(N, d), 0.) * .85 + .10) / (k + .05); }',
    // the light in the hall comes out through the open door and nowhere else
    '  if (inside.w > 0.) { vec3 d = inside.xyz - P; float o = 1.; if (P.y < 0.) { float t = -P.y / (inside.y - P.y); vec3 e = P + d * t; o = smoothstep(-.17, -.02, e.x) * (1. - smoothstep(1.20, 1.36, e.x)) * (1. - smoothstep(2.10, 2.26, e.z)) * smoothstep(-.05, .03, e.z); } else o = step(-.14, P.x) * step(P.x, 1.34); float k = dot(d, d); d /= sqrt(k); L += insideC * inside.w * o * (max(dot(N, d), 0.) * .9 + .06) / (k + .05); }',
    '  L += texture2D(lampsD, (P.xy + vec2(150., 60.)) / vec2(320., 270.)).rgb * exp(-max(P.z, 0.) * .16) * (.55 + .55 * max(N.z, 0.) + .55 * (1. - abs(N.z)));',
    '  vec3 see = normalize(vec3(cameraPosition.x, -cameraPosition.z, cameraPosition.y) - P); float low = pow(1. - clamp(dot(N, see), 0., 1.), 5.), back = pow(max(dot(N, normalize(sun + see)), 0.), 14.); vec3 o = c * L + glow + sunC * s * back * (.02 + 1.1 * low) + skyC * r.w * low * .35; if (shine > 0.) { float f = pow(1. - abs(dot(normalize(cameraPosition - vec3(P.x, P.z, -P.y)), vec3(N.x, N.z, -N.y))), 4.); o += shine * skyC * (.05 + .75 * f) * min(1., r.w * 1.6); }',
    '#ifdef STEPS', '  gl_FragColor = vec4(o, seen);', '#else', '  gl_FragColor = vec4(o, 1.);', '#endif', '}'].join('\n');
  /* for the men: the same sun and the same sky */
  var SUNNY = { key: 'out', pars: 'varying vec3 vAt, vTo;', vert: '{ vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = mat3(modelMatrix) * vOwn; vAt = vec3(w.x, -w.z, w.y); vTo = vec3(n.x, -n.z, n.y); }', frag: 'varying vec3 vAt, vTo;\n' + SEEN + 'vec2 outside() { vec3 n = normalize(vTo) * (gl_FrontFacing ? 1. : -1.); return vec2(sunny(vAt + n * .04 + sun * .06), round_(vAt, n).w * 1.05); }', u: function () { return U; } };

  /* ---- from the light to the picture: air, glow, colour, grain */
  var FLAT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  function screen(frag, u, d) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: FLAT, fragmentShader: 'varying vec2 v;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false, defines: d || {} }); }
  function makePasses() {
    var q = pass.u = {}; 'tex far worn hot soft wide back eye px one fogA fogB heavenA heavenB fall sun3 air lies gain wall now shade high tone sat con grain seed bright black'.split(' ').forEach(function (k) { q[k] = { value: null }; });
    pass.air = screen(['uniform sampler2D tex, far, worn; uniform mat4 back; uniform vec3 eye, fogA, fogB, heavenA, heavenB, sun3; uniform float fall, air, lies, gain, wall, now;',
      'float cloud(vec2 p) { return (texture2D(worn, p * .055).r - .5) * 1.15 + (texture2D(worn, p * .17 + .3).r - .5) * .35 + .5; }',
      'void main() { float z = texture2D(far, v).r; vec4 q = back * vec4(vec3(v, z) * 2. - 1., 1.); vec3 e = q.xyz / q.w - eye; float t = length(e); vec3 d = e / t; d = vec3(d.x, -d.z, d.y); vec3 E = vec3(eye.x, -eye.z, eye.y); bool sky = z > .99999; if (sky) t = 2500.; float s = dot(d, sun3), w = pow(clamp(s * .5 + .5, 0., 1.), 3.); vec3 fog = mix(fogA, fogB, w), c;',
      '  if (sky) { float k = exp(-clamp(d.z, 0., 1.) * fall); c = mix(heavenB, heavenA, k) * (.75 + .6 * w) + fogB * (exp((s - 1.) * 14.) * .9 + exp((s - 1.) * 90.) * 1.2); float az = atan(-d.y, -d.x) * 14., el = asin(clamp(d.z, -1., 1.)); c *= .93 + .14 * cloud(vec2(az * .5 + now * .02, el * 14.));',
      '    if (wall > 0.) { float a = .055 + .05 * cloud(vec2(az * .5, 3.)), g = cloud(vec2(az * 1.6, el * 40.) + now * .01), k2 = clamp((a + .05 * (g - .5) - el) / .02, 0., 1.); c = mix(c, vec3(.393, .137, .045) * (.45 + .9 * g), .82 * k2); } }',
      '  else c = texture2D(tex, v).rgb * gain;',
      '  float k = d.z * t / lies, thick = exp(-max(E.z + .5, 0.) / lies) * t * (abs(k) < 1e-3 ? 1. : (1. - exp(-k)) / k), un = .72 + .56 * cloud((E.xy + d.xy * min(t, 400.)) / 38. + vec2(now * .035, now * .012)), o = exp(-air * thick * un - (sky ? 0. : .00065 * t)); if (!sky) o *= 1. - smoothstep(330., 640., t); c = c * o + fog * (1. - o); gl_FragColor = vec4(max(c, 0.), 1.); }'].join('\n'), q);
    pass.hot = screen('uniform sampler2D tex; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += clamp(texture2D(tex, v + (vec2(float(i & 1), float(i >> 1)) - .5) * px * 2.).rgb - .8, 0., 2.2); gl_FragColor = vec4(c / 4., 1.); }', q);
    pass.blur = screen('uniform sampler2D tex; uniform vec2 one; void main() { vec3 c = vec3(0.); float a = 0.; for (int i = -7; i <= 7; i++) { float w = exp(-float(i * i) / 24.5); c += texture2D(tex, v + one * float(i)).rgb * w; a += w; } gl_FragColor = vec4(c / a, 1.); }', q);
    pass.last = screen(['uniform sampler2D tex, hot, soft, wide; uniform vec3 shade, high; uniform float tone, sat, con, grain, seed, bright, black; uniform vec2 px;',
      'float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031 + seed); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } const vec3 Y = vec3(.3, .55, .15);',
      'void main() { vec3 c = (texture2D(tex, v).rgb + texture2D(hot, v).rgb * .5 + texture2D(soft, v).rgb * .7 + texture2D(wide, v).rgb * .6) * bright; float e = max(max(c.r, max(c.g, c.b)), 1e-4), f = e * (2.51 * e + .03) / (e * (2.43 * e + .59) + .14); vec3 s = pow(clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14) * .38 + c * f / e * .62, 0., 1.), vec3(1. / 2.2)); float l = dot(s, Y);',
      '  s += (shade * (.42 + 2.3 * l) - s) * (1. - clamp(l / .5, 0., 1.)) * tone; s = mix(s, s * high * 1.06, .5 * clamp((l - .45) / .5, 0., 1.)); l = dot(s, Y); s = clamp(l + (s - l) * sat, 0., 1.); s = mix(s, s * s * (3. - 2. * s), con);',
      '  float y = clamp((.80 - s.b / max(s.g, .02)) / .15, 0., 1.) * clamp((s.r - .3) / .2, 0., 1.); s.g = mix(s.g, min(s.g, s.r * (.56 + .32 * clamp(s.b / max(s.g, .02), 0., 1.))), y);',
      '  vec2 q = v * 2. - 1.; s *= 1. - .62 * pow(clamp(sqrt(q.x * q.x * .75 + q.y * q.y * .85) - .52, 0., 1.), 1.3); s += (h(floor(v * px)) - .5) * grain * .05 * (.35 + l); gl_FragColor = vec4(s * (1. - black), 1.); }'].join('\n'), q);
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass.air); quad.frustumCulled = false; pass.scene = new THREE.Scene(); pass.scene.add(quad);
  }
  function target(w, h, depth) { var o = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: depth ? 4 : 0, depthBuffer: !!depth }); if (depth) o.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return o; }
  function through(m, src, to) { pass.u.tex.value = src; quad.material = m; E.R.setRenderTarget(to); E.R.render(pass.scene, flat); }

  /* ---- the town */
  async function city() {
    if (C) return C; var got = await Promise.all([fetch(sheet + 'city.bin.gz').then(function (r) { if (!r.ok) throw Error('city'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), PEOPLE.image(sheet + 'worn.png')]), b = got[0], h = new Uint32Array(b, 0, 1)[0], J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), at = 4 + h, geo = {}, cube = {};
    function take(T, n) { var a = new T(b, at, n); at += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; }
    function side(a, n, k, T, m) { var o = new T(n * m); for (var c = 0; c < k; c++) for (var i = 0; i < n; i++) o[i * m + c] = a[c * n + i]; return o; }
    Object.keys(J.parts).forEach(function (k) {
      var p = J.parts[k], g = geo[k] = new THREE.BufferGeometry(), n = p.n; g.setIndex(new THREE.BufferAttribute(take(n > 65535 ? Uint32Array : Uint16Array, p.t * 3).slice(), 1)); g.setAttribute('position', new THREE.BufferAttribute(side(take(Int16Array, n * 3), n, 3, Int16Array, 4), 4)); g.setAttribute('nrm', new THREE.BufferAttribute(side(take(Int8Array, n * 3), n, 3, Int8Array, 4), 4, true));
      var q = take(Uint8Array, n * 6), kinds = q.subarray(n * 4, n * 5), ix = g.index.array, by = {}, all = new ix.constructor(ix.length), to = 0; for (var i = 0; i < ix.length; i += 3) (by[kinds[ix[i]]] = by[kinds[ix[i]]] || []).push(i); // one material after the other
      Object.keys(by).forEach(function (m) { g.addGroup(to, by[m].length * 3, +m); by[m].forEach(function (j) { all[to++] = ix[j]; all[to++] = ix[j + 1]; all[to++] = ix[j + 2]; }); }); g.index.array.set(all); g.setAttribute('col', new THREE.BufferAttribute(side(q, n, 4, Uint8Array, 4), 4, true)); g.setAttribute('how', new THREE.BufferAttribute(side(q.subarray(n * 4), n, 2, Uint8Array, 4), 4, true)); g.size = p.s;
    });
    Object.keys(J.sky).forEach(function (k) { var s = J.sky[k], n = s.n[0] * s.n[1] * s.n[2] * 4; cube[k] = [0, 1].map(function () { var t = new THREE.Data3DTexture(take(Uint8Array, n).slice(), s.n[0], s.n[1], s.n[2]); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }); cube[k].lo = new V3().fromArray(s.lo); cube[k].hi = new V3().fromArray(s.hi); });
    var glows = {}; J.lamps.forEach(function (k) { glows[k] = take(Uint8Array, 320 * 270).slice(); }); var w = new THREE.Texture(got[1]); w.wrapS = w.wrapT = THREE.RepeatWrapping; w.minFilter = THREE.LinearMipmapLinearFilter; w.anisotropy = 4; w.needsUpdate = true; return C = { geo: geo, cube: cube, worn: w, leaf: J.leaf, poles: J.poles, glows: glows };
  }
  function depthMap(n) { var o = new THREE.WebGLRenderTarget(n, n), d = o.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return o; }
  /* a camera that looks along the sun at a piece of the town: from, to: two corners */
  function along(dir, a, b, back) {
    var c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mid = v([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; c.position.copy(mid).addScaledVector(dir, 10); c.up.set(0, 1, 0); c.lookAt(mid); c.updateMatrixWorld();
    for (var i = 0; i < 8; i++) { var p = v([i & 1 ? a[0] : b[0], i & 2 ? a[1] : b[1], i & 4 ? a[2] : b[2]]).applyMatrix4(c.matrixWorldInverse); [p.x, p.y, p.z].forEach(function (x, k) { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); }
    c.left = lo[0]; c.right = hi[0]; c.bottom = lo[1]; c.top = hi[1]; c.near = -hi[2] - back; c.far = -lo[2]; c.updateProjectionMatrix(); c.m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); return c;
  }
  var STREET_ = [[-17, -14, -.6], [24, 4, 2.4]], SQUARE_ = [[-28, 42, -.6], [17, 84, 2.2]];

  /* ---- where the ground is, and ways over it */
  var SQ = [-26, 44, 14, 80], MID = [-6, 62], G = -.45;
  function level(x, y) { if (y > -.02) return x > -.12 && x < 1.32 && y < 3.4 ? 0 : x > SQ[0] && x < SQ[2] && y > SQ[1] && y < SQ[3] ? G + .14 : G; if (y > -1.55 && x > -.55 && x < 1.75) return 0; if (y > -1.95 && x > -.85 && x < 2.05) return -.155; if (y > -3.86) return -.29; if (y > -10.3) return G; if (x > 2.6 && x < 6.6) return G - .01; return y > -12.4 ? (y > -11.95 ? -.29 : -.16) : G; }
  function way(pts) { // a smooth way through these places
    var p = [[2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]]].concat(pts), n = p.length, o = [], L = [0]; p.push([2 * p[n - 1][0] - p[n - 2][0], 2 * p[n - 1][1] - p[n - 2][1]]);
    for (var i = 1; i < p.length - 2; i++) for (var k = 0; k < 14; k++) { var t = k / 14, a = p[i - 1], b = p[i], c = p[i + 1], d = p[i + 2]; o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); })); }
    o.push(pts[pts.length - 1]); for (i = 1; i < o.length; i++) L.push(L[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
    return { long: L[L.length - 1], at: function (s) { s = clamp(s, 0, L[L.length - 1] - 1e-4); var a = 0, b = L.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } var k = (s - L[a]) / (L[b] - L[a] || 1), d = Math.atan2(o[b][1] - o[a][1], o[b][0] - o[a][0]); return [o[a][0] + (o[b][0] - o[a][0]) * k, o[a][1] + (o[b][1] - o[a][1]) * k, d]; } };
  }
  /* steps in the dust. from: when the first is there, pace: metres in a second (none: all of them were there before) */
  function Steps() { this.p = []; this.w = []; this.i = []; }
  Steps.prototype.add = function (w, o) {
    o = o || {}; var big = o.big || 1.2, gap = o.gap || .60, seed = o.seed || 1, me = this, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; }, side = o.left ? 1 : -1; rnd(); rnd();
    for (var s = o.first || .2; s < w.long - .02; s += gap * (1 + rnd() * .1)) {
      var a = w.at(s), d = a[2], n = d + Math.PI / 2, x = a[0] + Math.cos(n) * side * (.105 + rnd() * .03) * big, y = a[1] + Math.sin(n) * side * (.105 + rnd() * .03) * big, e = d + rnd() * .24 - side * .12, ex = Math.cos(e), ey = Math.sin(e), z = level(x, y) + .018, when = o.pace ? o.from + s / o.pace : o.from === undefined ? -99 : o.from;
      [[.055, .095, .052], [-.095, .050, .042]].forEach(function (q) { var k = me.p.length / 3; for (var j = 0; j < 10; j++) { var t = j * Math.PI / 5, u = (q[0] + q[1] * Math.cos(t)) * big, r = q[2] * Math.sin(t) * big; me.p.push(x + ex * u - ey * r, z, -(y + ey * u + ex * r)); me.w.push(when); if (j > 1) me.i.push(k, k + j - 1, k + j); } }); side = -side;
    }
    return this;
  };
  Steps.prototype.mesh = function () { var g = new THREE.BufferGeometry(), n = this.w.length, h = new Float32Array(n * 4); for (var i = 0; i < n; i++) h[i * 4] = this.w[i]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('how', new THREE.BufferAttribute(h, 4)); g.setIndex(this.i); var m = material({ STEPS: 1 }); m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; var o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; };
  function material(d, u) { return new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, u || {}), vertexShader: VERT, fragmentShader: FRAG, defines: Object.assign({ KIND: 0 }, d || {}), toneMapped: false }); }

  /* ---- one man on his ways. legs: [{t: when he starts, w: the way, face: where he looks at its end, in degrees}] */
  var PACE = { salem: 1.36, rayan: 1.05, faris: 1.1, nader: 1.16, mazen: 1.18, tariq: 1.6, adel: 1.42, yousef: 1.3, hani: 1.06, zaki: 1.24, idris: 1.5, wael: 1.25, lone: 1.5 }, STRIDE = { salem: .99, rayan: 1.17, faris: 1.2, nader: 1.14, mazen: 1.14, tariq: .93, adel: .99, yousef: 1.09, hani: 1.23, zaki: 1.01, idris: 1.0, wael: 1.05, lone: 1.09 }, FIRST = .5; // seconds for a double step, metres of it
  function speed(id) { return STRIDE[id] / PACE[id]; }
  function Actor(id, imp, x, y, dir) { this.id = id; this.imp = imp; this.home = [x, y, rad(dir)]; this.legs = []; this.man = null; this.from = -99; this.to = 1e9; }
  Actor.prototype.go = function (t, pts, face) { var w = way(pts), half = STRIDE[this.id] / 2, long = Math.max(half, Math.round(w.long / half) * half); if (long > w.long) long -= long - half > .1 ? half : 0; var q = { t: t, w: w, long: long, end: t + FIRST + long / speed(this.id) + .15, face: face === undefined ? null : rad(face) }; this.legs.push(q); return q.end + FIRST; };
  Actor.prototype.at = function (t) { // [x, y, where he looks, metres gone, how much he walks]
    var L = this.legs, i = L.length - 1; while (i >= 0 && L[i].t > t) i--; if (i < 0) return [this.home[0], this.home[1], this.home[2], 0, 0]; var q = L[i], a = t - q.t, u = a - FIRST, s = u < 0 ? 0 : speed(this.id) * (u < .3 ? u * u / .6 : u - .15), k = u < 0 ? a / FIRST : 1; if (s >= q.long) { s = q.long; k = 1 - (t - q.end) / FIRST; }
    var p = q.w.at(s), f = q.w.at(Math.min(q.w.long, s + .25))[2], was = i ? this.last(i - 1) : this.home[2]; if (a < 1) f = turn(was, f, ease(a / .8)); if (t > q.end - .2 && q.face !== null) f = turn(f, q.face, ease((t - q.end + .2) / 1.3)); return [p[0], p[1], f, s, clamp(k, 0, 1)];
  };
  Actor.prototype.last = function (i) { var q = this.legs[i]; return q.face !== null ? q.face : q.w.at(q.long)[2]; };
  Actor.prototype.track = function () { if (!this.seen || this.seen.n !== this.legs.length) { var o = this.seen = { n: this.legs.length, x: new Float32Array(480), y: new Float32Array(480) }; for (var i = 0; i < 480; i++) { var p = this.at(i * .2 - 6); o.x[i] = p[0]; o.y[i] = p[1]; } } return this.seen; }; // every fifth of a second from -6
  Actor.prototype.fit = function (t, pts, face, men, late) { // the same way, a little later if someone else is in it. How near he comes to another
    var me = this, n = this.legs.length, best = [-1, t], first = !n && this.from < -50, near = function (at) {
      me.legs.length = n; me.seen = null; me.go(at, pts, face); if (first) me.from = at; var q = me.track(), d = 9; for (var i = Math.max(0, Math.ceil((at + 6) * 5)); i < 480; i++) { var s = i * .2 - 6; if (s > me.to) break; for (var j = 0; j < men.length; j++) { var o = men[j]; if (o === me || s < o.from || s > o.to) continue; var w = o.track(), e = Math.hypot(q.x[i] - w.x[i], q.y[i] - w.y[i]); if (e < d) d = e; } if (d < Math.max(.3, best[0])) break; } return d; };
    for (var k = 0; k <= late; k += .3) { var d = near(t + k); if (d >= .62) return d; if (d > best[0]) best = [d, t + k]; } near(best[1]); return best[0];
  };
  function turn(a, b, k) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; }
  Actor.prototype.put = function (t, dt) {
    var m = this.man; if (!m) return; var a = this.at(t), g = m.g, h = 0, on = t >= this.from && t <= this.to; m.root.visible = on; if (!on) return; for (var i = -2; i <= 2; i++) h += level(a[0] + Math.cos(a[2]) * i * .09, a[1] + Math.sin(a[2]) * i * .09) / 5;
    g.position.set(a[0], h, -a[1]); g.rotation.y = Math.atan2(Math.cos(a[2]), -Math.sin(a[2])); m.walk.s = a[3]; m.walk.k = a[4]; if (a[4] > 0 || this.still) { m.nextLook = 2; if (m.head.to) m.look(m.head.axis, 0, 2); } m.under.visible = false; m.tick(dt, 0, 0, 0);
  };

  /* ---- the camera: a smooth way through places in time. [seconds, from, at what, how wide] */
  function rig(K) {
    return function (t) {
      var i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; var a = K[i], b = K[i + 1], d = b[0] - a[0], k = clamp((t - a[0]) / d, 0, 1), k2 = k * k, k3 = k2 * k, f = function (q) { return q[1].concat(q[2], q[3]); }, A = f(a), B = f(b), P = K[i - 1], N = K[i + 2];
      return A.map(function (x, j) { var y = B[j], m = (y - x) / d, l = P ? (x - f(P)[j]) / (a[0] - P[0]) : 0, r = N ? (f(N)[j] - y) / (N[0] - b[0]) : 0, s = P ? slope(l, m) : m * .4, e = N ? slope(m, r) : 0; return (2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * d * s + (3 * k2 - 2 * k3) * y + (k3 - k2) * d * e; });
    };
  }
  function slope(a, b) { return a * b <= 0 ? 0 : 2 * a * b / (a + b); } // never past a place and back

  /* ---- what happens. Everything comes from the game: S.guests, S.gone, S.men */
  var HOW = { refused: 'ما فتحت له', expelled: 'طردته', left: 'فتحت له وراح', killed: 'قتلوه بالليل', with: 'طلع معك', stayed: 'كان معك' };
  var SPOTS = [[-1.0, -4.9, 262], [.6, -5.6, 268], [2.2, -4.7, 280], [-2.7, -5.7, 256], [3.5, -5.6, 284], [-.3, -7.0, 264], [1.6, -7.3, 272], [-4.0, -4.7, 250], [-2.0, -7.6, 258], [2.9, -7.6, 282]];
  var GATE = [[-2.95, -7.6], [-1.62, -8.6], [.15, -7.3], [.75, -8.5], [2.0, -7.6], [-3.4, -8.7]];
  var RING = [[-14.5, 55.5], [1.5, 57.5], [-9.5, 50.5], [-1.5, 50], [-17, 63], [5, 64.5], [-13, 71], [1, 72], [-21, 57], [9, 56], [-6, 74.5], [-20, 70]];
  function seedOf(id) { for (var h = 7, i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i) & 0xffff; return h; }
  function plan(S, kind) {
    var P = { kind: kind, men: [], steps: new Steps(), tags: [], covers: [], things: [], cues: [], lamps: [], doors: [], say: 82.4, name: 85.6, end: 90 }, imp = function (id) { return S.men[id].imp; }, inn = S.guests.map(function (g) { return g.id; }), gone = S.gone.slice(), far = [], add = function (a) { P.men.push(a); return a; };
    function tag(id, how, at, from, to) { P.tags.push({ id: id, imp: imp(id), how: HOW[how], at: at, from: from, to: to }); }
    function out(id, i, n, spot, face) { // out of the dark of the hall, over the step and into the street
      var a = add(new Actor(id, imp(id), .6, 4.6, 270)), v0 = speed(id), t = -5.5 + i * Math.min(1.9, 12 / Math.max(1, n)), pts = [[.6, 4.6], [.6, 1.6], [.6, -1.3], [.6 + (spot[0] - .6) * .45, -3.0], [spot[0], spot[1]]]; if (Math.abs(spot[0] - .6) < .4) pts.splice(3, 1, [.6, -3]); a.fit(t, pts, face, P.men, 26); t = a.legs[0].t; P.steps.add(a.legs[0].w, { from: t + FIRST, pace: v0, gap: STRIDE[id] / 2, seed: seedOf(id) }); P.cues.push([t + 4, 'walk', id]); return a;
    }
    var up = [-5.5, -15.6, 37];

    if (kind === 'carried' || kind === 'together') {
      var sorted = kind === 'carried' ? inn.filter(imp).concat(inn.filter(function (id) { return !imp(id); })) : inn.slice(), T = kind === 'together' ? [[-.7, -5.7, 236], [.95, -4.6, 262], [3.0, -5.3, 226], [1.9, -3.2, 250], [-2.6, -4.9, 250], [.2, -7.2, 240]].concat(SPOTS.slice(6)) : SPOTS, seq = sorted.map(function (id, i) { return i; }).sort(function (a, b) { return T[b][1] < T[a][1] ? 1 : -1; }); // whoever goes furthest comes out first
      var go = seq.map(function (i, n) {
        var id = sorted[i], s = T[i], a = out(id, n, seq.length, s, s[2]), q = { a: a, id: id, i: i, n: n }; tag(id, 'with', a, 20.5 + n * .35, 36.5);
        if (kind === 'together') { var lane = -4.5 - [0, 3, 1, 4, 2][i % 5] * .72 - (i > 4 ? .3 : 0); q.t = 72.6 + s[0] * .28; q.late = 9; q.w = [s, [s[0] - 2.6, (s[1] + lane) / 2], [s[0] - 5.4, lane], [-24, lane], [-56, lane]]; }
        else if (i === 0) { q.t = 36.5; q.late = 24; q.w = [s, [s[0] - .2, -6.6], [-.3, -8.8], [.3, -11.32]]; q.face = 270; }
        else { q.t = 35 + n * .5; q.late = 24; var two = [[s, [2.5, -8.1], [3.6, -10.6], [5, -14.6], [3.5, -21.5], [3.5, -28.5], [4.6, -40]], [s, [Math.min(s[0] + 2.4, 4.6), Math.max(s[1], -4.6)], [7.2, -4.3], [12, -5.2], [30, -6.4], [56, -6]]]; q.w = two[i % 2]; q.other = two[1 - i % 2]; }
        q.t = Math.max(q.t, a.legs[0].end + 1.2); return q;
      });
      while (go.length) { // whoever has a free way goes; the others wait for him
        var x = go.findIndex(function (q) { q.d = q.a.fit(q.t, q.w, q.face, P.men, q.late); if (q.d >= .62) return true; q.a.legs.pop(); if (q.other) { var w = q.w, d = q.d; q.w = q.other; q.other = w; q.d = q.a.fit(q.t, q.w, q.face, P.men, q.late); if (q.d >= .62) return true; q.a.legs.pop(); if (d > q.d) { q.other = q.w; q.w = w; q.d = d; } } q.a.seen = null; return false; }); if (x < 0) { x = go.reduce(function (b, q, i) { return q.d > go[b].d ? i : b; }, 0); go[x].a.fit(go[x].t, go[x].w, go[x].face, P.men, go[x].late); }
        var q = go.splice(x, 1)[0], l = q.a.legs[1]; P.steps.add(l.w, { from: l.t + .5, pace: speed(q.id), gap: STRIDE[q.id] / 2, seed: seedOf(q.id) + 1 });
        if (kind === 'carried' && q.i === 0) { q.a.go(80.8, [[.3, -11.32], [.3, -11.9], [.3, -13.2]]); q.a.to = 84.4; P.home = [40, 84.9]; P.cues.push([81.2, 'walk', q.id], [84.9, 'click']); }
      }
    }
    if (kind === 'alone') { // those he sent away stand before the open door. Something goes in, and nobody sees who
      var before = gone.filter(function (g) { return g.how !== 'killed'; }), pick = before.filter(function (g) { return g.how === 'refused'; }).concat(before.filter(function (g) { return g.how !== 'refused'; })).slice(0, 4); gone = gone.filter(function (g) { return pick.indexOf(g) < 0; });
      pick.forEach(function (g, i) { var q = GATE[i], a = add(new Actor(g.id, imp(g.id), q[0], q[1], Math.atan2(-q[1], .6 - q[0]) * 57.3)), F = [[[-24, -6.2], [-14, -7.9], [-7, -6.8], [-3, -7.7]], [[-30, -5.8], [-16, -5.4], [-6, -6.6], [-1.7, -8.6]], [[4.6, -40], [3.5, -28.5], [3.5, -21.5], [5, -14.6], [3.4, -10.4], [.2, -7.4]], [[26, -7.6], [15, -6], [6, -5.4], [.8, -8.5]]][i]; a.still = true; P.steps.add(way(F), { seed: i + 1 }); tag(g.id, g.how, a, 20.5 + i * .4, 36.5); });
      P.steps.add(way([[-1.6, -5.9], [-.4, -3.6], [.42, -1.6], [.5, .6], [.6, 2.6]]), { from: 4, pace: .75, seed: 5 }); P.steps.add(way([[2.6, -5.6], [1.6, -3.4], [.85, -1.4], [.75, 1], [.7, 2.6]]), { from: 9, pace: .62, seed: 6 }); P.cues.push([4, 'lone'], [9.2, 'lone'], [77.5, 'lone'], [84.9, 'click']); P.steps.add(way([[.9, -5.2], [.8, -3], [.62, -1.2], [.6, .8], [.62, 2.8]]), { from: 76.5, pace: .8, seed: 9 }); P.dark = 84.9;
      inn.forEach(function (id, i) { tag(id, 'stayed', [-3.1, -.3, 2.9 + i * 1.15], 24 + i * .4, 36.5); });
    }
    if (kind === 'innocent') { // the one he drove out walked round and round the house, and stopped at the door
      var driven = gone.filter(function (g) { return g.how === 'expelled' && !imp(g.id); }); gone = gone.filter(function (g) { return driven.indexOf(g) < 0; });
      var ring = function (w) { var o = []; for (var i = 0; i <= 40; i++) { var t = -1.5 + i * Math.PI / 20, c = Math.cos(t), s = Math.sin(t); o.push([.5 + (14.4 + w) * Math.sign(c) * Math.pow(Math.abs(c), .3), 6.3 + (8.9 + w * .8) * Math.sign(s) * Math.pow(Math.abs(s), .3)]); } return o; }, O = function (f, p, s, b) { return { from: f, pace: p, seed: s, big: b || 1.35, gap: .72 }; };
      P.steps.add(way(ring(-.5).slice(1)), O(undefined, 0, 1)).add(way(ring(.15)), O(undefined, 0, 2)).add(way([[.6, -1.3], [1.4, -2.2], [2.2, -2.6]].concat(ring(.85).slice(3))), O(13, 5.6, 3)).add(way(ring(.2).slice(-4, -1).concat([[-1.2, -2.3], [.2, -1.75], [.62, -1.35]])), O(2, .85, 5, 1.15)); P.cues.push([2, 'lone'], [27, 'round']);
      driven.forEach(function (g, i) { P.things.push([g.id, .74 - i * .62, -1.12 - (i % 2) * .12, .62, 11]); tag(g.id, 'expelled', [.72 - i * 2.2, -1.2, 1.2 + (i % 2) * 1.3], 20.5 + i * .5, 36.5); }); P.lamps.push([.95, -.75, 2.6, 26, [1, .66, .36]]); P.cues.push([84.9, 'click']); P.dark = 84.9;
      inn.forEach(function (id, i) { tag(id, 'stayed', [-3.1 - (i % 2) * 2.6, -.3, 2.9 + (i >> 1) * 1.3], 25 + i * .4, 36.5); });
    }

    /* who died in the house lies by the wall, under a sheet */
    gone.filter(function (g) { return g.how === 'killed'; }).forEach(function (g, i) { var x = -9.4 - i * 2.7; P.covers.push([x, -1.35, 0]); P.things.push([g.id, x + 2.15, -1.55, .5, -8]); tag(g.id, 'killed', [x + 1, -1.35, .75], 23 + i * .5, 36.5); });
    /* the others are in the square: a person found a door that was lit, or lies where his steps end. A stranger stands and waits */
    var others = gone.filter(function (g) { return g.how !== 'killed'; }), doors = [[-15.8, 87.96], [-3, 87.96], [6.5, 87.96]], used = 0;
    others.forEach(function (g, i) {
      var id = g.id, q = RING[i], s = seedOf(id), t = 55.5 + i * .35, a, w, from = [[-30, 41 + i % 3], [16, 41.5 + i % 2], [-9 + i, 40.8], [18, 60 + i]][i % 4];
      if (imp(id)) { a = add(new Actor(id, true, q[0], q[1], g.how === 'left' ? 200 : Math.atan2(-q[1], .6 - q[0]) * 57.3)); a.from = 40; if (g.how === 'left') { a.fit(52 + i * .4, [q, [q[0] + 3, q[1] - 3], [q[0] + 9, q[1] - 5]], 250, P.men, 6); } else a.still = true; P.steps.add(way([from, [(from[0] + q[0]) / 2 + 1.5, (from[1] + q[1]) / 2], q]), { seed: s, big: 1.5, gap: .75 }); tag(id, g.how, a, t, 68); }
      else if (g.how === 'left') { a = add(new Actor(id, false, from[0], from[1], 90)); a.from = 40; w = [[q[0] - 7, q[1] - 6], [q[0] - 2, q[1] - 1], [q[0] + 6, q[1] + 4], [q[0] + 13, q[1] + 6]]; a.home = [w[0][0], w[0][1], .7]; a.fit(50 + i * .5, w, undefined, P.men, 6); P.steps.add(a.legs[0].w, { from: a.legs[0].t + .5, pace: speed(id), gap: STRIDE[id] / 2, seed: s, big: 1.5 }); tag(id, g.how, a, t, 68); }
      else if (g.how === 'refused' && s % 2 && used < 3) { var d = doors[used++]; P.doors.push(d); P.steps.add(way([from, q, [d[0], 80], [d[0], d[1] - .2]]), { seed: s, big: 1.5, gap: .75 }); tag(id, g.how, [d[0], d[1] - .4, 2.6], t, 68); }
      else { P.covers.push([q[0], q[1], s % 360]); P.steps.add(way([from, [(from[0] + q[0]) / 2 + 1.5, (from[1] + q[1]) / 2 - 1], q]), { seed: s, big: 1.5, gap: .75 }); P.things.push([id, q[0] - .9, q[1] - 1.1, 1.15, 20]); tag(id, g.how, [q[0], q[1], .9], t, 68); }
    });

    var one = { alone: [[-1.9, -11.6, 1.75], [.3, 0, 1.5], 56], carried: [[-.6, -11, 3.7], [.4, -4.2, .35], 56], innocent: [[-3.6, -6.9, 1.75], [.6, -1, .35], 50], together: [[-.5, -9.98, 1.6], [1.05, -3.4, 1.1], 58] }[kind], two = { alone: [[-.5, -6.1, -.4], 26], carried: [[.7, -5.2, -.4], 25], innocent: [[.6, .6, 0], 32], together: [[1, -4.4, -.4], 25] }[kind], pos = kind === 'innocent' ? [-19, -40, 58] : up;
    var four = { alone: [[1.1, -6.6, 4.9], [.95, -.6, 0], 48], carried: [[.62, -1.6, 1.75], [.3, -12.3, .55], 40], innocent: [[.5, -4.2, 1.6], [.64, -1.1, .46], 54], together: [[4.4, -5.6, 1.75], [-14, -5.9, .9], 48] }[kind], near = function (a, b, k) { return a.map(function (x, i) { return x + (b[i] - x) * k; }); };
    P.keys = [[0, near(one[0], one[1], .10), one[1], one[2] - 2], [11, one[0], one[1], one[2]], [15.5, near(one[0], pos, .06), near(one[1], two[0], .1), one[2]], [25, near(pos, two[0], .05), two[0], two[1]], [35, pos, two[0], two[1] + .6], [45.5, [84, -15, 46], [-60, 5, 3], 56], [49, [80, -9, 47], [-60, 12, 3], 55], [58, [17, 28, 35], [-6, 63, 0], 44], [67, [12, 27, 34], [-6, 64, 0], 43]];
    P.keys = P.keys.concat({ carried: [[71.5, [-14, 10, 36], [-30, -22, 0], 50], [76, [-1.6, -4.6, 10], [-1, -13.5, 0], 48]], alone: [[71.5, [16, -4, 34], [-6, 12, 2], 50], [76, [3.6, -9.5, 12], [.8, -.6, 1], 50]], innocent: [[71.5, [16, -6, 34], [-6, 14, 2], 50], [76, [3.4, -8.6, 9], [.7, -.8, .8], 52]], together: [[71.5, [22, -1, 30], [-40, 0, 2], 52], [76, [9, -5.4, 7], [-14, -5.8, 1], 50]] }[kind]).concat([[80, four[0], four[1], four[2]], [95, near(four[0], four[1], .035), four[1], four[2] - .8]]);
    return P;
  }

  /* ---- the life of the town: whatever moves far away */
  function shape(parts, tint) { // boxes and rounded bodies in one piece: [how, sizes, place, colour, kind, how far it swings]
    var p = [], n = [], c = [], h = [], I = []; parts.forEach(function (q) { var g = q[0] === 'box' ? new THREE.BoxGeometry(q[1][0], q[1][2], q[1][1]) : new THREE.CapsuleGeometry(q[1][0], q[1][1], 3, 7), k = p.length / 3, up = q[0] === 'cap' ? q[1][1] / 2 : 0; if (q[5]) { g.translate(0, -up, 0); g.rotateZ(q[5]); g.translate(0, up, 0); } var a = g.attributes.position, b = g.attributes.normal, x = g.index; for (var i = 0; i < a.count; i++) { p.push(a.getX(i) + q[2][0], a.getY(i) + q[2][2], a.getZ(i) - q[2][1]); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(q[3][0], q[3][1], q[3][2], .2); h.push((q[4] || 0) / 255, .3, 0, 0); } for (i = 0; i < x.count; i++) I.push(k + x.getX(i)); g.dispose(); });
    var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('nrm', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('col', new THREE.Float32BufferAttribute(c, 4)); o.setAttribute('how', new THREE.Float32BufferAttribute(h, 4)); o.setIndex(I); return o;
  }
  var LIFE = { alone: { cars: 0, men: 9, still: true, birds: 0 }, carried: { cars: 3, men: 6, birds: 5 }, innocent: { cars: 1, men: 2, birds: 0 }, together: { cars: 5, men: 16, birds: 16 } };
  var ROADS = [[[-130, -17], [130, -17]], [[-130, 21], [130, 21]], [[130, 18.4], [-130, 18.4]], [[-34, 190], [-34, 20]], [[21.5, 20], [21.5, 190]], [[130, 39.5], [-130, 39.5]]];
  function life(F) {
    var L = LIFE[F.kind], q = 5, rnd = function () { q = (q * 16807) % 2147483647; return q / 2147483647; }, g, i, m = material(); F.life = [];
    if (L.cars) { g = shape([['box', [4.1, 1.7, .62], [0, 0, .62], [.33, .33, .30]], ['box', [2.1, 1.5, .55], [-.15, 0, 1.18], [.10, .11, .11]]].concat([-1.3, 1.3].reduce(function (a, x) { return a.concat([['box', [.62, 1.76, .6], [x, 0, .3], [.08, .08, .08]]]); }, []))); F.own.push(g); }
    for (i = 0; i < L.cars; i++) { var R = ROADS[(i * 2 + 1) % ROADS.length], o = new THREE.Mesh(g, m); o.frustumCulled = false; F.scene.add(o); F.life.push({ o: o, a: R[0], b: R[1], v: 5.5 + rnd() * 2.5, s: rnd() * 200, car: true }); }
    var man = function (k) { return shape([['cap', [.155, .34], [.01, 0, 1.17], [.30, .28, .27]], ['cap', [.17, .06], [0, 0, .95], [.24, .23, .24]], ['cap', [.098, .06], [.03, 0, 1.63], [.52, .40, .33]], ['cap', [.075, .66], [0, .09, .43], [.20, .19, .21], 0, k], ['cap', [.075, .66], [0, -.09, .43], [.20, .19, .21], 0, -k], ['cap', [.048, .50], [0, .23, 1.10], [.30, .28, .27], 0, -k * .8], ['cap', [.048, .50], [0, -.23, 1.10], [.30, .28, .27], 0, k * .8]]); }, G2 = L.men ? [man(0), man(.42)] : []; F.own = F.own.concat(G2); F.step = G2; g = G2[0];
    for (i = 0; i < L.men; i++) { var a = [-40 + rnd() * 74, 41 + rnd() * 40], w = L.still ? 0 : .8 + rnd() * .5, d = rnd() * 6.28, b = [a[0] + Math.cos(d) * 40, a[1] + Math.sin(d) * 16]; if (i % 3 === 2) { a = [-70 + rnd() * 130, 15 + rnd() * 1.2]; b = [a[0] + (rnd() < .5 ? 60 : -60), a[1]]; } o = new THREE.Mesh(g, m); o.frustumCulled = false; o.scale.setScalar(.95 + rnd() * .12); F.scene.add(o); F.life.push({ o: o, a: a, b: b, v: w, s: rnd() * 18, still: L.still }); }
    if (L.birds) { g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.16, 0, 0, .2, 0, 0, -.05, 0, -.62, -.16, 0, 0, .2, 0, 0, -.05, 0, .62], 3)); F.own.push(g); F.birds = []; for (i = 0; i < L.birds; i++) { o = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: 0x15181c, side: THREE.DoubleSide, toneMapped: false })); F.own.push(o.geometry, o.material); o.frustumCulled = false; o.scale.setScalar(1.5); F.scene.add(o); F.birds.push({ o: o, k: rnd() * 6.28, r: 14 + rnd() * 11, h: 27 + rnd() * 8, f: 7 + rnd() * 2 }); } }
    var lamps = C.poles.slice(0, F.look.work), n = lamps.length + L.cars * 4, I = F.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, n)); F.own.push(I.geometry, I.material); I.count = n; I.frustumCulled = false; I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3); F.lamps = lamps; F.scene.add(I);
    /* what the street lamps throw on the ground */
    var W = 320, H = 270, D = new Uint16Array(W * H * 4), Q = C.glows[F.look.work], hf = THREE.DataUtils.toHalfFloat, z; for (i = 0; i < W * H; i++) { z = Q ? Q[i] / 255 : 0; z = z * z * 4; D[i * 4] = hf(z); D[i * 4 + 1] = hf(z * .5); D[i * 4 + 2] = hf(z * .2); D[i * 4 + 3] = hf(1); }
    var T = U.lampsD.value = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; F.own.push(T);
    /* dust in the air round the camera */
    var N = 420, P = new Float32Array(N * 3); for (i = 0; i < N * 3; i++) P[i] = rnd(); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); var mt = F.mote = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { now: U.now, eye: { value: new V3() }, c: { value: new V3() }, px: { value: 400 } }, vertexShader: 'uniform float now, px; uniform vec3 eye; varying float a; void main() { vec3 B = vec3(11., 7., 11.), p = position * B + vec3(-.42, -.05, .10) * now * (.6 + position.y) + .22 * sin(now * .7 + position.zxy * 40.); p = mod(p - eye, B) - B * .5; vec4 m = viewMatrix * vec4(eye + p, 1.); float d = length(p); a = smoothstep(.5, 1.4, d) * (1. - smoothstep(3., 5.2, d)); gl_Position = projectionMatrix * m; gl_PointSize = clamp(px * .009 / d, 1., 5.); }', fragmentShader: 'varying float a; uniform vec3 c; void main() { vec2 q = gl_PointCoord - .5; gl_FragColor = vec4(c * a * smoothstep(.5, .1, length(q)), 1.); }' }); F.own.push(g, mt); var o2 = new THREE.Points(g, mt); o2.frustumCulled = false; F.scene.add(o2);
  }
  function moveLife(F, t, eye, tall) {
    var k = 0, M = new THREE.Matrix4(), I = F.bulbs, arr = I.instanceColor.array, put = function (x, y, z, r, c, g) { var d = Math.hypot(eye.x - x, eye.y - z, eye.z + y), s = Math.max(r, d * tall); M.makeScale(s, s, s).setPosition(x, z, -y); I.setMatrixAt(k, M); g *= Math.min(1, r * r / (s * s) * 2.5); arr[k * 3] = c[0] * g; arr[k * 3 + 1] = c[1] * g; arr[k * 3 + 2] = c[2] * g; k++; };
    F.lamps.forEach(function (p, i) { var f = i % 5 === 3 ? (Math.sin(t * 13 + i) * Math.sin(t * 2.7 + i * 3) > .55 ? .35 : 1) : 1; put(p[0], p[1] - 1.2, 5.72, .17, [1, .5, .18], 34 * f); });
    F.life.forEach(function (q) { var dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], l = Math.hypot(dx, dy) || 1, s = (q.s + t * q.v) % l, a = q.still ? Math.atan2(-q.a[1], -q.a[0]) : Math.atan2(dy, dx), x = q.a[0] + dx * s / l, y = q.a[1] + dy * s / l, o = q.o; if (q.still) { x = q.a[0]; y = q.a[1]; } o.position.set(x, level(x, y) + (q.car || q.still ? 0 : Math.abs(Math.sin((q.s + t) * 5.4)) * .035), -y); o.rotation.y = a; if (!q.car && !q.still) { var e = (q.s + t) * 1.75 % 2; o.geometry = F.step[(e * 2 | 0) % 2]; o.scale.z = Math.abs(o.scale.z) * (e < 1 ? 1 : -1); } o.updateMatrixWorld();
      if (q.car) [[1, .72, 9, [1, .86, .62]], [1, -.72, 9, [1, .86, .62]], [-1, .72, 3, [1, .07, .03]], [-1, -.72, 3, [1, .07, .03]]].forEach(function (b) { var u = b[0] * 2.12, v_ = b[1]; put(x + Math.cos(a) * u - Math.sin(a) * v_, y + Math.sin(a) * u + Math.cos(a) * v_, G + .7, .10, b[3], b[2] * 2); }); });
    I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
    if (F.birds) F.birds.forEach(function (b, i) { var a = b.k + t * .22, x = -8 + Math.cos(a) * b.r * 1.5, y = 34 + Math.sin(a) * b.r + t * .3, w = Math.sin(t * b.f + b.k * 3) * (Math.sin(t * .6 + b.k) > -.3 ? .42 : .06), p = b.o.geometry.attributes.position; p.setY(2, w); p.setY(5, w); p.needsUpdate = true; b.o.position.set(x, b.h + Math.sin(t * .5 + b.k) * 1.2, -y); b.o.rotation.y = Math.atan2(Math.cos(a) * b.r, -Math.sin(a) * b.r * 1.5); });
  }

  /* ---- a film from the first picture to the last */
  var F = null, half = null, next = null, making = null, box = null, round = 0; // half: a film that is still being built, next: the one that waits for its night to end
  function uniforms(L) {
    var N = {}, c = C.cube, s = L.sun, a = rad(s[0]), h = rad(s[1]); 'nearD farD manD impD skyA skyB townA townB nearM farM manM impM sun sunC skyC tint aLo aHi bLo bHi people worn lampsD pic lamp lampC inside insideC dustK lit now mine'.split(' ').forEach(function (k) { N[k] = { value: null }; }); U = N;
    U.skyA.value = c.near[0]; U.skyB.value = c.near[1]; U.townA.value = c.town[0]; U.townB.value = c.town[1]; U.aLo.value = c.near.lo; U.aHi.value = c.near.hi; U.bLo.value = c.town.lo; U.bHi.value = c.town.hi; U.worn.value = C.worn;
    U.sun.value = new V3(Math.cos(a) * Math.cos(h), Math.sin(a) * Math.cos(h), Math.sin(h)); U.sunC.value = new V3().fromArray(s[2]).multiplyScalar(s[3] / Math.PI); U.skyC.value = new V3().fromArray(L.sky); U.tint.value = new V3().fromArray(L.tint); U.people.value = new V2(); U.lamp.value = [new V4(), new V4(), new V4()]; U.lampC.value = [new V3(), new V3(), new V3()]; U.inside.value = new V4(.7, 1.9, 1.7, 0); U.insideC.value = new V3(1, .56, .24); U.dustK.value = L.dust; U.lit.value = L.lit; U.now.value = 0; U.mine.value = 1;
  }
  async function build(S, kind, mine) {
    await city(); if (mine !== round) return null; var L = LOOKS[kind], P = plan(S, kind), s = new THREE.Scene(), f = { kind: kind, look: L, plan: P, scene: s, own: [], pics: [], t: 0, at: 0, path: rig(P.keys), cam: new THREE.PerspectiveCamera(50, 1, .08, 900), cued: 0, black: 1, tags: [], small: 1, slow: 0 }; half = f; f.mine = mine; uniforms(L); if (!flat) makePasses();
    s.matrixWorldAutoUpdate = true; var add = function (k, m, o) { var g = C.geo[k]; o = new THREE.Mesh(g, m); o.scale.setScalar(g.size); o.frustumCulled = false; s.add(o); return o; }, plain = [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { return material({ KIND: k }); }); f.own = f.own.concat(plain);
    f.solid = [add('near', plain), add('far', plain), add(kind === 'together' ? 'fallen' : 'boards', plain)]; var leaf = add('leaf', plain); f.solid.push(leaf); leaf.position.copy(v(C.leaf)); leaf.rotation.y = kind === 'innocent' ? 0 : rad(78);
    var lampy = function (k, at) { var m = material({ LAMP: 1 }, { mine: { value: 0 } }), o = add(k, [m, m, m, m, m]); f.own.push(m); if (at) o.position.set(at[0] - .3, 0, -(at[1] + 12.316)); return o; };
    f.window = lampy('mine'); if (P.home) f.home = lampy('home'); f.doors = P.doors.map(function (d) { return lampy('home', d); });
    var cloth = material({}, { dustK: { value: .1 } }); f.own.push(cloth); P.covers.forEach(function (c) { var o = add('shroud', cloth); o.position.copy(v([c[0], c[1], level(c[0], c[1])])); o.rotation.y = rad(c[2]); f.solid.push(o); });
    for (var i = 0; i < P.things.length; i++) await thing(f, P.things[i]); if (mine !== round) return null; var steps = P.steps.mesh(); f.own.push(steps.geometry, steps.material); s.add(steps); life(f);
    var sun = v(U.sun.value.toArray());
    f.sky = function (m) { // what lights a man here: the sun, the nearest lamp, the sky
      var p = m.g.position, x = p.x, y = -p.z, best = { d: new V3(0, 1, 0), c: new V3() }, q = U.inside.value, L_ = [[q, U.insideC.value]].concat(U.lamp.value.map(function (l, i) { return [l, U.lampC.value[i]]; })), most = 0; L_.forEach(function (l, i) { if (!l[0].w) return; var dx = l[0].x - x, dy = l[0].y - y, dz = l[0].z - p.y - 1.1, k = dx * dx + dy * dy + dz * dz, w = l[0].w / (k + .3); if (!i && y < 0) { var e = x + dx * (-y / (l[0].y - y)); w *= clamp((e + .35) / .4, 0, 1) * clamp((1.55 - e) / .4, 0, 1); } if (w > most) { most = w; best = { d: new V3(dx, dz, -dy).normalize(), c: l[1].clone().multiplyScalar(w * .9) }; } });
      return { a: { d: sun, c: U.sunC.value }, b: best, rest: U.skyC.value.clone().addScaledVector(U.sunC.value, .035) };
    };
    var first = P.men.filter(function (a) { return a.from < 0; }), later = P.men.filter(function (a) { return a.from >= 0; }), come = async function (a) { var m = await PEOPLE.walker(a.id, a.imp); if (mine !== round) return m.free(); m.sky = f.sky; m.root.visible = false; a.man = m; s.add(m.root); await rest_(); if (mine === round) { E.R.initTexture(m.now.D.map); await rest_(); } if (mine === round) E.R.initTexture(m.now.D.edge); };
    for (i = 0; i < first.length; i++) { await come(first[i]); if (mine !== round) return null; } f.later = async function () { for (var j = 0; j < later.length; j++) { if (mine !== round) return; try { await come(later[j]); } catch (e) { console.warn(e); } } };
    P.cues.sort(function (a, b) { return a[0] - b[0]; }); return f;
  }
  /* the shadows of whatever stands still are drawn once */
  function shadows(f) {
    var s = f.scene, D = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), R = E.R, sun = v(U.sun.value.toArray()); f.own.push(D); D.colorWrite = false; f.maps = { near: depthMap(2048), far: depthMap(2048), man: depthMap(1024), imp: depthMap(1024) }; ['man', 'imp'].forEach(function (k) { R.setRenderTarget(f.maps[k]); R.clear(); }); f.solid.forEach(function (o) { o.layers.enable(4); });
    [['near', [-32, -42, -.6], [42, 16, 14]], ['far', [-140, -70, -.6], [140, 200, 32]]].forEach(function (q) { var c = along(sun, q[1], q[2], 260); c.layers.set(4); s.overrideMaterial = D; R.setRenderTarget(f.maps[q[0]]); R.clear(); R.render(s, c); s.overrideMaterial = null; U[q[0] + 'D'].value = f.maps[q[0]].depthTexture; U[q[0] + 'M'].value = c.m; f.maps[q[0]].range = c.far - c.near; }); R.setRenderTarget(null);
    var back = sun.clone(); back.x *= -1; back.z *= -1; f.casts = [STREET_, SQUARE_].map(function (b) { return [along(sun, b[0], b[1], 1), along(back, b[0], b[1], 1)].map(function (c, k) { c.layers.set(k ? 3 : 2); return c; }); }); U.manD.value = f.maps.man.depthTexture; U.impD.value = f.maps.imp.depthTexture; U.manM.value = f.casts[0][0].m; U.impM.value = f.casts[0][1].m;
  }
  async function thing(f, q) {
    var i = await PEOPLE.image('people/things/' + q[0] + '.webp'), t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.needsUpdate = true; var w = q[3], h = w * i.height / i.width, c = Math.cos(rad(q[4])), s = Math.sin(rad(q[4])), z = level(q[1], q[2]), g = new THREE.BufferGeometry(), m = material({ PICTURE: 1 }, { pic: { value: t } }), P = [];
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (e) { P.push(q[1] + e[0] * w / 2 * c, z + e[1] * h, -(q[2] + e[0] * w / 2 * s + e[1] * .1)); }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('how', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1], 4)); g.setIndex([0, 1, 2, 0, 2, 3]); m.side = THREE.DoubleSide; var o = new THREE.Mesh(g, m); o.layers.enable(4); f.scene.add(o); f.own.push(t, g, m); f.pics.push(t);
  }
  function page(f) { // what is written over the film
    box = document.getElementById('film'); box.textContent = ''; box.classList.remove('hide'); var make = function (tag, text, c) { var e = document.createElement(tag); e.textContent = text; if (c) e.className = c; box.appendChild(e); return e; };
    f.tags = f.plan.tags.map(function (q) { var e = make('b', window.STORY.men[q.id].name), i = document.createElement('i'); i.textContent = (q.imp ? 'دخيل' : 'إنسان') + '، ' + q.how; e.appendChild(i); return { q: q, e: e, on: false }; });
    var d = make('div', '', 'end'), p = document.createElement('p'), h = document.createElement('h1'); p.textContent = f.words[2] || ''; h.textContent = f.words[0]; d.appendChild(p); d.appendChild(h); f.end = d; f.p = p; f.h = h; f.hint = make('span', 'E  تخطّي', 'hint'); f.hintFor = 7;
  }
  function write(f, t) {
    var W = innerWidth, H = innerHeight, q = new V3(), put = []; f.tags.forEach(function (g) {
      var on = t > g.q.from && t < g.q.to, a = g.q.at, p; if (on !== g.on) { g.on = on; g.e.classList.toggle('on', on); g.last = t; } if (!on && t - (g.last || -9) > 1) return; if (Array.isArray(a)) p = a; else { var b = a.at(t); p = [b[0], b[1], level(b[0], b[1]) + (a.man ? a.man.eye + .28 : 1.9)]; }
      q.copy(v(p)).project(f.cam); var x = (q.x * .5 + .5) * W, y = (.5 - q.y * .5) * H - H * .012, w = g.w || (g.w = g.e.offsetWidth), h = g.h || (g.h = g.e.offsetHeight), away = q.z > 1 || x < -w || x > W + w || y < -h || y > H + h; put.push({ g: g, x: x, y: y, w: w, h: h, away: away });
    });
    put.sort(function (a, b) { return b.y - a.y; }); put.forEach(function (a, i) { for (var k = 0, moved = true; moved && k < 6; k++) { moved = false; for (var j = 0; j < i; j++) { var b = put[j]; if (!b.away && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && a.y > b.y - b.h - 2 && a.y - a.h < b.y + 2) { a.y = b.y - b.h - 3; moved = true; } } } a.g.up = (a.g.up || 0) + ((a.y - put[i].y) - (a.g.up || 0)); a.g.e.style.transform = 'translate(' + (a.x - a.w / 2).toFixed(1) + 'px,' + (a.y - a.h).toFixed(1) + 'px)'; a.g.e.style.visibility = a.away ? 'hidden' : ''; });
    f.end.classList.toggle('on', t > f.plan.say - .6); f.p.classList.toggle('on', t > f.plan.say); f.h.classList.toggle('on', t > f.plan.name); f.hint.classList.toggle('on', f.hintFor > 0 && t < f.plan.say);
  }
  function cue(c) {
    var t = c[1]; if (t === 'walk') EAR.walk(c[2], 7, .16, .10, 1500, 0); else if (t === 'lone') EAR.walk('lone', 6, .16, .22, 1100, .2); else if (t === 'round') EAR.walk('lone', 9, .10, .04, 800, -.4); else if (t === 'click') E.snd('h-click', .30, .9, 2600); else E.snd(t, c[2] || .2, 1, c[3] || 2400, 'amb');
  }
  function lights(f, t) { // which lamps burn now, and the three nearest to where one looks
    var P = f.plan, off = P.dark ? 1 - ease((t - P.dark) / .12) : 1, L = f.look, w = L.mine ? off : f.kind === 'innocent' ? off : 0, fl = .965 + .035 * Math.sin(t * 9.1) * Math.sin(t * 5.3), all = [], at = f.now; U.inside.value.w = L.mine * .0253 * off * fl; f.window.material[0].uniforms.mine.value = f.kind === 'together' ? .004 : .01 + 1.5 * w * fl;
    if (f.kind !== 'together') all.push([[-3.1, -.55, 1.6], 9 * w * fl, [1, .56, .24]]); P.lamps.forEach(function (l) { all.push([l, l[3] * off * fl, l[4]]); }); if (f.home) { var k = ease((t - P.home[0]) / 1.5) * (1 - ease((t - P.home[1]) / .12)); f.home.material[0].uniforms.mine.value = .003 + 1.1 * k * fl; all.push([[.3, -12, 1.7], 14 * k * fl, [1, .56, .24]]); }
    f.doors.forEach(function (o, i) { var d = P.doors[i]; o.material[0].uniforms.mine.value = 1.5 * fl; all.push([[d[0], d[1] - .6, 1.4], 34 * fl, [1, .56, .24]]); });
    all = all.filter(function (a) { return a[1] > 0; }).map(function (a) { return [a, Math.hypot(a[0][0] - at[3], a[0][1] - at[4])]; }).sort(function (a, b) { return a[1] - b[1]; }); for (var i = 0; i < 3; i++) { var a = all[i]; if (a) { U.lamp.value[i].set(a[0][0][0], a[0][0][1], a[0][0][2], a[0][1] * .0253); U.lampC.value[i].fromArray(a[0][2]); } else U.lamp.value[i].w = 0; }
  }
  function move(f, dt) { // everything as it is at the time f.t
    var t = f.t, q = f.now = f.path(t), c = f.cam, a = innerWidth / innerHeight; c.near = t > 13 && t < 22 ? 3 : t < 72 || t > 78 ? .5 : 2; c.aspect = a; c.fov = 2 * Math.atan(Math.tan(rad(q[6]) / 2) / Math.min(a, 16 / 9)) * 57.29578; if (a < 1.2) c.fov = Math.min(c.fov, 78);
    var br = Math.sin(t * .9) * .5 + Math.sin(t * .53 + 1) * .5; c.position.set(q[0], q[2] + br * .012, -q[1]); c.lookAt(q[3], q[5], -q[4]); c.rotateZ(Math.sin(t * .31) * .0025); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.now.value = t; lights(f, t); f.plan.men.forEach(function (m) { m.put(t, dt); }); moveLife(f, t, c.position, Math.tan(rad(c.fov) / 2) * .0042); f.mote.uniforms.eye.value.copy(c.position); f.mote.uniforms.c.value.copy(U.sunC.value).multiplyScalar(.16).addScaledVector(U.skyC.value, .25);
  }
  function size(f) { var c = E.R.domElement, most = [432, 560, 760][E.SET.q === undefined ? 1 : E.SET.q], h = Math.round(Math.max(Math.min(c.height, 320), Math.min(c.height, most * f.small))), w = Math.round(h * c.width / c.height); if (rt && rt.width === w && rt.height === h) return; if (rt) [rt, small.a, small.hot, small.s1, small.s2, small.w1, small.w2].forEach(function (o) { if (o.depthTexture) o.depthTexture.dispose(); o.dispose(); }); rt = target(w, h, true); var k = function (n) { return target(Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))); }; small = { a: k(1), hot: k(4), s1: k(8), s2: k(8), w1: k(16), w2: k(16) }; }
  function draw(hidden) { // hidden: everything but the last step, for a film nobody sees yet
    var f = hidden || F, R = E.R, u = pass.u, L, c, i; if (!f) return; size(f); L = f.look; c = f.cam; var far = f.t > 47 && f.t < 72 ? 1 : 0, who = f.plan.men.filter(function (m) { return m.man && m.man.root.visible; }), any = [who.some(function (m) { return !m.imp; }), who.some(function (m) { return m.imp; })];
    U.people.value.set(any[0] ? 1 : 0, any[1] ? 1 : 0); f.scene.updateMatrixWorld(); f.scene.matrixWorldAutoUpdate = false;
    ['man', 'imp'].forEach(function (k, j) { if (!any[j]) return; var s = f.casts[far][j]; U[k + 'M'].value = s.m; R.setRenderTarget(f.maps[k]); R.clear(); R.render(f.scene, s); });
    R.setRenderTarget(rt); R.render(f.scene, c); f.scene.matrixWorldAutoUpdate = true;
    u.far.value = rt.depthTexture; u.worn.value = C.worn; u.back.value = u.back.value || new THREE.Matrix4(); u.back.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); u.eye.value = c.position; u.fogA.value = f.fog[0]; u.fogB.value = f.fog[1]; u.heavenA.value = f.fog[2]; u.heavenB.value = f.fog[3]; u.fall.value = L.heaven[2]; u.sun3.value = U.sun.value; u.air.value = L.air; u.lies.value = L.lies; u.gain.value = L.gain; u.wall.value = L.wall; u.now.value = f.t; through(pass.air, rt.texture, small.a);
    u.px.value = u.px.value || new V2(); u.one.value = u.one.value || new V2(); u.px.value.set(1 / rt.width, 1 / rt.height); through(pass.hot, small.a.texture, small.hot);
    u.one.value.set(.5 / small.s1.width, 0); through(pass.blur, small.hot.texture, small.s1); u.one.value.set(0, .5 / small.s1.height); through(pass.blur, small.s1.texture, small.s2); u.one.value.set(.85 / small.w1.width, 0); through(pass.blur, small.s2.texture, small.w1); u.one.value.set(0, .85 / small.w1.height); through(pass.blur, small.w1.texture, small.w2);
    if (hidden) return R.setRenderTarget(null); u.hot.value = small.hot.texture; u.soft.value = small.s2.texture; u.wide.value = small.w2.texture; u.shade.value = f.fog[4]; u.high.value = f.fog[5]; u.tone.value = L.tone; u.sat.value = L.sat; u.con.value = L.con; u.grain.value = 1; u.seed.value = Math.random(); u.bright.value = 1; u.black.value = f.black; u.px.value.set(rt.width, rt.height); through(pass.last, small.a.texture, null);
  }
  function tick(dt) {
    var f = F; if (!f) return; if (dt > 0 && dt < .5 && f.t > 1) { f.slow += ((dt > .040 ? 1 : dt < .022 ? -.4 : 0) - f.slow * .02) * dt; if (f.slow > 1.5 && f.small > .62) { f.small -= .12; f.slow = 0; } }
    f.t += dt; f.hintFor -= dt; var t = f.t, P = f.plan, k; if (f.jump) { f.black = Math.min(1, f.black + dt / .5); if (f.black >= 1) { f.t = t = Math.max(P.say - 2.2, t); while (f.cued < P.cues.length && P.cues[f.cued][0] < t) f.cued++; f.jump = false; } } else k = t > P.end - 1.2 ? 1 - (P.end - t) / 1.2 : 1 - ease(t / 2.4), f.black += (clamp(k, 0, 1) - f.black) * (t < 3 || t > P.end - 1.3 ? 1 : Math.min(1, dt * 3));
    while (f.cued < P.cues.length && P.cues[f.cued][0] <= t) { if (t - P.cues[f.cued][0] < 1) cue(P.cues[f.cued]); f.cued++; } EAR.outside(dt, f.kind, t > P.end - 1.5 ? 0 : t > 40 && t < 74 ? 1 : .7); move(f, dt); write(f, t); if (t >= P.end && f.done) { var d = f.done; f.done = null; d(); }
  }
  /* A film is made ready while the last night is still going on, so nobody waits for it. S: the game as it ended, kind: which ending. Asked again for the same ending it gives the same film */
  function prepare(S, kind) {
    var key = JSON.stringify([kind, S.guests.map(function (g) { return g.id; }), S.gone]); if (next && next.key === key) return next.film; stop();
    var mine = round, before = making, me = next = { key: key, ready: null }; me.film = making = (async function () { try { await before; } catch (e) {} if (mine !== round) return; var f = await make(S, kind, mine); if (f) me.ready = f; return f; })(); me.film.catch(function () { if (next === me) next = null; }); return me.film;
  }
  async function make(S, kind, mine) { // one after the other, for they share the town
    var f, R = E.R, gone = function () { if (mine === round) return false; if (half) drop(half); half = null; return true; };
    try {
      f = await build(S, kind, mine); if (!f || gone()) { gone(); return; } var L = f.look; f.fog = [hex(L.a), hex(L.b), hex(L.heaven[0]), hex(L.heaven[1]), raw(L.shade), raw(L.high)]; move(f, 0); size(f);
      var seen = [], todo = [], one = function (s, c, to, all) { var was = R.getRenderTarget(); R.setRenderTarget(to); var p = R.compileAsync(s, c, all); R.setRenderTarget(was); return p; }; f.scene.traverse(function (o) { if (!o.material || o.children.length) return; [].concat(o.material).forEach(function (m, i, L) { if (seen.indexOf(m) >= 0) return; seen.push(m); todo.push(L.length > 1 ? new THREE.Mesh(o.geometry, m) : o); }); });
      for (var o of todo) { await one(o, f.cam, rt, f.scene); await rest_(); if (gone()) return; }
      for (var k of ['air', 'hot', 'blur', 'last']) { quad.material = pass[k]; await one(pass.scene, flat, k === 'last' ? null : small.a); if (gone()) return; }
      for (var t of [C.worn].concat(C.cube.near, C.cube.town, f.pics)) { R.initTexture(t); await rest_(); if (gone()) return; } // every picture goes to the graphics card on its own, or the game stands still while they all go
      shadows(f); for (t of [0, 25]) { await rest_(); if (gone()) return; f.t = t; move(f, 0); draw(f); }
    } catch (e) { if (half) drop(half); half = null; throw e; }
    half = null; f.t = 0; f.later(); return f;
  }
  /* words: [its name, , its sentence]. ready is called when the first picture stands, and the promise ends with the film */
  async function play(S, kind, words, ready) {
    var f = await prepare(S, kind); if (!f || f.mine !== round) return; next = null; f.words = words; F = f; page(f); move(f, 0); draw(); if (ready) ready(); return new Promise(function (r) { f.done = r; });
  }
  function rest_() { return new Promise(function (r) { setTimeout(r, 60); }); }
  function skip() { var f = F; if (!f || f.jump) return; f.hintFor = 3; if (f.t < f.plan.say - 2.2) f.jump = true; else if (f.t < f.plan.end - 1.2) f.t = f.plan.end - 1.2; }
  function stop() { // nothing of it stays
    round++; var f = F || (next && next.ready); F = next = null; if (box) { box.classList.add('hide'); box.textContent = ''; } if (f) drop(f);
  }
  function drop(f) {
    f.plan.men.forEach(function (a) { if (a.man) a.man.free(); a.man = null; }); f.own.forEach(function (o) { o.dispose(); }); if (f.maps) Object.keys(f.maps).forEach(function (k) { f.maps[k].depthTexture.dispose(); f.maps[k].dispose(); }); f.scene.clear(); if (f.done) f.done();
    if (rt) { [rt, small.a, small.hot, small.s1, small.s2, small.w1, small.w2].forEach(function (o) { if (o.depthTexture) o.depthTexture.dispose(); o.dispose(); }); rt = null; }
    if (C) { Object.keys(C.geo).forEach(function (k) { C.geo[k].dispose(); }); [C.worn].concat(C.cube.near, C.cube.town).forEach(function (t) { t.dispose(); }); C = null; }
  }
  addEventListener('pointermove', function () { if (F) F.hintFor = Math.max(F.hintFor, 2.5); });
  return { play: play, stop: stop, skip: skip, tick: tick, draw: draw, prepare: prepare, SUNNY: SUNNY, plan: plan, LOOKS: LOOKS, level: level, get on() { return !!F; }, get now() { return F; }, move: function (t) { F.t = t; F.black = 0; move(F, 0); write(F, t); } };
})();
