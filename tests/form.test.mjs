import { chromium } from './pw.mjs';
import { serve } from './serve.mjs';
const srv = await serve(); const browser = await chromium.launch();
let failed = 0; const check = (ok, msg) => { if (!ok) { failed++; console.log('FAIL', msg); } };
const FS = /formspree\.io/;
async function open({ id = 'testid', status = 200, vp = { width: 1280, height: 900 }, timeoutMs = null } = {}) {
  const page = await browser.newPage({ viewport: vp, reducedMotion: 'reduce' });
  if (timeoutMs) await page.addInitScript(ms => { window.FORM_TIMEOUT_MS = ms; }, timeoutMs);
  const sent = [];
  await page.route(FS, async r => {
    sent.push({ url: r.request().url(), body: JSON.parse(r.request().postData() || '{}'), headers: r.request().headers() });
    if (status === 'down') return r.abort('failed');
    if (status === 'hang') return; // never answer
    if (status === 422 && sent.length > 1) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    await r.fulfill({ status, contentType: 'application/json', body: status === 200 ? '{"ok":true}' : status === 422 ? '{"errors":[{"field":"email","message":"should be an email"}]}' : '{"errors":[{"message":"Server error"}]}' });
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|formspree\.io)/, r => r.abort());
  await page.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `export const FORMSPREE_ID = ${JSON.stringify(id)};` }));
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(srv.url, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('register-form')?.dataset.ready === '1');
  return { page, sent, errors };
}
const status = p => p.locator('#form-status').innerText();
async function fillFull(page) {
  await page.fill('#f-first', 'Test'); await page.fill('#f-last', 'Buyer');
  await page.fill('#f-email', 'test@example.com'); await page.fill('#f-phone', '0400 000 000');
  await page.check('input[name=buyer_type][value=Investor]', { force: true });
  await page.selectOption('#home-select', '101'); await page.selectOption('#f-beds', '4');
  await page.check('input[name=call_me]'); await page.fill('#f-msg', 'Hello');
}
try {
  { // validation
    const { page, sent } = await open();
    await page.fill('#f-first', 'Test');
    await page.click('#register-form button[type=submit]');
    check(sent.length === 0, 'no request when invalid');
    check(await page.locator('#f-email[aria-invalid=true]').count() === 1, 'email marked invalid');
    check((await page.locator('#register-form').innerText()).includes('Enter your email'), 'email error text');
    check((await page.locator('#register-form').innerText()).includes('Tick the box'), 'consent error text');
    await page.fill('#f-email', 'not-an-email');
    await page.click('#register-form button[type=submit]');
    check(sent.length === 0, 'no request with bad email');
  }
  { // success
    const { page, sent, errors } = await open();
    await fillFull(page);
    await page.check('#register-form input[name=consent]');
    await page.click('#register-form button[type=submit]');
    await page.waitForTimeout(300);
    check(sent.length === 1, `one request (${sent.length})`);
    const b = sent[0]?.body || {};
    check(sent[0]?.url === 'https://formspree.io/f/testid', 'endpoint');
    check(sent[0]?.headers.accept === 'application/json', 'accept header');
    const want = { first_name: 'Test', last_name: 'Buyer', email: 'test@example.com', phone: '0400 000 000', buyer_type: 'Investor', home: '101', bedrooms: '4', call_me: 'yes', inspect: 'no', message: 'Hello', consent: 'yes', source: 'full-form', _subject: 'Jamieson Street enquiry: 101', _gotcha: '' };
    for (const [k, v] of Object.entries(want)) check(b[k] === v, `field ${k}=${JSON.stringify(b[k])}`);
    check((await status(page)).includes("Thanks, we've got your details."), 'success text');
    check(errors.length === 0, `no page errors ${errors}`);
  }
  for (const mode of [500, 'down']) { // failure keeps values, offers retry
    const { page, sent } = await open({ status: mode });
    await fillFull(page); await page.check('#register-form input[name=consent]');
    await page.click('#register-form button[type=submit]');
    await page.waitForTimeout(300);
    const s = await status(page);
    check(/couldn't send/i.test(s), `${mode}: error text (${s})`);
    check(!s.includes('Thanks'), `${mode}: no false success`);
    check(await page.inputValue('#f-email') === 'test@example.com' && await page.inputValue('#f-msg') === 'Hello', `${mode}: values kept`);
    const retry = page.locator('#form-status button');
    check(await retry.count() === 1, `${mode}: retry button`);
    await retry.click(); await page.waitForTimeout(300);
    check(sent.length === 2, `${mode}: retry sends again (${sent.length})`);
  }
  { // test mode
    const { page, sent } = await open({ id: '' });
    await fillFull(page); await page.check('#register-form input[name=consent]');
    await page.click('#register-form button[type=submit]');
    await page.waitForTimeout(200);
    check(sent.length === 0, 'test mode sends nothing');
    check((await status(page)).includes('Test mode: not sent'), 'test mode text');
  }
  { // quick strip
    const { page, sent } = await open();
    await page.fill('#q-name', 'Quick Person'); await page.fill('#q-email', 'q@example.com');
    await page.click('#quick-form button[type=submit]');
    check(sent.length === 0, 'quick strip needs consent');
    await page.check('#quick-form input[name=consent]');
    await page.click('#quick-form button[type=submit]');
    await page.waitForTimeout(300);
    check(sent.length === 1 && sent[0].body.source === 'quick-strip', 'quick strip source');
    check(sent[0]?.body.first_name === 'Quick Person' && sent[0]?.body.email === 'q@example.com' && sent[0]?.body._subject === 'Jamieson Street enquiry: general', 'quick strip fields');
    check((await page.locator('#quick-status').innerText()).includes("Thanks, we've got your details."), 'quick success');
  }
  { // phone: sticky bar never covers submit
    const { page } = await open({ vp: { width: 390, height: 844 } });
    const btn = page.locator('#register-form button[type=submit]');
    await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    for (const pos of ['center', 'end']) {
      await btn.evaluate((b, p) => b.scrollIntoView({ block: p }), pos); await page.waitForTimeout(500);
      const hit = await btn.evaluate(b => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b === e || b.contains(e); });
      check(hit, `submit not covered (${pos})`);
    }
    await page.evaluate(() => scrollTo(0, document.getElementById('homes').offsetTop)); await page.waitForTimeout(500);
    check(await page.locator('#sticky-register').evaluate(s => s.classList.contains('is-shown')), 'sticky shows mid-page');
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
    check(!(await page.locator('#sticky-register').evaluate(s => s.classList.contains('is-shown'))), 'sticky hidden on hero');
    check(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll');
  }

  { // review fix: consent errors are per form
    const { page, sent } = await open();
    await page.fill('#q-name', 'Q'); await page.fill('#q-email', 'q@example.com');
    await page.click('#quick-form button[type=submit]');
    await page.fill('#f-first', 'Test'); await page.fill('#f-email', 'test@example.com');
    await page.click('#register-form button[type=submit]');
    check(sent.length === 0, 'no request without consent');
    check((await page.locator('#register-form').innerText()).includes('Tick the box'), 'full form shows its own consent error');
    check((await page.locator('#quick-form').innerText()).includes('Tick the box'), 'quick strip keeps its consent error');
    const ids = await page.$$eval('.field-err', es => es.map(e => e.id));
    check(new Set(ids).size === ids.length, `error ids unique (${ids})`);
  }
  { // review fix: 4xx explains, retry revalidates and sends corrected data
    const { page, sent } = await open({ status: 422 });
    await fillFull(page); await page.check('#register-form input[name=consent]');
    await page.click('#register-form button[type=submit]'); await page.waitForTimeout(300);
    const s = await status(page);
    check(!/connection/i.test(s) && /couldn't send/i.test(s), `4xx message does not blame connection (${s})`);
    await page.fill('#f-email', 'fixed@example.com');
    await page.locator('#form-status button').click(); await page.waitForTimeout(300);
    check(sent.length === 2 && sent[1].body.email === 'fixed@example.com', `retry sends corrected email (${sent[1]?.body.email})`);
    check((await status(page)).includes('Thanks'), 'retry succeeds');
  }
  { // review fix: hung request times out with retry
    const { page } = await open({ status: 'hang', timeoutMs: 600 });
    await fillFull(page); await page.check('#register-form input[name=consent]');
    await page.click('#register-form button[type=submit]'); await page.waitForTimeout(1200);
    check(/couldn't send/i.test(await status(page)), 'timeout shows error');
    check(!(await page.locator('#register-form button[type=submit]').isDisabled()), 'submit re-enabled after timeout');
  }
  { // review fix: before JS is ready, forms can't GET personal data into the URL
    const html = await (await fetch(srv.url)).text();
    for (const id of ['register-form', 'quick-form']) {
      const tag = html.match(new RegExp(`<form id="${id}"[^>]*>`))?.[0] || '';
      check(/method="post"/.test(tag), `${id} method=post`);
      const form = html.slice(html.indexOf(tag)); const btn = form.match(/<button[^>]*type="submit"[^>]*>/)?.[0] || '';
      check(/\sdisabled/.test(btn), `${id} submit disabled until script ready`);
    }
  }
} finally { await browser.close(); srv.close(); }
console.log(failed ? `form: ${failed} failed` : 'form: all passed'); process.exit(failed ? 1 : 0);
