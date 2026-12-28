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
  assert.equal(data.room.online,1,'demo characters must not count as online');
  assert.equal(data.pins.length,3);assert.equal(data.room.messages.length,3);
  assert.equal(data.room.counts['1'],2);
  assert.deepEqual(await (await fetch(url+'/music/playlist.json')).json(),[]);
  assert.equal((await fetch(url+'/.env')).status,404);
  const page=await (await fetch(url)).text();
  assert.match(page,/<title>零点小镇.*本地开发/);
  assert.doesNotMatch(page,/id="nowCover"/);
  assert.match(page,/当前旅人[\s\S]*?id="travelerCount"/);
  const scene=await (await fetch(url+'/scene.js')).text();
  // Check the bundled room + scene together, including keyboard access without music.
  new (require('node:vm').Script)(scene,{filename:'scene.js'});
  const props=page.match(/<form class="propKeys"[^>]*>([\s\S]*?)<\/form>/)[1];
  assert.deepEqual([...props.matchAll(/data-prop="([^"]+)"/g)].map(m=>m[1]),
   ['snow','mint','berry','wine','violet','post','sled']);
  assert.match(page,/id="fortune" aria-live="polite"/);
  const player=await (await fetch(url+'/player.js')).text();
  assert.doesNotMatch(player,/<img/);
  assert.match(player,/changeLabel\(track\)/);
  assert.match(player,/track\.cover/);
  assert.match(page,/<canvas id="recordArt"/);
  const board=page.match(/<section [^>]*id="commons"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(board,/id="mapTab"[^>]*>祝福地图/);
  assert.doesNotMatch(board,/id="chat(Tab|Body|Message)"/);
  assert.match(page,/<section [^>]*id="plaza"[\s\S]*?id="chatMessage"/);
  const regions=require('../app/regions.json');
  assert.equal(new Set(Object.values(regions)).size,35);
  assert.equal(regions.OTHER,'其他');
  assert(!Object.values(regions).some(n=>/省|市|自治区|特别行政区/.test(n)));
  console.log('Local HTTP and demo data OK')
 }finally{if(child.exitCode===null){const exit=once(child,'exit');child.kill();await exit}}
})().catch(e=>{console.error(e);process.exitCode=1})
