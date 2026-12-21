const phases = {
  battle: 'En combate',
  camp: 'En el refugio',
  victory: 'Encuentro superado',
  lost: 'Grupo derrotado',
  won: 'Completada'
};

const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5M5 15v4h14v-4"/>',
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
    .filter(card => filter === 'all' || (filter === 'won' ? card.phase === 'won' : card.phase !== 'won'))
    .filter(card => !needle || normalize([
      card.title,
      maps[card.stage]?.title,
      ...card.group.map(member => member.name)
    ].filter(Boolean).join(' ')).includes(needle))
    .sort((a, b) => sort === 'title'
      ? a.title.localeCompare(b.title, 'es')
      : b.updated - a.updated);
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
  const columnCount = () => {
    const width = root.parentElement.clientWidth;
    return width >= 880 ? 4 : width >= 620 ? 2 : 1;
  };
  let columns = columnCount();

  try { repo.migrate(); }
  catch { report('No se pudo migrar la partida anterior. El original se conserva.'); }
  try { cards = repo.list(); }
  catch { report('No se pudo leer toda la biblioteca. El guardado original se conserva.'); }
  if (repo.unreadable) {
    report('Hay registros ilegibles. Se conservan en el navegador y las demás campañas siguen disponibles.');
  }

  const activeCount = cards.filter(card => card.phase !== 'won').length;
  const explorerCount = cards.reduce((total, card) => total + card.group.length, 0);
  const featured = cards[0]?.group.slice(0, 3) || [
    {name: 'Bárbaro', cls: 'barbaro', portrait: 1},
    {name: 'Arcanista', cls: 'arcanista', portrait: 1},
    {name: 'Encantador', cls: 'encantador', portrait: 1}
  ];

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
          ${cards.length ? `<button id="resume" class="resume-link">Continuar última ${icon('arrow')}</button>` : ''}
        </div>
      </div>
      <div class="archive-art" aria-label="Exploradores destacados">
        ${featured.map((member, index) => `
          <figure style="--card-order:${index}">
            <img src="${e(portraits[member.cls]?.[(member.portrait || 1) - 1] || '')}" alt="Retrato de ${e(member.name)}">
            <figcaption>${e(member.name)}</figcaption>
          </figure>`).join('')}
      </div>
    </section>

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
        <button data-filter="won" aria-pressed="false">Completadas (${cards.length - activeCount})</button>
      </div>
      <label class="campaign-sort">Ordenar
        <select id="campaignSort">
          <option value="activity">Última actividad</option>
          <option value="title">Nombre</option>
        </select>
      </label>
    </div>
    <div id="campaignResults"></div>`;

  const results = root.querySelector('#campaignResults');

  function campaignCard(card) {
    const originalIndex = cards.indexOf(card);
    const progress = campaignProgress(card, maps.length);
    return `
      <article class="save-card">
        <div class="save-card__heading">
          <div>
            <h3>${e(card.title)}</h3>
            <p title="${e(maps[card.stage]?.title || 'Misión desconocida')}">${e(maps[card.stage]?.title || 'Misión desconocida')}</p>
          </div>
          <span class="phase-badge phase-${e(card.phase)}" title="${e(phases[card.phase] || 'Desconocida')}">${card.phase === 'won' ? 'Completada' : card.phase === 'lost' ? 'Derrotada' : 'En curso'}</span>
        </div>
        <div class="party-faces" aria-label="Grupo de ${e(card.title)}">
          ${card.group.map(member => `
            <img src="${e(portraits[member.cls]?.[(member.portrait || 1) - 1] || '')}"
              alt="Retrato de ${e(member.name)}" title="${e(member.name)}">`).join('')}
          <span>${card.group.length} ${card.group.length === 1 ? 'explorador' : 'exploradores'}</span>
        </div>
        <div class="campaign-progress">
          <div><span>Progreso de campaña</span><strong>${progress}%</strong></div>
          <div class="progress-track" role="progressbar" aria-label="Progreso de ${e(card.title)}"
            aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
            <i style="width:${progress}%"></i>
          </div>
        </div>
        <small>Última actividad: ${activityLabel(card.updated)}</small>
        <button data-open="${originalIndex}" class="campaign-open">
          ${card.phase === 'won' ? 'Ver campaña' : 'Continuar partida'} ${icon('arrow')}
        </button>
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
        ${icon('plus')}
        <strong>Crear nueva expedición</strong>
        <span>Comienza una nueva travesía en Cazal</span>
      </button>`;
    const slots = [...visible.map(campaignCard), ...(showCreate ? [createCard] : [])];
    const pages = [];
    for (let index = 0; index < slots.length; index += columns) {
      pages.push(slots.slice(index, index + columns));
    }
    results.innerHTML = pages.map(page => `
      <section class="campaign-page" aria-label="Grupo de expediciones">
        <div class="campaign-grid" style="--campaign-columns:${columns}">${page.join('')}</div>
      </section>`).join('');
    results.querySelectorAll('[data-open]').forEach(button => {
      button.onclick = () => open(cards[+button.dataset.open]);
    });
    results.querySelectorAll('[data-create]').forEach(button => {
      button.onclick = create;
    });
  }

  root.querySelector('#newGame').onclick = create;
  if (cards.length) root.querySelector('#resume').onclick = () => open(cards[0]);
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
