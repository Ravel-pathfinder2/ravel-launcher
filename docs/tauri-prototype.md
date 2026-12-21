# Migration Tauri 2 / Rust — moteur unique

La migration Tauri remplace le prototype statique par l'interface React de Ravel Launcher exécutée sous WebView2 avec un processus natif Rust.

## Portage
- Navigation React, thème Codex, configuration des serveurs officiels, paramètres et fond personnalisé repris.
- Foundry et Codex dans la même fenêtre via Tauri multiwebview (feature Rust `unstable`), barre supérieure de 64 px.
- Sessions WebView2 persistantes mais isolées par identifiant de profil : Foundry et Codex n'utilisent pas les mêmes cookies.
- Navigation plafonnée à une même origine et fenêtres contextuelles/permissions distantes refusées. Des modules Foundry et OAuth Discord peuvent donc être incompatibles.
- Réinitialisation de session et protection des clés par le Gestionnaire d'identifiants Windows : validation pratique encore nécessaire.
- Pas de connexion Discord automatique ni de récupération de clé Codex : il manque un contrat autorisé.
- Les données du profil Electron ne sont **pas automatiquement importées** dans Tauri ; les paramètres locaux doivent être reconfigurés pour l'alpha.

## Compiler sur Windows
1. Installer Node.js 22, Rust stable (cible MSVC), WebView2 Runtime et les outils de build Microsoft C++.
2. `npm ci`
3. `npm run tauri:ui`
4. `cargo build --release --manifest-path src-tauri/Cargo.toml`
5. Ouvrir `src-tauri/target/release/ravel-launcher-tauri.exe`.

Le ZIP GitHub Actions n'est pas signé. Il contient l'exécutable portable et dépend de WebView2 déjà installé. Compiler sur un système Windows propre et tester les quatre serveurs, le hub, le Codex et les modules Foundry avant fusion.

## Validation des performances
Comparer sur le même Windows 11 :
- taille du ZIP Windows Tauri (à comparer aux mesures historiques, sans reconstruire l’ancien moteur) ;
- mémoire de l'exécutable et des sous-processus WebView2/Chromium, avant/après chargement de Foundry ;
- temps de démarrage à froid et charge CPU moyenne ;
- stabilité des gros mondes/modules et authentification.

## Décision de migration
Tauri est désormais l’unique moteur du projet. Les sources, la configuration, les scripts, les dépendances et les tests spécifiques à Electron sont retirés de la branche de développement. L’historique Git reste conservé. La validation en jeu sur les systèmes cibles demeure requise avant distribution. Ne jamais modifier CODEXV1.
