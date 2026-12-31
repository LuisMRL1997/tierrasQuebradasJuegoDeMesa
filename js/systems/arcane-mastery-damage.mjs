import {damageProfile} from './damage-balance.mjs';

// Maestría: solo el primer impacto de una habilidad individual del turno.
// No se concede al Místico a menos que tenga Adaptación de Arcano.
export function withArcaneMastery(context,p,key,normal,defense=0) {
  const eligible=p?.cls==='arcanista'&&
    (!p.ecoBorrowing||context.adapted?.(p)==='arcanista')&&
    context.ARC?.[key]?.[1]==='enemy'&&key!=='acOmni'&&
    !context.isArea58?.(p,key);
  if(!eligible||p.talTurn?.acMasteryUsed)return {total:normal,defense};
  const direct=Math.floor(Math.max(0,context.effectiveAttr(p,8)||0)/3);
  if(!direct)return {total:normal,defense};
  (p.talTurn??={}).acMasteryUsed=true;
  const profile=damageProfile(defense);
  profile.direct=(profile.direct||0)+direct;
  return {total:normal+direct,defense:profile};
}
