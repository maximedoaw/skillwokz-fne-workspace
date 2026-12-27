# FNE — Système d'attribution des dossiers (MVP)

**Version :** 1.0  
**Périmètre :** 17 agences réparties dans les 10 régions du Cameroun.

## 1. Objectif

Mettre en place un système permettant d'attribuer automatiquement chaque dossier à une agence FNE compétente, puis à un agent disponible, tout en équilibrant la charge de travail.

Le système doit réduire au maximum les interventions administratives manuelles, sans empêcher les responsables d'intervenir en cas d'exception.

## 2. Principe général

L'attribution se déroule en deux niveaux :

1. **Affectation géographique :** déterminer l'agence responsable selon le lieu de résidence du bénéficiaire.
2. **Attribution opérationnelle :** sélectionner un agent disponible et habilité au sein de cette agence.

```text
Inscription du bénéficiaire
          |
          v
Identification de sa zone de résidence
          |
          v
Recherche de l'agence compétente
          |
          v
File d'attente de l'agence
          |
          v
Sélection d'un agent disponible
          |
          v
Attribution du dossier
          |
          v
Traitement et suivi
```

## 3. Affectation à une agence

Lors de son inscription, le bénéficiaire renseigne :

- Région ;
- Département ;
- Commune ou arrondissement ;
- Localité ou quartier, si nécessaire.

Le système consulte une configuration `AgencyCoverage` pour identifier l'agence responsable de cette zone.

**Règle importante :** les correspondances géographiques doivent être configurables depuis le back-office. Elles ne doivent jamais être codées en dur dans l'application.

Si aucune agence ne correspond à la localité, le dossier est placé dans une file d'exception pour traitement par un responsable habilité.

Les données réelles de couverture territoriale des 17 agences devront être fournies et validées par la FNE avant la mise en production.

## 4. Attribution à un agent

Une fois l'agence déterminée, le dossier rejoint sa file d'attente.

Le moteur sélectionne un agent selon les règles suivantes :

1. Exclure les agents inactifs ou indisponibles.
2. Exclure les agents qui ne sont pas habilités à traiter le type de dossier concerné.
3. Identifier les agents ayant le moins de dossiers actifs.
4. En cas d'égalité, utiliser une rotation équitable (*round-robin*).
5. Si aucun agent n'est disponible, conserver le dossier dans la file d'attente de l'agence.

Pour le MVP, un dossier actif correspond à un dossier attribué qui n'est ni clôturé, ni annulé, ni transféré.

L'attribution doit être atomique afin d'éviter qu'un même dossier soit simultanément affecté à plusieurs agents.

## 5. Gestion des exceptions

### Cas A — Aucun agent disponible

Le dossier reste dans la file d'attente de l'agence avec le statut `PENDING_ASSIGNMENT`.

Le responsable d'agence peut intervenir manuellement.

### Cas B — Localité non reconnue

Le dossier est placé dans une file d'exception géographique. Un responsable habilité choisit l'agence appropriée.

### Cas C — Bénéficiaire reçu dans une autre agence

Il faut distinguer :

- `assigned_agency_id` : agence responsable du traitement ;
- `receiving_agency_id` : agence ayant physiquement reçu le dossier.

L'agence de réception peut enregistrer le dépôt physique, même si elle n'est pas l'agence responsable.

Le dossier est ensuite transféré vers l'agence compétente sans créer de doublon.

### Cas D — Réattribution manuelle

Un responsable autorisé peut modifier l'agence ou l'agent responsable.

Toute modification doit être justifiée et enregistrée dans l'historique.

## 6. Modèle de données minimal

| Entité | Responsabilité |
|---|---|
| `Agency` | Informations des 17 agences |
| `AgencyCoverage` | Zones géographiques couvertes |
| `Agent` | Informations et disponibilité des agents |
| `AgentCapability` | Types de dossiers qu'un agent peut traiter |
| `CaseAssignment` | Historique des attributions et transferts |
| `BeneficiaryDossier` | Dossier du bénéficiaire |

### Champs essentiels du dossier

```ts
type DossierAssignment = {
  assignedAgencyId: string | null;
  receivingAgencyId: string | null;
  assignedAgentId: string | null;

  assignmentStatus:
    | "PENDING"
    | "ASSIGNED"
    | "TRANSFER_PENDING"
    | "TRANSFERRED";

  assignmentMethod:
    | "GEOGRAPHIC"
    | "WORKLOAD"
    | "MANUAL";
};
```

Chaque opération d'affectation doit enregistrer :

- Identifiant du dossier ;
- Ancienne agence et nouvelle agence ;
- Ancien agent et nouvel agent ;
- Auteur de l'opération ;
- Date et heure ;
- Motif de l'affectation ou du transfert.

## 7. Interface du responsable d'agence

Le back-office doit permettre au responsable de :

- Consulter les dossiers en attente d'attribution ;
- Visualiser les dossiers attribués à chaque agent ;
- Consulter la charge de travail des agents ;
- Attribuer ou réattribuer manuellement un dossier ;
- Transférer un dossier vers une autre agence ;
- Consulter les dossiers en retard ;
- Identifier les dossiers bloqués ou nécessitant une intervention.

## 8. Règles métier importantes

- Un dossier possède une seule agence responsable à un instant donné.
- Un dossier possède au maximum un agent responsable à un instant donné.
- L'agence de réception physique peut être différente de l'agence responsable.
- Un dossier ne doit jamais être attribué à un agent indisponible ou non habilité.
- L'absence d'agent disponible ne doit pas provoquer une perte de dossier.
- Toute réattribution doit être traçable.
- La configuration des agences et des zones géographiques doit être modifiable sans redéploiement.
- Le système ne doit jamais créer un nouveau dossier simplement parce qu'un bénéficiaire se présente dans une autre agence.

## 9. Périmètre MVP et évolutions

### MVP

- Configuration des 17 agences.
- Configuration de leurs zones géographiques.
- Affectation automatique à une agence.
- Attribution selon la charge de travail.
- Rotation équitable en cas d'égalité.
- File d'attente en cas d'indisponibilité.
- Réattribution manuelle.
- Transfert entre agences.
- Historique et traçabilité.

### Évolutions futures

- Pondération selon la complexité des dossiers.
- Gestion avancée des absences et remplacements.
- Priorités et délais de traitement configurables.
- Attribution selon les spécialisations des agents.
- Analyse prédictive des charges de travail.
- Optimisation des affectations à l'échelle régionale.

## 10. Critères de validation du MVP

Le système sera considéré comme fonctionnel lorsque :

1. Un bénéficiaire peut être automatiquement rattaché à une agence selon sa résidence.
2. Un dossier peut être attribué à un agent disponible et habilité.
3. La charge de travail est prise en compte dans l'attribution.
4. Un dossier reste en attente lorsqu'aucun agent n'est disponible.
5. Un responsable peut réattribuer un dossier.
6. Un dossier peut être reçu physiquement dans une agence différente de son agence responsable.
7. Les transferts et changements d'affectation sont historisés.
8. Aucune affectation concurrente ou perte de dossier ne peut survenir.

---

## Consigne d'implémentation

Avant toute implémentation, examiner l'architecture existante du projet FNE et réutiliser les modèles, services, mécanismes d'authentification et conventions déjà présents.

Ne pas reconstruire inutilement les fonctionnalités existantes.

Implémenter un moteur d'affectation déterministe, configurable et testable. Ne pas utiliser de modèle d'intelligence artificielle pour décider de l'agence ou de l'agent dans cette première version.

**Décision d'architecture retenue :**

`Résidence → Agence compétente → File d'attente → Agent habilité le moins chargé → Traitement humain.`

La configuration territoriale réelle des 17 agences devra être validée par la FNE avant activation de l'affectation automatique en production.

## Parcours bénéficiaire dans le MVP de développement

- Le dossier issu de l'onboarding est transmis au mécanisme d'affectation lorsqu'il arrive dans l'espace **Suivi**. L'entretien avec Suzanne est facultatif ; s'il est effectué, sa synthèse n'est partagée avec l'agent qu'après consentement explicite. Après ce consentement, le bouton **Continuer vers le suivi du dossier** transmet la synthèse avant la navigation ; sans consentement, seul le dossier d'onboarding suit le mécanisme d'affectation.
- Une conversation chat ou visio sauvegardée peut être sélectionnée dans l'historique puis analysée. Le système reprend sa transcription pour générer une synthèse ; le partage de cette synthèse avec un agent nécessite toujours le consentement explicite du bénéficiaire.
- **Suivi** est l'unique étape consacrée à l'affectation et à la revue par un agent. L'ancienne adresse `/espace/chercheur-emploi/validation-agent` redirige vers cette étape.
- L'agent peut valider le dossier ou signaler une ou plusieurs pièces manquantes, avec un message facultatif lié à cette action. Chaque décision ou signalement est conservé dans `beneficiary_agent_assignment_review_event`; l'historique et les pièces en vert sont visibles dans Suivi et actualisés périodiquement.
- Une validation attribue automatiquement un matricule unique commençant par `FNE-DEV-`, dérivé de l'identifiant unique du dossier. Ce format est une simulation de développement, pas une nomenclature officielle FNE ; il devra être remplacé après confirmation de la nomenclature avant la production.
- La page **Paramètres** est disponible dans les espaces bénéficiaire et agent FNE. Elle permet de modifier le nom d’utilisateur, affiche l’adresse email en lecture seule et présente le matricule bénéficiaire en lecture seule lorsqu’il a été attribué.
- Pour candidater à une **offre d’emploi**, le bénéficiaire doit être connecté, avoir un profil complet, un dossier approuvé par un agent et un matricule FNE attribué. Cette règle est vérifiée par l’API au moment de la candidature ; une candidature par bénéficiaire et par offre est autorisée. Les inscriptions aux formations restent accessibles aux bénéficiaires ayant un profil complet, sans exiger de matricule.
- Dans le prototype, l’agent consulte les candidatures de ses propres publications dans un tableau adaptatif. Les seules informations candidat exposées sont le nom, l’e-mail, la ville, le métier recherché et la date de candidature ; aucun CV ni score automatique n’est transmis.
- Les confirmations et nouvelles demandes sont présentées avec `react-toastify` et le son `public/effect/notification.mp3`. Le navigateur peut bloquer la lecture automatique du son ; le toast reste affiché.
- L'affectation et ces interactions restent simulées en développement jusqu'à validation par la FNE des agences, des zones couvertes et des règles de matricule.

## Indicateurs de délai du dashboard agent

Dans la simulation, un dossier **en attente depuis trop longtemps** est un dossier encore dans la file d'attribution de la zone plus de **48 heures calendaires** après `queued_at`. Il apparaît en rouge dans le dashboard; les cinq plus anciens sont listés. Le dashboard affiche également les cinq validations les plus récentes de l'agent.

Ce seuil de 48 heures est un repère provisoire d'interface, pas un engagement de délai ou un SLA officiel de la FNE. Il est centralisé dans `FNE_QUEUE_OVERDUE_AFTER_HOURS` et devra être confirmé ou remplacé par la FNE avant une mise en production.

## Vivier national de talents (prototype)

- La page **Vivier de talents** répertorie les profils dont le compte/e-mail est confirmé et dont le dossier a été approuvé par un conseiller FNE (`user.emailVerified = true`, `beneficiary_agent_assignment.status = completed`, `review_decision = approved`). Elle inclut les dossiers validés par tout conseiller, sans filtre d’affectation à l’agent courant. Ces deux conditions persistées s’appliquent également aux profils existants ; les nouvelles validations les rejoignent automatiquement. La recherche et la pagination sont servies côté serveur.
- Cette fonctionnalité et son API sont réservées à `NODE_ENV=development`. N’y consulter ni n’y saisir des données réelles ; l’accès national aux données personnelles ne doit pas être activé en production sans habilitation, règles de partage et validation FNE adaptées.
- Le vivier affiche séparément la confirmation de l’e-mail, l’approbation du dossier FNE et le dépôt d’une pièce d’identité. Le prototype biométrique ne conserve pas de verdict final et n’est pas utilisé pour déterminer l’éligibilité au vivier.