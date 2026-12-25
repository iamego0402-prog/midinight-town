(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 const audio=el('townAudio'),deck=el('recordToggle'),mute=el('recordMute'),next=el('recordNext');
 const player=deck.parentElement,panel=el('playlist'),list=el('trackList'),play=el('playSong');
 const seek=el('seekSong'),warning=el('playerError'),art=el('recordArt');
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const label=(button,text)=>{button.setAttribute('aria-label',text);button.title=text};
 const subtitle=t=>t.artist||t.album;
 const rows=[];
 let tracks=[],index=-1,started=false,request=0;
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
  player.classList.toggle('running',running);
  label(play,running?'暂停':'播放');
  mute.setAttribute('aria-pressed',String(audio.muted));
  label(mute,audio.muted?'取消静音':'静音');
  if(index>=0)deck.title=(running?'正在播放 · ':'播放列表 · ')+tracks[index].title+(audio.muted?'（静音）':'')
 }
 function reveal(){
  const row=rows[index];
  if(!row||panel.hidden)return;
  const before=Math.floor((list.clientHeight/row.offsetHeight-1)/2);
  list.scrollTop=row.offsetTop-Math.max(0,before)*row.offsetHeight
 }
 function toggleList(visible,focus=false){
  if(panel.hidden===!visible)return;
  panel.hidden=!visible;deck.setAttribute('aria-expanded',String(visible));
  deck.setAttribute('aria-label',visible?'收起播放列表':'打开播放列表');
  if(visible){reveal();position()}
  else if(focus)deck.focus({preventScroll:true})
 }
 function choose(n){
  request++;
  if(index>=0)rows[index].removeAttribute('aria-current');
  index=(n+tracks.length)%tracks.length;
  const track=tracks[index];
  rows[index].setAttribute('aria-current','true');
  el('nowTitle').textContent=track.title;
  el('nowArtist').textContent=subtitle(track);
  el('nowArtist').title=track.album;
  art.src=el('nowCover').src=track.cover;
  audio.src=track.audio;
  report();controls();position();reveal()
 }
 function waitForGesture(waiting){
  player.classList.toggle('needsTap',waiting)
 }
 async function start(automatic=false){
  if(index<0)return;
  const id=++request;
  waitForGesture(false);started=true;report();
  if(audio.error)audio.load();
  try{
   await audio.play()
  }catch(e){
   if(id!==request||e.name==='AbortError')return;
   if(automatic&&e.name==='NotAllowedError'){
    started=false;waitForGesture(true);controls();return
   }
   report(e.name==='NotAllowedError'?'请点播放键开始播放':'这首歌暂时无法播放，请重试或切歌。');
   if(!automatic)toggleList(true);
   controls()
  }
 }
 function advance(){if(tracks.length){choose(index+1);start()}}
 function build(track,i){
  const item=document.createElement('li'),button=document.createElement('button');
  button.type='button';button.className='track';
  button.innerHTML='<span class="trackIndex"></span><img alt=""><span class="trackInfo"><strong></strong><small></small></span><span class="trackTime"></span>';
  button.querySelector('.trackIndex').textContent=String(i+1).padStart(2,'0');
  const image=button.querySelector('img');image.loading='lazy';image.src=track.cover;
  button.querySelector('strong').textContent=track.title;
  button.querySelector('small').textContent=subtitle(track);
  button.querySelector('.trackTime').textContent=clock(track.duration);
  button.title=track.title+' · '+subtitle(track);
  button.onclick=()=>{if(index!==i)choose(i);else audio.currentTime=0;start()};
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
  else{request++;audio.pause()}
 };
 seek.oninput=()=>{if(audio.readyState>=1){audio.currentTime=Number(seek.value);position()}};
 audio.addEventListener('ended',advance);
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
  channel.onmessage=()=>{waitForGesture(false);request++;if(!audio.paused)audio.pause()}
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
