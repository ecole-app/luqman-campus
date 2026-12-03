/* Correcteur d'orthographe hors ligne. Usage : LCCorrecteur.corriger(texte, ['Prénoms', 'à ignorer']) → promesse { texte, corriges, restants } */
(function () {
  const base = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  let w = null, n = 0; const attente = new Map();
  function worker() {
    if (w) return w;
    w = new Worker(base + 'worker.js');
    w.onmessage = e => { const p = attente.get(e.data.id); if (!p) return; attente.delete(e.data.id); e.data.ok ? p.res(e.data) : p.rej(new Error(e.data.erreur)); };
    w.onerror = e => { for (const p of attente.values()) p.rej(new Error('Correcteur indisponible')); attente.clear(); w = null; };
    return w;
  }
  window.LCCorrecteur = { corriger: (texte, ignorer) => new Promise((res, rej) => { const id = ++n; attente.set(id, { res, rej }); worker().postMessage({ id, texte, ignorer: ignorer || [] }); }) };
})();
