import { heroPortrait } from './hero-portraits.mjs';
import { bindLibraryMusic, libraryMusic } from './library-music.mjs';
const phases = {
  battle: 'En combate',
  camp: 'En el refugio',
  victory: 'Encuentro superado',
  lost: 'Campaña perdida',
  won: 'Completada'
};

const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5M5 15v4h14v-4"/>',
  download: '<path d="M12 4v12m0 0-5-5m5 5 5-5M5 19h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/>',
  dots: '<circle cx="12" cy="5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="19" r="1.5" fill="currentColor"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>'
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

function normalize(value) {
  return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function campaignProgress(campaign, mapCount) {
  const completed = campaign.phase === 'won'
    ? mapCount
    : Math.min(mapCount, campaign.stage + Number(campaign.phase === 'victory'));
  return Math.round(completed / mapCount * 100);
}

export function selectCampaigns(cards, {query = '', filter = 'all', sort = 'activity'}, maps) {
  const needle = normalize(query.trim());
  return cards
    .filter(card => filter === 'all' || (filter === 'active' ? !['won', 'lost'].includes(card.phase) : card.phase === filter))
    .filter(card => !needle || normalize([
      card.title,
      maps[card.stage]?.title,
      ...card.group.map(member => member.name)
    ].filter(Boolean).join(' ')).includes(needle))
    .sort((a, b) => sort === 'title'
      ? a.title.localeCompare(b.title, 'es')
      : b.updated - a.updated);
}

const classMeta = {
  barbaro: {label: 'Bárbaro', mark: '⚔'},
  encantador: {label: 'Encantador', mark: '⚙'},
  mistico: {label: 'Místico', mark: '✦'},
  evocador: {label: 'Hechicero', mark: '◈'},
  aruspice: {label: 'Teurgo', mark: '✚'},
  conjurador: {label: 'Zahorí', mark: '❖'},
  arcanista: {label: 'Arcanista', mark: '★'}
};

export function campaignClassMeta(key) {
  return Object.hasOwn(classMeta, key) ? classMeta[key] : {label: 'Explorador', mark: '◈'};
}

const showcaseFallback = [
  {name: 'Bárbaro', cls: 'barbaro', portrait: 1, level: 1},
  {name: 'Encantador', cls: 'encantador', portrait: 1, level: 1},
  {name: 'Místico', cls: 'mistico', portrait: 1, level: 1},
  {name: 'Hechicero', cls: 'evocador', portrait: 1, level: 1},
  {name: 'Teurgo', cls: 'aruspice', portrait: 1, level: 1},
  {name: 'Zahorí', cls: 'conjurador', portrait: 1, level: 1},
  {name: 'Arcanista', cls: 'arcanista', portrait: 1, level: 1}
];

export function featuredShowcase(cards, count = 4) {
  const result = [];
  const usedClasses = new Set();
  for (const card of cards) {
    for (const member of card.group || []) {
      if (result.length >= count) {
        return result;
      }
      result.push(member);
      if (member.cls) {
        usedClasses.add(member.cls);
      }
    }
  }
  for (const fallback of showcaseFallback) {
    if (result.length >= count) {
      break;
    }
    if (!usedClasses.has(fallback.cls)) {
      result.push(fallback);
      usedClasses.add(fallback.cls);
    }
  }
  return result;
}

function activityLabel(timestamp) {
  return new Intl.DateTimeFormat('es', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  }).format(new Date(timestamp));
}

export function library({root, repo, maps, portraits, escape: e, open, create, importGame, report}) {
  let cards = [];
  let query = '';
  let filter = 'all';
  let sort = 'activity';
  let viewMode = 'grid';
  let openMenuId = null;
  const columnCount = () => {
    if (viewMode === 'list') return 1;
    const width = root.parentElement.clientWidth;
    return width >= 880 ? 3 : width >= 620 ? 2 : 1;
  };
  let columns = columnCount();

  try { repo.migrate(); }
  catch { report('No se pudo migrar la partida anterior. El original se conserva.'); }
  try { cards = repo.list(); }
  catch { report('No se pudo leer toda la biblioteca. El guardado original se conserva.'); }
  if (repo.unreadable) {
    report('Hay registros ilegibles. Se conservan en el navegador y las demás campañas siguen disponibles.');
  }

  const activeCount = cards.filter(card => !['won', 'lost'].includes(card.phase)).length;
  const latest = cards.find(card => !['won', 'lost'].includes(card.phase));
  const explorerCount = cards.reduce((total, card) => total + card.group.length, 0);
  const featured = featuredShowcase(cards, 4);

  root.innerHTML = `
    <section class="archive-hero" aria-labelledby="archiveTitle">
      <div class="archive-hero__copy">
        <h1 id="archiveTitle">Tierras Quebradas</h1>
        <p>${cards.length
          ? 'Retoma la investigación con tu grupo de exploradores.'
          : 'La investigación comienza con tu primer grupo. Reúne a tus exploradores y adéntrate en Cazal.'}</p>
        <div class="archive-actions">
          <button id="newGame" class="primary">${icon('plus')} Nueva expedición</button>
          <button id="importGame">${icon('upload')} Importar partida</button>
          <input hidden type="file" accept=".json,application/json">
        </div>
        <div class="archive-facts" aria-label="Resumen del archivo">
          <span><strong>${activeCount}</strong> expediciones activas</span>
          <span><strong>${explorerCount}</strong> exploradores</span>
          <span><strong>Local</strong> en este navegador</span>
        </div>
        ${latest ? `<div class="archive-resume-row"><button id="resume" class="resume-link">Continuar última expedición ${icon('arrow')}</button></div>` : ''}
      </div>
      <div class="archive-art" aria-label="Exploradores destacados">
        ${featured.map((member, index) => {
          const meta = campaignClassMeta(member.cls);
          const lvl = member.level || 1;
          return `<figure style="--card-order:${index}">
            <div class="showcase-media">
              <span class="showcase-badge" aria-hidden="true">${meta.mark}</span>
              ${heroPortrait(member, e, `Retrato de ${member.name}`)}
              <div class="showcase-meta">
                <span>Nivel ${lvl}</span>
                <i aria-hidden="true"></i>
              </div>
            </div>
            <figcaption>
              <strong>${e(member.name)}</strong>
              <small>${e(meta.label)}</small>
            </figcaption>
          </figure>`;
        }).join('')}
      </div>
    </section>

    ${root.ownerDocument?.defaultView?.tqAudio ? libraryMusic : ''}
    <section class="library-heading" aria-labelledby="campaignsTitle">
      <div>
        <h2 id="campaignsTitle">Tus expediciones y campañas</h2>
      </div>
      <label class="campaign-search">
        <span class="sr-only">Buscar expediciones</span>
        ${icon('search')}
        <input id="campaignSearch" type="search" placeholder="Buscar expediciones…" autocomplete="off">
      </label>
    </section>

    <div class="library-filters">
      <div class="campaign-tabs" role="group" aria-label="Filtrar campañas">
        <button data-filter="all" aria-pressed="true">Todas (${cards.length})</button>
        <button data-filter="active" aria-pressed="false">En curso (${activeCount})</button>
        <button data-filter="won" aria-pressed="false">Completadas (${cards.filter(card => card.phase === 'won').length})</button>
        <button data-filter="lost" aria-pressed="false">Perdidas (${cards.filter(card => card.phase === 'lost').length})</button>
      </div>
      <div class="library-controls">
        <label class="campaign-sort">Ordenar:
          <select id="campaignSort">
            <option value="activity">Última actividad</option>
            <option value="title">Nombre</option>
          </select>
        </label>
        <div class="view-toggle" role="group" aria-label="Vista de expediciones">
          <button type="button" data-view-mode="grid" aria-pressed="true" title="Vista en cuadrícula">${icon('grid')}</button>
          <button type="button" data-view-mode="list" aria-pressed="false" title="Vista en lista">${icon('list')}</button>
        </div>
      </div>
    </div>
    <div id="campaignResults"></div>`;

  const results = root.querySelector('#campaignResults');
  bindLibraryMusic(root, root.ownerDocument?.defaultView?.tqAudio);

  function downloadCampaign(card) {
    try {
      const game = repo.read(card.id);
      const blob = new Blob([JSON.stringify(game, null, 2)], {type: 'application/json'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const slug = normalize(card.title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'expedicion';
      link.download = `${slug}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      report('No se pudo exportar esta campaña.');
    }
  }

  function campaignCard(card) {
    const originalIndex = cards.indexOf(card);
    const progress = campaignProgress(card, maps.length);
    const chapter = maps[card.stage]?.title || 'Misión desconocida';
    const names = card.group.map(member => member.name).filter(Boolean).slice(0, 2).join(', ');
    const menuOpen = openMenuId === card.id;
    return `
      <article class="save-card ${viewMode === 'list' ? 'save-card--list' : ''}">
        <div class="save-card__banner">
          <span class="phase-badge phase-${e(card.phase)}" title="${e(phases[card.phase] || 'Desconocida')}">${card.phase === 'won' ? 'Completada' : card.phase === 'lost' ? 'Perdida' : 'En curso'}</span>
          <div class="save-card__menu-wrap">
            <button type="button" class="save-card__more" data-card-menu="${e(card.id)}" aria-expanded="${menuOpen}" aria-label="Opciones de ${e(card.title)}">${icon('dots')}</button>
            ${menuOpen ? `<div class="save-card__popover" role="menu">
              <button type="button" role="menuitem" data-download="${originalIndex}">${icon('download')} Descargar</button>
              <button type="button" role="menuitem" class="is-danger" data-delete="${originalIndex}">${icon('trash')} Borrar</button>
            </div>` : ''}
          </div>
          <p class="save-card__chapter" title="${e(chapter)}">${e(chapter)}</p>
        </div>
        <div class="save-card__body">
          <h3>${e(card.title)}</h3>
          <div class="party-faces" aria-label="Grupo de ${e(card.title)}">
            ${card.group.map(member => `
              <span title="${e(member.name)}">${heroPortrait(member, e, `Retrato de ${member.name}`)}</span>`).join('')}
            <span>${card.group.length} ${card.group.length === 1 ? 'Explorador' : 'Exploradores'}${names ? ` (${e(names)})` : ''}</span>
          </div>
          <div class="campaign-progress">
            <div><span>Progreso de campaña:</span><strong>${progress}%</strong></div>
            <div class="progress-track" role="progressbar" aria-label="Progreso de ${e(card.title)}"
              aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
              <i style="width:${progress}%"></i>
            </div>
          </div>
          <div class="save-card__meta">
            <small>Última actividad: ${activityLabel(card.updated)}</small>
            <small>Región: Cazal</small>
          </div>
          <button data-open="${originalIndex}" class="campaign-open">
            ${card.phase === 'won' ? 'Ver campaña' : card.phase === 'lost' ? 'Ver resumen' : 'Continuar partida'} ${icon('arrow')}
          </button>
        </div>
      </article>`;
  }

  function renderResults() {
    const visible = selectCampaigns(cards, {query, filter, sort}, maps);
    const showCreate = filter === 'all' && !query.trim();
    if (!visible.length && !showCreate) {
      results.innerHTML = `
        <section class="no-results">
          <h3>Ninguna expedición coincide</h3>
          <p>Prueba otro nombre o vuelve a ver todas las campañas.</p>
          <button id="clearFilters">Limpiar búsqueda y filtros</button>
        </section>`;
      results.querySelector('#clearFilters').onclick = () => {
        query = '';
        filter = 'all';
        root.querySelector('#campaignSearch').value = '';
        root.querySelectorAll('[data-filter]').forEach(button => {
          button.setAttribute('aria-pressed', button.dataset.filter === 'all');
        });
        renderResults();
      };
      return;
    }

    const createCard = `
      <button class="create-card" data-create>
        <span class="create-card__crest" aria-hidden="true">${icon('plus')}</span>
        <strong>Crear nueva expedición</strong>
        <span>Comienza una nueva travesía en Cazal</span>
        <i class="create-card__flourish" aria-hidden="true"></i>
      </button>`;
    const slots = [...visible.map(campaignCard), ...(showCreate ? [createCard] : [])];
    const pages = [];
    for (let index = 0; index < slots.length; index += columns) {
      pages.push(slots.slice(index, index + columns));
    }
    results.innerHTML = pages.map(page => `
      <section class="campaign-page" aria-label="Grupo de expediciones">
        <div class="campaign-grid ${viewMode === 'list' ? 'campaign-grid--list' : ''}" style="--campaign-columns:${columns}">${page.join('')}</div>
      </section>`).join('');
    results.querySelectorAll('[data-open]').forEach(button => {
      button.onclick = () => open(cards[+button.dataset.open]);
    });
    results.querySelectorAll('[data-create]').forEach(button => {
      button.onclick = create;
    });
    results.querySelectorAll('[data-card-menu]').forEach(button => {
      button.onclick = event => {
        event.stopPropagation();
        const id = button.dataset.cardMenu;
        openMenuId = openMenuId === id ? null : id;
        renderResults();
      };
    });
    results.querySelectorAll('[data-download]').forEach(button => {
      button.onclick = event => {
        event.stopPropagation();
        openMenuId = null;
        downloadCampaign(cards[+button.dataset.download]);
        renderResults();
      };
    });
    results.querySelectorAll('[data-delete]').forEach(button => {
      button.onclick = event => {
        event.stopPropagation();
        const card = cards[+button.dataset.delete];
        openMenuId = null;
        if (!card || !confirm(`¿Borrar la campaña «${card.title}» de este navegador?`)) {
          renderResults();
          return;
        }
        repo.remove(card.id);
        library({root, repo, maps, portraits, escape: e, open, create, importGame, report});
      };
    });
  }

  root.querySelectorAll('[data-view-mode]').forEach(button => {
    button.onclick = () => {
      viewMode = button.dataset.viewMode;
      columns = columnCount();
      root.querySelectorAll('[data-view-mode]').forEach(item => {
        item.setAttribute('aria-pressed', item === button);
      });
      renderResults();
    };
  });

  root.querySelector('#newGame').onclick = create;
  if (latest) root.querySelector('#resume').onclick = () => open(latest);
  root.querySelector('#campaignSearch').oninput = event => {
    query = event.target.value;
    renderResults();
  };
  root.querySelector('#campaignSort').onchange = event => {
    sort = event.target.value;
    renderResults();
  };
  root.querySelectorAll('[data-filter]').forEach(button => {
    button.onclick = () => {
      filter = button.dataset.filter;
      root.querySelectorAll('[data-filter]').forEach(tab => {
        tab.setAttribute('aria-pressed', tab === button);
      });
      renderResults();
    };
  });

  const file = root.querySelector('input[type=file]');
  root.querySelector('#importGame').onclick = () => file.click();
  file.onchange = async () => {
    try {
      if (!file.files[0]) return;
      let candidate;
      try { candidate = JSON.parse(await file.files[0].text()); }
      catch { report('No se pudo importar: el archivo no contiene JSON válido.'); return; }
      importGame(candidate, file.files[0].name.replace(/\.json$/i, ''));
    } catch (err) {
      report(err?.message || 'No se pudo importar la partida.');
    } finally {
      file.value = '';
    }
  };

  if (root._campaignResize) window.removeEventListener('resize', root._campaignResize);
  root._campaignResize = () => {
    if (!root.querySelector('.archive-hero')) {
      window.removeEventListener('resize', root._campaignResize);
      root._campaignResize = null;
      return;
    }
    const nextColumns = columnCount();
    if (nextColumns !== columns) {
      columns = nextColumns;
      renderResults();
    }
  };
  window.addEventListener('resize', root._campaignResize);
  renderResults();
}
