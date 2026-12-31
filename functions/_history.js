// Aggregate workout history into the most recent session per exercise
// template id. Workouts arrive newest first from the Hevy API, so the
// first session seen for an exercise is its most recent one.
//
// Most-recent-session semantics (honesty fix): if the newest session
// for an exercise was bodyweight (no set with weight_kg > 0), the
// entry says so \u2014 weight_kg:null, bodyweight:true \u2014 instead of
// silently reaching back to an older weighted session and suggesting
// a stale load as if it were current. The older weighted session is
// kept separately as previousWeighted for transparent display only;
// suggestLoad() in public/history.js never suggests it blindly.
export function aggregateHistory(workouts){
  const byExercise={};
  const firstWeighted={};
  for(const w of workouts||[]){
    if(!w||typeof w!=='object') continue; // null/garbage entry: skip, never throw
    for(const ex of w.exercises||[]){
      if(!ex||typeof ex!=='object') continue;
      const id=ex.exercise_template_id;
      if(!id) continue;
      const sets=(ex.sets||[]).filter(s=>s&&typeof s==='object'&&s.type!=='warmup');
      if(!sets.length) continue;
      const weighted=sets.filter(s=>s.weight_kg!=null&&Number(s.weight_kg)>0);
      const date=w.start_time||w.created_at||null;
      if(weighted.length&&!firstWeighted[id]){
        const top=weighted.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a));
        firstWeighted[id]={weight_kg:top.weight_kg,reps:top.reps??null,date};
      }
      if(byExercise[id]) continue; // most recent session already recorded
      if(weighted.length){
        const top=weighted.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a));
        byExercise[id]={weight_kg:top.weight_kg,reps:top.reps??null,
          sets:weighted.length,date,title:ex.title||null,bodyweight:false};
      }else{
        const topReps=sets.reduce((m,s)=>Math.max(m,s.reps||0),0);
        byExercise[id]={weight_kg:null,reps:topReps||null,
          sets:sets.length,date,title:ex.title||null,bodyweight:true,
          previousWeighted:null}; // filled below once the scan is done
      }
    }
  }
  for(const id of Object.keys(byExercise)){
    const entry=byExercise[id];
    if(entry.bodyweight) entry.previousWeighted=firstWeighted[id]||null;
  }
  return byExercise;
}
