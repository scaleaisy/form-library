# Mise en place GoHighLevel par l’agent

Recette à appliquer dans le sous-compte GoHighLevel, une fois ScaleAIsy connecté
(voir [README.md](README.md)). C’est l’équivalent d’un snapshot, posé par l’agent
avec le MCP officiel HighLevel.

## Règles

- **Présente le plan et attends l’accord** de la personne avant de créer quoi que
  ce soit. Dans GoHighLevel, une modification ne s’annule pas toute seule.
- **Réutilise l’existant** : si un pipeline, une étape ou un workflow équivalent
  existe déjà, propose de l’adapter au lieu d’en créer un deuxième.
- **Workflows en brouillon** : crée-les en brouillon, montre-les, puis publie-les
  seulement quand la personne le demande.
- **Rien n’est configuré dans ScaleAIsy** : tags, pipelines et actions se règlent
  uniquement dans GoHighLevel. ScaleAIsy envoie toujours le même tag et les mêmes
  champs.
- Si une création est refusée (fonction non ouverte sur ce sous-compte, droit
  manquant), ne contourne pas. Propose d’abord le **snapshot ScaleAIsy** (lien
  `snapshot` renvoyé par `connexion_ghl`, aussi disponible dans ScaleAIsy, menu
  Compte) : la personne l’importe dans son sous-compte, puis n’active que les
  workflows de la **connexion API** (ceux de l’autre mode d’envoi restent
  désactivés, sinon les contacts seraient traités deux fois). À défaut, donne la
  recette pas à pas pour le builder GoHighLevel, avec les mêmes noms.
- Ne touche pas au formulaire ni aux réponses de test : la personne teste avec un
  vrai tunnel en mode test.

## 1. Pipeline « ScaleAIsy »

| Ordre | Étape | Qui y place le contact |
| --- | --- | --- |
| 1 | À qualifier | workflow d’aiguillage (`undetermined`) |
| 2 | Lead chaud | workflow d’aiguillage (`qualified:interesting`) |
| 3 | À nourrir | workflow d’aiguillage (`qualified:low_interest`) |
| 4 | RDV pris | workflow RDV |
| 5 | Présent | l’équipe, ou un workflow sur le statut du RDV |
| 6 | Écarté | workflow d’aiguillage (`qualified:not_interesting`, `disqualified`) |

Gagné et Perdu ne sont pas des étapes : ce sont les **statuts** de
l’opportunité. Ils servent au suivi de l’équipe, pas à ScaleAIsy : une vente y
remonte au **premier paiement réussi** du contact dans GoHighLevel (Paiements ›
Transactions). Une opportunité marquée Gagnée sans paiement dans GoHighLevel ne
compte pas.

Valeur de l’opportunité : le panier moyen de la personne (demande-le, ou lis-le
dans son compte ScaleAIsy avec le connecteur).

## 2. Workflow « ScaleAIsy · Aiguillage »

- **Déclencheur** : tag ajouté `scaleaisy`. **Ré-entrée autorisée** (un prospect
  peut refaire un tunnel).
- **Filtre** : si `ScaleAIsy · Tech · Test` = `Oui`, ajouter le tag
  `scaleaisy-test` et s’arrêter là (pas d’opportunité, pas d’alerte à l’équipe).
- **Si** `ScaleAIsy · Tech · Clé de décision` est vide : attendre jusqu’à ce
  qu’elle soit remplie (au plus 1 heure), sinon la traiter comme `undetermined`.
- **Branches** sur `ScaleAIsy · Tech · Clé de décision` :

| Valeur | Opportunité (pipeline « ScaleAIsy ») | Actions |
| --- | --- | --- |
| `qualified:interesting` | créer ou mettre à jour, étape **Lead chaud** | alerte immédiate au setter ou closer (SMS ou e-mail interne) avec `Synthèse IA`, `Réponses`, `Score` et `Lien du dossier` ; tâche « Appeler sous 15 min » |
| `qualified:low_interest` | étape **À nourrir** | séquence de relance (e-mail J0, J2, J5) qui renvoie vers la prise de RDV |
| `undetermined` | étape **À qualifier** | tâche « Rappeler pour qualifier » sous 24 h |
| `qualified:not_interesting` | étape **Écarté** | e-mail bienveillant avec une ressource utile |
| `disqualified` | étape **Écarté** | e-mail bienveillant avec une ressource utile, aucune relance commerciale |

Les textes des e-mails et SMS sont à écrire avec la personne, dans son ton.

## 3. Workflow « ScaleAIsy · RDV pris »

- **Déclencheur** : RDV pris (customer booked appointment) sur les calendriers
  des tunnels.
- **Action** : opportunité du contact à l’étape **RDV pris** ; notification au
  closer avec `Synthèse IA`, `Réponses` et `Lien du dossier`.
- Rappels avant RDV : garde ceux que la personne utilise déjà, sinon propose
  J-1 et H-1.

Inutile d’envoyer quoi que ce soit à ScaleAIsy : RDV, présences et ventes y
remontent tout seuls.

## 4. Workflow « ScaleAIsy · Mise à jour »

- **Déclencheur** : contact modifié, champ `ScaleAIsy · Tech · Clé de décision`.
- **Action** : même aiguillage que le workflow 2, sans renvoyer les e-mails déjà
  partis ; on déplace seulement l’opportunité si la décision a changé, sauf si elle
  est déjà à **RDV pris** ou plus loin.

## 5. Vérification

1. La personne remplit un tunnel en mode test : le contact doit porter
   `scaleaisy` et `scaleaisy-test`, sans opportunité.
2. Elle le refait sans mode test (ou avec un collègue) : le contact doit arriver
   dans la bonne étape du pipeline et l’alerte partir.
3. Résume ce qui a été créé (pipeline, étapes, workflows, statut brouillon ou
   publié) et ce qui reste à faire de son côté (textes, publication).
