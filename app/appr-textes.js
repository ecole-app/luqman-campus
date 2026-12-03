/* Propositions d'appréciation : trois tons (encourageant, neutre, ferme), une piste de progrès après chaque point négatif,
   prénom facultatif. Règles fixes, aucune donnée ne sort de l'appareil. Formulations sans accord masculin/féminin. */
(function (racine) {
  const TONS = [['encourageant', 'Encourageant'], ['neutre', 'Neutre'], ['ferme', 'Ferme']];
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const choisir = (l, g) => l[hash(g) % l.length];
  const maj = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  // Sujet de la phrase : le prénom, ou « l'élève »
  const sujet = (prenom, debut) => prenom ? prenom : (debut ? 'L’élève' : 'l’élève');
  const poss = prenom => prenom ? 'son' : 'son';

  // Constat par tranche de moyenne [seuil, { ton: [variantes] }] ; {S} = sujet en début de phrase
  const BANDES_MATIERE = [
    [16, { encourageant: ['Excellent travail : {S} maîtrise solidement les notions, bravo !', 'Résultats remarquables, fruit d’un travail sérieux et régulier.'], neutre: ['Très bons résultats : les notions sont solidement acquises.', 'Les acquis sont solides et le travail régulier.'], ferme: ['Excellents résultats ; le niveau d’exigence doit rester le même.', 'Résultats remarquables, à maintenir sans relâche.'] }],
    [14, { encourageant: ['Très bon trimestre : les notions sont bien maîtrisées et {S} s’implique.', 'Très bon ensemble, porté par un travail régulier.'], neutre: ['Très bon ensemble : les notions sont bien maîtrisées.', 'Résultats très satisfaisants.'], ferme: ['Très bons résultats, mais il reste des marges de progression à exploiter.', 'Bon niveau ; {S} peut encore viser plus haut.'] }],
    [12, { encourageant: ['Bon trimestre : les acquis sont satisfaisants et le travail porte ses fruits.', 'Bon ensemble, avec un travail régulier.'], neutre: ['Résultats satisfaisants.', 'Bon ensemble ; les acquis sont corrects.'], ferme: ['Résultats satisfaisants, mais un effort supplémentaire est attendu pour progresser.', 'Le niveau est correct ; l’investissement doit être plus constant.'] }],
    [10, { encourageant: ['Ensemble correct, avec de belles possibilités si le travail devient plus régulier.', 'Des bases correctes à consolider : {S} peut progresser.'], neutre: ['Ensemble correct, mais certaines notions restent fragiles.', 'Résultats justes, des acquis à consolider.'], ferme: ['Résultats justes : un travail plus approfondi est indispensable.', 'Des notions fragiles : l’investissement doit nettement augmenter.'] }],
    [8, { encourageant: ['Résultats fragiles pour l’instant, mais {S} peut redresser la situation.', 'Un trimestre difficile ; les progrès sont à portée de main avec plus de régularité.'], neutre: ['Résultats insuffisants : les notions essentielles doivent être retravaillées.', 'Des difficultés réelles dans la matière.'], ferme: ['Résultats insuffisants : un travail sérieux et régulier est exigé.', 'Les notions essentielles ne sont pas acquises ; il faut réagir.'] }],
    [-1, { encourageant: ['Trimestre très difficile, mais rien n’est perdu : {S} peut repartir sur de bonnes bases.', 'De grandes difficultés ; avec de l’aide et de la régularité, une remontée est possible.'], neutre: ['Les acquis sont très insuffisants.', 'De très grandes difficultés ce trimestre.'], ferme: ['Résultats très insuffisants : un travail sérieux doit être engagé immédiatement.', 'Les acquis sont très insuffisants ; la situation exige un changement net.'] }]
  ];
  const BANDES_GENERALE = [
    [16, { encourageant: ['Excellent trimestre dans toutes les disciplines : {S} peut être très fier du travail accompli. Félicitations !', 'Un trimestre remarquable : sérieux et résultats sont au rendez-vous. Bravo.'], neutre: ['Excellent trimestre dans l’ensemble des disciplines.', 'Résultats remarquables dans l’ensemble.'], ferme: ['Excellent trimestre ; ce niveau d’exigence doit être maintenu.', 'Résultats remarquables, à confirmer sans relâche.'] }],
    [14, { encourageant: ['Très bon trimestre : le travail est sérieux et les résultats solides. Continuez ainsi.', 'Très bon ensemble, {S} peut être satisfait.'], neutre: ['Très bon trimestre dans l’ensemble.', 'Résultats solides et travail sérieux.'], ferme: ['Très bons résultats ; {S} peut encore faire mieux.', 'Bon niveau, mais l’investissement doit rester constant.'] }],
    [12, { encourageant: ['Bon trimestre : le travail est régulier et les efforts se voient.', 'Un bon ensemble que {S} peut encore améliorer.'], neutre: ['Bon trimestre dans l’ensemble.', 'Résultats satisfaisants.'], ferme: ['Résultats satisfaisants, mais un effort supplémentaire est attendu.', 'Le niveau est correct ; un travail plus constant est nécessaire.'] }],
    [10, { encourageant: ['Trimestre correct : avec un peu plus de régularité, {S} peut progresser nettement.', 'Des résultats justes, mais de vraies possibilités.'], neutre: ['Trimestre correct mais inégal.', 'Résultats justes dans l’ensemble.'], ferme: ['Trimestre juste : un travail plus régulier est attendu.', 'Les résultats sont fragiles ; l’investissement doit être renforcé.'] }],
    [-1, { encourageant: ['Trimestre difficile, mais {S} peut se ressaisir dès la rentrée avec du travail et de l’aide.', 'Des difficultés réelles ; la situation peut s’améliorer avec de la régularité.'], neutre: ['Trimestre insuffisant.', 'Des difficultés importantes dans plusieurs disciplines.'], ferme: ['Trimestre insuffisant : une mise au travail sérieuse est indispensable.', 'Des difficultés importantes : il faut réagir dès maintenant.'] }]
  ];
  // Pistes de progrès (« apport ») placées après le point négatif
  const PISTES = {
    travail: { encourageant: ['En relisant les leçons le soir même et en posant ses questions, les progrès viendront vite.', 'Quelques minutes de révision régulière chaque semaine feraient une vraie différence.'], neutre: ['Pistes : revoir les leçons régulièrement, refaire des exercices, demander des explications.', 'Un travail personnel régulier est à mettre en place.'], ferme: ['Un travail personnel quotidien et sérieux est exigé.', 'Les leçons doivent être apprises et les exercices refaits chaque semaine.'] },
    baisse: { encourageant: ['Un petit effort de régularité suffit pour retrouver le niveau précédent.', 'Les résultats peuvent remonter dès la période suivante avec plus de constance.'], neutre: ['Un travail plus régulier permettrait de retrouver le niveau précédent.', 'Il faut identifier ce qui a changé pour redresser la situation.'], ferme: ['Ce recul doit être corrigé rapidement par un travail plus sérieux.', 'Un net redressement est attendu dès la période suivante.'] },
    nonrendu: { encourageant: ['Rendre chaque travail à la date prévue permettra de remonter la moyenne.', 'Les devoirs rendus à temps seraient un vrai atout pour progresser.'], neutre: ['Les travaux doivent être rendus aux dates prévues.', 'Le rendu régulier des devoirs est à mettre en place.'], ferme: ['Tous les travaux doivent être rendus aux dates fixées.', 'Les devoirs non rendus ne sont plus acceptables.'] },
    absences: { encourageant: ['Une présence régulière aidera à suivre le rythme de la classe.', 'Être présent chaque jour sera un vrai appui pour réussir.'], neutre: ['Les absences nuisent à la continuité des apprentissages.', 'Une assiduité plus régulière est nécessaire.'], ferme: ['Les absences non justifiées doivent cesser.', 'L’assiduité est une obligation : elle doit être respectée.'] },
    retards: { encourageant: ['Arriver à l’heure permettra de profiter pleinement des cours.', 'Un peu plus de ponctualité et les cours seront plus faciles à suivre.'], neutre: ['La ponctualité est à améliorer.', 'Les retards répétés gênent le déroulement des cours.'], ferme: ['La ponctualité doit être respectée.', 'Les retards répétés ne sont pas acceptables.'] },
    disciplines: { encourageant: ['Un travail ciblé sur ces disciplines donnera de bons résultats rapidement.', 'Un soutien dans ces matières permettrait de progresser vite.'], neutre: ['Un travail ciblé sur ces disciplines est à prévoir.', 'Ces matières demandent une attention particulière.'], ferme: ['Un travail ciblé sur ces disciplines est exigé.', 'Ces disciplines doivent être reprises sérieusement.'] }
  };
  const CLOTURES = {
    encourageant: { haut: ['Bravo{P}, continuez ainsi !', 'Félicitations{P} pour ce travail.'], moyen: ['Les efforts sont visibles{P} : poursuivez.', 'Continuez dans cette voie{P}.'], bas: ['Courage{P} : nous croyons en vos capacités.', 'Nous comptons sur vous{P} pour repartir du bon pied.'] },
    neutre: { haut: ['À poursuivre.', 'À maintenir.'], moyen: ['À consolider.', 'À poursuivre avec régularité.'], bas: ['À reprendre rapidement.', 'À suivre de près.'] },
    ferme: { haut: ['Ce niveau doit être maintenu.', 'Aucun relâchement n’est permis.'], moyen: ['Un effort supplémentaire est attendu.', 'Il faut maintenant s’investir davantage.'] , bas: ['Un changement net d’attitude face au travail est attendu.', 'Il est urgent de se mettre sérieusement au travail.'] }
  };
  const PROGRES = { encourageant: ['Des progrès nets par rapport à la période précédente : bravo.', 'En nette progression : les efforts paient.'], neutre: ['Progrès par rapport à la période précédente.', 'Résultats en hausse.'], ferme: ['Les progrès sont réels et doivent être confirmés.', 'La hausse est à poursuivre sans relâche.'] };
  const BAISSE = { encourageant: ['Un léger recul par rapport à la période précédente, qui peut vite se corriger.', 'Résultats en baisse, mais la marge de redressement est réelle.'], neutre: ['Résultats en baisse par rapport à la période précédente.', 'Un recul par rapport à la période précédente.'], ferme: ['Résultats en baisse : il faut se ressaisir.', 'Ce recul est préoccupant et doit être corrigé.'] };

  // Choisit parmi les phrases par ordre de priorité jusqu'à la limite, puis les remet dans l'ordre de lecture.
  function assembler(parts, max) {
    const retenues = new Set(); let n = 0;
    for (const p of parts.map((x, i) => ({ ...x, i })).sort((a, b) => a.prio - b.prio || a.i - b.i)) {
      const l = p.t.length + (n ? 1 : 0); if (n + l <= max) { retenues.add(p.i); n += l; }
    }
    return parts.filter((_, i) => retenues.has(i)).map(p => p.t).join(' ');
  }
  const mettre = (t, prenom) => t.replace('{S}', prenom ? prenom : 'l’élève');
  const debutPhrase = (t, prenom) => maj(mettre(t, prenom));
  const jeton = (t, prenom) => t.replace(/\{P\}/g, prenom ? ' ' + prenom : '');

  // ctx : { m, m0, nr, nb, prenom, graine, max }
  function matiere(ctx, ton) {
    const { m, m0, nr = 0, nb = 0, prenom = '', graine = '', max = 300 } = ctx; const g = graine + ton;
    if (m == null) return nb ? '' : 'Pas assez d’évaluations sur la période pour établir un bilan chiffré.';
    const bande = BANDES_MATIERE.find(([s]) => m >= s)[1][ton];
    const parts = [{ t: debutPhrase(choisir(bande, g), prenom), prio: 0 }];
    const baisse = m0 != null && m0 - m >= 1.5, hausse = m0 != null && m - m0 >= 1.5;
    if (hausse) parts.push({ t: choisir(PROGRES[ton], g + 'p'), prio: 3 });
    if (baisse) parts.push({ t: choisir(BAISSE[ton], g + 'b'), prio: 2 });
    if (nr) parts.push({ t: nr > 1 ? `Attention : ${nr} travaux non rendus.` : 'Attention au travail non rendu.', prio: 1 });
    // Piste de progrès : placée juste après le point négatif
    const negatif = m < 10, piste = negatif ? 'travail' : baisse ? 'baisse' : nr ? 'nonrendu' : null;
    if (piste) parts.push({ t: choisir(PISTES[piste][ton], g + 'k'), prio: 1 });
    const niveau = m >= 14 ? 'haut' : m >= 10 ? 'moyen' : 'bas';
    parts.push({ t: choisir(CLOTURES[ton][niveau], g + 'c'), prio: 4 });
    // ordre de lecture : constat, évolution, non rendu, piste, clôture
    const ordre = { 0: 0 }; const lire = parts.map(p => p);
    const rang = p => p === parts[0] ? 0 : PROGRES[ton].includes(p.t) || BAISSE[ton].includes(p.t) ? 1 : /non rendu/.test(p.t) ? 2 : (piste && PISTES[piste][ton].includes(p.t)) ? 3 : 4;
    lire.sort((a, b) => rang(a) - rang(b));
    return jeton(assembler(lire.map(p => ({ ...p, t: p.t })), max), prenom);
  }
  // ctx : { m, m0, faibles, a: { non_justifiees, demi_journees, retards }, prenom, graine, max }
  function generale(ctx, ton) {
    const { m, m0, faibles = 0, a = {}, prenom = '', graine = '', max = 300 } = ctx; const g = graine + ton;
    if (m == null) return 'Bilan à compléter : trop peu d’évaluations sur la période.';
    const bande = BANDES_GENERALE.find(([s]) => m >= s)[1][ton];
    const L = [{ t: debutPhrase(choisir(bande, g), prenom), prio: 0, r: 0 }];
    const baisse = m0 != null && m0 - m >= 1.5, hausse = m0 != null && m - m0 >= 1.5;
    if (hausse) L.push({ t: choisir(PROGRES[ton], g + 'p'), prio: 3, r: 1 });
    if (baisse) { L.push({ t: choisir(BAISSE[ton], g + 'b'), prio: 2, r: 1 }); L.push({ t: choisir(PISTES.baisse[ton], g + 'k1'), prio: 2, r: 2 }); }
    if (faibles >= 2) { L.push({ t: `Des difficultés dans ${faibles} disciplines.`, prio: 1, r: 3 }); L.push({ t: choisir(PISTES.disciplines[ton], g + 'k2'), prio: 1, r: 4 }); }
    if (m < 10 && !baisse && faibles < 2) L.push({ t: choisir(PISTES.travail[ton], g + 'k3'), prio: 1, r: 3 });
    if (a.non_justifiees >= 2) { L.push({ t: 'Plusieurs absences non justifiées.', prio: 1, r: 5 }); L.push({ t: choisir(PISTES.absences[ton], g + 'k4'), prio: 1, r: 6 }); }
    else if (a.demi_journees >= 4) { L.push({ t: 'Les absences sont nombreuses.', prio: 2, r: 5 }); L.push({ t: choisir(PISTES.absences[ton], g + 'k4'), prio: 2, r: 6 }); }
    if (a.retards >= 3) L.push({ t: choisir(PISTES.retards[ton], g + 'k5'), prio: 2, r: 7 });
    const niveau = m >= 14 ? 'haut' : m >= 10 ? 'moyen' : 'bas';
    L.push({ t: choisir(CLOTURES[ton][niveau], g + 'c'), prio: 4, r: 8 });
    L.sort((x, y) => x.r - y.r);
    return jeton(assembler(L, max), prenom);
  }
  const API = { TONS, matiere, generale, trois: (fn, ctx) => TONS.map(([k, l]) => ({ ton: k, libelle: l, texte: fn(ctx, k) })) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else racine.LCTextes = API;
})(typeof self !== 'undefined' ? self : globalThis);
