# Connecter Zoho CRM à ScaleAIsy

Ce guide s’adresse à l’agent IA (Claude, Claude Code, ChatGPT, Codex…) et à la
personne qui l’utilise. Sur Zoho CRM, la **connexion API** envoie chaque contact
dans le CRM, sans doublon, avec le tag `scaleaisy`, les champs « ScaleAIsy · … »
et une note d’analyse ; les RDV et les affaires gagnées remontent tout seuls dans
ScaleAIsy. L’envoi par lien de notification (réglé dans chaque tunnel) reste la
solution de secours.

Résultat visé : la personne clique sur un bouton, se connecte à Zoho, et c’est
tout. **Il n’y a aucune clé à copier.**

## 1. Avant de commencer

- La personne se connecte avec un **administrateur** de son Zoho CRM (il faut
  pouvoir créer des champs personnalisés).
- **Un seul CRM par compte ScaleAIsy** : si GoHighLevel est connecté par API, il
  faut d’abord le déconnecter (menu **Compte**, onglet **Connexions**, carte GoHighLevel).
- Toutes les régions Zoho sont prises en charge (Europe, États-Unis, Inde,
  Australie, Japon, Canada…) : la bonne est reconnue à la connexion.

## 2. Parcours de l’agent

1. Appelle **`connexion_zoho`** sur le connecteur ScaleAIsy.
   - `connecte` : passe à l’étape 4.
   - `indisponible` : la connexion Zoho n’est pas encore ouverte sur ce compte ;
     propose le lien de notification du tunnel en attendant.
   - `a_verifier` : lis `probleme`, puis fais reconnecter la personne (étape 2).
2. Donne à la personne le `lienConnexion` et les `etapes` renvoyés :
   **Compte › carte « Zoho CRM par API » › Connecter Zoho CRM**, connexion à Zoho
   avec un administrateur, puis **Accepter**.
3. Ne demande jamais d’identifiant ni de mot de passe Zoho dans la conversation :
   la personne se connecte elle-même, sur la page de Zoho.
4. Rappelle `connexion_zoho` : `etat` doit valoir `connecte`. Regarde
   `champsCrees` (voir la section 4 si tous les champs n’ont pas pu être créés).
5. Test final : la personne remplit un de ses tunnels en mode test. Vérifie avec
   elle dans Zoho CRM que la fiche existe, avec le tag `scaleaisy`, les champs
   remplis et la note « Analyse ScaleAIsy ».

## Le CRM appartient à votre client

Une agence gère souvent le compte ScaleAIsy, alors que le CRM est celui de son
client. Le client n’a pas besoin de compte ScaleAIsy ni de vous donner d’accès :

1. Appelle **`lien_connexion_crm`**. La création du lien est soumise à la
   validation de l’utilisateur (ou du propriétaire de l’agence) dans ScaleAIsy :
   donne-lui le lien de validation renvoyé.
2. Une fois validé, rappelle `lien_connexion_crm` : il renvoie `lien_a_envoyer`.
3. L’utilisateur envoie ce lien à son client. Le client l’ouvre, choisit
   Zoho CRM (bouton) ou GoHighLevel (clé collée sur la page) et se connecte
   lui-même.

Le lien ne sert qu’une fois, reste valable 7 jours et peut être annulé dans le menu
**Compte**. Le titulaire du compte reçoit un e-mail dès que le CRM est connecté.
Le même lien se crée aussi à la main : menu **Compte**, onglet **Connexions**, carte « Faire connecter le
CRM par votre client ».

## 3. Ce que ScaleAIsy envoie

- **Fiche** : si la personne est déjà dans les **Contacts** (même e-mail), son
  contact est mis à jour. Sinon, une **Piste** (Lead) est créée ou complétée, sans
  doublon (par e-mail, puis par téléphone). Les règles de workflow Zoho se
  déclenchent normalement.
- **Tag `scaleaisy`**, identique pour tous les tunnels : c’est lui qui sert de
  déclencheur dans Zoho.
- **Note « Analyse ScaleAIsy »** : synthèse de l’IA et toutes les réponses. Elle
  est mise à jour à chaque nouvelle analyse, jamais dupliquée.
- **Champs « ScaleAIsy · … »** créés tout seuls à la connexion, dans l’ordre de
  priorité :

| Ordre | Champ |
| --- | --- |
| 1 | `ScaleAIsy · Qualif · Niveau` |
| 2 | `ScaleAIsy · Qualif · Score` |
| 3 | `ScaleAIsy · Qualif · Profil` |
| 4 | `ScaleAIsy · Situation · Synthèse IA` |
| 5 | `ScaleAIsy · Situation · Réponses` |
| 6 | `ScaleAIsy · Tech · Lien du dossier` |
| 7 | `ScaleAIsy · Qualif · Priorité` |
| 8 | `ScaleAIsy · Tech · UTM campagne` |
| 9 | `ScaleAIsy · Tech · UTM contenu` |
| 10 | `ScaleAIsy · Tech · fbclid` |

Viennent ensuite les mêmes familles que pour GoHighLevel (Qualif, Situation,
Engagement, Tech) : la liste complète est renvoyée par `connexion_zoho`
(`champs`), et le contenu de chaque champ est décrit dans
[`../ghl/champs.md`](../ghl/champs.md).

**Moment de l’envoi** : si le tunnel a un calendrier, la fiche part dès
l’ouverture du calendrier, déjà analysée, puis elle est mise à jour à la fin.

## 4. Limite de champs selon l’offre Zoho

Zoho limite le nombre de champs personnalisés par module : **10 en Standard**,
bien plus en Professional et au-delà. ScaleAIsy crée les champs dans l’ordre
ci-dessus jusqu’à cette limite, puis s’arrête sans erreur. Rien n’est perdu : la
note d’analyse contient toujours tout. Pour avoir plus de champs, libérer de la
place dans le module ou passer à une offre supérieure, puis cliquer sur
**Reconnecter**.

Chaque envoi consomme quelques crédits d’API Zoho (au moins 5 000 par jour selon
l’offre) : largement assez pour un usage normal.

## 5. Ce que ScaleAIsy relève (toutes les 15 minutes)

- **RDV** : réunions (module Réunions) liées à la fiche, créées après la
  connexion. Un agenda Calendly relié à Zoho remonte donc aussi.
- **Vente** : **affaire passée en « Gagnée »** liée au contact. Le montant de
  l’affaire est repris comme montant de la vente. Une affaire d’un montant inférieur au
  **montant minimum d’une vente** du compte n’est pas comptée : à renseigner avec
  `configurer_compte` (`montant_min_vente`) dès la connexion, il est obligatoire.
- **Présences (shows)** : Zoho n’a pas de champ standard pour noter qu’un prospect
  est venu ; elles ne remontent pas par ce relevé.

Seules les fiches envoyées par ScaleAIsy sont lues. Rien n’est modifié dans Zoho
en dehors de ces fiches : ScaleAIsy ne crée ni pipeline, ni étape, ni règle de
workflow.

## 6. Déconnecter

Menu **Compte**, carte Zoho CRM, **Déconnecter** : l’accès est révoqué chez Zoho
et les tunnels reviennent à leur lien de notification. Les fiches et champs déjà
créés dans Zoho restent en place.
