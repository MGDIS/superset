---
name: mgdis-monter-version-superset
description: >-
  Montée de version du fork MGDIS d'Apache Superset : rejouer les commits MGDIS sur une nouvelle version de l'upstream,
  jusqu'à la publication de la branche X.Y-mgdis.
  À utiliser pour préparer ou mener une montée de version, rebaser la branche de travail sur une nouvelle release candidate,
  résoudre un conflit pendant ce rebase, décider du sort d'un commit MGDIS, faire le rattrapage de la branche publiée
  précédente ou publier X.Y-mgdis.
  Une mise à jour corrective ou une PR ordinaire sur une branche publiée relèvent du processus habituel.
---

# Montée de version du fork MGDIS

Lire d'abord `mgdis/GLOSSARY.md` : ce skill emploie ses termes au sens exact (version cible, branche de travail, branche publiée, commit rejoué, abandonné, réduit, retiré, rattrapage, journal).
Les journaux des montées de version précédentes sont dans `mgdis/montees-version/` : celui de la montée précédente montre les décisions déjà prises sur les mêmes commits MGDIS.

Notations :
- `<A.B>` : version de la branche publiée de départ, par exemple `6.2` ;
- `<X.Y>` : version cible, par exemple `7.0` ;
- remotes : `origin` = `MGDIS/superset`, `upstream` = `apache/superset`.

## Règles de collaboration

Elles valent pour toute la montée de version.

- L'agent édite la copie de travail, et le développeur garde la main sur l'index et l'historique.
  Le développeur fait `git add` et `git rebase --continue`, sauf s'il demande explicitement à l'agent de lancer la commande.
  L'agent commite seulement sur demande explicite du développeur.
- L'historique d'une branche publiée reste tel quel : toute correction s'y fait par un nouveau commit, dans une PR.
  Rebase, fixup et force-push sont réservés à la branche de travail.
- Une correction va dans le commit MGDIS qui a introduit le défaut :
  - commit en cours de rebase (`HEAD`) : `git commit --amend --no-edit --only -- <fichier>`, qui laisse l'index du commit suivant intact ;
  - commit plus ancien : noter la correction dans le journal, puis `git commit --fixup=<sha>` et `git rebase -i --autosquash` après le rebase.
- Avant chaque réécriture de la branche de travail (rebase, autosquash), créer une branche de sauvegarde `backup/montee-version-<X.Y>-<date>`.
  Après la réécriture, `git diff <sauvegarde> montee-version/<X.Y>` ne montre que les changements prévus.
  Les sauvegardes se suppriment après la publication.
- Les commandes `gh` visent toujours le fork : `gh --repo MGDIS/superset …`.
  Sans `--repo`, `gh` vise l'upstream.
- Le dépôt est public.
  Le journal, les commits et les PR ne contiennent que des faits techniques.
  Les éléments privés (déploiement, clients, matrice des droits) vont dans le complément privé, dans le projet GitLab `data-platform/superset`, sous `docs/montees-version/<X.Y>.md`.
  Demander au développeur le chemin de son clone local de ce projet.

## Le journal

Le journal `mgdis/montees-version/<X.Y>.md` fait foi pour la montée de version : un autre développeur doit pouvoir la reprendre en le lisant.
L'agent le met à jour à chaque décision, sans attendre la fin d'une étape.
Pendant le rebase, il reste non suivi par Git ; il est commité sur la branche de travail après le rattrapage.

Sections, dans cet ordre :
1. `Repères` : version cible et son SHA, ancienne base, dernier commit de la branche publiée de départ, branche de travail, commandes lancées, dates.
2. `Sort des commits MGDIS` : un tableau, une ligne par commit MGDIS (n°, SHA d'origine, sujet, sort, raison).
3. `Décisions` : les règles de résolution et les arbitrages, avec leur raison.
4. `Vérifications` : contrôles lancés et résultats, défauts préexistants de la version cible.
5. `CI et Docker`.
6. `Mise en production` : partie publique ; le reste va dans le complément privé.
7. `Rattrapage`.
8. `Points ouverts`.

## Déroulé

### 1. Préparer

1. `git fetch upstream --tags && git fetch origin`.
2. Calculer l'ancienne base : `git merge-base origin/<A.B>-mgdis upstream/<A.B>`.
3. Noter dans les repères le dernier commit de `origin/<A.B>-mgdis` : le rattrapage part de ce SHA.
4. Créer la branche de travail dans un worktree dédié, sans suivi distant :
   ```bash
   git worktree add ../superset-montee-<X.Y> -b montee-version/<X.Y> origin/<A.B>-mgdis
   git -C ../superset-montee-<X.Y> branch --unset-upstream
   ```
   Le worktree laisse la copie principale utilisable.
   Sans suivi distant, un `git push` sans argument échoue au lieu de viser une autre branche.
5. Lister les commits MGDIS : `git log --oneline --reverse <ancienne base>..montee-version/<X.Y>`.
   `git rev-list --merges --count <ancienne base>..montee-version/<X.Y>` doit rendre `0`.
6. Créer le journal avec ses repères et une ligne par commit MGDIS.

Étape terminée quand le journal liste chaque commit MGDIS et contient les trois SHA de référence.

### 2. Analyser les commits MGDIS

Suivre `references/analyser-commits.md`.
L'analyse donne à chaque commit MGDIS un sort provisoire, que le rebase confirme ou corrige.

Ensuite, lancer le rebase interactif :

```bash
git rebase -i --onto upstream/<X.Y> <ancienne base> montee-version/<X.Y>
```

Dans la liste du rebase :
- passer en `drop` les commits abandonnés et retirés ;
- passer en `edit` tous les autres, pour que le rebase s'arrête après chaque commit, même sans conflit.

Ne jamais passer `<A.B>-mgdis` en dernier argument : le rebase déplacerait la branche publiée.

Étape terminée quand chaque commit MGDIS a un sort et une raison dans le journal, et que la liste du rebase les applique.

### 3. Résoudre les conflits et contrôler la cohérence

Le rebase s'arrête sur chaque commit MGDIS : sur un conflit, ou après l'application du commit grâce à `edit`.
À chaque arrêt :
1. En cas de conflit, le résoudre en suivant `references/conflits.md`.
2. Contrôler la cohérence du commit avec la version cible, qu'il y ait eu conflit ou non.
   Un commit qui s'applique sans conflit peut être faux dans la version cible : le texte du diff passe, mais son sens a changé.
3. Lancer les vérifications par commit de `references/verifications.md`.

Contrôle de cohérence, à partir du diff rejoué (`git show HEAD` après un arrêt `edit`, `git show REBASE_HEAD` sur un conflit) et du code de la version cible autour de chaque ligne modifiée :
- **Besoin** : le problème ou le manque que corrige le commit existe-t-il encore dans la version cible ?
  Le reproduire sur la version cible sans le commit quand c'est possible.
- **Doublon** : la version cible fait-elle déjà la même chose, par exemple avec une propriété déjà déclarée, une fonction déjà ajoutée ou le correctif upstream ?
  Si oui, le commit devient réduit ou abandonné.
- **Appuis** : les noms, champs, propriétés, API, feature flags et clés de config qu'utilise le commit existent-ils encore, sans être dépréciés ni renommés ?
  Un appui déprécié se remplace par son successeur dans le même commit.
- **Effets** : le commit change-t-il le comportement d'un code de la version cible qu'il ne visait pas ?
  Lire les appelants des fonctions modifiées.
- **Tests** : ses tests vérifient-ils encore le comportement MGDIS, et pas seulement des fixtures ajustées pour passer ?

Un commit que Git écarte de lui-même, parce qu'il est devenu vide, est noté abandonné dans le journal.

Sur un conflit, une correction fait partie de la résolution.
Après un arrêt `edit`, l'agent la laisse dans la copie de travail, et le développeur l'intègre au commit avec `git commit --amend --no-edit --only -- <fichier>`.

Étape terminée, pour un commit, quand ses vérifications passent et que le journal note :
- le résultat du contrôle de cohérence : sort confirmé ou corrigé, et pourquoi ;
- la règle de résolution appliquée, en cas de conflit.

### 4. Vérifier

Suivre `references/verifications.md` : contrôles par commit pendant le rebase, puis contrôles complets avant la publication.

Étape terminée quand chaque contrôle complet a un résultat dans le journal, et chaque échec une cause : défaut préexistant de la version cible ou correction faite.

### 5. CI et Docker

Suivre `references/ci-docker.md`.

Étape terminée quand la CI du fork passe sur la branche de travail et que les images Docker attendues sont publiées.

### 6. Mise en production

Suivre `references/mise-en-production.md`.

Étape terminée quand le journal et le complément privé listent chaque migration de données, chaque clé de config modifiée et chaque dépendance à ajouter au déploiement.

### 7. Rattrapage

La branche publiée de départ a souvent reçu des commits MGDIS pendant la montée de version :

```bash
git log --oneline --reverse <dernier commit noté à l'étape 1>..origin/<A.B>-mgdis
```

Pour chacun, décider de son sort comme à l'étape 2, puis l'appliquer sur la branche de travail par `git cherry-pick <sha>`.
Un commit propre à la version de départ (épinglage d'un outil de CI, par exemple) est abandonné.
Un commit annulé par un commit suivant de la même plage est abandonné, avec le commit qui l'annule.
Après le rattrapage, commiter le journal sur la branche de travail.

Étape terminée quand chaque commit de cette plage a un sort dans la section `Rattrapage` du journal.

### 8. Publier

1. Relancer les contrôles complets de `references/verifications.md` sur l'état final.
2. Publier la branche de travail sous le nom de la branche publiée : `git push origin montee-version/<X.Y>:<X.Y>-mgdis`.
3. À partir de ce push, la règle des branches publiées s'applique à `<X.Y>-mgdis`.
4. Les tags de release suivent la forme `<X.Y>-mgdis.N`, et `N` repart à 1 à chaque version de l'upstream.
   Aucun tag n'est créé pendant la montée de version.

Étape terminée quand `origin/<X.Y>-mgdis` existe et que le journal indique la date de publication et le SHA publié.

## Nouvelle release candidate

Quand une nouvelle release candidate de la version cible sort pendant la montée de version, rebaser la branche de travail :

```bash
git rebase -i --onto upstream/<X.Y> <SHA de la version cible noté dans les repères> montee-version/<X.Y>
```

Mettre à jour les repères du journal avec le nouveau SHA.
Lister les fichiers que la nouvelle release candidate modifie (`git diff --name-only <ancien SHA> upstream/<X.Y>`).
Passer en `edit` chaque commit MGDIS qui touche un de ces fichiers, puis traiter ses arrêts comme aux étapes 3 et 4, contrôle de cohérence compris.
Les nouveaux commits de l'upstream peuvent rendre un commit MGDIS abandonné : refaire l'analyse de l'étape 2 sur les commits concernés.
