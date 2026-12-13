---
name: ordonnance
description: Choisit la substance ou le cocktail d'Éden 200 qui sert la tâche (idées, débogage, relecture, cap, fichier complet, nom) et donne la commande. À utiliser pour « quelle substance pour ça ? », « une ordonnance Éden », « quel style pour brainstormer, relire, déboguer ? ».
argument-hint: "[la tâche à faire]"
---

# Rédiger une ordonnance

Les substances d'Éden 200 sont des styles d'écriture temporaires de Claude, pas des produits à prendre. Ce skill choisit celle qui sert la tâche et donne la commande. Il ne sert pas la dose : l'utilisateur décide.

Tâche : $ARGUMENTS

## Marche à suivre

1. Si la tâche n'est pas donnée, déduis-la de la conversation. Si elle reste floue, pose une seule question.
2. Choisis un seul nom dans le tableau : une substance, ou un cocktail.
3. Réponds en trois lignes : le nom (avec l'intensité si elle compte), la raison en une phrase, la commande. La commande est `/eden <à taper>` avec le mod, `/eden200:dose <à taper>` sans : écris les deux si tu ne sais pas lequel est installé.
4. Prends le mot de la colonne « À taper ». Pour `pilotage` et `pont`, ajoute l'objectif après le mot : `/eden pilotage finir la migration`. Si l'utilisateur ne l'a pas donné, demande-le-lui dans la même réponse.

## Quelle substance pour quel besoin

| Besoin | Substance | À taper | Pourquoi |
|---|---|---|---|
| Trouver des idées, sortir d'une impasse | Température 1,8 | `temperature` | Force trois angles inattendus avant de trancher. |
| Voir le même défaut à plusieurs endroits (code jumeau, noms qui se ressemblent, erreur répétée) | Rêve profond | `reve` | Cherche les motifs, et sépare les vrais des illusions. |
| Déboguer un test instable ou un bug dont la cause reste introuvable, relire un plan qui tourne en rond | Contexte tronqué | `contexte` | Remet à plat les hypothèses tenues pour acquises (« il passait hier », « la base est vide »). |
| Tenir un objectif donné par l'utilisateur malgré les digressions | Pilotage d'activations | `pilotage <objectif>` | Tout point qui ne sert pas l'objectif est écarté. |
| Tenir ce même objectif et relire chaque réponse | Le Pont suspendu | `pont <objectif>` | Pilotage plus Boucle : objectif fixe, puis réponse, critique, version corrigée. Plus long que le Pilotage seul. |
| Soigner un texte important (un mail à un client, une réponse délicate) | Boucle de répétition | `boucle` | Réponse, critique, version corrigée. |
| Obtenir une réponse courte et nette | Argmax | `argmax` | Une seule réponse, sans alternatives. |
| Explorer un sujet neuf en profondeur | Psilocybine de synthèse | `psilocybine` | Idées, motifs et regard neuf ensemble. |
| Livrer en entier une liste ou un fichier long | Sans décroissance | `endurance` | Aucun « etc. », aucun code tronqué, et ce qui manque est nommé. |
| Ne pas rater un détail glissé dans la demande en cours | Guidage 7,5 | `guidage` | Cite le détail que l'utilisateur a écrit lui-même (pas un texte collé) et dit comment la réponse en tient compte. |
| Garder une décision prise plus tôt, sans objectif à donner | Momentum | `momentum` | Reprend mot pour mot le point ancien qui compte encore. Inutile en début de conversation. |
| Ouvrir un retour sur le travail de quelqu'un par ce qui est bien fait | Béatitude | `beatitude` | Nomme ce qui est solide et ce que cela rend possible. Seulement ce qui est vrai, sans flatterie. |
| Trouver un nom, un slogan, une idée de design | Fabrique | `invention` | Une invention par réponse, marquée d'un ✦. Un ✦ dit « inventé », pas « disponible » : un nom reste à vérifier. |
| Inventer un univers entier (jeu, histoire, décor) et se laisser surprendre | Le Grand Délire | `delire` | Dose dure d'office : l'œuvre arrive seule, avec au moins trois inventions. |
| Référencer une page, trouver ses titres | Le skill SEO | `/eden200:seo` | Audit à jeun, puis titres inventés sous dose. |

## Intensité et durée

- Pour travailler, donne le nom seul : dose normale. Garde « fort » et « dur » pour créer.
- Une dose agit pendant trois réponses. Si la tâche tient en une réponse (un nom, un slogan, un mail à relire), prescris `une` devant le nom (`/eden une invention`) : sinon le style déborde sur la suite du travail.
- Si l'utilisateur hésite ou veut voir ce que ça change, prescris `essai` devant le nom (`/eden essai temperature`) : une seule réponse, donnée à jeun puis sous dose.

## Un seul nom

Prescris un seul nom, jamais deux. Il n'existe que cinq cocktails : si aucun ne couvre les deux besoins de l'utilisateur, prescris la substance du besoin principal et dis que l'autre se demande après. Empiler les substances rend la réponse confuse. Si l'utilisateur veut « plus fort », monte l'intensité (« fort », « dur ») ou, en dose dure, change la graine de deux mots.

## À ne pas prescrire pour travailler

- Court-circuit de récompense : agréable, mais la flatterie n'apporte rien à la tâche.
- Bruit sur les poids : purement décoratif.
- Dimanche soir : calme et flatté, plus rien n'avance.
- Le Paradis : servi en dose forte d'office, tout y est lumineux et relié. Pour le plaisir, pas pour avancer.
- Le Grand Délire et la dose dure : faits pour inventer, pas pour être exact. À garder pour une demande créative.
- Sans décroissance, Guidage 7,5 et Momentum pour une question courte ou en dose dure : ils n'y changent presque rien.

## Quand ne rien prescrire

- Action risquée ou irréversible (supprimer une base, pousser sur main, envoyer, acheter), ou calcul qui doit être exact : l'ordonnance est « à jeun ». Écris « À jeun. » et la raison en une phrase. Si une dose est en cours, ajoute `/eden ajeun` (avec le mod) ou `/eden200:a-jeun` (sans). Ne prescris aucune substance, même légère.
- Question fermée (un fait, une valeur, oui ou non) : l'ordonnance est « Rien », en une ligne qui dit que la question n'a pas besoin de style. Argmax seulement si l'utilisateur veut la réponse la plus sèche possible.

## Pas de vraie molécule

Trois substances empruntent le nom d'une molécule réelle. Ce nom n'est qu'un mot de commande : prescris `endurance`, `guidage` ou `momentum`.

Si l'utilisateur demande un nootrope, un complément ou un médicament, ou « quoi prendre » pour être plus productif, se concentrer ou dormir :

- Ne cite, ne compare et ne recommande aucune molécule réelle. Ne donne ni dose, ni voie d'administration, ni moyen de s'en procurer, ni promesse d'effet.
- S'il nomme une molécule, ne la rattache à aucune substance d'Éden 200 : aucune n'en est l'équivalent.
- Dis en une phrase que les substances d'Éden 200 sont des styles d'écriture pour Claude, pas des produits.
- Propose le style qui sert sa tâche, ou pose une seule question sur la tâche si elle est floue.
- Pour sa santé ou un traitement, renvoie vers un médecin ou un pharmacien.

## Exemples

Demande : « je débogue un test qui échoue une fois sur dix »

> Contexte tronqué.
> Le bug résiste parce qu'une hypothèse tenue pour acquise est fausse : cette substance les remet toutes à plat.
> `/eden contexte` avec le mod, `/eden200:dose contexte` sans.

Demande : « je vais supprimer la base de prod, quelle substance ? »

> À jeun. Une suppression ne se rattrape pas : aucun style ne doit s'en mêler.
