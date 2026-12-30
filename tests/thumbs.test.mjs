import assert from 'node:assert';
import {publicTemplates} from '../functions/api/exercises.js';

const out=publicTemplates([
  {id:'A',title:'Lateral Raise (Dumbbell)',is_custom:false,
   thumbnail_url:'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/lateral.jpg'},
  {id:'B',title:'My custom move',is_custom:true,
   thumbnail_url:'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/custom.jpg'},
  {id:'C',title:'No image',thumbnail_url:null},
  {id:'D',title:'Bad host',thumbnail_url:'https://evil.example.com/x.jpg'},
]);
assert.equal(out.length,3,'custom exercises are never served');
assert.equal(out[0].thumb,'https://d2l9nsnmtah87f.cloudfront.net/exercise-thumbnails/lateral.jpg');
assert.equal(out[1].thumb,null);
assert.equal(out[2].thumb,null,'non-CloudFront thumbnails rejected');
assert.deepEqual(publicTemplates(null),[]);
console.log('thumbs ok');
