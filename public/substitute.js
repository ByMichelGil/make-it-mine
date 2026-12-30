import {normalize, ALIAS_TITLES} from './parser.js';

// Same-muscle substitution engine. Real case behind it: a dumbbell-only
// lifter whose gym has almost no machines believed her exercises
// (hip thrust and friends) were not in Hevy at all. Every exercise we
// recognise carries a primary muscle and an equipment tag, so any row
// can offer same-muscle alternatives — dumbbell and bodyweight first —
// and a whole routine can be adapted to the gym the user actually has.
// Deterministic and curated; no runtime model, no invented exercises:
// every target is a title from the alias dictionary.

export const MUSCLE_LABELS={
  chest:{en:'chest',es:'pecho'},
  back:{en:'back',es:'espalda'},
  shoulders:{en:'shoulders',es:'hombros'},
  biceps:{en:'biceps',es:'bíceps'},
  triceps:{en:'triceps',es:'tríceps'},
  forearms:{en:'forearms',es:'antebrazos'},
  quads:{en:'quads',es:'cuádriceps'},
  hamstrings:{en:'hamstrings',es:'femorales'},
  glutes:{en:'glutes',es:'glúteos'},
  adductors:{en:'adductors',es:'aductores'},
  calves:{en:'calves',es:'pantorrillas'},
  core:{en:'core',es:'abdomen'},
  fullbody:{en:'full body',es:'cuerpo completo'},
  abductors:{en:'abductors',es:'abductores'},
  cardio:{en:'cardio',es:'cardio'},
  neck:{en:'neck',es:'cuello'},
  other:{en:'other',es:'otros'},
};
export const EQUIPMENT_LABELS={
  dumbbell:{en:'Dumbbell',es:'Mancuerna'},
  bodyweight:{en:'Bodyweight',es:'Peso corporal'},
  barbell:{en:'Barbell',es:'Barra'},
  machine:{en:'Machine',es:'Máquina'},
  cable:{en:'Cable',es:'Polea'},
  kettlebell:{en:'Kettlebell',es:'Pesa rusa'},
  other:{en:'Other equipment',es:'Otro equipo'},
};

// Primary muscle by title. Groups keep the map auditable; a test
// asserts every alias title appears exactly once.
const MUSCLE_GROUPS={
  chest:['Bench Press (Barbell)','Incline Bench Press (Barbell)','Decline Bench Press (Barbell)',
    'Bench Press (Dumbbell)','Incline Bench Press (Dumbbell)','Decline Bench Press (Dumbbell)',
    'Chest Fly (Dumbbell)','Chest Fly (Machine)','Cable Fly Crossovers','Chest Press (Machine)',
    'Butterfly (Pec Deck)','Push Up','Chest Dip','Smith Machine Bench Press','Around The World'],
  back:['Bent Over Row (Barbell)','Bent Over Row (Dumbbell)','Dumbbell Row','Seated Cable Row - V Grip',
    'Lat Pulldown (Cable)','Lat Pulldown (Machine)','Pull Up','Chin Up','T Bar Row',
    'Chest Supported Row (Machine)','Straight Arm Pulldown (Cable)','Back Extension','Pullover (Dumbbell)','Renegade Row'],
  shoulders:['Overhead Press (Barbell)','Shoulder Press (Dumbbell)','Shoulder Press (Machine)',
    'Lateral Raise (Dumbbell)','Lateral Raise (Cable)','Lateral Raise (Machine)','Front Raise (Dumbbell)',
    'Reverse Fly (Machine)','Reverse Fly (Dumbbell)','Face Pull','Upright Row (Barbell)','Upright Row (Dumbbell)',
    'Shrug (Dumbbell)','Arnold Press (Dumbbell)'],
  biceps:['Bicep Curl (Dumbbell)','Bicep Curl (Barbell)','Hammer Curl (Dumbbell)',
    'Incline Curl (Dumbbell)','Preacher Curl (Barbell)','Cable Curl','Concentration Curl'],
  triceps:['Triceps Pushdown','Triceps Extension (Cable)','Triceps Extension (Dumbbell)',
    'Skullcrusher (Barbell)','Skullcrusher (Dumbbell)','Triceps Dip','Dip','Triceps Kickback (Dumbbell)'],
  forearms:['Wrist Curl'],
  quads:['Squat (Barbell)','Squat (Dumbbell)','Squat (Bodyweight)','Front Squat','Goblet Squat',
    'Leg Press (Machine)','Hack Squat (Machine)','Leg Extension (Machine)','Bulgarian Split Squat',
    'Lunge (Dumbbell)','Lunge','Walking Lunge','Dumbbell Step Up','Smith Machine Squat',
    'Trap Bar Deadlift','Sissy Squat'],
  hamstrings:['Deadlift (Barbell)','Deadlift (Dumbbell)','Romanian Deadlift (Barbell)',
    'Romanian Deadlift (Dumbbell)','Lying Leg Curl (Machine)','Seated Leg Curl (Machine)',
    'Lying Leg Curl (Dumbbell)','Good Morning (Barbell)','Nordic Hamstring Curl'],
  glutes:['Hip Thrust (Barbell)','Hip Thrust (Machine)','Hip Thrust (Dumbbell)','Hip Thrust',
    'Glute Bridge','Glute Bridge (Dumbbell)','Glute Kickback (Cable)','Glute Kickback (Machine)',
    'Glute Kickback on Floor','Hip Abduction (Machine)','Hip Abduction (Dumbbell)',
    'Sumo Deadlift','Sumo Squat (Dumbbell)','Curtsy Lunge','Lateral Lunge','Frog Pump','Clamshell'],
  adductors:['Hip Adduction (Machine)'],
  calves:['Standing Calf Raise','Standing Calf Raise (Dumbbell)','Seated Calf Raise'],
  core:['Plank','Crunch','Cable Crunch','Hanging Leg Raise','Russian Twist','Dead Bug','Mountain Climber'],
  fullbody:['Burpee','Kettlebell Swing','Clean and Press',"Farmer's Walk",'Box Jump','Battle Ropes','Sled Push'],
};
const MUSCLE_OF={};
for(const [muscle,titles] of Object.entries(MUSCLE_GROUPS))
  for(const title of titles) MUSCLE_OF[title]=muscle;
export const muscleOf=title=>MUSCLE_OF[title]||null;

// Equipment: read from the title where Hevy states it, curated
// overrides where it does not.
const EQUIPMENT_OVERRIDES={
  'Cable Fly Crossovers':'cable','Butterfly (Pec Deck)':'machine','Push Up':'bodyweight',
  'Dip':'bodyweight','Face Pull':'cable','Triceps Pushdown':'cable','Triceps Dip':'bodyweight',
  'Front Squat':'barbell','Goblet Squat':'dumbbell','Glute Bridge':'bodyweight',
  'Bulgarian Split Squat':'bodyweight','Walking Lunge':'bodyweight','Dumbbell Step Up':'dumbbell',
  'Standing Calf Raise':'bodyweight','Seated Calf Raise':'machine','Back Extension':'bodyweight',
  'Dumbbell Row':'dumbbell','Seated Cable Row - V Grip':'cable','Pull Up':'bodyweight',
  'Chin Up':'bodyweight','Renegade Row':'dumbbell','T Bar Row':'barbell','Cable Curl':'cable','Concentration Curl':'dumbbell',
  'Plank':'bodyweight','Crunch':'bodyweight','Cable Crunch':'cable','Hanging Leg Raise':'bodyweight',
  'Russian Twist':'bodyweight','Dead Bug':'bodyweight','Mountain Climber':'bodyweight',
  'Burpee':'bodyweight','Kettlebell Swing':'kettlebell','Clean and Press':'barbell',
  "Farmer's Walk":'dumbbell','Box Jump':'bodyweight','Battle Ropes':'other','Sled Push':'other',
  'Chest Dip':'bodyweight','Smith Machine Squat':'machine','Smith Machine Bench Press':'machine',
  'Sumo Deadlift':'barbell','Trap Bar Deadlift':'barbell','Nordic Hamstring Curl':'bodyweight',
  'Sissy Squat':'bodyweight','Wrist Curl':'dumbbell','Hip Thrust':'bodyweight',
  'Glute Kickback on Floor':'bodyweight','Lunge':'bodyweight','Curtsy Lunge':'bodyweight',
  'Lateral Lunge':'bodyweight','Frog Pump':'bodyweight','Clamshell':'bodyweight',
};
export function equipmentOf(title){
  if(!title) return null;
  if(EQUIPMENT_OVERRIDES[title]) return EQUIPMENT_OVERRIDES[title];
  const m=String(title).match(/\(([^()]*)\)\s*$/);
  if(m){
    const eq=normalize(m[1]);
    if(['dumbbell','barbell','machine','cable','bodyweight','kettlebell'].includes(eq)) return eq;
  }
  const first=normalize(title).split(' ')[0];
  if(['dumbbell','barbell','cable','kettlebell'].includes(first)) return first;
  return 'other';
}

// Confident one-to-one swaps for bulk adaptation: same muscle, same
// movement pattern where one exists, dumbbell or bodyweight target.
// Anything not listed here is left alone by bulk mode and reported,
// never silently replaced with a guess.
export const SWAP_MAP={
  'Bench Press (Barbell)':'Bench Press (Dumbbell)',
  'Incline Bench Press (Barbell)':'Incline Bench Press (Dumbbell)',
  'Decline Bench Press (Barbell)':'Decline Bench Press (Dumbbell)',
  'Chest Press (Machine)':'Bench Press (Dumbbell)',
  'Smith Machine Bench Press':'Bench Press (Dumbbell)',
  'Chest Fly (Machine)':'Chest Fly (Dumbbell)',
  'Butterfly (Pec Deck)':'Chest Fly (Dumbbell)',
  'Cable Fly Crossovers':'Chest Fly (Dumbbell)',
  'Overhead Press (Barbell)':'Shoulder Press (Dumbbell)',
  'Shoulder Press (Machine)':'Shoulder Press (Dumbbell)',
  'Lateral Raise (Cable)':'Lateral Raise (Dumbbell)',
  'Lateral Raise (Machine)':'Lateral Raise (Dumbbell)',
  'Reverse Fly (Machine)':'Reverse Fly (Dumbbell)',
  'Face Pull':'Reverse Fly (Dumbbell)',
  'Upright Row (Barbell)':'Upright Row (Dumbbell)',
  'Triceps Pushdown':'Triceps Extension (Dumbbell)',
  'Triceps Extension (Cable)':'Triceps Extension (Dumbbell)',
  'Skullcrusher (Barbell)':'Skullcrusher (Dumbbell)',
  'Bicep Curl (Barbell)':'Bicep Curl (Dumbbell)',
  'Cable Curl':'Bicep Curl (Dumbbell)',
  'Preacher Curl (Barbell)':'Concentration Curl',
  'Bent Over Row (Barbell)':'Bent Over Row (Dumbbell)',
  'Seated Cable Row - V Grip':'Dumbbell Row',
  'Chest Supported Row (Machine)':'Bent Over Row (Dumbbell)',
  'T Bar Row':'Bent Over Row (Dumbbell)',
  'Lat Pulldown (Cable)':'Dumbbell Row',
  'Lat Pulldown (Machine)':'Dumbbell Row',
  'Straight Arm Pulldown (Cable)':'Pullover (Dumbbell)',
  'Squat (Barbell)':'Goblet Squat',
  'Front Squat':'Goblet Squat',
  'Leg Press (Machine)':'Goblet Squat',
  'Hack Squat (Machine)':'Goblet Squat',
  'Smith Machine Squat':'Goblet Squat',
  'Leg Extension (Machine)':'Bulgarian Split Squat',
  'Trap Bar Deadlift':'Goblet Squat',
  'Deadlift (Barbell)':'Deadlift (Dumbbell)',
  'Romanian Deadlift (Barbell)':'Romanian Deadlift (Dumbbell)',
  'Good Morning (Barbell)':'Romanian Deadlift (Dumbbell)',
  'Lying Leg Curl (Machine)':'Lying Leg Curl (Dumbbell)',
  'Seated Leg Curl (Machine)':'Lying Leg Curl (Dumbbell)',
  'Hip Thrust (Barbell)':'Hip Thrust (Dumbbell)',
  'Hip Thrust (Machine)':'Hip Thrust (Dumbbell)',
  'Glute Kickback (Machine)':'Glute Kickback on Floor',
  'Glute Kickback (Cable)':'Glute Kickback on Floor',
  'Hip Abduction (Machine)':'Hip Abduction (Dumbbell)',
  'Sumo Deadlift':'Sumo Squat (Dumbbell)',
  'Seated Calf Raise':'Standing Calf Raise (Dumbbell)',
  'Cable Crunch':'Crunch',
};

const EQUIPMENT_RANK={dumbbell:0,bodyweight:1,barbell:2,cable:3,machine:4,kettlebell:5,other:6};
const baseName=title=>normalize(String(title).replace(/\(.*?\)/g,' '));

// Same-muscle alternatives for one exercise, dumbbell and bodyweight
// first, the curated swap target and same-movement variants ahead of
// the rest. Returns [{title, muscle, equipment}].
export function alternativesFor(title,limit=6){
  const muscle=muscleOf(title);
  if(!muscle) return [];
  const base=baseName(title);
  return ALIAS_TITLES
    .filter(t=>t!==title&&muscleOf(t)===muscle)
    .map(t=>({title:t,muscle,equipment:equipmentOf(t),
      score:(SWAP_MAP[title]===t?-2:0)+(baseName(t)===base?-1:0)}))
    .sort((a,b)=>a.score-b.score
      ||EQUIPMENT_RANK[a.equipment]-EQUIPMENT_RANK[b.equipment]
      ||a.title.localeCompare(b.title))
    .slice(0,limit)
    .map(({title:t,muscle:m,equipment})=>({title:t,muscle:m,equipment}));
}

// Unknown exercise names: infer the likely muscle from keywords in
// English or Spanish so the user gets same-muscle suggestions instead
// of a dead end. Order matters: specific muscles before generic words.
const MUSCLE_KEYWORDS=[
  ['glutes',/\b(gluteo|gluteos|glute|glutes|hip thrust|puente|patada|abduccion|abductor|abductores|frog|clamshell|almeja)\b/],
  ['hamstrings',/\b(femoral|femorales|hamstring|hamstrings|isquiotibial|isquios|nordico|nordic)\b/],
  ['adductors',/\b(aductor|aductores|adductor|aduccion)\b/],
  ['calves',/\b(pantorrilla|pantorrillas|gemelo|gemelos|calf|calves|talon|talones|soleo)\b/],
  ['triceps',/\b(triceps|tricep)\b/],
  ['biceps',/\b(biceps|bicep)\b/],
  ['forearms',/\b(antebrazo|antebrazos|forearm|muneca)\b/],
  ['chest',/\b(pecho|chest|pectoral|pectorales|aperturas)\b/],
  ['back',/\b(espalda|back|dorsal|dorsales|lat|lats|remo|jalon|dominadas)\b/],
  ['shoulders',/\b(hombro|hombros|shoulder|shoulders|deltoide|deltoides|delts|trapecio|laterales)\b/],
  ['quads',/\b(cuadriceps|quad|quads|sentadilla|prensa|zancada|zancadas|desplante|desplantes)\b/],
  ['core',/\b(abdominal|abdominales|abdomen|core|abs|plancha|crunch)\b/],
];
export function inferMuscle(rawName){
  const q=normalize(rawName);
  if(!q) return null;
  for(const [muscle,re] of MUSCLE_KEYWORDS) if(re.test(q)) return muscle;
  return null;
}
export function suggestionsForUnknown(rawName,limit=6){
  const muscle=inferMuscle(rawName);
  if(!muscle) return {muscle:null,suggestions:[]};
  const suggestions=ALIAS_TITLES
    .filter(t=>muscleOf(t)===muscle)
    .map(t=>({title:t,muscle,equipment:equipmentOf(t)}))
    .sort((a,b)=>EQUIPMENT_RANK[a.equipment]-EQUIPMENT_RANK[b.equipment]
      ||a.title.localeCompare(b.title))
    .slice(0,limit);
  return {muscle,suggestions};
}

// Apply a swap to a preview row. The weight never travels across
// equipment: typed and pasted loads are cleared and the caller
// re-runs history/family/beginner guidance for the new exercise.
export function applySwapToRow(row,newTitle){
  return {...row,title:newTitle,confidence:1,templateId:null,
    weightKg:null,dirty:false,pastedWeightKg:null,reason:'',
    swappedFrom:row.swappedFrom||row.title||row.raw};
}

const needsSwap=(equipment,mode)=>
  mode==='dumbbells' ? !['dumbbell','bodyweight'].includes(equipment)
  : mode==='nomachines' ? ['machine','cable'].includes(equipment)
  : false;

// Bulk-adapt a routine to the user's gym. Only confident curated
// swaps are applied; rows without one are reported as unswapped so
// the UI can say so instead of pretending the routine fits.
export function bulkSwapRows(rows,mode){
  const changes=[],unswapped=[];
  const next=rows.map((row,i)=>{
    if(!row.title||!needsSwap(equipmentOf(row.title),mode)) return row;
    const target=SWAP_MAP[row.title];
    if(target&&!needsSwap(equipmentOf(target),mode)){
      changes.push({index:i,from:row.title,to:target});
      return applySwapToRow(row,target);
    }
    unswapped.push(row.title);
    return row;
  });
  return {rows:next,changes,unswapped};
}
