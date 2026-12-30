import {normalize} from './parser.js';

// Movement-family fallback for load guidance. When the exact exercise
// has no history, find the most recent history entry for the same
// movement with different equipment or position, e.g. Squat (Barbell)
// -> Squat (Dumbbell), Lying Leg Curl -> Seated Leg Curl. The caller
// must present this as guidance only and never copy the weight across
// equipment.
const POSITION=/^(seated|lying|standing|incline|decline)\s+/;
export function movementKey(title){
  return normalize(String(title).replace(/\(.*?\)/g,' '))
    .replace(POSITION,'').trim();
}
function sameFamily(targetTitle, historyTitle){
  const a=movementKey(targetTitle), b=movementKey(historyTitle);
  if(!a||!b||a===b) return a===b && !!a;
  // Squat family: "squat" vs "goblet squat", "sumo squat", ...
  // Deadlift family: "deadlift" vs "sumo deadlift", ...
  if((' '+b).endsWith(' '+a)||(' '+a).endsWith(' '+b)) return true;
  // Shared final two words: "leg curl", "calf raise", "bench press".
  const aw=a.split(' '), bw=b.split(' ');
  return aw.length>=2&&bw.length>=2
    && aw.slice(-2).join(' ')===bw.slice(-2).join(' ');
}
export function findFamilyHistory(title, history){
  if(!title||!history) return null;
  const candidates=Object.values(history)
    .filter(h=>h&&h.title&&h.weight_kg!=null&&sameFamily(title,h.title)
      &&normalize(h.title)!==normalize(title));
  if(!candidates.length) return null;
  candidates.sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')));
  return candidates[0];
}
