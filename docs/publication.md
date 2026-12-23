# Checklist de publication et de distribution

Le nouveau dépôt est public depuis le 21 décembre 2026 ; le dépôt d'archive reste privé. Les vérifications restantes bloquent la publication d'un binaire, pas la lecture du code. Aucune option payante ne doit être activée.

## Droits et sécurité

- [ ] Confirmer le titulaire du copyright du code et les droits des contributions historiques.
- [x] Confirmer auprès du mainteneur les droits de redistribution du blason Ravel ; remplacer les favicons tierces par des monogrammes et mettre à jour NOTICE.md.
- [ ] Relire LICENSE et NOTICE.md dans le dépôt définitif.
- [ ] Vérifier les licences des dépendances npm et Cargo et préparer les notices de distribution nécessaires.
- [x] Publier uniquement dans un dépôt indépendant initialisé à neuf ; conserver l'ancien dépôt et son historique en privé. Aucun ancien commit, tag, issue, PR, journal ou artefact transféré.
- [x] Contrôler les adresses d'auteur et de committer du nouvel historique initial : uniquement adresses GitHub sans e-mail personnel.
- [ ] Poursuivre la revue des sources et métadonnées lors de chaque changement ; révoquer tout secret éventuellement exposé.
- [ ] Relire les URLs de services Ravel, la documentation, les issues, les PR, les logs et artefacts qui deviendraient accessibles au public.
- [ ] Valider l'isolation des vues web, les permissions Tauri et le coffre natif. Aucun accès automatique à CODEXV1.

## Gouvernance

- [ ] Transférer le dépôt public vers l’organisation Ravel et exécuter la [recette de migration](repository-transfer.md), sans modifier CODEXV1.

- [ ] Activer les règles de protection disponibles sans frais supplémentaires sur `main` et `dev` : PR obligatoire, empêcher force push et suppression, limiter les bypass, exiger des vérifications qui s'exécutent réellement. Ne pas imposer de revue impossible en situation de mainteneur unique ; prévoir une revue externe lorsque des mainteneurs indépendants sont disponibles.
- [ ] Vérifier que les permissions d'écriture restent réservées aux mainteneurs autorisés. Les contributions externes passent par une branche/fork et une PR.
- [ ] Vérifier les permissions Actions : lecture par défaut ; écriture des releases seulement pour le job de publication ; pas de secret exposé aux PR externes.
- [ ] Reporter toute option qui nécessite un abonnement payant. Le mainteneur contrôle les limites et paramètres de facturation avant activation.

## Distribution

La première version stable (V1.0) cible exclusivement Windows x64. La distribution officielle macOS et Linux est reportée après la V1.0 sans abandonner le socle multiplateforme.

- [x] Adapter le pipeline de release pour que les builds Unix expérimentaux soient facultatifs ; conserver la validation complète de Windows.
- [x] Intégrer la clé publique de signature de l'updater.
- [ ] Vérifier que les secrets GitHub Actions correspondent à la clé publique, puis valider le workflow Windows sur une préversion réelle et vérifier les contrôles requis avant toute version stable.
- [ ] Contrôler que le brouillon V1.0 contient uniquement les paquets Windows et leurs métadonnées/empreintes nécessaires, puis le publier manuellement après validation réelle de Discord, Codex, Foundry et des mises à jour signées.
- [ ] Valider le build, tester réellement Windows et fusionner `dev` vers `main` via PR.
- [x] Passage en public confirmé par le mainteneur ; ancien dépôt vérifié privé.
- [ ] Vérifier les règles de protection après ouverture. Ne publier qu'une release construite depuis le commit exact de distribution.
- [ ] Vérifier la checklist du guide des releases et publier la préversion manuellement lorsque prête.

Les documents de contribution ne remplacent pas des protections GitHub effectives ; ces paramètres restent à appliquer et vérifier par le mainteneur. Un dépôt privé ne doit pas consommer de runners hébergés pour ce projet. Aucun cache de compilation n'est publié, les PR ne produisent pas d'artefact persistant et les ZIP temporaires à la demande sont limités à 100 Mio et à 24 h. Vérifier également les budgets GitHub du compte : les quotas de stockage sont partagés avec les autres dépôts.
