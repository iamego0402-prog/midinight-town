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
 // One scheduled broadcast, in China Standard Time.
 const start=Date.parse('2026-12-31T00:00:00+08:00'),end=Date.parse('2027-01-01T00:00:00+08:00');
 let broadcast=null,modeTimer,chosen='',savedTime=0,started=false;
 const heading=panel.querySelector('header strong');
 function checkMode(){
  if(!cycle)return;
  const now=Date.now()+offset,active=now>=start&&now<end;
  clearTimeout(modeTimer);
  if(now<end)modeTimer=setTimeout(checkMode,Math.min(2147483647,(active?end:start)-now+5));
  if(active===broadcast)return;
  if(broadcast===false)savePosition();
  detach();clearTimeout(timer);broadcast=active;
  heading.textContent=active?'跨年电台':'零点点歌';
  seek.setAttribute('aria-label',active?'直播进度':'播放进度');
  list.setAttribute('aria-label',active?'直播歌单':'点击歌曲立即播放，仅自己收听');
  hint.textContent=active?'♫ 收听跨年电台':'♫ 点一首歌';
  report();sync();updateRows();controls()
 }
 function updateRows(){
  rows.forEach((row,i)=>{
   row.disabled=broadcast;
   row.style.cursor=broadcast?'default':'pointer';
   row.querySelector('.trackTime').textContent=broadcast?clock(tracks[i].duration):i===index&&started?'重播':'点歌';
   row.querySelector('small').textContent=subtitle(tracks[i])+(broadcast?'':' · '+clock(tracks[i].duration))
  })
 }
 function savePosition(){
  if(!broadcast&&loaded>=0&&audio.readyState>=1)savedTime=audio.currentTime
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
 const live=()=>broadcast?slot(Date.now()+offset):{
  i:Math.max(0,tracks.findIndex(t=>t.audio===chosen)),at:loaded>=0?audio.currentTime:savedTime
 };
 function position(){
  if(!cycle)return;
  const {i,at}=live(),duration=tracks[i].duration;
  seek.disabled=broadcast||loaded<0||audio.readyState<1;seek.max=duration;seek.value=at;
  seek.style.setProperty('--progress',100*at/duration+'%');
  seek.setAttribute('aria-valuetext',clock(at)+' / '+clock(duration));
  el('elapsed').textContent=clock(at);el('totalTime').textContent=clock(duration)
 }
 function controls(){
  const action=wanted?'暂停收听':broadcast?'收听电台':'播放';
  label(play,action);label(next,action);
  next.dataset.live=wanted?'1':'0';next.dispatchEvent(new Event('radiochange'));
  player.classList.toggle('running',wanted);
  hint.hidden=started||!panel.hidden||!cycle;
  state.textContent=wanted&&audio.muted?'静音':wanted?(audio.readyState<3?'连接中':broadcast?'直播中':'播放中'):broadcast?'待收听':started?'已暂停':'仅自己听';
  mute.setAttribute('aria-pressed',String(audio.muted));
  label(mute,audio.muted?'取消静音':'静音');
  deck.setAttribute('aria-label',(panel.hidden?'打开':'收起')+heading.textContent);
  if(index>=0)deck.title=heading.textContent+' · '+tracks[index].title
 }
 function reveal(){
  const row=rows[index];
  if(!row||panel.hidden)return;
  list.scrollTop=row.offsetTop-Math.max(0,(list.clientHeight-row.offsetHeight)/2)
 }
 function toggleList(visible,focus=false){
  if(panel.hidden===!visible)return;
  panel.hidden=!visible;controls();deck.setAttribute('aria-expanded',String(visible));
  if(visible){reveal();position()}
  else if(focus)deck.focus({preventScroll:true})
 }

 function detach(){
  request++;loaded=-1;audio.pause();audio.removeAttribute('src');audio.load()
 }
 function stop(){
  started=true;wanted=false;
  if(broadcast)detach();else{request++;audio.pause();savePosition()}
  controls()
 }
 function correct(){
  if(!broadcast||!wanted||loaded<0||audio.readyState<1||audio.seeking)return;
  const {i,at}=live();
  if(i===loaded&&Math.abs(audio.currentTime-at)>.85&&at<audio.duration)audio.currentTime=at
 }
 function fail(){
  stop();detach();report('连接中断，请点击播放重试。')
 }
 function tune(){
  const id=++request;
  loading=Date.now();
  if(loaded!==index){
   loaded=index;audio.src=tracks[index].audio;
   audio.currentTime=broadcast?live().at:savedTime
  }
  audio.play().catch(e=>{
   if(id!==request)return;
   if(e.name!=='NotAllowedError')return fail();
   stop();report('请轻点播放键继续收听。')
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
  if(wanted&&(!audio.muted||!broadcast)){
   if(loaded!==index)tune();
   else if(audio.readyState<3&&Date.now()-loading>20000)fail();
   else correct()
  }
  clearTimeout(timer);
  if(broadcast)timer=setTimeout(sync,Math.max(30,Math.min((tracks[i].duration-at)*1000+8,wanted||!panel.hidden?1000:60000)))
 }
 function listen(){
  if(!cycle||wanted)return;
  started=true;audio.muted=false;wanted=true;report();
  const resume=!broadcast&&loaded>=0;
  sync();if(resume)tune();changeLabel(tracks[index]);updateRows();controls()
 }
 function toggle(){
  if(wanted)stop();else listen()
 }
 function onEntry(){
  if(document.hidden||!cycle)return;
  checkMode();sync()
 }
 function choose(i,manual){
  if(broadcast)return;
  chosen=tracks[i].audio;savedTime=0;started=wanted=true;
  if(manual)audio.muted=false;
  report();detach();sync();changeLabel(tracks[i]);updateRows();controls()
 }
 hint.onclick=()=>broadcast?listen():deck.click();
 function build(track,i){
  const item=document.createElement('li'),button=document.createElement('button');
  button.type='button';button.className='track';
  button.innerHTML='<span class="trackIndex"></span><span class="trackInfo"><strong></strong><small></small></span><span class="trackTime"></span>';
  button.querySelector('.trackIndex').textContent=String(i+1).padStart(2,'0');
  button.querySelector('strong').textContent=track.title;
  button.querySelector('small').textContent=subtitle(track);
  button.querySelector('.trackTime').textContent=clock(track.duration);
  button.title=track.title+' · '+subtitle(track);
  button.onclick=()=>choose(i,true);
  rows.push(button);item.append(button);list.append(item)
 }

 deck.onclick=()=>{toggleList(panel.hidden);if(!panel.hidden&&cycle){sync();changeLabel(tracks[index])}};
 el('closeList').onclick=()=>toggleList(false,true);
 next.onclick=play.onclick=toggle;
 mute.onclick=()=>{
  audio.muted=!audio.muted;
  if(wanted&&broadcast){if(audio.muted)detach();else{sync();changeLabel(tracks[index])}}
  controls()
 };
 audio.addEventListener('loadedmetadata',()=>{correct();position()});
 audio.addEventListener('timeupdate',()=>{if(!broadcast&&!panel.hidden)position()});
 seek.oninput=()=>{if(!broadcast&&loaded>=0){audio.currentTime=Number(seek.value);position()}};
 audio.addEventListener('playing',()=>{correct();controls()});
 audio.addEventListener('waiting',()=>{loading=Date.now();controls()});
 audio.addEventListener('ended',()=>{
  if(!wanted||!audio.ended)return;
  if(broadcast){detach();sync()}else choose((index+1)%tracks.length,false)
 });
 audio.addEventListener('error',()=>{if(audio.error&&loaded>=0)fail()});
 audio.addEventListener('pause',()=>{if(wanted&&!audio.muted&&audio.paused&&!audio.ended&&loaded>=0&&audio.readyState>=2)stop()});
 document.addEventListener('visibilitychange',onEntry);
 window.addEventListener('pageshow',onEntry);
 window.addEventListener('pagehide',stop);
 document.addEventListener('pointerdown',e=>{if(!player.contains(e.target))toggleList(false)},true);
 document.addEventListener('focusin',e=>{if(!player.contains(e.target))toggleList(false)});
 document.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();toggleList(false,true)}
 },true);
 // Keep a single source of music when multiple tabs share the same room.
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('midnight-post-audio'):null;
 if(channel){
  audio.addEventListener('playing',()=>channel.postMessage('playing'));
  channel.onmessage=()=>{if(wanted)stop()}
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

  if(cycle){savePosition();detach();list.replaceChildren();rows.length=0;index=-1}
  if(!data.some(t=>t.audio===chosen)){chosen=data[0].audio;savedTime=0}
  tracks=data;cycle=tracks.reduce((s,t)=>s+t.duration,0);tracks.forEach(build);
  el('trackCount').textContent=tracks.length+' 首';
  play.disabled=next.disabled=false;
  broadcast=null;checkMode()
 }).catch(()=>{if(!cycle){el('nowTitle').textContent='电台未连接';report('请刷新页面重试。')}else setTimeout(refreshList,30000)}).finally(()=>{fetching=false})
 }
 window.addEventListener('townplaylist',refreshList);refreshList()
})();
