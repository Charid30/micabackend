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
// Historique des connexions consultable par les administrateurs :
//  - identifiant inconnu : la tentative est enregistree sans compte (utilisateur_id NULL), avec le texte
//    saisi masque (colonne identifiant), car un mot de passe est parfois tape dans ce champ par erreur ;
//  - index sur la date et sur l'adresse IP pour les recherches.
// Idempotente.
const lignes = (sequelize, sql, replacements) => sequelize.query(sql, { replacements, type: sequelize.QueryTypes.SELECT });
const indexExiste = async (sequelize, nom) => (await lignes(sequelize,
  `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'connexions_utilisateurs' AND INDEX_NAME = ? LIMIT 1`, [nom])).length > 0;
const colonneExiste = async (sequelize, nom) => (await lignes(sequelize,
  `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'connexions_utilisateurs' AND COLUMN_NAME = ?`, [nom])).length > 0;

module.exports = {
  name: '044_historique_connexions',
  description: 'Historique des connexions : tentatives avec un identifiant inconnu, recherche par adresse',
  async up(sequelize) {
    if (!await colonneExiste(sequelize, 'identifiant')) {
      await sequelize.query('ALTER TABLE connexions_utilisateurs ADD COLUMN identifiant VARCHAR(30) NULL AFTER utilisateur_id');
    }
    await sequelize.query('ALTER TABLE connexions_utilisateurs MODIFY utilisateur_id INT NULL');
    if (!await indexExiste(sequelize, 'idx_connexions_date')) {
      await sequelize.query('ALTER TABLE connexions_utilisateurs ADD INDEX idx_connexions_date (created_at)');
    }
    if (!await indexExiste(sequelize, 'idx_connexions_ip')) {
      await sequelize.query('ALTER TABLE connexions_utilisateurs ADD INDEX idx_connexions_ip (ip, created_at)');
    }
  },
};
