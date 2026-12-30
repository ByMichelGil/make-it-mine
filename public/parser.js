import { EXERCISE_ALIASES } from './aliases.js';

export function normalize(s=''){
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}

// Precompute normalized aliases once at module load; matching never
// re-normalizes the dictionary per line (a long pasted text or share
// link must not freeze a phone).
const INDEX = EXERCISE_ALIASES.map(([title, aliases]) => {
  const seen = new Set();
  const candidates = [];
  for (const cand of [title.replace(/\(.*?\)/g,''), ...aliases]) {
    const c = normalize(cand);
    if (c && !seen.has(c)) { seen.add(c); candidates.push(c); }
  }
  return { title, candidates };
});
export const ALIAS_TITLES = INDEX.map(e => e.title);

// One-word names that could mean several exercises. These never match
// confidently: the user picks from alternatives instead of us silently
// saving the wrong exercise.
const GENERIC = {
  'remo': ['Bent Over Row (Barbell)','Seated Cable Row - V Grip','Single Arm Row (Dumbbell)'],
  'row': ['Bent Over Row (Barbell)','Seated Cable Row - V Grip','Single Arm Row (Dumbbell)'],
  'jalon': ['Lat Pulldown (Cable)','Straight Arm Pulldown (Cable)','Face Pull'],
  'curl': ['Bicep Curl (Dumbbell)','Bicep Curl (Barbell)','Hammer Curl (Dumbbell)'],
  'extension': ['Leg Extension (Machine)','Triceps Extension (Cable)','Back Extension'],
  'press': ['Bench Press (Barbell)','Overhead Press (Barbell)','Leg Press (Machine)'],
  'sentadilla': ['Squat (Barbell)','Goblet Squat','Front Squat'],
};

const PER_SIDE = /\b(each leg|each side|per side|per leg|por lado|por pierna|cada pierna|cada lado)\b/gi;
export const stripPerSide = s => String(s).replace(PER_SIDE,' ').replace(/\s+/g,' ').trim();

function lev(a,b){
  const m=a.length,n=b.length; if(!m)return n; if(!n)return m;
  if (Math.abs(m-n) > Math.max(m,n)*0.45) return Math.max(m,n);
  let prev=Array.from({length:n+1},(_,j)=>j), cur=new Array(n+1);
  for(let i=1;i<=m;i++){
    cur[0]=i;
    for(let j=1;j<=n;j++)
      cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    [prev,cur]=[cur,prev];
  }
  return prev[n];
}

export function matchExercise(raw){
  const q = normalize(stripPerSide(raw));
  if(!q) return {title:null,confidence:0,alternatives:[]};
  if (GENERIC[q]) {
    const alternatives = GENERIC[q].filter(t => ALIAS_TITLES.includes(t));
    return {title:alternatives[0]||null, confidence:0.5, alternatives};
  }
  const scored = [];
  for (const {title, candidates} of INDEX) {
    let best = 0;
    for (const c of candidates) {
      if (q === c) { best = 1; break; }
      // Longest alias wins: a longer candidate contained in the query
      // beats a shorter generic one ("sentadilla bulgara" over "sentadilla").
      if ((' '+q+' ').includes(' '+c+' '))
        best = Math.max(best, 0.86 + 0.13*(c.length/q.length));
      else if (q.length >= 4 && (' '+c+' ').includes(' '+q+' '))
        best = Math.max(best, 0.7 + 0.15*(q.length/c.length));
    }
    if (best < 0.86) {
      const qt = new Set(q.split(' '));
      for (const c of candidates) {
        const ct = new Set(c.split(' '));
        const inter = [...qt].filter(t => ct.has(t)).length;
        const jac = inter/Math.max(1, new Set([...qt,...ct]).size);
        const sim = 1 - lev(q,c)/Math.max(q.length,c.length);
        best = Math.max(best, jac*0.85, sim*0.8);
      }
    }
    scored.push({title, score:best});
  }
  scored.sort((a,b)=>b.score-a.score);
  const top = scored[0];
  return {title: top.score>=0.45 ? top.title : null, confidence: top.score,
    alternatives: scored.slice(0,3).map(s=>s.title)};
}

const SETS_REPS=[
  /(\d{1,3})\s*(?:x|×)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,3})\s*(?:series|sets?|rondas?)\s*(?:de|of|x|×)?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,3})\s*(?:reps?|repeticiones)\s*(?:x|×|por)\s*(\d{1,3})\s*(?:series|sets?)?/i,
];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));

export function parseRoutine(text=''){
  const rows=[];
  const lines = String(text).slice(0,20000).split(/\n|;/).slice(0,200);
  for(const rawLine of lines){
    let line=rawLine.replace(/https?:\/\/\S+/g,'').replace(/#\w+/g,'')
      .replace(/^\s*(?:\d+[.)]|[-*•🔥💪🏋️✅👉➡️]+)\s*/u,'').trim();
    if(!line) continue;
    let sets=null,reps=null,repMax=null,matched=null;
    for(let i=0;i<SETS_REPS.length;i++){
      const m=line.match(SETS_REPS[i]);
      if(m){ matched=m;
        if(i===2){reps=+m[1];sets=+m[2];}
        else{sets=+m[1];reps=+m[2];repMax=m[3]?+m[3]:null;}
        break;
      }
    }
    let name=line;
    if(matched) name=line.replace(matched[0],' ');
    name=stripPerSide(name)
      .replace(/\b(reps?|repeticiones|series|sets?|rondas?|al fallo|to failure|descanso.*|rest.*)$/gi,'')
      .replace(/[-–—:|,]+$/,'').replace(/^[-–—:|,]+/,'').trim();
    if(!name||name.length<3) continue;
    const match=matchExercise(name);
    if(!matched && match.confidence<0.9) continue;
    if(/^(dia|day|rutina|routine|entrenamiento|workout|pierna|leg day|push|pull|upper|lower|full body|torso)\b/i.test(normalize(name)) && !matched) continue;
    sets=clamp(sets||3,1,10); reps=clamp(reps||10,1,100);
    repMax = repMax && repMax>reps ? clamp(repMax,reps+1,100) : null;
    rows.push({raw:name,title:match.title,confidence:match.confidence,
      alternatives:match.alternatives,sets,reps,repMax,weightKg:null,reason:'',dirty:false});
    if(rows.length>=30) break;
  }
  return rows;
}

export const SAMPLE_ROUTINE_ES=`Leg day 🔥
1. Sentadilla con barra 4x8
2. Prensa de piernas 3x12
3. Peso muerto rumano 3 series de 10
4. Extensión de cuádriceps 3x15
5. Curl femoral acostado 3x12
6. Elevación de gemelos 4x15
#legday #gym`;
export const SAMPLE_ROUTINE_EN=`Push day
1. Bench press 4x8
2. Incline dumbbell press 3x10
3. Cable fly 3x12
4. Lateral raise 4x15
5. Triceps pushdown 3x15`;
export const SAMPLE_ROUTINE = SAMPLE_ROUTINE_ES;
