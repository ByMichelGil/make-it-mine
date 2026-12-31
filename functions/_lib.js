const enc=new TextEncoder(), dec=new TextDecoder();
export const REDIRECT_URI='https://make-it-mine.pages.dev/oauth/callback';
export const API='https://api.hevyapp.com/v1';
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>{
  if(!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('bad_b64');
  const t=s.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(t+'='.repeat((4-t.length%4)%4)),c=>c.charCodeAt(0));
};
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
    if(typeof s!=='string'||s.length>4096) return null;
    const parts=s.split('.'); if(parts.length!==2) return null;
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(parts[0])},await key(env),unb64(parts[1]));
    const obj=JSON.parse(dec.decode(pt));
    return validSession(obj)?obj:null;
  }catch{return null;}
}
function validSession(s){
  return !!s && typeof s==='object'
    && typeof s.access_token==='string' && s.access_token.length>0
    && typeof s.refresh_token==='string' && s.refresh_token.length>0
    && Number.isFinite(s.expires_at);
}
export function cookies(request){
  const out={};
  for(const part of (request.headers.get('Cookie')||'').split(';')){
    const i=part.indexOf('='); if(i<=0) continue;
    try{ out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim()); }
    catch{ /* malformed cookie value: ignore it, never 500 */ }
  }
  return out;
}
export const sessionCookie=v=>`mim_session=${encodeURIComponent(v)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60*60*24*30}`;
export const clearCookie='mim_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
export function json(data,status=200,extra={}){
  return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...extra}});
}
// CSRF guard for state-changing POSTs: same-site fetches only.
export function csrfOk(request){
  const site=request.headers.get('Sec-Fetch-Site');
  if(site && site!=='same-origin' && site!=='none') return false;
  const origin=request.headers.get('Origin');
  if(origin){
    try{ if(new URL(origin).origin!==new URL(request.url).origin) return false; }
    catch{ return false; }
  }
  return true;
}
export async function readJsonBody(request,limit=32768){
  const len=parseInt(request.headers.get('Content-Length')||'0');
  if(len>limit) throw new Error('body_too_large');
  const text=await request.text();
  if(text.length>limit) throw new Error('body_too_large');
  return JSON.parse(text);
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
// Refresh tokens are single-use and rotate. Only /api/status may refresh
// (opts.refresh), and the client always calls status first, alone. Every
// other endpoint returns 401 when expired and the client retries once
// after status. This prevents parallel requests (or two tabs racing the
// data endpoints) from burning the same refresh token twice.
export async function getSession(context,opts={}){
  const raw=cookies(context.request).mim_session;
  if(!raw) return {session:null,setCookie:null};
  let session=await unseal(context.env,raw);
  if(!session) return {session:null,setCookie:clearCookie};
  if(session.expires_at < Date.now()+60000){
    if(!opts.refresh) return {session:null,setCookie:null,expired:true};
    try{
      const d=await tokenRequest(context.env,{grant_type:'refresh_token',refresh_token:session.refresh_token});
      session={...session,access_token:d.access_token,
        refresh_token:d.refresh_token||session.refresh_token,
        expires_at:Date.now()+(d.expires_in||3600)*1000};
      if(!validSession(session)) return {session:null,setCookie:clearCookie};
      return {session,setCookie:sessionCookie(await seal(context.env,session))};
    }catch{ return {session:null,setCookie:clearCookie}; }
  }
  return {session,setCookie:null};
}
export async function hevy(session,path,options={}){
  return fetch(API+path,{...options,headers:{Authorization:`Bearer ${session.access_token}`,
    'Content-Type':'application/json',...(options.headers||{})}});
}
export function withCookie(response,setCookie){
  if(!setCookie) return response;
  const r=new Response(response.body,response); r.headers.append('Set-Cookie',setCookie); return r;
}
export const unauthorized=(setCookie=null)=>
  withCookie(json({error:'not_connected',message:'Connect your Hevy account first.'},401),setCookie);
// Hevy itself rejected the stored token (revoked / password changed).
// Pass that through as our own 401 and clear the dead session cookie so
// the client offers reconnect instead of retrying a token that can
// never work again. Never mask this as a 502.
export const hevyUnauthorized=()=>unauthorized(clearCookie);
export const hevyError=(status=null)=>json(
  {error:'hevy_error',...(status?{status}:{}),
   message:'Hevy could not be reached. Try again in a moment.'},502);
