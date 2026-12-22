// Carga de las vistas del creador para el motor de pruebas heredado.
module.exports = async function loadCreatorViews() {
  const modules = await Promise.all([
    import('../../js/ui/character-events.mjs'),
    import('../../js/systems/character-actions.mjs'),
    import('../../js/ui/legacy-navigation.mjs'),
    import('../../js/ui/equipment.mjs'),
    import('../../js/ui/talents.mjs'),
    import('../../js/ui/skills.mjs'),
    import('../../js/ui/attributes.mjs'),
  ]);
  return Object.assign({}, ...modules);
};
