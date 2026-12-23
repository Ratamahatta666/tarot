'use strict';
/* Tarot – učební aplikace. Všechna data zůstávají jen v tomto zařízení (localStorage). */

// ---------- Uložená data ----------
const KEY = 'tarot-v1';
const DEF = () => ({
  v: 1,
  names: { p: 'pentakly', w: 'hole', m01: 0, m02: 0, m05: 0, m10: 0, m12: 0, m14: 0, m18: 0, m20: 0 },
  rev: false,            // používat obrácené karty
  daily: null,           // { date, id, rev, open }
  dailyLog: [],          // posledních pár karet dne (aby se neopakovaly)
  streak: { last: '', cur: 0, best: 0 },
  cards: {},             // id -> { box 0–5, ok, bad }
  viewed: {},            // id -> 1 (prohlédnuté karty)
  lessons: {},           // id -> datum dokončení
  quiz: { rounds: 0, correct: 0, total: 0, perfect: 0 },
  journal: [],           // { id, ts, spread, question, cards:[{id,rev}], notes, who?, start?, lean? }
  birth: '',             // datum narození RRRR-MM-DD (nepovinné, jen pro osobní kartu)
  badges: {},            // id -> datum
});
function load() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY));
    if (r && r.v === 1) { const d = DEF(); return Object.assign(d, r, { names: Object.assign(d.names, r.names || {}), streak: Object.assign(d.streak, r.streak || {}), quiz: Object.assign(d.quiz, r.quiz || {}) }); }
  } catch (e) { /* poškozená data – začneme načisto */ }
  return DEF();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Nepodařilo se uložit – v telefonu došlo místo.'); } }

// ---------- Pomůcky ----------
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dstr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayBefore = s => { const [y, m, d] = s.split('-').map(Number); return dstr(new Date(y, m - 1, d - 1)); };
const niceDate = ts => new Date(ts).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, one, few, many) => n === 1 ? one : (n >= 2 && n <= 4 ? few : many);

// ---------- Karty ----------
const SUIT_VARIANTS = {
  p: { pentakly: ['Pentakly', 'pentaklů'], mince: ['Mince', 'mincí'], disky: ['Disky', 'disků'] },
  w: { hole: ['Hole', 'holí'], hulky: ['Hůlky', 'hůlek'] },
};
const MAJOR_VARIANTS = {
  m01: ['Mág', 'Kouzelník'], m02: ['Velekněžka', 'Papežka'], m05: ['Velekněz', 'Hierofant', 'Papež'], m10: ['Kolo štěstí', 'Kolo osudu'],
  m12: ['Viselec', 'Oběšenec'], m14: ['Mírnost', 'Umírněnost', 'Střídmost'], m18: ['Měsíc', 'Luna'], m20: ['Soud', 'Poslední soud'],
};
const CARDS = [];
MAJOR_DATA.forEach((d, i) => CARDS.push({ id: 'm' + pad(i), major: true, num: i, cap: true, kw: d[0], up: d[1], rv: d[2], sym: d[3] }));
SUITS.forEach(su => MINOR_DATA[su.id].forEach((d, i) => CARDS.push({ id: su.id + pad(i + 1), suit: su.id, num: i + 1, cap: i === 0 || i >= 10, kw: d[0], up: d[1], rv: d[2], sym: d[3] })));
const BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
const suitOf = id => SUITS.find(s => s.id === id);
const suitName = id => (SUIT_VARIANTS[id] ? SUIT_VARIANTS[id][S.names[id]] || Object.values(SUIT_VARIANTS[id])[0] : [suitOf(id).name])[0];
const suitGen = id => SUIT_VARIANTS[id] ? (SUIT_VARIANTS[id][S.names[id]] || Object.values(SUIT_VARIANTS[id])[0])[1] : suitOf(id).gen;
function cardName(c) {
  if (c.major) { const v = MAJOR_VARIANTS[c.id]; return v ? v[S.names[c.id] || 0] || v[0] : MAJOR_NAMES[c.num]; }
  return RANKS[c.num - 1] + ' ' + suitGen(c.suit);
}
const groupOf = c => c.major ? 'major' : c.suit;
const groupCards = g => CARDS.filter(c => g === 'all' || groupOf(c) === g);
const groupLabel = g => g === 'all' ? 'Všechny' : g === 'major' ? 'Velká arkána' : suitName(g);
const GROUPS = ['all', 'major', 'w', 'c', 's', 'p'];
const box = id => (S.cards[id] || {}).box || 0;
const isKnown = id => box(id) >= 3;
const knownCount = g => groupCards(g || 'all').filter(c => isKnown(c.id)).length;

function cardEl(c, o = {}) {
  const nm = o.hide ? '?' : cardName(c);
  const cls = nm.length > 16 ? ' xs' : nm.length > 12 ? ' sm' : '';
  return `<div class="tc${o.rev ? ' rev' : ''}"><img src="img/${c.id}.webp" width="360" height="${c.cap ? 592 : 640}" alt="${o.hide ? 'Karta' : esc(nm)}"${o.eager ? '' : ' loading="lazy"'}>${c.cap ? `<div class="tc-cap${cls}">${esc(nm)}</div>` : ''}</div>`;
}

// ---------- Série dnů, odznaky, oslavy ----------
function markActive() {
  const t = dstr();
  if (S.streak.last === t) return;
  S.streak.cur = S.streak.last === dayBefore(t) ? S.streak.cur + 1 : 1;
  S.streak.best = Math.max(S.streak.best, S.streak.cur);
  S.streak.last = t;
}
const streakNow = () => (S.streak.last === dstr() || S.streak.last === dayBefore(dstr())) ? S.streak.cur : 0;

const BADGES = [
  ['day1', '🌙', 'První karta dne', () => S.dailyLog.length >= 1],
  ['s3', '🔥', '3 dny v řadě', () => S.streak.best >= 3],
  ['s7', '🌟', 'Týden v řadě', () => S.streak.best >= 7],
  ['s30', '👑', '30 dní v řadě', () => S.streak.best >= 30],
  ['l1', '📖', 'První lekce', () => Object.keys(S.lessons).length >= 1],
  ['lall', '🎓', 'Všechny lekce', () => LESSONS.every(l => S.lessons[l.id])],
  ['q1', '🎯', 'První kvíz', () => S.quiz.rounds >= 1],
  ['qp', '💎', 'Kvíz bez chyby', () => S.quiz.perfect >= 1],
  ['q100', '💯', '100 správných odpovědí', () => S.quiz.correct >= 100],
  ['k10', '🌱', 'Umím 10 karet', () => knownCount() >= 10],
  ['ksuit', '🏅', 'Celá jedna barva', () => SUITS.some(s => knownCount(s.id) === 14)],
  ['kmaj', '🗝️', 'Velká arkána v malíčku', () => knownCount('major') === 22],
  ['kall', '🏆', 'Umím všech 78 karet', () => knownCount() === 78],
  ['r1', '🔮', 'První výklad v deníku', () => S.journal.length >= 1],
  ['r10', '📔', '10 výkladů v deníku', () => S.journal.length >= 10],
  ['vall', '👀', 'Prohlédla jsem všechny karty', () => Object.keys(S.viewed).length >= 78],
];
const partyQueue = [];
function checkBadges() {
  for (const [id, e, name, test] of BADGES) {
    if (!S.badges[id] && test()) { S.badges[id] = dstr(); partyQueue.push({ e, title: 'Nový odznak!', text: name }); }
  }
  save();
  nextParty();
}
function nextParty() {
  if ($('.party') || !partyQueue.length) return;
  const p = partyQueue.shift();
  const el = document.createElement('div');
  el.className = 'party';
  el.innerHTML = `<div class="box" role="dialog" aria-label="${esc(p.title)}"><div class="big">${p.e}</div><h2 style="margin:8px 0 4px">${esc(p.title)}</h2><p>${esc(p.text)}</p><div class="gap"></div><button class="btn gold block" data-a="partyOk">Paráda!</button></div>`;
  document.body.appendChild(el);
  confetti();
}
function confetti() {
  const em = ['✨', '⭐', '🌙', '💜', '🔮', '🌟', '💛'];
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span');
    s.className = 'conf'; s.textContent = em[rnd(em.length)];
    s.style.left = rnd(100) + 'vw'; s.style.fontSize = (14 + rnd(20)) + 'px';
    s.style.animationDuration = (2 + Math.random() * 2.2) + 's'; s.style.animationDelay = (Math.random() * .8) + 's';
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 5500);
  }
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- Listy (obrazovky přes celou plochu) ----------
const sheets = [];
function openSheet(title, html, onClose) {
  const el = document.createElement('div');
  el.className = 'sheet';
  el.innerHTML = `<div class="sheet-h"><button data-a="back" aria-label="Zpět">←</button><h2>${esc(title)}</h2></div><div class="sheet-b"><div class="in">${html}</div></div>`;
  document.body.appendChild(el);
  sheets.push({ el, onClose });
  history.pushState({ sheet: sheets.length }, '');
  return el;
}
const topSheet = () => sheets.length ? sheets[sheets.length - 1].el : null;
function setSheet(html, title) { const el = topSheet(); if (!el) return; $('.in', el).innerHTML = html; if (title) $('h2', el).textContent = title; $('.sheet-b', el).scrollTop = 0; }
function closeSheet() { if (sheets.length) history.back(); }
window.addEventListener('popstate', () => {
  const s = sheets.pop();
  if (s) { s.el.remove(); if (s.onClose) s.onClose(); }
  if (!sheets.length) render();
});

// ---------- Hlavní obrazovky ----------
let tab = 'home';
let cardFilter = 'all', cardSearch = '';
function render() {
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
  $('#view').innerHTML = ({ home: vHome, cards: vCards, learn: vLearn, read: vRead, me: vMe })[tab]();
}

function vHome() {
  const t = dstr(), d = S.daily && S.daily.date === t ? S.daily : null;
  const st = streakNow(), known = knownCount();
  const nextL = LESSONS.find(l => !S.lessons[l.id]);
  const h = new Date().getHours();
  const hello = h < 10 ? 'Dobré ráno' : h < 18 ? 'Krásný den' : 'Dobrý večer';
  let daily;
  if (d && d.open) {
    const c = BY_ID[d.id];
    daily = `<div class="row" style="align-items:flex-start;gap:14px">
        <button data-a="card" data-id="${c.id}" style="width:40%;flex:none" aria-label="Zobrazit kartu ${esc(cardName(c))}">${cardEl(c, { rev: d.rev, eager: true })}</button>
        <div class="grow"><h3>${esc(cardName(c))}${d.rev ? ' <span class="tag">obrácená</span>' : ''}</h3>
        <p class="small">${c.kw.split(', ').slice(0, 3).map(k => `<span class="kw">${esc(k)}</span>`).join('')}</p>
        <p class="small">${esc(d.rev ? c.rv : c.up)}</p></div></div>
      <div class="gap"></div>
      <div class="row wrap"><button class="btn sm ghost grow" data-a="card" data-id="${c.id}">Celá karta</button><button class="btn sm grow" data-a="dailyNote">Zapsat do deníku</button></div>
      <p class="small muted center" style="margin-top:10px">Večer si vzpomeň, kde se karta během dne objevila.</p>`;
  } else {
    daily = `<div style="width:46%;margin:6px auto 12px"><button class="flip" id="dailyFlip" data-a="daily" style="width:100%;display:block" aria-label="Otočit kartu dne">
        <div class="flip-in"><div class="b"><img src="img/back.webp" alt="Rub karty"></div><div class="f" id="dailyFront"></div></div></button></div>
      <p class="center">Klepni na kartu a otoč si ji ✨</p>`;
  }
  return `
    <div class="row"><div class="grow"><p class="muted small" style="margin:0">${hello} ✨</p><h1>Tarot</h1></div>
      <div class="panel" style="margin:0;padding:8px 14px;border-radius:999px" title="Série dnů"><b style="color:var(--gold)">🔥 ${st}</b> <span class="small muted">${plural(st, 'den', 'dny', 'dní')}</span></div></div>
    <section class="panel glow"><h2>🌙 Karta dne</h2><div class="gap"></div>${daily}</section>
    <section class="panel"><div class="row" style="gap:16px">
        <div class="ring" style="--p:${Math.round(known / 78 * 100)}"><b>${known}</b><span>ze 78 karet</span></div>
        <div class="grow"><h3>Karty, které už umím</h3><p class="small muted">Kartu „umíš“, když ji v kvízu třikrát po sobě poznáš.</p></div></div>
      <div class="gap"></div>
      ${nextL ? `<button class="btn block" data-a="lesson" data-id="${nextL.id}">📖 Pokračovat v učení</button><div style="height:10px"></div>` : ''}
      <button class="btn gold block" data-a="quizStart" data-mode="mix">🎯 Rychlý kvíz</button>
      ${nextL ? `<p class="small muted" style="margin-top:10px">Další lekce: ${esc(nextL.title)}</p>` : `<p class="small muted" style="margin-top:10px">Všechny lekce máš hotové. Teď už jen procvičovat a vykládat! 🎓</p>`}
    </section>
    <section class="panel"><h3>🔮 Chceš se na něco zeptat?</h3><p class="small muted">Vylož si jednu kartu, tři karty nebo i větší rozložení a zapiš si, co tě napadlo.</p><div class="gap"></div>
      <button class="btn ghost block" data-a="readNew">Nový výklad</button></section>`;
}

function vCards() {
  const q = cardSearch.trim().toLowerCase();
  const list = groupCards(cardFilter).filter(c => !q || (cardName(c) + ' ' + c.kw).toLowerCase().includes(q));
  return `<h1>Karty</h1><p class="muted small">Všech 78 karet. Klepni na kartu a přečti si o ní víc.</p>
    <input type="search" id="search" placeholder="Hledat kartu nebo slovo (třeba láska)" value="${esc(cardSearch)}" aria-label="Hledat kartu" style="margin:10px 0">
    <div class="chips">${GROUPS.map(g => `<button class="chip${cardFilter === g ? ' on' : ''}" data-a="filter" data-g="${g}">${esc(groupLabel(g))}</button>`).join('')}</div>
    ${cardFilter !== 'all' && cardFilter !== 'major' ? `<p class="small" style="margin:0 0 10px">${suitOf(cardFilter).emoji} <b>${esc(suitName(cardFilter))}</b> – živel ${suitOf(cardFilter).element}: ${suitOf(cardFilter).theme}.</p>` : ''}
    ${cardFilter === 'major' ? `<p class="small" style="margin:0 0 10px">🌟 <b>Velká arkána</b> – 22 karet o velkých životních tématech.</p>` : ''}
    <div class="grid" id="cardGrid">${gridItems(list, 'card')}</div>
    ${list.length ? '' : '<p class="center muted">Nic jsem nenašla. Zkus jiné slovo.</p>'}
    <p class="small muted center" style="margin-top:18px"><span class="dot k" style="position:static;display:inline-flex">✓</span> umím &nbsp; <span class="dot l" style="position:static;display:inline-flex">•</span> učím se</p>`;
}
function gridItems(list, act) {
  return list.map(c => {
    const st = S.cards[c.id];
    return `<button class="gitem" data-a="${act}" data-id="${c.id}">${st ? `<span class="dot ${isKnown(c.id) ? 'k' : 'l'}">${isKnown(c.id) ? '✓' : '•'}</span>` : ''}${cardEl(c)}<span class="nm">${esc(cardName(c))}</span></button>`;
  }).join('');
}

function vLearn() {
  const done = LESSONS.filter(l => S.lessons[l.id]).length;
  const hard = hardCards().length;
  return `<h1>Učení</h1>
    <section class="panel"><div class="row"><h3 class="grow">📖 Lekce</h3><span class="small muted">${done} z ${LESSONS.length}</span></div>
      <div class="bar" style="margin:10px 0 4px"><i style="width:${done / LESSONS.length * 100}%"></i></div>
      ${LESSONS.map((l, i) => `<button class="lesson${S.lessons[l.id] ? ' done' : ''}" data-a="lesson" data-id="${l.id}"><span class="e">${l.emoji}</span><span class="grow"><span class="small muted">Lekce ${i + 1}</span><br><b>${esc(l.title)}</b></span>${S.lessons[l.id] ? '<span class="ok" aria-label="hotovo">✓</span>' : '<span class="muted">›</span>'}</button>`).join('')}
    </section>
    <section class="panel"><h3>🎯 Procvičování</h3><p class="small muted">Deset otázek. Karty, které ti nejdou, se budou vracet častěji.</p>
      <label class="f" for="qscope">Které karty chceš procvičit?</label>
      <select id="qscope">${GROUPS.map(g => `<option value="${g}"${quizScope === g ? ' selected' : ''}>${esc(groupLabel(g))} (${groupCards(g).length})</option>`).join('')}</select>
      <div class="gap"></div>
      <button class="btn block" data-a="quizStart" data-mode="img">🖼️ Poznej kartu podle obrázku</button><div style="height:10px"></div>
      <button class="btn block" data-a="quizStart" data-mode="mean">💬 Vyber správný význam</button><div style="height:10px"></div>
      <button class="btn gold block" data-a="quizStart" data-mode="mix">🎲 Všechno dohromady</button><div style="height:10px"></div>
      <button class="btn ghost block" data-a="quizStart" data-mode="hard"${hard < 4 ? ' disabled' : ''}>🔁 Karty, které mi nejdou (${hard})</button>
      ${hard < 4 ? '<p class="small muted center" style="margin-top:8px">Objeví se tu karty, ve kterých v kvízu chybuješ.</p>' : ''}
    </section>`;
}

function vRead() {
  return `<h1>Výklad</h1>
    <section class="panel glow"><h3>🔮 Nový výklad</h3><p class="small muted">Od jedné karty až po keltský kříž nebo výklad na celý rok. Aplikace zamíchá za tebe, nebo zadáš karty, které sis vytáhla ze své sady.</p><div class="gap"></div>
      <button class="btn block" data-a="readNew">Začít výklad</button></section>
    <h2 style="margin-top:22px">📔 Deník výkladů</h2>
    ${S.journal.length ? S.journal.map(j => `<button class="jentry" data-a="jopen" data-id="${j.id}">
        <span class="thumbs${j.cards.length > 10 ? ' many lots' : j.cards.length > 3 ? ' many' : ''}"${j.cards.length > 5 && j.cards.length <= 10 ? ` style="grid-template-columns:repeat(${Math.ceil(j.cards.length / 2)},22px)"` : ''}>${j.cards.map(k => cardEl(BY_ID[k.id], { rev: k.rev })).join('')}</span>
        <span class="grow"><span class="small muted">${niceDate(j.ts)} · ${esc(spreadName(j.spread, j))}${j.who ? ' · pro: ' + esc(j.who) : ''}</span><br><b>${esc(j.question || 'Bez otázky')}</b>
        ${j.notes ? `<br><span class="small muted">${esc(j.notes.slice(0, 70))}${j.notes.length > 70 ? '…' : ''}</span>` : ''}</span></button>`).join('')
      : '<div class="panel center"><p style="font-size:2rem;margin:0">📔</p><p class="muted">Deník je zatím prázdný. Po prvním výkladu si sem uložíš otázku, karty i své poznámky.</p></div>'}`;
}

function vMe() {
  const earned = BADGES.filter(b => S.badges[b[0]]).length;
  const sel = (key, opts) => `<select data-name="${key}">${opts.map(([v, l]) => `<option value="${v}"${String(S.names[key]) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<h1>Můj postup</h1>
    <section class="panel"><div class="stats">
      <div class="stat"><b>🔥 ${streakNow()}</b><span class="small muted">dní v řadě</span></div>
      <div class="stat"><b>${S.streak.best}</b><span class="small muted">nejdelší série</span></div>
      <div class="stat"><b>${knownCount()}/78</b><span class="small muted">karet umím</span></div>
      <div class="stat"><b>${S.quiz.correct}</b><span class="small muted">správných odpovědí</span></div>
      <div class="stat"><b>${LESSONS.filter(l => S.lessons[l.id]).length}/${LESSONS.length}</b><span class="small muted">lekcí hotovo</span></div>
      <div class="stat"><b>${S.journal.length}</b><span class="small muted">výkladů v deníku</span></div>
    </div></section>
    <section class="panel"><h3>Kolik karet už umím</h3>
      ${GROUPS.slice(1).map(g => { const n = knownCount(g), all = groupCards(g).length; return `<div class="row small" style="margin-top:12px"><span class="grow">${esc(groupLabel(g))}</span><span class="muted">${n} z ${all}</span></div><div class="bar"><i style="width:${n / all * 100}%"></i></div>`; }).join('')}
    </section>
    <section class="panel"><div class="row"><h3 class="grow">Odznaky</h3><span class="small muted">${earned} z ${BADGES.length}</span></div><div class="gap"></div>
      <div class="badges">${BADGES.map(b => `<div class="badge ${S.badges[b[0]] ? 'on' : 'off'}"><span class="e">${b[1]}</span>${esc(b[2])}</div>`).join('')}</div></section>
    <section class="panel">${birthHTML()}</section>
    <section class="panel"><h3>Nastavení</h3>
      <button class="switch${S.rev ? ' on' : ''}" data-a="toggleRev" role="switch" aria-checked="${S.rev}"><i></i><span><b>Obrácené karty</b><br><span class="small muted">Karta dne a výklady mohou vyjít i vzhůru nohama.</span></span></button>
      <p style="margin-top:14px"><b>Názvy karet podle mé sady</b><br><span class="small muted">Jmenují se karty ve tvé sadě jinak? Vyber si svoje názvy.</span></p>
      <label class="f">Barva země</label>${sel('p', [['pentakly', 'Pentakly'], ['mince', 'Mince'], ['disky', 'Disky']])}
      <label class="f">Barva ohně</label>${sel('w', [['hole', 'Hole'], ['hulky', 'Hůlky']])}
      ${Object.entries(MAJOR_VARIANTS).map(([id, v]) => `<label class="f">Karta ${ROMAN[+id.slice(1)]}</label>${sel(id, v.map((n, i) => [i, n]))}`).join('')}
    </section>
    ${aiSettingsHTML()}
    <section class="panel"><h3>Záloha</h3><p class="small muted">Tvoje data jsou uložená jen v tomto telefonu. Zálohu si ulož třeba před výměnou telefonu.</p>
      <div class="row wrap"><button class="btn sm ghost grow" data-a="export">⬇️ Uložit zálohu</button><button class="btn sm ghost grow" data-a="import">⬆️ Obnovit ze zálohy</button></div>
      <div class="gap"></div><button class="btn sm danger block" data-a="wipe">Smazat všechna moje data</button></section>
    <section class="panel"><h3>O aplikaci</h3>
      <p class="small">Tarot – učební aplikace. Nic se nikam neodesílá: postup, deník i poznámky zůstávají jen v tomto zařízení. Aplikace funguje i bez internetu.</p>
      <p class="small"><b>Obrázky karet</b><br>Sada Rider-Waite-Smith, kterou roku 1909 nakreslila Pamela Colman Smith (1878–1951) podle zadání A. E. Waita. Jde o volné dílo. Skeny původního vydání pocházejí z Wikimedia Commons (kategorie „Rider-Waite-Smith tarot deck (Geldard)“, označení Public domain) a byly převzaty z projektu <b>mixvlad/TarotCards</b> na GitHubu (licence MIT). Rub karet je vzor „Roses and Lilies“ z roku 1909, rovněž z Wikimedia Commons. Obrázky jsou oříznuté a zmenšené, anglické popisky nahrazují české názvy.</p>
      <p class="small"><b>Významy karet</b><br>Všechny české texty jsou napsané nově pro tuto aplikaci. Pro kontrolu klíčových slov posloužil volný přehled významů z projektu <b>dariusk/corpora</b> na GitHubu (licence CC0).</p>
      <p class="small muted">Tarot je pomůcka k zamyšlení a zábavě. Nenahrazuje radu lékaře, právníka ani finančního poradce.</p></section>`;
}

// ---------- Detail karty ----------
function cardDetail(id, rev) {
  const c = BY_ID[id];
  if (!S.viewed[id]) { S.viewed[id] = 1; save(); }
  const i = CARDS.indexOf(c), prev = CARDS[(i + 77) % 78], next = CARDS[(i + 1) % 78];
  const su = c.major ? null : suitOf(c.suit), b = box(id), st = S.cards[id];
  const place = c.major
    ? `<p class="small">🌟 <b>Velká arkána</b>, karta číslo ${ROMAN[c.num]}. Mluví o velkém životním tématu.</p>`
    : `<p class="small">${su.emoji} <b>${esc(suitName(c.suit))}</b> – živel ${su.element}: ${su.theme}.</p>
       <p class="small">${c.num <= 10 ? '🔢' : '👑'} <b>${esc(RANKS[c.num - 1])}</b> – ${NUMBER_MEANING[c.num - 1]}.</p>`;
  return `<div style="width:64%;margin:0 auto" id="bigCard">${cardEl(c, { rev, eager: true })}</div>
    <div class="center" style="margin:14px 0 4px"><h1>${esc(cardName(c))}</h1></div>
    <div class="center"><button class="btn sm ghost" data-a="spin">🔄 Otočit kartu</button></div>
    <div class="panel"><h3>Klíčová slova</h3><p>${c.kw.split(', ').map(k => `<span class="kw">${esc(k)}</span>`).join('')}</p></div>
    <div class="panel"><h3>⬆️ Vzpřímená karta</h3><p>${esc(c.up)}</p></div>
    <div class="panel"><h3>⬇️ Obrácená karta</h3><p>${esc(c.rv)}</p></div>
    <div class="panel"><h3>🔍 Co je na obrázku</h3><p>${esc(c.sym)}</p></div>
    <div class="panel"><h3>Kam karta patří</h3>${place}</div>
    <div class="panel"><h3>Jak ji umím</h3><p style="font-size:1.4rem;letter-spacing:4px;margin:6px 0">${'★'.repeat(Math.min(b, 3))}<span style="opacity:.25">${'★'.repeat(3 - Math.min(b, 3))}</span></p>
      <p class="small muted">${!st ? 'Tuhle kartu jsi v kvízu ještě neměla.' : isKnown(id) ? 'Tuhle kartu už umíš. 🎉' : 'Ještě ji procvičuj – tři správné odpovědi po sobě a je tvoje.'}</p></div>
    <div class="row"><button class="btn sm ghost grow" data-a="cardGo" data-id="${prev.id}">← ${esc(cardName(prev))}</button><button class="btn sm ghost grow" data-a="cardGo" data-id="${next.id}">${esc(cardName(next))} →</button></div>`;
}

// ---------- Lekce ----------
let L = null;
function lessonHTML() {
  const l = L.lesson, n = LESSONS.indexOf(l);
  const allOk = L.solved.every(Boolean);
  return `<p class="center" style="font-size:3rem;margin:0">${l.emoji}</p><h1 class="center">${esc(l.title)}</h1><p class="center muted">${esc(l.intro)}</p>
    ${l.parts.map(p => `<div class="panel"><h3>${esc(p.h)}</h3><p>${p.t}</p>${p.c ? `<div class="cardrow">${p.c.map(id => `<button data-a="card" data-id="${id}" aria-label="${esc(cardName(BY_ID[id]))}">${cardEl(BY_ID[id])}</button>`).join('')}</div><p class="small muted center">Klepnutím si kartu prohlédneš.</p>` : ''}</div>`).join('')}
    <h2 style="margin-top:24px">✏️ Malý test</h2><p class="small muted">Když se spleteš, zkus to znovu.</p>
    ${l.quiz.map((q, qi) => `<div class="panel"><p><b>${qi + 1}. ${esc(q.q)}</b></p>${q.o.map((o, oi) => `<button class="opt${L.solved[qi] && oi === q.a ? ' good' : ''}${L.wrong[qi + '-' + oi] ? ' bad' : ''}" data-a="lq" data-q="${qi}" data-o="${oi}">${esc(o)}</button>`).join('')}</div>`).join('')}
    ${allOk ? `<div class="panel glow center"><p style="font-size:2.4rem;margin:0">🎉</p><h3>Lekce ${n + 1} je hotová!</h3><div class="gap"></div>
      ${LESSONS[n + 1] ? `<button class="btn block" data-a="lessonNext" data-id="${LESSONS[n + 1].id}">Další lekce →</button><div style="height:10px"></div>` : ''}
      <button class="btn ghost block" data-a="back">Zpět na přehled</button></div>` : ''}`;
}
function startLesson(id, replace) {
  const lesson = LESSONS.find(l => l.id === id);
  L = { lesson, solved: lesson.quiz.map(() => false), wrong: {} };
  const title = 'Lekce ' + (LESSONS.indexOf(lesson) + 1);
  if (replace) setSheet(lessonHTML(), title); else openSheet(title, lessonHTML());
}

// ---------- Kvíz ----------
let quizScope = 'all';
let Q = null;
const hardCards = () => CARDS.filter(c => { const s = S.cards[c.id]; return s && s.bad > 0 && s.box < 3; });
function weight(c) { const s = S.cards[c.id]; return s ? 1 + (5 - s.box) * 1.2 + Math.max(0, s.bad - s.ok) * 1.5 : 3.5; }
function pickWeighted(pool, n) {
  const items = pool.map(c => ({ c, w: weight(c) })), out = [];
  while (out.length < n && items.length) {
    let t = Math.random() * items.reduce((a, b) => a + b.w, 0), i = 0;
    for (; i < items.length - 1; i++) { t -= items[i].w; if (t <= 0) break; }
    out.push(items.splice(i, 1)[0].c);
  }
  return out;
}
function distractors(c) {
  const same = shuffle(CARDS.filter(x => x !== c && groupOf(x) === groupOf(c))).slice(0, 2);
  const other = shuffle(CARDS.filter(x => x !== c && !same.includes(x))).slice(0, 1);
  return same.concat(other);
}
function startQuiz(mode) {
  const pool = mode === 'hard' ? hardCards() : groupCards(quizScope);
  if (pool.length < 4) { toast('Na tohle procvičování zatím nemáš dost karet.'); return; }
  const cards = shuffle(pickWeighted(pool, Math.min(10, pool.length)));
  const types = mode === 'img' ? ['img'] : mode === 'mean' ? ['mean'] : ['img', 'mean', 'find'];
  Q = { i: 0, score: 0, miss: [], answered: null,
    qs: cards.map(c => ({ c, type: types[rnd(types.length)], opts: shuffle([c].concat(distractors(c))) })) };
  openSheet('Kvíz', quizHTML(), () => { Q = null; });
}
function quizHTML() {
  if (Q.i >= Q.qs.length) return quizEndHTML();
  const q = Q.qs[Q.i], c = q.c, a = Q.answered;
  const mark = o => a == null ? '' : o === c ? ' good' : (a === o ? ' bad' : '');
  let body;
  if (q.type === 'img') {
    body = `<h2 class="center">Která je to karta?</h2><div class="qcard">${cardEl(c, { hide: a == null, eager: true })}</div>
      ${q.opts.map(o => `<button class="opt${mark(o)}" data-a="qa" data-id="${o.id}">${esc(cardName(o))}</button>`).join('')}`;
  } else if (q.type === 'mean') {
    body = `<h2 class="center">Co znamená ${esc(cardName(c))}?</h2><div class="qcard" style="max-width:44%">${cardEl(c, { eager: true })}</div>
      ${q.opts.map(o => `<button class="opt${mark(o)}" data-a="qa" data-id="${o.id}">${esc(o.kw)}</button>`).join('')}`;
  } else {
    body = `<h2 class="center">Která karta znamená…</h2><p class="center">${c.kw.split(', ').map(k => `<span class="kw">${esc(k)}</span>`).join('')}</p>
      <div class="optgrid">${q.opts.map(o => `<button class="opt${mark(o)}" data-a="qa" data-id="${o.id}">${cardEl(o, { eager: true })}${esc(cardName(o))}</button>`).join('')}</div>`;
  }
  const fb = a == null ? '' : `<div class="fb ${a === c ? 'good' : 'bad'}"><b>${a === c ? ['Správně! ✨', 'Výborně! 🌟', 'Přesně tak! 💜'][rnd(3)] : 'Tentokrát ne. Správně je ' + esc(cardName(c)) + '.'}</b><p class="small" style="margin-bottom:0">${esc(c.up)}</p></div>
      <button class="btn block" data-a="qnext">${Q.i + 1 < Q.qs.length ? 'Další otázka →' : 'Zobrazit výsledek'}</button>`;
  return `<div class="row small muted"><span class="grow">Otázka ${Q.i + 1} z ${Q.qs.length}</span><span>✓ ${Q.score}</span></div>
    <div class="bar" style="margin:6px 0 16px"><i style="width:${(Q.i + (a != null ? 1 : 0)) / Q.qs.length * 100}%"></i></div>${body}${fb}`;
}
function quizAnswer(id) {
  if (!Q || Q.answered != null) return;
  const q = Q.qs[Q.i], c = q.c, picked = BY_ID[id], ok = picked === c;
  Q.answered = picked;
  const s = S.cards[c.id] || (S.cards[c.id] = { box: 0, ok: 0, bad: 0 });
  if (ok) { s.box = Math.min(5, s.box + 1); s.ok++; Q.score++; S.quiz.correct++; } else { s.box = Math.max(0, s.box - 2); s.bad++; Q.miss.push(c); }
  S.quiz.total++;
  save();
  const sb = $('.sheet-b', topSheet()), y = sb.scrollTop;
  $('.in', topSheet()).innerHTML = quizHTML();
  sb.scrollTop = y;
  const btn = $('[data-a="qnext"]', topSheet()); if (btn) btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function quizEndHTML() {
  const n = Q.qs.length, p = Q.score / n;
  const msg = p === 1 ? ['🏆', 'Bez jediné chyby!', 'Tohle byla jízda. Karty tě poslouchají.'] : p >= .8 ? ['🌟', 'Skvělá práce!', 'Většinu karet už máš v malíčku.'] : p >= .5 ? ['💜', 'Dobře to jde!', 'Každé kolo je znát. Zkus to ještě jednou.'] : ['🌱', 'Každý začátek je těžký', 'Nevadí – karty, které ti nešly, se vrátí a příště to půjde líp.'];
  return `<div class="center"><p style="font-size:4rem;margin:0">${msg[0]}</p><h1>${msg[1]}</h1><p style="font-size:1.3rem"><b style="color:var(--gold)">${Q.score} z ${n}</b> správně</p><p class="muted">${msg[2]}</p></div>
    ${Q.miss.length ? `<div class="panel"><h3>Tyhle karty si ještě zopakuj</h3><div class="gap"></div><div class="grid">${gridItems(Q.miss, 'card')}</div></div>` : ''}
    <button class="btn block" data-a="quizAgain">Ještě jedno kolo</button><div style="height:10px"></div><button class="btn ghost block" data-a="back">Hotovo</button>`;
}
function quizFinish() {
  S.quiz.rounds++;
  if (Q.score === Q.qs.length) S.quiz.perfect++;
  markActive(); save();
  setSheet(quizHTML());
  if (Q.score / Q.qs.length >= .8) confetti();
  checkBadges();
}

// ---------- Výklad ----------
// Nové rozložení přidáš jen sem – zbytek aplikace (výběr, výklad, deník, záloha) si ho přečte sám.
//   name   – název,  emoji, level (náročnost) a desc – text ve výběru rozložení;  group – číslo skupiny ve výběru (SPREAD_GROUPS)
//   pos    – pozice v pořadí vykládání: [název, popis, krátký název do obrázku (nepovinný), barva značky (nepovinná)]
//   ask, hint – nápověda k otázce pro toto rozložení (nepovinné)
//   layout – rozmístění karet (nepovinné; bez něj leží karty v jedné řadě vedle sebe):
//            cols = počet sloupců, at = pro každou pozici [sloupec, řádek, přes kolik řádků (nepovinné)]
//            (čtvrté číslo = přes kolik sloupců je karta vystředěná), nebo { over: číslo pozice od nuly } = karta položená
//            napříč přes jinou kartu; nonum = pozice se nečíslují; max = největší šířka obrázku v bodech
//   guide  – návod, v jakém pořadí karty číst; {0}, {1}… se nahradí názvem karty na té pozici (počítá se od nuly),
//            {p0}, {p1}… názvem pozice
//   story  – kostra příběhu: [úvodní slovo, číslo pozice od nuly] (už se nezobrazuje – nahradil ji souhrn výkladu)
//   sum    – SOUHRN VÝKLADU: role pozic v pořadí, v jakém se o nich má mluvit. Položka = [role, číslo pozice od nuly, vlastní úvod věty (nepovinný)];
//            '|' = nový odstavec;  ['cmp', druh, pozice, pozice] = porovnání dvojice (druhy jsou v SUM_CMP);  ['areas', [pozice…]] = oblasti vedle sebe.
//            Role (SUM_ROLES): core jádro, past, now, future, self, other, around okolí, hidden skryté, hope, theme, feel pocit;
//            help opora, gift dar, done povedlo se, keep nést dál, goal přání, bond pouto, out výsledek (čekají příjemnou kartu);
//            block překážka, gap co rozděluje, release pustit, strict přísnost, challenge výzva (čekají těžkou kartu);
//            advice, step první krok, need, give, lesson, pack (dosadí se rada karty).
//            Celé rozložení jinak: [['one']], [['day']], [['yn']], [['week']], [['year']], [['ab']].
//            Rozložení bez pole sum dostane obecný souhrn: pozice po řadě a celkové vyznění.
//   sumEnd – závěrečná věta souhrnu (nepovinná)
//   hidden – nenabízí se ve výběru (karta dne);  lean – první karta ukáže příklon ano/ne;  months, days – viz výklad na rok a na týden
//   opts   – pojmenovatelné možnosti ({A}, {B} v názvech pozic a v návodu), groups – skupiny pozic k porovnání;
//   fit    – barva, která k pozici „patří“;  moon – ukáže nejbližší novoluní/úplněk;  bday, begin – drobné doplňky v nápovědě
//   work   – postřehy k barvám ve výkladu Práce a peníze;  elements – u čtyř živlů řekne, který živel vázne (obrácená karta)
//   travel – výklad na cestu: upozorní na karty cest a pohybu a na karty klidu
//   back   – ohlédnutí za měsícem: do záznamu se uloží měsíc, za kterým se ohlíží ({m} v návodu = jeho název)
//   home   – domov a rodina: upozorní na karty domova a pohody a na dvě dvorní karty (víc lidí ve hře)
//   selfcare – drobné postřehy ve výkladu Sebeláska (poháry u potřeby, meče u přísnosti, karty péče o sebe)
//   dream  – výklad ke snu: upozorní na karty snů a tušení (nebo hodně pohárů) a na meče (starosti)
// Klíč (one, ppf…) se ukládá do deníku – už použitý klíč nikdy neměň ani nemaž.
const SPREADS = {
  one: { group: 0, name: 'Jedna karta', emoji: '☝️', level: 'pro začátek', desc: 'Rychlá odpověď nebo rada. Ideální pro začátek.',
    sum: [['one']],
    pos: [['Odpověď', 'Co ti karta k otázce říká']] },
  yn: { group: 0, name: 'Ano–ne s radou', emoji: '⚖️', level: 'pro začátek', desc: 'Kam se odpověď kloní a co pro dobrý výsledek udělat.', lean: true,
    ask: 'Například: Mám přijmout tu nabídku?',
    hint: 'K tomuto rozložení se hodí otázka, na kterou jde odpovědět ano, nebo ne – třeba „Mám přijmout tu nabídku?“. Na zdraví, právo a peníze se ptej odborníků, ne karet.',
    pos: [['Odpověď', 'Kam se odpověď kloní'], ['Rada', 'Co pro dobrý výsledek udělat']],
    guide: [
      'První karta, {0}, ukazuje <b>příklon odpovědi</b> – najdeš ho v barevném rámečku nahoře i s vysvětlením.',
      'Druhá karta, {1}, je <b>rada</b>: co můžeš udělat, aby věc dopadla dobře. Když se odpověď kloní k „ne“, čti ji jako: co místo toho.',
      'Pozor: <b>tarot neodpovídá ano/ne s jistotou</b>. Je to jen příklon, kam věci teď míří – rozhodnutí je vždy na tobě.',
    ],
    sum: [['yn']],
    story: [['Odpověď', 0], ['rada', 1]] },
  ppf: { group: 0, name: 'Minulost – přítomnost – budoucnost', emoji: '⏳', level: 'pro začátek', desc: 'Jak se situace vyvíjí v čase.',
    pos: [['Minulost', 'Co k situaci vedlo'], ['Přítomnost', 'Kde stojíš teď'], ['Budoucnost', 'Kam věci míří']],
    sum: [['past', 0], ['now', 1], ['future', 2], ['cmp', 'trend', 0, 2]],
    story: [['Nejdřív', 0], ['teď', 1], ['potom', 2]] },
  sor: { group: 0, name: 'Situace – překážka – rada', emoji: '🧭', level: 'pro začátek', desc: 'Když potřebuješ poradit, co dělat.',
    pos: [['Situace', 'O co doopravdy jde'], ['Překážka', 'Co ti stojí v cestě'], ['Rada', 'Co s tím můžeš udělat']],
    sum: [['core', 0], ['block', 1], ['advice', 2]],
    story: [['Jde o', 0], ['v cestě stojí', 1], ['pomůže', 2]] },
  five: { group: 2, name: 'Pět karet (kříž)', emoji: '➕', level: 'mírně pokročilé', desc: 'Co ti pomáhá, co tě brzdí, rada a kam to míří. Když tři karty nestačí.',
    pos: [['Situace', 'O co doopravdy jde – střed celého výkladu'], ['Co pomáhá', 'O co se můžeš opřít, co hraje pro tebe', 'Pomáhá'], ['Co brzdí', 'Co tě zdržuje nebo ti stojí v cestě', 'Brzdí'], ['Rada', 'Co s tím můžeš udělat ty sama'], ['Kam to směřuje', 'Kam věci míří, když se radou budeš řídit', 'Směr']],
    layout: { cols: 3, at: [[2, 2], [1, 2], [3, 2], [2, 3], [2, 1]] },
    guide: [
      'Začni <b>uprostřed</b>: karta {0} říká, o co doopravdy jde. Všechno ostatní se točí kolem ní.',
      'Pak porovnej <b>dvojici po stranách</b>: vlevo ti pomáhá {1}, vpravo tě brzdí {2}. Která z nich působí silněji?',
      'Dole je <b>rada</b>: {3}. Čti ji jako odpověď na to, co tě brzdí – co s tím můžeš udělat.',
      'Nahoře je <b>směr</b>: {4}. Ukazuje, kam věci míří. Je to směr, ne rozsudek – kdyby se ti nelíbil, vrať se k radě.',
    ],
    sum: [['core', 0], ['help', 1], ['block', 2], ['cmp', 'helpblock', 1, 2], ['advice', 3], ['out', 4]],
    story: [['Jde o', 0], ['pomáhá', 1], ['brzdí', 2], ['rada', 3], ['míří to k', 4]] },
  rel: { group: 2, name: 'Vztahový výklad', emoji: '💞', level: 'mírně pokročilé', desc: 'Ty a ten druhý: co vás spojuje, co rozděluje a kam vztah míří. Pro partnera, rodinu i přátele.',
    pos: [
      ['Já ve vztahu', 'Jak se ve vztahu cítíš a co do něj přinášíš', 'Já'],
      ['Ten druhý', 'Jak se ve vztahu jeví ten druhý – partner, někdo z rodiny, kamarádka', 'Ten druhý'],
      ['Co nás spojuje', 'Na čem váš vztah stojí, co máte společné', 'Spojuje'],
      ['Co nás rozděluje', 'Kde si nerozumíte, co mezi vámi stojí', 'Rozděluje'],
      ['Rada pro mě', 'Co můžeš udělat ty sama – druhého změnit nejde', 'Rada'],
      ['Kam vztah směřuje', 'Kam to mezi vámi míří, když se radou budeš řídit', 'Směr'],
    ],
    layout: { cols: 3, at: [[1, 1], [3, 1], [2, 1], [2, 2], [1, 2], [3, 2]] },
    guide: [
      '<b>1. Vy dva (karty 1 a 2):</b> vlevo jsi ty – {0}, vpravo ten druhý – {1}. Polož je v duchu vedle sebe: hodí se k sobě, nebo každá mluví o něčem jiném? Karta 2 neříká, jaký ten druhý „je“ – ukazuje, jak ho ve vztahu vnímáš.',
      '<b>2. Mezi vámi (karty 3 a 4):</b> uprostřed nahoře je, co vás spojuje – {2}, pod tím, co vás rozděluje – {3}. Která z těch dvou je teď silnější?',
      '<b>3. Rada (karta 5):</b> {4}. Je jen pro tebe – čti ji jako odpověď na to, co vás rozděluje.',
      '<b>4. Směr (karta 6):</b> {5}. Ukazuje, kam vztah míří. Je to směr, ne rozsudek – a záleží na vás obou.',
    ],
    sum: [['self', 0, 'Ty do vztahu vnášíš tohle'], ['other', 1], ['cmp', 'selfother', 0, 1], '|', ['bond', 2], ['gap', 3], ['cmp', 'bondgap', 2, 3], '|', ['advice', 4, 'Rada jen pro tebe'], ['out', 5, 'Vztah zatím směřuje k tomuhle']],
    story: [['Já', 0], ['ten druhý', 1], ['spojuje nás', 2], ['rozděluje nás', 3], ['rada', 4], ['míří to k', 5]] },
  home: { group: 2, name: 'Domov a rodina', emoji: '🏡', level: 'mírně pokročilé', home: true, desc: 'Jak se vám doma žije: jaká je u vás nálada, co vás drží pohromadě, co visí ve vzduchu a co vám udělá dobře. Pro každou domácnost – i když bydlíš sama.',
    ask: 'Například: Jak se nám doma daří?',
    hint: 'Zeptej se na domov jako celek – třeba „Jak se nám doma daří?“ nebo „Jak zlepšit náladu u nás doma?“. Rodinou tu jsou všichni, s kým sdílíš domov nebo život: partner, děti, rodiče, spolubydlící – a když bydlíš sama, je to tvůj domov a tví nejbližší. Když je doma dlouho zle nebo se tam necítíš v bezpečí, řekni si o pomoc – třeba v rodinné poradně nebo na lince důvěry. Karty na to nestačí a není to žádná ostuda.',
    pos: [
      ['Jaká je u nás nálada', 'Jak se u vás doma teď žije – co je cítit, když přijdeš domů', 'Nálada'],
      ['Co nás drží pohromadě', 'Na čem váš domov stojí, o co se můžete opřít', 'Drží nás'],
      ['Co visí ve vzduchu', 'Co se doma neříká nahlas – napětí, starost nebo nevyslovené přání', 'Ve vzduchu'],
      ['Co potřebuje rodina ode mě', 'Čím můžeš domovu přispět právě ty', 'Ode mě'],
      ['Co potřebuju já od rodiny', 'Co ti doma chybí a o co si můžeš říct', 'Pro mě'],
      ['Co nám udělá dobře', 'Rada: jeden společný krok, který doma pomůže', 'Rada'],
    ],
    layout: { cols: 3, at: [[2, 1], [1, 2], [3, 2], [1, 3], [3, 3], [2, 3]] },
    guide: [
      'Karty stojí jako <b>domek</b>: nahoře střecha, pod ní dvě patra a dole uprostřed dveře.',
      '<b>1. Střecha (karta 1):</b> jaká je u vás doma nálada – {0}. Všechno ostatní čti pod touhle střechou.',
      '<b>2. Horní patro (karty 2 a 3):</b> vlevo je, co vás drží pohromadě – {1}. Vpravo je, co visí ve vzduchu – {2}. Čti je spolu: o to první se můžete opřít, až se to druhé otevře.',
      '<b>3. Dolní patro (karty 4 a 5):</b> co potřebuje rodina od tebe – {3} – a co potřebuješ ty od rodiny – {4}. Je to v rovnováze, nebo jedna strana jen dává?',
      '<b>4. Dveře (karta 6):</b> rada, co vám doma udělá dobře – {5}. Vyber si z ní jeden malý krok na tento týden.',
      'Pamatuj: karty ukazují, <b>jak domov vidíš ty</b> – ne co si myslí ostatní. A změnit můžeš jen svůj díl; i ten ale doma hodně udělá.',
    ],
    sum: [['core', 0, 'Doma je teď cítit tohle'], ['bond', 1, 'Pohromadě vás drží tohle'], ['gap', 2, 'Ve vzduchu visí tohle'], ['cmp', 'bondgap', 1, 2], '|', ['give', 3, 'Rodina od tebe potřebuje tohle'], ['need', 4, 'Ty od rodiny potřebuješ tohle'], ['cmp', 'giveneed', 3, 4], ['advice', 5, 'Dobře vám udělá jeden společný krok']],
    sumEnd: 'Je to pohled z tvého místa – změnit můžeš jen svůj díl, ale i ten doma hodně udělá.',
    story: [['Doma je', 0], ['drží nás', 1], ['ve vzduchu visí', 2], ['rodina potřebuje', 3], ['já potřebuju', 4], ['pomůže', 5]] },
  shoe: { group: 4, name: 'Podkova', emoji: '🧲', level: 'mírně pokročilé', desc: 'Sedm karet v oblouku: příběh od minulosti k výsledku, s překážkou i radou.',
    pos: [
      ['Minulost', 'Co k dnešní situaci vedlo'],
      ['Přítomnost', 'Kde právě teď stojíš', 'Dnes'],
      ['Skryté vlivy', 'Co působí v pozadí a zatím to nevidíš', 'Skryté'],
      ['Překážka', 'Co ti stojí v cestě', 'Překážka'],
      ['Okolí', 'Lidé kolem tebe a jak na věc působí'],
      ['Rada', 'Co s tím můžeš udělat'],
      ['Výsledek', 'Kam to nejspíš dojde, pokud půjdeš dál stejně'],
    ],
    layout: { cols: 5, at: [[1, 1, 2], [1, 3, 2], [2, 4, 2], [3, 5, 2], [4, 4, 2], [5, 3, 2], [5, 1, 2]] },
    guide: [
      '<b>1. Po oblouku jako příběh:</b> začni vlevo nahoře a jdi podle čísel dolů a zase nahoru – od minulosti ({0}) přes přítomnost ({1}) až k výsledku ({6}).',
      '<b>2. Překážka a rada (karty 4 a 6):</b> dole uprostřed stojí překážka – {3}. Rada – {5} – je odpověď přímo na ni.',
      '<b>3. Skryté vlivy a okolí (karty 3 a 5):</b> {2} působí v pozadí, {4} ukazuje lidi kolem. Táhnou stejným směrem, nebo proti sobě?',
      '<b>4. Přítomnost a výsledek (karty 2 a 7):</b> navazuje {6} na {1} plynule, nebo je mezi nimi velký skok? Skok znamená, že se něco musí změnit – a co, to říká rada.',
    ],
    sum: [['past', 0], ['now', 1], ['hidden', 2], '|', ['block', 3], ['around', 4], ['advice', 5], '|', ['out', 6], ['cmp', 'nowout', 1, 6]],
    story: [['Bylo', 0], ['teď je', 1], ['v cestě stojí', 3], ['pomůže', 5], ['míří to k', 6]] },
  celtic: { group: 4, name: 'Keltský kříž', emoji: '🍀', level: 'pokročilejší', desc: 'Velký výklad, který se na jednu věc podívá ze všech stran. Nech si na něj klid a čas.',
    pos: [
      ['Jádro situace', 'O co teď doopravdy jde', 'Jádro'],
      ['Co ji kříží', 'Co se ti staví do cesty – nebo co tě nutí se pohnout', 'Kříží'],
      ['Kořeny', 'Z čeho situace vyrůstá, co je hluboko pod ní – často si to ani neuvědomuješ'],
      ['Nedávná minulost', 'Co se nedávno stalo a pomalu odchází', 'Minulost'],
      ['Cíl a možnosti', 'Co si přeješ, o co vědomě usiluješ, co nejlepšího z toho může být', 'Cíl'],
      ['Blízká budoucnost', 'Co přijde v nejbližších dnech a týdnech', 'Brzy'],
      ['Ty sama', 'Jak se k věci stavíš, jak se v ní cítíš a chováš'],
      ['Okolí', 'Lidé a prostředí kolem tebe a jak na situaci působí'],
      ['Naděje a obavy', 'V co doufáš a čeho se bojíš – často je to jedna a tatáž věc', 'Naděje, obavy'],
      ['Výsledek', 'Kam to všechno míří, pokud půjdeš dál stejným směrem'],
    ],
    layout: { cols: 4, at: [[2, 5, 4], { over: 0 }, [2, 9, 4], [1, 5, 4], [2, 1, 4], [3, 5, 4], [4, 10, 3], [4, 7, 3], [4, 4, 3], [4, 1, 3]] },
    guide: [
      'Nelekej se deseti karet – čti je <b>po malých skupinkách</b>, jednu po druhé.',
      '<b>1. Střed (karty 1 a 2):</b> {0} je jádro věci a napříč přes ni leží {1}. Řekni je jednou větou: „Jde o…, ale do cesty se staví…“',
      '<b>2. Odspodu nahoru (karty 3 a 5):</b> dole jsou kořeny – {2}, nahoře tvůj cíl – {4}. Táhnou stejným směrem, nebo se přetahují?',
      '<b>3. Zleva doprava (karty 4 → 1 → 6):</b> to je čas. {3} odchází, uprostřed je dnešek a přichází {5}.',
      '<b>4. Sloupec vpravo, odspodu nahoru (karty 7 až 10):</b> ty sama – {6}, tvoje okolí – {7}, naděje a obavy – {8} a nahoře výsledek – {9}.',
      '<b>5. Nakonec porovnej:</b> tvůj cíl ({4}) a výsledek ({9}) – míří to tam, kam chceš? Pokud ne, vrať se ke kartě 7 ({6}). To je místo, které máš ve svých rukou.',
    ],
    sum: [['core', 0], ['block', 1, 'Napříč přes to leží {k}'], '|', ['hidden', 2, 'Kořeny sahají sem'], ['past', 3, 'Nedávno odešlo nebo právě odchází tohle'], ['future', 5, 'V nejbližších týdnech přichází tohle'], '|', ['self', 6], ['around', 7], ['hope', 8], '|', ['goal', 4, 'Vědomě míříš sem'], ['out', 9], ['cmp', 'goalout', 4, 9]],
    story: [['Jde o', 0], ['kříží to', 1], ['já v tom', 6], ['míří to k', 9]] },
  week: { group: 1, name: 'Výklad na týden', emoji: '🗓️', level: 'mírně pokročilé', desc: 'Jedna karta na každý z příštích sedmi dnů. Začíná dneškem.',
    sum: [['week']],
    days: true, // pozice se jmenují podle dnů (začíná se dnem, kdy výklad vznikl)
    pos: Array.from({ length: 7 }, () => ['', 'Nálada a hlavní téma tohoto dne']),
    layout: { cols: 4, nonum: true, at: Array.from({ length: 7 }, (x, i) => [i % 4 + 1, 1 + Math.floor(i / 4)]) },
    guide: [
      '<b>1. Nejdřív celkový dojem:</b> podívej se na všech sedm karet najednou. Jaká barva převažuje a kolik je velkých arkán? Najdeš to o pár řádků níž.',
      '<b>2. Pak den po dni:</b> začni dneškem ({p0}: {0}) a pokračuj postupně až k poslednímu dni ({p6}: {6}). U každého dne stačí jedna věta: „Ten den bude hlavně o…“',
      '<b>3. Každý večer se vrať:</b> ulož si výklad do deníku a večer k němu dopiš, jak den opravdu dopadl a kde se karta ukázala. Je to nejlepší trénink ze všech.',
    ] },
  year: { group: 1, name: 'Výklad na rok', emoji: '📅', level: 'pokročilejší', desc: 'Karta roku a jedna karta na každý z příštích dvanácti měsíců. Začíná měsícem, kdy vykládáš.',
    sum: [['year']],
    months: 1, // od pozice 1 se pozice jmenují podle měsíců (začíná se měsícem, kdy výklad vznikl)
    pos: [['Karta roku', 'Hlavní téma celého roku', 'Karta roku']].concat(Array.from({ length: 12 }, () => ['', 'Nálada a hlavní téma tohoto měsíce'])),
    layout: { cols: 4, nonum: true, at: [[2, 1, 1, 2]].concat(Array.from({ length: 12 }, (x, i) => [i % 4 + 1, 2 + Math.floor(i / 4)])) },
    guide: [
      '<b>1. Karta roku:</b> {0}. To je téma, které se potáhne celým rokem. Všechny ostatní karty čti v jejím světle.',
      '<b>2. První čtvrtletí ({p1} až {p3}):</b> {1}, {2}, {3}. Čti je jako malý příběh na tři karty.',
      '<b>3. Druhé čtvrtletí ({p4} až {p6}):</b> {4}, {5}, {6}.',
      '<b>4. Třetí čtvrtletí ({p7} až {p9}):</b> {7}, {8}, {9}.',
      '<b>5. Čtvrté čtvrtletí ({p10} až {p12}):</b> {10}, {11}, {12}.',
      '<b>Nesnaž se pochopit celý rok najednou.</b> Ulož si výklad do deníku, každý měsíc se k němu vrať a dopiš poznámku, jak ten měsíc opravdu dopadl.',
    ] },
  choice: { group: 2, name: 'Rozhodování mezi dvěma možnostmi', emoji: '🔀', level: 'mírně pokročilé', desc: 'Dvě cesty vedle sebe: co která nabízí, co stojí a kam vede.',
    opts: ['Možnost A', 'Možnost B'], optAsk: ['například: zůstat v práci', 'například: odejít'],
    ask: 'Například: Mám zůstat, nebo odejít?',
    pos: [
      ['Já a moje situace', 'Kde teď stojíš a co je pro tebe při rozhodování důležité', 'Já'],
      ['{A}: co nabízí', 'Co ti tahle cesta může dát', 'A · nabízí'], ['{A}: co bude stát', 'Úskalí a cena této cesty', 'A · úskalí'], ['{A}: kam vede', 'Kam tahle cesta nejspíš dojde', 'A · kam vede'],
      ['{B}: co nabízí', 'Co ti tahle cesta může dát', 'B · nabízí'], ['{B}: co bude stát', 'Úskalí a cena této cesty', 'B · úskalí'], ['{B}: kam vede', 'Kam tahle cesta nejspíš dojde', 'B · kam vede'],
    ],
    layout: { cols: 2, max: 184, at: [[1, 1, 1, 2], [1, 2], [1, 3], [1, 4], [2, 2], [2, 3], [2, 4]] },
    sum: [['ab']],
    groups: [[1, 2, 3], [4, 5, 6]],
    guide: [
      '<b>1. Začni nahoře:</b> {0} – to jsi ty a tvoje situace. Řekne ti, co je pro tebe při rozhodování opravdu důležité.',
      '<b>2. Co která cesta nabízí:</b> {A} – {1}, {B} – {4}. Porovnej je vedle sebe.',
      '<b>3. Co tě bude stát:</b> {A} – {2}, {B} – {5}. Kterou cenu jsi ochotná zaplatit?',
      '<b>4. Kam vede:</b> {A} – {3}, {B} – {6}.',
      '<b>Karty neurčují, kterou cestu zvolit.</b> Ukazují jen, co která obnáší. Rozhodnutí je na tobě – a někdy výklad hlavně ukáže, kterou cestu si v duchu přeješ.',
    ] },
  tmd: { group: 3, name: 'Tělo – mysl – duše', emoji: '🧘', level: 'pro začátek', desc: 'Jak se právě mám: po stránce těla, hlavy i srdce. Nepotřebuje žádnou otázku.',
    ask: 'Otázku můžeš vynechat, nebo napiš: Jak se právě mám?',
    hint: 'Tohle rozložení nepotřebuje konkrétní otázku – je to takové zastavení: „Jak se právě mám?“ Karta u těla není zdravotní diagnóza; se zdravotními potížemi jdi k lékaři.',
    fit: ['p', 's', 'c'],
    pos: [['Tělo', 'Jak se máš po fyzické stránce: energie, co potřebuje tvoje tělo a každodenní život'], ['Mysl', 'Co se ti honí hlavou: myšlenky, starosti, postoj'], ['Duše', 'Co cítíš hluboko uvnitř, co tě naplňuje a kam tě to táhne']],
    guide: [
      'Porovnej tři oblasti: tělo – {0}, mysl – {1}, duše – {2}. Která je v pohodě a která <b>volá o pozornost</b>? Začni u té, která volá nejhlasitěji.',
      '⚠️ <b>Karta u těla není zdravotní diagnóza.</b> Říká jen, co by ti teď mohlo udělat dobře. Se zdravotními potížemi jdi k lékaři.',
    ],
    sum: [['areas', [0, 1, 2]]],
    sumEnd: 'Je to obrázek toho, jak se právě cítíš – ne zdravotní nález.',
    story: [['Tělo', 0], ['mysl', 1], ['duše', 2]] },
  newmoon: { group: 1, name: 'Novoluní', emoji: '🌑', level: 'pro začátek', moon: 'new', desc: 'Měsíc není vidět, začíná nový cyklus. Čas na nové začátky a záměry.',
    ask: 'Například: Co chci v tomto měsíčním cyklu začít?',
    pos: [['Co nechávám za sebou', 'Co skončilo a už to s sebou nepotřebuješ nést', 'Nechávám'], ['Můj záměr', 'Co chceš zasít – co má v příštích týdnech vyrůst', 'Záměr'], ['Co mi pomůže růst', 'O co se můžeš opřít, co tvému záměru prospěje', 'Pomůže'], ['První krok', 'Co můžeš udělat hned teď', 'První krok']],
    layout: { cols: 4, at: [[1, 1], [2, 1], [3, 1], [4, 1]] },
    guide: [
      '<b>1. Nejdřív udělej místo:</b> {0} ukazuje, co nechat za sebou. Bez toho se nové těžko uchytí.',
      '<b>2. Semínko:</b> tvůj záměr – {1} – a to, co mu pomůže růst – {2}.',
      '<b>3. Spoj první a poslední kartu:</b> když pustíš to, o čem mluví {0}, uvolní se ti ruce pro první krok – {3}.',
      'Zapiš si svůj záměr jednou větou do poznámek. O úplňku (asi za dva týdny) se k výkladu v deníku vrať a podívej se, co z něj vyrostlo.',
    ],
    sum: [['release', 0, 'Za sebou necháváš tohle'], ['goal', 1, 'Tvůj záměr na tento cyklus'], ['help', 2, 'Růst mu pomůže tohle'], ['step', 3, 'První krok']],
    story: [['Nechávám', 0], ['zasévám', 1], ['pomůže', 2], ['první krok', 3]] },
  fullmoon: { group: 1, name: 'Úplněk', emoji: '🌕', level: 'pro začátek', moon: 'full', desc: 'Měsíc je celý, cyklus vrcholí. Čas sklízet, poděkovat a pouštět.',
    ask: 'Například: Co mi tento úplněk ukazuje?',
    pos: [['Co dozrálo', 'Co se ti teď ukazuje v plném světle', 'Dozrálo'], ['Za co můžu být vděčná', 'Co se povedlo, co ti život dal', 'Vděčnost'], ['Co mám pustit', 'Co už dosloužilo a jen tě tíží', 'Pustit'], ['Co si nesu dál', 'Co si z tohoto období bereš s sebou', 'Nesu dál']],
    layout: { cols: 4, at: [[1, 1], [2, 1], [3, 1], [4, 1]] },
    guide: [
      '<b>1. Sklizeň:</b> {0} ukazuje, co dozrálo, a {1}, za co můžeš být vděčná. U vděčnosti se chvíli zastav.',
      '<b>2. Spoj třetí a čtvrtou kartu:</b> pustit máš to, o čem mluví {2} – a tím uděláš místo pro to, co si neseš dál: {3}.',
      'Dělala sis výklad o novoluní? Najdi ho v deníku a porovnej svůj tehdejší záměr s tím, co dozrálo. A zapiš si do poznámek, co pouštíš.',
    ],
    sum: [['done', 0, 'Dozrálo tohle'], ['done', 1, 'Vděčná můžeš být za tohle'], ['release', 2], ['keep', 3], ['cmp', 'releasekeep', 2, 3]],
    story: [['Dozrálo', 0], ['děkuji za', 1], ['pouštím', 2], ['nesu si', 3]] },
  month: { group: 1, name: 'Ohlédnutí za měsícem', emoji: '🔙', level: 'pro začátek', desc: 'Co se v uplynulém měsíci povedlo, co ses naučila, co pustit a co si vzít do dalšího.',
    back: true, // do záznamu se uloží měsíc, za kterým se ohlíží (do 10. dne v měsíci je to ten předchozí)
    ask: 'Například: Co mi přinesl uplynulý měsíc?',
    hint: 'Hodí se na konci měsíce nebo v prvních dnech nového. Do desátého dne se ohlížíš za minulým měsícem, potom už za tím, který právě běží.',
    pos: [['Co se povedlo', 'Co se ti v tomto měsíci podařilo, z čeho můžeš mít radost', 'Povedlo se'], ['Co jsem se naučila', 'Co ti měsíc ukázal, jakou zkušenost ti dal', 'Naučila se'], ['Co pustit', 'Co už s sebou do dalšího měsíce nepotřebuješ nést', 'Pustit'], ['Co si vzít dál', 'Co se osvědčilo a má s tebou jít do dalšího měsíce', 'Vzít dál']],
    layout: { cols: 2, at: [[1, 1], [2, 1], [1, 2], [2, 2]] },
    guide: [
      'Ohlížíš se za měsícem <b>{m}</b>. Horní řada je <b>ohlédnutí</b>, dolní řada <b>výhled</b> do dalšího měsíce.',
      '<b>1. Nejdřív se oceň (horní řada):</b> povedlo se ti to, o čem mluví {0}, a naučila ses to, co ukazuje {1}. U obou se chvíli zastav – i malý úspěch se počítá.',
      '<b>2. Pak spoj dolní dvojici:</b> pustit máš to, o čem mluví {2}. Tím uděláš místo pro to, co si bereš dál: {3}.',
      'Zapiš si do poznámek <b>jednu větu</b> o uplynulém měsíci. Za měsíc si udělej nové ohlédnutí, tohle najdi v deníku a porovnej je.',
    ],
    sum: [['done', 0, 'Povedlo se ti tohle'], ['lesson', 1], ['release', 2, 'Do dalšího měsíce už neber tohle'], ['keep', 3, 'Dál si vezmi tohle'], ['cmp', 'releasekeep', 2, 3]],
    story: [['Povedlo se', 0], ['naučila jsem se', 1], ['pouštím', 2], ['beru si dál', 3]] },
  bday: { group: 1, name: 'Výklad k narozeninám', emoji: '🎂', level: 'mírně pokročilé', bday: true, desc: 'Šest karet pro nový rok života. Sobě, nebo někomu jako dárek.',
    ask: 'Například: Co mi přinese můj nový rok?',
    hint: 'Hodí se kolem narozenin – tvých, nebo někoho blízkého. Když vykládáš jako dárek, napiš jméno nahoře do kolonky „Pro koho vykládám?“.',
    pos: [['Co si odnáším', 'Co ti uplynulý rok dal a co si z něj bereš', 'Odnáším'], ['Co nechávám za sebou', 'Co s uplynulým rokem končí', 'Nechávám'], ['Dar nového roku', 'Co dobrého ti nový rok přináší', 'Dar'], ['Výzva', 'Co tě v novém roce čeká za zkoušku', 'Výzva'], ['Moje síla', 'Co ti pomůže, o co se můžeš opřít', 'Síla'], ['Téma nového roku', 'O čem tvůj nový rok života bude', 'Téma roku']],
    layout: { cols: 3, at: [[1, 3], [3, 3], [1, 2], [3, 2], [2, 2], [2, 1]] },
    guide: [
      'Čti <b>odspodu nahoru</b> – od starého roku k novému.',
      '<b>1. Starý rok (dole):</b> odnášíš si – {0}, necháváš za sebou – {1}.',
      '<b>2. Nový rok (uprostřed):</b> dar – {2} – a výzva – {3}. Patří k sobě: dar ti často pomůže právě s tou výzvou.',
      '<b>3. Tvoje síla a téma:</b> uprostřed je, o co se opřeš – {4}. Vede přímo nahoru k tématu celého roku: {5}.',
      'Ulož si výklad do deníku a za rok, o příštích narozeninách, se k němu vrať. Bude to hezké čtení.',
    ],
    sum: [['keep', 0, 'Z uplynulého roku si odnášíš tohle'], ['release', 1, 'Za sebou necháváš tohle'], '|', ['gift', 2, 'Nový rok ti přináší dar'], ['challenge', 3, 'Výzva nového roku'], ['cmp', 'giftchallenge', 2, 3], '|', ['help', 4, 'Opřít se můžeš o svou sílu'], ['theme', 5, 'Téma celého nového roku']],
    story: [['Odnáším si', 0], ['nechávám', 1], ['dostávám', 2], ['čeká mě', 3], ['pomůže mi', 4], ['rok bude o', 5]] },
  create: { group: 3, name: 'Výklad pro tvořivost', emoji: '🎨', level: 'mírně pokročilé', desc: 'Když chceš tvořit a nevíš jak začít, nebo ses zasekla. Pro psaní, malování, ruční práce i nové nápady.',
    ask: 'Například: Jak rozhýbat své psaní? Co chci vytvořit?',
    hint: 'Tvořivost není jen umění – patří sem i vaření, zahrada, zařizování bytu nebo nový nápad v práci. V otázce pojmenuj, čemu se chceš věnovat.',
    pos: [['Co chce na svět', 'Co v tobě čeká na vyjádření, do čeho se ti chce', 'Chce na svět'], ['Co mě blokuje', 'Co ti brání začít nebo pokračovat', 'Blokuje'], ['Kde vzít inspiraci', 'Odkud přijde nápad a chuť', 'Inspirace'], ['První krok', 'Co malého můžeš udělat hned'], ['Co může vzniknout', 'K čemu to může dojít, když vytrváš', 'Vznikne']],
    layout: { cols: 3, at: [[2, 1], [1, 1], [3, 1], [1, 2], [3, 2]] },
    sum: [['goal', 0, 'Na svět se v tobě dere tohle'], ['block', 1, 'Blokuje tě tohle'], ['help', 2, 'Inspiraci najdeš tady'], ['cmp', 'helpblock', 2, 1], ['step', 3, 'První malý krok'], ['out', 4, 'Vzniknout z toho může tohle']],
    creative: true,
    guide: [
      '<b>1. Začni nahoře uprostřed:</b> {0} ukazuje, co v tobě chce na svět. Nehledej v tom hned konkrétní dílo – spíš náladu a téma.',
      '<b>2. Blok a inspirace (karty po stranách):</b> vlevo tě brzdí {1}, vpravo ti inspiraci nabízí {2}. Inspirace bývá lékem přesně na ten blok.',
      '<b>3. Dolní řada je cesta:</b> první krok – {3} – vede k tomu, co může vzniknout: {4}. Krok má být malý; stačí čtvrt hodiny.',
      'Zapiš si první krok do poznámek a udělej ho ještě dnes nebo zítra. Za pár týdnů se k výkladu vrať a dopiš, co vzniklo.',
    ],
    story: [['Chce ven', 0], ['brzdí', 1], ['inspiruje', 2], ['první krok', 3], ['vznikne', 4]] },
  chakra: { group: 3, name: 'Sedm čaker', emoji: '🌈', level: 'pokročilejší', desc: 'Sedm karet pro sedm středů energie v těle, od kořene po temeno hlavy.',
    ask: 'Otázku můžeš vynechat, nebo napiš: Kde mi teď energie proudí a kde vázne?',
    hint: 'Čakry jsou podle indické tradice středy energie v těle, každá má svoje téma a barvu. Výklad není zdravotní diagnóza; se zdravotními potížemi jdi k lékaři.',
    pos: [
      ['Kořenová čakra', 'Dole u kostrče. Bezpečí, jistota, domov a peníze', 'Kořenová', '#ff6b6b'],
      ['Sakrální čakra', 'V podbřišku. Radost, tvořivost, city a potěšení', 'Sakrální', '#ff9a3c'],
      ['Solar plexus', 'Nad pupkem. Vůle, sebevědomí a vlastní síla', 'Solar plexus', '#ffd84a'],
      ['Srdeční čakra', 'Uprostřed hrudi. Láska, vztahy, soucit a odpuštění', 'Srdeční', '#5fe08a'],
      ['Krční čakra', 'V krku. Vyjádření, pravda a komunikace', 'Krční', '#5ab4ff'],
      ['Třetí oko', 'Mezi obočím. Intuice, vhled a představivost', 'Třetí oko', '#9d9aff'],
      ['Korunní čakra', 'Na temeni hlavy. Smysl, víra a spojení s něčím větším', 'Korunní', '#d39bff'],
    ],
    sum: [['areas', [0, 1, 2, 3, 4, 5, 6]], '|', ['core', 3, 'V srdci, které spojuje spodní a horní trojici, je teď tohle']],
    sumEnd: 'Mluví to o tom, jak se cítíš, ne o nemocech.',
    layout: { cols: 3, at: [[1, 3], [2, 3], [3, 3], [2, 2], [1, 1], [2, 1], [3, 1]] },
    guide: [
      'Čti <b>odspodu nahoru</b>, podle čísel: dolní řada (1–3), srdce uprostřed (4), horní řada (5–7).',
      '<b>1. Já a svět (dolní řada):</b> jistota – {0}, radost – {1}, vlastní síla – {2}.',
      '<b>2. Srdce (uprostřed):</b> {3}. Spojuje spodní a horní trojici – jak je na tom, o tom je často celý výklad.',
      '<b>3. Já a můj vnitřní život (horní řada):</b> vyjádření – {4}, intuice – {5}, smysl – {6}.',
      'Hledej, kde energie <b>proudí volně</b> (lehké, radostné karty) a kde <b>vázne</b> (těžké nebo obrácené karty). Velká arkána ukazuje čakru, která si teď říká o pozornost.',
      '⚠️ <b>Není to zdravotní diagnóza.</b> Výklad mluví o tom, jak se cítíš, ne o nemocech. Se zdravotními potížemi jdi k lékaři.',
    ] },
  start: { group: 2, name: 'Nový začátek', emoji: '🌱', level: 'mírně pokročilé', begin: true, desc: 'Když něco začíná: nová práce, stěhování, vztah, projekt nebo životní etapa.',
    ask: 'Například: Co mě čeká v nové práci?',
    hint: 'Pojmenuj v otázce, co přesně začíná – třeba „Co mě čeká v nové práci?“ nebo „Jak se mi povede v novém bytě?“.',
    pos: [['Odkud vycházím', 'Co máš za sebou, z čeho nový začátek vyrůstá', 'Odkud jdu'], ['Co si beru s sebou', 'Tvoje síla – co už umíš a máš', 'Moje síla'], ['Na co si dát pozor', 'Kde můžeš zakopnout', 'Pozor'], ['První krok', 'Čím konkrétně začít', 'První krok'], ['Co může vyrůst', 'Kam tě nový začátek může dovést', 'Vyroste']],
    layout: { cols: 5, at: [[1, 5, 2], [2, 4, 2], [3, 3, 2], [4, 2, 2], [5, 1, 2]] },
    guide: [
      'Karty stoupají jako <b>schody</b> – čti zleva zdola doprava nahoru, od toho, co máš za sebou ({0}), k tomu, co může vyrůst ({4}).',
      '<b>Spoj sílu s prvním krokem:</b> tvoje síla je {1} – přesně s ní udělej první krok ({3}).',
      '<b>Spoj varování s cílem:</b> {2} říká, na co si dát pozor, aby mohlo vyrůst to, co slibuje {4}.',
    ],
    sum: [['past', 0, 'Vycházíš z tohohle'], ['help', 1, 'S sebou si neseš sílu'], ['block', 2, 'Pozor si dej na tohle'], ['cmp', 'helpblock', 1, 2], ['step', 3, 'Začni takhle'], ['out', 4, 'Vyrůst z toho může tohle']],
    story: [['Vycházím z', 0], ['nesu si', 1], ['pozor na', 2], ['první krok', 3], ['vyroste', 4]] },
  trip: { group: 1, name: 'Výklad na cestu', emoji: '🧳', level: 'mírně pokročilé', travel: true, desc: 'Před dovolenou, výletem, služební cestou i stěhováním do ciziny: co ti cesta nabídne a co si z ní přivezeš.',
    ask: 'Například: Co mě čeká na dovolené u moře?',
    hint: 'Pojmenuj v otázce, kam a kdy jedeš – třeba „Co mě čeká v červenci u moře?“ nebo „Jak dopadne služební cesta do Brna?“. Hodí se na dovolenou, výlet, služební cestu i stěhování do ciziny. Výklad si udělej pár dní před odjezdem a po návratu si do deníku dopiš, jak to dopadlo.',
    pos: [['S čím vyrážím', 'Tvoje nálada a očekávání před odjezdem', 'Odjezd'], ['Co mi cesta nabídne', 'Co hezkého nebo důležitého tě na cestě čeká', 'Cesta'], ['Na co si dát pozor', 'Kde zpomalit a být pozorná', 'Pozor'], ['Co si vzít s sebou', 'Ne do kufru – postoj nebo vlastnost, která se ti bude hodit', 'Výbava'], ['Co si přivezu', 'Co si z cesty odneseš domů: zážitek, poznání nebo změnu', 'Přivezu']],
    layout: { cols: 5, at: [[1, 2, 2], [2, 1, 2], [3, 2, 2], [4, 1, 2], [5, 2, 2]] },
    guide: [
      'Karty se vlní jako <b>cesta</b> – čti je zleva doprava, od odjezdu k návratu.',
      '<b>1. Odjezd a cesta:</b> s čím vyrážíš, ukazuje {0}. Co ti cesta nabídne, říká {1}.',
      '<b>2. Pozor a lék na něj:</b> {2} radí, kde být pozorná. {3} je to, co si máš vzít s sebou – postoj nebo vlastnost, která ti právě s tím pomůže.',
      '<b>3. Jak tě cesta promění:</b> porovnej první a poslední kartu. Na začátku je {0}, na konci {4} – co se mezi nimi změnilo?',
      '⚠️ <b>Karta u „Na co si dát pozor“ není předpověď neštěstí</b> – jen připomínka být pozorná. Pojištění, doklady a zdravý rozum karty nenahradí.',
    ],
    sum: [['self', 0, 'Vyrážíš s tímhle'], ['gift', 1, 'Cesta ti nabídne tohle'], ['block', 2, 'Pozornější buď tady'], ['pack', 3], ['out', 4, 'Domů si přivezeš tohle'], ['cmp', 'trip', 0, 4]],
    sumEnd: 'Karta u „Na co si dát pozor“ není předpověď neštěstí, jen připomínka být pozorná.',
    story: [['Vyrážím s', 0], ['cesta nabídne', 1], ['pozor na', 2], ['beru si', 3], ['přivezu si', 4]] },
  work: { group: 2, name: 'Práce a peníze', emoji: '💼', level: 'mírně pokročilé', work: true, desc: 'Kde teď v práci a s penězi stojíš, o co se můžeš opřít, co tě brzdí a jaká příležitost se nabízí.',
    ask: 'Například: Jak si říct o přidáno? Mám hledat novou práci?',
    hint: 'Pojmenuj v otázce jednu konkrétní věc – třeba „Jak si říct o přidáno?“ nebo „Mám hledat novou práci?“. ⚠️ Výklad nenahrazuje finančního ani právního poradce. O důležitých penězích (půjčka, investice, smlouva, výpověď) se nerozhoduje podle karet – karty ti jen pomohou ujasnit si, co sama chceš.',
    pos: [['Kde teď stojím', 'Jak to s tvou prací a penězi vypadá právě teď', 'Kde stojím'], ['Co umím a co mám', 'Tvoje síla – schopnosti, zkušenosti a zázemí, o které se můžeš opřít', 'Moje síla'], ['Co mě brzdí', 'Co ti stojí v cestě – zvenku, nebo v tobě samotné', 'Brzdí'], ['Příležitost', 'Co se ti teď nabízí a čeho si možná ještě nevšímáš'], ['Rada', 'Co konkrétně můžeš udělat']],
    layout: { cols: 3, at: [[2, 2], [1, 2], [3, 2], [1, 1, 1, 2], [2, 1, 1, 2]] },
    guide: [
      'Karty tvoří <b>dvě patra</b>: dole je to, na čem teď stojíš (karty 1–3), nahoře to, kam můžeš jít dál (karty 4 a 5). Čti odspodu nahoru.',
      '<b>1. Začni dole uprostřed:</b> {0} ukazuje, jak to s tvou prací a penězi vypadá právě teď.',
      '<b>2. Síla proti brzdě (karty po stranách):</b> vlevo je, co umíš a máš – {1}, vpravo, co tě brzdí – {2}. Která z nich je teď silnější? A dá se tvou silou ta brzda povolit?',
      '<b>3. Od příležitosti k radě (horní patro):</b> nabízí se ti {3}. Rada – {4} – říká, co pro to udělat. Čti je spolu, jako jednu větu.',
      '<b>4. Spoj sílu s příležitostí:</b> právě s tím, co ukazuje {1}, se můžeš té příležitosti chopit.',
      '⚠️ <b>Karty nejsou finanční ani právní poradce.</b> O půjčce, investici, smlouvě nebo výpovědi se poraď s odborníkem a rozhodni se podle čísel a faktů.',
    ],
    sum: [['now', 0, 'S prací a penězi teď stojíš tady'], ['help', 1, 'Opřít se můžeš o to, co umíš a máš'], ['block', 2, 'Brzdí tě tohle'], ['cmp', 'helpblock', 1, 2], '|', ['gift', 3, 'Nabízí se ti příležitost'], ['advice', 4]],
    sumEnd: 'O důležitých penězích a smlouvách rozhoduj podle čísel a faktů, ne podle karet.',
    story: [['Stojím u', 0], ['opírám se o', 1], ['brzdí mě', 2], ['nabízí se', 3], ['rada', 4]] },
  elem: { group: 3, name: 'Čtyři živly', emoji: '🔥', level: 'pro začátek', elements: true, desc: 'Oheň, voda, vzduch a země: kde jsi teď v rovnováze a který živel si říká o pozornost.',
    ask: 'Otázku můžeš vynechat, nebo napiš: Jak jsem na tom se svou energií, city, myšlenkami a tělem?',
    hint: 'Čtyři živly jsou základ tarotu – každá barva karet patří k jednomu: hole k ohni, poháry k vodě, meče ke vzduchu a pentakly k zemi. Tenhle výklad se hodí, když se chceš zastavit a podívat se, jak se máš jako celek. Můžeš se ale zeptat i na jednu konkrétní věc – karty pak ukážou, co k ní chceš (oheň), co cítíš (voda), co si o ní myslíš (vzduch) a co pro ni opravdu děláš (země). Není to zdravotní diagnóza.',
    pos: [
      ['Oheň', 'Tvoje energie a chuť do života – co tě teď zapaluje', 'Oheň', '#ff7a59'],
      ['Voda', 'Tvoje city a vztahy – co prožíváš v srdci', 'Voda', '#5ab4ff'],
      ['Vzduch', 'Tvoje myšlenky – co se ti honí hlavou a jak o věcech mluvíš', 'Vzduch', '#ffd84a'],
      ['Země', 'Tvoje tělo, domov, práce a peníze – na čem stojíš', 'Země', '#5fe08a'],
    ],
    fit: ['w', 'c', 's', 'p'],
    layout: { cols: 3, at: [[2, 1, 2], [1, 2, 2], [3, 2, 2], [2, 3, 2]] },
    guide: [
      'Karty leží do <b>kosočtverce</b>: nahoře oheň, vlevo voda, vpravo vzduch a dole země. Čti je podle čísel a u každé si řekni jednu větu.',
      '<b>1. Oheň a země (nahoře a dole):</b> oheň – {0} – je to, co tě žene dopředu. Země – {3} – je to, na čem stojíš. Má tvoje chuť pevnou půdu pod nohama?',
      '<b>2. Voda a vzduch (po stranách):</b> voda – {1} – jsou tvoje city, vzduch – {2} – tvoje myšlenky. Táhne srdce a hlava stejným směrem, nebo se přou?',
      '<b>3. Hledej rovnováhu:</b> který živel je teď nejsilnější (velká arkána, radostná karta) a který je nejslabší (těžká nebo obrácená karta)? Nejslabšímu dopřej v příštích dnech trochu péče.',
      'Malá pomůcka: ohni pomůže pohyb a tvoření, vodě rozhovor s někým blízkým, vzduchu zapsat si myšlenky na papír a zemi spánek, jídlo a procházka.',
    ],
    sum: [['areas', [0, 1, 2, 3]], '|', ['cmp', 'balance', 0, 3], ['cmp', 'balance', 1, 2]],
    sumEnd: 'Je to obrázek toho, jak se právě máš – ne diagnóza.',
    story: [['Žene mě', 0], ['cítím', 1], ['myslím na', 2], ['stojím na', 3]] },
  selflove: { group: 3, name: 'Sebeláska a péče o sebe', emoji: '💗', level: 'pro začátek', selfcare: true, desc: 'Laskavé zastavení: jak se k sobě chováš, co na sobě můžeš ocenit a jak se o sebe dnes postarat.',
    ask: 'Otázku můžeš vynechat, nebo napiš: Jak k sobě můžu být laskavější?',
    hint: 'Tohle není zkouška ani hodnocení – je to chvilka jen pro tebe. Udělej si klid, třeba s hrnkem čaje, a čti karty pomalu. Výklad nenahrazuje odbornou pomoc: když je ti dlouhodobě těžko, je v pořádku říct si o ni – u lékaře, psychologa nebo na lince důvěry.',
    pos: [
      ['Jak se k sobě chovám', 'Jak se sebou právě teď zacházíš a jak k sobě v duchu mluvíš', 'Já k sobě'],
      ['Co teď potřebuju', 'Co ti právě chybí, po čem tvoje srdce nebo tělo volá', 'Potřebuju'],
      ['Co na sobě můžu ocenit', 'Co je na tobě dobré a zaslouží si pochvalu', 'Ocenit'],
      ['Kde jsem na sebe moc přísná', 'Kde na sebe zbytečně tlačíš nebo si něco vyčítáš', 'Přísná'],
      ['Laskavý krok', 'Jak se o sebe můžeš postarat – jedna malá věc, kterou jde udělat hned', 'Krok'],
    ],
    layout: { cols: 4, at: [[1, 1, 1, 2], [3, 1, 1, 2], [2, 2], [3, 2], [2, 3, 1, 2]] },
    guide: [
      'Čti pomalu a laskavě. Karty leží do tvaru <b>srdce</b>: dvě nahoře, dvě pod nimi blíž u sebe a jedna dole ve špičce.',
      '<b>1. Horní řada – jak se teď máš:</b> jak se k sobě chováš, ukazuje {0}. Co právě potřebuješ, ukazuje {1}. Dáváš si to, co potřebuješ?',
      '<b>2. Prostřední řada – ocenění a přísnost:</b> ocenit na sobě můžeš to, o čem mluví {2}. Moc přísná jsi na sebe tam, kam ukazuje {3}. Ocenění je protiváha přísnosti – až si zase začneš něco vyčítat, vzpomeň si na kartu 3.',
      '<b>3. Špička srdce – laskavý krok:</b> {4}. Je to odpověď na to, co potřebuješ. Stačí maličkost: teplá vana, procházka, jít dřív spát nebo jednou říct „ne“.',
      '<b>Těžká nebo obrácená karta není výčitka.</b> Ukazuje jen místo, které teď potřebuje víc péče.',
      'Zapiš si do poznámek <b>jednu konkrétní laskavost</b> pro sebe a udělej ji ještě dnes.',
    ],
    sum: [['self', 0, 'K sobě se teď chováš takhle'], ['need', 1], '|', ['done', 2, 'Ocenit na sobě můžeš tohle'], ['strict', 3], ['cmp', 'care', 2, 3], '|', ['step', 4, 'Laskavý krok pro dnešek']],
    sumEnd: 'Těžká karta tu není výčitka, jen místo, které chce víc péče. A když je ti těžko dlouho, je v pořádku říct si o pomoc.',
    story: [['Chovám se k sobě', 0], ['potřebuju', 1], ['oceňuju', 2], ['jsem přísná v', 3], ['postarám se', 4]] },
  dream: { group: 3, name: 'Co mi říká můj sen', emoji: '🌙', level: 'pro začátek', dream: true, desc: 'Když se ti zdálo něco, co ti nejde z hlavy: o čem sen byl, co v tobě nechal a co si z něj vzít do dne.',
    ask: 'Zdálo se mi, že… Co mi ten sen říká?',
    hint: 'Sen rychle bledne – zapiš si ho pár větami hned po probuzení, třeba sem do otázky nebo potom do poznámek. Výklad se hodí na jeden konkrétní sen, i na sen, který se ti vrací. Karty nejsou snář: neřeknou ti, co který obraz „znamená“. Pomůžou ti jen všimnout si, co v tobě sen rozezněl.',
    pos: [
      ['O čem sen byl', 'Jádro snu – o čem doopravdy byl, když odložíš jeho podivné obrazy', 'Sen'],
      ['Jaký pocit ve mně nechal', 'S čím ses probudila a co v tobě ze snu zůstalo', 'Pocit'],
      ['Co se ozývá z nitra', 'Co si přes den nepřipouštíš, a v noci se to přihlásilo o slovo', 'Nitro'],
      ['Jak to souvisí s mým životem', 'Které místo tvého dnešního života se ve snu ozvalo', 'Dnes'],
      ['Co si vzít do dne', 'Rada – co si ze snu odnést a co s tím udělat', 'Rada'],
    ],
    layout: { cols: 5, at: [[1, 3, 2], [2, 2, 2], [3, 1, 2], [4, 2, 2], [5, 3, 2]] },
    guide: [
      'Než začneš číst, <b>připomeň si sen</b>: zavři oči a vybav si, co se v něm dělo a jak ti při tom bylo. Karty leží do <b>oblouku</b> – jako měsíc, který putuje po obloze od noci k ránu.',
      '<b>1. Sen a pocit (karty 1 a 2):</b> o čem sen doopravdy byl, ukazuje {0}. Jaký pocit v tobě nechal, ukazuje {1}. Čti je spolu, jako jednu větu.',
      '<b>2. Nitro a dnešek (karty 3 a 4):</b> nahoře je, co se ozývá z nitra – {2}. Vedle je, kde se to dotýká tvého dnešního života – {3}. Zkus je spojit: co si přes den nepřipouštíš a kde přesně to v životě máš?',
      '<b>3. Rada (karta 5):</b> {4}. To je to, co si ze snu vezmi do dne – stačí jedna malá věc.',
      '<b>Sen nejlíp vyloží ten, komu se zdál.</b> Karty nejsou snář a neříkají, co který obraz „znamená“. Když ti u karty naskočí vzpomínka nebo nápad, věř jim víc než jakékoli příručce.',
      'Zlý sen <b>není předpověď</b>. Když se ti ale těžké sny vracejí často a berou ti spánek, stojí za to promluvit si o tom s lékařem nebo psychologem.',
    ],
    sum: [['core', 0, 'Sen byl v jádru o tomhle'], ['feel', 1, 'Zůstal po něm tenhle pocit'], ['hidden', 2, 'Z nitra se ozývá tohle'], ['now', 3, 'V dnešním životě se to dotýká tohohle'], ['advice', 4, 'Do dne si z něj odnes jednu radu']],
    sumEnd: 'Sen nejlíp vyloží ta, které se zdál – když ti naskočí vlastní vzpomínka nebo nápad, věř jim víc.',
    story: [['Sen byl o', 0], ['nechal ve mně', 1], ['z nitra se ozývá', 2], ['v životě se to týká', 3], ['do dne si beru', 4]] },
  daily: { name: 'Karta dne', hidden: true, sum: [['day']], pos: [['Karta dne', 'Téma dnešního dne']] },
};
const karet = n => n + (n === 1 ? ' karta' : n < 5 ? ' karty' : ' karet');
const SPREAD_GROUPS = ['Rychlé a jednoduché', 'Na čas', 'Vztahy a rozhodování', 'Já a moje nitro', 'Velké výklady'];
const optName = (sp, x, i) => (x && x.opts && x.opts[i]) || sp.opts[i];
// Nejbližší novoluní / úplněk (výpočet podle J. Meeuse, přesnost v řádu hodin; funguje bez internetu).
function moonNext(full, from = new Date()) {
  const rad = Math.PI / 180, jd0 = from.getTime() / 86400000 + 2440587.5;
  let k = Math.floor((jd0 - 2451550.09766) / 29.530588861) - 1 + (full ? .5 : 0);
  for (let n = 0; n < 5; n++, k++) {
    const M = (2.5534 + 29.1053567 * k) * rad, Mp = (201.5643 + 385.81693528 * k) * rad, F = (160.7108 + 390.67050284 * k) * rad;
    const jd = 2451550.09766 + 29.530588861 * k + (full
      ? -0.40614 * Math.sin(Mp) + 0.17302 * Math.sin(M) + 0.01614 * Math.sin(2 * Mp) + 0.01043 * Math.sin(2 * F)
      : -0.4072 * Math.sin(Mp) + 0.17241 * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F));
    const d = new Date((jd - 2440587.5) * 86400000);
    if (dstr(d) >= dstr(from)) return d;
  }
  return null;
}
function moonLine(sp) {
  const d = moonNext(sp.moon === 'full'); if (!d) return '';
  const when = dstr(d) === dstr() ? 'dnes' : 'přibližně ' + d.getDate() + '. ' + (d.getMonth() + 1) + '.';
  return `🌙 Nejbližší ${sp.moon === 'full' ? 'úplněk' : 'novoluní'}: <b>${when}</b> Výklad si ale můžeš udělat kdykoli – nejlépe pár dní kolem.`;
}
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'], DAYS_SHORT = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
const startOf = (key, d = new Date()) => SPREADS[key].days ? dstr(d) : SPREADS[key].back ? ym(new Date(d.getFullYear(), d.getMonth() - (d.getDate() <= 10 ? 1 : 0), 1)) : ym(d);
const ym = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
// Ohlédnutí za měsícem: název měsíce s rokem, za kterým se výklad ohlíží (x = rozpracovaný výklad nebo záznam deníku); jinde prázdný text.
function backMonth(key, x) {
  if (!SPREADS[key].back) return '';
  const [y, m] = ((x && x.start) || startOf(key)).split('-').map(Number);
  return MONTHS[m - 1] + ' ' + y;
}
// Název výkladu do deníku – u ohlédnutí i s měsícem.
const spreadName = (key, x) => SPREADS[key].name + (SPREADS[key].back ? ': ' + backMonth(key, x) : '');
// Pozice rozložení i s názvy měsíců (u výkladu na rok podle měsíce, kdy vznikl).
function spreadPos(key, x) {
  const sp = SPREADS[key], start = x && x.start;
  if (sp.opts) return sp.pos.map(p => [p[0].replace('{A}', optName(sp, x, 0)).replace('{B}', optName(sp, x, 1)), p[1], p[2]]);
  if (sp.days) {
    const [y, m, d] = (start || dstr()).split('-').map(Number);
    return sp.pos.map((p, i) => { const x = new Date(y, m - 1, d + i), dm = ' ' + x.getDate() + '. ' + (x.getMonth() + 1) + '.', n = DAYS[x.getDay()]; return [n[0].toUpperCase() + n.slice(1) + dm, p[1], DAYS_SHORT[x.getDay()] + dm]; });
  }
  if (!sp.months) return sp.pos;
  const [y, m] = (start || ym()).split('-').map(Number);
  return sp.pos.map((p, i) => {
    if (i < sp.months) return p;
    const k = m - 1 + i - sp.months, name = MONTHS[k % 12] + ' ' + (y + Math.floor(k / 12));
    return [name[0].toUpperCase() + name.slice(1), p[1], name];
  });
}
const numOf = (sp, i) => (sp.pos[i][3] ? `<i class="cdot" style="background:${sp.pos[i][3]}"></i>` : '') + (sp.layout && !sp.layout.nonum ? (i + 1) + ' · ' : '');

// Ano–ne: kam se která karta kloní (y = ano, n = ne, m = nejasné). Pořadí: velká arkána 0–21, v barvách eso až král.
const YN = { m: 'yymyymyyymymmnynnymyyy', w: 'ymyynymymnyyyy', c: 'yyymnymnyyyyyy', s: 'ymnmnmnnnnmmmm', p: 'ymymnymyyyymyy' };
const LEAN = {
  y: ['Spíše ano', 'good', 'Nese příznivou, otevřenou energii – věci jsou ti teď nakloněné.'],
  n: ['Spíše ne', 'bad', 'Mluví o těžkostech nebo ztrátě – teď to spíš nepřeje, nebo na to není dobrý čas.'],
  m: ['Nejasné – záleží na tobě', 'mid', 'Tahle karta nestraní ani jedné možnosti. Odpověď ještě není hotová a hodně záleží na tom, co uděláš ty.'],
  ry: ['Spíše ne', 'bad', 'Sama o sobě by říkala ano, ale vyšla obráceně – její dobrá energie je zadržená. Proto spíš ne, nebo zatím ne.'],
  rn: ['Spíše ano, s výhradou', 'good', 'Sama o sobě by říkala ne, ale vyšla obráceně – potíže, o kterých mluví, slábnou nebo odcházejí. Proto spíš ano, ale opatrně.'],
};
function leanOf(k) { const c = BY_ID[k.id], b = c.major ? YN.m[c.num] : YN[c.suit][c.num - 1]; return b === 'm' ? 'm' : k.rev ? 'r' + b : b; }
function leanHTML(k, code) {
  const c = BY_ID[k.id], l = LEAN[code] || LEAN[leanOf(k)];
  return `<div class="fb ${l[1]} center"><span class="small muted">Kam se odpověď kloní</span><br><b style="font-size:1.3rem">${l[0]}</b>
    <p class="small" style="margin:8px 0 0"><b>${esc(cardName(c))}</b>${k.rev ? ' (obrácená)' : ''} je karta o tomhle: ${esc(c.kw)}. ${l[2]}</p>
    <p class="small muted" style="margin:6px 0 0">Je to příklon, ne jistota. Rozhodnutí je na tobě.</p></div>`;
}
const optsLegend = (sp, x) => sp.opts && x.opts && x.opts.some(Boolean) ? `<p class="center small">A = <b>${esc(optName(sp, x, 0))}</b> · B = <b>${esc(optName(sp, x, 1))}</b></p>` : '';
const whoRecent = () => [...new Set(S.journal.map(j => j.who).filter(Boolean))].slice(0, 5);

// Osobní karty podle data narození (velká arkána; 22 = Blázen).
const digitSum = n => String(n).split('').reduce((a, b) => a + +b, 0);
function birthCards(birth, year = new Date().getFullYear()) {
  const [y, m, d] = birth.split('-').map(Number);
  const to22 = n => { while (n > 22) n = digitSum(n); return n; };
  const p = to22(d + m + y);
  let s = p; while (s > 9) s = digitSum(s);
  return { p, s, yr: to22(d + m + year) };
}
const majorNo = n => BY_ID['m' + pad(n === 22 ? 0 : n)];
function birthHTML() {
  const head = `<h3>🎂 Moje osobní karta</h3>`;
  const inp = `<label class="f" for="birth">Datum narození <span class="small muted">(nepovinné)</span></label><input type="date" id="birth" min="1900-01-01" max="${dstr()}" value="${esc(S.birth)}">`;
  if (!S.birth) return `${head}<p class="small muted">Podle data narození ti patří jedna karta velké arkány na celý život a jedna na každý rok. Datum zůstane jen v tomto telefonu a můžeš ho kdykoli smazat.</p>${inp}`;
  const b = birthCards(S.birth), yr = new Date().getFullYear(), [y, m, d] = S.birth.split('-').map(Number);
  const item = (n, title, text) => { const c = majorNo(n); return `<div class="row" style="align-items:flex-start;gap:12px;margin-top:14px"><button data-a="card" data-id="${c.id}" style="width:84px;flex:none;padding:0" aria-label="Zobrazit kartu ${esc(cardName(c))}">${cardEl(c)}</button><div class="grow"><span class="small" style="color:var(--gold);font-weight:700">${title}</span><h3>${esc(cardName(c))}</h3><p class="small">${text}</p><p class="small">${c.kw.split(', ').slice(0, 3).map(x => `<span class="kw">${esc(x)}</span>`).join('')}</p></div></div>`; };
  return `${head}<p class="small muted">Narozena ${d}. ${m}. ${y}. Klepnutím na kartu si o ní přečteš víc.</p>
    ${item(b.p, 'Osobní karta', 'Provází tě celý život. Ukazuje tvoje hlavní téma – v čem je tvoje síla a co se v životě stále učíš.')}
    ${b.s !== b.p ? item(b.s, 'Karta duše', 'Jde ještě o krok hlouběji: co tě uvnitř pohání a po čem v hloubi toužíš.') : '<p class="small muted" style="margin-top:10px">Tvoje karta duše je stejná jako osobní karta – její téma je u tebe o to silnější.</p>'}
    ${item(b.yr, 'Karta roku ' + yr, 'Mění se každý rok. Říká, jaké téma ti přináší právě rok ' + yr + ' a na co se v něm vyplatí zaměřit.')}
    <p class="small muted" style="margin-top:14px"><b>Jak se to počítá:</b> sečte se den, měsíc a rok narození (${d} + ${m} + ${y} = ${d + m + y}) a pak se sčítají číslice, dokud nevyjde nejvýš 22; číslo 22 patří Bláznovi. Karta duše se sčítá dál až na jednu číslici. U karty roku se místo roku narození vezme letošní rok.</p>
    ${inp}<div class="gap"></div><button class="btn sm ghost block" data-a="birthDel">Smazat datum narození</button>`;
}
let R = null, pickSlot = -1, pickFilter = 'all';
function readSetupHTML() {
  const cur = SPREADS[R.spread], rec = whoRecent();
  const sp = k => { const s = SPREADS[k]; return `<button class="lesson${R.spread === k ? ' done' : ''}" data-a="rSpread" data-k="${k}" aria-pressed="${R.spread === k}"><span class="e">${s.emoji}</span><span class="grow"><b>${esc(s.name)}</b><br><span class="small" style="color:var(--gold)">${karet(s.pos.length)} · ${esc(s.level)}</span><br><span class="small muted">${esc(s.desc)}</span></span>${R.spread === k ? '<span class="ok">✓</span>' : ''}</button>`; };
  return `<h2>1. Na co se chceš zeptat?</h2>
    <textarea id="rq" style="min-height:76px;margin-top:8px" placeholder="${esc(cur.ask || 'Například: Na co se mám teď zaměřit?')}" aria-label="Otázka">${esc(R.question)}</textarea>
    <p class="small muted">Nejlépe fungují otevřené otázky: „Co mi pomůže…“, „Jak mám…“, „Na co si dát pozor…“. Otázku můžeš i vynechat.</p>
    <label class="f" for="rwho">Pro koho vykládám? <span class="small muted">(nepovinné)</span></label>
    <input type="text" id="rwho" maxlength="40" autocomplete="off" placeholder="Nech prázdné, když vykládáš sobě" value="${esc(R.who)}">
    ${rec.length ? `<div class="chips" style="margin-top:6px">${rec.map(w => `<button class="chip${R.who === w ? ' on' : ''}" data-a="rWho" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}
    <h2 style="margin-top:18px">2. Vyber rozložení</h2>
    ${SPREAD_GROUPS.map((g, gi) => `<h3 class="sgroup">${g}</h3>${Object.keys(SPREADS).filter(k => !SPREADS[k].hidden && SPREADS[k].group === gi).map(sp).join('')}`).join('')}
    <h2 style="margin-top:18px">Vybráno: ${esc(cur.name)}</h2>
    ${cur.hint ? `<div class="fb mid small">💡 ${esc(cur.hint)}</div>` : ''}
    ${cur.moon ? `<div class="fb mid small">${moonLine(cur)}</div>` : ''}
    ${cur.back ? `<div class="fb mid small">🗓️ Dnes se ohlédneš za měsícem: <b>${esc(backMonth(R.spread))}</b></div>` : ''}
    ${cur.opts ? cur.opts.map((o, i) => `<label class="f" for="ropt${i}">${o} <span class="small muted">(nepovinné)</span></label><input type="text" id="ropt${i}" maxlength="30" autocomplete="off" placeholder="${esc(cur.optAsk[i])}" value="${esc(R.opts[i])}">`).join('') : ''}
    <p class="small muted">${karet(cur.pos.length)} · ${esc(cur.level)}</p>
    <h2 style="margin-top:18px">3. Jak vytáhneme karty?</h2>
    <button class="switch${R.manual ? ' on' : ''}" data-a="rManual" role="switch" aria-checked="${R.manual}"><i></i><span><b>Mám vlastní karty</b><br><span class="small muted">Zamíchám si svoji sadu a vytažené karty sem zadám.</span></span></button>
    <button class="switch${R.rev ? ' on' : ''}" data-a="rRev" role="switch" aria-checked="${R.rev}"><i></i><span><b>Obrácené karty</b><br><span class="small muted">Karty mohou vyjít i vzhůru nohama.</span></span></button>
    <div class="gap"></div><button class="btn block" data-a="rGo">${R.manual ? 'Zadat karty' : '🔮 Zamíchat a vyložit'}</button>`;
}
function readTips() {
  const sp = SPREADS[R.spread], pos = spreadPos(R.spread, R), cs = R.cards.map(k => BY_ID[k.id]), n = cs.length, tips = [];
  const maj = cs.filter(c => c.major).length;
  if (n === 1) {
    const c = cs[0];
    tips.push('Nejdřív se dívej jen na obrázek. Co se na něm děje? Jakou má náladu?');
    if (c.major) tips.push('Je to <b>velká arkána</b> – karta mluví o důležitém tématu, ne o drobnosti.');
    else tips.push(`Barva <b>${esc(suitName(c.suit))}</b> (${suitOf(c.suit).element}) říká, že jde o: ${suitOf(c.suit).theme}.`, `<b>${esc(RANKS[c.num - 1])}</b> znamená: ${NUMBER_MEANING[c.num - 1]}.`);
    tips.push('Zkus kartu spojit se svou otázkou jednou větou.');
    return tips;
  }
  // Návod pro konkrétní rozložení: v jakém pořadí a po jakých skupinách číst.
  (sp.guide || []).forEach(g => tips.push(g.replace('{m}', esc(backMonth(R.spread, R))).replace(/\{([AB])\}/g, (m, a) => esc(optName(sp, R, a === 'A' ? 0 : 1))).replace(/\{p(\d+)\}/g, (m, i) => esc(pos[i][2] || pos[i][0])).replace(/\{(\d+)\}/g, (m, i) => `<b>${esc(cardName(cs[i]))}</b>${R.cards[i].rev ? ' (obrácená)' : ''}`)));
  // Čeho si všimnout v celku – funguje pro libovolný počet karet.
  const majNames = cs.filter(c => c.major).map(c => esc(cardName(c))).join(', ');
  if (maj === n) tips.push('<b>Samá velká arkána</b> – jde o zásadní životní období. Ber výklad vážně.');
  else if (n >= 5 && maj * 2 >= n) tips.push(`<b>${maj}× velká arkána z ${n} karet</b> (${majNames}) – to je hodně. Jde o důležité období, ve kterém se rozhoduje o velkých věcech.`);
  else if (maj) tips.push(`<b>${maj}× velká arkána</b> (${majNames}) – tam je jádro výkladu, tyhle karty mají největší váhu.`);
  else tips.push('<b>Žádná velká arkána</b> – jde o běžné, každodenní věci, které máš ve svých rukou.');
  if (sp.groups) {
    // Porovnání skupin pozic (dvě možnosti): kde je víc velké arkány a jaká barva v které převažuje.
    const gm = sp.groups.map(g => g.filter(i => cs[i].major).length);
    if (gm[0] !== gm[1]) { const w = gm[0] > gm[1] ? 0 : 1; tips.push(`<b>Víc velké arkány má ${esc(optName(sp, R, w))}</b> (${gm[w]}× proti ${gm[1 - w]}×) – tahle cesta je pro tebe zásadnější a víc by ti změnila život. Neznamená to, že je lepší.`); }
    sp.groups.forEach((g, gi) => SUITS.forEach(su => { if (g.filter(i => cs[i].suit === su.id).length >= 2) tips.push(`<b>${esc(optName(sp, R, gi))}:</b> převažují ${esc(suitName(su.id).toLowerCase())} – tahle cesta se točí hlavně kolem: ${su.theme}.`); }));
  }
  if (sp.fit) sp.fit.forEach((f, i) => {
    const c = cs[i], p = esc(pos[i][0]);
    if (c.major) tips.push(`<b>${p}: velká arkána</b> (${esc(cardName(c))}) – tady je teď tvoje těžiště, tahle oblast je nejdůležitější.`);
    else if (c.suit === f) tips.push(`<b>${p}: ${esc(suitName(c.suit).toLowerCase())}</b> – tahle barva sem patří, oblast je „ve svém živlu“. Čti kartu přímo.`);
    else tips.push(`<b>${p}: ${esc(suitName(c.suit).toLowerCase())}</b> – do této oblasti teď vstupuje: ${suitOf(c.suit).theme}.`);
  });
  if (sp.creative) {
    const w = cs.filter(c => c.suit === 'w').length, c3 = cs.find(c => c.id === 'm03'), sw = cs[1];
    if (w >= 2) tips.push(`<b>${w}× ${esc(suitName('w').toLowerCase())}</b> – barva ohně a tvoření. Chuť a energie tu jsou, stačí jim dát směr.`);
    else if (!w) tips.push(`<b>Žádné ${esc(suitName('w').toLowerCase())}</b> – oheň tvoření teď nehoří sám od sebe. Nečekej na náladu a začni malým krokem; chuť přijde při práci.`);
    if (c3) tips.push(`<b>${esc(cardName(c3))}</b> je karta tvořivosti a hojnosti – ve výkladu pro tvořivost je to velmi dobré znamení.`);
    if (sw.suit === 's') tips.push('<b>Blok je v hlavě</b> (u „Co mě blokuje“ vyšly meče) – brzdí tě hlavně myšlenky: pochybnosti, srovnávání nebo vnitřní kritik.');
  }
  if (sp.selfcare) {
    // Sebeláska: poháry u potřeby, meče u přísnosti a karty péče o sebe (Císařovna, Síla, Hvězda).
    const care = cs.filter(c => ['m03', 'm08', 'm17'].includes(c.id));
    if (cs[1].suit === 'c') tips.push(`<b>U „${esc(pos[1][0])}“ vyšly ${esc(suitName('c').toLowerCase())}</b> – potřebuješ teď hlavně cit a blízkost: obejmutí, hezké slovo nebo rozhovor s někým, kdo tě má rád.`);
    if (cs[3].suit === 's') tips.push(`<b>U „${esc(pos[3][0])}“ vyšly ${esc(suitName('s').toLowerCase())}</b> – přísnost je hlavně v hlavě, mluví tvůj vnitřní kritik. Zkus si říct, co bys ve stejné situaci řekla dobré kamarádce.`);
    if (care.length) tips.push(`<b>${care.length > 1 ? 'Karty' : 'Karta'} péče o sebe</b> (${care.map(c => esc(cardName(c))).join(', ')}) – ve výkladu pro sebelásku je to velmi dobré znamení: mluví o něze, trpělivosti se sebou a naději.`);
  }
  if (sp.dream) {
    // Výklad ke snu: karty snů a tušení (Velekněžka, Hvězda, Měsíc) nebo hodně pohárů; hodně mečů nebo Devítka mečů = starosti.
    const soft = cs.filter(c => ['m02', 'm17', 'm18'].includes(c.id)), cups = cs.filter(c => c.suit === 'c').length, sw = cs.filter(c => c.suit === 's').length, s9 = cs.find(c => c.id === 's09');
    if (soft.length || cups >= 3) tips.push(`<b>${soft.length ? `${soft.length > 1 ? 'Karty' : 'Karta'} snů a tušení</b> (${soft.map(c => esc(cardName(c))).join(', ')})` : `${cups}× ${esc(suitName('c').toLowerCase())}</b>`} – tenhle sen mluví hlavně řečí citů a tušení. Ber ho vážně.`);
    if (s9 || sw >= 3) tips.push(`<b>${s9 ? esc(cardName(s9)) : `${sw}× ${esc(suitName('s').toLowerCase())}`}</b> – sen nejspíš zpracovává starosti a přetíženou hlavu. Před spaním si dopřej klid a starosti si zkus napsat na papír.`);
  }
  if (sp.elements) {
    const weak = pos.map((p, i) => R.cards[i].rev ? esc(p[0].toLowerCase()) : '').filter(Boolean);
    if (weak.length && weak.length < n) tips.push(`<b>Kde to teď vázne:</b> ${weak.join(', ')} – tady vyšla obrácená karta. ${weak.length > 1 ? 'Tyhle živly si říkají' : 'Tenhle živel si říká'} o víc pozornosti.`);
    // Která barva (živel) je ve výkladu silná a která úplně chybí.
    const cnt = su => cs.filter(c => c.suit === su.id).length, none = SUITS.filter(su => !cnt(su)), nm = su => `${esc(suitName(su.id).toLowerCase())} (${su.element})`;
    SUITS.forEach(su => { const k = cnt(su); if (k >= 2) tips.push(`<b>${k}× ${esc(suitName(su.id).toLowerCase())}</b> – silný je teď u tebe živel <b>${su.element}</b> ${su.emoji}. Točí se kolem něj hodně věcí: ${su.theme}.`); });
    if (!none.length) tips.push('<b>Vyšly všechny čtyři barvy</b> – žádný živel ti teď nechybí. Stačí je sladit, aby táhly stejným směrem.');
    else if (none.length < 3) tips.push(`<b>Mezi kartami chybí ${none.map(nm).join(' a ')}</b> – ${none.length > 1 ? 'tyhle živly teď nejsou slyšet. Zkus si říct, jestli je nezanedbáváš' : 'tenhle živel teď není slyšet. Zkus si říct, jestli ho nezanedbáváš'}: ${none.map(su => su.theme).join('; ')}.`);
  }
  if (sp.work) {
    // Práce a peníze: co která barva znamená právě tady – zmíní se jen ta, která převažuje, nebo úplně chybí.
    const about = { p: 'hmotné věci, peníze a jistotu', w: 'chuť do práce a tvoje vlastní plány', s: 'rozhodování, komunikaci a stres', c: 'vztahy na pracovišti a o to, jestli tě práce naplňuje' };
    const miss = { p: 'peníze a jistota samy o sobě teď nejsou hlavní téma', w: 'chuť do práce a vlastní plány jsou teď stranou – zkus si říct, co tě na práci ještě baví', s: 'není tu velký stres ani těžké rozhodování', c: 'vztahy s lidmi v práci teď nehrají hlavní roli' };
    const cnt = su => cs.filter(c => c.suit === su.id).length, none = SUITS.filter(su => !cnt(su));
    SUITS.forEach(su => { const k = cnt(su); if (k >= 2) tips.push(`<b>${k}× ${esc(suitName(su.id).toLowerCase())}</b> – ve výkladu o práci a penězích to říká, že jde hlavně o ${about[su.id]}.`); });
    if (none.length && none.length < 3) tips.push(`<b>Úplně chybí ${none.map(su => esc(suitName(su.id).toLowerCase())).join(' a ')}</b> – i to je zpráva: ${none.map(su => miss[su.id]).join('; ')}.`);
  }
  if (sp.home) {
    // Domov a rodina: karty domova a pohody; dvě dvorní karty = víc lidí (tři a víc ohlásí obecný postřeh níž).
    const cosy = cs.filter(c => ['c10', 'p10', 'w04', 'm03'].includes(c.id)), ppl = cs.filter(c => !c.major && c.num > 10);
    if (cosy.length) tips.push(`<b>${cosy.length > 1 ? 'Karty' : 'Karta'} domova a pohody</b> (${cosy.map(c => esc(cardName(c))).join(', ')}) – váš domov má pevný základ, na kterém se dá stavět.`);
    if (ppl.length === 2) tips.push(`<b>2× dvorní karta</b> (${ppl.map(c => esc(cardName(c))).join(', ')}) – ve hře je víc lidí a jejich povah. Zkus si říct, koho z domova ti která připomíná.`);
  }
  if (sp.begin) {
    const go = cs.filter(c => c.id === 'm00' || c.id === 'm01' || (!c.major && (c.num === 1 || c.num === 11))), end = cs.filter(c => c.id === 'm21' || (!c.major && c.num === 10));
    if (go.length) tips.push(`<b>Karty začátku</b> (${go.map(c => esc(cardName(c))).join(', ')}) – esa, páže, Blázen a Mág potvrzují, že je na nový začátek správný čas.`);
    if (end.length) tips.push(`<b>Karty dokončení</b> (${end.map(c => esc(cardName(c))).join(', ')}) – desítky a Svět říkají, že je nejdřív potřeba něco dotáhnout nebo uzavřít.`);
  }
  if (sp.travel) {
    // Výklad na cestu: karty cest a pohybu proti kartám klidu.
    const go = cs.filter(c => ['m00', 'm07', 'm21', 'w08', 's06'].includes(c.id) || (!c.major && c.num === 12)), rest = cs.filter(c => ['s04', 'c04', 'm09'].includes(c.id));
    if (go.length) tips.push(`<b>Karty cest a pohybu</b> (${go.map(c => esc(cardName(c))).join(', ')}) – tahle cesta má vítr v zádech.`);
    if (rest.length) tips.push(`<b>Karty klidu</b> (${rest.map(c => esc(cardName(c))).join(', ')}) – bude to spíš o odpočinku a tichu než o honbě za zážitky. Nech si v plánu volné chvíle.`);
  }
  if (sp.days) {
    const dd = cs.map((c, i) => c.major ? esc(pos[i][0].toLowerCase()) : '').filter(Boolean);
    if (dd.length && dd.length < n) tips.push(`<b>Důležité dny týdne:</b> ${dd.join(', ')} – na ty dny vyšla velká arkána, bude se dít něco podstatnějšího než obvykle.`);
  }
  if (sp.months) {
    // Kde se v roce kupí velká arkána (po čtvrtletích).
    const q = [0, 1, 2, 3].map(x => cs.slice(sp.months + x * 3, sp.months + x * 3 + 3).filter(c => c.major).length), top = Math.max(...q), at = q.indexOf(top);
    if (top >= 2 && q.filter(x => x === top).length === 1) tips.push(`<b>Velká arkána se kupí v období ${esc(pos[sp.months + at * 3][2])} až ${esc(pos[sp.months + at * 3 + 2][2])}</b> (${top} ze 3 karet) – to budou nejdůležitější měsíce roku.`);
    const mm = cs.map((c, i) => i >= sp.months && c.major ? esc(pos[i][2]) : '').filter(Boolean);
    if (mm.length && mm.length <= 5) tips.push(`Měsíce s velkou arkánou (${mm.join(', ')}) si v kalendáři označ – tam se bude dít něco podstatného.`);
  }
  const need = n <= 3 ? 2 : Math.max(3, Math.ceil(n * .4));
  SUITS.forEach(su => { const k = cs.filter(c => c.suit === su.id).length; if (k >= need && !sp.work && !sp.elements) tips.push(`<b>Převažují ${esc(suitName(su.id).toLowerCase())}</b> (${k}×, ${su.element}) – výklad se točí hlavně kolem: ${su.theme}.`); });
  if (n >= 7) {
    const none = SUITS.filter(su => !cs.some(c => c.suit === su.id));
    if (none.length && none.length < 3) tips.push(`<b>Úplně chybí ${none.map(su => esc(suitName(su.id).toLowerCase())).join(' a ')}</b> – i to je zpráva. Tohle téma teď buď nehraje roli, nebo mu nevěnuješ pozornost: ${none.map(su => su.theme).join('; ')}.`);
  }
  const nums = {}; cs.filter(c => !c.major && c.num <= 10).forEach(c => (nums[c.num] = (nums[c.num] || 0) + 1));
  Object.entries(nums).forEach(([num, k]) => { if (k >= 2) tips.push(`<b>Stejné číslo ${k}×</b> (${esc(RANKS[num - 1].toLowerCase())}) – jeho téma je silné: ${NUMBER_MEANING[num - 1]}.`); });
  const court = cs.filter(c => !c.major && c.num > 10);
  if (court.length >= (n > 5 ? 3 : 2)) tips.push(`<b>${court.length}× dvorní karta</b> (${court.map(c => esc(cardName(c))).join(', ')}) – ve hře je víc lidí, nebo víc tvých vlastních rolí.`);
  const rv = R.cards.filter(k => k.rev).length;
  if (rv && rv * 2 > n) tips.push(`<b>Většina karet je obrácená</b> (${rv} z ${n}) – hodně věcí je teď zadržených nebo se odehrává uvnitř tebe. Možná je čas spíš zpomalit než tlačit.`);
  else if (rv) tips.push(`<b>${rv}× obrácená karta</b> – tam je energie zadržená, přehnaná, nebo se odehrává uvnitř.`);
  tips.push(`Zkus z karet složit jeden příběh a říct ho vlastními slovy${n > 3 ? '' : ' jako jednu větu'}. Teprve potom ho porovnej se souhrnem nahoře.`);
  return tips;
}
// ---------- Souhrn výkladu ----------
// Krátký souvislý text složený z připravených vět: podle rolí pozic (pole „sum“ v SPREADS) a podle vět ke kartám (CARD_SUM v cards.js).
// Pro stejné karty vyjde vždy stejný text – varianty vět se vybírají podle vytažených karet, ne náhodou.
const SUM_TONE = { y: 1, m: 0, n: -1, ry: -.5, rn: .5 };
const SUM_SUIT = { w: 'jde hlavně o chuť jednat a o tvoje plány', c: 'jde hlavně o city a vztahy', s: 'jde hlavně o myšlenky, slova a rozhodování', p: 'jde hlavně o práci, peníze a praktické věci' };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1), decap = s => s.charAt(0).toLowerCase() + s.slice(1);
const sumDash = t => (t.includes(' – ') ? ': ' : ' – ') + t; // pomlčka před textem karty; má-li text vlastní pomlčku, dvojtečka
const listAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' a ' + a[a.length - 1];
// Role pozic. leads = úvody věty ({k} = „karta Název“ jako podmět; bez {k} následuje dvojtečka a text karty);
// adv = dosazuje se rada (infinitiv) místo tématu;  pol = jakou kartu role čeká (1 příjemnou, -1 těžkou) – když vyjde opačná,
// použije se věta „U pozice … vyšla těžší/lehká/obrácená karta“ a poznámka z miss (up = vzpřímená, rev = obrácená);
// hard = poznámka, když na pozici bez očekávání vyjde těžká karta.
const SUM_ROLES = {
  pos: { leads: [] },
  core: { leads: ['V jádru jde o tohle', 'Středem výkladu je {k}', 'Všechno se tu točí kolem jedné věci'] },
  past: { leads: ['Za sebou máš tohle', 'Vychází to z toho, co ukazuje {k}'] },
  now: { leads: ['Teď stojíš tady', 'Přítomnost popisuje {k}'] },
  future: { leads: ['Před tebou je tohle', 'Co přichází, naznačuje {k}'] },
  self: { leads: ['Ty sama do toho vnášíš tohle', 'Tebe tu zastupuje {k}'] },
  other: { leads: ['Ten druhý se ti jeví takhle', 'Toho druhého zastupuje {k}'] },
  around: { leads: ['Okolí do toho vnáší tohle', 'Lidi kolem tebe zastupuje {k}'] },
  hidden: { leads: ['V pozadí působí tohle', 'Pod povrchem pracuje {k}'] },
  hope: { leads: ['Tvoje naděje i obavy se točí kolem tohohle', 'Naděje a obavy vystihuje {k}'] },
  theme: { leads: ['Hlavní téma', 'Celé to zastřešuje {k}'], hard: ['Ber to jako úkol toho období, ne jako jeho rozsudek.'] },
  feel: { leads: ['Zůstal v tobě tenhle pocit'] },
  advice: { adv: 1, leads: ['Rada zní', 'Karty radí', 'Jako rada tu leží {k}'] },
  step: { adv: 1, leads: ['Dobrý první krok', 'Začít můžeš takhle'] },
  need: { adv: 1, leads: ['Nejvíc teď potřebuješ'] },
  give: { adv: 1, leads: ['Přispět můžeš tímhle'] },
  lesson: { adv: 1, leads: ['Naučila ses tohle'] },
  pack: { adv: 1, leads: ['S sebou si vezmi tenhle postoj'] },
  help: { pol: 1, leads: ['Opřít se můžeš o tohle', 'Na tvé straně je tohle', 'Pomáhá ti {k}'],
    miss: { up: ['I tohle se dá použít jako opora – víš díky tomu, s čím počítat.', 'Opora je to nezvyklá, ale je: ukazuje, kde budeš potřebovat pomoc.'], rev: ['Tahle opora je teď oslabená a potřebuje nejdřív trochu péče.', 'O tohle se zatím nedá opřít naplno – nejdřív to chce posílit.'] } },
  gift: { pol: 1, leads: ['Nabízí se ti tohle', 'Dar přináší {k}'],
    miss: { up: ['Jako dárek to nevypadá, ale i z toho si můžeš něco vzít.', 'Je to dar nenápadný – ukáže se až časem.'], rev: ['Zatím to přichází jen napůl.', 'Dar té karty je zatím zadržený a chce čas.'] } },
  done: { pol: 1, leads: ['Povedlo se tohle'],
    miss: { up: ['Možná je úspěchem už to, že jsi tím prošla.', 'I to se počítá: ustála jsi něco těžkého.'], rev: ['Je to místo, které se zatím nepovedlo dotáhnout – i to, že ho vidíš, se počítá.', 'Tady to zatím vázne; ocenit se dá už to, že to vidíš a umíš pojmenovat.'] } },
  keep: { pol: 1, leads: ['Dál si neseš tohle', 'S sebou si bereš to, co ukazuje {k}'],
    miss: { up: ['I těžká zkušenost je něco, z čeho se dá čerpat.', 'Neseš si to dál jako poučení, ne jako zátěž.'], rev: ['Vezmi si z toho hlavně poučení: tohle chce příště víc péče.'] } },
  goal: { pol: 1, leads: ['Přeješ si tohle', 'Tvůj záměr vystihuje {k}'],
    miss: { up: ['Přání a obava tu jdou ruku v ruce.', 'Možná si nejdřív potřebuješ přiznat, co tě na tom tíží.'], rev: ['Záměr tu je, jen mu zatím něco bere dech.'] } },
  bond: { pol: 1, leads: ['Spojuje vás tohle'],
    miss: { up: ['Spojuje vás i to těžké, čím spolu procházíte.'], rev: ['To, co vás drží, je teď oslabené a potřebuje péči.'] } },
  out: { pol: 1, leads: ['Směřuje to k tomuhle', 'Na konci téhle cesty je zatím vidět tohle', 'Směr ukazuje {k}'],
    miss: { up: ['Je to směr, ne rozsudek – změnit ho můžeš tím, co uděláš teď.', 'Neber to jako hotovou věc: ukazuje to jen, kam vede dosavadní cesta.'], rev: ['Dobrý konec je zatím zadržený – chce to čas a tvůj díl práce.', 'Směr není špatný, jen se k němu jde pomaleji.'] } },
  block: { pol: -1, leads: ['V cestě ti stojí tohle', 'Brzdí tě hlavně tohle', 'Největší překážku ukazuje {k}'],
    miss: { up: ['Velká zeď to není – spíš si hlídej, aby ti tohle dobré nezakrylo zbytek.', 'Brzda je tedy menší, než se možná bojíš.'], rev: ['To těžké tu už slábne.', 'Tahle překážka je na ústupu.'] } },
  gap: { pol: -1, leads: ['Rozděluje vás tohle'],
    miss: { up: ['Velká propast to není – spíš něco dobrého, co čeká na vyslovení.'], rev: ['Tohle napětí už povoluje.'] } },
  release: { pol: -1, leads: ['Pustit máš tohle', 'K odložení je tu {k}'],
    miss: { up: ['I dobrého se někdy držíme déle, než nám slouží.', 'Nemusíš se toho vzdát – stačí to přestat svírat.'], rev: ['To těžké, co za tím bylo, už odchází – stačí to nechat jít.'] } },
  strict: { pol: -1, leads: ['Moc přísná jsi na sebe tady'],
    miss: { up: ['Možná jsi přísná právě tam, kde se ti daří – a chceš po sobě ještě víc.'], rev: ['Přísnost tu už povoluje.'] } },
  challenge: { pol: -1, leads: ['Čeká tě výzva'],
    miss: { up: ['Výzva tedy nevypadá hrozivě – možná jde hlavně o to, dovolit si to dobré přijmout.'], rev: ['To těžké na té výzvě už slábne.'] } },
};
// Porovnání dvou pozic. Klíč = vyznění první a druhé karty (p = lehká, n = těžká), o = aspoň jedna z nich je neutrální; {A}, {a}, {b} = názvy pozic.
const SUM_CMP = {
  helpblock: { o: 'Opora a překážka jsou zhruba v rovnováze – rozhodne, čemu z toho dáš víc pozornosti.', pp: 'Opora je pevná a brzda nevelká – poměr sil je na tvé straně.', pn: 'Máš se o co opřít a překážka je skutečná. Ber je jako dvojici: s tím prvním jdi na to druhé.', np: 'Brzda není velká, ale ani opora teď není silná – nic tě nezastaví, jen tě to samo neponese.', nn: 'To, co brzdí, teď váží víc než to, co pomáhá. Nečekej, že se to vyřeší samo – o to víc záleží na tom, co uděláš ty.' },
  goalout: { o: 'Cíl a výsledek si neodporují, ale ani se úplně nekryjí – hodně ještě záleží na tom, co uděláš ty.', pp: 'Tvoje přání a směr, kterým se věci ubírají, se potkávají – jdeš tam, kam chceš.', pn: 'Mezi tím, co si přeješ, a tím, kam to zatím vede, je mezera. Ve svých rukou máš vlastní postoj – tam se dá směr změnit.', np: 'Zajímavé je, že to směřuje k lepšímu, než s čím sama počítáš. Možná si můžeš dovolit chtít víc.', nn: 'Cíl ani výsledek teď nejsou lehké karty: je to delší cesta a vyplatí se po ní jít malými kroky.' },
  nowout: { o: 'Od dneška k výsledku se toho samo moc nezmění – směr určíš tím, jak naložíš s radou.', pp: 'Od dneška k výsledku vede plynulá cesta – stačí pokračovat.', pn: 'Teď je ti lépe, než kam to zatím směřuje. Vezmi radu vážně, dokud máš sílu něco změnit.', np: 'Mezi dneškem a výsledkem je skok k lepšímu: něco se cestou obrátí, a rada říká co.', nn: 'Dnešek ani výsledek nejsou lehké; změna tu nepřijde sama a začíná u rady.' },
  selfother: { o: 'Vaše karty se nepřetahují, jen každá mluví o něčem jiném.', pp: 'Obě vaše karty jsou vlídné – stojíte ve vztahu na podobném místě.', pn: 'Tobě je ve vztahu teď lehčeji než tomu druhému – aspoň tak, jak ho vidíš ty.', np: 'Ten druhý ti připadá ve větší pohodě, než jak se cítíš ty sama. Stojí za to mu to říct.', nn: 'Ani jedna z vašich karet není lehká: oba si teď do vztahu nesete svou zátěž.' },
  bondgap: { o: 'Mezi tím, co spojuje, a tím, co rozděluje, je to teď vyrovnané.', pp: 'To, co vás spojuje, je silné, a to, co stojí mezi vámi, není velké – to je dobrý základ.', pn: 'Pouto je pevné a to, co stojí mezi vámi, je skutečné. O to první se dá opřít, až se to druhé otevře.', np: 'To, co mezi vámi stojí, není velké – víc péče teď potřebuje to, co vás má držet.', nn: 'To, co rozděluje, je teď hlasitější než to, co spojuje. O to víc má smysl začít malým krokem.' },
  giftchallenge: { o: 'Dar a výzva jsou si blízko – možná je to jedna a tatáž věc ze dvou stran.', pp: 'Dar je štědrý a výzva nevypadá hrozivě – tohle období ti přeje.', pn: 'Dar a výzva patří k sobě: to první ti pomůže právě s tím druhým.', np: 'Výzva není těžká; spíš půjde o to, najít dar tam, kde na první pohled není vidět.', nn: 'Dar i výzva jsou náročnější karty – bude to období, které tě hodně naučí.' },
  releasekeep: { o: 'Mezi tím, co pustit, a tím, co nést dál, není ostrá hranice – rozhodni podle toho, co ti dává sílu.', pp: 'Pustit i nést si máš dobré věci – vybíráš tedy mezi dobrým a ještě lepším.', pn: 'Je to zvláštní dvojice: pouštíš to lehčí a neseš si to těžší. Zkus si říct, k čemu ti to těžší ještě má být.', np: 'Dohromady to dává smysl: odložíš to těžké a uvolní se ti ruce pro to dobré.', nn: 'Ani jedno není lehké – o to víc záleží na tom, abys nenesla dál víc, než musíš.' },
  giveneed: { o: 'Mezi dáváním a braním tu není velký rozdíl.', pp: 'Dávání a braní jsou tu v rovnováze.', pn: 'Dávat ti jde lehčeji než říct si o své – nezapomínej na sebe.', np: 'Pro sebe toho chceš málo, těžší je teď dávat – nepřepínej se.', nn: 'Dávat i říkat si o své je teď těžké; začni tím menším z obojího.' },
  trip: { o: 'Vrátíš se v podobné náladě, v jaké vyrážíš – jen o zkušenost bohatší.', pp: 'Vyrážíš v dobré náladě a v dobré se i vrátíš.', pn: 'Vyrážíš lehce a vrátíš se s něčím k přemýšlení – cesta tě něco naučí.', np: 'Vyrážíš s tíhou, ale přivezeš si něco lehčího: cesta ti udělá dobře.', nn: 'Úplně lehká cesta to nebude, ale i taková něco dá – nepřeplňuj si plán.' },
  care: { o: 'Ocenění a přísnost jsou teď zhruba v rovnováze – přidej na stranu ocenění.', pp: 'Ocenění je tu silnější než přísnost – zkus mu věřit.', pn: 'Máš co ocenit, a přesto jsi na sebe přísná: až si zase začneš něco vyčítat, vzpomeň si na to první.', np: 'Přísnost není velká, jen ocenění teď přichází ztuha – o to víc si ho dopřej.', nn: 'Přísnost je teď hlasitější než ocenění. Právě proto tu je laskavý krok.' },
  balance: { o: ['{A} a {b} si teď nepřekážejí, ale ani se moc nepodporují.', '{A} a {b} stojí vedle sebe bez velkého napětí.'], pp: ['{A} a {b} táhnou stejným směrem.', '{A} a {b} jsou spolu v souladu.'],
    pn: ['{A} má teď víc síly než {b} – {b} si říká o pozornost.', '{A} teď vede a {b} zůstává pozadu.'], np: ['{B} má teď víc síly než {a} – {a} si říká o pozornost.', '{B} teď vede a {a} zůstává pozadu.'],
    nn: ['{A} ani {b} teď nemají moc síly – obojímu dopřej péči.', '{A} i {b} potřebují nabrat sílu.'] },
  // Minulost × budoucnost: jde nálada nahoru, nebo dolů?
  trend: (a, b) => b.val > a.val ? (a.val < 0 ? 'Nálada jde od těžšího k lehčímu – to nejhorší je nejspíš za tebou.' : 'Nálada se cestou zvedá – směřuje to k lehčímu.')
    : b.val < a.val ? (b.val < 0 ? 'Nálada cestou těžkne: vyplatí se připravit na to, co přichází, už teď.' : 'Po lehčím období přichází klidnější a vážnější – počítej s tím.')
    : b.val > 0 ? 'Začátek i konec téhle cesty jsou lehké karty – směr je dobrý.' : 'Mezi minulostí a budoucností se toho moc nemění – změnu sem musíš vnést ty.',
};
// Podklady pro souhrn: karty s větami, vyzněním a názvem pozice; x = rozpracovaný výklad nebo záznam deníku.
function sumCtx(key, x) {
  const sp = SPREADS[key], pos = spreadPos(key, x), seed = key + x.cards.map(k => k.id + (k.rev ? 'r' : '')).join('');
  const pick = (arr, salt) => { let h = 2166136261; const s = seed + '|' + salt; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; return arr[(h >>> 0) % arr.length]; };
  const cs = x.cards.map((k, i) => {
    const c = BY_ID[k.id], t = CARD_SUM[k.id] || [], rev = !!k.rev, lean = leanOf(k), sg = (t[4] || '')[rev ? 1 : 0];
    const yn = SUM_TONE[lean], sign = sg === '+' ? 1 : sg === '-' ? -1 : sg === '0' ? 0 : Math.sign(yn), name = esc(cardName(c));
    return { c, rev, lean, sign, major: !!c.major, val: sign * (yn === sign ? 1 : .5), name, // plná váha jen tehdy, když tabulka ano–ne (YN) říká totéž co věta karty
      pos: esc(pos[i][0]),
      np: esc((rev ? t[2] : t[0]) || (rev ? 'zadržené nebo obrácené dovnitř: ' : '') + c.kw), adv: esc((rev ? t[3] : t[1]) || 'vzít si z té karty to, co ti teď pomůže'),
      n: `(<b>${name}</b>${rev ? ' obráceně' : ''})`, k: `${rev ? 'obrácená ' : ''}karta <b>${name}</b>` };
  });
  const n = cs.length, avg = cs.reduce((a, d) => a + d.val, 0) / n;
  const q = sp.hidden ? '' : String(x.question || '').trim(), who = String(x.who || '').trim();
  const qq = q ? `K otázce „${esc(q.length > 110 ? q.slice(0, 107).trim() + '…' : q)}“` : '', ww = who ? `výklad pro: <b>${esc(who)}</b>` : '';
  const T = { key, x, sp, pos, cs, n, pick, avg, qq, ww };
  // Úvod: otázka a „pro koho“ před větou (věta začíná velkým písmenem).
  T.open = rest => qq ? `${qq}${ww ? ` (${ww})` : ''}: ${decap(rest)}` : ww ? `${cap(ww)}. ${rest}` : rest;
  // Úvodní věta o celkovém vyznění + jeden postřeh (obrácené karty, velká arkána, převaha barvy).
  T.intro = () => {
    const maj = cs.filter(d => d.major).length, rv = cs.filter(d => d.rev).length;
    const tone = avg >= .35 ? pick(['Celkově je to vlídný výklad – většina karet ti přeje.', 'Karty vyznívají převážně příznivě.', 'Vyznění je světlé – dobrých karet je tu víc než těžkých.'], 'tone')
      : avg <= -.3 ? pick(['Je to náročnější výklad – karty mluví o těžkostech, ale ukazují i, co s nimi.', 'Vyznění je vážnější – těžkých karet je tu víc než lehkých.', 'Lehké čtení to není, ale právě takové výklady bývají nejužitečnější.'], 'tone')
      : pick(['Vyznění je smíšené – světlo a stín tu leží vedle sebe.', 'Karty nejsou jednoznačné – něco ti přeje a něco brzdí.', 'Je to výklad se dvěma tvářemi, lehčí i těžší.'], 'tone');
    let note = '';
    if (n >= 3) {
      const su = SUITS.map(s => [s, cs.filter(d => d.c.suit === s.id).length]).sort((a, b) => b[1] - a[1])[0];
      if (rv * 2 > n) note = 'Většina karet vyšla obráceně: hodně věcí je teď zadržených nebo se odehrává uvnitř tebe, takže spíš zpomal, než abys tlačila.';
      else if (maj === n) note = 'Samá velká arkána říká, že jde o zásadní životní téma.';
      else if (maj * 2 >= n) note = `Velké arkány je tu hodně (${maj} z ${n} karet) – jde o důležité období, ne o drobnost.`;
      else if (su[1] >= Math.max(2, Math.ceil(n * .4))) note = `Převažují ${esc(suitName(su[0].id).toLowerCase())} – ${SUM_SUIT[su[0].id]}.`;
      else if (!maj && n >= 4) note = 'Velká arkána nevyšla žádná: jsou to každodenní věci, které máš ve svých rukou.';
    }
    return T.open(tone) + (note ? ' ' + note : '');
  };
  return T;
}
// Jedna věta o jedné pozici podle její role.
function sumRole(T, role, i, lead) {
  const r = SUM_ROLES[role] || SUM_ROLES.pos, d = T.cs[i], txt = r.adv ? d.adv : d.np, salt = role + i;
  if (r.pol && d.sign === -r.pol) {
    const open = T.pick(['U pozice „{p}“ vyšla', 'Na místě „{p}“ leží', 'Pozici „{p}“ obsadila'], 'o' + salt).replace('{p}', d.pos);
    return `${open} ${d.rev ? 'obrácená' : r.pol > 0 ? 'těžší' : 'lehká'} karta <b>${d.name}</b>: ${txt}. ${T.pick(r.miss[d.rev ? 'rev' : 'up'], 'm' + salt)}`;
  }
  const l = Array.isArray(lead) ? T.pick(lead, 'l' + salt) : lead || (r.leads.length ? T.pick(r.leads, 'l' + salt) : d.pos);
  return (l.includes('{k}') ? `${cap(l.replace('{k}', d.k))}${sumDash(txt)}.` : `${l}: ${txt} ${d.n}.`) + (r.hard && d.sign < 0 ? ' ' + T.pick(r.hard, 'h' + salt) : '');
}
function sumCmp(T, type, i, j) {
  const a = T.cs[i], b = T.cs[j], t = SUM_CMP[type]; if (!t || !a || !b) return '';
  const v = typeof t === 'function' ? t(a, b) : t[a.val && b.val ? (a.val > 0 ? 'p' : 'n') + (b.val > 0 ? 'p' : 'n') : 'o'], s = Array.isArray(v) ? v[i % v.length] : v; // víc variant: střídají se podle pozice
  return s.replace(/\{A\}/g, cap(a.pos)).replace(/\{B\}/g, cap(b.pos)).replace(/\{a\}/g, a.pos.toLowerCase()).replace(/\{b\}/g, b.pos.toLowerCase())
    + (a.major && b.major ? ' Obě karty jsou z velké arkány – tady je těžiště výkladu.' : '');
}
// Oblasti vedle sebe (tělo–mysl–duše, čakry, živly): kde to proudí, kde vázne a co s tím.
function sumAreas(T, idx) {
  const cs = T.cs, nm = i => cs[i].pos.toLowerCase(), ok = idx.filter(i => cs[i].val > 0), bad = idx.filter(i => cs[i].val < 0), out = [];
  if (ok.length) out.push(`Dobře na tom ${ok.length === 1 ? 'je' : 'jsou'}: ${listAnd(ok.map(nm))}.`);
  if (bad.length) out.push(`O pozornost si ${bad.length === 1 ? 'říká' : 'říkají'}: ${listAnd(bad.map(nm))}.`);
  if (!ok.length && !bad.length) out.push('Žádná oblast výrazně nevybočuje – je to vyrovnaný obrázek.');
  const lo = idx.reduce((a, i) => cs[i].val < cs[a].val ? i : a), hi = idx.reduce((a, i) => cs[i].val > cs[a].val ? i : a);
  T.used = [cs[lo].val < 0 ? lo : -1, cs[hi].val > 0 ? hi : -1]; // o těchhle pozicích už byla řeč – další věta o nich se vynechá
  if (cs[lo].val < 0) out.push(`Nejvíc péče si žádá „${cs[lo].pos}“${sumDash(cs[lo].np)} ${cs[lo].n}. Pomůže ti ${cs[lo].adv}.`);
  else if (ok.length) out.push('Nic tu vyloženě nevázne.');
  if (cs[hi].val > 0 && hi !== lo) out.push(`Nejvíc síly teď má „${cs[hi].pos}“${sumDash(cs[hi].np)} ${cs[hi].n}.`);
  const maj = idx.filter(i => cs[i].major);
  if (maj.length && maj.length <= 2 && maj.length < idx.length) out.push(`Velká arkána (${listAnd(maj.map(nm))}) ukazuje, kde je teď těžiště.`);
  return out;
}
// Rozložení, která se nedají složit po jednotlivých pozicích. Každé vrací hotové odstavce.
const SUM_SPECIAL = {
  one(T, day) {
    const d = T.cs[0];
    const first = day ? `Dnes tě provází ${d.k}: ${d.np}.` : T.qq ? `${T.qq}${T.ww ? ` (${T.ww})` : ''} ti odpovídá ${d.k}: ${d.np}.` : `${T.ww ? cap(T.ww) + '. ' : ''}Odpovídá ti ${d.k}: ${d.np}.`;
    const tone = d.val > 0 ? (d.rev ? 'Vyšla obráceně a to těžké v ní slábne – vyznívá to jako opatrná úleva.' : T.pick(day ? ['Na dnešek je to vlídná karta.', 'Den má dobré vyhlídky.'] : ['Vyznívá to příznivě.', 'Je to vlídná odpověď.'], 't'))
      : d.val < 0 ? (d.rev ? 'Vyšla obráceně: to dobré v ní je zatím zadržené nebo se odehrává spíš uvnitř tebe.' : T.pick(['Lehká karta to není, ale je poctivá – ber ji jako upozornění, ne jako hrozbu.', 'Je to vážnější karta; neříká, že to dopadne špatně, jen čemu věnovat pozornost.'], 't'))
      : d.rev ? 'Vyšla obráceně – její téma je teď oslabené nebo se odehrává uvnitř tebe.' : 'Nestraní dobrému ani zlému – ukazuje spíš, čemu teď věnovat pozornost.';
    const big = d.major && !day ? ' Je z velké arkány, takže jde o důležitou věc, ne o drobnost.' : '';
    const adv = day ? `Na dnešek z toho plyne jedna rada: ${d.adv}.` : T.pick([`Jako rada z toho plyne: ${d.adv}.`, `Co s tím? ${cap(d.adv)}.`], 'a');
    return [`${first} ${tone}${big} ${adv}`];
  },
  day(T) { return SUM_SPECIAL.one(T, true); },
  // Ano–ne: musí souhlasit s barevným rámečkem (v deníku se bere uložený příklon).
  yn(T) {
    const a = T.cs[0], b = T.cs[1], L = LEAN[T.x.lean] ? T.x.lean : a.lean, pos = L === 'y' || L === 'rn', neg = L === 'n' || L === 'ry';
    const head = { y: 'Odpověď se kloní k „spíše ano“.', n: 'Odpověď se kloní k „spíše ne“.', m: 'Odpověď zatím není rozhodnutá – první karta nestraní žádné možnosti.', ry: 'Odpověď se kloní k „spíše ne“, nebo aspoň „zatím ne“.', rn: 'Odpověď se kloní k „spíše ano“, ale s výhradou.' }[L];
    const why = { y: 'Věci jsou ti teď nakloněné.', n: 'Teď tomu spíš není přáno, nebo na to ještě není čas.', m: 'Hodně záleží na tom, co uděláš ty.', ry: 'Dobrá energie té karty je zadržená, proto ta zdrženlivost.', rn: 'To těžké, o čem karta mluví, slábne – proto opatrné ano.' }[L];
    const adv = pos ? `Aby to dopadlo dobře, radí ${b.k}: ${b.adv}.` : neg ? `Co tedy místo toho? ${cap(b.k)} radí: ${b.adv}.` : `Čím můžeš misky vah naklonit? ${cap(b.k)} radí: ${b.adv}.`;
    const fit = pos && b.val < 0 ? 'Rada je z těžších karet – i příznivá odpověď bude chtít kus práce.' : neg && b.val > 0 ? 'Rada je naštěstí vlídná karta: i když se odpověď kloní k „ne“, cesta dál tu je.' : '';
    return [[T.open(head), `${cap(a.k)} mluví o tomhle: ${a.np}. ${why}`, adv, fit, 'Je to příklon, ne jistota – rozhodnutí je na tobě.'].filter(Boolean).join(' ')];
  },
  week(T) {
    const cs = T.cs, last = cs[T.n - 1], idx = cs.map((d, i) => i), day = i => esc(T.pos[i][0].split(' ')[0].toLowerCase());
    const light = idx.filter(i => cs[i].val > 0), heavy = idx.filter(i => cs[i].val < 0), maj = idx.filter(i => cs[i].major), out = [];
    out.push(light.length ? `Nejvíc ti ${light.length === 1 ? 'přeje' : 'přejí'}: ${listAnd(light.map(day))}.` : 'Vyloženě lehký den tu není – rozlož si síly rovnoměrně.');
    out.push(heavy.length ? `Náročnější ${heavy.length === 1 ? 'může být' : 'můžou být'}: ${listAnd(heavy.map(day))} – na ${heavy.length === 1 ? 'ten den' : 'ty dny'} si toho neber moc.` : 'Žádný den nevypadá vyloženě těžce.');
    if (maj.length && maj.length <= 3) out.push(`Velká arkána vyšla na ${maj.length === 1 ? 'den' : 'dny'}: ${listAnd(maj.map(day))} – tam se bude dít něco podstatnějšího.`);
    const w = heavy.length ? heavy.reduce((a, i) => cs[i].val < cs[a].val ? i : a) : -1;
    out.push(w < 0 ? `Do týdne si vezmi radu první karty: ${cs[0].adv}.` : `Pro nejtěžší den (${day(w)}) si vezmi radu jeho karty: ${cs[w].adv} ${cs[w].n}.`);
    return [`${T.intro()} Týden otevírá ${cs[0].k}${sumDash(cs[0].np)}. Uzavírá ho ${last.k}${sumDash(last.np)}.`, out.join(' ')];
  },
  year(T) {
    const cs = T.cs, m0 = T.sp.months, y = cs[0], mon = i => esc(T.pos[i][0].split(' ')[0].toLowerCase()), qs = [];
    for (let a = m0; a + 2 < T.n; a += 3) {
      const ix = [a, a + 1, a + 2], s = ix.reduce((t, i) => t + cs[i].val, 0);
      const key = ix.find(i => cs[i].major) || ix.reduce((b, i) => Math.abs(cs[i].val) > Math.abs(cs[b].val) ? i : b);
      const mood = s >= 1 ? T.pick(['přející čtvrtletí', 'lehčí období'], 'q' + a) : s <= -1 ? T.pick(['náročnější čtvrtletí', 'období, které dá zabrat'], 'q' + a) : T.pick(['střídavé čtvrtletí', 'období bez velkých výkyvů'], 'q' + a);
      qs.push(`<b>${cap(mon(a))} až ${mon(a + 2)}:</b> ${mood}; ${s >= 1 && cs[key].val < 0 ? 'pozor jen na' : s <= -1 && cs[key].val > 0 ? 'světlým bodem je' : 'nejvýrazněji vychází'} ${mon(key)}${sumDash(cs[key].np)} ${cs[key].n}.`);
    }
    const ms = cs.map((d, i) => i).slice(m0), good = ms.filter(i => cs[i].val >= 1).slice(0, 5), hard = ms.filter(i => cs[i].val <= -1).slice(0, 5), end = [];
    if (good.length) end.push(`Nejvíc ti ${good.length === 1 ? 'přeje' : 'přejí'}: ${listAnd(good.map(mon))}.`);
    if (hard.length) end.push(`Víc sil si šetři na: ${listAnd(hard.map(mon))}.`);
    end.push('Nesnaž se pochopit celý rok najednou – vracej se k němu měsíc po měsíci.');
    return [`${T.intro()} Celým rokem tě provází ${y.k}${sumDash(y.np)}. Její rada na celý rok: ${y.adv}.`, qs.join(' '), end.join(' ')];
  },
  // Rozhodování: dvě cesty vedle sebe (groups = pozice [co nabízí, co stojí, kam vede] pro každou možnost).
  ab(T) {
    const cs = T.cs, sp = T.sp, g = sp.groups, me = cs[0];
    const nm = i => T.x.opts && T.x.opts[i] ? `možnost „${esc(optName(sp, T.x, i))}“` : esc(decap(sp.opts[i]));
    const path = gi => {
      const [o, c, l] = g[gi].map(i => cs[i]);
      return [o.sign < 0 ? `${cap(nm(gi))} toho na první pohled nabízí málo – na místě nabídky leží ${o.rev ? 'obrácená' : 'těžší'} karta <b>${o.name}</b>: ${o.np}.` : `${cap(nm(gi))} nabízí tohle: ${o.np} ${o.n}.`,
        c.sign > 0 ? `Cena je nízká – na jejím místě leží ${c.rev ? 'obrácená' : 'lehká'} karta <b>${c.name}</b>: ${c.np}.` : `Stát tě bude tohle: ${c.np} ${c.n}.`,
        l.sign < 0 ? `Vede ale k těžšímu místu: ${l.np} ${l.n}.` : `A vede k tomuhle: ${l.np} ${l.n}.`].join(' ');
    };
    const sum = gi => g[gi].reduce((t, i) => t + cs[i].val, 0), d = sum(0) - sum(1), w = d > 0 ? 0 : 1, e = cs[g[0][2]].val - cs[g[1][2]].val;
    const cmp = Math.abs(d) >= 1 ? `Lehčeji teď vyznívá ${nm(w)}. Neznamená to, že je správná – jen že tě nejspíš bude stát méně sil.${Math.abs(e) >= 1 && (e > 0 ? 0 : 1) !== w ? ` Pozor ale na konec cesty: k lepšímu místu vede spíš ${nm(1 - w)}.` : ''}`
      : 'Obě cesty vyznívají podobně – karty tu za tebe nerozhodnou. Vyber podle toho, co je důležité tobě.';
    return [`${T.open('Karty tu kladou dvě cesty vedle sebe.')} Ty sama v tom teď stojíš takhle: ${me.np} ${me.n}.`, path(0), path(1), `${cmp} Karty neurčují, kterou cestu zvolit – ukazují jen, co která obnáší.`];
  },
};
// Souhrn jako odstavce. plain = bez rolí: pozice po řadě a celkové vyznění (pojistka pro rozložení bez pole „sum“).
function summaryParas(key, x, plain) {
  const T = sumCtx(key, x), sp = T.sp;
  const parts = (!plain && sp.sum) || (T.n === 1 ? [['one']] : T.cs.map((d, i) => ['pos', i]));
  if (SUM_SPECIAL[parts[0][0]]) return SUM_SPECIAL[parts[0][0]](T);
  const split = parts.includes('|'), paras = [[T.intro()]];
  if (split) paras.push([]);
  let count = 0;
  const add = s => { if (s) { paras[paras.length - 1].push(s); count++; } };
  parts.forEach(p => {
    if (p === '|') paras.push([]);
    else if (p[0] === 'cmp') add(sumCmp(T, p[1], p[2], p[3]));
    else if (p[0] === 'areas') sumAreas(T, p[1]).forEach(add);
    else if (!(T.used || []).includes(p[1])) add(sumRole(T, p[0], p[1], p[2]));
  });
  const end = (!plain && sp.sumEnd) || (count < 6 ? T.pick(['Ber to jako pohled, ne jako předpověď – rozhodnutí je na tobě.', 'Karty ukazují směr, ne hotovou věc; poslední slovo máš ty.', 'Nic z toho není dané: je to obrázek dneška a ty do něj můžeš zasáhnout.'], 'end') : '');
  if (end) { if (split) paras.push([]); add(end); }
  return paras.filter(p => p.length).map(p => p.join(' '));
}
function summaryHTML(key, x) {
  let ps = [];
  try { ps = summaryParas(key, x); } catch (e) { try { ps = summaryParas(key, x, true); } catch (e2) { ps = []; } }
  if (!ps.length) return '';
  return `<div class="panel glow"><h3>📜 Souhrn výkladu</h3>${ps.map(p => `<p>${p}</p>`).join('')}
    <p class="small muted" style="margin-bottom:0">Souhrn je pomůcka složená z připravených vět podle karet, které vyšly.${x.who ? ' Kde říká „ty“, myslí člověka, pro kterého vykládáš.' : ''} Tvoje vlastní slova a poznámky mají větší váhu.</p></div>`;
}

// Nakreslí rozložení. pos = pozice ze spreadPos(), inner(i) = karta na pozici i, under(i) = text pod kartou (jen u malých rozložení v řadě).
function spreadHTML(sp, pos, inner, under) {
  const lay = sp.layout;
  const lbl = (i, cls = '') => `<div class="lbl${cls}">${lay && !lay.nonum ? `<span class="n"${pos[i][3] ? ` style="background:${pos[i][3]}"` : ''}>${i + 1}</span>` : ''}${esc(pos[i][2] || pos[i][0])}</div>`;
  if (!lay) return `<div class="spread${pos.length === 1 ? ' one' : ''}">${pos.map((p, i) => `<div class="pos">${lbl(i)}${inner(i)}${under(i)}</div>`).join('')}</div>`;
  return `<div class="spread grid" style="grid-template-columns:repeat(${lay.cols},1fr);max-width:${lay.max || lay.cols * 104}px">${lay.at.map((a, i) => {
    if (!Array.isArray(a)) return '';
    const o = lay.at.findIndex(x => !Array.isArray(x) && x.over === i), w = a[3] || 1;
    return `<div class="pos${o < 0 ? '' : ' has-over'}" style="grid-column:${a[0]}${w > 1 ? ` / span ${w};width:calc((100% - ${(w - 1) * 8}px) / ${w});justify-self:center` : ''};grid-row:${a[1]} / span ${a[2] || 1}">${lbl(i)}<div class="stack">${inner(i)}${o < 0 ? '' : `<div class="over">${inner(o)}</div>`}</div>${o < 0 ? '' : lbl(o, ' under')}</div>`;
  }).join('')}</div>`;
}
function readHTML() {
  const sp = SPREADS[R.spread], pos = spreadPos(R.spread, R), all = R.cards.every(k => k && k.id && k.open);
  const inner = i => {
    const k = R.cards[i], p = pos[i];
    if (R.manual && !(k && k.id)) return `<button class="pick" data-a="rPick" data-i="${i}" aria-label="Vybrat kartu: ${esc(p[0])}">＋</button>`;
    const c = BY_ID[k.id];
    return `<button class="flip${k.open ? ' open' : ''}" data-a="rFlip" data-i="${i}" style="width:100%;display:block" aria-label="${k.open ? esc(p[0] + ': ' + cardName(c)) : 'Otočit kartu: ' + esc(p[0])}"><div class="flip-in"><div class="b"><img src="img/back.webp" alt="Rub karty"></div><div class="f">${k.open ? cardEl(c, { rev: k.rev, eager: true }) : ''}</div></div></button>`;
  };
  const under = i => { const k = R.cards[i]; return k && k.id && k.open ? `<div style="margin-top:6px"><b>${esc(cardName(BY_ID[k.id]))}</b>${k.rev ? '<br><span class="tag">obrácená</span>' : ''}</div>` : ''; };
  const details = R.cards.map((k, i) => {
    if (!(k && k.id && k.open)) return '';
    const c = BY_ID[k.id];
    return `<div class="panel"><div class="row"><div class="grow"><span class="small" style="color:var(--gold);font-weight:700">${numOf(sp, i)}${esc(pos[i][0])}</span> <span class="small muted">· ${esc(pos[i][1])}</span><h3>${esc(cardName(c))}${k.rev ? ' <span class="tag">obrácená</span>' : ''}</h3></div>
      ${R.manual ? `<button class="btn sm ghost" data-a="rPick" data-i="${i}">Změnit</button>` : ''}</div>
      <p class="small">${c.kw.split(', ').map(x => `<span class="kw">${esc(x)}</span>`).join('')}</p><p>${esc(k.rev ? c.rv : c.up)}</p>
      <div class="row wrap"><button class="btn sm ghost" data-a="card" data-id="${c.id}" data-rev="${k.rev ? 1 : ''}">Celá karta</button>${R.manual && R.rev ? `<button class="btn sm ghost" data-a="rTurn" data-i="${i}">🔄 ${k.rev ? 'Je vzpřímená' : 'Je obrácená'}</button>` : ''}</div></div>`;
  }).join('');
  const k0 = R.cards[0];
  return `${R.who ? `<p class="center small muted" style="margin-bottom:0">Výklad pro: <b>${esc(R.who)}</b></p>` : ''}
    ${R.question ? `<p class="center"><span class="muted small">Otázka</span><br><b>${esc(R.question)}</b></p>` : ''}
    ${optsLegend(sp, R)}
    ${sp.back ? `<p class="center small muted">Ohlížíš se za měsícem: <b>${esc(backMonth(R.spread, R))}</b></p>` : ''}
    ${spreadHTML(sp, pos, inner, under)}
    ${sp.bday && !R.who && S.birth ? (() => { const c = majorNo(birthCards(S.birth).yr); return `<p class="center small muted">Tvoje karta roku ${new Date().getFullYear()} je <button data-a="card" data-id="${c.id}" style="color:var(--gold);font-weight:700;text-decoration:underline">${esc(cardName(c))}</button> – porovnej ji s tématem roku.</p>`; })() : ''}
    ${all ? '' : `<p class="center muted">${R.manual ? 'Klepni na ＋ a vyber kartu, kterou sis vytáhla.' : (sp.layout && !sp.layout.nonum ? 'Klepni na kartu a otoč ji. Ber to pomalu, jednu po druhé – nejlépe podle čísel.' : 'Klepni na kartu a otoč ji. Ber to pomalu, jednu po druhé.')}</p>`}
    ${sp.lean && k0 && k0.id && k0.open ? leanHTML(k0, leanOf(k0)) : ''}
    ${all ? summaryHTML(R.spread, R) : ''}
    ${details}
    ${all ? `<div class="panel glow"><h3>💡 Jak karty číst ${pos.length > 1 ? 'dohromady' : ''}</h3><ul class="tips">${readTips().map(t => `<li>${t}</li>`).join('')}</ul></div>
      ${aiPanelHTML(R)}
      <label class="f" for="rnotes">Moje poznámky</label><textarea id="rnotes" placeholder="Co tě u karet napadlo? Jak výkladu rozumíš?">${esc(R.notes)}</textarea>
      <div class="gap"></div><button class="btn gold block" data-a="rSave">📔 Uložit do deníku</button>` : ''}`;
}
function drawCards(n, useRev) { return shuffle(CARDS).slice(0, n).map(c => ({ id: c.id, rev: useRev && Math.random() < .3, open: false })); }
function pickerHTML() {
  const used = R.cards.filter((k, i) => k && k.id && i !== pickSlot).map(k => k.id);
  return `<p class="muted small">Vyber kartu pro pozici <b>${numOf(SPREADS[R.spread], pickSlot)}${esc(spreadPos(R.spread, R)[pickSlot][0])}</b>.</p>
    <div class="chips">${GROUPS.map(g => `<button class="chip${pickFilter === g ? ' on' : ''}" data-a="pFilter" data-g="${g}">${esc(groupLabel(g))}</button>`).join('')}</div>
    <div class="grid">${gridItems(groupCards(pickFilter).filter(c => !used.includes(c.id)), 'pChoose')}</div>`;
}

// ---------- Deník ----------
function journalHTML(j) {
  const sp = SPREADS[j.spread], pos = spreadPos(j.spread, j);
  return `<p class="muted small center">${niceDate(j.ts)} · ${esc(spreadName(j.spread, j))}${j.who ? ` · pro: <b>${esc(j.who)}</b>` : ''}</p><h1 class="center">${esc(j.question || 'Bez otázky')}</h1>
    ${optsLegend(sp, j)}
    ${spreadHTML(sp, pos, i => { const k = j.cards[i]; return `<button data-a="card" data-id="${k.id}" data-rev="${k.rev ? 1 : ''}" style="width:100%;display:block" aria-label="${esc(pos[i][0] + ': ' + cardName(BY_ID[k.id]))}">${cardEl(BY_ID[k.id], { rev: k.rev })}</button>`; },
      i => { const k = j.cards[i]; return `<div style="margin-top:6px"><b>${esc(cardName(BY_ID[k.id]))}</b>${k.rev ? '<br><span class="tag">obrácená</span>' : ''}</div>`; })}
    ${sp.lean ? leanHTML(j.cards[0], j.lean) : ''}
    ${summaryHTML(j.spread, j)}
    ${j.cards.map((k, i) => `<div class="panel"><span class="small" style="color:var(--gold);font-weight:700">${numOf(sp, i)}${esc(pos[i][0])}</span>${sp.layout ? ` <span class="small muted">· ${esc(pos[i][1])}</span>` : ''}<h3>${esc(cardName(BY_ID[k.id]))}${k.rev ? ' <span class="tag">obrácená</span>' : ''}</h3><p class="small">${esc(k.rev ? BY_ID[k.id].rv : BY_ID[k.id].up)}</p></div>`).join('')}
    ${aiPanelHTML(j)}
    <label class="f" for="jnotes">Moje poznámky</label><textarea id="jnotes" placeholder="Co tě u karet napadlo? Jak to nakonec dopadlo?">${esc(j.notes)}</textarea>
    <div class="gap"></div><button class="btn block" data-a="jSave" data-id="${j.id}">Uložit poznámky</button><div style="height:10px"></div>
    <button class="btn danger block" data-a="jDel" data-id="${j.id}">Smazat výklad</button>`;
}
// extra = nepovinné údaje záznamu: who (pro koho), start (první měsíc výkladu na rok), lean (příklon ano–ne)
function addJournal(spread, question, cards, notes, extra = {}) {
  const j = { id: 'j' + Date.now().toString(36) + rnd(1000), ts: Date.now(), spread, question: question.trim().slice(0, 300), cards: cards.map(k => ({ id: k.id, rev: !!k.rev })), notes: notes.trim().slice(0, 5000) };
  if (extra.who) j.who = extra.who.trim().slice(0, 40);
  if (SPREADS[spread].months || SPREADS[spread].days || SPREADS[spread].back) j.start = extra.start || startOf(spread);
  if (SPREADS[spread].opts && extra.opts && extra.opts.some(Boolean)) j.opts = [0, 1].map(i => String(extra.opts[i] || '').trim().slice(0, 30));
  if (SPREADS[spread].lean) j.lean = extra.lean || leanOf(j.cards[0]);
  if (extra.ai) j.ai = String(extra.ai).slice(0, 6000); // souhrn od umělé inteligence (nepovinný)
  S.journal.unshift(j); markActive(); save();
  return j;
}

// ---------- Akce (klepnutí) ----------
const A = {
  tab(el) { tab = el.dataset.v; render(); window.scrollTo(0, 0); },
  back() { closeSheet(); },
  partyOk() { $('.party').remove(); nextParty(); },
  card(el) { openSheet('Karta', cardDetail(el.dataset.id, !!el.dataset.rev)); },
  cardGo(el) { setSheet(cardDetail(el.dataset.id)); },
  spin() { $('#bigCard .tc').classList.toggle('rev'); },
  filter(el) { cardFilter = el.dataset.g; render(); },

  daily() {
    const flip = $('#dailyFlip'); if (!flip || flip.classList.contains('open')) return;
    const recent = S.dailyLog.slice(0, 20).map(x => x.id);
    const pool = CARDS.filter(c => !recent.includes(c.id));
    const c = pool[rnd(pool.length)], rev = S.rev && Math.random() < .25;
    S.daily = { date: dstr(), id: c.id, rev, open: true };
    S.dailyLog.unshift({ date: dstr(), id: c.id }); S.dailyLog = S.dailyLog.slice(0, 60);
    markActive(); save();
    $('#dailyFront').innerHTML = cardEl(c, { rev, eager: true });
    flip.classList.add('open');
    setTimeout(() => { if (tab === 'home' && !sheets.length) render(); checkBadges(); }, 1100);
  },
  dailyNote() {
    const d = S.daily; if (!d) return;
    let j = S.journal.find(x => x.spread === 'daily' && dstr(new Date(x.ts)) === d.date);
    if (!j) { j = addJournal('daily', 'Karta dne', [d], ''); checkBadges(); }
    openSheet('Deník', journalHTML(j));
  },

  lesson(el) { startLesson(el.dataset.id); },
  lessonNext(el) { startLesson(el.dataset.id, true); },
  lq(el) {
    const qi = +el.dataset.q, oi = +el.dataset.o, l = L.lesson;
    if (L.solved[qi]) return;
    if (oi === l.quiz[qi].a) L.solved[qi] = true; else L.wrong[qi + '-' + oi] = true;
    const done = L.solved.every(Boolean), first = done && !S.lessons[l.id];
    if (done) { S.lessons[l.id] = S.lessons[l.id] || dstr(); markActive(); save(); }
    const sb = $('.sheet-b', topSheet()), y = sb.scrollTop;
    $('.in', topSheet()).innerHTML = lessonHTML(); sb.scrollTop = y;
    if (done) { sb.scrollTo({ top: sb.scrollHeight, behavior: 'smooth' }); if (first) { confetti(); checkBadges(); } }
  },

  quizStart(el) { const sc = $('#qscope'); if (sc) quizScope = sc.value; else if (el.dataset.mode === 'mix' && tab === 'home') quizScope = 'all'; startQuiz(el.dataset.mode); },
  qa(el) { quizAnswer(el.dataset.id); },
  qnext() { Q.i++; Q.answered = null; if (Q.i >= Q.qs.length) quizFinish(); else setSheet(quizHTML()); },
  quizAgain() { const pool = groupCards(quizScope); const cards = shuffle(pickWeighted(pool, Math.min(10, pool.length))); Q = { i: 0, score: 0, miss: [], answered: null, qs: cards.map(c => ({ c, type: ['img', 'mean', 'find'][rnd(3)], opts: shuffle([c].concat(distractors(c))) })) }; setSheet(quizHTML()); },

  readNew() { R = { spread: 'one', question: '', who: '', start: '', opts: ['', ''], rev: S.rev, manual: false, cards: [], notes: '', step: 'setup' }; openSheet('Nový výklad', readSetupHTML(), () => { if (sheets.length === 0) R = null; }); },
  rKeep() { const q = $('#rq'), w = $('#rwho'); if (q) R.question = q.value; if (w) R.who = w.value; [0, 1].forEach(i => { const o = $('#ropt' + i); if (o) R.opts[i] = o.value.trim().slice(0, 30); }); },
  rWho(el) { A.rKeep(); R.who = R.who === el.dataset.w ? '' : el.dataset.w; keepScroll(readSetupHTML); },
  rSpread(el) { A.rKeep(); R.spread = el.dataset.k; keepScroll(readSetupHTML); },
  rManual() { A.rKeep(); R.manual = !R.manual; keepScroll(readSetupHTML); },
  rRev() { A.rKeep(); R.rev = !R.rev; keepScroll(readSetupHTML); },
  rGo() {
    A.rKeep(); R.question = R.question.trim(); R.who = R.who.trim().slice(0, 40); R.start = startOf(R.spread);
    const n = SPREADS[R.spread].pos.length;
    R.cards = R.manual ? Array.from({ length: n }, () => null) : drawCards(n, R.rev);
    R.step = 'read'; setSheet(readHTML(), SPREADS[R.spread].name);
  },
  rFlip(el) {
    const k = R.cards[+el.dataset.i];
    if (k.open) { openSheet('Karta', cardDetail(k.id, k.rev)); return; }
    k.open = true; A.rNotes();
    $('.f', el).innerHTML = cardEl(BY_ID[k.id], { rev: k.rev, eager: true }); el.classList.add('open');
    setTimeout(() => { if (R && topSheet() && $('.spread', topSheet())) keepScroll(readHTML); }, 850);
  },
  rNotes() { const t = $('#rnotes'); if (t) R.notes = t.value; },
  rPick(el) { A.rNotes(); pickSlot = +el.dataset.i; pickFilter = 'all'; openSheet('Vybrat kartu', pickerHTML(), () => { if (R && topSheet()) setSheet(readHTML()); }); },
  pFilter(el) { pickFilter = el.dataset.g; setSheet(pickerHTML()); },
  pChoose(el) { const old = R.cards[pickSlot]; R.cards[pickSlot] = { id: el.dataset.id, rev: old ? old.rev : false, open: true }; closeSheet(); },
  rTurn(el) { A.rNotes(); const k = R.cards[+el.dataset.i]; k.rev = !k.rev; keepScroll(readHTML); },
  rSave() {
    A.rNotes();
    addJournal(R.spread, R.question, R.cards, R.notes, { who: R.who, start: R.start, opts: R.opts, ai: R.ai });
    R = null; tab = 'read'; closeSheet();
    setTimeout(() => { toast('Uloženo do deníku 📔'); confetti(); checkBadges(); }, 80);
  },

  jopen(el) { const j = S.journal.find(x => x.id === el.dataset.id); if (j) openSheet('Deník', journalHTML(j)); },
  jSave(el) { const j = S.journal.find(x => x.id === el.dataset.id); if (!j) return; j.notes = $('#jnotes').value.trim().slice(0, 5000); save(); toast('Poznámky uloženy ✓'); },
  jDel(el) { if (!confirm('Opravdu smazat tento výklad z deníku? Nejde to vrátit.')) return; S.journal = S.journal.filter(x => x.id !== el.dataset.id); save(); closeSheet(); setTimeout(() => toast('Výklad smazán'), 80); },

  birthDel() { if (!confirm('Smazat datum narození z aplikace?')) return; S.birth = ''; save(); render(); toast('Datum smazáno'); },
  toggleRev() { S.rev = !S.rev; save(); render(); },
  export() {
    const blob = new Blob([JSON.stringify({ app: 'tarot', exported: new Date().toISOString(), state: S }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tarot-zaloha-${dstr()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Záloha uložena do stažených souborů');
  },
  import() { $('#importFile').click(); },
  wipe() {
    if (!confirm('Opravdu smazat všechna data? Zmizí postup, odznaky i celý deník. Nejde to vrátit.')) return;
    localStorage.removeItem(KEY); S = DEF(); render(); toast('Vše smazáno');
  },
};
Object.assign(A, AI_ACTIONS); // akce pro souhrn od umělé inteligence (ai.js)
function keepScroll(fn) { const sb = $('.sheet-b', topSheet()), y = sb.scrollTop; $('.in', topSheet()).innerHTML = fn(); sb.scrollTop = y; }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) fn(el);
});
document.addEventListener('input', e => {
  if (e.target.id === 'search') {
    cardSearch = e.target.value;
    const q = cardSearch.trim().toLowerCase();
    $('#cardGrid').innerHTML = gridItems(groupCards(cardFilter).filter(c => !q || (cardName(c) + ' ' + c.kw).toLowerCase().includes(q)), 'card');
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.name) { const k = t.dataset.name; S.names[k] = /^\d+$/.test(t.value) ? +t.value : t.value; save(); toast('Názvy karet upraveny ✓'); render(); }
  if (t.id === 'qscope') quizScope = t.value;
  if (t.id === 'birth') { if (validBirth(t.value)) { S.birth = t.value; save(); render(); toast('Osobní karta spočítána ✓'); } else if (t.value) toast('Zkontroluj prosím datum narození.'); }
  if (t.id === 'importFile' && t.files[0]) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const d = JSON.parse(fr.result);
        if (!d || d.app !== 'tarot' || !d.state || d.state.v !== 1) throw new Error('bad');
        if (!confirm('Obnovit data ze zálohy? Současná data v aplikaci se přepíšou.')) return;
        localStorage.setItem(KEY, JSON.stringify(d.state)); S = load(); sanitize(); save(); render(); toast('Záloha obnovena ✓');
      } catch (err) { toast('Tento soubor není záloha z aplikace Tarot.'); }
      t.value = '';
    };
    fr.readAsText(t.files[0]);
  }
});

const validBirth = v => validDay(v) && v >= '1900-01-01' && v <= dstr();
const validDay = v => { if (!/^\d{4}-\d\d-\d\d$/.test(v)) return false; const [y, m, d] = v.split('-').map(Number), x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d; };
// Pojistka: po obnovení ze zálohy nebo poškození dat vyřadí záznamy, které by aplikaci shodily.
function sanitize() {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  for (const k of ['cards', 'viewed', 'lessons', 'badges']) if (!obj(S[k])) S[k] = {};
  for (const id of Object.keys(S.cards)) { const c = S.cards[id]; if (!BY_ID[id] || !obj(c)) delete S.cards[id]; else { c.box = Math.max(0, Math.min(5, +c.box || 0)); c.ok = +c.ok || 0; c.bad = +c.bad || 0; } }
  S.journal = (Array.isArray(S.journal) ? S.journal : []).filter(j => obj(j) && SPREADS[j.spread] && Array.isArray(j.cards) && j.cards.length === SPREADS[j.spread].pos.length && j.cards.every(k => obj(k) && BY_ID[k.id]))
    .map(j => {
      const o = { id: String(j.id), ts: +j.ts || Date.now(), spread: j.spread, question: String(j.question || ''), cards: j.cards.map(k => ({ id: k.id, rev: !!k.rev })), notes: String(j.notes || '') };
      const sp = SPREADS[j.spread], who = String(j.who || '').trim().slice(0, 40);
      if (who) o.who = who;
      if (sp.months) o.start = /^\d{4}-(0[1-9]|1[0-2])$/.test(j.start) ? j.start : ym(new Date(o.ts));
      if (sp.back) o.start = /^\d{4}-(0[1-9]|1[0-2])$/.test(j.start) ? j.start : startOf(j.spread, new Date(o.ts));
      if (sp.days) o.start = validDay(j.start) ? j.start : dstr(new Date(o.ts));
      if (sp.opts && Array.isArray(j.opts) && j.opts.some(Boolean)) o.opts = [0, 1].map(i => String(j.opts[i] || '').trim().slice(0, 30));
      if (sp.lean) o.lean = LEAN[j.lean] ? j.lean : leanOf(o.cards[0]);
      if (j.ai && typeof j.ai === 'string') o.ai = j.ai.slice(0, 6000);
      return o;
    });
  S.birth = validBirth(S.birth) ? S.birth : '';
  S.dailyLog = (Array.isArray(S.dailyLog) ? S.dailyLog : []).filter(x => obj(x) && BY_ID[x.id]);
  if (!obj(S.daily) || !BY_ID[S.daily.id]) S.daily = null;
  S.rev = !!S.rev;
  for (const k of ['cur', 'best']) S.streak[k] = +S.streak[k] || 0;
  S.streak.last = String(S.streak.last || '');
  for (const k of ['rounds', 'correct', 'total', 'perfect']) S.quiz[k] = +S.quiz[k] || 0;
}
sanitize();
render();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
