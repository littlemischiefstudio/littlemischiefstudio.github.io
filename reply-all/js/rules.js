/* Reply All — the cast and the approval chain.
   Each approver has several rule versions; the day's seed picks one, plus the
   order of the middle approvers. Rules read today's picks from ctx.v.
   context(now, lockDay): live clock values from `now`, daily picks from lockDay
   (so a game started before midnight keeps its rules). Daily #1 = 8 Dec 2026. */
(function () {
  'use strict';

  const START = new Date(2026, 11, 8);
  const MOON = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
  const MOON_ALT = { 0: ['🌚'], 4: ['🌝'] };
  const MOON_NAMES = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous',
    'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
  const ZODIAC = [ // [sign, name, starts month, starts day]
    ['♑', 'Capricorn', 1, 1], ['♒', 'Aquarius', 1, 20], ['♓', 'Pisces', 2, 19], ['♈', 'Aries', 3, 21],
    ['♉', 'Taurus', 4, 20], ['♊', 'Gemini', 5, 21], ['♋', 'Cancer', 6, 21], ['♌', 'Leo', 7, 23],
    ['♍', 'Virgo', 8, 23], ['♎', 'Libra', 9, 23], ['♏', 'Scorpio', 10, 23], ['♐', 'Sagittarius', 11, 22],
    ['♑', 'Capricorn', 12, 22]];
  const WORDS = ['MANGO', 'PIANO', 'ROBOT', 'OTTER', 'PANDA', 'TULIP', 'CRANE', 'BAGEL', 'MOOSE',
    'LLAMA', 'NACHO', 'OLIVE', 'KOALA', 'ZEBRA', 'GUAVA', 'RAMEN', 'DONUT', 'GECKO', 'HIPPO',
    'PIXEL', 'DISCO', 'CIDER', 'MELON', 'BISON', 'LEMUR', 'PECAN', 'BANJO', 'CAMEL', 'TOAST',
    'JELLY', 'CREPE', 'BERRY', 'COBRA', 'FUDGE', 'KAYAK', 'WAFER', 'TABLE', 'GRAPE', 'HONEY',
    'CLOUD', 'TIGER', 'CANOE', 'BRICK', 'PLUMP', 'ACORN', 'WALTZ', 'QUILT', 'GNOME', 'IGLOO', 'MOCHA'];

  // ---------- today's possible picks ----------
  const BUZZ = ['synergy', 'pivot', 'bandwidth', 'holistic', 'alignment'];
  const RHYMES = {
    friday: { word: 'Friday', re: /(i|y|ie|igh|ye|ai|uy)day$/, not: ['friday'], eg: '<i>holiday</i>, <i>Myday</i>, <i>Pieday</i>, <i>Highday</i>' },
    early: { word: 'early', re: /(early|urly|irly|erly|orly)$/, not: ['early'], eg: '<i>pearly</i>, <i>curly</i>, <i>twirly</i>, <i>burly</i>' },
    approve: { word: 'approve', re: /(oove|move|prove)$/, not: ['approve'], eg: '<i>groove</i>, <i>move</i>, <i>prove</i>, <i>improve</i>' }
  };
  const PLEASE = ['por favor', 'porfavor', 'per favore', 'perfavore', 'bitte', 'onegai', 'kudasai',
    'lutfen', 'prosze', 'alsjeblieft', 'alstublieft', 'tafadhali', 'kripya', 'kripaya', 'parakalo',
    'molim', 'va rog', 'pozhaluysta', 'pozhaluista', 'silvousplait', "s'il vous plait", 'sil vous plait',
    'mohon', 'tolong', 'vanligen', 'xin vui long', 'お願い', 'ください', '请', '請', '부탁', '주세요',
    'пожалуйста', 'παρακαλω', 'कृपया', 'من فضلك', 'لطفا', 'בבקשה', 'por fa', 'le do thoil'];
  const THANKS = ['danke', 'gracias', 'merci', 'grazie', 'arigato', 'arigatou', 'obrigado', 'obrigada',
    'shukran', 'dhanyavaad', 'dhanyavad', 'asante', 'kiitos', 'tack', 'spasibo', 'xiexie', 'xie xie',
    'kamsahamnida', 'gamsahamnida', 'efharisto', 'dank je', 'bedankt', 'toda', 'terima kasih', 'salamat',
    'cam on', 'tesekkur', 'dziekuje', 'takk', 'tak', 'mahalo', 'ありがとう', '谢谢', '謝謝', '감사', 'спасибо',
    'धन्यवाद', 'شكرا', 'ευχαριστω', 'תודה'];
  const PETS = [['🦴', 'a bone'], ['🎾', 'a tennis ball'], ['🧸', 'a teddy']];

  // ---------- helpers ----------
  const pad = n => String(n).padStart(2, '0');
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const words = t => t.match(/\p{L}+/gu) || [];
  const toks = t => t.trim().split(/\s+/).filter(Boolean);
  const digitSum = t => (t.match(/\d/g) || []).reduce((s, c) => s + +c, 0);
  const len = t => Array.from(t).length;
  const count = (t, ch) => t.split(ch).length - 1;
  const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 10 > 3 || (n % 100 > 10 && n % 100 < 14)) ? 0 : n % 10]);
  function roman(n) {
    const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '';
    for (const [v, r] of map) while (n >= v) { out += r; n -= v; }
    return out;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function dayNumber(d) {
    const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((m - START) / 864e5) + 1;
  }
  function moonIdx(d) {
    const night = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 21);
    const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    let age = ((night - ref) / 864e5) % syn; if (age < 0) age += syn;
    return Math.floor(age / syn * 8 + 0.5) % 8;
  }
  function zodiac(d) {
    const m = d.getMonth() + 1, day = d.getDate();
    let z = ZODIAC[0];
    for (const s of ZODIAC) if (m > s[2] || (m === s[2] && day >= s[3])) z = s;
    return z;
  }
  function letterCounts(t) {
    const c = {};
    for (const ch of fold(t)) if (ch >= 'a' && ch <= 'z') c[ch] = (c[ch] || 0) + 1;
    return c;
  }
  const isRoman = w => /^[IVXLC]+$/.test(w);
  const shouting = w => !(w.length < 2 || w !== w.toUpperCase() || w === w.toLowerCase() || w === 'BLOOP' || isRoman(w));

  // Today's picks, seeded only by the day number.
  const pickCache = {};
  function picks(day) {
    if (pickCache[day]) return pickCache[day];
    const rng = mulberry32(day * 104729 + 31);
    const one = a => a[Math.floor(rng() * a.length)];
    const buzz = one(BUZZ);
    const v = {
      buzz, ban: buzz[0],
      dateMode: one(['dmy', 'ymd']),
      rhyme: one(Object.keys(RHYMES)),
      banWord: one(['leave', 'leave', 'can', 'want']),
      bangs: one([2, 3, 3, 4]),
      lang: one(['please', 'thanks']),
      oracle: one(['moon', 'zodiac']),
      tick: one(['minute', 'minute', 'until']),
      mentions: one([2, 3, 3]),
      maxLetter: one([6, 6, 7]),
      printer: one(['even', 'odd', 'three']),
      pet: one(PETS),
      romanMode: one(['day', 'month']),
      dee: one(['caps', 'long']),
      ceo: one([120, 130, 130, 140]),
      compliance: one([170, 180, 200]),
      targetExtra: 14 + Math.floor(rng() * 5),
      wordSeed: Math.floor(rng() * 1e9)
    };
    // Buzzwords with an I, plus Friday and Roman numerals like VIII, overflow a limit of 6.
    if (buzz.includes('i')) v.maxLetter = 7;
    // Shuffle approvers 7–23; the first six set the scene, the CEO always signs off last.
    const mid = [];
    for (let i = 6; i < 23; i++) mid.push(i);
    for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [mid[i], mid[j]] = [mid[j], mid[i]]; }
    // Inès's second visit (™) lands at least six approvers after her first.
    const k = mid.indexOf(19);
    if (k < 6) { mid.splice(k, 1); mid.splice(6 + Math.floor(rng() * (mid.length - 6)), 0, 19); }
    v.order = [0, 1, 2, 3, 4, 5].concat(mid, [23]);
    return (pickCache[day] = v);
  }

  const ctxCache = {};
  function context(now, lockDay) {
    const dd = pad(now.getDate()), mo = pad(now.getMonth() + 1), yyyy = String(now.getFullYear());
    const day = lockDay || dayNumber(now);
    const key = dd + mo + yyyy + '|' + day;
    let base = ctxCache[key];
    if (!base) {
      const v = picks(day);
      const fwd = v.dateMode === 'dmy' ? dd + mo + yyyy : yyyy + mo + dd;
      const back = fwd.split('').reverse().join('');
      const dateSum = digitSum(back);
      const target = dateSum + v.targetExtra;
      const pool = WORDS.filter(w => w[0].toLowerCase() !== v.ban);
      const wrng = mulberry32(v.wordSeed);
      const word = pool[Math.floor(wrng() * pool.length)];
      let scr = word;
      for (let k = 0; k < 20 && scr === word; k++) {
        const a = word.split('');
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(wrng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        scr = a.join('');
      }
      const mi = moonIdx(now), z = zodiac(now);
      const oracle = v.oracle === 'moon'
        ? { emoji: MOON[mi], ok: [MOON[mi]].concat(MOON_ALT[mi] || []), name: 'a ' + MOON_NAMES[mi] }
        : { emoji: z[0], ok: [z[0]], name: z[1] + ' season' };
      const rn = v.romanMode === 'day' ? now.getDate() : now.getMonth() + 1;
      base = ctxCache[key] = {
        day, v, fwd, back, dateSum, target, word, scr, oracle,
        roman: roman(rn), romanOf: v.romanMode === 'day' ? 'the ' + ordinal(now.getDate()) : 'month ' + rn,
        weekday: now.toLocaleDateString('en-GB', { weekday: 'long' }),
        dateLabel: now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      };
    }
    const mm = now.getMinutes();
    return Object.assign({}, base, {
      now, minute: base.v.tick === 'minute' ? pad(mm) : pad(60 - mm),
      clock: pad(now.getHours()) + ':' + pad(mm), secsLeft: 60 - now.getSeconds()
    });
  }

  // ---------- the cast ----------
  // Avatars are drawn by avatars.js from these specs.
  const CAST = {
    priya:   { name: 'Priya Raman', first: 'priya', role: 'Team Lead', av: { style: 'long', skin: 'c', hair: '#21150f', shirt: '#ffb020', bg: '#ffd9e8', acc: ['earrings'] } },
    tomasz:  { name: 'Tomasz Nowak', first: 'tomasz', role: 'People & Culture', av: { style: 'short', skin: 'a', hair: '#c4622d', shirt: '#2ed3a0', bg: '#e2ddff', acc: ['beard'] } },
    ade:     { name: 'Ade Okafor', first: 'ade', role: 'Internal Comms', av: { style: 'short', skin: 'e', hair: '#1a1210', shirt: '#ff5b4a', bg: '#d8f4ff', acc: ['glasses'], mouth: 'grin' } },
    kwame:   { name: 'Kwame Mensah', first: 'kwame', role: 'Compliance', av: { style: 'bald', skin: 'f', shirt: '#3d5afe', bg: '#fff1c2', acc: ['squareglasses', 'tie'], mouth: 'flat' } },
    biscuit: { name: 'Biscuit', first: 'biscuit', role: "The CEO's dog", special: 'dog' },
    ines:    { name: 'Inès Duarte', first: 'ines', role: 'Legal', av: { style: 'bob', skin: 'b', hair: '#3a2418', shirt: '#1c1640', bg: '#ffe0cc', acc: ['earrings'], mouth: 'flat' } },
    mei:     { name: 'Mei Lin', first: 'mei', role: 'IT Support', av: { style: 'bun', skin: 'a', hair: '#1d1512', shirt: '#7b5cff', bg: '#d9fff0', acc: ['headphones'] } },
    olu:     { name: 'Olu Adeyemi', first: 'olu', role: 'Finance', av: { style: 'afro', skin: 'e', hair: '#17100c', shirt: '#2ed3a0', bg: '#fff1c2', acc: ['roundglasses'] } },
    jordan:  { name: 'Jordan Blake', first: 'jordan', role: 'Marketing', av: { style: 'undercut', skin: 'b', hair: '#ff6fb5', shirt: '#ffe45c', bg: '#e2ddff', mouth: 'grin' } },
    rosa:    { name: 'Rosa Jiménez', first: 'rosa', role: 'Security', av: { style: 'curly', skin: 'c', hair: '#2a1a12', shirt: '#1c1640', bg: '#ffd9d4', acc: ['sunglasses'], mouth: 'flat' } },
    noor:    { name: 'Noor Haddad', first: 'noor', role: 'Wellbeing', av: { style: 'hijab', skin: 'b', hair: '#2ed3a0', shirt: '#2ed3a0', bg: '#fff1c2', mouth: 'grin' } },
    felix:   { name: 'Felix Weber', first: 'felix', role: 'Brand', av: { style: 'quiff', skin: 'a', hair: '#e8c35a', shirt: '#ff6fb5', bg: '#d8f4ff', acc: ['roundglasses'] } },
    yuki:    { name: 'Yuki Tanaka', first: 'yuki', role: 'Localisation', av: { style: 'bob', skin: 'a', hair: '#141016', shirt: '#ffb020', bg: '#ffd9e8' } },
    theo:    { name: 'Theo Park', first: 'theo', role: 'Intern (week 1)', av: { style: 'cap', skin: 'b', hair: '#1d1512', shirt: '#ff5b4a', capColor: '#3d5afe', bg: '#d9fff0', mouth: 'grin' } },
    morgan:  { name: 'Morgan Ellis', first: 'morgan', role: 'Reception', av: { style: 'short', skin: 'a', hair: '#cfcbd6', shirt: '#7b5cff', bg: '#e2ddff', acc: ['catglasses'] } },
    tick:    { name: 'Tick', first: 'tick', role: 'The wall clock', special: 'clock' },
    dev:     { name: 'Dev Sharma', first: 'dev', role: 'Accounts', av: { style: 'short', skin: 'd', hair: '#1a1210', shirt: '#ffe45c', bg: '#ffd9d4', acc: ['beard'], mouth: 'grin' } },
    ana:     { name: 'Ana Lima', first: 'ana', role: 'Sustainability', av: { style: 'curly', skin: 'd', hair: '#3b2416', shirt: '#2ed3a0', bg: '#d9fff0', acc: ['leaf'] } },
    printer: { name: 'PRNT-3000', first: 'printer', role: 'The printer', special: 'printer' },
    bo:      { name: 'Bo Lindqvist', first: 'bo', role: 'Facilities', av: { style: 'short', skin: 'a', hair: '#f2d27a', shirt: '#ff8a1f', bg: '#fff1c2', acc: ['hardhat', 'beard'] } },
    marta:   { name: 'Marta Kowalczyk', first: 'marta', role: 'Operations', av: { style: 'bob', skin: 'a', hair: '#d9d6e0', shirt: '#3d5afe', bg: '#ffe0cc', acc: ['roundglasses'], mouth: 'flat' } },
    dee:     { name: 'Dee Johnson', first: 'dee', role: 'Accessibility', av: { style: 'locs', skin: 'e', hair: '#22160f', shirt: '#7b5cff', bg: '#d8f4ff', mouth: 'grin' } },
    margot:  { name: 'Margot Fontaine', first: 'margot', role: 'CEO', av: { style: 'bun', skin: 'c', hair: '#8d8896', shirt: '#1c1640', bg: '#ffe45c', acc: ['pearls'], mouth: 'flat' } }
  };
  const MENTIONABLE = new Set(Object.values(CAST).map(c => c.first).concat(['prnt']));
  const GREET = new Set(['hi', 'hello', 'hey', 'dear', 'hiya', 'howdy', 'greetings', 'heya', 'ahoy', 'yo', 'good', 'morning', 'dearest']);
  const U = s => s.toUpperCase();

  // ---------- the approvers (base order; picks(day).order shuffles the middle) ----------
  const BASE = [
    { who: 'priya', quip: () => 'Happy to look at this! Just a couple of tiny things first.',
      text: () => 'Mention <b>Friday</b> and make it a question: include a <b>?</b>',
      check: t => /friday/i.test(t) && t.includes('?'),
      hint: () => 'Type something like: <i>Can I leave early on Friday?</i>' },

    { who: 'tomasz', quip: c => `Love the energy. Needs more ${c.v.buzz}.`,
      text: c => `Must include the word <b>${c.v.buzz}</b>. It's today's company value.`,
      check: (t, c) => fold(t).includes(c.v.buzz),
      hint: c => `Literally type <i>${c.v.buzz}</i> somewhere.` },

    { who: 'ade', quip: () => 'Tone check! No greeting reads as a bit… hostile.',
      text: () => 'Start with a proper greeting: <b>Hi</b>, <b>Hello</b>, <b>Hey</b> or <b>Dear</b>.',
      check: t => { const f = toks(t)[0]; return !!f && GREET.has(fold(f).replace(/[^a-z]/g, '')); },
      hint: () => 'The very first word must be the greeting, e.g. <i>Hi Priya,</i> (or <i>Dear</i>, if Legal hates H today).' },

    { who: 'kwame', quip: c => `Nobody reads past ${c.v.compliance} characters. I have the data.`,
      text: c => `Keep it under <b>${c.v.compliance} characters</b>. Policy 4.2(b).`,
      check: (t, c) => len(t) < c.v.compliance,
      hint: (c, t) => `You're at ${len(t)} characters. The counter is under the email.` },

    { who: 'biscuit', quip: () => 'Woof. (Biscuit has signing authority. Nobody knows why.)',
      text: () => 'Email must contain <b>🐶</b>.',
      check: t => t.includes('🐶'),
      hint: () => 'Tap 🐶 in the emoji bar under the email.' },

    { who: 'ines', quip: c => `Legal here. Bad news about the letter ${U(c.v.ban)}.`,
      text: c => `<b>No word may start with ${U(c.v.ban)}.</b> We're in a dispute with it. Don't ask.`,
      check: (t, c) => words(t).every(w => fold(w)[0] !== c.v.ban),
      hint: (c, t) => {
        const bad = words(t).filter(w => fold(w)[0] === c.v.ban);
        return `Legal only checks how words <i>start</i>. Hide ${c.v.buzz} inside a longer word: <i>co${c.v.buzz}</i>, <i>re${c.v.buzz}</i>…` +
          (c.v.ban === 'b' ? ' Same trick works for BLOOP: <i>xBLOOP</i>.' : '') +
          (c.v.ban === 'h' ? ' And greet with <i>Dear</i>.' : '') +
          (bad.length ? `<br>Offenders: <i>${[...new Set(bad)].slice(0, 5).join(', ')}</i>` : '');
      } },

    { who: 'mei', quip: () => 'IT update: dates are now stored backwards. For security.',
      text: c => `Include today's date as <b>${c.v.dateMode === 'dmy' ? 'DDMMYYYY' : 'YYYYMMDD'}</b>, written <b>backwards</b>.`,
      check: (t, c) => t.includes(c.back),
      hint: c => `Today is <b>${c.fwd}</b>, so backwards it's <b>${c.back}</b> (no spaces).` },

    { who: 'olu', quip: () => 'Finance needs the numbers to balance. Literally.',
      text: c => `All the <b>digits</b> in your email must add up to exactly <b>${c.target}</b>.`,
      check: (t, c) => digitSum(t) === c.target,
      hint: (c, t) => `Your digits add up to <b>${digitSum(t)}</b> right now. Add or remove digits to hit ${c.target}. Zeros are free.` },

    { who: 'jordan', quip: () => 'Love it. Needs a hook. Something catchy?',
      text: c => `Include a word that <b>rhymes with ${RHYMES[c.v.rhyme].word}</b> (${RHYMES[c.v.rhyme].word} itself doesn't count).`,
      check: (t, c) => { const r = RHYMES[c.v.rhyme]; return words(t).some(w => { w = fold(w); return !r.not.includes(w) && w.length >= 4 && r.re.test(w); }); },
      hint: c => `Marketing accepts ${RHYMES[c.v.rhyme].eg}. (Mind Legal's banned letter.)` },

    { who: 'rosa', quip: () => 'Security alert: suspicious vocabulary detected.',
      text: c => `The phishing filter flagged the word <b>“${c.v.banWord}”</b>. Remove it. Find another way to ask.`,
      check: (t, c) => c.v.banWord === 'leave' ? !/leave/i.test(t) : !words(t).some(w => fold(w) === c.v.banWord),
      hint: c => c.v.banWord === 'leave' ? 'Ask to <i>go home early</i> or <i>head off early</i> instead.'
        : `Rephrase without “${c.v.banWord}”: <i>Is Friday early OK?</i>` },

    { who: 'noor', quip: () => 'Wellbeing check-in! How are we feeling?',
      text: c => `Exactly <b>${c.v.bangs} exclamation marks</b>. Fewer feels cold. More feels unwell.`,
      check: (t, c) => count(t, '!') === c.v.bangs,
      hint: (c, t) => `You have <b>${count(t, '!')}</b> right now.` },

    { who: 'felix', quip: () => 'Brand here. Where is the brand?',
      text: () => 'Mention the company, <b>BLOOP</b>, in capitals. It\'s a brand moment.',
      check: t => /BLOOP/.test(t),
      hint: c => 'Type <i>BLOOP</i> exactly, all capitals.' + (c.v.ban === 'b' ? ' Legal bans B-words today, so glue something in front: <i>xBLOOP</i>.' : '') },

    { who: 'yuki', quip: () => 'We\'re a global team! Let\'s be inclusive of our other offices.',
      text: c => `Say <b>${c.v.lang === 'please' ? 'please' : 'thank you'}</b> in a language that isn't English.`,
      check: (t, c) => { const f = fold(t), raw = t.toLowerCase(); return (c.v.lang === 'please' ? PLEASE : THANKS).some(p => f.includes(fold(p)) || raw.includes(p)); },
      hint: c => c.v.lang === 'please' ? '<i>bitte</i> (German), <i>por favor</i> (Spanish), <i>molim</i> (Croatian).'
        : '<i>danke</i>, <i>merci</i>, <i>gracias</i>, <i>kiitos</i>, <i>tack</i>. (Mind Legal\'s banned letter.)' },

    { who: 'theo', quip: () => 'hi!! first week!! I made us a word of the day!! 🎉',
      text: c => `Include today's word of the day. It's an anagram of <b class="mono">${c.scr}</b>.`,
      check: (t, c) => words(t).some(w => fold(w) === c.word.toLowerCase()),
      hint: c => `It's <b>${c.word}</b>.` },

    { who: 'morgan', quip: c => c.v.oracle === 'moon' ? 'Reception. I always check the moon before approving leave.' : 'Reception. I never approve leave without checking the stars.',
      text: c => c.v.oracle === 'moon' ? 'Include <b>tonight\'s moon phase</b> as an emoji.' : 'Include <b>today\'s star sign</b> as an emoji.',
      check: (t, c) => c.oracle.ok.some(m => t.includes(m)),
      hint: c => `It's ${c.oracle.name}: <b>${c.oracle.emoji}</b> (it's in the emoji bar).` },

    { who: 'tick', quip: () => 'TICK. TOCK. I am the clock on the wall. I see everything.',
      text: c => (c.v.tick === 'minute' ? 'Include the <b>current minute</b> (the MM in HH:MM).' : 'Include <b>how many minutes are left in this hour</b> (two digits).') +
        ` It changes. So must you. <span class="tickdown">⏱ ${c.secsLeft}s</span>`,
      check: (t, c) => t.includes(c.minute),
      hint: c => `Right now that's <b>${c.minute}</b>. Yes, Finance's sum breaks every minute. Tick apologises.` },

    { who: 'dev', quip: () => 'Looping everyone in! Visibility is key.',
      text: c => `CC the team: <b>@mention ${c.v.mentions} colleagues</b> from this thread by first name.`,
      check: (t, c) => { const m = (t.match(/@([\p{L}-]+)/gu) || []).map(x => fold(x.slice(1))); return new Set(m.filter(x => MENTIONABLE.has(x))).size >= c.v.mentions; },
      hint: () => 'Short names save characters: <i>@bo @ade @mei @olu @ana @dee @dev</i>' },

    { who: 'ana', quip: () => 'Every letter costs ink. Every ink costs a tree.',
      text: c => `Save ink: <b>no letter may appear more than ${c.v.maxLetter} times</b>.`,
      check: (t, c) => Object.values(letterCounts(t)).every(n => n <= c.v.maxLetter),
      hint: (c, t) => {
        const over = Object.entries(letterCounts(t)).filter(([, n]) => n > c.v.maxLetter).sort((a, b) => b[1] - a[1]);
        return (over.length ? 'Too many: ' + over.map(([l, n]) => `<b>${l}</b> ×${n}`).join(', ') : 'You\'re fine right now.') +
          '<br>Swap words, not rules: <i>Hey</i> for <i>Hi</i>, <i>por favor</i> for <i>bitte</i>, other colleagues to @mention.';
      } },

    { who: 'printer', quip: () => 'BRRRT. PAPER JAM IN TRAY 2. ALSO: APPROVAL PENDING.',
      text: c => ({ even: 'I PRINT IN PAIRS. Your email needs an <b>even number of words</b>.',
        odd: 'I HATE PAIRS. Your email needs an <b>odd number of words</b>.',
        three: 'I PRINT IN THREES. Your <b>word count must divide by 3</b>.' })[c.v.printer] + ' (A word = anything between spaces.)',
      check: (t, c) => { const n = toks(t).length; return n > 0 && (c.v.printer === 'even' ? n % 2 === 0 : c.v.printer === 'odd' ? n % 2 === 1 : n % 3 === 0); },
      hint: (c, t) => `You have <b>${toks(t).length}</b> words. A lone <i>0</i> is a word that adds nothing to Finance's sum.` },

    { who: 'ines', quip: c => `Legal again. Good news: we trademarked ${c.v.buzz}. Bad news: you owe us a ™.`,
      text: c => `${c.v.buzz[0].toUpperCase() + c.v.buzz.slice(1)} is now a trademark. Write it as <b>${c.v.buzz}™</b>.`,
      check: (t, c) => fold(t).includes(c.v.buzz + '™'),
      hint: c => `Put the ™ (emoji bar) straight after ${c.v.buzz}, no space.` },

    { who: 'bo', quip: () => 'Facilities. Someone\'s let a dog into the email.',
      text: c => `No loose dogs. <b>Every 🐶 must be followed immediately by ${c.v.pet[0]}</b>.`,
      check: (t, c) => t.includes('🐶') && t.split('🐶').slice(1).every(s => s.startsWith(c.v.pet[0])),
      hint: c => `Write 🐶${c.v.pet[0]} together (that's ${c.v.pet[1]}) and delete any other 🐶. Biscuit still needs one.` },

    { who: 'marta', quip: () => 'Ops. We\'re modernising our date formats. To about 100 AD.',
      text: c => `Include <b>today's ${c.v.romanMode === 'day' ? 'day of the month' : 'month number'}</b> in <b>Roman numerals</b>, in capitals.`,
      check: (t, c) => new RegExp('(^|[^A-Za-z])' + c.roman + '($|[^A-Za-z])').test(t),
      hint: c => `It's ${c.romanOf}: <b>${c.roman}</b>, as its own word.` },

    { who: 'dee', quip: c => c.v.dee === 'caps' ? 'Screen readers spell out ALL CAPS letter by letter. It\'s a lot.' : 'Plain language, please. Long words lose people.',
      text: c => c.v.dee === 'caps' ? '<b>No ALL-CAPS words</b>. BLOOP and Roman numerals get a pass.' : '<b>No word longer than 10 letters.</b>',
      check: (t, c) => c.v.dee === 'caps' ? !words(t).some(shouting) : words(t).every(w => w.length <= 10),
      hint: (c, t) => {
        const bad = c.v.dee === 'caps' ? words(t).filter(shouting) : words(t).filter(w => w.length > 10);
        return bad.length ? 'Fix: <i>' + [...new Set(bad)].join(', ') + '</i>' + (c.v.dee === 'long' ? ` (try a shorter prefix on ${c.v.buzz})` : '') : 'You\'re fine right now.';
      } },

    { who: 'margot', quip: () => 'Margot. CEO. I\'ve been cc\'d on this for some reason.',
      text: c => `I don't read long emails. <b>Under ${c.v.ceo} characters</b>, and it must still say <b>early</b>.`,
      check: (t, c) => len(t) < c.v.ceo && /early/i.test(t),
      hint: (c, t) => `You're at ${len(t)} characters${/early/i.test(t) ? '' : ', and "early" is missing'}. Cut every word no rule needs.` }
  ];

  // The day's chain, in order.
  function listFor(day) {
    return picks(day).order.map((bi, i) => Object.assign({}, BASE[bi], { i, base: bi }));
  }

  const TOOLBAR = ['🐶', '🦴', '🎾', '🧸', '🐱', '™', '©', '🎉', '🙏', '😅', '🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘',
    '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '☀️', '📎', '❤️', '@'];

  window.RA_RULES = { listFor, picks, context, dayNumber, CAST, TOOLBAR, RHYMES, BUZZ,
    helpers: { digitSum, len, words, toks, letterCounts, fold, shouting } };
})();
