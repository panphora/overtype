/**
 * autoResize height limit tests for OverType
 * minHeight and maxHeight accept pixels and CSS lengths, converted on every height update.
 */

import { JSDOM } from 'jsdom';

const dom = new JSDOM(`<!DOCTYPE html><html><body><div id="editor"></div></body></html>`, {
  pretendToBeVisual: true
});

global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.Element = dom.window.Element;
global.Node = dom.window.Node;
global.CustomEvent = dom.window.CustomEvent;
global.Event = dom.window.Event;
global.CSS = { supports: () => false };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (callback) => setTimeout(callback, 0);
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const { OverType } = await import('../src/overtype.js');

let passed = 0;
let failed = 0;

function assert(condition, testName, message = '') {
  if (condition) {
    passed++;
    console.log(`  ✅ ${testName}`);
  } else {
    failed++;
    console.error(`  ❌ ${testName}: ${message}`);
  }
}

const ROOT_FONT_SIZE = 10;
const TEXTAREA_FONT_SIZE = 20;
const realGetComputedStyle = window.getComputedStyle.bind(window);
window.getComputedStyle = (element, ...rest) => {
  if (element === document.documentElement) return { fontSize: `${ROOT_FONT_SIZE}px` };
  if (element.classList?.contains('overtype-input')) return { fontSize: `${TEXTAREA_FONT_SIZE}px` };
  return realGetComputedStyle(element, ...rest);
};

function setViewport(width, height) {
  window.innerWidth = width;
  window.innerHeight = height;
}

let contentHeight = 0;

function createEditor(options = {}, target = null) {
  if (!target) {
    document.body.innerHTML = '<div id="editor"></div>';
    target = document.getElementById('editor');
  }
  const proto = window.HTMLTextAreaElement.prototype;
  Object.defineProperty(proto, 'scrollHeight', { configurable: true, get: () => contentHeight });
  return new OverType(target, { autoResize: true, ...options })[0];
}

function heightsOf(editor) {
  return {
    wrapper: editor.wrapper.style.height,
    textarea: editor.textarea.style.height,
    preview: editor.preview.style.height,
    overflow: editor.textarea.style.overflowY,
    previewOverflow: editor.preview.style.overflowY
  };
}

function expectHeight(options, expected, overflow, testName) {
  const editor = createEditor(options);
  const heights = heightsOf(editor);
  assert(
    heights.wrapper === expected && heights.textarea === expected && heights.preview === expected &&
      heights.overflow === overflow && heights.previewOverflow === overflow,
    testName,
    `expected ${expected} / ${overflow}, got ${JSON.stringify(heights)}`
  );
  editor.destroy();
}

console.log('🧪 Running autoResize height tests...\n');

console.log('📋 maxHeight');
setViewport(800, 1000);
contentHeight = 2000;

expectHeight({ maxHeight: '60vh' }, '600px', 'auto', '60vh is 60% of the window height, not 60 pixels');
expectHeight({ maxHeight: '50vw' }, '400px', 'auto', '50vw is half the window width');
expectHeight({ maxHeight: '25vmin' }, '200px', 'auto', '25vmin uses the smaller window side');
expectHeight({ maxHeight: '25vmax' }, '250px', 'auto', '25vmax uses the larger window side');
expectHeight({ maxHeight: '30rem' }, '300px', 'auto', '30rem uses the root font size');
expectHeight({ maxHeight: '12em' }, '240px', 'auto', '12em uses the textarea font size');
expectHeight({ maxHeight: '450px' }, '450px', 'auto', 'px strings still work');
expectHeight({ maxHeight: 450 }, '450px', 'auto', 'numbers still work');
expectHeight({ maxHeight: '33.33vh' }, '333px', 'auto', 'a fraction of a pixel rounds to a whole pixel');
expectHeight({ maxHeight: 450.6 }, '451px', 'auto', 'a fractional number rounds too');
expectHeight({ maxHeight: '450' }, '450px', 'auto', 'plain numeric strings still work');
expectHeight({ maxHeight: ' 60VH ' }, '600px', 'auto', 'units ignore case and surrounding spaces');
expectHeight({ maxHeight: '33.3vh' }, '333px', 'auto', 'fractions round to whole pixels');
expectHeight({ maxHeight: '.5vh' }, '5px', 'auto', 'a leading decimal point is read');

contentHeight = 300;
expectHeight({ maxHeight: '60vh', minHeight: null }, '300px', 'hidden', 'content below the limit keeps its own height');

console.log('\n📋 minHeight');
contentHeight = 50;
expectHeight({ minHeight: '50vh' }, '500px', 'hidden', '50vh minimum is half the window height');
expectHeight({ minHeight: '10em' }, '200px', 'hidden', 'em minimum uses the textarea font size');
expectHeight({}, '100px', 'hidden', 'the default minimum stays 100px');
expectHeight({ minHeight: null }, '50px', 'hidden', 'null removes the minimum');
expectHeight({ minHeight: 0 }, '50px', 'hidden', 'zero removes the minimum');
expectHeight({ minHeight: '20vh', maxHeight: '10vh' }, '100px', 'auto', 'maxHeight wins over a larger minHeight');

console.log('\n📋 Values that cannot be converted');
contentHeight = 2000;
const realWarn = console.warn;
let warnings = [];
console.warn = (...args) => { warnings.push(args.join(' ')); };

expectHeight({ maxHeight: 'calc(100vh - 50px)', minHeight: null }, '2000px', 'hidden', 'calc() sets no limit');
assert(warnings.length === 1 && warnings[0].includes('calc(100vh - 50px)'), 'calc() warns once and names the value', JSON.stringify(warnings));

warnings = [];
(() => {
  const editor = createEditor({ maxHeight: '50%', minHeight: null });
  editor.setValue('a');
  editor.setValue('b');
  assert(editor.wrapper.style.height === '2000px', 'a percentage sets no limit', editor.wrapper.style.height);
  assert(warnings.length === 1, 'the same value warns once, not on every height update', `warned ${warnings.length} times`);
  editor.destroy();
})();

warnings = [];
expectHeight({ maxHeight: '60 parsecs', minHeight: null }, '2000px', 'hidden', 'an unknown unit sets no limit');
expectHeight({ maxHeight: '-200px', minHeight: null }, '2000px', 'hidden', 'a negative length sets no limit');
assert(warnings.length === 2, 'each unreadable value warns', JSON.stringify(warnings));

warnings = [];
expectHeight({ maxHeight: '0px', minHeight: null }, '2000px', 'hidden', 'zero sets no limit, like the number 0');
expectHeight({ maxHeight: null, minHeight: null }, '2000px', 'hidden', 'null sets no limit');
assert(warnings.length === 0, 'null and zero do not warn', JSON.stringify(warnings));
console.warn = realWarn;

console.log('\n📋 Following the window');
(() => {
  setViewport(800, 1000);
  contentHeight = 2000;
  const editor = createEditor({ maxHeight: '60vh' });
  const before = editor.wrapper.style.height;
  setViewport(800, 500);
  window.dispatchEvent(new window.Event('resize'));
  assert(before === '600px' && editor.wrapper.style.height === '300px', 'a window resize recomputes a vh limit', `${before} -> ${editor.wrapper.style.height}`);

  setViewport(800, 400);
  editor.textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert(editor.wrapper.style.height === '240px', 'typing recomputes a vh limit', editor.wrapper.style.height);
  editor.destroy();
})();

console.log('\n📋 reinit and data attributes');
(() => {
  setViewport(800, 1000);
  contentHeight = 2000;
  const editor = createEditor({ maxHeight: '300px' });
  editor.reinit({ maxHeight: '10vh' });
  assert(editor.wrapper.style.height === '100px', 'reinit applies a new maxHeight unit', editor.wrapper.style.height);
  editor.reinit({ maxHeight: null });
  assert(editor.wrapper.style.height === '2000px' && editor.textarea.style.overflowY === 'hidden', 'reinit can remove the maxHeight', editor.wrapper.style.height);
  editor.destroy();
})();

(() => {
  document.body.innerHTML = '<div id="editor" data-ot-auto-resize="true" data-ot-max-height="45vh" data-ot-min-height="120"></div>';
  setViewport(800, 1000);
  contentHeight = 2000;
  const editor = OverType.initFromData('#editor')[0];
  assert(editor.wrapper.style.height === '450px', 'data-ot-max-height takes a unit', editor.wrapper.style.height);
  contentHeight = 10;
  editor.setValue('short');
  assert(editor.wrapper.style.height === '120px', 'data-ot-min-height takes a plain number', editor.wrapper.style.height);
  editor.destroy();
})();

console.log(`\n✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ All autoResize height tests passed!');
}
