import { PORTRAITS, C, ATTR, S, WEAP, MAPS } from './data/catalogs.mjs';
import { ADESC, POINTS } from './data/attributes.mjs';
import { SIGN, ADV, ULT } from './data/class-catalog.mjs';
import { TAL } from './data/talents.mjs';
import { REL, RELIC_CATALOG, REWARD_RELIC_KEYS, STORE_RELIC_KEYS, RELIC_EVENTS, RELIC_EVENT_EFFECTS } from './data/relics.mjs';
import { BOOKS, TRAITS, REWARD_CHANCES } from './data/progression.mjs';
import { ITEMS } from './data/items.mjs';
import { THROW_ITEMS, THROW_SKILLS, AMMO_BAGS } from './data/throwables.mjs';
import { WREQ, WEAPON_ATTRS, OFFHAND } from './data/weapons.mjs';
import { ARM } from './data/armor.mjs';
import { ENEMY_COLORS as colors50, ENEMY_ARCHETYPES as types50 } from './data/enemies.mjs';


'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));






const KEY='tq-cazal-v5';let state=null,mode='setup',selected='move',draft=[{name:'Kevin',cls:'barbaro',portrait:1,weapon:2},{name:'Camilo',cls:'conjurador',portrait:1,weapon:4},{name:'Luis',cls:'arcanista',portrait:1,weapon:1}];let lastMode='setup';
const zeroAttrs=()=>Array(ATTR.length).fill(0);
function offhandItem(p){return WEAP[p.weapon]?.[3]===1&&Object.hasOwn(OFFHAND,p.offhand)?OFFHAND[p.offhand]:OFFHAND.none}
function equipmentBonus(p,i){const items=[WEAPON_ATTRS[p.weapon],ARM[p.gear?.armor??1]?.attrs,offhandItem(p).attrs,...equippedRelicDefs(p).map(r=>r.attrs)];return items.reduce((sum,v)=>sum+(Number.isInteger(v?.[i])?Math.max(0,v[i]):0),0)}
function effectiveAttr(p,i){return perfect45(p,i)+(i===3?wit44(p):0)+(i===5?channel40(p):0)+bonus41(p,i)+(p.attrs?.[i]||0)+equipmentBonus(p,i)+partyAura(p,i)+synergy(p,i)+(i===3&&state?.phase==='battle'?p.baOrch||0:0)}
function equipmentText(attrs){return Object.entries(attrs||{}).filter(([i,n])=>+i!==0&&+i!==2&&n>0).map(([i,n])=>'+'+n+' '+ATTR[+i]).join(' · ')}
function attrLabel(p,i){let b=equipmentBonus(p,i),book=p.bookAttrs?.[i]||0,trait=traitAttribute(p,i);return `${p.attrs[i]}${b?` <small class="gear-bonus">+${b} equipo</small>`:''}${book?` <small class="gear-bonus">+${book} libro</small>`:''}${trait?` <small class="gear-bonus">+${trait} rasgo</small>`:''}`}

const canWeapon=(p,i)=>weaponClassOK(p,i)&&strengthUsed({...p,weapon:i})<=strengthTotal(p);
const defaultWeapon=p=>p.cls==='encantador'?3:0;
const remaining=p=>POINTS-p.attrs.reduce((a,b)=>a+b,0);
const equipCap=p=>Math.floor(p.attrs[0]/2);
const relicCap=p=>2+Math.floor(((p.attrs?.[0]||0)+(p.bookAttrs?.[0]||0)+traitAttribute(p,0)+partyAura(p,0,true))/4);
const hasRelic=(p,k)=>equippedRelicKeys(p).includes(k);
const equipLv=(p,k)=>0; // Sustituido por variantes de equipo de coste fijo.
draft.forEach(p=>{p.attrs=zeroAttrs();p.level=1;p.weapon=defaultWeapon(p)});
function masteryHeal(p){return (p.cls==='aruspice'||adapted(p)==='aruspice')?2*Math.floor(effectiveAttr(p,8)/3):0}
function masteryRange(p){return getStats({...p,tiger:false,bear:false,wolf:false}).move+1}
function conjMastery(p){return (adapted(p)==='conjurador'||(p.cls==='conjurador'&&ecoCtx?.p!==p))?Math.floor((effectiveAttr(p,8)||0)/3):0}
function masteryDesc(p){if(p.cls==='encantador')return 'Sobremarcha · Al comenzar tu turno ganas una carga por cada 3 de Maestría. Encantar no genera cargas. Cada 3 cargas ganas una acción física para golpear cuerpo a cuerpo, lanzar una arrojadiza normal o recoger piedras. Conservas el sobrante. Cada 3 puntos de Maestría también añaden 1 de daño a las armas que encantas y 1 de durabilidad a las armaduras que encantas.';if(p.cls==='barbaro')return 'Presencia bélica · Cada 3 puntos de Maestría aportas +1 de daño directo a todo el grupo, incluido tú. Se acumula entre bárbaros y cesa si caes o agotas el Aura.';return p.cls==='aruspice'?'Cada 3: cura 2 PS al aliado vivo más herido dentro del alcance (movimiento +1), incluido tú, al comenzar tu turno. Sin coste.':p.cls==='conjurador'?'Cada 3: +1 PS máximo para ti; +1 PS máximo y +1 daño básico para cada familiar o cabeza de hidra. También +1 al Latigazo de las cabezas.':ADESC[8]}
function masteryStart(p){const n=masteryHeal(p);if(!n||!alive(p))return 0;const range=masteryRange(p);const t=state.party.filter(a=>alive(a)&&distance(p,a)<=range&&a.hp<getStats(a).hp).sort((a,b)=>(getStats(b).hp-b.hp)-(getStats(a).hp-a.hp)||a.id.localeCompare(b.id))[0];if(!t)return 0;const h=restore(t,n);log(p.name+' · Maestría de Radiancia: restaura '+h+' PS a '+t.name+'.');return h}
function previewStats(p){let t=getStats(p);return `<div class="stats live-stats"><span>❤️ PS ${t.hp}</span><span>FV ${t.fv}</span><span>Mov. ${t.move}</span><span>Alc. distancia ${t.move+1}</span><span>Acciones ${t.actions}</span><span>Salvamentos ${t.saves}</span><span>Durabilidad máx. ${t.dur}</span><span>Daño básico ${t.dmg}</span><span>Regen. PS +${t.hpRegen}</span><span>Daño general +${t.general}</span><span>Astucia individual +${t.single} · área +${t.area}</span><span>Regen. FV +${t.regen}</span><span>Crítico cada ${t.critEvery} · +${t.crit}</span><span>Reliquias ${t.relicSlots}</span>${p.cls==='aruspice'?`<span>Maestría: ${masteryHeal(p)} PS/turno</span>`:p.cls==='conjurador'?`<span>Maestría: +${conjMastery(p)} PS propios · +${conjMastery(p)} PS y daño de invocaciones</span>`:''}</div>`}
function allocate(p,i,delta){if(delta===1&&remaining(p)>0)p.attrs[i]++;else if(delta===-1&&p.attrs[i]>0)p.attrs[i]--;normalizeEquipment(p);trimWisdom(p)}
function allocationUI(p,i){return `<div class="campsection alloc"><div class="flex between"><h3>Atributos iniciales</h3><span class="badge ${remaining(p)?'notice':''}">${remaining(p)} / 5 disponibles</span></div><div class="point-track">${Array.from({length:5},(_,j)=>`<i class="${j<5-remaining(p)?'filled':''}"></i>`).join('')}</div>${ATTR.map((a,j)=>`<div class="alloc-row"><div><strong>${a}</strong><small>${j===8?masteryDesc(p):ADESC[j]}</small></div><button data-alloc="${i},${j},-1" aria-label="Reducir ${a}" ${p.attrs[j]?'':'disabled'}>−</button><b>${attrLabel(p,j)}</b><button data-alloc="${i},${j},1" aria-label="Aumentar ${a}" ${remaining(p)?'':'disabled'}>+</button></div>`).join('')}<button class="smallbtn" data-reset="${i}">Reiniciar puntos</button><h3 style="margin-top:12px">Estadísticas resultantes</h3>${previewStats(p)}</div>`}
function getStats(p){let a=ATTR.map((v,i)=>effectiveAttr(p,i)),w=WEAP[p.weapon],lv=p.level||1,ag=a[1]+(hasTalent(p,'agile')?2:0);return {hp:5+lv-1+2*a[4]+Math.floor(a[6]/3)+conjMastery(p),dmg:lv+w[1]+(['aruspice','conjurador','evocador','arcanista','barbaro','encantador'].includes(p.cls)?0:Math.floor(a[8]/3)),fv:1+a[5]+Math.floor(a[3]/5),hpRegen:Math.floor(a[4]/5),durBonus:Math.floor(ag/5),general:Math.floor(a[6]/3),single:Math.floor(a[3]/2),area:Math.floor(a[3]/3),regen:Math.floor(a[5]/3),actions:2+Math.floor(ag/7),move:(p.rush26||0)+1+Math.floor(ag/3)+Math.floor(a[6]/4),saves:Math.floor(a[9]/10)+Number(!!combatRank(p,'baReflex')),critEvery:Math.max(4,7-Math.floor(a[7]/10)),crit:1+a[7]+weapon32(p,'enCrit'),reduction:p.cls==='evocador'?Math.floor(a[8]/3):['aruspice','conjurador','arcanista','barbaro','encantador'].includes(p.cls)?0:Math.floor(a[8]/5),relicSlots:relicCap(p),armor:0}}
function portrait(p){if(p.wolf)return '🐺';if(p.tiger)return '🐅';if(p.bear)return '🐻';let pic=PORTRAITS[p.cls]?.[(p.portrait||1)-1];return pic?`<img alt="" src="${pic}">`:C[p.cls]?.mark||'✦'}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){return false}}
function load(){try{let x=JSON.parse(localStorage.getItem(KEY));return x&&Array.isArray(x.party)&&x.stage>=0&&x.stage<MAPS.length?initState(x):null}catch(e){return null}}
function log(s){state.log.unshift(s);state.log=state.log.slice(0,70)}
function setup(){draft.forEach(p=>{p.learned??={};p.talents??=[]});mode='setup';let saved=load();$('#app').innerHTML=`<section class="hero"><div class="eyebrow">Campaña de prueba</div><h1>La oscuridad bajo Cazal</h1><p class="muted">Una ciudad de fábricas, sombras y corrupción. Alveric reúne a sus aprendices para investigar la desaparición de un niño.</p><div class="flex"><button class="primary" id="start" ${draft.some(p=>remaining(p)!==0||!hasLearned(p)||!initialTalent(p))?'disabled':''}>Iniciar aventura</button><button id="continue" ${saved?'':'disabled'}>Continuar partida</button><button id="add" ${draft.length>=4?'disabled':''}>+ Personaje</button></div><p style="margin-top:10px" class="muted">Reparte 5 atributos, elige un talento si tu clase dispone de ellos y aprende al menos una habilidad por personaje. La Sabiduría no gastada se conserva. Controla hasta cuatro personajes.</p></section><div class="setupgrid">${draft.map((p,i)=>{let c=C[p.cls];return `<section class="panel creator" style="--class:${c.color}"><div class="sheet48"><div><div class="flex between"><div class="flex"><div class="portrait">${portrait(p)}</div><div><strong style="color:${c.color}">${c.name}</strong><br><small>${c.energy}</small></div></div><button data-remove="${i}" ${draft.length===1?'disabled':''} aria-label="Quitar personaje">×</button></div><label>Nombre<input data-name="${i}" maxlength="28" value="${esc(p.name)}"></label><label>Clase<select data-class="${i}">${Object.entries(C).map(([k,v])=>`<option value="${k}" ${p.cls===k?'selected':''}>${v.name}</option>`).join('')}</select></label>${PORTRAITS[p.cls]?`<div class="portrait-picker"><small>Retrato</small><div class="portrait-grid">${PORTRAITS[p.cls].map((src,j)=>`<button type="button" class="portrait-choice ${p.portrait===j+1?'active':''}" data-portrait="${i},${j+1}" title="Retrato ${j+1}"><img src="${src}" alt="Retrato ${j+1} de ${c.name}"></button>`).join('')}</div></div>`:''}<small>${c.role}</small></div>${allocationUI(p,i)}</div><div>${wisdomUI(p,i,true)}</div><div>${talentUI(p,i,true)}</div><div>${equipmentPicker(p,i,true)}</div></section>`}).join('')}</div>`;$('#start').onclick=start;$('#continue').onclick=()=>{state=load();selected='move';render()};$('#add').onclick=()=>{draft.push({name:'Aprendiz',cls:'aruspice',portrait:1,weapon:0,level:1,attrs:zeroAttrs()});setup()};document.querySelectorAll('[data-name]').forEach(e=>e.oninput=()=>draft[e.dataset.name].name=e.value);document.querySelectorAll('[data-class]').forEach(e=>e.onchange=()=>{let p=draft[e.dataset.class];p.cls=e.value;p.learned={};p.talents=[];p.portrait=1;p.weapon=defaultWeapon(p);normalizeEquipment(p);setup()});document.querySelectorAll('[data-portrait]').forEach(e=>e.onclick=()=>{let [i,n]=e.dataset.portrait.split(',');draft[+i].portrait=+n;setup()});document.querySelectorAll('[data-weapon]').forEach(e=>e.onchange=()=>{let p=draft[e.dataset.weapon];if(canWeapon(p,+e.value)){p.weapon=+e.value;if(WEAP[p.weapon][3]===2)p.offhand='none';}setup()});document.querySelectorAll('[data-alloc]').forEach(e=>e.onclick=()=>{let [i,j,d]=e.dataset.alloc.split(',').map(Number);allocate(draft[i],j,d);setup();document.querySelector(`[data-alloc="${i},${j},${d}"]`)?.focus({preventScroll:true})});document.querySelectorAll('[data-reset]').forEach(e=>e.onclick=()=>{let p=draft[+e.dataset.reset];p.attrs=zeroAttrs();trimWisdom(p);normalizeEquipment(p);setup()});document.querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{draft.splice(+e.dataset.remove,1);setup()});bindWisdom(true);bindTalents(true);bindEquipmentExtra(true);}
function start(){if(draft.some(p=>remaining(p)!==0||!canWeapon(p,p.weapon)||!hasLearned(p)||!initialTalent(p)))return;if(load()&&!confirm('¿Iniciar otra partida? Se reemplazará la partida guardada.'))return;state={fireStandard0103:true,scale55:true,stats58:true,physicalVersion59:true,stage:0,round:1,party:draft.map((d,i)=>({...d,name:d.name.trim()||'Aprendiz '+(i+1),id:'p'+i,level:1,attrs:[...d.attrs],learned:{...d.learned},hp:5,fv:1,actions:0,attacks:0,tach:0,boost:0,shield:0,root:0,echo:'laser',upgrade:0,saves:0,talents:[...d.talents],tp:0,gear:{armor:d.gear?.armor??1,relics:[],weaponLevels:{},armorLevels:{}}})),log:[],phase:'camp',active:0,enemies:[],fam:[],walls:[],gold:24,stock:{armor:[...new Set([...ARM.keys()].filter(i=>ARM[i].req===0).concat(draft.map(p=>p.gear.armor)))],relic:['none'],weapons:[...WEAP.keys()]}};initState(state);campTab='party';save();render();}
function newEncounter(){state.grenades34=[];state.mines32=[];for(const p of state.party)for(const key of Object.keys(p))if(key.endsWith('62')||key.endsWith('63'))delete p[key];for(const p of state.party)for(const k of ['pain61','bleed61','calm61','fury61','drive46','flare44','art44','mine44','peak44','guard44','pierce44','heavy44','edge40','blunt40','shots39','reserve39','line38','bullets37','suit37','master37','enRepair','enShoulder','ammo35','spent34','rapid33','altUsed33','ammoChoice33','peak32','weapon32','armor32','super32','rollers32','physical59','berserk59','ammo32','speed32','crit32'])delete p[k];state.party.forEach(p=>{p.hp=Math.max(1,p.hp);for(const k of ['guard26','rush26','spin25','stamp25','baOrch','baDirector','baSongs','hymnBonus','baAim','baFocusCount','baFrenzy','baShotWeapon','baWindUsed','baThirstUsed','baPendingAction','baOpening','baCleaveHits','baCounterUsed'])delete p[k];delete p.geniusUsed;delete p.baScavenged;delete p.baIraPoints;delete p.baFurySpent;delete p.baFuryBoost;delete p.baIraCrit;delete p.baFinishers;delete p.baReady;delete p.baGuard;delete p.baTarget;delete p.baCry;delete p.baInactive;delete p.auraSpent;delete p.digs;delete p.burrow;delete p.digCritReady});state.party.forEach(p=>p.conjured={});state.conjured={};state.airZones=[];state.geysers=[];state.headSerial=0;state.party.forEach(p=>{p.bloodPower=0;p.conjuredUsed={};p.armorBroken=false;p.shieldRound=-1;resetEarth(p);p.waterArmUsed=false;p.headActed=false;p.headChosen=null;p.waterLashes=0;p.combustionUsed=false;p.windRepeated=false;p.windPending=false;p.airZoneFreeUsed=false;p.airMoveBonus=0});let map=MAPS[state.stage];state.phase='battle';state.round=1;state.party.forEach(reset45);state.fam=[];state.walls=map.walls.map(([x,y])=>({x,y,ttl:999}));state.party.forEach((p,i)=>{Object.assign(p,{x:1,y:2+i*2,hp:getStats(p).hp,fv:getStats(p).fv,actions:getStats(p).actions,boost:0,physBoost:0,shield:0,root:0,tach:0,attacks:0,armor:getStats(p).armor,armorDur:getStats(p).dur,focusUsed:false,heartUsed:false,slow:0,taunt:0,saves:getStats(p).saves,empower:0,tiger:false,bear:false,wolf:false,wolfTurns:0,ultUsed:false,furyUsed:false,birdUsed:false,subtle:false,seed:null,thorns:{},used:{},pain:{},burnPain:0,burnDue:0,burnCasts:0,chaosLoads:0,chaosDue:false,distortionMarks:0,adapted:[],judgmentUsed:false,territoryRound:0,territoryCount:0,renew:[],rejuv:[],talTurn:{}})});let n=Math.max(1,map.count+state.party.length-3);state.enemies=Array.from({length:n},(_,i)=>({id:'e'+i,name:(state.stage>=2&&i===0?['','','Custodio mayor','Capataz de hierro','Guardián de las profundidades'][state.stage]:map.enemy+' '+(i+1)),x:8-(i%2),y:1+i*2,hp:map.hp+(state.stage>=2&&i===0?5:0),max:map.hp+(state.stage>=2&&i===0?5:0),dmg:map.dmg,armor:state.stage>1?2:state.stage===1?1:0,stun:0,root:0,aberration:!(state.stage>=2&&i===0),range:state.stage>=1&&i===1?3:1,corrupt:0}));assignEnemies50(state.enemies,state.stage);for(const e of state.enemies)normInitEnemy(e,state.stage);init57();order51();state.active=0;selected='move';log(map.title+' — comienza el encuentro.');spectralStart();advance51(0)}
const alive=p=>!!p&&p.hp>0, allUnits=()=>[...state.party,...state.enemies,...state.fam].filter(t=>alive(t)&&!t.burrow), current=()=>state.party.find(p=>p.id===state.order[state.active]);const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));const wall=(x,y)=>state.walls.some(w=>w.x===x&&w.y===y);const at=(x,y)=>allUnits().find(p=>p.x===x&&p.y===y);const free=(x,y)=>x>=0&&x<10&&y>=0&&y<10&&!wall(x,y)&&!at(x,y);
function reachable(p,max){if(p.id?.startsWith('e')&&havens31().length)return zoneReach31(p,max);let q=[{x:p.x,y:p.y,d:0}],seen=new Set([p.x+','+p.y]),r=[];while(q.length){let a=q.shift();if(a.d===max)continue;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let x=a.x+dx,y=a.y+dy,k=x+','+y;if((dx||dy)&&!seen.has(k)&&free(x,y)){seen.add(k);let b={x,y,d:a.d+1};q.push(b);r.push(b)}}}return r}
function skillDef(p,k){if(k==='echo'){let a=S[p.echo]||S.laser;return ['Eco: '+a[0],'enemy',a[2],1,'Imita un ataque a potencia reducida.']}if(k==='move')return ['Mover','empty',getStats(p).move,0,'Avanza hasta '+getStats(p).move+' casilla(s) por una ruta libre.'];if(k==='hit')return [p.tiger?'Zarpazo':S.hit[0],'enemy',p.tiger?1:WEAP[p.weapon][2],0,p.tiger?'Golpe cuerpo a cuerpo en forma de tigre.':S.hit[4]];return S[k]}
function valid(p,k,x,y){if(!p||!alive(p)||(p.actions<1&&!evBonus(p,k)&&!quickFree(p,k))||state.phase!=='battle'||!canUseSkill(p,k))return false;let s=skillDef(p,k),t=at(x,y),d=distance(p,{x,y});if(!s||d>s[2])return false;
if(k==='bladeStorm'&&!state.enemies.some(e=>alive(e)&&distance(e,p)===1))return false;
if(k==='disarm')return d===1&&state.enemies.includes(t)&&alive(t);
if(k==='baExecute')return d===1&&state.enemies.includes(t)&&alive(t)&&2*t.hp<t.max;
if(k==='separate')return state.enemies.includes(t)&&!!separationLanding(p,t);
if(k==='shout')return d>0&&!wall(x,y)&&coneEnemies(p,x,y).length>0;
if(k==='charge')return d>=2&&state.enemies.includes(t)&&!!rushCell(p,t,k);
if(k==='intervene')return t!==p&&state.party.includes(t)&&!!rushCell(p,t,k);
if(k==='knockdown'||k==='lowKick')return d===1&&state.enemies.includes(t);
if(k==='pummel')return d===1&&state.enemies.includes(t)&&(p.actions>0||comboReady(p,t)&&comboFree(p,k));
if(k==='move')return !p.root&&reachable(p,s[2]).some(a=>a.x===x&&a.y===y);if(s[1]==='herb')return !!t&&t.herbal&&t.owner===p.id&&alive(t);if(s[1]==='enemy')return t&&t.id.startsWith('e')&&(k!=='charge'||distance(p,t)===1||reachable(p,getStats(p).move).some(a=>distance(a,t)===1));if(s[1]==='ally')return t&&t.id.startsWith('p')&&(k!=='link'||t!==p&&t.cls!=='mistico');if(s[1]==='empty')return free(x,y);if(s[1]==='any')return t&&(t.id.startsWith('e')||t.id.startsWith('p'));if(s[1]==='area')return !wall(x,y);return s[1]==='self'&&t===p;}
function damage(t,n,ignore=0){if(t.burrow)return 0;if(starTarget58===t){t.dodged=false;t.hp--;return 1}if(echoRealTarget===t){let d=Math.min(t.hp,n);t.hp-=d;return d}t.dodged=false;if(n<=0)return 0;if((t.id.startsWith('p')||t.initiative53)&&n>0&&t.saves>0){t.saves--;t.dodged=true;log(t.name+' esquiva el golpe · quedan '+t.saves+' salvamentos.');return 0}if(t.suit37){
 const suit=t.suit37,loss=Math.max(0,n-3),taken=Math.min(loss,suit.hp);
 suit.hp-=taken;
 log('Exotraje · absorbe '+taken+' de daño. Quedan '+suit.hp+' PS.');
 if(!suit.hp){delete t.suit37;log('Exotraje destruido.')}
 n=loss-taken;if(!n)return 0
}let player=t.id.startsWith('p'),a=Math.max(0,(t.armor||0)+(t.protection53||0)-ignore),v=player?Math.max(0,Math.max((t.cls==='evocador'||adapted(t)==='evocador')?0:1,n-getStats(t).reduction-protect26(t))-a):Math.max(t.evWall||t.evSkeleton?0:1,n-a-earthBearReduction(t)-(t.resist57||0));if(player&&t.armorDur>0&&!evPeriodic&&!guard44(t)){t.armorDur--;if(t.armorDur===0){t.armor=0;t.armorBroken=true;if(ARM[t.gear?.armor||0].actions===1&&current()===t)t.actions=Math.max(0,t.actions-1);log(t.name+' · armadura rota.');}}if((player||t.stats52)&&v>0&&hasOffShield(t)&&t.shieldRound!==state.round){t.shieldRound=state.round;let blocked=Math.min(v,offhandItem(t).block||1);v-=blocked;log(t.name+' bloquea '+blocked+' daño con su escudo.');}if(t.earthFort){let s=Math.min(t.earthFort,v);t.earthFort-=s;v-=s}if(t.shield){let s=Math.min(t.shield,v);t.shield-=s;v-=s}const evBlock=evShieldAbsorb(t,v);v=shareDamage(t,reprisal(t,evBlock.v));t.hp=Math.max(0,t.hp-v);if(player)evPreserve(t);earthLastStand(t);evShieldBurst(t,evBlock.broken);if(v>0&&t.seed&&t.id.startsWith('p')&&alive(t)){const seed=t.seed;t.seed=null;const h=restore(t,seed.heal);log(t.name+' · Semilla vital: +'+h+' PS.')}if(t.herbal&&!alive(t))lastFlower(t);if(t.id.startsWith('p')&&!alive(t))enforceHerbalLinks();return v}
function hurt(p,t,base,ignore=0,magic=true,ability=magic,recordHit=null){if((p.casting==='hit'?contactBasic(p):contactSkill(p.casting))||(!magic&&!ability&&p.copyEnemy?.range===1))base+=spectralStrike(p,t,p.casting);
 if(p.cls==='aruspice'){
 const close=p.casting==='hit'?contactBasic(p):contactSkill(p.casting);
 base+=rawFlesh(p)+(close?sacrificeBonus(p):0);
 if(close&&p.casting==='hit'&&t.bindingVines?.[p.id])base+=2
}if(ability&&FIXED_WEAPON_SKILLS.has(p.casting))base+=skillPower(p,p.casting);else if(ability&&['gold','viridian','enHarpoon','pulse','enIntense','enCharged','laser','strike','charge','bomb','rage','echoWave'].includes(p.casting))base+=skillPower(p,p.casting);let st=getStats(p),sab38=claim38(p,t),step=sab38||p.casting==='sniper'?0:basicSteps(p);if(step)step*=cover44(p,t);p.attacks+=step;let n=Math.max(1,Math.floor(base+(ability?skill58(p,p.casting)+(magic&&!echoMagic&&hasTalent(p,'power')?2*echoRank(p,'power'):0):0)+(p.boost||0)+(ability?(p.castBonus||0):0)+(ability&&p.cls!=='aruspice'?Math.max(0,rank(p,p.casting)-1):0)+(magic?0:(p.physBoost||0))+(hasTalent(p,'signature')&&p.cls==='barbaro'&&p.hp<=st.hp/2?2:0)));p.boost=0;if(!magic)p.physBoost=0;let crit=sab38||!!p.forcePulse33||p.casting==='sniper'||p.attacks%st.critEvery<step;if(!crit&&p.baIraCrit>0){crit=true;p.baIraCrit--}if(p.digCritReady&&(p.casting==='hit'?contactBasic(p):contactSkill(p.casting))){crit=true;delete p.digCritReady}if(p.disarmed26)crit=false;if(isShot33(p.casting))p.pulseCrit33=crit;if(crit&&(p.casting==='hit'?contactBasic(p):contactSkill(p.casting)))prime45(p);if(crit)n+=st.crit;const weaponBasic=!magic&&p.casting==='hit'&&!p.tiger&&!p.bear&&!p.wolf;if(weaponBasic&&weaponFamily(p.weapon)===5&&crit)n+=2;if(weaponBasic&&weaponFamily(p.weapon)===6)ignore=Math.max(ignore,1);if(weaponBasic&&weaponFamily(p.weapon)===9&&!p.talTurn?.industrialBlade){(p.talTurn??={}).industrialBlade=true;n++}const wb=waterBonus(p,t,crit);n+=wb.bonus;ignore=Math.max(ignore,wb.ignore);n+=painfulBonus(p,t);if(!magic&&p.tiger&&p.casting==='hit'&&talRank(p,'wild')&&!p.talTurn.wild){p.talTurn.wild=true;n+=talRank(p,'wild')}let animal=!magic&&(p.tiger||p.bear)&&['hit','scratch'].includes(p.casting)&&distance(p,t)===1;if(animal&&talRank(p,'jugular')&&t.hp<=p.level+2){n+=p.level+2;log(p.name+' · A la yugular: +'+(p.level+2)+' daño.');}let raw=Math.max(0,n+battlePresence(p)+takeCry(p)-distDamageCut(p));
 if(p.casting==='hit'&&contactBasic(p)&&p.super32){
  raw=Math.floor(raw*p.super32/100)+boost44(p);delete p.super32;const inhibit=echoRank(p,'enInhibit');if(inhibit)t.inhibit44=inhibit;
 }if(p.extraBoost33)raw=Math.floor(raw*1.5);if(recordHit)recordHit(raw);let v=battleHit(p,t,raw,ignore);meleeEffects(p,t,crit,v);let sacred=magic&&['spiral','expiation','penance'].includes(p.casting);log(`${p.name} inflige ${v}${sacred?' de daño sagrado':''} a ${t.name}${crit?' (crítico)':''}.`);if(crit&&v>0){if(combatRank(p,'baAim')&&!p.talTurn?.aimUsed)p.baAim=true;criticalPain(p,t);fireCritical(p,t);}if(v>0&&animal){addClaw(p,t);if(crit)addGreatClaw(p,t);}return v}
// Radiancia: el sobreesfuerzo acumula sufrimiento propio durante todo el combate.
function burnPenalty(p){return (p.level||1)*(1+(p.burnPain||0))}
function applyRadiantBurnUnit(p){if(!p.burnDue)return 0;let n=p.burnDue;p.burnDue=0;p.burnCasts=(p.burnCasts||0)+1;let m=talRank(p,'masochism');if(m&&p.burnCasts<=m){let h=restore(p,n);p.burnPain=(p.burnPain||0)+3;log(p.name+' · Masoquismo: recupera '+h+' PS y gana 3 cargas de sufrimiento propio.');return 0}if(m===2){p.hp=0;p.burnPain=(p.burnPain||0)+1;log(p.name+' muere por el tercer sobreesfuerzo de Masoquismo II.');return n}p.hp=Math.max(0,p.hp-n);evPreserve(p);p.burnPain=(p.burnPain||0)+1;log(p.name+' sufre '+n+' PS de quemadura por sobreesfuerzo · '+p.burnPain+' carga(s) de sufrimiento propio.');return n}
// Barión: el riesgo aumenta por lanzamiento insuficiente, no por punto de FV faltante.
function applyRadiantBurn(p){if(immune31(p)){p.burnDue=0;p.burnUnits=0;return 0}if(!p.burnDue)return 0;const units=Math.max(1,p.burnUnits||1);p.burnUnits=0;let total=0;for(let i=0;i<units&&alive(p);i++){p.burnDue=burnPenalty(p);total+=applyRadiantBurnUnit(p);}p.burnDue=0;return total;}
function chaosCount(p){return Number.isSafeInteger(p.chaosLoads)&&p.chaosLoads>=0?p.chaosLoads:0}
function chaosChance(p,next=true){return Math.min(100,10*(chaosCount(p)+(next?1:0)))}
function markCount(p){return Number.isSafeInteger(p.distortionMarks)&&p.distortionMarks>=0?p.distortionMarks:0}
function chaosRisk(p,deficit=1){let safe=1;for(let i=1;i<=deficit;i++)safe*=1-Math.min(100,10*(chaosCount(p)+i))/100;return Math.round((1-safe)*1000)/10;}
function chaosChecks(p){const units=Number(p.chaosDue)||0;p.chaosDue=0;const risks=[];for(let i=1;i<=units;i++)risks.push(Math.min(100,10*(chaosCount(p)-units+i)));return risks;}
function applyChaos(p){if(p.cls!=='conjurador'||!p.chaosDue)return;for(const chance of chaosChecks(p)){if(Math.random()*100>=chance){log(p.name+' · Barión inestable: sin accidente ('+chance+' %).');continue;}const targets=state.party.filter(alive);if(!targets.length)continue;const t=targets[Math.min(targets.length-1,Math.floor(Math.random()*targets.length))];const n=Math.max(1,p.level||1),v=damage(t,n);if(v>0){log(p.name+' · Reacción caótica: '+t.name+' recibe '+v+' daño.');if(alive(t))distAdd(p,t);}else log(p.name+' · Reacción caótica: '+t.name+' evita el daño; no recibe marca.');}}
function failedSummon(p,x,y){if(!p.chaosDue)return false;const checks=chaosChecks(p).map(chance=>Math.random()*100<chance);if(!checks.some(Boolean))return false;let i=0;while(state.enemies.some(e=>e.id==='eDemon'+i))i++;let hp=2+Math.max(1,p.level||1);state.enemies.push({...summon53(),id:'eDemon'+i,name:'Demonio invocado',x,y,hp,max:hp,dmg:1+Math.max(1,p.level||1),armor:0,range:1,stun:0,root:0,corrupt:0,aberration:true,demon:true,maxFV:0,fv:0});log(p.name+' pierde el control de la invocación: aparece un demonio HOSTIL.');return true;}

function usesAura(p){return p.cls==='barbaro'||p.cls==='encantador'}
function spend(p,k){delete p.baExtra26;let cost=skillDef(p,k)[3];if(k==='enCharged')p.actions--;if(useAmmo33(p,k)){wildConsume(p,k==='pulse'?'throwStone':'throwKnife');(p.altUsed33??={})[k]=true;delete p.ammoChoice33[k]}if(geniusFree(p,k)){p.geniusUsed=true;log(p.name+' · Ingenio: habilidad sin coste de FV.')} p.chaosDue=0;p.casting=k;p.castBonus=0;p.burnDue=0;p.burnUnits=0;p.castOver=false;p.castMagic=cost>0;if(adaptationFree(p,k)){p.adapted??=[];p.adapted.push(k);cost=0;log(p.name+' · Adaptación: transformación gratuita.');}else if(!(k==='airzone'&&airRank(p,'windpersist')===2&&!p.airZoneFreeUsed)&&!(k==='arrival'&&quickFree(p,k)&&fireRank(p,'quickFire')===2)&&!['move','hit','gel'].includes(k)&&p.empower&&!(k==='enImprove'&&p.hot45===2)){cost=0;p.castBonus=p.empower;p.empower=0;log(p.name+' consume Potenciación.');}if(action24){action24.cost=cost;action24.skill=skillPool(p).includes(k)}
if(isShout24(k))p.baSongs=(p.baSongs||0)+1;
if(action24&&k==='turret')action24.skill=true;if(EN37.includes(k)){p.ultUsed=true;p.actions-=2}if(BA25.includes(k))p.ultUsed=true;if(k==='bladeStorm')p.actions-=2;else if(isShot(k))payShot(p,k);else if(k==='pummel'&&p.baFreeCast){delete p.baFreeCast;log(p.name+' · Paliza sin gastar acción.')}else if(freePath(p,k)){log(p.name+' · Aparición: Senda sin gastar acción.')}else if(evBonus(p,k))evPay(p,k);else if(k==='arrival'&&quickFree(p,k)){p.talTurn.quickFire=true;log(p.name+' · Magia rápida: sin gastar acción.');}else if(!['tiger','bear','wolf','bloodPrice'].includes(k))p.actions--;if(['tiger','bear','wolf'].includes(k))p.bloodPower=0;if(p.cls==='aruspice'&&cost>p.fv){p.burnUnits=cost-p.fv;p.burnDue=burnPenalty(p);p.castOver=true;p.fv=0;return;}if(usesAura(p)&&cost>0&&p.fv===cost){p.fv=0;p.auraSpent=true;syncPartyAura();log(p.name+' gasta su última FV al usar '+S[k][0]+'. Aura agotada hasta el próximo combate.');return}if(cost>0&&p.fv<cost){let deficit=cost-p.fv;p.fv=0;let n=3*deficit;if(p.cls==='arcanista'){acFadeGain(p,deficit);p.castOver=true;}else if(p.cls==='evocador'){evOverexert(p,deficit);p.castOver=true;}else if(p.cls==='conjurador'){p.chaosLoads=chaosCount(p)+deficit;p.chaosDue=deficit;p.castOver=true;log(p.name+' acumula '+deficit+' carga(s) de inestabilidad · Total ×'+p.chaosLoads+'.')}else if(!immune31(p)){p.hp=Math.max(0,p.hp-n);log(p.name+' sufre '+n+' de daño por sobreesfuerzo.')}}else p.fv-=cost;if(p.cls==='arcanista'&&cost>0)p.tach++;if(cost>0&&hasTalent(p,'focus')&&p.fv===0&&!p.focusUsed){p.fv=1;p.focusUsed=true;log(p.name+' recupera voluntad por Concentración.');}}
function act(x,y){let p=current(),k=selected;if(!valid(p,k,x,y))return;let dragging38=k==='move'&&p.rollers32&&hook38(p)?towPath38(p,x,y):null;let t=at(x,y),st=getStats(p);if(k==="pummel")p.baFreeCast=comboReady(p,t)&&comboFree(p,k);spend(p,k);if(alive(p)&&!(p.cls==='conjurador'&&k.startsWith('familiar_')&&failedSummon(p,x,y))){switch(k){case'enMissile':missile39(p,t);break;case'enImprove':improve45(p);break;case'enFlare':light44(p,{x,y},rank(p,k));break;case'enHeavy':heavy44(p,t);break;case'enHarpoon':case'enDismantle':gearAct38(p,t,k);break;case'enTime':case'enSuit':case'enMaster':case'enEject':cast37(p,k,t,x,y);break;case'corona':case'bloodcorrupt':case'wolf':ultimateAct(p,k);break;case'bindVines':case'tearFlesh':case'bloodPrice':case'vine':case'thorns':case'seed':case'flower':case'bird':case'tiger':case'bear':case'agony':case'fury':case'scratch':case'spiral':case'heal':case'boost':case'calm':case'herbal':case'lash':case'wounds':case'rejuvenate':case'expiation':case'penance':radiantAct(p,k,t,x,y);break;case'move':case'teleport':case'jet':{const steps=k==='move'&&p.bleed61?(reachable(p,skillDef(p,k)[2]).find(a=>a.x===x&&a.y===y)?.d||distance(p,{x,y})):0;if(k==='move')spectralMove(p,x,y);if(dragging38)tow38(p,dragging38);p.x=x;p.y=y;bleed61(p,steps);if(p.gravity62)damage(p,steps);mine62(p);}if(k==='move')p.airMoveBonus=0;log(p.name+' se desplaza.');break;case'hit':powerProgress(p,k);let mirrorBonus=(p.baExtra26||0)+(p.ecoNext||0)+ecoRecover(p);p.ecoNext=0;hurt(p,t,st.directBase+mirrorBonus+(p.wolf?4:p.tiger?1+rank(p,'tiger'):0),0,false);break;case'gold':case'viridian':hurt(p,t,st.unarmed+1);break;case'pulse':case'enIntense':case'enCharged':shoot33(p,t,k);break;case'laser':hurt(p,t,st.unarmed+2,1);break;case'strike':hurt(p,t,st.unarmed+2,0,false,true);break;case'sniper':fireShot(p,t,k);break;case'stampede':stampede25(p);break;case'bladeStorm':p.spin25=3;spin25(p);break;case'adrenaline':case'guardAura':case'disarm':cast26(p,k,t);break;case'enEdge':case'enCrit':case'enFocus':case'enBlunt':case'enDrive':case'enChannel':case'enLife':case'enWill':case'enInsight':case'enAdapt':case'enSkill':case'enLight':case'enSuper':case'enRepair':case'enShoulder':case'enSkate':case'enGrenade':case'enContact':case'enProximity':cast32(p,k,t,x,y);break;case'baHymn':hymn(p);break;case'baExecute':executeEnemy(p,t);break;case'baProvoke':provoke(p,t);break;case'berserk':berserk(p);break;case'focusShot':case'heavyShot':fireShot(p,t,k);break;case'baFury':castFury(p);break;case'baShock':case'maneuver':case'prepare':case'shout':barbTechnique(p,k,t,x,y);break;case'separate':separation(p,t);break;case'knockdown':case'lowKick':case'charge':case'intervene':case'headhunter':case'pummel':case'cry':barbAct(p,k,t,st);break;case'bomb':hurt(p,t,st.unarmed,1);t.armor=Math.max(0,t.armor-1);break;case'beetle':state.fam=state.fam.filter(f=>f.owner!==p.id||f.turret32);state.fam.push({id:'f'+p.id,owner:p.id,name:'Escarabajo',x,y,hp:6+(hasTalent(p,'signature')?3:0),max:6+(hasTalent(p,'signature')?3:0),dmg:3+Math.floor(effectiveAttr(p,8)/3)+(hasTalent(p,'signature')?2:0),armor:0,taunt:1});log(p.name+' despliega su familiar.');break;case'normal':if(t.id.startsWith('e')&&t.aberration&&t.hp<=6){t.hp=0;log(p.name+' destierra a '+t.name+'.')}else{t.root=0;t.stun=0;t.slow=0;t.shield=0;t.boost=0;t.empower=0;t.renew=[];t.rejuv=[];t.seed=null;t.thorns={};t.subtle=false;t.calm={};t.tiger=false;t.bear=false;t.wolf=false;t.wolfTurns=0;t.fury=false;state.party.forEach(a=>{if(a.pain)delete a.pain[t.id]});t.physBoost=0;t.corrupt=0;t.distortionMarks=0;log(p.name+' disipa los efectos de '+t.name+'.')}break;case'barrier':state.walls.push({x,y,ttl:2});log(p.name+' levanta una barrera de Éter.');break;case'liberate':t.root=0;t.slow=0;t.shield=4+(hasTalent(p,'signature')?3:0);log(p.name+' libera y protege a '+t.name+'.');break;case'chrono':state.enemies.filter(e=>alive(e)&&distance(e,{x,y})<=(hasTalent(p,'signature')?2:1)).forEach(e=>e.stun=1);log(p.name+' detiene el tiempo en una cronosfera.');break;case'echo':hurt(p,t,Math.ceil((st.unarmed)*(hasTalent(p,'signature')?1:.75))+weaponPower(p),0);break;case'link':p.echo=echoSource(t);log(p.name+' reproduce la técnica de '+t.name+'.');break;case'echoGuard':p.shield=3;log(p.name+' activa una protección imitada.');break;default:advancedAct(p,k,t,x,y,st);break;}}if(alive(p))boilingBlood(p);applyRadiantBurn(p);applyChaos(p);p.castBonus=0;p.casting=null;selected='move';if(k==='evFinal'||(k==='evSleep'&&p===t)){
 if(!check())endTurn();else{save();render()}return
}if((k==='bird'||k==='dig')&&!check()){endTurn();return}if(k!=='bird')check();save();render()}
function check(){release57();enforceHerbalLinks();if(!state.party.some(alive)){state.phase='lost';log('El grupo ha caído.');return true}if(!state.enemies.some(alive)){state.phase=state.stage===MAPS.length-1?'won':'victory';state.party.forEach(p=>{p.level++;p.upgrade+=p.level%5===0?2:1;p.tp++;});state.gold+=MAPS[state.stage].reward;log('Encuentro superado. El grupo sube de nivel y recibe '+MAPS[state.stage].reward+' monedas.');return true}return false}
function collect36(p){
 if(!alive(p)||p.cls!=='encantador'||state.phase!=='battle')return;
 const stones=3*echoRank(p,'enCollector');
 if(!stones)return;
 p.inventory??={};
 p.inventory.stone=(p.inventory.stone||0)+stones;
 log(p.name+' · Recolector deposita '+stones+' piedras. Total: '+p.inventory.stone+'.')
}
function beginTurn(p){delete p.used45;delete p.guard44;delete p.pierce44;if(p.flare44&&--p.flare44.left<=0)delete p.flare44;begin38(p);collect36(p);repair35(p);delete p.edge40;delete p.blunt40;delete p.crit32;delete p.speed32;delete p.rollers32;grantPhysical(p,p.cls==='encantador'?echoRank(p,'enDrones'):evStrikeRank(p));if(p.guard26&&--p.guard26.left<=0)delete p.guard26;delete p.baDirector;delete p.baSongs;delete p.baFrenzy;earnIra(p,3);delete p.baReady;for(const a of state.party)if(a.baGuard?.id===p.id)delete a.baGuard;syncPartyAura();if(!alive(p))return;delete p.spMarks;if(p.evPath){if(p.evPath.waiting)p.evPath.waiting=false;else delete p.evPath}p.used={};p.pain={};p.talTurn={};p.subtle=false;state.party.forEach(a=>{if(a.thorns)delete a.thorns[p.id]});expireRejuv(p);if(p.wolf&&p.wolfTurns>0){p.tiger=true;p.bear=true}else{if(p.wolf)log(p.name+' recupera su forma humana.');p.wolf=false;p.wolfTurns=0;p.tiger=false;p.bear=false;}state.enemies.forEach(e=>{if(e.calm)delete e.calm[p.id]});let st=getStats(p);if(st.hpRegen&&p.hp<st.hp)p.hp=Math.min(st.hp,p.hp+st.hpRegen);p.fv=Math.min(st.fv,p.fv+st.regen);maintainConjurations(p);photosynthesisStart(p);maintainHerbal(p);masteryStart(p)}
function endTurn(){if(current()?.burrow?.ready)return;if(state.phase!=='battle'||current()?.windPending)return;let p=current();if(p){endHero62(p);clearPhysical(p);delete p.calm61;if(p.bleed61)p.bleed61--}if(alive(p)&&fire35(p)&&check()){save();render();return}if(p){delete p.bullets37;delete p.rollers32;delete p.rush26;delete p.stamp25;delete p.baSongs;delete p.baDirector;delete p.digCritReady;delete p.spMarks;if(alive(p)){herbalEnd(p);renewEnd(p)}if(p.wolf)p.wolfTurns=Math.max(0,p.wolfTurns-1);else p.tiger=false;p.bloodPower=0;p.used={};p.pain={};p.actions=0;p.earthDazedActive=0;}if(state.timeline51&&state.enemies.every(e=>Number.isInteger(e.agility))){
 const at=state.timeline51.findIndex(t=>t.id===p.id);
 return advance51(at+1)
}while(++state.active<state.order.length){if(alive(current())){beginTurn(current());selected='move';check();save();render();return}}enemyRound()}
function allies51(){syncPartyAura();fireTurrets32();for(let f of state.fam.filter(alive)){if(f.herbal||f.manual||f.turret32)continue;let t=state.enemies.filter(alive).sort((a,b)=>distance(a,f)-distance(b,f))[0];if(!t)break;if(distance(f,t)>2&&!f.stationary){let r=reachable(f,2).sort((a,b)=>distance(a,t)-distance(b,t))[0];if(r&&distance(r,t)<distance(f,t)){f.x=r.x;f.y=r.y}}if(distance(f,t)<=2){let v=damage(t,f.dmg);log(f.name+' inflige '+v+' a '+t.name+'.')}}}
function enemies51(enemies){for(let e of enemies){if(!alive(e)||e.plant61||e.stationary62)continue;if(e.sleep62)delete e.sleep62;let budget33=enemyBudget33(e)+(e.haste62||0);delete e.haste62;delete e.pulseDebt;normInitEnemy(e,state.stage);spent57(e);if(e.regen53)e.fv=Math.min(e.maxFV,e.fv+e.regen53);airEnemyTick(e,'start');if(!alive(e))continue;start57(e);if(!alive(e))continue;if(!state.party.some(alive))break;let skip=e.ecoSkip||e.baKicked;delete e.ecoSkip;if(skip){log(e.name+' pierde su ataque por '+(e.baKicked?'Patada':'Usurpación')+'.');delete e.evPossess;e.fury=false}if(e.stun){e.stun--;delete e.evPossess;log(e.name+' pierde su turno por aturdimiento.');clawEnd(e);continue}if(!skip)budget33=remove38(e,budget33);if(!budget33){if(e.root)e.root--;clawEnd(e);continue}if(challenged(e)){delete e.evPossess;e.fury=false}if(evPossessedTurn(e)){clawEnd(e);continue}if(e.fury&&!(distCount(e)>=4&&!distBoss(e))){furyTurn(e);clawEnd(e);continue}let targets=[...state.party,...state.fam].filter(alive).sort((a,b)=>((b.taunt||0)+(b.bear?1:0))-((a.taunt||0)+(a.bear?1:0))||prefer63(e,a)-prefer63(e,b)||priority61(e,a)-priority61(e,b)||distance(a,e)-distance(b,e));let t=chooseEnemyTarget(e,targets);if(!t){clawEnd(e);continue}const rad=e.rad61&&!skip&&!(distCount(e)>=4&&!distBoss(e));
 const ai=e.ai62&&!skip&&!(distCount(e)>=4&&!distBoss(e))&&!t.id.startsWith('e');
 const b={left:budget33,basic:0};
 if(ai)opening62(e,t,b);
 else if(rad){
  radiance61(e,t,true);
  if(alive(e)&&!e.root&&!evImmobile(e)&&distance(e,t)>1&&distance(e,t)<=enemyMove(e)+1&&e.archetype==='centinela'&&!immune31(t)&&cast61(e,'vine',t))budget33--;
  move61(e,t)
 }else if(distance(e,t)>enemyRange(e)&&!e.root&&!evImmobile(e)){let r=reachable(e,enemyMove(e)).sort((a,b)=>distance(a,t)-distance(b,t))[0];if(r&&distance(r,t)<distance(e,t)){if(e.acGravity)e.acGravity.travel=r.d;enemyTravel(e,r)}}if(e.root)e.root--;if(e.stun){e.stun--;clawEnd(e);continue}if(!ai)b.left=budget33;
 while(alive(e)&&alive(t)&&(b.left>0||b.basic>0)){
 if(ai&&b.left>0&&plan62(e,t,b))continue;
 if(b.left>0)b.left--;else{b.basic--;if(distance(e,t)!==1)break}
 if(rad&&alive(e)&&radiance61(e,t))continue;
 if(alive(e)&&!skip&&distance(e,t)<=enemyRange(e)&&!(distCount(e)>=4&&!distBoss(e))){let magic=!e.rad61&&!e.ai62&&!e.skeleton62&&normEnemyCast(e);if(e.disarmed26&&!magic){log(e.name+' no puede atacar por Desarmar.');break}if(!alive(e)){break;}let armorBonus;[t,armorBonus]=interceptAttack(territoryIntercept(t));if(t.baReady){preparedCounter(t,e);if(e.cjCurse){e.corrupt=0;e.cjCurse=false}else if(e.corrupt)e.corrupt--;break}evAttackShieldOwner=t.evShield?.owner;let v=normEnemyDamage(e,t,Math.max(0,attack57(e,magic)+(magic?Math.floor((e.cunning||0)/2)+(e.spell53||0):0)-(e.corrupt||0)-calmValue(e)-enemyAirWeak(e)-(e.evChill?.damage||0)-fearCut(e)-armorBonus),magic);earthRetaliate(t,v);wildSpinesAttack(e,t,v);log(e.name+(magic&&e.school57?' · '+e.school57:'')+' golpea a '+t.name+' por '+v+'.');if(v>0&&distance(e,t)===1&&t.thorns){let th=Object.values(t.thorns).reduce((a,b)=>a+b,0);if(th>0){let d=damage(e,th);log(e.name+' recibe '+d+' daño de Espinas.')}}if(e.cjCurse){e.corrupt=0;e.cjCurse=false}else if(e.corrupt)e.corrupt--;if(v>0&&magic&&t.id.startsWith('p')&&alive(t)&&!t.dodged&&!evAnchor(t)){t.root=2;t.normRootMagic=true;log(t.name+' queda inmovilizado.')}evOffense(e,t);evAttackShieldOwner=null;}}end62(e);clawEnd(e)}}
function finish51(){state.round++;for(const m of state.party){delete m.ecoAfter29;if(m.final31&&--m.final31<=0)delete m.final31;}[...state.party,...state.fam].forEach(a=>{if(a.taunt)a.taunt--;});state.walls=state.walls.filter(w=>--w.ttl>0);state.party.filter(alive).forEach(p=>{let st=getStats(p.copyEnemy?{...p,copyEnemy:null}:p);p.actions=Math.max(1,st.actions-(p.slow?1:0));if(p.root)p.root--;if(p.slow)p.slow--;});}
function enemyRound(){
 allies51();if(check()){save();render();return}
 enemies51(state.enemies.filter(alive));if(check()){save();render();return}
 finish51();state.active=state.order.findIndex(id=>alive(state.party.find(p=>p.id===id)));beginTurn(current());selected='move';check();log('Ronda '+state.round+'.');save();render()
}
function useTach(){let p=current();if(p.cls==='arcanista'&&p.tach>=3&&p.fv<getStats(p).fv&&alive(p)){p.tach-=3;p.fv++;log(p.name+' consume un taquión y recupera voluntad.');save();render()}}
function showUnit(p,active){let st=getStats(p),c=C[p.cls];return `<div class="unit ${active?'active':''} ${alive(p)?'':'dead'}" style="--class:${c.color}"><div class="flex"><div class="portrait" style="width:37px;height:37px">${portrait(p)}</div><div><strong>${esc(p.name)}</strong><br><small>${c.name} · Nv. ${p.level}</small>${p.auraSpent?'<div class="burn-warning">Aura agotada hasta el próximo combate</div>':''}</div></div><div class="bar"><i style="width:${100*p.hp/st.hp}%"></i></div><small>Salud ${p.hp}/${st.hp}</small><div class="bar fv"><i style="width:${100*p.fv/st.fv}%"></i></div><small>Voluntad ${p.fv}/${st.fv} · ${p.actions} acc. · Mov. ${st.move} · Alc. ${st.move+1} · Regen. PS +${st.hpRegen} · Salv. ${p.saves}/${st.saves}</small>${herbalMaintenanceBadge(p)}${p.cls==='aruspice'?` <span class="badge burn-pain" title="Sufrimiento propio permanente durante el combate">Sufrimiento ${p.burnPain||0} · Próximo sobreesfuerzo: ${burnText(p)}</span>`:''}${p.cls==='conjurador'?` <span class="badge chaos-mark" title="Inestabilidad acumulada durante el combate; probabilidad del siguiente sobreesfuerzo">Inestabilidad ×${chaosCount(p)} · Próximo riesgo: ${chaosChance(p)} %</span>`:''}${conjMaintenanceBadge(p)}${masteryHeal(p)?` <span class="badge" title="Sanación automática al inicio de su turno">Maestría: ${masteryHeal(p)} PS</span>`:''}${effectBadges(p)}${p.tiger?' <span class="badge">Tigre</span>':''}${p.bear?' <span class="badge">Oso · −'+(1+rank(p,'bear')+talRank(p,'wild'))+' daño</span>':''}${p.empower?' <span class="badge">Potenciación +'+p.empower+'</span>':''}${p.root?' <span class="badge">Atado</span>':''}${p.shield?' <span class="badge">Escudo '+p.shield+'</span>':''}</div>`}
function render(){if(!state){setup();return}if(state.phase==='camp'){camp();return}mode=state.phase==='battle'?'battle':'result';if(mode==='result'){result();return}let p=current(),c=C[p.cls],st=getStats(p),skill=skillDef(p,selected),tiles='';for(let y=0;y<10;y++)for(let x=0;x<10;x++){let t=at(x,y),v=valid(p,selected,x,y),isWall=wall(x,y),face=t?face29(t):null,cls=face?.id.startsWith('p')?C[face.cls]:null,token=t?`<span class="token ${face.id.startsWith('e')?'enemy':t.id.startsWith('f')?'familiar':''}" style="--class:${cls?.color||'#8bd9a3'}${border50(face)}">${cls?portrait(face):face.id.startsWith('e')?icon50(face):t.herbal?'✿':t.icon||'◆'}<b>${t.hp}</b>${t.id.startsWith('e')&&(painCount(t)||t.fury||clawCount(t)||greatClawCount(t))?`<em class="effect-chip">${t.fury?'! ':''}${painCount(t)?'✦'+painCount(t):''}${clawCount(t)?' ⚔'+clawCount(t):''}${greatClawCount(t)?' ✴'+greatClawCount(t):''}</em>`:''}</span>`:'';tiles+=`<button class="tile ${isWall?'wall':''} ${v?(selected==='move'?'move':'target'):''} ${t===p?'current':''} ${v&&['move','bird'].includes(selected)&&herbalBreaksAt(p,x,y)?'herb-break':''}" data-x="${x}" data-y="${y}" title="${v&&['move','bird'].includes(selected)&&herbalBreaksAt(p,x,y)?'La Herbal se marchitará · ':''}${esc(t?t.name+detail50(t)+(face!==t?' · apariencia de '+face.name:'')+' · '+t.hp+' PS'+(t.id.startsWith('e')?' · daño '+attack57(t)+' · alcance '+(t.range||1)+(painCount(t)?' · Sufrimiento '+painCount(t):'')+(t.fury?' · Furia: próximo ataque contra su bando':'')+(clawCount(t)?' · Arañazo ×'+clawCount(t):'')+(greatClawCount(t)?' · Zarpazo ×'+greatClawCount(t):''):''):((x+1)+','+(y+1)))}" aria-label="${esc((t?.name||'Casilla')+' '+(x+1)+','+(y+1))}">${(x===0||y===0)?`<span class="coord">${x===0?y+1:x+1}</span>`:''}${token}</button>`}$('#app').innerHTML=`<div class="flex between" style="margin-bottom:12px"><div><div class="eyebrow">Encuentro ${state.stage+1}/${MAPS.length} · Ronda ${state.round}</div><h2>${MAPS[state.stage].title}</h2><small>${MAPS[state.stage].intro}</small></div><button id="saveBtn">Guardar</button></div>${strip51()}<div class="battlegrid"><aside class="left"><div class="eyebrow">Grupo · Agilidad</div>${state.order.map(id=>{let a=state.party.find(p=>p.id===id);return showUnit(a,a===p)}).join('')}<div class="panel"><small>Enemigos restantes</small><div class="big">${state.enemies.filter(alive).length}</div><small>${!state.legacy51?"Mayor Agilidad, turno más temprano. En empate empieza el aliado.":"El orden mixto comenzará en la próxima ronda."}</small>${roster50()}</div></aside><section class="center panel"><div class="status"><div class="flex between"><strong style="color:${c.color}">Turno de ${esc(p.name)}</strong><span class="badge" title="Las físicas sirven para golpe básico cuerpo a cuerpo, lanzamiento normal o recoger piedras.">${p.actions}/${st.actions} normales${evLabel(p)}</span></div><small>${(p.actions||echoStarReady(p)||evBonus(p,selected)||quickFree(p,selected))?skill[0]+' · Selecciona una casilla resaltada.':'Sin acciones normales. Comprueba las acciones adicionales.'}</small></div><div class="board">${tiles}</div><div class="flex between" style="margin-top:10px"><small>Verde: movimiento · Dorado: objetivo · Gris: obstáculo${activeHerbal(p)?' · Borde naranja: se rompe el vínculo de Herbal':''}</small><button class="primary" id="end">Terminar turno →</button></div></section><aside class="right"><section class="panel combat49"><div class="eyebrow">Acciones</div>${['move','hit','rest','repair','collectStones',...(p.inventory?.knife||!p.conjured?.conjknives?.length?['throwKnife']:[]),'throwStone','throwShuriken','throwDisc',...(p.inventory?.tomahawk?['throwTomahawk']:[]),...(p.suit37?['enEject']:[]),...(p.conjured?.conjknives?.length?['throwConj']:[]),...availableSkills(p).filter(k=>k!=='throwConj')].map(k=>{let s=skillDef(p,k);return `<button class="skill ${k===selected?'selected':''}" data-skill="${k}" ${(!p.actions&&!(k==='acStar'&&echoStarReady(p))&&!evBonus(p,k)&&!quickFree(p,k))||!alive(p)||!canUseSkill(p,k)?'disabled':''}><strong>${s[0]} ${isUlt(k)||k==='invokedragon'?'· Definitiva':rank(p,k)?'· Nv. '+rank(p,k):''} ${s[3]?`· ${adaptationFree(p,k)||p.empower&&!['move','hit','gel'].includes(k)?0:s[3]} FV`:''}</strong><small>${s[4]}${s[2]>0?' · Alcance '+s[2]:''}${usesAura(p)&&skillPool(p).includes(k)&&p.auraSpent&&!free37(p,k)?'<span class="burn-warning">Aura agotada</span>':usesAura(p)&&s[3]>p.fv&&!p.empower?'<span class="burn-warning">FV insuficiente</span>':usesAura(p)&&s[3]>0&&s[3]===p.fv&&!p.empower?'<span class="burn-warning">Agotará el Aura hasta el próximo combate.</span>':p.cls==='aruspice'&&s[3]>p.fv&&!p.empower&&!adaptationFree(p,k)?`<span class="burn-warning">Sobreesfuerzo: ${burnText(p,s[3]-p.fv)}</span>`:p.cls==='conjurador'&&s[3]>p.fv&&!p.empower?`<span class="burn-warning">Inestabilidad: ${chaosRisk(p,s[3]-p.fv)} % de ${(k.startsWith('familiar_')||k==='summondemon'||k==='invokedragon')?'invocar un demonio hostil':'reacción caótica'}</span>`:''}</small></button>`}).join('')}${p.cls==='arcanista'?`<button class="skill" id="tach" ${p.tach<3||p.fv>=st.fv?'disabled':''}>Taquiones ${p.tach}/3 · Recuperar 1 FV</button>`:''}${p.fv<skill[3]&&!p.empower&&!adaptationFree(p,selected)?`<small class="notice">${usesAura(p)?'Necesitas más FV para usar esta habilidad.':p.cls==='mistico'&&['link','imitate'].includes(selected)?'Necesitas FV suficiente para iniciar la copia.':p.cls==='aruspice'?`Sin voluntad suficiente: al resolver la habilidad: ${burnText(p,skill[3]-p.fv)}.`:p.cls==='conjurador'?`Sin voluntad suficiente: ${chaosRisk(p,skill[3]-p.fv)} % de ${(selected.startsWith('familiar_')||selected==='summondemon'||selected==='invokedragon')?'invocar un demonio hostil':'causar daño accidental y Disformidad al grupo'}.`:p.cls==='arcanista'?`Sin voluntad suficiente: +${skill[3]-p.fv} cargas de Desvanecimiento.`:'Sin voluntad suficiente: puedes lanzar magia, pero sufrirás efectos secundarios.'}</small>`:''}</section><section class="panel"><div class="eyebrow">Registro del combate</div><div class="log">${state.log.map(s=>`<div>${esc(s)}</div>`).join('')}</div></section></aside></div>`;document.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>{if(b.dataset.skill==='repair'){repairAction();return}if(b.dataset.skill==='rest'){restAction();return}if(b.dataset.skill==='collectStones'){collectStones();return}if(b.dataset.skill==='throwKnife'){selectKnife();return}selected=b.dataset.skill;render()});document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>act(+b.dataset.x,+b.dataset.y));$('#end').onclick=endTurn;$('#saveBtn').onclick=()=>{let ok=save();$('#saveBtn').textContent=ok?'Guardado ✓':'No se pudo guardar'};if($('#tach'))$('#tach').onclick=useTach;}
function result(){let win=state.phase==='won',lost=state.phase==='lost';$('#app').innerHTML=`<section class="hero"><div class="eyebrow">${lost?'Derrota':win?'Demo completada':'Encuentro superado'}</div><h1>${lost?'Cazal no perdona':win?'La cámara ha sido asegurada':'Una luz entre las sombras'}</h1><p>${lost?'El grupo ha caído. Puedes volver a intentar este encuentro.':win?'Habéis sobrevivido a los tres encuentros. La verdadera investigación apenas comienza.':'El grupo gana un nivel y un punto de atributo por personaje. La siguiente escena comienza con salud y voluntad completas.'}</p><div class="actions"><button class="primary" id="next">${lost?'Reintentar encuentro':win?'Volver al inicio':'Siguiente encuentro →'}</button><button id="back">Inicio</button></div></section>${lost?'':`<h2>Progresión del grupo</h2><div class="setupgrid">${state.party.map(p=>`<div class="panel" style="--class:${C[p.cls].color}"><div class="flex"><div class="portrait">${portrait(p)}</div><div><strong>${esc(p.name)}</strong><br><small>${C[p.cls].name} · Nivel ${p.level} · ${p.upgrade} punto(s) disponible(s)</small></div></div>${ATTR.map((a,i)=>`<div class="levelrow"><span>${a}</span><b>${attrLabel(p,i)}</b><button data-up="${p.id},${i}" ${p.upgrade?'':'disabled'}>+</button></div>`).join('')}</div>`).join('')}</div>`}`;$('#next').onclick=()=>{if(win){setup();return}if(!lost)state.stage++;newEncounter()};$('#back').onclick=setup;document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{let [id,i]=b.dataset.up.split(','),p=state.party.find(p=>p.id===id);if(p.upgrade){p.attrs[+i]++;p.upgrade--;save();result()}})}
function rules(){lastMode=mode;mode='rules';$('#app').innerHTML=`<section class="panel rules"><div class="eyebrow">Manual rápido</div><h1>Cómo jugar</h1><p><strong>Éter.</strong> Por cada 3 de Maestría, reduce 1 daño recibido y refleja 1 daño al atacante cuerpo a cuerpo que acierte, incluso si bloqueas todo el daño. Cada FV faltante al lanzar magia añade 1 carga de Entumecimiento propio. Cada 5 cargas se consumen y hacen perder 5 acciones entre el turno actual y los siguientes. No desaparecen al recuperar FV; se reinician al comenzar otro encuentro.</p><p><strong>Normalidad.</strong> Protorayo hace daño extra contra barreras y reduce la sanación recibida. Con el talento Erosión de voluntad puede destruir 1 FV por turno. Purgar permite elegir efectos mágicos; Desterrar solo destruye invocaciones hostiles. Anulación mágica bloquea hechizos, no ataques básicos. Los enemigos de encuentros posteriores disponen de una reserva provisional de 2 FV sin regeneración automática; su ataque especial de cada tercera ronda cuesta 1 FV y puede sufrir sobreesfuerzo. La magia de los demás tipos de enemigos se ampliará posteriormente.</p><p>Selecciona una acción y luego una casilla resaltada. Cada acción cuesta 1 acción del turno; los hechizos además cuestan Fuerza de Voluntad. Los personajes actúan por agilidad, y los enemigos y familiares se resuelven al finalizar la ronda.</p><p><strong>Salud y voluntad.</strong> Salud = 4 + nivel + 2×Aguante + parte de Versatilidad. Voluntad = 1 + Espíritu + 1 por cada 4 de Intelecto o Versatilidad. Con 4 de Espíritu recuperas 1 FV por ronda. Puedes lanzar hechizos sin suficiente FV, pero habrá una penalización.</p><p><strong>Movimiento y daño.</strong> Avanza hasta 2 casillas libres en una acción, incluidas diagonales. El daño básico suma nivel, arma y Versatilidad; las habilidades añaden Astucia, y la armadura reduce el daño. Cada 7 golpes computables se produce un crítico; cada 10 de Suerte reduce el intervalo en 1, hasta 4. Cada 7 de Agilidad añade una acción y cada 5 una durabilidad de armadura. Cada 10 de Destreza otorgan un salvamento.</p><p><strong>Clases.</strong> Todas tienen tres técnicas iniciales para probar sus diferencias. El Místico comienza con un eco de Desintegrar, y puede imitar el primer ataque de otro aliado; esta selección y su potencia reducida son reglas provisionales para la demo. Los Arcanistas consiguen un taquión completo cada 3 hechizos y pueden gastarlo para recuperar voluntad.</p><p><strong>Campaña.</strong> Tres encuentros breves de prueba inspirados en la introducción de tu partida física. Tras vencer, el grupo sube de nivel y puede distribuir un punto de atributo por personaje. Las estadísticas y las habilidades han sido adaptadas para que los encuentros sean jugables, no son el reglamento completo.</p><p><strong>Guardado.</strong> Automático en el navegador; no se sincroniza entre dispositivos. No se requiere Internet ni servidor. El multijugador remoto, los talentos, el inventario completo, la selección individual de hechizos y las vertientes oscuras no están implementados en esta demo.</p><button class="primary" id="closeRules">Volver</button></section>`;$('#closeRules').onclick=()=>{if(lastMode==='setup')setup();else render()}}
// Version 0.2: equipment, advancement and campaign systems.
Object.assign(S,{lily:['Hervital','ally',4,2,'Restaura 4 PS a los aliados cercanos al objetivo.'],blood:['Sangre lacerante','enemy',3,2,'Pecado · daño directo; pierdes 2 PS.'],tempest:['Tempestad','area',4,2,'Daño elemental a enemigos en radio 1.'],deform:['Deformidad','enemy',4,2,'Caos · reduce el daño del objetivo durante tres ataques.'],ward:['Santuario','ally',4,2,'Protege con 7 puntos de barrera y libera ataduras.'],dominate:['Dominación','enemy',3,2,'Muerte · obliga al objetivo a atacar a un enemigo cercano.'],stars:['Lluvia de estrellas','area',5,2,'1 PS fijo por objetivo en radio 1.'],drain:['Vampirismo','enemy',3,2,'Oscuridad · roba hasta 4 PS y 1 FV.'],roar:['Grito desafiante','self',0,1,'Atrae la atención de los enemigos durante una ronda por nivel.'],rage:['Furia de Aura','enemy',1,2,'Golpe poderoso que aumenta si estás herido.'],turret:['Torreta de pulsos','empty',2,2,'Despliega un dispositivo de Aura de mayor potencia.'],overload:['Sobrecarga','area',4,2,'Explosión de pulsos que daña a los enemigos de la zona.'],mirror:['Eco de un aliado','ally',4,1,'Imita su primera técnica y potencia tu siguiente ataque.'],echoWave:['Eco resonante','enemy',4,2,'Reproduce un ataque aprendido con mayor potencia.'],gel:['Gel congelante','enemy',3,0,'Consume un frasco e inmoviliza.']});
function hasTalent(p,k){return (p.talents||[]).includes(k)}
function initState(x){if(!x)return x;const oldBalance=x.balance!==1;x.version=5;x.balance=1;x.gold??=24;x.stock??={armor:[0,1],relic:['none'],weapons:[...WEAP.keys()]};x.items??={bread:3,potion:2,gel:1,incense:1};x.party.forEach(p=>{p.gear??={armor:0,relics:[],weaponLevels:{},armorLevels:{}};p.gear.relics??=[];p.gear.weaponLevels??={};p.gear.armorLevels??={};p.talents??=[];p.tp??=1;p.armorDur??=0;p.slow??=0;p.dark??=false;p.focusUsed??=false;p.heartUsed??=false;p.saves??=0;p.learned??={};p.used??={};p.pain??={};p.burnPain=Number.isSafeInteger(p.burnPain)&&p.burnPain>=0?p.burnPain:0;p.burnDue=0;p.chaosLoads=chaosCount(p);p.chaosDue=false;p.distortionMarks=markCount(p);p.burnCasts??=p.burnPain||0;p.adapted??=[];p.judgmentUsed??=false;p.territoryRound??=0;p.territoryCount??=0;p.renew??=[];p.rejuv??=[];p.talTurn??={};p.empower??=0;p.tiger??=false;p.bear??=false;p.wolf??=false;p.wolfTurns??=0;p.ultUsed??=false;p.furyUsed??=false;p.birdUsed??=false;p.subtle??=false;p.seed??=null;p.thorns??={};const st=getStats(p);
if(!x.stats58){
 const old=Math.floor((effectiveAttr(p,1)+(hasTalent(p,'agile')?2:0))/(oldBalance?7:10))+Number(!!combatRank(p,'baReflex'));
 if(x.phase==='battle'){
  p.saves=Math.max(0,st.saves-Math.max(0,old-p.saves));
  p.hp=Math.min(st.hp,p.hp);
 }
}
p.saves=Math.min(p.saves,st.saves)});if(!x.stats58)migrate58(x);x.stats58=true;enforceHerbalLinks(x);return x}
function availableSkills(p){let a=skillPool(p).filter(k=>rank(p,k)>0);return p.cls==='conjurador'&&rank(p,'summon')?a.filter(k=>k!=='summon').concat(specs(p).map(k=>'familiar_'+k)):a}
const oldStats=getStats;getStats=function(p){let a=oldStats(p),g=p.gear||{armor:0},ar=ARM[g.armor]||ARM[0],al=equipLv(p,'armor');a.hp+=(ar.hp||0)+4*echoRank(p,'vigor');a.dmg+=equipLv(p,'weapon')+(hasRelic(p,'lens')?1:0);a.fv+=hasRelic(p,'spirit')?2:0;a.armor=ar.armor+(ar.armor?al:0)+(ar.dur&&hasRelic(p,'ward')?1:0);a.dur=ar.dur?ar.dur+al+a.durBonus:0;a.actions=Math.max(1,a.actions+(ar.actions===1&&p.armorBroken&&state?.phase==='battle'?0:ar.actions||0));if(talRank(p,'deer'))a.move+=2;if(p.wolf){a.move+=4;a.reduction+=4+talRank(p,'wild')}else{if(p.tiger)a.move+=3;if(p.bear)a.reduction+=1+rank(p,'bear')+talRank(p,'wild');}return a};
// Correctly account for effective agility when a battle starts.
function advancedAct(p,k,t,x,y,st){switch(k){case'lily':state.party.filter(a=>alive(a)&&distance(a,t)<=1).forEach(a=>restore(a,4));log(p.name+' hace florecer Hervital.');break;case'blood':presenceHit(p,t,st.unarmed+weaponPower(p)+2+skill58(p),999);p.hp=Math.max(0,p.hp-2);log(p.name+' sacrifica sangre para herir a '+t.name+'.');break;case'stars':state.enemies.filter(e=>alive(e)&&distance(e,{x,y})<=1).forEach(e=>star58(p,e));break;case'tempest':case'overload':state.enemies.filter(e=>alive(e)&&distance(e,{x,y})<=1).forEach(e=>hurt(p,e,Math.ceil((st.unarmed)*.65)+2+weaponPower(p),0));break;case'deform':hurt(p,t,Math.ceil((st.unarmed)/2)+weaponPower(p));t.corrupt=3;log(t.name+' sufre una deformidad.');break;case'ward':t.root=0;t.slow=0;t.shield=7;log(p.name+' protege a '+t.name+'.');break;case'dominate':{let e=state.enemies.filter(a=>a!==t&&alive(a)&&distance(t,a)<=3).sort((a,b)=>distance(t,a)-distance(t,b))[0];if(e){damage(e,t.dmg+(p.castBonus||0));log(t.name+' ataca a '+e.name+' bajo dominación.')}else log(t.name+' pierde su próximo turno.');t.stun=1;break}case'drain':{let v=Math.min(4+skill58(p)+weaponPower(p)+(p.castBonus||0),t.hp),before=t.hp;presenceHit(p,t,v,999);restore(p,before-t.hp);p.fv=Math.min(st.fv,p.fv+1);log(p.name+' absorbe energía de '+t.name+'.');break}case'roar':p.taunt=rank(p,k);log(p.name+' desafía a los enemigos.');break;case'rage':hurt(p,t,st.unarmed+3+Math.floor((st.hp-p.hp)/3),0,false,true);break;case'turret':cast32(p,k,t,x,y);break;case'mirror':if(t!==p&&t.cls!=='mistico'){p.echo=echoSource(t);p.boost=3;log(p.name+' imita a '+t.name+'.')}break;case'echoWave':hurt(p,t,st.unarmed+2);break;case'gel':if(state.items.gel>0){state.items.gel--;presenceHit(p,t,3,999);t.root=2;log(p.name+' arroja gel congelante.')}break;}}
const origValid=valid;valid=function(p,k,x,y){if(k==='gel'&&!state.items.gel)return false;if(k==='mirror'){let t=at(x,y);if(!t||t===p||t.cls==='mistico')return false}return origValid(p,k,x,y)};
function itemUse(k){let p=current();if(p.windPending)return;if(state.phase!=='battle'||!alive(p)||(p.tiger||p.bear)||p.actions<1||!state.items[k])return;if(k==='gel'){selected='gel';render();return}let st=getStats(p);if(k==='incense'){if(p.fv>=st.fv)return;p.fv=Math.min(st.fv,p.fv+2)}else{if(p.hp>=st.hp)return;restore(p,k==='bread'?4:8)}state.items[k]--;p.actions--;log(p.name+' utiliza '+ITEMS[k].name+'.');save();render()}
let campTab='party';
function camp(){mode='camp';let finale=state.phase==='won',lost=state.phase==='lost',first=state.phase==='camp';let map=MAPS[state.stage];let title=lost?'Cazal no perdona':finale?'Una luz bajo Cazal':first?'El refugio de Alveric':'Regreso al refugio';let text=lost?'Puedes repetir el encuentro con el equipo actual. El botín no se concede hasta vencer.':finale?'El grupo ha asegurado el rescate. Fin de la campaña de prueba.':first?'Alveric os espera. Prepara a tu grupo antes de investigar la desaparición.':'El grupo descansa y se prepara para la siguiente pista. Elige los talentos disponibles antes de continuar. Salud, voluntad y armadura se restaurarán al iniciar el combate.';
$('#app').innerHTML=`<section class="hero"><div class="eyebrow">${first?'Preparación':lost?'Derrota':finale?'Campaña completada':'Encuentro superado'}</div><h1>${title}</h1><p>${text}</p><div class="flex between"><div><span class="gold big">◈ ${state.gold}</span> <small>monedas del grupo</small></div><div class="flex"><button id="export">Exportar partida</button><button class="primary" id="go" ${!finale&&state.party.some(p=>p.tp>0&&talentOptions(p).some(k=>canTalent(p,k)))?'disabled':''}>${finale?'Volver al inicio':lost?'Reintentar':first?'Comenzar misión':'Siguiente encuentro →'}</button></div></div>${!finale?`<p class="chapter" style="margin-top:12px">${MAPS[lost||first?state.stage:state.stage+1].title}</p>`:''}</section><div class="campnav"><button data-tab="party" class="${campTab==='party'?'selected':''}">Grupo</button><button data-tab="shop" class="${campTab==='shop'?'selected':''}">Mercader e inventario</button><button data-tab="journal" class="${campTab==='journal'?'selected':''}">Diario</button></div><div id="campbody"></div>`;
$('#go').onclick=()=>{if(!finale&&state.party.some(p=>p.tp>0&&talentOptions(p).some(k=>canTalent(p,k))))return;if(finale){setup();return}if(!first&&!lost)state.stage++;newEncounter()};$('#export').onclick=exportSave;document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{campTab=b.dataset.tab;camp()});if(campTab==='party')partyCamp();else if(campTab==='shop')shopCamp();else $('#campbody').innerHTML=`<div class="panel"><h2>Diario de la investigación</h2>${MAPS.slice(0,Math.min(MAPS.length,state.stage+1)).map((m,i)=>`<div class="campsection"><h3>${m.title}</h3><p>${m.intro}</p><span class="badge">${i<state.stage||state.phase==='victory'||finale?'Completado':'Pendiente'}</span></div>`).join('')}</div>`}
function gearPrice(p,k){return 6+4*equipLv(p,k)}
function canUpgrade(p,k){return equipLv(p,k)<equipCap(p)&&state.gold>=gearPrice(p,k)&&(k==='weapon'||ARM[p.gear.armor].armor>0)}
function upgradeGear(p,k){if(!canUpgrade(p,k))return;let id=k==='weapon'?p.weapon:p.gear.armor,lv=equipLv(p,k);state.gold-=gearPrice(p,k);p.gear[k+'Levels'][id]=lv+1}
function partyCamp(){$('#campbody').innerHTML=`<div class="campgrid">${state.party.map(p=>{let c=C[p.cls],st=getStats(p);return `<section class="panel" style="border-top:3px solid ${c.color};--class:${c.color}"><div class="sheet48"><div><div class="flex"><div class="portrait">${portrait(p)}</div><div><h2 style="color:${c.color};margin:0">${esc(p.name)}</h2><small>${c.name} · Nivel ${p.level} · ${p.upgrade} atributos · ${p.tp} talentos</small></div></div><div class="stats" style="margin-top:10px"><span>PS ${st.hp}</span><span>FV ${st.fv}</span><span>Daño básico ${st.dmg}</span><span>Armadura ${st.armor} / ${st.dur}</span><span>Acciones ${st.actions}</span><span>Crítico cada ${st.critEvery} · +${st.crit}</span><span>Movimiento ${st.move}</span><span>Salvamentos ${st.saves}</span><span>Regen. PS +${st.hpRegen}</span><span>Daño general +${st.general}</span><span>Astucia individual +${st.single} · área +${st.area}</span><span>Regen. FV +${st.regen}</span><span>Reducción ${st.reduction}</span>${p.cls==='aruspice'?`<span>Maestría: ${masteryHeal(p)} PS/turno</span>`:p.cls==='conjurador'?`<span>Maestría: +${conjMastery(p)} PS propios · +${conjMastery(p)} PS y daño de invocaciones</span>`:''}</div><div class="campsection"><h3>Maestría de clase</h3><small>${masteryDesc(p)}</small></div></div><div class="campsection"><h3>Atributos</h3><small>Valor base + equipo. Fuerza e Intelecto solo se obtienen mediante puntos de atributo.</small>${ATTR.map((a,i)=>`<div class="levelrow"><span>${a}</span><b>${attrLabel(p,i)}</b><button data-up="${p.id},${i}" ${p.upgrade?'':'disabled'}>+</button></div>`).join('')}</div></div><div>${wisdomUI(p,p.id,false)}</div><div>${talentUI(p,p.id,false)}</div><div>${equipmentPicker(p,p.id,false)}<div class="campsection">${gearControls(p)}</div></div></section>`}).join('')}</div>`;
document.querySelectorAll('[data-equip]').forEach(b=>b.onchange=()=>{let [id,k]=b.dataset.equip.split(','),p=state.party.find(p=>p.id===id);if(k==='weapon'&&canWeapon(p,+b.value)){p.weapon=+b.value;if(WEAP[p.weapon][3]===2)p.offhand='none';}else if(k==='armor'&&state.stock.armor.includes(+b.value)&&canArmor(p,+b.value))p.gear.armor=+b.value;else if(k.startsWith('relic:')){let slot=+k.split(':')[1];if(slot<relicCap(p)&&state.stock.relic.includes(b.value)&&(!p.gear.relics.includes(b.value)||b.value==='none'||p.gear.relics[slot]===b.value)){while(p.gear.relics.length<=slot)p.gear.relics.push('none');p.gear.relics[slot]=b.value}}save();camp()});document.querySelectorAll('[data-gearup]').forEach(b=>b.onclick=()=>{let [id,k]=b.dataset.gearup.split(','),p=state.party.find(p=>p.id===id);upgradeGear(p,k);save();camp()});document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{let [id,i]=b.dataset.up.split(','),p=state.party.find(p=>p.id===id);if(p.upgrade){p.attrs[+i]++;p.upgrade--;save();camp()}});bindTalents(false);bindWisdom(false);bindEquipmentExtra(false)}
function shopCamp(){let card=(kind,k,name,desc,price,owned)=>`<div class="shopitem"><h3>${name}</h3><p class="muted">${desc}</p><div class="flex between"><span class="gold">◈ ${price}</span><button data-buy="${kind},${k}" ${owned||state.gold<price?'disabled':''}>${owned?'Desbloqueado':'Comprar'}</button></div></div>`;$('#campbody').innerHTML=`<div class="panel"><h2>Inventarios individuales</h2><label>Comprar para <select id="buyFor">${state.party.map(p=>`<option value="${p.id}" ${p.id===state.buyFor?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>${state.party.map(p=>`<div class="campsection"><strong>${esc(p.name)}</strong><div class="flex">${Object.entries(ITEMS).filter(([k])=>!Object.hasOwn(THROW_ITEMS,k)).map(([k,v])=>`<span class="badge">${v.name}: ${p.inventory[k]||0}</span>`).join('')}${Object.keys(THROW_ITEMS).map(k=>`<span class="badge">${ITEMS[k].name}: ${startingAmmo(p,k)} por combate</span>`).join('')}</div></div>`).join('')}</div><h2 style="margin-top:16px">Consumibles</h2><div class="shopgrid">${Object.entries(ITEMS).filter(([k])=>!Object.hasOwn(THROW_ITEMS,k)).map(([k,v])=>card('item',k,v.name,v.desc,v.price,false)).join('')}</div>${bagShopHTML()}<h2 style="margin-top:16px">Armaduras</h2><p class="muted">Comprar un modelo desbloquea su uso por todo el grupo. Equípalo en la ficha.</p>${armorStore54(card)}<h2 style="margin-top:16px">Reliquias</h2><div class="shopgrid">${Object.entries(REL).filter(([k])=>k!=='none').map(([k,v])=>card('relic',k,v.name,v.desc,v.price,state.stock.relic.includes(k))).join('')}</div>`;document.querySelectorAll('[data-store54]').forEach(btn=>btn.onclick=()=>{
 armorPage54=Number(btn.dataset.store54);shopCamp();
 document.querySelector('[data-store54].selected')?.focus({preventScroll:true})
});$('#buyFor').onchange=e=>{state.buyFor=e.target.value;save();shopCamp()};document.querySelectorAll('[data-bag]').forEach(b=>b.onclick=()=>buyAmmoBag(b.dataset.bag));document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{let [kind,k]=b.dataset.buy.split(','),v=kind==='item'?ITEMS[k]:kind==='armor'?ARM[+k]:REL[k];if(state.gold<v.price)return;if(kind==='item')purchaseTarget().inventory[k]=(purchaseTarget().inventory[k]||0)+1;else{let key=kind==='armor'?+k:k;if(state.stock[kind].includes(key))return;state.stock[kind].push(key)}state.gold-=v.price;save();camp()})}
result=camp;
function exportSave(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tierras-quebradas-partida.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function validImport(x){let integer=(n,min=0,max=100000)=>Number.isInteger(n)&&n>=min&&n<=max;let cls=k=>Object.hasOwn(C,k);if(!x||x.version!==5||!Array.isArray(x.party)||x.party.length<1||x.party.length>4||!integer(x.stage,0,MAPS.length-1)||!['camp','battle','victory','won','lost'].includes(x.phase)||!Array.isArray(x.log)||!x.log.every(l=>typeof l==='string'))return false;if(!x.party.every((p,i)=>p.id==='p'+i&&typeof p.name==='string'&&cls(p.cls)&&Array.isArray(p.attrs)&&p.attrs.length===ATTR.length&&p.attrs.every(n=>integer(n,0,100))&&integer(p.level,1,100)&&weaponClassOK(p,p.weapon)&&(!x.balance093||strengthUsed(p)<=strengthTotal(p))&&integer(p.saves,0,x.stats58?Math.floor(effectiveAttr(p,9)/10)+Number(!!combatRank(p,"baReflex")):Math.floor((effectiveAttr(p,1)+(hasTalent(p,'agile')?2:0))/(x.balance===1?10:7))+Number(!!combatRank(p,'baReflex')))&&validLearned(p)&&(p.burnPain===undefined||integer(p.burnPain))&&(p.chaosLoads===undefined||integer(p.chaosLoads))&&(p.distortionMarks===undefined||integer(p.distortionMarks))&&integer(p.portrait,1,8)&&integer(p.upgrade)&&['hp','fv','actions','attacks','tach','shield','boost','root'].every(k=>integer(p[k]))&&(!p.gear||(integer(p.gear.armor,0,ARM.length-1)&&Array.isArray(p.gear.relics)&&p.gear.relics.length<=relicCap(p)&&p.gear.relics.every(k=>Object.hasOwn(REL,k))&&new Set(p.gear.relics.filter(k=>k!=='none')).size===p.gear.relics.filter(k=>k!=='none').length&&['weaponLevels','armorLevels'].every(k=>p.gear[k]&&Object.entries(p.gear[k]).every(([id,n])=>integer(+id,0,(k==='weaponLevels'?WEAP:ARM).length-1)&&integer(n,0,equipCap(p))))))&&(!p.talents||(Array.isArray(p.talents)&&p.talents.every(k=>Object.hasOwn(TAL,k))))&&(!p.echo||Object.hasOwn(S,p.echo))&&(p.tp===undefined||integer(p.tp))&&(p.armorDur===undefined||integer(p.armorDur))))return false;if(x.gold!==undefined&&!integer(x.gold))return false;if(x.items&&Object.keys(ITEMS).some(k=>!integer(x.items[k]||0)))return false;if(x.stock&&(!Array.isArray(x.stock.armor)||!x.stock.armor.every(a=>integer(a,0,ARM.length-1))||!Array.isArray(x.stock.relic)||!x.stock.relic.every(k=>Object.hasOwn(REL,k))))return false;if(x.phase==='battle'){if(!validTimeline51(x)||!x.enemies?.every?.(valid52)||!Array.isArray(x.order)||x.order.length!==x.party.length||!x.order.every(id=>x.party.some(p=>p.id===id))||!integer(x.active,0,x.order.length-1)||!integer(x.round,1)||!Array.isArray(x.enemies)||!Array.isArray(x.fam)||!Array.isArray(x.walls))return false;let units=[...x.party,...x.enemies,...x.fam];if(!units.every(u=>typeof u.name==='string'&&typeof u.id==='string'&&integer(u.x,0,9)&&integer(u.y,0,9)&&integer(u.hp)&&integer(u.armor)&&(!u.dmg||integer(u.dmg))&&(!u.range||integer(u.range,1,9))&&(!u.armorDur||integer(u.armorDur))))return false;if(!x.walls.every(w=>integer(w.x,0,9)&&integer(w.y,0,9)&&integer(w.ttl,1)))return false}return true}
const baseSetup=setup;setup=function(){baseSetup();let section=$('#app .hero .flex');let b=document.createElement('button');b.textContent='Importar partida';section.append(b);let input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;section.append(input);b.onclick=()=>input.click();input.onchange=async()=>{try{let x=JSON.parse(await input.files[0].text());if(!validImport(x))throw Error('Formato inválido o partida incompatible');let prev=state;try{state=initState(x);selected='move';render();save()}catch(e){state=prev;setup();throw e}}catch(e){alert('No se pudo importar la partida: '+e.message)}}};
const baseRender=render;render=function(){baseRender();if(mode!=='battle')return;let p=current(),st=getStats(p);if(!p)return;let right=$('.right');let section=document.createElement('section');section.className='panel';section.innerHTML=`<div class="flex between"><div class="eyebrow">Mochila de ${esc(p.name)}</div><small class="gold">◈ ${state.gold}</small></div><small>${ARM[p.gear?.armor||0].name} · protección ${p.armor} · durabilidad ${Math.min(p.armorDur,st.dur)}/${st.dur}${p.armorDur>st.dur?' + '+(p.armorDur-st.dur)+' temporal':''}${p.armorBroken?' · ROTA':''}${hasOffShield(p)?' · Escudo '+(p.shieldRound===state.round?'gastado':'listo'):''}</small>${Object.entries(ITEMS).filter(([k])=>!Object.hasOwn(THROW_ITEMS,k)).map(([k,v])=>`<div class="itemrow"><span>${v.name} ×${p.inventory?.[k]||0}</span><button data-item="${k}" ${itemAllowed(p,k,false)?'':'disabled'}>${Object.hasOwn(THROW_ITEMS,k)||k==='gel'?'Lanzar':'Usar'}</button></div>`).join('')}`;right.insertBefore(section,right.lastElementChild);document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>itemUse(b.dataset.item));document.querySelectorAll('[data-skill]').forEach(b=>{if(['blood','deform','dominate','drain','lash','wounds','agony','fury','scratch'].includes(b.dataset.skill))b.classList.add('dark')});};
rules=function(){lastMode=mode;mode='rules';$('#app').innerHTML=`<section class="panel rules"><div class="eyebrow">Manual · versión 0.60.3</div><h1>Cómo jugar</h1><p><strong>Tempestad.</strong> Nuevas especializaciones a nivel 4 y 7. La primera técnica estándar de cada turno combina los elementos aprendidos. Conserva el alcance de la técnica seleccionada (Ciclón permite elegir un objetivo dentro de su área); suma el daño de arma y Astucia una vez por enemigo. Salvaje necesita una arrojadiza con filo. Vínculo múltiple permite dos o tres familiares principales. La Hidra dispone de dos ataques independientes; el halcón conserva su daño secundario. Tempestad (nivel 10, tres elementos) desbloquea el dragón. El modo de entrenamiento tras la campaña permite seguir subiendo de nivel.</p><p><strong>Disformidad.</strong> Incompatible con Normalidad. Las marcas son acumulativas: −1 daño, −1 movimiento, −1 FV máximo, −1 acción y transformación. Los jefes conservan una acción y no se transforman. Corrupción progresiva aplica dos marcas al final de cada turno del afectado mientras el autor esté vivo; no se acumula por autor. Los demonios y mutantes necesitan 1 FV disponible por criatura al comenzar el turno.</p><p><strong>Refugio.</strong> Compra equipo y consumibles, distribuye atributos y elige talentos. Las compras de armaduras y reliquias desbloquean modelos para todo el equipo; los consumibles pertenecen a cada personaje; elige el destinatario de tus compras. Cada encuentro restaura salud, voluntad y armadura. El equipo industrial puede aportar Agilidad, Astucia, Aguante, Espíritu, Versatilidad, Suerte o Maestría, nunca Fuerza ni Intelecto. Las bonificaciones de atributo permanecen mientras la pieza esté equipada, aunque su protección se haya agotado. Las armas de una mano admiten equipo auxiliar; las de dos manos no. Armas y auxiliares disponibles según presupuesto de Fuerza, sin coste en monedas. Cada pieza equipada compromete su coste; al retirarla recuperas esos puntos. Las armas básicas de dos manos y todo auxiliar cuestan al menos 1 de Fuerza; las familias tienen versiones de hasta 50 de Fuerza. Los costes progresan por tramos de 1, 3, 5, 7, 10 y después 12, 15, 17, 20 y así hasta 50. Elige el coste en la ficha para comparar modelos. La Fuerza se reparte entre todas las piezas. Los modelos adicionales de armadura y las reliquias se compran.</p><p><strong>Combate.</strong> Selecciona una acción y una casilla resaltada. Cada acción cuesta 1; los hechizos además cuestan FV. El coste base de cada habilidad aumenta en 1 FV al alcanzar su nivel 3 y en otro punto al alcanzar su nivel 5 (no depende del nivel del personaje). Los talentos que conceden lanzamientos gratuitos siguen anulando todo el coste. Los aliados actúan primero por agilidad. Los familiares elementales tienen 1 PS y 1 daño base (oso: 3 PS y 1 daño); sus mejoras, Maestría y habilidades propias se conservan. Al inicio del turno del Zahorí, tras regenerar FV por Espíritu, cada familiar y cabeza de hidra necesita 1 FV disponible para seguir vivo. No consume esa FV. Si falta voluntad, desaparecen las criaturas sobrantes; se conserva primero el familiar principal y después las cabezas más antiguas. Las criaturas desaparecidas deben volver a invocarse. La Herbal del Teurgo también se marchita si, tras regenerar por Espíritu y Fotosíntesis, comienza el turno sin 1 FV disponible. No consume FV; mantiene su límite de distancia y activa Última flor al morir. Actúan automáticamente al terminar el turno de su invocador si no los has controlado; después del grupo actúan los enemigos. El turno finaliza automáticamente al agotar las acciones normales y adicionales utilizables; puedes desactivarlo o terminarlo antes. Descansar cuesta una acción y recupera 1 FV en niveles 1–3, 2 en 4–6, etc. Cada combate repone las arrojadizas: 5 cuchillos de base, más las bolsas individuales compradas después de la primera victoria. Recoger piedras cuesta 1 acción y da 5 piedras. Con Rebuscar I da 7 piedras y con Rebuscar II da 10 piedras y 2 cuchillos. Rebuscar III da 5 piedras, 5 cuchillos y 2 shurikens. Rebuscar IV da 5 piedras, 5 cuchillos, 3 shurikens y 1 tomahawk. En todos los niveles, la primera recolección de cada combate concede un lanzamiento normal adicional durante ese turno. Lanzar cuesta 1 acción y 1 unidad; daño del arma principal (sin Astucia, nivel ni auxiliar) +0 piedra, +2 cuchillo, +4 shuriken, +6 disco cortante. Alcances respectivos: movimiento, movimiento +1, +2 y +3. Los sobrantes no se acumulan entre combates. Las creaciones de cuchillos del Zahorí siguen siendo temporales. Las casillas grises bloquean el movimiento; los ataques a distancia no requieren línea de visión en esta versión.</p><p><strong>Voluntad.</strong> Puedes lanzar hechizos con FV insuficiente. Los Teurgos acumulan sufrimiento propio y sufren quemaduras. Cada FV faltante provoca una penalización sucesiva. Los Zahoríes acumulan una carga de inestabilidad y hacen una comprobación independiente por cada FV faltante: cada carga añade 10 puntos porcentuales al riesgo (máximo 100 % por comprobación). Al invocar un familiar (2 FV de base), cualquier reacción invoca en su lugar un demonio hostil, sin daño accidental adicional. En los demás hechizos, si ocurre una reacción, un integrante vivo del grupo al azar (incluido el lanzador) recibe daño base igual al nivel del Zahorí; si pierde PS, gana una marca de Disformidad. Las marcas todavía no tienen otro efecto y Purga puede eliminarlas. La inestabilidad persiste durante el encuentro incluso si recuperas FV. Las demás penalizaciones siguen siendo provisionales. Cada punto de Espíritu aumenta 1 FV máxima; cada 3, recuperas 1 FV al iniciar tu turno. Los arcanistas generan taquiones y pueden gastar 3 para recuperar 1 FV.</p><p><strong>Progresión.</strong> Elige un talento al crear cada personaje. Cada victoria sube un nivel y concede monedas, un punto de atributo (dos en múltiplos de cinco) y un punto de talento. En el refugio, gasta el punto antes del siguiente encuentro si hay talentos disponibles. Los talentos de Teurgo tienen dos niveles, salvo Arañazo (tres) y Gran zarpa, A la yugular, Forma de ciervo, Sutileza y Fotosíntesis, Convicción (nivel único). Fotosíntesis recupera 1 FV al iniciar el turno exactamente a una casilla de tu Herbal viva. Última flor cura nivel del Teurgo a los aliados a una casilla al morir Herbal (nivel II: nivel +1, radio 2); incluye Floración, destrucción y vínculo roto. Adaptación vuelve gratuita la primera transformación del combate (II: la primera de cada tipo), sin consumir Potenciación ni generar quemaduras. Forma de cuervo: vuelo de movimiento +3, una vez por combate, termina el turno. Espinas, Semilla vital y Floración son habilidades vegetales; Floración sacrifica Herbal. Gran zarpa: cada crítico cuerpo a cuerpo acertado en forma animal aplica Zarpazo; cada carga inflige el doble del nivel del Teurgo al final del turno del enemigo y se consume. A la yugular: si antes del ataque animal cuerpo a cuerpo el enemigo tiene como máximo nivel del Teurgo +2 PS, añade esa cantidad de daño al golpe. Cada mejora requiere el nivel anterior. Arañazo: un ataque cuerpo a cuerpo acertado en forma animal aplica una carga (máximo 2/3/4 por Teurgo y objetivo); al acabar el turno del enemigo, todas las cargas infligen daño igual al nivel de su autor por carga, sujeto a armadura, y se consumen. Renovar se consume al final del turno de quien lo recibe. Con el talento Renovar I, Curación y Rejuvenecimiento aplican una carga; con Renovar II, también Potenciación. Rejuvenecimiento aumenta cada sanación recibida hasta el inicio del siguiente turno del Teurgo que lo aplicó. Expiación solo una vez por enemigo por combate y una vez por turno por Teurgo; Penitencia una vez por turno. Purificación permite una Expiación gratuita por combate mediante Espiral sagrada si ambas están aprendidas y Expiación está disponible. En nivel II también aplica Calma si está aprendida y disponible. Luz abrasadora añade nivel de personaje al daño de la primera Espiral por turno (II: +1 PS de sanación y +1 alcance a todas las Espirales). Redención aplica Renovar al beneficiario de la sanación si Espiral o su Expiación gratuita mata al enemigo (II: también Rejuvenecimiento). Convicción sana 1 PS al lanzador con cada Espiral. Territorio salvaje protege Herbal en forma animal; Polinización aplica Rejuvenecimiento (II también Renovar) al sanar con Herbal; Regeneración silvestre sana 1 PS a Herbal al recuperar salud en forma animal. Masoquismo II mata al tercer sobreesfuerzo del combate. Las definitivas de Teurgo se desbloquean al nivel 5, cuestan 3 Sabiduría, son exclusivas (solo una), no se mejoran y se usan una vez por combate por 3 FV. Licantropía combina tigre y oso durante dos turnos propios y las rondas enemigas correspondientes. La Sabiduría (1 + Intelecto) permite aprender habilidades normales por 1 punto y mejorar las de Radiancia pagando el nivel nuevo en puntos adicionales. Las habilidades normales llegan a nivel 5 y las definitivas tienen un único nivel. Ascua (talento de Fuego, nivel único): Golpe de arraibo acertado aplica una quemadura de 1 daño al final del turno enemigo, independiente y renovable, incluida en Combustión. Las técnicas no representan la totalidad del canon.</p><p><strong>Daño y defensa.</strong> Todos empiezan en nivel 1 con 5 PS, 1 FV, 1 casilla de movimiento y 2 acciones antes de repartir 5 atributos. Fuerza es un presupuesto compartido por arma, armadura y auxiliar. Cada pieza compromete puntos mientras está equipada. Las ranuras de reliquias mantienen la base de 2 y +1 cada 4 puntos de Fuerza total. Agilidad: +1 casilla cada 3, +1 durabilidad de armadura cada 5 y +1 acción cada 7. Destreza otorga un salvamento cada 10. Los salvamentos esquivan automáticamente los primeros golpes de cada combate, no se regeneran en cada turno. Astucia: +1 daño individual cada 2 o de área cada 3 y +1 FV máxima cada 5. El daño del arma también aumenta el daño de las habilidades ofensivas, incluidas las de alcance y área; las quemaduras de Incinerar y el Vórtice también escalan con el arma. No aumenta la sanación ni los efectos fijos de talentos y familiares. Cada 7 golpes computables (ataques básicos o habilidades ofensivas con daño escalable) se produce un crítico que suma Suerte + 1 al daño. Cada 10 puntos de Suerte reducen el intervalo en 1, hasta un mínimo de 4 (tres golpes normales y el cuarto crítico). Los efectos de daño fijo, consumibles y ataques de familiares no cuentan. Maestría de Teurgo: al empezar su turno cura automáticamente 2 PS por cada 3 puntos de Maestría a un único aliado vivo con más PS perdidos dentro de movimiento base +1, incluido él mismo. No cuesta acción ni FV, no revive ni acumula sanación, ni elimina sufrimiento propio. Los encantadores y místicos sin Adaptación mantienen provisionalmente +1 daño cada 3 y −1 daño recibido cada 5 (mínimo 1 si no hay escudo o salvamento), hasta definir sus propias maestrías. Aguante: +2 PS por punto y +1 regeneración cada 5. Versatilidad: +1 PS y +1 daño general cada 3, +1 movimiento cada 4. Intelecto aumenta la Sabiduría. El alcance se define por habilidad. En Radiancia, las técnicas a distancia comienzan con movimiento +1 y ganan 1 casilla por nivel adicional si admiten mejoras. Furia gana una casilla de alcance por nivel adicional. Cuerpo a cuerpo: 1 casilla; transformaciones: sobre uno mismo. Herbal se marchita inmediatamente si su Teurgo cae o supera la distancia de vínculo: movimiento base +2 +1 por nivel adicional de Herbal. Las diagonales cuentan igual que en el resto del tablero. La Forma de tigre no amplía el vínculo. Las otras clases mantienen sus alcances provisionales y podrán tener fórmulas propias. Los consumibles conservan su propio alcance. Las formas de tigre y oso cuestan 1 FV de base y no gastan acción; el oso dura hasta tu próximo turno y atrae enemigos. El sufrimiento no mata por sí solo y las cargas de cada Teurgo se reinician al acabar su turno. Agonía añade cargas; Furia redirige el próximo ataque a su propio bando una vez por combate. Si un Teurgo utiliza una habilidad sin FV suficiente, la ejecuta y después sufre daño directo de quemadura igual a su nivel × (1 + sus cargas de sufrimiento propio anteriores). Gana una carga de sufrimiento propio por lanzamiento, aunque le falten varios puntos de FV. Las cargas propias duran todo el combate y no desaparecen al recuperar FV, curarse o terminar un turno; se reinician al comenzar otro encuentro. La quemadura puede ser mortal e ignora armadura, escudos, salvamentos y reducción de daño. Las habilidades gratuitas por Potenciación no generan quemadura. El sufrimiento aplicado a los enemigos es independiente y mantiene sus reglas anteriores. La armadura absorbe su protección por golpe, incluso todo el daño, y pierde 1 de durabilidad por impacto no esquivado, aunque absorba todo o tenga protección 0. Al romperse pierde protección y bonificaciones positivas. Reparar cuesta 1 acción y restaura 3 de durabilidad; la acción adicional de la túnica se recupera en el siguiente turno. La armadura pesada resta una acción incluso rota. Las armas de una mano permiten llevar escudo: reduce 1 daño del primer impacto que supere la armadura por ronda. Las armas de dos manos no permiten escudo. Las armas no tienen desgaste. Los requisitos nuevos de Fuerza quedan pendientes; se mantienen las mejoras por Fuerza existentes. Las barreras y la Cronosfera permiten control táctico.</p><p><strong>Guardado.</strong> Se guarda automáticamente en localStorage si el navegador lo permite. Exporta una copia JSON desde el refugio e impórtala desde Inicio. No hay servidor ni multijugador remoto. Las partidas de 0.4.1 y anteriores conservan su almacenamiento separado; comienza una aventura nueva para elegir habilidades.</p><p>Prototipo basado en el juego original y las reglas de mesa, con estadísticas y encuentros provisionales.</p><button class="primary" id="closeRules">Volver</button></section>`;$('#closeRules').onclick=()=>{if(lastMode==='setup')setup();else render()}};

// Version 0.5: individual spell books and Radiance.
Object.assign(S,{
 tiger:['Forma de tigre','self',0,1,'Virtud · +3 movimiento y +2 daño básico. Sin otras habilidades hasta final del turno. No gasta acción.'],
 spiral:['Espiral sagrada','enemy',4,1,'Virtud · 2 daño y 1 PS al aliado más herido.'],
 heal:['Curación','ally',4,1,'Virtud · restaura 3 PS.'],
 boost:['Potenciación','ally',4,2,'Virtud · la próxima habilidad del aliado cuesta 0 FV y hace +2 daño si es ofensiva.'],
 calm:['Calma','enemy',4,1,'Virtud · −1 daño infligido hasta el inicio de tu próximo turno. Una vez por turno.'],
 herbal:['Herbal','empty',2,2,'Virtud · planta de 3 PS que cura 1 PS al final de tu turno. Persiste mientras el Teurgo permanezca dentro de su vínculo y tenga 1 FV disponible al inicio del turno. Una activa.'],
 lash:['Latigazo de dolor','enemy',1,1,'Pecado · 1 daño real; cada uso adicional contra el mismo objetivo este turno suma 1 sufrimiento no letal.'],
 wounds:['Explosión de heridas','enemy',4,1,'Pecado · daño no letal por heridas y sufrimiento.'],
 bear:['Forma de oso','self',0,1,'Virtud · protege y atrae enemigos hasta tu siguiente turno.'],
 agony:['Agonía','enemy',4,1,'Pecado · añade 3 cargas de sufrimiento. Una vez por turno.'],
 fury:['Furia','enemy',4,2,'Pecado · el próximo ataque del enemigo se dirige a otro enemigo. Una vez por combate.'],
 scratch:['Arañazo doliente','enemy',1,1,'Pecado · solo en forma de tigre. Golpe físico y sufrimiento.']
});
const isUlt=k=>ULT.includes(k);
const skillCost=(p,k)=>isUlt(k)?3:rank(p,k)+1;
const skillPool=p=>p.cls==='conjurador'?[...CJ_COMMON,...specs(p).map(k=>CJ_SPEC[k].skill),...(hasTalent(p,'fire')?FIRE_SKILLS:[]),...(hasTalent(p,'air')?AIR_SKILLS:[]),...(hasTalent(p,'water')?WATER_SKILLS:[]),...(hasTalent(p,'earth')?EARTH_SKILLS:[]),...(hasTalent(p,'wild')?WILD_SKILLS:[]),...(hasTalent(p,'normality')?NORMAL_SKILLS:[]),...(hasTalent(p,'distortion')?DIST_SKILLS:[]),...CJ_LEGACY.filter(k=>p.learned?.[k])]:p.cls==='aruspice'?[...C.aruspice.skills]:[...C[p.cls].skills,...ADV[p.cls]];
const rank=(p,k)=>k==='invokedragon'&&p.cls==='conjurador'&&hasTalent(p,'tempestSpec')?1:p.cls==='conjurador'&&typeof k==='string'&&k.startsWith('familiar_')?(specs(p).includes(k.slice(9))?p.learned?.summon||0:0):p.learned?.[k]||(p.cls==='conjurador'&&freeElement(p,k)?1:0);
const wisdom=p=>1+effectiveAttr(p,2);
const wisdomUsed=p=>Object.entries(p.learned||{}).reduce((a,[k,n])=>a+(isUlt(k)?3*n:n*(n+1)/2-(p.cls==='conjurador'&&freeElement(p,k)?1:0)),0);
const wisdomFree=p=>wisdom(p)-wisdomUsed(p);
const hasLearned=p=>p.cls==='conjurador'?CJ_COMMON.concat(CJ_LEGACY,hasTalent(p,'fire')?FIRE_SKILLS:[],hasTalent(p,'air')?AIR_SKILLS:[],hasTalent(p,'water')?WATER_SKILLS:[],hasTalent(p,'earth')?EARTH_SKILLS:[],hasTalent(p,'wild')?WILD_SKILLS:[],hasTalent(p,'normality')?NORMAL_SKILLS:[],hasTalent(p,'distortion')?DIST_SKILLS:[]).some(k=>rank(p,k)>0):Object.values(p.learned||{}).some(n=>n>0);
const maxSkill26=k=>isUlt(k)||k==='invokedragon'?1:5;
const canRank=(p,k)=>(k!=='enTime'||rank(p,'pulse')>0)&&skillPool(p).includes(k)&&rank(p,k)<maxSkill26(k)&&(!isUlt(k)||p.level>=((BA25.includes(k)||EN37.includes(k))?10:5)&&!ULT.some(u=>rank(p,u)))&&(k!=='scratch'||rank(p,'tiger')>0);
function trimWisdom(p){p.learned??={};if(!rank(p,'tiger'))delete p.learned.scratch;while(wisdomFree(p)<0){let k=Object.keys(p.learned).filter(k=>rank(p,k)>0).pop();if(!k)break;if(--p.learned[k]<=(p.cls==='conjurador'&&freeElement(p,k)?1:0))delete p.learned[k]}}
function validLearned(p){return !!p.learned&&typeof p.learned==='object'&&!Array.isArray(p.learned)&&Object.entries(p.learned).every(([k,n])=>skillPool(p).includes(k)&&Number.isInteger(n)&&n>=1&&n<=maxSkill26(k))&&(!rank(p,'scratch')||rank(p,'tiger')>0)&&ULT.every(k=>rank(p,k)<=1)&&ULT.filter(k=>rank(p,k)).length<=1&&ULT.every(k=>!rank(p,k)||p.level>=((BA25.includes(k)||EN37.includes(k))?10:5))&&wisdomFree(p)>=0&&(hasLearned(p)||(p.cls==='encantador'&&p.refund42===true))&&(p.cls!=='conjurador'||validSpecs(p))}
function skillDescription(p,k,n=rank(p,k)||1){if(k==='bloodPrice')return S[k][4]+' +'+(1+n)+' de daño. Requiere al menos 4 PS.';if(p.cls!=='aruspice')return S[k][4];switch(k){case'tiger':return `+3 movimiento, +${n+1} daño básico cuerpo a cuerpo. Hasta final del turno; solo movimiento, ataques básicos y Arañazo doliente. No gasta acción.`;case'bear':return `Reduce ${n+1} el daño recibido (mín. 1), atrae enemigos hasta iniciar tu próximo turno. Solo movimiento y ataque básico; no gasta acción.`;case'spiral':return `${n+1} daño sagrado base (+ Astucia) y ${n+(talRank(p,'blazing')>=2?1:0)} PS al aliado más herido.${talRank(p,'blazing')?' Primera Espiral del turno: +'+p.level+' daño.':''} Purificación puede activar Expiación y Calma; Luz abrasadora, Redención y Convicción modifican esta habilidad.`;case'heal':return `Restaura ${n+2+(hasTalent(p,'signature')?1:0)} PS.`;case'boost':return `Siguiente habilidad gratis y +${n+1} daño si es ofensiva. No se acumula.`;case'calm':return `−${n} daño infligido hasta el inicio de tu siguiente turno. Una vez por turno.`;case'herbal':return `Planta con ${n+2} PS: cura ${n} PS a un aliado al final de tu turno. Una activa. Vínculo: ${herbalLimit(p,n)} casillas (Nv. ${n+1}: ${herbalLimit(p,n+1)}); muere si te alejas más. Movimiento base + 2 + nivel adicional. Requiere 1 FV disponible al inicio de tu turno, después de Espíritu y Fotosíntesis; no la consume.`;case'lash':return `1 daño real + cargas de sufrimiento actuales (no letal) + ${n-1} por nivel. Añade 1 carga después del golpe. Cuerpo a cuerpo.`;case'wounds':return `Objetivo herido: 1 sufrimiento por cada 2 PS perdidos (mínimo 1), más sus cargas de sufrimiento y ${n-1} por nivel. Todo no letal; no consume cargas.`;case'agony':return `Añade ${n+2} cargas de sufrimiento al objetivo sin hacer daño. Una vez por turno.`;case'fury':return 'El próximo ataque del enemigo se dirige a un aliado suyo. Una vez por combate, sin azar. Requiere otro enemigo vivo.';case'scratch':return `Solo en forma de tigre (requiere aprenderla): ataque básico de tigre + ${n-1} daño; aplica el sufrimiento previo sin matar y añade 2 cargas.`;default:return S[k][4]}}

function wisdomUI(p,id,creation){let keys=skillPool(p);return `<div class="campsection spellbook"><div class="flex between"><h3>Puntos de habilidad · Habilidades</h3><span class="badge wisdom">${wisdomFree(p)} / ${wisdom(p)} disponibles</span></div><small>Cada nivel cuesta su número en puntos de habilidad, del 1 al 5. Definitivas: nivel ${p.cls==="barbaro"?10:5}, 3 PA, elige solo una. ${creation?'Elige al menos una habilidad.':'Puedes aprender o mejorar en el refugio.'}</small>${keys.map(k=>{let n=rank(p,k),cost=skillCost(p,k),ok=canRank(p,k)&&wisdomFree(p)>=cost,tag=isUlt(k)?'Definitiva':p.cls==='aruspice'?(['lash','wounds','agony','fury','scratch','tearFlesh','bloodPrice'].includes(k)?'Pecado':'Virtud'):'Técnica';return `<div class="spell-card ${n?'learned':''} ${tag==='Pecado'?'dark-spell':''}"><div class="flex between"><strong>${S[k][0]}</strong><span class="badge">${tag} · ${rankedFVCost(p,k)} FV</span></div><small>${skillDescription(p,k)}${rangePreview(p,k)}</small><div class="flex between"><span class="muted">${isUlt(k)?(n?'Definitiva elegida':p.level<((BA25.includes(k)||EN37.includes(k))?10:5)?'Requiere nivel '+((BA25.includes(k)||EN37.includes(k))?10:5)+' · 3 PA':ULT.some(u=>rank(p,u))?'Ya elegiste otra definitiva':'No aprendida · 3 PA'):n?'Nivel '+n+' / 5':'No aprendida'}</span><div class="flex">${(creation||wisdomFree(p)<0)&&n&&!(p.cls==='conjurador'&&freeElement(p,k)&&n===1)?`<button class="smallbtn" data-wisdom="${id},${k},-1" aria-label="Liberar nivel de ${S[k][0]}">−</button>`:''}${canRank(p,k)?`<button class="smallbtn" data-wisdom="${id},${k},1" ${ok?'':'disabled'}>${n?'Mejorar a '+cost:'Aprender'} · ${cost} PA${rankedFVCost(p,k,n+1)>rankedFVCost(p,k,n)?' · +1 FV':n&&rankedFVCost(p,k,n+1)<rankedFVCost(p,k,n)?' · −1 FV':''}</button>`:''}</div></div></div>`}).join('')}</div>`}
function bindWisdom(creation){document.querySelectorAll('[data-wisdom]').forEach(b=>b.onclick=()=>{let [id,k,d]=b.dataset.wisdom.split(','),p=creation?draft[+id]:state.party.find(p=>p.id===id);if(!p)return;p.learned??={};let n=rank(p,k);if(d==='1'&&canRank(p,k)&&wisdomFree(p)>=skillCost(p,k))p.learned[k]=n+1;else if(d==='-1'&&(creation||wisdomFree(p)<0)&&n>(p.cls==='conjurador'&&freeElement(p,k)?1:0)){if(n<=2&&p.cls==='conjurador'&&freeElement(p,k)||n===1)delete p.learned[k];else p.learned[k]--}if(creation){trimWisdom(p);setup();document.querySelector(`[data-wisdom="${id},${k},${d}"]`)?.focus({preventScroll:true})}else{save();camp()}})}
function canUseSkill(p,k){if(k==='bloodPrice'&&(p.hp<=3||p.used?.bloodPrice||p.tiger||p.wolf||p.bear))return false;if(isUlt(k)&&(p.level<((BA25.includes(k)||EN37.includes(k))?10:5)||p.ultUsed))return false;if(p.wolf)return ['move','hit','scratch'].includes(k)&&(k!=='scratch'||!!rank(p,'scratch'));if(p.tiger&&!['move','hit','scratch'].includes(k))return false;if(p.bear&&!['move','hit'].includes(k))return false;if(k==='scratch'&&!p.tiger)return false;if(!['move','hit','gel'].includes(k)&&!rank(p,k))return false;if(['tiger','bear','calm','agony','penance','expiation','vine'].includes(k)&&p.used?.[k])return false;if(k==='fury'&&p.furyUsed)return false;if(k==='bird'&&(p.birdUsed||p.root))return false;if(k==='flower'&&!activeHerbal(p))return false;if(k==='herbal'&&state.fam.some(f=>f.herbal&&f.owner===p.id&&alive(f)))return false;return true}
// Individual range rules. Each ability can define a fixed distance, a movement
// multiplier, a bonus, and its own range gain per skill level. Other classes
// retain their provisional level-one values from v0.6 until redesigned.
const RANGE_RULES={
 tiger:{fixed:0},bear:{fixed:0},lash:{fixed:1},scratch:{fixed:1},
 spiral:{move:1,bonus:1,perRank:1},heal:{move:1,bonus:1,perRank:1},
 boost:{move:1,bonus:1,perRank:1},calm:{move:1,bonus:1,perRank:1},
 herbal:{move:1,bonus:1,perRank:1},wounds:{move:1,bonus:1,perRank:1},
 agony:{move:1,bonus:1,perRank:1},fury:{move:1,bonus:1,perRank:1},
 gold:{fixed:1},lily:{move:1,bonus:1},blood:{move:1,bonus:1},
 bomb:{move:1,bonus:1},beetle:{move:1,bonus:1},normal:{move:1,bonus:1},
 tempest:{move:1,bonus:1},deform:{move:1,bonus:1},
 viridian:{move:1,bonus:1},barrier:{move:1,bonus:1},liberate:{move:1,bonus:1},
 ward:{move:1,bonus:1},dominate:{move:1,bonus:1},
 laser:{move:1,bonus:1},teleport:{move:1,bonus:1},chrono:{move:1,bonus:1},
 stars:{move:1,bonus:1},drain:{move:1,bonus:1},
 strike:{fixed:1},cry:{fixed:0},charge:{move:1,bonus:1},roar:{fixed:0},rage:{fixed:1},
 pulse:{move:1,bonus:1},jet:{move:1,bonus:1,perRank:1},
 turret:{move:1,bonus:1,perRank:1},overload:{move:1,bonus:1},
 link:{move:1,bonus:1},echoGuard:{fixed:0},mirror:{move:1,bonus:1},echoWave:{move:1,bonus:1},
 gel:{fixed:3},move:{move:1}
};
function abilityRange(p,k,n=rank(p,k)||1){
 const mov=getStats(p).move;
 if(k==='hit')return p.tiger||p.bear||WEAP[p.weapon][2]===1?1:mov+1;
 const key=k==='echo'?(p.echo&&RANGE_RULES[p.echo]?p.echo:'laser'):k;
 const rule=RANGE_RULES[key]||{fixed:S[key]?.[2]||0};
 const level=k==='echo'?1:Math.max(1,n);
 return Math.max(0,Math.floor((rule.fixed??((rule.move||0)*mov+(rule.bonus||0)))+(rule.perRank||0)*(level-1)+(k==='spiral'&&talRank(p,'blazing')>=2?1:0)));
}
function rangePreview(p,k){if(barbarianSkills.includes(k))return ['sniper','focusShot','heavyShot','headhunter','maneuver'].includes(k)?' · Alcance del arma':['adrenaline','guardAura','bladeStorm','stampede','baHymn','cry','prepare','baFury'].includes(k)?'':' · Alcance '+skillDef(p,k)[2];if(k==='corona')return ' · Área: movimiento +3';if(k==='bloodcorrupt')return ' · Todo el tablero';const n=rank(p,k)||1,a=abilityRange(p,k,n);if(!a)return ' · Sobre ti mismo';const b=abilityRange(p,k,n+1);return ' · Alcance '+a+(rank(p,k)&&canRank(p,k)&&b!==a?' (Nv. '+(n+1)+': '+b+')':'');}
const priorSkillDef=skillDef;skillDef=function(p,k){let s=priorSkillDef(p,k);if(!s)return s;return [p.wolf&&k==='hit'?'Zarpazo de licántropo':p.bear&&k==='hit'?'Zarpazo de oso':s[0],s[1],abilityRange(p,k),s[3],p.cls==='aruspice'&&C.aruspice.skills.includes(k)?skillDescription(p,k):s[4]]};
const priorValidRadiant=valid;valid=function(p,k,x,y){if(!priorValidRadiant(p,k,x,y))return false;let t=at(x,y);if(k==='seed')return !t.seed;if(k==='expiation')return !t.expiated;if(k==='wounds')return t.hp<t.max;if(k==='boost')return !t.empower;if(k==='fury')return !t.fury&&state.enemies.some(e=>e!==t&&alive(e));return true};
function painCount(t){return state.party.reduce((n,p)=>n+(p.pain?.[t.id]||0),0)}
function furyTurn(e){if(e.disarmed26){e.fury=false;return}let t=state.enemies.filter(a=>a!==e&&alive(a)).sort((a,b)=>distance(a,e)-distance(b,e))[0];if(!t){e.fury=false;log(e.name+' pierde su ataque por Furia: no tiene aliados.');return}if(distance(e,t)>enemyRange(e)&&!e.root&&!evImmobile(e)){let r=reachable(e,enemyMove(e)).sort((a,b)=>distance(a,t)-distance(b,t))[0];if(r&&distance(r,t)<distance(e,t)){enemyTravel(e,r)}}if(e.root)e.root--;if(alive(e)&&distance(e,t)<=enemyRange(e)){evAttackShieldOwner=t.evShield?.owner;let v=damage(t,critical52(e,Math.max(0,attack57(e)-(e.corrupt||0)-calmValue(e)-enemyAirWeak(e)-distDamageCut(e)-(e.evChill?.damage||0)-fearCut(e))));e.fury=false;if(e.cjCurse){e.corrupt=0;e.cjCurse=false}else if(e.corrupt)e.corrupt--;log(e.name+' ataca a su aliado '+t.name+' por '+v+' bajo Furia.');evOffense(e,t);evAttackShieldOwner=null}else log(e.name+' busca a un aliado para atacarlo bajo Furia.');}

function echoSource(t){return availableSkills(t).find(k=>['spiral','lash','wounds','bomb','viridian','laser','strike','pulse','charge','stars','tempest','drain','rage','overload'].includes(k))||'laser'}
function healMost(p,n,onHeal){let candidates=state.party.filter(a=>alive(a)&&a.hp<getStats(a).hp).sort((a,b)=>(getStats(b).hp-b.hp)-(getStats(a).hp-a.hp));let t=candidates[0];if(!t)return 0;let h=restore(t,n);log(p.name+' restaura '+h+' PS a '+t.name+'.');if(h>0&&onHeal)onHeal(t);return h}
function nonlethal(t,n){if(immune31(t))return 0;let v=Math.min(Math.max(0,t.hp-1),Math.max(0,n));if(v>0)t.hp-=v;return v}
function calmValue(e){return Math.max(0,...Object.entries(e.calm||{}).filter(([id])=>state.party.some(p=>p.id===id&&alive(p))).map(([,v])=>v))}
function radiantAct(p,k,t,x,y){let n=rank(p,k)||1,b=p.castBonus||0;p.used??={};p.pain??={};switch(k){
case'bloodPrice':p.used.bloodPrice=true;p.hp-=3;p.bloodPower=1+n;log(p.name+' · Sacrificio: −3 PS y +'+p.bloodPower+' de daño cuerpo a cuerpo.');break;
case'bindVines':hurt(p,t,1+n);if(alive(t)&&!t.dodged){(t.bindingVines??={})[p.id]=2;log(t.name+' queda atrapado entre parras.')}break;
case'tearFlesh':hurt(p,t,1+n);if(alive(t)&&!t.dodged){t.bleedTurns=2;log(t.name+' sufre Hemorragia.')}break;
case'vine':p.used.vine=true;pullVines(p,t);if(alive(t))hurt(p,t,1+n);break;case'thorns':t.thorns??={};t.thorns[p.id]=n;log(p.name+' recubre a '+t.name+' de espinas.');break;case'seed':t.seed={heal:n+2,owner:p.id};log(p.name+' implanta Semilla vital en '+t.name+'.');break;case'flower':{t.hp=0;for(const a of state.party.filter(a=>alive(a)&&distance(a,t)<=2)){let h=restore(a,n+4);log(p.name+' · Floración: +'+h+' PS a '+a.name+'.')}log('Herbal se marchita tras florecer.');lastFlower(t);break}case'bird':p.birdUsed=true;p.x=x;p.y=y;p.actions=0;log(p.name+' vuela en forma de cuervo y aterriza.');break;case'bear':p.used.bear=true;p.bear=true;log(p.name+' adopta la forma de oso y atrae a los enemigos.');break;case'agony':p.used.agony=true;painfulBonus(p,t);p.pain[t.id]=(p.pain[t.id]||0)+n+2;log(p.name+' añade '+(n+2)+' cargas de sufrimiento a '+t.name+'.');break;case'fury':p.furyUsed=true;t.fury=true;log(p.name+' provoca Furia en '+t.name+'.');break;case'scratch':{let prev=p.pain[t.id]||0;hurt(p,t,getStats(p).weaponBase58+(p.wolf?4:rank(p,'tiger'))+n,0,false,true);let v=alive(t)?nonlethal(t,prev):0;p.pain[t.id]=(p.pain[t.id]||0)+2;log(p.name+' añade 2 cargas de sufrimiento y causa '+v+' de sufrimiento a '+t.name+'.');break}case'tiger':p.used.tiger=true;p.tiger=true;p.subtle=!!talRank(p,'subtlety');log(p.name+' adopta la forma de tigre.');break;case'spiral':{const light=talRank(p,'blazing'),extra=light&&!p.talTurn?.blazing?p.level:0;p.talTurn??={};p.talTurn.blazing=true;if(extra)log(p.name+' · Luz abrasadora: +'+extra+' daño.');const v=hurt(p,t,n+1+extra,0,true,true);if(v>0)holyJudgment(p,t);const red=v>0&&!alive(t)?talRank(p,'redemption'):0;healMost(p,n+(light>=2?1:0),a=>{if(red){addRenew(p,a);if(red>=2)addRejuv(p,a)}});if(talRank(p,'conviction')){const h=restore(p,1);log(p.name+' · Convicción: +'+h+' PS.')}break}case'heal':directHeal(p,t,n+2+(hasTalent(p,'signature')?1:0),k);break;case'rejuvenate':directHeal(p,t,n+1,k);addRejuv(p,t,1);break;case'expiation':p.used.expiation=true;t.expiated=true;hurt(p,t,n+4,0,true,true);break;case'penance':p.used.penance=true;if(t.id.startsWith('p')){directHeal(p,t,n+3,k);contrition(p,t,true,n)}else{hurt(p,t,n+3,0,true,true);contrition(p,t,false,n)}break;case'boost':t.empower=n+1;if(talRank(p,'renew')===2)addRenew(p,t);log(p.name+' potencia a '+t.name+'.');break;case'calm':p.used.calm=true;t.calm??={};t.calm[p.id]=n;log(p.name+' calma a '+t.name+' (−'+n+' daño).');break;case'herbal':state.fam=state.fam.filter(f=>!(f.herbal&&f.owner===p.id));state.fam.push({id:'fherb'+p.id,owner:p.id,name:'Herbal',x,y,hp:n+2,max:n+2,dmg:0,armor:0,herbal:true,stationary:true,heal:n});log(p.name+' planta una Herbal · vínculo de '+herbalLimit(p)+' casillas.');break;case'lash':{let bonus=painfulBonus(p,t),prev=p.pain[t.id]||0;p.pain[t.id]=prev+1;let real=presenceHit(p,t,1+skill58(p,"lash")+bonus+spectralStrike(p,t,'lash')+skillPower(p,'lash')+sacrificeBonus(p)+rawFlesh(p),999),pain=alive(t)?nonlethal(t,prev+n-1+b):0;log(p.name+' inflige '+real+' daño real y '+pain+' de sufrimiento a '+t.name+'.');igniteVines(p,t);break}case'wounds':{let bonus=painfulBonus(p,t),v=nonlethal(t,Math.max(1,Math.floor((t.max-t.hp)/2))+(p.pain[t.id]||0)+n-1+b+bonus+skill58(p)+weaponPower(p)+rawFlesh(p));log(p.name+' provoca '+v+' de sufrimiento a '+t.name+'.');break}}}
// Herbal's planting range and sustaining distance are separate.
function herbalLimit(p,n=rank(p,'herbal')||1){return getStats({...p,tiger:false,bear:false,wolf:false}).move+2+Math.max(0,n-1)}
function activeHerbal(p,game=state){return (game?.fam||[]).find(f=>f.herbal&&f.owner===p.id&&alive(f))}
function enforceHerbalLinks(game=state){if(game?.phase!=='battle')return;for(const f of game.fam||[]){if(!f.herbal||!alive(f))continue;const p=game.party.find(a=>a.id===f.owner);if(!alive(p)||distance(p,f)>herbalLimit(p)){f.hp=0;game.log.unshift('La Herbal de '+(p?.name||'su Teurgo')+' se marchita: '+(!alive(p)?'ha perdido a su Teurgo.':'se ha roto el vínculo por distancia.'));game.log=game.log.slice(0,70);lastFlower(f,game)}}}
function photosynthesisStart(p){const f=activeHerbal(p);if(!talRank(p,'photosynthesis')||!f||distance(p,f)!==1)return 0;const v=Math.min(1,Math.max(0,getStats(p).fv-p.fv));p.fv+=v;if(v)log(p.name+' · Fotosíntesis: +1 FV.');return v}
function adaptationFree(p,k){const n=talRank(p,'adaptation'),used=p.adapted||[];return !!n&&['tiger','bear','bird'].includes(k)&&(n===1?used.length===0:!used.includes(k))}
function lastFlower(f,game=state){if(!f?.herbal||alive(f)||f.lastBloomDone||!game||game.phase!=='battle')return 0;f.lastBloomDone=true;const p=game.party.find(a=>a.id===f.owner);if(!p)return 0;const n=talRank(p,'lastflower');if(!n)return 0;let total=0;for(const t of game.party.filter(a=>alive(a)&&distance(a,f)<=n)){const h=restore(t,p.level+n-1);if(h){total+=h;game.log.unshift(p.name+' · Última flor: +'+h+' PS a '+t.name+'.')}}game.log=game.log.slice(0,70);return total}
function herbalBreaksAt(p,x,y){const f=activeHerbal(p);return !!f&&distance({x,y},f)>herbalLimit(p)}
function herbalEnd(p){enforceHerbalLinks();let f=activeHerbal(p);if(f){healMost(f,f.heal,t=>{const r=talRank(p,'pollination');if(r){addRejuv(p,t,1);if(r===2)addRenew(p,t)}});let n=talRank(p,'field');if(n)for(let t of state.party.filter(a=>alive(a)&&distance(a,f)<=n)){let h=restore(t,n);if(h)log(p.name+' · Campo de hierba: +'+h+' PS a '+t.name)}}}

// Version 0.8 · talents, renewal and rejuvenation.
const ECHO_PASSIVES=['power','power2','power3','focus','vigor','vigor2','vigor3'];
for(const [i,suffix] of ['I','II','III'].entries()){
 const key=i?i+1:'';
 TAL['power'+key]=['Potencia del Eco '+suffix,'+'+2*(i+1)+' de daño directo total al imitar y usar técnicas mágicas copiadas.'];
 TAL['vigor'+key]=['Resistencia del Eco '+suffix,'+'+4*(i+1)+' PS máximos en total.'];
}
const RT={
 rawFlesh:['Carne viva','Con la mitad de tus PS máximos o menos, sumas tu nivel al daño directo de tus ataques y habilidades.'],
 burnBriar:['Zarza ardiente','Latigazo de dolor consume tus Parras estranguladoras. Inflige tu nivel de daño al prender y al final de los próximos 2 turnos enemigos.','Conservas las parras durante el tiempo restante. Otro latigazo renueva la quemadura sin repetir el daño inicial.'],
 renew:['Renovar','Curación y Rejuvenecimiento dejan una carga: sana el nivel del Teurgo al final del turno del beneficiario.','Renovar sana nivel +1; también se aplica con Potenciación. Hasta 2 cargas por Teurgo y objetivo.'],
 masochism:['Masoquismo','El primer sobreesfuerzo cura en vez de quemar. Añade 3 cargas de sufrimiento propio.','Los dos primeros sobreesfuerzos curan (3 cargas cada uno). El tercero mata instantáneamente.'],
 boil:['Hervir sangre','Al lanzar magia sin FV suficiente, inflige 1 daño a enemigos a distancia movimiento −1 (mínimo 1).','Cada lanzamiento de magia, incluso con FV, inflige daño igual a tu nivel en esa área.'],
 painful:['Golpe doloroso','El primer ataque dañino o Agonía del turno añade 1 sufrimiento a su objetivo.','Los dos primeros ataques o Agonía añaden 1 sufrimiento cada uno; los ataques dañinos hacen +1 daño.'],
 critical:['Sufrimiento crítico','Un golpe crítico con daño aplica 3 cargas de sufrimiento.','También aplica 3 cargas a otro enemigo vivo en movimiento +1, el más cercano.'],
 solace:['Consuelo','La primera sanación directa del turno añade 1 carga de Rejuvenecimiento.','Las dos primeras sanaciones directas de cada turno añaden 1 carga cada una.'],
 holy:['Explosión sagrada','Curar directamente a un aliado inflige daño igual a tu nivel a cada enemigo a 1 casilla de él.','Inflige daño igual a tu nivel +1 a cada enemigo a 2 casillas del aliado sanado.'],
 contrition:['Contrición','Penitencia cura y hace 2 daño al enemigo más cercano en alcance, o daña y cura 2 al aliado más herido en alcance.','El efecto secundario aumenta a 3.'],
 empathy:['Empatía','La primera sanación directa a otro aliado de tu turno te deja 1 carga de Renovar.','También te concede una carga de Rejuvenecimiento.'],
 field:['Campo de hierba','Al final de tu turno, Herbal sana adicionalmente 1 PS a todos los aliados a 1 casilla de ella.','Sana 2 PS a todos los aliados a 2 casillas de ella.'],
 wild:['Instinto salvaje','Tigre: +1 daño en el primer ataque básico del turno. Oso: reduce 1 daño adicional.','Tigre: +2 daño en el primer ataque básico. Oso: reduce 2 daño adicional.'],
 claw:['Arañazo','Los ataques cuerpo a cuerpo acertados en forma de tigre u oso aplican 1 carga. Máximo 2 por Teurgo y objetivo. Al final del turno del enemigo, cada carga inflige daño igual a tu nivel y se consume.','Máximo 3 cargas por Teurgo y objetivo.','Máximo 4 cargas por Teurgo y objetivo.'],
 greatclaw:['Gran zarpa','Los críticos cuerpo a cuerpo acertados en forma animal aplican Zarpazo. Cada carga inflige el doble de tu nivel al finalizar el turno enemigo y se consume.'],
 deer:['Forma de ciervo','Talento pasivo: +2 casillas de movimiento permanente. También aumenta los alcances que dependen del movimiento.'],
 photosynthesis:['Fotosíntesis','Al inicio de tu turno, si estás exactamente a 1 casilla de tu Herbal viva, recuperas 1 FV adicional.'],
 lastflower:['Última flor','Al morir tu Herbal, cura a todos los aliados vivos a 1 casilla de ella tantos PS como tu nivel.','Radio 2 casillas y sanación igual a tu nivel +1. Se activa una sola vez por planta.'],
 adaptation:['Adaptación','La primera transformación animal de cada combate es gratuita, sin quemaduras.','La primera transformación de cada tipo (tigre, oso, cuervo) de cada combate es gratuita.'],
 territory:['Territorio salvaje','En forma animal y a 2 casillas o menos de tu Herbal, interceptas el primer ataque enemigo dirigido a la planta por ronda.','Interceptas hasta 2 ataques por ronda.'],
 pollination:['Polinización','Cuando Herbal restaura PS a un aliado, aplica 1 Rejuvenecimiento.','También aplica 1 Renovar.'],
 wildregen:['Regeneración silvestre','Cuando recuperas PS en forma animal, tu Herbal viva recupera 1 PS.'],
 holyjudgment:['Purificación','Una vez por combate, al impactar con Espiral sagrada, aplica Expiación gratuitamente si ambas están aprendidas, el enemigo sobrevive y Expiación está disponible. Respeta una Expiación por turno y por objetivo.','En el mismo efecto, aplica también Calma gratuitamente si está aprendida, disponible y el enemigo sigue vivo. Todo una vez por combate.'],
 blazing:['Luz abrasadora','La primera Espiral sagrada de cada turno inflige daño adicional igual a tu nivel.','Además, todas tus Espirales sagradas sanan 1 PS adicional y ganan 1 casilla de alcance.'],
 redemption:['Redención','Si Espiral sagrada mata al objetivo (incluida la Expiación de Purificación), aplica Renovar al aliado que sana.','También aplica una carga de Rejuvenecimiento al aliado sanado.'],
 conviction:['Convicción','Cada lanzamiento de Espiral sagrada te restaura 1 PS, incluso si su sanación normal beneficia a otro aliado.'],
 subtlety:['Sutileza','Después de adoptar Forma de tigre, los enemigos prefieren atacar otros objetivos alcanzables hasta tu próximo turno.'],
 jugular:['A la yugular','Si atacas cuerpo a cuerpo en forma animal a un enemigo con PS restantes iguales o inferiores a tu nivel +2, infliges daño adicional igual a tu nivel +2.']
};
for(const [k,v] of Object.entries(RT)){TAL[k]=[v[0],v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];if(v[3])TAL[k+'3']=[v[0]+' III',v[3]]}
function talentOptions(p){if(p.cls==='encantador')return ['enGenius','enGenius2','enGenius3','enDrones','enDrones2','enAlt','enAlt2','enRapid','enRapid2','enRapid3','enFeedback','enFeedback2','enPlasma','enPlasma2','enPlasma3','enRobotics','enMaintenance','enMaintenance2','enArtillery','enArtillery2','enCollector','enCollector2','enCable','enCable2','enDrag','enDrag2','enSabotage','enSabotage2','enStrip','enStrip2','enDestruct','enDestruct2','enCluster','enCluster2','enReserve','enReserve2','enBombard',...Object.keys(talents44),...Object.keys(talents45)];if(p.cls==='barbaro')return [...partyAuraKeys.flatMap(k=>[k,k+'2']),...combatKeys,'baPower','baPower2','baPower3','baCombo','baCombo2','baAcrobat','baAcrobat2','baIra','baIra2','baIra3','baScavenge','baScavenge2','baScavenge3','baScavenge4'];return p.cls==='aruspice'?Object.keys(RT).flatMap(k=>RT[k][3]?[k,k+'2',k+'3']:RT[k][2]?[k,k+'2']:[k]):[]}
function talRank(p,k){return p.cls==='aruspice'?(hasTalent(p,k+'3')?3:hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
function canTalent(p,k){if(k.startsWith('enFeedback')&&!hasTalent(p,'enRapid'))return false;if(k==='ecoSwap'&&!ready29(p))return false;if(k==='baScavenge4'&&!hasTalent(p,'baScavenge3'))return false;return talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,k.slice(0,-1)))&&(!k.endsWith('3')||hasTalent(p,k.slice(0,-1)+'2'))}
function initialTalent(p){return p.talents?.[0]!=='enFeedback'&&p.talents?.[0]!=='ecoSwap'&&p.talents?.length===1&&talentOptions(p).includes(p.talents[0])&&!/[234]$/.test(p.talents[0])}
function talentUI(p,id,creation){const ks=talentOptions(p);if(!ks.length)return '';return `<div class="campsection"><div class="flex between"><h3>Talentos</h3><span class="badge">${creation?(initialTalent(p)?'1 / 1 elegido':'0 / 1 elegido'):p.tp+' disponibles'}</span></div><small>${creation?'Elige uno. Puedes cambiarlo antes de comenzar.':'Cada nivel concede un punto. Cada mejora requiere el nivel anterior y un punto.'}</small>${ks.filter(k=>!creation||k!=='enFeedback'&&k!=='ecoSwap'&&!/[234]$/.test(k)).map(k=>{const v=TAL[k],owned=hasTalent(p,k),ok=creation||(!owned&&p.tp>0&&canTalent(p,k));return `<div class="talent ${owned?'learned':''}" style="${/[234]$/.test(k)?'margin-left:16px':''}"><div><strong>${v[0]}${RT[k]?.[2]?' I':''}</strong><small>${k==='signature'?SIGN[p.cls]:v[1]}</small>${creation&&RT[k]?.[2]?`<small>II: ${RT[k][2]}</small>${RT[k][3]?`<small>III: ${RT[k][3]}</small>`:''}`:''}</div><button data-talent="${id},${k}" ${ok?'':'disabled'}>${owned?'✓':creation?'Elegir':'+'}</button></div>`}).join('')}</div>`}
function bindTalents(creation){document.querySelectorAll('[data-talent]').forEach(b=>b.onclick=()=>{const [id,k]=b.dataset.talent.split(','),p=creation?draft[+id]:state.party.find(a=>a.id===id);if(!p)return;if(creation){if(k!=='enFeedback'&&k!=='ecoSwap'&&talentOptions(p).includes(k)&&!/[234]$/.test(k)){if(p.cls==='conjurador'){if(k!=='fire')for(const f of FIRE_SKILLS)delete p.learned[f];if(k!=='air')for(const f of AIR_SKILLS)delete p.learned[f];if(k!=='water')for(const f of WATER_SKILLS)delete p.learned[f];if(k!=='earth')for(const f of EARTH_SKILLS)delete p.learned[f];if(k!=='wild')for(const f of WILD_SKILLS)delete p.learned[f];if(k!=='normality')for(const f of NORMAL_SKILLS)delete p.learned[f];if(k!=='distortion')for(const f of DIST_SKILLS)delete p.learned[f];for(const s of Object.values(CJ_SPEC))if(s.skill!==CJ_SPEC[k]?.skill)delete p.learned[s.skill]}p.talents=[k];}setup();document.querySelector(`[data-talent="${id},${k}"]`)?.focus({preventScroll:true})}else if(p.tp>0&&canTalent(p,k)){p.talents.push(k);p.tp--;save();camp()}})}
Object.assign(S,{rejuvenate:['Rejuvenecimiento','ally',2,1,'Virtud · cura 2 PS y aumenta la sanación recibida.'],expiation:['Expiación','enemy',2,2,'Virtud · 5 daño sagrado base. Una vez por enemigo en el combate y una vez por turno.'],penance:['Penitencia','any',2,2,'Virtud · 4 daño base o 4 PS. Una vez por turno.']});
Object.assign(S,{thorns:['Espinas','ally',2,1,'Virtud · devuelve daño a atacantes cuerpo a cuerpo hasta tu próximo turno.'],seed:['Semilla vital','ally',2,1,'Virtud · próxima herida que sobreviva el aliado activa una sanación.'],flower:['Floración','herb',2,2,'Virtud · sacrifica Herbal para sanar en área.'],bird:['Forma de cuervo','empty',4,1,'Virtud · vuela a una casilla libre y termina tu turno. Una vez por combate.']});
S.vine=['Enredadera','enemy',0,1,'Las parras acercan a ambos hasta quedar adyacentes a mitad de camino. Si uno está inmovilizado, el otro recorre el trayecto. Muros y criaturas bloquean el paso. 2 de daño + Astucia, arma completa, Fuerza y 1 por nivel adicional. Una vez por turno.'];
RANGE_RULES.vine={move:1,bonus:3};
function pullVines(p,t){
 const length=distance(p,t);
 if(length<=1)return;
 const pinned=u=>u.root||u.stationary||evAnchor(u)||evImmobile(u);
 const steps=length-1, left=pinned(p)?0:pinned(t)?steps:Math.ceil(steps/2),right=pinned(t)?0:steps-left;
 const path=Array.from({length:length+1},(_,i)=>({x:Math.round(p.x+(t.x-p.x)*i/length),y:Math.round(p.y+(t.y-p.y)*i/length)}));
 function walk(u,start,dir,count){
  for(let i=1;i<=count;i++){
   const q=path[start+dir*i];if(!free(q.x,q.y))break;
   if(u.id.startsWith("e")){enemyTravel(u,q,1);if(!alive(u))break}else{u.x=q.x;u.y=q.y;bleed61(u,1);if(!alive(u))break}
  }
 }
 walk(p,0,1,left);walk(t,length,-1,right)
}
Object.assign(S,{
 bindVines:['Parras estranguladoras','enemy',1,1,'2 de daño cuerpo a cuerpo y 1 más por nivel adicional. Inmoviliza durante 2 turnos enemigos. Tus golpes básicos cuerpo a cuerpo contra el objetivo infligen +2 mientras duren tus parras.'],
 tearFlesh:['Desgarro','enemy',1,1,'2 de daño cuerpo a cuerpo y 1 más por nivel adicional. Durante 2 turnos enemigos, cada casilla recorrida causa 1 de daño, incluso si es un desplazamiento forzado.'],
 bloodPrice:['Sacrificio','self',0,1,'Consume 3 PS sin gastar acción. Solo en forma humana, una vez por turno. Potencia los ataques cuerpo a cuerpo hasta transformarte o terminar el turno.']
});
RANGE_RULES.bindVines={fixed:1};RANGE_RULES.tearFlesh={fixed:1};RANGE_RULES.bloodPrice={fixed:0};
function rawFlesh(p){return p&&alive(p)&&talRank(p,'rawFlesh')&&2*p.hp<=getStats(p).hp?p.level:0}
function sacrificeBonus(p){return p&&!p.tiger&&!p.bear&&!p.wolf?p.bloodPower||0:0}
function vineBound(t){return !!Object.keys(t?.bindingVines||{}).length}
function woundTick(t,n,label){
 if(!n||!alive(t))return;
 let old=echoRealTarget,ctx=normContext,att=echoAttacker,wp=wildPeriodic;
 try{echoRealTarget=t;normContext=null;echoAttacker=null;wildPeriodic=true;let v=damage(t,n);log(t.name+' · '+label+': '+v+' de daño.')}
 finally{echoRealTarget=old;normContext=ctx;echoAttacker=att;wildPeriodic=wp}
}
function enemyTravel(t,q,steps=q.d??distance(t,q)){if(bound38(t).some(a=>distance(a,q)!==1))return;
 if(state.mines32?.length&&t.id?.startsWith('e')){
  const path=route32(t,q,steps);
  for(const cell of path){
   t.x=cell.x;t.y=cell.y;trigger32(t);if(!alive(t))return
  }
 }
 t.x=q.x;t.y=q.y;
 if(t.bleedTurns>0&&steps)woundTick(t,steps,'Hemorragia')
}
function igniteVines(p,t){
 let r=talRank(p,'burnBriar');if(!r||!alive(t)||!t.bindingVines?.[p.id])return;
 let burns=t.briarFire??={},first=!burns[p.id];
 burns[p.id]={turns:2,power:p.level};
 if(r===1)delete t.bindingVines[p.id];
 if(first)woundTick(t,p.level,'Zarza ardiente');else log(t.name+' · Zarza ardiente renovada.')
}
function radEnd(t){
 if(t.bleedTurns>0)t.bleedTurns--;
 for(let id of Object.keys(t.bindingVines||{}))if(--t.bindingVines[id]<=0)delete t.bindingVines[id];
 for(let [id,b] of Object.entries(t.briarFire||{})){woundTick(t,b.power,'Zarza ardiente');if(--b.turns<=0)delete t.briarFire[id]}
}

Object.assign(S,{corona:['Explosión coronaria','self',0,3,'Definitiva de apoyo: sana y daña en área alrededor del Teurgo.'],bloodcorrupt:['Corromper sangre','self',0,3,'Definitiva del Pecado: daña a todos los enemigos y añade 3 cargas de sufrimiento.'],wolf:['Licantropía','self',0,3,'Definitiva druídica: combina y potencia tigre y oso durante dos turnos propios.']});
for(const k of ['thorns','seed'])RANGE_RULES[k]={move:1,bonus:1,perRank:1};RANGE_RULES.flower={move:1,bonus:2,perRank:1};RANGE_RULES.bird={move:1,bonus:3,perRank:1};for(const k of ['rejuvenate','expiation','penance'])RANGE_RULES[k]={move:1,bonus:1,perRank:1};
const desc07=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(k==='corona')return `Definitiva · nivel 5 · 3 S · una vez por combate. Sana ${p.level+4} PS a todos los aliados (incluido tú) e inflige ${p.level+4} daño sagrado base a todos los enemigos a ${getStats(p).move+3} casillas (movimiento +3).`;if(k==='bloodcorrupt')return `Definitiva · nivel 5 · 3 S · una vez por combate. Inflige ${p.level} daño base a todos los enemigos del tablero y aplica 3 cargas de sufrimiento a los supervivientes.`;if(k==='wolf')return 'Definitiva · nivel 5 · 3 S · una vez por combate. +4 movimiento, +4 daño básico cuerpo a cuerpo, reduce 4 daño recibido y atrae enemigos. Dura este turno y el siguiente, incluyendo sus rondas enemigas. No gasta acción. Solo movimiento, ataque básico y Arañazo doliente si está aprendido.';if(k==='thorns')return `Devuelve ${n} daño a cada atacante enemigo cuerpo a cuerpo que hiera al aliado hasta tu próximo turno. No se acumula por lanzador.`;if(k==='seed')return `La próxima vez que el aliado reciba daño y sobreviva, recupera ${n+2} PS. Una semilla por aliado.`;if(k==='flower')return `Sacrifica tu Herbal para sanar ${n+4} PS a todos los aliados a 2 casillas de ella. Elige la planta.`;if(k==='bird')return 'Vuela a una casilla libre ignorando obstáculos intermedios. Alcance movimiento +3 y una casilla por nivel adicional. Una vez por combate; termina el turno. No puede usarse inmovilizado.';if(k==='rejuvenate')return `Cura ${n+1} PS y añade 1 Rejuvenecimiento (+1 a sanación recibida hasta tu siguiente turno).`;if(k==='expiation')return `${n+4} daño base (+ Astucia). Daño sagrado. Una vez por enemigo en todo el combate (compartido por el grupo) y una vez por turno.`;if(k==='penance')return `${n+3} daño sagrado base (+ Astucia) a un enemigo o ${n+3} PS a un aliado. Una vez por turno.`;return desc07(p,k,n)};
function ultimateAct(p,k){p.ultUsed=true;const lv=p.level||1;if(k==='wolf'){p.wolf=true;p.wolfTurns=2;p.tiger=true;p.bear=true;p.subtle=false;log(p.name+' adopta Licantropía durante dos turnos.');return}if(k==='corona'){const r=getStats(p).move+3;for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)<=r)){const d=presenceHit(p,e,area58(p)+lv+4+rawFlesh(p)+weaponPower(p)+(p.castBonus||0));log(p.name+' · Explosión coronaria: '+d+' daño sagrado a '+e.name+'.')}for(const a of state.party.filter(a=>alive(a)&&distance(p,a)<=r)){const h=restore(a,lv+4);log(p.name+' · Explosión coronaria: +'+h+' PS a '+a.name+'.')}return}if(k==='bloodcorrupt'){for(const e of state.enemies.filter(alive)){const d=presenceHit(p,e,area58(p)+lv+rawFlesh(p)+weaponPower(p)+(p.castBonus||0));log(p.name+' · Corromper sangre: '+d+' daño a '+e.name+'.');if(alive(e))addPain(p,e,3)}}}
function restore(t,n){if(!alive(t)||n<=0)return 0;let v=Math.min(Math.max(0,(t.id.startsWith('p')?getStats(t).hp:t.max)-t.hp),Math.max(0,n+(t.rejuv||[]).length-normMax(t,'normHeal')));v=parasitize(t,v);t.hp+=v;if(v>0&&t.cls==='aruspice'&&(t.tiger||t.bear)&&talRank(t,'wildregen')){const f=activeHerbal(t);if(f&&f.hp<f.max){f.hp=Math.min(f.max,f.hp+1);log(t.name+' · Regeneración silvestre: Herbal recupera 1 PS.')}}return v}
function addRejuv(p,t,n=1){if(!alive(t))return;t.rejuv??=[];for(let i=0;i<n;i++)t.rejuv.push({owner:p.id});log(t.name+' gana '+n+' carga(s) de Rejuvenecimiento.');}
function expireRejuv(p){for(const t of state.party)t.rejuv=(t.rejuv||[]).filter(v=>v.owner!==p.id)}
function addRenew(p,t){if(!alive(t))return;t.renew??=[];let n=talRank(p,'renew'),cap=n===2?2:1,charges=t.renew.filter(v=>v.owner===p.id);if(charges.length>=cap)return;t.renew.push({owner:p.id,heal:p.level+(n===2?1:0)});log(t.name+' gana una carga de Renovar.');}
function renewEnd(t){let charges=t.renew||[];t.renew=[];if(!charges.length)return;for(const c of charges){let h=restore(t,c.heal);if(h)log(t.name+' · Renovar: +'+h+' PS.')}}
function directHeal(p,t,n,k){const v=restore(t,n);log(p.name+' restaura '+v+' PS a '+t.name+'.');p.talTurn??={};if((k==='heal'||k==='rejuvenate')&&talRank(p,'renew'))addRenew(p,t);if(talRank(p,'solace')>(p.talTurn.solace||0)){p.talTurn.solace=(p.talTurn.solace||0)+1;addRejuv(p,t)}if(t!==p&&talRank(p,'empathy')&&!p.talTurn.empathy){p.talTurn.empathy=true;addRenew(p,p);if(talRank(p,'empathy')===2)addRejuv(p,p)}let h=talRank(p,'holy');if(h)for(const e of state.enemies.filter(e=>alive(e)&&distance(e,t)<=h)){let v=presenceHit(p,e,p.level+h-1);log(p.name+' · Explosión sagrada: '+v+' daño sagrado a '+e.name+'.')}return v}
function painfulBonus(p,t){if(!talRank(p,'painful')||!alive(t))return 0;p.talTurn??={};let n=talRank(p,'painful');if((p.talTurn.painful||0)>=n)return 0;p.talTurn.painful=(p.talTurn.painful||0)+1;addPain(p,t,1);return n===2?1:0}
function addPain(p,t,n){if(!alive(t))return;p.pain??={};p.pain[t.id]=(p.pain[t.id]||0)+n;log(p.name+' añade '+n+' sufrimiento a '+t.name+'.')}
function territoryIntercept(t){if(!t?.herbal)return t;const p=state.party.find(a=>a.id===t.owner),r=talRank(p||{},'territory');if(!alive(p)||!r||!(p.tiger||p.bear)||distance(p,t)>2)return t;if(p.territoryRound!==state.round){p.territoryRound=state.round;p.territoryCount=0}if((p.territoryCount||0)>=r)return t;p.territoryCount=(p.territoryCount||0)+1;log(p.name+' · Territorio salvaje: intercepta el ataque a Herbal.');return p}
function holyJudgment(p,t){const r=talRank(p,'holyjudgment');if(!r||p.judgmentUsed||!rank(p,'spiral')||!rank(p,'expiation')||!alive(t)||t.expiated||p.used?.expiation)return false;p.used??={};p.used.expiation=true;p.judgmentUsed=true;t.expiated=true;const b=p.castBonus,k=p.casting;p.castBonus=0;p.casting='expiation';try{hurt(p,t,rank(p,'expiation')+4,0,true,true);log(p.name+' · Purificación: Expiación gratuita.');if(r>=2&&rank(p,'calm')&&!p.used.calm&&alive(t)){radiantAct(p,'calm',t,t.x,t.y);log(p.name+' · Purificación: Calma gratuita.')}}finally{p.castBonus=b;p.casting=k}return true}
function nearestEnemy(p,exclude){return state.enemies.filter(e=>e!==exclude&&alive(e)&&distance(p,e)<=masteryRange(p)).sort((a,b)=>distance(p,a)-distance(p,b)||a.id.localeCompare(b.id))[0]}
function criticalPain(p,t){let n=talRank(p,'critical');if(!n)return;addPain(p,t,3);if(n===2){let e=nearestEnemy(p,t);if(e)addPain(p,e,3)}}
function contrition(p,t,healing,n){const r=talRank(p,'contrition');if(!r)return;if(healing){const e=nearestEnemy(p);if(e){let v=presenceHit(p,e,r+1+rawFlesh(p));log(p.name+' · Contrición: '+v+' daño sagrado a '+e.name+'.')}}else{const a=state.party.filter(a=>alive(a)&&distance(p,a)<=masteryRange(p)&&a.hp<getStats(a).hp).sort((a,b)=>(getStats(b).hp-b.hp)-(getStats(a).hp-a.hp)||a.id.localeCompare(b.id))[0];if(a){let h=restore(a,r+1);log(p.name+' · Contrición: +'+h+' PS a '+a.name+'.')}}}
function boilingBlood(p){let n=talRank(p,'boil');if(!n||!p.castMagic||(n===1&&!p.castOver))return;let radius=Math.max(1,getStats(p).move-1);for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)<=radius)){let v=presenceHit(p,e,(n===2?p.level:1)+rawFlesh(p));log(p.name+' · Hervir sangre: '+v+' daño a '+e.name+'.')}}
function chooseEnemyTarget(e,targets){const r=enemyRange(e);const cells=e.root?[]:reachable(e,enemyMove(e));const reach=t=>distance(e,t)<=r||cells.some(a=>distance(a,t)<=r);const available=targets.filter(reach);const forced=targets.find(t=>t.id===e.earthTaunt);if(forced){const bear=available.find(t=>t.element==='earth'&&t.owner===forced.id);if(bear)return bear;if(reach(forced))return forced;}const bear=available.find(t=>t.element==='earth'&&t.manual);if(bear)return bear;return available.find(t=>!t.subtle)||available[0]||targets.find(t=>!t.subtle)||targets[0]}
function effectBadges(p){return `${markCount(p)?` <span class="badge chaos-mark" title="Marca de Disformidad: sin efecto adicional por ahora; se disipa con Purga o al terminar el encuentro">Disformidad ×${markCount(p)}</span>`:''}`+`${p.wolf?' <span class="badge">Licantropía</span>':''}${p.seed?' <span class="badge">Semilla vital</span>':''}${Object.keys(p.thorns||{}).length?' <span class="badge">Espinas</span>':''}${p.subtle?' <span class="badge">Sutileza</span>':''}${p.renew?.length?` <span class="badge">Renovar ×${p.renew.length}</span>`:''}${p.rejuv?.length?` <span class="badge">Rejuvenecimiento +${p.rejuv.length}</span>`:''}`}
function clawCount(t){return Object.values(t.claws||{}).reduce((sum,c)=>sum+c.count,0)}
function addClaw(p,t){const r=talRank(p,'claw');if(!r||!alive(t))return;t.claws??={};const c=t.claws[p.id]??={count:0,level:p.level||1};if(c.count>=r+1)return;c.count++;c.level=p.level||1;log(p.name+' · Arañazo: '+t.name+' acumula '+c.count+'/'+(r+1)+' cargas.');}
function greatClawCount(t){return Object.values(t.greatClaws||{}).reduce((sum,c)=>sum+c.count,0)}
function addGreatClaw(p,t){if(!talRank(p,'greatclaw')||!alive(t))return;t.greatClaws??={};const c=t.greatClaws[p.id]??={count:0,level:p.level||1};c.count++;c.level=p.level||1;log(p.name+' · Gran zarpa: '+t.name+' acumula '+c.count+' Zarpazo.');}
function clawEnd(t){if(t.inhibit44>0)t.inhibit44--;burn44(t);tick40(t);delete t.disarmed26;if(t.baChallenge&&--t.baChallenge.turns<=0)delete t.baChallenge;rendTick(t);delete t.baKicked;delete t.baWeak;delete t.surfSlow;delete t.spFearMove;radEnd(t);conjurerBurnEnd(t);t.earthTaunt=null;if(t.sealed)t.sealed--;const great=t.greatClaws||{};t.greatClaws={};const charges=t.claws||{};t.claws={};if(!alive(t))return;for(const c of Object.values(charges)){if(!alive(t))break;const v=damage(t,c.count*c.level);log(t.name+' · Arañazo ×'+c.count+': recibe '+v+' daño al final de su turno.');}for(const c of Object.values(great)){if(!alive(t))break;const v=damage(t,2*c.count*c.level);log(t.name+' · Zarpazo ×'+c.count+': recibe '+v+' daño al final de su turno.');}}
function burnText(p,units=1){let m=talRank(p,'masochism'),pain=p.burnPain||0,casts=p.burnCasts||0,dmg=0,heal=0;for(let i=0;i<units;i++){let n=(p.level||1)*(1+pain);casts++;if(m&&casts<=m){heal+=n;pain+=3;}else if(m===2){return (heal?'Masoquismo: cura '+heal+' PS; después, ':'Masoquismo II: ')+'muerte instantánea';}else{dmg+=n;pain++;}}return [heal?'Masoquismo: cura '+heal+' PS (hasta el máximo)':'',dmg?dmg+' PS de quemadura'+(p.hp<=dmg?' · Puede ser mortal':''):'','+'+(pain-(p.burnPain||0))+' sufrimiento'].filter(Boolean).join(' · ')}

// 0.8 · Zahoríes: especializaciones, creaciones y familiares controlables.
const CJ_SPEC={fire:{name:'Fuego',skill:'fireball',familiar:'León de fuego',icon:'🦁',hp:1,dmg:1,move:2,range:2},water:{name:'Agua',skill:'waterlash',familiar:'Hidra de agua',icon:'🐉',hp:1,dmg:1,move:2,range:1},air:{name:'Aire',skill:'vortex',familiar:'Halcón de aire',icon:'🦅',hp:1,dmg:1,move:3,range:1},earth:{name:'Tierra',skill:'stonehit',familiar:'Oso de tierra',icon:'🐻',hp:3,dmg:1,move:1,range:1},normality:{name:'Normalidad',skill:'purge',familiar:'Zorro blanco',icon:'🦊',hp:1,dmg:1,move:2,range:1},distortion:{name:'Disformidad',skill:'curse',familiar:'Aberración de Disformidad',icon:'🕷',hp:1,dmg:1,move:2,range:1}};
const CJ_FAMILIAR_PASSIVE={fire:'Ataques de fuego a 2 casillas: quemadura de 1 daño al final del turno enemigo, independiente de Inmolación.',water:'Al atacar y hacer daño, golpea también a otro enemigo adyacente a la hidra por 1 daño.',air:'Vuelo: puede atravesar obstáculos y criaturas al moverse; debe aterrizar en una casilla libre.',earth:'1 de armadura; los enemigos lo priorizan si pueden alcanzarlo.',normality:'Al acertar, disipa mejoras mágicas del enemigo y bloquea sus efectos mágicos especiales del próximo turno.',distortion:'Al acertar, reduce en 1 el daño de su próximo ataque (no se acumula consigo misma ni con una maldición superior).'};
const CJ_COMMON=['conjbread','conjwater','conjpotion','conjwill','conjknives','summon'];
const CJ_LEGACY=['bomb','beetle','normal','tempest','deform'];
const specs=p=>Object.keys(CJ_SPEC).filter(k=>hasTalent(p,k));
const freeElement=(p,k)=>specs(p).some(s=>CJ_SPEC[s].skill===k);
const specLimit=p=>p.level>=7?3:p.level>=4?2:1;
const needsTempest=p=>p.cls==='conjurador'&&p.level>=10&&!hasTalent(p,'tempestSpec');
function validSpecs(p){return specs(p).length<=specLimit(p)&&(!hasTalent(p,'tempestSpec')||p.level>=10)}
for(const [k,v] of Object.entries(CJ_SPEC))TAL[k]=['Especialización en '+v.name,'Desbloquea '+({fire:'Bola de fuego',water:'Latigazo acuático',air:'Ciclón',earth:'Golpe terrenal',normality:'Purga',distortion:'Maldición'}[k])+' I gratis; puedes mejorarla con Sabiduría.'];
TAL.tempestSpec=['Especialización en la Tempestad','Obligatoria en nivel 10. Su técnica se diseñará posteriormente.'];
const prevTalentOptionsCJ=talentOptions;talentOptions=function(p){if(p.cls!=='conjurador')return prevTalentOptionsCJ(p);if(p.level===1&&!p.id)return Object.keys(CJ_SPEC);if(needsTempest(p))return ['tempestSpec'];return Object.keys(CJ_SPEC)};
const prevCanTalentCJ=canTalent;canTalent=function(p,k){if(p.cls!=='conjurador')return prevCanTalentCJ(p,k);if(needsTempest(p))return k==='tempestSpec';if(k==='tempestSpec')return false;if(CJ_SPEC[k])return !hasTalent(p,k)&&specs(p).length<specLimit(p);return prevCanTalentCJ(p,k)};
const prevInitialCJ=initialTalent;initialTalent=function(p){return p.cls==='conjurador'?p.talents?.length===1&&specs(p).length===1:prevInitialCJ(p)};
const prevTalentUICJ=talentUI;talentUI=function(p,id,creation){let h=prevTalentUICJ(p,id,creation);if(p.cls==='conjurador')h=h.replace('<h3>Talentos</h3>',`<h3>Talentos y especializaciones</h3><span class="badge">${specs(p).length}/${specLimit(p)} elementos</span>`).replace('</small>',' · Nuevas plazas en niveles 4 y 7; Tempestad obligatoria en 10.</small>');return h};
Object.assign(S,{immolate:['Inmolación','enemy',2,1,'2 daño inmediato y 2 al final del turno del objetivo.'],waterlash:['Latigazo acuático','enemy',1,1,'3 daño cuerpo a cuerpo; desplaza al objetivo una casilla si hay espacio.'],vortex:['Ciclón','self',0,1,'1 daño a enemigos alrededor (movimiento +2).'],stonehit:['Golpe pétreo','enemy',1,1,'2 daño y provoca al enemigo para su siguiente turno.'],purge:['Purga','any',2,1,'Disipa efectos mágicos; en enemigos suprime los efectos mágicos especiales de su siguiente ataque.'],curse:['Maldición','enemy',2,1,'Reduce el daño del próximo ataque del enemigo en 2.'],conjbread:['Conjurar pan','self',0,1,'Crea pan temporal.'],conjwater:['Conjurar agua','self',0,1,'Crea agua temporal.'],conjpotion:['Conjurar poción de sanación','self',0,2,'Crea una poción temporal.'],conjwill:['Conjurar calmante','self',0,1,'Crea un calmante temporal.'],conjknives:['Conjurar cuchillos arrojadizos','self',0,1,'Crea cuchillos temporales.'],summon:['Conjurar familiar','empty',2,2,'Invoca un familiar de una especialización aprendida.'],famMove:['Mover familiar','empty',0,0,'Movimiento independiente.'],famHit:['Atacar con familiar','enemy',0,0,'Ataca y termina el turno del familiar.'],throwConj:['Arrojar cuchillo','enemy',2,0,'Consume un cuchillo temporal y una acción.']});
for(const [k,v] of Object.entries(CJ_SPEC)){S['familiar_'+k]=['Invocar '+v.familiar,'empty',2,2,CJ_FAMILIAR_PASSIVE[k]+' Base: '+v.hp+' PS, '+v.dmg+' daño. Sin FV suficiente puede aparecer un demonio hostil. Puede moverse y después atacar una vez.'];RANGE_RULES['familiar_'+k]={move:1,bonus:1,perRank:1}}
for(const k of ['immolate','purge','curse','summon','throwConj'])RANGE_RULES[k]={move:1,bonus:1,perRank:1};
for(const k of ['waterlash','stonehit'])RANGE_RULES[k]={fixed:1};
const CJ_ITEMS={conjbread:{name:'Pan conjurado',kind:'hp',value:3},conjwater:{name:'Agua conjurada',kind:'fv',value:1},conjpotion:{name:'Poción conjurada',kind:'hp',value:5},conjwill:{name:'Calmante conjurado',kind:'fv',value:2},conjknives:{name:'Cuchillo conjurado',kind:'attack',value:2}};
const prevDescCJ=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(k==='immolate')return `2 daño inmediato (+Astucia y mejora), ${n+1} daño al final del turno enemigo. No acumula la quemadura de un mismo zahorí.`;if(k==='waterlash')return '3 daño base (+Astucia y mejora); empuja una casilla si está libre.';if(k==='vortex')return `1 daño base (+Astucia y mejora) a enemigos en ${getStats(p).move+2+n-1} casillas. No genera críticos.`;if(k==='stonehit')return '2 daño base (+Astucia y mejora) y provoca al objetivo hasta finalizar su próximo turno.';if(k==='purge')return 'Elimina efectos negativos temporales de aliados. En enemigos elimina mejoras mágicas y bloquea los efectos mágicos especiales de su próximo turno.';if(k==='curse')return `Reduce ${n+1} daño del próximo ataque del objetivo.`;if(CJ_ITEMS[k])return `Crea 1 ${CJ_ITEMS[k].name.toLowerCase()} de ${CJ_ITEMS[k].kind==='fv'?'recuperación igual al descanso base del destinatario +'+(CJ_ITEMS[k].value+n):'potencia '+(CJ_ITEMS[k].value+n-1)}. Una vez por combate; desaparece al comenzar otro encuentro. ${['conjpotion','conjwill'].includes(k)?'Usarlo no consume acción.':'Usarlo consume una acción.'}`;if(k==='summon')return `Invoca un familiar según una especialización aprendida. Nivel ${n}: +${n-1+conjMastery(p)} PS y daño respecto a base (incluye Maestría). Uno activo; movimiento y ataque propios. ${specs(p).map(e=>CJ_SPEC[e].familiar+': '+CJ_FAMILIAR_PASSIVE[e]).join(' ')}`;return prevDescCJ(p,k,n)};
const prevWisdomUICJ=wisdomUI;wisdomUI=function(p,id,creation){if(p.cls!=='conjurador')return prevWisdomUICJ(p,id,creation);if(creation&&!specs(p).length)return '<div class="campsection"><h3>Sabiduría · Habilidades</h3><small>Elige primero tu especialización para desbloquear su técnica gratuita.</small></div>';return prevWisdomUICJ(p,id,creation).replace('Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.','La técnica de cada especialización se aprende gratis. Mejorarla cuesta Sabiduría. Aprende al menos una habilidad de Sabiduría (común o elemental).').replace(/· Sobre ti mismo/g,' · Personal')};
const familiarOf=p=>stormSelectedPet(p);
const prevCanUseCJ=canUseSkill;canUseSkill=function(p,k){if(k==='famMove'||k==='famHit'){let f=familiarOf(p);return !!f&&!f.acted&&(k==='famHit'||!f.moved)}if(k==='throwConj')return (state.conjured?.conjknives||[]).length>0&&!p.tiger&&!p.bear;if(CJ_ITEMS[k]&&p.conjuredUsed?.[k])return false;if(k.startsWith('familiar_')&&familiarOf(p))return false;return prevCanUseCJ(p,k)};
const prevValidCJ=valid;valid=function(p,k,x,y){if(k==='famMove'||k==='famHit'){if(!p||!alive(p)||state.phase!=='battle'||!canUseSkill(p,k))return false;let f=familiarOf(p),t=at(x,y);return k==='famMove'?(f.element==='air'?free(x,y)&&distance(f,{x,y})<=f.move:reachable(f,f.move).some(c=>c.x===x&&c.y===y)):!!t&&t.id.startsWith('e')&&distance(f,t)<=f.range}return prevValidCJ(p,k,x,y)};
const prevSkillDefCJ=skillDef;skillDef=function(p,k){let s=prevSkillDefCJ(p,k);if(!s)return s;if(k==='famMove'||k==='famHit'){let f=familiarOf(p);return [s[0],s[1],f?(k==='famMove'?f.move:f.range):0,0,s[4]]}return p.cls==='conjurador'&&[...CJ_COMMON,...specs(p).map(k=>CJ_SPEC[k].skill)].includes(k)?[s[0],s[1],s[2],s[3],skillDescription(p,k)]:s};
function familiarOnHit(f,t){
 if(f.element==='water'){const other=state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,f)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id))[0];if(other){const d=damage(other,1);log(f.name+' · segunda cabeza: '+d+' daño a '+other.name+'.')}}
 if(!alive(t))return;
 if(f.element==='fire'){t.phoenixBurn??={};t.phoenixBurn[f.id]=1;log(t.name+' recibe una quemadura del León de fuego.');}
 if(f.element==='normality')conjPurge(t);
 if(f.element==='distortion'){t.corrupt=Math.max(t.corrupt||0,1);t.cjCurse=true;log(t.name+' · Disformidad: −1 daño como mínimo en su próximo ataque.');}
}
function conjurerBurnEnd(t){const burns=Object.values(t.immolation||{}).concat(Object.values(t.phoenixBurn||{}));t.immolation={};t.phoenixBurn={};for(const n of burns){if(!alive(t))break;let v=damage(t,n);log(t.name+' sufre '+v+' daño de quemadura al finalizar su turno.')}}
function conjPurge(t){if(t.id.startsWith('p')){t.distortionMarks=0;t.root=0;t.stun=0;t.slow=0;t.airDaze=0;t.airWeak=0;t.corrupt=0;t.cjCurse=false;t.immolation={};t.phoenixBurn={};t.incineration={};t.ignition={};t.arrivalBurn={};t.claws={};t.greatClaws={};t.calm={};t.fury=false;}else{t.shield=0;t.boost=0;t.empower=0;t.physBoost=0;t.earthFort=0;t.earthGuard=0;t.sealed=1;}log(t.name+' · Purga: efectos mágicos disipados.')}
const prevAdvancedCJ=advancedAct;advancedAct=function(p,k,t,x,y,st){const n=rank(p,k)||1;if(k==='immolate'){let v=hurt(p,t,2);if(v>0&&alive(t)){t.immolation??={};t.immolation[p.id]=n+1;log(t.name+' queda inmolado.')}return}if(k==='waterlash'){let v=hurt(p,t,3);let xx=t.x+Math.sign(t.x-p.x),yy=t.y+Math.sign(t.y-p.y);if(v>0&&alive(t)&&free(xx,yy)){enemyTravel(t,{x:xx,y:yy});log(t.name+' es empujado por Latigazo acuático.')}return}if(k==='vortex'){for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)<=st.move+2+n-1)){let v=presenceHit(p,e,n+area58(p)+(p.castBonus||0));log(p.name+' · Ciclón: '+v+' daño a '+e.name)}return}if(k==='stonehit'){let v=hurt(p,t,2);if(v>0&&alive(t))t.earthTaunt=p.id;return}if(k==='purge'){conjPurge(t);return}if(k==='curse'){t.corrupt=Math.max(t.corrupt||0,n+1);t.cjCurse=true;log(p.name+' maldice a '+t.name+' (−'+(n+1)+' daño).');return}if(CJ_ITEMS[k]){t.conjured??={};(t.conjured[k]??=[]).push(CJ_ITEMS[k].value+n-1);p.conjuredUsed??={};p.conjuredUsed[k]=true;log(p.name+' entrega '+CJ_ITEMS[k].name+' a '+t.name+'.');return}if(k.startsWith('familiar_')){const element=k.slice(9),v=CJ_SPEC[element];state.fam=state.fam.filter(f=>f.owner!==p.id||f.herbal||f.hydraHead||f.spider||f.distExtra);state.fam.push({id:'f'+p.id,owner:p.id,name:v.familiar,element,icon:v.icon,x,y,hp:v.hp+n-1+conjMastery(p),max:v.hp+n-1+conjMastery(p),dmg:v.dmg+n-1+conjMastery(p),move:v.move,range:v.range,armor:element==='earth'?1:0,taunt:element==='earth'?1:0,manual:true,moved:false,acted:false});log(p.name+' invoca a '+v.familiar+'.');return}return prevAdvancedCJ(p,k,t,x,y,st)};
const prevBeginCJ=beginTurn;beginTurn=function(p){prevBeginCJ(p);if(!p)return;let f=familiarOf(p);if(f){f.moved=false;f.acted=false;if(f.element==='earth')f.taunt=1}};
const prevActCJ=act;act=function(x,y){const p=current(),k=selected;if(!['famMove','famHit','throwConj'].includes(k))return prevActCJ(x,y);if(!valid(p,k,x,y))return;let t=at(x,y);if(k==='throwConj'){const n=state.conjured.conjknives.shift();p.actions--;let v=damage(t,n);log(p.name+' arroja un cuchillo: '+v+' daño a '+t.name+'.')}else{const f=familiarOf(p);if(k==='famMove'){f.x=x;f.y=y;f.moved=true;log(f.name+' se mueve.')}else{const v=damage(t,f.dmg);f.acted=true;if(v>0)familiarOnHit(f,t);log(f.name+' ataca a '+t.name+' por '+v+'.')}}selected='move';check();save();render()};
const prevRenderCJ=render;render=function(){prevRenderCJ();if(mode!=='battle')return;const p=current(),f=familiarOf(p),right=$('.right');if(f){const b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Familiar · ${f.icon} ${f.name}</div><small>${f.hp}/${f.max} PS · ${f.move} movimiento · ${f.dmg} daño · alcance ${f.range}${f.armor?' · armadura '+f.armor:''}</small><small>${CJ_FAMILIAR_PASSIVE[f.element]||''}</small><button class="skill" id="famMoveBtn" ${canUseSkill(p,'famMove')?'':'disabled'}>Mover familiar</button><button class="skill" id="famHitBtn" ${canUseSkill(p,'famHit')?'':'disabled'}>Atacar con familiar</button><small>${f.acted?'Ataque realizado: turno del familiar terminado.':f.moved?'Movimiento realizado; todavía puede atacar.':'Puede moverse y después atacar.'}</small>`;right.insertBefore(b,right.lastElementChild);$('#famMoveBtn').onclick=()=>{selected='famMove';render()};$('#famHitBtn').onclick=()=>{selected='famHit';render()};if(['famMove','famHit'].includes(selected))$('#app .status small').textContent=skillDef(p,selected)[0]+' · Elige una casilla resaltada.'}const entries=Object.entries(p.conjured||{}).filter(([k,a])=>k!=="conjknives"&&CJ_ITEMS[k]&&a.length);if(entries.length){let b=document.createElement('section');b.className='panel';b.innerHTML='<div class="eyebrow">Creaciones temporales · mochila personal</div>'+entries.map(([k,a])=>`<div class="itemrow"><span>${CJ_ITEMS[k].name} ×${a.length} · ${CJ_ITEMS[k].kind==='fv'?restValue(p)+a[0]+1+' FV':a[0]}</span><button data-conjuse="${k}" ${itemAllowed(p,k,true)?'':'disabled'}>Usar</button></div>`).join('');right.insertBefore(b,right.lastElementChild);b.querySelectorAll('[data-conjuse]').forEach(e=>e.onclick=()=>useConjItem(e.dataset.conjuse))}};
const prevInitFamiliar81=initState;initState=function(x){x=prevInitFamiliar81(x);if(x)for(const f of x.fam||[]){const d=CJ_SPEC[f.element];if(f.manual&&d){f.name=d.familiar;f.icon=d.icon;}}return x};

// 0.9.1 · Fuego. Las quemaduras se guardan por fuente e invocador.
const FIRE_SKILLS=['immolate','incinerate','combustion','arrival'];
const FIRE_TAL={emberArrival:['Ascua','Golpe de arraibo acertado aplica una quemadura independiente de 1 daño al final del turno del enemigo.'],quickFire:['Magia rápida','La primera vez por turno que usas Golpe de arraibo no consume acción.','Además no consume FV.'],flameMantle:['Manto de llamas','Cuando Inmolación inflige daño periódico, hace 1 daño a enemigos a una casilla del quemado.','También se activa con Incinerar; ambos efectos pueden activarse por separado.'],pyromaniac:['Pirómano','Inmolación inflige 1 daño periódico adicional.','Inmolación dura dos turnos enemigos.'],ignitionFire:['Ignición','Los críticos de hechizos de Fuego aplican una quemadura independiente de daño igual a tu nivel.','La quemadura inflige 2 daño adicional.'],pyroclast:['Piroclasta','Bola de fuego hace +2 daño contra enemigos con quemaduras activas.','El daño adicional pasa a ser tu nivel +2.'],deflagration:['Deflagración','Combustión inflige daño igual a tu nivel a los demás enemigos a una casilla del objetivo.','El radio aumenta a dos casillas.']};
for(const [k,v] of Object.entries(FIRE_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]]}
function fireRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'fire')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
function quickFree(p,k){if(isShot(k)&&loadedShot(p,k))return true;if(comboFree(p,k))return true;if(freePath(p,k))return true;if(k==='bloodPrice')return true;return k==='arrival'&&fireRank(p,'quickFire')>0&&!p.talTurn?.quickFire}
const fireOptions=talentOptions;talentOptions=function(p){let a=fireOptions(p);return p.cls==='conjurador'&&hasTalent(p,'fire')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(FIRE_TAL).flatMap(k=>FIRE_TAL[k][2]?[k,k+'2']:[k])):a};
const fireTalentCheck=canTalent;canTalent=function(p,k){let base=k.replace(/2$/,'');if(Object.hasOwn(FIRE_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'fire')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base));return fireTalentCheck(p,k)};
Object.assign(S,{fireball:['Bola de fuego','enemy',4,1,'3 daño directo.'],incinerate:['Incinerar','enemy',2,1,'3 daño periódico durante dos turnos.'],combustion:['Combustión','enemy',2,1,'Consume todas las quemaduras. Una vez por combate.'],arrival:['Golpe de arraibo','enemy',2,1,'2 daño directo.']});
for(const k of ['fireball',...FIRE_SKILLS])RANGE_RULES[k]={move:1,bonus:k==='fireball'?3:1,perRank:1};
const fireDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){switch(k){case'immolate':return `${n+1} daño inmediato (+Astucia) y ${n+1+(fireRank(p,'pyromaniac')?1:0)} daño periódico durante ${fireRank(p,'pyromaniac')===2?2:1} turno(s) enemigo(s). Renueva la quemadura propia.`;case'fireball':return `${n+2} daño directo (+Astucia).${fireRank(p,'pyroclast')?' Contra enemigos quemados: +'+(fireRank(p,'pyroclast')===2?(p.level||1)+2:2)+' daño.':''}`;case'incinerate':return `${n+2} daño al final de cada uno de los dos próximos turnos del enemigo. Sin daño directo. Quemadura independiente.`;case'combustion':return `Detona todas las quemaduras activas del enemigo: daño pendiente + ${ (p.level||1)+n-1} (+Astucia). Una vez por combate.${fireRank(p,'deflagration')?' Deflagración: daño de nivel a enemigos cercanos.':''}`;case'arrival':return `${n+1} daño directo (+Astucia).${fireRank(p,'emberArrival')?' Ascua: 1 daño de quemadura independiente al final del turno enemigo.':''}${fireRank(p,'quickFire')?' Primera vez por turno: sin acción'+(fireRank(p,'quickFire')===2?' ni FV':'')+'.':''}`;default:return fireDesc(p,k,n)}};
const fireDef=skillDef;skillDef=function(p,k){let s=fireDef(p,k);if(p.cls==='conjurador'&&FIRE_SKILLS.includes(k))return [s[0],s[1],s[2],quickFree(p,k)&&fireRank(p,'quickFire')===2?0:s[3],skillDescription(p,k)];return s};
const FIRE_BURNS=['immolation','incineration','phoenixBurn','ignition','arrivalBurn'];
function burnData(b){return typeof b==='number'?{damage:b,turns:1}:b}
function pendingBurn(t){return FIRE_BURNS.reduce((sum,key)=>sum+Object.values(t[key]||{}).reduce((a,b)=>{let v=burnData(b);return a+(v?.damage||0)*(v?.turns||0)},0),0)}
function putFireBurn(t,key,id,damage,turns){t[key]??={};t[key][id]={damage,turns}}
function fireCritical(p,t){let r=fireRank(p,'ignitionFire');if(r&&alive(t)&&['immolate','fireball','combustion','arrival'].includes(p.casting)){putFireBurn(t,'ignition',p.id,(p.level||1)+(r===2?2:0),1);log(t.name+' · Ignición: quemadura crítica.')}}
const fireUse=canUseSkill;canUseSkill=function(p,k){if(k==='combustion'&&p.combustionUsed)return false;return fireUse(p,k)};
const fireValid=valid;valid=function(p,k,x,y){if(!fireValid(p,k,x,y))return false;return k!=='combustion'||pendingBurn(at(x,y))>0};
function fireSplash(t,n,r,label){for(const e of state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,t)<=r)){let v=damage(e,n);log(e.name+' · '+label+': '+v+' daño.')}}
// Las quemaduras se procesan al final del turno del enemigo, una vez por fuente.
conjurerBurnEnd=function(t){for(const key of FIRE_BURNS){let entries=Object.entries(t[key]||{});for(const [id,b] of entries){if(!alive(t))break;let v=burnData(b);if(!v||v.turns<=0)continue;let d=damage(t,v.damage);if(v.turns>1)t[key][id]={damage:v.damage,turns:v.turns-1};else delete t[key][id];log(t.name+' · '+({immolation:'Inmolación',incineration:'Incinerar',phoenixBurn:'León de fuego',ignition:'Ignición',arrivalBurn:'Ascua'}[key])+': '+d+' daño al final de su turno.');let p=state.party.find(p=>p.id===id),r=fireRank(p,'flameMantle');if(d>0&&r&&(key==='immolation'||(key==='incineration'&&r===2)))fireSplash(t,1,1,'Manto de llamas');}}};
const fireAct=advancedAct;advancedAct=function(p,k,t,x,y,st){const n=rank(p,k)||1;if(k==='immolate'){let d=hurt(p,t,2);if(d>0&&alive(t)){let r=fireRank(p,'pyromaniac');putFireBurn(t,'immolation',p.id,n+1+(r?1:0),r===2?2:1);log(t.name+' queda inmolado.')}return}if(k==='fireball'){let r=fireRank(p,'pyroclast');hurt(p,t,3+(r&&pendingBurn(t)?(r===2?p.level+2:2):0));return}if(k==='arrival'){let d=hurt(p,t,2);if(d>0&&alive(t)&&fireRank(p,'emberArrival')){putFireBurn(t,'arrivalBurn',p.id,1,1);log(t.name+' · Ascua: quemadura de 1 daño.')}return}if(k==='incinerate'){putFireBurn(t,'incineration',p.id,n+2+weaponPower(p),2);log(t.name+' · Incinerar: '+(n+2)+' daño durante dos turnos.');return}if(k==='combustion'){let d=pendingBurn(t);if(!d||p.combustionUsed)return;p.combustionUsed=true;for(const b of FIRE_BURNS)t[b]={};hurt(p,t,d+p.level);let r=fireRank(p,'deflagration');if(r)fireSplash(t,p.level,r,'Deflagración');return}return fireAct(p,k,t,x,y,st)};
// Mostrar quemaduras y daño pendiente en el tablero.
const fireRender=render;render=function(){fireRender();if(mode!=='battle')return;for(const t of state.enemies.filter(alive)){let n=pendingBurn(t);if(!n)continue;let b=document.querySelector(`[data-x="${t.x}"][data-y="${t.y}"]`);if(b){b.title+=' · Quemaduras: '+n+' daño pendiente';let tok=b.querySelector('.token');if(tok){let chip=document.createElement('em');chip.className='effect-chip';chip.textContent='🔥'+n;tok.appendChild(chip)}}}let p=current();if(quickFree(p,'arrival')&&rank(p,'arrival')){let b=document.querySelector('[data-skill="arrival"] strong');if(b)b.textContent+=' · 0 acciones'+(fireRank(p,'quickFire')===2?' · 0 FV':'')}};

// 0.9.1 · Aire. Se conserva «vortex» como ID histórico de Ciclón.
const AIR_SKILLS=['windcut','airzone','airblast'];
const AIR_TAL={turbulence:['Turbulencia','Ciclón: +1 daño si alcanza al menos 3 enemigos.','Solo necesita 2 enemigos.'],windblade:['Viento cortante','Corte de viento alcanza hasta 3 objetivos secundarios.','Los secundarios reciben +1 daño.'],stormeye:['Ojo de la tormenta','Vórtice: daño adicional igual a tu nivel en la casilla central al inicio del turno enemigo.','También al final del turno enemigo.'],windpersist:['Corriente persistente','Vórtice: +2 casillas de mantenimiento.','La primera creación de Vórtice del combate no cuesta FV.'],disorient:['Desorientación','Explosión de aire reduce movimiento y alcance en 2 en lugar de 1.','También reduce en 1 el daño de los ataques del enemigo.'],tailwind:['Corriente favorable','Primera habilidad de Aire del turno que alcanza a 2 o más enemigos: +1 al próximo movimiento.','La bonificación pasa a +2.'],whirlwind:['Remolino','Ciclón activa daño de Vórtice en enemigos dentro de tu Vórtice, una vez por enemigo y turno.'],hawkDive:['Picado','Si el Halcón se mueve al menos 2 casillas antes de atacar, añade tu nivel al daño principal.','Añade 1 daño a todos los enemigos adyacentes al objetivo, además de su corte habitual.'],repeatWind:['Corriente repetida','Una vez por combate, tu primer Corte de viento lanza una segunda copia gratuita. Elige un objetivo al alcance, incluido el primero si sigue vivo.']};
for(const [k,v] of Object.entries(AIR_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]]}
function airRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'air')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const airOptions=talentOptions;talentOptions=function(p){let a=airOptions(p);return p.cls==='conjurador'&&hasTalent(p,'air')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(AIR_TAL).flatMap(k=>AIR_TAL[k][2]?[k,k+'2']:[k])):a};
const airTalentCheck=canTalent;canTalent=function(p,k){let base=k.replace(/2$/,'');if(Object.hasOwn(AIR_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'air')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base));return airTalentCheck(p,k)};
Object.assign(S,{windcut:['Corte de viento','enemy',4,1,'2 daño a un objetivo y hasta 2 vecinos.'],airzone:['Vórtice','area',2,2,'Zona de 3 × 3, daño al inicio y final del turno enemigo.'],airblast:['Explosión de aire','self',0,2,'2 daño en área y Atontamiento. Una vez por turno.'],windcopy:['Corte de viento · copia','enemy',4,0,'Elige el objetivo de la copia gratuita.']});
S.vortex[4]='2 daño a enemigos alrededor (movimiento +2).';CJ_FAMILIAR_PASSIVE.air='Vuelo: atraviesa obstáculos y criaturas; ataque principal y hasta 2 enemigos vecinos del objetivo por 1 daño cada uno.';S.familiar_air[4]=CJ_FAMILIAR_PASSIVE.air;
RANGE_RULES.windcut={move:1,bonus:3,perRank:1};RANGE_RULES.airzone={move:1,bonus:1,perRank:1};RANGE_RULES.airblast={fixed:0};
const airZone=p=>state?.airZones?.find(z=>z.owner===p.id);
function airLimit(p,n=rank(p,'airzone')||1){return getStats(p).move+2+n-1+(airRank(p,'windpersist')?2:0)}
function airZoneBase(n){return 1+Math.floor((n-1)/2)}
function airDesc(p,k,n=rank(p,k)||1){switch(k){case'vortex':return `${n+1} daño base (+Astucia) en radio ${getStats(p).move+n+1}. Turbulencia y Remolino pueden potenciarlo.`;case'windcut':return `${n+1} daño base (+Astucia) al objetivo y hasta ${airRank(p,'windblade')?3:2} vecinos adyacentes. ${airRank(p,'repeatWind')?'Corriente repetida: primera vez del combate, copia gratuita.':''}`;case'airzone':return `Zona 3 × 3: ${airZoneBase(n)} daño al inicio y final del turno enemigo. Vínculo ${airLimit(p,n)} casillas desde el centro; desaparece definitivamente si lo rompes. Una activa.`;case'airblast':return `${n+1} daño base (+Astucia) en radio ${getStats(p).move+n+2}, Atontamiento: −${airRank(p,'disorient')?2:1} movimiento y alcance${airRank(p,'disorient')===2?', −1 daño':''}. Una vez por turno.`;}}
const airOldDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){return p.cls==='conjurador'&&['vortex',...AIR_SKILLS].includes(k)?airDesc(p,k,n):airOldDesc(p,k,n)};
const airOldDef=skillDef;skillDef=function(p,k){if(k==='windcopy')return [S[k][0],'enemy',abilityRange(p,'windcut'),0,S[k][4]];let s=airOldDef(p,k);if(k==='move'&&p.airMoveBonus)return [s[0],s[1],s[2]+p.airMoveBonus,s[3],`Avanza hasta ${s[2]+p.airMoveBonus} casillas (Corriente favorable).`];if(p.cls==='conjurador'&&['vortex',...AIR_SKILLS].includes(k))return [s[0],s[1],s[2],k==='airzone'&&airRank(p,'windpersist')===2&&!p.airZoneFreeUsed?0:s[3],airDesc(p,k)];return s};
const airOldUse=canUseSkill;canUseSkill=function(p,k){if(k==='windcopy')return !!p.windPending;if(p.windPending)return false;if(k==='airblast'&&p.used?.airblast)return false;if(k==='airzone'&&airZone(p))return false;return airOldUse(p,k)};
const airOldValid=valid;valid=function(p,k,x,y){if(k==='windcopy')return state.phase==='battle'&&alive(p)&&p.windPending&&at(x,y)?.id.startsWith('e')&&distance(p,{x,y})<=abilityRange(p,'windcut');if(k==='move'&&p.airMoveBonus)return state.phase==='battle'&&alive(p)&&p.actions>0&&!p.root&&canUseSkill(p,k)&&reachable(p,skillDef(p,'move')[2]).some(a=>a.x===x&&a.y===y);return airOldValid(p,k,x,y)};
function airTargets(t,count){return state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,t)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id)).slice(0,count)}
function airDamage(p,t,n,label){let d=damage(t,Math.max(0,n+battlePresence(p)+takeCry(p)-distDamageCut(p)));log(p.name+' · '+label+': '+d+' daño a '+t.name+'.');return d}
function tailwindProc(p,targets){let r=airRank(p,'tailwind');if(r&&targets.length>=2&&!p.talTurn.tailwind){p.talTurn.tailwind=true;p.airMoveBonus=r;log(p.name+' · Corriente favorable: +'+r+' al próximo movimiento.')}}
function windCut(p,t,copy=false){const r=airRank(p,'windblade'),n=rank(p,'windcut')||1,targets=[t,...airTargets(t,r?3:2)],base=n+1+weaponPower(p)+area58(p)+(copy?0:p.castBonus||0);targets.forEach((e,i)=>airDamage(p,e,base+(i&&r===2?1:0),'Corte de viento'+(copy?' · copia':'')));tailwindProc(p,targets);if(!copy&&airRank(p,'repeatWind')&&!p.windRepeated){p.windRepeated=true;if(state.enemies.some(e=>alive(e)&&distance(e,p)<=abilityRange(p,'windcut')))p.windPending=true;}}
function enforceAirZones(game=state){if(game?.phase!=='battle')return;game.airZones=(game.airZones||[]).filter(z=>{let p=game.party.find(a=>a.id===z.owner);if(alive(p)&&distance(p,z)<=airLimit(p,z.rank))return true;game.log.unshift('El Vórtice de '+(p?.name||'su Zahorí')+' desaparece al romperse el vínculo.');return false});}
const airHerbal=enforceHerbalLinks;enforceHerbalLinks=function(game=state){airHerbal(game);enforceAirZones(game)};
function airZoneTick(z,e,when){const p=state.party.find(a=>a.id===z.owner);if(!alive(p)||!alive(e)||distance(e,z)>1)return;let r=airRank(p,'stormeye'),extra=distance(e,z)===0&&(when==='start'&&r||when==='end'&&r===2)?p.level:0;airDamage(p,e,airZoneBase(z.rank)+weaponPower(p)+extra,'Vórtice'+(when==='start'?' · inicio':when==='end'?' · final':' · Remolino'))}
function airEnemyTick(e,when){enforceAirZones();for(const z of state.airZones||[])airZoneTick(z,e,when)}
function enemyRange(e){return Math.max(1,(e.range||1)-(e.airDaze||0))}function enemyMove(e){if(e.kind63==='head'||e.plant61||e.stationary62)return 0;const n=Math.max(0,Math.max(1,(e.mobility50||2)+(e.speed62||0)+(e.rad61?.skills.includes('deer')?2:0)+(e.rad61?.form==='tiger'?3:e.rad61?.form==='wolf'?4:0)-(e.airDaze||0))-Number(!!e.spFearMove));return n&&e.heavy44?Math.max(1,n-e.heavy44.slow):n}function enemyAirWeak(e){return (e.airWeak||0)+(e.baWeak||0)}
const airClawEnd=clawEnd;clawEnd=function(t){airEnemyTick(t,'end');airClawEnd(t);t.airDaze=0;t.airWeak=0};
const airAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(p.cls!=='conjurador')return airAdvanced(p,k,t,x,y,st);let n=rank(p,k)||1;if(k==='windcut'){windCut(p,t);return}if(k==='airzone'){state.airZones??=[];state.airZones.push({owner:p.id,x,y,rank:n});p.airZoneFreeUsed=true;log(p.name+' crea un Vórtice.');return}if(k==='vortex'||k==='airblast'){let targets=state.enemies.filter(e=>alive(e)&&distance(p,e)<=st.move+n+(k==='vortex'?1:2));let r=airRank(p,'turbulence'),bonus=k==='vortex'&&r&&targets.length>=(r===2?2:3)?1:0;for(const e of targets){airDamage(p,e,n+1+weaponPower(p)+area58(p)+(p.castBonus||0)+bonus,k==='vortex'?'Ciclón':'Explosión de aire');if(!alive(e))continue;if(k==='airblast'){let r=airRank(p,'disorient');e.airDaze=Math.max(e.airDaze||0,r?2:1);e.airWeak=Math.max(e.airWeak||0,r===2?1:0)}else if(airRank(p,'whirlwind')&&airZone(p)&&distance(e,airZone(p))<=1){p.talTurn.whirlwind??={};if(!p.talTurn.whirlwind[e.id]){p.talTurn.whirlwind[e.id]=true;airZoneTick(airZone(p),e,'extra')}}}if(k==='airblast')p.used.airblast=true;tailwindProc(p,targets);return}return airAdvanced(p,k,t,x,y,st)};
const airBegin=beginTurn;beginTurn=function(p){airBegin(p);if(p){p.windPending=false;let f=familiarOf(p);if(f)f.airTravel=0}};
const airAct=act;act=function(x,y){let p=current(),k=selected;if(k==='windcopy'){if(!valid(p,k,x,y))return;p.windPending=false;windCut(p,at(x,y),true);selected='move';check();save();render();return}if(k==='famMove'&&valid(p,k,x,y)){const f=familiarOf(p);if(f.element==='air')f.airTravel=distance(f,{x,y});}if(k==='famHit'&&valid(p,k,x,y)){let f=familiarOf(p);if(f.element==='air'){let t=at(x,y),near=airTargets(t,2),r=airRank(p,'hawkDive'),dive=r&&(f.airTravel||0)>=2;airDamage(p,t,f.dmg+(dive?p.level:0),f.name);for(const e of near)if(alive(e))airDamage(p,e,1,f.name+' · Corte');if(dive&&r===2)for(const e of airTargets(t,99))airDamage(p,e,1,f.name+' · Picado');f.acted=true;selected='move';check();save();render();return}}return airAct(x,y)};
const airRender=render;render=function(){if(state?.phase==='battle'){const p=current();if(p?.windPending){if(state.enemies.some(e=>alive(e)&&distance(p,e)<=abilityRange(p,'windcut')))selected='windcopy';else{p.windPending=false;selected='move';save()}}}airRender();if(mode!=='battle')return;const p=current();for(const z of state.airZones||[]){for(let y=Math.max(0,z.y-1);y<=Math.min(9,z.y+1);y++)for(let x=Math.max(0,z.x-1);x<=Math.min(9,z.x+1);x++){const b=document.querySelector(`[data-x="${x}"][data-y="${y}"]`);if(b){b.style.outline='2px solid #85c9eb';b.style.outlineOffset='-3px';b.title+=' · Vórtice'+(x===z.x&&y===z.y?' (centro)':'')}}}for(const e of state.enemies.filter(alive)){if(e.airDaze){let b=document.querySelector(`[data-x="${e.x}"][data-y="${e.y}"]`);if(b)b.title+=' · Atontamiento: −'+e.airDaze+' movimiento y alcance'}}if(p.windPending){$('#app .status small').textContent='Corriente repetida: elige el objetivo de tu segundo Corte de viento gratuito.';$('#end').disabled=true;document.querySelectorAll('[data-skill],#famMoveBtn,#famHitBtn,[data-conjuse],[data-item]').forEach(b=>b.disabled=true)}if(airZone(p)){const z=airZone(p);const b=document.createElement('small');b.textContent=`Vórtice: distancia ${distance(p,z)}/${airLimit(p,z.rank)} · contorno azul`;$('.center .status').appendChild(b)}};
const airInit=initState;initState=function(x){x=airInit(x);if(x){x.airZones??=[];for(const p of x.party){p.airMoveBonus??=0;p.windPending??=false;p.windRepeated??=false;p.airZoneFreeUsed??=false}}return x};

// 0.9.1 · Agua: combate cuerpo a cuerpo e invocaciones estacionarias.
const WATER_SKILLS=['surf','geyser','tidal','hydraulic','hydrahead'];
const WATER_TAL={surfSlow:['Contracorriente','Los enemigos arrastrados por Surf pierden 1 casilla de movimiento en su próximo turno.'],surfWide:['Tsunami','Surf abarca también una casilla a cada lado.'],waterArm:['Brazo acuático','Una acción adicional por turno, exclusivamente para ataque básico cuerpo a cuerpo o Latigazo acuático.'],waterTentacle:['Tentáculo acuático','+1 alcance a ataques cuerpo a cuerpo dirigidos.','+2 alcance total.','+3 alcance total.'],waterFlow:['Corriente continua','Segundo ataque cuerpo a cuerpo al mismo enemigo en el turno: +nivel de daño.','También el tercero.'],waterEruption:['Erupción','Géiser inflige 2 daño a los enemigos adyacentes a la casilla central.','Daño secundario igual a nivel +2.'],waterWake:['Resaca','Maremoto marca enemigos; tu siguiente ataque cuerpo a cuerpo contra cada uno añade 1 daño.','Bonificación igual a nivel +1.'],waterCritical:['Presión crítica','Los críticos cuerpo a cuerpo ignoran armadura.','También añaden daño igual a tu nivel.'],waterFluency:['Fluidez','Primer Latigazo acuático de cada combate gratis en FV.','También el segundo.'],waterMulti:['Cabezas múltiples','La Hidra familiar golpea hasta 2 enemigos secundarios.','Si no hay secundarios, las dos cabezas adicionales dañan al objetivo principal.'],waterProlif:['Proliferación','Hasta 2 cabezas estacionarias simultáneas; comparten una acción.','Hasta 3 cabezas simultáneas.'],waterRegen:['Hidra regenerativa','Las cabezas estacionarias recuperan 1 PS al comenzar tu turno.','Recuperan 2 PS.'],waterExtremity:['Extremidades acuáticas','Las cabezas estacionarias heredan el alcance de Tentáculo acuático.']};
for(const [k,v] of Object.entries(WATER_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];if(v[3])TAL[k+'3']=[v[0]+' III',v[3]]}
function waterRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'water')?(hasTalent(p,k+'3')?3:hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const waterOptions=talentOptions;talentOptions=function(p){let a=waterOptions(p);return p.cls==='conjurador'&&hasTalent(p,'water')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(WATER_TAL).flatMap(k=>WATER_TAL[k][3]?[k,k+'2',k+'3']:WATER_TAL[k][2]?[k,k+'2']:[k])):a};
const waterTalentCheck=canTalent;canTalent=function(p,k){let base=k.replace(/[23]$/,'');if(Object.hasOwn(WATER_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'water')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base))&&(!k.endsWith('3')||hasTalent(p,base+'2'));return waterTalentCheck(p,k)};
Object.assign(S,{geyser:['Géiser','area',1,1,'Erupción al inicio de tu próximo turno.'],tidal:['Maremoto','self',0,2,'3 daño en radio 1. Una vez por turno.'],hydraulic:['Impacto hidráulico','enemy',1,1,'2 daño e ignora 2 armadura.'],hydrahead:['Cabeza de hidra','empty',1,2,'Invoca una cabeza estacionaria.'],waterArmHit:['Brazo acuático · golpe','enemy',1,0,'Ataque básico adicional.'],waterArmLash:['Brazo acuático · Latigazo','enemy',1,1,'Latigazo acuático adicional.'],headHit:['Cabeza · ataque','enemy',1,0,'Ataque desde la cabeza elegida.'],headLash:['Cabeza · Latigazo','enemy',1,1,'Consume la FV del invocador según el nivel de Latigazo acuático.']});
S.waterlash[4]='3 daño cuerpo a cuerpo (+Astucia y mejora).';RANGE_RULES.geyser={fixed:1};RANGE_RULES.tidal={fixed:0};RANGE_RULES.hydraulic={fixed:1};RANGE_RULES.hydrahead={fixed:1};
const waterMelee=(p,k)=>p.cls==='conjurador'&&hasTalent(p,'water')&&(['waterlash','hydraulic','stonehit','eartharmor','crush','stomp'].includes(k)||k==='hit'&&WEAP[p.weapon][2]===1);
const waterReach=p=>1+waterRank(p,'waterTentacle');
const waterRange=abilityRange;abilityRange=function(p,k,n=rank(p,k)||1){return waterMelee(p,k)?waterReach(p):waterRange(p,k,n)};
function headsOf(p,game=state){return (game?.fam||[]).filter(f=>f.hydraHead&&f.owner===p.id&&alive(f))}
function chosenHead(p){return headsOf(p).find(f=>f.id===p.headChosen)||headsOf(p)[0]}
function headRange(p){return waterRank(p,'waterExtremity')?waterReach(p):1}
function headLimit(p,n=rank(p,'hydrahead')||1){return getStats(p).move+2}
function waterFree(p){return (p.waterLashes||0)<waterRank(p,'waterFluency')}
const waterDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(p.cls==='conjurador')switch(k){case'waterlash':return `${n+2} daño base (+Astucia). Cuerpo a cuerpo; alcance ${waterReach(p)}. ${waterRank(p,'waterFluency')?'Fluidez: '+waterRank(p,'waterFluency')+' primeros latigazos sin FV.':''}`;case'geyser':return `${5+2*(n-1)} daño y aturde al enemigo en la casilla al inicio de tu próximo turno. Una vez por turno.`;case'tidal':return `${n+2} daño base (+Astucia) en radio 1. Una vez por turno.`;case'hydraulic':return `${n+1} daño base (+Astucia), ignora ${n+1} armadura. Cuerpo a cuerpo.`;case'hydrahead':return `Cabeza inmóvil: ${n+2+conjMastery(p)} PS, ${n+conjMastery(p)} daño, vínculo ${headLimit(p,n)}. Máximo ${1+waterRank(p,'waterProlif')} activas; todas comparten un ataque por turno. Cada cabeza necesita 1 FV disponible al inicio del turno para mantenerse. Latigazo requiere FV suficiente.`}return waterDesc(p,k,n)};
const waterDef=skillDef;skillDef=function(p,k){if(k==='waterArmHit'||k==='waterArmLash'){const base=k==='waterArmHit'?'hit':'waterlash',s=waterDef(p,base);return [S[k][0],'enemy',s[2],base==='waterlash'&&!waterFree(p)?1:0,S[k][4]]}if(k==='headHit'||k==='headLash')return [S[k][0],'enemy',headRange(p),S[k][3],S[k][4]];let s=waterDef(p,k);if(s&&p.cls==='conjurador'&&['waterlash',...WATER_SKILLS].includes(k))return [s[0],s[1],s[2],k==='waterlash'&&waterFree(p)?0:s[3],skillDescription(p,k)];return s};
const waterUse=canUseSkill;canUseSkill=function(p,k){if(['waterArmHit','waterArmLash','headHit','headLash'].includes(k)){if(!alive(p)||p.cls!=='conjurador'||!hasTalent(p,'water')||p.windPending||p.tiger||p.bear)return false;if(k.startsWith('waterArm'))return !!waterRank(p,'waterArm')&&!p.waterArmUsed&&(k!=='waterArmHit'||waterMelee(p,'hit'))&&(k!=='waterArmLash'||rank(p,'waterlash')>0);return !!chosenHead(p)&&!p.headActed&&(k!=='headLash'||p.fv>=rankedFVCost(p,'waterlash')&&rank(p,'waterlash')>0)}if(['geyser','tidal'].includes(k)&&p.used?.[k])return false;if(k==='hydrahead'&&headsOf(p).length>=1+waterRank(p,'waterProlif'))return false;return waterUse(p,k)};
const waterValid=valid;valid=function(p,k,x,y){if(['waterArmHit','waterArmLash','headHit','headLash'].includes(k)){if(state.phase!=='battle'||!canUseSkill(p,k))return false;let t=at(x,y),src=k.startsWith('head')?chosenHead(p):p;return !!t&&t.id.startsWith('e')&&distance(src,t)<=skillDef(p,k)[2]}return waterValid(p,k,x,y)};
function waterBonus(p,t,crit){if(!waterMelee(p,p.casting))return {bonus:0,ignore:0};p.talTurn??={};let hits=p.talTurn.waterHits??={};let count=hits[t.id]=(hits[t.id]||0)+1;let r=waterRank(p,'waterFlow'),bonus=r&&count>=2&&count<=r+1?p.level:0;let mark=t.waterWake?.[p.id];if(mark){bonus+=mark;delete t.waterWake[p.id];}let c=waterRank(p,'waterCritical');if(crit&&c===2)bonus+=p.level;return {bonus,ignore:crit&&c?Infinity:0}}
// Integración en hurt: se conserva la secuencia de críticos y el resto de talentos.
const waterSpend=spend;spend=function(p,k){const free=k==='waterlash'&&waterFree(p);let emp=p.empower;if(free)p.empower=0;waterSpend(p,k);if(free){p.empower=emp;log(p.name+' · Fluidez: Latigazo gratuito.')}if(k==='waterlash'&&p.cls==='conjurador')p.waterLashes=(p.waterLashes||0)+1};
function waterGeysers(p){let due=(state.geysers||[]).filter(z=>z.owner===p.id);state.geysers=(state.geysers||[]).filter(z=>z.owner!==p.id);for(const z of due){let t=at(z.x,z.y);if(t?.id.startsWith('e')&&alive(t)){airDamage(p,t,5+2*(z.rank-1)+(z.bonus||0)+weaponPower(p),'Géiser');if(alive(t)){earthControl(t,'stun',1);log(t.name+' queda aturdido por Géiser.')}}let r=waterRank(p,'waterEruption');if(r)for(const e of state.enemies.filter(e=>alive(e)&&distance(e,z)===1))airDamage(p,e,r===2?p.level+2:2,'Erupción')}}
const waterAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(p.cls==='conjurador'){const n=rank(p,k)||1;if(k==='waterlash'){hurt(p,t,3);return}if(k==='hydraulic'){hurt(p,t,2,n+1);return}if(k==='geyser'){(state.geysers??=[]).push({owner:p.id,x,y,rank:n,bonus:skill58(p,k)+(p.castBonus||0)});p.used.geyser=true;log(p.name+' prepara un Géiser.');return}if(k==='tidal'){p.used.tidal=true;for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)<=1)){airDamage(p,e,n+2+weaponPower(p)+area58(p)+(p.castBonus||0),'Maremoto');let r=waterRank(p,'waterWake');if(r&&alive(e))(e.waterWake??={})[p.id]=r===2?p.level+1:1;}return}if(k==='hydrahead'){state.headSerial=(state.headSerial||0)+1;let id='fh'+p.id+'_'+state.headSerial;state.fam.push({id,owner:p.id,name:'Cabeza de hidra',icon:'🐍',hydraHead:true,manual:true,stationary:true,x,y,hp:n+2+conjMastery(p),max:n+2+conjMastery(p),dmg:n+conjMastery(p),armor:0,move:0,range:1});p.headChosen=id;log(p.name+' invoca una cabeza de hidra.');return}}return waterAdvanced(p,k,t,x,y,st)};
const waterLinks=enforceHerbalLinks;enforceHerbalLinks=function(game=state){waterLinks(game);if(game?.phase!=='battle')return;for(const f of game.fam||[]){if(!f.hydraHead||!alive(f))continue;const p=game.party.find(a=>a.id===f.owner);if(!alive(p)||distance(p,f)>headLimit(p)){f.hp=0;game.log.unshift('La cabeza de hidra de '+(p?.name||'su Zahorí')+' desaparece al romperse el vínculo.')}}};
const waterBegin=beginTurn;beginTurn=function(p){waterBegin(p);if(!alive(p))return;p.waterArmUsed=false;p.headActed=false;waterGeysers(p);let n=waterRank(p,'waterRegen');if(n)for(const f of headsOf(p)){let h=Math.min(n,f.max-f.hp);f.hp+=h;if(h)log(f.name+' regenera '+h+' PS.')}};
const waterFamOnHit=familiarOnHit;familiarOnHit=function(f,t){if(f.element!=='water')return waterFamOnHit(f,t);const p=state.party.find(a=>a.id===f.owner),r=waterRank(p,'waterMulti'),others=state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,f)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id)).slice(0,r?2:1);for(const e of others)airDamage(p,e,1,'Hidra · cabeza adicional');if(r===2&&!others.length&&alive(t)){airDamage(p,t,1,'Hidra · cabeza adicional');if(alive(t))airDamage(p,t,1,'Hidra · cabeza adicional')}};
const waterAct=act;act=function(x,y){let p=current(),k=selected;if(!['waterArmHit','waterArmLash','headHit','headLash'].includes(k))return waterAct(x,y);if(!valid(p,k,x,y))return;let t=at(x,y);if(k.startsWith('waterArm')){p.waterArmUsed=true;p.actions++;selected=k==='waterArmHit'?'hit':'waterlash';return waterAct(x,y)}let f=chosenHead(p);p.headActed=true;if(k==='headLash'){p.fv-=rankedFVCost(p,'waterlash');airDamage(p,t,2+rank(p,'waterlash')+effectiveAttr(p,3)+conjMastery(p),f.name+' · Latigazo acuático')}else airDamage(p,t,f.dmg,f.name);selected='move';check();save();render()};
const waterRender=render;render=function(){if(state?.phase==='battle'){const p=current();if(['headHit','headLash','waterArmHit','waterArmLash'].includes(selected)&&!canUseSkill(p,selected))selected='move'}waterRender();if(mode!=='battle')return;let p=current(),right=$('.right');for(const z of state.geysers||[]){const tile=document.querySelector(`[data-x="${z.x}"][data-y="${z.y}"]`);if(tile){tile.style.boxShadow='inset 0 0 0 3px #4fc4df';tile.title+=' · Géiser pendiente';}}if(p.cls!=='conjurador'||!hasTalent(p,'water'))return;let h=headsOf(p),b=document.createElement('section');b.className='panel';let buttons='';if(waterRank(p,'waterArm'))buttons+=`<small>Acción de brazo: ${p.waterArmUsed?'gastada':'disponible'}</small><button class="skill" data-water-action="waterArmHit" ${canUseSkill(p,'waterArmHit')?'':'disabled'}>Brazo · ataque básico</button><button class="skill" data-water-action="waterArmLash" ${canUseSkill(p,'waterArmLash')?'':'disabled'}>Brazo · Latigazo acuático · ${skillDef(p,'waterArmLash')[3]} FV</button>`;if(h.length)buttons+=`<div class="eyebrow">Cabezas de hidra · ${h.length}/${1+waterRank(p,'waterProlif')}</div><small>Ataque compartido: ${p.headActed?'gastado':'disponible'}</small>`+h.map(f=>`<div class="itemrow"><span>${f.icon} (${f.x+1}, ${f.y+1}) · ${f.hp}/${f.max} PS · vínculo ${distance(p,f)}/${headLimit(p)}</span><button data-head="${f.id}" ${p.windPending?'disabled':''}>${chosenHead(p)===f?'Elegida':'Elegir'}</button></div>`).join('')+`<button class="skill" data-water-action="headHit" ${canUseSkill(p,'headHit')?'':'disabled'}>Cabeza · atacar · alcance ${headRange(p)}</button><button class="skill" data-water-action="headLash" ${canUseSkill(p,'headLash')?'':'disabled'}>Cabeza · Latigazo · ${rankedFVCost(p,'waterlash')} FV</button>`;if(buttons){b.innerHTML='<div class="eyebrow">Agua · acciones independientes</div>'+buttons;right.insertBefore(b,right.lastElementChild);b.querySelectorAll('[data-water-action]').forEach(e=>e.onclick=()=>{selected=e.dataset.waterAction;render()});b.querySelectorAll('[data-head]').forEach(e=>e.onclick=()=>{p.headChosen=e.dataset.head;render()});if(['headHit','headLash','waterArmHit','waterArmLash'].includes(selected))$('#app .status small').textContent=skillDef(p,selected)[0]+' · Elige una casilla resaltada.'}};
const waterInit=initState;initState=function(x){x=waterInit(x);if(x){x.geysers??=[];x.headSerial??=0;for(const p of x.party){p.waterArmUsed??=false;p.headActed??=false;p.waterLashes??=0}}return x};

// 0.9.1 · Tierra. Protección sin interceptar ataques de aliados.
const EARTH_SKILLS=['dig','eartharmor','quake','crush','stomp','fortify'];
const EARTH_TAL={digStun:['Derrumbe','Emerger aturde durante un turno a los enemigos alcanzados.'],digRestore:['Subterráneo','Recuperas 2 FV antes de emerger.'],digCrit:['Emboscada','El primer impacto cuerpo a cuerpo tras emerger en ese turno es crítico.'],earthSkin:['Piel de piedra','Reduce 1 punto de daño recibido permanentemente.','Reduce 2 puntos.'],earthRetaliation:['Represalia','La primera vez por ronda que sufres daño de un enemigo, tu siguiente Golpe terrenal añade daño igual a tu nivel.','También se activa si tu Oso de tierra recibe daño.'],earthUnbroken:['Inquebrantable','Ignora el primer Aturdimiento o Atontamiento del combate.','Ignora los dos primeros.'],earthFracture:['Fractura','Aplastar destruye hasta 3 armadura antes de dañar.','Destruye toda la armadura.'],earthEpicenter:['Epicentro','Terremoto añade daño igual a tu nivel a enemigos adyacentes.','También atonta a todos los objetivos alcanzados.'],earthShell:['Coraza','Armadura terrestre reduce 1 daño adicional.','También concede la protección a tu oso vivo.'],earthTremor:['Temblor','Pisotón inflige 1 daño a enemigos adyacentes al objetivo.','También les aplica Atontamiento.'],earthGuardian:['Guardián pétreo','Tu oso obtiene PS máximos adicionales iguales a tu nivel.','También reduce permanentemente 1 daño recibido.'],earthLast:['Última resistencia','Una vez por combate, tu oso sobrevive a un golpe mortal con 1 PS. No revive.']};
for(const [k,v] of Object.entries(EARTH_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]]}
function earthRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'earth')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const earthOptions=talentOptions;talentOptions=function(p){let a=earthOptions(p);return p.cls==='conjurador'&&hasTalent(p,'earth')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(EARTH_TAL).flatMap(k=>EARTH_TAL[k][2]?[k,k+'2']:[k])):a};
const earthTalentCheck=canTalent;canTalent=function(p,k){let base=k.replace(/2$/,'');if(Object.hasOwn(EARTH_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'earth')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base));return earthTalentCheck(p,k)};
Object.assign(S,{stonehit:['Golpe terrenal','enemy',1,1,'2 daño y provocación.'],eartharmor:['Armadura terrestre','enemy',1,1,'2 daño y reduce el daño recibido en 2 hasta tu siguiente turno.'],quake:['Terremoto','self',0,2,'3 daño en radio movimiento +1 y provoca. Una vez por combate.'],crush:['Aplastar','enemy',1,1,'5 daño y aturde. Una vez por combate.'],stomp:['Pisotón','enemy',1,1,'2 daño y atonta. Una vez por turno.'],fortify:['Fortificación','any',2,1,'3 armadura temporal sobre ti o tu oso. Una vez por turno.']});
for(const k of ['stonehit','eartharmor','crush','stomp'])RANGE_RULES[k]={fixed:1};RANGE_RULES.quake={fixed:0};RANGE_RULES.fortify={move:1,bonus:1,perRank:1};
CJ_FAMILIAR_PASSIVE.earth='Prioridad de los enemigos si pueden alcanzarlo, incluso cuando su invocador los provoca. 1 armadura.';
S.familiar_earth[4]=CJ_FAMILIAR_PASSIVE.earth+' Puede moverse y después atacar una vez.';
function earthBear(p){const f=familiarOf(p);return f?.element==='earth'?f:null}
function earthBearReduction(f){return f?.element==='earth'?(f.earthGuard||0)+(earthRank(state?.party?.find(p=>p.id===f.owner),'earthGuardian')===2?1:0):0}
function earthGuard(p){return (p.earthGuard||0)+earthRank(p,'earthSkin')}
const earthStats=getStats;getStats=function(p){let s=earthStats(p);s.reduction+=earthGuard(p);if(p.earthDazedActive)s.move=Math.max(1,s.move-p.earthDazedActive);return s};
function resetEarth(p){Object.assign(p,{earthGuard:0,earthFort:0,earthQuakeUsed:false,earthCrushUsed:false,earthRetRound:0,earthRetReady:false,earthControlUsed:0,earthLastUsed:false,stun:0,airDaze:0,earthDazedActive:0})}
function earthRetaliate(t,v){if(v<=0)return;let p=t.element==='earth'?state.party.find(a=>a.id===t.owner):t;let r=earthRank(p,'earthRetaliation');if(!alive(p)||!r||t!==p&&r<2||p.earthRetRound===state.round)return;p.earthRetRound=state.round;p.earthRetReady=true;log(p.name+' · Represalia preparada.');}
function earthLastStand(t){if(t.element!=='earth'||t.hp>0)return;const p=state.party.find(a=>a.id===t.owner);if(alive(p)&&earthRank(p,'earthLast')&&!p.earthLastUsed){p.earthLastUsed=true;t.hp=1;log(t.name+' · Última resistencia: sobrevive con 1 PS.');}}
function earthControl(t,k,n){if(t.divine31||!alive(t))return false;let r=earthRank(t,'earthUnbroken');if((k==='stun'||k==='airDaze')&&r&&(t.earthControlUsed||0)<r){t.earthControlUsed=(t.earthControlUsed||0)+1;log(t.name+' · Inquebrantable: ignora '+(k==='stun'?'Aturdimiento':'Atontamiento')+'.');return false}t[k]=Math.max(t[k]||0,n);return true}
const earthDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(p.cls==='conjurador')switch(k){case'stonehit':return `${n+1} daño base (+Astucia), provoca hasta el final del próximo turno enemigo. Prioriza al oso. Represalia puede añadir daño.`;case'eartharmor':return `${n+1} daño base (+Astucia) y reduce ${n+1+(earthRank(p,'earthShell')?1:0)} daño hasta tu siguiente turno. Una vez por turno.`;case'quake':return `${n+2} daño base (+Astucia) en radio ${getStats(p).move+n}. Provoca. Una vez por combate.`;case'crush':return `${5+2*(n-1)} daño base (+Astucia) y aturde al enemigo durante su próximo turno. Una vez por combate.`;case'stomp':return `${n+1} daño base (+Astucia) y Atontamiento (−1 movimiento y alcance). Una vez por turno.`;case'fortify':return `${n+2} armadura temporal para ti o tu oso a ${abilityRange(p,k,n)} casillas; absorbe daño y no se acumula. Una vez por turno.`}return earthDesc(p,k,n)};
const earthRange=abilityRange;abilityRange=function(p,k,n=rank(p,k)||1){if(!p.earthDazedActive)return earthRange(p,k,n);let base=earthRange({...p,earthDazedActive:0},k,n);return base?Math.max(1,base-p.earthDazedActive):0};
const earthDef=skillDef;skillDef=function(p,k){let s=earthDef(p,k);return s&&p.cls==='conjurador'&&['stonehit',...EARTH_SKILLS].includes(k)?[s[0],s[1],s[2],s[3],skillDescription(p,k)]:s};
const earthUse=canUseSkill;canUseSkill=function(p,k){if(k==='quake'&&p.earthQuakeUsed||k==='crush'&&p.earthCrushUsed||['eartharmor','stomp','fortify'].includes(k)&&p.used?.[k])return false;return earthUse(p,k)};
const earthValid=valid;valid=function(p,k,x,y){if(k==='fortify'){if(!p||!alive(p)||p.actions<1||state.phase!=='battle'||!canUseSkill(p,k))return false;const t=at(x,y);return !!t&&alive(t)&&(t===p||t===earthBear(p))&&distance(p,t)<=abilityRange(p,k)}return earthValid(p,k,x,y)};
const earthAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(p.cls==='conjurador'&&hasTalent(p,'earth')){const n=rank(p,k)||1;p.used??={};switch(k){case'stonehit':{let b=p.earthRetReady?p.level:0;p.earthRetReady=false;hurt(p,t,2+b);if(alive(t))t.earthTaunt=p.id;return}case'eartharmor':{p.used[k]=true;hurt(p,t,2);p.earthGuard=n+1+(earthRank(p,'earthShell')?1:0);let f=earthBear(p);if(f&&earthRank(p,'earthShell')===2)f.earthGuard=p.earthGuard;log(p.name+' · Armadura terrestre: −'+p.earthGuard+' daño recibido.');return}case'quake':{p.earthQuakeUsed=true;let r=earthRank(p,'earthEpicenter');for(const e of state.enemies.filter(e=>alive(e)&&distance(e,p)<=st.move+n)){airDamage(p,e,n+2+weaponPower(p)+area58(p)+(p.castBonus||0)+(r&&distance(e,p)===1?p.level:0),'Terremoto');if(alive(e)){e.earthTaunt=p.id;if(r===2)earthControl(e,'airDaze',1)}}return}case'crush':{p.earthCrushUsed=true;let r=earthRank(p,'earthFracture');if(r)t.armor=Math.max(0,(t.armor||0)-(r===2?t.armor||0:3));hurt(p,t,5+n-1);if(alive(t))earthControl(t,'stun',1);return}case'stomp':{p.used[k]=true;let r=earthRank(p,'earthTremor'),near=airTargets(t,99);hurt(p,t,2);if(alive(t))earthControl(t,'airDaze',1);if(r)for(const e of near){airDamage(p,e,1,'Temblor');if(r===2&&alive(e))earthControl(e,'airDaze',1)}return}case'fortify':p.used[k]=true;t.earthFort=Math.max(t.earthFort||0,n+2);log(t.name+' · Fortificación: '+t.earthFort+' armadura temporal.');return;case'familiar_earth':{earthAdvanced(p,k,t,x,y,st);const f=earthBear(p);if(f&&earthRank(p,'earthGuardian')){f.hp+=p.level;f.max+=p.level;}return}}}return earthAdvanced(p,k,t,x,y,st)};
const earthBegin=beginTurn;beginTurn=function(p){if(!alive(p))return;p.earthGuard=0;p.earthDazedActive=0;let f=earthBear(p);if(f)f.earthGuard=0;earthBegin(p);if(p.stun){if(earthRank(p,'earthUnbroken')>(p.earthControlUsed||0)){p.earthControlUsed=(p.earthControlUsed||0)+1;log(p.name+' · Inquebrantable: ignora Aturdimiento.')}else p.actions=Math.max(0,p.actions-1);p.stun=0;}if(p.airDaze&&earthRank(p,'earthUnbroken')>(p.earthControlUsed||0)){p.earthControlUsed=(p.earthControlUsed||0)+1;p.airDaze=0;log(p.name+' · Inquebrantable: ignora Atontamiento.')}else if(p.airDaze){p.earthDazedActive=p.airDaze;p.airDaze=0;}};
const earthInit=initState;initState=function(x){x=earthInit(x);if(x)for(const p of x.party){for(const k of ['earthGuard','earthFort','earthRetRound','earthControlUsed','earthDazedActive'])p[k]??=0;for(const k of ['earthQuakeUsed','earthCrushUsed','earthRetReady','earthLastUsed'])p[k]??=false}return x};
const earthRender=render;render=function(){earthRender();if(mode!=='battle')return;let p=current();if(!earthRank(p,'earthSkin')&&!hasTalent(p,'earth'))return;let f=earthBear(p),b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Tierra · protección</div><small>Reducción de Tierra: ${earthGuard(p)} · Fortificación: ${p.earthFort||0}</small>${f?`<small>Oso: reducción ${earthBearReduction(f)} · Fortificación ${f.earthFort||0}</small>`:''}${p.earthRetReady?'<small>Represalia preparada.</small>':''}${earthRank(p,'earthLast')?`<small>Última resistencia: ${p.earthLastUsed?'gastada':'disponible'}</small>`:''}`;$('.right').insertBefore(b,$('.right').lastElementChild)};

// 0.9.1 · Turnos, descanso, familiares automáticos e inventarios personales.
const restValue=p=>Math.max(1,Math.ceil((p.level||1)/3));
const restRank=p=>talRank(p,'innerlight');
TAL.innerlight=['Luz interior I','Al descansar, también recuperas tantos PS como FV base del descanso.'];
TAL.innerlight2=['Luz interior II','Descansar recupera 1 FV y 1 PS adicionales (bonificación fija).'];
RT.innerlight=['Luz interior I',TAL.innerlight[1],TAL.innerlight2[1]];

CJ_ITEMS.conjbread.value=4;CJ_ITEMS.conjpotion.value=4;
CJ_ITEMS.conjwater.value=1;CJ_ITEMS.conjwill.value=1;
const personalInit=initState;initState=function(x){
 x=personalInit(x);if(!x)return x;
 if(!x.personalInventory){
  x.party.forEach(p=>{p.inventory={knife:5};p.conjured={}});
  for(const [k,n] of Object.entries(x.items||{}))if(ITEMS[k]&&Number.isInteger(n)&&n>0)for(let i=0;i<n;i++){let p=x.party[i%x.party.length];p.inventory[k]=(p.inventory[k]||0)+1;}
  for(const [k,a] of Object.entries(x.conjured||{}))if(CJ_ITEMS[k]&&Array.isArray(a))a.forEach((v,i)=>{let p=x.party[i%x.party.length];(p.conjured[k]??=[]).push(v)});
  x.personalInventory=true;x.items={};x.conjured={};
 }
 for(const p of x.party){p.inventory??={knife:5};p.conjured??={};}
 x.autoTurn??=true;return x;
};
const personalImport=validImport;validImport=function(x){if(!personalImport(x))return false;if(!x.personalInventory)return true;return x.party.every(p=>p.inventory&&typeof p.inventory==='object'&&Object.entries(p.inventory).every(([k,n])=>Object.hasOwn(ITEMS,k)&&Number.isSafeInteger(n)&&n>=0&&n<=100000)&&p.conjured&&typeof p.conjured==='object'&&Object.entries(p.conjured).every(([k,a])=>Object.hasOwn(CJ_ITEMS,k)&&Array.isArray(a)&&a.every(n=>Number.isSafeInteger(n)&&n>0&&n<=100000)))};
function purchaseTarget(){return state.party.find(p=>p.id===state.buyFor)||state.party[0]}
function personalUsable(p){return state?.phase==='battle'&&alive(p)&&!p.windPending&&!p.tiger&&!p.bear&&!p.wolf}
function itemAllowed(p,k,conj){if(!personalUsable(p))return false;let st=getStats(p),free=conj?['conjpotion','conjwill'].includes(k):['potion','incense'].includes(k);if(!free&&p.actions<1&&!evBonus(p,conj?(k==='conjknives'?'throwConj':''):THROW_ITEMS[k]?.skill))return false;if(conj?!(p.conjured?.[k]?.length):!(p.inventory?.[k]>0))return false;if((conj?['conjbread','conjpotion']:['bread','potion']).includes(k))return p.hp<st.hp;if((conj?['conjwater','conjwill']:['water','incense']).includes(k))return p.fv<st.fv;return true}
function useConjItem(k){let p=current();if(!itemAllowed(p,k,true))return;if(k==='conjknives'){selected='throwConj';render();return}let n=p.conjured[k].shift(),st=getStats(p);if(CJ_ITEMS[k].kind==='hp')restore(p,n);else p.fv=Math.min(st.fv,p.fv+restValue(p)+n+1);if(!['conjpotion','conjwill'].includes(k))p.actions--;log(p.name+' consume '+CJ_ITEMS[k].name+'.');save();render()}
itemUse=function(k){let p=current();if(!itemAllowed(p,k,false))return;if(k==='knife'||k==='gel'){selected=k==='knife'?'throwKnife':'gel';render();return}let st=getStats(p);if(k==='water'||k==='incense')p.fv=Math.min(st.fv,p.fv+restValue(p)+2);else restore(p,4);p.inventory[k]--;if(!['potion','incense'].includes(k))p.actions--;log(p.name+' utiliza '+ITEMS[k].name+'.');save();render()};
function restAction(){let p=current();if(!alive(p)||state.phase!=='battle'||p.windPending||(p.actions<1&&!freeEchoRest(p)))return;let st=getStats(p),r=restRank(p),n=restValue(p),old=p.fv;p.fv=Math.min(st.fv,p.fv+n+(r===2?1:0)+devotionRest(p));if(freeEchoRest(p))p.ecoRestFreeUsed=true;else p.actions--;
 if(p.cls==='mistico'&&echoRank(p,'ecoRest')&&!p.talTurn?.echoRestUsed){p.talTurn??={};p.talTurn.echoRestUsed=true;grantPhysical(p);log(p.name+' · Introspección: +1 acción física.')}if(acFade(p))acFadeRest(p);let h=r?restore(p,n+(r===2?1:0)):0;log(p.name+' descansa: +'+(p.fv-old)+' FV'+(r?' · Luz interior: +'+h+' PS':'')+'.');selected='move';save();render()}
function selectKnife(){let p=current();if(itemAllowed(p,'knife',false))selected='throwKnife';else if(itemAllowed(p,'conjknives',true))selected='throwConj';else return;render()}
Object.assign(S,{rest:['Descansar','self',0,0,'Recupera Voluntad. Cuesta una acción.'],throwKnife:['Lanzar cuchillo','enemy',3,0,'2 daño. Consume un cuchillo y una acción.']});
RANGE_RULES.throwKnife=RANGE_RULES.throwConj={move:1,bonus:2,perRank:0};
for(const k of Object.keys(CJ_ITEMS)){S[k][1]='ally';RANGE_RULES[k]={move:1,bonus:1,perRank:1}}
const personalDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(CJ_ITEMS[k]){let v=CJ_ITEMS[k],amt=v.kind==='fv'?'descanso del destinatario +'+(v.value+n-1):v.value+n-1;return `Entrega ${v.name.toLowerCase()} a un aliado o a ti mismo. Potencia: ${amt}. Una vez por combate; temporal. ${['conjpotion','conjwill'].includes(k)?'Sin acción al consumir.':'Consume una acción al utilizar.'}`;}return personalDesc(p,k,n)};
const personalDef=skillDef;skillDef=function(p,k){if(k==='rest')return ['Descansar','self',0,0,`Recupera ${restValue(p)+(restRank(p)===2?1:0)+devotionRest(p)} FV${restRank(p)?' y '+(restValue(p)+(restRank(p)===2?1:0))+' PS':''}. Cuesta una acción.`];if(k==='throwKnife'||k==='throwConj')return [k==='throwKnife'?'Lanzar cuchillo':'Lanzar cuchillo conjurado','enemy',getStats(p).move+2,0,'Consume un cuchillo y una acción.'];return personalDef(p,k)};
const personalUse=canUseSkill;canUseSkill=function(p,k){if(k==='rest')return alive(p)&&!p.windPending&&(p.actions>0||freeEchoRest(p));if(k==='throwKnife')return itemAllowed(p,'knife',false)||itemAllowed(p,'conjknives',true);if(k==='throwConj')return itemAllowed(p,'conjknives',true);if(k==='gel')return itemAllowed(p,'gel',false);return personalUse(p,k)};
const personalValid=valid;valid=function(p,k,x,y){if(['throwKnife','throwConj','gel'].includes(k)){let t=at(x,y);return itemAllowed(p,k==='throwKnife'?'knife':k==='throwConj'?'conjknives':'gel',k==='throwConj')&&!!t&&t.id.startsWith('e')&&distance(p,t)<=skillDef(p,k)[2]}if(k==='rest')return state.phase==='battle'&&canUseSkill(p,k)&&at(x,y)===p;return personalValid(p,k,x,y)};
const personalAct=act;act=function(x,y){let p=current(),k=selected;if(k==='rest'){if(valid(p,k,x,y))restAction();return}if(!['throwKnife','throwConj','gel'].includes(k))return personalAct(x,y);if(!valid(p,k,x,y))return;let t=at(x,y),n=k==='throwConj'?p.conjured.conjknives.shift():k==='gel'?3:2;if(k!=='throwConj')p.inventory[k==='gel'?'gel':'knife']--;p.actions--;let d=damage(t,n,k==='gel'?999:0);if(k==='gel'&&alive(t))t.root=2;log(p.name+' lanza '+(k==='gel'?'gel congelante':'un cuchillo')+': '+d+' daño a '+t.name+'.');selected='move';check();save();render()};
// Familiar: utiliza las acciones no usadas antes de terminar el turno del dueño.
function familiarDestination(f,targets){
 const gap=c=>Math.min(...targets.map(e=>Math.max(0,distance(c,e)-f.range)));
 if(f.element==='air'){let cells=Array.from({length:100},(_,i)=>({x:i%10,y:Math.floor(i/10)})).filter(c=>free(c.x,c.y)&&distance(f,c)<=f.move);return cells.sort((a,b)=>gap(a)-gap(b)||distance(f,a)-distance(f,b))[0];}
 // Busca una ruta completa hacia una casilla de ataque, incluso rodeando obstáculos.
 let q=[{x:f.x,y:f.y,path:[]}],seen=new Set([f.x+','+f.y]),best=q[0];
 while(q.length){let c=q.shift();if(gap(c)<gap(best))best=c;if(gap(c)===0){best=c;break;}for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let x=c.x+dx,y=c.y+dy,key=x+','+y;if((dx||dy)&&!seen.has(key)&&free(x,y)){seen.add(key);q.push({x,y,path:[...c.path,{x,y}]});}}}
 return best.path[Math.min(f.move,best.path.length)-1];
}
function autoFamiliar(p){const f=familiarOf(p);if(!alive(p)||!f||f.acted)return;let targets=state.enemies.filter(alive);if(!targets.length)return;const nearest=()=>targets.filter(alive).sort((a,b)=>distance(f,a)-distance(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0];let t=nearest();if(!t)return;
 if(!f.moved&&distance(f,t)>f.range){let c=familiarDestination(f,targets);if(c){f.airTravel=distance(f,c);f.x=c.x;f.y=c.y;f.moved=true;log(f.name+' se acerca a los enemigos.')}}
 t=nearest();if(!t||distance(f,t)>f.range)return;f.acted=true;
 if(f.element==='air'){let near=airTargets(t,2),r=airRank(p,'hawkDive'),dive=r&&(f.airTravel||0)>=2;airDamage(p,t,f.dmg+(dive?p.level:0),f.name);for(const e of near)if(alive(e))airDamage(p,e,1,f.name+' · Corte');if(dive&&r===2)for(const e of airTargets(t,99))airDamage(p,e,1,f.name+' · Picado');}
 else{let d=damage(t,f.dmg);if(d>0)familiarOnHit(f,t);log(f.name+' ataca a '+t.name+' por '+d+'.');}
}
const personalEnd=endTurn;endTurn=function(){if(state?.phase!=='battle'||current()?.windPending)return;autoFamiliar(current());if(check()){save();render();return}return personalEnd()};
// No se pierden acciones reservadas que todavía tienen un blanco válido.
function pendingReserved(p){if(!alive(p))return false;if(!p.headActed&&canUseSkill(p,'headHit')&&headsOf(p).some(f=>state.enemies.some(e=>alive(e)&&distance(f,e)<=headRange(p))))return true;return ['arrival','waterArmHit','waterArmLash'].some(k=> (k!=='arrival'||rank(p,'arrival')&&quickFree(p,k))&&canUseSkill(p,k)&&state.enemies.some(e=>alive(e)&&valid(p,k,e.x,e.y)))}
let autoTimer=null;
const personalRender=render;render=function(){if(autoTimer!==null){clearTimeout(autoTimer);autoTimer=null;}personalRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),btn=$('#end');if(!p||!btn)return;
 const toggle=document.createElement('label');toggle.style.cssText='display:flex;gap:8px;align-items:center;margin-top:8px;font-size:12px';toggle.innerHTML=`<input type="checkbox" id="autoTurn" ${state.autoTurn?'checked':''} style="width:auto;margin:0"> Finalizar turno automáticamente`;btn.parentElement.parentElement.insertBefore(toggle,btn.parentElement.nextSibling);$('#autoTurn').onchange=e=>{state.autoTurn=e.target.checked;save();render()};
 if(p.windPending)return;
 if(!alive(p)||p.actions<=0){if(pendingReserved(p)){$('#app .status small').textContent='Sin acciones normales. Tienes acciones adicionales disponibles, úsalas o termina el turno.';return;}if(state.autoTurn||p.evFrozenTurn){$('#app .status small').textContent=p.evFrozenTurn?'Entumecimiento · turno sin acciones, avanzando…':'Turno agotado · avanzando automáticamente…';const g=state,round=state.round,id=p.id;autoTimer=setTimeout(()=>{autoTimer=null;if(state===g&&mode==='battle'&&state.phase==='battle'&&(state.autoTurn||current()?.evFrozenTurn)&&state.round===round&&current()?.id===id&&!current().windPending&&(!alive(current())||current().actions<=0)&&!pendingReserved(current()))endTurn()},180);}}
};

// Maestría de Barión. Migra las partidas antiguas una sola vez.
const masteryInit89=initState;initState=function(x){
 x=masteryInit89(x);if(!x||x.conjMastery89)return x;
 for(const p of x.party){if(p.cls!=='conjurador')continue;const b=conjMastery(p);if(p.hp>0&&x.phase==='battle')p.hp+=b;
 for(const f of x.fam||[]){if(f.owner!==p.id||!(f.element||f.hydraHead))continue;f.max+=b;f.dmg+=b;if(alive(f))f.hp=Math.min(f.max,f.hp+b);}}
 x.conjMastery89=true;return x;
};

// 0.9 · Equipamiento: protección por golpe, durabilidad y manos.
function hasOffShield(p){return !!offhandItem(p).block&&WEAP[p.weapon]?.[3]===1&&!p.tiger&&!p.bear&&!p.wolf}
function equipmentExtra(p,id,creation){const w=WEAP[p.weapon],off=offhandItem(p);return `<small>${esc(w[4])}</small><label>Mano secundaria<select data-offhand="${id}" ${w[3]===2?'disabled':''}>${Object.entries(OFFHAND).map(([k,v])=>`<option value="${k}" ${off===v?'selected':''}>${v.name}${equipmentText(v.attrs)?' · '+equipmentText(v.attrs):''}</option>`).join('')}</select></label><small>${w[3]===2?'Esta arma ocupa ambas manos.':esc(off.desc)}</small>`}
function bindEquipmentExtra(creation){document.querySelectorAll('[data-offhand]').forEach(e=>e.onchange=()=>{let p=creation?draft[+e.dataset.offhand]:state.party.find(a=>a.id===e.dataset.offhand);if(p&&WEAP[p.weapon][3]===1)p.offhand=Object.hasOwn(OFFHAND,e.value)?e.value:'none';if(creation)setup();else{save();camp()}})}
const equipRange090=abilityRange;abilityRange=function(p,k,n=rank(p,k)||1){let r=equipRange090(p,k,n);if(k==='hit'&&!p.tiger&&!p.bear&&!p.wolf){if(weaponFamily(p.weapon)===7)r+=1;if(weaponFamily(p.weapon)===8)r+=2;if(weaponFamily(p.weapon)===10)r+=1;}return r};
S.repair=['Reparar','self',0,0,'Recupera hasta 3 puntos de durabilidad. Cuesta una acción.'];
function repairAllowed(p){return state?.phase==='battle'&&alive(p)&&p.actions>0&&!p.windPending&&!p.tiger&&!p.bear&&!p.wolf&&p.armorDur<getStats(p).dur}
const equipUse090=canUseSkill;canUseSkill=function(p,k){return k==='repair'?repairAllowed(p):equipUse090(p,k)};
function repairAction(){let p=current();if(!repairAllowed(p))return;let st=getStats(p),old=p.armorDur;p.actions--;p.armorDur=Math.min(st.dur,old+3);p.armorBroken=false;p.armor=st.armor;log(p.name+' repara '+(p.armorDur-old)+' puntos de durabilidad.');selected='move';save();render()}
const equipValid090=valid;valid=function(p,k,x,y){return k==='repair'?repairAllowed(p)&&at(x,y)===p:equipValid090(p,k,x,y)};
const equipAct090=act;act=function(x,y){if(selected==='repair'){if(valid(current(),'repair',x,y))repairAction();return}return equipAct090(x,y)};
const equipInit090=initState;initState=function(x){x=equipInit090(x);if(!x)return x;if(!x.stock.armor.includes(1))x.stock.armor.push(1);for(const p of x.party){if(!Object.hasOwn(OFFHAND,p.offhand)||WEAP[p.weapon]?.[3]===2)p.offhand='none';}if(x.equip090)return x;for(const p of x.party){p.offhand??='none';p.shieldRound=-1;const a=ARM[p.gear.armor]||ARM[0],st=getStats(p);if(x.phase==='battle'){const oldDur=p.armorDur;p.armorDur=Math.min(maxDur35(p,st.dur),Math.max(0,oldDur));if(p.gear.armor===3&&oldDur===0)p.armorDur=st.dur;p.armorBroken=st.dur>0&&p.armorDur===0;p.armor=p.armorDur?st.armor:0;if(p.gear.armor===4)p.hp=Math.min(p.hp,st.hp);if(p.armorBroken&&a.actions===1)p.actions=Math.max(0,p.actions-1);}else p.armorBroken=false;}x.equip090=true;return x};
const equipImport090=validImport;validImport=function(x){return equipImport090(x)&&x.party.every(p=>p.offhand===undefined||Object.hasOwn(OFFHAND,p.offhand))};

// 0.9.2 · Fuerza comprometida y equipo Mk I / Mk II.
const WEAPON_FAMILY=WEAP.map((_,i)=>i);
const weaponFamily=i=>WEAPON_FAMILY[i]??i;
const weaponClassOK=(p,i)=>Number.isInteger(i)&&i>=0&&i<WEAP.length&&(p.cls==='encantador'?(weaponFamily(i)===3||WEAP[i][2]===1):weaponFamily(i)!==3);
const strengthTotal=p=>Math.max(0,(p.attrs?.[0]||0)+(p.bookAttrs?.[0]||0)+traitAttribute(p,0)+partyAura(p,0,!!auraLoading)+equippedRelicDefs(p).reduce((n,r)=>n+Math.max(0,r.attrs?.[0]||0),0));
const strengthUsed=p=>pieceCost55(p,'weapon',p.weapon)+pieceCost55(p,'armor',p.gear?.armor??1)+pieceCost55(p,'offhand',gearValue(p,'offhand'));
const strengthFree=p=>strengthTotal(p)-strengthUsed(p);
const canArmor=(p,i)=>Number.isInteger(i)&&!!ARM[i]&&strengthUsed({...p,gear:{...p.gear,armor:i}})<=strengthTotal(p);
const canOffhand=(p,k)=>Object.hasOwn(OFFHAND,k)&&WEAP[p.weapon]?.[3]===1&&strengthUsed({...p,offhand:k})<=strengthTotal(p);
function normalizeEquipment(p){p.gear??={armor:1,relics:[],weaponLevels:{},armorLevels:{}};if(!weaponClassOK(p,p.weapon)||pieceCost55(p,'weapon',p.weapon)>strengthTotal(p))p.weapon=defaultWeapon(p);if(!Object.hasOwn(OFFHAND,p.offhand)||WEAP[p.weapon][3]===2)p.offhand='none';if(!ARM[p.gear.armor])p.gear.armor=1;if(strengthFree(p)<0)p.offhand='none';if(strengthFree(p)<0)p.gear.armor=1;if(strengthFree(p)<0)p.weapon=defaultWeapon(p);}
const baseWeapons092=WEAP.length,baseArmors092=ARM.length;
for(let i=0;i<baseWeapons092;i++){let base=WREQ[i];if(base>(WEAP[i][3]===2?1:0))continue;for(let tier=1;tier<=2;tier++){let w=WEAP[i],j=WEAP.length;WEAP.push([w[0]+' Mk '+(tier===1?'I':'II'),w[1]+tier,w[2],w[3],w[4]+' · Modelo industrial mejorado.']);WREQ.push(base+tier);WEAPON_FAMILY.push(i);if(WEAPON_ATTRS[i])WEAPON_ATTRS[j]={...WEAPON_ATTRS[i]};}}
for(let i=1;i<baseArmors092;i++){for(let tier=ARM[i].req+1;tier<=2;tier++){let a=ARM[i];ARM.push({...a,name:a.name+' Mk '+(tier===1?'I':'II'),armor:a.armor?a.armor+tier-a.req:0,dur:a.dur+2*(tier-a.req),req:tier,price:Math.max(8,a.price)+8*(tier-a.req),attrs:a.attrs?Object.fromEntries(Object.entries(a.attrs).map(([k,v])=>[k,v+tier-a.req])):undefined});}}
for(const [k,v] of Object.entries(OFFHAND))v.req=k==='none'?0:1;OFFHAND.shield.block=1;OFFHAND.knife.knifeBonus=1;
for(let tier=1;tier<=2;tier++){let suffix=tier===1?'I':'II';OFFHAND['shield'+tier]={name:'Escudo antidisturbios Mk '+suffix,req:1+tier,block:1+tier,desc:'Bloquea '+(1+tier)+' daño del primer golpe que atraviese la armadura cada ronda.'};OFFHAND['knife'+tier]={name:'Cuchillo auxiliar Mk '+suffix,req:1+tier,knifeBonus:1+tier,desc:'+'+(1+tier)+' daño de ataques y habilidades.'};for(let k of ['focus','manual','cell']){let a=OFFHAND[k],i=Object.keys(a.attrs)[0];OFFHAND[k+tier]={...a,name:a.name+' Mk '+suffix,req:1+tier,attrs:{[i]:a.attrs[i]+tier},desc:'+'+(a.attrs[i]+tier)+' '+ATTR[i]+'.'};}}
const FIXED_WEAPON_SKILLS=new Set(['bindVines','tearFlesh','vine','spiral','expiation','penance','immolate','fireball','arrival','combustion','waterlash','hydraulic','stonehit','eartharmor','crush','stomp']);
function weaponPower(p){return (WEAP[p.weapon]?.[1]||0)+(offhandItem(p).knifeBonus||0)+(hasRelic(p,'lens')?1:0)}
const stats092=getStats;getStats=function(p){let a=stats092(p);a.dmg+=offhandItem(p).knifeBonus||0;return a};
function strengthBadge(p){return `<div class="campsection"><strong>Fuerza de equipo: ${strengthUsed(p)} / ${strengthTotal(p)}</strong><small> · ${strengthFree(p)} libre(s) · arma ${pieceCost55(p,'weapon',p.weapon)} · armadura ${pieceCost55(p,'armor',p.gear?.armor??1)} · auxiliar ${pieceCost55(p,'offhand',gearValue(p,'offhand'))}. Desequipar devuelve los puntos.</small>${Object.keys(p.legacy55||{}).length?'<small>Las piezas de tu partida anterior conservan su coste hasta que las cambies.</small>':''}</div>`}

const oldGearControls092=gearControls;gearControls=function(p){return oldGearControls092(p).replace(/^.*?(?=<h3 style="margin-top:10px">Reliquias)/s,'');};
canUpgrade=function(){return false};
const oldExtra092=equipmentExtra;equipmentExtra=function(p,id,creation){let w=WEAP[p.weapon],off=offhandItem(p);return `<small>${esc(w[4])} · ${armText(p)}</small><label>Mano secundaria<select data-offhand="${id}" ${w[3]===2?'disabled':''}>${Object.entries(OFFHAND).map(([k,v])=>`<option value="${k}" ${off===v?'selected':''} ${!canOffhand(p,k)?'disabled':''}>${v.name} · F ${v.req||0}${equipmentText(v.attrs)?' · '+equipmentText(v.attrs):''}</option>`).join('')}</select></label><small>${w[3]===2?'Esta arma ocupa ambas manos.':esc(off.desc)}</small>${strengthBadge(p)}`};
bindEquipmentExtra=function(creation){document.querySelectorAll('[data-offhand]').forEach(e=>e.onchange=()=>{let p=creation?draft[+e.dataset.offhand]:state.party.find(a=>a.id===e.dataset.offhand);if(p&&canOffhand(p,e.value))p.offhand=e.value;if(creation)setup();else{save();camp()}})};
const oldSetup092=setup;setup=function(){draft.forEach(p=>{normalizeEquipment(p);trimWisdom(p)});oldSetup092()};
const oldInit092=initState;initState=function(x){if(!x)return x;let first=!x.strength092;if(first){let refund=0;for(let p of x.party){for(let k of ['weaponLevels','armorLevels']){for(let n of Object.values(p.gear?.[k]||{})){if(Number.isInteger(n)&&n>0)refund+=6*n+2*n*(n-1)}if(p.gear)p.gear[k]={};}normalizeEquipment(p);}x.gold=(x.gold??24)+refund;x.strength092=true;if(refund)x.log.unshift('Se devuelven '+refund+' monedas por las mejoras de equipo antiguas.');}x=oldInit092(x);for(let p of x.party){normalizeEquipment(p);let st=getStats(p);p.hp=Math.min(p.hp,st.hp);p.fv=Math.min(p.fv,st.fv);if(x.phase==='battle'&&first){p.armorDur=Math.min(p.armorDur,maxDur35(p,st.dur));p.armorBroken=st.dur>0&&p.armorDur===0;p.armor=p.armorDur?st.armor:0;p.actions=Math.min(p.actions,st.actions);}}return x};
const oldDescription092=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){let text=oldDescription092(p,k,n);if(FIXED_WEAPON_SKILLS.has(k)||['vortex','windcut','airzone','airblast','tidal','geyser','quake','incinerate','lash','wounds','corona','bloodcorrupt','drain'].includes(k))text+=' · Arma y Fuerza: +'+skillPower(p,k)+' (no aumenta sanación).';return text};

// 0.9.3 · Equipo al final de la ficha; alternativas con costes y ventajas reales.
const weaponBalance093={
0:[2,'Sin efectos adicionales.'],1:[2,'A distancia: movimiento +1. +1 daño exclusivo de habilidades.'],2:[4,'Sin efectos adicionales.'],3:[1,'A distancia: movimiento +1. Exclusiva de Encantadores. +1 daño exclusivo de habilidades.'],4:[1,'A distancia: movimiento +1. +1 daño exclusivo de habilidades.'],5:[1,'+2 daño en críticos básicos.'],6:[1,'Ataque básico ignora 1 de protección.'],7:[3,'Alcance cuerpo a cuerpo de 2 casillas.'],8:[3,'Alcance: movimiento +3.'],9:[2,'+2 Agilidad; primer ataque básico del turno +1 daño.'],10:[3,'+2 Suerte; alcance movimiento +2.'],11:[2,'+3 Maestría; alcance movimiento +1.']};
const spellOnly093={1:1,3:1,4:1};
for(let i=0;i<WEAP.length;i++){const f=weaponFamily(i),tier=WEAP[i][1]-WEAP[f][1];/* base rows may already be changed; derive tier by name instead */const t=WEAP[i][0].endsWith('Mk II')?2:WEAP[i][0].endsWith('Mk I')?1:0;const b=weaponBalance093[f];if(b){WEAP[i][1]=b[0]+t;WEAP[i][4]=b[1];}}
// Higher raw damage, but worse magic: a distinct melee build, not a free upgrade.
for(let t=0;t<=2;t++){let i=WEAP.length;WEAP.push(['Cuchilla de demolición'+(t?' Mk '+(t===1?'I':'II'):''),3+t,1,1,'+1 daño básico frente al machete, pero −2 daño de arma en habilidades.']);WREQ.push(t);WEAPON_FAMILY.push(i-t);}
spellOnly093[WEAP.length-3]=-2;
function basicWeaponPower(p){return (WEAP[p.weapon]?.[1]||0)+(offhandItem(p).knifeBonus||0)+(hasRelic(p,'lens')?1:0)}
function spellAdjustment(p){return spellOnly093[weaponFamily(p.weapon)]||0}
// El tipo de la técnica determina el aporte, independientemente de la distancia al blanco.
function strengthHit(p){return Math.floor(effectiveAttr(p,0)/3)}
function contactSkill(k){return ['enHarpoon','disarm','bladeStorm','baExecute','bindVines','tearFlesh','vine','gold','charge','pummel','knockdown','lowKick','strike','rage','scratch','lash','waterlash','hydraulic','stonehit','eartharmor','crush','stomp','acOmni'].includes(k)||EV_MELEE.includes(k)||AC_MELEE.includes(k)}
function contactBasic(p){return !!(p.tiger||p.bear||p.wolf||WEAP[p.weapon][2]===1)}
function scaleArm(n,close){return close?n:Math.floor(n/2)}
function armContribution(p,close,spell=false){
 const lens=Number(hasRelic(p,'lens'));
 const raw=basicWeaponPower(p)-lens+(spell?spellAdjustment(p):0)+weaponDamageBonus(p);
 return scaleArm(Math.max(0,raw),close)+lens
}
function physicalBase(p,close){return getStats(p).unarmed+armContribution(p,close)}
weaponPower=function(p,k=null){return armContribution(p,contactSkill(k),true)};
function skillPower(p,k){return weaponPower(p,k)+(contactSkill(k)?strengthHit(p):0)}
function armText(p){return 'Arma en habilidades: +'+weaponPower(p,'strike')+' cuerpo a cuerpo / +'+weaponPower(p)+' a distancia'}

for(const a of ARM){if(a.name.startsWith('Chaleco reforzado')){a.req++;}if(a.name.startsWith('Abrigo de exploración')){a.dur=Math.max(1,a.dur-1);}}
// Append new grades only. Equipment indices are part of saved campaigns.
const maxGear54=10,marks54=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI'];
const families54=[...new Set(WEAPON_FAMILY)];
for(const family of families54){
 const [name,damage,range,hands,description]=WEAP[family];
 const base=WREQ[family];
 const last=Math.max(...WREQ.filter((_,i)=>weaponFamily(i)===family));
 for(let req=last+1;req<=maxGear54;req++){
  const i=WEAP.length,tier=req-base;
  WEAP.push([name+' Mk '+marks54[tier],damage+tier,range,hands,description]);
  WREQ.push(req);WEAPON_FAMILY.push(family);
  if(WEAPON_ATTRS[family])WEAPON_ATTRS[i]={...WEAPON_ATTRS[family]};
 }
}
for(const base of ARM.slice(1,baseArmors092)){
 const models=ARM.filter(a=>a===base||a.name.startsWith(base.name+' Mk '));
 const last=models.reduce((a,b)=>a.req>b.req?a:b);
 for(let req=last.req+1;req<=maxGear54;req++){
  const extra=req-last.req,tier=2+extra;
  const attrs=last.attrs?Object.fromEntries(Object.entries(last.attrs).map(([k,v])=>[k,v+extra])):undefined;
  ARM.push({...last,name:base.name+' Mk '+marks54[tier],req,price:last.price+8*extra,
    armor:last.armor?last.armor+Math.floor(extra/2):0,dur:last.dur+2*extra,attrs});
 }
}
for(const key of ['shield','knife','focus','manual','cell']){
 const original=OFFHAND[key];
 for(let req=4;req<=21;req++){
  const tier=req-1,item={name:original.name+' Mk '+marks54[tier],req};
  if(key==='shield'){
   item.block=req;item.desc='Bloquea '+req+' de daño del primer golpe que atraviese la armadura cada ronda.';
  }else if(key==='knife'){
   item.knifeBonus=req;item.desc='+'+req+' daño de ataques y habilidades.';
  }else{
   const i=Object.keys(original.attrs)[0];
   item.attrs={[i]:original.attrs[i]+tier};item.desc=equipmentText(item.attrs)+'.';
  }
  OFFHAND[key+tier]=item;
 }
}
const costs55=[0,1,3,5,7,10,12,15,17,20,22,25,27,30,32,35,37,40,42,45,47,50];
const oldCost55={weapon:WREQ.slice(),armor:ARM.map(a=>a.req),offhand:Object.fromEntries(Object.entries(OFFHAND).filter(([,a])=>a.req<=10).map(([k,a])=>[k,a.req]))};
function pieceCost55(p,slot,value){
 const old=p?.legacy55?.[slot];
 if(old!==undefined&&String(old)===String(value)&&Object.hasOwn(oldCost55[slot],value))return oldCost55[slot][value];
 return slot==='weapon'?WREQ[value]||0:slot==='armor'?ARM[value]?.req||0:OFFHAND[value]?.req||0
}
function migrate55(game){
 if(!game||game.scale55||!Array.isArray(game.party))return game;
 for(const p of game.party.concat(Array.isArray(game.enemies)?game.enemies:[])){
  if(!p||typeof p!=='object')continue;
  const legacy={};
  for(const [slot,v] of Object.entries({weapon:p.weapon,armor:p.gear?.armor,offhand:p.offhand})){
   const old=oldCost55[slot][v];
   if(Number.isInteger(old)&&old!==costs55[old])legacy[slot]=v
  }
  if(Object.keys(legacy).length)p.legacy55=legacy
 }
 game.scale55=true;return game
}
function extend55(){
 for(const family of families54){
  const [name,damage,range,hands,description]=WEAP[family];
  for(let grade=11;grade<costs55.length;grade++){
   const j=WEAP.length,tier=grade-WREQ[family];
   WEAP.push([name+' Mk '+marks54[tier],damage+tier,range,hands,description]);
   WREQ.push(grade);WEAPON_FAMILY.push(family);
   if(WEAPON_ATTRS[family])WEAPON_ATTRS[j]={...WEAPON_ATTRS[family]}
  }
 }
 for(const base of ARM.slice(1,baseArmors092)){
  const last=ARM.find(a=>a.req===10&&a.name.startsWith(base.name+' Mk '));
  const start=marks54.indexOf(last.name.split(' Mk ')[1]);
  for(let grade=11;grade<costs55.length;grade++){
   const extra=grade-10;
   const attrs=last.attrs?Object.fromEntries(Object.entries(last.attrs).map(([k,v])=>[k,v+extra])):undefined;
   ARM.push({...last,name:base.name+' Mk '+marks54[start+extra],req:grade,price:last.price+8*extra,
    armor:last.armor?last.armor+Math.floor((extra+(start%2))/2):0,dur:last.dur+2*extra,attrs})
  }
 }
 for(let i=0;i<WREQ.length;i++)WREQ[i]=costs55[WREQ[i]];
 for(const a of ARM)a.req=costs55[a.req];
 for(const item of Object.values(OFFHAND))item.req=costs55[item.req]
}
extend55();
const armorBuckets55=new Map(costs55.map(n=>[n,ARM.flatMap((a,i)=>a.req===n?[i]:[])]));

let armorPage54=0;
function armorStore54(card){
 const pages=costs55.map(n=>`<button type="button" data-store54="${n}" class="${armorPage54===n?'selected':''}" aria-pressed="${armorPage54===n}">${n} F</button>`).join('');
 const rows=ARM.map((a,i)=>i&&a.req===armorPage54?card('armor',i,a.name,
  [`Protección ${a.armor}`,`Durabilidad ${a.dur}`,`Fuerza ${a.req}`,a.actions?'Acciones '+(a.actions>0?'+':'')+a.actions:'',equipmentText(a.attrs)].filter(Boolean).join(' · '),
  a.price,state.stock.armor.includes(i)):'').join('');
 return `<div class="gear-filters" aria-label="Fuerza de la armadura">${pages}</div><div class="shopgrid">${rows}</div>`
}

const gearPickerState={};
function gearSlotInfo(p,slot,value){if(slot==='weapon'){let w=WEAP[value],q={...p,weapon:+value,offhand:'none',gear:{...p.gear,relics:[]}};return {name:w[0],cost:WREQ[value]||0,detail:`+${scaleArm(w[1],w[2]===1)} básico · ${armText(q)} · ${w[3]} mano(s)`,extra:[w[4],equipmentText(WEAPON_ATTRS[value])].filter(Boolean).join(' · ')}}if(slot==='armor'){let a=ARM[value];return {name:a.name,cost:a.req,detail:`Protección ${a.armor} · Durabilidad ${a.dur}`,extra:[a.actions?(a.actions>0?'+':'')+a.actions+' acción por turno':'',equipmentText(a.attrs)].filter(Boolean).join(' · ')||'Sin efectos adicionales.'}}let o=OFFHAND[value];return {name:o.name,cost:o.req||0,detail:o.desc,extra:''}}
function gearValue(p,slot){return slot==='weapon'?p.weapon:slot==='armor'?p.gear.armor:(WEAP[p.weapon][3]===2?'none':p.offhand||'none')}
function gearLegal(p,slot,v,creation){if(slot==='weapon')return canWeapon(p,+v);if(slot==='armor')return canArmor(p,+v)&&(creation||state.stock.armor.includes(+v));return canOffhand(p,v)}
function equipmentPicker(p,id,creation){const key=(creation?'s':'c')+id,ui=gearPickerState[key]||{},slot=ui.slot;let html=`<div class="campsection gear-picker"><h3>${creation?'Último paso · Equipamiento':'Equipamiento'}</h3>${strengthBadge(p)}<small>Selecciona una pieza para cambiarla. El coste de Fuerza se comparte entre las tres ranuras.</small>`;for(let k of ['armor','weapon','offhand']){let v=gearValue(p,k),a=gearSlotInfo(p,k,v),locked=k==='offhand'&&WEAP[p.weapon][3]===2;html+=`<button type="button" class="gear-summary ${slot===k?'selected':''}" data-gear-open="${key},${k}" ${locked?'disabled':''} aria-expanded="${slot===k}"><span><small>${{armor:'Armadura',weapon:'Arma principal',offhand:'Mano secundaria'}[k]}</small><strong>${esc(locked?'Ocupada por arma de dos manos':a.name)}</strong><small>${esc(a.detail)}</small></span><b>${pieceCost55(p,k,v)} F ${slot===k?'▴':'▾'}</b></button>`;if(slot!==k||locked)continue;let hands=ui.hands??(k==='weapon'?WEAP[p.weapon][3]:1),cost=ui.cost??a.cost;let entries=k==='weapon'?WEAP.map((_,i)=>i).filter(i=>weaponClassOK(p,i)&&WEAP[i][3]===hands):k==='armor'?ARM.map((_,i)=>i):Object.keys(OFFHAND);const costOf=i=>k==='weapon'?WREQ[i]:k==='armor'?ARM[i].req:OFFHAND[i].req;let costs=[...new Set(entries.map(costOf))].sort((a,b)=>a-b);if(!costs.includes(cost))cost=costs[0];html+=`<div class="gear-options">${k==='weapon'?`<div class="gear-filters">${[1,2].map(n=>`<button type="button" data-gear-hands="${key},${n}" class="${hands===n?'selected':''}">${n===1?'Una mano':'Dos manos'}</button>`).join('')}</div>`:''}<div class="gear-filters">${costs.map(n=>`<button type="button" data-gear-cost="${key},${n}" class="${cost===n?'selected':''}">${n} F</button>`).join('')}</div><div class="gear-list">${entries.filter(i=>costOf(i)===cost).map(i=>{let o=gearSlotInfo(p,k,i),allowed=gearLegal(p,k,i,creation),owned=k!=='armor'||creation||state.stock.armor.includes(+i);return `<button type="button" data-gear-pick="${key},${k},${i}" class="gear-choice ${String(i)===String(v)?'selected':''}" ${allowed?'':'disabled'}><strong>${esc(o.name)}${String(i)===String(v)?' ✓':''}</strong><small>${esc(o.detail)}</small>${o.extra?`<small>${esc(o.extra)}</small>`:''}${!owned?'<small>Disponible en el mercader</small>':!allowed?'<small>Fuerza insuficiente</small>':''}</button>`}).join('')||'<small>No hay modelos de esta categoría.</small>'}</div></div>`;}return html+`<div class="stats" style="margin-top:8px"><span>Daño básico ${getStats(p).dmg}</span><span>${armText(p)}</span><span>P/D ${getStats(p).armor}/${getStats(p).dur}</span></div></div>`}
const oldBind093=bindEquipmentExtra;bindEquipmentExtra=function(creation){oldBind093(creation);const rerender=()=>{if(creation)setup();else{save();camp()}};const find=k=>creation?draft[+k.slice(1)]:state.party.find(p=>p.id===k.slice(1));function bind(attr,fn){document.querySelectorAll('[data-gear-'+attr+']').forEach(e=>e.onclick=()=>fn(e.getAttribute('data-gear-'+attr).split(',')))}bind('open',([key,slot])=>{let p=find(key),old=gearPickerState[key];gearPickerState[key]=old?.slot===slot?{}:{slot,cost:gearSlotInfo(p,slot,gearValue(p,slot)).cost,hands:WEAP[p.weapon][3]};rerender()});bind('hands',([key,n])=>{let u=gearPickerState[key];u.hands=+n;u.cost=+n-1;rerender()});bind('cost',([key,n])=>{gearPickerState[key].cost=+n;rerender()});bind('pick',([key,slot,v])=>{let p=find(key);if(!p||!gearLegal(p,slot,v,creation))return;if(slot==='weapon'){p.weapon=+v;if(WEAP[p.weapon][3]===2)p.offhand='none'}else if(slot==='armor')p.gear.armor=+v;else p.offhand=v;if(p.legacy55)for(const k of Object.keys(p.legacy55))if(gearValue(p,k)!==p.legacy55[k])delete p.legacy55[k];gearPickerState[key]={};rerender()})};
const init093=initState;initState=function(x){if(!x)return x;const old=!x.balance093,prev=x.party.map(p=>({armor:p.gear?.armor,weapon:p.weapon,off:p.offhand}));x=init093(x);x.stock.armor=[...new Set([...x.stock.armor,...ARM.keys()].filter(i=>ARM[i]&&(x.stock.armor.includes(i)||ARM[i].req===0)))];if(old){for(let i=0;i<x.party.length;i++){let p=x.party[i],st=getStats(p);if(p.gear.armor!==prev[i].armor||p.weapon!==prev[i].weapon||p.offhand!==prev[i].off)x.log.unshift(p.name+' · Equipo ajustado al nuevo presupuesto de Fuerza.');p.saves=Math.min(p.saves,st.saves);if(x.phase==='battle'){p.armorDur=Math.min(p.armorDur,maxDur35(p,st.dur));p.armorBroken=st.dur>0&&p.armorDur===0;p.armor=p.armorDur?st.armor:0;p.actions=Math.min(p.actions,st.actions);}}x.balance093=true;}return x};

// 0.9.4 · Familiares frágiles y sobreesfuerzo por FV faltante.
const oldDef094=skillDef;skillDef=function(p,k){const v=oldDef094(p,k);if(!v||p.cls!=='conjurador'||!k.startsWith('familiar_'))return v;const f=CJ_SPEC[k.slice(9)];if(!f)return v;const bonus=Math.max(0,rank(p,k)-1)+conjMastery(p),guard=k==='familiar_earth'&&earthRank(p,'earthGuardian')?p.level:0;return [v[0],v[1],v[2],2,CJ_FAMILIAR_PASSIVE[k.slice(9)]+' · '+(f.hp+bonus+guard)+' PS · '+(f.dmg+bonus)+' daño. Sin FV suficiente puede invocar un demonio hostil. Al inicio de cada turno necesita 1 FV disponible para mantenerse.'];};
const oldInit094=initState;initState=function(x){x=oldInit094(x);if(!x)return x;if(!x.balance094){for(const f of x.fam||[]){const p=x.party.find(p=>p.id===f.owner),v=CJ_SPEC[f.element];if(!p||p.cls!=='conjurador'||!v||f.herbal||f.hydraHead)continue;const bonus=Math.max(0,rank(p,'summon')-1)+conjMastery(p),guard=f.element==='earth'&&earthRank(p,'earthGuardian')?p.level:0;f.max=v.hp+bonus+guard;f.hp=Math.min(f.hp,f.max);f.dmg=v.dmg+bonus;}x.balance094=true;}return x;};

// 0.9.5 · Mantenimiento de las criaturas de Barión por voluntad disponible.
function conjMaintenanceUnits(p,game=state){
 if(!p||p.cls!=='conjurador'||!game)return [];
 // Preserve the main familiar before heads; stable array order preserves oldest heads.
 return (game.fam||[]).filter(f=>f.owner===p.id&&!f.herbal&&!f.spider&&alive(f)).sort((a,b)=>Number(!!(a.hydraHead||a.distExtra))-Number(!!(b.hydraHead||b.distExtra)));
}
function maintainConjurations(p,game=state){
 if(!alive(p)||p.cls!=='conjurador'||game?.phase!=='battle')return 0;
 const units=conjMaintenanceUnits(p,game),capacity=Math.max(0,Math.floor(p.fv||0));
 const lost=units.slice(capacity);
 for(const f of lost){f.hp=0;log(f.name+' de '+p.name+' desaparece por falta de Voluntad para mantener la invocación.');}
 if(lost.some(f=>f.id===p.headChosen))p.headChosen=null;
 return lost.length;
}
function conjMaintenanceBadge(p){
 if(!alive(p)||p.cls!=='conjurador'||state?.phase!=='battle')return '';
 const count=conjMaintenanceUnits(p).length;if(!count)return '';
 const st=getStats(p),next=Math.min(st.fv,p.fv+st.regen),risk=Math.max(0,count-next);
 return `<span class="badge ${risk?'chaos-mark':''}" title="Cada criatura exige 1 FV disponible al inicio de tu próximo turno, después de la regeneración. No consume FV. Se conserva primero el familiar principal.">Invocaciones: ${count} · FV al inicio: ${next}${risk?' · En riesgo: '+risk:''}</span>`;
}

// 0.9.6 · Mantenimiento de Herbal mediante Voluntad disponible.
function maintainHerbal(p,game=state){
 if(!alive(p)||p.cls!=='aruspice'||game?.phase!=='battle')return 0;
 const f=activeHerbal(p,game);if(!f||p.fv>=1)return 0;
 f.hp=0;game.log.unshift('La Herbal de '+p.name+' se marchita por falta de Voluntad.');game.log=game.log.slice(0,70);lastFlower(f,game);return 1;
}
function herbalMaintenanceBadge(p){
 const f=activeHerbal(p);if(!f)return '';
 const st=getStats(p),photo=talRank(p,'photosynthesis')&&distance(p,f)===1?1:0,next=Math.min(st.fv,p.fv+st.regen+photo),risk=next<1;
 return ` <span class="badge ${risk?'chaos-mark':'herb-info'}" title="Herbal necesita 1 FV disponible al inicio del turno tras Espíritu y Fotosíntesis. No consume FV.">✿ Herbal: ${distance(p,f)}/${herbalLimit(p)} cas. · FV al inicio: ${next}${risk?' · En riesgo':''}</span>`;
}

// 0.10.4 · Coste de Voluntad por rango de habilidad.
function rankedFVCost(p,k,n){if(k==='enImprove')return 2;if(k==='enHeavy')return 6-(n||rank(p,k)||1);if(k==='enFlare')return 1;if(k==='enMissile')return 2;if(gear38(k))return 1;if(EN37.includes(k))return 3;if(robot35(k))return 2;if(isShot33(k))return S[k][3];if(k==='enSuper'||k==='enSkate')return 1;if(k==='evDivine'||k==='evFinal')return 6-(n||rank(p,k)||1);if(new26.includes(k))return S[k][3];if(BA25.includes(k)||k==='heavyShot')return 3;if(barbarianSkills.includes(k))return 1;
 if(k==='bloodPrice')return 1;const key=['waterArmLash','headLash'].includes(k)?'waterlash':k;
 const base=S[key]?.[3]||0;
 const r=n??(rank(p,key)||1);
 return base>0?base+Number(r>=3)+Number(r>=5):0;
}
const oldRankedDef097=skillDef;
skillDef=function(p,k){
 const d=oldRankedDef097(p,k);if(k==="bloodPrice")return d;if(!d||!d[3])return d;
 // A zero cost from Fluidez, Magia rápida or Corriente persistente stays zero.
 return [d[0],d[1],d[2],['waterArmLash','headLash'].includes(k)?rankedFVCost(p,k):d[3]+Number(rank(p,k)>=3)+Number(rank(p,k)>=5),d[4]];
};

// 0.10.4 · Arrojadizas y bolsas de reposición por encuentro.
for(const [k,v] of Object.entries(THROW_ITEMS)){
 S[v.skill]=['Lanzar '+v.name.toLowerCase(),'enemy',1+v.range,0,ITEMS[k].desc];
 RANGE_RULES[v.skill]={move:1,bonus:v.range,perRank:0};
}
S.collectStones=['Recoger piedras','self',0,0,'Recoge 5 piedras. Consume una acción.'];
RANGE_RULES.throwConj={move:1,bonus:1,perRank:0};
function bagLevel(p,k){const v=p.ammoBags?.[k];return Number.isInteger(v)?Math.max(0,Math.min(v,AMMO_BAGS[k].counts.length-1)):0}
function startingAmmo(p,k){if(k==='tomahawk')return 0;return AMMO_BAGS[k].counts[bagLevel(p,k)]}
function refillAmmo(p){p.inventory??={};for(const k of Object.keys(THROW_ITEMS))p.inventory[k]=startingAmmo(p,k)}
function bagsUnlocked(game=state){return !!game&&(game.stage>0||['victory','won'].includes(game.phase))}
const ammoInit098=initState;initState=function(x){x=ammoInit098(x);if(!x)return x;for(const p of x.party){p.ammoBags??={};for(const k of Object.keys(AMMO_BAGS)){p.ammoBags[k]=bagLevel(p,k);p.inventory[k]??=k==='knife'?5:0}}return x};
const ammoImport098=validImport;validImport=function(x){return ammoImport098(x)&&x.party.every(p=>p.ammoBags===undefined||(p.ammoBags&&typeof p.ammoBags==='object'&&!Array.isArray(p.ammoBags)&&Object.entries(p.ammoBags).every(([k,n])=>Object.hasOwn(AMMO_BAGS,k)&&Number.isInteger(n)&&n>=0&&n<AMMO_BAGS[k].counts.length)))};
function dexBonus(p){return Math.floor(effectiveAttr(p,9)/2)}
function ammoDamage(p,k,direct=true){return weapon32(p,'enDrive')+(k==='throwStone'?combatRank(p,'baStone'):0)+(direct?general58(p)+dexBonus(p)+battlePresence(p):0)+scaleArm((WEAP[p.weapon]?.[1]||0)+weaponDamageBonus(p),false)+(k==='throwConj'?(p.conjured?.conjknives?.[0]||2):THROW_ITEMS[THROW_SKILLS[k]].bonus)}
function ammoRange(p,k){return (aim44?.ammo?aim44.extra:0)+tier40(weapon32(p,'enDrive'))+getStats(p).move+(k==='throwConj'?1:THROW_ITEMS[THROW_SKILLS[k]].range)}
function canThrow(p,k){return personalUsable(p)&&(p.actions>0||evBonus(p,k))&&(k==='throwConj'?!!p.conjured?.conjknives?.length:(p.inventory?.[THROW_SKILLS[k]]||0)>0)}
function gatheredAmmo(p){
 const rank=!scavenger(p)?0:hasTalent(p,'baScavenge4')?4:hasTalent(p,'baScavenge3')?3:hasTalent(p,'baScavenge2')?2:1;
 const loot=[{stone:5},{stone:7},{stone:10,knife:2},{stone:5,knife:5,shuriken:2},{stone:5,knife:5,shuriken:3,tomahawk:1}][rank];
 const names={stone:'piedras',knife:'cuchillos',shuriken:'shurikens',tomahawk:'tomahawk'};
 const parts=Object.entries(loot).map(([k,n])=>n+' '+names[k]);
 return {loot,label:parts.join(', ').replace(/, ([^,]+)$/,' y $1')}
}
function collectStones(){let p=current();if(!canUseSkill(p,'collectStones'))return;const {loot,label}=gatheredAmmo(p);
 for(const [k,n] of Object.entries(loot))p.inventory[k]=(p.inventory[k]||0)+n;
 evPay(p,'collectStones');log(p.name+' recoge '+label+'.');
 if(scavenger(p)&&!p.baScavenged){
  p.baScavenged=true;grantPhysical(p);
  log(p.name+' · Rebuscar permite una acción física adicional este turno.')
 }
 selected='move';save();render()}
const ammoDef098=skillDef;skillDef=function(p,k){if(k==='collectStones'){
 let d=[...S[k]];
 if(scavenger(p))d[4]='Recoge '+gatheredAmmo(p).label+' por 1 acción.'+(!p.baScavenged?' Rebuscar concede una acción física adicional este turno.':'');
 d[4]+=(physicalFor(p,k)?' Usa 1 acción física.':' Puede usar una acción física.');return d
}if(k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)){let item=THROW_SKILLS[k],count=k==='throwConj'?(p.conjured?.conjknives?.length||0):(p.inventory?.[item]||0),actual=k==='throwKnife'&&!count&&p.conjured?.conjknives?.length?'throwConj':k;return [k==='throwConj'?'Lanzar cuchillo conjurado':S[k][0],'enemy',ammoRange(p,actual),0,`${ammoDamage(p,actual)} daño · ${count||(actual==='throwConj'?p.conjured?.conjknives?.length||0:0)} disponibles · ${physicalFor(p,k)?'1 acción física':'1 acción'}.`]}return ammoDef098(p,k)};
const ammoCan098=canUseSkill;canUseSkill=function(p,k){if(k==='collectStones')return personalUsable(p)&&(p.actions>0||!!physicalFor(p,k));if(k==='throwKnife')return canThrow(p,k)||canThrow(p,'throwConj');if(k==='throwConj'||Object.hasOwn(THROW_SKILLS,k))return canThrow(p,k);return ammoCan098(p,k)};
const ammoValid098=valid;valid=function(p,k,x,y){if(k==='collectStones')return canUseSkill(p,k)&&at(x,y)===p;if(k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)){let t=at(x,y);return canThrow(p,k)&&!!t&&alive(t)&&t.id.startsWith('e')&&distance(p,t)<=ammoRange(p,k)}return ammoValid098(p,k,x,y)};
const ammoAct098=act;act=function(x,y){let p=current(),k=selected;if(k==='collectStones'){if(valid(p,k,x,y))collectStones();return}if(k!=='throwConj'&&!Object.hasOwn(THROW_SKILLS,k))return ammoAct098(x,y);if(!valid(p,k,x,y))return;let t=at(x,y),n=Math.max(0,ammoDamage(p,k)+takeCry(p)-distDamageCut(p)),item=THROW_SKILLS[k];if(k==='throwConj')p.conjured.conjknives.shift();else p.inventory[item]--;evPay(p,k);powerProgress(p,k);let d=strike38(p,t,n+ecoRecover(p)+rawFlesh(p));log(p.name+' · '+(k==='throwConj'?'Cuchillo conjurado':THROW_ITEMS[item].name)+': '+d+' daño a '+t.name+'.');selected='move';check();save();render()};
const ammoItemUse098=itemUse;itemUse=function(k){if(Object.hasOwn(THROW_ITEMS,k)){let p=current(),skill=THROW_ITEMS[k].skill;if(!canThrow(p,skill))return;selected=skill;render();return}return ammoItemUse098(k)};
const ammoNew098=newEncounter;newEncounter=function(){for(const p of state.party)refillAmmo(p);return ammoNew098()};
function bagShopHTML(){let p=purchaseTarget(),open=bagsUnlocked();return `<h2 style="margin-top:16px">Bolsas de arrojadizas</h2><p class="muted">Mejoras permanentes de ${esc(p.name)}. Reponen la munición al empezar cada combate; no se acumulan los sobrantes. ${open?'Compra los niveles en orden.':'Se desbloquean tras superar el primer encuentro.'}</p><div class="shopgrid">${Object.entries(AMMO_BAGS).map(([k,b])=>{let l=bagLevel(p,k),price=b.prices[l],max=price===undefined;return `<div class="shopitem"><h3>${b.name}</h3><p class="muted">Nivel ${l}/${b.prices.length} · ${b.counts[l]} por combate${max?'':' → '+b.counts[l+1]}</p><div class="flex between"><span class="gold">${max?'Máximo':'◈ '+price}</span><button data-bag="${k}" ${!open||max||state.gold<price?'disabled':''}>${max?'Completa':l?'Mejorar':'Comprar'}</button></div></div>`}).join('')}</div>`}
function buyAmmoBag(k){if(!Object.hasOwn(AMMO_BAGS,k)||!bagsUnlocked()||!['camp','victory','lost'].includes(state.phase))return;let p=purchaseTarget(),l=bagLevel(p,k),price=AMMO_BAGS[k].prices[l];if(price===undefined||state.gold<price)return;p.ammoBags??={};p.ammoBags[k]=l+1;state.gold-=price;log(p.name+' mejora '+AMMO_BAGS[k].name+' al nivel '+(l+1)+'.');save();camp()}
const ammoDesc098=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){if(k==='conjknives')return `Entrega un cuchillo temporal a un aliado o a ti mismo. Daño del arma principal del destinatario +${CJ_ITEMS.conjknives.value+n-1}; alcance movimiento +1. Una vez por combate; consume una acción al lanzar.`;return ammoDesc098(p,k,n)};

// 0.10.4 · Salvaje: proyectiles elegidos, toxinas y criaturas temporales.
const WILD_SKILLS=['arachbomb','corrosive','neurotoxin','parasite'];
const WILD_BLADES=['poisonblade','corrosive','neurotoxin'];
const WILD_AMMO=['throwKnife','throwConj','throwShuriken','throwDisc','throwTomahawk'];
CJ_SPEC.wild={name:'Salvaje',skill:'poisonblade',familiar:'Escarabajo espinoso',icon:'🪲',hp:1,dmg:1,move:2,range:1};
CJ_FAMILIAR_PASSIVE.wild='Espinas: devuelve 1 daño a quien le inflija daño, incluso si muere.';
TAL.wild=['Especialización en Salvaje','Desbloquea Arma envenenada I gratis; puedes mejorarla con Sabiduría.'];
Object.assign(S,{poisonblade:['Arma envenenada','enemy',2,1,'Arrojadiza con filo, +1 daño y Veneno.'],arachbomb:['Aracnobomba','enemy',3,1,'Proyectil ácido e invocación temporal. Una vez por turno.'],corrosive:['Filo corrosivo','enemy',2,1,'Arrojadiza con filo, +2 daño, destruye 3 durabilidad. Una vez por turno.'],neurotoxin:['Toxina paralizante','enemy',2,1,'Arrojadiza con filo; tres cargas de Neurotoxina aturden. Una vez por turno.'],parasite:['Parásito','enemy',2,1,'Daño diferido e invocación al morir. Una vez por turno.'],familiar_wild:['Invocar Escarabajo espinoso','empty',2,2,CJ_FAMILIAR_PASSIVE.wild]});
RANGE_RULES.familiar_wild={move:1,bonus:1,perRank:1};RANGE_RULES.arachbomb={move:1,bonus:2,perRank:1};RANGE_RULES.parasite={move:1,bonus:1,perRank:1};
for(const k of WILD_BLADES)RANGE_RULES[k]={move:1,bonus:1};
FIXED_WEAPON_SKILLS.add('arachbomb');
const WILD_TAL={wildToxic:['Toxicidad','+1 daño por carga de Veneno.','Máximo de 4 cargas por objetivo y Zahorí.'],wildIntox:['Intoxicación','Críticos de Arma envenenada aplican 2 cargas.','Aplican 3 cargas.'],wildWound:['Herida infectada','Arrojadizas con filo contra un objetivo envenenado: +1 daño.','+nivel +1 daño.'],wildProlif:['Proliferación arácnida','Aracnobomba invoca 2 arañas.','Invoca 3 arañas.'],wildBite:['Mordedura venenosa','Las arañas aplican una carga de Veneno si causan daño.'],wildSpines:['Espinas tóxicas','+1 daño de espinas del escarabajo.','También aplica una carga de Veneno.'],wildShell:['Caparazón','+2 PS máximos al escarabajo.','También reduce en 1 el daño recibido.'],wildDecay:['Descomposición','Filo corrosivo destruye 2 durabilidad adicionales.','Si rompe la armadura, +nivel de daño.'],wildSpread:['Contagio','Al morir un enemigo, transmite una carga de tu Veneno a sus vecinos.','Transmite todas sus cargas.'],wildNeuro:['Neurotoxicidad','Toxina paralizante: +1 daño por carga de Veneno del objetivo.','Sus críticos aplican 2 cargas de Neurotoxina.'],wildHatch:['Eclosión','50 % de invocar una araña si tu Veneno mata al objetivo.','Probabilidad del 100 %.'],wildSecrete:['Secreción tóxica','Primera arrojadiza ordinaria con filo del turno aplica Veneno al acertar.','También la segunda.'],wildPersist:['Veneno persistente','El primer tic de Veneno por objetivo no consume carga.','Tampoco el segundo.'],wildSupply:['Provisión salvaje','Conjurar cuchillos crea 4 cuchillos en vez de 1.','Puedes elegir crear 2 shurikens en su lugar.'],wildSwarm:['Enjambre','Ataques directos contra enemigos adyacentes a una araña propia: +1 daño.','El daño adicional es igual a tu nivel.']};
for(const [k,v] of Object.entries(WILD_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];}
function wildRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'wild')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const wildOpts=talentOptions;talentOptions=function(p){let a=wildOpts(p);return p.cls==='conjurador'&&hasTalent(p,'wild')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(WILD_TAL).flatMap(k=>WILD_TAL[k][2]?[k,k+'2']:[k])):a};
const wildTalCheck=canTalent;canTalent=function(p,k){let base=k.replace(/2$/,'');if(Object.hasOwn(WILD_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'wild')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base));return wildTalCheck(p,k)};
function wildAmmoCount(p,k){return k==='throwConj'?(p.conjured?.conjknives?.length||0):(p.inventory?.[THROW_SKILLS[k]]||0)}
function wildAmmoOptions(p){return WILD_AMMO.filter(k=>wildAmmoCount(p,k)>0)}
function wildAmmoName(k){return k==='throwConj'?'Cuchillo conjurado':THROW_ITEMS[THROW_SKILLS[k]]?.name||''}
let wildChoice=null,wildSupplyChoice=null,wildEnemyPhase=false,wildPeriodic=false,wildPoisonKiller=null;
function wildSelected(p){return WILD_AMMO.includes(wildChoice)&&wildAmmoCount(p,wildChoice)>0?wildChoice:null}
function wildPoisonTotal(t){return Object.values(t.wildPoison||{}).reduce((sum,v)=>sum+v.count,0)}
function wildNeuroTotal(t){return Object.values(t.wildNeuro||{}).reduce((sum,v)=>sum+v,0)}
function wildPoisonAdd(p,t,count=1){if(!alive(t)||!p||!hasTalent(p,'wild'))return;let cap=3+Number(wildRank(p,'wildToxic')===2),all=t.wildPoison??={},v=all[p.id]??={count:0,ticks:0};v.count=Math.min(cap,v.count+count);v.power=rank(p,'poisonblade')+Number(wildRank(p,'wildToxic')>0);log(t.name+' · Veneno ×'+v.count+' ('+p.name+').')}
function wildSwarm(p,t){let r=wildRank(p,'wildSwarm');return r&&state.fam.some(f=>f.spider&&f.owner===p.id&&alive(f)&&distance(f,t)<=1)?(r===2?p.level:1):0}
function wildWound(p,t){let r=wildRank(p,'wildWound');return r&&wildPoisonTotal(t)?(r===2?p.level+1:1):0}
function wildBladeBase(p,k,a,t=null){return ammoDamage(p,a,false)+(k==='poisonblade'?1:k==='corrosive'?2:0)+(t?wildWound(p,t):0)+(k==='neurotoxin'&&t&&wildRank(p,'wildNeuro')?wildPoisonTotal(t):0)}
function wildBladePreview(p,k,a){return wildBladeBase(p,k,a)+skill58(p)+Math.max(0,rank(p,k)-1)+(!echoMagic&&hasTalent(p,'power')?2*echoRank(p,'power'):0)+(p.empower||0)+(p.boost||0)}
function wildConsume(p,a){if(a==='throwConj')p.conjured.conjknives.shift();else p.inventory[THROW_SKILLS[a]]--;}
function wildArmorInit(t){if(t.id.startsWith('e')&&t.armorDur===undefined)t.armorDur=t.armor>0?2*t.armor+1:0;}
function wildCorrode(p,t,n){wildArmorInit(t);let before=t.armorDur||0;if(!before||!t.armor)return 0;let cut=Math.min(before,n+2+(wildRank(p,'wildDecay')?2:0));t.armorDur-=cut;log(t.name+' pierde '+cut+' durabilidad por Filo corrosivo.');if(!t.armorDur){t.armor=0;log(t.name+' · armadura destruida.');return wildRank(p,'wildDecay')===2?p.level:0}return 0;}
function wildSpiderCells(x,y){return Array.from({length:9},(_,i)=>({x:x+i%3-1,y:y+Math.floor(i/3)-1})).filter(c=>free(c.x,c.y)).sort((a,b)=>distance(a,{x,y})-distance(b,{x,y}));}
function wildSpiderAttack(p,f){if(!alive(p)||!alive(f)||f.acted)return;let targets=state.enemies.filter(alive);if(!targets.length)return;let nearest=()=>state.enemies.filter(alive).sort((a,b)=>distance(f,a)-distance(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0],t=nearest();if(distance(f,t)>1){let c=familiarDestination(f,targets);if(c){f.x=c.x;f.y=c.y;f.moved=true;}}t=nearest();f.acted=true;if(!t||distance(f,t)>1)return;let prevPeriod=wildPeriodic,prevKiller=wildPoisonKiller;wildPeriodic=false;wildPoisonKiller=null;let v;try{v=damage(t,1)}finally{wildPeriodic=prevPeriod;wildPoisonKiller=prevKiller}log(f.name+' inflige '+v+' daño a '+t.name+'.');if(v>0&&wildRank(p,'wildBite'))wildPoisonAdd(p,t);}
function wildSpawn(p,x,y,count=1,center=false){if(!alive(p))return 0;let made=0;for(let i=0;i<count;i++){let c=wildSpiderCells(x,y).find(c=>center||distance(c,{x,y})===1);if(!c)break;state.wildSpiderSerial=(state.wildSpiderSerial||0)+1;let f={id:'fs'+p.id+'_'+state.wildSpiderSerial,owner:p.id,name:'Araña de ácido',icon:'🕷️',spider:true,manual:true,x:c.x,y:c.y,hp:1,max:1,dmg:1,move:2,range:1,armor:0,acted:false,moved:false};state.fam.push(f);made++;log(p.name+' invoca una araña temporal.');if(wildEnemyPhase||current()!==p)wildSpiderAttack(p,f);}return made;}
function wildDeath(t){if(!t.id.startsWith('e')||alive(t)||t.wildDeathDone)return;t.wildDeathDone=true;for(const [id,v] of Object.entries(t.wildPoison||{})){const p=state.party.find(a=>a.id===id);if(!alive(p))continue;let r=wildRank(p,'wildSpread');if(r)for(const e of state.enemies.filter(e=>alive(e)&&distance(e,t)<=1))wildPoisonAdd(p,e,r===2?v.count:1);if(wildPoisonKiller?.id===id&&wildPoisonKiller?.target===t&&wildRank(p,'wildHatch')&&Math.random()<(wildRank(p,'wildHatch')===2?1:.5))wildSpawn(p,t.x,t.y,1,true);}if(t.wildParasite){let p=state.party.find(a=>a.id===t.wildParasite.owner);if(alive(p))wildSpawn(p,t.x,t.y,1,true);delete t.wildParasite;}}
const wildDamage=damage;damage=function(t,n,ignore=0){let was=alive(t);wildArmorInit(t);let had=was&&t.id.startsWith('e')&&t.armor>0&&t.armorDur>0&&n>0&&!wildPeriodic;let v=wildDamage(t,n,ignore);if(had&&!t.dodged){t.armorDur=Math.max(0,t.armorDur-1);if(!t.armorDur){t.armor=0;log(t.name+' · armadura rota.');}}if(was&&!alive(t))wildDeath(t);return v;};
const wildHurt=hurt;hurt=function(p,t,base,ignore=0,magic=true,ability=magic,recordHit=null){return wildHurt(p,t,base+wildSwarm(p,t),ignore,magic,ability,recordHit)};
const wildAreaDamage=airDamage;airDamage=function(p,t,n,label){let direct=['Ciclón','Explosión de aire','Maremoto','Terremoto','Géiser','Corte de viento','Corte de viento · copia'].includes(label);return wildAreaDamage(p,t,n+(direct?wildSwarm(p,t):0),label)};
const wildBearReduction=earthBearReduction;earthBearReduction=function(f){return wildBearReduction(f)+(f?.element==='wild'&&wildRank(state?.party?.find(p=>p.id===f.owner),'wildShell')===2?1:0)};
function wildSpinesAttack(e,f,v){if(v<=0||f.element!=='wild'||!alive(e))return;let p=state.party.find(a=>a.id===f.owner),r=wildRank(p,'wildSpines');let d=damage(e,1+Number(r>0));log(e.name+' recibe '+d+' daño de las espinas del escarabajo.');if(r===2)wildPoisonAdd(p,e);}
function wildEndEffects(t){if(!alive(t))return;for(const [id,v] of Object.entries(t.wildPoison||{})){if(!alive(t))break;let p=state.party.find(a=>a.id===id);let old=wildPoisonKiller,period=wildPeriodic;wildPoisonKiller={id,target:t};wildPeriodic=true;let d;try{d=damage(t,v.count*v.power,t.armor||0);}finally{wildPoisonKiller=old;wildPeriodic=period;}log(t.name+' · Veneno ×'+v.count+': '+d+' daño.');let ticks=t.wildPoisonTicks??={};ticks[id]=(ticks[id]||0)+1;v.ticks=ticks[id];if(v.ticks>wildRank(p,'wildPersist'))v.count--;if(v.count<=0)delete t.wildPoison[id];}if(alive(t)&&t.wildParasite){let v=t.wildParasite,old=wildPeriodic;wildPeriodic=true;try{let d=damage(t,v.damage,t.armor||0);log(t.name+' · Parásito: '+d+' daño.');}finally{wildPeriodic=old;}delete t.wildParasite;}}
const wildClawEnd=clawEnd;clawEnd=function(t){wildClawEnd(t);wildEndEffects(t);};
const wildPurge=conjPurge;conjPurge=function(t){wildPurge(t);if(t.id.startsWith('p')){t.wildPoison={};t.wildNeuro={};delete t.wildParasite;}};
const wildCheck=check;check=function(){if(state?.phase==='battle'){for(const t of state.enemies)if(!alive(t))wildDeath(t);for(const f of state.fam)if(f.spider&&!alive(state.party.find(p=>p.id===f.owner)))f.hp=0;}return wildCheck()};
const wildDescription=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){switch(k){case'poisonblade':return `Elige un proyectil con filo. Daño habitual +${n} + Astucia; aplica Veneno (${n+Number(wildRank(p,'wildToxic')>0)} por carga).`;case'arachbomb':return `${n+1} daño base + arma y Astucia; invoca ${1+wildRank(p,'wildProlif')} araña(s) temporal(es). Una vez por turno.`;case'corrosive':return `Elige un proyectil con filo. Daño habitual +${n+1} + Astucia; destruye ${n+2+(wildRank(p,'wildDecay')?2:0)} durabilidad antes del golpe. Una vez por turno.`;case'neurotoxin':return `Elige un proyectil con filo. Daño habitual +${n-1} + Astucia; 3 cargas de Neurotoxina aturden. Una vez por turno.`;case'parasite':return `${n+1} daño base + arma al final del siguiente turno enemigo. Si muere con Parásito, nace una araña. Una vez por turno; uno por objetivo.`;case'conjknives':if(wildRank(p,'wildSupply'))return `Entrega 4 cuchillos temporales de daño arma +${n+1}${wildRank(p,'wildSupply')===2?' o 2 shurikens de daño arma +4':''} al aliado elegido. Una vez por combate.`;}return wildDescription(p,k,n)};
const wildDef=skillDef;skillDef=function(p,k){let d=wildDef(p,k);if(WILD_BLADES.includes(k)){let a=selected===k?wildSelected(p):null,opts=wildAmmoOptions(p);return [d[0],d[1],a?ammoRange(p,a):Math.max(0,...opts.map(x=>ammoRange(p,x))),d[3],skillDescription(p,k)+(a?' · '+wildAmmoName(a)+' · '+wildBladePreview(p,k,a)+' daño antes de protección':'')];}if(WILD_SKILLS.includes(k))return [d[0],d[1],d[2],d[3],skillDescription(p,k)];if(k==='familiar_wild'&&wildRank(p,'wildShell')){let b=Math.max(0,rank(p,k)-1)+conjMastery(p);return [d[0],d[1],d[2],d[3],CJ_FAMILIAR_PASSIVE.wild+' · '+(3+b)+' PS · '+(1+b)+' daño. Requiere 1 FV disponible para mantenerlo.'];}return d};
const wildCan=canUseSkill;canUseSkill=function(p,k){if(WILD_BLADES.includes(k)||WILD_SKILLS.includes(k)){if(!personalUsable(p)||p.actions<1||p.cls!=='conjurador'||!hasTalent(p,'wild')||!rank(p,k))return false;if(k!=='poisonblade'&&p.used?.[k])return false;if(WILD_BLADES.includes(k)&&!wildAmmoOptions(p).length)return false;}return wildCan(p,k)};
const wildValid=valid;valid=function(p,k,x,y){if(WILD_BLADES.includes(k)){let a=wildSelected(p),t=at(x,y);return !!a&&canUseSkill(p,k)&&alive(t)&&t.id.startsWith('e')&&distance(p,t)<=ammoRange(p,a);}if(k==='parasite'&&at(x,y)?.wildParasite)return false;if(k==='conjknives'&&wildRank(p,'wildSupply')===2&&!['knife','shuriken'].includes(wildSupplyChoice))return false;return wildValid(p,k,x,y)};
const wildAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(WILD_BLADES.includes(k)){let a=wildSelected(p);if(!a)return;let b=wildBladeBase(p,k,a,t);wildConsume(p,a);if(k!=='poisonblade')p.used[k]=true;if(k==='corrosive')b+=wildCorrode(p,t,rank(p,k));let crit=(p.attacks+1)%st.critEvery===0;let v=hurt(p,t,b);if(v>0&&alive(t)){if(k==='poisonblade')wildPoisonAdd(p,t,crit?1+wildRank(p,'wildIntox'):1);if(k==='neurotoxin'){let all=t.wildNeuro??={};all[p.id]=(all[p.id]||0)+(crit&&wildRank(p,'wildNeuro')===2?2:1);if(all[p.id]>=3){all[p.id]-=3;earthControl(t,'stun',1);log(t.name+' · Neurotoxina: aturdido.');}else log(t.name+' · Neurotoxina ×'+all[p.id]);}}return;}if(k==='arachbomb'){p.used[k]=true;hurt(p,t,2);wildSpawn(p,x,y,1+wildRank(p,'wildProlif'));return;}if(k==='parasite'){p.used[k]=true;t.wildParasite={owner:p.id,damage:rank(p,k)+1+weaponPower(p)+(p.castBonus||0)};log(t.name+' recibe Parásito.');return;}if(k==='conjknives'&&wildRank(p,'wildSupply')){p.conjuredUsed??={};p.conjuredUsed[k]=true;if(wildRank(p,'wildSupply')===2&&wildSupplyChoice==='shuriken'){t.inventory??={};t.inventory.shuriken=(t.inventory.shuriken||0)+2;log(p.name+' entrega 2 shurikens a '+t.name+'.');}else{t.conjured??={};(t.conjured.conjknives??=[]).push(...Array(4).fill(CJ_ITEMS.conjknives.value+rank(p,k)-1));log(p.name+' entrega 4 cuchillos conjurados a '+t.name+'.');}return;}wildAdvanced(p,k,t,x,y,st);if(k==='familiar_wild'&&wildRank(p,'wildShell')){let f=familiarOf(p);if(f){f.hp+=2;f.max+=2;}}};
const wildAct=act;act=function(x,y){let p=current(),k=selected;if(WILD_AMMO.includes(k)&&valid(p,k,x,y)){let t=at(x,y),n=Math.max(0,ammoDamage(p,k)+takeCry(p)+wildWound(p,t)+wildSwarm(p,t)-distDamageCut(p));wildConsume(p,k);evPay(p,k);powerProgress(p,k);let v=strike38(p,t,n+rawFlesh(p));log(p.name+' · '+wildAmmoName(k)+': '+v+' daño a '+t.name+'.');let r=wildRank(p,'wildSecrete');p.talTurn??={};p.talTurn.wildThrows=(p.talTurn.wildThrows||0)+1;if(v>0&&p.talTurn.wildThrows<=r)wildPoisonAdd(p,t);selected='move';check();save();render();return;}return wildAct(x,y)};
const wildBegin=beginTurn;beginTurn=function(p){wildEnemyPhase=false;if(p)for(const f of state.fam)if(f.spider&&f.owner===p.id&&alive(f)){f.hp=0;log(f.name+' de '+p.name+' desaparece al comenzar su turno.');}wildChoice=null;wildSupplyChoice=null;return wildBegin(p)};
const wildEnd=endTurn;endTurn=function(){if(state?.phase==='battle'&&!current()?.windPending){let p=current();if(alive(p))for(const f of state.fam.filter(f=>f.spider&&f.owner===p.id&&alive(f)))wildSpiderAttack(p,f);}return wildEnd()};
const wildRound=enemyRound;enemyRound=function(){wildEnemyPhase=true;try{return wildRound()}finally{wildEnemyPhase=false}};
const wildInit=initState;initState=function(x){x=wildInit(x);if(x){x.wildSpiderSerial??=0;for(const e of x.enemies||[])wildArmorInit(e);}return x};
const wildNew=newEncounter;newEncounter=function(){state.wildSpiderSerial=0;wildChoice=null;wildSupplyChoice=null;return wildNew()};
const wildRender=render;render=function(){wildRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current();for(const b of document.querySelectorAll('[data-skill]')){let k=b.dataset.skill;if(WILD_BLADES.includes(k)||(k==='conjknives'&&wildRank(p,'wildSupply')===2)){b.onclick=()=>{wildChoice=null;wildSupplyChoice=null;selected=k;render()};}}let panel=document.createElement('section'),content='';panel.className='panel';if(WILD_BLADES.includes(selected)){content='<div class="eyebrow">Salvaje · elige la munición</div><small>Elige primero el proyectil y después el enemigo. Las piedras no se pueden impregnar.</small>'+wildAmmoOptions(p).map(k=>`<button class="skill ${wildChoice===k?'selected':''}" data-wild-ammo="${k}"><strong>${wildAmmoName(k)} · ×${wildAmmoCount(p,k)}</strong><small>${wildBladePreview(p,selected,k)} daño directo base · alcance ${ammoRange(p,k)}</small></button>`).join('');if(!wildSelected(p))$('#app .status small').textContent='Elige la munición antes de seleccionar un objetivo.';}else if(selected==='conjknives'&&wildRank(p,'wildSupply')===2){content='<div class="eyebrow">Provisión salvaje · elige qué crear</div>'+['knife','shuriken'].map(k=>`<button class="skill ${wildSupplyChoice===k?'selected':''}" data-wild-supply="${k}">${k==='knife'?'4 cuchillos conjurados':'2 shurikens'}</button>`).join('');if(!wildSupplyChoice)$('#app .status small').textContent='Elige la munición que quieres entregar.';}if(content){panel.innerHTML=content;let right=$('.right');right.insertBefore(panel,right.firstElementChild);panel.querySelectorAll('[data-wild-ammo]').forEach(b=>b.onclick=()=>{wildChoice=b.dataset.wildAmmo;render()});panel.querySelectorAll('[data-wild-supply]').forEach(b=>b.onclick=()=>{wildSupplyChoice=b.dataset.wildSupply;render()});}for(const t of state.enemies.filter(alive)){let tile=document.querySelector(`[data-x="${t.x}"][data-y="${t.y}"]`),effects=[wildPoisonTotal(t)?'Veneno ×'+wildPoisonTotal(t):'',wildNeuroTotal(t)?'Neurotoxina ×'+wildNeuroTotal(t):'',t.wildParasite?'Parásito':'',t.armorDur?'Armadura '+t.armor+' / durabilidad '+t.armorDur:''].filter(Boolean);if(tile&&effects.length){tile.title+=' · '+effects.join(' · ');if(wildPoisonTotal(t)||wildNeuroTotal(t)||t.wildParasite){let token=tile.querySelector('.token'),chip=document.createElement('em');chip.className='effect-chip';chip.style.cssText='background:#456d24;bottom:2px;top:auto';chip.textContent=[wildPoisonTotal(t)?'V'+wildPoisonTotal(t):'',wildNeuroTotal(t)?'N'+wildNeuroTotal(t):'',t.wildParasite?'P':''].filter(Boolean).join(' ');token?.append(chip);}}}let spiders=state.fam.filter(f=>f.spider&&f.owner===p.id&&alive(f));if(spiders.length){let b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Salvaje · Arañas temporales ×${spiders.length}</div><small>1 PS y 1 daño cada una. Actúan automáticamente al terminar el turno; desaparecen al comenzar el siguiente. Sin coste de mantenimiento.</small>`;$('.right').insertBefore(b,$('.right').lastElementChild);}};

// 0.10.4 · Normalidad: supresión, disipación y erosión de Voluntad.
const NORMAL_SKILLS=['purge','banish','nullmagic','interference','inhibition'];
const NORMAL_ALL=['protoray',...NORMAL_SKILLS];
CJ_SPEC.normality.skill='protoray';
TAL.normality=['Especialización en Normalidad','Desbloquea Protorayo I gratis; puedes mejorarlo con Sabiduría.'];
CJ_FAMILIAR_PASSIVE.normality='Mordedura neutralizadora: reduce 1 daño mágico hasta el siguiente turno del Zahorí. Talentos permiten purgar y anular magia.';
S.familiar_normality[4]=CJ_FAMILIAR_PASSIVE.normality;
Object.assign(S,{protoray:['Protorayo','enemy',2,1,'Daño, daño extra contra barreras y −2 sanación recibida. Erosión de voluntad permite destruir 1 FV por turno.'],purge:['Purgar','any',2,1,'Disipa un efecto mágico; contra invocaciones enemigas inflige daño.'],banish:['Desterrar','enemy',2,2,'Destruye una invocación mágica enemiga. Una vez por combate.'],nullmagic:['Anulación mágica','enemy',2,2,'Impide usar magia hasta tu próximo turno. Una vez por combate.'],interference:['Interferencia','enemy',2,1,'Aumenta el coste de magia enemigo hasta tu próximo turno. Una vez por turno.'],inhibition:['Inhibición','enemy',3,1,'Daño y marca que castiga la próxima magia enemiga. Una vez por turno.']});
for(const k of NORMAL_ALL)RANGE_RULES[k]={move:1,bonus:k==='inhibition'?2:1,perRank:1};
for(const k of ['protoray','purge','inhibition'])FIXED_WEAPON_SKILLS.add(k);
const NORMAL_TAL={normErosion:['Erosión de voluntad','Protorayo destruye 1 FV del enemigo, como máximo una vez por turno del Zahorí.'],normNeutral:['Neutralización','Protorayo: +2 daño adicional contra barreras.','Reduce la sanación recibida en 3 en vez de 2.'],normRupture:['Ruptura mágica','Anulación mágica: 2 usos por combate.','3 usos por combate.'],normExorcism:['Exorcismo','Desterrar: 2 usos por combate.','3 usos por combate.'],normRejection:['Rechazo','Inhibición activada: +nivel de daño.','También aplica la reducción de sanación de Protorayo.'],normPurify:['Purificación','Purgar elimina hasta 2 efectos.','Elimina hasta 3.'],normRestore:['Restablecimiento','Purgar un perjuicio de un aliado le restaura 1 FV.','Restaura 2 FV.'],normResist:['Resistencia mágica','Reduce 1 daño mágico recibido.','Reduce 2 daño mágico recibido.'],normInduce:['Inestabilidad inducida','Sobreesfuerzo bajo Interferencia: 2 daño adicional.','Daño adicional igual a nivel +2.'],normDemat:['Desmaterialización','Protorayo: +nivel de daño a invocaciones.','Purgar también obtiene este daño adicional.'],normDispel:['Disipación','Primer Purgar gratis en FV por combate.','También el segundo.'],normFangs:['Colmillos purificadores','El zorro elimina un efecto mágico beneficioso al acertar.','También causa +nivel de daño contra invocaciones.'],normBite:['Mordedura anuladora','Una vez por combate, ordena al zorro anular la magia con su próximo ataque.']};
for(const [k,v] of Object.entries(NORMAL_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];}
function normRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'normality')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const normOptions=talentOptions;talentOptions=function(p){let a=normOptions(p);return p.cls==='conjurador'&&hasTalent(p,'normality')&&!(p.level===1&&!p.id)&&!needsTempest(p)?a.concat(Object.keys(NORMAL_TAL).flatMap(k=>NORMAL_TAL[k][2]?[k,k+'2']:[k])):a};
const normTalent=canTalent;canTalent=function(p,k){let base=k.replace(/2$/,'');if(Object.hasOwn(NORMAL_TAL,base))return p.cls==='conjurador'&&hasTalent(p,'normality')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,base));return normTalent(p,k)};
function normOwner(id){return state.party.find(p=>p.id===id)}
function normMax(t,key){return Math.max(0,...Object.values(t?.[key]||{}).map(v=>typeof v==='number'?v:0))}
function normSet(t,key,p,n){(t[key]??={})[p.id]=n;}
function normSummon(t){return !!(t&&(t.demon||t.summoned||t.magicalSummon||t.herbal||t.hydraHead||t.spider||t.element))}
function normEnemy(t){return !!t?.id?.startsWith('e')}
function normShield(t){return (t.shield||0)>0||(t.magicBarrier||0)>0;}
function normHealCut(p){return normRank(p,'normNeutral')===2?3:2}
function normFV(t){return Math.max(0,t.fv||0)}
function normInitEnemy(e,stage){e.maxFV??=stage>0?2:0;e.fv??=e.maxFV;}
function normDrain(p,t){if(!normRank(p,'normErosion'))return; p.talTurn??={};if(p.talTurn.protorayDrain||!normFV(t))return; p.talTurn.protorayDrain=true;t.fv--;spent57(t);log(t.name+' pierde 1 FV por Protorayo.');}
function normCharges(p,k){return (p.normUsed?.[k]||0)}
function normLimit(p,k){return 1+normRank(p,k==='banish'?'normExorcism':'normRupture')}
function normFree(p,k){return k==='purge'&&normCharges(p,k)<normRank(p,'normDispel')}
function normMagic(p,k){return ['link','waterArmLash','headLash','windcopy'].includes(k)||((S[k]?.[3]||0)>0&&!['charge','rage','jet','turret','pulse','overload'].includes(k))}
function normBlocked(p,k){return normMagic(p,k)&&normMax(p,'normNull')>0;}
function normEffectOptions(t,ally){let a=[];const add=(k,label,reset)=>{let v=t[k];if(typeof v==='number'?v>0:typeof v==='boolean'?v:Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:!!v)a.push({k,label,clear:()=>{t[k]=reset;}})};
const map=(k,label)=>{for(const id of Object.keys(t[k]||{}))a.push({k:k+':'+id,label:label+(Object.keys(t[k]).length>1?' ('+id+')':''),clear:()=>delete t[k][id]});};
if(ally){for(const [k,label] of [['immolation','Inmolación'],['phoenixBurn','Quemadura del león'],['incineration','Incinerar'],['ignition','Ignición'],['arrivalBurn','Ascua'],['wildPoison','Veneno'],['wildNeuro','Neurotoxina'],['calm','Calma'],['normHeal','Sanación reducida'],['normWeak','Mordedura neutralizadora'],['normNull','Anulación mágica'],['normInterf','Interferencia'],['normMark','Inhibición']])map(k,label);add('wildParasite','Parásito',null);add('distortionMarks','Marcas de Disformidad',0);add('corrupt','Maldición',0);if(t.normRootMagic&&t.root){a.push({k:'root',label:'Inmovilización mágica',clear:()=>{t.root=0;t.normRootMagic=false;}});}add('sealed','Supresión mágica',0);add('fury','Furia',false);}else{for(const [k,label] of [['shield','Barrera mágica'],['magicBarrier','Barrera mágica especial'],['empower','Potenciación'],['boost','Potenciación ofensiva'],['earthGuard','Armadura terrestre'],['earthFort','Fortificación mágica']])add(k,label,0);add('renew','Renovar',[]);add('rejuv','Rejuvenecimiento',[]);add('seed','Semilla vital',null);map('thorns','Espinas mágicas');}
return a;}
let normChoice=null,normTarget=null,normContext=null;
function normPurge(p,t,keys){let opts=normEffectOptions(t,!normEnemy(t)),chosen=keys?opts.filter(o=>keys.includes(o.k)):opts.slice(0,1+normRank(p,'normPurify'));let removed=0;for(const o of chosen){if(o.clear()===false)continue;removed++;log(t.name+' · Purgar elimina '+o.label+'.');}if(removed&&!normEnemy(t)&&normRank(p,'normRestore')){let before=t.fv||0;t.fv=Math.min(getStats(t).fv,before+normRank(p,'normRestore'));log(t.name+' recupera '+(t.fv-before)+' FV.');}return removed;}
const normCan=canUseSkill;canUseSkill=function(p,k){if(normBlocked(p,k))return false;if(NORMAL_ALL.includes(k)){if(!personalUsable(p)||p.actions<1||p.cls!=='conjurador'||!hasTalent(p,'normality')||!rank(p,k))return false;if(['interference','inhibition'].includes(k)&&p.used?.[k])return false;if(['banish','nullmagic'].includes(k)&&normCharges(p,k)>=normLimit(p,k))return false;}return normCan(p,k)};
const normValid=valid;valid=function(p,k,x,y){if(NORMAL_ALL.includes(k)){let t=at(x,y);if(!canUseSkill(p,k)||!alive(t)||distance(p,t)>abilityRange(p,k)+(aim44?.extra||0))return false;if(k==='purge')return (normEnemy(t)||t.id.startsWith('p'))&&(normEnemy(t)&&normSummon(t)||normEffectOptions(t,!normEnemy(t)).length>0);if(k==='banish')return normEnemy(t)&&normSummon(t);return normEnemy(t);}return normValid(p,k,x,y)};
const normDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){switch(k){case'protoray':return `${n+1} daño base + arma y Astucia; +${n+2+(normRank(p,'normNeutral')?2:0)} contra barreras mágicas. −${normHealCut(p)} sanación recibida hasta tu próximo turno.${normRank(p,'normErosion')?' Erosión de voluntad: destruye 1 FV como máximo una vez por turno.':''}`;case'purge':return `Elimina hasta ${1+normRank(p,'normPurify')} efecto(s) mágico(s) elegido(s). Contra invocaciones enemigas: ${3+2*n} daño base + arma y Astucia. ${normFree(p,k)?'Próximo uso gratuito en FV.':''}`;case'banish':return `Destruye instantáneamente una invocación enemiga. Usos ${normCharges(p,k)}/${normLimit(p,k)} por combate.`;case'nullmagic':return `Impide lanzar magia hasta tu próximo turno. Usos ${normCharges(p,k)}/${normLimit(p,k)} por combate.`;case'interference':return `Coste de magia enemigo +${1+Number(n>=3)+Number(n>=5)} FV hasta tu próximo turno. Una vez por turno.`;case'inhibition':return `${n+1} daño base + arma y Astucia; próxima magia del objetivo provoca ${n+2+(normRank(p,'normRejection')?p.level:0)} daño. Una vez por turno.`;}return normDesc(p,k,n)};
const normDef=skillDef;skillDef=function(p,k){let d=normDef(p,k);if(!d)return d;let cost=normFree(p,k)?0:d[3];if(normMagic(p,k)&&!['link','windcopy','headLash','waterArmLash'].includes(k))cost+=normMax(p,'normInterf');if(NORMAL_ALL.includes(k))return [d[0],d[1],d[2],cost,skillDescription(p,k)];return cost===d[3]?d:[d[0],d[1],d[2],cost,d[4]];};
function normTrigger(t,deficit=0){for(const [id,m] of Object.entries(t.normMark||{})){delete t.normMark[id];if(!alive(t))break;let p=normOwner(id);let old=normContext;normContext=null;try{let v=damage(t,m.damage);log(t.name+' · Inhibición: '+v+' daño.');}finally{normContext=old;}if(m.heal&&alive(t))normSet(t,'normHeal',{id},m.heal);}if(deficit>0&&alive(t))for(const id of Object.keys(t.normInterf||{})){let p=normOwner(id),r=normRank(p,'normInduce');if(r){let old=normContext;normContext=null;try{let v=damage(t,r===2?p.level+2:2);log(t.name+' · Inestabilidad inducida: '+v+' daño.');}finally{normContext=old;}}}}
const normSpend=spend;spend=function(p,k){let magic=normMagic(p,k),cost=skillDef(p,k)[3],free=normFree(p,k)||!!p.empower;let deficit=magic&&!free?Math.max(0,cost-p.fv):0;normSpend(p,k);if(magic)normTrigger(p,deficit);};
const normAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(!NORMAL_ALL.includes(k))return normAdvanced(p,k,t,x,y,st);let n=rank(p,k)||1;p.normUsed??={};p.normUsed[k]=normCharges(p,k)+1;switch(k){case'protoray':{let extra=normShield(t)?n+2+(normRank(p,'normNeutral')?2:0):0;if(normSummon(t)&&normRank(p,'normDemat'))extra+=p.level;hurt(p,t,2+extra);if(alive(t)&&!t.dodged){normSet(t,'normHeal',p,normHealCut(p));normDrain(p,t);}return;}case'purge':if(normEnemy(t)&&normSummon(t))hurt(p,t,4+n+(normRank(p,'normDemat')===2?p.level:0));else normPurge(p,t,normChoice);return;case'banish':t.hp=0;log(p.name+' destierra a '+t.name+'.');return;case'nullmagic':normSet(t,'normNull',p,1);log(t.name+' no puede usar magia hasta el siguiente turno de '+p.name+'.');return;case'interference':p.used[k]=true;normSet(t,'normInterf',p,1+Number(n>=3)+Number(n>=5));log(t.name+' · Interferencia: +'+normMax(t,'normInterf')+' FV de coste.');return;case'inhibition':p.used[k]=true;hurt(p,t,2);if(alive(t)&&!t.dodged)(t.normMark??={})[p.id]={damage:n+2+(normRank(p,'normRejection')?p.level:0),heal:normRank(p,'normRejection')===2?normHealCut(p):0};return;}};
const normDamage=damage;damage=function(t,n,ignore=0){if(normContext&&normContext!==t){n=Math.max(0,n-normMax(normContext,'normWeak')-normRank(t,'normResist'));}return normDamage(t,n,ignore)};
const normAct=act;act=function(x,y){let p=current(),k=selected,t=at(x,y);if(k==='purge'&&valid(p,k,x,y)&&!normSummon(t)){let opts=normEffectOptions(t,!normEnemy(t));if(opts.length>1&&normTarget!==t.id){normTarget=t.id;normChoice=opts.slice(0,1+normRank(p,'normPurify')).map(o=>o.k);render();return;}if(normTarget!==t.id){normChoice=null;normTarget=null;}else if(!normChoice?.length)return;}let prior=normContext;if(normMagic(p,k))normContext=p;try{return normAct(x,y)}finally{normContext=prior;normChoice=null;normTarget=null;}};
const normHit=familiarOnHit;familiarOnHit=function(f,t){if(f.element!=='normality')return normHit(f,t);let p=normOwner(f.owner);if(!p||!alive(t))return;normSet(t,'normWeak',p,1);if(normRank(p,'normFangs')){let a=normEffectOptions(t,false)[0];if(a){a.clear();log(f.name+' purga '+a.label+' de '+t.name+'.');}if(normRank(p,'normFangs')===2&&normSummon(t))damage(t,p.level);}if(p.normBiteReady&&!p.normBiteUsed&&alive(t)){p.normBiteReady=false;p.normBiteUsed=true;normSet(t,'normNull',p,1);log(f.name+' · Mordedura anuladora.');}};
const normBegin=beginTurn;beginTurn=function(p){if(p){for(const t of [...state.party,...state.enemies,...state.fam])for(const k of ['normHeal','normWeak','normNull','normInterf'])if(t[k])delete t[k][p.id];}return normBegin(p)};
function normEnemyCast(e){if(e.owner57||spent57(e))return false;if(state.stage<=0||state.round%3!==0||e.sealed||normMax(e,'normNull'))return false;normInitEnemy(e,state.stage);let cost=1+normMax(e,'normInterf'),deficit=Math.max(0,cost-e.fv);e.fv=Math.max(0,e.fv-cost);spent57(e);normTrigger(e,deficit);if(deficit&&alive(e)){let v=damage(e,deficit);log(e.name+' · Sobreesfuerzo: '+v+' daño.');}return alive(e);}
function normEnemyDamage(e,t,n,magic){
 if(e.ai62&&distance(e,t)===1){
 n+=trait62(e,'Segar');
 if(!magic&&e.super62){delete e.super62;n*=3}
 }
 n=critical52(e,n);let prior=normContext;normContext=magic?e:null;try{
 const saves=t.saves||0,v=damage(t,n);if(v&&alive(e)&&e.vamp62&&distance(e,t)===1)recover61(e,Math.floor(v/2));if(!magic)after62(e,t,v);else if(v&&alive(e)&&distance(e,t)===1&&trait62(e,"Segar"))recover61(e,1);
 if(t.dodged&&t.saves<saves&&combatRank(t,'baReflex')===2&&!t.baCounterUsed&&alive(e)){
  t.baCounterUsed=true;normContext=prior;log(t.name+' activa Superreflejos.');counterAttack(t,e,0)
 }
 if(v>0&&alive(t)&&iraRank(t)===3){
  t.attacks=(t.attacks||0)+1;
  if(t.attacks%getStats(t).critEvery===0)t.baIraCrit=(t.baIraCrit||0)+1
 }
 return v
}finally{normContext=prior;}}
const normInit=initState;initState=function(x){if(x&&!x.normality010){for(const p of x.party||[]){if(p.cls==='conjurador'&&hasTalent(p,'normality')&&p.learned?.purge){p.learned.protoray=p.learned.purge;delete p.learned.purge;}}x.normality010=true;}x=normInit(x);if(x)for(const e of x.enemies||[])normInitEnemy(e,x.stage);return x;};
const normNew=newEncounter;newEncounter=function(){for(const p of state.party){for(const k of ['normHeal','normWeak','normNull','normInterf','normMark','normRootMagic'])delete p[k];p.normUsed={};p.normBiteUsed=false;p.normBiteReady=false;}normTarget=null;normChoice=null;return normNew()};
const normRender=render;render=function(){normRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),right=$('.right');if(!p||!right)return;for(const e of state.enemies.filter(alive)){let tile=document.querySelector(`[data-x="${e.x}"][data-y="${e.y}"]`);if(tile){let info=[`FV ${normFV(e)}/${e.maxFV||0}`,normMax(e,'normHeal')?'Sanación −'+normMax(e,'normHeal'):'',normMax(e,'normNull')?'Sin magia':'',normMax(e,'normWeak')?'Daño mágico −'+normMax(e,'normWeak'):'',normMax(e,'normInterf')?'Coste mágico +'+normMax(e,'normInterf'):'',Object.keys(e.normMark||{}).length?'Inhibición':''].filter(Boolean);tile.title+=' · '+info.join(' · ');if(info.length>1){let chip=document.createElement('em');chip.className='effect-chip';chip.style.cssText='background:#657c9b;top:2px;bottom:auto';chip.textContent=info.slice(1).join(' · ');tile.querySelector('.token')?.append(chip);}}}for(const b of document.querySelectorAll('[data-skill]'))if(b.dataset.skill!=='purge'){let old=b.onclick;b.onclick=(ev)=>{normChoice=null;normTarget=null;return old?.call(b,ev)}}if(selected==='purge'&&normTarget){let t=allUnits().find(a=>a.id===normTarget);if(t){let box=document.createElement('section');box.className='panel';let opts=normEffectOptions(t,!normEnemy(t));box.innerHTML=`<div class="eyebrow">Purgar · elige hasta ${1+normRank(p,'normPurify')} efectos</div>`+opts.map((a,i)=>`<label class="itemrow"><span>${esc(a.label)}</span><input type="checkbox" data-normal-effect="${i}" ${normChoice?.includes(a.k)?'checked':''}></label>`).join('')+'<button id="normalConfirm">Confirmar Purgar</button> <button id="normalCancel">Cancelar</button>';right.prepend(box);box.querySelectorAll('[data-normal-effect]').forEach(b=>b.onchange=()=>{let k=opts[+b.dataset.normalEffect].k;normChoice=normChoice||[];if(b.checked&&normChoice.length<1+normRank(p,'normPurify'))normChoice.push(k);else if(!b.checked)normChoice=normChoice.filter(a=>a!==k);else b.checked=false;$('#normalConfirm').disabled=!normChoice.length;});$('#normalConfirm').disabled=!normChoice?.length;$('#normalConfirm').onclick=()=>act(t.x,t.y);$('#normalCancel').onclick=()=>{normTarget=null;normChoice=null;render()};}}let f=familiarOf(p);if(f?.element==='normality'&&normRank(p,'normBite')&&!p.normBiteUsed){let b=document.createElement('button');b.className='skill';b.textContent=p.normBiteReady?'Mordedura anuladora preparada · cancelar':'Preparar Mordedura anuladora';b.onclick=()=>{p.normBiteReady=!p.normBiteReady;save();render()};right.prepend(b);}};

const normChaos=applyChaos;applyChaos=function(p){let c=normContext;normContext=null;try{return normChaos(p)}finally{normContext=c}};
// 0.10.4 · Disformidad: mutaciones, corrupción progresiva e invocaciones.
const DIST_SKILLS=['chaosblast','summondemon','corruption','demonsacrifice','unstablemutation','progressivecorruption'];
const DIST_ALL=['curse',...DIST_SKILLS];
TAL.distortion=['Especialización en Disformidad','Desbloquea Deformar I gratis. Incompatible con Normalidad.'];
TAL.normality[1]+=' Incompatible con Disformidad.';
CJ_FAMILIAR_PASSIVE.distortion='Aplica una marca de Disformidad al acertar; es la única criatura que aplica marcas al atacar.';
S.familiar_distortion[4]=CJ_FAMILIAR_PASSIVE.distortion;
Object.assign(S,{curse:['Deformar','enemy',2,1,'1 daño base y una marca de Disformidad.'],chaosblast:['Descarga de caos','enemy',3,2,'3 daño base y 3 marcas. Una vez por combate.'],summondemon:['Invocar demonio','empty',2,2,'Invoca un demonio menor; necesita 1 FV disponible para mantenerse.'],corruption:['Corrupción','enemy',2,1,'2 daño base +2 por marca existente. Una vez por turno.'],demonsacrifice:['Sacrificio demoníaco','any',2,1,'Sacrifica una criatura propia y daña enemigos adyacentes. Una vez por turno.'],unstablemutation:['Mutación inestable','any',2,1,'+2 PS máximos y daño temporales a una criatura propia. Una vez por turno.'],progressivecorruption:['Corrupción progresiva','enemy',2,2,'Aplica dos marcas de Disformidad al final de cada turno del afectado. Una vez por turno.']});
for(const k of DIST_ALL)RANGE_RULES[k]={move:1,bonus:k==='chaosblast'?2:1,perRank:1};
for(const k of ['curse','chaosblast','corruption'])FIXED_WEAPON_SKILLS.add(k);
const DIST_TAL={distCrit:['Deformidad crítica','Críticos de Deformar aplican 2 marcas.','Aplican 3 marcas.'],distDegeneration:['Degeneración avanzada','Primera mutación: −2 daño.','Segunda mutación: −2 movimiento.'],distContagion:['Contaminación','Al morir un enemigo marcado, transmite 1 marca a un enemigo adyacente.','Transmite 1 a todos los adyacentes.'],distChaos:['Caos concentrado','Descarga de caos aplica 4 marcas.','También +nivel de daño.'],distDecay:['Descomposición caótica','Corrupción: +3 daño por marca.','Si mata, recupera 1 FV.'],distPersist:['Mutación persistente','La primera purga de marcas propias por enemigo falla.','También falla la segunda.'],distLegion:['Legión','Permite 2 demonios menores.','Permite 3 demonios menores.'],distSuperior:['Aberración superior','Aberración: +nivel PS máximos.','También +1 daño.'],distInfect:['Mutación infecciosa','Primer golpe de Aberración por combate aplica 2 marcas.','También el segundo.'],distOffering:['Ofrenda demoníaca','Sacrificio demoníaco: +nivel daño.','Radio de explosión +1.'],distMonster:['Monstruosidad','Mutante: +nivel PS máximos.','También +nivel daño.'],distEvolve:['Evolución aberrante','Mutación inestable dura dos turnos.','También +1 movimiento.'],distPact:['Pacto demoníaco','Primera invocación fallida por combate: demonio aliado.','También la segunda.'],distInner:['Caos interior','Deformar: +1 daño por cada 3 cargas de Inestabilidad.','+1 por cada 2 cargas.']};
for(const [k,v] of Object.entries(DIST_TAL)){TAL[k]=[v[0]+' I',v[1]];TAL[k+'2']=[v[0]+' II',v[2]];}
function distRank(p,k){return p?.cls==='conjurador'&&hasTalent(p,'distortion')?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
function distOpposed(p,k){return k==='normality'&&hasTalent(p,'distortion')||k==='distortion'&&hasTalent(p,'normality')}
const distOptions=talentOptions;talentOptions=function(p){let a=distOptions(p);if(p.cls!=='conjurador'||(p.level===1&&!p.id))return a;return a.filter(k=>!distOpposed(p,k)).concat(hasTalent(p,'distortion')&&!needsTempest(p)?Object.keys(DIST_TAL).flatMap(k=>[k,k+'2']):[])};
const distTalent=canTalent;canTalent=function(p,k){if(p.id&&distOpposed(p,k))return false;let b=k.replace(/2$/,'');if(Object.hasOwn(DIST_TAL,b))return p.cls==='conjurador'&&hasTalent(p,'distortion')&&!needsTempest(p)&&talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,b));return distTalent(p,k)};
const distSpecs=validSpecs;validSpecs=function(p){return distSpecs(p)&&!(hasTalent(p,'normality')&&hasTalent(p,'distortion'))};
function distOwner(id){return state?.party?.find(p=>p.id===id)}
function distCount(t){return Math.min(5,markCount(t))}
function distSource(t,i){return distOwner(t.distSources?.[i])}
function distDamageCut(t){return distCount(t)>=1?1+Number(distRank(distSource(t,0),'distDegeneration')>0):0}
function distMoveCut(t){return distCount(t)>=2?1+Number(distRank(distSource(t,1),'distDegeneration')===2):0}
function distBoss(t){return t.id?.startsWith('e')&&t.aberration===false}
function distOwn(p,t){return !!t&&alive(t)&&t.id.startsWith('f')&&t.owner===p.id&&!t.herbal&&!t.spider}
function distExtra(p){return state.fam.filter(f=>f.owner===p.id&&f.distExtra&&alive(f))}
function distDemons(p){return distExtra(p).filter(f=>f.distExtra==='demon')}
function distId(prefix){state.distSerial=(state.distSerial||0)+1;return prefix+state.distSerial}
function distSpawn(p,x,y,type='demon',n=1,stats=null){if(!alive(p)||!free(x,y))return null;let b=conjMastery(p),m=distRank(p,'distMonster'),hp=type==='mutant'?3+b+(m?p.level:0):2+b+n-1,dmg=type==='mutant'?2+b+(m===2?p.level:0):2+b+n-1;if(stats){hp=stats.hp+b;dmg=stats.dmg+b}let f={id:distId('fd'),owner:p.id,name:type==='mutant'?'Mutante':'Demonio menor',icon:type==='mutant'?'🧟':'👹',distExtra:type,magicalSummon:true,manual:true,x,y,hp,max:hp,dmg,move:2,range:1,armor:0,acted:false,moved:false};state.fam.push(f);log(p.name+' invoca a '+f.name+'.');return f}
function distClamp(t){if(t.id.startsWith('p')){let s=getStats(t);t.fv=Math.min(t.fv,s.fv);if(current()===t&&distCount(t)>=4)t.actions=Math.min(t.actions,s.actions);}else if(t.id.startsWith('e')){normInitEnemy(t,state.stage);t.distBaseFV??=t.maxFV;t.maxFV=Math.max(0,t.distBaseFV-Number(distCount(t)>=3));t.fv=Math.min(t.fv,t.maxFV);}}
function distTransform(p,t){if(!alive(t)||distBoss(t))return;let x=t.x,y=t.y;if(t.id.startsWith('e')){if(!alive(p))return;t.hp=0;t.wildDeathDone=true;t.distConverted=true;delete t.distProgress;let f=distSpawn(p,x,y,'mutant');if(f)log(t.name+' sufre una mutación completa y pasa al servicio de '+p.name+'.');}else if(t.id.startsWith('p')){let s=getStats(t),hp=Math.max(1,t.hp);let e={...summon53(),id:distId('eMutant'),name:'Mutante de '+t.name,x,y,hp,max:hp,dmg:Math.max(1,s.dmg),armor:0,range:1,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true,distFormer:t.id,maxFV:0,fv:0};t.hp=0;t.actions=0;t.distHostile=e.id;state.enemies.push(e);for(const f of state.fam.filter(f=>f.owner===t.id&&alive(f))){f.hp=0;if(f.herbal)lastFlower(f);}log(t.name+' se transforma en un mutante hostil al grupo.');}}
function distAdd(p,t,n=1){if(!alive(t)||!p||!t.id?.match(/^[ep]/))return 0;let added=0,limit=distBoss(t)?4:5;t.distSources??=Array(distCount(t)).fill(null);for(let i=0;i<n&&alive(t)&&distCount(t)<limit;i++){let count=distCount(t)+1;t.distortionMarks=count;t.distSources[count-1]=p.id;added++;distClamp(t);log(t.name+' · Disformidad '+count+'/5: '+['Debilitamiento','Atrofia','Degeneración','Desfiguración','Mutación completa'][count-1]+'.');if(count===5)distTransform(p,t);}return added}
function distRemove(t){let n=distCount(t);if(!n)return;let id=t.distSources?.[n-1],p=distOwner(id),r=distRank(p,'distPersist');if(t.id.startsWith('e')&&r){let a=t.distPurge??={};if((a[id]||0)<r){a[id]=(a[id]||0)+1;log(t.name+' resiste la purga de Disformidad.');return false;}}t.distortionMarks=n-1;t.distSources?.pop();distClamp(t);return true}
const distStats=getStats;getStats=function(p){let s=distStats(p),n=distCount(p);s.move=Math.max(1,s.move-distMoveCut(p));s.fv=Math.max(0,s.fv-Number(n>=3));s.actions=Math.max(1,s.actions-Number(n>=4));return s};
const distEnemyMove=enemyMove;enemyMove=function(e){return Math.max(1,distEnemyMove(e)-distMoveCut(e))};
const distEnemyDmg=normEnemyDamage;normEnemyDamage=function(e,t,n,magic){return distEnemyDmg(e,t,Math.max(0,n-distDamageCut(e)),magic)};
const distEnemyCast=normEnemyCast;normEnemyCast=function(e){return distBoss(e)&&distCount(e)>=4?false:distEnemyCast(e)};
function distProgress(t){if(!alive(t))return;for(const id of Object.keys(t.distProgress||{})){if(!alive(t))break;let p=distOwner(id);if(alive(p))distAdd(p,t,2);else delete t.distProgress[id];}}
const distClaw=clawEnd;clawEnd=function(t){distClaw(t);distProgress(t)};
const distEffects=normEffectOptions;normEffectOptions=function(t,ally){let a=distEffects(t,ally).filter(o=>o.k!=='distortionMarks');if(ally&&distCount(t))a.push({k:'distortionMarks',label:'Disformidad · elimina la última marca',clear:()=>distRemove(t)});if(ally&&Object.keys(t.distProgress||{}).length)for(const id of Object.keys(t.distProgress))a.push({k:'distProgress:'+id,label:'Corrupción progresiva',clear:()=>delete t.distProgress[id]});return a};
const distPurge=conjPurge;conjPurge=function(t){let n=distCount(t),src=t.distSources?.slice();distPurge(t);if(t.id.startsWith('p')){t.distortionMarks=n;t.distSources=src;distRemove(t);delete t.distProgress;}};
const distCan=canUseSkill;canUseSkill=function(p,k){if(DIST_ALL.includes(k)){if(!personalUsable(p)||p.actions<1||p.cls!=='conjurador'||!hasTalent(p,'distortion')||!rank(p,k)||normBlocked(p,k))return false;if(k==='chaosblast'&&p.distBlastUsed)return false;if(k==='summondemon'&&distDemons(p).length>=1+distRank(p,'distLegion'))return false;if(['corruption','demonsacrifice','unstablemutation','progressivecorruption'].includes(k)&&p.used?.[k])return false;}return distCan(p,k)};
const distValid=valid;valid=function(p,k,x,y){if(DIST_ALL.includes(k)){if(!canUseSkill(p,k)||distance(p,{x,y})>abilityRange(p,k))return false;let t=at(x,y);if(k==='summondemon')return free(x,y);if(k==='demonsacrifice'||k==='unstablemutation')return distOwn(p,t)&&(k!=='unstablemutation'||!t.distBuff);if(!alive(t)||!t.id.startsWith('e'))return false;if(k==='progressivecorruption')return !t.distProgress?.[p.id];return true;}return distValid(p,k,x,y)};
const distDesc=skillDescription;skillDescription=function(p,k,n=rank(p,k)||1){switch(k){case'curse':return `${n} daño base + arma y Astucia; aplica una marca de Disformidad. Caos interior: +${distRank(p,'distInner')?Math.floor(chaosCount(p)/(distRank(p,'distInner')===2?2:3)):0} daño.`;case'chaosblast':return `${2*n+1} daño base + arma y Astucia, ${3+Number(distRank(p,'distChaos')>0)} marcas. Una vez por combate.`;case'summondemon':return `Invoca demonio con ${n+1+conjMastery(p)} PS y daño. Máximo ${1+distRank(p,'distLegion')} simultáneos; cada uno necesita 1 FV disponible.`;case'corruption':return `${n+1} daño base + arma y Astucia; +${2+Number(distRank(p,'distDecay')>0)} por marca. Una vez por turno.`;case'demonsacrifice':return `Sacrifica una criatura propia: ${2*n+2} daño base + arma y Astucia en radio ${1+Number(distRank(p,'distOffering')===2)}. Una vez por turno.`;case'unstablemutation':return `+${n+1} PS y daño a una criatura propia durante ${distRank(p,'distEvolve')?2:1} turno(s). Una vez por turno.`;case'progressivecorruption':return 'El objetivo recibe 2 marcas al final de cada uno de sus turnos. No se acumula consigo misma; dura hasta ser purgada, morir o transformarse. Una vez por turno.';}return distDesc(p,k,n)};
const distDef=skillDef;skillDef=function(p,k){let d=distDef(p,k);return DIST_ALL.includes(k)?[d[0],d[1],abilityRange(p,k),d[3],skillDescription(p,k)]:d};
const distAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(!DIST_ALL.includes(k)){distAdvanced(p,k,t,x,y,st);if(k==='familiar_distortion'){let f=familiarOf(p),r=distRank(p,'distSuperior');if(f&&r){f.hp+=p.level;f.max+=p.level;f.dmg+=Number(r===2);}}return;}let n=rank(p,k)||1;switch(k){case'curse':{let crit=(p.attacks+1)%st.critEvery===0,r=distRank(p,'distInner');hurt(p,t,1+(r?Math.floor(chaosCount(p)/(r===2?2:3)):0));if(alive(t)&&!t.dodged)distAdd(p,t,1+(crit?distRank(p,'distCrit'):0));return;}case'chaosblast':p.distBlastUsed=true;hurt(p,t,n+2+(distRank(p,'distChaos')===2?p.level:0));if(alive(t)&&!t.dodged)distAdd(p,t,3+Number(distRank(p,'distChaos')>0));return;case'summondemon':if(!failedSummon(p,x,y))distSpawn(p,x,y,'demon',n);return;case'corruption':p.used[k]=true;hurt(p,t,2+distCount(t)*(2+Number(distRank(p,'distDecay')>0)));if(!alive(t)&&!t.distConverted&&distRank(p,'distDecay')===2)p.fv=Math.min(getStats(p).fv,p.fv+1);return;case'demonsacrifice':{p.used[k]=true;t.hp=0;let r=distRank(p,'distOffering'),d=2*n+2+weaponPower(p)+area58(p)+(p.castBonus||0)+(r?p.level:0);for(const e of state.enemies.filter(e=>alive(e)&&distance(t,e)<=1+Number(r===2)))airDamage(p,e,d,'Sacrificio demoníaco');return;}case'unstablemutation':{p.used[k]=true;let b=n+1,m=Number(distRank(p,'distEvolve')===2);t.distBuff={hp:b,dmg:b,move:m,turns:distRank(p,'distEvolve')?2:1};t.max+=b;t.hp+=b;t.dmg+=b;t.move+=m;return;}case'progressivecorruption':p.used[k]=true;(t.distProgress??={})[p.id]=true;log(t.name+' · Corrupción progresiva: +2 marcas al final de cada turno.');return;}};
const distHit=familiarOnHit;familiarOnHit=function(f,t){if(f.element!=='distortion')return distHit(f,t);let p=distOwner(f.owner);if(!alive(p)||!alive(t))return;p.distBites=(p.distBites||0)+1;distAdd(p,t,1+Number(p.distBites<=distRank(p,'distInfect')))};
function distDeath(t){if(!t?.id?.startsWith('e')||alive(t)||t.distConverted||t.distDeathDone)return;t.distDeathDone=true;if(!distCount(t))return;for(const id of new Set(t.distSources||[])){let p=distOwner(id),r=distRank(p,'distContagion');if(!alive(p)||!r)continue;let a=state.enemies.filter(e=>alive(e)&&distance(e,t)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id));for(const e of r===1?a.slice(0,1):a)distAdd(p,e);}}
const distDamage=damage;damage=function(t,n,ignore=0){let was=alive(t);let v=distDamage(t,n,ignore);if(was&&!alive(t))distDeath(t);return v};
const distFail=failedSummon;failedSummon=function(p,x,y){let before=state.enemies.length,failed=distFail(p,x,y);if(failed&&distRank(p,'distPact')>(p.distPactUsed||0)){let e=state.enemies[before];if(e?.demon){state.enemies.splice(before,1);p.distPactUsed=(p.distPactUsed||0)+1;distSpawn(p,x,y,'pact',1,{hp:e.hp,dmg:e.dmg});log(p.name+' · Pacto demoníaco: el demonio obedece al Zahorí.');}}return failed};
const distBegin=beginTurn;beginTurn=function(p){if(!alive(p))return;for(const f of state.fam.filter(f=>f.owner===p.id&&alive(f))){if(f.distBuff&&--f.distBuff.turns<=0){let b=f.distBuff;f.max-=b.hp;f.hp=Math.min(f.hp,f.max);f.dmg-=b.dmg;f.move-=b.move;delete f.distBuff;}if(f.distExtra){f.acted=false;f.moved=false;}}distBegin(p);if(alive(p))p.actions=Math.min(p.actions,getStats(p).actions)};
function distAuto(p,f){if(!alive(p)||!alive(f)||f.acted)return;let targets=state.enemies.filter(alive);if(!targets.length)return;let nearest=()=>state.enemies.filter(alive).sort((a,b)=>distance(f,a)-distance(f,b)||a.hp-b.hp)[0],t=nearest();if(!f.moved&&distance(f,t)>f.range){let c=familiarDestination(f,targets);if(c){f.x=c.x;f.y=c.y;f.moved=true;}}t=nearest();f.acted=true;if(t&&distance(f,t)<=f.range){let v=damage(t,f.dmg);log(f.name+' inflige '+v+' daño a '+t.name+'.');}}
const distEnd=endTurn;endTurn=function(){if(state?.phase==='battle'&&!current()?.windPending){let p=current();if(alive(p)){for(const f of distExtra(p))distAuto(p,f);distProgress(p);}}return distEnd()};
function distRestoreFormer(t,e){t.hp=alive(e)?Math.min(getStats(t).hp,e.hp):0;t.distortionMarks=0;t.distSources=[];delete t.distHostile;t.x=e.x;t.y=e.y;e.hp=0;e.distConverted=true;e.wildDeathDone=true;log(t.name+(t.hp?' recupera su forma original.':' no sobrevive a su mutación.'));}
const distCheck=check;check=function(){if(state?.phase==='battle'){for(const t of state.enemies)if(!alive(t))distDeath(t);for(const f of state.fam)if(f.distExtra&&!alive(distOwner(f.owner)))f.hp=0;let nonFormer=state.enemies.some(e=>alive(e)&&!e.distFormer);if(!nonFormer&&state.party.some(alive))for(const e of state.enemies.filter(e=>e.distFormer)){let t=distOwner(e.distFormer);if(t?.distHostile===e.id)distRestoreFormer(t,e);}}let result=distCheck();if(result&&state?.phase!=='battle')for(const e of state.enemies.filter(e=>e.distFormer)){let t=distOwner(e.distFormer);if(t?.distHostile===e.id)distRestoreFormer(t,e);}return result};
function distMigrate(x){if(!x)return x;for(const p of x.party||[]){if(p.cls!=='conjurador'||!hasTalent(p,'normality')||!hasTalent(p,'distortion'))continue;let keep=p.talents.find(k=>k==='normality'||k==='distortion'),drop=keep==='normality'?'distortion':'normality',list=drop==='distortion'?DIST_ALL:NORMAL_ALL,tals=drop==='distortion'?DIST_TAL:NORMAL_TAL;let before=p.talents.length;p.talents=p.talents.filter(k=>k!==drop&&!Object.hasOwn(tals,k.replace(/2$/,'')));p.tp=(p.tp||0)+before-p.talents.length;for(const k of list)delete p.learned?.[k];for(const f of x.fam||[])if(f.owner===p.id&&f.element===drop)f.hp=0;x.log?.unshift(p.name+' · Especializaciones incompatibles: conserva '+CJ_SPEC[keep].name+'; puntos de talento y Sabiduría liberados.');}return x}
const distInit=initState;initState=function(x){x=distInit(distMigrate(x));if(x){x.distSerial??=0;for(const t of [...x.party,...(x.enemies||[])]){t.distortionMarks=Math.min(distBoss(t)?4:5,markCount(t));t.distSources??=Array(t.distortionMarks).fill(null);}}return x};
const distImport=validImport;validImport=function(x){return distImport(distMigrate(x))};
const distNew=newEncounter;newEncounter=function(){state.distSerial=0;for(const p of state.party){for(const k of ['distSources','distProgress','distPurge','distHostile','distBaseFV'])delete p[k];p.distortionMarks=0;p.distBlastUsed=false;p.distBites=0;p.distPactUsed=0;}return distNew()};
const distRender=render;render=function(){distRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),right=$('.right');if(!p||!right)return;for(const t of allUnits()){let n=distCount(t),progress=Object.keys(t.distProgress||{}).length;if(!n&&!progress)continue;let tile=document.querySelector(`[data-x="${t.x}"][data-y="${t.y}"]`);if(tile){tile.title+=' · Disformidad '+n+'/5'+(progress?' · Corrupción progresiva: +2 por turno':'');let chip=document.createElement('em');chip.className='effect-chip';chip.style.cssText='background:#774c94;bottom:2px;top:auto';chip.textContent='☣ '+n+'/5'+(progress?' +2↻':'');tile.querySelector('.token')?.append(chip);}}let a=distExtra(p);if(a.length){let box=document.createElement('section');box.className='panel';box.innerHTML='<div class="eyebrow">Criaturas de Disformidad</div>'+a.map(f=>`<div class="itemrow"><span>${f.icon} ${esc(f.name)} · ${f.hp}/${f.max} PS · ${f.dmg} daño</span><small>${f.distBuff?'Mutación temporal · ':''}${f.acted?'Actuó':'Actúa automáticamente'}</small></div>`).join('');right.insertBefore(box,right.lastElementChild);}};

// 0.10.4 · Bola de fuego sustituye a Inmolación como habilidad estándar gratuita.
function migrateFireStandard0103(x){
 if(!x||!Array.isArray(x.party)||x.fireStandard0103)return x;
 for(const p of x.party){
  if(p.cls!=='conjurador'||!hasTalent(p,'fire')||!p.learned||typeof p.learned!=='object')continue;
  const a=p.learned.immolate,b=p.learned.fireball;
  if(Number.isInteger(b)&&b>=1){if(!a)p.learned.immolate=1;}
  else if(b===undefined){if(Number.isInteger(a)&&a>=2)p.learned.fireball=a;delete p.learned.immolate;}
 }
 x.fireStandard0103=true;return x;
}
const fireStandardInit0103=initState;initState=function(x){return fireStandardInit0103(migrateFireStandard0103(x))};
const fireStandardImport0103=validImport;validImport=function(x){return fireStandardImport0103(migrateFireStandard0103(x))};
// 0.10.4 · Confluencia elemental, vínculos múltiples y Tempestad.
const TEMPEST_TAL={
 multiBond:['Vínculo múltiple','Nivel 4: permite 2 familiares principales de elementos distintos.','Nivel 7: permite 3 familiares principales.'],
 stormFlow:['Confluencia superior','Las primeras 2 técnicas estándar de cada turno se combinan.','También la tercera.'],
 stormTune:['Sintonía elemental','La primera combinación del combate cuesta 1 FV menos.','También la segunda.'],
 stormDominion:['Dominio dracónico','Dragón: +nivel PS máximos.','También +mitad del nivel (redondeada hacia abajo) de daño.'],
 stormInheritance:['Herencia elemental','El dragón hereda los talentos de sus familiares elementales.'],
 stormRebirth:['Resurgimiento dracónico','Permite invocar al dragón una segunda vez si ha muerto.','La segunda invocación cuesta 1 FV menos.'],
 stormResonance:['Resonancia elemental','Dragón y otro familiar principal golpean al mismo enemigo: segundo ataque +2 daño, una vez por enemigo y turno.','Bonificación igual al nivel.'],
 stormBreath:['Aliento de tempestad','Una vez por combate, el dragón sustituye un ataque por la combinación elemental; paga FV y munición del dueño.','Puede hacerlo dos veces por combate.'],
 stormAncestral:['Vínculo ancestral','Una vez por combate, el dragón sobrevive un turno adicional sin FV suficiente.']
};
for(const [k,v] of Object.entries(TEMPEST_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];}
TAL.tempestSpec=['Especialización en la Tempestad','Nivel 10 y tres elementos. Desbloquea Invocar dragón gratuitamente y los talentos de Tempestad.'];
function stormRank(p,k){return p?.cls==='conjurador'?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const stormTalentOptions=talentOptions;talentOptions=function(p){let a=stormTalentOptions(p);if(p.cls!=='conjurador'||(p.level===1&&!p.id))return a;if(needsTempest(p)){return specs(p).length<3?Object.keys(CJ_SPEC).filter(k=>!hasTalent(p,k)&&!distOpposed(p,k)):['tempestSpec'];}if(p.level>=4)a.push('multiBond');if(p.level>=7)a.push('multiBond2');if(p.level>=10&&hasTalent(p,'tempestSpec'))for(const [k,v] of Object.entries(TEMPEST_TAL))if(k!=='multiBond'){a.push(k);if(v[2])a.push(k+'2');}return [...new Set(a)]};
const stormCanTalent=canTalent;canTalent=function(p,k){if(p.cls!=='conjurador')return stormCanTalent(p,k);if(k==='tempestSpec')return p.level>=10&&specs(p).length===3&&!hasTalent(p,k);if(needsTempest(p))return !!CJ_SPEC[k]&&specs(p).length<3&&!hasTalent(p,k)&&!distOpposed(p,k);let b=k.replace(/2$/,'');if(Object.hasOwn(TEMPEST_TAL,b)){return talentOptions(p).includes(k)&&!hasTalent(p,k)&&(!k.endsWith('2')||hasTalent(p,b));}return stormCanTalent(p,k)};
const stormSpecs=validSpecs;validSpecs=function(p){return stormSpecs(p)&&(!hasTalent(p,'tempestSpec')||specs(p).length===3)};
const stormCampTalentUI=talentUI;talentUI=function(p,id,creation){let h=stormCampTalentUI(p,id,creation);if(p.cls==='conjurador')h+=`<small>Confluencia: ${specs(p).length>=2?1+stormRank(p,'stormFlow')+' combinación(es) por turno':'se desbloquea con el segundo elemento'}. Vínculos principales: ${1+stormRank(p,'multiBond')}. ${hasTalent(p,'tempestSpec')?'Dragón desbloqueado.':p.level>=10?'Completa tres elementos para elegir Tempestad.':'Tempestad: nivel 10.'}</small>`;return h};

// Se mantiene la Hydra como criatura de dos ataques, no de daño colateral.
CJ_FAMILIAR_PASSIVE.water='Dos acciones ofensivas por turno; un movimiento antes del primer ataque. No golpea a objetivos secundarios automáticamente.';
S.familiar_water[4]=CJ_FAMILIAR_PASSIVE.water;
WATER_TAL.waterMulti=['Cabezas múltiples','La Hidra obtiene una tercera acción ofensiva.','Obtiene una cuarta acción ofensiva.'];
TAL.waterMulti=['Cabezas múltiples I',WATER_TAL.waterMulti[1]];TAL.waterMulti2=['Cabezas múltiples II',WATER_TAL.waterMulti[2]];
S.invokedragon=['Invocar dragón','empty',2,3,'Definitiva de Tempestad. Combina los poderes de tus tres familiares; una vez por combate.'];
RANGE_RULES.invokedragon={move:1,bonus:1,perRank:0};
S.dragonbreath=['Aliento de tempestad','enemy',1,1,'Combina tus tres técnicas estándar con una acción del dragón y FV del Zahorí.'];
function stormMain(p,game=state){return (game?.fam||[]).filter(f=>f.owner===p.id&&f.manual&&!f.herbal&&!f.hydraHead&&!f.spider&&!f.distExtra&&!f.dragon&&alive(f))}
function stormDragon(p,game=state){return (game?.fam||[]).find(f=>f.owner===p.id&&f.dragon&&alive(f))}
function stormPets(p){return [...stormMain(p),...([stormDragon(p)].filter(Boolean))]}
function stormSelectedPet(p){const a=stormPets(p);return a.find(f=>f.id===p.familiarChosen)||a[0]}
function petElements(f){return f?.dragon?(f.elements||[]):f?.element?[f.element]:[]}
function petHas(f,k){return petElements(f).includes(k)}
function petTalOwner(p,f){return f.dragon&&!stormRank(p,'stormInheritance')?{...p,talents:p.talents.filter(k=>Object.hasOwn(CJ_SPEC,k))}:p}
function petActions(p,f){return petHas(f,'water')?2+waterRank(petTalOwner(p,f),'waterMulti'):1}
function petRemaining(p,f){return Math.max(0,petActions(p,f)-(f.petHits??(f.acted?petActions(p,f):0)))}
function petReset(p,f){f.petHits=0;f.acted=false;f.moved=false;f.airTravel=0;if(petHas(f,'earth'))f.taunt=1;}
function petSpend(p,f){f.petHits=(f.petHits??(f.acted?petActions(p,f):0))+1;f.acted=petRemaining(p,f)<=0;}
function petCanMove(p,f){return !!f&&petRemaining(p,f)>0&&!(f.petHits||f.acted)&&!f.moved}
function stormSpawn(p,k,x,y){const dragon=k==='invokedragon',e=k.slice(9),v=CJ_SPEC[e],elements=dragon?specs(p):[e],bonus=dragon?conjMastery(p):Math.max(0,rank(p,'summon')-1)+conjMastery(p);let hp=(dragon?3:v.hp)+bonus,dmg=(dragon?1:v.dmg)+bonus;let q=dragon&&!stormRank(p,'stormInheritance')?{...p,talents:p.talents.filter(k=>Object.hasOwn(CJ_SPEC,k))}:p;
 if(elements.includes('earth')&&earthRank(q,'earthGuardian'))hp+=p.level;
 if(elements.includes('wild')&&wildRank(q,'wildShell'))hp+=2;
 if(elements.includes('distortion')&&distRank(q,'distSuperior')){hp+=p.level;dmg+=Number(distRank(q,'distSuperior')===2)}
 if(dragon&&stormRank(p,'stormDominion')){hp+=p.level;if(stormRank(p,'stormDominion')===2)dmg+=Math.floor(p.level/2)}
 const f={id:distId('fpet'+p.id+'_'),owner:p.id,name:dragon?'Dragón de '+elements.map(e=>CJ_SPEC[e].name).join(' / '):v.familiar,element:dragon?'dragon':e,elements,dragon,icon:dragon?'🐲':v.icon,x,y,hp,max:hp,dmg,move:elements.includes('air')?3:dragon?2:v.move,range:elements.includes('fire')?2:1,armor:Number(elements.includes('earth')),taunt:Number(elements.includes('earth')),manual:true,moved:false,acted:false,petHits:0};state.fam.push(f);p.familiarChosen=f.id;log(p.name+' invoca a '+f.name+'.');return f;
}
const stormAvail=availableSkills;availableSkills=function(p){let a=stormAvail(p);if(p.cls==='conjurador'&&hasTalent(p,'tempestSpec')&&p.level>=10&&specs(p).length===3)a.push('invokedragon');return a};
const stormUse=canUseSkill;canUseSkill=function(p,k){if(k.startsWith('familiar_')){let e=k.slice(9);return personalUsable(p)&&p.actions>0&&p.cls==='conjurador'&&!normBlocked(p,k)&&rank(p,'summon')>0&&specs(p).includes(e)&&stormMain(p).length<1+stormRank(p,'multiBond')&&!stormMain(p).some(f=>f.element===e)}if(k==='invokedragon')return personalUsable(p)&&p.actions>0&&p.cls==='conjurador'&&hasTalent(p,'tempestSpec')&&p.level>=10&&specs(p).length===3&&!normBlocked(p,k)&&!stormDragon(p)&&(p.dragonUsed||0)<1+Number(stormRank(p,'stormRebirth')>0);if(k==='famMove'||k==='famHit'){let f=stormSelectedPet(p);return personalUsable(p)&&!!f&&(k==='famMove'?petCanMove(p,f):petRemaining(p,f)>0)}if(k==='dragonbreath'){let f=stormSelectedPet(p);return personalUsable(p)&&!!f?.dragon&&petRemaining(p,f)>0&&stormRank(p,'stormBreath')>(p.dragonBreaths||0)&&!normBlocked(p,k)&&p.fv>=stormBreathCost(p)}return stormUse(p,k)};
const stormDestination=familiarDestination;familiarDestination=function(f,targets){if(petHas(f,'air')&&f.element!=='air'){let copy={...f,element:'air'};return stormDestination(copy,targets)}return stormDestination(f,targets)};
const stormBearReduction=earthBearReduction;earthBearReduction=function(f){if(!f?.dragon)return stormBearReduction(f);let p=petTalOwner(state.party.find(p=>p.id===f.owner),f);return (petHas(f,'earth')?(f.earthGuard||0)+Number(earthRank(p,'earthGuardian')===2):0)+Number(petHas(f,'wild')&&wildRank(p,'wildShell')===2)};
earthBear=function(p){return stormMain(p).find(f=>f.element==='earth')|| (petHas(stormDragon(p),'earth')&&stormRank(p,'stormInheritance')?stormDragon(p):null)};
const stormLastStand=earthLastStand;earthLastStand=function(t){if(!t?.dragon)return stormLastStand(t);if(!petHas(t,'earth')||t.hp>0)return;let p=state.party.find(p=>p.id===t.owner);if(alive(p)&&stormRank(p,'stormInheritance')&&earthRank(p,'earthLast')&&!p.earthLastUsed){p.earthLastUsed=true;t.hp=1;log(t.name+' · Última resistencia.')}};
const stormRetaliate=earthRetaliate;earthRetaliate=function(t,v){if(t?.dragon&&petHas(t,'earth')&&stormRank(state.party.find(p=>p.id===t.owner),'stormInheritance'))return stormRetaliate({...t,element:'earth'},v);return stormRetaliate(t,v)};
const stormSpines=wildSpinesAttack;wildSpinesAttack=function(e,f,v){if(!f?.dragon)return stormSpines(e,f,v);if(v<=0||!petHas(f,'wild')||!alive(e))return;let p=state.party.find(p=>p.id===f.owner),r=wildRank(petTalOwner(p,f),'wildSpines');let d=damage(e,1+Number(r>0));log(e.name+' recibe '+d+' daño de las espinas del dragón.');if(r===2)wildPoisonAdd(p,e)};
const stormOldHit=familiarOnHit;familiarOnHit=function(f,t){if(f.element==='water')return;if(!f.dragon)return stormOldHit(f,t);let p=state.party.find(p=>p.id===f.owner),q=petTalOwner(p,f);if(!alive(t)||!alive(p))return;if(petHas(f,'fire'))putFireBurn(t,'phoenixBurn',f.id,1,1);if(petHas(f,'earth'))t.earthTaunt=p.id;if(petHas(f,'normality')){normSet(t,'normWeak',p,1);let r=normRank(q,'normFangs');if(r){let a=normEffectOptions(t,false)[0];if(a)a.clear();if(r===2&&normSummon(t))damage(t,p.level)}if(normRank(q,'normBite')&&p.normBiteReady&&!p.normBiteUsed&&alive(t)){p.normBiteReady=false;p.normBiteUsed=true;normSet(t,'normNull',p,1)}}if(petHas(f,'distortion')&&alive(t)){f.distBites=(f.distBites||0)+1;distAdd(p,t,1+Number(f.distBites<=distRank(q,'distInfect')))}};
function petResonance(p,f,t){let r=stormRank(p,'stormResonance');if(!r)return 0;let all=(p.talTurn??={}).stormResonance??={},v=all[t.id]??={dragon:false,other:false,done:false};let extra=!v.done&&(f.dragon?v.other:v.dragon);v[f.dragon?'dragon':'other']=true;if(extra){v.done=true;return r===2?p.level:2}return 0}
function petAttack(p,f,t){if(!alive(t)||!petRemaining(p,f))return;let q=petTalOwner(p,f),air=petHas(f,'air'),r=air?airRank(q,'hawkDive'):0,dive=r&&(f.airTravel||0)>=2,near=air?airTargets(t,2):[],extra=petResonance(p,f,t);petSpend(p,f);let v=damage(t,f.dmg+(dive?p.level:0)+extra);log(f.name+' inflige '+v+' daño a '+t.name+(extra?' · Resonancia elemental':'')+'.');if(v>0&&alive(t))familiarOnHit(f,t);for(const e of near)if(alive(e))damage(e,1);if(dive&&r===2)for(const e of airTargets(t,99))damage(e,1)}
autoFamiliar=function(p){if(!alive(p))return;for(const f of stormPets(p)){if(!alive(f)||!petRemaining(p,f))continue;let targets=state.enemies.filter(alive);if(!targets.length)break;let near=()=>state.enemies.filter(alive).sort((a,b)=>distance(f,a)-distance(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0],t=near();if(petCanMove(p,f)&&distance(f,t)>f.range){let c=familiarDestination(f,targets);if(c){f.airTravel=distance(f,c);f.x=c.x;f.y=c.y;f.moved=true;log(f.name+' se acerca a los enemigos.')}}while(petRemaining(p,f)>0&&alive(f)&&(t=near())&&distance(f,t)<=f.range)petAttack(p,f,t)}};
const stormTarget=chooseEnemyTarget;chooseEnemyTarget=function(e,targets){const r=enemyRange(e),cells=e.root?[]:reachable(e,enemyMove(e)),reach=t=>distance(e,t)<=r||cells.some(a=>distance(a,t)<=r),forced=targets.find(t=>t.id===e.earthTaunt);let guards=targets.filter(t=>t.manual&&petHas(t,'earth')&&reach(t));if(forced){let own=guards.find(t=>t.owner===forced.id);if(own)return own;if(reach(forced))return forced;}return guards[0]||stormTarget(e,targets)};
const stormMaintain=maintainConjurations;maintainConjurations=function(p,game=state){if(!alive(p)||p.cls!=='conjurador'||game?.phase!=='battle')return 0;let units=conjMaintenanceUnits(p,game),capacity=Math.max(0,Math.floor(p.fv||0)),lost=0;for(const f of units.slice(capacity)){if(f.dragon&&stormRank(p,'stormAncestral')&&!p.dragonGrace){p.dragonGrace=true;log(f.name+' · Vínculo ancestral: resiste hasta el próximo turno.');continue;}f.hp=0;lost++;log(f.name+' desaparece por falta de Voluntad.');if(f.id===p.headChosen)p.headChosen=null;}return lost};

// Confluencia: un solo impacto principal y un solo coste, con Ciclón en área.
const STORM_STANDARD=()=>Object.fromEntries(Object.entries(CJ_SPEC).map(([e,v])=>[v.skill,e]));
function stormBaseKey(k){return k==='waterArmLash'?'waterlash':k}
function stormCombo(p,k){k=stormBaseKey(k);return p?.cls==='conjurador'&&specs(p).length>=2&&freeElement(p,k)&&(p.talTurn?.stormCombos||0)<1+stormRank(p,'stormFlow')}
function stormAmmoNeeded(p,k){return (stormCombo(p,k)||k==='dragonbreath')&&hasTalent(p,'wild')&&wildAmmoOptions(p).length>0}
function stormAmmo(p){return wildSelected(p)}
function stormBreathCost(p){let a=specs(p).map(e=>rankedFVCost(p,CJ_SPEC[e].skill));return Math.max(1,...a)+normMax(p,'normInterf')}
function stormComboRange(p,k,f=null){if(k==='dragonbreath')return f?.range||1;k=stormBaseKey(k);if(k==='vortex')return getStats(p).move+rank(p,'vortex')+1;if(k==='poisonblade'){let a=stormAmmo(p);return a?ammoRange(p,a):Math.max(0,...wildAmmoOptions(p).map(a=>ammoRange(p,a)))}return abilityRange(p,k)}
const stormDef=skillDef;skillDef=function(p,k){if(k==='invokedragon'){let used=p.dragonUsed||0;return [S[k][0],'empty',abilityRange(p,k),3-Number(used===1&&stormRank(p,'stormRebirth')===2)+normMax(p,'normInterf'),S[k][4]+' · '+specs(p).map(e=>CJ_SPEC[e].name).join(' + ')]}if(k==='dragonbreath')return [S[k][0],'enemy',stormSelectedPet(p)?.range||1,stormBreathCost(p),S[k][4]];let d=stormDef(p,k);if(!d)return d;if(stormCombo(p,k)){let tune=(p.stormCombats||0)<stormRank(p,'stormTune')?1:0;return [d[0]+' · Confluencia','enemy',stormComboRange(p,k),Math.max(0,d[3]-tune),d[4]+' · Combina '+specs(p).map(e=>CJ_SPEC[e].name).join(' + ')+(hasTalent(p,'wild')&&!wildAmmoOptions(p).length?' · Sin filo: Salvaje no se activa.':'')]};return d};
const stormValid=valid;valid=function(p,k,x,y){if(['famMove','famHit','dragonbreath'].includes(k)){let f=stormSelectedPet(p),t=at(x,y);if(!canUseSkill(p,k)||!f)return false;if(k==='famMove')return petHas(f,'air')?free(x,y)&&distance(f,{x,y})<=f.move:reachable(f,f.move).some(c=>c.x===x&&c.y===y);return alive(t)&&normEnemy(t)&&distance(f,t)<=f.range&&(!stormAmmoNeeded(p,k)||!!stormAmmo(p));}if(k==='invokedragon')return canUseSkill(p,k)&&free(x,y)&&distance(p,{x,y})<=abilityRange(p,k);if(stormCombo(p,k)){if(!canUseSkill(p,k)||!personalUsable(p)||normBlocked(p,k)||p.actions<1&&k!=='waterArmLash'||stormAmmoNeeded(p,k)&&!stormAmmo(p))return false;let t=at(x,y);return alive(t)&&normEnemy(t)&&distance(p,t)<=stormComboRange(p,k)}return stormValid(p,k,x,y)};
FIXED_WEAPON_SKILLS.add('stormCombined');
function stormComponents(p,k,t,source=p,breath=false,resonance=0){let els=specs(p),a=els.includes('wild')?stormAmmo(p):null;if(!a)els=els.filter(e=>e!=='wild');let r=e=>rank(p,CJ_SPEC[e].skill)||1,base=0,st=getStats(p),old=p.casting,crit=(p.attacks+1)%st.critEvery===0,air=els.includes('air'),area=air?state.enemies.filter(e=>alive(e)&&distance(source,e)<=st.move+r('air')+1):[],airBonus=airRank(p,'turbulence')&&area.length>=(airRank(p,'turbulence')===2?2:3)?1:0,airBase=air?r('air')+1+airBonus:0;
 if(els.includes('fire')){let z=fireRank(p,'pyroclast');base+=r('fire')+2+(z&&pendingBurn(t)?(z===2?p.level+2:2):0)}
 if(els.includes('water'))base+=r('water')+2;
 if(els.includes('earth')){base+=r('earth')+1+(p.earthRetReady?p.level:0);p.earthRetReady=false;}
 if(els.includes('wild')){base+=wildBladeBase(p,'poisonblade',a,t)+r('wild')-1-weaponPower(p);wildConsume(p,a);}
 if(els.includes('normality'))base+=r('normality')+1+(normShield(t)?r('normality')+2+(normRank(p,'normNeutral')?2:0):0)+(normSummon(t)&&normRank(p,'normDemat')?p.level:0);
 if(els.includes('distortion')){let z=distRank(p,'distInner');base+=r('distortion')+(z?Math.floor(chaosCount(p)/(z===2?2:3)):0)}
 if(area.includes(t))base+=airBase;
 log(p.name+' · '+(breath?'Aliento de tempestad':'Confluencia elemental')+': '+els.map(e=>CJ_SPEC[e].name).join(' + ')+'.');
 if(!breath&&contactSkill(stormBaseKey(k)))base+=spectralStrike(p,t,k)+skillPower(p,stormBaseKey(k))-weaponPower(p);base+=resonance;let v=0;if(base>0){let wb=els.includes('water')||els.includes('earth')?waterBonus({...p,casting:els.includes('water')?'waterlash':'stonehit'},t,crit):{bonus:0,ignore:0};p.casting='stormCombined';try{v=hurt(p,t,base+wb.bonus,wb.ignore)}finally{p.casting=old;}}
 if(alive(t)&&!t.dodged){if(els.includes('earth'))t.earthTaunt=p.id;if(els.includes('wild')&&v>0)wildPoisonAdd(p,t,crit?1+wildRank(p,'wildIntox'):1);if(els.includes('normality')){normSet(t,'normHeal',p,normHealCut(p));normDrain(p,t)}if(els.includes('distortion'))distAdd(p,t,1+(crit?distRank(p,'distCrit'):0));if(els.includes('fire')&&crit&&v>0){p.casting='fireball';try{fireCritical(p,t)}finally{p.casting=old;}}}
 for(const e of area){if(e!==t&&alive(e))airDamage(p,e,airBase+weaponPower(p)+area58(p)+(p.castBonus||0),'Ciclón');if(alive(e)&&airRank(p,'whirlwind')&&airZone(p)&&distance(e,airZone(p))<=1){let w=(p.talTurn??={}).whirlwind??={};if(!w[e.id]){w[e.id]=true;airZoneTick(airZone(p),e,'extra')}}}if(air)tailwindProc(p,area);
}
const stormAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(k.startsWith('familiar_')){stormSpawn(p,k,x,y);return}if(k==='invokedragon'){p.dragonUsed=(p.dragonUsed||0)+1;if(!failedSummon(p,x,y))stormSpawn(p,k,x,y);return}if(stormCombo(p,k)){p.talTurn??={};p.talTurn.stormCombos=(p.talTurn.stormCombos||0)+1;p.stormCombats=(p.stormCombats||0)+1;stormComponents(p,k,t);return;}return stormAdvanced(p,k,t,x,y,st)};
const stormAct=act;act=function(x,y){let p=current(),k=selected;if(['famMove','famHit','dragonbreath'].includes(k)){if(!valid(p,k,x,y))return;let f=stormSelectedPet(p);if(k==='famMove'){f.airTravel=distance(f,{x,y});f.x=x;f.y=y;f.moved=true;log(f.name+' se mueve.')}else if(k==='famHit')petAttack(p,f,at(x,y));else{p.fv-=stormBreathCost(p);normTrigger(p,0);p.dragonBreaths=(p.dragonBreaths||0)+1;petSpend(p,f);let old=normContext;normContext=p;try{if(alive(p)&&alive(f))stormComponents(p,k,at(x,y),f,true,petResonance(p,f,at(x,y)))}finally{normContext=old}}selected='move';wildChoice=null;check();save();render();return;}if(k==='waterArmLash'&&stormCombo(p,k)){if(!valid(p,k,x,y))return;p.waterArmUsed=true;p.actions++;selected='waterlash';return stormAct(x,y)}return stormAct(x,y)};
const stormBegin=beginTurn;beginTurn=function(p){if(!alive(p))return;stormBegin(p);if(alive(p)&&p.cls==='conjurador'){for(const f of stormPets(p)){petReset(p,f);if(petHas(f,'earth'))f.earthGuard=0;}p.talTurn.stormCombos=0;}};
const stormNew=newEncounter;newEncounter=function(){for(const p of state.party){p.stormCombats=0;p.dragonUsed=0;p.dragonBreaths=0;p.dragonGrace=false;p.familiarChosen=null;}return stormNew()};
const stormCheck=check;check=function(){if(state?.phase==='battle')for(const f of state.fam)if(f.manual&&!f.herbal&&!alive(state.party.find(p=>p.id===f.owner)))f.hp=0;return stormCheck()};
function stormMigrate(x){if(x)for(const p of x.party||[])if(p.cls==='conjurador'&&hasTalent(p,'tempestSpec')&&specs(p).length<3){p.talents=p.talents.filter(k=>k!=='tempestSpec');p.tp=(p.tp||0)+1;}return x;}
const stormImport=validImport;validImport=function(x){return stormImport(stormMigrate(x))};
const stormInit=initState;initState=function(x){x=stormInit(stormMigrate(x));if(x){for(const p of x.party){p.stormCombats??=0;p.dragonUsed??=0;p.dragonBreaths??=0;p.dragonGrace??=false;}for(const f of x.fam||[]){if(f.manual&&!f.herbal&&!f.hydraHead&&!f.spider&&!f.distExtra){f.petHits??=f.acted?(f.element==='water'?2+waterRank(x.party.find(p=>p.id===f.owner),'waterMulti'):1):0;}}}return x};
const stormRender=render;render=function(){stormRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),right=$('.right');if(!p||p.cls!=='conjurador'||!right)return;let f=stormSelectedPet(p),pets=stormPets(p);if(f){let old=$('#famMoveBtn')?.parentElement;if(old)old.remove();let b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Familiares · ${stormMain(p).length}/${1+stormRank(p,'multiBond')}${stormDragon(p)?' + dragón':''}</div>`+pets.map(a=>`<button class="skill ${a===f?'selected':''}" data-storm-pet="${a.id}"><strong>${a.icon} ${esc(a.name)} · ${petRemaining(p,a)}/${petActions(p,a)} ataques</strong><small>${a.hp}/${a.max} PS · ${a.dmg} daño · alcance ${a.range}</small></button>`).join('')+`<small>${f.dragon?petElements(f).map(e=>CJ_FAMILIAR_PASSIVE[e]).join(' '):CJ_FAMILIAR_PASSIVE[f.element]}</small><button class="skill" data-storm-action="famMove" ${canUseSkill(p,'famMove')?'':'disabled'}>Mover criatura</button><button class="skill" data-storm-action="famHit" ${canUseSkill(p,'famHit')?'':'disabled'}>Atacar con criatura (${petRemaining(p,f)})</button>${f.dragon&&stormRank(p,'stormBreath')?`<button class="skill" data-storm-action="dragonbreath" ${canUseSkill(p,'dragonbreath')?'':'disabled'}>Aliento de tempestad · ${stormBreathCost(p)} FV · ${stormRank(p,'stormBreath')-(p.dragonBreaths||0)} usos</button>`:''}`;right.prepend(b);b.querySelectorAll('[data-storm-pet]').forEach(a=>a.onclick=()=>{p.familiarChosen=a.dataset.stormPet;selected='move';wildChoice=null;render()});b.querySelectorAll('[data-storm-action]').forEach(a=>a.onclick=()=>{selected=a.dataset.stormAction;wildChoice=null;render()});}
 if(f?.dragon&&petHas(f,'normality')&&stormRank(p,'stormInheritance')&&normRank(p,'normBite')&&!p.normBiteUsed){let b=document.createElement('button');b.className='skill';b.textContent=p.normBiteReady?'Mordedura anuladora preparada · cancelar':'Preparar Mordedura anuladora del dragón';b.onclick=()=>{p.normBiteReady=!p.normBiteReady;save();render()};right.prepend(b);}
 if(specs(p).length>=2){let b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Confluencia elemental</div><small>${specs(p).map(e=>CJ_SPEC[e].name).join(' + ')} · ${Math.max(0,1+stormRank(p,'stormFlow')-(p.talTurn?.stormCombos||0))} combinaciones restantes este turno.</small>`;right.prepend(b);}
 if(stormAmmoNeeded(p,selected)&&!WILD_BLADES.includes(selected)){let b=document.createElement('section');b.className='panel';b.innerHTML='<div class="eyebrow">Confluencia · munición con filo</div><small>Elige el proyectil; después, el objetivo.</small>'+wildAmmoOptions(p).map(k=>`<button class="skill ${wildChoice===k?'selected':''}" data-storm-ammo="${k}">${wildAmmoName(k)} ×${wildAmmoCount(p,k)} · ${ammoDamage(p,k)} daño arrojadizo</button>`).join('');right.prepend(b);b.querySelectorAll('[data-storm-ammo]').forEach(a=>a.onclick=()=>{wildChoice=a.dataset.stormAmmo;render()});if(!stormAmmo(p))$('#app .status small').textContent='Elige la munición de Salvaje antes de seleccionar un objetivo.';}
 for(const b of document.querySelectorAll('[data-skill]')){let old=b.onclick;b.onclick=ev=>{wildChoice=null;return old?.call(b,ev)}}
};
// Permite alcanzar nivel 10 y seguir probando talentos sin alterar el relato de la demo.
const stormCamp=camp;camp=function(){stormCamp();if(state?.phase!=='won')return;let b=document.createElement('button');b.textContent='Entrenamiento adicional · subir de nivel';b.className='primary';b.style.marginTop='10px';b.disabled=state.party.some(p=>p.tp>0&&talentOptions(p).some(k=>canTalent(p,k)))||state.party.some(p=>p.level>=100);b.onclick=()=>{if(!b.disabled)newEncounter()};$('#app .hero').append(b);let note=document.createElement('p');note.className='muted';note.textContent='Modo de pruebas: repite el último encuentro para conseguir niveles, talentos y probar Tempestad. No añade historia a la campaña.';$('#app .hero').append(note)};

// v0.10.6 — Éter: protección, cristalización, resonancia y nigromancia.
const EV_SKILLS={
 evAegis:['Égida','self',0,3,'Escudos para el grupo.'],
 evHaven:['Santuario','area',2,2,'Zona de protección.'],
 evBurst:['Explosión cadavérica','skeleton',2,1,'Sacrifica un esqueleto aliado.'],
 evWither:['Marchitamiento espiritual','enemy',2,2,'Entumecimiento al atacar.'],
 evBone:['Armadura ósea','ally',2,1,'Sacrifica un esqueleto para proteger a un aliado.'],
 evGrowth:['Cristalización forzada','enemy',2,2,'Genera cristales automáticamente.'],
 evSleep:['Hibernación','ally',1,2,'Invulnerable hasta el inicio del próximo turno.'],
 evDivine:['Escudo divino','self',0,5,'Invulnerabilidad personal.'],
 evFinal:['Sacrificio final','ally',2,5,'Muere para proteger a un compañero.'],

 evshield:['Escudo','ally',1,1,'Armadura mágica de protección y durabilidad.'],
 evwall:['Muro de cristal','empty',2,2,'Tres segmentos destructibles; un muro activo.'],
 evpreserve:['Preservación','ally',1,2,'Evita una muerte. Una vez por combate.'],
 evanchor:['Anclaje espiritual','ally',1,1,'Libera e impide inmovilización hasta tu próximo turno.'],
 evcrystal:['Misil de cristal','enemy',2,1,'Incrusta un cristal de Éter.'],
 evlance:['Lanza de cristal','enemy',3,2,'Dos cristales e inmovilización. Una vez por combate.'],
 evpath:['Senda espectral','ally',1,1,'+1 casilla al moverse. Atraviesa obstáculos y enemigos, inflige 2 + Astucia del lanzador y reduce la amenaza hasta moverse, atacar o comenzar el turno siguiente.'],
 evchill:['Toque gélido','enemy',0,1,'Reduce movimiento y daño del próximo ataque.'],
 evmist:['Misil de niebla','enemy',2,1,'Acumula Entumecimiento espiritual.'],
 evprison:['Aprisionar','enemy',1,2,'Inmoviliza y causa daño durante dos turnos.'],
 evraise:['Levantar muerto','corpseEnemy',1,2,'Invoca un esqueleto desde un cadáver.'],
 evmortify:['Mortificar','enemy',1,1,'Castiga acciones ofensivas durante dos turnos.'],
 evshock:['Choque etéreo','enemy',0,1,'Marca de Resonancia con represalia.'],
 evimpact:['Impacto resonante','enemy',0,1,'Activa una Resonancia.'],
 evguard:['Golpe protector','enemy',0,1,'Golpea y genera o repara el escudo propio.'],
 evwave:['Onda etérea','self',0,2,'Aplica Resonancia a enemigos adyacentes.'],
 evrupture:['Ruptura espiritual','enemy',0,1,'Acumula Entumecimiento espiritual.'],
 evtear:['Desgarro espiritual','enemy',0,2,'Castiga cada ataque durante dos turnos.'],
 evrain:['Lluvia de cristales','self',0,3,'Definitiva de cristalización en área.'],
 evrevive:['Reanimar','corpseAlly',2,3,'Definitiva: devuelve a la vida a un aliado.'],
 evpossess:['Posesión','enemy',2,3,'Definitiva: controla un turno de un enemigo.']
};
const EV_ULT=['evrain','evrevive','evpossess'], EV_ONCE=['evAegis','evWither','evGrowth','evSleep','evDivine','evFinal','evpreserve','evlance','evtear',...EV_ULT], EV_TURN=['evwall','evanchor','evpath','evmortify','evimpact','evguard','evwave','evrupture','evprison','evraise'];
const EV_MELEE=['evchill','evshock','evimpact','evguard','evrupture','evtear'];
const EV_DIRECT=['evcrystal','evlance','evchill','evmist','evshock','evimpact','evguard','evrupture','evtear'];
const EV_TAL={
 evOssuary:['Osamenta','Recuperas 1 FV por sacrificar un esqueleto con Explosión cadavérica o Armadura ósea.','El primer sacrificio de esqueleto de cada turno tampoco gasta acción. Ambas habilidades comparten el uso.'],

 evApparition:['Aparición','Comienzas cada combate con Senda espectral activa. No cuenta como lanzamiento.','El primer lanzamiento del combate no consume acción, incluso sobre aliados.'],
 evFrost:['Escalofrío','Atravesar a un enemigo le aplica 1 carga de Entumecimiento espiritual.','Aplica 2 cargas en total.'],
 evFear:['Pavor','Cada enemigo atravesado inflige 1 de daño menos en su siguiente ataque.','Además, pierde 1 casilla de movimiento en su próximo turno.'],
 evMaterial:['Materialización','Tras atravesar a un enemigo, el primer ataque cuerpo a cuerpo contra él este turno inflige +3. Una vez por enemigo y combate.','El bono aumenta a 3 + nivel del hechicero.'],
 evLead:['Liderar','+1 Agilidad y +1 casilla al usar Mover.','+2 Agilidad en total. Conservas la casilla adicional y ganas una acción por turno solo para Mover.'],
 evStrike:['Ofensiva','+1 Agilidad y 1 acción física por turno.','+2 Agilidad y 2 acciones físicas en total.'],
 evStrike3:['Ofensiva III','+3 Agilidad y 3 acciones físicas por turno.'],
 evTwin:['Proyectil gemelo','Misil de cristal lanza también una arrojadiza disponible al mismo objetivo si está dentro de su alcance. Consume munición, no otra acción ni FV. Prioridad: cuchillo conjurado, cuchillo, piedra, shuriken, disco.'],
 evBurst:['Escudo resonante','Al romperse por un ataque, Escudo explota: daño igual al nivel a enemigos en radio 1.','Radio 2 y daño nivel +2.'],
 evRepair:['Restauración cristalina','Escudos activos propios recuperan 1 durabilidad al inicio de tu turno.','Recuperan 2.'],
 evFortitude:['Fortaleza espiritual','Preservación deja al aliado con PS iguales a tu nivel.','También restaura 1 FV.'],
 evWallTal:['Baluarte cristalino','Segmentos del muro: +2 PS.','También +1 protección.'],
 evCritCrystal:['Cristalización crítica','Críticos de Misil de cristal incrustan dos cristales.','Críticos de Lanza de cristal incrustan uno adicional.'],
 evOverload:['Sobresaturación','Máximo de cristales por enemigo: 4; explosión de 16 daño.'],
 evFragment:['Fragmentación','Explosión de cristales: 1 daño a enemigos adyacentes.','Daño secundario igual a los cristales detonados.'],
 evCrystalRes:['Resonancia cristalina','Misil de cristal: +1 daño si el objetivo ya tiene cristales.','+1 por cristal existente.'],
 evDeepMist:['Niebla profunda','Aturdimiento espiritual requiere 4 cargas.','Requiere 3 cargas.'],
 evChains:['Cadenas eternas','Aprisionar: +nivel de daño por turno.','Permite mantener dos prisiones.'],
 evArmy:['Ejército de ultratumba','Permite mantener dos esqueletos.','Permite mantener tres.'],
 evBones:['Osamenta reforzada','Esqueletos: +nivel PS máximos.','También +1 protección.'],
 evTorment:['Tormento','Mortificar: +nivel de daño.','También castiga la segunda acción ofensiva del turno.'],
 evTransit:['Tránsito espectral','Senda espectral: otra casilla adicional (+2 en total).','Primer uso de cada combate gratis en FV.'],
 evPersist:['Resonancia persistente','La Resonancia admite dos activaciones.','Admite tres activaciones.'],
 evProtect:['Resonancia protectora','También responde a ataques a aliados con tu Escudo.','Represalia: +nivel de daño.'],
 evDefShock:['Choque defensivo','Primer Choque etéreo del turno restaura 1 durabilidad de tu Escudo activo.','Restaura 2.'],
 evCritRes:['Resonancia crítica','Críticos de Choque etéreo: +1 activación de Resonancia.','+2 activaciones.'],
 evReverb:['Reverberación','Al morir un enemigo con Resonancia, transmite una activación a un enemigo adyacente.','A todos los enemigos adyacentes.'],
 evRepercussion:['Repercusión','Impacto resonante al detonar: 1 daño a enemigos adyacentes.','Daño igual a tu nivel.'],
 evFreeGuard:['Combate protegido','Primer Golpe protector del combate gratis en FV.','También el segundo.'],
 evExpand:['Resonancia expansiva','Onda etérea: radio 2.','Añade una activación a marcas existentes.'],
 evFracture:['Fractura espiritual','Ruptura espiritual aplica dos cargas.','Al aturdir, +nivel de daño.'],
 evDetach:['Desprendimiento','Desgarro espiritual aplica dos cargas de Entumecimiento.','Cada represalia aplica una carga.']
};
Object.assign(S,EV_SKILLS);
for(const [k,d] of Object.entries(EV_SKILLS)) RANGE_RULES[k]=EV_MELEE.includes(k)?{fixed:1}:d[1]==='self'?{fixed:0}:{move:1,bonus:d[2],perRank:EV_ULT.includes(k)?0:1};
for(const k of EV_DIRECT)FIXED_WEAPON_SKILLS.add(k);
for(const [k,v] of Object.entries(EV_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];}
function evRank(p,k){return p?.cls==='evocador'?(hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0):0}
const evTalOptions=talentOptions;talentOptions=function(p){return p.cls==='evocador'?Object.entries(EV_TAL).flatMap(([k,v])=>v[2]?[k,k+'2']:[k]):evTalOptions(p)};
const evTalentUI=talentUI;talentUI=function(p,id,creation){if(p.cls!=='evocador')return evTalentUI(p,id,creation);let h=evTalentUI(p,id,creation);if(creation)for(const [k,v] of Object.entries(EV_TAL))if(v[2])h=h.replace(`<small>${v[1]}</small>`,`<small>${v[1]}</small><small>II: ${v[2]}</small>`);return h};
const evWisdom=wisdomUI;wisdomUI=function(p,id,creation){return evWisdom(p,id,creation).replace(p.cls==='evocador'?'Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.':'\u0000','Éter · protección, resonancia, cristalización y espíritus.');};
RANGE_RULES.evBone.perRank=0;
function evOwner(id){return state.party.find(p=>p.id===id)}
function evN(p,k){return rank(p,k)||1}
function evCrit(p){return (p.attacks+1)%getStats(p).critEvery===0}
function evSkeletons(p){return state.fam.filter(f=>f.evSkeleton&&f.owner===p.id&&alive(f))}
function evMap(t,k){return t[k]??={}}
function evShieldSet(p,t,prot,dur,repair=false){let s=t.evShield;if(repair&&s?.dur>0){s.dur=Math.min(s.max,s.dur+dur);log(t.name+' restaura su Escudo a '+s.dur+'/'+s.max+'.');return;}t.evShield={owner:p.id,prot,dur,max:dur};log(t.name+' · Escudo '+prot+' protección / '+dur+' durabilidad.');}
let evPeriodic=false;
function evShieldAbsorb(t,v){let s=t.evShield;if(!s?.dur||evPeriodic||wildPeriodic)return {v,broken:null};let n=Math.max(0,v-s.prot);s.dur--;let broken=null;if(s.dur<=0){broken=s;delete t.evShield;log(t.name+' · Escudo destruido.');}return {v:n,broken};}
function evShieldBurst(t,s){if(!s||evAttackShieldOwner!==s.owner)return;let p=evOwner(s.owner),r=evRank(p,'evBurst');if(!r)return;for(const e of state.enemies.filter(e=>alive(e)&&distance(t,e)<=r)){evTick(e,p.level+(r===2?2:0),'Escudo resonante');}}
function evPreserve(t){if(t.fallen31||alive(t)||!t.evPreserve)return;let q=t.evPreserve;delete t.evPreserve;let p=evOwner(q.owner),r=evRank(p,'evFortitude');t.hp=Math.min(getStats(t).hp,r?p.level:1);if(r===2)t.fv=Math.min(getStats(t).fv,t.fv+1);log(t.name+' sobrevive gracias a Preservación.');}
function evTick(t,n,label){if(!alive(t)||n<=0)return 0;let old=evPeriodic,wp=wildPeriodic,ctx=normContext;evPeriodic=true;wildPeriodic=true;normContext=null;try{let v=damage(t,n,t.armor||0);log(t.name+' · '+label+': '+v+' daño.');return v;}finally{evPeriodic=old;wildPeriodic=wp;normContext=ctx;}}
function evCrystals(p,t,count){if(!alive(t))return;let cap=3+Number(evRank(p,'evOverload')>0);let q=t.evCrystal??={owner:p.id,count:0,cap};q.cap=Math.max(q.cap,cap);q.count=Math.min(q.cap,q.count+count);q.owner=p.id;log(t.name+' · Cristales ×'+q.count+'.');}
function evMist(p,t,count){if(!alive(t))return false;t.evMist=(t.evMist||0)+count;let limit=5-evRank(p,'evDeepMist');if(t.evMist>=limit){t.evMist-=limit;t.stun=Math.max(t.stun||0,1);log(t.name+' queda aturdido por Entumecimiento espiritual.');return true;}return false;}
function evRes(p,t,n,extra=0,add=false){if(!alive(t))return;let q=evMap(t,'evRes'),r=evRank(p,'evPersist'),num=1+r+extra,old=q[p.id];q[p.id]={damage:n+1+(evRank(p,'evProtect')===2?p.level:0),count:add&&old?Math.min(5,old.count+1):Math.max(num,old?.count||0)};}
function evDetonate(t,id){let q=t.evRes?.[id];if(!q||!alive(t))return false;if(--q.count<=0)delete t.evRes[id];evTick(t,q.damage,'Resonancia');return true;}
function evOffense(e,t){if(!alive(e))return;
 for(const [id,q] of Object.entries(e.wither31||{})){const p=evOwner(id);if(p)evMist(p,e,q.loads)}
for(const [id,q] of Object.entries(e.evRes||{})){let p=evOwner(id);if(p&&(alive(p)||t.id===id)&&(t.id===id||evRank(p,'evProtect')&&(t.evShield?.owner===id||evAttackShieldOwner===id)))evDetonate(e,id);if(!alive(e))return;}
 for(const [id,q] of Object.entries(e.evMortify||{})){let p=evOwner(id);if(q.hits<1+Number(evRank(p,'evTorment')===2)){q.hits++;evTick(e,q.damage,'Mortificar');}if(!alive(e))return;}
 for(const [id,q] of Object.entries(e.evTear||{})){evTick(e,q.damage,'Desgarro espiritual');if(alive(e)&&evRank(evOwner(id),'evDetach')===2)evMist(evOwner(id),e,1);if(!alive(e))return;}}
let evAttackShieldOwner=null;
function evEndEffects(t){if(!alive(t))return;if(t.evCrystal){let q=t.evCrystal;delete t.evCrystal;let p=evOwner(q.owner),n=q.count;evTick(t,n*n,'Explosión cristalina ×'+n);let r=evRank(p,'evFragment');if(r)for(const e of state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,t)<=1))evTick(e,r===2?n:1,'Fragmentación');}if(!alive(t))return;
 for(const [id,q] of Object.entries(t.evPrison||{})){evTick(t,q.damage,'Aprisionar');if(--q.turns<=0)delete t.evPrison[id];if(!alive(t))return;}
 for(const k of ['evMortify','evTear','wither31'])for(const [id,q] of Object.entries(t[k]||{})){q.hits=0;if(--q.turns<=0)delete t[k][id];}delete t.evChill;}
function evImmobile(e){return vineBound(e)|| Object.keys(e.evPrison||{}).length>0||!!e.evLance}
function evAnchor(t){return !!t.divine31||!!t.evAnchor}
function evCorpse(k,x,y){let a=k==='evraise'?state.enemies:state.party;return a.find(t=>!alive(t)&&t.x===x&&t.y===y&&!t.fallen31&&!t.evCorpseUsed&&!t.distFormer&&!t.distHostile)}
let evWallAxis='h';
function evWallCells(x,y){return [-1,0,1].map(n=>({x:x+(evWallAxis==='h'?n:0),y:y+(evWallAxis==='v'?n:0)}));}
function evSpawn(p,x,y,props){let id=distId('fev'+p.id+'_');let f={id,owner:p.id,x,y,manual:true,magicalSummon:true,armor:0,range:1,move:2,acted:false,moved:false,...props};state.fam.push(f);return f;}
function evCanFree(p,k){return k==='evpath'&&evRank(p,'evTransit')===2&&!p.evCombatUsed?.[k]||k==='evguard'&&(p.evCombatUsed?.[k]||0)<evRank(p,'evFreeGuard');}
const evCan=canUseSkill;canUseSkill=function(p,k){if(!Object.hasOwn(EV_SKILLS,k))return evCan(p,k);if(p.cls!=='evocador'||!personalUsable(p)||!rank(p,k)||(p.actions<1&&!freePath(p,k)&&!ossFree31(p,k))||normBlocked(p,k))return false;if(EV_ULT.includes(k)&&(p.level<5||p.ultUsed))return false;if(EV_ONCE.includes(k)&&p.evCombatUsed?.[k])return false;if(EV_TURN.includes(k)&&p.used?.[k])return false;if(isBone31(k)&&!state.fam.some(t=>skeleton31(t)&&distance(p,t)<=abilityRange(p,k)))return false;if(k==='evraise'&&evSkeletons(p).length>=1+evRank(p,'evArmy'))return false;if(k==='evprison'&&state.enemies.filter(e=>alive(e)&&e.evPrison?.[p.id]).length>=1+Number(evRank(p,'evChains')===2))return false;return true;};
const evValid=valid;valid=function(p,k,x,y){if(!Object.hasOwn(EV_SKILLS,k))return evValid(p,k,x,y);if(!canUseSkill(p,k)||distance(p,{x,y})>skillDef(p,k)[2])return false;let t=at(x,y),d=EV_SKILLS[k];if(k==='evHaven')return x>=0&&x<10&&y>=0&&y<10&&!wall(x,y);
if(k==='evBurst')return skeleton31(t);
if(k==='evBone')return chosen31(p)&&alive(t)&&state.party.includes(t)&&!t.bone31;
if(k==='evFinal')return alive(t)&&t!==p&&state.party.includes(t)&&!t.final31;
if(k==='evSleep')return alive(t)&&state.party.includes(t)&&!t.sleep31;
if(k==='evwall')return evWallCells(x,y).every(c=>free(c.x,c.y)&&distance(p,c)<=skillDef(p,k)[2]);if(k==='evraise'||k==='evrevive')return free(x,y)&&!!evCorpse(k,x,y);if(d[1]==='ally')return alive(t)&&t.id.startsWith('p')&&(k!=='evpreserve'||!t.evPreserve);if(d[1]==='self')return t===p;if(!alive(t)||!normEnemy(t))return false;if(k==='evpossess')return !distBoss(t)&&!t.evPossess&&state.enemies.some(e=>e!==t&&alive(e));if(k==='evprison')return !t.evPrison?.[p.id];return true;};
const evDesc=skillDescription;skillDescription=function(p,k,n=evN(p,k)){if(!Object.hasOwn(EV_SKILLS,k))return evDesc(p,k,n);let d={...descriptions31(p,n),evshield:`${n} protección, ${n+2} durabilidad; se desgasta por golpe. No se acumula.`,evwall:`3 segmentos de ${2*n+1+(evRank(p,'evWallTal')?2:0)} PS; un muro activo.`,evpreserve:'Evita una muerte, dejando 1 PS (o más con Fortaleza espiritual).',evanchor:'Libera de inmovilización e impide nuevos anclajes hasta tu turno.',evcrystal:`${n} daño inicial + arma y Astucia; 1 cristal. Al final del turno explotan por N² (máx. 3, 4 con talento).`,evlance:`${2*n+4} daño inicial + arma y Astucia; 2 cristales e inmovilización un turno.`,evpath:EV_SKILLS.evpath[4]+' Una vez por turno.',evchill:`${n+1} daño + arma y Astucia; −1 movimiento y −${n} daño del próximo ataque.`,evmist:`${n+1} daño + arma y Astucia; 1 carga de Entumecimiento (${5-evRank(p,'evDeepMist')} para aturdir).`,evprison:`Inmoviliza 2 turnos; ${n+1+(evRank(p,'evChains')?p.level:0)} daño al final de cada turno.`,evraise:`Esqueleto: ${n+1+(evRank(p,'evBones')?p.level:0)} PS, ${n} daño, 2 movimiento; 1 FV disponible para mantener.`,evmortify:`Durante 2 turnos, primera acción ofensiva: ${n+1+(evRank(p,'evTorment')?p.level:0)} daño.`,evshock:`${n+2} daño + arma y Astucia; Resonancia: ${n+1+(evRank(p,'evProtect')===2?p.level:0)} daño de represalia.`,evimpact:`${2*n} daño + arma y Astucia; activa una Resonancia propia.`,evguard:`${n+1} daño + arma y Astucia; escudo 1/${n+1} o restaura ${n+1} durabilidad.`,evwave:`${n+1} daño + arma y Astucia a enemigos en radio ${1+Number(evRank(p,'evExpand')>0)}; Resonancia.`,evrupture:`${n+2} daño + arma y Astucia; ${1+Number(evRank(p,'evFracture')>0)} carga(s) de Entumecimiento.`,evtear:`${2*n+3} daño inicial + arma y Astucia; ${n+1} daño por ataque durante 2 turnos.`,evrain:`Enemigos en radio movimiento +3: ${p.level} daño base + arma y Astucia, 3 cristales.`,evrevive:`Reanima un aliado con hasta ${p.level+3} PS, 0 FV.`,evpossess:'Controla un turno enemigo; elige su objetivo y tipo de ataque. No funciona en jefes.'}[k];return d+(EV_ONCE.includes(k)?' · Una vez por combate.':EV_TURN.includes(k)?' · Una vez por turno.':'')+(evCanFree(p,k)?' · Próximo uso sin FV.':'');};
const evDef=skillDef;skillDef=function(p,k){if(!Object.hasOwn(EV_SKILLS,k)){let d=evDef(p,k);return k==='move'&&p.evPath&&d?[d[0],d[1],d[2]+(p.evPath.bonus||0),d[3],d[4]]:d;}let d=EV_SKILLS[k],cost=evCanFree(p,k)?0:rankedFVCost(p,k);return [d[0],d[1],abilityRange(p,k),cost+normMax(p,'normInterf'),skillDescription(p,k)];};
function evArea(p,t,n,label){return airDamage(p,t,n+weaponPower(p)+area58(p)+(p.castBonus||0),label)}
const evAdvanced=advancedAct;advancedAct=function(p,k,t,x,y,st){if(!Object.hasOwn(EV_SKILLS,k))return evAdvanced(p,k,t,x,y,st);let n=evN(p,k),crit=evCrit(p),hit=(b)=>{let v=hurt(p,t,b);return alive(t)&&!t.dodged;};p.used[k]=true;p.evCombatUsed??={};p.evCombatUsed[k]=(p.evCombatUsed[k]||0)+1;if(EV_ULT.includes(k))p.ultUsed=true;switch(k){
 case'evAegis':case'evHaven':case'evBurst':case'evWither':case'evBone':case'evGrowth':case'evSleep':case'evDivine':case'evFinal':cast31(p,k,t,x,y,n);break;
 case'evshield':evShieldSet(p,t,n,n+2);break;
 case'evwall':{let cells=evWallCells(x,y);for(const f of state.fam)if(f.evWall&&f.owner===p.id)f.hp=0;let hp=2*n+1+(evRank(p,'evWallTal')?2:0);for(const c of cells)evSpawn(p,c.x,c.y,{name:'Muro de cristal',icon:'▥',evWall:true,hp,max:hp,dmg:0,move:0,armor:Number(evRank(p,'evWallTal')===2)});break;}
 case'evpreserve':t.evPreserve={owner:p.id};break;
 case'evanchor':t.evAnchor={owner:p.id};t.root=0;delete t.evLance;delete t.evPrison;break;
 case'evpath':grantPath(p,t);break;
 case'evcrystal':{let r=evRank(p,'evCrystalRes'),c=t.evCrystal?.count||0;if(hit(1+(c&&r?(r===2?c:1):0)))evCrystals(p,t,1+Number(crit&&evRank(p,'evCritCrystal')>0));evTwinShot(p,t);break;}
 case'evlance':if(hit(n+5)){t.evLance=1;evCrystals(p,t,2+Number(crit&&evRank(p,'evCritCrystal')===2));}break;
 case'evchill':if(hit(2))t.evChill={move:1,damage:n};break;
 case'evmist':if(hit(2))evMist(p,t,1);break;
 case'evprison':evMap(t,'evPrison')[p.id]={turns:2,damage:n+1+(evRank(p,'evChains')?p.level:0)};break;
 case'evraise':{let dead=evCorpse(k,x,y);if(!dead)break;dead.evCorpseUsed=true;let hp=n+1+(evRank(p,'evBones')?p.level:0);evSpawn(p,x,y,{name:'Esqueleto',icon:'💀',evSkeleton:true,hp,max:hp,dmg:n,armor:Number(evRank(p,'evBones')===2)});break;}
 case'evmortify':evMap(t,'evMortify')[p.id]={turns:2,damage:n+1+(evRank(p,'evTorment')?p.level:0),hits:0};break;
 case'evshock':if(hit(3))evRes(p,t,n,crit?evRank(p,'evCritRes'):0);if(!p.talTurn.evDefShock&&evRank(p,'evDefShock')){p.talTurn.evDefShock=true;if(p.evShield)p.evShield.dur=Math.min(p.evShield.max,p.evShield.dur+evRank(p,'evDefShock'));}break;
 case'evimpact':if(hit(n+1)&&evDetonate(t,p.id)&&evRank(p,'evRepercussion'))for(const e of state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,t)<=1))evTick(e,evRank(p,'evRepercussion')===2?p.level:1,'Repercusión');break;
 case'evguard':hit(2);evShieldSet(p,p,1,n+1,true);break;
 case'evwave':for(const e of state.enemies.filter(e=>alive(e)&&distance(e,p)<=1+Number(evRank(p,'evExpand')>0))){evArea(p,e,n+1,'Onda etérea');if(!e.dodged)evRes(p,e,evN(p,'evshock'),0,evRank(p,'evExpand')===2);}break;
 case'evrupture':if(hit(3)&&evMist(p,t,1+Number(evRank(p,'evFracture')>0))&&evRank(p,'evFracture')===2)evTick(t,p.level,'Fractura espiritual');break;
 case'evtear':if(hit(n+4)){evMap(t,'evTear')[p.id]={turns:2,damage:n+1};if(evRank(p,'evDetach'))evMist(p,t,2);}break;
 case'evrain':for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)<=st.move+3)){evArea(p,e,p.level,'Lluvia de cristales');if(!e.dodged)evCrystals(p,e,3);}break;
 case'evrevive':{let a=evCorpse(k,x,y);if(a){a.hp=Math.min(getStats(a).hp,p.level+3);a.fv=0;a.actions=state.order.indexOf(a.id)>state.active?getStats(a).actions:0;a.root=0;a.slow=0;a.stun=0;log(a.name+' vuelve a la vida.');}break;}
 case'evpossess':t.evPossess={owner:p.id,target:null,magic:false,destination:'auto',ready:false};log(t.name+' queda poseído durante su siguiente turno.');break;
 }};
// Posesión: el jugador selecciona objetivo y ataque antes de la fase enemiga.
function evPossessedTurn(e){let q=e.evPossess;if(!q)return false;delete e.evPossess;let p=evOwner(q.owner);if(!alive(p))return false;let targets=state.enemies.filter(t=>alive(t)&&t!==e),t=targets.find(t=>t.id===q.target)||targets.sort((a,b)=>distance(e,a)-distance(e,b))[0];if(!t)return true;if(!e.root&&!evImmobile(e)&&q.destination!=='stay'){let cells=reachable(e,enemyMove(e)),c=q.destination&&q.destination!=='auto'?cells.find(a=>a.x+','+a.y===q.destination):distance(e,t)>enemyRange(e)?cells.sort((a,b)=>distance(a,t)-distance(b,t))[0]:null;if(c&&(q.destination&&q.destination!=='auto'||distance(c,t)<distance(e,t))){enemyTravel(e,c);}}if(e.root)e.root--;if(alive(e)&&distance(e,t)<=enemyRange(e)){let magic=!!q.magic&&normEnemyCast(e);if(alive(e)&&(!e.disarmed26||magic)){evAttackShieldOwner=t.evShield?.owner;let v=normEnemyDamage(e,t,Math.max(0,attack57(e,magic)+(magic?Math.floor((e.cunning||0)/2)+(e.spell53||0):0)-(e.corrupt||0)-calmValue(e)-enemyAirWeak(e)-(e.evChill?.damage||0)-fearCut(e)),magic);log(e.name+' poseído golpea a '+t.name+' por '+v+'.');evOffense(e,t);evAttackShieldOwner=null;}}return true;}
const evClaw=clawEnd;clawEnd=function(t){evClaw(t);evEndEffects(t);if(t.evLance)delete t.evLance;};
const evMoveEnemy=enemyMove;enemyMove=function(e){return Math.max(e.spFearMove?0:1,evMoveEnemy(e)-(e.evChill?.move||0))};
const evReach=reachable;reachable=function(p,max){if(p?.evPath&&p.id.startsWith('p')){let a=[];for(let x=0;x<10;x++)for(let y=0;y<10;y++)if(free(x,y)&&distance(p,{x,y})<=max)a.push({x,y,d:distance(p,{x,y})});return a;}return evReach(p,max);};
const evAct=act;act=function(x,y){let p=current(),k=selected,path=p?.evPath,move=path&&k==='move'&&valid(p,k,x,y);let r=evAct(x,y);if(move){delete p.evPath;save();render();}return r;};
const evBegin=beginTurn;beginTurn=function(p){if(!alive(p))return;for(const t of [...state.party,...state.enemies,...state.fam]){if(t.evRes)delete t.evRes[p.id];for(const k of ['evAnchor'])if(t[k]?.owner===p.id)delete t[k];if(t.evShield?.owner===p.id&&evRank(p,'evRepair'))t.evShield.dur=Math.min(t.evShield.max,t.evShield.dur+evRank(p,'evRepair'));}evBegin(p);if(p.cls==='evocador'){let units=evSkeletons(p);for(const f of units.slice(Math.max(0,p.fv))){f.hp=0;log(f.name+' desaparece por falta de Voluntad.');}for(const f of units){f.acted=false;f.moved=false;}}};
const evAuto=autoFamiliar;autoFamiliar=function(p){if(p?.cls==='evocador'){for(const f of evSkeletons(p))distAuto(p,f);return;}return evAuto(p);};
const evMain=stormMain;stormMain=function(p,game=state){return evMain(p,game).filter(f=>!f.evWall&&!f.evSkeleton)};
const evNormShield=normShield;normShield=function(t){return evNormShield(t)||!!t.evShield?.dur};
const evEffects=normEffectOptions;normEffectOptions=function(t,ally){let a=evEffects(t,ally),add=(k,label)=>{if(t[k]&&(typeof t[k]!=='object'||Object.keys(t[k]).length))a.push({k,label,clear:()=>{delete t[k];}})};for(const [k,label] of ally?[['evCrystal','Cristales incrustados'],['evMist','Entumecimiento espiritual'],['evRes','Resonancia'],['evPrison','Aprisionar'],['evLance','Inmovilización de cristal'],['evMortify','Mortificar'],['evTear','Desgarro espiritual'],['evChill','Toque gélido'],['evPossess','Posesión']]:[['evShield','Escudo de Éter'],['evPreserve','Preservación'],['evAnchor','Anclaje espiritual'],['evPath','Senda espectral']])add(k,label);return a;};
const evDamage=damage;damage=function(t,n,ignore=0){let was=alive(t),marks=t.evRes?{...t.evRes}:null;let v=evDamage(t,n,ignore);if(was&&!alive(t)&&marks){delete t.evRes;for(const [id,q] of Object.entries(marks)){let p=evOwner(id),r=evRank(p,'evReverb');if(!r)continue;let list=state.enemies.filter(e=>e!==t&&alive(e)&&distance(t,e)<=1);for(const e of r===1?list.slice(0,1):list){let a=evMap(e,'evRes');a[id]={damage:q.damage,count:Math.max(1,a[id]?.count||0)};}}}return v;};
const evCheck=check;check=function(){if(state?.phase==='battle'){for(const f of state.fam)if((f.evWall||f.evSkeleton)&&!alive(evOwner(f.owner)))f.hp=0;}return evCheck();};
const EV_FIELDS=['bone31','haven31','sleep31','divine31','final31','fallen31','ossUsed31','evShield','evPreserve','evAnchor','evPath','evCrystal','evMist','evRes','evPrison','evLance','evMortify','evTear','evChill','evPossess','evCorpseUsed','evCombatUsed'];
const evNew=newEncounter;newEncounter=function(){for(const p of state.party)for(const k of EV_FIELDS)delete p[k];return evNew();};
function evMigrate(x){if(!x||x.evocation0106)return x;for(const p of x.party||[]){if(p.cls!=='evocador')continue;let map={viridian:'evcrystal',barrier:'evwall',liberate:'evanchor',ward:'evshield',dominate:'evmortify'};let l={};for(const [k,n] of Object.entries(p.learned||{})){let a=map[k]||k;if(Object.hasOwn(EV_SKILLS,a))l[a]=Math.max(l[a]||0,n);}p.learned=l;if(!Object.keys(l).length)p.learned.evshield=1;let old=p.talents||[];p.talents=old.filter(k=>Object.hasOwn(EV_TAL,k.replace(/2$/,'')));p.tp=(p.tp||0)+old.length-p.talents.length;trimWisdom(p);}x.evocation0106=true;return x;}
const evInit=initState;initState=function(x){return evInit(evMigrate(x))};const evImport=validImport;validImport=function(x){return evImport(evMigrate(x))};
const evPending=pendingReserved;pendingReserved=function(p){return evPending(p)||state.enemies.some(e=>alive(e)&&e.evPossess?.owner===p?.id&&!e.evPossess.ready);};
const evRender=render;render=function(){evRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),right=$('.right');if(!p||!right)return;for(const t of [...state.party,...state.enemies,...state.fam]){let tile=document.querySelector(`[data-x="${t.x}"][data-y="${t.y}"]`);if(!tile)continue;if(!alive(t)&&!t.evCorpseUsed&&!at(t.x,t.y)&&(selected==='evraise'||selected==='evrevive')&&evCorpse(selected,t.x,t.y)===t){let e=document.createElement('span');e.textContent='☠';e.style.color='#74d6ac';tile.append(e);tile.title+=' · Cadáver de '+t.name;continue;}if(!alive(t))continue;let info=[t.evShield?`Escudo ${t.evShield.prot}/${t.evShield.dur}`:'',t.evCrystal?'Cristales ×'+t.evCrystal.count:'',t.evMist?'Niebla ×'+t.evMist:'',Object.keys(t.evRes||{}).length?'Resonancia ×'+Object.values(t.evRes).reduce((a,b)=>a+b.count,0):'',evImmobile(t)?'Inmóvil':'',t.evPreserve?'Preservación':'',t.evPossess?'Poseído':'',t.evPath?'Senda espectral':'',t.spFearHit?'Pavor: −1 daño':'',t.spFearMove?'Pavor: −1 movimiento':'',p.spMarks?.[t.id]?'Materialización +'+p.spMarks[t.id]:'',vineBound(t)?'Parras ×'+Math.max(...Object.values(t.bindingVines)):'',t.bleedTurns?'Hemorragia ×'+t.bleedTurns:'',Object.keys(t.briarFire||{}).length?'Zarza ardiente':'',Object.keys(t.evMortify||{}).length?'Mortificado':'',Object.keys(t.evTear||{}).length?'Desgarro':''].filter(Boolean);if(info.length){tile.title+=' · '+info.join(' · ');let b=document.createElement('em');b.className='effect-chip';b.style.cssText='background:#267c59;bottom:2px;top:auto';b.textContent=info.join(' · ');tile.querySelector('.token')?.append(b);}}
 if(p.cls==='evocador'){let b=document.createElement('section');b.className='panel';let sk=evSkeletons(p);b.innerHTML='<div class="eyebrow">Éter · protección y espíritus</div><small>'+sk.length+' esqueleto(s) · requieren '+sk.length+' FV disponible al próximo turno. '+(sk.length>p.fv+getStats(p).regen?'⚠ Riesgo de perder invocaciones.':'')+'</small>';right.prepend(b);if(selected==='evwall'){let s=document.createElement('section');s.className='panel';s.innerHTML='<div class="eyebrow">Orientación del muro</div><button id="evH">Horizontal</button> <button id="evV">Vertical</button><small>Elige la casilla central de tres casillas libres.</small>';right.prepend(s);$('#evH').disabled=evWallAxis==='h';$('#evV').disabled=evWallAxis==='v';$('#evH').onclick=()=>{evWallAxis='h';render()};$('#evV').onclick=()=>{evWallAxis='v';render()};}}
 for(const e of state.enemies.filter(e=>alive(e)&&e.evPossess)){let b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Posesión · ${esc(e.name)}</div><label>Objetivo<select data-ev-pos>${state.enemies.filter(t=>alive(t)&&t!==e).map(t=>`<option value="${esc(t.id)}" ${e.evPossess.target===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><label>Desplazamiento<select data-ev-dest><option value="auto">Acercarse automáticamente</option><option value="stay">No moverse</option>${(e.root||evImmobile(e)?[]:reachable(e,enemyMove(e))).map(c=>`<option value="${c.x},${c.y}">Casilla ${c.x+1}, ${c.y+1}</option>`).join('')}</select></label><label><input type="checkbox" data-ev-mag ${e.evPossess.magic?'checked':''}> Intentar ataque mágico (si disponible)</label><button data-ev-confirm ${e.evPossess.ready?'disabled':''}>${e.evPossess.ready?'Órdenes confirmadas':'Confirmar órdenes'}</button><small>Se ejecutarán en su turno enemigo; si la casilla se ocupa, no se mueve.</small>`;right.prepend(b);let sel=b.querySelector('[data-ev-pos]');if(!e.evPossess.target)e.evPossess.target=sel.value;sel.onchange=()=>{e.evPossess.target=sel.value;save()};b.querySelector('[data-ev-mag]').onchange=ev=>{e.evPossess.magic=ev.target.checked;save()};let dest=b.querySelector('[data-ev-dest]');dest.value=e.evPossess.destination||'auto';dest.onchange=()=>{e.evPossess.destination=dest.value;save()};b.querySelector('[data-ev-confirm]').onclick=()=>{e.evPossess.ready=true;save();render()};if(p.actions<=0&&e.evPossess.owner===p.id&&!e.evPossess.ready)$('#app .status small').textContent='Confirma las órdenes de Posesión o termina el turno.';}
};

// v0.10.7 — Maestría y sobreesfuerzo propios del Éter.
function evMastery(p){return (p?.cls==='evocador'||adapted(p)==='evocador')?Math.floor((effectiveAttr(p,8)||0)/3):0;}
function evNumb(p){return Number.isSafeInteger(p?.evNumbLoads)?Math.max(0,p.evNumbLoads):0;}
function evDebt(p){return Number.isSafeInteger(p?.evActionDebt)?Math.max(0,p.evActionDebt):0;}
function evLoseActions(p){
 let lost=Math.min(Math.max(0,p.actions||0),evDebt(p));
 if(!lost)return 0;
 p.actions-=lost;p.evActionDebt=evDebt(p)-lost;
 if(p.actions===0)p.evFrozenTurn=true;
 log(p.name+' · Entumecimiento: pierde '+lost+' acción(es); quedan '+p.evActionDebt+' pendientes.');
 return lost;
}
function evOverexert(p,deficit){
 if(p.cls!=='evocador'||deficit<=0)return;
 let total=evNumb(p)+deficit,cycles=Math.floor(total/5);
 p.evNumbLoads=total%5;p.evActionDebt=evDebt(p)+5*cycles;
 log(p.name+' gana '+deficit+' carga(s) de Entumecimiento propio · '+p.evNumbLoads+'/5.');
 if(cycles){log(p.name+' queda congelado: '+5*cycles+' acciones de penalización.');evLoseActions(p);}
}
const ev107Begin=beginTurn;beginTurn=function(p){if(!alive(p))return;p.evFrozenTurn=false;ev107Begin(p);if(['evocador','mistico'].includes(p.cls)&&alive(p))evLoseActions(p);};
// Reflect only a landed melee attack, not a ranged shot from an adjacent tile or periodic damage.
const ev107EnemyDamage=normEnemyDamage;normEnemyDamage=function(e,t,n,magic){
 const reflect=alive(t)&&alive(e)&&n>0&&distance(e,t)===1&&(e.range||1)===1?evMastery(t):0;
 let v=ev107EnemyDamage(e,t,n,magic);
 if(reflect&&!t.dodged&&alive(e))evTick(e,reflect,'Maestría de Éter · reflejo');
 return v;
};
const ev107Personal=personalUsable;personalUsable=function(p){return !p?.evFrozenTurn&&ev107Personal(p);};
const ev107Can=canUseSkill;canUseSkill=function(p,k){return !p?.evFrozenTurn&&ev107Can(p,k);};
const ev107Valid=valid;valid=function(p,k,x,y){return !p?.evFrozenTurn&&ev107Valid(p,k,x,y);};
const ev107Desc=masteryDesc;masteryDesc=function(p){return p.cls==='evocador'?'Cada 3: reduce 1 daño recibido y refleja 1 daño por golpe cuerpo a cuerpo recibido (aunque lo bloquees); no refleja golpes esquivados ni ataques a distancia.':ev107Desc(p);};
const ev107Preview=previewStats;previewStats=function(p){let html=ev107Preview(p);return p.cls==='evocador'?html.slice(0,-6)+'<span>Maestría: −'+evMastery(p)+' daño recibido · +'+evMastery(p)+' reflejo cuerpo a cuerpo</span></div>':html;};
const ev107Show=showUnit;showUnit=function(p,active){let html=ev107Show(p,active);if(p.cls!=='evocador')return html;return html.slice(0,-6)+' <span class="badge" title="Maestría de Éter">Maestría: −'+evMastery(p)+' daño · reflejo '+evMastery(p)+'</span> <span class="badge" title="Cada 5 cargas propias pierdes 5 acciones; cada FV faltante añade una carga">Entumecimiento '+evNumb(p)+'/5</span>'+(evDebt(p)||p.evFrozenTurn?' <span class="badge burn-pain">Congelado · '+evDebt(p)+' acciones pendientes'+(p.evFrozenTurn?' · sin acciones este turno':'')+'</span>':'')+'</div>';};
const ev107New=newEncounter;newEncounter=function(){for(const p of state.party){delete p.evNumbLoads;delete p.evActionDebt;delete p.evFrozenTurn;}return ev107New();};
function ev107Normalize(x){if(!x)return x;for(const p of x.party||[]){if(p.cls!=='evocador')continue;p.evNumbLoads=evNumb(p)%5;p.evActionDebt=evDebt(p);p.evFrozenTurn=p.evFrozenTurn===true&&x.phase==='battle'&&p.actions===0;}return x;}
const ev107Init=initState;initState=function(x){return ev107Normalize(ev107Init(x));};
const ev107Import=validImport;validImport=function(x){if(!ev107Import(x))return false;return (x.party||[]).every(p=>['evNumbLoads','evActionDebt'].every(k=>p[k]===undefined||Number.isSafeInteger(p[k])&&p[k]>=0&&(k!=='evNumbLoads'||p[k]<5))&&(p.evFrozenTurn===undefined||typeof p.evFrozenTurn==='boolean'));};

// v0.10.8 — Proyectil gemelo: un lanzamiento físico por Misil de cristal.
const EV_TWIN_AMMO=['throwConj','throwKnife','throwStone','throwShuriken','throwDisc'];
function evTwinAmmo(p,t){return EV_TWIN_AMMO.find(k=>wildAmmoCount(p,k)>0&&(!t||distance(p,t)<=ammoRange(p,k)));}
function evTwinShot(p,t){
 if(!evRank(p,'evTwin')||!alive(t)||!normEnemy(t))return;
 const k=evTwinAmmo(p,t);if(!k)return;
 const n=Math.max(0,ammoDamage(p,k,false)-distDamageCut(p));
 wildConsume(p,k);
 // El proyectil físico no es magia ni una habilidad adicional. Conserva la mitigación normal.
 const ctx=normContext;normContext=null;
 try{const d=presenceHit(p,t,n);log(p.name+' · Proyectil gemelo ('+wildAmmoName(k)+'): '+d+' daño a '+t.name+'.');}
 finally{normContext=ctx;}
}
const ev108Desc=skillDescription;skillDescription=function(p,k,n=evN(p,k)){
 const desc=ev108Desc(p,k,n);if(k!=='evcrystal'||!evRank(p,'evTwin'))return desc;
 return desc+' · Proyectil gemelo: +1 arrojadiza física si hay munición y alcance; no gasta otra acción ni FV.';
};

// v0.10.9 — Arcano
const ARC={
 acDis:['Desintegrar','enemy',3,1,'4 daño base. +1 daño y alcance/rango.'],acVoid:['Corte de vacío','enemy',1,1,'4 daño base; crítico garantizado. Una vez por turno.'],acSing:['Singularidad','empty',2,2,'4 daño en radio 2; atrae una casilla. Una vez por combate.'],acDrain:['Drenar vida','enemy',1,1,'2 daño base y hasta 2 PS recuperados; +1 ambos/rango.'],acGather:['Recolectar','self',0,1,'Cinco piedras y una más por nivel adicional. Sin acción, una vez por turno.'],acVolley:['Ráfaga','enemy',0,2,'3 proyectiles (4 a rango 3, 5 a rango 5); daño normal +2, +1 a rangos 2 y 4. Una vez por turno.'],acExtract:['Extracción','enemy',2,1,'Recupera proyectiles propios incrustados; daño por proyectil igual al rango.'],acEmbed:['Incrustar','enemy',2,1,'Destruye proyectiles propios incrustados; daño por proyectil igual a rango +2.'],acPush:['Empuje','enemy',1,1,'2 daño, empuja 2 casillas, choque +2. Una vez por turno.'],acPull:['Atracción','enemy',3,1,'Atrae 3 casillas (+1/rango). Una vez por turno.'],acCollision:['Colisión','enemy',2,2,'5 daño, desplaza 3 casillas en dirección elegida; choque 3 daño. Una vez por turno.'],acTeleport:['Teletransporte','empty',2,1,'Teletransporta al aliado elegido hasta su movimiento +2 (+1/rango), sin acción. Una vez por turno.'],acSlow:['Ralentizar','enemy',2,1,'−1 movimiento y alcance hasta final del combate; un objetivo activo.'],acHaste:['Aceleración','ally',1,2,'Dos acciones adicionales en el turno del beneficiario. Una vez por combate.'],acZone:['Distorsión','empty',2,1,'Zona 3×3: cada casilla cuesta doble movimiento enemigo. Dura dos rondas. Una vez por combate.'],acSheep:['Polimorfia','enemy',2,2,'Oveja durante dos turnos; cualquier daño rompe el efecto. No jefes. Una vez por combate.'],acClone:['Reflejo exacto','empty',1,1,'Copia de 1 PS que atrae ataques. Dura hasta tu siguiente turno. Una vez por turno.'],acGravity:['Gravedad','enemy',0,1,'3 daño; durante próximo turno enemigo pierde PS por casilla recorrida. Una vez por turno.'],acSwap:['Intercambio','enemy',0,1,'2 daño e intercambia posiciones; +2 daño/rango.'],acCollapse:['Colapso','enemy',0,2,'6 daño + casillas recorridas este turno (máx. 6). Una vez por combate.'],acHug:['Abrazo del vacío','enemy',0,1,'3 daño; si mata, recupera 1 FV. Una vez por turno.'],acTouch:['Toque del vacío','enemy',0,1,'3 daño; crítico recupera 1 FV y 2 PS. Una vez por turno.'],acVamp:['Vampirismo','self',0,2,'Robo de vida cuerpo a cuerpo 50%, +10%/rango, turno actual y siguiente. Sin acción, una vez por combate.'],
 acChrono:['Cronósfera','self',0,3,'Todos los enemigos pierden su próximo turno.'],acHyper:['Hipernova','empty',0,3,'Rayo hasta el borde del tablero: 8 + doble nivel, atraviesa enemigos. Elige dirección.'],acWish:['Deseo','enemy',3,4,'Elimina enemigo no jefe, sin cadáver. Requiere 4 acciones.'],acHole:['Agujero negro','empty',3,3,'Radio 3: doble nivel de daño, atrae hasta 3 casillas e inmoviliza junto al centro.'],acOmni:['Omnicorte','enemy',2,3,'Hasta 5 cortes: nivel +3, máximo 2 por enemigo. Elige cada objetivo.'],acUbi:['Ubicuidad','empty',2,3,'Cinco copias de 1 PS, dos rondas; intercambio gratuito con una por turno.']};
const AC_ULT=['acChrono','acHyper','acWish','acHole','acOmni','acUbi'],AC_ONCE=['acSing','acHaste','acZone','acSheep','acCollapse','acVamp',...AC_ULT],AC_TURN=['acVoid','acGather','acVolley','acPush','acPull','acCollision','acTeleport','acClone','acGravity','acHug','acTouch'],AC_MELEE=['acGravity','acSwap','acCollapse','acHug','acTouch'];
const AC_TAL={
 acSky:['Firmamento','+1 FV máxima y +1 alcance de habilidades a distancia.','+2 FV máxima y +2 alcance en total.'],
 acReap:['Segar','Cada impacto cuerpo a cuerpo inflige 1 de daño adicional y recupera 1 PS si causa daño.'],
 acLock:['Bloqueo temporal','Con Ralentizar aprendido, cada tercer impacto cuerpo a cuerpo consecutivo sobre un mismo enemigo lo ralentiza gratis. Cambiar de enemigo reinicia la cuenta.','La primera activación de cada combate aturde un turno en lugar de ralentizar.','El primer impacto cuerpo a cuerpo del combate activa el aturdimiento. Después se requieren tres impactos por activación.'],
 acDestiny:['Forzar el destino',...[4,3,2].map(n=>'Tus habilidades infligen +1 de daño por cada '+n+' puntos de Suerte efectiva.')],
 acLuck:['Alteración del destino','+1 Suerte por nivel del personaje.'],acNova:['Supernova','Desintegrar inflige nivel de daño a enemigos adyacentes al objetivo.'],acCrit:['Desintegración crítica','Crítico de Desintegrar: +nivel daño.','Ignora armadura física.'],acDeep:['Vacío profundo','Corte de vacío: +2 daño.','Bonificación nivel +2.'],acChance:['Probabilidad favorable','Comienza combate con dos cargas de crítico.','Primer ataque natural crítico.'],acPerfect:['Instante perfecto','Primer crítico natural del combate concede una acción.'],acCarve:['Tallado psíquico','Recolectar crea cinco cuchillos normales.'],acMass:['Extracción masiva','Extrae proyectiles en radio 1.','Radio 2.'],acPierce:['Perforación profunda','Incrustar: +1 daño por proyectil.','Ignora armadura física.'],acPost:['Recuperación póstuma','Recupera proyectiles propios al morir enemigo.'],acForce:['Fuerza de impacto','Empuje y Colisión desplazan +1 casilla.','Choques aturden, máximo una vez por turno.'],acViolent:['Atracción violenta','1 daño por casilla atraída.','+nivel daño si termina adyacente.'],acJump:['Salto espacial','Primer Teletransporte del combate sin FV.','También el segundo.'],acDouble:['Doble desplazamiento','Segundo Teletransporte del turno cuesta una acción.'],acInertia:['Inercia temporal','Ralentizar reduce 2 movimiento y alcance.','Dos objetivos activos.'],acDilation:['Dilatación temporal','Aceleración añade 1 movimiento.','Añade 2 movimiento.'],acHorizon:['Horizonte de sucesos','Singularidad atrae dos casillas.','Inmoviliza junto al centro.'],acExtreme:['Gravedad extrema','Distorsión 5×5.','También −1 alcance dentro.'],acMirage:['Espejismo','Hasta dos copias.','Crea dos copias por lanzamiento.'],acDevastate:['Impacto devastador','Colapso +nivel daño.','Crítico recupera 1 FV.'],acPressure:['Presión gravitatoria','Gravedad inflige nivel si no se mueve.','Doble nivel.'],acAmbush:['Emboscada','Primer ataque cuerpo a cuerpo tras Teletransporte +2 daño.','+nivel +2.'],acVoracious:['Drenaje voraz','Drenar vida cura +2.','Críticos duplican sanación.'],acConsume:['Consunción','Matar con Drenar vida recupera 1 FV.','Recupera 2 FV.'],acHunger:['Hambre del abismo','Abrazo del vacío +nivel daño contra enemigo con menos de mitad PS.','Al matar también cura nivel PS.'],acThirst:['Sed insaciable','Críticos durante Vampirismo recuperan 1 FV, una vez por turno.','Primera muerte durante Vampirismo lo prolonga un turno.'],acFortune:['Azar favorable','Críticos naturales cuerpo a cuerpo avanzan una carga de crítico.']};
Object.assign(S,ARC);
for(const [k,d] of Object.entries(ARC))RANGE_RULES[k]=AC_MELEE.includes(k)?{fixed:1}:d[1]==='self'?{fixed:0}:{move:1,bonus:d[2],perRank:AC_ULT.includes(k)?0:1};
for(const [k,v] of Object.entries(AC_TAL)){TAL[k]=[v[0]+(v[2]?' I':''),v[1]];if(v[2])TAL[k+'2']=[v[0]+' II',v[2]];if(v[3])TAL[k+'3']=[v[0]+' III',v[3]];}
function acR(p,k){return p?.cls==='arcanista'?(hasTalent(p,k+'3')?3:hasTalent(p,k+'2')?2:Number(hasTalent(p,k))):0}
const acTO=talentOptions;talentOptions=function(p){return p.cls==='arcanista'?Object.entries(AC_TAL).flatMap(([k,v])=>v[3]?[k,k+'2',k+'3']:v[2]?[k,k+'2']:[k]):acTO(p)};
const acAttr=effectiveAttr;effectiveAttr=function(p,i){return acAttr(p,i)+(i===7&&acR(p,'acLuck')?(p.level||1):0)};
const acStats=getStats;getStats=function(p){let s=acStats(p);s.fv+=acR(p,'acSky');if(p.acHasteMove)s.move+=p.acHasteMove;return s};
const acWis=wisdomUI;wisdomUI=function(p,id,c){return acWis(p,id,c).replace(p.cls==='arcanista'?'Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.':'\u0000','Arcano · destrucción, espacio-tiempo, telequinesis y Abismo.');};
const AC_AMMO=['throwStone',...WILD_AMMO];
let acAmmo='throwKnife',acDirection=[1,0],acAlly=null;
function acN(p,k){return rank(p,k)||1}function acCount(p){return Math.min(5,3+Number(acN(p,'acVolley')>=3)+Number(acN(p,'acVolley')>=5))}function acUse(p,k){return p.acUsed?.[k]||0}function acOnce(p,k){return p.acCombat?.[k]||0}function acActions(p,k){return k==='acWish'?4:k==='acGather'||k==='acVamp'||k==='acTeleport'&&!acUse(p,k)?0:1}
function acTarget(p){return (state?.party||[]).find(a=>a.id===acAlly&&alive(a))||p}function acEmbedded(t,p){return t.acEmbedded?.[p.id]||{}}function acNum(t,p){return Object.values(acEmbedded(t,p)).reduce((a,b)=>a+b,0)}
function acStore(p,t,k){if(k==='throwStone'||!alive(t)||t.dodged)return;let key=k==='throwConj'?'conjknives':THROW_SKILLS[k];if(!key)return;let m=(t.acEmbedded??={})[p.id]??={};m[key]=(m[key]||0)+1}
function acRecover(p,t){for(const [k,n] of Object.entries(acEmbedded(t,p))){if(k==='conjknives'){let a=(p.conjured??={}).conjknives??=[];for(let i=0;i<n;i++)a.push(2)}else p.inventory[k]=(p.inventory[k]||0)+n;}if(t.acEmbedded)delete t.acEmbedded[p.id]}
const acCan=canUseSkill;canUseSkill=function(p,k){if(acOmni?.owner===p?.id&&k!=='acOmniNext')return false;if(!Object.hasOwn(ARC,k))return acCan(p,k);if(p.cls!=='arcanista'||!personalUsable(p)||!rank(p,k)||normBlocked(p,k)||p.actions<acActions(p,k))return false;if(AC_ULT.includes(k)&&(p.level<5||p.ultUsed))return false;if(AC_ONCE.includes(k)&&acOnce(p,k))return false;if(AC_TURN.includes(k)&&acUse(p,k)>=(k==='acTeleport'&&acR(p,'acDouble')?2:1))return false;if(k==='acVolley'&&!AC_AMMO.some(a=>wildAmmoCount(p,a)>=acCount(p)))return false;return true};
const acDef=skillDef;skillDef=function(p,k){if(!Object.hasOwn(ARC,k))return acDef(p,k);let d=ARC[k],n=acN(p,k),cost=k==='acTeleport'&&acOnce(p,k)<acR(p,'acJump')?0:rankedFVCost(p,k);let r=k==='acVolley'?ammoRange(p,acAmmo):k==='acTeleport'?getStats(acTarget(p)).move+1+n:k==='acHyper'?9:k==='acOmni'?getStats(p).move+2:abilityRange(p,k);if(d[1]!=='self'&&!AC_MELEE.includes(k))r+=acR(p,'acSky');return [d[0],d[1],r,cost+normMax(p,'normInterf'),d[4]+' · '+acActions(p,k)+' acción(es).']};
const acValid=valid;valid=function(p,k,x,y){if(!Object.hasOwn(ARC,k))return acValid(p,k,x,y);if(!canUseSkill(p,k))return false;let d=skillDef(p,k),t=at(x,y),q={x,y};if(k==='acTeleport'){let a=acTarget(p);return free(x,y)&&distance(p,a)<=acVisionRange(p,acRawMove(p)+acR(p,'acSky')+acN(p,k))&&distance(a,q)<=d[2]}if(k==='acHyper')return distance(p,q)>0&&distance(p,q)<=d[2];if(k==='acVolley'&&wildAmmoCount(p,acAmmo)<acCount(p))return false;if(distance(p,q)>d[2])return false;if(d[1]==='self')return t===p;if(d[1]==='empty')return free(x,y);if(d[1]==='ally')return alive(t)&&t.id.startsWith('p');if(!alive(t)||!normEnemy(t))return false;if(['acWish','acSheep'].includes(k)&&distBoss(t))return false;if(['acExtract','acEmbed'].includes(k))return acNum(t,p)>0||k==='acExtract'&&acR(p,'acMass')&&state.enemies.some(e=>alive(e)&&distance(e,t)<=acR(p,'acMass')&&acNum(e,p));if(k==='acOmni')return acAdjacent(t).length>0;return true};
function acAdjacent(t){let a=[];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&free(t.x+dx,t.y+dy))a.push({x:t.x+dx,y:t.y+dy});return a}
function acFV(p,n){p.fv=Math.min(getStats(p).fv,p.fv+n)}
function slow27(p,t){let list=state.enemies.filter(e=>e.acSlow?.[p.id]);while(list.length>=1+Number(acR(p,'acInertia')===2)){let e=list.shift();delete e.acSlow[p.id]}(t.acSlow??={})[p.id]=1+Number(acR(p,'acInertia')>0);}
function destiny27(p){
 const rank=acR(p,'acDestiny');
 return rank?Math.floor(effectiveAttr(p,7)/(5-rank)):0
}
function contact27(p,t){
 if(acR(p,'acReap'))restore(p,1);
 const level=acR(p,'acLock');
 if(!level||!rank(p,'acSlow'))return;
 const combo=p.acLockState??={};
 combo.count=(combo.target===t.id?combo.count:0)+1;
 combo.target=t.id;
 if(combo.count<3&&!(level===3&&!combo.stunned))return;
 combo.count=0;
 if(!alive(t))return;
 if(level>=2&&!combo.stunned){
  combo.stunned=true;earthControl(t,'stun',1);log('Bloqueo temporal · '+t.name+' pierde un turno.')
 }else{
  slow27(p,t);log('Bloqueo temporal · Ralentizar sobre '+t.name+'.')
 }
}
function acHit(p,t,base,{forced=false,ignore=0,melee=false,rankBonus=true,weapon=true}={}){if(!alive(t))return 0;let st=getStats(p),k=p.casting,crit=forced;if(!forced){const step44=cover44(p,t);p.attacks+=step44;crit=p.attacks%st.critEvery<step44||!!p.acFirstCrit;if(p.acFirstCrit){p.acFirstCrit=false;p.attacks=0;}}let n=base+destiny27(p)+(melee?acR(p,'acReap'):0)+(melee?spectralStrike(p,t,k):0)+(weapon?armContribution(p,melee,true):0)+(melee?strengthHit(p):0)+skill58(p,p.casting)+(p.castBonus||0)+(p.boost||0)+(rankBonus?acN(p,k)-1:0);p.boost=0;if(crit)n+=st.crit;if(k==='acDis'&&crit&&acR(p,'acCrit')){n+=p.level;if(acR(p,'acCrit')===2)ignore=t.armor||0}if(melee&&p.acAmbush){n+=acR(p,'acAmbush')===2?p.level+2:2;p.acAmbush=false;}let old=t.hp,v=damage(t,Math.max(0,n+battlePresence(p)+takeCry(p)-distDamageCut(p)),ignore),real=Math.min(old,v);if(melee&&real>0)contact27(p,t);p.acLastCrit=crit;if(crit&&!forced){if(acR(p,'acPerfect')&&!p.acPerfectUsed){p.acPerfectUsed=true;p.actions++}if(melee&&acR(p,'acFortune'))p.attacks++;}if(melee&&p.acVamp&&real>0){restore(p,Math.floor(real*p.acVamp.rate));if(crit&&acR(p,'acThirst')&&!p.talTurn.acThirst){p.talTurn.acThirst=true;acFV(p,1)}if(!alive(t)&&acR(p,'acThirst')===2&&!p.acExtended){p.acExtended=true;p.acVamp.turns++}}log(p.name+' · '+(ARC[k]?.[0]||'Arcano')+': '+v+' daño'+(crit?' (crítico)':'')+' a '+t.name);return real}
function acShift(p,t,dx,dy,count,collision=0){if(evAnchor(t)||(!dx&&!dy))return 0;let moved=0;for(let i=0;i<count&&alive(t);i++){let x=t.x+dx,y=t.y+dy;if(!free(x,y)){let other=at(x,y);if(collision){presenceHit(p,t,collision);if(other&&normEnemy(other)&&p.casting==='acCollision')presenceHit(p,other,collision);if(acR(p,'acForce')===2&&!p.talTurn.acForce){p.talTurn.acForce=true;t.stun=Math.max(t.stun||0,1)}}break;}enemyTravel(t,{x,y},1);moved++}return moved}
function acToward(t,c){return [Math.sign(c.x-t.x),Math.sign(c.y-t.y)]}
function acCopies(p){return state.fam.filter(f=>f.acClone&&f.owner===p.id&&alive(f))}
function acSpawnCopies(p,x,y,count,ubi=false){let cells=[{x,y},...Array.from({length:100},(_,i)=>({x:i%10,y:Math.floor(i/10)})).sort((a,b)=>distance(a,{x,y})-distance(b,{x,y}))];for(let c of cells){if(!count)break;if(!free(c.x,c.y))continue;evSpawn(p,c.x,c.y,{name:'Reflejo de '+p.name,icon:'✧',hp:1,max:1,dmg:0,move:0,acClone:true,acUbi:ubi,expires:state.round+(ubi?2:1)});count--}}
let acOmni=null;
function acOmniHit(p,t){let c=acAdjacent(t).sort((a,b)=>distance(p,a)-distance(p,b))[0];if(!c)return;p.acTravel=(p.acTravel||0)+distance(p,c);p.x=c.x;p.y=c.y;acHit(p,t,p.level+3,{melee:true,rankBonus:false});acOmni.hits[t.id]=(acOmni.hits[t.id]||0)+1;acOmni.left--;}
const acAdv=advancedAct;advancedAct=function(p,k,t,x,y,st){if(!Object.hasOwn(ARC,k))return acAdv(p,k,t,x,y,st);let n=acN(p,k),q={x,y},r=(a)=>acR(p,a),hit=(b,o={})=>acHit(p,t,b,o),area=(c,rad,b,extra)=>{for(let e of state.enemies.filter(e=>alive(e)&&distance(e,c)<=rad)){acHit(p,e,b,{rankBonus:false});if(alive(e)&&extra)extra(e)}};p.acUsed??={};p.acCombat??={};p.acUsed[k]=acUse(p,k)+1;p.acCombat[k]=acOnce(p,k)+1;if(AC_ULT.includes(k))p.ultUsed=true;switch(k){
case'acDis':hit(4);if(r('acNova'))for(let e of state.enemies.filter(e=>e!==t&&alive(e)&&distance(e,t)<=1))presenceHit(p,e,p.level);break;
case'acVoid':hit(4+(r('acDeep')===2?p.level+2:r('acDeep')?2:0),{forced:true});break;
case'acDrain':{let v=hit(2);restore(p,Math.min(v,(n+1+(r('acVoracious')?2:0))*(r('acVoracious')===2&&p.acLastCrit?2:1)));if(!alive(t))acFV(p,r('acConsume'));break;}
case'acGather':{let key=r('acCarve')?'knife':'stone';p.inventory[key]=(p.inventory[key]||0)+4+acN(p,'acGather');break;}
case'acVolley':{let count=acCount(p),b=ammoDamage(p,acAmmo,false)+2+Number(n>=2)+Number(n>=4),ast=skill58(p)+destiny27(p);for(let i=0;i<count;i++){wildConsume(p,acAmmo);if(!alive(t))continue;damage(t,Math.max(0,b+battlePresence(p)+takeCry(p)+(i===0?ast:0)-distDamageCut(p)));acStore(p,t,acAmmo);}break;}
case'acExtract':case'acEmbed':{let list=k==='acExtract'&&r('acMass')?state.enemies.filter(e=>alive(e)&&distance(e,t)<=r('acMass')):[t];for(let e of list){let num=acNum(e,p);if(!num)continue;if(k==='acExtract')acRecover(p,e);else delete e.acEmbedded[p.id];presenceHit(p,e,skill58(p,k)+destiny27(p)+num*(k==='acExtract'?n:n+2+Number(r('acPierce')>0)),k==='acEmbed'&&r('acPierce')===2?e.armor||0:0);}break;}
case'acPush':case'acCollision':{hit(k==='acPush'?2:5+n-1);if(alive(t)){let dir=k==='acPush'?acToward(p,t):acDirection;acShift(p,t,...dir,(k==='acPush'?2:3)+Number(r('acForce')>0),k==='acPush'?2:3+n-1)}break;}
case'acPull':{let m=acShift(p,t,...acToward(t,p),n+2);if(r('acViolent')&&m)presenceHit(p,t,m+destiny27(p)+(r('acViolent')===2&&distance(t,p)===1?p.level:0));break;}
case'acTeleport':{let a=acTarget(p);if(a===p){p.acTravel=(p.acTravel||0)+distance(p,q);if(r('acAmbush')&&!p.talTurn.acAmbush){p.acAmbush=true;p.talTurn.acAmbush=true}}a.x=x;a.y=y;break;}
case'acSlow':slow27(p,t);break;
case'acHaste':if(t===p){p.actions+=2;p.acHasteMove=r('acDilation')}else t.acHaste={actions:2,move:r('acDilation')};break;
case'acZone':(state.acZones??=[]).push({x,y,owner:p.id,radius:r('acExtreme')?2:1,rangeCut:Number(r('acExtreme')===2),expires:state.round+2});break;
case'acSheep':t.acSheep=2;break;
case'acClone':{let cap=1+Number(r('acMirage')>0),copies=acCopies(p);while(copies.length>=cap)copies.shift().hp=0;acSpawnCopies(p,x,y,Math.min(cap-copies.length,r('acMirage')===2?2:1));break;}
case'acGravity':hit(3,{melee:true});if(alive(t))t.acGravity={damage:n,still:r('acPressure')*p.level,x:t.x,y:t.y};break;
case'acSwap':{hit(n+1,{melee:true});if(alive(t)&&!evAnchor(t)){let a=p.x,b=p.y;p.x=t.x;p.y=t.y;enemyTravel(t,{x:a,y:b});p.acTravel=(p.acTravel||0)+1;}break;}
case'acCollapse':hit(6+n-1+Math.min(5+n,p.acTravel||0)+(r('acDevastate')?p.level:0),{melee:true});if(p.acLastCrit&&r('acDevastate')===2)acFV(p,1);break;
case'acHug':hit(3+(r('acHunger')&&t.hp<t.max/2?p.level:0),{melee:true});if(!alive(t)){acFV(p,1);if(r('acHunger')===2)restore(p,p.level)}break;
case'acTouch':hit(3,{melee:true});if(p.acLastCrit){acFV(p,1);restore(p,n+1)}break;
case'acVamp':p.acVamp={turns:2,rate:Math.min(1,.4+.1*n)};break;
case'acSing':case'acHole':{let hole=k==='acHole';area(q,hole?3:2,hole?2*p.level:3+n,e=>{let dir=acToward(e,q);if(dir.some(Boolean))acShift(p,e,...dir,hole?3:r('acHorizon')?2:1);if((hole||r('acHorizon')===2)&&distance(e,q)<=1)e.root=Math.max(e.root||0,1)});break;}
case'acChrono':for(let e of state.enemies.filter(alive))e.stun=Math.max(e.stun||0,1);break;
case'acHyper':{let [dx,dy]=acToward(p,q);for(let i=1;i<=(p.acCastRange??acVisionRange(p,9));i++){let e=at(p.x+dx*i,p.y+dy*i);if(alive(e)&&normEnemy(e))acHit(p,e,8+2*p.level,{rankBonus:false})}break;}
case'acWish':t.acErased=true;t.evCorpseUsed=true;t.hp=0;log(t.name+' desaparece de la existencia.');break;
case'acOmni':acOmni={owner:p.id,left:5,hits:{}};acOmniHit(p,t);break;
case'acUbi':acSpawnCopies(p,x,y,5,true);break;
}};
const acSpend=spend;spend=function(p,k){if(!Object.hasOwn(ARC,k))return acSpend(p,k);let need=acActions(p,k);p.acCastRange=skillDef(p,k)[2];acSpend(p,k);p.actions=Math.max(0,p.actions+1-need);};
const acDamage=damage;damage=function(t,n,ignore=0){let was=alive(t),v=acDamage(t,n,ignore);if(v>0&&t.acSheep)delete t.acSheep;if(was&&!alive(t)&&t.acEmbedded){for(const id of Object.keys(t.acEmbedded)){let p=state.party.find(a=>a.id===id);if(p&&acR(p,'acPost'))acRecover(p,t)}}return v};
const acHurt=hurt;hurt=function(p,t,b,ignore=0,magic=true,ability=magic,recordHit=null){if(p.cls!=='arcanista'||p.casting!=='hit')return acHurt(p,t,b,ignore,magic,ability,recordHit);let crit=(p.attacks+1)%getStats(p).critEvery===0;if(p.acFirstCrit){p.attacks=getStats(p).critEvery-1;p.acFirstCrit=false;crit=true}let melee=distance(p,t)===1&&WEAP[p.weapon][2]===1;if(melee&&p.acAmbush){b+=acR(p,'acAmbush')===2?p.level+2:2;p.acAmbush=false}let old=t.hp,v=acHurt(p,t,b+(melee?acR(p,'acReap'):0),ignore,magic,ability);if(melee&&v>0)contact27(p,t);if(crit){if(acR(p,'acPerfect')&&!p.acPerfectUsed){p.acPerfectUsed=true;p.actions++}if(melee&&acR(p,'acFortune'))p.attacks++;}if(melee&&p.acVamp){restore(p,Math.floor(Math.min(old,v)*p.acVamp.rate));if(crit&&acR(p,'acThirst')&&!p.talTurn.acThirst){p.talTurn.acThirst=true;acFV(p,1)}if(!alive(t)&&acR(p,'acThirst')===2&&!p.acExtended){p.acExtended=true;p.acVamp.turns++}}return v};
const acMove=enemyMove,acRange=enemyRange;enemyMove=function(e){return Math.max(1,acMove(e)-Math.max(0,...Object.values(e.acSlow||{})))};enemyRange=function(e){return Math.max(1,acRange(e)-Math.max(0,...Object.values(e.acSlow||{}))-Number((state.acZones||[]).some(z=>z.rangeCut&&distance(z,e)<=z.radius)))};
const acReach=reachable;reachable=function(p,max){if(!normEnemy(p)||!(state.acZones||[]).length)return acReach(p,max);let queue=[{x:p.x,y:p.y,d:0}],best=new Map([[p.x+','+p.y,0]]);while(queue.length){queue.sort((a,b)=>a.d-b.d);let a=queue.shift();for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let x=a.x+dx,y=a.y+dy,k=x+','+y,d=a.d+((state.acZones||[]).some(z=>distance(z,{x,y})<=z.radius)?2:1);if((dx||dy)&&d<=max&&free(x,y)&&d<(best.get(k)??Infinity)){best.set(k,d);queue.push({x,y,d})}}}return [...best.entries()].filter(([k,d])=>d>0).map(([k,d])=>{let [x,y]=k.split(',').map(Number);return {x,y,d}})};
const acClaw=clawEnd;clawEnd=function(e){if(e.acGravity){let g=e.acGravity;delete e.acGravity;let m=g.travel??distance(e,g);if(alive(e))evTick(e,m?m*g.damage:g.still,'Gravedad')}return acClaw(e)};
function prepare51(e){if(e.acGravity){e.acGravity.x=e.x;e.acGravity.y=e.y;}if(e.acSheep){e.stun=Math.max(e.stun||0,1);if(--e.acSheep<=0)delete e.acSheep}}
const acEnemyRound=enemyRound;enemyRound=function(){state.enemies.filter(alive).forEach(prepare51);return acEnemyRound()};
const acChoose=chooseEnemyTarget;chooseEnemyTarget=function(e,targets){let r=enemyRange(e),cells=e.root?[]:reachable(e,enemyMove(e));return targets.find(t=>t.acClone&&(distance(e,t)<=r||cells.some(c=>distance(c,t)<=r)))||acChoose(e,targets)};
const acBegin=beginTurn;beginTurn=function(p){if(!alive(p))return;delete p.acHasteMove;p.acUsed={};p.acTravel=0;p.acAmbush=false;acAlly=null;acOmni=null;if(p.acVamp&&--p.acVamp.turns<=0)delete p.acVamp;for(let f of acCopies(p))if(f.expires<=state.round||!f.acUbi)f.hp=0;state.acZones=(state.acZones||[]).filter(z=>z.expires>state.round);acBegin(p);if(p.acHaste){p.actions+=p.acHaste.actions;p.acHasteMove=p.acHaste.move;delete p.acHaste}if(p.cls==='arcanista'&&!p.acStarted){p.acStarted=true;if(acR(p,'acChance'))p.attacks=2;if(acR(p,'acChance')===2)p.acFirstCrit=true}};
const acNew=newEncounter;newEncounter=function(){state.acZones=[];for(let p of state.party)for(let k of Object.keys(p))if(k.startsWith('ac'))delete p[k];acOmni=null;return acNew()};
const acOldAct=act;act=function(x,y){let p=current(),k=selected,t=at(x,y);if(acOmni?.owner===p.id&&k==='acOmniNext'){if(!alive(t)||!normEnemy(t)||distance(p,t)>acVisionRange(p,acRawMove(p)+2+acR(p,'acSky'))||(acOmni.hits[t.id]||0)>=2||!acAdjacent(t).length)return;p.casting='acOmni';let old=normContext;normContext=p;try{acOmniHit(p,t)}finally{normContext=old;p.casting=null}if(!acOmni.left||check()){acOmni=null;selected='move'}save();render();return}if(k==='acUbiSwap'){if(!t?.acUbi||t.owner!==p.id||p.acUsed?.ubiSwap)return;let a=p.x,b=p.y;p.x=t.x;p.y=t.y;t.x=a;t.y=b;(p.acUsed??={}).ubiSwap=1;selected='move';save();render();return}if(!valid(p,k,x,y))return acOldAct(x,y);if(p.cls==='arcanista'&&k==='move')p.acTravel=(p.acTravel||0)+(reachable(p,getStats(p).move).find(c=>c.x===x&&c.y===y)?.d||distance(p,{x,y}));if(p.cls==='arcanista'&&AC_AMMO.includes(k)){let before=t.hp;let result=acOldAct(x,y);if(t.hp<before)acStore(p,t,k);save();render();return result}let result=acOldAct(x,y);if(acOmni?.left&&state.phase==='battle'){selected='acOmniNext';render()}else if(acOmni){acOmni=null;}return result};
S.acOmniNext=['Continuar Omnicorte','enemy',10,0,'Elige el siguiente enemigo o termina la secuencia.'];S.acUbiSwap=['Intercambiar reflejo','ally',10,0,'Intercambia gratuitamente la posición con una copia.'];
const acV2=valid;valid=function(p,k,x,y){let t=at(x,y);if(k==='acOmniNext')return !!acOmni&&acOmni.owner===p.id&&alive(t)&&normEnemy(t)&&distance(p,t)<=acVisionRange(p,acRawMove(p)+2+acR(p,'acSky'))&&(acOmni.hits[t.id]||0)<2&&acAdjacent(t).length>0;if(k==='acUbiSwap')return !!t?.acUbi&&t.owner===p.id&&!p.acUsed?.ubiSwap;return acV2(p,k,x,y)};
const acPending=pendingReserved;pendingReserved=function(p){return acPending(p)||!!acOmni||['acGather','acTeleport','acVamp'].some(k=>p.cls==='arcanista'&&canUseSkill(p,k)&&acActions(p,k)===0)};
const acEnd=endTurn;endTurn=function(){acOmni=null;return acEnd()};
const acNorm=normEffectOptions;normEffectOptions=function(t,ally){let a=acNorm(t,ally);for(let [k,label] of [['acSlow','Ralentizar'],['acSheep','Polimorfia'],['acGravity','Gravedad']])if(t[k])a.push({k,label,clear:()=>delete t[k]});return a};
function acMigrate(x){if(!x||x.arcane0109)return x;for(let p of x.party||[]){if(p.cls!=='arcanista')continue;let m={laser:'acDis',teleport:'acTeleport',chrono:'acSlow',stars:'acSing',drain:'acDrain'},l={};for(let [k,n] of Object.entries(p.learned||{}))if(m[k]||ARC[k])l[m[k]||k]=n;p.learned=Object.keys(l).length?l:{acDis:1};let old=p.talents||[];p.talents=old.filter(k=>Object.hasOwn(AC_TAL,k.replace(/2$/,'')));p.tp=(p.tp||0)+old.length-p.talents.length;trimWisdom(p)}x.arcane0109=true;return x}
const acInit=initState;initState=function(x){return acInit(acMigrate(x))};const acImport=validImport;validImport=function(x){return acImport(acMigrate(x))};
const acRender=render;render=function(){acRender();if(mode!=='battle'||state?.phase!=='battle')return;let p=current(),right=$('.right');if(p.cls!=='arcanista'||!right)return;for(let k of ['acGather','acTeleport','acVamp']){let b=document.querySelector(`[data-skill="${k}"]`);if(b&&canUseSkill(p,k))b.disabled=false}for(let e of state.enemies.filter(alive)){let info=[acNum(e,p)?'Proyectiles ×'+acNum(e,p):'',e.acSheep?'Oveja':'',e.acSlow?.[p.id]?'Ralentizado':'',e.acGravity?'Gravedad':''].filter(Boolean);if(info.length){let tile=document.querySelector(`[data-x="${e.x}"][data-y="${e.y}"]`);if(tile){tile.title+=' · '+info.join(' · ');let chip=document.createElement('em');chip.className='effect-chip';chip.textContent=info.join(' · ');tile.querySelector('.token')?.append(chip)}}}let b=document.createElement('section');b.className='panel';b.innerHTML='<div class="eyebrow">Arcano · espacio y proyectiles</div><small>Recorrido este turno: '+(p.acTravel||0)+' · Suerte: '+effectiveAttr(p,7)+'</small>';if(selected==='acVolley')b.innerHTML+='<label>Munición<select id="acAmmo">'+AC_AMMO.map(k=>`<option value="${k}" ${k===acAmmo?'selected':''}>${wildAmmoName(k)} (${wildAmmoCount(p,k)})</option>`).join('')+'</select></label>';if(selected==='acTeleport')b.innerHTML+='<label>Teletransportar a<select id="acAlly">'+state.party.filter(a=>alive(a)&&distance(p,a)<=acVisionRange(p,acRawMove(p)+acR(p,'acSky')+acN(p,'acTeleport'))).map(a=>`<option value="${a.id}" ${a===acTarget(p)?'selected':''}>${esc(a.name)}</option>`).join('')+'</select></label>';if(selected==='acCollision')b.innerHTML+='<label>Dirección<select id="acDir">'+[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].map((d,i)=>`<option value="${d}" ${String(d)===String(acDirection)?'selected':''}>${['↖','↑','↗','←','→','↙','↓','↘'][i]}</option>`).join('')+'</select></label>';if(acOmni)b.innerHTML+=`<small>Omnicorte: ${acOmni.left} cortes restantes.</small><button id="acContinue">Elegir siguiente objetivo</button><button id="acStop">Finalizar Omnicorte</button>`;if(acCopies(p).some(f=>f.acUbi)&&!p.acUsed?.ubiSwap)b.innerHTML+='<button id="acUSwap">Intercambiar con reflejo</button>';right.prepend(b);if($('#acAmmo'))$('#acAmmo').onchange=e=>{acAmmo=e.target.value;render()};if($('#acAlly'))$('#acAlly').onchange=e=>{acAlly=e.target.value;render()};if($('#acDir'))$('#acDir').onchange=e=>{acDirection=e.target.value.split(',').map(Number);render()};if($('#acContinue'))$('#acContinue').onclick=()=>{selected='acOmniNext';render()};if($('#acStop'))$('#acStop').onclick=()=>{acOmni=null;selected='move';render()};if($('#acUSwap'))$('#acUSwap').onclick=()=>{selected='acUbiSwap';render()};};

const acDescription=skillDescription;skillDescription=function(p,k,n=acN(p,k)){if(!ARC[k])return acDescription(p,k,n);let text=ARC[k][4];if(k==='acDis'||k==='acVoid')text=`${n+3} daño base + arma y Astucia`+(k==='acVoid'?'; crítico garantizado; una vez por turno.':'.');if(k==='acVolley')text=`${Math.min(5,3+Number(n>=3)+Number(n>=5))} proyectiles; daño normal +${2+Number(n>=2)+Number(n>=4)} cada uno; una vez por turno.`;if(k==='acExtract'||k==='acEmbed')text=`${n+(k==='acEmbed'?2:0)} daño por proyectil; `+(k==='acExtract'?'recupera munición.':'destruye munición.');return text;};

// v0.11.0 — Arcano: Maestría y Desvanecimiento. Sin cambios en otras clases.
function acFade(p){return ['arcanista','mistico'].includes(p?.cls)&&Number.isSafeInteger(p.acFadeLoads)?Math.max(0,p.acFadeLoads):0}
function acStarCount(p){return p?.cls==='arcanista'?Math.floor(Math.max(0,effectiveAttr(p,8))/3):0}
function acFadeGain(p,n){if(p.cls!=='arcanista'||n<=0)return;p.acFadeLoads=acFade(p)+n;p.acFadeThisTurn=true;p.acFadeQuiet=0;log(p.name+' · Desvanecimiento +'+n+' (×'+p.acFadeLoads+'). Movimiento y alcance −'+p.acFadeLoads+'.')}
function acFadeRemove(p,why){if(!acFade(p))return false;p.acFadeLoads--;log(p.name+' · '+why+': elimina 1 carga de Desvanecimiento (quedan '+p.acFadeLoads+').');if(!p.acFadeLoads){p.acFadeQuiet=0;p.acFadeRestCount=0}return true}
function acFadeRest(p){if(!acFade(p))return;p.acFadeRestCount=(p.acFadeRestCount||0)+1;if(p.acFadeRestCount>=2){p.acFadeRestCount=0;acFadeRemove(p,'Descanso')}}
function acFadeFinish(p){if(!acFade(p)){p.acFadeQuiet=0;return}if(p.acFadeThisTurn){p.acFadeQuiet=0;return}p.acFadeQuiet=(p.acFadeQuiet||0)+1;if(p.acFadeQuiet>=2){p.acFadeQuiet=0;acFadeRemove(p,'Recuperación natural')}}
// Compute every range from unpenalized movement, then subtract the load exactly once.
let acRawVision=0;
function acUnfaded(fn){acRawVision++;try{return fn()}finally{acRawVision--}}
function acVisionRange(p,n){return Math.max(0,n-(acRawVision?0:acFade(p)))}
const ac110Stats=getStats;getStats=function(p){let st=ac110Stats(p);if(!acRawVision&&acFade(p))st.move=Math.max(0,st.move-acFade(p));return st};
function acRawMove(p){return acUnfaded(()=>getStats(p).move)}
const ac110Range=abilityRange;abilityRange=function(p,k,n=rank(p,k)||1){if((p.cls!=='arcanista'&&!acFade(p))||acRawVision)return ac110Range(p,k,n);if(k==='move')return getStats(p).move;return acVisionRange(p,acUnfaded(()=>ac110Range(p,k,n)))};
const ac110Ammo=ammoRange;ammoRange=function(p,k){if((p.cls!=='arcanista'&&!acFade(p))||acRawVision)return ac110Ammo(p,k);return acVisionRange(p,acUnfaded(()=>ac110Ammo(p,k)))};
S.acStar=['Lluvia de estrellas','enemy',2,0,'Proyectil de Maestría: 1 daño fijo, sin acción ni FV.'];
const ac110Def=skillDef;skillDef=function(p,k){if(k==='acStar')return [S[k][0],'enemy',acStarRange(p),0,S[k][4]];if((p.cls!=='arcanista'&&!acFade(p))||acRawVision)return ac110Def(p,k);let d=acUnfaded(()=>ac110Def(p,k));if(!d)return d;if(k==='move')return [d[0],d[1],getStats(p).move,d[3],d[4]];return d[2]>0?[d[0],d[1],acVisionRange(p,d[2]),d[3],d[4]]:d};
function acStarRange(p){return acVisionRange(p,acRawMove(p)+2)}
function acStarReady(p){return p?.cls==='arcanista'&&alive(p)&&state?.phase==='battle'&&(p.acStars||0)>0&&state.enemies.some(t=>alive(t)&&distance(p,t)<=acStarRange(p))}
// Complete loss of senses only when movement AND every learned directed reach are zero.
function acBlind(p){if(p?.cls!=='arcanista'||!acFade(p)||getStats(p).move>0)return false;let ks=['hit',...Object.keys(p.learned||{}).filter(k=>ARC[k]&&ARC[k][1]!=='self')];if(p.inventory?.stone)ks.push('throwStone');if(p.inventory?.knife)ks.push('throwKnife');if(p.inventory?.shuriken)ks.push('throwShuriken');if(p.inventory?.disc)ks.push('throwDisc');if(p.inventory?.tomahawk)ks.push('throwTomahawk');if(p.conjured?.conjknives?.length)ks.push('throwConj');return !ks.some(k=>(skillDef(p,k)?.[2]||0)>0)&&!(acStarCount(p)&&acStarRange(p)>0)}
const ac110Can=canUseSkill;canUseSkill=function(p,k){if(p?.cls!=='arcanista')return ac110Can(p,k);if(k==='acStar')return acStarReady(p);if(acStarReady(p))return false;if(acBlind(p))return k==='rest'&&ac110Can(p,k);if(k==='move'&&getStats(p).move===0)return false;let d=skillDef(p,k);if(d&&['enemy','empty','area','ally','any'].includes(d[1])&&d[2]===0&&d[1]!=='ally')return false;return ac110Can(p,k)};
const ac110Valid=valid;valid=function(p,k,x,y){if(p?.cls!=='arcanista')return ac110Valid(p,k,x,y);if(k==='acStar'){let t=at(x,y);return acStarReady(p)&&alive(t)&&normEnemy(t)&&distance(p,t)<=acStarRange(p)}if(acStarReady(p)||acBlind(p)&&k!=='rest')return false;if(k==='acUbiSwap'&&distance(p,{x,y})>acVisionRange(p,9))return false;if(k==='acOmniNext'&&distance(p,{x,y})>acVisionRange(p,acRawMove(p)+2+acR(p,'acSky')))return false;return ac110Valid(p,k,x,y)};
const ac110Act=act;act=function(x,y){let p=current();if(p?.cls==='arcanista'&&selected==='acStar'){if(!valid(p,'acStar',x,y))return;let t=at(x,y),old=normContext;p.acStars--;normContext=null;let v;try{v=star58(p,t)}finally{normContext=old}log(p.name+' · Lluvia de estrellas: '+v+' daño a '+t.name+' ('+p.acStars+' proyectil(es) restantes).');if(check()||!acStarReady(p)){p.acStars=0;selected='move'}save();render();return}if(p?.cls==='arcanista'&&!valid(p,selected,x,y))return;return ac110Act(x,y)};
const ac110Begin=beginTurn;beginTurn=function(p){ac110Begin(p);if(p.cls==='arcanista'&&alive(p)){p.acFadeThisTurn=false;p.acStars=acStarCount(p);if(!acStarReady(p))p.acStars=0;if(p.acStars)log(p.name+' · Lluvia de estrellas: selecciona '+p.acStars+' objetivo(s).')}};
const ac110End=endTurn;endTurn=function(){let p=current();if(state?.phase==='battle'&&p?.cls==='arcanista'&&!p.windPending){p.acStars=0;if(alive(p))acFadeFinish(p)}return ac110End()};
const ac110Pending=pendingReserved;pendingReserved=function(p){return acStarReady(p)||ac110Pending(p)};
// Direct inventory buttons also respect total blindness and the opening selection.
const ac110Item=itemAllowed;itemAllowed=function(p,k,conj){return !(p?.cls==='arcanista'&&(acStarReady(p)||acBlind(p)))&&ac110Item(p,k,conj)};
const ac110Throw=canThrow;canThrow=function(p,k){return !(p?.cls==='arcanista'&&(acStarReady(p)||acBlind(p)))&&ac110Throw(p,k)};
const ac110Repair=repairAllowed;repairAllowed=function(p){return !(p?.cls==='arcanista'&&(acStarReady(p)||acBlind(p)))&&ac110Repair(p)};
const ac110Collect=collectStones;collectStones=function(){let p=current();if(p?.cls==='arcanista'&&(acStarReady(p)||acBlind(p)))return;return ac110Collect()};
const ac110Tach=useTach;useTach=function(){let p=current();if(p?.cls==='arcanista'&&(acStarReady(p)||acBlind(p)))return;return ac110Tach()};
const ac110Rest=restAction;restAction=function(){if(acStarReady(current()))return;return ac110Rest()};
const ac110Desc=masteryDesc;masteryDesc=function(p){return p.cls==='arcanista'?'Cada 3 de Maestría: un proyectil de 1 daño fijo al inicio de tu turno (movimiento +2), sin acción ni FV. Elige a quién alcanza cada uno.':ac110Desc(p)};
const ac110Preview=previewStats;previewStats=function(p){let html=ac110Preview(p);return p.cls==='arcanista'?html.slice(0,-6)+'<span>Maestría: '+acStarCount(p)+' estrellas de 1 daño fijo/turno</span></div>':html};
const ac110Show=showUnit;showUnit=function(p,a){let html=ac110Show(p,a);if(p.cls==='arcanista')html=html.replace('Alc. '+(getStats(p).move+1),'Alc. '+acVisionRange(p,acRawMove(p)+1));return p.cls==='arcanista'?html.slice(0,-6)+' <span class="badge">Lluvia de estrellas: '+acStarCount(p)+' × 1</span> <span class="badge" title="−1 movimiento y alcance por carga; cada dos descansos o dos turnos sin sobreesfuerzo recuperas una">Desvanecimiento ×'+acFade(p)+'</span></div>':html};
const ac110Render=render;render=function(){let p=state?.phase==='battle'?current():null;if(acStarReady(p))selected='acStar';else if(selected==='acStar')selected='move';ac110Render();if(mode!=='battle'||state?.phase!=='battle'||p?.cls!=='arcanista')return;let right=$('.right');if(!right)return;let b=document.createElement('section');b.className='panel';b.innerHTML=`<div class="eyebrow">Maestría · Desvanecimiento</div><small>Lluvia de estrellas: ${acStarCount(p)} × 1 · alcance ${acStarRange(p)}</small><small>Desvanecimiento ×${acFade(p)} · Movimiento y alcance −${acFade(p)} · Descansos ${p.acFadeRestCount||0}/2 · Turnos sin sobreesfuerzo ${p.acFadeQuiet||0}/2</small>`;if(acStarReady(p)){b.innerHTML+=`<p>Selecciona un enemigo resaltado por cada estrella (${p.acStars} restantes). Puedes repetir objetivo.</p><button id="acSkipStars">Descartar estrellas restantes</button>`;}if(acBlind(p))b.innerHTML+='<p class="notice">Sin sentidos: solo puedes descansar o terminar el turno.</p>';right.prepend(b);if($('#acSkipStars'))$('#acSkipStars').onclick=()=>{p.acStars=0;selected='move';save();render()};if(acStarReady(p)||acBlind(p)){for(let a of document.querySelectorAll('[data-skill],[data-item],#tach,#acUSwap'))if(acStarReady(p)||a.dataset.skill!=='rest')a.disabled=true;}};
const ac110Rules=rules;rules=function(){ac110Rules();let el=$('.rules h1');if(el)el.insertAdjacentHTML('afterend','<p><strong>Arcano.</strong> Por cada 3 de Maestría, Lluvia de estrellas genera al inicio del turno un proyectil de 1 daño fijo (alcance movimiento +2). Selecciona cada objetivo o descarta los restantes. Sin FV, acción ni crítico. Por cada FV faltante, Desvanecimiento reduce movimiento y alcance en 1, incluso a cero. Cada dos descansos o dos turnos completos consecutivos sin sobreesfuerzo eliminan una carga. No se cura con Purgar, agua ni pociones. Se reinicia al comenzar otro encuentro.</p>')};

// v0.11.1 — Afinidades de Teurgo y Zahorí exclusivamente.
RT.devotion=['Devoción','+2 Espíritu; Descansar recupera +1 FV.','+4 Espíritu en total; conserva +1 FV al descansar.','+6 Espíritu en total; Descansar recupera +2 FV.'];
for(let i=1;i<=3;i++)TAL['devotion'+(i===1?'':i)]=['Devoción'+(i===1?'':i===2?' II':' III'),RT.devotion[i]];
TAL.cjAdapt=['Adaptabilidad','+2/+3/+4/+5 Agilidad, Versatilidad y Aguante acumulativa por primera, segunda, tercera especialización y Tempestad (total +2/+5/+9/+14).'];
const affOptions=talentOptions;talentOptions=function(p){let a=affOptions(p);if(p.cls==='conjurador'&&specs(p).length&&!(p.level===1&&!p.id)&&!needsTempest(p))a.push('cjAdapt');return [...new Set(a)]};
function devotionRest(p){let r=talRank(p,'devotion');return Number(r>=1)+Number(r>=3)}
function cjAdaptBonus(p){return p.cls==='conjurador'&&hasTalent(p,'cjAdapt')?[0,2,5,9][Math.min(3,specs(p).length)]+(hasTalent(p,'tempestSpec')?5:0):0}
const affAttr=effectiveAttr;effectiveAttr=function(p,i){return affAttr(p,i)+(i===5?2*talRank(p,'devotion'):i===6?cjAdaptBonus(p):0)};
const affPreview=previewStats;previewStats=function(p){let h=affPreview(p),extra=[];if(talRank(p,'devotion'))extra.push('Devoción: +'+devotionRest(p)+' FV al descansar');if(cjAdaptBonus(p))extra.push('Adaptabilidad: +'+cjAdaptBonus(p)+' Versatilidad');return extra.length?h.slice(0,-6)+extra.map(x=>'<span>'+x+'</span>').join('')+'</div>':h};
const affRules=rules;rules=function(){affRules();let el=$('.rules h1');if(el)el.insertAdjacentHTML('afterend','<p><strong>Afinidades.</strong> Devoción otorga +2 Espíritu por rango y +1/+1/+2 FV al descansar. Adaptabilidad concede +2/+5/+9/+14 Versatilidad según las especializaciones desbloqueadas y Tempestad.</p>')};

function evStrikeRank(p){return p?.cls==='evocador'&&hasTalent(p,'evStrike3')?3:evRank(p,'evStrike')}
function freeEchoRest(p){return p?.cls==='mistico'&&echoRank(p,'ecoRest')===2&&!p.ecoRestFreeUsed&&!p.evFrozenTurn}
function scavenger(p){return p?.cls==='barbaro'&&hasTalent(p,'baScavenge')}

function evBonus(p,k){if(k==='enImprove'&&p?.hot45)return 1;if(free44(p,k))return 1;if(k==='enMissile')return 1;if(free37(p,k))return p.bullets37;if(k==='enSkate'||(k==='move'&&p?.rollers32))return 1;if(physicalFor(p,k))return p.physical59;if(ossFree31(p,k))return 1;if(k==='adrenaline')return 1;if(k==='move'&&p?.stamp25)return 1;if(freeShout(p,k))return 1;

 if(p?.cls==='mistico'&&!p.evFrozenTurn){
 if(k==='rest')return Number(freeEchoRest(p));
 return 0
 }
 if(p?.cls!=='evocador'||p.evFrozenTurn)return 0;
 if(k==='move')return Number(evRank(p,'evLead')===2&&!p.talTurn?.leadUsed);

 return 0;
}
function evPay(p,k){if(k==='enImprove'&&p.hot45)return;if(free44(p,k)){p.art44=(p.art44||0)+1;return}if(k==='enMissile')return;if(free37(p,k)){p.bullets37--;return}if(k==='enSkate')return;if(k==='move'&&p.rollers32){delete p.rollers32;return}if(spendPhysical(p,k))return;if(ossFree31(p,k)){p.ossUsed31=true;return}if(k==='adrenaline')return;if(k==='move'&&p.stamp25){delete p.stamp25;return}if(freeShout(p,k)){delete p.baDirector;return}

 if(!evBonus(p,k)){p.actions--;return}
 p.talTurn??={};
 if(k==='move')p.talTurn.leadUsed=true;

}

const leadAttr=effectiveAttr;effectiveAttr=function(p,i){return leadAttr(p,i)+(i===1?evRank(p,'evLead')+evStrikeRank(p):0)};
const leadDef=skillDef;skillDef=function(p,k){let s=leadDef(p,k);let extra=evRank(p,'evLead')?1:!p.copyAlly&&!p.copyEnemy&&!p.ecoSelfActive?echoRank(p,'ecoSolo'):0;if(k==='move'&&extra){s=s.slice();s[2]+=extra;s[4]='Avanza hasta '+s[2]+' casillas por una ruta libre.'}return s};
const leadPending=pendingReserved;pendingReserved=function(p){
 if(alive(p)){if(physicalFor(p,'collectStones')&&canUseSkill(p,'collectStones'))return true;
 if(freeEchoRest(p)&&canUseSkill(p,'rest'))return true;
 if(evBonus(p,'move')&&reachable(p,skillDef(p,'move')[2]).some(a=>valid(p,'move',a.x,a.y)))return true;
 if(['hit','throwConj',...Object.keys(THROW_SKILLS)].some(k=>evBonus(p,k)&&state.enemies.some(e=>alive(e)&&valid(p,k,e.x,e.y))))return true;
 }
 return leadPending(p)
};
const leadUI=talentUI;talentUI=function(p,id,c){let h=leadUI(p,id,c);return c&&p.cls==='evocador'?h.replace(EV_TAL.evStrike[2],EV_TAL.evStrike[2]+' III: '+TAL.evStrike3[1]):h};
// 0.60.3 · Eco

S.link=['Vínculo','ally',3,1,'Dura hasta tu próximo turno. Se rompe al golpear, lanzar arrojadizas, descansar o quedar sin FV. Moverte y usar consumibles lo conservan. Cada técnica usa el menor rango entre el del aliado, Vínculo y tu reserva libre (1/3/6/10/15 puntos para I–V, sin definitivas). Los puntos se reutilizan.'];
S.imitate=['Imitar','enemy',3,1,'4 de daño + Astucia y 1 más por nivel adicional. Copia ataques y protección hasta tu siguiente turno sin exigir puntos libres. Una vez por combate salvo Impostor.'];
S.echoBlow=['Ataque imitado','enemy',1,0,'Alcance del enemigo y daño básico del místico.'];
S.echoCast=['Magia imitada','enemy',1,1,'Alcance del enemigo. Daño básico más Astucia.'];
RANGE_RULES.imitate={move:1,bonus:1};
TAL.echoBond=['Afinidad I','Durante Vínculo, el aliado suma tu Maestría a la suya.'];
TAL.echoBond2=['Afinidad II','+3 Maestría permanente. El aliado recibe tu Maestría completa y 1 adicional.'];
const ecoOptions=talentOptions;talentOptions=p=>p.cls==='mistico'?['echoBond','echoBond2',...ecoKeys,...ECHO_PASSIVES]:ecoOptions(p);
const ecoDesc=masteryDesc;masteryDesc=p=>p.cls==='mistico'?'Cada 3 de Maestría recuperas 1 FV por ataque básico o lanzamiento de arrojadiza.':ecoDesc(p);
const ecoWis=wisdomUI;wisdomUI=function(p,...args){let h=ecoWis(p,...args);return p.cls==='mistico'?h.replace('Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.','Reserva puntos sin gastar para Vínculo. Ambas técnicas requieren FV suficiente. Vínculo dura hasta el inicio de tu próximo turno. Imitar también dura hasta el inicio del próximo turno. Una copia sustituye a la otra.'):h};
const ecoAttr=effectiveAttr;effectiveAttr=function(p,i){
 let v=ecoAttr(p,i);if(i!==8)return v;
 if(p.cls==='mistico'||ecoCtx?.p===p)return v+3*Number((ecoCtx?.p===p?ecoCtx.old.talents:p.talents)?.includes('echoBond2')||false);
 if(p.id&&state?.phase==='battle'){for(const m of state.party)if(m.copyAlly===p.id&&alive(m)&&(m.cls==="mistico"||ecoCtx?.p===m)){
 let ts=ecoCtx?.p===m?ecoCtx.old.talents:m.talents;
 if(ts?.includes('echoBond'))v+=effectiveAttr(m,8)+Number(ts.includes('echoBond2'));
 }}return v
};
function ecoRecover(p){if(p.cls!=='mistico')return 0;let total=Math.floor(effectiveAttr(p,8)/3)*(p.ecoSelfActive?2:1),n=Math.min(Math.max(0,getStats(p).fv-p.fv),total);if(n>0){p.fv+=n;log(p.name+' · Eco recupera '+n+' FV.')}let bonus=(total-n)*echoRank(p,'ecoOverflow');if(bonus)log(p.name+' · Persistencia +'+bonus+' de daño.');return bonus}
function ecoClear(p){
 if(!p)return;
 loseLink(p);endSelf28(p);
 if(p.copyEnemy&&echoRank(p,'ecoFriends')===2&&state?.phase==='battle')p.ecoAfter29={id:p.copyEnemy.id,round:state.round};
 delete p.copyEnemy
}
function ecoSource(p){return p?.cls==='mistico'&&p.copyAlly&&state.party.find(a=>a.id===p.copyAlly&&a.cls!=='mistico')}
function ecoRanks(p,a){
 let free=wisdomFree(p),limit=Math.min(rank(p,'link'),Math.floor((Math.sqrt(1+8*free)-1)/2)),r={};
 for(let k of skillPool(a)){let n=rank(a,k);if(n&&limit&&maxSkill26(k)>1)r[k]=Math.min(n,limit)}
 return r
}
function ecoEnemyKeys(p){return p.copyEnemy?['echoBlow',...(p.copyEnemy.magic?['echoCast']:[])]:[]}
const ecoList=availableSkills;availableSkills=function(p){
 let own=ecoList(p),a=ecoSource(p);if(!a)return p.cls==='mistico'?own.concat(ecoEnemyKeys(p)):own;
 let r=ecoRanks(p,a);return own.concat(ecoList(a).filter(k=>r[k]||k.startsWith('familiar_')&&r.summon))
};
let ecoCtx=null;
function ecoRestore(){if(ecoCtx){Object.assign(ecoCtx.p,ecoCtx.old);ecoCtx=null}}
function ecoBorrow(p,k,fn){
 let a=ecoSource(p);if(k==='acStar'||!a||!availableSkills(p).includes(k)||['link','imitate'].includes(k))return fn();
 let learned=ecoRanks(p,a),old={cls:p.cls,learned:p.learned,talents:p.talents};
 ecoCtx={p,old};Object.assign(p,{cls:a.cls,learned,talents:[...old.talents.filter(k=>ECHO_PASSIVES.includes(k)),...(a.cls==='conjurador'?specs(a):[])]});
 try{return fn()}finally{ecoRestore()}
}
const ecoStats=getStats;getStats=p=>ecoCtx?.p===p?ecoStats({...p,...ecoCtx.old}):ecoStats(p);
const ecoDef=skillDef;skillDef=function(p,k){
 if(p.cls==='mistico'&&k==='link'&&echoRank(p,'ecoSelf')){let d=ecoDef(p,k).slice();d[4]+=p.ecoSelfUsed?' Alter ego agotado.':' Selecciónate para activar Alter ego.';return d}
 if(p.cls==='mistico'&&k==='acStar')return [S.acStar[0],'enemy',acStarRange(p),0,'Proyectil de Adaptación · 1 de daño fijo sin consumir acciones.'];if(p.cls==='mistico'&&k==='imitate'&&p.imitationUsed){let d=ecoDef(p,k).slice();d[3]=3;return d}
 if(p.cls==='mistico'&&ecoEnemyKeys(p).includes(k)){let s=S[k].slice();s[2]=p.copyEnemy.range;return s}
 return ecoBorrow(p,k,()=>ecoDef(p,k))
};
const ecoCan=canUseSkill;canUseSkill=function(p,k){
 if(p.cls==='mistico'){
 if(['link','imitate'].includes(k))return personalUsable(p)&&p.actions>0&&rank(p,k)>0&&p.fv>=skillDef(p,k)[3]&&(k!=='imitate'||!p.imitationUsed||echoRank(p,'ecoFake')&&!p.secondImitation)&&!normBlocked(p,k);
 if(ecoEnemyKeys(p).includes(k))return personalUsable(p)&&p.actions>0&&p.fv>=S[k][3];
 }
 return ecoBorrow(p,k,()=>ecoCan(p,k))
};
const ecoValid=valid;valid=function(p,k,x,y){
 if(p?.cls==='mistico'&&['link','imitate',...ecoEnemyKeys(p)].includes(k)){
 let t=at(x,y);return !!t&&alive(t)&&canUseSkill(p,k)&&distance(p,t)<=skillDef(p,k)[2]&&(k==='link'?state.party.includes(t)&&(t===p?echoRank(p,'ecoSelf')&&!p.ecoSelfUsed:t.cls!=='mistico'):state.enemies.includes(t)&&(k!=='imitate'||t.id!==p.firstImitation))
 }
 return ecoBorrow(p,k,()=>ecoValid(p,k,x,y))
};
const ecoAct=act;act=function(x,y){
 let p=current(),k=selected;if(p?.cls!=='mistico')return ecoAct(x,y);
 if(!valid(p,k,x,y))return;
 if(!['link','imitate',...ecoEnemyKeys(p)].includes(k))return ecoBorrow(p,k,()=>ecoAct(x,y));
 let t=at(x,y);p.actions--;p.fv-=skillDef(p,k)[3];if(skillDef(p,k)[3]>0)echoFocus(p);
 if(k==='link'){ecoClear(p);
 if(t===p){p.ecoSelfUsed=true;p.ecoSelfActive=true;p.actions++;log(p.name+' · Alter ego: +1 acción.')}
 else{p.copyAlly=t.id;establish(p,t);if(p.copyAlly)log(p.name+' establece Vínculo con '+t.name+'.')}
 if(p.copyAlly||p.ecoSelfActive)echoPulse28(p,t,'ecoWave');
 }
 else if(k==='imitate'){ecoClear(p);if(p.imitationUsed)p.secondImitation=true;else p.firstImitation=t.id;p.imitationUsed=true;if(echoRank(p,'ecoUsurp')){t.ecoSkip=true;log(t.name+' · Usurpación anula su próximo ataque.')}
 let before=getStats(p).actions;
 delete p.ecoAfter29;p.copyEnemy={id:t.id,luck:t.luck??t.attrs?.[7]??(state.stage+1),armor:Math.max(0,t.armor||0),agility:t.agility??Math.max(0,3*(enemyMove(t)-1)),name:t.name,range:enemyRange(t),magic:state.stage>0&&!t.sealed};p.actions+=Math.max(0,getStats(p).actions-before-(p.ecoSpeedGranted||0));p.ecoSpeedGranted=Math.max(p.ecoSpeedGranted||0,getStats(p).actions-before);log(p.name+' imita a '+t.name+' e inflige '+presenceHit(p,t,3+rank(p,'imitate')+skill58(p))+' de daño.')}
 else {let magic=k==='echoCast';hurt(p,t,physicalBase(p,!magic&&p.copyEnemy.range===1)+(magic?0:general58(p)+dexBonus(p)),0,magic,magic)}
 selected='move';check();save();render()
};
const ecoStartTurn=beginTurn;beginTurn=function(p){if(p?.cls==='mistico'){p.ecoCleansed=false;ecoClear(p);p.ecoSpeedGranted=0}return ecoStartTurn(p)};
const ecoEnd=endTurn;endTurn=function(){ecoRestore();let p=current();if(p?.cls==='mistico'&&!p.windPending){endSelf28(p);acFadeFinish(p);p.acFadeThisTurn=false;p.wolf=p.tiger=p.bear=false;p.wolfTurns=0}return ecoEnd()};
const ecoNew=newEncounter;newEncounter=function(){for(let p of state.party){delete p.copyAlly;p.ecoSelfActive=false;p.ecoStars=0;ecoClear(p);delete p.ecoAfter29;p.ecoSelfUsed=false;p.ecoRestFreeUsed=false;p.ecoCasts={};p.ecoCleansed=false;p.ecoSeen=[];p.ecoNext=0;p.ecoStars=0;p.imitationUsed=false;p.firstImitation=null;p.secondImitation=false}return ecoNew()};
const ecoCheck=check;check=function(){ecoRestore();resolveResonance();checkLinks();let b=ecoCheck();if(state.phase!=='battle')state.party.forEach(ecoClear);return b};
const ecoSave=save;save=function(){ecoRestore();resolveResonance();checkLinks();return ecoSave()};
const ecoRender=render;render=function(){ecoRestore();resolveResonance();checkLinks();ecoRender();if(state?.phase!=='battle'||mode!=='battle')return;
 let p=current();if(p?.cls!=='mistico')return;
 let a=ecoSource(p),s=document.querySelector('.status');if(!s)return;
 let info=document.createElement('small');info.style.color=C.mistico.color;
 info.textContent='Eco · +'+(Math.floor(effectiveAttr(p,8)/3)*(p.ecoSelfActive?2:1))+' FV por golpe o arrojadiza · '+wisdomFree(p)+' puntos libres';
 if(a){let r=ecoRanks(p,a);info.textContent+=' · Vínculo con '+a.name+' hasta el inicio de tu próximo turno · '+(Object.keys(r).length?Object.entries(r).map(([k,n])=>(S[k]?.[0]||k)+' '+n).join(', '):'Sin técnicas disponibles')+(hasTalent(p,'echoBond')?' · Aliado +'+(effectiveAttr(p,8)+Number(hasTalent(p,'echoBond2')))+' Maestría':'')}
 if(p.copyEnemy)info.textContent+=' · Imitando a '+p.copyEnemy.name+' hasta el inicio de tu próximo turno';
 s.append(info)
};
const ecoRules=rules;rules=function(){ecoRules();document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<p><strong>Místico · Eco.</strong> '+S.link[4]+' '+S.imitate[4]+' Vínculo e Imitar exigen FV suficiente y se sustituyen entre sí. Las técnicas aliadas usan tus atributos y el sobreesfuerzo de su escuela. Cada 3 de Maestría recuperas 1 FV por golpe básico o arrojadiza.</p>')};
function ecoMigrate(x){
 if(!Array.isArray(x?.party))return x;
 for(const p of x.party){
 if(p?.cls!=='mistico'){
 if(Array.isArray(p?.talents)){
 let removed=p.talents.filter(k=>ECHO_PASSIVES.includes(k)||k==='agile'||k==='signature');
 if(removed.length){
 p.talents=p.talents.filter(k=>!removed.includes(k));
 p.tp=(p.tp??0)+removed.length;
 if(Array.isArray(p.attrs)&&p.gear&&WEAP[p.weapon]){
 if(removed.includes('vigor')&&p.hp>0)p.hp=Math.min(p.hp,getStats(p).hp);

 }
 }
 }continue}
 let l=p.learned||{};
 if(['echo','echoGuard','mirror','echoWave'].some(k=>l[k])){
 p.learned=l.link||l.echoGuard?{link:1}:{imitate:1};
 if((l.echo||l.mirror||l.echoWave)&&wisdomFree(p)>0)p.learned.imitate=1;
 }
 if(Array.isArray(p.talents)&&p.talents.includes('agile')){
 p.talents=p.talents.filter(k=>k!=='agile');p.tp=(p.tp??0)+1;

 }
 if(Array.isArray(p.talents))p.talents=[...new Set(p.talents.map(k=>k==='signature'?'echoBond':k))];
 }
 return x
}
const ecoInit=initState;initState=x=>ecoInit(ecoMigrate(x));
const ecoImport=validImport;validImport=x=>ecoImport(ecoMigrate(x));
const ecoTree={
 ecoSolo:['Individualidad','Sin Vínculo ni Imitación, Mover alcanza 1 casilla más.','+2 casillas en total.','+3 casillas en total.'],
 ecoKnow:['Autoconocimiento','+1 Versatilidad por cada 3 puntos de Sabiduría libres.','+1 Versatilidad por cada 2 puntos libres.'],
 ecoRest:['Introspección','Una vez por turno, descansar concede una acción física. Caduca al finalizar el turno.','Además, el primer descanso del combate es gratuito.'],
 ecoLegacy:['Legado','+2 Agilidad, Aguante y Versatilidad por compañero derrotado mientras siga caído.'],
 ecoSelf:['Alter ego','Usa Vínculo sobre ti una vez por combate. +1 acción y recuperación doble del Eco hasta terminar el turno. Golpes y arrojadizas lo conservan.'],
 ecoOverflow:['Persistencia','Cada FV sobrante de la Maestría del Eco añade 1 de daño al golpe o arrojadiza.','+2 de daño por FV sobrante.'],
 ecoDiscord:['Disonancia','Al romperse Vínculo, inflige 2 + Astucia a los enemigos a una casilla del antiguo aliado. No cuesta acciones ni FV.','También emites una onda propia. Ambas pueden alcanzar al mismo enemigo.','Ambas ondas infligen 4 + Astucia de daño base.'],
 ecoInterference:['Interferencia','El radio de Reverberación y Disonancia aumenta de 1 a 2 casillas.','Mantienes el radio ampliado y cada onda inflige 2 de daño adicional.'],
 ecoWave:['Reverberación','Al vincularte, inflige 2 + Astucia a enemigos a una casilla del objetivo.','También emites una onda propia. Ambas pueden alcanzar al mismo enemigo.','Ambas ondas infligen 4 + Astucia de daño base.'],

 ecoSym:['Simbiosis','Mientras estén adyacentes, ambos reciben +1 de protección.','+2 de protección en total para ambos.','+3 de protección en total para ambos.'],
 ecoDiss:['Disociación','Al romperse Vínculo, elimina un efecto negativo propio. Una vez por turno.','Elimina hasta dos efectos negativos en la misma ruptura, una vez por turno.'],
 ecoRes:['Resonancia','El aliado recupera 1 FV al usar una técnica que copiaste y usaste en esta ronda.','Ambos recuperan 1 FV.'],
 ecoUsurp:['Usurpación','Imitar elimina el ataque del objetivo en su siguiente turno. Puede moverse.'],
 ecoParasite:['Parasitación','Desvía hacia ti la mitad de la curación efectiva del imitado, redondeada hacia abajo, hasta completar tus PS.','Desvía el 75 % de la curación efectiva, redondeando hacia abajo y sin superar tus PS máximos.'],
 ecoReturn:['Represalia','Desvía al imitado hasta 2 de daño real por impacto tras tus defensas.','Hasta tu nivel, con un mínimo de 2.','Hasta tu nivel + 2.'],

 ecoGuard:['Enlace','Recibes hasta 2 de daño por impacto en lugar del aliado, tras sus defensas.','Recibes hasta tu nivel de daño, con un mínimo de 2.','Recibes hasta tu nivel + 2. El daño transferido ignora tus defensas.'],
 ecoPair:['Unísono','+2 de daño contra enemigos dañados por tu compañero de vínculo en esta ronda. Funciona en ambos sentidos.','+4 de daño en total.','+6 de daño en total.'],
 ecoAdapt:['Adaptación','Sustituye la Maestría del Eco por la del aliado. Las activaciones iniciales ocurren al vincularte, una vez por turno.'],
 ecoVar:['Versatilidad innata','+1 Versatilidad por cada aliado distinto vinculado durante el combate.','+2 por aliado distinto en total.'],
 ecoFriends:['Falsa camaradería','Mientras imitas, los demás enemigos no pueden elegirte como objetivo. El imitado sí puede.','El engaño dura una fase enemiga adicional al terminar Imitar. El imitado sigue siendo la excepción.'],
 ecoSwap:['Intercambio de identidad','Requiere Suplantación, Falsa camaradería I, Parasitación y Represalia III. Durante Imitar intercambiáis apariencias y los demás enemigos priorizan atacar al imitado.'],
 ecoHide:['Suplantación','El enemigo imitado no puede elegirte como objetivo directo.'],
 ecoSpeed:['Plagio','Sumas la Agilidad del enemigo imitado. Si carece de ella, cada casilla por encima de 1 de movimiento equivale a 3 de Agilidad.','También sumas la Suerte del imitado. Si no tiene Suerte definida, se usa el número de encuentro.'],
 ecoFake:['Impostor','Puedes imitar a un segundo enemigo diferente por 3 FV en el mismo combate.'],
 ecoMirror:['Reflejo','Tras usar una técnica copiada, tu próximo golpe básico inflige +2 de daño. No se acumula.','+4 de daño en total.','+6 de daño en total.']
};
const ecoKeys=[];
for(const [key,row] of Object.entries(ecoTree))for(let i=1;i<row.length;i++){
 let k=key+(i===1?'':i);ecoKeys.push(k);TAL[k]=[row[0]+(row.length>2?['',' I',' II',' III'][i]:''),row[i]]
}
function echoRank(p,k){let ts=ecoCtx?.p===p?ecoCtx.old.talents:p?.talents;return ts?.includes(k+'3')?3:ts?.includes(k+'2')?2:ts?.includes(k)?1:0}
function adapted(p){return p?.copyAlly&&echoRank(p,'ecoAdapt')?state.party.find(a=>a.id===p.copyAlly)?.cls:null}
function echoPulse28(p,ally,key){
 const n=echoRank(p,key);
 if(!n||!ally||state?.phase!=='battle')return;
 const boost=echoRank(p,'ecoInterference'),radius=boost?2:1;
 const base=(n===3?4:2)+area58(p)+(boost===2?2:0);
 for(const origin of n>=2?[ally,p]:[ally]){
  for(const enemy of state.enemies){
   if(!alive(enemy)||distance(enemy,origin)>radius)continue;
   const hit=presenceHit(p,enemy,base);
   log(ecoTree[key][0]+' inflige '+hit+' a '+enemy.name+'.')
  }
 }
}
function endSelf28(p){
 if(!p.ecoSelfActive)return;
 p.ecoSelfActive=false;
 echoPulse28(p,p,'ecoDiscord')
}
function loseLink(p){
 if(!p?.copyAlly)return;
 const former=state.party.find(a=>a.id===p.copyAlly);delete p.copyAlly;p.ecoStars=0;dissociate(p);
 if(p.hp>0)p.hp=Math.min(p.hp,getStats(p).hp);
 log(p.name+' · Vínculo roto.');echoPulse28(p,former,'ecoDiscord')
}
function checkLinks(){if(state?.phase==='battle')for(let p of state.party)if(echoRank(p,'ecoLegacy')&&alive(p))p.hp=Math.min(p.hp,getStats(p).hp);if(state?.phase==='battle')for(let p of state.party){
 if(p.copyAlly&&(!alive(p)||p.fv<=0||!state.party.some(a=>a.id===p.copyAlly&&alive(a))))loseLink(p);
 if(p.ecoSelfActive&&(!alive(p)||p.fv<=0))endSelf28(p)
}}
function establish(p,t){
 if(p.fv<=0){loseLink(p);return}
 let seen=p.ecoSeen??=[];if(!seen.includes(t.id))seen.push(t.id);
 let cls=adapted(p);if(!['aruspice','arcanista'].includes(cls)||p.talTurn?.echoTriggered)return;
 (p.talTurn??={}).echoTriggered=true;
 if(cls==='aruspice')masteryStart(p);
 else p.ecoStars=Math.floor(effectiveAttr(p,8)/3)
}
function shareDamage(t,v){
 if(!v||!t.id.startsWith('p'))return v;
 for(let m of state.party){
 let r=echoRank(m,'ecoGuard');if(immune31(m)||!r||m.copyAlly!==t.id||!alive(m)||!m.fv)continue;
 let n=Math.min(v,m.hp,[0,2,Math.max(2,m.level),m.level+2][r]);if(!n)break;
 v-=n;m.hp-=n;log(m.name+' · Enlace recibe '+n+' de daño por '+t.name+'.');if(!alive(m))loseLink(m)
 }return v
}
const echoStats=getStats;getStats=function(p){
 let s=echoStats(p);s.reduction+=symbiosis(p);if(p.cls==='mistico'&&ecoCtx?.p!==p){
 let cls=adapted(p),n=effectiveAttr(p,8);
 if(cls&&['aruspice','conjurador','evocador','arcanista','barbaro','encantador'].includes(cls)){s.dmg-=Math.floor(n/3);s.reduction-=Math.floor(n/5);if(cls==='evocador')s.reduction+=Math.floor(n/3)}
 s.reduction+=p.copyEnemy?.armor||0
 }return s
};
const echoAttributes=effectiveAttr;effectiveAttr=function(p,i){
 let v=echoAttributes(p,i);
 if((p.cls==='mistico'||ecoCtx?.p===p)&&i===6&&echoRank(p,'ecoKnow')){
 let q=ecoCtx?.p===p?{...p,...ecoCtx.old}:p;
 v+=Math.floor(Math.max(0,wisdomFree(q))/(4-echoRank(q,'ecoKnow')))
 }
 if(state?.phase==='battle'&&p.id&&[1,4,6].includes(i)&&echoRank(p,'ecoLegacy'))v+=2*state.party.filter(a=>a.id!==p.id&&!alive(a)).length;
 if(i===6)v+=(p.ecoSeen?.length||0)*echoRank(p,'ecoVar');
 if(i===7&&echoRank(p,'ecoSpeed')===2&&p.copyEnemy)v+=p.copyEnemy.luck??(state.stage+1);
 if(i===1&&echoRank(p,'ecoSpeed'))v+=p.copyEnemy?.agility||0;
 return v
};
function echoFocus(p){
 if(p.fv===0&&!p.focusUsed&&hasTalent(p,'focus')){p.fv=1;p.focusUsed=true;log(p.name+' · Concentración recupera 1 FV.')}
}
let echoAttacker=null,echoMagic=false;
const echoDamage=damage;damage=function(t,n,ignore=0){
 let a=echoAttacker;if(!a||!t.id.startsWith('e')||n<=0)return echoDamage(t,n,ignore);
 let extra=0;
 for(let m of state.party){
 if(!m.copyAlly||!alive(m))continue;
 let partner=m===a?m.copyAlly:m.copyAlly===a.id?m.id:null;
 if(partner&&t.ecoHits?.[partner]===state.round)extra=Math.max(extra,2*echoRank(m,'ecoPair'))
 }
 let v=echoDamage(t,n+extra+(echoMagic&&a===current()?2*echoRank(a,'power'):0),ignore);
 if(v>0){(t.ecoHits??={})[a.id]=state.round;if(extra)log(a.name+' · Unísono +'+extra+'.')}return v
};
function echoStarReady(p){return p?.ecoStars>0&&adapted(p)==='arcanista'&&state.enemies.some(t=>alive(t)&&distance(p,t)<=acStarRange(p))}
const echoPending=pendingReserved;pendingReserved=p=>echoStarReady(p)||echoPending(p);
const echoAction=act;act=function(x,y){
 let p=current(),k=selected;if(!p)return;
 let prev=echoAttacker,prevMagic=echoMagic;echoAttacker=p;echoMagic=false;
 try{
 if(p.cls==='mistico'){
 if(!valid(p,k,x,y))return;
 if(k==='acStar'){
 let t=at(x,y);p.ecoStars--;let v=star58(p,t);log(p.name+' · Lluvia de estrellas: '+v+' de daño.');selected='move';check();save();render();return
 }
 let copied=ecoEnemyKeys(p).includes(k)||!!ecoSource(p)&&!['link','imitate'].includes(k)&&availableSkills(p).includes(k);
 echoMagic=hasTalent(p,'power')&&(k==='imitate'||k==='echoCast'||(copied&&skillDef(p,k)[3]>0));if(copied&&echoRank(p,'ecoMirror'))p.ecoNext=2*echoRank(p,'ecoMirror');
 if(k==='hit'||k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)){
  const target=at(x,y);loseLink(p);
  if(target&&!alive(target)){selected='move';check();save();render();return}
 }
 }
 trackResonance(p,k,x,y);return echoAction(x,y)
 }finally{resolveResonance();echoAttacker=prev;echoMagic=prevMagic;checkLinks()}
};
const echoRest=restAction;restAction=function(){let p=current();if(p?.cls==='mistico'&&canUseSkill(p,'rest')&&state.phase==='battle'){loseLink(p);endSelf28(p);}return echoRest()};
const echoValid=valid;valid=function(p,k,x,y){if(p?.cls==='mistico'&&k==='acStar'){let t=at(x,y);return echoStarReady(p)&&!!t&&alive(t)&&state.enemies.includes(t)&&distance(p,t)<=acStarRange(p)}return echoValid(p,k,x,y)};
const echoUse=canUseSkill;canUseSkill=function(p,k){if(p?.cls==='mistico'&&k==='acStar')return echoStarReady(p);return echoUse(p,k)};
const echoBook=availableSkills;availableSkills=function(p){let a=echoBook(p);if(p.cls==='mistico'&&echoStarReady(p))a.push('acStar');return a};
const echoTarget=chooseEnemyTarget;chooseEnemyTarget=(e,targets)=>echoTarget(e,targets.filter(t=>!(t.copyEnemy?.id===e.id&&echoRank(t,'ecoHide'))));
const echoView=showUnit;showUnit=function(p,a){
 let html=echoView(p,a),tags=[];
 if(rawFlesh(p))tags.push('Carne viva +'+p.level);if(sacrificeBonus(p))tags.push('Sacrificio +'+p.bloodPower);if(symbiosis(p))tags.push('Simbiosis +'+symbiosis(p));
 if(p.ecoNext)tags.push('Reflejo +'+p.ecoNext);
 if(p.ecoStars)tags.push('Estrellas ×'+p.ecoStars);
 if(swap29(p))tags.push('Intercambio · '+esc(p.copyEnemy.name));
 else if(p.copyEnemy&&echoRank(p,'ecoFriends'))tags.push('Falsa camaradería');
 else if(p.ecoAfter29?.round===state.round&&p.ecoAfter29)tags.push('Falsa camaradería · una fase');
 if(p.copyEnemy)tags.push('Protección +'+p.copyEnemy.armor+(echoRank(p,'ecoSpeed')?' · Agilidad +'+p.copyEnemy.agility:'')+(echoRank(p,'ecoSpeed')===2?' · Suerte +'+(p.copyEnemy.luck??(state.stage+1)):''));
 if(p.ecoSeen?.length&&echoRank(p,'ecoVar'))tags.push('Versatilidad +'+p.ecoSeen.length*echoRank(p,'ecoVar'));
 if(adapted(p))tags.push('Adaptación · '+C[adapted(p)].energy);
 for(let m of state.party)if(m.copyAlly===p.id)tags.push('Vínculo · '+esc(m.name));
 return tags.length?html.slice(0,-6)+tags.map(t=>'<span class="badge">'+t+'</span>').join('')+'</div>':html
};
function symbiosis(t){
 if(state?.phase!=='battle'||!t?.id||!alive(t))return 0;
 let bonus=0;
 for(let m of state.party){
 if(!m.copyAlly||!alive(m)||!m.fv)continue;
 let a=state.party.find(q=>q.id===m.copyAlly);
 if(a&&alive(a)&&(t.id===a.id||t.id===m.id)&&distance(m,a)===1)bonus=Math.max(bonus,echoRank(m,'ecoSym'))
 }
 return bonus
}
function dissociate(p){
 if(state?.phase!=='battle'||!alive(p)||!echoRank(p,'ecoDiss')||p.ecoCleansed)return;
 for(let remaining=echoRank(p,'ecoDiss');remaining>0;remaining--){
 let q=normEffectOptions(p,true)[0];
 if(!q)for(let [k,label] of [['root','Inmovilización'],['slow','Ralentización'],['stun','Aturdimiento'],['earthDazedActive','Atontamiento']])if(p[k]>0){q={label,clear:()=>{p[k]=0}};break}
 if(!q)return;
 q.clear();p.ecoCleansed=true;log(p.name+' · Disociación elimina '+q.label+'.')
 }
}
function parasitize(t,v){
 if(!t.id.startsWith('e')||v<2||state?.phase!=='battle')return v;
 let redirected=0,original=v;
 for(let m of state.party){
 const r=echoRank(m,'ecoParasite');
 if(!alive(m)||m.copyEnemy?.id!==t.id||!r)continue;
 const left=Math.floor(original*(r===2?0.75:0.5))-redirected;
 if(left<=0)continue;
 let n=Math.min(left,Math.max(0,getStats(m).hp-m.hp));if(!n)continue;
 m.hp+=n;v-=n;redirected+=n;log(m.name+' · Parasitación desvía '+n+' PS de '+t.name+'.')
 }return v
}
let echoRealTarget=null;
function reprisal(m,v){
 let r=echoRank(m,'ecoReturn');if(!r||!m.copyEnemy||!v)return v;
 let t=state.enemies.find(e=>e.id===m.copyEnemy.id&&alive(e));if(!t)return v;
 let n=Math.min(v,t.hp,[0,2,Math.max(2,m.level),m.level+2][r]);
 let old=echoRealTarget,ctx=normContext,att=echoAttacker,wp=wildPeriodic;
 try{echoRealTarget=t;normContext=null;echoAttacker=null;wildPeriodic=true;damage(t,n)}
 finally{echoRealTarget=old;normContext=ctx;echoAttacker=att;wildPeriodic=wp}
 log(m.name+' · Represalia desvía '+n+' de daño a '+t.name+'.');return v-n
}
let echoMatch=null;
function resolveResonance(){
 let q=echoMatch;if(!q)return;echoMatch=null;
 for(let m of q.list){
 if(!alive(m)||!alive(q.p)||m.copyAlly!==q.p.id)continue;
 for(let p of echoRank(m,'ecoRes')===2?[q.p,m]:[q.p]){
 if(p.fv<getStats(p).fv){p.fv++;log(p.name+' · Resonancia recupera 1 FV.')}
 }
 }
}
function trackResonance(p,k,x,y){
 if(p.copyAlly&&echoRank(p,'ecoRes')&&availableSkills(p).includes(k)&&!['link','imitate','acStar'].includes(k)){
 (p.ecoCasts??={})[k]=state.round;return
 }
 let list=state.party.filter(m=>m.copyAlly===p.id&&m.ecoCasts?.[k]===state.round&&alive(m)&&echoRank(m,'ecoRes'));
 if(list.length&&valid(p,k,x,y))echoMatch={p,list}
}

const balanceStats=getStats;getStats=function(p){
 let st=balanceStats(p),close=contactBasic(p);
 st.unarmed=st.dmg-basicWeaponPower(p);
 st.weaponBase58=(close?power45(p):0)+(p.suit37&&close?3:0)+st.unarmed+armContribution(p,close)+(close?strengthHit(p):0);
 st.directBase=st.weaponBase58+st.general+dexBonus(p);st.dmg=st.directBase+battlePresence(p);
 return st
};
const balanceDef=skillDef;skillDef=function(p,k){
 let d=balanceDef(p,k);if(k!=='hit'||!d)return d;
 d=d.slice();d[4]=(contactBasic(p)?'Cuerpo a cuerpo · arma (incluye Fuerza) +'+armContribution(p,true):'A distancia · 50 % del arma (incluye Fuerza) +'+armContribution(p,false))+' · Destreza +'+dexBonus(p)+' · Versatilidad +'+general58(p)+(physicalFor(p,k)?' · 1 acción física':'')+' · Daño básico '+getStats(p).dmg+'. '+d[4];return d
};
const balanceRules=rules;rules=function(){balanceRules();document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<p><strong>Fuerza y alcance.</strong> Cada 3 puntos de Fuerza suman 1 de daño a golpes y habilidades cuerpo a cuerpo. A distancia solo se aplica la mitad del aporte del arma, redondeada hacia abajo. Se conservan el daño base, la Astucia y el daño propio de las arrojadizas. Cada 2 puntos de Destreza suman 1 de daño a los golpes básicos y a los lanzamientos de arrojadizas. Este bono se añade después de reducir el aporte del arma. No aumenta las habilidades. La pica y las embestidas son cuerpo a cuerpo. La distancia real al objetivo no cambia el tipo de ataque.</p>')};

function migrateDex(x){
 if(Array.isArray(x?.party))for(let p of x.party)if(Array.isArray(p?.attrs)&&p.attrs.length===9)p.attrs.push(0);
 return x
}
const dexInit=initState,dexImport=validImport;
initState=x=>dexInit(migrateDex(x));
validImport=x=>dexImport(migrateDex(x));
function freePath(p,k){return k==='evpath'&&evRank(p,'evApparition')===2&&!p.evCombatUsed?.evpath}
function grantPath(p,t,initial=false){
 t.evPath={owner:p.id,bonus:1+Number(evRank(p,'evTransit')>0),waiting:initial||p!==t,
 power:2+area58(p),level:p.level,chill:evRank(p,'evFrost'),fear:evRank(p,'evFear'),material:evRank(p,'evMaterial')};
 log(t.name+' · '+(initial?'Aparición':'Senda espectral')+' activa.')
}
function spectralStart(){
 for(let p of state.party){delete p.spMarks;if(alive(p)&&evRank(p,'evApparition'))grantPath(p,p,true)}
}
function spectralMove(p,x,y){
 let path=p.evPath;if(!path)return;
 delete p.evPath;
 let owner=evOwner(path.owner)||p,steps=distance(p,{x,y}),seen=new Set();
 for(let i=1;i<steps;i++){
 let t=at(Math.round(p.x+(x-p.x)*i/steps),Math.round(p.y+(y-p.y)*i/steps));
 if(!t||!state.enemies.includes(t)||seen.has(t))continue;
 seen.add(t);let v=presenceHit(p,t,path.power??(2+area58(owner)));log(p.name+' atraviesa a '+t.name+' · '+v+' de daño.');
 if(!alive(t))continue;
 if(path.chill)evMist(owner,t,path.chill);
 if(path.fear){t.spFearHit=true;if(path.fear===2)t.spFearMove=true}
 if(path.material&&!t.spSpent)(p.spMarks??={})[t.id]=path.material===2?3+path.level:3
 }
}
function spectralStrike(p,t,k){
 if(!t||t.spSpent||!p.spMarks?.[t.id])return 0;
 let b=p.spMarks[t.id];t.spSpent=true;for(let a of state.party)if(a.spMarks)delete a.spMarks[t.id];
 log(p.name+' · Materialización +'+b+' contra '+t.name+'.');return b
}
function fearCut(e){if(!e.spFearHit)return 0;delete e.spFearHit;return 1}
function breaksPath(p,k,x,y){
 if(k==='move'||k==='evpath')return false;
 if(['hit','charge','bird','jet','teleport','acUbiSwap','acStar','echoBlow','echoCast','throwConj','evwave','evrain','roar','chrono','vortex','airblast','airzone','geyser','tidal','quake','corona','bloodcorrupt','acChrono','acHyper','acHole','acOmni','acZone','acVoid','demonsacrifice','dragonbreath','windcopy','gel'].includes(k)||Object.hasOwn(THROW_SKILLS,k))return true;
 if(k==='acTeleport')return acTarget(p)===p;
 let t=at(x,y);return !!t&&state.enemies.includes(t)&&!['famMove','famHit','headHit','headLash'].includes(k)
}
const spAction=act;act=function(x,y){
 let p=current(),k=selected;
 if(p?.evPath&&valid(p,k,x,y)&&breaksPath(p,k,x,y))delete p.evPath;
 return spAction(x,y)
}
const spTarget=chooseEnemyTarget;chooseEnemyTarget=function(e,targets){
 const forced=challenged(e);
 if(forced&&!hidden29(e,forced))return forced.burrow?null:forced;
 let eligible=targets.filter(t=>!t.burrow&&!hidden29(e,t));
 const decoys=state.enemies.filter(t=>t!==e&&alive(t)&&!t.burrow&&maskOwner29(t));
 if(decoys.length){
  const cells=e.root||evImmobile(e)?[]:reachable(e,enemyMove(e)),r=enemyRange(e);
  const reach=t=>distance(e,t)<=r||cells.some(c=>distance(c,t)<=r);
  decoys.sort((a,b)=>distance(e,a)-distance(e,b));
  const choice=decoys.find(reach);
  if(choice||!eligible.some(reach))return choice||decoys[0]
 }
 if(!eligible.length)return null;
 if(!eligible.some(t=>t.evPath))return spTarget(e,eligible);
 let cells=e.root||evImmobile(e)?[]:reachable(e,enemyMove(e)),r=enemyRange(e);
 let options=eligible.filter(t=>distance(e,t)<=r||cells.some(c=>distance(c,t)<=r));
 let pool=options.length?options:eligible,normal=pool.filter(t=>!t.evPath);
 return spTarget(e,normal.length?normal:pool)
};
const spReserved=pendingReserved;pendingReserved=function(p){
 return !!(alive(p)&&freePath(p,'evpath')&&canUseSkill(p,'evpath'))||spReserved(p)
};
const spUI=showUnit;showUnit=function(p,a){
 let html=spUI(p,a),tags=[];
 if(p.evPath)tags.push('Espectral · +'+p.evPath.bonus+' movimiento · amenaza baja');
 if(p.spMarks&&Object.keys(p.spMarks).length)tags.push('Materialización ×'+Object.keys(p.spMarks).length);
 if(freePath(p,'evpath')&&rank(p,'evpath'))tags.push('Senda sin acción');
 return tags.length?html.slice(0,-6)+tags.map(t=>'<span class="badge">'+t+'</span>').join('')+'</div>':html
};
const spRules=rules;rules=function(){spRules();document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<p><strong>Senda espectral.</strong> Los enemigos prefieren otros blancos alcanzables. Mover cruza muros y criaturas en línea recta y daña una vez a cada enemigo atravesado. Atacar o moverse consume la Senda. El apoyo y el descanso la conservan. Si la recibes fuera de tu turno, podrás usarla en el próximo. Materialización requiere atravesar y luego atacar cuerpo a cuerpo en el mismo turno. Solo se activa una vez por enemigo y combate.</p>')};
Object.assign(S,{
 surf:['Surf','empty',3,1,'Avanza hasta 3 casillas en línea recta. Arrastra enemigos e inflige 2 + Astucia y 1 más por nivel adicional una vez por enemigo. Una vez por turno.'],
 dig:['Excavar','self',0,2,'Termina el turno bajo tierra. Al comenzar el siguiente emerge hasta a 5 casillas e inflige 4 + Astucia y 1 más por nivel adicional a enemigos adyacentes. Dos veces por combate.'],
 emerge:['Emerger','empty',5,0,'Elige una casilla libre para salir sin gastar acciones.']
});
const travelDesc=skillDescription;
skillDescription=function(p,k,n){return ['surf','dig','emerge'].includes(k)?S[k][4]:travelDesc(p,k,n)};
const travelUse=canUseSkill;
canUseSkill=function(p,k){
 if(p?.burrow)return k==='emerge'&&p.burrow.ready;
 if(k==='emerge'||(k==='surf'||k==='dig')&&(p.root||(k==='surf'?p.used?.surf:p.digs>=2)))return false;
 return travelUse(p,k)
};
function waveLane(q,dx,dy){
 const line=[];
 while(!free(q.x,q.y)){
  const e=at(q.x,q.y);
  if(!e||!state.enemies.includes(e)||e.root||e.evAnchor||evImmobile(e))return null;
  line.unshift(e);q={x:q.x+dx,y:q.y+dy}
 }
 return line
}
function rideSurf(p,x,y){
 const dx=Math.sign(x-p.x),dy=Math.sign(y-p.y),seen=new Set(),n=distance(p,{x,y});
 const lanes=new Set(waterRank(p,'surfWide')?[0,-1,1]:[0]);
 p.used.surf=true;
 for(let i=0;i<n;i++){
  const q={x:p.x+dx,y:p.y+dy};
  for(const j of lanes){
   const line=waveLane({x:q.x-j*dy,y:q.y+j*dx},dx,dy);
   if(!line){if(!j)return;lanes.delete(j);continue}
   for(const e of line){
    enemyTravel(e,{x:e.x+dx,y:e.y+dy},1);
    if(!alive(e)||seen.has(e))continue;
    seen.add(e);hurt(p,e,2);
    if(waterRank(p,'surfSlow'))e.surfSlow=1
   }
  }
  Object.assign(p,q)
 }
}
const travelMove=enemyMove;
enemyMove=e=>e.kind63==='head'?0:Math.max(0,travelMove(e)-(e.surfSlow||0));
const travelValid=valid;
valid=function(p,k,x,y){
 if(p?.burrow)return k==='emerge'&&p.burrow.ready&&free(x,y)&&distance(p.burrow,{x,y})<=p.burrow.radius;
 if(k!=='surf')return travelValid(p,k,x,y);
 if(!alive(p)||state.phase!=='battle'||p.actions<1||!canUseSkill(p,k))return false;
 const a=x-p.x,b=y-p.y,d=Math.max(Math.abs(a),Math.abs(b)),dx=Math.sign(a),dy=Math.sign(b);
 return !!(d&&d<=Math.min(3,skillDef(p,k)[2])&&(!a||!b||Math.abs(a)===Math.abs(b))&&waveLane({x:p.x+dx,y:p.y+dy},dx,dy))
};
const travelAdvanced=advancedAct;
advancedAct=function(p,k,t,x,y,st){
 if(k==='surf')return rideSurf(p,x,y);
 if(k!=='dig')return travelAdvanced(p,k,t,x,y,st);
 p.digs=(p.digs||0)+1;
 p.burrow={x:p.x,y:p.y,radius:5,restore:earthRank(p,'digRestore'),stun:earthRank(p,'digStun'),crit:earthRank(p,'digCrit')};
 p.x=p.y=-100;log(p.name+' se esconde bajo tierra.')
};
const travelBegin=beginTurn;
beginTurn=function(p){
 travelBegin(p);
 const b=p.burrow;if(!b||!alive(p))return;
 b.ready=true;
 if(b.restore)p.fv=Math.min(getStats(p).fv,p.fv+2);
 let min=10;
 for(let x=0;x<10;x++)for(let y=0;y<10;y++)if(free(x,y))min=Math.min(min,distance(b,{x,y}));
 b.radius=Math.max(5,min);selected='emerge'
};
const travelAct=act;
act=function(x,y){
 const p=current(),b=p?.burrow;
 if(!b)return travelAct(x,y);
 if(!valid(p,'emerge',x,y))return;
 delete p.burrow;Object.assign(p,{x,y,casting:'emerge'});
 for(const e of state.enemies.filter(e=>alive(e)&&distance(e,p)<=1)){
  hurt(p,e,3+rank(p,'dig'));if(b.stun&&alive(e))earthControl(e,'stun',1)
 }
 p.casting=null;p.digCritReady=b.crit;selected='move';check();save();render()
};
const travelRender=render;
render=function(){
 const b=state?.phase==='battle'&&current()?.burrow;
 if(b)selected='emerge';
 travelRender();
 if(b&&state.phase==='battle'){
  document.querySelectorAll('.right button:not([data-x]),[data-skill],#endTurn,#end').forEach(el=>el.disabled=true);
  $('.right')?.insertAdjacentHTML('afterbegin','<div class="card"><strong>Emerger</strong> · Elige una casilla iluminada a un máximo de '+b.radius+' casillas del origen ('+(b.x+1)+', '+(b.y+1)+'). Conservas tus acciones.</div>')
 }
};
const auraUse=canUseSkill;
canUseSkill=function(p,k){
 if(p&&usesAura(p)&&skillPool(p).includes(k)){
  if((p.auraSpent&&!free37(p,k))||(!p.empower&&skillDef(p,k)[3]>p.fv))return false;
 }
 return auraUse(p,k)
};
const auraRules=rules;
rules=function(){
 auraRules();
 document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<p><strong>Aura · Bárbaros y encantadores.</strong> Si te falta FV, no puedes usar la habilidad. Al gastar la última FV, la habilidad se ejecuta y el Aura se agota hasta el próximo combate. Recuperar FV no desbloquea las habilidades. Puedes moverte, golpear, descansar y usar objetos.</p>')
};
const partyAuraKeys=['baStrength','baAgility','baIntellect','baCunning','baEndurance','baSpirit','baVersatility','baLuck','baMastery','baDexterity'];
partyAuraKeys.forEach((k,i)=>{
 TAL[k]=['Aura de '+ATTR[i]+' I','+1 de '+ATTR[i]+' para ti y todo el grupo. Pasiva y acumulable. Se suspende si caes o agotas el Aura.'];
 TAL[k+'2']=['Aura de '+ATTR[i]+' II','Bono total de '+ATTR[i]+': +3 para ti y +2 para cada compañero.']
});
Object.assign(TAL,{
 baPower:['Potencia física I','+1 Destreza por cada 3 puntos de Fuerza.'],
 baPower2:['Potencia física II','+1 Destreza por cada 2 puntos de Fuerza.'],
 baPower3:['Potencia física III','Tras tres golpes básicos o lanzamientos normales en tu turno, ganas una acción física. Una vez por turno.'],
 enGenius:['Ingenio I','+1 Astucia por cada 3 puntos de Intelecto.'],
 enGenius2:['Ingenio II','+1 Astucia por cada 2 puntos de Intelecto.'],
 enGenius3:['Ingenio III','Tu primera habilidad de cada combate cuesta 0 FV.']
});
function synergy(p,i){
 const key=p.cls==='barbaro'&&i===9?'baPower':p.cls==='encantador'&&i===3?'enGenius':null;
 if(!key||!hasTalent(p,key))return 0;
 return Math.floor(effectiveAttr(p,i===9?0:2)/(hasTalent(p,key+'2')?2:3))
}
function auraValue(a,p,i){
 const k=partyAuraKeys[i];
 if(a.cls!=='barbaro'||!a.talents?.includes(k))return 0;
 const own=a===p||(a.id?a.id===p.id:a.attrs===p.attrs);
 return a.talents.includes(k+'2')?(own?3:2):1
}
function powerAttack(p,k){
 return p?.cls==='barbaro'&&hasTalent(p,'baPower3')&&(k==='hit'||k==='throwConj'||Object.hasOwn(THROW_SKILLS,k))
}
function powerProgress(p,k){chargeFocus(p,k);
 if(!powerAttack(p,k))return;
 const turn=p.talTurn??={};
 if(turn.powerCount>=3)return;
 turn.powerCount=(turn.powerCount||0)+1;
 if(turn.powerCount===3){grantPhysical(p);log(p.name+' · Potencia física: una acción física.')}
}
function geniusFree(p,k){if(k==='enImprove'&&p.hot45===2)return false;
 return p.cls==='encantador'&&hasTalent(p,'enGenius3')&&!p.geniusUsed&&skillPool(p).includes(k)
}
let auraLoading=null;
function partyAura(p,i,base=false){
 const game=auraLoading||state,creation=!p.id&&draft.some(d=>d===p||d.attrs===p.attrs);
 if(!creation&&(!p.id||!game?.party?.some(a=>a.id===p.id)))return 0;
 const team=creation?draft:game.party;
 return team.reduce((sum,a)=>sum+((creation||base||game.phase!=='battle'||(alive(a)&&!a.auraSpent))?auraValue(a,p,i):0),0)
}
function auraContext(x,fn){
 const prev=auraLoading;auraLoading=x;
 try{return fn(x)}finally{auraLoading=prev}
}
const baInit=initState,baValid=validImport;
initState=x=>auraContext(x,baInit);
validImport=x=>auraContext(x,baValid);
const baLabel=attrLabel;
attrLabel=function(p,i){let b=partyAura(p,i);const extra=synergy(p,i);return baLabel(p,i)+(extra?' <small class="gear-bonus">+'+extra+(i===9?' Potencia física':' Ingenio')+'</small>':'')+(b?' <small class="gear-bonus">+'+b+' Aura</small>':'')};
const baUnit=showUnit;
showUnit=function(p,a){
 const h=baUnit(p,a),bonus=battlePresence(p),tags=partyAuraKeys.map((k,i)=>{const n=partyAura(p,i);return n?'+'+n+' '+ATTR[i]:''}).filter(Boolean);
 if(bonus)tags.push('Presencia bélica +'+bonus+' daño');return tags.length?h.replace(/<\/div>$/,'<small class="gear-bonus">Auras · '+tags.join(' · ')+'</small></div>'):h
};
function syncPartyAura(){
 if(state?.phase!=='battle')return;
 const lost=state.party.filter(a=>a.cls==='barbaro'&&(!alive(a)||a.auraSpent)&&!a.baInactive&&a.talents?.some(k=>partyAuraKeys.includes(k)));
 for(const a of state.party)if(a.baInactive&&alive(a)&&!a.auraSpent)delete a.baInactive;
 if(!lost.length)return;
 for(const a of lost){a.baInactive=true;log(a.name+' deja de proyectar sus auras.')}
 for(const p of state.party){
  const n=lost.reduce((sum,a)=>sum+auraValue(a,p,1),0);
  const st=getStats(p);
  p.saves=Math.min(p.saves,st.saves);p.hp=Math.min(p.hp,st.hp);p.fv=Math.min(p.fv,st.fv);
  if(n){
   const ag=effectiveAttr(p,1);
   p.actions=Math.max(0,p.actions-(Math.floor((ag+n)/7)-Math.floor(ag/7)));

  }
 }
}
const baDamage=damage,baSave=save,baCheck=check;
damage=function(t,...args){let v=baDamage(t,...args);if(v>0){earnIra(t);if(t.baFrenzy&&combatRank(t,'baFrenzyTal'))earnIra(t);secondWind(t)}if(!alive(t)&&state?.party?.includes(t)){for(const e of state.enemies)if(e.baChallenge?.id===t.id)delete e.baChallenge;if(t.cls==='barbaro')syncPartyAura()}return v};
save=function(){syncPartyAura();return baSave()};
check=function(){syncPartyAura();return baCheck()};
const baRules=rules;
rules=function(){baRules();document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<p><strong>Auras del bárbaro.</strong> Cada aura concede +1 al grupo desde la creación. En nivel II concede +3 al portador y +2 al resto. Potencia física convierte Fuerza en Destreza e Ingenio convierte Intelecto en Astucia. Ambas conversiones incluyen las auras activas. Varios bárbaros suman sus auras sin límite de distancia. Al caer o agotar el Aura dejan de aportar estadísticas. El equipo y las habilidades aprendidas se conservan. En la base vuelven todas las bonificaciones.</p><p><strong>Presencia bélica.</strong> Cada bárbaro aporta +1 de daño por cada 3 de Maestría a los impactos directos de golpes, arrojadizas y habilidades del grupo. Se suman los aportes individuales antes de aplicar la protección. No aumenta el daño periódico ni el de invocaciones.</p>')};

function battlePresence(p){
 const game=auraLoading||state,creation=!p.id&&draft.some(d=>d===p||d.attrs===p.attrs);
 const team=creation?draft:game?.party;
 if(!creation&&(!p.id||!team?.some(q=>q.id===p.id)))return 0;
 let total=0;
 for(const q of team){
  if(!creation&&game.phase==='battle'&&(!alive(q)||q.auraSpent))continue;
  const cls=ecoCtx?.p===q?ecoCtx.old.cls:q.cls;
  if(cls==='barbaro'||(cls==='mistico'&&adapted(q)==='barbaro'))
   total+=Math.floor(effectiveAttr(q,8)/3)
 }
 return total
}
function presenceHit(p,t,n,ignore=0){return battleHit(p,t,n+battlePresence(p)+takeCry(p),ignore)}
const BA25=['sniper','bladeStorm','stampede'];
const new26=['adrenaline','disarm','guardAura'];
const barbarianSkills=[...new26,...BA25,'baHymn','baExecute','baProvoke','focusShot','heavyShot','berserk','baShock','baFury','separate','knockdown','lowKick','shout','maneuver','prepare','charge','intervene','headhunter','cry','pummel'];
Object.assign(S,{
 sniper:['Disparo de francotirador','enemy',1,3,'3 acciones · Daño del ataque a distancia + 15 + Astucia. Crítico garantizado sin alterar el contador. Alcance del arma +4.'],
 bladeStorm:['Filotormenta','self',0,3,'2 acciones · Tres golpes cuerpo a cuerpo + Astucia contra todos los enemigos adyacentes. Entre giros puedes avanzar una casilla.'],
 stampede:['Estampida','self',0,3,'1 acción · Grito de 3 + Astucia. Tú ahora y cada aliado alcanzado en su siguiente turno ganáis un movimiento gratis con +5 casillas.'],
 adrenaline:['Adrenalina','self',0,2,'Acciones libres durante este turno.'],
 disarm:['Desarmar','enemy',1,1,'Impide ataques básicos, lanzamientos y críticos durante el siguiente turno enemigo.'],
 guardAura:['Aura de protección','self',0,2,'Protección móvil para el grupo.'],
 baHymn:['Himno','self',0,1,'Recupera 1 FV en grupo y potencia la siguiente habilidad ofensiva. Una vez por combate.'],
 baExecute:['Ejecutar','enemy',1,1,'Golpe contra un enemigo con menos del 50 % de PS. Una vez por turno.'],
 baProvoke:['Provocar','enemy',4,1,'Obliga al enemigo a perseguirte. Una vez por combate.'],
 focusShot:['Disparo concentrado','enemy',2,1,'Recupera 3 FV después del impacto.'],
 heavyShot:['Disparo potente','enemy',2,3,'Disparo de gran potencia.'],
 berserk:['Berserker','self',0,1,'Requiere arma cuerpo a cuerpo. Obtienes 2 de Ira si tienes el talento y 2 acciones físicas este turno. Una vez por combate.'],
 baShock:['Conmocionar','enemy',4,1,'Grito dirigido que atonta al objetivo.'],
 baFury:['Furia','self',0,1,'Grito que daña a los enemigos cercanos. Una vez por combate salvo reactivación con Ira.'],
 separate:['Separación','enemy',1,1,'Salta hacia atrás y lanza un arma si dispones de munición. Una vez por combate.'],
 knockdown:['Derribar','enemy',1,1,'Aturde durante un turno. Una vez por combate.'],
 lowKick:['Patada','enemy',1,1,'El objetivo pierde una acción y no puede usar habilidades en su siguiente turno. Una vez por combate.'],
 shout:['Fuerza implacable','area',3,1,'Grito en cono que atonta.'],
 maneuver:['Maniobra','enemy',1,1,'Lanza un arma arrojadiza y elige su rebote.'],
 prepare:['Preparación','self',0,1,'Evita el siguiente ataque y responde.'],
 charge:['Carga','enemy',3,1,'Corre hacia un enemigo y golpéalo.'],
 intervene:['Intervención','ally',3,1,'Corre junto a un aliado e intercepta su próximo ataque recibido.'],
 headhunter:['Rebanacabezas','enemy',1,1,'Lanza un arma arrojadiza con fuerza sobrenatural.'],
 cry:['Grito de guerra','self',0,1,'Potencia el siguiente ataque del grupo.'],
 pummel:['Zurrar','enemy',1,1,'Golpea y debilita al enemigo.']
});
TAL.baScavenge3=['Rebuscar III','Cada recolección da 5 piedras, 5 cuchillos y 2 shurikens. Conservas la acción física adicional de la primera recolección.'];
TAL.baScavenge4=['Rebuscar IV','Cada recolección da 5 piedras, 5 cuchillos, 3 shurikens y 1 tomahawk (+8 de daño, alcance movimiento +1). Conservas la acción física adicional de la primera recolección.'];
TAL.baScavenge2=['Rebuscar II','Cada recolección da 10 piedras y 2 cuchillos. Conservas la acción física adicional de la primera recolección de cada combate.'];
TAL.baScavenge=['Rebuscar I','Recoges 7 piedras en lugar de 5. La primera vez por combate ganas una acción física durante ese turno.'];
TAL.baIra=['Ira I','Cada impacto que te cause daño genera 1 de Ira. Con 5 recuperas Furia tras gastarla. La siguiente Furia tiene +3 de daño y +2 de radio.'];
TAL.baIra2=['Ira II','También ganas 1 de Ira por cada Zurrar y Rebanacabezas, incluso con Acrobacia. Sin límite por turno.'];
TAL.baIra3=['Ira III','Ganas 1 de Ira al comenzar cada turno. Cada ataque que te dañe avanza un paso el contador de críticos.'];
function iraRank(p){
 if(p?.cls!=='barbaro')return 0;
 return hasTalent(p,'baIra3')?3:hasTalent(p,'baIra2')?2:hasTalent(p,'baIra')?1:0
}
function refreshFury(p){
 if(!p.baFurySpent||p.baIraPoints!==5||!iraRank(p))return;
 p.baIraPoints=0;p.baFurySpent=false;p.baFuryBoost=true;
 log(p.name+' consume 5 de Ira y recupera Furia potenciada (+3 de daño y +2 de radio).')
}
function earnIra(p,min=1){
 if(iraRank(p)<min||!alive(p)||state?.phase!=='battle')return;
 p.baIraPoints=Math.min(5,(p.baIraPoints||0)+1);refreshFury(p)
}
function furyRadius(p){return getStats(p).move+1+combatRank(p,'baVoice')+(p.baFuryBoost?2:0)}
function castFury(p){
 const r=furyRadius(p),bonus=p.baFuryBoost?3:0;
 log(p.name+' lanza Furia'+(bonus?' potenciada':'')+' en un radio de '+r+' casillas.');
 p.baFurySpent=true;p.baFuryBoost=false;
 for(const e of state.enemies.filter(e=>alive(e)&&distance(e,p)<=r))hurt(p,e,4+bonus);
 refreshFury(p)
}
TAL.baAcrobat=['Acrobacia I','El lanzamiento de Separación inflige 3 de daño adicional.'];
TAL.baAcrobat2=['Acrobacia II','Mantienes el +3. Si conoces Rebanacabezas, lo usas al nivel aprendido sin gastar más acciones ni FV. Consume una sola arrojadiza.'];
function separationLanding(p,t){
 if(!alive(t)||distance(p,t)!==1||p.root||evImmobile(p)||evAnchor(p))return null;
 const n=rank(p,'separate')+1,x=p.x+(p.x-t.x)*n,y=p.y+(p.y-t.y)*n;
 return free(x,y)?{x,y}:null
}
function launchHead(p,t,a,extra=0){
 const base=ammoDamage(p,a,false)+2+extra,old=p.casting;
 wildConsume(p,a);p.casting='headhunter';earnIra(p,2);
 log(p.name+' utiliza Rebanacabezas con '+wildAmmoName(a)+'.');
 try{hurt(p,t,base,0,false,true)}finally{p.casting=old}
}
function separation(p,t){
 const q=separationLanding(p,t),a=barbChoice(p);
 (p.baFinishers??={}).separate=true;
 if(a){
  const extra=hasTalent(p,'baAcrobat')?3:0;
  if(hasTalent(p,'baAcrobat2')&&rank(p,'headhunter'))launchHead(p,t,a,extra);
  else{
   const n=ammoDamage(p,a,false)+battlePresence(p)+skill58(p)+extra+takeCry(p)+ecoRecover(p)+rawFlesh(p)-distDamageCut(p);
   wildConsume(p,a);
   const v=battleHit(p,t,Math.max(0,n));
   log(p.name+' lanza '+wildAmmoName(a)+' durante Separación e inflige '+v+' de daño.')
  }
 }
 Object.assign(p,q);
 log(p.name+' retrocede '+(rank(p,'separate')+1)+' casillas con Separación.'+(a?'':' Sin munición.'))
}
TAL.baCombo=['Paliza I','Después de Carga, el siguiente Zurrar contra ese enemigo inflige 2 de daño adicional.'];
TAL.baCombo2=['Paliza II','Ese Zurrar tampoco consume acción. Sigue costando 1 FV.'];
function comboReady(p,t){
 return !!p?.baTarget&&p.baTarget===t?.id&&alive(t)&&hasTalent(p,'baCombo')
}
function comboFree(p,k){
 return k==='pummel'&&hasTalent(p,'baCombo2')&&!!p.baTarget&&state?.enemies?.some(e=>comboReady(p,e)&&distance(p,e)===1)
}
function barbAmmo(p){return [...Object.keys(THROW_SKILLS),'throwConj'].filter(k=>wildAmmoCount(p,k)>0)}
function barbChoice(p){let list=barbAmmo(p);return list.includes(p.baAmmo)?p.baAmmo:list[0]}
function rushCell(p,t,k){
 if(distance(p,t)===1)return p;
 if(p.root||evImmobile(p))return null;
 return reachable(p,getStats(p).move+1+(k==='charge'?2*combatRank(p,'baRush'):0)).find(q=>distance(q,t)===1)
}
function interceptAttack(t){
 const g=t.baGuard;delete t.baGuard;
 if(g){
  const p=state.party.find(a=>a.id===g.id);
  if(alive(p)&&!p.burrow){if(combatRank(p,'baBodyguard')===2)recoverBattleFV(p,1,'Guardaespaldas');log(p.name+' intercepta el ataque dirigido a '+t.name+'.');return [p,g.armor]}
 }
 return [t,0]
}
function takeCry(p){let n=p.baCry||0;
 if(action24?.p===p&&action24.skill){
  n+=weapon32(p,'enFocus')+steel45(p)+(contactSkill(action24.k)?power45(p):0);

 }delete p.baCry;return n+musicDamage(p)}
function barbAct(p,k,t,st){
 const n=rank(p,k)||1;
 if(k==='knockdown'||k==='lowKick'){
  (p.baFinishers??={})[k]=true;
  // hurt añade Astucia y el incremento de rango común.
  const base=physicalBase(p,true)+barbImpact(k,n)-(n-1);
  hurt(p,t,base,0,false,true);
  if(alive(t)&&!t.dodged){
   if(k==='knockdown'){
    if(earthControl(t,'stun',1))log('Derribar · '+t.name+' queda aturdido un turno.')
   }else{
    t.baKicked=true;t.sealed=Math.max(t.sealed||0,1);
    log('Patada · '+t.name+' pierde una acción y no podrá usar habilidades en su próximo turno.')
   }
  }
  return
 }
 if(k==='charge'||k==='intervene'){
  const q=rushCell(p,t,k);shockWave(p,false);p.x=q.x;p.y=q.y;shockWave(p,true);
  if(k==='intervene'){
   t.baGuard={id:p.id,armor:2*(n-1)+(combatRank(p,'baBodyguard')?2:0)};
   log(p.name+' protege a '+t.name+' hasta el inicio de su próximo turno.');return
  }
  if(alive(t))hurt(p,t,st.unarmed+2,0,false,true);
  if(hasTalent(p,'baCombo'))p.baTarget=alive(t)?t.id:null;
 }else if(k==='pummel'){
  earnIra(p,2);const combo=comboReady(p,t);if(combo)delete p.baTarget;
  hurt(p,t,physicalBase(p,true)+(combo?2:0)-(n-1),0,false,true);
  if(alive(t)&&!t.dodged){t.baWeak=Math.max(t.baWeak||0,n);log(t.name+' · Zurrar: −'+t.baWeak+' de daño durante su próximo turno.')}
 }else if(k==='cry'){
  const b=2+n+effectiveAttr(p,3);
  for(const a of state.party)if(alive(a)&&!a.burrow&&distance(p,a)<=st.move+2+combatRank(p,'baVoice'))a.baCry=Math.max(a.baCry||0,b);
  log(p.name+' · Grito de guerra: +'+b+' al siguiente ataque de cada aliado en alcance.')
 }else{
  launchHead(p,t,barbChoice(p))
 }
}
function barbImpact(k,n){return 2*n+(k==='lowKick'?2:0)}
const baDescOld=skillDescription,baDefOld=skillDef,baUseOld=canUseSkill;
skillDescription=function(p,k,n=rank(p,k)||1){
 switch(k){
 case 'sniper':case 'bladeStorm':case 'stampede':return S[k][4]+(k==='stampede'?' Radio '+stampRadius(p)+'.':'')+' Una vez por combate.';
 case 'adrenaline':return '0 acciones · +'+(n===1?1:2)+' acciones y +'+rush26(n)+' casillas al moverte este turno. Una vez por combate.';
 case 'guardAura':return '+'+guard26(n)+' protección para ti y los aliados a '+radius26(p,n)+' casillas por '+duration26(n)+' turnos. Una vez por combate. Termina al caer o agotar el Aura.';
 case 'disarm':return 'Golpe cuerpo a cuerpo + '+(n-1)+'. '+S[k][4]+' Permite habilidades. Una vez por combate.';
 case 'baHymn':return 'Grito · Tú y tus aliados a '+hymnRadius(p)+' casillas o menos recuperáis 1 FV y ganáis +'+2*n+' al daño de la siguiente habilidad ofensiva. Una vez por combate.';
 case 'baExecute':return 'Golpe cuerpo a cuerpo + '+(2*n+2)+' + Astucia. Requiere menos del 50 % de PS. Una vez por turno.';
 case 'baProvoke':return 'Grito · Solo puede atacarte a ti durante '+n+' turno(s) enemigos. Una vez por combate.';
 case 'berserk':return S[k][4]+' +'+(n-1)+' al daño de los golpes básicos cuerpo a cuerpo realizados con esas acciones.';
 case 'focusShot':case 'heavyShot':return 'Daño del ataque a distancia + '+shotBonus(k,n)+' + Astucia. '+(k==='focusShot'?'Recupera 3 FV al terminar. ':'')+(loadedShot(p,k)?'Sin coste de acciones.':'Cuesta 3 acciones.');
 case 'baShock':return 'Grito · '+(n+1)+' + Astucia de daño. Atonta durante un turno (−'+n+' movimiento y alcance). Una vez por turno.';
 case 'baFury':return 'Grito · '+(n+3+(p.baFuryBoost?3:0))+' + Astucia de daño a todos los enemigos en un radio de '+furyRadius(p)+' casillas. Una vez por combate. Ira permite reactivarla.'+(p.baFuryBoost?' Potenciada.':p.baFurySpent?' Ya utilizada.':'');
 case 'separate':return 'Elige un enemigo adyacente. Salta '+(n+1)+' casillas en sentido contrario, incluso sobre obstáculos. El destino debe estar libre. Lanzas desde el origen si tienes munición. Una vez por combate.'+(state?.phase==='battle'&&p.baFinishers?.separate?' Ya utilizada.':'');
 case 'lowKick':case 'knockdown':return 'Golpe cuerpo a cuerpo + '+barbImpact(k,n)+' + Astucia. '+S[k][4]+(state?.phase==='battle'&&p.baFinishers?.[k]?' Ya utilizada.':'');
 case 'shout':return 'Apunta el cono a una casilla. '+(n+1)+' + Astucia de daño y −'+(n>=3?2:1)+' al movimiento y alcance en el próximo turno. Una vez por turno.';
 case 'maneuver':return 'Daño arrojadizo + Astucia. Elige un segundo enemigo a 2 casillas del primero para recibir el '+((n+1)*25)+' % del impacto, incluido el crítico. Una vez por turno.';
 case 'prepare':return 'Evita el próximo ataque hasta tu siguiente turno y contraataca con un golpe o una arrojadiza a distancia.'+(n>1?' +'+(2*(n-1))+' de daño.':'')+' Una vez por turno.';
 case 'charge':return 'Desde 2 casillas, corre hasta quedar adyacente. Golpe cuerpo a cuerpo + '+(n+1)+' + Astucia. Requiere ruta libre.';
 case 'intervene':return 'Recibes el próximo ataque al aliado con tus defensas y +'+(2*(n-1))+' de protección hasta tu siguiente turno. Puedes estar ya a su lado.';
 case 'pummel':return 'Golpe cuerpo a cuerpo + Astucia. El objetivo inflige '+n+' menos de daño en su próximo turno. No se acumula.'+(comboFree(p,k)?' Paliza lista · sin acción contra el objetivo de Carga.':'');
 case 'cry':return 'Tú y los aliados a '+(getStats(p).move+2+combatRank(p,'baVoice'))+' casillas o menos ganan +'+(n+2)+' + Astucia al siguiente impacto. No se acumula.';
 case 'headhunter':return 'Consume una arrojadiza. Daño habitual + '+(n+1)+' + Astucia. Avanza dos posiciones hacia el crítico y conserva el sobrante.';
 default:return baDescOld(p,k,n)
 }
};
skillDef=function(p,k){
 if(!barbarianSkills.includes(k)){
 const d=baDefOld(p,k);
 if(d&&geniusFree(p,k))return [d[0],d[1],d[2],0,d[4]+' Ingenio · 0 FV en el primer uso.'];
 return d
}
 let d=S[k].slice();d[4]=skillDescription(p,k);
 if(isShot(k)){
  const a=shotChoice(p);d[2]=shotReach(p,a)+(k==="sniper"?4:0);d[3]=shotCost(p,k);
  d[4]+=' '+shotName(p,a)+(a&&a!=='equipped'?' · Consume una unidad.':'');
 }
 if(k==='baShock'||k==='baProvoke')d[2]=getStats(p).move+3+combatRank(p,'baVoice');
 if(k==='shout'||k==='charge'||k==='intervene')d[2]=getStats(p).move+2+(k==='charge'?2*combatRank(p,'baRush'):k==='shout'?combatRank(p,'baVoice'):0);
 if(k==='headhunter'||k==='maneuver'){let a=barbChoice(p);d[2]=a?ammoRange(p,a):0;d[4]+=a?' '+wildAmmoName(a)+' ×'+wildAmmoCount(p,a):' Sin munición.'}
 return d
};
canUseSkill=function(p,k){
 if(k==='disarm'&&!contactBasic(p))return false;
 if(k==='bladeStorm'&&(p.actions<2||!contactBasic(p)))return false;
 if(isShot(k)&&(!shotChoice(p)||(!loadedShot(p,k)&&p.actions<3)||(!p.empower&&p.fv<shotCost(p,k))))return false;
 if(k==='berserk'&&!contactBasic(p))return false;
 if((new26.includes(k)||k==='baHymn'||k==='baProvoke'||k==='berserk')&&p.baFinishers?.[k])return false;
 if(k==='baFury'&&p.baFurySpent)return false;
 if(k==='separate'&&(p.root||evImmobile(p)||evAnchor(p)))return false;
 if((k==='separate'||k==='knockdown'||k==='lowKick')&&p.baFinishers?.[k])return false;
 if(limitedBarb.includes(k)&&p.used?.[k])return false;
 if((k==='headhunter'||k==='maneuver')&&!barbChoice(p))return false;
 if(barbarianSkills.includes(k)&&p.cls==='mistico'&&!p.empower&&p.fv<1)return false;
 return baUseOld(p,k)
};
const barbUnit=showUnit,barbRender=render;
showUnit=function(p,a){
 const parts=[];
 if(state?.phase==='battle'&&iraRank(p)){
  parts.push('Ira '+(p.baIraPoints||0)+'/5');
  if(p.baFuryBoost)parts.push('Furia potenciada');
  if(iraRank(p)===3){let c=getStats(p).critEvery;parts.push(p.baIraCrit?'Crítico listo':'Crítico '+(p.attacks||0)%c+'/'+c)}
 }
  if(p.guard26&&!p.auraSpent&&alive(p))parts.push('Aura · '+p.guard26.left+' turnos · radio '+radius26(p,p.guard26.n));
 if(protect26(p))parts.push('Protección +'+protect26(p));
 if(p.rush26)parts.push('Adrenalina +'+p.rush26+' movimiento');
 if(acR(p,'acLock')&&rank(p,'acSlow')){
  const c=p.acLockState,e=state.enemies?.find(t=>t.id===c?.target&&alive(t));
  parts.push('Bloqueo temporal · '+(acR(p,'acLock')===3&&!c?.stunned?'Aturdimiento listo':e&&c.count?esc(e.name)+' '+c.count+'/3':'0/3'))
 }
 if(p.weapon32)parts.push(S[p.weapon32.k][0]+' '+p.weapon32.n+(p.weapon32.master47?' · +'+p.weapon32.master47+' daño':''));
 if(p.suit37)parts.push('Exotraje · '+p.suit37.hp+'/'+p.suit37.max+' PS · 3 protección');
 if(p.bullets37)parts.push('Tiempo bala · '+p.bullets37+' disparos');
 if(p.master37)parts.push('Obra maestra · +'+p.master37+' Agilidad, Versatilidad y Aguante');
 if(p.enRepair)parts.push('Robot de reparación · +'+rate35(p.enRepair.n)+'/turno · reserva '+Math.max(0,p.armorDur-getStats(p).dur)+'/'+p.enRepair.n);
 if(p.enShoulder)parts.push('Torreta de hombro · '+p.enShoulder.rounds32.length+' proyectiles');
 if(p.armor32)parts.push(S[p.armor32.k][0]+' · +'+scale41(p.armor32.n)+' '+enchants32[p.armor32.k][2]+(p.armor32.master47?' · +'+p.armor32.master47+' durabilidad':''));
 if(p.cls==='encantador'||p.drive46)parts.push('Sobremarcha · '+(p.drive46||0)+'/3');if(p.forge45)parts.push('Mejorar arma · +'+p.forge45+'/'+cap45(p));if(p.hot45)parts.push('Forja en caliente preparada');if(p.super32)parts.push('Superencantamiento · golpe ×'+p.super32/100+' + '+boost44(p)+' de daño');
 if(hook38(p))parts.push('Arpón · '+hook38(p).name+' · '+p.line38.left+' turno(s)');if(p.rollers32)parts.push('Patines · mover +'+p.rollers32);
 for(const [field,label] of Object.entries({heavy:'Armadura pesada',burn:'Quemadura',break:'Desmantelamiento',stunned:'Derribado',taunt:'Provocado',prison:'Prisión',disarm:'Desarmado',lock:'Arpón',mute:'Sin habilidades',debt:'Acción reducida',crystal:'Cristales',numb:'Entumecimiento',daze:'Atontado',gravity:'Gravedad',res:'Resonancia',tear:'Desgarro espiritual',mort:'Mortificar',wither:'Marchitamiento',flare:'Bengala'}))if(p[field+'62'])parts.push(label+(typeof p[field+'62']==='number'?' ×'+p[field+'62']:''));
 if(p.venom63)parts.push('Veneno · '+p.venom63.n+' PS × '+p.venom63.left);
 if(p.parasite63)parts.push('Parásito · '+p.parasite63.left);
 if(p.progress63)parts.push('Corrupción progresiva · '+p.progress63);
 if(p.marks63)parts.push('Disformidad ×'+p.marks63);
 if(p.pain61)parts.push('Sufrimiento enemigo ×'+p.pain61);
 if(p.bleed61)parts.push('Desgarro · '+p.bleed61);
 if(p.fury61)parts.push('Furia · próximo ataque normal contra un aliado');
 if(p.calm61)parts.push('Calma · −1 daño');
 if(p.berserk59)parts.push('Berserker · '+p.berserk59+' físicas con bono cuerpo a cuerpo');
 if(p.bone31)parts.push('Armadura ósea +'+p.bone31);
 if(p.haven31)parts.push('Santuario · '+p.haven31.left);
 if(p.sleep31)parts.push('Hibernación');
 if(p.divine31)parts.push('Escudo divino');
 if(p.final31)parts.push('Sacrificio final · '+p.final31);
 if(p.fallen31)parts.push('Sacrificio irreversible');
 if(p.stamp25)parts.push('Estampida · movimiento +5');
 if(p.baDirector)parts.push('Grito adicional');
 if(p.baOrch)parts.push('Orquesta +'+p.baOrch+' Astucia');
 if(p.hymnBonus)parts.push('Himno +'+p.hymnBonus);
 if(p.baSongs&&combatRank(p,'baSymphony'))parts.push('Sinfonía +'+p.baSongs*combatRank(p,'baSymphony'));

 if(combatRank(p,'baFocus'))parts.push('Concentración '+(p.baFocusCount||0)+'/'+focusLimit(p));
 if(p.baAim)parts.push('Puntería letal lista');
 if(p.baReady)parts.push('Preparación activa');
 if(p.baCry)parts.push('Grito +'+p.baCry);
 if(p.baGuard)parts.push('Intervención · '+esc(state.party.find(q=>q.id===p.baGuard.id)?.name||''));
 const target=state?.enemies?.find(t=>comboReady(p,t));
 if(target)parts.push('Paliza · '+esc(target.name));
 let h=barbUnit(p,a);return parts.length?h.replace(/<\/div>$/,'<small class="gear-bonus">'+parts.join(' · ')+'</small></div>'):h
};
render=function(){
 barbRender();if(state?.phase!=='battle'||mode!=='battle'||!['headhunter','maneuver','separate'].includes(selected))return;
 const p=current(),b=document.querySelector('[data-skill="'+selected+'"]');if(!b)return;
 if(selected==='separate'){
  for(const t of state.enemies){
   if(!valid(p,selected,t.x,t.y))continue;
   const q=separationLanding(p,t);
   const tile=r=>document.querySelector('[data-x="'+r.x+'"][data-y="'+r.y+'"]');
   const from=tile(t),to=tile(q);if(!from||!to)continue;
   from.title+=' · Aterrizaje ('+(q.x+1)+', '+(q.y+1)+')';
   to.style.boxShadow='inset 0 0 0 2px #4bd8c1';to.title='Aterrizaje al elegir a '+t.name;
   from.onmouseenter=()=>to.style.outline='3px solid #ffc466';
   from.onmouseleave=()=>to.style.outline=''
  }
  b.insertAdjacentHTML('afterend','<small>Destino marcado en turquesa. '+(!barbChoice(p)?'Sin munición · solo salto.':hasTalent(p,'baAcrobat2')&&rank(p,'headhunter')?'Rebanacabezas gratis · Nv. '+rank(p,'headhunter')+' · +3 daño':hasTalent(p,'baAcrobat')?'Lanzamiento normal · +3 daño':'Lanzamiento normal')+'</small>');
  if(!barbChoice(p))return
 }
 const box=document.createElement('div');box.className='campsection';
 box.innerHTML='<strong>Elige una arrojadiza</strong><div class="flex">'+barbAmmo(p).map(k=>'<button class="smallbtn '+(barbChoice(p)===k?'primary':'')+'" data-ba-ammo="'+k+'">'+wildAmmoName(k)+' ×'+wildAmmoCount(p,k)+' · Alc. '+ammoRange(p,k)+'</button>').join('')+'</div>';
 b.after(box);box.querySelectorAll('button').forEach(el=>el.onclick=()=>{p.baAmmo=el.dataset.baAmmo;render()})
};
const limitedBarb=['baExecute','baShock','maneuver','prepare','shout'];
function coneEnemies(p,x,y){
 const dx=x-p.x,dy=y-p.y,r=getStats(p).move+2+combatRank(p,'baVoice');
 return state.enemies.filter(e=>{
  const a=e.x-p.x,b=e.y-p.y,dot=a*dx+b*dy;
  return alive(e)&&distance(p,e)<=r&&dot>0&&Math.abs(a*dy-b*dx)<=dot
 })
}
function bounceOptions(t){return state.enemies.filter(e=>alive(e)&&e!==t&&distance(t,e)<=2)}
let bouncePick=null,bounceTarget=null;
function choosingBounce(p){
 return bouncePick&&selected==='maneuver'&&bouncePick.p===p&&bouncePick.round===state.round&&bouncePick.ammo===barbChoice(p)&&alive(bouncePick.first)
}
const aimValid=valid,aimAct=act,aimRender=render;
valid=function(p,k,x,y){
 if(k==='maneuver'&&choosingBounce(p)){
  const f=bouncePick.first;
  return aimValid(p,k,f.x,f.y)&&bounceOptions(f).includes(at(x,y))
 }
 return aimValid(p,k,x,y)
};
act=function(x,y){
 if(selected!=='maneuver'){bouncePick=null;return aimAct(x,y)}
 const p=current();
 if(!valid(p,selected,x,y))return;
 if(choosingBounce(p)){
  const f=bouncePick.first;
  bounceTarget=at(x,y);bouncePick=null;
  try{return aimAct(f.x,f.y)}finally{bounceTarget=null}
 }
 const first=at(x,y);
 if(!bounceOptions(first).length)return aimAct(x,y);
 bouncePick={p,first,round:state.round,ammo:barbChoice(p)};render()
};
render=function(){
 if(state?.phase!=='battle'||!choosingBounce(current()))bouncePick=null;
 aimRender();
 if(state?.phase!=='battle'||mode!=='battle')return;
 if(bouncePick){
  const s=document.querySelector('#app .status small');
  if(s){
   const b=document.createElement('button');b.textContent='Cambiar objetivo inicial';
   b.onclick=()=>{bouncePick=null;render()};
   s.textContent='Maniobra · Desde '+bouncePick.first.name+' elige el enemigo que recibirá el rebote. ';s.append(b)
  }
  const b=document.querySelector('[data-skill="maneuver"]');
  if(b){b.textContent='Elige el rebote · Pulsa aquí para volver';b.onclick=()=>{bouncePick=null;render()}}
 }
 if(selected==='shout'){
  const p=current(),tiles=[...document.querySelectorAll('[data-x]')];
  for(const tile of tiles)if(valid(p,'shout',+tile.dataset.x,+tile.dataset.y)){
   const list=coneEnemies(p,+tile.dataset.x,+tile.dataset.y);
   tile.title='Fuerza implacable · '+list.map(e=>e.name).join(', ');
   tile.onmouseenter=()=>{for(const t of tiles)if(list.includes(at(+t.dataset.x,+t.dataset.y)))t.style.outline='3px solid #ffc466'};
   tile.onmouseleave=()=>{for(const t of tiles)t.style.outline=''}
  }
 }
};
function barbTechnique(p,k,t,x,y){
 const n=rank(p,k)||1;(p.used??={})[k]=true;
 if(k==='baShock'){
  hurt(p,t,2);
  if(alive(t)&&earthControl(t,'airDaze',n))log(t.name+' · Conmocionar: −'+n+' de movimiento y alcance en su siguiente turno.');
  return
 }
 if(k==='prepare'){
  p.baReady=n;log(p.name+' se prepara para esquivar y contraatacar.');return
 }
 if(k==='shout'){
  for(const e of coneEnemies(p,x,y)){
   hurt(p,e,2);
   if(alive(e))earthControl(e,'airDaze',n>=3?2:1)
  }
  log(p.name+' lanza Fuerza implacable.');return
 }
 const a=barbChoice(p),base=ammoDamage(p,a,false)-(n-1);
 wildConsume(p,a);
 const second=bounceTarget;
 let original=0;
 hurt(p,t,base,0,false,true,v=>original=v);
 if(alive(second)&&original>0&&!t.dodged){
  const v=battleHit(p,second,Math.floor(original*(n+1)/4));
  log('Maniobra rebota hacia '+second.name+' e inflige '+v+' de daño.')
 }
}
function preparedCounter(p,e){
 const extra=2*(p.baReady-1);delete p.baReady;
 log(p.name+' evita el ataque de '+e.name+' con Preparación.');
 counterAttack(p,e,extra)
}
function counterAttack(p,e,extra){
 const d=distance(p,e);
 if(d===1){
  const old=p.casting;p.casting='hit';
  try{hurt(p,e,getStats(p).directBase+extra,0,false,false)}finally{p.casting=old}
  return
 }
 const candidates=barbAmmo(p).filter(a=>ammoRange(p,a)>=d).sort((a,b)=>ammoDamage(p,a)-ammoDamage(p,b));
 const a=candidates.includes(p.baAmmo)?p.baAmmo:candidates[0];
 if(!a){log('Sin arrojadizas con alcance suficiente para responder.');return}
 const n=ammoDamage(p,a)+extra+takeCry(p)-distDamageCut(p);
 wildConsume(p,a);const v=battleHit(p,e,Math.max(0,n));
 log(p.name+' responde con '+wildAmmoName(a)+' e inflige '+v+' de daño.')
}
const combatTalents={
 baOrchestra:['Orquesta','Himno te concede +1 Astucia por cada aliado afectado hasta el fin del combate.','Cada participante obtiene +1 Astucia por cada uno de los demás hasta el fin del combate.'],
 baConductor:['Director de orquesta','Tras Himno, otro grito este turno no consume acción.','Ese grito tampoco consume FV.'],
 baSymphony:['Sinfonía',...[1,2,3].map(n=>'Tus gritos infligen +'+n+' de daño por cada grito anterior de este turno.')],
 baExecutioner:['Verdugo','Ejecutar ignora la mitad de la protección, redondeando hacia arriba.','Ejecutar ignora toda la protección.'],
 baMassacre:['Masacre','Si Ejecutar mata, recuperas la FV gastada.','Al matar también puedes volver a usar Ejecutar este turno.'],
 baAim:['Puntería letal','Tras un crítico, el próximo Disparo potente no gasta acciones. Una vez por turno.','Además, el disparo gratuito en acciones solo cuesta 1 FV.'],
 baFocus:['Concentración','Cada lanzamiento normal da una carga. Con 4, Disparo concentrado no gasta acciones.','Con 3 cargas, Disparo concentrado no consume acciones ni FV.'],
 baFrenzyTal:['Frenesí','Desde Berserker hasta tu siguiente turno, recibes el doble de Ira al sufrir daño.','Los golpes básicos cuerpo a cuerpo con las acciones de Berserker también generan 1 de Ira cada uno.'],
 baCorner:['Acorralado','Si empiezas tu turno con 50 % de PS o menos, ganas una acción física.','Con 25 % de PS o menos ganas otra acción física.','Con 75 % de PS o menos ganas otra acción física. Hasta tres en total.'],
 baWave:['Onda de choque','Carga e Intervención infligen 1 de daño a enemigos adyacentes al origen.','El daño aumenta a 2.','También inflige 2 de daño al llegar. Ambas ondas pueden golpear al mismo enemigo.'],
 baVoice:['Voz atronadora','+1 de radio y alcance a gritos. Grito desafiante ya cubre todo el tablero.','+2 de radio y alcance en total.'],
 baReflex:['Superreflejos','Empiezas cada combate con un salvamento adicional.','Al gastar tu primer salvamento contra un atacante, contraatacas una vez por combate. A distancia necesitas munición con alcance suficiente.'],
 baInitStrike:['Iniciativa','El primer golpe básico del combate avanza dos pasos hacia el crítico.','Los dos primeros golpes básicos.','Los tres primeros golpes básicos.'],
 baCleave:['Hendidura','El primer impacto cuerpo a cuerpo del combate destruye 1 punto de armadura adicional.','Los tres primeros impactos cuerpo a cuerpo destruyen 1 punto adicional cada uno.'],
 baRend:['Desgarrar','Los críticos causan 1 de daño por turno durante 3 turnos. Otro crítico renueva la duración.','2 de daño por turno.','3 de daño por turno.'],
 baRush:['Ímpetu','+2 casillas de alcance para Carga.','+4 casillas en total.'],
 baBodyguard:['Guardaespaldas','+2 de protección cuando interceptas con Intervención.','Además, recuperas 1 FV al interceptar.'],
 baStone:['Fuerza descomunal','Las piedras infligen 1 de daño adicional.','+2 de daño total con piedras.','+3 de daño total con piedras.'],
 baWind:['Segundo aliento','Una vez por combate, si un impacto te deja con 25 % de PS o menos, recuperas toda tu FV. No restaura el Aura agotada.'],
 baThirst:['Sed de combate','Recuperas 1 FV por enemigo derrotado.','Una vez por combate, tu primera baja concede una acción adicional sin restricciones.'],
 baHowl:['Aullido de victoria','Si tienes Ira, ganas 1 punto de Ira por enemigo derrotado.']
};
const combatKeys=[];
for(const [k,[name,...levels]] of Object.entries(combatTalents))levels.forEach((text,i)=>{
 const key=k+(i?i+1:'');combatKeys.push(key);TAL[key]=[name+(levels.length>1?' '+['I','II','III'][i]:''),text]
});
function combatRank(p,k){
 if(p?.cls!=='barbaro'||ecoCtx?.p===p)return 0;
 return hasTalent(p,k+'3')?3:hasTalent(p,k+'2')?2:hasTalent(p,k)?1:0
}
function recoverBattleFV(p,n,label){
 const before=p.fv;p.fv=Math.min(getStats(p).fv,before+n);
 if(p.fv>before)log(p.name+' · '+label+' recupera '+(p.fv-before)+' FV.')
}
function secondWind(p){
 if(!alive(p)||!combatRank(p,'baWind')||p.baWindUsed||p.hp*4>getStats(p).hp)return;
 p.baWindUsed=true;recoverBattleFV(p,getStats(p).fv,'Segundo aliento')
}
function battleReward(p,t){
 if(!alive(p)||!t.id.startsWith('e')||alive(t)||p.cls!=='barbaro')return;
 const n=combatRank(p,'baThirst');
 if(n)recoverBattleFV(p,1,'Sed de combate');
 if(n===2&&!p.baThirstUsed){
  p.baThirstUsed=true;
  if(current()===p)p.actions++;else p.baPendingAction=true;
  log(p.name+' · Sed de combate concede una acción adicional.')
 }
 if(combatRank(p,'baHowl')&&iraRank(p))earnIra(p)
}
function battleHit(p,t,n,ignore=0){
 const was=alive(t),v=ownedDamage40(p,t,n,ignore);
 if(was&&!alive(t))battleReward(p,t);
 return v
}
function shockWave(p,arrival){
 const n=combatRank(p,'baWave');if(!n||arrival&&n<3)return;
 for(const e of state.enemies.filter(e=>alive(e)&&distance(p,e)===1)){
  const v=battleHit(p,e,Math.min(n,2));log('Onda de choque · '+e.name+' recibe '+v+' de daño.')
 }
}
function basicSteps(p){
 if(p.casting==='hit'&&(p.crit32||0)<tier40(weapon32(p,'enCrit'))){p.crit32=(p.crit32||0)+1;return 2}
 if(p.casting==='headhunter')return 2;
 if(p.casting==='hit'&&(p.baOpening||0)<combatRank(p,'baInitStrike')){
  p.baOpening=(p.baOpening||0)+1;return 2
 }
 return 1
}
function meleeEffects(p,t,crit,v){
 if(!alive(t)||t.dodged||!t.id.startsWith('e'))return;
 if(p.casting==='hit'&&contactBasic(p))weaponHit40(p,t);
 const c=combatRank(p,'baCleave'),r=combatRank(p,'baRend');
 if(c&&(p.baCleaveHits||0)<(c===2?3:1)&&(p.casting==='hit'?contactBasic(p):contactSkill(p.casting))){
  p.baCleaveHits=(p.baCleaveHits||0)+1;
  if(t.armor>0){t.armor--;if(!t.armor)t.armorDur=0;log('Hendidura · '+t.name+' pierde 1 de armadura.')}
 }
 if(crit&&v>0&&r){
  (t.baRends??={})[p.id]={n:r,turns:3};log(t.name+' · Desgarrar: '+r+' de daño durante 3 turnos.')
 }
}
function rendTick(t){
 for(const [id,r] of Object.entries(t.baRends||{})){
  if(!alive(t))break;
  const p=state.party.find(a=>a.id===id);
  evTick(t,r.n,'Desgarrar');if(!alive(t))battleReward(p,t);
  if(--r.turns===0)delete t.baRends[id]
 }
}
const combatBegin=beginTurn;
beginTurn=function(p){
 combatBegin(p);if(alive(p)&&combatRank(p,'baCorner'))grantPhysical(p,cornerActions(p));
 if(p.baPendingAction&&alive(p)){
  delete p.baPendingAction;p.actions++;log(p.name+' · Acción de Sed de combate disponible.')
 }
};
function normalThrow(k){return k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)}
function isShot(k){return k==='sniper'||k==='focusShot'||k==='heavyShot'}
function focusLimit(p){return combatRank(p,'baFocus')===2?3:4}
function loadedShot(p,k){
 if(k==='focusShot')return !!combatRank(p,'baFocus')&&p.baFocusCount>=focusLimit(p);
 return k==='heavyShot'&&!!p.baAim&&!p.talTurn?.aimUsed
}
function shotCost(p,k){
 if(k==='focusShot')return loadedShot(p,k)&&combatRank(p,'baFocus')===2?0:1;
 return loadedShot(p,k)&&combatRank(p,'baAim')===2?1:3
}
function shotOptions(p){return [...(contactBasic(p)?[]:['equipped']),...barbAmmo(p)]}
function shotChoice(p){
 const keys=shotOptions(p);return keys.includes(p.baShotWeapon)?p.baShotWeapon:keys[0]
}
function shotReach(p,a){return a==='equipped'?getStats(p).move+1:a?ammoRange(p,a):0}
function shotName(p,a){return a==='equipped'?WEAP[p.weapon][0]:a?wildAmmoName(a)+' ×'+wildAmmoCount(p,a):'Sin arma ni munición'}
function shotBonus(k,n){if(k==="sniper")return 15;return k==='focusShot'?2*n:5*(n+1)}
function payShot(p,k){
 if(!loadedShot(p,k)){p.actions-=3;return}
 if(k==='focusShot')p.baFocusCount=0;
 else{delete p.baAim;(p.talTurn??={}).aimUsed=true}
}
function fireShot(p,t,k){
 const a=shotChoice(p),n=rank(p,k)||1;
 const base=a==='equipped'?physicalBase(p,false):ammoDamage(p,a,false);
 if(a!=='equipped')wildConsume(p,a);
 hurt(p,t,base+shotBonus(k,n)-(n-1),0,false,true);
 if(k==='focusShot')recoverBattleFV(p,3,'Disparo concentrado')
}
function chargeFocus(p,k){
 if(normalThrow(k)&&combatRank(p,'baFocus')){
  p.baFocusCount=Math.min(focusLimit(p),(p.baFocusCount||0)+1)
 }
}
function cornerActions(p){
 const n=combatRank(p,'baCorner'),max=getStats(p).hp;
 return Number(n>=1&&2*p.hp<=max)+Number(n>=2&&4*p.hp<=max)+Number(n>=3&&4*p.hp<=3*max)
}
function berserk(p){
 (p.baFinishers??={}).berserk=true;
 p.baFrenzy=true;grantPhysical(p,2);p.berserk59=2;earnIra(p);earnIra(p);
 log(p.name+' activa Berserker · 2 acciones físicas.')
}
function provoke(p,t){
 (p.baFinishers??={}).baProvoke=true;
 t.baChallenge={id:p.id,turns:rank(p,'baProvoke')||1};
 log(p.name+' provoca a '+t.name+' durante '+t.baChallenge.turns+' turno(s).')
}
function challenged(e){
 const q=e.baChallenge;if(!q)return null;
 const p=state.party.find(a=>a.id===q.id);
 if(!alive(p)){delete e.baChallenge;return null}
 return p
}
const aimPending23=pendingReserved;
pendingReserved=function(p){
 if(alive(p)&&['focusShot','heavyShot'].some(k=>loadedShot(p,k)&&canUseSkill(p,k)&&state.enemies.some(t=>alive(t)&&valid(p,k,t.x,t.y))))return true;
 return aimPending23(p)||(!!p.baDirector&&availableSkills(p).some(k=>freeShout(p,k)&&canUseSkill(p,k)))
};
const shotRender23=render;
render=function(){
 shotRender23();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current();
 for(const e of state.enemies){
  if(e.disarmed26&&alive(e)){
   const tile=document.querySelector('[data-x="'+e.x+'"][data-y="'+e.y+'"]');
   if(tile)tile.title+=' · Desarmado'
  }
  if(e.baChallenge&&alive(e)&&challenged(e)){
   const tile=document.querySelector('[data-x="'+e.x+'"][data-y="'+e.y+'"]');
   if(tile)tile.title+=' · Provocado por '+challenged(e).name+' ('+e.baChallenge.turns+')'
  }
 }
 if(!isShot(selected))return;
 const b=document.querySelector('[data-skill="'+selected+'"]');if(!b)return;
 const box=document.createElement('div');box.className='campsection';
 box.innerHTML='<strong>Elige el arma del disparo</strong><div class="flex">'+shotOptions(p).map(a=>'<button class="smallbtn '+(shotChoice(p)===a?'primary':'')+'" data-shot="'+a+'">'+esc(shotName(p,a))+' · Alc. '+(shotReach(p,a)+(selected==='sniper'?4:0))+'</button>').join('')+'</div>';
 b.after(box);box.querySelectorAll('button').forEach(el=>el.onclick=()=>{p.baShotWeapon=el.dataset.shot;render()})
};
function isShout24(k){return ['stampede','baHymn','baProvoke','baShock','shout','baFury','roar','cry'].includes(k)}
function freeShout(p,k){return p?.baDirector&&k!=='baHymn'&&isShout24(k)}
const priorDefinition24=skillDef;
skillDef=function(p,k){
 const d=priorDefinition24(p,k);
 if(k==='move'&&p.stamp25)return ['Estampida · Mover',d[1],d[2]+5,0,'Movimiento gratuito de hasta '+(d[2]+5)+' casillas.'];
 if(!d||!freeShout(p,k))return d;
 const copy=d.slice();if(p.baDirector===2&&k!=='stampede')copy[3]=0;
 copy[4]+=' Director de orquesta · sin acción.';return copy
};
function hymnRadius(p){return getStats(p).move+2+combatRank(p,'baVoice')}
function hymn(p){
 (p.baFinishers??={}).baHymn=true;
 const radius=hymnRadius(p),group=state.party.filter(a=>alive(a)&&distance(p,a)<=radius);
 const orchestra=combatRank(p,'baOrchestra'),bonus=2*rank(p,'baHymn');
 for(const a of group){
  recoverBattleFV(a,1,'Himno');
  a.hymnBonus=Math.max(a.hymnBonus||0,bonus);
  if(orchestra===2||orchestra&&a===p)a.baOrch=(a.baOrch||0)+group.length-1
 }
 p.baDirector=combatRank(p,'baConductor');
 log('Himno · '+group.map(a=>a.name).join(', ')+' · +'+bonus+' al daño de la siguiente habilidad.')
}
let action24=null;
const priorAction24=act;
act=function(x,y){
 const old=action24;action24={p:current(),k:selected,bonus:0};
 try{return priorAction24(x,y)}finally{action24=old}
};
function musicDamage(p){
 const a=action24;
 if(a?.p!==p||!a.skill)return 0;
 if(p.hymnBonus){a.bonus=p.hymnBonus;delete p.hymnBonus}
 return a.bonus+(isShout24(a.k)?Math.max(0,(p.baSongs||0)-1)*combatRank(p,'baSymphony'):0)
}
function executeEnemy(p,t){
 (p.used??={}).baExecute=true;
 const n=rank(p,'baExecute'),r=combatRank(p,'baExecutioner'),m=combatRank(p,'baMassacre');
 const armor=t.armor||0;
 hurt(p,t,physicalBase(p,true)+2*n+2-(n-1),r===2?armor:r?Math.ceil(armor/2):0,false,true);
 if(!alive(t)&&m){
  if(action24.cost)recoverBattleFV(p,action24.cost,'Masacre');
  if(m===2){delete p.used.baExecute;log('Masacre · Ejecutar vuelve a estar disponible.')}
 }
}
function stampRadius(p){return getStats(p).move+4+combatRank(p,'baVoice')}
function stampede25(p){
 const r=stampRadius(p);
 for(const a of state.party)if(alive(a)&&distance(p,a)<=r)a.stamp25=true;
 for(const e of state.enemies)if(alive(e)&&distance(p,e)<=r)hurt(p,e,3);
 log('Estampida · movimiento adicional con 5 casillas extra.')
}
function spin25(p){
 p.spin25--;
 for(const e of state.enemies.filter(e=>alive(e)&&distance(e,p)===1)){
  if(!alive(p))break;
  const hit=hurt(p,e,physicalBase(p,true),0,false,true);
  if(hit>0&&e.armor>0)e.armor--;
 }
 if(p.spin25&&alive(p)&&state.enemies.some(alive)){
  p.spinBonus25=action24?.bonus||0;
  p.spinCast25=p.castBonus||0;
  log('Filotormenta · elige una casilla contigua o pulsa sobre ti para seguir girando.')
 }else{delete p.spin25;delete p.spinBonus25;delete p.spinCast25}
}
const oldValid25=valid,oldAct25=act,oldRender25=render,oldPending25=pendingReserved,oldEnd25=endTurn;
pendingReserved=function(p){return !!p?.spin25||!!(alive(p)&&rank(p,'adrenaline')&&valid(p,'adrenaline',p.x,p.y))||oldPending25(p)};
endTurn=function(){if(!current()?.spin25)return oldEnd25()};
valid=function(p,k,x,y){
 if(!p?.spin25)return oldValid25(p,k,x,y);
 return state.phase==='battle'&&alive(p)&&((x===p.x&&y===p.y)||(!p.root&&!evAnchor(p)&&!evImmobile(p)&&reachable(p,1).some(c=>c.x===x&&c.y===y)))
};
act=function(x,y){
 const p=current();
 if(!p?.spin25)return oldAct25(x,y);
 if(!valid(p,'move',x,y))return;
 p.x=x;p.y=y;p.casting='bladeStorm';p.castBonus=p.spinCast25;
 action24={p,k:p.casting,skill:true,bonus:p.spinBonus25};
 try{spin25(p)}finally{action24=null;p.casting=null;p.castBonus=0}
 selected='move';check();save();render()
};
render=function(){
 const spin=state?.phase==='battle'&&current()?.spin25;
 if(spin)selected='move';
 oldRender25();
 if(!spin||mode!=='battle')return;
 document.querySelectorAll('#app button:not([data-x]):not(#saveBtn)').forEach(b=>b.disabled=true);
 const hint=document.querySelector('#app .status small');
 if(hint)hint.textContent='Filotormenta · quedan '+spin+' giros. Pulsa sobre ti para girar aquí o avanza una casilla.';
};
function rush26(n){return n<3?0:n}
function guard26(n){return n===1?1:n>=4?3:2}
function duration26(n){return n===5?4:n>=3?3:2}
function radius26(p,n){return getStats(p).move+(n>=3?2:0)}
function protect26(t){
 if(state?.phase!=='battle'||!state.party.includes(t))return 0;
 let best=0;
 for(const p of state.party){
  const g=p.guard26;
  if(g&&alive(p)&&!p.auraSpent&&distance(p,t)<=radius26(p,g.n))best=Math.max(best,guard26(g.n))
 }
 return best
}
function cast26(p,k,t){
 const n=rank(p,k)||1;
 (p.baFinishers??={})[k]=true;
 if(k==='adrenaline'){
  p.actions+=n===1?1:2;p.rush26=rush26(n);
 }else if(k==='guardAura'){
  if(p.auraSpent)return;
  p.guard26={n,left:duration26(n)};
 }else{
  hurt(p,t,physicalBase(p,true)+skill58(p,k)+n-1,0,false,false);
  if(alive(t)&&!t.dodged)t.disarmed26=true
 }
 log(p.name+' · '+S[k][0]+' · nivel '+n)
}
function ready29(p){
 return p?.cls==='mistico'&&['ecoHide','ecoFriends','ecoParasite','ecoReturn','ecoReturn2','ecoReturn3'].every(k=>hasTalent(p,k))
}
function swap29(p){return !!(p?.copyEnemy&&alive(p)&&hasTalent(p,'ecoSwap')&&ready29(p))}
function maskOwner29(t){return state.party.find(m=>swap29(m)&&m.copyEnemy.id===t.id)}
function face29(t){
 if(swap29(t))return state.enemies.find(e=>e.id===t.copyEnemy.id)||t;
 return t.id.startsWith('e')&&alive(t)?maskOwner29(t)||t:t
}
function hidden29(e,p){
 if(p.copyEnemy)return p.copyEnemy.id===e.id?!!echoRank(p,'ecoHide'):!!echoRank(p,'ecoFriends');
 return !!(p.ecoAfter29&&p.ecoAfter29.round===state.round&&p.ecoAfter29.id!==e.id&&echoRank(p,'ecoFriends')===2)
}
const use29=canUseSkill;
canUseSkill=function(p,k){
 if((p?.cls==='mistico'||ecoCtx?.p===p&&p)&&maxSkill26(k)===1)return false;
 return use29(p,k)
};
const aegis31=n=>[0,1,1,2,2,3][n],dur31=n=>[0,2,3,3,4,4][n];
function descriptions31(p,n){
 const move=getStats(p).move;
 return {
 evAegis:'Radio '+(move+2)+' · Escudo de protección '+aegis31(n)+' y durabilidad '+dur31(n)+'. Repara escudos activos.',
 evHaven:'Zona de radio 2 durante dos turnos. +'+n+' protección a aliados y −1 movimiento enemigo. Reemplaza tu Santuario anterior.',
 evBurst:'Sacrifica un esqueleto aliado. Inflige '+(2*n+1)+' + Astucia a enemigos en radio 2.',
 evBone:'Elige un esqueleto aliado y después un compañero o a ti mismo. +'+n+' protección hasta el fin del combate. Una por personaje.',
 evWither:'Durante dos turnos enemigos, cada acción ofensiva genera '+Math.ceil(n/2)+' de Entumecimiento espiritual.',
 evGrowth:'Incrusta '+(n>=3?2:1)+' cristal(es) ahora y '+(n===5?2:1)+' al comenzar tus siguientes '+(2+Math.floor(n/2))+' turnos.',
 evSleep:'Invulnerable y sin acciones hasta comenzar el siguiente turno del objetivo. Sobre ti termina el turno.',
 evDivine:'Inmune al daño y a nuevos efectos negativos hasta tu próximo turno. Puedes seguir actuando.',
 evFinal:'Muere sin posibilidad de reanimación en este combate. Purga los efectos negativos de otro aliado y lo vuelve invulnerable durante dos fases enemigas.'
 }
}
function havens31(){return state?.phase==='battle'?state.party.map(p=>p.haven31).filter(Boolean):[]}
function zone31(t){return Math.max(0,...havens31().map(h=>distance(t,h)<=2?h.n:0))}
// Track entry into the zone separately from physical distance for bleeding.
function zoneReach31(p,max){
 const start={x:p.x,y:p.y,d:0,inside:!!zone31(p)},seen=new Set(),cells=new Map(),q=[start];
 while(q.length){
  const a=q.shift();
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   const x=a.x+dx,y=a.y+dy;
   if(!(dx||dy)||!free(x,y))continue;
   const inside=a.inside||!!zone31({x,y}),d=a.d+1,id=x+','+y,key=id+':'+inside;
   if(d+Number(inside)>max||seen.has(key))continue;
   seen.add(key);q.push({x,y,d,inside});if(!cells.has(id))cells.set(id,{x,y,d})
  }
 }
 return [...cells.values()]
}
function immune31(p){return !!(p?.sleep31||p?.divine31||p?.final31)}
function skeleton31(t){return alive(t)&&t.evSkeleton&&state.fam.includes(t)&&!t.distHostile}
function isBone31(k){return k==='evBone'||k==='evBurst'}
function ossFree31(p,k){return isBone31(k)&&evRank(p,'evOssuary')===2&&!p.ossUsed31}
let bonePick31=null;
function chosen31(p){
 const b=bonePick31;
 return b&&b.owner===p&&b.round===state.round&&skeleton31(b.unit)&&distance(p,b.unit)<=abilityRange(p,'evBone')?b.unit:null
}
function purge31(p){
 for(const q of normEffectOptions(p,true))q.clear();
 for(const k of ['root','stun','slow','corrupt','earthDazedActive','airDaze','evNumbLoads','evActionDebt','acFadeLoad','acFadeLoads','bleedTurns'])p[k]=0;
 for(const k of ['evLance','evPrison','evFrozenTurn','evChill','bindingVines','normRootMagic','baWeak','baKicked','evMist','evTear','evMortify','evCrystal','evRes','acGravity','acSlow','acSheep','baRends','spFearMove','spFearHit'])delete p[k]
}
function cast31(p,k,t,x,y,n){
 switch(k){
 case 'evAegis':{
  const r=getStats(p).move+2;
  for(const a of state.party)if(alive(a)&&distance(p,a)<=r)evShieldSet(p,a,aegis31(n),dur31(n),true);
  break
 }
 case 'evHaven':p.haven31={x,y,n,left:2};break;
 case 'evWither':evMap(t,'wither31')[p.id]={loads:Math.ceil(n/2),turns:2};break;
 case 'evGrowth':evCrystals(p,t,n>=3?2:1);evMap(t,'growth31')[p.id]={left:2+Math.floor(n/2),count:n===5?2:1};break;
 case 'evBone':case 'evBurst':{
  const f=k==='evBurst'?t:chosen31(p);bonePick31=null;f.hp=0;
  if(k==='evBone')t.bone31=n;
  else for(const e of state.enemies)if(alive(e)&&distance(e,f)<=2)presenceHit(p,e,2*n+1+area58(p)+(p.castBonus||0));
  if(evRank(p,'evOssuary'))recoverBattleFV(p,1,'Osamenta');
  break
 }
 case 'evSleep':t.sleep31=true;if(t===p)p.actions=0;break;
 case 'evDivine':p.divine31=true;break;
 case 'evFinal':
  purge31(t);t.final31=2;
  delete p.evPreserve;delete p.divine31;delete p.final31;
  p.fallen31=true;p.evCorpseUsed=true;p.hp=0;p.actions=0;break
 }
 log(p.name+' · '+S[k][0]+(t&&t!==p?' · '+t.name:''))
}
const begin31=beginTurn;
beginTurn=function(p){
 if(alive(p)){
  delete p.sleep31;delete p.divine31;delete p.ossUsed31;
  if(p.haven31&&--p.haven31.left<=0)delete p.haven31;
  for(const t of state.enemies){
   const q=t.growth31?.[p.id];if(!q)continue;
   if(alive(t))evCrystals(p,t,q.count);
   if(--q.left<=0||!alive(t))delete t.growth31[p.id]
  }
 }
 return begin31(p)
};
const damage31=damage;
damage=function(t,n,ignore=0){
 if(immune31(t)){t.dodged=false;return 0}
 return damage31(t,n,ignore)
};
const stats31=getStats;
getStats=function(p){
 const s=stats31(p);
 if(state?.phase==='battle'&&p.id?.startsWith('p'))s.reduction+=(p.bone31||0)+zone31(p);
 return s
};
const valid31=valid,act31=act,render31=render,pending31=pendingReserved,use31=canUseSkill;
canUseSkill=function(p,k){return !p?.sleep31&&use31(p,k)};
valid=function(p,k,x,y){
 if(p?.sleep31)return false;
 if(k==='evBone'&&!chosen31(p))return canUseSkill(p,k)&&distance(p,{x,y})<=abilityRange(p,k)&&skeleton31(at(x,y));
 return valid31(p,k,x,y)
};
act=function(x,y){
 const p=current();
 if(selected==='evBone'&&!chosen31(p)){
  if(valid(p,selected,x,y)){bonePick31={owner:p,round:state.round,unit:at(x,y)};render()}
  return
 }
 if(selected!=='evBone')bonePick31=null;
 return act31(x,y)
};
pendingReserved=function(p){
 return (ossFree31(p,'evBone')&&['evBurst','evBone'].some(k=>canUseSkill(p,k)&&(k==='evBurst'||state.party.some(a=>alive(a)&&!a.bone31&&distance(p,a)<=abilityRange(p,k)))))||pending31(p)
};
render=function(){
 if(selected!=='evBone')bonePick31=null;
 render31();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current();
 if(selected==='evBone'){
  const hint=document.querySelector('#app .status small');
  if(hint)hint.textContent=chosen31(p)?'Elige a quién proteger. Cambia de habilidad para cancelar.':'Elige un esqueleto aliado para sacrificar.'
 }
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const x=+tile.dataset.x,y=+tile.dataset.y,t=at(x,y),z=zone31({x,y});
  if(z){tile.style.boxShadow='inset 0 0 0 2px #70e9df';tile.title+=' · Santuario +'+z}
  if(t?.growth31&&Object.keys(t.growth31).length)tile.title+=' · Cristalización forzada';
  if(t?.wither31&&Object.keys(t.wither31).length)tile.title+=' · Marchitamiento espiritual'
 }
};
const enchants32={
 enEdge:['Filo encantado','arma','Desgarro'],
 enCrit:['Precisión','arma','daño crítico y progreso de críticos'],
 enFocus:['Amplificación','arma','daño de habilidades'],
 enBlunt:['Contundencia','arma','durabilidad y provocación'],
 enDrive:['Propulsión','arma','daño y alcance de arrojadizas'],
 enChannel:['Canalización','arma','Espíritu a cambio de daño'],
 enLife:['Fortaleza','armadura','Aguante'],
 enWill:['Serenidad','armadura','Espíritu'],
 enInsight:['Clarividencia','armadura','Astucia'],
 enAdapt:['Adaptabilidad','armadura','Versatilidad'],
 enSkill:['Habilidad','armadura','Destreza'],
 enLight:['Ligereza','armadura','Agilidad']
};
const tech32={
 enRepair:['Robot de reparación','ally',2,2,'Repara la armadura al iniciar el turno del portador.'],
 enShoulder:['Torreta de hombro','ally',2,2,'Consume una arrojadiza. Dispara al terminar el turno del portador.'],
 enIntense:['Disparo de pulsos intensificado','enemy',5,2,'Ignora la mitad de la protección.'],
 enCharged:['Disparo de pulsos cargado','enemy',7,3,'Consume dos acciones.'],
 enSuper:['Superencantamiento','self',0,1,'Potencia el siguiente golpe normal cuerpo a cuerpo sin reemplazar el encantamiento del arma.'],
 enSkate:['Patines propulsores','self',0,1,'Sin acción. Concede un movimiento gratis este turno. Una vez por turno.'],
 enGrenade:['Granada mágica','area',2,2,'Explota al inicio de tu próximo turno. Solo daña enemigos.'],
 enContact:['Mina de contacto','empty',2,1,'Detona al pisarla un enemigo. Solo daña a quien la activa.'],
 enProximity:['Mina de proximidad','empty',2,2,'Detona al acercarse un enemigo y daña a los enemigos en un radio de 1.']
};
for(const [k,[label,slot,effect]] of Object.entries(enchants32))tech32[k]=[label,'ally',2,1,'Encanta '+slot+' · '+effect];
Object.assign(S,tech32);

S.turret=['Torreta automática','empty',2,2,'Inmóvil. Carga una arrojadiza al desplegarla. Dispara una vez por fase enemiga si tiene munición y objetivo.'];
for(const [k,d] of Object.entries(tech32))RANGE_RULES[k]=d[1]==='self'?{fixed:0}:{move:1,bonus:2,perRank:0};
TAL.enDrones=['Drones I','Una acción física adicional por turno.'];
TAL.enDrones2=['Drones II','Dos acciones físicas adicionales por turno.'];
function weapon32(p,k){return p?.weapon32?.k===k?p.weapon32.n:0}
function enchantDesc32(k,n){
 const row=enchants32[k];
 if(row?.[1]==='arma')return description40(k,n);if(row)return 'Encanta la armadura · +'+scale41(n)+' '+row[2]+'. Hasta fin del combate. Sustituye el encantamiento de esa pieza.';
 const base=S[k][4];
 if(k==='enRepair')return base+' +'+rate35(n)+' de durabilidad, incluso si está rota. Si ya está completa, acumula hasta +'+n+' de durabilidad temporal.';
 if(k==='enShoulder')return base+' Cargador de '+(4+n)+'. Alcance '+reach35(n)+' · daño del proyectil + '+bonus35(n)+'. Una por personaje.';
 if(k==='enSuper')return base+' '+([0,250,260,275,290,300][n])+' % del golpe antes de la protección. Sobrecapacidad añade parte de tu Astucia. Requiere arma cuerpo a cuerpo.';
 if(k==='enSkate')return base+' +'+(n+4)+' casillas en ese movimiento.';
 if(k==='turret')return base+' Cargador de '+(4+n)+'. Radio '+(2+n)+' · '+(8+2*(n-1))+' PS. Daño de munición + '+(n+1)+'. Una por encantador.';
 return base+' '+limit34(k,n)+' carga(s) por combate. '+(2*n+(k==='enContact'?4:2))+' + Astucia de daño.'
}
const oldDesc32=skillDescription,def32=skillDef,use32=canUseSkill,valid32=valid,stats32=getStats;
skillDescription=function(p,k,n=rank(p,k)||1){return tech32[k]||k==='turret'?enchantDesc32(k,n):oldDesc32(p,k,n)};
skillDef=function(p,k){
 const d=def32(p,k);if(!d)return d;
 const r=d.slice();
 if(tech32[k]||k==='turret')r[4]=enchantDesc32(k,rank(p,k)||1);
 if(robot35(k)&&r[3]>0)r[3]=2+normMax(p,'normInterf');if(robot35(k)&&state?.phase==='battle')r[4]+=' Instalados '+count35(p,k)+'/'+limit35(p,k)+'.';
 if((k==='enSuper'||k==='enSkate')&&r[3]>0)r[3]=1+normMax(p,'normInterf');
 if(k==='move'&&p.rollers32){r[2]+=p.rollers32;r[4]='Patines · movimiento gratuito hasta '+r[2]+' casillas.'}
 if(tier40(weapon32(p,'enFocus'))&&r[2]>0&&r[1]!=='self'&&!contactSkill(k)&&!AC_MELEE.includes(k)&&skillPool(p).includes(k))r[2]+=tier40(weapon32(p,'enFocus'));
 return r
};
getStats=function(p){
 const s=stats32(p);if((auraLoading||state)?.phase==='battle'&&s.dur>0&&p.armor32?.master47)s.dur+=p.armor32.master47;
 if(state?.phase!=='battle')return s;
 if(p.suit37)s.move=Math.max(1,s.move-2);
 return s
};
function launcher32(p){return state.fam.find(t=>t.turret32&&t.owner===p.id&&alive(t))}
function ammo32(p){return barbAmmo(p).includes(p.ammo32)?p.ammo32:barbAmmo(p)[0]}
function load32(p,t,k){
 if(!alive(t)||!alive(p)||t.owner!==p.id||!wildAmmoCount(p,k)||t.rounds32.length>=cap35(t))return;
 return storeShot35(p,t,k)
}
function storeShot35(p,t,k){const shot={name:wildAmmoName(k,p),power:round58(p,k)};
 wildConsume(p,k);t.rounds32.push(shot);log('Torreta · carga '+shot.name)
}
function fireTurrets32(){
 for(const t of state.fam.filter(t=>alive(t)&&t.turret32&&t.rounds32.length)){
  const owner=state.party.find(p=>p.id===t.owner);if(!alive(owner))continue;
  const e=state.enemies.filter(e=>alive(e)&&distance(e,t)<=t.range).sort((a,b)=>distance(t,a)-distance(t,b)||a.hp-b.hp)[0];
  if(!e)continue;
  const shot=t.rounds32.shift(),v=turret58(owner,e,shot.power+t.dmg);
  log('Torreta · '+shot.name+' inflige '+v+' a '+e.name);if(!t.rounds32.length&&echoRank(owner,'enDestruct'))explode38(t)
 }
}
function route32(t,q,steps){
 if(steps<=1||!q.d)return [q];
 const direct=[];
 let a0=t.x,b0=t.y;
 for(let i=0;i<steps;i++){
  a0+=Math.sign(q.x-a0);b0+=Math.sign(q.y-b0);
  if(!free(a0,b0))break;
  direct.push({x:a0,y:b0});if(a0===q.x&&b0===q.y)return direct
 }
 const queue=[{x:t.x,y:t.y,path:[]}],seen=new Set();
 for(const a of queue){
  if(a.path.length>=steps)continue;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   const x=a.x+dx,y=a.y+dy,id=x+','+y;
   if(seen.has(id)||!free(x,y))continue;
   seen.add(id);const path=[...a.path,{x,y}];
   if(q.x===x&&q.y===y)return path;
   queue.push({x,y,path})
  }
 }
 return [q]
}
function trigger32(e){
 for(const mine of [...(state.mines32||[])]){
  if(!alive(e)||distance(e,mine)>mine.radius)continue;
  state.mines32=state.mines32.filter(m=>m!==mine);
  const p=state.party.find(a=>a.id===mine.owner);stun44(p,mine,e);
  for(const t of state.enemies.filter(t=>alive(t)&&distance(mine,t)<=mine.radius)){
   const v=strike38(p,t,mine.power);
   log(S[mine.k][0]+' · '+v+' a '+t.name)
  }
 }
}
function cast32(p,k,t,x,y){if(robot35(k))return install35(p,k,t);
 const n=rank(p,k)||1;
 if(enchants32[k]){
  const armor=enchants32[k][1]==='armadura';
  if(armor)coat44(p,t,k,n);
  else{t.weapon32={k,n,owner:p.id,master47:bonus47(p),imbue:echoRank(p,'enImbue')};t.fv=Math.min(t.fv,getStats(t).fv)}
  log(t.name+' · '+S[k][0]+' '+n);return
 }
 const power=2*n+(k==='enContact'?4:2)+skill58(p,k)+(p.castBonus||0);
 if(k==='enSuper')p.super32=[0,250,260,275,290,300][n];
 if(k==='enSkate'){ignite44(p);p.rollers32=4+n;p.speed32=true}
 if(explosive34(k)){p.spent34??={};p.spent34[k]=(p.spent34[k]||0)+1}
 if(k==='enGrenade'){
  const r=echoRank(p,'enPlasma');
  (state.grenades34??=[]).push({x,y,owner:p.id,target:r?t.id:null,power:power+battlePresence(p)+takeCry(p),radius:r===3?2:1});
  if(r>=2)log('Plasma · '+strike38(p,t,2*(r-1))+' de daño al adherirse a '+t.name)
 }
 if(k==='enContact'||k==='enProximity'){
  (state.mines32??=[]).push({x,y,k,owner:p.id,radius:Number(k==='enProximity'),power:power+weapon32(p,'enFocus')+steel45(p)+battlePresence(p)});
  if(k==='enProximity')for(const e of state.enemies)trigger32(e)
 }
 if(k==='turret'){
  const hp=6+2*n;
  const f={id:'fturret'+p.id,name:'Torreta automática',icon:'⚙',x,y,owner:p.id,turret32:true,n,rounds32:[],stationary:true,range:n+2,dmg:n+1,hp,max:hp,armor:1};
  state.fam=state.fam.filter(a=>a.id!==f.id);state.fam.push(f);load32(p,f,ammo32(p))
 }
 log(p.name+' · '+S[k][0])
}
canUseSkill=function(p,k){
 if(robot35(k)&&(count35(p,k)>=limit35(p,k)||k==='enShoulder'&&!ammo35(p)))return false;
 if(explosive34(k)&&left34(p,k)<=0)return false;
 if(k==='enSuper'&&(!contactBasic(p)||p.super32))return false;
 if(k==='enSkate'&&(p.speed32||p.root||evImmobile(p)||evAnchor(p)))return false;
 if(k==='turret'&&(!ammo32(p)||launcher32(p)))return false;
 return use32(p,k)
};
valid=function(p,k,x,y){
 if(robot35(k)&&!eligible35(at(x,y),k))return false;
 if(['enContact','enProximity','turret'].includes(k)&&state.mines32?.some(q=>q.x===x&&q.y===y))return false;
 if(enchants32[k]&&!state.party.includes(at(x,y)))return false;
 if(k==='enGrenade'&&echoRank(p,'enPlasma')&&!state.enemies.some(e=>alive(e)&&e.x===x&&e.y===y))return false;
 return valid32(p,k,x,y)
};
const pending32=pendingReserved;
pendingReserved=function(p){
 if(p?.cls==='encantador'&&alive(p)){
  if(p.hot45&&valid(p,'enImprove',p.x,p.y))return true;
  if(Object.keys(enchants32).some(k=>rank(p,k)&&free44(p,k)&&state.party.some(a=>alive(a)&&valid(p,k,a.x,a.y))))return true;
  if(rank(p,'enMissile')&&state.enemies.some(t=>alive(t)&&valid(p,'enMissile',t.x,t.y)))return true;
  if(p.bullets37&&state.enemies.some(t=>alive(t)&&valid(p,'pulse',t.x,t.y)))return true;

  if((p.rollers32||rank(p,'enSkate')&&canUseSkill(p,'enSkate'))&&reachable(p,1).length)return true
 }
 return pending32(p)
};
const render32=render;
render=function(){
 render32();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current(),t=launcher32(p);
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const x=+tile.dataset.x,y=+tile.dataset.y;
  const bombs=(state.grenades34||[]).filter(g=>distance(center34(g),{x,y})<=g.radius);
  if(bombs.length){
   const count=bombs.filter(g=>center34(g).x===x&&center34(g).y===y).length;
   tile.style.boxShadow='inset 0 0 0 2px #ffae54';
   tile.title+=' · '+bombs.map(g=>'Granada de '+(state.party.find(a=>a.id===g.owner)?.name||'aliado')+' · '+g.power+' de daño · radio '+g.radius).join(' / ');
   if(count)tile.insertAdjacentHTML('beforeend','<small style="position:absolute;top:1px;right:1px;background:#572900;color:#fff4bb;border-radius:4px;padding:1px 3px;pointer-events:none">💣'+count+'</small>')
  }
  const mine=state.mines32?.find(m=>m.x===x&&m.y===y);
  if(mine){
   tile.title+=' · '+S[mine.k][0]+' · '+mine.power+' de daño';
   tile.style.backgroundColor=mine.radius?'#744421':'#793348';
   tile.insertAdjacentHTML('beforeend','<small style="font-weight:bold;color:#fff4bb">'+(mine.radius?'◎':'✹')+'</small>')
  }
  if(t&&t.x===x&&t.y===y)tile.title+=' · '+t.rounds32.length+'/'+cap35(t)+' · alcance '+t.range
 }
 const right=document.querySelector('.right');
 if(!right||!alive(p)||(!t&&selected!=='turret'))return;
 const box=document.createElement('section'),keys=barbAmmo(p);
 box.className='panel';
 const full=t&&t.rounds32.length>=cap35(t);
 box.innerHTML='<div class="eyebrow">Torreta automática</div><p>'+(t?'Cargador '+t.rounds32.length+'/'+cap35(t)+' · Alcance '+t.range+'<br>'+esc(t.rounds32.map(a=>a.name).join(' → ')||'Sin munición'):'Elige la primera arrojadiza. Se consume al colocar la torreta.')+'</p>'+
 (t?'<small>Cargar transfiere una unidad de tu inventario sin gastar acciones. La munición cargada queda en la torreta.</small>':'')+
 '<div class="flex">'+keys.map(k=>'<button class="smallbtn '+(!t&&ammo32(p)===k?'primary':'')+'" data-load32="'+k+'" '+(full?'disabled':'')+'>'+(t?'Cargar ':'')+esc(wildAmmoName(k))+' ×'+wildAmmoCount(p,k)+'</button>').join('')+'</div>';
 right.prepend(box);
 box.querySelectorAll('[data-load32]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.load32;
  if(current()!==p||!wildAmmoCount(p,k))return;
  if(t)load32(p,t,k);else p.ammo32=k;
  save();render()
 })
};
Object.assign(TAL,{
 enAlt:['Munición alternativa I','Puedes pagar un Disparo de pulsos con una piedra en lugar de FV una vez por combate.'],
 enAlt2:['Munición alternativa II','También puedes pagar un intensificado con un cuchillo una vez por combate, de forma independiente.'],
 enRapid:['Disparo rápido I','Cada cuarto disparo normal o intensificado lanza un pulso normal gratis al otro enemigo más cercano a tu alcance o al mismo si está solo.'],
 enRapid2:['Disparo rápido II','El proyectil adicional se dispara cada tres disparos normales o intensificados.'],
 enRapid3:['Disparo rápido III','El proyectil adicional es intensificado si aprendiste ese disparo.'],
 enFeedback:['Retroalimentación I','Requiere Disparo rápido. Si el disparo que lo activa es crítico, el adicional también lo será.'],
 enFeedback2:['Retroalimentación II','El proyectil adicional inflige un 50 % más de daño si alcanza al mismo enemigo.']
});
function isShot33(k){return ['pulse','enIntense','enCharged'].includes(k)}
function base33(k,n){return k==='pulse'?2+n:k==='enIntense'?4+2*n:7+3*n}
function desc33(k,n){return 'Requiere pistola de pulsos. '+base33(k,n)+' + Astucia + 50 % del arma. '+(k==='enCharged'?'2 acciones. Ignora la protección. Resta una acción el próximo turno (mínimo 1). No cuenta para Disparo rápido.':S[k][4])}
function enemyBudget33(e){return Math.max(1,(e.maxActions??e.actions??1)-(e.pulseDebt||0)-Number(!!e.heavy44))}
function ammoReady33(p,k){if(free37(p,k))return false;
 return (k==='pulse'||k==='enIntense')&&echoRank(p,'enAlt')>=(k==='pulse'?1:2)&&!p.altUsed33?.[k]&&!p.auraSpent&&!geniusFree(p,k)&&!p.empower&&p.inventory?.[k==='pulse'?'stone':'knife']>0
}
function useAmmo33(p,k){return !!p.ammoChoice33?.[k]&&ammoReady33(p,k)}
for(const k of ['pulse','enIntense','enCharged'])RANGE_RULES[k]={move:1,bonus:k==='enCharged'?5:3};
const def33=skillDef,use33=canUseSkill,descOld33=skillDescription;
skillDescription=function(p,k,n){return isShot33(k)?desc33(k,n||rank(p,k)||1):descOld33(p,k,n)};
skillDef=function(p,k){
 if(explosive34(k)){
  const d=def33(p,k).slice(),r=echoRank(p,'enPlasma');
  d[0]+=' · '+left34(p,k)+'/'+limit34(k,rank(p,k)||1);
  if(k==='enGrenade'){
   if(r)d[1]='enemy';
   d[4]+=(r?' Se adhiere a un enemigo.':' Elige una casilla.')+' Radio '+(r===3?2:1)+'.'+(r>=2?' Impacto inicial: '+2*(r-1)+'.':'')
  }
  return d
 }
 if(!isShot33(k))return def33(p,k);
 return [S[k][0],'enemy',getStats(p).move+(k==='enCharged'?5:3)+tier40(weapon32(p,'enFocus')),free37(p,k)||geniusFree(p,k)||useAmmo33(p,k)?0:S[k][3]+normMax(p,'normInterf'),desc33(k,rank(p,k)||1)]
};
canUseSkill=function(p,k){return (free37(p,k)||!isShot33(k)||weaponFamily(p.weapon)===3&&p.actions>=(k==='enCharged'?2:1))&&use33(p,k)};
function shoot33(p,t,k){
 function fire(q,key){
  const n=rank(p,key)||1;
  p.casting=key;
  hurt(p,q,base33(key,n)-n+1,key==='pulse'?1:key==='enIntense'?Math.ceil((q.armor||0)/2):Infinity)
 }
 const bonus=p.castBonus;
 try{
  fire(t,k);
  if(k==='enCharged'){
   if(alive(t)){t.pulseDebt=(t.pulseDebt||0)+1;log(t.name+' · Próximo turno: '+enemyBudget33(t)+' acción(es).')}
   return
  }
  const r=echoRank(p,'enRapid');
  if(!r)return;
  p.rapid33=(p.rapid33||0)+1;
  if(p.rapid33<(r===1?4:3))return;
  p.rapid33=0;
  const key=r===3&&rank(p,'enIntense')?'enIntense':'pulse',reach=skillDef(p,key)[2];
  const q=state.enemies.filter(e=>e!==t&&alive(e)&&distance(p,e)<=reach).sort((a,b)=>distance(p,a)-distance(p,b))[0]||t;
  if(!alive(q))return;
  const f=echoRank(p,'enFeedback');
  p.forcePulse33=f>0&&p.pulseCrit33;p.extraBoost33=f===2&&q===t;p.castBonus=0;
  log('Disparo rápido · '+S[key][0]+' contra '+q.name);fire(q,key)
 }finally{p.casting=k;p.castBonus=bonus;delete p.forcePulse33;delete p.extraBoost33;delete p.pulseCrit33}
}
const render33=render;
render=function(){
 render33();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current(),right=document.querySelector('.right');
 if(!right||p?.cls!=='encantador'||weaponFamily(p.weapon)!==3)return;
 const r=echoRank(p,'enRapid'),a=echoRank(p,'enAlt');
 if(!r&&!a)return;
 const box=document.createElement('section');box.className='panel';
 box.innerHTML='<h3>Pistola de pulsos</h3>'+(r?'<p>Disparo rápido · '+(p.rapid33||0)+' / '+(r===1?4:3)+'</p>':'');
 for(const k of ['pulse','enIntense'].slice(0,a)){
  if(!rank(p,k))continue;
  const b=document.createElement('button'),on=useAmmo33(p,k);
  b.disabled=!ammoReady33(p,k);b.className=on?'primary':'';
  b.textContent=(k==='pulse'?'Normal · Piedra':'Intensificado · Cuchillo')+(p.altUsed33?.[k]?' (usado)':on?' ✓ Volver a FV':' en vez de FV');
  b.onclick=()=>{(p.ammoChoice33??={})[k]=!on;save();render()};box.appendChild(b)
 }
 right.prepend(box)
};
Object.assign(TAL,{
 enPlasma:['Granadas de plasma I','Las granadas se adhieren a un enemigo y lo siguen. Si muere, quedan en su última casilla.'],
 enPlasma2:['Granadas de plasma II','Infligen además 2 de daño al adherirse, antes de aplicar la protección.'],
 enPlasma3:['Granadas de plasma III','El impacto inicial inflige 4 de daño y el radio de explosión aumenta a 2.']
});
function explosive34(k){return ['enGrenade','enContact','enProximity'].includes(k)}
function limit34(k,n){return k==='enGrenade'?[0,3,4,6,7,9][n]:1+Math.floor((n-1)/2)}
function left34(p,k){return limit34(k,rank(p,k)||1)-(p.spent34?.[k]||0)}
function center34(g){
 if(g.target){
  const t=state.enemies.find(e=>e.id===g.target);
  if(t){g.x=t.x;g.y=t.y}
  if(!t||!alive(t))g.target=null
 }
 return g
}
const start34=beginTurn;
beginTurn=function(p){
 if(p&&alive(p)&&state.grenades34?.length){
  const due=state.grenades34.filter(g=>g.owner===p.id);
  state.grenades34=state.grenades34.filter(g=>g.owner!==p.id);
  detonate39(p,due)
 }
 return start34(p)
};
Object.assign(TAL,{
 enCollector:['Recolector I','Un robot deposita 3 piedras en tu inventario al inicio de cada turno, incluso con el Aura agotada. No ocupa espacio de Robótica.'],
 enCollector2:['Recolector II','Recibes 6 piedras en total al iniciar cada turno, incluso sin Aura.'],
 enRobotics:['Robótica','Permite mantener un robot de reparación y una torreta de hombro adicionales al mismo tiempo.'],
 enMaintenance:['Mantenimiento automatizado I','Un robot de reparación adicional. Se suma a Robótica.'],
 enMaintenance2:['Mantenimiento automatizado II','Dos robots de reparación adicionales en total. Se suman a Robótica.'],
 enArtillery:['Artillería portátil I','Una torreta de hombro adicional. Se suma a Robótica.'],
 enArtillery2:['Artillería portátil II','Dos torretas de hombro adicionales en total. Se suman a Robótica.']
});
function robot35(k){return k==='enRepair'||k==='enShoulder'}
function count35(p,k){return state.party.filter(a=>a[k]?.owner===p.id).length}
function limit35(p,k){return 1+Number(hasTalent(p,'enRobotics'))+echoRank(p,k==='enRepair'?'enMaintenance':'enArtillery')}
function cap35(t){return 4+(t.n||1)}
function reach35(n){return [0,3,3,4,4,5][n]}
function bonus35(n){return [0,0,1,1,2,3][n]}
function eligible35(t,k){return alive(t)&&state.party.includes(t)&&!t[k]&&(k!=='enRepair'||t.suit37||getStats(t).dur>0)}
function ammo35(p){const keys=barbAmmo(p);return keys.includes(p.ammo35)?p.ammo35:keys[0]}
function install35(p,k,t){
 const unit=t[k]={owner:p.id,n:rank(p,k)||1};
 if(k==='enShoulder'){unit.rounds32=[];storeShot35(p,unit,ammo35(p))}
 log(p.name+' instala '+S[k][0]+' en '+t.name)
}
function rate35(n){return 1+Math.floor((n-1)/2)}
function maxDur35(p,base){return base+(base>0&&Number.isInteger(p.enRepair?.n)?Math.max(0,Math.min(5,p.enRepair.n)):0)}
function repair35(p){
 if(!alive(p)||!p.enRepair)return;
 if(p.suit37){
 const s=p.suit37,d=Math.min(s.max-s.hp,rate35(p.enRepair.n));
 s.hp+=d;if(d)log('Robot de reparación · +'+d+' PS del exotraje');return
}
 const st=getStats(p),old=p.armorDur||0;
 const ceiling=old<st.dur?st.dur:maxDur35(p,st.dur);
 if(old>=ceiling)return;
 const broken=p.armorBroken;
 p.armorDur=Math.min(ceiling,old+rate35(p.enRepair.n));p.armorBroken=false;p.armor=getStats(p).armor;
 if(broken&&ARM[p.gear?.armor||0].actions===1&&p.actions>0)p.actions++;
 log('Robot de '+p.name+' · +'+(p.armorDur-old)+' de durabilidad'+(old>=st.dur?' temporal':''))
}
function fire35(p){
 const unit=p?.enShoulder;
 if(!alive(p)||!unit?.rounds32.length)return false;
 const owner=state.party.find(a=>a.id===unit.owner);
 if(!owner)return false;
 const target=state.enemies.filter(e=>alive(e)&&distance(e,p)<=reach35(unit.n)).sort((a,b)=>distance(a,p)-distance(b,p)||a.hp-b.hp)[0];
 if(!target)return false;
 const shot=unit.rounds32.shift(),v=turret58(owner,target,shot.power+bonus35(unit.n));
 log('Torreta de hombro de '+p.name+' · '+shot.name+' inflige '+v+' a '+target.name);
 return true
}
function reload35(p,t,k){
 const unit=t?.enShoulder;
 if(!alive(p)||!alive(t)||current()!==p||state.phase!=='battle'||unit?.owner!==p.id||!barbAmmo(p).includes(k)||unit.rounds32.length>=cap35(unit))return;
 storeShot35(p,unit,k)
}
const renderOld35=render;
render=function(){
 renderOld35();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current(),right=document.querySelector('.right');
 if(!right||!alive(p))return;
 const carriers=state.party.filter(a=>alive(a)&&a.enShoulder?.owner===p.id);
 if(!carriers.length&&selected!=='enShoulder')return;
 const box=document.createElement('section');box.className='panel';
 box.innerHTML='<h3>Torretas de hombro</h3>';
 const keys=barbAmmo(p);
 function row(t){
  const u=t?.enShoulder,caption=document.createElement('p');
  caption.textContent=t?t.name+' · '+u.rounds32.length+'/'+cap35(u)+' · alcance '+reach35(u.n)+' · '+(u.rounds32.map(s=>s.name).join(' → ')||'Sin munición'):'Elige el primer proyectil antes de instalar la torreta.';
  box.appendChild(caption);
  for(const k of keys){
   const b=document.createElement('button');
   b.className='smallbtn '+(!t&&ammo35(p)===k?'primary':'');
   b.textContent=(t?'Cargar ':'')+wildAmmoName(k,p)+' ×'+wildAmmoCount(p,k);
   b.disabled=!!u&&u.rounds32.length>=cap35(u);
   b.onclick=()=>{if(current()!==p)return;if(t)reload35(p,t,k);else p.ammo35=k;save();render()};
   box.appendChild(b)
  }
 }
 if(selected==='enShoulder')row(null);
 if(carriers.length)box.insertAdjacentHTML('beforeend','<small>Cada recarga transfiere un proyectil de tu inventario sin gastar acciones.</small>');
 carriers.forEach(row);
 if(!keys.length)box.insertAdjacentHTML('beforeend','<p>No quedan arrojadizas.</p>');
 right.prepend(box)
};
const EN37=['enTime','enSuit','enMaster'];

Object.assign(S,{
 enTime:['Tiempo bala','self',0,3,'3 acciones. Requiere Disparo de pulsos y pistola. Seis disparos normales gratis durante este turno, incluso si agotas el Aura.'],
 enSuit:['Exotraje','self',0,3,'3 acciones. 15 + nivel en PS propios, 3 de protección, +5 Fuerza, +3 al golpe cuerpo a cuerpo y −2 de movimiento (mínimo 1). Permite Eyección.'],
 enMaster:['Obra maestra','ally',3,3,'3 acciones. +5 Agilidad, Versatilidad y Aguante para ti o un compañero hasta el final del combate. Conserva los demás encantamientos.'],
 enEject:['Eyección','empty',4,0,'1 acción. Salta hasta 4 casillas y destruye el exotraje. Daño igual a tu nivel a enemigos adyacentes al punto de partida.']
});
Object.assign(RANGE_RULES,{enTime:{fixed:0},enSuit:{fixed:0},enMaster:{move:1,bonus:3},enEject:{fixed:4}});
function free37(p,k){return k==='pulse'&&p?.bullets37>0&&weaponFamily(p.weapon)===3}
const use37=canUseSkill,def37=skillDef;
canUseSkill=function(p,k){
 if(k==='enEject')return !!p.suit37&&p.actions>0&&!p.sleep31&&!p.root&&!evImmobile(p)&&!evAnchor(p);
 if(EN37.includes(k)&&(p.cls!=='encantador'||p.level<10||p.ultUsed||p.actions<3||!rank(p,k)))return false;
 if(k==='enTime'&&(!rank(p,'pulse')||weaponFamily(p.weapon)!==3))return false;
 return use37(p,k)
};
skillDef=function(p,k){
 if(k==='enEject')return S[k].slice();
 const d=def37(p,k);
 if(free37(p,k))return ['Disparo de pulsos · '+p.bullets37+' gratis',d[1],d[2],0,d[4]];
 return d
};
function cast37(p,k,t,x,y){
 if(k==='enTime'){p.bullets37=6;log(p.name+' · Tiempo bala · 6 disparos gratis');return}
 if(k==='enMaster'){apply41(t,()=>{t.master37=(t.master37||0)+5});log(t.name+' · Obra maestra · +5 Agilidad, Versatilidad y Aguante');return}
 if(k==='enSuit'){const max=15+p.level;p.suit37={hp:max,max};log(p.name+' activa Exotraje · '+max+' PS');return}
 const origin={x:p.x,y:p.y};delete p.suit37;p.x=x;p.y=y;
 log(p.name+' abandona el exotraje.');
 for(const e of state.enemies.filter(e=>alive(e)&&distance(e,origin)===1)){
  const amount=strike38(p,e,p.level);log('Eyección · '+amount+' de daño a '+e.name)
 }
}
Object.assign(TAL,{
 enCable:['Cable de acero I','Arpón dura un turno adicional.'],
 enCable2:['Cable de acero II','El enemigo arponeado inflige 2 menos de daño al atacar a otra unidad.'],
 enDrag:['Arrastre I','Al usar Patines, inflige 1 de daño por cada casilla que arrastres al enemigo.'],
 enDrag2:['Arrastre II','Inflige 2 de daño por casilla arrastrada.'],
 enSabotage:['Sabotaje I','Si tu robot rompe una armadura, tu próximo ataque contra ese enemigo será crítico sin gastar progreso natural.'],
 enSabotage2:['Sabotaje II','Garantiza dos críticos contra el enemigo desmantelado.'],
 enStrip:['Desmantelamiento avanzado I','Arrancarse el robot cuesta dos acciones.'],
 enStrip2:['Desmantelamiento avanzado II','Los enemigos no pueden arrancarse el robot.'],
 enDestruct:['Autodestrucción I','La torreta automática explota tras el último disparo. Radio 2. Daño de 4 + nivel de la habilidad + Astucia.'],
 enDestruct2:['Autodestrucción II','La torreta automática también explota si la destruyen con munición.']
});
S.enHarpoon=['Arpón','enemy',1,1,'Ataque cuerpo a cuerpo. Ambos deben permanecer adyacentes. Patines permite arrastrar. Puedes soltar el cable gratis.'];
S.enDismantle=['Robot desmantelador','enemy',3,1,'Elimina durabilidad de inmediato y al inicio de cada turno del encantador. No daña los PS.'];

RANGE_RULES.enHarpoon={fixed:1};RANGE_RULES.enDismantle={move:1,bonus:3};
function gear38(k){return k==='enHarpoon'||k==='enDismantle'}
function length38(n){return 1+Math.floor((n-1)/2)}
function hook38(p){return p?.line38&&alive(p)&&state?.phase==='battle'?state.enemies.find(t=>t.id===p.line38.id&&alive(t)):null}
function bound38(t){return t?.id?.startsWith('e')?state.party.filter(a=>hook38(a)===t):[]}
function strip38(t){
 const b=t.strip38;if(!b)return;
 if(!alive(t)||!t.armor||!t.armorDur){delete t.strip38;return}
 const cut=Math.min(t.armorDur,b.n);t.armorDur-=cut;
 log('Robot desmantelador · '+t.name+' pierde '+cut+' de durabilidad. Queda '+t.armorDur+'.');
 if(t.armorDur)return;
 t.armor=0;delete t.strip38;
 if(b.sab){(t.marks38??={})[b.owner]=b.sab;log('Sabotaje · '+b.sab+' crítico(s) contra '+t.name)}
}
function remove38(t,budget){
 const b=t.strip38;
 if(!b||b.lock===2||t.armorDur<3||budget<1+b.lock)return budget;
 delete t.strip38;log(t.name+' gasta '+(1+b.lock)+' acción(es) en arrancarse el robot.');return budget-1-b.lock
}
function gearAct38(p,t,k){
 const n=rank(p,k);
 if(k==='enHarpoon'){
  hurt(p,t,1);
  if(alive(t)){p.line38={id:t.id,left:length38(n)+Number(!!echoRank(p,'enCable'))};log(p.name+' arponea a '+t.name)}
 }else{
  wildArmorInit(t);
  t.strip38={owner:p.id,n,lock:echoRank(p,'enStrip'),sab:echoRank(p,'enSabotage')};
  strip38(t)
 }
}
function begin38(p){
 if(!alive(p))return;
 if(p.line38&&(!hook38(p)||--p.line38.left<=0)){delete p.line38;log('Se suelta el arpón de '+p.name)}
 for(const e of state.enemies)if(e.strip38?.owner===p.id)strip38(e)
}
function claim38(p,t){
 if(!t?.marks38?.[p?.id]||p.disarmed26||!alive(t))return false;
 t.marks38[p.id]--;log('Sabotaje · crítico de '+p.name+' contra '+t.name);return true
}
function strike38(p,t,n){
 let crit=claim38(p,t);
 if(!crit&&action24?.p===p&&normalThrow(action24.k)&&cover44(p,t)===2){
  p.attacks=(p.attacks||0)+2;crit=p.attacks%getStats(p).critEvery<2
 }
 return battleHit(p,t,n+(crit?getStats(p).crit:0))
}
function explode38(t){
 if(t.blown38)return;
 const owner=state.party.find(a=>a.id===t.owner);if(!owner)return;
 t.hp=0;t.blown38=true;
 const power=4+(t.n||1)+area58(owner)+steel45(owner);
 log('Autodestrucción · la torreta de '+owner.name+' explota.');
 for(const e of state.enemies.filter(a=>alive(a)&&distance(t,a)<=2)){
  const v=battleHit(owner,e,power);log('Autodestrucción · '+v+' de daño a '+e.name)
 }
}
const dmg38=damage,enemy38=normEnemyDamage;
damage=function(t,...args){
 const live=alive(t),v=dmg38(t,...args);
 if(live&&!alive(t)&&t.turret32&&echoRank(state.party.find(a=>a.id===t.owner),'enDestruct')===2)explode38(t);
 if(t.strip38&&(!t.armor||!alive(t)))delete t.strip38;
 return v
};
normEnemyDamage=function(e,t,n,magic){
 const cut=bound38(e).some(a=>a!==t&&echoRank(a,'enCable')===2)?2:0;
 return enemy38(e,t,Math.max(0,n-cut),magic)
};
const desc38=skillDescription,def38=skillDef,valid38=valid;
skillDescription=function(p,k,n){
 if(!gear38(k))return desc38(p,k,n);
 n=n||rank(p,k)||1;
 return S[k][4]+(k==='enHarpoon'?' Daño base '+n+' + arma + Fuerza + Astucia. Duración base '+length38(n)+' turno(s).':' −'+n+' de durabilidad por activación. Retirarlo cuesta una acción de base.')
};
skillDef=function(p,k){
 const d=def38(p,k);
 if(!gear38(k))return d;
 const r=d.slice();r[4]=skillDescription(p,k);if(k==='enHarpoon')r[2]=1;
 if(r[3]>0)r[3]=1+normMax(p,'normInterf');
 return r
};
valid=function(p,k,x,y){
 if(!valid38(p,k,x,y))return false;
 const t=at(x,y);
 if(k==='enDismantle')return !!(t?.armor>0&&t.armorDur!==0&&!t.strip38);
 if(k==='enHarpoon')return !hook38(p)&&!bound38(t).length&&distance(p,t)===1;
 if(hook38(p)&&['enEject','jet','teleport'].includes(k))return distance({x,y},hook38(p))===1;
 return true
};
const reach38=reachable;
function anchored38(u){return u?.root||u?.stationary||evAnchor(u)||evImmobile(u)}
function routes38(p,max,other,drag){
 const q=[{x:p.x,y:p.y,d:0,path:[]}],seen=new Set([p.x+','+p.y]);
 for(const u of q){
  if(u.d>=max)continue;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   const x=u.x+dx,y=u.y+dy,key=x+','+y;
   if(seen.has(key)||!free(x,y)||(!drag&&distance({x,y},other)!==1))continue;
   seen.add(key);q.push({x,y,d:u.d+1,path:[...u.path,{x,y}]})
  }
 }
 return q.slice(1)
}
reachable=function(p,max){
 const t=hook38(p)||bound38(p)[0];
 if(!t)return reach38(p,max);
 const drag=p.rollers32&&!anchored38(t);
 const allowed=new Set(reach38(p,max).map(a=>a.x+','+a.y));
 return routes38(p,max,t,drag).filter(a=>allowed.has(a.x+','+a.y))
};
function towPath38(p,x,y){
 const t=hook38(p);
 if(!t||anchored38(t))return null;
 const q=reachable(p,skillDef(p,'move')[2]).find(a=>a.x===x&&a.y===y);return q?route32(p,q,q.d):null
}
function tow38(p,path){
 const t=hook38(p);if(!t)return;
 const bonus=echoRank(p,'enDrag');let steps=0;
 for(const cell of path){
  const prev={x:p.x,y:p.y,d:1};p.x=cell.x;p.y=cell.y;
  enemyTravel(t,prev,1);steps++;
  if(!alive(t))break
 }
 if(bonus&&alive(t)&&steps){
  const v=battleHit(p,t,steps*bonus);log('Arrastre · '+steps+' casillas · '+v+' de daño')
 }
 if(!alive(t))delete p.line38
}
const render38=render;
render=function(){
 render38();
 if(mode!=='battle'||state?.phase!=='battle')return;
 const p=current(),right=document.querySelector('.right');if(!p||!right)return;
 const t=hook38(p);
 if(t){
  const b=document.createElement('button');b.textContent='Soltar arpón · '+t.name+' · Gratis';
  b.onclick=()=>{if(current()!==p)return;delete p.line38;selected='move';save();render()};right.prepend(b)
 }
 const rows=[];
 for(const e of state.enemies.filter(alive)){
  if(e.strip38)rows.push(e.name+' · Desmantelador · '+e.armorDur+' de durabilidad');
  if(e.marks38?.[p.id])rows.push(e.name+' · Sabotaje · '+e.marks38[p.id]+' crítico(s)');
 }
 if(rows.length){
  const box=document.createElement('section');box.className='panel';box.innerHTML=rows.map(s=>'<p>'+esc(s)+'</p>').join('');right.prepend(box)
 }
};
function detonate39(p,due){
  for(const g of due){
   center34(g);
   const hits=state.enemies.filter(e=>alive(e)&&distance(e,g)<=g.radius);
   if(!hits.length)log('La granada de '+p.name+' explota sin alcanzar enemigos.');
   for(const e of hits)log('Granada de '+p.name+' · '+strike38(p,e,g.power)+' de daño a '+e.name)
  }
}
Object.assign(TAL,{
 enCluster:['Misil de racimo I','Misil rápido explota en radio 2.'],
 enCluster2:['Misil de racimo II','Además, aumenta el alcance de lanzamiento en 2 casillas.'],
 enReserve:['Reserva de emergencia I','Al caer al 50 % de PS o menos, recupera un misil una vez por combate.'],
 enReserve2:['Reserva de emergencia II','Recupera otro misil al caer al 25 % de PS o menos, una vez por combate.'],
 enBombard:['Bombardeo','Después del impacto detona tus granadas dentro del radio del misil, incluidas las de plasma. Sin reacción en cadena.']
});

S.enMissile=['Misil rápido','enemy',3,2,'Sin acción. Explosión inmediata. El daño aumenta según el porcentaje de PS perdido por cada enemigo.'];
RANGE_RULES.enMissile={move:1,bonus:3};
function rounds39(n){return Math.ceil(n/2)}
function left39(p){return rounds39(rank(p,'enMissile'))+(p.reserve39||0)-(p.shots39||0)}
function radius39(p){return echoRank(p,'enCluster')?2:1}
function info39(p,n){return S.enMissile[4]+' Base '+(2+2*n)+' + Astucia · Radio '+radius39(p)+' · Munición inicial '+rounds39(n)+'.'}
const use39=canUseSkill,def39=skillDef,desc39=skillDescription,damage39=damage;
skillDescription=function(p,k,n){return k==='enMissile'?info39(p,n||rank(p,k)||1):desc39(p,k,n)};
skillDef=function(p,k){
 if(k!=='enMissile')return def39(p,k);
 return [S[k][0]+' · '+left39(p)+' disponibles','enemy',getStats(p).move+3+(echoRank(p,'enCluster')===2?2:0)+tier40(weapon32(p,'enFocus')),geniusFree(p,k)?0:2+normMax(p,'normInterf'),info39(p,rank(p,k)||1)]
};
canUseSkill=function(p,k){return (k!=='enMissile'||left39(p)>0)&&use39(p,k)};
damage=function(p,...args){
 const before=p.hp,v=damage39(p,...args);
 if(p.cls==='encantador'&&alive(p)&&p.hp<before&&rank(p,'enMissile')&&echoRank(p,'enReserve')){
  const max=getStats(p).hp;
  const earned=p.hp*4<=max&&echoRank(p,'enReserve')===2?2:p.hp*2<=max?1:0;
  if(earned>(p.reserve39||0)){
   log('Reserva de emergencia · +'+(earned-(p.reserve39||0))+' de munición para '+p.name);
   p.reserve39=earned
  }
 }
 return v
};
function missile39(p,t){
 p.shots39=(p.shots39||0)+1;
 const origin={x:t.x,y:t.y},r=radius39(p);
 const base=2+2*rank(p,'enMissile')+area58(p)+(p.castBonus||0)+battlePresence(p)+takeCry(p);
 const due=hasTalent(p,'enBombard')?(state.grenades34||[]).filter(g=>g.owner===p.id&&distance(center34(g),origin)<=r):[];
 const hits=state.enemies.filter(e=>alive(e)&&distance(e,origin)<=r).map(e=>{
  const max=Math.max(e.hp,e.max||e.hp);
  return [e,base+Math.floor(base*(max-e.hp)/max)]
 });
 for(const [e,n] of hits)if(alive(e))log('Misil rápido · '+strike38(p,e,n)+' de daño a '+e.name);
 if(due.length){
  state.grenades34=state.grenades34.filter(g=>!due.includes(g));
  log('Bombardeo · '+due.length+' granada(s)');detonate39(p,due)
 }
 const lights=echoRank(p,'enLightShot');if(lights&&rank(p,'enFlare'))light44(p,origin,lights===1?1:rank(p,'enFlare'))
}
function tier40(n){return n>=5?2:n>=3?1:0}
function channel40(p){
 const n=weapon32(p,'enChannel');
 return (auraLoading||state)?.phase==='battle'&&n?n+2:0
}
function description40(k,n){
 const b=tier40(n),v=[0,1,2,2,3,4][n];
 return ({
 enEdge:'El primer golpe básico cuerpo a cuerpo de cada turno aplica Desgarro · '+v+' de daño durante '+(n>=3?3:2)+' turnos. Reaplicar renueva la duración.',
 enBlunt:'Primer golpe básico cuerpo a cuerpo del turno · destruye '+v+' de durabilidad adicional y provoca durante '+(1+b)+' turno(s).',
 enFocus:'+'+n+' de daño de habilidades.'+(b?' +'+b+' de alcance a habilidades a distancia.':''),
 enCrit:'+'+n+' de daño crítico.'+(b===2?' Los dos primeros golpes básicos de cada turno avanzan doble.':b?' El primer golpe básico de cada turno avanza doble.':''),
 enDrive:'+'+n+' al daño de arrojadizas.'+(b?' +'+b+' a su alcance.':''),
 enChannel:'+'+(n+2)+' Espíritu y −'+(n+2)+' al daño infligido. No reduce curaciones ni escudos.'
 })[k]+' Reemplaza el encantamiento del arma hasta finalizar el combate.'
}
function weaponHit40(p,t){
 const edge=weapon32(p,'enEdge'),blunt=weapon32(p,'enBlunt'),power=[0,1,2,2,3,4];
 if(edge&&!p.edge40){
  p.edge40=true;t.edgeBleed40={owner:p.id,n:power[edge],turns:edge>=3?3:2};
  log(t.name+' · Desgarro de Filo encantado')
 }
 if(blunt&&!p.blunt40){
  p.blunt40=true;wildArmorInit(t);
  const cut=t.armor?Math.min(power[blunt],t.armorDur||0):0;
  if(cut){t.armorDur-=cut;if(!t.armorDur){t.armor=0;delete t.strip38}}
  t.baChallenge={id:p.id,turns:1+tier40(blunt)};
  log(t.name+' · provocado por '+p.name+' · −'+cut+' de durabilidad adicional')
 }
}
function tick40(t){
 const b=t.edgeBleed40;if(!b||!alive(t))return;
 const p=state.party.find(a=>a.id===b.owner);
 evTick(t,b.n,'Desgarro de Filo encantado');if(!alive(t)&&p)battleReward(p,t);
 if(--b.turns<=0)delete t.edgeBleed40
}
let source40=null;
function ownedDamage40(p,t,n,ignore=0){
 const prev=source40;source40=p;
 try{return damage(t,n,ignore)}finally{source40=prev}
}
const oldDamage40=damage;
damage=function(t,n,...args){
 const owner=turretActive58||starTarget58===t?null:source40||action24?.p;
 if(owner&&normEnemy(t)&&n>0){
 if(owner.weapon32){
  n+=owner.weapon32.master47||0;
  if(owner.weapon32.imbue&&!owner.pierce44){owner.pierce44=true;args[0]=(args[0]||0)+owner.weapon32.imbue}
 }
 n=Math.max(0,n-channel40(owner))
}
 return oldDamage40(t,n,...args)
};
function migrate40(x){
 if(!Array.isArray(x?.party))return x;
 if(Array.isArray(x.fam))x.fam=x.fam.filter(f=>!(f?.name==='Dron'&&f.id==='f'+f.owner&&!f.turret32));
 for(const p of x.party){
  const l=p?.learned;
  if(p?.cls==='encantador'&&l&&Number.isInteger(l.drone)&&l.drone>=1&&l.drone<=5){
   delete l.drone;
   if(!hasLearned(p))p.refund42=true;
  }
  if(l&&typeof l==='object'&&Number.isInteger(l.enRange)&&l.enRange>=1&&l.enRange<=5){
   l.enFocus=Math.max(l.enFocus||0,l.enRange);delete l.enRange
  }
  if(p?.weapon32?.k==='enRange')p.weapon32.k='enFocus';
  if(p?.crit32===true)p.crit32=1;
 }
 return x
}
const import40=validImport,init40=initState;
validImport=x=>import40(migrate40(x));
initState=x=>{
 if(x?.phase==='battle'&&Array.isArray(x.party))auraContext(x,game=>{
  for(const t of game.party)for(const slot of ['armor32','weapon32']){
   const item=t?.[slot];if(!item||item.master47!==undefined)continue;
   const owner=game.party.find(q=>q.id===item.owner);
   item.master47=owner?.cls==='encantador'?bonus47(owner):0;
   if(slot==='armor32'){
    const old=item.coat?item.n:0;
    t.peak44=item.master47;
    if(getStats(t).dur>0&&Number.isFinite(t.armorDur)){
     t.armorDur=Math.max(0,t.armorDur+item.master47-old);
     t.armorBroken=t.armorDur===0;t.armor=t.armorBroken?0:getStats(t).armor
    }
   }
  }
 });
 return init40(migrate40(x))
};
const armorAttr41={enLight:1,enInsight:3,enLife:4,enWill:5,enAdapt:6,enSkill:9};
function scale41(n){return [0,2,3,4,5,7][n]||0}
function bonus41(p,i){
 if((auraLoading||state)?.phase!=='battle')return 0;
 const a=p.armor32;
 return (i===0&&p.suit37?5:0)+([1,4,6].includes(i)?p.master37||0:0)+(a&&armorAttr41[a.k]===i?scale41(a.n):0)
}
function apply41(t,change){
 const before=getStats(t),base=getStats({...t,armor32:null,master37:0});
 change();
 const next=getStats(t),peak=t.peak32??={};
 // Only newly reached bonuses grant resources. Lost capacity never refills on recast.
 for(const k of ['hp','fv','saves','actions']){
  const old=Math.max(0,before[k]-base[k],peak[k]||0);
  const added=Math.max(0,next[k]-base[k]-old);
  peak[k]=Math.max(old,next[k]-base[k]);
  if(k==='actions'){
   const eligible=state.order.indexOf(t.id)>=state.active;
   t.actions=Math.max(0,(t.actions||0)+(eligible?added:0)-Math.max(0,before.actions-next.actions));
  }else t[k]=Math.min(next[k],(t[k]||0)+added)
 }
}
const talents44={};
for(const [key,name,...levels] of [
 ['enArt','Artífice','El primer encantamiento normal no consume acción.','Los dos primeros encantamientos no consumen acción.','Los tres primeros encantamientos no consumen acción.'],
 ['enRes','Resonancia de Aura','+1 Astucia por personaje con un encantamiento tuyo.','+1 Astucia por pieza con un encantamiento tuyo.'],
 ['enImbue','Imbuir','El primer ataque del portador del arma encantada cada turno ignora 1 de protección.','El primer ataque del portador cada turno ignora 2 de protección.'],
 ['enCoat','Revestimiento','La armadura encantada evita la primera pérdida de durabilidad de cada turno del portador.','Evita las dos primeras pérdidas de durabilidad de cada turno del portador.'],
 ['enOver','Sobrecapacidad','+1 Astucia. Superencantamiento suma 50 % de Astucia.','+2 Astucia. Superencantamiento suma 75 % de Astucia.','+3 Astucia. Superencantamiento suma 100 % de Astucia.'],
 ['enCombust','Combustión','Activar Patines quema en radio 1. Daño 1 durante 2 turnos.','Daño 2 en radio 1 durante 2 turnos.','Daño 2 en radio 2 durante 3 turnos.'],
 ['enStunMine','Minas aturdidoras','La primera mina que explota aturde a quien la activa durante un turno.','Una activación por tipo de mina y combate.'],
 ['enLightShot','Misiles luminosos','Misil rápido despliega Bengala I si aprendiste Bengala.','Despliega Bengala al nivel aprendido.'],
 ['enFireLight','Bengala incendiaria','Cada Bengala inflige 2 de daño al desplegarse.','Inflige 4 de daño.','Inflige 6 de daño.'],
 ['enCover','Fuego de cobertura','El primer ataque a cada enemigo iluminado avanza el doble hacia el crítico.','Los dos primeros ataques por enemigo y bengala avanzan el doble.'],
 ['enInhibit','Inhibición crítica','El golpe superencantado impide críticos durante 1 turno enemigo.','Impide críticos durante 2 turnos.','Impide críticos durante 3 turnos.'],
 ['enBallast','Lastre','Encantamiento pesado resta 1 casilla de movimiento, mínimo 1.','Resta 2 casillas, mínimo 1.','Resta 3 casillas, mínimo 1.']
])levels.forEach((text,i)=>talents44[key+(i?i+1:'')]=[name+' '+['I','II','III'][i],text]);
Object.assign(TAL,talents44);

S.enFlare=['Bengala','area',5,1,'Ilumina una zona durante dos turnos.'];
S.enHeavy=['Encantamiento pesado','enemy',1,5,'Resta una acción por turno hasta terminar el combate. Solo contra rivales con dos o más acciones. Una vez por combate.'];
RANGE_RULES.enFlare={move:1,bonus:5};RANGE_RULES.enHeavy={fixed:1};
function wit44(p){
 if(p?.cls!=='encantador')return 0;
 let n=echoRank(p,'enOver'),r=echoRank(p,'enRes');
 const game=auraLoading||state;
 if(r&&p.id&&game?.phase==='battle')for(const q of game.party){
  const count=Number(q.weapon32?.owner===p.id)+Number(q.armor32?.owner===p.id);
  n+=r===1?Math.min(count,1):count
 }
 return n
}
function boost44(p){return Math.floor(effectiveAttr(p,3)*[0,.5,.75,1][echoRank(p,'enOver')])}
function free44(p,k){return !!(p&&Object.hasOwn(enchants32,k)&&echoRank(p,'enArt')>(p.art44||0))}
function bonus47(p){
 return (p?.cls==='encantador'||adapted(p)==='encantador')?Math.max(0,Math.floor(effectiveAttr(p,8)/3)):0
}
function coat44(p,t,k,n){
 const old=getStats(t),coat=echoRank(p,'enCoat'),extra=Math.max(0,(t.armorDur||0)-old.dur);
 apply41(t,()=>{t.armor32={k,n,owner:p.id,coat,master47:bonus47(p)}});
 const st=getStats(t),bonus=st.dur?t.armor32.master47:0;
 if(st.dur){
  t.armorDur=Math.min(st.dur+extra,(t.armorDur||0)+Math.max(0,bonus-(t.peak44||0)));
  t.peak44=Math.max(t.peak44||0,bonus);
  t.armorBroken=t.armorDur===0;t.armor=t.armorBroken?0:st.armor
 }
}
function guard44(t){
 if((t.armor32?.coat||0)<=(t.guard44||0))return false;
 t.guard44=Number(t.guard44||0)+1;log('Revestimiento evita el desgaste de '+t.name);return true
}
function ignite44(p){
 const n=echoRank(p,'enCombust');if(!n)return;
 for(const t of state.enemies.filter(e=>alive(e)&&distance(e,p)<=(n===3?2:1))){
  (t.burn44??={})[p.id]={n:n===1?1:2,left:n===3?3:2};log('Combustión · '+t.name+' arde.')
 }
}
function burn44(t){
 for(const [id,b] of Object.entries(t.burn44||{})){
  if(!alive(t))break;
  const p=state.party.find(a=>a.id===id);
  evTick(t,b.n,'Combustión');if(!alive(t)&&p)battleReward(p,t);
  if(--b.left<=0)delete t.burn44[id]
 }
}
function stun44(p,m,e){
 const r=echoRank(p,'enStunMine'),key=r===1?'first':m.k;
 if(!r||p.mine44?.[key])return;
 (p.mine44??={})[key]=true;e.stun=Math.max(1,e.stun||0);log(e.name+' queda aturdido por la mina.')
}
function heavy44(p,t){p.heavy44=true;t.heavy44={slow:echoRank(p,'enBallast')};log(t.name+' pierde una acción por turno hasta finalizar el combate.')}
function flareInfo44(n){return {radius:[0,1,2,2,3,3][n],reach:[0,2,2,3,3,4][n]}}
function light44(p,q,n){
 const f=p.flare44={x:q.x,y:q.y,...flareInfo44(n),left:2,used:{},cover:echoRank(p,'enCover')};
 log('Bengala de '+p.name+' · radio '+f.radius+' · alcance +'+f.reach);
 const power=2*echoRank(p,'enFireLight');
 if(power)for(const e of state.enemies.filter(e=>alive(e)&&distance(e,f)<=f.radius))log('Bengala incendiaria · '+battleHit(p,e,power)+' a '+e.name)
}
function lights44(t){
 if(!t||!state?.enemies?.includes(t))return [];
 return state.party.map(a=>a.flare44).filter(f=>f&&distance(f,t)<=f.radius).sort((a,b)=>b.reach-a.reach)
}
function cover44(p,t){
 if(!state?.party?.includes(p))return 1;
 const f=lights44(t).find(f=>f.cover>(f.used[t.id]||0));
 if(!f)return 1;
 f.used[t.id]=(f.used[t.id]||0)+1;log('Fuego de cobertura · avance doble para '+p.name);return 2
}
let aim44=null;
const def44=skillDef,use44=canUseSkill,valid44=valid,desc44=skillDescription;
function explain44(k,n){
 if(k==='enHeavy')return S[k][4]+' Coste base '+(6-n)+' FV.';
 const f=flareInfo44(n);return 'Radio '+f.radius+' · +'+f.reach+' al alcance del equipo contra enemigos iluminados durante 2 turnos. Reemplaza tu Bengala anterior.'
}
skillDescription=function(p,k,n){return k==='enHeavy'||k==='enFlare'?explain44(k,n||rank(p,k)||1):desc44(p,k,n)};
skillDef=function(p,k){
 if(k==='enHeavy'||k==='enFlare'){
  const n=rank(p,k)||1;
  return [S[k][0],S[k][1],k==='enHeavy'?1:getStats(p).move+5+tier40(weapon32(p,'enFocus')),geniusFree(p,k)?0:(k==='enHeavy'?6-n:1)+normMax(p,'normInterf'),explain44(k,n)]
 }
 const d=def44(p,k);if(!d)return d;
 if(free44(p,k)){const row=d.slice();row[4]='Sin acción · Artífice. '+d[4];return row}
 if(aim44?.k===k&&aim44.p===p&&!aim44.ammo&&['enemy','area'].includes(d[1])&&d[2]>0){
  const row=d.slice();row[2]+=aim44.extra;return row
 }
 return d
};
canUseSkill=function(p,k){return !(k==='enHeavy'&&p.heavy44)&&use44(p,k)};
valid=function(p,k,x,y){
 if(!p||!state?.party)return false;
 const t=at(x,y);
 if(k==='enHeavy'&&(!state.enemies.includes(t)||distance(p,t)!==1||t.heavy44||enemyBudget33(t)<2))return false;
 if(k==='enFlare'&&(x<0||y<0||x>=10||y>=10))return false;
 const f=lights44(t)[0];
 if(!f||!state.party.includes(p)||contactSkill(k)||AC_MELEE.includes(k)||EV_MELEE.includes(k)||['enHeavy','enFlare','hit','move','charge','intervene','enEject','jet','teleport'].includes(k)&&!(k==='hit'&&!contactBasic(p)))return valid44(p,k,x,y);
 const old=aim44;aim44={p,k,extra:f.reach,ammo:normalThrow(k)||WILD_BLADES.includes(k)};
 try{return valid44(p,k,x,y)}finally{aim44=old}
};
const oldRender44=render;
render=function(){
 oldRender44();if(mode!=='battle'||state?.phase!=='battle')return;
 const flares=state.party.map(p=>p.flare44).filter(Boolean);
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const q={x:+tile.dataset.x,y:+tile.dataset.y};
  const bonus=Math.max(0,...flares.filter(f=>distance(f,q)<=f.radius).map(f=>f.reach));
  if(bonus){tile.style.outline='2px solid #ffdc65';tile.style.outlineOffset='-3px';tile.title+=' · Bengala · alcance +'+bonus}
 }
 const rows=[];
 for(const a of state.party)if(a.flare44)rows.push(a.name+' · Bengala +'+a.flare44.reach+' · '+a.flare44.left+' turno(s)');
 for(const e of state.enemies.filter(alive)){
  const tags=[];
  if(e.heavy44||e.maxActions>1||e.actions>1)tags.push(enemyBudget33(e)+' acción(es)',enemyMove(e)+' casillas');
  if(e.critEvery44)tags.push('Crítico '+(e.progress44||0)+'/'+e.critEvery44);
  if(e.inhibit44)tags.push('Inhibición '+e.inhibit44);
  if(e.burn44&&Object.keys(e.burn44).length)tags.push('Combustión');
  if(tags.length)rows.push(e.name+' · '+tags.join(' · '))
 }
 const side=document.querySelector('.right');
 if(rows.length&&side){const box=document.createElement('section');box.className='panel';box.innerHTML=rows.map(s=>'<p>'+esc(s)+'</p>').join('');side.prepend(box)}
};
const talents45={
 enSmith:['Herrero I','Comienza cada combate con una mejora si conoces Mejorar arma. Respeta el límite de la habilidad.'],
 enSmith2:['Herrero II','Comienza con dos mejoras, sin superar el límite.'],
 enSmith3:['Herrero III','Comienza con tres mejoras, sin superar el límite.'],
 enPerfect:['Perfeccionamiento I','Al alcanzar el máximo de mejoras obtienes +2 Destreza hasta terminar el combate.'],
 enPerfect2:['Perfeccionamiento II','Al alcanzar el máximo también obtienes +2 Agilidad y +2 Versatilidad.'],
 enHot:['Forja en caliente I','Un crítico cuerpo a cuerpo deja preparada la siguiente mejora sin coste de acción. No se acumula.'],
 enHot2:['Forja en caliente II','La mejora preparada tampoco cuesta FV. Se mantiene el límite de una mejora por turno.'],
 enSteel:['Acero encantado I','Cada dos mejoras suman 1 de daño a tus habilidades.'],
 enSteel2:['Acero encantado II','Cada mejora suma 1 de daño a tus habilidades.']
};
Object.assign(TAL,talents45);
S.enImprove=['Mejorar arma','self',0,2,'+1 de daño cuerpo a cuerpo hasta el final del combate. Una vez por turno. Requiere arma cuerpo a cuerpo.'];
RANGE_RULES.enImprove={fixed:0};
function cap45(p){const n=rank(p,'enImprove');return n?n+1:0}
function power45(p){return (auraLoading||state)?.phase==='battle'?p?.forge45||0:0}
function reset45(p){
 delete p.hot45;delete p.used45;delete p.forge45;
 if(p.cls==='encantador'&&cap45(p)&&contactBasic(p))p.forge45=Math.min(cap45(p),echoRank(p,'enSmith'))
}
function perfect45(p,i){
 if(!p?.forge45||!power45(p)||p.forge45<cap45(p)||![1,6,9].includes(i))return 0;
 return echoRank(p,'enPerfect')>=(i===9?1:2)?2:0
}
function steel45(p){
 const n=echoRank(p,'enSteel');return n?Math.floor(power45(p)/(n===1?2:1)):0
}
function prime45(p){
 const n=echoRank(p,'enHot');
 if(n&&contactBasic(p)&&power45(p)<cap45(p)&&!p.hot45){p.hot45=n;log('Forja en caliente · la siguiente mejora no consume acción.')}
}
function improve45(p){
 const before=getStats(p);
 p.used45=true;delete p.hot45;p.forge45=(p.forge45||0)+1;
 const after=getStats(p);
 for(const k of ['hp','fv','actions','saves'])p[k]=(p[k]||0)+Math.max(0,after[k]-before[k]);
 log(p.name+' · Mejorar arma '+p.forge45+'/'+cap45(p)+(p.forge45===cap45(p)&&echoRank(p,'enPerfect')?' · Perfeccionamiento activo':''))
}
const use45=canUseSkill,def45=skillDef,desc45=skillDescription;
canUseSkill=function(p,k){
 if(k==='enImprove'&&(p.cls!=='encantador'||!contactBasic(p)||p.used45||power45(p)>=cap45(p)))return false;
 return use45(p,k)
};
skillDescription=function(p,k,n){
 if(k!=='enImprove')return desc45(p,k,n);
 return S[k][4]+' Máximo +'+((n||rank(p,k)||1)+1)+'.'
};
skillDef=function(p,k){
 if(k!=='enImprove')return def45(p,k);
 return ['Mejorar arma · '+power45(p)+'/'+cap45(p),'self',0,p.hot45===2||geniusFree(p,k)?0:2+normMax(p,'normInterf'),(p.hot45?'Forja en caliente · sin acción. ':'')+skillDescription(p,k)]
};

function charge46(p,n){
 if(!alive(p)||state.phase!=='battle'||n<=0)return;
 convert46(p,n)
}
function convert46(p,n){
 const total=(p.drive46||0)+n,extra=Math.floor(total/3);
 p.drive46=total%3;grantPhysical(p,extra);
 if(n>0)log(p.name+' · Sobremarcha +'+n+' · '+p.drive46+'/3'+(extra?' · +'+extra+' acción(es) física(s)':''))
}
const begin46=beginTurn;
beginTurn=function(p){
 // Adaptación se comprueba antes de que expire el vínculo al iniciar el turno.
 const linked=p.cls==='mistico'&&p.fv>0&&adapted(p)==='encantador'&&alive(ecoSource(p));
 clearPhysical(p);const result=begin46(p);
 if((p.cls==='encantador'||linked)&&alive(p))charge46(p,Math.floor(effectiveAttr(p,8)/3));
 if(p.drive46>=3&&alive(p))convert46(p,0);return result
};
const oldSetup48=setup,oldParty48=partyCamp,books48=new WeakMap(),views48=[{},{}];
setup=function(){oldSetup48();menu48(true)};
partyCamp=function(){oldParty48();menu48(false)};
function menu48(create){
 const grid=document.querySelector(create?'.setupgrid':'#campbody .campgrid');
 if(!grid?.children?.length)return;
 const people=create?draft:state.party,panels=[...grid.children],view=views48[+create];
 if(!people.includes(view.person)||people.length>view.size)view.person=people[people.length>view.size?people.length-1:0];
 view.size=people.length;
 const nav=document.createElement('div');
 nav.className='nav48';
 grid.before(nav);
 const names=['Estadísticas','Habilidades','Talentos','Equipamiento'];
 function show(){
 const p=view.person,i=people.indexOf(p),panel=panels[i];
 if(books48.get(p)?.cls!==p.cls)books48.set(p,{cls:p.cls,page:0,lists:[{},{},{}]});
 const book=books48.get(p);
 nav.innerHTML='<div class="team48">'+people.map((q,j)=>`<button aria-pressed="${i===j}" style="--class:${C[q.cls].color}"><span class="portrait">${portrait(q)}</span><span><strong>${esc(q.name||'Aprendiz')}</strong><small>${C[q.cls].name} · ${create?(remaining(q)||!hasLearned(q)||!initialTalent(q)?'Pendiente':'Listo'):'Nivel '+q.level}</small></span></button>`).join('')+'</div><nav aria-label="Ficha del personaje">'+names.map((n,k)=>`<button aria-pressed="${k===book.page}">${n}${[create?remaining(p):p.upgrade,wisdomFree(p),create?+!initialTalent(p):p.tp,0][k]?'<b> '+[create?remaining(p):p.upgrade,wisdomFree(p),create?1:p.tp][k]+'</b>':''}</button>`).join('')+'</nav>';
 nav.querySelectorAll('.team48 button').forEach((el,j)=>el.onclick=()=>{view.person=people[j];show()});
 nav.querySelectorAll('nav button').forEach((el,j)=>el.onclick=()=>{book.page=j;show();nav.querySelector('nav [aria-pressed=true]').focus({preventScroll:true})});
 panels.forEach((v,j)=>v.hidden=j!==i);
 [...panel.children].forEach((v,j)=>v.hidden=j!==book.page);
 if(create)panel.querySelector('[data-name]').addEventListener('input',updateName);
 if(book.page===1||book.page===2)list48(panel.children[book.page],book.lists[book.page],names[book.page]);
 }
 function updateName(e){nav.querySelector('[aria-pressed=true] strong').textContent=e.target.value||'Aprendiz'}
 show();
}
function list48(root,ui,name){
 const cards=[...root.querySelectorAll('.talent,.spell-card')];
 if(!cards.length||root.querySelector('.tools48'))return;
 const controls=document.createElement('div'),list=document.createElement('div');
 controls.className='tools48';list.className='cards48';
 cards[0].before(controls,list);list.append(...cards);
 controls.innerHTML=`<input type="search" aria-label="Buscar en ${name}" placeholder="Buscar en ${name.toLowerCase()}…"><select aria-label="Filtrar por aprendizaje"><option>Todo</option><option>Aprendidos</option><option>Sin aprender</option></select><div class="flex"><button aria-label="Página anterior">‹</button><span aria-live="polite"></span><button aria-label="Página siguiente">›</button></div>`;
 const [input,filter,prev,label,next]=controls.querySelectorAll('input,select,button,span');
 input.value=ui.q||'';filter.selectedIndex=ui.f||0;
 const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function refresh(delta=0){
 const size=window.innerWidth<700?4:6;
 const found=cards.filter(c=>(!ui.f||c.classList.contains('learned')===(ui.f===1))&&norm(c.textContent).includes(norm(input.value.trim())));
 const pages=Math.ceil(found.length/size);
 ui.page=Math.max(0,Math.min(pages-1,(ui.page||0)+delta));
 cards.forEach(c=>c.hidden=true);
 found.slice(ui.page*size,(ui.page+1)*size).forEach(c=>c.hidden=false);
 label.textContent=pages?(ui.page+1)+' / '+pages+' · '+found.length:'Sin resultados';
 prev.disabled=!ui.page;next.disabled=ui.page+1>=pages;
 }
 input.oninput=filter.onchange=()=>{Object.assign(ui,{q:input.value,f:filter.selectedIndex,page:0});refresh()};
 prev.onclick=()=>refresh(-1);next.onclick=()=>refresh(1);refresh();
}
const renderBase49=render;
let menuTurn49=null;
function group49(k){
 if(normalThrow(k)||k==='gel')return 2;
 return ['move','hit','rest','repair','collectStones','enEject','tach'].includes(k)?0:1;
}
render=function(){
 renderBase49();
 if(mode!=='battle'||state?.phase!=='battle'){menuTurn49=null;return}
 const box=document.querySelector('.combat49');
 if(!box?.children?.length)return;
 const p=current();
 if(menuTurn49?.actor!==p||menuTurn49.round!==state.round||menuTurn49.enemies!==state.enemies)
  menuTurn49={actor:p,round:state.round,enemies:state.enemies,group:0,page:0,last:'move'};
 const ui=menuTurn49;
 const gel=document.querySelector('[data-item="gel"]');
 if(gel){
  const row=gel.closest('.itemrow');
  gel.classList.add('skill');
  gel.textContent='Gel congelante'+' ×'+(p.inventory?.gel||0)+' · Alcance '+skillDef(p,'gel')[2];
  gel.classList.toggle('selected',selected==='gel');
  box.append(gel);row?.remove();
 }
 const buttons=[...box.querySelectorAll('[data-skill],#tach,[data-item="gel"]')];
 const key=b=>b.dataset.skill||b.dataset.item||b.id;
 const groups=[0,1,2].map(n=>buttons.filter(b=>group49(key(b))===n));
 const size=6;
 if(ui.last!==selected){
  const g=group49(selected),idx=groups[g].findIndex(b=>key(b)===selected);
  if(idx>=0){ui.group=g;ui.page=Math.floor(idx/size)}
  ui.last=selected;
 }
 const heading=box.querySelector('.eyebrow'),bar=document.createElement('div');
 bar.className='bar49';heading.after(bar);
 function draw(g,page=0){
  const list=groups[g],pages=Math.ceil(list.length/size);
  ui.group=g;ui.page=Math.max(0,Math.min(page,pages-1));
  heading.textContent=['Acciones','Habilidades','Arrojadizos'][g];
  box.querySelectorAll('.open49').forEach(b=>b.remove());
  bar.replaceChildren();bar.hidden=!g;
  buttons.forEach(b=>b.hidden=true);
  const link=(host,label,fn,disabled=false)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;host.append(b);return b
  };
  if(g){
   link(bar,'← Volver',()=>{
    if(group49(selected)===g&&!p.windPending&&!acStarReady(p)){
     selected='move';ui.last='move';ui.group=0;ui.page=0;render()
    }else draw(0)
   });
   if(pages>1){
    link(bar,'‹',()=>draw(g,ui.page-1),ui.page===0).setAttribute('aria-label','Página anterior');
    const count=document.createElement('span');count.textContent=(ui.page+1)+' / '+pages;bar.append(count);
    link(bar,'›',()=>draw(g,ui.page+1),ui.page===pages-1).setAttribute('aria-label','Página siguiente');
   }
  }else{
   for(const n of [1,2]){
    const b=link(box,n===1?'Habilidades':'Arrojadizos',()=>draw(n),!groups[n].length);
    b.className='open49';
    const mark=document.createElement('span');mark.textContent=groups[n].length+'  ›';b.append(mark)
   }
  }
  (g?list.slice(ui.page*size,(ui.page+1)*size):list).forEach(b=>b.hidden=false);
 }
 draw(ui.group,ui.page);
};
function profile50(role,magic){
 const type=types50[role];
 if(!Object.hasOwn(types50,role)||!Object.hasOwn(colors50,magic)||(role==='mistico')!==(magic==='mistico'))throw Error('Combinación enemiga inválida');
 return {archetype:role,enemyClass:magic,name:type[0]+(role==='mistico'?'':' '+(role==='zahori'||magic==='conjurador'||magic==='evocador'||magic==='aruspice'?C[magic].name:C[magic].name.toLowerCase())),range:type[2],mobility50:role==='duelista'?3:2}
}
function assignEnemies50(enemies,stage){
 const pick=a=>a.splice(Math.floor(Math.random()*a.length),1)[0];
 const melee=['centinela','devastador','duelista'],far=['hostigador','zahori'],classes=Object.keys(colors50).filter(k=>k!=='mistico');
 const roles=[pick(melee),stage===3?'hostigador':pick(far)];
 const pool=[...melee,...far.filter(k=>!roles.includes(k)),'auxiliar','mistico'];
 while(pool.length)roles.push(pick(pool));
 if(enemies.length===2&&stage!==3&&Math.random()<0.4)roles[1]=roles[2];
 enemies.forEach((e,i)=>{
  const role=roles[i],boss=e.aberration===false?e.name:'';
  Object.assign(e,profile50(role,role==='mistico'?'mistico':pick52(classes)));
  if(boss)e.name=boss+' · '+e.name;
  generate52(e,Math.max(...state.party.map(p=>p.level||1)))
 })
}
function border50(e){if(e.pet57)return ';border:3px dashed '+colors50.conjurador;
 return types50[e.archetype]&&colors50[e.enemyClass]?';border:3px solid '+colors50[e.enemyClass]+';box-shadow:0 0 0 1px #98a2ad':''
}
function icon50(e){if(e.kind63)return e.kind63==='head'?'🐉':e.kind63==='bug'?'🪲':'👹';if(e.stationary62)return "⚙";if(e.skeleton62)return "☠";if(e.plant61)return "✿";if(e.pet57)return specs57[e.pet57][2];
 const t=types50[e.archetype];
 return t?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[3]}"/></svg>`:(e.range>1?'➶':'✕')
}
function detail50(e){
 return types50[e.archetype]?' · '+types50[e.archetype][1]+' · movimiento '+enemyMove(e)+' · Agilidad '+(e.agility??'—'):''
}
function roster50(){
 const units=state.enemies.filter(e=>alive(e)&&(types50[e.archetype]||e.pet57||e.kind63||e.plant61||e.stationary62||e.skeleton62));
 return units.length?`<details><summary style="cursor:pointer;margin-top:8px">Identificar enemigos</summary>${units.map(e=>`<div class="unit50"><i style="border-color:${colors50[e.enemyClass]||colors50.conjurador}">${icon50(e)}</i><div>${esc(e.name)}<small>Casilla ${e.x+1}, ${e.y+1} · Agilidad ${e.agility??"—"}<br>PS ${e.hp}/${e.max??e.hp} · FV ${e.fv??0}/${e.maxFV??0} · Armadura ${e.armor??0}<br>Daño ${attack57(e)} · Alcance ${enemyRange(e)} · Movimiento ${enemyMove(e)} · Acciones ${e.plant61||e.stationary62?0:enemyBudget33(e)}${info57(e)}${info62(e)}${info52(e)}</small></div></div>`).join('')}</details>`:''
}
function roll51(level=Math.max(...state.party.map(p=>p.level||1))){
 return Math.max(0,level-1)+Math.floor(Math.random()*4)
}
function order51(){
 delete state.legacy51;
 const heroes=state.party.map(p=>({id:p.id,ag:effectiveAttr(p,1)+(hasTalent(p,'agile')?2:0)}));
 const foes=state.enemies.filter(e=>!e.owner57&&!e.plant61&&!e.stationary62).flatMap(e=>{
 const ag=e.agility??=roll51();
 return [{id:e.id,ag},...state.enemies.filter(q=>q.owner57===e.id).map(q=>({id:q.id,ag}))]
});
 state.timeline51=heroes.concat(foes).sort((a,b)=>b.ag-a.ag);
 state.order=state.timeline51.filter(t=>heroes.some(h=>h.id===t.id)).map(t=>t.id)
}
function validTimeline51(x){
 if(x.timeline51==null)return true;
 if(!Array.isArray(x.timeline51)||!Array.isArray(x.order)||!Array.isArray(x.enemies))return false;
 const ids=new Set([...x.party,...x.enemies].map(u=>u?.id)),seen=new Set();
 for(const t of x.timeline51){
  if(!t||!ids.has(t.id)||seen.has(t.id)||!Number.isFinite(t.ag))return false;
  seen.add(t.id)
 }
 return x.order.every(id=>seen.has(id))&&x.enemies.every(e=>Number.isInteger(e?.agility)&&e.agility>=0)
}
function advance51(index){
 selected='move';
 while(state.phase==='battle'){
  state.active=state.order.length;
  if(check())break;
  if(index>=state.timeline51.length){
   allies51();if(check())break;
   finish51();order51();index=0;log('Ronda '+state.round+'.');continue
  }
  const entry=state.timeline51[index++];
  const hero=state.party.find(p=>p.id===entry.id);
  if(hero){
   if(!alive(hero))continue;
   state.active=state.order.indexOf(hero.id);
   selected='move';beginTurn(hero);if(alive(hero))beginHero62(hero);
   if(check()||alive(hero))break;
   continue
  }
  const e=state.enemies.find(q=>q.id===entry.id);
  if(!alive(e))continue;
  syncPartyAura();prepare51(e);
  wildEnemyPhase=true;
  try{enemies51([e])}finally{wildEnemyPhase=false}
 }
 save();render()
}
function strip51(){
 if(!state.timeline51)return '';
 const pos=state.timeline51.findIndex(t=>t.id===current()?.id);
 return '<div class="initiative51" aria-label="Orden de turnos"><strong class="eyebrow">Turnos · Agilidad</strong>'+state.timeline51.map((t,i)=>{
  const p=state.party.find(a=>a.id===t.id),u=p||state.enemies.find(e=>e.id===t.id);
  if(!alive(u))return '';
  return `<span class="${p?'':'foe51'} ${i===pos?'now51':i<pos?'done51':''}" title="${p?'Aliado':'Enemigo'} · Agilidad ${t.ag}">${i===pos?'▶ ':i<pos?'✓ ':''}${esc(u.name)} <b>${t.ag}</b></span>`
 }).join('')+'</div>'
}
const initBase51=initState;
initState=function(x){
 const game=initBase51(x);
 if(game?.phase==='battle'&&!game.timeline51&&game.order&&game.enemies){
  const level=Math.max(...game.party.map(p=>p.level||1));
  for(const e of game.enemies)e.agility??=roll51(level);
  game.timeline51=game.order.map(id=>({id,ag:game.party.find(p=>p.id===id)?.attrs?.[1]||0})).concat(game.enemies.map(e=>({id:e.id,ag:e.agility})));
  game.legacy51=true;
 }
 return game
};
const hp52={centinela:100,devastador:115,duelista:100,hostigador:90,zahori:80,auxiliar:90,mistico:100};
function random52(max){return Math.floor(Math.random()*(Math.max(0,max)+1))}
function pick52(items){return items[random52(items.length-1)]}
function equipment52(e){
 const role=e.archetype,dual=role==='duelista',tank=role==='centinela',heavy=role==='devastador';
 const reserve=(tank||dual)&&e.strength?1:0;
 const allowed=WEAP.map((_,i)=>i).filter(i=>weaponClassOK({cls:e.enemyClass},i)&&WREQ[i]<=e.strength-reserve);
 const hand=i=>WEAP[i][3],close=i=>WEAP[i][2]===1;
 let pool=allowed.filter(i=>{
  if(tank||dual)return close(i)&&hand(i)===1&&(!dual||[0,5,9,30].includes(weaponFamily(i)));
  if(heavy)return close(i)&&hand(i)===2;
  if(role==='hostigador')return hand(i)===1;
  if(role==='zahori')return !close(i);
  if(role==='auxiliar')return hand(i)===1;
  return true
 });
 if(!pool.length)pool=allowed.filter(i=>close(i)&&hand(i)===1);
 const setups=[];let bestCost=-1;
 for(const weapon of pool){
  const secondary=reserve?Object.keys(OFFHAND).filter(k=>k.startsWith(tank?'shield':'knife')):['none'];
  for(const offhand of secondary){
   const spent=WREQ[weapon]+OFFHAND[offhand].req;
   if(spent>e.strength)continue;
   const budget=costs55.findLast(c=>c<=e.strength-spent),cost=spent+budget;
   if(cost<bestCost)continue;
   if(cost>bestCost){bestCost=cost;setups.length=0}
   for(const i of armorBuckets55.get(budget)){
   const kit={weapon,offhand,gear:{armor:i}};
   const defense=ARM[i].armor*2+ARM[i].dur/3+(OFFHAND[offhand].block||0);
   const offense=WEAP[weapon][1]+(OFFHAND[offhand].knifeBonus||0);
   const score=cost*2+defense*(tank||role==='auxiliar'?1:0.35)+offense*(heavy||dual?1.5:0.6);
   setups.push({kit,score})
   }
  }
 }
 setups.sort((a,b)=>b.score-a.score);
 const chosen=pick52(setups.slice(0,Math.max(1,Math.ceil(setups.length/4))));
 Object.assign(e,chosen.kit);
 const armor=ARM[e.gear.armor];
 e.armor=armor.armor;e.armorDur=armor.dur?armor.dur+Math.floor(e.agility/5):0;
 if(role==='mistico')e.range=WEAP[e.weapon][2];
 const melee=e.range===1;
 const power=WEAP[e.weapon][1]+(offhandItem(e).knifeBonus||0);
 if(role==='hostigador'){
  const ammo=['stone','knife','shuriken','disc','tomahawk'];
  e.ammo52=pick52(ammo.slice(0,Math.min(5,2+Math.floor(e.strength/2))))
 }
 e.dmg=1+Math.floor((e.level-1)/2)+scaleArm(power,melee)+(melee?Math.floor(e.strength/3):0)+(THROW_ITEMS[e.ammo52]?.bonus||0)
}
function agility53(e,level){
 e.initiative53=true;
 e.extra53=level>=5&&Math.random()<0.15;
 e.maxActions=1+Math.floor(e.agility/7)+Number(e.extra53);
 e.saves=Math.floor((e.dex53||0)/10);
 e.mobility50=(e.mobility50||2)+Math.floor(e.agility/3);
}
function summon53(){
 const level=Math.max(...state.party.map(p=>p.level||1));
 const e={agility:roll51(level)};
 agility53(e,level);
 return e
}
function apply53(e,n){
 const r=e.archetype,half=Math.floor(n/2),fourth=Math.floor(n/4);
 e.versatility53=r==='devastador'?half:0;
 e.protection53=r==='centinela'?fourth:0;
 e.dex53=r==='hostigador'?n:0;
 e.spirit53=r==='auxiliar'?n:0;
 e.spell53=r==='auxiliar'?fourth:0;
 e.regen53=r==='zahori'?fourth:0;
 e.melee53=r==='duelista'?Math.floor(n/3):0;
 if(r==='duelista')e.agility+=half;
 if(r==='devastador')e.strength+=n;
 if(r==='hostigador')e.range+=Math.floor(n/5);
 if(r==='zahori')e.cunning+=n;
 e.hp=e.max=e.max+(r==='centinela'?2*n:0);
 e.regen53+=Math.floor(e.spirit53/3);e.fv=e.maxFV=e.maxFV+e.spirit53+Math.floor(e.cunning/5);
 agility53(e,n)
}
function info53(e){
 if(!e.initiative53)return '';
 const n=e.level;
 const role={
  centinela:`+${2*n} PS · +${e.protection53} Protección`,
  devastador:`+${n} Fuerza · +${Math.floor(n/2)} Versatilidad`,
  duelista:`+${Math.floor(n/2)} Agilidad · +${e.melee53} daño cuerpo a cuerpo`,
  hostigador:`+${e.dex53} Destreza · +${Math.floor(n/5)} alcance`,
  zahori:`+${n} Astucia · +${e.regen53} FV por turno`,
  auxiliar:`+${e.spirit53} Espíritu · +${e.regen53} FV por turno · +${e.spell53} daño con habilidades`
 }[e.archetype];
 return `<br>Salvamentos: ${e.saves}${e.extra53?' · +1 acción excepcional':''}${role?'<br>'+role:''}`
}

function generate52(e,level){
 e.stats52=true;e.level=level;
 e.healthRoll52=4+2*level+random52(4);
 e.hp=e.max=Math.round(e.healthRoll52*hp52[e.archetype]/100)+(e.aberration===false?5:0);
 e.fv=e.maxFV=2+random52(level);
 e.strength=random52(level-2);e.cunning=random52(level);e.luck=random52(level);
 e.agility=roll51(level);
 apply53(e,level);
 e.progress44=0;e.critEvery44=Math.max(4,7-Math.floor(e.luck/10));e.critBonus52=1+e.luck;
 equipment52(e);
 const spare=e.strength-strengthUsed(e);
 if(spare>0){
  e.gear.medallion56=spare;
  e.versatility53+=spare;
 }
 e.hp=e.max+=Math.floor(e.versatility53/3);
 e.mobility50+=Math.floor(e.versatility53/4);e.stats58=true;e.dmg+=Math.floor(e.versatility53/3)+e.melee53;
}
function critical52(e,n){
 if(!e.critEvery44||e.inhibit44||e.disarmed26||n<=0)return n;
 e.progress44=((e.progress44||0)+1)%e.critEvery44;
 if(e.progress44)return n;
 const extra=(e.critBonus52??2)+(e.precise62?2:0);
 log(e.name+' · crítico (+'+extra+').');return n+extra
}
function medallion56(e){
 const n=e.gear?.medallion56;
 if(!n)return '';
 return `<br>Medallón de Versatilidad ×${n} · +${n} Versatilidad<br>Versatilidad total: ${e.versatility53} · +${Math.floor(e.versatility53/3)} PS y daño`
}
function info52(e){
 if(!e.stats52)return '';
 const off=offhandItem(e);
 return `${info53(e)}<br>Fuerza ${e.strength} · Astucia ${e.cunning} (+${Math.floor(e.cunning/2)} individual) · Suerte ${e.luck}<br>Crítico ${e.progress44}/${e.critEvery44} (+${e.critBonus52})<br>Equipo · ${strengthUsed(e)+(e.gear.medallion56||0)}/${e.strength} Fuerza${medallion56(e)}<br>${esc(WEAP[e.weapon][0])}${e.offhand==='none'?'':' + '+esc(off.name)}${e.ammo52?' · '+esc(THROW_ITEMS[e.ammo52].name):''}<br>${esc(ARM[e.gear.armor].name)} · Durabilidad ${e.armorDur}/${e.durCap57??(ARM[e.gear.armor].dur?ARM[e.gear.armor].dur+Math.floor(e.agility/5):0)}`
}
function valid52(e){
 if(!e?.stats52)return true;
 return [e.strength,e.cunning,e.luck,e.critBonus52,e.progress44,e.critEvery44,e.maxActions,e.weapon,e.gear?.armor].every(v=>Number.isSafeInteger(v)&&v>=0)&&
 !!WEAP[e.weapon]&&!!ARM[e.gear.armor]&&Object.hasOwn(OFFHAND,e.offhand)&&(!e.ammo52||Object.hasOwn(THROW_ITEMS,e.ammo52))&&strengthUsed(e)<=e.strength&&
 (e.gear.medallion56===undefined||(Number.isSafeInteger(e.gear.medallion56)&&e.gear.medallion56>0&&strengthUsed(e)+e.gear.medallion56===e.strength))&&e.maxActions>=1&&e.maxActions<=40&&e.critEvery44>0
}
const loadBase55=initState,validateBase55=validImport;
initState=x=>loadBase55(migrate55(x));
validImport=x=>validateBase55(migrate55(x));
const specs57={
 centinela:['Tierra','Oso','🐻'],zahori:['Fuego','León','🦁'],hostigador:['Salvaje','Escarabajo','🪲'],
 devastador:['Agua','Hidra','🐉'],auxiliar:['Deformidad','Bestia del caos','🐾'],duelista:['Aire','Halcón','🦅']
};
const labels57={aruspice:'Regeneración',arcanista:'Lluvia de estrellas',barbaro:'Aura de guerra',evocador:'Preservación',encantador:'Imbuir',conjurador:'Familiar'};
function init57(){
 for(const e of [...state.enemies]){
  if(!Object.hasOwn(labels57,e.enemyClass)||e.master57)continue;
  e.master57=true;learn61(e);learn62(e);
  if(e.enemyClass==='evocador'){
   e.resist57=Math.ceil(e.level/2);
   e.armorDur+=Math.floor(e.level/2)
  }
  e.durCap57=e.armorDur;e.armorCap57=e.armor;
  if(e.enemyClass!=='conjurador')continue;
  const [school,name]=specs57[e.archetype];
  e.school57=school;
  const options=[];
  for(let y=0;y<10;y++)for(let x=0;x<10;x++)if(free(x,y))options.push({x,y});
  options.sort((a,b)=>distance(e,a)-distance(e,b)||b.x-a.x);
  if(!options.length)continue;
  const hp=1+Math.ceil(e.level/2);
  state.enemies.push({...options[0],id:'ePet'+e.id,owner57:e.id,pet57:e.archetype,name:name+' · '+school,
    hp,max:hp,dmg:1+Math.floor(e.level/2),range:1,armor:0,armorDur:0,maxFV:0,fv:0,agility:e.agility,
    maxActions:1,mobility50:2,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true})
 }
}
function release57(){for(const p of state.party)death63(p);for(const a of state.enemies)if(a.stationary62&&!state.enemies.some(b=>b.id===a.stationary62&&alive(b)))a.hp=0;
 for(const a of state.enemies){
  if(a.plant61&&!state.enemies.some(b=>b.id===a.plant61&&alive(b)))a.hp=0;
  if(a.spines61&&!state.enemies.some(b=>b.id===a.spines61&&alive(b)))delete a.spines61
 }
 for(const q of state.enemies)if(q.owner57&&alive(q)&&!state.enemies.some(e=>e.id===q.owner57&&alive(e))){
  q.hp=0;log(q.name+' desaparece al caer su zahorí.')
 }
}
function spent57(e){
 if(!e.master57||!['barbaro','encantador'].includes(e.enemyClass))return false;
 if(e.fv<=0)e.spent57=true;
 return !!e.spent57
}
function aura57(){
 return state.enemies.reduce((n,e)=>n+(alive(e)&&e.master57&&e.enemyClass==='barbaro'&&!spent57(e)?Math.ceil(e.level/3):0),0)
}
function attack57(e,magic=false){return e.dmg+bonus61(e)+bonus62(e)+(e.stats58&&!magic?Math.floor((e.dex53||0)/2):0)+(e.weapon57||0)+aura57()}
function stars57(e){
 const hits=new Map();
 for(let i=0;i<e.level;i++){
  const candidates=state.party.filter(p=>alive(p)&&!p.burrow&&!immune31(p)&&!hidden29(e,p));
  if(!candidates.length)break;
  const p=pick52(candidates);
  if(!hits.has(p)&&p.armorDur>0&&!guard44(p)){
   if(--p.armorDur===0){p.armor=0;p.armorBroken=true;log(p.name+' · armadura rota.')}
  }
  hits.set(p,(hits.get(p)||0)+1);
  p.hp--;earnIra(p);if(p.baFrenzy&&combatRank(p,'baFrenzyTal'))earnIra(p);
  secondWind(p);evPreserve(p);earthLastStand(p);
  if(!alive(p))enforceHerbalLinks()
 }
 for(const [p,n] of hits)log(e.name+' · Lluvia de estrellas: '+n+' misil(es) de 1 PS contra '+p.name+'.')
}
function enchant57(e){
 const tier=Math.floor((e.level-1)/3),power=2+tier,armor=1+Math.floor(tier/2),dur=1+Math.ceil(tier/2);
 const allies=state.enemies.filter(t=>alive(t)&&t.stats52);
 const slots=allies.flatMap(t=>[...(!t.weapon57?[[t,'weapon']]:[]),...(!t.coat57?[[t,'armor']]:[])]);
 if(slots.length){
  const [t,slot]=pick52(slots);
  if(slot==='weapon'){
   t.weapon57=power;log(e.name+' encanta el arma de '+t.name+' (+'+power+' daño).')
  }else{
   t.coat57=armor;t.armor+=armor;t.armorDur+=dur;
   t.armorCap57=t.armor;t.durCap57=(t.durCap57||0)+dur;t.armorBroken=false;
   log(e.name+' encanta la armadura de '+t.name+' (+'+armor+' protección, +'+dur+' durabilidad).')
  }
 }else{
  const t=allies.filter(a=>a.armorDur<a.durCap57).sort((a,b)=>a.armorDur-b.armorDur)[0];
  if(!t)return;
  const amount=Math.min(dur,t.durCap57-t.armorDur);
  t.armorDur+=amount;t.armor=t.armorCap57;t.armorBroken=false;
  log(e.name+' repara '+amount+' de durabilidad a '+t.name+'.')
 }
}
function start57(e){start61(e);start62(e);
 if(!e.master57||spent57(e))return;
 if(e.enemyClass==='arcanista')stars57(e);
 if(e.enemyClass==='encantador')enchant57(e);
 if(e.enemyClass==='aruspice'){
  const t=state.enemies.filter(a=>alive(a)&&a.hp<a.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
  if(t){const healed=restore(t,e.level);log(e.name+' · Regeneración: '+t.name+' recupera '+healed+' PS.')}
 }
}
function info57(e){if(e.kind63)return '<br>Invocación de '+esc(owner63(e)?.name||'Zahorí');if(e.stationary62)return '<br>Munición '+(e.device62?.ammo||0);
 if(e.pet57)return '<br>Familiar de '+esc(state.enemies.find(a=>a.id===e.owner57)?.name||'Zahorí');
 const text=[];if(e.rad61||e.plant61)text.push(describe61(e));
 if(e.master57){
  const detail={aruspice:e.level+' PS',arcanista:e.level+' × 1 PS',barbaro:'+'+Math.ceil(e.level/3)+' daño al equipo',evocador:'−'+e.resist57+' daño recibido · +'+Math.floor(e.level/2)+' durabilidad',conjurador:e.school57,encantador:'1 pieza por turno'};
  text.push(labels57[e.enemyClass]+' · '+(e.spent57?'Aura agotada':detail[e.enemyClass]))
 }
 if(e.weapon57)text.push('Arma encantada +'+e.weapon57);
 if(e.coat57)text.push('Armadura encantada +'+e.coat57);
 if(aura57())text.push('Aura de guerra +'+aura57());
 return text.length?'<br>'+esc(text.join(' · ')):''
}
// Clasificación por técnica, incluso si hay un solo objetivo válido.
const areas58=new Set('tempest stars overload corona bloodcorrupt vortex airblast windcut tidal quake demonsacrifice evwave evrain evBurst evpath acSing acHole acHyper acCollision surf dig emerge bladeStorm stampede baFury shout maneuver enGrenade enProximity enMissile'.split(' '));
function relicGeneralBonus(p,maxHp=getStats(p).hp){return equippedRelicDefs(p).reduce((n,r)=>n+(r.lowHealthGeneral&&p.hp<maxHp*.25?r.lowHealthGeneral:0),0)}
function general58(p){return Math.floor(effectiveAttr(p,6)/3)+relicGeneralBonus(p)}
function area58(p){return general58(p)+Math.floor(effectiveAttr(p,3)/3)}
function isArea58(p,k){return areas58.has(k)||(k==='stormCombined'&&specs(p).includes('air'))||(k==='acExtract'&&!!acR(p,'acMass'))}
function skill58(p,k){return isArea58(p,k)?area58(p):general58(p)+Math.floor(effectiveAttr(p,3)/2)}
let starTarget58=null;
function star58(p,t){
 if(!alive(t))return 0;
 const prev=starTarget58;starTarget58=t;
 try{return battleHit(p,t,1)}finally{starTarget58=prev}
}
function round58(p,k){return k==='throwConj'?(p.conjured?.conjknives?.[0]||2):THROW_ITEMS[THROW_SKILLS[k]].bonus}
let turretActive58=false;
function turret58(p,e,n){
 turretActive58=true;
 try{return battleHit(p,e,n)}finally{turretActive58=false}
}
function migrate58(x){
 for(const e of x.enemies||[]){
  if(!e.initiative53||e.stats58)continue;
  const v=e.versatility53||0,d=e.dex53||0,a=e.agility||0;
  e.saves=Math.max(0,Math.floor(d/10)-Math.max(0,Math.floor(a/10)-(e.saves||0)));
  if(!e.gear)continue;
  const diff=Math.floor(v/3)-Math.floor(v/2);
  e.hp=Math.min(e.hp,e.max+=diff);e.dmg+=diff-Math.floor(d/3);
  e.mobility50+=Math.floor(v/4);
  e.maxFV+=Math.floor((e.cunning||0)/5);
  e.regen53=(e.regen53||0)+Math.floor((e.spirit53||0)/3);
  if(e.durCap57!=null&&ARM[e.gear.armor]?.dur)e.durCap57+=Math.floor(a/5);
  e.stats58=true
 }
 for(const t of [...(x.fam||[]),...x.party.map(p=>p.enShoulder)])for(const shot of t?.rounds32||[]){
  const k=Object.keys(THROW_SKILLS).find(k=>wildAmmoName(k)===shot.name);
  if(k&&k!=='throwConj')shot.power=round58({},k)
 }
}
const rules58=rules;
rules=function(){
 rules58();
 document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<h2>Atributos · 0.60.3</h2>'+ATTR.map((a,i)=>'<p><strong>'+a+'</strong> · '+ADESC[i]+'</p>').join('')+'<p>Se cuentan bloques completos. La zona, el cono, la línea y el rebote usan el daño de área incluso contra un único enemigo. Las torretas dependen solo de la munición y el nivel. Cada estrella quita exactamente 1 PS.</p>')
};
// La ficha de aprendizaje y los botones de combate comparten la misma clasificación.
const scaling58=new Set('gold viridian laser strike bomb rage echo echoWave blood deform drain lash wounds vine bindVines tearFlesh scratch spiral expiation penance immolate waterlash stonehit fireball combustion arrival geyser hydraulic eartharmor crush stomp poisonblade corrosive neurotoxin protoray purge inhibition curse chaosblast corruption arachbomb evcrystal evlance evchill evmist evshock evimpact evguard evrupture evtear acDis acVoid acDrain acVolley acExtract acEmbed acPush acGravity acSwap acCollapse acHug acTouch acOmni imitate echoCast charge pummel headhunter baShock separate knockdown lowKick focusShot heavyShot baExecute sniper disarm pulse enIntense enCharged enHarpoon enContact'.split(' '));
function describe58(p,k,text){
 if(!text||(!scaling58.has(k)&&!areas58.has(k)))return text;
 const area=isArea58(p,k);
 return text.replace(/\+ (?:arma y )?Astucia\b/g,m=>m.replace('Astucia','bono de Astucia'))+' · '+(area?'Área':'Individual')+' · Astucia +'+Math.floor(effectiveAttr(p,3)/(area?3:2))+' · Versatilidad +'+general58(p)
}
const def58=skillDef,desc58=skillDescription;
skillDescription=function(p,k,...args){return describe58(p,k,desc58(p,k,...args))};
skillDef=function(p,k,...args){
 const d=def58(p,k,...args);if(!d||d[4]?.includes(' · Versatilidad +'))return d;
 const r=d.slice();r[4]=describe58(p,k,r[4]);return r
};
// Una sola reserva. La marca de Berserker identifica qué golpes conservan sus efectos.
function grantPhysical(p,n=1){
 if(n>0)p.physical59=(p.physical59||0)+n
}
function physicalFor(p,k){
 if(!p?.physical59||p.evFrozenTurn)return 0;
 return k==='collectStones'||normalThrow(k)||(k==='hit'&&contactBasic(p))?p.physical59:0
}
function spendPhysical(p,k){
 if(!physicalFor(p,k))return false;
 --p.physical59;
 if(p.berserk59&&(k==='hit'||p.berserk59>p.physical59)){
  --p.berserk59;
  if(k==='hit'){
   p.baExtra26=Math.max(0,rank(p,'berserk')-1);
   if(combatRank(p,'baFrenzyTal')===2)earnIra(p)
  }
 }
 return true
}
function clearPhysical(p){p.physical59=0;delete p.berserk59}
function evLabel(p){
 let text=' · Físicas '+(p.physical59||0);
 if(evBonus(p,'move'))text+=' · Mover +1';
 if(hasTalent(p,'baPower3'))text+=' · Potencia física '+(p.talTurn?.powerCount||0)+'/3';
 if(freeEchoRest(p))text+=' · Descanso gratis';
 if(p.ecoSelfActive)text+=' · Alter ego';
 return text
}
const import59=validImport,load59=initState;
validImport=function(x){
 return import59(x)&&x.party.every(p=>[p.physical59,p.berserk59,p.drive46].every(n=>n===undefined||Number.isSafeInteger(n)&&n>=0)&&(p.berserk59||0)<=(p.physical59||0))
};
initState=function(x){
 const game=load59(x);if(!game||game.physicalVersion59)return game;
 for(const p of game.party){
  clearPhysical(p);
  const t=p.talTurn||{};
  if(game.phase==='battle'&&game.order?.[game.active]===p.id&&alive(p)){
   grantPhysical(p,(p.bots32||0)+(p.baThrows||0)+(p.baMelee||0)+Number(!!p.baThrow)+Number(!!t.powerReady)+Number(!!t.echoAttack)+Math.max(0,evStrikeRank(p)-(t.strikeUsed||0)));
   if(p.baMelee)p.berserk59=p.baMelee;
   if(p.drive46>=3)convert46(p,0)
  }
  delete p.bots32;delete p.baThrows;delete p.baMelee;delete p.baThrow;
  delete t.powerReady;delete t.echoAttack;delete t.strikeUsed
 }
 game.physicalVersion59=true;return game
};
const manual59=rules;
rules=function(){
 manual59();
 document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<h2>Acciones físicas</h2><p>Se gastan antes que las normales para golpear cuerpo a cuerpo, lanzar una arrojadiza normal o recoger piedras. Recoger no cuenta como ataque. Las sobrantes se pierden al terminar el turno. Las armas a distancia, las habilidades, el descanso y el movimiento quedan fuera de esta reserva.</p><p>Sobremarcha convierte cada 3 cargas en una acción física y conserva las cargas sobrantes. Ganas 1 carga por cada 3 de Maestría al empezar el turno. Encantar no genera cargas.</p>')
};
// Radiancia enemiga. La selección se guarda junto al combatiente.
const pools61={
 centinela:['bear','thorns','bindVines','rejuvenate','vine'],
 devastador:['bloodPrice','lash','tearFlesh','bindVines','vine'],
 duelista:['tiger','scratch','deer','tearFlesh','lash'],
 hostigador:['wounds','agony','calm','rejuvenate','deer'],
 zahori:['spiral','expiation','penance','wounds','fury'],
 auxiliar:['heal','rejuvenate','seed','herbal','thorns']
};
const ultimate61={centinela:'wolf',devastador:'bloodcorrupt',duelista:'wolf',hostigador:'bloodcorrupt',zahori:'corona',auxiliar:'corona'};
const name61=k=>({deer:'Forma de ciervo',knives61:'Cuchillos de sacrificio'}[k]||S[k]?.[0]||k);
function learn61(e){
 if(!e.master57||e.enemyClass!=='aruspice'||e.rad61||!pools61[e.archetype])return;
 const pool=pools61[e.archetype].slice(),skills=[];
 while(pool.length&&skills.length<Math.ceil(e.level/3)){
  const k=pick52(pool.filter(k=>k!=='scratch'||skills.includes('tiger')));
  skills.push(k);pool.splice(pool.indexOf(k),1)
 }
 if(e.archetype==='hostigador')skills.push('knives61');

 e.rad61={skills,spent:[],used:[]}
}
function describe61(e){
 const r=e.rad61;
 if(e.plant61)return 'Herbal · cura 1 PS a un aliado cercano';
 if(!r)return '';
 return r.skills.map(k=>name61(k)+(r.spent.includes(k)?' (usada)':'')).concat(e.archetype==='devastador'?['Carne viva']:[],r.form?[name61(r.form)]:[]).join(' · ')
}
function recover61(t,n){
 if(!alive(t)||t.hp>=t.max)return;
 const v=restore(t,n);if(v)log(t.name+' recupera '+v+' PS.')
}
function wounded61(e,range){
 return state.enemies.filter(a=>alive(a)&&!a.plant61&&a.hp<a.max&&distance(a,e)<=range).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
}
function start61(e){
 if(e.renew61){recover61(e,1);e.renew61--}
 const r=e.rad61;if(!r)return;
 r.used=[];delete r.guard;delete r.form;delete r.price;
 for(const a of state.enemies)if(a.spines61===e.id)delete a.spines61;
 for(const a of state.enemies)if(a.plant61===e.id&&alive(a))recover61(wounded61(a,2),1)
}
function flesh61(e){return e.rad61&&e.archetype==='devastador'&&e.hp*2<=e.max?e.level:0}
function bonus61(e){
 const r=e.rad61;if(!r)return 0;
 return flesh61(e)+(r.price||0)+(r.form==='wolf'?4:r.form==='tiger'?2:0)
}
function impact61(e,t,k,base,area=false){
 if(!alive(e)||!alive(t)||immune31(t))return;
 let guard=0;
 if(!area){
  [t,guard]=interceptAttack(territoryIntercept(t));
  if(t.baReady){preparedCounter(t,e);return}
 }
 const n=Math.max(0,base+Math.floor((e.cunning||0)/(area?3:2))+(e.spell53||0)+(e.weapon57||0)+aura57()+flesh61(e)+Math.floor((e.versatility53||0)/3)-guard-(e.corrupt||0)-calmValue(e)-enemyAirWeak(e)-(e.evChill?.damage||0)-fearCut(e));
 evAttackShieldOwner=t.evShield?.owner;
 let v;
 try{v=normEnemyDamage(e,t,n,true);earthRetaliate(t,v);wildSpinesAttack(e,t,v);evOffense(e,t)}finally{evAttackShieldOwner=null}
 log(name61(k)+' · '+t.name+' pierde '+v+' PS.');
 if(!alive(t)||t.dodged||immune31(t))return;
 if(k==='bloodcorrupt')t.pain61=(t.pain61||0)+3;
 if(k==='bindVines'&&!evAnchor(t))t.root=Math.max(t.root||0,state.timeline51?.findIndex(a=>a.id===t.id)>state.timeline51?.findIndex(a=>a.id===e.id)?1:2);
 if(k==='tearFlesh')t.bleed61=2;
 if(k==='scratch'||k==='lash'||k==='knives61')t.pain61=(t.pain61||0)+(k==='scratch'?2:1);
 if(v&&distance(e,t)===1&&t.thorns)damage(e,Object.values(t.thorns).reduce((a,b)=>a+b,0))
}
function herbalCell61(e){
 for(let x=e.x-1;x<=e.x+1;x++)for(let y=e.y-1;y<=e.y+1;y++)if(x>=0&&y>=0&&x<10&&y<10&&free(x,y))return {x,y}
}
function cast61(e,k,t){
 const r=e.rad61,once=['fury'].includes(k);
 if(k==='expiation'&&r.expiated?.includes(t.id))return false;
 if(isUlt(k)||!r.skills.includes(k)||r.used.includes(k)||r.spent.includes(k)||e.sealed||normMax(e,'normNull'))return false;
 const cost=(S[k]?.[3]??1)+normMax(e,'normInterf');
 if(e.fv<cost)return false;
 const cell=k==='herbal'&&herbalCell61(e);
 if(k==='herbal'&&(!cell||state.enemies.some(a=>a.plant61===e.id&&alive(a))))return false;
 if(k==='bloodPrice'&&e.hp<=3||k==='knives61'&&(e.hp<=1||e.disarmed26))return false;
 if(k==='expiation')(r.expiated??=[]).push(t.id);
 e.fv-=cost;r.used.push(k);if(once)r.spent.push(k);
 log(e.name+' · '+name61(k)+' (−'+cost+' FV).');normTrigger(e,0);if(!alive(e))return true;
 const reach=enemyMove(e)+3;
 if(k==='penance'&&state.enemies.includes(t)){recover61(t,4);return true}
 switch(k){
 case 'bear':case 'tiger':r.form=k;break;
 case 'bloodPrice':e.hp-=3;r.price=2;break;
 case 'knives61':e.hp--;impact61(e,t,k,e.dmg-Math.floor((e.versatility53||0)/3)+1);break;
 case 'heal':recover61(t,3);break;
 case 'rejuvenate':recover61(t,2);t.renew61=2;break;
 case 'seed':t.seed61=3;break;
 case 'herbal':state.enemies.push({...cell,id:'eHerbal'+state.enemies.length,plant61:e.id,name:'Herbal',hp:3,max:3,armor:0,armorDur:0,stationary:true,range:1,agility:0,dmg:0,stun:0});break;
 case 'thorns':t.spines61=e.id;break;
 case 'calm':t.calm61=true;break;
 case 'agony':t.pain61=(t.pain61||0)+3;break;
 case 'fury':t.fury61=true;break;
 case 'vine':pullVines(e,t);if(alive(e))impact61(e,t,k,2);break;
 case 'wounds':{
  const loss=Math.min(t.hp-1,Math.max(1,Math.floor((getStats(t).hp-t.hp)/2))+(t.pain61||0)+Math.floor(e.cunning/2)+Math.floor(e.versatility53/3)+(e.spell53||0)+aura57());
  t.hp-=loss;log(t.name+' sufre '+loss+' de daño no letal.');break
 }
 default:{
  const melee=['scratch','lash','bindVines','tearFlesh'].includes(k);
  let base={scratch:2,lash:1,bindVines:2,tearFlesh:2,spiral:2,penance:4,expiation:5}[k];
  if(melee)base+=e.dmg-Math.floor(e.versatility53/3)+(r.price||0)+(r.form==='wolf'?4:r.form==='tiger'?2:0);
  if(k==='lash')base+=t.pain61||0;
  impact61(e,t,k,base);
  if(k==='spiral')recover61(wounded61(e,reach),1)
 }
 }
 return true
}
function radiance61(e,t,setup=false){
 const r=e.rad61,d=distance(e,t),range=enemyMove(e)+1,role=e.archetype;
 if(!alive(e)||!alive(t)||t.id.startsWith('e')||e.sealed||normMax(e,'normNull'))return false;
 const use=(k,a=t)=>cast61(e,k,a);
 if(setup){
  if(d<=range+1&&e.hp>3)use('bloodPrice',e);

  if(alive(e)&&!r.form&&d<=range+3)use('tiger',e);
  return false
 }
 const hurt=wounded61(e,range+2),front=state.enemies.filter(a=>alive(a)&&!a.plant61&&distance(a,e)<=range).sort((a,b)=>distance(a,t)-distance(b,t))[0]||e;
 if(!challenged(e)){



  if(hurt&&hurt.hp*3<hurt.max&&use('penance',hurt))return true;
  if(role==='auxiliar'){
   if(hurt&&use('heal',hurt))return true;
   if(hurt&&!hurt.renew61&&use('rejuvenate',hurt))return true;
   if(use('herbal',e))return true;
   if(!front.seed61&&use('seed',front))return true;
   if(!front.spines61&&use('thorns',front))return true;

  }
  if(e.hp<e.max&&!e.renew61&&use('rejuvenate',e))return true;
  if(role==='centinela'&&((front!==e&&distance(front,e)<=1)||e.hp*2<=e.max)&&d<=2&&!r.form&&use('bear',e))return true;
  if(d<=2&&!e.spines61&&use('thorns',e))return true
 }
 if(immune31(t))return false;
 if(d>1&&d<=range&&use('vine'))return true;
 if(d===1){
  if(!t.root&&use('bindVines'))return true;
  if(!t.bleed61&&use('tearFlesh'))return true;
  if(['tiger','wolf'].includes(r.form)&&use('scratch'))return true;
  if(use('lash'))return true
 }
 if(d<=range&&t.cls){
  if(!t.fury61&&state.party.some(a=>a!==t&&alive(a))&&use('fury'))return true;
  if(role==='hostigador'&&d<=2&&!t.calm61&&use('calm'))return true;
  if(t.hp>1&&t.hp<getStats(t).hp&&(t.pain61||0)>0&&use('wounds'))return true;
  if(use('agony'))return true;
  if(d<=enemyRange(e)&&use('knives61'))return true;
  if(use('expiation')||use('penance')||use('spiral'))return true;
  if(t.hp>1&&t.hp<getStats(t).hp&&use('wounds'))return true
 }
 return false
}
function move61(e,t){
 if(e.root||evImmobile(e)||anchored38(e)||!alive(e)||!alive(t))return;
 const cells=reachable(e,enemyMove(e)),d=distance(e,t),range=enemyRange(e);
 let q;
 if(e.archetype==='hostigador'&&d<range&&!challenged(e))
  q=cells.filter(c=>distance(c,t)<=range&&distance(c,t)>d).sort((a,b)=>distance(b,t)-distance(a,t))[0];
 if(d>range)q=cells.filter(c=>distance(c,t)<d).sort((a,b)=>distance(a,t)-distance(b,t))[0];
 if(q){if(e.acGravity)e.acGravity.travel=q.d;enemyTravel(e,q)}
}
function priority61(e,t){
 return (e.rad61||e.ai62)&&e.archetype==='duelista'&&t.cls?t.hp/getStats(t).hp:0
}
function bleed61(p,steps){
 if(p.bleed61&&alive(p)&&steps>0)log(p.name+' · Desgarro causa '+damage(p,steps)+' de daño.')
}
const dmg61=damage;
damage=function(t,n,...args){
 const hero=source40||action24?.p,k=action24?.k;
 const direct=hero&&hero===action24?.p&&t.id.startsWith('e')&&n>0&&!turretActive58&&!starTarget58&&(k==='hit'||normalThrow(k)||action24.skill);
 if(direct&&hero.calm61)n=Math.max(0,n-1);
 if(direct&&(k==='hit'||normalThrow(k))){
  if(hero.fury61){
   delete hero.fury61;
   const a=state.party.filter(a=>alive(a)&&a!==hero&&!a.burrow).sort((a,b)=>distance(hero,a)-distance(hero,b))[0];
   if(a){log('Furia desvía el ataque de '+hero.name+' hacia '+a.name+'.');dmg61(a,n,...args);return 0}
  }
  const bear=state.enemies.find(a=>alive(a)&&a!==t&&['bear','wolf'].includes(a.rad61?.form)&&distance(a,t)<=1&&distance(hero,a)<=distance(hero,t)&&!a.rad61.guard);
  if(bear){bear.rad61.guard=true;log(bear.name+' protege a '+t.name+'.');damage61Guard(bear,n,args);return 0}
 }
 return t.id?.startsWith('e')&&state?.enemies?protect62(t,n,args,direct?hero:null):damage61Guard(t,n,args,null)
};
function damage61Guard(t,n,args,hero){
 if(!starTarget58&&n>0&&['bear','wolf'].includes(t.rad61?.form))n=Math.max(0,n-(t.rad61.form==='wolf'?4:2));
 const v=dmg61(t,n,...args);
 if(v>0&&alive(t)&&t.seed61){const heal=t.seed61;delete t.seed61;recover61(t,heal)}
 if(v>0&&hero&&alive(hero)&&t.spines61&&distance(hero,t)===1)log('Espinas devuelve '+dmg61(hero,1)+' de daño a '+hero.name+'.');
 return v
}
const load61=initState;
initState=function(x){
 const game=load61(x);
 if(game?.phase==='battle')for(const e of game.enemies){learn61(e);learn62(e)}
 return game
};
const manual61=rules;
rules=function(){
 manual61();document.querySelector('.rules h1')?.insertAdjacentHTML('afterend','<h2>Teurgos enemigos</h2><p>Abre Identificar enemigos para consultar su repertorio. Aprenden una técnica en los niveles 1, 4, 7, 10 y 13. Los enemigos nunca utilizan definitivas. Los zahoríes empiezan con una técnica de su escuela y un familiar. Su talento se activa desde el nivel 5. Hechiceroes, arcanistas, encantadores y bárbaros siguen los mismos umbrales y obtienen su talento desde el nivel 5. La curación inicial es gratuita. Los hechizos consumen FV. El oso protege a un aliado adyacente una vez por turno. Furia desvía el siguiente golpe o lanzamiento normal hacia un compañero. Desgarro castiga el movimiento durante dos turnos.</p>')
};
// Paquetes enemigos en el orden de types50. Los identificadores remiten al catálogo de jugador.
const decks62={
 evocador:[
 ['Refuerzo de escudos','evshield evguard evHaven evwall evDivine'],
 ['Resonancia mejorada','evimpact evshock evchill evtear evguard'],
 ['Aparición','evpath evchill evimpact evprison evshock'],
 ['Proyectiles de cristal','evcrystal evGrowth evlance evpath evwall'],
 ['Potenciación espiritual','evmist evWither evmortify evrupture evprison'],
 ['Osamenta','evshield evAegis evHaven evraise evSleep']],
 arcanista:[
 ['Bloqueo temporal','acPull acGravity acSlow acSwap acDrain'],
 ['Segar','acVoid acTouch acVamp acPull acCollision'],
 ['Segar','acTeleport acHaste acVoid acVamp acSwap'],
 ['Firmamento','acPush acTeleport acSlow acEmbed acHaste'],
 ['Forzar el destino','acVolley acCollapse acDis acZone acSing'],
 ['Firmamento','acHaste acSwap acSlow acSheep acPush']],
 encantador:[
 ['Revestimiento','enHarpoon enRepair enHeavy enLife enContact'],
 ['Acero encantado','enSuper enImprove enBlunt enHarpoon enDismantle'],
 ['Combustión','enSkate enEdge enCrit enImprove enSuper'],
 ['Granadas de plasma','turret enShoulder enGrenade enProximity enFlare'],
 ['Disparo rápido','pulse enIntense enCharged enMissile enFocus'],
 ['Artífice','enRepair enShoulder enAdapt enWill enLight']],
 barbaro:[
 ['Guardaespaldas','baProvoke intervene prepare guardAura disarm'],
 ['Hendidura','charge pummel knockdown baExecute berserk'],
 ['Ímpetu','charge adrenaline lowKick berserk pummel'],
 ['Acrobacia','headhunter maneuver separate focusShot heavyShot'],
 ['Ira','baShock shout baFury cry baProvoke'],
 ['Orquesta','baHymn cry guardAura intervene roar']]
};
const caps62=[2,2,1,1,2,2,3,1,1,2,3,2,2,2,3,3,3,3,2,1,2,2,3,2];
function learn62(e){if(e.master57&&e.enemyClass==='conjurador'&&schools63[e.archetype])return learn63(e);
 if(e.rad61){
  for(const field of ['skills','spent','used'])e.rad61[field]=e.rad61[field].filter(k=>!isUlt(k));
  if(e.rad61.form==='wolf')delete e.rad61.form;
  delete e.rad61.wolfTurns
 }
 const list=decks62[e.enemyClass],i=Object.keys(types50).indexOf(e.archetype);
 if(!e.master57||!list?.[i])return;
 const [talent,ids]=list[i],pool=ids.split(' ').filter(k=>S[k]&&!isUlt(k));
 if(e.ai62){e.ai62.skills=e.ai62.skills.filter(k=>pool.includes(k));return}
 const skills=[],cap=caps62[Object.keys(decks62).indexOf(e.enemyClass)*6+i];
 if(pool.includes('pulse'))skills.push(pool.shift());
 while(pool.length&&skills.length<Math.ceil(e.level/3)){
  const k=pick52(pool);skills.push(k);pool.splice(pool.indexOf(k),1)
 }
 const rank=Math.min(cap,Math.floor(e.level/5));
 e.ai62={skills,talent,rank,used:[],spent:[],rage:0,turn:0};
 if(rank&&talent==='Firmamento'){e.maxFV+=rank;e.fv+=rank}
 if(rank&&talent==='Aparición')e.ghost62=true
}
const trait62=(e,name)=>e?.ai62?.talent===name?e.ai62.rank:0;
const foes62=()=>state.enemies.filter(a=>alive(a)&&!a.plant61&&!a.stationary62);
const party62=e=>[...state.party,...state.fam].filter(p=>alive(p)&&!p.burrow&&!hidden29(e,p)&&!immune31(p));
const near62=(a,b,n)=>distance(a,b)<=n;
function info62(e){
 const r=e.ai62;
 if(!r)return '';
 return '<br>'+esc(r.skills.map(k=>S[k][0]+(r.spent.includes(k)?' (usada)':'')).join(' · ')+(r.rank?' · '+r.talent+' '+r.rank:'')+(e.shield62?' · Escudo '+e.shield62:'')+(e.ghost62?' · Espectral':'')+(e.safe62?' · Inmune':'')+(e.sleep62?' · Hibernando':''))
}
function bonus62(e){
 return (e.improve62||0)+(e.war62||0)+(e.adapt62||0)
}
function hit62(e,t,n,area=false,melee=false){
 if(!alive(e)||!alive(t)||immune31(t))return 0;
 let block=0;
 if(!area){
  [t,block]=interceptAttack(territoryIntercept(t));
  if(t.baReady){preparedCounter(t,e);return 0}
 }
 const weapon=melee?e.dmg+(e.improve62||0):Math.floor((e.versatility53||0)/3);
 const value=n+weapon+Math.floor(e.cunning/(area?3:2))+(e.spell53||0)+(e.weapon57||0)+aura57()+(e.focus62||0)+(e.song62||0)+(e.adapt62||0)
 +Math.floor((e.improve62||0)*trait62(e,'Acero encantado')/2)+(trait62(e,'Forzar el destino')?Math.floor(e.luck/(5-e.ai62.rank)):0)
 -block-(e.corrupt||0)-calmValue(e)-enemyAirWeak(e)-(e.evChill?.damage||0)-fearCut(e);
 const old=evAttackShieldOwner;evAttackShieldOwner=t.evShield?.owner;
 try{
  const v=normEnemyDamage(e,t,Math.max(0,value),true);
  earthRetaliate(t,v);wildSpinesAttack(e,t,v);evOffense(e,t);
  if(melee&&v&&t.thorns)damage(e,Object.values(t.thorns).reduce((a,b)=>a+b,0));
  log(e.name+' inflige '+v+' a '+t.name+'.');return v
 }finally{evAttackShieldOwner=old}
}
function crystal62(t){
 if(!alive(t)||immune31(t))return;
 t.crystal62=(t.crystal62||0)+1;
 if(t.crystal62>=3){t.crystal62-=3;log('Detonación de cristales · '+damage(t,9)+' de daño.')}
}
function after62(e,t,v){
 if(v&&alive(t)){
 if(e.coated63||e.pet57==='hostigador')venom63(t,owner63(e)||e);
 if(e.pet57==='zahori')burn63(t)
 }
 delete e.war62;if(!v||!alive(e)||!alive(t))return;
 const r=e.ai62;if(!r)return;

 if(distance(e,t)===1){

  if(trait62(e,'Segar'))recover61(e,1);
  if(e.edge62&&!r.edge){t.bleed61=2;r.edge=true}
  if((e.blunt62&&!r.blunt)||(trait62(e,'Hendidura')&&!r.cleave)){
   wear62(t);r.cleave=r.blunt=true
  }
  if(trait62(e,'Bloqueo temporal')&&r.skills.includes('acSlow')){
   r.hits??={};const count=r.hits[t.id]=(r.hits[t.id]||0)+1;
   if(count%3===0||(r.rank===3&&!r.blocked)){
    if(r.rank>=2&&!r.blocked){t.stunned62=1;r.blocked=true}else t.debt62=1
   }
  }
 }
 if(e.archetype==='hostigador'){
  if(r.skills.includes('acEmbed'))t.embedded62=(t.embedded62||0)+1;
  if(trait62(e,'Proyectiles de cristal')&&!r.shard){crystal62(t);r.shard=true}
 }
}
function hazard62(e,h){
 const center=state.party.find(a=>a.id===h.follow&&alive(a))||h;
 for(const p of party62(e))if(near62(center,p,h.radius))hit62(e,p,h.power,true)
}
function device62(a){
 const d=a.device62;if(!d||!alive(a))return;
 const target=party62(a).filter(p=>near62(p,a,4)).sort((x,y)=>distance(x,a)-distance(y,a))[0];
 if(target&&d.ammo>0){d.ammo--;log('Torreta · '+damage(target,d.power)+' de daño.')}
 if(!d.ammo){delete a.device62;if(a.stationary62)a.hp=0}
}
function start62(e){start63(e);
 if(e.repair62&&e.armorDur<e.repair62.cap){e.armorDur++;e.armor=Math.max(e.armor,e.repair62.armor)}
 if(e.light62)e.speed62=1;
 const r=e.ai62;if(!r)return;
 r.turn++;r.used=[];r.shard=r.edge=r.blunt=false;
 for(const k of ['safe62','protect62','ready62','haven62','aura62','ghost62'])if(k!=='ghost62'||r.turn>1)delete e[k];
 if(e.vamp62)e.vamp62--;
 if(trait62(e,'Ira')>=3)r.rage++;
 for(const p of state.party){
  if(p.growth62?.id===e.id&&p.growth62.left>0){p.growth62.left--;crystal62(p)}
 }
 if(r.grenade){hazard62(e,r.grenade);delete r.grenade}
 if(e.station62)device62(state.enemies.find(a=>a.id===e.station62)||{});
}
function mine62(p){
 for(const e of foes62()){
  const m=e.ai62?.mine;
  if(m&&alive(p)&&near62(m,p,m.trigger)){delete e.ai62.mine;hazard62(e,m)}
 }
}
function step62(a,b,away,n){
 if(a.root||evAnchor(a)||a.lock62||a.burrow)return;
 for(let i=0;i<n;i++){
  const q=reachable(a,1).filter(c=>away?distance(c,b)>distance(a,b):distance(c,b)<distance(a,b))[0];
  if(!q)break;
  a.x=q.x;a.y=q.y;bleed61(a,1);mine62(a);if(!alive(a))break
 }
}
function dash62(e,t,away=false,extra=0,blink=false){
 if(e.root||evImmobile(e)||anchored38(e)||!alive(e))return false;
 const limit=enemyMove(e)+extra,options=[];
 if(blink){
  for(let x=0;x<10;x++)for(let y=0;y<10;y++)if(free(x,y)&&near62(e,{x,y},limit))options.push({x,y})
 }else options.push(...reachable(e,limit));
 const q=options.filter(c=>away?distance(c,t)>distance(e,t)&&near62(c,t,enemyRange(e)):distance(c,t)<distance(e,t)).sort((a,b)=>(away?-1:1)*(distance(a,t)-distance(b,t)))[0];
 if(q)enemyTravel(e,q);return !!q
}
const once62=new Set('evDivine evAegis evSleep evGrowth evWither acZone acSheep acVamp acSing enHeavy baProvoke baHymn guardAura adrenaline berserk knockdown lowKick separate baFury disarm'.split(' '));
const close62=new Set('evguard evchill evshock evimpact evtear acVoid acTouch enHarpoon enHeavy disarm knockdown lowKick pummel baExecute separate'.split(' '));
function cast62(e,t,k,b){
 const r=e.ai62,d=distance(e,t),rank=r.rank;
 if(!r.skills.includes(k)||isUlt(k)||r.used.includes(k)||!alive(t)||!alive(e)||spent57(e)||e.sealed||normMax(e,'normNull'))return false;
 const powered=k==='baFury'&&r.spent.includes(k)&&r.rage>=5;
 if(r.spent.includes(k)&&!powered)return false;
 const cost=S[k][3]+normMax(e,'normInterf');
 let actions=['adrenaline','enSkate','enMissile','acVamp'].includes(k)?0:['heavyShot','focusShot'].includes(k)?3:k==='enCharged'?2:1;
 const gratis=trait62(e,'Artífice')&&['enAdapt','enWill','enLight'].includes(k)&&(r.free||0)<rank;
 if(gratis)actions=0;
 if(e.fv<cost||actions>b.left||close62.has(k)&&d!==1)return false;
 const range=enemyMove(e)+2+trait62(e,'Firmamento')+(t.flare62?2:0),all=foes62().filter(a=>near62(a,e,range));
 const front=all.slice().sort((x,y)=>distance(x,t)-distance(y,t))[0]||e;
 const hurt=wounded61(e,range),weak=all.slice().sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]||e;
 const cell=herbalCell61(e),corpse=state.enemies.find(a=>!alive(a)&&a.stats52&&!a.raised62&&freeCell(a));
 function freeCell(a){return near62(a,e,range)&&free(a.x,a.y)}
 const ally=all.find(a=>a!==e&&a.hp*2<a.max&&distance(a,t)<d);
 const swap=ally||all.find(a=>a!==e&&distance(a,t)<d&&a.archetype!=='centinela');
 const field={enRepair:'repair62',enShoulder:'device62',enLife:'life62',enWill:'will62',enLight:'light62',enAdapt:'adapt62',acHaste:'haste62',evshield:'shield62'}[k];
 const a=field&&[front,...all].find(u=>!u[field]&&(!['enWill','enShoulder','enRepair','enLight','enAdapt','enLife'].includes(k)||u.stats52));
 const move=!e.root&&!evImmobile(e)&&!anchored38(e);
 const wall=reachable(e,1).find(c=>distance(c,t)<d);
 if(field&&!a)return false;
 if(k==='acSwap'&&swap?.lock62)return false;
 if(d>range&&!field&&!['evraise','evHaven','evAegis','evSleep','enImprove','enSuper','enFocus','enCrit','enEdge','enBlunt','enSkate','acTeleport','evpath','charge','guardAura','intervene','cry','baHymn','turret'].includes(k))return false;
 if(immune31(t)&&!field)return false;
 if(({
 evDivine:e.hp*2>e.max,evSleep:!hurt||hurt.hp*3>hurt.max||hurt.sleep62,
 evwall:!wall||d<2,evraise:!corpse,evpath:!move||e.ghost62||d<2,evimpact:!t.res62&&!r.used.includes('evshock')&&r.skills.includes('evshock')&&e.fv>=2,
 evprison:t.root||t.prison62,evmortify:t.mort62,evtear:t.tear62,
 acTeleport:!move||d===enemyRange(e),acPull:d===1,acPush:d>3,acSwap:!swap||!move||swap.root||anchored38(swap)||evImmobile(swap),
 acEmbed:!t.embedded62,acVamp:d>enemyMove(e)+1,acSlow:t.debt62,acGravity:t.gravity62,
 enSuper:e.super62,enImprove:(e.improve62||0)>=3,enBlunt:e.blunt62,enCrit:e.precise62,enEdge:e.edge62,enFocus:e.focus62,
 enSkate:!move||d===1,enHeavy:t.heavy62||!t.cls||getStats(t).actions<2,enHarpoon:t.lock62,
 enDismantle:!t.armorDur||t.break62,enContact:r.mine,enProximity:r.mine,turret:!cell||state.enemies.some(u=>u.id===e.station62&&alive(u)),
 enFlare:t.flare62,enGrenade:r.grenade,baExecute:!t.cls||2*t.hp>=getStats(t).hp,
 intervene:front===e||!move,prepare:d>2,charge:!move||d<=1||d>enemyMove(e)+1+trait62(e,'Ímpetu')*2,
 separate:!move,berserk:d>1,baProvoke:t.taunt62,roar:t.taunt62,cry:e.war62,disarm:t.disarm62,knockdown:t.stunned62,
 baFury:d>(powered?4:2),shout:d>3
 })[k])return false;
 if(['evraise','turret'].includes(k)&&state.enemies.length>=80)return false;
 e.fv-=cost;b.left-=actions;r.used.push(k);if(gratis)r.free=(r.free||0)+1;
 if(once62.has(k)&&!powered)r.spent.push(k);
 log(e.name+' · '+S[k][0]+' (−'+cost+' FV).');normTrigger(e,0);spent57(e);if(!alive(e))return true;
 const hit=(n,m=false)=>hit62(e,t,n,false,m),area=(c,n,power)=>{for(const u of party62(e))if(near62(c,u,n))hit62(e,u,power,true)};
 const shield=u=>u.shield62=2+trait62(e,'Refuerzo de escudos');
 const shot=(u,n)=>{if(!e.disarmed26)hit62(e,u,e.dmg-Math.floor(e.versatility53/3)+n)};
 const weapon=()=>({ammo:3,power:(k==='turret'?2:bonus35(1))+(THROW_ITEMS[e.ammo52]?.bonus??THROW_ITEMS[THROW_SKILLS.throwStone].bonus)});
 switch(k){
 case 'evshield':shield(a);break;
 case 'evguard':hit(1,true);shield(e);break;
 case 'evHaven':e.haven62={x:e.x,y:e.y};break;
 case 'evwall':state.walls.push({x:wall.x,y:wall.y,ttl:2});break;
 case 'evDivine':e.safe62=true;break;
 case 'evAegis':all.forEach(shield);break;
 case 'evSleep':hurt.sleep62=true;break;
 case 'evraise':{
  corpse.raised62=true;const u={id:'eBone'+state.enemies.length,x:corpse.x,y:corpse.y,name:'Esqueleto',hp:3,max:3,dmg:2,agility:0,range:1,armor:0,armorDur:0,stun:0,skeleton62:true};
  state.enemies.push(u);state.timeline51?.push({id:u.id,ag:0});
  if(trait62(e,'Osamenta')){e.fv=Math.min(e.maxFV,e.fv+1);if(rank===2)b.left++}break
 }
 case 'evshock':if(hit(1,true))t.res62=2+trait62(e,'Resonancia mejorada');break;
 case 'evimpact':hit(2+(t.res62||0),true);delete t.res62;break;
 case 'evchill':if(hit(2,true))t.daze62=2;break;
 case 'evtear':if(hit(2,true))t.tear62=2;break;
 case 'evprison':t.prison62=2;break;
 case 'evpath':e.ghost62=true;dash62(e,t,e.archetype==='hostigador'&&d<3,1,true);break;
 case 'evcrystal':if(hit(2))crystal62(t);break;
 case 'evGrowth':crystal62(t);t.growth62={id:e.id,left:2};break;
 case 'evlance':hit(3+(t.crystal62||0));break;
 case 'evWither':t.wither62=2;break;
 case 'evmortify':t.mort62=2;break;
 case 'evmist':case 'evrupture':if(hit(k==='evmist'?2:1))t.numb62=(t.numb62||0)+(k==='evmist'?1:2)+trait62(e,'Potenciación espiritual');break;
 case 'acPull':step62(t,e,false,3);break;
 case 'acPush':step62(t,e,true,3);break;
 case 'acGravity':t.gravity62=2;break;
 case 'acSlow':t.debt62=1;break;
 case 'acSwap':{const {x,y}=e;e.x=swap.x;e.y=swap.y;swap.x=x;swap.y=y;break}
 case 'acDrain':recover61(e,Math.min(2,hit(2)));break;
 case 'acVoid':hit(3,true);break;
 case 'acTouch':if(hit(1,true))t.debt62=1;break;
 case 'acVamp':e.vamp62=2;break;
 case 'acCollision':step62(t,e,true,2);hit(4);break;
 case 'acHaste':a.haste62=1;break;
 case 'acTeleport':dash62(e,t,d<enemyRange(e),3,true);break;
 case 'acEmbed':hit(3*t.embedded62);delete t.embedded62;break;
 case 'acVolley':{const arr=party62(e).filter(u=>near62(e,u,range));for(let i=0;i<3&&arr.length;i++)hit62(e,arr[i%arr.length],1,true);break}
 case 'acCollapse':area(t,1,3);break;
 case 'acDis':hit(3);break;
 case 'acZone':r.zone={x:t.x,y:t.y,left:2};break;
 case 'acSing':{const c={x:t.x,y:t.y};area(c,2,4);for(const u of party62(e))if(near62(u,c,2))step62(u,c,false,1);break}
 case 'acSheep':t.mute62=1;t.disarm62=1;break;
 case 'enHarpoon':hit(1,true);t.lock62=e.id;break;
 case 'enHeavy':t.heavy62=true;break;
 case 'enDismantle':t.break62=3;break;
 case 'enRepair':a.repair62={cap:Math.max(2,(a.armorDur||0)+1),armor:a.armor||0};break;
 case 'enLife':a.max+=4;a.hp+=4;a.life62=true;a.armorDur+=trait62(e,'Revestimiento');break;
 case 'enWill':a.maxFV+=2;a.fv+=2;a.will62=true;break;
 case 'enLight':a.light62=true;break;
 case 'enAdapt':a.adapt62=1;a.max++;a.hp++;break;
 case 'enSuper':e.super62=true;break;
 case 'enImprove':e.improve62=(e.improve62||0)+1;break;
 case 'enBlunt':e.blunt62=true;break;
 case 'enEdge':e.edge62=true;break;
 case 'enCrit':e.precise62=true;break;
 case 'enFocus':e.focus62=1;break;
 case 'enSkate':if(trait62(e,'Combustión'))for(const u of party62(e))if(near62(u,e,rank===3?2:1))u.burn62={n:Math.min(2,rank),left:rank===3?3:2};dash62(e,t,false,5);break;
 case 'enShoulder':a.device62=weapon();break;
 case 'turret':{const id='eGun'+state.enemies.length;state.enemies.push({...cell,id,name:'Torreta',stationary62:e.id,device62:weapon(),hp:3,max:3,agility:0,armor:0,armorDur:0,dmg:0,range:4});e.station62=id;break}
 case 'enContact':case 'enProximity':{const c=reachable(t,1).sort((a,b)=>distance(a,e)-distance(b,e))[0]||cell||e;r.mine={x:c.x,y:c.y,trigger:k==='enContact'?0:1,radius:k==='enContact'?0:1,power:4};break}
 case 'enGrenade':r.grenade={x:t.x,y:t.y,radius:rank===3?2:1,power:4,follow:rank?t.id:null};if(rank>=2)damage(t,rank-1);break;
 case 'enFlare':for(const u of party62(e))if(near62(u,t,2))u.flare62=2;break;
 case 'enMissile':area(t,1,4);break;
 case 'pulse':case 'enIntense':case 'enCharged':
  if(hit(k==='pulse'?2:k==='enIntense'?4:6)&&k==='enCharged')t.debt62=1;
  if(k!=='enCharged'&&trait62(e,'Disparo rápido')&&(r.pulses=(r.pulses||0)+1)>=(rank===1?4:3)){
   r.pulses=0;hit62(e,party62(e).find(a=>a!==t&&near62(e,a,range))||t,rank===3?4:2)
  }break;
 case 'baProvoke':t.taunt62=e.id;break;
 case 'roar':for(const u of party62(e))if(near62(e,u,range))u.taunt62=e.id;break;
 case 'intervene':dash62(e,front);e.protect62=front.id;break;
 case 'prepare':r.preparedLast=r.turn;e.ready62=true;break;
 case 'guardAura':e.aura62=2;break;
 case 'disarm':if(hit(0,true))t.disarm62=1;break;
 case 'charge':dash62(e,t,false,2*trait62(e,'Ímpetu'));if(near62(e,t,1))hit(1,true);break;
 case 'pummel':if(hit(1,true))t.calm61=true;break;
 case 'knockdown':if(hit(2,true))t.stunned62=1;break;
 case 'lowKick':if(hit(3,true)){t.debt62=1;t.mute62=1}break;
 case 'baExecute':hit(5,true);break;
 case 'berserk':b.basic+=2;break;
 case 'adrenaline':b.left++;break;
 case 'headhunter':shot(t,3);break;
 case 'maneuver':{shot(t,1);const other=party62(e).find(a=>a!==t&&near62(a,t,2));if(other)shot(other,0);break}
 case 'separate':dash62(e,t,true,2);shot(t,trait62(e,'Acrobacia')===2&&r.skills.includes('headhunter')?3:rank);break;
 case 'focusShot':shot(t,3);e.fv=Math.min(e.maxFV,e.fv+3);break;
 case 'heavyShot':shot(t,8);break;
 case 'baShock':t.daze62=2;break;
 case 'shout':for(const u of party62(e))if(near62(e,u,3))u.daze62=2;break;
 case 'baFury':area(e,powered?4:2,powered?6:3);if(powered)r.rage-=5;break;
 case 'cry':for(const u of all)u.war62=2;break;
 case 'baHymn':for(const u of all){u.fv=Math.min(u.maxFV,u.fv+1);u.song62=1+(trait62(e,'Orquesta')?(u===e||rank===2?all.length-1:0):0)}break;
 default:throw Error(k)
 }
 return true
}

function plan62(e,t,b,pre=false){if(e.enemyClass==='conjurador')return plan63(e,t,b);
 const r=e.ai62,d=distance(e,t);
 if(!alive(e)||!alive(t)||!r||spent57(e))return false;
 const opener=['baExecute','separate','enSkate','charge','evpath','acTeleport','acPull','acPush','acSwap','intervene'];
 const order=pre?opener:['baExecute','evSleep','evraise','evDivine','adrenaline','enMissile','acVamp','berserk','evimpact','evshock','evGrowth','acEmbed','baFury','enCharged','heavyShot','focusShot',...r.skills.slice(r.cursor||0),...r.skills.slice(0,r.cursor||0)];
 for(const k of new Set(order)){
  if(!r.skills.includes(k)||e.disarmed26&&['separate','focusShot','heavyShot','headhunter','maneuver'].includes(k))continue;
  if(k==='prepare'&&r.preparedLast===r.turn-1)continue;
  if(challenged(e)&&!close62.has(k)&&!['charge','pulse','acDis','headhunter'].includes(k))continue;
  if(k==='evimpact'&&!t.res62&&r.skills.includes('evshock')&&!r.used.includes('evshock'))continue;
  if(k==='acSwap'&&e.archetype!=='centinela'&&!foes62().some(a=>a!==e&&a.hp*2<a.max&&distance(a,t)<d))continue;
  if(k==='evpath'&&e.archetype==='hostigador'&&d===3)continue;
  if(cast62(e,t,k,b)){r.cursor=(r.skills.indexOf(k)+1)%r.skills.length;return true}
 }
 return false
}
function opening62(e,t,b){if(e.enemyClass==='conjurador')return open63(e,t,b);
 if(e.ghost62&&distance(e,t)>1){dash62(e,t,false,1,true);return}
 const moved=plan62(e,t,b,true);
 if(!alive(e)||!alive(t)||moved||e.stun||state.party.some(a=>alive(a)&&a.lock62===e.id))return;
 if(e.archetype==='hostigador'&&distance(e,t)<enemyRange(e)&&!challenged(e))dash62(e,t,true);
 else if(distance(e,t)>enemyRange(e))dash62(e,t)
}
function end62(e){
 if(trait62(e,'Brazo acuático')&&alive(e)&&!e.disarmed26){
 const u=party62(e).find(p=>near62(e,p,1));if(u){log(e.name+' · Brazo acuático.');hit62(e,u,1,false,true)}
 }
 if(!alive(e))return;
 if(e.ai62?.zone&&!--e.ai62.zone.left)delete e.ai62.zone;
 device62(e)
}
function wear62(p){
 if(p.armorDur>0&&!--p.armorDur){p.armor=0;p.armorBroken=true}
}
function beginHero62(p){tick63(p);if(!alive(p))return;
 if(p.break62){wear62(p);p.break62--}
 if(p.burn62){damage(p,p.burn62.n);if(!--p.burn62.left)delete p.burn62}
 if(p.prison62)damage(p,1);
 if(p.numb62>=5){p.debt62=1;p.numb62-=5}
 if(p.heavy62||p.debt62)p.actions=Math.max(Math.min(1,p.actions),p.actions-Number(!!p.heavy62)-Number(!!p.debt62));
 if(p.stunned62){p.actions=0;log(p.name+' pierde el turno por Derribar.')}
 mine62(p)
}
function endHero62(p){if(p.progress63){p.marks63=(p.marks63||0)+2;p.progress63--}
 for(const k of ['debt','daze','gravity','stunned','mute','disarm','flare','prison','mort','wither','tear']){
  const field=k+'62';if(p[field]&&!--p[field])delete p[field]
 }
 delete p.taunt62;delete p.lock62
}
function zone62(p){return foes62().some(e=>e.ai62?.zone&&Math.max(Math.abs(p.x-e.ai62.zone.x),Math.abs(p.y-e.ai62.zone.y))<=1)}
const check62=valid,def62=skillDef;
skillDef=function(p,k,...args){
 const s=def62(p,k,...args);
 if(k!=='move'||!s||!state?.enemies||!p?.cls)return s;
 const v=s.slice();v[2]=Math.max(0,Math.floor((v[2]-(p.daze62||0))/(zone62(p)?2:1)));return v
};
valid=function(p,k,x,y,...args){
 if(!p||p.stunned62)return false;
 const basic=k==='hit'||normalThrow(k);
 if(p.disarm62&&basic||p.mute62&&!basic&&!['move','rest','collectStones','repair'].includes(k))return false;
 if(k==='move'){
  if(p.prison62)return false;
  const owner=state.enemies.find(a=>a.id===p.lock62&&alive(a));if(owner&&!near62(owner,{x,y},1))return false
 }
 if(p.taunt62&&at(x,y)?.id?.startsWith('e')&&at(x,y).id!==p.taunt62){
  const u=state.enemies.find(a=>a.id===p.taunt62&&alive(a));
  if(u&&check62(p,k,u.x,u.y,...args))return false
 }
 return check62(p,k,x,y,...args)
};
function protect62(t,n,args,hero){
 if(!alive(t)||!n||starTarget58||echoRealTarget===t)return damage61Guard(t,n,args,hero);
 if(hero&&t.pet57==='hostigador'&&near62(hero,t,1))venom63(hero,owner63(t));
 n=Math.max(0,n-guard63(t)-(t.rock63?2:0));
 if(t.safe62||t.sleep62){t.dodged=true;return 0}
 if(hero){
  const guard=foes62().find(a=>a.protect62===t.id&&a!==t);
  if(guard){delete guard.protect62;log(guard.name+' interviene.');return protect62(guard,Math.max(0,n-trait62(guard,'Guardaespaldas')),args,null)}
  if(t.ready62){
   delete t.ready62;
   if(near62(t,hero,1)||t.ammo52)normEnemyDamage(t,hero,attack57(t),false);
   return 0
  }
  if(hero.res62){const v=hero.res62;delete hero.res62;damage(hero,v)}
  if(hero.tear62||hero.mort62)damage(hero,1);
  if(hero.wither62)hero.numb62=(hero.numb62||0)+1
 }
 if(t.shield62){n=Math.max(0,n-1);t.shield62--}
 if(foes62().some(a=>a.haven62&&near62(a.haven62,t,2)))n=Math.max(0,n-1);
 if(foes62().some(a=>a.aura62&&near62(a,t,enemyMove(a))))n=Math.max(0,n-1);
 const v=damage61Guard(t,n,args,hero);
 if(v&&trait62(t,'Ira')){t.ai62.rage++;if(t.ai62.rank===3)t.progress44=(t.progress44+1)%t.critEvery44}
 return v
}
const show62=render;
render=function(...args){
 show62(...args);if(state?.phase!=='battle')return;
 for(const e of foes62()){
  const r=e.ai62;if(!r)continue;
  for(const [h,label] of [[r.mine,'Mina'],[r.grenade,'Granada'],[r.zone,r.zone?.wind?'Vórtice':'Distorsión'],[r.spring,'Géiser'],[e.haven62,'Santuario']]){
   if(!h)continue;
   const c=state.party.find(a=>a.id===h.follow&&alive(a))||h;
   const el=document.querySelector('[data-x="'+c.x+'"][data-y="'+c.y+'"]');
   if(el){el.style.outline='2px dashed #ff9757';el.title=label+' · '+e.name;el.insertAdjacentHTML('beforeend','<small style="position:absolute;bottom:0;left:0;background:#421;color:white;font-size:9px;pointer-events:none">'+label+'</small>')}
  }
 }
};
const schools63={
 centinela:['Guardián pétreo',2,'eartharmor stonehit stomp crush quake'],
 devastador:['Brazo acuático',1,'waterlash hydraulic surf hydrahead geyser'],
 duelista:['Corriente favorable',2,'windcut airblast vortex airzone arrival'],
 hostigador:['Toxicidad',2,'poisonblade corrosive neurotoxin parasite arachbomb'],
 zahori:['Ignición',2,'fireball incinerate combustion immolate purge'],
 auxiliar:['Legión',3,'summondemon curse progressivecorruption corruption unstablemutation']
};
function learn63(e){
 const [talent,cap,ids]=schools63[e.archetype],pool=ids.split(' ');
 if(e.ai62){e.ai62.skills=e.ai62.skills.filter(k=>pool.includes(k));return}
 const skills=[pool.shift()];
 while(pool.length&&skills.length<Math.ceil(e.level/3)){
  const k=pick52(pool);skills.push(k);pool.splice(pool.indexOf(k),1)
 }
 e.ai62={skills,talent,rank:Math.min(cap,Math.floor(e.level/5)),used:[],spent:[],turn:0}
}
const child63=(e,k)=>state.enemies.filter(a=>alive(a)&&a.owner57===e.id&&a.kind63===k);
function spawn63(e,k){
 const c=herbalCell61(e);if(!c||state.enemies.length>=80)return false;
 const up=k==='demon'&&trait62(e,'Legión')===3;
 const hp=(k==='head'?2:3)+(up?2:0);
 const a={...c,id:'eMinion'+state.enemies.length,owner57:e.id,kind63:k,name:{head:'Cabeza de hidra',demon:'Demonio menor',bug:'Parásito'}[k],hp,max:hp,dmg:1+Number(up),range:k==='head'?3:1,armor:0,armorDur:0,maxFV:0,fv:0,agility:e.agility,maxActions:1,mobility50:2,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true};
 state.enemies.push(a);
 const i=state.timeline51?.findIndex(u=>u.id===e.id);
 if(i>=0&&k!=='bug')state.timeline51.splice(i+1+state.enemies.filter(q=>q.owner57===e.id&&q!==a).length,0,{id:a.id,ag:a.agility});
 log(e.name+' invoca '+a.name+'.');return true
}
function owner63(a){return state.enemies.find(e=>e.id===a.owner57&&alive(e))}
function guard63(t){
 const e=t.pet57==='centinela'?owner63(t):t;
 return e&&trait62(e,'Guardián pétreo')&&child63(e,undefined).length?e.ai62.rank:0
}
function burn63(t,n=1){if(alive(t)&&!immune31(t))t.burn62={n:Math.max(n,t.burn62?.n||0),left:2}}
function venom63(t,e){if(alive(t)&&!immune31(t))t.venom63={n:Math.max(1+trait62(e,'Toxicidad'),t.venom63?.n||0),left:2}}
function start63(e){
 if(e.mutate63&&!--e.mutate63){e.max-=2;e.hp=Math.min(e.max,e.hp);e.dmg-=2}
 if(e.enemyClass==='conjurador'&&e.archetype==='auxiliar'){const ds=child63(e,'demon');while(ds.length>e.fv&&ds.length){ds.pop().hp=0;log('Un demonio se desvanece por falta de FV.')}}
 if(e.rock63&&!--e.rock63)delete e.rock63;
 if(e.ai62?.spring){const c=e.ai62.spring;delete e.ai62.spring;for(const p of party62(e))if(near62(c,p,1))hit62(e,p,4,true)}
}
function tick63(p){
 if(p.venom63){damage(p,p.venom63.n);if(!--p.venom63.left)delete p.venom63}
 if(p.parasite63&&alive(p)){damage(p,2);if(alive(p)&&!--p.parasite63.left)delete p.parasite63}
}
function death63(p){
 if(!p.parasite63||alive(p))return;
 const e=state.enemies.find(u=>u.id===p.parasite63.id&&alive(u));delete p.parasite63;
 if(e)spawn63(e,'bug')
}
function prefer63(e,t){
 if(e.pet57==='duelista'||e.pet57==='centinela')return owner63(e)?.focus63===t.id?-3:0;
 if(e.enemyClass!=='conjurador')return 0;
 if(e.archetype==='zahori')return t.burn62?-2:0;
 if(e.archetype==='hostigador')return t.venom63?2:0;
 if(e.archetype==='auxiliar')return -(t.marks63||0);
 return 0
}
function open63(e,t,b){
 e.focus63=t.id;
 if(e.archetype==='devastador'&&distance(e,t)>1&&cast63(e,t,'surf',b))return;
 if(e.archetype==='hostigador'&&distance(e,t)<3&&!challenged(e))dash62(e,t,true);
 else if(distance(e,t)>enemyRange(e))dash62(e,t)
}
function plan63(e,t,b){
 const r=e.ai62;
 const list=['summondemon','unstablemutation','eartharmor','poisonblade',...(t.burn62?['combustion','incinerate']:[]),...(t.marks63?['corruption']:[]),...r.skills.slice(r.cursor||0),...r.skills.slice(0,r.cursor||0)];
 for(const k of new Set(list))if(cast63(e,t,k,b)){r.cursor=(r.skills.indexOf(k)+1)%r.skills.length;return true}
 return false
}
function cast63(e,t,k,b){
 const r=e.ai62;
 if(!alive(e)||!alive(t)||!r.skills.includes(k)||isUlt(k)||r.used.includes(k)||r.spent.includes(k)||e.sealed||normMax(e,'normNull')||b.left<1)return false;
 const cost=S[k][3]+normMax(e,'normInterf'),d=distance(e,t),range=enemyMove(e)+2;
 const demons=child63(e,'demon').length;
 if(e.fv<cost+demons+Number(k==='summondemon'))return false;
 const melee=['stonehit','stomp','crush','waterlash','hydraulic','arrival'].includes(k);
 const support=['eartharmor','summondemon','unstablemutation','poisonblade','hydrahead'].includes(k);
 if(!support&&(immune31(t)||d>(melee?1:k==='surf'?4:k==='quake'?range-1:range))||support&&challenged(e))return false;
 const pet=state.enemies.filter(a=>a.owner57&&alive(a)&&!a.mutate63&&near62(e,a,range)).sort((a,b)=>b.dmg-a.dmg)[0];
 const purge=['evPath','baReady','evShield','acVamp','thorns'].find(x=>t[x]);
 if(({
  eartharmor:e.rock63,hydrahead:child63(e,'head').length>=2,surf:d<2||e.root||anchored38(e)||evImmobile(e)||!reachable(e,3).some(q=>distance(q,t)<d),
  poisonblade:e.coated63,corrosive:!t.armorDur,parasite:t.parasite63||!t.cls,neurotoxin:t.debt62,
  incinerate:!t.burn62,combustion:!t.burn62,purge:!purge,summondemon:demons>=Math.min(3,1+r.rank),
  unstablemutation:!pet,progressivecorruption:t.progress63||!t.cls,corruption:!t.marks63&&r.skills.includes('curse')&&!r.used.includes('curse'),
  vortex:d>range,airzone:r.zone
 })[k])return false;
 if(['hydrahead','summondemon'].includes(k)&&(!herbalCell61(e)||state.enemies.length>=80))return false;
 e.fv-=cost;b.left--;r.used.push(k);
 if(['crush','quake'].includes(k))r.spent.push(k);
 log(e.name+' · '+S[k][0]+' (−'+cost+' FV).');normTrigger(e,0);if(!alive(e))return true;
 const hit=(n,u=t,area=false)=>hit62(e,u,n,area,melee);
 const group=(c,n)=>party62(e).filter(u=>near62(c,u,n));
 const fire=1+trait62(e,'Ignición');
 switch(k){
 case 'eartharmor':e.rock63=2;break;
 case 'stonehit':hit(2);break;
 case 'stomp':if(hit(2))t.daze62=2;break;
 case 'crush':if(hit(5))t.stunned62=1;break;
 case 'quake':for(const u of group(e,range-1))if(hit(3,u,true))u.taunt62=e.id;break;
 case 'waterlash':hit(3);break;
 case 'hydraulic':hit(2+Math.min(2,t.armor||0));break;
 case 'surf':{const q=reachable(e,3).sort((a,b)=>distance(a,t)-distance(b,t))[0];if(q)enemyTravel(e,q);break}
 case 'hydrahead':spawn63(e,'head');break;
 case 'geyser':r.spring={x:t.x,y:t.y};break;
 case 'windcut':for(const u of [t,...group(t,1).filter(u=>u!==t).slice(0,2)])hit(2,u,true);break;
 case 'airblast':for(const u of group(t,1))if(hit(2,u,true))u.daze62=2;break;
 case 'vortex':for(const u of group(e,range))hit(2,u,true);break;
 case 'airzone':r.zone={x:t.x,y:t.y,left:3,wind:true};break;
 case 'arrival':hit(2);break;
 case 'poisonblade':e.coated63=true;break;
 case 'corrosive':wear62(t);wear62(t);break;
 case 'neurotoxin':if(hit(1))t.debt62=1;break;
 case 'parasite':t.parasite63={id:e.id,left:2};break;
 case 'arachbomb':for(const u of group(t,1))if(hit(2,u,true))venom63(u,e);break;
 case 'fireball':if(hit(3))burn63(t,fire);break;
 case 'immolate':burn63(t,fire+1);break;
 case 'incinerate':if(hit(3+t.burn62.n))burn63(t,fire);break;
 case 'combustion':{const n=t.burn62.n*t.burn62.left;delete t.burn62;hit(2+n);break}
 case 'purge':delete t[purge];break;
 case 'summondemon':spawn63(e,'demon');break;
 case 'curse':if(hit(1))t.marks63=(t.marks63||0)+1;break;
 case 'progressivecorruption':t.progress63=2;break;
 case 'corruption':hit(2+2*(t.marks63||0));break;
 case 'unstablemutation':pet.hp+=2;pet.max+=2;pet.dmg+=2;pet.mutate63=3;break;
 default:throw Error(k)
 }
 if(trait62(e,'Corriente favorable')&&alive(t)&&alive(e)&&!e.root&&!evImmobile(e)&&!anchored38(e)){
  const q=reachable(e,r.rank).filter(a=>distance(a,t)<d).sort((a,b)=>distance(a,t)-distance(b,t))[0];if(q)enemyTravel(e,q)
 }
 return true
}
// Las claves de clase y arquetipo permanecen estables en las partidas.
function refreshNames64(game){
 for(const e of game?.enemies||[]){
  const role=e.archetype,cls=e.enemyClass;
  if((role!=='zahori'&&cls!=='conjurador'&&cls!=='evocador'&&cls!=='aruspice')||!Object.hasOwn(types50,role)||!Object.hasOwn(colors50,cls)||role==='mistico'||cls==='mistico'||typeof e.name!=='string')continue;
  const label=e.name.split(' · ').pop();
  const roles=role==='zahori'?['Zahorí','Hechicero']:[types50[role][0]];
  if(cls==='aruspice')roles.push(types50[role][0]);
  const school=cls==='aruspice'?'Arúspice':cls==='evocador'?'Evocador':C[cls].name;
  const previous=roles.map((r,i)=>r+' '+(i===0&&cls==='conjurador'?'Conjurador':school));
  if(previous.some(old=>old.toLowerCase()===label.toLowerCase()))e.name=e.name.slice(0,-label.length)+profile50(role,cls).name
 }
 return game
}
const load64=initState;
initState=function(...args){return refreshNames64(load64(...args))};
const relicIsStore=(k)=>!!RELIC_CATALOG[k]?.store;
function traitAttribute(p,i){if(!state?.party?.some(q=>q===p||(p?.id&&q.id===p.id)))return 0;return (state.traits||[]).reduce((n,k)=>n+(TRAITS[k]?.attrs?.[i]||0),0)}
function relicRecord(uid){return (state?.relicInventory||[]).find(r=>r.id===uid)||null}
function relicKey(value){return relicRecord(value)?.key||(Object.hasOwn(REL,value)?value:null)}
function relicDefinition(value){const k=relicKey(value);return k?REL[k]:null}
function equippedRelicDefs(p){return (p?.gear?.relics||[]).map(relicDefinition).filter(Boolean)}
function equippedRelicKeys(p){return (p?.gear?.relics||[]).map(relicKey).filter(Boolean)}
function weaponDamageBonus(p){return Math.floor(effectiveAttr(p,0)/3)+equippedRelicDefs(p).reduce((n,r)=>n+(r.weaponDamage||0),0)}
function traitCounts(){const c={};for(const k of state?.traits||[])c[k]=(c[k]||0)+1;return c}
function progressionId(x){x.nextRelicId=Math.max(1,Number.isInteger(x.nextRelicId)?x.nextRelicId:1);return 'relic-'+(x.nextRelicId++)}
function addRelic(key){if(!state||!Object.hasOwn(REL,key)||key==='none')return null;const item={id:progressionId(state),key};state.relicInventory.push(item);return item}
function relicOwner(uid){return state?.party?.find(p=>(p.gear?.relics||[]).includes(uid))||null}
function initializeProgression(x){
 if(!x)return x;
 x.relicInventory=Array.isArray(x.relicInventory)?x.relicInventory:[];
 x.books=x.books&&typeof x.books==='object'?x.books:{};
 for(const k of Object.keys(BOOKS))x.books[k]=Number.isSafeInteger(x.books[k])&&x.books[k]>=0?x.books[k]:0;
 x.traits=Array.isArray(x.traits)?x.traits.filter(k=>Object.hasOwn(TRAITS,k)):[];
 x.traitChoices=Array.isArray(x.traitChoices)?x.traitChoices:[];
 const maxLevel=Math.max(1,...(x.party||[]).map(p=>p.level||1));
 if(!Number.isInteger(x.traitChoicesGranted))x.traitChoicesGranted=Math.floor(maxLevel/3);
 x.resolvedEncounters=Array.isArray(x.resolvedEncounters)?x.resolvedEncounters:[];
 x.encounterId=Number.isInteger(x.encounterId)&&x.encounterId>0?x.encounterId:1;
 x.nextEncounterId=Number.isInteger(x.nextEncounterId)&&x.nextEncounterId>x.encounterId?x.nextEncounterId:x.encounterId+1;
 if(!Number.isInteger(x.nextRelicId)||x.nextRelicId<1)x.nextRelicId=1;
 for(const p of x.party||[]){
  p.bookAttrs=Array.isArray(p.bookAttrs)&&p.bookAttrs.length===ATTR.length?p.bookAttrs:Array(ATTR.length).fill(0);
  p.bookAttrs=p.bookAttrs.map(n=>Number.isSafeInteger(n)&&n>=0?n:0);
  p.gear??={armor:0,relics:[],weaponLevels:{},armorLevels:{}};
  p.gear.relics=Array.isArray(p.gear.relics)?p.gear.relics:[];
  p.relicBattle=p.relicBattle&&typeof p.relicBattle==='object'?p.relicBattle:{};
  p.relicTurn=p.relicTurn&&typeof p.relicTurn==='object'?p.relicTurn:{};
 }
 if(!x.progressionVersion){
  const owned=new Set();
  for(const p of x.party||[]){
   p.gear.relics=p.gear.relics.map(value=>{
    if(value==='none')return value;
    const key=relicKey(value);
    if(!key)return 'none';
    const item=x.relicInventory.find(r=>r.id===value);
    if(item){owned.add(item.key);return item.id}
    const record={id:progressionId(x),key};x.relicInventory.push(record);owned.add(key);return record.id
   });
  }
  for(const key of x.stock?.relic||[])if(key!=='none'&&Object.hasOwn(REL,key)&&!owned.has(key)){
   const record={id:progressionId(x),key};x.relicInventory.push(record);owned.add(key)
  }
 }
 const ids=new Set();
 for(const item of x.relicInventory){
  if(!item||typeof item!=='object'||!Object.hasOwn(REL,item.key)||item.key==='none'||typeof item.id!=='string'||ids.has(item.id))continue;
  ids.add(item.id);
  const m=/^relic-(\d+)$/.exec(item.id);if(m)x.nextRelicId=Math.max(x.nextRelicId,+m[1]+1)
 }
 x.relicInventory=x.relicInventory.filter(r=>r&&ids.has(r.id));
 for(const p of x.party||[])p.gear.relics=p.gear.relics.map(value=>relicRecord(value)?.id||x.relicInventory.find(r=>r.id===value)?.id||(Object.hasOwn(REL,value)&&value!=='none'?x.relicInventory.find(r=>r.key===value&&!x.party.some(q=>q!==p&&q.gear.relics.includes(r.id)))?.id:'none')).filter((v,i,a)=>v==='none'||a.indexOf(v)===i);
 x.progressionVersion=1;
 return x
}
const initProgressionBase=initState;
initState=function(x){if(!x)return x;const previous=state;state=x;try{return initializeProgression(initProgressionBase(x))}finally{state=previous}};
const effectiveAttrProgression=effectiveAttr;
effectiveAttr=function(p,i){return effectiveAttrProgression(p,i)+(p?.bookAttrs?.[i]||0)+traitAttribute(p,i)};
strengthHit=function(){return 0};
const weaponDamageRelicBase=weaponDamageBonus;
armContribution=function(p,close,spell=false){
 const lens=Number(hasRelic(p,'lens'));
 const raw=basicWeaponPower(p)-lens+(spell?spellAdjustment(p):0)+weaponDamageRelicBase(p);
 return scaleArm(Math.max(0,raw),close)+lens
};
const statsRelicBase=getStats;
getStats=function(p){
 const s=statsRelicBase(p),relics=equippedRelicDefs(p);
 s.fv+=relics.reduce((n,r)=>n+(r.maxFV||0),0);
 s.move+=relics.reduce((n,r)=>n+(r.move||0),0);
 s.dur+=relics.reduce((n,r)=>n+(r.durability||0),0);
 s.crit+=relics.reduce((n,r)=>n+(r.crit||0),0);
 const generalBonus=relicGeneralBonus(p,s.hp);
 s.general+=generalBonus;
 if(generalBonus&&Number.isFinite(s.directBase)){s.directBase+=generalBonus;s.dmg+=generalBonus}
 s.weaponDamage=weaponDamageRelicBase(p);
 s.relicSlots=relicCap(p);
 return s
};
const generateStrengthBase=generate52;
generate52=function(e,level){
 generateStrengthBase(e,level);
 const power=WEAP[e.weapon][1]+(offhandItem(e).knifeBonus||0),old=Math.floor(e.strength/3),close=e.range===1;
 e.dmg+=scaleArm(power+old,close)-scaleArm(power,close)-(close?old:0)
};
const abilityRangeRelicBase=abilityRange;
abilityRange=function(p,k,n=rank(p,k)||1){
 const range=abilityRangeRelicBase(p,k,n),relicBonus=equippedRelicDefs(p).reduce((sum,r)=>sum+(r.abilityRange||0),0);
 return range>0&&!contactSkill(k)&&k!=='move'?range+relicBonus:range
};
const ammoRangeRelicBase=ammoRange;
ammoRange=function(p,k){return ammoRangeRelicBase(p,k)+equippedRelicDefs(p).reduce((n,r)=>n+(r.throwRange||0),0)};
const startingAmmoRelicBase=startingAmmo;
startingAmmo=function(p,k){return startingAmmoRelicBase(p,k)+(k==='knife'&&hasRelic(p,'hunterQuiver')?2:0)};
function addBook(p,key){if(!Object.hasOwn(BOOKS,key)||!state.books[key])return false;state.books[key]--;if(BOOKS[key].talent)p.tp=(p.tp||0)+1;else p.bookAttrs[BOOKS[key].attribute]++;return true}
function bookResult(p,key){const b=BOOKS[key];if(b.talent)return 'Puntos de talento: '+(p.tp||0)+' → '+((p.tp||0)+1);const i=b.attribute;return ATTR[i]+': '+effectiveAttr(p,i)+' → '+(effectiveAttr(p,i)+1)+(i===2?' · Puntos de habilidad: '+wisdomFree(p)+' → '+(wisdomFree(p)+1):'')}
function progressionClamp(p){
 const s=getStats(p);p.hp=Math.min(p.hp,s.hp);p.fv=Math.min(p.fv,s.fv);p.actions=Math.min(p.actions,s.actions);
 p.saves=Math.min(p.saves,s.saves);p.armorDur=Math.min(p.armorDur,s.dur);
 if(!p.armorDur)p.armor=0;else p.armor=Math.min(p.armor,s.armor)
}
function relicRemovalBlock(p,uid){
 const item=relicRecord(uid),r=item&&REL[item.key];if(!r)return 'La reliquia no está en el inventario.';
 const lostWisdom=r.attrs?.[2]||0,remainingWisdom=wisdom(p)-lostWisdom,spent=wisdomUsed(p);
 if(spent>remainingWisdom)return 'Libera '+(spent-remainingWisdom)+' punto(s) de habilidad antes de retirar esta reliquia.';
 const lostStrength=r.attrs?.[0]||0,remainingStrength=strengthTotal(p)-lostStrength,used=strengthUsed(p);
 if(used>remainingStrength)return 'Necesitas '+(used-remainingStrength)+' punto(s) de Fuerza para mantener el equipamiento actual.';
 return ''
}
function equipRelic(p,uid){
 if(!p||!['camp','victory','won','lost'].includes(state.phase))return false;
 const item=relicRecord(uid);if(!item||relicOwner(uid))return false;
 if(p.gear.relics.filter(v=>v!=='none').length>=relicCap(p))return false;
 if(equippedRelicKeys(p).includes(item.key))return false;
 p.gear.relics.push(uid);progressionClamp(p);return true
}
function unequipRelic(p,uid){
 if(!p||!['camp','victory','won','lost'].includes(state.phase)||!p.gear.relics.includes(uid))return false;
 const block=relicRemovalBlock(p,uid);if(block){relicMessage=block;return false}
 p.gear.relics=p.gear.relics.filter(v=>v!==uid);progressionClamp(p);return true
}
let relicMessage='';
function chooseRandom(items){return items[Math.min(items.length-1,Math.floor(Math.random()*items.length))]}
function rewardDetail(category,key,unit){
 const item=category==='relic'?REL[key]:BOOKS[key];
 return {category,key,name:item.name,icon:item.icon,desc:item.desc,stats:category==='relic'?item.desc: item.desc,unitId:unit?.id||null}
}
function awardCombatReward(id){
 if(state.practice||state.isPractice||state.training)return null;
 state.rewardedEncounters??={};
 if(state.rewardedEncounters[id])return state.rewardedEncounters[id];
 const roll=Math.random()*100;let reward;
 if(roll<REWARD_CHANCES.relic){const key=chooseRandom(REWARD_RELIC_KEYS),unit=addRelic(key);reward=rewardDetail('relic',key,unit)}
 else if(roll<REWARD_CHANCES.relic+REWARD_CHANCES.attributeBook){const key=chooseRandom(Object.keys(BOOKS).filter(k=>!BOOKS[k].talent));state.books[key]=(state.books[key]||0)+1;reward=rewardDetail('book',key)}
 else{state.books.talent=(state.books.talent||0)+1;reward=rewardDetail('book','talent')}
 state.rewardedEncounters[id]=reward;state.lastReward=reward;return reward
}
function makeTraitChoice(level){
 const options=Object.keys(TRAITS);
 for(let i=0;i<3;i++){const j=i+Math.floor(Math.random()*(options.length-i));[options[i],options[j]]=[options[j],options[i]]}
 return {level,options:options.slice(0,3)}
}
function updateTraitChoices(){
 const level=Math.max(1,...state.party.map(p=>p.level||1)),earned=Math.floor(level/3);
 while(state.traitChoicesGranted<earned){const count=++state.traitChoicesGranted;state.traitChoices.push(makeTraitChoice(count*3))}
}
const RELIC_EVENT_HANDLERS={
 start_combat(){},
 start_turn(p){
  p.relicTurn={};
  if(hasRelic(p,'starFragment')){
   const enemies=state.enemies.filter(e=>alive(e)&&distance(p,e)<=getStats(p).move);
   if(enemies.length){const target=chooseRandom(enemies),lost=rawRelicDamage(target,1);if(lost)log(p.name+' · Fragmento de Estrella daña a '+target.name+' por 1 PS fijo.')}
  }
  if(hasRelic(p,'crackedHourglass')&&p.relicBattle?.firstTurn!==true){p.relicBattle??={};p.relicBattle.firstTurn=true;p.relicBattle.hourglassMove=1}
 },
 damage_received(p,c){
  if(c.attacker&&hasRelic(p,'heartShadow')&&!p.relicTurn.penumbra){
   p.relicTurn.penumbra=true;const stolen=rawRelicDamage(c.attacker,1);if(stolen){restore(p,stolen);log(p.name+' · Corazón de la Penumbra roba '+stolen+' PS a '+c.attacker.name+'.')}
  }
  if(hasRelic(p,'heart')&&!p.relicBattle.stagnant&&!p.heartUsed&&c.before>=c.max*.5&&c.after<c.max*.5){
    p.relicBattle.stagnant=true;p.heartUsed=true;p.fv=Math.min(getStats(p).fv,p.fv+2);log(p.name+' · Corazón Estancado recupera 2 FV.')
  }
 },
 attack(p,c){
  if(c.amount<=0)return;
  const key=c.attackKey;
  if(hasRelic(p,'boneDagger')&&!p.relicBattle.boneDagger){p.relicBattle.boneDagger=true;const extra=rawRelicDamage(c.target,1);if(extra)restore(p,extra);log(p.name+' · Daga de Hueso Translúcido activa su daño directo.')}
  if(hasRelic(p,'predatorFang')&&key==='hit'&&c.melee&&!p.relicTurn.predatorFang){p.relicTurn.predatorFang=true;rawRelicDamage(c.target,1)}
  const ordinaryThrow=['throwStone','throwKnife','throwShuriken','throwDisc','throwTomahawk'].includes(key);
  if(hasRelic(p,'raiderClaw')&&(key==='hit'&&c.melee||ordinaryThrow)&&!p.relicTurn.raiderClaw){
   p.relicTurn.raiderClaw=true;const stolen=rawRelicDamage(c.target,1);if(stolen)restore(p,stolen)
  }
 },
 enemy_defeated(p,c){
  if(hasRelic(p,'duelistBracer')&&!p.relicBattle.duelistBracer){p.relicBattle.duelistBracer=true;grantPhysical(p,1);log(p.name+' · Brazalete del Duelista concede una acción física.')}
 },
 rest(p){
  if(hasRelic(p,'serenityStone')&&!p.relicBattle.serenityStone){p.relicBattle.serenityStone=true;const before=p.fv;p.fv=Math.min(getStats(p).fv,p.fv+2);log(p.name+' · Piedra de la Serenidad recupera '+(p.fv-before)+' FV.')}
 },
 lethal(p){
  if(hasRelic(p,'persistenceRing')&&!p.relicBattle.persistenceRing){p.relicBattle.persistenceRing=true;p.hp=1;log(p.name+' · Anillo de la Persistencia evita la derrota.')}
 }
};
let relicResolving=false,relicAttacker=null;
function rawRelicDamage(target,n){
 const was=relicResolving;relicResolving=true;
 try{const before=target?.hp||0;damage(target,n);return Math.max(0,before-(target?.hp||0))}finally{relicResolving=was}
}
function emitRelicEvent(event,payload){
 if(relicResolving||!RELIC_EVENTS.includes(event))return;
 const p=payload?.p;if(!p)return;
 const effects=RELIC_EVENT_EFFECTS;
 const handler=RELIC_EVENT_HANDLERS[event];
 if(!handler)return;
 const keys=equippedRelicKeys(p);
 if(keys.some(key=>(effects[REL[key]?.effect]||[]).includes(event)))handler(p,payload)
}
const damageRelicBase=damage;
damage=function(t,n,ignore=0){
 if(t?.id?.startsWith('p')){t.relicBattle??={};t.relicTurn??={}}
 if(!relicResolving&&t?.id?.startsWith('e')&&relicAttackContext?.p)prepareRelicAttack(relicAttackContext.p,relicAttackContext.attackKey,t);
 const before=t?.hp||0,max=t?.id?.startsWith('p')?getStats(t).hp:0,attacker=relicAttacker;
 const dealt=damageRelicBase(t,n,ignore);
 if(relicResolving)return dealt;
 const lost=Math.max(0,before-(t.hp||0));
 if(t?.id?.startsWith('e')&&relicAttackContext?.p){
  const context=relicAttackContext;
  if(lost>0){
   emitRelicEvent('attack',{p:context.p,target:t,amount:lost,attackKey:context.attackKey,melee:context.melee});
   emitRelicEvent('damage_dealt',{p:context.p,target:t,amount:lost,attackKey:context.attackKey,melee:context.melee});
   if(before>0&&(t.hp||0)<=0)emitRelicEvent('enemy_defeated',{p:context.p,target:t})
  }
  return dealt
 }
 if(!t?.id?.startsWith('p'))return dealt;
 if(lost>0){
  if((t.hp||0)<=0)emitRelicEvent('lethal',{p:t,before,max,amount:lost});
  emitRelicEvent('damage_received',{p:t,attacker,before,after:t.hp,max,amount:lost});
 }
 return dealt
};
const enemyDamageRelicBase=normEnemyDamage;
normEnemyDamage=function(e,t,n,magic){
 const previous=relicAttacker;relicAttacker=e;
 try{return enemyDamageRelicBase(e,t,n,magic)}finally{relicAttacker=previous}
};
const enemyHitRelicBase=hit62;
hit62=function(e,t,n,area=false,melee=false){
 const previous=relicAttacker;relicAttacker=e;
 try{return enemyHitRelicBase(e,t,n,area,melee)}finally{relicAttacker=previous}
};
const furyTurnRelicBase=furyTurn;
furyTurn=function(e,...args){
 const previous=relicAttacker;relicAttacker=e;
 try{return furyTurnRelicBase(e,...args)}finally{relicAttacker=previous}
};
const hurtRelicBase=hurt;
let relicAttackContext=null;
function prepareRelicAttack(p,key,t){
 if(!p?.id?.startsWith('p')||!t?.id?.startsWith('e')||!alive(t)||!hasRelic(p,'destinyFeather'))return;
 p.relicBattle??={};
 if(!p.relicBattle.firstAttack){p.attacks=(p.attacks||0)+1;p.relicBattle.firstAttack=true}
}
const strikeRelicBase=strike38;
strike38=function(p,t,...args){
 if(relicAttackContext?.p===p)prepareRelicAttack(p,relicAttackContext.attackKey,t);
 return strikeRelicBase(p,t,...args)
};
hurt=function(p,t,...args){
 const attackKey=p.casting,melee=attackKey==='hit'?contactBasic(p):contactSkill(attackKey);
 prepareRelicAttack(p,attackKey,t);
 const st=getStats(p),step=attackKey==='sniper'?0:attackKey==='headhunter'?2:1;
 const naturalCrit=attackKey==='sniper'||p.digCritReady||p.forcePulse33||p.baIraCrit>0||
  !!t?.marks38?.[p.id]||
  (step>0&&(p.attacks+step)%st.critEvery<step);
 const forceEye=hasRelic(p,'silentEye')&&!p.relicBattle?.silentEye&&!naturalCrit;
 const priorForce=p.forcePulse33;
 if(forceEye){p.forcePulse33=true;p.relicBattle.silentEye=true}
 const previous=relicAttackContext;relicAttackContext??={p,attackKey,melee};
 try{
  const amount=hurtRelicBase(p,t,...args);
  const critical=naturalCrit||forceEye;
  if(critical)emitRelicEvent('critical',{p,target:t,critical});
  return amount
 }finally{relicAttackContext=previous;if(forceEye)p.forcePulse33=priorForce}
};
const arcHitRelicBase=acHit;
acHit=function(p,t,base,options={}){
 const attackKey=p.casting,melee=!!options.melee;
 prepareRelicAttack(p,attackKey,t);
 const st=getStats(p),step=1;
 const naturalCrit=!!options.forced||(step>0&&(p.attacks+step)%st.critEvery<step)||!!p.acFirstCrit;
 const forceEye=hasRelic(p,'silentEye')&&!p.relicBattle?.silentEye&&!naturalCrit;
 const priorAttacks=p.attacks,priorCrit=p.acFirstCrit;
 if(forceEye){p.acFirstCrit=true;p.relicBattle.silentEye=true}
 const previous=relicAttackContext;relicAttackContext??={p,attackKey,melee};
 try{
  const amount=arcHitRelicBase(p,t,base,options);
  if(forceEye)p.attacks=priorAttacks+step;
  const critical=naturalCrit||forceEye;
  if(critical)emitRelicEvent('critical',{p,target:t,critical});
  return amount
 }finally{relicAttackContext=previous;if(forceEye)p.acFirstCrit=priorCrit}
};
const newEncounterRelicBase=newEncounter;
newEncounter=function(...args){
 state.encounterId=Number.isInteger(state.nextEncounterId)?state.nextEncounterId++:1;
 for(const p of state.party){p.relicBattle={};p.relicTurn={}}
 emitRelicEvent('start_combat',{p:state.party[0]});
 return newEncounterRelicBase(...args)
};
const beginTurnRelicBase=beginTurn;
beginTurn=function(p,...args){
 const result=beginTurnRelicBase(p,...args);
 if(alive(p))emitRelicEvent('start_turn',{p});
 return result
};
const restRelicBase=restAction;
restAction=function(...args){
 const p=current(),before=p?.fv||0,actions=p?.actions||0,result=restRelicBase(...args);
 if(p&&(p.fv!==before||p.actions!==actions))emitRelicEvent('rest',{p,amount:p.fv-before});
 return result
};
const checkRelicBase=check;
check=function(...args){
 if(!state||state.phase!=='battle')return ['victory','won','lost'].includes(state?.phase);
 const id=state.encounterId||1;
 state.resolvedEncounters??=[];
 if(state.resolvedEncounters.includes(id))return true;
 const done=checkRelicBase(...args);
 if(!done)return false;
 state.resolvedEncounters.push(id);
 if(state.phase==='victory'||state.phase==='won'){
  if(!state.practice&&!state.isPractice&&!state.training){
   awardCombatReward(id);
   const coinCount=state.party.reduce((n,p)=>n+equippedRelicDefs(p).filter(r=>r.gold).length,0);
   const extra=Math.floor(MAPS[state.stage].reward*(1+.1*coinCount))-MAPS[state.stage].reward;
   if(extra>0){state.gold+=extra;log('Moneda del Mercenario: +'+extra+' monedas.')}
   emitRelicEvent('combat_end',{p:state.party[0],victory:true})
  }
  updateTraitChoices()
 }
 save();return true
};
function canUseBeggarCore(p){return state?.phase==='battle'&&hasRelic(p,'beggarCore')&&!p.relicBattle?.beggarCore}
Object.assign(S,{relicDrain:['Súplica del Núcleo','enemy',3,0,'Roba 1 PS a hasta tres enemigos cercanos y distribuye lo robado entre los aliados heridos. No consume FV ni acciones.']});
const skillsRelicBase=availableSkills;
availableSkills=function(p){const a=skillsRelicBase(p);if(canUseBeggarCore(p))a.push('relicDrain');return a};
const canUseRelicBase=canUseSkill;
canUseSkill=function(p,k){if(k==='relicDrain')return canUseBeggarCore(p);return canUseRelicBase(p,k)};
const validRelicBase=valid;
valid=function(p,k,x,y){
 if(k==='relicDrain')return canUseBeggarCore(p)&&state.enemies.some(e=>alive(e)&&distance(p,{x,y})<=3&&e.x===x&&e.y===y);
 if(k==='move'&&p?.relicBattle?.hourglassMove>0&&p.actions<1){const actions=p.actions;p.actions=1;try{return validRelicBase(p,k,x,y)}finally{p.actions=actions}}
 return validRelicBase(p,k,x,y)
};
const spendRelicBase=spend;
spend=function(p,k,...args){
 if(k==='relicDrain'){p.casting=k;p.castBonus=0;p.relicBattle.beggarCore=true;return}
 if(k==='move'&&p.relicBattle?.hourglassMove>0){p.relicBattle.hourglassMove--;p.relicBattle.hourglassMoveActive=true;p.casting=k;return}
 return spendRelicBase(p,k,...args)
};
const advancedRelicBase=advancedAct;
advancedAct=function(p,k,t,x,y,st){
 if(k==='relicDrain'){
  const targets=state.enemies.filter(e=>alive(e)&&distance(p,e)<=3).slice(0,3),stolen=[];
  for(const e of targets){const amount=rawRelicDamage(e,1);if(amount)stolen.push({target:e,amount})}
  let pool=stolen.reduce((n,v)=>n+v.amount,0);
  const allies=state.party.filter(a=>alive(a)&&a.hp<getStats(a).hp).sort((a,b)=>a.hp/getStats(a).hp-b.hp/getStats(b).hp);
  for(const ally of allies){if(pool<=0)break;const healed=restore(ally,pool);pool-=healed}
  log(p.name+' · Núcleo del Pedigüeño roba '+stolen.reduce((n,v)=>n+v.amount,0)+' PS y los reparte entre el grupo.');
  return
 }
 return advancedRelicBase(p,k,t,x,y,st)
};
const actRelicBase=act;
act=function(x,y,...args){
 const p=current(),key=selected,previous=relicAttackContext;
 if(p&&key&&valid(p,key,x,y)&&!['move','teleport','jet','rest','repair','collectStones','relicDrain'].includes(key)){
  relicAttackContext={p,attackKey:key,melee:key==='hit'?contactBasic(p):contactSkill(key)}
 }
 try{return actRelicBase(x,y,...args)}finally{relicAttackContext=previous}
};
const endTurnRelicBase=endTurn;
endTurn=function(...args){
 const p=current();
 if(state?.phase==='battle'&&!p?.windPending&&!p?.burrow?.ready&&p?.relicBattle?.firstTurn){
  p.relicBattle.hourglassMove=0;
  delete p.relicBattle.hourglassMoveActive
 }
 return endTurnRelicBase(...args)
};
function progressionCampPage(){
 const tab=campTab;
 if(tab==='relics')renderRelicsPage();
 else if(tab==='books')renderBooksPage();
 else if(tab==='traits')renderTraitsPage()
}
function addProgressionTabs(){
 const nav=$('#app .campnav');if(!nav)return;
 const tabs=[['relics','Reliquias'],['books','Libros'],['traits','Rasgos']];
 for(const [key,label] of tabs)if(!nav.querySelector(`[data-progression-tab="${key}"]`))nav.insertAdjacentHTML('beforeend',`<button data-progression-tab="${key}" class="${campTab===key?'selected':''}">${label}</button>`);
 nav.querySelectorAll('[data-progression-tab]').forEach(b=>b.onclick=()=>{campTab=b.dataset.progressionTab;relicMessage='';camp()});
}
function renderRelicsPage(){
 const target=state.party.find(p=>p.id===state.relicTarget)||state.party[0];state.relicTarget=target.id;
 const owners=new Map();for(const p of state.party)for(const uid of p.gear.relics){if(uid!=='none')owners.set(uid,p)}
 const inventory=state.relicInventory||[];
 $('#campbody').innerHTML=`<section class="panel"><div class="flex between"><div><h2>Reliquias del grupo</h2><p class="muted">Cada unidad tiene un dueño simultáneo. Para transferirla, primero hay que desequiparla.</p></div><label style="max-width:260px">Personaje<select id="relicTarget">${state.party.map(p=>`<option value="${p.id}" ${p.id===target.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div>${relicMessage?`<p class="notice" role="status">${esc(relicMessage)}</p>`:''}<h3>${esc(target.name)} · ${target.gear.relics.filter(v=>v!=='none').length}/${relicCap(target)} espacios</h3><div class="campsection">${Array.from({length:relicCap(target)},(_,i)=>{const uid=target.gear.relics[i],d=relicDefinition(uid);return `<div class="itemrow"><span>${d?d.icon+' '+esc(d.name):'Espacio disponible'}${d?` · ${esc(d.desc)}`:''}</span>${uid&&uid!=='none'?`<button data-relic-remove="${uid}">Desequipar</button>`:''}</div>`}).join('')}</div><h3 class="campsection">Inventario compartido</h3>${inventory.length?inventory.map(item=>{const d=REL[item.key],owner=owners.get(item.id);let blocked=owner&&owner.id===target.id?'':owner?'Equipar primero tras retirar de '+owner.name:equippedRelicKeys(target).includes(item.key)?'No se permiten copias duplicadas':target.gear.relics.filter(v=>v!=='none').length>=relicCap(target)?'Sin espacios libres':'';return `<article class="spell-card"><div class="flex between"><strong>${d.icon} ${esc(d.name)}</strong><span class="badge">${owner?'Equipado por '+esc(owner.name):'Disponible'}</span></div><small>${esc(d.category||'Reliquia')} · ${esc(d.desc)}</small><button data-relic-add="${item.id}" ${owner||blocked?'disabled':''}>${owner?.id===target.id?'Equipado':owner?'Desequipar primero':blocked||'Equipar'}</button></article>`}).join(''):'<p class="muted">Todavía no hay reliquias en el inventario.'}</section>`;
 $('#relicTarget').onchange=e=>{state.relicTarget=e.target.value;relicMessage='';camp()};
 document.querySelectorAll('[data-relic-add]').forEach(b=>b.onclick=()=>{const item=relicRecord(b.dataset.relicAdd);if(item&&equipRelic(target,item.id)){relicMessage='';save()}else relicMessage='No se pudo equipar: revisa los espacios, la propiedad y las copias duplicadas.';camp()});
 document.querySelectorAll('[data-relic-remove]').forEach(b=>b.onclick=()=>{if(unequipRelic(target,b.dataset.relicRemove)){relicMessage='';save()}camp()})
}
function renderBooksPage(){
 const target=state.party.find(p=>p.id===state.bookTarget)||state.party[0];state.bookTarget=target.id;
 $('#campbody').innerHTML=`<section class="panel"><div class="flex between"><div><h2>Libros y consumibles</h2><p class="muted">Los beneficios de atributos son permanentes y no se convierten en puntos de atributo libres.</p></div><label style="max-width:260px">Personaje<select id="bookTarget">${state.party.map(p=>`<option value="${p.id}" ${p.id===target.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div><div class="shopgrid">${Object.entries(BOOKS).map(([key,b])=>`<article class="shopitem"><h3>${b.icon} ${esc(b.name)} ×${state.books[key]||0}</h3><p>${esc(b.desc)}</p><small>${esc(target.name)} · ${bookResult(target,key)}</small><button data-book-use="${key}" ${(state.books[key]||0)>0?'':'disabled'}>Leer libro</button></article>`).join('')}</div></section>`;
 $('#bookTarget').onchange=e=>{state.bookTarget=e.target.value;camp()};
 document.querySelectorAll('[data-book-use]').forEach(b=>b.onclick=()=>{const key=b.dataset.bookUse;if(!state.books[key]||!confirm('¿Consumir '+BOOKS[key].name+' para '+target.name+'?\\n'+bookResult(target,key)))return;if(addBook(target,key)){progressionClamp(target);save();camp()}})
}
function renderTraitsPage(){
 const counts=traitCounts(),total=Array(ATTR.length).fill(0);
 for(const [key,count] of Object.entries(counts))for(const [i,n] of Object.entries(TRAITS[key].attrs))total[+i]+=n*count;
 const next=(state.traitChoicesGranted+1)*3;
 $('#campbody').innerHTML=`<section class="panel"><h2>Rasgos del grupo</h2><p class="muted">Se aplican a todos los personajes, incluidos los que se incorporen más adelante. Las repeticiones acumulan sus bonificaciones.</p><div class="campsection"><strong>Bonificaciones acumuladas</strong><p>${total.map((n,i)=>n?`+${n} ${ATTR[i]}`:null).filter(Boolean).join(' · ')||'Sin bonificaciones todavía'}</p><small>Próxima elección al alcanzar el nivel ${next}. Elecciones pendientes: ${state.traitChoices.length}.</small></div>${state.traitChoices.map((choice,index)=>`<div class="campsection"><h3>Elección del nivel ${choice.level}</h3><div class="shopgrid">${choice.options.map(key=>`<article class="shopitem"><h3>${esc(TRAITS[key].name)}</h3><p>${Object.entries(TRAITS[key].attrs).map(([i,n])=>'+'+n+' '+ATTR[+i]).join(' · ')}</p><button data-trait-choice="${index},${key}">Elegir</button></article>`).join('')}</div></div>`).join('')}<h3 class="campsection">Rasgos adquiridos</h3>${Object.entries(counts).length?Object.entries(counts).map(([key,count])=>`<div class="itemrow"><span>${esc(TRAITS[key].name)} ×${count}</span><small>${Object.entries(TRAITS[key].attrs).map(([i,n])=>'+'+(n*count)+' '+ATTR[+i]).join(' · ')}</small></div>`).join(''):'<p class="muted">El grupo aún no ha elegido rasgos.</p>'}</section>`;
 document.querySelectorAll('[data-trait-choice]').forEach(b=>b.onclick=()=>{const [index,key]=b.dataset.traitChoice.split(','),choice=state.traitChoices[+index];if(!choice||!choice.options.includes(key))return;state.traits.push(key);state.traitChoices.splice(+index,1);save();camp()})
}
const shopCampProgressionBase=shopCamp;
shopCamp=function(){
 shopCampProgressionBase();
 const grids=document.querySelectorAll('#campbody .shopgrid'),grid=grids[grids.length-1];if(!grid)return;
 grid.innerHTML=STORE_RELIC_KEYS.map(key=>{const r=REL[key];return `<article class="shopitem"><h3>${r.icon} ${esc(r.name)}</h3><p>${esc(r.desc)}</p><div class="flex between"><span class="gold">◈ ${r.price}</span><button data-progression-buy="${key}" ${state.gold<r.price?'disabled':''}>Comprar</button></div></article>`}).join('');
 document.querySelectorAll('[data-progression-buy]').forEach(b=>b.onclick=()=>{const r=REL[b.dataset.progressionBuy];if(!r?.store||state.gold<r.price||!['camp','victory','won','lost'].includes(state.phase))return;state.gold-=r.price;addRelic(b.dataset.progressionBuy);save();camp()})
};
const campProgression=camp;
camp=function(){
 const custom=['relics','books','traits'].includes(campTab);
 if(custom){const old=campTab;campTab='journal';campProgression();campTab=old;addProgressionTabs();progressionCampPage();relabelSkillPointText($('#app'));return}
 campProgression();addProgressionTabs();
 if(state.lastReward&&['victory','won'].includes(state.phase)){
  const card=`<section class="panel" style="margin:12px auto;max-width:1120px"><div class="eyebrow">Recompensa de combate</div><h2>${state.lastReward.icon} ${esc(state.lastReward.name)}</h2><p>${esc(state.lastReward.desc)}</p><small>${state.lastReward.category==='relic'?'Reliquia añadida al inventario compartido.':'Libro añadido al inventario compartido.'}</small></section>`;
  $('#app .hero')?.insertAdjacentHTML('afterend',card)
 }
 relabelSkillPointText($('#app'))
};
result=camp;
function gearControls(p){
 const equipped=equippedRelicDefs(p);
 return `<small>Fuerza: mejoras hasta +${equipCap(p)} por pieza.</small>${['weapon','armor'].map(k=>`<div class="itemrow"><span>${k==='weapon'?'Arma':'Armadura'} +${equipLv(p,k)}</span><button data-gearup="${p.id},${k}" ${canUpgrade(p,k)?'':'disabled'}>Mejorar · ${gearPrice(p,k)} ◈</button></div>`).join('')}<h3 class="campsection">Reliquias (${equipped.length}/${relicCap(p)})</h3><small>${equipped.map(r=>r.icon+' '+r.name).join(' · ')||'Ninguna equipada'}</small><button class="smallbtn" data-open-relics>Administrar reliquias</button>`
}
const partyCampProgression=partyCamp;
partyCamp=function(...args){partyCampProgression(...args);document.querySelectorAll('[data-open-relics]').forEach(b=>b.onclick=()=>{campTab='relics';camp()})};
const setupProgressionBase=setup;
function relabelSkillPointText(root){
 if(!root)return;
 if(root.nodeType===3){root.nodeValue=root.nodeValue.replace(/Sabiduría/g,'Puntos de habilidad').replace(/sabiduría/g,'puntos de habilidad').replace(/La Puntos de habilidad no gastada se conserva/g,'Los puntos de habilidad no gastados se conservan').replace(/La Puntos de habilidad \(([^)]+)\) permite/g,'Los puntos de habilidad ($1) permiten').replace(/(\d+) Puntos de habilidad/g,'$1 puntos de habilidad').replace(/ · (\d+) S\b/g,' · $1 PA');return}
 for(const child of Array.from(root.childNodes||[]))relabelSkillPointText(child)
}
setup=function(...args){setupProgressionBase(...args);relabelSkillPointText($('#app'))};
const renderProgressionBase=render;
render=function(...args){
 renderProgressionBase(...args);
 relabelSkillPointText($('#app'));
 if(mode==='battle'){
  const p=current(),button=$('[data-skill="relicDrain"]');
  if(button&&p){button.disabled=!canUseBeggarCore(p);button.title=button.disabled?'Ya se usó en este combate':''}
 }
};
const rulesProgressionBase=rules;
rules=function(...args){rulesProgressionBase(...args);relabelSkillPointText($('#app'))};
const validImportProgressionBase=validImport;
validImport=function(x){
 if(!x||!Array.isArray(x.party))return false;
 const candidate=JSON.parse(JSON.stringify(x));
 if(candidate.progressionVersion===1){
  const records=new Map((candidate.relicInventory||[]).map(r=>[r.id,r]));
  for(const p of candidate.party)if(p.gear?.relics)p.gear.relics=p.gear.relics.map(uid=>records.get(uid)?.key||uid);
 }
 const previous=state;state=candidate;
 let valid=false;try{valid=validImportProgressionBase(candidate)}finally{state=previous}
 if(!valid)return false;
 if(x.progressionVersion!==undefined&&x.progressionVersion!==1)return false;
 if(x.progressionVersion===1){
  if(!Array.isArray(x.relicInventory)||!x.books||!Array.isArray(x.traits)||!Array.isArray(x.traitChoices)||!Array.isArray(x.resolvedEncounters))return false;
  const ids=new Set(),owners=new Set();
  for(const r of x.relicInventory){if(!r||typeof r.id!=='string'||!Object.hasOwn(REL,r.key)||r.key==='none'||ids.has(r.id))return false;ids.add(r.id)}
  for(const p of x.party){
   if(!Array.isArray(p.bookAttrs)||p.bookAttrs.length!==ATTR.length||!p.bookAttrs.every(n=>Number.isSafeInteger(n)&&n>=0))return false;
   for(const uid of p.gear?.relics||[]){if(uid==='none')continue;if(!ids.has(uid)||owners.has(uid))return false;owners.add(uid)}
  }
  if(Object.keys(BOOKS).some(k=>!Number.isSafeInteger(x.books[k]||0)||(x.books[k]||0)<0))return false;
  if(!x.traits.every(k=>Object.hasOwn(TRAITS,k)))return false;
  if(!x.traitChoices.every(c=>Number.isInteger(c.level)&&Array.isArray(c.options)&&c.options.length===3&&new Set(c.options).size===3&&c.options.every(k=>Object.hasOwn(TRAITS,k))))return false;
 }
 return true
};

function startApp(){$('#rulesBtn').onclick=()=>{if(mode==='rules'){if(lastMode==='setup')setup();else render()}else rules()};$('#homeBtn').onclick=()=>{if(state)save();setup()};setup();}

export { startApp };
