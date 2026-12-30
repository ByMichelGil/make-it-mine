import {getSession,hevy,json,withCookie} from '../_lib.js';
export async function onRequestPost(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected',message:'Connect your Hevy account first.'},401),setCookie);
  let body; try{body=await context.request.json();}catch{return json({error:'bad_request'},400);}
  const title=String(body.title||'My routine').slice(0,80).trim()||'My routine';
  const input=Array.isArray(body.exercises)?body.exercises:[];
  const exercises=[];
  for(const ex of input.slice(0,30)){
    if(!ex.exercise_template_id) continue;
    const sets=Math.min(10,Math.max(1,parseInt(ex.sets)||3));
    const reps=Math.min(100,Math.max(1,parseInt(ex.reps)||10));
    const repMax=ex.rep_max?Math.min(100,Math.max(reps,parseInt(ex.rep_max))):null;
    const weight=ex.weight_kg==null||ex.weight_kg===''?null:Math.max(0,parseFloat(ex.weight_kg));
    exercises.push({exercise_template_id:String(ex.exercise_template_id),superset_id:null,
      rest_seconds:90,notes:null,
      sets:Array.from({length:sets},()=>({type:'normal',
        weight_kg:Number.isFinite(weight)?weight:null,reps,
        ...(repMax?{rep_range:{start:reps,end:repMax}}:{})}))});
  }
  if(!exercises.length) return withCookie(json({error:'empty',message:'Add at least one recognised exercise.'},400),setCookie);
  const payload={routine:{title,folder_id:null,
    notes:'Created with Make It Mine by ByMichelGil',exercises}};
  const r=await hevy(session,'/routines',{method:'POST',body:JSON.stringify(payload)});
  const data=await r.json().catch(()=>({}));
  if(r.ok) return withCookie(json({ok:true,title,routine_id:data.routine?.id||data.id||null}),setCookie);
  const text=JSON.stringify(data).toLowerCase();
  if(text.includes('limit')||text.includes('maximum')||text.includes('free')){
    return withCookie(json({error:'routine_limit',
      message:'Your Hevy account has reached its saved-routine limit. Delete a routine in Hevy, or upgrade to Hevy Pro, then try again.'},409),setCookie);
  }
  return withCookie(json({error:'hevy_error',status:r.status,
    message:'Hevy could not save this routine. Check the exercises and try again.'},502),setCookie);
}
