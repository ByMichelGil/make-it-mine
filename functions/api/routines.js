import {getSession,hevy,json,unauthorized} from '../_lib.js';
import {countRoutines} from '../_routines.js';
// How many routines the account already has, so the app can warn before
// a save attempt hits the free-account limit. Read only.
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  try{
    const r=await hevy(session,'/routines?page=1&pageSize=10');
    if(!r.ok) return json({error:'hevy_error',status:r.status},502);
    const d=await r.json();
    const pages=[d];
    const pageCount=Math.min(d.page_count||1,5);
    if(pageCount>1){
      const rest=await Promise.all(
        Array.from({length:pageCount-1},(_,i)=>i+2).map(async p=>{
          const rr=await hevy(session,`/routines?page=${p}&pageSize=10`);
          return rr.ok?rr.json():{routines:[]};
        }));
      pages.push(...rest);
    }
    return json({count:countRoutines(pages)});
  }catch{
    return json({error:'hevy_error'},502);
  }
}
