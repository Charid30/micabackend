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
// Journal d'audit : phrase claire decrivant chaque action (« Saisie des stocks : Depot de Bingo, semaine 45 »).
// Calculee a l'enregistrement avec le corps complet de la requete, et a l'affichage pour les anciennes
// lignes a partir de leur resume (moins de precision : nombre de lignes au lieu du nom des depots).
// Seuls des noms sont repris, jamais une valeur secrete.
const {
  Produit, Depot, Corridor, Fournisseur, Marketeur, Direction, Entreprise, Agent, Utilisateur,
  RapportHebdo, Parametre, IpBannie,
} = require('../models');

// Referentiels : libelle au masculin ou feminin, modele et nom affiche
const parLibelle = (r) => r.libelle;
const ENTITES = {
  produits: { le: 'du produit', Model: Produit, nom: parLibelle },
  depots: { le: 'du dépôt', Model: Depot, nom: parLibelle },
  corridors: { le: 'du corridor', Model: Corridor, nom: parLibelle },
  fournisseurs: { le: 'du fournisseur', Model: Fournisseur, nom: parLibelle },
  marketeurs: { le: 'du marketeur', Model: Marketeur, nom: parLibelle },
  directions: { le: 'de la direction', Model: Direction, nom: r => r.acronyme },
  entreprises: { le: 'de l\'entreprise', Model: Entreprise, nom: r => r.acronyme },
  agents: { le: 'de l\'agent', Model: Agent, nom: r => [r.prenoms, r.nom].filter(Boolean).join(' ') },
  utilisateurs: { le: 'du compte', Model: Utilisateur, nom: r => r.username },
};

// Saisies : titre et champ contenant les lignes envoyees
const SAISIES = {
  stocks: { titre: 'Saisie des stocks', lignes: 'lignes' },
  chargements: { titre: 'Saisie des chargements corridors', lignes: 'corridors', unite: 'corridor' },
  encours: { titre: 'Saisie des dépôts intérieurs', lignes: 'depots', unite: 'dépôt' },
  camions: { titre: 'Saisie des temps d\'attente', lignes: 'sections', unite: 'section' },
  'veille-marche': { titre: 'Saisie de la veille marché', lignes: 'indicateurs', unite: 'indicateur' },
  'veille-geo': { titre: 'Saisie de la veille géopolitique', lignes: 'zones', unite: 'zone' },
  ventes: { titre: 'Saisie des ventes', lignes: 'ventes' },
  finances: { titre: 'Saisie de la trésorerie', lignes: 'lignes' },
  recommandations: { titre: 'Saisie des recommandations' },
  'caf-moyen': { titre: 'Saisie du CAF moyen', lignes: 'entries' },
  'achats-traders': { titre: 'Saisie des achats traders', lignes: 'achats', unite: 'achat' },
  'encours-livraison': { titre: 'Saisie des encours fournisseurs', lignes: 'lignes' },
  centrales: { titre: 'Saisie des centrales SONABEL' },
};

const FIXES = {
  'POST profil/sessions/fermer-autres': 'Fermeture des sessions ouvertes sur les autres appareils',
  'POST administration/etat-systeme/revue-dependances': "Revue des dépendances lancée depuis l'état du système",
  'POST dashboard/saisies/relancer': 'Relance des agents dont une saisie du jour n\'est pas faite',
  'PUT auth/change-password': 'Changement de son mot de passe',
  'PUT auth/force-change-password': 'Changement obligatoire de son mot de passe',
  'PUT profil': 'Modification de ses informations personnelles',
  'POST profil/2fa/initier': 'Début d\'activation de la double authentification',
  'POST profil/2fa/activer': 'Activation de la double authentification',
  'POST profil/2fa/desactiver': 'Désactivation de la double authentification',
  'POST profil/2fa/codes-secours': 'Nouveaux codes de secours',
  'PUT frequences': 'Modification des fréquences de saisie',
  'POST notifications/test': 'Envoi d\'une notification d\'essai',
  'POST notifications/abonnement': 'Activation des notifications sur un navigateur',
  'DELETE notifications/abonnement': 'Désactivation des notifications sur un navigateur',
  'POST administration/sauvegardes': 'Sauvegarde manuelle de la base',
  'PUT administration/securite': 'Modification des réglages de sécurité',
  'PUT referentiel-stocks/depots': 'Modification du référentiel des dépôts (impompable, consommation)',
  'PUT referentiel-stocks/besoins': 'Modification des besoins des dépôts extérieurs',
  'PUT referentiel-stocks/parametres': 'Modification des paramètres du référentiel',
  'PUT referentiel-stocks/densites': 'Modification des densités',
  'POST finances/lignes': 'Ajout d\'une ligne de trésorerie',
};

// Nombre d'elements : tableau du corps, ou « 14 élément(s) » pour une ancienne ligne resumee
const nombre = (v) => (Array.isArray(v) ? v.length : parseInt(/^(\d+) élément/.exec(String(v))?.[1], 10) || 0);
const pluriel = (n, unite = 'ligne') => `${n} ${unite}${n > 1 ? 's' : ''}`;

const nomDe = async (entite, id) => {
  const r = await entite.Model.findByPk(id).catch(() => null);
  return r ? entite.nom(r) : `n° ${id}`;
};

const semaine = async (id) => {
  const r = id ? await RapportHebdo.findByPk(id, { attributes: ['semaine_iso', 'annee'] }).catch(() => null) : null;
  return r ? `semaine ${r.semaine_iso}/${r.annee}` : null;
};

// Depots concernes par une saisie de stocks (lignes reellement renseignees)
const depotsSaisis = async (lignes) => {
  if (!Array.isArray(lignes)) return null;
  const ids = [...new Set(lignes.map(l => l?.depot_id).filter(Boolean))];
  if (!ids.length) return null;
  const depots = await Depot.findAll({ where: { id: ids }, attributes: ['libelle'] });
  return depots.map(d => d.libelle).join(', ');
};

const decrireSaisie = async (cle, corps) => {
  const s = SAISIES[cle];
  const n = s.lignes ? nombre(corps[s.lignes]) : 0;
  const quoi = cle === 'stocks' ? await depotsSaisis(corps.lignes) : null;
  // Saisie datee (centrales) : le jour concerne plutot que la semaine
  if (/^\d{4}-\d{2}-\d{2}$/.test(corps.date)) return `${s.titre} du ${corps.date.split('-').reverse().join('/')}`;
  const sem = await semaine(corps.rapport_id);
  const compte = n ? pluriel(n, s.unite) : null;
  return `${s.titre}${quoi ? ` : ${quoi}` : ''}${[compte, sem].filter(Boolean).length ? ` (${[compte, sem].filter(Boolean).join(', ')})` : ''}`;
};

const decrireReferentiel = async (methode, cle, id, corps) => {
  const e = ENTITES[cle];
  if (methode === 'POST') return `Ajout ${e.le} ${corps.libelle || corps.username || corps.acronyme || corps.nom || ''}`.trim();
  const nom = await nomDe(e, id);
  return `${methode === 'DELETE' ? 'Suppression' : 'Modification'} ${e.le} ${nom}`;
};

const RDC_PAYS = { ghana: 'Ghana', benin: 'Bénin', 'cote-ivoire': 'Côte d\'Ivoire', togo: 'Togo' };
const RDC_OBJETS = { chargements: 'du chargement', receptions: 'de la réception' };

// /rdc/<pays>/etat, /rdc/<pays>/chargements[/id], /rdc/<pays>/receptions[/id], /rdc/<pays>/destinations[/id]
const decrireRdc = (methode, [, pays, objet, id], c) => {
  const nom = RDC_PAYS[pays] || pays;
  if (objet === 'etat') return `Saisie de l'état RDC ${nom}${/^\d{4}-\d{2}-\d{2}$/.test(c.date) ? ` du ${c.date.split('-').reverse().join('/')}` : ''}`;
  if (objet === 'destinations') return `${id ? 'Modification' : 'Ajout'} d'une destination RDC ${nom}${c.libelle ? ` : ${String(c.libelle).slice(0, 80)}` : ''}`;
  const de = RDC_OBJETS[objet];
  if (!de) return null;
  const verbe = methode === 'DELETE' ? 'Suppression' : id ? 'Modification' : 'Ajout';
  const detail = c.bon ? ` (bon ${String(c.bon).slice(0, 40)})` : id ? ` (n° ${id})` : '';
  return `${verbe} ${de} RDC ${nom}${detail}`;
};

/** Phrase decrivant une requete d'ecriture ; null si elle n'est pas connue (libelle generique a l'affichage) */
const decrire = async (methode, chemin, corps, auteurId = null) => {
  const c = corps && typeof corps === 'object' ? corps : {};
  const segments = chemin.replace(/^\/api\//, '').replace(/\/$/, '').split('/');
  const [racine, deux, trois, quatre] = segments;
  const id = segments.find(s => /^\d+$/.test(s));

  const fixe = FIXES[`${methode} ${segments.join('/')}`];
  if (fixe) return fixe;
  if (deux === 'saisie' && SAISIES[racine]) return decrireSaisie(racine, c);
  if (racine === 'rdc') return decrireRdc(methode, segments, c);
  if (racine === 'administration' && deux === 'sauvegardes' && quatre === 'telecharger') {
    const s = await require('../models').Sauvegarde.findByPk(trois).catch(() => null);
    return `Téléchargement de la sauvegarde ${s?.fichier || `n° ${trois}`}`;
  }

  // Fermeture d'une session precise (Mon profil ou administrateur) : appareil et compte concernes
  if ((racine === 'profil' || racine === 'administration') && deux === 'sessions' && id && methode === 'DELETE') {
    const { Session } = require('../models');
    const s = await Session.findByPk(id, { include: [{ model: Utilisateur, as: 'utilisateur', attributes: ['username'] }] }).catch(() => null);
    const app = s ? require('./session.service').appareil(s.navigateur) : null;
    // Mon profil : l'appareil n'est decrit que si la session appartient bien au demandeur
    if (racine === 'profil') return `Fermeture d'une de ses sessions${app && s.utilisateur_id === auteurId ? ` (${app}${s.ip ? `, ${s.ip}` : ''})` : ''}`;
    return `Fermeture d'une session du compte ${s?.utilisateur?.username || `n° ${id}`}${app ? ` (${app})` : ''}`;
  }

  if (racine === 'messages') {
    const m = id ? await require('../models').Message.findByPk(id).catch(() => null) : null;
    const titre = `« ${String(m?.titre || c.titre || `n° ${id}`).slice(0, 100)} »`;
    if (trois === 'lu') return `Message ${titre} marqué comme lu`;
    if (methode === 'DELETE') return `Retrait du message ${titre}`;
    const n = Array.isArray(c.destinataires) ? c.destinataires.length : 0;
    return `Envoi du message ${titre} à ${n} destinataire${n > 1 ? 's' : ''}`;
  }
  if (racine === 'rapports' && id) {
    const sem = await semaine(id);
    const nom = sem ? `du rapport ${sem}` : `du rapport n° ${id}`;
    return methode === 'DELETE' ? `Suppression ${nom}` : `Publication ${nom}`;
  }
  if (racine === 'utilisateurs' && id && trois) {
    const nom = await nomDe(ENTITES.utilisateurs, id);
    if (trois === 'reset-password') return `Réinitialisation du mot de passe du compte ${nom}`;
    if (trois === 'permissions') return `Modification des droits du compte ${nom}`;
  }
  if (racine === 'parametres') {
    if (deux === 'alertes') return 'Modification d\'un seuil d\'alerte';
    const p = await Parametre.findByPk(id).catch(() => null);
    return `Modification du paramètre ${p?.cle || `n° ${id}`}${c.valeur !== undefined ? ` : ${String(c.valeur).slice(0, 80)}` : ''}`;
  }
  if (racine === 'finances' && deux === 'lignes') return `Modification d'une ligne de trésorerie (n° ${id})`;
  if (racine === 'encours-livraison' && deux === 'fournisseurs') return `Ajout du fournisseur ${c.libelle || ''}`.trim();
  if (racine === 'administration') {
    if (deux === 'utilisateurs' && quatre === 'reinitialiser-2fa') return `Réinitialisation de la double authentification du compte ${await nomDe(ENTITES.utilisateurs, id)}`;
    if (deux === 'intrusions' && trois === 'ip') {
      const b = await IpBannie.findByPk(id).catch(() => null);
      return `Déblocage de l'adresse ${b?.ip || `n° ${id}`}`;
    }
    if (deux === 'decorations') {
      const nom = require('./decorations.service').FETES[trois] || trois;
      return `Décoration « ${nom} » : ${c.actif ? `activée du ${c.date_debut} au ${c.date_fin}` : 'désactivée'}`;
    }
    if (deux === 'interims') {
      if (!id) return `Nouvel intérim : ${await nomDe(ENTITES.utilisateurs, c.interimaire_id)} remplace ${await nomDe(ENTITES.utilisateurs, c.titulaire_id)}`;
      return quatre === 'arreter' ? `Fin de l'intérim n° ${id}` : `Modification de l'intérim n° ${id}`;
    }
    if (deux === 'intrusions' && trois === 'compte') return `Réactivation du compte ${await nomDe(ENTITES.utilisateurs, id)}`;
  }
  if (ENTITES[racine] && !trois) return decrireReferentiel(methode, racine, id, c);
  return null;
};

module.exports = { decrire };
