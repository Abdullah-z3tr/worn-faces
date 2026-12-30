/* The first page. The street through the eye in the door, with somebody in it who never moves while you look, and at both sides the eyes and the mouths of all of them.
   The same page stands behind the pause and the cards. */
window.MENU = (function () {
  var $ = function (i) { return document.getElementById(i); }, IDS = 'salem rayan faris nader mazen tariq adel yousef hani zaki idris wael'.split(' '), W = 324, H = 122, EYES = IDS.filter(function (q) { return q !== 'wael' && q !== 'adel'; }), KEY = 'wujuhSeen', bits = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function any(a) { return a[Math.random() * a.length | 0]; }
  function mixed(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ready = new Promise(function (ok) { var i = new Image(); i.onload = function () { bits = i; ok(); }; i.src = 'menu/bits.webp'; });
  /* one narrow cutting. col: 0 and 1 his eyes, 2 and 3 his mouth, the second of each when it is no longer his */
  function cutting(c, id, col, green) {
    c.width = W; c.height = H; ready.then(function () {
      var g = c.getContext('2d'); g.drawImage(bits, col * W, IDS.indexOf(id) * H, W, H, 0, 0, W, H);
      if (green) { g.globalCompositeOperation = 'color'; g.fillStyle = '#5f8a74'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#7f9a8a'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    }); return c;
  }
  /* ---- the name of the game is made like the cuttings beside it: printed, worn, cut across, and put together again not quite in its place */
  function noise(seed) { // soft hills between 0 and 1
    var T = new Float32Array(65536), n = seed; for (var i = 0; i < 65536; i++) { n = (n * 16807) % 2147483647; T[i] = n / 2147483647; }
    return function (x, y) { var a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var p = (b & 255) << 8, q = (b + 1 & 255) << 8, c = a & 255, d = a + 1 & 255; return (T[p + c] * (1 - f) + T[p + d] * f) * (1 - g) + (T[q + c] * (1 - f) + T[q + d] * f) * g; };
  }
  function printed(w, h, draw, wear) { // what draw() puts down, with the uneven edge of torn paper and the bald spots of old ink
    var c = document.createElement('canvas'), g, a, o, A, O, N = noise(7), M = noise(91); c.width = w; c.height = h; g = c.getContext('2d', { willReadFrequently: true }); draw(g); a = g.getImageData(0, 0, w, h); o = g.createImageData(w, h); A = a.data; O = o.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var u = x + (N(x / 24, y / 24) - .5) * 8 + (N(x / 6 + 50, y / 6) - .5) * 3.4 | 0, v = y + (N(x / 24 + 90, y / 24 + 40) - .5) * 8 + (N(x / 6, y / 6 + 70) - .5) * 3.4 | 0; if (u < 0 || v < 0 || u >= w || v >= h) continue; var q = (v * w + u) * 4; if (!A[q + 3]) continue;
      var bald = wear * Math.max(0, M(x / 46, y / 30) - .52) * 2.2 + .06, k = M(x / 2.6 + 9, y / 2.6) * .7 + M(x / 9, y / 1.7 + 30) * .3, p = (y * w + x) * 4; O[p] = A[q]; O[p + 1] = A[q + 1]; O[p + 2] = A[q + 2]; O[p + 3] = A[q + 3] * Math.min(1, Math.max(0, (k - bald) * 9));
    }
    g.putImageData(o, 0, 0); return c;
  }
  var INK = '#e9f1ea', sheet = null;
  function title() {
    return document.fonts.load('700 100px Plex', 'وجوه').then(function () {
      var c = $('title'), w = c.width, h = c.height; sheet = printed(w, h, function (g) { g.fillStyle = INK; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = '700 296px Plex'; g.setTransform(1, 0, 0, 1.12, 560, 394); g.fillText('مستعارة', 0, 0); g.font = '700 146px Plex'; g.setTransform(1, 0, 0, 1.12, 846, 146); g.fillText('وجوه', 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); }, .42); put(REST); });
  }
  var REST = [-6, 6], CUTS = [[0, 0], [268, 240], [338, 356], [520, 520]]; // where the name is cut, at its left and at its right end
  function put(by) { // by: how far the middle and the lower piece have slipped
    var c = $('title'), g = c.getContext('2d'), w = c.width; g.clearRect(0, 0, w, c.height); [0, by[0], by[1]].forEach(function (x, i) { var a = CUTS[i], b = CUTS[i + 1]; g.save(); g.beginPath(); g.moveTo(0, a[0] + (i ? 2 : 0)); g.lineTo(w, a[1] + (i ? 2 : 0)); g.lineTo(w, b[1] - 2); g.lineTo(0, b[0] - 2); g.clip(); g.drawImage(sheet, x, 0); g.restore(); });
  }
  /* ---- the cuttings at both sides: five and five, and now and then one of them is somebody else */
  function sides() {
    ['eyes', 'mouths'].forEach(function (k, s) {
      var box = $(k), of = s ? IDS : EYES, row = mixed(of).slice(0, 5); row.forEach(function (id, i) { var d = document.createElement('div'); d.className = 'bit'; d.appendChild(cutting(document.createElement('canvas'), id, s * 2, true)); box.appendChild(d); });
      setInterval(function () { if (document.hidden || getComputedStyle($('deco')).display === 'none') return; var i = Math.random() * 5 | 0, id = any(of.filter(function (q) { return row.indexOf(q) < 0; })), d = box.children[i], c = cutting(document.createElement('canvas'), id, s * 2 + (Math.random() < .3 ? 1 : 0), true); row[i] = id; c.className = 'new'; d.appendChild(c); setTimeout(function () { c.className = ''; }, 60); setTimeout(function () { while (d.children.length > 1) d.removeChild(d.firstChild); }, 1900); }, s ? 5300 : 4100);
    });
  }
  /* ---- the street behind the glass, live (street.js). The light fails now and then, and each time it comes back he stands nearer. Only his shape is seen, never a face */
  var E = window.ENG, T3 = THREE, eye = null, PLACES = [[4.3, -19, 7], [3.0, -11.2, 7], [.2, -7.6, 6.5], [1.1, -4.6, 5], null], px = 0, py = 0;
  function open() { return !$('menu').classList.contains('hide') && !document.hidden; }
  function makeEye() {
    var rt = new T3.WebGLRenderTarget(640, 640, { samples: 2, type: T3.HalfFloatType }), cam = new T3.PerspectiveCamera(92, 1, .05, 60), scene = new T3.Scene(), u = { t: { value: rt.texture }, lit: { value: 0 }, at: { value: new T3.Vector2() }, now: { value: 0 } }, pic = new T3.TextureLoader().load('menu/man.webp'), mu = { p: { value: pic }, far: { value: 0 } }; cam.position.set(.6, 1.5, .17); cam.rotation.set(-.02, Math.PI, 0);
    scene.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: [
      'varying vec2 v; uniform sampler2D t; uniform float lit, now; uniform vec2 at; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }',
      'vec3 green(float l) { vec3 c = mix(vec3(2., 14., 10.), vec3(6., 34., 25.), smoothstep(0., .10, l)); c = mix(c, vec3(20., 66., 50.), smoothstep(.10, .28, l)); c = mix(c, vec3(62., 116., 92.), smoothstep(.28, .5, l)); c = mix(c, vec3(128., 178., 150.), smoothstep(.5, .75, l)); return mix(c, vec3(206., 230., 210.), smoothstep(.75, 1., l)) / 255.; }', // the greens of the page, as in art/menu-paint.py
      'void main() { float q = length(v); vec2 s = v * (.50 + .42 * q * q) + at; vec3 c = pow(max(texture2D(t, .5 + .5 * s).rgb, 0.), vec3(1. / 2.2)); float l = dot(c, vec3(.42, .42, .16)); l = pow(l, 1.2) * 1.95 * lit + (h(floor(v * 300.) + floor(now * 14.)) - .5) * .035; gl_FragColor = vec4(green(clamp(l, 0., 1.)), 1.); }'].join('\n') })));
    var man = new T3.Mesh(new T3.PlaneGeometry(1.04, 1.86), new T3.ShaderMaterial({ uniforms: mu, transparent: true, depthTest: false, depthWrite: false, side: T3.DoubleSide, vertexShader: 'varying vec2 v; void main() { v = vec2(1. - uv.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D p; uniform float far; void main() { vec4 a = texture2D(p, v); a.a = max(a.a, .55 * smoothstep(1., .2, length((v - vec2(.5, .022)) / vec2(.34, .022)))); gl_FragColor = vec4(mix(vec3(.002) + a.r * vec3(.16, .15, .12), vec3(.018, .05, .042), far), a.a); }' })); man.visible = false;
    return { rt: rt, cam: cam, scene: scene, flat: new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), u: u, man: man, mu: mu };
  }
  function stands(i) { var p = PLACES[i], m = eye.man; if (!(m.visible = !!p)) return; m.position.set(p[0], (p[1] < -9 && p[1] > -13 ? -.31 : -.45) + .90, -p[1]); eye.mu.far.value = 1 - Math.exp(p[1] * .03); }
  function live() {
    var c = $('view'), g = c.getContext('2d'), R = E.R, last = 0, at = 0, left = PLACES[0][2], dark = 0, lit = 0, slip = 99, size = new T3.Vector2();
    STREET.show(2 + Math.random() * 3 | 0, 1, (eye = makeEye()).cam).then(function () { STREET.scene.add(eye.man); stands(still ? 1 : 0); requestAnimationFrame(frame); });
    if (!still) addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
    function frame(now) {
      requestAnimationFrame(frame); if (!open()) { if (eye.man.parent) eye.man.parent.remove(eye.man); last = 0; return; } if (now - last < 30) return; var dt = Math.min(.1, (now - last) / 1000), u = eye.u, n; if (!last) dt = 0; last = now; if (!eye.man.parent) STREET.scene.add(eye.man);
      if (!still) { STREET.tick(dt); if ((left -= dt) < 0) { left = 99; dark = 1.5; slip = 0; } if (dark > 0) { var was = dark; dark -= dt; if (was > .8 && dark <= .8) stands(at = (at + 1) % PLACES.length); if (dark <= 0) left = PLACES[at] ? PLACES[at][2] : 6; }
      /* the pieces of the name slip when the light fails */
      if (slip < 99 && sheet) { var k = Math.floor((1.5 - dark) / .14); if (dark <= 0) { slip = 99; put(REST); } else if (k !== slip) { slip = k; put(k % 3 === 2 ? REST : [REST[0] + (Math.random() - .5) * 46, REST[1] + (Math.random() - .5) * 40]); } } }
      var to = dark > 1.35 ? .3 : dark > 1.2 ? .9 : dark > .45 ? .02 : dark > .3 ? .7 : dark > .2 ? .15 : 1; lit += (to - lit) * Math.min(1, dt * (dark > 0 ? 26 : 5)); u.lit.value = lit; u.now.value = now / 1000; u.at.value.x += (px * .05 - u.at.value.x) * Math.min(1, dt * 3); u.at.value.y += (-py * .04 - u.at.value.y) * Math.min(1, dt * 3);
      n = Math.min(R.domElement.width, R.domElement.height, Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 1.5)), 640); if (!n) return; if (c.width !== n) c.width = c.height = n; R.getSize(size); R.setRenderTarget(eye.rt); R.render(STREET.scene, eye.cam); R.setRenderTarget(null); R.setViewport(0, 0, n, n); R.render(eye.scene, eye.flat); R.setViewport(0, 0, size.x, size.y); g.drawImage(R.domElement, 0, R.domElement.height - n, n, n, 0, 0, n, n);
    }
  }
  /* ---- the collection: everybody who ever came to the door, and every end that was reached, in all games */
  function kept() { try { var q = JSON.parse(localStorage[KEY] || '{}'); return { men: q.men || {}, ends: q.ends || {} }; } catch (e) { return { men: {}, ends: {} }; } }
  function note(kind, id) { var q = kept(); q[kind][id] = (q[kind][id] || 0) + 1; try { localStorage[KEY] = JSON.stringify(q); } catch (e) {} }
  function collection() {
    var q = kept(), F = $('faces'), E = $('ends'), ends = GAME.ENDS; F.textContent = E.textContent = '';
    IDS.forEach(function (id) { var d = document.createElement('div'), n = document.createElement('b'), c = document.createElement('canvas'); d.className = 'face' + (q.men[id] ? '' : ' none'); if (q.men[id]) cutting(c, id, 0, true); else { c.width = W; c.height = H; } d.appendChild(c); n.textContent = q.men[id] ? STORY.men[id].name : 'ما دق بابك'; d.appendChild(n); F.appendChild(d); });
    Object.keys(ends).forEach(function (k) { var p = document.createElement('p'); p.className = q.ends[k] ? '' : 'none'; p.textContent = q.ends[k] ? ends[k][0] : 'نهاية ما وصلتها'; E.appendChild(p); });
    $('coll').classList.remove('hide'); $('collx').focus();
  }
  $('album').onclick = collection; $('collx').onclick = function () { $('coll').classList.add('hide'); $('album').focus(); };
  $('quit').onclick = function () { window.close(); setTimeout(function () { $('bye').classList.remove('hide'); $('byex').focus(); }, 150); }; $('byex').onclick = function () { $('bye').classList.add('hide'); };
  addEventListener('keydown', function (e) { if (e.code !== 'Escape') return; ['coll', 'bye'].forEach(function (k) { $(k).classList.add('hide'); }); });
  title(); sides(); live();
  return { look: function (id, imp) { return cutting(document.createElement('canvas'), id, imp ? 1 : 0, true); }, note: note };
})();
