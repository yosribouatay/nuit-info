// Améliorations facultatives : le musée fonctionne aussi sans JavaScript.
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Le talon du billet se détache avant l'entrée.
document.querySelector('[data-entrer]')?.addEventListener('click', (e) => {
  if (reduit || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const lien = e.currentTarget;
  lien.closest('[data-billet]').classList.add('composte');
  setTimeout(() => location.assign(lien.href), 480);
});
// Retour arrière : le billet redevient entier.
addEventListener('pageshow', () => document.querySelector('.composte')?.classList.remove('composte'));

// Frise : centrer l'année choisie sur petit écran, avancer avec les flèches.
const frise = document.querySelector('[data-frise]');
if (frise) {
  const courante = frise.querySelector('[aria-current]');
  if (courante) {
    frise.scrollLeft += courante.getBoundingClientRect().left - frise.getBoundingClientRect().left - frise.clientWidth / 2;
  }
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, select, textarea')) return;
    const sel = { ArrowLeft: '[data-prec]', ArrowRight: '[data-suiv]' }[e.key];
    const lien = sel && !frise.contains(e.target) && document.querySelector(sel);
    if (lien) location.assign(lien.href);
  });
}
