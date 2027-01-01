// Jan 1 audit regressions: staleness, honest rounding, snapshot,
// silent-drop cluster, hero honesty.
import assert from 'node:assert';
import fs from 'node:fs';
import {suggestLoad,decayForAge} from '../public/history.js';
import {scaledWeight} from '../public/comeback.js';
import {encodeShareState,decodeShare,captionBlock} from '../public/creator.js';
const now=new Date('2027-01-01T12:00:00');
const entry=(days,w=50,reps=10)=>({weight_kg:w,reps,bodyweight:false,
  date:new Date(now-days*86400000).toISOString()});
// Fresh hit-top progresses; stale never progresses, softens by age.
assert.equal(suggestLoad(entry(2),{reps:8,repMax:10},now).weightKg,52.5);
let s=suggestLoad(entry(137),{reps:8,repMax:10},now);
assert.equal(s.reasonCode,'stale_history');assert.equal(s.decayFactor,0.8);
assert.equal(s.weightKg,40);assert.ok(s.ageDays>=136);
s=suggestLoad(entry(200,20),{reps:10},now);
assert.equal(s.decayFactor,0.7);assert.equal(s.weightKg,14);
s=suggestLoad(entry(40,20),{reps:10},now);
assert.equal(s.decayFactor,0.9);assert.equal(s.weightKg,18);
assert.equal(decayForAge(27),1);
// Light progression actually rises one step.
assert.equal(suggestLoad(entry(1,7.5,12),{reps:10,repMax:12},now).weightKg,8);
assert.equal(suggestLoad(entry(1,20,12),{reps:10,repMax:12},now).weightKg,21);
// Honest comeback rounding in 10-40kg range.
assert.equal(scaledWeight(10,0.9,'kg'),9);
assert.equal(scaledWeight(11,0.9,'kg'),10);
assert.equal(scaledWeight(15,0.8,'kg'),12);
assert.equal(scaledWeight(27.5,0.9,'kg'),25);
for(const w of [10,12.5,17.5,22.5,27.5,40])
  for(const f of [0.9,0.8,0.7]){
    const kg=scaledWeight(w,f,'kg');
    assert.ok(kg>0&&kg<w,`${w}@${f}->${kg}`);
    assert.ok(Math.abs(kg/w-f)<=0.06,`${w}@${f}->${kg} close to promised %`);
  }
// Snapshot: official thumbs only, substantial, app titles covered.
const lib=JSON.parse(fs.readFileSync(new URL('../public/library.json',import.meta.url)));
assert.ok(lib.exercises.length>=300);
assert.ok(lib.exercises.every(x=>x.thumb.startsWith('https://pump-app.s3.eu-west-2.amazonaws.com/')));
for(const t of ['Lat Pulldown (Cable)','Dumbbell Row','Bench Press (Barbell)','Hip Thrust (Barbell)'])
  assert.ok(lib.exercises.some(x=>x.title===t),t+' in snapshot');
// Closest + perSide + distance survive share round-trip.
const enc=encodeShareState({title:'X',rows:[{title:'Lateral Raise (Dumbbell)',raw:'vuelta',sets:3,reps:10,repMax:12,perSide:true,closestFrom:'vuelta al mundo',structure:{type:'distance',meters:400}}]});
const dec=decodeShare(enc.payload||enc.encoded||enc);
const rows=(dec.state||dec.data||dec).rows;
assert.equal(rows[0].closestFrom,'vuelta al mundo');
assert.equal(rows[0].perSide,true);
assert.equal(rows[0].structure.distanceMeters,400);
// Caption names unrecognised rows.
const cap=captionBlock({title:'X',rows:[{title:null,raw:'ejercicio raro',sets:3,reps:10}],link:'L',lang:'es'});
assert.ok(cap.includes('ejercicio raro'));
// Hero shows rep range for the 50 -> 52.5 progression.
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
assert.ok(html.includes('4x8-10')&&html.includes('heroStrip'),'compact strip keeps rep-range context');
assert.ok(!html.includes('Tú pegas')&&!html.includes('You paste'),'big hero block labels removed');
assert.ok(html.includes('loadSnapshot')&&html.includes('/library.json'));
assert.ok(html.includes('untouchedMuscles'));
console.log('audit1ene PASS');
