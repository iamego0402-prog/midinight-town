// Build a self-contained, single-device edition without connecting to the live room.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {Script} from 'node:vm';
const read=f=>fs.readFileSync('app/'+f,'utf8').replaceAll('\r','');
const target=path.resolve('outputs','零点小镇.html');
function offlineRoom(){
 const postTime=()=>Date.now(),hasServerClock=true;
 const key='midinight-town-local-v1';
 const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
 const captions=[
  ['雪梨','⛄','CN-23','愿明年也有人陪你看第一场雪。',740,310],
  ['阿松','🎁','CN-51','把今天的好心情寄给你。',520,890],
  ['','💌','OTHER','愿你一路都有灯光。',970,1070]
 ];
 const pins=captions.map(([name,i,cc,text,u,v],index)=>({
  id:index+1,day:day(),rev:1,at:Date.now()-(3-index)*1000,mine:false,
  name,i,cc,text,u,v,ox:0,oy:0,size:1,reference:1
 }));
 let state={pins,likes:[],messages:[],mail:[]};
 try{
  const cached=JSON.parse(localStorage.getItem(key));
  if(cached?.pins&&cached.likes&&cached.messages&&cached.mail)state=cached
 }catch{}
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
 class WinterRoom extends EventTarget{
  constructor(){
   super();
   setTimeout(()=>this.refresh(),0);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.refresh()})
  }
  refresh(){
   const year=Number(day().slice(0,4));
   if(year>=2027&&!state.mail.some(m=>m.year===year)){
    state.mail.unshift({year,opened:false});persist()
   }
   const emit=(name,value)=>this.dispatchEvent(new MessageEvent(name,{data:JSON.stringify(value)}));
   emit('tree',state.pins);
   if(state.mail.length)emit('inbox',{...state.mail[0],archive:state.mail.slice(1)});
   const counts={1:2,2:1};
   for(const id of state.likes)counts[id]=(counts[id]||0)+1;
   this.onmessage?.({data:JSON.stringify({online:1,counts,likes:state.likes,messages:state.messages})})
  }
  async request(route,opts){
   const b=JSON.parse(opts.body),result={ok:true};
   const reject=error=>({ok:false,json:async()=>({error})});
   if(route==='/ornament'){
    const old=state.pins.find(p=>p.mine&&p.day===b.day);
    if(b.op==='place'?(old||b.day!==day()):(!old||old.id!==b.id||old.rev!==b.rev))return reject('挂饰已变更，请重新打开');
    const pin={...(b.op==='remove'?{deleted:true}:b.item),day:b.day,mine:true,
     id:old?.id??state.pins.length+1,rev:(old?.rev||0)+1,at:old?.at||Date.now()};
    if(old)state.pins[state.pins.indexOf(old)]=pin;else state.pins.push(pin);
    result.pin=pin
   }else if(route==='/say'){
    state.messages.push({...b,id:Date.now(),mine:true,at:Date.now()});
    state.messages=state.messages.slice(-100)
   }else if(route==='/vote'){
    state.likes=state.likes.filter(id=>id!==b.id);
    if(b.value)state.likes.push(b.id)
   }else if(route==='/letter'){
    this.refresh();
    const letter=state.mail.find(m=>m.year===b.year);
    if(!letter)return reject('未到投递时间');
    letter.opened=true;result.year=b.year;result.note=state.pins[b.year%3]
   }else return reject('单机版暂不支持');
   persist();setTimeout(()=>this.refresh(),50);
   return {ok:true,json:async()=>result}
  }
 }
 return {postTime,hasServerClock,WinterRoom}
}
function selectFiles(){
 const input=el('localTracks');
 el('nowTitle').textContent='选择本机音乐';
 el('nowArtist').textContent='仅在当前页面播放，不会上传';
 el('trackCount').textContent='0 首';
 input.onchange=()=>{
  const files=Array.from(input.files);
  if(!files.length)return;
  stop();
  for(const track of tracks)URL.revokeObjectURL(track.audio);
  rows.length=0;list.replaceChildren();index=-1;started=false;
  tracks=files.map(file=>({title:file.name.replace(/\.[^.]+$/,''),artist:'本机音乐',
   album:'本机音乐',audio:URL.createObjectURL(file),duration:0}));
  tracks.forEach(build);
  el('trackCount').textContent=tracks.length+' 首';
  play.disabled=next.disabled=false;choose(0);start();
  input.value=''
 };
 audio.addEventListener('loadedmetadata',()=>{
  if(index>=0&&Number.isFinite(audio.duration)){
   tracks[index].duration=audio.duration;
   rows[index].querySelector('.trackTime').textContent=clock(audio.duration)
  }
 })
}
const scene=read('scene.js')
 .replace('/*REGIONS*/{}',()=>JSON.stringify(JSON.parse(read('regions.json'))))
 .replaceAll('await fetch(','await events.request(')
 .replace("new EventSource('/events')",'new WinterRoom()')
 .replace('midnight-post-tree-v1','midnight-post-offline-tree-v1')
 .replace('其他访客可查看。','仅保存在本机。')
 .replace('本机其他访客能看到祝福、署名和地区。','祝福、署名和地区只保存在本机。')
 .replace('当前旅人 ','本机旅人 ');
let player=read('player.js');
player=player.slice(0,player.indexOf(" fetch('/music/playlist.json')"))
 .replace("  src.searchParams.set('stream','2');",'')
 .replace("  if(retries)src.searchParams.set('retry',String(request));",'')
 .replace("clock(track.duration);","track.duration?clock(track.duration):'—';")
 + '('+selectFiles.toString()+')();\n})();';
const js='const {postTime,hasServerClock,WinterRoom}=('+offlineRoom.toString()+')();\n'+scene+'\n'+player;
new Script(js);
assert(!/fetch\(|EventSource\(|<\/script/i.test(js));
const html=read('index.html')
 .replace('冬日广场</title>','冬日广场（单机版）</title>')
 .replace(/<script src=.*?<\/script>\n/g,'')
 .replace('当前旅人','单机体验')
 .replace('公开聊天 · 勿发隐私','单机留言 · 仅本机可见')
 .replace('和大家聊两句…','在雪地里留句话…')
 .replace('挂上后，其他人可以查看祝福和选填信息。','挂上后仅本机可见。')
 .replace('<ol id="trackList"','<button class="wood" type="button" id="addTracks" style="width:100%;min-height:36px">选择本机音乐</button><input type="file" id="localTracks" hidden accept="audio/*" multiple><ol id="trackList"')
 .replace('<link rel="stylesheet" href="/winter.css">',()=>'<style>'+read('winter.css')+'</style>')
 .replace('</body>',()=>'<script>'+js+"\ndocument.getElementById('addTracks').onclick=()=>document.getElementById('localTracks').click();</script></body>");
assert(!html.includes('<script src=')&&html.includes('id="localTracks"'));
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,html);
console.log('Offline HTML ready',Buffer.byteLength(html));
