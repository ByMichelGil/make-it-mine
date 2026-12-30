import { EXERCISE_ALIASES } from './aliases.js';

export function normalize(s=''){
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}
function lev(a,b){
  const m=a.length,n=b.length; if(!m)return n; if(!n)return m;
  const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);
  for(let j=0;j<=n;j++)d[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return d[m][n];
}
export function matchExercise(raw){
  const q=normalize(raw); if(!q) return {title:null,confidence:0,alternatives:[]};
  const scored=[];
  for(const [title,aliases] of EXERCISE_ALIASES){
    let best=0;
    for(const cand of [title,...aliases]){
      const c=normalize(cand.replace(/\(.*?\)/g,''));
      if(q===c) best=Math.max(best,1);
      else if(q.includes(c)||c.includes(q)) best=Math.max(best,0.92);
      else{
        const qt=new Set(q.split(' ')), ct=new Set(c.split(' '));
        const inter=[...qt].filter(t=>ct.has(t)).length;
        const jac=inter/Math.max(1,new Set([...qt,...ct]).size);
        const sim=1-lev(q,c)/Math.max(q.length,c.length);
        best=Math.max(best,jac*0.85,sim*0.8);
      }
    }
    scored.push({title,score:best});
  }
  scored.sort((a,b)=>b.score-a.score);
  const top=scored[0];
  return {title:top.score>=0.45?top.title:null,confidence:top.score,
    alternatives:scored.slice(0,3).map(s=>s.title)};
}
const SETS_REPS=[
  /(\d{1,2})\s*(?:x|×)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,2})\s*(?:series|sets?|rondas?)\s*(?:de|of|x|×)?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/i,
  /(\d{1,3})\s*(?:reps?|repeticiones)\s*(?:x|×|por)\s*(\d{1,2})\s*(?:series|sets?)?/i,
];
export function parseRoutine(text=''){
  const rows=[];
  for(const rawLine of String(text).split(/\n|;/)){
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
    name=name.replace(/\b(reps?|repeticiones|series|sets?|rondas?|al fallo|to failure|por lado|each side|descanso.*|rest.*)$/gi,'')
      .replace(/[-–—:|,]+$/,'').replace(/^[-–—:|,]+/,'').trim();
    if(!name||name.length<3) continue;
    const match=matchExercise(name);
    if(!matched && match.confidence<0.9) continue;
    if(/^(dia|day|rutina|routine|entrenamiento|workout|pierna|leg day|push|pull|upper|lower|full body|torso)\b/i.test(normalize(name)) && !matched) continue;
    rows.push({raw:name,title:match.title,confidence:match.confidence,
      alternatives:match.alternatives,sets:sets||3,reps:reps||10,repMax,weightKg:null,reason:''});
  }
  return rows;
}
export const SAMPLE_ROUTINE=`Leg day 🔥
1. Sentadilla con barra 4x8
2. Prensa de piernas 3x12
3. Peso muerto rumano 3 series de 10
4. Extensión de cuádriceps 3x15
5. Curl femoral acostado 3x12
6. Elevación de gemelos 4x15
#legday #gym`;
