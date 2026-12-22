# Accès Foundry personnels — profils de jeu

Sur Windows, ouvrez **Paramètres → Compte et sécurité → Profils de jeu Foundry**.

1. Choisissez Joueur ou MJ, puis le serveur officiel (Hub ou Monde 2, 3, 4).
2. Saisissez le nom exact du compte Foundry (ou son identifiant) et sa clé, obtenus légitimement depuis votre compte.
3. Enregistrez. Répétez si nécessaire pour plusieurs serveurs et profils.
4. Dans le launcher, choisissez le profil de jeu avant le serveur puis cliquez sur Jouer. Le formulaire de connexion Foundry est utilisé si reconnu.

Le choix MJ est une étiquette locale : il ne confère aucun droit. Foundry vérifie toujours le compte et la clé. La connexion automatique est limitée aux quatre serveurs Ravel HTTPS officiels, à la page exacte /join et à une seule tentative lors d'un lancement. Le launcher n'envoie rien aux serveurs personnels et n'utilise ni l'API ni les sessions du Codex. Si le formulaire n'est pas reconnu, le coffre inaccessible, les accès manquants ou refusés, la connexion manuelle reste disponible. Sélectionnez Connexion manuelle pour désactiver l'automatisation.

Les accès sont conservés dans le coffre natif Windows (une entrée par rôle et serveur) ; aucune clé dans localStorage, les journaux, GitHub ou le navigateur externe. Les anciens accès non associés à un rôle/serveur ne sont **jamais** utilisés automatiquement : ressaisissez-les pour chaque profil, puis supprimez l'ancienne entrée si désiré. Les profils nommés utilisent des vues privées distinctes, sans réutiliser une session de l'autre rôle ; une table conservée reste accessible jusqu'à sa fermeture explicite. Les préférences web locales peuvent ne pas survivre à la fermeture de ces vues. L'effacement des sessions ne supprime pas les clés du coffre.

Les profils automatiques ne sont pas activés sur les autres systèmes. Leur portage et l'isolation devront être validés séparément.

## Validation Windows avant promotion

- Enregistrer les mêmes noms avec des clés distinctes sur deux serveurs, et Joueur/MJ sur le même serveur ; vérifier chaque combinaison avec des comptes de test autorisés.
- Vérifier le refus d'une clé erronée, un compte absent/actif, une page de connexion lente, la connexion manuelle et un serveur personnel.
- Retour au launcher puis changement de profil : confirmer la fermeture du premier, ne jamais reprendre sa session dans l'autre rôle.
- Après redémarrage, remplacer/supprimer une clé et vérifier le coffre indisponible. Effacer les sessions sans effacer les accès.
- Ne pas communiquer les secrets dans les captures, diagnostics ou rapports. Le formulaire réel Foundry v14 et l'isolation WebView2 nécessitent un essai Windows.
