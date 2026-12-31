import {getSession,hevy,hevyError,hevyUnauthorized,json,withCookie} from '../_lib.js';
import {aggregateHistory} from '../_history.js';
// Recent workout history, aggregated per exercise for load suggestions.
// Reads up to 150 workouts (15 pages of 10): a user with 100+ workouts
// may not have touched a given exercise in their last 50, and missing
// history reads as "the app does not know me". Pages after the first
// are fetched in parallel; total subrequests stay well under the
// Workers Free limit of 50.
// A Hevy 401 (revoked token) passes through as 401 not_connected with
// the session cookie cleared; network failures are JSON 502s, never a
// platform 500 HTML page.
const MAX_PAGES=15;
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return withCookie(json({error:'not_connected'},401),setCookie);
  try{
    const first=await hevy(session,'/workouts?page=1&pageSize=10');
    if(first.status===401) return hevyUnauthorized();
    if(!first.ok) return withCookie(hevyError(first.status),setCookie);
    const d1=await first.json().catch(()=>({}));
    const workouts=[...(d1.workouts||[])];
    const pageCount=Math.min(d1.page_count||1,MAX_PAGES);
    if(pageCount>1){
      const pages=await Promise.all(
        Array.from({length:pageCount-1},(_,i)=>i+2).map(async p=>{
          const r=await hevy(session,`/workouts?page=${p}&pageSize=10`);
          if(r.status===401) return {unauthorized:true};
          return r.ok?r.json().catch(()=>({})):{};
        }));
      if(pages.some(d=>d&&d.unauthorized)) return hevyUnauthorized();
      for(const d of pages) workouts.push(...(d.workouts||[]));
    }
    return withCookie(json({history:aggregateHistory(workouts)}),setCookie);
  }catch{
    return withCookie(hevyError(),setCookie);
  }
}
