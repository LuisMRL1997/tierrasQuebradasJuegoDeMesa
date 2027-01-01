// Presentacion y navegacion del refugio. El motor conserva las acciones de campaña.
export function createCampView(api) {
  const {$, MAPS, actions} = api;
  function refresh() { api.refresh(); }

  function renderTraining(state) {
    if (state.phase !== 'won') return;
    const document = api.getDocument();
    const button = document.createElement('button');
    button.textContent = 'Entrenamiento adicional · subir de nivel';
    button.className = 'primary';
    button.style.marginTop = '10px';
    button.disabled = !actions.canTrain(state);
    button.onclick = () => { if (!button.disabled) api.newEncounter(); };
    $('#app .hero').append(button);
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'Modo de pruebas: repite el último encuentro para conseguir niveles, talentos y probar Tempestad. No añade historia a la campaña.';
    $('#app .hero').append(note);
  }

  function renderCamp() {
    api.setMode('camp');
    const state = api.getState();
    const document = api.getDocument();
    // En la campaña no hay refugio: se explora, o se muestra el final si el grupo cayó.
    // La expedición clásica sigue usando esta vista.
    if (api.leaveCamp?.(state)) return;
    const finale = state.phase === 'won';
    const lost = state.phase === 'lost';
    const first = state.phase === 'camp';
    const selected = api.getTab();
    const custom = ['relics','books','traits'].includes(selected);
    const tab = custom ? 'journal' : selected;
    const title = lost?'Cazal no perdona':finale?'Una luz bajo Cazal':first?'El refugio de Alveric':'Regreso al refugio';
    const text = lost?'Puedes repetir el encuentro con el equipo actual. El botín no se concede hasta vencer.':finale?'El grupo ha asegurado el rescate. Fin de la campaña de prueba.':first?'Alveric os espera. Prepara a tu grupo antes de investigar la desaparición.':'El grupo descansa y se prepara para la siguiente pista. Reparte los atributos y elige los talentos disponibles antes de continuar; los puntos de habilidad puedes reservarlos. Salud, voluntad y armadura se restaurarán al iniciar el combate.';
    $('#app').innerHTML=`<section class="hero"><div class="eyebrow">${first?'Preparación':lost?'Derrota':finale?'Campaña completada':'Encuentro superado'}</div><h1>${title}</h1><p>${text}</p><div class="flex between"><div><span class="gold big">◈ ${state.gold}</span> <small>monedas del grupo</small></div><div class="flex"><button id="export">Exportar partida</button><button class="primary" id="go" ${!finale&&actions.hasPendingAllocations(state)?'disabled':''}>${finale?'Volver al inicio':lost?'Reintentar':first?'Comenzar misión':'Siguiente encuentro →'}</button></div></div>${!finale?`<p class="chapter" style="margin-top:12px">${MAPS[lost||first?state.stage:state.stage+1].title}</p>`:''}</section><div class="campnav"><button data-tab="party" class="${tab==='party'?'selected':''}">Grupo</button><button data-tab="shop" class="${tab==='shop'?'selected':''}">Mercader e inventario</button><button data-tab="journal" class="${tab==='journal'?'selected':''}">Diario</button></div><div id="campbody"></div>`;
    $('#go').onclick = () => {
      const next = actions.advanceMission(api.getState());
      if (next === 'archive') api.setup();
      else if (next === 'encounter') api.newEncounter();
    };
    $('#export').onclick = api.exportSave;
    document.querySelectorAll('[data-tab]').forEach(button => button.onclick = () => {
      api.setTab(button.dataset.tab);
      refresh();
    });
    if (tab === 'party') api.renderParty();
    else if (tab === 'shop') api.renderShop();
    else $('#campbody').innerHTML = `<div class="panel"><h2>Diario de la investigación</h2>${MAPS.slice(0,Math.min(MAPS.length,state.stage+1)).map((m,i)=>`<div class="campsection"><h3>${m.title}</h3><p>${m.intro}</p><span class="badge">${i<state.stage||state.phase==='victory'||finale?'Completado':'Pendiente'}</span></div>`).join('')}</div>`;
    renderTraining(state);
    const nav = $('#app .campnav');
    if (nav) {
      for (const [key,label] of [['relics','Reliquias'],['books','Libros'],['traits','Rasgos']]) {
        if (!nav.querySelector(`[data-progression-tab="${key}"]`)) {
          nav.insertAdjacentHTML('beforeend', `<button data-progression-tab="${key}" class="${selected===key?'selected':''}">${label}</button>`);
        }
      }
      nav.querySelectorAll('[data-progression-tab]').forEach(button => button.onclick = () => {
        api.setTab(button.dataset.progressionTab);
        api.setRelicMessage('');
        refresh();
      });
    }
    if (custom) api.renderProgression(selected);
    else if (state.lastReward && ['victory','won'].includes(state.phase)) {
      const reward = state.lastReward;
      const card = `<section class="panel" style="margin:12px auto;max-width:1120px"><div class="eyebrow">Recompensa de combate</div><h2>${reward.icon} ${api.esc(reward.name)}</h2><p>${api.esc(reward.desc)}</p><small>${reward.category==='relic'?'Reliquia añadida al inventario compartido.':'Libro añadido al inventario compartido.'}</small></section>`;
      $('#app .hero')?.insertAdjacentHTML('afterend', card);
    }
    api.relabel($('#app'));
    api.campContext();
  }

  return renderCamp;
}
