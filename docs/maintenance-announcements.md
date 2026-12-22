# Annonces de maintenance Ravel

Le launcher alpha consulte `announcements/maintenance.json` sur la branche protégée `dev` du dépôt public Ravel Launcher. Ce choix permet de publier des annonces sans reconstruire ni redistribuer le launcher : modifier le fichier via une PR habituelle vers `dev`, vérifier les tests, puis fusionner. Aucun bot Discord, backend, abonnement ou changement du CODEXV1. Pour la future version stable, décider explicitement si la source doit rester sur `dev` ou migrer vers une branche opérationnelle protégée.

L'état initial est vide : aucune maintenance réelle n'est présumée. Le fichier ne doit jamais contenir de données privées ou d'identifiants.

## Exemple fictif (à adapter avant publication)

```json
{
  "version": 1,
  "notices": [
    {
      "id": "maintenance-exemple",
      "kind": "maintenance",
      "title": "Maintenance programmée",
      "message": "Une interruption temporaire est possible.",
      "startsAt": "2027-01-15T08:00:00Z",
      "endsAt": "2027-01-15T09:00:00Z",
      "services": ["ravel-2", "ravel-3", "ravel-4"]
    }
  ]
}
```

- `kind` : `maintenance` ou `incident`.
- `services` : `website`, `codex`, `ravel-hub`, `ravel-2`, `ravel-3`, `ravel-4`. Une liste non vide, sans doublon.
- Identifiant unique (minuscules ASCII, chiffres, tirets, 60 caractères maximum). Titre : 100 caractères maximum ; message : 400 caractères maximum, texte simple sur une ligne.
- Dates UTC strictes au format de l'exemple, fin obligatoire et postérieure au début. Affichage en heure de Paris ; disparition à l'expiration (contrôle toutes les 30 secondes lorsque le launcher est visible).
- Maximum 20 annonces, 32 Kio. Pour annuler/terminer une annonce avant l'heure prévue, la retirer du fichier. Garder les anciennes annonces hors du fichier.

## Lecture et disponibilité

La requête HTTPS native utilise une adresse fixe, sans redirection ni authentification. Contrôle toutes les cinq minutes environ sur le portail visible après l'accueil initial ; actualisation manuelle possible dans Ravel Status. Pas de nouvelle requête en vue intégrée. Pas de cache persistant : en cas d'erreur, le launcher affiche « Annonces indisponibles » plutôt qu'un faux état normal. GitHub peut mettre en cache le fichier public, donc la diffusion n'est pas instantanée. Une annonce n'empêche jamais de jouer et n'influence pas les badges de contrôle HTTP.

Tests à effectuer sur l'application compilée : annonce planifiée, en cours, expirée, mode hors ligne, retour d'une table et publication d'un fichier invalide (en local uniquement). Ne pas publier d'annonce fictive sur la branche source.
