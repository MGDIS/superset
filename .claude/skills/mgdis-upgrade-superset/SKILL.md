---
name: mgdis-upgrade-superset
description: >-
  Upgrade of the MGDIS fork of Apache Superset: replay the MGDIS commits on a new upstream version, until you publish the X.Y-mgdis branch.
  Use it to prepare or do an upgrade.
  Use it to rebase the work branch on a new release candidate, or to resolve a conflict of this rebase.
  Use it to decide the outcome of an MGDIS commit, to do the catch-up from the previous published branch, or to publish X.Y-mgdis.
  A patch update, or another PR on a published branch, follows the standard process.
---

# Upgrade of the MGDIS fork

Read `mgdis/GLOSSARY.md` first.
This skill uses its terms with their exact meaning: target version, work branch, published branch, replayed, dropped, reduced and withdrawn commits, catch-up, upgrade log.
The upgrade logs of the previous upgrades are in `mgdis/upgrades/`.
The log of the previous upgrade records the decisions that we made on the same MGDIS commits.

Notation:
- `<A.B>`: version of the previous published branch, for example `6.2`;
- `<X.Y>`: target version, for example `7.0`;
- remotes: `origin` = `MGDIS/superset`, `upstream` = `apache/superset`.

## Collaboration rules

These rules apply during the full upgrade.

- The agent edits the working tree, and the developer controls the index and the history.
  The developer runs `git add` and `git rebase --continue`, unless the developer explicitly asks the agent to run these commands.
  The agent commits only when the developer explicitly asks for it.
- Nobody rewrites the history of a published branch: each fix goes in a new commit, in a PR.
  Rebase, fixup and force-push are only for the work branch.
- On the work branch, a fix goes in the MGDIS commit that added the defect:
  - last replayed commit (`HEAD`): `git commit --amend --no-edit --only -- <file>`, which keeps the index of the commit in progress;
  - older commit: write the fix in the log, then use `git commit --fixup=<sha>` and `git rebase -i --autosquash` after the rebase.
- Before each rewrite of the work branch (rebase, autosquash), create a backup branch `backup/upgrade-<X.Y>-<date>`.
  After the rewrite, `git diff <backup> upgrade/<X.Y>` must show only the planned changes.
  Delete the backup branches after you publish the work branch.
- The `gh` commands always use the fork: `gh --repo MGDIS/superset …`.
  Without `--repo`, `gh` uses the upstream repository.
- The repository is public.
  The upgrade log, the commits and the PRs contain only technical facts.
  The private data (deployment, customers, permission matrix) goes in the private supplement.
  The private supplement is one file per upgrade, in the `docs/` folder of the GitLab project `data-platform/superset`, named after the target version.
  Write it in the language of this project.
  Ask the developer for the path of their local clone of this project.

## The upgrade log

The upgrade log `mgdis/upgrades/<X.Y>.md` is the record of the upgrade: another developer must be able to continue the upgrade from it.
Write it in the repository language, which is the language of the root `README.md`.
Update it after each decision: do not wait for the end of a step.
During the rebase, Git does not track it: commit it on the work branch after the catch-up.

Sections, in this order:
1. `Reference points`: target version and its SHA, old base, last commit of the previous published branch, work branch, commands, dates.
2. `MGDIS commit outcomes`: one table, with one row for each MGDIS commit (number, original SHA, subject, outcome, reason).
3. `Decisions`: the resolution rules and the choices, with their reasons.
4. `Checks`: checks and results, pre-existing defects of the target version.
5. `CI and Docker`.
6. `Deployment`: public part only; the other data goes in the private supplement.
7. `Catch-up`.
8. `Open points`.

## Procedure

### 1. Prepare

1. `git fetch upstream --tags && git fetch origin`.
2. Find the old base: `git merge-base origin/<A.B>-mgdis upstream/<A.B>`.
3. Write the SHA of the last commit of `origin/<A.B>-mgdis` in the reference points: the catch-up starts after this commit.
4. Create the work branch in a dedicated worktree, and make sure that it tracks no remote branch:
   ```bash
   git worktree add ../superset-upgrade-<X.Y> -b upgrade/<X.Y> origin/<A.B>-mgdis
   git -C ../superset-upgrade-<X.Y> branch --unset-upstream
   ```
   With the worktree, the main working tree stays available.
   If the branch tracks no remote branch, a `git push` without arguments fails, and does not push to a different branch.
5. List the MGDIS commits: `git log --oneline --reverse <old base>..upgrade/<X.Y>`.
   `git rev-list --merges --count <old base>..upgrade/<X.Y>` must return `0`.
6. Create the upgrade log with its reference points and one row for each MGDIS commit.

The step is complete when the log lists each MGDIS commit and contains the three reference SHAs.

### 2. Analyze the MGDIS commits

Follow `references/analyze-commits.md`.
The analysis gives a provisional outcome to each MGDIS commit.
The rebase confirms or changes this outcome.

Then start the interactive rebase:

```bash
git rebase -i --onto upstream/<X.Y> <old base> upgrade/<X.Y>
```

Use `--onto` with the old base, so that the rebase replays only the MGDIS commits.
Without `--onto`, `git rebase upstream/<X.Y>` also replays the commits of the upstream `<A.B>` branch that `<X.Y>` does not contain.
Examples: the release commits of `<A.B>`, and the backports that Git does not see as the same patch.

In the rebase todo list:
- set `drop` on the dropped and withdrawn commits;
- set `edit` on all the other commits, so that the rebase stops after each commit, even when there is no conflict.

Never give `<A.B>-mgdis` as the last argument.
If you do, the rebase moves the published branch.

The step is complete when each MGDIS commit has an outcome and a reason in the log, and the rebase todo list applies them.

### 3. Resolve the conflicts and check the consistency

The rebase stops on each MGDIS commit: on a conflict, or after it applies the commit, because of `edit`.
At each stop:
1. If there is a conflict, resolve it with `references/conflicts.md`.
2. Check the consistency of the commit with the target version, with or without a conflict.
   A commit can apply without a conflict and still be wrong in the target version: the diff text applies, but its meaning changed.
3. Run the per-commit checks of `references/checks.md`.

For the consistency check, read the diff of the commit.
After an `edit` stop, use `git show HEAD` (last replayed commit); on a conflict, use `git show REBASE_HEAD` (commit in progress).
Compare this diff with the target version code around each changed line, with these five criteria:
- **Need**: does the problem or the gap that the commit fixes still exist in the target version?
  If possible, reproduce it on the target version without the commit.
- **Overlap**: does the target version already do the same thing, for example with a property, a function or the upstream fix?
  If yes, the commit becomes a reduced or a dropped commit.
- **Used names**: do the names, fields, properties, APIs, feature flags and config keys of the commit still exist in the target version?
  Make sure that the target version did not deprecate or rename them.
  Replace a deprecated name with its successor in the same commit.
- **Side effects**: does the commit change the behavior of other code of the target version?
  Read the callers of the changed functions.
- **Tests**: do its tests still check the MGDIS behavior, and not only fixtures that we changed to make the tests pass?

If Git skips a commit because it became empty, write it as a dropped commit in the log.

On a conflict, a fix is part of the resolution.
After an `edit` stop, the agent leaves the fix in the working tree.
The developer then adds it to the commit with `git commit --amend --no-edit --only -- <file>`.

For a commit, the step is complete when its checks pass and the log contains:
- the result of the consistency check: outcome confirmed or changed, and why;
- the resolution rule, if there was a conflict.

### 4. Check

Follow `references/checks.md`: per-commit checks during the rebase, then full checks before you publish.

The step is complete when each full check has a result in the log.
Each failure is a pre-existing defect of the target version, or we fixed it.

### 5. CI and Docker

Follow `references/ci-docker.md`.

The step is complete when the CI of the fork passes on the work branch, and the CI pushes the expected Docker images to Docker Hub.

### 6. Deployment

Follow `references/deployment.md`.

The step is complete when the log and the private supplement list these items:
- each data migration;
- each changed config key;
- each dependency to add to the deployment.

### 7. Catch-up

The previous published branch often receives MGDIS commits during the upgrade:

```bash
git log --oneline --reverse <SHA from step 1>..origin/<A.B>-mgdis
```

For each commit, decide its outcome as in step 2.
Cherry-pick the replayed and reduced commits to the work branch: `git cherry-pick <sha>`.
A commit that applies only to the previous version (for example, a pin of a CI tool) is a dropped commit.
If a later commit of the same range cancels a commit, drop the cancelled commit.
Also drop the later commit if it only cancels the first one.
After the catch-up, commit the upgrade log on the work branch.

The step is complete when each commit of this range has an outcome in the `Catch-up` section of the log.

### 8. Publish

1. Run the full checks of `references/checks.md` again on the final state.
2. Publish the work branch under the name of the published branch: `git push origin upgrade/<X.Y>:<X.Y>-mgdis`.
3. After this push, nobody rewrites the history of `<X.Y>-mgdis`.
4. The release tags use the format `<X.Y>-mgdis.N`, and `N` starts again at 1 for each upstream version.
   Do not create a tag during the upgrade.

The step is complete when `origin/<X.Y>-mgdis` exists, and the log gives the publication date and the published SHA.

## New release candidate

When the upstream tags a new release candidate of the target version during the upgrade, rebase the work branch:

```bash
git rebase -i --onto upstream/<X.Y> <target version SHA of the reference points> upgrade/<X.Y>
```

Update the reference points of the log with the new SHA.
List the files that the new release candidate changes: `git diff --name-only <old SHA> upstream/<X.Y>`.
Set `edit` on each MGDIS commit that changes one of these files.
At each stop, do steps 3 and 4.
The new upstream commits can make an MGDIS commit a dropped commit.
Do the analysis of step 2 again on the MGDIS commits that these upstream commits concern.
