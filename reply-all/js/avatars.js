/* Cartoon avatars drawn in SVG. avatar(key) for the cast, randomPerson(seed) for the Reply-All mob. */
(function () {
  'use strict';
  const INK = '#1c1640';
  const SKIN = { a: '#f7d5b5', b: '#e6b48c', c: '#c88c60', d: '#a06a44', e: '#76482b', f: '#4f2f1d' };
  let uid = 0;
  const S = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const CAP = 'M17.5 29 Q17 12.5 32 12.5 Q47 12.5 46.5 29 Q42 19.5 33 19 Q24 19 17.5 29 Z';

  function hairParts(o) {
    const h = o.hair || '#2b1d16';
    let back = '', front = '';
    switch (o.style) {
      case 'long':
        back = `<path d="M15 31 Q13 11 32 10.5 Q51 11 49 31 L51 54 Q32 60 13 54 Z" fill="${h}" ${S}/>`;
        front = `<path d="${CAP}" fill="${h}" ${S}/>`; break;
      case 'bob':
        back = `<path d="M14.5 31 Q14 11 32 11 Q50 11 49.5 31 L50 43 Q45 46 42 41 L22 41 Q19 46 14 43 Z" fill="${h}" ${S}/>`;
        front = `<path d="M17.5 29 Q17 12.5 32 12.5 Q47 12.5 46.5 29 L44.5 25 Q32 21 19.5 25 Z" fill="${h}" ${S}/>`; break;
      case 'short':
        front = `<path d="M18 27 Q17.5 12.5 32 12.5 Q46.5 12.5 46 27 Q40.5 18 32 19 Q24 18 18 27 Z" fill="${h}" ${S}/>`; break;
      case 'bun':
        back = `<circle cx="32" cy="10" r="6.5" fill="${h}" ${S}/>`;
        front = `<path d="M18 27 Q17.5 13 32 13 Q46.5 13 46 27 Q40 19 32 19.5 Q24 19 18 27 Z" fill="${h}" ${S}/>`; break;
      case 'afro':
        back = `<circle cx="32" cy="25" r="19.5" fill="${h}" ${S}/>`;
        front = `<path d="M19 25 Q24 19 32 19.5 Q40 19 45 25" fill="none" ${S}/>`; break;
      case 'curly':
        back = [[18, 25], [21, 16], [28, 11], [36, 11], [43, 16], [46, 25], [16, 34], [48, 34]]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${h}" ${S}/>`).join('');
        front = `<path d="M18.5 26 Q22 18 32 18.5 Q42 18 45.5 26 Q40 22 32 22.5 Q24 22 18.5 26 Z" fill="${h}" ${S}/>`; break;
      case 'undercut':
        front = `<path d="M18 27 Q19 11 35 11.5 Q49 13 46.5 26 Q41 17 31 20 Q24 22 18 27 Z" fill="${h}" ${S}/>`; break;
      case 'quiff':
        front = `<path d="M18 27 Q16 14 27 12 Q35 3 46 11 Q49 18 46 27 Q40 17 31 19.5 Q24 20 18 27 Z" fill="${h}" ${S}/>`; break;
      case 'locs':
        back = [17, 21, 25, 39, 43, 47].map(x => `<rect x="${x - 2.6}" y="20" width="5.2" height="${x < 30 ? 30 : 30}" rx="2.6" fill="${h}" ${S}/>`).join('');
        front = `<path d="${CAP}" fill="${h}" ${S}/>`; break;
      case 'cap':
        front = `<path d="M17 25 Q17 10.5 32 10.5 Q47 10.5 47 25 Z" fill="${o.capColor || '#3d5afe'}" ${S}/>` +
          `<path d="M17 25 L49 25 Q56 25 56 22 L47 21" fill="${o.capColor || '#3d5afe'}" ${S}/>` +
          `<circle cx="32" cy="11" r="1.8" fill="${INK}"/>`; break;
      case 'hijab': break; // drawn by person() over the shoulders
      default: break;
    }
    return { back, front };
  }

  function accessories(list, o) {
    let s = '';
    for (const a of list || []) {
      if (a === 'glasses' || a === 'roundglasses') {
        const r = a === 'roundglasses' ? 4.6 : 4.3;
        s += `<circle cx="26.5" cy="30" r="${r}" fill="rgba(255,255,255,.35)" ${S}/><circle cx="37.5" cy="30" r="${r}" fill="rgba(255,255,255,.35)" ${S}/><path d="M30.8 30 L33.2 30" ${S}/>`;
      } else if (a === 'squareglasses') {
        s += `<rect x="21.5" y="26.5" width="9" height="7" rx="1.5" fill="rgba(255,255,255,.35)" ${S}/><rect x="33.5" y="26.5" width="9" height="7" rx="1.5" fill="rgba(255,255,255,.35)" ${S}/><path d="M30.5 29.5 L33.5 29.5" ${S}/>`;
      } else if (a === 'catglasses') {
        s += `<path d="M20.5 27 L31 27.5 L30 33 Q25 35 22 32 Z" fill="rgba(255,111,181,.35)" ${S}/><path d="M43.5 27 L33 27.5 L34 33 Q39 35 42 32 Z" fill="rgba(255,111,181,.35)" ${S}/>`;
      } else if (a === 'sunglasses') {
        s += `<rect x="20.5" y="26.5" width="10.5" height="7" rx="3" fill="${INK}" ${S}/><rect x="33" y="26.5" width="10.5" height="7" rx="3" fill="${INK}" ${S}/><path d="M31 29 L33 29" ${S}/><path d="M23 28.5 L26 28.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`;
      } else if (a === 'headphones') {
        s += `<path d="M15.5 31 Q15 10 32 10 Q49 10 48.5 31" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M15.5 31 Q15 10 32 10 Q49 10 48.5 31" fill="none" stroke="#ff5b4a" stroke-width="2" stroke-linecap="round"/>` +
          `<rect x="11" y="26" width="7.5" height="11" rx="3" fill="#ff5b4a" ${S}/><rect x="45.5" y="26" width="7.5" height="11" rx="3" fill="#ff5b4a" ${S}/>`;
      } else if (a === 'beard') {
        s += `<path d="M18.5 31 Q19 46.5 32 46.5 Q45 46.5 45.5 31 Q41 39 32 38.5 Q23 39 18.5 31 Z" fill="${o.hair}" ${S}/>`;
      } else if (a === 'earrings') {
        s += `<circle cx="18" cy="38" r="2.2" fill="#ffc93c" ${S}/><circle cx="46" cy="38" r="2.2" fill="#ffc93c" ${S}/>`;
      } else if (a === 'tie') {
        s += `<path d="M32 49 L29.5 53 L32 64 L34.5 53 Z" fill="#ff5b4a" ${S}/>`;
      } else if (a === 'pearls') {
        s += [24, 28, 32, 36, 40].map((x, i) => `<circle cx="${x}" cy="${50 + (i === 0 || i === 4 ? 0 : i === 2 ? 2.4 : 1.6)}" r="1.9" fill="#fff" ${S.replace('2.4', '1.4')}/>`).join('');
      } else if (a === 'hardhat') {
        s += `<path d="M16 24 Q16.5 8.5 32 8.5 Q47.5 8.5 48 24 Z" fill="#ffc93c" ${S}/><path d="M12.5 24.5 L51.5 24.5" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M12.5 24.5 L51.5 24.5" stroke="#ffc93c" stroke-width="2" stroke-linecap="round"/><path d="M32 9 L32 18" ${S}/>`;
      } else if (a === 'leaf') {
        s += `<path d="M44 12 Q53 8 54 17 Q46 20 44 12 Z" fill="#2ed3a0" ${S}/><path d="M44 12 Q49 14 52 15" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
      }
    }
    return s;
  }

  function mouth(kind) {
    if (kind === 'grin') return `<path d="M26.5 35.5 Q32 42.5 37.5 35.5 Z" fill="#fff" ${S}/>`;
    if (kind === 'flat') return `<path d="M28 37 Q32 38.2 36 37" fill="none" ${S}/>`;
    if (kind === 'o') return `<ellipse cx="32" cy="37.5" rx="2.6" ry="3.2" fill="${INK}"/>`;
    return `<path d="M27 35.5 Q32 40.5 37 35.5" fill="none" ${S}/>`;
  }

  function wrap(inner, bg) {
    const id = 'avc' + (uid++);
    return `<svg viewBox="0 0 64 64" class="av-svg" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="32" cy="32" r="30"/></clipPath></defs>` +
      `<circle cx="32" cy="32" r="30" fill="${bg}"/><g clip-path="url(#${id})">${inner}</g>` +
      `<circle cx="32" cy="32" r="30" fill="none" stroke="${INK}" stroke-width="3"/></svg>`;
  }

  function person(o) {
    const skin = SKIN[o.skin] || o.skin || SKIN.b;
    const { back, front } = hairParts(o);
    const hijab = o.style === 'hijab';
    let s = back;
    s += `<path d="M7 68 Q7 46 32 46 Q57 46 57 68 Z" fill="${o.shirt || '#3d5afe'}" ${S}/>`;
    if (hijab) s += `<path d="M11 66 L13.5 33 Q14 9.5 32 9.5 Q50 9.5 50.5 33 L53 66 Z" fill="${o.hair}" ${S}/><path d="M20 48 Q32 56 44 48" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".5"/>`;
    else s += `<rect x="27" y="38" width="10" height="10" fill="${skin}" ${S}/>`;
    if (!hijab) s += `<circle cx="17.5" cy="31" r="3.2" fill="${skin}" ${S}/><circle cx="46.5" cy="31" r="3.2" fill="${skin}" ${S}/>`;
    s += hijab ? `<ellipse cx="32" cy="30.5" rx="13" ry="14.5" fill="${skin}" ${S}/>` : `<ellipse cx="32" cy="29.5" rx="14.5" ry="15.5" fill="${skin}" ${S}/>`;
    s += `<circle cx="23.5" cy="35" r="2.6" fill="#ff7aa8" opacity=".45"/><circle cx="40.5" cy="35" r="2.6" fill="#ff7aa8" opacity=".45"/>`;
    s += `<circle cx="26.5" cy="30" r="1.9" fill="${INK}"/><circle cx="37.5" cy="30" r="1.9" fill="${INK}"/>`;
    s += `<circle cx="27.1" cy="29.4" r=".6" fill="#fff"/><circle cx="38.1" cy="29.4" r=".6" fill="#fff"/>`;
    const acc = o.acc || [];
    if (acc.includes('beard')) s += accessories(['beard'], o);
    s += mouth(o.mouth);
    s += front;
    s += accessories(acc.filter(a => a !== 'beard'), o);
    return wrap(s, o.bg || '#ffe45c');
  }

  function dog() {
    const s = `<path d="M7 68 Q7 48 32 48 Q57 48 57 68 Z" fill="#e09a52" ${S}/>` +
      `<path d="M13 18 Q6 32 13 42 Q19 40 20 28 Z" fill="#8a5a2b" ${S}/><path d="M51 18 Q58 32 51 42 Q45 40 44 28 Z" fill="#8a5a2b" ${S}/>` +
      `<ellipse cx="32" cy="31" rx="15" ry="15.5" fill="#e9b072" ${S}/>` +
      `<ellipse cx="32" cy="38" rx="8.5" ry="6.5" fill="#fff3e0" ${S}/>` +
      `<ellipse cx="32" cy="34.5" rx="3.4" ry="2.4" fill="${INK}"/>` +
      `<circle cx="25.5" cy="27.5" r="2.1" fill="${INK}"/><circle cx="38.5" cy="27.5" r="2.1" fill="${INK}"/>` +
      `<circle cx="26.1" cy="26.8" r=".7" fill="#fff"/><circle cx="39.1" cy="26.8" r=".7" fill="#fff"/>` +
      `<path d="M29.5 41 Q32 47.5 34.5 41 Z" fill="#ff6f8f" ${S}/>` +
      `<path d="M22 52 L42 52" stroke="#ff5b4a" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="56" r="2.8" fill="#ffc93c" ${S}/>`;
    return wrap(s, '#d9fff0');
  }

  function clock() {
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x1 = 32 + Math.sin(a) * 19, y1 = 32 - Math.cos(a) * 19, x2 = 32 + Math.sin(a) * 22, y2 = 32 - Math.cos(a) * 22;
      ticks += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${INK}" stroke-width="${i % 3 ? 1.4 : 2.6}" stroke-linecap="round"/>`;
    }
    const s = `<circle cx="32" cy="32" r="25" fill="#fff" ${S}/><circle cx="32" cy="32" r="25" fill="none" stroke="#ff5b4a" stroke-width="3.5" opacity=".85"/>` + ticks +
      `<circle cx="26" cy="28" r="2" fill="${INK}"/><circle cx="38" cy="28" r="2" fill="${INK}"/>` +
      `<path d="M27 39 Q32 35.5 37 39" fill="none" ${S}/>` +
      `<g class="clock-hand"><path d="M32 32 L32 14" stroke="#ff5b4a" stroke-width="2" stroke-linecap="round"/></g><circle cx="32" cy="32" r="2.2" fill="${INK}"/>`;
    return wrap(s, '#ffe0cc');
  }

  function printer() {
    const s = `<rect x="20" y="10" width="24" height="16" fill="#fff" ${S}/><path d="M24 15 L40 15 M24 19 L36 19" stroke="#b9b4cc" stroke-width="1.6" stroke-linecap="round"/>` +
      `<rect x="10" y="24" width="44" height="22" rx="5" fill="#c7c3d9" ${S}/>` +
      `<rect x="16" y="29" width="16" height="9" rx="2" fill="#2ed3a0" ${S}/>` +
      `<rect x="19.5" y="32" width="3" height="3.2" fill="${INK}"/><rect x="25.5" y="32" width="3" height="3.2" fill="${INK}"/>` +
      `<circle cx="44" cy="33" r="2.4" fill="#ff5b4a" ${S}/><circle cx="49" cy="33" r="2.4" fill="#ffc93c" ${S}/>` +
      `<rect x="18" y="44" width="28" height="18" fill="#fff" ${S}/><path d="M22 50 L42 50 M22 55 L38 55" stroke="#b9b4cc" stroke-width="1.6" stroke-linecap="round"/>`;
    return wrap(s, '#d8f4ff');
  }

  const cache = {};
  function avatar(key) {
    if (cache[key]) return cache[key];
    const c = window.RA_RULES.CAST[key];
    let svg;
    if (c.special === 'dog') svg = dog();
    else if (c.special === 'clock') svg = clock();
    else if (c.special === 'printer') svg = printer();
    else svg = person(Object.assign({}, c.av, { hair: c.av.hair || '#2b1d16' }));
    return (cache[key] = svg);
  }

  const STYLES = ['long', 'bob', 'short', 'bun', 'afro', 'curly', 'undercut', 'quiff', 'locs', 'bald', 'cap', 'hijab'];
  const HAIRS = ['#1d1512', '#3a2418', '#c4622d', '#e8c35a', '#7b5cff', '#ff6fb5', '#d9d6e0', '#2b1d16'];
  const SHIRTS = ['#3d5afe', '#ff5b4a', '#2ed3a0', '#ffb020', '#7b5cff', '#ff6fb5', '#1c1640'];
  const BGS = ['#ffd9e8', '#e2ddff', '#d8f4ff', '#fff1c2', '#d9fff0', '#ffe0cc'];
  const ACCS = [[], [], ['glasses'], ['beard'], ['earrings'], ['roundglasses'], ['headphones'], ['sunglasses']];
  function randomPerson(seed) {
    let a = seed * 2654435761 >>> 0;
    const r = n => { a = (a * 1664525 + 1013904223) >>> 0; return a % n; };
    const style = STYLES[r(STYLES.length)];
    return person({
      style, skin: 'abcdef'[r(6)], hair: style === 'hijab' ? SHIRTS[r(SHIRTS.length)] : HAIRS[r(HAIRS.length)],
      shirt: SHIRTS[r(SHIRTS.length)], bg: BGS[r(BGS.length)], acc: ACCS[r(ACCS.length)],
      mouth: ['smile', 'grin', 'flat', 'o'][r(4)], capColor: SHIRTS[r(SHIRTS.length)]
    });
  }

  window.RA_AV = { avatar, randomPerson };
})();
