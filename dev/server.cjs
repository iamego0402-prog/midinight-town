const {DB,site,seed}=require('./test-worker.cjs');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const folder=path.resolve(process.env.MUSIC_DIR||path.join(site,'local-music'));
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
 tracks.push({...original,title:original?.title||title,artist:original?.artist||'本地试听',album:'本地开发',duration:original?.duration||0,audio:register(name),cover:cover?register(cover):'/local/cover.svg'})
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
async function main(){
 execFileSync(process.execPath,['build.mjs'],{cwd:site,stdio:'inherit'});
 if(!process.argv.includes('--empty'))seed();
 const worker=(await import(pathToFileURL(path.join(site,'dist/server/index.js')))).default;
 const port=Number(process.env.PORT||17327),host='127.0.0.1:'+port,origin='http://'+host;
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site'){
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
   const response=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body:bytes?Buffer.concat(parts):undefined}),{DB});
   let body=Buffer.from(await response.arrayBuffer());
   if(p==='/'&&req.method==='GET')body=Buffer.from(body.toString().replace('（公开测试）','（本地开发）').replace('正在载入…',tracks.length?'正在载入…':'请添加本地音乐'));
   if(p==='/player.js'&&req.method==='GET'&&!tracks.length)body=Buffer.from(body.toString().replace('请检查本机音乐文件后刷新页面。','将音频放入 local-music，重启本地服务。'));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(body)
  }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end()}
 });
 server.listen(port,'127.0.0.1',()=>{
  console.log(origin+'/',tracks.length,'首本地音乐 · Ctrl+C 停止');
  if(process.platform==='win32'&&process.argv.includes('--open')){
   require('node:child_process').spawn('explorer.exe',[origin+'/'],{windowsHide:true,stdio:'ignore'}).on('error',console.warn).unref()
  }
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
