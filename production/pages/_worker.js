const pub='MCowBQYDK2VwAyEADJSEacuL9Xhw+VMQ5lMU3VJ0rvlHETNtR2in0l+t6JE=';
const decode=t=>Uint8Array.from(atob(t),x=>x.charCodeAt(0));
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function station(req,store){
 const err=(status=403)=>new Response(null,{status});
 const json=data=>Response.json(data,{headers:{'Cache-Control':'no-store'}});
 const op=req.headers.get('X-Operation'),ts=req.headers.get('X-Time'),sig=req.headers.get('X-Signature');
 if(req.method!=='POST'||!sig||!ts||!Number.isSafeInteger(+ts)||Math.abs(Date.now()-Number(ts))>120000||Number(req.headers.get('Content-Length'))>24*1024*1024)return err();
 const body=await req.arrayBuffer(),digest=await hex(body);
 try{
 const key=await crypto.subtle.importKey('spki',decode(pub),'Ed25519',false,['verify']);
 if(!await crypto.subtle.verify('Ed25519',key,decode(sig),new TextEncoder().encode(op+'|'+ts+'|'+digest)))return err()
 }catch{return err()}
 const song=/^\/music\/[0-9a-f]{20}\.(m4a|mp3)$/,art=/^\/covers\/[0-9a-f]{20}\.(png|jpg)$/;
 if(op==='storage'||op==='library'){
  const objects=[];let cursor;
  do{const batch=await store.list({cursor});objects.push(...batch.objects.map(o=>({key:o.key,size:o.size})));cursor=batch.truncated?batch.cursor:null}while(cursor&&objects.length<5000);
  if(op==='storage')return json({objects:objects.length,size:objects.reduce((s,o)=>s+o.size,0),more:!!cursor});
  const obj=await store.get('playlist.json');
  return json({list:await obj.json(),etag:obj.etag,objects:objects.filter(o=>song.test('/'+o.key)||art.test('/'+o.key))})
 }
 if(op==='publish'){
  if(body.byteLength>256*1024)return err(400);
  const {list,etag}=JSON.parse(new TextDecoder().decode(body));
  if(!Array.isArray(list)||!list.length||list.length>300||typeof etag!=='string')return err(400);
  const current=await store.get('playlist.json');
  if(!current||current.etag!==etag)return err(409);
  const seen=new Set();
  for(const t of list){
   if(!song.test(t.audio)||seen.has(t.audio)||t.cover&&!art.test(t.cover)||![t.artist,t.title,t.album,t.cover].every(x=>typeof x==='string'&&x.length<=150)||!t.title.trim()||!Number.isFinite(t.duration)||t.duration<=0||t.duration>10800)return err(400);
   seen.add(t.audio);
   if(!await store.head(t.audio.slice(1))||t.cover&&!await store.head(t.cover.slice(1)))return err(400)
  }
  await store.put('history/'+current.etag+'.json',current.body);
  const next=await store.put('playlist.json',JSON.stringify(list),{onlyIf:{etagMatches:etag},httpMetadata:{contentType:'application/json'}});
  return next?json({count:list.length,etag:next.etag}):err(409)
 }
 const a=new Uint8Array(body),tag=(i,n)=>String.fromCharCode(...a.slice(i,i+n));
 if(!body.byteLength||!Object.hasOwn({'audio-m4a':1,'audio-mp3':1,'cover-jpg':1,'cover-png':1},op))return err(400);
 const [kind,ext]=op.split('-');
 if(kind==='cover'&&body.byteLength>4194304)return err(400);
 if(!(ext==='m4a'&&tag(4,4)==='ftyp'||ext==='mp3'&&(tag(0,3)==='ID3'||a[0]===255&&(a[1]&224)===224)||ext==='png'&&a[0]===137&&tag(1,3)==='PNG'||ext==='jpg'&&a[0]===255&&a[1]===216&&a[2]===255))return err(400);
 const key=(kind==='audio'?'music/':'covers/')+digest.slice(0,20)+'.'+ext;
 await store.put(key,body,{httpMetadata:{contentType:({m4a:'audio/mp4',mp3:'audio/mpeg',png:'image/png',jpg:'image/jpeg'})[ext]}});
 return json({key:'/'+key})
}
export default {async fetch(req,env){
 const k=new URL(req.url).pathname.slice(1);
 if(k==='station-control')return station(req,env.MUSIC);
 if(!/^(playlist\.json|music\/[a-f0-9]{20}\.(m4a|mp3)|covers\/[a-f0-9]{20}\.(jpg|png))$/.test(k))return new Response(null,{status:404});
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
 const obj=await env.MUSIC.head(k);
 if(!obj)return new Response(null,{status:404});
 const h=new Headers({'Accept-Ranges':'bytes','Content-Type':k.endsWith('.json')?'application/json':k.endsWith('.mp3')?'audio/mpeg':k.endsWith('.m4a')?'audio/mp4':k.endsWith('.png')?'image/png':'image/jpeg','Cache-Control':k==='playlist.json'?'no-store':'public,max-age=31536000,immutable','ETag':obj.httpEtag});
 let offset=0,end=obj.size-1;
 const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
 if(m){
 offset=m[1]?Number(m[1]):Math.max(0,obj.size-Number(m[2]));
 if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
 if(offset>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+obj.size}});
 h.set('Content-Range','bytes '+offset+'-'+end+'/'+obj.size)
 }
 const length=end-offset+1;
 h.set('Content-Length',String(length));
 const body=req.method==='HEAD'?null:(await env.MUSIC.get(k,{range:{offset,length}})).body;
 if(k==='playlist.json')h.set('X-Town-Time',String(Date.now()));
 return new Response(body,{status:m?206:200,headers:h})
}}