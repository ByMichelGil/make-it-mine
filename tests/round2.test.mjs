import {parseRoutine,looksSpanish,extractPastedWeight} from '../public/parser.js';
import {beginnerRange} from '../public/guidance.js';
import {BREAKS} from '../public/comeback.js';
let fail=0;
const check=(name,cond)=>{if(!cond){fail++;console.log('FAIL:',name);}};
const one=t=>parseRoutine(t)[0];
// Pasted weights EN/ES, kg and lbs
check('@80kg',one('Bench press 4x8 @ 80kg').pastedWeightKg===80);
check('80 kg',one('Bench press 4x8 80 kg').pastedWeightKg===80);
check('con 60kg',one('Sentadilla con barra 4x8 con 60kg').pastedWeightKg===60);
check('decimal comma',one('Press de banca 4x10 22,5 kg').pastedWeightKg===22.5);
check('185 lb to kg',Math.abs(one('Deadlift 3x5 185 lb').pastedWeightKg-83.91)<0.01);
check('no weight',one('Bench press 4x8').pastedWeightKg===null);
check('weight not in name',one('Bench press 4x8 @ 80kg').title==='Bench Press (Barbell)');
check('absurd weight ignored',extractPastedWeight('Bench 4x8 5000kg').weightKg===null);
// Structure preservation
const ss=parseRoutine('A1. Curl de bíceps 3x12\nA2. Tríceps en polea 3x12');
check('A1/A2 superset',ss.length===2&&ss[0].superset==='A'&&ss[1].superset==='A');
const bis=parseRoutine('Biserie\nCurl martillo 3x12\nFondos 3x12\nSentadilla 4x8');
check('biserie header',bis[0].superset&&bis[0].superset===bis[1].superset&&!bis[2].superset);
check('AMRAP',one('Dominadas 4xAMRAP').structure?.type==='amrap'&&one('Dominadas 4xAMRAP').sets===4);
check('al fallo',one('Flexiones 3 series al fallo').structure?.type==='amrap');
const timed=one('Plancha 3x60s');
check('timed',timed.structure?.type==='timed'&&timed.structure.seconds===60&&timed.reps===1);
const pyr=one('Bench press 12,10,8,6');
check('pyramid',pyr.structure?.type==='pyramid'&&pyr.sets===4&&pyr.structure.reps.join()=== '12,10,8,6');
// Spanish detection
check('looksSpanish es',looksSpanish('Sentadilla con barra 3 series de 10'));
check('looksSpanish en',!looksSpanish('Bench press 4x8\nIncline dumbbell press 3x10'));
// Beginner guidance
check('squat range',beginnerRange('Squat (Barbell)').minKg===20);
check('dumbbell per hand',beginnerRange('Bench Press (Dumbbell)').perHand===true);
check('isolation light',beginnerRange('Lateral Raise (Dumbbell)').maxKg<=8);
check('bodyweight',beginnerRange('Push Up').bodyweight===true);
check('split squat not barbell range',beginnerRange('Bulgarian Split Squat').maxKg<=12);
// Comeback transparency copy exists for every break, both languages
for(const [k,b] of Object.entries(BREAKS))
  check('why '+k,!!b.whyEn&&!!b.whyEs&&!!b.labelEs);
if(fail){console.error(`FAIL: ${fail} round2 case(s)`);process.exit(1);}
console.log('PASS: round2 weights/structure/guidance');
