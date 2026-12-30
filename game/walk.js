/* Walking test: one or more rooms with frozen light, a walking map, a head at 1.62 m. */
(function () {
var $ = function (i) { return document.getElementById(i); }, DEV = /[?&]dev/.test(location.search), ROOMS = ['hall', 'corridor', 'myroom', 'kitchen'], SCREENS = [], PART = {}, USE = [], BLOCK = [], cur = null; if (DEV && /rooms=/.test(location.search)) ROOMS = /rooms=([\w,]+)/.exec(location.search)[1].split(',');
var MORE = { fridge: { hinge: [2.22, .622], open: 100 } }, SET = { vol: .7, amb: 1, fx: 1, tv: 1, sens: 1, inv: false, q: 1, shadow: 2, bright: 1, grain: .5, fov: 68, bob: true, text: 1 }; try { Object.assign(SET, JSON.parse(localStorage.wujuh || '{}')); } catch (e) {}
var R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0x050403);
var cam = new THREE.PerspectiveCamera(70, 1, .04, 40); cam.rotation.order = 'YXZ'; var EYE = 1.62, RAD = .2;
var near = null, NEAR = [[5.25, 3.05, 'السيب اليمين والغرف اللي بعده في الدفعة الجاية', 'السيب ظلام، ومسدود الحين'], [-1.6, 1, 'الصالون أبنيه في الدفعة الجاية', 'باب الصالون مقفول'], [-.8, 5.5, 'الحمام أبنيه في الدفعة الجاية', 'باب الحمام مقفول'], [.6, 0, 'باب الشقة', '']];
var P = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, step: 0, bob: 0 }, KEY = {}, mode = 'menu', ver = null, W = {}, EDGE = 0, last = 0, t = 0, hadLock = false, msgT = 0;

function size() { R.setPixelRatio(Math.min(devicePixelRatio || 1, 1)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? SET.fov + 14 : SET.fov; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

/* ---- loading */
var TL = new THREE.TextureLoader();
function tex(u) { return new Promise(function (ok, no) { TL.load(u, function (x) { x.colorSpace = THREE.SRGBColorSpace; x.flipY = true; x.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); ok(x); }, undefined, no); }); }
function geo(b, g) { var o = g.at, q = new THREE.BufferGeometry(), nb = 3 * g.v; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, nb), 3)); o += nb * 4; q.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, nb), 3, true)); o += nb + (4 - nb % 4) % 4; q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, o, 2 * g.v), 2)); o += 8 * g.v; q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, g.i), 1)); return q; }
async function room(id, v) {
  var hor = v === 'horror', d = 'rooms/' + id + '-' + (hor ? 'lit' : v) + '/', r = await Promise.all([fetch(d + 'room.json').then(function (x) { if (!x.ok) throw Error(d); return x.json(); }), fetch(d + 'mesh.bin').then(function (x) { return x.arrayBuffer(); })]), inf = r[0], g = new THREE.Group(), chan = null, motes = null, SH = {}, parts = {};
  function skin(k) { return SH[k] || (SH[k] = (async function () { var m; if (hor) m = LIGHT.skin.apply(null, [id].concat(await Promise.all(['-c', '-a', '-b'].map(function (e) { return tex(d + k + e + '.jpg'); })))); else m = new THREE.MeshBasicMaterial({ map: await tex(d + k + '.jpg') }); return m; })()); }
  await Promise.all(Object.keys(inf.groups).map(async function (k) {
    var q = geo(r[1], inf.groups[k]), m;
    if (k === 'gem') m = new THREE.MeshPhongMaterial({ color: hor ? 0x2a1a10 : 0x8a7a66, emissive: hor ? 0x1c0d05 : 0x8f7a60, specular: hor ? 0x6a3a18 : 0xffffff, shininess: 60, flatShading: true }), hor && LIGHT.goes(m, id, 'lamp', .22);
    else if (k === 'sky') m = LIGHT.glass();
    else if (k === 'glass') m = new THREE.MeshPhongMaterial({ color: 0x9aa3a0, specular: 0xffffff, shininess: 120, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, emissive: hor ? 0 : 0x4a4c48 }), hor && LIGHT.goes(m, id, 'amb', .5);
    else if (k === 'screen') { var set = id === 'myroom' ? TV : TVN, x = new THREE.CanvasTexture(set.canvas); x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; m = new THREE.MeshBasicMaterial({ map: x }); q.computeBoundingBox(); chan = { m: m, tv: set, mine: id === 'myroom', p: q.boundingBox.getCenter(new THREE.Vector3()).add(new THREE.Vector3(inf.org[0], 0, -inf.org[1])) }; }
    else m = await skin(inf.groups[k].tex || k);
    var o = new THREE.Mesh(q, m), pn = k.slice(0, 5) === 'part_' ? k.slice(5) : ''; o.name = k;
    if (pn) { var h = Object.assign({}, inf.groups[k], MORE[pn]), pv = o; if (h.hinge) { pv = new THREE.Group(); pv.position.set(h.hinge[0], 0, -h.hinge[1]); o.position.set(-h.hinge[0], 0, h.hinge[1]); pv.add(o); } parts[pn] = { o: pv, mesh: o, open: (h.open || 0) * Math.PI / 180, a: 0, to: 0, gap: h.gap && [h.gap[0] + inf.org[0], h.gap[1] + inf.org[1], h.gap[2] + inf.org[0], h.gap[3] + inf.org[1]], room: id }; g.add(pv); return; } g.add(o);
  }));
  if (hor && id === 'myroom') motes = LIGHT.motes(id); g.position.set(inf.org[0], 0, -inf.org[1]); inf.x0 += inf.org[0]; inf.y0 += inf.org[1]; inf.x1 = inf.x0 + inf.nx * inf.cell; inf.y1 = inf.y0 + inf.ny * inf.cell; return { g: g, inf: inf, motes: motes, ch: chan, parts: parts };
}
async function load(v) {
  if (W[v]) return W[v]; var s = new THREE.Scene(), a = await Promise.all(ROOMS.map(function (i) { return room(i, v); })); a.forEach(function (r) { s.add(r.g); if (r.motes) s.add(r.motes); });
  var pa = {}; a.forEach(function (r) { Object.assign(pa, r.parts); }); for (var pk in pa) if (pa[pk].gap) a.forEach(function (r) { var m = r.inf, G = pa[pk].gap, c = m.cell, b = m.map.split(''); for (var j = 0; j < m.ny; j++) for (var i = 0; i < m.nx; i++) { var x = m.x0 + (i + .5) * c, y = m.y0 + (j + .5) * c, wide = G[2] - G[0] > G[3] - G[1]; if (x > G[0] - (wide ? -.03 : .10) && x < G[2] + (wide ? -.03 : .10) && y > G[1] - (wide ? .10 : -.03) && y < G[3] + (wide ? .10 : -.03)) b[j * m.nx + i] = '0'; } m.map = b.join(''); }); // a doorway is walkable; the leaf itself is what stops you
  var o = { s: s, rooms: a, parts: pa };
  if (v === 'horror') { s.add(await PHOTOS.build(tex)); if (ROOMS.indexOf('hall') >= 0) {
      var ft = await tex('img/foot.png'), fm = new THREE.MeshBasicMaterial({ map: ft, blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }); // bare feet: they come in, reach the rug, and stop
      for (var i = 0; i < 6; i++) { var sd = i % 2 ? 1 : -1, an = (48 + i * 3) * Math.PI / 180, fx = .62 + .31 * i * Math.cos(an) - sd * .08 * Math.sin(an), fy = .36 + .31 * i * Math.sin(an) + sd * .08 * Math.cos(an), f = new THREE.Mesh(new THREE.PlaneGeometry(.11, .27), fm); f.scale.x = sd; f.rotation.set(-Math.PI / 2, 0, an - Math.PI / 2); f.position.set(fx, fx < 1.75 || fy < 1.15 ? .006 : .02, -fy); f.renderOrder = 2; s.add(f); } } }
  else { var k = new THREE.PointLight(0xffe0b0, 4, 6); k.position.set(2.6, 2.2, -2); s.add(k); }
  return W[v] = o;
}

/* ---- where a body fits */
function leafs(p, a) { return [2.22, 4.742, .74 * Math.cos(a), .74 * Math.sin(a)]; } // the open door of the fridge: hinge, and how far it reaches
function solid(x, y) { var fd = PART.fridge; if (fd && fd.a > .2) { var L = leafs(fd, fd.a), u = Math.max(0, Math.min(1, ((x - L[0]) * L[2] + (y - L[1]) * L[3]) / (L[2] * L[2] + L[3] * L[3]))); if (Math.hypot(L[0] + L[2] * u - x, L[1] + L[3] * u - y) < RAD) return true; } for (var pk in PART) { var G = PART[pk].gap; if (G && PART[pk].a < PART[pk].open * .8 && x > G[0] - RAD && x < G[2] + RAD && y > G[1] - RAD && y < G[3] + RAD) return true; } for (var bi = 0; bi < BLOCK.length; bi++) { var B = BLOCK[bi]; if (Math.hypot(B.x - x, B.y - y) < RAD + .2) return true; } for (var q = 0, a = W[ver].rooms; q < a.length; q++) { var m = a[q].inf, c = m.cell; if (x < m.x0 - RAD || x > m.x1 + RAD || y < m.y0 - RAD || y > m.y1 + RAD) continue; var i0 = Math.floor((x - RAD - m.x0) / c), i1 = Math.floor((x + RAD - m.x0) / c), j0 = Math.floor((y - RAD - m.y0) / c), j1 = Math.floor((y + RAD - m.y0) / c);
  for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { if (i < 0 || j < 0 || i >= m.nx || j >= m.ny) continue; if (m.map.charCodeAt(j * m.nx + i) === 49) { var dx = m.x0 + (i + .5) * c - x, dy = m.y0 + (j + .5) * c - y; if (dx * dx + dy * dy < RAD * RAD) return true; } } } return false; }
function step(dx, dz) { // straight on if it fits, otherwise along whatever is in the way
  var len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / .025)), s = len / n, a = Math.atan2(dz, dx), hit = false; if (len < 1e-6) return false;
  for (var i = 0; i < n; i++) { var ok = false; for (var k = 0; k < 8 && !ok; k++) for (var g = -1; g < 2 && !ok; g += 2) { var b = a + g * k * .19, r = s * Math.max(.18, Math.cos(k * .19)), x = P.x + r * Math.cos(b), z = P.z + r * Math.sin(b); if (!solid(x, -z)) { P.x = x; P.z = z; ok = true; if (k) hit = true; } } if (!ok) return true; } return hit; }

/* ---- sound */
var AC = null, BUF = {}, amb = null, OUT = null, BUS = {}; // steps and switches stay under the room
function levels() { if (!OUT) return; OUT.gain.value = SET.vol; for (var k in BUS) BUS[k].gain.value = SET[k]; }
/* what a hand does often has several recordings: the same one is never heard twice in a row */
var MANY = { lock: ['lock', 'lock_b', 'lock_c'], open: ['open', 'open_b'], shut: ['shut', 'shut_b'], sit: ['sit', 'sit_b', 'sit_c'], tv: ['tv', 'tv_b', 'tv_c'], lid: ['lid', 'lid_b'], page: ['page', 'page_b', 'page_c'], look: ['look', 'look_b'], cloth: ['cloth', 'h-turn0', 'h-turn1'] }, WAS = {};
var FILES = ('step0 step1 step2 step3 boot0 boot1 boot2 boot3 drag drone ac storm gusts pick static toon boing leap fall bird tip o-fire h-fridge h-click h-pipe0 h-pipe1 h-pipe2 h-wood0 h-wood1 h-wood2 h-wood3 h-sand h-under k-hard0 k-hard1 k-hard2 k-hard3 k-hard4 k-soft0 k-soft1 k-soft2 k-metal k-rub k-nail ' + 'salem rayan faris nader mazen tariq adel yousef hani zaki idris wael'.replace(/\w+/g, 'i-$&')).split(' '); Object.keys(MANY).forEach(function (k) { FILES = FILES.concat(MANY[k]); });
function snd(n, v, rate, soft, bus, from) { if (MANY[n]) { var L = MANY[n].filter(function (x) { return x !== WAS[n] && BUF[x]; }); n = WAS[n] = L[Math.random() * L.length | 0] || n; } if (!AC || !BUF[n]) return; var s = AC.createBufferSource(), g = AC.createGain(), q = s; s.buffer = BUF[n]; s.playbackRate.value = rate || 1; g.gain.value = v; if (soft) { q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = soft; s.connect(q); } q.connect(g).connect(BUS[bus || 'fx']); if (from >= 0) { s.loop = true; s.start(0, from * s.buffer.duration); } else s.start(); return { s: s, g: g }; } // from: goes round and round, starting that far in
/* every sound of the game lies in one file, sounds.bin (audio/pack.py): the length of the list, the list, then the recordings */
var pack = null; window.SND = function (n) { pack = pack || fetch('sounds.bin').then(function (r) { if (!r.ok) throw Error('sounds.bin'); return r.arrayBuffer(); }).then(function (b) { var h = new DataView(b).getUint32(0, true); return { b: b, at: 4 + h, L: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))) }; }).catch(function (e) { pack = null; throw e; }); return pack.then(function (p) { var q = p.L[n]; if (!q) throw Error(n); return p.b.slice(p.at + q[0], p.at + q[0] + q[1]); }); };
async function sound() { if (AC) return AC.resume(); try { AC = new (window.AudioContext || window.webkitAudioContext)(); OUT = AC.createGain(); ['amb', 'fx', 'tv'].forEach(function (k) { BUS[k] = AC.createGain(); BUS[k].connect(OUT); }); levels(); var lim = AC.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 12; lim.attack.value = .002; OUT.connect(lim).connect(AC.destination); await Promise.all(FILES.map(async function (n) { try { BUF[n] = await AC.decodeAudioData(await SND(n)); } catch (e) { console.warn('snd', n, e); } })); } catch (e) { console.warn(e); } }
function ambient() { if (amb) { try { amb.s.stop(); } catch (e) {} amb = null; } var h = ver === 'horror'; amb = snd(h ? 'drone' : 'ac', h ? .24 : .12, 1, 0, 'amb'); if (amb) amb.s.loop = true; }

/* ---- hands */
function say(s, d) { $('msg').textContent = s; $('msg').classList.add('on'); msgT = t + (d || 3); }
function lock() { if (document.pointerLockElement) return; var c = R.domElement; try { var r = c.requestPointerLock && c.requestPointerLock(); r && r.catch && r.catch(function () {}); } catch (e) {} }
function look(dx, dy) { P.yaw -= dx * .0022 * SET.sens; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - dy * .0022 * SET.sens * (SET.inv ? -1 : 1))); }
/* the mouse always turns the head, caught or not. A click does what E does. Where a browser will not catch the mouse, the head goes on turning at the very edge of the window */
var fresh = 0; R.domElement.addEventListener('mousedown', function (e) { if (mode !== 'walk' || e.button) return; var held = !!document.pointerLockElement; lock(); if (held || t - fresh < 20) use(); fresh = t; });
addEventListener('mousemove', function (e) { if (mode !== 'walk') return; if (Math.abs(e.movementX) < 300 && Math.abs(e.movementY) < 300) look(e.movementX, e.movementY); var u = e.clientX / innerWidth * 2 - 1; EDGE = document.pointerLockElement || Math.abs(u) < .94 ? 0 : (Math.abs(u) - .94) * 16 * Math.sign(u); });
document.addEventListener('mouseleave', function () { EDGE = 0; });
function channel() { TV.next(); snd('tv', .3); say('القناة ' + (TV.state().ch + 1) + ': ' + TV.name(), 2); }
function use() { if (aim) channel(); else if (cur) cur.fn(); }
addEventListener('keydown', function (e) { if (mode === 'menu') { if (e.code === 'Escape' && !$('sets').classList.contains('hide')) sets(false); return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (!$('sets').classList.contains('hide')) { if (e.code === 'Escape') sets(false); return; } KEY[e.code] = true; if (window.GAME && GAME.key(e)) return; if (e.code === 'Escape' && mode !== 'menu') pause(mode !== 'pause'); if (mode !== 'walk') return; if (e.code !== 'Escape') lock(); if (e.code === 'KeyE') return use(); if (e.code === 'KeyV' && !(window.GAME && GAME.on)) enter(ver === 'real' ? 'horror' : 'real', true); if (aim && e.code === 'KeyQ') { TV.power(); say(TV.state().on ? 'التلفزيون شغال' : 'طفيت التلفزيون', 2); } });
addEventListener('keyup', function (e) { KEY[e.code] = false; }); addEventListener('blur', function () { KEY = {}; });
document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement) hadLock = true; else if (hadLock) { hadLock = false; if (mode === 'walk' && !busy) pause(true); } });
function pause(on) { if (on && window.GAME && GAME.paused) GAME.paused(); mode = on ? 'pause' : (window.GAME && GAME.on && GAME.hold || 'walk'); KEY = {}; $('pause').classList.toggle('hide', !on); if (on && document.pointerLockElement) document.exitPointerLock(); if (!on && mode === 'walk') lock(); if (AC) on ? AC.suspend() : AC.resume(); }
$('go').onclick = function () { pause(false); }; $('swap').onclick = function () { if (window.GAME && GAME.on) return; pause(false); enter(ver === 'real' ? 'horror' : 'real', true); }; $('home').onclick = function () { if (window.GAME) GAME.leave(); mode = 'menu'; $('pause').classList.add('hide'); $('hud').classList.add('hide'); $('menu').classList.remove('hide'); };
/* ---- settings: sound, picture, hands, reading */
var TABS = [['الصوت', [['vol', 'الصوت كله', 0, 1, .05], ['amb', 'جو الشقة والعاصفة', 0, 1.5, .05], ['fx', 'المؤثرات والخطوات', 0, 1.5, .05], ['tv', 'التلفزيون', 0, 1.5, .05]]],
  ['الرسومات', [['q', 'الجودة', ['خفيفة', 'متوسطة', 'عالية']], ['shadow', 'الظلال', ['بدون', 'خفيفة', 'كاملة']], ['bright', 'السطوع', .7, 1.6, .05], ['grain', 'حبيبات الصورة', 0, 1, .05], ['fov', 'مجال الرؤية', 55, 85, 1]]],
  ['التحكم', [['sens', 'سرعة الالتفات', .4, 2.2, .1], ['inv', 'اعكس فوق وتحت', ['لا', 'نعم']], ['bob', 'اهتزاز المشي', ['بدون', 'عادي']]]],
  ['القراءة', [['text', 'حجم الكلام', ['صغير', 'وسط', 'كبير']]]]], tab = 0;
function apply() { size(); levels(); document.documentElement.style.setProperty('--say', [17, 20, 25][SET.text] + 'px'); PAINT.bright = SET.bright; PAINT.grain = SET.grain * 2; PAINT.size();  }
function keep() { apply(); try { localStorage.wujuh = JSON.stringify(SET); } catch (e) {} }
function sets(on) { $('sets').classList.toggle('hide', !on); if (on) paint(); }
function paint() { var T = $('tabs'), B = $('rows'); T.textContent = ''; B.textContent = ''; TABS.forEach(function (q, i) { var b = document.createElement('button'); b.textContent = q[0]; b.className = i === tab ? 'on' : ''; b.onclick = function () { tab = i; paint(); }; T.appendChild(b); }); $('keys').classList.toggle('hide', TABS[tab][0] !== 'التحكم');
  TABS[tab][1].forEach(function (q) { var k = q[0], row = document.createElement('div'), lab = document.createElement('label'); row.className = 'sl'; lab.textContent = q[1]; row.appendChild(lab); if (Array.isArray(q[2])) { var box = document.createElement('div'); box.className = 'seg'; q[2].forEach(function (nm, i) { var b = document.createElement('button'), bool = typeof SET[k] === 'boolean'; b.textContent = nm; b.className = (bool ? +SET[k] : SET[k]) === i ? 'on' : ''; b.onclick = function () { SET[k] = bool ? !!i : i; keep(); paint(); }; box.appendChild(b); }); row.appendChild(box); } else { var r = document.createElement('input'); r.type = 'range'; r.id = 'set-' + k; lab.htmlFor = r.id; r.min = q[2]; r.max = q[3]; r.step = q[4]; r.value = SET[k]; r.oninput = function () { SET[k] = +r.value; keep(); }; row.appendChild(r); } B.appendChild(row); }); }
document.querySelectorAll('.sets').forEach(function (b) { b.onclick = function () { sets(true); }; }); $('setx').onclick = function () { sets(false); }; $('full').onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
apply();
var busy = false; async function enter(v, keep) {
  if (busy) return; busy = true; var b = $('wait'), old = ''; b.textContent = 'أجهز الشقة...'; if (keep) say('أبدل النسخة...', 60); else lock();
  try { var a = await Promise.all([load(v), sound()]); ver = v; PART = W[v].parts; SCREENS = a[0].rooms.map(function (r) { return r.ch; }).filter(Boolean); var s = a[0].rooms[0].inf.start; if (!keep) { P.x = s[0]; P.z = -s[1]; P.yaw = (s[2] - 90) * Math.PI / 180; P.pitch = -.08; } else if (solid(P.x, -P.z)) free(); TV.set(v === 'horror', 4); TVN.set(v === 'horror', 1);
    P.vx = P.vz = 0; mode = 'walk'; $('menu').classList.add('hide'); $('hud').classList.remove('hide'); base(); $('tip').textContent = window.GAME && GAME.on ? '' : (v === 'real' ? 'النسخة العادية' : 'النسخة المرعبة') + ' | V تبدل | Esc توقف'; EAR.quiet(); ambient(); apply(); if (AC) AC.resume(); if (!(window.GAME && GAME.on)) say(v === 'real' ? 'هذي صالتك. غرفتك من السيب اللي على اليسار.' : 'الأخبار في تلفزيون الصالة', 3.5); }
  catch (e) { console.error(e); b.textContent = 'ما اشتغلت، حدّث الصفحة'; busy = false; return; } b.textContent = old; busy = false; }
function free() { for (var r = .05; r < 2; r += .05) for (var a = 0; a < 6.28; a += .4) if (!solid(P.x + r * Math.cos(a), -P.z + r * Math.sin(a))) { P.x += r * Math.cos(a); P.z -= r * Math.sin(a); return; } }
/* an extra version of the rooms that is kept out of the repository: only a local copy of the game looks for it */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) fetch('rooms/hall-real/room.json').then(function (r) { if (r.ok) { $('mine').classList.remove('hide'); $('mine').onclick = function () { enter('real'); }; } }, function () {});
window.ENG = { $: $, P: P, W: W, R: R, cam: cam, SET: SET, USE: USE, BLOCK: BLOCK, KEY: KEY, tex: tex, snd: snd, say: say, enter: enter, gate: gate, base: function () { base(); }, solid: function (x, y) { return solid(x, y); }, size: size, sound: sound, lock: lock, sets: sets, save: keep, part: function (n) { return PART[n]; }, bus: function (k) { return BUS[k]; }, ac: function () { return AC; }, amb: function () { return amb; }, ver: function () { return ver; }, get mode() { return mode; }, set mode(v) { mode = v; if (v !== 'walk') { KEY = {}; $('act').classList.add('hide'); pickUse.s = ''; } }, get t() { return t; } };

/* ---- every picture */
var aim = false, F = new THREE.Vector3(), ms = 16, tv = new THREE.Vector3();
function gate(n, on, vol) { var p = PART[n]; if (!p) return; p.to = on ? p.open : 0; snd(on ? 'open' : 'shut', (vol === undefined ? 1 : vol) * (on ? .42 : .5), .95 + Math.random() * .1, 4200); }
function doors(dt) { for (var k in PART) { var p = PART[k]; if (p.a !== p.to) { var v = (p.to > p.a ? 1.9 : 2.6) * dt; p.a = Math.abs(p.to - p.a) <= v ? p.to : p.a + v * Math.sign(p.to - p.a); var e = p.a / p.open; p.o.rotation.y = p.open * (e * e * (3 - 2 * e)); } } }
function base() { // what can always be used, in both versions
  USE.length = 0; ['kitchen'].forEach(function (n) { if (PART[n]) USE.push({ x: .65, y: 4.03, h: 1.1, r: 1.35, thru: 1, get t() { return PART[n].to ? 'سكّر الباب' : 'افتح الباب'; }, fn: function () { if (PART[n].to && Math.abs(P.x - .65) < .7 && Math.abs(-P.z - 4.05) < .42) return say('وخّر عن الباب عشان يتسكر', 2); gate(n, !PART[n].to); } }); });
  if (PART.fridge) USE.push({ x: 2.6, y: 4.78, h: 1.2, r: 1.5, get t() { return PART.fridge.to ? 'سكّر الثلاجة' : 'افتح الثلاجة'; }, fn: function () { if (!PART.fridge.to) for (var a = .2; a <= PART.fridge.open; a += .15) { var L = leafs(0, a); for (var q = 0; q <= 1; q += .1) if (Math.hypot(L[0] + L[2] * q - P.x, L[1] + L[3] * q + P.z) < RAD + .02) return say('وخّر شوي عشان تنفتح الثلاجة', 2); } gate('fridge', !PART.fridge.to, .5); } }); }
function place(x, y) { return x > -1.62 && x <= 0 ? 'corridor' : x < 0 ? 'myroom' : y > 4.1 ? 'kitchen' : 'hall'; }
function open_(x, y) { if (place(P.x, -P.z) === place(x, y)) return true; var d = Math.hypot(P.x - x, -P.z - y); for (var s = .3; s < d; s += .08) if (solid(x + (P.x - x) * s / d, y + (-P.z - y) * s / d)) return false; return true; }
function pickUse() { var best = null, bs = .80; cam.getWorldDirection(F); for (var i = 0; i < USE.length; i++) { var u = USE[i]; if (u.when && !u.when()) continue; var dx = u.x - cam.position.x, dy = u.h - cam.position.y, dz = -u.y - cam.position.z, d = Math.hypot(dx, dz); if (d >= u.r) continue; if (d < 1.3) { var see = F.y / Math.max(.2, Math.hypot(F.x, F.z)) * d; dy = Math.max(dy, Math.min(see, u.man ? .1 : dy + .5)); } var q = (F.x * dx + F.y * dy + F.z * dz) / (Math.hypot(dx, dy, dz) || 1); if (q > bs && (u.thru || open_(u.x, u.y))) { bs = q; best = u; } } cur = best; var s = best && mode === 'walk' && !aim ? best.t : ''; if (s !== pickUse.s) { pickUse.s = s; $('act').classList.toggle('hide', !s); $('actt').textContent = s; } }
/* both televisions: each plays by itself, louder as you come near; only the one in my room can be changed from here */
function screens(dt) {
  var was = aim; aim = false; cam.getWorldDirection(F); var fl = Math.hypot(F.x, F.z) || 1, walking = mode === 'walk';
  SCREENS.forEach(function (s) {
    var dx = s.p.x - cam.position.x, dz = s.p.z - cam.position.z, far = Math.hypot(dx, dz), facing = (F.x * dx + F.z * dz) / (fl * far || 1), inside = s.mine ? P.x < -1.6 && -P.z > 4.1 : P.x > -.1 && -P.z < 4.1;
    if (s.mine && walking) aim = inside && far < 3.4 && facing > .86;
    s.tv.audio(AC, snd); if (s.tv.frame(dt, far < 8 && facing > .3 && (inside || P.x < 0), Math.max(0, 1 - far / 8) * (inside ? (s.mine ? .6 : .5) : .14))) s.m.map.needsUpdate = true;
    if (ver === 'horror') s.mine ? s.m.color.setRGB(.36, .60, 1.35) : s.m.color.setRGB(.62, .74, 1.12); });
  if (aim !== was) $('use').classList.toggle('hide', !aim); }
function tick(dt) {
  t += dt; if (EDGE) P.yaw -= EDGE * dt * 1.7; var k = function (a, b) { return (KEY[a] || KEY[b]) ? 1 : 0; }, f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'), s = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), n = Math.hypot(f, s) || 1, sp = (KEY.ShiftLeft || KEY.ShiftRight ? 3.1 : 1.95), S = Math.sin(P.yaw), C = Math.cos(P.yaw), e = 1 - Math.exp(-dt * (f || s ? 13 : 20));
  P.vx += (sp * (-S * f + C * s) / n - P.vx) * e; P.vz += (sp * (-C * f - S * s) / n - P.vz) * e; var x = P.x, z = P.z, hit = step(P.vx * dt, P.vz * dt), d = Math.hypot(P.x - x, P.z - z), v = d / Math.max(dt, .001); if (hit) { var kk = Math.min(1, v / (Math.hypot(P.vx, P.vz) + .01)); P.vx *= .5 + .5 * kk; P.vz *= .5 + .5 * kk; }
  P.step += d; if (P.step > (sp > 2 ? 1.0 : .74)) { P.step = 0; snd('step' + (Math.random() * 4 | 0), sp > 2 ? .26 : .17, .92 + Math.random() * .16, 2000); } P.bob += (Math.min(1, v / 1.5) * (SET.bob ? 1 : 0) - P.bob) * e; var ph = t * (sp > 2 ? 11 : 7.6);
  cam.position.set(P.x + C * Math.cos(ph / 2) * .006 * P.bob, EYE + Math.sin(ph) * .011 * P.bob, P.z - S * Math.cos(ph / 2) * .006 * P.bob); cam.rotation.set(P.pitch, P.yaw, 0); doors(dt); pickUse();
  screens(dt);
  // doors to rooms that are not built yet say so, once per visit
  cam.getWorldDirection(F); for (var hi = 0, nh = null; hi < NEAR.length; hi++) { var N = NEAR[hi], nx = N[0] - P.x, nz = -N[1] - P.z, nd = Math.hypot(nx, nz); if (nd < .8 && (F.x * nx + F.z * nz) / (nd * (Math.hypot(F.x, F.z) || 1)) > .7) nh = N; } if (nh !== near) { near = nh; if (nh && nh[ver === 'horror' ? 3 : 2]) say(nh[ver === 'horror' ? 3 : 2], 3); }
  if (msgT && t > msgT) { msgT = 0; $('msg').classList.remove('on'); }
  if (window.GAME && GAME.on) GAME.tick(dt);
}
function frame(now) { requestAnimationFrame(frame); var dt = Math.max(0, Math.min(.05, (now - last) / 1000)); ms += ((now - last) - ms) * .05; last = now; LIGHT.tick(dt, P.x, -P.z); if (mode === 'menu' && !document.hidden) { if (amb) { try { amb.s.stop(); } catch (e) {} amb = null; } if (window.EAR) EAR.first(dt); } if (document.hidden || !ver || mode === 'menu') return; if (mode === 'walk') tick(dt); else if (window.GAME && GAME.on && mode !== 'pause') { doors(dt); t += dt; screens(dt); GAME.scene(dt); } if (window.GAME && GAME.on && GAME.draw()) return; if (ver === 'horror') PAINT.draw(R, W[ver].s, cam, dt, SET.q); else R.render(W[ver].s, cam); }
requestAnimationFrame(function (n) { last = n; frame(n); });
/* a page may only make a sound after it was touched. The first touch of any kind is enough, and a sound that was stopped behind another page comes back */
sound.has = function (n) { return BUF[n]; };
['pointerdown', 'keydown'].forEach(function (k) { addEventListener(k, function () { if (!AC) sound(); else if (AC.state !== 'running' && mode !== 'pause') AC.resume(); }, true); });
document.addEventListener('visibilitychange', function () { if (AC) document.hidden ? AC.suspend() : mode !== 'pause' && AC.resume(); });
$('menu').addEventListener('click', function (e) { if (e.target.closest('button')) snd('pick', .3); });
R.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); location.reload(); });
if (DEV) window.DBG = { go: function (x, y, a, b) { P.x = x; P.z = -y; P.yaw = (a - 90) * Math.PI / 180; P.pitch = b || 0; P.vx = P.vz = 0; tick(.001); R.render(W[ver].s, cam); return solid(x, y); },
  walk: function (keys, sec) { keys.forEach(function (k) { KEY[k] = true; }); var x = P.x, z = P.z; for (var i = 0; i < sec * 60; i++) tick(1 / 60); keys.forEach(function (k) { KEY[k] = false; }); R.render(W[ver].s, cam); return [+(P.x).toFixed(2), +(-P.z).toFixed(2), +Math.hypot(P.x - x, P.z - z).toFixed(2)]; }, aim: function () { return aim; }, P: P, KEY: KEY, enter: enter, tick: tick, solid: solid, W: W, R: R, cam: cam, ms: function () { return ms; }, draw: function () { R.render(W[ver].s, cam); }, mode: function () { return mode; }, snd: snd, AC: function () { return AC; }, OUT: function () { return OUT; } };
})();
