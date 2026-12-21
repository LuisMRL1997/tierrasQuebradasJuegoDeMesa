// Carga los módulos de interfaz y sus acciones para el entorno heredado.
module.exports = async function loadCampViews() {
  const modules = await Promise.all([
    require('./creator-views.cjs')(),
    import('../../js/systems/camp-actions.mjs'),
    import('../../js/ui/camp.mjs'),
    import('../../js/ui/camp-party.mjs'),
    import('../../js/ui/camp-shop.mjs'),
    import('../../js/ui/camp-inventory.mjs'),
  ]);
  return Object.assign({}, ...modules);
};
