import assert from 'node:assert';
import {parseRoutine,looksSpanish,matchExercise,SAMPLE_ROUTINE_EN,SAMPLE_ROUTINE_ES} from '../public/parser.js';

// Regression tests for the 31 Dec 2026 parser QA audit (qa-parser.md).
const one=t=>parseRoutine(t)[0];
const HERO_EN='Back and biceps 💪\n1. Lat pulldown 4x10\n2. Dumbbell row 3x12 per side\n3. Barbell curl 3 sets of 12';
const HERO_ES='Espalda y bíceps 💪\n1. Jalón al pecho 4x10\n2. Remo con mancuerna 3x12 por lado\n3. Curl con barra 3 series de 12';

// (1) looksSpanish: biceps/triceps are English too; strong markers only.
assert.equal(looksSpanish(HERO_EN),false,'EN hero must not flip to Spanish');
assert.equal(looksSpanish(SAMPLE_ROUTINE_EN),false,'EN sample must not flip');
assert.equal(looksSpanish('Triceps pushdown 3x15\nBiceps curl 3x12'),false);
assert.equal(looksSpanish(HERO_ES),true,'ES hero detected');
assert.equal(looksSpanish(SAMPLE_ROUTINE_ES),true,'ES sample detected');
assert.equal(looksSpanish('Dominadas 3x8'),true);

// (2) Tempo/RPE/rest never becomes a pyramid; explicit NxM wins.
let r=one('Bench press 4x8 @ RPE 8, tempo 3-1-1-0, rest 90s');
assert.deepEqual([r.sets,r.reps,r.structure],[4,8,null],'tempo/RPE/rest trap');
assert.ok(r.note.includes('tempo 3-1-1-0')&&r.note.includes('RPE 8'),'tempo/RPE kept as note: '+r.note);
r=one('Bench press 4x8 tempo 3-1-1');
assert.deepEqual([r.sets,r.reps,r.structure],[4,8,null]);
r=one('Bench press 12-10-8-6');
assert.equal(r.structure?.type,'pyramid','bare pyramid still a pyramid');
assert.deepEqual(r.structure.reps,[12,10,8,6]);
r=one('Bench press 12,10,8,6');
assert.equal(r.structure?.type,'pyramid','comma pyramid still a pyramid');

// (3) "Sígueme" is not seconds; CTA junk stripped.
r=one('Dominadas 3x8 #backday #fyp Sígueme para más');
assert.deepEqual([r.title,r.sets,r.reps,r.structure],['Pull Up',3,8,null],'Sígueme not timed');
r=one('Flexiones 3x20 Sígueme');
assert.deepEqual([r.sets,r.reps,r.structure],[3,20,null]);
r=one('Bench press 4x8 follow me for more');
assert.deepEqual([r.sets,r.reps],[4,8]);
assert.equal(parseRoutine('Sígueme para más rutinas').length,0,'CTA-only line dropped');
r=one('Plancha 3x30s');
assert.equal(r.structure?.seconds,30,'real timed still timed');

// (4) Comma one-liner splits; decimal commas protected.
let rows=parseRoutine('Sentadilla con barra 4x8, prensa de piernas 3x12, curl femoral 3x12, gemelos de pie 4x15');
assert.equal(rows.length,4,'comma one-liner -> 4 rows');
assert.deepEqual(rows.map(x=>[x.sets,x.reps]),[[4,8],[3,12],[3,12],[4,15]]);
rows=parseRoutine('Press de banca 4x10 62,5 kg, remo con barra 4x8');
assert.equal(rows.length,2);
assert.equal(rows[0].pastedWeightKg,62.5,'decimal comma weight intact');

// (5) PDF columns + circuit rounds/reps-only/timed/rest line.
rows=parseRoutine('Sentadilla con barra      4       8      120s\nPrensa de piernas         3       12     90s\nCurl femoral tumbado      3       12     60s');
assert.deepEqual(rows.map(x=>[x.title,x.sets,x.reps]),[
  ['Squat (Barbell)',4,8],['Leg Press (Machine)',3,12],['Lying Leg Curl (Machine)',3,12]],'PDF columns');
rows=parseRoutine('Circuito x4 rondas:\nSentadilla goblet 12 reps\nFlexiones 15 reps\nRemo con mancuerna 10 por lado\nPlancha 40 segundos\nDescanso 1 min entre rondas');
assert.equal(rows.length,4,'circuit: rest line dropped, 4 rows');
assert.deepEqual(rows.map(x=>[x.sets,x.reps]),[[4,12],[4,15],[4,10],[4,1]],'circuit sets=4, reps parsed');
assert.equal(rows[2].perSide,true);
assert.deepEqual(rows[3].structure,{type:'timed',seconds:40},'circuit timed line');
rows=parseRoutine('Circuit: 3 rounds\nPush up 15 reps\nPlank 45 seconds');
assert.deepEqual(rows.map(x=>[x.sets,x.reps]),[[3,15],[3,1]],'EN circuit');

// (6) OCR l->1 inside sets×reps tokens.
assert.deepEqual([one('Prensa de piernas 3xl2').sets,one('Prensa de piernas 3xl2').reps],[3,12]);
assert.deepEqual([one('Lat pulldown 4xl2').sets,one('Lat pulldown 4xl2').reps],[4,12]);
assert.deepEqual([one('Lat pulldown 3xl0').sets,one('Lat pulldown 3xl0').reps],[3,10]);

// (7) Unknown-modifier penalty: never confident without a closest label.
for(const [text,title] of [['Zercher squat 4x6','Squat (Barbell)'],
    ['Copenhagen plank 3x30s','Plank'],
    ['Plancha lateral 3x30 segundos por lado','Plank'],
    ['Sentadilla española 3x12','Squat (Barbell)']]){
  const row=one(text);
  assert.equal(row.title,title,text+' top match');
  assert.ok(row.confidence<0.86||row.closestFrom,text+' not silently confident (conf '+row.confidence+', closest '+row.closestFrom+')');
  assert.ok(row.closestFrom,text+' labelled closest match');
}
// Known exact names stay confident.
assert.ok(one('Sentadilla búlgara 3x10').confidence>=0.86);
assert.ok(one('Bench press 4x8').confidence>=0.86);

// (8) Abbreviations + plurals.
r=one('DB bench press 4x10');
assert.equal(r.title,'Bench Press (Dumbbell)','DB bench press is dumbbell');
assert.ok(r.confidence>=0.86,'DB bench press confident');
assert.equal(one('BB row 4x8').title,'Bent Over Row (Barbell)');
r=one('OHP 3x8');
assert.equal(r.title,'Overhead Press (Barbell)');assert.ok(r.confidence>=0.86);
r=one('Bench: 5x5 @ 75%');
assert.equal(r.title,'Bench Press (Barbell)','bare Bench');
assert.deepEqual([r.sets,r.reps,r.pastedWeightKg],[5,5,null],'% is not kg');
for(const [text,title] of [['Squats 4x8','Squat (Barbell)'],['RDLs 3x10','Romanian Deadlift (Barbell)'],
    ['Calves 4x15','Standing Calf Raise'],['Chin ups 3x8','Chin Up'],
    ['Calf raises 4x15','Standing Calf Raise'],['Pull ups 4x8','Pull Up']]){
  const row=one(text);
  assert.equal(row.title,title,text);
  assert.ok(row.confidence>=0.86,text+' confident ('+row.confidence+')');
}
assert.ok(matchExercise('curls').confidence<0.85,'generic plural stays uncertain');

// (9) Inline superset + compound must not group the next line.
rows=parseRoutine('Superset: hammer curl + triceps pushdown 3x12\nBench press 4x8');
assert.equal(rows.length,3);
assert.ok(rows[0].superset&&rows[0].superset===rows[1].superset,'compound pair grouped');
assert.equal(rows[2].superset,null,'bench not in the superset');
rows=parseRoutine('Superset: hammer curl 3x12\nTriceps pushdown 3x12\nBench press 4x8');
assert.ok(rows[0].superset===rows[1].superset&&!rows[2].superset,'inline superset still groups next row');

// (10) Parenthesised weights + weight ranges (lower bound, never max).
r=one('Curl con mancuernas 3x12 (10-12 kg)');
assert.equal(r.pastedWeightKg,10,'paren range -> lower bound');
assert.ok(r.note&&/lower end/.test(r.note),'range noted');
r=one('Hip thrust 4x10 con 80-100 kg');
assert.equal(r.pastedWeightKg,80,'range -> lower bound, not 100');
assert.equal(one('Bench press 4x8 (80 kg)').pastedWeightKg,80,'paren weight extracted');
assert.equal(one('Press de banca 4x10 22,5 kg cada una').pastedWeightKg,22.5);

// (11) Drop sets, "8 to 12", per-side c/pierna + /leg, timed minutes,
// numbers as words.
r=one('Lateral raise 3x12+6+6 drop set');
assert.deepEqual([r.sets,r.reps],[3,12]);
assert.deepEqual(r.structure,{type:'dropset',drops:[6,6]},'drop set structure');
assert.ok(r.note.includes('drop set +6+6'),'drop set note');
r=one('Bench press 4 x 8 to 12 reps');
assert.deepEqual([r.sets,r.reps,r.repMax],[4,8,12],'"8 to 12" repMax');
assert.equal(one('Sentadilla búlgara 3x10 c/pierna').perSide,true,'c/pierna per-side');
assert.equal(one('Bulgarian split squat 3x10/leg').perSide,true,'/leg per-side');
r=one('Remo a un brazo 3x12');
assert.equal(r.title,'Dumbbell Row','per-side phrase inside an alias name survives');
assert.ok(r.confidence>=0.86&&r.perSide);
r=one('Plancha 3x1 min');
assert.deepEqual(r.structure,{type:'timed',seconds:60},'timed minutes');
assert.deepEqual([one('Squat cuatro series de ocho').sets,one('Squat cuatro series de ocho').reps],[4,8],
  'cuatro series de ocho');
assert.equal(parseRoutine('Sentadilla cuatro series de ocho').length,1,'Spanish word-number row not dropped');
assert.deepEqual([one('Bench press three sets of ten').sets,one('Bench press three sets of ten').reps],[3,10]);
assert.deepEqual([one('Lat pulldown 3 sets of twelve').sets,one('Lat pulldown 3 sets of twelve').reps],[3,12]);

// (12) Hyphen-wrapped PDF name joins.
r=one('Press incli-\nnado con mancuernas 3x10');
assert.equal(r.title,'Incline Bench Press (Dumbbell)','hyphen-wrapped name: '+r.raw+' -> '+r.title);
assert.deepEqual([r.sets,r.reps],[3,10]);

// Extra edges found while fixing: descriptor commas, word-number
// AMRAP sets, equipment word order.
r=one('Bench press, barbell, 4x8');
assert.deepEqual([r.title,r.sets,r.reps],['Bench Press (Barbell)',4,8],'descriptor comma keeps prescription');
r=one('Dominadas tres series al fallo');
assert.deepEqual([r.title,r.sets,r.structure?.type],['Pull Up',3,'amrap']);
assert.equal(one('Bench press dumbbell 4x10').title,'Bench Press (Dumbbell)',
  'capped barbell must not outrank the dumbbell variant');

// Samples + hero still parse exactly.
for(const [text,expected] of [[SAMPLE_ROUTINE_ES,5],[SAMPLE_ROUTINE_EN,5],[HERO_EN,3],[HERO_ES,3]]){
  const parsed=parseRoutine(text);
  assert.equal(parsed.length,expected,'sample/hero row count');
  assert.ok(parsed.every(x=>x.confidence>=0.86),'sample/hero confident');
}
console.log('PASS: qa-parser regressions (12 QA fix groups)');
