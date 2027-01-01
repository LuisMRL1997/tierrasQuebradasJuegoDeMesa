// Preferencias de navegación de cada jugador: misión seguida y minimapa oculto. No guarda progreso.
const PREFIX = 'tq:navigation:v1';

export function createNavigationPreferences(getStorage, owner) {
  const key = `${PREFIX}:${owner}`;
  let value = { tracked: null, hidden: false };
  try {
    const saved = JSON.parse(getStorage().getItem(key));
    value = {
      tracked: typeof saved?.tracked === 'string' ? saved.tracked : null,
      hidden: saved?.hidden === true
    };
  } catch {
    // Sin almacenamiento o con un dato ilegible se parte de cero; al cambiar algo se avisa si no se guarda.
  }
  return {
    get tracked() { return value.tracked; },
    get hidden() { return value.hidden; },
    // Devuelve si ha quedado guardado; en la sesión se aplica igualmente.
    set(change) {
      value = { ...value, ...change };
      try {
        getStorage().setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    }
  };
}
