// Conservative beginner starting ranges by movement family, in kg.
// Guidance only: the weight field stays empty, the user chooses.
// Ranges assume a healthy adult new to the movement; the UI labels
// them as a starting point, not medical advice.
const RULES = [
  [/leg press|hack squat/, [40, 80]],
  [/lunge|split squat|step up|goblet/, [4, 12]],
  [/deadlift|squat|hip thrust/, [20, 40]],
  [/bench press|chest press|overhead press|shoulder press|row|pulldown|pull up|chin up/, [15, 30]],
  [/leg extension|leg curl|calf|abduction|adduction|kickback|glute bridge|back extension/, [10, 25]],
  [/fly|crossover|pec deck|butterfly|face pull|pushdown|extension|skullcrusher|curl|raise|shrug|kickback/, [2, 8]],
];
const BODYWEIGHT = /push up|dip|plank|crunch|sit up|burpee|pull up|chin up|mountain climber|box jump|battle rope|kickback on floor|clamshell|frog pump|glute bridge$|hip thrust$/;

export function beginnerRange(title) {
  const t = String(title || '').toLowerCase();
  if (!t) return null;
  if (BODYWEIGHT.test(t) && !/assisted|weighted/.test(t)) return { bodyweight: true };
  // One dumbbell across the hips is a total load, not per hand.
  if (/hip thrust|glute bridge/.test(t) && /\(dumbbell\)/.test(t))
    return { minKg: 10, maxKg: 30, perHand: false };
  // Dumbbell variants are per-hand and lighter than barbell totals.
  const dumbbell = /\(dumbbell\)/.test(t);
  for (const [re, range] of RULES) {
    if (re.test(t)) {
      const [lo, hi] = dumbbell ? [Math.max(2, range[0] / 2), Math.max(4, range[1] / 2)] : range;
      return { minKg: lo, maxKg: hi, perHand: dumbbell };
    }
  }
  return { minKg: 5, maxKg: 15, perHand: dumbbell };
}
