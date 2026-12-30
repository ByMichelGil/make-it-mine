// Aggregate workout history into the most recent top set per exercise
// template id. Workouts arrive newest first from the Hevy API, so the
// first entry seen for an exercise is its most recent session.
export function aggregateHistory(workouts){
  const byExercise={};
  for(const w of workouts||[]){
    for(const ex of w.exercises||[]){
      const id=ex.exercise_template_id;
      if(!id||byExercise[id]) continue;
      const sets=(ex.sets||[]).filter(s=>s.type!=='warmup'&&s.weight_kg!=null);
      if(!sets.length) continue;
      const top=sets.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a));
      byExercise[id]={weight_kg:top.weight_kg,reps:top.reps??null,
        sets:sets.length,date:w.start_time||w.created_at||null,
        title:ex.title||null};
    }
  }
  return byExercise;
}
