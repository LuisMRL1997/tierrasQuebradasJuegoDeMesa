// Las clases pueden declarar ofensivas y apoyos iniciales. No bloquea guardados anteriores.
const isInitial = (key,rules) => rules.categories('skill',key)
  .some(category => category === 'initialOffense' || category === 'initialSupport');
export const initialSkillLabel = (catalog,rules) => catalog.some(key =>
  rules.categories('skill',key).includes('initialSupport')) ? 'habilidad inicial' : 'ofensiva inicial';

export function needsInitialSkill(player,key,catalog,rank,rules) {
  if (!rules || player.id || (player.level??1)!==1) return false;
  const initial = catalog.filter(k=>isInitial(k,rules));
  return initial.length>0 && !initial.includes(key) && !initial.some(k=>rank(player,k)>0);
}

// Qué le falta a un héroe para empezar. Lo comparten el creador, el inicio de campaña y el servidor.
export function createCreationRequirements({ rules, remaining, hasLearned, initialTalent, canWeapon,
  classSkills, rank, wisdomFree, skillName }) {
  const initialChoices = player => classSkills(player).filter(key => isInitial(key,rules));

  function issues(player) {
    const list = [];
    const add = (step, code, message) => list.push({ step, code, message });
    const points = remaining(player);
    if (points) add(1, 'ATTRIBUTES', `Repartir ${points} puntos`);
    if (!hasLearned(player)) add(2, 'SKILL', 'Aprender habilidad');
    const initial = initialChoices(player);
    if (initial.length && !initial.some(key => rank(player,key)>0)) {
      add(2, 'INITIAL_OFFENSE', `Aprender una ${initialSkillLabel(initial,rules)}: ${initial.map(skillName).join(', ')}`);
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
