'use strict';
// PLA: dies que falten, cronòmetre, tasques, calendari i simulacres, tot sobre les mateixes dades.
// Col·leccions: config/main (examen, objectius, estratègia), plan/all (assignatures per dia),
// days/AAAA-MM-DD (què s'ha fet aquí), auto/AAAA-MM-DD (tests i exàmens de l'app PIR, amb encerts per assignatura)
// i tv/AAAA-MM-DD (el que s'apunta a la Tercera volta). Una tasca programada omple auto i tv.
{
const $ = s => document.querySelector(s), view = v => $(`main>[data-view=${v}]`);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const p2 = n => String(n).padStart(2, '0'), num = v => (Number.isFinite(+v) && +v > 0 ? Math.round(+v) : 0), clamp = x => Math.max(0, Math.min(1, x || 0));
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, today = () => ymd(new Date());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }, diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const WD = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'], MC = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
const sd = s => `${WD[pd(s).getDay()]} ${pd(s).getDate()} ${MC[pd(s).getMonth()]}`, ld = s => pd(s).toLocaleDateString('ca-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const hms = s => `${Math.floor(s / 3600)}:${p2(Math.floor(s / 60) % 60)}:${p2(Math.floor(s) % 60)}`, hm = s => `${Math.floor(s / 3600)}:${p2(Math.floor(s / 60) % 60)}`;
const say = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const n0 = n => n.toLocaleString('ca-ES'), pct = x => x.toLocaleString('ca-ES', { maximumFractionDigits: 1 }) + '\u00a0%';
const I = { paint: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2.1-1 1.7-2.2-.5-1.7.5-3 2.3-3h1.9c1.7 0 2.6-1.1 2.6-2.9C20.5 7.3 16.8 3.5 12 3.5z"/><path d="M8 10.5h.01M12 7.7h.01M16 10.5h.01M8.3 14.5h.01"/>', reload: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.3M20 4.5v4.8h-4.8"/>', undo: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4 9.3M4 4.5v4.8h4.8"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  avui: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 2.5h5"/>', calendari: '<path d="M4 6h16v14.5H4zM4 10.5h16M8 3.5V7M16 3.5V7"/>', simulacres: '<path d="M6 3.5h12v17H6zM9 9l1.5 1.5L13 8M9 15l1.5 1.5L13 14M15 9.5h.5M15 15.5h.5"/>', estrategia: '<path d="M6 21V4M6 4.5h12l-2.5 4 2.5 4H6"/>' };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const BR = '<svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><use href="#brp"/></svg>';
const TONS = ['blau', 'porpra', 'vermell', 'verd', 'negre'];
// Noms de les assignatures a l'app PIR i al calendari
const NOM = { 'Clínica infanto-juvenil': 'Infantil', 'Tratamientos infantil': 'Infantil', Psicopatología: 'Psicopatologia', Psicoterapias: 'Psicoteràpies', 'Evaluación Psicológica': 'Avaluació', 'Psicología de la Salud': 'Salut', 'Personalidad y Diferencial': 'Personalitat', 'Psicología Básica': 'Bàsica', 'Metodología y Psicometría': 'Experimental', 'Psicología Evolutiva': 'Evolutiva', 'Psicología Social': 'Social', Psicobiología: 'Biologia', 'Clínica adultos': 'Clínica adults', 'Tratamientos adultos': 'Clínica adults' };
const AREES = [['Clínica adults', /^Clínica/], ['Infantil', /^Infantil/], ['Avaluació', /^Avaluació/], ['Psicoteràpies', /^Psicoteràpies/], ['Altres assignatures', /./]];

/* ---------- dades ---------- */
let cfg = {}, plan = {}, days = {}, auto = {}, tv = {}, db = null, dl = null, run = null, sel = null, tab = 'avui';
const loaded = {}, goal = () => ({ h: 8, q: 250, p: 7000, ...cfg.goals }), ready = () => loaded.config && loaded.plan && loaded.days;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('pla-' + k)); localStorage.setItem('pla-' + k, JSON.stringify(v)); } catch { return null; } };
// El que s'apunta aquí mana; si no hi ha res, val el de la Tercera volta
const rec = d => { const t = tv[d]; if (!t) return days[d] || {}; const r = { ...days[d] }; for (const k of ['sok', 'sko', 'sbl', 'q', 'ok', 'note']) if (r[k] === undefined && t[k] !== undefined) r[k] = t[k]; if (!r.th && t.teoria) r.th = subj(d); return r; };
const item = d => plan[d] || {}, subj = d => (item(d).sub || []).filter(Boolean);
const secsOn = d => num(rec(d).secs) + (run && run.day === d ? Math.max(0, (Date.now() - run.start) / 1000) : 0);
const qOn = d => Math.max(num(rec(d).q), num((auto[d] || {}).n));
const simOn = d => { const r = rec(d); return num(r.sok) + num(r.sko) ? { ok: num(r.sok), ko: num(r.sko), bl: num(r.sbl) } : (auto[d]?.sims || [])[0] || null; };
const since = d => d >= (cfg.since || cfg.start || '');
const areas = () => { const A = {}; for (const d in auto) if (since(d)) for (const [k, v] of Object.entries(auto[d].by || {})) { const n = NOM[k] || k, a = A[n] = A[n] || [0, 0]; a[0] += num(v[0]); a[1] += num(v[1]); } return A; };
const areaT = s => { const a = areas()[s]; return a && a[0] + a[1] >= 10 ? [a[0] / (a[0] + a[1]) * 100, a[0] + a[1]] : null; };
const netes = s => 3 * s.ok - s.ko, netC = n => (n >= 380 ? 'good' : n >= 365 ? 'meh' : 'bad');
const accOn = d => { const a = auto[d], r = rec(d), s = simOn(d); if (a && num(a.ok) + num(a.ko)) return [num(a.ok), num(a.ko)]; if (s) return [s.ok, s.ko]; if (num(r.q) && num(r.ok)) return [Math.min(num(r.ok), num(r.q)), Math.max(0, num(r.q) - num(r.ok))]; return [0, 0]; };
const last = d => cfg.exam && d >= cfg.exam;

// Les tasques d'un dia surten del pla (assignatura, simulacre), del cronòmetre (hores) i dels comptadors.
function tasks(d) {
  if (cfg.exam === d) return [{ id: 'examen', t: 'Examen PIR', share: rec(d).tick?.includes('examen') ? 1 : 0, tick: 1 }];
  const g = goal(), r = rec(d), L = [], th = r.th || [], S = subj(d), q = qOn(d), sec = secsOn(d), steps = num(r.steps), sim = simOn(d);
  L.push({ id: 'passos', t: `${n0(steps)}/${n0(g.p)} passos`, share: steps / g.p, n: steps, step: 1000 });
  L.push({ id: 'estudi', t: `Estudi ${hm(sec)} de ${g.h} h`, share: sec / 3600 / g.h, auto: 1, s: 'Ve del cronòmetre' });
  (cfg.extra || ['Esport']).forEach(x => L.push({ id: 'x:' + x, t: x, tick: 1, share: (r.tick || []).includes(x) ? 1 : 0 }));
  if (S.length) { const next = S.find(x => !th.includes(x)), i = S.indexOf(next), after = S.slice(i + 1).find(x => !th.includes(x)); L.push({ id: 'teoria', t: next || S[S.length - 1], share: next ? S.filter(x => th.includes(x)).length / S.length : 1, next, tick: 1, s: next ? (after ? `Teoria · després, ${after}` : 'Teoria') : S.length > 1 ? S.slice(0, -1).join(', ') + ' també fet' : 'Teoria feta' }); }
  if (item(d).sim) L.push({ id: 'simulacre', t: 'Simulacre', share: sim ? 1 : 0, sim: 1, s: sim ? `${netes(sim)} netes` : 'Toca per posar el resultat' });
  else { const a = auto[d], [ok, ko] = accOn(d); L.push({ id: 'preguntes', t: `${n0(q)}/${n0(g.q)} preguntes`, share: q / g.q, n: q, step: 25, min: a ? num(a.n) : 0, s: ok + ko ? pct(ok / (ok + ko) * 100) + ' d’encert' : '' }); }
  return L;
}
const cls = a => (a >= 75 ? 'good' : a >= 70 ? 'meh' : 'bad');
const share = d => { const L = tasks(d); return L.reduce((a, x) => a + clamp(x.share), 0) / L.length; };

/* ---------- desar ---------- */
const tmr = {}, pend = {};
function touch(d, ch) {
  if (!ready()) { toast('Encara s’estan carregant les dades.'); return false; }
  days[d] = { ...rec(d), ...ch, t: Date.now() }; pend[d] = (pend[d] || 0) + 1;
  clearTimeout(tmr[d]); tmr[d] = setTimeout(() => flush(d), 500); draw(); return true;
}
const busy = {};
async function flush(d) {
  if (!db || busy[d] || !pend[d]) return; busy[d] = true; const n = pend[d];
  try { await db.doc('days/' + d).set(days[d]); if (pend[d] === n) delete pend[d]; note(''); }
  catch { note('No s’ha pogut desar. Ho torno a provar d’aquí a uns segons.'); await new Promise(r => setTimeout(r, 5000)); }
  busy[d] = false; if (pend[d]) flush(d);
}
const put = async (p, v) => { try { await db.doc(p).set(v); return true; } catch { toast('No s’ha pogut desar.'); return false; } };
const setCfg = ch => { if (!ready()) return; cfg = { ...cfg, ...ch }; draw(); return put('config/main', cfg); };
const note = t => { $('#note').textContent = t; $('#note').hidden = !t; };
let toT; function toast(t, undo) { const b = $('#toast'); b.textContent = t; if (undo) { const x = document.createElement('button'); x.textContent = 'Desfés'; x.onclick = () => { b.hidden = true; undo(); }; b.append(x); } b.hidden = false; clearTimeout(toT); toT = setTimeout(() => (b.hidden = true), 6000); }

/* ---------- cronòmetre, compartit amb el widget i la Tercera volta ---------- */
// La descripció d'un fitxer de Drive guarda {run, day, log:{data: segons}, ids}. Cada toc és una operació amb hora i id
// pròpies que s'aplica sobre la còpia més nova: cap toc compta dues vegades i cap dispositiu n'esborra un altre.
let mcp = null, ops = LS('ops') || [], syncing = false, again = false, sync = '';
run = LS('run');
function applyOps(f, list) {
  const s = { v: 1, run: f.run || 0, day: f.day || '', log: { ...f.log }, ids: [...(f.ids || [])] };
  for (const o of list) { if (s.ids.includes(o.id)) continue;
    if (o.k === 'start' && !s.run) { s.run = o.t; s.day = o.day; }
    if (o.k === 'stop' && s.run) { s.log[s.day] = (s.log[s.day] || 0) + Math.max(0, Math.round((o.t - s.run) / 1000)); s.run = 0; }
    if (o.k === 'add') s.log[o.day] = Math.max(0, (s.log[o.day] || 0) + o.secs);
    s.ids = [...s.ids, o.id].slice(-8); }
  return s;
}
const linked = () => !!cfg.file && !window.PLA_LOCAL;
function push(o) { LS('run', run); if (!linked()) return; o.id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); ops = [...ops, o].slice(-40); LS('ops', ops); syncNow(); }
function toggle() {
  if (!ready()) return toast('Encara s’estan carregant les dades.'); const t = Date.now();
  if (run) { const d = run.day, el = Math.round((t - run.start) / 1000); run = null; touch(d, { secs: num(rec(d).secs) + Math.max(0, el) }); push({ k: 'stop', t }); }
  else { run = { start: t, day: today() }; push({ k: 'start', t, day: run.day }); } draw();
}
function add(secs, d = today()) { const was = num(rec(d).secs), real = Math.max(-was, secs); if (real && touch(d, { secs: was + real })) push({ k: 'add', secs: real, day: d }); }
async function syncNow() {
  if (!mcp || !ready() || !linked()) return; if (syncing) { again = true; return; } syncing = true;
  try {
    const r = await mcp.callTool('Google Drive', 'get_file_metadata', { fileId: cfg.file, excludeContentSnippets: true }, { cache: false });
    const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload; let s = JSON.parse(p.description); if (!s || typeof s.log !== 'object' || !s.log) throw 0;
    if (ops.length) { const sent = ops.slice(), next = applyOps(s, sent); await mcp.callTool('Google Drive', 'update_file', { fileId: cfg.file, description: JSON.stringify(next) }); ops = ops.filter(o => !sent.some(x => x.id === o.id)); LS('ops', ops); s = next; }
    if (!ops.length) { // el que diu el fitxer mana
      for (const [d, v] of Object.entries(s.log)) if (/^\d{4}-\d\d-\d\d$/.test(d) && Math.abs(num(v) - num(rec(d).secs)) > 1) touch(d, { secs: num(v) });
      run = s.run ? { start: num(s.run), day: String(s.day) } : null; LS('run', run); }
    sync = 'ok';
  } catch (e) { sync = /reauth|not_connected|selection|manifest|policy|required|granted|capability|not_found/.test(e?.code || '') ? 'off' : 'wait'; }
  syncing = false; draw(); if (again) { again = false; syncNow(); }
}
const syncT = () => !linked() ? '' : sync === 'ok' ? 'Sincronitzat amb el widget' : sync === 'wait' ? 'Pendent de connexió: reintenta' : sync === 'off' ? 'Connecta Google Drive per sincronitzar' : 'Connectant amb el widget…';

/* ---------- avui ---------- */
const tone = () => (TONS.includes(cfg.to) ? cfg.to : 'blau');
const ringS = s => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="v" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="${clamp(s) * 100} 200"${s > 0 ? '' : ' hidden'}/></svg>`;
const mark = x => (x.share >= 1 ? '<svg class="mk on" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12"/><path d="M10 15.500l3.500 3.500 7-7.500"/></svg>' : `<svg class="mk" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12"/>${x.share > 0 ? `<circle class="v" cx="15" cy="15" r="12" pathLength="100" stroke-dasharray="${clamp(x.share) * 100} 200"/>` : ''}</svg>`);
const rows = d => tasks(d).map(x => `<div class="task ${x.share >= 1 ? 'done' : ''}"><button class="t" data-a="task" data-id="${E(x.id)}" data-d="${d}" ${x.tick ? `aria-pressed="${x.share >= 1}"` : ''}>${mark(x)}<span><b>${E(x.t)}</b>${x.s ? `<span class="s">${E(x.s)}</span>` : ''}</span></button>${x.step ? `<button class="pm" data-a="count" data-id="${x.id}" data-n="-${x.step}" data-d="${d}" aria-label="Treu ${x.step}" ${x.n > (x.min || 0) ? '' : 'disabled'}>−</button><button class="pm w2" data-a="count" data-id="${x.id}" data-n="${x.step}" data-d="${d}">+${n0(x.step)}</button>` : ''}</div>`).join('');
function late() { const t = today(), L = []; for (const d of Object.keys(plan).sort()) if (d < t && d >= (cfg.from || t) && d !== cfg.exam) subj(d).forEach(s => (rec(d).th || []).includes(s) || (/decidir/i.test(s)) || L.push([d, s])); return L; }
// Una sola frase que uneix hores, preguntes i assignatura
function advice() {
  const t = today(), g = goal(), h = g.h - secsOn(t) / 3600, q = item(t).sim ? 0 : g.q - qOn(t), L = tasks(t), left = L.filter(x => x.share < 1);
  if (!left.length) return 'Tot fet per avui.';
  if (h > 0 && q > 0) return `Et queden ${say(h * 3600)} i ${n0(q)} preguntes: unes ${Math.ceil(q / Math.max(h, .25))} per hora.`;
  if (h > 0) return `Et queden ${say(h * 3600)} d’estudi.`;
  return q > 0 ? `Hores fetes. Et falten ${n0(q)} preguntes.` : 'Hores i preguntes fetes.';
}
function timerTxt() {
  const t = run ? run.day : today(), g = goal(), s = secsOn(t), done = s >= g.h * 3600;
  return [hms(s), run ? 'Estudiant' : done ? 'Objectiu fet' : s > 0 ? 'En pausa' : 'Estudi d’avui', done ? '+' + say(s - g.h * 3600) : run ? `${g.h} h a les ${new Date(run.start + (g.h * 3600 - num(rec(t).secs)) * 1000).toLocaleTimeString('ca-ES', { hour: 'numeric', minute: '2-digit' })}` : `Falten ${say(g.h * 3600 - s)}`];
}
const fills = () => { const s = secsOn(run ? run.day : today()) / 3600; return Array.from({ length: goal().h }, (_, i) => Math.round(clamp(s - i) * 1000) / 10 + '%'); };
function head(d = today()) {
  const left = diff(d, cfg.exam), tot = diff(cfg.start, cfg.exam), gone = Math.max(0, Math.min(tot, diff(cfg.start, d) + 1));
  return `<div class="hero"><div><p class="sm">Dies al PIR</p><div class="br"><span>${left > 0 ? left : left === 0 ? 'Avui' : 'Fet'}</span>${BR}</div></div><button class="ring" data-a="tone" aria-label="Canvia el color de l’app. ${gone} de ${tot} dies del pla">${ringS(gone / tot)}${ic('paint')}</button><div class="now"><p class="sm">Avui</p><p class="h">${E(item(d).n || (left < 0 ? 'Examen fet' : 'Sense assignatura'))}</p><p class="tx">${E(advice())}${subj(d).filter(areaT).map(s => ` A ${E(s)} portes un ${pct(areaT(s)[0])} d’encert.`).join('')}${item(plus(d, 1)).n ? ` <span class="mut">Demà: ${E(item(plus(d, 1)).n)}.</span>` : ''}</p></div></div>`;
}
function avui() {
  const d = today(), g = goal(), [c, st, nt] = timerTxt(), L = tasks(d), left = L.filter(x => x.share < 1).length, P = late();
  const W = Array.from({ length: 7 }, (_, i) => plus(d, i - 6)), top = Math.max(3600, ...W.map(secsOn)), sum = W.reduce((a, x) => a + secsOn(x), 0), act = W.filter(x => secsOn(x) >= 60).length;
  return head() + `<div class="two"><div><section class="w" aria-label="Cronòmetre"><div class="head"><h2 id="st">${st}</h2><div class="tools">${linked() ? `<button class="ib" data-a="sync" aria-label="Actualitza">${ic('reload')}</button>` : ''}</div></div>
<div class="tm"><div class="clk" id="clk">${c}</div><button class="go" data-a="go">${run ? '<svg viewBox="0 0 16 18"><path d="M2 1h4v16H2zM10 1h4v16h-4z"/></svg>Pausa' : `<svg viewBox="0 0 16 18"><path d="M2 1l13 8-13 8z"/></svg>${secsOn(d) > 0 ? 'Reprèn' : 'Comença'}`}</button></div><div class="shelf" id="shelf" role="img" aria-label="Hores de l’objectiu">${fills().map(f => `<i style="--f:${f}"></i>`).join('')}</div>
<div class="foot"><span class="mut" id="nt">${nt}</span><span class="b2"><button data-a="add" data-n="-900" ${num(rec(d).secs) ? '' : 'disabled'}>−15 min</button><button data-a="add" data-n="900">+15 min</button></span></div>${syncT() ? `<button class="sync s" data-a="sync">${syncT()}</button>` : ''}</section></div>
<section class="w" aria-label="Tasques del dia"><div class="head"><div class="cnt"><b>${left || 'Fet'}</b>${left ? '<span class="mut">per fer</span>' : ''}</div><div class="tools"><button class="ib" data-a="reset" aria-label="Desmarca-ho tot">${ic('undo')}</button><button class="ib" data-a="goals" aria-label="Objectius i tasques">${ic('gear')}</button></div></div>${rows(d)}</section></div>
${P.length ? `<section class="pan"><div class="head"><h2>Teoria endarrerida</h2></div>${P.map(([x, s]) => `<div class="pr"><b>${E(s)}</b><button data-a="late" data-d="${x}" data-s="${E(s)}">Fet</button><span class="s">${sd(x)}</span></div>`).join('')}</section>` : ''}
<div class="two"><section class="pan"><div class="head"><h2>Últims 7 dies</h2><span class="mut s">${say(sum)}</span></div><div class="wk">${W.map(x => { const v = secsOn(x); return `<div class="${x === d ? 'me' : ''}"><span>${v >= 60 ? (v / 3600).toFixed(1).replace('.', ',') : ''}</span><i style="--f:${v / top * 100}%"></i><span>${WD[pd(x).getDay()]}</span></div>`; }).join('')}</div><p class="mut s" style="margin-top:12px">${act ? `${say(sum / act)} per dia d’estudi. ` : ''}${W.filter(x => secsOn(x) >= g.h * 3600).length} de 7 dies amb ${g.h} h.</p></section>${totals()}</div>
<section class="pan"><h2>Còpia de les dades</h2><p class="mut" style="margin:8px 0 14px">${window.PLA_LOCAL ? 'Les dades es guarden només en aquest mòbil. Carrega el fitxer de la versió de Claude o desa’n una còpia.' : 'Desa un fitxer amb tot el pla per tenir-ne una còpia o carregar-lo a l’app instal·lada al mòbil.'}</p><div class="acts"><button class="p" data-a="save">Desa les dades</button><button data-a="load">Carrega una còpia</button></div></section>`;
}
function upd() { const u = Math.max(0, ...Object.values(auto).map(a => num(a.updated))); if (!u) return ''; const d = new Date(u), h = d.toLocaleTimeString('ca-ES', { hour: 'numeric', minute: '2-digit' }); return `<p class="mut s" style="margin-top:14px">Últims resultats rebuts de l’app PIR: ${ymd(d) === today() ? 'avui' : sd(ymd(d))} a les ${h}.</p>`; }
function totals() {
  const all = [...new Set([...Object.keys(days), ...Object.keys(auto)])].filter(d => d <= today() && since(d)); let s = 0, n = 0, q = 0, ok = 0, ko = 0;
  all.forEach(d => { const v = secsOn(d), [a, b] = accOn(d), m = simOn(d); if (v >= 60) { s += v; n++; } q += Math.max(qOn(d), m ? m.ok + m.ko + m.bl : 0); ok += a; ko += b; });
  const a = ok + ko ? ok / (ok + ko) * 100 : null;
  return `<section class="pan"><div class="head"><h2>Tot el pla</h2></div><div class="kpi"><div><b>${Math.round(s / 3600)} h</b><span>en ${n} dies</span></div><div><b>${n ? hm(s / n) : '–'}</b><span>hores de mitjana</span></div><div><b>${n0(q)}</b><span>preguntes</span></div><div><b class="${a == null ? '' : a >= 75 ? 'good' : a >= 70 ? 'meh' : 'bad'}">${a == null ? '–' : pct(a)}</b><span>d’encert, objectiu 75 %</span></div></div>${upd()}</section>`;
}

/* ---------- calendari ---------- */
function calendari() {
  const t = today(), K = Object.keys(plan).sort(); if (!K.length) return '<div class="pan">Encara no hi ha cap dia al pla.</div>';
  if (!sel || !plan[sel]) sel = plan[t] ? t : t < K[0] ? K[0] : K[K.length - 1];
  const a = plus(K[0], -((pd(K[0]).getDay() + 6) % 7)), n = Math.ceil((diff(a, K[K.length - 1]) + 1) / 7) * 7, p = item(sel), r = rec(sel), ex = sel === cfg.exam;
  const grid = Array.from({ length: n }, (_, i) => { const d = plus(a, i); if (!plan[d]) return '<i></i>'; const f = d > t ? 0 : share(d); return `<button data-a="sel" data-d="${d}" class="${d === t ? 'today ' : ''}${d === sel ? 'sel ' : ''}${d < t ? 'past' : ''}" ${d === sel ? 'aria-current="date"' : ''} style="--f:${Math.round(f * 100)}%" aria-label="${ld(d)}: ${E(plan[d].n)}${d <= t ? `, ${Math.round(f * 100)} % fet` : ''}"><u>${pd(d).getDate()}</u>${plan[d].sim || d === cfg.exam ? '<em></em>' : ''}</button>`; }).join('');
  const parts = [['Repàs', p.r], ['Matí', p.m], ['Tarda', p.a], ['Extra', p.x]].filter(x => x[1]);
  const day = `<section class="pan"><div class="head"><p class="mut">${ld(sel)}</p><div class="tools">${ex ? '' : `<button class="ib" data-a="edit" aria-label="Canvia el pla d’aquest dia">${ic('edit')}</button>`}</div></div><p class="h" style="font-size:27px">${E(p.n)}</p>${parts.length ? `<dl class="parts">${parts.map(x => `<dt>${x[0]}</dt><dd>${E(x[1])}</dd>`).join('')}</dl>` : ''}${subj(sel).filter(areaT).map(s => `<p style="margin-top:8px"><b class="${cls(areaT(s)[0])}">${pct(areaT(s)[0])}</b> <span class="mut">d’encert a ${E(s)}, en ${n0(areaT(s)[1])} preguntes</span></p>`).join('')}${p.d ? `<p class="mut" style="margin-top:8px">${E(p.d)}</p>` : ''}
${sel <= t || ex ? `<div style="margin-top:12px">${rows(sel)}</div>` : ''}${sel <= t && !ex ? `<div class="acts" style="margin-top:12px"><button data-a="day">Hores, preguntes i notes</button></div>` : ''}${r.note ? `<p class="mut" style="margin-top:12px;white-space:pre-wrap">${E(r.note)}</p>` : ''}</section>`;
  const nx = K.filter(d => d > t).slice(0, 7);
  // Blocs per àrea: els dies següents i les hores del cronòmetre, repartides entre les assignatures de cada dia
  const B = AREES.map(([n]) => ({ n, left: 0, secs: 0, done: 0, tot: 0 })), B4 = s => B[AREES.findIndex(x => x[1].test(s))], real = s => s && !/^(Descans|Lliure|Simulacre|Errors)/i.test(s) && !/decidir/i.test(s);
  K.forEach(d => { const p = plan[d], S = subj(d).filter(real); if (d > t) [p.m, p.a, p.x].filter(real).forEach(s => B4(s).left++); S.forEach(s => { const b = B4(s); b.tot++; if ((rec(d).th || []).includes(s)) b.done++; b.secs += secsOn(d) / (S.length + (p.sim ? 1 : 0)); }); });
  const mx = Math.max(1, ...B.map(b => b.left));
  return `<div class="hero" style="grid-template-columns:1fr"><div><p class="sm">Dia del pla</p><div class="br l"><span>${K.filter(d => d <= t && d !== cfg.exam).length} de ${K.length - 1}</span>${BR}</div></div></div><div class="two"><section class="pan"><div class="cal">${['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg'].map(x => `<span>${x}</span>`).join('')}${grid}</div><p class="mut s" style="margin-top:12px">Cada dia s’omple amb les tasques fetes. El punt marca simulacre o examen.</p></section>${day}</div>
<div class="two"><section class="pan"><div class="head"><h2>Propers dies</h2></div>${nx.map(d => `<button class="pr" data-a="sel" data-d="${d}"><b>${E(plan[d].n)}</b><span class="v mut">${sd(d)}</span></button>`).join('') || '<p class="mut">No en queda cap.</p>'}</section>
<section class="pan"><div class="head"><h2>Blocs que queden</h2></div>${B.map(b => `<div class="pr"><b>${b.n}</b><span class="v">${b.left}</span><span class="s">${b.secs >= 60 ? say(b.secs) + ' d’estudi · ' : ''}${b.done} de ${b.tot} teories</span><span class="track"><i style="width:${b.left / mx * 100}%"></i></span></div>`).join('')}</section></div>`;
}

/* ---------- simulacres ---------- */
const nomS = s => (s.t ? s.t.replace(/^simul\S+/i, 'Simulacre').replace(/^convocat\S+( PIR)?/i, 'Convocatòria').replace(/ \((examen|CEDE).*$| · versión.*$| v0$/i, '') : 'Simulacre');
// Exàmens complets de l'app PIR i resultats posats a mà, sense repetir el mateix
const sims = () => { const L = []; for (const d of new Set([...Object.keys(days), ...Object.keys(tv), ...Object.keys(auto)])) { const r = rec(d), A = (auto[d]?.sims || []).map(s => ({ d, ok: num(s.ok), ko: num(s.ko), bl: num(s.bl), t: String(s.t || ''), au: 1, conv: /convocat/i.test(s.t || '') })); if (num(r.sok) + num(r.sko) && !A.some(a => a.ok === num(r.sok) && a.ko === num(r.sko))) A.push({ d, ok: num(r.sok), ko: num(r.sko), bl: num(r.sbl) }); L.push(...A); } L.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)); const vist = new Set(); L.forEach(s => { if (s.t) { s.rep = vist.has(nomS(s)); vist.add(nomS(s)); } }); return L; };
const avg = a => (a.length ? Math.round(a.reduce((x, s) => x + netes(s), 0) / a.length) : 0);
function simulacres() {
  const L = sims(), u = L[L.length - 1], N = Object.keys(plan).sort().filter(d => plan[d].sim && !simOn(d) && d >= today()), F = cfg.strat?.cut;
  return `<div class="hero" style="grid-template-columns:1fr"><div><p class="sm">${u ? 'Últim simulacre, ' + sd(u.d) : 'Simulacres'}</p><div class="br"><span>${u ? netes(u) : '–'}</span>${BR}</div><p class="h">netes</p><p class="tx">${u ? `${u.ok} encerts i ${u.ko} errors.` : 'Posa el primer resultat el dia del simulacre.'}${u && F ? (netes(u) >= F ? ` ${netes(u) - F} per sobre de l’última plaça (~${F}).` : ` Et falten ${F - netes(u)} netes per a l’última plaça (~${F}).`) : ''}</p></div></div>
<section class="pan"><div class="head"><h2>Evolució</h2></div><div class="kpi" style="margin-bottom:14px"><div><b>${avg(L.filter(s => !s.conv && !s.rep).slice(-4)) || '–'}</b><span>mitjana dels últims simulacres</span></div><div><b>${avg(L.filter(s => s.conv && !s.rep).slice(-4)) || '–'}</b><span>mitjana de les últimes convocatòries, sense les repetides</span></div></div><svg id="ch" role="img" aria-label="Netes de cada simulacre"></svg></section>
<div class="two"><section class="pan"><div class="head"><h2>Pendents</h2></div>${N.map(d => `<button class="pr" data-a="sim" data-d="${d}" ${d > today() ? 'disabled style="opacity:1"' : ''}><b>${sd(d)}</b><span class="v mut">${d === today() ? 'Posa el resultat' : `d’aquí a ${diff(today(), d)} ${diff(today(), d) === 1 ? 'dia' : 'dies'}`}</span></button>`).join('') || '<p class="mut">No en queda cap.</p>'}</section>
<section class="pan"><div class="head"><h2>Fets</h2><button data-a="sim" data-d="">Afegeix</button></div>${L.slice().reverse().map(s => `<${s.au ? 'div' : `button data-a="sim" data-d="${s.d}"`} class="pr"><b>${E(nomS(s))}</b><span class="v ${netC(netes(s))}">${netes(s)} netes</span><span class="s">${sd(s.d)} · ${s.ok} / ${s.ko} / ${s.bl}${s.rep ? ' · repetida' : ''}</span><span class="s">${pct(s.ok / (s.ok + s.ko) * 100)}</span></${s.au ? 'div' : 'button'}>`).join('') || '<p class="mut">Encara cap.</p>'}</section></div>`;
}
function chart() {
  const g = $('#ch'); if (!g || !g.clientWidth || !cfg.exam) return; const W = g.clientWidth, H = 270, L = sims(), M = cfg.strat?.marks || [], cut = cfg.strat?.cut;
  const ds = [...L.map(s => s.d), ...M.map(m => m[0]), cfg.exam].sort(), x0 = ds[0], sp = Math.max(1, diff(x0, cfg.exam)), vs = [...L.map(netes), ...M.map(m => m[1]), cut || 375], lo = Math.floor((Math.min(...vs) - 8) / 20) * 20, hi = Math.ceil((Math.max(...vs) + 8) / 20) * 20;
  const X = d => 40 + diff(x0, d) / sp * (W - 62), Y = v => 12 + (hi - v) / (hi - lo) * (H - 46); let s = '';
  for (let v = lo; v <= hi; v += 20) s += `<path d="M40 ${Y(v)}H${W}" stroke="#ffffff1c"/><text x="0" y="${Y(v) + 4}">${v}</text>`;
  if (cut) s += `<path d="M40 ${Y(cut)}H${W}" stroke="var(--ac)" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += M.map(([d, v]) => `<path d="M${X(d)} ${Y(v) - 6}l6 6-6 6-6-6z" fill="none" stroke="var(--ac)" stroke-width="2"/>`).join('');
  const G = c => { const P = L.filter(a => !!a.conv === c); s += `<polyline points="${P.map(a => X(a.d) + ',' + Y(netes(a))).join(' ')}" fill="none" stroke="${c ? 'var(--ac)' : '#fff'}" stroke-width="2.5" ${c ? 'opacity=".55"' : ''}/>` + P.map(a => `<circle cx="${X(a.d)}" cy="${Y(netes(a))}" r="5" fill="${c ? 'var(--pan)' : '#fff'}" stroke="${c ? 'var(--ac)' : '#fff'}" stroke-width="2"/>`).join(''); }; G(true); G(false);
  s += `<text x="40" y="${H - 6}">${sd(x0).slice(3)}</text><text x="${W}" y="${H - 6}" text-anchor="end">examen</text>`; g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.innerHTML = s;
  let c = g.nextElementSibling; if (!c) { c = document.createElement('p'); c.className = 'mut s'; g.after(c); } c.textContent = ['Punts plens: simulacres. Punts buits: convocatòries.', cut && `Línia discontínua: última plaça, ~${cut} netes.`, M.length && 'Rombes: fites del pla.'].filter(Boolean).join(' ');
}

/* ---------- estratègia ---------- */
// Encert real per assignatura, de menys a més, amb el proper dia que toca al calendari
function live() {
  const A = Object.entries(areas()).filter(([, v]) => v[0] + v[1] >= 10).map(([n, [a, b]]) => ({ n, q: a + b, p: a / (a + b) * 100, d: Object.keys(plan).sort().find(d => d >= today() && subj(d).includes(n)) })).sort((a, b) => a.p - b.p);
  return A.length ? `<section class="pan"><div class="head"><h2>Encert per assignatura</h2></div>${A.map(x => `<div class="pr"><b>${E(x.n)}</b><span class="v ${cls(x.p)}">${pct(x.p)}</span><span class="s">${n0(x.q)} preguntes${x.d ? x.d === today() ? ' · toca avui' : ' · torna ' + sd(x.d) : ''}</span><span class="track"><i style="width:${x.p}%"></i><u style="left:75%"></u></span></div>`).join('')}<p class="mut s" style="margin-top:12px">S’actualitza amb els tests de l’app PIR. La ratlla blanca és l’objectiu del 75 %.</p></section>` : '';
}
function estrategia() {
  const S = cfg.strat || {}, W = S.weights || [], mx = Math.max(1, ...W.map(x => x[1])), tb = (h, r) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${E(x)}</th>`).join('')}</tr></thead><tbody>${r.map(a => `<tr>${a.map((x, i) => `<td${i ? ' style="white-space:nowrap"' : ''}>${E(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const box = (t, b, n) => `<section class="pan"><div class="head"><h2>${t}</h2></div>${b}${n ? `<p class="mut s" style="margin-top:12px">${E(n)}</p>` : ''}</section>`;
  return `<div class="hero" style="grid-template-columns:1fr"><div><p class="sm">Objectiu de l’examen</p><div class="br l"><span>${E(S.goal || '–')}</span>${BR}</div><p class="h">netes</p><p class="tx">${E(S.goalT || '')}</p></div></div><div class="two"><div>
${box('Calculadora de netes', '<div class="g3"><label>Encerts<input id="cOk" type="number" inputmode="numeric" min="0" max="210" value="148"></label><label>Errors<input id="cKo" type="number" inputmode="numeric" min="0" max="210" value="50"></label><div class="kpi" style="display:block"><b id="cN"></b><span id="cP"></span></div></div>')}
${W.length ? box('On es juguen els punts', W.map(([a, n]) => `<div class="pr" style="min-height:0"><b style="font-size:15px">${E(a)}</b><span class="v">${n}</span><span class="track"><i style="width:${n / mx * 100}%"></i></span></div>`).join(''), 'Preguntes aproximades en un examen de 200.') : ''}</div><div>
${live() || (S.weak ? box('On perds més punts', tb(['Àrea', 'Encert'], S.weak), S.weakN) : '')}
${box('Contestar o deixar en blanc', tb(['Situació', 'Netes'], [['No en saps res', '0'], ['Descartes 1 opció', '+0,33'], ['Descartes 2 opcions', '+1'], ['La saps', '+3']]), 'Valor esperat amb +3 per encert i −1 per error.')}</div></div><div class="two">
${S.fites ? box('Fites del pla', tb(['Moment', 'Simulacres', 'Reals', 'Encert'], S.fites), S.fitesN) : ''}${S.need ? box('Què et cal per a plaça', tb(['Errors', 'Encerts', 'Netes'], S.need), S.needN) : ''}</div>`;
}
const calc = () => { const a = $('#cOk'); if (!a) return; const s = { ok: num(a.value), ko: num($('#cKo').value) }, n = netes(s); $('#cN').textContent = n; $('#cN').className = netC(n); $('#cP').textContent = s.ok + s.ko ? pct(s.ok / (s.ok + s.ko) * 100) : ''; };

/* ---------- pintar ---------- */
const V = { avui, calendari, simulacres, estrategia }, LBL = { avui: 'Avui', calendari: 'Calendari', simulacres: 'Simulacres', estrategia: 'Estratègia' };
$('#dock').insertAdjacentHTML('beforeend', Object.keys(V).map(k => `<button data-go="${k}">${ic(k)}${LBL[k]}</button>`).join(''));
let dayDrawn = '';
const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function themeC() { const p = $('#dim'); p.style.color = 'var(--hd)'; px.fillStyle = getComputedStyle(p).color; px.fillRect(0, 0, 1, 1); $('meta[name=theme-color]').content = `rgb(${[...px.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; }
function draw() {
  const el = view(tab); dayDrawn = today(); document.body.dataset.c = tone(); themeC();
  if (!ready()) { if (!el.innerHTML) el.innerHTML = '<div class="pan">Carregant el pla…</div>'; return; }
  if (!cfg.exam) { el.innerHTML = '<div class="pan"><h2>Carrega el teu pla</h2><p class="mut" style="margin:10px 0 16px">A la versió de Claude, a baix de tot d’Avui, prem «Desa les dades». Després tria aquí aquest fitxer. Només cal fer-ho una vegada.</p><div class="acts"><button class="p" data-a="load">Tria el fitxer</button></div></div>'; $('#dock').hidden = true; return; }
  $('#dock').hidden = false;
  const f = document.activeElement, key = f && el.contains(f) && f.dataset.a ? `[data-a="${f.dataset.a}"]` + ['id', 'd', 'n', 'k'].filter(k => f.dataset[k]).map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('') : '';
  if (!(tab === 'estrategia' && el.dataset.ok && el.contains(f))) el.innerHTML = V[tab](); el.dataset.ok = 1; if (key) el.querySelector(key)?.focus({ preventScroll: true }); chart(); calc(); pill();
}
function pill() { const m = $('#mini'), t = timerTxt(); m.hidden = !ready() || !cfg.exam || tab === 'avui' && scrollY < 420; m.innerHTML = `${run ? '<i></i>' : ''}${t[0]}`; m.setAttribute('aria-label', (run ? 'Atura' : 'Engega') + ' el cronòmetre'); }
function tick() {
  if (dayDrawn && dayDrawn !== today() && !$('#dlg').open) draw();
  if (!run || !ready() || !cfg.exam) return; const [c, st, nt] = timerTxt(); pill(); if (tab !== 'avui' || !$('#clk')) return;
  $('#clk').textContent = c; $('#st').textContent = st; $('#nt').textContent = nt; fills().forEach((f, i) => $('#shelf').children[i]?.style.setProperty('--f', f));
  if (Math.floor(Date.now() / 1000) % 60 === 0) draw();
}
function go(t) { tab = V[t] ? t : 'avui'; document.body.dataset.v = tab; Object.keys(V).forEach((k, i) => { view(k).hidden = k !== tab; const b = $(`[data-go=${k}]`); if (k === tab) { b.setAttribute('aria-current', 'page'); $('#dk').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); }); scrollTo(0, 0); draw(); }
const route = () => go(location.hash.slice(1));

/* ---------- diàlegs ---------- */
let onSave = null;
const ask = (t, html, fn) => { $('#dT').textContent = t; $('#dF').innerHTML = html + '<p class="err" role="alert"></p><div class="acts"><button class="p">Desa</button></div>'; onSave = fn; $('#dlg').showModal(); };
const err = t => { $('.err').textContent = t; return false; }, val = n => $('#dF').elements[n].value.trim(), N = (n, l, v, x = '') => `<label>${l}<input name="${n}" type="number" inputmode="numeric" min="0" value="${v ?? ''}" ${x}></label>`;
function dSim(d) {
  const s = (d && sims().find(x => x.d === d && !x.au)) || {};
  ask('Resultat del simulacre', `<label>Dia<input name="d" type="date" value="${d || today()}" max="${today()}" ${d ? 'readonly' : ''}></label><div class="g3">${N('ok', 'Encerts', s.ok)}${N('ko', 'Errors', s.ko)}${N('bl', 'En blanc', s.bl)}</div><p class="mut s">Per esborrar-lo, deixa els encerts i els errors buits.</p>`, () => {
    const d = val('d'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > today()) return err('Tria un dia que ja hagi passat.'); const a = num(val('ok')), b = num(val('ko')), c = num(val('bl')); if (a + b + c > 210) return err('Sumen més de 210 preguntes.');
    if (!a && !b && !simOn(d)) return err('Posa els encerts i els errors.'); return touch(d, { sok: a || b ? a : '', sko: a || b ? b : '', sbl: a || b ? c : '' }); });
}
function dEdit(d) {
  const p = item(d), f = (n, l) => `<label>${l}<input name="${n}" list="ass" maxlength="40" value="${E(p[n] || '')}"></label>`;
  ask(sd(d), `<datalist id="ass">${[...new Set(Object.values(plan).flatMap(x => x.sub || []))].filter(s => !/decidir/i.test(s)).sort().map(s => `<option value="${E(s)}">`).join('')}<option value="Descans"></datalist>${f('r', 'Repàs')}${f('m', 'Matí')}${f('a', 'Tarda')}${f('x', 'Extra')}<label class="ck"><input name="sim" type="checkbox" ${p.sim ? 'checked' : ''}>Hi ha simulacre</label>`, async () => {
    const o = { ...p, r: val('r'), m: val('m'), a: val('a'), x: val('x') }; delete o.d; o.sim = $('#dF').elements.sim.checked; if (!o.sim) ['m', 'a', 'x'].forEach(k => /^simulacre$/i.test(o[k]) && (o[k] = ''));
    o.sub = [...new Set([o.m, o.a, o.x].filter(s => s && !/^(descans|lliure|simulacre)$/i.test(s)))]; o.n = [o.sub.join(' i '), o.sim ? (o.sub.length ? 'simulacre' : 'Simulacre') : ''].filter(Boolean).join(' i ') || 'Descans';
    if (!(await put('plan/all', { days: { ...plan, [d]: o } }))) return false; plan = { ...plan, [d]: o }; draw(); return true; });
}
function dDay(d) {
  const r = rec(d), a = num((auto[d] || {}).n), live = run && run.day === d;
  ask(ld(d), `<div class="g3">${N('h', 'Hores', Math.floor(num(r.secs) / 3600), live ? 'disabled' : '')}${N('mi', 'Minuts', Math.floor(num(r.secs) / 60) % 60, live ? 'disabled' : '')}${N('st', 'Passos', r.steps || '')}</div>${live ? '<p class="mut s">Per canviar les hores, atura el cronòmetre.</p>' : ''}${a ? `<p class="mut">${n0(a)} preguntes a l’app PIR, amb ${n0(num(auto[d].ok))} encerts.</p>` : ''}<div class="g3">${N('q', 'Preguntes', qOn(d) || '')}${N('ok', 'Encertades', r.ok || '')}</div><label>Notes<textarea name="no" rows="4" maxlength="4000" placeholder="Què t’ha costat, conceptes a repassar…">${E(r.note)}</textarea></label>`, () => {
    if (num(val('ok')) > num(val('q'))) return err('Hi ha més encerts que preguntes.'); const t = num(val('h')) * 3600 + num(val('mi')) * 60, was = Math.floor(num(r.secs) / 60) * 60; if (t > 86400) return err('Un dia té 24 hores.');
    const q = num(val('q')), ch = { steps: num(val('st')), ok: num(val('ok')) || '', note: val('no') }; if (q !== qOn(d)) ch.q = q; if (!touch(d, ch)) return false; if (!live && t !== was) add(t - was, d); return true; });
}
function dGoals() {
  const g = goal();
  ask('Objectius del dia', `<div class="g3">${N('h', 'Hores', g.h)}${N('q', 'Preguntes', g.q)}${N('p', 'Passos', g.p)}</div><label>Altres tasques, una per línia<textarea name="x" rows="4">${E((cfg.extra || ['Esport']).join('\n'))}</textarea></label>`, () => {
    const h = num(val('h')), q = num(val('q')), p = num(val('p')); if (h < 1 || h > 14 || !q || !p) return err('Les hores han de ser entre 1 i 14, i les preguntes i els passos més de 0.');
    setCfg({ goals: { h, q, p }, extra: [...new Set(val('x').split('\n').map(s => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 12) }); return true; });
}

/* ---------- còpia ---------- */
async function save() { if (!dl) return toast('Aquí no es pot desar cap fitxer.'); const docs = { 'config/main': cfg, 'plan/all': { days: plan } }; for (const d in days) docs['days/' + d] = days[d]; for (const d in auto) docs['auto/' + d] = auto[d]; for (const d in tv) docs['tv/' + d] = tv[d]; try { await dl.save({ filename: `pla-${today()}.json`, data: JSON.stringify({ app: 'pla', v: 1, docs }) }); } catch { /* cancel·lat */ } }
async function load(f) {
  let j; try { j = JSON.parse(await f.text()); if (j.app !== 'pla' || !j.docs?.['config/main']?.exam || !j.docs['plan/all']?.days) throw 0; } catch { return toast('Aquest fitxer no és una còpia de PLA.'); }
  let n = 0; for (const [p, v] of Object.entries(j.docs)) { const [c, d] = p.split('/'); if (!/^(config\/main|plan\/all|(days|auto|tv)\/\d{4}-\d\d-\d\d)$/.test(p) || !v || typeof v !== 'object') continue; // de cada dia es queda el més nou
    if (c === 'days' && num(rec(d).t) >= num(v.t) && days[d]) continue; if (c === 'auto' && auto[d] && num(auto[d].updated) >= num(v.updated)) continue; if (c === 'config' && cfg.exam || c === 'plan' && Object.keys(plan).length && !window.PLA_LOCAL) continue; if (!(await put(p, v))) return; n++; }
  toast(n ? 'Dades carregades.' : 'Ja ho tenies tot al dia.');
}

/* ---------- accions ---------- */
const A = {
  go: toggle, add: b => add(+b.dataset.n), goals: dGoals, save, load: () => $('#file').click(), edit: () => dEdit(sel), day: () => dDay(sel), sim: b => dSim(b.dataset.d),
  sync: () => { if (!mcp) return toast('Torna a obrir l’app per connectar amb Google Drive.'); sync = ''; draw(); syncNow(); },
  tone: () => setCfg({ to: TONS[(TONS.indexOf(tone()) + 1) % TONS.length] }),
  sel: b => { sel = b.dataset.d; draw(); if (b.classList.contains('pr')) view('calendari').querySelector('.two').scrollIntoView({ block: 'start' }); },
  late: b => touch(b.dataset.d, { th: [...(rec(b.dataset.d).th || []), b.dataset.s] }),
  reset: () => { const d = today(), r = rec(d), old = { th: r.th || [], tick: r.tick || [], steps: r.steps || 0, q: r.q || '' }; if (touch(d, { th: [], tick: [], steps: 0, q: '' })) toast('Tasques d’avui desmarcades.', () => touch(d, old)); },
  count: b => { const d = b.dataset.d, n = +b.dataset.n; b.dataset.id === 'passos' ? touch(d, { steps: Math.max(0, num(rec(d).steps) + n) }) : touch(d, { q: Math.max(0, qOn(d) + n) }); },
  task: b => { const d = b.dataset.d, x = tasks(d).find(y => y.id === b.dataset.id), r = rec(d); if (!x) return;
    if (x.auto) return d === today() ? (go('avui'), syncNow()) : dDay(d); if (x.sim) return (auto[d]?.sims || []).length && !num((days[d] || {}).sok) ? toast('El resultat ve de l’app PIR.') : dSim(d); if (x.step) return A.count({ dataset: { d, n: x.step, id: x.id } });
    if (x.id === 'teoria') { const th = r.th || [], S = subj(d); return touch(d, { th: x.next ? [...th, x.next] : th.filter(s => s !== S[S.length - 1]) }); }
    const k = x.id.replace(/^x:/, ''), T = r.tick || []; touch(d, { tick: T.includes(k) ? T.filter(s => s !== k) : [...T, k] }); },
};
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'), a = e.target.closest('[data-a]'); if (g) { if (location.hash.slice(1) === g.dataset.go) go(g.dataset.go); else location.hash = g.dataset.go; } else if (a && !a.disabled) A[a.dataset.a]?.(a); });
document.addEventListener('input', e => { if (/^c(Ok|Ko)$/.test(e.target.id)) calc(); });
$('#mini').onclick = toggle; $('#dX').onclick = () => $('#dlg').close(); $('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) $('#dlg').close(); });
$('#dF').addEventListener('submit', async e => { e.preventDefault(); $('.err').textContent = ''; if (onSave && (await onSave()) !== false) $('#dlg').close(); });
$('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) load(f); };
addEventListener('hashchange', route); addEventListener('scroll', () => ready() && pill(), { passive: true }); addEventListener('resize', chart); addEventListener('focus', syncNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(pend).forEach(flush); else { draw(); syncNow(); } });
setInterval(tick, 1000); setInterval(() => document.hidden || syncNow(), 60000);

/* ---------- pinzellada ---------- */
{ let z = 7, d = ''; const R = () => (z = z * 16807 % 2147483647) / 2147483647, f = n => n.toFixed(1);
  const hair = (a, b, y, h) => { const Y = x => y + 5 - x / 400 * 12 - Math.sin(x / 400 * Math.PI) * 5, m = (a + b) / 2, q = Y(m) * 2 - (Y(a) + Y(b)) / 2; d += `M${f(a)} ${f(Y(a))}Q${f(m)} ${f(q - h / 2)} ${f(b)} ${f(Y(b))}Q${f(m)} ${f(q + h * 1.5)} ${f(a)} ${f(Y(a) + h * .7)}z`; };
  for (let i = 0; i < 34; i++) { const t = i / 33, c = Math.abs(t - .5) * 2, a = 12 + c ** 3 * (20 + R() * 46) + (1 - t) * 10, b = 386 - c ** 3 * (24 + R() * 80) - t * 14, y = 6 + t * 88; hair(a, b, y, 3.5 + R() * 1.2); hair(a + 150, b - 6, y, 3.4); if (R() < .4) hair(b + 3 + R() * 8, b + 12 + R() * 22, y, 1.3); }
  $('#brp').setAttribute('d', d); }

/* ---------- arrencada ---------- */
route();
const late0 = setTimeout(() => note('Les dades tarden a carregar-se. Comprova la connexió i torna a obrir l’app.'), 12000);
(async () => {
  const use = async n => { try { return (await window.claude?.use?.(n)) || null; } catch { return null; } };
  db = await use('db'); if (!db) { clearTimeout(late0); note('Ara no es poden llegir les dades. Torna a obrir l’app amb la sessió iniciada.'); return; }
  const on = (c, fn) => db.collection(c).onSnapshot(s => { fn(s.docs); if (!s.metadata.fromCache && !loaded[c]) { loaded[c] = true; if (ready()) { clearTimeout(late0); note(''); syncNow(); } } if (loaded[c]) draw(); }, () => note('No s’han pogut carregar les dades.'));
  on('config', D => { const x = D.find(d => d.id === 'main'); if (x) cfg = { ...x.data() }; });
  on('plan', D => { const x = D.find(d => d.id === 'all'); if (x) plan = { ...x.data().days }; });
  on('days', D => D.forEach(d => { if (!pend[d.id]) days[d.id] = { ...d.data() }; }));
  on('auto', D => { auto = {}; D.forEach(d => (auto[d.id] = { ...d.data() })); });
  on('tv', D => { tv = {}; D.forEach(d => (tv[d.id] = { ...d.data() })); });
  use('downloads').then(x => (dl = x)); use('mcp').then(x => { mcp = x; if (x) syncNow(); else if (!window.PLA_LOCAL) { sync = 'off'; draw(); } });
})();
}
