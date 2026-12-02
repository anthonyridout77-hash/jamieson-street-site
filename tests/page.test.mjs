import assert from 'node:assert/strict';
import { chromium } from './pw.mjs';
import { serve } from './serve.mjs';
const srv = await serve(); const browser = await chromium.launch();
let failed = 0; const check = (ok, msg) => { if (!ok) { failed++; console.log('FAIL', msg); } };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  // Block third-party requests (fonts, analytics) so the test is offline-safe.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(srv.url, { waitUntil: 'load' });
  check(await page.locator('meta[name=robots][content="noindex,nofollow"]').count() === 1, 'noindex meta');
  // textContent, not innerText: labels are CSS-uppercased.
  const text = (await page.evaluate(() => document.body.textContent)).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  for (const s of ['65–67 Jamieson Street', '139–231 m²', 'identified as potentially pre-1911', 'East Brisbane',
                   'Harbour Street Development Pty Ltd', "Artist's impression", 'Material palette',
                   'Interior finishes will be announced', 'Formspree', 'Loucas Zahos Architects', 'LAUDink', 'Geocal Constructions'])
    check(text.includes(s), `text contains "${s}"`);
  const bad = text.match(/nine|river view|secure parking|alderley|breathe|luxur|oasis|nestled|century-old/i);
  check(!bad, `no forbidden word (found "${bad?.[0]}")`);
  check(!text.includes('$'), 'no $ in text');
  const unsourced = text.match(/timber batten|deep edges|deep verandahs|raised floors|on foot|walking|short walk/i);
  check(!unsourced, `no unsourced copy (found "${unsourced?.[0]}")`);
  check(/outside Australia/.test(text), 'collection notice mentions overseas storage');
  check(!/Developer\s*Harbour/.test(text), 'Harbour Street labelled seller, not developer');
  for (const id of ['homes-list','home-sheet','register-form','home-select','form-status','sticky-register','facts'])
    check(await page.locator('#' + id).count() === 1, `#${id} exists`);
  // every <figure> with a render image is captioned
  const caps = await page.$$eval('figure.render', fs => fs.map(f => f.querySelector('figcaption')?.textContent || ''));
  check(caps.length >= 5 && caps.every(c => c.includes("Artist's impression")), 'every render captioned');
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 8000 }).catch(() => {});
  const broken = await page.$$eval('img', is => is.filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.currentSrc || i.src));
  check(broken.length === 0, `all images load (${broken.join(', ')})`);
  check(errors.length === 0, `no page errors (${errors.join('; ')})`);
  check(await page.locator('#materials img').count() === 6, 'six material photos');
  check(await page.locator('.sw').count() === 0, 'no drawn CSS swatches');
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  await phone.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await phone.goto(srv.url, { waitUntil: 'load' });
  const sw = await phone.evaluate(() => document.documentElement.scrollWidth);
  check(sw <= 390, `phone scrollWidth ${sw} <= 390`);
  const robots = await (await fetch(srv.url + 'robots.txt')).text();
  check(/Disallow: \//.test(robots), 'robots.txt disallows all');
} finally { await browser.close(); srv.close(); }
console.log(failed ? `page: ${failed} failed` : 'page: all passed'); process.exit(failed ? 1 : 0);
