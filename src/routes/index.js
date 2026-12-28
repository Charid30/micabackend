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
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

router.use('/auth', require('./auth.routes'));
// Decoration du jour : sans compte, car affichee des la page de connexion (code de la fete et message seulement).
// Gardee 5 minutes par le navigateur.
router.get('/decoration', async (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ decoration: await require('../services/decorations.service').enCours() });
});
router.use('/utilisateurs', authenticate, require('./utilisateurs.routes'));
router.use('/agents', authenticate, require('./agents.routes'));
router.use('/directions', authenticate, require('./directions.routes'));
router.use('/entreprises', authenticate, require('./entreprises.routes'));
router.use('/produits', authenticate, require('./produits.routes'));
router.use('/depots', authenticate, require('./depots.routes'));
router.use('/corridors', authenticate, require('./corridors.routes'));
router.use('/fournisseurs', authenticate, require('./fournisseurs.routes'));
router.use('/marketeurs', authenticate, require('./marketeurs.routes'));
router.use('/rapports', authenticate, require('./rapports.routes'));
router.use('/stocks', authenticate, require('./stocks.routes'));
router.use('/chargements', authenticate, require('./chargements.routes'));
router.use('/encours', authenticate, require('./encours.routes'));
router.use('/ventes', authenticate, require('./ventes.routes'));
router.use('/finances', authenticate, require('./finances.routes'));
router.use('/camions', authenticate, require('./camions.routes'));
router.use('/veille-marche', authenticate, require('./veilleMarche.routes'));
router.use('/veille-geo', authenticate, require('./veilleGeo.routes'));
router.use('/achats-traders', authenticate, require('./achatsTraders.routes'));
router.use('/encours-livraison', authenticate, require('./encoursLivraison.routes'));
router.use('/parametres', authenticate, require('./parametres.routes'));
router.use('/frequences', authenticate, require('./frequences.routes'));
router.use('/historique', authenticate, require('./historique.routes'));
router.use('/dashboard', authenticate, require('./dashboard.routes'));
router.use('/recommandations', authenticate, require('./recommandations.routes'));
router.use('/caf-moyen', authenticate, require('./cafMoyen.routes'));
router.use('/centrales', authenticate, require('./centrales.routes'));
router.use('/rdc', authenticate, require('./rdc.routes'));
router.use('/referentiel-stocks', authenticate, require('./referentiel.routes'));
router.use('/profil', authenticate, require('./profil.routes'));
router.use('/notifications', authenticate, require('./notifications.routes'));
router.use('/messages', authenticate, require('./messages.routes'));
// Rafraichissement automatique : flux des signaux d'enregistrement
router.get('/evenements', authenticate, require('../services/temps-reel.service').connecter);
router.use('/administration', authenticate, require('./administration.routes'));
// Impression PDF par Chrome (rapport hebdomadaire, centrales, RDC)
router.use('/pdf', authenticate, require('./pdf.routes'));

module.exports = router;
