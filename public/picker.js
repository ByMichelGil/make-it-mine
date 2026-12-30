import {normalize} from './parser.js';
import {EXERCISE_ALIASES} from './aliases.js';
import {muscleOf} from './substitute.js';

// Visual exercise picker over Hevy's own library. OCR and pasted text
// recognise most exercises, not all: the user needs to SEE what Hevy
// has (official thumbnails) and pick the closest match. Search works
// in Spanish and English through the same alias dictionary the parser
// uses, so "sentadilla", "jalón" and "bench" all find their exercise
// even though Hevy titles are English. Muscle filter comes from
// Hevy's primary_muscle_group when present, else our curated map.

const MUSCLE_KEYS={
  quadriceps:'quads',quads:'quads',abdominals:'core',abs:'core',core:'core',
  chest:'chest',back:'back',lats:'back',shoulders:'shoulders',traps:'shoulders',
  biceps:'biceps',triceps:'triceps',forearms:'forearms',hamstrings:'hamstrings',
  glutes:'glutes',abductors:'abductors',adductors:'adductors',calves:'calves',
  full_body:'fullbody',fullbody:'fullbody',cardio:'cardio',neck:'neck',other:'other',
};
export function muscleKey(template){
  const raw=String(template?.muscle||'').toLowerCase().replace(/[\s-]+/g,'_');
  return MUSCLE_KEYS[raw]||muscleOf(template?.title)||null;
}

const ALIASES_BY_TITLE=new Map(EXERCISE_ALIASES.map(([title,aliases])=>[title,aliases]));

// Pool: Hevy library when loaded (with thumbnails), alias titles as a
// pre-connect/offline fallback so the picker never dead-ends.
export function pickerPool(templates,aliasTitles){
  if(Array.isArray(templates)&&templates.length) return templates;
  return (aliasTitles||[]).map(title=>({id:null,title,thumb:null,muscle:null}));
}

export function searchLibrary(pool,query='',muscle=null,limit=60){
  const q=normalize(query);
  const scored=[];
  for(const tpl of pool||[]){
    if(!tpl||!tpl.title) continue;
    const key=muscleKey(tpl);
    if(muscle&&key!==muscle) continue;
    let score=0;
    if(q){
      const title=normalize(tpl.title);
      const aliases=(ALIASES_BY_TITLE.get(tpl.title)||[]).map(normalize);
      if(title===q||aliases.includes(q)) score=0;
      else if(title.startsWith(q)||aliases.some(a=>a.startsWith(q))) score=1;
      else if(title.includes(q)||aliases.some(a=>a.includes(q))) score=2;
      else if(q.split(' ').every(w=>title.includes(w)||aliases.some(a=>a.includes(w)))) score=3;
      else continue;
    }
    scored.push({tpl,key,score});
  }
  scored.sort((a,b)=>a.score-b.score||a.tpl.title.localeCompare(b.tpl.title));
  return scored.slice(0,limit).map(({tpl,key})=>({...tpl,muscleKey:key}));
}

export function libraryMuscles(pool){
  const seen=[];
  for(const tpl of pool||[]){
    const key=muscleKey(tpl);
    if(key&&!seen.includes(key)) seen.push(key);
  }
  const order=['chest','back','shoulders','biceps','triceps','forearms','quads',
    'hamstrings','glutes','abductors','adductors','calves','core','fullbody','cardio','neck','other'];
  return seen.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
}
