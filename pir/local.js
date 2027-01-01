// Versió per al mòbil: dades guardades al mateix dispositiu.
// Ofereix a l'app les mateixes funcions (db, downloads) que té dins de Claude.
(() => {
  const open = new Promise((ok, no) => {
    const r = indexedDB.open('pir', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('fitxers'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = async (st, mode, fn) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction(st, mode), q = fn(t); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const get = p => tx('docs', 'readonly', t => t.objectStore('docs').get(p));
  const rang = c => IDBKeyRange.bound(c + '/', c + '/\uffff');
  const llista = async c => { let a, b; await tx('docs', 'readonly', t => { const s = t.objectStore('docs'); a = s.getAllKeys(rang(c)); b = s.getAll(rang(c)); }); return a.result.map((k, i) => [k.slice(c.length + 1), b.result[i]]); };
  const meta = { fromCache: false }, un = (id, d) => ({ id, exists: !!d && !d._del, data: () => (d && !d._del ? d : undefined), metadata: meta });
  const snap = async c => ({ metadata: meta, docs: (await llista(c)).filter(([, d]) => !d._del).map(([id, d]) => un(id, d)) });
  const esc = {}; // qui escolta cada col·lecció o document
  const avisa = async p => { const c = p.split('/')[0]; for (const [k, f] of [[c, () => snap(c)], [p, async () => un(p.slice(c.length + 1), await get(p))]]) if (esc[k] && esc[k].size) { const s = await f(); esc[k].forEach(g => g(s)); } };
  const escolta = (k, f) => (next, err) => { (esc[k] = esc[k] || new Set()).add(next); f().then(next).catch(e => err && err(e)); return () => esc[k].delete(next); };
  const doc = p => ({
    get: async () => un(p.slice(p.indexOf('/') + 1), await get(p)),
    set: async (d, o) => { await tx('docs', 'readwrite', t => { const s = t.objectStore('docs'); if (!o || !o.merge) return s.put(d, p); const q = s.get(p); q.onsuccess = () => s.put({ ...(q.result || {}), ...d }, p); }); await avisa(p); },
    delete: async () => { await tx('docs', 'readwrite', t => t.objectStore('docs').put({ _del: true }, p)); await avisa(p); }, // queda la marca perquè una còpia no ho torni a posar
    onSnapshot: escolta(p, async () => un(p.slice(p.indexOf('/') + 1), await get(p))),
  });
  const db = { doc, collection: c => ({ get: () => snap(c), onSnapshot: escolta(c, () => snap(c)), doc: id => doc(c + '/' + id) }) };
  const save = async ({ filename, data }) => {
    const f = new File([data], filename, { type: filename.endsWith('.json') ? 'application/json' : 'application/pdf' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  const api = { db, downloads: { save } };
  window.claude = { use: async n => api[n] || null };
  const fitxer = k => tx('fitxers', 'readonly', t => t.objectStore('fitxers').get(k));
  window.PIR_LOCAL = {
    bank: async () => { const b = await fitxer('bank'); if (!b) throw new Error('sense banc'); return b; },
    ple: async () => !!(await tx('fitxers', 'readonly', t => t.objectStore('fitxers').count('bank'))),
    pdf: async id => { const s = await fitxer('pdf:' + id); return s && { ok: true, blob: async () => new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type: 'application/pdf' }) }; },
    gone: async () => { const r = []; for (const c of ['results', 'exams', 'notes', 'fexams', 'examqs', 'concepts']) (await llista(c)).forEach(([id, d]) => d._del && r.push(c + '/' + id)); return r; },
    carrega: (ops, bank, pdfs) => tx(['docs', 'fitxers'], 'readwrite', t => { const s = t.objectStore('docs'), f = t.objectStore('fitxers'); ops.forEach(([p, d]) => s.put(d, p)); if (bank) f.put(bank, 'bank'); Object.entries(pdfs || {}).forEach(([k, v]) => f.put(v, 'pdf:' + k)); }),
  };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
