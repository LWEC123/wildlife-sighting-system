/* "🆘 I'm stuck" on the LWEC Learning Portal (Zeriah, 26 Dec 2026), for EVERY course.
   The student presses the button at a stage or a to-do step, picks WHAT the problem is and gets a checked
   answer at once (functions/stuck-answers.js), with a button to the right video, document or upload.
   "Did this help?" No -> their question goes to the college with the place and what was already tried.
   It all happens inside the 💬 Help box (help/lwec-help-chat.js): one assistant, not two.

   The portal (LWECCourses.html) gives window.lwecPlace, a small bridge with only what is needed:
     now({stage}|{mid,step}|null) -> {code, course, cid, stage, mid, step, stepText, stageText, where, test, links, steps, stages}
     token() -> the student's sign-in, checked by the server;  act(name, place) -> does a portal action. */
(function () {
  var H = window.lwecHelp, S = window.LWECStuck, KEY = 'lwecStuck';
  if (!H || !S) return;
  var st = null;   // {at: {stage}|{mid,step}|{}, reason, mode: ''|'type'|'send'}
  try { st = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
  function keep() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function place() { try { return window.lwecPlace ? window.lwecPlace.now(st && st.at) : null; } catch (e) { console.warn('stuck place', e); return null; } }
  function ctxOf(p) { return { code: p.code, stage: p.stage || 0, step: p.stepText || null, stageText: p.stageText || null, inTest: !!p.test }; }
  function wire(p) { return p ? { code: p.code, course: p.course, stage: p.stage || 0, where: p.where, how: p.stepText ? p.stepText.what + '. ' + p.stepText.how : p.stageText ? p.stageText.what : '', reason: (st && st.reason) || '', test: !!p.test } : null; }
  function me(t) { H.add({ role: 'user', content: t }); }
  function bot(t, b) { H.add({ role: 'assistant', content: t, b: b || [] }); }
  function log(result) { if (!place()) return; H.post({ messages: [], stuck: { type: 'log', result: result } }).catch(function () {}); }

  // ---------- where ----------
  function askWhere(p) {
    var b = [];
    (p.stages || []).forEach(function (n, i) { b.push({ l: 'Stage ' + (i + 1) + ': ' + n, a: 'at', v: { stage: i + 1 } }); });
    if (!b.length) (p.steps || []).forEach(function (s) { b.push({ l: s.ico + ' ' + s.what, a: 'at', v: { mid: p.mid, step: s.i } }); });
    b.push({ l: b.length ? 'Somewhere else' : 'In this course', a: 'at', v: { other: 1 } });
    bot(p.course + (p.modName ? ', ' + p.modName : '') + '. Where are you stuck? Press the one that fits.', b);
  }
  // ---------- what ----------
  function askWhat(p, again) {
    var c = ctxOf(p), b = S.reasonsFor(c).map(function (r) { return { l: S.REASONS[r], a: 'why', v: r }; });
    b.push({ l: '📨 Ask a person', a: 'person' });
    bot(again ? 'What else are you stuck with?' : 'You are at: ' + p.where + '. What is the problem? Press the one that fits.', b);
  }
  function helped(p) { return [{ l: '👍 Yes, thank you', a: 'yes' }, { l: "🤔 No, I'm still stuck", a: 'no' }]; }
  function buttons(ans, p) {
    return (ans.b || []).filter(function (x) {
      if (x.doc) return (p.links || []).some(function (l) { return l[1].indexOf(x.doc) >= 0; });
      if (x.act === 'upload') return p.canUpload; if (x.act === 'guide') return p.hasGuide; return true;
    }).map(function (x) { return { l: x.l, a: 'go', v: x, m: 1 }; });
  }
  function show(ans, p) { bot(ans.t.join('\n') + '\n\nDid this help?', buttons(ans, p).concat(helped(p))); }
  function typeMode(mode, text, ph) { st.mode = mode; keep(); bot(text, [{ l: '← Back to the choices', a: 'back' }]); H.type(ph); }

  function why(r, p) {
    st.reason = r; keep(); me(S.REASONS[r]); log('opened');
    if (r === 'else') return typeMode('type', 'Tell me in your own words what you are stuck with, then press Send.', 'What are you stuck with?');
    var P = S.PHASES[p.code];
    if (r === 'calc' && P && P.calcMenu) return bot('Which part of the calculator?', P.calcMenu.map(function (c, i) { return { l: c[0], a: 'calc', v: i }; }));
    var a = S.answer(r, ctxOf(p));
    if (!a) return typeMode('type', 'Tell me in your own words what you are stuck with, then press Send.', 'What are you stuck with?');
    show(a, p);
  }

  function sendIt(text) {
    var p = place(); st.mode = ''; keep(); me(text); H.wait(true);
    H.post({ stuck: { type: 'send', text: text } }).then(function (j) {
      H.wait(false);
      if (j.ok) return bot(j.reply, [{ l: '← I have another question', a: 'back' }, { l: 'Close', a: 'close' }]);
      // the server cannot place the student (not signed in any more): the assistant asks for a name and passes it on
      if (j.need || !j.reply) return H.ask('Please pass my question to a person at the college. I am at ' + (p ? p.course + ', ' + p.where : 'the portal') + '.');
      bot(j.reply, j.status >= 500 ? [{ l: 'Try again', a: 'resend', v: text }, { l: 'Close', a: 'close' }] : []);
    }).catch(function () { H.wait(false); bot('I could not connect. Your question was NOT sent. Check your internet and press Try again.', [{ l: 'Try again', a: 'resend', v: text }]); });
  }
  function person() { typeMode('send', 'Your question goes to a person at the college, with your name and the place where you are stuck. Type what is still not clear in one or two sentences, then press Send.', 'What is still not clear?'); }

  H.hooks.act = function (x) {
    if (x.a === 'start') return window.imStuck();
    var p = place(); st = st || { at: {} };
    if (!p) { bot('Please open your course first, then press "I\'m stuck" again.'); return; }
    st.mode = '';
    if (x.a === 'at') { me(x.l); st.at = x.v; st.reason = ''; keep(); return askWhat(place()); }
    if (x.a === 'why') return why(x.v, p);
    if (x.a === 'calc') { var c = S.PHASES[p.code].calcMenu[x.v]; me(c[0]); return c[1] ? show(c[1], p) : typeMode('type', 'Which tab are you on, and what is not clear? Type it and press Send.', 'For example: tab 3, the green box shows 0'); }
    if (x.a === 'back') { keep(); return askWhat(p, true); }
    if (x.a === 'yes') { me('Yes, thank you'); log('helped'); return bot('Well done! Carry on with your next step. I am always here if you get stuck again.', [{ l: 'I have another question', a: 'back' }, { l: 'Close', a: 'close' }]); }
    if (x.a === 'no') { me("No, I'm still stuck"); log('not'); return bot('Sorry about that. What would you like to do?', [{ l: '📨 Ask a person at the college', a: 'person', m: 1 }, { l: '⌨️ Type my question to the assistant', a: 'else' }, { l: '← Choose another problem', a: 'back' }]); }
    if (x.a === 'else') return typeMode('type', 'Type your question and press Send.', 'What are you stuck with?');
    if (x.a === 'person') return person();
    if (x.a === 'resend') return sendIt(x.v);
    if (x.a === 'close') return H.close();
    if (x.a === 'go') {
      var v = x.v;
      if (v.act === 'type') return typeMode('type', 'Type the word, or your question, and press Send.', 'Type the word');
      if (v.act === 'send') return sendIt(v.q);
      if (v.doc || v.url) { var l = v.doc ? (p.links.filter(function (k) { return k[1].indexOf(v.doc) >= 0 && /\.pdf$/.test(k[1]); })[0] || p.links.filter(function (k) { return k[1].indexOf(v.doc) >= 0; })[0]) : [0, v.url]; window.open(l[1], '_blank', 'noopener'); return; }
      H.close(); window.lwecPlace.act(v.act, p);
    }
  };
  H.hooks.typed = function (t) { if (st && st.mode === 'send') { sendIt(t); return true; } return false; };
  // After the assistant answered a typed question: ask if it helped (only when the student came through "I'm stuck").
  H.hooks.after = function (m) { if (st && st.on && place()) { m.b = helped(); m.content += '\n\nDid this help?'; } return m; };
  H.hooks.extra = function () {
    var p = place(); if (!p) return {};
    return window.lwecPlace.token().then(function (t) { return { place: wire(p), token: t || '' }; });
  };
  H.hooks.reset = function () { st = null; keep(); };
  H.hooks.start = function () { return place() ? { l: "🆘 I'm stuck in my course", a: 'start' } : null; };

  window.imStuck = function (at) {
    st = { at: at || {}, reason: '', mode: '', on: 1 }; keep(); H.open();
    var p = place();
    if (!p) { bot('Please open your course first. Then press "🆘 I\'m stuck" at the step where you are.'); return; }
    if (p.stage || p.stepText) { me("I'm stuck at " + p.where); askWhat(p); } else { me("I'm stuck"); askWhere(p); }
  };
  H.refresh();
})();
