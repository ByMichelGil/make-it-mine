import {scaleWorkout,comebackTitle,BREAKS,daysSinceWorkout,breakTierForDays,detectBreak,workoutExercisePreview} from '../public/comeback.js';
let failures=0;
const eq=(name,got,want)=>{
  const ok=JSON.stringify(got)===JSON.stringify(want);
  if(!ok){failures++;console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);}
};
const bench={templateId:'a',title:'Bench Press',sets:4,reps:8,weightKg:100};
const squat={templateId:'b',title:'Squat',sets:3,reps:5,weightKg:62.5};
const pullup={templateId:'c',title:'Pull Up',sets:4,reps:8,weightKg:null};

// About a week: 90%, sets unchanged.
let [r]=scaleWorkout([bench],'week');
eq('week weight 100 -> 90',r.weightKg,90);
eq('week sets stay 4',r.sets,4);
eq('week keeps last weight',r.lastWeight,100);

// 2-3 weeks: 80%, one set dropped when sets >= 4.
[r]=scaleWorkout([bench],'weeks');
eq('weeks weight 100 -> 80',r.weightKg,80);
eq('weeks sets 4 -> 3',r.sets,3);
[r]=scaleWorkout([squat],'weeks');
eq('weeks weight 62.5 -> 50',r.weightKg,50);
eq('weeks sets 3 stay 3',r.sets,3);

// A month or more: 70%, rounded to 2.5 kg, set dropped.
[r]=scaleWorkout([bench],'month');
eq('month weight 100 -> 70',r.weightKg,70);
eq('month sets 4 -> 3',r.sets,3);
[r]=scaleWorkout([{...bench,weightKg:67.5}],'month');
eq('month weight 67.5 -> 45 (floored to plate)',r.weightKg,45);
[r]=scaleWorkout([{...bench,weightKg:20}],'week');
eq('week weight 20 -> 17.5 (floored to plate)',r.weightKg,17.5);
// A deload always reduces the load, even at light weights.
for(const w of [10,12.5,22.5,37.5,102.5])
  for(const k of ['week','weeks','month']){
    const got=scaleWorkout([{...bench,weightKg:w}],k)[0].weightKg;
    eq(`deload ${w} ${k} reduces`,got<w,true);
  }

// Bodyweight exercise: no invented load, sets still scale.
[r]=scaleWorkout([pullup],'month');
eq('bodyweight stays null',r.weightKg,null);
eq('bodyweight sets 4 -> 3',r.sets,3);
eq('reps preserved',r.reps,8);

// Unknown break key falls back to the middle option; empty input is safe.
eq('unknown break uses weeks factor',
  scaleWorkout([bench],'nope')[0].weightKg,80);
eq('empty list',scaleWorkout([],'week'),[]);
eq('null list',scaleWorkout(null,'week'),[]);
eq('labels',Object.values(BREAKS).map(b=>b.label),
  ['90% of last loads','80% of last loads','70% of last loads']);

// Routine naming.
eq('title with workout',comebackTitle('Chest'),'Back after a break — Chest');
eq('title without workout',comebackTitle(''),'Back after a break');
eq('title trims',comebackTitle('  Legs  '),'Back after a break — Legs');

// Picker preview: same-title variants stay distinguishable by exercises.
eq('preview strips equipment suffix',
  workoutExercisePreview([{title:'Bench Press (Dumbbell)'},{title:'Incline Bench Press (Dumbbell)'},{title:'Chest Fly (Dumbbell)'}]),
  {names:['Bench Press','Incline Bench Press','Chest Fly'],more:0});
eq('preview truncates with +N more',
  workoutExercisePreview(['A','B','C','D','E','F'].map(title=>({title}))),
  {names:['A','B','C','D'],more:2});
eq('preview empty',workoutExercisePreview([]),{names:[],more:0});
eq('preview null',workoutExercisePreview(null),{names:[],more:0});

if(failures){console.error(`FAIL: ${failures} comeback test(s)`);process.exit(1);}

// Detected break: tier comes from the workout date, never from asking.
const now=new Date(2026,11,30,21,0); // 30 Dec 2026, evening (Michel's case)
eq('trained today = 0 days',daysSinceWorkout(new Date(2026,11,30,9,0),now),0);
eq('trained yesterday evening = 1 day',daysSinceWorkout(new Date(2026,11,29,23,0),now),1);
eq('12 days ago',daysSinceWorkout(new Date(2026,11,18,9,0),now),12);
eq('future date clamps to 0',daysSinceWorkout(new Date(2027,0,5),now),0);
eq('missing date',daysSinceWorkout(null,now),null);
eq('garbage date',daysSinceWorkout('not a date',now),null);
eq('tier today recent',breakTierForDays(0),'recent');
eq('tier 2 days recent',breakTierForDays(2),'recent');
eq('tier 3 days week',breakTierForDays(3),'week');
eq('tier 10 days week',breakTierForDays(10),'week');
eq('tier 11 days weeks',breakTierForDays(11),'weeks');
eq('tier 27 days weeks',breakTierForDays(27),'weeks');
eq('tier 28 days month',breakTierForDays(28),'month');
eq('tier 90 days month',breakTierForDays(90),'month');
eq('tier unknown',breakTierForDays(null),null);
let det=detectBreak(new Date(2026,11,30,9,0),now);
eq('detect today recent, no factor',[det.days,det.tier,det.recent,det.factor],[0,'recent',true,null]);
det=detectBreak(new Date(2026,11,18,9,0),now);
eq('detect 12 days -> 80%',[det.days,det.tier,det.recent,det.factor],[12,'weeks',false,0.8]);
det=detectBreak(null,now);
eq('detect no date',[det.days,det.tier,det.recent],[null,null,false]);

console.log('PASS: comeback scaling tests');
