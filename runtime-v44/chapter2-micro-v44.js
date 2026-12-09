/* Wednesday: four small actions tied to the visible painting, not the viewport. */
(() => {
 'use strict';
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 // 1672 × 941 Wednesday plates. The registration includes a feather margin
 // around the painted joint, not unrelated faces or scenery.
 const shots={
  c3break:['story-v42-stair-phone.webp',1672,941,'look',879,176,122,132,580,-1],
  c3run:['story-v41-wed-run-retake.webp',1672,941,'roll',617,687,73,74,350,-1],
  c3pay:['story-v41-wed-heard-voice.webp',1672,941,'listen',1056,215,129,138,610,1],
  c3after:['story-v41-wed-arrive-bag-retake.webp',1672,941,'bag',795,749,111,115,610,1]
 };
 let owned=null,last=null;
 const first=v=>v.split(/,(?![^()]*\))/)[0].trim();
 const unit=(v,b)=>v.endsWith('%')?parseFloat(v)*b/100:v.endsWith('px')||v==='0'?parseFloat(v):NaN;
 // Chromium keeps min()/max()/clamp() in computed background-size on
 // the Tuesday mobile goal plate, including its percentage.
 const length=(v,b)=>{
  const mixed=v.match(/^calc\((-?[\d.]+)% ([+-]) ([\d.]+)px\)$/);
  if(mixed)return Number(mixed[1])*b/100+(mixed[2]==='-'?-1:1)*Number(mixed[3]);
  const fn=v.match(/^(min|max|clamp)\((.*)\)$/);
  if(!fn)return unit(v,b);
  const values=fn[2].split(/,(?![^()]*\))/).map(x=>length(x.trim(),b));
  if(!values.length||!values.every(Number.isFinite))return NaN;
  if(fn[1]==='clamp')return values.length===3?Math.max(values[0],Math.min(values[1],values[2])):NaN;
  return (fn[1]==='min'?Math.min:Math.max)(...values);
 };
 const pos=(v,b)=>v==='center'?b/2:v==='top'||v==='left'?0:v==='right'||v==='bottom'?b:length(v,b);
 function geometry(plate,css,iw,ih){
  const w=plate.clientWidth,h=plate.clientHeight;
  const [a,b='auto']=first(css.backgroundSize).split(/\s+(?![^()]*\))/);
  let u,v;
  if(a==='contain'||a==='cover'){
   const scale=(a==='cover'?Math.max:Math.min)(w/iw,h/ih);
   u=iw*scale;v=ih*scale;
  }else if(a==='auto'&&b==='auto'){u=iw;v=ih;}
  else{
   u=length(a,w);v=length(b,h);
   if(a==='auto')u=v*iw/ih;
   if(b==='auto')v=u*ih/iw;
  }
  const left=pos(first(css.backgroundPositionX),w-u),top=pos(first(css.backgroundPositionY),h-v);
  return [u,v,left,top].every(Number.isFinite)&&u>0&&v>0?{u,v,left,top,sx:u/iw,sy:v/ih,w,h}:null;
 }
 function clear(){
  if(!owned)return;
  clearTimeout(owned.timer);owned.mark.remove();owned=null;
 }
 function stop(){clear();last=null;}
 const px=v=>v+'px';
 function play(plate,node,{quiet=false}={}){
  if(!Object.hasOwn(shots,node)||quiet||mq.matches||document.hidden||!plate?.classList.contains('active')||
    plate.hasAttribute('data-plate-fallback'))return false;
  if(last?.plate===plate&&last.node===node)return false;
  const [file,iw,ih,kind,x,y,w,h,duration,dir]=shots[node],css=getComputedStyle(plate),url=first(css.backgroundImage);
  if(url.match(/^url\(["']?(?:[^"')]*\/)?([^\/"')]+)["']?\)$/)?.[1]!==file)return false;
  const p=geometry(plate,css,iw,ih);if(!p)return false;
  const bx=x*p.sx,by=y*p.sy,l=p.left+bx,t=p.top+by,r=l+w*p.sx,b=t+h*p.sy;
  const visibleW=Math.min(p.w,r)-Math.max(0,l),visibleH=Math.min(p.h,b)-Math.max(0,t);
  if(visibleW<Math.max(8,(r-l)*.65)||visibleH<Math.max(8,(b-t)*.65))return false;
  const travel=Math.min(70,108*p.sx,p.w-r-5);
  if(kind==='roll'&&(travel<17||l<5||b>p.h))return false;
  clear();last={plate,node};
  const mark=document.createElement('span');
  mark.className='chapter2-micro-v44';mark.dataset.kind=kind;mark.dataset.node=node;mark.setAttribute('aria-hidden','true');
  Object.assign(mark.style,{left:px(l),top:px(t),width:px(r-l),height:px(b-t)});
  mark.style.setProperty('--ch2-image',url);
  mark.style.setProperty('--ch2-size',px(p.u)+' '+px(p.v));
  mark.style.setProperty('--ch2-offset',px(-bx)+' '+px(-by));
  mark.style.setProperty('--ch2-duration',duration+'ms');
  mark.style.setProperty('--ch2-direction',dir);
  if(kind==='roll'){
   // Turf for the ball-sized hole is sampled from the same lit stripe, upstream
   // of the painted speed line. The one ball repeats the authored source pixels.
   mark.style.setProperty('--ch2-turf',px(-bx-221*p.sx)+' '+px(-by));
   mark.style.setProperty('--ch2-travel',px(travel));
  }
  plate.appendChild(mark);
  const run={mark,timer:0};owned=run;
  // The roll swaps from animated to painted exactly when the CSS mount finishes.
  const finish=()=>{if(owned===run)clear();};
  if(kind==='roll')mark.addEventListener('animationend',finish,{once:true});
  run.timer=setTimeout(finish,duration+42);
  return true;
 }
 mq.addEventListener?.('change',clear);
 window.addEventListener('resize',clear,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 window.Chapter2MicroV44=Object.freeze({play,stop});
})();
