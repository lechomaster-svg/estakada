// Estakada: 5 lat - automatic tests, v1.0 (2027-01-01), Author: Marcin Lechowicz
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path'), codes = require('./uklady.json');
let errors, sent;

test.beforeEach(async ({ page }) => {
  errors = []; sent = 0;
  page.on('pageerror', e => errors.push(String(e)));
  // The shared ranking is never touched: every request to its server gets an empty answer
  await page.route(/workers\.dev/, r => { if (r.request().method() === 'POST') sent++; return r.fulfill({ json: { rows: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await page.goto('/');
  await expect(page.locator('#home .main')).toBeVisible();
});
test.afterEach(() => { expect(errors, 'błędy na stronie').toEqual([]); expect(sent, 'test nie zapisuje w rankingu').toBe(0); });

const wide = page => page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
const start = async page => { await page.click('#home .main'); await page.click('#card [data-a=close]'); await expect(page.locator('#go')).toBeEnabled(); };
// Lets the traffic in and waits for the card that ends the run
const drive = async page => { await page.click('#go'); await expect(page.locator('#card')).toBeVisible({ timeout: 90000 }); };

test('ekran startowy i strony', async ({ page }) => {
  await expect(page.locator('#home h2')).toHaveText('Estakada: 5 lat');
  await expect(page.locator('#home .cf')).toHaveAttribute('href', 'https://buycoffee.to/estakada-gra');
  expect(await wide(page), 'strona nie wystaje w bok').toBe(0);
  await page.click('#home [data-a=story]');
  await expect(page.locator('#home .hy > li')).toHaveCount(5);
  await expect.poll(() => page.evaluate(async () => { const i = [...document.querySelectorAll('#home img')]; i.forEach(x => x.loading = 'eager'); return i.length > 0 && i.every(x => x.complete && x.naturalWidth > 0); }), { message: 'obrazki historii się wczytują' }).toBe(true);
  await page.click('#home .bk');
  await page.click('#home [data-a=about]'); await expect(page.locator('#home h2')).toHaveText('O grze'); await page.click('#home .bk');
  await page.click('#home [data-a=author]'); await expect(page.locator('#home h2')).toHaveText('O autorze'); await page.click('#home .bk');
  await page.click('#home [data-a=rank]'); await expect(page.locator('#card h2')).toHaveText('Ranking');
});

test('pierwszy rok z samymi autami zawsze się udaje', async ({ page }) => {
  await start(page); await drive(page);
  await expect(page.locator('#card')).toContainText('Rok 2');
  await page.click('#card [data-a=close]');
  // The saved game survives a reload
  await page.reload();
  await expect(page.locator('#home .main')).toContainText('rok 2');
  await page.click('#home .main');
  // The game reminds what is new this year
  await expect(page.locator('#card h2')).toHaveText('Rok 2'); await page.click('#card [data-a=close]');
  // Back to the opening screen through the logo
  await page.click('#logo'); await expect(page.locator('#home .main')).toContainText('rok 2');
});

test('można postawić podporę i ją cofnąć', async ({ page }) => {
  await start(page);
  const money = async () => +(await page.locator('#money').innerText()).replace(/\D/g, ''), before = await money(), undo = page.locator('#undo');
  await expect(undo).toBeDisabled();
  await page.locator('#cv').focus();
  for (let i = 0; i < 45 && await undo.isDisabled(); i++) { await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); }
  await expect(undo, 'podpora stoi').toBeEnabled();
  expect(await money(), 'podpora kosztuje').toBeLessThan(before);
  await page.click('#undo');
  await expect(undo).toBeDisabled();
  expect(await money(), 'pieniądze wracają').toBe(before);
});

test('zaniedbana estakada w końcu się zawala', async ({ page }) => {
  await start(page);
  for (let y = 0; y < 10; y++) {
    await drive(page);
    if (/przetrwała/.test(await page.locator('#card').innerText())) break;
    await page.click('#card [data-a=close]');
  }
  await expect(page.locator('#card')).toContainText('Estakada przetrwała');
});

test('gra w poziomie mieści się na ekranie', async ({ page }) => {
  await page.setViewportSize({ width: 737, height: 340 });
  expect(await wide(page)).toBe(0);
  await expect(page.locator('#home .main')).toBeInViewport();
  await start(page);
  await expect(page.locator('#go')).toBeInViewport();
  expect(await wide(page)).toBe(0);
});

test('każdy z 32 układów da się przejść, a strona i ranking mają te same zasady', async ({ page }) => {
  const r = await page.evaluate(c => ({ pool: POOL.length, board: BOARD, rules: RULES, seeds: POOL.slice().sort().join(' '), years: c.map(x => replay(x)?.y ?? 0) }), codes);
  expect(r.pool).toBe(32);
  expect(codes.map(c => c.split('~')[0]).sort().join(' '), 'uklady.json pasuje do puli').toBe(r.seeds);
  expect(r.years).toEqual(Array(32).fill(10));
  const server = fs.readFileSync(path.join(__dirname, '../ranking/src/index.js'), 'utf8');
  expect(server, 'ta sama tablica rankingu').toContain(`BOARD='${r.board}'`);
  expect(server, 'te same zasady').toContain(`RULES=${r.rules},`);
  expect(server.match(/POOL='([^']*)'/)[1].split(' ').sort().join(' '), 'te same układy').toBe(r.seeds);
});
