// Residence schedule (printed-brochure table) and the home sheet.
import { HOMES } from './homes.js';

const $ = id => document.getElementById(id);
const list = $('homes-list'), sheet = $('home-sheet');
const select = $('home-select'), stickyLabel = $('sticky-label');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(HOMES.map(h => [h.id, h]));
const m2 = n => `${n}\u00a0m²`;
let current = null, opener = null;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = v) : k.startsWith('data-') || k.startsWith('aria-') ? e.setAttribute(k, v) : (e[k] = v);
  e.append(...kids);
  return e;
}

function render() {
  for (const h of HOMES) {
    const label = h.type === 'House' ? h.name : h.id === 'G01' ? h.name : `Type ${h.type}`;
    list.append(el('li', {}, el('button', {
      type: 'button', class: 'row', 'data-id': h.id,
      'aria-label': `${h.id}, ${h.name}, ${h.level}, ${h.beds} bedrooms, ${h.internal} square metres inside. View plan`,
    },
      el('span', { class: 'rid' }, h.id, el('small', {}, label)),
      el('span', { class: 'c' }, h.level), el('span', { class: 'c' }, String(h.beds)),
      el('span', { class: 'c' }, String(h.baths)), el('span', { class: 'c' }, String(h.cars)),
      el('span', { class: 'c' }, h.aspect), el('span', { class: 'c' }, m2(h.internal)),
      el('span', { class: 'c' }, m2(h.outdoor)), el('span', { class: 'c' }, m2(h.total)),
      el('span', { class: 'm' }, `${h.level}, ${h.beds} bed, ${h.baths} bath, ${h.cars} car, ${h.aspect} aspect, ${m2(h.internal)} inside`),
      el('span', { class: 'go' }, 'View plan'))));
  }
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
  if (stickyLabel) stickyLabel.textContent = `Enquire about ${id}`;
  list.querySelectorAll('li').forEach(li => li.classList.toggle('is-sel', li.firstChild.dataset.id === id));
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

list.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) openHome(b.dataset.id, b); });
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
// Choosing a home in the form's own dropdown also updates the sticky bar and schedule.
select.addEventListener('change', () => { if (select.value) choose(select.value); else if (stickyLabel) stickyLabel.textContent = 'Enquire'; });
