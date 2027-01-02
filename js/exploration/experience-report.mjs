import { groupExperience, partialExperience, XP_PER_LEVEL } from '../campaign/experience.mjs';

export function experienceReport(document, game, entry) {
  if (entry.quest) return [];
  const partial = partialExperience(game);
  const summary = document.createElement('p');
  summary.textContent = `Experiencia: +${entry.xp} para cada personaje (total ${groupExperience(game)}). Nivel del grupo: ${entry.level}.`;
  const label = document.createElement('label');
  label.textContent = `${partial}/${XP_PER_LEVEL} XP · Faltan ${XP_PER_LEVEL - partial} XP para el siguiente nivel.`;
  const progress = document.createElement('progress');
  progress.max = XP_PER_LEVEL;
  progress.value = partial;
  label.append(progress);
  const lines = [summary, label];
  if (entry.levels > 0) {
    const leveled = document.createElement('strong');
    leveled.textContent = `¡Subida de nivel! +${entry.levels}. Revisa tus puntos de atributo, talentos y decisiones en Personajes.`;
    lines.push(leveled);
  }
  return lines;
}
