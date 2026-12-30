import assert from 'node:assert';
import {captionBlock,sharedTextFromParams} from '../public/creator.js';
const rows=[{title:'Hip Thrust (Barbell)',sets:4,reps:10,repMax:12},
 {title:'Dumbbell Step Up',sets:3,reps:12,repMax:null},{title:null,sets:3,reps:10}];
const es=captionBlock({title:'Glúteo',rows,link:'https://x/#r=abc',lang:'es'});
assert.ok(es.includes('Glúteo')&&es.includes('Hip Thrust (Barbell) 4x10-12'));
assert.ok(es.includes('tus pesos')&&es.endsWith('https://x/#r=abc'));
const en=captionBlock({title:'My routine',rows,link:'L',lang:'en'});
assert.ok(en.startsWith('My routine')&&en.includes('your weights'));
assert.equal(sharedTextFromParams(new URLSearchParams('text=Sentadilla+4x8&url=https://ig/p/1')),'Sentadilla 4x8');
assert.equal(sharedTextFromParams(new URLSearchParams('url=https://ig/p/1')),'');
assert.equal(sharedTextFromParams(new URLSearchParams('title=Pierna&text=Sentadilla+4x8')),'Pierna\nSentadilla 4x8');
console.log('creator tests PASS');
