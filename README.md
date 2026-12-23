<div align="center">

<img src="src-tauri/icons/icon.png" alt="Blason Ravel" width="128"/>

# Ravel Launcher

**Le Codex raconte le monde. Le launcher vous y emmène.**

Client desktop indépendant pour la communauté Ravel et ses parties Pathfinder 2e sur Foundry VTT.

![Statut](https://img.shields.io/badge/Statut-Beta-9a6700?style=flat-square) ![Tauri](https://img.shields.io/badge/Tauri-2-333333?style=flat-square&logo=tauri) ![Rust](https://img.shields.io/badge/Rust-Desktop-333333?style=flat-square&logo=rust) ![React](https://img.shields.io/badge/React-UI-333333?style=flat-square&logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square&logo=typescript) ![Licence](https://img.shields.io/badge/Licence-MIT-2f855a?style=flat-square)

</div>

## Présentation

Ravel Launcher est avant tout un lanceur de parties Foundry VTT : choisissez votre serveur, retrouvez vos outils essentiels et rejoignez votre table en un clic. Son identité visuelle reprend les couleurs officielles du Codex.

Le launcher privilégie les fonctionnalités utiles à l'accès au jeu, la légèreté, la fiabilité et la sécurité.

Le launcher **ne remplace ni le Codex ni Foundry**. Il ne gère pas les personnages, les quêtes, le calendrier, le lore ou les permissions. Il est développé dans son propre dépôt ; aucune modification de CODEXV1 ou de Foundry n'est nécessaire.

## Périmètre de la première version stable (V1.0)

**Windows x64 uniquement.** La première version stable privilégie la fiabilité du launcher, de l'authentification Discord et des intégrations Codex/Foundry sur Windows. macOS (Intel et Apple Silicon) et Linux restent des cibles expérimentales : leur stabilisation et leur distribution officielle sont reportées après la V1.0.

Le socle multiplateforme Tauri 2 / Rust / React / TypeScript est conservé. Pas de changement de technologie, aucun frais supplémentaire et aucune modification de CODEXV1. Les builds multiplateformes actuels sont des travaux préparatoires, pas une promesse de support pour la V1.0. Voir le [guide des releases](docs/releases.md).

## Fonctionnalités actuelles

### Jouer

- Serveur favori accessible en un clic depuis l'accueil.
- Serveurs officiels Ravel : le serveur 1 est le hub de personnages ; les serveurs 2, 3 et 4 accueillent les parties.
- Indicateur HTTP à côté de chaque serveur officiel et du favori, sans empêcher de jouer en cas d'anomalie.
- Ajout, modification et suppression de serveurs personnels ; préférences stockées localement.
- Foundry intégré dans une vue web native isolée, avec retour au launcher, rechargement et plein écran (F11 depuis la barre locale ; raccourci natif depuis la vue de jeu sous Windows).
- Écran d'ouverture aux couleurs de Ravel ; en cas d'échec de la commande d'ouverture, nouvelle tentative ou accès à Ravel Status. La détection des erreurs de navigation internes au moteur et des interruptions en cours de partie reste à développer et tester.

### Phase 3 — The Ravel Portal

- Accueil illustré aux couleurs du Codex et navigation dédiée aux personnages, aventures, Codex et communauté.
- Barre de lancement permanente, avec sélection de serveur persistante et statut HTTP indicatif ; action Jouer accessible également depuis le Codex intégré.
- Raccourcis directs vers les pages existantes du Codex, notamment les personnages, quêtes, calendrier, paramètres du compte et mondes publics. Le Codex conserve l’authentification, les données et les droits. Les actualités restent accessibles sur le site officiel. La rubrique Économie regroupe Marché et artisans, sans raccourcis obsolètes vers Ressources ou Fabrications ; dans Communauté, « Questions fréquentes » ouvre [#aide-et-support sur Discord](https://discord.com/channels/565198931693404160/1221864787416449144).
- Aucun service payant supplémentaire, aucune modification du CODEXV1 et aucun changement des politiques de sécurité natives.

Voir [le design et la validation du portail](docs/the-ravel-portal.md). Le rendu natif et les liens de l’instance déployée doivent être vérifiés avant distribution.

### Ressources et Codex

Le Codex reste accessible dans sa propre vue intégrée. Dans Profil, l’ouverture du parcours Discord officiel dans le navigateur permet de réutiliser la session de ce navigateur pour les raccourcis du portail, si elle est encore valide. Le mode intégré reste disponible avec sa session indépendante. Le launcher ne récupère ni cookies ni données d’identité du Codex.

| Raccourci | Utilisation |
| --- | --- |
| Ravel Codex | Portail communautaire |
| Ravel Fandom | Encyclopédie de Ravel |
| PathfinderWiki | Univers de Pathfinder |
| Archives of Nethys | Référentiel de règles |
| Pathbuilder 2e | Création de personnages |
| Demiplane / Pathfinder Nexus | Ressources et outils Pathfinder |

Ces six raccourcis sont disponibles dans **Ressources** et, via leurs icônes locales (ou monogrammes de secours), dans la barre supérieure pendant une partie. Ils s'ouvrent dans le navigateur par défaut, sans recharger ni fermer la table (le navigateur choisit fenêtre ou onglet). Les favoris sont épinglables et réorganisables sur l'accueil. Les liens personnels sont modifiables localement ; seules les URL HTTPS sans identifiants sont acceptées pour les ressources.

En partie, **Immersif** active la réduction automatique de la barre (32 px hors survol, 64 px au survol). **Épingler la barre** la maintient visible ; le retour au launcher et le plein écran restent accessibles même en mode réduit. Ravel Status peut être ouvert depuis la barre sans fermer la session Foundry. La reprise du même serveur réaffiche cette session ; changer de service ou effacer ses données peut la fermer.

Le catalogue intégré, ses six icônes locales et leurs monogrammes de secours sont documentés dans [docs/resource-icons.md](docs/resource-icons.md).

### Ravel Status et dépannage

Ravel Status centralise six services : le site web public, le Codex, le hub de personnages et les trois serveurs de jeu. Un résumé est disponible sur l'accueil et les badges individuels sur Jouer.

- Actualisation automatique chaque minute sur le launcher visible et actualisation manuelle.
- Un seul cycle partagé ; les contrôles ne démarrent pas pendant une partie ni dans le Codex intégré.
- Délais de cinq secondes, requêtes HTTP natives Tauri limitées aux six adresses officielles, sans accès ni suivi des redirections. Les serveurs personnels et le Codex personnalisé ne sont pas sondés.
- « En ligne » signifie que l'adresse répond en HTTP (succès ou redirection), pas qu'une partie ou l'authentification est effectivement disponible.
- Annonces officielles de maintenance ou d’incident : fichier public du launcher, sans bot ni backend. Affichage dans Ravel Status et sur l’accueil, avec expiration, sans incidence sur les contrôles HTTP. [Guide de publication](docs/maintenance-announcements.md).
- Redémarrage quotidien annoncé des serveurs de jeu 2, 3 et 4 à **10 h, heure de Paris**, hors hub. Il s'agit d'une information, pas d'une commande de redémarrage ni d'une détection automatique de maintenance.
- Centre de dépannage : version, moteur, indication réseau, dernier état des six services et rapport texte copiable/exportable à partager volontairement. Aucun cookie, accès, URL personnelle ou journal web n'est collecté dans ce rapport. L'effacement des sessions reste accessible dans Profil, avec confirmation.

### Identité visuelle

- Deux thèmes : **Ravel officiel** (fond et texte administrés depuis le dépôt, actualisés automatiquement avec secours local) et **Personnalisé** (image locale du joueur et motto par défaut). La palette Ravel reste identique. [Guide d'administration du thème et des médias](docs/launcher-themes.md).
- Braises discrètes, transitions de navigation de 210 ms, lueur au survol du bouton Jouer.
- Intro du logo d’environ trois secondes, skippable ; animations désactivables et réduction des animations du système respectée. Fond MP4 officiel facultatif, musique MP3 (volume initial 25 %, interrupteur et volume dans Apparence), coupure automatique pendant les sessions intégrées, même si une table Foundry est masquée. Les médias sont administrés depuis le dépôt, sans infrastructure supplémentaire.
- Aucun effet décoratif dans la vue distante de Foundry ou du Codex.

### Administrer la bannière et la musique

Les ressources officielles se déposent dans [`public/` sur `dev`](https://github.com/Ravel-pathfinder2/ravel-launcher/tree/dev/public), sur une branche dédiée à fusionner par PR.

| Ressource | Fichier à ajouter/remplacer | Format et limite |
| --- | --- | --- |
| Bannière d'accueil | `public/ravel-portal.webp` | WebP statique, idéalement 1800 × 750 px ; 300 000 octets, max. 2560 × 1440 px |
| Fond animé | `public/ravel-portal-motion.mp4` | MP4 H.264 sans audio conseillé ; 8 Mio |
| Musique | `public/ravel-portal-music.mp3` | MP3 stéréo, 96–128 kbit/s conseillés ; 5 Mio |
| Texte et activation des médias | [`public/ravel-theme.json`](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/public/ravel-theme.json) | JSON UTF-8 ; renseigner une nouvelle révision `music`/`motion` pour activer ou remplacer le média, `null` pour désactiver |

Le changement est diffusé automatiquement aux clients compatibles à la prochaine actualisation, sans réinstallation ni changement de version logicielle. La musique doit être activée dans le JSON : le dépôt du MP3 seul ne suffit pas. Le mode Navigation compacte affiche uniquement les icônes de la barre latérale, avec intitulés au survol. Voir le [mode d'emploi complet, avec exemple de JSON](docs/launcher-themes.md).

### Ravel Connected et confidentialité

- Premier lancement : connexion Discord proposée, puis parcours d'accès au Codex, avec mode invité explicite. L'identité Discord native utilise OAuth2 PKCE dans le navigateur, sans secret embarqué. Le Codex conserve son propre flux d'authentification, sa session et ses droits : une connexion Discord au launcher ne vaut pas connexion au Codex. Aucun transfert de session Codex ni contournement des permissions. Le parcours natif reste à valider sous Windows x64 avant la V1.0, puis sur macOS et Linux avant leur distribution.
- Présence Discord facultative, désactivée par défaut : trois états génériques (launcher, Codex intégré ou table virtuelle ouverte) via le client Discord de bureau. Aucun nom de serveur, personnage, URL ni identifiant de compte transmis par le launcher. [Documentation Ravel Social](docs/ravel-social.md).
- Profils de jeu Joueur et MJ sur Windows : accès saisis dans Paramètres, conservés dans le coffre natif et utilisés pour tenter la connexion automatique sur le serveur officiel choisi. Connexion manuelle toujours disponible. Voir [Accès Foundry](docs/secure-storage.md).
- Sessions Codex et Foundry isolées ; effacement sélectif des données web locales avec avertissement de reconnexion.
- Aucun envoi automatique du rapport de diagnostic ; aucun chargement automatique de catalogue de ressources distant.

## Migration vers l’organisation Ravel

Le dépôt de destination est `Ravel-pathfinder2/ravel-launcher`. Les compilations de test GitHub réalisées avant le transfert utilisent encore le dépôt personnel ; une nouvelle compilation dans l’organisation sera nécessaire après le transfert. Voir la [recette de migration](docs/repository-transfer.md).

## Télécharger et tester

**Bêta Windows x64 en préparation : version de test, non stable.** La signature de l'updater ne remplace pas Authenticode ; les avertissements Windows restent possibles.

### Canal officiel : GitHub Releases

Consulter les [releases GitHub](https://github.com/Ravel-pathfinder2/ravel-launcher/releases). Le chantier 0.3.0 prépare une distribution Windows x64 : EXE portable à lancer directement, installateur NSIS et ZIP facultatif. Chaque paquet dispose d'une empreinte SHA-256. Les paquets et le mode jeu doivent être testés sur Windows avant publication. WebView2 Runtime est requis et les exécutables ne sont pas signés Authenticode. Les paquets DMG et AppImage restent expérimentaux, hors release. La recherche automatique est intégrée ; la clé publique de production est configurée ; l’installation signée nécessite des secrets de signature GitHub Actions correspondants et une validation Windows.

Le dépôt de publication est public. Les binaires officiels sont disponibles sur GitHub Releases uniquement après publication volontaire ; les artefacts de CI sont temporaires et ne remplacent pas une release.

| Branche | Version du code | État |
| --- | --- | --- |
| `main` | Commit de distribution validé | Version publiée identifiée par son tag GitHub Release |
| `dev` | 0.3.0-beta.1 | Première bêta Windows, validation native et signature à tester |

Les versions sont distribuées uniquement après validation d'un commit et publication volontaire.

### Vérification des mises à jour

Le portail vérifie les publications GitHub officielles au démarrage puis toutes les six heures, hors partie. **Paramètres → Mises à jour** permet aussi une recherche manuelle. Le canal stable exclut les préversions. Une installation requiert la confirmation du joueur, une version plus récente et une signature Tauri liée à cette version. Une session intégrée ouverte, même masquée, bloque l'installation. L'EXE/ZIP portable conserve le téléchargement manuel. L'installation signée via NSIS Windows x64 nécessite une release signée avec la clé correspondante à la clé publique configurée ; voir le [guide d'activation](docs/windows-installer.md).


Le workflow [Ravel Launcher — Windows Release](https://github.com/Ravel-pathfinder2/ravel-launcher/actions/workflows/windows-portable.yml) produit un brouillon GitHub Release Windows x64 uniquement, pour un tag correspondant à la version du code sur `main`, après validation, compilation et vérification des empreintes. Il ne lance pas les jobs Unix ; il refuse un tag stable sans clé publique d'updater. La publication reste manuelle. Le workflow [Tauri Rust desktop](https://github.com/Ravel-pathfinder2/ravel-launcher/actions/workflows/tauri-prototype.yml) conserve les paquets Windows de test pendant 24 h lors d'une fusion touchant la préparation de distribution sur `dev`, ou sur demande ; après la [PR #28](https://github.com/Ravel-pathfinder2/ravel-launcher/pull/28), les validations Unix sont uniquement déclenchées explicitement. Voir le [guide des releases](docs/releases.md).

Tauri 2 / Rust est l’unique moteur du launcher. L’ancien environnement Electron, ses scripts et ses dépendances ne sont plus distribués ni maintenus.

## Feuille de route

Les étapes ci-dessous constituent des objectifs indicatifs, non des dates de sortie ni des fonctionnalités déjà garanties. Le socle fonctionnel, Ravel Connected et la présence Discord sont implémentés sur `dev` ; la validation en conditions réelles reste nécessaire. La priorité est désormais la distribution fiable d'un launcher léger, avec des mises à jour sécurisées.

| Jalon | Objectif | État |
| --- | --- | --- |
| **0.2.0** | Expérience alpha, dépannage et validation en partie | Socle disponible ; tests réels à poursuivre |
| **0.3.0** | Première bêta Windows ; installateur NSIS et updater signé préparés, essai réel de mise à jour à réaliser | Bêta en préparation |
| **0.4.0** | Ravel Connected : connexion Codex, identité Discord native et gestion sûre des sessions | Fonctionnalités présentes en bêta ; essais réels requis |
| **0.5.0** | Ravel Social : Discord Rich Presence avec opt-in ; annonces officielles de maintenance | Rich Presence expérimentale ; annonces de maintenance intégrées, validation réelle à poursuivre |
| **1.0.0** | Première distribution stable publique, Windows x64 uniquement ; validation fonctionnelle et sécurité | À faire |
| **Après la V1.0** | Stabiliser et distribuer macOS (Intel et Apple Silicon) et Linux, après validation native | Reporté |

### Priorités avant la V1.0

1. Vérifier la configuration des secrets de signature correspondant à la clé publique, puis valider les mises à jour signées et le redémarrage contrôlé, sans infrastructure payante.
2. Valider les packages natifs et les parcours Discord, Codex et Foundry sous Windows x64, sur le pipeline de distribution Windows indépendant des builds Unix.
3. Vérifier le plein écran F11, la barre immersive, la reprise de la table, les glisser-déposer et les erreurs réseau en conditions réelles.
4. Effectuer une revue de sécurité, corriger les anomalies bloquantes et publier la première version stable après validation.

Les annonces restent strictement limitées à la disponibilité technique des services (maintenance et incidents) ; aucune actualité RP ou communautaire n'est prévue.

### Pré-requis externes

- **Mises à jour** : GitHub Releases publiques comme canal HTTPS ; générer et conserver les clés privées hors du dépôt, vérifier le mécanisme de mise à jour. Aucun secret GitHub ne sera embarqué dans le client.
- **Discord** : application dédiée enregistrée. La présence facultative utilise le client Discord de bureau local, uniquement après consentement dans Paramètres ; elle ne vaut pas authentification. Voir [le guide Ravel Social](docs/ravel-social.md).
- **Annonces** : source publique dédiée dans `announcements/maintenance.json`, indépendante du Codex, schéma validé et expiration obligatoire. Une absence de données n'est pas la preuve que tous les services fonctionnent.

## Architecture technique

```mermaid
flowchart TD
    L[Ravel Launcher - Tauri / Rust] --> UI[React / TypeScript / Vite]
    L -->|Vue distante isolée| F[Foundry VTT]
    L -->|Vue distante isolée| C[Codex Ravel]
    L -->|Coffre natif| V[Accès locaux]
    L -->|Contrôle HTTP autorisé| S[Ravel Status]
    UI -->|Navigateur par défaut| R[Ressources externes]
```

| Composant | Technologie |
| --- | --- |
| Moteur desktop | Rust, Tauri 2 |
| Interface locale | React, TypeScript, Vite et CSS |
| Windows | WebView2 |
| macOS | WKWebView |
| Linux | WebKitGTK |
| Accès locaux | keyring et coffre du système |
| CI et compilation | GitHub Actions |

Les droits et l'authentification demeurent contrôlés par les services distants. La webview locale seule reçoit les permissions natives ; les vues distantes ont des règles de navigation d'origine, des ouvertures de fenêtres et permissions refusées. Aucune clé d'API du Codex, aucun identifiant dans les URL, aucun secret en clair dans le dépôt. Le projet reste préliminaire : les tests réels et une revue de sécurité sont nécessaires avant publication stable.

## Développement

### Pré-requis

- Node.js 22 et npm
- Rust stable
- Windows : WebView2 Runtime et outils C++ Microsoft / MSVC
- macOS / Linux : dépendances natives de Tauri (voir le workflow de compilation)

```bash
npm ci
npm test
npm run build
npm start
```

| Commande | Fonction |
| --- | --- |
| `npm test` | Tests automatisés du launcher |
| `npm run build` | Vérification TypeScript et build React pour Tauri |
| `npm start` | Build et lancement local de Tauri |
| `npm run tauri:build` | Compilation de l'exécutable Rust |
| `npm run package:win` | EXE et ZIP Windows portables (sur Windows) |
| `npm run package:installer:win` | Setup NSIS et ZIP à partir du même exécutable (sur Windows, branche `dev`) |

Les jobs hébergés sont réservés au dépôt public pour respecter l'objectif de zéro frais supplémentaires. Les pull requests passent par la validation, sans publication d'une release. Les binaires de CI ne constituent pas une distribution officielle.

Branches : `main` pour la stabilité, `dev` pour l'intégration, branches dédiées pour les fonctionnalités. Les changements passent par pull request et tests avant fusion.

### Documentation

- [Changelog](CHANGELOG.md)
- [Guide de contribution](CONTRIBUTING.md)
- [Sécurité](SECURITY.md)
- [Guide des releases](docs/releases.md)
- [Installateur Windows et mises à jour (branche dev)](https://github.com/Ravel-pathfinder2/ravel-launcher/blob/dev/docs/windows-installer.md)
- [Choix et migration Tauri](docs/tauri-prototype.md)
- [Validation desktop](docs/desktop-validation.md)
- [Stockage sécurisé](docs/secure-storage.md)
- [Intégration des comptes](docs/account-integration.md)
- [Icônes et raccourcis](docs/resource-icons.md)

## Licence et crédits

Projet maintenu par Saurusius pour la communauté Ravel. Le code et la documentation originale sont sous [licence MIT](LICENSE). Le blason et le logo Ravel sont redistribués avec l'autorisation de Ravel ; les marques restent réservées. Voir [NOTICE.md](NOTICE.md). Foundry VTT, Pathfinder et les services tiers appartiennent à leurs titulaires respectifs.

*Votre aventure continue.*



