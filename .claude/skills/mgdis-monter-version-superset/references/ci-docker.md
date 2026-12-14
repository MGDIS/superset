# CI et Docker

La CI du fork tourne sur GitHub Actions à chaque push.
Pour la lancer pendant la montée de version, pousser la branche de travail sous son propre nom, avec l'accord du développeur : `git push origin montee-version/<X.Y>`.
Après chaque rebase, la pousser de nouveau avec `git push --force-with-lease origin montee-version/<X.Y>` : c'est une branche de travail, pas une branche publiée.

## Workflows MGDIS

Les commits MGDIS adaptent la CI au fork :
- `docker.yml` publie les images de chaque branche poussée, sous `mgdis/superset:<branche>-<preset>` ;
- `tag-release.yml` publie les images de release à chaque tag `<X.Y>-mgdis.N` ;
- les workflows qui publient pour le projet Apache (documentation, chart Helm, paquets npm, environnements éphémères) sont supprimés.

Ces workflows se réécrivent à partir des fichiers de la version cible, sans reprendre l'ancien contenu : partir du workflow de la version cible et y réappliquer la logique MGDIS.
Lister les changements de l'upstream sur ces fichiers :

```bash
git diff <ancienne base> upstream/<X.Y> -- .github/workflows/docker.yml .github/workflows/tag-release.yml .github/actions/ scripts/
```

Un workflow supprimé par MGDIS et modifié par l'upstream reste supprimé (`git rm`).
Un nouveau workflow de l'upstream qui publie pour le projet Apache est supprimé à son tour, et le journal le note.

Points à vérifier dans la version cible :
- la liste des presets d'image : MGDIS construit `lean` et `dev` sur les branches, et les presets de release sur les tags, jamais l'image complète ;
- les scripts appelés par les workflows (par exemple `scripts/docker-build-plan.sh`) : l'upstream ne publie souvent que depuis `master`, alors que MGDIS publie depuis chaque branche ;
- le nom du dépôt Docker Hub : `mgdis/superset`.

## supersetbot

Les workflows Docker appellent supersetbot, depuis le fork `MGDIS/supersetbot`.
Ce fork suit la même logique que le fork Superset :
- `main` et les branches de version (`0.5`…) sont des copies exactes de l'upstream : on n'y commite jamais ;
- les modifications MGDIS sont sur `<version>-mgdis` ;
- les versions MGDIS sont des tags annotés `<version upstream>-mgdis.N`.

`.github/actions/setup-supersetbot/action.yml` épingle un de ces tags avec `ref:`.
Pour la version cible :
1. Lire la version de supersetbot qu'utilise la CI de l'upstream (paquet npm `supersetbot@<version>`).
2. Vérifier qu'un tag `<version>-mgdis.N` existe et gère les presets de la version cible.
   Pour un preset inconnu, supersetbot construit `lean`, sans erreur : le job `docker-command-check` le révèle.
3. Sinon, préparer ce tag dans `MGDIS/supersetbot`, puis mettre à jour le `ref:` de la branche de travail.

La branche publiée de départ garde son propre `ref:` : un nouveau tag supersetbot ne modifie pas ses builds.

## Fin de l'étape

- Les workflows de la branche de travail passent, `docker-command-check` compris.
- Les images `mgdis/superset:montee-version-<X.Y>-<preset>` attendues sont publiées.
- Le journal note, pour chaque workflow, ce qui vient de la version cible et ce qui vient de MGDIS.
