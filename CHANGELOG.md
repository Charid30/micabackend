# Journal des versions – Indicateur SONABHY (API)

Numérotation `MAJEUR.MINEUR.CORRECTIF` :
- **majeur** : changement important ou incompatible (ex. structure de la base) ;
- **mineur** : nouvelles fonctionnalités ;
- **correctif** : corrections de bugs.

Chaque version est marquée dans git par une étiquette (`v2.0.0`…). Le backend et la plateforme web
partagent le même numéro majeur.mineur ; le correctif avance séparément quand un seul des deux change. La version s'affiche au démarrage du serveur
(journaux PM2) : `Indicateur SONABHY API v2.0.0 : serveur démarré…`.

Changer de version : `npm version correctif|mineur|majeur` (ou `npm version 2.1.0`), puis
`git push --follow-tags`.

## [2.10.0] – 28/12/2026

### Encours
- Semaine sans saisie : l'écran reçoit les encours et besoins de la dernière semaine renseignée (`reprise_de`).
  Rien n'est écrit en base, ni repris dans les rapports, avant l'enregistrement.

## [2.9.1] – 28/12/2026

### Sécurité
- Dépendances vulnérables mises à jour (revue mensuelle) : `mysql2` 3.27.0, `ws` 8.23.4, `semver` 7.8.6,
  `unzipper` 0.12.5 (utilisé par `exceljs`, imposé par `overrides`), `minimatch` 11.0.28 (développement).

## [2.9.0] – 28/12/2026

### Décorations de fêtes
- Noël, fin d'année et Tabaski : période, message et activation réglables par un administrateur. Chaque
  décoration démarre et s'arrête seule ; deux périodes actives ne peuvent pas se chevaucher.
- Modifications inscrites au journal d'audit.
- Migration `046_decorations`. **Sauvegarder la base avant `npm run migrate`.**

## [2.8.3] – 26/12/2026

### Sauvegardes
- Une sauvegarde complète n'est plus supprimée quand la base ne répond pas au moment d'inscrire le résultat
  (« connect ETIMEDOUT ») : l'inscription est retentée et le fichier est toujours conservé.
- Sauvegarde automatique en échec : nouveaux essais après 10, 30 et 60 minutes.
- Une copie hebdomadaire ou un ménage impossible ne fait plus échouer la sauvegarde ; un disque plein
  n'arrête plus le serveur.

## [2.8.2] – 25/12/2026

### Session
- Fermeture après 15 minutes sans activité au lieu de 30 (paramètre `SESSION_INACTIVITE_MINUTES`, toujours
  modifiable de 5 à 480). Une durée déjà personnalisée est conservée.
- Migration `045_inactivite_15_minutes`. **Sauvegarder la base avant `npm run migrate`.**

## [2.8.1] – 25/12/2026

### Heure exacte
- Les codes de double authentification sont vérifiés avec l'heure exacte, lue sur Internet au démarrage puis
  toutes les 15 minutes (deux sources concordantes au moins) : une horloge de serveur décalée ne les fait
  plus refuser. Sans Internet, l'horloge du serveur est utilisée.
- Écart de 30 secondes ou plus : synchronisation demandée à Windows (`w32tm /resync`) et point à traiter
  dans État du système.

### Double authentification
- Code déjà utilisé (reconnexion dans la minute) : message clair au lieu de « Code incorrect », et l'essai
  ne compte plus pour le verrouillage du compte.
- Code d'un autre moment (horloge du téléphone décalée) : la cause et l'écart sont indiqués dans
  l'historique des connexions. Le code reste refusé.
- Si l'horloge du serveur recule, les nouveaux codes ne sont plus refusés.

## [2.8.0] – 22/12/2026

### Historique des connexions
- `GET /api/administration/connexions` (administrateurs) : connexions réussies et refusées de tous les
  comptes, avec filtres (compte, adresse IP ou début d'adresse, résultat, période) et résumé sur 24 heures.
- Désormais enregistrés aussi : identifiants inconnus (texte saisi masqué, 3 caractères au plus), comptes
  suspendus, comptes verrouillés à l'étape du code, refus par la limite de tentatives.
- Conservation portée de 6 mois à 2 ans, comme le journal d'audit ; purge chaque nuit.
- Journal d'audit : filtre par adresse IP.
- Migration `044_historique_connexions`. **Sauvegarder la base avant `npm run migrate`.**

## [2.7.0] – 03/12/2026

### Écrans de saisie : consultation des jours et semaines passés
- `GET …/semaine-courante?date=AAAA-MM-JJ` (Corridors, Dépôts intérieurs, Temps d'attente, Encours,
  Trésorerie, Recommandations, Veille marché, Veille géopolitique, Ventes) : données du rapport qui
  couvre cette date, sans jamais en créer ; saisie quotidienne = lignes de ce jour-là, hebdomadaire ou
  permanente = dernière saisie de la semaine. Réponse en lecture seule (`consultation: true`) ;
  date future refusée, période sans rapport : 404 « Aucun rapport pour cette période ».

## [2.6.0] – 02/12/2026

### Permissions : plusieurs dépôts pour un même module
- Un utilisateur peut être limité à plusieurs dépôts (ex. saisie des stocks des quatre dépôts extérieurs) :
  une permission par dépôt autorisé ; aucun dépôt = tous les dépôts.
- Migration `043_permissions_plusieurs_depots` : l'index unique des permissions inclut le dépôt
  (`uq_perm` remplacé par `uq_perm_depot`). **Sauvegarder la base avant `npm run migrate`.**

## [2.5.0] – 26/11/2026

### Veille marché : semaine N-1 reprise automatiquement
- La colonne « Semaine N-1 » reprend les prix de la semaine N saisis dans le rapport précédent ;
  les utilisateurs ne saisissent plus que la semaine N.
- Un utilisateur ne peut pas modifier un N-1 repris (la valeur envoyée est ignorée) ; un administrateur
  peut le corriger, et sa correction est conservée lors des enregistrements suivants.
- Sans prix la semaine précédente (nouvel indicateur, première semaine), la case N-1 reste à saisir.
- Rapport PDF et export Excel : à défaut de N-1 enregistré, le prix N de la semaine précédente est utilisé.

## [2.4.1] – 24/11/2026

### Correction – Export Excel du rapport hebdomadaire
- Trois annexes du rapport manquaient dans le fichier Excel ; elles sont ajoutées, avec le même contenu et
  le même ordre que le PDF :
  - onglet **Veille marché** : indicateurs renseignés, semaine N et N-1, variation (formule), tendance
    (hausse en rouge, baisse en vert), source ;
  - onglet **Veille géopolitique** : zone, événement, impact sur l'approvisionnement, niveau de risque ;
  - onglet **Ventes marketeurs** (sorties volumes par marketeur) : quantités par produit, totaux par
    marketeur et par produit en formules.
- L'export s'appuie désormais sur le même calcul que l'aperçu et le PDF (`getApercu`).

## [2.4.0] – 17/11/2026

### Sessions actives
- Migration `042_sessions_appareil` : l'appareil (navigateur ou application mobile) est conservé avec chaque session.
- `GET /profil/sessions`, `DELETE /profil/sessions/:id`, `POST /profil/sessions/fermer-autres` : chacun voit
  les appareils connectés à son compte et ferme ceux qu'il ne reconnaît pas (jamais la session courante).
- `DELETE /administration/sessions/:id` : un administrateur ferme une session de n'importe quel compte.
- La session fermée est refusée dès la requête suivante (« Cette session a été fermée depuis un autre
  appareil ») et son flux temps réel est coupé aussitôt. Chaque fermeture est inscrite au journal d'audit.
- L'application mobile est reconnue (« Application mobile MICA ») dans l'historique des connexions.

### État du système
- `GET /administration/etat-systeme` (administrateurs) : sauvegardes, dernière revue des dépendances,
  espace disque, base (taille, dernière migration, migrations en attente), comptes, sécurité, sessions
  actives et liste des points à traiter. Aucune valeur secrète n'est renvoyée.
- `POST /administration/etat-systeme/revue-dependances` : revue des dépendances à la demande (journalisée).

### Configuration
- `.env.example` : `CORS_ORIGIN` documentée (en production : `https://indicateur.sonabhy.bf`).

 – 16/11/2026

### Relance des retardataires
- `POST /dashboard/saisies/relancer` (droit « Suivi des saisies ») : chaque agent chargé d'une saisie du jour
  non faite (droit d'écriture sur le menu et, pour les stocks, sur le dépôt ; intérims compris) reçoit une
  notification de mise à jour listant ses saisies, plus une notification du navigateur. Les administrateurs
  ne sont pas relancés ; une relance au plus par quart d'heure ; saisies sans agent responsable signalées.
- Inscrite au journal d'audit (« Relance des agents dont une saisie du jour n'est pas faite »).

### Revue mensuelle des dépendances
- Le 1er du mois à 08h00 (`AUDIT_DEPENDANCES_CRON`), `npm audit` de l'API et de la plateforme web
  (`AUDIT_DEPENDANCES_WEB_DIR`) ; résultat inscrit au journal d'audit (auteur « Système ») ;
  vulnérabilité ou revue impossible : notification aux administrateurs.
- Revue du 16/11/2026 : aucune vulnérabilité connue (API et plateforme web).

## [2.2.0] – 16/11/2026

### Messages ciblés
- Migration `041_messages` : tables `messages` et `messages_destinataires` (une ligne par destinataire,
  avec l'accusé de lecture : date, heure, adresse). **Sauvegarder la base avant `npm run migrate`.**
- `POST /messages` (administrateurs) : envoi d'un message (titre 150 caractères, texte 2 000) à un ou
  plusieurs comptes ; `GET /messages` : 100 derniers envois et accusés de lecture ; `DELETE /messages/:id` :
  retrait (le message n'est plus présenté à ceux qui ne l'ont pas lu).
- `GET /messages/a-lire` et `POST /messages/:id/lu` : messages non lus du compte connecté et accusé de
  lecture (le premier clic fait foi).
- Temps réel : le destinataire connecté reçoit le message aussitôt (signal ciblé `message-recu`) ; l'écran
  de suivi des administrateurs se met à jour à chaque lecture.
- Journal d'audit : envoi, accusé de lecture et retrait décrits avec le titre du message.

### Corrections
- Associations des messages déclarées sans contrainte côté modèle : déclarées avec, elles formaient un
  cycle qui faisait passer `sequelize.sync()` en mode « alter » au démarrage.

## [2.1.1] – 16/11/2026

### Droits
- Nouveau droit « Suivi des saisies » (`suivi-saisies`), attribué compte par compte (jamais par un profil
  type) : il remplace le droit Tableau de bord pour `GET /dashboard/saisies`.

## [2.1.0] – 13/11/2026

### Tableau de bord
- Comparaison avec la semaine précédente : autonomies moyennes, camions chargés et taux de réalisation
  de la semaine N-1 ; stock et autonomie N-1 de chaque produit (`GET /dashboard/synthese` → `comparaison`).

### Suivi des saisies (nouveau)
- `GET /dashboard/saisies?jours=7` (droit Tableau de bord, 31 jours au plus) : grille par dépôt et par menu
  des saisies quotidiennes (à l'heure, après l'heure du rappel, en retard, manquante, non attendue),
  état des saisies hebdomadaires de la semaine en cours, dernières saisies du journal d'audit.

### Historique
- Export Excel des saisies d'une période (`GET /historique/export?debut=&fin=`, un an au plus) :
  synthèse hebdomadaire des stocks intérieurs, puis stocks, dépôts intérieurs, corridors et ventes,
  chaque saisie avec son auteur et son heure. Onglets selon les droits du compte ; un compte limité à
  certains dépôts n'exporte que leurs stocks.

## [2.0.0] – 12/11/2026

Première version numérotée. Elle regroupe tout ce qui a été construit depuis le 02/10/2026.

### Application mobile
- Alertes du compte selon les droits : stocks sous le seuil, saisies du jour à faire, sécurité, rapport publié.
- PDF d'un rapport fabriqué par le serveur (même document que la plateforme), gardé dès la publication.
- Notifications push sur les téléphones (Firebase Cloud Messaging) : mêmes messages que le navigateur.
- Vérification du mot de passe pour activer le déverrouillage par empreinte.
- Tableau de bord : stock national, évolution, ventes par jour.

### Saisie et rapports
- Saisie quotidienne, hebdomadaire ou permanente selon le menu (paramétrable).
- Stocks des dépôts intérieurs et extérieurs, autonomie, référentiel ; consultation des jours précédents en lecture seule.
- Corridors, dépôts intérieurs, temps d'attente, veilles marché et géopolitique, achats traders, encours,
  ventes, trésorerie paramétrable, recommandations, CAF moyen, Centrale SONABEL.
- RDC : Ghana, Bénin, Côte d'Ivoire et Togo (stocks, camions, chargements, réceptions, destinations).
- Rapport hebdomadaire au format REPORTING, publié chaque vendredi (rattrapage si le serveur était arrêté).
- PDF générés par le serveur (Times New Roman 12, justifié, nom de la personne en pied de page) ; export Excel.
- Historique, tableau de bord, situation avec l'État.

### Comptes et sécurité
- Droits par module et par dépôt, intérims, profil, expiration du mot de passe, double authentification.
- Sessions révocables et fermeture après inactivité ; mots de passe hachés (coût 12).
- Journal d'audit ; détection d'intrusion avec bannissement automatique (y compris les sondes visant le site).
- Sauvegardes automatiques de la base, téléchargeables par l'administrateur.
