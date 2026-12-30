import {normalize} from './parser.js';

// Resolve a parsed exercise title to a Hevy template.
// 1. Exact normalized title match.
// 2. Fallback: templates whose title is the parsed title plus one
//    parenthetical equipment suffix, e.g. "Leg Press" ->
//    "Leg Press (Machine)". Only when exactly one such template
//    exists; ambiguous cases stay unresolved so the user picks.
// 3. Fallback: equipment word in the other position, e.g. parsed
//    "Hip Thrust (Dumbbell)" against a library that calls it
//    "Dumbbell Hip Thrust" (or the reverse). Hevy mixes both
//    conventions ("Dumbbell Row", "Dumbbell Step Up" vs
//    "Bench Press (Dumbbell)"), and the exact title of some
//    dumbbell variants is unverified, so this covers both without
//    guessing: only a unique candidate resolves.
// Never substring/contains matching: that silently swaps exercises.
const EQUIPMENT=['dumbbell','barbell','machine','cable','kettlebell'];
function equipmentVariants(title){
  const variants=new Set();
  const suffix=String(title).match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if(suffix&&EQUIPMENT.includes(normalize(suffix[2])))
    variants.add(normalize(suffix[2])+' '+normalize(suffix[1]));
  const words=normalize(title).split(' ');
  if(words.length>1&&EQUIPMENT.includes(words[0]))
    variants.add(words.slice(1).join(' ')+' '+words[0]);
  return variants;
}
export function resolveTemplate(title, templates){
  if(!title||!templates?.length) return null;
  const q=normalize(title);
  const exact=templates.find(t=>normalize(t.title)===q);
  if(exact) return exact;
  const suffix=templates.filter(t=>{
    const m=String(t.title).match(/^(.*?)\s*\([^()]*\)\s*$/);
    return m && normalize(m[1])===q;
  });
  if(suffix.length===1) return suffix[0];
  const variants=equipmentVariants(title);
  if(variants.size){
    const moved=templates.filter(t=>variants.has(normalize(t.title)));
    if(moved.length===1) return moved[0];
  }
  return null;
}
