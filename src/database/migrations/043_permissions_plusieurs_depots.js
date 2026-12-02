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
// Permissions par depot : un utilisateur peut etre limite a plusieurs depots pour un meme module
// (ex. saisie des stocks des quatre depots exterieurs) ; une ligne par depot autorise.
const colonnes = async (sequelize, nom) => (await sequelize.query(
  `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'permissions' AND INDEX_NAME = ? ORDER BY SEQ_IN_INDEX`,
  { replacements: [nom], type: sequelize.QueryTypes.SELECT })).map(c => c.COLUMN_NAME);

module.exports = {
  name: '043_permissions_plusieurs_depots',
  description: 'Permissions : plusieurs dépôts autorisés pour un même module',
  async up(sequelize) {
    if ((await colonnes(sequelize, 'uq_perm_depot')).length) return;
    // Nouvel index cree dans la meme instruction : la cle etrangere sur utilisateur_id s'appuie sur l'index unique
    const ancien = (await colonnes(sequelize, 'uq_perm')).length ? ', DROP INDEX uq_perm' : '';
    await sequelize.query(`ALTER TABLE permissions ADD UNIQUE KEY uq_perm_depot (utilisateur_id, module, action, depot_id)${ancien}`);
  },
};
