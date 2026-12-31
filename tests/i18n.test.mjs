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
