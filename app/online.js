// Anonymous identity stays in this browser. Do not send it outside this origin.
const identityKey='midnight-post-guest-v1';
let hasServerClock=false,epoch=0;
const postTime=()=>hasServerClock?epoch+performance.now():Date.now();
function visitor(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(identityKey))}catch{}
 if(saved?.expires>Date.now()&&/^[a-f0-9]{64}$/.test(saved.key))return saved.key;
 const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 try{localStorage.setItem(identityKey,JSON.stringify({key,expires:Date.now()+2592000000}))}catch{}
 return key
}
class WinterRoom extends EventTarget{
 constructor(){
  super();
  this.key=visitor();this.generation=0;
  this.schedule(0);
  document.addEventListener('visibilitychange',()=>this.schedule(0));
  window.addEventListener('offline',()=>{this.generation++;this.onerror?.();this.schedule(6000)});
  window.addEventListener('online',()=>this.schedule(0));
  window.addEventListener('storage',e=>{if(!e.key||e.key===identityKey)location.reload()})
 }
 schedule(delay){
  clearTimeout(this.timer);
  if(!document.hidden)this.timer=setTimeout(()=>this.update(),delay)
 }
 async request(path,opts={}){
  const response=await fetch('/api'+path,{...opts,cache:'no-store',redirect:'error',signal:opts.signal||AbortSignal.timeout(12000),headers:{...opts.headers,'X-Winter-Guest':this.key}});
  if(response.status===401){
   try{localStorage.removeItem(identityKey)}catch{}
   this.onerror?.();throw Error('访客身份已过期，请刷新')
  }
  if(opts.method==='POST'&&(response.ok||response.status===409)){
   this.generation++;this.schedule(60)
  }
  return response
 }
 async update(){
  const v=this.generation;
  if(this.pending===v)return;
  this.pending=v;
  let delay=4000;
  try{
   const began=performance.now();
   const response=await this.request('/room');
   if(!response.ok)throw Error('连接失败');
   const {pins,room,mail,now}=await response.json();
   if(v!==this.generation)return;
   if(Number.isFinite(now)){
    epoch=now-(began+performance.now())/2;
    hasServerClock=true
   }
   const emit=(event,body)=>{
    const data=JSON.stringify(body);
    if(this[event]===data)return;
    this[event]=data;this.dispatchEvent(new MessageEvent(event,{data}))
   };
   emit('tree',pins);
   if(mail.length)emit('inbox',{...mail[0],archive:mail.slice(1)});
   this.onmessage?.({data:JSON.stringify(room)});
   if(document.querySelector('#commons:not([hidden]),#plaza:not([hidden])'))delay=1800
  }catch{
   if(v===this.generation)this.onerror?.();
   delay=6000
  }finally{
   if(this.pending===v){this.pending=null;if(v===this.generation)this.schedule(delay)}
  }
 }
}
