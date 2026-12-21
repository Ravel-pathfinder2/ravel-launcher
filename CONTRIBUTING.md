# Contribuer à Ravel Launcher

Bienvenue ! Ravel Launcher est un client desktop indépendant de CODEXV1 et de Foundry VTT, construit avec Tauri 2 / Rust et React / TypeScript. Le code original est sous licence MIT (voir [LICENSE](LICENSE) et [NOTICE.md](NOTICE.md)).

## Avant de commencer

- Ouvrir une issue pour discuter d'un bug, d'une amélioration ou d'une modification importante du design.
- Ne pas modifier CODEXV1, ses API, ses permissions ou ses données. Le launcher doit continuer à fonctionner indépendamment.
- Aucun secret dans le code, les captures, les fichiers de configuration ou les logs. Utiliser uniquement des comptes et serveurs de test autorisés.
- Conserver Tauri / Rust : ne pas réintroduire Electron.
- Aucun abonnement, service payant ou runner GitHub hébergé en dépôt privé. Toute augmentation de coût doit être approuvée par le mainteneur.

## Workflow Git

1. Partir de la branche `dev` et créer une branche dédiée, par exemple `feature/...` ou `fix/...`.
2. Faire des commits clairs et ciblés ; éviter de mélanger plusieurs chantiers.
3. Exécuter les validations pertinentes localement, joindre les résultats réels, indiquer ce qui n'a pas été testé.
4. Ouvrir une pull request vers `dev`. Une proposition n'autorise jamais une écriture directe ni une fusion sur `main`.
5. Le mainteneur examine et fusionne les changements. `main` est réservée à la distribution après validation de `dev`.

Les versions et tags sont pilotés par le mainteneur, conformément au [guide des releases](docs/releases.md). Ne jamais déplacer un tag publié.

## Validation locale

Prérequis : Node.js 22, Rust stable et dépendances natives Tauri de l'OS.

```bash
npm ci
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

Sous Windows, tester aussi le démarrage effectif, les vues web Foundry/Codex et le stockage des accès de test. Vérifier la régression visuelle si l'interface change. Ne pas relancer une CI privée pour compenser une validation locale manquante.

## Ressources et sécurité

Proposer de préférence des ressources graphiques originales et documenter leur licence. Ne pas importer de logos, polices ou créations tierces sans justification des droits de redistribution. La contribution de code est proposée sous MIT ; ne contribuer que ce que vous avez le droit de licencier. Pour un problème de sécurité, suivre [SECURITY.md](SECURITY.md), pas une issue publique.
