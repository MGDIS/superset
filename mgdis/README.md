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

# Espace MGDIS du fork Apache Superset

Ce dépôt est le fork MGDIS d'Apache Superset.
Le code vient presque entièrement de l'upstream : ce dossier regroupe la documentation propre à MGDIS, et aucun fichier de l'upstream ne s'y trouve.

## Remotes

| Remote     | Dépôt             | Contenu                                                           |
|------------|-------------------|-------------------------------------------------------------------|
| `origin`   | `MGDIS/superset`  | le fork : branches de l'upstream et branches publiées `X.Y-mgdis` |
| `upstream` | `apache/superset` | le projet Apache Superset                                         |

Les commits MGDIS d'une version se listent avec `git log --oneline upstream/X.Y..origin/X.Y-mgdis`.

## Contenu

| Emplacement                                     | Contenu                                                       |
|-------------------------------------------------|---------------------------------------------------------------|
| [`GLOSSARY.md`](GLOSSARY.md)                    | vocabulaire des montées de version                            |
| [`montees-version/`](montees-version/)          | un journal par montée de version, nommé par sa version cible  |
| `.claude/skills/mgdis-monter-version-superset/` | méthode de montée de version, sous forme de skill Claude Code |

## Éléments privés

Le dépôt est public.
Les éléments privés (déploiement, instances, clients, matrice des droits) sont dans le projet GitLab `data-platform/superset`.
