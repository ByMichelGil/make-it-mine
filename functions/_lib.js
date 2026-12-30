const enc=new TextEncoder(), dec=new TextDecoder();
export const REDIRECT_URI='https://make-it-mine.pages.dev/oauth/callback';
export const API='https://api.hevyapp.com/v1';
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function key(env){
  const hash=await crypto.subtle.digest('SHA-256',enc.encode(env.HEVY_CLIENT_SECRET||''));
  return crypto.subtle.importKey('raw',hash,'AES-GCM',false,['encrypt','decrypt']);
}
export async function seal(env,obj){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(env),enc.encode(JSON.stringify(obj)));
  return b64url(iv)+'.'+b64url(ct);
}
export async function unseal(env,s){
  try{
    const [iv,ct]=s.split('.');
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},await key(env),unb64(ct));
    return JSON.parse(dec.decode(pt));
  }catch{return null;}
}
export function cookies(request){
  const out={};
  for(const part of (request.headers.get('Cookie')||'').split(';')){
    const i=part.indexOf('='); if(i>0) out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim());
  }
  return out;
}
export const sessionCookie=v=>`mim_session=${encodeURIComponent(v)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60*60*24*30}`;
export const clearCookie='mim_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
export function json(data,status=200,extra={}){
  return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...extra}});
}
async function tokenRequest(env,params){
  const r=await fetch('https://hevy.com/api/token',{method:'POST',
    headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({...params,client_id:env.HEVY_CLIENT_ID,client_secret:env.HEVY_CLIENT_SECRET})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok||!data.access_token) throw new Error('token_exchange_failed');
  return data;
}
export async function exchangeCode(env,code){
  const d=await tokenRequest(env,{grant_type:'authorization_code',code});
  return {access_token:d.access_token,refresh_token:d.refresh_token,
    expires_at:Date.now()+(d.expires_in||3600)*1000,username:d.username||null,user_id:d.user_id||null};
}
// Returns {session, setCookie|null} refreshing once when expired. The rotated
// refresh token is stored in the new cookie before the access token is used.
export async function getSession(context){
  const raw=cookies(context.request).mim_session;
  if(!raw) return {session:null,setCookie:null};
  let session=await unseal(context.env,raw);
  if(!session) return {session:null,setCookie:clearCookie};
  let setCookie=null;
  if(session.expires_at < Date.now()+60000){
    try{
      const d=await tokenRequest(context.env,{grant_type:'refresh_token',refresh_token:session.refresh_token});
      session={...session,access_token:d.access_token,refresh_token:d.refresh_token,
        expires_at:Date.now()+(d.expires_in||3600)*1000};
      setCookie=sessionCookie(await seal(context.env,session));
    }catch{ return {session:null,setCookie:clearCookie}; }
  }
  return {session,setCookie};
}
export async function hevy(session,path,options={}){
  return fetch(API+path,{...options,headers:{Authorization:`Bearer ${session.access_token}`,
    'Content-Type':'application/json',...(options.headers||{})}});
}
export function withCookie(response,setCookie){
  if(!setCookie) return response;
  const r=new Response(response.body,response); r.headers.append('Set-Cookie',setCookie); return r;
}
