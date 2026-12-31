// Conservative beginner starting ranges by movement family, in kg.
// Guidance only: the weight field stays empty, the user chooses.
// Ranges assume a healthy adult new to the movement; the UI labels
// them as a starting point, not medical advice.
//
// Sanity rules:
// - Cardio / mobility / unknown movements get NO kg range (null):
//   inventing "5-15 kg" for Running or Yoga is false guidance.
// - Assisted dip/pull-up: the kg on the machine is assistance, and
//   more assistance means easier \u2014 the opposite of a load. Returned
//   as {bodyweight:true, assisted:true, ...} with no load range.
// - Weighted pull-up/chin-up/dip: a beginner adds no load, so no
//   added-load range; bodyweight first.
// - Dumbbell bench/shoulder press ranges are per hand and genuinely
//   conservative for a true beginner.
const RULES = [
  [/leg press|hack squat/, [40, 80]],
  [/lunge|split squat|step up|goblet/, [4, 12]],
  [/deadlift|squat|hip thrust/, [20, 40]],
  [/bench press|chest press|overhead press|shoulder press|row|pulldown/, [15, 30]],
  [/leg extension|leg curl|calf|abduction|adduction|kickback|glute bridge|back extension/, [10, 25]],
  [/fly|crossover|pec deck|butterfly|face pull|pushdown|extension|skullcrusher|curl|raise|shrug/, [2, 8]],
];
const BODYWEIGHT = /push up|dip|plank|crunch|sit up|burpee|pull up|chin up|mountain climber|box jump|battle rope|kickback on floor|clamshell|frog pump|glute bridge$|hip thrust$/;
// No external load to suggest: cardio, mobility and class-style work.
const NO_LOAD = /running|\brun\b|jog|treadmill|walking|\bwalk\b|cycling|\bbike\b|elliptical|stair|rowing|rower|swimming|\bswim\b|yoga|pilates|stretch|mobility|meditation|breathing|dance|zumba|aerobic|cardio|hiit|jump rope|skipping/;

export function beginnerRange(title) {
  const t = String(title || '').toLowerCase().trim();
  if (!t) return null;
  if (NO_LOAD.test(t)) return null;
  // Assistance semantics: kg = help, more help = easier. Never present
  // it as a load range. assistanceRangeKg is for integrator copy that
  // explains the direction; minKg/maxKg stay null so nothing prefills.
  if (/\b(dip|pull up|chin up)\b.*\bassisted\b|\bassisted\b.*\b(dip|pull up|chin up)\b/.test(t))
    return { bodyweight: true, assisted: true, weighted: false,
      minKg: null, maxKg: null, perHand: false,
      assistanceRangeKg: [15, 35] };
  // Weighted bodyweight movements: beginners start with no added load.
  if (/\b(dip|pull up|chin up)\b.*\bweighted\b|\bweighted\b.*\b(dip|pull up|chin up)\b/.test(t))
    return { bodyweight: true, assisted: false, weighted: true,
      minKg: null, maxKg: null, perHand: false };
  if (BODYWEIGHT.test(t) && !/assisted|weighted/.test(t)) return { bodyweight: true };
  // One dumbbell across the hips is a total load, not per hand.
  if (/hip thrust|glute bridge/.test(t) && /\(dumbbell\)/.test(t))
    return { minKg: 10, maxKg: 30, perHand: false };
  const dumbbell = /\(dumbbell\)/.test(t);
  // Per-hand dumbbell pressing/rowing: conservative for a beginner
  // (the generic halving of barbell ranges gave 7.5-15 kg per hand).
  if (dumbbell && /bench press|chest press/.test(t))
    return { minKg: 5, maxKg: 10, perHand: true };
  if (dumbbell && /shoulder press|overhead press/.test(t))
    return { minKg: 2.5, maxKg: 7.5, perHand: true };
  if (dumbbell && /\brow\b/.test(t))
    return { minKg: 5, maxKg: 10, perHand: true };
  for (const [re, range] of RULES) {
    if (re.test(t)) {
      const [lo, hi] = dumbbell ? [Math.max(2, range[0] / 2), Math.max(4, range[1] / 2)] : range;
      return { minKg: lo, maxKg: hi, perHand: dumbbell };
    }
  }
  // Unknown movement: no invented range.
  return null;
}
