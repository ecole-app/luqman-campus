/* Le dictionnaire (1,4 Mo) se charge ici, hors de la page, pour ne pas la figer. */
importScripts('nspell.min.js', 'coeur.js');
let sp = null;
async function pret() {
  if (sp) return sp;
  const [aff, dic] = await Promise.all([fetch('fr.aff.txt').then(r => r.text()), fetch('fr.dic.txt').then(r => r.text())]);
  sp = self.NSpell(aff, dic); return sp;
}
self.onmessage = async e => {
  const { id, texte, ignorer } = e.data;
  try { const s = await pret(); self.postMessage({ id, ok: true, ...self.LCCoeur.corrigerTexte(s, texte, ignorer) }); }
  catch (err) { self.postMessage({ id, ok: false, erreur: String(err && err.message || err) }); }
};
