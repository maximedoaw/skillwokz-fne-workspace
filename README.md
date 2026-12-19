# Application intelligente de gestion des parcours d'emploi et d'insertion professionnelle — FNE

## Développement local : base de données et authentification

L'application utilise Neon PostgreSQL via Drizzle ORM et Better Auth pour
l'inscription par e-mail/mot de passe et la connexion Google.

1. Copier `.env.example` vers `.env` et renseigner `DATABASE_URL` avec l'URL de
   connexion Neon. Générer une valeur aléatoire d'au moins 32 caractères pour
   `BETTER_AUTH_SECRET`; définir `BETTER_AUTH_URL` sur l'URL de l'application.
2. Créer un client OAuth Web dans Google Cloud et renseigner
   `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`. Ajouter
   `http://localhost:3000/api/auth/callback/google` comme URI de redirection
   autorisée. Sans ces deux variables, le bouton Google reste désactivé.
3. Générer puis appliquer le schéma d'authentification :

   ```sh
   npm run db:generate
   npm run db:migrate
   ```

Les variables réelles restent dans `.env`, qui est ignoré par Git. Les mots de
passe utilisent l'inscription et la connexion natives de Better Auth. L'envoi
d'e-mails de vérification ou de réinitialisation devra être configuré avec un
fournisseur d'e-mail avant d'activer ces fonctions.

## Onboarding des profils FNE

Après une inscription ou une connexion réussie, la personne arrive sur
`/onboarding`. En trois étapes, elle choisit entre chercheur ou chercheuse
d’emploi, porteur ou porteuse de projet entrepreneurial, et entreprise ou
recruteur, puis renseigne les informations adaptées à son parcours. Les
situations proposées aux chercheurs d’emploi couvrent notamment les jeunes
diplômés et primo-demandeurs, les cadres et techniciens, les personnes en
reconversion, les Camerounais de retour de l’étranger, les projets ruraux et les
personnes souhaitant un parcours d’insertion adapté. Le parcours entrepreneurial
permet de préciser si le projet est à l’idée, en préparation ou déjà en activité.

Ces profils s’inspirent des publics présentés par le FNE, notamment les
[chercheurs d’emploi](https://fnecm.org/chercheurs-emploi), le
[CIIEJ](https://fnecm.org/programme/ciiej), [MICROPAR](https://fnecm.org/programme/micropar),
[PADER](https://fnecm.org/programme/pader), [PAIRPPEV](https://fnecm.org/programme/pairppev),
[PEJ](https://fnecm.org/programme/pej), [PED](https://fnecm.org/programme/ped) et
[PARIC](https://fnecm.org/programme/paric). Ce choix de profil sert à adapter
l’expérience et ne vaut pas confirmation d’éligibilité à un programme. Les
réponses sont enregistrées au fil du parcours dans la table
`onboarding_profile`, afin de pouvoir reprendre un brouillon. Les champs et
transitions sont validés avec Zod côté interface et côté API.

Après la validation du profil « chercheur ou chercheuse d’emploi », la personne
est redirigée vers `/espace/chercheur-emploi`, première étape de présentation
des démarches de son parcours. Cette route est réservée aux comptes connectés
ayant terminé l’onboarding avec ce profil. Les autres espaces de profil seront
définis au fur et à mesure de leur implémentation. Pour modifier un profil déjà
validé, l’espace propose un retour à l’onboarding en mode édition.
Les parcours cibles après onboarding pour les trois profils sont détaillés dans
[`docs/parcours-post-onboarding.md`](./docs/parcours-post-onboarding.md).

Les profils proposés dans l’onboarding ne comprennent pas les rôles internes
FNE. Les décisions de dossier et les habilitations restent hors de ce parcours.

### Espace chercheur d’emploi et dépôt du CV

Après l’onboarding, le parcours chercheur d’emploi reste dans un espace protégé
sous `/espace/chercheur-emploi`. La navigation interne couvre le dossier, le
diagnostic avec Sybil, la validation par un agent FNE, les propositions et
le suivi. L’étape de diagnostic propose un chat REST et un échange vocal
temps réel via le client Pipecat, sans importer le SDK SkillWokz. Les routes
serveur FNE protègent la clé API existante et vérifient la session du
bénéficiaire. Le mode visio affiche uniquement un aperçu caméra local : seul
le microphone est transmis au service vocal. La conversation est actuellement
conservée en mémoire par l’API et peut disparaître au redémarrage du service;
la synthèse n’est pas encore enregistrée dans le dossier et ne déclenche pas
de revue humaine. Les autres pages qui attendent une intégration l’indiquent
explicitement et ne prétendent pas avoir exécuté une vérification ou une
recommandation.

Le CV peut être déposé ou remplacé au format PDF, jusqu’à 8 Mo. Sur l’offre
UploadThing gratuite, il est stocké avec l’accès public par défaut : toute
personne possédant son URL peut le consulter. L’interface demande une
confirmation avant l’envoi. Le lien du CV est aussi servi via `/api/cv`, qui
nécessite une session, mais ce contrôle ne rend pas l’URL UploadThing privée.
Configurer `UPLOADTHING_TOKEN` dans `.env` (ne pas commiter la valeur) et
conserver l’ACL par défaut publique.

En développement, le CV est aussi déclaré dans le socle SkillWokz Identify
après son dépôt dans FNE. Démarrer l’API Identify avec
`APP_ENV=development`, appliquer sa migration et définir dans le `.env` FNE :
`SKILLWOKZ_API_URL=http://localhost:8010` et `SKILLWOKZ_API_KEY` avec la même
clé serveur que `SKILLWOKZ_API_KEY` côté API. Cette clé n’est utilisée que côté
serveur.
Si l’API n’est pas joignable, le dépôt FNE reste enregistré et l’interface
signale que la synchronisation Identify a échoué. Utiliser uniquement des
documents fictifs : le stockage de développement reste public.

Le parcours chercheur ne propose plus le dépôt de la CNI dans UploadThing. Le
contrôle biométrique sélectionne la pièce localement, puis la transmet à l’API
SkillWokz après consentement; il ne crée pas de fichier public ni de nouvel
enregistrement documentaire FNE. Les anciens fichiers déposés via UploadThing
peuvent toujours être publics en développement : ne pas y déposer de vraie
pièce et migrer ou supprimer les anciens fichiers selon les besoins.

La table `beneficiary_identity_document` peut encore contenir les métadonnées
d’anciens dépôts; aucun numéro de pièce ni résultat de vérification n’est
extrait ou stocké. Les tables `beneficiary_cv` et
`beneficiary_identity_document` sont déclarées dans le schéma Drizzle. Après
toute évolution du schéma, générer puis appliquer la migration avec
`npm run db:generate` puis `npm run db:migrate`; appliquer les migrations à
Neon avant le dépôt de fichier.

Le parcours d’identité du chercheur propose un prototype open source,
explicitement désactivé par défaut et limité au développement. Après le choix
d’une image CNI, l’API extrait son portrait avec SFace et renvoie un recadrage
pour l’aperçu. Une webcam affiche le visage en regard; des instantanés JPEG
successifs, espacés d’environ 1,2 seconde, sont comparés au portrait et
l’interface capture automatiquement les trois étapes d’un défi de mouvements.
Le défi de mouvements est un signal expérimental de vivacité; il ne garantit
pas une présence réelle. Il s’agit d’une comparaison quasi temps réel par
images fixes, pas d’un flux vidéo ni d’une détection anti-spoof certifiée : une
vidéo préparée peut tromper le défi.

Pour l’essayer, installer les dépendances de
`skillwokz-intelligence-platform/api/requirements.txt`, télécharger les modèles
avec `python scripts\download_biometric_models.py` depuis le dossier `api`,
puis définir `IDENTIFY_LOCAL_BIOMETRIC_ENABLED=true` dans `api/.env` et
`OPEN_SOURCE_BIOMETRIC_PILOT=true` dans `.env.local` de FNE. Les deux
applications doivent être en mode développement. La CNI choisie et les
instantanés périodiques transitent par la Gateway; le vecteur facial de
référence reste en mémoire du processus pendant le défi (au plus trois minutes),
puis est supprimé à l’arrêt ou à expiration. Aucun enregistrement métier n’est
créé. Des buffers temporaires de requête peuvent toutefois être utilisés
pendant le traitement. Les captures finales restent soumises à une revue
humaine; le prototype ne décide jamais de valider ou rejeter un dossier.
La protection anti-rejeu du défi repose sur une mémoire locale au processus;
ce prototype n’est donc pas adapté à une API multi-worker ou multi-instance.
N’utiliser que des images fictives ou explicitement consenties : le stockage
UploadThing de développement des pièces déjà déposées reste public.

Le code SFace et son modèle sont distribués sous Apache-2.0; YuNet est sous MIT
(licence permissive, avec avis à conserver). Les résultats de similarité et de
mouvement ne sont que des indicateurs de test : aucune décision n’est prise
automatiquement. Cela ne remplace ni une validation anti-spoof, ni la revue
humaine, ni les vérifications juridiques et de sécurité avant toute mise en
production.

## 1. Présentation générale

L'application FNE est une plateforme numérique dédiée à la modernisation et à la simplification des services du Fonds National de l'Emploi (FNE).

Elle s'appuie sur les technologies et services d'intelligence artificielle développés par **SkillWokz** afin d'accompagner les chercheurs d'emploi, d'assister les conseillers, de faciliter l'évaluation des compétences et d'améliorer le suivi des parcours d'insertion professionnelle.

L'objectif est de proposer un environnement numérique centralisé permettant de gérer le parcours d'un bénéficiaire, depuis sa première inscription jusqu'à son orientation, sa formation ou son insertion professionnelle.

L'application est conçue pour compléter et renforcer les dispositifs existants de la FNE, et non pour les remplacer.

## 2. Objectifs principaux

- Dématérialiser les démarches administratives des chercheurs d'emploi.
- Simplifier la constitution, le traitement et le suivi des dossiers.
- Réduire les tâches répétitives des agents et conseillers.
- Améliorer l'identification et l'évaluation des compétences.
- Faciliter l'orientation professionnelle et la mise en relation avec les opportunités.
- Renforcer les mécanismes de vérification et de prévention des fraudes.
- Améliorer le suivi des bénéficiaires et la mesure des résultats des programmes d'insertion.
- Fournir aux responsables des outils de pilotage et d'aide à la décision.

## 3. Les profils utilisateurs

L'application prend en charge plusieurs catégories d'utilisateurs :

1. **Chercheurs d'emploi :** inscription, constitution du dossier, entretiens, évaluations, orientation et suivi.
2. **Entreprises et recruteurs :** création de profils, publication d'offres, recherche de candidats et suivi des recrutements.
3. **Conseillers et agents FNE :** gestion des bénéficiaires, consultation des dossiers, accompagnement et suivi.
4. **Centres de formation :** gestion des parcours de formation, suivi des apprenants et remontée des résultats.
5. **Responsables régionaux et directeurs d'agence :** supervision des activités, suivi des dossiers et analyse des performances.
6. **Administrateurs centraux :** pilotage global, statistiques nationales et suivi des programmes.

## 4. Fonctionnalités principales de l'application

### 4.1. Gestion numérique des bénéficiaires

- Inscription et création de comptes.
- Constitution et mise à jour des dossiers professionnels.
- Dépôt des pièces justificatives.
- Extraction automatique des informations des documents.
- Contrôle de complétude et détection des incohérences.
- Consultation et suivi de l'état d'avancement des dossiers.

### 4.2. Vérification d'identité et sécurisation des dossiers

- Vérification des informations d'identité.
- Analyse des documents soumis.
- Prototype de comparaison faciale et de défi interactif par mouvements.
- Revue humaine des dossiers; le prototype ne prouve pas une présence réelle
  et ne remplace pas un contrôle anti-usurpation certifié.
- Détection des dossiers potentiellement dupliqués.
- Signalement des anomalies nécessitant une vérification humaine.

### 4.3. Entretiens et diagnostic professionnel

- Entretiens conversationnels assistés par intelligence artificielle.
- Collecte des informations sur les parcours et expériences.
- Identification des compétences et objectifs professionnels.
- Génération automatique de comptes rendus.
- Production de rapports de diagnostic destinés aux conseillers.

### 4.4. Évaluation des compétences

- Tests de connaissances et QCM.
- Évaluations techniques et pratiques.
- Entretiens de mise en situation.
- Identification des compétences démontrées.
- Analyse des écarts entre compétences disponibles et compétences recherchées.
- Génération de rapports d'évaluation.

### 4.5. Orientation et accompagnement professionnel

- Recommandations de métiers.
- Orientation vers des formations adaptées.
- Identification des besoins de reconversion.
- Mise en relation avec les offres d'emploi.
- Recommandations de parcours professionnels.
- Suivi de la progression des bénéficiaires.

### 4.6. Gestion des entreprises et des opportunités

- Enregistrement des entreprises.
- Création et gestion des offres d'emploi.
- Analyse des besoins en compétences.
- Recherche et présélection de candidats.
- Mise en relation entre entreprises et chercheurs d'emploi.
- Suivi des candidatures et des recrutements.
- Contrôles de cohérence et signalement des offres suspectes.

### 4.7. Assistance intelligente aux agents FNE

- Assistant conversationnel dédié aux conseillers.
- Recherche intelligente dans les dossiers.
- Synthèse automatique des profils.
- Préparation des comptes rendus.
- Identification des dossiers incomplets ou en attente.
- Assistance à l'orientation des bénéficiaires.
- Détection et remontée des anomalies.
- Automatisation de certaines opérations administratives autorisées.

### 4.8. Suivi post-formation et post-insertion

- Suivi des bénéficiaires après leur formation.
- Suivi des certifications obtenues.
- Vérification des déclarations d'insertion.
- Suivi de la situation professionnelle.
- Collecte des retours des bénéficiaires et des entreprises.
- Production d'indicateurs sur les résultats des programmes.

### 4.9. Tableaux de bord et pilotage institutionnel

- Statistiques sur les bénéficiaires.
- Suivi des dossiers et des demandes.
- Indicateurs de formation et d'insertion.
- Suivi des performances des agences.
- Analyse des besoins en compétences.
- Détection des anomalies administratives.
- Rapports d'activité et indicateurs d'aide à la décision.

## 5. Les services SkillWokz intégrés

L'application FNE s'appuie sur plusieurs briques technologiques issues de l'infrastructure SkillWokz.

| Service SkillWokz          | Rôle dans l'application FNE                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Suzan AI**               | Assistant conversationnel et vocal destiné aux bénéficiaires et aux agents, entretiens intelligents et assistance métier. |
| **SkillWokz Matching**     | Correspondance entre compétences, profils, formations, métiers et offres d'emploi.                                        |
| **SkillWokz Assessment**   | Évaluation des compétences, tests techniques et génération de rapports.                                                   |
| **SkillWokz Identity**     | Outils expérimentaux de comparaison faciale et défis de mouvement, avec revue humaine requise.                            |
| **SkillWokz Intelligence** | Analyse des données, détection d'anomalies et assistance à la décision.                                                   |
| **SkillWokz Analytics**    | Tableaux de bord, suivi des indicateurs et mesure des résultats d'insertion.                                              |

Ces services sont intégrés à travers une architecture commune permettant leur utilisation dans l'application FNE tout en conservant leur capacité à être exploités dans d'autres environnements SkillWokz.

## 6. Suzan AI : l'assistant intelligent au cœur de l'application

Suzan constitue l'une des principales composantes de l'application FNE.

Il intervient auprès de deux grandes catégories d'utilisateurs.

### Pour les bénéficiaires

- Information sur les services et procédures de la FNE.
- Assistance à l'inscription et à la constitution du dossier.
- Accompagnement dans la vérification d'identité.
- Réalisation d'entretiens professionnels.
- Identification des compétences et des besoins.
- Orientation vers les métiers, formations et opportunités.
- Suivi des démarches et notifications.

### Pour les agents et conseillers

- Consultation intelligente des dossiers.
- Synthèse des informations des bénéficiaires.
- Préparation des entretiens et comptes rendus.
- Assistance dans l'orientation professionnelle.
- Recherche de profils et d'opportunités.
- Identification des dossiers nécessitant une intervention.
- Remontée des anomalies et assistance administrative.

Suzan dispose d'un environnement de connaissances adapté aux procédures, aux services, aux programmes et aux différents profils utilisateurs de la FNE.

Ses actions sont encadrées par des droits d'accès et des permissions spécifiques. Les décisions administratives sensibles restent sous la responsabilité des agents habilités.

## 7. Prévention des fraudes et détection des anomalies

L'application intègre des mécanismes de contrôle visant à renforcer la fiabilité des informations et à limiter les risques de fraude.

Les principaux contrôles concernent :

- La détection des identités et dossiers potentiellement dupliqués.
- La vérification biométrique et la prévention de l'usurpation d'identité.
- Le contrôle de cohérence des documents et informations déclarées.
- La détection de qualifications et justificatifs nécessitant une vérification.
- L'identification des offres d'emploi et entreprises présentant des anomalies.
- Le contrôle des déclarations de formation et d'insertion.
- La détection d'opérations administratives inhabituelles.

Les anomalies identifiées sont transmises aux agents compétents pour vérification. Les alertes automatisées ne constituent pas, à elles seules, une preuve de fraude ni une décision de rejet.

## 8. Architecture générale et interopérabilité

L'application est conçue autour d'une architecture modulaire reposant sur les services SkillWokz.

Elle permet :

- L'intégration des services d'intelligence artificielle.
- La connexion aux systèmes d'information existants de la FNE, selon les interfaces et autorisations disponibles.
- La centralisation des informations nécessaires au suivi des bénéficiaires.
- La gestion des permissions selon les rôles et responsabilités.
- La séparation des environnements et des données.
- L'évolution progressive des fonctionnalités.
- L'intégration future de nouveaux services et dispositifs institutionnels.

L'objectif est de permettre à la FNE de bénéficier d'une infrastructure évolutive, sans devoir reconstruire indépendamment chaque composante technologique.

## 9. Résultats attendus pour la FNE

La mise en place de cette application vise notamment à :

1. Réduire les déplacements et les démarches administratives des bénéficiaires.
2. Accélérer la constitution et le traitement des dossiers.
3. Améliorer la qualité et la fiabilité des informations collectées.
4. Réduire les tâches répétitives des agents et conseillers.
5. Renforcer l'évaluation et la valorisation des compétences.
6. Améliorer l'orientation et la mise en relation avec les opportunités professionnelles.
7. Renforcer les mécanismes de prévention des fraudes.
8. Améliorer le suivi des formations et des parcours d'insertion.
9. Donner aux responsables des outils de pilotage plus performants.

## 10. Vision du projet

L'ambition est de faire de cette application un environnement numérique intelligent permettant à la FNE de renforcer l'efficacité de ses services et d'accompagner plus efficacement les chercheurs d'emploi.

En combinant les capacités de conversation, d'analyse, d'évaluation, de matching et de suivi développées par SkillWokz, la plateforme vise à faire évoluer le parcours traditionnel du chercheur d'emploi vers un parcours davantage dématérialisé, individualisé, mesurable et sécurisé.

**L'objectif final : permettre à la FNE de mieux connaître les compétences des chercheurs d'emploi, de mieux accompagner leurs parcours et de faciliter leur insertion professionnelle grâce à l'intelligence artificielle.**
