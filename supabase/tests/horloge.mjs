// Horloge des tests : on fait comme si on était le jeudi 10 décembre 2026 à 14 h (heure de Paris), l'heure avance normalement.
// Les données fictives ont un calendrier fixe (trimestres, vacances) : sans cela, les tests échoueraient pendant les vacances.
// À importer avant PGlite : la base en mémoire lit l'heure par Date.
const Vrai = globalThis.Date, ecart = Vrai.parse('2026-12-10T14:00:00+01:00') - Vrai.now();
globalThis.Date = class extends Vrai {
  constructor(...a) { if (a.length) super(...a); else super(Vrai.now() + ecart); }
  static now() { return Vrai.now() + ecart; }
};
