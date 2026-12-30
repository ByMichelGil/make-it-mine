import {getSession,hevy,json,unauthorized} from '../_lib.js';
// Exercise templates are the same public library for everyone, so the
// list is cached at the edge for a day. Fetching it fresh costs one
// subrequest per page of 10 and Workers Free allows 50 subrequests,
// so pages are fetched in parallel batches and capped well under that.
const CACHE_KEY='https://make-it-mine.pages.dev/cache/exercise-templates-v2';
const MAX_PAGES=48; // Hevy library is 425+ templates; stay under the 50-subrequest limit
export async function onRequestGet(context){
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  try{
    const cache=caches.default;
    const hit=await cache.match(CACHE_KEY);
    if(hit) return hit;
    const first=await hevy(session,'/exercise_templates?page=1&pageSize=10');
    if(!first.ok) return json({error:'hevy_error',status:first.status},502);
    const d1=await first.json();
    const pageCount=Math.min(d1.page_count||1,MAX_PAGES);
    const all=(d1.exercise_templates||[]).map(t=>({id:t.id,title:t.title,thumb:typeof t.thumbnail_url==='string'&&/^https:\/\/[a-z0-9]+\.cloudfront\.net\//.test(t.thumbnail_url)?t.thumbnail_url:null}));
    const pages=[];
    for(let p=2;p<=pageCount;p++) pages.push(p);
    for(let i=0;i<pages.length;i+=10){
      const batch=await Promise.all(pages.slice(i,i+10).map(async p=>{
        const r=await hevy(session,`/exercise_templates?page=${p}&pageSize=10`);
        if(!r.ok) throw new Error('hevy_error_'+r.status);
        return r.json();
      }));
      for(const d of batch)
        for(const t of d.exercise_templates||[]) all.push({id:t.id,title:t.title,thumb:typeof t.thumbnail_url==='string'&&/^https:\/\/[a-z0-9]+\.cloudfront\.net\//.test(t.thumbnail_url)?t.thumbnail_url:null});
    }
    const response=json({exercises:all},200,{'Cache-Control':'public, max-age=86400'});
    context.waitUntil(cache.put(CACHE_KEY,response.clone()));
    return response;
  }catch(e){
    return json({error:'hevy_error',message:'Could not load the Hevy exercise library.'},502);
  }
}
