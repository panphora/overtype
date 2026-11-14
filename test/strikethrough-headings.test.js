/**
 * Strikethrough and heading 4 to 6 tests for OverType
 * The four buttons are built in, but an app adds them to its own toolbar.
 */

import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body><div id="editor"></div></body></html>', {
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

const { OverType, toolbarButtons, defaultToolbarButtons, markdownActions } = await import('../src/overtype.js');
const { MarkdownParser } = await import('../src/parser.js');
const { generateStyles } = await import('../src/styles.js');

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

function buttonNames(editor) {
  return [...editor.toolbar.container.querySelectorAll('.overtype-toolbar-button')].map(button => button.dataset.button);
}

function textOf(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent.replace(/ /g, ' ');
}

const deepLevels = [4, 5, 6];
const added = ['strikethrough', 'h4', 'h5', 'h6'];
const parse = (text, disable) => MarkdownParser.parse(text, -1, false, null, false, { disable });

console.log('🧪 Running Strikethrough and Heading 4 to 6 Tests...\n');

console.log('📋 Parser');

for (const level of deepLevels) {
  const marker = '#'.repeat(level);
  const html = MarkdownParser.parseLine(`${marker} Deep title`);
  assert(
    html === `<div><h${level}><span class="syntax-marker">${marker} </span>Deep title</h${level}></div>`,
    `${marker} renders as h${level}`,
    html
  );
}

assert(MarkdownParser.parseLine('####### Seven') === '<div>####### Seven</div>', 'Seven # characters stay plain text', MarkdownParser.parseLine('####### Seven'));
assert(!MarkdownParser.parseLine('####Tight').includes('<h4'), '#### needs a space before the title', MarkdownParser.parseLine('####Tight'));
assert(MarkdownParser.parseLine('#### **Bold** title').includes('<h4>') && MarkdownParser.parseLine('#### **Bold** title').includes('<strong>'), 'Inline formatting works inside h4', MarkdownParser.parseLine('#### **Bold** title'));

for (const line of ['#### Four', '   ##### Five ##', '###### Six ######', '######', '#### ~~old~~ new']) {
  assert(textOf(MarkdownParser.parseLine(line)) === line, `The preview keeps every character of ${JSON.stringify(line)}`, JSON.stringify(textOf(MarkdownParser.parseLine(line))));
}

(() => {
  const html = parse('# One\n#### Four\ntext\n###### Six');
  const root = document.createElement('div');
  root.innerHTML = html;
  const tags = [...root.children].map(row => row.firstElementChild?.tagName || 'TEXT');
  assert(root.children.length === 4 && tags.join(' ') === 'H1 H4 TEXT H6', 'Each heading stays on its own row', tags.join(' '));
})();

console.log('\n📋 The disable option');

(() => {
  const all = MarkdownParser.resolveDisabled(['headings']);
  assert(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].every(name => all.has(name)), 'headings turns off all six levels', [...all].join(' '));

  const html = parse('#### Four\n##### Five\n###### Six', ['h5']);
  assert(html.includes('<h4>') && !html.includes('<h5>') && html.includes('<h6>'), 'One deep level can be turned off alone', html);
  assert(!/<h[4-6]>/.test(parse('#### Four\n##### Five\n###### Six', ['headings'])), 'headings renders h4 to h6 as plain text');
  assert(textOf(parse('##### Five', ['h5'])) === '##### Five', 'A disabled heading keeps its text', textOf(parse('##### Five', ['h5'])));
})();

console.log('\n📋 Button definitions');

for (const name of added) {
  const button = toolbarButtons[name];
  assert(
    button && button.name === name && typeof button.action === 'function' && typeof button.isActive === 'function' &&
      /^<svg viewBox="0 0 18 18">[\s\S]+<\/svg>$/.test(button.icon) && !button.shortcut,
    `toolbarButtons.${name} is a complete button`,
    JSON.stringify(button)
  );
  assert(!defaultToolbarButtons.includes(button), `${name} is not in the default toolbar`);
}

assert(
  toolbarButtons.strikethrough.actionId === 'toggleStrikethrough' && toolbarButtons.strikethrough.title === 'Strikethrough' &&
    deepLevels.every(level => toolbarButtons[`h${level}`].actionId === `toggleH${level}` && toolbarButtons[`h${level}`].title === `Heading ${level}`),
  'The buttons carry their action ids and titles'
);

assert(
  new Set([...added.map(name => toolbarButtons[name].icon), toolbarButtons.h1.icon, toolbarButtons.h3.icon, toolbarButtons.bold.icon]).size === 7,
  'Every new button has its own icon'
);

(() => {
  const editor = createEditor({ toolbar: true });
  const names = buttonNames(editor);
  assert(
    names.join(' ') === 'bold italic code link h1 h2 h3 bulletList orderedList taskList outdent indent quote viewMode',
    'The default toolbar is unchanged',
    names.join(' ')
  );
  editor.destroy();
})();

assert(
  ['toggleStrikethrough', 'toggleH4', 'toggleH5', 'toggleH6'].every(name => typeof markdownActions[name] === 'function'),
  'markdownActions exports the four actions'
);

console.log('\n📋 Buttons in a toolbar');

const customToolbar = [toolbarButtons.bold, toolbarButtons.strikethrough, toolbarButtons.separator, toolbarButtons.h4, toolbarButtons.h5, toolbarButtons.h6];

(() => {
  const editor = createEditor({ toolbar: true, toolbarButtons: customToolbar });
  const { buttons } = editor.toolbar;
  assert(buttonNames(editor).join(' ') === 'bold strikethrough h4 h5 h6', 'An app can add the four buttons', buttonNames(editor).join(' '));
  assert(
    buttons.strikethrough.getAttribute('aria-label') === 'Strikethrough' && buttons.h4.getAttribute('aria-label') === 'Heading 4' &&
      buttons.h5.title === 'Heading 5' && buttons.h6.title === 'Heading 6',
    'The buttons are named for screen readers and tooltips'
  );
  assert(
    added.every(name => buttons[name].querySelector('svg')?.getAttribute('aria-hidden') === 'true'),
    'The new icons survive sanitizing and are hidden from screen readers'
  );
  editor.destroy();
})();

await (async () => {
  for (const level of deepLevels) {
    const editor = createEditor({ toolbar: true, toolbarButtons: customToolbar, value: 'Title\nbody' });
    const marker = '#'.repeat(level);
    editor.textarea.setSelectionRange(2, 2);
    editor.toolbar.buttons[`h${level}`].click();
    await new Promise(resolve => setTimeout(resolve, 0));
    const tag = editor.preview.querySelector(`h${level}`);
    assert(
      editor.getValue() === `${marker} Title\nbody` && tag?.textContent === `${marker} Title`,
      `The h${level} button makes the line a heading`,
      `${JSON.stringify(editor.getValue())} ${editor.preview.innerHTML}`
    );

    editor.toolbar.updateButtonStates();
    const pressed = deepLevels.filter(other => editor.toolbar.buttons[`h${other}`].getAttribute('aria-pressed') === 'true');
    assert(pressed.length === 1 && pressed[0] === level, `Only the h${level} button is pressed on an h${level} line`, pressed.join(' '));

    editor.toolbar.buttons[`h${level}`].click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert(editor.getValue() === 'Title\nbody' && !editor.preview.querySelector(`h${level}`), `A second click on h${level} removes the heading`, JSON.stringify(editor.getValue()));
    editor.destroy();
  }
})();

await (async () => {
  const editor = createEditor({ toolbar: true, toolbarButtons: customToolbar, value: 'an old price' });
  const button = editor.toolbar.buttons.strikethrough;
  editor.textarea.setSelectionRange(3, 6);
  button.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert(
    editor.getValue() === 'an ~~old~~ price' && editor.preview.querySelector('del')?.textContent === '~~old~~',
    'The strikethrough button strikes the selection',
    `${JSON.stringify(editor.getValue())} ${editor.preview.innerHTML}`
  );
  assert(editor.textarea.selectionStart === 5 && editor.textarea.selectionEnd === 8, 'The struck text stays selected', `${editor.textarea.selectionStart}-${editor.textarea.selectionEnd}`);

  editor.toolbar.updateButtonStates();
  assert(button.getAttribute('aria-pressed') === 'true' && button.classList.contains('active'), 'The button is pressed inside struck text');
  assert(editor.toolbar.buttons.bold.getAttribute('aria-pressed') === 'false', 'Bold is not pressed inside struck text');

  editor.textarea.setSelectionRange(13, 13);
  editor.toolbar.updateButtonStates();
  assert(button.getAttribute('aria-pressed') === 'false', 'The button is not pressed outside struck text');

  editor.textarea.setSelectionRange(6, 6);
  button.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert(editor.getValue() === 'an old price' && !editor.preview.querySelector('del'), 'A second click removes the strikethrough', JSON.stringify(editor.getValue()));
  editor.destroy();
})();

console.log('\n📋 Actions without a button');

await (async () => {
  const editor = createEditor({ value: 'an old price' });
  const realWarn = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    editor.textarea.setSelectionRange(4, 4);
    const struck = await editor.performAction('toggleStrikethrough');
    assert(struck === true && editor.getValue() === 'an ~~old~~ price', 'performAction runs toggleStrikethrough with no toolbar', `${struck} ${JSON.stringify(editor.getValue())}`);

    for (const level of deepLevels) {
      editor.setValue('Title');
      const done = await editor.performAction(`toggleH${level}`);
      assert(done === true && editor.getValue() === `${'#'.repeat(level)} Title`, `performAction runs toggleH${level} with no toolbar`, `${done} ${JSON.stringify(editor.getValue())}`);
    }
    assert(warnings.length === 0, 'No action is reported as unknown', warnings.join(' | '));
  } finally {
    console.warn = realWarn;
  }
  editor.destroy();
})();

console.log('\n📋 Disabled headings and read-only editors');

await (async () => {
  const editor = createEditor({ toolbar: true, toolbarButtons: customToolbar, value: 'Title', disable: ['headings'] });
  assert(buttonNames(editor).join(' ') === 'bold strikethrough', 'Disabling headings removes the h4 to h6 buttons', buttonNames(editor).join(' '));
  const separators = editor.toolbar.container.querySelectorAll('.overtype-toolbar-separator').length;
  assert(separators === 0, 'No separator is left at the end', `${separators} separators`);

  for (const level of deepLevels) {
    const done = await editor.performAction(`toggleH${level}`);
    assert(done === false && editor.getValue() === 'Title', `performAction refuses toggleH${level} when headings are disabled`, `${done} ${JSON.stringify(editor.getValue())}`);
  }

  editor.reinit({ disable: ['h5'] });
  assert(buttonNames(editor).join(' ') === 'bold strikethrough h4 h6', 'Disabling h5 removes only the h5 button', buttonNames(editor).join(' '));
  assert(await editor.performAction('toggleH4') === true && editor.getValue() === '#### Title', 'h4 still works when only h5 is disabled', JSON.stringify(editor.getValue()));
  assert(await editor.performAction('toggleH5') === false && editor.getValue() === '#### Title', 'h5 is refused when only h5 is disabled', JSON.stringify(editor.getValue()));
  editor.destroy();
})();

await (async () => {
  const editor = createEditor({ toolbar: true, toolbarButtons: customToolbar, value: 'an old price', textareaProps: { readOnly: true } });
  editor.textarea.setSelectionRange(3, 6);
  await editor.performAction('toggleStrikethrough');
  await editor.performAction('toggleH4');
  assert(editor.textarea.readOnly && editor.getValue() === 'an old price', 'A read-only editor is left alone', JSON.stringify(editor.getValue()));
  editor.destroy();
})();

console.log('\n📋 Styles');

(() => {
  const css = generateStyles();
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(match => ({
    selectors: match[1].split(',').map(selector => selector.replace(/\/\*[\s\S]*?\*\//g, '').trim()),
    body: match[2]
  }));
  const declared = (selector, property) => rules
    .filter(rule => rule.selectors.includes(selector))
    .map(rule => new RegExp(`(?:^|[;\\s])${property}:\\s*([^;]+);`).exec(rule.body)?.[1].trim())
    .filter(Boolean);

  for (const level of [1, 2, 3, 4, 5, 6]) {
    const edit = `.overtype-wrapper .overtype-preview h${level}`;
    assert(
      declared(edit, 'font-size').join() === 'inherit !important' && declared(edit, 'display').join() === 'inline !important' &&
        declared(edit, 'line-height').join() === 'inherit !important' && declared(edit, 'margin').join() === '0 !important' &&
        declared(edit, 'padding').join() === '0 !important',
      `h${level} keeps the text size and line box of plain text while editing`,
      `${declared(edit, 'font-size')} | ${declared(edit, 'display')} | ${declared(edit, 'line-height')} | ${declared(edit, 'margin')} | ${declared(edit, 'padding')}`
    );
  }

  for (const level of deepLevels) {
    const color = declared(`.overtype-wrapper .overtype-preview h${level}`, 'color').join();
    assert(color === `var(--h${level}, var(--h3, #3d8a51)) !important`, `h${level} uses its theme color, or the h3 color`, color);
  }

  const previewSize = level => parseFloat(declared(`.overtype-container[data-mode="preview"] .overtype-wrapper .overtype-preview h${level}`, 'font-size').join());
  const sizes = [1, 2, 3, 4, 5, 6].map(previewSize);
  assert(
    sizes.every(size => size > 0) && sizes.every((size, index) => index === 0 || size < sizes[index - 1]),
    'Preview mode gives each heading level a smaller size than the one above',
    sizes.join(' ')
  );
  for (const level of deepLevels) {
    const selector = `.overtype-container[data-mode="preview"] .overtype-wrapper .overtype-preview h${level}`;
    assert(
      declared(selector, 'display').join() === 'block !important' && declared(selector, 'font-weight').join() === '600 !important' &&
        declared(selector, 'color').join().startsWith(`var(--preview-h${level}, var(--preview-h${level}-default, var(--preview-h3,`),
      `Preview mode styles h${level} like the other headings`,
      `${declared(selector, 'display')} | ${declared(selector, 'font-weight')} | ${declared(selector, 'color')}`
    );
  }
})();

console.log(`\n✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ All strikethrough and heading tests passed!');
}
