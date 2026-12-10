'use strict';
const $=id=>document.getElementById(id);
const story=window.WHISTLE_STORY;
const finale=window.WHISTLE_FINALE;
const chapterStops=[7,15,22,29,36];
const chapterCards=[
 ['Второе место','Среда начнётся по-разному в зависимости от того, как вы попрощались у окна.',firstWed],
 ['Чужая связка','Кирита обещал показать Баро оригинал после субботнего матча.',firstSat],
 ['Не жди меня','Наги и Рео договорились встретиться у будки после матча.',firstNight],
 ['Последний свисток','Дверь осталась закрыта. Бачиру и Кунигами ещё ищут.',()=>firstVoices(true)],
 ['Чужие голоса','Выбор на пороге сохранён. В шестой главе продолжится именно твоя ветка.',firstFinale],
];
const plates=['classroom','envelope','bottle','night','classroom','gate','stairs','window','wed-morning','wed-stairs','wed-wide','wed-ball','wed-sideline','wed-window','wed-speaker','wed-kirita','sat-bed','sat-kiosk','sat-drill','sat-tap','sat-wall','sat-service','sat-entry',...story.slice(23).map(x=>x.art)];
const key='second-place:last-whistle:chapter-1:v1';
const baseFlags=()=>({reo_open:0,reo_saw_screenshot:null,wed_morning:null,clue_time:false,isagi_openness:0,reo_thu16:false,reo_thu:null,isagi_thu:null,wed_play:null,wed_bond:null,isagi_witness:null,copy_verified:false,night_phone:null,tue_can:null,stairs_response:null,sat_kiosk:null,sat_response:null,sat_closeness:null,key_observed:false,kirita_meeting:false,night_play:null,bench_lead:null,night_statement:null,baro_trust:0,public_blame:false,isagi_slip:false,arai_record_id:null,blackout_seen:false,phrase_context:false,empty_hook_seen:false,replay_seen:false,clip_contradicted:false,missing_reported:false,door_left_shut:false,loop_witness:false,kunigami_seen:false,voice_reaction:null,night_relationship:0,arai_dates_seen:false,evidence_corroborated:false,baro_talk:null,tozawa_detail:false,original_found:false,obstruction_admitted:false,original_custody:null,exit_focus:null,group_held:null,blame_persists:false,isolated_exit:false,evidence_original:false,ending_variant:null,dawn_choice:null,blame_correction:null,investigation_focus:null,kirita_followup:null,search_lead:null});
const initial=()=>({s:0,p:0,log:[],rewind:[],flags:baseFlags(),end:false,chapterBreak:false});
const validPos=(s,p)=>Number.isInteger(s)&&s>=0&&s<story.length&&Number.isInteger(p)&&p>=0&&p<story[s].steps.length;
function validReading(v){
 if(!v||!validPos(v.s,v.p)||typeof v.answered!=='boolean'||![145,175,195,223,325].includes(v.profile)||
   !Number.isInteger(v.page)||v.page<0||v.page>50||!Number.isInteger(v.offset)||v.offset<0||v.offset>2200)return null;
 return {s:v.s,p:v.p,answered:v.answered,profile:v.profile,page:v.page,offset:v.offset};
}
function normalize(a){
 if(!a||!validPos(a.s,a.p)||!a.flags||!Array.isArray(a.log)||!Array.isArray(a.rewind)||a.log.length>600||a.rewind.length>600)return null;
 if(!a.log.every(x=>typeof x?.who==='string'&&typeof x.text==='string'&&x.text.length<2200))return null;
 if(!a.rewind.every(x=>x&&validPos(x.s,x.p)&&Number.isInteger(x.count)&&x.count>=0&&x.count<=a.log.length&&x.flags))return null;
 const whitelist=f=>Object.fromEntries(Object.entries(baseFlags()).map(([k,v])=>[k,Object.hasOwn(f,k)&&['string','number','boolean'].includes(typeof f[k])?f[k]:v]));
 const isOldEnd=chapterStops.includes(a.s)&&Boolean(a.end);
 return {s:a.s,p:a.p,log:a.log,rewind:a.rewind.map(x=>({...x,reading:validReading(x.reading),flags:whitelist(x.flags)})),flags:whitelist(a.flags),page:Number.isInteger(a.page)&&a.page>=0?Math.min(50,a.page):0,answer:typeof a.answer==='string'?a.answer.slice(0,2000):null,reading:validReading(a.reading),end:!isOldEnd&&Boolean(a.end),chapterBreak:isOldEnd||Boolean(a.chapterBreak)};
}
const parse=()=>{try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return null}};
let state=parse()||initial(),live=false,still=false,art='',artSeq=0,page=state.page||0;
let goalClock=null;
try{still=localStorage.getItem(key+':still')==='1'}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function motion(){if(still){clearGoalFx();stopDrillMotion();stopFolderMotion();stopPassMotion();for(const a of $('gate-prop').getAnimations({subtree:true}))a.cancel();for(const a of $('scene-fx').getAnimations({subtree:true}))a.cancel()}document.body.classList.toggle('still',still);$('motion').setAttribute('aria-pressed',String(still));$('motion').querySelector('span').textContent=still?'Без движения':'Движение'}
motion();
$('motion').onclick=()=>{still=!still;motion();try{localStorage.setItem(key+':still',still?'1':'0')}catch{}};
const cache=new Map();
const likenessPlates=new Set(['night-touchline','end-dawn','voices-water','end-hands']);
const nextBeats={
 0:['class-no-can','class-set','class-lift','class-napkin','class-note-take','class-note-read'],1:['fix-letter-hold','fix-letter-write','fix-letter-return','fix-letter-turn','fix-letter-gone'],2:['bottle-pre','bottle-in-hand','bottle-return','mon-bag'],3:['night-idle','night-down'],4:['tue-pass','tue-touch','fix-tue-open-lid'],5:['gate-wait','gate-open-original','gate-tozawa','gate-wait-reo'],6:['screenshot-share','fix-stairs-phone-pocket'],7:['tue-window-phone'],8:['wed-chair-cued','wed-quiet-note'],9:['wed-chigiri-step','wed-isagi-indicate','wed-isagi-fold'],10:['wed-palm','palm-original','fix-field-receive'],13:['wed-window-bond','fix-window-exit'],14:['wed-quiet-witness','witness-original','fix-speaker-coat-off'],15:['fix-kirita-timetable','wed-kirita-turn','kirita-phone','fix-kirita-complete'],16:['sat-text','sat-wait','fix-bed-before','fix-bed-wait','fix-bed-reply'],17:['sat-kiosk-touch','sat-kiosk-share','sat-card','sat-takeback','fix-kiosk-grasp','fix-kiosk-lift','fix-kiosk-paid','fix-kiosk-rest'],18:['sat-cone','sat-late','sat-touch','sat-phone','sat-lift','fix-drill-clear','fix-drill-cue','fix-drill-reading','fix-drill-cone-read','fix-drill-cone-lower'],19:['fix-tap-back','fix-tap-away','fix-tap-save','fix-tap-reply','fix-tap-lower'],20:['fix-wall-offer','fix-wall-contact','fix-wall-near'],21:['sat-service-hand','sat-door'],22:['sat-key','sat-ledger']};
function editMeta(id){return window.WHISTLE_FINALE?.edits[id]||window.WHISTLE_VOICES?.edits[id]||window.WHISTLE_NIGHT?.edits[id]||window.WHISTLE_POLISH?.[id]||window.WHISTLE_ARTPASS?.[id]||window.WHISTLE_POPULATION?.cues?.[id]||window.WHISTLE_SATURDAY?.[id]}
function lookAhead(n){if(n===5)prepare('evening-pass-ball');if(n===18)prepare('drill-ball');for(const id of [...(nextBeats[n]??[]),...Object.keys(window.WHISTLE_POLISH||{}).filter(x=>({11:/goal/,12:/sideline/,16:/bed/,17:/kiosk/,19:/tap/,20:/wall/,22:/entry/}[n]?.test(x)))])if(editMeta(id))prepare('pol-'+id)}

function prepare(name){if(!cache.has(name)){const i=new Image();i.src=window.WHISTLE_IMAGES?.[name]||'assets/'+name+'.webp';const p=i.decode().then(()=>i.src).catch(()=>{cache.delete(name);return null});cache.set(name,p)}return cache.get(name)}
const fieldLightRepairs={'night-door':'night-door-field-off','night-booth':'night-booth-reflection-off','end-stairs':'end-stairs-repair'};
function warmPlate(name){
 prepare(name);
 if(Object.hasOwn(fieldLightRepairs,name))prepare('pol-'+fieldLightRepairs[name]);
 if(likenessPlates.has(name))prepare('face-'+name);
 for(const x of window.WHISTLE_POPULATION?.byPlate[name]||[])prepare('crew-'+x.id);
}
const frameButton=$('frame-mode');
let fullFrame=false;
try{fullFrame=localStorage.getItem(key+':full-frame')==='1'}catch{}
function setFullFrame(enabled,remember=false){
 fullFrame=enabled;
 $('game').dataset.frameMode=enabled?'whole':'scene';
 frameButton.setAttribute('aria-pressed',String(enabled));
 frameButton.setAttribute('aria-label',enabled?'Вернуть композицию сцены':'Показать весь кадр');
 frameButton.textContent=enabled?'Вписано':'Весь кадр';
 $('frame-scene').setAttribute('aria-pressed',String(!enabled));
 $('frame-whole').setAttribute('aria-pressed',String(enabled));
 if(remember){
  fitDetail();
  try{localStorage.setItem(key+':full-frame',enabled?'1':'0')}catch{}
 }
}
frameButton.onclick=()=>setFullFrame(!fullFrame,true);
$('frame-scene').onclick=()=>setFullFrame(false,true);
$('frame-whole').onclick=()=>setFullFrame(true,true);
setFullFrame(fullFrame);
// Inspect the very same frame: removing the reader never changes artwork or story position.
const peekMode=matchMedia('(orientation:landscape) and (max-width:1050px) and (max-height:480px)');
const peek=$('peek-art');
function inspectArt(enabled){
 $('game').classList.toggle('inspect-art',enabled);
 peek.setAttribute('aria-pressed',String(enabled));
 peek.setAttribute('aria-label',enabled?'Вернуть текст':'Смотреть иллюстрацию без текста');
}
peek.onclick=()=>inspectArt(peek.getAttribute('aria-pressed')!=='true');
const stageTools=$('stage-tools');
function expandStageTools(open){
 $('game').classList.toggle('stage-tools-expanded',open);
 stageTools.setAttribute('aria-expanded',String(open));
}
stageTools.onclick=()=>expandStageTools(stageTools.getAttribute('aria-expanded')!=='true');
peekMode.addEventListener('change',()=>{inspectArt(false);expandStageTools(false)});
document.addEventListener('pointerdown',e=>{
 if(peekMode.matches&&!e.target.closest('header .tools,dialog'))expandStageTools(false);
});
function fitDetail(){
 const shot=document.querySelector('.shot.active');
 if(!shot?.naturalWidth)return;
 const root=$('art'),rect=root.getBoundingClientRect();
 const mobile=matchMedia('(max-width:630px)').matches;
 const shortLandscape=peekMode.matches;
 const name=root.dataset.plate;
 const [top,bottom,side]=window.WHISTLE_VOICES?.frames[name]||window.WHISTLE_NIGHT?.frames[name]||window.WHISTLE_INSERTS?.[name]||window.WHISTLE_FRAMING[name]||[9,85,'right'];
 // On a handset, center the original action rather than shrinking it to fit the panorama's extended margins.
 const phoneStatement=mobile&&name==='end-statement'&&!fullFrame;
 const contain=Math.min(rect.width/(phoneStatement?shot.naturalHeight*(1672/941):shot.naturalWidth),rect.height/shot.naturalHeight);
 const cover=Math.max(rect.width/shot.naturalWidth,rect.height/shot.naturalHeight);
 const sheetKind=$('overlay').hidden?'':$('sheet').dataset.kind;
 const titleArt=sheetKind==='title', endingArt=sheetKind==='ending'||sheetKind==='chapter-break';
 // Fit the whole source when a very short window would conceal the action.
 // The testimony shot needs both faces and the low folder grip. Keep it framed identically before and after the handoff.
 const coverVisible=rect.height/(shot.naturalHeight*cover);
 const keep=mobile||innerHeight<=520||fullFrame||coverVisible<.66;
 // Keep faces and low props in the same fixed shot, even in a short desktop browser.
 const protectedScale=['voices-water','voices-stairs','end-stairs','sat-entry'].includes(name)?Math.max(contain,rect.height/shot.naturalHeight/((bottom-top)/100)):cover;
 // Keep the 16:9 left-hand action in the sunset corridor at its native proportions.
 // The extra right wall belongs to the staging, not to the focal region.
 const stairsAction=name==='stairs'&&!fullFrame;
 const stairsCore=shot.naturalHeight*(1495/841);
 const scale=endingArt?Math.min(rect.width/shot.naturalWidth,rect.height/shot.naturalHeight):titleArt?cover:stairsAction?Math.min(rect.width/stairsCore,rect.height/shot.naturalHeight):(keep?contain:Math.min(cover,protectedScale));
 const width=shot.naturalWidth*scale, height=shot.naturalHeight*scale;
 const visible=rect.height/height;
 const crop=Math.max(0,1-visible);
 // Restrict the crop to the scene's authored action band. The weights never depend on the line, answer or gesture layer.
 const min=Math.max(0,bottom/100-visible), max=Math.min(crop,top/100);
 const ideal=Math.max(0,Math.min(crop,(top+bottom)/200-visible/2));
 const offsetY=titleArt?(rect.height-height)*.46:height<=rect.height?(rect.height-height)*(!endingArt&&mobile&&!shortLandscape?0:.5):-height*(min<=max?Math.min(max,Math.max(min,ideal)):ideal);
 const titleShift=titleArt&&matchMedia('(orientation:landscape)').matches?rect.width*.12:0;
 const offsetX=stairsAction&&width>=rect.width-1?0:(rect.width-width)/2+titleShift;
 root.dataset.fit=width>=rect.width-1&&height>=rect.height-1?'bleed':'contain';
 root.dataset.source=''+(height>rect.height?Math.max(0,-offsetY/height).toFixed(4):'0')+':'+(height>rect.height?Math.min(1,(rect.height-offsetY)/height).toFixed(4):'1');
 $('game').dataset.rail=side;
 const geometry={left:offsetX+'px',top:offsetY+'px',width:width+'px',height:height+'px'};
 Object.assign(shot.style,geometry);
 Object.assign($('goal-fx').style,geometry);
 Object.assign($('scene-fx').style,geometry);
 Object.assign($('gate-prop').style,geometry);
 Object.assign($('touchline-clock').style,geometry);
 Object.assign($('compare-screen').style,geometry);
 Object.assign($('drill-fx').style,geometry);
 Object.assign($('pass-fx').style,geometry);
 Object.assign($('folder-fx').style,geometry);
 const score=$('score-board');
 if(!score.hidden)Object.assign(score.style,geometry,{fontSize:(width*.057)+'px'});
 for(const d of [$('light-repair'),$('detail'),$('detail-extra'),$('crowd-a'),$('crowd-b'),$('cast-face')])if(!d.hidden)Object.assign(d.style,geometry);
}
function drawDetail(slot,src,mask,id){
 const d=$(slot), changed=d.dataset.beat!==id;
 if(!src){d.hidden=true;delete d.dataset.beat;return}
 if(!changed&&!d.hidden&&d.classList.contains('people-layer'))return;
 d.dataset.beat=id;
 const [x0,y0,x1,y1,f=2]=mask;
 const m=(angle,start,stop)=>'linear-gradient('+angle+', '+(start>0?'transparent '+start+'%,':'')+'black '+(start>0?start+f:0)+'%,black '+(stop<100?stop-f:100)+'%'+(stop<100?',transparent '+stop+'%':'')+')';
 d.style.maskImage=m('to right',x0,x1)+','+m('to bottom',y0,y1);
 d.style.webkitMaskImage=d.style.maskImage;
 d.style.clipPath=editMeta(id)?.clip||'';
 d.src=src;d.hidden=false;fitDetail();
 if(changed&&!/^(sat-|fix-|night-|voices-|end-|gate-|class-note-|kirita-phone$|wed-kirita-turn$|wed-quiet-witness$|witness-original$|wed-window-bond$)/.test(id)&&!d.classList.contains('people-layer')&&!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.animate([{opacity:.55},{opacity:1}],{duration:120,easing:'ease-out'});
}
async function draw(name,detail=null,extra=null,light='',compareScreenOff=false){
 const token=++artSeq; const selected=detail&&editMeta(detail), selectedExtra=extra&&editMeta(extra);
 // These local patches keep the field dark after the outage. A pre-outage replay retains it.
 const repair=light==='early'?null:fieldLightRepairs[name];
 const cast=window.WHISTLE_POPULATION?.byPlate[name]||[];
 const [src,change,changeExtra,likeness,repairSrc,...background]=await Promise.all([prepare(name),selected?prepare('pol-'+detail):null,selectedExtra?prepare('pol-'+extra):null,likenessPlates.has(name)?prepare('face-'+name):null,repair?prepare('pol-'+repair):null,...cast.map(x=>prepare('crew-'+x.id))]);
 if(!src||token!==artSeq)return;
 if(art!==name){
  const shots=[...document.querySelectorAll('.shot')],out=shots.find(x=>x.classList.contains('active')),next=shots.find(x=>x!==out);
  next.src=src;
  // Decode the real mounted slide, not just its preload. Keep the prior frame until the replacement is drawable.
  try{await next.decode()}catch{if(token===artSeq)cache.delete(name);return}
  if(token!==artSeq)return;
  art=name;$('game').style.setProperty('--underlay','url("'+src+'")');
  $('art').dataset.plate=name;
  next.classList.add('active');if(out)out.classList.remove('active');
 }
 $('art').dataset.light=light;
 $('compare-screen').toggleAttribute('hidden',!(name==='voices-compare'&&compareScreenOff&&changeExtra));
 // Keep the hands on the painted clock: the mounted frame owns the timing and scale.
 const clock=$('touchline-clock'), hand=clock.querySelector('.clock-second');
 const atClock=name==='night-touchline', ticking=atClock&&detail==='night-touchline-on';
 if(!atClock||ticking)hand.style.removeProperty('transform');
 else if(clock.dataset.running==='true')hand.style.transform=getComputedStyle(hand).transform;
 clock.toggleAttribute('hidden',!atClock);
 clock.dataset.running=String(ticking);
 $('score-board').hidden=name!=='crew-tue-score';
 fitDetail();
 drawDetail('light-repair',repairSrc,[0,0,100,100,0],repair);
 drawDetail('detail',change,selected?.mask,detail);
 drawDetail('detail-extra',changeExtra,selectedExtra?.mask,extra);
 for(const [i,slot] of ['crowd-a','crowd-b'].entries()){
  const entry=cast[i];
  drawDetail(slot,background[i],entry?.mask,entry?.id);
 }
 drawDetail('cast-face',likeness,[0,0,100,100,0],'fix-face-'+name);
 if(cast.length&&background.every(Boolean))$('art').dataset.crowd=cast.map(x=>x.id).join(',');else delete $('art').dataset.crowd;
 if(change)$('art').dataset.detail=detail;else delete $('art').dataset.detail;
 if(changeExtra)$('art').dataset.extra=extra;else delete $('art').dataset.extra;
}
function item(){
 const step=story[state.s].steps[state.p],variants=step.textVariants;
 const tag=variants&&state.flags[variants.flag];
 return tag!=null&&Object.hasOwn(variants.options,tag)?{...step,text:variants.options[tag]}:step;
}
function make(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;}
function textButton(label,fn){const b=make(label,fn);$('actions').append(b);return b}
function sheet(eyebrow,title,lines,kind='sheet'){
 $('overlay').hidden=false;
 const s=$('sheet');s.dataset.kind=kind;s.removeAttribute('aria-labelledby');s.replaceChildren();
 for(const [tag,c,value] of [['div','eyebrow',eyebrow],['h1','',title],...lines.map(x=>['p','',x]),['div','actions','']]){
  const n=document.createElement(tag);if(c==='actions')n.id=c;if(c)n.className=c;
  if(kind==='title'&&value===title){
   for(const word of title.split(' ')){const line=document.createElement('span');line.textContent=word;n.append(line,document.createTextNode(' '));}
  }else n.textContent=value;
  s.append(n);
 }
}
function warning(){
 draw('window');
 sheet('SECOND PLACE','Перед началом',[
  'В истории есть психологическое давление, преследование, насилие, смерть, кровь и горе.',
  'Все персонажи взрослые. Поддельные сообщения существуют только внутри новеллы.',
  'Рабочая сборка: 6 глав, 5 концовок. Постановка и звук ещё в работе. Сохранение отдельное.'
 ],'entry-warning');
 textButton('Продолжить',menu);textButton('Выйти',()=>{
  sheet('SECOND PLACE','Игра не запущена',[],'entry-warning');textButton('К предупреждению',warning);
 });
 $('actions').querySelector('button').focus({preventScroll:true});
}
function showMenuPrompt({title,body,note='',confirm,accept,tone='neutral',backLabel='Отмена'}){
 const d=$('menu-prompt'),back=$('menu-prompt-back'),action=$('menu-prompt-action');
 $('menu-prompt-title').textContent=title;
 $('menu-prompt-text').textContent=body;
 $('menu-prompt-note').textContent=note;
 $('menu-prompt-note').hidden=!note;
 d.setAttribute('aria-describedby',note?'menu-prompt-text menu-prompt-note':'menu-prompt-text');
 d.dataset.tone=tone;back.textContent=backLabel;action.textContent=confirm;
 back.onclick=()=>d.close();
 action.onclick=()=>{if(!d.open)return;d.close();accept();};
 if(!d.open)d.showModal();
 back.focus({preventScroll:true});
}

function coverChapter(saved){
 if(!saved)return 1;
 const stop=chapterStops.findIndex(n=>saved.s<=n);
 return stop===-1?6:stop+1;
}
const coverLabel=['Второе место','Чужая связка','Не жди меня','Последний свисток','Чужие голоса','После тишины'];
const coverCast=[['nagi','reo'],['nagi','isagi'],['nagi','reo-casual'],['bachira','chigiri'],['isagi','baro'],['nagi','kunigami']];
const coverIcons={
 chapters:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M9 5v15m3-11h4m-4 4h4"/>',
 settings:'<path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="11" cy="17" r="1.5"/>',
 open:'<path d="M12 15V4m-4 4 4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
 game:'<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h4m-2-2v4m6-2h1m2 0h1"/>',
 restart:'<path d="M5 7v5h5m-4-.5a6.7 6.7 0 1 1 1.5 6" />',
};
function coverIcon(label,glyph,action){
 const button=make('',action);
 button.setAttribute('aria-label',label);button.title=label;
 button.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+coverIcons[glyph]+'</svg>';
 const caption=document.createElement('span');
 caption.textContent=label;button.append(caption);
 return button;
}
function coverAsset(chapter){
 for(const [i,slot] of ['left','right'].entries()){
  const img=$('cover-person-'+slot),key=coverCast[chapter-1][i];
  if(img.dataset.person!==key){
   img.dataset.person=key;img.src='assets/menu-portraits/'+key+'.webp';
  }
 }
}
function quickScreen(step,title,info,options,back,kind='setup'){
 const d=$('quick-start'),list=$('quick-options'),returnBtn=$('quick-back');
 d.dataset.kind=kind;returnBtn.textContent=back?'Назад':'Закрыть';
 $('quick-step').textContent=step;$('quick-title').textContent=title;$('quick-info').textContent=info;
 list.replaceChildren();returnBtn.onclick=back||(()=>d.close());
 const saved=parse();
 for(const [label,action,aria,number] of options){
  const button=make(label,action);if(aria)button.setAttribute('aria-label',aria);
  if(number){
   button.dataset.quickChapter=String(number);
   const tag=document.createElement('span'),name=document.createElement('strong');
   tag.textContent='Глава '+String(number).padStart(2,'0');name.textContent=label;button.replaceChildren(tag,name);
   if(saved&&coverChapter(saved)===number){button.dataset.savedChapter='true';button.setAttribute('aria-describedby','quick-info');}
  }
  list.append(button);
 }
 if(!d.open)d.showModal();
 returnBtn.focus({preventScroll:true});
}
function quickLaunch(fn){
 const d=$('quick-start');
 const begin=()=>{d.close();journalReturn=null;fn();};
 if(!parse()){begin();return;}
 showMenuPrompt({
  title:'Начать с выбранной главы?',
  body:'Быстрый старт заменит текущее автосохранение. «Отмена» оставит его без изменений.',
  confirm:'Начать главу',accept:begin,tone:'replace'
 });
}
function coverChapters(){
 const entries=[()=>quickLaunch(()=>launch(true)),selectWed,selectSat,selectNight,selectVoices,selectFinale];
 quickScreen('SECOND PLACE · 01–06','Главы','Быстрый старт напомнит ключевые решения.',entries.map((fn,i)=>[coverLabel[i],fn,'Начать с главы '+(i+1),i+1]),null,'chapters');
}
function confirmRestart(){
 showMenuPrompt({
  title:'Начать новую игру?',body:'Начнёшь с первой главы. Текущее сохранение «Последнего свистка» будет заменено.',
  confirm:'Начать заново',accept:()=>launch(true),tone:'replace'
 });
}
function menu(){delete $('game').dataset.scene;clearGoalFx();$('compare-screen').hidden=true;$('gate-prop').hidden=true;$('open-evidence').hidden=true;++artSeq;stopDrillMotion();stopFolderMotion();$('drill-fx').hidden=true;window.WHISTLE_SOUND.scene(null);live=false;$('dialogue').hidden=true;$('proof').hidden=true;
 draw('window');
 const saved=parse(),existing=Boolean(saved),chapter=coverChapter(saved);
 coverAsset(chapter);
 sheet('SECOND PLACE','Последний свисток',[existing?'Глава '+String(chapter).padStart(2,'0')+' · '+coverLabel[chapter-1]:'Визуальная новелла · 6 глав'],'title');
 window.WHISTLE_TITLE?.mount($('sheet'));
 const actions=$('actions'),primary=textButton(existing?'Продолжить':'Начать игру',()=>{
  const latest=parse();if(latest){state=latest;launch(false);}else launch(true);
 });
 primary.className='title-primary';
 const chapters=coverIcon('Главы','chapters',coverChapters);
 chapters.className='title-chapters';chapters.setAttribute('aria-haspopup','dialog');actions.append(chapters);
 const utility=document.createElement('div');utility.className='title-utility';actions.append(utility);
 utility.setAttribute('role','group');utility.setAttribute('aria-label','Дополнительно');
 for(const [label,icon,fn] of [
  ['Настройки','settings',window.WHISTLE_SOUND.open],['Загрузить','open',importSave],
  ['Мини-игра','game',()=>window.WHISTLE_TRAINING.open(still)]
 ]){
  const b=coverIcon(label,icon,fn);
  if(icon==='open'){b.setAttribute('aria-label','Импорт сохранения');b.title='Загрузить сохранение (JSON)';}
  if(icon==='game')b.setAttribute('aria-label','Мини-игра Наги');
  utility.append(b);
 }
 primary.focus({preventScroll:true});
}
function selectWed(){
 quickScreen('ГЛАВА 02 · 1/2','Чем закончился вторник?','О чём Наги и Рео договорились у окна?',
 [['warm','Встречаемся у ворот в восемь'],['quiet','Увидимся в классе'],['cold','Я пойду']].map(([v,label])=>[label,()=>{
  quickScreen('ГЛАВА 02 · 2/2','Что было со скриншотом?','Знал ли Рео о твоей копии?',
   [[true,'Показал Рео'],[false,'Оставил у себя']].map(([shown,label])=>[label,()=>quickLaunch(()=>{state=initial();Object.assign(state.flags,{wed_morning:v,reo_saw_screenshot:shown,clue_time:true});live=true;firstWed()})]),selectWed);
 }]),coverChapters);
}
function selectSat(){
 quickScreen('ГЛАВА 03 · 1/2','Как вы поговорили после поля?','Выбери, чем закончился разговор в среду.',
 [['warm','Прямо позвал Рео сыграть'],['quiet','Сказал, что мне нужно время'],['cold','Ответил «нормально»']].map(([v,label])=>[label,()=>{
  quickScreen('ГЛАВА 03 · 2/2','Кто слышал громкоговоритель?','Исаги может подтвердить только слова и время, но не чей это голос.',
   [['Позвал Исаги','слышал'],['Слышал только Наги','не слышал']].map(([label,w])=>[label,()=>quickLaunch(()=>{state=initial();Object.assign(state.flags,{wed_bond:v,isagi_witness:w,clue_time:true,copy_verified:true});live=true;firstSat()})]),selectSat);
 }]),coverChapters);
}
function firstSat(){
 state.chapterBreak=false;state.end=false;state.s=16;state.p=0;
 if(!['warm','quiet','cold'].includes(state.flags.wed_bond))state.flags.wed_bond='quiet';
 $('overlay').hidden=true;page=0;render();
}
function selectNight(){
 quickScreen('ГЛАВА 04 · 1/1','Как вы поговорили с Рео до матча?','Для переноса всех прежних выборов используй импорт.',
 [['kiss','warm','Попросил о поцелуе'],['hand','quiet','Мы держались за руки'],['talk','quiet','Просто поговорили']].map(([closeness,bond,label])=>[label,()=>quickLaunch(()=>{state=initial();Object.assign(state.flags,{sat_closeness:closeness,wed_bond:bond,copy_verified:true,clue_time:true,key_observed:true,kirita_meeting:true});live=true;firstNight()})]),coverChapters);
}
function firstNight(){
 state.chapterBreak=false;state.end=false;state.s=23;state.p=0;state.answer=null;
 if(!['kiss','hand','talk'].includes(state.flags.sat_closeness))state.flags.sat_closeness='talk';
 if(!['warm','quiet','cold'].includes(state.flags.wed_bond))state.flags.wed_bond='quiet';
 $('overlay').hidden=true;page=0;render();
}
function selectVoices(){
 quickScreen('ГЛАВА 05 · 1/1','Что Наги написал про Баро?','Быстрый старт сохраняет опорные улики и этот выбор.',
 [['public','Поспешил назвать его в чате',-1],['verify','Сначала спросил, что он видел',1],['wait','Не называл имени до разговора',0]].map(([path,label,trust])=>[label,()=>quickLaunch(()=>{state=initial();Object.assign(state.flags,{sat_closeness:'talk',wed_bond:'quiet',copy_verified:true,clue_time:true,key_observed:true,night_statement:path,baro_trust:trust,public_blame:path==='public',kirita_meeting:true,isagi_slip:true,arai_record_id:'А-047',blackout_seen:true,phrase_context:true,empty_hook_seen:true,replay_seen:true,clip_contradicted:true,missing_reported:true,door_left_shut:true});live=true;firstVoices()})]),coverChapters);
}
function selectFinale(){
 const start=(path,reaction='ask')=>quickLaunch(()=>{
  const together=path==='take'||path==='leave',hasOriginal=path==='take';
  state=initial();
  Object.assign(state.flags,{
   copy_verified:true,clue_time:true,arai_record_id:'А-047',night_statement:'wait',wed_bond:'quiet',
   clip_contradicted:true,loop_witness:true,kunigami_seen:true,tozawa_detail:true,obstruction_admitted:true,
   original_found:true,evidence_corroborated:true,original_custody:hasOriginal?'isagi':path==='leave'?'lost':'desk',
   group_held:together,evidence_original:hasOriginal,isolated_exit:path==='alone',blame_persists:path==='blame',
   exit_focus:together?'stairs':path==='blame'?'baro':'voice',voice_reaction:reaction,
   night_relationship:reaction==='listen'?1:reaction==='accuse'?-1:0
  });
  live=true;firstFinale();
 });
 quickScreen('ГЛАВА 06 · 1/2','Что Наги сделал у порога?','Улики уже сверены, Кунигами найден. Что было перед открытой дверью?',[
  ['Вышли вместе, папка у Исаги',()=>quickScreen('ГЛАВА 06 · 2/2','Что Наги сказал Рео?','Последняя реплика меняет их разговор после событий.',[
   ['«Скажи, что тебе нужно»',()=>start('take','listen')],['«Ты опять решил за двоих»',()=>start('take','accuse')],
   ['Спросил Кунигами, что было',()=>start('take','ask')]
  ],selectFinale)],['Вышли вместе, папка осталась',()=>start('leave')],
  ['Настаивал на обвинении Баро',()=>start('blame')],['Пошёл один на голос',()=>start('alone')]
 ],coverChapters);
}
function firstVoices(forward=false){
 state.chapterBreak=false;state.end=false;state.s=30;state.p=0;state.answer=null;
 $('overlay').hidden=true;page=0;render(false,forward);
}
function exportSave(){
 const blob=new Blob([JSON.stringify({game:'second-place:last-whistle',save:state})],{type:'application/json'});
 const href=URL.createObjectURL(blob), a=document.createElement('a');a.href=href;a.download='second-place-sohranenie.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000);
}
function importSave(){
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  try{
   if(f.size>900000)throw Error();
   const raw=JSON.parse(await f.text());
   if(raw?.game!=='second-place:last-whistle')throw Error();
   const copy=normalize(raw.save);if(!copy)throw Error();
   const chapter=coverChapter(copy);
   showMenuPrompt({
    title:'Загрузить сохранение?',
    body:parse()?'Этот файл заменит текущий прогресс.':'Этот файл станет текущим сохранением.',
    note:'Глава '+chapter+' · '+coverLabel[chapter-1],
    confirm:'Загрузить',accept:()=>{journalReturn=null;state=copy;save();launch(false)}
   });
  }catch{
   showMenuPrompt({
    title:'Сохранение не прочиталось',body:'Нужен JSON-файл, скачанный из «Последнего свистка». Прогресс не изменился.',
    confirm:'Выбрать файл',accept:importSave,backLabel:'Назад'
   });
  }
 };
 file.click();
}

function exportCurrent(){exportSave()}
function eligible(step){
 if(step.unless?.includes(state.flags.ending_variant)||step.unlessDawn?.includes(state.flags.dawn_choice))return false;
 if(typeof step.condition==='boolean'&&step.condition!==state.flags.reo_saw_screenshot)return false;
 return !step.when||Object.entries(step.when).every(([k,v])=>k==='booking'?booking()===v:state.flags[k]===v);
}
function booking(){return state.flags.reo_thu16?'reo':state.flags.isagi_thu===16?'isagi':'free'}
function firstWed(){
 state.chapterBreak=false;state.s=8;state.p=0;state.flags.reo_thu16=state.flags.wed_morning==='warm';state.flags.reo_thu=state.flags.reo_thu16?16:null;
 while(state.p<story[8].steps.length-1&&!eligible(item()))state.p++;
 $('overlay').hidden=true;page=0;render();
}
function entered(){
 if(state.s===12)state.flags.isagi_thu=state.flags.wed_play==='solo'?null:state.flags.reo_thu16?17:16;
}

function launch(reset){if(reset){journalReturn=null;state=initial();window.WHISTLE_SOUND.resetOpening()}for(const n of ['class-pre','classroom','envelope','bottle','bottle-take','football'])prepare(n);live=true;$('overlay').hidden=true;page=reset?0:state.page||0;render()}
function push(){state.rewind.push({s:state.s,p:state.p,flags:{...state.flags},count:state.log.length,page,reading:state.reading,answer:state.answer||null,end:false});}
function log(who,text){state.log.push({who,text,scene:state.s})}
function choose(choice){if(!live||!item().choices||state.answer)return;push();log('Выбор',choice.label);for(const [k,v] of Object.entries(choice.effects)){state.flags[k]=['reo_open','isagi_openness'].includes(k)?state.flags[k]+v:v}if(state.s===13&&state.flags.wed_bond!=='cold')state.flags.reo_thu=booking()==='reo'?16:booking()==='isagi'?17:state.flags.wed_bond==='warm'?16:null;const index=item().choices.indexOf(choice);
 if(state.s===3)state.flags.night_phone=index;
 if(state.s===4)state.flags.tue_can=index;
 if(state.s===9)state.flags.stairs_response=index;
 state.answer=choice.answer.replace(/\*\*/g,'');
 if(state.s===11){const cut={pass:'Сетка шуршит.',solo:'Мяч задевает',retry:'Потом мы вдвоём'}[state.flags.wed_play];state.answer=state.answer.replace(' '+cut,'\n\n'+cut)}
 page=0;render(false,true);$('next').focus()}
function firstFinale(){
 state.chapterBreak=false;state.end=false;delete state.answer;
 state.flags.ending_variant=finale.resolve(state.flags);state.flags.dawn_choice=null;
 for(const plate of ['end-dawn','end-hands','end-alone','end-black'])prepare(plate);
 state.s=finale.first;state.p=0;page=0;$('overlay').hidden=true;render();
}
function advancePosition(){
 const prev={s:state.s,p:state.p};
 do{
   state.p++;
   if(state.p===story[state.s].steps.length){
     let next=state.s+1;
     while(next<story.length&&story[next].routes&&!story[next].routes.includes(state.flags.ending_variant))next++;
     if(next>=story.length){state.s=prev.s;state.p=prev.p;state.end=true;return}
     state.s=next;state.p=0;entered();
   }
 }while(!eligible(item()));
}
function sceneText(cur){
 // Current copy splits the arrival, broadcast and takeaway. Older saves held the former answer verbatim.
 if(state.s===13&&state.p===6&&state.answer&&state.flags.wed_bond==='cold')return cur.choices?.find(c=>c.effects.wed_bond==='cold')?.answer||state.answer;
 if(state.s===39&&state.p===4&&state.answer)return cur.choices?.find(c=>c.effects.dawn_choice===state.flags.dawn_choice)?.answer||state.answer;
 if(state.s===24&&state.p===3&&state.answer)return cur.choices?.find(c=>c.effects.night_play===state.flags.night_play)?.answer||state.answer;
 if(state.s===20&&state.p===8&&state.answer)return cur.choices?.find(c=>c.effects.sat_closeness===state.flags.sat_closeness)?.answer||state.answer;
 if(state.s===19&&state.p===5&&state.answer)return cur.choices?.find(c=>c.effects.sat_response===state.flags.sat_response)?.answer||state.answer;
 if(state.s===14&&state.p===3&&state.answer)return cur.choices?.find(c=>c.effects.isagi_witness===state.flags.isagi_witness)?.answer||state.answer;
 return state.answer||cur.text||'';
}
function speakerTransmission(s,p){
 if(s!==14)return false;
 return p===0&&page===1||p===3&&Boolean(state.answer)&&page===(state.flags.isagi_witness==='слышал'?1:0);
}
function go(){if(!live||state.end||state.chapterBreak)return;const cur=item();if(cur.choices&&!state.answer)return;
 const view=readingView(sceneText(cur));
 if(view.part<view.parts.length-1){state.reading={...view.token,offset:view.starts[view.part+1]};render();return}
 if(page<view.pages.length-1){page++;render(state.s===5&&state.p===5&&page===3,true);return}
 push();log(state.answer?'После выбора':cur.speaker,state.s===39?sceneText(cur):state.answer||cur.text);delete state.answer;page=0;
 if(state.s===5)state.flags.clue_time=true;
 if(state.s===15&&state.p>=1)state.flags.copy_verified=true;
 if(state.s===21&&state.p===10)state.flags.kirita_meeting=true;
 if(state.s===22&&state.p>=2)state.flags.key_observed=true;
 if(state.s>=23&&cur.set)Object.assign(state.flags,cur.set);
 if(chapterStops.includes(state.s)&&state.p===story[state.s].steps.length-1){state.chapterBreak=true;render();return}
 advancePosition();
 render(false,true);
}
function rewind(){if(!live)return;
 if(!state.end&&!state.chapterBreak){
  const view=readingView(sceneText(item())||'Как поступить?');
  if(view.part>0){state.reading={...view.token,offset:view.starts[view.part-1]};render();return}
  if(page>0){page--;const prev=readingView(sceneText(item())||'Как поступить?');state.reading={...prev.token,offset:prev.starts.at(-1)};render();return}
 }else if(page>0&&state.chapterBreak){page--;render();return}
 if(!state.rewind.length)return;
 const a=state.rewind.pop();Object.assign(state,{s:a.s,p:a.p,flags:a.flags,answer:a.answer,reading:a.reading,end:false,chapterBreak:false});state.log.splice(a.count);page=Number.isInteger(a.page)?Math.max(0,Math.min(50,a.page)):0;$('overlay').hidden=true;render();
}
const readingProfile=()=>innerWidth<630?(innerHeight<=640?145:195):innerHeight<=520?175:innerHeight<600?223:325;
let largerReader=false;
try{largerReader=localStorage.getItem(key+':reader-size')==='large'}catch{}
function sizeReader(large,remember=false){
 largerReader=large;
 document.body.dataset.readerSize=large?'large':'standard';
 $('reader-standard').setAttribute('aria-pressed',String(!large));
 $('reader-large').setAttribute('aria-pressed',String(large));
 if(remember){
  try{localStorage.setItem(key+':reader-size',large?'large':'standard')}catch{}
  if(live&&!$('dialogue').hidden)render();
 }
}
$('reader-standard').onclick=()=>sizeReader(false,true);
$('reader-large').onclick=()=>sizeReader(true,true);
sizeReader(largerReader);
function paginate(t,max=readingProfile()){
 if(t.includes('\n\n'))return t.split('\n\n').flatMap(part=>paginate(part,max));
 const narrow=max===145||max===195;
 const parts=[];let left=t.trim().replace(/\s+/g,' ');
 while(left.length>max){
   let i=left.lastIndexOf(' ',max);
   if(i<1){i=left.indexOf(' ',max);if(i<1)break;}
   if(narrow){
     const natural=[...left.slice(0,i+1).matchAll(/[.!?…][»”’"')]*(?= )/g)].at(-1);
     if(natural&&natural.index+natural[0].length>=max*.61)i=natural.index+natural[0].length;
   }
   parts.push(left.slice(0,i).trim());left=left.slice(i).trim();
 }
 parts.push(left);return parts;
}
// A story page owns its illustration, clues and cue. A tighter viewport can split
// its lettering further, but a resize is not a story advance.
function readingView(t){
 const here=readingProfile(), old=state.reading, answered=Boolean(state.answer);
 const same=old?.s===state.s&&old.p===state.p&&old.answered===answered;
 const profile=same?old.profile:here, pages=paginate(t,profile);
 const index=Math.min(page,pages.length-1);
 // Scale fragments, not authored pages: no new cut, cue, clue or flag at this boundary.
 const scaleLimit=largerReader&&(!item().choices||answered)?Math.floor(here*.87):here;
 // The letter occupies the low left of the closing shot. On a very short screen
 // shorten the line in the right-hand panel instead of raising it over the faces.
 const officeCompact=state.s===35&&peekMode.matches&&innerWidth<=650&&innerHeight<=330&&(!item().choices||answered);
 const archiveCompact=state.s===44&&state.p>0&&peekMode.matches&&innerHeight<=290;
 const displayLimit=officeCompact||archiveCompact?Math.min(scaleLimit,largerReader?92:110):scaleLimit;
 const slices=pages.map(text=>displayLimit<profile?paginate(text,displayLimit):[text]), parts=slices[index];
 let start=0;
 const starts=parts.map(text=>{const at=start;start+=text.length+1;return at});
 // Preserve the saved word offset even when the new viewport joins two display slices.
 const offset=same&&old.page===index?Math.min(old.offset,Math.max(0,start-1)):0;
 let part=0;
 while(part+1<starts.length&&starts[part+1]<=offset)part++;
 return {pages,index,parts,starts,part,number:slices.slice(0,index).reduce((n,g)=>n+g.length,0)+part+1,total:slices.reduce((n,g)=>n+g.length,0),
  token:{s:state.s,p:state.p,answered,profile,page:index,offset}};
}
function clearGoalFx(){
 const fx=$('goal-fx');
 fx.classList.remove('play','flight');
 if(goalClock){goalClock.cancel();goalClock=null;}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGoalFx()});
const reduceGoalFx=matchMedia('(prefers-reduced-motion: reduce)');
function stopPassMotion(){
 const fx=$('pass-fx');fx.hidden=true;
 for(const a of fx.getAnimations({subtree:true}))a.cancel();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPassMotion()});
function markPass(show,forward,artReady){
 stopPassMotion();
 if(!show||!forward||still||reduceGoalFx.matches||document.hidden)return;
 const fx=$('pass-fx'),[grass,roll]=fx.children,ball=roll.firstElementChild,ticket=artSeq;
 return Promise.all([artReady,prepare('evening-pass-turf'),prepare('evening-pass-ball')]).then(async ([,ground,sprite])=>{
   if(!ground||!sprite||ticket!==artSeq||still||reduceGoalFx.matches||document.hidden||$('art').dataset.detail!=='night-pitch-pass')return;
   grass.src=ground;ball.src=sprite;
   try{await Promise.all([grass.decode(),ball.decode()])}catch{return}
   if(ticket!==artSeq||still||reduceGoalFx.matches||document.hidden)return;
   const timing={duration:255,easing:'cubic-bezier(.16,.62,.4,1)',fill:'forwards'};
   const motion=roll.animate([{transform:'translate(539%,42%) scale(1.08)'},{transform:'translate(260%,-28%) scale(1.03)',offset:.43},{transform:'none'}],timing);
   ball.animate([{transform:'rotate(250deg)'},{transform:'rotate(0deg)'}],{...timing,easing:'linear'});
   fitDetail();fx.hidden=false;fx.dataset.count=String(Number(fx.dataset.count||0)+1);
   motion.onfinish=()=>{if(ticket===artSeq)stopPassMotion()};
 });
}
function stopDrillMotion(){
 for(const a of $('drill-fx').getAnimations({subtree:true}))a.cancel();
}
reduceGoalFx.addEventListener('change',()=>{if(reduceGoalFx.matches){clearGoalFx();stopDrillMotion();stopFolderMotion();stopPassMotion()}});
function markDrill(show,forward,artReady){
 const fx=$('drill-fx'), move=fx.firstElementChild, ball=move.firstElementChild;
 stopDrillMotion();fx.hidden=true;
 if(!show)return;
 const ticket=artSeq;
 return Promise.all([artReady,prepare('drill-ball')]).then(async ([,src])=>{
   if(!src||ticket!==artSeq||$('art').dataset.plate!=='sat-drill')return;
   ball.src=src;
   try{await ball.decode()}catch{return}
   if(ticket!==artSeq)return;
   fx.hidden=false;
   if(!forward||still||reduceGoalFx.matches||document.hidden)return;
   const timing={duration:540,easing:'cubic-bezier(.18,.64,.42,1)'};
   move.animate([{transform:'translate(635%,-25%) scale(.94)'},{transform:'none'}],timing);
   ball.animate([{transform:'rotate(0)'},{transform:'rotate(-760deg)'}],{...timing,fill:'forwards'});
   fx.dataset.count=String(Number(fx.dataset.count||0)+1);
 });
}
function stopFolderMotion(){
 const fx=$('folder-fx');
 fx.hidden=true;
 for(const a of fx.getAnimations({subtree:true}))a.cancel();
}
function markFolder(show,forward,artReady){
 stopFolderMotion();
 if(!show||!forward||still||reduceGoalFx.matches||document.hidden)return;
 const ticket=artSeq,fx=$('folder-fx'),[floor,prop]=fx.children;
 Promise.all([artReady,prepare('end-folder-floor'),prepare('end-folder-prop')]).then(async ([,plate,sprite])=>{
   if(!plate||!sprite||ticket!==artSeq||still||reduceGoalFx.matches||document.hidden||$('art').dataset.plate!=='end-folder')return;
   floor.src=plate;prop.src=sprite;
   try{await Promise.all([floor.decode(),prop.decode()])}catch{return}
   if(ticket!==artSeq||still||reduceGoalFx.matches||document.hidden)return;
   // A short floor-level slide. Only the prop moves; the original resting frame is the fallback.
   const anim=prop.animate([
    {transform:'translate(18%, 3%) rotate(2.2deg)'},
    {transform:'translate(3%, 1%) rotate(.5deg)',offset:.58},
    {transform:'none'}
   ],{duration:420,easing:'cubic-bezier(.12,.54,.39,1)',fill:'forwards'});
   fx.hidden=false;
   fx.dataset.count=String(Number(fx.dataset.count||0)+1);
   anim.onfinish=()=>{if(ticket===artSeq){fx.hidden=true;anim.cancel()}};
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFolderMotion()});
function visual(s,p,animateGoal=false,forwardCue=false){
 let name=plates[s],proof=null,detail=null,extra=null,light='';
 $('game').dataset.scene=String(s);
 $('game').classList.toggle('envelope-last',s===1&&(p>=6||p===5&&page>0));
 const approved=key=>Boolean(editMeta(key));
 const beat=(key,anchor)=>{if(approved(key)){name=anchor||name;detail=key;return true}return false};
 if(s===0&&p<2)name='class-pre';
 if(s===4)name='class-tue';
 if(s===2&&p>=5)name=p===5?'football':'goodbye';
 if(s===5&&p>=5)name='gate-open';
 if(s===5&&p>=1&&p<5)proof=['notice','ОБЪЯВЛЕНИЕ У КАЛИТКИ','Перенос начала: 16:40'];
 
 if(s===6&&p>=1)proof=['msg','ПЕРЕСЛАНО ИСАГИ · ВТОРНИК, 16:24','«Свисток был. 2:1. Рео сегодня опять довольствуется вторым местом».'];

 if(s===7&&p===6&&state.answer&&state.flags.wed_morning==='warm')proof=['msg','БУДИЛЬНИК','07:00 · Сохранено'];
 if(s===8){if(p<=2)name='wed-school-gate';if(p===5||p>=6&&state.flags.wed_morning==='cold')name='wed-cold';if(p>=6)proof=['notice','ТРЕНИРОВОЧНЫЕ ПАРЫ','Рео и Чигири  /  Наги и Исаги'];}
 if(s===9&&p>=4)name='wed-stairs-isagi';
 if(s===10&&p>=2)name='wed-wide-settle';
 if(s===11&&state.answer&&page>0){
  name='wed-'+state.flags.wed_play;
  if(state.flags.wed_play==='pass')proof=['focus','ПАС НА ХОД','Мяч в сетке'];
  if(state.flags.wed_play==='solo')proof=['focus','УДАР С МЕСТА','Мяч за воротами'];
 }
 if(s===14&&(speakerTransmission(s,p)||p===1))proof=['msg','ГРОМКОГОВОРИТЕЛЬ','«Ты опять убежал?»'];
 if(s===15&&p===1)proof=['notice document','КОПИЯ ПЕРЕНОСА · ВТОРНИК','Новое время начала: 16:40'];
 if(s===15&&((p===3&&page>0)||(p>=4&&p<=6)))proof=['notice document date-proof','ДВА ЛИСТА · АРАИ',[
  ['Штамп на жалобе','18 мая'],
  ['Сводка: «закрыто»','17 мая'],
 ]];
 if(s===15&&p>=8)name='wed-home';
 if(s===0){
  if(p<2)beat('class-no-can','classroom');
  if(p===2)beat('class-set','classroom');
  if(p===4||p===5)beat('class-lift','classroom');
  if(p===6)beat('class-napkin','classroom');
  if(p===9&&state.answer)beat('class-note-take','classroom');
  if(p===10)beat('class-note-read','classroom');
 }
 if(s===1){
  if(p===0&&page===0)beat('fix-letter-hold','envelope');
  if(p===3||p===4&&page===0)beat('fix-letter-write','envelope');
  if(p===4&&page>0)beat('fix-letter-return','envelope');
  if(p===5&&page===0)beat('fix-letter-turn','envelope');
  if(p>=6||p===5&&page>0)beat('fix-letter-gone','envelope');
 }
 if(s===2){
  if(p<4)beat('bottle-pre','bottle');
  if(p===4){name='bottle';if(page===1)beat('bottle-in-hand','bottle');if(page>=2)beat('bottle-return','bottle');}
 }
 if(s===3){
  if(p>=1&&p<=5&&p!==2)beat('night-idle','night');
  if(p===6&&state.answer&&state.flags.night_phone===2)beat('night-down','night');
 }
 if(s===4&&p>=4){
  if(p===4&&state.answer&&page===0&&state.flags.tue_can===1)beat('tue-touch','class-tue');
  if(state.flags.tue_can===0&&beat('tue-pass','class-tue')&&approved('fix-tue-open-lid'))extra='fix-tue-open-lid';
 }
 if(s===5){
  if(p===0||p>=2&&p<5)beat('gate-wait','gate');
  if(p===2||p===3){if(approved('gate-tozawa'))extra='gate-tozawa'}
  if(p===4&&approved('gate-wait-reo'))extra='gate-wait-reo';
  if(p>=5&&!beat('gate-hinge','gate'))beat('gate-open-original','gate');
 }
 if(s===6&&p===3&&state.answer&&state.flags.reo_saw_screenshot===true)beat('screenshot-share','stairs');
 if(s===7&&p===6&&state.answer&&state.flags.wed_morning==='warm')beat('tue-window-phone','window');
 if(s===8&&p>=3){
  const morning=state.flags.wed_morning;
  if(morning==='warm')beat('wed-chair-cued','wed-morning');
  if(morning==='quiet')beat('wed-quiet-note','wed-morning');
 }
 if(s===9){
  if(p===3)beat('wed-chigiri-step','wed-stairs');
  if(p===6&&state.answer&&state.flags.stairs_response===0)beat('wed-isagi-indicate','wed-stairs-isagi');
  if(p===6&&state.answer&&state.flags.stairs_response===1&&page>0)beat('wed-isagi-fold','wed-stairs-isagi');
 }
 if(s===10&&p>=2)beat('wed-palm','wed-wide');
 if(s===10&&p===3&&approved('fix-field-receive'))extra='fix-field-receive';
 if(s===11&&p===0){beat('wed-palm','wed-wide');if(approved('fix-field-receive'))extra='fix-field-receive';}
 if(s===11&&state.answer&&page>0&&state.flags.wed_play==='solo')beat('wed-ball-out','wed-solo');
 if(s===13){
  if(state.flags.wed_bond==='warm'&&(state.answer||p>=7))beat('wed-window-bond','wed-window');
  if(state.flags.wed_bond==='cold'&&p===6&&state.answer&&page>0)beat('fix-window-exit','wed-window');
 }
 if(s===14&&p===3&&state.answer){
  const witnessed=state.flags.isagi_witness==='слышал';
  if(witnessed&&page>0&&!beat('wed-quiet-witness','wed-speaker'))beat('witness-original','wed-speaker');
  if(page>=(witnessed?3:1)&&approved('fix-speaker-coat-off'))extra='fix-speaker-coat-off';
 }
 if(s===2&&p>=6)beat('mon-bag','goodbye');
 if(s===15&&p<=1)beat('fix-kirita-timetable','wed-kirita');
 if(s===15&&p===3&&page===0)beat('wed-kirita-turn','wed-kirita');
 if(s===15&&p===7)beat(page===0?'kirita-phone':'fix-kirita-complete','wed-kirita');
 const hasCut=id=>Boolean(window.WHISTLE_POPULATION?.cuts[id]);
 if(s===0&&p===10&&page>0&&hasCut('mon-results')){
  name='crew-mon-results';detail=null;proof=['notice document exam-list','ПРОБНЫЙ ЭКЗАМЕН · ВЫПУСКНОЙ КЛАСС','1. Микаге Рео · 100\n2. Наги Сейширо · 98\n3. Сано Юта · 95\n4. Окада Мэй · 93\n5. Ито Хару · 91\n6. Танака Юи · 90'];
 }
 if(s===5&&p===5){
  if(page===1&&hasCut('tue-match')){name='crew-tue-match';detail=null}
  if(page===2||page===3){name='crew-tue-match';detail=null}
  if(page>=4){if(hasCut('tue-score')){name='crew-tue-score';detail=null}else proof=['notice document','ИТОГ МАТЧА','2 : 1']}
 }
 if(s===6&&p===0&&page<2&&hasCut('tue-stairs-before')){
  name='crew-tue-stairs-before';detail=null;
  if(page===1&&approved('fix-stairs-phone-pocket'))extra='fix-stairs-phone-pocket';
 }
 if((s===0&&p>=6)||s===5||s===6){
  const upcoming={0:['mon-results'],5:['tue-match','tue-score','tue-stairs-before'],6:['tue-stairs-before']}[s];
  for(const id of upcoming||[])if(hasCut(id))prepare('crew-'+id);
 }
 if(s===16){
  if([3,4,7,8,10].includes(p))beat('sat-text','sat-bed');
  if([1,5,9,11].includes(p))beat('sat-wait','sat-bed');
 }
 if(s===17){
  if(p===0&&page>0||p===1||p===2)beat('sat-card','sat-kiosk');
  if(p>=3)beat('sat-kiosk-share','sat-kiosk');
  if(p===8&&state.answer&&state.flags.sat_kiosk==='late')beat('sat-kiosk-touch','sat-kiosk');
 }
 if(s===18){
  if(p===0&&page===1)beat('sat-cone','sat-drill');
  if(p===5){
    if(page===0)beat('sat-late','sat-drill');
    else if(beat('fix-drill-clear','sat-drill')&&approved('fix-drill-cue'))extra='fix-drill-cue';
  }
  if(p>=6)beat('sat-touch','sat-drill');
  if(p===10&&page===0&&approved('sat-phone'))extra='sat-phone';
  if((p===10&&page>=1)||p===11){
    extra=approved('fix-drill-reading')?'fix-drill-reading':approved('sat-phone')?'sat-phone':null;
  }
  if(p>=12){
    const gesture=p===12&&page===0?'fix-drill-cone-read':'fix-drill-cone-lower';
    extra=approved(gesture)?gesture:approved('sat-lift')?'sat-lift':null;
  }
 }
 if(s===21){if(p>=7&&p<=9)beat('sat-service-hand','sat-service');if(p===10)beat('sat-door','sat-service')}
 if(s===22){if(p>=1&&p<=3)beat('sat-key','sat-entry');if(p>=4&&p<=6)beat('sat-ledger','sat-entry');if(p===7)name='sat-turnstile'}
 if(s===8&&p===0&&page===0){name='wed-school-gate';detail=null}
 if(s===11&&state.answer&&page>0&&state.flags.wed_play==='solo'){
   if(approved('fix-goal-clear')&&approved('fix-goal-out')){name='wed-pass';detail='fix-goal-clear';extra='fix-goal-out'}
 }
 if(s===11&&state.answer&&page>0&&state.flags.wed_play==='pass')beat('fix-goal-rustle','wed-pass');
 if(s===12){
  beat('fix-sideline-cart','wed-sideline');
  if((p>0||page>0)&&approved('fix-sideline-cart-settled'))extra='fix-sideline-cart-settled';
 }
 if(s===16){if(p===0&&page===0)beat('fix-bed-before','sat-bed');
   if([1,5,9,11].includes(p)||p===8&&page===0)beat('fix-bed-wait','sat-bed');
   if([4,7,10].includes(p)||p===8&&page>0)beat('fix-bed-reply','sat-bed');
 }
 if(s===17){
   if(p===0&&page===0){name='sat-kiosk';detail=null}
   if(p===0&&page>0)beat('fix-kiosk-tap','sat-kiosk');
   if(p===1||p===2)beat('fix-kiosk-paid','sat-kiosk');
   if(p>=3&&p<=8){beat('fix-kiosk-park','sat-kiosk');if(approved('fix-kiosk-rest'))extra='fix-kiosk-rest';}
   if(p===9){
     beat('fix-kiosk-park','sat-kiosk');
     const action=page===0?'fix-kiosk-grasp':'fix-kiosk-lift';
     if(approved(action))extra=action;else if(page>0)beat('sat-takeback','sat-kiosk');
   }
 }
 if(s===19&&p>=3){
   beat('fix-tap-back','sat-tap');
   if(p===5&&state.answer){
     if(state.flags.sat_response==='alone'&&page===0)beat('fix-tap-away','sat-tap');
     if(state.flags.sat_response==='save'&&page===0&&approved('fix-tap-save'))extra='fix-tap-save';
     if(state.flags.sat_response==='public'&&approved('fix-tap-reply'))extra='fix-tap-reply';
   }
 }
 if(s===20&&p===8&&state.answer){
   if(state.flags.sat_closeness==='kiss'&&page>0)beat('fix-wall-near','sat-wall');
   if(state.flags.sat_closeness==='hand')beat(page===0?'fix-wall-offer':'fix-wall-contact','sat-wall');
 }
 if(s===22){
   if(p===0){if(!beat('fix-entry-idle','sat-entry'))beat('fix-entry-closed','sat-entry');}
   if(p===1){name='sat-entry';detail=null}
   if([2,3].includes(p))beat('fix-entry-closed','sat-entry');
   if(p>=4&&p<=6)beat('fix-entry-pencil','sat-entry');
 }
 const canInsert=id=>Object.hasOwn(window.WHISTLE_INSERTS||{},id);
 const insert=id=>{if(canInsert(id)){name=id;detail=null;extra=null;}};
 if(s===17&&p===3&&page===0)insert('insert-kiosk-cans');
 // Intentional narrative cutaways. Never replace the anchors of adjacent gesture layers.
 if(s===11&&name==='wed-ball')insert('insert-wed-foot');
 if(s===19&&p<=2)insert('insert-tap-close');
 if(s===19&&p===6){
  insert('insert-can-down');
  if(page===0&&name==='insert-can-down')beat('fix-tap-lower','insert-can-down');
 }
 if(s===22){if(p===1)insert('insert-entry-key');if(p===7)insert('insert-turnstile');}
 const pending={10:['insert-wed-foot'],18:['insert-can-down','insert-tap-close'],21:['insert-entry-key','insert-turnstile']}[s];
 for(const id of pending||[])if(canInsert(id))prepare(id);
 if(s===5){
   for(const id of ['tue-receive','tue-impact'])if(canInsert(id))prepare(id);
   prepare('tue-flight-grass');prepare('tue-flight-ball');
   for(const id of ['fix-model-receive','fix-model-impact','fix-model-impact-face'])if(approved(id))prepare('pol-'+id);
   if(p===5&&page===2)insert('tue-receive');
   if(p===5&&page===3)insert('tue-impact');
 }
 if(name!=='tue-impact'||!animateGoal)clearGoalFx();
 const modelFix={ 'tue-receive':'fix-model-receive', 'tue-impact':'fix-model-impact', 'insert-sat-phone':'fix-model-sat-phone' }[name];
 if(modelFix&&approved(modelFix))detail=modelFix;
 if(name==='tue-impact'&&approved('fix-model-impact-face'))extra='fix-model-impact-face';
 if(name==='sat-service'&&approved('fix-model-service'))extra='fix-model-service';
 if(name==='insert-turnstile'&&approved('fix-model-turnstile'))detail='fix-model-turnstile';
 if(s>=23){
   if(s===34){prepare('evidence-now');prepare('evidence-coat')}
   const current=story[s].steps[p], chosen=state.answer&&current.choices?.find(x=>Object.entries(x.effects).every(([k,v])=>state.flags[k]===v));
   name=current.art&&(!current.artUntilNextPage||page===0)?current.art:name;
   const onPage=(at,after)=> (at==null||at===page)&&(!after||page>0);
   proof=onPage(current.proofPage,current.proofAfterPage)&&(!current.proofBeforeAnswer||!state.answer)?current.proofByPage?.[page]||current.proof||null:null;light=current.light||'';
   if(chosen?.finaleArt&&(!chosen.afterPage||page>0))name=chosen.finaleArt;
   if(chosen?.proof&&onPage(chosen.proofPage,chosen.proofAfterPage))proof=chosen.proof;
   if(s===25){
    if(p===1&&page===0){
     name='night-pitch';
     if(approved('night-pitch-kneel'))detail='night-pitch-kneel';
     if(approved('night-pitch-whistle'))extra='night-pitch-whistle';
    }
    if(name==='night-aid'){
     if((p<5||p===5&&page===0)&&approved('night-aid-before'))extra='night-aid-before';
     if(p>=6&&approved('night-aid-case-set'))extra='night-aid-case-set';
    }
   }
   const cue=s===24&&p===3&&chosen?.effects.night_play==='pass'&&page===0?'night-pitch-call':(chosen?.detail&&onPage(chosen.detailPage,chosen.detailAfterPage)?chosen.detail:null)||(onPage(current.detailPage,current.detailAfterPage)?current.detail:null);
   if(cue&&approved(cue))detail=cue;
   if(s===28&&name==='night-canopy'&&p>=2&&approved('night-canopy-down'))detail='night-canopy-down';
   if(s===28&&p===4&&state.flags.bench_lead==='clock'&&proof)
    proof=[proof[0],proof[1],proof[2]+'\nУ скамейки: 21:11 по тем же часам'];
   if(s===23&&p<4&&approved('night-locker-jacket'))extra='night-locker-jacket';
   if(s===24){
    prepare('evening-pass-ball');prepare('evening-pass-turf');
    if(p===4&&state.flags.night_play==='pass'&&approved('night-pitch-pass'))detail='night-pitch-pass';
   }
   if(s===38&&p>=1&&p<=16&&approved('end-statement-held'))detail='end-statement-held';
   if(name==='night-door'&&approved('night-door-collar'))extra='night-door-collar';
   if(name==='night-canopy'&&approved('night-canopy-off'))extra='night-canopy-off';
   if(name==='night-booth'&&light!=='early'&&approved('night-booth-off'))extra='night-booth-off';
   if(name==='voices-bachira'&&approved('voices-bachira-off'))extra='voices-bachira-off';
   if(name==='voices-stairs'&&approved('voices-stairs-off'))extra='voices-stairs-off';
   if(name==='voices-papers'&&p>=2){
    if(approved('voices-papers-summary'))detail='voices-papers-summary';
    // The records are still on the bag while the characters discuss what they can establish.
    if(p<=4)proof=story[33].steps[2].proof;
   }
   if(name==='voices-water'){
    if(p>=6&&approved('voices-water-down'))detail='voices-water-down';
    else if(p>=2&&approved('voices-water-rest'))detail='voices-water-rest';
    else if(p>=1&&approved('voices-water-away'))detail='voices-water-away';
   }
   if(s===34&&name==='voices-compare'){
    if(approved('voices-compare-costume'))detail='voices-compare-costume';
    if(p>=4&&approved('voices-compare-hold'))extra='voices-compare-hold';
   }
   if(name==='voices-exit'){
    if(approved('voices-exit-off'))extra='voices-exit-off';
    if(((s===36&&p>=2)||s===37)&&approved('voices-exit-open'))detail='voices-exit-open';
   }
   if(name==='night-touchline'&&approved('night-touchline-reo'))extra='night-touchline-reo';
   if(name==='night-touchline'&&p===0&&approved('night-touchline-on'))detail='night-touchline-on';
   // The base plate is already lit by the emergency lamp. Drop only the authored floodlight overlay.
   if(s===26&&light==='dim')light='power-out';
   for(const id of [...Object.keys(window.WHISTLE_NIGHT?.edits||{}),...Object.keys(window.WHISTLE_VOICES?.edits||{}),...Object.keys(window.WHISTLE_FINALE?.edits||{})]){
    const x=editMeta(id);
    if([name,plates[s],plates[s+1]].includes(x.base))prepare('pol-'+id);
   }
   for(const x of story[s].steps)if(x.art)prepare(x.art);
 }
 if(s===41&&state.flags.original_custody==='lost'){prepare('end-folder-floor');prepare('end-folder-prop')}
 const compareScreenOff=s===34&&story[s].steps[p].compareScreen==='off';
 const artReady=draw(name,detail,extra,light,compareScreenOff);
 const gateProp=$('gate-prop'), gateBall=gateProp.firstElementChild;
 gateProp.hidden=true;
 for(const a of gateBall.getAnimations())a.cancel();
 if(extra==='gate-wait-reo'&&name==='gate'){
   const ticket=artSeq;
   Promise.all([artReady,prepare('evening-pass-ball')]).then(([,ball])=>{
     if(ticket!==artSeq||!ball||$('art').dataset.extra!=='gate-wait-reo')return;
     gateBall.src=ball;gateProp.hidden=false;fitDetail();
     if(forwardCue&&!still&&!reduceGoalFx.matches&&!document.hidden)gateBall.animate([
       {transform:'translateY(0)'},{transform:'translateY(-42%)',offset:.48},{transform:'translateY(0)'}
     ],{duration:380,easing:'ease-in-out'});
   });
 }
 const passReady=markPass(s===24&&p===3&&page===1&&detail==='night-pitch-pass',forwardCue,artReady);
 markFolder(s===41&&p===2&&page===0&&name==='end-folder',forwardCue,artReady);
 const cue=$('scene-fx');const drillReady=markDrill(s===18&&p===5&&page===1&&detail==='fix-drill-clear',forwardCue,artReady);
 for(const a of cue.getAnimations({subtree:true}))a.cancel();
 if(s>=37&&story[s].steps[p].micro==='cup'&&forwardCue&&page===0&&name==='end-courtyard'&&!still&&!reduceGoalFx.matches){
   const ticket=artSeq;
   artReady.then(()=>{
     if(ticket!==artSeq||still||reduceGoalFx.matches||$('art').dataset.plate!=='end-courtyard')return;
     cue.firstElementChild.animate([{opacity:0,scale:'.7'},{opacity:.43,offset:.32},{opacity:0,scale:'1.2'}],{duration:480,easing:'ease-out'});
     cue.dataset.count=String(Number(cue.dataset.count||0)+1);
   });
 }
 let goalReady=passReady||drillReady||artReady;
 if(animateGoal&&name==='tue-impact'&&!still&&!reduceGoalFx.matches){
   const ticket=artSeq;
   goalReady=Promise.all([artReady,prepare('tue-flight-grass'),prepare('tue-flight-ball')]).then(([,grass,ball])=>{
     if(ticket!==artSeq||still||reduceGoalFx.matches||document.hidden||$('art').dataset.plate!=='tue-impact')return;
     const fx=$('goal-fx');
     clearGoalFx();
     if(grass&&ball){
       fx.querySelector('.goal-grass').src=grass;
       fx.querySelector('.goal-flight img').src=ball;
       fx.classList.add('flight');
     }
     void fx.offsetWidth;fx.classList.add('play');
     fx.dataset.count=String(Number(fx.dataset.count||0)+1);
     if(fx.classList.contains('flight')){
       // Start the audio contact from this same paint timeline, not a free-running timeout.
       const clock=goalClock=fx.querySelector('.goal-net').animate([],315);
       return {contact:clock.finished.then(()=>true,()=>false)};
     }
   });
 }
if(s<plates.length-1)warmPlate(plates[s+1]);if(s===7){warmPlate('wed-cold');prepare('wed-school-gate')}lookAhead(s);
 const box=$('proof'), fingerprint=JSON.stringify(proof);
 if(box.dataset.proof!==fingerprint){
  box.dataset.proof=fingerprint;box.replaceChildren();
  if(proof){
   box.className=proof[0]+' nudge';
   const tag=document.createElement('span');tag.textContent=proof[1];box.append(tag);
   if(Array.isArray(proof[2])){
    const dates=document.createElement('dl');
    for(const [label,value] of proof[2]){
     const cell=document.createElement('div'),term=document.createElement('dt'),data=document.createElement('dd');
     term.textContent=label;data.textContent=value;cell.append(term,data);dates.append(cell);
    }
    box.append(dates);
   }else if(box.classList.contains('exam-list')){
    const scores=document.createElement('div');scores.className='exam-scores';
    for(const text of proof[2].split('\n')){const row=document.createElement('div');row.textContent=text;scores.append(row,document.createTextNode('\n'));}
    box.append(scores);
   }else box.append(document.createTextNode(proof[2]));
  }
 }
 box.hidden=!proof;
 return goalReady;
}
function restoreSheetFrame(){
 if($('game').dataset.scene!==String(state.s))visual(state.s,state.p);
}
function focusReaderSheet(id){
 const panel=$('sheet'),heading=panel.querySelector('h1');
 heading.id=id;heading.tabIndex=-1;panel.setAttribute('aria-labelledby',id);
 fitDetail();heading.focus({preventScroll:true});
}
function render(animateGoal=false,forwardSound=false){
 if(peek.getAttribute('aria-pressed')==='true')inspectArt(false);
 state.page=page;save();
 const review=evidenceType();
 $('open-evidence').hidden=!review;
 if(review)$('open-evidence').textContent=review==='paper'?'Сверить бумаги':'Сверить кадры';
 if(state.chapterBreak){window.WHISTLE_PHONE.clear();restoreSheetFrame();window.WHISTLE_SOUND.scene(null);$('proof').hidden=true;$('dialogue').hidden=true;
  const n=Math.max(0,chapterStops.indexOf(state.s)),[title,summary,proceed]=chapterCards[n];
  sheet('ГЛАВА '+String(n+1).padStart(2,'0')+' / 06 · ЗАВЕРШЕНА',title,[summary],'chapter-break');
  textButton('К главе '+(n+2),proceed).className='reader-sheet-primary chapter-proceed';
  textButton('Вернуться к реплике',rewind);
  textButton('Скачать сохранение',exportCurrent);
  focusReaderSheet('chapter-break-title');return
 }
 if(state.end){window.WHISTLE_PHONE.clear();restoreSheetFrame();window.WHISTLE_SOUND.scene(null);$('proof').hidden=true;$('dialogue').hidden=true;
  const f=state.flags, result=f.ending_variant==='blame'?
    (f.blame_correction==='sent'?'Исправление отправлено. Первое обвинение уже разошлось.':f.blame_correction==='kept'?'Исправление осталось в черновике. Другие продолжают пересылать обвинение.':null):
    f.ending_variant==='pass'?(f.original_custody==='isagi'?'Исаги передал оригинал. Источник голоса пока не установлен.':f.original_custody==='lost'?'Все вышли. Дежурному передали номер, но не подлинник.':null):f.ending_variant==='alone'?
    (f.search_lead==='message'?'Время сообщения Рео записали. Его всё ещё ищут.':f.search_lead==='witnesses'?'Два показания записали отдельно. Рео всё ещё ищут.':null):null;
  sheet('ГЛАВА 06 · КОНЕЦ',finale.labels[f.ending_variant]||'После тишины',[...(result?[result]:[]),'Это рабочая сборка, постановка и озвучка ещё не закончены.'],'ending');
  const endSheet=$('sheet'),build=endSheet.querySelector('p:last-of-type');build.className='ending-build';endSheet.append(build);
  textButton('Вернуться к реплике',rewind).className='reader-sheet-primary';
  textButton('Скачать сохранение',exportCurrent);
  textButton('В главное меню',menu);
  focusReaderSheet('ending-title');return}
 const cur=item();$('dialogue').hidden=false;const choosing=Boolean(cur.choices&&!state.answer);
 const view=readingView(sceneText(cur)||'Как поступить?'),pages=view.pages;
 page=view.index;state.page=page;state.reading=view.token;save();
 const current=story[state.s];$('chapter').textContent=(current.chapter===2?'СРЕДА · ':current.chapter===3?'СУББОТА · ':current.chapter===4?'СУББОТА, ВЕЧЕР · ':current.chapter===5?'СУББОТА, НОЧЬ · ':current.chapter===6?'ГЛАВА 06 · ':'')+(cur.time||current.time)+' · '+current.title;
 if(state.s===8&&state.p===0)$('chapter').textContent='СРЕДА · '+(page===0?'07:00':'08:00')+' · '+current.title;
 if(state.s===5&&state.p===5)$('chapter').textContent=['Вторник, 16:40 · Калитку открывают','Вторник · Матч','Вторник · При счёте 1:1','Вторник · Решающий удар','Вторник · После финального свистка'][Math.min(page,4)];
 if(state.s===0&&state.p===10&&page>0&&window.WHISTLE_POPULATION?.cuts?.['mon-results'])$('chapter').textContent='Понедельник · Результаты пробника';
 $('who').textContent=choosing?'Выбор Наги':state.answer?'Наги':cur.speaker;
 if($('line').textContent!==view.parts[view.part])$('line').textContent=view.parts[view.part];
 const box=$('choices');box.replaceChildren();if(choosing)for(const opt of cur.choices){const b=make(opt.label,()=>choose(opt));b.setAttribute('aria-label',opt.label);box.append(b)}
 $('back').disabled=!(view.part||page||state.rewind.length);$('next').hidden=choosing;$('next').firstChild.textContent=view.total>1?'Дальше '+view.number+'/'+view.total+' ':'Дальше ';
 window.WHISTLE_PHONE.sync({scene:state.s,step:state.p,page,pages:pages.length,answer:state.answer,flags:state.flags,story,choices:choosing?cur.choices:[],choose,read:go});
 const ready=visual(state.s,state.p,animateGoal===true,forwardSound);
 window.WHISTLE_SOUND.scene({s:state.s,p:state.p,page,answer:Boolean(state.answer),stairs:state.flags.stairs_response,play:state.flags.wed_play,bond:state.flags.wed_bond,nightPlay:state.flags.night_play,officeCustody:state.s===35?state.flags.original_custody:null,phoneArrival:state.s===3&&state.p===0&&page===pages.length-1||state.s===16&&[2,6,11].includes(state.p)&&page===0},{forward:forwardSound,ready});
}
$('next').onclick=go;$('back').onclick=rewind;
// A journal key maps to the same snapshot used by single-step rewind.
let journalReturn=null;
function journalRows(){
 const positions=new Map();
 state.rewind.forEach((snap,index)=>{
  const e=state.log[snap.count];
  const step=story[snap.s]?.steps[snap.p];
  if(!e||!step||positions.has(snap.count))return;
  if(Number.isInteger(e.scene)&&e.scene!==snap.s)return;
  // Old entries may have no scene; match what their snapshot actually represents.
  if(e.who==='Выбор'){
   if(snap.answer||!step.choices?.some(c=>c.label===e.text))return;
  }else if(e.who==='После выбора'){
   if(snap.answer!==e.text)return;
  }else if(step.speaker!==e.who||(!Number.isInteger(e.scene)&&step.text!==e.text))return;
  positions.set(snap.count,index);
 });
 return state.log.map((e,i)=>{
  const at=positions.get(i),s=state.rewind[at]?.s??e.scene,chapter=story[s]?.chapter??(story[s]?1:null);
  return {who:e.who,text:e.text,chapter,scene:story[s]?.title??'',at,index:i};
 });
}
function journalJump(row){
 if(!live||!Number.isInteger(row.at))return false;
 const a=state.rewind[row.at];
 if(!a||a.count!==row.index||!validPos(a.s,a.p))return false;
 if(!journalReturn)journalReturn=structuredClone(state);
 state={...state,s:a.s,p:a.p,flags:{...a.flags},answer:a.answer||null,reading:null,end:false,chapterBreak:false,
    log:state.log.slice(0,a.count),rewind:state.rewind.slice(0,row.at)};
 page=0;$('overlay').hidden=true;render();return true;
}
function journalUndo(){
 if(!live||!journalReturn)return false;
 state=journalReturn;journalReturn=null;page=state.page||0;
 $('overlay').hidden=true;render();return true;
}
$('journal').onclick=()=>window.WHISTLE_JOURNAL.open({rows:live?journalRows():[],canUndo:Boolean(live&&journalReturn),jump:journalJump,undo:journalUndo});
const evidenceClips=[
 ['evidence-now','Сейчас','Крючок пуст. Часы у поля остановились в 21:12.','Пустой крючок на стойке у окна'],
 ['evidence-coat','Пересланный ролик','21:40 — метка в углу ролика, не подтверждённое время. На крючке виден рукав.','Куртка на том же крючке'],
 ['evidence-coat','Видео с разминки','Тот же рукав и та же складка. Голоса Рео в этой записи нет.','Та же куртка на том же крючке']
];
const evidencePaper=[
 ['Полоска','Регистрационная полоска','Араи · А-047\nВходящая запись: 18 мая','Исаги получил её у двери перед матчем. Текста заявления и подписи о приёме на полоске нет.'],
 ['Заявление','Заявление Араи','А-047 · принято 18 мая\n«На внутренней стороне бирки было моё имя».','В заявлении Араи просит сверить его слова у свидетеля. Подпись о приёме относится к этому листу.'],
 ['Сводка','Сводка по делу','А-047\nОтметка: закрыто 17 мая','Номер тот же. Строки о бирке и просьбы проверить слова у свидетеля здесь нет.']
];
function evidenceType(){
 if(!live||state.chapterBreak||state.end)return null;
 if(state.s===34&&state.p>=4)return 'clip';
 if(state.s===35&&state.p>=6&&state.flags.original_found)return 'paper';
 return null;
}
const evidenceTabs=[...document.querySelectorAll('#evidence-tabs button')];
let shownEvidence='clip';
function showEvidence(i){
 const img=$('evidence-preview').querySelector('img'),paper=$('evidence-document'),isPaper=shownEvidence==='paper';
 paper.hidden=!isPaper;img.hidden=isPaper;
 if(isPaper){
  const [,title,fragment,caption]=evidencePaper[i];
  paper.textContent=fragment;
  $('evidence-heading').textContent=title;$('evidence-caption').textContent=caption;
 }else{
  const [image,title,text,alt]=evidenceClips[i];
  img.src=window.WHISTLE_IMAGES?.[image]||'assets/'+image+'.webp';img.alt=alt;
  $('evidence-heading').textContent=title;$('evidence-caption').textContent=text;
 }
 evidenceTabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
evidenceTabs.forEach((b,i)=>b.onclick=()=>showEvidence(i));
$('open-evidence').onclick=()=>{
 const available=evidenceType();if(!available)return;
 shownEvidence=available;
 const isPaper=available==='paper';
 $('compare-title').textContent=isPaper?'Три бумаги':'Три кадра';
 $('evidence-tabs').setAttribute('aria-label',isPaper?'Выбрать документ':'Выбрать кадр');
 evidenceTabs.forEach((b,i)=>b.textContent=isPaper?evidencePaper[i][0]:['Сейчас','Ролик','Разминка'][i]);
 showEvidence(0);$('compare-evidence').showModal();evidenceTabs[0].focus();
};
$('close-evidence').onclick=()=>$('compare-evidence').close();
$('saveCopy').onclick=exportCurrent;
document.addEventListener('keydown',e=>{if(!live||!$('overlay').hidden||$('history').open||$('sound-settings').open||$('compare-evidence').open||$('story-phone').open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.key==='ArrowLeft'){e.preventDefault();rewind()}
 if(e.key==='ArrowRight'||(e.key==='Enter'&&document.activeElement?.tagName!=='BUTTON')){e.preventDefault();go()}
});
let width=innerWidth,height=innerHeight;addEventListener('resize',()=>{if(width===innerWidth&&height===innerHeight)return;width=innerWidth;height=innerHeight;if(live&&!state.end&&!state.chapterBreak)render();fitDetail()});warning();
