'use strict';
// Propòsits: tot es desa només en aquest dispositiu (localStorage).
const KEY = 'proposits-v1', $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// --- Dates: text AAAA-MM-DD; els càlculs es fan en UTC per evitar els canvis d'hora
const p2 = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const ms = s => Date.parse(s + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const plus = (s, n) => iso(ms(s) + n * 864e5);
const diff = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
const wd = s => (new Date(ms(s)).getUTCDay() + 6) % 7; // 0 = dilluns
const mi = s => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
const dim = m => new Date(Date.UTC(Math.floor(m / 12), m % 12 + 1, 0)).getUTCDate();
const md = (m, d) => `${Math.floor(m / 12)}-${p2(m % 12 + 1)}-${p2(Math.min(d, dim(m)))}`;
const isDate = s => typeof s === 'string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(s) && !isNaN(ms(s)) && iso(ms(s)) === s;
const MES = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const MC = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
const de = m => (/^[ao]/.test(MES[m % 12]) ? "d'" : 'de ') + MES[m % 12];
const dd = (s, y) => `${+s.slice(8)} ${MC[+s.slice(5, 7) - 1]}${y ? ' ' + s.slice(0, 4) : ''}`;
const DIES = ['dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte', 'diumenge'], DL = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];

// --- Números
const num = (n, k = 2) => new Intl.NumberFormat('ca-ES', { maximumFractionDigits: k, useGrouping: 'always' }).format(Object.is(n, -0) ? 0 : n);
const eur = n => new Intl.NumberFormat('ca-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(n);
const parse = s => {
  s = String(s).trim().replace(/[\s€]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
};
const field = n => String(n).replace('.', ',');
const UN1 = { dies: 'dia', llibres: 'llibre', hores: 'hora', vegades: 'vegada' };
const un = (n, u) => num(n) + (u ? ' ' + (n === 1 && UN1[u] || u) : '');

// --- Icones i colors
const I = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  shoe: '<path d="M3 8v9h18v-2c0-2-2-3-4-3-3 0-5-2-6-5L8 9C6 10 4 10 3 8zM3 14h9M12 9l-2 1M14 11l-2 1"/>',
  trophy: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 15v4M8 20h8"/>',
  leaf: '<path d="M20 4C10 4 5 8 5 14c0 3 2 5 5 5 7 0 10-6 10-15zM4 21c1-5 4-8 9-10"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h5"/>',
  book: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>',
  heart: '<path d="M12 20S3 15 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 6-9 11-9 11z"/>',
  gym: '<path d="M7 7v10M17 7v10M4 9v6M20 9v6M7 12h10"/>',
  brain: '<path d="M9 18h6M10 21h4M8 15c-2-1-3-3-3-5a7 7 0 0 1 14 0c0 2-1 4-3 5z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/>',
  stats: '<path d="M4 4v16h16M9 16v-4M13 16V8M17 16v-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>',
  list: '<path d="M11 6h9M11 12h9M11 18h9M3 6l2 2 3-4M3 13l2 2 3-4M4 19h2"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const GI = { target: 'Diana', shoe: 'Córrer', trophy: 'Trofeu', leaf: 'Fulla', coin: 'Diners', book: 'Llibre', heart: 'Cor', gym: 'Peses', brain: 'Idea' };
const COL = { '#f47b6a': 'Corall', '#f3b75a': 'Ambre', '#6bd06b': 'Verd', '#b46af0': 'Lila', '#62b5f5': 'Blau', '#f286b6': 'Rosa', '#4fcfc0': 'Turquesa', '#c3cbdc': 'Gris' };
const CATS = ['Esport', 'Salut', 'Diners', 'Aprenentatge', 'Família', 'Personal'];
const CYC = { w: 'Cada setmana', 1: 'Cada mes', 2: 'Cada 2 mesos', 3: 'Cada 3 mesos', 6: 'Cada 6 mesos', 12: 'Cada any' };
const TPL = [
  { name: 'Córrer 500 km', cat: 'Esport', icon: 'shoe', color: '#f47b6a', unit: 'km', target: 500, step: 5 },
  { name: 'Llegir 12 llibres', cat: 'Aprenentatge', icon: 'book', color: '#62b5f5', unit: 'llibres', target: 12, step: 1 },
  { name: 'Dies sense sucre', cat: 'Salut', icon: 'leaf', color: '#6bd06b', unit: 'dies', target: 365, step: 1 },
  { name: 'Estalviar 3.000 €', cat: 'Diners', icon: 'coin', color: '#b46af0', unit: '€', target: 3000, step: 50 },
];

// --- Dades. clean() revisa tot el que es llegeix, també les còpies importades
const str = (s, n) => String(s ?? '').trim().slice(0, n), fin = Number.isFinite;
function clean(j) {
  if (!j || !Array.isArray(j.goals) || !Array.isArray(j.subs)) throw new Error('format');
  const goals = j.goals.map(g => {
    if (!str(g.name, 80) || !fin(g.target) || g.target <= 0 || !isDate(g.start) || !isDate(g.end) || g.end < g.start || !Array.isArray(g.log)) throw new Error('propòsit');
    const days = g.rem && Array.isArray(g.rem.days) ? [...new Set(g.rem.days)].filter(d => d in DIES && Number.isInteger(d)).sort() : [];
    return {
      id: uid(), name: str(g.name, 80), cat: CATS.includes(g.cat) ? g.cat : 'Personal', icon: GI[g.icon] ? g.icon : 'target', color: COL[g.color] ? g.color : '#62b5f5',
      unit: str(g.unit, 16), target: g.target, step: fin(g.step) && g.step > 0 ? g.step : 1, start: g.start, end: g.end, why: str(g.why, 240),
      rem: days.length && /^([01]\d|2[0-3]):[0-5]\d$/.test(g.rem.time) ? { days, time: g.rem.time } : null,
      log: g.log.map(l => { if (!isDate(l.d) || !fin(l.n)) throw new Error('registre'); return { id: uid(), d: l.d, n: l.n }; }),
    };
  });
  const subs = j.subs.map(s => {
    if (!str(s.name, 60) || !fin(s.price) || s.price < 0 || !CYC[s.cycle] || !isDate(s.start)) throw new Error('subscripció');
    return { id: uid(), name: str(s.name, 60), price: s.price, cycle: String(s.cycle), start: s.start, end: isDate(s.end) ? s.end : '', color: COL[s.color] ? s.color : '#62b5f5' };
  });
  return { goals, subs };
}
let S = { goals: [], subs: [] }, broken = false;
const load = () => {
  const t = localStorage.getItem(KEY); if (!t) return;
  try { S = clean(JSON.parse(t)); } catch { broken = true; }
};
function save() {
  if (broken) { toast('Les dades desades no es poden llegir: restaura una còpia abans.'); return false; }
  try { localStorage.setItem(KEY, JSON.stringify({ app: 'proposits', v: 1, ...S })); return true; }
  catch { toast("No s'ha pogut desar en aquest mòbil."); return false; }
}

// --- Càlculs
const sum = g => Math.round(g.log.reduce((a, l) => a + l.n, 0) * 1e6) / 1e6;
function info(g) {
  const t = today(), v = sum(g), p = Math.max(0, Math.min(1, v / g.target)), span = diff(g.start, g.end) + 1;
  const gone = Math.max(0, Math.min(1, diff(g.start, t) / span)), left = t < g.start ? span : diff(t, g.end) + 1;
  const need = left > 0 ? Math.max(0, g.target - v) / left : 0, done = v >= g.target;
  const pc = p * 100, pct = (pc > 0 && pc < 10 ? num(Math.floor(pc * 10) / 10, 1) : num(Math.floor(pc), 0)) + '%';
  const st = done ? ['Complert', '#86e8b8'] : left <= 0 ? ['Termini acabat', '#ffb3a8'] : t < g.start ? ['Encara no ha començat', '#c3cbdc'] : p >= gone - .03 ? ['En bon camí', '#7db0ff'] : ['Una mica enrere', '#f5bd62'];
  const daily = /^di(a|es)$/i.test(g.unit);
  const msg = done ? 'Ja ho tens. Enhorabona!' : left <= 0 ? `T'han faltat ${un(Math.max(0, g.target - v), g.unit)}.`
    : daily && need <= 1 ? 'Avui també compta.' : daily ? `Falten ${num(g.target - v)} dies i en queden ${left} de termini.`
      : need >= .1 ? `Amb ${un(Math.ceil(need * 10) / 10, g.unit)} al dia hi arribaràs.` : `Amb ${un(Math.ceil(need * 70) / 10, g.unit)} a la setmana hi arribaràs.`;
  return { v, p, gone, left, need, done, pct, st, msg };
}
const remText = r => { const n = r.days.map(d => DIES[d]), l = n.pop(); return (r.days.length === 7 ? 'Cada dia' : n.length ? (n.join(', ') + ' i ' + l).replace(/^./, c => c.toUpperCase()) : 'Cada ' + l) + ' · ' + r.time; };
function occ(s, a, b) { // dies de càrrec entre a i b, inclosos
  const out = []; if (s.end && s.end < b) b = s.end;
  if (s.cycle === 'w') { let d = s.start; if (d < a) d = plus(d, Math.ceil(diff(d, a) / 7) * 7); for (; d <= b; d = plus(d, 7)) out.push(d); return out; }
  const n = +s.cycle, m0 = mi(s.start), day = +s.start.slice(8);
  for (let m = m0 + Math.max(0, Math.floor((mi(a) - m0) / n)) * n; m <= mi(b); m += n) { const d = md(m, day); if (d >= a && d <= b) out.push(d); }
  return out;
}
const charges = (a, b) => S.subs.flatMap(s => occ(s, a, b).map(d => ({ d, s }))).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
const tot = l => l.reduce((a, c) => a + c.s.price, 0);
const yearly = s => s.price * (s.cycle === 'w' ? 52 : 12 / +s.cycle);
const active = () => S.subs.filter(s => !s.end || s.end >= today());

// --- Vistes
let tab = 'goals', month = mi(today()), sel = today(), week = 11;
const ring = (g, x, sub) => { const C = 2 * Math.PI * 45; return `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/>${x.p > 0 ? `<circle class="v" cx="50" cy="50" r="45" stroke-dasharray="${Math.max(.1, x.p * C)} ${C}"/>` : ''}</svg><div><b class="num">${x.pct}</b>${sub ? `<span class="mut s">${sub}</span>` : ''}</div></div>`; };
const prog = (g, x) => esc(`${un(x.v, g.unit)} de ${un(g.target, g.unit)}`);
const stepTxt = g => esc('+' + un(g.step, g.unit));

function vGoals() {
  if (!S.goals.length) return `<h1>Propòsits ${today().slice(0, 4)}</h1><section class="glass card"><h2>Per on vols començar?</h2><p class="mut">Tria una idea i adapta-la, o crea el teu propòsit.</p><div class="empty" style="margin-top:12px">${TPL.map((t, i) => `<button class="tpl" data-a="tpl" data-id="${i}" style="--c:${t.color}"><span class="ico">${ic(t.icon)}</span>${t.name}</button>`).join('')}<button class="cta" data-a="newGoal">Crea'n un de nou</button></div></section>`;
  const t = today(), L = S.goals.map(g => ({ g, x: info(g) })), open = L.filter(o => !o.x.done && o.x.left > 0 && t >= o.g.start);
  const due = open.find(o => o.g.rem && o.g.rem.days.includes(wd(t)) && !o.g.log.some(l => l.d === t));
  const f = due || open.sort((a, b) => (a.x.p - a.x.gone) - (b.x.p - b.x.gone))[0];
  const ok = L.filter(o => o.x.done).length;
  return `<h1>Propòsits</h1>${f ? `<section class="glass card feat" style="--c:${f.g.color}">${ring(f.g, f.x)}<div class="txt"><span class="tag">${due ? 'Avui toca · ' + f.g.rem.time : 'El següent pas'}</span><h2>${esc(f.g.name)}</h2><p class="mut s">${prog(f.g, f.x)}</p><p class="mut s">${esc(f.x.msg)}</p><button class="add" data-a="quick" data-id="${f.g.id}">${stepTxt(f.g)}</button></div></section>` : ''}
  <section class="glass card"><div class="row between"><h2>Els meus propòsits</h2><div class="row" style="gap:8px"><button class="mintb round" data-a="many" aria-label="Registra'n diversos alhora">${ic('list')}</button><button class="round" data-a="newGoal" aria-label="Nou propòsit">${ic('plus')}</button></div></div>
  <div style="margin-top:8px">${L.map(({ g, x }) => `<div class="goal" style="--c:${g.color}"><span class="ico">${ic(g.icon)}</span><button class="lnk" data-a="goal" data-id="${g.id}"><h3>${esc(g.name)}</h3><span class="mut s num">${prog(g, x)}</span></button><div class="side"><b class="num">${x.pct}</b><button class="add" data-a="quick" data-id="${g.id}" aria-label="${esc(g.name)}: ${stepTxt(g)}">${stepTxt(g)}</button></div><div class="bar"><i style="width:${x.p * 100}%"></i></div></div>`).join('')}</div>
  <p class="s hr mut">${ok} de ${L.length} ${L.length === 1 ? 'propòsit complert' : 'propòsits complerts'}</p></section>`;
}
const subRow = (s, r, k) => `<button class="sub" data-a="sub" data-id="${s.id}"><span class="av" style="--c:${s.color}" aria-hidden="true">${esc([...s.name][0].toUpperCase())}</span><span class="grow"><h3>${esc(s.name)}</h3><span class="mut s">${r}</span></span><b class="num">${k || eur(s.price)}</b></button>`;
function vSubs() {
  const t = today(), m = mi(t), now = charges(md(m, 1), md(m, 31)), past = now.filter(c => c.d < t), y = active().reduce((a, s) => a + yearly(s), 0);
  if (!S.subs.length) return `<h1>Subscripcions</h1><section class="glass card empty"><h2>Encara no n'hi ha cap</h2><p class="mut">Afegeix les que pagues i veuràs quin dia es cobra cadascuna i quant costen a l'any.</p><button class="cta" data-a="newSub">Afegeix una subscripció</button></section>`;
  const cs = charges(md(month, 1), md(month, 31)), by = {}; cs.forEach(c => (by[c.d] ||= []).push(c));
  const first = wd(md(month, 1)), on = by[sel] || [];
  const next = S.subs.map(s => ({ s, d: occ(s, t, plus(t, 370))[0] })).filter(c => c.d).sort((a, b) => a.d < b.d ? -1 : 1);
  const off = S.subs.filter(s => !next.some(n => n.s === s));
  const tile = (a, b, c = '') => `<div class="glass tile"><span class="mut s">${a}</span><b class="num" ${c}>${b}</b></div>`;
  return `<h1>Subscripcions</h1><div class="tiles">${tile(`Pendent ${de(m)}`, eur(tot(now) - tot(past)), 'style="color:var(--mint)"')}${tile(`Total ${de(m)}`, eur(tot(now)))}${tile('Equivalent al mes', eur(y / 12))}${tile("Cost a l'any", eur(y))}</div>
  <section class="glass card"><div class="row between"><div><h2>${MES[month % 12][0].toUpperCase() + MES[month % 12].slice(1)} ${Math.floor(month / 12)}</h2><span class="mut s">${eur(tot(cs))} en càrrecs</span></div><div class="row" style="gap:8px"><button class="round" data-a="mon" data-id="-1" aria-label="Mes anterior">${ic('l')}</button><button class="round" data-a="mon" data-id="1" aria-label="Mes següent">${ic('r')}</button></div></div>
  <div class="cal">${DL.map(d => `<span>${d}</span>`).join('')}${Array.from({ length: dim(month) }, (_, i) => { const d = md(month, i + 1), c = by[d] || []; return `<button data-a="day" data-id="${d}" class="num ${d === t ? 'today ' : ''}${d === sel ? 'sel' : ''}" ${i ? '' : `style="grid-column-start:${first + 1}"`} aria-pressed="${d === sel}" aria-label="${i + 1} ${de(month)}${c.length ? ', ' + c.map(k => esc(k.s.name)).join(', ') : ''}">${i + 1}<span class="dots" style="padding:0">${c.slice(0, 4).map(k => `<i style="--c:${k.s.color}"></i>`).join('')}</span></button>`; }).join('')}</div>
  <div class="hr">${on.length ? `<p class="mut s">${dd(sel)} · ${eur(tot(on))}</p>` + on.map(c => subRow(c.s, CYC[c.s.cycle])).join('') : `<p class="mut s">${mi(sel) === month ? `El ${dd(sel)} no hi ha càrrecs. ` : ''}Toca un dia amb punt per veure què es cobra.</p>`}</div></section>
  <section class="glass card"><div class="row between"><h2>Pròxims càrrecs</h2><button class="round" data-a="newSub" aria-label="Nova subscripció">${ic('plus')}</button></div>${next.map(({ s, d }) => { const n = diff(t, d); return subRow(s, `${n === 0 ? 'Avui' : n === 1 ? 'Demà' : dd(d, d.slice(0, 4) !== t.slice(0, 4))}${n > 1 && n < 31 ? ` · d'aquí a ${n} dies` : ''}`); }).join('') || '<p class="mut">No hi ha cap càrrec previst.</p>'}
  ${next.length ? `<button class="mintb" style="width:100%;margin-top:10px" data-a="icsSubs">Avisa'm el dia abans (calendari)</button>` : ''}</section>
  ${off.length ? `<section class="glass card"><h2>Acabades</h2>${off.map(s => subRow(s, s.end ? 'Fins al ' + dd(s.end, 1) : CYC[s.cycle])).join('')}</section>` : ''}`;
}
function vStats() {
  const t = today(), all = S.goals.flatMap(g => g.log.filter(l => l.n > 0 && l.d <= t)), days = new Set(all.map(l => l.d));
  let d = days.has(t) ? t : plus(t, -1), run = 0; while (days.has(d)) { run++; d = plus(d, -1); }
  const mon = plus(t, -wd(t)), W = Array.from({ length: 12 }, (_, i) => { const a = plus(mon, (i - 11) * 7), b = plus(a, 6); return { a, b, n: all.filter(l => l.d >= a && l.d <= b).length }; });
  const mx = Math.max(1, ...W.map(w => w.n)), w = W[week], regs = n => `${n} ${n === 1 ? 'registre' : 'registres'}`;
  const subs = active().slice().sort((a, b) => yearly(b) - yearly(a)), top = subs.length ? yearly(subs[0]) || 1 : 1;
  const tile = (a, b) => `<div class="glass tile"><span class="mut s">${a}</span><b class="num">${b}</b></div>`;
  return `<h1>Estadístiques</h1><div class="tiles">${tile('Propòsits complerts', `${S.goals.filter(g => info(g).done).length} de ${S.goals.length}`)}${tile('Dies seguits', run)}</div>
  <section class="glass card"><h2>Activitat per setmana</h2><p class="mut s" aria-live="polite">${dd(w.a)} – ${dd(w.b)}: ${regs(w.n)}</p><div class="chart">${W.map((k, i) => `<button data-a="week" data-id="${i}" aria-pressed="${i === week}" aria-label="${dd(k.a)} a ${dd(k.b)}: ${regs(k.n)}"><i style="height:${k.n / mx * 100}%"></i></button>`).join('')}</div><div class="axis mut s"><span>${dd(W[0].a)}</span><span>Aquesta setmana</span></div></section>
  ${S.goals.length ? `<section class="glass card"><h2>Avanç i temps</h2><p class="mut s">La ratlla blanca marca on hauries de ser avui.</p>${S.goals.map(g => { const x = info(g); return `<div style="--c:${g.color};margin-top:16px"><div class="row between"><h3>${esc(g.name)}</h3><span class="num s">${x.pct}</span></div><div class="bar"><i style="width:${x.p * 100}%"></i><u style="left:min(${x.gone * 100}%,calc(100% - 2px))"></u></div></div>`; }).join('')}</section>` : ''}
  ${subs.length ? `<section class="glass card"><h2>Cost de cada subscripció a l'any</h2>${subs.map(s => `<div style="--c:var(--mint);margin-top:16px"><div class="row between"><h3>${esc(s.name)}</h3><span class="num s">${eur(yearly(s))}</span></div><div class="bar"><i style="width:${yearly(s) / top * 100}%"></i></div></div>`).join('')}</section>` : ''}
  <section class="glass card empty"><h2>Còpia de seguretat</h2><p class="mut s">Les dades només són en aquest mòbil. Si esborres l'app o canvies de telèfon, les perdràs si no en tens una còpia.</p><div class="two"><button data-a="export">Desa una còpia</button><button data-a="import">Restaura</button></div></section>`;
}
function render() {
  const nav = (k, i, l) => `<button data-a="tab" data-id="${k}" ${tab === k ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`;
  $('#app').innerHTML = (broken ? '<section class="glass card"><h2>No es poden llegir les dades</h2><p class="mut">Continuen desades al mòbil i no s\'han tocat. Pots restaurar una còpia des d\'Estadístiques.</p></section>' : '') + { goals: vGoals, subs: vSubs, stats: vStats }[tab]();
  $('#nav').innerHTML = nav('goals', 'target', 'Propòsits') + nav('subs', 'card', 'Subscripcions') + `<button class="plus" data-a="plus" aria-label="Afegeix">${ic('plus')}</button>` + nav('stats', 'stats', 'Estadístiques');
}

// --- Fulls
const dlg = $('#sheet');
function sheet(title, html) {
  dlg.innerHTML = `<div class="top"><h2>${esc(title)}</h2><button class="round" data-a="close" aria-label="Tanca">${ic('x')}</button></div>${html}`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
const find = id => S.goals.find(g => g.id === id), findS = id => S.subs.find(s => s.id === id);
function goalSheet(id) {
  const g = find(id), x = info(g), log = g.log.slice().sort((a, b) => a.d < b.d ? 1 : -1);
  sheet(g.name, `<div style="--c:${g.color}"><div class="center"><span class="ico big">${ic(g.icon)}</span><p class="mut">${g.cat} · ${dd(g.start, g.start.slice(0, 4) !== g.end.slice(0, 4))} – ${dd(g.end, 1)}</p>${ring(g, x, prog(g, x))}<span class="chip" style="--k:${x.st[1]}">${x.st[0]}</span><p>${esc(x.msg)}</p>${g.why ? `<blockquote>«${esc(g.why)}»</blockquote>` : ''}${g.rem ? `<p class="mut row s">${ic('bell')}${remText(g.rem)}</p>` : ''}<button class="cta" data-a="log" data-id="${id}">Registra un avanç</button></div>
  ${!x.done && x.left > 0 ? `<div class="sec"><h2>El teu ritme</h2><div class="two"><div class="box"><span class="mut s">Cal cada dia</span><br><b class="num">${esc(un(x.need, g.unit))}</b></div><div class="box"><span class="mut s">Cal cada setmana</span><br><b class="num">${esc(un(Math.min(x.need * 7, g.target - x.v), g.unit))}</b></div><div class="box"><span class="mut s">Et falten</span><br><b class="num">${esc(un(g.target - x.v, g.unit))}</b></div><div class="box"><span class="mut s">Dies que queden</span><br><b class="num">${x.left}</b></div></div></div>` : ''}
  ${g.rem ? `<div class="sec"><button class="mintb" data-a="icsGoal" data-id="${id}">Posa el recordatori al calendari</button></div>` : ''}
  <div class="sec"><h2>Registres</h2>${log.length ? log.slice(0, 60).map(l => `<div class="row between"><span class="mut">${dd(l.d, 1)}</span><span class="row"><b class="num">${esc((l.n > 0 ? '+' : '') + un(l.n, g.unit))}</b><button class="round" data-a="delLog" data-id="${id}" data-l="${l.id}" aria-label="Esborra el registre del ${dd(l.d)}">${ic('x')}</button></span></div>`).join('') + (log.length > 60 ? `<p class="mut s">Es mostren els 60 més recents de ${log.length}.</p>` : '') : '<p class="mut">Encara no n\'hi ha cap.</p>'}</div>
  <div class="sec two"><button data-a="editGoal" data-id="${id}">Edita</button><button class="danger" data-a="delGoal" data-id="${id}">Esborra</button></div></div>`);
}
const stepper = (name, v, g) => `<div class="step"><button type="button" data-a="dec" data-s="${g.step}" aria-label="Menys">−</button><input name="${name}" inputmode="decimal" autocomplete="off" value="${v}" aria-label="${esc(g.name)}${g.unit ? ` (${esc(g.unit)})` : ''}"><button type="button" data-a="inc" data-s="${g.step}" aria-label="Més">+</button></div>`;
function logSheet(id) {
  const g = find(id);
  sheet('Registra un avanç', `<form data-f="log" data-id="${id}" style="--c:${g.color}"><label>${esc(g.name)}${g.unit ? ` (${esc(g.unit)})` : ''}${stepper('n', field(g.step), g)}</label><label>Dia<input type="date" name="d" value="${today()}" max="${today()}" required></label><p class="mut s">Per corregir un error, posa un número negatiu.</p><p class="err" role="alert"></p><button class="cta">Desa</button></form>`);
}
function manySheet() {
  sheet('Diversos alhora', `<form data-f="many">${S.goals.map(g => `<label>${esc(g.name)}${g.unit ? ` (${esc(g.unit)})` : ''}${stepper(g.id, 0, g)}</label>`).join('')}<label>Dia<input type="date" name="d" value="${today()}" max="${today()}" required></label><p class="err" role="alert"></p><button class="cta">Desa-ho tot</button></form>`);
}
const opts = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${k === String(v) ? 'selected' : ''}>${l}</option>`).join('');
const colors = v => `<fieldset><legend>Color</legend><div class="picks">${Object.entries(COL).map(([c, n]) => `<label class="col" style="--c:${c}"><input type="radio" name="color" value="${c}" aria-label="${n}" ${c === v ? 'checked' : ''}></label>`).join('')}</div></fieldset>`;
function goalForm(g, id = '') {
  const y = today().slice(0, 4);
  g = { name: '', cat: 'Personal', icon: 'target', color: Object.keys(COL)[S.goals.length % 8], unit: '', target: '', step: 1, start: id ? '' : today(), end: y + '-12-31', why: '', rem: null, ...g };
  sheet(id ? 'Edita el propòsit' : 'Nou propòsit', `<form data-f="goal" data-id="${id}" novalidate><label>Nom<input name="name" maxlength="80" value="${esc(g.name)}" placeholder="Córrer 500 km"></label>
  <div class="two"><label>Objectiu<input name="target" inputmode="decimal" value="${field(g.target)}" placeholder="500"></label><label>Unitat<input name="unit" maxlength="16" value="${esc(g.unit)}" placeholder="km, dies, €…" autocapitalize="off"></label></div>
  <div class="two"><label>Botó ràpid suma<input name="step" inputmode="decimal" value="${field(g.step)}"></label><label>Categoria<select name="cat">${opts(Object.fromEntries(CATS.map(c => [c, c])), g.cat)}</select></label></div>
  <div class="two"><label>Comença<input type="date" name="start" value="${g.start}"></label><label>Acaba<input type="date" name="end" value="${g.end}"></label></div>
  <fieldset><legend>Icona</legend><div class="picks">${Object.entries(GI).map(([k, l]) => `<label><input type="radio" name="icon" value="${k}" aria-label="${l}" ${k === g.icon ? 'checked' : ''}>${ic(k)}</label>`).join('')}</div></fieldset>${colors(g.color)}
  <label>Per què ho vols? (opcional)<textarea name="why" rows="2" maxlength="240">${esc(g.why)}</textarea></label>
  <fieldset><legend>Recordatori (opcional)</legend><div class="picks days">${DL.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" aria-label="${DIES[i]}" ${g.rem && g.rem.days.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div></fieldset><label>Hora<input type="time" name="time" value="${g.rem ? g.rem.time : '08:00'}"></label>
  <p class="err" role="alert"></p><button class="cta">${id ? 'Desa els canvis' : 'Crea el propòsit'}</button></form>`);
}
function subForm(s, id = '') {
  s = { name: '', price: '', cycle: '1', start: today(), end: '', color: Object.keys(COL)[S.subs.length % 8], ...s };
  sheet(id ? 'Edita la subscripció' : 'Nova subscripció', `<form data-f="sub" data-id="${id}" novalidate><label>Nom<input name="name" maxlength="60" value="${esc(s.name)}" placeholder="Música, gimnàs…"></label>
  <div class="two"><label>Preu (€)<input name="price" inputmode="decimal" value="${field(s.price)}" placeholder="11,99"></label><label>Es cobra<select name="cycle">${opts(CYC, s.cycle)}</select></label></div>
  <label>Dia d'un càrrec (el primer o l'últim que recordis)<input type="date" name="start" value="${s.start}"></label><label>Últim dia, si l'has donat de baixa (opcional)<input type="date" name="end" value="${s.end}"></label>${colors(s.color)}
  <p class="err" role="alert"></p><button class="cta">${id ? 'Desa els canvis' : 'Afegeix-la'}</button>${id ? `<button type="button" class="danger" data-a="delSub" data-id="${id}">Esborra</button>` : ''}</form>`);
}

// --- Calendari (.ics): els avisos els fa el calendari del mòbil, encara que l'app estigui tancada
const ICD = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], c8 = d => d.replace(/-/g, '');
const ie = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const fold = l => { const e = new TextEncoder(); let out = '', n = 0; for (const ch of l) { const b = e.encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
const ics = ev => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Proposits//CA', ...ev.flatMap(e => ['BEGIN:VEVENT', `UID:${uid()}@proposits`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, ...e, 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
function goalEvent(g) {
  const t = today(); let d = g.start > t ? g.start : t; while (!g.rem.days.includes(wd(d))) d = plus(d, 1);
  if (d > g.end) return null; const h = g.rem.time.replace(':', '') + '00';
  return [`DTSTART:${c8(d)}T${h}`, 'DURATION:PT15M', `RRULE:FREQ=WEEKLY;BYDAY=${g.rem.days.map(i => ICD[i]).join(',')};UNTIL=${c8(g.end)}T235959`, `SUMMARY:${ie(g.name)}`, ...(g.why ? [`DESCRIPTION:${ie(g.why)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ie(g.name)}`, 'TRIGGER:PT0S', 'END:VALARM'];
}
function subEvent(s) {
  const d = occ(s, today(), plus(today(), 370))[0]; if (!d) return null;
  const day = +s.start.slice(8), by = day > 28 ? `;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i)};BYSETPOS=-1` : '', n = `${ie(s.name)}: ${ie(eur(s.price))}`;
  return [`DTSTART;VALUE=DATE:${c8(d)}`, `RRULE:${s.cycle === 'w' ? 'FREQ=WEEKLY' : `FREQ=MONTHLY;INTERVAL=${s.cycle}${by}`}${s.end ? ';UNTIL=' + c8(s.end) : ''}`, `SUMMARY:${n}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${n}`, 'TRIGGER:-PT15H', 'END:VALARM'];
}
async function give(name, text, type) {
  const f = new File([text], name, { type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// --- Accions
let tt;
function toast(msg, undo) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(tt);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Desfés'; b.onclick = () => { el.hidden = true; undo(); }; el.append(b); } else el.style.paddingRight = '18px';
  if (undo) el.style.paddingRight = ''; tt = setTimeout(() => (el.hidden = true), 5000);
}
const commit = fn => { const old = JSON.stringify(S); fn(); if (save()) { render(); return true; } S = JSON.parse(old); render(); return false; };
const sure = b => { if (b.dataset.ok) return true; b.dataset.ok = 1; b.textContent = 'Segur? Torna-hi'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Esborra'; } }, 4000); return false; };
const bump = (b, k) => { const i = b.parentNode.querySelector('input'), v = parse(i.value); i.value = field(Math.round(((fin(v) ? v : 0) + k * b.dataset.s) * 1e6) / 1e6); };
const A = {
  tab: id => { tab = id; render(); scrollTo(0, 0); },
  plus: () => sheet('Què vols afegir?', `<div class="empty"><button class="tpl" data-a="newGoal">${ic('target')}Un propòsit</button><button class="tpl" data-a="newSub">${ic('card')}Una subscripció</button></div>`),
  close: () => dlg.close(), goal: goalSheet, log: logSheet, many: manySheet, newGoal: () => goalForm({}), tpl: id => goalForm(TPL[id]), editGoal: id => goalForm(find(id), id),
  newSub: () => subForm({}), sub: id => subForm(findS(id), id),
  quick: id => {
    const g = find(id), l = { id: uid(), d: today(), n: g.step }, was = info(g).done;
    if (commit(() => g.log.push(l))) toast(!was && info(g).done ? `${g.name}: complert!` : `Apuntat: +${un(g.step, g.unit)}`, () => commit(() => { const h = find(id); if (h) h.log = h.log.filter(k => k.id !== l.id); }));
  },
  delLog: (id, b) => { if (commit(() => { const g = find(id); g.log = g.log.filter(l => l.id !== b.dataset.l); })) goalSheet(id); },
  delGoal: (id, b) => { if (sure(b) && commit(() => (S.goals = S.goals.filter(g => g.id !== id)))) dlg.close(); },
  delSub: (id, b) => { if (sure(b) && commit(() => (S.subs = S.subs.filter(s => s.id !== id)))) dlg.close(); },
  inc: (_, b) => bump(b, 1), dec: (_, b) => bump(b, -1),
  mon: id => { month += +id; render(); }, day: id => { sel = id; render(); }, week: id => { week = +id; render(); },
  icsGoal: id => { const e = goalEvent(find(id)); e ? give('recordatori.ics', ics([e]), 'text/calendar') : toast('Ja no queda cap dia de recordatori.'); },
  icsSubs: () => give('subscripcions.ics', ics(S.subs.map(subEvent).filter(Boolean)), 'text/calendar'),
  export: () => give(`copia-proposits-${today()}.json`, JSON.stringify({ app: 'proposits', v: 1, ...S }), 'application/json'),
  import: () => $('#file').click(),
  restore: () => { const n = pending; pending = null; const was = broken; broken = false; if (n && commit(() => (S = n))) { dlg.close(); toast('Còpia restaurada.'); } else broken = was; },
};
let pending = null;
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.id, b); else if (e.target === dlg && e.clientY < dlg.getBoundingClientRect().top) dlg.close(); });
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (j.app !== 'proposits') throw 0; pending = clean(j); } catch { toast("Aquest fitxer no és una còpia vàlida. No s'ha canviat res."); return; }
  sheet('Restaura la còpia', `<div class="empty"><p>La còpia té ${pending.goals.length} propòsits i ${pending.subs.length} subscripcions. Substituirà tot el que hi ha ara en aquest mòbil.</p><button class="cta" data-a="restore">Restaura</button></div>`);
};
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = new FormData(f), id = f.dataset.id, s = k => String(v.get(k) ?? '').trim(), bad = m => { const p = f.querySelector('.err'); p.textContent = m; p.scrollIntoView({ block: 'center' }); };
  const day = s('d');
  if ('d' in f.elements && (!isDate(day) || day > today())) return bad("Tria un dia que no sigui posterior a avui.");
  if (f.dataset.f === 'log') {
    const n = parse(s('n')); if (!fin(n) || !n) return bad('Escriu quant has avançat.');
    if (commit(() => find(id).log.push({ id: uid(), d: day, n }))) goalSheet(id);
  } else if (f.dataset.f === 'many') {
    const L = S.goals.map(g => [g, s(g.id) === '' ? 0 : parse(s(g.id))]); if (L.some(l => !fin(l[1]))) return bad('Hi ha un número que no s\'entén.');
    const k = L.filter(l => l[1]); if (!k.length) return bad('Apunta com a mínim un avanç.');
    if (commit(() => k.forEach(([g, n]) => g.log.push({ id: uid(), d: day, n })))) { dlg.close(); toast(k.length === 1 ? 'Un avanç apuntat.' : `${k.length} avanços apuntats.`); }
  } else if (f.dataset.f === 'goal') {
    const target = parse(s('target')), step = parse(s('step')), days = v.getAll('days').map(Number);
    if (!s('name')) return bad('Posa-li un nom.'); if (!(target > 0)) return bad("L'objectiu ha de ser un número més gran que zero."); if (!(step > 0)) return bad('El botó ràpid ha de sumar més que zero.');
    if (!isDate(s('start')) || !isDate(s('end')) || s('end') < s('start')) return bad("La data final ha de ser posterior a la d'inici."); if (days.length && !s('time')) return bad("Tria l'hora del recordatori.");
    const n = { name: s('name'), target, step, unit: s('unit'), cat: s('cat'), start: s('start'), end: s('end'), icon: s('icon'), color: s('color'), why: s('why'), rem: days.length ? { days, time: s('time') } : null };
    const nid = id || uid(); if (commit(() => id ? Object.assign(find(id), n) : S.goals.push({ id: nid, log: [], ...n }))) { if (!id) tab = 'goals'; render(); goalSheet(nid); }
  } else if (f.dataset.f === 'sub') {
    const price = parse(s('price')); if (!s('name')) return bad('Posa-li un nom.'); if (!(price >= 0)) return bad('Escriu el preu, per exemple 11,99.');
    if (!isDate(s('start'))) return bad("Tria el dia d'un càrrec."); if (s('end') && (!isDate(s('end')) || s('end') < s('start'))) return bad("L'últim dia no pot ser anterior al càrrec.");
    const n = { name: s('name'), price, cycle: s('cycle'), start: s('start'), end: s('end'), color: s('color') };
    if (commit(() => id ? Object.assign(findS(id), n) : S.subs.push({ id: uid(), ...n }))) { tab = 'subs'; render(); dlg.close(); }
  }
});
addEventListener('storage', e => { if (e.key === KEY && !dlg.open) { load(); render(); } });
let seen = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && seen !== today()) { seen = sel = today(); month = mi(seen); render(); } });
load(); render();
navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
