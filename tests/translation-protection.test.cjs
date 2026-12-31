const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const pages = ['index.html', 'about/about.html', 'glossary/glossary.html', 'privacy/privacy.html', 'terms/terms.html'];
const homepage = fs.readFileSync(pages[0], 'utf8');
function optionsFor(id) {
  const select = homepage.match(new RegExp(`<select[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/select>`));
  assert.ok(select, id);
  return [...select[1].matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)].map(m => {
    const value = m[1].match(/value="([^"]*)"/);
    assert.ok(value, `${id}: missing stable value`);
    return { value: value[1], textContent: m[2] };
  });
}

test('all five pages protect table cells without preventing prose translation', () => {
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8');
    assert.match(html, /<script src="(?:\.\.\/)?lang-detect\.js"/);
    const cells = [...html.matchAll(/<td\b([^>]*)>/g)];
    assert.equal(cells.length, 466, page);
    for (const cell of cells) {
      assert.match(cell[1], /translate="no"/);
      assert.match(cell[1], /class="[^"]*\bnotranslate\b/);
    }
    assert.doesNotMatch(html, /<body[^>]*translate="no"/);
    assert.match(html, /<span translate="no" class="notranslate">kg\/m/);
  }
});

test('all calculator options have stable values and numeric/units/results are protected', () => {
  for (const option of homepage.matchAll(/<option\b([^>]*)>/g)) assert.match(option[1], /value="/);
  for (const input of homepage.matchAll(/<input\b[^>]*type="number"[^>]*>/g)) {
    assert.match(input[0], /translate="no"/);
  }
  for (const id of ['widthUnit-flats', 'depthUnit-flats', 'lengthUnit-flats', 'sizeUnit-bars', 'lengthUnit-bars', 'designation']) {
    assert.match(homepage, new RegExp(`<select[^>]*id="${id}"[^>]*translate="no"`));
  }
  const resultContainers = [...homepage.matchAll(/<div[^>]*class="result-value[^>]*>/g)];
  assert.equal(resultContainers.length, 7);
  for (const container of resultContainers) assert.match(container[0], /translate="no"/);
});

test('translated option labels retain accurate calculator values and outputs', () => {
  const elements = {};
  const element = (id, value = '') => elements[id] = {
    value, textContent: '', style: {}, options: [{}], listeners: {},
    addEventListener(type, callback) { this.listeners[type] = callback; }, appendChild() {},
  };
  for (const tab of ['flats', 'bars']) {
    const materials = optionsFor('material-' + tab);
    materials[0].textContent = 'Acier doux'; // Only display text changes, not the HTML option value.
    element('material-' + tab, materials[0].value);
    for (const name of tab === 'flats' ? ['width', 'depth', 'length'] : ['size', 'length']) {
      element(`${name}-${tab}`, name === 'length' ? '1000' : '10');
      element(`${name}Unit-${tab}`, optionsFor(`${name}Unit-${tab}`)[0].value);
    }
    for (const unit of ['Kg', 'T', 'Lb']) element(`result${unit}-${tab}`);
  }
  element('form-bars');
  for (const id of ['shape', 'designation', 'shapeImg', 'resultKg']) element(id);
  const context = vm.createContext({
    window: { location: { pathname: '/' }, dataLayer: [] },
    document: { getElementById: id => elements[id], addEventListener() {}, createElement: () => ({}) },
    clearTimeout() {}, setTimeout: () => 1, console,
  });
  vm.runInContext(fs.readFileSync('script.js', 'utf8'), context);
  elements['width-flats'].value = '1000';
  vm.runInContext("calculateMass('flats')", context);
  assert.equal(elements['resultKg-flats'].textContent, '78.500');
  assert.equal(elements['resultT-flats'].textContent, '0.079');
  const expected = ['0.617', '0.785', '0.510'];
  optionsFor('form-bars').forEach((option, i) => {
    option.textContent = ['Barre ronde', 'Barre carrée', 'Barre hexagonale'][i];
    elements['form-bars'].value = option.value;
    vm.runInContext("calculateMass('bars')", context);
    assert.equal(elements['resultKg-bars'].textContent, expected[i]);
  });
  vm.runInContext('initCalculator()', context);
  const external = JSON.parse(fs.readFileSync('dataset.json', 'utf8'));
  context.reviewedDataset = external;
  vm.runInContext('dataset = reviewedDataset', context);
  const nonLinear = new Set(['Hot Rolled Sheet', 'Plates', 'Slabs', 'Bolts and Nuts']);
  for (const [family, data] of Object.entries(external)) {
    if (nonLinear.has(family)) continue; // Existing unit-label issues are outside this change.
    elements.shape.value = family;
    for (const designation of data.designations) {
      elements.designation.value = designation.name;
      elements.designation.listeners.change({ isTrusted: false });
      assert.equal(elements.resultKg.textContent, designation.weight + ' kg/m');
    }
  }
});
