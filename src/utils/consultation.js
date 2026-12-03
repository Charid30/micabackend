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
// Consultation d'un jour ou d'une semaine passes dans les ecrans de saisie (?date=AAAA-MM-JJ) :
// la date voyage avec la requete (AsyncLocalStorage), sans etre passee a chaque service.
//  - rapport : celui qui couvre la date (jamais cree) ;
//  - saisie quotidienne : lignes de ce jour-la ; hebdomadaire / permanente : derniere saisie de cette semaine ;
//  - la reponse porte consultation: true : lecture seule (les enregistrements visent toujours la semaine en cours).
const { AsyncLocalStorage } = require('async_hooks');

const stockage = new AsyncLocalStorage();
const aujourdhui = () => new Date().toISOString().split('T')[0];

/** Jour consulte de la requete en cours (null : saisie du jour) */
const jourConsulte = () => stockage.getStore()?.jour || null;

/** Middleware des routes GET des ecrans de saisie */
const consultation = (req, res, next) => {
  const date = req.query.date;
  const jour = aujourdhui();
  // Toutes les reponses indiquent le jour courant (borne du calendrier) et le mode consultation
  const json = res.json.bind(res);
  res.json = (corps) => json(corps && typeof corps === 'object' && !Array.isArray(corps) && res.statusCode < 400
    ? { ...corps, aujourdhui: jour, consultation: !!stockage.getStore()?.jour, jour_vu: stockage.getStore()?.jour || null }
    : corps);
  if (date === undefined || date === '' || date === jour) return next();
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return res.status(400).json({ message: 'Date invalide.' });
  }
  if (date > jour) return res.status(400).json({ message: 'Les jours à venir ne peuvent pas être consultés.' });
  stockage.run({ jour: date }, next);
};

module.exports = { consultation, jourConsulte };
