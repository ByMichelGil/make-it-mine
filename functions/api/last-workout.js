import {getSession,hevy,json,withCookie} from '../_lib.js';
// Most recent workout, shaped for the Back after a break mode.
// Read only: workouts are never edited.
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  const r=await hevy(session,'/workouts?page=1&pageSize=5');
  if(!r.ok) return withCookie(json({error:'hevy_error',status:r.status},502),setCookie);
  const d=await r.json().catch(()=>({}));
  const w=(d.workouts||[]).find(x=>(x.exercises||[]).length);
  if(!w) return withCookie(json({workout:null}),setCookie);
  const exercises=[];
  for(const ex of w.exercises||[]){
    const sets=(ex.sets||[]).filter(s=>s.type!=='warmup'&&(s.reps!=null||s.weight_kg!=null));
    if(!sets.length||!ex.exercise_template_id) continue;
    const weighted=sets.filter(s=>s.weight_kg!=null);
    const top=weighted.length?weighted.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a)):null;
    exercises.push({templateId:ex.exercise_template_id,title:ex.title||'Exercise',
      sets:sets.length,reps:(top?.reps??sets[0].reps)??10,
      weightKg:top?top.weight_kg:null});
  }
  return withCookie(json({workout:{title:w.title||'Workout',
    date:w.start_time||w.created_at||null,exercises}}),setCookie);
}
