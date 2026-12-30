// Funciones puras de apoyo para el asistente de creación de personajes.
// Sin dependencias del motor ni acceso a estado global.

export const STEP_LABELS = [
  'Identidad',
  'Atributos',
  'Habilidades',
  'Talentos',
  'Equipo',
  'Revisión'
];

export const STEP_SUBTITLES = [
  'CONFIGURACIÓN INICIAL',
  'DISTRIBUCIÓN DE PUNTOS',
  'SELECCIÓN DE TÉCNICAS',
  'SELECCIÓN DE TALENTO',
  'EQUIPAMIENTO DEL EXPEDICIONARIO',
  'REVISIÓN Y RESUMEN DE INTEGRANTE'
];

const HERO_NAMES = {
  aruspice: ['Alba', 'Ciro', 'Miria', 'Soren', 'Nadia', 'Bael', 'Lira', 'Oren'],
  conjurador: ['Kael', 'Yara', 'Taro', 'Sila', 'Dorian', 'Vega', 'Ronan', 'Nora'],
  evocador: ['Elian', 'Selene', 'Cassian', 'Mael', 'Iris', 'Talia', 'Noel', 'Ariadna'],
  arcanista: ['Ada', 'Vesper', 'Lumen', 'Caelum', 'Nyx', 'Gael', 'Lyra', 'Thales'],
  barbaro: ['Bram', 'Kora', 'Torin', 'Ragnar', 'Freya', 'Dario', 'Hilda', 'Varek'],
  encantador: ['Bruno', 'Clara', 'Iker', 'Tess', 'Milo', 'Nadia', 'Félix', 'Sora'],
  mistico: ['Cora', 'Sable', 'Orfeo', 'Zara', 'Elias', 'Vespera', 'Noa', 'Juno']
};

const DELTA_SPECS = [
  { key: 'hp', label: 'PS', primary: true },
  { key: 'fv', label: 'FV', primary: true },
  { key: 'dmg', label: 'Daño', primary: true },
  { key: 'move', label: 'Mov.' },
  { key: 'actions', label: 'Acciones' },
  { key: 'armor', label: 'Protección' },
  { key: 'dur', label: 'Durabilidad' },
  { key: 'hpRegen', label: 'Regen. PS' },
  { key: 'regen', label: 'Regen. FV' },
  { key: 'general', label: 'Daño gral.' },
  { key: 'single', label: 'Ast. indiv.' },
  { key: 'area', label: 'Ast. área' },
  { key: 'relicSlots', label: 'Reliquias' },
  { key: 'saves', label: 'Salvamentos' }
];

export function stepOrderForClass(cls) {
  return cls === 'conjurador' ? [0, 1, 3, 2, 4, 5] : [0, 1, 2, 3, 4, 5];
}

export function buildBaselineHero(hero) {
  const zeroAttrs = Array.isArray(hero.attrs) ? hero.attrs.map(() => 0) : [];
  return {
    ...hero,
    level: hero.level || 1,
    attrs: zeroAttrs,
    weapon: 0,
    offhand: 'none',
    learned: {},
    talents: [],
    gear: {
      ...(hero.gear || {}),
      armor: 1,
      relics: []
    }
  };
}

export function computeStatDeltas(baseStats, currentStats) {
  if (!baseStats || !currentStats) {
    return [];
  }
  const items = [];
  for (const spec of DELTA_SPECS) {
    const base = Number(baseStats[spec.key] ?? 0);
    const current = Number(currentStats[spec.key] ?? 0);
    const delta = current - base;
    items.push({
      key: spec.key,
      label: spec.label,
      base,
      current,
      delta,
      primary: Boolean(spec.primary)
    });
  }
  return items;
}

export function formatDeltaValue(base, delta) {
  if (delta > 0) {
    return `${base} +${delta}`;
  }
  if (delta < 0) {
    return `${base} −${Math.abs(delta)}`;
  }
  return `${base}`;
}

export function generateHeroName(cls, random = Math.random) {
  const pool = HERO_NAMES[cls] || HERO_NAMES.barbaro;
  const pick = Math.floor(Math.max(0, Math.min(0.999999, random())) * pool.length);
  return pool[pick];
}

export function paginateList(items, page, pageSize) {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, page));
  const start = safePage * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    totalPages,
    total: items.length,
    startIndex: items.length ? start + 1 : 0,
    endIndex: Math.min(items.length, start + safeSize)
  };
}

export function filterSkillItems(items, filterKey) {
  if (!filterKey || filterKey === 'all') {
    return items;
  }
  const byBuild = filterByBuild(items, filterKey);
  if (byBuild) {
    return byBuild;
  }
  if (filterKey === 'learned') {
    return items.filter(item => item.learned);
  }
  if (filterKey === 'available') {
    return items.filter(item => item.canLearn);
  }
  if (filterKey === 'ult') {
    return items.filter(item => item.tag === 'Definitiva');
  }
  if (filterKey === 'virtue') {
    return items.filter(item => item.tag === 'Virtud');
  }
  if (filterKey === 'sin') {
    return items.filter(item => item.tag === 'Pecado');
  }
  return items;
}

export function filterTalentItems(items, filterKey) {
  if (!filterKey || filterKey === 'all') {
    return items;
  }
  const byBuild = filterByBuild(items, filterKey);
  if (byBuild) {
    return byBuild;
  }
  if (filterKey === 'learned') {
    return items.filter(item => item.learned);
  }
  if (filterKey === 'available') {
    return items.filter(item => !item.learned && item.canChoose);
  }
  return items;
}

export function cardIconSvg(kind) {
  const attrs = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  switch (kind) {
    case 'ult':
      return `<svg ${attrs}><polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.2 5.8 21 7.5 14 2 9.5 9 9 12 2"/></svg>`;
    case 'sin':
      return `<svg ${attrs}><path d="M12 3c3.5 4 6 7 6 10.5a6 6 0 1 1-12 0C6 10 8.5 7 12 3z"/><path d="M12 11v5"/></svg>`;
    case 'virtue':
      return `<svg ${attrs}><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/></svg>`;
    case 'talent':
      return `<svg ${attrs}><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M9.5 12.2 11.2 14l3.5-3.8"/></svg>`;
    case 'armor':
      return `<svg ${attrs}><path d="M12 3l7 3v5c0 5-3.2 8.7-7 10-3.8-1.3-7-5-7-10V6l7-3z"/></svg>`;
    case 'weapon':
      return `<svg ${attrs}><path d="M14.5 4.5 19.5 9.5 9 20H4v-5L14.5 4.5z"/><path d="M12 7l5 5"/></svg>`;
    case 'offhand':
      return `<svg ${attrs}><path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6.5a1.5 1.5 0 0 1 3 0V11M16 11V8.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1.5A5.5 5.5 0 0 1 6 14.5V11a1 1 0 0 1 1 0z"/></svg>`;
    default:
      return `<svg ${attrs}><path d="M4 19 19 4M14 4h5v5M5 12l7 7"/></svg>`;
  }
}

export function parseAttributesHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const badgeText = tpl.content.querySelector('.alloc .badge')?.textContent?.trim() || '0 / 5 disponibles';
  const remainingMatch = badgeText.match(/(\d+)/);
  const remaining = remainingMatch ? Number(remainingMatch[1]) : 0;
  const rows = [...tpl.content.querySelectorAll('.alloc-row')].map((row, index) => {
    const name = row.querySelector('strong')?.textContent?.trim() || '';
    const desc = row.querySelector('small')?.textContent?.trim() || '';
    const valueHtml = row.querySelector('b')?.innerHTML || '0';
    const buttons = row.querySelectorAll('[data-alloc]');
    const minus = buttons[0];
    const plus = buttons[1];
    return {
      index,
      name,
      desc,
      valueHtml,
      minusAttr: minus?.getAttribute('data-alloc') || '',
      minusDisabled: Boolean(minus?.hasAttribute('disabled')),
      plusAttr: plus?.getAttribute('data-alloc') || '',
      plusDisabled: Boolean(plus?.hasAttribute('disabled'))
    };
  });
  return { badgeText, remaining, rows };
}

function parseBuild(card) {
  return {
    build: card.dataset?.build || 'neutral',
    categories: card.dataset?.categories?.split(' ').filter(Boolean) ?? [],
    notesHtml: card.querySelector('.build-notes')?.outerHTML || ''
  };
}

// Filtros propios de la clasificación; `null` deja decidir al resto de filtros.
function filterByBuild(items, filterKey) {
  if (filterKey === 'recommended' || filterKey === 'discarded') {
    return items.filter(item => item.build === filterKey);
  }
  if (filterKey.startsWith('category:')) {
    return items.filter(item => item.categories?.includes(filterKey.slice('category:'.length)));
  }
  return null;
}

export function parseSkillsHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const cards = [...tpl.content.querySelectorAll('.spell-card')].map(card => {
    const name = card.querySelector('strong')?.textContent?.trim() || '';
    const badge = card.querySelector('.badge')?.textContent?.trim() || '';
    const tag = badge.split('·')[0]?.trim() || 'Técnica';
    const desc = card.querySelector('small')?.textContent?.trim() || '';
    const status = card.querySelector('.muted')?.textContent?.trim() || '';
    const actions = [...card.querySelectorAll('[data-wisdom]')].map(btn => btn.outerHTML).join('');
    const canLearn = Boolean(card.querySelector('[data-wisdom]:not([disabled])'));
    const learned = card.classList.contains('learned');
    return { name, badge, tag, desc, status, actions, canLearn, learned, ...parseBuild(card) };
  });
  const repertoire = tpl.content.querySelector('.build-repertoire');
  const repertoireHtml = repertoire?.outerHTML || '';
  repertoire?.remove();
  const emptyNotice = !cards.length ? tpl.content.textContent.trim() : '';
  return { cards, emptyNotice, repertoireHtml };
}

export function parseTalentsHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const badges = [...tpl.content.querySelectorAll('.badge')].map(b => b.textContent.trim());
  const cards = [...tpl.content.querySelectorAll('.talent')].map(card => {
    const name = card.querySelector('strong')?.textContent?.trim() || '';
    const notes = [...card.querySelectorAll('small')].map(s => s.textContent.trim());
    const btn = card.querySelector('[data-talent]');
    const learned = card.classList.contains('learned');
    const canChoose = Boolean(btn && !btn.hasAttribute('disabled'));
    return {
      name,
      desc: notes[0] || '',
      ranks: notes.slice(1),
      learned,
      canChoose,
      ...parseBuild(card),
      buttonHtml: btn ? btn.outerHTML : ''
    };
  });
  return { badges, cards };
}

export function parseGearHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const strengthStrong = tpl.content.querySelector('.gear-picker > .campsection strong')?.textContent?.trim() || '';
  const strengthSmall = tpl.content.querySelector('.gear-picker > .campsection small')?.textContent?.trim() || '';
  const slots = [];
  const children = [...(tpl.content.querySelector('.gear-picker')?.children || [])];
  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    if (!el.matches('.gear-summary')) {
      continue;
    }
    const openAttr = el.getAttribute('data-gear-open') || '';
    const slotKey = openAttr.split(',')[1] || 'armor';
    const smalls = el.querySelectorAll('span small');
    const label = smalls[0]?.textContent?.trim() || '';
    const name = el.querySelector('span strong')?.textContent?.trim() || '';
    const detail = smalls[1]?.textContent?.trim() || '';
    const costText = el.querySelector('b')?.textContent?.replace(/[▴▾]/g, '').trim() || '0 F';
    const expanded = el.getAttribute('aria-expanded') === 'true';
    const disabled = el.hasAttribute('disabled');
    const next = children[i + 1];
    const optionsHtml = next && next.matches('.gear-options') ? next.outerHTML : '';
    slots.push({
      slotKey,
      label,
      name,
      detail,
      costText,
      openAttr,
      expanded,
      disabled,
      optionsHtml
    });
  }
  return { strengthStrong, strengthSmall, slots };
}

export function movePartyMember(party, index, delta, activeIndex) {
  const target = index + delta;
  if (!Array.isArray(party) || index < 0 || target < 0 || index >= party.length || target >= party.length || delta === 0) {
    return { changed: false, activeIndex };
  }
  const moved = party[index];
  party[index] = party[target];
  party[target] = moved;
  let nextActive = activeIndex;
  if (activeIndex === index) {
    nextActive = target;
  } else if (activeIndex === target) {
    nextActive = index;
  }
  return { changed: true, activeIndex: nextActive };
}

export function removePartyMember(party, index, activeIndex) {
  if (!Array.isArray(party) || party.length <= 1 || index < 0 || index >= party.length) {
    return { changed: false, activeIndex };
  }
  party.splice(index, 1);
  let nextActive = activeIndex;
  if (activeIndex > index) {
    nextActive = activeIndex - 1;
  } else if (activeIndex >= party.length) {
    nextActive = party.length - 1;
  }
  return { changed: true, activeIndex: nextActive };
}
