export const MUSEE_URL = import.meta.env.VITE_MUSEE_URL || 'http://127.0.0.1:8000';

/** Les filières : chacune a ses couleurs et son emblème 3D. */
export const FIELDS = {
  depart: { name: 'Départ', color: '#ffc857', glow: '#ff7a45' },
  sante: { name: 'Santé', color: '#ff4f81', glow: '#ff9a6b' },
  environnement: { name: 'Environnement', color: '#2ff0a6', glow: '#23c8ff' },
  technologie: { name: 'Technologie', color: '#7c6bff', glow: '#3fd8ff' },
  seuil: { name: 'Seuil', color: '#ffc857', glow: '#fff1c2' },
};

/** Les arrêts du voyage, dans l'ordre chronologique. */
export const STATIONS = [
  {
    id: 'depart', year: 2006, field: 'depart', title: 'Embarquement',
    intro: 'Faites défiler pour allumer les réacteurs. À chaque arrêt, un problème devient une solution.',
    voice: 'Bienvenue à bord. Destination : deux mille quarante-six. Faites défiler pour allumer les réacteurs.',
  },
  {
    id: 'repair', year: 2009, field: 'technologie', title: 'Le premier Repair Café', slug: 'repair-cafe',
    before: 'Des objets réparables partaient à la poubelle, faute d’aide.',
    after: 'Des bénévoles aident à réparer. L’idée est devenue un mouvement international.',
    voice: 'Deux mille neuf, Amsterdam. Au lieu de jeter, on répare ensemble.',
  },
  {
    id: 'menafrivac', year: 2010, field: 'sante', title: 'MenAfriVac', slug: 'menafrivac',
    before: 'Des épidémies de méningite A frappaient l’Afrique, du Sénégal à l’Éthiopie.',
    after: 'Un vaccin conçu pour l’Afrique. Les épidémies de méningite A y ont été éliminées.',
    voice: 'Deux mille dix, Burkina Faso. Un vaccin fait reculer la méningite A.',
  },
  {
    id: 'brouillard', year: 2016, field: 'environnement', title: 'L’eau du brouillard', slug: 'eau-de-brouillard',
    before: 'La plupart des femmes passaient plus de trois heures par jour à chercher de l’eau.',
    after: 'Des filets captent le brouillard et l’eau arrive à plus de 400 personnes.',
    voice: 'Deux mille seize, Maroc. Le brouillard devient de l’eau.',
  },
  {
    id: 'seuil', year: 2026, field: 'seuil', title: 'Vous franchissez le seuil',
    intro: 'Derrière vous, des faits documentés. Devant vous, des scénarios imaginés par l’équipe.',
    voice: 'Deux mille vingt-six. Attention : à partir d’ici, tout est imaginé.',
  },
  {
    id: 'aquatoit', year: 2042, field: 'environnement', title: 'AquaToit', slug: 'aquatoit',
    before: 'À Sousse, le jardin d’une école séchait chaque été.',
    after: 'Un toit récupère l’humidité de l’air et le jardin reste vert.',
    voice: 'Deux mille quarante-deux, Sousse. Un toit boit l’air pour arroser un jardin.',
  },
  {
    id: 'clinique', year: 2044, field: 'sante', title: 'La clinique itinérante', slug: 'clinique-itinerante',
    before: 'Des habitants de villages éloignés renonçaient à consulter.',
    after: 'Une équipe mobile assure les consultations et un suivi régulier.',
    voice: 'Deux mille quarante-quatre. La clinique vient jusqu’au village.',
  },
  {
    id: 'atelier', year: 2046, field: 'technologie', title: 'L’atelier des pièces introuvables', slug: 'atelier-pieces',
    before: 'Un appareil était jeté parce qu’une seule pièce n’existait plus.',
    after: 'Un atelier de quartier fabrique la pièce à la demande.',
    voice: 'Deux mille quarante-six. La pièce introuvable naît au coin de la rue. Vous êtes arrivé.',
  },
];

export const statusOf = (station) => (station.year > 2026 ? 'Futur imaginé' : station.slug ? 'Réussite réelle' : '');

export const LINES = {
  shock: 'Turbo temporel.',
  voiceOn: 'La voix du guide est réactivée.',
};

const first = (field) => STATIONS.findIndex((s) => s.field === field);

/** Commandes vocales : un mot reconnu pilote la fusée. */
export const REPLIES = [
  { keys: ['santé', 'soin', 'médecin', 'vaccin'], text: 'Cap sur la santé.', station: first('sante') },
  { keys: ['environnement', 'eau', 'nature'], text: 'Cap sur l’environnement.', station: first('environnement') },
  { keys: ['technologie', 'réparer', 'machine'], text: 'Cap sur la technologie.', station: first('technologie') },
  { keys: ['futur', 'avenir', '2046', 'demain'], text: 'Destination finale : le futur imaginé.', station: STATIONS.length - 1 },
  { keys: ['départ', 'retour', 'début', '2006'], text: 'Retour à la base.', station: 0 },
  { keys: ['bonjour', 'salut', 'milo'], text: 'Bonjour, ici Milo, votre copilote.' },
];
export const FALLBACK_REPLY = 'Dites santé, environnement, technologie ou futur pour piloter la fusée.';
