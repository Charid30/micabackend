/* ==================================================================
 *  Auteur : BATIONO Ulrich Rachid Kévin
 *           Expert en Sécurité Informatique
 *           Développeur FullStack
 *           Tel: +226 51 57 82 89 // 66 72 02 32
 *           Whatsapp: +226 51 57 82 89
 *           Mail: bkevin@sonabhy.bf // bationor10@gmail.com
 *  Projet : MICA – SONABHY
 *  Merci
 * ================================================================== */
// Heure exacte, independante de l'horloge du serveur : les codes de double authentification changent
// toutes les 30 secondes, une horloge decalee les ferait tous refuser.
//  - l'heure est lue dans l'en-tete Date de plusieurs sites (HTTPS, aucun envoi de donnees) ; au moins
//    deux sources doivent concorder, sinon la mesure est ignoree
//  - entre deux mesures, le temps ecoule est compte sans l'horloge systeme (qui peut etre modifiee)
//  - sans Internet : horloge du serveur, comme avant
//  - ecart important : Windows est invite a se synchroniser (w32tm /resync), sans changer sa configuration
const { execFile } = require('child_process');
const { performance } = require('perf_hooks');

const SOURCES = ['https://www.google.com/', 'https://www.cloudflare.com/', 'https://github.com/', 'https://www.microsoft.com/'];
const DELAI_REPONSE = 8000;
const TOLERANCE = 5000;              // ecart maximal entre deux sources concordantes
const SEUIL_ALERTE = 30000;          // ecart de l'horloge du serveur signale
const VALIDITE = 24 * 3600000;       // au-dela sans nouvelle mesure : retour a l'horloge du serveur
const INTERVALLE = 15 * 60000;
const REPRISE = 60000;               // apres une mesure impossible
const RESYNC_INTERVALLE = 6 * 3600000;

let repere = null;                   // { base, mesure } : heure exacte = base + performance.now()
let dernierResync = null;
let signale = false;

const lire = async (url) => {
  const avant = performance.now();
  const r = await fetch(url, { method: 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(DELAI_REPONSE) });
  const apres = performance.now();
  const date = Date.parse(r.headers.get('date') || '');
  if (Number.isNaN(date) || Number(r.headers.get('age')) > 0) throw new Error('heure absente');
  return date + 500 - (avant + apres) / 2;      // en-tete a la seconde : milieu de la seconde
};

// Plus grand groupe de sources concordantes (deux au moins) : valeur mediane, sinon null
const concorder = (bases) => {
  const t = [...bases].sort((a, b) => a - b);
  let groupe = [];
  for (let i = 0; i < t.length; i++) {
    const g = t.slice(i).filter((x) => x - t[i] <= TOLERANCE);
    if (g.length > groupe.length) groupe = g;
  }
  return groupe.length >= 2 && groupe.length > t.length / 2 ? groupe[Math.floor(groupe.length / 2)] : null;
};

const mesurer = async () => {
  const r = await Promise.allSettled(SOURCES.map(lire));
  const base = concorder(r.filter((x) => x.status === 'fulfilled').map((x) => x.value));
  if (base === null) return false;
  repere = { base, mesure: performance.now() };
  return true;
};

const valide = () => repere !== null && performance.now() - repere.mesure < VALIDITE;

/** Heure exacte en millisecondes (horloge du serveur si aucune mesure recente) */
const maintenant = () => (valide() ? repere.base + performance.now() : Date.now());

/** Ecart de l'horloge du serveur en secondes : negatif = retard ; null = non mesure */
const ecartSecondes = () => (valide() ? Math.round((Date.now() - maintenant()) / 1000) : null);

const demanderSynchronisation = () => {
  if (process.platform !== 'win32' || process.env.NODE_ENV !== 'production') return;
  if (dernierResync !== null && performance.now() - dernierResync < RESYNC_INTERVALLE) return;
  dernierResync = performance.now();
  execFile('w32tm', ['/resync', '/rediscover'], { timeout: 60000, windowsHide: true }, (err) => {
    console.log(err
      ? '[Heure] Windows n\'a pas pu se synchroniser (droits ou source de temps) : heure à corriger sur le serveur.'
      : '[Heure] Synchronisation demandée à Windows.');
  });
};

const controler = async () => {
  const ok = await mesurer();
  const ecart = ecartSecondes();
  const decalee = ecart !== null && Math.abs(ecart) * 1000 >= SEUIL_ALERTE;
  if (decalee) {
    if (!signale) console.warn(`[Heure] Horloge du serveur en ${ecart < 0 ? 'retard' : 'avance'} de ${Math.abs(ecart)} s : les codes de double authentification utilisent l'heure exacte.`);
    demanderSynchronisation();
  } else if (ok && signale) {
    console.log('[Heure] Horloge du serveur de nouveau à l\'heure.');
  }
  if (ecart !== null) signale = decalee;
  return ok;
};

// Premiere mesure au demarrage (sans le retarder), puis toutes les 15 minutes
const startHeure = () => {
  const tour = async () => {
    let ok = false;
    try { ok = await controler(); } catch (err) { console.error('[Heure]', err.message); }
    setTimeout(tour, ok ? INTERVALLE : REPRISE).unref();
  };
  tour();
};

module.exports = { maintenant, ecartSecondes, mesurer, concorder, startHeure, SEUIL_ALERTE };
