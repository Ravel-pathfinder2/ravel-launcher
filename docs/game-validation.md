# Recette Windows — mode jeu (0.3.0-alpha.2)

Cette recette doit être exécutée sur Windows x64 avec WebView2 et un compte Foundry de test disposant des droits nécessaires. Un build réussi ne valide pas les interactions natives.

## Récupérer le build de test

Après fusion d'une PR modifiant la distribution dans `dev`, le workflow [Tauri Rust desktop](https://github.com/Ravel-pathfinder2/ravel-launcher/actions/workflows/tauri-prototype.yml) se déclenche automatiquement. Sinon, le lancer manuellement sur `dev` avec `upload_distribution`. Attendre la réussite du job Windows et télécharger l'artefact `Ravel-Launcher-Tauri-Windows-x64` (24 heures). Ce build doit correspondre au commit de la PR fusionnée.

Comparer chaque empreinte du fichier voulu à la sortie de :

```powershell
Get-FileHash .\Ravel-Launcher-Tauri-0.3.0-alpha.2-windows-x64.exe -Algorithm SHA256
Get-FileHash .\Ravel-Launcher-Tauri-0.3.0-alpha.2-windows-x64.zip -Algorithm SHA256
Get-FileHash .\Ravel-Launcher-Tauri-0.3.0-alpha.2-windows-x64-setup.exe -Algorithm SHA256
```

Tester d'abord l'EXE portable direct, puis le ZIP et l'installateur NSIS. Les binaires alpha sont non signés ; ne pas désactiver les protections système.

## Scénarios de validation

| Test | Résultat attendu | Validation |
| --- | --- | --- |
| 1. Démarrage, choix serveur, connexion | Table accessible, barre locale visible et version 0.3.0-alpha.2 affichée dans le portail. | À vérifier |
| 2. Plein écran bouton et F11 | Entrée et sortie du plein écran ; F11 fonctionne depuis le canvas Foundry autant que depuis la barre, sans répétition pendant un maintien. | À vérifier |
| 3. Retour au launcher | Retour possible en fenêtre et plein écran ; réouverture du même serveur avec la session conservée, sans rechargement. | À vérifier |
| 4. Glisser-déposer Foundry | Déposer une action/objet d'un compendium sur une fiche et, si les droits le permettent, un acteur sur le canvas. Vérifier également l'envoi d'un fichier de test au FilePicker. | À vérifier |
| 5. Liens d'intégrations | Chacun des six boutons ouvre la ressource voulue dans le navigateur par défaut, sans perdre la session Foundry. | À vérifier |
| 6. Barre immersive | Activer Immersif, éloigner le pointeur : réduction, retour/plein écran visibles ; survol de la barre : commandes complètes ; Épingler : barre maintenue. | À vérifier |
| 7. Clavier et redimensionnement | Navigation clavier accessible ; pas de réduction pendant la navigation clavier ; changer la taille de fenêtre et d'écran/DPI sans zone de jeu tronquée. | À vérifier |
| 8. Ravel Status | Accès au statut puis retour sur le même serveur, session conservée. | À vérifier |
| 9. Transitions rapides | Retour pendant le chargement ou la réduction de la barre ; pas de vue orpheline, de barre inaccessible ou de session réinitialisée par erreur. | À vérifier |
| 10. Changement de service | Ouvrir un autre serveur ou le Codex ; la vue précédente peut être fermée. Les accès restent protégés par le coffre local. | À vérifier |

Noter l'identifiant du commit, la version de Windows/WebView2 et les scénarios réussis ou échoués. Décrire toute anomalie sans identifiants, cookies, clés d'accès ou données personnelles. Reproduire sur la table de test dans un navigateur standard pour distinguer un problème Foundry d'un problème launcher.

Les résultats doivent être tous satisfaisants avant promotion sur `main` et création du tag. Voir [installation Windows](windows-installer.md) et [releases](releases.md).
