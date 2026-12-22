<!--
Licensed to the Apache Software Foundation (ASF) under one
or more contributor license agreements.  See the NOTICE file
distributed with this work for additional information
regarding copyright ownership.  The ASF licenses this file
to you under the Apache License, Version 2.0 (the
"License"); you may not use this file except in compliance
with the License.  You may obtain a copy of the License at

  http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing,
software distributed under the License is distributed on an
"AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, either express or implied.  See the License for the
specific language governing permissions and limitations
under the License.
-->

# MGDIS fork of Apache Superset

MGDIS maintains a fork of Apache Superset.
Almost all the code comes from the upstream, and MGDIS adds its own commits.
This glossary defines the terms that we use for the upgrades of the fork.

## Repositories and versions

**Upstream**: the Apache Superset project, which the MGDIS fork copies.
_Avoid_: origin, source project

**Target version**: the upstream version on which we replay the MGDIS commits during an upgrade.
It changes with each release candidate, until the final release.
_Avoid_: destination version

**Old base**: the commit of the upstream `A.B` branch on which the previous published branch `A.B-mgdis` starts.
`git merge-base origin/A.B-mgdis upstream/A.B` gives it.
_Avoid_: old upstream, previous base

**Upgrade**: the process that moves the MGDIS fork from one upstream version to a more recent upstream version.
We name an upgrade after its target version: the 7.0 upgrade goes from 6.2 to 7.0.
_Avoid_: migration, port, version bump

**Patch update**: the process that moves a published branch to a later patch release of the same upstream version X.Y.
For example, a patch update goes from 7.0.0 to 7.0.1.
A patch update is not an upgrade.
_Avoid_: minor upgrade

## Branches

**Work branch**: a branch where we replay the MGDIS commits on the target version.
We can rebase it as many times as necessary, for example to start again from a new release candidate.
_Avoid_: working branch, temporary branch

**Test branch**: a copy of the work branch, in the fork, with the name `X.Y-mgdis-test`, only to start the CI.
We delete it, with its Docker images, after we publish the work branch.
_Avoid_: CI branch

**Published branch**: a branch of the fork that contains the MGDIS commits of a version, and that the team uses.
Nobody rewrites its history.
_Avoid_: MGDIS branch, production branch, release branch

## Commits

**MGDIS commit**: a commit of a published branch that does not exist in the upstream.
_Avoid_: MGDIS patch, customization

**Upstream backport**: an MGDIS commit that copies an upstream fix before an upstream version contains this fix.
_Avoid_: cherry-pick

## Outcome of an MGDIS commit during an upgrade

**Replayed commit**: an MGDIS commit that we apply to the target version, with or without adaptation.

**Dropped commit**: an MGDIS commit that we do not replay, because it is not necessary any more:
- the target version already contains its content;
- another MGDIS commit covers or cancels it;
- it applies only to the previous version.

An upstream backport becomes a dropped commit at the first upgrade with a target version that contains the upstream fix.
_Avoid_: deleted commit, obsolete commit

**Reduced commit**: an MGDIS commit that we replay only in part.
The target version already contains the other part, or the other part is not necessary any more.
_Avoid_: trimmed commit

**Withdrawn commit**: an MGDIS commit that we do not replay, because we must write its feature again for the target version.
We write the feature again in new commits, after the rebase.
_Avoid_: dropped commit, which is not necessary any more

## Other upgrade terms

**Catch-up**: the replay, on the work branch, of the MGDIS commits that the previous published branch received after the upgrade started.
_Avoid_: resync, sync

**Upstream defect**: a failure that also occurs on the target version without the MGDIS commits.
The upgrade does not cause it.
_Avoid_: pre-existing defect, known failure

**Upgrade log**: a document that records, commit by commit, the outcome of the MGDIS commits and the decisions of an upgrade.
It gives the result of the upgrade, not its history.
With it, another developer can continue an upgrade in progress.
_Avoid_: upgrade journal, rebase notes

**Private supplement**: the private part of an upgrade log, in the GitLab project `data-platform/superset`.
It is one file for each upgrade, in the `docs/` folder, named after the target version, and in the language of this project.
It contains the private data: deployment configuration and values, instances and customers, permission matrix, schedule.
The files of the fork contain only technical facts, because the fork is public.
_Avoid_: private log, internal documentation
