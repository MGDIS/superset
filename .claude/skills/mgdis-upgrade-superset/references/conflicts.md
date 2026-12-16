# Resolve the conflicts

At each conflict stop, the commit in progress is `REBASE_HEAD`.
`git show REBASE_HEAD` gives its message and its diff: this is the MGDIS delta to keep.

## Before you resolve a `UU` file

Compare the working tree file with each stage of the index:

```bash
for stage in 1 2 3; do git show :$stage:<file> | diff -q - <file> > /dev/null && echo "same as stage $stage"; done
```

| Stage | Content                                                 |
|-------|---------------------------------------------------------|
| 1     | common base                                             |
| 2     | target version, with the MGDIS commits already replayed |
| 3     | commit in progress                                      |

An IDE merge tool sometimes writes the stage 1 content to the working tree file, without conflict markers.
If you resolve from this content, you lose the target version changes and the MGDIS delta.
In this case, start again from stage 2 (`git show :2:<file> > <file>`), and apply the delta of `git show REBASE_HEAD -- <file>` again.

## Resolution principle

Keep the structure of the target version, and add the MGDIS delta to it.
Do not copy back blocks of old code from the previous published branch: keep each MGDIS line for a reason.

For each resolved file, the upgrade log gives the rule, for example: "`docker.yml` matrix: preset list of the target version, MGDIS publication logic".

## Common cases

**The upstream deleted a file, and the MGDIS commit changes it.**
Find the new location of the code (see `analyze-commits.md`), and apply the delta again there.
If you keep the MGDIS version of the file, the file returns, but no code imports it, and no error shows the problem.
If the upstream also removed the feature, remove the file with `git rm`, and write the decision in the log.

**The MGDIS commit breaks tests of the target version.**
An MGDIS label, fixture or mock can make an upstream test fail.
First, align the commit with the target version: same label, same structure.
Change the test, in the same MGDIS commit, only when the MGDIS behavior is intentionally different, and write why.

**`.po` files.**
Start from the `.po` file of the target version, and apply only the MGDIS strings again.
`msgfmt --check-format` can show errors in the unchanged `.po` file of the target version.
Compare with this file before you link an error to the MGDIS commit.

**`package-lock.json`.**
Start from the lock file of the target version, and generate it again only if `package.json` changes.

## Alembic migrations

A production database at the revision of an MGDIS migration must be able to apply the migrations of the target version.

- The MGDIS migration stays the same: same `revision`, same `down_revision`, same file name.
- If the upstream added a migration with the same parent, change its `down_revision`.
  Make it point to the MGDIS migration, and add a `# MGDIS:` comment on this line.
- If the MGDIS revision becomes the Alembic head, `superset db upgrade` applies no migration.
  Alembic sees the production database as up to date, and returns exit code 0.
- After each conflict on a migration, `superset db heads` must return one revision.

This `down_revision` change is a change to an upstream file.
Apply it again at each upgrade, and write it in the log.

You can withdraw an MGDIS migration, with its commit, only if no production database is at its revision.
Its tables then stay in the database, and no code reads them: the `Deployment` section of the log records it.

## Fix a replayed commit

- Last replayed commit (`HEAD`): `git commit --amend --no-edit --only -- <file>`, which does not change the files already in the index for the commit in progress.
- Older commit: write the fix in the open points of the log.
  Apply it with a `fixup` after the rebase.
