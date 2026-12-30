// Weight units: defaulting and gym-realistic display rounding.
// Pure functions, no DOM, so they can be unit tested in Node.

export const LB_PER_KG = 2.20462;

// Time zones that mean the user is physically in the US. A phone set to
// English (US) in Adelaide still reports en-US as its language, so the
// language alone must never decide pounds — Michel in Australia got lbs
// that way. Region comes from the time zone when we have it.
const US_TIMEZONES = new Set([
  'America/New_York','America/Chicago','America/Denver','America/Phoenix',
  'America/Los_Angeles','America/Anchorage','Pacific/Honolulu',
  'America/Detroit','America/Indiana/Indianapolis','America/Boise',
  'America/Juneau','America/Sitka','America/Nome','America/Menominee',
  'America/North_Dakota/Center','America/Kentucky/Louisville',
  'America/Puerto_Rico','Pacific/Guam','America/St_Thomas',
]);

// A stored choice always wins. Otherwise pounds only for a clearly US
// locale: en-US language AND a US time zone (or no time zone signal).
export function defaultUnit({stored, languages, timeZone} = {}) {
  if (stored === 'kg' || stored === 'lb') return stored;
  const langs = (languages && languages.length ? languages : []).map(String);
  const usLanguage = langs.some(l => /^en[-_]US\b/i.test(l));
  if (!usLanguage) return 'kg';
  if (!timeZone) return 'lb';
  return US_TIMEZONES.has(timeZone) ? 'lb' : 'kg';
}

// Display rounding to increments that exist in a gym: kg to 0.5,
// lbs to 2.5 (5 once the load is heavy). No 33.1 lb ever again.
export function displayWeight(kg, unit) {
  if (kg == null || !Number.isFinite(kg)) return '';
  if (unit === 'lb') {
    const lb = kg * LB_PER_KG;
    const step = lb >= 100 ? 5 : 2.5;
    return Math.round(lb / step) * step;
  }
  return Math.round(kg * 2) / 2;
}

export function parseWeight(value, unit) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return null;
  return unit === 'lb' ? Math.round(n / LB_PER_KG * 100) / 100 : n;
}
