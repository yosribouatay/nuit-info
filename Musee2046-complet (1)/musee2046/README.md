# Musée 2046 — Les réussites de l’humanité

Musée virtuel en PHP avec Symfony 6.4 et Twig. Aucune base de données.

## Installer et lancer

Il faut PHP 8.1 ou plus récent et [Composer](https://getcomposer.org).

    composer install
    composer serve

Puis ouvrir http://127.0.0.1:8000

Tests : `composer test`

## Ce que contient le site

| Page | Adresse |
|---|---|
| Entrée et billet | `/` |
| Frise 2006–2046 | `/frise` et `/frise?annee=2042` |
| Salles | `/salles` |
| Fiche d’exposition | `/expositions/aquatoit` |
| Enquête | `/enquete` |
| Histoire du musée | `/histoire` |

## Modifier le contenu

Tout est dans `data/musee.yaml`. Pour ajouter une exposition :

1. Copier un bloc et changer sa clé (par exemple `mon-projet`).
2. Mettre `statut: reel` (avec `sources`) ou `statut: fictif`.
3. Ajouter l’image `public/img/mon-projet.svg`. Pour une photo JPG, adapter l’extension dans
   `templates/_cartes.html.twig` et `templates/exposition.html.twig`.

Les textes de l’enquête sont dans `templates/enquete.html.twig`, ses réponses dans
`src/Controller/EnqueteController.php`.

## Organisation

    src/Controller/   pages et enquête
    src/Service/      lecture du contenu
    templates/        pages Twig
    public/           CSS, JavaScript, polices, illustrations
    data/             expositions
    tests/            tests automatiques

## Mettre en ligne

- Faire pointer le domaine sur le dossier `public/`. Avec Apache, activer `mod_rewrite`.
- Créer `.env.local` avec `APP_ENV=prod` et un `APP_SECRET` long et aléatoire.
- Lancer `composer install --no-dev --optimize-autoloader` puis `php bin/console cache:clear`.
- Après une modification du code ou des pages, relancer `cache:clear`.

Symfony 6.4 reçoit des correctifs de sécurité jusqu’en novembre 2027. Prévoir ensuite le passage à une version plus récente.
