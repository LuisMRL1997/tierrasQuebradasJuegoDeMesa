// Las teclas de acción quedan fuera del texto paginado: confirmar o cancelar siempre está al alcance.
export function showDialog(title,text,buttons,cancel){
  const d=document.querySelector('#duel'),body=d.querySelector('#duelBody'),keys=d.querySelector('#duelKeys');
  const heading=document.createElement('h2'),area=document.createElement('div'),copy=document.createElement('p');
  const nav=document.createElement('nav'),prev=document.createElement('button'),next=document.createElement('button'),count=document.createElement('span');
  heading.id='duelTitle';heading.textContent=title;d.setAttribute('aria-labelledby',heading.id);
  area.className='duel-copy';copy.textContent=text;area.append(copy);body.replaceChildren(heading,area,nav);
  prev.textContent='←';next.textContent='→';prev.setAttribute('aria-label','Texto anterior');next.setAttribute('aria-label','Texto siguiente');
  nav.append(prev,count,next);keys.replaceChildren();
  for(const [label,fn] of buttons){const b=document.createElement('button');b.textContent=label;b.onclick=fn;keys.append(b);}
  d.oncancel=e=>{e.preventDefault();cancel()};if(!d.open)d.showModal();
  let page=0;
  const layout=()=>{
    const width=area.clientWidth;if(!width)return;
    const pages=Math.max(1,Math.ceil((copy.scrollWidth-1)/width));page=Math.min(Math.max(0,page),pages-1);
    prev.disabled=page===0;next.disabled=page===pages-1;count.textContent=`Texto ${page+1}/${pages}`;
    nav.style.visibility=pages>1?'visible':'hidden';copy.style.left=`${-page*width}px`;
  };
  prev.onclick=()=>{page--;layout()};next.onclick=()=>{page++;layout()};
  d._textObserver?.disconnect();d._textObserver=new ResizeObserver(layout);d._textObserver.observe(area);
  d.onclose=()=>{if(!d.open)d._textObserver?.disconnect()};
  layout();
}
