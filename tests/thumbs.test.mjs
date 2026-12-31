import assert from 'node:assert';
import {publicTemplates,fetchTemplates,PAGE_SIZE,libraryHasThumbs} from '../functions/api/exercises.js';

const out=publicTemplates([
  {id:'A',title:'Lateral Raise (Dumbbell)',is_custom:false,
   thumbnail_url:'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/lateral.jpg'},
  {id:'B',title:'My custom move',is_custom:true,
   thumbnail_url:'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/custom.jpg'},
  {id:'C',title:'No image',thumbnail_url:null},
  {id:'D',title:'Bad host',thumbnail_url:'https://evil.example.com/x.jpg'},
  // Real live-library payloads (verified 31 Dec 2026): Hevy serves
  // official thumbnails from its pump-app S3 bucket, not CloudFront.
  {id:'878CD1D0',title:'Shoulder Press (Dumbbell)',is_custom:false,
   thumbnail_url:'https://pump-app.s3.eu-west-2.amazonaws.com/exercise-thumbnails/04051201-Dumbbell-Seated-Shoulder-Press_Shoulders_thumbnail@3x.jpg'},
  {id:'422B08F1',title:'Lateral Raise (Dumbbell)',is_custom:false,
   thumbnail_url:'https://pump-app.s3.eu-west-2.amazonaws.com/exercise-thumbnails/03341201-Dumbbell-Lateral-Raise_shoulder_thumbnail@3x.jpg'},
  {id:'E',title:'Other bucket',thumbnail_url:'https://evil.s3.eu-west-2.amazonaws.com/x.jpg'},
]);
assert.equal(out.length,6,'custom exercises are never served');
assert.equal(out[0].thumb,'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/lateral.jpg');
assert.equal(out[1].thumb,null);
assert.equal(out[2].thumb,null,'non-CloudFront thumbnails rejected');
assert.match(out[3].thumb,/pump-app\.s3\.eu-west-2\.amazonaws\.com/,'official Hevy S3 thumbnails accepted');
assert.match(out[4].thumb,/pump-app/);
assert.equal(out[5].thumb,null,'other S3 buckets rejected');
assert.deepEqual(publicTemplates(null),[]);

// Regression (31 Dec 2026): thumbnails never showed for a connected
// user because the library was fetched at pageSize=10 (~46 parallel
// subrequests) and one failed page sank the whole library. The
// endpoint allows pageSize=100; a failed page must retry once and a
// partial library must still be returned.
assert.equal(PAGE_SIZE,100,'exercise_templates allows pageSize up to 100');
const tpl=(id,title)=>({id,title,is_custom:false,
  thumbnail_url:'https://pump-app.s3.eu-west-2.amazonaws.com/exercise-thumbnails/x.jpg'});
{
  const urls=[];let page2calls=0;
  const fake=async(session,path)=>{
    urls.push(path);
    const page=+path.match(/page=(\d+)/)[1];
    if(page===2&&++page2calls===1) return {ok:false,status:429};
    return {ok:true,json:async()=>({page,page_count:3,
      exercise_templates:[tpl('id'+page,'Exercise '+page)]})};
  };
  const out=await fetchTemplates({},fake);
  assert.ok(urls.every(u=>u.includes('pageSize=100')),'every page fetched at pageSize=100');
  assert.equal(urls.length,4,'3 pages + 1 retry, not ~46 requests');
  assert.equal(out.complete,true,'retry recovered the failed page');
  assert.equal(out.exercises.length,3);
  assert.ok(out.exercises.every(e=>e.thumb),'thumbnails survive mapping');
}
{
  const fake=async(session,path)=>{
    const page=+path.match(/page=(\d+)/)[1];
    if(page===2) return {ok:false,status:500};
    return {ok:true,json:async()=>({page,page_count:2,
      exercise_templates:[tpl('id'+page,'Exercise '+page)]})};
  };
  const out=await fetchTemplates({},fake);
  assert.equal(out.complete,false,'missing page marks library incomplete (not edge-cached)');
  assert.equal(out.exercises.length,1,'partial library still returned');
}
console.log('thumbs ok');

// Regression (31 Dec 2026, v31.12b): names loaded, muscles and
// thumbnails absent everywhere = stale edge-cached library from an
// older mapping. Bare libraries must be detectable and never cached.
assert.equal(libraryHasThumbs(out),true);
assert.equal(libraryHasThumbs([{id:'1',title:'X',thumb:null}]),false);
assert.equal(libraryHasThumbs(null),false);
const pic=publicTemplates([{id:'P',title:'Pic',is_custom:false,thumbnail_url:null,
  picture_url:'https://pump-app.s3.eu-west-2.amazonaws.com/exercise-thumbnails/p.jpg'}]);
assert.match(pic[0].thumb,/pump-app/,'picture_url fallback accepted from official host only');
console.log('thumbs stale-cache regression ok');

// Regression (31 Dec 2026): enlarged thumbnail looked blurry because
// Hevy's official thumbnail_url is natively 180x180 and the lightbox
// stretched it to 420px. No larger official variant exists in the API
// payload, so display is capped at native resolution.
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
assert.match(html,/\.thumbzoom img\{width:min\(88vw,180px\)/,'lightbox capped at native 180px, no blurry upscale');
console.log('thumbs native-size lightbox ok');
