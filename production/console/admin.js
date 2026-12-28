'use strict';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
function skyline(){
 let g='<svg viewBox="0 0 300 95" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">';
 const r=(x,y,w,h,c)=>g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 let seed=11;const rnd=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
 for(let i=0;i<105;i++){const x=rnd(300),y=rnd(69);r(x,y,1,1,'#b9e5ff');if(i%13===0){r(x-1,y,3,1,'#ffdd99');r(x,y-1,1,3,'#ffdd99')}}
 for(let j=-10;j<=10;j++){const w=Math.round(Math.sqrt(106-j*j));r(224-w,24+j,w*2,1,'#ffdf9f')}
 for(let j=0;j<2;j++)for(let x=0;x<300;x+=2){const y=Math.floor(59+j*12+Math.sin(x*.07+j)*7+Math.cos(x*.167)*2);r(x,y,2,95-y,j?'#233355':'#43568c');r(x,y,2,3,'#91acd9')}
 function pine(x,y,h){r(x-1,y-6,3,7,'#202844');for(let i=0;i<h;i+=2){let w=1+Math.floor(i*.28)+i%10/2;r(x-w,y-h+i,w*2+1,2,i%10<4?'#9dc7f4':'#114555');if(i%8===0)r(x+rnd(w*2)-w,y-h+i,2,2,'#ffca76')}}
 for(let x=0;x<300;x+=15)pine(x,81,15+rnd(17));
 for(const [x,y] of [[80,84],[113,78],[174,83],[247,81],[280,86]]){
  r(x-14,y-18,29,18,'#77384c');r(x+6,y-30,5,10,'#8f4e50');
  for(let j=0;j<14;j++){r(x-j-4,y-31+j,j*2+9,1,'#432844');r(x-j-2,y-33+j,j*2+5,1,'#fce8df')}
  r(x-13,y-16,27,2,'#c77a56');r(x-3,y-10,6,10,'#3a2948');
  for(const n of [-10,6]){r(x+n,y-12,5,7,'#ffcf77');r(x+n+2,y-12,1,7,'#ba644f')}
 }
 for(let x=0;x<300;x+=3){let y=Math.round(81+Math.sin(x*.075)*3);r(x,y,3,16,'#9bb3ec');r(x,y,3,2,'#ecf7ff')}
 pine(148,91,53);pine(202,92,35);pine(60,91,39);
 for(const n of document.querySelectorAll('.sky'))n.innerHTML=g+'</svg>'
}
skyline();
let first=location.hash.slice(1);history.replaceState(null,'',location.pathname);
let setup=false,busy=false,logged=false,period=24,chosen=null,snap,tab='home',kind='chat',page=0,msgTimer,library,dirty=false,version,uploading=false;
const fmt=n=>Number(n||0).toLocaleString('zh-CN'),bytes=n=>n>1e9?(n/1e9).toFixed(2)+' GB':n>1e6?(n/1e6).toFixed(1)+' MB':(n/1000).toFixed(1)+' KB',span=n=>Math.floor(n/3600000)+' 小时 '+Math.floor(n%3600000/60000)+' 分';
const date=(ms,mode='full')=>{const s=new Date(ms+28800000).toISOString().replace('T',' ');return mode==='time'?s.slice(11,19):mode==='day'?s.slice(5,10):s.slice(0,16)};
const note=t=>{clearTimeout(msgTimer);$('toast').textContent=t;$('toast').hidden=false;msgTimer=setTimeout(()=>$('toast').hidden=true,4000)};
async function api(p,b={}){
 const file=b instanceof File;
 const r=await fetch('/manage/'+p,{method:'POST',cache:'no-store',headers:{'X-Town-Admin':'1','Content-Type':file?'application/octet-stream':'application/json'},body:file?b:JSON.stringify(b),signal:AbortSignal.timeout(file?150000:95000)});
 if(r.status===401&&logged){location.reload();throw Error('会话已过期')}
 const data=await r.json().catch(()=>({error:'请求失败 '+r.status}));
 if(!r.ok||data.error)throw Error(data.error||'请求失败');return data
}
const run=fn=>async e=>{try{await fn(e)}catch(ex){note(ex.message)}};
function ask(t,detail){
 $('askTitle').textContent=t;$('detail').textContent=detail;$('ask').showModal();
 return new Promise(resolve=>{const done=v=>{$('ask').close();resolve(v)};$('cancel').onclick=()=>done(false);$('ok').onclick=()=>done(true);$('ask').oncancel=e=>{e.preventDefault();done(false)}})
}
function btn(text,act,cls){const n=el('button',text,cls);n.type='button';n.onclick=run(act);return n}
function select(group,n){for(const b of $(group).children)b.classList.toggle('active',b===n)}
function showTab(id){
 tab=id;for(const n of document.querySelectorAll('main>section'))n.hidden=n.id!==id;
 const b=document.querySelector('[data-tab="'+id+'"]');select('nav',b);b.scrollIntoView({block:'nearest',inline:'nearest'});window.scrollTo(0,0);
 if(id==='content')run(browse)();
 if(id==='radio'&&!library)run(loadList)();
 if(id==='cloud')run(measure)()
}
for(const n of document.querySelectorAll('[data-tab],[data-go]'))n.onclick=()=>showTab(n.dataset.tab||n.dataset.go);
async function init(){
 const status=await api('status');setup=status.setup;
 if(status.logged)return enter();
 $('welcome').textContent=setup?'设置管理员密码':'欢迎回来';
 $('credentials').hidden=setup&&!first;
 $('intro').textContent=setup?(first?'设置至少 12 位的独立密码，之后可在手机或电脑登录。':'请在自己的电脑上打开「零点小镇-首次设置.html」完成初始化。'):'登录后查看访客和管理小镇。';
 $('confirmPass').hidden=!setup;$('repeat').required=setup;
 $('pwd').autocomplete=setup?'new-password':'current-password';$('submit').textContent=setup?'设置并进入':'登录'
}
$('auth').onsubmit=async e=>{
 e.preventDefault();$('loginMsg').textContent='';
 if(setup&&$('pwd').value!==$('repeat').value){$('loginMsg').textContent='两次密码不一致';return}
 $('submit').disabled=true;
 try{await api('login',{password:$('pwd').value,code:first});first='';$('auth').reset();enter()}
 catch(e){$('loginMsg').textContent=e.message}finally{$('submit').disabled=false}
};
$('exit').onclick=run(async()=>{if(dirty&&!await ask('退出管理？','尚未发布的歌单修改将丢失。'))return;await api('logout');dirty=false;location.reload()});
async function enter(){
 logged=true;$('gate').hidden=true;$('app').hidden=false;
 await refresh();{$('notice').value=snap?.settings.notice||'';countNotice()}
 setInterval(refresh,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 run(loadList)()
}
async function refresh(){
 if(busy||document.hidden)return;
 busy=true;
 try{
 const data=await api('stats');snap=data;
 $('stamp').textContent='● '+date(data.t,'time');$('stamp').className='good';
 render(data);
 if(library&&version!==data.settings.musicVersion&&!dirty&&!uploading)await loadList()
 }catch(e){$('stamp').className='danger';$('stamp').textContent='更新失败';if(!snap)note(e.message)}
 finally{busy=false}
}
function fill(target,items){$(target).replaceChildren(...(items.length?items:[el('p','暂无数据')]))}
function tile(label,n,detail){const t=el('div',null,'tile');t.append(el('small',label),el('strong',n),el('small',detail));return t}
function bar(name,count,max,label=fmt(count)){
 const a=el('div',null,'meter'),b=el('div',null,'between'),c=el('div'),d=el('b');b.append(el('span',name),el('span',label));d.style.width=Math.max(0,Math.min(100,100*count/(max||1)))+'%';c.append(d);a.append(b,c);return a
}
function ranking(id,rows,regions){
 fill(id,rows.map(r=>bar(regions?.[r.name]||r.name,r.n,rows[0].n)))
}
function liveSong(){
 if(!library||!snap)return;
 const list=library.original;let t=(snap.t/1000)%list.reduce((s,a)=>s+a.duration,0);
 for(const song of list){if(t<song.duration){$('onAir').replaceChildren(el('strong',song.title),el('p',song.artist||song.album),bar('播出进度',t,song.duration,Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')));return}t-=song.duration}
}
function render(d){
 const sum=d.history.filter(x=>x.h>=d.today),today=d.days.find(x=>x.h===d.today)||{};
 $('today').textContent=date(d.t).slice(0,10)+'　/　实时概览';
 $('online').textContent=fmt(d.online);
 $('peak').textContent='今日峰值 '+Math.max(0,...sum.map(x=>x.peak))+'　·　记录峰值 '+fmt(d.peak);
 fill('metrics',[tile('今日访客',fmt(today.visitors),'新增标识 '+fmt(d.base.fresh)),tile('累计访客',fmt(d.base.total),'浏览器标识去重'),tile('树上挂饰',fmt(d.info.n),'今日新增 '+fmt(sum.reduce((a,x)=>a+x.ornaments,0))),tile('今日聊天',fmt(sum.reduce((a,x)=>a+x.messages,0)),'含已移除的发言')]);
 drawPlot();ranking('devices',d.devices);ranking('icons',d.icons);ranking('regions',d.regions,d.names);
 $('listeners').textContent=fmt(d.listeners)+' 人正在听 · 今日累计 '+span(today.listen||0);liveSong();
 $('currentNotice').textContent=d.settings.notice||'当前没有公告';$('chatStatus').textContent=d.settings.closed?'已暂停，访客可以查看已有消息。':'开放中，访客可以发言。';$('switch').textContent=d.settings.closed?'恢复发言':'暂停发言';
 fill('events',d.events.map(a=>{const v=el('div',null,'row');v.append(el('span',a.action+' '+a.target),el('small',date(a.at)));return v}));
 const m=d.machine;
 fill('machine',[bar('CPU',m.cpu,100,m.cpu+'%'),bar('内存',m.mem,m.total,bytes(m.mem)+' / '+bytes(m.total)),bar('磁盘',m.space-m.free,m.space,bytes(m.space-m.free)+' / '+bytes(m.space))]);
 $('network').textContent='接收 '+bytes(m.down)+'/s　发送 '+bytes(m.up)+'/s　运行 '+span(m.uptime*1000);
 const c=d.cf;
 fill('usage',c?[bar('当日 Pages Functions',c.pages,100000,fmt(c.pages)+' / 10 万'),bar('当月 R2 A 类',c.a,1e6,fmt(c.a)+' / 100 万'),bar('当月 R2 B 类',c.b,1e7,fmt(c.b)+' / 1000 万'),el('p','账号快照 · '+date(c.at)+' 北京时间。按 UTC 计费周期，非实时账单。')]:[el('p','查看账户请求数和账单请进入 Cloudflare。')])
}
function drawPlot(){
 const d=snap;if(!d)return;
 const hourly=period===24,step=hourly?1:24,end=hourly?d.h:d.today;
 const items=Array.from({length:period},(_,i)=>{
  const h=end-(period-1-i)*step,known=(h+step)*3600000>d.since,r=(hourly?d.hours:d.days).find(x=>x.h===h);
  return {h,known,n:r?.visitors||0,listen:r?.listen||0,peak:Math.max(0,...d.history.filter(x=>x.h>=h&&x.h<h+step).map(x=>x.peak))}
 });
 const high=Math.max(...items.map(x=>x.n),1);
 if(!items.some(x=>x.h===chosen))chosen=end;
 const cols=items.map(x=>{
  const detail=(hourly?date(x.h*3600000).slice(5):date(x.h*3600000,'day'))+'　'+(x.known?x.n+' 位访客 · 峰值 '+x.peak+' · 收听 '+span(x.listen):'未采集');
  const b=btn('',()=>{chosen=x.h;drawPlot()},(x.h===chosen?'sel ':'')+(x.known?'':'unknown'));
  b.title=detail;b.setAttribute('aria-label',detail);const line=el('span');line.style.height=Math.max(2,95*x.n/high)+'%';b.append(line);
  if(chosen===x.h)$('point').textContent=detail;return b
 });
 fill('plot',cols);$('explain').textContent='从左至右 '+date(items[0].h*3600000).slice(5,hourly?16:10)+' 至今 · 点击柱形看详情。'+date(d.since)+' 起采集，灰色表示未采集。在线窗口 45 秒。'
}
for(const b of $('period').children)b.onclick=()=>{select('period',b);period=Number(b.dataset.n);chosen=null;drawPlot()};
async function measure(){
 $('measure').disabled=true;try{const d=await api('storage');fill('storage',[bar(d.objects+' 个对象'+(d.more?'（仅前 5000 个）':''),d.size,1e10,bytes(d.size)+' / 10 GB')])}finally{$('measure').disabled=false}
}
$('measure').onclick=run(measure);

let searchNo=0;
async function browse(){
 const seq=++searchNo;
 const data=await api('browse',{kind,page,q:$('query').value});
 if(seq!==searchNo)return;
 $('page').textContent='第 '+(page+1)+' 页';$('next').disabled=data.length<=30;$('prev').disabled=!page;
 const restore=kind==='bin';
 fill('rows',data.slice(0,30).map(r=>{
  const box=el('div',null,'row'),copy=el('div'),k=r.kind||kind;
  if(k==='feedback'){
   copy.append(el('small','小镇建议 · '+date(r.at)),el('p',r.text));
   box.append(copy);return box
  }
  copy.append(el('small',(r.icon||'')+' '+(r.name||'未署名')+' · '+(k==='pin'?'挂饰':'聊天')+' · '+date(r.at)),el('p',r.text));
  box.append(copy,btn(restore?'恢复':'移除',async()=>{
   if(!await ask(restore?'恢复这条内容？':'移除这条内容？',r.text+(restore?'':'（7 天内可在回收站恢复）')))return;
   await api('moderate',{kind:k,id:r.id,rev:r.rev,restore});note(restore?'已恢复':'已移入回收站');await browse();refresh()
  },restore?'':'danger'));return box
 }))
}
for(const b of $('kind').children)b.onclick=run(async()=>{select('kind',b);kind=b.dataset.kind;page=0;await browse()});
$('search').onsubmit=run(async e=>{e.preventDefault();page=0;await browse()});
$('prev').onclick=run(async()=>{if(page)page--;await browse()});
$('next').onclick=run(async()=>{page++;await browse()});
async function configure(settings,title,details){
 if(!await ask(title,details))return;
 const result=await api('settings',settings);if('notice' in settings){$('notice').value=result.notice;countNotice()}
 note('设置已保存');await refresh()
}
function countNotice(){
 const n=Array.from($('notice').value).length;
 $('noticeCount').textContent=n+' / 1000 字'+(n>1000?'，请删减 '+(n-1000)+' 字':'');
 $('notice').setAttribute('aria-invalid',String(n>1000));
 $('announce').disabled=n>1000;
 return n<=1000;
}
$('notice').addEventListener('input',countNotice);
$('announce').onclick=run(async()=>{if(!countNotice())return note('公告最多 1000 字');const text=$('notice').value.trim();if(!text)return note('请输入公告');await configure({notice:text},'向全站发布？',text)});
$('withdraw').onclick=run(()=>configure({notice:''},'撤回公告？','所有访客将不再看到当前公告。'));
$('switch').onclick=run(()=>configure({closed:!snap.settings.closed},$('switch').textContent+'？','修改立即生效，保留原聊天记录。'));
let archive=[];
async function loadList(){
 const d=await api('library');
 library={...d,original:structuredClone(d.list)};version=snap?.settings.musicVersion;dirty=false;
 archive=d.archive||[];drawSongs();liveSong()
}
$('reload').onclick=run(async()=>{if(!dirty||await ask('重新加载？','未发布的顺序和内容修改将被放弃。'))await loadList()});
function change(){dirty=true;drawSongs()}
function move(i,offset){const a=library.list;[a[i],a[i+offset]]=[a[i+offset],a[i]];change()}
function drawSongs(){
 const a=library.list;
 $('trackTitle').textContent='播放顺序 · '+a.length+' 首';$('draft').textContent=dirty?'有未发布修改，当前访客仍在听原歌单。':'已与线上歌单同步';
 $('publish').disabled=!dirty||uploading||!a.length;
 fill('songs',a.map((s,i)=>{
  const row=el('div',null,'row'),info=el('div'),ops=el('div',null,'right');
  info.append(el('strong',String(i+1).padStart(2,'0')+'　'+s.title),el('small',(s.artist||s.album||'未署名')+' · '+Math.floor(s.duration/60)+':'+String(Math.floor(s.duration%60)).padStart(2,'0')));
  const up=btn('↑',()=>move(i,-1)),down=btn('↓',()=>move(i,1));up.disabled=i===0;down.disabled=i===a.length-1;up.title='上移';down.title='下移';
  ops.append(up,down,btn('下架',()=>{if(a.length===1)return note('至少保留一首歌');archive.push(s);a.splice(i,1);change()},'danger'));row.append(info,ops);return row
 }));
 fill('shelf',archive.filter(t=>!a.some(s=>t.audio===s.audio)).map(t=>{
  const row=el('div',null,'row');row.append(el('span',t.title),btn('重新加入',()=>{a.push(t);archive=archive.filter(x=>x.audio!==t.audio);change()}));return row
 }))
}
function duration(file){
 return new Promise((resolve,reject)=>{
  const a=new Audio(),url=URL.createObjectURL(file);
  const done=()=>{const n=a.duration;URL.revokeObjectURL(url);clearTimeout(timeout);if(Number.isFinite(n)&&n>0&&n<=10800)resolve(Math.max(1,Math.round(n)));else reject(Error('无法读取时长：'+file.name))};
  const timeout=setTimeout(done,15000);a.onloadedmetadata=done;a.onerror=done;a.preload='metadata';a.src=url
 })
}
$('upload').onsubmit=run(async e=>{
 e.preventDefault();if(uploading||!library)return note('请先加载歌单');
 const files=Array.from($('files').files),cover=$('cover').files[0];
 if(!files.length||files.some(f=>f.size>24*1024*1024||!/\.(mp3|m4a)$/i.test(f.name)))return note('仅支持不超过 24 MB 的 MP3 或 M4A');
 if(cover&&(cover.size>4*1024*1024||!/\.(png|jpe?g)$/i.test(cover.name)))return note('封面请用 4 MB 以内的 JPG 或 PNG');
 if(!await ask('上传到 R2？','请确保有权公开播放这些歌曲。上传后先加入草稿，发布后才会在电台播放。'))return;
 uploading=true;$('add').disabled=$('reload').disabled=$('publish').disabled=true;
 let count=0;
 try{
 const image=cover?(await api(/png$/i.test(cover.name)?'cover-png':'cover-jpg',cover)).key:'';
 for(const [i,f] of files.entries()){
  $('progress').textContent='正在上传 '+(i+1)+' / '+files.length;
  const n=await duration(f),result=await api(/mp3$/i.test(f.name)?'audio-mp3':'audio-m4a',f);
  if(library.list.some(t=>t.audio===result.key))continue;
  library.list.push({audio:result.key,cover:image,duration:n,title:((files.length===1&&$('songTitle').value.trim())||f.name.replace(/\.[^.]+$/,'')).slice(0,120),artist:$('artist').value.trim(),album:$('album').value.trim()});
  count++;change()
 }
 $('upload').reset()
 }finally{uploading=false;$('add').disabled=$('reload').disabled=false;$('progress').textContent='加入 '+count+' 首，重复文件自动跳过。';drawSongs()}
});
$('publish').onclick=run(async()=>{
 if(!dirty||uploading||!await ask('发布歌单？','小镇正在收听的访客会同步切换到新歌单。'))return;
 $('radio').inert=true;
 try{await api('publish',{list:library.list,etag:library.etag});dirty=false;await refresh();await loadList();note('已发布到零点电台')}finally{$('radio').inert=false}
});
window.addEventListener('beforeunload',e=>{if(dirty||uploading){e.preventDefault();e.returnValue=true}});
init().catch(e=>{$('welcome').textContent='暂时无法连接';$('loginMsg').textContent=e.message});
