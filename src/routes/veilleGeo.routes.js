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
const { consultation } = require('../utils/consultation');   // ?date= : jour ou semaine passes, lecture seule
const { authorize } = require('../middleware/auth');
const veilleGeoController = require('../controllers/veilleGeo.controller');

router.get('/semaine-courante', authorize('veille-geo', 'READ'), consultation, veilleGeoController.getSaisieData);
router.post('/saisie', authorize('veille-geo', 'WRITE'), veilleGeoController.saveSaisie);

module.exports = router;
