/* Cœur du correcteur : orthographe (dictionnaire français Hunspell) + quelques accords simples.
   Tout se passe dans l'appareil, aucun texte n'est envoyé ailleurs. */
(function (racine) {
  const LETTRES = /[\p{L}][\p{L}’'-]*/gu;
  const sansAccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  function distance(a, b) {
    if (a === b) return 0; if (Math.abs(a.length - b.length) > 1) return 2;
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  function distance2(a, b) {
    const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  const casse = (orig, rep) => orig === orig.toUpperCase() && orig.length > 1 ? rep.toUpperCase() : (orig[0] !== orig[0].toLowerCase() ? rep[0].toUpperCase() + rep.slice(1) : rep);
  function connu(sp, mot) {
    const m = mot.replace(/[’']+$/g, '');
    if (sp.correct(m) || sp.correct(m.toLowerCase())) return true;
    const apo = m.replace(/’/g, "'"); if (sp.correct(apo) || sp.correct(apo.toLowerCase())) return true;
    const morceaux = m.split(/[’'-]/).filter(Boolean);
    return morceaux.length > 1 && morceaux.every(p => p.length < 2 || sp.correct(p) || sp.correct(p.toLowerCase()));
  }
  // Renvoie { texte, corriges: [[avant, après]], restants: [{ mot, suggestions }] }
  function corrigerTexte(sp, texte, ignorer) {
    const noms = new Set((ignorer || []).map(x => String(x).toLowerCase()));
    const corriges = [], restants = [], vus = new Set();
    let debutPhrase = true, dernier = 0, sortie = '';
    for (const m of texte.matchAll(LETTRES)) {
      const mot = m[0], i = m.index;
      sortie += texte.slice(dernier, i); dernier = i + mot.length;
      const avant = texte.slice(0, i).trimEnd();
      debutPhrase = avant === '' || /[.!?…]$/.test(avant);
      let rep = mot;
      const nom = !debutPhrase && mot[0] !== mot[0].toLowerCase();
      if (mot.length > 1 && !nom && mot !== mot.toUpperCase() && !noms.has(mot.toLowerCase()) && !connu(sp, mot)) {
        const sug = sp.suggest(mot.replace(/’/g, "'")).slice(0, 5);
        // On corrige seul quand il n'y a qu'un candidat proche ; sinon on signale le mot avec ses suggestions.
        const bas = mot.toLowerCase(), simples = sug.filter(s => s.indexOf(' ') < 0);
        const proches = simples.filter(s => distance(s.toLowerCase(), bas) <= 1 || sansAccent(s.toLowerCase()) === sansAccent(bas));
        const larges = mot.length >= 7 ? simples.filter(s => distance2(s.toLowerCase(), bas) <= 2) : [];
        const bon = proches.length === 1 ? proches[0] : (proches.length === 0 && larges.length === 1 ? larges[0] : null);
        if (bon) { rep = casse(mot, bon); corriges.push([mot, rep]); }
        else if (!vus.has(mot.toLowerCase())) { vus.add(mot.toLowerCase()); restants.push({ mot, suggestions: (proches.length ? proches : sug).slice(0, 3) }); }
      }
      sortie += rep;
    }
    return { texte: sortie + texte.slice(dernier), corriges, restants };
  }
  const API = { corrigerTexte };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else racine.LCCoeur = API;
})(typeof self !== 'undefined' ? self : globalThis);
