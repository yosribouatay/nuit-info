# Musée 2046 — voyage dans le temps

## Lancer
Node.js 20.19+ ou 22.12+ requis.

    npm ci
    npm run dev

Ouvrir l'adresse affichée (http://localhost:5173).

## Voix-off enregistrée (facultatif)
Déposer dans `public/voice/` des fichiers `.mp3` ou `.wav` nommés :
`depart`, `repair`, `menafrivac`, `brouillard`, `seuil`, `aquatoit`, `clinique`, `atelier`, `shock`, `voice-on`.
Sans fichier, la voix de synthèse du navigateur est utilisée.

## Modifier les textes
`src/content.js` : arrêts du voyage, filières, phrases du guide, mots reconnus.

## À savoir
- `speechSynthesis` : la voix dépend du système ; les pulsations sont alors simulées.
- Reconnaissance vocale : absente de certains navigateurs ; Chrome envoie l'audio à un service en ligne.
- Le micro exige `localhost` ou HTTPS.
- Le lien « Voir la fiche » ouvre le musée PHP : adresse réglable dans `.env`.

## Commandes
Défiler : voyager. Clic maintenu : turbo. Boutons Santé, Environnement, Technologie : sauter à la filière.
La 3D est dans `src/components/` : `Rocket.jsx` (fusée), `Emblems.jsx` (emblèmes), `Scene3D.jsx` (tunnel).
