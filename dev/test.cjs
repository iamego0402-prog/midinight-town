const {DB,sqlite,site}=require('./test-worker.cjs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
const app=(await import(pathToFileURL(site+'/dist/server/index.js'))).default;
const url='https://example.com/api/';
// Check the actual Worker route without requiring local or hosted audio.
const catalog=require('../app/media.json');
for(const {audio} of require('../app/playlist.json')){
 const {bytes:size,sha256}=catalog[audio];
 const BUCKET={get(key,{range}){
  assert.equal(key,'vinyl/'+sha256);
  assert(range.offset>=0&&range.offset+range.length<=size);
  return {size,body:new Uint8Array(range.length)}
 }};
 const read=range=>app.fetch(new Request(new URL(audio+'?stream=2',url),{headers:{range}}),{BUCKET});
 for(const [start,end] of [[0,196607],[196608,720895],[size-3,size-1]]){
  const r=await read('bytes='+start+'-');
  assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),'bytes '+start+'-'+end+'/'+size);
  assert.equal((await r.arrayBuffer()).byteLength,end-start+1)
 }
 assert.equal((await read('bytes=0-1')).headers.get('content-length'),'2');
 assert.equal((await read('bytes='+size+'-')).status,416)
}
console.log('OK initial audio buffer, continuous ranges, seeks and EOF');
let d='2026-12-29',clock=Date.parse(d+'T15:58:00Z');Date.now=()=>clock;
const go=async(who,route='room',body,status=200)=>{
 const headers={'content-type':'application/json','X-Winter-Guest':who.repeat(64),origin:'https://example.com'};
 const r=await app.fetch(new Request(url+route,{headers,method:body?'POST':'GET',body:JSON.stringify(body)}),{DB});
 const reply=await r.json();assert.equal(r.status,status,route+' '+JSON.stringify(reply));return reply
}
const item={i:'🎁',name:'风',text:'新年快乐',cc:'CN-65',u:700,v:590,ox:0,oy:0,size:1,reference:1};
// Count independent browser identities, not polls or recently expired sessions.
assert.equal((await go('a')).room.online,1);
assert.equal((await go('a')).room.online,1);
assert.equal((await go('b')).room.online,2);
clock+=21000;
assert.equal((await go('a')).room.online,2);
clock+=24000;
assert.equal((await go('a')).room.online,1);
assert.equal((await go('b')).room.online,2);
assert.equal((await go('c')).room.online,3);
console.log('OK online count, duplicate, heartbeat, expiry and return');
for(const cc of ['XX','CN','CN-99','北京'])await go('a','ornament',{day:d,item:{...item,cc},op:'place'},400);
const a=await go('a','ornament',{day:d,item,op:'place'});assert(a.pin.mine);
await go('a','ornament',{day:d,item,op:'place'},409);
await go('b','ornament',{op:'remove',id:1,rev:1},403);
await go('a','ornament',{op:'edit',item:{...item,size:2},id:1,rev:1});
await go('a','ornament',{op:'remove',id:1,rev:2});
assert.equal((await go('b')).pins.length,0);
await go('a','ornament',{day:d,item,op:'place'},409);
await go('a','ornament',{op:'undo',item,id:1,rev:3});
await go('b','vote',{id:7,value:true},404);
await go('b','vote',{id:1,value:true});
await go('b','say',{text:'新年快乐'});await go('b','say',{text:'过快'},429);
const room=await go('a');assert.equal(room.room.counts['1'],1);assert(!room.room.likes.length);assert(!room.room.messages[0].mine);assert.equal(room.room.messages[0].name,'独行的旅人');
await go('b','vote',{id:1,value:false});
clock+=86400000;
await go('a','ornament',{day:'2026-12-30',item,op:'place'});
assert.equal((await go('a')).pins.filter(p=>p.mine).length,2);
assert.equal((await go('b')).pins.filter(p=>p.mine).length,0);
await go('b','letter',{year:2027},409);assert.equal((await go('a')).mail.length,0);
clock=Date.parse('2026-12-31T16:00:00Z');
assert.equal((await go('b')).mail[0].opened,false);
const msg=await go('b','letter',{year:2027});assert.equal(msg.note.text,item.text);assert.equal(msg.note.cc,'CN-65');
assert.deepEqual(await go('b','letter',{year:2027}),msg);
assert.equal((await go('b')).mail[0].opened,true);
assert.equal(typeof (await go('a','letter',{year:2027})).house,'number');
await go('a','ornament',{op:'remove',id:1,rev:4});
await go('a','ornament',{op:'remove',id:2,rev:1});
assert.equal(typeof (await go('b','letter',{year:2027})).house,'number');
console.log('OK room, votes, chat, expiry boundary, authorship, daily, revisions, delete, undo, two days, letters and fallback');
})().catch(e=>{console.error(e);process.exitCode=1})
