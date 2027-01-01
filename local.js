// Versió per al mòbil: dades guardades al mateix dispositiu, amb còpia de seguretat.
// Ofereix a l'app les mateixes funcions (db, user, downloads) que té dins de Claude.
(() => {
  const open = new Promise((ok, no) => {
    const r = indexedDB.open('despeses-i-estalvis', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const tx = async (mode, fn) => {
    const db = await open;
    return new Promise((ok, no) => {
      const t = db.transaction('docs', mode), q = fn(t.objectStore('docs'));
      t.oncomplete = () => ok(q && q.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  const all = async () => {
    const db = await open;
    return new Promise((ok, no) => {
      const m = [], c = db.transaction('docs').objectStore('docs').openCursor();
      c.onsuccess = () => { const k = c.result; if (k) { m.push([k.key, k.value]); k.continue(); } else ok(m); };
      c.onerror = () => no(c.error);
    });
  };
  let listener = null;
  const fire = async () => {
    const m = await all();
    listener && listener({ docs: m.map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } });
  };
  const col = {
    onSnapshot(next, error) { listener = next; fire().catch(error); return () => (listener = null); },
    batch: async ops => { await tx('readwrite', s => { for (const [id, d] of ops) d ? s.put(d, id) : s.delete(id); }); await fire(); },
    doc: id => ({
      set: async d => { await tx('readwrite', s => s.put(d, id)); await fire(); },
      delete: async () => { await tx('readwrite', s => s.delete(id)); await fire(); },
    }),
  };
  const save = async ({ filename, data }) => {
    const f = new File([data], filename, { type: filename.endsWith('.json') ? 'application/json' : 'text/csv' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') throw e; }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  const api = { db: { collection: () => col }, user: { id: async () => 'local' }, downloads: { save } };
  window.claude = { use: async n => api[n] || null };
  navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  // Còpia de seguretat
  const valid = d => d && typeof d === 'object' && (
    (d.k === 's' && Number.isFinite(d.a)) || (d.k === 'r' && typeof d.key === 'string' && /^(x$|[die]:)/.test(d.v)) || (d.k === 'l' && Number.isFinite(d.a) && typeof d.c === 'string') ||
    (d.k === 'o' && Number.isFinite(d.a) && typeof d.name === 'string') ||
    (d.k === 'm' && Number.isFinite(d.a) && /^[die]$/.test(d.t) && /^\d{4}-\d\d-\d\d$/.test(d.d)) ||
    (d.k === 'f' && Number.isFinite(d.a) && /^[die]$/.test(d.t) && /^\d{4}-\d\d$/.test(d.from) && d.day >= 1 && d.day <= 31));
  document.addEventListener('DOMContentLoaded', () => {
    const $ = i => document.getElementById(i), say = t => ($('bkMsg').textContent = t);
    let pending = null;
    $('bkSave').onclick = async () => {
      try { await save({ filename: 'copia-despeses-i-estalvis.json', data: JSON.stringify({ app: 'despeses-i-estalvis', v: 1, docs: await all() }) }); }
      catch { say("No s'ha pogut desar la còpia."); }
    };
    $('bkLoad').onclick = () => $('bkFile').click();
    $('bkFile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (j.app !== 'despeses-i-estalvis' || !Array.isArray(j.docs) || !j.docs.every(x => Array.isArray(x) && typeof x[0] === 'string' && valid(x[1]))) throw 0;
        pending = j.docs;
        say(`La còpia té ${pending.length} elements. Substituirà tot el que hi ha ara en aquest mòbil.`); $('bkYes').hidden = false;
      } catch { pending = null; $('bkYes').hidden = true; say('Aquest fitxer no és una còpia vàlida. No s\'ha canviat res.'); }
    };
    $('bkYes').onclick = async () => {
      const d = pending; pending = null; $('bkYes').hidden = true; if (!d) return;
      try { await tx('readwrite', s => { s.clear(); for (const [id, v] of d) s.put(v, id); }); await fire(); say('Còpia restaurada.'); }
      catch { say("No s'ha pogut restaurar. Les dades d'abans continuen igual."); }
    };
  });
})();
