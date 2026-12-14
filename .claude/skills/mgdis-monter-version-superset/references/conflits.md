# Résoudre les conflits

À chaque arrêt du rebase, le commit MGDIS en cours est `REBASE_HEAD`.
`git show REBASE_HEAD` donne son message et son diff : c'est le delta MGDIS à préserver.

## Avant de résoudre un fichier `UU`

Comparer la copie de travail à chaque stage de l'index :

```bash
for stage in 1 2 3; do git show :$stage:<fichier> | diff -q - <fichier> > /dev/null && echo "identique au stage $stage"; done
```

| Stage | Contenu                                            |
|-------|----------------------------------------------------|
| 1     | base commune                                       |
| 2     | version cible, avec les commits MGDIS déjà rejoués |
| 3     | commit MGDIS en cours                              |

Un outil de merge d'IDE écrit parfois le stage 1 dans la copie de travail, sans marqueurs de conflit.
Résoudre à partir de ce contenu perdrait à la fois la version cible et le delta MGDIS.
Dans ce cas, repartir du stage 2 (`git show :2:<fichier> > <fichier>`) et réappliquer le delta de `git show REBASE_HEAD -- <fichier>`.

## Principe de résolution

Garder la structure de la version cible et y ajouter le delta MGDIS.
L'ancien code de la branche publiée ne revient jamais en bloc : chaque ligne MGDIS conservée a une raison.

Pour chaque fichier résolu, le journal note la règle appliquée, par exemple : « matrice `docker.yml` : liste des presets de la version cible, logique de publication MGDIS ».

## Cas fréquents

**Fichier supprimé par l'upstream, modifié par le commit MGDIS.**
Chercher la nouvelle place du code (voir `analyser-commits.md`) et y réappliquer le delta.
Garder la version MGDIS du fichier le recrée alors que plus rien ne l'importe : aucune erreur ne le signale.
Si l'upstream a supprimé la fonctionnalité elle-même, retirer le fichier avec `git rm` et noter la décision.

**Tests de la version cible cassés par le commit MGDIS.**
Un libellé, une fixture ou un mock MGDIS peut faire échouer un test de l'upstream.
Aligner d'abord le commit sur la version cible : même libellé, même structure.
Adapter le test, dans le même commit MGDIS, seulement quand le comportement MGDIS diffère volontairement, et noter pourquoi.

**Fichiers `.po`.**
Partir du `.po` de la version cible et n'y réappliquer que les chaînes MGDIS.
`msgfmt --check-format` peut déjà signaler des erreurs dans le `.po` de la version cible : les comparer avec un `.po` de la version cible sans modification avant de les attribuer au commit MGDIS.

**`package-lock.json`.**
Prendre la version cible.

## Migrations Alembic

Une base de production dont la révision Alembic est celle d'une migration MGDIS doit pouvoir appliquer les migrations de la version cible.

- La migration MGDIS reste identique : même `revision`, même `down_revision`, même nom de fichier.
- Si l'upstream a ajouté une migration sur le même parent, c'est la `down_revision` de la migration upstream qui change : elle pointe vers la migration MGDIS.
  Un commentaire `# MGDIS:` sur cette ligne le signale.
- Faire de la révision MGDIS la head Alembic rend la montée de version inopérante : Alembic considère la base de production à jour, n'applique aucune migration et rend le code de sortie 0.
- Après chaque conflit sur une migration, `superset db heads` doit rendre une seule révision.

Ce changement de `down_revision` est une modification d'un fichier upstream : il se réapplique à chaque montée de version, et le journal le signale.

Retirer une migration MGDIS, avec son commit, n'est possible que si aucune base de production n'est à sa révision.
Ses tables restent alors en base sans code qui les lit : la section `Mise en production` du journal le note.

## Corriger un commit déjà rejoué

- Commit `HEAD` : `git commit --amend --no-edit --only -- <fichier>`, qui ne touche pas aux fichiers déjà indexés pour le commit en cours.
- Commit plus ancien : noter la correction dans les points ouverts du journal, et l'appliquer par `fixup` après le rebase.
