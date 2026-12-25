// Build inserts only the allowlisted, public browser files.
const assets = /*BROWSER_FILES*/{};
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'"};
const send=(data,status=200)=>Response.json(data,{status,headers});
const fail=(msg,code=400)=>send({error:msg},code);
const icon=/^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u;
const clean=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s)&&!/(?:https?:\/\/|www\.)/i.test(s);
const regions=/*REGIONS*/{};
function payload(item,legacy){
 if(!item||typeof item!=='object')return null;
 const {i,text,name,cc,u,v,ox,oy,size,reference}=item;
 if(typeof i!=='string'||i.length>48||!icon.test(i)||!clean(text,60)||!text.trim()||!clean(name,12)||typeof cc!=='string'||(cc!==''&&!Object.hasOwn(regions,cc)&&!(legacy&&/^[A-Z]{2}$/.test(cc))))return null;
 if(![u,v,ox,oy,size,reference].every(Number.isFinite)||u< -70||u>1550||v< -60||v>1640||Math.abs(ox)>1||Math.abs(oy)>1||reference<1||reference>256||size<.05||size>2||Math.abs(size*20-Math.round(size*20))>.0001)return null;
 return JSON.stringify({i,text:text.trim(),name:name.trim(),cc,u,v,ox,oy,size,reference})
}
function pin(r,user){
 return {id:r.id,day:r.day,at:r.created,rev:r.revision,mine:r.visitor===user,...(r.payload?JSON.parse(r.payload):{deleted:true})}
}
async function writePin(q,user,day,now,b){
 const {op,id,rev}=b;
 const data=op==='remove'?null:payload(b.item,op==='edit'||op==='undo');
 if(!data&&op!=='remove')return fail('请检查挂饰和祝福，请勿填写链接。');
 let out;
 if(op==='place'){
  if(b.day!==day||id!=null)return fail('日期已更新，请重新放置',409);
  out=await q('INSERT INTO ornaments(visitor,day,created,payload) VALUES(?,?,?,?) ON CONFLICT(visitor,day) DO NOTHING RETURNING *',user,day,now,data).first();
  if(!out)return fail('今天已挂过一枚',409)
 }else{
  if(!['remove','edit','undo'].includes(op)||!Number.isSafeInteger(id)||!Number.isSafeInteger(rev))return fail('操作无效');
  out=await q('UPDATE ornaments SET payload=?,revision=revision+1 WHERE id=? AND visitor=? AND revision=? AND (payload IS NULL)=? RETURNING *',data,id,user,rev,Number(op==='undo')).first();
  if(!out){
   const mine=await q('SELECT id FROM ornaments WHERE id=? AND visitor=?',id,user).first();
   return mine?fail('挂饰已更新，请重新打开',409):fail('只能修改自己的挂饰',403)
  }
 }
 return send({ok:true,pin:pin(out,user)})
}
function assignment(q,user,year){
 return q('INSERT OR IGNORE INTO letters(reader,year,house,pin) SELECT ?,?,abs(random()%1000000),(SELECT o.id FROM ornaments o LEFT JOIN letters l ON l.year=? AND l.pin=o.id WHERE o.day>=? AND o.day<? AND o.payload IS NOT NULL AND o.visitor<>? GROUP BY o.id ORDER BY count(l.reader),random() LIMIT 1) WHERE NOT EXISTS(SELECT 1 FROM letters WHERE year=? AND reader=?)',user,year,year,(year-1)+'-01-01',year+'-01-01',user,year,user)
}
async function readLetter(db,q,user,year,requested){
 if(!Number.isInteger(requested)||requested<2027||requested>year)return fail('未到投递时间',409);
 const rows=await db.batch([
  ...(requested===year?[assignment(q,user,year)]:[]),
  q('UPDATE letters SET opened=1 WHERE year=? AND reader=? AND opened=0',requested,user),
  q('SELECT l.house,o.payload FROM letters l LEFT JOIN ornaments o ON o.id=l.pin AND o.visitor<>l.reader WHERE l.reader=? AND l.year=?',user,requested)
 ]);
 const m=rows.at(-1).results[0];
 if(!m)return fail('找不到这封信',404);
 if(!m.payload)return send({year:requested,house:m.house});
 const {name,text,i,cc}=JSON.parse(m.payload);
 return send({year:requested,note:{name,text,i,cc}})
}
async function snapshot(db,q,user,now,year,seen){
 const batch=[
  q('SELECT * FROM ornaments WHERE payload IS NOT NULL OR visitor=? ORDER BY id',user),
  q('SELECT post,count(*) AS n,max(visitor=?) AS liked FROM pin_votes WHERE post IN (SELECT id FROM ornaments WHERE payload IS NOT NULL) GROUP BY post',user),
  q('SELECT * FROM messages ORDER BY id DESC LIMIT 100'),
  // Include this browser immediately on return, before the batched heartbeat update.
  q('SELECT count(*) AS n FROM visitors WHERE seen>? OR id=?',now-45000,user)
 ];
 if(year>=2027)batch.push(assignment(q,user,year),q('SELECT year,opened FROM letters WHERE reader=? AND year<=? ORDER BY year DESC',user,year));
 if(now-seen>=20000)batch.push(q('UPDATE visitors SET seen=? WHERE id=?',now,user));
 const rows=await db.batch(batch);
 const pins=rows[0].results.map(r=>pin(r,user));
 const counts={},likes=[];
 for(const v of rows[1].results){counts[v.post]=v.n;if(v.liked)likes.push(v.post)}
 const messages=rows[2].results.reverse().map(({visitor,...m})=>({...m,mine:visitor===user}));
 const mail=year>=2027?rows[5].results.map(r=>({year:r.year,opened:!!r.opened})):[];
 return send({now,pins,mail,room:{online:rows[3].results[0].n,counts,likes,messages}})
}
const media = /*TRACK_FILES*/{};
async function streamMedia(request,env,path){
 const file=media[path],size=file.bytes;
 const range=request.headers.get('Range');
 let start=0,end=size-1;
 if(range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(m&&m[1]){
   start=Number(m[1]);
   if(m[2])end=Math.min(Number(m[2]),size-1);
   else if(path.endsWith('.m4a')){
    // The first block includes the M4A index and several seconds of audio.
    // Let browsers request subsequent ranges as the buffer fills.
    const block=start===0?192*1024:512*1024;
    end=Math.min(end,start+block-1)
   }
  }else if(m&&m[2])start=Math.max(0,size-Number(m[2]));
  else start=size;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 }
 const length=end-start+1;
 const h={'Content-Type':path.endsWith('.m4a')?'audio/mp4':path.endsWith('.jpg')?'image/jpeg':'image/png',
  'Accept-Ranges':'bytes','Content-Length':String(length),'Cache-Control':'private, max-age=3600','Content-Disposition':'inline',
  'Cross-Origin-Resource-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
 if(range)h['Content-Range']='bytes '+start+'-'+end+'/'+size;
 const key='vinyl/'+file.sha256;
 const object=request.method==='HEAD'?await env.BUCKET.head(key):await env.BUCKET.get(key,range?{range:{offset:start,length}}:undefined);
 if(!object||object.size!==size)return fail('音乐尚未就绪',404);
 return new Response(request.method==='HEAD'?null:object.body,{status:range?206:200,headers:h})
}
async function serve(request,env){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 if((method==='GET'||method==='HEAD')&&Object.hasOwn(media,path))return streamMedia(request,env,path);
 if((method==='GET'||method==='HEAD')&&Object.hasOwn(assets,path)){
  const [mime,body]=assets[path];
  return new Response(method==='HEAD'?null:body,{headers:{...headers,'Content-Type':mime+'; charset=utf-8'}})
 }
 if(path==='/health')return send({service:'midnight-post',ok:true});
 const reading=path==='/api/room'&&method==='GET';
 if(!reading&&(method!=='POST'||!['/api/ornament','/api/vote','/api/say','/api/letter'].includes(path)))return fail('找不到页面',404);
 const origin=request.headers.get('origin');
 if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')return fail('请从小镇页面访问',403);
 // An anonymous browser credential is never exposed in a room snapshot.
 const token=request.headers.get('X-Winter-Guest')||'';
 if(!/^[a-f0-9]{64}$/.test(token))return fail('请刷新页面',401);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
 const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 const db=env.DB,q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
 const now=Date.now(),day=new Date(now+28800000).toISOString().slice(0,10),year=Number(day.slice(0,4));
 const who=()=>q('SELECT id,created,seen FROM visitors WHERE visitor_key=?',key).first();
 let guest=await who();
 if(!guest&&reading){
  await q('INSERT OR IGNORE INTO visitors(visitor_key,created,seen) VALUES(?,?,?)',key,now,now).run();
  guest=await who()
 }
 if(!guest||now-guest.created>=2592000000)return fail('访客身份已过期，请刷新',401);
 const user=guest.id;
 if(reading)return snapshot(db,q,user,now,year,guest.seen);
 if(!request.headers.get('content-type')?.startsWith('application/json')||Number(request.headers.get('content-length'))>4096)return fail('请使用简短文字',413);
 let b;
 try{
  const stream=request.body.getReader(),decoder=new TextDecoder();let s='',bytes=0;
  while(true){const {done,value}=await stream.read();if(done)break;bytes+=value.length;if(bytes>4096){await stream.cancel();return fail('内容太长',413)}s+=decoder.decode(value,{stream:true})}
  b=JSON.parse(s+decoder.decode())
 }catch{return fail('格式错误')}
 if(!b||typeof b!=='object')return fail('格式错误');
 if(path==='/api/ornament')return writePin(q,user,day,now,b);
 if(path==='/api/letter')return readLetter(db,q,user,year,b.year);
 if(path==='/api/vote'){
  if(!Number.isSafeInteger(b.id)||typeof b.value!=='boolean')return fail('找不到留言');
  if(!await q('SELECT id FROM ornaments WHERE id=? AND payload IS NOT NULL',b.id).first())return fail('祝福已撤下',404);
  await q(b.value?'INSERT OR IGNORE INTO pin_votes(visitor,post) VALUES (?,?)':'DELETE FROM pin_votes WHERE visitor=? AND post=?',user,b.id).run();
  return send({ok:true})
 }
 if(!clean(b.text,100)||!b.text.trim()||!clean(b.name||'',12))return fail('请输入 1 至 100 字，不要包含链接。');
 const name=(b.name||'').trim()||'独行的旅人';
 const symbol=typeof b.icon==='string'&&b.icon.length<=48&&icon.test(b.icon)?b.icon:'💌';
 const [result]=await db.batch([
  q('INSERT INTO messages(visitor,name,icon,text,at) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM messages WHERE visitor=? AND at>?)',user,name,symbol,b.text.trim(),now,user,now-1500),
  q('DELETE FROM messages WHERE id<=(SELECT max(id)-100 FROM messages)')
 ]);
 return result.meta.changes?send({ok:true}):fail('请稍后再发',429)
}
export default {async fetch(request,env){
 try{return await serve(request,env)}catch(error){console.error('Room failed',error.name,error.message?.split(' at ')[0]?.slice(0,130));return fail('小镇正在重连，请稍后重试',503)}
}};
