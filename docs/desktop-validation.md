# Validation desktop multiplateforme — alpha 0.3.0-alpha.1

## CI

Les jobs GitHub Actions hébergés ne sont exécutés que lorsque le dépôt est public, afin d’éviter la consommation payante en mode privé. Les pull requests ne téléversent pas de paquets. Pour un test Windows, déclencher `Tauri Rust desktop` manuellement avec `upload_windows_artifact` ; les six fichiers temporaires sont limités ensemble à 100 Mio et à 24 h. Réaliser les validations localement tant que le dépôt est privé.

Pour la première version stable, parmi les cibles natives, seuls les tests et la validation réelle Windows x64 sont des critères de publication ; les vérifications communes (frontend, sécurité, intégrations) restent requises. Les validations natives macOS et Linux sont reportées à une phase ultérieure, sans changement de technologie. La [PR #28](https://github.com/Ravel-pathfinder2/ravel-launcher/pull/28) rend les jobs Unix facultatifs en développement. Le pipeline de publication Windows demande uniquement les paquets Windows, conformément au [guide des releases](releases.md).

Après fusion de la PR #28, le workflow `Tauri Rust desktop` exécute automatiquement la validation Windows x64 sur les PR et pushes concernés. Déclencher manuellement `validate_unix` pour valider macOS Intel (x64) et Ubuntu 22.04 x64 et compiler Apple Silicon (`aarch64-apple-darwin`) depuis Intel : compilation de l'exécutable et des exécutables de test, vérification de l'architecture, sans exécution native ni DMG ARM64. Seules les demandes explicites `upload_distribution` utilisent le runner Apple Silicon natif, avec tests Rust et DMG vérifié. Le workflow de release utilise `upload_windows_artifact` seul et exige les trois paquets Windows, leurs empreintes et, pour une release signée, la signature NSIS. Les échecs d'une cible Unix n'annulent pas les autres emplois de la matrice.

- Windows compile le setup NSIS et le ZIP à partir du même exécutable x64, vérifie les empreintes et le budget de taille. Aucun binaire de PR n'est téléversé.
- macOS Intel et Linux : DMG et AppImage compilés et vérifiés lors des validations explicites, sans téléversement hors demande de distribution. Le DMG Apple Silicon est réservé aux exécutions natives (hors validation croisée). Les binaires ne sont pas distribués tant que l'isolation des sessions n'est pas validée.
- L'icône PNG RGBA 256×256 est extraite sans modification graphique de l'icône ICO officielle existante.
- Le fichier de verrouillage npm est suivi, et les installations utilisent `npm ci`. Le verrouillage Cargo reste à ajouter ; les compilations natives ne sont donc pas encore strictement reproductibles. Ne pas traiter des résultats CI comme une certification de sécurité.

## Validation manuelle avant distribution

À effectuer sur des machines ou comptes utilisateurs de test, sans accès Foundry réels, sur Windows x64 avant la V1.0 puis sur chaque autre plateforme avant sa distribution :

- Démarrer l'application et vérifier le rendu, la navigation et la taille de l'interface.
- Dans Paramètres, enregistrer un identifiant et une clé fictifs, fermer puis relancer l'application, remplacer les accès et les supprimer. Vérifier la persistance dans le coffre natif (Windows Credential Manager, macOS Keychain, Linux Secret Service), l'absence de fichier de secours en clair, et le comportement si le coffre est verrouillé ou absent. Aucun secret réel dans les logs/CI.
- Vérifier séparément les sessions Codex, Foundry et les préférences locales. **Ne pas utiliser la suppression des sessions sur une installation réelle avant validation de l'isolation.**
- Linux : `profile_identifier` n'isole pas les webviews ; il faut utiliser des répertoires de données distincts pour les contextes WebKitGTK et vérifier le nettoyage ciblé. Le code actuel ne garantit pas cette séparation.
- macOS : le profil WKWebsiteDataStore avec identifiant nécessite macOS 14 ou supérieur ; les versions antérieures et le nettoyage ciblé doivent être traités avant distribution.
- La suppression des données web est asynchrone ; le délai actuel ne prouve pas sa fin. Tester la réouverture et l'absence de cookies restants.
- Les parcours de connexion, Discord et la signature/distribution nécessitent des essais réels ; les résultats de CI ne suffisent pas à les valider.

Références : https://v2.tauri.app/start/prerequisites/ ; https://docs.rs/tauri/latest/tauri/webview/struct.WebviewBuilder.html ; https://docs.rs/tauri/latest/tauri/webview/struct.Webview.html
