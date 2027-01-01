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
    .filter(h=>h&&h.title&&Number(h.weight_kg)>0&&sameFamily(title,h.title)
      &&normalize(h.title)!==normalize(title));
  if(!candidates.length) return null;
  candidates.sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')));
  return candidates[0];
}

// Rep-aware load suggestion from one history entry (the shape
// aggregateHistory returns). Pure: the caller renders reasonCode in
// its own language and never has to re-derive the maths.
//
// suggestLoad(entry, {reps, repMax}) -> null when there is no usable
// history at all, otherwise:
//   {weightKg, reasonCode, lastWeightKg, lastReps, targetReps,
//    adjustmentPct, previousWeighted}
// reasonCode is one of:
//   'last_time'                 same load as last time
//   'hit_top_of_range'          last reps reached repMax: +2.5%,
//                               plate-rounded (only progression path)
//   'more_reps_than_last_time'  target reps exceed last reps: load
//                               reduced 2.5% per extra rep, capped
//                               at -10%, rounded to a plate step
//   'most_recent_bodyweight'    newest session was bodyweight:
//                               weightKg is null and any older
//                               weighted load is reported only as
//                               previousWeighted, never suggested
// A 0 kg history entry never suggests 0 kg.
export function ageDaysOf(date, now = new Date()) {
  const then = new Date(date);
  if (!date || Number.isNaN(then.getTime())) return null;
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(then)) / 86400000));
}
// Staleness decay, same tiers as Back after a break but per exercise:
// a load from months ago is never suggested at the same weight, and
// never progressed. 28-90 days: 90%. 91-180: 80%. Over 180: 70%.
export function decayForAge(ageDays) {
  if (ageDays == null || ageDays <= 27) return 1;
  if (ageDays <= 90) return 0.9;
  if (ageDays <= 180) return 0.8;
  return 0.7;
}
// Gym-realistic step by load: 0.5 kg under 10, 1 kg under 40 (the
// 10-40 kg range where a 2.5 kg plate step ate the whole +2.5%),
// 2.5 kg at/above 40.
export function stepForLoad(w) { return w < 10 ? 0.5 : w < 40 ? 1 : 2.5; }
export function suggestLoad(entry, target = {}, now = new Date()) {
  if (!entry || typeof entry !== 'object') return null;
  const lastReps = Number.isFinite(entry.reps) ? entry.reps : null;
  const repMax = Number.isFinite(target?.repMax) ? target.repMax : null;
  // Effective target for the rep adjustment is the low end of the
  // range (the load must let the user reach at least that many reps);
  // repMax alone is used when no low end is given.
  const targetReps = Number.isFinite(target?.reps) ? target.reps : repMax;
  if (entry.bodyweight || entry.weight_kg == null || !(Number(entry.weight_kg) > 0)) {
    if (entry.bodyweight) {
      return { weightKg: null, reasonCode: 'most_recent_bodyweight',
        lastWeightKg: null, lastReps, targetReps, adjustmentPct: 0,
        previousWeighted: entry.previousWeighted || null };
    }
    return null;
  }
  const w = Number(entry.weight_kg);
  const step = stepForLoad(w);
  const ageDays = ageDaysOf(entry.date, now);
  const decay = decayForAge(ageDays);
  const base = { lastWeightKg: w, lastReps, targetReps, previousWeighted: null,
    ageDays, lastDate: entry.date || null, decayFactor: decay };
  const finish = (kg, reasonCode, adjustmentPct) => {
    if (decay < 1) {
      // Soften by age: nearest step to the decayed load, strictly
      // below the old load, never 0, never heavier than last time.
      let soft = Math.round(w * decay / step) * step;
      if (soft >= w) soft = w - step;
      if (soft <= 0) soft = w > step ? step : w;
      return { ...base, weightKg: Math.round(soft * 100) / 100,
        reasonCode: 'stale_history',
        adjustmentPct: Math.round((soft / w - 1) * 1000) / 10 };
    }
    return { ...base, weightKg: Math.round(kg * 100) / 100, reasonCode,
      adjustmentPct: Math.round((kg / w - 1) * 1000) / 10 };
  };
  // Progression only when the top of the prescribed range was hit.
  if (decay >= 1 && repMax != null && lastReps != null && lastReps >= repMax) {
    // +2.5% rounded to a real step, with a minimum one-step rise so
    // light loads actually progress (7.5 kg hit-top used to stay 7.5).
    let up = Math.round(w * 1.025 / step + 1e-6) * step;
    if (up <= w) up = w + step;
    return finish(up, 'hit_top_of_range', 2.5);
  }
  if (targetReps != null && lastReps != null && targetReps > lastReps) {
    const extra = targetReps - lastReps;
    const pct = -Math.min(10, 2.5 * extra);
    let kg = Math.round(w * (1 + pct / 100) / step) * step; // nearest plate step
    if (kg >= w) kg = Math.floor((w - step) / step + 1e-9) * step;
    if (kg <= 0) kg = w > step ? step : w; // never suggest 0 kg
    return finish(kg, 'more_reps_than_last_time', pct);
  }
  return finish(w, 'last_time', 0);
}
