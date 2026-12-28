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
// Decorations de fetes : chaque fete s'affiche du premier au dernier jour choisis, puis s'arrete seule.
// Une seule a la fois : deux periodes actives ne peuvent pas se chevaucher.
const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const { aujourdhui } = require('./frequence.service');

const FETES = { noel: 'Noël', annee: 'Fin d\'année', tabaski: 'Tabaski' };
const MESSAGE_MAX = 60;
const CACHE_MS = 60 * 1000;
let cache = null;                 // { le, jour, valeur } : la page de connexion interroge ce service sans compte

const lire = () => sequelize.query(
  `SELECT code, actif, DATE_FORMAT(date_debut, '%Y-%m-%d') AS date_debut, DATE_FORMAT(date_fin, '%Y-%m-%d') AS date_fin, message
     FROM decorations ORDER BY date_debut`, { type: QueryTypes.SELECT });

const lister = async () => {
  const jour = aujourdhui();
  return {
    aujourdhui: jour,
    decorations: (await lire()).filter(d => FETES[d.code]).map(d => ({ ...d, actif: !!d.actif, nom: FETES[d.code] })),
  };
};

/** Decoration du jour : { code, message } ou null. Ne fait jamais echouer la page qui la demande. */
const enCours = async () => {
  const jour = aujourdhui();
  if (cache && cache.jour === jour && Date.now() - cache.le < CACHE_MS) return cache.valeur;
  let valeur = null;
  try {
    const d = (await lire()).find(x => x.actif && FETES[x.code] && x.date_debut <= jour && jour <= x.date_fin);
    valeur = d ? { code: d.code, message: d.message } : null;
  } catch (e) {
    console.error('[Decorations]', e.message);
  }
  cache = { le: Date.now(), jour, valeur };
  return valeur;
};

const dateValide = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const fr = (s) => s.split('-').reverse().join('/');

const modifier = async (code, corps, utilisateurId) => {
  if (!Object.hasOwn(FETES, code)) throw { status: 404, message: 'Décoration introuvable.' };
  const { actif, date_debut: debut, date_fin: fin } = corps || {};
  const message = String(corps?.message ?? '').trim();
  if (typeof actif !== 'boolean') throw { status: 400, message: 'Activation : vrai ou faux attendu.' };
  if (!dateValide(debut) || !dateValide(fin)) throw { status: 400, message: 'Indiquez une date de début et une date de fin.' };
  if (fin < debut) throw { status: 400, message: 'La date de fin doit suivre la date de début.' };
  if (!message || message.length > MESSAGE_MAX) throw { status: 400, message: `Message : 1 à ${MESSAGE_MAX} caractères attendus.` };
  if (actif) {
    const autre = (await lire()).find(d => d.code !== code && FETES[d.code] && d.actif && d.date_debut <= fin && debut <= d.date_fin);
    if (autre) throw { status: 409, message: `Ces dates chevauchent « ${FETES[autre.code]} » (du ${fr(autre.date_debut)} au ${fr(autre.date_fin)}).` };
  }
  await sequelize.query(
    `INSERT INTO decorations (code, actif, date_debut, date_fin, message, updated_at, updated_by) VALUES (:code, :actif, :debut, :fin, :message, NOW(), :par)
     ON DUPLICATE KEY UPDATE actif = VALUES(actif), date_debut = VALUES(date_debut), date_fin = VALUES(date_fin), message = VALUES(message), updated_at = NOW(), updated_by = VALUES(updated_by)`,
    { replacements: { code, actif: actif ? 1 : 0, debut, fin, message, par: utilisateurId } });
  cache = null;
  return lister();
};

module.exports = { lister, enCours, modifier, FETES };
