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
// Fermeture de la session apres 15 minutes sans activite (30 auparavant).
// Une duree deja personnalisee (autre que 30) est conservee. Reste modifiable dans les parametres.
module.exports = {
  name: '045_inactivite_15_minutes',
  description: 'Session fermée après 15 minutes sans activité (30 auparavant)',
  async up(sequelize) {
    await sequelize.query(
      `INSERT IGNORE INTO parametres (cle, valeur, description) VALUES
       ('SESSION_INACTIVITE_MINUTES', '15', 'Fermeture de la session après ce nombre de minutes sans activité (5 à 480)')`);
    await sequelize.query(`UPDATE parametres SET valeur = '15' WHERE cle = 'SESSION_INACTIVITE_MINUTES' AND TRIM(valeur) = '30'`);
  },
};
