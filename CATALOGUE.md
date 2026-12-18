# Catalogue ScaleAIsy

## Bibliothèque fonctionnalités

`spec` : décrivable dans le format. `builder` : à régler ensuite dans l’interface ScaleAIsy.

### Questions

- **Question vocale** [spec] (`questions[].type = "voice"`) : Le prospect répond à l’oral. La réponse est transcrite puis analysée par l’IA. Trois questions vocales au plus par formulaire, de 15 à 180 secondes.
- **Question écrite** [spec] (`questions[].type = "text"`) : Réponse libre au clavier, analysable par l’IA comme une réponse vocale.
- **Question à choix** [spec] (`questions[].type = "choice"`) : Choix unique ou multiple, de 2 à 20 réponses. Chaque réponse porte un impact sur la qualification.
- **Curseur chiffré** [spec] (`questions[].type = "scale"`) : Le prospect choisit une valeur de 0 au maximum. Des plages consécutives donnent l’impact de chaque valeur.
- **Vidéo sur une question** [spec] (`questions[].video`) : Une vidéo de la Vidéothèque accompagne la question : { "videoId": "…", "format": "portrait" | "landscape" }. L’identifiant vient de l’outil videotheque. Le déverrouillage après un délai se règle dans le builder.
- **Test A/B vidéo** [spec] (`questions[].video.abTestVideoId`) : Deux vidéos pour une même question ou étape vidéo : la moitié des prospects voit la vidéo A, l’autre la vidéo B (« abTestVideoId »), et les statistiques les comparent. Un test « vidéo contre pas de vidéo » n’existe pas.

### Qualification IA

- **Contexte de qualification** [spec] (`qualification`) : Offre, cible, engagement demandé et critères rédhibitoires : l’IA s’en sert pour classer chaque prospect en chaud, tiède, froid ou éliminé.
- **Analyse par question** [spec] (`questions[].ai`) : Pour chaque question vocale ou écrite : réponse idéale, peu intéressante et disqualifiante.
- **Message après la réponse** [spec] (`questions[].feedback`) : Retour affiché au prospect juste après sa réponse, purement visuel (jamais utilisé pour la qualification) : `echo` (message, 600 caractères), `signature` (nom affiché au-dessus, par exemple le prénom du coach) et, pour une échelle, `tiers` : 4 paliers au plus, chacun avec `from` (valeur de départ), `title` et `text`. Sur une question à choix unique, `options[].echo` remplace le message de la question pour ce choix. `null` retire ; absent : inchangé.
- **Impact des réponses** [spec] (`questions[].options[].impact`) : Très positif, positif, neutre, négatif ou disqualifiant. Une réponse disqualifiante envoie vers la fin « non retenu ».
- **Réglages de la qualification** [spec] (`qualification`) : `desiredAction` (action attendue du prospect), `strictness` de 1 (souple) à 5 (exigeante), et `profileInterest` : pour chaque profil A à D, une qualification imposée (« interesting », « lowInterest », « notInteresting ») qui remplace le score, ou `null` pour garder le score pondéré. Les critères éliminatoires restent prioritaires.
- **Qualification par le visionnage** [spec] (`qualification.videoWeighting`) : Part des vidéos dans la qualification (`videoShare`, de 0 à 100 par pas de 10), VSL de référence (`referenceVideo` : clé d’une étape vidéo, d’une question avec vidéo ou « contact ») et sa part parmi les vidéos (`referenceShare`), seuils de visionnage (`referenceThresholds`, `otherVideosThresholds` : `favorable` et `veryFavorable` en %), étapes bonus (`bonusSteps`, `bonusAfterReference`, `bonusMultiplier` 1.5, 2 ou 3) : non atteintes, elles ne pénalisent jamais ; atteintes, elles comptent davantage. Chaque champ absent reste inchangé.
- **Profils A à D** [spec] (`profiles`) : Chaque réponse d’une question à choix ou à échelle peut donner des points à un profil (`options[].profile` ou `ranges[].profile`) : 1 point par défaut, ou `profileWeight` de 1 à 10. Le profil qui a le plus de points gagne ; une question « pivot » à 10 points décide, les autres à 1 départagent ; `tieBreakOrder` départage les égalités. Chaque profil décrit (`profiles.A` à `profiles.D`) a sa fin : `destination` « screen » (titre, texte, vidéo, `button` et `secondaryButton`, chacun vers un lien `url` ou WhatsApp `whatsapp` avec `phone` ou `group` et `message` ; `secondaryButton` : `null` le retire, absent laisse inchangé), « redirect » (`redirectUrl`) ou « calendar » (`calendarUrl`, `video` avant l’agenda et `calendarButton`), ou « continue » : l’écran du résultat (titre, texte, `video`, `continueButton` avec `label` et `alwaysVisible`) s’affiche à l’étape `steps[].type = "result"`, puis le parcours continue vers les étapes placées après elle (vidéo avant de réserver, agenda, vidéo de confirmation…), communes à tous les profils. Un prospect non retenu voit toujours la fin « non retenu ».

### Vente

- **Préparation commerciale** [spec] (`sales`) : Privée, pour l’équipe, sans effet sur la qualification : `priorities` (priorités temporaires : campagne, offre, contrainte du moment), `arguments` (liste complète des arguments de l’équipe, `label` et `detail` : quand et comment l’utiliser) et `dealValue` (valeur moyenne d’une vente en euros, `null` pour la retirer). L’IA s’en sert pour conseiller la prochaine action au setter ou au closer.

### Parcours

- **Objectif du tunnel** [spec] (`goal`) : optin : prise de contact, sans agenda ; beforeCalendar (par défaut) : qualifier avant de proposer un rendez-vous ; afterCalendar : après la réservation, recueillir du contexte pour préparer le rendez-vous ; reactivation : relancer d’anciens contacts et faire remonter ceux à rappeler en priorité.
- **Écran d’accueil** [spec] (`intro`) : Titre et sous-titre affichés avant la première étape. En modification : absent laisse l’accueil inchangé, `null` le retire.
- **Position du contact** [spec] (`contact.position`) : Coordonnées demandées avant ou après les questions, ou après un résultat. Jamais après une question vocale ni après un agenda : avec une question vocale, utilisez « beforeQuestions » ; placez un agenda (`steps[].type = "calendar"`) après les coordonnées.
- **Logique conditionnelle** [spec] (`questions[].routes`) : Selon le choix, le prospect passe à une question plus loin ou termine les questions. Une destination par défaut est obligatoire.
- **Question conditionnelle** [spec] (`questions[].showIf`) : La question s’affiche seulement si une question à choix ou à échelle placée avant a reçu l’une des réponses indiquées (clés de choix ou de plages). Sinon, elle est sautée : jamais obligatoire, hors analyse IA. Exemple : { "question": "budget", "answers": ["pas-d-investissement"] }.
- **Fins retenu / non retenu** [spec] (`endings`) : Deux écrans de fin distincts, avec titre, texte (aussi utilisé comme message de confirmation), bouton, second bouton (`secondaryButton`) et vidéo (`video`). Un bouton mène à un lien (`url`) ou à WhatsApp (`whatsapp` : `phone` au format international ou `group` en lien https://chat.whatsapp.com/…, et `message` prérempli avec les variables {prenom}, {email}, {telephone}, {source}, {formulaire}). `redirectUrl` envoie sur une page au lieu de l’écran de fin. Pour `secondaryButton` et `redirectUrl` : `null` retire, absent laisse inchangé.
- **Agenda proposé aux non retenus** [spec] (`endings.disqualified.useQualifiedCalendar`) : Les prospects non retenus accèdent aussi à l’agenda de fin des retenus (`endings.qualified.calendarUrl` requis).
- **Agenda en fin de parcours** [spec] (`endings.qualified.calendarUrl`) : Les prospects retenus accèdent à votre agenda externe. `calendarVideo` ajoute une vidéo juste avant l’agenda, et `calendarButton` règle son bouton : visible dès le début avec { "alwaysVisible": true, "fromPercent": 0 }. L’agenda de fin garde sa propre confirmation : pour une étape après la réservation, utilisez une étape agenda dans le parcours.
- **Étapes vidéo** [spec] (`steps[].type = "video"`) : Vidéos de la Vidéothèque intercalées dans le parcours. `after` place l’étape juste après « start » (début), « contact », une question ou une étape décrite plus haut dans la liste. Bouton : `label`, `position` « floating » ou « fixed », et `delaySeconds` (absent = visible dès le début). `autoContinue` enchaîne sans bouton. Une route peut mener à une étape placée plus loin ; « end » mène à la première étape après les questions. `pausePopup` affiche une fenêtre quand le prospect met la vidéo en pause (voir « Pop-up à la pause »).
- **Pop-up à la pause** [spec] (`steps[].pausePopup`) : Sur une étape vidéo : fenêtre affichée quand le prospect met la vidéo en pause, après `fromPercent` % de la vidéo (20 par défaut), avec `title`, `message` et un bouton `label`. `action` : « link » (`url` https), « whatsapp » (`whatsapp.phone` au format international, `whatsapp.message` facultatif) ou « nextStep » (passe à l’étape suivante ; `allowEarly` permet de passer avant l’apparition du bouton de la vidéo). `null` la désactive ; absent : inchangée.
- **Écran du résultat dans le parcours** [spec] (`steps[].type = "result"`) : Place l’écran du résultat de chaque profil en destination « continue » (une seule étape `result`, après les questions qui attribuent un profil). Exemple : coordonnées → vidéo « avant le résultat » → `result` → vidéo « avant de réserver » → agenda (`calendar`) → vidéo de confirmation.
- **Agenda dans le parcours** [spec] (`steps[].type = "calendar"`) : Votre agenda externe en étape du parcours : le formulaire reprend après la réservation, par exemple avec une étape vidéo de confirmation placée juste après. Un agenda ajouté dans le builder est relu par lire_tunnel avec sa clé (sans `calendarUrl` s’il est à compléter) : renvoyez la même clé avec `calendarUrl` pour le remplir, sans créer de doublon. `calendarUrl` est la page de réservation affichée dans le tunnel. Pour que le parcours reprenne, l’utilisateur colle dans la redirection après réservation de son calendrier un autre lien : `liens_apres_reservation[].lien_a_coller` de lire_tunnel (lien de la page de son site si le tunnel y est intégré, sinon lien direct). Ne le mettez jamais dans `calendarUrl`.
- **Diagnostic chiffré** [spec] (`steps[].type = "diagnostic"`) : Un pilier (4 au plus) qui calcule un indicateur à partir de 3 à 5 questions à réponse unique placées avant lui (`questions`, clés de questions, une question par diagnostic au plus) et affiche le résultat en rouge, orange ou vert. `label` (nom du pilier), `metricLabel` (indicateur), `unit`, `metric` : « percent » (moyenne en %, ou position sur l’échelle), « score » ou « ratio » (`numerator` ÷ `denominator`, deux questions du diagnostic aux réponses chiffrées) ; `better` « higher » ou « lower » ; `thresholds` `orange` et `green` (0 à 100) ; `targetHint` (objectif affiché) ; `bands.red|orange|green` avec `status`, `improvement` et `action` (absents : inchangés). Chaque réponse peut fixer sa couleur et sa valeur : `options[].diagnostic` (`band`, `value`, `valueMax`) et `ranges[].diagnosticBand` (`null` retire, absent laisse inchangé). Placez le diagnostic après ses questions. Un diagnostic incomplet réglé dans le builder reste tel quel.
- **Récapitulatif des diagnostics** [spec] (`steps[].type = "diagnosticRecap"`) : Écran qui reprend tous les piliers, placé après le dernier diagnostic (un seul) : `headline`, `subheadline` et `buttonLabel` (texte du bouton qui passe à l’étape suivante ; `null` : texte par défaut). `contact.diagnosticTeaser` affiche au-dessus des coordonnées un aperçu du récapitulatif à recevoir (`label`) ; `false` le masque.
- **VSL adaptative** [builder] : Format de tunnel à part : une vidéo de vente découpée en chapitres, jouée dans l’ordre qui correspond aux réponses du prospect.
- **VSL classique** [spec] (`qualification.videoWeighting.referenceVideo`) : Une vidéo de vente principale dans un tunnel Intégré ou Full Page (`display.mode` : « immersive » ou « fullPage ») : posez-la en étape vidéo (`steps`, vidéo .mp4 de la Vidéothèque) puis désignez-la comme VSL de référence avec `qualification.videoWeighting.referenceVideo` (clé de l’étape, d’une question avec vidéo ou « contact »). Le visionnage de la VSL compte alors dans la qualification.
- **VSL dynamique** [spec] (`questions[].vsl`) : Option d’une VSL classique, à ne pas confondre avec la VSL adaptative : une question apparaît pendant la VSL de référence, à `vsl.atSeconds` secondes. 10 questions au plus, espacées d’au moins 15 secondes, format Intégré ou Full Page. Une question obligatoire met la vidéo en pause ; une question facultative propose un bouton (`vsl.buttonLabel`, 30 caractères, texte par défaut sinon) et une nouvelle question la remplace si elle reste sans réponse. Les questions reliées se placent juste après leur vidéo dans le parcours. Une question d’un diagnostic ne peut pas être placée dans la VSL. `null` retire la question de la vidéo ; absent : inchangée.
- **Rôle, catégorie et stratégie** [spec] (`pilot`) : Nom structuré affiché par ScaleAIsy : rôle · catégorie · stratégie · nom libre (`name`). Rôle (`pilot.role`) : principal, secondaire ou test. Catégorie (`pilot.category`) : la clé d’une catégorie ci-dessous, ou d’une catégorie propre au compte (sa clé est donnée par lire_tunnel, ou listée si la clé envoyée n’existe pas). Stratégie (`pilot.strategy`) : acquisition (nouveaux contacts), ventes (agenda et appel de vente) ou analyse. Un champ absent ne change rien ; `null` retire le rôle ou la stratégie. Un tunnel sans catégorie reste « À classer », et la catégorie est demandée pour lancer le Scaling. Ce sont les mêmes réglages que le bouton Pilotage.
- **Pilotage du tunnel** [builder] : Bouton Pilotage de la carte du tunnel : nom structuré, objectif, réglages d’acquisition et parcours Scaling en cinq étapes. Les réglages d’acquisition (part Ads, budget, coût par visiteur, prix cible par rendez-vous, objectif) se règlent aussi par l’outil regler_tunnel, après validation de l’utilisateur ; le Scaling se fait uniquement dans ScaleAIsy.
- **Destination dans le Pipeline** [builder] : Pour chaque résultat de qualification, le pipeline et l’étape où arrive le contact. Hors du formulaire : outil regler_tunnel (« pipeline »), toujours après validation de l’utilisateur. L’adresse personnalisée d’un tunnel (compte avec domaine) se règle de la même façon (« adresse »).
- **URL de secours d’un tunnel hors ligne** [builder] : Page ouverte à la place du tunnel quand il est désactivé, archivé ou bloqué par le compte, au lieu de « introuvable ». Toute page web, y compris un autre tunnel ScaleAIsy, jamais le tunnel lui-même. Par tunnel : panneau Pilotage ou outil regler_tunnel (« url_secours », possible aussi sur un tunnel archivé) ; sinon URL par défaut du compte : menu Compte ou outil configurer_compte (« url_secours_defaut »). Toujours après validation de l’utilisateur.

### Contact et conformité

- **Champs de contact** [spec] (`contact`) : Prénom, e-mail et téléphone, avec nom et indicatif pays en option.
- **Vidéo des coordonnées** [spec] (`contact.video`) : Une vidéo de la Vidéothèque affichée à l’étape des coordonnées. Si le contact est demandé avant les questions, c’est la vidéo d’ouverture.
- **Consentement au recontact** [spec] (`contact.consent`) : Case de consentement facultative ou obligatoire, avec un texte modifiable.
- **Consentement Meta** [spec] (`contact.metaConsent`) : Case de consentement à la mesure des campagnes Meta (`required`, `text`). `false` la retire ; absent : inchangé.
- **Titre et intitulés des coordonnées** [spec] (`contact.heading`) : `heading` remplace le titre de l’étape des coordonnées (`null` revient au titre par défaut) ; `hideLabels` masque les intitulés au-dessus des champs. Absent : inchangé.
- **Contacts partiels** [spec] (`contact.partialCapture`) : Enregistre le contact dès ses coordonnées saisies, même s’il ne termine pas le formulaire.

### Affichage

- **Format d’affichage** [spec] (`display.mode`) : Standard (formulaire intégrable dans une page) ou formats vidéo : Intégré et Full Page. Les formats vidéo demandent au moins une vidéo de la Vidéothèque du compte avant publication. En Intégré et Full Page, une question à choix tient en 150 caractères, chaque réponse en 72, avec 10 choix au plus.
- **Taille** [spec] (`display.size`) : Petit, moyen ou grand. En modification, un `display` absent (ou un réglage absent dedans) laisse le format et la taille inchangés.
- **Design** [spec] (`design`) : Un thème de la bibliothèque design, éventuellement ajusté couleur par couleur.
- **Config générale** [spec] (`general`) : Réglages communs à toutes les étapes, actuelles et futures : `showVideoTime` (temps des vidéos), `allowFastForward` (avance rapide ; désactivée, le retour en arrière reste possible), `playbackSpeedChoice` (vitesses 1×, 1,25× et 1,5×), `videoFormat` (« portrait » ou « landscape » pour toutes les vidéos), `buttonPosition` (« floating » ou « fixed »), `confirmBeforeContinue` (confirmation avant de quitter une vidéo), `stepCounter` (« Étape X sur Y ») et `answerHints` (consignes sous les questions). Chaque réglage est facultatif : absent, il ne change pas. Fourni, il s’applique à toutes les étapes concernées et remplace les exceptions réglées étape par étape. Pour garder une exception (une seule vidéo en paysage, par exemple), laissez ce réglage tel que lire_tunnel l’a renvoyé, ou absent, et réglez la vidéo elle-même.
- **Vidéothèque** [builder] : Menu Vidéothèque du compte : chaque vidéo s’y ajoute une fois (dans l’application, ou par le connecteur avec ajouter_videos), puis se réutilise dans plusieurs tunnels. Le format désigne une vidéo par son identifiant (outil videotheque) ; une vidéo posée dans le builder hors Vidéothèque n’est pas décrite, et reste inchangée.
- **Fond des questions** [spec] (`design.questionBackground`) : `mode` « white » (blanc) ou « tinted » (blanc légèrement teinté de `color`, couleur hexadécimale). `null` revient au fond par défaut ; absent : inchangé.
- **Nom de l’entreprise** [spec] (`design.companyName`) : Nom affiché en haut de chaque étape (sauf les vidéos) et sur le récapitulatif des diagnostics. `null` le retire ; absent : inchangé.
- **Logo** [spec] (`design.logoUrl`) : Logo affiché en haut du formulaire : adresse https d’une image. `null` le retire.
- **Marque blanche** [builder] : Retrait de la mention ScaleAIsy selon le forfait.

### Intégrations

- **Notification des leads** [builder] : Chaque lead analysé est envoyé par e-mail au créateur.
- **Envoi vers un outil externe** [spec] (`tracking.resultsUrl`) : Chaque résultat est envoyé à l’adresse https indiquée (CRM, automatisation). GoHighLevel se branche aussi par connexion directe (menu Compte, « GoHighLevel par API »). Toute modification est validée par l’utilisateur dans ScaleAIsy, même sur un brouillon.
- **Pixel Meta** [spec] (`tracking.metaPixel`) : Identifiant du pixel (`pixelId`) et événements envoyés : coordonnées saisies (`contact`), réponse vocale (`voiceAnswer`), formulaire terminé (`submission`) et « QualifiedLead » pour les décisions choisies (`qualifiedLead` : « veryFavorable », « favorable », « lowFavorable », « toConfirm », « disqualified »). Toute modification est validée par l’utilisateur dans ScaleAIsy, même sur un brouillon.

### Selon le forfait

- **Templates du catalogue** [builder] : Tunnels prêts à l’emploi à copier dans le compte : templates standard au forfait 97 €, templates premium dès le forfait 297 €.
- **Auto-pilote** [builder] : Dès le forfait 297 € : ScaleAIsy teste seul des réglages de présentation d’un tunnel publié et garde ceux qui marchent (hors période d’essai). Questions, consentements, prix, liens et vidéos ne changent jamais, et un réglage modifié dans le builder reprend toujours la main.

## Catégories de tunnel

Clés à utiliser dans `pilot.category`. Un compte peut aussi avoir ses propres catégories.

- **Quiz** (`quiz`)
- **VSL** (`vsl`)
- **Quiz + VSL** (`quiz-vsl`)
- **Diagnostic** (`diagnostic`)
- **Diagnostic + VSL** (`diagnostic-vsl`)
- **Inscription** (`inscription`)

## Bibliothèque design

- **Clarté** (`design.preset = "clarte"`) : Fond blanc, texte anthracite, accent bleu. Sobre et lisible partout.
- **Nuit** (`design.preset = "nuit"`) : Fond nuit profond et accent violet lumineux, pour les tunnels premium.
- **Aurore** (`design.preset = "aurore"`) : Accent rose-orangé chaleureux sur fond crème, pour le coaching et le bien-être.
- **Forêt** (`design.preset = "foret"`) : Vert profond et tons naturels, pour inspirer confiance et sérénité.
