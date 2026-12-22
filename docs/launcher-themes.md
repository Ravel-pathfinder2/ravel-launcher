# Thèmes du launcher

Deux choix dans **Paramètres → Apparence → Thème du launcher** :

- **Ravel officiel** (par défaut) : image, animation facultative, titre et sous-titre édités par l'équipe Ravel, actualisés au démarrage du portail puis toutes les heures environ si le launcher est visible. Actualisation manuelle possible.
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

## Médias officiels facultatifs

Dans le même [fichier `public/ravel-theme.json`](https://github.com/Saurusius/ravel-launcher/blob/dev/public/ravel-theme.json), les deux nouvelles propriétés `motion` et `music` sont désactivées (`null`) par défaut. Pour les activer :

| Média | Fichier à déposer dans `public/` | Format conseillé | Taille maximale |
|---|---|---|---|
| Fond animé officiel | `ravel-portal-motion.mp4` | MP4 H.264, sans piste audio, boucle 6–15 s, 1280 × 720, 24–30 i/s | 8 Mio |
| Musique officielle | `ravel-portal-music.mp3` | MP3 stéréo, 96–128 kbit/s, piste en boucle | 5 Mio |

N'utiliser que des fichiers autorisés à la redistribution. Déposer les fichiers et activer les révisions dans la même PR (exemple : `"motion": "hiver-1", "music": "hiver-1"`). Chaque modification d'un média doit changer sa révision (ex. `hiver-2`) : lettres, chiffres, tirets et underscores seulement, 48 caractères maximum. Mettre la propriété à `null` pour désactiver ce média.

Le fond MP4 reste facultatif, silencieux, limité au thème officiel et à l'accueil ; l'image WebP sert de secours. La préférence d'animations et la réduction des animations du système sont respectées. Le fond personnalisé reste une image locale avec le motto d'origine.

La musique est indépendante du fond choisi. Le volume initial est de 25 %, modifiable de 0 à 100 % et mémorisé, avec un interrupteur dans **Paramètres → Apparence → Ambiance sonore**. La musique incluse dans l'installation, ou déjà en cache, démarre dès l'intro du logo (environ trois secondes) lorsque le moteur web autorise l'autoplay. Pour une nouvelle piste non mise en cache, elle débute après téléchargement ; si le moteur exige un geste utilisateur, un clic suffit ou le bouton « Démarrer la musique » est proposé. La musique s'arrête avant toute ouverture d'une vue Foundry/Codex et reste suspendue lorsque la table Foundry est masquée mais encore ouverte. Fermer explicitement la table conservée depuis les réglages pour retrouver la musique ; elle ne reprend pas pendant une session de jeu.

Le launcher vérifie le manifeste au démarrage puis toutes les heures, sans requête pendant une session intégrée ouverte. Les fichiers en cache ne sont pas téléchargés de nouveau tant que leur révision ne change pas. Une mise à jour des médias officiels ne nécessite pas de nouvelle installation sur les clients compatibles. Le logo reste skippable ; l'intro est désactivée lorsque les animations sont désactivées.

## Sécurité et mode hors connexion

Les requêtes natives utilisent des adresses HTTPS fixes vers le dépôt public, sans redirection ni authentification. Elles sont inactives pendant une session de jeu, dans le Codex intégré ou en mode personnalisé. Une limite de 300 000 octets et un contrôle de l'en-tête WebP statique bornent la taille/dimensions ; la vue locale vérifie le décodage. Le fichier texte JSON est limité à 4 096 octets, puis les champs sont validés en Rust et dans l'interface. Seul `media-src 'self' blob:` autorise la lecture locale des médias ; aucune permission réseau supplémentaire dans la vue locale. Les pistes et clips sont limités en taille et conservés dans le cache IndexedDB privé du launcher (un fichier par type).
Si une source est inaccessible ou invalide, le dernier thème officiel vérifié est conservé si disponible ; sinon le fond intégré et les textes par défaut s'affichent. Les anciens caches contenant uniquement une image migrent avec les textes par défaut. Le cache est local et non secret. La source `dev` est le choix opérationnel pendant l'alpha, comme pour les annonces ; à confirmer avant une distribution stable.
