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

# MGDIS documentation of the Apache Superset fork

This repository is the MGDIS fork of Apache Superset.
Almost all the code comes from the upstream.
This folder contains the MGDIS documentation, and no upstream file.

## Remotes

| Remote     | Repository        | Content                                                        |
|------------|-------------------|----------------------------------------------------------------|
| `origin`   | `MGDIS/superset`  | the fork: upstream branches and published branches `X.Y-mgdis` |
| `upstream` | `apache/superset` | the Apache Superset project                                    |

To list the MGDIS commits of a version, use `git log --oneline upstream/X.Y..origin/X.Y-mgdis`.

## Content

| Location                                 | Content                                                          |
|------------------------------------------|------------------------------------------------------------------|
| [`GLOSSARY.md`](GLOSSARY.md)             | terms of the upgrades                                            |
| [`upgrades/`](upgrades/)                 | one upgrade log for each upgrade, named after its target version |
| `.claude/skills/mgdis-upgrade-superset/` | upgrade method, as a Claude Code skill                           |

## Language

Write the documentation in the repository language, which is the language of the root `README.md`: English.

## Private data

The repository is public, so its files contain only technical facts.
The private data is in the private supplement of each upgrade: see [`GLOSSARY.md`](GLOSSARY.md).
