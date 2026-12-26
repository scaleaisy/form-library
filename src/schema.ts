// Copie du format officiel ScaleAIsy. Ne pas modifier ici : les changements
// arrivent depuis la plateforme à chaque version.
import { z } from 'zod'
import { findDesignPreset } from './catalog.ts'
import { designReadabilityIssues, withPaletteOverrides } from './design.ts'

/**
 * Format public de description d’un formulaire ScaleAIsy (version 1).
 *
 * Ce fichier est recopié tel quel dans le dépôt public destiné aux agents IA.
 * Il ne doit dépendre que de `zod` et n’employer que le vocabulaire produit :
 * aucun détail d’implémentation de la plateforme.
 */

export const FORM_SPEC_VERSION = 1 as const

export const FORM_SPEC_LANGUAGES = ['fr', 'en', 'es', 'de'] as const
export const FORM_SPEC_DISPLAY_MODES = ['classic', 'immersive', 'fullPage'] as const
export const FORM_SPEC_DISPLAY_SIZES = ['small', 'medium', 'large'] as const
export const FORM_SPEC_QUESTION_TYPES = ['voice', 'text', 'choice', 'scale'] as const
export const FORM_SPEC_ANSWER_IMPACTS = ['veryPositive', 'positive', 'neutral', 'negative', 'disqualifying'] as const
export const FORM_SPEC_GOALS = ['optin', 'beforeCalendar', 'afterCalendar', 'reactivation'] as const
export const FORM_SPEC_END_TARGET = 'end' as const
/** Rôle du tunnel dans le compte : Principal, Secondaire ou Test. */
export const FORM_SPEC_TUNNEL_ROLES = ['principal', 'secondaire', 'test'] as const
/** Stratégie du tunnel : Acquisition, Ventes ou Analyse. */
export const FORM_SPEC_TUNNEL_STRATEGIES = ['acquisition', 'ventes', 'analyse'] as const
/** Profils de fin, reliés aux réponses des questions à choix ou à échelle. */
export const FORM_SPEC_PROFILES = ['A', 'B', 'C', 'D'] as const
/** screen, redirect, calendar : fin du parcours. continue : écran du résultat (étape « result »), puis le parcours continue. */
export const FORM_SPEC_PROFILE_DESTINATIONS = ['screen', 'redirect', 'calendar', 'continue'] as const
export const FORM_SPEC_VIDEO_FORMATS = ['portrait', 'landscape'] as const
/** Qualification imposée par un profil : intéressant, à nourrir, pas intéressant. */
export const FORM_SPEC_INTEREST_LEVELS = ['interesting', 'lowInterest', 'notInteresting'] as const
/** Repères de placement d’une étape (`steps[].after`), en plus des clés de questions et d’étapes. */
export const FORM_SPEC_STEP_START = 'start' as const
export const FORM_SPEC_STEP_CONTACT = 'contact' as const
const RESERVED_STEP_KEYS = new Set(['start', 'contact', 'end', 'intro', 'completion'])

/** Règles produit visibles dans le builder : elles conditionnent la validité d’un formulaire. */
export const FORM_SPEC_RULES = {
  maxQuestions: 30,
  maxVoiceQuestions: 3,
  minVoiceDurationSeconds: 15,
  maxVoiceDurationSeconds: 180,
  maxChoiceOptions: 20,
  maxScaleMaximum: 99_000_000,
  maxSteps: 20,
  maxCtaDelaySeconds: 7_200,
  /** VSL dynamique : questions affichées pendant la VSL de référence. */
  maxVslQuestions: 10,
  minVslQuestionGapSeconds: 15,
  maxVslSeconds: 86_400,
  /** Formats Intégré et Full Page : question à choix et réponses affichées sur la vidéo. */
  videoChoiceQuestionLength: 150,
  videoChoiceOptionLength: 72,
  videoChoiceOptions: 10,
} as const

const KEY_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const key = (label: string) => z.string().regex(KEY_PATTERN, `${label} : utilisez 1 à 40 caractères parmi a-z, 0-9 et « - ».`)
/** Balise HTML (« <b> », « </p> », « <img … », « <!-- ») : les textes s'affichent toujours tels quels, jamais en HTML. « < 5 » reste permis. */
const MARKUP = /<\s*\/?\s*[a-zA-Z!?][^>]*>?/
const NO_MARKUP = 'Écrivez du texte simple, sans balise HTML (« < » suivi d’une lettre).'
const plain = (value: string) => !MARKUP.test(value)
const text = (max: number) => z.string().trim().min(1, 'Ce texte ne peut pas être vide.').max(max, `Ce texte dépasse ${max} caractères.`).refine(plain, NO_MARKUP)
const optionalText = (max: number) => z.string().trim().max(max, `Ce texte dépasse ${max} caractères.`).refine(plain, NO_MARKUP).optional()
const color = z.string().regex(HEX_COLOR, 'Utilisez une couleur hexadécimale à 6 chiffres, par exemple #1A2B3C.')
const httpsUrl = z.string().max(2_000).refine(value => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}, 'Utilisez une adresse https:// complète.')

/** Vidéo de la Vidéothèque du compte, désignée par son identifiant (outil videotheque). */
const videoId = z.string().regex(UUID, 'Utilisez l’identifiant d’une vidéo de la Vidéothèque du compte, donné par l’outil videotheque.')
const videoFormat = z.enum(FORM_SPEC_VIDEO_FORMATS).optional()
const video = z.strictObject({
  videoId,
  /** portrait (9:16, par défaut) ou landscape (16:9). Absent : format actuel conservé. */
  format: videoFormat,
})
/** Vidéo avec test A/B facultatif : la moitié des prospects voit la vidéo B. */
const abVideo = z.strictObject({
  videoId,
  format: videoFormat,
  abTestVideoId: videoId.optional(),
})
/** Vidéo d’un écran de fin : le format suit l’écran. */
const endVideo = z.strictObject({ videoId })

/** Bouton qui ouvre l’agenda sous la vidéo d’avant agenda. Visible dès le début : alwaysVisible true et fromPercent 0. */
const calendarButton = z.strictObject({
  label: text(60).optional(),
  /** Bouton flottant affiché pendant la vidéo (sinon l’agenda vient après la vidéo). */
  alwaysVisible: z.boolean().default(false),
  /** Progression de la vidéo (en %) à partir de laquelle le bouton flottant apparaît. */
  fromPercent: z.number().int().min(0).max(90).default(20),
})

const profile = z.enum(FORM_SPEC_PROFILES)
const profileWeight = z.number().int().min(1, 'Le poids d’un profil va de 1 à 10.').max(10, 'Le poids d’un profil va de 1 à 10.')

/** Couleurs d’un diagnostic : rouge (à rattraper), orange (à consolider), vert (solide). */
export const FORM_SPEC_DIAGNOSTIC_BANDS = ['red', 'orange', 'green'] as const
const diagnosticBand = z.enum(FORM_SPEC_DIAGNOSTIC_BANDS)
const diagnosticNumber = z.number().finite().min(-1_000_000_000).max(1_000_000_000)
const diagnosticAnswer = z.strictObject({
  band: diagnosticBand.optional(),
  /** Valeur chiffrée de la réponse (ou bas de la fourchette). */
  value: diagnosticNumber.optional(),
  /** Haut de la fourchette (avec `value`). */
  valueMax: diagnosticNumber.optional(),
}).refine(value => value.band !== undefined || value.value !== undefined, 'Indiquez « band », « value » ou les deux.')
  .refine(value => value.valueMax === undefined || (value.value !== undefined && value.valueMax >= value.value), '« valueMax » demande « value » et doit être au moins égal.')

const choiceOption = z.strictObject({
  key: key('La clé du choix'),
  label: text(500),
  impact: z.enum(FORM_SPEC_ANSWER_IMPACTS).default('neutral'),
  /** Profil auquel cette réponse donne des points. */
  profile: profile.optional(),
  /** Points donnés au profil (1 à 10, 1 par défaut). Un poids fort fait décider la question ; les autres départagent. */
  profileWeight: profileWeight.optional(),
  /** Message affiché juste après ce choix (choix unique), à la place de celui de la question. `null` le retire ; absent : inchangé. */
  echo: optionalText(600).nullable(),
  /** Diagnostic : couleur donnée par ce choix et/ou valeur chiffrée (calcul d’un ratio). `null` le retire ; absent : inchangé. */
  diagnostic: diagnosticAnswer.nullable().optional(),
})

const scaleRange = z.strictObject({
  key: key('La clé de la plage'),
  label: text(500),
  from: z.number().int().min(0),
  to: z.number().int().min(0),
  impact: z.enum(FORM_SPEC_ANSWER_IMPACTS).default('neutral'),
  profile: profile.optional(),
  profileWeight: profileWeight.optional(),
  /** Diagnostic : couleur imposée par cette plage. `null` la retire ; absent : inchangé. */
  diagnosticBand: diagnosticBand.nullable().optional(),
})

const aiAnalysis = z.strictObject({
  idealAnswer: optionalText(4_000),
  lowInterestAnswer: optionalText(4_000),
  disqualifyingAnswer: optionalText(4_000),
  /** La réponse peut envoyer le prospect vers la fin « non retenu ». */
  eliminatory: z.boolean().default(false),
})

/** Question conditionnelle : affichée seulement si une question à choix ou à échelle placée avant a reçu l’une de ces réponses. */
const showIf = z.strictObject({
  /** Clé de la question source (à choix ou à échelle, placée avant). */
  question: z.string(),
  /** Clés des choix, ou des plages d’une échelle, qui affichent la question. */
  answers: z.array(z.string()).min(1, 'Indiquez au moins une réponse qui affiche la question.').max(20),
}).optional()

/** Palier d’une échelle : texte affiché à partir de la valeur `from`, jusqu’au palier suivant. */
const scaleTier = z.strictObject({
  from: z.number().int().min(0),
  title: optionalText(60),
  text: optionalText(320),
}).refine(tier => Boolean(tier.title || tier.text), 'Un palier demande un titre ou un texte.')

/** Retour affiché au prospect juste après sa réponse. Purement visuel : jamais utilisé pour la qualification. */
const answerFeedback = z.strictObject({
  /** Message affiché après la réponse. */
  echo: optionalText(600),
  /** Nom affiché au-dessus du message (prénom du coach, par exemple). */
  signature: optionalText(40),
  /** Paliers d’une question à échelle (4 au plus). */
  tiers: z.array(scaleTier).max(4, 'Une échelle accepte 4 paliers au plus.').optional(),
})

/** VSL dynamique : moment où la question s’affiche dans la VSL de référence. */
const inlineVsl = z.strictObject({
  /** Instant d’apparition dans la vidéo, en secondes. */
  atSeconds: z.number().int().min(0).max(FORM_SPEC_RULES.maxVslSeconds),
  /** Question facultative : texte du bouton qui met la vidéo en pause pour l’afficher. */
  buttonLabel: optionalText(30),
})

const questionBase = {
  key: key('La clé de la question'),
  text: text(3_000),
  help: optionalText(1_200),
  required: z.boolean().default(true),
  /** Sinon, la question est sautée (jamais obligatoire, hors analyse IA). */
  showIf,
  /** Vidéo affichée avec la question. */
  video: abVideo.optional(),
  /** Retour après la réponse. `null` le retire ; absent : inchangé. */
  feedback: answerFeedback.nullable().optional(),
  /**
   * VSL dynamique : la question apparaît à cet instant de la VSL de référence
   * (`qualification.videoWeighting.referenceVideo`), en format Intégré ou Full Page.
   * `null` la retire de la vidéo ; absent : inchangé.
   */
  vsl: inlineVsl.nullable().optional(),
}

const voiceQuestion = z.strictObject({
  ...questionBase,
  type: z.literal('voice'),
  maxDurationSeconds: z.number().int()
    .min(FORM_SPEC_RULES.minVoiceDurationSeconds)
    .max(FORM_SPEC_RULES.maxVoiceDurationSeconds)
    .default(60),
  ai: aiAnalysis.optional(),
})

const textQuestion = z.strictObject({
  ...questionBase,
  type: z.literal('text'),
  ai: aiAnalysis.optional(),
})

const routes = z.record(z.string(), z.string()).optional()

const choiceQuestion = z.strictObject({
  ...questionBase,
  type: z.literal('choice'),
  multiple: z.boolean().default(false),
  options: z.array(choiceOption).min(2, 'Une question à choix demande au moins 2 choix.').max(FORM_SPEC_RULES.maxChoiceOptions),
  /** Choix → clé de la question suivante, ou « end » pour terminer les questions. */
  routes,
  /** Destination des choix sans route. Obligatoire dès qu’une route existe. */
  defaultNext: z.string().optional(),
})

const scaleQuestion = z.strictObject({
  ...questionBase,
  type: z.literal('scale'),
  maximum: z.number().int().min(1).max(FORM_SPEC_RULES.maxScaleMaximum),
  ranges: z.array(scaleRange).min(1).max(FORM_SPEC_RULES.maxChoiceOptions),
})

const question = z.discriminatedUnion('type', [voiceQuestion, textQuestion, choiceQuestion, scaleQuestion])

const consent = z.strictObject({
  required: z.boolean().default(false),
  text: optionalText(500),
})


/** Numéro international (8 à 15 chiffres, « + », espaces et tirets permis) ou lien d’invitation à un groupe. */
const whatsapp = z.strictObject({
  phone: z.string().regex(/^\+?[0-9][0-9 ().-]{6,22}$/, 'Indiquez un numéro international, par exemple +33612345678.').optional(),
  group: httpsUrl.refine(value => new URL(value).hostname.toLowerCase() === 'chat.whatsapp.com', 'Utilisez un lien d’invitation https://chat.whatsapp.com/….').optional(),
  /** Message prérempli. Variables : {prenom}, {email}, {telephone}, {source}, {formulaire}. */
  message: optionalText(1_200),
}).refine(value => Boolean(value.phone) !== Boolean(value.group), 'Indiquez soit « phone », soit « group ».')

/** Bouton d’un écran de fin : un lien (`url`) ou une conversation WhatsApp (`whatsapp`). */
const endingButton = z.strictObject({
  label: text(80),
  url: httpsUrl.optional(),
  whatsapp: whatsapp.optional(),
}).refine(value => Boolean(value.url) !== Boolean(value.whatsapp), 'Un bouton mène soit à un lien (« url »), soit à WhatsApp (« whatsapp »).')

const ending = z.strictObject({
  title: optionalText(240),
  subtitle: optionalText(1_200),
  button: endingButton.optional(),
  /** Second bouton, sous le premier. `null` le retire ; absent : inchangé. */
  secondaryButton: endingButton.nullable().optional(),
  /** Envoie le prospect sur cette page au lieu d’afficher l’écran de fin. `null` revient à l’écran ; absent : inchangé. */
  redirectUrl: httpsUrl.nullable().optional(),
  /** Vidéo de l’écran de fin. */
  video: endVideo.optional(),
  /** Lien d’agenda externe proposé à la fin (prospects retenus uniquement). */
  calendarUrl: httpsUrl.optional(),
  /** Vidéo affichée juste avant l’agenda de fin. */
  calendarVideo: video.optional(),
  calendarButton: calendarButton.optional(),
})

/** Pop-up affichée quand le prospect met la vidéo en pause, après une part de la vidéo. */
const pausePopup = z.strictObject({
  /** Part de la vidéo vue (en %) avant que la pop-up puisse s’afficher. */
  fromPercent: z.number().int().min(0).max(100).default(20),
  title: text(120),
  message: text(600),
  /** link : ouvre une page ; whatsapp : ouvre une conversation ; nextStep : passe à l’étape suivante. */
  action: z.enum(['link', 'whatsapp', 'nextStep']),
  label: text(80),
  url: httpsUrl.optional(),
  whatsapp: z.strictObject({
    phone: z.string().regex(/^\+?[0-9][0-9 ().-]{6,22}$/, 'Indiquez un numéro international, par exemple +33612345678.'),
    message: optionalText(1_200),
  }).optional(),
  /** nextStep : permet de passer avant l’apparition du bouton de la vidéo. */
  allowEarly: z.boolean().default(false),
}).superRefine((popup, ctx) => {
  if (popup.action === 'link' && !popup.url) ctx.addIssue({ code: 'custom', path: ['url'], message: 'L’action « link » demande « url ».' })
  if (popup.action === 'whatsapp' && !popup.whatsapp) ctx.addIssue({ code: 'custom', path: ['whatsapp'], message: 'L’action « whatsapp » demande « whatsapp.phone ».' })
})

/** Étape vidéo intercalée dans le parcours. */
const videoStep = z.strictObject({
  key: key('La clé de l’étape'),
  type: z.literal('video'),
  /** Placement : juste après « start » (début), « contact », une question ou une étape placée avant dans cette liste. */
  after: z.string().min(1),
  name: optionalText(120),
  video: abVideo,
  button: z.strictObject({
    label: text(120).default('Continuer'),
    /** floating : bulle compacte ; fixed : bouton complet en bas (ou sous une vidéo 16:9). */
    position: z.enum(['floating', 'fixed']).default('floating'),
    /** Délai avant l’apparition du bouton, en secondes. Absent : visible dès le début. */
    delaySeconds: z.number().int().min(1).max(FORM_SPEC_RULES.maxCtaDelaySeconds).optional(),
  }).default({ label: 'Continuer', position: 'floating' }),
  /** La suite se lance seule à la fin de la vidéo, sans bouton. */
  autoContinue: z.boolean().default(false),
  /** Pop-up à la pause. `null` la désactive ; absent : inchangée. */
  pausePopup: pausePopup.nullable().optional(),
})

/** Agenda intégré au parcours : le formulaire reprend après la réservation. */
const calendarStep = z.strictObject({
  key: key('La clé de l’étape'),
  type: z.literal('calendar'),
  after: z.string().min(1),
  /** Lien de l’agenda (adresse https, jamais de code HTML). Absent : agenda à compléter. */
  calendarUrl: httpsUrl.optional(),
  /**
   * Agenda ScaleAIsy : les créneaux du calendrier du client affichés par le tunnel, RDV créé par API dans son outil.
   * `provider` : « ghl » (défaut, connexion API GoHighLevel avec calendars/events.write) ou « calendly » (Calendly
   * connecté dans Compte). `calendarId` : un calendrier GoHighLevel ou un type d’événement Calendly de l’outil `agendas_ghl`.
   * `style` : « grid » (grille de créneaux) ou « questions » (jour par jour, le plus tôt d’abord, puis la grille). `null` revient à l’agenda intégré.
   */
  scaleaisy: z.strictObject({
    provider: z.enum(['ghl', 'calendly']).optional(),
    calendarId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, 'Identifiant de calendrier invalide.'),
    style: z.enum(['grid', 'questions']).default('grid'),
  }).nullable().optional(),
})

/**
 * Écran du résultat personnalisé (profils en destination « continue ») : le prospect voit le résultat de son profil,
 * puis le parcours continue vers les étapes placées après lui. Une seule par formulaire.
 */
const resultStep = z.strictObject({
  key: key('La clé de l’étape'),
  type: z.literal('result'),
  after: z.string().min(1),
})

/** Texte d’une couleur du diagnostic, affiché avec le résultat. */
const diagnosticBandCopy = z.strictObject({
  status: text(80),
  improvement: text(400),
  action: text(240),
})

/**
 * Diagnostic (pilier) : calcule un indicateur à partir de 3 à 5 questions placées avant lui
 * et affiche le résultat en rouge, orange ou vert. 4 diagnostics au plus.
 */
const diagnosticStep = z.strictObject({
  key: key('La clé de l’étape'),
  type: z.literal('diagnostic'),
  after: z.string().min(1),
  /** Nom du pilier. */
  label: text(70),
  /** Nom de l’indicateur affiché. */
  metricLabel: text(80),
  unit: optionalText(12),
  /** percent : moyenne en % (ou position sur l’échelle) ; score : moyenne des réponses ; ratio : `numerator` ÷ `denominator`. */
  metric: z.enum(['percent', 'score', 'ratio']).default('percent'),
  /** higher : plus haut = mieux ; lower : plus bas = mieux. */
  better: z.enum(['higher', 'lower']).default('higher'),
  /** Seuils (0 à 100) à partir desquels le résultat passe en orange puis en vert. */
  thresholds: z.strictObject({ orange: z.number().int().min(0).max(100), green: z.number().int().min(0).max(100) })
    .refine(value => value.green >= value.orange, '« green » doit être au moins égal à « orange ».')
    .default({ orange: 40, green: 70 }),
  /** Clés des questions reliées (3 à 5, placées avant le diagnostic, à réponse unique). */
  questions: z.array(z.string()).min(3, 'Un diagnostic demande au moins 3 questions.').max(5, 'Un diagnostic accepte 5 questions au plus.'),
  /** Ratio : question du numérateur et du dénominateur (parmi `questions`). */
  numerator: z.string().optional(),
  denominator: z.string().optional(),
  /** Objectif affiché sous le résultat (« Objectif : 30 % »). */
  targetHint: optionalText(80),
  /** Textes de chaque couleur. Absent : inchangés (textes par défaut à la création). */
  bands: z.strictObject({ red: diagnosticBandCopy.optional(), orange: diagnosticBandCopy.optional(), green: diagnosticBandCopy.optional() }).optional(),
})

/** Récapitulatif des diagnostics, placé après le dernier. Un seul par formulaire. */
const diagnosticRecapStep = z.strictObject({
  key: key('La clé de l’étape'),
  type: z.literal('diagnosticRecap'),
  after: z.string().min(1),
  headline: optionalText(160),
  subheadline: optionalText(240),
  /** Texte du bouton qui passe à l’étape suivante. `null` : texte par défaut ; absent : inchangé. */
  buttonLabel: optionalText(80).nullable(),
})

const step = z.discriminatedUnion('type', [videoStep, calendarStep, resultStep, diagnosticStep, diagnosticRecapStep])

/** Fin propre à un profil : écran, redirection ou agenda. */
const profileOutcome = z.strictObject({
  label: text(70),
  destination: z.enum(FORM_SPEC_PROFILE_DESTINATIONS).default('screen'),
  title: optionalText(240),
  subtitle: optionalText(1_200),
  /** Écran : vidéo du profil. Agenda : vidéo affichée avant l’agenda. */
  video: video.optional(),
  /** Écran : bouton vers un lien (`url`) ou WhatsApp (`whatsapp`). */
  button: endingButton.optional(),
  /** Écran : second bouton, sous le premier. `null` le retire ; absent : inchangé. */
  secondaryButton: endingButton.nullable().optional(),
  redirectUrl: httpsUrl.optional(),
  calendarUrl: httpsUrl.optional(),
  calendarButton: calendarButton.optional(),
  /** Destination « continue » : bouton qui poursuit le parcours après le résultat. */
  continueButton: z.strictObject({
    label: text(120).default('Continuer'),
    /** true : visible dès le début de la vidéo du résultat. */
    alwaysVisible: z.boolean().default(false),
    /** fixed : bouton complet (en bas en portrait, sous la vidéo en paysage) ; floating : bulle sur le côté. Absent : fixe en portrait, flottant en paysage. */
    position: z.enum(['floating', 'fixed']).optional(),
  }).optional(),
})

const profiles = z.strictObject({
  /** Priorité en cas d’égalité de points, les quatre profils une fois chacun. */
  tieBreakOrder: z.array(profile).length(4).optional(),
  A: profileOutcome.optional(),
  B: profileOutcome.optional(),
  C: profileOutcome.optional(),
  D: profileOutcome.optional(),
})

const design = z.strictObject({
  /** Identifiant d’un thème de la bibliothèque design. */
  preset: z.string().regex(KEY_PATTERN).optional(),
  primaryColor: color.optional(),
  backgroundColor: color.optional(),
  textColor: color.optional(),
  fieldTextColor: color.optional(),
  buttonTextColor: color.optional(),
  transparentBackground: z.boolean().optional(),
  darkMode: z.boolean().optional(),
  /** Logo affiché en haut du formulaire (adresse https d’une image). `null` le retire ; absent : inchangé. */
  logoUrl: httpsUrl.nullable().optional(),
  /** Nom de l’entreprise affiché en haut de chaque étape (sauf les vidéos). `null` le retire ; absent : inchangé. */
  companyName: optionalText(80).nullable(),
  /** Fond des questions : blanc, ou blanc légèrement teinté de `color`. `null` revient au fond par défaut ; absent : inchangé. */
  questionBackground: z.strictObject({ mode: z.enum(['white', 'tinted']), color: color.optional() }).nullable().optional(),
})

/**
 * Nom structuré du tunnel (rôle · catégorie · stratégie · nom libre), comme le bouton Pilotage.
 * Champ absent : réglage inchangé. `null` retire le rôle ou la stratégie.
 */
const pilot = z.strictObject({
  role: z.enum(FORM_SPEC_TUNNEL_ROLES).nullable().optional(),
  /** Clé d’une catégorie proposée au compte (voir le catalogue), par exemple « quiz » ou « inscription ». */
  category: key('La clé de la catégorie').optional(),
  strategy: z.enum(FORM_SPEC_TUNNEL_STRATEGIES).nullable().optional(),
})

type JourneyInput = {
  contact: { position: 'beforeQuestions' | 'afterQuestions' }
  questions: ReadonlyArray<{ key: string }>
  steps?: ReadonlyArray<{ key: string; after: string }>
}

/**
 * Ordre du parcours (hors accueil et fin) : « contact », clés des questions et des étapes.
 * Chaque étape se place juste après son repère, à la suite des étapes déjà placées après ce même repère.
 * Une étape au repère inconnu n’est pas placée (erreur signalée par la validation).
 */
export function formSpecJourney(spec: JourneyInput): string[] {
  const questions = spec.questions.map(item => item.key)
  const order = spec.contact.position === 'afterQuestions' ? [...questions, FORM_SPEC_STEP_CONTACT] : [FORM_SPEC_STEP_CONTACT, ...questions]
  const lastPlaced = new Map<string, string>()
  for (const item of spec.steps ?? []) {
    const previous = lastPlaced.get(item.after)
    let index: number
    if (previous) index = order.indexOf(previous) + 1
    else if (item.after === FORM_SPEC_STEP_START) index = 0
    else {
      const anchor = order.indexOf(item.after)
      if (anchor < 0) continue
      index = anchor + 1
    }
    order.splice(index, 0, item.key)
    lastPlaced.set(item.after, item.key)
  }
  return order
}

/** Seuils de visionnage : en dessous de `favorable`, défavorable ; au-delà de `veryFavorable`, très favorable. */
const thresholds = z.strictObject({
  favorable: z.number().int().min(1).max(99),
  veryFavorable: z.number().int().min(2).max(100),
}).refine(value => value.veryFavorable > value.favorable, 'Le seuil « veryFavorable » doit dépasser « favorable ».')
const tenths = (label: string) => z.number().int().min(0).max(100).refine(value => value % 10 === 0, `${label} : un multiple de 10, de 0 à 100.`)

/** Pondération de la qualification entre réponses et visionnage des vidéos. */
const videoWeighting = z.strictObject({
  /** Part des vidéos dans la qualification (le reste : questions-réponses). */
  videoShare: tenths('videoShare').optional(),
  /** VSL de référence : clé d’une étape vidéo, d’une question avec vidéo, ou « contact » (vidéo des coordonnées). `null` : aucune. */
  referenceVideo: z.string().min(1).max(60).nullable().optional(),
  /** Part de la VSL de référence parmi les vidéos (le reste : vidéos annexes). */
  referenceShare: tenths('referenceShare').optional(),
  referenceThresholds: thresholds.optional(),
  otherVideosThresholds: thresholds.optional(),
  /** Étapes bonus (clés d’étapes vidéo ou de questions) : non atteintes, elles ne pénalisent pas ; atteintes, elles comptent davantage. */
  bonusSteps: z.array(z.string().min(1).max(60)).max(50).optional(),
  /** Toutes les étapes après la VSL de référence sont bonus. */
  bonusAfterReference: z.boolean().optional(),
  bonusMultiplier: z.union([z.literal(1.5), z.literal(2), z.literal(3)]).optional(),
})

const interest = z.enum(FORM_SPEC_INTEREST_LEVELS).nullable().optional()

/** Décisions de qualification qui déclenchent l’événement Meta « QualifiedLead ». */
export const FORM_SPEC_META_LEAD_LEVELS = ['veryFavorable', 'favorable', 'lowFavorable', 'toConfirm', 'disqualified'] as const

/** Suivi publicitaire et envoi des résultats. Toute modification est validée par l’utilisateur dans ScaleAIsy. */
const tracking = z.strictObject({
  /** Adresse https qui reçoit chaque résultat (CRM, automatisation). `null` la retire ; absent : inchangé. */
  resultsUrl: httpsUrl.nullable().optional(),
  /** Pixel Meta et ses événements. `null` le retire ; absent : inchangé. */
  metaPixel: z.strictObject({
    pixelId: z.string().regex(/^\d{5,30}$/, 'Un identifiant de pixel Meta : 5 à 30 chiffres.'),
    events: z.strictObject({
      /** Coordonnées saisies (Lead). */
      contact: z.boolean().default(false),
      /** Réponse vocale envoyée. */
      voiceAnswer: z.boolean().default(false),
      /** Formulaire terminé (CompleteRegistration). */
      submission: z.boolean().default(false),
      /** Décisions qui déclenchent « QualifiedLead » ; liste vide : désactivé. */
      qualifiedLead: z.array(z.enum(FORM_SPEC_META_LEAD_LEVELS)).max(5).default([]),
    }).default({ contact: false, voiceAnswer: false, submission: false, qualifiedLead: [] }),
  }).nullable().optional(),
})

/** Préparation commerciale : privée, pour l’équipe, sans effet sur la qualification. */
const sales = z.strictObject({
  /** Priorités commerciales temporaires (campagne, offre, contrainte du moment). */
  priorities: optionalText(2_000),
  /** Arguments de l’équipe : l’IA s’en sert pour conseiller la prochaine action. Remplace la liste entière. */
  arguments: z.array(z.strictObject({ label: text(120), detail: optionalText(1_000) })).max(20).optional(),
  /** Valeur moyenne d’une vente, en euros. `null` la retire. */
  dealValue: z.number().min(0).max(99_999_999.99).nullable().optional(),
})

/**
 * Config générale du builder : réglages communs à toutes les étapes, actuelles et futures.
 * Chaque réglage est facultatif : absent, il reste tel qu’il est. Un réglage fourni s’applique
 * à toutes les étapes concernées (il remplace les exceptions réglées étape par étape).
 */
const general = z.strictObject({
  /** Affiche le temps de lecture sur les vidéos. */
  showVideoTime: z.boolean().optional(),
  /** Autorise l’avance rapide. Désactivée : retour en arrière autorisé, sans sauter les passages non visionnés. */
  allowFastForward: z.boolean().optional(),
  /** Affiche les vitesses 1×, 1,25× et 1,5× dans le lecteur vidéo intégré. */
  playbackSpeedChoice: z.boolean().optional(),
  /** Cadre de toutes les vidéos : portrait (9:16) ou landscape (16:9), sans modifier les fichiers. */
  videoFormat: z.enum(FORM_SPEC_VIDEO_FORMATS).optional(),
  /** Position des boutons compatibles : floating (flottant) ou fixed (fixe en bas en portrait, sous la vidéo en paysage). */
  buttonPosition: z.enum(['floating', 'fixed']).optional(),
  /** Étapes vidéo manuelles : demande confirmation avant de passer à la suite avant la fin de la vidéo. */
  confirmBeforeContinue: z.boolean().optional(),
  /** Affiche « Étape X sur Y » (questions et coordonnées seulement). */
  stepCounter: z.boolean().optional(),
  /** Ajoute de courtes consignes sous les questions (« Une seule réponse », « Appuyez pour enregistrer »). */
  answerHints: z.boolean().optional(),
})

export const formSpecSchema = z.strictObject({
  specVersion: z.literal(FORM_SPEC_VERSION),
  name: text(120),
  language: z.enum(FORM_SPEC_LANGUAGES).default('fr'),
  goal: z.enum(FORM_SPEC_GOALS).default('beforeCalendar'),
  pilot: pilot.optional(),
  display: z.strictObject({
    mode: z.enum(FORM_SPEC_DISPLAY_MODES).default('classic'),
    size: z.enum(FORM_SPEC_DISPLAY_SIZES).default('medium'),
  }).default({ mode: 'classic', size: 'medium' }),
  /** Config générale du builder (vidéos, boutons, compteur d’étapes, consignes). */
  general: general.optional(),
  design: design.default({}),
  intro: z.strictObject({ title: text(120), subtitle: optionalText(260) }).nullable().optional(),
  contact: z.strictObject({
    position: z.enum(['beforeQuestions', 'afterQuestions']).default('beforeQuestions'),
    phoneRequired: z.boolean().default(true),
    lastNameRequired: z.boolean().default(false),
    countrySelector: z.boolean().default(false),
    consent: consent.optional(),
    /** Enregistre un contact dès ses coordonnées saisies, même s’il ne termine pas. Absent : inchangé. */
    partialCapture: z.boolean().optional(),
    /** Case de consentement à la mesure des campagnes Meta. `false` la retire ; absent : inchangé. */
    metaConsent: z.union([z.literal(false), consent]).optional(),
    /** Titre de l’étape des coordonnées. `null` revient au titre par défaut ; absent : inchangé. */
    heading: optionalText(160).nullable(),
    /** Masque les intitulés au-dessus des champs (les champs gardent leur texte d’exemple). Absent : inchangé. */
    hideLabels: z.boolean().optional(),
    /** Avec des diagnostics : aperçu du récapitulatif à recevoir, au-dessus des coordonnées. `false` le masque ; absent : inchangé. */
    diagnosticTeaser: z.union([z.literal(false), z.strictObject({ label: optionalText(120) })]).optional(),
    /** Vidéo de l’étape des coordonnées. */
    video: video.optional(),
  }).default({ position: 'beforeQuestions', phoneRequired: true, lastNameRequired: false, countrySelector: false }),
  qualification: z.strictObject({
    /** Action attendue du prospect (facultatif). */
    desiredAction: optionalText(800),
    /** Sévérité de l’IA, de 1 (souple) à 5 (exigeante). */
    strictness: z.number().int().min(1).max(5).optional(),
    /** Qualification imposée par chaque profil : remplace le score pondéré. `null` revient au score. */
    profileInterest: z.strictObject({ A: interest, B: interest, C: interest, D: interest }).optional(),
    /** Poids des vidéos dans la qualification (visionnage). Chaque champ absent reste inchangé. */
    videoWeighting: videoWeighting.optional(),
    offer: optionalText(1_600),
    targetAudience: optionalText(1_600),
    priceOrCommitment: optionalText(600),
    hardDisqualifiers: optionalText(1_600),
    idealProfile: optionalText(4_000),
    lowInterestProfile: optionalText(4_000),
    disqualifyingProfile: optionalText(4_000),
  }).optional(),
  /** Préparation commerciale (priorités, arguments, valeur d’une vente). */
  sales: sales.optional(),
  /** Suivi publicitaire et envoi des résultats (toujours validés par l’utilisateur). */
  tracking: tracking.optional(),
  questions: z.array(question).min(1, 'Ajoutez au moins une question.').max(FORM_SPEC_RULES.maxQuestions),
  /** Étapes vidéo et agendas intercalés dans le parcours. */
  steps: z.array(step).max(FORM_SPEC_RULES.maxSteps).optional(),
  /** Profils A à D et leurs fins. */
  profiles: profiles.optional(),
  endings: z.strictObject({
    qualified: ending.optional(),
    disqualified: ending.omit({ calendarUrl: true, calendarVideo: true, calendarButton: true }).extend({
      /** Les prospects non retenus accèdent aussi à l’agenda de fin des retenus. Absent : inchangé. */
      useQualifiedCalendar: z.boolean().optional(),
    }).optional(),
  }).default({}),
}).superRefine((spec, ctx) => {
  const { qualified, disqualified } = spec.endings
  if (qualified?.calendarUrl && qualified.redirectUrl) {
    ctx.addIssue({ code: 'custom', path: ['endings', 'qualified', 'redirectUrl'], message: 'La fin « retenu » mène soit à l’agenda (« calendarUrl »), soit à une page (« redirectUrl »).' })
  }
  if (disqualified?.useQualifiedCalendar && disqualified.redirectUrl) {
    ctx.addIssue({ code: 'custom', path: ['endings', 'disqualified', 'redirectUrl'], message: 'La fin « non retenu » mène soit à l’agenda, soit à une page.' })
  }
  if (disqualified?.useQualifiedCalendar && !qualified?.calendarUrl) {
    ctx.addIssue({ code: 'custom', path: ['endings', 'disqualified', 'useQualifiedCalendar'], message: 'L’agenda partagé demande un agenda de fin « retenu » (« endings.qualified.calendarUrl »).' })
  }
  const preset = findDesignPreset(spec.design.preset)
  if (spec.design.preset && !preset) {
    ctx.addIssue({ code: 'custom', path: ['design', 'preset'], message: `Le thème « ${spec.design.preset} » n’existe pas dans la bibliothèque design.` })
  }
  if (preset) {
    const { primaryColor, backgroundColor, textColor, fieldTextColor, buttonTextColor, darkMode } = spec.design
    const adjusted = withPaletteOverrides(preset, { primaryColor, backgroundColor, textColor, fieldTextColor, buttonTextColor, darkMode })
    for (const message of designReadabilityIssues(adjusted)) {
      ctx.addIssue({ code: 'custom', path: ['design'], message: `Couleurs ajustées peu lisibles. ${message}` })
    }
  }

  spec.questions.forEach((item, index) => {
    const tiers = item.feedback?.tiers
    if (!tiers?.length) return
    if (item.type !== 'scale') ctx.addIssue({ code: 'custom', path: ['questions', index, 'feedback', 'tiers'], message: 'Les paliers ne valent que pour une question à échelle.' })
    else tiers.forEach((tier, tierIndex) => {
      if (tier.from > item.maximum) ctx.addIssue({ code: 'custom', path: ['questions', index, 'feedback', 'tiers', tierIndex, 'from'], message: `Un palier commence au plus à ${item.maximum}.` })
    })
    if (new Set(tiers.map(tier => tier.from)).size !== tiers.length) ctx.addIssue({ code: 'custom', path: ['questions', index, 'feedback', 'tiers'], message: 'Deux paliers ne peuvent pas commencer à la même valeur.' })
  })

  const keys = new Set<string>()
  spec.questions.forEach((item, index) => {
    if (keys.has(item.key)) ctx.addIssue({ code: 'custom', path: ['questions', index, 'key'], message: `La clé « ${item.key} » est utilisée plusieurs fois.` })
    if (item.key === FORM_SPEC_STEP_START || item.key === FORM_SPEC_STEP_CONTACT || item.key === FORM_SPEC_END_TARGET) ctx.addIssue({ code: 'custom', path: ['questions', index, 'key'], message: `La clé « ${item.key} » est réservée au parcours : choisissez-en une autre.` })
    keys.add(item.key)
  })

  const voiceCount = spec.questions.filter(item => item.type === 'voice').length
  if (voiceCount > FORM_SPEC_RULES.maxVoiceQuestions) {
    ctx.addIssue({ code: 'custom', path: ['questions'], message: `Un formulaire contient au plus ${FORM_SPEC_RULES.maxVoiceQuestions} questions vocales.` })
  }

  const positionOf = new Map(spec.questions.map((item, index) => [item.key, index]))
  const questionKeys = new Set(spec.questions.map(item => item.key))
  const stepKeys = new Set<string>()
  ;(spec.steps ?? []).forEach((item, index) => {
    if (RESERVED_STEP_KEYS.has(item.key) || item.key.startsWith('question-')) ctx.addIssue({ code: 'custom', path: ['steps', index, 'key'], message: `La clé « ${item.key} » est réservée : choisissez-en une autre.` })
    else if (questionKeys.has(item.key) || stepKeys.has(item.key)) ctx.addIssue({ code: 'custom', path: ['steps', index, 'key'], message: `La clé « ${item.key} » est déjà utilisée par une question ou une étape.` })
    if (item.after !== FORM_SPEC_STEP_START && item.after !== FORM_SPEC_STEP_CONTACT && !questionKeys.has(item.after) && !stepKeys.has(item.after)) {
      ctx.addIssue({ code: 'custom', path: ['steps', index, 'after'], message: `Placez l’étape après « start », « contact », une question ou une étape placée avant dans cette liste (« ${item.after} » est inconnue).` })
    }
    stepKeys.add(item.key)
    if (item.type === 'video' && item.video.abTestVideoId === item.video.videoId) ctx.addIssue({ code: 'custom', path: ['steps', index, 'video', 'abTestVideoId'], message: 'La vidéo B doit être différente de la vidéo A.' })
    if (item.type === 'result' && (spec.steps ?? []).findIndex(other => other.type === 'result') !== index) ctx.addIssue({ code: 'custom', path: ['steps', index, 'type'], message: 'Un formulaire contient au plus une étape « result ».' })
    if (item.type === 'video' && item.autoContinue && item.button.delaySeconds) ctx.addIssue({ code: 'custom', path: ['steps', index, 'button', 'delaySeconds'], message: 'Sans bouton (autoContinue), aucun délai de bouton.' })
  })
  const journey = formSpecJourney(spec)
  const journeyIndex = new Map(journey.map((item, index) => [item, index]))

  // Coordonnées : où l'on veut, sauf après une question vocale ou un agenda.
  const contactPlace = journeyIndex.get(FORM_SPEC_STEP_CONTACT) ?? -1
  const lateVoice = spec.questions.find(item => item.type === 'voice' && (journeyIndex.get(item.key) ?? Infinity) < contactPlace)
  if (lateVoice) ctx.addIssue({ code: 'custom', path: ['contact', 'position'], message: `Placez les coordonnées avant la première question vocale (« ${lateVoice.key} ») : utilisez « beforeQuestions ».` })
  ;(spec.steps ?? []).forEach((item, index) => {
    if (item.type === 'calendar' && (journeyIndex.get(item.key) ?? Infinity) < contactPlace) ctx.addIssue({ code: 'custom', path: ['steps', index, 'after'], message: 'Placez l’agenda après les coordonnées.' })
  })

  // Diagnostics : 4 au plus, chacun relié à 3 à 5 questions à réponse unique placées avant lui, sans partage.
  const diagnostics = (spec.steps ?? []).map((item, index) => ({ item, index })).filter(entry => entry.item.type === 'diagnostic')
  if (diagnostics.length > 4) ctx.addIssue({ code: 'custom', path: ['steps'], message: 'Un formulaire contient au plus 4 diagnostics.' })
  const linkedQuestions = new Set<string>()
  for (const { item, index } of diagnostics) {
    if (item.type !== 'diagnostic') continue
    const path = ['steps', index]
    const place = journeyIndex.get(item.key) ?? -1
    item.questions.forEach((questionKey, questionIndex) => {
      const source = spec.questions.find(question => question.key === questionKey)
      if (!source) ctx.addIssue({ code: 'custom', path: [...path, 'questions', questionIndex], message: `La question « ${questionKey} » n’existe pas.` })
      else if (source.type === 'choice' && source.multiple) ctx.addIssue({ code: 'custom', path: [...path, 'questions', questionIndex], message: `La question « ${questionKey} » accepte plusieurs réponses : un diagnostic demande une réponse unique.` })
      else if ((journeyIndex.get(questionKey) ?? Infinity) > place) ctx.addIssue({ code: 'custom', path: [...path, 'after'], message: `Placez le diagnostic après ses questions (« ${questionKey} » vient après lui).` })
      if (linkedQuestions.has(questionKey)) ctx.addIssue({ code: 'custom', path: [...path, 'questions', questionIndex], message: `La question « ${questionKey} » est déjà reliée à un diagnostic.` })
      linkedQuestions.add(questionKey)
    })
    for (const field of ['numerator', 'denominator'] as const) {
      const value = item[field]
      if (value !== undefined && !item.questions.includes(value)) ctx.addIssue({ code: 'custom', path: [...path, field], message: `« ${field} » doit être l’une des questions du diagnostic.` })
    }
    if (item.metric === 'ratio' && (!item.numerator || !item.denominator)) ctx.addIssue({ code: 'custom', path: [...path, 'metric'], message: 'Un ratio demande « numerator » et « denominator ».' })
  }
  const recaps = (spec.steps ?? []).map((item, index) => ({ item, index })).filter(entry => entry.item.type === 'diagnosticRecap')
  if (recaps.length > 1) ctx.addIssue({ code: 'custom', path: ['steps', recaps[1].index, 'type'], message: 'Un formulaire contient au plus un récapitulatif de diagnostic.' })
  if (recaps.length && diagnostics.some(entry => (journeyIndex.get(entry.item.key) ?? -1) > (journeyIndex.get(recaps[0].item.key) ?? -1))) {
    ctx.addIssue({ code: 'custom', path: ['steps', recaps[0].index, 'after'], message: 'Placez le récapitulatif après le dernier diagnostic.' })
  }
  if (spec.contact.diagnosticTeaser !== undefined && !diagnostics.length) ctx.addIssue({ code: 'custom', path: ['contact', 'diagnosticTeaser'], message: 'L’aperçu du récapitulatif demande au moins un diagnostic.' })

  const profilesSpec = spec.profiles
  if (profilesSpec?.tieBreakOrder && new Set(profilesSpec.tieBreakOrder).size !== FORM_SPEC_PROFILES.length) {
    ctx.addIssue({ code: 'custom', path: ['profiles', 'tieBreakOrder'], message: 'Indiquez chacun des profils A, B, C et D une seule fois.' })
  }
  for (const name of FORM_SPEC_PROFILES) {
    const outcome = profilesSpec?.[name]
    if (!outcome) continue
    const path = ['profiles', name]
    if (outcome.destination === 'redirect' && !outcome.redirectUrl) ctx.addIssue({ code: 'custom', path: [...path, 'redirectUrl'], message: 'Indiquez l’adresse de redirection de ce profil.' })
    if (outcome.destination === 'calendar' && !outcome.calendarUrl) ctx.addIssue({ code: 'custom', path: [...path, 'calendarUrl'], message: 'Indiquez le lien d’agenda de ce profil.' })
    if (outcome.destination !== 'redirect' && outcome.redirectUrl) ctx.addIssue({ code: 'custom', path: [...path, 'redirectUrl'], message: 'Une adresse de redirection demande destination « redirect ».' })
    if (outcome.destination !== 'calendar' && (outcome.calendarUrl || outcome.calendarButton)) ctx.addIssue({ code: 'custom', path: [...path, 'calendarUrl'], message: 'Un agenda demande destination « calendar ».' })
    if (outcome.destination === 'redirect' && (outcome.video || outcome.button || outcome.title || outcome.subtitle)) ctx.addIssue({ code: 'custom', path, message: 'Une redirection n’affiche ni écran, ni vidéo, ni bouton.' })
    if (outcome.destination === 'calendar' && outcome.button) ctx.addIssue({ code: 'custom', path: [...path, 'button'], message: 'Un profil avec agenda n’a pas de bouton de lien : utilisez calendarButton.' })
    if (outcome.calendarButton && !outcome.video) ctx.addIssue({ code: 'custom', path: [...path, 'calendarButton'], message: 'Le bouton d’agenda s’affiche sous la vidéo d’avant agenda : ajoutez « video ».' })
    if (outcome.destination !== 'screen' && outcome.secondaryButton) ctx.addIssue({ code: 'custom', path: [...path, 'secondaryButton'], message: 'Le second bouton ne s’affiche que sur un écran (destination « screen »).' })
    if (outcome.secondaryButton && !outcome.button) ctx.addIssue({ code: 'custom', path: [...path, 'secondaryButton'], message: 'Un second bouton demande un premier bouton (« button »).' })
    if (outcome.destination === 'continue' && outcome.button) ctx.addIssue({ code: 'custom', path: [...path, 'button'], message: 'Un profil qui continue n’a pas de bouton de lien : utilisez continueButton.' })
    if (outcome.destination !== 'continue' && outcome.continueButton) ctx.addIssue({ code: 'custom', path: [...path, 'continueButton'], message: 'continueButton demande destination « continue ».' })
  }
  const resultIndex = (spec.steps ?? []).findIndex(item => item.type === 'result')
  const continues = FORM_SPEC_PROFILES.some(name => profilesSpec?.[name]?.destination === 'continue')
  if (continues && resultIndex < 0) ctx.addIssue({ code: 'custom', path: ['steps'], message: 'Un profil en destination « continue » demande une étape « result » qui place l’écran du résultat dans le parcours.' })
  if (!continues && resultIndex >= 0) ctx.addIssue({ code: 'custom', path: ['steps', resultIndex], message: 'L’étape « result » demande au moins un profil en destination « continue ».' })
  if (resultIndex >= 0) {
    const resultKey = spec.steps![resultIndex].key
    const profiled = spec.questions.filter(item => (
      (item.type === 'choice' && item.options.some(option => option.profile))
      || (item.type === 'scale' && item.ranges.some(range => range.profile))
    ))
    if (profiled.some(item => (journeyIndex.get(item.key) ?? -1) > (journeyIndex.get(resultKey) ?? -1))) {
      ctx.addIssue({ code: 'custom', path: ['steps', resultIndex, 'after'], message: 'Placez l’étape « result » après toutes les questions qui attribuent un profil.' })
    }
  }
  const qualifiedEnding = spec.endings.qualified
  if (qualifiedEnding?.calendarVideo && !qualifiedEnding.calendarUrl) ctx.addIssue({ code: 'custom', path: ['endings', 'qualified', 'calendarVideo'], message: 'La vidéo d’avant agenda demande un lien d’agenda (calendarUrl).' })
  if (qualifiedEnding?.calendarButton && !qualifiedEnding.calendarVideo) ctx.addIssue({ code: 'custom', path: ['endings', 'qualified', 'calendarButton'], message: 'Le bouton d’agenda s’affiche sous la vidéo d’avant agenda : ajoutez « calendarVideo ».' })

  // Intégré et Full Page : les questions à choix s'affichent sur la vidéo, avec des textes courts.
  if (spec.display.mode !== 'classic') {
    spec.questions.forEach((item, index) => {
      if (item.type !== 'choice') return
      if (item.text.length > FORM_SPEC_RULES.videoChoiceQuestionLength) ctx.addIssue({ code: 'custom', path: ['questions', index, 'text'], message: `Au format Intégré ou Full Page, une question à choix tient en ${FORM_SPEC_RULES.videoChoiceQuestionLength} caractères (${item.text.length} ici).` })
      if (item.options.length > FORM_SPEC_RULES.videoChoiceOptions) ctx.addIssue({ code: 'custom', path: ['questions', index, 'options'], message: `Au format Intégré ou Full Page, une question à choix propose au plus ${FORM_SPEC_RULES.videoChoiceOptions} choix.` })
      item.options.forEach((option, optionIndex) => {
        if (option.label.length > FORM_SPEC_RULES.videoChoiceOptionLength) ctx.addIssue({ code: 'custom', path: ['questions', index, 'options', optionIndex, 'label'], message: `Au format Intégré ou Full Page, une réponse tient en ${FORM_SPEC_RULES.videoChoiceOptionLength} caractères (${option.label.length} ici).` })
      })
    })
  }

  // VSL dynamique : questions placées dans la VSL de référence (Intégré ou Full Page).
  const inVsl = spec.questions.map((item, index) => ({ item, index })).filter(entry => entry.item.vsl)
  inVsl.forEach(({ item, index }) => {
    const path = ['questions', index, 'vsl']
    if (spec.display.mode === 'classic') ctx.addIssue({ code: 'custom', path, message: 'Les questions dans la VSL demandent le format Intégré ou Full Page (« display.mode » : « immersive » ou « fullPage »).' })
    if (item.vsl?.buttonLabel && item.required) ctx.addIssue({ code: 'custom', path: [...path, 'buttonLabel'], message: 'Une question obligatoire met la vidéo en pause d’elle-même : le bouton ne vaut que pour une question facultative (« required » : false).' })
    if (linkedQuestions.has(item.key)) ctx.addIssue({ code: 'custom', path, message: 'Une question reliée à un diagnostic ne peut pas être placée dans la VSL.' })
    if (spec.qualification?.videoWeighting?.referenceVideo === item.key) ctx.addIssue({ code: 'custom', path, message: 'Cette question porte la VSL de référence : elle ne peut pas s’afficher dans sa propre vidéo.' })
  })
  if (inVsl.length > FORM_SPEC_RULES.maxVslQuestions) ctx.addIssue({ code: 'custom', path: ['questions'], message: `Une VSL accepte au plus ${FORM_SPEC_RULES.maxVslQuestions} questions.` })
  const timeline = [...inVsl].sort((a, b) => a.item.vsl!.atSeconds - b.item.vsl!.atSeconds)
  timeline.forEach((entry, position) => {
    const previous = timeline[position - 1]
    if (previous && entry.item.vsl!.atSeconds - previous.item.vsl!.atSeconds < FORM_SPEC_RULES.minVslQuestionGapSeconds) {
      ctx.addIssue({ code: 'custom', path: ['questions', entry.index, 'vsl', 'atSeconds'], message: `Espacez les questions de la VSL d’au moins ${FORM_SPEC_RULES.minVslQuestionGapSeconds} secondes (« ${previous.item.key} » apparaît à ${previous.item.vsl!.atSeconds} s).` })
    }
  })

  spec.questions.forEach((item, index) => {
    if (item.video?.abTestVideoId && item.video.abTestVideoId === item.video.videoId) {
      ctx.addIssue({ code: 'custom', path: ['questions', index, 'video', 'abTestVideoId'], message: 'La vidéo B doit être différente de la vidéo A.' })
    }
    if (item.showIf) {
      const sourceIndex = positionOf.get(item.showIf.question)
      const source = sourceIndex === undefined ? undefined : spec.questions[sourceIndex]
      if (!source) ctx.addIssue({ code: 'custom', path: ['questions', index, 'showIf', 'question'], message: `La question « ${item.showIf.question} » n’existe pas.` })
      else if (sourceIndex! >= index) ctx.addIssue({ code: 'custom', path: ['questions', index, 'showIf', 'question'], message: 'La condition doit porter sur une question placée avant.' })
      else if (source.type !== 'choice' && source.type !== 'scale') ctx.addIssue({ code: 'custom', path: ['questions', index, 'showIf', 'question'], message: 'La condition doit porter sur une question à choix ou à échelle.' })
      else {
        const available = new Set(source.type === 'choice' ? source.options.map(option => option.key) : source.ranges.map(range => range.key))
        item.showIf.answers.forEach((answer, answerIndex) => {
          if (!available.has(answer)) ctx.addIssue({ code: 'custom', path: ['questions', index, 'showIf', 'answers', answerIndex], message: `La réponse « ${answer} » n’existe pas dans la question « ${source.key} ».` })
        })
      }
    }

    if ((item.type === 'voice' || item.type === 'text') && item.ai?.eliminatory && !item.ai.disqualifyingAnswer) {
      ctx.addIssue({ code: 'custom', path: ['questions', index, 'ai', 'disqualifyingAnswer'], message: 'Décrivez la réponse disqualifiante d’une question éliminatoire.' })
    }

    if (item.type === 'choice') {
      const optionKeys = new Set<string>()
      item.options.forEach((option, optionIndex) => {
        if (option.profileWeight && !option.profile) ctx.addIssue({ code: 'custom', path: ['questions', index, 'options', optionIndex, 'profileWeight'], message: 'Un poids demande un profil (« profile ») sur ce choix.' })
        if (optionKeys.has(option.key)) ctx.addIssue({ code: 'custom', path: ['questions', index, 'options', optionIndex, 'key'], message: `La clé de choix « ${option.key} » est utilisée plusieurs fois.` })
        optionKeys.add(option.key)
      })
      const hasRoutes = item.routes && Object.keys(item.routes).length > 0
      if (hasRoutes && !item.defaultNext) {
        ctx.addIssue({ code: 'custom', path: ['questions', index, 'defaultNext'], message: 'Indiquez la destination par défaut des choix sans route.' })
      }
      if (hasRoutes && item.multiple) {
        ctx.addIssue({ code: 'custom', path: ['questions', index, 'routes'], message: 'Les routes conditionnelles demandent une question à choix unique.' })
      }
      const targets: Array<[(string | number)[], string]> = Object.entries(item.routes ?? {}).map(([optionKey, target]) => [['questions', index, 'routes', optionKey], target])
      if (item.defaultNext) targets.push([['questions', index, 'defaultNext'], item.defaultNext])
      for (const optionKey of Object.keys(item.routes ?? {})) {
        if (!optionKeys.has(optionKey)) ctx.addIssue({ code: 'custom', path: ['questions', index, 'routes', optionKey], message: `Le choix « ${optionKey} » n’existe pas.` })
      }
      for (const [path, target] of targets) {
        if (target === FORM_SPEC_END_TARGET) continue
        const targetIndex = journeyIndex.get(target)
        if (targetIndex === undefined || target === FORM_SPEC_STEP_CONTACT) ctx.addIssue({ code: 'custom', path, message: `La question ou l’étape « ${target} » n’existe pas.` })
        else if (targetIndex <= journeyIndex.get(item.key)!) ctx.addIssue({ code: 'custom', path, message: 'Une route doit mener vers une question ou une étape placée plus loin, pour éviter les boucles.' })
      }
    }

    if (item.type === 'scale') {
      const ranges = [...item.ranges].sort((a, b) => a.from - b.from)
      const rangeKeys = new Set<string>()
      item.ranges.forEach((range, rangeIndex) => {
        if (range.profileWeight && !range.profile) ctx.addIssue({ code: 'custom', path: ['questions', index, 'ranges', rangeIndex, 'profileWeight'], message: 'Un poids demande un profil (« profile ») sur cette plage.' })
        if (rangeKeys.has(range.key)) ctx.addIssue({ code: 'custom', path: ['questions', index, 'ranges', rangeIndex, 'key'], message: `La clé de plage « ${range.key} » est utilisée plusieurs fois.` })
        rangeKeys.add(range.key)
        if (range.to < range.from) ctx.addIssue({ code: 'custom', path: ['questions', index, 'ranges', rangeIndex], message: 'La fin d’une plage doit être supérieure ou égale à son début.' })
      })
      const covers = ranges[0]?.from === 0
        && ranges.at(-1)?.to === item.maximum
        && ranges.every((range, rangeIndex) => rangeIndex === 0 || range.from === ranges[rangeIndex - 1].to + 1)
      if (!covers) ctx.addIssue({ code: 'custom', path: ['questions', index, 'ranges'], message: `Les plages doivent couvrir 0 à ${item.maximum} sans trou ni chevauchement.` })
    }
  })
})

export type FormSpec = z.output<typeof formSpecSchema>
export type FormSpecInput = z.input<typeof formSpecSchema>
export type FormSpecQuestion = FormSpec['questions'][number]

export type FormSpecIssue = { path: string; message: string }
export type FormSpecParseResult =
  | { ok: true; spec: FormSpec }
  | { ok: false; issues: FormSpecIssue[] }

function formatPath(path: ReadonlyArray<PropertyKey>) {
  return path.reduce<string>((result, part) => (
    typeof part === 'number' ? `${result}[${part}]` : result ? `${result}.${String(part)}` : String(part)
  ), '') || '(racine)'
}

/** Valide une description et renvoie des erreurs lisibles par un agent. */
export function parseFormSpec(input: unknown): FormSpecParseResult {
  const result = formSpecSchema.safeParse(input)
  if (result.success) return { ok: true, spec: result.data }
  return {
    ok: false,
    issues: result.error.issues.map(issue => ({ path: formatPath(issue.path), message: issue.message })),
  }
}

/** Schéma JSON publié avec le dépôt public (éditeurs, agents, validation hors ligne). */
export function formSpecJsonSchema() {
  return z.toJSONSchema(formSpecSchema, { io: 'input', unrepresentable: 'any' })
}
