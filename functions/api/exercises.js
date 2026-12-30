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
  const page=async p=>{
    for(let attempt=0;attempt<2;attempt++){
      try{
        const r=await hevyFn(session,`/exercise_templates?page=${p}&pageSize=${PAGE_SIZE}`);
        if(r.ok) return await r.json();
      }catch{/* retry once below */}
    }
    return null;
  };
  const d1=await page(1);
  if(!d1) return null;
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
  return {exercises:all,complete};
}
export async function onRequestGet(context){
  const cache=caches.default;
  const refresh=new URL(context.request.url).searchParams.get('refresh')==='1';
  if(!refresh){
    const hit=await cache.match(CACHE_KEY);
    if(hit){
      // A stale complete library cached by an older mapping (no
      // thumbnails, no muscles) must never be served again: that is
      // exactly what hid every thumbnail on a connected iPhone while
      // names loaded fine. Peek, and fall through to refetch if bare.
      const peek=await hit.clone().json().catch(()=>null);
      if(peek&&libraryHasThumbs(peek.exercises)) return hit;
    }
  }
  const {session,setCookie}=await getSession(context);
  if(!session) return unauthorized(setCookie);
  const result=await fetchTemplates(session);
  if(!result) return json({error:'hevy_error',message:'Could not load the Hevy exercise library.'},502);
  const withThumbs=result.exercises.filter(x=>x.thumb).length;
  const response=json({exercises:result.exercises,count:result.exercises.length,
    withThumbs,complete:result.complete},200,
    {'X-Library-Count':String(result.exercises.length),
     'X-Library-Thumbs':String(withThumbs),
     ...(result.complete&&withThumbs>0?{'Cache-Control':'public, max-age=86400'}:{})});
  if(result.complete&&withThumbs>0) context.waitUntil(cache.put(CACHE_KEY,response.clone()));
  return response;
}
