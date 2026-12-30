import {parseRoutine,ALIAS_TITLES} from '../public/parser.js';
import {resolveTemplate} from '../public/resolve.js';
import {muscleOf,equipmentOf,alternativesFor,inferMuscle,suggestionsForUnknown,
  applySwapToRow,bulkSwapRows,SWAP_MAP} from '../public/substitute.js';

let fail=0;
const check=(name,cond)=>{if(!cond){fail++;console.log('FAIL:',name);}};
const one=t=>parseRoutine(t)[0];

// --- Dumbbell/glute aliases Spanish creators use (Alejita case) ---
check('hip thrust con mancuerna',one('Hip thrust con mancuerna 4x10').title==='Hip Thrust (Dumbbell)');
check('puente con mancuerna',one('Puente de glúteo con mancuerna 3x12').title==='Glute Bridge (Dumbbell)');
check('puente sin peso',one('Puente de glúteo 3x15').title==='Glute Bridge');
check('patada en el suelo',one('Patada de glúteo en el suelo 3x15').title==='Glute Kickback on Floor');
check('patada en maquina',one('Patada de glúteo en máquina 3x12').title==='Glute Kickback (Machine)');
check('patada en polea',one('Patada de glúteo en polea 3x15').title==='Glute Kickback (Cable)');
check('abduccion con mancuerna',one('Abducción con mancuerna 3x15').title==='Hip Abduction (Dumbbell)');
check('abduccion maquina',one('Abductores 3x15').title==='Hip Abduction (Machine)');
check('rumano mancuernas',one('Peso muerto rumano con mancuernas 3x10').title==='Romanian Deadlift (Dumbbell)');
check('goblet',one('Sentadilla goblet 3x12').title==='Goblet Squat');
check('zancadas mancuernas',one('Zancadas con mancuernas 3x10').title==='Lunge (Dumbbell)');
check('step up mancuernas',one('Step up con mancuernas 3x10').title==='Dumbbell Step Up');
check('curl femoral mancuerna',one('Curl femoral con mancuerna 3x12').title==='Lying Leg Curl (Dumbbell)');
check('elevacion de talones',one('Elevación de talones 4x15').title==='Standing Calf Raise');
check('talones mancuernas',one('Elevación de talones con mancuernas 4x15').title==='Standing Calf Raise (Dumbbell)');
check('sumo mancuerna',one('Sentadilla sumo con mancuerna 3x12').title==='Sumo Squat (Dumbbell)');
check('sentadilla mancuernas',one('Sentadilla con mancuernas 4x10').title==='Squat (Dumbbell)');
check('remo mancuerna',one('Remo con mancuerna 4x10').title==='Dumbbell Row');
check('hip thrust maquina',one('Hip thrust en máquina 4x10').title==='Hip Thrust (Machine)');

// --- Map integrity: every title tagged, every target real ---
for(const title of ALIAS_TITLES){
  check('muscle tagged '+title,!!muscleOf(title));
  check('equipment tagged '+title,!!equipmentOf(title));
}
for(const [from,to] of Object.entries(SWAP_MAP)){
  check('swap from real '+from,ALIAS_TITLES.includes(from));
  check('swap to real '+to,ALIAS_TITLES.includes(to));
  check('swap same muscle '+from,muscleOf(from)===muscleOf(to));
  check('swap target dumbbell/bodyweight '+to,
    ['dumbbell','bodyweight'].includes(equipmentOf(to)));
}

// --- Alternatives: same muscle, dumbbell/bodyweight first ---
const legPressAlts=alternativesFor('Leg Press (Machine)');
check('leg press alts same muscle',legPressAlts.every(a=>a.muscle==='quads'));
check('leg press curated first',legPressAlts[0].title==='Goblet Squat');
check('leg press alts dumbbell first',
  ['dumbbell','bodyweight'].includes(legPressAlts[0].equipment));
const hipAlts=alternativesFor('Hip Thrust (Machine)');
check('hip thrust alts glutes',hipAlts.every(a=>a.muscle==='glutes'));
check('hip thrust dumbbell offered',hipAlts.some(a=>a.title==='Hip Thrust (Dumbbell)'));
check('no self alternative',!hipAlts.some(a=>a.title==='Hip Thrust (Machine)'));

// --- Bulk swap: dumbbells only ---
const routine=parseRoutine(
  'Prensa de piernas 3x12\nHip thrust con barra 4x10\nJalón al pecho 3x10\nPress de banca 4x8\nSentadilla goblet 3x12\nFlexiones 3x15');
routine[0].weightKg=120;routine[0].dirty=true;routine[0].pastedWeightKg=120;
const bulk=bulkSwapRows(routine,'dumbbells');
check('bulk leg press to goblet',bulk.rows[0].title==='Goblet Squat');
check('bulk hip thrust to dumbbell',bulk.rows[1].title==='Hip Thrust (Dumbbell)');
check('bulk pulldown to row',bulk.rows[2].title==='Dumbbell Row');
check('bulk bench to dumbbell',bulk.rows[3].title==='Bench Press (Dumbbell)');
check('bulk keeps dumbbell row',bulk.rows[4].title==='Goblet Squat'&&!bulk.rows[4].swappedFrom);
check('bulk keeps bodyweight row',bulk.rows[5].title==='Push Up'&&!bulk.rows[5].swappedFrom);
check('bulk changes counted',bulk.changes.length===4);
check('swap clears machine weight',bulk.rows[0].weightKg===null&&bulk.rows[0].dirty===false
  &&bulk.rows[0].pastedWeightKg===null);
check('swap remembers origin',bulk.rows[0].swappedFrom==='Leg Press (Machine)');

// --- Bulk swap: no machines keeps barbell, swaps machine/cable ---
const nm=bulkSwapRows(parseRoutine('Sentadilla con barra 4x8\nPrensa de piernas 3x12\nCruces en polea 3x12'),'nomachines');
check('nomachines keeps barbell',nm.rows[0].title==='Squat (Barbell)');
check('nomachines swaps leg press',nm.rows[1].title==='Goblet Squat');
check('nomachines swaps cable',nm.rows[2].title==='Chest Fly (Dumbbell)');
// No confident alternative is reported, never guessed.
const adduction=bulkSwapRows(parseRoutine('Aductores 3x15'),'dumbbells');
check('adduction unswapped reported',adduction.unswapped.includes('Hip Adduction (Machine)')
  &&adduction.rows[0].title==='Hip Adduction (Machine)');

// --- Single swap clears weight, keeps sets/reps ---
const swapped=applySwapToRow({...one('Prensa de piernas 3x12'),weightKg:120,dirty:true},'Goblet Squat');
check('single swap weight cleared',swapped.weightKg===null&&swapped.dirty===false);
check('single swap sets kept',swapped.sets===3&&swapped.reps===12);

// --- Unknown exercise: muscle inference EN/ES, no dead end ---
check('infer gluteo es',inferMuscle('patada de gluteo con banda')==='glutes');
check('infer femoral es',inferMuscle('femoral con banda elastica')==='hamstrings');
check('infer pecho es',inferMuscle('pecho con banda')==='chest');
check('infer espalda es',inferMuscle('espalda en casa')==='back');
check('infer hombro es',inferMuscle('hombro con banda')==='shoulders');
check('infer biceps',inferMuscle('biceps con banda')==='biceps');
check('infer triceps',inferMuscle('triceps con banda')==='triceps');
check('infer pantorrilla',inferMuscle('pantorrilla en escalon')==='calves');
check('infer glutes en',inferMuscle('glute finisher circuit')==='glutes');
check('infer hamstrings en',inferMuscle('hamstring slider')==='hamstrings');
check('infer none',inferMuscle('ejercicio raro xyz')===null);
const sug=suggestionsForUnknown('patada de gluteo con banda');
check('unknown suggestions glutes',sug.muscle==='glutes'
  &&sug.suggestions.every(a=>a.muscle==='glutes'));
check('unknown suggestions dumbbell/bodyweight first',
  ['dumbbell','bodyweight'].includes(sug.suggestions[0].equipment));
check('unknown no keyword empty',suggestionsForUnknown('xyz abc').suggestions.length===0);

// --- Resolution: equipment word in the other position ---
const templates=[{id:'dht',title:'Dumbbell Hip Thrust'},{id:'ht',title:'Hip Thrust'},
  {id:'htb',title:'Hip Thrust (Barbell)'},{id:'dr',title:'Dumbbell Row'}];
check('reversed equipment resolves',
  resolveTemplate('Hip Thrust (Dumbbell)',templates)?.id==='dht');
check('exact still wins',resolveTemplate('Hip Thrust',templates)?.id==='ht');
check('prefix parsed resolves to suffix title',
  resolveTemplate('Row (Dumbbell)',templates)?.id==='dr');
check('no bodyweight guess for dumbbell variant',
  resolveTemplate('Hip Thrust (Dumbbell)',templates.filter(t=>t.id!=='dht'))===null);

if(fail){console.error(`FAIL: ${fail} substitute case(s)`);process.exit(1);}
console.log('PASS: aliases, substitution map, bulk swap, muscle inference');
