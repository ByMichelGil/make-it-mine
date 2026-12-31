import {getSession,hevy,hevyError,hevyUnauthorized,json,unauthorized,withCookie} from '../_lib.js';
import {countRoutines} from '../_routines.js';
// How many routines the account already has, so the app can warn before
// a save attempt hits the free-account limit. Read only.
// A Hevy 401 passes through as 401 not_connected (cookie cleared);
// other failures are JSON 502s.
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  try{
    const r=await hevy(session,'/routines?page=1&pageSize=10');
    if(r.status===401) return hevyUnauthorized();
    if(!r.ok) return withCookie(hevyError(r.status),setCookie);
    const d=await r.json();
    const pages=[d];
    const pageCount=Math.min(d.page_count||1,5);
    if(pageCount>1){
      const rest=await Promise.all(
        Array.from({length:pageCount-1},(_,i)=>i+2).map(async p=>{
          const rr=await hevy(session,`/routines?page=${p}&pageSize=10`);
          if(rr.status===401) return {unauthorized:true};
          return rr.ok?rr.json():{routines:[]};
        }));
      if(rest.some(d=>d&&d.unauthorized)) return hevyUnauthorized();
      pages.push(...rest);
    }
    return withCookie(json({count:countRoutines(pages)}),setCookie);
  }catch{
    return withCookie(hevyError(),setCookie);
  }
}
