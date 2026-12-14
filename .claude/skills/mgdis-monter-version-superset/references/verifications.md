# Vérifier

Les outils changent d'une version à l'autre (formateur, linter, version de Node).
Les commandes de référence sont celles de la version cible : scripts de `superset-frontend/package.json`, `.pre-commit-config.yaml`, workflows `.github/workflows/`.
Après chaque changement de version cible, relancer `npm ci` dans `superset-frontend` et réinstaller les dépendances Python.

## Par commit, pendant le rebase

Avant que le développeur lance `git rebase --continue`, sur les fichiers du commit en cours :

1. Frontend, dans `superset-frontend` :
   - typage : `npm run type` ;
   - formatage et lint : les commandes des scripts `package.json` de la version cible, limitées aux fichiers du commit ;
   - tests : `npx jest <fichiers de test du commit>`.
2. Backend :
   - `pre-commit run --files <fichiers du commit>` (ruff, mypy et les autres hooks de la version cible) ;
   - `pytest <fichiers de test du commit>`.
3. Chaînes traduisibles : si le commit en ajoute, vérifier qu'elles sont dans `superset/translations/messages.pot`.
4. Tests ajoutés : un test va dans le commit MGDIS qu'il protège.
   Un fichier de test Python doit correspondre aux motifs `python_files` de `pytest.ini`, sinon pytest ne le lance jamais.

Le commit est vérifié quand chaque commande passe, ou quand chaque échec est un défaut préexistant de la version cible, noté dans le journal.

## Pièges d'environnement

**Typage frontend.**
Le `tsconfig.json` du frontend utilise les *project references* de TypeScript : `npm run type` lit les fichiers de déclaration générés dans les `lib/` des paquets.
Des `lib/` absents donnent des centaines d'erreurs `TS6305`.
Des `lib/` d'une autre branche donnent de fausses erreurs, qui décrivent l'ancien code, par exemple un export introuvable ou un nombre d'arguments faux.
Dans les deux cas, reconstruire (`npx tsc --build`, ou `npx tsc --build packages/<paquet>/tsconfig.json` pour un seul paquet), relancer `npm run type`, puis nettoyer avec `npm run prune`.
Le résultat de `npm run type` fait foi, pas celui de `tsc --build`, qui remonte des erreurs que la CI ne voit pas.

**Configuration locale.**
Un `superset_config.py` à la racine du dépôt est chargé par les sous-processus Python des tests.
Préfixer `pytest` par `PYTHONSAFEPATH=1` pour l'ignorer.

**Plusieurs worktrees.**
Un venv partagé entre worktrees, installé en mode éditable depuis l'un d'eux, a déjà donné des résultats pytest différents d'un worktree à l'autre.
Lancer pytest avec un venv installé depuis le worktree testé.

**Tests d'intégration.**
Ils demandent PostgreSQL ou MySQL : sous SQLite, certains échouent sur une limite du nombre de variables SQL.

## Contrôles complets, avant la publication

| #   | Contrôle                   | Commande ou méthode                                                                            | Attendu                                             |
|-----|----------------------------|------------------------------------------------------------------------------------------------|-----------------------------------------------------|
| 1   | Historique linéaire        | `git rev-list --merges --count upstream/<X.Y>..montee-version/<X.Y>`                           | `0`                                                 |
| 2   | Rien de l'upstream perdu   | `git rev-list --count montee-version/<X.Y>..upstream/<X.Y>`                                    | `0`                                                 |
| 3   | Alembic                    | `superset db heads`, puis `superset db upgrade` sur deux bases (voir ci-dessous)               | une seule head ; les deux bases migrent             |
| 4   | Backend                    | `pytest tests/unit_tests/` complet, puis les tests d'intégration touchés par les commits MGDIS | échecs tous préexistants                            |
| 5   | Frontend                   | `npm run lint`, `npm run type`, `npm run test` complet                                         | échecs tous préexistants                            |
| 6   | Pre-commit                 | `pre-commit run --all-files`                                                                   | échecs tous préexistants                            |
| 7   | Test par retrait de commit | voir ci-dessous                                                                                | chaque test qui protège le commit échoue au retrait |
| 8   | Diff de contrôle           | voir ci-dessous                                                                                | chaque écart expliqué                               |

**Alembic.**
`superset db upgrade` se lance sur une base vide, puis sur une copie d'une base de la version de départ.
La seconde reproduit la mise à jour des instances : une erreur de chaînage des migrations n'apparaît que là.

**Suite complète.**
Un commit MGDIS qui modifie un composant partagé casse des tests éloignés de lui.
Les suites des fichiers touchés ne suffisent pas : lancer la suite complète, en shards si besoin (`npm run test -- --shard=<n>/8`).
La CI frontend de l'upstream fixe la version de Node des tests : la reprendre pour reproduire ses résultats.

**mypy.**
`pre-commit run mypy --all-files` complète le contrôle par fichier, qui ne voit pas toutes les erreurs de typage.

**Défaut préexistant.**
Un échec n'est préexistant qu'après l'avoir reproduit sur un worktree de la version cible sans commit MGDIS (`git worktree add --detach ../superset-<X.Y>-upstream upstream/<X.Y>`).
Un défaut préexistant se signale à l'upstream : le corriger dans le fork ajoute une ligne à réappliquer à chaque montée de version.

**Test par retrait de commit.**
Un test ne protège un commit MGDIS que s'il échoue quand le commit est absent.
Dans un worktree temporaire, pour chaque commit MGDIS qui a un test :

```bash
git worktree add --detach ../superset-retrait montee-version/<X.Y>
cd ../superset-retrait
git revert --no-commit <sha>
git checkout HEAD -- <fichiers de test du commit>
pytest <fichiers de test>        # ou npx jest : doit échouer
git reset --hard HEAD            # worktree temporaire uniquement
```

Après le dernier commit : `git worktree remove --force ../superset-retrait`.

Un test qui passe malgré le retrait ne protège rien : le renforcer, puis refaire le retrait.
Un conflit au retrait signale un commit dont d'autres commits MGDIS dépendent : sa perte ne passerait pas inaperçue.

**Diff de contrôle.**
Comparer les fichiers touchés par les commits MGDIS avant et après la montée de version :

```bash
git diff --name-only <ancienne base> origin/<A.B>-mgdis | sort > /tmp/delta-avant.txt
git diff --name-only upstream/<X.Y> montee-version/<X.Y> | sort > /tmp/delta-apres.txt
comm -3 /tmp/delta-avant.txt /tmp/delta-apres.txt
```

Chaque ligne s'explique par un commit abandonné, réduit ou retiré, ou par un fichier déplacé par l'upstream.
Une ligne sans explication signale un commit MGDIS perdu en route.
