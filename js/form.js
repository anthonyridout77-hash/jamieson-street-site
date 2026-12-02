// Register-interest forms (quick strip + full form) posting to Formspree, plus the phone sticky bar.
import { FORMSPREE_ID } from './config.js';

const $ = id => document.getElementById(id);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEST_MODE = !FORMSPREE_ID;
const timeoutMs = () => window.FORM_TIMEOUT_MS || 15000;
const endpoint = () => `https://formspree.io/f/${encodeURIComponent(FORMSPREE_ID)}`;

function setError(input, msg) {
  const holder = input.type === 'checkbox' ? input.closest('label') : input;
  const id = `${input.form?.id || 'form'}-${input.name}-err`;
  let p = document.getElementById(id);
  if (!msg) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); p?.remove(); return; }
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', id);
  if (!p) { p = Object.assign(document.createElement('p'), { id, className: 'field-err full' }); holder.after(p); }
  p.textContent = msg;
}

function validate(form, rules) {
  let first = null;
  for (const [name, test] of rules) {
    const input = form.elements[name];
    const msg = test(input);
    setError(input, msg);
    if (msg && !first) first = input;
  }
  first?.focus();
  return !first;
}

const required = msg => i => i.value.trim() ? '' : msg;
const email = i => !i.value.trim() ? 'Enter your email address so we can reply.' : EMAIL.test(i.value.trim()) ? '' : 'Enter an email like name@example.com.';
const consent = i => i.checked ? '' : 'Tick the box to agree to the collection notice.';

function payload(form, source) {
  const v = n => (form.elements[n]?.value ?? '').trim();
  const box = n => form.elements[n]?.checked ? 'yes' : 'no';
  const home = source === 'full-form' ? v('home') : ($('home-select').value || '');
  return {
    first_name: v('first_name'), last_name: v('last_name'), email: v('email'), phone: v('phone'),
    buyer_type: form.querySelector('input[name=buyer_type]:checked')?.value || '',
    home, bedrooms: v('bedrooms'), call_me: box('call_me'), inspect: box('inspect'), message: v('message'),
    consent: box('consent'), source, _subject: `Jamieson Street enquiry: ${home || 'general'}`, _gotcha: v('_gotcha'),
  };
}

function say(statusEl, kind, text, retry) {
  statusEl.className = `form-msg is-${kind}`;
  statusEl.replaceChildren(document.createTextNode(text));
  if (retry) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-line retry', textContent: 'Try again' });
    b.addEventListener('click', retry);
    statusEl.append(' ', b);
  }
}

async function send(form, statusEl, data) {
  const btn = form.querySelector('button[type=submit]');
  if (TEST_MODE) { say(statusEl, 'test', 'Test mode: not sent. Add the Formspree form ID to go live.'); return; }
  if (data._gotcha) { say(statusEl, 'ok', "Thanks, we've got your details."); return; } // bot: pretend success
  btn.disabled = true;
  say(statusEl, 'busy', 'Sending…');
  const retry = () => form.requestSubmit(); // re-validates and sends what is in the form now
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs());
  try {
    const res = await fetch(endpoint(), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: ctl.signal,
    });
    if (res.status >= 400 && res.status < 500) {
      const detail = await res.json().then(j => (j.errors || []).map(e => e.message).filter(Boolean).join('; ')).catch(() => '');
      say(statusEl, 'error', `We couldn't send your details${detail ? ` (${detail})` : ''}. Check them and try again.`, retry);
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    say(statusEl, 'ok', "Thanks, we've got your details. We'll be in touch.");
    form.dataset.sent = '1';
  } catch {
    say(statusEl, 'error', "We couldn't send your details. Check your connection, then try again.", retry);
  } finally {
    clearTimeout(timer);
    btn.disabled = false;
  }
}

function wire(form, statusEl, source, rules) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(form, rules)) { say(statusEl, 'error', 'Check the highlighted fields.'); return; }
    send(form, statusEl, payload(form, source));
  });
  // Clear a field's error as soon as it's fixed.
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid')) { const r = rules.find(([n]) => n === e.target.name); if (r && !r[1](e.target)) setError(e.target, ''); } });
  form.addEventListener('change', e => { if (e.target.type === 'checkbox' && e.target.checked && e.target.getAttribute('aria-invalid')) setError(e.target, ''); });
  form.querySelector('button[type=submit]').disabled = false;
  form.dataset.ready = '1';
}

wire($('register-form'), $('form-status'), 'full-form',
  [['first_name', required('Enter your first name.')], ['email', email], ['consent', consent]]);
wire($('quick-form'), $('quick-status'), 'quick-strip',
  [['first_name', required('Enter your name.')], ['email', email], ['consent', consent]]);

// Phone sticky bar: shown between the hero and the register section, never over the form.
const sticky = $('sticky-register');
if (sticky && 'IntersectionObserver' in window) {
  const seen = new Map();
  const update = () => sticky.classList.toggle('is-shown', ![...seen.values()].some(Boolean));
  const io = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); update(); });
  [document.querySelector('.hero'), $('register'), document.querySelector('.foot')].forEach(t => t && (seen.set(t, true), io.observe(t)));
}
