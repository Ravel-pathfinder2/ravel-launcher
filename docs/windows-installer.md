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

## Vérification manuelle des nouvelles versions

Le panneau Paramètres → Mises à jour effectue une vérification volontaire des métadonnées des 30 publications récentes du dépôt public GitHub. Le numéro installé provient du manifeste Rust ; la sélection utilise SemVer et ignore brouillons, tags non conformes, versions non publiées, rétrogradations et préversions pour un client stable. Les demandes réseau sont limitées en durée et en taille, sans redirection ni jeton embarqué. En cas d'erreur réseau ou HTTP, le launcher indique que la vérification est indisponible plutôt que de prétendre être à jour.

Cette étape ne télécharge aucun installateur, n'accepte aucune URL retournée par GitHub et ne valide pas de signature. Le bouton de consultation ouvre uniquement la page officielle des releases. Le contrôle automatique, le manifeste signé, la signature et l'installation restent à réaliser.

## Étape suivante : mises à jour signées

Utiliser le plugin updater Tauri 2 avec un manifeste statique hébergé dans GitHub Releases publiques (HTTPS). Aucun serveur dédié, jeton GitHub embarqué, exécutable de mise à jour maison ou vérification de signature désactivée.

**Préparation uniquement :** la clé publique n'est pas encore configurée et `createUpdaterArtifacts` reste désactivé. Ne jamais générer de clé de production dans un chat, dans un commit ou dans un environnement partagé. Le mainteneur génère et sauvegarde la clé privée et son mot de passe hors du dépôt ; seule la clé publique sera intégrée au client. Les secrets CI ne seront ajoutés qu'après accord et audit.

Exigences avant activation :
- Mettre en place une signature updater vérifiée par le plugin, distincte de la signature Windows Authenticode.
- Manifeste avec version SemVer, notes, date, architecture et URL HTTPS de l'asset signé ; refuser toute signature absente ou invalide.
- Séparer canal stable et canal alpha ; ne jamais servir une alpha à un client stable sans choix explicite. Une release draft n'est pas un canal.
- Vérification volontaire depuis le launcher hors partie ; aucune interruption, téléchargement et redémarrage uniquement après confirmation.
- Vérifier les erreurs réseau, signatures invalides, versions déjà à jour, perte de connexion et refus utilisateur ; rester utilisable hors réseau.
- Ne pas déclencher l'updater sur ZIP portable tant que son comportement n'a pas été validé. Ne pas livrer de binaire auto-mis-à-jour tant que la chaîne de confiance n'est pas opérationnelle.

Références : [installateur Windows Tauri](https://v2.tauri.app/distribute/windows-installer/), [configuration Tauri](https://v2.tauri.app/reference/config/), [updater Tauri](https://v2.tauri.app/plugin/updater/).


