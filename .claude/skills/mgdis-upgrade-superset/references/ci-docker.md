# CI and Docker

The CI of the fork runs on GitHub Actions on each push.
To start the CI during the upgrade, push the work branch under its own name: `git push origin upgrade/<X.Y>`.
Do this push only for the CI, and only after the developer agrees.
After each rebase, push it again with `git push --force-with-lease origin upgrade/<X.Y>`: it is a work branch, not a published branch.

## MGDIS workflows

The MGDIS commits adapt the CI to the fork:
- `docker.yml` publishes the images of each pushed branch, as `mgdis/superset:<branch>-<preset>`;
- `tag-release.yml` publishes the release images for each `<X.Y>-mgdis.N` tag;
- the MGDIS commits delete the workflows that publish for the Apache project (documentation, Helm chart, npm packages, ephemeral environments).

Write these workflows again from the files of the target version, without the old content.
Start from the workflow of the target version, and apply the MGDIS logic again.
To list the upstream changes to these files:

```bash
git diff <old base> upstream/<X.Y> -- .github/workflows/docker.yml .github/workflows/tag-release.yml .github/actions/ scripts/
```

A workflow that MGDIS deleted and that the upstream changed stays deleted (`git rm`).
Also delete a new upstream workflow that publishes for the Apache project, and write it in the upgrade log.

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

- The workflows of the work branch pass, with `docker-command-check`.
- The CI pushes the expected `mgdis/superset:upgrade-<X.Y>-<preset>` images to Docker Hub.
- For each workflow, the upgrade log gives the parts from the target version and the parts from MGDIS.
