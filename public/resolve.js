import {normalize} from './parser.js';

// Resolve a parsed exercise title to a Hevy template.
// 1. Exact normalized title match.
// 2. Fallback: templates whose title is the parsed title plus one
//    parenthetical equipment suffix, e.g. "Leg Press" ->
//    "Leg Press (Machine)". Only when exactly one such template
//    exists; ambiguous cases stay unresolved so the user picks.
// Never substring/contains matching: that silently swaps exercises.
export function resolveTemplate(title, templates){
  if(!title||!templates?.length) return null;
  const q=normalize(title);
  const exact=templates.find(t=>normalize(t.title)===q);
  if(exact) return exact;
  const suffix=templates.filter(t=>{
    const m=String(t.title).match(/^(.*?)\s*\([^()]*\)\s*$/);
    return m && normalize(m[1])===q;
  });
  return suffix.length===1 ? suffix[0] : null;
}
