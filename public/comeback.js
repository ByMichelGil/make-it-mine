// Back after a break: conservative scaling of the user's last workout.
// Pure functions, no network, so they can be unit tested in Node.

export const BREAKS = {
  week:  { label: '90% of last loads', labelEs: '90% de tus últimos pesos',    factor: 0.9, dropSet: false, whyEn: 'A short break costs little strength, so we keep about 90% of your last loads and let the first session feel easy.', whyEs: 'Una pausa corta quita poca fuerza, así que conservamos cerca del 90% de tus últimos pesos y la primera sesión se siente suave.' },
  weeks: { label: '80% of last loads', labelEs: '80% de tus últimos pesos',       factor: 0.8, dropSet: true, whyEn: 'After a few weeks away, strength is mostly still there but tolerance is not, so we use about 80% and one set fewer on bigger exercises.', whyEs: 'Tras unas semanas de pausa, la fuerza casi sigue ahí pero la tolerancia no, así que usamos cerca del 80% y una serie menos en los ejercicios grandes.' },
  month: { label: '70% of last loads', labelEs: '70% de tus últimos pesos', factor: 0.7, dropSet: true, whyEn: 'A month or more away means rebuilding, so we start near 70% with one set fewer and let you climb back over the next sessions.', whyEs: 'Un mes o más de pausa significa reconstruir, así que empezamos cerca del 70% con una serie menos y subes de nuevo en las próximas sesiones.' },
};

// Floor to the plate below so a deload always actually reduces the load,
// even for light weights where rounding could land back on the same number.
export const roundToPlate = kg => Math.floor(kg / 2.5) * 2.5;

const LB_PER_KG = 2.20462;
// Scale in the unit the user reads: a lbs user gets lb steps, not
// 2.5 kg steps converted into odd numbers.
//
// Light loads need small steps: flooring to 2.5 kg turned 5 kg at
// "90%" into 2.5 kg (50%) and anything <= 2.5 kg into 0 kg \u2014 a
// weighted exercise silently saved as weight_kg: 0. Under 10 kg the
// step is 0.5 kg (5 kg at 90% -> 4.5 kg, 3 kg at 80% -> 2 kg); under
// ~25 lb the step is 1 lb. The result is never 0 unless the last load
// was 0/null, and is strictly below the last load whenever a step
// below it exists above zero. At/above 10 kg the 2.5 kg plate floor
// is unchanged.
export function scaledWeight(lastWeight, factor, unit = 'kg') {
  if (lastWeight == null || !Number.isFinite(lastWeight)) return null;
  if (lastWeight <= 0) return 0;
  const f = Number.isFinite(factor) && factor > 0 ? factor : 0.8;
  // Nearest real step, strictly below the last load, never 0.
  // Flooring to a 2.5 kg plate turned 10 kg at "90%" into 7.5 kg
  // (75%) and broke every promised percentage in the 10-40 kg range.
  // Steps: 0.5 kg under 10, 1 kg under 40, 2.5 kg at/above 40.
  if (unit === 'lb') {
    const lastLb = lastWeight * LB_PER_KG;
    const step = lastLb >= 100 ? 5 : lastLb >= 25 ? 2.5 : 1;
    let lb = Math.round(lastLb * f / step) * step;
    if (lb >= lastLb) lb = Math.floor((lastLb - step) / step + 1e-9) * step;
    if (lb <= 0) lb = lastLb > step ? step : lastLb; // never 0; equal only if no step below exists
    return Math.round(lb / LB_PER_KG * 100) / 100;
  }
  const step = lastWeight < 10 ? 0.5 : lastWeight < 40 ? 1 : 2.5;
  let kg = Math.round(lastWeight * f / step) * step;
  if (kg >= lastWeight) kg = Math.floor((lastWeight - step) / step + 1e-9) * step;
  if (kg <= 0) kg = lastWeight > step ? step : lastWeight;
  return Math.round(kg * 100) / 100;
}

// exercises: [{templateId, title, sets, reps, weightKg}] from the last workout.
// Returns new rows with scaled weightKg/sets plus the originals for display.
export function scaleWorkout(exercises, breakKey, unit = 'kg') {
  const b = BREAKS[breakKey] || BREAKS.weeks;
  return (exercises || []).map(ex => {
    const lastWeight = ex.weightKg ?? null;
    const lastSets = Math.max(1, parseInt(ex.sets) || 3);
    let weightKg = lastWeight == null ? null
      : scaledWeight(lastWeight, b.factor, unit);
    const sets = b.dropSet && lastSets >= 4 ? lastSets - 1 : lastSets;
    return {
      templateId: ex.templateId || null,
      title: ex.title || 'Exercise',
      // Timed/distance rows have no reps: keep null instead of
      // inventing 10, and carry their structure through untouched.
      reps: ex.reps == null ? null : Math.max(1, parseInt(ex.reps) || 10),
      sets, weightKg, lastSets, lastWeight,
      structure: ex.structure || null,
      durationSeconds: ex.durationSeconds ?? null,
      distanceMeters: ex.distanceMeters ?? null,
      note: ex.note || null,
    };
  });
}

export function comebackTitle(workoutTitle, lang = 'en') {
  const base = String(workoutTitle || '').trim();
  const head = lang === 'es' ? 'Volví después de una pausa' : 'Back after a break';
  return base ? `${head} — ${base}` : head;
}

// The break length is detected from the last workout's date, never asked:
// the app already knows when the user last trained, so a "how long were
// you away?" question only invites a wrong answer. Calendar days, so a
// workout yesterday evening counts as yesterday, not "0 days".
export function daysSinceWorkout(date, now = new Date()) {
  const then = new Date(date);
  if (!date || Number.isNaN(then.getTime())) return null;
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((startOfDay(now) - startOfDay(then)) / 86400000);
  return Math.max(0, days);
}

// Scaling tier for a detected break. Under 3 days is not a break at all:
// scaling down makes little sense, so the UI says so honestly and offers
// an older workout as the base, or scaling anyway as a manual override
// (illness or injury can make the date understate the real break).
export function breakTierForDays(days) {
  if (days == null || !Number.isFinite(days)) return null;
  if (days < 3) return 'recent';
  if (days <= 10) return 'week';
  if (days <= 27) return 'weeks';
  return 'month';
}

export function detectBreak(date, now = new Date()) {
  const days = daysSinceWorkout(date, now);
  const tier = breakTierForDays(days);
  return {
    days,
    tier,
    recent: tier === 'recent',
    factor: tier && BREAKS[tier] ? BREAKS[tier].factor : null,
  };
}

// Short exercise preview for the workout picker, so two workouts with
// the same title (Chest 27 days ago vs Chest 85 days ago) can be told
// apart by what they actually contained. Equipment suffixes in
// parentheses are dropped to keep the line short; variants are never
// grouped or hidden.
export function workoutExercisePreview(exercises, max = 4) {
  const names = (exercises || [])
    .map(ex => String(ex?.title || '').replace(/\s*\([^)]*\)\s*$/, '').trim())
    .filter(Boolean);
  return { names: names.slice(0, max), more: Math.max(0, names.length - max) };
}
