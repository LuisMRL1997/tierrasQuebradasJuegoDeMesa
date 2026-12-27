// Contrato público de la sesión. No depende del navegador ni de catálogos.
export function createGameApi(context) {
  const inBattle = () => context.state?.phase === "battle" && context.mode === "battle";
  const onBoard = (x,y) => Number.isInteger(x) && Number.isInteger(y) && x>=0 && x<10 && y>=0 && y<10;
  const canTarget = (x,y) => Boolean(inBattle() && onBoard(x,y) && context.current() && context.valid(context.current(),context.selected,x,y));
  return Object.freeze({
    mount: context.startApp,
    snapshot: () => context.state ? structuredClone(context.state) : null,
    status: () => ({mode:context.mode, selected:context.selected, creating:context.creating}),
    refresh: () => context.render(),
    save: () => context.state ? context.save() : false,
    selectAction: key => {
      if(!inBattle() || typeof key !== 'string') return false;
      const p=context.current();
      if(!context.alive(p) || !context.skillDef(p,key) || !context.canUseSkill(p,key)) return false;
      context.selectBattleAction(key);
      return true;
    },
    canTarget,
    act: (x,y) => {if(inBattle() && onBoard(x,y))return context.act(x,y)},
    endTurn: () => {if(inBattle())return context.endTurn()}
  });
}
