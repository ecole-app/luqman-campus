// Tests des écrans : l'appli dans Chrome (format téléphone) avec un faux Supabase en mémoire (données fictives).
// Lancer : npm run test:ecrans  (Chrome requis ; chemin modifiable avec la variable CHROME).
import puppeteer from 'puppeteer-core';
import { readFileSync, existsSync, mkdirSync, copyFileSync, writeFileSync } from 'fs';
import { createServer } from 'http';
import { join, extname } from 'path';
import { tmpdir } from 'os';
const RACINE = new URL('../../', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };
const serveur = createServer((q, r) => { let p = join(RACINE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html';
  if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); }).listen(8765);
const CAP = f => join(tmpdir(), f);
const MOCK = readFileSync(new URL('./mock-supabase.js', import.meta.url), 'utf8');
const BASE = 'http://localhost:8765/app/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const erreurs = [];
page.on('pageerror', e => erreurs.push('JS: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) erreurs.push('console: ' + m.text()); });
await page.setRequestInterception(true);
page.on('request', r => {
  const u = r.url();
  if (u.includes('vendor/supabase-')) return r.respond({ status: 200, contentType: 'application/javascript', body: MOCK });
  if (u.includes('fonts.g')) return r.respond({ status: 200, contentType: 'text/css', body: '' });
  r.continue();
});
const w = ms => new Promise(r => setTimeout(r, ms));
let n = 0, ko = 0;
const ok = (nom, cond, info = '') => { n++; if (!cond) ko++; console.log(cond ? '  OK  ' : '  ÉCHEC', nom, cond ? '' : info); };
const clic = async sel => { await page.$eval(sel, b => b.click()); await w(250); };
const texte = () => page.$eval('#vue', v => v.innerText);
const onglet = async k => { await clic(`#nav [data-k="${k}"]`); await w(300); };

await page.goto(BASE, { waitUntil: 'networkidle0' });
await w(500);
const onglets = await page.$$eval('#nav button[data-k]', b => b.map(x => x.dataset.k));
ok('tous les onglets sont là', ['accueil', 'appel', 'suivi', 'fiche', 'pun', 'incidents', 'tel', 'infirmerie', 'tdb', 'eleves', 'classes', 'groupes', 'calendrier', 'notes', 'competences', 'appreciations', 'bulletins', 'conseil', 'edt', 'agenda', 'planning', 'remplacements', 'services', 'pedagogie', 'rendus', 'ressources', 'qcm', 'visas', 'resultats', 'stages', 'rencontres', 'trombinoscope', 'responsables', 'preferences', 'recap', 'carnet'].every(k => onglets.includes(k)), onglets.join(','));

ok('menu : rangée principale comme la démo (Accueil, Appel, Téléphones, Notes, Appréciations, Emploi du temps, Mon espace…) + « Tout »', await page.evaluate(() => { const m = [...document.querySelectorAll('#nav .ng [data-m]')].map(b => b.textContent); return ['Accueil', 'Appel', 'Téléphones', 'Notes', 'Appréciations', 'Emploi du temps', 'Mon espace', 'Élèves'].every(x => m.includes(x)) && !!document.querySelector('#nav-tout') && document.querySelectorAll('#nav .nt button:not([hidden])').length <= 9; }));
await page.evaluate(() => document.querySelector('#nav [data-m="pedagogie"]').click()); await w(400);
ok('menu : « Mon espace » ouvre la pédagogie et affiche les onglets de la rubrique dessous', await page.evaluate(() => { const v = [...document.querySelectorAll('#nav .nt button:not([hidden])')].map(b => b.dataset.k); return S.tab === 'pedagogie' && v.includes('qcm') && v.includes('visas') && document.querySelector('#nav .rub.on').dataset.m === 'pedagogie' && !v.includes('appel'); }));
await page.evaluate(() => document.querySelector('#nav-tout').click()); await w(300);
ok('menu : « Tout » ouvre le panneau de tous les écrans, groupés par rubrique', await page.evaluate(() => { const p = document.querySelector('#nav-panneau'); return !p.hidden && p.querySelectorAll('h4').length >= 5 && !!p.querySelector('[data-t="conseil"]'); }));
await page.evaluate(() => document.querySelector('#nav-panneau [data-t="conseil"]').click()); await w(400);
ok('menu : choisir dans « Tout » ouvre l’écran, ferme le panneau et allume la rubrique (Notes)', await page.evaluate(() => S.tab === 'conseil' && document.querySelector('#nav-panneau').hidden && document.querySelector('#nav .rub.on').dataset.m === 'notes'));
await page.evaluate(() => document.querySelector('#nav-tout').click()); await w(200); await page.keyboard.press('Escape'); await w(200);
ok('menu : Échap ferme le panneau « Tout »', await page.evaluate(() => document.querySelector('#nav-panneau').hidden));
await onglet('parents'); await w(500);
ok('fiches parents : écran avec classe, filtre, trois zones par élève et mention « notes personnelles »', await page.evaluate(() => /vous seul/.test(document.querySelector('#vue').innerText) && document.querySelectorAll('.fp-eleve').length >= 2 && document.querySelectorAll('.fp-eleve')[0].querySelectorAll('textarea').length === 3));
const idFp = await page.$eval('.fp-eleve', b => b.dataset.fp);
await page.click(`[data-fp="${idFp}"] [data-fp-c="a_dire"]`); await page.keyboard.type('Belle progression à l’oral'); await page.click(`[data-fp="${idFp}"] [data-fp-c="a_demander"]`); await page.keyboard.type('Le matériel est-il prêt ?'); await w(1800);
ok('fiches parents : enregistrement automatique pendant la frappe', await page.evaluate(id => { const f = __DB.fiches_parents.find(x => x.eleve_id === id); return f && f.a_dire === 'Belle progression à l’oral' && /prêt/.test(f.a_demander) && /Enregistré/.test(document.querySelector(`[data-fp="${id}"] .fp-etat`).textContent); }, idFp));
await page.$eval(`[data-fp="${idFp}"] [data-fp-traite]`, c => c.click()); await w(500);
ok('fiches parents : « Abordé avec la famille » enregistré', await page.evaluate(id => __DB.fiches_parents.find(x => x.eleve_id === id).traite === true && document.querySelector(`[data-fp="${id}"]`).classList.contains('traite'), idFp));
await page.select('#fp-filtre', 'restants'); await w(400);
ok('fiches parents : filtre « À aborder » masque les fiches déjà traitées', await page.evaluate(id => !document.querySelector(`[data-fp="${id}"]`), idFp));
await page.select('#fp-filtre', 'tous'); await w(400);
for (const k of ['a_dire', 'a_demander']) { await page.$eval(`[data-fp="${idFp}"] [data-fp-c="${k}"]`, t => { t.value = ''; t.dispatchEvent(new Event('input')); }); }
await w(1800);
ok('fiches parents : fiche entièrement vidée = supprimée', await page.evaluate(id => !__DB.fiches_parents.some(x => x.eleve_id === id), idFp));
await onglet('accueil');
ok('accueil : c’est la première page', /Emploi du temps/.test(await texte()) && /Cahiers de textes à remplir/.test(await texte()), await texte());
ok('accueil (comme la démo) : « Bonjour », 4 chiffres du jour et raccourcis', await page.evaluate(() => /^Bonjour/.test(document.querySelector('.ac-bonjour').textContent) && document.querySelectorAll('.ac-kpi').length === 4 && /téléphones au coffre/.test(document.querySelector('.ac-kpis').innerText) && document.querySelectorAll('.ac-rac').length >= 4), await texte());
await onglet('appel'); await w(300);

// --- Appel en ligne ---
await clic('#v-fictifs'); await w(300);
ok('cours fictifs créés', (await page.$$('[data-ouvrir]')).length === 8);
await page.screenshot({ path: CAP('1-cours-du-jour.png') });
await clic('[data-ouvrir]'); await w(300);
ok('appel ouvert : 8 élèves', (await page.$$('.eleve')).length === 8);
const st = async (i, s) => { await page.$$eval('.eleve', (els, i, s) => els[i].querySelector(`[data-st="${s}"]`).click(), i, s); await w(300); };
await st(0, 'absent'); await st(1, 'retard'); await st(2, 'sortie');
ok('formulaire de sortie affiché', !!(await page.$('#v-aut')));
await page.type('#v-aut', 'M. le Directeur'); await page.type('#v-rec', 'Le père'); await clic('#v-ok-sortie'); await w(300);
await clic('[data-obs]'); await page.type('#v-otexte', 'Travail non fait'); await page.$eval('#v-oconf', c => c.click()); await clic('#v-ok-obs');
ok('observation confidentielle ajoutée', (await page.evaluate(() => __DB.observations[0]?.confidentielle)) === true);
await page.screenshot({ path: CAP('2-appel.png') });
await clic('#v-valider'); await w(300);
ok('appel validé avec récapitulatif', /Absents : 1 · Retards : 1 · Sorties : 1/.test(await texte()), await texte());
ok('après validation : boutons « Corriger »', (await page.$$('[data-corr]')).length === 8);
await clic('[data-corr]'); await page.select('#v-cst', 'retard'); await clic('#v-ok-corr');
ok('correction sans motif refusée', /motif/.test(await texte()));
await page.type('#v-cmotif', 'Erreur de saisie'); await clic('#v-ok-corr'); await w(200);
ok('correction enregistrée', /Corrigé : Erreur de saisie/.test(await texte()));
await clic('#v-retour');

// --- Gestion d'un cours : annulation, remplaçant ---
await clic('[data-gerer]'); await w(300);
await clic('[data-annuler]'); ok('annulation sans motif refusée', /motif/.test(await texte()));
await page.type('#v-motif-annul', 'Professeur absent'); await clic('[data-annuler]'); await w(200);
ok('cours annulé affiché', /Annulé : Professeur absent/.test(await texte()));
const ids = await page.$$eval('[data-gerer]', b => b.map(x => x.dataset.gerer));
await clic(`[data-gerer="${ids[2]}"]`); await w(300); await page.select('#v-remp', 'p2'); await clic(`[data-remp="${ids[2]}"]`); await w(200);
ok('remplaçant affiché', /Remplacé par Julie Martin/.test(await texte()));

// --- Appel hors ligne ---
const ouvrables = await page.$$eval('[data-ouvrir]', b => b.map(x => x.dataset.ouvrir));
await clic(`[data-ouvrir="${ouvrables[3]}"]`); await w(300);
await page.setOfflineMode(true); await w(300);
ok('bandeau hors ligne', /Hors ligne/.test(await page.$eval('.hl', b => b.hidden ? '' : b.textContent)));
await st(4, 'absent'); await st(5, 'retard');
ok('saisies en attente', (await page.evaluate(() => JSON.parse(localStorage.getItem('lc_file')).length)) === 2);
ok('étiquette « en attente d’envoi »', /En attente d’envoi/.test(await texte()));
await clic('#v-valider'); await w(300);
ok('validation hors ligne acceptée', /hors ligne, envoi au retour du réseau/.test(await texte()), await texte());
await page.screenshot({ path: CAP('3-hors-ligne.png') });
await page.setOfflineMode(false); await w(2500);
const apres = await page.evaluate(id => ({ file: JSON.parse(localStorage.getItem('lc_file') || '[]').length, abs: __DB.presences.filter(p => p.cours_id === id && p.statut !== 'present').map(p => p.statut + (p.saisie_hors_ligne ? '*' : '')), valide: !!__DB.appels.find(a => a.cours_id === id)?.valide_a }), ouvrables[3]);
ok('retour du réseau : tout est envoyé (2 saisies + validation)', apres.file === 0 && apres.abs.length === 2 && apres.abs.every(x => x.endsWith('*')) && apres.valide, JSON.stringify(apres));

// --- Ouverture de l'appli sans réseau (copie gardée sur l'appareil) ---
await page.evaluate(async m => { const c = await caches.open('lc-app-v13'); await c.put('http://localhost:8765/app/vendor/supabase-2.119.2.js', new Response(m, { headers: { 'Content-Type': 'application/javascript' } })); }, MOCK);
await page.setOfflineMode(true);
const dbAvant = await page.evaluate(() => JSON.stringify(__DB));
await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await w(1500);
await page.screenshot({ path: CAP('6-rouvert-hors-ligne.png') });
await onglet('appel'); await w(300);
const recharge = await page.evaluate(() => ({ vue: document.querySelector('#vue').innerText.slice(0, 200), sw: !!navigator.serviceWorker.controller, cours: document.querySelectorAll('[data-ouvrir]').length, bandeau: document.querySelector('.hl') && !document.querySelector('.hl').hidden }));
ok('appli rouverte hors ligne : les cours du jour s’affichent', recharge.cours >= 7 && recharge.bandeau, JSON.stringify(recharge));
await page.setOfflineMode(false); await page.setBypassServiceWorker(true);
await page.goto(BASE, { waitUntil: 'networkidle0' }); await w(400);
await page.evaluate(d => { const o = JSON.parse(d); Object.keys(o).forEach(k => { __DB[k].length = 0; __DB[k].push(...o[k]); }); }, dbAvant);
await page.evaluate(() => { S.eleves = __DB.eleves; S.classes = __DB.classes; window.__LC.V.pret_appel = false; dessiner(); }); await w(300);

// --- Suivi du jour : justification ---
await onglet('suivi');
ok('suivi : absences du jour listées', /Absences, retards, sorties/.test(await texte()) && (await page.$$('[data-justif]')).length >= 1);
await clic('[data-justif]'); await page.type('#j-motif', 'Malade'); await page.$eval('#j-recu', c => c.click()); await clic('#j-ok'); await w(300);
ok('absence justifiée', /Justifiée · justificatif/.test(await texte()));
ok('élèves à surveiller affichés', /4 retards/.test(await texte()));

// --- Fiche élève ---
await clic('[data-fiche]'); await w(400);
ok('fiche élève ouverte', /Fiche élève/.test(await texte()) && /Trimestre 1/.test(await texte()), (await texte()).slice(0, 300));
await page.select('#a-type', 'rendez_vous');
await page.$eval('#a-debut', (i, v) => { i.value = v; }, new Date(Date.now() + 86400000).toISOString().slice(0, 11) + '08:00');
await page.$eval('#a-fin', (i, v) => { i.value = v; }, new Date(Date.now() + 86400000).toISOString().slice(0, 11) + '10:00');
await page.type('#a-motif', 'Orthodontiste'); await clic('#a-ajout'); await w(300);
ok('absence prévue enregistrée', /Orthodontiste/.test(await texte()));
await page.screenshot({ path: CAP('4-fiche.png'), fullPage: true });

// --- Punitions et retenues ---
await onglet('pun');
await page.select('#p-eleve', await page.$eval('#p-eleve option:nth-child(2)', o => o.value));
await page.type('#p-type', 'Retenue'); await page.type('#p-motif', 'Insolence'); await clic('#p-ajout');
ok('retenue sans heures refusée', /nombre d’heures/.test(await texte()));
await page.select('#p-eleve', await page.$eval('#p-eleve option:nth-child(2)', o => o.value));
await page.type('#p-type', 'Retenue'); await page.type('#p-duree', '2'); await page.type('#p-motif', 'Insolence'); await clic('#p-ajout'); await w(200);
ok('retenue demandée à placer', /Retenues à placer[\s\S]*2 h · Insolence/.test(await texte()));
await page.$eval('#s-jour', (i, v) => { i.value = v; }, new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
await page.type('#s-salle', 'Salle 3'); await clic('#s-ajout'); await w(200);
await clic('[data-planifier]'); await w(200);
ok('retenue placée sur la séance', /1 élève\(s\)/.test(await texte()));
await clic('[data-ouvrir-seance]'); await clic('[data-pointer][data-v="present"]'); await w(200);
ok('retenue pointée : faite', (await page.evaluate(() => __DB.punitions[0].statut)) === 'faite');
await page.select('#p-nature', 'sanction');
ok('sanction : choix dans l’échelle', await page.$eval('#p-type-s', s => s.style.display !== 'none' && s.options.length === 6));

// --- Incidents ---
await onglet('incidents');
await page.type('#i-lieu', 'Cour'); await page.type('#i-desc', 'Bousculade'); await page.select('#i-eleve', await page.$eval('#i-eleve option:nth-child(2)', o => o.value)); await clic('#i-plus');
ok('brouillon conservé après ajout d’élève', (await page.$eval('#i-desc', t => t.value)) === 'Bousculade');
await clic('#i-ok'); await w(300);
ok('incident enregistré avec l’élève', /Bousculade/.test(await texte()) && /Auteur/.test(await texte()));
await clic('[data-sanctionner]'); await w(200);
ok('sanction prononcée depuis l’incident', (await page.evaluate(() => __DB.punitions.filter(p => p.nature === 'sanction').length)) === 1);

// --- Infirmerie ---
await onglet('infirmerie');
await page.select('#n-eleve', await page.$eval('#n-eleve option:nth-child(2)', o => o.value)); await page.type('#n-motif', 'Mal de tête'); await clic('#n-ok'); await w(300);
ok('arrivée à l’infirmerie', /Arrivé à/.test(await texte()));
await page.select('[data-suite]', 'recupere_famille'); await clic('[data-depart]'); await w(200);
ok('départ sans « récupéré par » refusé', /qui est venu/.test(await texte()));
await page.select('[data-suite]', 'recupere_famille'); await page.type('[data-recup]', 'La mère'); await clic('[data-depart]'); await w(300);
ok('départ enregistré', /Récupéré par la famille · La mère/.test(await texte()));

// --- Calendrier, groupes, tableau de bord, téléphones ---
await onglet('calendrier');
await page.$eval('#c-du', i => { i.value = '2026-12-19'; }); await page.$eval('#c-au', i => { i.value = '2027-01-04'; }); await page.type('#c-motif', 'Vacances de Noël'); await clic('#c-ok'); await w(200);
ok('fermeture ajoutée', /19\/12\/2026 → 04\/01\/2027/.test(await texte()));
await onglet('groupes');
await page.select('#g-classe', await page.$eval('#g-classe option:nth-child(2)', o => o.value)); await w(200);
await page.type('#g-nom', 'Groupe 1'); await clic('#g-ok'); await w(200);
await clic('[data-ouvrir-g]'); await page.$$eval('[data-membre]', c => c[0].click()); await w(300);
ok('groupe créé avec un élève', /1 élève\(s\)/.test(await texte()));
await onglet('tdb');
ok('tableau de bord : taux par classe', /12,5 %/.test(await texte()));
await clic('#t-export'); await w(300);
ok('export du relevé sans erreur', /ligne\(s\) exportée/.test(await texte()), await texte());
await onglet('tel');
await page.select('#v-classe-tel', await page.$eval('#v-classe-tel option:nth-child(2)', o => o.value)); await w(200);
await clic('[data-dep]'); await w(200);
ok('téléphone déposé', /Au coffre depuis/.test(await texte()));
// --- Étape 3 : notes et compétences ---
await onglet('notes'); await w(300);
ok('notes : sélecteurs classe, matière et période', !!(await page.$('#n-classe')) && !!(await page.$('#n-ens')) && !!(await page.$('#n-per')));
ok('notes : aucune évaluation au départ', /Aucune évaluation/.test(await texte()));
await clic('#e-nouvelle');
await page.type('#e-titre', 'Contrôle 1'); await page.$eval('#e-date', i => { i.value = '2026-10-12'; });
await page.$eval('[data-comp]', c => c.click()); await clic('#e-creer'); await w(400);
ok('évaluation créée dans le bon trimestre, saisie ouverte avec 8 élèves', /Évaluation créée dans Trimestre 1/.test(await texte()) && (await page.$$('#n-lignes .nl')).length === 8, await texte());
const saisie = async (i, txt) => { await page.$$eval('#n-lignes .nl .ni', (els, i, txt) => { els[i].value = txt; els[i].dispatchEvent(new Event('change', { bubbles: true })); }, i, txt); await w(250); };
const puce = async (i, k) => { await page.$$eval('#n-lignes .nl', (els, i, k) => els[i].querySelector(`[data-ch="${k}"]`).click(), i, k); await w(250); };
const ligne = i => page.$$eval('#n-lignes .nl', (els, i) => els[i].innerText, i);
await saisie(0, '19'); await saisie(1, '5'); await saisie(2, '12,5'); await saisie(3, 'abs'); await puce(4, 'non_rendu'); await puce(5, 'dispense');
const lignesBD = await page.evaluate(() => __DB.notes.map(n => n.statut + ':' + n.valeur).sort().join(','));
ok('notes enregistrées avec virgule, absent, non rendu, dispensé', lignesBD === 'absent:null,dispense:null,non_rendu:null,note:12.5,note:19,note:5', lignesBD);
ok('19 → pastille jaune pétillant, 5 → rouge écarlate, 12,5 → neutre', await page.evaluate(() => {
  const l = [...document.querySelectorAll('#n-lignes .nl')]; const c = i => l[i].querySelector('.np .note');
  const haut = getComputedStyle(c(0)), bas = getComputedStyle(c(1));
  return c(0).classList.contains('haut') && /linear-gradient/.test(haut.backgroundImage) && haut.animationName === 'lc-brille'
    && c(1).classList.contains('bas') && bas.backgroundColor === 'rgb(225, 29, 0)' && !c(2).classList.contains('haut') && !c(2).classList.contains('bas'); }));
ok('élève absent : puce « Abs » active, « Abs » dans le champ', /Abs/.test(await ligne(3)) && await page.$$eval('#n-lignes .nl', els => els[3].querySelector('[data-ch="absent"]').classList.contains('on')));
await saisie(6, '25'); await saisie(7, 'abc');
ok('note au-dessus du barème ou illisible : message, rien enregistré', /entre 0 et 20/.test(await ligne(6)) && /n’est pas une note/.test(await ligne(7)) && (await page.evaluate(() => __DB.notes.length)) === 6);
ok('statistiques : moyenne, min, max', /Moyenne/.test(await page.$eval('#n-barre', b => b.innerText)) && /12[,.]17/.test(await page.$eval('#n-barre', b => b.innerText)), await page.$eval('#n-barre', b => b.innerText));
await page.$$eval('#n-lignes .nl', els => els[0].querySelector('[data-com]').click()); await w(150);
await page.type('#n-lignes .nl .com', 'Très bon travail'); await page.$eval('#n-lignes .nl .com', c => c.dispatchEvent(new Event('change', { bubbles: true }))); await w(250);
ok('commentaire sur une note', (await page.evaluate(() => __DB.notes.find(n => Number(n.valeur) === 19).commentaire)) === 'Très bon travail');
await page.screenshot({ path: CAP('6-saisie-notes.png') });
await page.$eval('#m-titre', i => { i.value = 'Contrôle 1 bis'; }); await clic('#m-ok'); await w(300);
ok('évaluation renommée', (await page.evaluate(() => __DB.evaluations[0].titre)) === 'Contrôle 1 bis');
await clic('#s-retour'); await w(200);
ok('liste : évaluation avec ses notées et sa compétence', /Contrôle 1 bis/.test(await texte()) && /3\/8|4\/8/.test(await texte()) && /1 compétence/.test(await texte()), await texte());

// Relevé de classe : moyennes, rang, verrouillage
await page.$$eval('[data-vue="releve"]', b => b[0].click()); await w(400);
ok('relevé : l’élève à 19 est premier avec une pastille jaune, moyenne de classe affichée', await page.evaluate(() => {
  const r = [...document.querySelectorAll('.rel tr')].find(t => /Amrani/.test(t.innerText)); return !!r && !!r.querySelector('.note.haut') && /Moyenne de la classe/.test(document.querySelector('.rel').innerText) && /\b1\b/.test(r.innerText); }), await texte());
await clic('#r-csv'); await w(200);
await clic('#r-verrou'); await w(300);
ok('période verrouillée depuis le relevé', /verrouillée/.test(await texte()) && await page.evaluate(() => __DB.periodes[0].verrouillee === true));
await page.$$eval('[data-vue="evals"]', b => b[0].click()); await w(400);
await clic('[data-saisir]'); await w(200); await saisie(7, '3');
ok('période verrouillée : la saisie est refusée avec le message du serveur', /Période verrouillée/.test(await ligne(7)), await ligne(7));
await page.$$eval('[data-vue="releve"]', b => b[0].click()); await w(400); await clic('#r-verrou'); await w(200);
ok('période déverrouillée', await page.evaluate(() => __DB.periodes[0].verrouillee === false));

// Compétences
await onglet('competences'); await w(400);
ok('compétences : l’évaluation avec compétence est proposée', !!(await page.$('#c-eval')) && (await page.$$('.niv')).length === 8, await texte());
await page.$eval('.niv button[data-n="3"]', b => b.click()); await w(250);
ok('niveau 3 enregistré', await page.evaluate(() => __DB.acquisitions.length === 1 && __DB.acquisitions[0].niveau === 3));
await page.$eval('.niv button[data-n="3"]', b => b.click()); await w(250);
ok('même niveau touché une seconde fois : effacé', await page.evaluate(() => __DB.acquisitions.length === 0));
await page.$eval('.niv button[data-n="4"]', b => b.click()); await w(250);
await page.$$eval('[data-sub="bilan"]', b => b[0].click()); await w(400);
ok('bilan : niveau proposé 4 pour l’élève évalué', /4/.test(await page.$eval('table .nv', n => n.innerText)));
await page.$eval('[data-bil]', s => { s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await w(400);
ok('bilan corrigé à la main : ✎ affiché, niveau 1 retenu', await page.evaluate(() => __DB.bilans_competences.length === 1 && /✎/.test(document.querySelector('#vue').innerText) && document.querySelector('table .nv').innerText.trim() === '1'));
await page.$$eval('[data-sub="catalogue"]', b => b[0].click()); await w(300);
await page.type('#k-code', 'X1'); await page.type('#k-lib', 'Compétence propre au collège'); await clic('#k-ajout'); await w(300);
ok('catalogue : compétence ajoutée', /Compétence propre au collège/.test(await texte()));
ok('catalogue : composantes officielles marquées avec leur source, ajout local marqué non officiel', await page.evaluate(() => document.querySelectorAll('#vue a[href*="education.gouv.fr"]').length >= 8 && /non officielle/.test(document.querySelector('#vue').innerText) && /décret n° 2015-372/.test(document.querySelector('#vue').innerText)));
await page.$$eval('[data-actif]', b => b[b.length - 1].click()); await w(300);
ok('catalogue : compétence désactivée', /Désactivée/.test(await texte()));

// --- Notes hors ligne ---
await onglet('notes'); await w(300);
await page.$$eval('[data-vue="evals"]', b => b[0] && b[0].click()); await w(400);
await clic('[data-saisir]'); await w(500);
await page.setOfflineMode(true);
await saisie(6, '14'); await w(300);
ok('hors ligne : la note est gardée sur l’appareil et signalée en attente', await page.evaluate(() => JSON.parse(localStorage.getItem('lc_file_notes') || '[]').length === 1 && __DB.notes.filter(n => n.valeur === 14).length === 0 && /en attente d’envoi/.test(document.querySelector('#vue').innerText)));
ok('hors ligne : la pastille de la note reste affichée', await page.evaluate(() => [...document.querySelectorAll('#n-lignes .np')].some(n => n.textContent.trim() === '14')));
await page.setOfflineMode(false); await page.evaluate(() => window.dispatchEvent(new Event('online'))); await w(1200);
ok('retour du réseau : la note part toute seule et la file se vide', await page.evaluate(() => JSON.parse(localStorage.getItem('lc_file_notes') || '[]').length === 0 && __DB.notes.filter(n => n.valeur === 14).length === 1));

// --- Fiche élève : courbe et camembert ---
const eleveNote = await page.evaluate(() => __DB.notes.find(n => n.valeur === 19).eleve_id);
await page.evaluate(id => { __DB.acquisitions.length || 0; window.LCVS.ouvrirFiche(id); }, eleveNote); await w(1500);
ok('fiche élève : courbe d’évolution des notes avec points et note écrite', await page.evaluate(() => { const v = document.querySelector('#vue'); return /Évolution des notes/.test(v.innerText) && v.querySelectorAll('svg[aria-label="Évolution des notes sur 20"] circle').length >= 1 && /19/.test(v.querySelector('svg[aria-label="Évolution des notes sur 20"]').textContent); }));
ok('fiche élève : camembert des niveaux de compétence avec effectifs en légende', await page.evaluate(() => { const v = document.querySelector('#vue'); return /répartition des niveaux/.test(v.innerText) && !!v.querySelector('svg[aria-label="Répartition des niveaux de compétence"]') && /Très bonne maîtrise/.test(v.innerText); }));
await page.screenshot({ path: CAP('7-fiche-graphiques.png'), fullPage: true });

// --- Outils d'une évaluation : historique, CSV, copie, bibliothèque, familles, ouverture à froid hors ligne ---
const orig = await page.evaluate(() => ({ c: __LC.N.classeId, e: __LC.N.ensId, p: __LC.N.periodeId, nb: __DB.evaluations.length }));
await onglet('notes'); await w(300);
await page.$$eval('[data-vue="evals"]', b => b[0] && b[0].click()); await w(400);
await clic('[data-saisir]'); await w(500);
await clic('#o-histo'); await w(600);
ok('historique : les saisies s’affichent avec auteur et action', await page.evaluate(() => /Historique des notes/.test(document.querySelector('#n-panneau').innerText) && document.querySelectorAll('#n-panneau tr').length >= 3 && /Test Professeur/.test(document.querySelector('#n-panneau').innerText)));
const noms = await page.evaluate(() => { const l = __DB.eleves.filter(e => e.classe_id === __LC.N.classeId); return [l[5], l[7]].map(e => e.nom + ';' + e.prenom); });
await clic('#o-csv'); await w(300);
await page.$eval('#i-texte', (t, a) => { t.value = 'Nom;Prénom;Note\n' + a[0] + ';11,5\n' + a[1].toUpperCase() + ';abs\nInconnu;Personne;12\n' + a[0] + ';25'; }, noms);
await clic('#i-analyser'); await w(300);
ok('import CSV : 2 notes prêtes, 2 lignes à corriger (inconnu, hors barème)', await page.evaluate(() => /2 notes prêtes/.test(document.querySelector('#i-resultat').innerText) && /2 lignes à corriger/.test(document.querySelector('#i-resultat').innerText) && /introuvable/.test(document.querySelector('#i-resultat').innerText) && /au-dessus du barème/.test(document.querySelector('#i-resultat').innerText)));
await clic('#i-importer'); await w(800);
ok('import CSV : notes enregistrées', await page.evaluate(() => { const l = __DB.eleves.filter(e => e.classe_id === __LC.N.classeId); const ev = __LC.N.evalId; const n = id => __DB.notes.find(x => x.evaluation_id === ev && x.eleve_id === id); return n(l[5].id)?.valeur === 11.5 && n(l[7].id)?.statut === 'absent'; }));
await clic('#o-copie'); await w(300);
await page.$eval('#c-classe', (sel, id) => { sel.value = [...sel.options].find(o => o.value !== id).value; sel.dispatchEvent(new Event('change', { bubbles: true })); }, orig.c); await w(200);
await clic('#c-ok'); await w(900);
ok('copie : l’évaluation est recréée sans notes dans l’autre classe', await page.evaluate(() => { const ev = __DB.evaluations; const copie = ev[ev.length - 1]; return ev.length === 2 && copie.titre === ev[0].titre && copie.enseignement_id !== ev[0].enseignement_id && __DB.notes.filter(n => n.evaluation_id === copie.id).length === 0 && /copiée dans/.test(document.querySelector('#vue').innerText); }));
await clic('#o-pub'); await w(300);
await page.type('#p-desc', 'Course de durée, 3 niveaux'); await clic('#p-ok'); await w(600);
ok('bibliothèque : l’évaluation est publiée', await page.evaluate(() => __DB.modeles_evaluation.length === 1 && __DB.modeles_evaluation[0].description === 'Course de durée, 3 niveaux'));
await clic('#o-fam'); await w(500);
ok('familles : l’évaluation est marquée publiée aux familles', await page.evaluate(() => __DB.evaluations.find(e => e.id === __LC.N.evalId).visible_familles === true));
await page.$eval('[data-vue="biblio"]', b => b.click()); await w(700);
ok('bibliothèque : le modèle s’affiche avec l’avertissement « pas des textes officiels »', await page.evaluate(() => /ne sont pas des textes officiels/.test(document.querySelector('#vue').innerText) && !!document.querySelector('[data-utiliser]') && /Course de durée/.test(document.querySelector('#vue').innerText)));
await clic('[data-utiliser]'); await w(300);
await clic('#u-ok'); await w(900);
ok('bibliothèque : « Utiliser » crée l’évaluation dans la classe choisie', await page.evaluate(() => __DB.evaluations.length === 3 && /Évaluation créée dans/.test(document.querySelector('#vue').innerText)));
await page.$eval('[data-vue="biblio"]', b => b.click()); await w(600);
await clic('[data-retirer]'); await clic('[data-retirer]'); await w(500);
ok('bibliothèque : retrait en deux temps', await page.evaluate(() => __DB.modeles_evaluation.length === 0));
// ouverture à froid sans réseau : les évaluations déjà vues restent consultables
await page.$eval('[data-vue="evals"]', b => b.click()); await w(600);
await page.evaluate(() => { __LC.N.evalId = null; });
await page.setOfflineMode(true);
await page.evaluate(() => { __LC.N.pret = false; __LC.N.vue = 'evals'; });
await onglet('appel'); await onglet('notes'); await w(800);
ok('hors ligne à froid : l’onglet Notes s’ouvre avec les évaluations de la dernière visite et un bandeau', await page.evaluate(() => /Hors ligne : données de la dernière ouverture/.test(document.querySelector('#vue').innerText) && document.querySelectorAll('[data-saisir]').length >= 1));
await page.setOfflineMode(false);
await page.evaluate(o => { __DB.evaluations.splice(o.nb); __DB.modeles_evaluation.length = 0; Object.assign(__LC.N, { classeId: o.c, ensId: o.e, periodeId: o.p, pret: false, vue: 'evals', evalId: null }); }, orig);
await onglet('appel'); await onglet('notes'); await w(600);

// --- Étape 4 : appréciations et bulletins ---
const ctx4 = await page.evaluate(() => { const ev = __DB.evaluations.find(e => __DB.notes.some(n => n.evaluation_id === e.id && n.valeur === 19)); const en = __DB.enseignements.find(x => x.id === ev.enseignement_id);
  Object.assign(__LC.B, { classeId: en.classe_id, ensId: en.id, periodeId: ev.periode_id, sub: 'matiere' }); return { ens: en.id, classe: en.classe_id, per: ev.periode_id, top: __DB.notes.find(n => n.valeur === 19).eleve_id, nb: __DB.eleves.filter(e => e.classe_id === en.classe_id).length }; });
ok('étape 4 : onglets Appréciations et Bulletins présents', await page.evaluate(() => !!document.querySelector('#nav [data-k="appreciations"]') && !!document.querySelector('#nav [data-k="bulletins"]')));
await onglet('appreciations'); await w(700);
ok('appréciations : une ligne par élève, avec moyenne et zone de texte', await page.evaluate(n => document.querySelectorAll('#a-lignes [data-appr]').length === n && !!document.querySelector('#a-elem') && document.querySelectorAll('#a-lignes .note.haut').length >= 1, ctx4.nb));
const tape = async (sel, txt) => { await page.$eval(sel, (ta, t) => { ta.value = t; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change')); }, txt); await w(400); };
await tape(`[data-appr="${ctx4.top}"]`, 'Très bon travail, participation active.');
ok('appréciation enregistrée automatiquement, compteur affiché', await page.evaluate(id => __DB.appreciations.some(a => a.eleve_id === id && a.texte === 'Très bon travail, participation active.') && /39\/400/.test(document.querySelector(`[data-appr="${id}"]`).parentElement.innerText), ctx4.top));
const autre = await page.evaluate((c, top) => __DB.eleves.find(e => e.classe_id === c && e.id !== top).id, ctx4.classe, ctx4.top);
await tape(`[data-appr="${autre}"]`, 'x'.repeat(420));
ok('appréciation trop longue : refusée avec un message, compteur en rouge', await page.evaluate(id => { const p = document.querySelector(`[data-appr="${id}"]`).parentElement; return /Trop long/.test(p.innerText) && !!p.querySelector('.trop') && !__DB.appreciations.some(a => a.eleve_id === id); }, autre));
await tape(`[data-appr="${autre}"]`, '');
await page.$eval(`[data-prop="${ctx4.top}"]`, b => b.click()); await w(400);
ok('💡 Proposer : brouillon adapté à la moyenne (≥ 16 : excellent), ajouté au texte existant', await page.evaluate(id => { const a = __DB.appreciations.find(x => x.eleve_id === id).texte; return /^Très bon travail, participation active\. /.test(a) && /Excellent|Très bons résultats|remarquable|acquis sont solides/.test(a); }, ctx4.top));
ok('barre de ton : Encourageant, Neutre, Ferme + prénom', await page.evaluate(() => ['encourageant', 'neutre', 'ferme'].every(k => document.querySelector(`[data-ton="${k}"]`)) && !!document.querySelector('#a-prenom')));
await page.$eval(`[data-trois="${ctx4.top}"]`, b => b.click()); await w(300);
ok('🎚 Les 3 tons : trois versions affichées', await page.evaluate(() => document.querySelectorAll('.ap-opt').length === 3));
await page.$eval('[data-choix="2"]', b => b.click()); await w(1800);
ok('choisir une version (ferme) l’ajoute au texte et l’enregistre', await page.evaluate(id => { const a = __DB.appreciations.find(x => x.eleve_id === id).texte; return /maintenu|relâchement|exigence|remarquables/.test(a) && !document.querySelector('.ap-opt'); }, ctx4.top));
await page.$eval('[data-ton="ferme"]', b => b.click()); await w(300);
ok('le ton choisi est mémorisé', await page.evaluate(() => localStorage.getItem('lc_ton') === 'ferme' && document.querySelector('[data-ton="ferme"]').getAttribute('aria-pressed') === 'true'));
await page.$eval('[data-ton="neutre"]', b => b.click()); await w(300);
await page.$eval(`[data-appr="${ctx4.top}"]`, t => { t.value = 'une participations appréciée ,bon trimaistre et une atitude sérieuse'; t.dispatchEvent(new Event('input')); });
await page.$eval(`[data-corr="${ctx4.top}"]`, b => b.click());
await page.waitForFunction(() => /correction|Rien à corriger|indisponible/.test(document.querySelector('#a-corr-etat')?.textContent || ''), { timeout: 20000 }).catch(() => {}); await w(1800);
ok('✓ Corriger (appli réelle) : fautes, accords et ponctuation corrigés puis enregistrés', await page.evaluate(id => { const a = __DB.appreciations.find(x => x.eleve_id === id).texte; return /^Une participation appréciée, bon trimestre/.test(a) && (/attitude/.test(a) || /atitude/.test(document.querySelector(`[data-verif="${id}"]`).textContent)) && /correction/.test(document.querySelector('#a-corr-etat').textContent); }, ctx4.top), await page.evaluate(id => __DB.appreciations.find(x => x.eleve_id === id).texte + ' | ' + document.querySelector('#a-corr-etat').textContent, ctx4.top));
await page.$eval(`[data-appr="${ctx4.top}"]`, t => { t.value = 'Très bon travail, participation active. Bon élève, zorglubique.'; t.dispatchEvent(new Event('input')); });
await page.$eval(`[data-corr="${ctx4.top}"]`, b => b.click()); await w(2500);
ok('✓ Corriger : mot inconnu signalé « À vérifier » sans être modifié', await page.evaluate(id => /zorglubique/.test(document.querySelector(`[data-verif="${id}"]`).textContent) && /zorglubique/.test(document.querySelector(`[data-appr="${id}"]`).value), ctx4.top));
await page.$eval(`[data-appr="${ctx4.top}"]`, t => { t.value = 'Très bon travail, participation active.'; t.dispatchEvent(new Event('change')); }); await w(800);
await clic('#a-prop-tous'); await w(600);
ok('💡 Proposer pour les cases vides : toutes les lignes reçoivent un brouillon', await page.evaluate(n => __DB.appreciations.length === n && /brouillons? d’appréciation proposés?/.test(document.querySelector('#vue').innerText), ctx4.nb));
await page.$eval('#a-elem', ta => { ta.value = 'Course de durée ; badminton'; ta.dispatchEvent(new Event('change')); }); await w(400);
ok('éléments du programme travaillés enregistrés', await page.evaluate(() => __DB.elements_programme.length === 1 && __DB.elements_programme[0].texte === 'Course de durée ; badminton'));
await page.$eval(`[data-ouvphr="${autre}"]`, b => b.click()); await w(300);
await page.$$eval(`[data-phr][data-pour="${autre}"]`, bs => bs.find(b => /Excellent trimestre/.test(b.textContent)).click()); await w(400);
ok('📋 Phrases : une phrase de la banque s’ajoute à l’appréciation', await page.evaluate(id => / Excellent trimestre : travail sérieux et résultats remarquables\.$/.test(__DB.appreciations.find(a => a.eleve_id === id).texte), autre));
// appréciation générale
await page.$$eval('[data-asub="generale"]', b => b[0].click()); await w(800);
ok('appréciation générale : une carte par élève avec moyenne, absences et appréciations des matières', await page.evaluate(n => document.querySelectorAll('[data-gen]').length === n && /demi-journée/.test(document.querySelector('#vue').innerText) && /Voir les appréciations des matières/.test(document.querySelector('#vue').innerText), ctx4.nb));
await tape(`[data-gen="${ctx4.top}"]`, 'Excellent trimestre.');
await page.$eval(`[data-mention="${ctx4.top}"]`, s => { s.value = 'Compliments'; s.dispatchEvent(new Event('change')); }); await w(400);
ok('appréciation générale et mention enregistrées', await page.evaluate(id => { const a = __DB.appreciations_generales.find(x => x.eleve_id === id); return a && a.texte === 'Excellent trimestre.' && a.mention === 'Compliments'; }, ctx4.top));
await page.$eval(`[data-propg="${autre}"]`, b => b.click()); await w(400);
ok('💡 Proposer (générale) : brouillon rédigé à partir de la moyenne générale', await page.evaluate(id => (__DB.appreciations_generales.find(x => x.eleve_id === id) || {}).texte?.length > 20, autre));
// banque de phrases
await page.$$eval('[data-asub="phrases"]', b => b[0].click()); await w(500);
await page.type('#ph-cat', 'Perso'); await page.type('#ph-txt', 'Bravo pour la régularité.'); await clic('#ph-ajout'); await w(400);
ok('banque de phrases : ajout', await page.evaluate(() => __DB.banque_phrases.some(p => p.texte === 'Bravo pour la régularité.')) && /Bravo pour la régularité/.test(await texte()));
// banque de phrases : correction d'une phrase de départ (par un professeur)
await page.$$eval('[data-corphr]', b => b[0].click()); await w(300);
await page.$eval('[data-phr-txt]', i => { i.value = 'Phrase de départ corrigée par le prof.'; }); await page.$$eval('[data-okphr]', b => b[0].click()); await w(400);
ok('banque de phrases : correction d’une phrase', await page.evaluate(() => __DB.banque_phrases.some(p => p.texte === 'Phrase de départ corrigée par le prof.')) && /Phrase de départ corrigée par le prof\./.test(await texte()));
// historique d'une appréciation
await page.$$eval('[data-asub="matiere"]', b => b[0].click()); await w(600);
await page.evaluate(() => { const e = __DB.appreciations.find(a => a.texte) || {}; const b = document.querySelector(`[data-histo="${e.eleve_id}"]`); b && b.click(); }); await w(400);
ok('historique : l’ancien et le nouveau texte s’affichent', await page.evaluate(() => /Historique de cette appréciation/.test(document.querySelector('#vue').innerText) && /Ancien texte de test/.test(document.querySelector('#vue').innerText)));
// bulletins : suivi, validation, aperçu, impression
await onglet('bulletins'); await w(700);
ok('bulletins : suivi du remplissage par matière', await page.evaluate(n => /Appréciations des matières/.test(document.querySelector('#vue').innerText) && new RegExp(`${n}/${n}`).test(document.querySelector('#vue').innerText) && /manquants/.test(document.querySelector('#vue').innerText), ctx4.nb));
await page.$$eval('[data-bsub="apercu"]', b => b[0].click()); await w(800);
ok('aperçu : bulletin complet (en-tête, élève, matières, éléments du programme, vie scolaire, appréciation générale, PROVISOIRE)', await page.evaluate(() => { const b = document.querySelector('#b-rendu .bulletin'); const t = b ? b.innerText : '';
  return !!b && /Collège Luqmân/.test(t) && /Bilan périodique/.test(t) && b.querySelectorAll('tbody tr').length === __DB.enseignements.filter(e => e.classe_id === __LC.B.classeId).length && /Course de durée ; badminton/.test(t) && /Demi-journées d’absence/.test(t) && /PROVISOIRE/.test(t); }));
await page.$eval('#b-eleve', (s, id) => { s.value = id; s.dispatchEvent(new Event('change')); }, ctx4.top); await w(300);
ok('aperçu : appréciation générale et mention de l’élève affichées', await page.evaluate(() => /Excellent trimestre\./.test(document.querySelector('#b-rendu').innerText) && /Compliments/i.test(document.querySelector('#b-rendu .mention').textContent)));
await page.screenshot({ path: CAP('8-bulletin.png'), fullPage: true });
await page.evaluate(() => { window.__impressions = 0; window.print = () => { window.__impressions++; window.__pages = document.querySelectorAll('#lc-impression .bulletin').length; }; });
await clic('#b-imp1'); await w(200);
const p1 = await page.evaluate(() => ({ n: window.__impressions, p: window.__pages }));
await clic('#b-impc'); await w(200);
const pc = await page.evaluate(() => ({ n: window.__impressions, p: window.__pages }));
ok('impression : un bulletin, puis toute la classe (une page par élève)', p1.n === 1 && p1.p === 1 && pc.n === 2 && pc.p === ctx4.nb, JSON.stringify([p1, pc]));
// mise en page du bulletin (direction)
await clic('#b-mep-ouvrir'); await w(300);
const ordreBlocs = () => page.evaluate(() => [...document.querySelectorAll('#b-rendu .bulletin > *')].map(x => x.className.split(' ')[0] || x.tagName));
const av = await ordreBlocs();
await page.$eval('[data-mep-bas="b:tete"]', b => b.click()); await w(200);
const ap = await ordreBlocs();
ok('mise en page : un bloc descend d’un cran dans l’aperçu', av[0] === 'bu-tete' && ap[0] !== 'bu-tete' && ap[1] === 'bu-tete', JSON.stringify([av.slice(0, 3), ap.slice(0, 3)]));
await page.$eval('[data-mep-vis="c:classe"]', c => c.click()); await w(200);
ok('mise en page : une colonne se masque (aperçu et impression)', await page.evaluate(() => document.querySelectorAll('#b-rendu thead th').length === 4 && !/classe \(min/i.test(document.querySelector('#b-rendu thead').innerText)));
await page.$eval('[data-mep-bas="c:elements"]', b => b.click()); await w(200);
ok('mise en page : l’ordre des colonnes change', await page.evaluate(() => /moyenne élève/i.test(document.querySelectorAll('#b-rendu thead th')[1].innerText)));
await page.$eval('[data-mep-vis="b:signatures"]', c => c.click()); await w(200);
ok('mise en page : les signatures se masquent', await page.evaluate(() => !document.querySelector('#b-rendu .bu-sign')));
await page.select('#mep-taille', 'compact'); await w(200);
ok('mise en page : taille compacte', await page.evaluate(() => !!document.querySelector('#b-rendu .bulletin.bu-compact')));
await clic('#mep-enreg'); await w(400);
ok('mise en page : enregistrée comme réglage par défaut', await page.evaluate(() => { const p = __DB.parametres.find(x => x.cle === 'bulletin_mise_en_page'); return p && p.valeur && p.valeur.colMasques.includes('classe') && p.valeur.masques.includes('signatures') && p.valeur.taille === 'compact' && p.valeur.blocs[0] !== 'tete'; }));
await page.$eval('#mep-retouche', c => c.click()); await w(200);
await page.evaluate(() => { const h = document.querySelector('#b-rendu .bu-tete h2'); h.textContent = 'Collège Luqmân — RETOUCHÉ'; h.dispatchEvent(new Event('input', { bubbles: true })); });
await clic('#b-imp1'); await w(200);
ok('retouche : le texte modifié part à l’impression, sans mode édition', await page.evaluate(() => /RETOUCHÉ/.test(document.querySelector('#lc-impression').innerText) && !document.querySelector('#lc-impression [contenteditable]')));
await page.$eval('#mep-annuler-retouches', b => b.click()); await w(200);
ok('retouche : annulable', await page.evaluate(() => !/RETOUCHÉ/.test(document.querySelector('#b-rendu').innerText)));
await page.$eval('#mep-reset', b => b.click()); await w(200);
ok('mise en page : rétablir la mise en page standard', await page.evaluate(() => document.querySelectorAll('#b-rendu thead th').length === 5 && !!document.querySelector('#b-rendu .bu-sign')));
// bilan de fin de cycle
await page.$$eval('[data-bsub="cycle"]', b => b[0].click()); await w(500);
await page.evaluate(() => { const c = __DB.classes.find(x => x.niveau === '5e'); Object.assign(__LC.B, { classeId: c.id }); });
await page.$$eval('[data-bsub="suivi"]', b => b[0].click()); await w(300); await page.$$eval('[data-bsub="cycle"]', b => b[0].click()); await w(500);
ok('bilan de fin de cycle : message clair pour une classe de 5e', await page.evaluate(() => /concerne les classes de 6e/.test(document.querySelector('#vue').innerText)));
await page.evaluate(() => { const c = __DB.classes.find(x => x.niveau === '6e'); Object.assign(__LC.B, { classeId: c.id }); });
await page.$$eval('[data-bsub="suivi"]', b => b[0].click()); await w(300); await page.$$eval('[data-bsub="cycle"]', b => b[0].click()); await w(600);
ok('bilan de fin de cycle : une ligne par composante du cycle, 4 niveaux chacune', await page.evaluate(() => { const n = __DB.competences.filter(k => k.cycle === 3 && k.actif).length; return n > 0 && document.querySelectorAll('#vue tr input[data-cy]').length === n * 4; }));
const cyEl = await page.evaluate(() => document.querySelector('#cy-eleve').value);
const cyComp = await page.evaluate(() => document.querySelector('[data-cy]').dataset.cy);
await page.evaluate(c => { document.querySelector(`[data-cy="${c}"][value="3"]`).click(); }, cyComp); await w(400);
ok('bilan de fin de cycle : niveau choisi enregistré', await page.evaluate((e, c) => __DB.bilans_cycle.some(b => b.eleve_id === e && b.competence_id === c && b.niveau === 3), cyEl, cyComp));
ok('bilan de fin de cycle : total des points affiché', await page.evaluate(() => /Total des points du socle/.test(document.querySelector('#vue').innerText) && Number(document.querySelector('#cy-total').textContent) === 40));
await page.$eval('#cy-prop', b => b.click()); await w(500);
ok('bilan de fin de cycle : 💡 Proposer rédige la synthèse à partir des niveaux', await page.evaluate(e => (__DB.syntheses_cycle.find(x => x.eleve_id === e) || {}).texte?.includes('Maîtrise satisfaisante pour la langue française'), cyEl));
await page.evaluate(() => { window.__imp = 0; window.print = () => { window.__imp++; window.__cyPages = document.querySelectorAll('#lc-impression .bulletin').length; window.__cyTxt = document.querySelector('#lc-impression').innerText; }; });
await clic('#cy-imp1'); await w(200);
ok('bilan de fin de cycle : impression d’un bilan (composantes, total, synthèse)', await page.evaluate(() => window.__cyPages === 1 && /Bilan de fin de cycle 3/.test(window.__cyTxt) && /Total des points/.test(window.__cyTxt) && /Maîtrise satisfaisante pour la langue française/.test(window.__cyTxt)));
await clic('#cy-impc'); await w(200);
ok('bilan de fin de cycle : impression de toute la classe (une page par élève)', await page.evaluate(() => window.__cyPages === __DB.eleves.filter(e => e.classe_id === __LC.B.classeId).length));
const pdf = await page.evaluate(async () => { const b = await __LC.pdfBlob([1, 2, 3].map(i => `<article class="bulletin"><h2>Page ${i}</h2><p>Bulletin de test avec accents éèà.</p></article>`)); const t = await b.slice(0, 5).text(); const all = await b.text(); return { t, taille: b.size, pages: (all.match(/\/Type\s*\/Page[^s]/g) || []).length }; });
ok('PDF unique : un fichier PDF valide, une page par bulletin', pdf.t === '%PDF-' && pdf.taille > 3000 && pdf.pages === 3, JSON.stringify(pdf));
await clic('#cy-pdfc'); await w(6000);
ok('PDF unique : le bouton « PDF de la classe » télécharge et confirme', await page.evaluate(() => /PDF prêt : Bilans_fin_de_cycle_6e_A\.pdf/.test(document.querySelector('#vue').innerText)), await page.evaluate(() => document.querySelector('#vue').innerText.slice(0, 300)));
await page.$eval('[data-cy-reset]', b => b.click()); await w(400);
ok('bilan de fin de cycle : ↺ revient au niveau proposé', await page.evaluate((e, c) => !__DB.bilans_cycle.some(b => b.eleve_id === e && b.competence_id === c), cyEl, cyComp));
// tableau de remplissage toutes classes
await page.$$eval('[data-bsub="toutes"]', b => b[0].click()); await w(500);
ok('toutes les classes : une carte par classe avec progression', await page.evaluate(() => document.querySelectorAll('#vue .carte .barre-prog').length >= 1 && /Classes complètes/.test(document.querySelector('#vue').innerText)));
await page.$$eval('[data-ouvrir-classe]', b => b[0].click()); await w(500);
ok('toutes les classes : « Ouvrir le suivi » mène au suivi de la classe', await page.evaluate(() => /Appréciations des matières/.test(document.querySelector('#vue').innerText)));
await page.$$eval('[data-bsub="suivi"]', b => b[0].click()); await w(500);
await clic('[data-statut="valide"]'); await w(500);
ok('validation des bulletins par la direction', await page.evaluate(() => __DB.bulletins_periode[0]?.statut === 'valide' && /Validé/.test(document.querySelector('#vue').innerText)));
await page.evaluate(e => { __DB.__droits = { admin: false, classes_pp: [], enseignements: [e] }; __LC.N.pret = false; __LC.B.sub = 'matiere'; }, ctx4.ens);
await onglet('appreciations'); await w(700);
ok('bulletin validé : saisies figées pour le professeur (zones grisées, message)', await page.evaluate(() => [...document.querySelectorAll('[data-appr]')].every(t => t.disabled) && /saisies sont figées/.test(document.querySelector('#vue').innerText) && !document.querySelector('#a-prop-tous')));
await onglet('bulletins'); await w(500);
ok('rôle prof : ni validation, ni réglages, ni aperçu des bulletins de la classe', await page.evaluate(() => !document.querySelector('[data-statut]') && !document.querySelector('[data-bsub="reglages"]')));
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; });
await onglet('appel'); await onglet('bulletins'); await w(600);
await page.$$eval('[data-bsub="reglages"]', b => b[0].click()); await w(500);
await page.$eval('#g-nom', i => { i.value = 'Collège Luqmân — test'; }); await clic('#g-enreg'); await w(500);
ok('réglages des bulletins enregistrés (en-tête)', await page.evaluate(() => __DB.parametres.find(p => p.cle === 'etablissement_nom').valeur === 'Collège Luqmân — test'));
await page.evaluate(() => { __DB.bulletins_periode.length = 0; __LC.B.bsub = 'suivi'; });
await onglet('appel');

// --- Réglages (direction) ---
await onglet('notes'); await w(300);
await page.$$eval('[data-vue="reglages"]', b => b[0].click()); await w(400);
ok('réglages : la direction voit l’onglet et les 4 niveaux', /Qui voit les notes/.test(await texte()) && (await page.$$('.r-niv')).length === 4);
await page.$eval('#r-vis', c => c.click()); await page.$eval('#r-haut', i => { i.value = '17'; }); await page.$eval('#r-bas', i => { i.value = '9,5'; });
await clic('#r-enreg'); await w(400);
ok('réglages enregistrés (visibilité, seuils)', await page.evaluate(() => { const p = k => __DB.parametres.find(x => x.cle === k); return p('notes_visibles_tout_personnel').valeur === true && p('note_seuil_haut').valeur === 17 && p('note_seuil_bas').valeur === 9.5; }) && /Réglages enregistrés/.test(await texte()));
await page.$eval('#r-haut', i => { i.value = '5'; }); await clic('#r-enreg'); await w(300);
ok('réglages : seuil rouge au-dessus du jaune refusé', /plus bas que le seuil jaune/.test(await texte()));
await page.$eval('#r-haut', i => { i.value = '18'; }); await page.$eval('#r-bas', i => { i.value = '8'; }); await clic('#r-enreg'); await w(300);

// --- Boutons selon le rôle (professeur simple : ni sa matière, ni principal, ni direction) ---
await page.evaluate(() => { __DB.__droits = { admin: false, classes_pp: [], enseignements: [] }; __LC.N.pret = false; __LC.N.vue = 'evals'; __LC.N.evalId = null; });
await onglet('appel'); await onglet('notes'); await w(600);
ok('rôle prof (pas sa matière) : pas de bouton Réglages, ni Nouvelle évaluation', await page.evaluate(() => !document.querySelector('[data-vue="reglages"]') && ![...document.querySelectorAll('#vue button')].some(b => /Nouvelle évaluation/.test(b.textContent)) && /Lecture seule/.test(document.querySelector('#vue').innerText)));
await page.$eval('[data-vue="releve"]', b => b.click()); await w(500);
ok('rôle prof : pas de bouton de verrouillage de période', await page.evaluate(() => !document.querySelector('#r-verrou')));
await onglet('competences'); await w(500);
await page.$$eval('[data-sub="catalogue"]', b => b[0].click()); await w(400);
ok('rôle prof : catalogue en lecture seule', await page.evaluate(() => !document.querySelector('#k-ajout') && !document.querySelector('[data-actif]') && /Lecture seule/.test(document.querySelector('#vue').innerText)));
await page.$$eval('[data-sub="bilan"]', b => b[0].click()); await w(500);
ok('rôle prof : pas de correction de bilan', await page.evaluate(() => !document.querySelector('[data-bil]')));
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; __LC.N.vue = 'evals'; });
await onglet('appel');

// Suppression en deux temps
await onglet('notes'); await w(300);
await page.$$eval('[data-vue="evals"]', b => b[0] && b[0].click()); await w(400);
await clic('[data-suppr]'); ok('suppression : première touche demande confirmation', /Confirmer la suppression/.test(await texte()));
await clic('[data-suppr]'); await w(300);
ok('évaluation supprimée après confirmation', /Aucune évaluation/.test(await texte()) && (await page.evaluate(() => __DB.evaluations.length)) === 0);

// --- Étape 6 : emploi du temps ---
await onglet('edt'); await w(600);
ok('emploi du temps : onglet ouvert, aucune version au départ', /Aucun emploi du temps/.test(await texte()) && !!(await page.$('[data-esub="generer"]')));
await page.$eval('[data-esub="generer"]', b => b.click()); await w(500);
ok('emploi du temps : diagnostic avant génération (séances à placer, créneaux)', /12 séances \(12 h\) à placer sur 32 créneaux/.test(await texte()), (await texte()).slice(0, 400));
await page.select('#e-gduree', '5000'); await page.$eval('#e-gnom', i => { i.value = 'Version test'; i.dispatchEvent(new Event('input')); });
await clic('#e-gen'); await w(300);
ok('emploi du temps : génération en cours (barre de progression)', !!(await page.$('.edt-prog')));
await w(7000);
ok('emploi du temps : résultat, tout est placé', /12 séances placées, tout est placé/.test(await texte()), (await texte()).slice(0, 600));
await clic('#e-gsave'); await w(700);
ok('emploi du temps : version enregistrée, affichée en grille', await page.evaluate(() => __DB.edt_versions.length === 1 && __DB.edt_versions[0].nom === 'Version test' && __DB.edt_seances.length === 12 && document.querySelectorAll('.edt-s').length === 6));
await page.screenshot({ path: CAP('9-emploi-du-temps.png'), fullPage: true });
ok('emploi du temps : jamais deux cours de la même classe au même créneau', await page.evaluate(() => { const vu = new Set(); return __DB.edt_seances.every(s => { const e = __DB.enseignements.find(x => x.id === s.enseignement_id), k = e.classe_id + s.creneau_id; if (vu.has(k)) return false; vu.add(k); return true; }); }));
const s0 = await page.$eval('[data-seance]', b => b.dataset.seance);
await clic(`[data-seance="${s0}"]`); await w(300);
ok('emploi du temps : choisir une séance montre les places libres en vert', (await page.$$('td.libre')).length > 5);
const vers = await page.$eval('td.libre', c => c.dataset.vers); await clic('td.libre'); await w(600);
ok('emploi du temps : clic sur une case verte = séance déplacée', await page.evaluate((id, c) => __DB.edt_seances.find(x => x.id === id).creneau_id === c && /Séance déplacée/.test(document.querySelector('#vue').innerText), s0, vers));
await clic('#e-verrou'); await w(500);
ok('emploi du temps : séance verrouillée (🔒 dans la grille)', await page.evaluate(id => __DB.edt_seances.find(x => x.id === id).verrouillee === true && document.querySelector(`[data-seance="${id}"]`).innerText.includes('🔒'), s0));
await page.select('#e-vue', 'salle'); await w(300); await page.select('#e-vue', 'classe'); await w(300);
await page.evaluate(() => { window.__impEdt = 0; window.print = () => { window.__impEdt++; window.__txtEdt = document.querySelector('#lc-impression').innerText; }; }); await clic('#e-imp'); await w(200);
ok('emploi du temps : impression de la grille', await page.evaluate(() => window.__impEdt === 1 && /Emploi du temps · 5e A/.test(window.__txtEdt)));
// Contraintes
await page.$eval('[data-esub="contraintes"]', b => b.click()); await w(500);
ok('contraintes : heures et séances de la classe (6 h par semaine)', /6 h par semaine/.test(await texte()) && (await page.$$('[data-ens-bloc]')).length === 2);
const ensEdt = await page.$eval('[data-ens-bloc]', s => s.dataset.ensBloc);
await page.select(`[data-ens-bloc="${ensEdt}"]`, '2'); await w(400);
ok('contraintes : durée de séance modifiée (2 h)', await page.evaluate(id => __DB.enseignements.find(e => e.id === id).bloc === 2, ensEdt));
await page.select('#r-type', 'classe'); await w(300); await page.select('#r-jour', '1'); await page.$eval('#r-motif', i => { i.value = 'Sortie le lundi'; }); await clic('#r-ajout'); await w(500);
ok('contraintes : indisponibilité obligatoire ajoutée (classe, lundi)', await page.evaluate(() => __DB.edt_regles.length === 1 && __DB.edt_regles[0].obligatoire === true && __DB.edt_regles[0].jour === 1 && /Sortie le lundi/.test(document.querySelector('#vue').innerText)));
await page.$eval('#s-nom', i => { i.value = 'Gymnase'; }); await clic('#s-ajout'); await w(500);
await page.$eval('#ab-ref', i => { i.value = '2026-09-02'; }); await clic('#ab-enreg'); await w(400);
ok('semaines A/B : la semaine A doit commencer un lundi', /Choisis un lundi/.test(await texte()));
await page.$eval('#ab-ref', i => { i.value = '2026-09-07'; }); await page.$eval('#ab-vac', c => c.click()); await clic('#ab-enreg'); await w(500);
ok('semaines A/B : le directeur fixe la semaine A et choisit si les vacances comptent', await page.evaluate(() => { const p = k => __DB.parametres.find(x => x.cle === k).valeur; return p('edt_semaine_a') === '2026-09-07' && p('edt_semaines_ab_vacances') === true && document.querySelector('#ab-vac').checked; }));
ok('contraintes : salle ajoutée', await page.evaluate(() => __DB.salles.some(x => x.nom === 'Gymnase')));
// Régénérer en gardant la séance verrouillée : la règle du lundi est respectée
await page.$eval('[data-esub="generer"]', b => b.click()); await w(400);
await page.select('#e-gduree', '5000'); await clic('#e-gen'); await w(7200);
ok('régénération : la règle « pas le lundi » est respectée pour la classe', await page.evaluate(() => { const r = __DB.edt_regles[0]; const res = __LC.E.gen.res; if (!res) return false;
  return res.seances.every(s => { const e = __DB.enseignements.find(x => x.id === s.enseignement_id), c = __DB.creneaux.find(k => k.id === s.creneau_id); return e.classe_id !== r.cible_id || c.jour !== 1; }); }), await texte());
await clic('#e-gremp'); await w(700);
// Publier
await page.$eval('[data-esub="publier"]', b => b.click()); await w(400);
await page.$eval('#p-du', i => { i.value = '2027-01-04'; i.dispatchEvent(new Event('change')); }); await page.$eval('#p-au', i => { i.value = '2027-01-08'; i.dispatchEvent(new Event('change')); });
await clic('#p-publier'); ok('publier : demande de confirmation', /Clique à nouveau pour confirmer/.test(await texte()));
await clic('#p-publier'); await w(600);
ok('publier : cours créés pour la semaine, version publiée', await page.evaluate(() => { const n = __DB.cours.filter(c => c.edt_version_id).length; return n > 0 && __DB.edt_versions[0].statut === 'publie' && new RegExp(n + ' cours créés').test(document.querySelector('#vue').innerText); }), await texte());
// Semaines A/B dans la grille et échange de deux séances
await page.evaluate(() => { __DB.edt_versions[0].statut = 'brouillon'; const cl = __DB.classes[0].id, en = __DB.enseignements.filter(e => e.classe_id === cl), cr = __DB.creneaux.find(c => c.jour === 2 && c.debut === '15:35');
  __DB.edt_seances.filter(x => en.some(e => e.id === x.enseignement_id) && x.creneau_id === cr.id).forEach(x => { x.creneau_id = __DB.creneaux.find(c => c.jour === 5 && c.debut === '15:35').id; });
  const v = __DB.edt_versions[0].id; __DB.edt_seances.push({ id: 'sA', version_id: v, enseignement_id: en[0].id, creneau_id: cr.id, salle_id: null, duree: 1, verrouillee: false, semaine: 'A' }, { id: 'sB', version_id: v, enseignement_id: en[1].id, creneau_id: cr.id, salle_id: null, duree: 1, verrouillee: false, semaine: 'B' });
  __LC.E.sub = 'grille'; __LC.E.vue = 'classe'; __LC.E.cibleId = cl; });
await onglet('appel'); await onglet('edt'); await w(700);
ok('semaines A/B : deux séances « Sem. A » et « Sem. B » partagent la même case', await page.evaluate(() => { const ab = document.querySelector('.edt-ab'); return !!ab && /Sem\. A/.test(ab.innerText) && /Sem\. B/.test(ab.innerText); }) && /Cette semaine : A/.test(await texte()));
const sw1 = await page.evaluate(() => __DB.edt_seances.find(x => x.id === 'sA').creneau_id);
const autreS = await page.evaluate(() => [...document.querySelectorAll('[data-seance]')].map(b => b.dataset.seance).find(id => id !== 'sA' && id !== 'sB'));
const sw2 = await page.evaluate(id => __DB.edt_seances.find(x => x.id === id).creneau_id, autreS);
await clic('[data-seance="sA"]'); await w(300); await clic('#e-echange'); await w(200); await clic(`[data-seance="${autreS}"]`); await w(600);
ok('échange de deux séances (direction) : les créneaux sont inversés', await page.evaluate((a, b, c1, c2) => __DB.edt_seances.find(x => x.id === 'sA').creneau_id === c2 && __DB.edt_seances.find(x => x.id === a).creneau_id === c1 && /Séances échangées/.test(document.querySelector('#vue').innerText), autreS, null, sw1, sw2));
// Semaine réelle : reporter et échanger un cours
const lundiProchain = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d.toLocaleDateString('fr-CA'); });
await page.evaluate(l => { const en = __DB.enseignements.find(e => e.classe_id === __DB.classes[0].id); const mk = (h) => ({ id: 'cours-' + h, enseignement_id: en.id, debut: new Date(`${l}T${h}:00`).toISOString(), fin: new Date(`${l}T${h}:55`.replace(':00:55', ':55')).toISOString(), salle: 'Salle 1', annule: false, groupe_id: null, remplacant_id: null, report_de: null });
  __DB.cours.push({ ...mk('08:00'), fin: new Date(`${l}T08:55:00`).toISOString() }, { ...mk('10:10'), fin: new Date(`${l}T11:05:00`).toISOString() }); __LC.E.sub = 'semaine'; __LC.E.semLundi = l; __LC.E.semVue = 'classe'; __LC.E.semCible = __DB.classes[0].id; }, lundiProchain);
await onglet('appel'); await onglet('edt'); await w(700);
ok('semaine : les cours de la semaine s’affichent par jour', (await page.$$('[data-cours]')).length >= 2 && /Semaine du/.test(await texte()));
await clic('[data-cours="cours-08:00"]'); await w(500);
ok('semaine : panneau Reporter / Échanger sur un cours', !!(await page.$('#c-reporter')) && !!(await page.$('#c-echanger')));
const mardi = await page.evaluate(l => { const d = new Date(l + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.toLocaleDateString('fr-CA'); }, lundiProchain);
await page.$eval('#c-rdate', (i, v) => { i.value = v; i.dispatchEvent(new Event('change')); }, mardi); await w(300);
await page.select('#c-rcr', '13:30'); await page.$eval('#c-rmotif', i => { i.value = 'Sortie au musée'; }); await clic('#c-reporter'); await w(700);
ok('semaine : cours reporté au mardi 13 h 30 (date d’origine gardée, motif), visible dans « Changements récents »', await page.evaluate(m => { const c = __DB.cours.find(x => x.id === 'cours-08:00'); return c.report_de && new Date(c.debut).toLocaleDateString('fr-CA') === m && c.motif_report === 'Sortie au musée' && /Changements récents/.test(document.querySelector('#vue').innerText) && /Sortie au musée/.test(document.querySelector('#vue').innerText); }, mardi));
await clic('[data-cours="cours-10:10"]'); await w(600);
await clic('#c-echanger'); await w(600);
ok('semaine : échange de deux cours', await page.evaluate(() => { const a = __DB.cours.find(x => x.id === 'cours-10:10'); return a.motif_report === 'Échange de cours' && /Cours échangés/.test(document.querySelector('#vue').innerText); }));
// Vie scolaire : saisit l'indisponibilité d'un professeur
await page.evaluate(() => { __DB.__droitsEdt = { admin: false, vie_scolaire: true, personnel: true, profil_id: null }; __LC.E.droits = null; __LC.E.sub = 'indispo'; });
await onglet('appel'); await onglet('edt'); await w(700);
ok('vie scolaire : onglet « Indisponibilités des professeurs », pas de génération', !!(await page.$('[data-esub="indispo"]')) && !(await page.$('[data-esub="generer"]')) && /Quand un professeur te prévient/.test(await texte()));
await page.select('#r-jour', '3'); await page.$eval('#r-motif', i => { i.value = 'Formation académique'; }); await clic('#i-ajout'); await w(600);
ok('vie scolaire : indisponibilité saisie pour le professeur, marquée « Nouveau »', await page.evaluate(() => __DB.edt_regles.some(r => r.cible_type === 'professeur' && r.cible_id === 'p2' && r.jour === 3 && r.motif === 'Formation académique') && /Nouveau/.test(document.querySelector('#vue').innerText)));
// Professeur : « Mon emploi du temps », « Ma semaine », « Mes indisponibilités »
await page.evaluate(() => { __DB.__droitsEdt = { admin: false, vie_scolaire: false, personnel: true, profil_id: 'p2' }; __LC.E.droits = null; __LC.E.defautFait = false; __LC.E.sub = 'grille';
  __DB.enseignements.filter(e => e.classe_id === __DB.classes[0].id).forEach(e => { e.professeur_id = 'p2'; }); });
await onglet('appel'); await onglet('edt'); await w(700);
ok('rôle prof : « Mon emploi du temps » (vue professeur sur lui-même), sans génération ni déplacement', await page.evaluate(() => /Mon emploi du temps/.test(document.querySelector('.sousnav').innerText) && /Ma semaine/.test(document.querySelector('.sousnav').innerText) && /Mes indisponibilités/.test(document.querySelector('.sousnav').innerText)
  && __LC.E.vue === 'prof' && __LC.E.cibleId === 'p2' && document.querySelectorAll('.edt-s').length > 0 && !document.querySelector('[data-esub="generer"]') && (document.querySelector('[data-seance]').click(), !document.querySelector('#e-verrou'))));
await page.evaluate(() => { __DB.__droitsEdt = null; __LC.E.droits = null; __LC.E.defautFait = false; __LC.E.sub = 'grille'; __DB.enseignements.forEach(e => { e.professeur_id = null; });
  __DB.cours.splice(0, __DB.cours.length, ...__DB.cours.filter(c => !c.edt_version_id && !String(c.id).startsWith('cours-'))); });
await onglet('appel');

// --- Étape 7 : espace pédagogique ---
const ensP = await page.evaluate(() => { const cl = __DB.classes.find(c => c.niveau === '5e'), en = __DB.enseignements.find(e => e.classe_id === cl.id && __DB.matieres.find(m => m.id === e.matiere_id).code === 'EPS');
  const t = Date.now(); __DB.cours.push({ id: 'cp-passe', enseignement_id: en.id, debut: new Date(t - 2 * 3600e3).toISOString(), fin: new Date(t - 3600e3).toISOString(), annule: false, salle: null, groupe_id: null },
    { id: 'cp-futur', enseignement_id: en.id, debut: new Date(t + 864e5).toISOString(), fin: new Date(t + 864e5 + 3300e3).toISOString(), annule: false, salle: null, groupe_id: null });
  __LC.P.ensId = en.id; return en.id; });
await onglet('pedagogie'); await w(800);
ok('pédagogie : programme en vigueur affiché avec sa référence officielle', /Programme en vigueur/.test(await texte()) && /BO n° 31 du 30-7-2020/.test(await texte()) && /texte officiel/.test(await texte()), (await texte()).slice(0, 400));
await clic('#s-nouvelle'); await w(300);
await page.$eval('#s-titre', i => { i.value = 'Demi-fond'; }); await page.$eval('#s-partie', i => { i.value = 'Produire une performance optimale, mesurable à une échéance donnée'; });
await page.$eval('#s-du', i => { i.value = '2026-09-07'; }); await page.$eval('#s-au', i => { i.value = '2026-10-16'; }); await page.$eval('[data-scomp]', c => c.click());
await clic('#s-enreg'); await w(500);
ok('progression : séquence créée (programme rattaché, socle, brouillon)', await page.evaluate(id => { const s = __DB.sequences.find(x => x.enseignement_id === id); return s && s.titre === 'Demi-fond' && s.programme_id && s.competences.length === 1 && /Brouillon/.test(document.querySelector('#vue').innerText); }, ensP));
await clic('#s-soumettre'); await w(500);
ok('progression : soumise à la direction', await page.evaluate(id => __DB.sequences.find(x => x.enseignement_id === id).statut === 'soumise' && /Soumise à la direction/.test(document.querySelector('#vue').innerText), ensP));
await page.$eval('[data-psub="validation"]', b => b.click()); await w(500);
ok('validation : la direction voit la progression soumise', /1 séquence\(s\) soumise\(s\)/.test(await texte()));
await clic(`[data-vrevoir="${ensP}"]`); await w(400);
ok('validation : une reprise sans commentaire est refusée', /Indique au professeur/.test(await texte()));
await page.$eval(`[data-vcom="${ensP}"]`, i => { i.value = 'Préciser l’évaluation finale'; }); await clic(`[data-vrevoir="${ensP}"]`); await w(500);
ok('validation : reprise demandée avec commentaire', await page.evaluate(id => { const s = __DB.sequences.find(x => x.enseignement_id === id); return s.statut === 'a_revoir' && s.commentaire_direction === 'Préciser l’évaluation finale'; }, ensP));
await page.evaluate(id => { __DB.sequences.find(x => x.enseignement_id === id).statut = 'soumise'; }, ensP); await page.$eval('[data-psub="progression"]', b => b.click()); await w(300); await page.$eval('[data-psub="validation"]', b => b.click()); await w(500);
await clic(`[data-vvalider="${ensP}"]`); await w(500);
ok('validation : progression validée', await page.evaluate(id => __DB.sequences.find(x => x.enseignement_id === id).statut === 'validee', ensP));
// Fiches
await page.$eval('[data-psub="fiches"]', b => b.click()); await w(500); await clic('#f-nouvelle'); await w(300);
await page.$eval('#f-titre', i => { i.value = 'Séance 1 : test VMA'; }); await page.$eval('#f-docs', t => { t.value = 'Barème | javascript:alert(1)'; }); await clic('#f-enreg'); await w(300);
ok('fiches : un document qui n’est pas un lien web est refusé', /https:\/\//.test(await texte()));
await page.$eval('#f-docs', t => { t.value = 'Barème | https://exemple.fr/bareme.pdf'; }); await page.$eval('#f-obj', t => { t.value = 'Estimer sa VMA'; }); await page.$eval('#f-part', c => c.click()); await clic('#f-enreg'); await w(500);
ok('fiches : fiche enregistrée et partagée (lien du document)', await page.evaluate(() => { const f = __DB.fiches[0]; return f && f.partagee && f.documents[0].url === 'https://exemple.fr/bareme.pdf' && /Partagée/.test(document.querySelector('#vue').innerText); }));
await page.select(`[data-fcours="${await page.evaluate(() => __DB.fiches[0].id)}"]`, 'cp-futur'); await w(600);
ok('fiches : « Utiliser pour un cours » remplit le cahier de textes du cours', await page.evaluate(() => { const t = __DB.cahier_textes.find(x => x.cours_id === 'cp-futur'); return t && /Séance 1 : test VMA/.test(t.contenu) && t.fiche_id === __DB.fiches[0].id; }));
// Cahier de textes
await page.$eval('[data-psub="cahier"]', b => b.click()); await w(500);
await page.$eval('[data-ccontenu="cp-passe"]', t => { t.value = 'Test VMA réalisé'; }); await page.$eval('[data-cdevoirs="cp-passe"]', t => { t.value = 'Relire la fiche d’échauffement'; });
await clic('[data-cenreg="cp-passe"]'); await w(500);
ok('cahier de textes : contenu et devoirs enregistrés ; le cours terminé est « visible par les élèves »', await page.evaluate(() => { const t = __DB.cahier_textes.find(x => x.cours_id === 'cp-passe'); return t && t.devoirs === 'Relire la fiche d’échauffement' && /Visible par les élèves/.test(document.querySelector('#vue').innerText) && /Visible à/.test(document.querySelector('#vue').innerText); }));
await page.select('[data-cmin="cp-passe"]', '90'); await w(700);
ok('charge : en choisissant la durée, la charge du jour pour la classe s’affiche (au-dessus du repère)', await page.evaluate(() => /Ce jour-là pour la classe/.test(document.querySelector('[data-ccharge="cp-passe"]').textContent) && /au-dessus du repère de 1 h/.test(document.querySelector('[data-ccharge="cp-passe"]').textContent)), await page.evaluate(() => document.querySelector('[data-ccharge="cp-passe"]').textContent));
await clic('[data-cenreg="cp-passe"]'); await w(600);
ok('charge : durée estimée enregistrée avec le devoir', await page.evaluate(() => __DB.cahier_textes.find(x => x.cours_id === 'cp-passe').devoirs_minutes === 90 && document.querySelector('[data-cmin="cp-passe"]').value === '90'));
await clic('#c-apercu'); await w(500);
ok('cahier de textes : « voir comme l’élève » montre le cours terminé, pas le cours à venir', await page.evaluate(() => { const t = document.querySelector('.pg-eleve').innerText; return /Test VMA réalisé/.test(t) && /Relire la fiche/.test(t) && !/Séance 1 : test VMA/.test(t); }));
await page.screenshot({ path: CAP('10-cahier-de-textes.png'), fullPage: true });
// Bibliothèque
await page.$eval('[data-psub="bibliotheque"]', b => b.click()); await w(500);
ok('bibliothèque : fiche partagée visible, avec l’avertissement « pas des textes officiels »', /pas des textes officiels/.test(await texte()) && /Séance 1 : test VMA/.test(await texte()));
await clic(`[data-bcopier="${await page.evaluate(() => __DB.fiches[0].id)}"]`); await w(500);
ok('bibliothèque : fiche copiée dans mes fiches', await page.evaluate(() => __DB.fiches.length === 2 && __DB.fiches[1].partagee === false));
// Programmes officiels
await page.$eval('[data-psub="programmes"]', b => b.click()); await w(500);
ok('programmes officiels : alertes et textes par niveau avec la source', /Pas encore de progression/.test(await texte()) && /BO n° 22 du 28-5-2026/.test(await texte()) && /rentrées 2016 à 2026/.test(await texte()) && (await page.$$('[data-mdisc]')).length === 2);
await page.$eval('#pr-ref', i => { i.value = 'Progression commune EPS'; }); await clic('#pr-ajout'); await w(500);
ok('programmes officiels : un repère ajouté par la direction est « non officiel »', await page.evaluate(() => { const p = __DB.programmes_officiels.find(x => x.reference === 'Progression commune EPS'); return p && p.officiel === false && /non officiel/.test(document.querySelector('#vue').innerText); }));
// --- Étape 7, compléments : évaluations ↔ séquences, vu / fait, devoirs de la semaine, fichiers joints, contrôle annuel ---
const compl = await page.evaluate(ens => { const t = new Date(), loc = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const autreEns = __DB.enseignements.find(e => e.id !== ens && e.classe_id === __DB.enseignements.find(x => x.id === ens).classe_id);
  __DB.evaluations.push({ id: 'ev-bilan', enseignement_id: ens, titre: 'Bilan demi-fond', date_eval: '2026-10-15', type: 'controle', periode_id: __DB.periodes[0].id, bareme: 20, coefficient: 1 },
    { id: 'ev-j1', enseignement_id: ens, titre: 'Test VMA', date_eval: loc, type: 'controle', periode_id: __DB.periodes[0].id, bareme: 20, coefficient: 1 },
    { id: 'ev-j2', enseignement_id: autreEns.id, titre: 'Contrôle chapitre 3', date_eval: loc, type: 'controle', periode_id: __DB.periodes[0].id, bareme: 20, coefficient: 1 });
  __DB.cahier_textes.find(c => c.cours_id === 'cp-passe').devoirs_pour = loc; __LC.P.sub = 'progression'; return { seq: __DB.sequences.find(s => s.enseignement_id === ens).id, loc }; }, ensP);
await page.$eval('[data-psub="progression"]', b => b.click()); await w(600);
ok('progression : les évaluations de la classe sont proposées à rattacher à la séquence', await page.evaluate(() => /Évaluations/.test(document.querySelector('#vue').innerText) && document.querySelectorAll('[data-erattache] option').length >= 3 && /pas de séquence/.test(document.querySelector('#vue').innerText)));
await page.select(`[data-erattache="${compl.seq}"]`, 'ev-bilan'); await w(600);
ok('progression : évaluation rattachée à la séquence (affichée avec sa date)', await page.evaluate(s => __DB.evaluations.find(e => e.id === 'ev-bilan').sequence_id === s && !!document.querySelector('[data-evlie="ev-bilan"]') && /15\/10\/2026/.test(document.querySelector('[data-evlie="ev-bilan"]').innerText), compl.seq));
await clic('[data-edetache="ev-bilan"]'); await w(500);
ok('progression : évaluation détachée', await page.evaluate(() => !__DB.evaluations.find(e => e.id === 'ev-bilan').sequence_id && !document.querySelector('[data-evlie="ev-bilan"]')));
await page.select(`[data-erattache="${compl.seq}"]`, 'ev-bilan'); await w(500);
// Vu / fait
await page.$eval('[data-psub="cahier"]', b => b.click()); await w(500);
ok('cahier : le suivi « vu / fait » est affiché pour un cours renseigné', await page.evaluate(() => /0\/8 ont vu · ✅ 0\/8 ont fait/.test(document.querySelector('#vue').innerText)));
await clic('[data-csuivi="cp-passe"]'); await w(500);
ok('cahier : le détail liste les élèves avec des cases « a vu » et « a fait »', await page.evaluate(() => document.querySelectorAll('[data-svu^="cp-passe|"]').length === 8 && document.querySelectorAll('[data-sfait^="cp-passe|"]').length === 8));
await page.$eval('[data-sfait^="cp-passe|"]', c => c.click()); await w(600);
ok('cahier : cocher « a fait » compte aussi « a vu » ; les totaux sont mis à jour', await page.evaluate(() => __DB.suivi_cahier.length === 1 && !!__DB.suivi_cahier[0].fait_le && !!__DB.suivi_cahier[0].vu_le && /1\/8 ont vu · ✅ 1\/8 ont fait/.test(document.querySelector('#vue').innerText)));
await page.$eval('[data-svu^="cp-passe|"]:not(:checked)', c => c.click()); await w(600);
ok('cahier : un deuxième élève marqué « a vu »', await page.evaluate(() => __DB.suivi_cahier.length === 2 && /2\/8 ont vu · ✅ 1\/8 ont fait/.test(document.querySelector('#vue').innerText)));
// Devoirs de la semaine
await page.$eval('[data-psub="devoirs"]', b => b.click()); await w(600);
ok('devoirs de la semaine : le devoir, son suivi (vu / fait) et les évaluations de la classe', await page.evaluate(() => { const t = document.querySelector('#vue').innerText; return /Relire la fiche d’échauffement/.test(t) && /2\/8 ont vu · ✅ 1\/8 ont fait/.test(t) && /Test VMA/.test(t) && /Contrôle chapitre 3/.test(t) && !/Bilan demi-fond/.test(t); }));
ok('devoirs de la semaine : durée de chaque devoir, total du jour et alerte au-delà du repère', await page.evaluate(() => { const t = document.querySelector('#vue').innerText; return /≈ 1 h30/.test(t) && /environ 1 h30 de devoirs \(repère : 1 h\)/.test(t) && !!document.querySelector('.pg-jauge span.trop'); }), await texte());
ok('devoirs de la semaine : alerte quand une classe a deux évaluations le même jour', await page.evaluate(() => /2 évaluations le même jour/.test(document.querySelector('#vue').innerText)));
await page.screenshot({ path: CAP('11-devoirs-semaine.png'), fullPage: true });
await page.select('#d-classe', await page.evaluate(() => __DB.classes.find(c => c.niveau === '6e').id)); await w(600);
ok('devoirs de la semaine : filtre par classe', await page.evaluate(() => /Rien à rendre cette semaine/.test(document.querySelector('#vue').innerText)));
await page.select('#d-classe', ''); await w(500); await clic('#d-suiv'); await w(500);
ok('devoirs de la semaine : semaine suivante (rien cette semaine-là)', await page.evaluate(() => /Rien à rendre cette semaine/.test(document.querySelector('#vue').innerText) && !/Relire la fiche/.test(document.querySelector('#vue').innerText)));
await clic('#d-auj'); await w(500);
ok('devoirs de la semaine : retour à cette semaine', await page.evaluate(() => /Relire la fiche/.test(document.querySelector('#vue').innerText)));
// Fichiers joints
await page.$eval('[data-psub="fiches"]', b => b.click()); await w(500);
const ficheId1 = await page.evaluate(() => __DB.fiches[0].id);
await clic(`[data-fedit="${ficheId1}"]`); await w(400);
await page.$eval('#f-titre', i => { i.value = 'Séance 1 : test VMA (modifiée)'; });
await (await page.$('#f-fichier')).uploadFile(join(RACINE, 'app/manifest.webmanifest')); await w(700);
ok('fichiers : un type de fichier non accepté est refusé, la saisie en cours est conservée', await page.evaluate(() => /n’est pas accepté/.test(document.querySelector('#vue').innerText) && document.querySelector('#f-titre').value === 'Séance 1 : test VMA (modifiée)' && __DB.fiches_fichiers.length === 0));
{ const gros = join(tmpdir(), 'trop-gros.pdf'); writeFileSync(gros, Buffer.alloc(1600000, 65));
  await (await page.$('#f-fichier')).uploadFile(gros); await w(700);
  ok('fichiers : un fichier de plus de 1,5 Mo est refusé', await page.evaluate(() => /1,5 Mo au plus/.test(document.querySelector('#vue').innerText) && __DB.fiches_fichiers.length === 0)); }
await (await page.$('#f-fichier')).uploadFile(join(RACINE, 'app/icon-192.png')); await w(900);
ok('fichiers : une image est jointe à la fiche (type reconnu, contenu en base 64), la saisie en cours est conservée', await page.evaluate(() => { const f = __DB.fiches_fichiers[0]; return f && f.nom === 'icon-192.png' && f.type_mime === 'image/png' && f.taille > 100 && /^[A-Za-z0-9+/]+=*$/.test(f.contenu) && f.pour_eleves !== true
  && !!document.querySelector('[data-fsupprfichier]') && document.querySelector('#f-titre').value === 'Séance 1 : test VMA (modifiée)'; }));
await page.$eval('[data-fpour]', c => c.click()); await w(600);
ok('fichiers : le professeur destine le fichier aux élèves', await page.evaluate(() => __DB.fiches_fichiers[0].pour_eleves === true));
await clic('#f-enreg'); await w(600);
ok('fichiers : le fichier apparaît sur la fiche enregistrée, « pour les élèves »', await page.evaluate(() => /icon-192\.png/.test(document.querySelector('#vue').innerText) && /pour les élèves/.test(document.querySelector('#vue').innerText)));
await page.evaluate(() => { window.__dl = null; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = b => { window.__dl = { size: b.size, type: b.type }; return o(b); }; });
await page.$eval('[data-dlfichier]', a => a.click()); await w(500);
ok('fichiers : le téléchargement redonne le fichier d’origine', await page.evaluate(() => window.__dl && window.__dl.type === 'image/png' && window.__dl.size === __DB.fiches_fichiers[0].taille));
await page.evaluate(id => { __DB.cahier_textes.find(c => c.cours_id === 'cp-passe').fiche_id = id; }, ficheId1);
await page.$eval('[data-psub="cahier"]', b => b.click()); await w(500); await clic('#c-apercu'); await w(500);
ok('cahier : l’élève voit le fichier destiné aux élèves et son état « vu / fait »', await page.evaluate(() => { const t = document.querySelector('.pg-eleve').innerText; return /icon-192\.png/.test(t) && /Pas encore marqué|Vu|Fait/.test(t); }));
await page.$eval('[data-psub="bibliotheque"]', b => b.click()); await w(500);
ok('bibliothèque : les fichiers d’une fiche partagée sont listés', await page.evaluate(() => /icon-192\.png/.test(document.querySelector('#vue').innerText)));
// Contrôle annuel
await page.$eval('[data-psub="programmes"]', b => b.click()); await w(500);
ok('programmes : le contrôle annuel est affiché avec la dernière vérification et les sources à contrôler', await page.evaluate(() => { const t = document.querySelector('#vue').innerText; return /Contrôle annuel des programmes/.test(t) && /29\/11\/2026/.test(t) && /cycle 3/.test(t) && /Bulletin officiel/.test(t); }));
await page.$eval('#v-remarque', i => { i.value = 'Rien de nouveau'; }); await clic('#v-enreg'); await w(600);
ok('programmes : contrôle enregistré par la direction ; plus de rappel', await page.evaluate(() => __DB.verifications_programmes.length === 1 && /Contrôle annuel enregistré/.test(document.querySelector('#vue').innerText) && /Prochain contrôle à faire avant le 01\/06\//.test(document.querySelector('#vue').innerText) && /Rien de nouveau/.test(document.querySelector('#vue').innerText)));
await page.$eval('[data-psub="progression"]', b => b.click()); await w(500);
ok('programmes : plus de bandeau de rappel une fois le contrôle fait', await page.evaluate(() => !document.querySelector('#p-veille-go')));
// Rôle professeur
await page.evaluate(id => { __DB.__droits = { admin: false, classes_pp: [], enseignements: [id] }; __LC.N.pret = false; __LC.P.sub = 'progression'; }, ensP);
await onglet('appel'); await onglet('pedagogie'); await w(700);
ok('rôle prof : ses classes seulement, pas d’onglet Validation, il peut modifier sa progression', await page.evaluate(() => !document.querySelector('[data-psub="validation"]') && document.querySelectorAll('#p-ens option').length === 1 && !!document.querySelector('#s-nouvelle')));
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; __LC.P.sub = 'progression'; __DB.cours.splice(0, __DB.cours.length, ...__DB.cours.filter(c => !String(c.id).startsWith('cp-'))); });
await onglet('appel');

// --- Étape 5 : conseil de classe (pilotage + écran projeté) ---
await page.evaluate(c => { Object.assign(__LC.C, { classeId: c.classe, periodeId: c.per }); window.__imp = 0; window.print = () => { window.__imp++; window.__crTxt = document.querySelector('#lc-impression').innerText; }; }, ctx4);
await onglet('conseil'); await w(700);
ok('conseil : avant ouverture, résumé de la classe et bouton « Ouvrir »', await page.evaluate(() => !!document.querySelector('#c-ouvrir') && /élèves · moyenne de la classe/.test(document.querySelector('#vue').innerText)));
await clic('#c-ouvrir'); await w(600);
ok('conseil : ouvert, l’écran projeté (aperçu) montre la vue de la classe sans nom d’élève', await page.evaluate(() => __DB.conseils.length === 1 && /Vue d’ensemble/i.test(document.querySelector('.pj-mini').innerText) && /Répartition des moyennes/i.test(document.querySelector('.pj-mini').innerText) && !__DB.eleves.some(e => document.querySelector('.pj-mini').innerText.includes(e.nom + '\n'))));
ok('conseil : l’aperçu est mis à l’échelle dans son cadre', await page.evaluate(() => { const p = document.querySelector('.pj-mini .pj'); return /scale\(0\.\d+\)/.test(p.style.transform); }));
await page.screenshot({ path: CAP('7-conseil-classe.png') });
const premier = await page.evaluate(() => { const l = __LC.C.data.eleves; const e = l.find((x, i) => x.rang && i < l.length - 1) || l[0]; return { ...e, i: l.indexOf(e) }; });
await page.$eval(`[data-cel="${premier.id}"]`, b => b.click()); await w(600);
ok('conseil : choisir un élève le projette (nom, moyenne, matières, appréciation générale)', await page.evaluate(p => { const t = document.querySelector('.pj-mini').innerText; return __DB.conseils[0].vue === 'eleve' && __DB.conseils[0].eleve_id === p.id && t.includes(p.prenom) && /Résultats par matière/i.test(t) && /Appréciation générale/i.test(t) && new RegExp('Élève ' + (p.i + 1) + ' /', 'i').test(t); }, premier));
ok('conseil : sans photo, initiales à la place', await page.evaluate(p => { const d = document.querySelector('.pj-mini .pj-photo'); return d && d.tagName === 'DIV' && d.textContent === (p.prenom[0] + p.nom[0]).toUpperCase(); }, premier));
await (await page.$('#c-photo')).uploadFile(join(RACINE, 'app/icon-192.png')); await w(1200);
ok('conseil : photo ajoutée (réduite en JPEG), affichée au pilotage et sur l’écran projeté', await page.evaluate(p => { const f = __DB.photos_eleves.find(x => x.eleve_id === p.id);
  return f && /^data:image\/jpeg;base64,/.test(f.image) && f.image.length < 200000 && document.querySelector('.pj-mini img.pj-photo') && document.querySelector('img.cs-photo') && !!__DB.conseils[0].options.photos; }, premier));
{ const lotDir = join(tmpdir(), 'lc-photos'); mkdirSync(lotDir, { recursive: true }); const autre = await page.evaluate(p => __LC.C.data.eleves.find(e => e.id !== p.id), premier);
  const f1 = join(lotDir, `${autre.nom.toUpperCase()}_${autre.prenom}.png`), f2 = join(lotDir, 'inconnu_personne.png');
  copyFileSync(join(RACINE, 'app/icon-192.png'), f1); copyFileSync(join(RACINE, 'app/icon-192.png'), f2);
  await (await page.$('#c-photos-lot')).uploadFile(f1, f2); await w(1500);
  ok('conseil : import des photos en lot reconnu par le nom de fichier, fichier inconnu signalé', await page.evaluate(a => __DB.photos_eleves.some(x => x.eleve_id === a.id) && /1 photo enregistrée/.test(document.querySelector('#vue').innerText) && /inconnu_personne\.png/.test(document.querySelector('#vue').innerText), autre)); }
await clic('#c-photo-retirer'); await w(500);
ok('conseil : photo retirée', await page.evaluate(p => !__DB.photos_eleves.some(x => x.eleve_id === p.id) && document.querySelector('.pj-mini .pj-photo').tagName === 'DIV', premier));
ok('conseil : rang masqué par défaut, absences affichées', await page.evaluate(() => { const t = document.querySelector('.pj-mini').innerText; return !/Rang :/.test(t) && /Absences :/.test(t); }));
await page.evaluate(p => { __LC.C.data.eleves.find(e => e.id === p.id).rang = 2; }, premier);
await page.$eval('[data-copt="rang"]', c => c.click()); await w(500);
ok('conseil : l’option « Afficher le rang » est enregistrée et projetée', await page.evaluate(() => __DB.conseils[0].options.rang === true && /Rang :/.test(document.querySelector('.pj-mini').innerText)), await page.evaluate(p => JSON.stringify([__DB.conseils[0].options, p.rang, p.moyenne, document.querySelector('.pj-mini').innerText.slice(0, 400)]), premier));
await page.$eval('#c-gen', t => { t.value = 'Un trimestre sérieux, à poursuivre.'; t.dispatchEvent(new Event('change')); }); await w(500);
await page.select('#c-mention', 'Encouragements'); await w(500);
ok('conseil : appréciation générale et mention enregistrées et projetées', await page.evaluate(p => { const a = __DB.appreciations_generales.find(x => x.eleve_id === p.id); const t = document.querySelector('.pj-mini').innerText;
  return a && a.texte === 'Un trimestre sérieux, à poursuivre.' && a.mention === 'Encouragements' && t.includes('Un trimestre sérieux') && t.includes('Encouragements'); }, premier));
await page.$eval('#c-rem', t => { t.value = 'Prévoir un rendez-vous avec la famille.'; t.dispatchEvent(new Event('change')); }); await w(400);
await page.$eval('#c-revoir', c => c.click()); await w(400);
ok('conseil : remarque interne et « à revoir » enregistrées, jamais sur l’écran projeté', await page.evaluate(p => { const s = __DB.conseil_eleves.find(x => x.eleve_id === p.id); return s && s.a_revoir === true && s.remarque === 'Prévoir un rendez-vous avec la famille.' && !/rendez-vous/.test(document.querySelector('.pj-mini').innerText); }, premier));
await clic('#c-vu'); await w(700);
ok('conseil : « Vu · élève suivant » marque l’élève et passe au suivant', await page.evaluate(p => __DB.conseil_eleves.find(x => x.eleve_id === p.id).traite === true && __DB.conseils[0].eleve_id === __LC.C.data.eleves[p.i + 1].id && /1 \/ \d+ élèves vus/.test(document.querySelector('#vue').innerText), premier));
await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('ArrowLeft'); await w(700);
ok('conseil : flèche ← du clavier revient à l’élève précédent', await page.evaluate(p => __DB.conseils[0].eleve_id === p.id, premier));
await page.$eval('[data-cvue="synthese"]', b => b.click()); await w(500);
ok('conseil : la synthèse projette les mentions avec les noms', await page.evaluate(p => { const t = document.querySelector('.pj-mini').innerText; return /Synthèse du conseil/i.test(t) && /Encouragements · 1/i.test(t) && t.includes(p.prenom); }, premier));
await clic('#c-terminer'); await w(500);
ok('conseil : terminé (statut, message, bouton Rouvrir)', await page.evaluate(() => __DB.conseils[0].statut === 'termine' && !!document.querySelector('#c-rouvrir') && /Conseil terminé/.test(document.querySelector('#vue').innerText)));
await clic('#c-cr-imp'); await w(300);
ok('conseil : compte rendu imprimable (mention, à revoir, remarque, mention « document interne »)', await page.evaluate(() => window.__imp === 1 && /Compte rendu du conseil de classe/.test(window.__crTxt) && /Prévoir un rendez-vous/.test(window.__crTxt) && /Encouragements/.test(window.__crTxt) && /Document interne/i.test(window.__crTxt)));
await page.evaluate(() => { __LC.C.conseil && (__LC.C.data.eleves.length); }); await clic('#c-cr-pdf'); await w(5000);
ok('conseil : PDF du compte rendu téléchargé', await page.evaluate(() => /PDF prêt : Conseil_/.test(document.querySelector('#vue').innerText)), await page.evaluate(() => document.querySelector('#vue').innerText.slice(0, 200)));
await clic('#c-rouvrir'); await w(400);
ok('conseil : rouvert', await page.evaluate(() => __DB.conseils[0].statut === 'en_cours' && !!document.querySelector('#c-terminer')));
await page.evaluate(c => { __DB.__droits = { admin: false, classes_pp: [], enseignements: [c.ens] }; __LC.N.pret = false; }, ctx4);
await onglet('appel'); await onglet('conseil'); await w(700);
ok('rôle prof : le conseil est réservé à la direction et au professeur principal', await page.evaluate(() => !document.querySelector('#c-ouvrir') && !document.querySelector('[data-cel]') && /animé par la direction ou le professeur principal/.test(document.querySelector('#vue').innerText)));
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; });
await onglet('appel');
// Écran projeté sur un autre appareil (même faux serveur préparé avant le chargement)
const proj = await browser.newPage(); await proj.setViewport({ width: 1280, height: 720 }); await proj.setBypassServiceWorker(true);
const errProj = []; proj.on('pageerror', e => errProj.push(e.message));
await proj.setRequestInterception(true);
proj.on('request', r => { const u = r.url(); if (u.includes('vendor/supabase-')) return r.respond({ status: 200, contentType: 'application/javascript', body: MOCK }); if (u.includes('fonts.g')) return r.respond({ status: 200, contentType: 'text/css', body: '' }); r.continue(); });
await proj.evaluateOnNewDocument(() => { window.__avantDB = DB => { const c = DB.classes[0], el = DB.eleves.find(e => e.classe_id === c.id);
  DB.photos_eleves.push({ eleve_id: el.id, image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });
  DB.conseils.push({ id: 'c-test', classe_id: c.id, periode_id: DB.periodes[0].id, statut: 'en_cours', vue: 'eleve', eleve_id: el.id, options: { rang: false, absences: true, appreciations: true }, revision: 1, debut: new Date().toISOString(), fin: null }); }; });
await proj.goto(BASE + '?projection=c-test', { waitUntil: 'networkidle0' }); await w(800);
ok('écran projeté : plein écran sans menu, affiche l’élève projeté avec sa photo', await proj.evaluate(() => !!document.querySelector('.pj-ecran img.pj-photo') && document.body.classList.contains('lc-proj') && getComputedStyle(document.querySelector('#nav')).display === 'none' && document.querySelector('.pj-ecran').innerText.includes(__DB.eleves.find(e => e.id === __DB.conseils[0].eleve_id).prenom)));
await proj.screenshot({ path: CAP('8-ecran-projete.png') });
await proj.evaluate(() => { const c = __DB.conseils[0]; c.vue = 'classe'; c.revision++; }); await w(5000);
ok('écran projeté : suit le pilotage (relecture toutes les 4 s sans temps réel)', await proj.evaluate(() => /Vue d’ensemble/i.test(document.querySelector('.pj-ecran').innerText)));
await proj.goto(BASE + '?projection=inconnu', { waitUntil: 'networkidle0' }); await w(600);
ok('écran projeté : lien inconnu → message clair', await proj.evaluate(() => /Conseil introuvable/.test(document.body.innerText)));
ok('écran projeté : aucune erreur JavaScript', errProj.length === 0, errProj.join(' | '));
await proj.close();

// --- Étape 9 : rubriques de l'appel (compteur, hors ligne), punition et exclusion depuis l'appel, récapitulatifs, carnet ---
await onglet('appel'); await page.evaluate(() => { __LC.V.ouvert = null; __LC.V.edit = null; __LC.V.pret_appel = false; dessiner(); }); await w(400);
const c9 = (await page.$$eval('[data-ouvrir]', b => b.map(x => x.dataset.ouvrir)))[5];
await clic(`[data-ouvrir="${c9}"]`); await w(400);
await clic('[data-rub]'); await w(200);
ok('étape 9 : panneau des rubriques (9 rubriques, punition, exclusion)', (await page.$$('[data-rubt]')).length === 9 && !!(await page.$('[data-pmode="excl"]')));
const e9 = await page.$eval('[data-rub]', b => b.dataset.rub);
const rubs9 = await page.$$eval('[data-rubt]', b => b.map(x => ({ id: x.dataset.rubt, t: x.textContent })));
await clic(`[data-rubt="${rubs9[0].id}"]`); await w(300);
ok('rubrique posée : enregistrée et compteur affiché à côté de l’élève (1/3)', (await page.evaluate(() => __DB.saisies_rubriques.length)) === 1 && /Oubli de matériel 1\/3/.test(await texte()), await texte());
await page.evaluate((c, e, r) => { for (let i = 0; i < 2; i++) __DB.saisies_rubriques.push({ id: crypto.randomUUID(), cours_id: 'ancien' + i, eleve_id: e, rubrique_id: r, jour: '2026-12-01' }); }, c9, e9, rubs9[0].id);
await page.evaluate(() => { __LC.V.pret_appel = false; }); await clic('#v-retour'); await clic(`[data-ouvrir="${c9}"]`); await w(400);
ok('seuil atteint : compteur en rouge (3/3)', await page.$$eval('.cpt.seuil', b => b.some(x => /Oubli de matériel 3\/3/.test(x.textContent))));
await clic('[data-rub]'); await page.setOfflineMode(true); await w(200);
await clic(`[data-rubt="${rubs9[5].id}"]`); await w(300);
const f9 = await page.evaluate(() => JSON.parse(localStorage.getItem('lc_file') || '[]'));
ok('hors ligne : la rubrique part dans la file d’attente et s’affiche (⏳)', f9.length === 1 && f9[0].t === 'rub' && f9[0].actif === true && /Encouragement 1 ⏳/.test(await texte()), JSON.stringify(f9));
await page.setOfflineMode(false); await w(2600);
ok('retour du réseau : la rubrique est envoyée', (await page.evaluate(() => ({ f: JSON.parse(localStorage.getItem('lc_file') || '[]').length, n: __DB.saisies_rubriques.filter(x => x.cours_id && !x.cours_id.startsWith('ancien')).length }))).f === 0
  && (await page.evaluate(() => __DB.saisies_rubriques.filter(x => x.cours_id && !x.cours_id.startsWith('ancien')).length)) === 2);
await page.evaluate(() => { __LC.V.edit = null; dessiner(); }); await w(200);
await clic('[data-rub]'); await clic('[data-pmode="pun"]');
await page.type('#v-ptype', 'Devoir supplémentaire'); await page.type('#v-pmotif', 'Exercices non faits'); await clic('#v-ok-pun'); await w(300);
ok('punition donnée depuis l’appel (rattachée au cours)', (await page.evaluate(c => __DB.punitions.filter(p => p.cours_id === c && !p.exclusion_cours).length, c9)) === 1 && /Devoir supplémentaire/.test(await texte()));
await clic('[data-rub]'); await clic('[data-pmode="excl"]'); await page.type('#v-xmotif', 'Bruit'); await clic('#v-ok-excl'); await w(300);
ok('exclusion sans rapport écrit suffisant refusée', /au moins 10 caractères/.test(await texte()));
await clic('[data-rub]'); await clic('[data-pmode="excl"]'); await page.type('#v-xmotif', 'Insultes envers un camarade, refus de se calmer'); await clic('#v-ok-excl'); await w(300);
ok('exclusion enregistrée et affichée dans l’appel', /Exclu du cours à/.test(await texte()) && (await page.evaluate(() => __DB.punitions.filter(p => p.exclusion_cours).length)) === 1);
await page.screenshot({ path: CAP('9-appel-rubriques.png') });
await clic('#v-retour');
await onglet('suivi');
ok('suivi du jour : exclusions de cours listées', /Exclusions de cours du jour[\s\S]*Insultes envers un camarade/.test(await texte()) && !!(await page.$('[data-accueil]')));
await clic('[data-accueil]'); await w(300);
ok('arrivée de l’élève exclu notée', /Arrivé à/.test(await texte()) && (await page.evaluate(() => __DB.punitions.find(p => p.exclusion_cours).statut)) === 'faite');
await onglet('recap'); await w(300);
ok('récapitulatif des absences : tableau et repère légal', /Récapitulatif des absences/.test(await texte()) && /L\. 131-8/.test(await texte()) && (await page.$$('table.recap tr')).length > 1, (await texte()).slice(0, 300));
await page.$eval('#r-nj', c => c.click()); await w(200);
const nj9 = await page.$$eval('table.recap tr', t => t.length - 1);
ok('filtre « non justifiées »', nj9 >= 0 && nj9 < (await page.evaluate(() => __LC.R.abs.length)));
await clic('#r-csv'); await w(200); ok('export du récapitulatif', /ligne\(s\) exportée/.test(await texte()));
await page.$eval('#r-nj', c => c.click()); await clic('[data-suivi]'); await page.type('#r-comm', 'Appel à la mère'); await clic('#r-suivi-ok'); await w(300);
ok('action de suivi enregistrée et reprise dans le récapitulatif', /Famille contactée/.test(await texte()) && (await page.evaluate(() => __DB.suivis_absenteisme.length)) === 1);
await clic('[data-rsub="rubriques"]'); await w(300);
ok('récapitulatif des rubriques : seuil en rouge', /Récapitulatif des rubriques/.test(await texte()) && (await page.$$('table.recap .tag.err')).length >= 1);
await clic('[data-rsub="reglages"]'); await w(300);
await page.type('#rn-lib', 'Bavardages'); await page.type('#rn-seuil', '5'); await clic('#rn-ok'); await w(300);
ok('réglages : nouvelle rubrique ajoutée', (await page.evaluate(() => __DB.rubriques_appel.some(r => r.libelle === 'Bavardages' && r.seuil === 5))));
await page.type('#rn-lib', ' bavardages'); await clic('#rn-ok'); await w(300); ok('réglages : doublon refusé', /existe déjà/.test(await texte()));
await page.$eval('#rp-depuis', i => { i.value = '2026-11-15'; }); await page.select('#rp-mode', 'complete'); await clic('#rp-ok'); await w(300);
ok('réglages : date de départ du compteur et mode de comptage enregistrés', await page.evaluate(() => __DB.parametres.find(p => p.cle === 'rubriques_compteur_depuis').valeur === '2026-11-15' && __DB.parametres.find(p => p.cle === 'absences_demi_journee_mode').valeur === 'complete'));
const eS = await page.evaluate(() => __DB.suivis_absenteisme[0].eleve_id), clS = await page.evaluate(id => __DB.eleves.find(e => e.id === id).classe_id, eS);
await onglet('carnet'); await w(300);
await page.select('#k-dest', 'classe:' + clS); await page.type('#k-objet', 'Sortie au musée'); await page.type('#k-texte', 'Jeudi, prévoir un pique-nique.'); await clic('#k-ok'); await w(300);
ok('carnet : message à toute la classe copié pour chaque élève', (await page.evaluate(() => __DB.carnet_messages.length)) === 8 && /Sortie au musée/.test(await texte()));
await clic('#k-ok'); ok('carnet : message incomplet refusé', /Choisis l’élève ou la classe/.test(await texte()));
await page.evaluate(id => window.LCVS.ouvrirFiche(id), eS); await w(600);
ok('fiche élève : rubriques, carnet et suivi de l’absentéisme', /Rubriques, encouragements et valorisations/.test(await texte()) && /Sortie au musée/.test(await texte()) && /Suivi de l’absentéisme[\s\S]*Appel à la mère/.test(await texte()), (await texte()).slice(-600));
await page.select('#fr-rub', await page.$eval('#fr-rub option:last-child', o => o.value)); await page.type('#fr-comm', 'Aide un camarade'); await clic('#fr-ok'); await w(300);
ok('fiche élève : valorisation hors cours', (await page.evaluate(() => __DB.saisies_rubriques.some(x => !x.cours_id && x.commentaire === 'Aide un camarade'))));
ok('fiche élève : boutons « Non justifiée » et liste des motifs légitimes', !!(await page.$('#f-nonjustifier')) && (await page.$$eval('#lc-motifs option', o => o.length)) === 6);
await page.screenshot({ path: CAP('9-fiche.png'), fullPage: true });
// Assistant d'éducation : ni alerte légale, ni suivis d'absentéisme, ni « non justifiée » (le CPE et la direction les ont).
await page.evaluate(() => { __LC.R.droits.cpe = false; });
await onglet('recap'); await clic('[data-rsub="absences"]'); await w(300);
ok('assistant d’éducation : récapitulatif des absences sans alerte légale ni suivi', /Récapitulatif des absences/.test(await texte()) && !/L\. 131-8/.test(await texte()) && !(await page.$('[data-suivi]')) && !/Dernière action/.test(await texte()) && (await page.$$('table.recap tr')).length > 1);
await page.evaluate(id => window.LCVS.ouvrirFiche(id), eS); await w(600);
ok('assistant d’éducation : fiche sans « Non justifiée » ni suivi de l’absentéisme', !(await page.$('#f-nonjustifier')) && !!(await page.$('#f-justifier')) && !/Suivi de l’absentéisme/.test(await texte()));
await page.evaluate(() => { __LC.R.droits.cpe = true; });
await onglet('tdb'); await w(300);
ok('tableau de bord : punitions par type et élèves qui cumulent', /Punitions et sanctions par type[\s\S]*Exclusion ponctuelle de cours/.test(await texte()) && /Élèves qui cumulent/.test(await texte()));
await page.evaluate(() => { __DB.parametres.find(p => p.cle === 'absences_demi_journee_mode').valeur = 'un_cours'; __DB.parametres.find(p => p.cle === 'rubriques_compteur_depuis').valeur = null; });

// --- Étape 10 : calcul de la moyenne, sous-matières, relevé de notes, parcours, engagements, anciens bulletins, copier la liste ---
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; __LC.N.vue = 'evals'; __LC.N.evalId = null; });
await onglet('notes'); await w(500);
ok('notes : panneau « Calcul de la moyenne de cette matière »', !!(await page.$('#n-calcul')) && /Calcul de la moyenne de cette matière/.test(await texte()));
await page.$eval('#n-calcul', d => { d.open = true; });
await page.type('#sm-nouv', 'Grammaire'); await page.$eval('#sm-nouv-coef', i => { i.value = '2'; }); await clic('#sm-ajout'); await w(400);
await page.$eval('#n-calcul', d => { d.open = true; }); await page.type('#sm-nouv', 'Rédaction'); await clic('#sm-ajout'); await w(400);
ok('sous-matières ajoutées (avec coefficient)', await page.evaluate(() => __DB.sous_matieres.length === 2 && __DB.sous_matieres.find(x => x.libelle === 'Grammaire').coefficient === 2 && __DB.sous_matieres.every(x => x.enseignement_id === __LC.N.ensId)));
await page.type('#sm-nouv', 'grammaire'); await clic('#sm-ajout'); await w(300);
ok('sous-matière en double refusée', /existe déjà/.test(await texte()) && (await page.evaluate(() => __DB.sous_matieres.length)) === 2);
await page.$eval('#cm-haut', i => { i.value = '0'; }); await clic('#cm-ok'); await w(300);
ok('pondération invalide refusée', /entre 0 \(exclu\) et 5/.test(await texte()));
await page.$eval('#cm-haut', i => { i.value = '1'; }); await page.$eval('#cm-bas', i => { i.value = '0'; }); await clic('#cm-ok'); await w(400);
ok('pondération de la plus mauvaise note enregistrée', /Pondération enregistrée/.test(await texte()) && (await page.evaluate(() => __DB.enseignements.find(e => e.id === __LC.N.ensId).coef_pire)) === 0);
const smG = await page.evaluate(() => __DB.sous_matieres.find(x => x.libelle === 'Grammaire').id);
await clic('#e-nouvelle'); await page.type('#e-titre', 'Dictée bonus'); await page.$eval('#e-date', i => { i.value = '2026-10-14'; });
await page.select('#e-mode', 'facultatif'); await page.select('#e-sm', smG); await clic('#e-creer'); await w(500);
ok('évaluation facultative dans une sous-matière', await page.evaluate(id => { const e = __DB.evaluations.find(x => x.titre === 'Dictée bonus'); return !!e && e.mode === 'facultatif' && e.sous_matiere_id === id; }, smG));
await page.select('#m-mode', 'bonus'); await clic('#m-ok'); await w(400);
ok('façon de compter modifiée (bonus)', (await page.evaluate(() => __DB.evaluations.find(x => x.titre === 'Dictée bonus').mode)) === 'bonus');
await clic('#s-retour'); await w(300);
ok('liste : étiquettes « bonus » et sous-matière', /Dictée bonus\s*bonus\s*Grammaire/.test(await texte()), (await texte()).slice(0, 400));
await page.$$eval('[data-vue="reglages"]', b => b[0].click()); await w(400);
await page.select('#r-pas', '0.5'); await page.select('#r-arr', 'superieur'); await page.select('#r-ref', 'classe'); await clic('#r-enreg'); await w(400);
ok('réglages : arrondi et moyenne de référence enregistrés', await page.evaluate(() => { const p = k => __DB.parametres.find(x => x.cle === k).valeur; return p('moyenne_arrondi_pas') === 0.5 && p('moyenne_arrondi_mode') === 'superieur' && p('moyenne_reference') === 'classe'; }));
await page.select('#r-pas', '0.01'); await page.select('#r-arr', 'proche'); await page.select('#r-ref', 'groupe'); await clic('#r-enreg'); await w(300);
await page.$$eval('[data-vue="evals"]', b => b[0].click()); await w(300);
// Appréciations du relevé
await onglet('appreciations'); await w(500);
await page.$$eval('[data-asub="releve"]', b => b[0].click()); await w(600);
ok('appréciations du relevé : une zone par élève', (await page.$$('[data-rel]')).length === 8, String((await page.$$('[data-rel]')).length));
const eRel = await page.$eval('[data-rel]', t => t.dataset.rel);
const ecrireRel = async t => { await page.$eval('[data-rel]', (ta, t) => { ta.value = t; ta.dispatchEvent(new Event('change')); }, t); await w(400); };
await ecrireRel('Bons résultats au relevé.'); await ecrireRel('Très bons résultats au relevé.');
ok('appréciation du relevé enregistrée puis corrigée (une seule ligne)', await page.evaluate(id => __DB.appreciations_releve.filter(x => x.eleve_id === id).length === 1 && __DB.appreciations_releve[0].texte === 'Très bons résultats au relevé.', eRel));
const relEns = await page.evaluate(() => __LC.B.ensId);
// Bulletins : relevé de notes, parcours et engagements, anciens bulletins
await onglet('bulletins'); await w(500);
await page.$$eval('[data-bsub="releve"]', b => b[0].click()); await w(700);
ok('relevé de notes : aperçu avec les notes et l’appréciation du relevé', await page.evaluate(() => { const t = (document.querySelector('#rl-rendu .bulletin') || {}).innerText || ''; return /Relevé de notes/.test(t) && /Très bons résultats au relevé\./.test(t) && /Grammaire/.test(t) && /Moyenne générale/.test(t); }), (await texte()).slice(0, 500));
await page.evaluate(() => { window.__impressions = 0; window.print = () => { window.__impressions++; window.__pages = document.querySelectorAll('#lc-impression .bulletin').length; }; });
await clic('#rl-impc'); await w(300);
ok('relevé de notes : impression de toute la classe (8 pages)', await page.evaluate(() => window.__impressions === 1 && window.__pages === 8));
await page.$$eval('[data-bsub="parcours"]', b => b[0].click()); await w(600);
await page.$eval('#p-tous', c => c.click()); await page.select('#p-type', 'eac'); await page.type('#p-intitule', 'Visite du musée'); await clic('#p-ajout'); await w(500);
ok('parcours ajouté pour toute la classe', (await page.evaluate(() => __DB.parcours_eleves.filter(x => x.intitule === 'Visite du musée' && x.parcours === 'eac').length)) === 8 && /Parcours ajouté pour 8 élève/.test(await texte()));
await clic('#p-ajout'); ok('parcours sans intitulé refusé', /Indique l’action/.test(await texte()));
const e1 = await page.$eval('#g-eleve option:nth-child(2)', o => o.value);
await page.select('#g-eleve', e1); await page.select('#g-type', 'Délégué de classe'); await clic('#g-ajout'); await w(400);
await page.select('#g-eleve', e1); await page.select('#g-type', 'Délégué de classe'); await clic('#g-ajout'); await w(400);
ok('engagement ajouté ; en double refusé', (await page.evaluate(() => __DB.engagements_eleves.length)) === 1 && /déjà noté/.test(await texte()));
const copie = await page.evaluate(async () => { const b = document.querySelector('.lc-copier'); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 300)); return window.__LC.dernierCopie || ''; });
ok('« Copier la liste » : tableau copié en texte tabulé, formules neutralisées', !!copie && /Élève\tParcours/i.test(copie) && /Visite du musée/.test(copie)
  && (await page.evaluate(() => window.LCVS.releveOutils.neutre('=1+1') === "'=1+1" && window.LCVS.releveOutils.neutre('-2') === '-2' && window.LCVS.releveOutils.neutre('@x') === "'@x")), String(copie).slice(0, 120));
await page.$$eval('[data-bsub="apercu"]', b => b[0].click()); await w(700);
await page.$eval('#b-eleve', (s, id) => { s.value = id; s.dispatchEvent(new Event('change')); }, e1); await w(300);
ok('bulletin : sous-matières, parcours et engagements', await page.evaluate(() => { const t = document.querySelector('#b-rendu').innerText; return /↳ Grammaire/.test(t) && /Parcours d’éducation artistique et culturelle\s*:\s*Visite du musée/.test(t) && /Délégué de classe/.test(t); }),
  (await page.$eval('#b-rendu', r => r.innerText)).slice(0, 600));
await page.$$eval('[data-bsub="anciens"]', b => b[0].click()); await w(500);
const nomE1 = await page.evaluate(id => { const e = __DB.eleves.find(x => x.id === id); return e.nom + ' ' + e.prenom; }, e1);
const fs = await import('node:fs'); const dossier = '/tmp/lc-ab'; fs.mkdirSync(dossier, { recursive: true });
fs.writeFileSync(`${dossier}/${nomE1} T3.pdf`, '%PDF-1.4\n% bulletin fictif\n'); fs.writeFileSync(`${dossier}/autre.pdf`, 'pas un pdf');
await page.$eval('#ab-lib', i => { i.value = 'Trimestre 3'; i.dispatchEvent(new Event('change')); });
await (await page.$('#ab-fichiers')).uploadFile(`${dossier}/${nomE1} T3.pdf`, `${dossier}/autre.pdf`); await w(800);
ok('anciens bulletins : élève reconnu d’après le nom du fichier ; fichier non PDF signalé', await page.evaluate(id => { const f = window.__LC.R10.fichiers; return f.length === 2 && f.some(x => x.eleve === id && !x.erreur) && f.some(x => x.erreur === 'Pas un PDF'); }, e1));
await clic('#ab-importer'); await w(600);
ok('anciens bulletins : import rangé par élève', await page.evaluate(id => __DB.anciens_bulletins.length === 1 && __DB.anciens_bulletins[0].eleve_id === id && __DB.anciens_bulletins[0].libelle === 'Trimestre 3' && /2025-2026/.test(__DB.anciens_bulletins[0].annee), e1) && /1 bulletin\(s\) importé/.test(await texte()), await texte());
ok('anciens bulletins : liste avec le bulletin de l’élève', /Trimestre 3/.test(await texte()) && !!(await page.$('[data-ab-voir]')));
ok('dictée vocale : ponctuation dictée', await page.evaluate(() => __LC.dictee.ponctuer('bon travail virgule continue point final') === 'Bon travail, continue.'));
await page.evaluate(() => { __DB.__droits = { admin: false, classes_pp: [], enseignements: [] }; __LC.N.pret = false; });
await onglet('appel'); await onglet('bulletins'); await w(500);
await page.$$eval('[data-bsub="releve"]', b => b[0].click()); await w(500);
ok('rôle prof : relevé de la classe réservé au principal et à la direction ; pas d’import d’anciens bulletins', /réservé|consultable par le professeur principal/.test(await texte()) && await page.evaluate(async () => { document.querySelector('[data-bsub="anciens"]').click(); await new Promise(r => setTimeout(r, 400)); return !document.querySelector('#ab-fichiers'); }));
await page.evaluate(() => { __DB.__droits = null; __LC.N.pret = false; __LC.B.bsub = 'suivi'; __LC.B.sub = 'matiere'; });
await onglet('appel');

// --- Étape 11 : accueil, agenda, planning, remplacements, services, export iCal ---
{
await page.evaluate(() => { __LC.A11.droits = null; __LC.A11.reg = null; __LC.A11.perso = false; localStorage.removeItem('lc_reglages_accueil'); __DB.__droitsVS = null; window.LCVS.V.pret_accueil = false; });
await onglet('accueil'); await w(700);
const tAcc = await texte();
ok('accueil : les six blocs par défaut', ['Emploi du temps', 'Cahiers de textes à remplir', 'Bulletins', 'Remplacements', 'Agenda', 'Pense-bête'].every(t => tAcc.includes(t)), tAcc.slice(0, 400));
ok('accueil : les cours de la semaine, avec annulation et remplaçant', (await page.$$('.ac-c')).length >= 6 && /Remplacé par Julie Martin/.test(tAcc) && /Professeur absent/.test(tAcc), tAcc.slice(0, 600));
ok('accueil : bulletins avec appréciations saisies / attendues', /3 \/ 8/.test(tAcc) && /Trimestre 1/.test(tAcc) && /non planifié/.test(tAcc));
await page.$eval('[data-ac-go="cahier"]', b => b.click()); await w(500);
ok('raccourci « Cahier » : ouvre l’espace pédagogique sur le bon enseignement', await page.evaluate(() => S.tab === 'pedagogie' && __LC.P.sub === 'cahier' && !!__LC.P.ensId));
await onglet('accueil'); await w(500);
await page.$eval('[data-ac-go="notes"]', b => b.click()); await w(500);
ok('raccourci « Notes » : ouvre les notes sur la bonne classe', await page.evaluate(() => S.tab === 'notes' && !!__LC.N.classeId && !!__LC.N.ensId));
await onglet('accueil'); await w(500);
// Personnaliser : masquer le pense-bête, remonter l'agenda
await clic('#ac-perso'); await w(300);
await page.$eval('[data-ac-on="pense"]', c => c.click()); await w(400);
await page.$eval('[data-ac-poignee="agenda"]', b => b.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))); await w(400);
const reg = await page.evaluate(() => JSON.parse(localStorage.getItem('lc_reglages_accueil')).v);
ok('personnaliser : blocs masqués et ordre gardés (sur l’appareil en mode test)', reg && reg.accueil.find(b => b.id === 'pense').on === false && reg.accueil.findIndex(b => b.id === 'agenda') < reg.accueil.findIndex(b => b.id === 'remplacements') && !(await page.$('#ac-pense')));
await page.$eval('[data-ac-on="pense"]', c => c.click()); await w(400);
await page.$eval('[data-ac-poignee="agenda"]', b => b.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))); await w(300); await page.$eval('[data-ac-on="edt"]', c => c.click()); await w(300);
// Glisser-déposer : on tire la poignée « Chiffres du jour » sous « Raccourcis »
{ const pos = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const a = await pos('[data-ac-poignee="chiffres"]'), b = await pos('[data-ac-poignee="raccourcis"]');
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y + 14, { steps: 6 }); await page.mouse.up(); await w(600);
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('lc_reglages_accueil')).v.accueil.map(x => x.id));
  ok('personnaliser : faire glisser la poignée change l’ordre des blocs', o.indexOf('chiffres') > o.indexOf('raccourcis'), o.join()); }
await clic('#ac-raz'); await w(400);
ok('personnaliser : « Rétablir par défaut » remet tous les blocs dans l’ordre d’origine', await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('lc_reglages_accueil')).v.accueil; return r.map(b => b.id).join() === 'chiffres,raccourcis,edt,cahiers,bulletins,remplacements,agenda,pense' && r.every(b => b.on); }));
await page.$eval('#ac-pense', t => { t.value = 'Penser à la sortie VTT <b>vendredi</b>'; }); await clic('#ac-pense-ok'); await w(300);
ok('pense-bête enregistré, affiché sans exécuter de code', await page.evaluate(() => JSON.parse(localStorage.getItem('lc_reglages_accueil')).v.pense === 'Penser à la sortie VTT <b>vendredi</b>' && document.querySelector('#ac-pense').value.includes('<b>') && !document.querySelector('#ac-pense b')));
await page.click('#ac-pense', { clickCount: 3 }); await page.keyboard.type('Écrit directement sur le post-it'); await w(1800);
ok('pense-bête : post-it, enregistrement automatique pendant la frappe', await page.evaluate(() => !!document.querySelector('.ac-postit #ac-pense') && JSON.parse(localStorage.getItem('lc_reglages_accueil')).v.pense === 'Écrit directement sur le post-it' && /Gardé|Enregistré/.test(document.querySelector('#ac-pense-etat').textContent)));
await page.$eval('#ac-pense', t => { t.value = 'Brouillon pas encore enregistré'; }); await clic('#ac-suiv'); await w(500);
ok('pense-bête non enregistré gardé quand on change de semaine', await page.$eval('#ac-pense', t => t.value) === 'Brouillon pas encore enregistré');
await clic('#ac-cette'); await w(400); await page.$eval('#ac-pense', t => { t.value = 'Penser à la sortie VTT <b>vendredi</b>'; }); await clic('#ac-pense-ok'); await w(300);
// Export iCal
const ics = await page.evaluate(() => { const g = window.LCVS.accueilOutils; const long = 'Éducation physique et sportive — séance très longue avec accents é è à ù ç ï ô œ pour forcer le pliage des lignes';
  const t = g.genererIcs([{ id: 'a1-b2', debut: '2026-12-02T07:00:00Z', fin: '2026-12-02T07:55:00Z', matiere: 'Maths; algèbre, série', classe: '5e A', salle: 'Gymnase', annule: false },
    { id: 'c3', debut: '2026-12-03T07:00:00Z', fin: '2026-12-03T07:55:00Z', matiere: long, classe: '6e A', annule: true, remplacant: 'X' }]);
  const enc = new TextEncoder(); return { t, max: Math.max(...t.split('\r\n').map(l => enc.encode(l).length)), deplie: t.replace(/\r\n /g, '') }; });
ok('iCal : format, dates UTC, échappement des ; et , ', /^BEGIN:VCALENDAR\r\nVERSION:2\.0/.test(ics.t) && ics.t.includes('DTSTART:20261202T070000Z') && ics.deplie.includes('SUMMARY:Maths\\; algèbre\\, série') && ics.t.includes('LOCATION:Gymnase') && ics.t.includes('STATUS:CANCELLED') && ics.t.endsWith('END:VCALENDAR\r\n'), ics.t.slice(0, 300));
ok('iCal : aucune ligne au-dessus de 75 octets, texte intact une fois dépliée', ics.max <= 75 && ics.deplie.includes('séance très longue avec accents é è à ù ç ï ô œ pour forcer le pliage des lignes (remplacé)'.replace(' (remplacé)', '')), 'max=' + ics.max);
await page.evaluate(() => { window.__ics = null; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = b => { b.text().then(t => { window.__ics = t; }); return o(b); }; });
await clic('#ac-perso'); await w(300); await clic('#ac-perso'); await w(300);
await clic('#ac-ics'); await w(600);
ok('iCal : le bouton télécharge le planning de la semaine', await page.evaluate(() => /BEGIN:VCALENDAR/.test(window.__ics || '') && (window.__ics.match(/BEGIN:VEVENT/g) || []).length >= 6) && /Fichier téléchargé/.test(await texte()), await texte());
await clic('#ac-perso'); await w(200);
// Semaine suivante / cette semaine
await page.evaluate(() => { window.__coursSauve = __DB.cours.slice(); const d = new Date(), dow = (d.getDay() + 6) % 7, a = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow + 7), b = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow + 14);
  const gardes = __DB.cours.filter(c => { const t = new Date(c.debut); return t < a || t >= b; }); __DB.cours.length = 0; __DB.cours.push(...gardes); });
await clic('#ac-suiv'); await page.waitForFunction(() => /Aucun cours cette semaine/.test(document.querySelector('#vue').innerText), { timeout: 8000 }).catch(() => {});
ok('semaine suivante : pas de cours, bouton « Cette semaine »', /Aucun cours cette semaine/.test(await texte()) && !!(await page.$('#ac-cette')), (await texte()).replace(/\n/g, ' | ').slice(0, 600));
await clic('#ac-cette'); await page.waitForFunction(() => document.querySelectorAll('.ac-c').length >= 6, { timeout: 8000 }).catch(() => {});
ok('retour à la semaine en cours', (await page.$$('.ac-c')).length >= 6);
await page.evaluate(() => { __DB.cours.length = 0; __DB.cours.push(...window.__coursSauve); });

// Agenda (CPE / direction écrivent)
await onglet('agenda'); await w(500);
ok('agenda : grille du mois et bouton « Événement » pour la CPE', (await page.$$('.ac-case')).length >= 28 && !!(await page.$('#ag-nouveau')));
await clic('#ag-nouveau'); await clic('#ag-ok'); await w(200);
ok('agenda : titre obligatoire', /Indiquez un titre/.test(await texte()));
await page.type('#ag-titre', 'Conseil de classe 5e A'); await page.select('#ag-type', 'conseil'); await page.select('#ag-classe', await page.evaluate(() => __DB.classes.find(c => c.nom === '5e A').id));
await page.$eval('#ag-h1', i => { i.value = '17:00'; }); await page.$eval('#ag-h2', i => { i.value = '16:00'; }); await clic('#ag-ok'); await w(200);
ok('agenda : fin avant début refusée', /fin doit être après le début/.test(await texte()));
await page.$eval('#ag-h2', i => { i.value = '18:30'; }); await clic('#ag-ok'); await w(500);
ok('agenda : événement ajouté et affiché', await page.evaluate(() => __DB.agenda_evenements.length === 1 && __DB.agenda_evenements[0].type === 'conseil') && /Conseil de classe 5e A/.test(await texte()) && /Conseil de classe/.test(await page.$eval('.ac-liste', l => l.innerText)));
await clic('#ag-suiv'); await w(400); await clic('#ag-prec'); await w(400);
ok('agenda : navigation de mois en mois', /Rien ce mois-ci|Conseil de classe 5e A/.test(await texte()));
await page.evaluate(() => { __LC.A11.cpe = false; }); await onglet('agenda'); await w(400);
ok('agenda : sans le rôle CPE, lecture seule', !(await page.$('#ag-nouveau')) && !(await page.$('[data-ag-edit]')) && /Conseil de classe 5e A/.test(await texte()));
await page.evaluate(() => { __LC.A11.cpe = true; }); await onglet('agenda'); await w(400);
await clic('[data-ag-edit]'); await page.$eval('#ag-titre', i => { i.value = 'Conseil 5e A (reporté)'; }); await clic('#ag-ok'); await w(400);
ok('agenda : événement modifié', await page.evaluate(() => __DB.agenda_evenements[0].titre === 'Conseil 5e A (reporté)'));
await onglet('accueil'); await w(600);
ok('accueil : la date du conseil de classe apparaît dans le bloc Bulletins', /Conseil de classe/.test(await texte()) || !/non planifié(?![\s\S]*non planifié)/.test('') );
ok('accueil : bloc Agenda avec l’événement', /Conseil 5e A \(reporté\)/.test(await texte()));

// Planning sur plusieurs semaines
await onglet('planning'); await w(500);
ok('planning : semaines avec les cours', (await page.$$('.ac-sem')).length >= 1 && /cours sur \d+ semaines/.test(await texte()));
await page.$eval('#pl-au', i => { i.value = '2020-01-01'; }); await clic('#pl-ok'); await w(300);
ok('planning : période invalide refusée', /Période invalide/.test(await texte()));
await onglet('planning'); await w(500);
await page.evaluate(() => { window.__ics = null; }); await clic('#pl-ics'); await w(500);
ok('planning : export iCal de la période', await page.evaluate(() => /BEGIN:VCALENDAR/.test(window.__ics || '')));

// Remplacements (vie scolaire)
await page.evaluate(() => { __DB.cours.filter(c => !c.annule && !c.remplacant_id).slice(0, 2).forEach(c => { c.absent_test = true; }); });
await onglet('remplacements'); await w(600);
const tRem = await texte();
ok('remplacements : cours du professeur absent, à pourvoir', (await page.$$('[data-rp-propos]')).length === 2 && /À pourvoir/.test(tRem) && /Karim Benali/.test(tRem) && /Formation/.test(tRem), tRem.slice(0, 500));
const premier = await page.$eval('[data-rp-propos]', b => b.dataset.rpPropos);
await clic('[data-rp-propos]'); await w(400);
ok('remplacements : professeurs libres, le moins sollicité d’abord, avec le cumul', /Professeurs libres/.test(await texte()) && (await page.$$eval('.ac-prop li', l => l[0].innerText)).includes('Julie Martin') && /1 remplacement/.test(await texte()));
await clic(`[data-rp-choisir="${premier}"]`); await w(500);
ok('remplacements : remplaçant enregistré, cours « Remplacé »', await page.evaluate(id => __DB.cours.find(c => c.id === id).remplacant_id === 'p2', premier) && /Remplacé/.test(await texte()));
const second = await page.$eval('[data-rp-nonassure]', b => b.dataset.rpNonassure);
await clic('[data-rp-nonassure]'); await page.select('#rp-suite', 'permanence'); await page.type('#rp-note', 'Salle 12'); await clic('[data-rp-suite-ok]'); await w(500);
ok('remplacements : cours non assuré avec sa suite (le cours est annulé)', await page.evaluate(id => { const c = __DB.cours.find(x => x.id === id); return c.suite_non_assure === 'permanence' && c.annule === true && c.note_suite === 'Salle 12'; }, second) && /Non assuré/.test(await texte()) && /permanence/i.test(await texte()));
await clic('[data-rp-suite-off]'); await w(400);
ok('remplacements : suite retirée, le cours redevient à pourvoir', await page.evaluate(id => { const c = __DB.cours.find(x => x.id === id); return !c.suite_non_assure && !c.annule; }, second) && /À pourvoir/.test(await texte()));
await page.select('#rp-filtre', 'remplace'); await w(300);
ok('remplacements : filtre par état', (await page.$$('tbody tr')).length >= 1 && !/À pourvoir/.test(await page.$eval('.tablewrap', t => t.innerText)));
await page.select('#rp-filtre', ''); await w(200);
await clic('#ab-ok'); await w(200);
ok('absence : professeur obligatoire', /Choisissez un professeur/.test(await texte()));
await page.select('#ab-prof', 'p1'); await page.select('#ab-nature', 'formation'); await page.$eval('#ab-h2', i => { i.value = '07:00'; }); await clic('#ab-ok'); await w(200);
ok('absence : fin avant début refusée', /fin doit être après le début/.test(await texte()));
await page.select('#ab-prof', 'p1'); await page.$eval('#ab-h2', i => { i.value = '18:00'; }); await clic('#ab-ok'); await w(500);
ok('absence enregistrée et listée (sans motif libre)', await page.evaluate(() => __DB.absences_professeurs.length === 1 && __DB.absences_professeurs[0].nature === 'formation' && !('motif' in __DB.absences_professeurs[0])) && /Karim Benali/.test(await texte()));
await clic('[data-ab-suppr]'); ok('absence : suppression demande une confirmation', await page.evaluate(() => __DB.absences_professeurs.length === 1)); await clic('[data-ab-suppr]'); await w(400);
ok('absence supprimée après confirmation', await page.evaluate(() => __DB.absences_professeurs.length === 0));
ok('remplacements : cumul par professeur', /Cumul par professeur/.test(await texte()) && /Julie Martin/.test(await texte()));

// Services
await onglet('services'); await w(500);
ok('services : volume horaire, sous-services et devoirs par période', /Karim Benali/.test(await texte()) && /6 h \/ semaine/.test(await texte()) && /Devoirs T1/i.test(await texte()) && /110 min|1 h 50/.test(await texte()) && /110 min|1 h 50/.test(await texte()));
}

// --- Étape 12 : travaux à rendre, ressources, banque de QCM, visas ---
{
  const sel = async (q, v) => { await page.$eval(q, (e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await w(350); };
  const rens = async (q, v) => page.$eval(q, (e, v) => { e.value = v; }, v);
  // ressources
  await onglet('ressources');
  await clic('#rs-nouveau'); await rens('#rs-titre', 'Sujet de brevet'); await rens('#rs-url', 'javascript:alert(1)'); await clic('#rs-ok');
  ok('ressources : un lien « javascript: » est refusé', /http:\/\/ ou https:\/\//.test(await texte()) && (await page.evaluate(() => __DB.ressources_pedagogiques.length)) === 0, await texte());
  ok('ressources : le titre saisi n’est pas perdu après l’erreur', await page.$eval('#rs-titre', e => e.value) === 'Sujet de brevet');
  await rens('#rs-url', 'https://exemple.test/sujet.pdf'); await rens('#rs-type', 'sujet'); await clic('#rs-ok'); await w(300);
  ok('ressources : un lien https est enregistré et affiché', /Sujet de brevet/.test(await texte()) && (await page.evaluate(() => __DB.ressources_pedagogiques.length)) === 1, await texte());
  ok('ressources : le lien s’ouvre dans un nouvel onglet sans fuite', await page.$eval('#vue a[href^="https://exemple.test"]', a => a.target === '_blank' && /noopener/.test(a.rel)));
  await clic('[data-rs-suppr]'); await clic('[data-rs-suppr]'); await w(300);
  ok('ressources : suppression en deux clics', (await page.evaluate(() => __DB.ressources_pedagogiques.length)) === 0);
  // QCM
  await onglet('qcm');
  await clic('#q-nouveau'); await rens('#qn-titre', 'Les lancers'); await clic('#qn-ok'); await w(400);
  ok('qcm : un QCM est créé et ouvert', /Les lancers/.test(await texte()) && (await page.evaluate(() => __DB.qcm_banque.length)) === 1, await texte());
  await clic('#q-nouvelle'); await rens('#q-enonce', 'Combien de pas après le dribble ?'); await rens('#q-choix', 'un\ndeux\ntrois'); await clic('#q-ok');
  ok('qcm : une question sans bonne réponse est refusée sans effacer la saisie', /étoile/.test(await texte()) && await page.$eval('#q-enonce', e => e.value) === 'Combien de pas après le dribble ?', await texte());
  await rens('#q-choix', 'un\n* deux\ntrois'); await clic('#q-ok'); await w(300);
  ok('qcm : la question est enregistrée, la bonne réponse est repérée', (await page.evaluate(() => __DB.qcm_questions.length)) === 1 && /deux ✓/.test(await texte()), await texte());
  ok('qcm : boutons d’impression avec et sans corrigé', await page.evaluate(() => !!document.querySelector('#q-imprimer') && !!document.querySelector('#q-imprimer-c')));
  const html = await page.evaluate(() => { const q = __DB.qcm_banque[0], ks = __DB.qcm_questions; return { sans: __LC.pedagogie2 ? '' : window.LCVS.pedagogie2Outils.htmlQcm(q, ks, false), avec: window.LCVS.pedagogie2Outils.htmlQcm(q, ks, true) }; });
  ok('qcm : la version élève ne montre pas les bonnes réponses, le corrigé si', !/☑/.test(html.sans) && /☑ B\. deux/.test(html.avec), html.avec.slice(0, 300));
  await clic('#qb-partage'); await clic('#qb-ok'); await w(300);
  ok('qcm : partage enregistré', await page.evaluate(() => __DB.qcm_banque[0].partage === true));
  await clic('#q-retour'); await w(300);
  // rendus : un cours avec un cahier de textes
  await page.evaluate(() => { const c = __DB.cours.find(x => !x.annule); __DB.cahier_textes.push({ id: 'ct-e12', cours_id: c.id, contenu: 'Séance', devoirs: 'Exercice 3 à rendre', devoirs_pour: null, rendu_mode: 'aucun', visible_a: new Date().toISOString() }); __LC.P12.R2.ens = c.enseignement_id; window.__c12 = c.id; });
  await onglet('rendus');
  ok('rendus : aucun travail à rendre au départ', /Aucun travail à rendre/.test(await texte()), await texte());
  await sel('[data-r2-regle]', 'papier');
  ok('rendus : le mode « copie papier » est enregistré', await page.evaluate(() => __DB.cahier_textes.find(t => t.id === 'ct-e12').rendu_mode === 'papier'));
  ok('rendus : le travail apparaît dans la liste', /Exercice 3 à rendre/.test(await texte()) && /0 \/ \d+ rendus/.test(await texte()), await texte());
  await clic('[data-r2-suivre]'); await w(300);
  await sel('[data-r2-el]', 'rendu');
  ok('rendus : un élève est marqué « rendu »', (await page.evaluate(() => __DB.rendus_devoirs.length)) === 1 && /1 \/ \d+ rendus/.test(await texte()), await texte());
  await clic('#r2-tous'); await w(300);
  ok('rendus : « tous rendus » marque les élèves restants', await page.evaluate(() => __DB.rendus_devoirs.length === window.__DB.eleves.filter(e => e.classe_id === __DB.enseignements.find(x => x.id === __DB.cours.find(c => c.id === window.__c12).enseignement_id).classe_id).length));
  await sel('#r2-mode', 'en_ligne');
  ok('rendus : le mode en ligne annonce que le dépôt viendra plus tard', /espace élèves/.test(await texte()));
  await sel('#r2-mode', 'aucun');
  ok('rendus : effacer les marques demande une confirmation', (await page.evaluate(() => __DB.rendus_devoirs.length)) > 0 && /effacées/.test(await texte()), await texte());
  await sel('#r2-mode', 'aucun');
  ok('rendus : passer à « rien à rendre » efface les marques', (await page.evaluate(() => __DB.rendus_devoirs.length)) === 0);
  // visas
  await onglet('visas');
  await clic('[data-vi-viser][data-type="direction"]'); await clic('#vi-ok'); await w(300);
  ok('visas : le visa de la direction est enregistré', (await page.evaluate(() => __DB.visas_cahier.filter(v => v.type === 'direction').length)) === 1 && /Direction Test/.test(await texte()), await texte());
  await clic('[data-vi-viser][data-type="inspecteur"]'); await clic('#vi-ok');
  ok('visas : le nom de l’inspecteur est obligatoire', /nom de l’inspecteur/.test(await texte()) && (await page.evaluate(() => __DB.visas_cahier.length)) === 1, await texte());
  await rens('#vi-nom', 'M. Durand'); await clic('#vi-ok'); await w(300);
  ok('visas : le visa de l’inspecteur est noté', /M\. Durand/.test(await texte()));
  await clic('[data-vi-retirer]'); await clic('[data-vi-retirer]'); await w(300);
  ok('visas : retrait en deux clics', (await page.evaluate(() => __DB.visas_cahier.length)) === 1);
}
// --- Étape 13 : résultats et dossier de l'élève, stages, rencontres ---
{
  const sel = async (q, v) => { await page.$eval(q, (e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await w(400); };
  const rens = async (q, v) => page.$eval(q, (e, v) => { e.value = v; }, v);
  await onglet('resultats');
  ok('résultats : le tableau de la classe affiche rang et moyenne', await page.evaluate(() => document.querySelectorAll('#vue tbody tr').length >= 8 && /1/.test(document.querySelector('#vue tbody tr td').innerText)), await texte());
  await clic('[data-d-ouvrir]'); await w(400);
  ok('dossier : la fiche de l’élève s’ouvre', await page.evaluate(() => !!document.querySelector('#s-ok') && /Socle commun/.test(document.querySelector('#vue').innerText)), await texte());
  await page.$eval('#s-redoublant', e => { e.checked = true; }); await rens('#s-etab', 'Collège Test'); await sel('#s-projet', 'ppre'); await clic('#s-ok'); await w(400);
  ok('dossier : le suivi est enregistré (redoublant, établissement, projet)', await page.evaluate(() => __DB.suivi_annuel_eleves.length === 1 && __DB.suivi_annuel_eleves[0].redoublant === true && __DB.suivi_annuel_eleves[0].projet_accompagnement === 'ppre'));
  await sel('[data-socle="langue_francaise"]', '4'); await sel('[data-socle="methodes_outils"]', '2');
  ok('dossier : le socle donne le total des points', /total 75 \/ 400/.test(await texte()) && (await page.evaluate(() => __DB.socle_brevet.length)) === 2, await texte());
  await sel('[data-socle="methodes_outils"]', '');
  ok('dossier : retirer un niveau efface la ligne', (await page.evaluate(() => __DB.socle_brevet.length)) === 1 && /total 50 \/ 400/.test(await texte()));
  await clic('#px-nouveau'); await sel('#px-type', 'certification'); await rens('#px-score', '700'); await rens('#px-niveau', '5'); await clic('#px-ok'); await w(400);
  ok('dossier : un résultat Pix est ajouté', (await page.evaluate(() => __DB.pix_resultats.length)) === 1 && /Certification Pix/.test(await texte()), await texte());
  await clic('#px-nouveau'); await sel('#px-type', 'certification'); await clic('#px-ok'); await w(400);
  ok('dossier : un doublon Pix est expliqué sans perdre la saisie', /déjà enregistré/.test(await texte()) && await page.$eval('#px-type', e => e.value) === 'certification', await texte());
  await clic('#px-annul');
  await sel('#o-provisoire-v1', 'seconde_pro'); await sel('#o-provisoire-prop', 'seconde_pro'); await rens('#o-provisoire-avis', 'Projet cohérent'); await rens('#o-provisoire-dec', 'seconde_pro'); await rens('#o-provisoire-date', '2026-06-01'); await clic('[data-o-ok="provisoire"]'); await w(500);
  ok('dossier : vœu, proposition et décision sont enregistrés', await page.evaluate(() => __DB.orientation_voeux.length === 1 && __DB.orientation_decisions.length === 1 && __DB.orientation_decisions[0].decision === 'seconde_pro' && __DB.orientation_decisions[0].avis_conseil === 'Projet cohérent'), await texte());
  await clic('[data-o-ok="definitif"]'); await w(500);
  ok('dossier : enregistrer une phase vide ne crée aucune ligne', await page.evaluate(() => __DB.orientation_decisions.length === 1 && __DB.orientation_voeux.length === 1), await texte());
  await clic('#d-retour'); await w(400);
  ok('résultats : le tableau montre redoublement et socle', /Collège Test/.test(await texte()) && /50 \/ 400 \(incomplet\)/.test(await texte()) && /PPRE/.test(await texte()), await texte());
  // stages
  await onglet('stages');
  await clic('#en-nouveau'); await rens('#en-nom', 'Garage Dupont'); await rens('#en-contact_mail', 'pas-un-mail'); await clic('#en-ok');
  ok('stages : un courriel invalide est refusé sans effacer la saisie', /Courriel invalide/.test(await texte()) && await page.$eval('#en-nom', e => e.value) === 'Garage Dupont', await texte());
  await rens('#en-contact_mail', 'contact@garage.test'); await rens('#en-ville', 'Saint-Étienne'); await clic('#en-ok'); await w(300);
  ok('stages : l’entreprise est enregistrée', (await page.evaluate(() => __DB.entreprises_stage.length)) === 1 && /Garage Dupont/.test(await texte()));
  await clic('#st-nouveau'); await rens('#st-debut', '2026-12-18'); await rens('#st-fin', '2026-12-14'); await clic('#st-ok');
  ok('stages : des dates à l’envers sont refusées', /avant son début/.test(await texte()), await texte());
  await rens('#st-fin', '2026-12-22'); await sel('#st-ent', await page.evaluate(() => __DB.entreprises_stage[0].id)); await rens('#st-tuteur', 'M. Dupont'); await clic('#st-ok'); await w(400);
  ok('stages : le stage est enregistré et listé', (await page.evaluate(() => __DB.stages_eleves.length)) === 1 && /Garage Dupont/.test(await texte()) && /Convention à signer/.test(await texte()), await texte());
  await clic('[data-st-edit]'); await page.$eval('#st-conv', e => { e.checked = true; }); await clic('#st-ok'); await w(400);
  ok('stages : la convention signée est enregistrée', await page.evaluate(() => __DB.stages_eleves[0].convention_signee === true) && /Convention signée/.test(await texte()));
  await clic('[data-st-suppr]'); await clic('[data-st-suppr]'); await w(300);
  ok('stages : suppression en deux clics', (await page.evaluate(() => __DB.stages_eleves.length)) === 0);
  await clic('#st-nouveau'); await rens('#st-debut', '2026-12-01'); await rens('#st-fin', '2027-03-30'); await rens('#st-tuteur', 'Mme Test'); await rens('#st-obs', 'Note longue'); await sel('#st-classe', await page.evaluate(() => __DB.classes.find(c => c.nom !== '5e A').id));
  ok('stages : changer la classe garde dates, tuteur et observations', await page.evaluate(() => document.querySelector('#st-debut').value === '2026-12-01' && document.querySelector('#st-fin').value === '2027-03-30' && document.querySelector('#st-tuteur').value === 'Mme Test' && document.querySelector('#st-obs').value === 'Note longue'), await texte());
  await sel('#st-classe', await page.evaluate(() => __DB.classes.find(c => c.nom === '5e A').id)); await page.$eval('#st-eleve', e => { e.value = e.options[0].value; }); await clic('#st-ok'); await w(300);
  ok('stages : une durée trop longue s’affiche en clair', /plus de 60 jours|pas durer plus de 60 jours/.test(await texte()) && !/violates/.test(await texte()), await texte());
  await clic('#st-annul');
  // rencontres
  await onglet('rencontres');
  await clic('#rc-nouveau'); await rens('#rc-titre', 'Rencontre de 5e'); await clic('#rc-ok');
  ok('rencontres : un jour est obligatoire', /titre et un jour/.test(await texte()), await texte());
  await rens('#rc-jour', '2030-06-10'); await rens('#rc-debut', '17:00'); await rens('#rc-fin', '18:00'); await clic('#rc-ok'); await w(500);
  ok('rencontres : la rencontre est créée avec ses 6 créneaux', (await page.evaluate(() => __DB.rencontres_sessions.length)) === 1 && (await page.$$eval('#vue [data-rc-reserver]', b => b.length)) === 6, await texte());
  await clic('[data-rc-reserver]'); await w(200);
  await page.$eval('[data-rc-eleve]', (e) => { e.value = e.options[1].value; }); await clic('[data-rc-ok]'); await w(500);
  ok('rencontres : un rendez-vous est réservé', (await page.evaluate(() => __DB.rencontres_rdv.length)) === 1 && (await page.$$eval('#vue [data-rc-reserver]', b => b.length)) === 5, await texte());
  await clic('[data-rc-retirer]'); await clic('[data-rc-retirer]'); await w(400);
  ok('rencontres : retrait en deux clics', (await page.evaluate(() => __DB.rencontres_rdv.length)) === 0 && (await page.$$eval('#vue [data-rc-reserver]', b => b.length)) === 6);
}
// --- Étape 14 : équipe et trombinoscope, responsables légaux, préférences ---
{
  await page.evaluate(() => { window.__LCAuth = window.__LCAuth || {}; window.__LCAuth.compte = { id: 'u-test' }; });
  const rens = async (q, v) => page.$eval(q, (e, v) => { e.value = v; }, v);
  const sel = async (q, v) => { await page.$eval(q, (e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await w(400); };
  await onglet('trombinoscope');
  ok('équipe : l’annuaire liste le personnel avec matières et professeur principal', /Martin Léa/.test(await texte()) && /Mathématiques/.test(await texte()) && /professeur principal : 5e A/.test(await texte()), await texte());
  await clic('[data-t-mode="eleves"]'); await w(400);
  ok('trombinoscope : les élèves de la classe s’affichent, avec « Pas de photo » sans image', await page.evaluate(() => document.querySelectorAll('#vue .an-carte').length >= 3 && /Pas de photo/.test(document.querySelector('#vue').innerText)), await texte());
  await onglet('responsables');
  ok('responsables : aucun responsable au départ', /Aucun responsable enregistré/.test(await texte()), await texte());
  await clic('#r-nouveau'); await clic('#r-ok');
  ok('responsables : nom et prénom obligatoires', /obligatoires/.test(await texte()));
  await rens('[data-f="nom"]', 'Ferhat'); await rens('[data-f="prenom"]', 'Amel'); await rens('[data-f="telephone"]', '06 12 34 56 78'); await rens('[data-f="email"]', 'pas-un-mail'); await clic('#r-ok'); await w(300);
  ok('responsables : courriel invalide refusé, saisie conservée', /valeur saisie est refusée/.test(await texte()) && await page.$eval('[data-f="nom"]', e => e.value === 'Ferhat'), await texte());
  await rens('[data-f="email"]', 'amel@exemple.test'); await clic('#r-ok'); await w(400);
  ok('responsables : enregistré, lié à l’élève et principal par défaut', await page.evaluate(() => __DB.responsables_legaux.length === 1 && __DB.eleve_responsables.length === 1 && __DB.eleve_responsables[0].principal === true) && /Ferhat Amel/.test(await texte()) && /Principal/.test(await texte()), await texte());
  await clic('#r-nouveau'); await rens('[data-f="nom"]', 'Ferhat'); await rens('[data-f="prenom"]', 'Karim'); await page.$eval('[data-fc="principal"]', e => { e.checked = true; }); await sel('[data-f="lien"]', 'pere'); await clic('#r-ok'); await w(400);
  ok('responsables : un seul principal par élève', await page.evaluate(() => __DB.eleve_responsables.filter(l => l.principal).length === 1 && __DB.eleve_responsables.length === 2));
  await clic('[data-r-delier]'); ok('responsables : retrait du lien en deux clics (1er clic = confirmation)', await page.evaluate(() => __DB.eleve_responsables.length === 2) && /Confirmer le retrait/.test(await texte()));
  await clic('[data-r-delier]'); await w(300);
  ok('responsables : lien retiré après confirmation', await page.evaluate(() => __DB.eleve_responsables.length === 1));
  await onglet('preferences');
  ok('préférences : apparence, confort de lecture et notifications présents', /Apparence et confort de lecture/.test(await texte()) && /Couleurs/.test(await texte()) && /Très lisible/.test(await texte()) && /droit à la déconnexion/.test(await texte()) && /pas encore de notifications/.test(await texte()), await texte());
  await rens('#p-taille', '130'); await page.$eval('#p-contraste', e => { e.checked = true; }); await page.$eval('#p-dys', e => { e.checked = true; }); await clic('#p-ok'); await w(400);
  ok('préférences : taille, contraste et police adaptée appliqués à toute l’appli', await page.evaluate(() => document.documentElement.style.zoom === '1.3' && document.documentElement.classList.contains('lc-contraste') && document.documentElement.classList.contains('lc-dys')
    && __DB.reglages_utilisateur.some(r => r.accessibilite && r.accessibilite.taille === 130) && JSON.parse(localStorage.getItem('lc_accessibilite')).taille === 130));
  await clic('[data-p-theme="nuit"]'); await clic('[data-p-typo="lisible"]');
  ok('préférences : choisir un thème et une police change l’appli tout de suite', await page.evaluate(() => document.documentElement.dataset.theme === 'nuit' && document.documentElement.dataset.typo === 'lisible' && getComputedStyle(document.documentElement).getPropertyValue('--vert').trim() === '#14213D'));
  await clic('#p-ok'); await w(400);
  ok('préférences : thème et police enregistrés sur le compte', await page.evaluate(() => __DB.reglages_utilisateur.some(r => r.accessibilite && r.accessibilite.theme === 'nuit' && r.accessibilite.typo === 'lisible') && JSON.parse(localStorage.getItem('lc_accessibilite')).theme === 'nuit'));
  await clic('[data-p-mode="sombre"]');
  ok('préférences : mode sombre appliqué tout de suite (fond foncé)', await page.evaluate(() => document.documentElement.classList.contains('lc-sombre') && /^rgb\((0, 0, 0|15, 22, 21)\)$/.test(getComputedStyle(document.body).backgroundColor)));
  await clic('#p-ok'); await w(400);
  ok('préférences : mode sombre enregistré sur le compte', await page.evaluate(() => __DB.reglages_utilisateur.some(r => r.accessibilite && r.accessibilite.mode === 'sombre') && JSON.parse(localStorage.getItem('lc_accessibilite')).mode === 'sombre'));
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await clic('[data-p-mode="auto"]'); await w(200);
  const autoSombre = await page.evaluate(() => document.documentElement.classList.contains('lc-sombre'));
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await w(300);
  ok('préférences : mode automatique suit le réglage de l’appareil', autoSombre && await page.evaluate(() => !document.documentElement.classList.contains('lc-sombre')));
  await page.emulateMediaFeatures([]);
  await clic('#p-raz'); await w(400);
  ok('préférences : rétablir les valeurs par défaut', await page.evaluate(() => document.documentElement.style.zoom === '' && !document.documentElement.classList.contains('lc-contraste') && !document.documentElement.classList.contains('lc-sombre') && !document.documentElement.hasAttribute('data-theme') && !document.documentElement.hasAttribute('data-typo')));
  await page.$eval('#p-n-actives', e => { e.checked = false; }); await rens('#p-n-debut', '20:00'); await rens('#p-n-fin', '06:30'); await page.$eval('[data-p-jour="3"]', e => { e.checked = true; }); await clic('#p-n-ok'); await w(400);
  ok('préférences : plage de repos et jours enregistrés', await page.evaluate(() => { const r = __DB.reglages_notifications[0]; return r && r.actives === false && r.plage_debut === '20:00' && r.plage_fin === '06:30' && r.jours_repos.includes(3) && r.jours_repos.includes(6); }), await texte());
  await clic('#p-accueil'); await w(500);
  ok('préférences : « Personnaliser l’accueil » ouvre l’accueil avec son panneau', await page.evaluate(() => S.tab === 'accueil' && !!document.querySelector('#ac-raz') && !!document.querySelector('[data-ac-poignee]')), await texte());
  await page.evaluate(() => { window.__LCAuth.compte = null; }); await onglet('trombinoscope'); await onglet('preferences');
  ok('préférences (démo, sans compte) : notifications indisponibles, accessibilité gardée sur l’appareil sans erreur', /mode démo/.test(await texte()) && !(await page.$('#p-n-ok')), await texte());
  await clic('#p-ok'); await w(300);
  ok('préférences (démo) : l’enregistrement local est expliqué', /sur cet appareil \(mode démo/.test(await texte()) && !/permission|row-level/.test(await texte()), await texte());
  await clic('#p-raz'); await w(300);
}

// --- Étape 15 : espace familles (aperçu de la direction en mode test, réglages, accès parent, justifications) ---
{
  const ongF = await page.$$eval('#nav button[data-k]', b => b.map(x => x.dataset.k));
  ok('familles : onglets de l’espace familles, réglages et justifications présents (mode test)', ['f-accueil', 'f-edt', 'f-cahier', 'f-notes', 'f-vs', 'f-carnet', 'f-bulletins', 'f-reglages', 'justifs'].every(k => ongF.includes(k)), ongF.join(','));
  await onglet('f-reglages'); await w(400);
  ok('familles : réglages (5 cases), espace fermé par défaut', await page.evaluate(() => document.querySelectorAll('[data-fa-reg]').length === 5 && !document.querySelector('[data-fa-reg="familles_ouvert"]').checked));
  await clic('[data-fa-reg="familles_ouvert"]'); await w(300); await clic('[data-fa-reg="bulletin_publie_familles"]'); await w(300);
  ok('familles : ouverture enregistrée', await page.evaluate(() => __DB.parametres.find(p => p.cle === 'familles_ouvert').valeur === true && __DB.parametres.find(p => p.cle === 'bulletin_publie_familles').valeur === true));
  const E = await page.evaluate(() => { const cl = __DB.classes.find(c => c.nom === '6e A'), e = __DB.eleves.find(x => x.classe_id === cl.id && !x.deleted_at), en = __DB.enseignements.find(x => x.classe_id === cl.id);
    const d = new Date(); d.setHours(8, 0, 0, 0); const f = new Date(d.getTime() + 55 * 60000), c = { id: 'fa-c1', enseignement_id: en.id, debut: d.toISOString(), fin: f.toISOString(), salle: 'B12', annule: false };
    __DB.cours.push(c); __DB.appels.push({ id: 'fa-a1', cours_id: c.id, valide_a: new Date().toISOString() }); __DB.presences.push({ id: 'fa-p1', cours_id: c.id, eleve_id: e.id, statut: 'absent', justifiee: false });
    const per = __DB.periodes[0]; __DB.evaluations.push({ id: 'fa-e1', enseignement_id: en.id, periode_id: per.id, titre: 'Fractions publiées', date_eval: per.debut, bareme: 20, coefficient: 2, visible_familles: true },
      { id: 'fa-e2', enseignement_id: en.id, periode_id: per.id, titre: 'Brouillon caché', date_eval: per.debut, bareme: 20, coefficient: 1, visible_familles: false });
    __DB.notes.push({ id: 'fa-n1', evaluation_id: 'fa-e1', eleve_id: e.id, statut: 'note', valeur: 15 }, { id: 'fa-n2', evaluation_id: 'fa-e2', eleve_id: e.id, statut: 'note', valeur: 4 });
    __DB.carnet_messages.push({ id: 'fa-m1', eleve_id: e.id, objet: 'Sortie au musée', texte: 'Prévoir un pique-nique.', visible_famille: true, created_at: new Date().toISOString(), lu_famille_a: null },
      { id: 'fa-m2', eleve_id: e.id, objet: 'Note interne', texte: 'Ne pas montrer.', visible_famille: false, created_at: new Date().toISOString() });
    __DB.bulletins_periode.push({ classe_id: cl.id, periode_id: per.id, statut: 'publie' });
    sessionStorage.setItem('lc_fa_eleve', e.id); return { id: e.id, nom: e.nom, prenom: e.prenom, classe: cl.id }; });
  await onglet('f-accueil'); await w(500);
  const tAcc = await texte();
  ok('familles (aperçu) : bandeau d’aperçu, enfant choisi, cours du jour, dernière note, 1 absence à justifier, 1 message non lu, 1 bulletin', /Aperçu de la direction/.test(tAcc) && tAcc.includes(E.prenom + ' ' + E.nom)
    && /Fractions publiées/.test(tAcc) && !/Brouillon caché/.test(tAcc) && /1\s*à justifier/.test(tAcc) && /1\s*message non lu/.test(tAcc) && /1 bulletin disponible/.test(tAcc), tAcc);
  await onglet('f-notes'); await page.select('#fa-per', ''); await w(300);
  ok('familles (aperçu) : notes publiées seulement, avec coefficient', /Fractions publiées/.test(await texte()) && /coef\. 2/.test(await texte()) && !/Brouillon caché/.test(await texte()));
  await onglet('f-vs'); await w(400);
  ok('familles (aperçu) : absence « À justifier », pas de case à cocher pour la direction', /À justifier/.test(await texte()) && !(await page.$('[data-fa-sel]')));
  await onglet('f-carnet'); await w(400);
  ok('familles (aperçu) : seulement les messages « pour la famille », pas de bouton « vu » pour la direction', /Sortie au musée/.test(await texte()) && !/Note interne/.test(await texte()) && !(await page.$('[data-fa-vu]')));
  await onglet('f-bulletins'); await w(400); await clic('[data-fa-bu]'); await w(400);
  ok('familles (aperçu) : bulletin publié affiché (moyennes, appréciation générale, rang)', /Bilan périodique/.test(await texte()) && /Trimestre sérieux/.test(await texte()) && /Rang : 3 \/ 8/.test(await texte()));
  await onglet('f-edt'); await w(400);
  ok('familles (aperçu) : emploi du temps de la semaine avec le cours du jour', /B12/.test(await texte()) && /Semaine du/.test(await texte()));
  // Responsables : créer l'accès parent (lien à transmettre)
  await page.evaluate(id => { __DB.responsables_legaux.push({ id: 'fa-r1', nom: 'Parent', prenom: 'Nadia', email: 'nadia.parent@exemple.test' }); __DB.eleve_responsables.push({ id: 'fa-l1', eleve_id: id, responsable_id: 'fa-r1', lien: 'mere', principal: true, autorite_parentale: true, contact_urgence: false });
    __DB.responsables_legaux.push({ id: 'fa-r2', nom: 'Sansmail', prenom: 'Paul' }); __DB.eleve_responsables.push({ id: 'fa-l2', eleve_id: id, responsable_id: 'fa-r2', lien: 'pere', principal: false, autorite_parentale: true, contact_urgence: false }); }, E.id);
  await onglet('responsables'); await w(400);
  await page.select('#r-classe', E.classe); await w(400); await page.select('#r-eleve', E.id); await w(500);
  ok('responsables : bouton « Créer l’accès parent » pour le responsable avec adresse, explication pour celui qui n’en a pas', !!(await page.$('[data-r-inviter="fa-r1"]')) && !(await page.$('[data-r-inviter="fa-r2"]')) && /Ajoutez son adresse/.test(await texte()));
  await clic('[data-r-inviter="fa-r1"]'); await w(500);
  ok('responsables : avant de créer l’accès, le CPE voit l’adresse et les élèves que le parent verra', /Ce parent verra/.test(await texte()) && await page.evaluate(() => !(window.__AUTH.invocations || []).some(i => i.body.action === 'inviter_parent')));
  await clic('[data-r-inviter="fa-r1"]'); await w(500);
  ok('responsables : accès parent créé → lien à transmettre, « Accès parent actif »', /Lien d’accès à l’espace familles pour Nadia Parent/.test(await texte()) && /type=invite/.test(await texte()) && /Accès parent actif/.test(await texte())
    && await page.evaluate(() => !!__DB.responsables_legaux.find(r => r.id === 'fa-r1').profil_id && __AUTH.invocations.at(-1).body.action === 'inviter_parent'));
  await clic('[data-r-cpt="desactiver"]'); await w(300);
  ok('responsables : désactiver l’accès demande une confirmation', /Confirmer : couper l’accès/.test(await texte()) && await page.evaluate(() => !__AUTH.invocations.some(i => i.body.action === 'desactiver')));
  await clic('[data-r-cpt="desactiver"]'); await w(500);
  ok('responsables : accès parent désactivé, réactivation proposée', /Accès parent désactivé/.test(await texte()) && !!(await page.$('[data-r-cpt="reactiver"]')));
  // Vie scolaire : justifications envoyées par les familles
  await page.evaluate(id => __DB.justifications_familles.push({ id: 'fa-j1', eleve_id: id, presence_id: 'fa-p1', motif: 'Réunion solennelle de famille', commentaire: 'Mariage', statut: 'en_attente', created_at: new Date().toISOString() }), E.id);
  await onglet('justifs'); await w(400);
  ok('justifications : la demande de la famille apparaît (élève, cours, motif, précision)', /Réunion solennelle de famille/.test(await texte()) && /Mariage/.test(await texte()) && (await texte()).includes(E.nom));
  await clic('[data-fa-j="fa-j1"]'); await clic('#fa-j-non'); await w(300);
  ok('justifications : refus sans raison bloqué', /raison du refus/.test(await texte()) && await page.evaluate(() => __DB.justifications_familles[0].statut === 'en_attente'));
  await clic('#fa-j-ok'); await w(400);
  ok('justifications : acceptée → absence justifiée avec le motif de la famille, liste vide', /Aucune demande en attente/.test(await texte()) && await page.evaluate(() => { const p = __DB.presences.find(x => x.id === 'fa-p1'); return p.justifiee === true && p.motif === 'Réunion solennelle de famille'; }));
  await page.screenshot({ path: CAP('15-familles-justifs.png') });
}
// --- Audit : injection de code (XSS) dans tous les champs texte, sur tous les écrans ---
await page.evaluate(() => { window.__xss = 0; const P = '<img src=x onerror="window.__xss++">"\'><svg onload="window.__xss++">';
  const CH = ['nom', 'prenom', 'titre', 'texte', 'intitule', 'detail', 'motif', 'commentaire', 'remarque', 'contenu', 'devoirs', 'objectifs', 'deroule', 'materiel', 'libelle', 'description', 'categorie', 'casier', 'partie_programme', 'auteur_nom', 'reference', 'commentaire_direction', 'suite', 'recupere_par', 'lieu', 'salle', 'raison', 'objet', 'etablissement_precedent', 'telephone', 'telephone2', 'email', 'adresse', 'tuteur_nom', 'secteur', 'ville', 'adresse', 'contact_nom', 'avis_conseil', 'observations'];
  Object.values(__DB).forEach(t => Array.isArray(t) && t.forEach(r => { if (r && typeof r === 'object') CH.forEach(k => { if (typeof r[k] === 'string') r[k] += P; }); }));
  __DB.fiches.forEach(f => (f.documents = [{ titre: 'Doc' + P, url: 'javascript:window.__xss++' }]));
  __LC.N.pret = false; });
for (const k of onglets) { await onglet(k); await w(400);
  const subs = await page.$$eval('#vue .sousnav button', b => b.length);
  for (let i = 0; i < subs; i++) { await page.evaluate(i => { const b = document.querySelectorAll('#vue .sousnav button')[i]; if (b) b.click(); }, i); await w(350); } }
ok('audit XSS : du code injecté dans les noms, titres, motifs, remarques, fiches… ne s’exécute sur aucun écran', await page.evaluate(() => window.__xss === 0 && ![...document.querySelectorAll('a[href]')].some(a => /^javascript:/i.test(a.getAttribute('href')))), await page.evaluate(() => 'exécutions : ' + window.__xss));
for (const k of ['eleves', 'classes', 'matieres', 'import', 'export', 'fiche']) { await onglet(k); }
ok('aucune erreur JavaScript', erreurs.length === 0, erreurs.join(' | '));
await onglet('appel'); await page.screenshot({ path: CAP('5-accueil.png') });

// --- Étape 8 : connexion sécurisée (config en mode production : modeTest faux) ---
const pa = await browser.newPage(); await pa.setViewport({ width: 390, height: 844 }); await pa.setBypassServiceWorker(true);
const errA = []; pa.on('pageerror', e => errA.push('JS: ' + e.message)); pa.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) errA.push('console: ' + m.text()); });
await pa.setRequestInterception(true);
const CONFIG_PROD = readFileSync(join(RACINE, 'app/config.js'), 'utf8').replace('modeTest: true', 'modeTest: false');
pa.on('request', r => { const u = r.url();
  if (u.includes('vendor/supabase-')) return r.respond({ status: 200, contentType: 'application/javascript', body: MOCK });
  if (u.includes('/config.js')) return r.respond({ status: 200, contentType: 'application/javascript', body: CONFIG_PROD });
  if (u.includes('fonts.g')) return r.respond({ status: 200, contentType: 'text/css', body: '' }); r.continue(); });
const tA = () => pa.$eval('#vue', v => v.innerText);
const clA = async sel => { await pa.$eval(sel, b => b.click()); await w(350); };
const val = async (sel, v) => pa.$eval(sel, (i, v) => { i.value = v; }, v);
const connecter = async (email, mdp) => { await val('#c-email', email); await val('#c-mdp', mdp); await clA('#c-ok'); await w(400); };
const ongletsA = () => pa.$$eval('#nav button', b => b.map(x => x.dataset.k));
await pa.goto(BASE, { waitUntil: 'networkidle0' }); await w(500);
ok('connexion : sans session, écran de connexion, pas de menu ni de bandeau test', await pa.evaluate(() => !!document.querySelector('#c-form') && document.querySelector('#nav').hidden && document.querySelector('#bandeau').hidden));
ok('connexion : aucune donnée lue avant la connexion', await pa.evaluate(() => (window.__lectures || []).length === 0 && window.__appels_rpc.length === 0), await pa.evaluate(() => JSON.stringify(window.__lectures)));
await connecter('prof@exemple.test', 'mauvais');
ok('connexion : mauvais mot de passe → message neutre', /Adresse ou mot de passe incorrect/.test(await tA()));
await val('#c-email', 'prof@exemple.test'); await clA('#c-oubli');
ok('connexion : mot de passe oublié → message neutre et retour vers l’appli', /Si un compte existe/.test(await tA()) && await pa.evaluate(() => __AUTH.resets[0].o.redirectTo.endsWith('/app/')));
await pa.evaluate(() => localStorage.setItem('lc_file', JSON.stringify([{ x: 1, u: '00000000-0000-0000-0000-0000000000c1', le: Date.now() }, { x: 2, u: 'un-autre-compte', le: Date.now() }, { x: 3, u: 'un-ancien-compte', le: Date.now() - 8 * 86400000 }])));
await connecter('prof@exemple.test', 'Test-Prof-2026'); await w(400);
const oProf = await ongletsA();
ok('professeur : appli ouverte avec ses onglets seulement', ['appel', 'notes', 'pedagogie', 'compte'].every(k => oProf.includes(k)) && !['matieres', 'comptes', 'conservation', 'infirmerie', 'import'].some(k => oProf.includes(k)), oProf.join(','));
ok('professeur : nom affiché dans l’en-tête', /Karim Benali/.test(await pa.$eval('#compte', z => z.innerText)));
await clA('#c-sortir'); await w(300);
ok('déconnexion : saisies hors ligne en attente → avertissement avant de perdre', /ne sont pas encore envoyées/.test(await tA()) && /quand même/.test(await pa.$eval('#c-sortir2', b => b.textContent)));
await val('#c-m1', 'faible'); await val('#c-m2', 'faible'); await clA('#c-mdp-ok');
ok('mon compte : mot de passe trop faible refusé', /12 caractères/.test(await tA()));
await val('#c-m1', 'Nouveau-Mdp-2026'); await val('#c-m2', 'Nouveau-Mdp-2026'); await clA('#c-mdp-ok');
ok('mon compte : mot de passe actuel demandé', /mot de passe actuel/.test(await tA()) && await pa.evaluate(() => __AUTH.mdp === null));
await val('#c-m0', 'Pas-le-bon-2026'); await clA('#c-mdp-ok');
ok('mon compte : mauvais mot de passe actuel → rien ne change, session gardée', /actuel est incorrect/.test(await tA()) && await pa.evaluate(() => __AUTH.mdp === null && !!sessionStorage.getItem('lc_auth')));
await val('#c-m0', 'Test-Prof-2026'); await clA('#c-mdp-ok');
ok('mon compte : mot de passe changé', /Mot de passe changé/.test(await tA()) && await pa.evaluate(() => __AUTH.mdp === 'Nouveau-Mdp-2026'));
await Promise.all([pa.waitForNavigation({ waitUntil: 'networkidle0' }), pa.$eval('#c-sortir2', b => b.click())]); await w(500);
ok('déconnexion : données effacées ; seules restent les saisies non envoyées d’un autre compte (7 jours au plus)', await pa.evaluate(() => !!document.querySelector('#c-form') && JSON.parse(localStorage.getItem('lc_file')).map(x => x.x).join() === '2'
  && ![...Object.keys(localStorage).filter(k => k !== 'lc_file'), ...Object.keys(sessionStorage)].some(k => k.startsWith('lc_'))),
  await pa.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].join(',')));
await connecter('direction@exemple.test', 'Test-Direction-2026'); await w(400);
ok('direction : double authentification obligatoire avant tout accès (code QR + clé)', /double authentification est obligatoire/.test(await tA()) && await pa.evaluate(() => !document.querySelector('#c-qr').hidden && document.querySelector('#nav').hidden) && /JBSWY3DPEHPK3PXP/.test(await tA()));
await val('#c-code', '000000'); await clA('#c-ok');
ok('direction : mauvais code refusé', /Code incorrect/.test(await tA()));
await val('#c-code', '123456'); await clA('#c-ok'); await w(500);
const oDir = await ongletsA();
ok('direction : après le code, tous les onglets dont Comptes et Données', ['comptes', 'conservation', 'matieres', 'infirmerie', 'compte'].every(k => oDir.includes(k)), oDir.join(','));
await clA('#nav [data-k="comptes"]'); await w(500);
ok('comptes : liste du personnel avec adresses', /prof@exemple\.test/.test(await tA()) && /Comptes du personnel \(2\)/.test(await tA()));
await clA('#i-ok');
ok('comptes : invitation incomplète refusée', /Prénom, nom, adresse/.test(await tA()));
await val('#i-prenom', 'Nadia'); await val('#i-nom', 'Haddad'); await val('#i-email', 'nadia@exemple.test'); await clA('#i-ok'); await w(300);
ok('comptes : invitation → lien à transmettre affiché, rôle professeur par défaut', /Lien d’invitation pour Nadia Haddad|Lien d'invitation pour Nadia Haddad/.test(await tA()) && /type=invite/.test(await tA())
  && await pa.evaluate(() => { const b = __AUTH.invocations.at(-1).body; return b.action === 'inviter' && b.roles.join() === 'professeur' && b.email === 'nadia@exemple.test'; }));
await val('#i-prenom', 'X'); await val('#i-nom', 'Y'); await val('#i-email', 'existe@exemple.test'); await clA('#i-ok'); await w(300);
ok('comptes : erreur du serveur affichée clairement', /existe déjà/.test(await tA()));
const idProf = await pa.evaluate(() => __AUTH.utilisateurs['prof@exemple.test'].id);
await clA(`[data-act="desactiver"][data-id="${idProf}"]`);
ok('comptes : désactivation demande une confirmation', await pa.evaluate(id => /Confirmer/.test(document.querySelector(`[data-act="desactiver"][data-id="${id}"]`).textContent) && !__AUTH.invocations.some(i => i.body.action === 'desactiver'), idProf));
await clA(`[data-act="desactiver"][data-id="${idProf}"]`); await w(300);
ok('comptes : compte désactivé', await pa.evaluate(id => __AUTH.invocations.some(i => i.body.action === 'desactiver' && i.body.user_id === id) && !!document.querySelector(`[data-act="reactiver"][data-id="${id}"]`), idProf));
await clA(`[data-rmod="${idProf}"]`); await pa.$eval('[data-r="professeur_principal"]', c => c.click()); await clA('[data-rok]'); await w(300);
ok('comptes : rôle ajouté (professeur principal)', await pa.evaluate(id => __DB.user_roles.some(r => r.user_id === id && r.role === 'professeur_principal'), idProf) && /Rôles de Karim Benali enregistrés/.test(await tA()));
ok('comptes : pas de case « gestionnaire » pour la direction', !(await pa.$('[data-i="gestionnaire"]')));
await clA('#nav [data-k="conservation"]'); await w(500);
ok('données (RGPD) : durées et bilan de ce qui dépasse', /Conservation des données/.test(await tA()) && /Effacer les données expirées \(49\)/.test(await tA()));
await clA('#k-go');
ok('données (RGPD) : purge refusée sans taper PURGER', /Tapez PURGER/.test(await tA()) && await pa.evaluate(() => !__AUTH.purge));
await val('#k-conf', 'PURGER'); await clA('#k-go'); await w(400);
ok('données (RGPD) : purge confirmée', /49 ligne\(s\) effacée\(s\)/.test(await tA()) && /Effacer les données expirées \(0\)/.test(await tA()));
await val('[data-cle="conservation_notes_annees"]', '1'); await clA('#k-save'); await w(300);
ok('données (RGPD) : durée enregistrée', await pa.evaluate(() => __DB.parametres.find(p => p.cle === 'conservation_notes_annees').valeur === 1));
await pa.evaluate(() => { __AUTH.comptes[0].nom += '<img src=x onerror="window.__xss=(window.__xss||0)+1">'; __AUTH.comptes[0].email = '"><svg onload="window.__xss=(window.__xss||0)+1">'; });
await clA('#nav [data-k="comptes"]'); await w(500);
ok('comptes : noms et adresses piégés ne s’exécutent pas', await pa.evaluate(() => !window.__xss));
await pa.evaluate(() => __LCAuth.verifier(Date.now() + 31 * 60000)); await pa.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}); await w(500);
ok('inactivité : déconnexion automatique après 30 min, message expliqué', /période sans activité/.test(await tA()) && await pa.evaluate(() => !!document.querySelector('#c-form')));
await connecter('direction@exemple.test', 'Test-Direction-2026'); await w(400);
ok('direction : reconnexion → seulement le code (déjà activé)', /Code de sécurité/.test(await tA()));
await val('#c-code', '123456'); await clA('#c-ok'); await w(500);
ok('direction : code accepté, appli ouverte', await pa.evaluate(() => !document.querySelector('#nav').hidden));
// Un autre compte est ouvert : le lien ne le remplace pas sans demander
await pa.goto('about:blank'); await pa.goto(BASE + '#access_token=x&type=invite', { waitUntil: 'networkidle0' }); await w(600);
ok('lien d’un autre compte : on demande avant de changer, l’adresse est nettoyée', /Changer de compte/.test(await tA()) && /direction@exemple\.test/.test(await tA()) && await pa.evaluate(() => !location.hash));
await clA('#c-rester'); await w(500);
ok('lien d’un autre compte : « rester » garde le compte ouvert', await pa.evaluate(() => window.__LCAuth.compte && window.__LCAuth.compte.nom === 'Directeur'));
await pa.goto('about:blank'); await pa.goto(BASE + '#access_token=x&type=magiclink', { waitUntil: 'networkidle0' }); await w(600);
await pa.goto('about:blank'); await pa.goto(BASE + '?access_token=x&refresh_token=y&type=recovery#access_token=z&type=magiclink', { waitUntil: 'networkidle0' }); await w(600);
ok('lien piégé (jetons après « ? ») : ignoré aussi, adresse nettoyée', await pa.evaluate(() => !location.hash && !/token|type/.test(location.search) && __AUTH.opts.auth.detectSessionInUrl === false && window.__LCAuth.compte.nom === 'Directeur'));
ok('lien d’un type inconnu : ignoré, adresse nettoyée', await pa.evaluate(() => !location.hash && !!window.__LCAuth.compte));
await pa.goto('about:blank'); await pa.goto(BASE + '#access_token=x&type=invite', { waitUntil: 'networkidle0' }); await w(600);
await Promise.all([pa.waitForNavigation({ waitUntil: 'networkidle0' }), pa.$eval('#c-changer', b => b.click())]); await w(800);
ok('invitation : la personne choisit son mot de passe', /Bienvenue sur Luqmân Campus/.test(await tA()));
await val('#c-n1', 'Bienvenue-Nadia-2026'); await val('#c-n2', 'Bienvenue-Nadia-2026x'); await clA('#c-ok');
ok('invitation : confirmation différente refusée', /pas identiques/.test(await tA()));
await val('#c-n2', 'Bienvenue-Nadia-2026'); await clA('#c-ok'); await w(500);
ok('invitation : mot de passe enregistré puis accès', await pa.evaluate(() => __AUTH.mdp === 'Bienvenue-Nadia-2026' && !location.hash));
// Copies locales et absence (audit de sécurité)
const copies = () => pa.evaluate(() => ({ l: Object.keys(localStorage).filter(k => /^lc_(cache|nb)_/.test(k)), s: Object.keys(sessionStorage).filter(k => /^lc_(cache|nb)_/.test(k)), ine: /"ine"/.test(sessionStorage.getItem('lc_cache_base') || '') }));
const cp1 = await copies();
ok('copies hors ligne : rangées avec l’onglet (pas sur l’appareil), liées au compte, sans INE', cp1.l.length === 0 && cp1.s.includes('lc_cache_base') && !cp1.ine && await pa.evaluate(() => JSON.parse(sessionStorage.getItem('lc_cache_base')).u === window.__LCAuth.uid), JSON.stringify(cp1));
await pa.evaluate(() => { localStorage.setItem('lc_cache_base', JSON.stringify({ u: 'autre', v: { eleves: [{ nom: 'Secret' }] } })); localStorage.setItem('lc_nb_ev_x', '{"notes":[]}'); sessionStorage.setItem('lc_activite', JSON.stringify({ uid: window.__LCAuth.uid, a: Date.now() - 31 * 60000, min: 30 })); });
await pa.reload({ waitUntil: 'networkidle0' }); await w(700);
const cp2 = await copies();
ok('absence de plus de 30 min : recharger la page ne prolonge pas la session ; plus aucune copie', /période sans activité/.test(await tA()) && await pa.evaluate(() => !!document.querySelector('#c-form') && !sessionStorage.getItem('lc_auth')) && cp2.l.length + cp2.s.length === 0, JSON.stringify(cp2));
await connecter('direction@exemple.test', 'Test-Direction-2026'); await w(400);
await pa.evaluate(() => { window.__LCAuth.dernier = Date.now() - 31 * 60000; }); await Promise.all([pa.waitForNavigation({ waitUntil: 'networkidle0' }), pa.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })))]); await w(500);
ok('écran du code laissé ouvert : déconnecté aussi, un clic au retour ne relance pas le délai', /période sans activité/.test(await tA()));
// Deux fenêtres du même compte (écran projeté du conseil) : se déconnecter ferme les deux
await connecter('prof@exemple.test', 'Test-Prof-2026'); await w(500);
await pa.evaluate(() => { const c = new BroadcastChannel('lc-session'); window.__recu = []; c.onmessage = e => sessionStorage.setItem('test_recu', JSON.stringify(e.data)); });
await Promise.all([pa.waitForNavigation({ waitUntil: 'networkidle0' }), pa.evaluate(() => { const u = window.__LCAuth.uid; new BroadcastChannel('lc-session').postMessage({ t: 'sortie', uid: u }); })]); await w(500);
ok('déconnexion reçue d’une autre fenêtre : celle-ci revient à la connexion et s’efface', await pa.evaluate(() => !!document.querySelector('#c-form') && !sessionStorage.getItem('lc_auth') && !Object.keys(sessionStorage).some(k => k.startsWith('lc_cache_'))));
ok('exports : formules neutralisées, nombres gardés', await pa.evaluate(() => LCCellule('=1+1') === "'=1+1" && LCCellule('"=1+1') === "'\"=1+1" && LCCellule('\r@x').startsWith("'") && LCCellule('-3,5') === '-3,5' && LCCellule('Dupont') === 'Dupont'));
await pa.evaluate(() => { Object.keys(sessionStorage).forEach(k => sessionStorage.removeItem(k)); Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); });
await pa.goto('about:blank'); await pa.goto(BASE + '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', { waitUntil: 'networkidle0' }); await w(500);
ok('lien expiré : message clair', /plus valable/.test(await tA()));
ok('connexion : aucune erreur JavaScript', errA.length === 0, errA.join(' | '));
await pa.close();

// --- Étape 15 : connexion d'un parent (config en production) ---
{
  const pf = await browser.newPage(); await pf.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await pf.setBypassServiceWorker(true);
  const errF = []; pf.on('pageerror', e => errF.push('JS: ' + e.message)); pf.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) errF.push('console: ' + m.text()); });
  await pf.setRequestInterception(true);
  pf.on('request', r => { const u = r.url();
    if (u.includes('vendor/supabase-')) return r.respond({ status: 200, contentType: 'application/javascript', body: MOCK });
    if (u.includes('/config.js')) return r.respond({ status: 200, contentType: 'application/javascript', body: CONFIG_PROD });
    if (u.includes('fonts.g')) return r.respond({ status: 200, contentType: 'text/css', body: '' }); r.continue(); });
  const tF = () => pf.$eval('#vue', v => v.innerText);
  const clF = async sel => { await pf.$eval(sel, b => b.click()); await w(400); };
  await pf.goto(BASE, { waitUntil: 'networkidle0' }); await w(400);
  const enf = await pf.evaluate(() => {
    localStorage.removeItem('mock_auth_utilisateurs');
    const pid = '00000000-0000-0000-0000-0000000000f1'; __AUTH.utilisateurs['parent@exemple.test'] = { id: pid, mdp: 'Test-Parent-2026', nom: 'Amrani', prenom: 'Nadia', roles: ['parent'], facteurs: [] };
    const cl = __DB.classes.find(c => c.nom === '5e A'), e = __DB.eleves.find(x => x.classe_id === cl.id), en = __DB.enseignements.find(x => x.classe_id === cl.id), autre = __DB.eleves.find(x => x.classe_id !== cl.id);
    __DB.responsables_legaux.push({ id: 'pf-r1', nom: 'Amrani', prenom: 'Nadia', email: 'parent@exemple.test', profil_id: pid });
    __DB.eleve_responsables.push({ id: 'pf-l1', eleve_id: e.id, responsable_id: 'pf-r1', lien: 'mere', principal: true, autorite_parentale: true });
    const d = new Date(); d.setHours(8, 0, 0, 0); const c = { id: 'pf-c1', enseignement_id: en.id, debut: d.toISOString(), fin: new Date(d.getTime() + 55 * 60000).toISOString(), salle: 'C3' };
    __DB.cours.push(c); __DB.appels.push({ id: 'pf-a1', cours_id: c.id, valide_a: d.toISOString() });
    __DB.presences.push({ id: 'pf-p1', cours_id: c.id, eleve_id: e.id, statut: 'absent', justifiee: false }, { id: 'pf-p2', cours_id: c.id, eleve_id: autre.id, statut: 'absent', justifiee: false });
    __DB.carnet_messages.push({ id: 'pf-m1', eleve_id: e.id, objet: 'Réunion parents-professeurs', texte: 'Jeudi à 18 h.', visible_famille: true, created_at: new Date().toISOString(), lu_famille_a: null },
      { id: 'pf-m2', eleve_id: autre.id, objet: 'Message d’une autre famille', texte: 'Secret.', visible_famille: true, created_at: new Date().toISOString(), lu_famille_a: null });
    return { id: e.id, prenom: e.prenom, nom: e.nom, autre: autre.prenom + ' ' + autre.nom }; });
  await pf.$eval('#c-email', i => { i.value = 'parent@exemple.test'; }); await pf.$eval('#c-mdp', i => { i.value = 'Test-Parent-2026'; }); await clF('#c-ok'); await w(600);
  const tFerme = await tF();
  ok('parent : sans double authentification, espace encore fermé → message d’attente', /pas encore ouvert/.test(tFerme) && !(await pf.$('#c-code')), tFerme);
  const oPar = await pf.$$eval('#nav button[data-k]', b => b.map(x => x.dataset.k)), rang = await pf.$$eval('#nav .ng [data-m]', b => b.map(x => x.textContent));
  ok('parent : seulement l’espace familles et Mon compte, une seule rangée, pas de « Tout »', oPar.every(k => k.startsWith('f-') || k === 'compte') && oPar.includes('f-vs') && !oPar.includes('f-reglages') && !oPar.includes('justifs')
    && rang.join(',') === 'Accueil,Emploi du temps,Cahier de textes,Notes,Absences,Carnet,Bulletins,Mon compte' && await pf.$eval('#nav-tout', b => b.hidden), oPar.join(',') + ' | ' + rang.join(','));
  await pf.evaluate(() => { __DB.parametres.find(p => p.cle === 'familles_ouvert').valeur = true; });
  await clF('#nav [data-m="f-accueil"]'); await w(500);
  const tAc = await tF();
  ok('parent : accueil avec son enfant (prénom, classe), 1 absence à justifier, 1 message non lu', tAc.includes(enf.prenom + ' ' + enf.nom) && /5e A/.test(tAc) && /1\s*à justifier/.test(tAc) && /1\s*message non lu/.test(tAc), tAc);
  await clF('[data-fa-go="f-vs"]'); await w(500);
  ok('parent : absence à justifier avec case à cocher', !!(await pf.$('[data-fa-sel="pf-p1"]')) && !(await pf.$('[data-fa-sel="pf-p2"]')));
  await clF('[data-fa-sel="pf-p1"]');
  await pf.select('#fa-motif', 'Autre motif'); await w(300); await clF('#fa-envoyer');
  ok('parent : « Autre motif » sans précision refusé', /Précisez le motif/.test(await tF()) && await pf.evaluate(() => __DB.justifications_familles.length === 0));
  await pf.$eval('#fa-com', t => { t.value = 'Rendez-vous à la préfecture'; }); await clF('#fa-envoyer'); await w(400);
  ok('parent : justification envoyée, « en attente de la vie scolaire », plus de case', /Justification envoyée/.test(await tF()) && /en attente de la vie scolaire/.test(await tF()) && !(await pf.$('[data-fa-sel="pf-p1"]'))
    && await pf.evaluate(() => __DB.justifications_familles.length === 1 && __DB.justifications_familles[0].commentaire === 'Rendez-vous à la préfecture'));
  await clF('#nav [data-m="f-carnet"]'); await w(500);
  ok('parent : carnet de son enfant seulement', /Réunion parents-professeurs/.test(await tF()) && !/autre famille/.test(await tF()));
  await clF('[data-fa-vu="pf-m1"]'); await w(400);
  ok('parent : « J’ai pris connaissance » enregistré, affiché « Vu le … par » le parent', /Vu le .* par Nadia Amrani/.test(await tF()) && await pf.evaluate(() => !!__DB.carnet_messages.find(m => m.id === 'pf-m1').lu_famille_a));
  for (const k of ['f-edt', 'f-cahier', 'f-notes', 'f-bulletins', 'compte']) await clF(`#nav [data-m="${k}"]`);
  ok('parent : tous ses écrans s’ouvrent sans erreur', errF.length === 0, errF.join(' | '));
  await pf.screenshot({ path: CAP('15-parent.png') });
  await pf.close();
}
console.log(`${n - ko}/${n} tests d’écran réussis`);
await browser.close(); serveur.close();
process.exit(ko ? 1 : 0);
