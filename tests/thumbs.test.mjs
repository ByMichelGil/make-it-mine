import assert from 'node:assert';
import {publicTemplates} from '../functions/api/exercises.js';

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
console.log('thumbs ok');
