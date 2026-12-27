module.exports=function combatContextEquivalence(){
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const shape=Object.keys(combatClassContext).sort().map(key=>{
  const descriptor=Object.getOwnPropertyDescriptor(combatClassContext,key);
  return [key,typeof combatClassContext[key],!!descriptor.get,!!descriptor.set,descriptor.configurable,descriptor.enumerable];
 });
 const hash=crypto.createHash('sha256').update(JSON.stringify(shape)).digest('hex');
 assert.equal(shape.length,542);
 assert.equal(hash,'f496c1f046e24fe08553bb93a55003a144fbc6f82279fd8e9c248e2798d5f47f');
 console.log('EQUIVALENCIA75',shape.length,hash);
};
