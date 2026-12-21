# Association du compte Ravel

Le launcher fonctionne sans compte. L'écran Profil indique explicitement que Discord n'est pas associé tant qu'une authentification vérifiée n'existe pas.

## Conditions préalables
- Application Discord autorisée : identifiant client public, URI de retour enregistrée, flux officiellement pris en charge pour un client desktop. Aucun secret client embarqué.
- Interface existante et autorisée associant l'identité Discord au compte Ravel. Ne pas supposer que le pseudo Discord est l'identifiant Foundry.
- Contrat documenté pour obtenir les accès Foundry du compte courant et ses éventuels accès MJ. Ne jamais lire les données d'autres comptes.
- Vérifier le parcours de connexion dans le Codex intégré. Si le fournisseur interdit l'authentification embarquée, ne pas contourner cette restriction.

## Sécurité
- Vérifier l'état OAuth, utiliser PKCE si le flux le permet, vérifier le retour et l'expiration.
- Ne pas stocker de jeton ou clé Foundry dans localStorage, les journaux ou GitHub.
- Stockage des secrets côté processus principal via protection du système, uniquement après consentement.
- Ne présenter le choix MJ que pour un compte MJ explicitement autorisé par le service. Foundry reste responsable de l'autorisation finale.
- Ne transmettre une clé qu'au serveur officiel correspondant, après vérification de l'origine et du compte.
- Aucun changement au CODEXV1. Si le contrat nécessaire n'existe pas, arrêter l'intégration automatique et demander une décision.

## Validation
Tester connexion, refus, expiration, déconnexion, compte joueur seul, compte MJ autorisé, absence de droits et indisponibilité du service. Ces parcours doivent être validés avant d’annoncer une identité Discord native vérifiée.

## Phase 4 — Ravel Connected : premier lot

Le parcours du Codex s’ouvre dans le navigateur système via sa page de connexion officielle. L’utilisateur consent auprès de Discord et le site gère son propre retour et sa session. Ouvrir cette page ne confirme pas une authentification. Les liens du portail peuvent ensuite utiliser le même navigateur (préférence locale enregistrée), où la session peut être réutilisée si elle est toujours valide. Le mode intégré reste disponible ; sa session est indépendante et les navigations inter-origines restent bloquées.

L'action de déconnexion ouvre uniquement la page officielle du Codex dans le navigateur. L'effacement des sessions intégrées n'efface pas celles du navigateur. Les instances personnalisées restent accessibles, mais aucune route d'authentification spécifique ne leur est présumée. Aucun changement dans le Codex ni service supplémentaire.

### Identité Discord native (lot suivant)
La [documentation OAuth2 Discord](https://docs.discord.com/developers/topics/oauth2) décrit l'échange de code avec PKCE S256 (sans secret pour l'échange de code). Il reste à enregistrer une application dédiée au launcher, à vérifier une URI de retour desktop autorisée et à tester le flux réel sur les trois systèmes. Ne jamais réutiliser les secrets ou les identifiants de service du Codex. Demander uniquement le scope `identify`, contrôler state et retour exact, utiliser le coffre natif et séparer identité Discord et session Codex. Le rafraîchissement sans secret exige une application configurée comme client public ; vérifier également le mécanisme de révocation. Aucune API de session Codex destinée à ce client desktop n'est confirmée : ne pas exporter de cookies ni appeler des API réservées aux intégrations.

### Validation du lot
- Profil local disponible sans compte ; connexion et refus restent gérés par le site.
- Tester l'ouverture du navigateur, consentement/annulation, réouverture de Mon profil et du calendrier, expiration et déconnexion côté site.
- Choisir la vue intégrée et vérifier l'isolation, puis un Codex personnalisé sans action de connexion officielle.
- Vérifier Windows, macOS et Linux sur les binaires de test avant toute distribution.
