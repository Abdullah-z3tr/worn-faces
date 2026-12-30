/* The picture as it reaches the screen. The flat is drawn small, then the last touch of the room one stands in is laid over it: the colour its dark places
   have, what its bright places lean to (light.js). Soft edges, a light grain.
   Drawn small on purpose: it is the look, and it keeps weak computers quick. If a picture takes too long it draws a little smaller by itself. */
window.PAINT = (function () {
  var LINES = [432, 560, 760], rt = null, scene = null, flat = null, u = null, slow = 0, small = 1, P = { grain: .5, bright: 1, lines: 0 };
  function make() {
    rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, stencilBuffer: true }); scene = new THREE.Scene(); flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type); rt.depthTexture.format = THREE.DepthStencilFormat; // the guests' shadows on the walls are laid once, not once for every fold
    u = { t: { value: rt.texture }, grain: { value: .5 }, seed: { value: 0 }, px: { value: new THREE.Vector2() }, shade: { value: new THREE.Vector3() }, high: { value: new THREE.Vector3(1, 1, 1) }, tone: { value: new THREE.Vector4(1, 1, 0, 0) }, far: { value: rt.depthTexture }, back: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() } }; for (var k in LIGHT.U) u[k] = LIGHT.U[k];
    var o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: [
      'varying vec2 v; uniform sampler2D t; uniform float grain, seed; uniform vec2 px;',
      'uniform float time; uniform vec3 shade, high, eye; uniform vec4 tone; uniform sampler2D far; uniform mat4 back;', LIGHT.sunCode(LIGHT.ROOMS.myroom),
      'float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031 + seed); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
      // the shafts under the window: a few steps along the look, as far as the first thing in the way
      'vec3 shaft(vec2 v) { vec4 q = back * vec4(vec3(v, texture2D(far, v).r) * 2. - 1., 1.); vec3 e = q.xyz / q.w - eye; float L = length(e); vec3 d = e / L, i = 1. / d, a = (vec3(-7.7, 0., -8.1) - eye) * i, b = (vec3(-3.2, 2.25, -4.6) - eye) * i, lo = min(a, b), hi = max(a, b); float s = max(0., max(lo.x, max(lo.y, lo.z))), n = min(L, min(hi.x, min(hi.y, hi.z))); if (n <= s) return vec3(0.); vec2 A = onPane(eye + d * s), B = onPane(eye + d * n) - A; B += step(abs(B), vec2(1e-4)) * 1e-4; vec2 t0 = (vec2(.07) - A) / B, t1 = (vec2(.93) - A) / B, mn = min(t0, t1), mx = max(t0, t1); float a0 = max(0., max(mn.x, mn.y)), a1 = min(1., min(mx.x, mx.y)); if (a1 <= a0) return vec3(0.); n = s + (n - s) * a1; s += (n - s) / a1 * a0; float g = (n - s) / 10., k = s + g * h(floor(v * px) + 7.), m = 0.; for (int j = 0; j < 10; j++) { vec3 p = eye + d * k; float o = opening(p, .15); if (o > 0.) m += o * smoothstep(.25, 1.5, k) * smoothstep(0., .8, off_(p)) * (.55 + .45 * sin(p.x * 3.1 + time * .4 + sin(p.y * 4.3 - time * .3) * 1.7) * sin(p.z * 3.7 - time * .23 + p.y * 2.)) * exp((-7.7 - p.x) * .28); k += g; } return cSun * (1. - exp(-m * g * 1.7)) * .046 * tone.w; }',
      'vec3 alive(vec3 c, vec2 v) { if (cSun.r * tone.w > .01) c += shaft(v); c *= tone.x; float m = max(max(c.r, max(c.g, c.b)), 1e-4), e = m * (2.51 * m + .03) / (m * (2.43 * m + .59) + .14); c = mix(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), c * e / m, .60); vec3 s = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float l = dot(s, vec3(.3, .55, .15));',
      '  s = mix(s, shade * (.42 + 2.3 * l), (1. - smoothstep(.0, .50, l)) * .58); s = mix(s, s * high * 1.08, smoothstep(.45, .95, l) * .55); l = dot(s, vec3(.3, .55, .15)); s = clamp(mix(vec3(l), s, tone.y), 0., 1.); s = mix(s, s * s * (3. - 2. * s), tone.z);',
      '  vec2 q = (v - .5) * vec2(1.02, 1.08); s = mix(s, s * (shade * .9 + .06), smoothstep(.40, .86, length(q))); return s + (h(floor(v * px)) - .5) * grain * .050 * (.3 + l); }',
      'void main() { gl_FragColor = vec4(alive(max(texture2D(t, v).rgb, 0.), v), 1.); }'].join('\n') })); o.frustumCulled = false; scene.add(o);
  }
  P.size = function () { small = 1; slow = 0; };
  P.draw = function (R, s, cam, dt, q) {
    if (!rt) make(); var c = R.domElement, high = Math.round(Math.max(Math.min(c.height, 330), Math.min(c.height, LINES[q === undefined ? 1 : q] * small))), W = Math.round(high * c.width / c.height); if (rt.width !== W || rt.height !== high) { rt.setSize(W, high); u.px.value.set(W, high); P.lines = high; }
    if (dt > 0 && dt < .5) { slow += ((dt > .034 ? 1 : dt < .02 ? -.4 : 0) - slow * .02) * dt; if (slow > 1.6 && small > .62) { small -= .12; slow = 0; } }
    u.grain.value = P.grain; u.seed.value = Math.random(); var H = LIGHT.H; if (!H.gain) LIGHT.tick(0, cam.position.x, -cam.position.z);
    u.shade.value.copy(H.shade); u.high.value.copy(H.high); u.tone.value.set(H.gain * P.bright, H.sat, H.con, H.dust); u.eye.value.copy(cam.position); cam.updateMatrixWorld(); u.back.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); LIGHT.U.dots.value = rt.height / 170;
    R.setRenderTarget(rt); R.render(s, cam); R.setRenderTarget(null); R.render(scene, flat);
  };
  return P;
})();
