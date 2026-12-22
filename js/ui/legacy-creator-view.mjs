// Vista heredada: obtiene datos y acciones del contexto inyectado.

export function renderLegacyCreatorView(context){
  context.draft.forEach(p=>{
    p.learned??={};
    p.talents??=[]
  });
  context.mode='setup';
  let saved=(0,context.load)();
  (0,context.$)('#app').innerHTML=`<section class="hero"><div class="eyebrow">Campaña de prueba</div><h1>La oscuridad bajo Cazal</h1><p class="muted">Una ciudad de fábricas, sombras y corrupción. Alveric reúne a sus aprendices para investigar la desaparición de un niño.</p><div class="flex"><button class="primary" id="start" ${context.draft.some(p=>(0,context.remaining)(p)!==0||!(0,context.hasLearned)(p)||!(0,context.initialTalent)(p))?'disabled':''}>Iniciar aventura</button><button id="continue" ${saved?'':'disabled'}>Continuar partida</button><button id="add" ${context.draft.length>=4?'disabled':''}>+ Personaje</button></div><p style="margin-top:10px" class="muted">Reparte 5 atributos, elige un talento si tu clase dispone de ellos y aprende al menos una habilidad por personaje. La Sabiduría no gastada se conserva. Controla hasta cuatro personajes.</p></section><div class="setupgrid">${context.draft.map((p,i)=>{
    let c=context.C[p.cls];
    return `<section class="panel creator" style="--class:${c.color}"><div class="sheet48"><div><div class="flex between"><div class="flex"><div class="portrait">${(0,context.portrait)(p)}</div><div><strong style="color:${c.color}">${c.name}</strong><br><small>${c.energy}</small></div></div><button data-remove="${i}" ${context.draft.length===1?'disabled':''} aria-label="Quitar personaje">×</button></div><label>Nombre<input data-name="${i}" maxlength="28" value="${(0,context.esc)(p.name)}"></label><label>Clase<select data-class="${i}">${Object.entries(context.C).map(([k,v])=>`<option value="${k}" ${p.cls===k?'selected':''}>${v.name}</option>`).join('')}</select></label>${context.PORTRAITS[p.cls]?`<div class="portrait-picker"><small>Retrato</small><div class="portrait-grid">${context.PORTRAITS[p.cls].map((src,j)=>`<button type="button" class="portrait-choice ${p.portrait===j+1?'active':''}" data-portrait="${i},${j+1}" title="Retrato ${j+1}"><img src="${src}" alt="Retrato ${j+1} de ${c.name}"></button>`).join('')}</div></div>`:''}<small>${c.role}</small></div>${(0,context.allocationUI)(p,i)}</div><div>${(0,context.wisdomUI)(p,i,true)}</div><div>${(0,context.talentUI)(p,i,true)}</div><div>${(0,context.equipmentPicker)(p,i,true)}</div></section>`
  }).join('')}</div>`;
  (0,context.$)('#start').onclick=context.start;
  (0,context.$)('#continue').onclick=()=>{
    context.state=(0,context.load)();
    context.selected='move';
    (0,context.render)()
  };
  (0,context.$)('#add').onclick=()=>{
    context.draft.push({name:'Aprendiz',cls:'aruspice',portrait:1,weapon:0,level:1,attrs:(0,context.zeroAttrs)()});
    (0,context.setup)()
  };
  context.document.querySelectorAll('[data-name]').forEach(e=>e.oninput=()=>context.draft[e.dataset.name].name=e.value);
  context.document.querySelectorAll('[data-class]').forEach(e=>e.onchange=()=>{
    let p=context.draft[e.dataset.class];
    p.cls=e.value;
    p.learned={};
    p.talents=[];
    p.portrait=1;
    p.weapon=(0,context.defaultWeapon)(p);
    (0,context.normalizeEquipment)(p);
    (0,context.setup)()
  });
  context.document.querySelectorAll('[data-portrait]').forEach(e=>e.onclick=()=>{
    let [i,n]=e.dataset.portrait.split(',');
    context.draft[+i].portrait=+n;
    (0,context.setup)()
  });
  context.document.querySelectorAll('[data-weapon]').forEach(e=>e.onchange=()=>{
    let p=context.draft[e.dataset.weapon];
    if((0,context.canWeapon)(p,+e.value)){
      p.weapon=+e.value;
      if(context.WEAP[p.weapon][3]===2)p.offhand='none';
    }
    (0,context.setup)()
  });
  context.document.querySelectorAll('[data-alloc]').forEach(e=>e.onclick=()=>{
    let [i,j,d]=e.dataset.alloc.split(',').map(Number);
    (0,context.allocate)(context.draft[i],j,d);
    (0,context.setup)();
    context.document.querySelector(`[data-alloc="${i},${j},${d}"]`)?.focus({preventScroll:true})
  });
  context.document.querySelectorAll('[data-reset]').forEach(e=>e.onclick=()=>{
    let p=context.draft[+e.dataset.reset];
    p.attrs=(0,context.zeroAttrs)();
    (0,context.trimWisdom)(p);
    (0,context.normalizeEquipment)(p);
    (0,context.setup)()
  });
  context.document.querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{
    context.draft.splice(+e.dataset.remove,1);
    (0,context.setup)()
  });
  (0,context.bindWisdom)(true);
  (0,context.bindTalents)(true);
  (0,context.bindEquipmentExtra)(true);
}

export function addLegacyImportView(context){
  let section=(0,context.$)('#app .hero .flex');
  let b=context.document.createElement('button');
  b.textContent='Importar partida';
  section.append(b);
  let input=context.document.createElement('input');
  input.type='file';
  input.accept='.json,application/json';
  input.hidden=true;
  section.append(input);
  b.onclick=()=>input.click();
  input.onchange=async()=>{
    try{
      let x=JSON.parse(await input.files[0].text());
      if(!(0,context.validImport)(x))throw Error('Formato inválido o partida incompatible');
      let prev=context.state;
      try{
        context.state=(0,context.initState)(x);
        context.selected='move';
        (0,context.render)();
        (0,context.save)()
      }catch(e){
        context.state=prev;
        (0,context.setup)();
        throw e
      }
    }catch(e){
      (0,context.alert)('No se pudo importar la partida: '+e.message)
    }
  }
}
