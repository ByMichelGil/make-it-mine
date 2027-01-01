import assert from 'node:assert';
import {readFileSync} from 'node:fs';

// Light/dark toggle (1 Jan 2027, Michel's request): sliding sun/moon
// switch alone at the top, follows the phone system by default, a
// tapped choice is remembered, and the theme is set before first
// paint so there is no flash of the wrong one.
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');

// No-flash head script runs before the stylesheet.
const headScript=html.indexOf("localStorage.getItem('mim_theme')");
assert.ok(headScript>0&&headScript<html.indexOf('<style>'),
  'theme is decided before the stylesheet paints');
assert.match(html,/matchMedia\('\(prefers-color-scheme: light\)'\)/,
  'default follows the phone system');

// Toggle markup: switch role, sun and moon symbols, sliding knob.
assert.match(html,/id="themeToggle" class="theme-toggle"[^>]*role="switch"/);
assert.match(html,/tt-icon tt-sun/);assert.match(html,/tt-icon tt-moon/);
assert.match(html,/\.theme-toggle \.tt-knob\{[^}]*transition:transform/);
assert.match(html,/:root\[data-theme=dark\] \.theme-toggle \.tt-knob\{transform:translateX\(30px\)\}/);
assert.match(html,/prefers-reduced-motion:reduce/);

// Light theme variables exist and dark stays the root default.
assert.match(html,/:root\{color-scheme:dark;--bg:#0a0a0b/);
assert.match(html,/:root\[data-theme=light\]\{color-scheme:light;--bg:#f4f6fa/);

// Choice remembered; system changes only apply with no stored choice.
assert.match(html,/localStorage\.setItem\('mim_theme',next\)/);
assert.match(html,/themeMq\.addEventListener/);

// Localised accessible name in both languages.
assert.match(html,/themeDark:'Dark mode'/);
assert.match(html,/themeDark:'Modo oscuro'/);
assert.match(html,/v01\.01d/);
console.log('theme ok');
