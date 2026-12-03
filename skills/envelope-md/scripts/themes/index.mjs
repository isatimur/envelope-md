// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import calligraphy from './calligraphy.mjs';
import minimal from './minimal.mjs';
import festive from './festive.mjs';
import kraft from './kraft.mjs';
import corporate from './corporate.mjs';

export const THEMES = Object.fromEntries([calligraphy, minimal, festive, kraft, corporate].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'minimal';
