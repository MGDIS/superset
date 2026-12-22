# CI and Docker

The CI of the fork runs on GitHub Actions on each push.
On a push, the workflows start only for `master` and for the branches that match `[0-9].[0-9]*`.
`docker.yml` also starts for the `feat/*`, `fix/*` and `chore/*` branches.
In these patterns, `*` does not match `/`: a push of `upgrade/<X.Y>` starts no workflow.

To start the CI during the upgrade, push the work branch to the test branch `<X.Y>-mgdis-test`.

```bash
git push origin upgrade/<X.Y>:<X.Y>-mgdis-test
```

Do this push only for the CI, and only after the developer agrees.
After each rewrite of the work branch, push it again with `git push --force-with-lease origin upgrade/<X.Y>:<X.Y>-mgdis-test`.
The test branch is not a published branch, so you can force-push it.
After you publish the work branch, delete the test branch and its Docker images.

## Read the results

- On a push, `scripts/change_detector.py` reads only the last commit.
  If this commit changes no Python file, the CI skips the Python test jobs, and their workflows pass.
  To start all the Python tests, start `superset-python-unittest.yml`, `superset-python-integrationtest.yml` and `superset-python-presto-hive.yml` manually.
  The command is `gh --repo MGDIS/superset workflow run <workflow> --ref <X.Y>-mgdis-test`.
  From `7.0-mgdis`, the MGDIS commit `ci: allow manual runs of the Python test workflows` adds the `workflow_dispatch` event to these workflows.
- On the first push of the test branch, and after a force-push, the pre-commit job checks all the files.
  It can fail because of upstream defects: compare with the target version before you fix them.

## MGDIS workflows

The MGDIS commits adapt the CI to the fork:
- `docker.yml` publishes the images of each branch that it builds, as `mgdis/superset:<branch>-<preset>`;
- `tag-release.yml` publishes the release images when we publish a GitHub release with a `<X.Y>-mgdis.N` tag;
- the MGDIS commits delete the workflows that publish for the Apache project (documentation, Helm chart, npm packages, ephemeral environments).

Write these workflows again from the files of the target version, without the old content.
Start from the workflow of the target version, and apply the MGDIS logic again.
This command lists the upstream changes to these files.

```bash
git diff <old base> upstream/<X.Y> -- .github/workflows/docker.yml .github/workflows/tag-release.yml .github/actions/ scripts/
```

A workflow that MGDIS deleted and that the upstream changed stays deleted (`git rm`).
Also delete a new upstream workflow that publishes for the Apache project, except when GitHub skips its jobs on the fork.
Write each new upstream workflow in the upgrade log, deleted or kept.

Items to check in the target version:
- the list of image presets: MGDIS builds `lean` and `dev` on the branches, and the release presets on the tags, never the full image;
- the scripts that the workflows call (for example `scripts/docker-build-plan.sh`): the upstream often publishes only from `master`, but MGDIS publishes from each branch;
- the Docker Hub repository name: `mgdis/superset`.

## supersetbot

The Docker workflows call supersetbot, from the fork `MGDIS/supersetbot`.
This fork uses the same branch and tag model as the Superset fork:
- `main` and the version branches (`0.5`…) are exact copies of the upstream supersetbot repository: never commit to them;
- the MGDIS changes are on `<version>-mgdis`;
- the MGDIS versions are annotated tags `<upstream version>-mgdis.N`.

`.github/actions/setup-supersetbot/action.yml` pins one of these tags with `ref:`.
For the target version:
1. Find the supersetbot version that the upstream CI uses (npm package `supersetbot@<version>`).
2. Make sure that a `<version>-mgdis.N` tag exists and supports the presets of the target version.
   For an unknown preset, supersetbot builds `lean` without an error: the `docker-command-check` job shows it.
3. If no such tag exists, prepare it in `MGDIS/supersetbot`, then update the `ref:` of the work branch.

The previous published branch keeps its own `ref:`: a new supersetbot tag does not change its builds.

## End of the step

- The workflows of the test branch pass, with `docker-command-check` and the Python test jobs.
  Each failure is an upstream defect, or we fixed it.
- The CI pushes the expected `mgdis/superset:<X.Y>-mgdis-test-<preset>` images to Docker Hub.
- For each workflow, the upgrade log gives the parts from the target version and the parts from MGDIS.
