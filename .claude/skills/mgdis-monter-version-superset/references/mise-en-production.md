# Mise en production

Cette étape prépare le passage des instances MGDIS de la version de départ à la version cible.
Le dépôt est public : le journal ne garde que ce qui relève de Superset.
Le reste va dans le complément privé, `docs/montees-version/<X.Y>.md` du projet GitLab `data-platform/superset` :
configuration du déploiement, instances et clients concernés, matrice des droits, calendrier.
Demander au développeur le chemin de son clone local de ce projet ; le complément privé suit le processus de MR de ce projet.

## Breaking changes

```bash
git diff upstream/<A.B> upstream/<X.Y> -- UPDATING.md
```

Pour chaque entrée, décider si elle touche le déploiement MGDIS : clé de config renommée ou supprimée, feature flag retiré, valeur par défaut modifiée, dépendance système.
Le journal liste les clés et les feature flags à changer ; le complément privé indique les valeurs propres au déploiement.

## Migrations de base

Lister les migrations ajoutées par l'upstream :

```bash
git diff --name-only --diff-filter=A <ancienne base> upstream/<X.Y> -- superset/migrations/versions/
```

Lire celles qui migrent des données, pas seulement le schéma.
Une migration de données qui touche une table liée à une fonctionnalité MGDIS (droits, rôles, propriétaires) change le comportement des instances : le journal décrit l'état avant et après.

Une table créée par une migration MGDIS dont le commit est retiré reste en base, sans code qui la lit.
Les utilisateurs qui obtenaient un accès par cette table le perdent jusqu'à la réécriture de la fonctionnalité.

## Commits retirés

Un commit retiré dont la fonctionnalité sert en production est un prérequis à la mise en production : sa réécriture vient avant le déploiement de la version cible.
Le journal le signale dans les points ouverts ; la matrice des droits du complément privé sert à vérifier la réécriture.

## Dépendances du déploiement

L'image publiée par le fork est l'image `lean`.
Les dépendances en plus (pilotes de base de données, serveur MCP, navigateur) s'ajoutent dans l'image de déploiement.
Le projet `data-platform/superset` construit cette image ; le `Dockerfile` du fork reste celui de l'upstream.
Pour chaque fonctionnalité de la version cible utilisée par MGDIS, vérifier ses dépendances Python dans `pyproject.toml` (groupes optionnels) et les noter dans le journal.

## Fin de l'étape

- Le journal liste chaque migration de données, chaque clé de config ou feature flag à changer et chaque dépendance à ajouter.
- Le complément privé existe et reprend ces points avec les valeurs du déploiement MGDIS.
- Les commits retirés qui bloquent la mise en production sont dans les points ouverts.
