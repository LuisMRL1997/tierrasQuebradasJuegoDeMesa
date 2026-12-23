// Carga los módulos de interfaz y sus acciones para el entorno heredado.
module.exports = async function loadCampViews() {
  const modules = await Promise.all([
    require('./creator-views.cjs')(),
    import('../../js/systems/camp-actions.mjs'),
    import('../../js/ui/camp.mjs'),
    import('../../js/ui/view-context.mjs'),
    import('../../js/ui/camp-party.mjs'),
    import('../../js/ui/camp-shop.mjs'),
    import('../../js/ui/camp-inventory.mjs'),
    import('../../js/ui/combat-tiles.mjs'),
    import('../../js/ui/combat-overlays.mjs'),
    import('../../js/ui/combat-markers.mjs'),
    import('../../js/ui/manual.mjs'),
    import('../../js/ui/battle-render-pipeline.mjs'),
    import('../../js/ui/battle-scene.mjs'),
    import('../../js/ui/legacy-creator-view.mjs'),
    import('../../js/ui/unit-card.mjs'),
    import('../../js/ui/combat-info.mjs'),
    import('../../js/ui/combat-panels.mjs'),
  ]);
  return Object.assign({}, ...modules);
};
