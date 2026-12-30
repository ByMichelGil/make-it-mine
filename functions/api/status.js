import {getSession,json,withCookie} from '../_lib.js';
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  return withCookie(json({connected:!!session,username:session?.username||null}),setCookie);
}
