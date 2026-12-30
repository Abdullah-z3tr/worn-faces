/* The guests. Each is a real body in the room, the same one that was built in Blender: he sits where he sits, from wherever you look.
   Blender says where every point of him is in each step of each movement (art/human/solid.py); between two steps he moves smoothly.
   His head, his eyelids and his eyes move by themselves, on top of whatever his body does. */
window.PEOPLE = (function () {
  var SPACE = 32767 / 12000, FACE = 32767 / 20000; // the points come as whole numbers
  var V3 = THREE.Vector3, M4 = THREE.Matrix4, textures = {}, bodies = {}, live = [];

  /* ---- pictures */
  function image(url) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(Error(url)); }; i.src = url; }); }
  function texture(file) {
    return textures[file] || (textures[file] = image('people/' + file).then(function (i) {
      var x = new THREE.Texture(i); x.colorSpace = THREE.SRGBColorSpace; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 4; x.needsUpdate = true; return x;
    }, function (e) { delete textures[file]; throw e; }));
  }
  /* everything about one man: his colours, his triangles, and where his points are in each step */
  function numbers(id) {
    return Promise.all([fetch('people/' + id + '.few.bin').then(function (r) { if (!r.ok) throw Error(id); return r.arrayBuffer(); }), fetch('people/' + id + '.bin.gz').then(function (r) { if (!r.ok) throw Error(id); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]).then(function (two) { var few = new Uint16Array(two[0]), b = two[1];
      var h = new Uint32Array(b, 0, 2), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, h[0]))), at = 8 + h[0], n = J.n, D = { J: J, n: n, sets: {} };
      function take(T, count) { var a = new T(b, at, count); at += Math.ceil(count * T.BYTES_PER_ELEMENT / 4) * 4; return a; }
      function side(a, from, k, T, m) { var o = new T(n * m); for (var c = 0; c < k; c++) for (var i = 0; i < n; i++) o[i * m + c] = a[from + c * n + i]; return o; } // from one coordinate after the other to point after point
      D.index = take(n < 65536 ? Uint16Array : Uint32Array, J.t * 3); D.weld = take(Uint16Array, n); D.uv = new THREE.BufferAttribute(side(take(Uint16Array, n * 2), 0, 2, Uint16Array, 2), 2, true); D.who = new THREE.BufferAttribute(side(take(Uint8Array, n * 3), 0, 3, Uint8Array, 4), 4, true);
      var S = take(Int16Array, n * 3 * J.shapes.length); D.shape = {}; J.shapes.forEach(function (k, i) { D.shape[k] = new THREE.BufferAttribute(side(S, i * n * 3, 3, Int16Array, 4), 4, true); }); D.full = D.index.length; D.few = few.length; var all = new D.index.constructor(D.full + D.few); all.set(D.index); all.set(few, D.full); D.tri = new THREE.BufferAttribute(all, 1);
      Object.keys(J.sets).forEach(function (k) { D.sets[k] = { info: J.sets[k], raw: take(Int16Array, n * 3 * J.sets[k].frames), f: null }; }); return D;
    });
  }
  function steps(D, k) { // the steps of one set, as the graphics card wants them
    var s = D.sets[k], n = D.n; if (s.f) return s.f; s.f = [];
    for (var f = 0, was = null; f < s.info.frames; f++) { var a = new Int16Array(n * 4), at = f * n * 3; for (var c = 0; c < 3; c++) for (var i = 0, v = 0; i < n; i++) { v = s.raw[at + c * n + i] + (was ? was[i * 4 + c] : v); a[i * 4 + c] = v; } was = a; s.f.push({ p: new THREE.BufferAttribute(a, 4, true), n: null }); }
    return s.f;
  }
  function normals(D, F) { // which way his surface looks: worked out the first time a step is shown
    if (F.n) return F.n; var a = F.p.array, I = D.index, W = D.weld, m = new Float32Array(D.n * 3), o = new Int8Array(D.n * 4);
    for (var t = 0; t < I.length; t += 3) { var i = I[t] * 4, j = I[t + 1] * 4, k = I[t + 2] * 4, ax = a[j] - a[i], ay = a[j + 1] - a[i + 1], az = a[j + 2] - a[i + 2], bx = a[k] - a[i], by = a[k + 1] - a[i + 1], bz = a[k + 2] - a[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (var q = 0; q < 3; q++) { var w = W[I[t + q]] * 3; m[w] += x; m[w + 1] += y; m[w + 2] += z; } }
    for (var v = 0; v < D.n; v++) { var e = W[v] * 3, l = 127 / (Math.hypot(m[e], m[e + 1], m[e + 2]) || 1); o[v * 4] = m[e] * l; o[v * 4 + 1] = m[e + 1] * l; o[v * 4 + 2] = m[e + 2] * l; }
    return F.n = new THREE.BufferAttribute(o, 4, true);
  }
  function whole(id) { return bodies[id] || (bodies[id] = Promise.all([numbers(id), picture(id + '.jpg', true), picture(id + '-a.png')]).then(function (a) { a[0].map = a[1]; a[0].edge = a[2]; return a[0]; }).catch(function (e) { delete bodies[id]; throw e; })); }
  function picture(file, colour) { return image('people/' + file).then(function (i) { var x = new THREE.Texture(i); if (colour) x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 4; x.needsUpdate = true; return x; }); }
  /* the same man on his feet outside, for the films: how he stands and ten places of his step (art/human/walk.py). Nothing else of him is kept */
  async function walking(id) {
    var two = await Promise.all([whole(id), fetch('people/' + id + '.walk.gz').then(function (r) { if (!r.ok) throw Error(id); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]), A = two[0], b = two[1], h = new Uint32Array(b, 0, 1)[0], W = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), Z = A.sets['0'], n = A.n, D = { own: true, n: n, J: A.J, index: A.index.slice(), weld: A.weld.slice(), uv: A.uv, who: A.who, shape: { shut: A.shape.shut, left: A.shape.left, sad: A.shape.sad }, full: A.full, few: A.few, tri: A.tri, map: A.map, edge: A.edge, sets: {} };
    var info = { acts: { breath: { in: [0, 1, 2] } }, heads: Z.info.heads.slice(0, 3).concat(W.heads), turn: Z.info.turn, low: Z.info.low, box: W.box, go: W.go }, F = steps({ n: n, sets: { k: { info: { frames: 3 }, raw: Z.raw, f: null } } }, 'k').concat(steps({ n: n, sets: { k: { info: { frames: W.frames }, raw: new Int16Array(b, 4 + h, n * 3 * W.frames), f: null } } }, 'k'));
    D.sets.walk = { info: info, raw: null, f: F }; delete bodies[id]; for (var i = 0; i < F.length; i++) { await new Promise(function (r) { setTimeout(r, 0); }); normals(D, F[i]); } return D;
  }
  function forget(id) { var q = bodies[id]; if (!q) return; delete bodies[id]; q.then(function (D) { D.map.dispose(); D.edge.dispose(); }, function () {}); }
  /* small soft pictures: the shadow under him, the glow of a flame */
  function dot(size, stops) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), h = size / 2, r = g.createRadialGradient(h, h, 1, h, h, h - 1);
    stops.forEach(function (s) { r.addColorStop(s[0], s[1]); }); g.fillStyle = r; g.fillRect(0, 0, size, size);
    var x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x;
  }
  var softT = null, glowT = null;
  function soft() { return softT || (softT = dot(64, [[0, 'rgba(0,0,0,.85)'], [.5, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']])); }
  function glow() { return glowT || (glowT = dot(128, [[0, 'rgba(255,190,110,1)'], [.12, 'rgba(255,140,60,.55)'], [.45, 'rgba(200,70,20,.16)'], [1, 'rgba(120,30,8,0)']])); }

  /* ---- materials */
  var MOVE = [
    'attribute vec4 pB, nB, who, sShut, sLeft, sMood; uniform float stepB; uniform vec4 faces; uniform mat3 hL, r1, r2, r3; uniform vec3 c1, c2, c3; varying vec3 vOwn; varying vec2 vWear;',
    'vec3 him(vec3 a) {',
    '  vec3 p = mix(a, pB.xyz, stepB) * ' + SPACE.toFixed(6) + '; p += hL * (sShut.xyz * faces.x + sLeft.xyz * faces.y + sMood.xyz * faces.w) * ' + FACE.toFixed(6) + ';',
    '  p = mix(p, r1 * (p - c1) + c1, who.x); p = mix(p, r2 * (p - c2) + c2, who.y); return mix(p, r3 * (p - c3) + c3, who.z);',
    '}',
    'vec3 hisWay(vec3 a) { vec3 n = mix(a, nB.xyz, stepB); n = mix(n, r1 * n, who.x); n = mix(n, r2 * n, who.y); return normalize(mix(n, r3 * n, who.z) + 1e-5); }', ''].join('\n');
  /* puts his movement where a material expects a still shape */
  /* the nights inside wear a man down: the blood goes out of his face, his lids darken, and the house stays on his clothes. It counts his nights and nothing else, so it says nothing of who he is */
  var WEAR = [
    'float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(41.3, 289.1)), dot(i + vec2(1., 0.), vec2(41.3, 289.1)), dot(i + vec2(0., 1.), vec2(41.3, 289.1)), dot(i + 1., vec2(41.3, 289.1)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }',
    'vec3 wear(vec3 t) { float l = dot(t, vec3(.3, .59, .11)), s = smoothstep(.01, .10, t.r - t.b) * smoothstep(.04, .16, l), n = blot(vEmissiveMapUv * 17.) * .65 + blot(vEmissiveMapUv * 61.) * .35;',
    '  t = mix(t, l * vec3(.98, 1.03, .92), worn * .78 * s * vWear.x); t *= mix(vec3(1.), vec3(.50, .40, .44), worn * .85 * vWear.y); return t * mix(vec3(1.), vec3(.56, .48, .36), worn * (1. - vWear.x * .6) * smoothstep(.38, .62, n)); }', ''].join('\n');
  function moving(m, u, lit, out) { // out: the sun and the sky outside, worked out for each point of him (film.js)
    m.onBeforeCompile = function (s) {
      for (var k in u) s.uniforms[k] = u[k]; if (out) for (k in out.u()) if (!u[k]) s.uniforms[k] = out.u()[k]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = hisWay(normal);').replace('#include <begin_vertex>', 'vec3 transformed = him(position);' + (lit ? ' vOwn = hisWay(normal); vWear = vec2(who.z, smoothstep(.05, .5, length(sShut.xyz) * ' + (FACE / .012).toFixed(6) + '));' : ''));
      if (lit) s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a = smoothstep(.42, .85, diffuseColor.a);').replace('#include <common>', '#include <common>\nvarying vec3 vOwn; varying vec2 vWear; uniform vec3 lamp, d1, d2, k1, k2, k0; uniform float dust, rig, worn;').replace('#include <emissivemap_pars_fragment>', '#include <emissivemap_pars_fragment>\n' + WEAR).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ totalEmissiveRadiance = wear(totalEmissiveRadiance); float k = dot(normalize(vOwn) * (gl_FrontFacing ? 1. : -1.), lamp) * .5 + .5; float d = dust * smoothstep(.05, .95, normalize(vOwn).y) * (.55 + .45 * fract(sin(dot(floor(vEmissiveMapUv * 900.), vec2(41.3, 289.1))) * 43758.5)) * mix(.3, 1., smoothstep(.0, .1, dot(totalEmissiveRadiance, vec3(.3333)))); totalEmissiveRadiance = mix(totalEmissiveRadiance, emissive * vec3(.34, .25, .15), d); vec3 o = normalize(vOwn) * (gl_FrontFacing ? 1. : -1.); float e1 = max(0., dot(o, d1) * .82 + .18), e2 = max(0., dot(o, d2) * .75 + .25); totalEmissiveRadiance = rig > .5 ? mix(wear(texture2D(emissiveMap, vEmissiveMapUv).rgb), vec3(.34, .25, .15), d) * (k1 * e1 * e1 + k2 * e2 * e2 + k0 * (.55 + .45 * o.y)) : totalEmissiveRadiance * (.10 + .82 * k * k); }');
      if (out) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + out.pars).replace('#include <project_vertex>', '#include <project_vertex>\n' + out.vert); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + out.frag).replace('{ totalEmissiveRadiance = wear(', '{ vec2 seen = outside(); totalEmissiveRadiance = wear(').replace('(k1 * e1 * e1 + k2 * e2 * e2 + k0 * (.55 + .45 * o.y))', '(k1 * e1 * e1 * seen.x + k2 * e2 * e2 + k0 * seen.y)'); }
    };
    m.customProgramCacheKey = function () { return 'him' + !!lit + (out ? out.key : ''); }; return m;
  }
  function skin(map, pull) { // a plain cut-out picture
    var m = new THREE.MeshLambertMaterial({ map: map, emissive: 0xffffff, emissiveMap: map, alphaTest: .5, alphaToCoverage: true });
    m.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 near = mvPosition; near.xyz *= ' + pull.toFixed(4) + '; gl_Position = projectionMatrix * near; }'); };
    m.customProgramCacheKey = function () { return 'thing' + pull; }; return m;
  }
  function overlay(map, opacity) { return new THREE.MeshBasicMaterial({ map: map, opacity: opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  /* a candle in a jar on the floor */
  /* folded blankets, for whoever sits near the floor: as high as he sits. The light and dark of the folds are in the points, the colour follows the room */
  function blankets(high, tone) {
    var g = new THREE.Group(), n = Math.max(2, Math.round(high / .045)), t = high / n; g.mat = new THREE.MeshBasicMaterial({ vertexColors: true }); g.tone = new THREE.Color(tone);
    for (var i = 0; i < n; i++) {
      var o = new THREE.BoxGeometry(2, 2, 2, 22, 4, 18), p = o.attributes.position, c = new Float32Array(p.count * 3), wide = .27 - .012 * ((i * 7) % 3), deep = .22 - .010 * ((i * 5) % 3), turn = (i % 2 ? .06 : -.05) * (1 + i % 3 * .4);
      for (var j = 0; j < p.count; j++) {
        var x = p.getX(j), y = p.getY(j), z = p.getZ(j), r = Math.pow(Math.pow(Math.abs(x), 7) + Math.pow(Math.abs(z), 7), 1 / 7) || 1, e = Math.max(Math.abs(x), Math.abs(z)), k = e / r, side = Math.max(0, (e - .9) / .1), in_ = 1 - .07 * y * y * side, sag = i === n - 1 && y > 0 ? .012 * Math.exp(-3 * (x * x + z * z)) : 0, u = x * k * wide * in_, v = z * k * deep * in_, h = (i + .5) * t + y * t * .5 * (1 - .28 * side * Math.abs(y)) + .0025 * Math.sin(u * 31 + i * 2) * Math.sin(v * 27 + i) - sag;
        p.setXYZ(j, u * Math.cos(turn) - v * Math.sin(turn), h, u * Math.sin(turn) + v * Math.cos(turn)); var lit = (y > .9 && side < 1 ? 1 : .16 + .5 * (1 - y * y) + .12 * Math.max(0, y)) * (.62 + .38 * Math.min(1, h / high + .25)), band = Math.abs(Math.abs(u) - .17) < .018 ? 1.55 : 1; c[j * 3] = c[j * 3 + 1] = c[j * 3 + 2] = lit * band * (.93 + .07 * Math.sin(u * 420) * Math.sin(v * 420));
      }
      o.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.add(new THREE.Mesh(o, g.mat));
    }
    return g;
  }
  function candle(at) {
    var g = new THREE.Group(), add = function (geo, mat, y) { var o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(mat)); o.position.y = y; g.add(o); return o; };
    add(new THREE.CylinderGeometry(.045, .05, .13, 14, 1, true), { color: 0x6b4a2a, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }, .065);
    add(new THREE.CylinderGeometry(.034, .036, .07, 12), { color: 0xd9a566 }, .037);
    g.flame = add(new THREE.SphereGeometry(.011, 8, 8), { color: 0xffe2a0 }, .092);
    g.pool = add(new THREE.PlaneGeometry(2.2, 2.2), { map: glow(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, .012); g.pool.rotation.x = -Math.PI / 2;
    g.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); g.halo.position.y = .1; g.halo.scale.setScalar(.6); g.add(g.halo);
    g.position.set(at[0], 0, -at[1]); return g;
  }
  /* everything projected away from the point l onto the plane n.x + d = 0 */
  function flatten(l, n, d) {
    var k = n.dot(l) + d, L = [l.x, l.y, l.z, 1], N = [n.x, n.y, n.z, d], m = new M4(), e = m.elements;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) e[c * 4 + r] = (r === c ? k : 0) - L[r] * N[c];
    return m;
  }
  /* ---- how each man carries himself: how quick he is, how often he moves his hands, how he looks around, whether he speaks to the floor */
  var WAYS = {
    salem: { quick: .8, hands: 9, look: 7, low: .55 }, rayan: { quick: 1.45, hands: 5, look: 3.2, low: .1 }, faris: { quick: 1.2, hands: 8, look: 5, low: 0 }, nader: { quick: .95, hands: 8, look: 8, low: 0 },
    mazen: { quick: 1, hands: 7, look: 6, low: .3 }, tariq: { quick: .55, hands: 12, look: 9, low: .2 }, adel: { quick: .7, hands: 7, look: 5, low: .5 }, yousef: { quick: .7, hands: 11, look: 4.5, low: 0 },
    hani: { quick: 1.15, hands: 6, look: 7, low: 0 }, zaki: { quick: .85, hands: 7, look: 3.6, low: .15 }, idris: { quick: .6, hands: 10, look: 11, low: 0 }, wael: { quick: 1.1, hands: 5.5, look: 5, low: 0 }, lone: { quick: .5, hands: 99, look: 99, low: 0 }
  };
  function between(a, b) { return a + Math.random() * (b - a); }
  function ease(k) { return k * k * (3 - 2 * k); }

  /* ---- one man. poses: stand (at the door), p by day and q by night (how he rests in the flat) */
  function Man(id) {
    this.id = id; this.t = Math.random() * 20; this.talk = 0; this.mood = ''; this.lid = 0; this.gaze = 0; this.way = WAYS[id] || WAYS.salem; this.watch = false; this.near = false; this.feel = 0; this.face = 0; this.up = 0; this.worn = { value: 0 };
    this.nextBlink = 2 + Math.random() * 2; this.nextLook = between(1.5, 4); this.nextAct = between(2.5, this.way.hands); this.air = Math.random(); this.tint = new THREE.Color(.5, .42, .36);
    this.head = { axis: 'y', now: 0, to: 0, speed: 0, wait: null }; this.act = null;
    this.root = new THREE.Group(); this.g = new THREE.Group(); this.root.add(this.g); this.walls = []; this.candle = null; this.place = null; this.now = null;
    this.under = new THREE.Group(); this.g.add(this.under); // the dark under each foot, and under him
  }
  Man.prototype.load = async function (name) {
    var k = name === 'stand' ? '0' : name, D = await (k === 'walk' ? walking : whole)(this.id), set = D.sets[k], F = steps(D, k), g = new THREE.BufferGeometry(), M3 = function () { return { value: new THREE.Matrix3() }; }, c = function () { return { value: new V3() }; };
    var u = { stepB: { value: 0 }, faces: { value: new THREE.Vector4() }, hL: M3(), r1: M3(), r2: M3(), r3: M3(), c1: c(), c2: c(), c3: c(), lamp: { value: new V3(-.42, .62, .66).normalize() }, dust: { value: k === '0' || k === 'walk' ? .62 : .22 }, rig: { value: 0 }, worn: this.worn, d1: c(), d2: c(), k1: c(), k2: c(), k0: c() }, T = new THREE.Matrix3().fromArray(set.info.turn).transpose();
    g.setIndex(D.tri); g.setAttribute('uv', D.uv); g.setAttribute('who', D.who); g.setAttribute('sShut', D.shape.shut); g.setAttribute('sLeft', D.shape.left); g.setAttribute('sMood', D.shape.sad); u.lamp.value.applyMatrix3(T).normalize();
    var both = { map: D.map, alphaMap: D.edge, alphaToCoverage: true, side: THREE.DoubleSide }, P = { name: name, set: { acts: set.info.acts }, D: D, F: F, info: set.info, geo: g, u: u, T: T, g: new THREE.Group() };
    P.body = new THREE.Mesh(g, moving(new THREE.MeshLambertMaterial(Object.assign({ emissive: 0xffffff, emissiveMap: D.map }, both)), u, true, k === 'walk' && FILM.SUNNY)); var B = set.info.box; g.boundingSphere = new THREE.Sphere(new V3((B[0][0] + B[1][0]) / 2, (B[0][1] + B[1][1]) / 2, (B[0][2] + B[1][2]) / 2), Math.hypot(B[1][0] - B[0][0], B[1][1] - B[0][1], B[1][2] - B[0][2]) / 2 + .35);
    // all of him only when he is close; a lighter body from further away
    var me = this; P.body.onBeforeRender = function (r, s, c) { var q = me.g.position; if (Math.hypot(c.position.x - q.x, c.position.z - q.z) < 1.75) g.setDrawRange(0, D.full); else g.setDrawRange(D.full, D.few); };
    var h = set.info.heads[0], L = new THREE.Matrix3().fromArray(h.L).transpose(), e = new V3().fromArray(D.J.eye).sub(new V3().fromArray(D.J.head0)).applyMatrix3(L); P.eyes = [h.J[6] + e.x, h.J[7] + e.y, h.J[8] + e.z];
    P.g.add(P.body); return P;
  };
  function burn(o) { o.traverse(function (q) { if (q.geometry && !q.isSprite) q.geometry.dispose(); if (q.material) q.material.dispose(); }); if (o.parent) o.parent.remove(o); } // for what is made anew each time
  function release(P, id) { // what nobody uses is let go: the steps of this pose, and all of him when he is gone
    P.body.material.dispose(); P.F.forEach(function (f, i) { P.geo.setAttribute('a' + i, f.p); if (f.n) P.geo.setAttribute('b' + i, f.n); }); P.geo.dispose(); if (P.cast) P.cast.material.dispose(); if (P.D.own) { P.D.map.dispose(); P.D.edge.dispose(); return; } if (!live.some(function (m) { return m.id === id && m.now; })) forget(id);
  }
  Man.prototype.away = function () { var P = this.now; if (!P) return; this.g.remove(P.g); this.now = null; release(P, this.dead ? this.id : ''); };
  Man.prototype.pose = async function (name) {
    if (this.now && this.now.name === name) return; var P = await this.load(name); if (this.dead || (this.now && this.now.name === name)) return release(P, this.dead ? this.id : ''); this.away(); this.now = P; this.g.add(P.g); this.act = null; this.head = { axis: 'y', now: 0, to: 0, speed: 0, wait: null }; this.face = this.up = 0;
    this.eye = P.eyes[1]; this.ground(); if (this.place) this.put(this.x, this.y, this.place); this.body(0); this.draw();
  };
  Man.prototype.eyesAt = function () { var P = this.now, e = P.eyes, g = this.g, a = g.rotation.y, c = Math.cos(a), s = Math.sin(a), k = g.scale.x; return [g.position.x + (e[0] * c + e[2] * s) * k, g.position.y + e[1] * k, g.position.z + (e[2] * c - e[0] * s) * k]; };
  Man.prototype.ground = function () { // where he touches what he is on
    var u = this.under, P = this.now, a = P.F[0].p.array, k = SPACE / 32767, low = P.info.low, B = P.info.box, S = [[0, 0, 0, 9, -9], [0, 0, 0, 9, -9]]; u.children.slice().forEach(burn);
    for (var i = 0; i < a.length; i += 4) if (a[i + 1] * k < low + .035) { var x = a[i] * k, z = a[i + 2] * k, q = S[x > (B[0][0] + B[1][0]) / 2 ? 1 : 0]; q[0] += x; q[1] += z; q[2]++; q[3] = Math.min(q[3], z); q[4] = Math.max(q[4], z); }
    var L = S.filter(function (q) { return q[2] > 5; }).map(function (q) { return [q[0] / q[2], (q[3] + q[4]) / 2, .22, q[4] - q[3] + .12, .85]; }); L.push([(B[0][0] + B[1][0]) / 2, (B[0][2] + B[1][2]) / 2, (B[1][0] - B[0][0]) * 1.15, (B[1][2] - B[0][2]) * 1.2, .6]);
    L.forEach(function (q) { var o = new THREE.Mesh(new THREE.PlaneGeometry(q[2], q[3]), overlay(soft(), q[4])); o.rotation.x = -Math.PI / 2; o.position.set(q[0], .008, q[1]); u.add(o); });
  };
  /* where he is. place: {dir: the way he sits, in degrees; he never turns from it, only his head does. h: how high he lies, lamp: [x, y, height], wall: ['x' or 'y', where]} gives him a candle and a shadow on that wall */
  Man.prototype.put = function (x, y, place) {
    var me = this, P = this.now; this.x = x; this.y = y; this.g.position.set(x, place && place.h || 0, -y); this.place = place || null; if (place && place.dir !== undefined) { var d = place.dir * Math.PI / 180; this.g.rotation.y = Math.atan2(Math.cos(d), -Math.sin(d)); }
    this.walls.forEach(function (w) { me.root.remove(w); w.material.dispose(); }); this.walls = [];
    if (this.candle) { burn(this.candle); this.candle = null; }
    if (this.seat) { burn(this.seat); this.seat = null; }
    if (place && place.seat) { var turned = this.g.rotation.y; this.seat = blankets(place.seat[0], place.seat[1]); this.seat.position.set(x - .2 * Math.sin(turned), 0, -y - .2 * Math.cos(turned)); this.seat.rotation.y = turned; this.root.add(this.seat); }
    if (!place || !place.lamp) return;
    this.candle = candle(place.lamp); this.root.add(this.candle);
    var onX = place.wall[0] === 'x', at = onX ? place.wall[1] : -place.wall[1], side = Math.sign((onX ? place.lamp[0] : -place.lamp[1]) - at), n = new V3(onX ? side : 0, 0, onX ? 0 : side), off = (at + side * .012) * side;
    var planes = [{ n: n, d: -off, cut: new THREE.Plane(new V3(0, 1, 0), 0) }, { n: new V3(0, 1, 0), d: -.014, cut: new THREE.Plane(n.clone(), -off) }]; // on the wall, and across the floor up to it
    (place.pane ? planes.slice(1) : planes).forEach(function (q) {
      var m = new THREE.Mesh(P.geo, moving(new THREE.MeshBasicMaterial({ color: 0xb8aab4, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, transparent: true, blending: THREE.MultiplyBlending, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, clippingPlanes: [q.cut], polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), P.u));
      m.onBeforeRender = function () { P.geo.setDrawRange(P.D.full, P.D.few); }; m.matrixAutoUpdate = false; m.frustumCulled = false; m.n = q.n; m.d = q.d; m.renderOrder = 3; me.walls.push(m); me.root.add(m);
    });
  };
  /* ---- movement */
  Man.prototype.look = function (axis, to, hold) { // turns his head; from one direction to another it passes through the middle
    var h = this.head; if (h.axis !== axis && Math.abs(h.now) > .5) { h.to = 0; h.wait = [axis, to]; } else { h.axis = axis; h.to = to; h.wait = null; } this.nextLook = hold || between(1, 3.5);
  };
  Man.prototype.start = function (name, times) { var a = this.now && this.now.set.acts[name]; if (!a || this.act || name === 'breath') return false; this.act = { a: a, at: 0, part: 'in', left: times || 1 + (Math.random() * 3 | 0), k: 0, rest: 0 }; this.follow(a.look); return true; };
  Man.prototype.follow = function (l) { // where the head goes with a movement of the hands
    var s = Math.random() < .5 ? -1 : 1; if (l === 'down') this.look('d', 18, 9); else if (l === 'low') this.look('d', 28, 9); else if (l === 'up') this.look('d', -9, 9); else if (l === 'side') this.look('y', 50, 9); else if (l === 'away') this.look('y', s * 28, 9); else if (l === 'tiltL') this.look('t', 16, 9); else if (l === 'tiltR') this.look('t', -8, 9);
  };
  /* what he feels like doing next. The same for everybody: it says nothing about who he is */
  Man.prototype.choose = function (dt) {
    var P = this.now, A = P.set.acts, names = Object.keys(A).filter(function (k) { return k !== 'breath'; }), w = this.way, speaks = this.talk > 0, night = P.name === 'q', me = this;
    this.nextAct -= dt; this.nextLook -= dt;
    if (this.nextAct < 0 && !this.act && names.length) {
      var say = names.filter(function (k) { return A[k].say; }), can = speaks ? say : names.filter(function (k) { return k !== me.last && !((me.watch || me.near) && A[k].look === 'side'); });
      if (can.length) { this.last = can[Math.random() * can.length | 0]; this.start(this.last); } this.nextAct = speaks ? between(2, 4.5) : between(.6, 1.5) * w.hands * (night ? 2.4 : 1);
    }
    if (night || this.act && !speaks || this.nextLook > 0) return;
    if (speaks) this.look('d', Math.random() < w.low ? 18 : 0, between(1.2, 3)); else if (this.watch || this.near) this.look('y', Math.random() < (this.watch ? .25 : .45) ? (Math.random() < .5 ? -9 : 9) : 0, between(2, 5));
    else { var r = Math.random(), s = Math.random() < .5 ? -1 : 1; if (this.head.to || r < .3) this.look('y', 0, between(.6, 1.3) * w.look); else if (r < .72) this.look('y', s * [18, 28, 39, 50][Math.random() * 4 | 0], between(.8, 3)); else if (r < .88) this.look('d', [18, 28][Math.random() * 2 | 0], between(1.5, 4)); else this.look('t', s * 8, between(1.5, 4)); }
  };
  Man.prototype.body = function (dt) { // which two pictures of the body, and how far between them
    if (this.walk) return this.pace(dt); var P = this.now, set = P.set, B = set.acts.breath.in, q = this.act, w = this.way, i = 0, j = 0, m = 0;
    this.air = (this.air + dt / (P.name === 'q' ? 5.4 : 4.4 / (.8 + .2 * w.quick))) % 1; var air = this.air < .38 ? ease(this.air / .38) : this.air < .9 ? 1 - ease((this.air - .38) / .52) : 0;
    if (q && q.part === 'in' && q.at === 0 && air > .12) q = null; // a movement starts at the end of a breath
    if (!q) { var f = air * (B.length - 1); i = B[Math.min(B.length - 1, f | 0)]; j = B[Math.min(B.length - 1, (f | 0) + 1)]; m = f % 1; }
    else {
      var a = q.a, L = a.in, n = L.length, pace = (P.name === 'q' ? 1.6 : .95) / n / w.quick, path = [B[0]].concat(L);
      if (q.part === 'in') { q.at += dt / pace; if (q.at >= n) { q.part = a.loop ? 'loop' : 'hold'; q.k = 0; q.rest = a.say ? .15 : between(.3, 1); q.stay = between(1.6, 5); } else { i = path[q.at | 0]; j = path[(q.at | 0) + 1]; m = q.at % 1; } }
      if (q.part === 'loop') { // there and back between two places of the hand
        var two = [L[n - 1]].concat(a.loop); if (q.rest > 0) { q.rest -= dt; i = j = two[0]; } else { q.k += dt * w.quick / (P.name === 'q' ? 2 : 1.25); var s = (1 - Math.cos(Math.min(1, q.k) * 2 * Math.PI)) / 2 * (two.length - 1); i = two[Math.min(two.length - 1, s | 0)]; j = two[Math.min(two.length - 1, (s | 0) + 1)]; m = s % 1; if (q.k >= 1) { q.k = 0; q.left--; q.rest = between(0, .5); if (q.left <= 0) { q.part = 'out'; q.at = n; } } }
      }
      if (q.part === 'hold') { q.stay -= dt; i = L[n - 1]; j = L[Math.max(0, n - 2)]; m = .5 * air; if (q.stay < 0 && air < .1) { q.part = 'out'; q.at = n; } } // he goes on breathing while he stays there
      if (q.part === 'out') { q.at -= dt / (pace * 1.25); if (q.at <= 0) { this.act = null; this.air = .92; i = j = B[0]; if (this.head.to) this.look(this.head.axis, 0, 1); } else { i = path[q.at | 0]; j = path[Math.min(n, (q.at | 0) + 1)]; m = q.at % 1; } }
    }
    this.show(i, j, m);
  };
  /* on his feet. walk.s: how far he has gone, walk.k: 0 he stands, 1 he walks, between them he takes the first step or the last */
  Man.prototype.pace = function (dt) {
    var W = this.walk, go = this.now.info.go, n = go.length - 1, s, i = 0; this.air = (this.air + dt / 4.6) % 1; var air = this.air < .38 ? ease(this.air / .38) : this.air < .9 ? 1 - ease((this.air - .38) / .52) : 0;
    if (W.k <= 0) { var f = air * 2; return this.show(Math.min(2, f | 0), Math.min(2, (f | 0) + 1), f % 1); }
    s = (W.s + go[2]) % go[n]; while (i < n - 1 && go[i + 1] <= s) i++; var m = (s - go[i]) / (go[i + 1] - go[i]); if (W.k < 1) return this.show(3 + (i + (m > .5 ? 1 : 0)) % n, 1, 1 - ease(W.k)); this.show(3 + i, 3 + (i + 1) % n, m);
  };
  Man.prototype.show = function (i, j, m) {
    var P = this.now, F = P.F, G = P.geo, H = P.info.heads, a0 = H[i], a1 = H[j], u = P.u, L = [], K = []; if (G.attributes.position !== F[i].p) { G.setAttribute('position', F[i].p); G.setAttribute('normal', normals(P.D, F[i])); } if (G.attributes.pB !== F[j].p) { G.setAttribute('pB', F[j].p); G.setAttribute('nB', normals(P.D, F[j])); } u.stepB.value = m;
    for (var z = 0; z < 9; z++) { L.push(a0.L[z] + (a1.L[z] - a0.L[z]) * m); K.push(a0.J[z] + (a1.J[z] - a0.J[z]) * m); } u.hL.value.fromArray(L).transpose(); this.joints = K; this.asleep = a0.lid + (a1.lid - a0.lid) * m;
  };
  Man.prototype.draw = function () { // his head and his eyes, on top of what his body does. His mouth stays shut while his words are on the page
    var P = this.now, u = P && P.u, h = this.head, K = this.joints; if (!P) return; var y = Math.max(-66, Math.min(66, this.face + (h.axis === 'y' ? h.now : 0))) * Math.PI / 180, x = (this.up + (P.name === 'q' || this.spoken ? 0 : 8 * this.worn.value) + (h.axis === 'd' ? h.now : 0)) * Math.PI / 180, z = (h.axis === 't' ? h.now : 0) * Math.PI / 180, T = P.T, back = T.clone().transpose(), at = [new V3(K[0], K[1], K[2]), new V3(K[3], K[4], K[5]), new V3(K[6], K[7], K[8])];
    [[u.r1, u.c1, .18], [u.r2, u.c2, .27], [u.r3, u.c3, .55]].forEach(function (q, i) { // shared along the neck, the head goes furthest
      var M = new M4().makeRotationZ(z * q[2]).multiply(new M4().makeRotationX(x * q[2])).multiply(new M4().makeRotationY(y * q[2])), R = q[0].value.setFromMatrix4(M); R.premultiply(T).multiply(back); q[1].value.copy(at[i]); for (var n = i + 1; n < 3; n++) at[n].sub(at[i]).applyMatrix3(R).add(at[i]);
    });
    if (this.mood && P.D.shape[this.mood] && P.geo.attributes.sMood !== P.D.shape[this.mood]) { if (this.feel < .05) P.geo.setAttribute('sMood', P.D.shape[this.mood]); }
    u.faces.value.set(Math.max(this.asleep, this.lid, .32 * this.worn.value), -this.gaze, 0, this.feel);
  };
  function P0(m) { var P = m.now, k; if (P) for (k in P.D.shape) if (P.D.shape[k] === P.geo.attributes.sMood) return k; }
  Man.prototype.alive = function (dt) { // breath, a blink, the head, the hands, words
    var t = this.t, b = this.nextBlink -= dt, h = this.head; this.choose(dt);
    this.lid = b > 0 ? 0 : Math.max(0, Math.min(1, b > -.07 ? -b / .07 : 1 - (-.13 - b) / .11)); if (b < -.24) this.nextBlink = 2.4 + Math.random() * 3.5;
    var go = h.to - h.now, fast = 95 * this.way.quick, want = Math.sign(go) * Math.min(fast, Math.sqrt(2 * 420 * this.way.quick * Math.abs(go))); h.speed += Math.max(-900 * dt, Math.min(900 * dt, want - h.speed)); if (Math.abs(go) < .6 && Math.abs(h.speed) < 30) { h.now = h.to; h.speed = 0; if (h.wait) { var w = h.wait; h.wait = null; h.axis = w[0]; h.to = w[1]; } } else h.now += h.speed * dt;
    var eyes = Math.abs(go) > 6 && h.axis === 'y' ? Math.sign(go) * .8 : !h.to && !this.mood && Math.sin(t * .83) * Math.sin(t * .37 + 2) > .62 ? (Math.sin(t * .21) > 0 ? .7 : -.7) : 0; this.gaze += (eyes - this.gaze) * Math.min(1, dt * 16); // the eyes go first
    var same = this.mood && P0(this) === this.mood; this.feel += ((this.mood && same ? 1 : 0) - this.feel) * Math.min(1, dt * 4);
    if (Math.abs(h.speed) > 60 && this.nextBlink > .4 && Math.random() < dt * 3) this.nextBlink = 0; // people blink when they turn
    if (this.talk > 0) { this.talk -= dt; if (Math.abs(h.to) > 0 && !(h.axis === 'd' && h.to === 18) && !h.wait) this.look(h.axis, 0, 1.5); }
    this.body(dt);
  };
  Man.prototype.tick = function (dt, cx, cz, shadows, high) {
    var P = this.now; if (!P) return; if (this.walk) { this.t += dt; this.alive(dt); this.draw(); this.lit(P, 1); return; }
    this.t += dt; var t = this.t, g = this.g, dx = cx - g.position.x, dz = cz - g.position.z, far = Math.hypot(dx, dz), by = far < (this.near ? 2.5 : 2), to = Math.atan2(dx, dz), q = this.place; if (!q || q.dir === undefined) { if (P.name === 'stand') g.rotation.y = to; else if (this.free_ !== q) { this.free_ = q; g.rotation.y = to; } }
    // he sits still; if you are near, or he is talking to you, his head follows you as far as a neck goes
    var spin = Math.atan2(P.T.elements[6], P.T.elements[8]), off = Math.atan2(Math.sin(to - g.rotation.y - spin), Math.cos(to - g.rotation.y - spin)) * 180 / Math.PI, sees = P.name !== 'q' && P.name !== 'stand' && (by || this.watch || this.talk > 0) && Math.abs(off) < 105, high0 = this.eye + (q && q.h || 0), k0 = 1 - Math.exp(-dt * 3.2 * this.way.quick);
    this.face += ((sees ? Math.max(-60, Math.min(60, off)) : 0) - this.face) * k0; this.up += ((sees ? Math.max(-26, Math.min(16, -Math.atan2((high || 1.6) - high0, Math.max(.6, far)) * 57.3 * .8)) : 0) - this.up) * k0;
    // somebody came close: he lifts his eyes, each in his own time
    if (by !== this.near) { this.near = by; if (by && !this.act) this.nextLook = Math.min(this.nextLook, between(.2, 1)); } this.alive(dt); this.draw();
    var flicker = this.candle ? .93 + .07 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1; P.body.material.emissive.copy(this.tint).multiplyScalar(flicker); this.lit(P, flicker);
    this.under.visible = shadows > 0; if (!this.candle) return;
    var L = this.place.lamp, C = this.candle, k = .8 + .2 * Math.sin(t * 8.7) * Math.sin(t * 3.1), l = new V3(L[0] + .012 * Math.sin(t * 11.3) + .008 * Math.sin(t * 23), L[2] + .01 * Math.sin(t * 17), -L[1] + .01 * Math.sin(t * 13));
    C.halo.material.opacity = k; C.pool.material.opacity = .5 * k; C.flame.scale.set(1, 1.8 + .5 * Math.sin(t * 19), 1);
    this.root.updateMatrixWorld(); var seen = g.matrixWorld;
    var dim = .74 - .13 * Math.max(0, LIGHT.now - 1); // by day a candle hardly throws a shadow
    // the flame is almost touching him, so its true shadow is a huge flat slab: the shadow is thrown from further back and higher, close to his own size
    if (this.walls.length) { var W = this.walls[0], G = g.position, back = Math.max(W.n.dot(l) + W.d, 1.9 * (W.n.dot(G) + W.d) + .4); l.addScaledVector(W.n, back - W.n.dot(l) - W.d); l.y = Math.max(l.y, .7); }
    this.walls.forEach(function (w) { w.visible = shadows > 0 && far < 7; if (w.visible) { w.matrix.multiplyMatrices(flatten(l, w.n, w.d), seen); w.material.color.setRGB(dim, dim * .95, dim * .99); } });
  };
  /* in a room of living light he takes his colours from the lamps around him, the near side from one and the far side from another */
  Man.prototype.lit = function (P, flicker) {
    if (this.seat) { var Q = this.seat, all = LIGHT.sum(Q.position.x, -Q.position.z, .15); Q.mat.color.setRGB(Math.min(1, all.x), Math.min(1, all.y), Math.min(1, all.z)).multiply(Q.tone); }
    var u = P.u, g = this.g, L = this.sky ? this.sky(this) : this.root.parent && !this.out && LIGHT.at(g.position.x, -g.position.z, this.eye * .75 + g.position.y, this.candle && this.place.lamp, flicker); u.rig.value = L ? 1 : 0; if (!L) return; var up = new V3(0, 1, 0);
    [[L.a, u.d1, u.k1], [L.b, u.d2, u.k2]].forEach(function (q) { q[1].value.copy(q[0].d).applyAxisAngle(up, -g.rotation.y).applyMatrix3(P.T).normalize(); q[2].value.copy(q[0].c); }); u.k0.value.copy(L.rest);
    // whoever is spoken to is never a black shape: where the lamps leave his face dark a low warm light comes from the side, and the lamp he had goes behind him
    var c = u.k1.value, dim = 1 - Math.min(1, Math.max(c.x, c.y, c.z) / .6); this.glow = (this.glow || 0) + ((this.spoken ? dim : 0) - (this.glow || 0)) * .05; if (this.glow < .01) return;
    var w = ENG.cam.position.clone().sub(this.root.localToWorld(new V3(g.position.x, this.eye + g.position.y, g.position.z))).setY(0).normalize().applyAxisAngle(up, .95).setY(-.12); u.d2.value.copy(u.d1.value); u.k2.value.copy(c).multiplyScalar(1 + this.glow); u.d1.value.copy(w).applyAxisAngle(up, -g.rotation.y).applyMatrix3(P.T).normalize(); c.lerp(new V3(.78, .46, .25), this.glow);
  };
  Man.prototype.free = function () {
    this.dead = true; if (this.root.parent) this.root.parent.remove(this.root); this.walls.forEach(function (w) { w.material.dispose(); }); if (this.candle) burn(this.candle); if (this.seat) burn(this.seat); this.under.children.slice().forEach(burn); this.away();
  };

  /* ---- a thing somebody left on the floor, a little larger than life so it is seen */
  var left = [], round = 0;
  function thing(file, x, y, h_) {
    var o = new THREE.Group(); left = left.filter(function (q) { return q.parent; }); left.push(o); var s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), overlay(soft(), .9)); o.position.set(x, h_ || 0, -y); s.rotation.x = -Math.PI / 2; s.position.y = .008; o.add(s);
    texture(file).then(function (t) { var width = t.image.width * .0012, h = t.image.height * .0012, m = skin(t, .9); s.scale.set(width * 1.5, width, 1); o.lit = function () { var c = LIGHT.sum(x, y, (h_ || 0) + .15); m.emissive.setRGB(Math.min(1, c.x), Math.min(1, c.y), Math.min(1, c.z)); }; o.lit(); o.face = new THREE.Mesh(new THREE.PlaneGeometry(width, h), m); o.face.position.y = h * .42; o.add(o.face); }, function (e) { console.warn(e); });
    return o;
  }
  return {
    image: image, live: live, thing: thing, unthing: burn,
    make: async function (id, pose) { var mine = round, m = new Man(id); await m.pose(pose || 'stand'); if (mine === round) live.push(m); else m.free(); return m; },
    clear: function () { round++; live.slice().forEach(this.drop); }, // whoever is still on his way is sent back
    /* a man outside: he walks, and his shadow is drawn apart (layer 2 for a man, 3 for a stranger) */
    walker: async function (id, imp) { var m = new Man(id); m.walk = { s: 0, k: 0 }; await m.pose('walk'); var P = m.now, c = P.cast = new THREE.Mesh(P.geo, moving(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), P.u)); c.layers.set(imp ? 3 : 2); c.frustumCulled = false; c.onBeforeRender = function () { P.geo.setDrawRange(P.D.full, P.D.few); }; P.g.add(c); return m; },
    drop: function (m) { var i = live.indexOf(m); if (i >= 0) live.splice(i, 1); m.free(); },
    tick: function (dt, cx, cz, shadows, high) { live.forEach(function (m) { if (m.root.visible) m.tick(dt, cx, cz, shadows, high); }); left.forEach(function (o) { if (o.lit) o.lit(); if (o.face) o.face.rotation.set(-.5, Math.atan2(cx - o.position.x, cz - o.position.z), 0, 'YXZ'); }); }
  };
})();
