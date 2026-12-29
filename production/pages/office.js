'use strict';
const bodyLimit=300;
function countBody(input,counter,hint=''){
 const count=Array.from(input.value.trim()).length,over=count>bodyLimit;
 counter.textContent=count+' / '+bodyLimit+' 字'+(over?'　已超出 '+(count-bodyLimit)+' 字':hint);
 counter.classList.toggle('overLimit',over);
 input.setAttribute('aria-invalid',String(over));
 return count
}
function mountOffice(game){
 const $=id=>document.getElementById(id),dlg=$('postOffice'),page=$('poPage'),msg=$('poStatus'),find=$('poFind');
 let timer,version=0,offset=0,mode,selected,publicPins=[],mailbox={sent:[],saved:[]},pending=false;
 const stamp=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ');
 function say(t){msg.textContent=t}
 function el(tag,value,cls,parent=page){
  const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;parent.append(n);return n
 }
 const line=()=>el('div',null,'line'),note=t=>el('p',t,'tiny'),center=t=>el('p',t,'center');
 function button(t,action,parent=page,cls=''){
  const b=el('button',t,cls,parent);b.type='button';
  b.onclick=async()=>{if(pending)return;const v=version;try{await action()}catch(e){if(version===v||dlg.open)say(e.message)}};
  return b
 }
 function show(title){
  find.hidden=true;
  dlg.classList.toggle('flagsAlt',document.getElementById('wintergrove').classList.contains('flagsAlt'));
  version++;clearInterval(timer);page.replaceChildren();say('');$('poTitle').textContent=title;
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 }
 function leave(){if(pending)return;clearInterval(timer);version++;dlg.close();page.replaceChildren();say('')}
 $('poExit').onclick=leave;
 dlg.oncancel=e=>{e.preventDefault();leave()};
 async function api(op,data={}){
  let r;
  try{r=await game.request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,op})})}
  catch{throw Error('暂时无法连接邮局，请稍后重试。')}
  const result=r.data;if(!r.ok)throw Error(result.error||'投递失败');
  offset=result.now-performance.now();mode=result.demo;return result
 }
 function paint(){
  const a=publicPins.filter(p=>p.id!==selected?.id);
  if(selected)a.unshift({...selected.pin,id:selected.id});
  game.pins(a,selected?.id||0)
 }
 async function refresh(){
  const d=await api('tree');publicPins=d.pins;
  const current=selected&&publicPins.find(p=>p.id===selected.id);
  if(current)selected.pin=current;
  paint()
 }
 function envelope(i){el('span',i,'',el('div',null,'seal'))}
 function back(){button('返回邮局',home,line())}
 async function home(){
  show('零点邮局');const v=version;
  center('正在整理信件…');
  try{const b=await api('box');if(v!==version)return;mailbox=b;menu()}
  catch(e){if(v===version){show('零点邮局');center(e.message);button('重试',home,line())}}
 }
 function menu(){
  show('零点邮局');envelope('💌');
  center('有些话，想留到新年的第一秒再说。');
  if(!mode)center('2027 年 1 月 1 日 00:00 · 北京时间');
  const can=mailbox.remaining&&(mode||mailbox.now<mailbox.deadline);
  button(can?'写一封信　·　今日还可寄 '+mailbox.remaining+' 封':mailbox.remaining?'本季投递已结束':'今日邮票已用完',()=>compose(),line(),'primary').disabled=!can;
  const nav=line();button('已寄出 '+mailbox.sent.length,()=>box('sent'),nav);button('已收藏 '+mailbox.saved.length,()=>box('saved'),nav);
  note('匿名信箱跟随当前浏览器。换设备或清除浏览数据后，请用单独保存的链接找回信件。')
 }
 function box(kind){
  const sent=kind==='sent';show(sent?'已寄出':'已收藏');
  if(!mailbox[kind].length)center(sent?'还没有寄出的信。':'在来信页面点「收藏」，下次就能在这里找到它。');
  for(const r of mailbox[kind])button(r.pin.i+'　'+(sent?'寄给 '+r.to:'来自 '+r.from)+'　·　'+(r.locked?'等待零点':'可以拆阅'),()=>sent?manage(r):preview(r.ticket),page,'listItem');
  back()
 }
 function input(parent,label,tag,initial,limit){
  const l=el('label',label,'',parent),n=el(tag,null,'',l);n.value=initial||'';n.autocomplete='off';if(limit)n.maxLength=limit;n.required=true;return n
 }
 function compose(prefill={},edit=false){
  show(edit?'修改信件':'写给特别的人');
  let pinned=prefill.point||prefill.pin||null;
  const strip=el('div',null,'pinChooser');
  const sample=el('span',null,'stampIcon',strip);
  const change=button('',()=>pick(false),strip);
  button('更多表情',()=>pick(true),strip);
  function update(){
   sample.textContent=pinned?.i||'💌';
   change.textContent=pinned?'调整位置':'在树上选位置';
   info.textContent=pinned?'已选定树枝 · 大小 '+Math.round(100*pinned.size)+'%':'轻点树枝或拖动表情，自由挑选位置。'
  }
  const info=note('');update();
  function pick(expand){
   if(pending)return;
   dlg.close();
   game.place(pinned,expand,point=>{
    if(point)pinned=point;
    update();dlg.showModal();change.focus({preventScroll:true});
    say(point?(edit?'保存修改后生效，原链接继续有效。':'已选好挂饰，寄出后才会出现在树上。'):'')
   },edit?prefill.id:null)
  }
  const pair=el('div',null,'pair');
  const to=input(pair,'收信人','input',prefill.to,24),from=input(pair,'你的署名','input',prefill.from||prefill.name,24);
  to.placeholder='写给谁';from.placeholder='你是谁';
  const text=input(page,'信件正文','textarea',prefill.text);text.setAttribute('aria-describedby','letterCount');text.placeholder='见字如面，等你读到这里的时候……';
  const counter=note('');counter.id='letterCount';
  note((mode===undefined?'到约定时间':'北京时间 2027 年 1 月 1 日零点')+'解锁。树上仅显示挂饰。持链接者可看双方昵称，到点可读正文，请勿填写敏感信息。');
  const row=line();button('返回',home,row);
  const submit=button(edit?'保存修改':'封好并寄出',async()=>{
   for(const [n,max] of [[to,12],[from,12],[text,bodyLimit]])if(!n.value.trim()||Array.from(n.value.trim()).length>max){n.focus();say('请填写完整，并检查字数。');return}
   if(!pinned){pick(false);return}
   const pin=pinned;
   const {i,u,v,ox,oy,size,reference}=pin;
   pending=true;say('正在盖邮戳…');
   try{
    const r=await api(edit?'edit':'send',{id:prefill.id,rev:prefill.rev,to:to.value,from:from.value,text:text.value,pin:{i,u,v,ox,oy,size,reference}});
    selected=r;game.sound('sent');manage(r,true);refresh().catch(()=>{})
   }finally{pending=false}
  },row,'primary');
  text.oninput=()=>{submit.disabled=countBody(text,counter,'　·　昵称各限 12 字')>bodyLimit};
  text.oninput()
 }
 function manage(r,fresh=false){
  show(fresh?'信已封好':'寄给 '+r.to);envelope(r.pin.i);
  center('给 '+r.to+'　·　'+r.from+' 寄');
  note('解锁于 '+stamp(r.unlock)+'（北京时间）。复制链接交给收信人，邮局不会替你发送消息。');
  const url=location.origin+location.pathname+'#letter='+r.ticket;
  const field=el('input');field.readOnly=true;field.value=url;field.setAttribute('aria-label','专属链接');field.onclick=()=>field.select();
  const row=line();button('复制专属链接',async()=>{try{await navigator.clipboard.writeText(url);say('已复制，请私下发给收信人。')}catch{field.select();say('链接已选中，请手动复制。')}},row,'primary');
  button('查看收信页',()=>locate(r.ticket),row);
  if(navigator.share)button('分享',()=>navigator.share({title:'零点邮局',text:'我在零点小镇给你留了一封信。',url}),row);
  if(r.locked){
   const ops=line();
   button('修改',async()=>{const v=version,d=await api('draft',{id:r.id});if(version===v)compose(d,true)},ops);
   button('撤回',()=>{
    show('确认撤回？');center('撤回后正文将清除，原链接失效，今日邮票不退回。');
    const a=line();button('保留',()=>manage(r),a);
    button('确认撤回',async()=>{
     await api('withdraw',{id:r.id,rev:r.rev});
     if(selected?.id===r.id){selected=null;find.hidden=true;game.reset()}
     await refresh();await home();say('已撤回')
    },a,'primary')
   },ops)
  }
  back()
 }
 async function locate(ticket){
  show('寻找你的挂饰');const v=version;
  try{
   const r=await api('peek',{ticket});if(v!==version)return;
   selected={...r,ticket};paint();leave();game.focus(r.pin);
   find.textContent=r.pin.i+'　查看给 '+r.to+' 的信　›';find.hidden=false;
   find.onclick=()=>preview(ticket)
  }catch(e){if(v===version){center(e.message);back()}}
 }
 async function preview(ticket){
  show('来自零点的信');const v=version;
  try{
   const r=await api('peek',{ticket});if(version!==v)return;
   selected={...r,ticket};paint();show(r.locked?'一封未拆的信':'可以拆信了');
   center('给 '+r.to);envelope(r.pin.i);
   center('寄信人　'+r.from);
   const cd=el('div',null,'timer'),desc=note('解锁于 '+stamp(r.unlock)+'（北京时间）');
   const open=button('拆开这封信',async()=>{
    const seq=version;const content=await api('open',{ticket});if(seq!==version)return;
    show('见字如面');game.sound('open');
    el('div',content.to+'：\n\n'+content.text+'\n\n—— '+content.from,'paper');
    note('寄于 '+stamp(content.created)+' · 北京时间');
    const actions=line();
    button('保存信件',()=>{
     const file=new Blob(['零点邮局 · '+stamp(content.created)+'（北京时间）\r\n\r\n'+content.to+'：\r\n\r\n'+content.text+'\r\n\r\n—— '+content.from],{type:'text/plain;charset=utf-8'});
     const a=document.createElement('a');a.download='零点邮局-'+content.id+'.txt';a.href=URL.createObjectURL(file);
     page.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    },actions);
    button('回到信封',()=>preview(ticket),actions);button('写一封信',()=>compose(),actions,'primary');flag(ticket)
   },line(),'primary');
   function tick(){
    const left=Math.max(0,Math.ceil((r.unlock-offset-performance.now())/1000));
    open.disabled=left>0;cd.textContent=left?Math.floor(left/86400)+' 天 '+[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':'):'✦　开信时间到了　✦';
    if(!left){clearInterval(timer);$('poTitle').textContent='可以拆信了';desc.hidden=true}
   }
   timer=setInterval(tick,500);tick();
   const actions=line();
   const save=button(r.saved?'取消收藏':'收藏来信',async()=>{const d=await api(r.saved?'unsave':'save',{ticket});r.saved=d.saved;save.textContent=r.saved?'取消收藏':'收藏来信';say(r.saved?'已收藏到当前浏览器的信箱':'已取消收藏')},actions);
   button('我也想寄一封',()=>compose(),actions);
   button('去树上看',()=>locate(ticket),actions);flag(ticket)
  }catch(e){if(version===v){center(e.message);back()}}
 }
 function flag(ticket){button('举报此信',async()=>{await api('flag',{ticket});say('已记录举报。')},line())}
 function visit(id){
  if(id===selected?.id)return preview(selected.ticket);
  const mine=mailbox.sent.find(r=>r.id===id)||mailbox.saved.find(r=>r.id===id);
  if(mine)return preview(mine.ticket);
  show('一封专属来信');envelope('💌');center('这封信在等一个特别的人。');note('只有拿到专属链接的人才能查看信封。');button('我也想寄一封',home,line(),'primary')
 }
 $('poEnter').onclick=home;
 $('poInstead').onclick=()=>{const pre=game.draft();if(pre)compose(pre)};
 function arrival(){
  if(game.placing())return;
  const m=location.hash.match(/^#letter=([^&]*)$/);
  if(m){
   history.replaceState({letter:m[1]},'',location.pathname+location.search);
   locate(m[1])
  }else if(history.state?.letter)locate(history.state.letter)
 }
 window.addEventListener('hashchange',arrival);
 // Wait for the room to choose a working route before resolving a shared link.
 let started=false;
 setInterval(()=>{if(!document.hidden&&game.online())refresh().catch(()=>{})},20000);
 return {home,visit,
  connected(){
   if(!started){started=true;arrival()}
   refresh().catch(()=>{})
  },
  night(active){
   if(active){
    find.hidden=true;
    if(dlg.open&&page.querySelector('.timer')&&selected){leave();find.onclick=()=>preview(selected.ticket)}
   }else if(selected&&!dlg.open){
    find.textContent=selected.pin.i+'　查看专属信件';
    find.onclick=()=>preview(selected.ticket);find.hidden=false
   }
  }
 }
}
