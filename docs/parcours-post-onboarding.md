# Parcours utilisateurs après l’onboarding

Ce document décrit les parcours cibles après l’onboarding pour les profils
proposés dans l’application : chercheur ou chercheuse d’emploi, entreprise ou
recruteur, porteur ou porteuse de projet entrepreneurial, et agent ou conseiller
FNE.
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
| 2. Diagnostic avec Suzanne | Le chat ou la visio est facultatif, mais recommandé pour préparer l’orientation et, lorsque la situation le permet, limiter les entretiens d’orientation en agence physique. La personne peut passer directement à l’étape suivante. Si elle choisit un échange, elle décrit expériences, compétences, contraintes, objectifs et besoins d’accompagnement, consent séparément à l’utilisation du CV et relit l’analyse d’orientation. Après l’échange, elle peut demander des brouillons numériques téléchargeables en PDF. | Conduit l’entretien en s’appuyant sur le profil, les données structurées du CV stockées et les passages pertinents du RAG, plus les repères FNE publics sourcés. À la demande de la personne, prépare une analyse structurée qui distingue faits déclarés, données CV, hypothèses et points à vérifier; prépare aussi des brouillons adaptés au parcours et signale les informations à compléter. Aucune décision d’éligibilité ni pièce officielle n’est produite. | Chat et visio temps réel connectés à l’API SkillWokz via des routes serveur FNE. Les échanges sont sauvegardés dans `beneficiary_diagnostic_conversation`, avec le type `chat` ou `video`, et consultables dans l’historique du compte; la transcription complète reste privée. À la fin du diagnostic, la personne peut consentir séparément au partage de la seule analyse avec un agent FNE. Le dossier est alors mis en file pour attribution selon la zone et la charge des agents; sans diagnostic partagé, le dossier d’onboarding sera transmis à l’arrivée dans l’étape Suivi. Les messages du chat sont enregistrés après chaque réponse, la transcription de la visio à la fin de l’appel ou lors d’une déconnexion détectée. Après consentement au traitement Gemini dans le dossier, le PDF est extrait et les embeddings des passages sont indexés dans FNE. Dans le chat, une recherche sémantique sélectionne jusqu’à quatre passages pour chaque question, en plus des données structurées du CV. La visio reçoit les données structurées et jusqu’à quatre passages sélectionnés selon le profil et l’historique au démarrage, sans recherche par phrase pendant l’appel. Le consentement au diagnostic, distinct, autorise l’envoi de ces données à SkillWokz et la sauvegarde de la transcription dans l’historique. La checklist papier publiée pour le chercheur d’emploi est transmise comme référence au chat et à la visio; les pièces d’identité et justificatifs restent à fournir directement par la personne au FNE. Les documents générés sont des brouillons téléchargés en PDF, non des formulaires officiels ni une soumission. Les repères FNE sont un référentiel versionné dans le code, pas une base exhaustive en base de données. La vérification d’identité de l’étape précédente n’est pas répétée. Pendant l’appel, l’aperçu caméra reste local et seul le microphone est transmis. Les sessions actives SkillWokz peuvent expirer; les transcriptions déjà sauvegardées restent consultables dans l’historique. |
| 3. Suivi et revue par un agent FNE | Consulter l’affectation, la décision de revue, les messages de l’agent et les pièces manquantes. Un agent examine le dossier et, si elle existe et a été partagée, l’analyse d’orientation; il peut valider le dossier ou demander des pièces physiques, avec un message facultatif lié à l’action. | L’analyse d’orientation aide à préparer la revue, sans se substituer à celle de l’agent ni masquer les éléments contradictoires. Suzanne peut résumer l’état et les prochaines démarches à partir des données enregistrées, sans décider de la validation. | En développement seulement : Suivi est l’unique étape de revue FNE et son statut est actualisé automatiquement toutes les cinq secondes. Le dossier d’onboarding est transmis à la file de la zone même si le diagnostic est passé. La synthèse de Suzanne n’est ajoutée à l’affectation qu’après accord explicite. Chaque validation ou signalement de pièces est conservé dans `beneficiary_agent_assignment_review_event`; le bénéficiaire voit l’historique et les pièces en surbrillance verte. Les demandes de pièces restent révisables après leur remise physique. Les pièces sont à remettre en agence; la page n’accepte pas leur téléversement. À la validation du dossier, un matricule unique `FNE-DEV-…` est attribué et visible dans Suivi et Paramètres; il s’agit d’un identifiant de simulation, non officiel, en attendant la nomenclature validée par la FNE. |
| 4. Propositions | Après validation du dossier par un agent FNE, explorer des offres, des formations ou des pistes cohérentes avec le profil. La personne peut comparer les options et demander l’accompagnement d’un conseiller. | Peut expliquer pourquoi une piste semble pertinente et présenter les compétences à développer. La décision et les critères restent visibles et vérifiables. | En développement, cette étape reste verrouillée jusqu’à la décision « dossier validé » de l’agent attribué. L’agent peut créer des offres et formations dans son espace; elles sont sauvegardées dans `fne_agent_opportunity` et restent dans son catalogue privé. Le catalogue bénéficiaire et les recommandations personnalisées ne sont pas encore connectés. |

La transcription visio est mise à jour dans la base après chaque prise de parole
finalisée, puis à la fin de l’appel. Si l’onglet ou le navigateur est fermé avant
la fin d’une prise de parole, cette dernière peut ne pas être conservée.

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

## 2. Agent ou conseiller FNE

L’onboarding propose un profil déclaratif pour recueillir l’agence, la fonction,
la région d’intervention et les domaines d’accompagnement d’un agent FNE.
Cette sélection n’authentifie pas l’appartenance au FNE, ne constitue pas une
demande d’habilitation et ne donne aucun accès aux dossiers des bénéficiaires
ou aux outils internes. La plateforme ne disposant pas encore d’un annuaire
d’agents ni d’un processus de validation des habilitations, tout accès interne
doit être accordé séparément par les responsables habilités.

**État actuel :** après un onboarding complet, un espace agent responsive
présente le tableau de bord, les files, les indicateurs et les aperçus des
écrans de décision et de confirmation d’insertion prévus par les maquettes.
L’affectation et la clôture des dossiers sont simulées uniquement en
développement à partir de comptes et de profils fictifs. Elles sont désactivées
hors développement; aucun profil déclaratif ne vaut habilitation en production.

Pour le profil agent, la région et la ville sont choisies dans des listes
dépendantes, puis l’agence est sélectionnée parmi les implantations publiées
par le FNE. Les fonctions proposées reprennent les intitulés et services
spécialisés documentés par le FNE; « Autre fonction » permet de préciser un
intitulé qui n’est pas listé. Ces déclarations ne constituent pas une
vérification d’emploi ou d’habilitation. Références officielles consultées :
[annuaire des agences](https://fnecm.org/agences), [présentation du FNE](https://fnecm.org/fne/presentation),
[Bureau Cadres](https://fnecm.org/bureau-cadres) et
[Centre d’Évaluation des Compétences](https://fnecm.org/centre-evaluation).

En développement, l’accès à l’étape Suivi crée une affectation
idempotente à partir du dossier d’onboarding, même si le bénéficiaire a passé
le diagnostic. S’il a réalisé l’entretien, la synthèse structurée générée à
partir du profil et de la conversation n’est ajoutée à l’affectation qu’après
son accord explicite. Ni CV, ni pièce d’identité, ni transcription ne sont
exposés à l’agent. L’accueil agent affiche les informations d’onboarding et,
si elle a été partagée, l’analyse d’orientation. La répartition favorise la
charge la plus faible, départage les agents de charge égale par ancienneté de
leur dernière attribution, garde l’ordre FIFO des dossiers et ne dépasse pas
15 revues actives par agent. Une clôture libère une place et déclenche la
promotion suivante. Les demandes de pièces restent révisables par l’agent
après leur remise physique. En développement, une validation attribue un
identifiant unique `FNE-DEV-` dérivé de l’identifiant du dossier; ce n’est pas
un matricule officiel et la nomenclature FNE doit être confirmée avant la
production. Les affectations et décisions restent limitées aux comptes de
test; la migration Drizzle doit être appliquée à la base de développement
avant d’exécuter ce flux.

## 3. Porteur ou porteuse de projet entrepreneurial

**Objectif :** transformer une idée ou une activité existante en prochaines
actions adaptées à son stade, puis accéder à l’accompagnement et suivre les
jalons du projet.

| Étape | Parcours cible | Intervention possible de Suzanne AI |
|---|---|---|
| 1. Tableau de bord du projet | Reprendre le stade choisi à l’onboarding (idée, préparation ou activité), le secteur, la localisation et les besoins exprimés. Compléter le nom du projet, le problème traité, les clients visés et l’état d’avancement. | Poser les questions manquantes et aider à distinguer les hypothèses des faits déjà vérifiés. |
| 2. Entretien avec Suzanne | Explorer le besoin client, l’offre, le marché, les ressources, les compétences, les coûts et les risques. La personne corrige et valide les éléments préparés avant de les partager. | Conduire un entretien guidé par chat ou vidéo si les modes sont disponibles, puis établir une synthèse et une liste de questions ou d’actions à examiner. Aucune promesse de financement ou de réussite. |
| 3. Revue et orientation FNE | Un conseiller examine le projet et oriente, si pertinent, vers un accompagnement ou un programme. Les pistes peuvent inclure le CIIEJ pour la structuration d’une idée, MICROPAR pour la création ou le développement d’une micro-entreprise et PADER pour certains projets ruraux. | Préparer le résumé du projet et expliquer pourquoi une piste mérite d’être étudiée. Suzanne ne confirme ni l’éligibilité ni l’octroi d’un appui. |
| 4. Plan d’accompagnement | Définir avec le conseiller des jalons concrets : étude du marché, formalisation, formation, préparation d’un plan d’affaires ou démarches adaptées au projet. Affecter un responsable et une échéance lorsque cela est convenu. | Aider à découper un objectif en tâches et rappeler les éléments attendus; les engagements sont confirmés par le porteur et le conseiller. |
| 5. Suivi de l’activité | Mettre à jour les jalons, difficultés, besoins de formation et état de l’activité; préparer des points de suivi et mesurer les résultats avec les données déclarées et vérifiées. | Synthétiser l’avancement et faire ressortir les points nécessitant une discussion humaine, sans produire de décision de financement automatique. |

**État actuel :** l’espace entrepreneurial est disponible après l’onboarding
avec cinq étapes responsive : tableau de bord du projet, entretien avec
Suzanne, demande de revue FNE, plan d’accompagnement et suivi de l’activité. Les
informations sont reprises depuis l’onboarding et les données saisies dans les
étapes sont enregistrées dans `onboarding_profile.data`. Les propositions
CIIEJ, MICROPAR et PADER restent des pistes suggérées à confirmer par un
conseiller humain; aucune éligibilité ni décision de financement n’est
automatisée. Le nom du projet reprend le nom de l’organisation lorsqu’aucun
nom de projet distinct n’a été saisi, et reste modifiable. Les champs de texte
libre du projet, du diagnostic, des jalons et du suivi proposent une dictée
vocale déclenchée explicitement par la personne; le navigateur peut transmettre
l’audio à son service de reconnaissance, tandis que l’application enregistre le
texte reconnu avec le formulaire. La rubrique Mon projet réutilise le module
de vérification d’identité du parcours chercheur d’emploi : le dépôt de pièce
est limité au développement et aux documents fictifs en raison du stockage
public UploadThing; le contrôle biométrique est un prototype technique non
décisionnel et la revue humaine reste à connecter. Un agent FNE dédié au suivi
entrepreneurial n’est pas encore connecté.

## 4. Entreprise ou recruteur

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
- Un espace agent FNE nécessitera un système d’habilitation et d’autorisations
  distinct; connaître une URL ou choisir le profil agent ne doit jamais donner
  accès à un dossier.

Voir aussi le [README du projet](../README.md) pour le périmètre fonctionnel et
les intégrations déjà disponibles.
