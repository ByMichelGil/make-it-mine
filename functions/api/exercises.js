import {getSession,hevy,hevyUnauthorized,json,unauthorized} from '../_lib.js';
// Hevy's built-in exercise library is the same catalogue for every
// account, and users need its thumbnails BEFORE connecting so they can
// verify "this is the exercise from the video" and swap it if not.
// So the built-in list (id, title, official thumbnail) is cached at
// the edge and served without a session once cached.
// Official thumbnails live on Hevy's S3 bucket pump-app (verified
// 31 Dec 2026 against the live library); CloudFront is also allowed.
// Custom exercises are personal: they are filtered out before caching
// and never served to anyone.
//
// Stale-while-revalidate: once ANY cached copy exists it is served
// unauthenticated \u2014 even if stale or from an older mapping without
// thumbnails \u2014 and never answered with 401. A connected request that
// finds the copy stale refreshes it in the background (waitUntil);
// ?refresh=1 with a session refetches synchronously but still falls
// back to the cached copy on failure. Only a truly cold cache with no
// session returns 401 {error:'not_connected'} (the client then shows
// text-only rows until someone connects). A Hevy 401 with no cached
// copy passes through as 401 not_connected with the cookie cleared.
//
// PAGE_SIZE matters: exercise_templates allows pageSize up to 100
// (unlike workouts/routines, capped at 10). At pageSize=10 the
// ~450-template library took ~46 subrequests in parallel bursts and
// the fetch kept failing in production (rate limit / CPU), so
// thumbnails never arrived even for connected users. At 100 it is
// ~5 requests. A failed page is retried once and a partial library
// is still returned (thumbnails for most rows beat none); only a
// complete library is edge-cached.
const CACHE_KEY='https://make-it-mine.pages.dev/cache/exercise-templates-v6';
const FRESH_MS=24*60*60*1000;
export const PAGE_SIZE=100;
const MAX_PAGES=10; // 10*100 = 1000 templates, far above the real ~450
const THUMB_HOST=/^https:\/\/(?:[a-z0-9]+\.cloudfront\.net|pump-app\.s3\.eu-west-2\.amazonaws\.com)\//;
export function publicTemplates(list){
  return (list||[])
    .filter(t=>t&&t.is_custom!==true)
    .map(t=>{
      // Exact field in Hevy's API/MCP payload: thumbnail_url.
      // picture_url is a defensive fallback only.
      const raw=[t.thumbnail_url,t.picture_url].find(u=>typeof u==='string'&&THUMB_HOST.test(u));
      return {id:t.id,title:t.title,
        muscle:typeof t.primary_muscle_group==='string'?t.primary_muscle_group:null,
        thumb:raw||null};
    });
}
export const libraryHasThumbs=exercises=>Array.isArray(exercises)&&exercises.some(x=>x&&x.thumb);
export async function fetchTemplates(session,hevyFn=hevy){
  let unauthorizedSeen=false;
  const page=async p=>{
    for(let attempt=0;attempt<2;attempt++){
      try{
        const r=await hevyFn(session,`/exercise_templates?page=${p}&pageSize=${PAGE_SIZE}`);
        if(r.ok) return await r.json();
        if(r.status===401){unauthorizedSeen=true;return null;} // retrying a dead token cannot help
      }catch{/* retry once below */}
    }
    return null;
  };
  const d1=await page(1);
  if(!d1) return unauthorizedSeen?{exercises:[],complete:false,unauthorized:true}:null;
  const pageCount=Math.min(d1.page_count||1,MAX_PAGES);
  const all=publicTemplates(d1.exercise_templates);
  let complete=pageCount<=1;
  if(pageCount>1){
    const pages=[];
    for(let p=2;p<=pageCount;p++) pages.push(p);
    complete=true;
    for(let i=0;i<pages.length;i+=4){
      const batch=await Promise.all(pages.slice(i,i+4).map(page));
      for(const d of batch){
        if(!d){complete=false;continue;}
        all.push(...publicTemplates(d.exercise_templates));
      }
    }
  }
  return {exercises:all,complete,unauthorized:unauthorizedSeen};
}
function libraryResponse(result){
  const withThumbs=result.exercises.filter(x=>x.thumb).length;
  return json({exercises:result.exercises,count:result.exercises.length,
    withThumbs,complete:result.complete,cached_at:Date.now()},200,
    {'X-Library-Count':String(result.exercises.length),
     'X-Library-Thumbs':String(withThumbs),
     ...(result.complete&&withThumbs>0
       ?{'Cache-Control':'public, max-age=86400, stale-while-revalidate=604800'}:{})});
}
async function refreshCache(cache,session){
  try{
    const result=await fetchTemplates(session);
    if(result&&result.complete&&result.exercises.some(x=>x.thumb))
      await cache.put(CACHE_KEY,libraryResponse(result));
  }catch{/* stale copy keeps serving */}
}
export async function onRequestGet(context){
  const cache=(typeof caches!=='undefined'&&caches.default)||null;
  const refresh=new URL(context.request.url).searchParams.get('refresh')==='1';
  let cached=null,cachedBody=null;
  if(cache){
    try{
      const hit=await cache.match(CACHE_KEY);
      if(hit){
        const peek=await hit.clone().json().catch(()=>null);
        if(peek&&Array.isArray(peek.exercises)&&peek.exercises.length){
          cached=hit;cachedBody=peek;
        }
      }
    }catch{/* unreadable cache counts as no cache */}
  }
  const isStale=!cachedBody||!libraryHasThumbs(cachedBody.exercises)||
    !cachedBody.cached_at||(Date.now()-cachedBody.cached_at>FRESH_MS);
  const serveCached=()=>{
    const r=new Response(JSON.stringify(cachedBody),{status:200,headers:{
      'Content-Type':'application/json',
      'Cache-Control':'public, max-age=300, stale-while-revalidate=86400',
      'X-Library-Stale':isStale?'1':'0'}});
    return r;
  };
  if(cached&&!refresh&&!isStale) return serveCached();
  let session=null,setCookie=null;
  try{ ({session,setCookie}=await getSession(context)); }catch{ /* treated as no session */ }
  if(cached){
    // Never 401 while a cached copy exists.
    if(!session) return serveCached();
    if(!refresh){
      if(cache&&context.waitUntil) context.waitUntil(refreshCache(cache,session));
      return serveCached();
    }
    // Explicit refresh with a session: refetch, but any failure
    // (including a Hevy 401) still serves the cached copy.
    try{
      const result=await fetchTemplates(session);
      if(result&&result.exercises.length){
        const response=libraryResponse(result);
        if(cache&&result.complete&&result.exercises.some(x=>x.thumb)&&context.waitUntil)
          context.waitUntil(cache.put(CACHE_KEY,response.clone()));
        return response;
      }
    }catch{/* fall through to cached copy */}
    return serveCached();
  }
  if(!session) return unauthorized(setCookie);
  let result=null;
  try{ result=await fetchTemplates(session); }catch{ result=null; }
  if(result&&result.unauthorized&&!result.exercises.length) return hevyUnauthorized();
  if(!result||!result.exercises.length)
    return json({error:'hevy_error',message:'Could not load the Hevy exercise library.'},502);
  const response=libraryResponse(result);
  if(cache&&result.complete&&result.exercises.some(x=>x.thumb)&&context.waitUntil)
    context.waitUntil(cache.put(CACHE_KEY,response.clone()));
  return response;
}
