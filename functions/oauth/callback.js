import {cookies,exchangeCode,seal,sessionCookie} from '../_lib.js';
export async function onRequestGet(context){
  const url=new URL(context.request.url);
  const fail=msg=>new Response(null,{status:302,headers:{Location:'/?error='+msg,
    'Set-Cookie':'mim_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'}});
  if(url.searchParams.get('error')) return fail('declined');
  const state=url.searchParams.get('state'), code=url.searchParams.get('code');
  if(!code||!state||state!==cookies(context.request).mim_state) return fail('state');
  try{
    const session=await exchangeCode(context.env,code);
    const headers=new Headers({Location:'/?connected=1'});
    headers.append('Set-Cookie',sessionCookie(await seal(context.env,session)));
    headers.append('Set-Cookie','mim_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    return new Response(null,{status:302,headers});
  }catch{ return fail('token'); }
}
