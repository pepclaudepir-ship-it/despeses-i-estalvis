// Navegació, portada, prelectures i l'enllaç entre simulacres i llibreta.
{
const $ = i => document.getElementById(i), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), F = s => E(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const L = window.PIR_LOCAL, calm = matchMedia('(prefers-reduced-motion:reduce)'), n1 = (v, d = 1) => v.toFixed(d).replace('.', ',');
const EXAM = new Date(2027, 0, 23);
// Assignatures de prelectura: id, nom, dies de gener de 2027 (-1 = 31 de desembre), assignatura de la llibreta, àrees del simulacre
const SUBJ = [
  ['clinica-1', 'Clínica 1', '5 12', 'Clínica 1', ['Clínica 1']],
  ['clinica-2', 'Clínica 2', '4 11', 'Clínica 2', ['Clínica 2']],
  ['clinica-3', 'Clínica 3', '7 10 14', 'Clínica 3', ['Clínica 3']],
  ['clinica-4', 'Clínica 4', '2 5 12', 'Clínica 4', ['Clínica 4']],
  ['infantil-1', 'Infantil 1. Neurodesenvolupament', '1 10 14', 'Clínica infanto-juvenil', ['Clínica infanto-juvenil', 'Tratamientos infantil']],
  ['infantil-2', 'Infantil 2. Altres trastorns', '1 10 14', 'Clínica infanto-juvenil', ['Clínica infanto-juvenil', 'Tratamientos infantil']],
  ['psicoterapies', 'Psicoteràpies', '9 15', 'Psicoterapias', ['Psicoterapias']],
  ['avaluacio', 'Avaluació', '6 13', 'Evaluación Psicológica', ['Evaluación Psicológica']],
  ['psicopatologia', 'Psicopatologia', '3', 'Psicopatología', ['Psicopatología']],
  ['personalitat', 'Personalitat i diferencial', '', 'Personalidad y Diferencial', ['Personalidad y Diferencial']],
  ['psicobiologia', 'Psicobiologia', '-1 15', 'Psicobiología', ['Psicobiología']],
  ['evolutiva', 'Evolutiva', '3 8', 'Psicología Evolutiva', ['Psicología Evolutiva']],
  ['social', 'Social', '8', 'Psicología Social', ['Psicología Social']],
  ['experimental', 'Experimental', '17', 'Metodología y Psicometría', ['Metodología y Psicometría']],
  ['basica', 'Bàsica', '', 'Psicología Básica', ['Psicología Básica']],
  ['salut', 'Salut', '', 'Psicología de la Salud', ['Psicología de la Salud']],
];
const VS = ['inici', 'simulacres', 'errors', 'prelectura'];
const MES = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'], de = m => (/^[aeiou]/.test(m) ? 'd’' : 'de ') + m, al = m => (/^[aeiou]/.test(m) ? 'a l’' : 'al ') + m;
let mes = -1, view = '', docs = {}, marks = {}, db = null, cur = '', cover = false, state = 'load';
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const next = d => { const t = today(); for (const x of d.split(' ').filter(Boolean)) { const k = x < 0 ? new Date(2026, 11, 31) : new Date(2027, 0, +x); if (k >= t) return +k === +t ? 'Avui' : k.getDate() + (k.getMonth() ? ' de desembre' : ' de gener'); } return d ? 'Ja repassada' : 'Sense dia al calendari'; };
const say = t => { const o = $('toast'); o.textContent = t; o.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (o.hidden = true), 4000); };
const errs = a => (window.CUA ? CUA.S.concepts.filter(c => c.area === a).length : 0);

/* ---------- navegació ---------- */
const where = () => { const h = location.hash.slice(1); return h.startsWith('errors') ? 'errors' : h === 'prelectura' || SUBJ.some(s => s[0] === h) ? 'prelectura' : VS.includes(h) ? h : 'inici'; };
/* rail de vidre líquid: la vora del davant arriba abans que la del darrere i el color actiu només es veu dins la lent */
const RAIL = [['dock', '[aria-current]'], ['svn', '[aria-current]'], ['cst', '[aria-current]']].map(([i, q]) => {
  const el = $(i), base = el.querySelector('.rl'), cl = base.cloneNode(true), th = document.createElement('span');
  cl.classList.add('cl'); cl.inert = true; cl.setAttribute('aria-hidden', 'true'); cl.querySelectorAll('button').forEach(b => { b.tabIndex = -1; delete b.dataset.h; delete b.dataset.sv; }); th.className = 'th'; el.append(th, cl);
  return { el, q, base, cl, th, l: 0, r: 0, L: 0, a: null, raf: 0 };
});
const lim = x => Math.min(1, Math.max(0, x)), suau = x => { x = lim(x); return x * x * (3 - 2 * x); }, frena = x => 1 - (1 - lim(x)) ** 3;
function pon(o) {
  const { base, cl, th, l, r, L, a } = o, ox = base.offsetLeft, oy = base.offsetTop, W = base.offsetWidth, H = base.offsetHeight, ex = 12 * L, ey = 3 * L, x = l - ex, y = a.offsetTop - ey, w = r - l + 2 * ex, h = a.offsetHeight + 2 * ey;
  th.style.cssText = `--L:${L.toFixed(3)};width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(ox + x).toFixed(1)}px,${(oy + y).toFixed(1)}px)`;
  if (L < .01) { base.style.clipPath = ''; cl.style.visibility = ''; o.el.style.scale = ''; return; }
  const R = h / 2, m = 1 + .16 * L, cx = x + w / 2, cy = y + h / 2, B = 99, rr = (x, y, w, h, R) => `M${x + R} ${y}H${x + w - R}A${R} ${R} 0 0 1 ${x + w - R} ${y + h}H${x + R}A${R} ${R} 0 0 1 ${x + R} ${y}Z`;
  base.style.clipPath = `path(evenodd,"M${-B} ${-B}H${W + B}V${H + B}H${-B}Z${rr(x, y, w, h, R)}")`;
  cl.style.cssText = `visibility:visible;left:${ox}px;top:${oy}px;width:${W}px;height:${H}px;transform-origin:${cx}px ${cy}px;transform:scale(${m.toFixed(3)});clip-path:path("${rr(cx - w / 2 / m, cy - h / 2 / m, w / m, h / m, R / m)}")`;
  o.el.style.scale = (1 + .025 * L).toFixed(4);
}
function rail(now, solo) {
  for (const o of RAIL) {
    if (solo && o.el !== solo) continue;
    const a = o.base.querySelector(o.q); if (!a) { cancelAnimationFrame(o.raf); if (o.a) { o.L = 0; pon(o); o.el.classList.remove('mv'); } o.a = null; o.th.style.visibility = 'hidden'; continue; }
    if (!a.offsetWidth) continue;
    const l = a.offsetLeft, r = l + a.offsetWidth;
    if (now === true && o.a === a && o.L && o.l1 === l && o.r1 === r) continue;
    if (now === true || calm.matches || !o.a || !o.r) { cancelAnimationFrame(o.raf); o.el.classList.remove('mv'); Object.assign(o, { a, l, r, L: 0 }); pon(o); if (o.el.scrollWidth > o.el.clientWidth) o.el.scrollLeft = l - 40; continue; }
    if (o.a === a) continue;
    cancelAnimationFrame(o.raf); const l0 = o.l, r0 = o.r, L0 = o.L, der = l > l0, t0 = performance.now(); Object.assign(o, { a, l1: l, r1: r }); o.el.classList.add('mv');
    if (o.el.scrollWidth > o.el.clientWidth) o.el.scrollTo({ left: l - 40, behavior: 'smooth' });
    const pas = t => { const d = Math.max(0, t - t0), f = frena(d / 280), b = suau(d / 400); o.l = l0 + (l - l0) * (der ? b : f); o.r = r0 + (r - r0) * (der ? f : b); o.L = d < 140 ? L0 + (1 - L0) * suau(d / 140) : 1 - suau((d - 420) / 300); if (d < 720) { pon(o); o.raf = requestAnimationFrame(pas); } else { o.L = 0; o.l = l; o.r = r; o.el.classList.remove('mv'); pon(o); } };
    o.raf = requestAnimationFrame(pas);
  }
}
const mark = (id, f) => $(id).querySelectorAll('.rl:not(.cl) button').forEach(b => (f(b) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
const subnav = () => { mark('svn', b => b.dataset.sv === document.body.dataset.sv); rail(); };
$('svn').addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (b && window.SIM) SIM.setState({ view: b.dataset.sv, confirm: '', cfgError: '' }); });
const draw = () => (view === 'inici' ? home() : view === 'errors' ? CUA.render() : view === 'prelectura' ? pre() : 0);
const views = [...document.querySelectorAll('main>[data-view]')];
let tv = 0;
function route() {
  const v = where(), old = view, ch = v !== old, y0 = scrollY; view = v;
  clearTimeout(tv); views.forEach(s => { s.classList.remove('entra', 'surt'); s.style.cssText = ''; });
  const A = views.find(s => s.dataset.view === old), B = views.find(s => s.dataset.view === v), anim = ch && A && !calm.matches, box = anim && A.getBoundingClientRect();
  document.body.dataset.v = v; const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = getComputedStyle(document.body).getPropertyValue('--hd').trim();
  mark('dock', b => b.dataset.h === v); mark('cst', b => b.dataset.h === (location.hash.slice(1) || 'errors'));
  views.forEach(s => { s.hidden = s !== B && !(anim && s === A); });
  draw(); if (ch || v === 'prelectura') scrollTo(0, 0);
  if (anim) {
    const dir = VS.indexOf(v) > VS.indexOf(old) ? 1 : -1;
    for (const s of [A, B]) s.style.setProperty('--dir', dir);
    Object.assign(A.style, { top: box.top + 'px', left: box.left + 'px', width: box.width + 'px' }); A.inert = true; A.classList.add('surt'); B.classList.add('entra');
    tv = setTimeout(() => { A.hidden = true; views.forEach(s => { s.classList.remove('entra', 'surt'); s.style.cssText = ''; }); }, 430);
  }
  views.forEach(s => (s.inert = s !== B)); rail();
}
const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const h = e.target.closest('[data-h]'), a = e.target.closest('[data-ar]'), p = e.target.closest('[data-pr]');
  if (h) go(h.dataset.h);
  else if (a) { CUA.S.areaF = a.dataset.ar; go('errors-tots'); }
  else if (p) practise(JSON.parse(p.dataset.pr));
  else if (e.target.closest('[data-resume]')) { SIM.resumeExam(); go('simulacres'); }
  else if (e.target.closest('[data-cont]')) go('simulacres');
  else if (e.target.closest('[data-ex]')) { const r = SIM.state.results.find(x => x.t === +e.target.closest('[data-ex]').dataset.ex); if (r) { SIM.openStored(r, null); go('simulacres'); } }
});
function practise(keys) {
  if (!window.SIM || SIM.state.exam) return go('simulacres');
  const areas = {}; keys.forEach(k => (areas[k] = true));
  SIM.setState({ view: 'config', cfgError: '', cfg: { ...SIM.state.cfg, mode: 'areas', areas, n: 25, nRaw: null } }); go('simulacres');
}

/* ---------- portada ---------- */
const row = (attr, b, v, s, x = '') => `<button class="pr" ${attr}><b>${b}</b><span class="v">${v}</span><span class="s">${s}</span>${x}</button>`;
function home() {
  const left = Math.round((EXAM - today()) / 864e5), sim = window.SIM, res = sim ? sim.state.results : [];
  $('cd').textContent = left > 0 ? (left === 1 ? 'Falta 1 dia' : 'Falten ' + left + ' dies') : left === 0 ? 'És avui' : 'Examen fet';
  if (view !== 'inici') return;
  $('hS').textContent = 'Examen PIR, 23 de gener de 2027'; $('hN').textContent = left > 0 ? left + (left === 1 ? ' dia' : ' dies') : left === 0 ? 'Avui' : 'Fet';
  const goal = sim ? sim.goalAcc() : 75.8, d0 = today(), m0 = +new Date(d0.getFullYear(), d0.getMonth(), 1), rm = res.filter(r => r.t >= m0);
  let A = 0, K = 0, q = 0; rm.forEach(r => { A += r.ok || 0; K += r.ko || 0; q += r.n || 0; });
  $('hT').textContent = !res.length ? (sim && sim.state.syncing ? 'Carregant els teus simulacres…' : 'Fes el primer simulacre per veure com vas.') : A + K ? `Aquest ${MES[d0.getMonth()]} has contestat ${q.toLocaleString('ca-ES')} preguntes amb un ${n1(A / (A + K) * 100)} % d’encert. L’objectiu és el ${n1(goal)} %.` : `Aquest ${MES[d0.getMonth()]} encara no has fet cap test. L’objectiu és el ${n1(goal)} %.`;
  // avui
  let h = ''; const pz = sim && sim.state.paused;
  if (sim && sim.state.exam) h += row('data-cont', 'Simulacre en marxa', 'Torna-hi', E(sim.state.exam.title));
  else if (pz) h += row('data-resume', 'Simulacre en pausa', 'Continua', `${E(pz.title)} · ${Object.keys(pz.ans || {}).length} de ${pz.items.length} respostes`);
  const td = SUBJ.filter(s => next(s[2]) === 'Avui');
  td.forEach(s => { const d = docs[s[0]]; h += row(`data-h="${s[0]}"`, 'Prelectura: ' + E(s[1]), d ? E(d.min) + ' min' : 'Per fer', `${errs(s[3])} errors a la llibreta`); });
  if (!td.length) { const t = today(), nx = SUBJ.map(s => [s, s[2].split(' ').filter(x => x > 0).map(x => new Date(2027, 0, +x)).find(k => k >= t)]).filter(x => x[1]).sort((a, b) => a[1] - b[1])[0]; if (nx) h += row(`data-h="${nx[0][0]}"`, 'Pròxima: ' + E(nx[0][1]), nx[1].getDate() + ' gen', 'Avui no hi ha cap prelectura al calendari'); }
  const t0 = +today(), dr = res.filter(r => r.t >= t0);
  h += row('data-h="simulacres"', 'Preguntes fetes avui', dr.reduce((s, r) => s + (r.n || 0), 0), dr.length ? dr.length + (dr.length === 1 ? ' test' : ' tests') : 'Encara no has fet cap test');
  if (window.CUA) { const p = CUA.S.concepts.filter(c => !CUA.hasSum(c)).length; if (p) h += row('data-h="errors-tots"', 'Errors sense esquema', p, L ? 'Claude els prepara a la versió de Claude' : 'Claude te’ls pot resumir'); }
  $('hA').innerHTML = h;
  // mes a mes
  const M = {}; res.forEach(r => { const d = new Date(r.t), k = d.getFullYear() * 12 + d.getMonth(), g = M[k] = M[k] || { ok: 0, ko: 0, bl: 0, n: 0, c: 0 }; g.ok += r.ok || 0; g.ko += r.ko || 0; g.bl += r.bl || 0; g.n += r.n || 0; g.c++; });
  const now = new Date(), nowK = now.getFullYear() * 12 + now.getMonth(), K12 = Object.keys(M).map(Number).sort((a, b) => a - b).slice(-12), pct = g => (g && g.ok + g.ko ? g.ok / (g.ok + g.ko) * 100 : null);
  if (!K12.includes(nowK)) K12.push(nowK);
  if (!K12.includes(mes)) mes = nowK;
  const g = M[mes] || { ok: 0, ko: 0, bl: 0, n: 0, c: 0 }, p = pct(g), pp = pct(M[mes - 1]), nm = MES[mes % 12], inM = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth() === mes; };
  $('eM').textContent = 'Encert ' + de(nm); $('eN').textContent = p === null ? '—' : n1(p) + ' %';
  $('eS').textContent = p === null ? 'Encara no hi ha cap test aquest mes' : pp === null ? 'Primer mes amb tests' : `${p >= pp ? '+' : '−'}${n1(Math.abs(p - pp))} punts respecte ${de(MES[(mes + 11) % 12])}`;
  $('hEv').style.setProperty('--goal', goal / 100);
  $('hEv').innerHTML = `<span class="goal"><i>Objectiu ${n1(goal)} %</i></span>` + K12.map(k => { const v = pct(M[k]); return `<button data-mes="${k}" aria-pressed="${k === mes}" aria-label="${MES[k % 12]}: ${v === null ? 'sense tests' : n1(v) + ' % d’encert'}"><span class="col"><i style="height:${v || 0}%"><b>${v === null ? '' : n1(v, K12.length > 6 ? 0 : 1)}</b></i></span><span>${MES[k % 12].slice(0, 3)}</span></button>`; }).join('');
  $('eK').innerHTML = [['Preguntes', g.n], ['Encerts', g.ok], ['Errors', g.ko], ['En blanc', g.bl], ['Tests', g.c]].map(x => `<div><dt>${x[0]}</dt><dd>${x[1].toLocaleString('ca-ES')}</dd></div>`).join('');
  // àrees fluixes
  const ag = {}; if (sim && !sim.state.loading) res.forEach(r => { const by = sim.projBy(r); Object.keys(by).forEach(a => { const g = ag[a] = ag[a] || [0, 0]; g[0] += by[a][0]; g[1] += by[a][1]; }); });
  $('hW').innerHTML = Object.keys(ag).filter(a => ag[a][0] + ag[a][1] >= 20).map(a => [a, ag[a][0] / (ag[a][0] + ag[a][1]) * 100]).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([a, p]) => row(`data-pr='${E(JSON.stringify([a]))}'`, E(sim.areaLabel(a)), n1(p, 0) + ' %', 'Toca per practicar-la', `<span class="track" style="grid-column:1/-1"><i style="width:${p}%"></i><u style="left:${goal}%"></u></span>`)).join('') || '<p class="mut">Aquí sortiran les àrees amb menys encert.</p>';
  // errors i exàmens del mes triat
  const F2 = {}; if (window.CUA) { const ex = {}; CUA.S.exams.forEach(x => (ex[x.id] = x.t || +new Date(x.date + 'T12:00'))); CUA.S.concepts.forEach(c => { if (inM(ex[c.examId] || c.t)) F2[c.area] = (F2[c.area] || 0) + 1; }); }
  $('hEt').textContent = 'El que més falles ' + al(nm); $('hLt').textContent = 'Exàmens ' + de(nm);
  $('hE').innerHTML = Object.entries(F2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => row(`data-ar="${E(a)}"`, E(AN(a)), n, n === 1 ? 'error apuntat' : 'errors apuntats')).join('') || '<p class="mut">Aquest mes encara no has apuntat cap error a la llibreta.</p>';
  $('hL').innerHTML = res.filter(r => inM(r.t)).slice(-5).reverse().map(r => row(`data-ex="${+r.t}"`, E(r.title), n1(sim.rAcc(r), 0) + ' %', new Date(r.t).toLocaleDateString('ca-ES', { day: 'numeric', month: 'long' }) + ' · ' + E(r.n) + ' preguntes')).join('') || '<p class="mut">Aquest mes encara no has fet cap examen.</p>';
}
$('hEv').addEventListener('click', e => { const b = e.target.closest('[data-mes]'); if (b) { mes = +b.dataset.mes; home(); document.querySelector(`[data-mes="${mes}"]`).focus({ preventScroll: true }); } });

/* ---------- prelectura ---------- */
const list = a => '<ul>' + a.map(x => (Array.isArray(x) ? `<li>${F(x[0])}${list(x.slice(1))}</li>` : `<li>${F(x)}</li>`)).join('') + '</ul>';
const con = (c, id) => `<section class="pan"><div class="hd"><h3>${F(c.t)}</h3><button class="mk" data-k="${id}" aria-pressed="${!!(marks[cur] || {})[id]}">Repassar</button></div>${c.why ? `<p class="why">${F(c.why)}</p>` : ''}<div class="body">${c.tb ? `<div class="scroll"><table><tr>${c.tb[0].map(x => `<th>${F(x)}</th>`).join('')}</tr>${c.tb.slice(1).map(r => `<tr>${r.map(x => `<td>${F(x)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}${c.l ? list(c.l) : ''}${c.x ? `<p class="trap"><b>Compte:</b> ${F(c.x)}</p>` : ''}</div></section>`;
const esc = $('ePre').innerHTML, rows = v => (typeof v === 'string' ? JSON.parse(v) : v || []);
function pre() {
  const s = SUBJ.find(x => x[0] === location.hash.slice(1)), d = s && docs[s[0]], m = $('pre'); cur = s ? s[0] : '';
  if (!s) {
    const done = SUBJ.filter(x => docs[x[0]]).length;
    m.innerHTML = esc + `<div class="vh"><p class="sm">Assignatures</p><div class="br"><span>${state === 'load' ? '…' : done + ' de ' + SUBJ.length}</span></div><p class="h">prelectures fetes</p><p class="tx">${state === 'off' ? 'No s’han pogut carregar les prelectures. Torna a obrir l’app.' : 'Primer el mapa, després el detall. Una assignatura en menys de 10 minuts.'}</p></div><div class="pan list">${SUBJ.map(x => { const q = docs[x[0]], e = errs(x[3]); return `<button class="sub${q ? ' ok' : ''}" data-h="${x[0]}"><b>${E(x[1])}</b><small>${next(x[2])}${e ? ' · ' + e + ' errors a la llibreta' : ''}</small><i>${q ? '<b>' + E(q.min) + ' min</b><br>' + E(q.n) + ' conceptes' : 'Per fer'}</i></button>`; }).join('')}</div>`;
    return;
  }
  const e = errs(s[3]), acts = `<div class="acts"><button data-h="prelectura">Totes</button>${d ? `<button id="cov" aria-pressed="${cover}">Tapar i recordar</button>${d.pdf ? '<button id="pdf" class="p">Baixa el PDF</button>' : ''}` : ''}${e ? `<button data-ar="${E(s[3])}">Els meus ${e} errors</button>` : ''}<button data-pr='${E(JSON.stringify(s[4]))}'>Practica 25 preguntes</button></div>`;
  const top = esc + `<div class="vh as"><p class="sm">${d ? `Uns ${E(d.min)} minuts de lectura. ${E(d.day || '')}` : next(s[2])}</p><p class="h" style="margin-top:8px">${E(s[1].split('. ')[0])}</p>${s[1].includes('. ') ? `<p class="tx">${E(s[1].split('. ')[1])}</p>` : ''}</div>${acts}`;
  if (!d) { m.innerHTML = top + `<div class="pan"><p class="mut">${state === 'load' ? 'Carregant…' : 'Aquesta prelectura encara no està feta. Demana-la a Claude al xat amb els conceptes que vols i apareixerà aquí.'}</p></div>`; return; }
  const a = rows(d.a), b = rows(d.b);
  m.innerHTML = top + `<div class="pan map"><h2>El mapa</h2><ol>${rows(d.map).map(x => `<li>${F(x)}</li>`).join('')}</ol></div><div class="${cover ? 'cov' : ''}" id="cons"><h2>Els teus conceptes</h2>${a.map((c, i) => con(c, 'a' + i + '-' + E(c.id || i))).join('')}${b.length ? `<h2>Afegits pels teus errors</h2>${b.map((c, i) => con(c, 'b' + i + '-' + E(c.id || i))).join('')}` : ''}</div>`;
}
$('pre').addEventListener('click', async e => {
  const k = e.target.closest('.mk'), b = e.target.closest('.body');
  if (e.target.id === 'cov') { cover = !cover; e.target.setAttribute('aria-pressed', cover); $('cons').classList.toggle('cov', cover); }
  else if (e.target.id === 'pdf') pdf();
  else if (k) { const on = k.getAttribute('aria-pressed') !== 'true', id = k.dataset.k, c = cur; k.setAttribute('aria-pressed', on); marks[c] = { ...marks[c], [id]: on }; try { if (!db) throw 0; await db.doc('marks/' + c).set({ [id]: on }, { merge: true }); } catch { say('No s’ha pogut desar la marca.'); } }
  else if (b && cover) b.classList.toggle('on');
});
async function pdf() {
  const d = docs[cur], s = SUBJ.find(x => x[0] === cur); say('Preparant el PDF…');
  try { const dl = await claude.use('downloads'), r = L ? await L.pdf(d.pdf) : await fetch('/_blob/' + encodeURIComponent(d.pdf)); if (!dl || !r || !r.ok) throw 0; await dl.save({ filename: 'Prelectura ' + s[1] + '.pdf', data: await r.blob() }); $('toast').hidden = true; } catch { say('Aquí no s’ha pogut baixar el PDF.'); }
}

/* ---------- del simulacre a la llibreta ---------- */
let pend = null;
function toCua(q, rec, num, note) {
  const k = SIM.projKey(q), a = q.cl ? 'Clínica ' + q.cl : k.startsWith('Tratamientos inf') ? 'Clínica infanto-juvenil' : k.startsWith('Tratamientos') ? 'Clínica adultos' : k;
  pend = { q, rec, num, kind: 'auto' }; $('dEq').textContent = q.q;
  $('eA').innerHTML = CUA.AREAS.map(x => `<option value="${E(x)}">${E(AN(x))}</option>`).join(''); $('eA').value = CUA.AREAS.includes(a) ? a : 'Clínica adultos';
  $('eT').value = note && note.conc || ''; $('eO').value = note && note.text || ''; $('eE').textContent = ''; $('dE').showModal();
}
$('dEx').onclick = () => $('dE').close();
$('fE').onsubmit = async e => {
  e.preventDefault(); const t = $('eT').value.trim(), { q, rec, num } = pend;
  if (!t) { $('eE').textContent = 'Escriu el concepte que has fallat.'; $('eT').focus(); return; }
  if (!CUA.ready) { $('eE').textContent = 'Encara no hi ha connexió amb el teu compte. Torna-ho a provar d’aquí a un moment.'; return; }
  const b = $('fE').querySelector('.p'), id = 's' + rec.t, d = new Date(rec.t), p2 = v => String(v).padStart(2, '0'); b.disabled = true;
  try {
    if (!CUA.S.exams.some(x => x.id === id)) await CUA.putExam({ id, name: String(rec.title).slice(0, 80), date: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, t: rec.t, ok: rec.ok, ko: rec.ko, bl: rec.bl, src: 'propio' });
    const c = { id: CUA.uid('c'), examId: id, area: $('eA').value, text: t.slice(0, 200), kind: 'auto', q: num, note: $('eO').value.trim() || undefined, t: Date.now(), qt: q.q, qo: q.o, ua: q.user >= 0 ? q.user + 1 : undefined, ca: q.c >= 0 ? q.c + 1 : undefined };
    await CUA.putConcept(c); if (!CUA.S.concepts.some(x => x.id === c.id)) CUA.S.concepts = CUA.S.concepts.concat([c]);
    $('dE').close(); SIM.setState({ tick: SIM.state.tick + 1 }); say('Apuntat a la llibreta, a ' + AN(c.area) + '.');
  } catch (x) { $('eE').textContent = 'No s’ha pogut desar. Torna-ho a provar.'; }
  b.disabled = false;
};
window.APP = { home, toCua, subnav };

route(); rail(true);
{ const ro = new ResizeObserver(es => es.forEach(e => rail(true, e.target))); RAIL.forEach(o => ro.observe(o.el)); document.fonts?.ready.then(() => rail(true)); }
const tm = setTimeout(() => { if (state === 'load') { state = 'off'; if (view === 'prelectura') pre(); } }, 15000);
(async () => {
  db = await appDb(); if (!db) { state = 'off'; draw(); return; }
  db.collection('sheets').onSnapshot(q => { clearTimeout(tm); state = 'ok'; docs = {}; q.docs.forEach(x => (docs[x.id] = x.data())); if (view === 'prelectura') pre(); home(); }, () => { state = 'off'; if (view === 'prelectura') pre(); });
  db.collection('marks').onSnapshot(q => { q.docs.forEach(x => (marks[x.id] = x.data())); document.querySelectorAll('#pre .mk').forEach(b => b.setAttribute('aria-pressed', !!(marks[cur] || {})[b.dataset.k])); }, () => {});
})().catch(() => { state = 'off'; draw(); });
}
