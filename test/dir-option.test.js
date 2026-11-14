/**
 * dir option tests for OverType
 * dir sets the writing direction: 'ltr' (default), 'rtl', or 'auto' to follow the page.
 * The container's dir attribute decides for the textarea and the preview together.
 *
 * jsdom has no layout. It does read the stylesheet, so getComputedStyle() here reports
 * the value the last matching rule declares. It does not resolve inheritance, weigh
 * specificity or mirror anything, so where a text line ends up needs a real browser.
 */

import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { pretendToBeVisual: true });
const w = dom.window;

global.window = w;
global.document = w.document;
global.Element = w.Element;
global.NodeList = w.NodeList;
global.HTMLElement = w.HTMLElement;
global.customElements = w.customElements;
global.Node = w.Node;
global.Event = w.Event;
global.CustomEvent = w.CustomEvent;
global.CSS = { supports: () => false };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = callback => setTimeout(callback, 0);
w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const { OverType } = await import('../src/overtype.js');
await import('../src/overtype-webcomponent.js');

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

function createEditor(options = {}) {
  document.body.innerHTML = '<div id="editor"></div>';
  return new OverType('#editor', options)[0];
}

const DOCUMENT = '# عنوان\n\n- one\n- two\n\n1. first\n\n- [ ] task\n\n> quote\n\n```\nconst x = 1;\n```';

const layers = editor => [editor.container, editor.textarea, editor.preview];
const dirs = editor => layers(editor).map(element => element.getAttribute('dir')).join(' ');
const declared = (element, property) => window.getComputedStyle(element).getPropertyValue(property);
const direction = element => declared(element, 'direction');

// Rules of the stylesheet OverType injected, as the browser parsed them
function styleRules(root = document) {
  const sheet = [...root.styleSheets].find(candidate =>
    [...candidate.cssRules].some(rule => (rule.selectorText || '').includes('.overtype-wrapper'))
  );
  return [...sheet.cssRules].filter(rule => rule.selectorText);
}

const selectorsOf = rule => rule.selectorText.split(',').map(selector => selector.trim().replace(/\s+/g, ' '));
const ruleFor = selector => styleRules().find(rule => selectorsOf(rule).includes(selector));

console.log('🧪 Running dir Option Tests...\n');

console.log('📋 Left to right stays the default');

(() => {
  const editor = createEditor({ value: DOCUMENT });
  assert(editor.options.dir === 'ltr', 'dir defaults to ltr', String(editor.options.dir));
  assert(dirs(editor) === 'ltr ltr ltr', 'The container, the textarea and the preview say ltr', dirs(editor));
  assert(direction(editor.textarea) === 'ltr' && direction(editor.preview) === 'ltr', 'Both layers run left to right', `${direction(editor.textarea)} / ${direction(editor.preview)}`);
  editor.destroy();
})();

for (const value of ['ltr', 'LTR', 'sideways', '', null, undefined, 42, {}]) {
  const editor = createEditor({ dir: value });
  assert(
    dirs(editor) === 'ltr ltr ltr' && direction(editor.textarea) === 'ltr' && direction(editor.preview) === 'ltr',
    `dir: ${JSON.stringify(value)} is left to right`,
    `${dirs(editor)} / ${direction(editor.textarea)} / ${direction(editor.preview)}`
  );
  editor.destroy();
}

console.log('\n📋 Right to left');

for (const value of ['rtl', 'RTL', ' rtl ']) {
  const editor = createEditor({ dir: value, value: DOCUMENT });
  assert(dirs(editor) === 'rtl rtl rtl', `dir: ${JSON.stringify(value)} puts rtl on the container, the textarea and the preview`, dirs(editor));
  assert(direction(editor.textarea) === 'rtl' && direction(editor.preview) === 'rtl', `dir: ${JSON.stringify(value)} runs both layers right to left`, `${direction(editor.textarea)} / ${direction(editor.preview)}`);
  editor.destroy();
}

(() => {
  const editor = createEditor({ dir: 'rtl', value: DOCUMENT, placeholder: 'اكتب هنا' });
  const line = editor.preview.querySelector('div');
  const aligned = [editor.container, editor.textarea, editor.preview, line, editor.placeholderEl];
  assert(
    aligned.every(element => declared(element, 'text-align') === 'start'),
    'Text aligns to the side the direction starts from, in every layer',
    aligned.map(element => declared(element, 'text-align')).join(' / ')
  );
  assert(editor.getValue() === DOCUMENT, 'The direction does not touch the text');
  editor.destroy();
})();

console.log('\n📋 The two layers cannot disagree');

for (const dir of ['ltr', 'rtl', 'auto']) {
  for (const mode of ['showNormalEditMode', 'showPlainTextarea', 'showPreviewMode']) {
    const editor = createEditor({ dir, value: DOCUMENT });
    editor[mode]();
    assert(
      direction(editor.textarea) !== '' && direction(editor.textarea) === direction(editor.preview) && direction(editor.textarea) === direction(editor.placeholderEl),
      `dir: '${dir}' gives the textarea, the preview and the placeholder one direction after ${mode}()`,
      `${direction(editor.textarea)} / ${direction(editor.preview)} / ${direction(editor.placeholderEl)}`
    );
    editor.destroy();
  }
}

(() => {
  // A browser's own "writing direction" command sets dir on the textarea alone
  const editor = createEditor({ value: DOCUMENT });
  editor.textarea.setAttribute('dir', 'rtl');
  assert(direction(editor.textarea) === 'ltr' && direction(editor.preview) === 'ltr', 'A dir attribute on the textarea alone turns neither layer', `${direction(editor.textarea)} / ${direction(editor.preview)}`);
  editor.destroy();

  const rtl = createEditor({ dir: 'rtl', value: DOCUMENT });
  rtl.textarea.removeAttribute('dir');
  rtl.preview.setAttribute('dir', 'ltr');
  assert(direction(rtl.textarea) === 'rtl' && direction(rtl.preview) === 'rtl', 'The container decides for both layers', `${direction(rtl.textarea)} / ${direction(rtl.preview)}`);
  rtl.reinit();
  assert(dirs(rtl) === 'rtl rtl rtl', 'reinit() puts the attributes back', dirs(rtl));
  rtl.destroy();
})();

(() => {
  createEditor().destroy();
  const base = ruleFor('.overtype-wrapper .overtype-input');
  const rtl = ruleFor('.overtype-container[dir="rtl"] .overtype-wrapper .overtype-input');
  const auto = ruleFor('.overtype-container:not([dir]) .overtype-wrapper .overtype-input');
  const important = (rule, value) => Boolean(rule) && rule.style.getPropertyValue('direction') === value && rule.style.getPropertyPriority('direction') === 'important';

  assert(important(base, 'ltr'), 'Left to right is forced on both layers by default');
  const covers = (rule, container) => ['input', 'preview', 'placeholder'].every(layer => selectorsOf(rule).includes(`${container} .overtype-wrapper .overtype-${layer}`));
  assert(
    important(rtl, 'rtl') && covers(rtl, '.overtype-container[dir="rtl"]'),
    'The rtl rule is forced too, for the textarea, the preview and the placeholder in one rule',
    rtl ? rtl.cssText : 'no rule'
  );
  assert(
    important(auto, 'inherit') && covers(auto, '.overtype-container:not([dir])'),
    'The auto rule is forced too, for the textarea, the preview and the placeholder in one rule',
    auto ? auto.cssText : 'no rule'
  );
  assert(important(ruleFor('.overtype-wrapper .overtype-placeholder'), 'ltr'), 'Left to right is forced on the placeholder by default');

  const rules = styleRules();
  const order = [base, ruleFor('.overtype-wrapper .overtype-placeholder'), rtl, auto].map(rule => rules.indexOf(rule));
  assert(Math.max(order[0], order[1]) < Math.min(order[2], order[3]), 'The rtl and auto rules come after the defaults they replace', order.join(' '));

  const inside = ruleFor('.overtype-wrapper .overtype-preview *');
  assert(important(inside, 'inherit'), 'Everything inside the preview takes the preview\'s direction, whatever the page styles say', inside ? inside.cssText : 'no rule');
})();

console.log('\n📋 auto follows the page');

(() => {
  const editor = createEditor({ dir: 'auto', value: DOCUMENT });
  assert(layers(editor).every(element => !element.hasAttribute('dir')), 'dir: \'auto\' leaves the container, the textarea and the preview without a dir attribute', dirs(editor));
  assert(direction(editor.textarea) === 'inherit' && direction(editor.preview) === 'inherit', 'Both layers inherit the direction around the editor', `${direction(editor.textarea)} / ${direction(editor.preview)}`);
  editor.destroy();

  const upper = createEditor({ dir: 'AUTO' });
  assert(layers(upper).every(element => !element.hasAttribute('dir')) && direction(upper.textarea) === 'inherit', 'dir: \'AUTO\' is read the same way', dirs(upper));
  upper.destroy();
})();

console.log('\n📋 reinit');

(() => {
  const editor = createEditor({ value: DOCUMENT });
  const [container, textarea, preview] = layers(editor);

  editor.reinit({ dir: 'rtl' });
  assert(dirs(editor) === 'rtl rtl rtl' && direction(textarea) === 'rtl' && direction(preview) === 'rtl', 'reinit({ dir: \'rtl\' }) turns the editor right to left', `${dirs(editor)} / ${direction(textarea)}`);
  assert(editor.container === container && editor.textarea === textarea && editor.preview === preview && editor.getValue() === DOCUMENT, 'It keeps the same elements and the same text');

  editor.reinit({ placeholder: 'Write' });
  assert(dirs(editor) === 'rtl rtl rtl', 'reinit of another option keeps the direction', dirs(editor));

  editor.reinit({ dir: 'auto' });
  assert(layers(editor).every(element => !element.hasAttribute('dir')) && direction(textarea) === 'inherit', 'reinit({ dir: \'auto\' }) removes the attributes', dirs(editor));

  editor.reinit({ dir: 'ltr' });
  assert(dirs(editor) === 'ltr ltr ltr' && direction(textarea) === 'ltr' && direction(preview) === 'ltr', 'reinit({ dir: \'ltr\' }) returns to left to right', `${dirs(editor)} / ${direction(textarea)}`);
  editor.destroy();
})();

console.log('\n📋 A saved page and data attributes');

(() => {
  createEditor({ dir: 'rtl', value: 'saved' });
  const saved = document.getElementById('editor').innerHTML;
  assert(/class="overtype-container[^>]*dir="rtl"|dir="rtl"[^>]*class="overtype-container/.test(saved), 'The saved page holds the old direction', saved.slice(0, 120));

  document.body.innerHTML = `<div id="editor">${saved}</div>`;
  const [ltr] = new OverType('#editor');
  assert(dirs(ltr) === 'ltr ltr ltr', 'An editor that resumes a saved page applies its own dir, on the rebuilt preview too', dirs(ltr));
  ltr.destroy();

  document.body.innerHTML = `<div id="editor">${saved}</div>`;
  const [auto] = new OverType('#editor', { dir: 'auto' });
  assert(layers(auto).every(element => !element.hasAttribute('dir')), 'dir: \'auto\' clears a saved direction', dirs(auto));
  auto.destroy();
})();

(() => {
  document.body.innerHTML = '<div id="editor" data-ot-dir="rtl"></div>';
  const [editor] = OverType.initFromData('#editor');
  assert(dirs(editor) === 'rtl rtl rtl' && direction(editor.textarea) === 'rtl', 'data-ot-dir="rtl" sets the direction', dirs(editor));
  editor.destroy();
})();

console.log('\n📋 Preview mode');

for (const dir of ['ltr', 'rtl', 'auto']) {
  const editor = createEditor({ dir, value: DOCUMENT });
  editor.showPreviewMode();
  const find = selector => editor.preview.querySelector(selector);
  const [bullets, numbers, box, quote, code] = [find('ul'), find('ol'), find('li.task-list input[type="checkbox"]'), find('.blockquote'), find('pre.code-block')];

  assert(
    bullets && numbers && declared(bullets, 'padding-inline-start') === '2em' && declared(numbers, 'padding-inline-start') === '2em',
    `dir: '${dir}' indents lists on the side the text starts from`,
    bullets && numbers ? `${declared(bullets, 'padding-inline-start')} / ${declared(numbers, 'padding-inline-start')}` : 'no list'
  );
  assert(box && declared(box, 'margin-inline-end') === '0.5em', `dir: '${dir}' keeps the gap between a task box and its text`, box ? declared(box, 'margin-inline-end') : 'no task box');
  assert(
    quote && declared(quote, 'border-inline-start').startsWith('4px solid') && declared(quote, 'padding-inline-start') === '1em',
    `dir: '${dir}' draws the quote bar on the side the text starts from`,
    quote ? `${declared(quote, 'border-inline-start')} / ${declared(quote, 'padding-inline-start')}` : 'no quote'
  );
  assert(code && direction(code) === 'ltr', `dir: '${dir}' keeps a code block left to right`, code ? direction(code) : 'no code block');
  editor.destroy();
}

(() => {
  const sided = /(^|[;{\s])(padding|margin|border)-(left|right)(-[a-z]+)?\s*:/;
  const pinned = /text-align\s*:\s*(left|right)/;
  const withSides = styleRules().filter(rule => sided.test(rule.cssText) || pinned.test(rule.cssText));
  assert(withSides.length === 0, 'No rule pins text, an indent, a gap or a bar to the left or the right', withSides.map(rule => rule.selectorText).join(' | '));
  assert(sided.test('a { padding-left: 2em; }') && sided.test('a {border-right-width:1px}') && pinned.test('a { text-align: left !important; }') && !sided.test('a { padding-inline-start: 2em; left: 0; }'), 'That check can see a left or right rule');
})();

console.log('\n📋 The view mode menu');

function withDirectionOf(element, value, run) {
  const original = window.getComputedStyle;
  window.getComputedStyle = (target, ...rest) => (target === element ? { direction: value } : original.call(window, target, ...rest));
  try {
    return run();
  } finally {
    window.getComputedStyle = original;
  }
}

for (const value of ['rtl', 'ltr']) {
  const editor = createEditor({ toolbar: true, dir: 'auto' });
  const menu = withDirectionOf(editor.container, value, () => {
    editor.toolbar.openViewModeDropdown(editor.toolbar.buttons.viewMode);
    return editor.toolbar.activeDropdown;
  });
  assert(menu.parentNode === document.body && menu.getAttribute('dir') === value, `The menu opens ${value} when the editor runs ${value}`, String(menu.getAttribute('dir')));
  editor.destroy();
}

(() => {
  const editor = createEditor({ toolbar: true, dir: 'rtl' });
  editor.toolbar.openViewModeDropdown(editor.toolbar.buttons.viewMode);
  const menu = editor.toolbar.activeDropdown;
  const item = menu.querySelector('.overtype-dropdown-item');
  const icon = menu.querySelector('.overtype-dropdown-icon');
  assert(declared(item, 'text-align') === 'start' && declared(icon, 'margin-inline-end') === '8px', 'Menu items put their check mark and text in reading order', `${declared(item, 'text-align')} / ${declared(icon, 'margin-inline-end')}`);
  editor.destroy();
})();

console.log('\n📋 Web component');

function createWebComponent(attributes = {}) {
  document.body.innerHTML = '';
  const element = document.createElement('overtype-editor');
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.body.appendChild(element);
  return element;
}

(() => {
  const element = createWebComponent({ value: DOCUMENT });
  assert(dirs(element.getEditor()) === 'ltr ltr ltr', 'A web component without dir is left to right', dirs(element.getEditor()));

  const editor = element.getEditor();
  element.setAttribute('dir', 'rtl');
  assert(element.getEditor() === editor && dirs(editor) === 'rtl rtl rtl', 'Setting dir="rtl" turns it without rebuilding the editor', dirs(editor));
  assert(element.getValue() === DOCUMENT, 'The text stays');

  element.setAttribute('dir', 'auto');
  assert(layers(editor).every(part => !part.hasAttribute('dir')), 'Setting dir="auto" removes the attributes inside', dirs(editor));

  element.removeAttribute('dir');
  assert(dirs(editor) === 'ltr ltr ltr' && editor.options.dir === 'ltr', 'Removing dir returns to left to right', `${dirs(editor)} / ${editor.options.dir}`);
  element.remove();
})();

(() => {
  const element = createWebComponent({ dir: 'rtl', toolbar: '' });
  const editor = element.getEditor();
  assert(editor.options.dir === 'rtl' && dirs(editor) === 'rtl rtl rtl', 'A web component created with dir="rtl" starts right to left', dirs(editor));

  element.removeAttribute('toolbar');
  const rebuilt = element.getEditor();
  assert(rebuilt !== editor && dirs(rebuilt) === 'rtl rtl rtl', 'dir="rtl" survives a web component rebuild', dirs(rebuilt));
  element.remove();
})();

(() => {
  const prototype = Object.getPrototypeOf(createWebComponent().getEditor());
  const reinit = prototype.reinit;
  let calls = 0;
  prototype.reinit = function (...args) {
    calls++;
    return reinit.apply(this, args);
  };
  try {
    const element = createWebComponent({ dir: 'rtl' });
    assert(calls === 0 && dirs(element.getEditor()) === 'rtl rtl rtl', 'A web component that starts with dir sets its editor up once', `${calls} reinit calls`);
    element.setAttribute('dir', 'auto');
    assert(calls === 1, 'A changed dir attribute applies once', `${calls} reinit calls`);
    element.remove();
  } finally {
    prototype.reinit = reinit;
  }
})();

(() => {
  const element = createWebComponent({ dir: 'auto' });
  const editor = element.getEditor();
  assert(editor.options.dir === 'auto' && layers(editor).every(part => !part.hasAttribute('dir')), 'A web component created with dir="auto" leaves the direction to the page', dirs(editor));

  const styles = [...element.shadowRoot.querySelectorAll('style')].map(style => style.textContent).join('\n');
  assert(
    /:host\(\[dir="auto"\]\)\s*\{\s*direction:\s*inherit\s*!important;\s*\}/.test(styles),
    'The element itself follows the page, not the first letters of its own text'
  );
  assert(styles.includes('.overtype-container:not([dir]) .overtype-wrapper .overtype-input'), 'The shadow styles hold the auto rule');
  element.remove();
})();

(() => {
  const onContainer = /^\.overtype-container(\[dir="rtl"\]|:not\(\[dir\]\))(?!.*\[dir)/;
  const reading = styleRules().map(selectorsOf).reduce((all, selectors) => all.concat(selectors), []).filter(selector => selector.includes('[dir'));
  const elsewhere = reading.filter(selector => !onContainer.test(selector));
  assert(reading.length >= 4 && elsewhere.length === 0, 'Every rule that reads a dir attribute reads the container\'s', `${reading.length} selectors, elsewhere: ${elsewhere.join(' | ')}`);
})();

console.log(`\n✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ All dir option tests passed!');
}
