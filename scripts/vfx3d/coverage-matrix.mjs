// Genera docs/vfx-3d-cobertura.md a partir de los catálogos, para que la matriz no se desfase.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { S } from '../../js/data/abilities.mjs';
import { createGameEffects, skillSources } from '../../js/vfx3d/catalog.mjs';

const titles = {
  aruspice: 'Teurgo', conjurador: 'Zahorí', evocador: 'Hechicero', arcanista: 'Arcanista',
  barbaro: 'Bárbaro', encantador: 'Encantador', mistico: 'Místico', universal: 'Acciones universales y armas'
};
const levels = {
  specific: 'Específico', composed: 'Composición', generic: 'Genérico', pending: 'Pendiente'
};
const step = (value, anchor) => `${value.component}@${value.anchor ?? anchor}`;
const list = (values = [], anchor) => values.map(value => step(value, anchor)).join(' + ') || '—';
const cell = value => String(value).replaceAll('|', '\\|');

export function coverageMatrix() {
  const registry = createGameEffects();
  const lines = [
    '# Cobertura de efectos por habilidad',
    '',
    'Archivo generado con `node scripts/vfx3d/coverage-matrix.mjs`; no editarlo a mano.',
    'La arquitectura, los niveles y las limitaciones están en [vfx-3d.md](vfx-3d.md).'
  ];
  for (const [owner, source] of Object.entries(skillSources)) {
    const ids = Object.keys(source);
    const totals = Object.entries(levels)
      .map(([level, label]) => `${label.toLowerCase()}: ${ids.filter(id => source[id].coverage === level).length}`);
    lines.push('', `## ${titles[owner]} (${ids.length})`, '', `${totals.join(' · ')}.`, '',
      '| ID | Habilidad | Objetivo | Nivel | Cuerpo (laboratorio) | Preparación | Trayecto | Impacto |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const id of ids) {
      const effect = registry.get(id);
      const row = [`\`${id}\``, S[id][0], S[id][1], levels[effect.coverage], effect.body ?? 'cast',
        list(effect.cast, 'hand_r'), effect.travel ? step(effect.travel, 'hand_r') : '—', list(effect.impact, 'chest')];
      lines.push(`| ${row.map(cell).join(' | ')} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('../../docs/vfx-3d-cobertura.md', import.meta.url), coverageMatrix());
}
