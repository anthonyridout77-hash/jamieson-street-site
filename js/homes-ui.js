// The seven lit windows: diagram, list, filters and the home sheet.
import { HOMES, LEVELS, filterHomes } from './homes.js';

const $ = id => document.getElementById(id);
const diagram = $('homes-diagram'), list = $('homes-list'), sheet = $('home-sheet');
const fBeds = $('filter-beds'), fLevel = $('filter-level'), count = $('homes-count'), reset = $('homes-reset');
const select = $('home-select'), stickyLabel = $('sticky-label');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(HOMES.map(h => [h.id, h]));
const m2 = n => `${n} m²`;
let current = null, opener = null;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = v) : k.startsWith('data-') || k.startsWith('aria-') ? e.setAttribute(k, v) : (e[k] = v);
  e.append(...kids);
  return e;
}

function render() {
  for (const level of LEVELS) {
    const homes = HOMES.filter(h => h.level === level);
    const wins = el('div', { class: 'wins' });
    for (const h of homes) {
      wins.append(el('button', {
        type: 'button', class: 'win' + (h.type === 'House' ? ' is-house' : '') + (reduced ? '' : ' is-off'),
        'data-id': h.id, 'aria-label': `${h.id}, ${h.name}, ${h.level}, ${h.beds} bedrooms, ${m2(h.internal)} inside`,
      }, el('span', { class: 'wid' }, h.id), el('span', { class: 'wmeta' }, `${h.beds} bed, ${m2(h.internal)}`)));
    }
    if (level === 'Ground') wins.append(el('div', { class: 'carpark', 'aria-hidden': 'true' }, 'Car park'));
    diagram.append(el('div', { class: 'floor' + (level === 'Ground' ? ' ground' : '') },
      el('span', { class: 'floor-label' }, level), wins));
  }
  diagram.append(el('span', { class: 'street', 'aria-hidden': 'true' }, 'Jamieson Street'));

  for (const h of HOMES) {
    list.append(el('li', { 'data-id': h.id }, el('button', { type: 'button', 'data-id': h.id },
      el('span', { class: 'rid' }, h.id),
      el('span', {}, el('span', { class: 'rname' }, h.name),
        el('span', { class: 'rmeta' }, `${h.level}, ${h.beds} bed, ${h.baths} bath, ${h.cars} car, ${h.aspect} aspect`)),
      el('span', { class: 'rsize' }, m2(h.internal)))));
  }
}

function lightUp() {
  const wins = [...diagram.querySelectorAll('.win.is-off')];
  if (!wins.length) return;
  const go = () => wins.forEach((w, i) => setTimeout(() => w.classList.remove('is-off'), 140 * i));
  if (!('IntersectionObserver' in window)) return go();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { threshold: .35 });
  io.observe(diagram);
}

function applyFilters() {
  const beds = fBeds.value || null, level = fLevel.value || null;
  const shown = new Set(filterHomes(HOMES, { beds, level }).map(h => h.id));
  diagram.querySelectorAll('.win').forEach(w => w.classList.toggle('is-dim', !shown.has(w.dataset.id)));
  list.querySelectorAll('li').forEach(li => { li.hidden = !shown.has(li.dataset.id); });
  count.textContent = `Showing ${shown.size} of ${HOMES.length}`;
  reset.hidden = !(beds || level);
}

function fill(h) {
  $('sheet-level').textContent = h.type === 'House' ? `${h.level}, the house` : `${h.level}, apartment type ${h.type}`;
  $('sheet-title').textContent = h.type === 'House' ? `${h.id}, ${h.name}` : h.name === `Home ${h.id}` ? h.name : `${h.id}, ${h.name}`;
  $('sheet-note').textContent = h.note;
  const facts = [['Bedrooms', h.beds], ['Bathrooms', h.baths], ['Car spaces', h.cars], ['Aspect', h.aspect],
    ['Inside', m2(h.internal)], [h.outdoorLabel, m2(h.outdoor)], ['Total', m2(h.total)], ['Level', h.level]];
  $('sheet-facts').replaceChildren(...facts.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, String(v)))));
  $('sheet-plan').replaceChildren(
    el('img', { src: h.plan, alt: `Floor plan of home ${h.id}`, loading: 'eager', decoding: 'async' }),
    el('figcaption', {}, 'Indicative, from DA drawings. Not to scale.'));
}

function choose(id) {
  select.value = id;
  if (stickyLabel) stickyLabel.textContent = `Register interest in ${id}`;
  diagram.querySelectorAll('.win').forEach(w => w.classList.toggle('is-sel', w.dataset.id === id));
  list.querySelectorAll('li').forEach(li => li.classList.toggle('is-sel', li.dataset.id === id));
  document.dispatchEvent(new CustomEvent('home:selected', { detail: { id } }));
}

export function openHome(id, from = null) {
  const h = byId[id];
  if (!h) return;
  current = id;
  opener = from || document.activeElement;
  fill(h);
  choose(id);
  if (!sheet.open) sheet.showModal();
  $('sheet-close').focus();
}
window.openHome = openHome;

function closeSheet(returnFocus = true) {
  if (sheet.open) sheet.close();
  if (returnFocus && opener && document.contains(opener)) opener.focus();
}

function goRegister() {
  closeSheet(false);
  const form = $('register');
  form.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  $('f-first').focus({ preventScroll: true });
}

render();
applyFilters();
if (!reduced) lightUp();

diagram.addEventListener('click', e => { const b = e.target.closest('.win'); if (b) openHome(b.dataset.id, b); });
list.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) openHome(b.dataset.id, b); });
fBeds.addEventListener('change', applyFilters);
fLevel.addEventListener('change', applyFilters);
reset.addEventListener('click', () => { fBeds.value = ''; fLevel.value = ''; applyFilters(); fBeds.focus(); });
$('sheet-close').addEventListener('click', () => closeSheet());
$('sheet-register').addEventListener('click', goRegister);
// Esc fires 'cancel' then 'close'; return focus to whatever opened the sheet.
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
// Click on the backdrop (outside the sheet's box) closes it.
sheet.addEventListener('click', e => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeSheet();
});
// Choosing a home in the form's own dropdown also updates the sticky bar and diagram.
select.addEventListener('change', () => { if (select.value) choose(select.value); else if (stickyLabel) stickyLabel.textContent = 'Register interest'; });
