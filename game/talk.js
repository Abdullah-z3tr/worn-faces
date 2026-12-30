/* Words on the page: who speaks, what he says, what you can answer, and the clock all of it waits on.
   When the game is left, everything still waiting is let go at once (STOP). */
window.TALK = (function () {
  var E = window.ENG, $ = E.$, STOP = { left: true }, seq = 0, pending = [], timers = [], typing = null, choosing = null, age = 0, need = .25, said = 0, onward = null;

  /* ---- waiting */
  function hang(start) {
    var mine = seq;
    return new Promise(function (ok, no) {
      var one = { no: no }; pending.push(one);
      start(function (v) { var i = pending.indexOf(one); if (i >= 0) pending.splice(i, 1); mine === seq ? ok(v) : no(STOP); });
    });
  }
  function wait(sec) { return hang(function (ok) { timers.push([sec, ok]); }); }
  function stop() { seq++; pending.splice(0).forEach(function (p) { p.no(STOP); }); timers.length = 0; typing = choosing = onward = null; ['talk', 'exam', 'card'].forEach(function (i) { $(i).classList.add('hide'); }); goal(''); }
  function step(dt) {
    for (var i = timers.length - 1; i >= 0; i--) { timers[i][0] -= dt; if (timers[i][0] <= 0) { var f = timers[i][1]; timers.splice(i, 1); f(); } }
    if (typing) typing.step(dt); if (choosing) age += dt; said += dt;
    if (goalLeft > 0) { if ((goalLeft -= dt) <= 0) { $('goal').classList.remove('on'); goalWait = 30; } } else if (goalText && E.mode === 'walk' && (goalWait -= dt) <= 0) remind();
  }


  /* ---- a line. It comes whole, in a box that never changes its place or its size. {.} is a hesitation, {sad} {fear} {anger} change his face when he gets to that word */
  function read(line) {
    var text = '', marks = [], at = 0, m, re = /\{([^}]*)\}/g; while ((m = re.exec(line))) { text += line.slice(at, m.index); at = re.lastIndex; if (/^\.+$/.test(m[1])) text = text.replace(/\.$/, '') + '...'; else if (/^(sad|fear|anger)$/.test(m[1])) marks.push([text.length, m[1]]); }
    return { text: (text + line.slice(at)).replace(/\.\.\.(?=[^\s.])/g, '... '), marks: marks };
  }
  /* *words between stars* matter: they stand in red. Only rules and dangers are marked, never anything about a man */
  function each(text, f) { var hot = false; text.trim().split(/ +/).forEach(function (w, i) { if (w[0] === '*') { hot = true; w = w.slice(1); } var off = /\*(?=[.،:؟!]*$)/.test(w); f(off ? w.replace('*', '') : w, hot, i); if (off) hot = false; }); }
  function red(el, text) { each(text, function (w, hot, i) { if (i) el.append(' '); if (!hot) return el.append(w); var b = document.createElement('span'); b.className = 'red'; b.textContent = w; el.append(b); }); }
  function put(text) { // every word by itself, so it can stir without its letters coming apart
    var box = $('line'); box.textContent = ''; box.classList.toggle('hide', !text); each(text, function (w, hot, i) { var e = document.createElement('span'); e.textContent = w; if (hot) e.className = 'red'; e.style.setProperty('--w', i); box.append(e, ' '); });
    box.style.fontSize = ''; for (var z = parseFloat(getComputedStyle(box).fontSize); z > 13 && box.scrollHeight > box.clientHeight + 1; z--) box.style.fontSize = z + 'px';
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  }
  function line(who, raw, man, last) {
    return hang(function (ok) {
      var L = read(raw), t = 0, least = Math.min(1.1, .25 + L.text.length / 110); said = 0; var sec = Math.max(.7, Math.min(6, L.text.length / 17)); $('talk').classList.remove('hide'); $('who').textContent = who || ''; $('who').classList.toggle('hide', !who); $('opts').textContent = ''; $('more').classList.add('hide'); $('line').classList.toggle('tale', !who); put(L.text);
      if (man) { man.mood = ''; man.talk = sec; }
      typing = { // his hands and his face go on for as long as the words take; the words themselves are already there
        step: function (dt) { t += dt; while (L.marks.length && t / sec >= L.marks[0][0] / L.text.length) { var m = L.marks.shift(); if (man) man.mood = m[1]; } if (t >= sec) typing.done(); },
        done: function () { L.marks.splice(0).forEach(function (m) { if (man) man.mood = m[1]; }); typing = null; if (man) man.talk = 0; }
      };
      if (last) return ok(); $('more').classList.remove('hide'); onward = function () { if (said < least) return; onward = null; // nobody presses past words he has had no time to see
         if (typing) typing.done(); $('more').classList.add('hide'); ok(); };
    });
  }
  /* o: man (his picture moves), hold (the last line stays and the answers come under it) */
  async function speak(who, lines, o) { o = o || {}; lines = [].concat(lines); for (var i = 0; i < lines.length; i++) await line(who, lines[i], o.man, o.hold && i === lines.length - 1); }
  /* who: whose answers these are, when nothing was said before them
     L: [{t: text, v: value, note: small text, off: cannot be chosen, k: 'yes' | 'no' | 'end'}] */
  function choose(L, who) {
    return hang(function (ok) {
      if (who && ($('who').textContent !== who || !$('line').textContent)) { $('who').textContent = who; $('who').classList.remove('hide'); $('line').textContent = ''; }
      var B = $('opts'); B.textContent = ''; $('more').classList.add('hide'); $('talk').classList.remove('hide');
      B.classList.toggle('two', L.length === 2); L.forEach(function (o, i) {
        var b = document.createElement('button'); b.textContent = o.t; b.disabled = !!o.off; b.style.setProperty('--i', i); b.dataset.n = i + 1; if (o.k) b.className = o.k;
        if (o.note) { var e = document.createElement('em'); e.textContent = o.note; b.append('\u200c', e); }
        b.onclick = function () { if (!choosing || age < need) return; choosing = null; B.textContent = ''; if (typing) typing.done(); E.snd('pick', .22); ok(o.v); }; B.appendChild(b);
      });
      choosing = B; age = 0; need = L.some(function (o) { return /^(yes|no)$/.test(o.k); }) ? .8 : .25; // a great decision waits longer: a second press meant for the last question does not answer this one
    });
  }
  function hush() { $('talk').classList.add('hide'); $('line').textContent = ''; $('opts').textContent = ''; }
  function advance() { if (onward) onward(); }
  $('more').onclick = advance; $('talk').addEventListener('click', function (e) { if (!e.target.closest('button')) advance(); });

  /* ---- a full page: body is text, or a list of [name, what, marked] */
  function card(title, body, buttons) {
    return hang(function (ok) {
      var c = $('card'), d = c.firstElementChild, make = function (tag, text, into) { var e = document.createElement(tag); if (text) red(e, text); (into || d).appendChild(e); return e; };
      d.textContent = ''; var h = make('h2', title); h.className = 'cut'; h.dataset.t = title;
      body.forEach(function (x) { if (!Array.isArray(x)) return make('p', x); var u = make('ul'); if (x.cast) u.className = 'cast'; x.forEach(function (r) { var li = make('li', '', u); if (r[3]) li.appendChild(r[3]); make('b', r[0], li); if (r[2]) make('span', r[1], li).className = 'marked'; else make('span', r[1], li); if (r[4]) make('small', r[4], li); }); });
      var z = make('div'); z.className = 'btns'; buttons.forEach(function (b, i) { var q = make('button', b[0], z); if (i) q.className = 'alt'; q.onclick = function () { c.classList.add('hide'); ok(b[1]); }; });
      c.classList.remove('hide'); c.scrollTop = 0; c.tabIndex = -1; c.focus({ preventScroll: true });
    });
  }
  /* what to do now: shows, then fades. The pause page keeps it */
  var goalLeft = 0, goalWait = 0, goalText = ''; // it comes back by itself while nothing has been done, and on Tab
  function remind() { if (goalText) { $('goal').classList.add('on'); goalLeft = 7; } }
  function goal(a, b) { var g = $('goal'); goalText = a ? a + (b ? '. ' + b : '') : ''; g.classList.toggle('on', !!a); if (!a) return; g.textContent = a; if (b) { var s = document.createElement('small'); s.textContent = b; g.appendChild(s); } goalLeft = 9; }

  function key(e) { // true when the key was for the words
    if (!$('card').classList.contains('hide')) return e.code === 'Escape';
    if (/^(KeyE|Enter|Space|NumpadEnter)$/.test(e.code) && onward) { e.preventDefault(); advance(); return true; }
    var n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n && choosing) { var b = choosing.children[n[1] - 1]; if (b && !b.disabled) b.click(); return true; }
    return e.code !== 'Escape' && !!(onward || choosing);
  }
  return { STOP: STOP, hang: hang, wait: wait, stop: stop, step: step, speak: speak, choose: choose, hush: hush, card: card, goal: goal, remind: remind, key: key, advance: advance, get goalText() { return goalText; }, get options() { return age < need ? null : choosing; }, get waiting() { return !!onward; } };
})();
