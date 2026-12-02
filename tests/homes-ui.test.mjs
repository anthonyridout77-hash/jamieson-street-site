import { chromium } from './pw.mjs';
import { serve } from './serve.mjs';
const srv = await serve(); const browser = await chromium.launch();
let failed = 0; const check = (ok, msg) => { if (!ok) { failed++; console.log('FAIL', msg); } };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(srv.url, { waitUntil: 'load' });
  const wins = page.locator('#homes-diagram .win');
  await wins.first().waitFor({ timeout: 3000 }).catch(() => {});
  check(await wins.count() === 7, `7 windows (${await wins.count()})`);
  check(await page.locator('#homes-list li').count() === 7, '7 list rows');
  const ids = await wins.evaluateAll(ws => ws.map(w => w.dataset.id).sort());
  check(JSON.stringify(ids) === JSON.stringify(['101','102','103','201','202','203','G01']), `window ids ${ids}`);

  // click 101
  const w101 = page.locator('#homes-diagram .win[data-id="101"]');
  await w101.click();
  const sheet = page.locator('#home-sheet');
  check(await sheet.evaluate(d => d.open), 'sheet opens on click');
  const st = await sheet.innerText();
  for (const s of ['231 m²', 'E/N/W', '261 m²', 'The Queenslander home', 'Level 1', 'Indicative, from DA drawings']) check(st.includes(s), `sheet shows ${s}`);
  check(/Bedrooms\s*4/.test(st), 'sheet shows 4 bedrooms');
  check(await sheet.locator('img[src$="plan-101.webp"]').count() === 1, 'plan-101 image');
  await page.waitForTimeout(300);
  check(await sheet.locator('img').evaluate(i => i.naturalWidth > 0), 'plan image loads');
  check(await page.locator('#home-select').inputValue() === '101', 'home-select set to 101 on open');
  check((await page.locator('#sticky-register').innerText()).includes('Register interest in 101'), 'sticky label');
  await page.keyboard.press('Escape');
  check(!(await sheet.evaluate(d => d.open)), 'Esc closes sheet');
  check(await page.evaluate(() => document.activeElement?.dataset?.id) === '101', 'focus returns to window 101');

  // keyboard: Tab from the filter row reaches a window; Enter opens it
  await page.locator('#filter-level').focus();
  let reached = null;
  for (let i = 0; i < 6 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => document.activeElement?.classList.contains('win') ? document.activeElement.dataset.id : null); }
  check(!!reached, 'Tab reaches a window');
  await page.keyboard.press('Enter');
  check(await sheet.evaluate(d => d.open), 'Enter opens sheet');
  check((await page.locator('#sheet-title').innerText()).length > 0, 'sheet has a title');
  await page.keyboard.press('Escape');

  // filters
  await page.selectOption('#filter-beds', '4');
  const lit = await page.locator('#homes-diagram .win:not(.is-dim)').count();
  check(lit === 1, `beds=4 leaves 1 lit window (${lit})`);
  check((await page.locator('#homes-count').innerText()) === 'Showing 1 of 7', 'count 1 of 7');
  check(await page.locator('#homes-list li:not([hidden])').count() === 1, '1 list row visible');
  await page.selectOption('#filter-level', 'Level 2');
  check((await page.locator('#homes-count').innerText()) === 'Showing 0 of 7', 'count 0 of 7');
  const reset = page.locator('#homes-reset');
  check(await reset.isVisible(), 'reset visible at 0');
  await reset.click();
  check((await page.locator('#homes-count').innerText()) === 'Showing 7 of 7', 'reset restores 7');
  check(await page.locator('#homes-diagram .win:not(.is-dim)').count() === 7, 'all lit after reset');
  check(await page.locator('#filter-beds').inputValue() === '' && await page.locator('#filter-level').inputValue() === '', 'filters cleared');
  check(!(await reset.isVisible()), 'reset hidden after reset');

  // list row opens; register button fills the form
  await page.locator('#homes-list button[data-id="203"]').click();
  check((await page.locator('#sheet-title').innerText()).includes('203'), 'row opens 203');
  await page.locator('#sheet-register').click();
  check(!(await sheet.evaluate(d => d.open)), 'register closes sheet');
  check(await page.locator('#home-select').inputValue() === '203', 'home-select = 203');
  await page.waitForTimeout(400);
  const formTop = await page.locator('#register').evaluate(e => e.getBoundingClientRect().top);
  check(Math.abs(formTop) < 200, `scrolled to form (top ${formTop})`);
  check(await page.evaluate(() => document.activeElement?.id) === 'f-first', 'focus moves to first name');
  const ev = await page.evaluate(() => new Promise(r => { document.addEventListener('home:selected', e => r(e.detail.id), { once: true }); window.openHome('G01'); }));
  check(ev === 'G01', 'home:selected event with detail.id');
  check(errors.length === 0, `no page errors (${errors.join('; ')})`);
} finally { await browser.close(); srv.close(); }
console.log(failed ? `homes-ui: ${failed} failed` : 'homes-ui: all passed'); process.exit(failed ? 1 : 0);
