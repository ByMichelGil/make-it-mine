// QA regressions (31 Dec 2026 comeback/docs + creator F3): API honesty,
// Hevy 401 pass-through, light comeback loads, neutral counter,
// rep-aware suggestions, guidance sanity, timed/distance rows.
import assert from 'node:assert';
import {seal} from '../functions/_lib.js';
import {aggregateHistory} from '../functions/_history.js';
import {onRequestGet as exercisesGet} from '../functions/api/exercises.js';
import {onRequestGet as historyGet} from '../functions/api/history.js';
import {onRequestGet as lastWorkoutGet, shapeWorkouts} from '../functions/api/last-workout.js';
import {onRequestGet as routinesGet} from '../functions/api/routines.js';
import {onRequestPost as savePost} from '../functions/api/save-routine.js';
import {scaledWeight, scaleWorkout} from '../public/comeback.js';
import {routineCounterText, routineCounterState, routineLimitWarningText} from '../public/counter.js';
import {suggestLoad} from '../public/history.js';
import {beginnerRange} from '../public/guidance.js';

const env={HEVY_CLIENT_SECRET:'test-secret',HEVY_CLIENT_ID:'test-id'};
const session={access_token:'tok',refresh_token:'ref',expires_at:Date.now()+3600e3,username:'u'};
const cookie='mim_session='+encodeURIComponent(await seal(env,session));
const ctx=(url,opts={})=>({request:new Request(url,opts),env,
  waitUntil(p){this._waited=(this._waited||[]).concat(p);}});
const authed=(url,opts={})=>ctx(url,{...opts,headers:{Cookie:cookie,...(opts.headers||{})}});
const jsonRes=(data,status=200)=>new Response(JSON.stringify(data),
  {status,headers:{'Content-Type':'application/json'}});
let fetchImpl=null;
globalThis.fetch=async(...a)=>fetchImpl(...a);

// ---- (4) Light comeback loads ----
assert.equal(scaledWeight(5,0.9,'kg'),4.5,'5kg at 90% is 4.5, not 2.5');
assert.ok(scaledWeight(3,0.8,'kg')>0,'3kg at 80% is not 0');
assert.equal(scaledWeight(3,0.8,'kg'),2.5);
assert.equal(scaledWeight(2.5,0.9,'kg'),2,'never 0 for a positive load');
assert.equal(scaledWeight(0,0.9,'kg'),0,'0 stays 0');
assert.equal(scaledWeight(null,0.9,'kg'),null);
for(const w of [1,2,2.5,3,5,7.5,9.5])
  for(const f of [0.9,0.8,0.7]){
    const kg=scaledWeight(w,f,'kg');
    assert.ok(kg>0&&kg<w,`kg ${w}@${f} -> ${kg} strictly below, above 0`);
    const lb=scaledWeight(w,f,'lb');
    assert.ok(lb>0&&lb<w,`lb ${w}@${f} -> ${lb} strictly below, above 0`);
  }
assert.notEqual(scaledWeight(7.5,0.9,'kg'),scaledWeight(7.5,0.7,'kg'),'tiers differ for light loads');
assert.equal(scaleWorkout([{templateId:'x',title:'Plank',sets:3,reps:null,weightKg:null,
  structure:{type:'timed',seconds:45},durationSeconds:45}],'month')[0].reps,null,
  'timed row keeps null reps, structure carried through');

// ---- (5) Counter honesty ----
assert.equal(routineCounterText(3,'en'),'3 routines saved in Hevy. Free accounts hold up to 4.');
assert.ok(!/free routines used|no room/.test(routineCounterText(4,'en')),'no free-plan claim at 4');
assert.equal(routineCounterText(null,'en'),null);
assert.equal(routineLimitWarningText(3,'en'),null);
assert.match(routineLimitWarningText(4,'en'),/if this is a free account/);
assert.match(routineLimitWarningText(6,'en'),/already have Hevy Pro/,'warning fires above 4 too, conditionally');
assert.match(routineLimitWarningText(4,'es'),/si tu cuenta es gratis/);
assert.equal(routineCounterState(5,'en').atOrOverFreeLimit,true);

// ---- (6) Rep-aware suggestion ----
assert.deepEqual(
  (({weightKg,reasonCode,adjustmentPct})=>({weightKg,reasonCode,adjustmentPct}))
    (suggestLoad({weight_kg:26,reps:8},{reps:12})),
  {weightKg:23,reasonCode:'more_reps_than_last_time',adjustmentPct:-11.5});
assert.equal(suggestLoad({weight_kg:26,reps:8},{reps:10}).weightKg,25,'-5% nearest 1kg step');
assert.equal(suggestLoad({weight_kg:50,reps:10},{reps:8,repMax:10}).weightKg,52.5,'top of range progresses');
assert.equal(suggestLoad({weight_kg:50,reps:9},{reps:8,repMax:10}).weightKg,50,'below top: no progression');
assert.equal(suggestLoad({weight_kg:0,reps:8},{reps:8}),null,'never suggest 0kg');
const bw=suggestLoad({weight_kg:null,bodyweight:true,reps:12,
  previousWeighted:{weight_kg:20,reps:8,date:'2026-01-01'}},{reps:10});
assert.equal(bw.weightKg,null,'bodyweight newest: no stale weighted suggestion');
assert.equal(bw.reasonCode,'most_recent_bodyweight');
assert.equal(bw.previousWeighted.weight_kg,20,'older load reported, not suggested');

// ---- (9) aggregateHistory null guards + most-recent semantics ----
const agg=aggregateHistory([null,undefined,'junk',
  {start_time:'2026-12-30',exercises:[null,
    {exercise_template_id:'pu',title:'Pull Up',sets:[null,{type:'normal',weight_kg:null,reps:10}]},
    {exercise_template_id:'bp',title:'Bench Press (Barbell)',sets:[{type:'normal',weight_kg:0,reps:8}]}]},
  {start_time:'2026-12-01',exercises:[
    {exercise_template_id:'pu',title:'Pull Up',sets:[{type:'normal',weight_kg:20,reps:5}]}]}]);
assert.equal(agg.pu.bodyweight,true);
assert.equal(agg.pu.weight_kg,null);
assert.equal(agg.pu.previousWeighted.weight_kg,20);
assert.equal(agg.bp.bodyweight,true,'0kg session is bodyweight, not a 0kg suggestion source');
assert.deepEqual(aggregateHistory(null),{});

// ---- (7) Guidance sanity ----
assert.equal(beginnerRange('Running'),null);
assert.equal(beginnerRange('Yoga'),null);
assert.equal(beginnerRange('Cycling'),null);
assert.equal(beginnerRange('Zercher Carry'),null,'unknown gets no invented range');
const dip=beginnerRange('Dip (Assisted)');
assert.equal(dip.assisted,true);assert.equal(dip.minKg,null);
assert.ok(Array.isArray(dip.assistanceRangeKg));
const pull=beginnerRange('Pull Up (Weighted)');
assert.equal(pull.bodyweight,true);assert.equal(pull.minKg,null,'no added load for beginners');
assert.deepEqual(beginnerRange('Bench Press (Dumbbell)'),{minKg:5,maxKg:10,perHand:true});
assert.deepEqual(beginnerRange('Shoulder Press (Dumbbell)'),{minKg:2.5,maxKg:7.5,perHand:true});

// ---- (8) Timed/distance rows, cardio-only history ----
const shaped=shapeWorkouts([{title:'Cardio',start_time:'2026-12-30',exercises:[
  {exercise_template_id:'run',title:'Running',sets:[{type:'normal',distance_meters:5000,duration_seconds:1500}]},
  {exercise_template_id:'pl',title:'Plank',sets:[{type:'normal',duration_seconds:45},{type:'warmup',duration_seconds:10}]},
  {exercise_template_id:'wu',title:'Warmup only',sets:[{type:'warmup',reps:5}]},
]}]);
assert.equal(shaped.workouts.length,1,'cardio-only history is not "no workouts"');
assert.equal(shaped.workout.exercises.length,2,'timed/distance rows included');
assert.equal(shaped.workout.exercises[0].structure.type,'timed');
assert.equal(shaped.workout.exercises[0].distanceMeters,5000);
assert.equal(shaped.workout.exercises[1].reps,null,'no invented reps for plank');
assert.equal(shaped.droppedCount,1,'dropped warmup-only row counted, not silent');

// ---- (2) Hevy 401 pass-through + JSON errors, every endpoint ----
fetchImpl=async()=>jsonRes({error:'unauthorized'},401);
for(const [name,handler,url] of [
  ['history',historyGet,'https://x/api/history'],
  ['last-workout',lastWorkoutGet,'https://x/api/last-workout'],
  ['routines',routinesGet,'https://x/api/routines']]){
  const r=await handler(authed(url));
  assert.equal(r.status,401,name+' Hevy 401 -> 401');
  assert.equal((await r.json()).error,'not_connected',name);
  assert.match(r.headers.get('Set-Cookie')||'',/mim_session=;.*Max-Age=0/,name+' clears cookie');
}
fetchImpl=async()=>{throw new Error('network down');};
for(const [name,handler,url] of [
  ['history',historyGet,'https://x/api/history'],
  ['last-workout',lastWorkoutGet,'https://x/api/last-workout'],
  ['routines',routinesGet,'https://x/api/routines']]){
  const r=await handler(authed(url));
  assert.equal(r.status,502,name+' network failure -> JSON 502, not platform 500');
  assert.equal((await r.json()).error,'hevy_error',name);
}

// ---- (3) Save validation honesty ----
const save=(body)=>savePost(authed('https://x/api/save-routine',
  {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));
const ex=(o={})=>({exercise_template_id:'abc',sets:3,reps:10,weight_kg:20,...o});
fetchImpl=async()=>jsonRes({routine:{id:'r1'}});
let r=await save(null);
assert.equal(r.status,400,'JSON null body -> 400, not 500');
r=await save({title:'T',exercises:Array.from({length:31},()=>ex())});
assert.equal(r.status,400);assert.match((await r.json()).message,/31 exercises/);
for(const [name,body,pattern] of [
  ['sets 20',{title:'T',exercises:[ex({sets:20})]},/sets must be/],
  ['sets null',{title:'T',exercises:[ex({sets:null})]},/field is empty/],
  ['reps null',{title:'T',exercises:[ex({reps:null})]},/reps must be/],
  ['reps 101',{title:'T',exercises:[ex({reps:101})]},/reps must be/],
  ['rep_max below reps',{title:'T',exercises:[ex({rep_max:5})]},/top of the rep range/],
  ['missing template',{title:'T',exercises:[ex({exercise_template_id:null})]},/not matched/]]){
  r=await save(body);
  const d=await r.json();
  assert.equal(r.status,400,name);assert.equal(d.error,'validation',name);
  assert.match(d.message,pattern,name);
}
r=await save({title:'x'.repeat(100),exercises:[ex()]});
let d=await r.json();
assert.equal(r.status,200);assert.equal(d.title.length,80);
assert.equal(d.warnings[0].code,'title_truncated','title truncation reported');
r=await save({title:'T',exercises:[ex()]});
d=await r.json();assert.deepEqual(d.warnings,[]);
fetchImpl=async()=>jsonRes({error:'unauthorized'},401);
r=await save({title:'T',exercises:[ex()]});
assert.equal(r.status,401,'save Hevy 401 -> 401 not_connected');
assert.equal((await r.json()).error,'not_connected');
assert.match(r.headers.get('Set-Cookie')||'',/Max-Age=0/);
fetchImpl=async()=>jsonRes({error:'routine limit reached for free accounts'},400);
r=await save({title:'T',exercises:[ex()]});
assert.equal(r.status,409,'limit still 409');

// ---- (1) Exercises: stale cache served unauthenticated, never 401 ----
const cachedBody={exercises:[{id:'1',title:'Bench Press (Barbell)',muscle:'chest',thumb:null}],
  count:1,withThumbs:0,complete:true,cached_at:Date.now()-7*86400e3};
globalThis.caches={default:{
  match:async()=>jsonRes(cachedBody),
  put:async()=>{}}};
fetchImpl=async()=>{throw new Error('must not fetch unauthenticated');};
r=await exercisesGet(ctx('https://x/api/exercises'));
assert.equal(r.status,200,'stale/bare cached library served without a session');
assert.equal((await r.json()).exercises.length,1);
r=await exercisesGet(ctx('https://x/api/exercises?refresh=1'));
assert.equal(r.status,200,'refresh without session still serves cache, never 401');
// Truly cold cache + no session -> 401 not_connected.
globalThis.caches={default:{match:async()=>undefined,put:async()=>{}}};
r=await exercisesGet(ctx('https://x/api/exercises'));
assert.equal(r.status,401);
assert.equal((await r.json()).error,'not_connected');
// Cold cache + session + Hevy 401 -> pass-through with cookie cleared.
fetchImpl=async()=>jsonRes({error:'unauthorized'},401);
r=await exercisesGet(authed('https://x/api/exercises'));
assert.equal(r.status,401);
assert.match(r.headers.get('Set-Cookie')||'',/Max-Age=0/);
// Cold cache + session + Hevy down -> JSON 502.
fetchImpl=async()=>{throw new Error('down');};
r=await exercisesGet(authed('https://x/api/exercises'));
assert.equal(r.status,502);
assert.equal((await r.json()).error,'hevy_error');

console.log('PASS: qa api/history regressions');
