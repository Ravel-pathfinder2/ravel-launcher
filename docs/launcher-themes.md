# Thèmes du launcher

Deux choix dans **Paramètres → Apparence → Thème du launcher** :

- **Ravel officiel** (par défaut) : image, animation facultative, titre et sous-titre édités par l'équipe Ravel, actualisés au démarrage du portail puis toutes les heures environ si le launcher est visible. Actualisation manuelle possible.
- **Personnalisé** : image PNG, JPEG ou WebP choisie par le joueur (12 Mio maximum à l'import, redimensionnement à 1920 × 1080 au plus). Elle reste sur son appareil. Le titre et le motto par défaut sont toujours affichés dans ce mode, même si aucune image personnelle n'a encore été sélectionnée. Revenir au thème officiel n'efface pas cette image.

La palette officielle pourpre et les réglages de navigation/animations restent inchangés. Les anciens fonds personnels sont conservés : le mode personnalisé est sélectionné au premier démarrage après migration si un fond personnel était déjà enregistré.

## Administration — aide-mémoire des fichiers

Tout se passe dans le [dossier `public/` du dépôt sur la branche `dev`](https://github.com/Ravel-pathfinder2/ravel-launcher/tree/dev/public). Ne rien déposer dans CODEXV1.

| Élément | Nom exact dans `public/` | Format / dimensions conseillés | Limite acceptée |
| --- | --- | --- | --- |
| Bannière d'accueil officielle | `ravel-portal.webp` (remplacer) | WebP **statique**, paysage 1800 × 750 px | 300 000 octets (≈ 293 Kio), 2560 × 1440 px |
| Fond animé (facultatif) | `ravel-portal-motion.mp4` (ajouter ou remplacer) | MP4 H.264, sans audio, 1280 × 720 px, 24–30 i/s, boucle 6–15 s | 8 Mio |
| Musique officielle | `ravel-portal-music.mp3` (ajouter ou remplacer) | MP3 stéréo, 96–128 kbit/s, piste conçue pour boucler | 5 Mio |
| Texte et activation des médias | `ravel-theme.json` (modifier) | JSON UTF-8 ; texte brut, révisions et valeurs `null` | 4 096 octets |

**Attention :** la bannière d'accueil est distincte du blason de l'écran d'intro (environ trois secondes). Le blason utilise `public/ravel-shield.ico` ; il est intégré à l'application et ne fait pas partie du thème actualisable à distance. Le remplacer implique un nouveau build. Pour un événement, il suffit normalement de modifier la bannière, le texte et/ou la musique.

### Publier une bannière et/ou une musique

1. Préparer les fichiers dans les formats ci-dessus ; garder les noms exacts, sans suffixe ni double extension.
2. Sur GitHub, créer une branche à partir de `dev`. Dans son dossier `public/`, utiliser **Add file → Upload files** pour déposer les fichiers ; un fichier de même nom remplace l'ancien. Valider les changements sur cette branche.
3. Éditer [`ravel-theme.json`](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/public/ravel-theme.json) sur cette même branche : conserver les champs `title` et `subtitle` ainsi que la révision du média qui ne change pas. Pour activer ou remplacer une musique, mettre par exemple `"music": "hiver-1"` ; pour un fond animé, renseigner `motion`. Utiliser une nouvelle révision à chaque changement de fichier MP3/MP4 (par exemple `hiver-2`).
4. Ouvrir **une seule pull request vers `dev`** contenant les fichiers et leurs révisions, attendre les tests verts, puis fusionner. Un média activé sans son fichier correspondant fait échouer la compilation.
5. Pour vérifier, fermer les vues de jeu/Codex et relancer un launcher compatible. La bannière et les médias sont lus depuis `dev` au prochain rafraîchissement, sans réinstallation ; les caches GitHub peuvent retarder la diffusion.

Exemple complet : nouvelle bannière et musique, sans fond animé.

```json
{
  "title": "Le festival de Ravel",
  "subtitle": "Découvrez les aventures de la saison.\nVotre histoire vous attend.",
  "motion": null,
  "music": "hiver-1"
}
```

La valeur `null` désactive le média correspondant ; elle ne représente pas un nom de fichier. Le dépôt d'un MP3 seul ne l'active pas : `music` doit contenir sa révision. La première piste officielle utilise `ravel-1`. Ne pas saisir d'URL, et utiliser uniquement des médias dont Ravel détient les droits nécessaires à la redistribution.

## Administration — changer le fond ou le texte Ravel

1. Pour changer le fond, préparer une **image WebP statique**, au format paysage (idéalement 1800 × 750, maximum 2560 × 1440), de moins de 300 000 octets.
2. Si vous changez le fond, remplacer le fichier existant [`public/ravel-portal.webp`](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/public/ravel-portal.webp) dans une branche dédiée, en conservant exactement le nom et le format.
3. Pour modifier le texte, éditer [`public/ravel-theme.json`](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/public/ravel-theme.json), avec ou sans changement d'image. Ouvrir une PR vers `dev`, vérifier les contrôles, puis fusionner après validation. Les droits de modification restent ceux du dépôt GitHub protégé.
4. Les clients compatibles lisent ces deux fichiers publics en mode officiel, sans réinstallation à la prochaine actualisation. L'image et le texte sont conservés ensemble dans le cache local après validation ; les caches GitHub peuvent temporairement retarder leur diffusion.

Exemple des deux champs de texte à modifier (conserver également les champs `motion` et `music` du fichier existant) :

```json
{
  "title": "Le festival de Ravel",
  "subtitle": "Découvrez les aventures de la saison.\nVotre histoire vous attend."
}
```

Le titre est limité à 60 caractères, le sous-titre à 160, avec au plus un saut de ligne par champ (`\n`). Les valeurs sont du texte brut, jamais du HTML ni du Markdown. Pour rétablir les textes d'origine, remplacer les valeurs par `Votre aventure\ncontinue.` et `Le Codex raconte le monde.\nLe launcher vous y emmène.`. Le fichier initial contient ces valeurs. Le bouton « Explorer les aventures » et sa destination ne changent pas.

Aucun nouvel hébergement ni bot Discord, aucune modification de CODEXV1. N'utiliser que des illustrations autorisées à être publiées dans le dépôt. Ne pas déposer d'images privées dans le fichier officiel.

## Médias officiels facultatifs

Dans le même [fichier `public/ravel-theme.json`](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/public/ravel-theme.json), les deux nouvelles propriétés `motion` et `music` sont désactivées (`null`) par défaut. Pour les activer :

| Média | Fichier à déposer dans `public/` | Format conseillé | Taille maximale |
|---|---|---|---|
| Fond animé officiel | `ravel-portal-motion.mp4` | MP4 H.264, sans piste audio, boucle 6–15 s, 1280 × 720, 24–30 i/s | 8 Mio |
| Musique officielle | `ravel-portal-music.mp3` | MP3 stéréo, 96–128 kbit/s, piste en boucle | 5 Mio |

N'utiliser que des fichiers autorisés à la redistribution. Déposer les fichiers et activer les révisions dans la même PR (exemple : `"motion": "hiver-1", "music": "hiver-1"`). Chaque modification d'un média doit changer sa révision (ex. `hiver-2`) : lettres, chiffres, tirets et underscores seulement, 48 caractères maximum. Mettre la propriété à `null` pour désactiver ce média.

Le fond MP4 reste facultatif, silencieux, limité au thème officiel et à l'accueil ; l'image WebP sert de secours. La préférence d'animations et la réduction des animations du système sont respectées. Le fond personnalisé reste une image locale avec le motto d'origine.

La musique est indépendante du fond choisi. Le volume initial est de 25 %. Le panneau **Paramètres → Apparence → Ambiance sonore** permet de régler le volume de 0 à 100 % et mémoriser le choix, avec un interrupteur. Le panneau affiche la révision officielle de la musique configurée ; vérifier la lecture et les réglages sur le launcher Windows avant distribution stable. La musique incluse dans l'installation, ou déjà en cache, démarre dès l'intro du logo (environ trois secondes) lorsque le moteur web autorise l'autoplay. Pour une nouvelle piste non mise en cache, elle débute après téléchargement ; si le moteur exige un geste utilisateur, un clic suffit ou le bouton « Démarrer la musique » est proposé. La musique s'arrête avant toute ouverture d'une vue Foundry/Codex et reste suspendue lorsque la table Foundry est masquée mais encore ouverte. Fermer explicitement la table conservée depuis les réglages pour retrouver la musique ; elle ne reprend pas pendant une session de jeu.

Le launcher vérifie le manifeste au démarrage puis toutes les heures, sans requête pendant une session intégrée ouverte. Les fichiers en cache ne sont pas téléchargés de nouveau tant que leur révision ne change pas. Une mise à jour des médias officiels ne nécessite pas de nouvelle installation sur les clients compatibles. Elle ne s'affiche pas dans « Mises à jour », réservé aux versions de l'application. Pour accélérer la vérification, sélectionner Ravel officiel dans Paramètres → Apparence → Thème du launcher et cliquer sur « Actualiser le thème officiel », ou relancer le launcher hors partie. Le logo reste skippable ; l'intro est désactivée lorsque les animations sont désactivées.

## Sécurité et mode hors connexion

Les requêtes natives utilisent des adresses HTTPS fixes vers le dépôt public, sans redirection ni authentification. Elles sont inactives pendant une session de jeu ou dans le Codex intégré. En mode personnalisé, l'actualisation du fond et du texte officiels est inactive, mais la musique demeure indépendante du thème choisi. Une limite de 300 000 octets et un contrôle de l'en-tête WebP statique bornent la taille/dimensions ; la vue locale vérifie le décodage. Le fichier texte JSON est limité à 4 096 octets, puis les champs sont validés en Rust et dans l'interface. Seul `media-src 'self' blob:` autorise la lecture locale des médias ; aucune permission réseau supplémentaire dans la vue locale. Les pistes et clips sont limités en taille et conservés dans le cache IndexedDB privé du launcher (un fichier par type).
Si une source est inaccessible ou invalide, le dernier thème officiel vérifié est conservé si disponible ; sinon le fond intégré et les textes par défaut s'affichent. Les anciens caches contenant uniquement une image migrent avec les textes par défaut. Le cache est local et non secret. La source `dev` est le choix opérationnel pendant l'alpha, comme pour les annonces ; à confirmer avant une distribution stable.
