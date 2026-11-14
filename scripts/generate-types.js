#!/usr/bin/env node

/**
 * Generate overtype.d.ts from themes.js and styles.js
 * This ensures TypeScript definitions stay in sync with actual implementation
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Read source files
const themesContent = readFileSync(join(projectRoot, 'src/themes.js'), 'utf-8');
const stylesContent = readFileSync(join(projectRoot, 'src/styles.js'), 'utf-8');

/**
 * Extract all unique color properties from themes.js
 */
function extractThemeProperties(themesContent) {
  const properties = new Set();
  const previewProperties = new Set();

  // Match previewColors objects
  const previewColorRegex = /previewColors:\s*{([^}]+)}/gs;
  const previewMatches = themesContent.matchAll(previewColorRegex);
  for (const match of previewMatches) {
    const block = match[1];
    const propMatches = block.matchAll(/\s+(\w+):/g);
    for (const propMatch of propMatches) {
      previewProperties.add(propMatch[1]);
    }
  }

  // Match colors objects (not previewColors)
  const colorPropRegex = /(?<!preview)colors:\s*{([^}]+)}/gs;
  const matches = themesContent.matchAll(colorPropRegex);

  for (const match of matches) {
    const colorBlock = match[1];
    const propMatches = colorBlock.matchAll(/\s+(\w+):/g);
    for (const propMatch of propMatches) {
      properties.add(propMatch[1]);
    }
  }

  return {
    colors: Array.from(properties).sort(),
    previewColors: Array.from(previewProperties).sort()
  };
}

/**
 * Extract all CSS variables from styles.js
 */
function extractCSSVariables(stylesContent) {
  const variables = new Set();
  const previewVariables = new Set();

  // Match all var(--variable-name) patterns (including digits)
  const varRegex = /var\(--([a-z0-9-]+)(?:,|\))/g;
  const matches = stylesContent.matchAll(varRegex);

  for (const match of matches) {
    const varName = match[1];

    // Skip instance-specific variables (these are not theme colors)
    if (varName.startsWith('instance-') || varName.startsWith('link-') || varName.startsWith('target-')) {
      continue;
    }

    if (varName.startsWith('preview-')) {
      // Strip 'preview-' prefix and '-default' suffix, then convert to camelCase
      let stripped = varName.slice('preview-'.length);
      if (stripped.endsWith('-default')) {
        stripped = stripped.slice(0, -'-default'.length);
      }
      const camelCase = stripped.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
      previewVariables.add(camelCase);
    } else {
      const camelCase = varName.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
      variables.add(camelCase);
    }
  }

  return {
    colors: Array.from(variables).sort(),
    previewColors: Array.from(previewVariables).sort()
  };
}

/**
 * Generate TypeScript property lines from combined sources
 */
function generatePropertyLines(themeProps, cssVars) {
  const allProps = new Set([...themeProps, ...cssVars]);

  return Array.from(allProps)
    .sort()
    .map(prop => `    ${prop}?: string;`)
    .join('\n');
}

/**
 * Read the template and inject generated types
 */
function generateTypeDefinitions() {
  const themeData = extractThemeProperties(themesContent);
  const cssData = extractCSSVariables(stylesContent);

  console.log('Theme color properties found:', themeData.colors.length);
  console.log('Theme preview properties found:', themeData.previewColors.length);
  console.log('CSS color variables found:', cssData.colors.length);
  console.log('CSS preview variables found:', cssData.previewColors.length);

  // Properties that are in CSS but not in themes
  const missingInThemes = cssData.colors.filter(v => !themeData.colors.includes(v));
  if (missingInThemes.length > 0) {
    console.log('⚠️  CSS variables missing from themes:', missingInThemes.join(', '));
  }

  // Properties that are in themes but not used in CSS
  const unusedInCSS = themeData.colors.filter(p => !cssData.colors.includes(p));
  if (unusedInCSS.length > 0) {
    console.log('⚠️  Theme properties not used in CSS:', unusedInCSS.join(', '));
  }

  const colorProperties = generatePropertyLines(themeData.colors, cssData.colors);
  const previewColorProperties = generatePropertyLines(themeData.previewColors, cssData.previewColors);

  const typeDefinitions = `// Type definitions for OverType
// Project: https://github.com/panphora/overtype
// Definitions generated from themes.js and styles.js
// DO NOT EDIT MANUALLY - Run 'npm run generate:types' to regenerate

export interface PreviewColors {
${previewColorProperties}
}

export interface Theme {
  name: string;
  colors: {
${colorProperties}
  };
  previewColors?: PreviewColors;
}

export interface Stats {
  words: number;
  chars: number;
  lines: number;
  line: number;
  column: number;
}

/**
 * Toolbar words in another language. Every word left out stays English.
 */
export interface Labels {
  toolbar?: string;  // The toolbar's accessible name
  viewModes?: { normal?: string; plain?: string; preview?: string };  // The items of the view mode menu
  buttons?: Record<string, string>;  // Button titles by button name, custom buttons too. buttons.viewMode also names the view mode menu
}

/**
 * The toolbar's English words: OverType.defaultLabels
 */
export interface DefaultLabels {
  readonly toolbar: string;
  readonly viewModes: { readonly normal: string; readonly plain: string; readonly preview: string };
  readonly buttons: Readonly<Record<string, string>>;  // The built-in buttons' titles by button name
}

/**
 * Toolbar button definition
 */
export interface ToolbarButton {
  /** Unique button identifier */
  name: string;

  /** SVG icon markup (optional for separator) */
  icon?: string;

  /** Button tooltip text (optional for separator) */
  title?: string;

  /** Button action callback (optional for separator) */
  action?: (context: {
    editor: OverType;
    getValue: () => string;
    setValue: (value: string) => void;
    event: MouseEvent;
  }) => void | Promise<void>;

  /** Canonical action identifier used by shortcuts and performAction */
  actionId?: string;

  /** Key combination shown in the tooltip, such as 'Mod+Shift+8'. Mod is Cmd on a Mac and Ctrl elsewhere */
  shortcut?: string;

  /** Return true when this button should be announced as pressed */
  isActive?: (context: {
    editor: OverType;
    activeFormats: string[];
  }) => boolean;
}

export interface MobileOptions {
  fontSize?: string;
  padding?: string;
  lineHeight?: string | number;
}

export interface Options {
  // Typography
  fontSize?: string;
  lineHeight?: string | number;
  fontFamily?: string;
  proportional?: boolean;
  padding?: string;
  dir?: 'ltr' | 'rtl' | 'auto';  // Writing direction; 'auto' follows the page around the editor (default: 'ltr')

  // Mobile responsive
  mobile?: MobileOptions;

  // Native textarea attributes (v1.1.2+)
  textareaProps?: Record<string, any>;

  // Behavior
  autofocus?: boolean;
  autoResize?: boolean;      // v1.1.2+ Auto-expand height with content
  minHeight?: string | number | null;  // v1.1.2+ Minimum height for autoResize mode: pixels, or a length in px, rem, em, vh, vw, vmin or vmax (null = no minimum)
  maxHeight?: string | number | null;  // v1.1.2+ Maximum height for autoResize mode, same units (null = unlimited)
  placeholder?: string;
  value?: string;

  // Features
  showActiveLineRaw?: boolean;
  showStats?: boolean;
  toolbar?: boolean;
  toolbarButtons?: ToolbarButton[];  // Custom toolbar button configuration
  labels?: Labels | null;     // Toolbar words in another language (null = English)
  smartLists?: boolean;       // v1.2.3+ Smart list continuation
  linkPaste?: boolean;        // Paste a URL over selected text to make a link (default: true)
  clickToToggleTasks?: boolean;  // Click inside a rendered task's brackets to toggle its state (default: false)
  spellcheck?: boolean;       // Browser spellcheck (default: false)
  persist?: boolean;          // Save only container, wrapper and textarea in a ClayJS self-saving page (default: false)
  statsFormatter?: (stats: Stats) => string;
  codeHighlighter?: ((code: string, language: string) => string) | null;  // Per-instance code highlighter
  customSyntax?: ((html: string) => string) | false | null;  // Per-instance custom syntax; false skips the global processor
  disable?: Array<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'headings' | 'lists' | 'tasks' | 'blockquote' | 'code' | 'hr'>;  // Line-level features to render as plain text
  transformLinkUrl?: ((url: string) => string) | null;  // Transform URLs shown/opened in the link tooltip
  linkActions?: { pattern: RegExp; label: (match: RegExpMatchArray) => string | null | undefined | false; onClick: (match: RegExpMatchArray, editor: OverTypeInstance) => void }[] | null;  // Show the link tooltip for custom text patterns

  // Theme (deprecated in favor of global theme)
  theme?: string | Theme;
  colors?: Partial<Theme['colors']>;
  previewColors?: PreviewColors;

  // File upload
  fileUpload?: {
    enabled: boolean;
    maxSize?: number;
    mimeTypes?: string[];
    batch?: boolean;
    onInsertFile: (file: File | File[]) => Promise<string | string[]>;
    onRemoveFile?: (info: { url: string; filename: string; file: File }) => void;
  };

  // Callbacks
  onChange?: (value: string, instance: OverTypeInstance) => void;
  onKeydown?: (event: KeyboardEvent, instance: OverTypeInstance) => void;
  onFocus?: (event: FocusEvent, instance: OverTypeInstance) => void;
  onBlur?: (event: FocusEvent, instance: OverTypeInstance) => void;
}

// Interface for constructor that returns array
export interface OverTypeConstructor {
  new(target: string | Element | NodeList | Element[], options?: Options): OverTypeInstance[];
  // Static members
  instances: any;
  stylesInjected: boolean;
  globalListenersInitialized: boolean;
  instanceCount: number;
  currentTheme: Theme;
  themes: {
    solar: Theme;
    cave: Theme;
  };
  MarkdownParser: any;
  ShortcutsManager: any;
  defaultLabels: DefaultLabels;
  init(target: string | Element | NodeList | Element[], options?: Options): OverTypeInstance[];
  initFromData(target: string | Element | NodeList | Element[], defaults?: Options): OverTypeInstance[];
  getInstance(target: string | Element | NodeList | Element[]): OverTypeInstance | null;
  destroyAll(): void;
  injectStyles(force?: boolean): void;
  setTheme(theme: string | Theme, customColors?: Partial<Theme['colors']>): void;
  setCodeHighlighter(highlighter: ((code: string, language: string) => string) | null): void;
  setCustomSyntax(processor: ((html: string) => string) | null): void;
  initGlobalListeners(): void;
  getTheme(name: string): Theme;
}

export interface RenderOptions {
  cleanHTML?: boolean;
}

export interface OverTypeInstance {
  // Public properties
  container: HTMLElement;
  wrapper: HTMLElement;
  textarea: HTMLTextAreaElement;
  preview: HTMLElement;
  statsBar?: HTMLElement;
  toolbar?: any; // Toolbar instance
  shortcuts?: any; // ShortcutsManager instance
  linkTooltip?: any; // LinkTooltip instance
  options: Options;
  initialized: boolean;
  instanceId: number;
  element: Element;

  // Public methods
  getValue(): string;
  setValue(value: string): void;
  getStats(): Stats;
  getContainer(): HTMLElement;
  focus(): void;
  blur(): void;
  destroy(): void;
  isInitialized(): boolean;
  reinit(options: Options): void;
  showStats(show: boolean): void;
  setTheme(theme: string | Theme): this;
  setCodeHighlighter(highlighter: ((code: string, language: string) => string) | null): void;
  setCustomSyntax(processor: ((html: string) => string) | false | null): void;
  updatePreview(): void;
  performAction(actionId: string, event?: Event | null): Promise<boolean>;
  showToolbar(): void;
  hideToolbar(): void;
  insertAtCursor(text: string): void;
  indentSelection(): void;
  outdentSelection(): void;

  // HTML output methods
  getRenderedHTML(options?: RenderOptions): string;
  getCleanHTML(): string;
  getPreviewHTML(): string;

  // View mode methods
  showNormalEditMode(): this;
  showPlainTextarea(): this;
  showPreviewMode(): this;
}

// Declare the constructor as a constant with proper typing
declare const OverType: OverTypeConstructor;

// Export the instance type under a different name for clarity
export type OverType = OverTypeInstance;

// Module exports - default export is the constructor
export default OverType;

/** Re-exported markdown-actions. Useful for custom toolbar implementations */
export const markdownActions: {
  toggleBold(textarea: HTMLTextAreaElement): void;
  toggleItalic(textarea: HTMLTextAreaElement): void;
  toggleStrikethrough(textarea: HTMLTextAreaElement): void;
  toggleCode(textarea: HTMLTextAreaElement): void;
  insertLink(textarea: HTMLTextAreaElement, options?: { url?: string; text?: string }): void;
  toggleBulletList(textarea: HTMLTextAreaElement): void;
  toggleNumberedList(textarea: HTMLTextAreaElement): void;
  toggleQuote(textarea: HTMLTextAreaElement): void;
  toggleTaskList(textarea: HTMLTextAreaElement): void;
  insertHeader(textarea: HTMLTextAreaElement, level?: number, toggle?: boolean): void;
  toggleH1(textarea: HTMLTextAreaElement): void;
  toggleH2(textarea: HTMLTextAreaElement): void;
  toggleH3(textarea: HTMLTextAreaElement): void;
  toggleH4(textarea: HTMLTextAreaElement): void;
  toggleH5(textarea: HTMLTextAreaElement): void;
  toggleH6(textarea: HTMLTextAreaElement): void;
  getActiveFormats(textarea: HTMLTextAreaElement): string[];
  hasFormat(textarea: HTMLTextAreaElement, format: string): boolean;
  expandSelection(textarea: HTMLTextAreaElement, options?: object): void;
  applyCustomFormat(textarea: HTMLTextAreaElement, format: object): void;
};

/**
 * Pre-defined toolbar buttons
 */
export const toolbarButtons: {
  bold: ToolbarButton;
  italic: ToolbarButton;
  strikethrough: ToolbarButton;
  code: ToolbarButton;
  separator: ToolbarButton;
  link: ToolbarButton;
  h1: ToolbarButton;
  h2: ToolbarButton;
  h3: ToolbarButton;
  h4: ToolbarButton;
  h5: ToolbarButton;
  h6: ToolbarButton;
  bulletList: ToolbarButton;
  orderedList: ToolbarButton;
  taskList: ToolbarButton;
  outdent: ToolbarButton;
  indent: ToolbarButton;
  quote: ToolbarButton;
  upload: ToolbarButton;
  viewMode: ToolbarButton;
};

/**
 * Default toolbar button layout with separators
 */
export const defaultToolbarButtons: ToolbarButton[];
`;

  return typeDefinitions;
}

// Generate and write the type definitions
const types = generateTypeDefinitions();
const outputPath = join(projectRoot, 'src/overtype.d.ts');
writeFileSync(outputPath, types, 'utf-8');

console.log('✅ Generated overtype.d.ts successfully');
console.log('   Output:', outputPath);
