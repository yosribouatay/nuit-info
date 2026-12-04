/** État lu à chaque image par la scène : volontairement hors de React pour éviter les re-rendus. */
export const interaction = {
  pointer: { x: 0, y: 0 },
  target: 0, // arrêt visé (nombre à virgule), donné par le défilement
  position: 0, // position réelle de la fusée, avec inertie
  speed: 0,
  hover: false,
  hold: false,
  charge: 0,
  shockAt: -10,
};

export const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
