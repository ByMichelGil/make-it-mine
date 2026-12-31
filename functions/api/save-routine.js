import {csrfOk,getSession,hevy,hevyUnauthorized,json,readJsonBody,unauthorized,withCookie} from '../_lib.js';
// Save validation is honest: nothing is silently truncated or clamped.
// Out-of-range counts are rejected with 400 {error:'validation',
// message} naming the problem exercise; an over-long title/notes are
// shortened only with a warning reported in the success response
// {warnings:[{code,message}]}. The routine-limit 409 is unchanged.
// A Hevy 401 passes through as 401 not_connected (cookie cleared).
const MAX_EXERCISES=30, MAX_TITLE=80, MAX_NOTES=500;
const validation=message=>json({error:'validation',message},400);
// Accept numbers and numeric strings; reject null/''/booleans/objects
// (a cleared input field must never become Number(null)=0 -> 1 set).
function asNumber(v){
  if(typeof v==='number') return v;
  if(typeof v==='string'&&v.trim()!=='') return Number(v);
  return NaN;
}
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
  if(!body||typeof body!=='object'||Array.isArray(body))
    return validation('That routine could not be read. Nothing was saved.');
  const warnings=[];
  let title=String(body.title||'My routine').trim()||'My routine';
  if(title.length>MAX_TITLE){
    title=title.slice(0,MAX_TITLE).trim()||'My routine';
    warnings.push({code:'title_truncated',
      message:'The routine name was shortened to '+MAX_TITLE+' characters.'});
  }
  if(!Array.isArray(body.exercises))
    return validation('That routine has no exercise list. Nothing was saved.');
  const input=body.exercises;
  if(input.length>MAX_EXERCISES)
    return validation('That routine has '+input.length+' exercises; at most '+
      MAX_EXERCISES+' can be saved at once. Remove '+(input.length-MAX_EXERCISES)+
      ' and try again. Nothing was saved.');
  const exercises=[];
  for(let i=0;i<input.length;i++){
    const ex=input[i];
    const label='Exercise '+(i+1)+(ex&&ex.title?' ('+String(ex.title).slice(0,60)+')':'');
    if(!ex||typeof ex!=='object'||!ex.exercise_template_id)
      return validation(label+' is not matched to a Hevy exercise yet. Pick it from the list or remove it. Nothing was saved.');
    const templateId=String(ex.exercise_template_id);
    if(templateId.length>64)
      return validation(label+' has an invalid Hevy exercise id. Nothing was saved.');
    const sets=asNumber(ex.sets), reps=asNumber(ex.reps);
    if(!Number.isInteger(sets)||sets<1||sets>10)
      return validation(label+': sets must be a whole number between 1 and 10'+
        (ex.sets==null||ex.sets===''?' (the field is empty)':' (got '+JSON.stringify(ex.sets)+')')+
        '. Nothing was saved.');
    if(!Number.isInteger(reps)||reps<1||reps>100)
      return validation(label+': reps must be a whole number between 1 and 100'+
        (ex.reps==null||ex.reps===''?' (the field is empty)':' (got '+JSON.stringify(ex.reps)+')')+
        '. Nothing was saved.');
    let repRange=null;
    if(ex.rep_max!=null&&ex.rep_max!==''){
      const end=asNumber(ex.rep_max);
      if(!Number.isInteger(end)||end<=reps||end>100)
        return validation(label+': the top of the rep range must be a whole number above '+reps+' and at most 100 (got '+JSON.stringify(ex.rep_max)+'). Nothing was saved.');
      repRange={start:reps,end};
    }
    let weight=null;
    if(ex.weight_kg!=null&&ex.weight_kg!==''){
      weight=asNumber(ex.weight_kg);
      if(!Number.isFinite(weight)||weight<0||weight>1000)
        return validation(label+': weight must be between 0 and 1000 kg. Nothing was saved.');
      weight=Math.round(weight*100)/100;
    }
    exercises.push({exercise_template_id:templateId,
      superset_id:null,rest_seconds:90,notes:null,
      sets:Array.from({length:sets},()=>({type:'normal',weight_kg:weight,reps,
        ...(repRange?{rep_range:repRange}:{})}))});
  }
  if(!exercises.length)
    return withCookie(json({error:'empty',message:'Add at least one recognised exercise.'},400),setCookie);
  let extraNotes=String(body.notes||'').replace(/[^\x20-\x7E\n\u00A0-\uFFFF]/g,' ').trim();
  if(extraNotes.length>MAX_NOTES){
    extraNotes=extraNotes.slice(0,MAX_NOTES).trim();
    warnings.push({code:'notes_truncated',
      message:'The routine notes were shortened to '+MAX_NOTES+' characters.'});
  }
  const payload={routine:{title,folder_id:null,
    notes:'Created with Make It Mine by ByMichelGil'+(extraNotes?'\n'+extraNotes:''),exercises}};
  let r,data;
  try{
    r=await hevy(session,'/routines',{method:'POST',body:JSON.stringify(payload)});
    data=await r.json().catch(()=>({}));
  }catch{
    return json({error:'hevy_error',message:'Hevy could not be reached. Nothing was saved.'},502);
  }
  if(r.status===401) return hevyUnauthorized();
  if(r.ok) return withCookie(json({ok:true,title,routine_id:data.routine?.id||data.id||null,warnings}),setCookie);
  const text=JSON.stringify(data).toLowerCase();
  if(text.includes('limit')||text.includes('maximum')||text.includes('free')){
    return withCookie(json({error:'routine_limit',
      message:'Your Hevy account has reached its saved-routine limit. Delete a routine in Hevy, or upgrade to Hevy Pro, then try again.'},409),setCookie);
  }
  return withCookie(json({error:'hevy_error',status:r.status,
    message:'Hevy could not save this routine. Check the exercises and try again.'},502),setCookie);
}
