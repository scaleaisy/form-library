// Copie du format officiel ScaleAIsy. Ne pas modifier ici : les changements
// arrivent depuis la plateforme à chaque version.
/**
 * Catalogue public de ce qu’un formulaire ScaleAIsy sait faire.
 *
 * Deux bibliothèques distinctes :
 * - fonctionnalités : fermée, maintenue par ScaleAIsy ;
 * - design : thèmes de couleurs du builder, maintenus par ScaleAIsy.
 *
 * Recopié dans le dépôt public et servi aux agents : vocabulaire produit
 * uniquement, aucune information interne ni de sécurité.
 */

import { defineDesignPreset, type DesignPreset } from './design.ts'

export type FeatureAvailability = 'spec' | 'builder'

export type FeatureEntry = {
  id: string
  title: string
  description: string
  /** `spec` : décrivable dans le format ; `builder` : à régler ensuite dans l’interface. */
  availability: FeatureAvailability
  /** Emplacement dans le format quand la fonctionnalité y est décrivable. */
  specPath?: string
}

export type FeatureGroup = { id: string; title: string; features: FeatureEntry[] }

export const FEATURE_CATALOG: FeatureGroup[] = [
  {
    id: 'questions',
    title: 'Questions',
    features: [
      { id: 'voice-question', title: 'Question vocale', availability: 'spec', specPath: 'questions[].type = "voice"', description: 'Le prospect répond à l’oral. La réponse est transcrite puis analysée par l’IA. Trois questions vocales au plus par formulaire, de 15 à 180 secondes.' },
      { id: 'text-question', title: 'Question écrite', availability: 'spec', specPath: 'questions[].type = "text"', description: 'Réponse libre au clavier, analysable par l’IA comme une réponse vocale.' },
      { id: 'choice-question', title: 'Question à choix', availability: 'spec', specPath: 'questions[].type = "choice"', description: 'Choix unique ou multiple, de 2 à 20 réponses. Chaque réponse porte un impact sur la qualification.' },
      { id: 'scale-question', title: 'Curseur chiffré', availability: 'spec', specPath: 'questions[].type = "scale"', description: 'Le prospect choisit une valeur de 0 au maximum. Des plages consécutives donnent l’impact de chaque valeur.' },
      { id: 'question-video', title: 'Vidéo sur une question', availability: 'spec', specPath: 'questions[].video', description: 'Une vidéo de la Vidéothèque accompagne la question : { "videoId": "…", "format": "portrait" | "landscape" }. L’identifiant vient de l’outil videotheque. Le déverrouillage après un délai se règle dans le builder.' },
      { id: 'video-ab-test', title: 'Test A/B vidéo', availability: 'spec', specPath: 'questions[].video.abTestVideoId', description: 'Deux vidéos pour une même question ou étape vidéo : la moitié des prospects voit la vidéo A, l’autre la vidéo B (« abTestVideoId »), et les statistiques les comparent. Un test « vidéo contre pas de vidéo » n’existe pas.' },
    ],
  },
  {
    id: 'qualification',
    title: 'Qualification IA',
    features: [
      { id: 'form-qualification', title: 'Contexte de qualification', availability: 'spec', specPath: 'qualification', description: 'Offre, cible, engagement demandé et critères rédhibitoires : l’IA s’en sert pour classer chaque prospect en chaud, tiède, froid ou éliminé.' },
      { id: 'question-analysis', title: 'Analyse par question', availability: 'spec', specPath: 'questions[].ai', description: 'Pour chaque question vocale ou écrite : réponse idéale, peu intéressante et disqualifiante.' },
      { id: 'answer-feedback', title: 'Message après la réponse', availability: 'spec', specPath: 'questions[].feedback', description: 'Retour affiché au prospect juste après sa réponse, purement visuel (jamais utilisé pour la qualification) : `echo` (message, 600 caractères), `signature` (nom affiché au-dessus, par exemple le prénom du coach) et, pour une échelle, `tiers` : 4 paliers au plus, chacun avec `from` (valeur de départ), `title` et `text`. Sur une question à choix unique, `options[].echo` remplace le message de la question pour ce choix. `null` retire ; absent : inchangé.' },
      { id: 'answer-impact', title: 'Impact des réponses', availability: 'spec', specPath: 'questions[].options[].impact', description: 'Très positif, positif, neutre, négatif ou disqualifiant. Une réponse disqualifiante envoie vers la fin « non retenu ».' },
      { id: 'qualification-settings', title: 'Réglages de la qualification', availability: 'spec', specPath: 'qualification', description: '`desiredAction` (action attendue du prospect), `strictness` de 1 (souple) à 5 (exigeante), et `profileInterest` : pour chaque profil A à D, une qualification imposée (« interesting », « lowInterest », « notInteresting ») qui remplace le score, ou `null` pour garder le score pondéré. Les critères éliminatoires restent prioritaires.' },
      { id: 'video-weighting', title: 'Qualification par le visionnage', availability: 'spec', specPath: 'qualification.videoWeighting', description: 'Part des vidéos dans la qualification (`videoShare`, de 0 à 100 par pas de 10), VSL de référence (`referenceVideo` : clé d’une étape vidéo, d’une question avec vidéo ou « contact ») et sa part parmi les vidéos (`referenceShare`), seuils de visionnage (`referenceThresholds`, `otherVideosThresholds` : `favorable` et `veryFavorable` en %), étapes bonus (`bonusSteps`, `bonusAfterReference`, `bonusMultiplier` 1.5, 2 ou 3) : non atteintes, elles ne pénalisent jamais ; atteintes, elles comptent davantage. Chaque champ absent reste inchangé.' },
      { id: 'profiles', title: 'Profils A à D', availability: 'spec', specPath: 'profiles', description: 'Chaque réponse d’une question à choix ou à échelle peut donner des points à un profil (`options[].profile` ou `ranges[].profile`) : 1 point par défaut, ou `profileWeight` de 1 à 10. Le profil qui a le plus de points gagne ; une question « pivot » à 10 points décide, les autres à 1 départagent ; `tieBreakOrder` départage les égalités. Chaque profil décrit (`profiles.A` à `profiles.D`) a sa fin : `destination` « screen » (titre, texte, vidéo, `button` et `secondaryButton`, chacun vers un lien `url` ou WhatsApp `whatsapp` avec `phone` ou `group` et `message` ; `secondaryButton` : `null` le retire, absent laisse inchangé), « redirect » (`redirectUrl`) ou « calendar » (`calendarUrl`, `video` avant l’agenda et `calendarButton`), ou « continue » : l’écran du résultat (titre, texte, `video`, `continueButton` avec `label`, `alwaysVisible` et `position` « fixed » ou « floating », par défaut fixe en portrait et flottant en paysage) s’affiche à l’étape `steps[].type = "result"`, puis le parcours continue vers les étapes placées après elle (vidéo avant de réserver, agenda, vidéo de confirmation…), communes à tous les profils. Un prospect non retenu voit toujours la fin « non retenu ».' },
    ],
  },
  {
    id: 'sales',
    title: 'Vente',
    features: [
      { id: 'sales-preparation', title: 'Préparation commerciale', availability: 'spec', specPath: 'sales', description: 'Privée, pour l’équipe, sans effet sur la qualification : `priorities` (priorités temporaires : campagne, offre, contrainte du moment), `arguments` (liste complète des arguments de l’équipe, `label` et `detail` : quand et comment l’utiliser) et `dealValue` (valeur moyenne d’une vente en euros, `null` pour la retirer). L’IA s’en sert pour conseiller la prochaine action au setter ou au closer.' },
    ],
  },
  {
    id: 'journey',
    title: 'Parcours',
    features: [
      { id: 'goal', title: 'Objectif du tunnel', availability: 'spec', specPath: 'goal', description: 'optin : prise de contact, sans agenda ; beforeCalendar (par défaut) : qualifier avant de proposer un rendez-vous ; afterCalendar : après la réservation, recueillir du contexte pour préparer le rendez-vous ; reactivation : relancer d’anciens contacts et faire remonter ceux à rappeler en priorité.' },
      { id: 'intro', title: 'Écran d’accueil', availability: 'spec', specPath: 'intro', description: 'Titre et sous-titre affichés avant la première étape. En modification : absent laisse l’accueil inchangé, `null` le retire.' },
      { id: 'contact-position', title: 'Position du contact', availability: 'spec', specPath: 'contact.position', description: 'Coordonnées demandées avant ou après les questions, ou après un résultat. Jamais après une question vocale ni après un agenda : avec une question vocale, utilisez « beforeQuestions » ; placez un agenda (`steps[].type = "calendar"`) après les coordonnées.' },
      { id: 'conditional-routing', title: 'Logique conditionnelle', availability: 'spec', specPath: 'questions[].routes', description: 'Selon le choix, le prospect passe à une question plus loin ou termine les questions. Une destination par défaut est obligatoire.' },
      { id: 'conditional-question', title: 'Question conditionnelle', availability: 'spec', specPath: 'questions[].showIf', description: 'La question s’affiche seulement si une question à choix ou à échelle placée avant a reçu l’une des réponses indiquées (clés de choix ou de plages). Sinon, elle est sautée : jamais obligatoire, hors analyse IA. Exemple : { "question": "budget", "answers": ["pas-d-investissement"] }.' },
      { id: 'endings', title: 'Fins retenu / non retenu', availability: 'spec', specPath: 'endings', description: 'Deux écrans de fin distincts, avec titre, texte (aussi utilisé comme message de confirmation), bouton, second bouton (`secondaryButton`) et vidéo (`video`). Un bouton mène à un lien (`url`) ou à WhatsApp (`whatsapp` : `phone` au format international ou `group` en lien https://chat.whatsapp.com/…, et `message` prérempli avec les variables {prenom}, {email}, {telephone}, {source}, {formulaire}). `redirectUrl` envoie sur une page au lieu de l’écran de fin. Pour `secondaryButton` et `redirectUrl` : `null` retire, absent laisse inchangé.' },
      { id: 'shared-calendar', title: 'Agenda proposé aux non retenus', availability: 'spec', specPath: 'endings.disqualified.useQualifiedCalendar', description: 'Les prospects non retenus accèdent aussi à l’agenda de fin des retenus (`endings.qualified.calendarUrl` requis).' },
      { id: 'calendar', title: 'Agenda en fin de parcours', availability: 'spec', specPath: 'endings.qualified.calendarUrl', description: 'Les prospects retenus accèdent à votre agenda externe. `calendarVideo` ajoute une vidéo juste avant l’agenda, et `calendarButton` règle son bouton : visible dès le début avec { "alwaysVisible": true, "fromPercent": 0 }. L’agenda de fin garde sa propre confirmation : pour une étape après la réservation, utilisez une étape agenda dans le parcours.' },
      { id: 'video-steps', title: 'Étapes vidéo', availability: 'spec', specPath: 'steps[].type = "video"', description: 'Vidéos de la Vidéothèque intercalées dans le parcours. `after` place l’étape juste après « start » (début), « contact », une question ou une étape décrite plus haut dans la liste. Bouton : `label`, `position` « floating » ou « fixed », et `delaySeconds` (absent = visible dès le début). `autoContinue` enchaîne sans bouton. Une route peut mener à une étape placée plus loin ; « end » mène à la première étape après les questions. `pausePopup` affiche une fenêtre quand le prospect met la vidéo en pause (voir « Pop-up à la pause »).' },
      { id: 'pause-popup', title: 'Pop-up à la pause', availability: 'spec', specPath: 'steps[].pausePopup', description: 'Sur une étape vidéo : fenêtre affichée quand le prospect met la vidéo en pause, après `fromPercent` % de la vidéo (20 par défaut), avec `title`, `message` et un bouton `label`. `action` : « link » (`url` https), « whatsapp » (`whatsapp.phone` au format international, `whatsapp.message` facultatif) ou « nextStep » (passe à l’étape suivante ; `allowEarly` permet de passer avant l’apparition du bouton de la vidéo). `null` la désactive ; absent : inchangée.' },
      { id: 'result-step', title: 'Écran du résultat dans le parcours', availability: 'spec', specPath: 'steps[].type = "result"', description: 'Place l’écran du résultat de chaque profil en destination « continue » (une seule étape `result`, après les questions qui attribuent un profil). Exemple : coordonnées → vidéo « avant le résultat » → `result` → vidéo « avant de réserver » → agenda (`calendar`) → vidéo de confirmation.' },
      { id: 'calendar-step', title: 'Agenda dans le parcours', availability: 'spec', specPath: 'steps[].type = "calendar"', description: 'Votre agenda externe en étape du parcours : le formulaire reprend après la réservation, par exemple avec une étape vidéo de confirmation placée juste après. Un agenda ajouté dans le builder est relu par lire_tunnel avec sa clé (sans `calendarUrl` s’il est à compléter) : renvoyez la même clé avec `calendarUrl` pour le remplir, sans créer de doublon. `calendarUrl` est la page de réservation affichée dans le tunnel. Pour que le parcours reprenne, l’utilisateur colle dans la redirection après réservation de son calendrier un autre lien : `liens_apres_reservation[].lien_a_coller` de lire_tunnel (lien de la page de son site si le tunnel y est intégré, sinon lien direct). Ne le mettez jamais dans `calendarUrl`.' },
      { id: 'scaleaisy-calendar', title: 'Agenda ScaleAIsy (RDV créé dans GoHighLevel ou Calendly)', availability: 'spec', specPath: 'steps[].scaleaisy', description: 'Sur une étape agenda (`steps[].type = "calendar"`), `scaleaisy: { "provider": "ghl" | "calendly", "calendarId": "<id>", "style": "grid" | "questions" }` remplace la page de réservation externe : le prospect choisit son créneau dans le tunnel (jusqu’à 4 mois plus loin) et le RDV est créé par API dans le calendrier GoHighLevel ou le type d’événement Calendly (round robin, rappels et workflows du client). `provider` absent = GoHighLevel. `style` « questions » demande jour par jour en commençant par le plus proche (« Êtes-vous disponible aujourd’hui ? » puis ses horaires, sinon « Et demain ? »), puis ouvre la grille complète après 3 jours refusés. GoHighLevel exige la connexion API avec le droit calendars/events.write ; Calendly se connecte par un bouton dans Compte (identifiants : outil agendas_ghl). Étape placée après les coordonnées (avec l’e-mail pour Calendly). Pas de `calendarUrl` ni de lien après réservation. Un seul RDV actif par contact : reprendre un créneau déplace le RDV. `null` revient à l’agenda par lien ; absent ne change rien.' },
      { id: 'diagnostic', title: 'Diagnostic chiffré', availability: 'spec', specPath: 'steps[].type = "diagnostic"', description: 'Un pilier (4 au plus) qui calcule un indicateur à partir de 3 à 5 questions à réponse unique placées avant lui (`questions`, clés de questions, une question par diagnostic au plus) et affiche le résultat en rouge, orange ou vert. `label` (nom du pilier), `metricLabel` (indicateur), `unit`, `metric` : « percent » (moyenne en %, ou position sur l’échelle), « score » ou « ratio » (`numerator` ÷ `denominator`, deux questions du diagnostic aux réponses chiffrées) ; `better` « higher » ou « lower » ; `thresholds` `orange` et `green` (0 à 100) ; `targetHint` (objectif affiché) ; `bands.red|orange|green` avec `status`, `improvement` et `action` (absents : inchangés). Chaque réponse peut fixer sa couleur et sa valeur : `options[].diagnostic` (`band`, `value`, `valueMax`) et `ranges[].diagnosticBand` (`null` retire, absent laisse inchangé). Placez le diagnostic après ses questions. Un diagnostic incomplet réglé dans le builder reste tel quel.' },
      { id: 'diagnostic-recap', title: 'Récapitulatif des diagnostics', availability: 'spec', specPath: 'steps[].type = "diagnosticRecap"', description: 'Écran qui reprend tous les piliers, placé après le dernier diagnostic (un seul) : `headline`, `subheadline` et `buttonLabel` (texte du bouton qui passe à l’étape suivante ; `null` : texte par défaut). `contact.diagnosticTeaser` affiche au-dessus des coordonnées un aperçu du récapitulatif à recevoir (`label`) ; `false` le masque.' },
      { id: 'adaptive-vsl', title: 'VSL adaptative', availability: 'builder', description: 'Format de tunnel à part : une vidéo de vente découpée en chapitres, jouée dans l’ordre qui correspond aux réponses du prospect.' },
      { id: 'classic-vsl', title: 'VSL classique', availability: 'spec', specPath: 'qualification.videoWeighting.referenceVideo', description: 'Une vidéo de vente principale dans un tunnel Intégré ou Full Page (`display.mode` : « immersive » ou « fullPage ») : posez-la en étape vidéo (`steps`, vidéo .mp4 de la Vidéothèque) puis désignez-la comme VSL de référence avec `qualification.videoWeighting.referenceVideo` (clé de l’étape, d’une question avec vidéo ou « contact »). Le visionnage de la VSL compte alors dans la qualification.' },
      { id: 'dynamic-vsl', title: 'VSL dynamique', availability: 'spec', specPath: 'questions[].vsl', description: 'Option d’une VSL classique, à ne pas confondre avec la VSL adaptative : une question apparaît pendant la VSL de référence, à `vsl.atSeconds` secondes. 10 questions au plus, espacées d’au moins 15 secondes, format Intégré ou Full Page. Une question obligatoire met la vidéo en pause ; une question facultative propose un bouton (`vsl.buttonLabel`, 30 caractères, texte par défaut sinon) et une nouvelle question la remplace si elle reste sans réponse. Les questions reliées se placent juste après leur vidéo dans le parcours. Une question d’un diagnostic ne peut pas être placée dans la VSL. `null` retire la question de la vidéo ; absent : inchangée.' },
      { id: 'tunnel-identity', title: 'Rôle, catégorie et stratégie', availability: 'spec', specPath: 'pilot', description: 'Nom structuré affiché par ScaleAIsy : rôle · catégorie · stratégie · nom libre (`name`). Rôle (`pilot.role`) : principal, secondaire ou test. Catégorie (`pilot.category`) : la clé d’une catégorie ci-dessous, ou d’une catégorie propre au compte (sa clé est donnée par lire_tunnel, ou listée si la clé envoyée n’existe pas). Stratégie (`pilot.strategy`) : acquisition (nouveaux contacts), ventes (agenda et appel de vente) ou analyse. Un champ absent ne change rien ; `null` retire le rôle ou la stratégie. Un tunnel sans catégorie reste « À classer », et la catégorie est demandée pour lancer le Scaling. Ce sont les mêmes réglages que le bouton Pilotage.' },
      { id: 'tunnel-pilot', title: 'Pilotage du tunnel', availability: 'builder', description: 'Bouton Pilotage de la carte du tunnel : nom structuré, objectif, réglages d’acquisition et parcours Scaling en cinq étapes. Les réglages d’acquisition (part Ads, budget, coût par visiteur, prix cible par rendez-vous, objectif) se règlent aussi par l’outil regler_tunnel, après validation de l’utilisateur ; le Scaling se fait uniquement dans ScaleAIsy.' },
      { id: 'pipeline-routing', title: 'Destination dans le Pipeline', availability: 'builder', description: 'Pour chaque résultat de qualification, le pipeline et l’étape où arrive le contact. Hors du formulaire : outil regler_tunnel (« pipeline »), toujours après validation de l’utilisateur. L’adresse personnalisée d’un tunnel (compte avec domaine) se règle de la même façon (« adresse »).' },
    ],
  },
  {
    id: 'contact',
    title: 'Contact et conformité',
    features: [
      { id: 'contact-fields', title: 'Champs de contact', availability: 'spec', specPath: 'contact', description: 'Prénom, e-mail et téléphone, avec nom et indicatif pays en option.' },
      { id: 'contact-video', title: 'Vidéo des coordonnées', availability: 'spec', specPath: 'contact.video', description: 'Une vidéo de la Vidéothèque affichée à l’étape des coordonnées. Si le contact est demandé avant les questions, c’est la vidéo d’ouverture.' },
      { id: 'consent', title: 'Consentement au recontact', availability: 'spec', specPath: 'contact.consent', description: 'Case de consentement facultative ou obligatoire, avec un texte modifiable.' },
      { id: 'meta-consent', title: 'Consentement Meta', availability: 'spec', specPath: 'contact.metaConsent', description: 'Case de consentement à la mesure des campagnes Meta (`required`, `text`). `false` la retire ; absent : inchangé.' },
      { id: 'contact-heading', title: 'Titre et intitulés des coordonnées', availability: 'spec', specPath: 'contact.heading', description: '`heading` remplace le titre de l’étape des coordonnées (`null` revient au titre par défaut) ; `hideLabels` masque les intitulés au-dessus des champs. Absent : inchangé.' },
      { id: 'partial-capture', title: 'Contacts partiels', availability: 'spec', specPath: 'contact.partialCapture', description: 'Enregistre le contact dès ses coordonnées saisies, même s’il ne termine pas le formulaire.' },
    ],
  },
  {
    id: 'display',
    title: 'Affichage',
    features: [
      { id: 'display-mode', title: 'Format d’affichage', availability: 'spec', specPath: 'display.mode', description: 'Standard (formulaire intégrable dans une page) ou formats vidéo : Intégré et Full Page. Les formats vidéo demandent au moins une vidéo de la Vidéothèque du compte avant publication. En Intégré et Full Page, une question à choix tient en 150 caractères, chaque réponse en 72, avec 10 choix au plus.' },
      { id: 'display-size', title: 'Taille', availability: 'spec', specPath: 'display.size', description: 'Petit, moyen ou grand. En modification, un `display` absent (ou un réglage absent dedans) laisse le format et la taille inchangés.' },
      { id: 'design', title: 'Design', availability: 'spec', specPath: 'design', description: 'Un thème de la bibliothèque design, éventuellement ajusté couleur par couleur.' },
      { id: 'general-settings', title: 'Config générale', availability: 'spec', specPath: 'general', description: 'Réglages communs à toutes les étapes, actuelles et futures : `showVideoTime` (temps des vidéos), `allowFastForward` (avance rapide ; désactivée, le retour en arrière reste possible), `playbackSpeedChoice` (vitesses 1×, 1,25× et 1,5×), `videoFormat` (« portrait » ou « landscape » pour toutes les vidéos), `buttonPosition` (« floating » ou « fixed »), `confirmBeforeContinue` (confirmation avant de quitter une vidéo), `stepCounter` (« Étape X sur Y ») et `answerHints` (consignes sous les questions). Chaque réglage est facultatif : absent, il ne change pas. Fourni, il s’applique à toutes les étapes concernées et remplace les exceptions réglées étape par étape. Pour garder une exception (une seule vidéo en paysage, par exemple), laissez ce réglage tel que lire_tunnel l’a renvoyé, ou absent, et réglez la vidéo elle-même.' },
      { id: 'video-library', title: 'Vidéothèque', availability: 'builder', description: 'Menu Vidéothèque du compte : chaque vidéo s’y ajoute une fois (dans l’application, ou par le connecteur avec ajouter_videos), puis se réutilise dans plusieurs tunnels. Le format désigne une vidéo par son identifiant (outil videotheque) ; une vidéo posée dans le builder hors Vidéothèque n’est pas décrite, et reste inchangée.' },
      { id: 'question-background', title: 'Fond des questions', availability: 'spec', specPath: 'design.questionBackground', description: '`mode` « white » (blanc) ou « tinted » (blanc légèrement teinté de `color`, couleur hexadécimale). `null` revient au fond par défaut ; absent : inchangé.' },
      { id: 'company-name', title: 'Nom de l’entreprise', availability: 'spec', specPath: 'design.companyName', description: 'Nom affiché en haut de chaque étape (sauf les vidéos) et sur le récapitulatif des diagnostics. `null` le retire ; absent : inchangé.' },
      { id: 'logo', title: 'Logo', availability: 'spec', specPath: 'design.logoUrl', description: 'Logo affiché en haut du formulaire : adresse https d’une image. `null` le retire.' },
      { id: 'branding', title: 'Marque blanche', availability: 'builder', description: 'Retrait de la mention ScaleAIsy selon le forfait.' },
    ],
  },
  {
    id: 'integrations',
    title: 'Intégrations',
    features: [
      { id: 'notifications', title: 'Notification des leads', availability: 'builder', description: 'Chaque lead analysé est envoyé par e-mail au créateur.' },
      { id: 'crm-export', title: 'Envoi vers un outil externe', availability: 'spec', specPath: 'tracking.resultsUrl', description: 'Chaque résultat est envoyé à l’adresse https indiquée (CRM, automatisation). GoHighLevel se branche aussi par connexion directe (menu Compte, « GoHighLevel par API »). Toute modification est validée par l’utilisateur dans ScaleAIsy, même sur un brouillon.' },
      { id: 'ads-tracking', title: 'Pixel Meta', availability: 'spec', specPath: 'tracking.metaPixel', description: 'Identifiant du pixel (`pixelId`) et événements envoyés : coordonnées saisies (`contact`), réponse vocale (`voiceAnswer`), formulaire terminé (`submission`) et « QualifiedLead » pour les décisions choisies (`qualifiedLead` : « veryFavorable », « favorable », « lowFavorable », « toConfirm », « disqualified »). Toute modification est validée par l’utilisateur dans ScaleAIsy, même sur un brouillon.' },
    ],
  },
  {
    id: 'plans',
    title: 'Selon le forfait',
    features: [
      { id: 'templates', title: 'Templates du catalogue', availability: 'builder', description: 'Tunnels prêts à l’emploi à copier dans le compte : templates standard au forfait 97 €, templates premium dès le forfait 297 €.' },
      { id: 'autopilot', title: 'Auto-pilote', availability: 'builder', description: 'Dès le forfait 297 € : ScaleAIsy teste seul des réglages de présentation d’un tunnel publié et garde ceux qui marchent (hors période d’essai). Questions, consentements, prix, liens et vidéos ne changent jamais, et un réglage modifié dans le builder reprend toujours la main.' },
    ],
  },
]

/** Clé stable d’une catégorie de tunnel, tirée de son nom : « Quiz + VSL » → « quiz-vsl ». */
export function tunnelCategoryKey(label: string) {
  return label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '')
}

/** Catégories ScaleAIsy proposées à tous les comptes (`pilot.category`). */
export const TUNNEL_CATEGORY_LIBRARY: ReadonlyArray<{ key: string; label: string }> = [
  'Quiz', 'VSL', 'Quiz + VSL', 'Diagnostic', 'Diagnostic + VSL', 'Inscription',
].map(label => ({ key: tunnelCategoryKey(label), label }))

/** Bibliothèque design : thèmes de couleurs du builder. */
export const DESIGN_LIBRARY: DesignPreset[] = [
  defineDesignPreset({
    id: 'clarte',
    title: 'Clarté',
    description: 'Fond blanc, texte anthracite, accent bleu. Sobre et lisible partout.',
    settings: { primaryColor: '#2563EB', backgroundColor: '#FFFFFF', textColor: '#1F2937', fieldTextColor: '#111827', buttonTextColor: '#FFFFFF', darkMode: false },
  }),
  defineDesignPreset({
    id: 'nuit',
    title: 'Nuit',
    description: 'Fond nuit profond et accent violet lumineux, pour les tunnels premium.',
    settings: { primaryColor: '#7C3AED', backgroundColor: '#0F172A', textColor: '#F8FAFC', fieldTextColor: '#F8FAFC', buttonTextColor: '#FFFFFF', darkMode: true },
  }),
  defineDesignPreset({
    id: 'aurore',
    title: 'Aurore',
    description: 'Accent rose-orangé chaleureux sur fond crème, pour le coaching et le bien-être.',
    settings: { primaryColor: '#C2410C', backgroundColor: '#FFF8F1', textColor: '#3B2418', fieldTextColor: '#2B1A10', buttonTextColor: '#FFFFFF', darkMode: false },
  }),
  defineDesignPreset({
    id: 'foret',
    title: 'Forêt',
    description: 'Vert profond et tons naturels, pour inspirer confiance et sérénité.',
    settings: { primaryColor: '#15803D', backgroundColor: '#F6FBF7', textColor: '#14281D', fieldTextColor: '#0F1F16', buttonTextColor: '#FFFFFF', darkMode: false },
  }),
]

export function findDesignPreset(id: string | undefined) {
  return id ? DESIGN_LIBRARY.find(preset => preset.id === id) ?? null : null
}

/** Version Markdown du catalogue, servie aux agents et publiée dans le dépôt public. */
export function renderCatalogMarkdown() {
  const lines = ['# Catalogue ScaleAIsy', '', '## Bibliothèque fonctionnalités', '']
  lines.push('`spec` : décrivable dans le format. `builder` : à régler ensuite dans l’interface ScaleAIsy.', '')
  for (const group of FEATURE_CATALOG) {
    lines.push(`### ${group.title}`, '')
    for (const feature of group.features) {
      const where = feature.specPath ? ` (\`${feature.specPath}\`)` : ''
      lines.push(`- **${feature.title}** [${feature.availability}]${where} : ${feature.description}`)
    }
    lines.push('')
  }
  lines.push('## Catégories de tunnel', '')
  lines.push('Clés à utiliser dans `pilot.category`. Un compte peut aussi avoir ses propres catégories.', '')
  for (const category of TUNNEL_CATEGORY_LIBRARY) lines.push(`- **${category.label}** (\`${category.key}\`)`)
  lines.push('')
  lines.push('## Bibliothèque design', '')
  for (const preset of DESIGN_LIBRARY) {
    lines.push(`- **${preset.title}** (\`design.preset = "${preset.id}"\`) : ${preset.description}`)
  }
  return `${lines.join('\n')}\n`
}
