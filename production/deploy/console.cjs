'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{promisify}=require('node:util');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex'),random=()=>crypto.randomBytes(32).toString('hex');
const kdf=async(p,s)=> (await promisify(crypto.scrypt)(p,s,64,{N:32768,maxmem:67108864})).toString('hex');
const eq=(a,b)=>crypto.timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)));
const origin='https://35.215.150.96',radio='https://midnight-town.pages.dev',hour=3600000,day=24*hour;
function check(ok,m='请求格式不正确',status=400){if(!ok)throw Object.assign(new Error(m),{status})}
function cpu(){return os.cpus().reduce(([i,t],c)=>[i+c.times.idle,t+Object.values(c.times).reduce((a,b)=>a+b,0)],[0,0])}
function net(){
 try{return fs.readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')&&!s.trim().startsWith('lo:')).reduce(([r,t],s)=>{const v=s.split(':')[1].trim().split(/\s+/);return [r+Number(v[0]),t+Number(v[8])]},[0,0])}catch{return [0,0]}
}
function mem(){try{return +fs.readFileSync('/proc/meminfo','utf8').match(/MemAvailable:\s+(\d+)/)[1]*1024}catch{return os.freemem()}}
module.exports=function(db){
 const sql=s=>db.prepare(s),get=(s,...p)=>sql(s).get(...p),all=(s,...p)=>sql(s).all(...p),run=(s,...p)=>sql(s).run(...p);
 const value=k=>get('SELECT v FROM console_state WHERE k=?',k)?.v||'',set=(k,v)=>run('INSERT OR REPLACE INTO console_state VALUES(?,?)',k,String(v));
 const audit=(a,t='')=>run('INSERT INTO console_events(at,action,target) VALUES(?,?,?)',Date.now(),a,String(t).slice(0,100));
 function tx(f){db.exec('BEGIN IMMEDIATE');try{const v=f();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}}
 const credentials=process.env.CREDENTIALS_DIRECTORY;
 const privateKey=crypto.createPrivateKey(fs.readFileSync(path.join(credentials,'sign.key')));
 const boot=fs.readFileSync(path.join(credentials,'setup.sha256'),'utf8').trim();
 const publicState=()=>({notice:value('notice'),closed:value('closed')==='1',musicVersion:value('musicVersion')});
 const removed=id=>!!get("SELECT 1 FROM console_removed WHERE kind='pin' AND id=?",id);
 const online=t=>get('SELECT count(*) n FROM visitors WHERE seen>?',t-45000).n;
 function beat(user,now,req){
  const prev=get('SELECT * FROM console_live WHERE guest=?',user),url=new URL(req.url),playing=Number(url.searchParams.get('listening')==='1'),h=Math.floor(now/hour);
  if(prev&&now-prev.ts<15000&&prev.playing===playing&&Math.floor(prev.ts/hour)===h)return;
  const listened=prev?.playing&&now-prev.ts<=45000?Math.max(0,now-prev.ts):0;
  const device=/mobi|android|iphone|ipad/i.test(req.headers.get('user-agent')||'')?'手机 / 平板':'电脑 / 其他';
  tx(()=>{
   run('INSERT OR REPLACE INTO console_live VALUES(?,?,?)',user,now,playing);
   const part=Math.min(now-h*hour,listened);
   if(part<listened)run('UPDATE console_hour SET listen=listen+? WHERE h=? AND guest=?',listened-part,h-1,user);
   run('INSERT INTO console_hour VALUES(?,?,?,?) ON CONFLICT(h,guest) DO UPDATE SET listen=listen+excluded.listen',h,user,device,part);
   run('INSERT INTO console_totals(h,peak) VALUES(?,?) ON CONFLICT(h) DO UPDATE SET peak=max(peak,excluded.peak)',h,online(now));
  })
 }
 let prior=cpu(),last=net(),stamp=Date.now(),machine={};
 function sample(){
  const now=Date.now(),t=Math.max(1,now-stamp),c=cpu(),n=net(),disk=fs.statfsSync(process.env.DB_FILE||'/var/lib/midnight-town/town.db');
  machine={cpu:Math.max(0,Math.min(100,Math.round(100*(1-(c[0]-prior[0])/Math.max(1,c[1]-prior[1]))))),mem:os.totalmem()-mem(),total:os.totalmem(),space:disk.bsize*disk.blocks,free:disk.bsize*disk.bavail,up:Math.max(0,(n[1]-last[1])*1000/t),down:Math.max(0,(n[0]-last[0])*1000/t),uptime:os.uptime()};
  stamp=now;prior=c;last=n
 }
 sample();setInterval(sample,5000).unref();
 function cleanup(){
  const t=Date.now();
  run('DELETE FROM console_hour WHERE h<?',Math.floor((t-32*day)/hour));
  run('DELETE FROM console_live WHERE ts<?',t-day);
  run('DELETE FROM console_removed WHERE at<?',t-7*day);
  run('DELETE FROM console_events WHERE at<?',t-90*day)
 }
 cleanup();setInterval(cleanup,hour).unref();
 function stats(){
  const t=Date.now(),h=Math.floor(t/hour),today=Math.floor((h+8)/24)*24-8,begin=today-29*24;
  const agg=unit=>all('SELECT '+unit+' AS h,count(distinct guest) visitors,sum(listen) listen FROM console_hour WHERE h>=? GROUP BY 1 ORDER BY 1',begin);
  const base=get('SELECT count(*) total,sum(created>=?) fresh FROM visitors',today*hour);
  const live=get('SELECT count(*) n FROM console_live WHERE ts>? AND playing=1',t-45000);
  const history=all('SELECT * FROM console_totals WHERE h>=?',begin);
  const info=get('SELECT count(*) n,sum(created>=?) today FROM ornaments WHERE payload IS NOT NULL',today*hour);
  const top=key=>all("SELECT json_extract(payload,'$."+key+"') name,count(*) n FROM ornaments WHERE payload IS NOT NULL AND name<>'' GROUP BY 1 ORDER BY 2 DESC LIMIT 8");
  const devices=all('SELECT device name,count(DISTINCT guest) n FROM console_hour WHERE h>=? GROUP BY device',today);
  return {names:require("../console/regions.json"),t,h,today,since:Number(value('since')),online:online(t),listeners:live.n,base,info,history,days:agg('((h+8)/24)*24-8'),hours:agg('h').slice(-24),devices,icons:top('i'),regions:top('cc'),machine,settings:publicState(),events:all('SELECT at,action,target FROM console_events ORDER BY id DESC LIMIT 12'),peak:get('SELECT max(peak) n FROM console_totals').n||0,cf:require('../console/cloud.json')}
 }
 function browse({kind,page,q}){
  check(['chat','pin','bin','feedback'].includes(kind));const ix=Math.max(0,Number(page)|0),s='%'+String(q||'').slice(0,80)+'%';
  if(kind==='feedback')return all('SELECT id,at,text FROM feedback WHERE text LIKE ? ORDER BY at DESC,id DESC LIMIT 31 OFFSET ?',s,ix*30);
  let query=kind==='chat'?'select id,at,icon,name,text,0 as rev from messages':kind==='pin'?"select id,created at,json_extract(payload,'$.i') icon,json_extract(payload,'$.name') name,json_extract(payload,'$.text') text,revision rev from ornaments where payload IS NOT NULL":"select id,at,kind,json_extract(body,'$.icon') icon,json_extract(body,'$.name') name,json_extract(body,'$.text') text from console_removed";
  return all("SELECT * FROM ("+query+") WHERE text LIKE ? OR name LIKE ? ORDER BY at DESC,id DESC LIMIT 31 OFFSET ?",s,s,ix*30)
 }
 function moderate({kind,id,rev,restore}){
  check(['chat','pin'].includes(kind)&&Number.isSafeInteger(id));
  return tx(()=>{
   const old=get('SELECT * FROM console_removed WHERE kind=? AND id=?',kind,id);
   if(restore){
    check(old,'记录已过期或已恢复',409);const item=JSON.parse(old.body);
    if(kind==='chat'){
     check(id>get('SELECT coalesce(max(id),0)-100 floor FROM messages').floor,'已超出最近 100 条可恢复范围',409);
     run('INSERT INTO messages(id,visitor,name,icon,text,at) VALUES(?,?,?,?,?,?)',id,item.visitor,item.name,item.icon,item.text,item.at);
     run('UPDATE console_totals SET messages=max(0,messages-1) WHERE h=?',Math.floor(item.at/hour))
    }else check(run('UPDATE ornaments SET payload=?,revision=revision+1 WHERE id=? AND payload IS NULL AND revision=?',item.payload,id,item.rev+1).changes,'挂饰已变更',409);
    run('DELETE FROM console_removed WHERE kind=? AND id=?',kind,id)
   }else{
    check(!old,'已移除',409);
    let item;
    if(kind==='chat')item=get('DELETE FROM messages WHERE id=? RETURNING *',id);
    else{
     const rec=get('SELECT payload FROM ornaments WHERE id=? AND revision=? AND payload IS NOT NULL',id,rev);
     check(rec,'挂饰已变更，请刷新',409);
     const o=JSON.parse(rec.payload);item={payload:rec.payload,icon:o.i,name:o.name,text:o.text,rev};
     run('UPDATE ornaments SET payload=NULL,revision=revision+1 WHERE id=?',id)
    }
    check(item,'内容不存在',404);run('INSERT INTO console_removed VALUES(?,?,?,?)',kind,id,Date.now(),JSON.stringify(item))
   }
   audit((restore?'恢复':'移除')+(kind==='chat'?'聊天':'挂饰'),id);return {ok:true}
  })
 }

 async function station(op,body=Buffer.alloc(0)){
  const ts=String(Date.now()),sig=crypto.sign(null,Buffer.from(op+'|'+ts+'|'+digest(body)),privateKey).toString('base64');
  const r=await fetch(radio+'/station-control',{method:'POST',headers:{'X-Operation':op,'X-Time':ts,'X-Signature':sig},body,redirect:'error',signal:AbortSignal.timeout(90000)});
  check(r.ok,r.status===409?'歌单已更新，请重新加载':r.status===400?'请检查文件格式、大小和歌单内容':'音乐存储暂时不可用',r.status===409?409:502);
  return r.json()
 }
 const sessions=new Map(),attempts=new Map();
 let logging=0;
 const cookie='__Host-town=';
 function session(req){return (req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(cookie))?.slice(cookie.length)||''}
 function valid(req){return (sessions.get(session(req))||0)>Date.now()}
 const assets={'':'index.html','admin.js':'admin.js','admin.css':'admin.css','preview/':'preview/index.html','preview/scene.js':'preview/scene.js','preview/winter.css':'preview/winter.css'};
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
  const send=(b,code=200)=>{res.writeHead(code,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(b))};
  try{
   const p=req.url.split('?')[0].slice(1);
   if(req.method==='GET'&&Object.hasOwn(assets,p)){
    if(p.startsWith('preview/')&&!valid(req)){res.writeHead(302,{location:'/manage/'});return res.end()}
    const f=assets[p];res.setHeader('Content-Type',(f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'text/css')+';charset=utf-8');
    return res.end(fs.readFileSync(path.join(__dirname,'../console',f)))
   }
   check(req.method==='POST'&&req.headers.origin===origin&&req.headers['x-town-admin']==='1','来源不受信任',403);
   if(p==='status')return send({setup:!value('password'),logged:valid(req)});
   if(p!=='login')check(valid(req),'请登录管理后台',401);
   const file=['audio-m4a','audio-mp3','cover-png','cover-jpg'].includes(p);
   const limit=file?(p.startsWith('audio')?24:4)*1024*1024:256*1024;
   check(Number(req.headers['content-length']||0)<=limit,'文件过大',413);
   let total=0;const parts=[];for await(const c of req){total+=c.length;check(total<=limit,'文件过大',413);parts.push(c)}
   const body=Buffer.concat(parts);
   if(file){const result=await station(p,body);audit('上传媒体',result.key);return send(result)}
   let b;try{b=JSON.parse(body.toString()||'{}')}catch{check(false)}
   if(p==='login'){
    const ip=req.headers['x-real-ip']||'local',t=Date.now();
    for(const [k,a] of attempts)if(a.end<=t)attempts.delete(k);
    const a=attempts.get(ip)||{end:t+600000,n:0};
    check(a.n<8&&logging<2,'尝试过多，请稍后重试',429);a.n++;attempts.set(ip,a);
    check(typeof b.password==='string'&&b.password.length>=12&&b.password.length<=128,'密码应为 12 至 128 位');
    logging++;
    try{
     const old=value('password');
     if(!old){
      check(boot&&typeof b.code==='string'&&eq(digest(b.code),boot),'请从本机首次设置文件进入',403);
      const salt=random(),v=await kdf(b.password,salt);check(!value('password'),'已完成设置',409);
      set('password',salt+':'+v);audit('完成管理员设置')
     }else{
      const [salt,v]=old.split(':');check(eq(await kdf(b.password,salt),v),'密码不正确',403)
     }
     attempts.delete(ip);for(const [k,end] of sessions)if(end<t)sessions.delete(k);
     const token=random();sessions.set(token,t+12*hour);
     res.setHeader('Set-Cookie',cookie+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200');audit('管理员登录');return send({ok:true})
    }finally{logging--}
   }
   if(p==='logout'){sessions.delete(session(req));res.setHeader('Set-Cookie',cookie+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');return send({ok:true})}
   if(p==='stats')return send(stats());
   if(p==='browse')return send(browse(b));
   if(p==='moderate')return send(moderate(b));
   if(p==='settings'){
    if(typeof b.closed==='boolean'){set('closed',b.closed?'1':'0');audit(b.closed?'暂停发言':'恢复发言')}
    else{check(typeof b.notice==='string'&&Array.from(b.notice).length<=1000,'公告最多 1000 字');set('notice',b.notice.trim());audit(b.notice.trim()?'发布公告':'撤回公告')}
    return send(publicState())
   }
   if(p==='storage')return send(await station(p));
   if(p==='library'){const d=await station(p);return send({...d,archive:JSON.parse(value('archive')||'[]').filter(t=>!d.list.some(s=>s.audio===t.audio))})}
   if(p==='publish'){
    const old=await station('library');check(old.etag===b.etag,'已有新的歌单，请重新加载',409);
    const result=await station('publish',body);
    const archive=new Map([...JSON.parse(value('archive')||'[]'),...old.list].map(t=>[t.audio,t]));
    for(const t of b.list)archive.delete(t.audio);
    set('archive',JSON.stringify([...archive.values()]));
    set('musicVersion',Date.now());audit('发布歌单',result.count+' 首');return send(result)
   }
   check(false,'找不到该页面',404)
  }catch(e){if(!e.status)console.error('admin error',e.name,e.code);send({error:e.status?e.message:'服务暂不可用，请稍后重试'},e.status||500)}
 });
 server.listen(Number(process.env.ADMIN_PORT||17328),'127.0.0.1');
 return {beat,publicState,removed,server}
};
