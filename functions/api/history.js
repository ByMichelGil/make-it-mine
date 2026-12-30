import {getSession,hevy,json,withCookie} from '../_lib.js';
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  const byExercise={};
  for(let page=1;page<=5;page++){
    const r=await hevy(session,`/workouts?page=${page}&pageSize=10`);
    if(!r.ok) break;
    const d=await r.json();
    for(const w of d.workouts||[]){
      for(const ex of w.exercises||[]){
        const id=ex.exercise_template_id; if(!id||byExercise[id]) continue;
        const sets=(ex.sets||[]).filter(s=>s.weight_kg!=null&&s.reps!=null);
        if(!sets.length) continue;
        const top=sets.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a));
        byExercise[id]={weight_kg:top.weight_kg,reps:top.reps,
          sets:sets.length,date:w.start_time||w.created_at||null,title:ex.title||null};
      }
    }
    if(page>=(d.page_count||1)) break;
  }
  return withCookie(json({history:byExercise}),setCookie);
}
