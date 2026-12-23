# Connecter GoHighLevel à ScaleAIsy

Ce guide s’adresse à l’agent IA (Claude, Claude Code, ChatGPT, Codex…) et à la
personne qui l’utilise. Sur GoHighLevel, la **connexion API** est la connexion
recommandée : chaque contact arrive dans le sous-compte, sans doublon, avec le tag
`scaleaisy` et tous les champs « ScaleAIsy · … » remplis ; les RDV, présences et
ventes remontent tout seuls dans ScaleAIsy. L’envoi par lien de notification
(réglé dans chaque tunnel) reste la solution de secours, pour les autres CRM.

Résultat visé : la personne n’a presque rien à faire. Elle crée une clé, la colle,
et son agent met en place le reste dans GoHighLevel.

## 1. Ce qu’il faut avant de commencer

| Connexion | Pourquoi | Obligatoire |
| --- | --- | --- |
| Agent ↔ ScaleAIsy (connecteur MCP) | Lire l’état de la connexion, les droits à cocher et le lien à donner. Voir la [notice du connecteur](../connecteur/README.md). | Oui |
| Agent ↔ GoHighLevel (MCP officiel HighLevel) | Lire l’ID du sous-compte, puis créer le pipeline et les workflows à la place de la personne. | Conseillé |
| ScaleAIsy ↔ GoHighLevel (clé API) | Envoi des contacts et remontée des résultats. C’est ce que ce guide met en place. | Oui |

Ces accès restent **séparés**. L’accès de l’agent à GoHighLevel est large ; la clé
de ScaleAIsy est une intégration privée à part, limitée aux droits ci-dessous. Ne
réutilise jamais une autre clé.

## 2. Parcours de l’agent

1. Appelle **`connexion_ghl`** sur le connecteur ScaleAIsy. Si `etat` vaut
   `connecte`, passe directement à l’étape 6.
2. Si tu es connecté à GoHighLevel, récupère l’ID du sous-compte (liste des
   sous-comptes) et rappelle `connexion_ghl` en lui passant cet ID : le lien renvoyé
   le pré-remplit.
3. Donne à la personne les étapes de la section 3 et le `lienConnexion`.
4. **Ne demande jamais la clé dans la conversation** et ne la manipule jamais. La
   personne la colle elle-même sur le lien. Si elle te la donne quand même,
   dis-lui de la supprimer dans GoHighLevel et d’en créer une autre.
5. Quand elle a collé la clé, rappelle `connexion_ghl` : `etat` doit valoir
   `connecte` et `champsCrees` `true`. Sinon, lis `probleme` et aide-la à corriger
   (le plus souvent : un droit oublié).
6. Propose la mise en place de [`mise-en-place.md`](mise-en-place.md) (pipeline
   et workflows), présente-la en quelques lignes, et attends son accord avant de
   créer quoi que ce soit dans GoHighLevel.
7. Test final : la personne remplit un de ses tunnels en mode test. Vérifie dans
   GoHighLevel que le contact a le tag `scaleaisy`, les champs remplis, et qu’il est
   entré dans le bon workflow.

## 3. Connexion manuelle (ce que fait la personne)

1. Dans le sous-compte GoHighLevel : **Paramètres › Intégrations privées ›
   Créer une nouvelle intégration**. Nom : « ScaleAIsy ».
2. Onglet **Portée** : tape chaque code dans la recherche et coche **uniquement ces
   10 cases**. Le compteur doit afficher « 10 de … sélectionné(s) ». Ne coche jamais
   « Sélectionner tout ».

   | Code à cocher | Pour quoi faire |
   | --- | --- |
   | `contacts.readonly` | retrouver le contact existant, sans doublon |
   | `contacts.write` | créer ou mettre à jour le contact, sa note d’analyse et le tag `scaleaisy` |
   | `locations.readonly` | vérifier la clé et afficher le nom du sous-compte |
   | `locations/customFields.readonly` | retrouver les champs « ScaleAIsy · … » |
   | `locations/customFields.write` | créer les champs « ScaleAIsy · … » à la connexion |
   | `calendars.readonly` | relever les RDV |
   | `calendars/events.readonly` | relever les RDV et les présences |
   | `payments/transactions.readonly` | relever les paiements (ventes et chiffre d’affaires) |
   | `calendars/events.write` | Agenda ScaleAIsy : créer et déplacer dans le calendrier les RDV pris dans les tunnels (avec ton round robin, tes rappels et tes workflows) |
   | `adPublishing.readonly` | relever le spend réel des pubs Meta connectées à GoHighLevel, pour un prix du RDV réel |

   Aucun autre droit n’est utile : ni conversations, ni écriture sur les paiements,
   ni workflows, ni utilisateurs, ni écriture sur les opportunités.
3. Valide, puis copie la clé affichée (elle commence par `pit-`) : GoHighLevel ne
   la montre qu’une fois.
4. Copie l’ID du sous-compte (**Paramètres › Profil d’entreprise**).
5. Dans ScaleAIsy, menu **Compte**, onglet **Connexions**, carte **GoHighLevel par API** : colle la clé et
   l’ID, puis **Tester et connecter**. La clé est chiffrée et n’est plus jamais
   affichée, ni à la personne, ni à son équipe, ni aux agents IA.

À la connexion, ScaleAIsy crée tout seul les champs personnalisés « ScaleAIsy · … »
dans le sous-compte. Tous les tunnels actifs envoient alors leurs contacts à
GoHighLevel, à la place de leur lien de notification.

**Le sous-compte appartient à votre client ?** Il peut coller lui-même sa clé,
sans compte ScaleAIsy : voir [le lien de connexion CRM](../zoho/README.md#le-crm-appartient-à-votre-client)
(outil `lien_connexion_crm`).

## 4. Ce que ScaleAIsy envoie

- **Contact** créé ou mis à jour (e-mail, téléphone, nom), sans doublon.
- **Tag `scaleaisy`**, posé en dernier, quand tout est rempli. Il est retiré puis
  reposé si le prospect refait un tunnel : autorise la ré-entrée dans tes workflows.
- **Note d’analyse** sur le contact.
- **Champs « ScaleAIsy · … »**, en 4 familles : Qualif, Situation, Engagement,
  Tech. Les plus utiles pour les workflows :

| Champ | Contenu |
| --- | --- |
| `ScaleAIsy · Tech · Clé de décision` | `qualified:interesting`, `qualified:low_interest`, `qualified:not_interesting`, `undetermined` ou `disqualified` |
| `ScaleAIsy · Qualif · Niveau` | la même décision, en clair |
| `ScaleAIsy · Qualif · Score` | score sur 100 |
| `ScaleAIsy · Situation · Synthèse IA` | à mettre dans la notification du closer |
| `ScaleAIsy · Situation · Réponses` | toutes les questions et réponses du prospect |
| `ScaleAIsy · Situation · Réponses qualification` | questions hors vidéo seulement, à mettre en premier |
| `ScaleAIsy · Situation · Réponses VSL` | questions de la VSL qui ont reçu une réponse |
| `ScaleAIsy · Tech · Test` | `Oui` pour une réponse de test |
| `ScaleAIsy · Tech · Lien du dossier` | lien vers le dossier du prospect dans ScaleAIsy |

La liste complète, avec le contenu, le format et les valeurs de chaque champ, est
dans [`champs.md`](champs.md) : à donner tel quel à un agent IA qui lit GoHighLevel
sans accès à ScaleAIsy. `connexion_ghl` la renvoie aussi (`champs`).

**Moment de l’envoi** : si le tunnel a un calendrier, le contact part dès
l’ouverture du calendrier, analysé, pour que tout soit prêt avant le RDV ; il est
mis à jour à la fin si le prospect répond à d’autres questions.

## 5. Ce que ScaleAIsy relève (toutes les 15 minutes)

- **RDV** pris dans les calendriers du sous-compte.
- **Présence** : RDV au statut « showed » (présent).
- **Vente** : **premier paiement réussi** du contact dans GoHighLevel (Paiements ›
  Transactions), après sa réponse au tunnel, d’un montant au moins égal au
  **montant minimum d’une vente** du compte. Montant et remboursements suivent les
  transactions.

**Montant minimum d’une vente (obligatoire).** Le relevé voit tous les paiements du
sous-compte : un livre à 11 € ou un petit produit serait compté comme vente. Dès que
la connexion est faite, demande à la personne sous quel montant un paiement n’est pas
une vraie vente, et enregistre-le avec `configurer_compte` (`montant_min_vente`).
Sans valeur, 100 € s’appliquent ; tant qu’il n’est pas renseigné, la création et la
publication de tunnels sont bloquées.

Un workflow de remontée vers ScaleAIsy devient donc inutile. Les opportunités ne
sont pas lues : une opportunité marquée **Gagnée** ne compte pas comme vente. Si
la personne encaisse hors de GoHighLevel (paiement direct, virement…), ses ventes
n’apparaîtront pas dans ScaleAIsy par ce relevé : dis-le lui.
