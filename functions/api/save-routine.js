import {csrfOk,getSession,hevy,json,readJsonBody,unauthorized,withCookie} from '../_lib.js';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export async function onRequestPost(context){
  if(!csrfOk(context.request)) return json({error:'forbidden'},403);
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  let body;
  try{ body=await readJsonBody(context.request,32768); }
  catch(e){
    return json({error:'bad_request',
      message:e.message==='body_too_large'?'That routine is too large to save.':'Could not read that routine.'},400);
  }
  const title=String(body.title||'My routine').slice(0,80).trim()||'My routine';
  const input=Array.isArray(body.exercises)?body.exercises:[];
  const exercises=[];
  for(const ex of input.slice(0,30)){
    if(!ex||!ex.exercise_template_id) continue;
    const setsRaw=Number(ex.sets), repsRaw=Number(ex.reps);
    if(!Number.isFinite(setsRaw)||!Number.isFinite(repsRaw))
      return json({error:'bad_request',message:'Sets and reps must be numbers.'},400);
    const sets=clamp(Math.round(setsRaw),1,10);
    const reps=clamp(Math.round(repsRaw),1,100);
    let repRange=null;
    if(ex.rep_max!=null&&ex.rep_max!==''){
      const end=Number(ex.rep_max);
      if(Number.isFinite(end)&&end>reps)
        repRange={start:reps,end:clamp(Math.round(end),reps+1,100)};
    }
    let weight=null;
    if(ex.weight_kg!=null&&ex.weight_kg!==''){
      weight=Number(ex.weight_kg);
      if(!Number.isFinite(weight)||weight<0||weight>1000)
        return json({error:'bad_request',message:'Weights must be between 0 and 1000 kg.'},400);
      weight=Math.round(weight*100)/100;
    }
    exercises.push({exercise_template_id:String(ex.exercise_template_id).slice(0,64),
      superset_id:null,rest_seconds:90,notes:null,
      sets:Array.from({length:sets},()=>({type:'normal',weight_kg:weight,reps,
        ...(repRange?{rep_range:repRange}:{})}))});
  }
  if(!exercises.length)
    return withCookie(json({error:'empty',message:'Add at least one recognised exercise.'},400),setCookie);
  const extraNotes=String(body.notes||'').replace(/[^\x20-\x7E\n\u00A0-\uFFFF]/g,' ').slice(0,500).trim();
  const payload={routine:{title,folder_id:null,
    notes:'Created with Make It Mine by ByMichelGil'+(extraNotes?'\n'+extraNotes:''),exercises}};
  let r,data;
  try{
    r=await hevy(session,'/routines',{method:'POST',body:JSON.stringify(payload)});
    data=await r.json().catch(()=>({}));
  }catch{
    return json({error:'hevy_error',message:'Hevy could not be reached. Nothing was saved.'},502);
  }
  if(r.ok) return withCookie(json({ok:true,title,routine_id:data.routine?.id||data.id||null}),setCookie);
  const text=JSON.stringify(data).toLowerCase();
  if(text.includes('limit')||text.includes('maximum')||text.includes('free')){
    return withCookie(json({error:'routine_limit',
      message:'Your Hevy account has reached its saved-routine limit. Delete a routine in Hevy, or upgrade to Hevy Pro, then try again.'},409),setCookie);
  }
  return withCookie(json({error:'hevy_error',status:r.status,
    message:'Hevy could not save this routine. Check the exercises and try again.'},502),setCookie);
}
