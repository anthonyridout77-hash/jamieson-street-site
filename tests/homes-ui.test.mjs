import { chromium } from './pw.mjs';
import { serve } from './serve.mjs';
const srv = await serve(); const browser = await chromium.launch();
let failed = 0; const check = (ok, msg) => { if (!ok) { failed++; console.log('FAIL', msg); } };
try {
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const tag = vp.width + 'px';
    const page = await browser.newPage({ viewport: vp, reducedMotion: 'reduce' });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(srv.url, { waitUntil: 'load' });
    const rows = page.locator('#homes-list [data-id]');
    await rows.first().waitFor({ timeout: 3000 }).catch(() => {});
    check(await rows.count() === 7, `${tag}: 7 residences (${await rows.count()})`);
    const ids = await rows.evaluateAll(rs => rs.map(r => r.dataset.id));
    check(JSON.stringify(ids) === JSON.stringify(['G01','101','102','103','201','202','203']), `${tag}: order ${ids}`);
    const txt = l => l.evaluate(e => e.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' '));
    const listText = await txt(page.locator('#homes-list'));
    for (const s of ['231', '139', 'E/N/W', 'Ground', 'Level 2']) check(listText.includes(s), `${tag}: schedule shows ${s}`);

    const open101 = page.locator('#homes-list button[data-id="101"]');
    await open101.click();
    const sheet = page.locator('#home-sheet');
    check(await sheet.evaluate(d => d.open), `${tag}: sheet opens`);
    const st = await txt(sheet);
    for (const s of ['231 m²', 'E/N/W', '261 m²', 'The Queenslander home', 'Level 1', 'Indicative, from DA drawings']) check(st.includes(s), `${tag}: sheet shows ${s}`);
    check(/Bedrooms\s*4/.test(st), `${tag}: 4 bedrooms`);
    check(await sheet.locator('img[src$="plan-101.webp"]').count() === 1, `${tag}: plan image`);
    check(await page.locator('#home-select').inputValue() === '101', `${tag}: home-select 101`);
    check((await txt(page.locator('#sticky-register'))).includes('Enquire about 101'), `${tag}: sticky label`);
    await page.keyboard.press('Escape');
    check(!(await sheet.evaluate(d => d.open)), `${tag}: Esc closes`);
    check(await page.evaluate(() => document.activeElement?.dataset?.id) === '101', `${tag}: focus returns`);

    await page.locator('#homes-list button[data-id="G01"]').focus();
    await page.keyboard.press('Tab');
    const next = await page.evaluate(() => document.activeElement?.dataset?.id);
    check(next === '101', `${tag}: Tab moves to next residence (${next})`);
    await page.keyboard.press('Enter');
    check(await sheet.evaluate(d => d.open), `${tag}: Enter opens`);
    await page.locator('#sheet-register').click();
    check(!(await sheet.evaluate(d => d.open)), `${tag}: register closes sheet`);
    check(await page.locator('#home-select').inputValue() === '101', `${tag}: select kept`);
    await page.waitForTimeout(300);
    check(Math.abs(await page.locator('#register').evaluate(e => e.getBoundingClientRect().top)) < 200, `${tag}: scrolled to form`);
    check(await page.evaluate(() => document.activeElement?.id) === 'f-first', `${tag}: focus first name`);
    const ev = await page.evaluate(() => new Promise(r => { document.addEventListener('home:selected', e => r(e.detail.id), { once: true }); window.openHome('G01'); }));
    check(ev === 'G01', `${tag}: home:selected`);
    check(await page.evaluate(() => document.documentElement.scrollWidth) <= vp.width, `${tag}: no sideways scroll`);
    check(errors.length === 0, `${tag}: no page errors (${errors.join('; ')})`);
    await page.close();
  }
} finally { await browser.close(); srv.close(); }
console.log(failed ? `homes-ui: ${failed} failed` : 'homes-ui: all passed'); process.exit(failed ? 1 : 0);
