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
// Historique des connexions de tous les comptes (administrateurs) : qui, quand, d'ou, avec quel appareil,
// reussie ou refusee, y compris les essais avec un identifiant inconnu.
const { Op } = require('sequelize');
const cron = require('node-cron');
const { ConnexionUtilisateur, Utilisateur, Agent, IpBannie } = require('../models');
const { libelleNavigateur, CONSERVATION_JOURS } = require('./securite-compte.service');

const JOUR = 86400000;
const jourValide = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : null);

// Client qui n'est pas un navigateur (curl, python-requests, Postman...) : son nom est affiche tel quel
const appareil = (ua) => (ua && !/^(Mozilla|Opera|Dart)\//.test(ua) ? `Outil : ${ua.split(' ')[0].slice(0, 40)}` : libelleNavigateur(ua));

const rechercher = async ({ utilisateur_id, ip, succes, du, au, page = 1, taille = 50 }) => {
  const where = {};
  if (utilisateur_id === 'inconnu') where.utilisateur_id = null;
  else if (Number(utilisateur_id) > 0) where.utilisateur_id = Number(utilisateur_id);
  // Debut d'adresse accepte (« 154.66. ») ; tout autre caractere est retire (pas de joker SQL)
  const adresse = String(ip || '').replace(/[^0-9a-f:.]/gi, '').slice(0, 45);
  if (adresse) where.ip = { [Op.startsWith]: adresse };
  if (succes === '0' || succes === '1') where.succes = Number(succes);
  if (jourValide(du) || jourValide(au)) {
    where.created_at = {};
    if (jourValide(du)) where.created_at[Op.gte] = new Date(`${du}T00:00:00`);
    if (jourValide(au)) where.created_at[Op.lte] = new Date(`${au}T23:59:59`);
  }
  const limite = Math.min(Math.max(parseInt(taille, 10) || 50, 10), 200);
  const p = Math.max(parseInt(page, 10) || 1, 1);
  const recent = { created_at: { [Op.gte]: new Date(Date.now() - JOUR) } };

  const [{ rows, count }, reussies, refusees, adresses, utilisateurs] = await Promise.all([
    ConnexionUtilisateur.findAndCountAll({
      where, order: [['created_at', 'DESC'], ['id', 'DESC']], limit: limite, offset: (p - 1) * limite,
      include: [{
        model: Utilisateur, as: 'utilisateur', attributes: ['username'], required: false,
        include: [{ model: Agent, as: 'agent', attributes: ['nom', 'prenoms'], required: false }],
      }],
    }),
    ConnexionUtilisateur.count({ where: { ...recent, succes: 1 } }),
    ConnexionUtilisateur.count({ where: { ...recent, succes: 0 } }),
    ConnexionUtilisateur.count({ where: recent, distinct: true, col: 'ip' }),
    Utilisateur.findAll({ attributes: ['id', 'username'], where: { del: 0 }, order: [['username', 'ASC']] }),
  ]);
  const ips = [...new Set(rows.map(r => r.ip).filter(Boolean))];
  const bannies = new Set(ips.length
    ? (await IpBannie.findAll({ where: { ip: ips, actif: 1 }, attributes: ['ip'], raw: true })).map(b => b.ip) : []);

  return {
    total: count, page: p, pages: Math.max(Math.ceil(count / limite), 1),
    resume: { reussies, refusees, adresses },
    lignes: rows.map(r => ({
      id: r.id, le: r.created_at, utilisateur: r.utilisateur?.username || null, identifiant: r.identifiant,
      nom: r.utilisateur?.agent ? [r.utilisateur.agent.prenoms, r.utilisateur.agent.nom].filter(Boolean).join(' ') : null,
      succes: !!r.succes, motif: r.motif, ip: r.ip, ip_bannie: bannies.has(r.ip),
      appareil: appareil(r.navigateur), navigateur: r.navigateur,
    })),
    utilisateurs: utilisateurs.map(u => ({ id: u.id, username: u.username })),
  };
};

// Purge chaque nuit a 03h15, y compris les identifiants inconnus et les comptes qui ne se connectent plus
const startPurgeConnexions = () => {
  cron.schedule('0 15 3 * * *', () => {
    ConnexionUtilisateur.destroy({ where: { created_at: { [Op.lt]: new Date(Date.now() - CONSERVATION_JOURS * JOUR) } } })
      .catch(err => console.error('[Connexions] Purge impossible :', err.message));
  }, { timezone: 'Africa/Ouagadougou' });
};

module.exports = { rechercher, startPurgeConnexions };
