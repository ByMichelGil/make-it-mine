// Visible routine counter before saving. Hevy's free plan allows 4
// routines, but the API does not tell us whether an account is Pro, so
// the copy must never claim a free plan or a hard limit for an account
// that may be Pro: state the count, state the free-account rule as a
// conditional fact, and only warn conditionally at/over 4. Unknown
// count (not connected / fetch failed) shows nothing rather than
// guessing.
//
// API for the integrator:
//   routineCounterText(count, lang)      -> string | null (unchanged
//                                           signature; neutral copy)
//   routineLimitWarningText(count, lang) -> string | null (conditional
//                                           warning, non-null at >= 4)
//   routineCounterState(count, lang)     -> null | {count, freeLimit,
//     atOrOverFreeLimit, overFreeLimit, text, warningText}
export const FREE_ROUTINE_LIMIT = 4;

export function routineCounterState(count, lang = 'en') {
  if (count == null || !Number.isFinite(count) || count < 0) return null;
  const n = Math.trunc(count);
  const es = lang === 'es';
  const text = es
    ? n + ' rutinas guardadas en Hevy. Las cuentas gratis guardan hasta 4.'
    : n + ' routines saved in Hevy. Free accounts hold up to 4.';
  const warningText = n < FREE_ROUTINE_LIMIT ? null : (es
    ? 'Ya tienes ' + n + ' rutinas guardadas en Hevy. Las cuentas gratis guardan hasta 4: si tu cuenta es gratis, borra una rutina en Hevy antes de guardar otra, o p\u00e1sate a Hevy Pro. Si ya tienes Hevy Pro, puedes seguir guardando.'
    : 'You already have ' + n + ' routines saved in Hevy. Free accounts hold up to 4, so if this is a free account, delete a routine in Hevy before saving another, or upgrade to Hevy Pro. If you already have Hevy Pro, you can keep saving.');
  return {
    count: n,
    freeLimit: FREE_ROUTINE_LIMIT,
    atOrOverFreeLimit: n >= FREE_ROUTINE_LIMIT,
    overFreeLimit: n > FREE_ROUTINE_LIMIT,
    text,
    warningText,
  };
}

export function routineCounterText(count, lang = 'en') {
  const state = routineCounterState(count, lang);
  return state ? state.text : null;
}

export function routineLimitWarningText(count, lang = 'en') {
  const state = routineCounterState(count, lang);
  return state ? state.warningText : null;
}
