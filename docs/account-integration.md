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
- Le profil local MJ n’accorde aucun droit : sa clé doit être celle d’un compte MJ autorisé par Foundry, qui reste responsable de l’autorisation finale.
- Ne transmettre une clé qu'au serveur officiel correspondant, après vérification de l'origine et du compte.
- Aucun changement au CODEXV1. Si le contrat nécessaire n'existe pas, arrêter l'intégration automatique et demander une décision.

## Validation
Tester connexion, refus, expiration, déconnexion, compte joueur seul, compte MJ autorisé, absence de droits et indisponibilité du service. Ces parcours doivent être validés avant d’annoncer une identité Discord native vérifiée.

## Phase 4 — Ravel Connected : premier lot

Le parcours du Codex s’ouvre dans le navigateur système via sa page de connexion officielle. L’utilisateur consent auprès de Discord et le site gère son propre retour et sa session. Ouvrir cette page ne confirme pas une authentification. Les liens du portail peuvent ensuite utiliser le même navigateur (préférence locale enregistrée), où la session peut être réutilisée si elle est toujours valide. Le mode intégré reste disponible ; sa session est indépendante et les navigations inter-origines restent bloquées.

L'action de déconnexion ouvre uniquement la page officielle du Codex dans le navigateur. L'effacement des sessions intégrées n'efface pas celles du navigateur. Les instances personnalisées restent accessibles, mais aucune route d'authentification spécifique ne leur est présumée. Aucun changement dans le Codex ni service supplémentaire.

### Identité Discord native

Application Discord dédiée, identifiant public `1584699688789999739`, configurée comme client public ; retour enregistré : `http://127.0.0.1:53682/callback`. Le port est exclusivement local, ouvert pendant au plus 3 minutes, puis fermé (aucun service d'hébergement). Flux navigateur système, `identify` seul, state aléatoire et PKCE S256 (voir [documentation Discord OAuth2](https://docs.discord.com/developers/topics/oauth2)). Aucun secret client embarqué.

Le processus Rust contrôle méthode, hôte, chemin, state et éventuel issuer ; il échange le code en HTTPS, sans suivre les redirections, vérifie l'identité via `/users/@me` et garde le jeton et le jeton de rafraîchissement dans une entrée distincte du coffre natif. Seuls le nom, l'identifiant et l'avatar PNG validé par le processus natif parviennent à React. La session enregistrée est revalidée à l’ouverture du launcher et en cas de retour de focus, puis périodiquement tant que le portail est affiché, hors jeu et vue intégrée. L'expiration ou un 401 déclenche un rafraîchissement ; une autorisation invalide exige de se reconnecter. L’indisponibilité réseau n’est pas assimilée à une identité vérifiée. L'annulation et le délai d’attente ferment le retour local. La déconnexion tente la révocation distante et supprime le coffre local même si la révocation n’est pas confirmée ; dans ce cas, révoquer manuellement l'application depuis Discord.

L'identité ne confirme **aucune** session Codex ni accès Ravel ou Foundry. Aucune API de session Codex destinée à ce client desktop n'est confirmée : ne pas exporter de cookies, appeler d'API réservée ni réutiliser les secrets du Codex. L'authentification native exige une validation réelle sur les trois systèmes avant distribution.

### Validation du lot
- Profil local disponible sans compte ; connexion et refus restent gérés par le site.
- Tester l'ouverture du navigateur, consentement/annulation, réouverture de Mon profil et du calendrier, expiration et déconnexion côté site.
- Choisir la vue intégrée et vérifier l'isolation, puis un Codex personnalisé sans action de connexion officielle.
- Vérifier Windows, macOS et Linux sur les binaires de test avant toute distribution.

- Tester identité native : consentement, refus, annulation, timeout, port occupé, callback inattendu, coffre verrouillé, expiration/rotation, révocation locale et distante et API Discord hors ligne.

## Premier lancement — Ravel Connected

Après l'animation de lancement, un premier écran demande l'identification Discord avant d'afficher le portail. Une session enregistrée est vérifiée par le coffre et l'API Discord avant de passer à l'étape Codex. L'utilisateur ouvre ensuite le parcours officiel d'authentification Codex dans le navigateur, puis revient au portail ; l'ouverture de cette page ne constitue jamais une confirmation de session. Les raccourcis du portail utilisent le navigateur si le parcours a été ouvert, le Codex conserve l'autorité sur les droits. Le mode intégré reste configurable ; ses cookies demeurent isolés.

Un mode invité explicite permet de jouer sans compte, conformément au périmètre initial. Le choix de fin de parcours est une préférence locale non secrète, et ne vaut jamais preuve d'identité ; la vérification native peut être renouvelée depuis Profil. Sur une installation déjà associée, l'identité est vérifiée au démarrage avant de proposer l'étape Codex. Un profil connecté affiche son nom et éventuellement son avatar dans la navigation, uniquement après confirmation par Discord.

Validation : premier lancement vierge, session enregistrée valide/non valide, annulation et refus Discord, parcours Codex ouvert/refusé, choix invité, redémarrage, erreur navigateur, instance personnalisée, accès Foundry indépendant et absence de transfert de session.

## Navigation contextualisée

Le portail propose des accès directs à Mon profil, Mes quêtes, Calendrier et Paramètres du compte ; les pages utilisent toujours les droits et la session du Codex. Les mondes publics sont accessibles sans passer par l'espace de gestion. En cas de redirection bloquée dans la vue intégrée, l'entrée peut être ouverte dans le navigateur. Statut de session Codex non vérifié : l'ouverture d'une page de connexion ne constitue pas un SSO. Une connexion unique nécessiterait un contrat d'identité et d'échange de session explicitement autorisé par le Codex ; aucune clé d'intégration ni aucun cookie n'est réutilisé par le launcher.

## Profils de jeu Foundry (Windows)

Les utilisateurs enregistrent manuellement leurs accès par profil et serveur officiel. Le launcher tente la connexion sur le formulaire natif de Foundry, sans utiliser les cookies Discord/Codex ni confirmer les droits MJ. Voir [Accès Foundry personnels](secure-storage.md) pour le stockage, la migration et les essais.
