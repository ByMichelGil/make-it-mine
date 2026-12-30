// Back after a break: conservative scaling of the user's last workout.
// Pure functions, no network, so they can be unit tested in Node.

export const BREAKS = {
  week:  { label: 'About a week',    factor: 0.9, dropSet: false },
  weeks: { label: '2–3 weeks',       factor: 0.8, dropSet: true },
  month: { label: 'A month or more', factor: 0.7, dropSet: true },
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
