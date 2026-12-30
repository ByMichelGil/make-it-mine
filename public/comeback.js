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

// exercises: [{templateId, title, sets, reps, weightKg}] from the last workout.
// Returns new rows with scaled weightKg/sets plus the originals for display.
export function scaleWorkout(exercises, breakKey) {
  const b = BREAKS[breakKey] || BREAKS.weeks;
  return (exercises || []).map(ex => {
    const lastWeight = ex.weightKg ?? null;
    const lastSets = Math.max(1, parseInt(ex.sets) || 3);
    let weightKg = lastWeight == null ? null
      : Math.max(0, roundToPlate(lastWeight * b.factor));
    if (weightKg != null && lastWeight > 0 && weightKg >= lastWeight)
      weightKg = Math.max(0, lastWeight - 2.5);
    const sets = b.dropSet && lastSets >= 4 ? lastSets - 1 : lastSets;
    return {
      templateId: ex.templateId || null,
      title: ex.title || 'Exercise',
      reps: Math.max(1, parseInt(ex.reps) || 10),
      sets, weightKg, lastSets, lastWeight,
    };
  });
}

export function comebackTitle(workoutTitle) {
  const base = String(workoutTitle || '').trim();
  return base ? `Back after a break — ${base}` : 'Back after a break';
}
