import assert from 'node:assert';
import {parseRoutine} from '../public/parser.js';
const cases=[
["Bench press 4x8\nIncline dumbbell press 3x10\nCable fly 3x12\nTriceps pushdown 3x15",4],
["Sentadilla con barra 4x8\nPrensa de piernas 3x12\nPeso muerto rumano 3 series de 10\nElevación de gemelos 4x15",4],
["🔥 LEG DAY 🔥\n1. Squat 5x5\n2. Leg press 4x10\n3. Leg extension 3x15\n4. Lying leg curl 3x12 #legday",4],
["Press de banca 4 series de 8\nPress inclinado con mancuernas 3x10\nAperturas con mancuernas 3x12\nFondos 3x12",4],
["Deadlift 3x5\nBarbell row 4x8\nLat pulldown 3x10\nHammer curl 3x12",4],
["Peso muerto 3x5\nRemo con barra 4x8\nJalón al pecho 3x10\nCurl martillo 3x12",4],
["Overhead press 4x6\nLateral raise 4x15\nFace pull 3x15\nShrug 3x12",4],
["Press militar 4x6\nElevaciones laterales 4x15\nJalón a la cara 3x15\nEncogimientos 3x12",4],
["Hip thrust 4x10\nBulgarian split squat 3x10\nRomanian deadlift 3x10\nCable kickback 3x15",4],
["Empuje de cadera 4x10\nSentadilla búlgara 3x10\nPeso muerto rumano 3x10\nPatada de gluteo 3x15",4],
["Pull up 4x8\nSeated cable row 3x12\nStraight arm pulldown 3x15\nBicep curl 3x12",4],
["Dominadas 4x8\nRemo en polea baja 3x12\nPullover en polea 3x15\nCurl de bíceps 3x12",4],
["Push up 3x20\nDip 3x12\nPlank 3x1\nCrunch 3x20",4],
["Flexiones 3x20\nFondos en paralelas 3x12\nPlancha 3x1\nAbdominales 3x20",4],
["Goblet squat 3x12\nWalking lunge 3x20\nStep up 3x10\nGlute bridge 3x15",4],
["Sentadilla goblet 3x12\nZancadas caminando 3x20\nSubidas al cajón 3x10\nPuente de glúteo 3x15",4],
["Chest press machine 3x12\nPec deck 3x15\nShoulder press machine 3x10\nTriceps extension 3x12",4],
["Press de pecho en máquina 3x12\nContractora 3x15\nPress de hombros en máquina 3x10\nExtensión de tríceps en polea 3x12",4],
["Hack squat 4x10\nLeg extension 3x15\nSeated leg curl 3x12\nSeated calf raise 4x15",4],
["Sentadilla hack 4x10\nExtensión de cuádriceps 3x15\nCurl femoral sentado 3x12\nGemelos sentado 4x15",4],
["Incline bench press 4 x 8-12\nChest fly 3 x 12-15\nSkullcrusher 3x10",3],
["Press inclinado con barra 4x8\nAperturas 3x12\nPress francés 3x10",3],
["T bar row 4x10\nSingle arm row 3x12\nPreacher curl 3x10\nCable curl 3x15",4],
["Remo en T 4x10\nRemo con mancuerna 3x12\nCurl predicador 3x10\nCurl en polea 3x15",4],
["Arnold press 3x10\nFront raise 3x12\nReverse fly 3x15\nUpright row 3x10",4],
["Press Arnold 3x10\nElevaciones frontales 3x12\nAperturas invertidas 3x15\nRemo al mentón 3x10",4],
["Sumo deadlift 4x6\nHip abduction 3x15\nHip adduction 3x15\nBack extension 3x12",4],
["Peso muerto sumo 4x6\nAbductores 3x15\nAductores 3x15\nHiperextensiones 3x12",4],
["Kettlebell swing 4x15\nBox jump 3x10\nBattle ropes 3x1\nBurpee 3x12",4],
["Swing con pesa rusa 4x15\nSalto al cajón 3x10\nCuerdas de batalla 3x1\nBurpees 3x12",4],
];
let total=0,recognised=0,failed=[];
cases.forEach(([text,expected],i)=>{
  const rows=parseRoutine(text);
  const ok=rows.filter(r=>r.title).length;
  total+=expected;recognised+=Math.min(ok,expected);
  if(ok<expected)failed.push({case:i+1,expected,got:rows.map(r=>r.raw+' -> '+r.title)});
});
const rate=recognised/total;
console.log(`Cases: ${cases.length}  Exercises recognised: ${recognised}/${total} (${(rate*100).toFixed(1)}%)`);
if(failed.length)console.log(JSON.stringify(failed,null,2));
if(rate<0.8){console.error('FAIL: below 80% gate');process.exit(1);}
console.log('PASS: above 80% gate');

// Hostile cases: generic one-word names must be uncertain, never a
// confident wrong match; per-side phrases must not break matching.
import {matchExercise} from '../public/parser.js';
let hostileFail=0;
const check=(name,cond)=>{if(!cond){hostileFail++;console.log('FAIL hostile:',name);}};
for(const word of ['Remo','Jalón','Curl','Extensión','Press','Sentadilla']){
  const m=matchExercise(word);
  check(word+' uncertain',m.confidence<0.85);
  check(word+' alternatives',m.alternatives.length>=2);
}
const bulg=parseRoutine('Bulgarian split squat each leg 3x10');
check('bulgarian each leg',bulg[0]?.title==='Bulgarian Split Squat'&&bulg[0].confidence>=0.85);
const bulgEs=parseRoutine('Sentadilla búlgara por lado 3x10');
check('bulgara por lado',bulgEs[0]?.title==='Bulgarian Split Squat');
const remoBarra=parseRoutine('Remo con barra 4x8');
check('remo con barra confident',remoBarra[0]?.title==='Bent Over Row (Barbell)'&&remoBarra[0].confidence>=0.85);
const clamped=parseRoutine('Bench press 99x999');
check('clamp sets/reps',clamped[0]?.sets===10&&clamped[0]?.reps===100);
const range=parseRoutine('Bench press 4x8-12');
check('rep range',range[0]?.reps===8&&range[0]?.repMax===12);
const long=parseRoutine('Bench press 4x8\n'.repeat(500));
check('input capped',long.length<=30);
if(hostileFail){console.error(`FAIL: ${hostileFail} hostile case(s)`);process.exit(1);}
console.log('PASS: hostile parser cases');

// Alejita's real glute routine (30 Dec 2026) — regression test.
const ALEJITA=`- Abducción lateral en polea: 2 x 15 por lado (activación antes de compuestos)
Hip thrust: 4 x 10-12
Peso muerto rumano unilateral: 4 x 12 por lado
Step up: 3 x 12 por lado
Patada diagonal en polea: 3 x 15 por lado (lleva la patada como si hubiera una puerta diagonal)`;
const aRows=parseRoutine(ALEJITA);
assert.equal(aRows.length,5,'Alejita routine: 5 rows');
const aTitles=aRows.map(r=>r.title);
assert.deepEqual(aTitles,['Hip Abduction (Machine)','Hip Thrust (Barbell)','Romanian Deadlift (Dumbbell)','Dumbbell Step Up','Glute Kickback (Cable)']);
assert.ok(aRows.every(r=>r.confidence>=0.85),'Alejita routine: all confident');
assert.deepEqual(aRows.map(r=>[r.sets,r.reps]),[[2,15],[4,10],[4,12],[3,12],[3,15]]);
assert.equal(aRows[1].repMax,12);
assert.ok(aRows[0].note.includes('activación'),'coaching note preserved');
assert.ok(aRows[2].perSide,'per-side preserved');

// Alejita's real shoulder routine (screenshot-tested 31 Dec 2026):
// the compound line is two exercises, and vuelta al mundo keeps its
// own row as Lateral Raise labelled closest match (Hevy's Around The
// World is a chest bench movement, not this standing shoulder move).
const SHOULDER=`Elevaciones frontales y laterales 3 × 10–12
Remo al mentón 3–4 × 10–12
Vuelta al mundo 3 × 10–12
Press de hombros de pie con mancuernas: 3 x 10-12`;
const sRows=parseRoutine(SHOULDER);
assert.equal(sRows.length,5,'compound line splits: 5 rows, none deduped');
assert.deepEqual(sRows.map(r=>r.title),['Front Raise (Dumbbell)','Lateral Raise (Dumbbell)',
  'Upright Row (Dumbbell)','Lateral Raise (Dumbbell)','Shoulder Press (Dumbbell)']);
assert.deepEqual(sRows.map(r=>[r.sets,r.reps,r.repMax]),
  [[3,10,12],[3,10,12],[3,10,12],[3,10,12],[3,10,12]]);
assert.equal(sRows[3].closestFrom,'Vuelta al mundo','vuelta al mundo labelled closest match, not Around The World');
assert.equal(sRows[1].closestFrom,null);
const cleanPress=parseRoutine('Clean and press 3x8');
assert.equal(cleanPress.length,1,'exact alias with "and" never splits');
assert.equal(cleanPress[0].title,'Clean and Press');
console.log('PASS: Alejita shoulder routine compound + closest-match');

// Remo al mentón without equipment in a Spanish dumbbell routine is
// the dumbbell variant; explicit barbell stays barbell.
assert.equal(parseRoutine('Remo al mentón 3x10')[0].title,'Upright Row (Dumbbell)');
assert.equal(parseRoutine('Remo al mentón con barra 3x10')[0].title,'Upright Row (Barbell)');
// Closest-match label survives OCR-mangled vuelta al mundo reads.
import {closestFromName} from '../public/parser.js';
assert.ok(closestFromName('Vuelta al mundo'));
assert.ok(closestFromName('Vueita al mundo'),'OCR typo still labelled');
assert.ok(closestFromName('vuelta al mundo con mancuernas hoy'));
assert.equal(closestFromName('Elevaciones laterales'),null);
console.log('PASS: upright row dumbbell + closest label OCR tolerance');
