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
  'remo': ['Bent Over Row (Barbell)','Seated Cable Row - V Grip','Dumbbell Row'],
  'row': ['Bent Over Row (Barbell)','Seated Cable Row - V Grip','Dumbbell Row'],
  'jalon': ['Lat Pulldown (Cable)','Straight Arm Pulldown (Cable)','Face Pull'],
  'curl': ['Bicep Curl (Dumbbell)','Bicep Curl (Barbell)','Hammer Curl (Dumbbell)'],
  'extension': ['Leg Extension (Machine)','Triceps Extension (Cable)','Back Extension'],
  'press': ['Bench Press (Barbell)','Overhead Press (Barbell)','Leg Press (Machine)'],
  'sentadilla': ['Squat (Barbell)','Goblet Squat','Front Squat'],
};

// Aliases that are the closest Hevy equivalent, not the same movement.
// Rows keep their own line and are labelled as closest-match in the
// preview, never silently merged with a similar exercise from another
// line. ("Vuelta al mundo" IS here: Alejita's standing shoulder move
// is not Hevy's "Around The World", a chest bench movement —
// verified from Michel's Hevy screenshots 31 Dec 2026. It lands on
// Lateral Raise labelled as closest match.)
const CLOSEST_ALIASES=new Set(['lateral to front raises',
  'elevaciones laterales a frontales','vuelta al mundo',
  'vuelta al mundo con mancuerna','vuelta al mundo con mancuernas']);
// OCR can mangle a letter or add words around the name, so the
// closest-match label must survive fuzzy reads, not only exact text.
export function closestFromName(name){
  const q=normalize(name); if(!q) return null;
  // Label shows the exercise name only, never list numbering leaked
  // from the source text ("4 Vuelta al mundo" -> "Vuelta al mundo").
  const clean=String(name).replace(/^\s*\d+\s*[.)\-–—:]?\s+/,'').trim();
  for(const a of CLOSEST_ALIASES){
    if(q===a||(' '+q+' ').includes(' '+a+' ')) return clean;
  }
  for(const a of CLOSEST_ALIASES){
    if(Math.abs(q.length-a.length)<=2){
      let d=0; const n=Math.min(q.length,a.length);
      for(let i=0;i<n;i++) if(q[i]!==a[i]) d++;
      if(d+Math.abs(q.length-a.length)<=2) return clean;
    }
  }
  return null;
}
const isClosest=name=>!!closestFromName(name);

// Compound line: "Elevaciones frontales y laterales 3x10" is TWO
// exercises sharing sets/reps. Split on y/and/+ when every part
// matches an exercise confidently (expanding a shared head word:
// "elevaciones frontales" + "laterales" -> "elevaciones laterales").
// An exact whole-name alias ("clean and press") never splits.
export function splitCompound(name){
  const q=normalize(name);
  if(INDEX.some(e=>e.candidates.includes(q))) return null;
  const parts=String(name).split(/\s+(?:y|e|and)\s+|\s*\+\s*/i).map(x=>x.trim()).filter(Boolean);
  if(parts.length<2||parts.length>3) return null;
  const head=parts[0].split(/\s+/)[0];
  const out=[];
  for(const part of parts){
    let m=matchExercise(part),label=part;
    if(m.confidence<0.86&&head&&normalize(part).split(' ').length<=2){
      const expanded=head+' '+part,em=matchExercise(expanded);
      if(em.confidence>m.confidence){m=em;label=expanded;}
    }
    if(!m.title||m.confidence<0.86) return null;
    out.push({name:label,match:m});
  }
  return out;
}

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
  /(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*(?:x|×)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*(?:series|sets?|rondas?)\s*(?:de|of|x|×)?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,3})\s*(?:reps?|repeticiones)\s*(?:x|×|por)\s*(\d{1,3})\s*(?:series|sets?)?/i,
];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const LB_PER_KG=2.20462;
// Weight written in the pasted text: "4x8 @ 80kg", "con 60 kg", "185 lb".
const WEIGHT_RE=/(?:@|con|with)?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*(kg|kilos?|lbs?|pounds?)\b/i;
export function extractPastedWeight(line){
  const m=String(line).match(WEIGHT_RE);
  if(!m) return {weightKg:null,rest:String(line)};
  const value=parseFloat(m[1].replace(',','.'));
  if(!Number.isFinite(value)||value<=0) return {weightKg:null,rest:String(line)};
  const isLb=/^(lb|lbs|pound)/i.test(m[2]);
  const weightKg=Math.round((isLb?value/LB_PER_KG:value)*100)/100;
  if(weightKg>1000) return {weightKg:null,rest:String(line)};
  return {weightKg,rest:String(line).replace(m[0],' ')};
}
const SPANISH_WORDS=/\b(sentadilla|press de|peso muerto|remo con|jalon|dominadas|flexiones|series de|con barra|con mancuernas|piernas|cuadriceps|gemelos|biceps|triceps|hombros|pecho|espalda|rutina|dia de|al fallo|biserie|superserie|elevaciones|aperturas|fondos|zancadas)\b/;
export function looksSpanish(text=''){return SPANISH_WORDS.test(normalize(text));}

export function parseRoutine(text=''){
  const rows=[];
  const rawLines = String(text).slice(0,20000).split(/\n|;/).slice(0,200);
  const lines=[];
  for(const l of rawLines){
    const t=l.trim();
    // Caption format: exercise name on one line, "3 series x 10-12 reps"
    // on the next. Join a sets-only line onto the previous line.
    if(lines.length && /^(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s*(series|sets?)\b/i.test(t)
       && !/[a-záéíóúñ]{4,}\s+(con|en|de)\b/i.test(t.replace(/series|sets?|reps?|repeticiones/gi,'')))
      lines[lines.length-1]+=' '+t;
    else lines.push(l);
  }
  let pendingSuperset=0, supersetGroup=0;
  for(const rawLine of lines){
    let line=rawLine.replace(/https?:\/\/\S+/g,'').replace(/#\w+/g,'').trim();
    if(!line) continue;
    // A standalone "Superset:" / "Biserie" header groups the next two rows.
    if(/^(super\s?set|biserie|superserie)\b[:\s-]*$/i.test(line)){pendingSuperset=2;supersetGroup++;continue;}
    let superset=null;
    const label=line.match(/^([A-Za-z])([12])\s*[.)\-:]/);
    if(label){superset=label[1].toUpperCase();line=line.slice(label[0].length).trim();}
    else if(/\b(super\s?set|biserie|superserie)\b/i.test(line)){
      superset='S'+(++supersetGroup);pendingSuperset=1; // this row + the next
      line=line.replace(/\b(super\s?set|biserie|superserie)\b[:\s-]*/i,' ').trim();
    } else if(pendingSuperset>0){superset='S'+supersetGroup;pendingSuperset--;}
    line=line.replace(/^\s*(?:\d+[.)]|[-*\u2022\u{1F525}\u{1F4AA}\u{1F3CB}\uFE0F\u2705\u{1F449}\u27A1\uFE0F\u2728\u{1F525}\u{1F351}\u{1F4AA}]+)\s*/u,'').trim();
    const notes=[];
    line=line.replace(/\(([^()]{2,120})\)/g,(m,inner)=>{notes.push(inner.trim());return ' ';}).replace(/\s+/g,' ').trim();
    const perSide=/\b(por lado|por pierna|cada pierna|cada lado|each leg|each side|per side|per leg)\b/i.test(line);
    if(perSide) notes.push('per side');
    if(!line) continue;
    const {weightKg:pastedWeightKg,rest}=extractPastedWeight(line);
    line=rest;
    let sets=null,reps=null,repMax=null,matched=null,structure=null;
    const amrap=line.match(/(\d{1,3})\s*(?:x|\u00d7|series?|sets?)\s*(?:de\s*)?(amrap|al fallo|to failure|max(?:imum)? reps?)/i)
      || line.match(/(amrap|al fallo|to failure)/i);
    const timed=line.match(/(\d{1,3})\s*(?:x|\u00d7)\s*(\d{1,3})\s*(s|seg|segs|segundos|seconds?)\b/i);
    const pyramid=line.match(/(\d{1,3})\s*[,\-]\s*(\d{1,3})\s*[,\-]\s*(\d{1,3})(?:\s*[,\-]\s*(\d{1,3}))?(?:\s*[,\-]\s*(\d{1,3}))?/);
    if(amrap&&amrap[2]){matched=amrap;sets=+amrap[1];reps=10;structure={type:'amrap'};}
    else if(timed){matched=timed;sets=+timed[1];reps=1;structure={type:'timed',seconds:+timed[2]};}
    else if(pyramid){matched=pyramid;const seq=pyramid.slice(1).filter(Boolean).map(Number);
      sets=seq.length;reps=seq[0];structure={type:'pyramid',reps:seq};}
    else{
      for(let i=0;i<SETS_REPS.length;i++){
        const m=line.match(SETS_REPS[i]);
        if(m){ matched=m;
          if(i===2){reps=+m[1];sets=+m[2];}
          else{sets=+m[1];reps=+m[2];repMax=m[3]?+m[3]:null;}
          break;
        }
      }
      if(amrap){structure={type:'amrap'};line=line.replace(amrap[0],' ');}
    }
    let name=line;
    if(matched) name=line.replace(matched[0],' ');
    name=stripPerSide(name)
      .replace(/\b(reps?|repeticiones|series|sets?|rondas?|al fallo|to failure|descanso.*|rest.*)$/gi,'')
      .replace(/[-\u2013\u2014:|,]+$/,'').replace(/^[-\u2013\u2014:|,]+/,'').trim();
    if(!name||name.length<3) continue;
    if(/^(realiza|haz|hacer|reps?\b|repeticiones de|repeticiones de|guarda|sigueme|descanso|segundos de sosten)/i.test(normalize(name))) continue;
    const match=matchExercise(name);
    if(!matched && !structure && match.confidence<0.9) continue;
    const compound=splitCompound(name);
    if(/^(dia|day|rutina|routine|entrenamiento|workout|pierna|leg day|push|pull|upper|lower|full body|torso)\b/i.test(normalize(name)) && !matched) continue;
    sets=clamp(sets||3,1,10); reps=clamp(reps||10,1,100);
    repMax = repMax && repMax>reps ? clamp(repMax,reps+1,100) : null;
    // Distinct lines are never deduped, even when two map to the same
    // Hevy title (vuelta al mundo and lateral raise both land on
    // Lateral Raise): each keeps its own row.
    const entries=compound||[{name,match}];
    for(const entry of entries){
      rows.push({raw:entry.name,title:entry.match.title,confidence:entry.match.confidence,
        alternatives:entry.match.alternatives,sets,reps,repMax,weightKg:null,reason:'',dirty:false,
        pastedWeightKg,structure,superset,note:notes.join('; ')||null,perSide,
        closestFrom:closestFromName(entry.name)});
      if(rows.length>=30) break;
    }
    if(rows.length>=30) break;
  }
  return rows;
}

export const SAMPLE_ROUTINE_ES=`Día de glúteo 🍑
1. Hip thrust 4x10-12
2. Peso muerto rumano unilateral 4x12 por lado
3. Step up con mancuernas 3x12 por lado
4. Patada diagonal en polea 3x15 por lado
5. Abducción lateral en polea 2x15 por lado
#gluteo #gym`;
export const SAMPLE_ROUTINE_EN=`Push day
1. Bench press 4x8
2. Incline dumbbell press 3x10
3. Cable fly 3x12
4. Lateral raise 4x15
5. Triceps pushdown 3x15`;
export const SAMPLE_ROUTINE = SAMPLE_ROUTINE_ES;
