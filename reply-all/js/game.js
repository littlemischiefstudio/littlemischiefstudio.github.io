/* Reply All — game loop, UI, saving, the send + reply-all disaster. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const { listFor, context: ctxAt, dayNumber, CAST, TOOLBAR, helpers: H } = window.RA_RULES;
  const { avatar, randomPerson } = window.RA_AV;
  const SHARE_URL = 'https://littlemischiefstudio.github.io/reply-all/'; // the game's own page (GitHub Pages)
  const PENALTY = 30000;
  const HINT_AFTER = 15000;

  const now = () => (window.RA_NOW ? window.RA_NOW() : new Date());
  // ?day=N previews another day's rule set (dates/clock stay real).
  const DAY = +new URLSearchParams(location.search).get('day') || dayNumber(now());
  const context = d => ctxAt(d, DAY);   // today's rules stay put past midnight
  const RULES = listFor(DAY);
  const N = RULES.length;
  let ctx = context(now());
  const KEY = 'replyall:v1:day' + DAY;
  const SKEY = 'replyall:v1:stats';

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) { try { localStorage.removeItem(KEY); } catch (e) {} }

  const fresh = () => ({ text: '', revealed: 1, elapsed: 0, started: false, done: false, hints: {}, broken: 0,
    seenIntro: false, practice: false, final: null });
  let S = Object.assign(fresh(), load(KEY, {}));
  let stats = Object.assign({ played: 0, wins: 0, best: null, streak: 0, lastWin: null }, load(SKEY, {}));

  const last = [];        // last pass/fail per rule
  const failSince = [];   // when each rule started failing
  const cards = [];
  let revealTimer = null;
  let sending = false;

  // ---------- elements ----------
  const ta = $('#mail'), rulesEl = $('#rules'), strip = $('#strip'), sendBtn = $('#sendBtn');
  $('#dailyNo').textContent = '#' + DAY;
  $('#toAv').innerHTML = avatar('priya');
  $('#introCast').innerHTML = ['priya', 'tomasz', 'ines', 'biscuit', 'tick', 'olu', 'noor', 'margot']
    .map(k => `<span class="mini-av">${avatar(k)}</span>`).join('');

  $('#toolbar').innerHTML = TOOLBAR.map(e => `<button class="tb${e.length === 1 && /[™©@]/.test(e) ? ' txt' : ''}" data-ins="${e}" aria-label="Insert ${e}">${e}</button>`).join('');

  // ---------- helpers ----------
  function fmt(ms) {
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
  }
  const hintCount = () => Object.keys(S.hints).length;
  const total = () => S.elapsed + hintCount() * PENALTY;
  function save() { store(KEY, S); }

  function toast(html, avKey, ms) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = (avKey ? `<span class="mini-av">${avatar(avKey)}</span>` : '') + `<span>${html}</span>`;
    $('#toasts').appendChild(t);
    while ($('#toasts').children.length > (window.innerWidth < 600 ? 2 : 3)) $('#toasts').firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms || 2600);
  }

  // ---------- cards ----------
  function makeCard(i, animate) {
    const r = RULES[i], c = CAST[r.who];
    const el = document.createElement('div');
    el.className = 'rule' + (animate ? ' enter' : '');
    el.innerHTML =
      `<div class="av">${avatar(r.who)}</div>` +
      `<div class="body"><div class="who"><span class="name">${c.name}</span><span class="role">${c.role}</span><span class="num">#${i + 1}</span></div>` +
      `<div class="quip">“${typeof r.quip === "function" ? r.quip(ctx) : r.quip}”</div><div class="text"></div>` +
      `<div class="hintbox" hidden></div><button class="hintbtn" hidden>💡 Hint (+30s)</button></div>` +
      `<div class="status" aria-label="status">✗</div><div class="stamp">OK</div>`;
    el.querySelector('.hintbtn').addEventListener('click', () => useHint(i));
    rulesEl.appendChild(el);
    cards[i] = { el, text: el.querySelector('.text'), status: el.querySelector('.status'),
      hintbox: el.querySelector('.hintbox'), hintbtn: el.querySelector('.hintbtn'), lastText: '', lastHint: '' };
  }

  function useHint(i) {
    if (S.hints[i] || S.done) return;
    S.hints[i] = true;
    SFX.hint();
    const tm = $('#timer'); tm.classList.remove('pen'); void tm.offsetWidth; tm.classList.add('pen');
    toast('💡 Hint used: <b>+30 seconds</b>', RULES[i].who, 1800);
    save(); evaluate(false);
  }

  function renderCC() {
    const keys = [];
    for (let i = 0; i < S.revealed; i++) { const w = RULES[i].who; if (w !== 'priya' && !keys.includes(w)) keys.push(w); }
    const cc = $('#ccList');
    const have = [...cc.querySelectorAll('.mini-av')].map(x => x.dataset.k);
    if (!keys.length) { cc.innerHTML = '<span class="cc-empty">nobody… yet</span>'; return; }
    if (have.length === 0) cc.innerHTML = '';
    keys.forEach(k => {
      if (have.includes(k)) return;
      const s = document.createElement('span');
      s.className = 'mini-av' + (have.length ? ' new' : ''); s.dataset.k = k; s.title = CAST[k].name;
      s.innerHTML = avatar(k); cc.appendChild(s);
    });
  }

  // ---------- core ----------
  function evaluate(fromInput) {
    ctx = context(now());
    const t = S.text;
    let allPass = true, passSound = false, failSound = false, passed = 0;
    const order = [];
    for (let i = 0; i < S.revealed; i++) {
      if (!cards[i]) makeCard(i, false);
      const r = RULES[i], card = cards[i];
      const ok = !!r.check(t, ctx);
      const prev = last[i];
      if (prev === true && !ok) {
        S.broken++;
        if (fromInput) { failSound = true; card.el.classList.remove('flash'); void card.el.offsetWidth; card.el.classList.add('flash'); }
      }
      if (prev === false && ok) {
        passSound = true;
        card.el.classList.remove('stamped'); void card.el.offsetWidth; card.el.classList.add('stamped');
        card.status.classList.remove('pop'); void card.status.offsetWidth; card.status.classList.add('pop');
      }
      last[i] = ok;
      if (ok) { passed++; failSince[i] = 0; } else { allPass = false; if (!failSince[i]) failSince[i] = Date.now(); }
      card.el.classList.toggle('pass', ok); card.el.classList.toggle('fail', !ok);
      card.status.textContent = ok ? '✓' : '✗';
      const txt = r.text(ctx);
      if (txt !== card.lastText) { card.text.innerHTML = txt; card.lastText = txt; }
      if (S.hints[i]) {
        const h = r.hint(ctx, t);
        if (h !== card.lastHint) { card.hintbox.innerHTML = h; card.lastHint = h; }
        card.hintbox.hidden = false; card.hintbtn.hidden = true;
      } else {
        card.hintbox.hidden = true;
        card.hintbtn.hidden = S.done || ok || !failSince[i] || Date.now() - failSince[i] < HINT_AFTER;
      }
      // failing first, newest first
      card.el.style.order = (ok ? 1000 : 0) + (N - i);
      if (!ok) order.push(i);
    }
    if (passSound) SFX.pass(); else if (failSound) SFX.fail();

    // status strip
    order.sort((a, b) => b - a);
    if (S.done) {
      strip.className = 'status-strip good'; strip.innerHTML = '<span class="ico">✅</span><span>Sent. To everyone. Sorry.</span>';
    } else if (order.length) {
      const i = order[0], c = CAST[RULES[i].who];
      strip.className = 'status-strip bad';
      strip.innerHTML = `<span class="ico">✗</span><span><span class="who">${c.name.split(' ')[0]} (#${i + 1}):</span> ${RULES[i].text(ctx)}` +
        (order.length > 1 ? ` <i>+${order.length - 1} more</i>` : '') + '</span>';
    } else if (S.revealed < N) {
      strip.className = 'status-strip good'; strip.innerHTML = '<span class="ico">✓</span><span>All good so far… someone else is typing.</span>';
    } else {
      strip.className = 'status-strip good'; strip.innerHTML = '<span class="ico">✓</span><span><b>Fully approved.</b> Quick, hit Send before something changes!</span>';
    }

    // progress
    const full = S.done ? N : (S.revealed === N && allPass ? N : Math.max(0, S.revealed - 1 + (allPass ? 1 : 0)));
    const shown = S.done ? N : passed;
    $('#bar').style.width = (shown / N * 100) + '%';
    $('#ptext').textContent = `${shown} / ${N} approved`;
    void full;
    $('#threadSub').textContent = S.revealed === 1 ? '1 person needs to approve this' : `${S.revealed} of ${N} people have opinions`;

    const ready = allPass && S.revealed === N && !S.done;
    sendBtn.classList.toggle('ready', ready);
    sendBtn.classList.toggle('locked', !ready && !S.done);
    sendBtn.querySelector('span').textContent = S.done ? 'Results' : 'Send';
    $('#bigStamp').classList.toggle('on', S.done);
    $('#waiting').classList.toggle('on', allPass && S.revealed < N && !S.done);

    // chain
    if (allPass && S.revealed < N && !S.done) {
      if (!revealTimer) revealTimer = setTimeout(reveal, 750);
    } else if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }

    // counts
    $('#charCount').textContent = H.len(t) + ' characters';
    const wc = H.toks(t).length;
    $('#wordCount').textContent = wc + (wc === 1 ? ' word' : ' words');
    return allPass;
  }

  function reveal() {
    revealTimer = null;
    if (S.revealed >= N || S.done) return;
    // re-check before adding someone
    ctx = context(now());
    for (let i = 0; i < S.revealed; i++) if (!RULES[i].check(S.text, ctx)) return evaluate(false);
    const i = S.revealed;
    S.revealed++;
    makeCard(i, true);
    const r = RULES[i], c = CAST[r.who];
    const again = RULES.slice(0, i).some(x => x.who === r.who);
    SFX.join();
    toast(`<b>${c.name.split(' ')[0]}</b> (${c.role}) ${again ? 'is back' : 'was added to the thread'}`, r.who);
    renderCC();
    save();
    evaluate(false);
  }

  // ---------- input ----------
  ta.addEventListener('input', () => {
    if (S.done) return;
    S.text = ta.value;
    if (!S.started) S.started = true;
    SFX.key();
    evaluate(true);
    save();
  });
  $('#toolbar').addEventListener('mousedown', e => { if (e.target.closest('.tb')) e.preventDefault(); });
  $('#toolbar').addEventListener('click', e => {
    const b = e.target.closest('.tb'); if (!b || S.done) return;
    const s = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? ta.value.length;
    ta.setRangeText(b.dataset.ins, s, en, 'end');
    SFX.insert();
    ta.dispatchEvent(new Event('input'));
    if (window.matchMedia('(pointer: fine)').matches) ta.focus();
  });

  // ---------- ticking ----------
  let lastTick = performance.now(), lastMinute = ctx.minute, saveCount = 0;
  setInterval(() => {
    const t = performance.now(), dt = t - lastTick; lastTick = t;
    if (S.started && !S.done && !sending && !document.hidden && S.seenIntro) S.elapsed += Math.min(dt, 2000);
    $('#timer').textContent = '⏱ ' + fmt(S.done && S.final ? S.final.time : total());
    const c = context(now());
    const clk = $('#clock'); clk.textContent = c.clock;
    $('#dateLbl').textContent = c.dateLabel;
    if (c.minute !== lastMinute) {
      lastMinute = c.minute;
      clk.classList.remove('flip'); void clk.offsetWidth; clk.classList.add('flip');
      if (S.revealed > 15 && !S.done) { toast('<b>TICK.</b> A new minute has begun.', 'tick', 1800); }
    }
    if (!sending) evaluate(false);
    if (++saveCount % 4 === 0) save();
  }, 500);
  document.addEventListener('visibilitychange', () => { lastTick = performance.now(); save(); });

  // ---------- send ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  sendBtn.addEventListener('click', async () => {
    SFX.unlock();
    if (S.done) { showWin(); return; }
    if (sending) return;
    const ok = evaluate(false);
    if (!(ok && S.revealed === N)) {
      SFX.nope();
      sendBtn.classList.remove('shake'); void sendBtn.offsetWidth; sendBtn.classList.add('shake');
      toast(S.revealed < N ? 'You can\'t send this yet. Not everyone has had their say.' : 'Something isn\'t approved any more. Check the red ones.', 'priya', 2200);
      return;
    }
    sending = true;
    const finalTime = total();
    S.done = true;
    S.final = { text: S.text, time: finalTime, hints: hintCount(), broken: S.broken, squares: RULES.map((r, i) => S.hints[i] ? '🟨' : '🟩'), day: DAY, practice: S.practice };
    if (!S.practice) {
      stats.played++; stats.wins++;
      stats.best = stats.best == null ? finalTime : Math.min(stats.best, finalTime);
      stats.streak = stats.lastWin === DAY - 1 ? stats.streak + 1 : (stats.lastWin === DAY ? stats.streak : 1);
      stats.lastWin = DAY;
      store(SKEY, stats);
    }
    save();
    ta.readOnly = true; ta.blur();
    evaluate(false);
    await sendSequence();
    await chaos();
    sending = false;
    showWin();
  });

  async function sendSequence() {
    const m = $('#sendingModal'), steps = $('#sendSteps'), bar = $('#sendBar'), plane = $('#plane');
    steps.innerHTML = ''; bar.style.width = '0'; plane.classList.remove('fly');
    m.hidden = false;
    SFX.whoosh();
    const lines = ['Attaching 24 approvals… 📎', 'Re-checking ' + ctx.v.buzz + '™… ✓', 'Waking Biscuit for a paw-print… 🐾', 'Sending to Priya…'];
    for (let k = 0; k < lines.length; k++) {
      await sleep(620);
      const d = document.createElement('div'); d.textContent = lines[k]; steps.appendChild(d);
      bar.style.width = ((k + 1) / (lines.length + 1) * 100) + '%';
      SFX.insert();
    }
    await sleep(700);
    const d = document.createElement('div'); d.className = 'bad'; d.innerHTML = '…and <b>everyone at BLOOP</b>?!'; steps.appendChild(d);
    bar.style.width = '100%'; SFX.uhoh();
    await sleep(900);
    const d2 = document.createElement('div'); d2.className = 'bad'; d2.textContent = 'Wait. Why does the button say “Reply All”?'; steps.appendChild(d2);
    plane.classList.add('fly'); SFX.whoosh();
    await sleep(1300);
    m.hidden = true;
  }

  const REPLIES = [
    'Who is this?', 'Please remove me from this list', '+1', 'Can I also leave early on Friday?',
    'Why is there a dog in my inbox', 'Unsubscribe', 'Is this the ' + ctx.v.buzz + '™ meeting?', 'STOP REPLYING ALL',
    'Per my last email…', 'Can we take this offline?', 'Wrong thread, sorry', 'Who approved this??',
    '🐶🦴', 'Sent from my fridge', 'Out of office: I left early on Friday', 'What does BLOOP stand for?',
    'Please stop replying all', 'Reply all: agreed', 'How do I turn off notifications', 'Is the moon thing mandatory now?',
    'Happy Friday?? It\'s ' + ctx.weekday, 'I have printed this 4,812 times. — PRNT-3000', 'This could have been an email. Oh wait.',
    'Looping in my manager', 'Thanks!', 'Following', 'Me too', 'Can someone explain the Roman numerals',
    'Who is Biscuit and why do they outrank me', 'Approved (I think?)', '🎉', 'Sorry, butt-replied', 'lol',
    'Please use BCC next time 🙏', 'Can you resend as a PDF', 'Read receipt: opened 14 times'
  ];
  const FIRST = ['Sam', 'Aisha', 'Luca', 'Mina', 'Kofi', 'Hana', 'Rafael', 'Zara', 'Ivan', 'Leila', 'Omar', 'Grace', 'Tariq', 'Elena',
    'Jun', 'Amara', 'Diego', 'Freya', 'Ravi', 'Nia', 'Ola', 'Kai', 'Sofia', 'Malik', 'Ingrid', 'Arjun', 'Chloe', 'Femi', 'Lin', 'Pablo'];
  const TEAMS = ['Payroll', 'Sales', 'Design', 'Warehouse', 'Data', 'Support', 'Events', 'Procurement', 'QA', 'Research', 'Catering', 'Mailroom'];

  async function chaos() {
    const el = $('#chaos'), field = $('#chaosField'), cnt = $('#replyCount'), fr = $('#finalReply');
    field.innerHTML = ''; fr.hidden = true; el.hidden = false;
    document.body.classList.add('quake');
    let n = 0, shown = 0;
    const W = window.innerWidth, Hh = window.innerHeight;
    const start = performance.now();
    await new Promise(res => {
      function spawn() {
        const elapsed = performance.now() - start;
        if (elapsed > 5200) return res();
        const d = document.createElement('div'); d.className = 'mob';
        const seed = shown * 7 + 3;
        d.style.setProperty('--rot', (Math.random() * 14 - 7).toFixed(1) + 'deg');
        const cardW = Math.min(W * 0.78, 300);
        d.style.left = Math.max(4, Math.random() * (W - cardW - 8)) + 'px';
        d.style.top = (120 + Math.random() * Math.max(40, Hh - 190)) + 'px';
        const who = FIRST[seed % FIRST.length] + ' · ' + TEAMS[(seed * 3) % TEAMS.length];
        d.innerHTML = `<span class="mini-av">${randomPerson(seed)}</span><span><small>${who}</small>${REPLIES[shown % REPLIES.length]}</span>`;
        field.appendChild(d);
        while (field.children.length > 26) field.firstChild.remove();
        shown++;
        n += Math.floor(9 + Math.random() * 30 * (1 + elapsed / 1500));
        cnt.textContent = Math.min(n, 4812).toLocaleString('en-GB');
        SFX.ding((shown * 5) % 12);
        setTimeout(spawn, Math.max(55, 260 - elapsed / 22));
      }
      spawn();
    });
    cnt.textContent = '4,812';
    document.body.classList.remove('quake');
    fr.innerHTML = `<span class="mini-av">${avatar('priya')}</span><p>Priya: “Approved. Enjoy Friday. 🎉<br>Also my inbox now has 4,812 emails, so… thanks.”</p><button class="btn btn-big" id="seeRes">See your result</button>`;
    fr.hidden = false;
    SFX.fanfare(); confetti();
    await new Promise(res => { $('#seeRes').addEventListener('click', res, { once: true }); });
    el.hidden = true;
  }

  function confetti() {
    const colors = ['#ff4f9a', '#3d5afe', '#2ed3a0', '#ffe45c', '#ff5b4a', '#7b5cff'];
    for (let k = 0; k < 70; k++) {
      const c = document.createElement('div'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[k % colors.length];
      c.style.animationDuration = (1.8 + Math.random() * 1.8) + 's'; c.style.animationDelay = (Math.random() * .6) + 's';
      document.body.appendChild(c); setTimeout(() => c.remove(), 4500);
    }
  }

  function shareText() {
    const f = S.final;
    const rows = []; for (let k = 0; k < f.squares.length; k += 8) rows.push(f.squares.slice(k, k + 8).join(''));
    let txt = `Reply All #${f.day} ✉️\nApproved by ${N}/${N} 📎 in ${fmt(f.time)}\n💡 ${f.hints} hint${f.hints === 1 ? '' : 's'} · 💔 ${f.broken} broken rule${f.broken === 1 ? '' : 's'}\n${rows.join('\n')}`;
    // Always share the game's own page, even when played inside itch's frame.
    if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname)) txt += '\n' + SHARE_URL;
    return txt;
  }

  function showWin() {
    const f = S.final; if (!f) return;
    $('#stats').innerHTML =
      `<div class="stat"><b>${fmt(f.time)}</b><span>time</span></div>` +
      `<div class="stat"><b>${f.hints}</b><span>hints</span></div>` +
      `<div class="stat"><b>${f.broken}</b><span>rules broken</span></div>` +
      `<div class="stat"><b>${f.practice ? '—' : stats.streak}</b><span>${f.practice ? 'practice' : 'day streak'}</span></div>`;
    const rows = []; for (let k = 0; k < f.squares.length; k += 8) rows.push(f.squares.slice(k, k + 8).join(''));
    $('#squares').innerHTML = rows.join('<br>');
    $('#finalMail').textContent = f.text;
    const nxt = new Date(); nxt.setHours(24, 0, 0, 0);
    const hrs = Math.max(0, Math.round((nxt - new Date()) / 3600000));
    $('#nextPuzzle').textContent = `New approvers in about ${hrs} hour${hrs === 1 ? '' : 's'}` + (stats.best != null ? ` · Your best: ${fmt(stats.best)}` : '');
    $('#winModal').hidden = false;
  }

  $('#shareBtn').addEventListener('click', async () => {
    const txt = shareText();
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e2) {} t.remove();
    }
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: txt }); return; } catch (e) {} }
    $('#shareBtn').textContent = ok ? 'Copied! ✅' : 'Copy failed';
    setTimeout(() => { $('#shareBtn').textContent = 'Copy result 📋'; }, 1800);
  });
  $('#againBtn').addEventListener('click', () => {
    const keepFinal = S.final;
    S = fresh(); S.seenIntro = true; S.practice = true; S.lastFinal = keepFinal;
    restartUI();
    $('#winModal').hidden = true;
    toast('Practice run. Your daily result is saved.', 'priya');
  });
  $('#winModal').addEventListener('click', e => { if (e.target.id === 'winModal') $('#winModal').hidden = true; });

  function restartUI() {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    rulesEl.innerHTML = ''; cards.length = 0; last.length = 0; failSince.length = 0;
    $('#ccList').innerHTML = '';
    ta.readOnly = false; ta.value = S.text;
    save(); renderCC(); evaluate(false);
  }

  // ---------- top buttons ----------
  const muteBtn = $('#muteBtn');
  muteBtn.textContent = SFX.muted ? '🔇' : '🔊';
  muteBtn.addEventListener('click', () => { muteBtn.textContent = SFX.toggle() ? '🔇' : '🔊'; });
  $('#helpBtn').addEventListener('click', () => { $('#introModal').hidden = false; $('#startBtn').textContent = 'Back to it ✏️'; });
  $('#restartBtn').addEventListener('click', () => {
    if (S.done && !S.practice) { toast('Already sent today. Try <b>Practice again</b> from the results.', 'priya'); showWin(); return; }
    if (!confirm('Start over? Your text and approvers reset. The timer keeps running.')) return;
    const keep = { elapsed: S.elapsed, hints: S.hints, broken: S.broken, started: S.started, practice: S.practice };
    S = Object.assign(fresh(), keep, { seenIntro: true });
    restartUI();
  });
  $('#startBtn').addEventListener('click', () => {
    SFX.unlock(); SFX.join();
    S.seenIntro = true; save();
    $('#introModal').hidden = true;
    lastTick = performance.now();
    if (!S.done && window.matchMedia('(pointer: fine)').matches) ta.focus();
  });

  // ---------- boot ----------
  ta.value = S.done && S.final ? S.final.text : S.text;
  if (S.done) ta.readOnly = true;
  for (let i = 0; i < S.revealed; i++) makeCard(i, false);
  renderCC();
  evaluate(false);
  if (!S.seenIntro) $('#introModal').hidden = false;

  // test hook
  window.RA = { get state() { return S; }, ctx: () => context(now()), rules: RULES, evaluate, reveal,
    type(t) { ta.value = t; ta.dispatchEvent(new Event('input')); } };
})();
