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
// Decorations de fetes : periode d'affichage et message, modifiables par un administrateur
// (Administration > Decorations). Idempotente : les reglages deja faits sont conserves.
module.exports = {
  name: '046_decorations',
  description: 'Décorations de fêtes (Noël, fin d\'année, Tabaski)',
  async up(sequelize) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS decorations (
        code       VARCHAR(20)  NOT NULL PRIMARY KEY,
        actif      TINYINT(1)   NOT NULL DEFAULT 1,
        date_debut DATE         NOT NULL,
        date_fin   DATE         NOT NULL,
        message    VARCHAR(60)  NOT NULL,
        updated_at DATETIME     NULL,
        updated_by INT          NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await sequelize.query(`
      INSERT IGNORE INTO decorations (code, actif, date_debut, date_fin, message) VALUES
        ('annee',   1, '2026-12-27', '2027-01-05', 'Bonne année 2027'),
        ('tabaski', 1, '2027-05-14', '2027-05-19', 'Bonne fête de Tabaski'),
        ('noel',    1, '2027-12-15', '2027-12-26', 'Joyeux Noël')`);
  },
};
