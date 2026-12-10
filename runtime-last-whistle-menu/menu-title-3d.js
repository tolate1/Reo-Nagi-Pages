/* Only the title menu uses these assets. Story saves and cover layers are separate. */
(() => {
 'use strict';
 const styles=[
  {id:'iron',name:'IRON'},
  {id:'ultra',name:'ULTRA'},
  {id:'sword',name:'SWORD'}
 ];
 const key='second-place:last-whistle:title-imagegen:v1';
 const assetURL=id=>'assets/title-imagegen/'+id+'.webp?v=1';
 const byId=id=>styles.findIndex(x=>x.id===id);
 let current=0;
 try{current=Math.max(0,byId(localStorage.getItem(key)));}catch{}
 const frames=new Map();
 function preload(id){
  if(frames.has(id))return frames.get(id);
  const img=new Image();
  img.className='title-3d-art';img.alt='';img.setAttribute('aria-hidden','true');
  img.decoding='async';img.src=assetURL(id);
  const decoded=img.decode().then(()=>img,err=>{frames.delete(id);throw err;});
  frames.set(id,decoded);
  return decoded;
 }
 function mount(sheet){
  if(sheet.dataset.kind!=='title')return;
  const title=sheet.querySelector('h1'),eyebrow=sheet.querySelector('.eyebrow');
  if(!title||!eyebrow)return;
  const overlay=document.getElementById('overlay');
  if(!overlay.querySelector('.menu-whistle-prop')){
   const prop=new Image();prop.className='menu-whistle-prop';prop.alt='';prop.setAttribute('aria-hidden','true');
   prop.decoding='async';prop.src='assets/title-compare/whistle.webp';overlay.append(prop);
  }
  eyebrow.textContent='ПОСЛЕДНИЙ СВИСТОК';
  title.setAttribute('aria-label','SECOND PLACE');
  title.classList.add('title-3d-heading');
  const fallback=document.createElement('span');
  fallback.className='title-3d-fallback';fallback.textContent=title.textContent.replace(/\s+/g,' ').trim();
  title.replaceChildren(fallback);
  const bar=document.createElement('div');bar.className='title-3d-brand';
  eyebrow.before(bar);bar.append(eyebrow);
  const picker=document.createElement('button');picker.type='button';picker.className='title-3d-picker';
  const swatch=document.createElement('span');swatch.className='title-3d-swatch';swatch.setAttribute('aria-hidden','true');
  const caption=document.createElement('span');
 const arrow=document.createElement('span');arrow.className='title-3d-arrow';arrow.setAttribute('aria-hidden','true');
  const status=document.createElement('span');status.className='title-3d-status';status.setAttribute('role','status');
  picker.append(swatch,caption,arrow);bar.append(picker,status);
  let desired=current,sequence=0;
  function label(style){
   caption.textContent=style.name;
   picker.setAttribute('aria-label','Стиль логотипа: '+style.name+'. Переключить стиль');
   picker.title='Следующий стиль логотипа';
  }
  label(styles[desired]);
  async function show(index,user=false){
   const ticket=++sequence,style=styles[index];
   try{
    const img=await preload(style.id);
    if(ticket!==sequence||!title.isConnected)return;
    const prev=title.querySelector('.title-3d-art');if(prev!==img){prev?.remove();title.append(img);}
    title.dataset.material=style.id;
    current=index;label(style);
    if(user){
     status.textContent='Стиль логотипа: '+style.name;
     try{localStorage.setItem(key,style.id);}catch{}
    }
    void preload(styles[(index+1)%styles.length].id).catch(()=>{});
   }catch{
    if(ticket!==sequence||!title.isConnected)return;
    desired=current;
    if(user)status.textContent='Этот стиль не удалось загрузить.';
    if(!title.dataset.material&&index!==0){desired=0;void show(0);}
   }
  }
  picker.addEventListener('click',()=>{desired=(desired+1)%styles.length;void show(desired,true);});
  void show(desired);
 }
 window.WHISTLE_TITLE={mount};
})();
