# Thèmes du launcher

Deux choix dans **Paramètres → Apparence → Thème du launcher** :

- **Ravel officiel** (par défaut) : image de l'équipe Ravel, actualisée au démarrage du portail puis toutes les heures environ si le launcher est visible. Actualisation manuelle possible.
- **Personnalisé** : image PNG, JPEG ou WebP choisie par le joueur (12 Mio maximum à l'import, redimensionnement à 1920 × 1080 au plus). Elle reste sur son appareil. Revenir au thème officiel n'efface pas cette image.

La palette officielle pourpre et les réglages de navigation/animations restent inchangés. Les anciens fonds personnels sont conservés : le mode personnalisé est sélectionné au premier démarrage après migration si un fond personnel était déjà enregistré.

## Administration — changer le fond Ravel

1. Préparer une **image WebP statique**, au format paysage (idéalement 1800 × 750, maximum 2560 × 1440), de moins de 300 000 octets.
2. Remplacer le fichier existant [`public/ravel-portal.webp`](https://github.com/Saurusius/ravel-launcher/blob/dev/public/ravel-portal.webp) dans une branche dédiée, en conservant exactement le nom et le format.
3. Ouvrir une PR vers `dev`, vérifier les contrôles d'image et de taille, puis fusionner après validation. Les droits de modification restent ceux du dépôt GitHub protégé.
4. Le launcher alpha lit ce même fichier public en mode officiel. Les clients existants le récupèrent sans réinstallation à la prochaine actualisation ; le cache de GitHub peut retarder la diffusion.

Aucun nouvel hébergement ni bot Discord, aucune modification de CODEXV1. N'utiliser que des illustrations autorisées à être publiées dans le dépôt. Ne pas déposer d'images privées dans le fichier officiel.

## Sécurité et mode hors connexion

La requête native utilise une adresse HTTPS fixe vers le dépôt public, sans redirection ni authentification. Elle est inactive pendant une session de jeu, dans le Codex intégré ou en mode personnalisé. Une limite de 300 000 octets et un contrôle de l'en-tête WebP statique bornent la taille/dimensions ; la vue locale vérifie le décodage. Aucun assouplissement de la CSP.
Si la source est inaccessible ou invalide, le dernier fond officiel vérifié est conservé si disponible ; sinon le fond intégré à l'application s'affiche. Le cache est local et non secret. La source `dev` est le choix opérationnel pendant l'alpha, comme pour les annonces ; à confirmer avant une distribution stable.
