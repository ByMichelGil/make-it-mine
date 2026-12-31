import { EXERCISE_ALIASES } from './aliases.js';

export function normalize(s=''){
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}

// Light plural stemming for matching only ("squats"->"squat",
// "calf raises"->"calf raise", "calves"->"calf", "chin ups"->"chin up").
// Applied to BOTH the query and every alias, so Spanish plurals
// ("dominadas"/"dominada", "elevaciones") also collapse consistently.
function stemToken(t){
  if(t.length>4&&t.endsWith('ies'))return t.slice(0,-3)+'y';
  if(t.length>4&&t.endsWith('ves'))return t.slice(0,-3)+'f';
  if(t.length>5&&/(?:sses|xes|zes|ches|shes)$/.test(t))return t.slice(0,-2);
  if(t.length>3&&t.endsWith('s')&&!/(?:ss|us)$/.test(t))return t.slice(0,-1);
  return t;
}
const stemPhrase=s=>normalize(s).split(' ').filter(Boolean).map(stemToken).join(' ');

// Precompute normalized aliases once at module load; matching never
// re-normalizes the dictionary per line (a long pasted text or share
// link must not freeze a phone).
const INDEX = EXERCISE_ALIASES.map(([title, aliases]) => {
  const seen = new Set();
  const candidates = [];
  for (const cand of [title.replace(/\(.*?\)/g,''), ...aliases]) {
    const c = stemPhrase(cand);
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
  const q=stemPhrase(name);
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

const PER_SIDE_SRC='(?:each leg|each side|each arm|per side|per leg|per arm|por lado|por pierna|por brazo|por cada pierna|por cada lado|cada pierna|cada lado|cada brazo)';
// "a un brazo" / "a una mano" mark per-side but are part of exercise
// names ("remo a un brazo" is an alias): detect them, never strip them.
const PER_SIDE = new RegExp('\\b'+PER_SIDE_SRC+'\\b|\\bc\\s*\\/\\s*(?:pierna|lado|brazo)\\b|\\/\\s*(?:leg|side|arm)\\b','gi');
const PER_SIDE_TEST = new RegExp('\\b'+PER_SIDE_SRC+'\\b|\\b(?:a una mano|a un brazo|con una mano|con un brazo)\\b|\\bc\\s*\\/\\s*(?:pierna|lado|brazo)\\b|\\/\\s*(?:leg|side|arm)\\b','i');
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

// Extra words around a contained alias that do NOT change the movement:
// filler, equipment (checked for contradictions below), grip width,
// "de pie", alternating. Anything else ("Zercher squat", "Copenhagen
// plank", "plancha lateral", "sentadilla española") is an unknown
// modifier: the known head word must not inherit full confidence, or
// a different exercise gets saved silently with no closest-match label.
const BENIGN_EXTRA=new Set(['con','en','de','a','la','el','los','las','para','por','y','e',
  'with','on','in','the','of','at','and','barra','mancuerna','polea','maquina','cable',
  'dumbbell','barbell','machine','agarre','grip','ancho','wide','libre','free','banco',
  'pie','alterno','alternado','alterna','alternating']);
const EQUIP_OF={dumbbell:'dumbbell',mancuerna:'dumbbell',barbell:'barbell',barra:'barbell',
  cable:'cable',polea:'cable',machine:'machine',maquina:'machine'};

export function matchExercise(raw){
  const q = stemPhrase(stripPerSide(raw));
  if(!q) return {title:null,confidence:0,alternatives:[],closestFrom:null};
  if (GENERIC[q]) {
    const alternatives = GENERIC[q].filter(t => ALIAS_TITLES.includes(t));
    return {title:alternatives[0]||null, confidence:0.5, alternatives, closestFrom:null};
  }
  const scored = [];
  for (const {title, candidates} of INDEX) {
    let best = 0, bestCand = null, exact = false;
    for (const c of candidates) {
      if (q === c) { best = 1; bestCand = c; exact = true; break; }
      // Longest alias wins: a longer candidate contained in the query
      // beats a shorter generic one ("sentadilla bulgara" over "sentadilla").
      if ((' '+q+' ').includes(' '+c+' ')){
        const s = 0.86 + 0.13*(c.length/q.length);
        if (s > best) { best = s; bestCand = c; }
      } else if (q.length >= 4 && (' '+c+' ').includes(' '+q+' ')) {
        const s = 0.7 + 0.15*(q.length/c.length);
        if (s > best) { best = s; bestCand = c; }
      }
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
    // Unknown-modifier cap, applied BEFORE ranking so a capped title
    // cannot outrank the real variant ("bench press dumbbell" must
    // land on the dumbbell title, not capped barbell).
    let capped = false;
    if (best >= 0.86 && !exact && bestCand &&
        (' '+q+' ').includes(' '+bestCand+' ')) {
      const rest = q.split(' ');
      for (const t of bestCand.split(' ')) {
        const i = rest.indexOf(t); if (i >= 0) rest.splice(i,1);
      }
      const unknown = rest.filter(t => !BENIGN_EXTRA.has(t) && !/^\d+$/.test(t) && t.length > 1);
      // Equipment that contradicts the title's equipment is a modifier
      // too ("bench press dumbbell" is not the barbell title).
      const titleEquip = normalize((title.match(/\(([^)]*)\)/)||[])[1]||'');
      if (titleEquip) for (const t of rest) {
        const eq = EQUIP_OF[t];
        if (eq && !titleEquip.includes(eq)) unknown.push(t);
      }
      if (unknown.length) { best = Math.min(best, 0.84); capped = true; }
    }
    scored.push({title, score:best, cand:bestCand, exact, capped});
  }
  scored.sort((a,b)=>b.score-a.score);
  const top = scored[0];
  const closestFrom = top.capped
    ? (String(raw).replace(/^\s*\d+\s*[.)\-–—:]?\s+/,'').trim() || null) : null;
  return {title: top.score>=0.45 ? top.title : null, confidence: top.score,
    alternatives: scored.slice(0,3).map(s=>s.title), closestFrom};
}

const SETS_REPS=[
  /(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*(?:x|×)\s*(\d{1,3})(?:\s*(?:[-–]|\bto\b|\ba\b)\s*(\d{1,3}))?/i,
  /(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*(?:series|sets?|rondas?|rounds?)\s*(?:de|of|x|×)?\s*(\d{1,3})(?:\s*(?:[-–]|\bto\b|\ba\b)\s*(\d{1,3}))?/i,
  /(\d{1,3})\s*(?:reps?|repeticiones)\s*(?:x|×|por)\s*(\d{1,3})\s*(?:series|sets?)?/i,
];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const LB_PER_KG=2.20462;
// Weight written in the pasted text: "4x8 @ 80kg", "con 60 kg", "185 lb".
// A range ("80-100 kg") resolves to its LOWER bound with a note, never
// silently to the maximum.
const WEIGHT_RANGE_RE=/(?:@|con|with)?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*[-–]\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*(kg|kgs|kilos?|lbs?|pounds?)(?![A-Za-zÀ-ÖØ-öø-ÿ])/i;
const WEIGHT_RE=/(?:@|con|with)?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*(kg|kgs|kilos?|lbs?|pounds?)(?![A-Za-zÀ-ÖØ-öø-ÿ])/i;
export function extractPastedWeight(line){
  const str=String(line);
  const rm=str.match(WEIGHT_RANGE_RE);
  if(rm){
    const lo=Math.min(parseFloat(rm[1].replace(',','.')),parseFloat(rm[2].replace(',','.')));
    const isLb=/^(lb|lbs|pound)/i.test(rm[3]);
    const weightKg=Math.round((isLb?lo/LB_PER_KG:lo)*100)/100;
    if(Number.isFinite(weightKg)&&weightKg>0&&weightKg<=1000)
      return {weightKg,rest:str.replace(rm[0],' '),note:'lower end of pasted weight range'};
  }
  const m=str.match(WEIGHT_RE);
  if(!m) return {weightKg:null,rest:str,note:null};
  const value=parseFloat(m[1].replace(',','.'));
  if(!Number.isFinite(value)||value<=0) return {weightKg:null,rest:str,note:null};
  const isLb=/^(lb|lbs|pound)/i.test(m[2]);
  const weightKg=Math.round((isLb?value/LB_PER_KG:value)*100)/100;
  if(weightKg>1000) return {weightKg:null,rest:str,note:null};
  return {weightKg,rest:str.replace(m[0],' '),note:null};
}
// Strong Spanish markers only. "biceps"/"triceps" are spelled the same
// in English ("Back and biceps", "Triceps pushdown") and must never
// flip an English routine to Spanish.
const SPANISH_WORDS=/\b(sentadilla|press de|peso muerto|remo con|jalon|dominada|dominadas|flexiones|series de|con barra|con mancuerna|con mancuernas|por lado|por pierna|cada pierna|cada lado|piernas|cuadriceps|gemelos|hombros|pecho|espalda|rutina|dia de|al fallo|biserie|superserie|elevaciones|aperturas|fondos|zancadas|patada|abduccion|aduccion|gluteo|gluteos|polea|empuje de cadera|descanso|rondas|repeticiones|entrenamiento|femoral|pantorrilla|lagartijas|desplantes|estocadas|encogimientos|hiperextensiones|abdominales|de gluteo)\b/;
export function looksSpanish(text=''){return SPANISH_WORDS.test(normalize(text));}

// --- Line-level cleanups shared by the pre-passes -------------------

// OCR reads 1 as l/I inside sets×reps tokens: "3xl2" -> "3x12".
function fixOcrSets(line){
  return String(line)
    .replace(/\b(\d{1,2})\s*([x×])\s*([0-9]*[lI|][0-9lI|]*)\b/g,
      (m,a,x,b)=>a+x+b.replace(/[lI|]/g,'1'))
    .replace(/\b([0-9]*[lI|][0-9lI|]*)\s*([x×])\s*(\d{1,3})\b/g,
      (m,a,x,b)=>a.replace(/[lI|]/g,'1')+x+b)
    .replace(/\b(series|sets?)\s+(de|of)\s+([0-9]*[lI|][0-9lI|]*)\b/gi,
      (m,u,c,b)=>u+' '+c+' '+b.replace(/[lI|]/g,'1'))
    .replace(/\b([0-9]*[lI|][0-9lI|]*)\s+(reps?|repeticiones)\b/gi,
      (m,a,u)=>a.replace(/[lI|]/g,'1')+' '+u);
}

// Numbers as words, only in prescription contexts so exercise names
// ("one arm row") are untouched: "cuatro series de ocho",
// "three sets of ten", "3 sets of twelve", "cuatro x ocho".
const NUM_WORDS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,
  eighteen:18,nineteen:19,twenty:20,thirty:30,
  un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,
  diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,
  dieciocho:18,diecinueve:19,veinte:20,treinta:30};
const numVal=t=>/^\d+$/.test(t)?+t:(NUM_WORDS[normalize(t)]??null);
const WORD='[A-Za-zÀ-ÖØ-öø-ÿ]+';
function convertNumberWords(line){
  return String(line)
    .replace(new RegExp('\\b('+WORD+'|\\d+)\\s+(series|sets?|rondas?|rounds?)\\s+(?:de|of)\\s+('+WORD+'|\\d+)\\b','gi'),
      (m,a,u,b)=>{const x=numVal(a),y=numVal(b);return x!=null&&y!=null?x+' '+u+' de '+y:m;})
    .replace(new RegExp('\\b('+WORD+'|\\d+)\\s*([x×])\\s*('+WORD+'|\\d+)\\b','gi'),
      (m,a,x,b)=>{const p=numVal(a),q=numVal(b);
        return p!=null&&q!=null&&(isNaN(+a)||isNaN(+b))?p+x+q:m;})
    .replace(new RegExp('\\b('+WORD+')\\s+(reps?|repeticiones|rondas?|rounds?)\\b','gi'),
      (m,a,u)=>{const x=numVal(a);return x!=null?x+' '+u:m;})
    // "tres series al fallo" / "three sets to failure": word + sets
    // with no rep count after it.
    .replace(new RegExp('\\b('+WORD+')\\s+(series|sets?)\\b','gi'),
      (m,a,u)=>{const x=numVal(a);return x!=null?x+' '+u:m;});
}

// CTA junk trailing a caption line ("Sígueme para más", "follow me…"):
// everything from the CTA onwards is not part of the exercise.
function stripCta(line){
  const m=String(line).match(/\b(s[ií]gueme|follow me|follow for more|guarda (?:este|esta|la rutina|el video|para)|save this|dale like|like and follow|suscr[ií]bete|subscribe|link in bio|enlace en (?:la )?bio|comenta|comment below|comparte|share this)\b/i);
  return m?String(line).slice(0,m.index).trim():String(line);
}

const RX_RE=/(?:\d+\s*(?:x|×)\s*\d+|\d+\s*(?:series|sets?|rondas?|rounds?)\b|\d+\s*(?:reps?|repeticiones|segundos|seconds?)\b|amrap|al fallo|\d+\s*[-,]\s*\d+\s*[-,]\s*\d+)/i;
const hasPrescription=s=>RX_RE.test(String(s));
function segmentConfidence(seg){
  const clean=String(seg)
    .replace(/\d+\s*(?:x|×)\s*\d+(?:\s*[-–]\s*\d+)?/gi,' ')
    .replace(/\d+\s*(?:series|sets?|rondas?|rounds?)(?:\s*(?:de|of))?\s*\d*/gi,' ')
    .replace(/\d+\s*(?:reps?|repeticiones|segundos|seconds?|seg|segs|s|min|mins|minutos|minutes|kg|lbs?)\b/gi,' ')
    .replace(/\d+\s*[-,]\s*\d+(?:\s*[-,]\s*\d+)*/g,' ')
    .replace(/[@:|,()\-–—]+/g,' ').trim();
  return clean?matchExercise(clean).confidence:0;
}
// Comma one-liner: "Sentadilla con barra 4x8, prensa de piernas 3x12, …"
// is four exercises. Decimal commas ("62,5 kg") and pyramid commas
// ("12,10,8,6") sit between digits and never split; commas inside
// parentheses never split; a following segment only starts a new row
// when it looks like an exercise (so ", tempo 3-1-1-0, rest 90s" and
// ", 10-12 kg" stay attached to their row).
function splitCommaLine(line){
  const str=String(line);
  const parts=[]; let depth=0, start=0;
  for(let i=0;i<str.length;i++){
    const ch=str[i];
    if(ch==='(')depth++;
    else if(ch===')')depth=Math.max(0,depth-1);
    else if(ch===','&&depth===0&&!(/\d/.test(str[i-1]||'')&&/\d/.test(str[i+1]||''))){
      parts.push(str.slice(start,i)); start=i+1;
    }
  }
  parts.push(str.slice(start));
  if(parts.length<2)return [str];
  // A comma flood must not turn into hundreds of full fuzzy matches
  // on a phone; rows are capped at 30 anyway.
  if(parts.length>40)parts.splice(39,parts.length-39,parts.slice(39).join(','));
  const out=[parts[0]];
  for(const seg of parts.slice(1)){
    const left=out[out.length-1];
    const segRx=hasPrescription(seg), leftRx=hasPrescription(left);
    const segConf=segmentConfidence(seg), leftConf=segmentConfidence(left);
    const split=(leftRx&&segRx&&segConf>=0.45)||(leftRx&&segConf>=0.86)||
      (!leftRx&&leftConf>=0.86&&(segConf>=0.86||(segRx&&segConf>=0.45)));
    if(split)out.push(seg); else out[out.length-1]=left+','+seg;
  }
  return out;
}

// Circuit header: "Circuito x4 rondas:", "Circuit: 4 rounds", "4 rondas:".
// Returns the round count (the sets for the rows that follow) and any
// exercise written on the same line after the colon.
function circuitHeader(line){
  let m=line.match(/^(?:circuito|circuit)\b[^:]*?(?:x|×)?\s*(\d{1,2})\s*(?:rondas|rounds|vueltas)?\s*(?::\s*(.*))?$/i);
  if(m)return {sets:clamp(+m[1],1,10),remainder:(m[2]||'').trim()};
  m=line.match(/^(\d{1,2})\s*(?:rondas|rounds|vueltas)\b\s*(?::\s*(.*))?$/i);
  if(m)return {sets:clamp(+m[1],1,10),remainder:(m[2]||'').trim()};
  m=line.match(/^(?:circuito|circuit)\s*:?\s*(.*)$/i);
  if(m)return {sets:3,remainder:(m[1]||'').trim()};
  return null;
}

const HEADER_RE=/^(dia|day|rutina|routine|entrenamiento|workout|pierna|leg day|push|pull|upper|lower|full body|torso|calentamiento|warm ?up|finisher|enfriamiento|cool ?down)\b/i;

export function parseRoutine(text=''){
  const rows=[];
  const rawLines = String(text).slice(0,20000).split(/\n|;/).slice(0,200);
  // PDF hyphen-wrapped name: "Press incli-" + "nado con mancuernas 3x10".
  const joined=[];
  for(const l of rawLines){
    const prev=joined[joined.length-1];
    if(prev!=null&&/[A-Za-zÀ-ÖØ-öø-ÿ]-$/.test(prev.trimEnd())&&/^[a-zà-öø-ÿ]/.test(l.trim()))
      joined[joined.length-1]=prev.trimEnd().slice(0,-1)+l.trim();
    else joined.push(l);
  }
  const prepped=joined.map(l=>convertNumberWords(fixOcrSets(l)));
  const captionJoined=[];
  for(const l of prepped){
    const t=l.trim();
    const prev=captionJoined[captionJoined.length-1];
    // Caption format: exercise name on one line, "3 series x 10-12 reps"
    // (or "12 reps" / "40 segundos") on the next. Join a
    // prescription-only line onto the previous line.
    if(prev!=null&&prev.trim()&&
       ((/^(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s*(series|sets?)\b/i.test(t)
         && !/[a-záéíóúñ]{4,}\s+(con|en|de)\b/i.test(t.replace(/series|sets?|reps?|repeticiones/gi,'')))
        ||(!hasPrescription(prev)&&!HEADER_RE.test(normalize(prev))&&
           /^(\d{1,3})\s*(reps?|repeticiones|segundos|seconds?|seg|segs)\b/i.test(t))))
      captionJoined[captionJoined.length-1]+=' '+t;
    else captionJoined.push(l);
  }
  const lines=captionJoined.flatMap(splitCommaLine).slice(0,300);
  let pendingSuperset=0, supersetGroup=0, circuitSets=null;
  for(const rawLine of lines){
    let line=String(rawLine)
      .replace(/https?:\/\/\S+/g,'').replace(/#[\wÀ-ÖØ-öø-ÿ]+/g,'')
      .replace(/@(?=[A-Za-z_])[\w.]+/g,' ')
      .replace(/[0-9]\uFE0F?\u20E3/g,'').replace(/\|/g,' ').trim();
    line=stripCta(line);
    if(!line){circuitSets=null;continue;}
    // Rest lines are instructions, never exercises.
    if(/^(descanso|rest)\b/i.test(line)&&
       (/^(descanso|rest)\s*[:\-]?\s*\d/i.test(line)||/\b(entre|between|min|seg|seconds?|segundos)\b/i.test(line)))
      continue;
    const circuit=circuitHeader(line);
    if(circuit){
      circuitSets=circuit.sets;
      if(!circuit.remainder)continue;
      line=circuit.remainder;
    }
    if(HEADER_RE.test(normalize(line))&&!hasPrescription(line))circuitSets=null;
    // A standalone "Superset:" / "Biserie" header groups the next two rows.
    if(/^(super\s?set|biserie|superserie)\b[:\s-]*$/i.test(line)){pendingSuperset=2;supersetGroup++;continue;}
    let superset=null, supersetKind=null, pendingBefore=0;
    const label=line.match(/^([A-Za-z])([12])\s*[.)\-:]/);
    if(label){superset=label[1].toUpperCase();supersetKind='label';line=line.slice(label[0].length).trim();}
    else if(/\b(super\s?set|biserie|superserie)\b/i.test(line)){
      superset='S'+(++supersetGroup);supersetKind='inline'; // this row + the next
      line=line.replace(/\b(super\s?set|biserie|superserie)\b[:\s-]*/i,' ').trim();
    } else if(pendingSuperset>0){
      superset='S'+supersetGroup;supersetKind='pending';pendingBefore=pendingSuperset;
    }
    line=line.replace(/^\s*(?:\d+\s*[.)]\s*|\d+\s*[-:]\s+|[-*\u2022\u{1F525}\u{1F4AA}\u{1F3CB}\uFE0F\u2705\u{1F449}\u27A1\uFE0F\u2728\u{1F351}]+)\s*/u,'').trim();
    const notes=[];
    // Parentheses: a weight inside them is still a weight
    // ("(80 kg)", "(10-12 kg)" -> lower bound + note); the rest of the
    // parenthetical stays a coaching note.
    let parenWeightKg=null;
    line=line.replace(/\(([^()]{2,120})\)/g,(m,inner)=>{
      const w=extractPastedWeight(inner);
      if(w.weightKg!=null&&parenWeightKg==null){
        parenWeightKg=w.weightKg;
        if(w.note)notes.push(w.note);
        const leftover=w.rest.replace(/[():,;\-–—]+/g,' ').replace(/\s+/g,' ').trim();
        if(leftover.length>2)notes.push(leftover);
      }else notes.push(inner.trim());
      return ' ';
    }).replace(/\s+/g,' ').trim();
    const perSide=PER_SIDE_TEST.test(line);
    if(perSide) notes.push('per side');
    line=stripPerSide(line);
    if(/\b(asistid[oa]s?|assisted)\b/i.test(line)){
      notes.push('assisted');
      line=line.replace(/\b(asistid[oa]s?|assisted)\b/gi,' ').replace(/\s+/g,' ').trim();
    }
    // Tempo / RPE / RIR / rest metadata is stripped (into notes) BEFORE
    // any structure detection, so "tempo 3-1-1-0" can never become a
    // pyramid and "rest 90s" can never become a timed set.
    line=line.replace(/\btempo\s*[:\-]?\s*\d+(?:\s*[-–]\s*\d+){1,3}/i,m=>{notes.push(m.trim());return ' ';});
    line=line.replace(/(?:@\s*)?\b(rpe|rir)\s*[:\-]?\s*\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?/i,
      m=>{notes.push(m.replace(/^@\s*/,'').trim().toUpperCase());return ' ';});
    line=line.replace(/\bdeja\s+(\d{1,2})\s*(?:reps?\s*)?en reserva\b/i,
      (m,n)=>{notes.push('RIR '+n);return ' ';});
    line=line.replace(/\b(?:rest|descanso)\s*[:\-]?\s*\d+\s*(?:s|seg|segs|segundos|seconds?|min|mins|minutos|minutes?)(?![A-Za-zÀ-ÖØ-öø-ÿ])[^,)]*/i,' ');
    line=line.replace(/\s+/g,' ').trim();
    if(!line) continue;
    const w=extractPastedWeight(line);
    const pastedWeightKg=w.weightKg!=null?w.weightKg:parenWeightKg;
    if(w.note)notes.push(w.note);
    line=w.rest.replace(/\s+/g,' ').trim();

    let sets=null,reps=null,repMax=null,matched=null,structure=null;
    const fallbackSets=circuitSets||3;
    // Drop set: "3x12+6+6" keeps its structure and a visible note.
    const drop=line.match(/(\d{1,3})\s*(?:x|×)\s*(\d{1,3})((?:\s*\+\s*\d{1,3})+)/);
    const amrapSets=line.match(/(\d{1,3})\s*(?:x|×|series?|sets?)\s*(?:de\s*)?(amrap|al fallo|to failure|max(?:imum)? reps?)/i);
    const amrapRev=line.match(/(amrap|al fallo|to failure|max(?:imum)? reps?)\s*(?:x|×)\s*(\d{1,3})/i);
    // Timed: the seconds/minutes unit must not be followed by ANY
    // letter, accented included — "3x8 Sígueme" is 8 reps, not 8
    // seconds (JS \b sits between "S" and "í").
    const timed=line.match(/(\d{1,3})\s*(?:x|×)\s*(\d{1,3})\s*(segundos|seconds|seg|segs|second|mins|minutes|minutos|min|minute|minuto|s)(?![A-Za-zÀ-ÖØ-öø-ÿ])/i);
    const distance=line.match(/(\d{1,3})\s*(?:x|×)\s*(\d{1,3})\s*(metros|meters|m)(?![A-Za-zÀ-ÖØ-öø-ÿ])/i);
    let explicit=null, explicitKind=-1;
    for(let i=0;i<SETS_REPS.length;i++){
      const m=line.match(SETS_REPS[i]);
      if(m){explicit=m;explicitKind=i;break;}
    }
    if(drop){
      matched=drop;sets=+drop[1];reps=+drop[2];
      const drops=drop[3].match(/\d+/g).map(Number);
      structure={type:'dropset',drops};
      notes.push('drop set +'+drops.join('+'));
    }else if(amrapSets){
      matched=amrapSets;sets=+amrapSets[1];reps=10;structure={type:'amrap'};
    }else if(amrapRev){
      matched=amrapRev;sets=+amrapRev[2];reps=10;structure={type:'amrap'};
    }else if(timed){
      matched=timed;sets=+timed[1];reps=1;
      const isMin=/^min/i.test(timed[3]);
      structure={type:'timed',seconds:+timed[2]*(isMin?60:1)};
    }else if(distance){
      matched=distance;sets=+distance[1];reps=1;
      structure={type:'distance',meters:+distance[2]};
      notes.push(distance[2]+' m per set');
    }else if(explicit){
      // An explicit sets×reps always beats pyramid detection.
      matched=explicit;
      if(explicitKind===2){reps=+explicit[1];sets=+explicit[2];}
      else{sets=+explicit[1];reps=+explicit[2];repMax=explicit[3]?+explicit[3]:null;}
    }else{
      const pyramid=line.match(/(\d{1,3})\s*[,\-]\s*(\d{1,3})\s*[,\-]\s*(\d{1,3})(?:\s*[,\-]\s*(\d{1,3}))?(?:\s*[,\-]\s*(\d{1,3}))?/);
      const seq=pyramid?pyramid.slice(1).filter(Boolean).map(Number):null;
      if(pyramid&&seq.every(n=>n>=1&&n<=100)){
        matched=pyramid;sets=seq.length;reps=seq[0];
        structure={type:'pyramid',reps:seq};
      }
    }
    if(!matched){
      // PDF columns: "Sentadilla con barra 4 8 120s" (rest column
      // ignored), also without the rest column or with a bare rest.
      const pdf3=line.match(/^(.*?[A-Za-zÀ-ÖØ-öø-ÿ])\s+(\d{1,2})\s+(\d{1,3})\s+(\d{2,3})\s*$/);
      const pdf=line.match(/^(.*?[A-Za-zÀ-ÖØ-öø-ÿ])\s+(\d{1,2})\s+(\d{1,3})(?:\s+\d{1,3}\s*(?:s|seg|segs|segundos|seconds?|min|mins|minutos|minutes?)(?![A-Za-zÀ-ÖØ-öø-ÿ]))?\s*$/i);
      const pdfUse=(pdf3&&+pdf3[2]<=10&&+pdf3[3]<=50&&+pdf3[4]>=30)?pdf3:pdf;
      if(pdfUse&&+pdfUse[2]>=1&&+pdfUse[2]<=10&&+pdfUse[3]>=1&&+pdfUse[3]<=100&&
         matchExercise(pdfUse[1]).confidence>=0.5){
        matched=pdfUse;sets=+pdfUse[2];reps=+pdfUse[3];
        line=pdfUse[1];
      }
    }
    if(!matched){
      // Reps-only line (circuit rows): "Sentadilla goblet 12 reps",
      // "Bench press 8 to 12 reps". Sets come from the circuit header.
      const repsOnly=line.match(/(\d{1,3})\s*(?:reps?|repeticiones)(?:\s*(?:[-–]|\bto\b|\ba\b)\s*(\d{1,3}))?\s*$/i);
      if(repsOnly){
        matched=repsOnly;sets=fallbackSets;reps=+repsOnly[1];
        repMax=repsOnly[2]?+repsOnly[2]:null;
      }
    }
    if(!matched){
      // Standalone timed line: "Plancha 40 segundos", "Wall sit 1 min".
      const solo=line.match(/^(.*?[A-Za-zÀ-ÖØ-öø-ÿ])\s+(\d{1,3})\s*(segundos|seconds|seg|segs|second|mins|minutes|minutos|min|minute|minuto|s)(?![A-Za-zÀ-ÖØ-öø-ÿ])\s*$/i);
      if(solo&&matchExercise(solo[1]).confidence>=0.5){
        matched=solo;sets=fallbackSets;reps=1;
        structure={type:'timed',seconds:+solo[2]*(/^min/i.test(solo[3])?60:1)};
        line=solo[1];
      }
    }
    if(!matched&&(perSide||circuitSets)){
      // Bare reps with a per-side/circuit context: "Remo con mancuerna
      // 10 por lado" inside a circuit.
      const bare=line.match(/^(.*?[A-Za-zÀ-ÖØ-öø-ÿ])\s+(\d{1,3})\s*$/);
      if(bare&&+bare[2]>=1&&+bare[2]<=100&&matchExercise(bare[1]).confidence>=0.5){
        matched=bare;sets=fallbackSets;reps=+bare[2];line=bare[1];
      }
    }
    if(!matched){
      const amrapBare=line.match(/(amrap|al fallo|to failure)/i);
      if(amrapBare){
        matched=amrapBare;sets=fallbackSets;reps=10;structure={type:'amrap'};
      }
    }
    let name=line;
    if(matched&&line.includes(matched[0]))name=line.replace(matched[0],' ');
    // A second prescription on the same line (back-off set) is noted,
    // never silently dropped or left in the name.
    const second=name.match(/\d{1,3}\s*(?:x|×)\s*\d{1,3}(?:\s*[-–]\s*\d{1,3})?/);
    if(second&&matched){notes.push('also '+second[0].replace(/\s+/g,''));name=name.replace(second[0],' ');}
    name=stripPerSide(name)
      .replace(/\b(drop\s?set|dropset|descendente)\b/gi,' ')
      .replace(/\b(reps?|repeticiones|series|sets?|rondas?|rounds?|al fallo|to failure|descanso.*|rest.*)$/gi,'')
      .replace(/[-\u2013\u2014:|,]+$/,'').replace(/^[-\u2013\u2014:|,]+/,'')
      .replace(/\s+/g,' ').trim();
    if(!name||name.length<3) continue;
    if(/^(realiza|haz|hacer|reps?\b|repeticiones de|guarda|sigueme|descanso|segundos de sosten)/i.test(normalize(name))) continue;
    const match=matchExercise(name);
    if(!matched && !structure && match.confidence<0.9) continue;
    const compound=splitCompound(name);
    if(HEADER_RE.test(normalize(name)) && !matched) continue;
    sets=clamp(sets||fallbackSets,1,10); reps=clamp(reps||10,1,100);
    repMax = repMax && repMax>reps ? clamp(repMax,reps+1,100) : null;
    // Distinct lines are never deduped, even when two map to the same
    // Hevy title (vuelta al mundo and lateral raise both land on
    // Lateral Raise): each keeps its own row.
    const entries=compound||[{name,match}];
    // Superset accounting is per ROW, not per line: an inline
    // superset written as a compound ("Superset: hammer curl +
    // triceps pushdown 3x12") already produced both rows, so the
    // next line must not be grouped as well.
    if(supersetKind==='inline')pendingSuperset=Math.max(0,2-entries.length);
    else if(supersetKind==='pending')pendingSuperset=Math.max(0,pendingBefore-entries.length);
    for(const entry of entries){
      rows.push({raw:entry.name,title:entry.match.title,confidence:entry.match.confidence,
        alternatives:entry.match.alternatives,sets,reps,repMax,weightKg:null,reason:'',dirty:false,
        pastedWeightKg,structure,superset,note:notes.join('; ')||null,perSide,
        closestFrom:closestFromName(entry.name)||entry.match.closestFrom||null});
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
