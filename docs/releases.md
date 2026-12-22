# Releases Ravel Launcher

## Canal officiel

Une seule page de distribution : [GitHub Releases](https://github.com/Saurusius/ravel-launcher/releases).
`dev` est la branche d'intégration ; `main` est la branche de distribution.
Un numéro de version est partagé par package.json, package-lock.json, Cargo.toml et tauri.conf.json.
Les tags de publication sont de la forme `v0.3.0-alpha.2`, exactement alignés sur cette version.
Ne jamais déplacer un tag de version publié ni substituer un ZIP provenant d'un autre commit.

### Périmètre de la première version stable (V1.0)

- **Windows x64 uniquement** : EXE portable, installateur NSIS et ZIP facultatif, avec leurs empreintes ; validation réelle de la connexion Discord, des intégrations Codex et Foundry, des sessions, de l'installation et des mises à jour signées.
- **Après la V1.0** : stabilisation et distribution officielle de macOS (Intel et Apple Silicon) et de Linux après validation native. Ces cibles restent expérimentales et ne constituent pas des critères de validation de la première version stable.
- Conserver Tauri 2, Rust, React et TypeScript, sans surcoût ni modification de CODEXV1.

Le workflow de distribution actuel est encore multiplateforme et exige ses six paquets. Avant la V1.0, adapter les workflows et les vérifications requises de façon à rendre la distribution Windows indépendante des jobs Unix, sans supprimer les garde-fous Windows. Les builds Unix peuvent rester des vérifications expérimentales non bloquantes pour la V1.0. Ne pas publier tel quel un brouillon multiplateforme pour la première version stable.

### Fichiers à télécharger

Le tableau ci-dessous décrit les formats préparés par le pipeline de préversion existant. Seuls les formats Windows x64 sont prévus pour la V1.0 ; les autres restent expérimentaux.

Dans GitHub Releases, choisir le fichier correspondant à son système (préfixe `Ravel-Launcher-Tauri-<version>-`) :

| Système | Fichier principal | Alternatives |
| --- | --- | --- |
| Windows x64 | `windows-x64.exe` — exécutable portable direct | `windows-x64-setup.exe` (NSIS), `windows-x64.zip` |
| macOS Apple Silicon | `macos-arm64.dmg` | — |
| macOS Intel | `macos-x64.dmg` | — |
| Linux x64 | `linux-x64.AppImage` | — |

Chaque fichier possède son `.sha256`. Le SHA-256 vérifie l'intégrité, pas la provenance. Les versions alpha ne sont ni signées Authenticode ni notariées Apple ; macOS et Windows peuvent bloquer leur lancement. Ne pas désactiver les protections système. WebView2 Runtime est requis sous Windows ; Linux est compilé sur Ubuntu 22.04 pour limiter les incompatibilités avec les distributions plus anciennes, sans garantir toutes les distributions (FUSE et dépendances système notamment). Pas de paquet Linux ARM ni Windows ARM à ce stade.

## Préparer puis publier

Les étapes ci-dessous décrivent le pipeline de préversion existant. Appliquer le périmètre Windows seul ci-dessus avant toute publication de la V1.0.

1. Vérifier la licence, les droits des ressources, l'absence de secrets et d'adresses e-mail personnelles dans les sources, et les protections de branches. Ne pas modifier CODEXV1.
2. Sur un dépôt public, une PR modifiant la distribution et fusionnée dans `dev` déclenche le workflow [Tauri Rust desktop](https://github.com/Saurusius/ravel-launcher/actions/workflows/tauri-prototype.yml). Les artefacts sont conservés pendant 24 h. Après fusion de la [PR #28](https://github.com/Saurusius/ravel-launcher/pull/28), les PR et pushes concernés valident Windows x64 sans lancer de jobs Unix ; les PR ne conservent pas d'artefacts. Une exécution manuelle avec `validate_unix` permet les validations facultatives Linux et macOS Intel et la compilation croisée Apple Silicon. Cocher `upload_distribution` pour produire tous les paquets ; cette demande et le workflow de release utilisent un runner Apple Silicon natif, avec tests Rust et DMG obligatoires. Une compilation croisée ne constitue pas une validation native.
3. Valider chaque paquet sur son système (démarrage, intégrations, plein écran, glisser-déposer, retour, stockage des sessions), ainsi que l'installation et la désinstallation NSIS ; voir [mode jeu](game-validation.md) et [Windows](windows-installer.md). Tester en particulier les avertissements de signature sans contourner les protections.
4. Promouvoir `dev` vers `main` par PR après validation. Activer le workflow de release s'il était désactivé. Créer un tag `v<version>` exactement aligné sur la version du commit validé de `main`. Le workflow [Ravel Launcher — cross-platform Release](https://github.com/Saurusius/ravel-launcher/actions/workflows/windows-portable.yml) réutilise le pipeline natif et crée uniquement un brouillon de release avec les six paquets et leurs six empreintes (et, si configuré, les archives et signatures d’updater et le manifeste versionné) ; une préversion est marquée comme telle. Aucun tag n'est créé ou déplacé automatiquement, aucune release existante n'est écrasée.
5. Contrôler le tag, les notes et les fichiers du brouillon, puis publier manuellement uniquement après validation. Les joueurs téléchargent alors directement le fichier choisi, sans passer par Actions.

Les artefacts Windows sont limités à 100 Mio au total, les trois paquets Unix à 200 Mio chacun, et leur rétention à un jour. Aucun cache de compilation Actions ni service payant supplémentaire n'est prévu. Tant que le dépôt est privé, ne pas lancer de runner hébergé. Un build local reste possible sur le système cible : `npm ci`, puis `npm run package:installer:win` sous Windows ou `bash scripts/package-tauri-unix.sh` sur macOS/Linux avec les outils Tauri natifs. Les fichiers sont générés dans `release/`.

L'updater natif utilise le manifeste `latest.json` de la version sélectionnée, non celui de la dernière release globale. Avec la clé publique configurée, chaque tag validé doit produire les quatre signatures liées à sa version, les deux archives macOS `.app.tar.gz` et leurs empreintes ; un échec empêche la création du brouillon. Les PR et builds de test restent sans secret de signature. Voir [activation et essais](windows-installer.md). La signature d'updater ne remplace ni Authenticode ni la notarisation Apple.
