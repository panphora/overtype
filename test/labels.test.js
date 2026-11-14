/**
 * Labels option tests for OverType
 * labels translates the toolbar's accessible name, the view mode menu and button titles.
 * Every word it leaves out stays English.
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

const { OverType, toolbarButtons, defaultToolbarButtons } = await import('../src/overtype.js');
const { formatShortcut } = await import('../src/shortcuts.js');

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
  return new OverType('#editor', { toolbar: true, ...options })[0];
}

function withPlatform(platform, run) {
  const original = Object.getOwnPropertyDescriptor(global, 'navigator');
  Object.defineProperty(global, 'navigator', { configurable: true, value: { platform, userAgent: '' } });
  try {
    run();
  } finally {
    Object.defineProperty(global, 'navigator', original);
  }
}

const toolbarName = editor => editor.toolbar.container.getAttribute('aria-label');
const titleOf = (editor, name) => editor.toolbar.buttons[name].title;
const nameOf = (editor, name) => editor.toolbar.buttons[name].getAttribute('aria-label');

function openViewModeMenu(editor) {
  editor.toolbar.openViewModeDropdown(editor.toolbar.buttons.viewMode);
  return editor.toolbar.activeDropdown;
}

function menuItemTexts(menu) {
  return [...menu.querySelectorAll('[role="menuitemradio"]')].map(item => {
    const clone = item.cloneNode(true);
    clone.querySelectorAll('.overtype-dropdown-icon').forEach(icon => icon.remove());
    return clone.textContent;
  });
}

const german = {
  toolbar: 'Formatierung',
  viewModes: { normal: 'Bearbeiten', plain: 'Nur Text', preview: 'Vorschau' },
  buttons: { bold: 'Fett', italic: 'Kursiv', link: 'Link einfügen', viewMode: 'Ansicht' }
};

console.log('🧪 Running Labels Tests...\n');

console.log('📋 English by default');

(() => {
  const editor = createEditor();
  const menu = openViewModeMenu(editor);
  assert(toolbarName(editor) === 'Formatting toolbar', 'The toolbar keeps its English name', toolbarName(editor));
  assert(titleOf(editor, 'bold') === `Bold (${formatShortcut('Mod+B')})` && nameOf(editor, 'bold') === titleOf(editor, 'bold'), 'Buttons keep their English titles', titleOf(editor, 'bold'));
  assert(menu.getAttribute('aria-label') === 'View mode' && menuItemTexts(menu).join('|') === 'Normal Edit|Plain Textarea|Preview Mode', 'The view mode menu stays English', `${menu.getAttribute('aria-label')}: ${menuItemTexts(menu).join('|')}`);
  editor.destroy();
})();

console.log('\n📋 Translating');

(() => {
  const editor = createEditor({ labels: german });
  assert(toolbarName(editor) === 'Formatierung', 'labels.toolbar names the toolbar', toolbarName(editor));
  assert(titleOf(editor, 'bold') === `Fett (${formatShortcut('Mod+B')})`, 'A translated title keeps its shortcut', titleOf(editor, 'bold'));
  assert(nameOf(editor, 'bold') === titleOf(editor, 'bold') && nameOf(editor, 'link') === `Link einfügen (${formatShortcut('Mod+K')})`, 'The accessible name matches the translated title', nameOf(editor, 'link'));
  assert(titleOf(editor, 'viewMode') === 'Ansicht', 'A button without a shortcut shows only the translated title', titleOf(editor, 'viewMode'));
  assert(titleOf(editor, 'code') === `Inline Code (${formatShortcut('Mod+E')})` && titleOf(editor, 'h1') === `Heading 1 (${formatShortcut('Mod+Alt+1')})`, 'Buttons the labels leave out stay English', `${titleOf(editor, 'code')} / ${titleOf(editor, 'h1')}`);

  const menu = openViewModeMenu(editor);
  assert(menuItemTexts(menu).join('|') === 'Bearbeiten|Nur Text|Vorschau', 'labels.viewModes names the menu items', menuItemTexts(menu).join('|'));
  assert(menu.getAttribute('aria-label') === 'Ansicht', 'The menu takes the name of the view mode button', menu.getAttribute('aria-label'));
  const checked = menu.querySelector('[aria-checked="true"]');
  assert(checked?.querySelector('.overtype-dropdown-icon')?.textContent === '✓' && checked.textContent === '✓Bearbeiten', 'The current mode keeps its check mark', checked?.textContent);

  [...menu.querySelectorAll('[role="menuitemradio"]')][2].click();
  assert(editor.container.dataset.mode === 'preview', 'A translated menu item still switches the mode', editor.container.dataset.mode);
  editor.destroy();
})();

for (const [platform, bold] of [['MacIntel', 'Fett (⌘B)'], ['Win32', 'Fett (Ctrl+B)']]) {
  withPlatform(platform, () => {
    const editor = createEditor({ labels: german });
    assert(titleOf(editor, 'bold') === bold, `The shortcut follows the platform on ${platform}`, titleOf(editor, 'bold'));
    editor.destroy();
  });
}

(() => {
  const editor = createEditor({ labels: { viewModes: { preview: 'Aperçu' }, buttons: { quote: 'Citation' } } });
  const menu = openViewModeMenu(editor);
  assert(menuItemTexts(menu).join('|') === 'Normal Edit|Plain Textarea|Aperçu', 'Each view mode falls back to English on its own', menuItemTexts(menu).join('|'));
  assert(toolbarName(editor) === 'Formatting toolbar' && menu.getAttribute('aria-label') === 'View mode', 'A partial labels object leaves the other names English', `${toolbarName(editor)} / ${menu.getAttribute('aria-label')}`);
  assert(titleOf(editor, 'quote') === `Citation (${formatShortcut('Mod+Shift+.')})`, 'One button can be translated alone', titleOf(editor, 'quote'));
  editor.destroy();
})();

console.log('\n📋 Custom buttons and the buttons added by apps');

(() => {
  const save = { name: 'save', icon: '<svg viewBox="0 0 18 18"></svg>', title: 'Save', shortcut: 'Mod+S', action: () => {} };
  const bare = { name: 'bare', icon: '<svg viewBox="0 0 18 18"></svg>', action: () => {} };
  const untranslated = { name: 'untranslated', icon: '<svg viewBox="0 0 18 18"></svg>', title: 'Keep me', action: () => {} };
  const editor = createEditor({
    toolbarButtons: [toolbarButtons.strikethrough, toolbarButtons.h4, save, bare, untranslated],
    labels: { buttons: { save: 'Speichern', bare: 'Ohne Titel', strikethrough: 'Durchgestrichen', h4: 'Überschrift 4', missing: 'Nirgends' } }
  });
  assert(titleOf(editor, 'save') === `Speichern (${formatShortcut('Mod+S')})`, 'A custom button is translated by its name', titleOf(editor, 'save'));
  assert(titleOf(editor, 'bare') === 'Ohne Titel' && nameOf(editor, 'bare') === 'Ohne Titel', 'A custom button with no title takes the label', titleOf(editor, 'bare'));
  assert(titleOf(editor, 'untranslated') === 'Keep me', 'A custom button the labels leave out keeps its own title', titleOf(editor, 'untranslated'));
  assert(titleOf(editor, 'strikethrough') === 'Durchgestrichen' && titleOf(editor, 'h4') === 'Überschrift 4', 'Buttons outside the default toolbar are translated too', `${titleOf(editor, 'strikethrough')} / ${titleOf(editor, 'h4')}`);
  assert(Object.keys(editor.toolbar.buttons).join(' ') === 'strikethrough h4 save bare untranslated', 'A label for a button that is not in the toolbar adds nothing', Object.keys(editor.toolbar.buttons).join(' '));
  editor.destroy();
})();

(() => {
  const editor = createEditor({
    fileUpload: { enabled: true, onInsertFile: () => '' },
    disable: ['headings'],
    labels: { buttons: { upload: 'Datei hochladen', h1: 'Überschrift 1' } }
  });
  assert(titleOf(editor, 'upload') === 'Datei hochladen', 'The upload button is translated', titleOf(editor, 'upload'));
  assert(!editor.toolbar.buttons.h1, 'A label does not bring back a disabled button');
  editor.destroy();
})();

console.log('\n📋 Only real labels count');

(() => {
  const inherited = { name: 'toString', icon: '<svg viewBox="0 0 18 18"></svg>', title: 'To text', action: () => {} };
  const constructorButton = { name: 'constructor', icon: '<svg viewBox="0 0 18 18"></svg>', action: () => {} };
  const editor = createEditor({ toolbarButtons: [inherited, constructorButton, toolbarButtons.bold], labels: { buttons: {} } });
  assert(titleOf(editor, 'toString') === 'To text', 'A button named toString keeps its own title', titleOf(editor, 'toString'));
  assert(titleOf(editor, 'constructor') === '' && nameOf(editor, 'constructor') === 'constructor', 'A button named constructor gets no inherited label', `${JSON.stringify(titleOf(editor, 'constructor'))} / ${nameOf(editor, 'constructor')}`);
  editor.destroy();

  const own = createEditor({ toolbarButtons: [inherited], labels: { buttons: { toString: 'Als Text' } } });
  assert(titleOf(own, 'toString') === 'Als Text', 'An own toString key is a label like any other', titleOf(own, 'toString'));
  own.destroy();

  const viaPrototype = createEditor({ labels: { buttons: Object.create({ bold: 'Geerbt' }) } });
  assert(titleOf(viaPrototype, 'bold') === `Bold (${formatShortcut('Mod+B')})`, 'A label on the prototype of labels.buttons is ignored', titleOf(viaPrototype, 'bold'));
  viaPrototype.destroy();
})();

(() => {
  const editor = createEditor({
    labels: { toolbar: '   ', viewModes: { normal: '', plain: 42, preview: null }, buttons: { bold: '', italic: 7, code: ' ', link: ['Link'] } }
  });
  const menu = openViewModeMenu(editor);
  assert(toolbarName(editor) === 'Formatting toolbar', 'A blank toolbar name stays English', JSON.stringify(toolbarName(editor)));
  assert(menuItemTexts(menu).join('|') === 'Normal Edit|Plain Textarea|Preview Mode', 'Empty and non-text view modes stay English', menuItemTexts(menu).join('|'));
  assert(
    ['bold', 'italic', 'code', 'link'].every(name => titleOf(editor, name) === `${toolbarButtons[name].title} (${formatShortcut(toolbarButtons[name].shortcut)})`),
    'Empty and non-text button labels stay English',
    ['bold', 'italic', 'code', 'link'].map(name => titleOf(editor, name)).join(' / ')
  );
  editor.destroy();
})();

for (const labels of ['Fett', 7, true, ['Fett'], { buttons: 'Fett', viewModes: 'Vorschau' }, { buttons: ['Fett'] }]) {
  let editor;
  let error = null;
  try {
    editor = createEditor({ labels });
  } catch (caught) {
    error = caught;
  }
  assert(
    !error && toolbarName(editor) === 'Formatting toolbar' && titleOf(editor, 'bold') === `Bold (${formatShortcut('Mod+B')})`,
    `labels: ${JSON.stringify(labels)} leaves the toolbar English`,
    error ? error.message : `${toolbarName(editor)} / ${titleOf(editor, 'bold')}`
  );
  editor?.destroy();
}

console.log('\n📋 OverType.defaultLabels');

(() => {
  const defaults = OverType.defaultLabels;
  const editor = createEditor({ toolbarButtons: Object.values(toolbarButtons).filter(button => button.name !== 'separator') });
  const menu = openViewModeMenu(editor);
  assert(defaults.toolbar === toolbarName(editor), 'defaultLabels.toolbar is the name the toolbar uses', defaults.toolbar);
  assert(
    [defaults.viewModes.normal, defaults.viewModes.plain, defaults.viewModes.preview].join('|') === menuItemTexts(menu).join('|'),
    'defaultLabels.viewModes holds the menu items the toolbar shows',
    JSON.stringify(defaults.viewModes)
  );

  const titled = Object.keys(editor.toolbar.buttons);
  const mismatched = titled.filter(name => {
    const shortcut = toolbarButtons[name].shortcut;
    return titleOf(editor, name) !== (shortcut ? `${defaults.buttons[name]} (${formatShortcut(shortcut)})` : defaults.buttons[name]);
  });
  assert(mismatched.length === 0 && titled.length >= 19, 'defaultLabels.buttons holds the title of every built-in button', `mismatched: ${mismatched.join(' ')}, buttons: ${titled.length}`);
  assert(Object.keys(defaults.buttons).sort().join(' ') === titled.slice().sort().join(' '), 'defaultLabels.buttons lists the built-in buttons and nothing else', Object.keys(defaults.buttons).join(' '));
  assert(defaults.buttons.viewMode === menu.getAttribute('aria-label'), 'defaultLabels.buttons.viewMode names the view mode menu', menu.getAttribute('aria-label'));
  assert(
    Object.isFrozen(defaults) && Object.isFrozen(defaults.viewModes) && Object.isFrozen(defaults.buttons),
    'defaultLabels cannot be changed by accident'
  );
  editor.destroy();
})();

(() => {
  const spanish = { ...OverType.defaultLabels, buttons: { ...OverType.defaultLabels.buttons, bold: 'Negrita' } };
  const editor = createEditor({ labels: spanish });
  assert(titleOf(editor, 'bold') === `Negrita (${formatShortcut('Mod+B')})` && titleOf(editor, 'italic') === `Italic (${formatShortcut('Mod+I')})`, 'A copy of defaultLabels with one change works as labels', `${titleOf(editor, 'bold')} / ${titleOf(editor, 'italic')}`);
  editor.destroy();
})();

console.log('\n📋 reinit');

(() => {
  const editor = createEditor();
  const english = editor.toolbar.container;
  editor.reinit({ labels: german });
  const translated = editor.toolbar.container;
  assert(translated !== english && !english.isConnected && translated.isConnected, 'reinit({ labels }) rebuilds the toolbar');
  assert(toolbarName(editor) === 'Formatierung' && titleOf(editor, 'bold') === `Fett (${formatShortcut('Mod+B')})`, 'The rebuilt toolbar uses the new words', `${toolbarName(editor)} / ${titleOf(editor, 'bold')}`);
  assert(document.querySelectorAll('.overtype-toolbar').length === 1, 'Only one toolbar is left', `${document.querySelectorAll('.overtype-toolbar').length} toolbars`);
  assert(menuItemTexts(openViewModeMenu(editor)).join('|') === 'Bearbeiten|Nur Text|Vorschau', 'The menu uses the new words', '');
  editor.toolbar.closeViewModeDropdown();

  editor.reinit({ labels: { ...german, buttons: { ...german.buttons } } });
  assert(editor.toolbar.container === translated, 'reinit with the same words keeps the toolbar', '');
  editor.reinit({ placeholder: 'Schreiben...' });
  assert(editor.toolbar.container === translated && toolbarName(editor) === 'Formatierung', 'reinit of another option keeps the translated toolbar', toolbarName(editor));

  const changing = { buttons: { bold: 'Gras' } };
  editor.reinit({ labels: changing });
  changing.buttons.bold = 'Negrita';
  editor.reinit({ labels: changing });
  assert(titleOf(editor, 'bold') === `Negrita (${formatShortcut('Mod+B')})`, 'reinit picks up a labels object that was changed in place', titleOf(editor, 'bold'));

  editor.reinit({ labels: null });
  assert(toolbarName(editor) === 'Formatting toolbar' && titleOf(editor, 'bold') === `Bold (${formatShortcut('Mod+B')})`, 'reinit({ labels: null }) returns to English', `${toolbarName(editor)} / ${titleOf(editor, 'bold')}`);
  editor.destroy();
})();

(() => {
  const editor = createEditor();
  editor.hideToolbar();
  editor.reinit({ labels: german });
  const hidden = editor.toolbar.container.classList.contains('overtype-toolbar-hidden');
  assert(hidden && toolbarName(editor) === 'Formatierung', 'A hidden toolbar stays hidden when reinit changes its labels', `hidden: ${hidden}, name: ${toolbarName(editor)}`);

  editor.reinit({ toolbarButtons: [toolbarButtons.bold, toolbarButtons.viewMode] });
  assert(editor.toolbar.container.classList.contains('overtype-toolbar-hidden'), 'A hidden toolbar stays hidden when reinit changes its buttons');
  editor.reinit({ disable: ['lists'] });
  assert(editor.toolbar.container.classList.contains('overtype-toolbar-hidden'), 'A hidden toolbar stays hidden when reinit changes disable');

  editor.showToolbar();
  assert(!editor.toolbar.container.classList.contains('overtype-toolbar-hidden') && titleOf(editor, 'bold') === `Fett (${formatShortcut('Mod+B')})`, 'showToolbar shows the translated toolbar again');
  editor.reinit({ labels: null });
  assert(!editor.toolbar.container.classList.contains('overtype-toolbar-hidden'), 'A visible toolbar stays visible through reinit');
  editor.destroy();
})();

(() => {
  const editor = createEditor({ toolbar: false, labels: german });
  assert(!editor.toolbar, 'labels alone do not create a toolbar');
  editor.reinit({ labels: { ...german, toolbar: 'Werkzeuge' } });
  assert(!editor.toolbar, 'reinit({ labels }) does not create a toolbar either');
  editor.reinit({ toolbar: true });
  assert(toolbarName(editor) === 'Werkzeuge' && titleOf(editor, 'bold') === `Fett (${formatShortcut('Mod+B')})`, 'A toolbar turned on later uses the labels', toolbarName(editor));
  editor.destroy();
})();

(() => {
  const editor = createEditor({ toolbar: false });
  editor.showToolbar();
  editor.reinit({ labels: german });
  assert(editor.toolbar && toolbarName(editor) === 'Formatierung', 'A toolbar made by showToolbar() survives reinit({ labels })', editor.toolbar ? toolbarName(editor) : 'no toolbar');
  editor.reinit({ toolbar: false });
  assert(!editor.toolbar && !document.querySelector('.overtype-toolbar'), 'reinit({ toolbar: false }) still removes it');
  editor.destroy();
})();

console.log('\n📋 Data attributes');

(() => {
  document.body.innerHTML = `<div id="editor" data-ot-toolbar="true" data-ot-labels='{"toolbar":"Barre","buttons":{"bold":"Gras"}}'></div>`;
  const [editor] = OverType.initFromData('#editor');
  assert(toolbarName(editor) === 'Barre' && titleOf(editor, 'bold') === `Gras (${formatShortcut('Mod+B')})`, 'data-ot-labels takes the labels as JSON', `${toolbarName(editor)} / ${titleOf(editor, 'bold')}`);
  assert(titleOf(editor, 'italic') === `Italic (${formatShortcut('Mod+I')})`, 'Words the JSON leaves out stay English', titleOf(editor, 'italic'));
  editor.destroy();
})();

assert(defaultToolbarButtons.every(button => button.name === 'separator' || OverType.defaultLabels.buttons[button.name] === button.title), 'The labels option leaves the built-in button definitions untouched');

console.log(`\n✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ All labels tests passed!');
}
