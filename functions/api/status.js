import {getSession,json,withCookie} from '../_lib.js';
// The only endpoint allowed to refresh the single-use refresh token.
// The client calls this first, alone, before any data endpoint.
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context,{refresh:true});
  return withCookie(json({connected:!!session,username:session?.username||null}),setCookie);
}
