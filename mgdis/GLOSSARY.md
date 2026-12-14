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

# Fork MGDIS d'Apache Superset

MGDIS maintient un fork d'Apache Superset : le code vient presque entièrement de l'upstream, auquel MGDIS ajoute ses propres commits.
Ce glossaire fixe le vocabulaire des montées de version du fork.

## Dépôts et versions

**Upstream** :
Le projet Apache Superset, dont le fork MGDIS reprend le code.
_À éviter_ : origin, projet source

**Version cible** :
Version de l'upstream sur laquelle on rejoue les commits MGDIS pendant une montée de version.
Elle change à chaque release candidate, jusqu'à la sortie de la version.
_À éviter_ : version de destination

**Montée de version** :
Passage du fork MGDIS d'une version de l'upstream à une version plus récente, désigné par sa version cible : la montée de version 7.0 va de la 6.2 à la 7.0.
_À éviter_ : monter en version, portage, migration, upgrade

**Mise à jour corrective** :
Passage d'une branche publiée à une version corrective de la même version de l'upstream, par exemple de 7.0.0 à 7.0.1.
Ce n'est pas une montée de version.
_À éviter_ : montée de version mineure

## Branches

**Branche de travail** :
Branche locale où l'on rejoue les commits MGDIS sur la version cible.
On peut la rebaser autant de fois que nécessaire, par exemple pour repartir d'une nouvelle release candidate.
_À éviter_ : branche temporaire

**Branche publiée** :
Branche du fork qui contient les commits MGDIS d'une version et que l'équipe utilise.
Son historique n'est plus jamais réécrit.
_À éviter_ : branche MGDIS, branche de prod

## Commits

**Commit MGDIS** :
Commit d'une branche publiée qui n'existe pas dans l'upstream.
_À éviter_ : patch MGDIS, spécificité

**Report upstream** :
Commit MGDIS qui recopie un correctif de l'upstream avant qu'une version de l'upstream ne contienne ce correctif.
_À éviter_ : backport, cherry-pick

## Sort d'un commit MGDIS pendant une montée de version

**Commit rejoué** :
Commit MGDIS appliqué sur la version cible, tel quel ou avec adaptation.

**Commit abandonné** :
Commit MGDIS qu'on ne rejoue pas, parce qu'il ne sert plus : la version cible contient déjà son contenu, un autre commit MGDIS le couvre ou l'annule, ou il ne concerne que la version de départ.
Un report upstream devient toujours, à terme, un commit abandonné.
_À éviter_ : commit supprimé

**Commit réduit** :
Commit MGDIS dont on ne rejoue qu'une partie : le reste existe déjà dans la version cible ou ne sert plus.

**Commit retiré** :
Commit MGDIS qu'on ne rejoue pas, car sa fonctionnalité doit être réécrite pour la version cible.
On réécrit la fonctionnalité dans de nouveaux commits, après le rebase.
_À éviter_ : commit abandonné, qui désigne un commit qui ne sert plus

## Suivi d'une montée de version

**Rattrapage** :
Intégration dans la branche de travail des commits MGDIS ajoutés à la branche publiée précédente depuis le début de la montée de version.
_À éviter_ : resynchronisation, mise à niveau

**Journal de montée de version** :
Document qui consigne, commit par commit, le sort des commits MGDIS et les décisions d'une montée de version.
Il permet à un autre développeur de reprendre une montée de version en cours.
_À éviter_ : doc de portage, notes de rebase
