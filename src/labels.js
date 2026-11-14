/**
 * The words the toolbar shows and announces, and the labels option that translates them
 */

import { toolbarButtons } from './toolbar-buttons.js';

const isWord = value => typeof value === 'string' && value.trim() !== '';
const isObject = value => value !== null && typeof value === 'object';

const buttonTitles = {};
Object.keys(toolbarButtons).forEach(name => {
  if (toolbarButtons[name].title) buttonTitles[name] = toolbarButtons[name].title;
});

/**
 * The English the toolbar uses for every word the labels option leaves out
 */
export const defaultLabels = Object.freeze({
  toolbar: 'Formatting toolbar',
  viewModes: Object.freeze({
    normal: 'Normal Edit',
    plain: 'Plain Textarea',
    preview: 'Preview Mode'
  }),
  buttons: Object.freeze(buttonTitles)
});

/**
 * Read a labels option into the words the toolbar uses
 * @param {Object} [labels] - { toolbar, viewModes: { normal, plain, preview }, buttons: { [buttonName]: title } }
 * @returns {{toolbar: string, viewModes: Object, buttons: Object}} toolbar and viewModes are always filled in.
 *   buttons holds only the titles the option gives, and has no prototype, so a button named
 *   "toString" finds nothing there.
 */
export function resolveLabels(labels) {
  const given = labels || {};
  const givenViewModes = isObject(given.viewModes) ? given.viewModes : {};
  const givenButtons = isObject(given.buttons) ? given.buttons : {};

  const viewModes = {};
  Object.keys(defaultLabels.viewModes).forEach(mode => {
    viewModes[mode] = isWord(givenViewModes[mode]) ? givenViewModes[mode] : defaultLabels.viewModes[mode];
  });

  const buttons = Object.create(null);
  Object.keys(givenButtons).forEach(name => {
    if (isWord(givenButtons[name])) buttons[name] = givenButtons[name];
  });

  return {
    toolbar: isWord(given.toolbar) ? given.toolbar : defaultLabels.toolbar,
    viewModes,
    buttons
  };
}
