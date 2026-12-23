export function fixture() {
  const calls = [];
  let confirmed = false;
  const nodes = new Map();
  function node() {
    return new Proxy({innerHTML:'',style:{},dataset:{},childNodes:[],
      querySelectorAll:()=>[],querySelector:()=>node(),
      classList:{add(){},remove(){},toggle(){}}}, {
      get(o,k) {
        if(k==='parentNode'||k==='parentElement')return node();
        return o[k]??(()=>{});
      }
    });
  }
  const document = {
    createElement:node,
    querySelector:k=>{if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},
    querySelectorAll:()=>[]
  };
  const platform = {
    document,window:{innerWidth:1000},
    getStorage:()=>({getItem:()=>null,setItem(){}}),
    makeId:()=> 'test-campaign',
    confirm:()=>confirmed,alert:message=>calls.push(message),
    schedule:()=>1,cancelSchedule(){},download(){}
  };
  let library, creator;
  const services = {
    shell:{page:0,show(){},go(){},report(){},tools:{append(){}}},
    battle:{reset(){},show(){},run(game,actor,label,action,refresh){action();refresh()}},
    combat:{checkpoint(){},actor(){},label(){},impact(){}},busy:()=>false,
    creator:{hero:0,reset(){},show(options){creator=options}},
    repo:{write(id,game,title){calls.push([id,structuredClone(game),title])}},library(options){library=options}
  };
  return {platform,services,calls,document,
    acceptExit:()=>{confirmed=true},get library(){return library},get creator(){return creator}};
}
