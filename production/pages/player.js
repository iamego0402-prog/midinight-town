(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 const audio=el('townAudio'),deck=el('recordToggle'),mute=el('recordMute'),next=el('recordNext');
 const player=deck.parentElement,panel=el('playlist'),list=el('trackList'),play=el('playSong');
 const seek=el('seekSong'),warning=el('playerError'),state=el('playerState');
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const label=(button,text)=>{button.setAttribute('aria-label',text);button.title=text};
 const subtitle=t=>t.artist||t.album;
 const rows=[];
 const labels={};
 const disc=el('recordArt'),fallback=document.createElement('canvas');
 fallback.width=disc.width;fallback.height=disc.height;
 fallback.getContext('2d').drawImage(disc,0,0);
 disc.width=disc.height=96;
 const ink=disc.getContext('2d');
 let pendingCover=null;
 function paintLabel(image){
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  const side=Math.min(w,h);
  ink.imageSmoothingEnabled=image!==fallback;
  ink.imageSmoothingQuality='high';
  ink.clearRect(0,0,disc.width,disc.height);
  ink.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,disc.width,disc.height)
 }
 paintLabel(fallback);
 function changeLabel(track){
  if(track.cover&&(disc.dataset.cover===track.cover&&!pendingCover||pendingCover?.getAttribute?.("src")===track.cover))return;
  if(pendingCover){
   pendingCover.onload=pendingCover.onerror=null;
   pendingCover.removeAttribute('src');pendingCover=null
  }
  delete disc.dataset.cover;
  paintLabel(fallback);
  const cover=track.cover?track.cover:null;
  if(!cover||pendingCover?.src===cover)return;
  const image=pendingCover=new Image();
  image.decoding='async';image.fetchPriority='low';
  image.onload=()=>{
   if(image!==pendingCover)return;
   paintLabel(image);disc.dataset.cover=cover;pendingCover=null
  };
  image.onerror=()=>{
   if(image!==pendingCover)return;
   if(image.src.startsWith('data:'))image.src=cover;
   else pendingCover=null
  };
  image.crossOrigin='anonymous';image.src=labels[cover]||cover
 }
 let tracks=[],index=-1,request=0,wanted=false;
 const hint=el('radioHint');
 // One automatic attempt per visible visit. Only a real gesture may retry
 // a policy rejection. Pause, mute and another tab taking over disarm it.
 let entry='new';
 function setEntry(value){
  entry=value;hint.hidden=value!=='blocked'||!panel.hidden
 }
 audio.crossOrigin='anonymous';audio.volume=.42;
 function report(text=''){
  warning.hidden=!text;warning.textContent=text
 }

 let offset=0,cycle=0,loaded=-1,timer=0,loading=0;
 function slot(ms){
  let at=((ms/1000)%cycle+cycle)%cycle;
  for(let i=0;i<tracks.length;i++){
   if(at<tracks[i].duration)return {i,at};
   at-=tracks[i].duration
  }
  return {i:0,at:0}
 }
 const live=()=>slot(Date.now()+offset);
 function position(){
  if(!cycle)return;
  const {i,at}=live(),duration=tracks[i].duration;
  seek.disabled=true;seek.max=duration;seek.value=at;
  seek.style.setProperty('--progress',100*at/duration+'%');
  seek.setAttribute('aria-valuetext',clock(at)+' / '+clock(duration));
  el('elapsed').textContent=clock(at);el('totalTime').textContent=clock(duration)
 }
 function controls(){
  const action=wanted?'暂停收听':'收听电台';
  label(play,action);label(next,action);
  next.dataset.live=wanted?'1':'0';next.dispatchEvent(new Event('radiochange'));
  player.classList.toggle('running',wanted);
  state.textContent=wanted&&audio.muted?'静音':wanted?(audio.readyState<3?'连接中':'直播中'):'待收听';
  mute.setAttribute('aria-pressed',String(audio.muted));
  label(mute,audio.muted?'取消静音':'静音');
  if(index>=0)deck.title='零点电台 · '+tracks[index].title
 }
 function reveal(){
  const row=rows[index];
  if(!row||panel.hidden)return;
  list.scrollTop=row.offsetTop-Math.max(0,(list.clientHeight-row.offsetHeight)/2)
 }
 function toggleList(visible,focus=false){
  if(panel.hidden===!visible)return;
  panel.hidden=!visible;setEntry(entry);deck.setAttribute('aria-expanded',String(visible));
  deck.setAttribute('aria-label',visible?'收起零点电台':'打开零点电台');
  if(visible){reveal();position()}
  else if(focus)deck.focus({preventScroll:true})
 }

 function detach(){
  request++;loaded=-1;audio.pause();audio.removeAttribute('src');audio.load()
 }
 function stop(){
  setEntry('done');wanted=false;detach();controls()
 }
 function correct(){
  if(!wanted||loaded<0||audio.readyState<1||audio.seeking)return;
  const {i,at}=live();
  if(i===loaded&&Math.abs(audio.currentTime-at)>.85&&at<audio.duration)audio.currentTime=at
 }
 function fail(){
  stop();report('连接中断，请点击收听重试。')
 }
 function tune(){
  const id=++request;
  loaded=index;loading=Date.now();audio.src=tracks[index].audio;
  audio.currentTime=live().at;
  audio.play().catch(e=>{
   if(id!==request)return;
   if(e.name!=='NotAllowedError')return fail();
   stop();setEntry('blocked');report('轻点小镇或播放键，加入零点电台。')
  })
 }
 function sync(){
  if(!cycle)return;
  const {i,at}=live();
  if(index!==i){
   rows[index]?.removeAttribute('aria-current');index=i;
   const t=tracks[i];rows[i].setAttribute('aria-current','true');
   el('nowTitle').textContent=t.title;el('nowArtist').textContent=subtitle(t);
   el('nowArtist').title=t.album;
   if((wanted&&!audio.muted)||!panel.hidden)changeLabel(t);
   controls();reveal()
  }
  if(!panel.hidden)position();
  if(wanted&&!audio.muted){
   if(loaded!==index)tune();
   else if(audio.readyState<3&&Date.now()-loading>20000)fail();
   else correct()
  }
  clearTimeout(timer);
  timer=setTimeout(sync,Math.max(30,Math.min((tracks[i].duration-at)*1000+8,wanted||!panel.hidden?1000:60000)))
 }
 function listen(){
  if(!cycle||wanted)return;
  setEntry('done');audio.muted=false;wanted=true;report();
  sync();changeLabel(tracks[index]);controls()
 }
 function toggle(){
  if(wanted)stop();else listen()
 }
 function onEntry(){
  if(document.hidden||!cycle)return;
  if(entry==='new'&&!audio.muted)listen();else sync()
 }
 function gesture(e){
  if(entry!=='blocked'||document.hidden||!e.isTrusted||audio.muted)return;
  if(e.type==='keydown'&&(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!['Enter',' '].includes(e.key)))return;
  if(e.type==='pointerup'&&(e.button!==0||!e.isPrimary))return;
  if(e.type==='touchend'&&e.touches.length)return;
  if(e.target.closest?.('#recordMute,#recordNext,#radioHint,#playlist,input,textarea,select,a,[contenteditable]'))return;
  listen()
 }
 for(const type of ['click','pointerup','touchend','keydown']){
  document.addEventListener(type,gesture,{capture:true,passive:true})
 }
 hint.onclick=listen;
 function build(track,i){
  const item=document.createElement('li'),button=document.createElement('button');
  button.type='button';button.className='track';
  button.innerHTML='<span class="trackIndex"></span><span class="trackInfo"><strong></strong><small></small></span><span class="trackTime"></span>';
  button.querySelector('.trackIndex').textContent=String(i+1).padStart(2,'0');
  button.querySelector('strong').textContent=track.title;
  button.querySelector('small').textContent=subtitle(track);
  button.querySelector('.trackTime').textContent=clock(track.duration);
  button.title=track.title+' · '+subtitle(track);
  button.disabled=true;button.style.cursor='default';
  rows.push(button);item.append(button);list.append(item)
 }

 deck.onclick=()=>{toggleList(panel.hidden);if(!panel.hidden&&cycle){sync();changeLabel(tracks[index])}};
 el('closeList').onclick=()=>toggleList(false,true);
 next.onclick=play.onclick=toggle;
 mute.onclick=()=>{
  const pending=entry!=='done';
  setEntry('done');report();audio.muted=!audio.muted;
  if(audio.muted&&pending)wanted=true;
  if(wanted){if(audio.muted)detach();else if(cycle){sync();changeLabel(tracks[index])}else {wanted=false;setEntry('new')}}
  controls()
 };
 audio.addEventListener('loadedmetadata',correct);
 audio.addEventListener('playing',()=>{correct();controls()});
 audio.addEventListener('waiting',()=>{loading=Date.now();controls()});
 audio.addEventListener('ended',sync);
 audio.addEventListener('error',()=>{if(audio.error&&loaded>=0)fail()});
 audio.addEventListener('pause',()=>{if(wanted&&!audio.muted&&audio.paused&&!audio.ended&&loaded>=0&&audio.readyState>=2)stop()});
 document.addEventListener('visibilitychange',onEntry);
 window.addEventListener('pageshow',onEntry);
 window.addEventListener('pagehide',()=>{
  const resume=wanted&&!audio.muted||entry==='new',blocked=entry==='blocked';
  stop();if(resume||blocked)setEntry(resume?'new':'blocked')
 });
 document.addEventListener('pointerdown',e=>{if(!player.contains(e.target))toggleList(false)},true);
 document.addEventListener('focusin',e=>{if(!player.contains(e.target))toggleList(false)});
 document.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();toggleList(false,true)}
 },true);
 // Keep a single source of music when multiple tabs share the same room.
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('midnight-post-audio'):null;
 if(channel){
  audio.addEventListener('playing',()=>channel.postMessage('playing'));
  channel.onmessage=()=>{if(wanted)stop();else {setEntry('done');report()}}
 }

 play.disabled=next.disabled=seek.disabled=true;
 let fetching=false;
 function refreshList(){
 if(fetching)return;
 fetching=true;
 const sent=Date.now();
 fetch('/playlist.json',{cache:'no-store'}).then(r=>{
  if(!r.ok)throw Error();
  const now=Date.now(),server=Number(r.headers.get('X-Town-Time'));
  if(server)offset=server-(sent+now)/2;
  return r.json()
 }).then(data=>{
  if(!data.length||data.some(t=>!(t.duration>0)))throw Error();

  if(cycle){detach();list.replaceChildren();rows.length=0;index=-1}
  tracks=data;cycle=tracks.reduce((s,t)=>s+t.duration,0);tracks.forEach(build);
  el('trackCount').textContent=tracks.length+' 首';
  play.disabled=next.disabled=false;
  if(entry==='new')onEntry();else sync()
 }).catch(()=>{if(!cycle){el('nowTitle').textContent='电台未连接';report('请刷新页面重试。')}else setTimeout(refreshList,30000)}).finally(()=>{fetching=false})
 }
 window.addEventListener('townplaylist',refreshList);refreshList()
})();
