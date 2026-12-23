# Installation Windows et mises à jour — chantier 0.3.0-alpha.2

## Installateur Windows x64 (à valider)

L'installateur NSIS natif de Tauri est généré avec une configuration dédiée, à partir du même binaire que l'EXE direct et le ZIP portables. macOS/Linux utilisent une configuration de packaging distincte. Le design du launcher et l'identifiant `fr.ravel.launcher.tauri` sont inchangés.

- Installation pour le compte Windows courant ; pas d'élévation administrateur requise pour le launcher lui-même.
- Français et anglais, icône officielle du projet, entrée de désinstallation Windows.
- WebView2 : téléchargement du bootstrapper Microsoft si nécessaire (connexion Internet et permissions système éventuellement nécessaires).
- Aucun service Windows, démarrage automatique, collecte supplémentaire ou dépendance Electron.
- ZIP et setup proviennent du même exécutable x64 ; SHA-256 distincts. Aucune signature Authenticode n'est configurée : l'empreinte ne remplace pas une signature de provenance.

### Compilation locale

Prérequis Windows x64 : Node.js 22, Rust stable, Microsoft C++ Build Tools, WebView2. L'installation du CLI Tauri de packaging est explicitement épinglée à 2.13.1 ; npm le télécharge pendant cette commande si nécessaire. Aucun nouvel abonnement ni clé payante n'est requis pour **générer** le package non signé.

```powershell
npm ci
npm test
rustup target add x86_64-pc-windows-msvc
npm run tauri:ui
cargo test --release --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-msvc
npm run package:installer:win
```

Le script construit le frontend, puis le setup, l’EXE portable et le ZIP à partir du même build Tauri. Les six fichiers (trois formats et leurs empreintes) sont dans `release/`. `npm run package:win` reste disponible pour les formats portables seuls.

### Checklist bloquant la publication

- [ ] Compiler depuis le commit exact de publication.
- [ ] Vérifier les trois empreintes SHA-256.
- [ ] Installer sur un compte Windows de test, sans droits admin.
- [ ] Vérifier le chemin d'installation, le blason, le menu Démarrer et l'expérience FR/EN.
- [ ] Vérifier le comportement avec et sans WebView2.
- [ ] Démarrer, ouvrir une table Foundry de test et exécuter le [protocole de validation du mode jeu](game-validation.md).
- [ ] Tester le profil, stockage sécurisé et persistance ; ne pas utiliser de données réelles.
- [ ] Tester une mise à niveau par réinstallation, puis une désinstallation. Ne pas supprimer de données utilisateur ou d'accès stockés sans consentement.
- [ ] Documenter les avertissements concernant l'absence de signature Authenticode ; ne jamais demander de désactiver les protections.
- [ ] Valider également l’EXE portable direct et le ZIP portable.

La CI de développement compile aussi le setup sans téléverser les binaires sur les PR. Le pipeline de release crée un brouillon seulement après les tests et la compilation ; le mainteneur décide de la publication après cette checklist. Aucun runner hébergé n'est utilisé tant que le dépôt est privé. Les six fichiers Windows temporaires (trois formats et leurs empreintes) sont limités ensemble à 100 Mio pour 24 h. Les signatures updater et Authenticode restent distinctes.

## Recherche et mise à jour de l’application

Au démarrage du portail puis toutes les six heures lorsque le portail est visible, le launcher vérifie les 30 publications récentes de GitHub. Une recherche manuelle reste disponible. La sélection SemVer ignore les brouillons, les rétrogradations et les préversions pour un client stable. Aucun téléchargement de binaire n'est lancé en arrière-plan.

Pour la distribution Windows, l'installation est proposée seulement si un manifeste et une clé publique existent et si le format installé est reconnu comme Windows NSIS x64. Les formats macOS et Linux restent expérimentaux et ne figurent pas dans le manifeste publié. L'EXE et le ZIP portables Windows restent manuels. Les signatures Tauri doivent être valides et liées à la version annoncée. Le client ne reçoit ni secret ni URL d'installation arbitraire. Le joueur confirme l'installation et le redémarrage. Si une session intégrée existe encore (y compris Foundry masqué), terminer la partie, fermer puis rouvrir le launcher avant d'installer.

## Activation par le mainteneur (une seule fois)

Le code et la chaîne de packaging Windows sont préparés ; la clé publique de production est intégrée dans `plugins.updater.pubkey`. Les secrets GitHub Actions correspondants et un test réel de mise à jour signée restent à vérifier. Le pipeline refuse les tags stables si la clé publique est absente. Aucune clé privée ne doit être générée dans un chat ou un environnement partagé.

1. Sur un PC de confiance avec Node.js, générer la paire Tauri en dehors du dépôt :

   ```powershell
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.tauri"
   npm exec --yes --package=@tauri-apps/cli@2.13.1 -- tauri signer generate -w "$env:USERPROFILE\.tauri\ravel.key"
   ```

2. Choisir un mot de passe solide et conserver **la clé privée et son mot de passe dans une sauvegarde sécurisée hors du dépôt**. Ne jamais les partager par chat, courrier ou commit. La perte de la clé empêche de mettre à jour les clients qui lui font confiance.
3. Copier exclusivement le contenu du fichier `ravel.key.pub` dans `src-tauri/tauri.conf.json`, champ `plugins.updater.pubkey`, via une PR.
4. Dans [GitHub → Settings → Secrets and variables → Actions](https://github.com/Ravel-pathfinder2/ravel-launcher/settings/secrets/actions), créer les secrets de dépôt `TAURI_SIGNING_PRIVATE_KEY` (contenu de `ravel.key`) et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Seul le packaging d'un tag validé sur main les utilise.
5. Publier une première version contenant la clé (installation initiale manuelle), puis tester une version supérieure avec une release de préversion. Le pipeline signe le setup NSIS Windows x64 et génère le manifeste statique `latest.json` avec la seule entrée `windows-x86_64`. Il vérifie la présence de la signature liée à la version et crée un brouillon ; la publication reste volontaire.

### Validation avant distribution

- Tester une installation NSIS Windows x64 : mise à jour signée d'une version à la suivante, redémarrage, préservation des préférences. Reporter la validation macOS et Linux à leur propre phase de distribution.
- Vérifier les signatures absentes, modifiées, ou d'une ancienne version, le réseau interrompu, le refus utilisateur, et l'absence de mise à jour en partie ouverte ou masquée.
- Vérifier que le portable n'exécute jamais le setup et que les builds PR ne demandent aucun secret.
- Ne pas désactiver les protections système. La signature d'updater est distincte de la signature Windows Authenticode et de la notarisation Apple.

Références : [installateur Windows Tauri](https://v2.tauri.app/distribute/windows-installer/), [updater Tauri](https://v2.tauri.app/plugin/updater/).
