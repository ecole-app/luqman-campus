// Luqmân Campus — ce que l'appli garde sur l'appareil (audit de sécurité, 24-12-2026).
// 1) Copies pour travailler hors ligne (listes, présences, notes, accueil) : rangées avec la session — donc effacées en fermant
//    l'onglet, sauf « Rester connecté » — et liées au compte : jamais montrées à un autre, effacées s'il n'y a plus de session.
// 2) Files d'attente (saisies faites sans réseau) : gardées sur l'appareil pour ne rien perdre, mais chaque saisie porte le compte
//    qui l'a faite ; elle ne part que quand cette même personne est connectée. Celles d'un autre compte sont oubliées après 7 jours.
(function () {
  const FILES = ['lc_file', 'lc_file_notes', 'lc_file_appr'], SEPT_JOURS = 7 * 86400000;
  const estCopie = k => k.startsWith('lc_cache_') || k.startsWith('lc_nb_');
  const essai = (f, def) => { try { return f(); } catch { return def; } };
  const garder = () => essai(() => localStorage.getItem('lc_auth_garder') === '1', false);
  const magasin = () => (garder() || G.compte === 'test' ? localStorage : sessionStorage);
  const brut = k => essai(() => { const f = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(f) ? f.filter(x => x && typeof x === 'object') : []; }, []);
  const cles = st => essai(() => Object.keys(st), []);

  const G = {
    compte: null,   // identifiant du compte ouvert ('test' : mode test sans connexion ; null : personne)

    lire(k, def = null) {
      if (!G.compte) return def;
      for (const st of [sessionStorage, localStorage]) {
        const c = essai(() => JSON.parse(st.getItem(k)), null);
        if (!c) continue;
        if (c.u === G.compte) return c.v ?? def;
        essai(() => st.removeItem(k));
      }
      return def;
    },
    ecrire(k, v) { if (G.compte) essai(() => magasin().setItem(k, JSON.stringify({ u: G.compte, v }))); },

    // Files d'attente : on ne voit et on ne change que ses propres saisies.
    file: k => (G.compte ? brut(k).filter(x => x.u === G.compte) : []),
    ecrireFile(k, l) {
      if (!G.compte) return;
      const autres = brut(k).filter(x => x.u && x.u !== G.compte);
      essai(() => localStorage.setItem(k, JSON.stringify([...autres, ...l.map(x => ({ ...x, u: G.compte, le: x.le || Date.now() }))])));
    },
    enAttente: () => FILES.reduce((n, k) => n + G.file(k).length, 0),
    // Envoi permis : la session ouverte est bien celle du compte affiché.
    async peutEnvoyer() {
      if (!G.compte) return false;
      if (G.compte === 'test') return true;
      try { const s = (await sb.auth.getSession()).data.session; return !!s && s.user.id === G.compte; } catch { return false; }
    },
    // Refus dû à la connexion (session expirée, code de sécurité non saisi) : la saisie reste dans la file.
    // (Un refus des règles d'accès, lui, est définitif : la saisie est signalée et retirée, sinon elle bloquerait les suivantes.)
    refusConnexion: e => !!e && (/^PGRST30/.test(e.code || '') || /jwt expired|invalid jwt|permission denied for (function|table)/i.test(e.message || '')),

    // Ouverture d'un compte (ou de personne) : les copies des autres comptes disparaissent.
    ouvrir(id) {
      G.compte = id || null;
      for (const st of [localStorage, sessionStorage]) cles(st).filter(estCopie).forEach(k => {
        const c = essai(() => JSON.parse(st.getItem(k)), null); if (!c || !G.compte || c.u !== G.compte) essai(() => st.removeItem(k)); });
      FILES.forEach(k => { const f = brut(k), g = f.filter(x => x.u && (x.u === G.compte || Date.now() - (x.le || 0) < SEPT_JOURS)); if (g.length !== f.length) essai(() => (g.length ? localStorage.setItem(k, JSON.stringify(g)) : localStorage.removeItem(k))); });
    },
    // Fin de session : tout s'efface, sauf les saisies non envoyées des autres comptes (et les siennes si demandé).
    vider(garderSaisies) {
      const reste = FILES.map(k => [k, brut(k).filter(x => x.u && (garderSaisies || x.u !== G.compte))]);
      for (const st of [localStorage, sessionStorage]) cles(st).filter(k => k.startsWith('lc_')).forEach(k => essai(() => st.removeItem(k)));
      reste.forEach(([k, f]) => { if (f.length) essai(() => localStorage.setItem(k, JSON.stringify(f))); });
      G.compte = null;
    }
  };
  window.LCStock = G;

  // Cellule d'un export : une cellule qui commence comme une formule (= + - @, tabulation, retour) est neutralisée, sauf un nombre.
  window.LCCellule = v => { const t = String(v ?? ''); return /^["'\s]*[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t) ? "'" + t : t; };
  window.LCCsv = v => '"' + window.LCCellule(v).replace(/"/g, '""') + '"';
})();
