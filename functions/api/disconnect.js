import {clearCookie,csrfOk,json} from '../_lib.js';
export async function onRequestPost(context){
  if(!csrfOk(context.request)) return json({error:'forbidden'},403);
  return json({connected:false},200,{'Set-Cookie':clearCookie});
}
