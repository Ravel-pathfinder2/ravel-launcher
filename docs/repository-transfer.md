# Transfert de Ravel Launcher vers l’organisation Ravel

Dépôt actuel : `Saurusius/ravel-launcher`. Destination : `Ravel-pathfinder2/ravel-launcher` (public, licence MIT). Aucune opération sur CODEXV1, aucune infrastructure ni option payante supplémentaire.

## Préparation

- [ ] Fusionner cette préparation sur `dev` après validation de la CI Windows. Ne créer aucun tag de distribution avant le transfert.
- [ ] Vérifier que le compte mainteneur peut créer/transférer un dépôt dans l’organisation et que le nom de destination est libre.
- [ ] Vérifier les règles de protection de `main` et `dev`, les permissions des équipes, les réglages Actions (runners standard gratuits pour un dépôt public, permissions de lecture par défaut) et les budgets de l’organisation.
- [ ] Conserver en sécurité la clé privée Tauri originale et son mot de passe ; ne jamais les inscrire dans le code ou les logs.

## Transfert

Dans les paramètres du dépôt personnel, General → Danger Zone → Transfer ownership ; choisir `Ravel-pathfinder2` et conserver le nom `ravel-launcher` et la visibilité publique. Vérifier la destination et les droits avant confirmation. [Documentation GitHub](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository).

- [ ] Vérifier l’historique, les branches, PR, issues, accès mainteneurs et la visibilité publique après transfert.
- [ ] Contrôler les protections et l’accès en écriture ; restreindre le contournement des règles et les secrets aux mainteneurs et workflows autorisés.
- [ ] Confirmer que les secrets Actions `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` sont accessibles au workflow du dépôt transféré et correspondent à la clé publique embarquée ; recréer uniquement les secrets manquants si nécessaire. Ne pas régénérer la paire de clés.
- [ ] Vérifier l’autorisation des actions GitHub, les contrôles requis et l’accès du connecteur de développement au dépôt transféré.
- [ ] Dans chaque clone local, exécuter `git remote set-url origin https://github.com/Ravel-pathfinder2/ravel-launcher.git`. Ne pas recréer de dépôt à l’ancienne adresse.

## Comportement des binaires et validation

`config/repositories.txt` est la liste des deux seules destinations de compilation : la première est officielle, la seconde est transitoire. Rust, Vite et le générateur de manifeste sélectionnent la destination selon `GITHUB_REPOSITORY` au moment de la compilation ou de la génération. Si cette variable est absente, inconnue ou désigne un fork, la destination officielle est utilisée. Avant le transfert, pour reproduire une compilation locale de transition, définir `GITHUB_REPOSITORY=Saurusius/ravel-launcher` dans le même terminal pour toutes les étapes (PowerShell : `$env:GITHUB_REPOSITORY = 'Saurusius/ravel-launcher'`).

Le choix est intégré au binaire : aucun changement de destination par l’interface, aucune redirection ajoutée aux téléchargements de données et aucune modification des contrôles de signature. Le workflow de publication refuse les tags hors du dépôt officiel. Les builds temporaires précédant le transfert restent compilés pour l’ancien dépôt ; ils devront être remplacés manuellement par un nouveau build (les redirections GitHub ne sont pas un mécanisme de migration des clients). Ne pas distribuer ces builds comme bêta publique.

- [ ] Lancer les validations CI sur `dev` dans l’organisation, puis `Tauri Rust desktop` avec `upload_windows_artifact`.
- [ ] Tester sur Windows le nouveau build : thème, bannière, musique/fond animé, annonces de maintenance, lien Releases et vérification des versions ; confirmer qu’ils utilisent la nouvelle adresse et que les médias locaux restent disponibles hors ligne.
- [ ] Tester la connexion Discord, Codex, les profils Foundry Joueur/MJ et les trois formats Windows. Suivre la [recette de jeu](game-validation.md).
- [ ] Une fois ces tests réussis, promouvoir `dev` vers `main`, préparer un tag de préversion, vérifier le brouillon de release et le manifeste signé `latest.json` (URL du dépôt de l’organisation et signature associée à la version). Valider sur Windows une mise à jour signée réelle avant la distribution stable.

La bêta reste une préversion ; le transfert n’est pas à lui seul une homologation de stabilité. Voir [distribution](releases.md) et [checklist de publication](publication.md).
