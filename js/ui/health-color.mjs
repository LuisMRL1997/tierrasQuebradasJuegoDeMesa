// Color de las barras de vida según los PS que quedan, igual en el tablero 3D y en las fichas.
export const HEALTH_COLORS = Object.freeze({
  full: '#2f9bff', high: '#39e75f', half: '#ffd426', low: '#ff3b30'
});

export function healthColor(hp, max) {
  if (hp >= max) return HEALTH_COLORS.full;
  const ratio = hp / max;
  if (ratio > 0.5) return HEALTH_COLORS.high;
  return ratio > 0.25 ? HEALTH_COLORS.half : HEALTH_COLORS.low;
}
