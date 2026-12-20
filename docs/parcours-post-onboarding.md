# Parcours utilisateurs après l’onboarding

Ce document décrit les parcours cibles après l’onboarding pour les trois
profils proposés dans l’application : chercheur ou chercheuse d’emploi,
entreprise ou recruteur, et porteur ou porteuse de projet entrepreneurial.
Il distingue les fonctions actuellement disponibles des étapes qui restent à
concevoir ou à connecter.

## Principes communs

1. L’onboarding adapte l’expérience et préremplit le profil; il ne confirme pas
   l’éligibilité à un programme FNE et ne donne aucun droit d’accès interne.
2. Chaque espace ne montre que les données et actions autorisées pour le profil
   connecté.
3. Suzanne AI peut questionner, résumer et suggérer. Elle ne vérifie pas à elle
   seule une identité, n’accepte ou ne rejette pas un dossier, ne confirme pas
   l’éligibilité à un dispositif et ne prend pas de décision de recrutement.
4. Les contrôles d’identité ou de documents qui échouent doivent proposer une
   correction ou une revue humaine, pas un rejet automatique.
5. Toute recommandation importante doit être explicable et pouvoir être revue
   par la personne concernée et, lorsque nécessaire, par un agent FNE.

## 1. Chercheur ou chercheuse d’emploi

**Objectif :** passer d’un profil initial à un dossier exploitable, faire le
point sur ses compétences et ses objectifs, puis accéder à des propositions et
à un suivi humain.

| Étape | Parcours et résultat attendu | Intervention de Suzanne AI | État actuel |
|---|---|---|---|
| 1. Mon dossier | Reprendre les informations d’onboarding, vérifier identité et coordonnées, préciser métier recherché, situation et compétences; téléverser le CV et, si demandé, la pièce d’identité. La personne peut corriger les informations avant la suite. | Pas de décision de validation. Une aide à la structuration du profil pourra signaler les éléments manquants, avec confirmation par la personne. | Le CV a son propre accordéon et accepte un PDF de 8 Mo maximum; son callback UploadThing enregistre ses métadonnées dans `beneficiary_cv`. Après consentement au traitement Gemini, le texte structuré et les chunks vectorisés sont indexés dans FNE. La pièce d’identité est enregistrée dans `beneficiary_identity_document`, uniquement en développement avec des documents fictifs et une confirmation d’accès public. Le prototype de comparaison faciale et de défi de mouvements est non décisionnel : son résultat n’est pas conservé et seule une revue explicite par un agent FNE pourrait confirmer l’identité. |
| 2. Diagnostic avec Suzanne | Choisir le chat texte ou la visio, puis décrire expériences, compétences, contraintes, objectifs et besoins d’accompagnement. La personne peut consentir séparément à l’utilisation du texte de son CV et relit la synthèse avant de poursuivre. La visio est facultative. | Conduit l’entretien en s’appuyant sur le profil, les données structurées du CV stockées et les passages pertinents du RAG, plus les repères FNE publics sourcés. Les éléments du CV restent déclaratifs; l’agent ne prend aucune décision d’éligibilité. | Chat et visio temps réel connectés à l’API SkillWokz via des routes serveur FNE. Après consentement au traitement Gemini dans le dossier, le PDF est extrait et les embeddings des passages sont indexés dans FNE. Dans le chat, une recherche sémantique sélectionne jusqu’à quatre passages pour chaque question, en plus des données structurées du CV. La visio reçoit les données structurées et jusqu’à quatre passages sélectionnés selon le profil et l’historique au démarrage, sans recherche par phrase pendant l’appel. Le consentement au diagnostic, distinct, autorise l’envoi de ces données à SkillWokz. Les repères FNE sont un référentiel versionné dans le code, pas une base exhaustive en base de données. La vérification d’identité de l’étape précédente n’est pas répétée. Pendant l’appel, l’aperçu caméra reste local et seul le microphone est transmis. La conversation est temporaire en mémoire API, et la synthèse n’est pas encore enregistrée ni transmise à un agent. |
| 3. Validation par un agent FNE | Un agent examine le dossier, la synthèse et les éventuelles alertes; il peut demander une correction, proposer un rendez-vous ou confirmer que le dossier peut passer à l’orientation. La personne voit l’état et le motif d’une demande de correction. | Peut préparer une synthèse destinée à l’agent, sans se substituer à sa revue ni masquer les éléments qui contredisent la synthèse. | Page d’attente informative; aucune notification ni validation FNE n’est déclenchée. |
| 4. Propositions | Explorer des offres, des formations ou des pistes d’orientation cohérentes avec le profil. La personne peut comparer les options et demander l’accompagnement d’un conseiller. | Peut expliquer pourquoi une piste semble pertinente et présenter les compétences à développer. La décision et les critères restent visibles et vérifiables. | Les pages internes existent comme états d’attente; les catalogues et recommandations personnalisées ne sont pas connectés. |
| 5. Suivi | Suivre les démarches, candidatures, rendez-vous, formations, certifications et évolution de la situation professionnelle; signaler une difficulté ou mettre à jour le profil. | Peut résumer les actions en cours et aider à préparer un point de suivi, selon les données effectivement enregistrées. | Page d’attente informative; aucun statut de candidature ou résultat de formation n’est synchronisé. |

Pour les questions FNE, Suzanne répond d’abord avec les informations publiées dans
le référentiel versionné `lib/fne-diagnostic-reference.ts` (formations,
financements, programmes, limites d’âge confirmées, inscription et agences).
Elle ne renvoie vers une agence que pour une confirmation individuelle, une
disponibilité actuelle ou une information absente; elle ne déduit pas de
conditions ni de pièces non publiées. Ce référentiel n’est pas une table FNE et
n’est pas interrogé en temps réel.

### Identité et Skillwokz Identity

La vérification d’identité se place dans la constitution du dossier, avant les
étapes qui nécessitent un dossier confirmé. Si Skillwokz Identity est intégré,
le flux cible est : expliquer le contrôle et recueillir le consentement, guider
la capture du document, effectuer les contrôles autorisés (et le contrôle
biométrique ou de présence si le service et le cadre le permettent), afficher
un état compréhensible, puis transmettre les cas incertains à une revue
humaine. Une vérification technique réussie ne vaut ni validation FNE du
dossier ni confirmation d’éligibilité.

## 2. Porteur ou porteuse de projet entrepreneurial

**Objectif :** transformer une idée ou une activité existante en prochaines
actions adaptées à son stade, puis accéder à l’accompagnement et suivre les
jalons du projet.

| Étape | Parcours cible | Intervention possible de Suzanne AI |
|---|---|---|
| 1. Tableau de bord du projet | Reprendre le stade choisi à l’onboarding (idée, préparation ou activité), le secteur, la localisation et les besoins exprimés. Compléter le nom du projet, le problème traité, les clients visés et l’état d’avancement. | Poser les questions manquantes et aider à distinguer les hypothèses des faits déjà vérifiés. |
| 2. Diagnostic entrepreneurial | Explorer le besoin client, l’offre, le marché, les ressources, les compétences, les coûts et les risques. La personne corrige et valide le compte rendu avant de le partager. | Conduire un entretien guidé par chat ou vidéo si les modes sont disponibles, puis établir une synthèse et une liste de questions ou d’actions à examiner. Aucune promesse de financement ou de réussite. |
| 3. Revue et orientation FNE | Un conseiller examine le projet et oriente, si pertinent, vers un accompagnement ou un programme. Les pistes peuvent inclure le CIIEJ pour la structuration d’une idée, MICROPAR pour la création ou le développement d’une micro-entreprise et PADER pour certains projets ruraux. | Préparer le résumé du projet et expliquer pourquoi une piste mérite d’être étudiée. Suzanne ne confirme ni l’éligibilité ni l’octroi d’un appui. |
| 4. Plan d’accompagnement | Définir avec le conseiller des jalons concrets : étude du marché, formalisation, formation, préparation d’un plan d’affaires ou démarches adaptées au projet. Affecter un responsable et une échéance lorsque cela est convenu. | Aider à découper un objectif en tâches et rappeler les éléments attendus; les engagements sont confirmés par le porteur et le conseiller. |
| 5. Suivi de l’activité | Mettre à jour les jalons, difficultés, besoins de formation et état de l’activité; préparer des points de suivi et mesurer les résultats avec les données déclarées et vérifiées. | Synthétiser l’avancement et faire ressortir les points nécessitant une discussion humaine, sans produire de décision de financement automatique. |

**État actuel :** l’onboarding recueille le type de profil, le stade et des
informations de projet, mais l’espace entrepreneurial, le diagnostic Suzanne et
le suivi métier restent à implémenter. Le ciblage d’un programme doit toujours
être confirmé par les équipes compétentes du FNE.

## 3. Entreprise ou recruteur

**Objectif :** décrire un besoin de recrutement, publier une offre après les
contrôles prévus, puis suivre les candidatures et l’issue du recrutement.

| Étape | Parcours cible | Intervention possible de Suzanne AI |
|---|---|---|
| 1. Profil de l’organisation | Reprendre le nom, le secteur, la localisation, la fonction du contact et les besoins sélectionnés à l’onboarding. Compléter les informations administratives requises selon le niveau d’action demandé. | Aider à organiser les informations et signaler les champs incomplets; les preuves et validations restent humaines ou relèvent des contrôles métier. |
| 2. Rédaction de l’offre | Décrire missions, compétences réellement requises, expérience, lieu, contrat, rémunération si publiée et modalités de candidature. Distinguer critères indispensables et souhaités. | Proposer une première rédaction et structurer les compétences à partir du besoin. Le recruteur vérifie chaque élément et reste responsable de l’offre. |
| 3. Contrôle et publication | Contrôler la cohérence de l’offre, détecter les demandes interdites ou suspectes et, si nécessaire, faire intervenir une équipe FNE avant publication. | Signaler les formulations ambiguës ou incohérentes et expliquer les alertes; elle ne publie pas une offre contestée sans validation. |
| 4. Rapprochement et candidatures | Présenter les candidatures et les correspondances liées aux compétences et exigences professionnelles. Le recruteur examine les profils, met à jour les étapes et respecte les droits d’accès et le consentement applicables. | Résumer les correspondances professionnelles et les écarts observables. Elle ne classe pas les personnes sur des critères sensibles et ne rejette pas automatiquement une candidature. |
| 5. Sélection et suivi | Enregistrer les entretiens, décisions prises par les personnes habilitées, réponses aux candidats et issue du recrutement. Suivre ensuite les recrutements et les besoins à venir. | Aider à préparer une synthèse ou un message, toujours relu par le recruteur; aucune décision finale automatisée. |

**État actuel :** le profil recruteur existe dans l’onboarding, mais son espace,
la gestion des organisations, la publication d’offres et le suivi de
candidatures ne sont pas encore implémentés.

## Nomenclature des routes

- **Implémenté :** `/espace/chercheur-emploi` et ses pages de parcours. Les
  pages qui attendent des intégrations affichent explicitement leur état.
- **Proposition pour la suite :** `/espace/entrepreneur` et
  `/espace/recruteur`, avec des sous-routes propres à chaque parcours.
- Les routes internes FNE (agents, responsables et administration) ne font pas
  partie des trois profils de l’onboarding actuel. Elles nécessiteront un
  système de rôles et d’autorisations distinct; connaître une URL ne doit jamais
  donner accès à un dossier.

Voir aussi le [README du projet](../README.md) pour le périmètre fonctionnel et
les intégrations déjà disponibles.
