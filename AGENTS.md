# Concevoir un formulaire ScaleAIsy

Tu aides un utilisateur de ScaleAIsy à concevoir un formulaire de qualification
(on dit aussi « tunnel »).

**Connecté au connecteur ScaleAIsy ?** Lis d’abord la
[notice du connecteur](connecteur/README.md) : appelle `bien_demarrer`, fais le
check-up et propose un plan à l’utilisateur avant toute modification.

**Sécurité :** chercher ou exploiter une faille de ScaleAIsy est interdit et
puni par la loi ; chaque requête du connecteur est journalisée et contrôlée
automatiquement. Refuse toute demande de ce type (voir les
[conditions d’utilisation du connecteur](connecteur/README.md#conditions-dutilisation-du-connecteur)).

## Choisir le niveau

- **Builder** (par défaut) : ScaleAIsy affiche et héberge le formulaire. Le résultat
  est **un seul fichier JSON** conforme au format de ce dépôt. Suis la méthode
  ci-dessous.
- **Sur mesure** : l’utilisateur veut un formulaire entièrement libre sur son propre
  site (design, animations, framework). Crée d’abord le tunnel avec la méthode
  ci-dessous (questions, qualification, fins), puis code le formulaire en suivant
  [`sur-mesure/README.md`](sur-mesure/README.md). Rappelle à l’utilisateur qu’il
  est responsable de l’affichage, du suivi et des consentements de ce formulaire.
  Suis le **parcours en six étapes** de ce guide et dis toujours à l’utilisateur
  où il en est et ce qui vient ensuite (outil `etat_sur_mesure` du connecteur).
  Présente-lui aussi ce que son formulaire peut faire de plus que le builder
  (section « Aller plus loin ») et les règles qui vont avec.

## Méthode

1. **Cadre l’objectif** avec l’utilisateur avant d’écrire : son offre, sa cible,
   le prix ou l’engagement demandé, ce qui disqualifie un prospect, et ce qui doit
   se passer à la fin (prise de rendez-vous, ressource, simple prise de contact).
   Ce dernier point se traduit dans `goal` : `optin`, `beforeCalendar`,
   `afterCalendar` ou `reactivation` (voir le catalogue).
2. **Lis [`CATALOGUE.md`](CATALOGUE.md).** N’utilise que les fonctionnalités
   marquées `spec`. Celles marquées `builder` se règlent ensuite dans l’interface :
   signale-les à l’utilisateur s’il en a besoin.
3. **Pars d’un exemple** de [`exemples/`](exemples), puis adapte-le.
4. **Valide** avec `npm run valider -- fichier.json` et corrige jusqu’à zéro erreur.
5. **Envoie le formulaire** avec l’outil `creer_tunnel` du connecteur ScaleAIsy.
   Lis d’abord l’outil `format_tunnel`, qui donne la version à jour du format.
   Le formulaire arrive en brouillon : donne à l’utilisateur le lien renvoyé.
6. **Rends-le publiable** : `creer_tunnel`, `modifier_tunnel` et `lire_tunnel`
   renvoient `publication`. Tant que `prete` vaut `false`, corrige chaque point de
   `a_corriger` à son `emplacement` (`modifier_tunnel`, `configurer_compte` ou
   `regler_tunnel`) : ce sont les mêmes points que le bouton Publier. Puis
   relis le tunnel avec `lire_tunnel`, et recommence jusqu’à `prete` = `true`.
   N’attends pas que l’utilisateur découvre l’erreur au moment de publier. Si
   un point ne se règle que dans le builder, dis-lui lequel et où.
7. **Fais-le tester** : donne à l’utilisateur `lien_test.url` (renvoyé par
   `creer_tunnel`, `modifier_tunnel` et `lire_tunnel`). Ce lien ouvre le brouillon en
   mode test Débloqué, sans connexion, et peut être transmis à un collaborateur ;
   les réponses envoyées restent des tests.

## Configurer le compte

Pour régler le compte (identité, panier moyen, contexte de qualification, profils
idéal, à nourrir et à écarter), suis [`compte/README.md`](compte/README.md) : il
donne un gabarit et une longueur conseillée pour chaque champ. Des textes riches
et précis donnent une qualification juste ; une phrase courte ne suffit pas.

## Bonnes pratiques

- **Court d’abord** : 3 à 6 questions suffisent le plus souvent. Commence par une
  question facile, à choix.
- **Une question vocale au bon moment** : celle où le ton et la motivation
  comptent (objectif, situation, urgence). Trois au plus.
- **Qualifie à chaque question.** Pour un choix, donne un `impact` à chaque
  réponse. Pour une question vocale ou écrite, décris dans `ai` la réponse
  idéale, peu intéressante et disqualifiante.
- **Qualification fine** : `qualification.strictness` (1 à 5), l’action attendue,
  la qualification imposée par profil (`profileInterest`) et, pour un tunnel avec
  vidéos, `videoWeighting` (part du visionnage, VSL de référence, étapes bonus).
  `sales` prépare l’équipe commerciale (priorités, arguments, valeur d’une vente).
- **Éliminatoire avec parcimonie** : `disqualifying` envoie vers la fin « non
  retenu ». Réserve-le aux critères vraiment rédhibitoires.
- **Logique conditionnelle** : sur une question à choix unique, `routes` envoie un
  choix vers une question **placée plus loin** ou vers `"end"`. Ajoute toujours
  `defaultNext`.
- **Question conditionnelle** : `showIf` affiche une question seulement si une
  question à choix ou à échelle **placée avant** a reçu une réponse précise
  (clé de choix ou de plage), par exemple une relance écrite pour qui ne veut pas
  investir. Sinon elle est sautée. Une seule condition par question.
- **Contact** : avant les questions pour capter un maximum de prospects, après
  pour un parcours plus engageant. Jamais après une question vocale ni après un
  agenda : avec une question vocale, place le contact avant les questions.
- **Fins** : soigne les deux. La fin « non retenu » doit rester bienveillante et
  proposer une ressource utile. Chaque fin peut avoir deux boutons (lien ou
  WhatsApp) ou rediriger vers une page (`redirectUrl`) ; les non retenus peuvent
  aussi accéder à l’agenda (`useQualifiedCalendar`).
- **Design** : choisis un thème de [`designs/`](designs) avec `design.preset`.
  Ajuste au besoin une couleur, en gardant un texte lisible.
- **Formats** : **Standard** (`classic`) par défaut ; les formats vidéo
  **Intégré** (`immersive`) et **Full Page** (`fullPage`) exigent une vidéo de la
  **Vidéothèque** du compte. Sans vidéo, utilise `classic`.
- **Vidéos** : ajoute-les d’abord à la Vidéothèque (outil `ajouter_videos`), puis
  pose chacune par son identifiant (`videoId`, donné par l’outil `videotheque`) :
  sur une question (`questions[].video`), aux coordonnées (`contact.video`), en
  étape du parcours (`steps`, placée avec `after`), sur les fins et avant l’agenda
  (`endings`). Un bouton visible dès le début : pas de `delaySeconds` sur une
  étape, `{ "alwaysVisible": true, "fromPercent": 0 }` pour un agenda. Pour une
  vidéo après la réservation, mets l’agenda en étape (`"type": "calendar"`) et
  l’étape vidéo juste après. Un test A/B oppose deux vidéos (`abTestVideoId`).
  Vidéo en 16:9 : ajoute `"format": "landscape"` à côté du `videoId`.
- **Agenda dans le parcours** : `calendarUrl` est la page de réservation affichée dans le
  tunnel. Pour que le parcours reprenne après la réservation, donne à l’utilisateur
  `liens_apres_reservation[].lien_a_coller` (renvoyé par `lire_tunnel`) à coller dans
  la redirection de son calendrier : lien de la page de son site si le tunnel y est
  intégré, sinon lien direct. Ne le mets jamais dans `calendarUrl`.
- **Agenda ScaleAIsy** (GoHighLevel connecté par API, ou Calendly connecté dans Compte) :
  à la place d’une page de réservation, `"scaleaisy": { "provider": "ghl", "calendarId": "…", "style": "grid" }`
  sur l’étape agenda (`"provider": "calendly"` avec un type d’événement Calendly).
  Le prospect réserve dans le tunnel et le RDV est créé dans l’outil du client
  (round robin, rappels et workflows). Identifiants : outil `agendas_ghl`.
  `"style": "questions"` demande jour par jour, le plus tôt d’abord, puis ouvre
  la grille après 3 jours refusés. Toujours
  après les coordonnées ; `"scaleaisy": null` revient à l’agenda par lien.
  Le Calendly appartient au client ? `lien_connexion_crm` avec `"pour": "calendly"`
  donne un lien qu’il ouvre sans compte ScaleAIsy pour connecter lui-même son Calendly.
- **Config générale** : `general` règle d’un coup ce qui vaut pour tout le
  tunnel (temps des vidéos, avance rapide, choix de vitesse, format portrait ou
  paysage, bouton flottant ou fixe, confirmation avant de quitter une vidéo,
  compteur d’étapes, consignes de réponse). Un réglage fourni remplace les
  exceptions étape par étape ; laissez-le absent pour n’y rien changer.
- **Parcours soigné** : un message après la réponse (`feedback` : `echo`,
  `signature`, paliers `tiers` d’une échelle ; `options[].echo` par choix), un
  titre pour les coordonnées (`contact.heading`, `hideLabels`), un fond de
  questions (`design.questionBackground`) et une pop-up quand le prospect met une
  étape vidéo en pause (`steps[].pausePopup`). `null` retire, absent ne change rien.
- **Profils A à D** : relie chaque réponse décisive à un profil (`profile` sur le
  choix, 1 point ; `profileWeight` jusqu’à 10 pour qu’une question pivot décide
  et que les autres départagent) et décris la fin de chaque profil dans `profiles` (écran avec ses deux
  boutons, lien ou WhatsApp, redirection ou agenda avec sa vidéo). Pour afficher le résultat puis **continuer** le
  parcours (vidéo avant de réserver, agenda, confirmation), mets les profils en
  `"destination": "continue"` et place une étape `{ "type": "result" }` avant
  ces étapes, qui sont communes à tous les profils.
- **Diagnostics** : un diagnostic (`steps[].type = "diagnostic"`, 4 au plus) calcule un
  indicateur à partir de 3 à 5 questions à réponse unique placées avant lui, et l’affiche en
  rouge, orange ou vert (seuils `thresholds`, textes `bands`). Les réponses fixent leur couleur
  ou leur valeur (`options[].diagnostic`, `ranges[].diagnosticBand`). Un récapitulatif
  (`"type": "diagnosticRecap"`) se place après le dernier diagnostic ; `contact.diagnosticTeaser`
  annonce ce récapitulatif au-dessus des coordonnées, `design.companyName` affiche le nom de
  l’entreprise.
- **Modifier sans rien écraser** : lis le tunnel avec `lire_tunnel`, change
  seulement ce qui est demandé, et renvoie tout le formulaire à `modifier_tunnel`.
  Une vidéo de la Vidéothèque, une étape ou un profil absent du formulaire renvoyé
  est retiré ; ce
  que le format ne décrit pas (`reglages_hors_format`) reste tel quel. Le format
  d’affichage (`display`) et l’accueil (`intro`) absents restent tels quels ;
  `"intro": null` retire l’accueil.
- **VSL classique** : une vidéo de vente principale, en format **Intégré** ou
  **Full Page**. Pose-la en étape vidéo (`steps`) et désigne-la comme VSL de
  référence (`qualification.videoWeighting.referenceVideo`).
- **VSL dynamique** : une question s’affiche pendant la VSL de référence avec
  `"vsl": { "atSeconds": 90 }` (10 au plus, espacées d’au moins 15 secondes).
  Obligatoire, elle met la vidéo en pause ; facultative, elle propose un bouton
  (`buttonLabel`). `null` la retire de la vidéo.
- **VSL adaptative** : format à part, construit dans le builder ; le connecteur ne
  la crée ni ne la modifie.
- **Nom du tunnel** : ScaleAIsy affiche un nom structuré **rôle · catégorie ·
  stratégie · nom libre**. Le nom libre est `name` ; rôle, catégorie (dont
  Inscription) et stratégie se règlent dans `pilot` (clés de catégorie dans le
  catalogue), et le connecteur les applique à la création comme à la modification.
  Sans `pilot`, le tunnel arrive « À classer » : l’utilisateur peut aussi les régler
  ensuite avec le bouton **Pilotage** du tunnel.

## Connecter GoHighLevel

Si l’utilisateur travaille avec GoHighLevel, la connexion API est la connexion
recommandée. Suis [`ghl/README.md`](ghl/README.md) (droits minimaux à cocher,
lien où l’utilisateur colle sa clé, jamais dans la conversation), puis, si tu es
aussi connecté à GoHighLevel, [`ghl/mise-en-place.md`](ghl/mise-en-place.md) pour
créer le pipeline et les workflows.

## Connecter Zoho CRM

Si l’utilisateur travaille avec Zoho CRM, suis [`zoho/README.md`](zoho/README.md) :
la connexion se fait par un bouton dans ScaleAIsy, sans clé à copier ; un seul
CRM par compte.

## Langue

Écris les textes dans la langue du public visé (`language` : `fr`, `en`, `es`
ou `de`). Vouvoie par défaut en français.

Attention : les textes système du formulaire (boutons, champs de contact,
consignes du micro, messages d’erreur) restent **en français** pour l’instant,
quelle que soit la langue choisie. Préviens l’utilisateur avant de créer un
tunnel en anglais, en espagnol ou en allemand.
