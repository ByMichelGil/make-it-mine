import {getSession,hevy,hevyError,hevyUnauthorized,json,withCookie} from '../_lib.js';
// Recent workouts, shaped for the Back after a break mode. The most
// recent is the default base and its date sets the detected break; the
// rest let the user pick an older workout when the latest one is too
// recent to scale. Read only: workouts are never edited.
//
// Timed/distance exercises (plank, running, rowing) are included with
// a structure note instead of being silently dropped, so a cardio-only
// history is not misreported as "no workouts". Rows keep the original
// fields (templateId/title/sets/reps/weightKg) and add:
//   structure: {type:'timed',seconds} | {type:'distance',distanceMeters}
//              | {type:'reps'} | null
//   durationSeconds, distanceMeters: number | null
//   note: 'timed' | 'distance' | 'missing_template' | null
// reps is null for timed/distance rows (never an invented 10).
// Each workout carries droppedExercises (warmup-only/empty rows that
// could not be represented); the response carries droppedCount total.
// A Hevy 401 passes through as 401 not_connected (cookie cleared).
export function shapeWorkout(w){
  const exercises=[];
  let droppedExercises=0;
  for(const ex of (w&&w.exercises)||[]){
    if(!ex||typeof ex!=='object'){droppedExercises++;continue;}
    const sets=(ex.sets||[]).filter(s=>s&&typeof s==='object'&&s.type!=='warmup'&&
      (s.reps!=null||s.weight_kg!=null||s.duration_seconds!=null||s.distance_meters!=null));
    if(!sets.length){droppedExercises++;continue;}
    const weighted=sets.filter(s=>s.weight_kg!=null);
    const top=weighted.length?weighted.reduce((a,b)=>(b.weight_kg>a.weight_kg?b:a)):null;
    const durationSeconds=sets.reduce((m,s)=>Math.max(m,s.duration_seconds||0),0)||null;
    const distanceMeters=sets.reduce((m,s)=>Math.max(m,s.distance_meters||0),0)||null;
    const reps=(top?.reps??sets.find(s=>s.reps!=null)?.reps)??null;
    const structure=durationSeconds?{type:'timed',seconds:durationSeconds}
      :distanceMeters?{type:'distance',distanceMeters}
      :reps!=null?{type:'reps'}:null;
    exercises.push({templateId:ex.exercise_template_id||null,
      title:ex.title||'Exercise',
      sets:sets.length,reps,
      weightKg:top?top.weight_kg:null,
      structure,durationSeconds,distanceMeters,
      note:!ex.exercise_template_id?'missing_template'
        :structure?.type==='timed'?'timed'
        :structure?.type==='distance'?'distance':null});
  }
  return {title:(w&&w.title)||'Workout',
    date:(w&&(w.start_time||w.created_at))||null,exercises,droppedExercises};
}
export function shapeWorkouts(list){
  const shaped=(list||[]).filter(w=>w&&typeof w==='object').map(shapeWorkout);
  const workouts=shaped.filter(w=>w.exercises.length).slice(0,8);
  const droppedCount=shaped.reduce((n,w)=>n+w.droppedExercises,0);
  return {workout:workouts[0]||null,workouts,droppedCount};
}
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  try{
    const r=await hevy(session,'/workouts?page=1&pageSize=10');
    if(r.status===401) return hevyUnauthorized();
    if(!r.ok) return withCookie(hevyError(r.status),setCookie);
    const d=await r.json().catch(()=>({}));
    return withCookie(json(shapeWorkouts(d.workouts)),setCookie);
  }catch{
    return withCookie(hevyError(),setCookie);
  }
}
