import {resolveTemplate} from '../public/resolve.js';
import {findFamilyHistory,movementKey} from '../public/history.js';
import {aggregateHistory} from '../functions/_history.js';
import {parseRoutine} from '../public/parser.js';

let fail=0;
const check=(name,cond)=>{if(!cond){fail++;console.log('FAIL:',name);}};

// --- Template resolution (real-test bug: "Leg Press" did not match) ---
const templates=[
  {id:'lp',title:'Leg Press (Machine)'},
  {id:'slp',title:'Single Leg Press (Machine)'},
  {id:'sqb',title:'Squat (Barbell)'},
  {id:'sqd',title:'Squat (Dumbbell)'},
  {id:'rdl',title:'Romanian Deadlift (Barbell)'},
  {id:'dip1',title:'Dip (Assisted)'},
  {id:'dip2',title:'Dip (Weighted)'},
];
check('leg press suffix fallback',resolveTemplate('Leg Press',templates)?.id==='lp');
check('exact wins',resolveTemplate('Squat (Barbell)',templates)?.id==='sqb');
check('ambiguous suffix unresolved',resolveTemplate('Dip',templates)===null);
check('contains never matches',resolveTemplate('Press',templates)===null);
check('unknown unresolved',resolveTemplate('Zercher Carry',templates)===null);
const sample=parseRoutine('Prensa de piernas 3x12');
check('spanish sample title',sample[0]?.title==='Leg Press (Machine)');

// --- History aggregation with a realistic Hevy workouts payload ---
// Newest first, as the API returns. Michel-like: dumbbell squat history,
// no barbell squat; warmup sets present; bodyweight exercise included.
const workouts=[
  {title:'Leg',start_time:'2026-12-28T10:00:00Z',exercises:[
    {exercise_template_id:'sqd',title:'Squat (Dumbbell)',sets:[
      {type:'warmup',weight_kg:10,reps:10},
      {type:'normal',weight_kg:24,reps:10},
      {type:'normal',weight_kg:26,reps:8}]},
    {exercise_template_id:'lp',title:'Leg Press (Machine)',sets:[
      {type:'normal',weight_kg:120,reps:12},
      {type:'normal',weight_kg:120,reps:10}]},
    {exercise_template_id:'pu',title:'Push Up',sets:[
      {type:'normal',weight_kg:null,reps:20}]},
  ]},
  {title:'Leg',start_time:'2026-12-20T10:00:00Z',exercises:[
    {exercise_template_id:'sqd',title:'Squat (Dumbbell)',sets:[
      {type:'normal',weight_kg:30,reps:6}]},
    {exercise_template_id:'slc',title:'Seated Leg Curl (Machine)',sets:[
      {type:'normal',weight_kg:45,reps:12}]},
  ]},
];
const history=aggregateHistory(workouts);
check('most recent session wins',history.sqd?.weight_kg===26&&history.sqd?.reps===8);
check('warmup excluded from set count',history.sqd?.sets===2);
check('leg press history present',history.lp?.weight_kg===120);
// Most-recent-session semantics: bodyweight newest is reported as
// bodyweight (weight_kg null), never silently skipped or backfilled
// from an older weighted session.
check('bodyweight newest reported as bodyweight',
  history.pu?.bodyweight===true&&history.pu?.weight_kg===null&&history.pu?.reps===20);
check('bodyweight entry has no stale weighted load',
  history.pu?.previousWeighted===null);
check('title kept for family matching',history.sqd?.title==='Squat (Dumbbell)');

// --- Family fallback: guidance source, never exact history ---
check('movement key strips equipment',movementKey('Squat (Barbell)')==='squat');
check('movement key strips position',movementKey('Lying Leg Curl (Machine)')==='leg curl');
const fam=findFamilyHistory('Squat (Barbell)',history);
check('barbell squat falls back to dumbbell',fam?.title==='Squat (Dumbbell)'&&fam?.weight_kg===26);
const famCurl=findFamilyHistory('Lying Leg Curl (Machine)',history);
check('lying curl falls back to seated',famCurl?.title==='Seated Leg Curl (Machine)');
check('exact exercise is not its own fallback',
  findFamilyHistory('Leg Press (Machine)',history)===null);
check('unrelated exercise no fallback',
  findFamilyHistory('Bench Press (Barbell)',history)===null);

if(fail){console.error(`FAIL: ${fail} history/resolve case(s)`);process.exit(1);}
console.log('PASS: history aggregation, family fallback and template resolution');
