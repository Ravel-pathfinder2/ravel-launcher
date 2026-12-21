# Checklist d'ouverture publique

Le dépôt reste privé tant que le mainteneur n'a pas validé ces vérifications. Aucune action facturable ou changement de visibilité automatique.

## Droits et sécurité

- [ ] Confirmer le titulaire du copyright du code et les droits des contributions historiques.
- [x] Confirmer auprès du mainteneur les droits de redistribution du blason Ravel ; remplacer les favicons tierces par des monogrammes et mettre à jour NOTICE.md.
- [ ] Relire LICENSE et NOTICE.md dans le dépôt définitif.
- [ ] Vérifier les licences des dépendances npm et Cargo et préparer les notices de distribution nécessaires.
- [ ] Publier uniquement dans un dépôt indépendant initialisé à neuf ; conserver l'ancien dépôt et son historique en privé. Ne transférer ni anciens commits, ni tags, ni issues, PR, journaux ou artefacts.
- [ ] Contrôler toutes les adresses d'auteur et de committer du nouvel historique (noreply), les sources et métadonnées à la recherche de secrets et données privées. Révoquer tout secret éventuellement exposé.
- [ ] Relire les URLs de services Ravel, la documentation, les issues, les PR, les logs et artefacts qui deviendraient accessibles au public.
- [ ] Valider l'isolation des vues web, les permissions Tauri et le coffre natif. Aucun accès automatique à CODEXV1.

## Gouvernance

- [ ] Activer les règles de protection disponibles sans frais supplémentaires sur `main` et `dev` : PR obligatoire, empêcher force push et suppression, limiter les bypass, exiger des vérifications qui s'exécutent réellement. Ne pas imposer de revue impossible en situation de mainteneur unique ; prévoir une revue externe lorsque des mainteneurs indépendants sont disponibles.
- [ ] Vérifier que les permissions d'écriture restent réservées aux mainteneurs autorisés. Les contributions externes passent par une branche/fork et une PR.
- [ ] Vérifier les permissions Actions : lecture par défaut ; écriture des releases seulement pour le job de publication ; pas de secret exposé aux PR externes.
- [ ] Reporter toute option qui nécessite un abonnement payant. Le mainteneur contrôle les limites et paramètres de facturation avant activation.

## Distribution

- [ ] Valider le build, tester réellement Windows et fusionner `dev` vers `main` via PR.
- [ ] Confirmer explicitement le passage en public, après audit des points précédents.
- [ ] Vérifier les règles de protection après ouverture. Ne publier qu'une release construite depuis le commit exact de distribution.
- [ ] Vérifier la checklist du guide des releases et publier la préversion manuellement lorsque prête.

Les documents de contribution ne remplacent pas des protections GitHub effectives ; ces paramètres restent à appliquer et vérifier par le mainteneur. Un dépôt privé ne doit pas consommer de runners hébergés pour ce projet.
