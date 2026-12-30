export class Shell {
  page=0; pages=1; scene='';
  constructor(){
    this.root=document.querySelector('#app');
    this.frame=document.querySelector('#window');
    this.tools=document.querySelector('#controls');
    document.querySelector('#prevPage').onclick=()=>this.go(this.page-1);
    document.querySelector('#nextPage').onclick=()=>this.go(this.page+1);
    this.root.addEventListener('focusin',e=>{
      const x=e.target.getBoundingClientRect().left-this.frame.getBoundingClientRect().left;
      this.go(this.page+Math.floor((x+2)/this.stride()));
    });
    new ResizeObserver(()=>this.measure()).observe(this.frame);
    new MutationObserver(()=>this.measure()).observe(this.root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','open']});
    const resize=()=>document.documentElement.style.setProperty('--visible-height',`${window.visualViewport?.height||innerHeight}px`);
    window.visualViewport?.addEventListener('resize',()=>{resize();requestAnimationFrame(()=>{const el=document.activeElement;
      if(this.root.contains(el)&&el.matches('input,select')){const x=el.getBoundingClientRect().left-this.frame.getBoundingClientRect().left;this.go(this.page+Math.floor((x+2)/this.stride()));}
    })});resize();
  }
  stride(){return this.frame.clientWidth+parseFloat(getComputedStyle(this.root).columnGap);}
  measure(){this.pages=Math.max(1,Math.ceil((this.root.scrollWidth-this.frame.clientWidth-1)/this.stride())+1);this.go(this.page);}
  go(n){this.page=Math.min(this.pages-1,Math.max(0,n));this.root.style.setProperty('--offset',`${-this.page*this.stride()}px`);
    document.querySelector('#prevPage').disabled=!this.page;document.querySelector('#nextPage').disabled=this.page>=this.pages-1;
    document.querySelector('#folio').textContent=`Página ${this.page+1} de ${this.pages}`;
    const footer=document.querySelector('#console > footer');if(footer)footer.hidden=this.pages<=1;}
  show(key,context,buttons=[]){
    if(key!==this.scene){this.page=0;this.scene=key;}
    document.querySelector('#context').textContent=context;
    this.tools.replaceChildren();this.tools.hidden=!buttons.length;
    const tabs=buttons.filter(([, ,pressed])=>pressed!==undefined);
    if(this.frame.clientWidth<350&&tabs.length>1){
      const select=document.createElement('select');select.style.width='auto';select.setAttribute('aria-label','Vista de combate');
      tabs.forEach(([label,,pressed],i)=>select.add(new Option(label,String(i),false,pressed)));
      select.onchange=()=>tabs[+select.value][1]();this.tools.append(select);
      buttons=buttons.filter(([, ,pressed])=>pressed===undefined);
    }
    for(const [label,click,pressed] of buttons){const b=document.createElement('button');b.textContent=label;b.onclick=click;
      if(pressed!==undefined)b.setAttribute('aria-pressed',pressed);this.tools.append(b);}
    this.measure();
  }
  report(text){const el=document.querySelector('#message');el.hidden=!text;el.textContent=text;}
}
