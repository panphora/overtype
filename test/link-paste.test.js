/**
 * Link paste tests for OverType
 * Pasting one safe absolute URL over selected text writes [selected text](url).
 * Every other paste is left to the browser, which the paste() helper stands in for.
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
const { MarkdownParser } = await import('../src/parser.js');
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

const URL = 'https://example.com/page';

function createEditor(options = {}) {
  document.body.innerHTML = '<div id="editor"></div>';
  return new OverType('#editor', options)[0];
}

// 'a |b| c' selects b, and 'a | c' places a collapsed cursor
function select(textarea, marked) {
  const start = marked.indexOf('|');
  const second = marked.indexOf('|', start + 1);
  textarea.value = marked.replace(/\|/g, '');
  textarea.setSelectionRange(start, second === -1 ? start : second - 1);
}

function marked(textarea) {
  const { value, selectionStart, selectionEnd } = textarea;
  if (selectionStart === selectionEnd) return `${value.slice(0, selectionStart)}|${value.slice(selectionStart)}`;
  return `${value.slice(0, selectionStart)}|${value.slice(selectionStart, selectionEnd)}|${value.slice(selectionEnd)}`;
}

function paste(textarea, text, files = []) {
  const event = new w.Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: { files, getData: type => (type === 'text/plain' ? text : '') }
  });
  textarea.dispatchEvent(event);
  if (!event.defaultPrevented && !textarea.readOnly && !textarea.disabled) {
    textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, 'end');
    textarea.dispatchEvent(new w.Event('input', { bubbles: true }));
  }
  return event;
}

function key(textarea, type, init) {
  textarea.dispatchEvent(new w.KeyboardEvent(type, { bubbles: true, cancelable: true, ...init }));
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

function pasteInto(before, text = URL, options = {}) {
  const editor = createEditor(options);
  select(editor.textarea, before);
  const event = paste(editor.textarea, text);
  const result = { after: marked(editor.textarea), linked: event.defaultPrevented, editor };
  return result;
}

function expectLink(before, after, testName, text = URL, options = {}) {
  const result = pasteInto(before, text, options);
  assert(result.linked && result.after === after, testName, `linked: ${result.linked}, got ${JSON.stringify(result.after)}`);
  result.editor.destroy();
}

function expectNormalPaste(before, after, testName, text = URL, options = {}) {
  const result = pasteInto(before, text, options);
  assert(!result.linked && result.after === after, testName, `linked: ${result.linked}, got ${JSON.stringify(result.after)}`);
  result.editor.destroy();
}

console.log('🧪 Running Link Paste Tests...\n');

console.log('📋 Making a link');

expectLink('see |this| page', `see [this](${URL})| page`, 'A URL pasted over selected text makes a link');
expectLink('see |this page|', `see [this page](${URL})|`, 'The selection can hold several words');
expectLink('|x|', `[x](${URL})|`, 'A one-letter selection works');
expectLink('a |word |b', `a [word](${URL})| b`, 'A trailing space in the selection stays outside the link');
expectLink('a|  word\t|b', `a  [word](${URL})|\tb`, 'Leading and trailing spaces stay outside the link');
expectLink('**|bold|** text', `**[bold](${URL})|** text`, 'Text inside bold can be linked');
expectLink('- |item|', `- [item](${URL})|`, 'Text in a list item can be linked');
expectLink('# |Title|', `# [Title](${URL})|`, 'Text in a heading can be linked');
expectLink('a |b [x] c| d', `a [b [x] c](${URL})| d`, 'Brackets that pair up are fine in the link text');
expectLink('[one](https://one.example) |two|', `[one](https://one.example) [two](${URL})|`, 'Text next to another link can be linked');
expectLink('see |this|', 'see [this](https://en.wikipedia.org/wiki/Otter_(animal))|', 'A URL with matching parentheses makes a link', 'https://en.wikipedia.org/wiki/Otter_(animal)');
expectLink('see |this|', `see [this](${URL})|`, 'Spaces and a line break around the pasted URL are trimmed', `  ${URL}\n`);

(() => {
  const changes = [];
  const editor = createEditor({ onChange: value => changes.push(value) });
  changes.length = 0;
  let inputs = 0;
  editor.textarea.addEventListener('input', () => inputs++);
  select(editor.textarea, 'see |this| page');
  paste(editor.textarea, URL);
  const anchor = editor.preview.querySelector('a');
  assert(inputs === 1 && changes.length === 1 && changes[0] === `see [this](${URL}) page`, 'A link paste fires one input event and one onChange', `inputs ${inputs}, changes ${JSON.stringify(changes)}`);
  assert(anchor?.getAttribute('href') === URL, 'The preview shows the pasted link', editor.preview.innerHTML);
  editor.destroy();
})();

console.log('\n📋 Native undo history');

(() => {
  const editor = createEditor();
  const original = document.execCommand;
  const commands = [];
  let rangeTextCalls = 0;
  let inputs = 0;
  const setRangeText = editor.textarea.setRangeText.bind(editor.textarea);
  editor.textarea.setRangeText = (...args) => { rangeTextCalls++; return setRangeText(...args); };
  editor.textarea.addEventListener('input', () => inputs++);
  document.execCommand = (command, _showUI, text) => {
    const { selectionStart, selectionEnd } = editor.textarea;
    commands.push({ command, text, selectionStart, selectionEnd });
    setRangeText(text, selectionStart, selectionEnd, 'end');
    editor.textarea.dispatchEvent(new w.Event('input', { bubbles: true }));
    return true;
  };
  try {
    select(editor.textarea, 'see |this | page');
    const event = paste(editor.textarea, URL);
    assert(
      event.defaultPrevented && commands.length === 1 && commands[0].command === 'insertText' &&
        commands[0].text === `[this](${URL})` && commands[0].selectionStart === 4 && commands[0].selectionEnd === 8,
      'The link is written with execCommand insertText over the selected text',
      JSON.stringify(commands)
    );
    assert(rangeTextCalls === 0 && inputs === 1, 'execCommand is not followed by setRangeText or a second input event', `setRangeText ${rangeTextCalls}, inputs ${inputs}`);
    assert(marked(editor.textarea) === `see [this](${URL})|  page`, 'The cursor ends after the link', marked(editor.textarea));
  } finally {
    document.execCommand = original;
  }
  editor.destroy();
})();

(() => {
  const editor = createEditor();
  const original = document.execCommand;
  let inputs = 0;
  editor.textarea.addEventListener('input', () => inputs++);
  document.execCommand = () => false;
  try {
    select(editor.textarea, 'see |this| page');
    paste(editor.textarea, URL);
    assert(marked(editor.textarea) === `see [this](${URL})| page` && inputs === 1, 'When execCommand refuses, setRangeText writes the link and one input event fires', `${marked(editor.textarea)}, inputs ${inputs}`);
  } finally {
    document.execCommand = original;
  }
  editor.destroy();
})();

console.log('\n📋 Pastes that stay normal');

expectNormalPaste('see | page', `see ${URL}| page`, 'No selection pastes the URL as text');
expectNormalPaste('see |one\ntwo| page', `see ${URL}| page`, 'A selection across lines pastes normally');
expectNormalPaste('see |   | page', `see ${URL}| page`, 'A selection of only spaces pastes normally');
expectNormalPaste('see |https://old.example/a| page', `see ${URL}| page`, 'A selected URL is replaced');
expectNormalPaste('write |mailto:me@old.example|', `write ${URL}|`, 'A selected mailto URL is replaced');
expectNormalPaste('|[text](https://old.example)|', `${URL}|`, 'A selected link is replaced');
expectNormalPaste('see |[text](https://old.example) now|', `see ${URL}|`, 'A selection that holds a link pastes normally');
expectNormalPaste('[so|me| text](https://old.example)', `[so${URL}| text](https://old.example)`, 'A selection inside link text pastes normally');
expectNormalPaste('[text](|url|)', `[text](${URL}|)`, 'Pasting over the url placeholder of a new link fills it in');
expectNormalPaste('[text](|/old/path|)', `[text](${URL}|)`, 'Pasting over a relative link destination replaces it');
expectNormalPaste('[text](/a "ti|tl|e")', `[text](/a "ti${URL}|e")`, 'A selection inside a link title pastes normally');
expectNormalPaste('[te|xt](/a) more| text', `[te${URL}| text`, 'A selection that starts inside a link pastes normally');
expectNormalPaste('a |b ] c| d', `a ${URL}| d`, 'An unmatched bracket in the selection pastes normally');
expectNormalPaste('use `some |code| here`', `use \`some ${URL}| here\``, 'A selection inside inline code pastes normally');
expectNormalPaste('```\nconst |x| = 1\n```', `\`\`\`\nconst ${URL}| = 1\n\`\`\``, 'A selection inside a fenced code block pastes normally');
expectNormalPaste('\\|word|', `\\${URL}|`, 'A selection after a backslash pastes normally');
expectNormalPaste('!|word|', `!${URL}|`, 'A selection after ! pastes normally, so it does not become an image');
expectNormalPaste('see |this|', 'see https://x.example/a)b|', 'A URL with an unmatched parenthesis pastes normally', 'https://x.example/a)b');
expectNormalPaste('see |this|', 'see https://x.example/a\\)b|', 'A URL the link syntax would read differently pastes normally', 'https://x.example/a\\)b');

(() => {
  const editor = createEditor();
  const findRenderableLinks = MarkdownParser.findRenderableLinks;
  let scans = 0;
  MarkdownParser.findRenderableLinks = function (...args) {
    scans++;
    return findRenderableLinks.apply(this, args);
  };
  try {
    select(editor.textarea, 'see | page');
    paste(editor.textarea, URL);
    select(editor.textarea, 'see |this| page');
    paste(editor.textarea, 'plain words');
    assert(scans === 0, 'Pastes without a selection or without a URL do not scan the document', `scanned ${scans} times`);
    select(editor.textarea, 'see |this| page');
    paste(editor.textarea, URL);
    assert(scans > 0, 'A URL pasted over a selection scans for links', `scanned ${scans} times`);
  } finally {
    MarkdownParser.findRenderableLinks = findRenderableLinks;
  }
  editor.destroy();
})();

expectLink('```\nconst |x| = 1\n```', `\`\`\`\nconst [x](${URL})| = 1\n\`\`\``, 'With code disabled, text between fences can be linked', URL, { disable: ['code'] });

console.log('\n📋 Which pasted text counts as a URL');

for (const url of ['http://example.com', 'https://example.com/a?b=c#d', 'HTTPS://EXAMPLE.COM/PATH', 'mailto:me@example.com', 'ftp://example.com/file', 'ftps://example.com/file']) {
  expectLink('see |this|', `see [this](${url})|`, `Links ${url}`, url);
}

const notLinked = [
  'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:x', 'file:///etc/hosts',
  'tel:+15551234', 'sms:+15551234', 'blob:https://example.com/1',
  '/relative/path', '#anchor', 'example.com', 'www.example.com', 'just words',
  'https://', 'http:', 'mailto:', 'ftp://',
  'https://a.example https://b.example', 'https://a.example/a b', 'https://a.example\nhttps://b.example',
  'see https://a.example', ''
];
for (const text of notLinked) {
  expectNormalPaste('see |this|', `see ${text}|`, `Pastes ${JSON.stringify(text)} as text`, text);
}

(() => {
  const candidates = [
    'http://a.example', 'https://a.example', 'mailto:a@a.example', 'ftp://a.example', 'ftps://a.example',
    'javascript:alert(1)', 'data:text/html,x', 'tel:+1555', 'sms:+1555', 'vbscript:x', 'file:///x', 'ws://a.example', 'custom:thing'
  ];
  const disagreements = candidates.filter(url => {
    const result = pasteInto('see |this|', url);
    result.editor.destroy();
    const parserAllows = MarkdownParser.sanitizeUrl(url) === url;
    return result.linked !== parserAllows || MarkdownParser.hasSafeProtocol(url) !== parserAllows;
  });
  assert(disagreements.length === 0, 'Link paste accepts exactly the protocols sanitizeUrl allows', `Disagree on: ${disagreements.join(', ')}`);
})();

console.log('\n📋 Plain paste shortcut');

withPlatform('Win32', () => {
  const editor = createEditor();
  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
  const plain = paste(editor.textarea, URL);
  assert(!plain.defaultPrevented && marked(editor.textarea) === `see ${URL}| page`, 'Ctrl+Shift+V pastes the URL as text', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  const next = paste(editor.textarea, URL);
  assert(next.defaultPrevented && marked(editor.textarea) === `see [this](${URL})| page`, 'The paste after a plain paste makes a link again', marked(editor.textarea));
  editor.destroy();
});

withPlatform('Linux x86_64', () => {
  const editor = createEditor();
  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
  key(editor.textarea, 'keyup', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
  assert(paste(editor.textarea, URL).defaultPrevented, 'Releasing the keys without a paste clears the plain paste', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
  key(editor.textarea, 'keydown', { key: 'Control', code: 'ControlLeft', ctrlKey: true });
  key(editor.textarea, 'keydown', { key: 'v', code: 'KeyV', ctrlKey: true });
  assert(paste(editor.textarea, URL).defaultPrevented, 'A later Ctrl+V makes a link', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'V', code: 'KeyV', metaKey: true, shiftKey: true });
  assert(paste(editor.textarea, URL).defaultPrevented, 'Cmd+Shift+V is not the shortcut off a Mac', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'v', code: 'KeyV', ctrlKey: true });
  assert(paste(editor.textarea, URL).defaultPrevented, 'Ctrl+V without Shift makes a link', marked(editor.textarea));
  editor.destroy();
});

withPlatform('MacIntel', () => {
  const editor = createEditor();
  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'v', code: 'KeyV', metaKey: true, shiftKey: true });
  assert(!paste(editor.textarea, URL).defaultPrevented, 'Cmd+Shift+V pastes the URL as text on a Mac', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: '◊', code: 'KeyV', metaKey: true, shiftKey: true, altKey: true });
  assert(!paste(editor.textarea, URL).defaultPrevented, 'Option+Cmd+Shift+V also pastes as text on a Mac', marked(editor.textarea));

  select(editor.textarea, 'see |this| page');
  key(editor.textarea, 'keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true });
  assert(paste(editor.textarea, URL).defaultPrevented, 'Ctrl+Shift+V is not the shortcut on a Mac', marked(editor.textarea));
  editor.destroy();
});

console.log('\n📋 File pastes');

function fileUploadOptions(inserted) {
  return {
    enabled: true,
    onInsertFile: file => {
      inserted.push(file.name);
      return new Promise(() => {});
    }
  };
}

const imageFile = { name: 'photo.png', type: 'image/png', size: 10 };

(() => {
  const editor = createEditor();
  select(editor.textarea, 'see |this| page');
  const event = paste(editor.textarea, URL, [imageFile]);
  assert(!event.defaultPrevented && marked(editor.textarea) === `see ${URL}| page`, 'A paste with files is left alone when file upload is off', marked(editor.textarea));
  editor.destroy();
})();

for (const [order, start] of [
  ['file upload set at creation', inserted => createEditor({ fileUpload: fileUploadOptions(inserted) })],
  ['file upload added by reinit', inserted => {
    const editor = createEditor();
    editor.reinit({ fileUpload: fileUploadOptions(inserted) });
    return editor;
  }]
]) {
  const inserted = [];
  const editor = start(inserted);
  select(editor.textarea, 'see |this| page');
  const event = paste(editor.textarea, URL, [imageFile]);
  assert(
    event.defaultPrevented && inserted.length === 1 && inserted[0] === 'photo.png' &&
      editor.getValue().includes('![Uploading photo.png (#1)...]()') && !editor.getValue().includes(`](${URL})`),
    `A paste with files goes to the file paste handler (${order})`,
    `inserted ${JSON.stringify(inserted)}, value ${JSON.stringify(editor.getValue())}`
  );

  select(editor.textarea, 'see |this| page');
  const linked = paste(editor.textarea, URL);
  assert(linked.defaultPrevented && marked(editor.textarea) === `see [this](${URL})| page`, `A URL paste still makes a link next to file upload (${order})`, marked(editor.textarea));
  editor.destroy();
}

console.log('\n📋 Turning it off');

expectNormalPaste('see |this| page', `see ${URL}| page`, 'linkPaste: false pastes normally', URL, { linkPaste: false });

(() => {
  const changes = [];
  const editor = createEditor({ onChange: value => changes.push(value) });
  editor.reinit({ linkPaste: false });
  select(editor.textarea, 'see |this| page');
  assert(!paste(editor.textarea, URL).defaultPrevented, 'reinit({ linkPaste: false }) turns it off', marked(editor.textarea));

  editor.reinit({ linkPaste: true });
  editor.reinit({ fontSize: '16px' });
  editor.reinit({ linkPaste: true });
  changes.length = 0;
  select(editor.textarea, 'see |this| page');
  const event = paste(editor.textarea, URL);
  assert(event.defaultPrevented && marked(editor.textarea) === `see [this](${URL})| page`, 'reinit({ linkPaste: true }) turns it back on', marked(editor.textarea));
  assert(changes.length === 1, 'Repeated reinit calls leave one paste listener', `onChange fired ${changes.length} times`);
  editor.destroy();
})();

(() => {
  document.body.innerHTML = '<div id="off" data-ot-link-paste="false"></div><div id="on" data-ot-toolbar="true"></div>';
  const [off] = OverType.initFromData('#off');
  const [on] = OverType.initFromData('#on');
  select(off.textarea, 'see |this| page');
  select(on.textarea, 'see |this| page');
  assert(off.options.linkPaste === false && !paste(off.textarea, URL).defaultPrevented, 'data-ot-link-paste="false" turns it off', marked(off.textarea));
  assert(on.options.linkPaste === true && paste(on.textarea, URL).defaultPrevented, 'Editors made from data attributes link by default', marked(on.textarea));
  off.destroy();
  on.destroy();
})();

console.log('\n📋 Textareas that cannot be edited');

for (const property of ['readOnly', 'disabled']) {
  const editor = createEditor();
  select(editor.textarea, 'see |this| page');
  editor.textarea[property] = true;
  const event = paste(editor.textarea, URL);
  assert(!event.defaultPrevented && editor.getValue() === 'see this page', `A ${property} textarea is left alone`, editor.getValue());
  editor.destroy();
}

(() => {
  const editor = createEditor();
  document.getElementById('editor').addEventListener('paste', event => event.preventDefault(), true);
  select(editor.textarea, 'see |this| page');
  paste(editor.textarea, URL);
  assert(editor.getValue() === 'see this page', 'A paste another handler already took is left alone', editor.getValue());
  editor.destroy();
})();

(() => {
  const editor = createEditor({ persist: true });
  const textarea = editor.textarea;
  editor.destroy();
  select(textarea, 'see |this| page');
  assert(document.body.contains(textarea) && !paste(textarea, URL).defaultPrevented, 'destroy() removes the paste listener from a kept textarea', marked(textarea));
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
  const element = createWebComponent();
  const editor = element.getEditor();
  select(editor.textarea, 'see |this| page');
  const event = paste(editor.textarea, URL);
  assert(event.defaultPrevented && element.getValue() === `see [this](${URL}) page`, 'The web component links a pasted URL by default', element.getValue());

  element.setAttribute('link-paste', 'false');
  select(editor.textarea, 'see |this| page');
  assert(element.getEditor() === editor && !paste(editor.textarea, URL).defaultPrevented, 'Setting link-paste="false" turns it off without rebuilding the editor', marked(editor.textarea));

  element.removeAttribute('link-paste');
  select(editor.textarea, 'see |this| page');
  assert(paste(editor.textarea, URL).defaultPrevented, 'Removing the link-paste attribute turns it back on', marked(editor.textarea));
  element.remove();
})();

(() => {
  const element = createWebComponent({ 'link-paste': 'false' });
  const editor = element.getEditor();
  select(editor.textarea, 'see |this| page');
  assert(editor.options.linkPaste === false && !paste(editor.textarea, URL).defaultPrevented, 'A web component created with link-paste="false" pastes normally', marked(editor.textarea));

  element.setAttribute('toolbar', '');
  const rebuilt = element.getEditor();
  select(rebuilt.textarea, 'see |this| page');
  assert(rebuilt !== editor && !paste(rebuilt.textarea, URL).defaultPrevented, 'link-paste="false" survives a web component rebuild', marked(rebuilt.textarea));
  element.remove();
})();

console.log(`\n✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ All link paste tests passed!');
}
