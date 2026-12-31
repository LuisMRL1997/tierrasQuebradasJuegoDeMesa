// En un borrador nuevo, la primera técnica aprendida debe ser una ofensiva inicial
// si el catálogo de la clase lo pide. Los héroes guardados no quedan bloqueados.
export function needsInitialOffense(player, key, catalog, rank, rules) {
  if (!rules || player.id || (player.level??1)!==1) return false;
  const offenses=catalog.filter(k=>rules.categories('skill',k).includes('initialOffense'));
  return offenses.length>0 && !offenses.includes(key) && !offenses.some(k=>rank(player,k)>0);
}

// Qué le falta a un héroe para empezar. Lo comparten el creador, el inicio de campaña y el servidor.
export function createCreationRequirements({ rules, remaining, hasLearned, initialTalent, canWeapon,
  classSkills, rank, wisdomFree, skillName }) {
  // Una clase solo exige ofensiva inicial cuando su catálogo marca alguna, sea cual sea la escuela elegida.
  function initialOffenses(player) {
    const catalog = classSkills(player);
    return rules.keys('skill').filter(key =>
      rules.categories('skill', key).includes('initialOffense') && catalog.includes(key));
  }

  function issues(player) {
    const list = [];
    const add = (step, code, message) => list.push({ step, code, message });
    const points = remaining(player);
    if (points) add(1, 'ATTRIBUTES', `Repartir ${points} puntos`);
    if (!hasLearned(player)) add(2, 'SKILL', 'Aprender habilidad');
    const offenses = initialOffenses(player);
    if (offenses.length && !offenses.some(key => rank(player, key) > 0)) {
      add(2, 'INITIAL_OFFENSE', `Aprender una ofensiva inicial: ${offenses.map(skillName).join(', ')}`);
    }
    if (!initialTalent(player)) add(3, 'TALENT', 'Elegir talento');
    if (!canWeapon(player, player.weapon)) add(4, 'WEAPON', 'Revisar el arma');
    return list;
  }

  // Avisos que no impiden empezar.
  function warnings(player) {
    const points = wisdomFree(player);
    return points > 0 ? [`Quedan ${points} puntos de habilidad sin gastar: puedes reservarlos.`] : [];
  }

  return Object.freeze({ issues, warnings });
}
