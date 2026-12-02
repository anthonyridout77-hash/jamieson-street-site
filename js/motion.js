// Scroll behaviour: the header turns solid past the hero, and the Queenslander story swaps its pinned image per step.
const head = document.querySelector('.site-head'), hero = document.querySelector('.hero');
if (head && hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => head.classList.toggle('is-solid', !e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
}
const figs = [...document.querySelectorAll('.story-fig')];
const steps = [...document.querySelectorAll('.story .step')];
if (figs.length && steps.length && 'IntersectionObserver' in window) {
  const show = n => { figs.forEach(f => f.classList.toggle('is-on', f.dataset.step === n)); steps.forEach(s => s.classList.toggle('is-on', s.dataset.step === n)); };
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && show(e.target.dataset.step)), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
  show('0');
}
