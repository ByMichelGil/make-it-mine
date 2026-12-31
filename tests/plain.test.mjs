import assert from 'node:assert';
import {EXERCISE_ALIASES} from '../public/aliases.js';
import {PLAIN_NAMES,plainName} from '../public/plain.js';
import {routineCounterText} from '../public/counter.js';
import {parseRoutine} from '../public/parser.js';

// Every recognised title has a plain Spanish name; English is a short
// description or an intentional null when the title is already plain.
const titles=EXERCISE_ALIASES.map(x=>x[0]);
assert.deepEqual(Object.keys(PLAIN_NAMES).sort(),[...titles].sort(),
  'plain names cover exactly the alias titles');
for(const title of titles){
  assert.ok(plainName(title,'es'),title+' has Spanish plain name');
  const en=PLAIN_NAMES[title].en;
  assert.ok(en===null||(typeof en==='string'&&en.length>8),title+' English plain sane');
}
assert.equal(plainName('Lat Pulldown (Cable)','es'),'Jalón al pecho');
assert.equal(plainName('Pull Up','es'),'Dominadas');
assert.equal(plainName('Dip','es'),'Fondos en paralelas');
assert.equal(plainName('Nope','es'),null);
console.log('PASS: plain names coverage',titles.length,'titles');

// Free-plan counter: honest at the limit, neutral above it (Pro cannot
// be distinguished via the API, so never claim it), silent when unknown.
assert.equal(routineCounterText(null,'en'),null);
assert.equal(routineCounterText(undefined,'es'),null);
assert.match(routineCounterText(3,'en'),/3 routines saved in Hevy\. Free accounts hold up to 4\./);
assert.match(routineCounterText(3,'es'),/3 rutinas guardadas en Hevy\. Las cuentas gratis guardan hasta 4\./);
assert.match(routineCounterText(4,'en'),/4 routines saved in Hevy\. Free accounts hold up to 4\./);
assert.match(routineCounterText(4,'es'),/4 rutinas guardadas en Hevy\. Las cuentas gratis guardan hasta 4\./);
assert.match(routineCounterText(7,'en'),/7 routines saved in Hevy/);
assert.match(routineCounterText(7,'es'),/7 rutinas guardadas en Hevy/);
assert.ok(!/pro/i.test(routineCounterText(7,'en')),'never claims Pro');
console.log('PASS: routine counter honesty');

// Round-5 local Spanish aliases: common gym terms people actually write.
const localCases=[
  ['Dominadas pronas 4x8','Pull Up'],
  ['Fondos en barra 3x12','Dip'],
  ['Remo gironda 4x10','Seated Cable Row - V Grip'],
  ['Jalón dorsal 3x12','Lat Pulldown (Cable)'],
  ['Sentadilla libre 4x8','Squat (Barbell)'],
  ['Prensa inclinada 3x12','Leg Press (Machine)'],
  ['Extensión de pierna 3x15','Leg Extension (Machine)'],
  ['Curl femoral tumbado 3x12','Lying Leg Curl (Machine)'],
  ['Abductores en máquina 3x15','Hip Abduction (Machine)'],
  ['Elevación lateral 4x15','Lateral Raise (Dumbbell)'],
  ['Pájaros 3x15','Reverse Fly (Dumbbell)'],
  ['Pájaros en máquina 3x15','Reverse Fly (Machine)'],
  ['Curl alterno 3x12','Bicep Curl (Dumbbell)'],
  ['Martillo 3x12','Hammer Curl (Dumbbell)'],
  ['Tríceps en polea 3x15','Triceps Pushdown'],
  ['Flexiones de pecho 3x20','Push Up'],
  ['Zancada 3x10','Lunge (Dumbbell)'],
  ['Desplantes búlgaros 3x10','Bulgarian Split Squat'],
  ['Hiperextensión 3x12','Back Extension'],
  ['Caminata con mancuernas 3x1','Farmer\'s Walk'],
  ['Cruces de polea 3x15','Cable Fly Crossovers'],
  ['Contractora de pecho 3x15','Butterfly (Pec Deck)'],
  ['Remo a un brazo 3x12','Dumbbell Row'],
  ['Encogimientos de trapecio 3x12','Shrug (Dumbbell)'],
];
for(const [text,title] of localCases){
  const rows=parseRoutine(text);
  assert.equal(rows[0]?.title,title,text+' -> '+title+' (got '+rows[0]?.title+')');
  assert.ok(rows[0].confidence>=0.85,text+' confident');
}
console.log('PASS: local Spanish aliases',localCases.length,'cases');
