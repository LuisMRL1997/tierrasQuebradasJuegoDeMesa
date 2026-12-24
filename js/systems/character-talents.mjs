// El catálogo de familias se genera a partir de las entradas históricas.
export function createTalentFamily(TAL) {
  return keys=>Object.fromEntries(keys.map(k=>[
    k,[TAL[k][0].replace(/ I$/,''),TAL[k][1],TAL[k+'2']?.[1],TAL[k+'3']?.[1]]
  ]));
}

// Las especializaciones y talentos de clase se instalan una vez por sesión.
export function createCharacterTalents(context,systems) {
  const {rulesBaryon,fireBaryon,airBaryon,waterBaryon,earthBaryon,wildBaryon,
    normalityBaryon,distortionBaryon,tempestBaryon,techniquesEther,rulesArcane,echoBorrowing}=systems;
  function baseOptions(p) {
    if(p.cls==='encantador')return context.TALENT_GROUPS.encantador.options;
    if(p.cls==='barbaro')return context.TALENT_GROUPS.barbaro.options;
    if(p.cls!=='aruspice')return [];
    const RT=context.RT;
    return Object.keys(RT).flatMap(k=>RT[k][3]?[k,k+'2',k+'3']:RT[k][2]?[k,k+'2']:[k]);
  }

  function baseCanTalent(p,k) {
    const {hasTalent}=context;
    if(k.startsWith('enFeedback')&&!hasTalent(p,'enRapid'))return false;
    if(k==='ecoSwap'&&!(0,context.ready29)(p))return false;
    if(k==='baScavenge4'&&!hasTalent(p,'baScavenge3'))return false;
    return talentOptions(p).includes(k)&&!hasTalent(p,k)&&
      (!k.endsWith('2')||hasTalent(p,k.slice(0,-1)))&&
      (!k.endsWith('3')||hasTalent(p,k.slice(0,-1)+'2'));
  }

  function baseInitialTalent(p) {
    return p.talents?.[0]!=='enFeedback'&&p.talents?.[0]!=='ecoSwap'&&p.talents?.length===1&&
      talentOptions(p).includes(p.talents[0])&&!/[234]$/.test(p.talents[0]);
  }

  const affinityOptions=delegate=>function(p) {
    const a=delegate(p);
    if(p.cls==='conjurador'&&(0,context.specs)(p).length&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p))a.push('cjAdapt');
    return [...new Set(a)];
  };
  const compose=(base,layers)=>layers.reduce((delegate,layer)=>layer(delegate),base);
  const talentOptions=compose(baseOptions,[
    rulesBaryon.prevTalentOptionsCJLayer,fireBaryon.fireOptionsLayer,airBaryon.airOptionsLayer,
    waterBaryon.waterOptionsLayer,earthBaryon.earthOptionsLayer,wildBaryon.wildOptsLayer,
    normalityBaryon.normOptionsLayer,distortionBaryon.distOptionsLayer,tempestBaryon.stormTalentOptionsLayer,
    techniquesEther.evTalOptionsLayer,rulesArcane.talentOptionsLayer,affinityOptions,echoBorrowing.talentOptionsLayer
  ]);
  const canTalent=compose(baseCanTalent,[
    rulesBaryon.prevCanTalentCJLayer,fireBaryon.fireTalentCheckLayer,airBaryon.airTalentCheckLayer,
    waterBaryon.waterTalentCheckLayer,earthBaryon.earthTalentCheckLayer,wildBaryon.wildTalCheckLayer,
    normalityBaryon.normTalentLayer,distortionBaryon.distTalentLayer,tempestBaryon.stormCanTalentLayer
  ]);
  const initialTalent=rulesBaryon.prevInitialCJLayer(baseInitialTalent);
  const validSpecs=compose(rulesBaryon.validSpecs,[distortionBaryon.distSpecsLayer,tempestBaryon.stormSpecsLayer]);

  function cjAdaptBonus(p) {
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'cjAdapt')?
      [0,2,5,9][Math.min(3,(0,context.specs)(p).length)]+((0,context.hasTalent)(p,'tempestSpec')?5:0):0;
  }

  return {talentOptions,canTalent,initialTalent,validSpecs,cjAdaptBonus};
}
