import {specializationAttributeBonus} from './baryon-affinity.mjs';
export {createTalentFamily,createCharacterRuleDefinitions} from '../data/character-rule-definitions.mjs';

// Las especializaciones y talentos de clase se instalan una vez por sesión.
// Rango que hay que tener antes: «Talento III» pide el II y «Talento II» el I.
export function previousTalentRank(key) {
  const rank = Number(key.match(/[2-5]$/)?.[0]);
  if (!rank) return undefined;
  return key.slice(0, -1) + (rank > 2 ? rank - 1 : '');
}

export function createCharacterTalents(context,systems,rules) {
  const {rulesBaryon,fireBaryon,airBaryon,waterBaryon,earthBaryon,wildBaryon,
    normalityBaryon,distortionBaryon,tempestBaryon,techniquesEther,rulesArcane,echoBorrowing}=systems;
  function baseOptions(p) {
    if(p.cls==='encantador')return context.TALENT_GROUPS.encantador.options;
    if(p.cls==='barbaro')return context.TALENT_GROUPS.barbaro.options;
    if(p.cls!=='aruspice')return [];
    const RT=context.RT;
    return Object.keys(RT).flatMap(k=>RT[k].slice(1).flatMap((description,i)=>
      description?[i===0?k:k+(i+1)]:[]));
  }

  function baseCanTalent(p,k) {
    const {hasTalent}=context;
    if(k.startsWith('enFeedback')&&!hasTalent(p,'enRapid'))return false;
    if(k==='ecoSwap'&&!(0,context.ready29)(p))return false;
    if(k==='baScavenge4'&&!hasTalent(p,'baScavenge3'))return false;
    if(/^radFortitude[45]$/.test(k)&&!hasTalent(p,'radFortitude'+(Number(k.at(-1))-1)))return false;
    return talentOptions(p).includes(k)&&!hasTalent(p,k)&&
      (!k.endsWith('2')||hasTalent(p,k.slice(0,-1)))&&
      (!k.endsWith('3')||hasTalent(p,k.slice(0,-1)+'2'));
  }

  function baseInitialTalent(p) {
    return p.talents?.[0]!=='enFeedback'&&p.talents?.[0]!=='ecoSwap'&&p.talents?.length===1&&
      talentOptions(p).includes(p.talents[0])&&!/[2345]$/.test(p.talents[0]);
  }

  const affinityOptions=delegate=>function(p) {
    const a=delegate(p);
    if(p.cls==='conjurador'&&(0,context.specs)(p).length&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p))a.push('cjAdapt','cjAdapt2','cjAdapt3');
    return [...new Set(a)];
  };
  const compose=(base,layers)=>layers.reduce((delegate,layer)=>layer(delegate),base);
  const talentOptions=compose(baseOptions,[
    rulesBaryon.prevTalentOptionsCJLayer,fireBaryon.fireOptionsLayer,airBaryon.airOptionsLayer,
    waterBaryon.waterOptionsLayer,earthBaryon.earthOptionsLayer,wildBaryon.wildOptsLayer,
    normalityBaryon.normOptionsLayer,distortionBaryon.distOptionsLayer,tempestBaryon.stormTalentOptionsLayer,
    techniquesEther.evTalOptionsLayer,rulesArcane.talentOptionsLayer,affinityOptions,echoBorrowing.talentOptionsLayer
  ]);
  const levelMet=(p,k)=>rules?.levelMet(p,'talent',k)??true;
  const eligibleTalent=compose(baseCanTalent,[
    rulesBaryon.prevCanTalentCJLayer,fireBaryon.fireTalentCheckLayer,airBaryon.airTalentCheckLayer,
    waterBaryon.waterTalentCheckLayer,earthBaryon.earthTalentCheckLayer,wildBaryon.wildTalCheckLayer,
    normalityBaryon.normTalentLayer,distortionBaryon.distTalentLayer,tempestBaryon.stormCanTalentLayer
  ]);
  const canTalent=(p,k)=>eligibleTalent(p,k)&&levelMet(p,k);
  const eligibleInitial=rulesBaryon.prevInitialCJLayer(baseInitialTalent);
  const initialTalent=p=>eligibleInitial(p)&&levelMet(p,p.talents[0]);
  const validSpecs=compose(rulesBaryon.validSpecs,[distortionBaryon.distSpecsLayer,tempestBaryon.stormSpecsLayer]);

  const cjAdaptBonus = specializationAttributeBonus;

  return {talentOptions,canTalent,initialTalent,validSpecs,cjAdaptBonus};
}
