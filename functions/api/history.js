import {getSession,hevy,json,withCookie} from '../_lib.js';
import {aggregateHistory} from '../_history.js';
// Recent workout history, aggregated per exercise for load suggestions.
// Reads up to 150 workouts (15 pages of 10): a user with 100+ workouts
// may not have touched a given exercise in their last 50, and missing
// history reads as "the app does not know me". Pages after the first
// are fetched in parallel; total subrequests stay well under the
// Workers Free limit of 50.
const MAX_PAGES=15;
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  const first=await hevy(session,'/workouts?page=1&pageSize=10');
  if(!first.ok) return withCookie(json({error:'hevy_error',status:first.status},502),setCookie);
  const d1=await first.json().catch(()=>({}));
  const workouts=[...(d1.workouts||[])];
  const pageCount=Math.min(d1.page_count||1,MAX_PAGES);
  if(pageCount>1){
    const pages=await Promise.all(
      Array.from({length:pageCount-1},(_,i)=>i+2).map(async p=>{
        const r=await hevy(session,`/workouts?page=${p}&pageSize=10`);
        return r.ok?r.json().catch(()=>({})):{};
      }));
    for(const d of pages) workouts.push(...(d.workouts||[]));
  }
  return withCookie(json({history:aggregateHistory(workouts)}),setCookie);
}
