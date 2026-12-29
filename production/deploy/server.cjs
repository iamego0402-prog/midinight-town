const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {pathToFileURL}=require('node:url');

const site=path.resolve(__dirname,'..');
const sqlite=new (require('node:sqlite').DatabaseSync)(process.env.DB_FILE||'/var/lib/midnight-town/town.db');
sqlite.exec('PRAGMA journal_mode=WAL; BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)');
for(const file of fs.readdirSync(path.join(site,'drizzle')).filter(f=>f.endsWith('.sql')).sort()){
 if(sqlite.prepare('SELECT name FROM migrations WHERE name=?').get(file))continue;
 sqlite.exec(fs.readFileSync(path.join(site,'drizzle',file),'utf8'));
 sqlite.prepare('INSERT INTO migrations VALUES(?)').run(file)
}
sqlite.exec('COMMIT');
class Statement{
 constructor(sql){this.sql=sql;this.args=[]}
 bind(...params){this.args=params;return this}
 first(){return sqlite.prepare(this.sql).get(...this.args)||null}
 run(){
  const p=sqlite.prepare(this.sql);
  if(p.columns().length)return {results:p.all(...this.args),meta:{}};
  const {changes}=p.run(...this.args);return {results:[],meta:{changes}}
 }
}
const DB={prepare:sql=>new Statement(sql),batch(statements){
 sqlite.exec('BEGIN');
 try{const rows=statements.map(s=>s.run());sqlite.exec('COMMIT');return rows}
 catch(e){sqlite.exec('ROLLBACK');throw e}
}};
const folder=path.resolve(process.env.MUSIC_DIR||'/var/lib/midnight-town/music');
const types={'.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg','.wav':'audio/wav','.jpg':'image/jpeg','.png':'image/png'};
const files=new Map(),tracks=[];
const names=fs.existsSync(folder)?fs.readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.name).sort():[];
function register(name){
 const ext=path.extname(name).toLowerCase(),url='/local/'+files.size+ext;
 files.set(url,{file:path.join(folder,name),type:types[ext]});return url
}
for(const name of names.filter(n=>/\.(mp3|m4a|ogg|wav)$/i.test(n))){
 const title=path.parse(name).name,cover=names.find(n=>path.parse(n).name===title&&/\.(jpg|png)$/i.test(n));
 const original=require('../app/playlist.json').find(t=>t.audio==='/music/'+name);
 tracks.push({...original,title:original?.title||title,artist:original?.artist||'零点小镇',album:'零点小镇',duration:original?.duration||0,audio:register(name),cover:cover?register(cover):'/local/cover.svg'})
}
function media(req,res,{file,type}){
 const size=fs.statSync(file).size,range=req.headers.range;
 const m=/^bytes=(\d+)-(\d*)$/.exec(range||'');
 const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
 const headers={'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1};
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 res.writeHead(m?206:200,headers);
 if(req.method==='HEAD')return res.end();
 fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
}
DB.console=require('./console.cjs')(sqlite);
DB.allowSubmission=require('./guard.cjs').createLimiter();
const postOffice=require('./office.cjs')(sqlite,{allowSubmission:DB.allowSubmission});
async function main(){
 const worker=(await import(pathToFileURL(path.join(site,'dist/server/index.js')))).default;
 const port=Number(process.env.PORT||17327),origin=new URL(process.env.ORIGIN).origin,host=new URL(origin).host;
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin)||(req.method==='POST'&&req.headers['sec-fetch-site']==='cross-site')){
    res.writeHead(403);return res.end()
   }
   const url=new URL(origin+req.url),p=url.pathname;
   res.setHeader('Cache-Control','no-store');
   if(files.has(p))return media(req,res,files.get(p));
   if(p==='/local/cover.svg'){
    res.setHeader('Content-Type','image/svg+xml');
    return res.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle fill="#29305e" cx="32" cy="32" r="32"/><circle fill="#f5ba68" cx="32" cy="32" r="12"/></svg>')
   }
   if(p==='/music/playlist.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(tracks))}
   if(p.startsWith('/music/')){res.writeHead(404);return res.end()}
   const parts=[];let bytes=0;
   for await(const c of req){if((bytes+=c.length)>8192){res.writeHead(413);return res.end()}parts.push(c)}
   if(p==='/api/postoffice'){
    if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')){res.writeHead(405);return res.end()}
    let data;try{data=JSON.parse(Buffer.concat(parts))}catch{data=null}
    const result=postOffice(req.headers['x-winter-guest'],data);
    res.writeHead(result.status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});
    return res.end(JSON.stringify(result.data))
   }
   const response=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body:bytes?Buffer.concat(parts):undefined}),{DB});
   let body=Buffer.from(await response.arrayBuffer());
   if(p==='/'&&req.method==='GET')body=Buffer.from(body.toString().replace('正在载入…',tracks.length?'正在载入…':'歌单暂未开放'));
   if(p==='/player.js'&&req.method==='GET'&&!tracks.length)body=Buffer.from(body.toString().replace('请检查本机音乐文件后刷新页面。','歌单暂未开放'));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(body)
  }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end()}
 });
 server.listen(port,'127.0.0.1',()=>{
  console.log(origin+'/',tracks.length,'首本地音乐 · Ctrl+C 停止');

 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
