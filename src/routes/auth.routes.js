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
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const v = require('../middleware/validate');
const { echecConnexion } = require('../services/intrusion.service');
const { contexteRequete, journaliserInconnu } = require('../services/securite-compte.service');

// 10 tentatives max / 15 min par IP sur le login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  skipSuccessfulRequests: true,
  // Les tentatives au-dela de la limite comptent pour la detection d'intrusion
  handler: (req, res, next, options) => {
    echecConnexion(req);
    const saisi = typeof req.body?.username === 'string' ? req.body.username : null;
    journaliserInconnu(saisi, 'Trop de tentatives (limite atteinte)', contexteRequete(req));
    res.status(options.statusCode).json(options.message);
  },
});

// 5 changements de mot de passe max / 15 min par IP
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

router.post('/login', loginLimiter, v.login, authController.login);
// Etape 2 de la connexion (double authentification) : meme limitation que la connexion
router.post('/login/2fa', loginLimiter, v.codeDoubleAuth, authController.loginDoubleAuth);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);
router.put('/change-password', authenticate, passwordLimiter, v.changePassword, authController.changePassword);
// Verification du mot de passe (application mobile : activation de l'empreinte) ; meme limite de tentatives
router.post('/verifier-mot-de-passe', authenticate, passwordLimiter, v.doubleAuthMotDePasse, async (req, res) => {
  try { res.json(await require('../services/auth.service').verifierMotDePasse(req.user.id, req.body.mot_de_passe)); }
  catch (err) { require('../utils/http-error').sendError(res, err, 400); }
});
router.put('/force-change-password', authenticate, passwordLimiter, v.forcedChangePassword, authController.forcedChangePassword);

module.exports = router;
