# Thèmes du launcher

Deux choix dans **Paramètres → Apparence → Thème du launcher** :

- **Ravel officiel** (par défaut) : image, titre et sous-titre édités par l'équipe Ravel, actualisés au démarrage du portail puis toutes les heures environ si le launcher est visible. Actualisation manuelle possible.
- **Personnalisé** : image PNG, JPEG ou WebP choisie par le joueur (12 Mio maximum à l'import, redimensionnement à 1920 × 1080 au plus). Elle reste sur son appareil. Le titre et le motto par défaut sont toujours affichés dans ce mode, même si aucune image personnelle n'a encore été sélectionnée. Revenir au thème officiel n'efface pas cette image.

La palette officielle pourpre et les réglages de navigation/animations restent inchangés. Les anciens fonds personnels sont conservés : le mode personnalisé est sélectionné au premier démarrage après migration si un fond personnel était déjà enregistré.

## Administration — changer le fond ou le texte Ravel

1. Pour changer le fond, préparer une **image WebP statique**, au format paysage (idéalement 1800 × 750, maximum 2560 × 1440), de moins de 300 000 octets.
2. Si vous changez le fond, remplacer le fichier existant [`public/ravel-portal.webp`](https://github.com/Saurusius/ravel-launcher/blob/dev/public/ravel-portal.webp) dans une branche dédiée, en conservant exactement le nom et le format.
3. Pour modifier le texte, éditer [`public/ravel-theme.json`](https://github.com/Saurusius/ravel-launcher/blob/dev/public/ravel-theme.json), avec ou sans changement d'image. Ouvrir une PR vers `dev`, vérifier les contrôles, puis fusionner après validation. Les droits de modification restent ceux du dépôt GitHub protégé.
4. Les clients compatibles lisent ces deux fichiers publics en mode officiel, sans réinstallation à la prochaine actualisation. L'image et le texte sont conservés ensemble dans le cache local après validation ; les caches GitHub peuvent temporairement retarder leur diffusion.

Exemple de configuration pour un événement :

```json
{
  "title": "Le festival de Ravel",
  "subtitle": "Découvrez les aventures de la saison.\nVotre histoire vous attend."
}
```

Le titre est limité à 60 caractères, le sous-titre à 160, avec au plus un saut de ligne par champ (`\n`). Les valeurs sont du texte brut, jamais du HTML ni du Markdown. Pour rétablir les textes d'origine, remplacer les valeurs par `Votre aventure\ncontinue.` et `Le Codex raconte le monde.\nLe launcher vous y emmène.`. Le fichier initial contient ces valeurs. Le bouton « Explorer les aventures » et sa destination ne changent pas.

Aucun nouvel hébergement ni bot Discord, aucune modification de CODEXV1. N'utiliser que des illustrations autorisées à être publiées dans le dépôt. Ne pas déposer d'images privées dans le fichier officiel.

## Sécurité et mode hors connexion

Les requêtes natives utilisent deux adresses HTTPS fixes vers le dépôt public, sans redirection ni authentification. Elles sont inactives pendant une session de jeu, dans le Codex intégré ou en mode personnalisé. Une limite de 300 000 octets et un contrôle de l'en-tête WebP statique bornent la taille/dimensions ; la vue locale vérifie le décodage. Le fichier texte JSON est limité à 4 096 octets, puis les champs sont validés en Rust et dans l'interface. Aucun assouplissement de la CSP.
Si une source est inaccessible ou invalide, le dernier thème officiel vérifié est conservé si disponible ; sinon le fond intégré et les textes par défaut s'affichent. Les anciens caches contenant uniquement une image migrent avec les textes par défaut. Le cache est local et non secret. La source `dev` est le choix opérationnel pendant l'alpha, comme pour les annonces ; à confirmer avant une distribution stable.
