# Ravel Social — présence Discord (préliminaire)

## Configuration

Dans Paramètres → Présence Discord, activer explicitement « Afficher mon activité Ravel dans Discord ». Partage désactivé par défaut ; le choix est une préférence locale non secrète. Aucun bot, serveur distant, abonnement ou secret n'est nécessaire. L'application Ravel Launcher est enregistrée auprès de Discord ; la présence utilise le client Discord de bureau via IPC local (voir [documentation Discord](https://docs.discord.com/developers/discord-social-sdk/development-guides/setting-rich-presence)) et la bibliothèque Rust `discord-rich-presence` 1.1.0. Elle est indépendante du compte OAuth2 connecté au launcher.

Seuls trois libellés fixes sont transmis :

- Dans le launcher Ravel.
- Consulte le Codex (vue intégrée uniquement).
- Table virtuelle ouverte (commande d'ouverture native réussie ; ce libellé ne confirme pas une authentification Foundry ni une partie active).

Aucun nom de personnage, serveur, URL, identifiant utilisateur, droit, donnée Codex, bouton d'invitation ou jeton n'est inclus. Le choix reste désactivé pendant le premier lancement tant que le portail n'est pas accessible ; les ressources ouvertes dans le navigateur ne sont pas suivies. La visibilité est contrôlée par Discord et son compte de bureau, qui peut différer de l'identité OAuth du launcher.

## Comportement

Le processus Rust possède un worker dédié ; la navigation ou la fermeture du client Discord ne doit pas bloquer l'interface. Les requêtes précédentes sont regroupées ; aucun contact IPC lorsque le partage est désactivé. En cas d'échec de connexion, une nouvelle tentative est effectuée toutes les 30 secondes tant que le partage est actif. Une activité envoyée indique un envoi local et non une confirmation par Discord ; aucune lecture des réponses d'identité ni données utilisateur. Si le client Discord redémarre après un envoi, les changements d'activité ou le bouton Reconnecter Discord permettent de rétablir l'envoi. Désactiver le partage demande l'effacement et la fermeture du canal ; si l'effacement n'est pas confirmé, le client Discord permet de masquer l'activité. La fermeture du launcher déclenche le retrait au mieux et ferme le canal IPC avec le processus.

## Tests réels avant distribution

- Windows, macOS et Linux avec client Discord de bureau ouvert, puis fermé ; activer/désactiver ; vérifier la visibilité dans Discord.
- Accueil → vue intégrée Codex → table → retour, chargement/échec, fermeture du launcher, reconnexion du client Discord, mode invité.
- Vérifier que les libellés ne contiennent aucune donnée de serveur, joueur ou personnage et que le mode désactivé ne crée pas de connexion.
- Vérifier le réglage de confidentialité Discord de l'utilisateur, l'absence de blocage en cas de client non disponible et l'affichage du résultat réel.

Aucun changement de CODEXV1 ou des permissions natives des vues distantes. Pas de publication ni de nouvelle infrastructure.
