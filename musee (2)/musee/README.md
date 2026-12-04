# Musée du temps 2006 → 2046

> ATTENTION : les visuels de `assets/brandak/` sont PROVISOIRES. Ils ne viennent pas de Brandak.
> Les remplacer avant de rendre le défi.

## Fonctions
- Curseur temporel de 2006 à 2046 (vert : réel, violet : imaginé).
- « Ma réussite de 2046 » : le visiteur crée sa salle et la télécharge (elle reste sur son appareil).
- Audioguide avec la voix du navigateur (dépend de l'appareil).

## Mise en ligne
1. Déposer le dossier `musee` sur le site.
2. Dans `index.html`, remplacer les 3 `https://VOTRE-SITE/musee/` par la vraie adresse.
3. Tester avec `https://` (le téléchargement du passeport ne marche pas en ouvrant le fichier localement).

## Où placer les exports Brandak (`assets/brandak/`)
| Fichier | Taille | Usage | Type de design à chercher |
|---|---|---|---|
| onboarding | 640×320 | Accueil | bienvenue, présentation, lancement |
| vide | 480×300 | Recherche sans résultat | annonce, message court |
| aide | 480×220 | Aide et raccourcis | mode d'emploi, infographie |
| passeport | 1000×620 | Détournement | badge, billet, carte de participant |
| partage (-> `../og.png`) | 1200×630 | Aperçu du lien | bannière, carte de partage |

- Export SVG : garder le même nom de fichier.
- Export PNG : copier le .png ici et changer l'extension dans `index.html` (et dans `app.js` pour le passeport).
- Image de partage : remplacer `assets/og.png` (PNG 1200×630).
- Passeport : laisser libre la zone sous le titre, le nom et les tampons s'y dessinent (y = 160 à 590).

## Détournement principal
Un design de badge ou d'événement devient le **Passeport temporel** : le visiteur tamponne les 15 époques,
écrit son prénom et télécharge sa carte. Vert = réel, violet = imaginé.

## Note pour le jury (à utiliser SEULEMENT après intégration ; compléter les crochets)
**Designs retenus.** Nous avons choisi [nombre] designs du pack Brandak, chacun pour un besoin précis :
- [nom du design] à l'accueil : distinguer le réel (2006-2026) de l'imaginé (2027-2046).
- [nom] quand une recherche ne donne rien : proposer de revenir aux salles.
- [nom] dans l'aide : montrer les raccourcis clavier.
- [nom] pour le partage du lien : présenter le musée avant le clic.

**Détournement.** [nom], prévu pour [usage d'origine], devient un Passeport temporel personnalisable et
téléchargeable. Il donne un but à la visite.

**Cohérence.** Couleurs : fond #050a22, cartes #17163a, or #ffd166, vert #7cf29c, violet #c4a8ff.
Typographie : Poppins si installée, sinon la police système. Angles : 16 px. Logo : fusée.
Adaptations faites aux designs Brandak : [couleurs, textes, recadrage].
