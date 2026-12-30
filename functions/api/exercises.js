import {getSession,hevy,json,withCookie} from '../_lib.js';
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  const all=[]; let page=1,pageCount=1;
  while(page<=pageCount && page<=60){
    const r=await hevy(session,`/exercise_templates?page=${page}&pageSize=10`);
    if(!r.ok) return withCookie(json({error:'hevy_error',status:r.status},502),setCookie);
    const d=await r.json();
    pageCount=d.page_count||1;
    for(const t of d.exercise_templates||[]) all.push({id:t.id,title:t.title});
    page++;
  }
  return withCookie(json({exercises:all}),setCookie);
}
