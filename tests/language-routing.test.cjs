const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('lang-detect.js', 'utf8');
const languages = [...source.match(/const supportedLanguages = new Set\(\[([\s\S]*?)\]\)/)[1]
  .matchAll(/"([^"]+)"/g)].map(m => m[1]);
const paths = ['/', '/about/about.html', '/glossary/glossary.html', '/privacy/privacy.html', '/terms/terms.html'];
const preference = 'kilometrics-preferred-language';
const attempt = 'kilometrics-translation-attempt';

function storage(initial = {}, blocked = false) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem(key) { if (blocked) throw Error('Storage unavailable'); return data.get(key) ?? null; },
    setItem(key, value) { if (blocked) throw Error('Storage unavailable'); data.set(key, value); },
  };
}

function run(language, path = '/', options = {}) {
  const local = options.local || storage(), session = options.session || storage();
  let prompts = 0, navigation = null;
  const href = options.href || 'https://kilometrics.net' + path + '?sample=1#channels';
  const window = {
    localStorage: local, sessionStorage: session,
    location: {
      href, hostname: options.hostname || new URL(href).hostname,
      assign(url) { if (options.navigationFails) throw Error('Navigation blocked'); navigation = url; },
    },
    confirm() { prompts++; if (options.promptFails) throw Error('Prompt blocked'); return options.accept !== false; },
  };
  if (options.storageGettersFail) {
    for (const key of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, key, { get() { throw Error('SecurityError'); } });
    }
  }
  const context = vm.createContext({
    window, navigator: {
      language, languages: options.languages || [], userLanguage: options.legacy,
      onLine: options.online !== false,
    },
    URL, Date: { now: () => options.now ?? 1000000 }, Intl: options.intl ?? Intl,
  });
  vm.runInContext(source, context);
  return { local, session, prompts, navigation, context, window };
}

test('all 225 configured language/page combinations preserve target, URL and fragment', () => {
  assert.equal(languages.length, 45);
  let cases = 0;
  for (const path of paths) for (const language of languages) {
    const s = run(language, path);
    assert.equal(s.prompts, language === 'en' ? 0 : 1);
    if (language === 'en') assert.equal(s.navigation, null);
    else {
      const url = new URL(s.navigation);
      assert.equal(url.origin + url.pathname, 'https://translate.google.com/translate');
      assert.equal(url.searchParams.get('sl'), 'en');
      assert.equal(url.searchParams.get('tl').toLowerCase(), language);
      assert.equal(url.searchParams.get('u'), s.window.location.href);
      assert.equal(s.local.getItem(preference).toLowerCase(), language);
      const declined = run(language, path, { accept: false });
      assert.equal(declined.navigation, null);
      assert.equal(declined.local.getItem(preference), 'en');
    }
    cases++;
  }
  assert.equal(cases, 225);
});

test('regional/script variants and ordered supported preferences resolve correctly', () => {
  for (const [locale, target] of [
    ['fr-CA', 'fr'], ['PT_br', 'pt'], ['zh-Hant', 'zh-TW'], ['zh-MO', 'zh-TW'],
    ['zh-HK', 'zh-TW'], ['zh-Hant-CN', 'zh-TW'], ['zh-Hans-HK', 'zh-CN'],
    ['nb-NO', 'no'], ['nn-NO', 'no'], ['iw-IL', 'he'], ['in-ID', 'id'],
  ]) assert.equal(new URL(run(locale).navigation).searchParams.get('tl'), target);
  assert.equal(new URL(run('xx', '/', { languages: ['xx', 'fr-CA', 'de'] }).navigation).searchParams.get('tl'), 'fr');
  assert.equal(run('fr', '/', { languages: ['en-US', 'fr'] }).navigation, null);
  for (const language of ['xx', '', undefined, null]) assert.equal(run(language).navigation, null);
  assert.equal(new URL(run(undefined, '/', { legacy: 'fr', intl: {} }).navigation).searchParams.get('tl'), 'fr');
});

test('acceptance, English choice and legacy dismissal persist across all five pages', () => {
  const accepted = run('fr');
  for (const path of paths.slice(1)) {
    const next = run('en', path, { local: accepted.local, session: accepted.session });
    assert.equal(next.prompts, 0);
    assert.equal(new URL(next.navigation).searchParams.get('tl'), 'fr');
  }
  const declined = run('fr', '/', { accept: false });
  for (const path of paths) assert.equal(run('de', path, { local: declined.local }).prompts, 0);
  const legacy = storage({ 'kilometrics-lang-prompt-dismissed': 'true' });
  assert.equal(run('fr', '/', { local: legacy }).navigation, null);
  const invalid = storage({ [preference]: 'javascript:invalid' });
  assert.equal(run('xx', '/', { local: invalid }).navigation, null);
});

test('storage failures use session or ephemeral operation without stopping the English page', () => {
  const blocked = storage({}, true), session = storage();
  const first = run('fr', '/', { local: blocked, session });
  assert.ok(first.navigation);
  assert.equal(run('en', '/about/about.html', { local: blocked, session }).prompts, 0);
  assert.ok(run('fr', '/', { storageGettersFail: true }).navigation);
  const newerEnglish = storage({ [preference]: 'en' });
  assert.equal(run('fr', '/', { local: storage({ [preference]: 'fr' }), session: newerEnglish }).navigation, null);
});

test('proxy guards, page retry cooldown and repeated execution prevent redirect loops', () => {
  for (const hostname of ['translate.google.com', 'translate.goog', 'kilometrics-net.translate.goog']) {
    const s = run('fr', '/', { hostname }); assert.equal(s.navigation, null); assert.equal(s.prompts, 0);
  }
  // Do not accidentally classify an ordinary similarly named host as Google's proxy.
  assert.ok(run('fr', '/', { hostname: 'translate.goog.example.com' }).navigation);
  const first = run('fr');
  assert.equal(run('fr', '/', { local: first.local, session: first.session }).navigation, null);
  assert.equal(run('fr', '/', { local: first.local, session: first.session, href: 'https://kilometrics.net/?sample=1#angles-equal' }).navigation, null);
  assert.ok(run('fr', '/', { local: first.local, session: first.session, now: 1300001 }).navigation);
  vm.runInContext(source, first.context); assert.equal(first.prompts, 1);
  assert.ok(run('fr', '/', { local: storage({ [attempt]: 'not JSON' }) }).navigation);
});

test('offline, blocked navigation/prompt and non-web URLs leave English available', () => {
  const offline = run('fr', '/', { online: false });
  assert.equal(offline.prompts, 0); assert.equal(offline.navigation, null);
  const failed = run('fr', '/', { navigationFails: true });
  assert.equal(failed.navigation, null);
  assert.equal(run('fr', '/', { local: failed.local, session: failed.session }).navigation, null);
  assert.equal(run('fr', '/', { promptFails: true }).navigation, null);
  assert.equal(run('fr', '/', { href: 'file:///glossary/glossary.html' }).navigation, null);
});
