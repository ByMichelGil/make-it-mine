// Visible routine counter before saving. Hevy's free plan allows 4
// routines; the API does not tell us whether an account is Pro, so a
// count above 4 is reported neutrally ("N routines saved") and never
// as a Pro claim. Unknown count (not connected / fetch failed) shows
// nothing rather than guessing.
export function routineCounterText(count, lang = 'en') {
  if (count == null || !Number.isFinite(count) || count < 0) return null;
  const n = Math.trunc(count);
  if (n > 4) {
    return lang === 'es'
      ? n + ' rutinas guardadas en Hevy.'
      : n + ' routines saved in Hevy.';
  }
  const left = 4 - n;
  if (lang === 'es') {
    return n + ' de 4 rutinas gratis usadas'
      + (left === 0 ? ': no queda espacio para guardar otra.'
        : left === 1 ? ': queda espacio para 1 más.'
        : ': queda espacio para ' + left + ' más.');
  }
  return n + ' of 4 free routines used'
    + (left === 0 ? ' — no room to save another.'
      : left === 1 ? ' — room for 1 more.'
      : ' — room for ' + left + ' more.');
}
