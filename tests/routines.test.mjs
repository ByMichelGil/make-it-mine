import assert from 'node:assert';
import {countRoutines} from '../functions/_routines.js';
// Realistic paginated fixture: page_count is pages, not routines.
const page1={page:1,page_count:2,routines:Array.from({length:10},(_,i)=>({id:'r'+(i+1),title:'Routine '+(i+1)}))};
const page2={page:2,page_count:2,routines:[{id:'r11',title:'Routine 11'},{id:'r12',title:'Routine 12'}]};
assert.equal(countRoutines([page1,page2]),12);
// Michel's case: 4 routines on one page.
assert.equal(countRoutines([{page:1,page_count:1,routines:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}]}]),4);
// Overlapping pages (account changed mid-fetch) must not double count.
assert.equal(countRoutines([page1,{page:2,page_count:2,routines:[{id:'r10'},{id:'r11'}]}]),11);
assert.equal(countRoutines([]),0);
assert.equal(countRoutines([{page:1,page_count:1,routines:[]}]),0);
console.log('routines tests PASS');
