// Còpia de les dades: un sol fitxer per passar-les entre la versió de Claude i l'app del mòbil.
{
const $ = i => document.getElementById(i), L = window.PIR_LOCAL, say = t => ($('bkM').textContent = t);
const COLS = ['results', 'exams', 'notes', 'fexams', 'examqs', 'concepts', 'sheets', 'marks'], META = ['seen', 'extra', 'deleted'];
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x), okId = s => typeof s === 'string' && /^[\w:.-]{1,150}$/.test(s);
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const two = n => String(n).padStart(2, '0');

async function desa() {
  const db = await appDb(); if (!db) throw new Error('sense dades');
  const docs = [], out = { app: 'pir', v: 1, docs };
  for (const c of COLS) (await db.collection(c).get()).docs.forEach(d => docs.push([c + '/' + d.id, d.data()]));
  for (const m of META) { const d = await db.doc('meta/' + m).get(); if (d.exists) docs.push(['meta/' + m, d.data()]); }
  if (!L) { // des de Claude hi van també les preguntes i els PDF
    out.bank = await (await fetch('bank.json')).json(); out.pdfs = {};
    for (const [p, d] of docs) if (p.startsWith('sheets/') && d.pdf) { const r = await fetch('/_blob/' + encodeURIComponent(d.pdf)); if (r.ok) out.pdfs[d.pdf] = await b64(await r.blob()); }
  }
  const t = new Date(), dl = await claude.use('downloads'); if (!dl) throw new Error('sense baixades');
  await dl.save({ filename: `pir-${L ? 'mobil' : 'dades'}-${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}.json`, data: new Blob([JSON.stringify(out)], { type: 'application/json' }) });
}

function valida(j) {
  if (!obj(j) || j.app !== 'pir' || !Array.isArray(j.docs)) return false;
  if (j.bank !== undefined && !(obj(j.bank) && Array.isArray(j.bank.qs) && Array.isArray(j.bank.areas))) return false;
  if (j.pdfs !== undefined && !(obj(j.pdfs) && Object.entries(j.pdfs).every(([k, v]) => okId(k) && typeof v === 'string'))) return false;
  return j.docs.every(x => { if (!Array.isArray(x) || typeof x[0] !== 'string' || !obj(x[1])) return false; const i = x[0].indexOf('/'), c = x[0].slice(0, i), id = x[0].slice(i + 1); return okId(id) && (c === 'meta' ? META.includes(id) : COLS.includes(c)) && (c !== 'results' || Number.isFinite(x[1].t)); });
}

// Ajunta: afegeix el que falta i no treu res. Torna [què s'ha d'escriure, quants elements nous hi ha].
async function ajunta(j) {
  const db = await appDb(); if (!db) throw new Error('sense dades');
  const have = new Map(), gone = new Set();
  for (const c of [...COLS, 'meta']) {
    (await db.collection(c).get()).docs.forEach(d => have.set(c + '/' + d.id, d.data()));
    if (c === 'results' || c === 'concepts') (await db.raw.collection(c).get()).docs.forEach(d => { if (d.data()._del) gone.add(c + '/' + d.id); });
  }
  if (L) (await L.gone()).forEach(p => gone.add(p));
  const inc = new Map(j.docs), dels = new Set([...((have.get('meta/deleted') || {}).ts || []), ...((inc.get('meta/deleted') || {}).ts || [])].map(Number)), dex = new Set([...((have.get('meta/deleted') || {}).ex || []), ...((inc.get('meta/deleted') || {}).ex || [])].map(String));
  const ts = new Set([...have].filter(([p]) => p.startsWith('results/')).map(([, d]) => +d.t)), ops = []; let nous = 0;
  for (const [p, d] of j.docs) {
    const o = have.get(p), c = p.split('/')[0];
    if (p === 'meta/deleted') { const n = { ts: [...dels], ex: [...dex] }; if (!o || n.ts.length > (o.ts || []).length || n.ex.length > (o.ex || []).length) ops.push([p, n]); continue; }
    if (p === 'meta/seen') { const a = { ...((o || {}).ids || {}) }; let ch = !o; for (const [k, v] of Object.entries(d.ids || {})) if (!(a[k] >= v)) { a[k] = v; ch = true; } if (ch) ops.push([p, { ids: a }]); continue; }
    if (c === 'marks') { const n = { ...d, ...(o || {}) }; if (!o || Object.keys(n).length > Object.keys(o).length) ops.push([p, n]); continue; }
    if (gone.has(p) || (c === 'results' && dels.has(+d.t)) || (c === 'exams' && dex.has(p.slice(6)))) continue;
    if (!o) { if (c === 'results' && ts.has(+d.t)) continue; ops.push([p, d]); nous++; continue; }
    if (c === 'concepts' && d.sum && (!o.sum || (d.sum.at || 0) > (o.sum.at || 0))) ops.push([p, { ...o, sum: d.sum }]);
    else if (c === 'sheets' && L && JSON.stringify(d) !== JSON.stringify(o)) ops.push([p, d]);
  }
  return [ops, nous];
}

$('bkS').onclick = async () => {
  const b = $('bkS'); b.disabled = true; say('Preparant el fitxer…');
  try { await desa(); say(L ? '' : 'Fitxer a punt. Obre l’app PIR del mòbil i prem «Carrega una còpia».'); } catch (e) { say('No s’ha pogut desar el fitxer. Torna-ho a provar.'); }
  b.disabled = false;
};
$('bkL').onclick = () => $('bkF').click();
$('bkF').onchange = async e => {
  const f = e.target.files[0], bs = [$('bkS'), $('bkL')]; e.target.value = ''; if (!f) return;
  say('Llegint el fitxer…'); let j; try { j = JSON.parse(await f.text()); if (!valida(j)) throw 0; } catch { say('Aquest fitxer no és una còpia de PIR. No s’ha canviat res.'); return; }
  if (L && !j.bank && !(await L.ple())) { say('Aquest fitxer no porta les preguntes. Desa’l des de la versió de Claude. No s’ha canviat res.'); return; }
  bs.forEach(b => (b.disabled = true)); let i = 0;
  try {
    const [ops, nous] = await ajunta(j);
    if (L) { await L.carrega(ops, j.bank, j.pdfs); say('Dades carregades. Obrint…'); setTimeout(() => location.reload(), 500); return; }
    const db = await appDb();
    for (const [p, d] of ops) { await db.doc(p).set(d); if (!(++i % 5)) say(`Desant ${i} de ${ops.length}…`); }
    say(!ops.length ? 'Ja ho tenies tot. No hi havia res de nou.' : nous === 1 ? 'S’ha afegit 1 element nou.' : `S’han afegit ${nous} elements nous.`);
  } catch { say(i ? `S’ha aturat després de desar ${i} elements. Torna a carregar el mateix fitxer per acabar.` : 'No s’ha pogut carregar. Les dades d’abans continuen igual.'); }
  bs.forEach(b => (b.disabled = false));
};
if (L) {
  document.body.dataset.local = '';
  $('bkT').textContent = 'Còpia de les dades'; $('bkS').textContent = 'Desa una còpia';
  $('bkX').textContent = 'Les dades són només en aquest mòbil. Desa’n una còpia de tant en tant i carrega-la a la versió de Claude perquè hi arribin els tests i els errors que facis aquí.';
  document.querySelector('#cua .vh .tx').textContent = 'Apunta per assignatura el que falles. Els esquemes nous els prepara Claude a la seva versió i arriben aquí amb la còpia.';
  L.ple().then(p => { if (p) return; document.body.dataset.buit = ''; if (location.hash) location.hash = 'inici'; $('bkT').textContent = 'Carrega les teves dades'; $('bkS').hidden = true; $('bkL').className = 'p'; $('bkL').textContent = 'Tria el fitxer'; $('bkX').textContent = 'A la versió de Claude, a baix de tot de l’inici, prem «Desa les dades». Després tria aquí aquest fitxer. Només cal fer-ho una vegada, i tot queda guardat en aquest mòbil.'; });
}
}
