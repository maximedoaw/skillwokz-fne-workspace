# SkillWokz Identify — Architecture et guide d'implémentation

**Projet :** SkillWokz  
**Module :** SkillWokz Identify  
**Contexte initial :** Intégration au parcours numérique de la FNE  
**Architecture :** API-first, SDK-first, modulaire, asynchrone et multi-tenant  
**Version du document :** 1.0

---

# 1. Objectif du module

SkillWokz Identify est un service intelligent de constitution, d'analyse et de préparation des dossiers documentaires des chercheurs d'emploi.

Il intervient après l'onboarding du candidat et avant sa phase d'orientation avec l'agent conversationnel suzanne.

Le candidat a déjà renseigné :

- Ses informations personnelles et coordonnées.
- Son parcours académique.
- Ses diplômes et qualifications déclarés.
- Sa situation professionnelle.
- Ses objectifs professionnels.

Identify lui permet de compléter son dossier avec les documents requis :

1. Pièce d'identité.
2. CV.

Le service doit automatiquement :

- Recevoir et sécuriser les documents.
- Contrôler leur qualité et leur exploitabilité.
- Extraire les informations pertinentes.
- Analyser le parcours académique et professionnel.
- Comparer les informations extraites avec celles de l'onboarding.
- Détecter les incohérences et informations manquantes.
- Préparer un dossier candidat structuré.
- Signaler uniquement les éléments nécessitant une intervention.
- Rendre le dossier exploitable par suzanne et les conseillers FNE.

**Principe fondamental : Identify automatise la préparation et les contrôles documentaires, mais ne prend pas de décision administrative définitive à la place des agents habilités.**

# 2. Séparation des responsabilités

Trois composants doivent rester indépendants.

## 2.1. SkillWokz Identify

Responsable de la phase documentaire.

Ses missions :

- Gestion des dossiers documentaires.
- Upload et stockage sécurisé.
- OCR et extraction documentaire.
- Analyse des CV.
- Normalisation des informations.
- Comparaison avec les données d'onboarding.
- Détection des incohérences.
- Gestion des alertes.
- Préparation du dossier candidat.
- Gestion de la validation humaine.

## 2.2. suzanne

suzanne est l'agent conversationnel propre au parcours FNE.

Il intervient après Identify.

Ses missions :

- Discussion d'orientation.
- Compréhension des aspirations professionnelles.
- Approfondissement du parcours académique et professionnel.
- Identification des compétences et intérêts.
- Collecte des informations manquantes.
- Assistance à la création et à l'amélioration du CV.
- Valorisation des expériences et formations.
- Identification des métiers et opportunités adaptés.
- Préparation d'une synthèse destinée au conseiller FNE.

suzanne peut proposer des modifications au profil du candidat, mais ne doit pas modifier silencieusement des données officielles.

## 2.3. Sybil

Sybil reste un service indépendant de SkillWokz destiné aux usages conversationnels et vocaux génériques de SkillWokz.

**Identify et suzanne ne doivent pas dépendre de Sybil pour fonctionner.**

Ne pas intégrer Sybil dans le workflow documentaire FNE.

# 3. Architecture générale

L'architecture recommandée repose sur trois couches.

```text
FNE Portal / Next.js
        |
        v
SkillWokz TypeScript SDK
        |
        v
SkillWokz API
        |
        +---- Authentication / Authorization
        |
        +---- Candidate Management
        |
        +---- Identify API / Orchestrator
        |          |
        |          +---- Document Management
        |          +---- Dossier Management
        |          +---- Consistency Engine
        |          +---- Human Review
        |
        +---- PostgreSQL
        |
        +---- Private Object Storage
        |
        +---- Message Broker
                   |
                   v
             Identify Workers
                   |
          +--------+--------+
          |        |        |
          v        v        v
         OCR      CV      Identity
       Service  Parser  Verification
          |        |        |
          +--------+--------+
                   |
                   v
           Structured Results
                   |
                   v
            Consistency Engine
                   |
                   v
             Prepared Dossier
                   |
              +----+----+
              |         |
              v         v
            suzanne    FNE Agents
```

## 3.1. Règles architecturales

- L'API SkillWokz constitue le point d'entrée public.
- Identify possède son propre domaine métier.
- Les traitements lourds sont exécutés en arrière-plan.
- Les services Python existants doivent être réutilisés.
- Les workers ne doivent pas être exposés directement aux applications clientes.
- Les résultats sont persistés avant d'être communiqués.
- Le SDK masque les détails internes du traitement.
- Le système doit être multi-tenant.
- Les contrats de données doivent être versionnés.

Ne pas créer un microservice par fonctionnalité sans justification technique.

Un service Identify modulaire, accompagné de workers indépendants, suffit pour commencer.

# 4. Inventaire préalable obligatoire

Avant toute modification du code, analyser l'infrastructure existante.

L'agent IA chargé de l'implémentation doit examiner :

1. L'arborescence de l'API principale.
2. Les technologies et conventions utilisées.
3. Les modèles de données existants.
4. Le système d'authentification.
5. La gestion actuelle des utilisateurs et candidats.
6. Les services Python déjà disponibles.
7. Les bibliothèques et modèles déjà installés.
8. Les mécanismes de communication interservices.
9. Le système de stockage existant.
10. Le SDK TypeScript actuel.
11. Les conventions de gestion des erreurs.
12. Le système de notifications et d'événements.

Pour chaque service Python existant, documenter :

| Élément       | Information attendue                        |
| ------------- | ------------------------------------------- |
| Nom           | Nom du service                              |
| Fonction      | Responsabilité réelle                       |
| Technologie   | Framework et bibliothèques                  |
| Entrées       | Format des données reçues                   |
| Sorties       | Format des résultats                        |
| Communication | HTTP, RPC, queue ou appel interne           |
| Performance   | Temps moyen de traitement                   |
| Limites       | Formats non pris en charge, erreurs connues |
| Réutilisation | Comment Identify peut l'intégrer            |

Ne pas reconstruire un service déjà opérationnel sans raison démontrée.

Ne pas modifier les composants existants avant d'avoir compris leurs dépendances et leurs contrats.

# 5. Organisation fonctionnelle de SkillWokz Identify

Le service doit comporter cinq domaines.

## 5.1. Document Management

Responsabilités :

- Enregistrement des documents.
- Upload sécurisé.
- Classification.
- Validation du format.
- Vérification de l'intégrité.
- Contrôle de la qualité.
- Stockage.
- Versionnement.
- Suppression et rétention.

## 5.2. Document Intelligence

Responsabilités :

- OCR.
- Extraction des données d'identité.
- Extraction des informations du CV.
- Classification des documents.
- Extraction structurée.
- Normalisation.
- Conservation de la provenance des informations.

## 5.3. Identity Verification

Responsabilités :

- Comparaison des informations déclarées et extraites.
- Vérification des champs d'identité.
- Contrôles documentaires spécialisés si disponibles.
- Comparaison faciale 1:1 expérimentale avec un modèle open source.
- Défi interactif aléatoire de mouvements de tête; il ne prouve pas une
  présence réelle et ne constitue pas un contrôle anti-usurpation.

L'OCR ne prouve pas l'authenticité d'une pièce d'identité.

Le prototype utilise OpenCV Zoo SFace pour produire un score de similarité et
YuNet pour détecter les visages et les repères nécessaires au défi de mouvement.
L’API renvoie un recadrage du portrait CNI pour l’aperçu, conserve temporairement
son seul vecteur facial en mémoire de processus et compare les instantanés
caméra JPEG, envoyés environ toutes les 1,2 seconde. L’interface capture
automatiquement les trois positions du défi. Ce fonctionnement est quasi temps
réel par images fixes, pas un flux vidéo. Le défi de mouvements constitue un
signal expérimental de vivacité et ne garantit pas une présence réelle. Le
vecteur est supprimé à l’arrêt ou à expiration du défi (au plus trois minutes).
La CNI et les captures sont envoyées à l’API SkillWokz; aucun enregistrement
documentaire ou métier n’est créé, mais des buffers temporaires de requête
peuvent être utilisés pendant le traitement. Un consentement explicite est
requis. Le service est désactivé par défaut, limité à
`APP_ENV=development` et doit également être activé par le portail FNE.

Le défi de mouvement est une **preuve de concept**, pas un contrôle anti-spoof
robuste : il ne garantit pas la présence d’une personne en direct et peut être
trompé par des enregistrements ou des attaques plus élaborées. Le seuil de
similarité fourni par SFace n’est pas validé pour la population camerounaise,
les CNI FNE ou l’ensemble des appareils. Les deux signaux sont affichés comme
résultats techniques et imposent une revue humaine; ils ne valident ni ne
rejettent automatiquement le dossier.

Le modèle SFace utilisé est sous Apache-2.0 et YuNet sous MIT; les avis des
licences doivent être conservés. Les restrictions d’utilisation de modèles
tiers ne doivent pas être contournées. Avant toute production : vérifier les
licences et la provenance des modèles, évaluer les erreurs et biais sur un
protocole approuvé, sécuriser les fichiers CNI (le stockage UploadThing public
de développement est impropre aux données réelles), et valider le traitement
biométrique, la notice, la rétention, les contrôles d’accès et l’alternative
humaine. Aucun enregistrement métier n’est créé, mais des buffers temporaires
de requête peuvent être utilisés pendant le traitement. Les tests actuels
doivent se limiter à des images fictives ou explicitement consenties. Le
marquage anti-rejeu du défi est conservé dans la mémoire du processus : ce
prototype n’est pas conçu pour une API multi-worker ou multi-instance.

## 5.4. Consistency Engine

Responsabilités :

- Comparaison onboarding / CNI.
- Comparaison onboarding / CV.
- Comparaison CNI / CV.
- Détection des contradictions.
- Identification des informations manquantes.
- Génération d'alertes.
- Attribution d'une priorité et d'une justification.

Les règles doivent être centralisées et configurables.

## 5.5. Dossier Management

Responsabilités :

- Agrégation des informations.
- Gestion du statut global.
- Suivi des documents requis.
- Gestion des validations.
- Préparation de la synthèse candidat.
- Transmission contrôlée à suzanne.

# 6. Stack technique recommandée

Réutiliser les technologies déjà opérationnelles lorsque leur qualité et leurs contrats sont satisfaisants.

| Domaine                | Technologie             |
| ---------------------- | ----------------------- |
| Service Identify       | FastAPI                 |
| Validation des données | Pydantic                |
| OCR                    | PaddleOCR               |
| Traitement d'images    | OpenCV                  |
| Extraction PDF         | PyMuPDF                 |
| Documents Word         | python-docx             |
| Similarité textuelle   | RapidFuzz               |
| Extraction sémantique  | LLM avec JSON structuré |
| Traitement asynchrone  | Celery                  |
| Message Broker         | Redis ou RabbitMQ       |
| Base métier            | PostgreSQL              |
| Stockage               | S3 compatible privé     |
| Migrations             | Alembic                 |
| Tests                  | Pytest                  |
| Observabilité          | OpenTelemetry           |

### Règles d'utilisation

**OCR :**

- Utiliser l'extraction de texte native lorsqu'un PDF contient déjà du texte exploitable.
- Utiliser l'OCR pour les documents scannés ou photographiés.
- Prétraiter les images avant OCR.
- Conserver les résultats bruts et les résultats normalisés.

**CV :**

- Extraire le texte.
- Identifier les sections.
- Structurer les expériences, formations et compétences.
- Utiliser un LLM uniquement lorsque nécessaire pour la compréhension sémantique.
- Interdire toute invention d'informations.
- Associer chaque information extraite à sa source.

**Identité :**

- Distinguer extraction, cohérence et authenticité.
- Ne pas assimiler une bonne extraction OCR à une vérification d'identité réussie.
- Prévoir une validation humaine lorsque nécessaire.

# 7. Gestion des documents

## 7.1. Documents obligatoires du MVP

- `NATIONAL_ID`
- `CV`

Prévoir la possibilité d'ajouter ultérieurement :

- `DIPLOMA`
- `CERTIFICATE`
- `PROFESSIONAL_REFERENCE`
- `OTHER`

## 7.2. Formats

Formats recommandés :

- JPEG / JPG.
- PNG.
- PDF.

La CNI doit pouvoir être fournie recto et verso.

Le modèle de données doit permettre de gérer un document logique composé de plusieurs pages ou faces.

Ne pas supposer que chaque CNI sera représentée par un seul fichier.

## 7.3. Workflow d'upload

1. Le client demande la création d'un document.
2. L'API vérifie les permissions.
3. L'API génère une URL signée.
4. Le client envoie le fichier au stockage privé.
5. Le client confirme l'upload.
6. L'API vérifie l'existence et l'intégrité du fichier.
7. Le document devient disponible pour traitement.
8. Une tâche asynchrone est créée.

Utiliser un stockage privé compatible S3.

Mesures de sécurité :

- URLs signées à durée limitée.
- Chiffrement au repos et en transit.
- Vérification du MIME réel.
- Limitation de taille.
- Vérification des signatures de fichiers.
- Analyse antivirus.
- Isolation par tenant.
- Accès contrôlé aux documents.
- Politique de conservation.
- Aucun document personnel dans les logs.

# 8. Pipeline documentaire

```text
DOCUMENT UPLOADED
        |
        v
FILE VALIDATION
        |
        v
DOCUMENT CLASSIFICATION
        |
        +----------------------+
        |                      |
        v                      v
IDENTITY DOCUMENT          CV DOCUMENT
        |                      |
        v                      v
IMAGE / PDF PROCESSING     TEXT EXTRACTION
        |                      |
        v                      v
OCR EXTRACTION             CV PARSING
        |                      |
        v                      v
IDENTITY NORMALIZATION     CV NORMALIZATION
        |                      |
        +-----------+----------+
                    |
                    v
           CONSISTENCY ENGINE
                    |
                    v
              ALERTS
                    |
                    v
          DOSSIER AGGREGATION
                    |
           +--------+--------+
           |                 |
           v                 v
      HUMAN REVIEW       READY FOR suzanne
```

Les traitements de la CNI et du CV doivent être exécutables en parallèle.

# 9. Extraction des données

## 9.1. Informations de la pièce d'identité

Extraire les champs disponibles :

- Nom.
- Prénom(s).
- Date de naissance.
- Lieu de naissance.
- Sexe, si disponible et nécessaire.
- Nationalité, si disponible.
- Numéro du document.
- Date d'expiration, si disponible.

Ne pas rendre obligatoires des champs absents du type de document.

Chaque champ extrait doit contenir :

```json
{
  "value": "Jean",
  "confidence": 0.98,
  "source": {
    "document_id": "doc_123",
    "page": 1,
    "field": "first_name"
  },
  "verification_status": "EXTRACTED"
}
```

## 9.2. Informations du CV

Extraire :

- Informations personnelles.
- Résumé professionnel.
- Formations.
- Diplômes.
- Établissements.
- Expériences.
- Entreprises.
- Postes occupés.
- Dates.
- Descriptions.
- Compétences techniques.
- Compétences transversales.
- Langues.
- Certifications.

Exemple :

```json
{
  "education": [
    {
      "institution": "Université de Yaoundé I",
      "degree": "Licence en informatique",
      "field": "Génie logiciel",
      "start_date": "2021",
      "end_date": "2024"
    }
  ],
  "experiences": [
    {
      "company": "ABC Solutions",
      "position": "Développeur web",
      "start_date": "2024-01",
      "end_date": "2025-06",
      "skills": ["React", "Node.js"]
    }
  ],
  "skills": ["React", "JavaScript", "Node.js"]
}
```

Les compétences extraites du CV sont des compétences déclarées. Elles ne doivent pas être présentées comme des compétences validées.

# 10. Consistency Engine

Comparer les données issues de trois sources :

1. Onboarding.
2. Pièce d'identité.
3. CV.

Exemples :

| Champ             | Sources               | Contrôle  |
| ----------------- | --------------------- | --------- |
| Nom               | Onboarding / CNI / CV | Cohérence |
| Date de naissance | Onboarding / CNI      | Cohérence |
| Téléphone         | Onboarding / CV       | Cohérence |
| Email             | Onboarding / CV       | Cohérence |
| Formation         | Onboarding / CV       | Cohérence |
| Expérience        | Onboarding / CV       | Cohérence |

Prévoir des normalisateurs pour :

- Les dates.
- Les noms et accents.
- Les numéros.
- Les téléphones.
- Les établissements.
- Les diplômes.

RapidFuzz peut être utilisé pour les comparaisons approximatives.

Une différence ne signifie pas automatiquement fraude.

Exemple de résultat :

```json
{
  "code": "DATE_OF_BIRTH_MISMATCH",
  "severity": "HIGH",
  "sources": ["ONBOARDING", "NATIONAL_ID"],
  "requires_human_review": true,
  "message": "La date de naissance déclarée diffère de celle extraite de la pièce."
}
```

Ne jamais générer une accusation de fraude à partir d'une simple divergence.

# 11. Modèle de données

Les principales entités :

- CandidateDossier.
- Document.
- ProcessingJob.
- ExtractedField.
- ConsistencyCheck.
- Alert.
- HumanReview.
- AuditEvent.

Relations principales :

```text
Candidate
   |
   v
CandidateDossier
   |
   +---- Documents
   |        |
   |        +---- ProcessingJobs
   |        |
   |        +---- ExtractedFields
   |
   +---- ConsistencyChecks
   |
   +---- Alerts
   |
   +---- HumanReviews
   |
   +---- AuditEvents
```

Chaque ressource doit être associée à un `tenant_id`.

Exemple de dossier :

```json
{
  "id": "dos_123",
  "candidate_id": "cand_123",
  "tenant_id": "fne",
  "status": "REVIEW_REQUIRED",
  "completion": {
    "required_documents": 2,
    "received_documents": 2,
    "processed_documents": 2
  },
  "consistency": {
    "matches": 8,
    "warnings": 1,
    "blocking_issues": 0
  },
  "review": {
    "required": true,
    "status": "PENDING"
  },
  "next_step": "HUMAN_REVIEW"
}
```

# 12. Machine à états

## Dossier

```text
DRAFT
  |
DOCUMENTS_PENDING
  |
PROCESSING
  |
EXTRACTION_COMPLETED
  |
CONSISTENCY_CHECK
  |
  +-------------------------+
  |                         |
  v                         v
REVIEW_REQUIRED       READY_FOR_suzanne
  |                         |
  v                         v
HUMAN_REVIEW          ORIENTATION_IN_PROGRESS
  |                         |
  +----> READY_FOR_suzanne     v
                    READY_FOR_COUNSELOR
                              |
                              v
                          COMPLETED
```

## Document

- `UPLOAD_PENDING`
- `UPLOADED`
- `VALIDATING`
- `VALIDATED`
- `PROCESSING`
- `PROCESSED`
- `UNREADABLE`
- `REJECTED`
- `FAILED`

## Processing Job

- `QUEUED`
- `RUNNING`
- `SUCCEEDED`
- `RETRYING`
- `FAILED`
- `CANCELLED`

## Human Review

- `NOT_REQUIRED`
- `PENDING`
- `IN_REVIEW`
- `APPROVED`
- `CORRECTION_REQUESTED`
- `REJECTED_WITH_REASON`

Ne pas confondre les statuts d'un document, d'un job et du dossier global.

# 13. Traitements asynchrones

Utiliser Celery si aucun mécanisme équivalent n'existe déjà.

Les traitements doivent être :

- Indépendants.
- Rejouables.
- Idempotents.
- Traçables.
- Associés à un identifiant de corrélation.
- Capables de gérer les erreurs temporaires.

Prévoir :

- Retries avec backoff exponentiel.
- Limitation du nombre de tentatives.
- Dead-letter queue ou mécanisme équivalent.
- Timeout des tâches.
- Gestion des tâches échouées.
- Persistance des résultats.
- Suivi des versions de pipeline.

Clé d'idempotence recommandée :

`document_id + pipeline_version + task_type`

Les événements internes doivent notamment inclure :

```text
identify.dossier.created
identify.document.uploaded
identify.document.processing_started
identify.document.processed
identify.document.failed
identify.dossier.review_required
identify.dossier.ready_for_suzanne
identify.dossier.human_approved
```

Le client peut commencer avec du polling sur l'API. SSE ou WebSocket pourront être ajoutés ensuite.

# 14. Endpoints API

Préfixe recommandé :

`/v1/identify`

| Méthode | Endpoint                     | Fonction                 |
| ------- | ---------------------------- | ------------------------ |
| POST    | `/dossiers`                  | Créer un dossier         |
| GET     | `/dossiers/{id}`             | Consulter un dossier     |
| POST    | `/dossiers/{id}/documents`   | Déclarer un document     |
| POST    | `/documents/{id}/upload-url` | Générer une URL signée   |
| POST    | `/documents/{id}/complete`   | Confirmer l'upload       |
| GET     | `/documents/{id}`            | Consulter un document    |
| POST    | `/dossiers/{id}/process`     | Déclencher un traitement |
| GET     | `/dossiers/{id}/results`     | Consulter les résultats  |
| GET     | `/dossiers/{id}/alerts`      | Consulter les alertes    |
| POST    | `/dossiers/{id}/reviews`     | Soumettre une revue      |
| POST    | `/dossiers/{id}/submit`      | Soumettre le dossier     |
| GET     | `/dossiers/{id}/events`      | Consulter les événements |

Exemple de création :

```json
{
  "candidate_id": "cand_123",
  "workflow": "FNE_EMPLOYMENT",
  "required_documents": ["NATIONAL_ID", "CV"]
}
```

Exemple de traitement :

```json
{
  "document_ids": ["doc_001", "doc_002"],
  "options": {
    "extract_identity": true,
    "extract_cv": true,
    "run_consistency_checks": true
  }
}
```

Réponse asynchrone :

```json
{
  "job_id": "job_123",
  "dossier_id": "dos_123",
  "status": "QUEUED"
}
```

Toutes les routes doivent appliquer les autorisations et vérifier le tenant concerné.

# 15. Intégration dans le SDK TypeScript

Expose Identify comme un module de premier niveau.

Structure indicative :

```text
@skillwokz/sdk
  |
  +---- client
  |
  +---- modules
          |
          +---- identify
          |       +---- dossiers.ts
          |       +---- documents.ts
          |       +---- processing.ts
          |       +---- reviews.ts
          |       +---- types.ts
          |
          +---- matching
          +---- sybil
          +---- assessment
```

API souhaitée :

```typescript
const skillwokz = new SkillWokz({
  apiKey: process.env.SKILLWOKZ_API_KEY!,
  baseURL: "https://api.skillwokz.com",
});

const dossier = await skillwokz.identify.dossiers.create({
  candidateId: "cand_123",
  workflow: "FNE_EMPLOYMENT",
  requiredDocuments: ["NATIONAL_ID", "CV"],
});
```

Upload :

```typescript
await skillwokz.identify.documents.upload({
  dossierId: dossier.id,
  type: "NATIONAL_ID",
  file: identityFile,
});
```

Traitement :

```typescript
const job = await skillwokz.identify.processing.start({
  dossierId: dossier.id,
});
```

Suivi :

```typescript
const result = await skillwokz.identify.dossiers.get(dossier.id);
```

Prévoir une méthode utilitaire `waitUntilCompleted()` qui effectue le polling.

Le SDK doit gérer les erreurs réseau, les expirations d'URL signée et les relances d'upload.

Ne jamais exposer de clé secrète dans le navigateur. Utiliser des jetons temporaires limités aux opérations autorisées.

# 16. Communication avec suzanne

Identify ne doit pas donner à suzanne un accès direct à sa base de données ou au stockage des documents.

Lorsqu'un dossier atteint `READY_FOR_suzanne`, un événement est publié :

```json
{
  "event": "identify.dossier.ready_for_suzanne",
  "event_id": "evt_123",
  "dossier_id": "dos_123",
  "candidate_id": "cand_123",
  "tenant_id": "fne"
}
```

L'API transmet ensuite à suzanne une vue métier autorisée :

- Informations personnelles nécessaires.
- Formations extraites.
- Expériences.
- Compétences déclarées.
- Informations manquantes.
- Alertes pertinentes.
- Statut du dossier.

suzanne peut soumettre des propositions de mise à jour :

```json
{
  "candidate_id": "cand_123",
  "source": "suzanne_CONVERSATION",
  "proposed_updates": [
    {
      "field": "professional_objective",
      "value": "Développeur frontend junior",
      "candidate_confirmed": true
    }
  ]
}
```

L'API vérifie les permissions, la provenance et les règles métier avant toute modification.

Conserver l'historique des valeurs précédentes et nouvelles.

# 17. Interface agent FNE

Le tableau de bord Identify doit être orienté vers le traitement des exceptions.

L'agent doit consulter :

1. Résumé du candidat.
2. Informations d'identité.
3. Parcours académique et professionnel.
4. Documents.
5. Alertes.
6. Historique.

Actions possibles :

- Confirmer une information.
- Demander une correction.
- Demander un nouveau document.
- Écarter une alerte avec justification.
- Valider la préparation documentaire.
- Consulter la provenance d'une information.

Ne pas obliger l'agent à ouvrir tous les documents lorsqu'aucune anomalie ne le justifie.

Le système doit produire une synthèse claire et factuelle.

# 18. Sécurité et confidentialité

Mesures obligatoires :

- Isolation multi-tenant.
- Authentification et autorisations côté serveur.
- Chiffrement en transit et au repos.
- Stockage privé.
- URLs signées à durée limitée.
- Contrôle MIME et intégrité.
- Analyse antivirus.
- Audit des accès et modifications.
- Rétention et suppression contrôlées.
- Minimisation des données.
- Aucun document personnel dans les logs.
- Aucun document d'identité ou donnée biométrique transmis à un LLM externe sans cadre explicite, autorisation et minimisation appropriés.

Les données biométriques doivent faire l'objet d'une analyse juridique et de sécurité spécifique.

L'OCR, la similarité textuelle et les alertes ne constituent pas une preuve de fraude.

Toute décision administrative sensible doit conserver une validation humaine.

Vérifier les obligations applicables au Cameroun, notamment celles de la loi n° 2024/017 du 23 décembre 2024 relative à la protection des données personnelles, avant le traitement réel des données des bénéficiaires.

# 19. Ordre d'implémentation

## Phase 1 — Socle documentaire

- Audit du code existant.
- Création du domaine Identify.
- Création du modèle CandidateDossier.
- Gestion des documents.
- Upload sécurisé.
- Connexion des services OCR existants.
- Connexion de l'extracteur de CV existant.
- Structuration Pydantic.
- Endpoints de base.
- SDK Identify.

## Phase 2 — Intelligence documentaire

- Normalisation des champs.
- Comparaison onboarding / CNI.
- Comparaison onboarding / CV.
- Consistency Engine.
- Alertes.
- Gestion des documents illisibles.
- Reprises de traitement.
- Résumé du dossier.

## Phase 3 — Workflow FNE

- Gestion des revues humaines.
- Tableau de bord conseiller.
- Événements et notifications.
- Contrat Identify → suzanne.
- Propositions de modification du profil.
- Parcours candidat de bout en bout.

## Phase 4 — Industrialisation

- Observabilité.
- Tests de charge.
- Tests de sécurité.
- Versionnement des pipelines.
- Isolation tenant.
- Politiques de rétention.
- Mesures de performance OCR.
- Documentation API et SDK.
- Étude puis pilote de vérification faciale 1:1 avec liveness, sous réserve
  d'autorisation juridique, de consentement explicite et d'une revue humaine
  pour les résultats incertains.

# 20. Indicateurs de réussite

Mesurer :

- Temps moyen de traitement d'un document.
- Exactitude des champs extraits.
- Taux de documents exploitables.
- Taux de correction manuelle.
- Taux d'alertes non pertinentes.
- Proportion de dossiers complets.
- Temps moyen de traitement d'un dossier par agent.
- Taux de dossiers prêts pour suzanne.

La priorité est de réduire le temps de traitement administratif et la ressaisie manuelle.

# 21. Consignes à l'agent IA chargé de l'implémentation

Avant de commencer :

1. Auditer le repository et son architecture réelle.
2. Identifier les services Python existants et leurs responsabilités.
3. Identifier les conventions de l'API et du SDK.
4. Identifier les modèles de données déjà disponibles.
5. Proposer un plan d'intégration adapté au code existant.
6. Présenter les fichiers qui seront créés ou modifiés.
7. Signaler les éventuelles incompatibilités.
8. Attendre la validation du plan avant les modifications structurelles importantes.

Pendant l'implémentation :

- Réutiliser les services existants.
- Respecter les conventions du repository.
- Éviter les duplications.
- Ne pas casser les fonctionnalités existantes.
- Ne pas exposer les services internes directement.
- Centraliser les règles métier.
- Valider les entrées et sorties.
- Ajouter des tests unitaires et d'intégration.
- Documenter les nouveaux endpoints.
- Versionner les contrats.
- Traiter les erreurs explicitement.
- Prévoir les permissions et l'isolation des tenants.
- Ne jamais inventer une API ou une fonction d'un service existant sans vérifier son code.

Ne pas implémenter toutes les fonctionnalités simultanément.

Procéder par lots fonctionnels, tester chaque lot et présenter les résultats avant de passer au suivant.

# 22. Définition du MVP terminé

Le MVP Identify est considéré comme fonctionnel lorsque :

- Un candidat peut créer un dossier.
- Il peut déposer sa CNI recto et verso.
- Il peut déposer son CV.
- Les fichiers sont stockés de manière sécurisée.
- Les services existants extraient les informations.
- Les données sont normalisées.
- Le système compare les données avec l'onboarding.
- Les incohérences sont signalées.
- Les documents illisibles peuvent être remplacés.
- Le dossier possède un statut fiable.
- L'agent peut examiner les exceptions.
- Le dossier préparé peut être transmis à suzanne.
- L'ensemble est accessible à travers l'API et le SDK.
- Les opérations sensibles sont traçables.

**Résultat attendu : SkillWokz Identify transforme des documents bruts et des informations déclarées en un dossier candidat structuré, vérifiable, exploitable et prêt pour la phase d'orientation de la FNE.**
