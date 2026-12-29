// Anonymous identity stays in this browser. Do not send it outside this origin.
const identityKey='midnight-post-guest-v1';
let hasServerClock=false,epoch=0;
const postTime=()=>hasServerClock?epoch+performance.now():Date.now();
function visitor(expiredKey){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(identityKey))}catch{}
 if(saved?.expires>Date.now()&&saved.key!==expiredKey&&/^[a-f0-9]{64}$/.test(saved.key))return saved.key;
 const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 try{localStorage.setItem(identityKey,JSON.stringify({key,expires:Date.now()+2592000000}))}catch{}
 return key
}
function isTuned(){const a=document.getElementById('townAudio');return !!a&&!a.muted&&!a.paused&&!a.ended&&!a.error&&a.volume>0&&a.readyState>=2}
const directAPI='https://35.215.150.96/pages/api';
class WinterRoom extends EventTarget{
 constructor(){
  super();
  this.key=visitor();this.failures=0;this.api=directAPI;
  // Start early but deliver the snapshot only after the scene attaches.
  this.ready=new Promise(resolve=>{this.attach=resolve});
  if(!document.hidden)this.update();
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden)clearTimeout(this.timer);
   else this.restart()
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)this.restart()});
  window.addEventListener('offline',()=>{this.restart(6000);this.onerror?.()});
  window.addEventListener('online',()=>this.restart());
  window.addEventListener('storage',e=>{if(!e.key||e.key===identityKey)location.reload()})
 }
 schedule(delay){
  clearTimeout(this.timer);
  if(!document.hidden)this.timer=setTimeout(()=>this.update(),delay)
 }
 restart(delay=0){
  // Only supersede reads. A write may already have reached the server.
  const old=this.pending;
  this.pending=null;
  old?.abort();
  this.schedule(delay)
 }
 async request(path,opts={},timeout=12000,controller=new AbortController(),base=this.api){
  const key=this.key;
  // Cover both the headers and the body, including browsers without AbortSignal.timeout.
  let timer;
  const deadline=new Promise((_,reject)=>{
   timer=setTimeout(()=>{reject(Error('连接超时'));controller.abort()},timeout)
  });
  try{
   const response=await Promise.race([deadline,fetch(base+path,{
    ...opts,cache:'no-store',redirect:'error',signal:controller.signal,
    headers:{...opts.headers,'X-Winter-Guest':key}
   })]);
   const data=await Promise.race([deadline,response.json()]);
   if(controller.signal.aborted||key!==this.key)throw Error('请求已失效');
   const {ok,status}=response;
   if(opts.method==='POST'){
    if(status===401){this.restart();this.onerror?.()}
    else if(path!=='/postoffice'&&(ok||status===409))this.restart(60)
   }
   return {ok,status,data}
  }catch(error){
   if(opts.method==='POST'&&key===this.key&&base===this.api&&!this.pending)this.restart();
   throw error
  }finally{clearTimeout(timer)}
 }
 async update(){
  if(this.pending)return;
  let poll,delay=4000;
  try{
   // Probe with a room read only. A failed write must never be replayed.
   const path='/room?listening='+(isTuned()?1:0);
   let response,began;
   poll=this.pending=new AbortController();
   began=performance.now();
   response=await this.request(path,{},12000,poll);
   const received=performance.now();
   await this.ready;
   if(this.pending!==poll)return;
   if(response.ok){
    const {pins,room,mail}=response.data;
    if(!Array.isArray(pins)||!Array.isArray(mail)||!Array.isArray(room?.messages)||!Array.isArray(room.likes))throw Error('小镇数据不完整')
   }
   // A POST can get 401 before the first room read has registered the guest.
   // Only a confirmed expiry on /room should replace the identity.
   if(response.status===401&&response.data?.error==='访客身份已过期，请刷新'&&!this.renewing){
    this.renewing=true;
    this.key=visitor(this.key);
    this.restart();
    this.onerror?.();
    return
   }
   if(!response.ok)throw Error('连接失败');
   const {pins,room,mail,now}=response.data;
   this.renewing=false;
   if(Number.isFinite(now)){
    epoch=now-(began+received)/2;
    hasServerClock=true
   }
   const emit=(event,body)=>{
    const data=JSON.stringify(body);
    if(this[event]===data)return;
    this[event]=data;this.dispatchEvent(new MessageEvent(event,{data}))
   };
   emit('tree',pins);
   if(mail.length)emit('inbox',{...mail[0],archive:mail.slice(1)});
   else if(this.inbox)emit('inbox',null);
   this.onmessage?.({data:JSON.stringify(room)});
   this.failures=0;
   if(document.querySelector('#commons:not([hidden]),#plaza:not([hidden])'))delay=1800
  }catch{
   await this.ready;
   if(this.pending!==poll)return;
   delay=Math.min(15000,1000*2**Math.min(this.failures++,4))+Math.floor(Math.random()*500);
   this.onerror?.()
  }finally{
   if(this.pending===poll){this.pending=null;this.schedule(delay)}
  }
 }
}
const winterConnection=new WinterRoom();
