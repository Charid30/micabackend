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
const { Op } = require('sequelize');
const { RapportHebdo, VeilleMarche } = require('../models');

const INDICATEURS_DEF = [
  { code: 'BRENT',         libelle: 'Brent',            unite: 'USD/baril',  source: 'Platts - Crude Oil',      frequence: 'Hebdomadaire' },
  { code: 'DATED_BRENT',  libelle: 'Dated Brent',      unite: 'USD/baril',  source: 'Platts',                  frequence: 'Hebdomadaire' },
  { code: 'WTI',           libelle: 'WTI',              unite: 'USD/baril',  source: 'Platts',                  frequence: 'Hebdomadaire' },
  { code: 'ESSENCE_FOB',  libelle: 'Essence FOB',       unite: 'USD/tonne',  source: 'Platts Refined Products', frequence: 'Hebdomadaire' },
  { code: 'GASOIL_FOB',   libelle: 'Gasoil 10 ppm FOB', unite: 'USD/tonne', source: 'Platts Refined Products', frequence: 'Hebdomadaire' },
  { code: 'JET_A1',        libelle: 'Jet A1',           unite: 'USD/tonne',  source: 'Platts Aviation',         frequence: 'Hebdomadaire' },
  { code: 'FUEL_OIL',      libelle: 'Fuel Oil',         unite: 'USD/tonne',  source: 'Platts Fuel Oil',         frequence: 'Hebdomadaire' },
  { code: 'GPL',            libelle: 'GPL',              unite: 'USD/tonne',  source: 'Platts LPG',              frequence: 'Hebdomadaire' },
  { code: 'USD_FCFA',      libelle: 'USD/FCFA',         unite: 'FCFA',       source: 'BCEAO',                   frequence: 'Hebdomadaire' },
];

const { getOrCreateRapportSemaine } = require('../utils/rapport.utils');
const { infoSaisie, lignesSaisie, ecrireLigne, frequenceDe, derniereValeur } = require('./frequence.service');

const nombre = (v) => (v === null || v === undefined || v === '' ? null : parseFloat(v));

// Semaine N-1 reprise : prix de la semaine N saisis dans le rapport precedent (code -> prix)
const prixPrecedents = async (rapport) => {
  const prec = await RapportHebdo.findOne({
    where: { del: 0, date_fin: { [Op.lt]: rapport.date_fin } }, order: [['date_fin', 'DESC']], attributes: ['id'],
  });
  const prix = new Map();
  if (!prec) return prix;
  const rows = await VeilleMarche.findAll({ where: { rapport_id: prec.id, del: 0 } });
  derniereValeur(rows, r => r.produit).forEach((r) => {
    const n = nombre(r.prix_semaine_n);
    if (n !== null && n !== 0) prix.set(r.produit, n);
  });
  return prix;
};

// Valeur N-1 retenue : celle deja enregistree cette semaine (eventuelle correction d'un administrateur),
// sinon le prix N de la semaine precedente
const n1Retenu = (stocke, repris) => (stocke !== null && stocke !== 0 ? stocke : repris ?? stocke);

const getSaisieData = async (userId, estAdmin = false) => {
  const rapport = await getOrCreateRapportSemaine(userId);

  const info = await infoSaisie('veille-marche');
  const rows = lignesSaisie(await VeilleMarche.findAll({ where: { rapport_id: rapport.id, del: 0 } }), info.frequence, r => r.produit);
  const idx = {};
  rows.forEach(r => { idx[r.produit] = r; });
  const repris = await prixPrecedents(rapport);

  return {
    rapport: {
      id: rapport.id, annee: rapport.annee, semaine_iso: rapport.semaine_iso,
      date_debut: rapport.date_debut, date_fin: rapport.date_fin, statut: rapport.statut,
    },
    ...info,
    indicateurs: INDICATEURS_DEF.map(ind => {
      const row = idx[ind.code] || {};
      return {
        code:            ind.code,
        libelle:         ind.libelle,
        unite:           ind.unite,
        source:          ind.source,
        frequence:       ind.frequence,
        prix_semaine_n1: n1Retenu(nombre(row.prix_semaine_n1), repris.get(ind.code)),
        prix_semaine_n:  nombre(row.prix_semaine_n),
        // N-1 repris de la semaine precedente : grise pour les utilisateurs, modifiable par un administrateur
        n1_repris:     repris.has(ind.code),
        n1_modifiable: estAdmin || !repris.has(ind.code),
      };
    }),
  };
};

// Prix saisi : vide = pas de valeur ; virgule decimale acceptee (126,974)
const prix = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const saveSaisie = async (rapportId, indicateurs, userId, estAdmin = false) => {
  const rapport = await RapportHebdo.findOne({ where: { id: rapportId, del: 0 } });
  if (!rapport) throw new Error('Rapport introuvable.');
  if (rapport.statut === 'PUBLIE') throw new Error('Ce rapport est déjà publié.');

  const frequence = await frequenceDe('veille-marche');
  const repris = await prixPrecedents(rapport);
  // Un utilisateur ne modifie pas un N-1 repris : on garde la valeur deja enregistree cette semaine
  // (correction d'un administrateur) ou, a defaut, le prix N de la semaine precedente
  const stockes = estAdmin ? new Map() : new Map(
    derniereValeur(await VeilleMarche.findAll({ where: { rapport_id: rapportId, del: 0 } }), r => r.produit)
      .map(r => [r.produit, nombre(r.prix_semaine_n1)]),
  );
  for (const ind of indicateurs) {
    const n1 = !estAdmin && repris.has(ind.code)
      ? n1Retenu(stockes.get(ind.code) ?? null, repris.get(ind.code))
      : prix(ind.prix_semaine_n1);
    const n  = prix(ind.prix_semaine_n);

    await ecrireLigne(VeilleMarche, { rapport_id: rapportId, produit: ind.code },
      { prix_semaine_n1: n1, prix_semaine_n: n, taux_change_usd: 0 }, frequence, userId);
  }
  return { message: 'Veille marché enregistrée avec succès.' };
};

module.exports = { getSaisieData, saveSaisie, prixPrecedents, INDICATEURS_DEF };
