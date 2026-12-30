/* The wall over the desk: small photographs of this very flat on a red thread, one more every morning. Nobody says who hangs them.
   Each asks one thing about the man who lives here, and he answers it once (story.js, "photos"). */
window.PHOTOS = (function () {
  var WALL = -1.738, W = .150, H = .180, AT = [[7.70, 1.68, 4], [7.40, 1.63, -5], [7.10, 1.67, 3], [6.80, 1.64, -3], [7.58, 1.36, -4], [7.27, 1.33, 5], [6.96, 1.37, -2]], CELL = 7;
  var root = null, cards = [], dim = [], map = null;
  function soft() { var c = document.createElement('canvas'), g; c.width = c.height = 64; g = c.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(12, 12, 40, 40); return new THREE.CanvasTexture(c); }
  async function build(tex) {
    if (root) return root; root = new THREE.Group(); map = await tex('img/photos.webp'); var shade = new THREE.MeshBasicMaterial({ map: soft(), transparent: true, depthWrite: false });
    cards = AT.map(function (p, i) {
      var g = new THREE.PlaneGeometry(W, H, 6, 1), uv = g.attributes.uv, q = g.attributes.position, m = new THREE.MeshBasicMaterial({ map: map }), o = new THREE.Mesh(g, m), s = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, H * 1.45), shade), pin = new THREE.Mesh(new THREE.SphereGeometry(.0065, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb02418 })), all = new THREE.Group();
      for (var k = 0; k < uv.count; k++) { uv.setX(k, (i + uv.getX(k)) / CELL); q.setZ(k, .010 * Math.pow(Math.abs(q.getX(k)) / (W / 2), 2) * (q.getY(k) < 0 ? 1 : .2)); } // old paper curls at the foot
      s.position.set(.006, -.010, -.001); o.position.z = .003; pin.position.set(0, H / 2 - .010, .010); all.add(s, o, pin); all.position.set(WALL, p[1], -p[0]); all.rotation.set(0, -Math.PI / 2, p[2] * Math.PI / 180, 'YXZ'); root.add(all); dim.push([m, 1, p], [pin.material, null, p]); return all;
    });
    [[0, 1, 2, 3], [4, 5, 6]].forEach(function (L) { // the thread goes from pin to pin and hangs a little between them
      var P = []; L.forEach(function (i, n) { var a = AT[i]; if (n) { var b = AT[L[n - 1]]; P.push(new THREE.Vector3(WALL - .006, (a[1] + b[1]) / 2 + H / 2 - .035, -(a[0] + b[0]) / 2)); } P.push(new THREE.Vector3(WALL - .010, a[1] + H / 2 - .010, -a[0])); });
      var m = new THREE.MeshBasicMaterial({ color: 0xa8281a }); root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .0013, 5), m)); dim.push([m, null, AT[L[1]]]);
    });
    dim.forEach(function (q) { q.own = q[0].color.clone(); }); return root;
  }
  return {
    AT: AT, X: WALL, build: build, show: function (n) { cards.forEach(function (o, i) { o.visible = i < n; }); },
    tick: function () { if (root) dim.forEach(function (q) { var c = LIGHT.sum(WALL - .05, q[2][0], q[2][1]); q[0].color.setRGB(q.own.r * Math.min(1, c.x * 1.9), q.own.g * Math.min(1, c.y * 1.9), q.own.b * Math.min(1, c.z * 1.9)); }); }
  };
})();
