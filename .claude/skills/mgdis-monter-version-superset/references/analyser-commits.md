# Analyser les commits MGDIS

Pour chaque commit MGDIS, la question est : ce commit a-t-il encore un sens dans la version cible, et sous quelle forme ?

## Sorts possibles

| Sort                   | Quand                                                                                                                      | Dans la liste du rebase                |
|------------------------|----------------------------------------------------------------------------------------------------------------------------|----------------------------------------|
| rejoué                 | le code visé existe encore dans la version cible et le besoin demeure                                                      | `edit`                                 |
| rejoué avec adaptation | le besoin demeure, mais le code a changé : chemins, API, outillage                                                         | `edit`, puis résolution                |
| commit réduit          | une partie existe déjà dans la version cible ou ne sert plus                                                               | `edit`, et on retire la partie inutile |
| commit abandonné       | la version cible le contient déjà, un autre commit MGDIS le couvre ou l'annule, ou il ne concerne que la version de départ | `drop`                                 |
| commit retiré          | la fonctionnalité repose sur un concept que la version cible a supprimé ou remplacé                                        | `drop`, réécriture après le rebase     |

## Détection automatique

```bash
git cherry -v upstream/<X.Y> montee-version/<X.Y> <ancienne base>
```

Une ligne `-` signale un commit dont le patch existe déjà dans la version cible : il est abandonné.
Une ligne `+` ne prouve rien : un report upstream adapté à l'ancienne version n'a plus le même patch-id.
C'est l'analyse manuelle qui tranche.

## Analyse manuelle, commit par commit

1. Lire le commit : `git show <sha>`, message compris.
2. Lire le code visé dans la version cible : `git show upstream/<X.Y>:<chemin>`.
   Un fichier absent a souvent été déplacé.
   `git log --oneline -1 <ancienne base>..upstream/<X.Y> -- <ancien chemin>` donne le commit qui l'a supprimé, et `git show --stat -M <sha>` sa nouvelle place.
3. Chercher si l'upstream a fait le même changement :
   - report upstream : retrouver la PR citée dans le message, puis `git merge-base --is-ancestor <sha upstream> upstream/<X.Y>` ;
   - autre commit : `git log --oneline -S '<extrait du code>' <ancienne base>..upstream/<X.Y>` ;
   - issue ou PR ouverte : `gh search prs --repo apache/superset '<mots-clés>'`.
4. Lire les breaking changes de la version cible :
   ```bash
   git diff upstream/<A.B> upstream/<X.Y> -- UPDATING.md
   ```
   Un commit MGDIS qui dépend d'un concept supprimé ou renommé (rôle, feature flag, colonne, modèle) devra sans doute être retiré.
5. Repérer les dépendances : un commit retiré entraîne le retrait des commits MGDIS qui s'appuient sur lui.
6. Prouver un abandon : citer le code de la version cible qui couvre le commit.
   Quand c'est possible, un test qui échoue sur la version cible sans ce code et passe avec le confirme.
7. Écrire le sort et la raison dans le journal, avec la PR upstream quand elle existe.
   Pour un report upstream gardé, noter aussi les branches de l'upstream qui contiennent le correctif (`git branch -r --contains <sha upstream>`) :
   à la montée suivante, il sera sans doute abandonné.

Un commit MGDIS d'origine donne au plus un commit rejoué, sans squash ni scission.
Une scission (code d'un côté, `.po` de l'autre) a déjà perdu une moitié de commit sans qu'aucun contrôle le signale.

## Cas particuliers

**Traductions.**
Un commit qui ajoute une chaîne traduisible doit aussi l'ajouter dans `superset/translations/messages.pot`, à la main, sinon le test qui vérifie que ce fichier est à jour échoue.
Les fichiers `.po` ne se rejouent pas tels quels : on part du `.po` de la version cible et on y réapplique seulement les chaînes MGDIS.
`git diff <ancienne base> origin/<A.B>-mgdis -- superset/translations/fr/` donne ces chaînes.

**`package.json` et `package-lock.json`.**
Le lock se régénère à partir de la version cible ; il n'est jamais rejoué.
Une modification MGDIS du `package.json` se réapplique à la main, seulement si elle reste nécessaire.
`npx update-browserslist-db` modifie et trie le `package.json` : ne pas le lancer sur la branche de travail.

**Workflows GitHub et Docker.**
Ils se réécrivent à partir des fichiers de la version cible : voir `ci-docker.md`.

**Migrations Alembic.**
Voir la section dédiée de `conflits.md` avant de toucher à une migration MGDIS.

## Commits retirés

Pour chaque commit retiré, le journal décrit le comportement qu'il apportait, d'après son message, son diff et ses tests.
Cette description sert de spécification pour la réécriture.
Une décision de retrait qui engage la suite (migration de données, abandon d'un mécanisme de droits) fait l'objet d'une ADR dans `mgdis/adr/`.
