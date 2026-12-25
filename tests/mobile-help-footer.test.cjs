const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('src/index.template.html', 'utf8');
const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
const about = html.slice(html.indexOf('<details data-bk-about class="build-details">'), html.indexOf('<!-- APP:HELP:END -->'));

test('header is app name, language and help, not a second description or version', () => {
  for (const id of ['brandName', 'languageButton', 'helpButton']) assert.ok(header.includes('id="' + id + '"'));
  assert.ok(!html.includes('versionBadge') && !html.includes('brandMeta'));
  assert.ok(html.includes('id="footerVersion"') && html.includes('class="footer-link" href="https://github.com/ttomohisa/htmlapps-reverse-clip"'));
  assert.ok(html.includes('@media (max-width: 600px) { body > footer { display: none; } }'));
});

test('last Help item includes the real app license, runtime variant, UTC build and third-party notice', () => {
  assert.ok(about.includes('class="about-icon"') && about.includes('class="about-chevron"'));
  const original=fs.readFileSync('LICENSE','utf8').replace(/\r/g,'').trim();
  assert.ok(about.replace(/\r/g,'').includes(original));
  const rendered=fs.readFileSync('dist/index.html','utf8').replace(/\r/g,'');
  const license=rendered.match(/<pre class="license-text" id="appLicenseText">([\s\S]*?)<\/pre>/)[1];
  assert.equal(license.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'),original);
  const lock = JSON.parse(fs.readFileSync('reverse-runtime.lock.json', 'utf8'));
  assert.ok(about.includes(lock.wasmLicense) && about.includes(lock.builderTag));
  assert.ok(about.includes('FFmpeg') && about.includes('x264'));
  for (const id of ['buildVersion', 'builtAt', 'runtimeModeLabel', 'appLicenseText']) {
    const attr = 'id="' + id + '"';
    assert.equal(html.split(attr).length - 1, 1, id);
    assert.ok(about.includes(attr), id);
  }
  assert.match(html, /<\/details>\s*<!-- APP:HELP:END -->\s*<\/div>\s*<\/dialog>/);
});

test('variant-specific offline advice cannot be overwritten by generic localization', () => {
  const paragraph = html.match(/<p id="helpOffline"[^>]*>/)[0];
  assert.ok(!paragraph.includes('data-i18n='));
  assert.ok(html.includes("translate(RUNTIME_VARIANT === 'multi-thread' ? 'mtHelpOffline' : 'helpOffline')"));
});

test('native file controls do not create invisible tab stops, including the unfiltered fallback', () => {
  for (const id of ['sourceInput', 'captureInput', 'fileFallbackInput']) {
    const input = html.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>'))[0];
    assert.ok(input.includes(' hidden'), id);
    if (id === 'fileFallbackInput') assert.ok(!input.includes('accept='));
  }
});
