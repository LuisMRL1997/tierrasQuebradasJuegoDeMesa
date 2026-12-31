// Se suma toda la contribución de arma antes de redondear una sola vez.
// Un área prevalece sobre el alcance de contacto (por ejemplo, un barrido).
export function scaleWeaponDamage(amount, close, area = false) {
  return Math.floor(Math.max(0, amount) / (area ? 4 : close ? 1 : 2));
}

// El daño directo forma parte del total, no es un segundo impacto.
// Penetración garantiza un mínimo de daño normal, limitado por el propio daño.
export function resolveProtectedDamage(total, protection, penetration = 0, direct = 0) {
  const damage = Math.max(0, total);
  const directDamage = Math.min(damage, Math.max(0, direct));
  const normal = damage - directDamage;
  return directDamage + Math.max(0, normal - Math.max(0, protection),
    Math.min(normal, Math.max(0, penetration)));
}

// Los argumentos numéricos históricos siguen siendo ignorar protección,
// no la nueva penetración; los perfiles permiten combinar ambos y daño directo.
export function damageProfile(value = 0) {
  return typeof value === 'number' ? { armorIgnore: value } : { ...value };
}
