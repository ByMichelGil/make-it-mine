// Back after a break: conservative scaling of the user's last workout.
// Pure functions, no network, so they can be unit tested in Node.

export const BREAKS = {
  week:  { label: 'About a week', labelEs: 'Cerca de una semana',    factor: 0.9, dropSet: false, whyEn: 'A week away costs little strength, so we keep about 90% of your last loads and let the first session feel easy.', whyEs: 'Una semana de pausa quita poca fuerza, así que conservamos cerca del 90% de tus últimos pesos y la primera sesión se siente suave.' },
  weeks: { label: '2–3 weeks', labelEs: '2 o 3 semanas',       factor: 0.8, dropSet: true, whyEn: 'After 2–3 weeks, strength is mostly still there but tolerance is not, so we use about 80% and one set fewer on bigger exercises.', whyEs: 'Tras 2 o 3 semanas, la fuerza casi sigue ahí pero la tolerancia no, así que usamos cerca del 80% y una serie menos en los ejercicios grandes.' },
  month: { label: 'A month or more', labelEs: 'Un mes o más', factor: 0.7, dropSet: true, whyEn: 'A month or more away means rebuilding, so we start near 70% with one set fewer and let you climb back over the next sessions.', whyEs: 'Un mes o más de pausa significa reconstruir, así que empezamos cerca del 70% con una serie menos y subes de nuevo en las próximas sesiones.' },
};

// Floor to the plate below so a deload always actually reduces the load,
// even for light weights where rounding could land back on the same number.
export const roundToPlate = kg => Math.floor(kg / 2.5) * 2.5;

const LB_PER_KG = 2.20462;
// Scale in the unit the user reads: a lbs user gets 2.5 lb steps
// (5 lb when heavy), not 2.5 kg steps converted into odd numbers.
function scaledWeight(lastWeight, factor, unit) {
  if (unit === 'lb') {
    const lastLb = lastWeight * LB_PER_KG;
    const step = lastLb >= 100 ? 5 : 2.5;
    let lb = Math.floor(lastLb * factor / step) * step;
    if (lb >= lastLb) lb = Math.max(0, Math.floor((lastLb - step) / step) * step);
    return Math.round(lb / LB_PER_KG * 100) / 100;
  }
  let kg = Math.max(0, roundToPlate(lastWeight * factor));
  if (lastWeight > 0 && kg >= lastWeight) kg = Math.max(0, lastWeight - 2.5);
  return kg;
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
      reps: Math.max(1, parseInt(ex.reps) || 10),
      sets, weightKg, lastSets, lastWeight,
    };
  });
}

export function comebackTitle(workoutTitle, lang = 'en') {
  const base = String(workoutTitle || '').trim();
  const head = lang === 'es' ? 'Volví después de una pausa' : 'Back after a break';
  return base ? `${head} — ${base}` : head;
}
