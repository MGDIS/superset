# Deployment

This step prepares the deployment of the target version on the MGDIS instances.
The repository is public: the upgrade log contains only technical facts.
The other data goes in the private supplement, in the GitLab project `data-platform/superset`: deployment configuration, instances and customers, permission matrix, schedule.
Ask the developer for the path of their local clone of this project.
The private supplement follows the MR process of this project.

## Breaking changes

```bash
git diff upstream/<A.B> upstream/<X.Y> -- UPDATING.md
```

For each entry, decide whether it changes the MGDIS deployment.
Examples: renamed or removed config key, removed feature flag, changed default value, system dependency.
The upgrade log lists the keys and the feature flags to change; the private supplement gives the values of the deployment.

## Database migrations

List the migrations that the upstream added:

```bash
git diff --name-only --diff-filter=A <old base> upstream/<X.Y> -- superset/migrations/versions/
```

Read the migrations that change data, not only the schema.
A data migration on a table of an MGDIS feature (permissions, roles, owners) changes the behavior of the instances.
The upgrade log describes the state before and after.

When we withdraw an MGDIS commit, the tables that its migration created stay in the database, and no code reads them.
The users who got access through these tables lose this access until we deploy the new code of the feature.

## Withdrawn commits

A withdrawn commit with a feature that production uses blocks the deployment.
Write the feature again before the deployment of the target version.
The upgrade log shows it in the open points.
Use the permission matrix of the private supplement to check the new code.

## Deployment dependencies

The deployment uses the `lean` image of the fork.
The deployment image adds the other dependencies (database drivers, MCP server, browser).
The project `data-platform/superset` builds this image; the `Dockerfile` of the fork stays the upstream file.
For each feature of the target version that MGDIS uses, find its Python dependencies in `pyproject.toml` (optional groups).
Write them in the upgrade log.

## End of the step

- The upgrade log lists each data migration, each config key or feature flag to change, and each dependency to add.
- The private supplement exists, with these items and the values of the MGDIS deployment.
- The open points list the withdrawn commits that block the deployment.
