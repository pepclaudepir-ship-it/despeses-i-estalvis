// Versió per al mòbil: dades guardades al mateix dispositiu, amb les mateixes funcions (db, downloads) que l'app té dins de Claude.
(() => {
  const KEY = 'pla-v1', subs = [], meta = { fromCache: false };
  let all = {}; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* buit */ }
  const snap = c => ({ metadata: meta, docs: Object.keys(all).filter(k => k.startsWith(c + '/')).map(k => ({ id: k.slice(c.length + 1), data: () => all[k] })) });
  const db = {
    collection: c => ({ onSnapshot: f => { subs.push([c, f]); setTimeout(() => f(snap(c))); } }),
    doc: p => ({ set: async d => { const old = all[p]; all[p] = JSON.parse(JSON.stringify(d)); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { all[p] = old; throw e; } const c = p.split('/')[0]; subs.forEach(([k, f]) => k === c && f(snap(c))); } }),
  };
  const save = async ({ filename, data }) => {
    const f = new File([data], filename, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  const api = { db, downloads: { save } };
  window.PLA_LOCAL = true; window.claude = { use: async n => api[n] || null };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
