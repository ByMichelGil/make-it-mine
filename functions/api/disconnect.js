import {clearCookie,json} from '../_lib.js';
export async function onRequestPost(){
  return json({connected:false},200,{'Set-Cookie':clearCookie});
}
