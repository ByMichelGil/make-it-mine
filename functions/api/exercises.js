import {getSession,hevy,json,unauthorized} from '../_lib.js';
// Hevy's built-in exercise library is the same catalogue for every
// account, and users need its thumbnails BEFORE connecting so they can
// verify "this is the exercise from the video" and swap it if not.
// So the built-in list (id, title, official thumbnail) is cached at
// the edge for a day and served without a session once cached.
// Official thumbnails live on Hevy's S3 bucket pump-app (verified
// 31 Dec 2026 against the live library); CloudFront is also allowed.
// Custom exercises are personal: they are filtered out before caching
// and never served to anyone. A cold cache still needs one connected
// user to populate it; until then unauthenticated requests get 401
// and the preview simply shows no thumbnails.
const CACHE_KEY='https://make-it-mine.pages.dev/cache/exercise-templates-v4';
const MAX_PAGES=48; // Hevy library is 425+ templates; stay under the 50-subrequest limit
export function publicTemplates(list){
  return (list||[])
    .filter(t=>t&&t.is_custom!==true)
    .map(t=>({id:t.id,title:t.title,
      thumb:typeof t.thumbnail_url==='string'&&/^https:\/\/(?:[a-z0-9]+\.cloudfront\.net|pump-app\.s3\.eu-west-2\.amazonaws\.com)\//.test(t.thumbnail_url)?t.thumbnail_url:null}));
}
export async function onRequestGet(context){
  const cache=caches.default;
  const hit=await cache.match(CACHE_KEY);
  if(hit) return hit;
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  try{
    const first=await hevy(session,'/exercise_templates?page=1&pageSize=10');
    if(!first.ok) return json({error:'hevy_error',status:first.status},502);
    const d1=await first.json();
    const pageCount=Math.min(d1.page_count||1,MAX_PAGES);
    const all=publicTemplates(d1.exercise_templates);
    const pages=[];
    for(let p=2;p<=pageCount;p++) pages.push(p);
    for(let i=0;i<pages.length;i+=10){
      const batch=await Promise.all(pages.slice(i,i+10).map(async p=>{
        const r=await hevy(session,`/exercise_templates?page=${p}&pageSize=10`);
        if(!r.ok) throw new Error('hevy_error_'+r.status);
        return r.json();
      }));
      for(const d of batch) all.push(...publicTemplates(d.exercise_templates));
    }
    const response=json({exercises:all},200,{'Cache-Control':'public, max-age=86400'});
    context.waitUntil(cache.put(CACHE_KEY,response.clone()));
    return response;
  }catch(e){
    return json({error:'hevy_error',message:'Could not load the Hevy exercise library.'},502);
  }
}
