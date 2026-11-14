# Changelog

## [Unreleased]

## [2.9.0] - 2026-11-14

### Added
- Right-to-left writing with the new `dir` option: `'rtl'` for Hebrew, Arabic and other right-to-left languages, `'auto'` to follow the direction of the page around the editor, and `'ltr'` as the default. The container, the textarea and the preview always share one direction, so the cursor stays on the text. In preview mode, list indents, task boxes and quote bars sit on the side the text starts from, and code blocks stay left to right. It works with `reinit({ dir })`, `data-ot-dir` and `dir` on the Web Component. Arabic needs `proportional: true`, because Arabic script has no monospace fonts. On a right-to-left page, an editor that keeps the default `'ltr'` now lays out its toolbar left to right as well; set `dir: 'auto'` to follow the page, which also turns the text right to left.
- The toolbar can be translated with the new `labels` option: the toolbar's name for screen readers, the items of the view mode menu, and the title of any button by its name, custom buttons included. Every word you leave out stays English, and a button's keyboard shortcut is still added to its title. `OverType.defaultLabels` holds the English words, and `editor.reinit({ labels })` switches language on an open editor.
- Headings now go six levels deep: `####`, `#####` and `######` lines render as headings, where they used to stay plain text. They use the `h3` color unless a theme sets `h4`, `h5` or `h6`, and `disable: ['headings']` turns them off with the rest. If you turned headings off by listing `h1`, `h2` and `h3` in `disable`, switch to `'headings'` or add `h4`, `h5` and `h6`, or `####` lines will now render as headings.
- New toolbar buttons `toolbarButtons.strikethrough`, `toolbarButtons.h4`, `toolbarButtons.h5` and `toolbarButtons.h6`. The default toolbar is unchanged, so add them to `toolbarButtons` yourself. `markdownActions` gains `toggleStrikethrough`, `toggleH4`, `toggleH5` and `toggleH6`.
- Pasting a URL over selected text makes a link: the selection becomes `[selected text](url)`, and undo works as usual. It applies to a single `http`, `https`, `mailto`, `ftp` or `ftps` URL, and leaves every other paste alone. Cmd+Shift+V or Option+Shift+Cmd+V on a Mac (Ctrl+Shift+V elsewhere) pastes the URL as plain text. Turn it off with `linkPaste: false`, `data-ot-link-paste="false"`, or `link-paste="false"` on the Web Component.

### Fixed
- A toolbar hidden with `hideToolbar()` stays hidden when `reinit()` rebuilds it, and a toolbar made with `showToolbar()` is no longer removed by the next `reinit()`.
- With `autoResize`, `minHeight` and `maxHeight` read CSS units, so `maxHeight: '60vh'` is 60% of the window height instead of 60 pixels. They take `px`, `rem`, `em`, `vh`, `vw`, `vmin` and `vmax`, and viewport units follow the window as it resizes. A value in another form, such as `calc(...)`, sets no limit.
- Toolbar icons are hidden from screen readers, so a button is announced by its label only. Every SVG icon gets `aria-hidden="true"` and `focusable="false"`, in custom buttons too.

## [2.8.0] - 2026-11-13

### Added
- A `proportional` option keeps letter widths the same in bold and italic while editing, so the cursor stays on the text with a proportional `fontFamily`. It draws bold as a thin stroke and turns off the slant, preview mode keeps real bold and italic, and a stylesheet can set the same `--instance-bold-weight`, `--instance-bold-stroke` and `--instance-italic-style` variables.
- A `linkActions` option shows the link popover for your own text patterns, such as `[[2026-10-06]]`, and runs your action on click.
- Indent and outdent toolbar buttons, in the default toolbar and as `toolbarButtons.indent` and `toolbarButtons.outdent`.
- A toolbar button's tooltip shows its keyboard shortcut for the current platform, such as `Bold (⌘B)` on a Mac and `Bold (Ctrl+B)` elsewhere. Custom buttons can set the label with `shortcut: 'Mod+B'`. The built-in `bold` and `italic` titles no longer include a hardcoded `Ctrl`.
- Keyboard shortcuts for inline code (Cmd/Ctrl+E), headings (Cmd/Ctrl+Alt+1, 2, 3), task lists (Cmd/Ctrl+Shift+9) and quotes (Cmd/Ctrl+Shift+.), shown in their toolbar tooltips.

### Fixed
- Starting a bullet, numbered or task list puts the item on the cursor's line, instead of adding a blank line and starting the list one line lower (markdown-actions 1.2.1).
- Indenting or outdenting keeps the cursor and selection on the same text, instead of selecting the whole line.
- Enter with the cursor before or inside a list marker moves the item down, instead of adding a second marker.
- Cmd/Ctrl+Shift+7 and 8 match the physical key, so they no longer depend on what Shift makes that key type.
- Ctrl+Alt with a letter no longer triggers bold, italic or link, so AltGr typing on Windows is left alone.

## [2.7.0] - 2026-10-27

### Added
- A `customSyntax` option and `editor.setCustomSyntax()` set a custom syntax processor for one editor, overriding the global `OverType.setCustomSyntax()`. Passing `false` skips the global processor, so an editor for a restricted group can leave out mentions or directives that other editors on the page render.
- A `disable` option turns line-level Markdown features into plain text in one editor, so a comment box can show `# Hello` literally. The names are `h1`, `h2`, `h3`, `headings`, `lists` (also `tasks`), `tasks`, `blockquote`, `code` and `hr`. Matching toolbar buttons are hidden, their actions and shortcuts do nothing, and smart list continuation and task toggling follow the setting.
- The shipped type definitions cover `customSyntax` and `disable`.

### Fixed
- A `persist` editor redraws when ClayJS live sync merges a change into its textarea (`clay:sync-applied`), instead of showing the old text
- With `persist` and `autoResize`, the editor's inline heights stay out of ClayJS saves, so a resize no longer makes the page read as unsaved
- An editor created with a theme option now shows that theme's preview colors, instead of falling back to the global theme's. Restoring a saved container also reapplies the instance theme's colors, including preview colors.
- Typed `\n`, `\r` and `\t` stay literal when the Web Component rebuilds, whether from toggling the toolbar, show-stats or auto-resize, or from moving or remounting the element. Authored value attributes still decode as documented.
- With `code` disabled, the link tooltip counts links inside fenced code blocks, matching the preview's link numbering.
- With `tasks` disabled, Enter on a task line continues a plain bullet.
- With `hr` disabled, `- - -` and `* * *` render as plain text rather than bullet items.

## [2.6.1] - 2026-10-05

### Changed
- Task toggle click targets now cover the full checkbox marker



## [2.6.0] - 2026-10-05

### Added
- Opt-in task toggling by clicking inside a task's brackets

### Fixed
- The native textarea placeholder is now hidden behind the placeholder shim
- The link tooltip's textarea listeners are now removed on destroy



## [Unreleased]

### Fixed
- `destroy()` removes the link tooltip's textarea listeners, so typing in a `persist` editor after destroying and reopening it no longer throws
- The textarea's native placeholder is hidden, so it no longer shows under the placeholder shim (visible as doubled text when the shim is styled differently)

## [2.5.0] - 2026-09-25

### Added
- `persist: true` option for self-saving pages (ClayJS / Hyperclay): the textarea gets the `persist` attribute and every UI node (style tag, toolbar, view-mode dropdown, link tooltip, stats bar, placeholder, preview) is marked `clay="editor-ui"`, so a saved editor is only its container, wrapper and textarea. `destroy()` then leaves that shell in place so the editor can be resumed

### Fixed
- Resuming from saved DOM no longer duplicates the toolbar and link tooltip on every reload, keeps the stats bar and placeholder live, and keeps the text when the saved DOM has a textarea but no preview
- Generated textarea ids no longer collide with ids saved by an earlier page load
- autoResize keeps working after resuming from saved DOM
- `destroy()` releases the toolbar, link tooltip and autoResize listeners
- A global theme change no longer rewrites editors that have no live instance
- Indented task list items render on one row, keeping the preview aligned with the textarea

### Changed
- Instance CSS variables are written only when they differ from the stylesheet default, so a default editor carries far less inline style

## [2.4.2] - 2026-09-05

### Added
- CommonMark 0.31.2 conformance tests covering source fidelity for all 652 examples and semantic policies for every advertised Markdown feature section

### Changed
- Emphasis and strong emphasis now use CommonMark delimiter run rules within each source line
- H1 through H3 headings, thematic breaks, block quotes, flat lists, and backtick fences now recognize markers from raw source text before escaping

### Fixed
- Preserve tabs, nonbreaking spaces, and repeated whitespace after block markers
- Keep browser and Node fence rendering identical, including unmatched fences and fences longer than three backticks
- Preserve ordered list start values and CommonMark code indentation semantics without changing source-aligned rendering
- Keep emphasis flanking correct around protected code, leading indentation, and Unicode symbols
- Apply custom syntax processing to both fence rows while retaining list consolidation for decorated rows
- Keep link tooltip indices synchronized across indented and variable-length code fences
- Preserve code block state when the active line is raw, and accept highlighter output with one trailing newline
- Keep smart list continuation and public block parser helpers aligned with rendered block recognition

## [2.4.1] - 2026-09-04

### Changed
- Inline links now follow the CommonMark destination and title grammar. Malformed forms with unescaped spaces, unbalanced parentheses, or unterminated titles remain visible as source text instead of rendering as links.

### Fixed
- Parse link titles containing parentheses without truncating the link or mixing the title into its destination (#122)
- Use one link scanner for parser rendering, link tooltips, and upload URL tracking

## [2.4.0] - 2026-06-18

### Added
- `transformLinkUrl` option to rewrite the URL shown in and opened from the link tooltip, per instance (#85)
- Indent/outdent selected lines with Tab/Shift+Tab, plus `Cmd/Ctrl+]` and `Cmd/Ctrl+[` shortcuts, and public `indentSelection()` / `outdentSelection()` methods (#115)
- JSON parsing for `data-ot-*` attributes and `data-ot-textarea-*` shortcuts, so options like `textareaProps` (e.g. `required`) can be set from HTML (#112)
- Autocomplete recipe for building `@mention` / `#issue` popups on the public API, in docs/AUTOCOMPLETE.md (#96)

### Fixed
- Keyboard focus trap: collapsed Tab/Shift+Tab now uses native focus traversal instead of inserting spaces, so keyboard users can move out of the editor (WCAG 2.1.2) (#113)
- Toolbar accessibility now follows the W3C APG Toolbar pattern: roving tabindex, `aria-pressed` on toggle buttons only, `aria-controls`, and menu-button semantics for the view-mode dropdown (#114)
- Safari: nudge the textarea to re-flow after edits so the caret and word-wrap stop desyncing from the overlay (#116)
- `exports.browser` in package.json pointed to a non-existent file (`overtype.iife.min.js`); now points to `overtype.min.js`
- Link tooltip now sanitizes the URL before opening, closing a latent `javascript:` URL vector

## [2.3.10] - 2026-05-02

### Added
- onRemoveFile callback to fileUpload for handling file removal events



## [2.3.9] - 2026-05-02

### Fixed
- Expose markdownActions on window for IIFE/script-tag builds



## [2.3.8] - 2026-05-02

### Added
- Accept Element, NodeList, and Array inputs in initFromData and getInstance
- onFocus and onBlur callbacks
- Re-export markdownActions for custom toolbar implementations

### Changed
- Minify embedded CSS and SVG in built bundles



## [2.3.7] - 2026-05-01

### Changed
- credit contributors for v2.3.6 and v2.3.7 fixes

### Fixed
- preserve user spacing around task list checkboxes
- prevent onChange feedback loop with async syntax highlighters



## [2.3.6] - 2026-05-01

### Fixed
- apply custom theme colors to stats bar
- restore native textarea placeholder wrapping
- re-apply instance CSS vars on reinit
- apply fontFamily option via CSS variable



## [2.3.5] - 2026-03-13

### Fixed
- Prevent CSS framework font resets from breaking overlay alignment



## [2.3.4] - 2026-02-21

### Added
- Prompt viewer documentation page

### Changed
- CDN references switched from unpkg to jsDelivr

### Fixed
- Preview content now flows naturally in auto-resize mode



## [2.3.3] - 2026-02-21

### Fixed
- Auto-resize height in preview mode and on mode switch



## [2.3.2] - 2026-02-20

### Fixed
- Auto-resize collapse on window resize



## [2.3.1] - 2026-02-20

### Fixed
- Preview mode CSS variables now use two-tier system with defaults matching v2.2.0



## [2.3.0] - 2026-02-20

### Added
- Preview mode CSS variables for independent color customization

### Changed
- README.md documentation



## [2.2.0] - 2026-02-18

### Added
- Upload toolbar button when fileUpload is enabled
- File upload support via paste and drag-and-drop
- showToolbar/hideToolbar methods
- TypeScript type for performAction method
- Auto theme that follows system color scheme
- File upload and auto theme example pages

### Fixed
- Auto-theme example dark mode contrast and CSS specificity
- Upload button icon fill, action registration, and tooltip positioning
- insertAtCursor wraps execCommand in try/catch
- Batch file upload normalizes callback result to array
- Global auto-theme preserves customColors across OS theme changes
- Theme 'auto' in constructor now enables auto-theme tracking
- Bundle floating-ui, remove runtime CDN import
- Make spellcheck a configurable option, default off
- reinit({maxHeight}) now updates editor height
- Code block colors in preview mode now respect theme
- Placeholder text visible when editor is empty
- Italic rendering at start of list items and headers
- initFromData returns flat array instead of nested array



## [2.1.1] - 2025-12-13

### Added
- Centralized action dispatcher for keyboard shortcuts

### Changed
- Build dist files
- Update contributors for v2.1.0 features and fixes

### Fixed
- Link tooltip disappearing when clicking on it



## [2.1.0] - 2025-12-12

### Added
- Comprehensive tests for setCustomSyntax() API
- npm run release script
- Examples link to website footer
- setCustomSyntax() for extending markdown parsing (#79)
- initFromData() for data attribute configuration (#76)
- Release automation script

### Changed
- showStats() to refresh stats when already visible (#77)
- Pipe test output through cat in release script

### Fixed
- Release script dumping test output to CHANGELOG
- Test output breaking release script
- XSS test output to use simple labels
- Back link color on examples page
- toolbarButtons export not being exposed on window (#78)



All notable changes to OverType will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.6] - 2025-11-19

### 🐛 Bug Fixes

- Fixed Shift+Tab navigation (#75)
  - Shift+Tab without text selection now properly allows navigation to previous form elements
  - Only Tab key (without Shift) is prevented from default behavior for indentation

- Fixed unordered list rendering issues (#74)
  - Asterisk (`*`) list markers no longer cause incorrect italicization of subsequent text
  - Plus (`+`) list markers now properly receive syntax highlighting like minus (`-`) markers
  - All three bullet list markers (`-`, `*`, `+`) now work consistently

- Fixed toolbarButtons not accessible globally (#73)
  - `toolbarButtons` and `defaultToolbarButtons` now exposed as global variables in IIFE builds
  - Users can now access `toolbarButtons.bold`, `toolbarButtons.italic`, etc. when using CDN

- Fixed keyboard shortcuts error with toolbar (#72)
  - Added missing `handleAction` method to Toolbar class
  - Keyboard shortcuts (Ctrl+I, Ctrl+B, etc.) now work properly when toolbar is enabled
  - Fixed "this.editor.toolbar.handleAction is not a function" error

### 🙏 Thanks

- @kozi for reporting issues #75 and #72
- @1951FDG for reporting issue #74
- @nodesocket for reporting issue #73

## [2.0.5] - 2025-01-10

### 🐛 Bug Fixes

- Fixed web component status bar not updating theme colors (#70, #71)
  - Web component now calls `setTheme()` on the internal OverType instance when theme attribute changes
  - This ensures the `data-theme` attribute is set on the container for theme-specific CSS selectors
  - Status bar now properly switches between light and dark themes

### 🔧 Improvements

- **Automatic TypeScript Definition Generation** (#71)
  - Added `scripts/generate-types.js` to auto-generate `overtype.d.ts` from `themes.js` and `styles.js`
  - TypeScript definitions now automatically stay in sync with theme properties and CSS variables
  - Added `generate:types` npm script (runs automatically before builds)
  - Eliminates manual maintenance and prevents drift between themes, CSS, and types

- **Enhanced Theme System** (#71)
  - Added missing theme properties for better dark theme support: `del`, `rawLine`, `border`, `hoverBg`, `primary`, `syntax`, `textPrimary`, `textSecondary`
  - Cave (dark) theme now has proper dark colors for borders, hovers, and UI elements
  - Toolbar border now defaults to transparent unless explicitly set by user via `toolbarBorder` color option
  - All 30 theme properties now fully synced across themes.js, styles.js, and TypeScript definitions

### 📚 Documentation

- Updated demo page web component to use consistent 14px font size (matching other editors)

### 🙏 Thanks

- @kozi for reporting theme synchronization issues (#70, #71) and providing detailed analysis

## [2.0.4] - 2025-01-07

### 🐛 Bug Fixes

- Fixed stats bar z-index to appear above link tooltips
- Fixed scroll position desync on page reload - textarea now syncs to preview scroll position after browser restoration

## [2.0.3] - 2025-01-07

### 🔧 Improvements

- Fixed build banner to show correct author (David Miranda) and GitHub URL

## [2.0.2] - 2025-01-06

### 🐛 Bug Fixes

- Fixed link tooltips not working in Firefox and browsers without CSS Anchor Positioning support (#68)
  - Implemented Floating UI as a dynamic fallback for older browsers
  - Tooltips now work in Firefox, Safari, and older Chrome/Edge versions
  - Zero bundle size increase for modern browsers (Chrome 125+, Edge 125+)
  - Floating UI loads dynamically only when needed via CDN

### 🔧 Improvements

- Fixed toolbar positioning to not overlap content (#69)
- Improved tooltip behavior in Firefox: tooltips now reposition on scroll instead of hiding
- Removed debug console.log statements from production builds
- Added graceful error handling for tooltip failures

### 🙏 Thanks

- @kozi for reporting issues #68 and #69

## [2.0.1] - 2025-01-06

### 🐛 Bug Fixes

- Fixed checkbox rendering in preview mode - task list checkboxes now properly render as interactive `<input type="checkbox">` elements when switching to preview mode
- Fixed mode switching not triggering preview re-render - `showPreviewMode()` and `showNormalEditMode()` now call `updatePreview()` to regenerate HTML with correct mode
- Removed `disabled` attribute from checkboxes in preview mode - checkboxes are now interactive

### 🔧 Improvements

- Simplified website architecture - moved `assets/` and `examples/` into `website/` directory, removed symlinks
- Build script now automatically copies `dist/` to `website/dist/`
- Massively simplified DEVELOPER.md documentation
- Added comprehensive alignment verification tests for Shiki, Highlight.js, and Prism with complex code fixtures
- Moved build scripts to `./scripts/` directory for better organization
- Moved `test-types.ts` to `./test/` directory for consistency

## [2.0.0] - 2025-01-05

### 🚨 Breaking Changes

**Toolbar API Redesigned**
- Removed: `customToolbarButtons`, `hideButtons`, `buttonOrder` options
- New: Single `toolbarButtons` array for explicit button configuration
- Import built-in buttons: `import { toolbarButtons } from 'overtype'`
- Migration: See README "Migration from v1.x" section
- If using default toolbar (`toolbar: true` only), no changes needed

### ✨ New Features

**Task Lists (GFM)**
- Task list syntax (`- [ ]` and `- [x]`) now renders as actual checkboxes in preview mode
- Edit mode shows syntax for alignment, preview mode shows interactive checkboxes
- Thanks @dido739 (#60)

**Syntax Highlighting**
- New `codeHighlighter` option for per-instance code highlighting
- New `OverType.setCodeHighlighter()` for global highlighting
- Library-agnostic: works with Shiki, Highlight.js, Prism, or custom highlighters
- See docs/SYNTAX_HIGHLIGHTING.md

**Web Component**
- Native `<overtype-editor>` custom element with Shadow DOM
- 15 reactive HTML attributes
- Framework-agnostic (React, Vue, Angular)
- Thanks @ChasLui (#40)

### 🐛 Bug Fixes

- Fixed double-escaping of URLs with special characters - @lyricat (#63, #64)
- Fixed toolbar option being ignored in reinit() - @kristiankostecky (#62)
- Added proper event listener cleanup in toolbar destroy()
- Fixed web component preview not updating due to Shadow DOM event boundary
  - Added local input and keydown event listeners inside Shadow DOM
  - Fixes toolbar operations, keyboard shortcuts, deletions, and all text modifications
- Fixed scroll sync not working in web component due to Shadow DOM event boundary
- Fixed link tooltip always visible in web component
  - `_reinjectStyles()` was accidentally removing tooltip stylesheet instead of base stylesheet
  - Now tracks base stylesheet explicitly to preserve dynamically-added styles
- Fixed link tooltip not appearing in web component
  - Added Shadow DOM-aware `selectionchange` listener
  - `document.activeElement` returns shadow host, not elements inside shadow root
  - Also fixes stats bar cursor position updates in Shadow DOM
- Fixed link tooltip styles not applying in web component
  - Moved tooltip styles from separate injection into main stylesheet
  - Eliminates style ordering issues on reinject
  - Single unified stylesheet in Shadow DOM
- Link tooltip now hides when editor loses focus or page visibility changes
- Fixed web component `getStats()` method - now calculates stats directly from textarea
- Fixed Shiki syntax highlighting cache not invalidating on edits
  - Cache key now uses full code content instead of first 100 characters
  - Edits beyond position 100 now properly trigger re-highlighting
  - Fixed highlighter variable not being set, causing onChange to never trigger
  - Async highlighter completion now triggers preview re-render

### 📚 Documentation

- Complete README rewrite with v2.0 features
- New migration guide for v1.x users
- examples/custom-toolbar.html with 4 complete examples
- docs/SYNTAX_HIGHLIGHTING.md guide
- docs/WEB-COMPONENT.md guide

## [1.2.7] - 2025-09-30

### Fixed
- **Issue #55: Double-escaping of HTML entities in code blocks** - HTML special characters (`<`, `>`, `&`, `"`) inside inline code spans are now properly escaped once instead of twice
  - Removed redundant `escapeHtml()` calls when rendering code sanctuaries
  - Fixes issue where `` `<angle brackets>` `` would display as `&amp;lt;angle brackets&amp;gt;` instead of `&lt;angle brackets&gt;`
  - Also fixed the same issue for inline code within link text
  - Thanks to [@lyricat](https://github.com/lyricat) for identifying and fixing this issue (PR #56)

### Added
- Comprehensive test suite for HTML entity escaping in code blocks

## [1.2.6] - 2025-09-08

### Fixed
- **Re-enabled code button inside links** - Now that the sanctuary pattern properly handles inline code within link text, the code button works correctly without Unicode placeholder issues
- **Removed unnecessary code** - Deleted the `isInsideLink` function that was no longer needed, reducing bundle size

### Changed
- **README update** - Replaced Synesthesia section with Hyperclay information

## [1.2.5] - 2025-09-08

### Fixed
- **URL formatting protection** - Markdown formatting characters in URLs are now preserved as literal text
  - Implemented "protected regions" strategy for URL portions of links
  - Backticks, asterisks, underscores, and tildes in URLs remain unchanged
  - Link text can still contain formatted content (bold, italic, code, etc.)
  - Fixes issue where `[Link](https://example.com/`path`/file)` would break the URL
- **Italic underscore handling** - Underscores now require word boundaries for italic formatting
  - Prevents false matches in words like `bold_with_underscore`
  - Single underscores only create italic at word boundaries

### Added
- Comprehensive sanctuary parsing test suite for URL protection
- Release process documentation in contrib_docs/

## [1.2.4] - 2025-09-04

### Fixed
- **Issue #48: Code formatting inside links** - Code button now disabled when cursor is inside a link
  - Added `isInsideLink()` detection to toolbar to prevent placeholder issues
  - Prevents Unicode placeholders from appearing when trying to format code within link text
- **Issue #47: Tailwind CSS animation conflict** - Renamed keyframe to avoid clashes
  - Changed `@keyframes pulse` to `@keyframes overtype-pulse` 
  - Fixes conflict with Tailwind's `animate-pulse` utility class
- **Issue #45: HTML output methods confusion** - Methods now have distinct purposes
  - `getRenderedHTML()` returns HTML with syntax markers (for debugging)
  - `getRenderedHTML({ cleanHTML: true })` returns clean HTML without OverType markup
  - `getCleanHTML()` added as convenience alias for clean HTML
  - `getPreviewHTML()` returns actual DOM content from preview layer
- **Issue #43: TypeScript support** - Added comprehensive TypeScript definitions
  - TypeScript definitions included in package (`dist/overtype.d.ts`)
  - Added `types` field to package.json
  - Definitions automatically tested during build process
  - Full type support for all OverType features including themes, options, and methods
- **Toolbar configuration** - Made toolbar button config more robust
  - Fixed missing semicolon in toolbar.js
  - Added proper fallback for undefined buttonConfig

### Added  
- TypeScript definition testing integrated into build process
  - `test-types.ts` validates all type definitions
  - Build fails if TypeScript definitions have errors
  - Added `test:types` npm script for standalone testing

### Changed
- Link tooltip styles now use `!important` to prevent CSS reset overrides
  - Ensures tooltip remains visible even with aggressive parent styles

## [1.2.3] - 2025-08-23

### Added
- **Smart List Continuation** (Issue #26) - GitHub-style automatic list continuation
  - Press Enter at the end of a list item to create a new one
  - Press Enter on an empty list item to exit the list
  - Press Enter in the middle of text to split it into two items
  - Supports bullet lists (`-`, `*`, `+`), numbered lists, and checkboxes
  - Numbered lists automatically renumber when items are added or removed
  - Enabled by default with `smartLists: true` option

## [1.2.2] - 2025-08-23

### Fixed
- **Issue #32: Alignment problems with tables and code blocks**
  - Code fences (```) are now preserved and visible in the preview
  - Content inside code blocks is no longer parsed as markdown
  - Used semantic `<pre><code>` blocks while keeping fences visible
- **Fixed double-escaping of HTML entities in code blocks**
  - Changed from using `innerHTML` to `textContent` when extracting code block content
  - Removed unnecessary text manipulation in `_applyCodeBlockBackgrounds()`
  - Special characters like `>`, `<`, `&` now display correctly in code blocks

## [1.2.1] - 2025-08-23

### Fixed
- Tab indentation can now be properly undone with Ctrl/Cmd+Z
  - Previously, tabbing operations were not tracked in the undo history
  - Users can now undo/redo tab insertions and multi-line indentations

## [1.2.0] - 2025-08-21

### Added
- **View Modes** - Three distinct editing/viewing modes accessible via toolbar dropdown
  - Normal Edit Mode: Default WYSIWYG markdown editing with syntax highlighting
  - Plain Textarea Mode: Shows raw markdown without preview overlay  
  - Preview Mode: Read-only rendered preview with proper typography and clickable links
- **API Methods for HTML Export**
  - `getRenderedHTML(processForPreview)`: Get rendered HTML of current content
  - `getPreviewHTML()`: Get the exact HTML displayed in preview layer
  - Enables external preview generation and HTML export functionality
- **View Mode API Methods**
  - `showPlainTextarea(boolean)`: Programmatically switch to/from plain textarea mode
  - `showPreviewMode(boolean)`: Programmatically switch to/from preview mode
- **Enhanced Link Handling**
  - Links now always have real hrefs (pointer-events controls clickability)
  - Links properly hidden in preview mode (no more visible `](url)` syntax)
  - Simplified implementation without dynamic href updates
- **CSS Isolation Improvements**
  - Middle-ground CSS reset prevents parent styles from leaking into editor
  - Protects against inherited margins, padding, borders, and decorative styles
  - Maintains proper inheritance for fonts and colors
- **Dropdown Menu System**
  - Fixed positioning dropdown menus that work with scrollable toolbar
  - Dropdown appends to document.body to avoid overflow clipping
  - Proper z-index management for reliable visibility
- **Comprehensive Test Suite**
  - Added tests for preview mode functionality
  - Added tests for link parsing and XSS prevention
  - Added tests for new API methods (getValue, getRenderedHTML, getPreviewHTML)
  - Test coverage includes view mode switching, HTML rendering, and post-processing

### Fixed
- **Preview Mode Link Rendering** - URL syntax parts now properly hidden in preview mode
- **Code Block Backgrounds** - Restored pale yellow background in normal mode
- **Dropdown Menu Positioning** - Fixed dropdown being cut off by toolbar overflow
- **Cave Theme Styling**
  - Eye icon button now has proper contrast when active (dropdown-active state)
  - Code blocks in preview mode use appropriate dark background (#11171F)
- **Toolbar Scrolling** - Toolbar now scrolls horizontally on all screen sizes as intended
- **CSS Conflicts** - Parent page styles no longer interfere with editor styling

### Changed
- Link implementation simplified - always uses real hrefs with CSS controlling interaction
- Post-processing for lists and code blocks now works in both browser and Node.js environments
- Toolbar overflow changed from hidden to auto for horizontal scrolling
- Dropdown menus use fixed positioning instead of absolute
- **Removed `overscroll-behavior: none`** to restore scroll-through behavior
  - Users can now continue scrolling the parent page when reaching editor boundaries
  - Trade-off: Minor visual desync during Safari elastic bounce vs trapped scrolling

## [1.1.8] - 2025-01-20

### Fixed
- Android bold/italic rendering regression from v1.1.3
  - Removed `font-synthesis: none` to restore synthetic bold/italic on Android devices
  - Updated font stack to avoid 'ui-monospace' pitfalls while maintaining Android support
  - Font stack now properly includes: SF Mono, Roboto Mono, Noto Sans Mono, Droid Sans Mono
  - Fixes issue where Android users could not see bold or italic text formatting

## [1.1.7] - 2025-01-20

### Security
- Fixed XSS vulnerability where javascript: protocol links could execute arbitrary code (#25)
  - Added URL sanitization to block dangerous protocols (javascript:, data:, vbscript:, etc.)
  - Safe protocols allowed: http://, https://, mailto:, ftp://, ftps://
  - Relative URLs and hash links continue to work normally
  - Dangerous URLs are neutralized to "#" preventing code execution

## [1.1.6] - 2025-01-20

### Fixed
- URLs with markdown characters (underscores, asterisks) no longer break HTML structure (#23)
  - Implemented "URL Sanctuary" pattern to protect link URLs from markdown processing
  - Links are now treated as protected zones where markdown syntax is literal text
  - Fixes malformed HTML when URLs contain `_`, `__`, `*`, `**` characters
  - Preserves proper href attributes and visual rendering

## [1.1.5] - 2025-01-20

### Added
- TypeScript definitions file (`src/overtype.d.ts`) with complete type definitions (#20)
- TypeScript test file (`test-types.ts`) for type validation

### Fixed
- Text selection desynchronization during overscroll on browsers with elastic scrolling (#17)
  - Added `overscroll-behavior: none` to prevent bounce animation at scroll boundaries
  - Ensures text selection stays synchronized between textarea and preview layers

## [1.1.4] - 2025-01-19

### Fixed
- Code blocks no longer render markdown formatting - `__init__` displays correctly (#14)
  - Post-processing strips all formatting from lines inside code blocks
  - Preserves plain text display for asterisks, underscores, backticks, etc.

## [1.1.3] - 2025-01-19

### Fixed
- Inline triple backticks no longer mistaken for code blocks (#15)
  - Code fences now only recognized when alone on a line or followed by language identifier
  - Prevents cascade failures where inline backticks break subsequent code blocks
- Android cursor misalignment on bold text (#16)
  - Updated font stack to avoid problematic `ui-monospace` on Android
  - Added explicit Android fonts: Roboto Mono, Noto Sans Mono, Droid Sans Mono
  - Added `font-synthesis: none` and `font-variant-ligatures: none` to prevent width drift

## [1.1.2] - 2025-01-19

### Added
- `textareaProps` option to pass native HTML attributes to textarea (required, maxLength, name, etc.) (#8)
- `autoResize` option for auto-expanding editor height based on content
- `minHeight` and `maxHeight` options for controlling auto-resize bounds
- Form integration example in README showing how to use with HTML form validation

### Fixed
- Height issue when toolbar and stats bar are enabled - container now uses CSS Grid properly (#9)
- Grid layout issue where editors without toolbars would collapse to min-height
- Added explicit grid-row positions for toolbar, wrapper, and stats elements
- Stats bar now positioned at bottom of container using grid (not absolute positioning)

### Changed
- Container uses CSS Grid layout (`grid-template-rows: auto 1fr auto`) for proper height distribution
- Toolbar takes auto height, editor wrapper takes remaining space (1fr), stats bar takes auto height
- Bundle size: 60.89 KB minified (16.8 KB gzipped)

## [1.1.1] - 2025-01-18

### Changed
- Link tooltips now use CSS Anchor Positioning for perfect placement
- Tooltips position directly below the rendered link text (not approximated)
- Removed Floating UI dependency, reducing bundle size from 73KB to 59KB minified
- Parser now adds anchor names to rendered links for CSS positioning
- Demo page redesigned to match dark terminal aesthetic
- Added "SEE ALL DEMOS" button to index.html

### Fixed
- Link tooltip positioning now accurate relative to rendered text

## [1.1.0] - 2025-01-18

### Added
- Gmail/Google Docs style link tooltips - cursor in link shows clickable URL tooltip (#4)
- Tab key support - inserts 2 spaces, supports multi-line indent/outdent with Shift+Tab (#3)
- Comprehensive "Limitations" section in README documenting design constraints (#5)
- @floating-ui/dom dependency for tooltip positioning

### Fixed
- Inline code with underscores/asterisks no longer incorrectly formatted (#2, PR #6 by @joshdoman)
- Code elements now properly inherit font-size, preventing alignment breaks (#1)
- Tab key no longer causes focus loss and cursor misalignment (#3)

### Changed
- Links now use tooltip interaction instead of Cmd/Ctrl+Click (better UX)
- README limitations section moved below Examples for better flow
- Build size increased to 73KB minified (from 45KB) due to Floating UI library

### Contributors
- Josh Doman (@joshdoman) - Fixed inline code formatting preservation

## [1.0.6] - 2024-08-17

### Added
- Initial public release on Hacker News
- Core transparent textarea overlay functionality
- Optional toolbar with markdown formatting buttons
- Keyboard shortcuts for common markdown operations
- Solar (light) and Cave (dark) themes
- DOM persistence and recovery
- Mobile optimization
- Stats bar showing word/character count

### Features at Launch
- 👻 Invisible textarea overlay for seamless editing
- 🎨 Global theming system
- ⌨️ Keyboard shortcuts (Cmd/Ctrl+B for bold, etc.)
- 📱 Mobile optimized with responsive design
- 🔄 DOM persistence aware (works with HyperClay)
- 🚀 Lightweight ~45KB minified
- 🎯 Optional toolbar
- ✨ Smart shortcuts with selection preservation
- 🔧 Framework agnostic

[1.1.5]: https://github.com/panphora/overtype/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/panphora/overtype/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/panphora/overtype/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/panphora/overtype/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/panphora/overtype/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/panphora/overtype/compare/v1.0.6...v1.1.0
[1.0.6]: https://github.com/panphora/overtype/releases/tag/v1.0.6
