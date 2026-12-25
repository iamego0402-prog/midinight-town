const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),{once}=require('node:events');
(async()=>{
 const port=17329,url='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['dev/server.cjs'],{windowsHide:true,stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:String(port),MUSIC_DIR:require('node:path').resolve('dev/no-music')}});
 try{
  await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('Startup timeout')),10000);
   child.stdout.on('data',b=>{if(b.toString().includes(url)){clearTimeout(timer);ok()}});
   child.once('exit',()=>{clearTimeout(timer);fail(Error('Startup failed'))})
  });
  const res=await fetch(url+'/api/room',{headers:{'X-Winter-Guest':'a'.repeat(64)}});
  const data=await res.json();
  assert.equal(data.pins.length,3);assert.equal(data.room.messages.length,3);
  assert.equal(data.room.counts['1'],2);
  assert.deepEqual(await (await fetch(url+'/music/playlist.json')).json(),[]);
  assert.equal((await fetch(url+'/.env')).status,404);
  assert.match(await (await fetch(url)).text(),/本地开发/);
  console.log('Local HTTP and demo data OK')
 }finally{if(child.exitCode===null){const exit=once(child,'exit');child.kill();await exit}}
})().catch(e=>{console.error(e);process.exitCode=1})
