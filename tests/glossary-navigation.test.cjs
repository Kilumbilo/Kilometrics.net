const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('glossary/glossary.html', 'utf8');
const source = fs.readFileSync('script.js', 'utf8');
const ids = [...html.matchAll(/<button id="([^"]+)" class="card_header /g)].map(m => m[1]);
const indexHtml = html.match(/<ul class="grid-container">([\s\S]*?)<\/ul>/)[1];
const fragments = [...indexHtml.matchAll(/href="(#[^"]+)"/g)].map(m => m[1]);

// Execute the real DOMContentLoaded accordion setup; no duplicate toggle logic.
function setup(initialHash = '', glossary = true) {
  const ready = [], hashListeners = [], frames = [], pending = [], scrolls = [];
  const history = [initialHash];
  let position = 0, hash = initialHash;
  const event = overrides => ({
    button: 0, defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; }, ...overrides,
  });
  const headers = ids.map(id => {
    const classes = new Set();
    const span = { style: {} }, content = { style: {} }, listeners = [];
    const card = {
      querySelector: selector => selector === '.card_content' ? content : null,
      scrollIntoView: options => scrolls.push({ id, ...options }),
    };
    return {
      id, parentElement: card, span, content, clicks: 0,
      classList: {
        contains: value => classes.has(value),
        remove: value => classes.delete(value),
        toggle(value) { if (classes.has(value)) classes.delete(value); else classes.add(value); },
      },
      querySelector: selector => selector === 'span' ? span : null,
      closest: () => null,
      addEventListener: (type, callback) => listeners.push(callback),
      click(overrides = {}) {
        this.clicks++;
        const e = event({ target: this, ...overrides });
        listeners.forEach(callback => callback.call(this, e));
        return e;
      },
    };
  });
  const links = fragments.map(fragment => {
    let listener;
    return {
      hash: fragment,
      addEventListener: (type, callback) => { listener = callback; },
      click(overrides = {}) { const e = event(overrides); listener(e); return e; },
    };
  });
  const location = { pathname: glossary ? '/glossary/glossary.html' : '/' };
  Object.defineProperty(location, 'hash', {
    get: () => hash,
    set(value) {
      if (value === hash) return;
      history.splice(++position); history.push(value); hash = value;
      pending.push(() => hashListeners.forEach(callback => callback()));
    },
  });
  const context = vm.createContext({
    window: { location, addEventListener: (type, callback) => hashListeners.push(callback) },
    document: {
      getElementById: id => id === 'index' && glossary ? { querySelectorAll: () => links } : null,
      querySelectorAll: selector => selector === '.card_header' ? headers
        : selector === '.card_header.active' ? headers.filter(h => h.classList.contains('active')) : [],
      addEventListener: (type, callback) => ready.push(callback),
    },
    fetch: async () => ({ ok: false }), console,
    requestAnimationFrame: callback => frames.push(callback),
  });
  vm.runInContext(source, context);
  ready.forEach(callback => callback());
  function flush() {
    while (pending.length) pending.shift()();
    while (frames.length) frames.shift()();
  }
  function travel(delta) {
    position += delta;
    assert.ok(position >= 0 && position < history.length);
    hash = history[position]; hashListeners.forEach(callback => callback()); flush();
  }
  flush();
  return { headers, links, location, history, scrolls, flush, travel };
}

function expectOpen(s, id) {
  assert.deepEqual(s.headers.filter(h => h.classList.contains('active')).map(h => h.id), [id]);
  const h = s.headers.find(h => h.id === id);
  assert.equal(h.content.style.display, 'flex');
  assert.equal(h.span.style.transform, 'rotate(45deg)');
  assert.equal(s.scrolls.at(-1).id, id);
  assert.equal(s.scrolls.at(-1).behavior, 'smooth');
  assert.equal(s.scrolls.at(-1).block, 'start');
  assert.equal(s.scrolls.at(-1).inline, 'start');
}

test('all 23 glossary index fragments have unique card targets', () => {
  assert.equal(ids.length, 23);
  assert.equal(new Set(ids).size, 23);
  assert.equal(new Set(fragments).size, 23);
  assert.deepEqual([...ids].sort(), fragments.map(f => f.slice(1)).sort());
});

test('all 23 direct fragments expand through the existing accordion handler', () => {
  for (const fragment of fragments) {
    const s = setup(fragment);
    expectOpen(s, fragment.slice(1));
    assert.equal(s.location.hash, fragment);
    assert.equal(s.headers.find(h => h.id === fragment.slice(1)).clicks, 1);
  }
});

test('all index links preserve fragments, open exactly one card and stay open on repeat', () => {
  const s = setup();
  assert.equal(s.headers.some(h => h.classList.contains('active')), false);
  for (const link of s.links) {
    assert.equal(link.click().defaultPrevented, true); s.flush();
    const id = link.hash.slice(1);
    expectOpen(s, id);
    assert.equal(s.location.hash, link.hash);
    const h = s.headers.find(h => h.id === id), clicks = h.clicks, entries = s.history.length;
    link.click(); s.flush(); expectOpen(s, id);
    assert.equal(h.clicks, clicks);
    assert.equal(s.history.length, entries);
    // A manually closed card can be reopened by selecting the same fragment.
    h.click(); link.click(); s.flush(); expectOpen(s, id);
  }
});

test('back and forward across every fragment restores cards and the empty-hash state', () => {
  const s = setup();
  s.links.forEach(link => { link.click(); s.flush(); });
  for (let i = fragments.length - 2; i >= 0; i--) {
    s.travel(-1); expectOpen(s, fragments[i].slice(1));
  }
  s.travel(-1);
  assert.equal(s.location.hash, '');
  assert.equal(s.headers.some(h => h.classList.contains('active')), false);
  for (const fragment of fragments) { s.travel(1); expectOpen(s, fragment.slice(1)); }
});

test('unknown/malformed fragments and modified clicks do not hijack navigation', () => {
  for (const fragment of ['', '#contact', '#missing', '#%E0%A4%A']) {
    const s = setup(fragment);
    assert.equal(s.headers.some(h => h.classList.contains('active')), false);
    assert.equal(s.scrolls.length, 0);
  }
  const s = setup('#%63hannels'); expectOpen(s, 'channels');
  for (const override of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    assert.equal(s.links[0].click(override).defaultPrevented, false);
    assert.equal(s.location.hash, '#%63hannels');
  }
});

test('header labels preserve the fragment, rapid navigation scrolls only the current card', () => {
  const s = setup('#channels'), header = s.headers.find(h => h.id === 'channels');
  assert.equal(header.click({ target: { closest: () => ({}) } }).defaultPrevented, true);
  assert.equal(header.classList.contains('active'), false);
  assert.equal(s.location.hash, '#channels');
  s.scrolls.length = 0;
  s.links[0].click(); s.links.at(-1).click(); s.flush();
  expectOpen(s, 'bolts-and-nuts');
  assert.ok(s.scrolls.every(scroll => scroll.id === 'bolts-and-nuts'));
});

test('non-glossary pages retain ordinary manual accordion toggling', () => {
  const s = setup('#channels', false);
  assert.equal(s.headers.some(h => h.classList.contains('active')), false);
  s.headers[0].click();
  assert.equal(s.headers[0].content.style.display, 'flex');
  s.headers[1].click();
  assert.equal(s.headers[0].content.style.display, 'none');
  assert.equal(s.headers[1].content.style.display, 'flex');
  assert.equal(s.scrolls.length, 0);
});
