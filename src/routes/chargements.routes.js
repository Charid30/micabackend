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
const chargementsController = require('../controllers/chargements.controller');

router.get('/semaine-courante', authorize('corridors', 'READ'), consultation, chargementsController.getSaisieData);
router.post('/saisie', authorize('corridors', 'WRITE'), chargementsController.saveSaisie);

module.exports = router;
