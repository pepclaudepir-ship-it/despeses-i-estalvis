// Importa extractes (CSV o XLSX) de Revolut o del banc. Tot passa dins del telèfon.
(() => {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const COLS = {
    date: ['started date', 'fecha de inicio', "data d'inici", 'data inici', 'fecha operacion', 'fecha de operacion', 'f. operacion', 'data operacio', "data d'operacio", 'data de la operacio', 'fecha', 'data', 'date', 'completed date', 'fecha valor', 'data valor', 'f. valor'],
    desc: ['description', 'descripcion', 'descripcio', 'concepto', 'concepte', 'movimiento', 'moviment', 'detalle', 'detall', 'observaciones', 'observacions'],
    amount: ['amount', 'importe', 'import', 'cantidad', 'quantitat', 'importe eur', 'import eur', 'importe (eur)', 'import (eur)', 'importe (€)', 'import (€)'],
    debit: ['cargo', 'cargos', 'carrec', 'carrecs', 'debe', 'deure', 'debit'],
    credit: ['abono', 'abonos', 'abonament', 'abonaments', 'haber', 'haver', 'credit'],
    fee: ['fee', 'comision', 'comissio'], cur: ['currency', 'divisa', 'moneda'], state: ['state', 'estado', 'estat'], type: ['type', 'tipo', 'tipus'],
  };

  function csv(text) {
    text = text.replace(/^\ufeff/, '');
    const head = text.split(/\r?\n/).slice(0, 30), score = d => head.reduce((a, l) => a + Math.min(20, l.replace(/"[^"]*"/g, '').split(d).length - 1), 0);
    const d = [';', '\t', ',', '|'].sort((a, b) => score(b) - score(a))[0], rows = [];
    let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"' && !f) q = true;
      else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  function decode(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
  }
  async function xlsx(buf) {
    const v = new DataView(buf), n = buf.byteLength; let e = n - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('format');
    const files = {}; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i--;) {
      const l = v.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, l));
      files[name] = { m: v.getUint16(p + 10, true), c: v.getUint32(p + 20, true), u: v.getUint32(p + 24, true), o: v.getUint32(p + 42, true) };
      p += 46 + l + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    const read = async name => {
      const f = files[name]; if (!f) return null;
      if (f.u > 4e7) throw Error('gran');
      const s = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), raw = new Uint8Array(buf, s, f.c);
      const txt = f.m === 0 ? new TextDecoder().decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      return new DOMParser().parseFromString(txt, 'application/xml');
    };
    const tags = (x, t) => [...x.getElementsByTagNameNS('*', t)], ss = await read('xl/sharedStrings.xml');
    const strs = ss ? tags(ss, 'si').map(s => tags(s, 't').map(t => t.textContent).join('')) : [];
    const sheet = Object.keys(files).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
    if (!sheet) throw Error('format');
    return tags(await read(sheet), 'row').map(r => {
      const out = [];
      tags(r, 'c').forEach((c, i) => {
        const ref = (c.getAttribute('r') || '').replace(/\d/g, ''), at = ref ? [...ref].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : i, t = c.getAttribute('t'), val = tags(c, 'v')[0]?.textContent ?? '';
        if (at < 200) out[at] = t === 's' ? strs[+val] ?? '' : t === 'inlineStr' ? tags(c, 't').map(x => x.textContent).join('') : t === 'str' || val === '' ? val : Number(val);
      });
      return Array.from(out, x => x ?? '');
    }).filter(r => r.some(x => String(x).trim()));
  }

  // Import en cèntims, o NaN
  function money(x) {
    if (typeof x === 'number') return Math.round(x * 100);
    let s = String(x ?? '').replace(/[\s\u00a0\u202f']|€|eur/gi, '').replace(/[−–]/g, '-');
    if (!s) return NaN;
    let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (/-$/.test(s)) s = '-' + s.slice(0, -1);
    const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
    if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0 || d >= 0) { const k = c >= 0 ? ',' : '.', parts = s.split(k); s = parts.length > 2 || (parts[1].length === 3 && !/^[-+]?0$/.test(parts[0])) ? parts.join('') : parts.join('.'); }
    if (!/^[-+]?\d+(\.\d*)?$|^[-+]?\.\d+$/.test(s)) return NaN;
    return Math.round(+s * 100) * (neg ? -1 : 1);
  }
  const p2 = n => String(n).padStart(2, '0');
  const MM = { ene: 1, gen: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, des: 12, dec: 12 };
  function day(x, mdy) {
    let y, m, d, r;
    if (typeof x === 'number') { if (x < 20000 || x > 80000) return ''; const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(x) * 864e5); return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}`; }
    const s = norm(x);
    if ((r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/))) [, y, m, d] = r;
    else if ((r = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/))) { [, d, m, y] = r; if (mdy) [d, m] = [m, d]; }
    else if ((r = s.match(/^(\d{1,2})[ -](?:de |d')?([a-z]{3})[a-z]*\.?,?[ -](?:del? )?(\d{4}|\d{2})(?!\d)/))) { [, d, m, y] = r; m = MM[m]; }
    else if ((r = s.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/))) { [, m, d, y] = r; m = MM[m]; }
    else return '';
    y = +y < 100 ? 2000 + +y : +y; m = +m; d = +d;
    const t = new Date(y, m - 1, d);
    return m && t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? `${y}-${p2(m)}-${p2(d)}` : '';
  }
  function detect(rows) {
    for (let i = 0; i < Math.min(40, rows.length); i++) {
      const h = rows[i].map(norm), m = { row: i };
      for (const k in COLS) for (const n of COLS[k]) { const at = h.indexOf(n); if (at >= 0) { m[k] = at; break; } }
      if (m.date != null && (m.amount != null || m.debit != null || m.credit != null)) { if (m.desc == null) { const c = h.findIndex((x, j) => x && !Object.values(m).slice(1).includes(j) && !/saldo|balance|oficina/.test(x)); if (c >= 0) m.desc = c; } return m; }
    }
    return null;
  }
  const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  // Nom del comerç sense números, dates ni paraules del banc, per recordar-ne la categoria
  const key = s => norm(s).replace(/[^a-z ]+/g, ' ').replace(/\b(compra|pago|pagament|tarjeta|targeta|tarj|card|payment|amb|con|en|el|la|de|del|recibo|rebut|transferencia|transfer|bizum|traspaso|traspas|ingreso|ingres|to|from|a|de|per|por|sl|slu|sa|www|com|es)\b/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  const mask = s => String(s).replace(/\s+/g, ' ').trim().replace(/\b(?:[A-Z]{2}\d{2}(?: ?\d{4}){3,}(?: ?\d{1,4})?|\d(?:[ -]?\d){8,})/g, x => '••••' + x.replace(/\D/g, '').slice(-4)).slice(0, 120);

  function read(rows, m) {
    const body = rows.slice(m.row + 1), seen = {}, out = [], skip = { state: 0, cur: 0, bad: 0 };
    const txt = body.map(r => String(r[m.date] ?? '')), ab = txt.map(t => t.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/)).filter(Boolean), mdy = ab.some(x => +x[2] > 12) && !ab.some(x => +x[1] > 12);
    for (const r of body) {
      const d = day(r[m.date], mdy); let a = m.amount != null ? money(r[m.amount]) : NaN;
      if (m.amount == null) { const o = money(r[m.debit]), i = money(r[m.credit]); a = (Number.isNaN(i) ? 0 : Math.abs(i)) - (Number.isNaN(o) ? 0 : Math.abs(o)); }
      if (!d || Number.isNaN(a)) { skip.bad++; continue; }
      if (m.state != null && /revert|pend|declin|fail|cancel|rechaz|rebutj|anul/.test(norm(r[m.state]))) { skip.state++; continue; }
      const cur = m.cur != null ? norm(r[m.cur]) : ''; if (cur && !/^(eur|€|euros?)$/.test(cur)) { skip.cur++; continue; }
      const fee = m.fee != null ? money(r[m.fee]) : 0; if (fee) a -= Math.abs(fee);
      if (!a) continue;
      const raw = String(r[m.desc] ?? '').trim(), k = `${d}|${a}|${norm(raw)}`; seen[k] = (seen[k] || 0) + 1;
      out.push({ id: 'imp-' + hash(k + '|' + seen[k]), d, a, n: mask(raw) || 'Sense concepte', key: key(raw), type: m.type != null ? norm(r[m.type]) : '', raw: norm(raw) });
    }
    return { out, skip };
  }

  const W = (c, s) => [c, new RegExp(`\\b(${s})`)];
  const OUT = [
    W('Supermercat', 'mercadona|lidl|aldi|carrefour|bon ?preu|esclat|caprabo|consum\\b|condis|eroski|alcampo|ametller|dia\\b|supermer|fruiteria|fruteria|forn\\b'),
    W('Subscripcions', 'netflix|spotify|hbo|max\\.com|disney|icloud|apple\\.com|youtube|amazon prime|prime video|filmin|dazn|openai|claude\\.ai|anthropic|google one'),
    W('Subministraments', 'endesa|iberdrola|naturgy|holaluz|octopus|aigues|agbar|vodafone|movistar|orange|digi\\b|yoigo|pepephone|lowi|masmovil|totalenergies'),
    W('Transport', 'repsol|cepsa|galp|petro|benzin|gasolin|renfe|tmb\\b|fgc\\b|rodalies|uber(?! ?eats)|cabify|bolt\\b|bicing|parking|aparcament|autopist|vueling|ryanair|taxi|itv\\b'),
    W('Salut', 'farmac|clinic|dentis|dental|hospital|optica|fisio|sanitas|adeslas|gym\\b|gimnas'),
    W('Restaurants i oci', 'restaurant|bar\\b|cafe|cafeteria|mcdonald|burger|kfc\\b|glovo|just ?eat|uber ?eats|deliveroo|starbucks|pizz|cinema|cines|ticketmaster|steam\\b|sushi'),
    W('Roba i compres', 'zara|h ?& ?m|mango|pull|bershka|primark|ikea|amazon|amzn|decathlon|el corte ingles|mediamarkt|fnac|leroy|aliexpress|shein|zalando'),
    W('Habitatge', 'lloguer|alquiler|hipotec|comunitat de prop|comunidad de prop'),
  ], IN = [W('Nòmina', 'nomina|payroll|salari|salary')];
  const OWN = /\b(top[- ]?up|topup|recarga|recarrega|apple pay top|pocket|vault|hucha|bote\b|savings?|flexible cash|traspas|traspaso|exchange|cambio de divisa|canvi de divisa|entre cuentas|entre comptes|to eur|from eur)\b/;
  // Proposa: v = 'd:Categoria' | 'i:Categoria' | 'e:objectiu' | 'x' (traspàs propi)
  function guess(x, rules) {
    const r = rules.get((x.a < 0 ? '-' : '+') + x.key); if (r) return r;
    if (OWN.test(x.raw) || /^(topup|top-up|recarga|exchange|cambio)/.test(x.type)) return 'x';
    for (const [c, re] of x.a < 0 ? OUT : IN) if (re.test(x.raw)) return (x.a < 0 ? 'd:' : 'i:') + c;
    return x.a < 0 ? 'd:Altres' : 'i:Altres ingressos';
  }
  // Marca els que ja hi són: mateix moviment importat, apuntat a mà o fix del mes
  function match(list, docs) {
    const sg = x => (x.t === 'i' ? x.a : -x.a), N = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
    const man = [...docs].filter(([id, x]) => x.k === 'm' && !id.startsWith('imp-')).map(([, x]) => ({ s: sg(x), n: N(x.d) })), fix = [...docs].filter(([, x]) => x.k === 'f').map(([, x]) => x), used = new Set();
    for (const x of list) {
      x.dup = '';
      if (docs.has(x.id)) { x.dup = 'Ja importat'; continue; }
      const c = man.filter(y => !used.has(y) && y.s === x.a && Math.abs(y.n - N(x.d)) <= 3).sort((p, q) => Math.abs(p.n - N(x.d)) - Math.abs(q.n - N(x.d)))[0];
      if (c) { used.add(c); x.dup = 'Ja el tens apuntat'; continue; }
      const m0 = x.d.slice(0, 7);
      for (const [i, f] of fix.entries()) {
        if (Math.sign(sg(f)) !== Math.sign(x.a)) continue;
        const end = f.t === 'd', near = (end ? [0] : [-1, 0, 1]).map(o => { const [y, m] = m0.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + o, 1)), ym = `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}`; return { ym, n: N(`${ym}-${p2(Math.min(f.t === 'i' && norm(f.c) === 'nomina' ? 30 : f.day, new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate()))}`) }; })
          .filter(o => f.from <= o.ym && (!f.to || o.ym <= f.to) && !used.has(i + o.ym)).sort((p, q) => Math.abs(p.n - N(x.d)) - Math.abs(q.n - N(x.d)))[0];
        if (!near) continue;
        const gap = end ? 0 : Math.abs(near.n - N(x.d)), same = sg(f) === x.a, cat = x.v === `${f.t}:${f.t === 'e' ? f.g || '' : f.c}` && !/Altres/.test(x.v) && Math.abs(Math.abs(sg(f)) - Math.abs(x.a)) <= Math.abs(sg(f)) * .25;
        if ((same && gap <= 6) || (cat && gap <= 6)) { used.add(i + near.ym); x.dup = 'Ja el tens com a fix'; break; }
      }
    }
  }
  const lib = { csv, decode, xlsx, money, day, detect, read, guess, match, key, mask };
  if (typeof module !== 'undefined') { module.exports = lib; return; }

  document.addEventListener('DOMContentLoaded', () => {
    const $ = i => document.getElementById(i), A = window.appDespeses, E = A.esc, MES = ['gen', 'feb', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
    let list = [], rows = null, skip = {};
    const say = (t, bad) => { $('imMsg').textContent = t; $('imMsg').className = bad ? 'err' : ''; };
    const opts = x => {
      const o = (v, n) => `<option value="${E(v)}"${v === x.v ? ' selected' : ''}>${E(n)}</option>`, t = x.a < 0 ? 'd' : 'i', c = A.cats(t); if (x.v[0] === t && !c.includes(x.v.slice(2))) c.push(x.v.slice(2));
      const g = [...A.docs()].filter(([, d]) => d.k === 'o').map(([id, d]) => o('e:' + id, d.name)).join('');
      return `${t === 'd' ? [...A.groups('d'), ['Altres teves', '', c.filter(n => !A.groups('d').some(g => g[2].includes(n)))]].filter(g => g[2].length).map(g => `<optgroup label="${E(g[0])}">${g[2].map(n => o('d:' + n, n)).join('')}</optgroup>`).join('') : `<optgroup label="Ingrés">${c.map(n => o('i:' + n, n)).join('')}</optgroup>`}<optgroup label="${x.a < 0 ? 'Poso a estalvi' : "Trec d'estalvi"}">${o('e:', 'Estalvi general')}${g}</optgroup><optgroup label="No compta">${o('x', 'Traspàs meu (no compta)')}</optgroup>`;
    };
    const count = () => { const n = list.filter(x => x.on).length; $('imGo').disabled = !n; $('imGo').textContent = n ? `Importa ${n} ${n === 1 ? 'moviment' : 'moviments'}` : 'Res per importar'; };
    const item = (x, i) => `<div class="im${x.on ? '' : ' off'}" data-i="${i}"><input type="checkbox" aria-label="Importa ${E(x.n)}"${x.on ? ' checked' : ''}${x.dup === 'Ja importat' ? ' disabled' : ''}><div><b>${E(x.n)}</b><span class="s mut">${+x.d.slice(8)} ${MES[x.d.slice(5, 7) - 1]} ${x.d.slice(0, 4)}${x.dup ? ' · ' + x.dup : ''}</span></div><span class="a">${x.a > 0 ? '+' : ''}${A.eur(x.a)}</span>${x.dup === 'Ja importat' ? '' : `<select aria-label="Categoria de ${E(x.n)}">${opts(x)}</select>`}</div>`;
    const draw = () => {
      const G = [['Nous', x => !x.dup && x.v !== 'x'], ['Possibles repetits', x => x.dup && x.dup !== 'Ja importat'], ['Traspassos entre comptes teus', x => !x.dup && x.v === 'x'], ['Ja importats', x => x.dup === 'Ja importat']];
      $('imList').innerHTML = G.map(([t, f]) => { const r = list.map((x, i) => [x, i]).filter(([x]) => f(x)); return r.length ? `<h3>${t} <span class="mut">${r.length}</span></h3>${r.map(([x, i]) => item(x, i)).join('')}` : ''; }).join('');
      count();
    };
    const run = m => {
      const r = read(rows, m); list = r.out; skip = r.skip;
      if (!list.length) return say('No he trobat cap moviment en euros en aquest fitxer.', 1);
      const rules = new Map([...A.docs()].filter(([, d]) => d.k === 'r').map(([, d]) => [d.key, d.v]).filter(([, v]) => v[0] !== 'e' || v === 'e:' || A.docs().has(v.slice(2))));
      for (const x of list) x.v = guess(x, rules);
      match(list, A.docs()); for (const x of list) x.on = !x.dup && x.v !== 'x';
      list.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
      const o = [skip.state && `${skip.state} pendents o anul·lats`, skip.cur && `${skip.cur} en una altra moneda`, skip.bad && `${skip.bad} línies sense data o import`].filter(Boolean);
      say(`Revisa'ls abans d'importar. Si canvies una categoria, la recordaré.${o.length ? ` He deixat fora ${o.join(', ')}.` : ''}`);
      $('imMap').hidden = true; $('imFoot').hidden = false; draw();
    };
    const mapper = () => {
      say('No reconec les columnes. Digue\'m quina és cadascuna.');
      const at = rows.reduce((b, r, i) => (i < 40 && r.filter(c => String(c).trim()).length > rows[b].filter(c => String(c).trim()).length ? i : b), 0), h = rows[at];
      for (const s of ['imD', 'imC', 'imA']) $(s).innerHTML = h.map((c, i) => `<option value="${i}">${E(String(c).slice(0, 40) || 'Columna ' + (i + 1))}</option>`).join('');
      $('imMap').hidden = false; $('imMap').dataset.row = at;
    };
    $('imOpen').onclick = () => { if (A.demo()) return A.toast("Surt de l'exemple abans d'importar."); $('imFile').click(); };
    $('imFile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      list = []; rows = null; $('imList').innerHTML = ''; $('imMap').hidden = $('imFoot').hidden = true; say('Llegint el fitxer…'); A.show('dI');
      try {
        if (f.size > 8e6) throw Error('gran');
        const b = await f.arrayBuffer(), h = new Uint8Array(b, 0, Math.min(4, b.byteLength));
        if (h[0] === 0x25 && h[1] === 0x50) return say('És un PDF. Descarrega l\'extracte en CSV o Excel (.xlsx).', 1);
        if (h[0] === 0xd0 && h[1] === 0xcf) return say('És un Excel antic (.xls). Obre\'l i desa\'l com a .xlsx o CSV.', 1);
        rows = h[0] === 0x50 && h[1] === 0x4b ? await xlsx(b) : csv(decode(b));
        if (rows.length > 6000) return say('El fitxer té massa moviments. Descarrega un període més curt.', 1);
        if (rows.length < 2) return say('El fitxer és buit.', 1);
        const m = detect(rows); m ? run(m) : mapper();
      } catch (x) { say(x.message === 'gran' ? 'El fitxer és massa gran. Descarrega un període més curt.' : 'No he pogut llegir aquest fitxer. Prova-ho amb un CSV.', 1); }
    };
    $('imUse').onclick = () => run({ row: +$('imMap').dataset.row, date: +$('imD').value, desc: +$('imC').value, amount: +$('imA').value });
    $('imList').addEventListener('change', e => {
      const el = e.target.closest('[data-i]'), x = list[el.dataset.i];
      if (e.target.type === 'checkbox') { x.on = e.target.checked; el.classList.toggle('off', !x.on); return count(); }
      const v = e.target.value; x.v = v; x.mine = true; x.on = v !== 'x';
      // El mateix comerç, a tot el fitxer
      if (x.key) for (const y of list) if (y !== x && !y.mine && y.key === x.key && Math.sign(y.a) === Math.sign(x.a)) { y.v = v; if (!y.dup) y.on = v !== 'x'; }
      for (const r of $('imList').querySelectorAll('[data-i]')) { const y = list[r.dataset.i], s = r.querySelector('select'); if (s && s.value !== y.v) s.value = y.v; r.querySelector('input').checked = y.on; r.classList.toggle('off', !y.on); }
      count();
    });
    $('imGo').onclick = () => {
      const ops = [], rules = new Map();
      for (const x of list) {
        if (x.mine && x.key) rules.set((x.a < 0 ? '-' : '+') + x.key, x.v);
        if (!x.on || x.v === 'x') continue;
        const t = x.v[0]; ops.push([x.id, { k: 'm', t, a: t === 'e' ? -x.a : Math.abs(x.a), n: x.n, d: x.d, ...(t === 'e' ? { g: x.v.slice(2) } : { c: x.v.slice(2) }) }]);
      }
      const n = ops.length; for (const [k, v] of rules) ops.push(['regla-' + hash(k), { k: 'r', key: k, v }]);
      if (!n) return;
      A.commit(ops, `${n} ${n === 1 ? 'moviment importat' : 'moviments importats'}`); $('dI').close();
    };
  });
})();
