# Accès Foundry personnels

Saisie manuelle dans Paramètres. Aucun accès automatique au Codex. Le service keyring conserve son identifiant historique pour Windows. macOS utilise Apple Keychain et Linux Secret Service (service D-Bus et collection déverrouillée nécessaires). Aucun stockage en clair de secours. Une erreur de coffre désactive la saisie jusqu'à réouverture des paramètres. Les clés ne sont pas encore utilisées pour la connexion automatique.

Validation requise : compilation et essai réel de création, remplacement, persistance et suppression sur les trois systèmes, y compris coffre verrouillé ou absent. Le portage des webviews et l'isolation des sessions hors Windows restent à valider séparément.
