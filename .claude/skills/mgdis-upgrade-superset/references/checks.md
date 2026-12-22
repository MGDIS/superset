# Check

The tools change from one version to the next (formatter, linter, Node version).
The commands to use come from the target version: the scripts of `superset-frontend/package.json`, `.pre-commit-config.yaml`, and the workflows in `.github/workflows/`.
After each change of target version, run `npm ci` again in `superset-frontend`, and install the Python dependencies again.

## Per-commit checks, during the rebase

Before the developer runs `git rebase --continue`, on the files of the commit:

1. Frontend, in `superset-frontend`:
   - types: `npm run type`;
   - format and lint: the commands of the `package.json` scripts of the target version, only on the files of the commit;
   - tests: `npx jest <test files of the commit>`.
2. Backend:
   - `pre-commit run --files <files of the commit>` (ruff, mypy and the other hooks of the target version);
   - `pytest <test files of the commit>`.
3. Translatable strings: if the commit adds strings, make sure that they are in `superset/translations/messages.pot`.
4. Added tests: a test goes in the MGDIS commit that it protects.
   A Python test file must match the `python_files` patterns of `pytest.ini`: if not, pytest never runs it.

The per-commit check is complete when each command passes.
Each failure must be an upstream defect, written in the upgrade log.

## Environment problems

**Frontend types.**
The frontend `tsconfig.json` uses TypeScript *project references*: `npm run type` reads the generated declaration files in the `lib/` folders of the packages.
If the `lib/` folders do not exist, you get hundreds of `TS6305` errors.
If the `lib/` folders come from a different branch, you get false errors about the old code.
Examples: an export that does not exist, an incorrect number of arguments.
In both cases, build again (`npx tsc --build`, or `npx tsc --build packages/<package>/tsconfig.json` for one package).
Then run `npm run type` again, and clean with `npm run prune`.
Use the result of `npm run type`, not the result of `tsc --build`, which shows errors that the CI does not see.

**Local configuration.**
The Python subprocesses of the tests load a `superset_config.py` file at the root of the repository.
Run `pytest` with the `PYTHONSAFEPATH=1` prefix to ignore this file.

**Multiple worktrees.**
In a previous upgrade, more than one worktree shared a venv, installed in editable mode from one of them.
The pytest results were different from one worktree to another.
Run pytest with a venv that you installed from the worktree under test.

**Integration tests.**
They need PostgreSQL or MySQL: with SQLite, some tests fail because SQLite limits the number of SQL variables.

**Local database.**
After `superset db upgrade`, the return of a database to the previous version is not simple.
Make a backup of a local database of the previous version before you run `superset db upgrade` on it.

## Full checks, before you publish

| #   | Check                   | Command or method                                                                | Expected                               |
|-----|-------------------------|----------------------------------------------------------------------------------|----------------------------------------|
| 1   | Linear history          | `git rev-list --merges --count upstream/<X.Y>..upgrade/<X.Y>`                    | `0`                                    |
| 2   | No upstream commit lost | `git rev-list --count upgrade/<X.Y>..upstream/<X.Y>`                             | `0`                                    |
| 3   | Alembic                 | `superset db heads`, then `superset db upgrade` on two databases (see below)     | one head; both databases migrate       |
| 4   | Backend                 | full `pytest tests/unit_tests/`, then the integration tests of the MGDIS commits | only upstream defects                  |
| 5   | Frontend                | `npm run lint`, `npm run type`, full `npm run test`                              | only upstream defects                  |
| 6   | Pre-commit              | `pre-commit run --all-files`                                                     | only upstream defects                  |
| 7   | Revert test             | see below                                                                        | each test that protects a commit fails |
| 8   | Control diff            | see below                                                                        | each difference has an explanation     |
| 9   | Manual tests            | see below                                                                        | the MGDIS behavior in each scenario    |

**Alembic.**
Run `superset db upgrade` on an empty database, then on a copy of a database of the previous version.
The second database reproduces the deployment of the target version: a migration chain error appears only there.

**Full test suite.**
An MGDIS commit that changes a shared component can break tests in other parts of the code.
The test suites of the changed files are not enough: run the full test suite, in shards if necessary (`npm run test -- --shard=<n>/8`).
The upstream frontend CI sets the Node version of the tests: use the same version to get the same results.

**mypy.**
`pre-commit run mypy --all-files` finds type errors that the per-commit check (`--files`) does not find.

**Upstream defect.**
A failure is an upstream defect only if you reproduce it on a worktree of the target version without MGDIS commits (`git worktree add --detach ../superset-<X.Y>-upstream upstream/<X.Y>`).
Report an upstream defect to the upstream.
A fix in the fork adds one more line to apply again at each upgrade.

**Revert test.**
A test protects an MGDIS commit only if the test fails when the commit is not there.
In a temporary worktree, run these commands for each MGDIS commit that has a test.

```bash
git worktree add --detach ../superset-revert upgrade/<X.Y>
cd ../superset-revert
git revert --no-commit <sha>
git checkout HEAD -- <test files of the commit>
pytest <test files>              # or npx jest: must fail
git reset --hard HEAD            # temporary worktree only
```

After the last commit: `git worktree remove --force ../superset-revert`.

A test that passes after the revert protects nothing: make it stronger, then do the revert test again.
A conflict during the revert shows that other MGDIS commits depend on this commit.
If the upgrade loses this commit, the commits that depend on it break, and the loss becomes visible.

**Control diff.**
These commands compare the files that the MGDIS commits change, before and after the upgrade.

```bash
git diff --name-only <old base> origin/<A.B>-mgdis | sort > /tmp/delta-before.txt
git diff --name-only upstream/<X.Y> upgrade/<X.Y> | sort > /tmp/delta-after.txt
comm -3 /tmp/delta-before.txt /tmp/delta-after.txt
```

Each line has one of these explanations: a dropped, reduced or withdrawn commit, or a file that the upstream moved.
A line without an explanation shows an MGDIS commit that the upgrade lost.

**Manual tests.**
Write a manual test scenario for each MGDIS commit that changes a visible behavior.
Use the data of `superset load-examples`, so that each developer can do the scenario again.
The `Checks` section of the upgrade log gives each scenario and its result.
