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
Tester connexion, refus, expiration, déconnexion, compte joueur seul, compte MJ autorisé, absence de droits et indisponibilité du service. Aucun de ces parcours n'est implémenté par cette PR.
