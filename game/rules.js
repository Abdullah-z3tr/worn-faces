/* The rules of the seven days, with nothing about pictures or sound in them.
   The page and tests/balance.cjs both run this same file, so what is measured is what is played. */
(function (root) {
  var CFG = {
    days: 7, humans: 6, impostors: 6,
    energy: [0, 3, 3, 3, 3, 3, 4, 4],            // by day, back every morning
    arrive: [0, 2, 3, 2, 1, 2, 1, 1],            // how many knock each night: twelve in all
    signs: [null, null, 'teeth', 'nails', 'eyes', 'ear', 'palm', 'shadow'], // the news of day 2 tells of teeth, and so on
    ask: [3, 5, 7],                              // the nights somebody asks whether you are alone
    danger: 2,                                   // this many impostors under one roof and somebody dies
    // how likely a body carries a sign. Everybody's life explains two of the six (OWN below): his work, an old wound.
    // A person mostly has only those; an impostor has whatever he failed to copy, explained or not.
    has: { human: { own: .60, other: .08 }, impostor: { own: .75, other: .80 } },
    // luck may not decide the first nights: at least this many people among the first so many who knock
    fair: [[4, 2, 3], [6, 3, 4]],
    opens: ['mazen', 'wael', 'zaki', 'salem', 'hani']
  };
  var ALL = CFG.signs.filter(Boolean);
  function shuffle(L, rnd) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  /* the two signs that each one's own story explains */
  var OWN = { salem: ['eyes', 'teeth'], rayan: ['palm', 'nails'], faris: ['nails', 'ear'], nader: ['palm', 'eyes'], mazen: ['nails', 'ear'], tariq: ['shadow', 'eyes'], adel: ['eyes', 'ear'], yousef: ['teeth', 'palm'], hani: ['teeth', 'shadow'], zaki: ['ear', 'shadow'], idris: ['palm', 'nails'], wael: ['shadow', 'teeth'] };
  /* twelve people, six of each kind, in a new order every game */
  function deal(ids, rnd) {
    var who, kind, men = {}; do who = shuffle(ids, rnd); while (CFG.opens.indexOf(who[0]) < 0 || who.indexOf('idris') < 4); // the first voice at the door has to be one that holds you
    do kind = shuffle(who.map(function (id, i) { return i < CFG.impostors; }), rnd); while (!CFG.fair.every(function (f) { var h = kind.slice(0, f[0]).filter(function (k) { return !k; }).length; return h >= f[1] && h <= f[2]; }));
    who.forEach(function (id, n) { var imp = kind[n], p = CFG.has[imp ? 'impostor' : 'human'], s = {}; ALL.forEach(function (k) { s[k] = rnd() < (OWN[id].indexOf(k) >= 0 ? p.own : p.other); }); men[id] = { imp: imp, sign: s }; });
    return { order: who, men: men };
  }
  function fresh(rnd) { var d = deal(Object.keys(OWN), rnd); return { v: 2, day: 1, phase: 'day', energy: CFG.energy[1], news: 0, order: d.order, men: d.men, guests: [], gone: [], met: 0, sat: 0 }; }
  /* the signs the news has told of so far: only what was really watched counts, so pass S.news */
  function known(day) { return CFG.signs.slice(2, day + 1).filter(Boolean); }
  function watch(S) { S.news = S.day; return CFG.signs[S.day]; }
  /* who knocks tonight */
  function line(S) { var a = 0; for (var i = 1; i < S.day; i++) a += CFG.arrive[i]; return S.order.slice(a, a + CFG.arrive[S.day]); }
  function guest(S, id) { return S.guests.filter(function (g) { return g.id === id; })[0]; }
  function enter(S, id) { S.guests.push({ id: id, day: S.day, seen: {} }); }
  function refuse(S, id) { S.gone.push({ id: id, how: 'refused', day: S.day }); }
  function canExam(S, g) { return S.phase === 'day' && g.day < S.day; }
  function left(S, g) { return known(S.news).filter(function (k) { return !g.seen[k]; }); }
  function exam(S, g, k) { if (!canExam(S, g) || S.energy < 1 || g.seen[k] || known(S.news).indexOf(k) < 0) return null; S.energy--; g.seen[k] = S.day; return { sign: k, on: S.men[g.id].sign[k] }; }
  function canExpel(g) { return Object.keys(g.seen).length > 0; }
  function expel(S, g) { if (!canExpel(g)) return false; S.guests.splice(S.guests.indexOf(g), 1); S.gone.push({ id: g.id, how: 'expelled', day: S.day }); return true; }
  /* he asked to go, and you opened for him */
  function letGo(S, g) { S.guests.splice(S.guests.indexOf(g), 1); S.gone.push({ id: g.id, how: 'left', day: S.day }); }
  function count(S) { var i = S.guests.filter(function (g) { return S.men[g.id].imp; }).length; return { imp: i, hum: S.guests.length - i }; }
  /* while you sleep */
  function night(S, rnd) { var c = count(S); if (c.imp < CFG.danger || !c.hum) return null; var H = S.guests.filter(function (g) { return !S.men[g.id].imp; }), g = H[Math.floor(rnd() * H.length)]; S.guests.splice(S.guests.indexOf(g), 1); S.gone.push({ id: g.id, how: 'killed', day: S.day }); return g.id; }
  function asks(S) { return CFG.ask.indexOf(S.day) >= 0; }
  function alone(S) { return count(S).hum === 0; }
  /* a new morning; false when there are no more */
  function next(S) { if (S.day >= CFG.days) return false; S.day++; S.phase = 'day'; S.energy = CFG.energy[S.day]; return true; }
  /* which film: lost alone, or how it was survived */
  function ending(S, lost) { if (lost) return 'alone'; var c = count(S); if (c.imp) return 'carried'; return S.gone.some(function (g) { return g.how === 'expelled' && !S.men[g.id].imp; }) ? 'innocent' : 'together'; }
  var api = { CFG: CFG, ALL: ALL, OWN: OWN, shuffle: shuffle, fresh: fresh, known: known, watch: watch, line: line, guest: guest, enter: enter, refuse: refuse, canExam: canExam, left: left, exam: exam, canExpel: canExpel, expel: expel, letGo: letGo, count: count, night: night, asks: asks, alone: alone, next: next, ending: ending };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RULES = api;
})(this);
