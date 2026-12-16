# Analyze the MGDIS commits

For each MGDIS commit, the question is: does this commit still have a purpose in the target version, and in what form?

## Possible outcomes

| Outcome                          | When                                                                                                                  | In the rebase todo list                  |
|----------------------------------|-----------------------------------------------------------------------------------------------------------------------|------------------------------------------|
| replayed commit                  | the changed code still exists in the target version, and the need is still there                                      | `edit`                                   |
| replayed commit, with adaptation | the need is still there, but the code changed: paths, APIs, tools                                                     | `edit`, then resolution                  |
| reduced commit                   | the target version already contains a part, or a part is not necessary                                                | `edit`, then remove the unnecessary part |
| dropped commit                   | the target version contains it, another MGDIS commit covers or cancels it, or it applies only to the previous version | `drop`                                   |
| withdrawn commit                 | the feature uses a concept that the target version removed or replaced                                                | `drop`, new code after the rebase        |

## Automatic detection

```bash
git cherry -v upstream/<X.Y> upgrade/<X.Y> <old base>
```

A `-` line shows a commit with a patch that already exists in the target version: it is a dropped commit.
A `+` line proves nothing: an upstream backport that we adapted to the previous version does not have the same patch-id.
The manual analysis decides.

## Manual analysis, commit by commit

1. Read the commit, with its message: `git show <sha>`.
2. Read the changed code in the target version: `git show upstream/<X.Y>:<path>`.
   If the file does not exist, the upstream probably moved it.
   `git log --oneline -1 <old base>..upstream/<X.Y> -- <old path>` gives the commit that deleted it, and `git show --stat -M <sha>` gives its new location.
3. Check whether the upstream made the same change:
   - upstream backport: find the PR in the commit message, then run `git merge-base --is-ancestor <upstream sha> upstream/<X.Y>`;
   - other commit: `git log --oneline -S '<code extract>' <old base>..upstream/<X.Y>`;
   - open PR: `gh search prs --repo apache/superset '<keywords>'`;
   - open issue: `gh search issues --repo apache/superset '<keywords>'`.
4. Read the breaking changes of the target version:
   ```bash
   git diff upstream/<A.B> upstream/<X.Y> -- UPDATING.md
   ```
   An MGDIS commit that uses a removed or renamed concept (role, feature flag, column, model) is probably a withdrawn commit.
5. Find the dependencies: when you withdraw a commit, also withdraw the MGDIS commits that depend on it.
6. Before you drop a commit, show the target version code that covers it.
   If possible, write a test that fails without this code and passes with it.
7. Write the outcome and the reason in the upgrade log, with the upstream PR if it exists.
   For an upstream backport that we keep, also write the upstream branches that contain the fix: `git branch -r --contains <upstream sha>`.
   At the next upgrade, this commit will probably be a dropped commit.

An original MGDIS commit becomes one replayed commit at most, without squash or split.
In a previous upgrade, a split (code in one commit, `.po` file in another commit) lost half of a commit, and no check found the loss.

## Special cases

**Translations.**
A commit that adds a translatable string must also add it manually to `superset/translations/messages.pot`.
If not, the test that checks that this file is up to date fails.
Do not replay the `.po` files as they are.
Start from the `.po` file of the target version, and apply only the MGDIS strings again.
`git diff <old base> origin/<A.B>-mgdis -- superset/translations/fr/` gives these strings.

**`package.json` and `package-lock.json`.**
Start from the lock file of the target version, and generate it again only if `package.json` changes.
Apply an MGDIS change to `package.json` manually again, only if the change is still necessary.
`npx update-browserslist-db` changes and sorts `package.json`: do not run it on the work branch.

**GitHub workflows and Docker.**
Write them again from the files of the target version: see `ci-docker.md`.

**Alembic migrations.**
Read the dedicated section of `conflicts.md` before you change an MGDIS migration.

## Withdrawn commits

For each withdrawn commit, the upgrade log describes the behavior that the commit added, from its message, its diff and its tests.
This description is the specification for the new code.
Write an ADR in `mgdis/adr/` for a withdrawal decision with consequences for the next steps (data migration, removal of an access mechanism).
