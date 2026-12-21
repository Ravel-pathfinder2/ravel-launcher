# Releases Ravel Launcher

## Canal officiel

Une seule page de distribution : [GitHub Releases](https://github.com/Saurusius/ravel-launcher/releases).
`dev` est la branche d'intégration ; `main` est la branche de distribution.
Un numéro de version est partagé par package.json, package-lock.json, Cargo.toml et tauri.conf.json.
Les tags de publication sont de la forme `v0.3.0-alpha.2`, exactement alignés sur cette version.
Ne jamais déplacer un tag de version publié ni substituer un ZIP provenant d'un autre commit.

### Assets Windows x64

- `Ravel-Launcher-Tauri-<version>-windows-x64.zip` : application portable (un seul `Ravel-Launcher.exe`).
- `Ravel-Launcher-Tauri-<version>-windows-x64.zip.sha256` : empreinte du ZIP.
- À partir de 0.3.0-alpha.1 (après validation) : `Ravel-Launcher-Tauri-<version>-windows-x64-setup.exe` et son `.sha256` pour l'installateur utilisateur courant.

Sous Windows, comparer le résultat de `Get-FileHash .\Ravel-Launcher-Tauri-<version>-windows-x64.zip -Algorithm SHA256` à l'empreinte fournie. Les binaires ne sont pas signés ; l'intégrité ne certifie pas l'origine du logiciel. WebView2 Runtime est requis.

## Préparer puis publier

1. Vérifier la licence et les droits des ressources, l'absence de secrets et d'adresses e-mail personnelles dans les sources et le nouvel historique, et la protection des branches avant de rendre le dépôt public. Ne pas modifier CODEXV1.
2. Valider `dev` (tests JS, build React, tests Rust, compilation native et validation manuelle Windows), puis fusionner vers `main` par PR. Vérifier que les versions concordent.
3. Tant que le dépôt est privé, **ne pas lancer de runner GitHub hébergé**. Sur un PC Windows avec Rust, Node 22 et les outils natifs, le build local est possible :
   ```powershell
   npm ci
   npm test
   npm run tauri:ui
   rustup target add x86_64-pc-windows-msvc
   cargo test --release --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-msvc
   npm run package:installer:win
   ```
   Les quatre fichiers sont produits dans `release/`. Les télécharger manuellement comme assets d'un brouillon si nécessaire, en ciblant précisément le commit compilé.
4. Une fois le dépôt public et la PR de stabilisation fusionnée, créer un tag correspondant à la version sur le commit validé de `main`. Le workflow `Windows installer, portable ZIP and Release` vérifie le tag, exécute les tests, compile Tauri et crée une **release en brouillon** avec les quatre assets. Le tag doit exister ; aucun tag ni release existante n'est écrasé par le workflow. Une préversion est marquée comme telle.
5. Contrôler dans GitHub Releases le tag, les notes, les quatre fichiers, les empreintes, l'installation, la désinstallation et le démarrage effectif du programme. Publier le brouillon uniquement après validation ; les versions alpha ne doivent pas être présentées comme stables.

Les PR exécutent les validations sans téléverser de ZIP. Après fusion de la PR de préparation sur `dev`, exécuter le workflow `Tauri Rust desktop` sur `dev` avec l'option `upload_windows_artifact` pour le [test Windows du mode jeu](game-validation.md) ; le ZIP et le setup temporaires sont limités ensemble à 100 Mio et conservés 24 h. Les fichiers intermédiaires de release sont soumis aux mêmes limites. Aucun cache de compilation GitHub Actions n'est utilisé. Le workflow de compilation multiplateforme reste distinct : macOS et Linux sont vérifiés en compilation, sans packages publics. Le release Windows ne doit pas être publié si la validation manuelle échoue. La signature de code et le système de mises à jour restent à traiter.

Voir [installateur Windows](windows-installer.md) pour le protocole de validation et la future chaîne de signature. La version portable 0.2.0-alpha.2 conserve son pipeline initial.
