# Changelog

## 0.3.0-alpha.1 — en préparation

- Phase 3 : The Ravel Portal, illustration originale, nouvelle navigation contextuelle, liens vers le Codex et quai de lancement permanent. Sélection de serveur locale ; version affichée depuis le manifeste.

- Pipeline Windows NSIS : installation utilisateur courant, blason Ravel, langues française et anglaise, contrôle des deux formats et de leurs empreintes.
- Le ZIP portable et le setup proviennent du même exécutable x64 ; compilation du setup dans les contrôles CI, sans artefact de PR.
- Signature et mises à jour automatiques restent désactivées. Publication après test manuel sur Windows.

## 0.2.0-alpha.2 — en préparation

### Tauri uniquement

- Retrait complet du moteur Electron historique et des scripts, configurations et dépendances associés ; aucun changement d’identité visuelle.
- Suppression des branches de comportement dédiées à l’ancien moteur ; adaptation des tests à l’interface et aux commandes Tauri.
- Verrouillage des dépendances npm et installations reproductibles avec `npm ci`.
- Jobs CI hébergés réservés au dépôt public, avec une conservation des artefacts volontaires de 24 h, conformément à l’objectif zéro frais.

### Finition et dépannage

- Écran d’ouverture Ravel, nouvelle tentative et retour vers Ravel Status si la commande d’ouverture échoue. La détection d’une erreur de navigation distante ou d’une coupure en pleine partie reste à valider séparément.
- Fermeture demandée pendant une ouverture : attendre la fin de la création native avant de fermer, pour éviter de laisser une vue orpheline.
- Centre de dépannage dans Ravel Status, avec rapport texte affichable, copiable et exportable sans accès, adresse personnalisée ni journal brut.
- Lueur au survol du bouton Jouer et respect de la préférence d’animations réduites.
- README actualisé : état réel du client Tauri, fonctionnalités et feuille de route validée.

### Ravel Status et ambiance

- Ravel Status : état HTTP partagé du site web, du Codex et des quatre serveurs officiels, résumé sur l’accueil, actualisation automatique ou manuelle.
- Statuts intégrés aux lignes de sélection des serveurs et au favori sur l’accueil ; rappel du redémarrage quotidien des serveurs de jeu (10 h, heure de Paris).
- Révélation brève du blason au démarrage, braises sur l’accueil pourpre et transitions de page.
- Animations désactivables dans les paramètres ; respect de la réduction de mouvement du système. Aucun nouveau cycle de contrôle ni effet décoratif en partie.

### Centre de ressources

- Six raccourcis Ravel et Pathfinder ouverts dans le navigateur par défaut, sans toucher à la vue Codex intégrée.
- Favoris sur l’accueil, réorganisation et raccourcis personnels persistés localement.
- Accès aux six ressources pendant une partie Foundry depuis les icônes de la barre supérieure, sans interrompre la table ; favicons d’origine intégrées localement.
- Validation HTTPS et ouverture native réservée à l’interface locale Tauri.

### Socle historique de l’alpha

- Accueil et navigation aux couleurs du Codex.
- Gestion locale des serveurs Foundry et accès au favori.
- Foundry intégré à la fenêtre du launcher, rechargement et plein écran.
- Accès au Codex via le navigateur, URL HTTPS configurable.
- Ambiances locales et fond personnalisé (sous réserve de validation finale).
- ZIP Windows x64 et empreinte SHA-256.

### Distribution

- Un ZIP Windows x64 portable et son fichier SHA-256, produits par le même script en local et dans les deux workflows Windows.
- Les builds de validation restent temporaires ; les tags de version créent un brouillon GitHub Release, à publier après test manuel.
- Version non publiée à ce stade ; aucun installateur ou système de mise à jour automatique annoncé.

### Limitations

Alpha non signée. Compatibilité Foundry, logo officiel et tests Windows à finaliser. Pas de mise à jour automatique. Dépôt privé : accès GitHub nécessaire. Aucune modification du CODEXV1.
