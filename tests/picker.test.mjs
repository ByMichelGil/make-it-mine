import assert from 'node:assert';
import {pickerPool,searchLibrary,libraryMuscles,muscleKey} from '../public/picker.js';
import {ALIAS_TITLES} from '../public/parser.js';

const T=(id,title,muscle)=>({id,title,muscle,
  thumb:'https://pump-app.s3.eu-west-2.amazonaws.com/exercise-thumbnails/x.jpg'});
const pool=[
  T('1','Squat (Barbell)','quadriceps'),
  T('2','Bench Press (Barbell)','chest'),
  T('3','Lat Pulldown (Cable)','back'),
  T('4','Lateral Raise (Dumbbell)','shoulders'),
  T('5','Hip Thrust (Barbell)','glutes'),
  T('7','Around The World','chest'),
  T('6','Mystery Move',null),
];
assert.equal(muscleKey(pool[0]),'quads','Hevy quadriceps maps to quads');
assert.deepEqual(libraryMuscles(pool),['chest','back','shoulders','quads','glutes']);
// Spanish search finds English Hevy titles via aliases.
assert.equal(searchLibrary(pool,'sentadilla')[0].title,'Squat (Barbell)');
assert.equal(searchLibrary(pool,'jalón al pecho')[0].title,'Lat Pulldown (Cable)');
assert.equal(searchLibrary(pool,'press de banca')[0].title,'Bench Press (Barbell)');
assert.equal(searchLibrary(pool,'bench')[0].title,'Bench Press (Barbell)');
assert.equal(searchLibrary(pool,'vuelta al mundo')[0].title,'Lateral Raise (Dumbbell)','vuelta al mundo is not Hevy chest Around The World');
// Muscle filter + browse all.
assert.deepEqual(searchLibrary(pool,'','shoulders').map(x=>x.title),['Lateral Raise (Dumbbell)']);
assert.equal(searchLibrary(pool,'').length,7,'browse shows whole library');
assert.equal(searchLibrary(pool,'zzz').length,0);
// Fallback pool before library loads: alias titles, still searchable ES.
const fb=pickerPool(null,ALIAS_TITLES);
assert.ok(fb.length>50);
assert.equal(searchLibrary(fb,'sentadilla')[0].title,'Squat (Barbell)');
assert.ok(libraryMuscles(fb).includes('glutes'),'curated muscle map fills fallback');
console.log('picker ok');
