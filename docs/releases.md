# Releases Ravel Launcher

## Canal officiel

Les tags de publication sont réservés au dépôt officiel de l’organisation. Le processus de transfert et la compilation de transition sont décrits dans [la recette de migration](repository-transfer.md).

Une seule page de distribution : [GitHub Releases](https://github.com/Ravel-pathfinder2/ravel-launcher/releases).
`dev` est la branche d'intégration ; `main` est la branche de distribution.
Un numéro de version est partagé par package.json, package-lock.json, Cargo.toml et tauri.conf.json.
Les tags de publication sont de la forme `v0.3.0-beta.1`, exactement alignés sur la version du code. Pour cette première bêta, vérifier le package Windows et les signatures du brouillon avant toute publication volontaire.
Ne jamais déplacer un tag de version publié ni substituer un ZIP provenant d'un autre commit.

### Périmètre de la première version stable (V1.0)

- **Windows x64 uniquement** : EXE portable, installateur NSIS et ZIP facultatif, avec leurs empreintes ; validation réelle de la connexion Discord, des intégrations Codex et Foundry, des sessions, de l'installation et des mises à jour signées.
- **Après la V1.0** : stabilisation et distribution officielle de macOS (Intel et Apple Silicon) et de Linux après validation native. Ces cibles restent expérimentales et ne constituent pas des critères de validation de la première version stable.
- Conserver Tauri 2, Rust, React et TypeScript, sans surcoût ni modification de CODEXV1.

Le workflow de release est dédié à Windows x64, y compris pour les préversions. Il ne demande aucun runner macOS ou Linux et ne distribue aucun paquet Unix. Les vérifications Unix restent possibles sur demande dans le workflow desktop, sans bloquer la V1.0. Les contrôles Windows et communs restent obligatoires.

### Fichiers à télécharger

Le pipeline de release prépare exclusivement les trois formats Windows x64 suivants :

Dans GitHub Releases, choisir le fichier correspondant à son système (préfixe `Ravel-Launcher-Tauri-<version>-`) :

| Système | Fichier principal | Alternatives |
| --- | --- | --- |
| Windows x64 | `windows-x64.exe` — exécutable portable direct | `windows-x64-setup.exe` (NSIS), `windows-x64.zip` |

Chaque fichier possède son `.sha256`. Le SHA-256 vérifie l'intégrité, pas la provenance. Les paquets Windows ne sont pas signés Authenticode ; Windows peut afficher un avertissement ou bloquer leur lancement. Ne pas désactiver les protections système. WebView2 Runtime est requis sous Windows. Pas de paquet Windows ARM à ce stade. Les DMG et AppImage éventuellement préparés par les jobs expérimentaux Unix ne sont pas publiés.

## Préparer puis publier

Les étapes suivantes s'appliquent aux préversions et à la distribution stable Windows x64. La préparation d'un brouillon n'est pas une publication.

1. Vérifier la licence, les droits des ressources, l'absence de secrets et d'adresses e-mail personnelles dans les sources, et les protections de branches. Ne pas modifier CODEXV1.
2. Sur un dépôt public, une PR modifiant la distribution et fusionnée dans `dev` déclenche le workflow [Tauri Rust desktop](https://github.com/Ravel-pathfinder2/ravel-launcher/actions/workflows/tauri-prototype.yml). Les artefacts sont conservés pendant 24 h. Après fusion de la [PR #28](https://github.com/Ravel-pathfinder2/ravel-launcher/pull/28), les PR et pushes concernés valident Windows x64 sans lancer de jobs Unix ; les PR ne conservent pas d'artefacts. Une exécution manuelle avec `validate_unix` permet les validations facultatives Linux et macOS Intel et la compilation croisée Apple Silicon. Pour obtenir seulement les paquets Windows, cocher `upload_windows_artifact`. L'option expérimentale `upload_distribution` produit aussi les paquets Unix et utilise un runner Apple Silicon natif, avec tests Rust et DMG obligatoires ; elle n'est pas utilisée par le workflow de release. Une compilation croisée ne constitue pas une validation native.
3. Valider les trois formats sur Windows x64 (démarrage, intégrations, plein écran, glisser-déposer, retour, stockage des sessions), ainsi que l'installation et la désinstallation NSIS ; voir [mode jeu](game-validation.md) et [Windows](windows-installer.md). Tester en particulier les avertissements de signature sans contourner les protections.
4. Promouvoir `dev` vers `main` par PR après validation. Activer le workflow de release s'il était désactivé. Créer un tag `v<version>` exactement aligné sur la version du commit validé de `main`. Le workflow [Ravel Launcher — Windows Release](https://github.com/Ravel-pathfinder2/ravel-launcher/actions/workflows/windows-portable.yml) réutilise le pipeline natif Windows et crée uniquement un brouillon de release avec les trois paquets Windows et leurs trois empreintes (plus la signature du setup NSIS et `latest.json` si la clé est configurée). Une préversion est marquée comme telle. Un tag stable sans clé publique d'updater est refusé ; une préversion non signée ne permet que l'installation manuelle. Aucun tag n'est créé ou déplacé automatiquement, aucune release existante n'est écrasée.
5. Contrôler le tag, les notes et les fichiers du brouillon, puis publier manuellement uniquement après validation. Les joueurs téléchargent alors directement le fichier choisi, sans passer par Actions.

Les artefacts Windows sont limités à 100 Mio au total, les paquets Unix expérimentaux à 200 Mio chacun, et leur rétention à un jour. Aucun cache de compilation Actions ni service payant supplémentaire n'est prévu. Tant que le dépôt est privé, ne pas lancer de runner hébergé. Un build local reste possible sur le système cible : `npm ci`, puis `npm run package:installer:win` sous Windows ou `bash scripts/package-tauri-unix.sh` sur macOS/Linux avec les outils Tauri natifs. Les fichiers sont générés dans `release/`.

L'updater natif utilise le manifeste `latest.json` de la version sélectionnée, non celui de la dernière release globale. Avec la clé publique configurée, chaque tag validé doit produire la signature du setup NSIS Windows x64 liée à sa version et le manifeste contenant exclusivement `windows-x86_64` ; un fichier manquant, une empreinte invalide, une signature absente ou d'une autre version, ou un fichier inattendu empêche la création du brouillon. Une clé privée correspondante doit être configurée dans les secrets GitHub Actions. Les PR et builds de test restent sans secret de signature. Voir [activation et essais](windows-installer.md). La signature d'updater ne remplace ni Authenticode ni la notarisation Apple.
