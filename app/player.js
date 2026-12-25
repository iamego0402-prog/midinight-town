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
 const labels=/*DISC_LABELS*/{};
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
  if(pendingCover){
   pendingCover.onload=pendingCover.onerror=null;
   pendingCover.removeAttribute('src');pendingCover=null
  }
  delete disc.dataset.cover;
  paintLabel(fallback);
  const cover=track.cover;
  if(!cover)return;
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
  image.src=labels[cover]||cover
 }
 let tracks=[],index=-1,started=false,request=0,wanted=false,watchdog=0,retries=0;
 audio.volume=.42;
 function report(text=''){
  warning.hidden=!text;warning.textContent=text
 }
 function position(){
  const duration=Number.isFinite(audio.duration)?audio.duration:tracks[index]?.duration||1;
  const time=audio.currentTime||0;
  seek.disabled=audio.readyState<1;seek.max=duration;seek.value=time;
  seek.style.setProperty('--progress',100*Math.min(time/duration,1)+'%');
  seek.setAttribute('aria-valuetext',clock(time)+' / '+clock(duration));
  el('elapsed').textContent=clock(time);el('totalTime').textContent=clock(duration)
 }
 function controls(){
  const running=!audio.paused&&!audio.ended&&!audio.error;
  const status=running?(audio.readyState<3?(retries?'重新连接…':'缓冲中…'):'播放中'):started?'已暂停':'';
  if(state.textContent!==status)state.textContent=status;
  player.classList.toggle('running',running);
  label(play,running?'暂停':'播放');
  mute.setAttribute('aria-pressed',String(audio.muted));
  label(mute,audio.muted?'取消静音':'静音');
  if(index>=0)deck.title=(running?'正在播放 · ':'播放列表 · ')+tracks[index].title+(audio.muted?'（静音）':'')
 }
 function reveal(){
  const row=rows[index];
  if(!row||panel.hidden)return;
  list.scrollTop=row.offsetTop-Math.max(0,(list.clientHeight-row.offsetHeight)/2)
 }
 function toggleList(visible,focus=false){
  if(panel.hidden===!visible)return;
  panel.hidden=!visible;deck.setAttribute('aria-expanded',String(visible));
  deck.setAttribute('aria-label',visible?'收起播放列表':'打开播放列表');
  if(visible){reveal();position()}
  else if(focus)deck.focus({preventScroll:true})
 }
 function stop(){
  wanted=false;request++;clearTimeout(watchdog);audio.pause();controls()
 }
 function loadTrack(offset=0){
  const src=new URL(tracks[index].audio,location.href);
  src.searchParams.set('stream','2');
  if(retries)src.searchParams.set('retry',String(request));
  audio.src=src.href;audio.load();
  if(offset>0)audio.currentTime=offset
 }
 function choose(n){
  stop();retries=0;
  if(index>=0)rows[index].removeAttribute('aria-current');
  index=(n+tracks.length)%tracks.length;
  const track=tracks[index];
  rows[index].setAttribute('aria-current','true');
  el('nowTitle').textContent=track.title;
  el('nowArtist').textContent=subtitle(track);
  el('nowArtist').title=track.album;
  loadTrack();
  changeLabel(track);
  report();controls();position();reveal()
 }
 function waitForGesture(waiting){
  player.classList.toggle('needsTap',waiting)
 }
 function watch(){
  clearTimeout(watchdog);
  if(!wanted)return;
  const id=request;
  watchdog=setTimeout(()=>recover(id),10000)
 }
 function recover(id){
  if(!wanted||id!==request)return;
  const offset=audio.currentTime;
  stop();
  if(retries===0){
   retries++;loadTrack(offset);start(true,true);return
  }
  started=false;report('连接中断，点播放重试或选择其他歌曲。');
  toggleList(true);controls()
 }
 async function start(automatic=false,retrying=false){
  if(index<0)return;
  if(!retrying){
   const reload=audio.error||retries>0&&!started;
   retries=0;
   if(reload)loadTrack(audio.currentTime)
  }
  const id=++request;
  waitForGesture(false);started=true;wanted=true;report();watch();
  try{
   await audio.play()
  }catch(e){
   if(id!==request||!wanted)return;
   if(e.name!=='NotAllowedError'){recover(id);return}
   wanted=false;clearTimeout(watchdog);
   if(automatic&&e.name==='NotAllowedError'){
    started=false;waitForGesture(true);controls();return
   }
   report('请点播放键开始播放');
   toggleList(true);
   controls()
  }
 }
 function advance(){if(tracks.length){choose(index+1);start()}}
 function build(track,i){
  const item=document.createElement('li'),button=document.createElement('button');
  button.type='button';button.className='track';
  button.innerHTML='<span class="trackIndex"></span><span class="trackInfo"><strong></strong><small></small></span><span class="trackTime"></span>';
  button.querySelector('.trackIndex').textContent=String(i+1).padStart(2,'0');
  button.querySelector('strong').textContent=track.title;
  button.querySelector('small').textContent=subtitle(track);
  button.querySelector('.trackTime').textContent=clock(track.duration);
  button.title=track.title+' · '+subtitle(track);
  button.onclick=()=>{if(index!==i||audio.error||audio.readyState===0)choose(i);else audio.currentTime=0;start()};
  rows.push(button);item.append(button);list.append(item)
 }
 deck.onclick=()=>{
  toggleList(panel.hidden);
  if(!panel.hidden&&!started)start()
 };
 el('closeList').onclick=()=>toggleList(false,true);
 next.onclick=advance;
 mute.onclick=()=>{audio.muted=!audio.muted;controls();if(!started)start()};
 play.onclick=()=>{
  if(audio.paused||audio.error)start();
  else stop()
 };
 seek.oninput=()=>{if(audio.readyState>=1){audio.currentTime=Number(seek.value);position()}};
 audio.addEventListener('ended',()=>{if(wanted&&audio.ended)advance()});
 audio.addEventListener('playing',()=>{clearTimeout(watchdog);retries=0});
 audio.addEventListener('waiting',()=>{controls();watch()});
 audio.addEventListener('error',()=>{if(audio.error)recover(request)});
 for(const event of ['playing','play','pause','volumechange','error'])audio.addEventListener(event,controls);
 for(const event of ['timeupdate','durationchange','loadedmetadata'])audio.addEventListener(event,position);
 document.addEventListener('pointerdown',e=>{if(!player.contains(e.target))toggleList(false)},true);
 function resumeOnGesture(e){
  if(!player.classList.contains('needsTap')||player.contains(e.target))return;
  if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
  if(e.type==='keydown'&&(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key==='Escape'))return;
  start(true)
 }
 for(const event of ['pointerdown','pointerup','touchend','keydown','click']){
  document.addEventListener(event,resumeOnGesture,{capture:true,passive:true})
 }
 document.addEventListener('focusin',e=>{if(!player.contains(e.target))toggleList(false)});
 document.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();toggleList(false,true)}
 },true);
 // Keep a single source of music when multiple tabs share the same room.
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('midnight-post-audio'):null;
 if(channel){
  audio.addEventListener('playing',()=>channel.postMessage('playing'));
  channel.onmessage=()=>{waitForGesture(false);stop()}
 }
 play.disabled=next.disabled=seek.disabled=true;
 fetch('/music/playlist.json').then(r=>{
  if(!r.ok)throw Error();return r.json()
 }).then(data=>{
  if(!data.length)throw Error();
  tracks=data;tracks.forEach(build);
  el('trackCount').textContent=tracks.length+' 首';
  play.disabled=next.disabled=false;choose(0);
  start(panel.hidden)
 }).catch(()=>{el('nowTitle').textContent='未载入歌单';report('请检查本机音乐文件后刷新页面。')})
})();
