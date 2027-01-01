import assert from 'node:assert';
import {readFileSync} from 'node:fs';

// Regression (31 Dec 2026): in Spanish UI the install tip and the
// gym-adapt banner stayed in English after switching EN -> ES. The
// translations existed; transient banners were painted once and never
// repainted on language switch. They now remember how to produce
// their text and applyLang() repaints them.
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');

// EN/ES string tables must carry exactly the same keys.
const en=html.slice(html.indexOf('const STR={'),html.indexOf('\nes:{'));
const es=html.slice(html.indexOf('\nes:{'),html.indexOf('let lastT'));
const keys=b=>new Set([...b.matchAll(/(?:^|[,{])(\w+):/g)].map(m=>m[1]));
assert.deepEqual([...keys(en)].sort(),[...keys(es)].sort(),
  'EN and ES string tables have identical keys');

// The two leaked strings exist in Spanish.
assert.match(html,/bulkNone:'Nada que adaptar/);
assert.match(html,/installIos:'Consejo: toca Compartir/);
assert.match(html,/dismiss:'Ahora no'/);

// Repaint machinery is wired into applyLang.
assert.match(html,/paintBanner\(\);paintInstall\(\);/);
assert.match(html,/showInstall\('installIos'\)/,
  'install hint stores its string key, not rendered text');
assert.match(html,/msgFn\(\(\)=>t\('bulkNone'\)/,
  'gym-adapt banner re-derives its text per language');
assert.doesNotMatch(html,/showInstall\(escapeHtml\(t\(/,
  'no pre-rendered install text that can go stale');
console.log('i18n ok');

// UI QA round (1 Jan 2027): version stamp, neutral ES copy, creator
// share contract, fixed save bar, manifest PNG icons, og meta.
assert.match(html,/v01\.01e/);
assert.doesNotMatch(html,/v31\.12i/);
assert.match(html,/Te compartieron esta rutina/);
assert.doesNotMatch(html,/Una creadora compartió|Conectado como|Live Text|si no calza/);
assert.match(html,/Texto en vivo/);
assert.match(html,/Cuenta conectada/);
assert.match(html,/encodeShareState,decodeShare,decodeLegacyShare/);
assert.match(html,/https:\/\/make-it-mine\.pages\.dev/);
assert.match(html,/property="og:title"/);
assert.match(html,/\.savebar\{position:fixed/);
assert.match(html,/60\*60\*1000/,'pending window is 60 minutes');
assert.match(html,/shareFollowers/);
const manifest=JSON.parse(readFileSync(
  new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
assert.ok(manifest.icons.some(i=>i.src==='/icon-192.png'&&i.sizes==='192x192'));
assert.ok(manifest.icons.some(i=>i.src==='/icon-512.png'&&i.sizes==='512x512'));
assert.ok(manifest.icons.some(i=>i.type==='image/svg+xml'),'SVG icon kept');
console.log('ui qa ok');

// Language toggle slides like the theme toggle (1 Jan 2027, Michel):
// blue knob glides EN->ES with the same ease/soft bounce, respects
// reduced motion, remembered language set before first paint.
assert.match(html,/class="unit lang-toggle"[^>]*id="langGroup"/);
assert.match(html,/<span class="lt-knob" aria-hidden="true"><\/span><button id="langEn"/);
assert.match(html,/\.lang-toggle \.lt-knob\{[^}]*transition:transform \.35s cubic-bezier\(\.34,1\.4,\.64,1\)/);
assert.match(html,/:root\[lang=es\] \.lang-toggle \.lt-knob\{transform:translateX\(100%\)\}/);
assert.match(html,/@media \(prefers-reduced-motion:reduce\)\{\.lang-toggle \.lt-knob/);
assert.match(html,/localStorage\.getItem\('mim_lang'\)==='es'\)document\.documentElement\.lang='es'/);
assert.match(html,/localStorage\.setItem\('mim_lang',lang\)/,'choice still remembered');
console.log('lang toggle ok');
