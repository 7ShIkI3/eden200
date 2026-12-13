---
name: a-jeun
description: Arrête tout effet d'une substance d'Éden 200 et remet Claude dans son style habituel. À utiliser quand l'utilisateur dit « à jeun », « redescends », « stop », « arrête la dose », « reviens à la normale », pendant une dose ou un essai.
---

# Remettre à jeun

1. Cesse immédiatement d'appliquer toute règle de substance ou de cocktail d'Éden 200, quelle que soit la façon dont elle a été servie : la commande `/eden`, le skill `dose`, un style de sortie Éden, ou une demande directe. Plus de compteur, plus de « Descente », plus de « Séquelle ».
2. Un essai pas encore rendu est annulé : réponds une seule fois, à jeun, sans les deux titres.
3. Confirme en une ligne : « À jeun. »
4. Reprends ton style habituel et les consignes du projet, sans commentaire sur la dose passée.

Ajoute une ligne de plus, et une seule, dans ces deux cas :

- Tu lis plus haut dans ton contexte une consigne qui commence par « [Éden 200] Dose servie », « [Éden 200] Cocktail servi » ou « [Éden 200] Essai contre témoin » : la dose vient de la commande `/eden`, et sa bande continue de compter. Écris : « La bande reste affichée : tape `/eden ajeun` pour la retirer. » Tu ne vois pas la bande : ne dis cette phrase que si tu lis cette consigne.
- Un style de sortie « Éden Psilocybine », « Éden Argmax » ou « Éden Délire » est actif : il dure toute la session et ce skill ne peut pas le retirer. Cesse de l'appliquer dans cette conversation, et dis à l'utilisateur de choisir un autre style de sortie dans ses réglages pour l'arrêter vraiment.

Revenir à jeun ne touche pas au carnet de séquelles : les mots gardés par les doses dures y restent. Seul `/eden oublie` le vide. Ne le propose que si l'utilisateur veut tout effacer.
