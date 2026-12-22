---
name: mgdis-upgrade-superset
description: >-
  Upgrade of the MGDIS fork of Apache Superset: replay the MGDIS commits on a new upstream version, until you publish the X.Y-mgdis branch.
  Use it to prepare or do an upgrade.
  Use it to rebase the work branch on a new release candidate, or to resolve a conflict of this rebase.
  Use it to decide the outcome of an MGDIS commit, to do the catch-up from the previous published branch, or to publish X.Y-mgdis.
  Do not use it for a patch update, or for another PR on a published branch.
---

# Upgrade of the MGDIS fork

Read `mgdis/GLOSSARY.md` first.
This skill uses its terms with their exact meaning.
The upgrade logs of the previous upgrades are in `mgdis/upgrades/`.
The log of the previous upgrade records the decisions that we made on the same MGDIS commits.

Notation:
- `<A.B>`: version of the previous published branch, for example `6.2`;
- `<X.Y>`: target version, for example `7.0`;
- `<old base>`, `<target SHA>` and `<last published SHA>`: the three reference SHAs that step 1 finds;
- remotes: `origin` = `MGDIS/superset`, `upstream` = `apache/superset`.

## Collaboration rules

These rules apply during the full upgrade.

- The agent edits the working tree, and the developer controls the index and the history.
  The developer runs `git add` and `git rebase --continue`, unless the developer explicitly asks the agent to run these commands.
  The agent commits only when the developer explicitly asks for it.
- An IDE can overwrite an edit of the agent when the file is open in the IDE.
  After each edit, the agent reads the file again with `grep` to make sure that the edit is there.
- Nobody rewrites the history of a published branch: each fix goes in a new commit, in a PR.
  Rebase, fixup and force-push are only for the work branch.
- On the work branch, a fix goes in the MGDIS commit that added the defect:
  - last replayed commit (`HEAD`): `git commit --amend --no-edit --only -- <file>`, which keeps the index of the commit in progress;
  - older commit: write the fix in the open points of the log, then use `git commit --fixup=<sha>` and `git rebase -i --autosquash` after the rebase.
- Before each rewrite of the work branch (rebase, autosquash), create a backup branch `backup/upgrade-<X.Y>-<date>`.
  After the rewrite, `git diff <backup> upgrade/<X.Y>` must show only the planned changes.
  Delete the backup branches after you publish the work branch.
- The `gh` commands always use the fork: `gh --repo MGDIS/superset …`.
  Without `--repo`, `gh` uses the upstream repository.
- The repository is public.
  The upgrade log, the commits and the PRs contain only technical facts.
  The private data goes in the private supplement: `mgdis/GLOSSARY.md` gives its content and its location.
  Ask the developer for the path of their local clone of the GitLab project of the private supplement.

## The upgrade log

The upgrade log `mgdis/upgrades/<X.Y>.md` is the record of the upgrade: another developer must be able to continue the upgrade from it.
It gives the result of the upgrade, not its history: no dates, and no list of the steps that we did.
Write it in the repository language, which is the language of the root `README.md`.
Update it after each decision: do not wait for the end of a step.
During the rebase, Git does not track it: commit it on the work branch after the catch-up.

Sections, in this order:
1. `Reference points`: target version, `<target SHA>`, `<old base>`, `<last published SHA>`, work branch.
2. `MGDIS commit outcomes`: one table, with one row for each MGDIS commit (number, original SHA, subject, outcome, reason).
3. `Decisions`: the resolution rules and the choices, with their reasons.
4. `Checks`: checks and results, upstream defects.
5. `CI and Docker`.
6. `Deployment`: public part only; the other data goes in the private supplement.
7. `Catch-up`.
8. `Open points`.

## Procedure

### 1. Prepare

1. `git fetch upstream --tags && git fetch origin`.
2. Find `<old base>`: `git merge-base origin/<A.B>-mgdis upstream/<A.B>`.
3. Find `<target SHA>`: `git rev-parse upstream/<X.Y>`.
4. Find `<last published SHA>`, the last commit of the previous published branch: `git rev-parse origin/<A.B>-mgdis`.
   The catch-up starts after this commit.
5. Create the work branch in a dedicated worktree, and make sure that it tracks no remote branch.
   ```bash
   git worktree add ../superset-upgrade-<X.Y> -b upgrade/<X.Y> origin/<A.B>-mgdis
   git -C ../superset-upgrade-<X.Y> branch --unset-upstream
   ```
   With the worktree, the main working tree stays available.
   If the branch tracks no remote branch, a `git push` without arguments fails, and does not push to a different branch.
6. List the MGDIS commits: `git log --oneline --reverse <old base>..upgrade/<X.Y>`.
   `git rev-list --merges --count <old base>..upgrade/<X.Y>` must return `0`.
7. Create the upgrade log with its reference points and one row for each MGDIS commit.

The step is complete when the log lists each MGDIS commit and contains the three reference SHAs.

### 2. Analyze the MGDIS commits

Follow `references/analyze-commits.md`.
The analysis gives a provisional outcome to each MGDIS commit.
The rebase confirms or changes this outcome.

Then start the interactive rebase with this command.

```bash
git rebase -i --onto upstream/<X.Y> <old base> upgrade/<X.Y>
```

Use `--onto` with the old base, so that the rebase replays only the MGDIS commits.
Without `--onto`, `git rebase upstream/<X.Y>` also replays the commits of the upstream `<A.B>` branch that `<X.Y>` does not contain.
Examples: the release commits of `<A.B>`, and the backports that Git does not see as the same patch.

In the rebase todo list:
- set `drop` on the dropped and withdrawn commits;
- set `edit` on all the other commits: the rebase then stops after each commit, with or without a conflict.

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
4. Before `git rebase --continue`, make sure that `git diff --cached --name-only` lists only the files of the commit.
   A local file in the index goes into the commit: in a previous upgrade, a local change of `docker-compose-dev.yml` went into an MGDIS commit.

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
After an `edit` stop, the agent leaves the fix in the working tree, and the developer amends `HEAD`.

For a commit, the step is complete when its checks pass and the log contains:
- the result of the consistency check: outcome confirmed or changed, and why;
- the resolution rule, if there was a conflict.

### 4. Full checks

After the end of the rebase, run the full checks of `references/checks.md`.

The step is complete when each full check has a result in the log.
Each failure is an upstream defect, or we fixed it.

### 5. CI and Docker

Follow `references/ci-docker.md`.
Its `End of the step` section gives the conditions to complete the step.

### 6. Deployment

Follow `references/deployment.md`.
Its `End of the step` section gives the conditions to complete the step.

### 7. Catch-up

The previous published branch often receives MGDIS commits during the upgrade.
This command lists them.

```bash
git log --oneline --reverse <last published SHA>..origin/<A.B>-mgdis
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
   The `*-mgdis-creation-update` ruleset of the fork blocks this push, except for the users with the admin role of the repository.
3. After this push, nobody rewrites the history of `<X.Y>-mgdis`.
4. The release tags use the format `<X.Y>-mgdis.N`, and `N` starts again at 1 for each upstream version.
   Do not create a tag during the upgrade.

The step is complete when `origin/<X.Y>-mgdis` exists, and the log gives the published SHA.

## New release candidate

When the upstream tags a new release candidate of the target version, rebase the work branch on it:
1. List the files that the new release candidate changes: `git diff --name-only <target SHA> upstream/<X.Y>`.
2. Do the analysis of step 2 again on the MGDIS commits that the new upstream commits concern.
   These upstream commits can make an MGDIS commit a dropped commit.
3. Start the rebase: `git rebase -i --onto upstream/<X.Y> <target SHA> upgrade/<X.Y>`.
4. In the rebase todo list, set `drop` on the new dropped commits.
   Set `edit` on each MGDIS commit that changes one of these files.
5. At each stop, do step 3.
   After the rebase, do step 4.
6. Write the new SHA of `upstream/<X.Y>` in the reference points: it becomes `<target SHA>`.
