// Constructores puros de HTML para cada sección del asistente de creación.
// No mutan el estado de partida ni importan el motor.
import { BUILD_CATEGORIES } from '../data/progression-categories.mjs';
import {
  STEP_LABELS,
  STEP_SUBTITLES,
  cardIconSvg,
  formatDeltaValue,
  paginateList
} from './creator-cards.mjs';
import { classThemeAttributes } from '../data/class-themes.mjs';

export function renderStepper({ order, currentStep, missingSteps, escape: e }) {
  const activePos = order.indexOf(currentStep);
  const items = order.map((step, pos) => {
    const isCurrent = step === currentStep;
    const isDone = !isCurrent && pos < activePos && !missingSteps.has(step);
    const num = pos + 1;
    const stateClass = isCurrent ? 'is-active' : isDone ? 'is-done' : '';
    return `<button type="button" class="creator-step-node ${stateClass}" data-jump-step="${step}" aria-label="${num}. ${e(STEP_LABELS[step])}" aria-current="${isCurrent ? 'step' : 'false'}">
      <span class="creator-step-dot" aria-hidden="true">${isDone ? '✓' : num}</span>
      <span class="creator-step-label">${e(STEP_LABELS[step])}</span>
    </button>`;
  }).join('');
  return `<nav class="creator-stepper" aria-label="Pasos de creación">
    <span class="creator-stepper__caption">Paso ${activePos + 1} / ${order.length} · ${e(STEP_SUBTITLES[currentStep])}</span>
    ${items}
  </nav>`;
}

export function renderRoster({ party, heroIndex, classes, portraits, missingByHero, escape: e }) {
  const slots = [];
  for (let idx = 0; idx < 4; idx++) {
    const member = party[idx];
    if (member) {
      const mClass = classes[member.cls];
      const active = idx === heroIndex;
      const ready = missingByHero[idx].length === 0;
      const thumb = portraits[member.cls]?.[member.portrait - 1] || '';
      const heroLabel = member.name || 'Aprendiz';
      const level = member.level || 1;
      const actions = party.length > 1
        ? `<div class="roster-actions">
            <button type="button" class="roster-action-btn" data-move-hero="${idx},-1" aria-label="Subir a ${e(heroLabel)}" title="Subir posición" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="roster-action-btn" data-move-hero="${idx},1" aria-label="Bajar a ${e(heroLabel)}" title="Bajar posición" ${idx === party.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="roster-action-btn roster-action-btn--danger" data-remove-hero="${idx}" aria-label="Eliminar a ${e(heroLabel)}" title="Eliminar integrante">✕</button>
          </div>`
        : '';
      slots.push(`<div class="roster-row ${active ? 'is-active' : ''}" ${classThemeAttributes(member)}>
        <button type="button" class="roster-slot" data-hero="${idx}" aria-pressed="${active}">
          <span class="roster-avatar"><img src="${e(thumb)}" alt=""></span>
          <span class="roster-slot__text">
            <strong>${idx + 1}. ${e(heroLabel)}</strong>
            <small>${e(mClass.name)} · Nivel ${level}</small>
          </span>
          <span class="roster-dot ${ready ? 'is-ready' : 'is-pending'}" title="${ready ? 'Listo' : 'Decisiones pendientes'}"></span>
        </button>
        ${actions}
      </div>`);
    } else if (idx === party.length) {
      slots.push(`<button type="button" class="roster-slot roster-slot--add" data-add-hero>
        <span class="roster-add-emblem" aria-hidden="true">+</span>
        <span class="roster-slot__text">
          <strong>Añadir héroe</strong>
          <small>Seleccionar explorador</small>
        </span>
      </button>`);
    } else {
      slots.push(`<div class="roster-slot roster-slot--empty" aria-hidden="true">
        <span class="roster-empty-emblem">○</span>
        <span class="roster-slot__text">
          <strong>${idx + 1}. Vacío</strong>
          <small>Ranura disponible</small>
        </span>
      </div>`);
    }
  }

  return `<section class="roster-card" aria-label="Integrantes de la expedición">
    <h2 class="roster-card__title">Tu expedición <span>(${party.length} / 4)</span></h2>
    <div class="roster-list">${slots.join('')}</div>
  </section>`;
}

export function renderSidebar({
  party, heroIndex, classes, portraits, deltas, attrData, skillCount, chosenTalent, gearData, sidebarOpen, escape: e
}) {
  const hero = party[heroIndex];
  const clsDef = classes[hero.cls];
  const name = hero.name || 'Aprendiz';
  const primary = deltas.filter(d => d.primary);
  const changed = deltas.filter(d => d.delta !== 0);
  const primaryIcons = { hp: '♥', fv: '◆', dmg: '⚔' };
  const primaryPills = primary.map(d => {
    const deltaClass = d.delta > 0 ? 'is-up' : d.delta < 0 ? 'is-down' : '';
    const valueText = formatDeltaValue(d.base, d.delta);
    return `<span class="sheet-pill sheet-pill--${d.key} ${deltaClass}" title="Base ${d.base} → Actual ${d.current}">
      <span class="sheet-pill__icon" aria-hidden="true">${primaryIcons[d.key] || ''}</span>
      <b>${valueText}</b> ${e(d.label)}
    </span>`;
  }).join('');

  const impactRows = changed.map(d => {
    const sign = d.delta > 0 ? `+${d.delta}` : `−${Math.abs(d.delta)}`;
    const tone = d.delta > 0 ? 'is-up' : 'is-down';
    return `<div class="impact-row impact-row--${d.key}">
      <span>${e(d.label)}</span>
      <strong class="impact-val ${tone}">${d.base} <em>${sign}</em> <small>(= ${d.current})</small></strong>
    </div>`;
  }).join('');

  const slots = gearData.slots.map(slot => `<div class="sheet-gear__slot" data-sheet-slot="${e(slot.slotKey)}">
    <dt>${cardIconSvg(slot.slotKey)}<span>${e(slot.label)}</span></dt>
    <dd><strong>${e(slot.name)}</strong><span>${e(slot.costText)}</span></dd>
  </div>`).join('');

  const attrBars = attrData.rows.map(row => {
    const val = hero.attrs[row.index] || 0;
    const pips = Array.from({ length: 5 }, (_, k) => `<i class="${k < val ? 'is-filled' : ''}"></i>`).join('');
    return `<div class="sheet-attr-row">
      <span>${e(row.name)}</span>
      <span class="sheet-pips" aria-hidden="true">${pips}</span>
      <b>${val} / 5</b>
    </div>`;
  }).join('');

  const pic = portraits[hero.cls]?.[hero.portrait - 1] || '';
  return `<aside class="creator-sidebar ${sidebarOpen ? 'is-open' : ''}">
    <button type="button" class="sidebar-mobile-toggle" id="toggleSidebar" aria-controls="creatorSheet" aria-expanded="${sidebarOpen}">
      <img src="${e(pic)}" alt="">
      <span><strong>${e(name)}</strong> · ${e(clsDef.name)}</span>
      <span class="sidebar-mobile-pill">Ficha</span>
    </button>
    <article class="paper-sheet" id="creatorSheet" aria-labelledby="heroCaption" ${classThemeAttributes(hero)}>
      <div class="paper-sheet__portrait"><img src="${e(pic)}" alt=""></div>
      <div class="paper-sheet__eyebrow">Ficha de expedición · ${e(clsDef.name)}</div>
      <h2 id="heroCaption" title="${e(name)}">${e(name)}</h2>
      <div class="sheet-pills">${primaryPills}</div>
      <div class="sidebar-scroll" role="region" aria-label="Equipo, impacto y atributos de la ficha" tabindex="0">
        <section class="impact-card" aria-label="Impacto de tus elecciones">
          <div class="impact-card__title">IMPACTO EN EL PERSONAJE</div>
          ${impactRows || '<p class="impact-empty">Aún sin modificaciones respecto a la ficha base. Reparte atributos o elige equipo para ver el incremento.</p>'}
          <div class="impact-tags">
            <span>Habilidades: <b>${skillCount}</b></span>
            <span>Talento: <b>${e(chosenTalent || 'Pendiente')}</b></span>
          </div>
        </section>
        <section class="sheet-gear" aria-labelledby="sheetGearTitle">
          <h3 id="sheetGearTitle" class="sheet-attrs__title">Equipo inicial</h3>
          <dl>${slots}</dl>
        </section>
        <section class="sheet-attrs" aria-label="Atributos asignados">
          <div class="sheet-attrs__title">ATRIBUTOS</div>
          ${attrBars}
        </section>
      </div>
    </article>
  </aside>`;
}

function helpButton({ title, tag = '', body = '', escape: e }) {
  return `<button type="button" class="card-help-btn" data-card-info-title="${e(title)}" data-card-info-tag="${e(tag)}" data-card-info-body="${e(body)}" aria-label="Información sobre ${e(title)}" title="Ver información">?</button>`;
}

export function renderIdentityStep({ hero, classes, portraits, appearanceOptions = '', escape: e }) {
  const selectedClass = classes[hero.cls];
  const loreIntro = selectedClass.loreIntro || selectedClass.lore;
  const loreDetails = [
    ['Faceta oscura', selectedClass.darkAspect],
    ['Riesgo', selectedClass.overexertion]
  ].filter(([, text]) => text);
  const classCards = Object.entries(classes).map(([key, cls]) => {
    const selected = hero.cls === key;
    const thumb = portraits[key]?.[0] || '';
    const infoBody = [cls.role, cls.lore || cls.desc].filter(Boolean).join('\n\n');
    return `<div class="class-card-wrap">
      <button type="button" class="class-card ${selected ? 'is-selected' : ''}" data-pick-class="${e(key)}" aria-pressed="${selected}" ${classThemeAttributes(key)}>
        <div class="class-card__head">
          <img src="${e(thumb)}" alt="">
          <div>
            <strong>${e(cls.name)}</strong>
          </div>
        </div>
      </button>
      ${helpButton({ title: cls.name, tag: cls.energyTitle || cls.energy, body: infoBody, escape: e })}
    </div>`;
  }).join('');

  const portraitList = (portraits[hero.cls] || []).map((src, idx) => {
    const num = idx + 1;
    const selected = hero.portrait === num;
    return `<button type="button" class="portrait-card ${selected ? 'is-selected' : ''}" data-pick-portrait="${num}" aria-pressed="${selected}">
      <img src="${e(src)}" alt="">
      <span>Retrato ${String(num).padStart(2, '0')}</span>
    </button>`;
  }).join('');

  return `<div class="creator-section">
      <label class="creator-field-label" for="heroName">Nombre del personaje</label>
      <div class="name-row">
        <input id="heroName" maxlength="28" value="${e(hero.name)}" autocomplete="off">
        <button type="button" id="genName" class="btn-secondary">Generar nombre</button>
      </div>
    </div>
    ${appearanceOptions}
    <div class="creator-section">
      <div class="creator-field-label">Selección de Clase</div>
      <div class="class-grid">${classCards}</div>
    </div>
    <section class="creator-section class-codex" ${classThemeAttributes(hero)} aria-labelledby="classCodexTitle">
      <h2 id="classCodexTitle">Códice de clase: ${e(selectedClass.name)}</h2>
      <p class="class-codex__source">${e(selectedClass.energyTitle || selectedClass.energy)} · ${e(selectedClass.role)}</p>
      ${loreIntro ? `<p>${e(loreIntro)}</p>` : ''}
      ${loreDetails.length ? `<dl>${loreDetails.map(([label, text]) => `<div><dt>${label}</dt><dd>${e(text)}</dd></div>`).join('')}</dl>` : ''}
    </section>
    <div class="creator-section">
      <div class="creator-field-label">Selección de Retrato</div>
      <div class="portrait-grid-cards">${portraitList}</div>
    </div>`;
}

export function renderAttributesStep({ hero, heroIndex, attrData, escape: e }) {
  const spent = 5 - attrData.remaining;
  const gems = Array.from({ length: 5 }, (_, k) => `<i class="gem-pip ${k < attrData.remaining ? 'is-lit' : ''}"></i>`).join('');
  const cards = attrData.rows.map(row => {
    const val = hero.attrs[row.index] || 0;
    const active = val > 0;
    return `<article class="attr-card ${active ? 'is-active' : ''}">
      <div class="attr-card__head">
        <strong>${e(row.name)}</strong>
        <div class="attr-card__right">
          <span class="attr-card__cap">${val} / 5</span>
          ${helpButton({ title: row.name, tag: `Atributo · ${val} / 5`, body: row.desc, escape: e })}
        </div>
      </div>
      <div class="attr-card__controls">
        <button type="button" data-alloc="${e(row.minusAttr)}" aria-label="Reducir ${e(row.name)}" ${row.minusDisabled ? 'disabled' : ''}>−</button>
        <div class="attr-card__value">${row.valueHtml}</div>
        <button type="button" data-alloc="${e(row.plusAttr)}" aria-label="Aumentar ${e(row.name)}" ${row.plusDisabled ? 'disabled' : ''}>+</button>
      </div>
    </article>`;
  }).join('');

  const masteryRow = attrData.rows[8];
  return `<div class="reserve-banner">
      <div class="reserve-banner__info">
        <span class="reserve-banner__eyebrow">RESERVA DE PUNTOS DISPONIBLES</span>
        <div class="reserve-banner__row">
          <strong>${attrData.remaining} / 5 PUNTOS</strong>
          <span class="gem-track" aria-hidden="true">${gems}</span>
          <small>${spent} asignados</small>
        </div>
      </div>
      <button type="button" class="btn-secondary" data-reset="${heroIndex}">Reiniciar puntos</button>
    </div>
    <div class="attr-grid">${cards}</div>
    ${masteryRow ? `<div class="creator-tip"><strong>Maestría de clase:</strong> ${e(masteryRow.desc)}</div>` : ''}`;
}

function buildFilters(cards) {
  const has = build => cards.some(card => card.build === build);
  const categories = Object.entries(BUILD_CATEGORIES)
    .filter(([key]) => cards.some(card => card.categories?.includes(key)))
    .map(([key, label]) => [`category:${key}`, label]);
  return [
    ...(has('recommended') ? [['recommended', 'Recomendadas']] : []),
    ...(has('discarded') ? [['discarded', 'Descartadas']] : []),
    ...categories
  ];
}

export function renderSkillsStep({
  hero,
  clsDef,
  skillData,
  filtered,
  filterKey,
  page,
  pageSize,
  points,
  escape: e
}) {
  const repertoireHtml = skillData.repertoireHtml || '';
  if (!skillData.cards.length) {
    return `<div class="creator-empty-card"><p>${e(skillData.emptyNotice || 'Elige primero tu especialización para desbloquear técnicas.')}</p></div>${repertoireHtml}`;
  }
  const filters = [
    ['all', `Todas (${skillData.cards.length})`],
    ['available', 'Disponibles'],
    ['learned', 'Aprendidas'],
    ['ult', 'Definitivas']
  ];
  if (hero.cls === 'aruspice') {
    filters.splice(3, 0, ['virtue', 'Virtud'], ['sin', 'Pecado']);
  }
  filters.push(...buildFilters(skillData.cards));
  const filterButtons = filters.map(([key, label]) =>
    `<button type="button" class="filter-pill ${filterKey === key ? 'is-active' : ''}" data-skill-filter="${key}">${e(label)}</button>`
  ).join('');

  const paged = paginateList(filtered, page, pageSize);
  const cardsHtml = paged.items.map(item => {
    const iconKind = item.tag === 'Definitiva' ? 'ult' : item.tag === 'Pecado' ? 'sin' : item.tag === 'Virtud' ? 'virtue' : 'skill';
    const infoBody = [item.desc, item.status ? `Estado: ${item.status}` : ''].filter(Boolean).join('\n\n');
    return `<article class="choice-card ${item.learned ? 'is-learned' : ''}" data-build="${e(item.build || 'neutral')}" style="--class:${e(clsDef.color)}">
      <div class="choice-card__banner">
        <span class="choice-card__icon">${cardIconSvg(iconKind)}</span>
        <div class="choice-card__banner-right">
          <span class="choice-card__badge">${e(item.badge)}</span>
          ${helpButton({ title: item.name, tag: item.badge, body: infoBody, escape: e })}
        </div>
      </div>
      <div class="choice-card__body">
        <h3>${e(item.name)}</h3>
        <p class="choice-card__summary">${e(item.desc)}</p>
        <div class="choice-card__meta">${e(item.status)}</div>
        ${item.notesHtml || ''}
      </div>
      <div class="choice-card__actions">${item.actions}</div>
    </article>`;
  }).join('');

  return `<div class="choice-toolbar">
      <div class="filter-pills" role="group" aria-label="Filtrar habilidades">${filterButtons}</div>
      <div class="resource-pill"><strong>${points} PA</strong> disponibles</div>
    </div>
    ${cardsHtml ? `<div class="choice-grid">${cardsHtml}</div>` : '<div class="creator-empty-card"><p>No hay habilidades en esta categoría.</p></div>'}
    <div class="choice-pager">
      <button type="button" id="older" class="btn-secondary" ${paged.page ? '' : 'disabled'}>← Anterior</button>
      <span>Mostrando ${paged.startIndex}–${paged.endIndex} de ${paged.total} · Página ${paged.page + 1} de ${paged.totalPages}</span>
      <button type="button" id="newer" class="btn-secondary" ${paged.page + 1 < paged.totalPages ? '' : 'disabled'}>Siguiente →</button>
    </div>
    ${repertoireHtml}`;
}

export function renderTalentsStep({
  clsDef,
  talentData,
  filtered,
  filterKey,
  page,
  pageSize,
  repertoireHtml = '',
  escape: e
}) {
  const filters = [
    ['all', `Todos (${talentData.cards.length})`],
    ['available', 'Disponibles'],
    ['learned', 'Elegido'],
    ...buildFilters(talentData.cards)
  ];
  const filterButtons = filters.map(([key, label]) =>
    `<button type="button" class="filter-pill ${filterKey === key ? 'is-active' : ''}" data-talent-filter="${key}">${e(label)}</button>`
  ).join('');
  const badgeSummary = talentData.badges.join(' · ') || '1 talento disponible';

  const paged = paginateList(filtered, page, pageSize);
  const cardsHtml = paged.items.map(item => {
    const ranksHtml = item.ranks.map(text => `<div class="choice-card__rank">${e(text)}</div>`).join('');
    const infoBody = [item.desc, ...item.ranks].filter(Boolean).join('\n');
    return `<article class="choice-card ${item.learned ? 'is-learned' : ''}" data-build="${e(item.build || 'neutral')}" style="--class:${e(clsDef.color)}">
      <div class="choice-card__banner">
        <span class="choice-card__icon">${cardIconSvg('talent')}</span>
        <div class="choice-card__banner-right">
          <span class="choice-card__badge">${item.learned ? 'Elegido' : 'Talento pasivo'}</span>
          ${helpButton({ title: item.name, tag: item.learned ? 'Talento elegido' : 'Talento pasivo', body: infoBody, escape: e })}
        </div>
      </div>
      <div class="choice-card__body">
        <h3>${e(item.name)}</h3>
        <p class="choice-card__summary">${e(item.desc)}</p>
        ${ranksHtml}
        ${item.notesHtml || ''}
      </div>
      <div class="choice-card__actions">${item.buttonHtml}</div>
    </article>`;
  }).join('');

  return `<div class="choice-toolbar">
      <div class="filter-pills" role="group" aria-label="Filtrar talentos">${filterButtons}</div>
      <div class="resource-pill"><strong>${e(badgeSummary)}</strong></div>
    </div>
    ${cardsHtml ? `<div class="choice-grid">${cardsHtml}</div>` : '<div class="creator-empty-card"><p>No hay talentos en esta categoría.</p></div>'}
    <div class="choice-pager">
      <button type="button" id="older" class="btn-secondary" ${paged.page ? '' : 'disabled'}>← Anterior</button>
      <span>Mostrando ${paged.startIndex}–${paged.endIndex} de ${paged.total} · Página ${paged.page + 1} de ${paged.totalPages}</span>
      <button type="button" id="newer" class="btn-secondary" ${paged.page + 1 < paged.totalPages ? '' : 'disabled'}>Siguiente →</button>
    </div>
    ${repertoireHtml}`;
}

export function renderGearStep({ gearData, stats, escape: e }) {
  const expandedSlot = gearData.slots.find(slot => slot.expanded && slot.optionsHtml);
  const slotLabels = {
    armor: 'Cambiar armadura ⇄',
    weapon: 'Cambiar arma ⇄',
    offhand: 'Equipar objeto ⇄'
  };
  const slotCards = gearData.slots.map(slot => {
    const btnText = slot.expanded ? 'Cerrar opciones ▴' : slotLabels[slot.slotKey] || 'Cambiar ⇄';
    return `<article class="gear-slot-card ${slot.expanded ? 'is-expanded' : ''}">
      <div class="gear-slot-card__banner gear-slot-card__banner--${e(slot.slotKey)}">
        <span class="gear-slot-card__tag">${e(slot.label.toUpperCase())}</span>
        <div class="choice-card__banner-right">
          <span class="gear-slot-card__icon">${cardIconSvg(slot.slotKey)}</span>
          ${helpButton({ title: slot.name, tag: `${slot.label} · Coste ${slot.costText}`, body: slot.detail || 'Sin equipo en esta ranura.', escape: e })}
        </div>
      </div>
      <div class="gear-slot-card__body">
        <h3>${e(slot.name)}</h3>
        <p class="choice-card__summary">${e(slot.detail)}</p>
        <span class="cost-chip">Coste: ${e(slot.costText)}</span>
      </div>
      <div class="gear-slot-card__actions">
        <button type="button" class="${slot.slotKey === 'offhand' && !slot.disabled ? 'btn-primary-soft' : 'btn-secondary'}" data-gear-open="${e(slot.openAttr)}" aria-expanded="${slot.expanded}" ${slot.disabled ? 'disabled' : ''}>${e(btnText)}</button>
      </div>
    </article>`;
  }).join('');

  return `<div class="gear-top-bar">
      <div class="reserve-banner reserve-banner--compact">
        <div class="reserve-banner__info">
          <span class="reserve-banner__eyebrow">${e(gearData.strengthStrong || 'FUERZA DE EQUIPO')}</span>
          <small>${e(gearData.strengthSmall)}</small>
        </div>
      </div>
      <div class="gear-stats-summary">
        <strong>Daño básico: ${stats.dmg} · P/D: ${stats.armor || 0} / ${stats.dur || 0}</strong>
        <small>PS ${stats.hp} · FV ${stats.fv} · Acciones ${stats.actions}</small>
      </div>
    </div>
    <div class="gear-slot-grid">${slotCards}</div>
    ${expandedSlot ? `<section class="gear-drawer" aria-label="Opciones de ${e(expandedSlot.label)}"><h4>Opciones de ${e(expandedSlot.label)}</h4>${expandedSlot.optionsHtml}</section>` : ''}
    <div class="creator-tip">Desequipar devuelve los puntos de Fuerza. El coste total se deduce de tu capacidad de Fuerza de equipo.</div>`;
}

export function renderReviewStep({
  title,
  party,
  heroIndex,
  classes,
  portraits,
  attrData,
  skillData,
  talentData,
  gearData,
  problems,
  warnings = [],
  escape: e
}) {
  const hero = party[heroIndex];
  const clsDef = classes[hero.cls];
  const pic = portraits[hero.cls]?.[hero.portrait - 1] || '';
  const allocated = attrData.rows
    .filter(r => (hero.attrs[r.index] || 0) > 0)
    .map(r => `<span><strong>${e(r.name)}:</strong> ${hero.attrs[r.index]}</span>`)
    .join('');
  const learnedSkills = skillData.cards.filter(c => c.learned);
  const chosenTalents = talentData.cards.filter(c => c.learned);

  const problemList = problems.length
    ? `<div class="review-alerts" role="region" aria-label="Decisiones pendientes">
        <div class="review-alerts__title">Decisiones pendientes antes de iniciar:</div>
        <div class="review-alerts__list">
          ${problems.map(v => `<button type="button" class="alert-fix-btn" data-fix="${v.j},${v.step}">${e(party[v.j].name || 'Aprendiz')} · ${e(v.label)} →</button>`).join('')}
        </div>
      </div>`
    : '';

  const gearMini = gearData.slots.map(slot => `<div class="review-gear-mini">
      <span class="review-gear-mini__icon">${cardIconSvg(slot.slotKey)}</span>
      <div>
        <strong>${e(slot.name)}</strong>
        <small>${e(slot.label)} · ${e(slot.costText)}</small>
      </div>
    </div>`).join('');

  return `<div class="expedition-name-bar">
      <label for="campaignName">Nombre de la expedición:</label>
      <input id="campaignName" maxlength="48" value="${e(title)}" autocomplete="off">
    </div>
    ${problemList}
    ${warnings.map(warning => `<p class="build-reserve" role="status">${e(warning)}</p>`).join('')}
    <div class="review-grid">
      <article class="review-card">
        <div class="review-card__head"><strong>Identidad</strong><button type="button" class="link-edit" data-jump-step="0">Editar ✎</button></div>
        <div class="review-id-row">
          <img src="${e(pic)}" alt="">
          <div><strong>${e(hero.name || 'Aprendiz')} (${e(clsDef.name)})</strong><small>${e(clsDef.role)}</small></div>
        </div>
      </article>
      <article class="review-card">
        <div class="review-card__head"><strong>Atributos</strong><button type="button" class="link-edit" data-jump-step="1">Editar ✎</button></div>
        <div class="review-kv-list">${allocated || '<small>Sin puntos asignados aún.</small>'}</div>
        <div class="review-card__foot">Puntos asignados: ${5 - attrData.remaining} / 5</div>
      </article>
      <article class="review-card">
        <div class="review-card__head"><strong>Habilidades</strong><button type="button" class="link-edit" data-jump-step="2">Editar ✎</button></div>
        <div class="review-kv-list">${learnedSkills.map(s => `<span><strong>${e(s.name)}</strong> · ${e(s.badge)}</span>`).join('') || '<small class="is-warn">Ninguna habilidad aprendida.</small>'}</div>
        <div class="review-card__foot ${learnedSkills.length ? 'is-ok' : 'is-warn'}">${learnedSkills.length ? `${learnedSkills.length} aprendida(s)` : 'Pendiente'}</div>
      </article>
      <article class="review-card">
        <div class="review-card__head"><strong>Talentos</strong><button type="button" class="link-edit" data-jump-step="3">Editar ✎</button></div>
        <div class="review-kv-list">${chosenTalents.map(t => `<span><strong>${e(t.name)}</strong> · ${e(t.desc)}</span>`).join('') || '<small class="is-warn">Ningún talento elegido.</small>'}</div>
      </article>
      <article class="review-card review-card--wide">
        <div class="review-card__head"><strong>Equipo</strong><button type="button" class="link-edit" data-jump-step="4">Editar ✎</button></div>
        <div class="review-gear-row">${gearMini}</div>
        <div class="review-card__foot">${e(gearData.strengthStrong)}</div>
      </article>
    </div>`;
}
