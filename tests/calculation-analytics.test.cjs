const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function setup() {
  const elements = {};
  const el = (id, value = '') => elements[id] = {
    value, textContent: '', style: {}, options: [{}], listeners: {},
    addEventListener(type, cb) { this.listeners[type] = cb; },
    appendChild() {},
  };
  for (const tab of ['flats', 'bars']) {
    el(`material-${tab}`, 'Mild Steel');
    for (const name of (tab === 'flats' ? ['width', 'depth', 'length'] : ['size', 'length'])) {
      el(`${name}-${tab}`, '10'); el(`${name}Unit-${tab}`, 'mm');
    }
    for (const unit of ['Kg', 'T', 'Lb']) el(`result${unit}-${tab}`);
  }
  el('form-bars', 'Round Bar');
  for (const id of ['shape', 'designation', 'shapeImg', 'resultKg']) el(id);
  const events = []; const timers = new Map(); let timer = 0;
  const context = vm.createContext({
    window: { gtag: (...args) => events.push(args), dataLayer: [], location: { pathname: '/' } },
    document: { getElementById: id => elements[id], addEventListener() {}, createElement: () => ({}) },
    setTimeout: cb => { timers.set(++timer, cb); return timer; },
    clearTimeout: id => timers.delete(id), console,
  });
  vm.runInContext(fs.readFileSync('script.js', 'utf8'), context);
  return { context, elements, events, run: code => vm.runInContext(code, context),
    flush: () => { const callbacks = [...timers.values()]; timers.clear(); callbacks.forEach(cb => cb()); } };
}
test('successful calculations only, deduplication and unchanged results', () => {
  const s = setup(); s.run("calculateMass('flats')");
  assert.equal(s.elements['resultKg-flats'].textContent, '0.008');
  assert.equal(s.events.length, 1);
  s.run("calculateMass('flats')"); assert.equal(s.events.length, 1);
  for (const value of ['0', '-10', '', 'Infinity']) {
    s.elements['width-flats'].value = value;
    s.run("calculateMass('flats')");
  }
  assert.equal(s.events.length, 1);
  s.elements['width-flats'].value = '20'; s.run("calculateMass('flats')");
  assert.equal(s.events.length, 2);
  s.elements['sizeUnit-bars'].value = 'in'; s.run("calculateMass('bars')");
  assert.equal(s.events[2][2].unit_system, 'mixed');
  assert.equal(s.events[2][2].steel_section_type, 'Round Bar');
  assert.deepEqual(Object.keys(s.events[2][2]).sort(), ['calculator_type', 'steel_section_type', 'unit_system']);
});
test('missing tag, opt-out, denied consent and analytics errors leave calculator working', () => {
  for (const code of [
    'window.gtag = undefined',
    "window['ga-disable-G-WR10K3J137'] = true",
    "window.dataLayer.push(['consent', 'default', {analytics_storage: 'denied'}])",
    'window.gtag = () => { throw Error("blocked"); }',
  ]) {
    const s = setup(); s.run(code); s.run("calculateMass('bars')");
    assert.equal(s.events.length, 0);
    assert.notEqual(s.elements['resultKg-bars'].textContent, '');
  }
  const s = setup();
  s.run("window.dataLayer.push(['consent', 'default', {analytics_storage: 'denied'}]); calculateMass('bars')");
  s.run("window.dataLayer.push(['consent', 'update', {analytics_storage: 'granted'}]); calculateMass('bars')");
  assert.equal(s.events.length, 1);
});
test('section selections debounce, cancel, deduplicate, and ignore automatic changes', () => {
  const s = setup(); s.run('initCalculator()');
  s.elements.shape.value = 'Channels';
  s.elements.designation.value = '100 x 50 x 11';
  const change = trusted => s.elements.designation.listeners.change({isTrusted: trusted});
  change(false); s.flush(); assert.equal(s.events.length, 0);
  change(true); s.elements.designation.value = '120 x 55 x 13'; change(true);
  assert.equal(s.events.length, 0); s.flush(); assert.equal(s.events.length, 1);
  assert.equal(s.elements.resultKg.textContent, '13.4 kg/m');
  change(true); s.flush(); assert.equal(s.events.length, 1);
  s.elements.designation.value = '140 x 60 x 16'; change(true);
  s.elements.shape.listeners.change(); s.flush(); assert.equal(s.events.length, 1);
});
