import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>fs.readFileSync(f,'utf8');
const regions=JSON.parse(read('app/regions.json'));
assert(Object.keys(regions).length===35&&regions.OTHER==='其他');
const client=read('app/scene.js').replace('/*REGIONS*/{}',()=>JSON.stringify(regions)).replaceAll('await fetch(','await events.request(')
 .replace("new EventSource('/events')","new WinterRoom()")
 .replace('本机实时点赞','公开测试 · 点赞排行')
 .replace('本机其他访客能看到祝福、署名和地区。','所有访客都能看到祝福、署名和地区，请勿填写隐私信息。');
assert(client.includes('new WinterRoom()')&&!client.includes('new EventSource('));
const html=read('app/index.html').replace('零点小镇 · 冬日广场</title>','零点小镇 · 冬日广场（公开测试）</title>')
 .replace('挂上后，其他人可以查看祝福和选填信息。','所有访客都能看到祝福和选填信息，请勿填写隐私信息。');
const playlist=JSON.parse(read('app/playlist.json')),catalog=JSON.parse(read('app/media.json'));
const approved=Object.fromEntries(playlist.flatMap(track=>[track.audio,track.cover]).map(url=>{
 const entry=catalog[url];
 assert(entry?.bytes>0&&/^[a-f0-9]{64}$/.test(entry.sha256),'Missing media: '+url);
 return [url,entry]
}));
// Optional, locally built record labels. Never ship images outside the active playlist.
const cachePath='outputs/disc-labels.json';
const cache=fs.existsSync(cachePath)?JSON.parse(read(cachePath)):{};
const labels={};
for(const {cover} of playlist){
 const data=cache[approved[cover].sha256];
 if(!data)continue;
 assert(data.length<32768&&/^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(data));
 labels[cover]=data
}
console.log('Record labels:',Object.keys(labels).length);
const assets={
 '/music/playlist.json':['application/json',JSON.stringify(playlist)],
 '/':['text/html',html],
 '/scene.js':['application/javascript',read('app/online.js')+'\n'+client],
 '/player.js':['application/javascript',read('app/player.js').replace('/*DISC_LABELS*/{}',()=>JSON.stringify(labels))],
 '/winter.css':['text/css',read('app/winter.css')]
};
const source=read('worker.mjs').replace('/*REGIONS*/{}',()=>JSON.stringify(regions)).replace('/*BROWSER_FILES*/{}',()=>JSON.stringify(assets))
 .replace('/*TRACK_FILES*/{}',()=>JSON.stringify(approved));
assert(!/room\.sqlite|X-Import-Key|wxid_|[A-Z]:\\\\/.test(source));
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/index.js',source);
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Public build',Object.keys(assets),Buffer.byteLength(source));
