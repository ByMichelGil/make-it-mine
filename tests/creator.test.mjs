import assert from 'node:assert';
import {captionBlock,captionForBio,linkOnly,sharedTextFromParams,sharedTextResultFromParams,
  encodeShareState,decodeShare,decodeLegacyShare,shareGuidance,CREATOR_SHARE_GUIDANCE}
  from '../public/creator.js';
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

// --- Share state v2: edited rows + title round-trip, no weights/private text
const edited=[
  {title:'Bench Press (Barbell)',sets:5,reps:5,repMax:null,weight:100,pastedWeightKg:100,
   raw:'Bench 5x5 100kg coach note',confidence:1,alternatives:['x'],note:'paused 100kg',
   structure:null,perSide:false,superset:null,closestFrom:null},
  {title:'Dumbbell Step Up',sets:3,reps:12,repMax:null,note:null,structure:null,
   perSide:true,superset:'A',closestFrom:null},
  {title:'Plank',sets:3,reps:1,repMax:null,note:null,structure:{type:'timed',seconds:45},
   perSide:false,superset:null,closestFrom:null},
  {title:'Lateral Raise (Dumbbell)',sets:4,reps:15,repMax:null,note:null,structure:null,
   perSide:false,superset:null,closestFrom:'vuelta al mundo'},
  {title:null,raw:'Mystery move',sets:2,reps:10,repMax:null,note:null,structure:null,
   perSide:false,superset:null,closestFrom:null},
];
const payload=encodeShareState({title:'Glúteo de Michel 🔥',rows:edited});
assert.ok(payload.startsWith('2.')&&/^[A-Za-z0-9\-_.]+$/.test(payload));
const decodedJson=Buffer.from(payload.split('.')[1],'base64url').toString('utf8');
assert.ok(!decodedJson.includes('100')&&!decodedJson.includes('coach')
  &&!decodedJson.includes('weight')&&!decodedJson.includes('pastedWeightKg'),
  'payload must not carry weights or private text: '+decodedJson);
const back=decodeShare(payload);
assert.equal(back.ok,true);assert.equal(back.legacy,false);
assert.equal(back.title,'Glúteo de Michel 🔥');
assert.deepEqual(back.rows[0],{title:'Bench Press (Barbell)',sets:5,reps:5,repMax:null,
  note:'paused',structure:null,perSide:false,superset:null,closestFrom:null});
assert.equal(back.rows[1].perSide,true);assert.equal(back.rows[1].superset,'A');
assert.deepEqual(back.rows[2].structure,{type:'timed',seconds:45});
assert.equal(back.rows[3].closestFrom,'vuelta al mundo');
assert.equal(back.rows[4].title,'Mystery move'); // unrecognised name survives for checking
assert.equal(decodeShare('#r2='+payload).ok,true);

// Checksum: truncation and corruption are detected, never silently loaded
assert.deepEqual(decodeShare(''),{ok:false,reason:'empty'});
assert.deepEqual(decodeShare(payload.slice(0,-3)),{ok:false,reason:'truncated'});
assert.deepEqual(decodeShare(payload.slice(0,Math.floor(payload.length/2))),
  {ok:false,reason:'truncated'});
const flipped=payload.split('.');
flipped[1]=(flipped[1][5]==='A'?'B':'A')+flipped[1].slice(6);
assert.equal(decodeShare(flipped.join('.')).ok,false);
assert.deepEqual(decodeShare('!!!garbage!!!'),{ok:false,reason:'corrupt'});
assert.equal(decodeShare(encodeURIComponent(payload)).ok,true);

// Legacy #r= raw-text links still decode; garbage is reported, not silent
const legacyPayload=Buffer.from('Día de glúteo 🍑\nHip thrust 4x10-12','utf8').toString('base64url');
const legacy=decodeLegacyShare(legacyPayload);
assert.deepEqual(legacy,{ok:true,title:null,rows:null,
  text:'Día de glúteo 🍑\nHip thrust 4x10-12',legacy:true});
assert.equal(decodeLegacyShare('#r='+legacyPayload).ok,true);
assert.deepEqual(decodeLegacyShare(''),{ok:false,reason:'empty'});
assert.deepEqual(decodeLegacyShare('!!!garbage!!!'),{ok:false,reason:'corrupt'});

// --- Caption: structure markers preserved, nulls never printed, honest CTA
const tricky=[
  {title:'Dumbbell Step Up',sets:3,reps:12,perSide:true},
  {title:'Plank',sets:3,reps:1,structure:{type:'timed',seconds:45}},
  {title:'Push Up',sets:3,reps:10,structure:{type:'amrap'}},
  {title:'Bench Press (Barbell)',sets:null,reps:null},
  {title:'Cable Fly Crossovers',sets:3,reps:12,superset:'S1'},
  {title:'Lateral Raise (Dumbbell)',sets:4,reps:15,closestFrom:'vuelta al mundo'},
  {title:'Seated Row (Cable)',sets:3,reps:12,confidence:0.6},
  {title:null,sets:3,reps:10},{title:null,sets:2,reps:8},
];
const capEn=captionBlock({title:'  ',rows:tricky,link:'https://x/#r2=abc',lang:'en'});
assert.ok(capEn.startsWith('My routine\n'));
assert.ok(capEn.includes('Dumbbell Step Up 3x12 per side'));
assert.ok(capEn.includes('Plank 3x45s')&&!capEn.includes('Plank 3x1'));
assert.ok(capEn.includes('Push Up 3xAMRAP'));
assert.ok(capEn.includes('Bench Press (Barbell)\n')&&!capEn.includes('null'));
assert.ok(capEn.includes('superset S1'));
assert.ok(capEn.includes('closest match for “vuelta al mundo”'));
assert.ok(capEn.includes('check this match'));
assert.ok(capEn.includes('Exercise to check'));
assert.ok(!capEn.includes('+2 exercises'));
assert.ok(!/two taps|2 taps/i.test(capEn));
const capEs=captionBlock({title:'Pierna',rows:tricky,link:'L',lang:'es'});
assert.ok(capEs.includes('por lado')&&capEs.includes('3x45 seg'));
assert.ok(capEs.includes('superserie S1')&&capEs.includes('equivalente más cercano'));
assert.ok(capEs.includes('Ejercicio por revisar'));
assert.ok(!/dos toques/i.test(capEs));

// Bio variant: link-in-bio CTA, no raw URL; linkOnly: URL only
const bio=captionForBio({title:'Push day',rows:tricky,lang:'en'});
assert.ok(bio.includes('link in bio')&&!bio.includes('http'));
const bioEs=captionForBio({title:'Pierna',rows:tricky,lang:'es'});
assert.ok(bioEs.includes('enlace en la bio')&&!bioEs.includes('http'));
assert.equal(linkOnly('  https://x/#r2=abc '),'https://x/#r2=abc');
assert.equal(linkOnly({link:'https://x/'}),'https://x/');

// Guidance: Instagram-correct destinations in both languages
for(const lang of ['en','es']){
  const g=shareGuidance(lang);
  assert.equal(g,CREATOR_SHARE_GUIDANCE[lang]);
  for(const key of ['caption','bio','story','dm','youtube','captionCopied','linkCopied','blockCopied'])
    assert.ok(typeof g[key]==='string'&&g[key].length>10,lang+'.'+key);
}
assert.ok(/not tappable/i.test(shareGuidance('en').caption));
assert.ok(/no se pueden tocar/i.test(shareGuidance('es').caption));

// Shared text: title+URL-only and URL-only shares report a reason
assert.deepEqual(sharedTextResultFromParams(new URLSearchParams('title=Pierna&url=https://ig/p/1')),
  {text:'',reason:'title-url-only'});
assert.deepEqual(sharedTextResultFromParams(new URLSearchParams('text=https://ig/p/1')),
  {text:'',reason:'url-only'});
assert.deepEqual(sharedTextResultFromParams(new URLSearchParams('')),
  {text:'',reason:'empty'});
assert.equal(sharedTextFromParams(new URLSearchParams('title=Pierna&url=https://ig/p/1')),'');
assert.equal(sharedTextFromParams(new URLSearchParams('text=https://ig/p/1')),'');
assert.equal(sharedTextResultFromParams(
  new URLSearchParams('text='+encodeURIComponent('Sentadilla 4x8\nhttps://ig/p/1'))).text,
  'Sentadilla 4x8');
console.log('creator tests PASS');
