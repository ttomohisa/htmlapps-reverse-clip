'use strict';
// Real local HTML only; no clipboard, camera or provider permissions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const evidence = path.resolve('test-results/mobile-layout');

async function bounds(locator, width, height, label, vertical = true) {
  const r = await locator.boundingBox();
  assert.ok(r && r.x >= -1 && r.x + r.width <= width + 1 &&
    (!vertical || (r.y >= -1 && r.y + r.height <= height + 1)), label + ': bounds ' + JSON.stringify(r));
}

async function checkPicker(page, {width, height, touch = false, language}) {
  const landscape = touch && height <= 600;
  const hasFallback = width <= 767 || landscape;
  const footerVisible = w => w > 820 && !landscape;
  const brand = page.locator('#brandName');
  await bounds(brand, width, height, 'wordmark');
  assert.equal(await brand.innerText(), language === 'ja' ? '動画逆再生' : 'Reverse Clip');
  assert.ok(await brand.evaluate(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight));
  assert.equal(await page.locator('.app-header #versionBadge, .app-header .brand-meta').count(), 0);
  for (const selector of ['.rc-import-title', '.rc-import-icon']) {
    assert.equal(await page.locator(selector).isVisible(), !hasFallback, selector);
  }
  const pickerHeadings = page.locator('#dropZone').getByRole('heading', {level:3});
  assert.deepEqual(await pickerHeadings.allInnerTexts(),
    hasFallback ? [] : [language === 'ja' ? '動画をここにドロップ' : 'Drop a video here']);
  assert.equal(await page.locator('#dropZone').getAttribute('aria-label'),
    language === 'ja' ? '動画を読み込む' : 'Load a video');
  const [pick, record] = await page.locator('#pickButton, #captureButton').evaluateAll(
    buttons => buttons.map(b => b.getBoundingClientRect().toJSON()));
  assert.ok(Math.abs(pick.width - record.width) <= 1 && Math.abs(pick.height - record.height) <= 1);
  assert.equal(pick.top, record.top);
  const fallback = page.locator('#fileFallbackButton');
  assert.equal(await fallback.isVisible(), hasFallback);
  if (hasFallback) {
    const style = await fallback.evaluate(e => ({
      fontSize: getComputedStyle(e).fontSize, bg: getComputedStyle(e).backgroundColor,
      height: e.getBoundingClientRect().height
    }));
    assert.equal(style.fontSize, '12px');
    assert.equal(style.bg, 'rgba(0, 0, 0, 0)');
    assert.ok(style.height >= 40);
  }
  // Real keyboard order: no visually hidden file input after the buttons.
  await page.locator('#captureButton').focus();
  await page.keyboard.press('Tab');
  if (hasFallback) {
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fileFallbackButton');
    await page.keyboard.press('Tab');
  }
  assert.ok(await page.evaluate(() => !document.activeElement.matches('input[type=file]')));
  if (width === 320 || width === 1360) {
    const actions = [['#pickButton', 'sourceInput']];
    if (hasFallback) actions.push(['#fileFallbackButton', 'fileFallbackInput']);
    for (const [button, input] of actions) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator(button).press('Enter')]);
      assert.equal(await chooser.element().getAttribute('id'), input);
      await chooser.setFiles([]);
    }
  }
  const badge = page.locator('.local-badge');
  assert.equal((await badge.textContent()).trim(), language === 'ja' ? '完全ローカル処理' : 'Fully local processing');
  assert.equal(await badge.isVisible(), footerVisible(width));
  if (await badge.isVisible()) await bounds(badge, width, height, 'badge', false);
  const nav = page.locator('#rcFlowNav');
  assert.equal(await nav.isVisible(), width <= 600);
  if (width <= 600) {
    await nav.scrollIntoViewIfNeeded();
    await bounds(nav, width, height, 'workflow navigation');
  }
  for (const w of [width, 601, 600, width]) {
    await page.setViewportSize({width:w, height});
    assert.equal(await page.locator('body > footer').isVisible(), page.viewportSize().width > 820, 'footer at ' + w);
  }
  await page.evaluate(() => scrollTo({left:0, top:0, behavior:'instant'}));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (width <= 600) await bounds(nav, width, height, 'resized navigation', false);
}

async function checkMetadata(page, file, language) {
  for (const id of ['buildVersion', 'builtAt', 'runtimeModeLabel', 'appLicenseText']) {
    assert.equal(await page.locator('#' + id).count(), 1);
    assert.ok((await page.locator('#helpDialog #' + id).textContent()).trim());
  }
  const mt = file.includes('.mt.');
  assert.match(await page.locator('#runtimeModeLabel').textContent(), mt ? /MT/ : /ST/);
  assert.match(await page.locator('#builtAt').textContent(), /^\d{4}-\d\d-\d\d \d\d:\d\d UTC$/);
  assert.equal(await page.locator('#footerVersion').textContent(), 'v' + await page.locator('#buildVersion').textContent());
  const offline = await page.locator('#helpOffline').textContent();
  assert.match(offline, mt ? /クロスオリジン分離|cross-origin isolation/ : /オフライン|offline/);
  assert.equal(await page.locator('[data-i18n="buildInfo"]').textContent(),
    language === 'ja' ? 'アプリ情報' : 'About this app');
}

async function checkHelp(page, {file, width, height, language}) {
  await checkMetadata(page, file, language);
  const dialog = page.locator('#helpDialog');
  const body = dialog.locator('.dialog-body');
  const about = body.locator('.build-details');
  const summary = about.locator(':scope > summary');
  await page.locator('#helpButton').click();
  await summary.press('Enter');
  assert.ok(await about.evaluate(e => e.open));
  // Synthetic keyboard clicks have (0,0); they are not backdrop clicks.
  await summary.dispatchEvent('click', {clientX:0, clientY:0});
  assert.ok(await dialog.isVisible());
  if (!await about.evaluate(e => e.open)) await summary.press('Enter');
  assert.ok(await about.locator('.about-icon').isVisible());
  for (const details of await about.locator('.license-details').all()) {
    await details.locator('summary').press('Enter');
    assert.ok(await details.evaluate(e => e.open));
  }
  assert.ok((await about.innerText()).includes('GPL-2.0-or-later'));
  await body.evaluate(e => { e.scrollTop = e.scrollHeight; });
  await about.locator('[data-i18n="pagesOnly"]').scrollIntoViewIfNeeded();
  const last = await about.locator('[data-i18n="pagesOnly"]').evaluate(el => {
    const range = document.createRange();
    const last = el.lastChild;
    range.setStart(last, last.length - 1);
    range.setEnd(last, last.length);
    const r = range.getBoundingClientRect();
    let top = 0, bottom = innerHeight;
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowY)) {
        const b = p.getBoundingClientRect();
        top = Math.max(top, b.top);
        bottom = Math.min(bottom, b.bottom);
      }
    }
    return {top:r.top, bottom:r.bottom, clipTop:top, clipBottom:bottom};
  });
  assert.ok(last.top >= last.clipTop - 1 && last.bottom <= last.clipBottom + 1, 'Help end ' + JSON.stringify(last));
  assert.ok(await body.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
  for (const selector of ['.dialog-header', '.dialog-header h2', '#closeHelpButton']) {
    await bounds(dialog.locator(selector), width, height, selector);
  }
  if (file === 'dist/index.html' && [1360, 320].includes(width)) {
    await page.screenshot({path:path.join(evidence, language + '-' + width + '.png')});
  }
  const box = await dialog.boundingBox();
  const point = [[1,1], [width-1,1], [1,height-1], [width-1,height-1]].find(
    ([x,y]) => x < box.x || x > box.x + box.width || y < box.y || y > box.y + box.height);
  assert.ok(point, 'genuine backdrop');
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(...point);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => scrollY), y, 'background locked');
  await page.keyboard.press('Escape');
  assert.ok(!await dialog.isVisible());
  for (const lang of [language === 'ja' ? 'en' : 'ja', language]) {
    await page.locator('#languageButton').click();
    await checkMetadata(page, file, lang);
  }
  await page.locator('#helpButton').click();
  await page.mouse.click(...point);
  assert.ok(!await dialog.isVisible());
  await page.locator('#helpButton').click();
  await page.locator('#closeHelpButton').click();
  assert.ok(!await dialog.isVisible());
}

async function main() {
  fs.mkdirSync(evidence, {recursive:true});
  const cases = [];
  for (const language of ['ja','en']) {
    for (const [width, height, touch = false] of [[1360,900],[601,568],[600,568],[320,568],[393,252],[844,390,true]]) {
      cases.push({file:'dist/index.html', language, width, height, touch});
    }
  }
  cases.push(
    {file:'dist/index.self-extract.html', language:'en', width:360, height:640},
    {file:'reverse-clip.html', language:'ja', width:1360, height:900},
    {file:'dist/index.mt.html', language:'en', width:320, height:568},
    {file:'dist/index.mt.self-extract.html', language:'ja', width:360, height:640}
  );
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXE});
  try {
    for (const item of cases) {
      const {file, language, width, height, touch} = item;
      const context = await browser.newContext({viewport:{width,height}, locale:language,
        hasTouch:touch, isMobile:touch, reducedMotion:'reduce'});
      const page = await context.newPage(), errors = [], requests = [];
      const label = [file, language, width + 'x' + height].join(' ');
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
      try {
        await page.goto(pathToFileURL(path.resolve(file)).href);
        await page.waitForFunction(() => /^\d+\.\d+\.\d+$/.test(document.querySelector('#buildVersion')?.textContent));
        if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
        await checkPicker(page, item);
        await checkHelp(page, item);
        assert.deepEqual(errors, [], 'console errors');
        assert.deepEqual(requests, [], 'runtime requests');
        console.log('PASS ' + label);
      } catch (e) {
        await page.screenshot({path:path.join(evidence, 'failure.png')}).catch(() => {});
        throw new Error(label + ': ' + e.message, {cause:e});
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode=1; });
