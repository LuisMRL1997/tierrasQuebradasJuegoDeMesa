import { createCombatPreview } from '../systems/combat-preview.mjs';

export function bindNavigation({
  $,
  desktop,
  getMode,
  getLastMode,
  isCreating,
  getState,
  setCreating,
  setup,
  render,
  rules,
  save,
  confirm
}) {
  let returnPage = 0;

  const closeRules = () => {
    if (getLastMode() === 'setup') {
      setup(desktop?.homeMenu?.view);
    } else {
      render();
    }

    desktop?.shell.go(returnPage);
  };

  $('#rulesBtn').onclick = () => {
    if (getMode() === 'rules') {
      closeRules();
    } else {
      returnPage = desktop?.shell.page || 0;
      rules();

      desktop?.shell.show(
        'rules',
        'Manual de campa\u00f1a',
        [['Volver', closeRules]]
      );

      if ($('#closeRules')) {
        $('#closeRules').onclick = closeRules;
      }
    }
  };

  const goHome = () => {
    if (
      isCreating() &&
      !confirm('\u00bfSalir sin crear esta expedici\u00f3n?')
    ) {
      return;
    }

    if (getState() && !save()) return;

    setCreating(false);
    setup();
  };

  $('#homeBtn').onclick = goHome;

  desktop?.menu?.bind({
    hasGame: () => Boolean(getState()),
    isHome: () => getMode() === 'setup' && !isCreating() && (!desktop.homeMenu || desktop.homeMenu.view === 'root'),
    onSave: () => Boolean(getState() && save()),
    onExit: goHome
  });
}

export function renderCampContext({
  $,
  document = globalThis.document,
  desktop,
  state,
  getState = () => state,
  expedition,
  campTab,
  setCampTab,
  camp,
  render
}) {
 if(!desktop)return;
 const label={camp:'Preparación',lost:'Derrota',won:'Campaña completada',victory:'Encuentro superado'}[state.phase];
 const root=$('#app'),hero=root.querySelector('.hero'),nav=root.querySelector('.campnav'),body=$('#campbody');
 const sections=[['party','Grupo'],['shop','Tienda'],['journal','Diario'],['relics','Reliquias'],['books','Libros'],['traits','Rasgos']];
 const overview=desktop.overview!==false;
 if(hero)hero.hidden=!overview;if(body)body.hidden=overview;if(nav)nav.hidden=true;
 desktop.shell.show('camp:'+(overview?'mission':campTab)+state.phase,`${label} · ${expedition} · ${state.gold} monedas`,
 [['Misión',()=>{desktop.overview=true;camp()},overview]]);
 const select=document.createElement('select');select.setAttribute('aria-label','Sección del refugio');select.style.width='auto';
 const addOption=(text,value)=>{const option=document.createElement('option');option.text=text;option.value=value;select.add(option)};
 addOption('Explorar refugio','');for(const [key,text] of sections)addOption(text,key);
 select.value=overview?'':campTab;select.onchange=()=>{if(select.value){desktop.overview=false;setCampTab(select.value);camp()}};
 desktop.shell.tools.append(select);
 const go=$('#go');if(go?.disabled)go.textContent='Pendiente: elige talentos en Grupo';
 if(go&&state.phase!=='won'){
  const fn=go.onclick;go.onclick=()=>{
   desktop.overview=true;
   desktop.battle.run(getState(),null,'Inicio del encuentro',fn,()=>render());
  }
 }
}

export function renderLibrary({
  $,
  desktop,
  maps,
  portraits,
  escape,
  create,
  open,
  importGame,
  back,
  view,
  archive
}) {
  if (desktop.homeMenu && view !== 'archive') {
    renderHomeMenu({ $, desktop, view, archive: () => archive() });
    return;
  }
  if (desktop.homeMenu) desktop.homeMenu.view = 'archive';
  desktop.shell.show('archive', 'Archivo de campañas', back ? [['Volver al menú principal', back]] : []);
  desktop.library({
    root:$('#app'),
    repo:desktop.repo,
    maps,
    portraits,
    escape,
    report:t=>desktop.shell.report(t),
    create,
    open,
    importGame
  });
}

function renderHomeMenu({ $, desktop, view, archive }) {
  desktop.homeMenu.show(view, {
    archive,
    manual: () => $('#rulesBtn').click()
  });
}

export function renderCreator({
  $,
  desktop,
  ...options
}) {
  desktop.creator.show({
    root:$('#app'),
    ...options,
    exit:()=>$('#homeBtn')?.click(),
    navigation:(name,prev,next)=>desktop.shell.show(
      'creator:'+desktop.creator.hero+name,
      `Creación de expedición · ${name}`,
      [
        ...(prev?[['← Paso',prev]]:[]),
        ...(next?[['Siguiente paso →',next]]:[])
      ]
    )
  });
}

export function relabelSkillPointText(root){
 if(!root)return;
 if(root.nodeType===3){root.nodeValue=root.nodeValue.replace(/Sabiduría/g,'Puntos de habilidad').replace(/sabiduría/g,'puntos de habilidad').replace(/La Puntos de habilidad no gastada se conserva/g,'Los puntos de habilidad no gastados se conservan').replace(/La Puntos de habilidad \(([^)]+)\) permite/g,'Los puntos de habilidad ($1) permiten').replace(/(\d+) Puntos de habilidad/g,'$1 puntos de habilidad').replace(/ · (\d+) S\b/g,' · $1 PA');return}
 for(const child of Array.from(root.childNodes||[]))relabelSkillPointText(child)
}

export function createViewRenderer(base, getContext) {
  return function (...args) {
    base(...args);

    const context = getContext();
    relabelSkillPointText(context.$('#app'));

    if (context.mode === 'battle') {
      const p = context.current();
      const button = context.$('[data-skill="relicDrain"]');

      if (button && p) {
        button.disabled = !context.canUseBeggarCore(p);
        button.title = button.disabled
          ? 'Ya se us\u00f3 en este combate'
          : '';
      }

      if (context.desktop && p) {
        context.desktop.battle.show({
          state: context.state,
          p,
          stats: context.getStats(p),
          getStats: context.getStats,
          skill: context.skillDef(p, context.selected),
          currentSkill: context.selected,
          refresh: context.render,
          at: context.at,
          valid: context.valid,
          exportSave: context.exportSave,
          actions: combatActionPorts(context, p)
        });
      }
    }
  };
}

function combatActionPorts(context, p) {
  const skillDef = key => context.skillDef(p, key);
  const queries = context.queries;
  const preview = createCombatPreview(p, context);
  return {
    skillDef,
    preview,
    details: () => context.showUnit(p, false),
    objective: context.objective,
    resources: {
      inlays: actor => context.state.enemies.reduce((sum, target) => sum + queries.acNum(target, actor), 0),
      evNumb: context.evNumb,
      specializations: actor => context.specs(actor).map(key => queries.CJ_SPEC[key]?.name || key),
      borrowed: actor => {
        const source = queries.ecoSource(actor);
        return [...(source ? Object.keys(context.ecoRanks(actor, source)) : []), ...queries.ecoEnemyKeys(actor)]
          .map(key => skillDef(key)?.[0] ?? key);
      }
    },
    describeSkill: key => context.skillDescription(p, key),
    catalog: {
      skillDef,
      skillCategories: context.skillCategories,
      items: context.ITEMS,
      conjured: context.CJ_ITEMS,
      itemAllowed: context.itemAllowed,
      itemEffect: (key, conj) => context.itemEffect(p, key, conj)
    },
    itemUse: key => context.itemUse(key),
    useConjItem: key => context.useConjItem(key),
    cancel: () => context.selectBattleAction('move'),
    preference: change => context.combatPreference(change),
    preferenceHero: () => context.preferenceHero()
  };
}

export function initializeNavigation(options) {
  bindNavigation(options);
  options.setup();
}
