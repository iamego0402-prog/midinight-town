// Anonymous identity stays in this browser. Do not send it outside this origin.
const identityKey='midnight-post-guest-v1';
let hasServerClock=false,epoch=0;
const postTime=()=>hasServerClock?epoch+performance.now():Date.now();
function visitor(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(identityKey))}catch{}
 if(saved?.expires>Date.now()&&/^[a-f0-9]{64}$/.test(saved.key))return saved.key;
 const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 try{localStorage.setItem(identityKey,JSON.stringify({key,expires:Date.now()+2592000000}))}catch{}
 return key
}
function isTuned(){const a=document.getElementById('townAudio');return !!a&&!a.muted&&!a.paused&&!a.ended&&!a.error&&a.volume>0&&a.readyState>=2}
class WinterRoom extends EventTarget{
 constructor(){
  super();
  this.key=visitor();this.generation=0;
  this.schedule(0);
  document.addEventListener('visibilitychange',()=>this.schedule(0));
  window.addEventListener('offline',()=>{this.generation++;this.onerror?.();this.schedule(6000)});
  window.addEventListener('online',()=>this.schedule(0));
  window.addEventListener('storage',e=>{if(!e.key||e.key===identityKey)location.reload()})
 }
 schedule(delay){
  clearTimeout(this.timer);
  if(!document.hidden)this.timer=setTimeout(()=>this.update(),delay)
 }
 async request(path,opts={}){
  const response=await fetch('https://35.215.150.96/pages/api'+path,{...opts,cache:'no-store',redirect:'error',signal:opts.signal||AbortSignal.timeout(12000),headers:{...opts.headers,'X-Winter-Guest':this.key}});
  if(response.status===401){
   try{localStorage.removeItem(identityKey)}catch{}
   this.onerror?.();throw Error('访客身份已过期，请刷新')
  }
  if(opts.method==='POST'&&(response.ok||response.status===409)){
   this.generation++;this.schedule(60)
  }
  return response
 }
 async update(){
  const v=this.generation;
  if(this.pending===v)return;
  this.pending=v;
  let delay=4000;
  try{
   const began=performance.now();
   const response=await this.request('/room?listening='+(isTuned()?1:0));
   if(!response.ok)throw Error('连接失败');
   const {pins,room,mail,now}=await response.json();
   if(v!==this.generation)return;
   if(Number.isFinite(now)){
    epoch=now-(began+performance.now())/2;
    hasServerClock=true
   }
   const emit=(event,body)=>{
    const data=JSON.stringify(body);
    if(this[event]===data)return;
    this[event]=data;this.dispatchEvent(new MessageEvent(event,{data}))
   };
   emit('tree',pins);
   if(mail.length)emit('inbox',{...mail[0],archive:mail.slice(1)});
   this.onmessage?.({data:JSON.stringify(room)});
   if(document.querySelector('#commons:not([hidden]),#plaza:not([hidden])'))delay=1800
  }catch{
   if(v===this.generation)this.onerror?.();
   delay=6000
  }finally{
   if(this.pending===v){this.pending=null;if(v===this.generation)this.schedule(delay)}
  }
 }
}

(()=>{
const root=document.getElementById('wintergrove'),$=s=>root.querySelector(s),land=$('#sn-land'),town=$('.town'),tree=$('#sn-tree'),rack=$('.rack'),shade=$('.shade'),ink=$('textarea'),nick=$('#sn-write input[type=text]'),country=$('select'),send=$('#sn-send');
const bg=document.createElement('canvas'),fir=document.createElement('canvas'),front=document.createElement('canvas'),skyline=document.createElement('canvas');
let ctx, W=440,H=280,M=220,Y=49,B=204,S=1,short=false,narrow=false,seed=21;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),rr=(a,b)=>Math.floor(a+rnd()*(b-a+1)),pick=a=>a[rr(0,a.length-1)],round=Math.round,PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const setup=(el,w=W,h=H)=>{el.width=w;el.height=h;ctx=el.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx};
function r(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
function pt(x,y,c,d=1){r(x,y,d,d,c)}
function line(x,y,u,v,c,d=1){let n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));for(let i=0;i<=n;i++)pt(x+(u-x)*i/n,y+(v-y)*i/n,c,d)}
function oval(x,y,a,b,c){for(let j=-b;j<=b;j++){let dx=round(a*Math.sqrt(1-(j/b)**2));r(x-dx,y+j,dx*2+1,1,c)}}
function glow(x,y,size,c){let g=ctx.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');r(x-size,y-size,size*2,size*2,g)}
function star(x,y,c,z=2){r(x-z,y,z*2+1,1,c);r(x,y-z,1,z*2+1,c);if(z>2)r(x-1,y-1,3,3,c)}
function sprite(data,pal,x=0,y=0){data.split('/').forEach((row,j)=>Array.from(row).forEach((k,i)=>{if(pal[k])pt(x+i,y+j,pal[k])}))}
const paint={o:'#371833',b:'#823544',R:'#bb253f',r:'#f04a43',p:'#ff997b',y:'#ffbb36',g:'#ffdf58',w:'#fff1bf',W:'#fffdf1',s:'#e7bb9a',d:'#b66c3b',c:'#7c4134',u:'#66ace0',a:'#b0ebf0',h:'#1c5961',e:'#46b688',j:'#8bdf6b',l:'#a97baf',n:'#454477'};
const shelf=$('.shelf'),tray=$('.tray'),more=$('#more'),tabs=$('.tabs'),pool=$('.choices'),custom=$('#sn-custom'),ime=$('#from-ime'),floatEl=$('#carry'),layer=$('#canopy'),zoomCanvas=$('#scene-zoom'),reset=$('#sn-reset'),my=$('#mineGo'),sizeInput=$('#actualScale'),stamp=$('#sn-stamp');
const basic=['❤️','⭐','🎁','⛄','🔔','🐱','🍭','💌'];
const pin=$('#pin'),removeBtn=$('#sn-remove'),undoBtn=$('#restoreOwn'),unpin=$('#sn-unpin'),search=$('#flagFind'),prevPage=$('#pgPrev'),nextPage=$('#pgNext'),countPage=$('#pgNum');
let lastRemoved=null,page=0,flagMode=false;
const flagCodes='CN JP KR SG US GB FR CA AU DE IT NZ TH MY ID PH VN IN ES BR CH NL SE NO AD AE AF AG AI AL AM AO AQ AR AS AT AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BS BT BV BW BY BZ CC CD CF CG CI CK CL CM CO CR CU CV CW CX CY CZ DJ DK DM DO DZ EC EE EG EH ER ET FI FJ FK FM FO GA GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IE IL IM IO IQ IR IS JE JM JO KE KG KH KI KM KN KP KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MZ NA NC NE NF NG NI NP NR NU OM PA PE PF PG PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UY UZ VA VC VE VG VI VU WF WS YE YT ZA ZM ZW EU UN'.split(' ');
function flagText(code){return Array.from(code,k=>String.fromCodePoint(k.charCodeAt(0)-65+0x1f1e6)).join('')}
const flagLocale=lang=>{try{return new Intl.DisplayNames([lang],{type:'region',style:'short'})}catch{return null}};
const chinese=flagLocale('zh-CN'),english=flagLocale('en');
const flagData=flagCodes.map(code=>({code,name:chinese?.of(code)||code,english:english?.of(code)||code,icon:flagText(code)}));
const regions={"CN-11":"北京","CN-12":"天津","CN-13":"河北","CN-14":"山西","CN-15":"内蒙古","CN-21":"辽宁","CN-22":"吉林","CN-23":"黑龙江","CN-31":"上海","CN-32":"江苏","CN-33":"浙江","CN-34":"安徽","CN-35":"福建","CN-36":"江西","CN-37":"山东","CN-41":"河南","CN-42":"湖北","CN-43":"湖南","CN-44":"广东","CN-45":"广西","CN-46":"海南","CN-50":"重庆","CN-51":"四川","CN-52":"贵州","CN-53":"云南","CN-54":"西藏","CN-61":"陕西","CN-62":"甘肃","CN-63":"青海","CN-64":"宁夏","CN-65":"新疆","CN-71":"台湾","CN-81":"香港","CN-82":"澳门","OTHER":"其他"};
for(const [code,name] of Object.entries(regions))country.add(new Option(name,code));
function regionInfo(code){
 if(Object.hasOwn(regions,code))return {name:regions[code],icon:''};
 return flagData.find(f=>f.code===code)
}
const flagsOK=(()=>{const c=document.createElement('canvas').getContext('2d');c.font='32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';return c.measureText('🇨🇳').width<c.measureText('🇨').width*1.65})();
root.classList.toggle('flagsAlt',!flagsOK);
const groups=[["节日","🎄 🎅 🤶 🦌 🧦 🎀 🎊 🥳 🎉 🧸 🎆 🕯️ 🎁 ⛄ 🔔 💌 🍭 ❄️ 🛷 ☃️ 🎇 🎈 🛍️ 🥂 🎂 🎍 🧧 🏮 🏵️ 🧨 👑 💎 🎠 🎡 🪄 🧣"],["笑脸","😀 😆 😂 🥰 🤗 😎 🤩 😘 😇 🥹 😋 🤭 😁 😄 😍 😌 😛 🤓 😅 🥲 😴 🤠 🙃 😜 😳 🤔 🥺 🤣 🫠 🥶 🤡 👻 😈 🤖 👽 🤫"],["爱心","❤️ 💗 💖 💕 💞 💘 💜 💙 🧡 💛 💚 🤍 🫶 💓 💝 💟 ❣️ 💑 💋 🤎 🖤 💔 ❤️‍🔥 ❤️‍🩹 💐 🤝 👋 🙌 🤞 ✌️ 👏 🤟 💪 🫰 👍 🙏"],["动物","🐶 🐼 🐰 🦊 🐻 🐧 🐨 🦋 🐣 🐬 🦄 🐳 🐱 🐮 🐷 🐸 🐵 🐯 🐥 🐹 🐝 🐢 🐞 🦉 🐙 🐠 🐿️ 🦔 🦭 🐇 🦥 🦢 🐴 🐑 🐘 🐾"],["美食","🍰 🍓 🍊 🍎 🍪 🍫 🍩 🍬 🍒 🥨 ☕ 🧁 🍯 🥐 🥞 🥧 🍮 🧇 🍇 🍉 🍑 🍍 🥝 🍄 🍔 🍕 🍟 🍜 🍙 🍡 🍦 🧋 🍵 🥛 🍿 🍱"],["自然","⭐ 🌙 🌟 ✨ ☀️ 🌈 🌍 🌊 ☁️ 🌨️ 🔥 💧 🌻 🌷 🌱 🌸 🌹 🌼 🌲 🍀 🍁 🍂 🌵 🌴 🌛 🌕 🪐 ☄️ 🌠 ⚡ 🌺 🌿 🪴 🪻 🌾 🪷"],["玩趣","🎨 🎮 🎸 🎹 🎧 🎤 🎵 🎼 🎻 🎷 🥁 🎬 ⚽ 🏀 🎾 🛹 ⛷️ 🏆 🚀 🛸 🚲 ✈️ 🚂 🚗 📸 🕹️ 🧩 🎲 💡 ⏰ 📚 🪁 🎯 🏸 🏂 🛼"]];
const groupData=groups.concat([['旗帜',''],['自选','']]);
const all=groups.flatMap(g=>g[1].split(' '));
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function valid(s){
 if(typeof s!=='string'||s.length>48||!s.length)return false;
 if(segmenter&&Array.from(segmenter.segment(s)).length!==1)return false;
 return /^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u.test(s);
}
function drawItem(el,i){el.textContent=typeof i==='number'?basic[i]:i}
const marks=[];let markCount=0,unit=26;
function ornament(i,x,y,size=1,personal=false,opacity=1,note=null,reference=1){
 const [a,b]=screen(x,y),px=note?.giftPixels??iconPx(size,reference);
 if(!inFrame(a,b,px))return;
 let el=marks[markCount];
 if(!el){
   el=document.createElement('button');el.type='button';layer.append(el);marks.push(el);
   el.addEventListener('pointerdown',e=>{if(el.letter&&shade.hidden)tree.onpointerdown(e)});
   el.onclick=e=>{if(e.detail===0&&el.letter&&shade.hidden)readNote(el.letter)};
   el.onwheel=e=>wheel(e);
 }
 markCount++;
 const icon=typeof i==='number'?basic[i]:i;
 if(el.textContent!==icon)el.textContent=icon;
 el.letter=note;
 const label=note?.worldIndex!=null?'世界新年寄语 · '+note.name:note?.townIndex!=null?'小镇准备的祝福 '+(note.townIndex+1)+' · '+icon:note?(note.mine?'我的往日挂饰 ':'查看留言 ')+icon:'预览 '+icon;
 if(el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);
 el.className='emoji story cursor-interaction'+(note?.worldIndex!=null?' worldFlag':'')+(note?.townIndex!=null?' townGift':'')+(personal?' past':'')+(!note?' quiet':'')+(note?.privateId===officeTarget?' poLit':note?.privateId?' poPrivate':'');
 el.disabled=!note;
 const area=note?.worldIndex!=null?px*1.27:note?.townIndex!=null?Math.min(32,px*1.19):32;
 const font=Math.min(192,px);
 const scale=px>font?';transform:translate(-50%,-50%) scale('+(px/font)+');filter:none':'';
 const style='left:'+a/W*100+'%;top:'+b/H*100+'%;font-size:'+font+'px;--touch-area:'+area+'px;opacity:'+opacity+scale;
 if(el.layoutStyle!==style){el.layoutStyle=style;el.style.cssText=style}
 if(el.hidden)el.hidden=false
}
function envelope(el){setup(el,33,21);r(2,4,29,16,paint.o);r(1,5,31,14,paint.o);r(2,5,29,13,paint.w);r(3,5,27,11,paint.W);r(3,18,27,1,paint.d);for(let s of [-1,1]){line(16,13,16+13*s,5,paint.d);line(16+6*s,11,16+13*s,17,paint.s);for(let i=0;i<4;i++)r(16+(i*3+2)*s-1,17,2,1,i%2?paint.r:paint.u)}
sprite('.oo.oo./orrorr o/orrrrro/.orrRo./..oRo../...o...'.replace(' ',''),paint,13,9);star(1,4,paint.w);star(29,2,paint.g,1)}
envelope($('#sn-logo'));
setup($('#sn-word'),65,17);
const glyph=['.111111111111../.......1......./111111111111111/1......1......1/1.111..1..111.1/.......1......./..111.111.111../....11...11..../..11...1...11../11......1....11/...1111111111../.........11..../.....1111....../........11...../..........1....','......1......../......1......../......11111111./......1......../......1......../..11111111111../..1.........1../..1.........1../..1.........1../..11111111111../.............../..1...1..1..1../..1...1..1...1./.1....1...1..1./1.....1...1...1','.......1......./.......1......./.......1......./.......1......./...1...1...1.../...1...1...1.../..1....1....1../..1....1....1../.1.....1.....1./.1.....1.....1./1......1......1/.......1......./.......1......./.......1......./....1111.......','..1......1...../..1...111111111/.1111....1...../.1.....1111111./1......1.....1./.1111..1111111./..1....1.....1./..1....1111111./11111..1.....1./..1....1111111./..1....1.....1./..1.1.111111111/..11....1...1../..1....1.....1./......1.......1'];
glyph.forEach((g,i)=>{sprite(g,{1:'#531e49'},16*i+1,2);sprite(g,{1:'#f2a251'},16*i,1);sprite(g,{1:'#ffedb0'},16*i,0)});

setup($('#sn-basket'),43,40);
for(let k=0;k<3;k++){for(let a=0;a<3.16;a+=.04)pt(21+cos(a)*(12-k),19-sin(a)*(17-k),[paint.o,paint.y,paint.c][k],2)}

for(let j=0;j<18;j++){let u=2+Math.floor(j/4);r(u,19+j,43-u*2,1,paint.o);if(j<16){r(u+2,19+j,39-2*u,1,j%4===0?paint.c:paint.d);if(j%4===1)for(let x=u+3;x<38-u;x+=6)r(x,19+j,4,2,paint.y)}}
r(1,18,41,6,paint.o);r(2,19,39,3,paint.d);r(2,19,39,1,paint.g);for(let i=3;i<38;i+=5)line(i,21,i+2,20,paint.y);
sprite('ooo...ooo/orr ooorr o/orrrgrrro/oRrooorRo/.ooR.Roo./.orR.Rro./.oo...oo.'.replaceAll(' ',''),paint,17,18);
const opts={snow:110,hue:'冬夜蓝'};
let flakes=[],sparks=[],lights=[],smokes=[],motes=[],skin=0,bulbs=[],walkers=[],tracks=[];
const turntable=$('.phonograph'),deck=$('#vinylArt'),recordToggle=$('#recordToggle'),recordNext=$('#recordNext'),recordMute=$('#recordMute'),discImage=$('#recordArt'),audio=$('#townAudio');
const vinyl={playing:false,rotation:0,arm:0,rate:0,hover:'',last:0,dirty:true};
const baseplate=document.createElement('canvas');
// Default label while the current artwork loads or when a track has no cover.
setup(discImage,21,21);
r(0,0,21,21,'#195677');
for(const [x,y] of [[2,8],[16,5],[5,3],[18,13],[7,18]])star(x,y,paint.W,1);
oval(10,15,7,6,'#bfd8ff');oval(10,14,6,5,paint.W);oval(10,9,5,5,paint.W);
sprite('...RRRRR.../..RrrrrrR../..RrrprrR../..RrrrrrR../.RRRRRRRRR./bbbbbbbbbbb',paint,5,1);
pt(8,8,paint.o);pt(12,8,paint.o);r(10,10,3,1,'#fc872e');
r(5,12,11,2,paint.R);r(13,13,2,4,paint.r);pt(10,15,paint.o);pt(10,18,paint.o);
function chassis(){
 const prev=ctx;setup(baseplate,80,46);
 const edge='#351834',grain='#ce6735';
 r(7,42,11,3,edge);r(57,42,11,3,edge);r(8,43,9,1,'#844039');r(58,43,9,1,'#844039');
 for(let y=0;y<43;y++){
  const a=round(5*(1-Math.min(37,y)/37))+(y<2?2-y:y>=41?y-40:0),w=74-(y<2?4-y*2:y>=41?(y-40)*2:0);
  r(a,y,w,1,edge);
  if(y<2||y>40)continue;
  r(a+2,y,w-4,1,y<3?'#fff4bb':y<36?'#ffb342':y===36?'#f08b37':y===37?'#ffd379':y===38?'#a64d32':'#7c3330');
  if(y>3&&y<36){
    r(a+3,y,w-6,1,'#84402c');
    if(y>4&&y<35)r(a+4,y,w-8,1,y%5===3?'#9a4330':'#ac5231')
  }
  if(y>5&&y<35){
    r(a+41,y,w-46,1,grain);
    if(y%5===0)r(a+43,y,y%4===0?18:10,1,'#e98542')
  }
 }
 r(10,2,36,1,'#fff4a5');r(49,2,13,1,'#fff9cc');r(5,37,25,1,'#fff0a0');
 for(const [x,y] of [[11,7],[7,32],[71,7],[48,32]]){r(x-1,y,3,2,edge);r(x-1,y-1,3,2,'#ffc76d');pt(x,y,'#8b4431')}
 oval(29,21,21,16,edge);oval(29,20,21,16,'#77434a');oval(29,19,21,16,edge);
 oval(29,19,20,15,'#94a2bd');oval(29,20,20,15,'#626782');oval(29,19,19,15,'#141429');
 for(let yy=-15;yy<=15;yy++)for(let xx=-19;xx<=19;xx++){
   const radius=Math.hypot(xx,yy*1.28);
   if(radius>18.9)continue;
   const groove=Math.floor(radius*1.13)%3===0;
   const t=Math.atan2(yy*1.28,xx);
   const h=Math.abs(sin(t-.72));
   const color=h<.07?'#717895':h<.27?(groove?'#596181':'#3f4366'):h<.42?'#313254':groove?'#292c47':'#16172d';
   pt(29+xx,19+yy,color)
 }
 line(14,11,17,9,'#bdc9e2');line(20,8,23,7,'#7c819e');
 r(47,30,4,2,edge);r(48,30,2,1,paint.w);
 ctx=prev
}
chassis();
recordNext.addEventListener('radiochange',()=>{vinyl.dirty=true});
function transport(x,y,next){
 const on=!next&&audio.muted,hover=vinyl.hover===(next?'recordNext':'recordMute');
 const edge='#512039';
 r(x-7,y-5,15,12,edge);r(x-6,y-6,13,14,edge);
 r(x-6,y-5,13,11,on?'#eda451':'#ffcf7e');r(x-5,y-5,11,1,on?'#bb693e':'#ffefac');
 if(!on){r(x-6,y+5,13,1,'#be5b35');r(x-5,y+6,11,1,'#884336')}
 y+=on?1:0;
 const ink=hover?'#fe5042':on?'#bd1c37':'#df2f39';
 const icon=next?(recordNext.dataset.live==='1'?'111..111/111..111/111..111/111..111/111..111/111..111/111..111':'11....../1111..../111111../11111111/111111../1111..../11......'):
  on?'....1....../...11.1...1/11111..1.1./11111...1../11111..1.1./...11.1...1/....1......':
     '....1...1../...11.1..1./11111..1..1/11111..1..1/11111..1..1/...11.1..1./....1...1..';
 sprite(icon,{1:'#78243a'},x-5,y-2);sprite(icon,{1:ink},x-5,y-3)
}
function paintDeck(ms,reduced){
 const d=clamp((ms-vinyl.last)/1000,0,.05);
 if(!vinyl.dirty&&(reduced||(!vinyl.playing&&vinyl.rate===0&&vinyl.arm===0)))return;
 vinyl.last=ms;vinyl.dirty=false;
 const prev=ctx;ctx=deck.getContext('2d');ctx.clearRect(0,0,80,46);ctx.drawImage(baseplate,0,0);
 const target=vinyl.playing?1:0;
 vinyl.rate=reduced?0:clamp(vinyl.rate+(target?2.8:-2.6)*d,0,1);
 vinyl.arm=reduced?target:clamp(vinyl.arm+(target?2.5:-2.5)*d,0,1);
 const arm=vinyl.arm*vinyl.arm*(3-2*vinyl.arm);
 vinyl.rotation=(vinyl.rotation+d*vinyl.rate*PI*.94)%(PI*2);
 const angle=vinyl.rotation;
 discImage.style.transform='rotate('+angle+'rad)';
 for(let j=0;j<3;j++){
   const a=angle+j*2.09+.1,rad=17.8-j*3;
   for(let k=0;k<=4;k++)pt(29+rad*cos(a+k*.065),19+.78*rad*sin(a+k*.065),j===0?'#9397b7':'#606588')
 }
 oval(29,19,11,9,'#12142a');oval(29,19,10,8,'#e8a04e');
 const a=.72-.32*arm,ax=58,ay=8,tx=round(ax-21*cos(a)),ty=round(ay+21*sin(a));
 oval(ax,ay,6,5,'#5b2938');oval(ax,ay,5,4,'#f19f49');oval(ax,ay,4,3,'#ffe191');
 line(ax-1,ay+1,tx,ty+1,'#55213a',4);line(ax-1,ay,tx,ty,'#ffa128',3);line(ax-1,ay,tx,ty,'#ffed93');
 oval(ax,ay,2,2,'#f4ae34');pt(ax,ay,'#fff5be');
 const ny=ty+round(2*arm);
 line(tx-1,ty,tx,ny+4,'#491739',4);line(tx,ty,tx+1,ny+3,'#e02937',3);pt(tx,ty,'#ff9471',2);pt(tx+2,ny+6,'#fffaca');
 transport(63,17,false);transport(61,30,true);
 if(vinyl.playing)glow(12,39,5,'#ff4245b5');
 r(10,38,5,3,'#471632');r(11,38,3,2,vinyl.playing?'#ff4537':'#993540');pt(11,38,vinyl.playing?'#fff6a3':'#ed8466');
 ctx=prev
}
function setTurntable(playing){
 vinyl.playing=playing;vinyl.dirty=true;vinyl.last=performance.now();
 turntable.dataset.state=playing?'playing':'paused';
 dirty=true
}
audio.addEventListener('playing',()=>setTurntable(true));
for(const type of ['pause','ended','error','emptied','waiting'])audio.addEventListener(type,()=>setTurntable(false));
audio.addEventListener('volumechange',()=>{vinyl.dirty=true});
for(const el of [recordNext,recordMute,recordToggle]){
 el.onpointerenter=()=>{vinyl.hover=el.id;vinyl.dirty=true};
 el.onpointerleave=()=>{vinyl.hover='';vinyl.dirty=true}
}
const ice='#fff9ed',ice2='#bfd8ff',ice3='#7690ce',wood='#492445';
function pine(x,y,h,tone=0){
 let muted=tone<0, colors=muted?['#433866','#494478','#7272a7','#8c94c4']:tone?['#201f47','#232956','#35457c','#808dd1']:['#162044','#223460','#425b93','#bbcffa'];
 for(let i=3;i>=0;i--){
 let w=round(h*(.12+i*.03)),base=y-h+round(h*(.4+i*.2)),ht=round(h*(.4+i*.02));
 for(let j=0;j<ht;j++){
 let a=round(w*(j/ht)**1.4);r(x-a,base-ht+j,2*a+1,1,colors[j>ht*.85?0:1]);
 if(j<ht*.68){r(x-a,base-ht+j,Math.max(1,a*1.6),1,colors[2]);r(x-a,base-ht+j,a*.7+1,1,colors[3])}
 if(j>ht*.57&&j%3===0)pt(x+(j%2===0?a:-a),base-ht+j,colors[2],2)
 }
 }
}
function light(x,y,c='#ffba48'){glow(x,y,6,c+'77');r(x-1,y-1,3,3,c);pt(x,y-1,'#fff9cb',2)}
function string(x,y,u,v,sag,n,scale=1){
 let py=y,px=x;const high=y<70,run=high?0:y<170?1:2;
 for(let j=1;j<=n;j++){
  let t=j/n,xx=round(x+t*(u-x)),yy=round(y+t*(v-y)+sag*4*t*(1-t));
  line(px,py,xx,yy,'#2c1b3b',scale);px=xx;py=yy;
  const c=['#ff455f','#ffac32','#39fcd5','#ffdb49','#ff719e'][j%5],mid=yy+(scale===1?1:5);
  if(scale===1)pt(xx,mid,'#8e484f',2);
  else{r(xx-1,yy+2,3,2,wood);r(xx-1,mid-1,3,3,'#8e484f')}
  bulbs.push({x:xx,y:mid,c,run,scale,k:high?j:j+x*.23})
 }
}
const halos=new Map();
function shine(x,y,radius,c){
 const key=c+radius;
 if(!halos.has(key)){
   const h=document.createElement('canvas'),prev=ctx;
   setup(h,radius*2+1,radius*2+1);glow(radius,radius,radius,c+'ea');halos.set(key,h);ctx=prev
 }
 ctx.drawImage(halos.get(key),round(x)-radius,round(y)-radius)
}
function twinkle(t,reduced,overhead=true){
 for(const bulb of bulbs){
  const {x,y,k,c,run,scale}=bulb;
  const high=run===0;
  if(high&&!overhead)continue;
  const wave=.5+.5*cos((high?2.2:1.65)*t-k*(high?.85:1.05)+run);
  const peak=wave**3;
  const glitter=Math.max(0,sin(t*2.7+k*2.17))**7;
  const bright=reduced?.83:clamp(.23+(high?.66:.49)*wave+.23*glitter,0,1);
  ctx.globalAlpha=bright;
  shine(x,y,high?8:4,c);
  if(scale===2)r(x-1,y-1,3,3,c);else r(x,y,2,2,c);
  ctx.globalAlpha=reduced?.88:.23+peak*.77;
  pt(x,y-(scale===2?1:0),'#fffce0',scale);
  if(high&&!reduced&&peak>.36){
   ctx.globalAlpha=peak*.86;shine(x,y,11,c);
   if(peak>.86)star(x,y,'#ffedbd',2);
   pt(x,y,'#fffff5',scale)
  }
 }
 ctx.globalAlpha=1
}
function cottage(x,y,w,h,k){
 let l=x-w/2,t=y-h,z=Math.floor(w*.43),red=k===1,far=k===2,trim=far?'#413663':'#321f43',base=far?'#6c475b':red?'#bc5245':'#b26643';
 r(l,t,w,h,trim);r(l+2,t,w-4,h-2,base);for(let j=2;j<h-2;j+=4)r(l+2,t+j,w-4,1,far?'#56354e':'#7a3744');
 for(let j=0;j<3;j++)r(l+(j?j===1?w-5:w*.48:2),t,2,h-2,'#612d41');
 let cx=round(x+w*.28);r(cx-3,t-z+2,7,z,trim);r(cx-2,t-z+3,4,z,'#9a3e49');r(cx-4,t-z,9,4,trim);r(cx-4,t-z-1,9,2,ice2);
 if(!far)smokes.push([cx,t-z-1]);
 for(let j=0;j<=z;j++){let a=round((w/2+4)*j/z);r(x-a,t-z+j,a*2+1,2,trim);if(a>3)r(x-a+3,t-z+j,2*a-5,2,j%4===1?'#7f3c48':base)}
 for(let sign of [-1,1]){
 line(x,t-z-2,x+sign*(w/2+5),t,trim,5);line(x,t-z-5,x+sign*(w/2+5),t-3,ice3,5);line(x,t-z-6,x+sign*(w/2+5),t-5,ice2,5);line(x,t-z-6,x+sign*(w/2+5),t-5,ice,2);
 for(let j=0;j<6;j++)r(x+sign*(w/2+4)*j/6,t-z-2+z*j/6,2,rr(1,4),ice2)
 }
 function win(cx,cy,ww,hh){r(cx-ww-2,cy-hh-2,ww*2+5,hh*2+5,trim);r(cx-ww-1,cy-hh-1,ww*2+3,hh*2+3,'#ec7039');r(cx-ww,cy-hh,ww*2+1,hh*2+1,'#ffbd4a');r(cx-ww,cy-hh,ww*2+1,hh,'#ffef98');r(cx,cy-hh,1,hh*2+1,wood);r(cx-ww,cy,ww*2+1,1,wood);r(cx-ww-2,cy+hh+2,ww*2+5,2,ice2);glow(cx,cy,ww*4,'#ff9e455e')}
 win(x,t-z*.4,Math.max(2,round(w*.08)),Math.max(2,round(w*.08)));
 if(w>35){win(x-11,t+h/2,4,5);win(x+11,t+h/2,4,5);r(x-5,y-12,11,12,trim);r(x-4,y-11,9,11,'#874037');pt(x+2,y-5,paint.g);string(l,t,l+w,t,3,Math.ceil(w/4))}
 else{win(x-6,t+h/2,2,3);win(x+6,t+h/2,2,3)}
 oval(x,y,w*.6,3,far?ice3:ice2);
}
function lamp(x,y){
 oval(x+3,y,10,2,'#807fc0');r(x-2,y-36,5,36,'#2d244c');r(x-1,y-36,1,36,'#974355');r(x-4,y-5,9,6,'#342247');r(x-3,y-4,6,1,'#8b4d5c');r(x-5,y-39,11,14,'#332445');r(x-4,y-37,9,10,'#ed7638');r(x-3,y-37,7,9,paint.g);r(x-2,y-36,5,7,'#fffbc5');r(x,y-37,1,10,'#b75436');glow(x,y-32,18,'#ffac4599');
 r(x-7,y-39,15,3,'#2c1d43');r(x-5,y-41,11,3,'#332445');r(x-2,y-43,5,2,'#382444');r(x-5,y-42,10,2,ice2);r(x-3,y-43,6,2,ice);
 sprite('rrr...rrr/rRRrgrRRr/.rrRrRrr./..rR.Rr../.rR...Rr.',paint,x-4,y-24);
}
function fence(x,y,n){for(let j of [5,12]){r(x,y+j,14*n,5,wood);r(x,y+j,14*n,3,'#955054');r(x,y+j-1,14*n,2,ice2)}
 for(let i=0;i<=n;i++){let a=x+i*14;r(a-3,y,7,19,wood);r(a-2,y,4,17,'#b56553');r(a-3,y,6,3,ice2);r(a-2,y-1,5,2,ice);oval(a,y+18,5,2,ice2)}
 string(x,y+3,x+n*14,y+3,4,n*4)
}
let lastStroll=0,barriers=[];
function prepareWalkers(sx){
 walkers=[];tracks=[];lastStroll=0;
 const side=narrow?21:33,post=Math.min(M*.78,101);
 barriers=[[sx-18,sx+18,221],[M-16,M+16,211]];
 for(const s of [-1,1]){
  const gx=M+s*side,lx=M+s*post;
  barriers.push([gx-16,gx+22,216],[lx-9,lx+9,211])
 }
 const bands=[[paint.r,paint.b],[paint.e,paint.h],[paint.u,paint.n],[paint.y,'#b44b2d'],['#ed789c','#9a3453'],['#b991ed','#52317e'],['#4dccc7','#315277']];
 const left=M>185?18:8,right=W-left;
 function add(x,y,c,face,delay,lo,hi,lane=null){
   if(hi-lo<15)return;
   const p={x:clamp(x,lo,hi),y,id:walkers.length,lo,hi,lane,colors:bands[c],face,wait:delay,path:[],phase:c*.6,rate:10+Math.random()*4,steps:0,walk:false};
   p.y=Math.max(y,floorAt(p.x));
   if(walkers.some(q=>nearPerson(p,q)))return;
   walkers.push(p)
 }
 const outer=sx-19-left;
 if(outer>=20){
  const n=outer>=80?3:outer>=47?2:1;
  for(let k=0;k<n;k++)add(left+outer*(k+.55)/n,202+(k%2)*9,[2,0,1][k],k%2?-1:1,k*.68,left,sx-19)
 }
 const inner=sx+19;
 add(Math.min(M+77,right-8),216,0,-1,0,inner,Math.min(right,M+88));
 if(right-(M+83)>30){
  const lo=M+81,n=right-lo>97?3:right-lo>63?2:1;
  for(let k=0;k<n;k++)add(lo+(right-lo)*(k+.64)/n,202+(k%2)*7,[3,5,1][k],k%2?1:-1,.22+k*.74,lo,right)
 }
 if(M<155)add(inner+4,216,1,1,.39,inner,right);
 if(M<116)add(right-2,204,3,-1,.75,inner,right);
 if(narrow&&town.clientWidth<=720){
  // A visitor in the gap between presents, plus a pair on the lower snow path.
  add(M,214,5,-1,.85,Math.max(inner,M-27),M+28);
  const bottom=H-Math.ceil(117*H/town.clientHeight)-4;
  if(bottom>=270){
   add(M*.56,270,4,1,.32,20,M+9,270);
   add(M*1.4,Math.min(bottom,273),6,-1,1.4,M-9,W-20,Math.min(bottom,273))
  }else{
   // On shorter screens keep the lower path clear of the emoji toolbar.
   add(M-16,240,4,1,.35,50,sled.x-30,240);
   add(M+39,217,6,-1,1.2,M+15,right)
  }
 }
}
function floorAt(x){
 let y=201;
 for(const [l,r,b] of barriers)if(x>=l&&x<=r)y=Math.max(y,b);
 return y
}
function nearPerson(a,b){return Math.abs(a.x-b.x)<13&&Math.abs(a.y-b.y)<14}
function planWalk(p){
 const rand=Math.random;
 for(let n=0;n<22;n++){
  const x=p.lo+rand()*(p.hi-p.lo),dx=x-p.x;
  if(Math.abs(dx)<Math.min(14,(p.hi-p.lo)*.37))continue;
  if(p.lane!==null){
   const y=p.lane+(p.lane>=260?1:-1)*rand()*1.5;
   if(walkers.some(q=>q!==p&&nearPerson({x,y},q.path.at(-1)||q)))continue;
   p.path=[{x,y}];p.face=Math.sign(dx);return
  }
  const y=Math.max(floorAt(x),201+rand()*16);
  if(y>217)continue;
  let safe=Math.max(p.y,y);
  for(const [l,r,b] of barriers)if(Math.max(x,p.x)>=l&&Math.min(x,p.x)<=r)safe=Math.max(safe,b);
  if(safe>217)continue;
  const path=[];
  if(safe>Math.min(y,p.y)&&barriers.some(([l,r,b])=>b>Math.min(y,p.y)&&Math.max(x,p.x)>=l&&Math.min(x,p.x)<=r)){
   if(safe-p.y>0)path.push({x:p.x,y:safe});
   path.push({x,y:safe})
  }
  path.push({x,y});
  if(walkers.some(q=>q!==p&&nearPerson({x,y},q.path.at(-1)||q)))continue;
  p.path=path;p.face=Math.sign(dx);return
 }
 p.wait=.45+rand()
}
function stepPerson(p,dt){
 p.walk=false;
 if(p.wait>0){p.wait-=dt;return}
 if(!p.path.length)planWalk(p);
 if(!p.path.length)return;
 const q=p.path[0],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
 const n=Math.min(p.rate*dt,len);
 const future={x:p.x+n*dx/(len||1),y:p.y+n*dy/(len||1)};
 if(walkers.some(o=>o!==p&&nearPerson(o,future))){
  p.path=[];p.wait=.35+Math.random()*.94;p.face*=-1;return
 }
 p.x=future.x;p.y=future.y;p.walk=n>0;
 p.phase+=n*.84;p.steps+=n;
 if(p.steps>4.6){
  p.steps=0;tracks.push({x:p.x-2*p.face,y:p.y+(sin(p.phase)>0?1:0),ttl:2.6})
 }
 if(len<=n+.001){p.path.shift();if(!p.path.length)p.wait=.8+Math.random()*2.6}
}
function drawWalker(p,t){
 const [c,d]=p.colors,x=round(p.x),feet=round(p.y),sign=p.face;
 const swing=p.walk?sin(p.phase):0,lift=p.walk?round(.6-.6*cos(2*p.phase)):0;
 const y=feet-lift,blink=sin(t*1.72+p.id*2.73)>.992;
 oval(x+1,feet+1,7,2,'#818dc3');
 for(const s of [-1,1]){
  const stride=round(s*swing*2),bx=x+s*2+stride-2,by=feet-(p.walk&&s*cos(p.phase)>.36?1:0);
  r(x+s*2-2,y-5,4,4,paint.o);r(bx,by-3,4,4,paint.o);
  r(bx+sign,by-1,4,2,paint.o);r(bx+1,by-2,2,2,d);pt(bx+1+sign,by-1,'#c68055')
 }
 r(x-5,y-10,10,8,paint.o);r(x-4,y-9,8,6,d);r(x-3,y-8,6,4,c);
 pt(x+sign,y-6,paint.w);pt(x+sign,y-4,paint.w);
 for(const s of [-1,1]){
  const hand=x+s*5-1+round(s*swing*1.4),h=y-6+round(s*swing);
  r(x+s*5-1,y-8,3,4,paint.o);r(hand,h-1,3,4,paint.o);r(hand+1,h,1,2,paint.w)
 }
 r(x-5,y-9,10,2,paint.w);r(x-6,y-17,12,8,paint.o);r(x-5,y-16,10,6,'#843c35');
 r(x-4+sign,y-15,8,5,'#ffd49d');r(x-2+sign,y-14+Number(blink),1,blink?1:2,paint.o);r(x+2+sign,y-14+Number(blink),1,blink?1:2,paint.o);pt(x+3*sign,y-12,paint.p,2);
 r(x-6,y-19,12,4,paint.o);r(x-4,y-22,8,5,paint.o);r(x-3,y-21,6,4,c);r(x-5,y-19,10,3,c);
 r(x-6,y-17,12,2,paint.w);r(x-1,y-23,3,3,ice);
 r(x-5*sign,y-8,2,4,paint.w);r(x-5*sign-sign,y-6+round(swing),2,2,paint.w)
}
function updateWalkers(ms,reduced){
 const dt=reduced||!lastStroll?0:clamp((ms-lastStroll)*.001,0,.05);
 lastStroll=ms;
 if(dt)for(const p of walkers)stepPerson(p,dt);
 else if(reduced)for(const p of walkers)p.walk=false;
 tracks=tracks.filter(q=>(q.ttl-=dt)>0)
}
function drawTracks(){
 for(const q of tracks){ctx.globalAlpha=q.ttl*.19;r(q.x,q.y,2,1,'#7885bf')}
 ctx.globalAlpha=1;
 if(sled.ruts>0){
  ctx.globalAlpha=.68*clamp(sled.ruts/2.5,0,1);
  for(const y of [sled.y-3,sled.y]){
   const x=sled.x;
   r(x-14-sled.span,y,33+sled.span,1,'#8baee5');
   r(x-14-sled.span,y+1,33+sled.span,1,'#e8faff')
  }
  ctx.globalAlpha=1
 }
}
function box(x,y,w,h,c){r(x,y,w,h,wood);r(x+1,y+1,w-2,h-2,c);r(x-1,y,w+2,4,wood);r(x,y+1,w,2,c);r(x+Math.floor(w*.4),y,3,h-1,paint.g);sprite('yy...yy/ygyyygy/.dgygd.',paint,x+w*.5-4,y-3)}
// Paint the square all the way out to the limits of the draggable view.
function snowdrift(x,y,w){
 oval(x+2,y+2,w,3,'#a6b9e7');oval(x,y,w,3,'#d6e7ff');
 oval(x-2,y-1,w-3,2,'#f3fbff')
}
function lantern(x,y){
 oval(x,y,6,2,'#98a1cc');
 r(x-2,y-13,5,4,wood);r(x-1,y-12,3,2,ice3);
 r(x-4,y-10,9,11,wood);r(x-3,y-8,7,6,paint.y);r(x-2,y-7,5,5,paint.w);
 r(x,y-8,1,6,'#ba5c33');r(x-5,y-10,11,2,wood);r(x-4,y-11,9,2,ice);
 glow(x,y-5,15,'#ffb53999')
}
function snowyCorners(){
 if(narrow){
  // Leave the centre of the lower snowfield clear for tips and the basket.
  for(const side of [-1,1]){
   const edge=side<0?0:W,at=d=>edge-side*d;
   for(const [d,h,y] of [[-29,76,265],[0,54,270],[10,41,286],[-8,66,312],[23,35,326]]){
    const x=at(d);
    pine(x,y,h);snowdrift(x,y+1,8);
    for(let i=1;i<=3;i++)light(x+side*(i%2?i:-i),y-round(h*(.85-.18*i)),[paint.r,paint.g,'#60e2ce'][i-1])
   }
   snowdrift(at(21),259,7);snowdrift(at(47),252,9);
   sprite('...h..e../.e.h.e.e./..hehhe../eherrheee/..hgyh...',paint,at(21)-4,253)
  }
  lantern(15,247);lantern(W-11,246);
  for(let i=0;i<8;i++){
   const x=59+i*5,y=234+round(5*sin(i*.6))+i%2*3;
   r(x,y,3,2,'#9dafe284');r(x,y+2,3,1,'#f9fcff')
  }
  return
 }
 for(const s of [-1,1]){
  const edge=s<0?0:W,side=-s;
  for(const [d,h,y] of [[-42,96,262],[-20,67,247],[1,76,287],[20,51,294],[-27,70,318],[45,44,328],[71,30,332]]){
   const x=edge+side*d;
   oval(x+1,y+1,round(h*.23),3,'#8c9cd1');
   r(x-2,y-1,5,4,wood);pine(x,y,h);
   snowdrift(x-side*5,y+1,7);
   for(let i=1;i<6;i++){
    let ax=x+side*(i%2?1:-1)*round(h*i*.019),ay=y-h+round(h*(.23+.13*i));
    light(ax,ay,[paint.r,paint.g,'#61e3c7'][i%3])
   }
  }
  for(const [d,y] of [[35,270],[118,256],[166,296],[217,313],[-12,267],[93,312]]){
   const x=edge+side*d;
   snowdrift(x,y,9);star(x+4,y-4,ice,1);
   sprite('...h..e../.e.h.e.e./..hehhe../eherrheee/..hgyh...',paint,x-4,y-6)
  }
  for(let i=0;i<23;i++){
   const x=edge+side*(81+round(7*sin(i*.5))+i*3),y=252+i*3+(i%2?2:-1);
   r(x,y,3,2,'#9dafe284');r(x,y+2,3,1,'#f9fcff')
  }
 }
 lantern(post.x-23,254);lantern(sled.x+28,245);
 snowdrift(post.x-10,249,7);snowdrift(post.x+10,250,6);
 snowdrift(sled.x-35,252,6);snowdrift(sled.x+19,251,8)
}
let padX=0;
const padY=46;
function scenery(layout){
 padX=narrow?70:48;
 const span=W+padX*2;
 setup(bg,span,H+padY*2);ctx.translate(padX,padY);seed=991;flakes=[];sparks=[];lights=[];smokes=[];bulbs=[];
 let sky=ctx.createLinearGradient(0,0,0,165);
 let colors=opts.hue==='冬夜蓝'?['#151639','#23245a','#434292','#9756a1','#fa8386','#ffb68b']:['#201538','#44225f','#793f90','#cd618e','#fe9e7f','#ffce90'];
 colors.forEach((c,i)=>sky.addColorStop([0,.26,.52,.72,.91,1][i],c));r(-padX,-padY,span,H+2*padY,sky);
 for(let i=0;i<90;i++){let x=rr(-padX,W+padX),y=rr(58,145);r(x,y,rr(3,28),rr(1,2),'#ffb9c111')}
 for(let i=0;i<span*.5;i++){let x=rr(-padX,W+padX),y=rr(-padY,130);pt(x,y,pick(['#ffe9c7','#9684da','#6d77cb','#fac2a7']));if(i%7===0)sparks.push([x,y,rnd()*8])}
 let mx=round(W*(narrow?.86:.797)),my=narrow?66:short?72:Math.min(80,Math.max(71,round(51+W*.047))),mr=narrow?9:13;
 glow(mx,my,mr*3,'#ffb8624f');for(let j=-mr;j<=mr;j++)for(let i=-mr;i<=mr;i++)if(i*i+j*j<=mr*mr&&(i-6)**2+(j+5)**2>(mr-1)**2)pt(mx+i,my+j,i*i+j*j>(mr-2)**2?'#ffc275':'#fff2bc');
 star(mx+4,my-2,'#ffdc86',2);star(mx+mr+6,my+5,ice,1);
 for(let j=0;j<3;j++){let a=rr(0,27);for(let x=-padX;x<W+padX;x++){let u=x+a,y=round(103+j*15+Math.abs((u%81)-41)*.55+sin(u*.06+j*12)*8+sin(u*.23)*1.8+rnd()*2);r(x,y,1,188-y,['#6c589e','#45467f','#353768'][j]);if(j===0)r(x,y,1,round(3+sin(u/9)*2+rnd()*4),'#b992c4')}}
 for(let x=-padX-9;x<W+padX;x+=rr(4,9))pine(x,159+rr(-4,9),rr(19,48),-1);
 r(-padX,160,span,120,'#8d92cf');
 let h1=narrow?M-68:M*.36,h2=narrow?M+68:W-M*.34;
 for(let x=-padX-15;x<W+padX+10;x+=32)cottage(x,rr(152,167),rr(22,30),rr(12,18),2);
 for(let x=-padX-11;x<W+padX+22;x+=rr(10,21))pine(x,rr(164,179),rr(27,65),1);
 r(-padX,173,span,110,'#a0ace5');
 for(let s of [-1,1]){
 let X=round(s<0?h1:h2);cottage(X,181,54,29,s===1?1:0);
 pine(X+s*36,188,rr(72,91));pine(X-s*39,182,rr(48,66));
 if(W>340){cottage(X+s*59,184,46,26,s===1?0:1);pine(X+s*76,189,67)}
 }
 let snow=ctx.createLinearGradient(0,175,0,H);snow.addColorStop(0,'#a4aae4');snow.addColorStop(.4,'#c5d6fa');snow.addColorStop(1,'#e3f6ff');r(-padX,184,span,H-184+padY,snow);
 for(let x=-padX;x<W+padX;x+=24)oval(x,185+rr(-1,2),rr(15,31),4,'#a5afe7');
 for(let i=0;i<195;i++){let x=rr(-padX,W+padX),y=rr(188,H+padY);r(x,y,rr(2,13),1,pick(['#f6ffffa8','#a5b6ec70','#eef5ff90']))}
 for(let s of [-1,1]){
 let X=round(s<0?h1:h2);glow(X,184,21,'#ffbe6f7d');
 for(let j=0;j<14;j++)r(X-s*(j*2+sin(j*.6)*6)+j%2*4,185+4*j,3,2,'#8998d588');
 const bays=Math.ceil((M+padX-Math.min(M*.78,101))/14)+1;
 let a=round(M+s*Math.min(M*.78,101));fence(s===1?a:a-14*bays,179,bays);lamp(a,205);
 if(M>185){
  const x=s===1?W-3:1;
  oval(x,219,19,3,'#9baedf');r(x-2,216,5,5,wood);pine(x,218,87);
  snowdrift(x-s*8,220,8)
 }
 }
 // Keep the town without the overhead lights for the midnight camera move.
 skyline.width=W;skyline.height=H;skyline.getContext('2d').drawImage(bg,-padX,-padY);
 for(const s of [-1,1]){
  const edge=s>0?W:0,end=M+s*(narrow?8:short?29:40),top=narrow?4:-4,base=narrow?41:short?47:46,k=narrow?1:2;
  string(edge+s*(padX+9),base-26,edge,base,3,narrow?9:5,k);
  string(edge,base,end,top,narrow?20:25,Math.max(7,round(narrow?M/9:M*.068)),k);
  string(end,top,M+s*2,-padY-12,3,6,k)
 }
 const ground=ctx.getImageData(0,0,span,bg.height).data;
 bulbs=bulbs.filter(({x,y})=>x>=-padX&&y>=-padY&&x<W+padX&&y<H+padY&&ground[4*(x+padX+(y+padY)*span)]===142&&ground[4*(x+padX+(y+padY)*span)+1]===72);
 oval(M,204,round(72*S),7,'#8b99d4');oval(M,203,round(53*S),5,'#635f99');
 for(let i=0;i<115;i++)flakes.push({x:rnd()*W,y:rnd()*(H+8),p:rnd()*8,s:3+rnd()*10,d:i%9===0?2:1});
 setup(front,span,H+padY*2);ctx.translate(padX,padY);
 let u=Math.min(round(M*.65),85);
 const sx=M>117?M-u:19;
 placeProps(sx,layout);prepareWalkers(sx);
 for(const s of [-1,1])oval(M+s*(narrow?21:33),210,20,2,'#8d98d0');
 snowyCorners();

}
function paintFir(){
 setup(fir);seed=731;motes=[];lights=[];
 const A=round(72*S),E=B-10;
 r(M-10,E-18,21,30,'#231735');r(M-7,E-13,15,24,'#703747');r(M-4,E-1,3,10,'#ac5942');r(M+4,E-1,2,10,'#51233f');
 let dark='#101e39',shadow='#10334a',deep='#115052',mid='#11665c',bright='#228575',hi='#46ad86';
 for(let u=0;u<E-Y-6;u++){let a=round(A*u/(E-Y)*.84);r(M-a,Y+u,a*2+1,1,dark)}
 for(let i=6;i>=0;i--){
 let w=round(A*[.235,.36,.50,.63,.76,.89,1][i]),y=round(Y+(E-Y)*[.22,.355,.49,.62,.755,.88,1][i]),ht=round((E-Y)*(i?.32:.22)),rows=[];
 for(let dx=-w;dx<=w;dx++){
 let f=Math.abs(dx)/w,fall=round((1-f)*ht*(.78+.22*(1-f)));
 let j=round(2.1*sin(dx*.36+i)+.7*cos(dx*.74)+sin(dx*1.7+i)*.5+rnd()*1.5),lo=y-4+j-round(f**2*7),top=Math.min(lo-1,y-fall-round(f*12)+rr(-1,1));
 rows.push([dx,lo,top]);
 r(M+dx,top,1,Math.max(2,lo-top+1),dark)
 }
 for(let [dx,lo,top] of rows){
 let f=Math.abs(dx)/w,xx=M+dx;
 if(lo-top<4)continue;
 r(xx,top+1,1,lo-top-2,shadow);
 r(xx,top+1,1,lo-top-rr(3,5),deep);
 let p=round(2*sin(dx*.47)+1.4*sin(dx*1.88+i)+rnd()*2);
 r(xx,top+1,1,Math.max(0,lo-top-8+p),cos(dx*.46+i)>.42?bright:'#197669');
 if(dx<0&&dx%2===0)pt(xx,lo-6,'#155b57',2);
 }
 for(let k=0;k<w*.94;k++){
 let dx=rr(-w+2,w-2),q=rows[dx+w],yy=rr(q[2]+2,q[1]-5);
 if(q[1]-q[2]<8)continue;
 let col=pick([deep,mid,bright,hi]);line(M+dx,yy,M+dx+Math.sign(dx)*rr(1,3),yy+rr(1,4),col,rr(1,2))
 }
 for(let a=-w+2;a<=w-2;){
 let len=Math.min(rr(9,18),w-a-1),thick=rr(3,5),offset=rr(3,7),slope=rr(-2,2);
 if(i===0||Math.abs(a)>w*.42||rnd()>.34)
 for(let q=0;q<len;q++){let dx=a+q,xx=M+dx,u=rows[w+dx],f=Math.abs(dx)/w;
 let rise=sin(q/len*PI),yy=y-11-offset-round(f*f*6+rise*2+q/len*slope)+rr(0,1);
 let l=round(thick*rise)+rr(0,1);if(l<1)continue;
 r(xx,yy,1,l+3,shadow);r(xx,yy,1,l+1,ice3);r(xx,yy-1,1,l,'#acc9ed');
 if(q<len*.84)r(xx,yy-1,1,rr(1,2),ice)
 }
 a+=len+rr(0,2)
 }
 for(let dx=-w+1;dx<w;dx+=rr(3,6)){
 let u=rows[w+dx];if(u[1]-u[2]<4)continue;
 let x=M+dx,yy=u[1]-rr(1,4);
 r(x,yy,2,rr(1,4),shadow);pt(x,yy,mid);
 }
 for(let j=0;j<9+i*2;j++){
 let dx=rr(-w,w),u=rows[dx+w],yy=rr(u[2],u[1]);if(u[1]-u[2]>8)pt(M+dx,yy,pick([hi,bright,ice2,mid]))}
 for(let j=-w*.78;j<w*.8;j+=8){lights.push([M+round(j),round(y-14-8*(j/w)**2+sin(i+j*.08)*2),pick(['#ffbe4c','#ff5071','#fff4a6','#63ffdd'])])}
 }
 for(let a=-5;a<=5;a++){r(M+a,Y+Math.abs(a)*2,1,6,'#c7e5ff');r(M+a,Y+Math.abs(a)*2-1,1,3,ice)}
 const buf=ctx.getImageData(0,0,W,H).data;for(let y=Y;y<=B;y+=3)for(let x=M-A;x<M+A;x+=3){if(buf[(y*W+x)*4+3]>100)motes.push([x,y,rnd(),rnd(),rnd()])}
}
let placement=null,tapIcon=null,sel=basic[0],own=null,ghost=null,draft=null,arrival=0,prevFocus=null,ready=false;
const compose=$('#compose'),reader=$('#reader'),nameField=$('#readerName'),regionField=$('#readerRegion'),zoomNote=$('#inspectBranch'),pickMine=$('#pickMine'),quota=$('#quota');
const dayMs=86400000,zoneShift=28800000;
function bjDay(ms=postTime()){return new Date(ms+zoneShift).toISOString().slice(0,10)}
function bjStamp(ms){const s=new Date(ms+zoneShift).toISOString();return s.slice(5,7)+' 月 '+s.slice(8,10)+' 日 '+s.slice(11,16)+' 北京时间'}
const countdown=$('.countdown'),countdownTitle=$('.countdownTitle'),clockFace=$('#sn-countdown').getContext('2d');
// Each row is a five-pixel mask, except for the colon and the day unit.
const clockGlyphs={
 0:[14,17,19,21,25,17,17,14],1:[4,12,4,4,4,4,4,14],
 2:[14,17,1,2,4,8,16,31],3:[30,1,1,14,1,1,17,14],
 4:[2,6,10,18,18,31,2,2],5:[31,16,16,30,1,1,17,14],
 6:[6,8,16,30,17,17,17,14],7:[31,1,2,4,4,8,8,8],
 8:[14,17,17,14,17,17,17,14],9:[14,17,17,17,15,1,2,12],
 ':':[0,3,3,0,0,3,3,0],天:[254,16,16,511,16,40,68,387]
};
function drawClock(value){
 const width=c=>c==='天'?9:c===':'?2:c===' '?3:5;
 let x=Math.round((clockFace.canvas.width+1-Array.from(value).reduce((n,c)=>n+width(c)+1,0))/2);
 clockFace.clearRect(0,0,clockFace.canvas.width,clockFace.canvas.height);
 for(const c of value){
  const w=width(c);
  if(c!==' '){
   clockFace.fillStyle=c==='天'||c===':'?'#ffbf65':'#fff2ba';
   clockGlyphs[c].forEach((row,y)=>{
    for(let i=0;i<w;i++)if(row&(1<<i))clockFace.fillRect(x+w-i-1,y,1,1)
   })
  }
  x+=w+1
 }
}
let clockSecond=-1;
function updateCountdown(){
 const now=Math.floor(postTime()/1000)*1000;
 if(now===clockSecond)return;
 clockSecond=now;
 const year=new Date(now+zoneShift).getUTCFullYear();
 if(now<Date.UTC(year,0,2)-zoneShift){
  if(countdownTitle.textContent!=='新年快乐'){
   countdownTitle.textContent='新年快乐';
   countdown.setAttribute('aria-label',year+' 年，新年快乐');
   drawClock(String(year))
  }
  return
 }
 const left=(Date.UTC(year+1,0,1)-zoneShift-now)/1000;
 const days=Math.floor(left/86400),hours=Math.floor(left/3600)%24,minutes=Math.floor(left/60)%60,seconds=left%60;
 const time=[hours,minutes,seconds].map(n=>String(n).padStart(2,'0')).join(':');
 if(countdownTitle.textContent!=='跨年倒计时')countdownTitle.textContent='跨年倒计时';
 countdown.setAttribute('aria-label',`距离北京时间 ${year+1} 年 1 月 1 日零点还有 ${days} 天 ${hours} 小时 ${minutes} 分 ${seconds} 秒`);
 drawClock(days+'天 '+time)
}
updateCountdown();
let today=bjDay(),selectedDay=today,records={},viewing=null,seenAt=0;
const began=performance.now();
function selectDay(d){selectedDay=d;const r=records[d];own=r&&!r.deleted?r:null;domDirty=dirty=true}
const otherPins=new Map();
let privatePins={},sharedPins={},saving=false,draftSource=null;
function syncOwn(){
 records={...privatePins,...sharedPins};
 if(lastRemoved&&!records[lastRemoved.day]?.deleted)lastRemoved=null;
 selectDay(records[selectedDay]&&!records[selectedDay].deleted?selectedDay:today);
 chip();refreshFootprints()
}
function syncPin(p){
 if(!p.deleted)p={...p,size:storedPinSize(p)};
 if(p.mine){
  const previous=sharedPins[p.day];
  if(previous&&previous.rev>p.rev)return;
  sharedPins[p.day]=p;
  syncOwn();
  if(!saving&&!ptr)status()
 }else{
  if(p.deleted)otherPins.delete(p.id);else otherPins.set(p.id,p);
  if(viewing&&!viewing.mine&&viewing.id===p.id){
   if(p.deleted)closeDialog();else renderNote(p)
  }
 }
 domDirty=dirty=true
}
function ensureDay(){
 const day=bjDay();if(day===today)return;
 today=day;
 if(ptr)clearDrag();
 selectDay(today);ghost=null;
 if(draft&&records[draft.day])selectDay(draft.day);
 chip();refreshFootprints();
 if(!shade.hidden&&!reader.hidden)return;
 if(!shade.hidden&&draft&&!records[draft.day]){draft.day=today;$('#publishHint').textContent='已过北京时间零点，将使用今天的名额。'}
 status()
}
function used(){return !!records[today]}
function activePosts(){return Object.values(records).filter(r=>r&&!r.deleted)}
function chip(){quota.textContent='今日 '+(used()?1:0)+'/1';quota.setAttribute('aria-label',used()?'今日已挂一枚，次日北京时间零点更新':'今天可挂一枚表情')}
// A tap may synthesize a second click over a just-opened postcard.
let touchFromTree=false;
root.addEventListener('pointerdown',e=>{
 touchFromTree=e.pointerType==='touch'&&shade.hidden&&(e.target===tree||e.target===pin||layer.contains(e.target)||shelf.contains(e.target))
},true);
shade.addEventListener('click',e=>{
 if(touchFromTree&&e.detail){touchFromTree=false;e.preventDefault();e.stopImmediatePropagation()}
},true);
function activateModal(panel){
 sfx.ui(({commons:'board',plaza:'chat',footprints:'steps'})[panel.id]||'page');
 hideFortune();setHover(null);
 $('#closeList').click();
 tapIcon=null;
 prevFocus=document.activeElement;
 for(const el of shade.children)el.hidden=el!==panel;
 shade.hidden=false;
 for(const el of [tree,propKeys,pin,turntable,townNav,layer,shelf,$('.groupTools'),$('.brand')])el.inert=true
}
function readNote(note){
 if(note?.privateId)return officeUI.visit(note.privateId);
 if(!note||ptr||!shade.hidden)return;
 if(!tray.hidden){basket(false);return}
 activateModal(reader);renderNote(note);$('#readerClose').focus({preventScroll:true})
}
function renderNote(note){
 viewing=note;
 $('#readerIcon').textContent=note.i;
 const world=note.worldIndex!=null,gift=world||note.townIndex!=null;
 reader.classList.toggle('worldCard',world);
 reader.classList.toggle('giftCard',gift);
 nameField.textContent=note.name||(gift?'匿名':'独行的旅人');
 $('#giftBack').hidden=$('#giftNext').hidden=!gift;
 $('#giftInfo').hidden=!gift||world;
 $('#worldInfo').hidden=!world;
 $('#readerTime').hidden=gift;
 const info=regionInfo(note.cc);
 $('#regionLine').hidden=!info;
 regionField.textContent=info?.name||'';$('#readerFlag').textContent=info?.icon||'';
 $('#readerText').textContent=note.text;$('#readerText').scrollTop=0;
 if(world){
  $('#regionLine').hidden=false;regionField.textContent=note.language;$('#readerFlag').textContent='';
  const original=node('span','originalWishes',note.text);
  original.lang=note.lang;original.dir='auto';
  $('#readerText').replaceChildren(original);
  if(note.translation)$('#readerText').append(node('span','translatedWishes',note.translation));
 }
 if(!gift){
  $('#readerTime').textContent=bjStamp(note.at);$('#readerTime').dateTime=new Date(note.at).toISOString();
 }
 $('#readerKind').textContent=world?('新年寄语 '+(note.worldIndex+1)+' / '+worldCards.length):gift?('小镇寄语 '+(note.townIndex+1)+' / '+townCards.length):note.mine?'我的祝福':'小镇祝福';
 zoomNote.hidden=!(note.count>1&&cam.z<256);
 pickMine.hidden=!note.mine;
 $('#likeStatus').textContent='';updateReaderLike();
}
for(const [id,step] of [['#giftNext',1],['#giftBack',-1]]){
 $(id).onclick=()=>{
   if(viewing?.worldIndex!=null)return renderNote(worldCards[(viewing.worldIndex+step+worldCards.length)%worldCards.length]);
   if(viewing?.townIndex==null)return;
   renderNote(townCards[(viewing.townIndex+step+townCards.length)%townCards.length]);
 }
}
$('#readerClose').onclick=$('#returnTree').onclick=()=>closeDialog();
zoomNote.onclick=()=>{const h=viewing;closeDialog();if(h)zoomTo(cam.z*4,h.x,h.y,true)};
pickMine.onclick=()=>{let r=viewing;closeDialog();if(r?.mine){selectDay(r.day);status();letter(own)}};

let cam={x:0,y:0,z:1},hitMarks=[],domDirty=true,dirty=true,ptr=null;
let typed=false;
const iw=1480,ih=1460,source=document.createElement('canvas'),sceneCache=document.createElement('canvas');
let cacheKey='',treePixels=null,sourceBytes=null;
let savedLights,savedMotes,branchMask;
function spruce(){
 if(!branchMask){
   const dims=[W,H,M,Y,B,S];[W,H,M,Y,B,S]=[160,170,80,5,161,1];paintFir();
   setup(source,160,170);ctx.drawImage(fir,0,0);savedLights=lights;savedMotes=motes;
   const pixels=ctx.getImageData(6,5,148,146).data;branchMask=new Uint8Array(148*146);
   for(let k=0;k<branchMask.length;k++){
     if(pixels[4*k+3]&&!(Math.floor(k/148)>141&&Math.abs(k%148-74)<11)){branchMask[k]=1}
   }
   [W,H,M,Y,B,S]=dims;
   sourceBytes=source.getContext('2d').getImageData(0,0,160,170).data;
 }
 const scaleY=(B-10-Y)/146;
 setup(fir);ctx.drawImage(source,M-80*S,Y-5*scaleY,160*S,170*scaleY);
 treePixels=ctx.getImageData(0,0,W,H).data;cacheKey='';
 lights=savedLights.map(([x,y,c])=>[M+(x-80)*S,Y+(y-5)*scaleY,c]);
 motes=savedMotes.map(([x,y,...v])=>[M+(x-80)*S,Y+(y-5)*scaleY,...v]);
}
function gridToXY(u,v){return [M+(u-iw/2)*S/10,Y+v/ih*(B-10-Y)]}
function pos(x,y){return [(x-M)*10/S+iw/2,(y-Y)*ih/(B-10-Y)]}
function screen(x,y){return [M+(x-cam.x)*cam.z,H/2+(y-cam.y)*cam.z]}
function world(x,y){return [cam.x+(x-M)/cam.z,cam.y+(y-H/2)/cam.z]}
function here(e){const b=land.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
function xy(p){return gridToXY(p.u+.5,p.v+.5)}
const scaleMin=Number(sizeInput.min)/100,scaleMax=Number(sizeInput.max)/100,scaleStep=Number(sizeInput.step)/100;
function sized(value){
 const v=Number(value);
 return clamp(round((Number.isFinite(v)?v:1)/scaleStep)*Number(sizeInput.step)/100,scaleMin,scaleMax)
}
// Only old clients allowed more than 100%. Fit their 200% maximum to 80%.
// Keep the adjustment limited to the five existing full-size red hearts.
function storedPinSize(p){
 if([9,11,12,13,16].includes(p.id)&&p.i==='❤️'&&p.size===1)return 1.1;
 return storedSize(p.size)
}
function storedSize(value){
 return sized(value>1?Math.min(value,2)*.4:value)
}
function visualScale(size){return size===1.1?.88:.15+(clamp(size,.05,1)-.05)*.65/.95}
function basePx(size=1){return unit*visualScale(size)}
function iconPx(size=1,reference=1){return basePx(size)*cam.z/reference}
function inFrame(x,y,px){
 const margin=Math.max(3,px*.62)*H/town.clientHeight;
 return x>=-margin&&x<=W+margin&&y>=-margin&&y<=H+margin
}
function pinCenter(p){
 const [x,y]=xy(p),n=basePx(p.size)/(p.reference||1);
 return [x+(p.ox||0)*n*W/town.clientWidth,y+(p.oy||0)*n*H/town.clientHeight]
}
function pinPosition(p){return screen(...pinCenter(p))}
function getProjected(){
 const key=[W,H,cam.x,cam.y,cam.z].join('/');
 if(cacheKey===key)return;
 cacheKey=key;
 const zoom=cam.z;
 if(zoom===1&&cam.x===M&&cam.y===H/2){
   treePixels=fir.getContext('2d').getImageData(0,0,W,H).data;
   return
 }
 sceneCache.width=W;sceneCache.height=H;
 const c=sceneCache.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingEnabled=false;
 const [dx,dy]=screen(0,0),sy=(B-10-Y)/146;
 const [sx,ty]=screen(M-80*S,Y-5*sy);
 c.drawImage(source,sx,ty,160*S*zoom,170*sy*zoom);
 const raster=c.getImageData(0,0,W,H),a=raster.data;
 treePixels=a;
 if(zoom>6){
   const amount=clamp((zoom-6)/18,0,1);
   const px=1/(zoom*S),py=1/(zoom*sy);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     let i=(y*W+x)*4;if(!a[i+3])continue;
     let wx=(x+.5-sx)*px,wy=(y+.5-ty)*py;
     let j=Math.floor(wx),k=Math.floor(wy),xf=wx-j-.5,yf=wy-k-.5;
     let near=(k*160+j)*4,side=near+(xf<0?-4:4),vert=near+(yf<0?-640:640);
     const shade=(u,v)=>{let n=(Math.imul(u,1597334677)^Math.imul(v,3812015801));n=Math.imul(n^(n>>>16),2246822507);return (n>>>24)/255-.5};
     const grain=shade(Math.floor(wx*5),Math.floor(wy*5))*6+shade(Math.floor(wx*25),Math.floor(wy*25))*3;
     for(let ch=0;ch<3;ch++){
       const color=a[i+ch],h=a[i+1]>135?14:10;
       let blend=0;
       if(sourceBytes[side+3])blend+=clamp(sourceBytes[side+ch]-color,-h,h)*Math.floor(Math.abs(xf)*9)/9;
       if(sourceBytes[vert+3])blend+=clamp(sourceBytes[vert+ch]-color,-h,h)*Math.floor(Math.abs(yf)*9)/9;
       a[i+ch]=color+amount*(blend+grain)
     }
   }
   c.putImageData(raster,0,0)
 }
  // Keep just the fir here. Moving lights and people are composited at display time.
}
const glyphCache=new Map();
function emojiRaster(s,size){
 const resolution=clamp(window.devicePixelRatio||1,1,3);
 // Bound the raster, never the display size. Large zooms reuse the same alpha mask.
 const pixelsPerEm=clamp(round(size*resolution),20,192),dpr=pixelsPerEm/size,key=s+'/'+pixelsPerEm;
 const cached=glyphCache.get(key);
 if(cached)return {...cached,size,dpr};
 const el=document.createElement('canvas'),d=pixelsPerEm*2;
 el.width=el.height=d;
 const c=el.getContext('2d',{willReadFrequently:true});
 c.font=round(size*dpr)+'px '+(!flagsOK?'"Winter Flags",':'')+'"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Android Emoji",emoji,sans-serif';
 const m=c.measureText(s);
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='alphabetic';
 c.fillText(s,d/2,round(d/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2));
 const pixels=c.getImageData(0,0,d,d).data,points=[];
 for(let y=0;y<d;y++)for(let x=0;x<d;x++)if(pixels[(y*d+x)*4+3]>0)points.push([x+.5-d/2,y+.5-d/2]);
 points.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
 const value={el,points,d,dpr,size,key};
 if(glyphCache.size>12)glyphCache.delete(glyphCache.keys().next().value);
 glyphCache.set(key,value);return value
}
function showGlyph(node,s,sz){
 const g=emojiRaster(s,sz),el=node.firstElementChild;
 if(el.dataset.key!==g.key){
   el.dataset.key=g.key;el.width=el.height=g.d;
   el.getContext('2d').drawImage(g.el,0,0)
 }
 if(node.displayPx!==sz){
   node.displayPx=sz;
   el.style.width=el.style.height=2*sz+'px';
   el.style.filter=sz>220?'none':'';
   node.style.setProperty('--halo',(sz+9)+'px');
   node.style.width=node.style.height=(sz+6)+'px'
 }
 return g
}
function drawPin(p){
 if(!p){pin.hidden=true;return}
 const [x,y]=pinPosition(p),px=iconPx(p.size,p.reference);
 pin.hidden=!inFrame(x,y,px);
 if(pin.hidden)return;
 pin.style.left=x/W*100+'%';pin.style.top=y/H*100+'%';
 showGlyph(pin,p.i,px)
}
if(!flagsOK)document.fonts.load('32px "Winter Flags"','🇨🇳').then(()=>{glyphCache.clear();pin.firstElementChild.dataset.key='';floatEl.firstElementChild.dataset.key='';domDirty=dirty=true}).catch(()=>{});
function limitView(){
 const z=cam.z;
 if(z===1){cam.x=clamp(cam.x,M-padX,M+padX);cam.y=clamp(cam.y,H/2-padY,H/2+padY)}
 else{
   cam.x=clamp(cam.x,Math.max(M-74*S,M/z-padX),Math.min(M+74*S,W-M/z+padX));
   cam.y=clamp(cam.y,Math.max(Y,H*.5/z-padY),Math.min(B-10,H-H*.5/z+padY));
 }
 const closer=z>1;
 town.classList.toggle('closer',closer);$('.lightveil').hidden=!closer;
 $('.mapWrap').hidden=!closer;
 if(closer){
   const mini=$('#insetTree').getContext('2d');mini.imageSmoothingEnabled=false;mini.clearRect(0,0,80,84);mini.drawImage(source,0,0,80,84);
   const [cx,cy]=pos(cam.x,cam.y),a=Math.round(3+cx/20),b=Math.round(2.5+cy/20),ww=Math.min(76,Math.max(6,Math.round(W/(2*S*z)))),hh=Math.min(80,Math.max(6,Math.round(H*73/(B-10-Y)/z)));
   mini.fillStyle='#ffc75c35';mini.fillRect(a-ww/2,b-hh/2,ww,hh);mini.lineWidth=2;mini.strokeStyle='#ffdb63';mini.strokeRect(round(a-ww/2),round(b-hh/2),ww,hh);mini.fillStyle='#fffdd0';mini.fillRect(a-1,b-1,3,3);
 }
 $('#sn-reset span').textContent=(z<10?Number(z.toFixed(1)):Math.round(z))+'×';
 $('#sn-minus').disabled=z<=1;$('#sn-plus').disabled=z>=256;domDirty=dirty=true;
}
function zoomTo(z,sx=M,sy=H*.46,atCenter=false){
 if(ptr||!shade.hidden)return;
 const [x,y]=world(sx,sy);cam.z=clamp(z,1,256);
 cam.x=x-(atCenter?0:sx-M)/cam.z;cam.y=y-(atCenter?-H*.05:sy-H/2)/cam.z;
 if(cam.z<1.015)cam={x:M,y:H/2,z:1};
 limitView();status()
}
function changeZoom(f){const center=cam.z===1;zoomTo(cam.z*f,M,center?(Y+B)*.5:H*.5,center)}
function measureOrnaments(){
 unit=clamp(round(town.clientHeight*.046/4)*4,24,32);
 domDirty=dirty=true
}
$('#sn-plus').onclick=()=>changeZoom(2);
$('#sn-minus').onclick=()=>changeZoom(.5);
reset.onclick=()=>zoomTo(1);
function locateOwn(){
 if(!own)return;
 const [x,y]=pinCenter(own),z=clamp(4*unit*(own.reference||1)/basePx(own.size),1,256);
 cam={x,y:y+H*.055/z,z};limitView();status();drawPin(own);
 if(!prefers.matches){
  pin.animate?.([{outline:'3px solid #fff5ad',outlineOffset:'1px'},{outline:'3px solid transparent',outlineOffset:'14px'}],{duration:650,iterations:2})
 }
}
my.onclick=locateOwn;
let reserved=[];
function layoutPosts(){
 const current=draft||own;
 // Never move a saved ornament in response to another person's placement.
 reserved=activePosts().filter(r=>r.day!==current?.day).map(r=>{
  const [x,y]=pinPosition(r);return {r,x,y}
 })
}
let officePins=[],officeTarget=0,officeUI;
const townCards=[
 {
  "townIndex": 0,
  "i": "🌈",
  "cc": "CN-46",
  "name": "",
  "text": "希望明年的今天，你能想起一件当初觉得很难、如今已经做得很顺手的事。\n来自小镇"
 },
 {
  "townIndex": 1,
  "i": "🍦",
  "cc": "CN-63",
  "name": "西瓜籽",
  "text": "希望你今年能把喜欢的事做久一点。慢一点，断几天，再捡起来都行。\n来自小镇"
 },
 {
  "townIndex": 2,
  "i": "🐶",
  "cc": "CN-22",
  "name": "",
  "text": "祝你家里常有笑声，冰箱里有想吃的东西，门口有一双穿惯了的软拖鞋。\n来自小镇"
 },
 {
  "townIndex": 3,
  "i": "🍵",
  "cc": "CN-41",
  "name": "",
  "text": "希望你今年还能像小时候那样，为一件小事兴奋得提前一晚就把背包装好。\n来自小镇"
 },
 {
  "townIndex": 4,
  "i": "🐱",
  "cc": "CN-34",
  "name": "知秋",
  "text": "如果最近忙得连歌都没听完一首，愿今晚有人替你洗碗，你把整张专辑听完。\n来自小镇"
 },
 {
  "townIndex": 5,
  "i": "💕",
  "cc": "CN-64",
  "name": "",
  "text": "祝你早高峰赶上那班车，还有个靠窗的空位。放下肩上的包，安安心心坐到站。\n来自小镇"
 },
 {
  "townIndex": 6,
  "i": "💙",
  "cc": "CN-81",
  "name": "慢半拍",
  "text": "愿你鼓起勇气说出“我需要帮忙”的时候，对面有人应一声“好，我来”。\n来自小镇"
 },
 {
  "townIndex": 7,
  "i": "🍪",
  "cc": "CN-61",
  "name": "玻璃球",
  "text": "愿你的书签在新的一年里慢慢往后挪。读到妙处，还有人愿意听你念一段。\n来自小镇"
 },
 {
  "townIndex": 8,
  "i": "🍡",
  "cc": "CN-31",
  "name": "杏仁酥",
  "text": "希望你惦记了好久的那顿饭，终于凑齐了人。菜还没上，大家已经笑成一桌。\n来自小镇"
 },
 {
  "townIndex": 9,
  "i": "🦉",
  "cc": "CN-15",
  "name": "",
  "text": "愿你的小店常有回头客，打烊时还有余力，给自己做一顿像样的晚饭。\n来自小镇"
 },
 {
  "townIndex": 10,
  "i": "🎈",
  "cc": "CN-51",
  "name": "阿弦",
  "text": "祝你约了许久的那场旅行顺利成行。路上偶尔走错一条街，也能逛到有趣的小店。\n来自小镇"
 },
 {
  "townIndex": 11,
  "i": "🍓",
  "cc": "CN-42",
  "name": "木禾",
  "text": "祝你种下的番茄结一串沉甸甸的果子，头一个熟透的，站在阳台上就吃掉。\n来自小镇"
 },
 {
  "townIndex": 12,
  "i": "✨",
  "cc": "CN-46",
  "name": "池塘边",
  "text": "希望你等到天晴再出发。到了山顶，云散开，能看清一路走来的小径。\n来自小镇"
 },
 {
  "townIndex": 13,
  "i": "🧸",
  "cc": "CN-63",
  "name": "河岸边",
  "text": "新的一年，希望总在照顾别人的你，也常常被问到一句：那你喜欢什么？\n来自小镇"
 },
 {
  "townIndex": 14,
  "i": "🍎",
  "cc": "CN-31",
  "name": "远帆",
  "text": "祝你买到一双特别合脚的鞋，陪你走许多路，去见许多想见的人。\n来自小镇"
 },
 {
  "townIndex": 15,
  "i": "🎹",
  "cc": "CN-32",
  "name": "星星邮票",
  "text": "祝你和喜欢的人有许多个普普通通的傍晚。一起去超市，商量明天早上吃什么。\n来自小镇"
 },
 {
  "townIndex": 16,
  "i": "💐",
  "cc": "CN-14",
  "name": "四月风",
  "text": "希望你的小朋友第一次学会系鞋带时，你就在旁边，也来得及为他鼓掌。\n来自小镇"
 },
 {
  "townIndex": 17,
  "i": "🦢",
  "cc": "CN-21",
  "name": "风铃草",
  "text": "愿你去医院复查时，听到一句让人放心的话。出来以后，踏踏实实去吃顿好的。\n来自小镇"
 },
 {
  "townIndex": 18,
  "i": "🌺",
  "cc": "CN-33",
  "name": "",
  "text": "希望你有一天路过蛋糕店，想吃就买一小块。那天什么节也不用过。\n来自小镇"
 },
 {
  "townIndex": 19,
  "i": "🌹",
  "cc": "CN-71",
  "name": "",
  "text": "愿你加了又删的那句话，能在一次轻松的散步里，自然而然地说出来。\n来自小镇"
 },
 {
  "townIndex": 20,
  "i": "🥐",
  "cc": "CN-50",
  "name": "栗子同学",
  "text": "祝你总能在口袋里摸到一颗忘了吃的糖。尤其是有点委屈的那天。\n来自小镇"
 },
 {
  "townIndex": 21,
  "i": "🌠",
  "cc": "CN-53",
  "name": "阿麦",
  "text": "希望你在一次寻常的买菜路上闻到花香，抬头一看，春天已经来了。\n来自小镇"
 },
 {
  "townIndex": 22,
  "i": "🧦",
  "cc": "CN-53",
  "name": "睡前读物",
  "text": "给认真准备考试的你：进考场时心里安稳，提笔时想起的，都是你练过许多遍的东西。\n来自小镇"
 },
 {
  "townIndex": 23,
  "i": "🎉",
  "cc": "CN-36",
  "name": "蓝格子",
  "text": "祝你这次拼图的最后一块，就在手边，不用趴在地上找。拼完记得好好欣赏一下。\n来自小镇"
 },
 {
  "townIndex": 24,
  "i": "🐨",
  "cc": "CN-50",
  "name": "小葱",
  "text": "希望你攒下的假期能用在自己想去的地方。那几天，工作群安安静静。\n来自小镇"
 }
];
// Editorial cards are local scenery. Keep them out of visitor records, mail and maps.
let cardLayoutKey='',cardPositions=[];
// Stable per-card randomness: resizing and room refreshes never reshuffle sizes.
const giftScales=townCards.map(({townIndex})=>{
 let n=Math.imul(townIndex+1,0x9e3779b1);
 n=Math.imul(n^(n>>>16),0x85ebca6b);
 return .57+.93*((n^(n>>>13))>>>0)/4294967296
});
// Town-authored translations; these never enter visitor records.
const worldCards=[
 ['BR','巴西','葡萄牙语','pt-BR','Feliz Ano Novo! Que a sua casa se encha de risadas.','新年快乐！愿你的家里充满欢笑。'],
 ['JP','日本','日语','ja','あけましておめでとうございます。笑顔の多い一年になりますように。','新年快乐！愿这一年常有笑容。'],
 ['FR','法国','法语','fr','Bonne année ! Que cette année vous réserve de belles surprises.','新年快乐！愿这一年给你带来美好的惊喜。'],
 ['IN','印度','印地语','hi','नया साल मुबारक हो! आपके सारे सपने पूरे हों।','新年快乐！愿你的梦想一一实现。'],
 ['DE','德国','德语','de','Frohes neues Jahr! Ich wünsche dir Zeit für die Menschen, die du liebst.','新年快乐！愿你有时间陪伴所爱的人。'],
 ['CN','中国','中文','zh-CN','新年快乐！愿你岁岁平安，想见的人都能相见。',''],
 ['US','美国','英语','en-US','Happy New Year! May you find a little joy in every ordinary day.','新年快乐！愿你在平凡的每一天里都能发现一点快乐。'],
 ['IT','意大利','意大利语','it','Buon anno! Ti auguro tante cene in buona compagnia.','新年快乐！愿你常有好友相伴，共进晚餐。'],
 ['KR','韩国','韩语','ko','새해 복 많이 받으세요! 올 한 해도 건강하고 행복하세요.','新年多福！愿你这一年也健康、幸福。'],
 ['ES','西班牙','西班牙语','es','¡Feliz Año Nuevo! Que nunca te falten motivos para celebrar.','新年快乐！愿你总有值得庆祝的事。'],
 ['EG','埃及','阿拉伯语','ar','كل عام وأنتم بخير! أتمنى لكم عامًا مليئًا بالسلام والأمل.','新年快乐！愿你拥有充满和平与希望的一年。'],
 ['RU','俄罗斯','俄语','ru','С Новым годом! Пусть в вашем доме всегда будет тепло и уютно.','新年快乐！愿你的家始终温暖而舒适。']
].map(([cc,name,language,lang,text,translation],worldIndex)=>({cc,name,language,lang,text,translation,worldIndex,i:flagText(cc)}));

let garland=[];
function fitGarland(clear,sx,sy){
 const n=worldCards.length;
 let score=-Infinity;garland=[];
 // Slide flags along the arc, leaving openings for visitors.
 for(let h=76;h<=132;h+=4)for(const drop of [16,22,10])for(const tilt of [0,7,-7]){
  if(h+drop>145)continue;
  const radius=Math.min(65,h*.51+3,(town.clientWidth/2-(narrow?62:18))/(S*sx));
  const spacing=2*radius*S*sx/(n-1);
  const samples=[];
  for(let i=0;i<=132;i++){
   const t=i/66-1;
   const [x,y]=gridToXY(740+10*t*radius,10*(h+drop*(1-t*t)+tilt*t));
   let room=Infinity;
   for(const [a,b,r] of clear)room=Math.min(room,Math.max(Math.abs(a-x*sx),Math.abs(b-y*sy))-r+3);
   samples.push({x,y,room,i})
  }
  for(let steps=12;steps>=3;steps--){
   const size=Math.min(30,spacing*steps/12*.74);
   const merit=size/Math.min(30,spacing*.74)*radius - Math.abs(h-107)*.32 - Math.abs(drop-16)*.4 - Math.abs(tilt)*.25;
   if(merit<=score)break;
   const free=samples.filter(q=>q.room>=size*.65);
   let next=Infinity;
   const last=[];
   for(let j=free.length-1;j>=0&&last.length<n;j--){
    if(free[j].i<=next){last.unshift(free[j].i);next=free[j].i-steps}
   }
   if(last.length<n)continue;
   let start=0;
   const row=[];
   for(let k=0;k<n;k++){
    const target=Math.min(last[k],k*12);
    let best;
    for(const q of free){
     if(q.i>last[k])break;
     if(q.i>=start&&(!best||Math.abs(q.i-target)<Math.abs(best.i-target)))best=q
    }
    row.push({x:best.x,y:best.y,size});
    start=best.i+steps;
   }
   score=merit;garland=row;
   break
  }
 }
 for(const p of garland)clear.push([p.x*sx,p.y*sy,p.size*.68+1])
}
function drawGarland(){
 for(const [i,p] of garland.entries()){
  const px=Math.min(48,p.size*cam.z);
  if(px<3)continue;
  ornament(worldCards[i].i,p.x,p.y,1,false,1,{...worldCards[i],giftPixels:px})
 }
}

function arrangeTownCards(){
 const width=town.clientWidth,height=town.clientHeight;
 const sx=width/W,sy=height/H;
 // Reserve the full touch targets, including the post office envelope badge.
 const occupied=[...officePins,...otherPins.values(),...activePosts()];
 if(draft)occupied.push(draft);
 const clear=occupied.map(p=>{
  const [x,y]=pinCenter(p);
  return [x*sx,y*sy,Math.max(16,basePx(p.size)/(p.reference||1)*.68)+4]
 });
 const key=JSON.stringify([width,height,W,H,S,Y,B,clear]);
 if(key===cardLayoutKey)return;
 cardLayoutKey=key;
 fitGarland(clear,sx,sy);
 // Reproducible jitter without disturbing the shared random state of the snow scene.
 let bits=0xa31706b1;
 function random(){bits=(Math.imul(bits,1664525)+1013904223)>>>0;return bits/4294967296}
 const candidates=[];
 for(let row=15;row<140;row+=2)for(let col=3;col<145;col+=2){
  const k=row*148+col;
  if(!branchMask[k]||!branchMask[k-1]||!branchMask[k+1]||!branchMask[k-148]||!branchMask[k+148])continue;
  const u=col*10+2+Math.floor(random()*6),v=row*10+2+Math.floor(random()*6);
  const [x,y]=xy({u,v});
  if(y/H < (narrow ? .285 : .17))continue;
  if(narrow && Math.min(x,W-x)*sx < 63)continue;
  if(clear.some(([a,b,r])=>Math.max(Math.abs(a-x*sx),Math.abs(b-y*sy)) < r+7))continue;
  candidates.push({u,v,x:x*sx,y:y*sy,gap:Infinity,weight:.9+random()*.1});
 }
 function reserve(x,y,r){
  for(const c of candidates)c.gap=Math.min(c.gap,Math.max(Math.abs(c.x-x),Math.abs(c.y-y))-r);
 }
 for(const [x,y,r] of clear)reserve(x,y,r);
 cardPositions=[];
 const ideal=Math.min(24,(B-10-Y)*sy*.061);
 // Farthest available square first. In a crowded tree leave real ornaments untouched.
 for(let i=0;i<townCards.length&&candidates.length;i++){
  const best=candidates.reduce((a,b)=>a.gap*a.weight>b.gap*b.weight?a:b);
  if(best.gap<3)break;
  cardPositions.push({u:best.u,v:best.v,scale:giftScales[i]});
  reserve(best.x,best.y,0);
 }
 // Scale to the nearest neighbour in screen pixels; zooming preserves clearance.
 for(const p of cardPositions){
  const [wx,wy]=xy(p),x=wx*sx,y=wy*sy;
  let px=ideal*p.scale;
  for(const [a,b,r] of clear)px=Math.min(px,(Math.max(Math.abs(a-x),Math.abs(b-y))-r)*1.45);
  for(const q of cardPositions)if(p!==q){
   const [a,b]=xy(q);
   // Split the available space in proportion to the two requested sizes.
   const room=Math.max(Math.abs(a*sx-x),Math.abs(b*sy-y))*1.53;
   const floor=Math.min(6,room/2);
   px=Math.min(px,floor+(room-2*floor)*p.scale/(p.scale+q.scale))
  }
  p.px=px
 }
}
function drawTownCards(){
 if(!treeReady||!branchMask||placement)return;
 arrangeTownCards();
 drawGarland();
 for(const [index,p] of cardPositions.entries()){
  const [x,y]=xy(p),giftPixels=Math.min(46*Math.sqrt(p.scale),p.px*cam.z);
  const card=townCards[index];
  ornament(card.i,x,y,1,false,1,{...card,giftPixels,u:p.u,v:p.v})
 }
}

function drawLetters(ms){
 drawTownCards();
 for(const p of officePins){
  if(placement?.editingId===p.id)continue;
  const [x,y]=pinPosition(p);
  if(!inFrame(x,y,iconPx(p.size,p.reference)))continue;
  const note={...p,x,y,privateId:p.id,count:1};
  hitMarks.push(note);ornament(p.i,...world(x,y),p.size,false,1,note,p.reference)
 }
 for(const r of otherPins.values()){
  const [x,y]=pinPosition(r);
  if(!inFrame(x,y,iconPx(r.size,r.reference)))continue;
  const note={...r,x,y,count:1,mine:false};
  hitMarks.push(note);ornament(r.i,...world(x,y),r.size,false,1,note,r.reference)
 }
 for(const {r,x,y} of reserved){
   if(!inFrame(x,y,iconPx(r.size,r.reference)))continue;
   const note={...r,x,y,mine:true,count:1};
   hitMarks.push(note);ornament(r.i,...world(x,y),r.size,true,1,note,r.reference)
 }
}
function drawWorld(){
 zoomCanvas.hidden=cam.z===1;hitMarks=[]
}
const prefers=matchMedia('(prefers-reduced-motion: reduce)'),edit=$('#sn-edit'),tip=$('#sn-tip');

let currentTab=0;
const townNav=$('.townNav'),commons=$('#commons'),boardBody=$('#boardBody'),mapBody=$('#mapBody'),ranking=$('.postRanks');
const plaza=$('#plaza'),chatFeed=$('.chatLog'),chatInput=$('#chatMessage'),postChat=$('#postChat');
function navArt(){
 const prev=ctx;
 if($('#travelerIcon')){
  setup($('#travelerIcon'),14,14);
  sprite('......WWW...../.....WaaaW..../....hhhhhh..../...heeeeeeh.../..hejjejeeeh../..hhhhhhhhhh../.haaaaaaaaaah./..owwwwwwwwo../..owowwwowwo../..opwwwwwwpo../...osssssso.../..brrrrrrrrb../.hhebRRRRbeeh./.hhh..bbb.hhh.',paint);
 }
 setup($('#boardSymbol'),16,16);
 r(3,4,2,12,paint.o);r(11,4,2,12,paint.o);r(0,2,16,11,paint.o);
 r(1,3,14,9,paint.d);r(2,4,12,7,paint.w);r(4,6,8,1,paint.d);r(4,8,5,1,paint.d);r(1,1,14,2,ice);r(6,3,3,2,paint.R);
 setup($('#chatSymbol'),16,16);r(1,2,13,11,paint.o);r(0,3,15,9,paint.o);
 r(3,11,3,4,paint.o);r(5,12,3,2,paint.o);r(1,4,13,7,paint.a);r(2,3,11,9,paint.W);r(4,11,2,2,paint.W);
 for(let i=0;i<3;i++)r(3+i*3.5,6,2,2,paint.h);
 $('#plazaIcon').getContext('2d').drawImage($('#chatSymbol'),0,0);
 setup($('#bootSymbol'),16,16);
 sprite('..........oooo../.........orrpro./.........orrRRo./.........orRRo../.........oRRo.../..oooo....oo..../.oprro...ooo..../.orrrro..oRRo.../.oRRro....oo..../..oRRo........../...oo.........../..oooo........../..oRRo........../...oo...........',paint,0,1);
 // Winter treeline on the journal cover.
 setup($('#footSky'),232,39);
 for(const [x,y] of [[12,9],[32,15],[51,6],[73,18],[158,12],[176,7],[189,20],[223,11]])star(x,y,paint.g,2);
 for(let i=0;i<48;i++)pt(i*17%232,(i*13+3)%31,i%2?'#bea2dd':paint.W);
 for(let j=0;j<2;j++){
  for(let i=0;i<20;i++){
   const x=i*13-6*j,top=11+((i*5+j*8)%12)+round(12*sin(i*.17))+j*4;
   for(let y=top;y<39;y++){const half=round((y-top)*.34);r(x-half,y,half*2+1,1,j?'#29335c':'#616098')}
  }
 }
 for(let x=0;x<232;x+=3)r(x,round(33+3*sin(x*.062)+sin(x*.21)),3,11,'#fff1d0');
 drawMailRoute();
 ctx=prev
}
function drawMailRoute(){
 setup($('#mapSky'),230,46);
 for(let i=0;i<65;i++){
  const x=i*71%230,y=(i*i*13+5*i)%40;
  if(x<49||x>181||y<6)pt(x,y,i%2?'#eebbc1':'#fff8d5')
 }
 for(const [x,y] of [[8,10],[31,5],[61,8],[163,8],[200,5],[222,16]])star(x,y,paint.g,1);
 for(let x=0;x<230;x++){
  const y=round(35+4*sin(x*.077)+3*cos(x*.14));
  r(x,y,1,46-y,'#706498');r(x,y,1,2,'#b5abd1')
 }
 for(const [x,h] of [[2,24],[9,15],[35,13],[43,20],[51,11],[178,11],[187,15],[217,16],[226,28]])pine(x,43,h);
 for(let x=0;x<230;x++){
  const y=round(41+2*sin(x*.1)+2*cos(x*.17));
  r(x,y,1,46-y,ice2);r(x,y,1,2,'#f9f6ff')
 }
 // An airmail trail between the snowbound post office and the red letter box.
 for(let x=23;x<205;x+=5){
  const y=round(31-17*Math.exp(-(((x-39)/16)**2))+5*sin((x-50)*.028)-16*Math.exp(-(((x-191)/16)**2)));
  r(x,y,3,1,paint.w)
 }
 r(16,24,14,16,wood);r(17,25,12,14,'#bf6245');r(18,32,4,7,wood);
 r(24,31,4,5,paint.w);r(26,31,1,5,paint.d);r(24,33,4,1,paint.d);
 for(let i=0;i<10;i++){
  r(22-i,18+i,2*i+2,2,wood);r(22-i,17+i,2*i+2,1,ice2);
  pt(22-i,17+i,ice,2);pt(23+i,17+i,ice,2)
 }
 glow(26,33,10,'#ffb34b99');
 r(204,31,3,11,wood);r(199,24,13,13,wood);r(200,25,11,11,paint.R);
 r(200,26,8,9,paint.r);r(198,24,15,2,ice2);r(200,23,10,2,ice);r(202,28,6,2,wood);
 sprite('.gg.gg./ggggggg/.ggggg./..ggg../...g...',paint,202,31);
 for(const [x,y] of [[39,12],[191,12]]){
  glow(x,y,10,'#ffc64f70');
  sprite('oooooooooooo/owwwwwwwwwwo/owdWWWWWWdwo/oWWdWWWWdWWo/oWWWdWWdWWWo/oWWWWrrWWWWo/owwwwwwwwwwo/oooooooooooo',paint,x-6,y-4)
 }
}
navArt();
$('#noticeSky').getContext('2d').drawImage($('#mapSky'),0,0,230,46);
const noticeBody=$('#noticeBody'),noticeCopy=$('#noticeCopy');
let votes=new Set(),comments=[],likeTotals={},online=0,connected=false,sending=false,treeReady=false;
const travelers=$('#travelers'),travelerCount=$('#travelerCount');
function presence(){
 const ready=connected&&Number.isSafeInteger(online)&&online>0;
 const label=ready?online+' 位':'重连中';
 if(travelerCount&&travelerCount.textContent!==label){
  travelers.dataset.state=ready?'online':'offline';
  travelerCount.textContent=label
 }
 return ready?'当前旅人 '+label:'正在重新连接…'
}
const waiting=new Set();
function roomStatus(note){
 $('#roomState').textContent=note||(connected?(!noticeBody.hidden?'':mapBody.hidden?'点赞排行':'同数并列'):'正在重新连接…');
 const status=presence();
 if($('#chatState').textContent!==(note||status))$('#chatState').textContent=note||status;
 postChat.disabled=townClosed||!chatInput.value.trim()||sending||!connected
}
async function action(path,payload){
 const response=await events.request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||'操作失败');
 return data;
}
let townClosed=false,lastNotice=null,musicRevision=null;
const letterArrival=location.hash.startsWith('#letter=');
const enterTown=node('button','enterTown cursor-interaction','进入小镇');
enterTown.type='button';
enterTown.onclick=closeDialog;
commons.append(enterTown);
const banner=document.createElement('div');
banner.className='townBroadcast';banner.hidden=true;banner.setAttribute('role','status');
const noticeText=document.createElement('span'),dismiss=document.createElement('button');
dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','关闭公告');dismiss.onclick=()=>banner.hidden=true;
const readNotice=document.createElement('button');
readNotice.type='button';
readNotice.innerHTML='<b>小镇公告</b><i aria-hidden="true">›</i>';
readNotice.insertBefore(noticeText,readNotice.lastChild);
readNotice.onclick=()=>openRoom(commons);
banner.append(readNotice,dismiss);document.body.append(banner);

const readKeys={notice:'midnight-town.read.notice',chat:'midnight-town.read.chat'};
function readMarker(key){
 try{return localStorage.getItem(readKeys[key])||''}catch{return ''}
}
const seenTown={notice:readMarker('notice'),chat:readMarker('chat')};
function saveMarker(key,value){
 if(seenTown[key]===value)return;
 seenTown[key]=value;
 try{localStorage.setItem(readKeys[key],value)}catch{}
}
function showDot(button,label,unread){
 button.classList.toggle('hasUnread',unread);
 button.setAttribute('aria-label',label+(unread?'，有新内容':''));
}
function syncUnread(){
 const visible=!document.hidden&&!shade.hidden;
 const current=lastNotice||'';
 if(lastNotice!==null&&(!current||(visible&&!commons.hidden&&!noticeBody.hidden))){
  saveMarker('notice',current);
 }
 const latest=comments.findLast(m=>!m.mine)?.id||0;
 if(visible&&!plaza.hidden&&chatFeed.scrollHeight-chatFeed.scrollTop-chatFeed.clientHeight<56&&latest>Number(seenTown.chat)){
  saveMarker('chat',String(latest));
 }
 showDot($('#openBoard'),'小镇公告牌',!!current&&current!==seenTown.notice);
 showDot($('#openChat'),'广场',latest>Number(seenTown.chat));
}
chatFeed.addEventListener('scroll',syncUnread,{passive:true});
document.addEventListener('visibilitychange',syncUnread);
window.addEventListener('storage',e=>{
 for(const key of Object.keys(readKeys)){
  if(e.key===readKeys[key]){
   seenTown[key]=readMarker(key);
   if(!document.hidden)syncUnread();
  }
 }
});
let noticeTimer;
function positionNotice(){
 if(banner.hidden)return;
 const stats=travelers.getBoundingClientRect();
 const left=(innerWidth-banner.offsetWidth)/2;
 const feedback=$('#openFeedback').getBoundingClientRect();
 const below=left<stats.right+12||innerWidth-left>feedback.left-12;
 banner.style.top=below?Math.ceil(Math.max(stats.bottom,feedback.bottom)+8)+'px':'';
}
window.addEventListener('resize',positionNotice);
function applyTownSettings(data){
 townClosed=!!data.closed;
 chatInput.disabled=townClosed;
 chatInput.placeholder=townClosed?'管理员已暂停发言':'和大家聊两句…';
 const message=(data.notice||'').trim();
 if(lastNotice!==message){
  const firstSnapshot=lastNotice===null;
  lastNotice=message;
  const parts=message.startsWith('写给来到零点小镇的你')?
    message.split(/(圣诞树|零点邮局|专属链接|公告牌|祝福排名|祝福地图|地图|广场|唱片机|跨年后|新年信|我的足迹|陌生人来信|跨年惊喜|12 月 31 日晚上|零点前|新年的第一场烟花)/g):
    [message||'暂时没有新公告'];
  noticeCopy.replaceChildren(...parts.map((part,index)=>index%2?node('b','featureName',part):part));
  noticeCopy.classList.toggle('empty',!message);
  noticeBody.firstElementChild.scrollTop=0;
  noticeText.textContent=message;
  banner.hidden=!message||message===seenTown.notice||(!commons.hidden&&!noticeBody.hidden);
  clearTimeout(noticeTimer);
  if(firstSnapshot&&!banner.hidden&&!letterArrival&&!town.inert&&shade.hidden&&tray.hidden&&!ptr&&!placement&&!saving&&!document.querySelector('dialog[open]')){
   commons.classList.add('welcomeNotice');
   openRoom(commons);
   enterTown.focus({preventScroll:true});
  }
  positionNotice();
  if(!banner.hidden)noticeTimer=setTimeout(()=>{if(!banner.matches(':focus-within'))banner.hidden=true},8500);
 }
 const v=data.musicVersion||'';
 if(musicRevision!==null&&musicRevision!==v)window.dispatchEvent(new Event('townplaylist'));
 musicRevision=v
}

function receive(data){
 applyTownSettings(data);
 connected=true;online=data.online;
 if(!footprints.hidden)footStatus();
 const dirtyBoard=JSON.stringify(likeTotals)!==JSON.stringify(data.counts)||JSON.stringify([...votes])!==JSON.stringify(data.likes);
 const newMessages=comments.length!==data.messages.length||comments.at(-1)?.id!==data.messages.at(-1)?.id;
 likeTotals=data.counts;votes=new Set(data.likes);comments=data.messages;
 if(!plaza.hidden&&newMessages)drawChat(false);
 syncUnread();
 if(dirtyBoard)updateReaderLike();
 if(!commons.hidden&&!boardBody.hidden&&dirtyBoard)refreshBoard();
 roomStatus()
}
const events=new WinterRoom();
for(const t of ['playing','pause','volumechange','ended'])document.getElementById('townAudio').addEventListener(t,()=>events.schedule(150));
setInterval(()=>{if(document.hidden&&isTuned())events.update()},20000);
events.addEventListener('tree',e=>{
 const snapshot=JSON.parse(e.data);
 sharedPins={};otherPins.clear();
 for(const p of snapshot){
   if(!p.deleted)p.size=storedPinSize(p);
   if(p.mine)sharedPins[p.day]=p;
   else if(!p.deleted)otherPins.set(p.id,p)
 }
 treeReady=true;syncOwn();status();
 if(!commons.hidden)refreshBoard()
});
events.addEventListener('pin',e=>syncPin(JSON.parse(e.data)));
events.onmessage=e=>receive(JSON.parse(e.data));
events.onerror=()=>{if(lastNotice===null)noticeCopy.textContent='暂时无法收取公告，正在重试…';connected=false;roomStatus();if(!footprints.hidden)footStatus()};
function node(tag,cls,value){
 const el=document.createElement(tag);if(cls)el.className=cls;
 if(value!=null)el.textContent=value;return el
}
function publicPosts(){
 return [...otherPins.values(),...Object.values(sharedPins)].filter(p=>p.id&&!p.deleted)
}
function rankRegions(posts){
 const counts=new Map(Object.keys(regions).map(code=>[code,0]));
 let total=0;
 for(const post of posts){
  let code=post.cc;
  // A legacy CN entry gives no province. Do not infer location from identity or network.
  if(!counts.has(code)){
   if(code==='CN'||!flagCodes.includes(code))continue;
   code=({HK:'CN-81',MO:'CN-82',TW:'CN-71'})[code]||'OTHER'
  }
  counts.set(code,counts.get(code)+1);total++
 }
 const rows=[];
 for(const [code,count] of counts)if(count)rows.push({code,count});
 rows.sort((a,b)=>b.count-a.count);
 let rank=0;
 rows.forEach((row,i)=>{
  if(row.count!==rows[i-1]?.count)rank=i+1;
  row.rank=rank
 });
 return {rows,total}
}
function drawRanks(){
 const scroll=$('#mapScroll'),list=$('#regionRanks'),summary=$('#mapSummary');
 const previous=scroll.scrollTop,posts=publicPosts(),{rows,total}=rankRegions(posts);
 const missing=posts.length-total;
 const label=!treeReady?'正在收集祝福…':total?rows.length+' 个地区 · '+total+' 份祝福':'等待第一份地区祝福';
 if(summary.textContent!==label)summary.textContent=label;
 $('#mapNote').textContent=missing?'另有 '+missing+' 份祝福未标注具体地区，不参与排名':'只统计已选地区、仍挂在树上的祝福';
 const current=records[today],needsPlace=current&&!current.deleted&&(!current.cc||current.cc==='CN');
 $('#mapEmpty').hidden=!treeReady||(total>0&&(rows.length>2||!!current&&!needsPlace));
 $('#mapEmpty strong').textContent=total?'为你的地区添一份祝福':'点亮第一个地区';
 $('#mapEmpty p').hidden=!!total;
 $('#mapFirst').hidden=!!current?.deleted;
 $('#mapFirst').textContent=needsPlace?'给今天的祝福选地区':'去挂祝福';
 list.hidden=!total;
 const frag=document.createDocumentFragment();
 for(const {code,count,rank} of rows){
  const item=node('li','regionRow'),title=node('div','regionLabel',regions[code]);
  item.dataset.rank=rank;item.dataset.region=code;
  const bar=node('div','regionMeter'),fill=node('div','regionFill');
  bar.setAttribute('aria-hidden','true');
  fill.style.width=(count/rows[0].count*100)+'%';bar.append(fill);
  const place=node('span','place',rank);
  place.setAttribute('aria-label','第 '+rank+' 名');
  item.append(place,title,node('strong','regionCount',count+' 份'),bar);
  frag.append(item)
 }
 list.replaceChildren(frag);scroll.scrollTop=previous
}
function refreshBoard(){
 if(!mapBody.hidden)drawRanks();
 else if(!boardBody.hidden)boardRows(document.activeElement?.classList.contains('vote')?Number(document.activeElement.dataset.id):undefined)
}
// Permanent vote keys for the original collection. Never recycle keys.
function voteKey(p){
 if(p.townIndex!=null)return -1-p.townIndex;
 if(p.worldIndex!=null)return -101-p.worldIndex;
 return p.id;
}
const readerLike=$('#readerLike');
function paintVote(button,id,by){
 const liked=votes.has(id),count=likeTotals[id]||0;
 button.type='button';button.dataset.id=id;
  button.setAttribute('aria-pressed',String(liked));button.setAttribute('aria-label',(liked?'取消点赞':'点赞')+' · '+by+' · '+count+' 赞');
  button.innerHTML='<svg class="pixelHeart" aria-hidden="true" viewBox="0 0 11 9" shape-rendering="crispEdges"><path d="M1 0h3v1h1v1h1V1h1V0h3v1h1v4h-1v1H9v1H8v1H7v1H4V8H3V7H2V6H1V5H0V1h1Z" fill="currentColor"/><path d="M1 2h1V1h2v1h1v1h1V2h1V1h2v1h1v2H9v1H8v1H7v1H6v1H5V7H4V6H3V5H2V4H1Z" fill="'+(liked?'#fc4955':'#fff7e0')+'"/><path d="M2 2h2v1H2Z" fill="#fff2cc"/></svg>';
  button.append(node('span','',count));

 button.disabled=waiting.has(id);
 button.onclick=()=>toggleLike(id,button)
}
function updateReaderLike(){
 if(reader.hidden||!viewing)return;
 const id=voteKey(viewing);
 readerLike.hidden=!id;
 if(id)paintVote(readerLike,id,nameField.textContent)
}
async function toggleLike(id,button){
 if(waiting.has(id))return;
 const adding=!votes.has(id);
 sfx.unlock();waiting.add(id);button.disabled=true;
 $('#likeStatus').textContent='';
 try{
  const result=await action('/vote',{id,value:adding});
  if(adding)votes.add(id);else votes.delete(id);
  likeTotals[id]=result.count;
  sfx.ui(adding?'like':'fold')
 }catch{
  sfx.ui('retry');
  if(!reader.hidden&&voteKey(viewing)===id)$('#likeStatus').textContent='点赞未成功，请重试';
  if(!commons.hidden)roomStatus('点赞未成功，请重试');
  events.schedule(0)
 }finally{
  waiting.delete(id);updateReaderLike();
  if(!commons.hidden&&!boardBody.hidden)refreshBoard()
 }
}
function boardRows(focusID){
 const scroll=ranking.scrollTop;
 const editorial=[...townCards,...worldCards].filter(p=>likeTotals[voteKey(p)]>0).map(p=>({
  id:voteKey(p),at:0,i:p.i,name:p.worldIndex!=null?'世界寄语 · '+p.name:'小镇寄语',
  text:p.worldIndex!=null?(p.translation||p.text):p.text
 }));
 const rows=publicPosts().concat(editorial)
  .map(p=>({...p,count:likeTotals[p.id]||0})).sort((a,b)=>b.count-a.count||b.at-a.at||b.id-a.id).slice(0,100);
 const frag=document.createDocumentFragment();
 if(!rows.length)frag.append(node('li','firstMessage','公告牌还空着，来挂第一份祝福吧。'));
 for(const [place,{id,count,i:emoji,name,cc,text:message}] of rows.entries()){
  const by=name||'独行的旅人';
  const li=node('li','noticeRow'),note=node('div'),who=node('div','noticeWho');
  who.append(node('span','emoji',emoji),node('span','',by));if(cc)who.append(node('span','placeName',regionInfo(cc)?.name||''));
  note.append(who,node('p','',message));
  const button=node('button','vote cursor-interaction');
  paintVote(button,id,by);
  li.append(node('span','place',place+1),note,button);frag.append(li)
 }
 ranking.replaceChildren(frag);ranking.scrollTop=scroll;
 if(focusID!==undefined)ranking.querySelector('[data-id="'+focusID+'"]')?.focus({preventScroll:true})
}
function chatRow({name,icon,text,at},mine){
 const el=node('div','chatLine'+(mine?' self':'')),body=node('div'),line=node('div','speaker');
 const tm=node('time','',new Date(at+zoneShift).toISOString().slice(11,16));
 tm.dateTime=new Date(at).toISOString();
 line.append(node('span','',mine?(name?name+'（我）':'我'):name),tm);
 body.append(line,node('p','',text));el.append(node('div','emoji chatIcon',icon),body);return el
}
function drawChat(first=true){
 const follow=first||chatFeed.scrollHeight-chatFeed.scrollTop-chatFeed.clientHeight<56||comments.at(-1)?.mine;
 const previous=chatFeed.scrollTop,frag=document.createDocumentFragment();
 if(!comments.length)frag.append(node('p','firstMessage','还没有人发言，来和小镇打个招呼吧。'));
 for(const m of comments)frag.append(chatRow(m,m.mine));
 chatFeed.replaceChildren(frag);chatFeed.scrollTop=follow?chatFeed.scrollHeight:previous
}

const suggestion=$('#suggestion'),feedbackSend=$('#feedbackSend'),feedbackStatus=$('#feedbackStatus');
let postingFeedback=false;
function checkSuggestion(){
 const length=Array.from(suggestion.value).length;
 $('#feedbackCount').textContent=length+' / 500';
 feedbackSend.disabled=postingFeedback||!suggestion.value.trim()||length>500;
 suggestion.setAttribute('aria-invalid',String(length>500));
}
suggestion.oninput=()=>{
 checkSuggestion();
 feedbackStatus.textContent=suggestion.getAttribute('aria-invalid')==='true'?'请把建议精简到 500 字以内。':'';
};
$('#openFeedback').onclick=()=>{
 if(ptr||!shade.hidden)return;
 if(!tray.hidden)basket(false);
 activateModal($('#feedback'));
 checkSuggestion();
 $('#feedbackClose').focus({preventScroll:true});
};
$('#feedbackClose').onclick=closeDialog;
feedbackSend.onclick=async()=>{
 checkSuggestion();
 if(feedbackSend.disabled)return;
 postingFeedback=true;suggestion.readOnly=true;checkSuggestion();
 feedbackStatus.textContent='正在投递…';
 try{
  const result=await action('/feedback',{text:suggestion.value.trim()});
  if(!result.ok)throw Error();
  suggestion.value='';
  feedbackStatus.textContent='镇务室已收到，谢谢你的建议！';
 }catch(error){
  feedbackStatus.textContent=/^(投递太快|访客身份已过期)/.test(error.message)?error.message:'投递未确认，内容已保留，请稍后重试。';
 }finally{
  postingFeedback=false;suggestion.readOnly=false;checkSuggestion();
 }
};
function switchBoard(active){
 const hints={notice:'镇务室来信',board:'树上祝福 · 按点赞数排名',map:'各地区累计祝福数'};
 for(const key of Object.keys(hints)){
  $('#'+key+'Body').hidden=key!==active;
  $('#'+key+'Tab').setAttribute('aria-pressed',String(key===active));
 }
 if(active==='notice')banner.hidden=true;
 syncUnread();
 $('#roomHint').textContent=hints[active];
 roomStatus();refreshBoard()
}
function openRoom(panel){
 if(ptr||!shade.hidden)return;
 if(!tray.hidden)basket(false);
 activateModal(panel);
 if(panel===plaza){
  roomStatus();drawChat();syncUnread();$('#chatClose').focus({preventScroll:true})
 }else{
  switchBoard("notice");$('#roomClose').focus({preventScroll:true})
 }
}
$('#openBoard').onclick=()=>openRoom(commons);$('#openChat').onclick=()=>openRoom(plaza);
for(const key of ['notice','board','map'])$('#'+key+'Tab').onclick=()=>switchBoard(key);
$('#roomClose').onclick=$('#chatClose').onclick=closeDialog;
chatInput.oninput=()=>roomStatus();
chatInput.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();postChat.click()}};
postChat.onclick=async()=>{
 const text=chatInput.value.trim().slice(0,100);
 if(sending||!connected||!text||plaza.hidden)return;
 const sender=records[today];sfx.unlock();sending=true;roomStatus();
 try{
  await action('/say',{name:sender?.name||'',icon:sender?.i||sel,text});
  if(!plaza.hidden)sfx.ui('sent');
  if(chatInput.value.trim()===text)chatInput.value='';
  sending=false;roomStatus()
 }catch(err){if(!plaza.hidden)sfx.ui('retry');sending=false;roomStatus(err.message==='请稍后再发'?err.message:'未发出，请重试')}
 if(!plaza.hidden)chatInput.focus({preventScroll:true})
};
// Use the same visitor-owned records as the tree, never the public ornament list.
const footprints=$('#footprints'),footList=$('#footList'),footScroll=$('#footScroll');
const sentTab=$('#footSent'),mailTab=$('#footMail'),footEmpty=$('#footEmpty');
let mailView=false,footLetters=[];
function footStatus(){
 const label=connected?'仅显示当前浏览器的记录 · 北京时间':'正在连接小镇，记录可能还没到齐';
 if($('#footInfo').textContent!==label)$('#footInfo').textContent=label
}
function showFootprints(mail=false){
 mailView=mail;
 sentTab.setAttribute('aria-pressed',String(!mail));
 mailTab.setAttribute('aria-pressed',String(mail));
 footList.setAttribute('aria-label',mail?'收到的新年信':'我的挂饰');
 refreshFootprints();footScroll.scrollTop=0
}
function footAction(label,key,description,activate){
 const b=node('button','footAction cursor-interaction',label);
 b.type='button';b.dataset.key=key;b.setAttribute('aria-label',description);
 b.onclick=activate;return b
}
function refreshFootprints(){
 if(footprints.hidden)return;
 const pins=activePosts().sort((a,b)=>b.day.localeCompare(a.day));
 sentTab.firstElementChild.textContent=pins.length;
 mailTab.firstElementChild.textContent=footLetters.length;
 const items=mailView?footLetters:pins;
 const list=document.createDocumentFragment(),scroll=footScroll.scrollTop;
 const focus=footList.contains(document.activeElement)?document.activeElement.dataset.key:null;
 for(const item of items){
  const row=node('li'),body=node('div','footNote'),line=node('div','footLine');
  const icon=node('span','emoji footSeal',mailView?'💌':item.i);
  icon.setAttribute('aria-hidden','true');
  if(mailView){
   line.append(node('strong','',item.year+' 年新年信'));
   const label=item.opened?'重读':'拆信';
   line.append(footAction(label,String(item.year),label+' · '+item.year+' 年新年信',()=>{
    closeDialog();midnight.read(item.year)
   }));
   body.append(line,node('p','',item.opened?'元旦零点送达':'有一封信在等你拆开。'))
  }else{
   const stamp=new Date(item.at+zoneShift).toISOString().slice(11,16);
   const time=node('time','',item.day.replaceAll('-','.')+'  '+stamp);
   time.dateTime=new Date(item.at).toISOString();
   line.append(time,footAction('定位',item.day,'定位 '+item.day+' 的挂饰 '+item.i,()=>{
    if(!records[item.day]||records[item.day].deleted){refreshFootprints();return}
    closeDialog();selectDay(item.day);locateOwn();pin.focus({preventScroll:true})
   }));
   const message=node('p','',item.text);message.dir='auto';
   const signature=node('div','footBy');
   signature.append(node('bdi','',item.name||'独行的旅人'));
   if(item.cc)signature.append(node('span','placeName',regionInfo(item.cc)?.name||''));
   if(!item.id)signature.append(node('span','','旧版 · 仅本机'));
   body.append(line,message,signature)
  }
  row.append(icon,body);list.append(row)
 }
 footList.replaceChildren(list);footList.hidden=!items.length;footEmpty.hidden=!!items.length;
 if(!items.length){
  const art=$('#footArt'),original=$(mailView?'#sn-logo':'#sn-basket');
  art.width=original.width;art.height=original.height;art.getContext('2d').drawImage(original,0,0);
  const removed=records[today]?.deleted;
  $('#footEmpty strong').textContent=mailView?'还没有收到新年信':removed?'今天的挂饰已取下':'雪地上还没有足迹';
  $('#footEmpty p').textContent=mailView?'元旦零点，来拆一封新年信。':removed?'明天可以再挂一枚。':'在树上挂一枚表情，写下第一句祝福。';
  $('#footFirst').hidden=mailView||!!removed
 }
 footStatus();footScroll.scrollTop=scroll;
 if(focus)(Array.from(footList.querySelectorAll('button')).find(b=>b.dataset.key===focus)||$('#footClose')).focus({preventScroll:true})
}
$('#openTracks').onclick=()=>{
 if(ptr||!shade.hidden||saving)return;
 if(!tray.hidden)basket(false);
 ensureDay();activateModal(footprints);showFootprints();$('#footClose').focus({preventScroll:true})
};
sentTab.onclick=()=>showFootprints();mailTab.onclick=()=>showFootprints(true);
$('#footClose').onclick=closeDialog;
function startGreeting(){closeDialog();basket(true);$('#trayHide').focus({preventScroll:true})}
$('#footFirst').onclick=startGreeting;
$('#mapFirst').onclick=()=>{
 ensureDay();
 const current=records[today];
 if(!current)return startGreeting();
 closeDialog();
 if(!current.deleted){letter(current);country.focus({preventScroll:true})}
};
const sceneKey='midnight-post-tree-v1';
function persist(){
 try{localStorage.setItem(sceneKey,JSON.stringify({v:3,sel,records:privatePins}))}catch{}
}
function choose(s,save=true){
 sel=s;
 for(const b of root.querySelectorAll('button.slot'))b.setAttribute('aria-pressed',String((placement?.icon||s)===b.dataset.icon));
 if(save)persist()
}
function status(msg){
 if(placement){
  tip.textContent=msg||(placement.point?'拖动微调，或点树枝换位置':'点树枝放置，或从下方拖一枚表情');
  return
 }
 chip();
 tip.textContent=msg||(tapIcon?'点树枝放置 '+tapIcon+' · 点空地取消':'')||(own?(selectedDay===today?'可拖动换位':'往日挂饰'):lastRemoved?'已删除':used()?'明天再来挂一枚':'拖或点选表情 · 点挂饰看留言');
 my.hidden=edit.hidden=removeBtn.hidden=!own;undoBtn.hidden=!!own||!lastRemoved
}
function pinError(message){
 sfx.ui('retry');
 if(!shade.hidden&&!compose.hidden)$('#publishHint').textContent=message;
 else status(message)
}
async function writePin(op,day,item,before){
 if(saving)return false;
 sfx.unlock();
 const saved=()=>{sfx.ui(op==='remove'?'erase':'hang');return true};
 const active=records[day];
 if(active?.id!==before?.id||active?.rev!==before?.rev||!!active!==!!before){
  pinError('挂饰已更新，请重新打开');return false
 }
 // Posts saved by the earlier private-only preview stay on this device.
 if(before&&!before.id){
  privatePins[day]=op==='remove'?{day,deleted:true}:item;
  syncOwn();selectDay(day);persist();return saved()
 }
 if(!connected){pinError('连接恢复后请重试');return false}
 saving=true;send.disabled=true;unpin.disabled=true;
 try{
  const response=await events.request('/ornament',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({op,day,id:before?.id,rev:before?.rev,item})});
  const data=await response.json();
  if(!response.ok){pinError(data.error||'保存失败，请重试');return false}
  syncPin(data.pin);selectDay(day);return saved()
 }catch{
  pinError('未能保存，请检查连接');return false
 }finally{
  saving=false;updateBlessing();unpin.disabled=false
 }
}
async function removeOwn(){
 if(!own||saving)return;
 if(ptr)clearDrag();
 const target=own;
 if(!await writePin('remove',target.day,null,draft?draftSource:target))return;
 lastRemoved={...target};draft=null;ghost=null;arrival=0;
 if(!shade.hidden)closeDialog();
 domDirty=dirty=true;drawPin(null);status(target.day===today?'已删除，名额已用':'已删除');persist()
}
removeBtn.onclick=unpin.onclick=removeOwn;
undoBtn.onclick=async()=>{
 if(!lastRemoved||!records[lastRemoved.day]?.deleted||saving)return;
 const removed=lastRemoved;
 if(!await writePin('undo',removed.day,removed,records[removed.day]))return;
 lastRemoved=null;
 choose(own.i,false);status();persist();
 if(cam.z>1)my.click()
};
function basket(v){
 if(v){tapIcon=null;hideFortune();setHover(null)}
 $('#sn-tray-head').textContent='拖到树上，或点选后再点树枝';
 tray.hidden=!v;more.setAttribute('aria-expanded',String(v));shelf.classList.toggle('open',v);
 $('.goods').inert=v;$('.tip').inert=v;
 if(!v)status();else tab(0)
}
more.onclick=()=>basket(true);$('#trayHide').onclick=()=>{basket(false);more.focus({preventScroll:true})};
function makeButton(s,host,info){
 let b=document.createElement('button'),icon=document.createElement('span');
 b.type='button';b.className='slot';b.dataset.icon=s;b.setAttribute('aria-label','拖动 '+(info?info.name+' ':'' )+s);
 icon.className='emoji';icon.textContent=s;b.append(icon);
 if(info){
  const label=document.createElement('small');label.textContent=info.name.length<=4?info.name:info.code;
  if(info.name.length===4)label.className='longName';
  b.append(label);b.dataset.label=info.name;
  const detail=()=>{if(!ptr)$('#sn-tray-head').textContent=info.name+' · '+info.code};
  b.onfocus=detail;b.onpointerenter=detail;
  b.onpointerleave=()=>{if(!ptr)$('#sn-tray-head').textContent='拖到树上，或点选后再点树枝'}
 }
 host.append(b)
}
function paintPage(){
 pool.replaceChildren();
 pool.classList.toggle('flags',flagMode);
 search.hidden=!flagMode;
 $('.flagNotice').hidden=!flagMode||flagsOK;
 if(typed){$('.pages').hidden=true;return}
 const term=search.value.trim().toLowerCase();
 const exact=flagMode&&flagData.find(a=>a.code.toLowerCase()===term||a.name===term||a.english.toLowerCase()===term||a.icon===term);
 const list=flagMode?(exact?[exact]:flagData.filter(a=>!term||a.name.includes(term)||a.english.toLowerCase().includes(term)||a.code.toLowerCase().includes(term))):groupData[currentTab][1].split(' ');
 const pages=Math.max(1,Math.ceil(list.length/12));
 page=clamp(page,0,pages-1);
 for(let entry of list.slice(page*12,page*12+12)){
    if(flagMode)makeButton(entry.icon,pool,entry);else makeButton(entry,pool)
 }
 if(!list.length){let info=document.createElement('div');info.className='noMatch';info.textContent='没有匹配的旗帜，试试其他名称或代码';pool.append(info)}
 $('.pages').hidden=pages<=1;
 prevPage.disabled=page===0;nextPage.disabled=page+1>=pages;
 countPage.textContent=(page+1)+' / '+pages+' 页 · '+list.length+' 枚';
 choose(sel,false)
}
prevPage.onclick=()=>{page--;paintPage()};nextPage.onclick=()=>{page++;paintPage()};
search.oninput=()=>{page=0;$('#sn-tray-head').textContent='拖到树上，或点选后再点树枝';paintPage()};
function tab(i){
 currentTab=i;page=0;typed=i===groupData.length-1;flagMode=groupData[i][0]==='旗帜';
 if(!flagMode)search.value='';
 Array.from(tabs.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 pool.hidden=typed;$('.keys').hidden=!typed;
 paintPage()
}
for(let s of basic)makeButton(s,rack);
groupData.forEach(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.className='cursor-interaction';b.onclick=()=>tab(i);tabs.append(b)});
tab(0);
function imeChange(){
 const s=ime.value.trim(),ok=valid(s);
 custom.disabled=!ok;custom.dataset.icon=ok?s:'';
 custom.firstChild.textContent=ok?s:'＋';
 $('.keys small').textContent=ok?'拖动右侧表情到树上。':s?'请只输入一枚表情。':'用设备自带的表情键盘输入，再拖动右侧表情。'
}
ime.oninput=e=>{if(!e.isComposing)imeChange()};ime.oncompositionend=imeChange;
function restore(s){
 const p=s?.privateContent;
 if((p?.v===2||p?.v===3)&&valid(p.sel)){
   const data=p.v===2?{[today]:p.own}:p.records||{},next={};
   for(const [day,r] of Object.entries(data)){
     if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!r)continue;
     if(r.deleted){next[day]={day,deleted:true};continue}
     if(!valid(r.i)||!Number.isFinite(r.u)||!Number.isFinite(r.v)||r.u< -70||r.u>iw+70||r.v< -60||r.v>ih+180)continue;
     next[day]={day,u:r.u,v:r.v,i:r.i,ox:clamp(Number(r.ox)||0,-1,1),oy:clamp(Number(r.oy)||0,-1,1),size:storedSize(r.size),reference:clamp(Number(r.reference)||1,1,256),at:Number.isFinite(r.at)&&Math.abs(r.at)<1e14?r.at:postTime(),name:String(r.name||'').slice(0,12),text:Array.from(String(r.text||'')).slice(0,bodyLimit).join(''),cc:regionInfo(r.cc)?r.cc:''}
   }
   privatePins=next;syncOwn();
   choose(p.sel,false)
 }else{choose(sel,false)}status()
}
function loadScene(){
 let data;
 try{data=JSON.parse(localStorage.getItem(sceneKey))}catch{}
 restore({privateContent:data})
}
loadScene();
window.addEventListener('storage',e=>{if(e.key===sceneKey)loadScene()});
function landing(x,y,icon,size=own?.size||1,reference=cam.z){
 const sw=town.clientWidth,sh=town.clientHeight,px=iconPx(size,reference);
 if(x<0||y<0||x>=W||y>=H)return null;
 getProjected();
 const kx=W/sw,ky=H/sh;
 if(treePixels[(Math.floor(y)*W+Math.floor(x))*4+3]){
   const [u,v]=pos(...world(x,y));
   return {u:u-.5,v:v-.5,i:icon,size,reference,ox:0,oy:0}
 }
 const {points,dpr}=emojiRaster(icon,px);
 let ix,iy,found=false;
 for(let j=0;j<points.length;j++){
   const q=points[j],xf=x+q[0]*kx/dpr,yf=y+q[1]*ky/dpr;
   if(xf<0||yf<0||xf>=W||yf>=H)continue;
   if(treePixels[(Math.floor(yf)*W+Math.floor(xf))*4+3]){
     ix=xf;iy=yf;found=true;break;
   }
 }
 if(!found)return null;
 const [u,v]=pos(...world(ix,iy));
 return {u:u-.5,v:v-.5,i:icon,size,reference,ox:(x-ix)/(px*kx),oy:(y-iy)/(px*ky)}
}
// Capture keeps drags alive outside the stage. The window handles delivery
// inside it even if a WebView drops capture as the tray fades away.
function tryCapture(node,id){
 if(typeof id==='number')try{node.setPointerCapture?.(id)}catch{}
}
function clearDrag(){
 const p=ptr;ptr=null;floatEl.hidden=true;town.classList.remove('pulling','relocating');ghost=null;domDirty=dirty=true;
 if(p&&typeof p.id==='number')try{if(p.b.hasPointerCapture?.(p.id))p.b.releasePointerCapture(p.id)}catch{}
}
// Private placement borrows the scene's basket, hit mask and camera. No public record is written.
const bar=$('#mailPlaceBar'),marker=$('#mailMarker'),mailSize=$('#mailSize'),done=$('#mailDone');
function startPlacement(initial,expand,finish,editingId){
 cancelGesture();hideFortune();setHover(null);$('#closeList').click();
 tapIcon=ghost=null;
 placement={finish,editingId,point:initial?{...initial}:null,icon:initial?.i||'💌',size:initial?.size||1,
   previousCamera:{...cam},previousSearch:search.value,previousInput:ime.value};
 search.value=ime.value='';imeChange();
 town.classList.add('mailPicking');bar.hidden=false;
 for(const n of [pin,layer,propKeys,townNav,turntable,$('.brand')])n.inert=true;
 if(initial){
  const [x,y]=pinCenter(initial),z=clamp(1.55*initial.reference,1.15,256);
  cam={x,y:y+H*.04/z,z}
 }else cam={x:M,y:H/2,z:1};
 limitView();basket(expand);updatePlacement();status();
 (expand?$('#trayHide'):tree).focus({preventScroll:true})
}
function endPlacement(confirm){
 if(!placement||confirm&&!placement.point)return;
 const {point,finish,previousCamera,previousSearch,previousInput}=placement;
 cancelGesture();basket(false);placement=null;
 bar.hidden=marker.hidden=true;town.classList.remove('mailPicking');
 for(const n of [pin,layer,propKeys,townNav,turntable,$('.brand')])n.inert=false;
 search.value=previousSearch;ime.value=previousInput;imeChange();choose(sel,false);
 cam=previousCamera;limitView();status();sfx.ui(confirm?'hang':'fold');
 finish(confirm?point:null)
}
function updatePlacement(){
 if(!placement)return;
 const {point:p,size,icon}=placement;
 done.disabled=!p;
 $('#mailSymbol').textContent=icon;
 mailSize.value=round(size*100);$('#mailValue').textContent=mailSize.value+'%';
 marker.hidden=!p;
 if(!p)return;
 const [x,y]=pinPosition(p),px=iconPx(size,p.reference);
 marker.hidden=!inFrame(x,y,px);
 marker.style.left=x/W*100+'%';marker.style.top=y/H*100+'%';
 marker.style.fontSize=Math.min(px,192)+'px';
 marker.style.setProperty('--marker-size',clamp(px+10,36,202)+'px');
 marker.textContent=icon;marker.dataset.icon=icon
}
function privateChoice(icon,p=null){
 if(!placement||!valid(icon))return;
 placement.icon=icon;
 if(p)placement.point=p;
 if(placement.point)placement.point.i=icon;
 choose(sel,false);basket(false);updatePlacement();sfx.ui(p?'hang':'pick');status()
}
function privateTap(x,y){
 const p=landing(x,y,placement.icon,placement.size,cam.z);
 if(p)privateChoice(placement.icon,p);
 else status('请点有枝叶的位置，或放大后再试')
}
function privateKey(e){
 if(!placement)return;
 if(e.key==='Enter'||e.key===' '){e.preventDefault();endPlacement(true);return}
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(!dir)return;
 e.preventDefault();
 const {point:p,icon,size}=placement,[x,y]=p?pinPosition(p):[M,H*.42],step=e.shiftKey?8:1;
 const to=landing(x+step*dir[0]*W/town.clientWidth,y+step*dir[1]*H/town.clientHeight,icon,size,p?.reference||cam.z);
 if(to){placement.point=to;updatePlacement();status()}
}
$('#mailCancel').onclick=()=>endPlacement(false);done.onclick=()=>endPlacement(true);
$('#mailEmoji').onclick=()=>basket(tray.hidden);
mailSize.oninput=()=>{
 if(!placement)return;
 placement.size=sized(mailSize.value/100);
 if(placement.point)placement.point.size=placement.size;
 updatePlacement()
};
marker.onkeydown=privateKey;
marker.onpointerdown=e=>{
 if(!tray.hidden){basket(false);return}
 if(fingers.size||e.isPrimary===false){tree.onpointerdown(e);return}
 beginDrag(e,marker,false)
};
marker.onwheel=wheel;
marker.oncontextmenu=e=>e.preventDefault();
function moveIcon(e){
 if(!ptr||e.pointerId!==ptr.id)return;
 if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
 if(ptr.lastX===e.clientX&&ptr.lastY===e.clientY)return;
 ptr.lastX=e.clientX;ptr.lastY=e.clientY;
 if(!ptr.moved&&Math.hypot(e.clientX-ptr.startX,e.clientY-ptr.startY)<(ptr.touch?7:3))return;
 const [cx,cy]=here(e);
 ptr.moved=true;
 town.classList.add('pulling');town.classList.toggle('relocating',ptr.relocate);floatEl.hidden=false;
 const x=cx-ptr.dx,y=cy-ptr.dy;
 const p=landing(x,y,ptr.icon,ptr.size,ptr.reference);
 ptr.point=p;
 floatEl.style.left=x/W*100+'%';floatEl.style.top=y/H*100+'%';
 floatEl.classList.toggle('allowed',!!p);
 const hint=placement?(p?'松开预览，不会立即寄出':'请移到树枝上'):p?(ptr.relocate?'松开保存新位置':used()?'松开可替换今天的挂饰':'松开，写下你的祝福'):(ptr.relocate?'松开回到原位':'让表情碰到树枝');
 if(tip.textContent!==hint)status(hint)
}
function prepareBasket(){
 if(placement)return true;
 ensureDay();
 if(records[today]?.deleted){basket(false);status('今日名额已用');return false}
 selectDay(today);status();return true
}
function beginDrag(e,b,relocate){
 if(saving||!b||b.disabled||e.button!==0||ptr||!shade.hidden||e.isPrimary===false||fingers.size)return;
 if(!relocate&&!prepareBasket())return;
 hideFortune();setHover(null);domDirty=dirty=true;
 const previous=tapIcon;tapIcon=null;
 const [x,y]=here(e);e.preventDefault();ghost=null;
 const movedPin=b===marker?placement.point:null;
 const [u,v]=movedPin?pinPosition(movedPin):relocate?pinPosition(own):[x,y];
 ptr={original:relocate?own:null,id:e.pointerId,x,y,dx:x-u,dy:y-v,b,previous,touch:e.pointerType==='touch',startX:e.clientX,startY:e.clientY,icon:relocate?own.i:b.dataset.icon,size:placement?.size||own?.size||1,reference:movedPin?.reference||(relocate?(own.reference||1):cam.z),relocate,moved:false,point:null};
 tryCapture(b,e.pointerId);
 showGlyph(floatEl,ptr.icon,iconPx(ptr.size,ptr.reference))
}
shelf.addEventListener('pointerdown',e=>beginDrag(e,e.target.closest('.slot'),false));
shelf.addEventListener('dragstart',e=>{if(e.target.closest('.slot'))e.preventDefault()});
pin.onpointerdown=e=>{
 if(!tray.hidden){basket(false);return}
 if(tapIcon){tree.onpointerdown(e);return}
 if(!own)return;
 const [cx,cy]=pinPosition(own),[x,y]=here(e);
 if(fingers.size||!e.isPrimary||(pin.displayPx>Math.min(town.clientHeight,town.clientWidth)*.62&&Math.hypot(x-cx,y-cy)>H*.12)){
  tree.onpointerdown(e);return
 }
 beginDrag(e,pin,true)
};
pin.oncontextmenu=e=>e.preventDefault();
async function relocateTo(p,before=own){
 if(!p||!before||saving)return;
 if(!await writePin('edit',before.day,{...before,...p},before))return;
 drawPin(own);status('已移到新位置');persist()
}
function selectForTap(icon,cancel=false,missed=false){
 sfx.ui(cancel?'fold':'pick');
 tapIcon=cancel?null:icon;
 basket(false);choose(icon);
 if(cancel)status('已取消放置');
 else if(missed)status('没碰到树，点树枝放置 '+icon)
}
function tapBranch(e){
 const icon=tapIcon;tapIcon=null;
 if(!icon||!shade.hidden||!prepareBasket())return;
 const point=landing(...here(e),icon);
 if(!point){status('已取消放置');return}
 choose(icon,false);letter(point,true)
}
let releasedSlot=null;
function finishDrag(e){
 if(!ptr||ptr.id!==e.pointerId)return;
 // A few embedded clients send an empty final coordinate pair.
 if(!ptr.moved||!ptr.touch||e.clientX!==0||e.clientY!==0)moveIcon(e);
 const {b,previous}=ptr;
 releasedSlot=b;
 const {point,icon,moved,relocate,original}=ptr;clearDrag();
 if(placement){
  if(moved&&!point){basket(false);status('请点树枝放置，原位置已保留');return}
  privateChoice(icon,point);
  return
 }
 if(relocate){
   if(!moved)showOwnNote();
   else if(point)relocateTo(point,original);
   else status('已回到原位');
   return
 }
 if(point&&moved){basket(false);choose(icon,false);letter(point,true)}
 else selectForTap(icon,!moved&&icon===previous,moved)
}
// A normal pointerup usually arrives before touchend. Only the first
// terminal event for the active gesture may open the composer.
function touchPoint(t,id){
 return {pointerId:id,pointerType:'touch',button:0,isPrimary:true,clientX:t.clientX,clientY:t.clientY,preventDefault(){}}
}
function startTouch(e){
 if(e.touches.length!==1||fingers.size||!shade.hidden)return;
 const b=e.target.closest('.slot,#pin,#mailMarker'),t=e.changedTouches[0];
 if(!b||!t)return;
 if(!ptr&&(!window.PointerEvent||b!==pin)){
  if(b===pin&&(!own||!tray.hidden))return;
  beginDrag(touchPoint(t,'touch'+t.identifier),b,b===pin)
 }
 if(ptr?.b!==b||!ptr.touch)return;
 ptr.touchId=t.identifier;
 if(e.cancelable)e.preventDefault()
}
for(const zone of [shelf,pin,marker])zone.addEventListener('touchstart',startTouch,{passive:false});
function trackTouch(e){
 if(ptr?.touchId==null)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===ptr.touchId);
 if(!t)return;
 if(e.cancelable)e.preventDefault();
 const point=touchPoint(t,ptr.id);
 if(e.type==='touchmove')moveIcon(point);
 else if(e.type==='touchend')finishDrag(point);
 else cancelGesture()
}
for(const type of ['touchmove','touchend','touchcancel'])window.addEventListener(type,trackTouch,{capture:true,passive:false});
function showOwnNote(){
 if(own?.id)readNote({...own,mine:true});else letter(own)
}
pin.addEventListener('click',e=>{if(!e.detail&&own&&shade.hidden)showOwnNote()});
pin.onkeydown=e=>{
 if(!own||ptr)return;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeOwn();return}
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(!dir)return;e.preventDefault();
 const [x,y]=pinPosition(own),step=e.shiftKey?6:1;
 const p=landing(x+dir[0]*step*W/town.clientWidth,y+dir[1]*step*H/town.clientHeight,own.i,own.size,own.reference||1);
 if(p)relocateTo(p)
};
pin.onwheel=e=>{if(ptr||(!tray.hidden)||cam.z===1&&e.deltaY>0)return;e.preventDefault();zoomTo(cam.z*Math.pow(2,-clamp(e.deltaY*(e.deltaMode===1?16:1),-160,160)/194),...here(e))};
shelf.addEventListener('contextmenu',e=>{if(e.target.closest('.slot'))e.preventDefault()});
shelf.addEventListener('click',e=>{
 const b=e.target.closest('.slot');if(!b||!b.dataset.icon||ptr||!shade.hidden)return;
 if(e.detail&&releasedSlot===b){releasedSlot=null;return}
 if(saving||!prepareBasket())return;
 if(placement){privateChoice(b.dataset.icon);tree.focus({preventScroll:true});return}
 if(e.detail){selectForTap(b.dataset.icon,tapIcon===b.dataset.icon);return}
 hideFortune();setHover(null);domDirty=dirty=true;
 sfx.ui('pick');tapIcon=b.dataset.icon;
 choose(b.dataset.icon);basket(false);tree.focus({preventScroll:true});
 ghost=landing(M,H*.46,sel);status('方向键选位置，回车写祝福')
});
tree.onkeydown=e=>{
 if(placement)return privateKey(e);
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(ghost)letter(ghost,true);return}
 let dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(dir){hideFortune();domDirty=dirty=true;e.preventDefault();let [x,y]=ghost?screen(...xy(ghost)):[M,H*.46];ghost=landing(x+dir[0]*6,y+dir[1]*6,sel)||ghost}
};
tree.onblur=()=>{if(ghost){ghost=null;domDirty=dirty=true}};
const fingers=new Map();
let dragged=false,pressedNote=null,pressPoint=null;
function mid(){const [a,b]=Array.from(fingers.values());return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1]}
tree.onpointerdown=e=>{
 if((ptr?.relocate||ptr?.b===marker)&&e.pointerType==='touch'&&!e.isPrimary&&e.pointerId!==ptr.id){
  const first=ptr;clearDrag();
  fingers.set(first.id,[first.x,first.y]);tryCapture(tree,first.id);
  pressedNote=null;dragged=true;status()
 }
 if(e.button||ptr||fingers.size===2)return;
 if(!tray.hidden){basket(false);return}
 if(e.pointerType==='touch')e.preventDefault();
 if(!fingers.size){
  dragged=false;pressedNote=e.currentTarget.letter||null;
  pressPoint={x:e.clientX,y:e.clientY,threshold:e.pointerType==='touch'?6:2.5*land.getBoundingClientRect().height/H}
 }else dragged=true;
 setHover(null);
 const q=here(e);
 // Remember a moving toy at touch-down. Only a single, stationary release
 // may trigger it; cancelled gestures, pinch and drag never trigger toys.
 if(!fingers.size&&pressPoint&&e.pointerType==='touch'&&!pressedNote&&!tapIcon){
  pressPoint.prop=hitTestProp(...q,44)
 }
 fingers.set(e.pointerId,q);tryCapture(tree,e.pointerId);
};
function moveScene(e){
 if(!fingers.has(e.pointerId))return;
 let [x,y,d]=mid();let [a,b]=world(x,y);fingers.set(e.pointerId,here(e));let [nx,ny,nd]=mid();
 if(fingers.size===1&&!dragged&&pressPoint&&Math.hypot(e.clientX-pressPoint.x,e.clientY-pressPoint.y)<pressPoint.threshold)return;
 dragged=true;
 if(fingers.size>1)cam.z=clamp(cam.z*nd/d,1,256);
 cam.x=a-(nx-M)/cam.z;cam.y=b-(ny-H/2)/cam.z;limitView()
};
function release(e){
 if(!fingers.has(e.pointerId))return;
 fingers.delete(e.pointerId);
 if(pressPoint&&Math.hypot(e.clientX-pressPoint.x,e.clientY-pressPoint.y)>=pressPoint.threshold)dragged=true;
 if(e.type==='pointerup'&&!dragged&&!fingers.size&&shade.hidden&&tray.hidden&&!town.inert){
  const [x,y]=here(e),hit=pressedNote||hitMarks.find(h=>Math.hypot(x-h.x,y-h.y)<9);
  if(placement)privateTap(x,y);
  else if(tapIcon)tapBranch(e);
  else if(hit)readNote(hit);
  else{
   const prop=pressPoint?.prop||hitTestProp(x,y,e.pointerType==='touch'?44:0);
   if(prop)triggerProp(prop);else status()
  }
 }
 if(!fingers.size){pressPoint=pressedNote=null;refreshHover(true)}
}
function cancelGesture(){
 fingers.clear();pressedNote=null;pressPoint=null;
 if(ptr){clearDrag();status('拖动已中断，请重试')}
}
root.addEventListener('pointerdown',e=>{
 releasedSlot=null;
 // Recover even when the previous release happened outside the frame.
 if(e.isPrimary&&(ptr||fingers.size))cancelGesture()
},true);
window.addEventListener('pointermove',e=>{
 mouse=e.pointerType==='mouse'?{clientX:e.clientX,clientY:e.clientY,onTree:e.target===tree}:null;
 refreshHover();
 if(ptr?.id===e.pointerId){
  if(e.pointerType==='mouse'&&e.buttons===0){cancelGesture();return}
  moveIcon(e)
 }else if(fingers.has(e.pointerId))moveScene(e)
},true);
window.addEventListener('pointerup',e=>{
 if(ptr?.id===e.pointerId)finishDrag(e);
 else if(fingers.has(e.pointerId))release(e)
},true);
window.addEventListener('pointercancel',e=>{
 if(ptr?.id===e.pointerId)cancelGesture();else release(e)
},true);
tree.addEventListener('click',e=>{
 if(placement&&!window.PointerEvent&&e.detail)privateTap(...here(e));
 else if(tapIcon&&!ptr&&shade.hidden&&e.detail&&!window.PointerEvent)tapBranch(e)
});
function wheel(e){
 if(ptr||!tray.hidden||!shade.hidden||e.ctrlKey&&e.deltaY===0)return;
 if(cam.z<=1&&e.deltaY>0)return;
 e.preventDefault();const [x,y]=here(e);zoomTo(cam.z*Math.pow(2,-clamp(e.deltaY*(e.deltaMode===1?16:1),-160,160)/194),x,y)
}
tree.addEventListener('wheel',wheel,{passive:false});
root.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(ptr){clearDrag();status()}
 else if(!tray.hidden)basket(false);
 else if(placement)endPlacement(false);
 else if(ghost||tapIcon){domDirty=dirty=true;ghost=null;tapIcon=null;status()}
});
town.addEventListener('pointerleave',()=>{mouse=null;setHover(null)});
window.addEventListener('blur',suspendProps);
window.addEventListener('focus',()=>{propLast=null;lastStroll=0;dirty=true});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)suspendProps();
 else{propLast=null;lastStroll=0;dirty=true}
});
edit.onclick=()=>letter(own);
sizeInput.oninput=()=>{
 const value=sized(sizeInput.valueAsNumber/100);
 $('.sizeLine output').textContent=round(value*100)+'%';
 stamp.style.fontSize=32*visualScale(value)+'px';
 if(draft){draft.size=value;domDirty=dirty=true}
};
function closeDialog(){
 if(saving&&draft)return;
 commons.classList.remove('welcomeNotice');
 shade.hidden=true;draftSource=null;
 for(let el of [tree,propKeys,pin,turntable,townNav,layer,shelf,$('.groupTools'),$('.brand')])el.inert=false;
 for(const el of shade.children)el.hidden=true;
 if(ghost||draft)domDirty=dirty=true;
 ghost=null;draft=null;viewing=null;status();
 prevFocus?.focus({preventScroll:true})
}
function letter(p,fromBasket=false){
 if(!p||!shade.hidden||saving)return;
 ensureDay();
 const day=fromBasket?today:(p.day||today),prior=records[day];
 if(prior?.deleted){status('今日名额已用');return}
 selectDay(day);
 draftSource=prior;draft={...p,day};ghost=null;drawItem(stamp,draft.i);
 activateModal(compose);
 const replacing=fromBasket&&!!prior;
 unpin.hidden=!prior||replacing;
 send.textContent=replacing?'替换今日挂饰':prior?'保存修改':'挂上祝福';
 $('#sn-title').textContent=replacing?'今天已挂过一枚':prior?'修改我的祝福':'写给未谋面的你';
 $('#publishHint').textContent=prior&&!prior.id?'这枚旧版挂饰仅在当前浏览器可见。':replacing?'保存后替换原挂饰，其他访客可查看。':'挂上后，所有访客都能看到祝福、署名和地区，请勿填写隐私信息。';
 sizeInput.value=round(100*(draft.size||1));sizeInput.oninput();
 ink.value=prior?.text||'';nick.value=prior?.name||'';
 // Preserve the original region on older notes until their owner changes it.
 country.querySelector('[data-legacy]')?.remove();
 if(prior?.cc&&!Object.hasOwn(regions,prior.cc)&&regionInfo(prior.cc)){
  const old=new Option('保留原地区（'+regionInfo(prior.cc).name+'）',prior.cc);
  old.dataset.legacy='';country.add(old,1)
 }
 country.value=prior?.cc||'';
 updateBlessing();ink.focus({preventScroll:true})
}
$('#compose .close').onclick=closeDialog;
$('#compose .close').addEventListener('touchend',e=>{
 const t=e.changedTouches[0],b=e.currentTarget.getBoundingClientRect();
 if(e.touches.length||!t||t.clientX<b.left||t.clientX>b.right||t.clientY<b.top||t.clientY>b.bottom)return;
 e.preventDefault();sfx.ui('fold');closeDialog()
},{passive:false});
shade.onpointerdown=e=>{if(e.target===shade&&compose.hidden){e.preventDefault();sfx.ui('fold');closeDialog()}};
shade.onkeydown=e=>{if(e.key==='Escape'){sfx.ui('fold');closeDialog()}if(e.key==='Tab'){let a=Array.from(shade.querySelectorAll('button:not(:disabled),input,select,textarea')).filter(el=>el.offsetWidth>0);if(e.shiftKey&&a[0]===document.activeElement){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&a.at(-1)===document.activeElement){e.preventDefault();a[0].focus()}}};
function updateBlessing(){
 const count=countBody(ink,$('#blessingCount'));
 send.disabled=saving||!count||count>bodyLimit;
 return !send.disabled
}
ink.oninput=updateBlessing;
send.onclick=async()=>{
 if(!draft||!updateBlessing())return;
 ensureDay();
 const day=draft.day,prior=records[day];
 if(prior?.deleted){closeDialog();status('该挂饰已删除');return}
 const item={...draft,text:ink.value.trim(),name:nick.value.trim(),cc:country.value,at:prior?.at||postTime()};
 if(!await writePin(prior?'edit':'place',day,item,draftSource))return;
 lastRemoved=null;arrival=performance.now();choose(own.i,false);closeDialog();drawPin(own);status();persist()
};

// All foreground motion runs in world pixels. Keep the landing points independent
// of the current pose so a jump never changes the depth order.
const propKeys=$('.propKeys'),fortune=$('#fortune'),paper=fortune.firstElementChild;
const bubble={boxId:null,startTime:0,version:0};
const snow={id:'snow',y:214},post={id:'post'},sled={id:'sled',y:251};
const gifts=[
 ['mint',-1,16,13,'#309486',['小猫替你捂热了信封','今晚的月光有猫爪印','请收下雪地里的呼噜声','有人为你留了一盏灯','愿你睡在暖暖的梦里','春天正踩着猫步赶来']],
 ['berry',-1,12,10,'#d93c51',['把今天烤成一块甜饼','给明天多撒一勺糖霜','你的笑藏在饼干罐里','愿你一路都有甜头','零点寄出一枚拥抱','今晚的好运刚刚出炉']],
 ['wine',1,16,13,'#d72945',['热可可还在等你回家','把风雪留在杯子外面','愿你的手心总是暖的','今夜的思念冒着热气','慢慢喝完这一杯冬天','有人记得你爱几分甜']],
 ['violet',1,12,10,'#7257af',['星光已替你盖好邮戳','愿你走的夜路都有光','一颗小星正向你奔来','请把心愿投进银河','零点会有星星来敲门','远方的回信正在闪光']]
].map(([id,side,w,h,color,notes])=>({id,side,w,h,color,notes,index:0,y:h===13?196:202,ground:h===13?209:212}));
const giftHits=[gifts[1],gifts[3],gifts[0],gifts[2]];
const particles=[];
/* Portrait needs a second row of snow between the tree and the fixed toolbar.
   Keep the tree in its original coordinate system so saved pins still line up. */
function squareLayout(w,h){
 const portrait=w<h;
 const height=portrait?(w<345?336:320):280;
 const width=round(w*height/h/2)*2;
 const compact=w<960;
 return {width,height,postX:portrait?35:compact?54:71,
  sledX:width-(portrait?41:compact?53:72),row:portrait?249:251}
}
const phase=(t,a,b)=>clamp((t-a)/(b-a),0,1);
function smooth(t,a,b){const f=phase(t,a,b);return f*f*(3-2*f)}
let propTime=0,propLast=null,hovered=null,mouse=null;
function resetSled(){
 Object.assign(sled,{age:Infinity,offset:0,from:0,float:Infinity,lift:0,ruts:0,span:0,flash:0,taps:[],dust:0})
}
function resetProps(){
 Object.assign(snow,{action:null,next:0,age:0,glasses:0,flash:0,taps:[],blink:4+Math.random()*4});
 Object.assign(post,{age:Infinity,shake:Infinity,reply:0,face:1,blink:2+Math.random()*4,tail:3});
 resetSled();
 for(const g of gifts)Object.assign(g,{state:'closed',age:0,lid:0,pop:0,press:0});
 particles.length=0;propLast=null;lastStroll=0;mouse=null;
 hideFortune();setHover(null);sfx.stop();dirty=true
}
function placeProps(sx,layout){
 snow.x=sx;
 for(const g of gifts)g.x=M+g.side*(narrow?21:33)+(g.h===13?-9:3);
 sled.x=layout.sledX;sled.y=layout.row;
 post.compact=narrow;post.x=layout.postX;post.y=layout.row-2;
 // Rebuild the entire path on rotation, including the exact final perch.
 const [x,y]=perch(),side=post.x<M?-1:1,span=Math.min(M-12,109);
 const near=M+side*span,far=M-side*span,high=Math.max(12,Y-13);
 post.path=[
  [.24,x,y,x-side*19,y-41,near+side*8,127,near,95],
  [.46,near,95,near-side*9,53,M+side*37,high,M,high],
  [.65,M,high,M-side*49,high,far,62,far,101],
  [.8,far,101,far,145,M-side*31,116,M,107],
  [.94,M,107,M+side*46,94,x-side*28,y-67,x-side*10,y-20],
  [1,x-side*10,y-20,x-side*3,y-2,x,y-4,x,y]
 ];
}
function perch(){return [post.x+3,post.y-(post.compact?22:29)]}
function triple(p){
 const t=performance.now();
 p.taps=p.taps.filter(a=>t-a<=1200);p.taps.push(t);
 if(p.taps.length<3)return false;
 p.taps=[];return true
}
function warm(x,y,radius,alpha=.46){
 ctx.save();ctx.globalAlpha*=alpha;shine(x,y,radius,'#ffbb4a');ctx.restore()
}
function burst(x,y,n,type='snow',wind=0){
 if(prefers.matches)return;
 for(let i=0;i<n&&particles.length<72;i++){
  const float=['feather','note','mail','breath'].includes(type);
  const life=float?.85:.32+Math.random()*.42;
  particles.push({x,y,type,life,left:life,vx:wind+(Math.random()-.5)*(float?12:40),
   vy:float?-15-Math.random()*6:-8-Math.random()*27,gravity:float?(type==='feather'?63:9):77,
   color:type==='paper'?palette[i%palette.length]:type==='star'?paint.g:ice})
 }
}
function drawParticles(){
 for(const p of particles){
  const x=round(p.x),y=round(p.y);
  ctx.globalAlpha=Math.min(1,p.left*4);
  switch(p.type){
   case 'star':warm(x,y,5);star(x,y,p.color,1);break;
   case 'mail':warm(x,y,8);sprite('ooooooo/owwwwwo/owrrrwo/owwrwwo/ooooooo',paint,x-3,y-2);break;
   case 'note':sprite('..ooo/..o.y/..o../ooo../oo...',paint,x,y);break;
   case 'feather':sprite('...W/..Ws/.Ww./d...',paint,x+round(sin(p.left*11)*2),y);break;
   case 'breath':ctx.globalAlpha*=.58;oval(x,y,2,1,ice);break;
   default:r(x,y,p.type==='paper'?2:1,1,p.color)
  }
 }
 ctx.globalAlpha=1
}

// Short, original UI sounds. A voice occupies its slot until its release ends.
// Pending starts share the scene clock and are discarded on mute or suspension.
function createSfx(){
 const interactionGain=.16;
 let ac,master,noise,epoch=0;
 const voices=new Set(),queue=[];
 const sounds={
  // Short interface gestures: wood, paper, snow and glass.
  board:[[0,390,205,.085,'triangle'],[.043,730,480,.058,'triangle']],
  chat:[[0,470,825,.104],[.058,915,1060,.075]],
  steps:[[0,830,310,.092,'noise'],[.094,970,390,.087,'noise']],
  page:[[0,2300,510,.12,'noise'],[.023,542,422,.055,'triangle']],
  fold:[[0,510,265,.085,'triangle']],
  basket:[[0,285,540,.09,'triangle'],[.064,731,795,.095]],
  pick:[[0,625,995,.074]],
  zoomIn:[[0,340,590,.09,'triangle']],zoomOut:[[0,575,310,.09,'triangle']],
  home:[[0,680,510,.08],[.055,405,390,.09]],
  like:[[0,710,1160,.10],[.056,1390,1387,.13]],
  sent:[[0,390,1140,.14,'triangle'],[.064,1400,910,.12,'noise']],
  hang:[[0,1050,1045,.31],[.074,1585,1570,.28]],
  erase:[[0,1600,330,.13,'noise'],[.026,350,174,.10]],
  retry:[[0,262,226,.11,'triangle'],[.105,212,185,.095,'triangle']],
  cheer:[[0,410,820,.22,'triangle'],[.2,935,1090,.23]],
  sneeze:[[0,300,474,.33,'triangle']],puff:[[0,1450,620,.24,'noise']],
  throw:[[.34,480,960,.24]],land:[[0,850,370,.16,'noise'],[0,245,127,.14]],
  cool:[[0,880,870,.23],[.08,1320,1318,.27]],
  open:[[.08,535,840,.16,'triangle'],[.22,1070,1060,.32]],
  shut:[[0,480,295,.15,'triangle']],
  bird:[[.04,920,1460,.13],[.19,1150,1750,.16]],
  reply:[[0,1280,1520,.13],[.14,1410,1190,.15]],
  perch:[[0,1450,820,.18],[.17,1050,880,.13]],
  bell:[[0,1250,1248,.28],[.07,1865,1860,.25]],
  slide:[[0,1060,1058,.37],[.08,1590,1585,.35],[.16,1180,540,.57,'noise']],
  float:[880,1100,1320,1760,1320,1100].map((hz,i)=>[i*.16,hz,hz*.999,.42])
 };
 const muted=()=>audio.muted||audio.volume===0||document.hidden||town.inert||prefers.matches;
 function unlock(){
  if(muted())return;
  try{
   if(!ac){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ac=new Audio();master=ac.createGain();master.gain.value=interactionGain;master.connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   }
   if(ac.state!=='running')ac.resume().catch(()=>{});
   master.gain.setTargetAtTime(interactionGain,ac.currentTime,.004)
  }catch{ac=null}
 }
 function stop(){
  epoch++;queue.length=0;
  if(!ac)return;
  const t=ac.currentTime;
  master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);
  master.gain.linearRampToValueAtTime(0,t+.01);
  for(const v of voices)v.stop(t+.01)
 }
 function tone([delay,hz,end,duration,kind='sine'],level=1){
  if(voices.size>=3)return;
  const t=ac.currentTime,g=ac.createGain(),hiss=kind==='noise';
  const voice=hiss?ac.createBufferSource():ac.createOscillator();
  let pitch;
  if(hiss){
   const filter=ac.createBiquadFilter();filter.type='lowpass';pitch=filter.frequency;
   voice.buffer=noise;voice.connect(filter);filter.connect(g)
  }else{
   voice.type=kind;pitch=voice.frequency;voice.connect(g)
  }
  pitch.setValueAtTime(hz,t);pitch.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((hiss?.48:.27)*level,t+.009);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);g.connect(master);
  voices.add(voice);voice.onended=()=>{voices.delete(voice);voice.disconnect();g.disconnect()};
  voice.start(t);voice.stop(t+duration)
 }
 function play(name,token=epoch,level=1){
  if(!ac||muted()||token!==epoch)return -1;
  for(const note of sounds[name]){
   if(!note[0])tone(note,level);
   else if(queue.length<12)queue.push({at:propTime+note[0],note,level})
  }
  return epoch
 }
 function step(){
  if(!queue.length)return;
  if(muted()){stop();return}
  for(let i=queue.length-1;i>=0;i--)if(queue[i].at<=propTime){
   const {note,level}=queue.splice(i,1)[0];tone(note,level)
  }
 }
 audio.addEventListener('volumechange',()=>{if(muted())stop()});
 let lastUI=-Infinity;
 function ui(name){
  const t=performance.now();
  if(muted()||t-lastUI<48)return;
  lastUI=t;unlock();play(name,epoch,.68)
 }
 return {unlock,play,step,stop,ui}
}
const sfx=createSfx();
// Only real controls make a sound. Internal clicks (e.g. hiding the music
// panel before opening a postcard), room syncs and range drags stay quiet.
const buttonSounds={
 'sn-plus':'zoomIn','sn-minus':'zoomOut','sn-reset':'home',mineGo:'home',
 noticeTab:'page',boardTab:'page',mapTab:'page',footSent:'page',footMail:'page',
 more:'basket',trayHide:'fold',pgPrev:'page',pgNext:'page',
 closeList:'fold',returnTree:'fold',inspectBranch:'zoomIn',
 footFirst:'basket',recordNext:'pick',playSong:'pick'
};
root.addEventListener('click',e=>{
 if(!e.isTrusted)return;
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 let sound=buttonSounds[b.id];
 if(b===recordToggle)sound=b.getAttribute('aria-expanded')==='true'?'fold':'board';
 if(b.closest('.tabs'))sound='page';
 if(b.classList.contains('close'))sound='fold';
 if(sound)sfx.ui(sound)
},true);

function tapSnow(){
 if(!snow.glasses&&triple(snow)){
  snow.glasses=6;burst(snow.x,189,3,'star');sfx.play('cool')
 }
 if(snow.action)return;
 snow.flash=.45;
 if(prefers.matches)return;
 snow.action=['cheer','sneeze','throw'][snow.next];snow.next=(snow.next+1)%3;
 snow.age=0;snow.sound=sfx.play(snow.action)
}
function stepSnow(dt){
 const s=snow,a=s.action,t=s.age+=dt;
 s.glasses=Math.max(0,s.glasses-dt);s.flash=Math.max(0,s.flash-dt);
 if((s.blink-=dt)<0)s.blink=4+Math.random()*4;
 if(!a)return;
 const crossed=at=>t>=at&&t-dt<at;
 if(a==='cheer'&&crossed(.88)){
  burst(s.x,213,12);burst(s.x,209,4,'star')
 }
 if(a==='sneeze'&&crossed(.46)){
  burst(s.x+9,195,5,'breath',16);burst(s.x+9,195,10,'snow',23);sfx.play('puff',s.sound)
 }
 if(a==='throw'&&crossed(1.14)){
  burst(s.x+59,215,16);burst(s.x+59,215,6,'star');sfx.play('land',s.sound)
 }
 if(t>={cheer:1.26,sneeze:.98,throw:1.37}[a])s.action=null
}
function snowPose(){
 const {action,age:t,x}=snow;
 const cheer=action==='cheer',sneeze=action==='sneeze',toss=action==='throw';
 const jump=cheer?phase(t,.16,.88):0,wind=toss?smooth(t,0,.34)-smooth(t,.34,.48):0;
 const jolt=sneeze?smooth(t,.4,.5)-smooth(t,.5,.73):0;
 const cock=sneeze&&t<.44?round(-2*smooth(t,0,.33)+.7*sin(61*t)):0;
 const y=214+(cheer&&t<.16||toss&&t<.34?1:0)-round(9*4*jump*(1-jump));
 const hx=x+cock+round(3*jolt-2*wind),hy=y-20+round(2*jolt)+(sneeze&&t>.72&&t<.92?1:0);
 const wave=cheer&&jump>0&&jump<1?round(5+3*sin(t*27)):0;
 const armX=x+13-round(7*wind),armY=y-14-wave-round(7*wind+5*(toss?sin(PI*phase(t,.37,.61)):0));
 return {x,y,hx,hy,armX,armY,wave,cheer,sneeze,toss,jolt,detached:cheer&&t>=.2&&t<1}
}
function topHat(x,y,flip=0,tilt=0){
 // Four stepped silhouettes. The brim is the local origin.
 for(let i=-7;i<=8;i++){
  const offset=round(i*tilt/7);
  for(let j=Math.abs(i)<=5?-7:-1;j<=1;j++){
   const c=j===-3||j===-2?paint.r:j===-6&&i<=-2?'#77507a':wood;
   const u=j+offset;
   if(flip===1)pt(x-u,y+i,c);
   else if(flip===2)pt(x-i,y-u,c);
   else if(flip===3)pt(x+u,y-i,c);
   else pt(x+i,y+u,c)
  }
 }
}
function snowman(p,t){
 const {x,y,hx,hy,armX,armY,wave,cheer,sneeze,toss,jolt,detached}=p,a=snow.age;
 oval(x,214,13,3,'#8388c4');
 if(hovered===snow||snow.flash)warm(x,y-16,23);
 for(const s of [-1,1]){
  const ax=s>0?armX:x-13,ay=s>0?armY:y-14-wave+round(jolt*4);
  line(x+s*6,y-8,ax,ay,wood,2);line(ax,ay,ax,ay-3,wood);pt(ax+s*2,ay-1,wood)
 }
 for(const [cx,cy,size] of [[x,y-8,9],[hx,hy,7]]){
  oval(cx,cy,size,size,'#474774');oval(cx,cy,size-1,size-1,ice2);oval(cx-1,cy-1,size-2,size-2,ice)
 }
 pt(x-2,y-9,wood,2);pt(x-2,y-5,wood,2);
 const flap=round(sin(t*3.4));
 r(x-6,y-15,13,3,paint.R);r(x-4,y-15,9,1,paint.r);
 r(x+2,y-14,3,5,paint.r);r(x+2+flap,y-10,3,3,paint.R);r(x+2+flap,y-9,3,1,paint.y);
 const look=sneeze&&a>.71?1:0;
 for(const d of [-3,3]){
  const u=hx+d,v=hy-3+look;
  if(cheer||jolt>.5){pt(u,v-1,wood);pt(u-1,v,wood);pt(u+1,v,wood)}
  else r(u-1,v,2,t&&snow.blink<.13?1:2,wood);
  r(u-1,hy+1,2,1,paint.p)
 }
 const nx=hx+round(3*jolt);
 r(nx,hy,6,2,'#f57425');pt(nx+6,hy,'#da4c29');r(nx+1,hy,3,1,'#ffb23b');
 if(cheer)sprite('o...o/.ooo.',paint,hx-2,hy+2);
 if(snow.glasses){
  sprite('ooooooooooooo/.onnno.onnno./.ooooo.ooooo./..ooo...ooo..',paint,hx-6,hy-4);
  const gleam=Math.floor((6-snow.glasses)*23);
  if(t&&gleam<10)for(const j of [gleam,gleam-6])if(j>=0&&j<3)pt(hx+(j===gleam?-4:2)+j,hy-3,ice)
 }
 if(!detached)topHat(hx,hy-6-(cheer&&a>1.03&&a<1.13?1:0),0,round(2*jolt));
 if(toss&&a<.46)drawBall(armX,armY-2)
}
function drawBall(x,y){
 oval(x,y,3,3,ice3);oval(x,y,2,2,ice);r(x-1,y+1,3,1,ice2)
}
function snowEffects(p){
 const t=snow.age;
 if(p.detached){
  const f=phase(t,.2,1);
  topHat(p.x+round(2*sin(PI*f)),188-round(19*4*f*(1-f)),round(4*f)%4)
 }
 if(p.toss&&t>=.46&&t<1.14){
  const f=phase(t,.46,1.14);
  drawBall(p.x+13+round(f*46),round(193+22*f-21*4*f*(1-f)))
 }
}

function hideFortune(id){
 if(id&&bubble.boxId!==id)return;
 bubble.version++;bubble.boxId=null;fortune.hidden=true
}
function showFortune(g){
 bubble.boxId=g.id;bubble.startTime=propTime;bubble.version++;
 fortune.hidden=true;paper.firstElementChild.textContent=g.notes[g.index++%g.notes.length]
}
function syncFortune(){
 if(!bubble.boxId)return;
 const age=propTime-bubble.startTime;
 if(age>=4.2||!shade.hidden||!tray.hidden||tapIcon||ptr||town.inert)return hideFortune();
 if(age<.22)return;
 const g=gifts.find(g=>g.id===bubble.boxId);
 const [sx,sy]=screen(g.x+g.w/2,g.y);
 if(sx<0||sx>W||sy<0||sy>H){fortune.hidden=true;return}
 const b=town.getBoundingClientRect(),s=shelf.getBoundingClientRect();
 const x=sx*b.width/W,y=sy*b.height/H,ceiling=Math.min(y-14,s.top-b.top-18);
 const key=[bubble.version,x,y,cam.z,b.width,b.height,ceiling].join('/');
 if(fortune.hidden||key!==bubble.layout){
  bubble.layout=key;
  fortune.hidden=false;
  if(!positionFortune(b,x,y,ceiling)){fortune.hidden=true;return}
 }
 const fade=prefers.matches?1:smooth(age,.22,.42)*(1-smooth(age,4,4.2));
 if(fade!==bubble.opacity){
  bubble.opacity=fade;paper.style.opacity=fade;
  paper.style.transform='translateY('+round((1-fade)*5)+'px)'
 }
}
function positionFortune(b,x,y,ceiling){
 const w=fortune.offsetWidth,h=fortune.offsetHeight;
 if(ceiling<h+7)return false;
 const top=round(Math.max(7,Math.min(ceiling,y-16*cam.z*b.height/H-12)-h));
 const obstacles=[$('.groupTools'),townNav].map(el=>el.getBoundingClientRect());
 let left=0,best=Infinity;
 for(const bias of (narrow?[.5,.8,.2]:[.5])){
  const l=round(clamp(x-w*bias,7,b.width-w-7));
  let score=Math.abs(l+w*.5-x);
  for(const o of obstacles)if(o.bottom>b.top+top&&o.top<b.top+top+h)
   score+=4*Math.max(0,Math.min(l+w,o.right-b.left)-Math.max(l,o.left-b.left));
  if(score<best){best=score;left=l}
 }
 fortune.style.transform='translate('+left+'px,'+top+'px)';
 fortune.style.setProperty('--tail',round(x-left)+'px');
 return true
}
function closeGift(g){
 hideFortune(g.id);
 Object.assign(g,{state:'closing',age:0,fromLid:g.lid,fromPop:g.pop,fromPress:g.press});
 sfx.play('shut',g.sound);
 if(prefers.matches)Object.assign(g,{state:'closed',lid:0,pop:0,press:0})
}
function tapGift(g){
 if(g.state==='closing')return;
 if(g.state!=='closed'){closeGift(g);return}
 g.state=prefers.matches?'display':'press';g.age=0;g.duration=4.5+Math.random();
 if(prefers.matches)g.lid=g.pop=1;
 g.sound=sfx.play('open');showFortune(g)
}
function stepGift(g,dt){
 if(g.state==='closed')return;
 const t=g.age+=dt;
 if(g.state==='display'){
  if(t>=g.duration)closeGift(g);
  return
 }
 if(g.state==='closing'){
  g.pop=g.fromPop*(1-smooth(t,0,.28));g.press=g.fromPress*(1-smooth(t,0,.16));
  g.lid=g.fromLid*(1-smooth(t,.08*g.fromPop,.4));
  if(t>=.4)g.state='closed';
  return
 }
 if(g.state==='press'&&t>=.12){
  g.state='opening';burst(g.x+g.w/2,g.y,8,'paper')
 }
 g.press=sin(PI*phase(t,0,.16));g.lid=smooth(t,.12,.38);
 if(t>=.28){
  g.state='popping';
  const k=phase(t,.28,.65)-1;
  g.pop=1+2.70158*k*k*k+1.70158*k*k
 }
 if(t>=.65){g.state='display';g.age=0}
}
function surprise(g,x,y,t){
 const beat=sin(t*4);
 if(g.id==='mint'){
  sprite('o.......o/obo...obo/opbooobpo/obdddddbo/odwwwwwdo/owwwrwwwo/owwwwwwwo/.ooooooo.',paint,x-4,y-7);
  for(const d of [-2,2])r(x+d-1,y-4,2,t%3>2.82?1:2,paint.o);
  r(x-4,y,2,2,paint.w);r(x+2,y,2,2,paint.w)
 }else if(g.id==='berry'){
  sprite('..oooo.../.oddddo../.oWdWdo../.oddddo../..oWWo.../ooddddo../oddrddo../.ooddoo../..oWWo...',paint,x-4,y-8);
  const h=y-5-round(beat*2);
  line(x+2,y-3,x+4,h,wood,2);pt(x+4,h,paint.d,2);pt(x+4,h,ice)
 }else if(g.id==='wine'){
  sprite('owwwwwwwo../odddddddooo/owrrrrrrowo/owrrrrrro.o/owrrWrrrowo/owrrrrrrooo/.owwwwwo.../..ooooo....',paint,x-5,y-7);
  for(const d of [-2,1])for(let i=0;i<4;i++)pt(x+d+round(sin(i+t*4)),y-9-i,ice)
 }else{
  warm(x,y-5,11,.7+beat*.16);
  sprite('....y..../...ygy.../...ygy.../yyygWgyyy/.ygggggy./..ygggy../..ygggy../.ygy.ygy./.y.....y.',paint,x-4,y-9);
  if(beat>.55)star(x+4,y-8,ice,1)
 }
}
function lidPose(g){
 // Back lids swing left, front lids right so both surprises stay uncovered.
 const dir=g.h===13?-1:1,k=g.lid;
 const shake=g.state==='press'?round(g.press*sin(g.age*64)):0;
 return {x:g.x+shake+round(dir*k*(g.w*.68+3)),y:g.y+round(g.press-7*sin(k*PI)+2*k),
  slope:dir*round(k*3)/5}
}
function drawGift(g,t){
 const {x,y,w,h,color,lid,pop}=g,cx=x+w/2,top=y+round(g.press);
 if(hovered===g)warm(cx,y+4,16);
 r(x,top,w,y+h-top,wood);r(x+1,top+1,w-2,y+h-top-2,color);
 r(x+1,top+1,1,Math.max(1,h-4),'#fff2cc55');
 r(x+Math.floor(w*.4),top,3,y+h-top-1,paint.g);
 if(lid){
  r(x+1,y+1,w-2,2,paint.y);warm(cx,y,15,.64*lid);
  r(x+2,y+1,w-4,1,paint.w)
 }
 if(pop){
  const up=g.state==='display'?round(sin(t*3)):0;
  ctx.save();ctx.beginPath();ctx.rect(x-3,y-22,w+6,24);ctx.clip();
  surprise(g,cx,y+12-round(13*pop)+up,t);ctx.restore()
 }
 const l=lidPose(g);
 for(let i=-1;i<=w;i++){
  const v=l.y+round((i-w/2)*l.slope),u=l.x+i;
  r(u,v,1,4,wood);
  if(i>=0&&i<w)r(u,v+1,1,2,i>=Math.floor(w*.4)&&i<Math.floor(w*.4)+3?paint.g:color)
 }
 sprite('yy...yy/ygyyygy/.dgygd.',paint,l.x+w/2-4,l.y-3)
}

function flying(){return post.age>=.32&&post.age<3.52}
function postShake(){return !prefers.matches&&post.shake<.52?round(2*sin(post.shake*32)*Math.exp(-5*post.shake)):0}
function flightPoint(t){
 const f=phase(t,.32,3.52),path=post.path;
 const i=path.findIndex(p=>f<=p[0]);
 const [end,x,y,a,b,c,d,u,v]=path[i],k=phase(f,i?path[i-1][0]:0,end),h=1-k;
 const bez=(p,q,r,s)=>h*h*h*p+3*h*h*k*q+3*h*k*k*r+k*k*k*s;
 return [bez(x,a,c,u),bez(y,b,d,v)]
}
function tapPost(){
 post.shake=0;
 if(prefers.matches)return;
 const [x,y]=perch();
 burst(x,y,6);
 if(post.age<3.85){
  post.reply=.38;burst(x,y+6,1,'mail');sfx.play('reply')
 }else{
  post.age=0;post.face=post.x<M?1:-1;
  post.sound=sfx.play('bird')
 }
}
function stepBird(dt){
 post.shake+=dt;post.reply=Math.max(0,post.reply-dt);
 if((post.blink-=dt)<0)post.blink=3+Math.random()*5;
 if((post.tail-=dt)<0)post.tail=2+Math.random()*4;
 if(!Number.isFinite(post.age))return;
 const t=post.age+=dt,[x,y]=perch();
 if(t>=.17&&t-dt<.17)burst(x+6,y-9,1,'note',4);
 if(flying()){
  const [u,v]=flightPoint(t),dx=flightPoint(t+.045)[0]-u;
  if(Math.abs(dx)>.8)post.face=Math.sign(dx);
  for(const at of [1.04,1.96,2.86])if(t>=at&&t-dt<at)burst(u,v-3,1,'feather')
 }
 if(t>=3.52&&t-dt<3.52){
  burst(x,y,8);sfx.play('perch',post.sound)
 }
 if(t>=3.85)post.age=Infinity
}
function robin(x,y,face,wing,blink=false,tail=false){
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(face,1);
 if(tail)sprite('oo./.oo/..b',paint,-7,-7);
 else sprite('oobbb/.oocc',paint,-7,-4);
 sprite('....oooo.../...ocdddo../..ocddWodo./..occddddy./..cccwrrro./..obcrrro../...oowwo...',paint,-5,-8);
 if(blink)r(1,-6,2,1,paint.c);
 if(wing===-1||wing===3){
  const lead=wing===3?1:0;
  for(const foot of [-1,2])line(foot,-2,foot+lead,-1,wood)
 }
 if(wing>=0){
  const frames=['oo...../odo..../.odd.../.ocdd../..occdo/...ooow','..ooooooo/oodddccco/.ooocccoo/....ooo..','...oooo./..ocddo./.ocddo../.ocdo.../odo...../oo......','oo...../odo.oo./.oddodo/.ocdddo/..occco/...oowo'];
  sprite(frames[wing],paint,-8,[-12,-6,-5,-12][wing])
 }
 ctx.restore()
}
function drawFlyingBird(){
 if(!flying())return;
 const t=post.age,[x,y]=flightPoint(t);
 const coast=(t>1.15&&t<1.48)||(t>2.13&&t<2.47);
 const wing=t>3.31?3:coast&&!post.reply?1:[0,1,2,1][Math.floor(t*(post.reply?12:10))%4];
 robin(x,y,post.face,wing)
}
function postbox(t){
 const {x,y,compact,age}=post,[px,py]=perch(),shake=postShake();
 const bright=post.shake<.6||hovered===post;
 if(bright)warm(x,y-13,21,.65);
 {
  oval(x+3,y+1,compact?12:19,compact?2:3,'#95a7d7');
  const w=compact?8:10,roof=py+4,u=x+shake;
  r(x-w+2,y-6,2*w-3,7,wood);r(x-w+3,y-5,2*w-6,4,paint.b);
  r(u-w,roof,2*w+1,y-roof-3,wood);r(u-w+1,roof+1,2*w-1,y-roof-6,'#b92548');
  r(u-w+2,roof+2,2*w-6,y-roof-8,'#e83e49');r(u-w+2,roof+3,1,y-roof-10,paint.p);
  r(u-w-1,roof,2*w+3,4,wood);r(u-w,roof-1,2*w,4,paint.r);
  r(u-w-2,py+2,2*w+4,3,ice2);r(u-w,py+1,2*w,3,ice);r(u-6,py,9,2,ice);
  r(u-6,roof+5,12,3,wood);r(u-5,roof+5,10,1,bright?paint.w:'#130f30');r(u-5,roof+8,10,1,paint.p);
  if(bright)warm(u,roof+6,10,.72);
  if(compact)sprite('owwwwwo/wbwwwbw/wwbrbww/owwwwwo',paint,u-4,y-9);
  else sprite('ddddddddddd/dpWWWWWWWpd/dWbWWWWWbWd/dWWbWWWbWWd/dWWWbWbWWWd/dWWWWrWWWWd/dwwwwwwwwwd/ddddddddddd',paint,u-7,y-15);
  r(x-w,y-1,5,2,ice);r(x+w-4,y,5,2,ice2)
 }
 if(!flying()){
  const crouch=(age>.16&&age<.32)||(age>=3.52&&age<3.65);
  robin(px+shake,py+(crouch?1:0),compact?-1:1,-1,t&&post.blink<.14,t&&(post.tail<.28||age>=3.65&&age<3.85))
 }
}

function tapSled(){
 sled.flash=.5;
 if(prefers.matches)return;
 burst(sled.x+sled.offset-34,sled.y-4-sled.lift,4,'star');
 if(sled.float<2.6){sfx.play('bell');return}
 if(triple(sled)){
  sled.float=0;sled.dust=0;sled.sound=sfx.play('float');return
 }
 sled.from=sled.offset;sled.push=sled.age<2.1;
 sled.age=0;sled.sound=sfx.play('slide')
}
function stepSled(dt){
 const s=sled,t=s.age+=dt,f=s.float+=dt;
 s.flash=Math.max(0,s.flash-dt);s.ruts=Math.max(0,s.ruts-dt);
 if(!s.ruts)s.span=0;
 if(t<=2.1){
  const start=s.push?s.from:2,goal=s.push?-20:-18;
  const k=phase(t,s.push?0:.16,.84);
  const kick=1-Math.exp(-5*k)*(cos(k*6)+.84*sin(k*6));
  const brake=sin(PI*phase(t,.61,.94));
  s.offset=t<.16&&!s.push?2*smooth(t,0,.16):
   (start+(goal-start)*kick+brake*1.5)*(1-smooth(t,.88,2.1));
  if(t>.16&&t<.7&&f>=2.6){
   s.ruts=2.5;s.span=Math.max(s.span,-s.offset);
   if(Math.floor(t*19)!==Math.floor((t-dt)*19)){
    burst(s.x+s.offset+19,s.y-2,2,'snow',14);
    if(t<.45)burst(s.x+s.offset+16,s.y-6,1,'star',10)
   }
  }
 }else s.offset=0;
 if(f<2.6){
  s.lift=(9+sin(f*6))*smooth(f,0,.48)*(1-smooth(f,2.08,2.6));
  if((s.dust-=dt)<=0){
   s.dust=.075;
   burst(s.x+s.offset-14+Math.random()*30,s.y+2-s.lift,1,'star',8)
  }
 }else{
  s.lift=0;
  if(f-dt<2.6){burst(s.x,s.y,14);sfx.play('land',s.sound)}
 }
}
const cargo=[[-7,23,16,13,'#8b5fb6'],[4,19,11,10,'#eb6a37'],[-15,17,13,9,'#198479']];
function cargoBounce(i,t){
 const k=phase(sled.age-i*.045,.2,.74);
 return round((4-i)*sin(PI*k)+sled.lift*.16*(1+sin(t*4+i)))
}
function drawCargo(x,y,i,t){
 const [dx,dy,w,h,c]=cargo[i],bounce=cargoBounce(i,t);
 const u=x+dx,v=y-dy-bounce;
 r(u,v,w,h,wood);r(u+1,v+1,w-2,h-2,c);
 r(u-1,v,w+2,4,wood);r(u,v+1,w,2,c);r(u+Math.floor(w*.4),v,3,h-1,paint.g);
 sprite('yy...yy/ygyyygy/.dgygd.',paint,u+w*.5-4,v-3)
}
function sledPose(t){
 const x=sled.x+round(sled.offset),y=sled.y-round(sled.lift);
 const tension=sin(PI*phase(sled.age,0,.66));
 const rope=round(7+sin(t*2)-5*tension-sled.lift*.32);
 return {x,y,rope,tilt:round(sin(PI*phase(sled.age,.52,.82)))}
}
function sleigh(t){
 const {x,y,rope,tilt}=sledPose(t),bright=hovered===sled||sled.flash;
 ctx.globalAlpha=1-sled.lift*.06;oval(x,sled.y+1,27-round(sled.lift*.8),3,'#96a6dc');ctx.globalAlpha=1;
 if(bright)warm(x,y-9,26);
 if(sled.lift)for(let i=-12;i<=12;i+=8)warm(x+i,y+1,8,.34);
 for(const d of [-1,1]){
  line(x+d*10,y-6,x+d*13,y-1,wood,2);
  line(x+d*12,y-5,x+d*14,y-2,paint.d)
 }
 r(x-18,y-1,38,2,wood);r(x-17,y-1,36,1,paint.y);
 line(x-19,y-1,x-23,y-5,wood,2);line(x-22,y-5,x-20,y-6,wood,2);
 r(x+15,y-18-tilt,5,13,wood);r(x+16,y-17-tilt,2,11,paint.r);r(x+14,y-19-tilt,7,2,ice);
 for(let i=0;i<3;i++)drawCargo(x,y,i,t);
 for(let i=-18;i<=20;i++){
  const v=y-10-round(i*tilt/18);
  r(x+i,v,1,8,wood);
  if(i>-18&&i<20){r(x+i,v+1,1,5,paint.R);pt(x+i,v+2,paint.g);pt(x+i,v+5,paint.r)}
 }
 sprite('ooooooooo/owwwwwwwo/owbwwwbwo/owwbrbwwo/owwwwwwwo/ooooooooo',paint,x-4,y-9);
 for(let i=0;i<=16;i++)pt(x-18-i,y-8+round(rope*sin(i*PI/32)),'#9c5461');
 if(bright)warm(x-34,y-8+rope,10,.8);
 sprite('..o../.oyo./.ogo./oyyyo/..d..',paint,x-36,y-10+rope);
 if(t&&t%4.3<.18)star(x+9,y-8,ice,2)
}

function propBlocked(){
 return !shade.hidden||town.inert||!tray.hidden||ptr||tapIcon||fingers.size||document.hidden
}
function hitTestProp(sx,sy,padCss=0){
 if(propBlocked()||sx<0||sy<0||sx>W||sy>H)return null;
 if(hitMarks.some(h=>Math.hypot(sx-h.x,sy-h.y)<9))return null;
 const [x,y]=world(sx,sy),rects=[],targets=[];
 function add(p,l,t,w,h,expand=true){
  rects.push({p,l,t,w,h});
  if(expand)targets.push({p,l,t,w,h})
 }
 const [px,py]=perch(),dx=postShake();
 add(post,post.x+dx-(post.compact?10:12),py,post.compact?20:24,post.y-py+1);
 if(!flying())add(post,px+dx-7,py-8,14,8);
 {
  const a=sledPose(propTime);
  add(sled,a.x-23,a.y-11,44,13);
  for(let i=0;i<cargo.length;i++){
   const [dx,dy,w,h]=cargo[i];
   add(sled,a.x+dx-1,a.y-dy-cargoBounce(i,propTime)-3,w+2,h+3)
  }
  add(sled,a.x+14,a.y-19,7,10,false);
  const ropeY=a.y-8+round(a.rope*sin(clamp(a.x-18-x,0,16)*PI/32));
  add(sled,a.x-37,ropeY-2,20,5,false)
 }
 for(const g of giftHits){
  add(g,g.x,g.y,g.w,g.h);
  const l=lidPose(g);
  add(g,l.x-1,l.y+round((Math.floor(x)-l.x-g.w/2)*l.slope),g.w+2,4,false);
  add(g,l.x+g.w/2-4,l.y-3,8,3,false);
  if(g.pop>.1)add(g,g.x+g.w/2-6,g.y-12*g.pop,12,12*g.pop,false)
 }
 const p=snowPose();
 add(snow,p.x-9,p.y-17,19,19);add(snow,p.hx-8,p.hy-(p.detached?7:13),17,p.detached?14:20);
 add(snow,p.x-14,p.y-17,29,9,false);
 // A quick repeat tap can land on the launch point during a jump.
 if(padCss&&sled.taps.length&&performance.now()-sled.taps.at(-1)<1200)add(sled,sled.x-22,sled.y-21,44,23);
 if(padCss&&snow.taps.length&&performance.now()-snow.taps.at(-1)<1200)add(snow,snow.x-10,snow.y-29,20,30);
 const solid=rects.find(q=>x>=q.l&&x<q.l+q.w&&y>=q.t&&y<q.t+q.h);
 if(solid||!padCss)return solid?.p||null;
 const b=land.getBoundingClientRect(),pxX=cam.z*b.width/W,pxY=cam.z*b.height/H;
 let near=null,best=Infinity;
 for(const q of targets){
  if(q.p===post&&flying()&&y<py)continue;
  const dx=(x-q.l-q.w/2)*pxX,dy=(y-q.t-q.h/2)*pxY;
  if(Math.abs(dx)>Math.max(q.w*pxX,padCss)/2||Math.abs(dy)>Math.max(q.h*pxY,padCss)/2)continue;
  const d=dx*dx+dy*dy;
  if(d<best){near=q.p;best=d}
 }
 return near
}
function setHover(p){
 if(hovered===p)return;
 hovered=p;tree.classList.toggle('prop-hover',!!p);dirty=true
}
function refreshHover(reproject=false){
 if(!mouse||propBlocked()){setHover(null);return}
 if(reproject){
  mouse.onTree=document.elementFromPoint(mouse.clientX,mouse.clientY)===tree;
  mouse.point=null
 }
 if(!mouse.onTree){setHover(null);return}
 mouse.point??=here(mouse);
 setHover(hitTestProp(...mouse.point,0))
}
function triggerProp(p){
 if(!p||propBlocked())return;
 sfx.unlock();
 if(p===snow)tapSnow();
 else if(p===post){tapPost();setTimeout(()=>{if(shade.hidden&&!town.inert&&!placement&&!document.getElementById('postOffice').open)officeUI.home()},430)}
 else if(p===sled)tapSled();
 else tapGift(p);
 dirty=true
}
propKeys.addEventListener('submit',e=>{
 e.preventDefault();
 const id=e.submitter?.dataset.prop;
 triggerProp([snow,post,sled,...gifts].find(p=>p.id===id))
});
function advanceProps(ms){
 const dt=propLast===null?0:clamp((ms-propLast)*.001,0,.05);
 propLast=ms;propTime+=dt;
 if(!dt)return;
 stepSnow(dt);stepBird(dt);stepSled(dt);
 for(const g of gifts)stepGift(g,dt);
 for(let i=particles.length-1;i>=0;i--){
  const p=particles[i];
  if((p.left-=dt)<=0){particles.splice(i,1);continue}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*p.gravity
 }
 sfx.step()
}
function frameDelay(){
 if(cam.z>5)return 125;
 if(prefers.matches)return 60;
 if(snow.action||post.age<3.85||post.shake<.52||sled.age<2.1||sled.float<2.6||
    particles.length||gifts.some(g=>g.state!=='closed'&&g.state!=='display'))return 16;
 if(bubble.boxId||snow.glasses||snow.blink<.22||post.tail<.38||post.blink<.22||
    sled.ruts||gifts.some(g=>g.state==='display')||Math.abs(sin(propTime*3.4))<.65)return 42;
 return 60
}
function drawForeground(crowd,t,showTime=null){
 const night=showTime!==null,pose=snowPose();
 const layer=[snow,...gifts,...crowd];
 function person(p){
  const beat=night?(showTime+p.id*.21+15)%1.37:0;
  const jump=night&&showTime>0&&showTime<11&&beat<.48?round(7*sin(beat/.48*PI)):0;
  ctx.save();ctx.translate(0,-jump);
  drawWalker(p,night?showTime:t);ctx.restore()
 }
 layer.sort((a,b)=>(a.ground??a.y)-(b.ground??b.y));
 for(const p of layer){
  if(p===snow)snowman(pose,t);
  else if(p.ground)drawGift(p,t);
  else if(!p.lane||p.lane<260)person(p)
 }
 postbox(t);
 sleigh(t);
 for(const p of crowd)if(p.lane>=260)person(p);
 if(!night){drawFlyingBird();snowEffects(pose);drawParticles()}
}
function suspendProps(){
 propLast=null;lastStroll=0;mouse=null;setHover(null);sfx.stop();
 snow.taps=[];sled.taps=[];cancelGesture()
}
let reducedMode=prefers.matches;
function syncMotion(){
 if(reducedMode===prefers.matches)return;
 reducedMode=prefers.matches;
 const shown=gifts.filter(g=>g.state!=='closing'&&g.state!=='closed')
  .map(g=>({g,age:g.state==='display'?g.age:0}));
 const current=bubble.boxId,glasses=snow.glasses;
 resetProps();snow.glasses=glasses;
 for(const {g,age} of shown)Object.assign(g,{state:'display',age,pop:1,lid:1});
 if(current&&shown.some(({g})=>g.id===current))bubble.boxId=current
}
prefers.addEventListener('change',syncMotion);

// Keep game coordinates and hit testing independent of physical pixels.
const pixelStage=document.createElement('canvas');
let crispMobile=false;
function layout(){
 const w=town.clientWidth,h=town.clientHeight;if(!w||!h)return;
 if(ready)cancelGesture();
 propLast=null;lastStroll=0;particles.length=0;
 const old=ready&&(cam.z>1||cam.x!==M||cam.y!==H/2)?[...pos(cam.x,cam.y),cam.z]:null;
 const square=squareLayout(w,h);
 short=w<=720||w<h;narrow=w<h;W=square.width;H=square.height;M=W/2;Y=short?39:27;B=narrow?200:204;S=Math.min((M-7)/74,short?1.035:1.10);
 crispMobile=narrow||w<=720||h<=540;
 if(crispMobile){
  setup(pixelStage);
  const ratio=Math.min(window.devicePixelRatio||1,3,Math.sqrt(3600000/(w*h)));
  setup(land,round(w*ratio),round(h*ratio));
  setup(zoomCanvas,land.width,land.height)
 }else{setup(land);setup(zoomCanvas)}
 scenery(square);spruce();measureOrnaments();
 const [x,y]=old?gridToXY(old[0],old[1]):[M,H*.5];cam={x,y,z:old?old[2]:1};limitView();ready=true;frame(performance.now());
}
function winter(t){
 if(!prefers.matches){
  const phase=t%17;
  if(phase>0&&phase<2.6){
   const x=round(narrow?W-26-phase*16:M-82-phase*25),y=round((narrow?46:50)+phase*14);
   ctx.globalAlpha=Math.min(1,phase*3,(2.6-phase)*2);
   for(let i=2;i<=22;i++)pt(x+i,y-round(i*.56),i<8?'#ffe5ae':i<15?'#ffb3a3a8':'#ffb3a34a');
   glow(x,y,9,'#ffbe638c');star(x,y,'#fff5cf',2);ctx.globalAlpha=1
  }
 }
 for(let [x,y,p] of sparks){if(sin(p+t*1.6)>.15)star(x,y,'#ffeecb',sin(p+t*1.6)>.89?2:1)}
 for(let [x,y] of smokes){for(let i=0;i<6;i++){let u=(t*3+i*4)%24;oval(x-u*.5+sin(u*.4),y-u,round(1+u/8),2,'#dbc2ee4d')}}
}
let ownCenter=null;
function decor(total,animate){
 const cycle=!animate?1:arrival?clamp((total-arrival)/1350,0,1):1;
 if(own||reserved.length||!animate||total-began>280){
  if(cam.z<4){
   let j=0;for(let [x,y,c] of lights){
    j++;if(j/lights.length>cycle)continue;
   const wave=animate?.5+.5*sin(j*.96-propTime*2.45):.85;
    ctx.globalAlpha=(.38+.62*wave)*Math.min(1,4-cam.z);
    shine(x,y,6,c);r(x-1,y-1,3,3,c);pt(x,y-1,'#fffac4',2);
    if(wave>.95)star(round(x),round(y),'#ffedbb',2)
   }ctx.globalAlpha=1;
  }
  if(ownCenter&&!ptr?.relocate&&cam.z===1){const [ax,ay]=ownCenter;warm(ax,ay,17,.76);star(ax+8,ay-6,paint.w,1)}
 }
}
const palette=['#ffc43e','#ff5478','#51ffdb','#ff8a3c','#c094ff','#fff098','#5ac1ff'];
function frame(ms){
 if(!ready)return;
 updateCountdown();
 if(ms-seenAt>500){ensureDay();seenAt=ms}
 const reduced=prefers.matches,sec=reduced?0:propTime;
 const [left,top]=screen(0,0);
 const reproject=domDirty;
 if(domDirty){
  town.classList.toggle('lowSky',cam.z===1&&top>12);
  if(placement)updatePlacement();
  markCount=0;layoutPosts();drawWorld();drawLetters(ms);drawPin(draft||own);
  ownCenter=own?pinCenter(own):null;
  if(ghost){const [gx,gy]=pinPosition(ghost);ornament(sel,...world(gx,gy),ghost.size,false,.8,null,ghost.reference)}
  for(let k=markCount;k<marks.length;k++)if(!marks[k].hidden)marks[k].hidden=true;
  domDirty=false
 }
 refreshHover(reproject);
 const display=cam.z>1?zoomCanvas:land;
 ctx=(crispMobile?pixelStage:display).getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.save();ctx.translate(left,top);ctx.scale(cam.z,cam.z);
 ctx.drawImage(bg,-padX,-padY);winter(sec);twinkle(sec,reduced);
 if(cam.z===1)ctx.drawImage(fir,0,0);
 else{
  getProjected();ctx.save();ctx.resetTransform();ctx.drawImage(sceneCache,0,0);ctx.restore()
 }
 decor(reduced?0:ms,!reduced);
 ctx.drawImage(front,-padX,-padY);
 drawTracks();drawForeground(walkers,sec);
 ctx.restore();
 for(let i=0;i<opts.snow;i++){let a=flakes[i];let x=a.x+sin(a.p+sec*.45)*5,y=(a.y+sec*a.s)%(H+8)-4;pt(x,y,i%2?'#fdf8ffac':'#dff4ffe3',a.d)}
 if(crispMobile){
  const out=display.getContext('2d');
  out.imageSmoothingEnabled=false;
  out.drawImage(pixelStage,0,0,display.width,display.height)
 }
 syncFortune();dirty=false;
}
// A separate canvas keeps the show independent of the editable tree and the live room.
function createMidnight(){
 const curtain=$('.midnight'),sky=$('#nightSky'),leave=$('#leaveNight');
 const controls=$('#nightActions'),again=$('#againNight'),back=$('#backToTown');
 const inboxButton=$('#openInbox'),openButton=$('#openMail'),card=$('#nightLetter'),face=$('#mailFace'),postStatus=$('#postStatus');
 const landingTime=13.25,departure=10.75;
 const stampLayer=document.createElement('canvas');
 stampLayer.width=stampLayer.height=168;
 function drawLayer(x,y,scale,angle,alpha,paintLayer){
  const dest=ctx;
  ctx=stampLayer.getContext('2d');
  ctx.clearRect(0,0,168,168);
  ctx.save();ctx.translate(84,84);paintLayer();ctx.restore();
  ctx=dest;
  ctx.save();ctx.translate(round(x),round(y));ctx.rotate(angle);
  ctx.globalAlpha=alpha;ctx.scale(scale,scale);
  ctx.drawImage(stampLayer,-84,-84);ctx.restore()
 }
 const houseNotes=[
  '愿你在新的一年，能把最喜欢的一天，过成再平常不过的一天。',
  '愿你走过的每一场雪，尽头都有一扇为你亮着灯的窗。',
  '新年的第一封信，寄给此刻的你。愿你有说走就走的勇气，也有随时可以回去的家。',
  '愿新的一年里，你喜欢的人常在身边，想做的事有时间慢慢做。'
 ];
 let inbox=null,offered=0;
 events.addEventListener('inbox',e=>{
  inbox=JSON.parse(e.data);
  footLetters=[{year:inbox.year,opened:inbox.opened},...(inbox.archive||[])];
  refreshFootprints();
  inboxButton.hidden=false;
  inboxButton.textContent=inbox.opened?'✉ 我的新年信':'✉ 新年信到了';
  if(show?.year===inbox.year)offered=inbox.year
 });
 const intro=11.6,TAU=2*PI,cream='#fff5c1',gold='#ffb844',rose='#ff5279',mint='#51f7e3';
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const fade=(a,b,t)=>ease((t-a)/(b-a)),mix=(a,b,p)=>a+(b-a)*p;
 const noise=i=>{const v=sin(i*127.1+31.7)*43758.545;return v-Math.floor(v)};
 let show=null,played=0,nextCheck=0;
 function launch(target=0,replay=false,direct=false,mailYear=0){
  if((show&&!replay)||placement||ptr||fingers.size||!shade.hidden||!tray.hidden||saving||draft)return false;
  $('#closeList').click();
  const year=mailYear||(replay&&show?show.year:target?new Date(target+zoneShift).getUTCFullYear():inbox?.year);
  if(!year||year<2027)return false;
  resetProps();frame(performance.now());
  if(inbox?.year===year)offered=year;
  const previous=show?.previous||document.activeElement;
  const fav=own||activePosts().sort((a,b)=>b.at-a.at)[0];
  const ms=performance.now();
  show={target,year,previous,icon:fav?.i||'❤️',start:ms+(direct?-8.95:intro)*1000,paused:document.hidden?ms:null,
    exit:null,last:-Infinity,reduced:prefers.matches&&!replay,width:0,finish:false,ready:false,opening:null,busy:false};
  card.hidden=face.hidden=openButton.hidden=true;postStatus.textContent='';
  curtain.hidden=false;curtain.style.opacity=show.reduced||direct||target&&postTime()-target>-10000?'1':'0';
  controls.hidden=true;leave.hidden=false;
  officeUI?.night(true);town.inert=true;leave.focus({preventScroll:true});
  curtain.setAttribute('aria-label',year+' 跨年烟花');
  return true
 }
 function exitShow(){
  if(!show||show.exit!==null)return;
  show.exit=performance.now();
  show.fadeFrom=Number(curtain.style.opacity);
  frame(show.exit)
 }
 function closeShow(){
  const previous=show.previous;show=null;
  curtain.hidden=true;town.inert=false;officeUI?.night(false);dirty=true;propLast=null;lastStroll=0;
  if(previous&&previous!==document.body&&previous.isConnected)previous.focus({preventScroll:true});
  else tree.focus({preventScroll:true})
 }
 inboxButton.onclick=()=>{if(!tray.hidden)basket(false);launch(0,false,true)};
 leave.onclick=back.onclick=exitShow;again.onclick=()=>launch(0,true);
 function displayLetter(note,kind){
  const info=regionInfo(note.cc);
  $('#mailDate').textContent=show.year+'.01.01';
  $('#mailDate').dateTime=show.year+'-01-01';
  $('#mailText').textContent=note.text;
  $('#mailName').textContent=note.name||'独行的旅人';
  $('#mailKind').textContent=kind;
  $('#mailTitle').textContent=kind==='小镇寄语'?'给远方的你':'给陌生的你';
  $('#mailIcon').textContent=note.i;
  $('#mailPlace').hidden=!info;
  $('#mailFlag').textContent=info?.icon||'';$('#mailRegion').textContent=info?.name||'';
  $('#mailText').scrollTop=0
 }
 async function unseal(){
  if(!show?.ready||show.busy||show.opening!==null||show.exit!==null)return;
  const current=show;
  show.busy=true;
  postStatus.textContent='';
  try{
    const response=await events.request('/letter',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({year:show.year}),signal:AbortSignal.timeout(6000)});
    if(!response.ok)throw new Error('delivery');
    const mail=await response.json();
    const entry=footLetters.find(item=>item.year===mail.year);
    if(entry)entry.opened=true;
    if(show!==current||current.exit!==null)return;
    if(mail.note)displayLetter(mail.note,'新年特递');
    else displayLetter({name:'零点小镇',i:'💌',text:houseNotes[mail.house%houseNotes.length]},'小镇寄语')
   current.opening=performance.now();
   current.last=-Infinity;
   openButton.hidden=true;leave.focus({preventScroll:true})
  }catch{
   if(show===current)postStatus.textContent='暂时没能取到信，请再点一次'
  }finally{current.busy=false}
 }
 openButton.onclick=unseal;
 curtain.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();exitShow()}
  if(e.key==='Tab'){
   e.preventDefault();
   const items=controls.hidden?(openButton.hidden?[leave]:[openButton,leave]):[card,again,back];
   const k=items.indexOf(document.activeElement);
   items[(k+items.length+(e.shiftKey?-1:1))%items.length].focus({preventScroll:true})
  }
 });
 document.addEventListener('visibilitychange',()=>{
  if(!show)return;
  if(document.hidden)show.paused=performance.now();
  else if(show.paused!==null){
   const elapsed=performance.now()-show.paused;
   if(!show.target)show.start+=elapsed;
   if(show.opening!==null)show.opening+=elapsed;
   show.paused=null
  }
 });
 // On New Year's Eve synchronize to Beijing midnight, unless the visitor is busy.
 function schedule(ms){
  if(!hasServerClock||ms<nextCheck||document.hidden)return;
  nextCheck=ms+200;
  const now=postTime(),year=new Date(now+zoneShift).getUTCFullYear();
  let target=Date.UTC(year,0,1)-zoneShift;
  if(now-target>11000)target=Date.UTC(year+1,0,1)-zoneShift;
  if(target!==played&&now>=target-intro*1000&&now<target+11000&&launch(target)){played=target;return}
  if(inbox&&!inbox.opened&&offered!==inbox.year&&ms>began+650)launch(0,false,true)
 }
 function play(ms){
  if(!show)schedule(ms);
  if(!show)return false;
  if(show.exit!==null){
   const k=show.reduced?1:fade(0,470,ms-show.exit);
   curtain.style.opacity=show.fadeFrom*(1-k);
   if(k===1)closeShow();
   return false
  }
  let t=show.target?(postTime()-show.target)/1000:(ms-show.start)/1000;
  if(show.reduced)t=show.target&&t<0?Math.floor(t)+.25:landingTime+.1;
  const age=show.opening===null?-1:show.reduced?3:Math.max(0,(ms-show.opening)/1000);
  if(show.width!==W||show.height!==Y)prepare();
  else if(t-show.last<(show.finish?1/20:1/50)&&t>=show.last)return true;
  show.last=t;
  if(t< -9.9||curtain.style.opacity!=='1')curtain.style.opacity=fade(-intro,-10.18,t);
  const previous=ctx;ctx=sky.getContext('2d');
  render(t,age);ctx=previous;
  if(t>=landingTime&&!show.ready){
   show.ready=true;openButton.hidden=false;
   curtain.setAttribute('aria-label',show.year+' 年，你有一封新年祝福');
   openButton.focus({preventScroll:true})
  }
  if(age>=2.18&&!show.finish){
   show.finish=true;leave.hidden=true;controls.hidden=false;
   curtain.setAttribute('aria-label',show.year+' 年，新年祝福');card.focus({preventScroll:true})
  }
  return true
 }
 function prepare(){
  sky.width=W;sky.height=H;sky.getContext('2d').imageSmoothingEnabled=false;
  face.width=W;face.height=H;face.getContext('2d').imageSmoothingEnabled=false;
  show.width=W;show.height=Y;
  const ornaments=[];
  function add(i,x,y,size=1,mine=false){
   const radius=clamp(size*unit*H/town.clientHeight,2,29);
   ornaments.push({i,x,y,radius,mine,art:emojiRaster(i,24).el})
  }
  for(const p of [...otherPins.values()].slice(0,50).concat(activePosts())){
   add(p.i,...pinCenter(p),visualScale(p.size)/p.reference,p.i===show.icon&&!otherPins.has(p.id))
  }
  show.ornaments=ornaments;show.hero=emojiRaster(show.icon,60).el;
  show.crowd=walkers.map(p=>({...p,face:p.x>M?-1:1,walk:false}));
  show.flecks=motes.map(([x,y,a,b],i)=>({x,y,a,b,seed:noise(i),tone:[cream,gold,'#ff8569','#fff',mint][i%5]}));
  show.shells=choreography();
  show.inscription=lettering(String(show.year));
  // Recover only the original warm window pixels, including partially obscured panes.
  const windows=document.createElement('canvas');windows.width=W;windows.height=H;
  const panes=skyline.getContext('2d').getImageData(0,116,W,70);
  for(let i=0;i<panes.data.length;i+=4){
   const [red,green,blue]=[panes.data[i],panes.data[i+1],panes.data[i+2]];
   if(red<222||green<96||green<blue+24)panes.data[i+3]=0
  }
  windows.getContext('2d').putImageData(panes,0,116);show.windows=windows;
 }
 function gleam(x,y,col,radius,flare=0){
  shine(x,y,radius,col);pt(x,y,cream);
  if(flare)star(round(x),round(y),'#fffad8',flare)
 }
 function snowLight(x,y,size,col,alpha){
  ctx.save();ctx.globalAlpha=clamp(alpha,0,1);
  ctx.translate(round(x),round(y));ctx.scale(1,.22);
  shine(0,0,size,col);ctx.restore()
 }
 function panorama(t,pan,pulse){
  const night=fade(-10.6,-3.2,t),veil=fade(-11,-8.4,t);
  const gradient=ctx.createLinearGradient(0,0,0,pan+1);
  gradient.addColorStop(0,'#080925');gradient.addColorStop(1,'#151639');
  r(0,0,W,pan+2,gradient);
  ctx.save();ctx.translate(0,pan);
  ctx.drawImage(skyline,0,0);
  if(veil<1){ctx.globalAlpha=1-veil;ctx.drawImage(bg,-padX,-padY);ctx.globalAlpha=1}
  winter(t+12);twinkle(t+12,false,veil<.53);
  ctx.restore();
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#0907236e');shade.addColorStop(.48,'#170d45a8');
  shade.addColorStop(.73,'#161441a3');shade.addColorStop(1,'#281652a1');
  ctx.globalAlpha=night;r(0,0,W,H,shade);ctx.globalAlpha=1;
  for(let j=0;j<W*.6;j++){
   const x=noise(j+82)*W,y=noise(j*.67+23)*144+pan*.4-20;
   const power=(.5+.5*sin(j*17+t*(1.3+noise(j)*1.2)))**3;
   ctx.globalAlpha=veil*(.28+power*.66);
   if(j%10===0&&power>.63)gleam(x,y,'#7e70ff',5,1);
   else pt(x,y,j%3?'#f6d7f1':'#7e99ff')
  }
  ctx.globalAlpha=1;
  // Keep warm windows and street lamps visible when the sky darkens.
  ctx.globalAlpha=night*(.37+.58*fade(0,1.38,t));
  ctx.drawImage(show.windows,0,pan);
  for(const s of [-1,1]){
   const lampX=round(M+s*Math.min(M*.78,101)),houseX=round(narrow?M+s*68:s<0?M*.36:W-M*.34);
   ctx.globalAlpha=.64*night;shine(lampX,pan+173,10,gold);
   for(const j of [-1,1])shine(houseX+j*11,pan+167,13,'#ff9239');
   ctx.globalAlpha=.98*night;r(lampX-2,pan+170,5,7,'#ffd17d');r(lampX-1,pan+171,3,5,cream);
   snowLight(lampX,pan+206,20,gold,.46*night)
  }
  ctx.globalAlpha=1;
  if(t>-.03&&t<.7){ctx.globalAlpha=.24*(1-fade(.01,.7,t));r(0,0,W,H,'#ffda95');ctx.globalAlpha=1}
  if(t<1.2)snowLight(M,204+pan,round(S*82),gold,night*(.35+.36*pulse));
  for(const l of show.shells){
   const age=localAge(l,t);if(age<0||age>1.8)continue;
   const bright=(1-fade(.02,1.8,age))*.35;
   snowLight(l.x,203+pan,75,l.color,bright);
   ctx.globalAlpha=bright*.65;shine(l.x,144+pan,92,l.color)
  }
  ctx.globalAlpha=1
 }
 function lanternTree(t,pan,pulse){
  const rise=fade(-1.65,.06,t),energy=fade(-9,-2,t),top=Y+pan,base=B+pan;
  const edge=mix(base+10,top-12,rise);
  if(t<.06){
   ctx.save();ctx.beginPath();ctx.rect(0,0,W,Math.max(0,round(edge)));ctx.clip();
   ctx.drawImage(fir,0,pan);
   for(const [x,y,c] of lights){
    const h=(B-y)/(B-Y),wave=.5+.5*sin(h*11-t*4+x*.04);
    ctx.globalAlpha=.44+.56*wave;
    shine(x,y+pan,energy>.5?9:6,c);
    pt(x,y+pan,c,3);pt(x,y+pan-1,cream,2);
    if(wave>.9&&energy>.3)star(x,y+pan,cream,2)
   }
   ctx.restore();
   // Two currents of light wind up the branches, getting faster on the last beats.
   for(let i=0;i<180;i++){
    const h=i/179,y=base-14-h*(B-Y-14);
    if(y>edge+2)continue;
    const angle=h*TAU*3.65-(t+11)*(1.6+energy*.45);
    const x=M+(1-h)*S*75*cos(angle),v=y+sin(angle)*5;
    const front=sin(angle)>0,peak=(.5+.5*cos(h*21-t*4.9))**4;
    ctx.globalAlpha=energy*(front?.8:.19);
    pt(x,v,front?cream:gold,1);
    if(i%3===0)shine(x,v,front?6:3,gold);
    if(front&&peak>.84&&i%5===0)star(round(x),round(v),cream,2)
   }
   ctx.globalAlpha=1;
  }
  // Each ember starts on a sampled, non-transparent pixel of this exact fir.
  if(t>-6.8&&t<.86){
   const drift=fade(-6.8,-1.5,t);
   for(const p of show.flecks){
    const {x,y,a,b,seed,tone}=p,h=(B-y)/(B-Y);
    const detach=-1.65+1.63*(.72*h+.28*ease(h))-.16*a;
    const k=clamp((t-detach)/(.04+.22*b-detach),0,1);
    if(k>=1)continue;
    if(k===0){
     if(a<drift*.54){
      ctx.globalAlpha=drift*(.37+.63*Math.abs(sin(b*10+t*5)));
      pt(x,y+pan,seed<.6?gold:tone,seed>.91?2:1)
     }
     continue
    }
    const spiral=sin(PI*k),g=ease(k);
    const u=mix(x,M,g)+sin(a*TAU+k*4.2)*spiral*(8+b*24);
    const v=mix(y+pan,top,g)-spiral*(6+18*seed);
    ctx.globalAlpha=.5+.49*b;
    if(seed>.94)shine(u,v,5,gold);
    pt(u,v,seed<.42?cream:tone,b<.25?2:1);
   }
   ctx.globalAlpha=1
  }
  show.ornaments.forEach(({x,y,radius,art,mine},j)=>{
   const lift=-2.22+1.32*(B-y)/(B-Y)-noise(j)*.28;
   const k=fade(lift,.015,t),h=sin(PI*k),a=j*2.39;
   const u=mix(x,M,k)+h*(cos(a+k*2.3)*18+(x-M)*.36);
   const v=mix(y+pan,top,k)-h*(8+11*noise(j+3));
   const d=radius*(1-k)*(.98+.12*energy*pulse);
   ctx.globalAlpha=1-fade(.65,1,k);
   if(k||mine)shine(u,v,10,gold);
   if(d>1)ctx.drawImage(art,round(u-d),round(v-d),round(d*2),round(d*2));
   ctx.globalAlpha=1
  });
  if(t<.36){
   ctx.globalAlpha=fade(-11,-9.6,t)*(1-fade(.03,.35,t));
   shine(M,top,round(9+energy*15+rise*21),gold);
   star(M,top,cream,round(3+2*pulse+rise*5));pt(M-1,top-1,'#ffffff',3);
   ctx.globalAlpha=1
  }
 }
 function count(t,tip,pulse){
  if(t< -10||t>=0)return;
  const value=String(Math.ceil(-t)),scale=t>=-3?4:3,y=round(tip*.45)-1;
  ctx.globalAlpha=fade(-10,-9.82,t)*(1-fade(-.18,0,t));
  shine(M,y,29,'#65255e');
  const w=scale*(value.length*6-1);
  for(let j=0;j<value.length;j++){
   const x=M-w/2+6*j*scale;
   clockGlyphs[value[j]].forEach((mask,k)=>{
    for(let b=0;b<5;b++)if(mask&(16>>b)){
     const v=y-4*scale+k*scale;
     r(x+b*scale,v+2,scale,scale,'#b54e46');
     r(x+b*scale,v,scale,scale,k<5?'#fff8c9':'#ffd573')
    }
   })
  }
  for(const s of [-1,1]){
   const x=M+s*(w*.5+10+4*pulse);
   gleam(x,y,gold,8,2);pt(x+s*7,y,gold);pt(x+s*11,y,'#ec806b')
  }
  ctx.globalAlpha=1
 }
 // Launch times are seconds relative to Beijing midnight. Positions adapt to the sky.
 function choreography(){
  const shots=[],span=Math.min(M,226),wide=M>142;
  function shell(at,side,y,radius,color,kind='peony',launch=true){
   const x=M+span*side,radiusPx=radius*(wide?1:.75),index=shots.length;
   const rays=[],n=kind==='willow'?76:kind==='heart'?95:kind==='crown'?108:56;
   const seed=index*431;
   for(let i=0;i<n;i++){
    const a=TAU*(i+noise(seed+i)*.42)/n,k=noise(seed+i*2.3+42),b=noise(seed+i*3.5+7);
    let speed=.81+.26*b;
    if(kind==='peony'||kind==='crown')speed*=i%4===0?.52:i%3===0?.76:1;
    let dx=cos(a)*speed,dy=sin(a)*speed;
    if(kind==='heart'){
     dx=sin(a)**3;
     dy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16;
    }
    rays.push({dx:dx*radiusPx,dy:dy*radiusPx,
     drag:kind==='willow'?1.85:kind==='heart'?4.2:2.8+k*.7,
     fall:kind==='willow'?13+8*k:kind==='heart'?4:7+6*b,
     duration:kind==='willow'?2.15+.93*b:kind==='heart'?1.48+.2*k:1.12+.8*k,
     tone:i%7===1?'#fffac7':i%4===2?'#ffc368':color,phase:b*TAU});
   }
   shots.push({at,x,y,radiusPx,color,kind,launch,rays,origin:M+side*span*.6})
  }
  const first=Y+53;
  shell(0,0,first,Math.min(94,M*1.09),'#ffbc43','crown',false);
  shell(.14,0,first,50,rose,'peony',false);
  shell(.84,-.64,63,50,mint);
  shell(1.19,.62,78,61,'#ff6994','willow');
  shell(1.97,-.38,39,35,'#ae8dff');
  shell(2.21,0,78,56,'#ff446c','heart');
  shell(2.86,.53,49,36,'#6ecaff');
  shell(3.37,-.76,94,47,'#ff8752','willow');
  shell(3.94,.75,91,46,mint);
  shell(4.55,0,59,77,'#ffbf43','willow');
  shell(5.06,-.63,56,52,'#ff4885');
  shell(5.35,.68,56,54,'#7ddcff');
  shell(6.24,-.83,105,38,mint);
  shell(6.45,.84,109,43,'#ff679b');
  shell(6.92,-.48,43,46,'#ae7dff');
  shell(7.21,.5,42,45,'#ff774c');
  shell(7.66,-.7,80,63,'#ffbd41','willow');
  shell(7.79,.69,74,67,'#ffb448','willow');
  shell(8.24,0,26,47,'#ff5983');
  shell(8.61,-.91,46,43,'#53e8ff');
  shell(8.77,.86,53,44,'#a693ff');
  shell(9.36,-.56,65,42,'#ff7994');
  shell(9.58,.54,84,58,'#69ffe0');
  shell(10.35,-.8,85,51,'#ffa047','willow');
  shell(10.57,.75,54,51,'#ff7198','willow');
  return shots
 }
 function localAge(l,t){
  const age=t-l.at;
  return l.at>=5&&age>5.6?(age+1)%6.6-1:age
 }
 function firework(l,t,pan){
  const a=localAge(l,t);
  if(a< -1||a>3.2)return;
  const {x,y,color,rays,kind}=l;
  if(a<0){
   if(!l.launch)return;
   for(let i=15;i>=0;i--){
    const p=clamp(1+a-i*.016,0,1);
    if(p===0)continue;
    const u=mix(l.origin,x,p)+sin(p*PI)*6;
    const v=mix(186+pan,y,1-(1-p)**1.6);
    ctx.globalAlpha=(1-i/16)*.94;
    if(!i)gleam(u,v,color,8,1);
    else pt(u+sin(i*7+a*14)*i*.14,v,i%4?gold:cream,i<4?2:1)
   }
   ctx.globalAlpha=1;return
  }
  const willow=kind==='willow',heart=kind==='heart';
  const flare=1-fade(.01,.45,a);
  if(flare>0){
   ctx.globalAlpha=.64*flare;shine(x,y,round(l.radiusPx*1.23),color);
   ctx.globalAlpha=flare;gleam(x,y,gold,26,round(9*flare))
  }
  const trail=heart?4:willow?19:13;
  const span=heart?.017:willow?.037:.039;
  for(let j=0;j<rays.length;j++){
   const p=rays[j];
   if(a>p.duration)continue;
   const falloff=1-fade(p.duration*.52,p.duration,a);
   const sparkle=.5+.5*sin(a*16+p.phase*19);
   let px,py;
   for(let k=0;k<=trail;k++){
    const age=a-k*span;
    if(age<=0)break;
    const travel=1-Math.exp(-age*p.drag);
    const u=round(x+p.dx*travel+age*age*.95),v=round(y+p.dy*travel+p.fall*age*age);
    if(k&&u===px&&v===py)continue;
    const intensity=falloff*(1-k/(trail+1))**1.23;
    if(k===0){
     const bright=intensity*(.58+.42*sparkle);
     ctx.globalAlpha=bright;
     if(j%2===0||heart)shine(u,v,heart?5:6,color);
     pt(u,v,p.tone,j%4===0||heart?2:1);
     if(sparkle>.74||a<.27)pt(u,v,'#fff9cc');
     if(sparkle>.95&&j%6===0)star(u,v,cream,1)
    }else{
     ctx.globalAlpha=intensity*(willow?.94:.8);
     if(k<7||willow&&k%3!==0)line(px,py,u,v,p.tone);
     else if(sparkle>.24)pt(u,v,k%2?gold:p.tone)
    }
    px=u;py=v
   }
   if(!heart&&a>.63&&j%6===0){
    for(let n=0;n<4;n++){
     const ang=n*PI/2+p.phase,f=(a-.63)*12;
     ctx.globalAlpha=falloff*sparkle*.9;
     pt(px+cos(ang)*f,py+sin(ang)*f+f*.4,n%2?cream:gold)
    }
   }
  }
  ctx.globalAlpha=1
 }
 function flyingIcons(t){
  if(t<0||t>4.26)return;
  const opening=Y+53;
  if(t<1.84)show.ornaments.slice(0,22).forEach(({art},i)=>{
   const a=i*2.39996,b=noise(i*2.1+1),travel=(1-Math.exp(-t*2.8))*(.5+b*.54);
   const x=M+cos(a)*Math.min(M*.94,97)*travel,y=opening+sin(a)*71*travel+22*t*t;
   const size=fade(0,.31,t)*(1-fade(1+b*.26,1.72,t))*(7+2*b);
   if(size<.5)return;
   ctx.globalAlpha=Math.min(size/4,1);shine(x,y,7,gold);
   ctx.drawImage(art,round(x-size),round(y-size),round(2*size),round(2*size))
  });
  ctx.globalAlpha=1;
  const k=fade(2.16,2.68,t)*(1-fade(3.56,4.18,t));
  if(k>0){
   const d=round((narrow?23:30)*k),y=77+4*(t-2.21)**2;
   ctx.globalAlpha=k;shine(M,y,28,'#ff7847');
   ctx.drawImage(show.hero,M-d,round(y)-d,2*d,2*d);ctx.globalAlpha=1
  }
 }
 // Make a pixel mask once, then draw the gold face and its copper extrusion.
 function lettering(year){
  const digits=[
   [62,127,99,99,99,99,99,99,127,62],[12,28,60,12,12,12,12,12,63,63],
   [62,127,99,3,7,30,60,112,127,127],[126,127,3,3,30,31,3,99,127,62],
   [6,14,30,54,102,102,127,127,6,6],[127,127,96,96,126,127,3,99,127,62],
   [30,62,96,96,126,127,99,99,127,62],[127,127,3,6,12,12,24,24,48,48],
   [62,127,99,99,62,127,99,99,127,62],[62,127,99,99,127,63,3,3,63,62]
  ];
  function relief(mask,scale,thin=false){
   const art=document.createElement('canvas'),w=mask.width*scale,h=mask.height*scale;
   art.width=w+6;art.height=h+9;
   const c=art.getContext('2d'),pixels=mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data;
   const layers=thin?[[0,2,'#3b1035'],[1,1,'#6c253a'],[0,1,'#c55430'],[0,0,'']]:
    [[0,4,'#200d37'],[-2,2,'#341433'],[2,2,'#341433'],[0,-2,'#32132e'],[0,3,'#a53643'],[0,1,'#f67b3a'],[0,0,'']];
   for(const [dx,dy,tone] of layers){
    for(let i=0;i<pixels.length/4;i++){
     if(pixels[i*4+3]<86)continue;
     const x=i%mask.width,y=Math.floor(i/mask.width);
     c.fillStyle=tone||(y<mask.height*.43?'#fff8cb':y<mask.height*.61?'#ffdf75':'#ffb435');
     c.fillRect(3+x*scale+dx,3+y*scale+dy,scale,scale);
     if(!tone&&!thin&&!(pixels[(i-mask.width)*4+3]>85)){
      c.fillStyle='#fffdea';c.fillRect(3+x*scale,3+y*scale,scale,1)
     }
    }
   }
   return art
  }
  const mask=document.createElement('canvas'),c=mask.getContext('2d');
  mask.width=33;mask.height=10;
  Array.from(year).forEach((d,j)=>digits[d].forEach((row,y)=>{
   for(let k=0;k<7;k++)if(row&(64>>k))c.fillRect(round(j*8.65)+k,y,1,1)
  }));
  const numbers=relief(mask,clamp(Math.floor(W*.8/33),3,6));
  // 新年快乐, hand-pixelled so the four characters stay legible on small screens.
  mask.width=72;mask.height=15;
  const han=[
   ['...#.........##','....#.....###..','########.#.....','..#...#..#.....','..#..#...#.....','########.######','...##....#..#..','...##....#..#..','########.#..#..','...##....#..#..','.#.###...#..#..','.#.##.#..#..#..','#..##..##...#..','...##...#...#..','..###..#....#..'],
   ['...##..........','...#...........','..############.','..#.....##.....','.#......##.....','#.......##.....','..###########..','..##....##.....','..##....##.....','..##....##.....','###############','........##.....','........##.....','........##.....','........##.....'],
   ['..#.....##.....','..#.....##.....','..#.....##.....','..#..########..','#.##....##.##..','#.###...##.##..','#.#.#...##.##..','#.#.....##.##..','..#.###########','..#.....##.....','..#....####....','..#....#..##...','..#...##...##..','..#..##.....##.','..###........##'],
   ['..........###..','....######.....','..##...........','..#............','..#....##......','..#....##......','..#....##......','.#############.','.......##......','....#..##.#....','...##..##..##..','..##...##...##.','.##....##....##','.......##......','.....####......']
  ];
  han.forEach((rows,i)=>rows.forEach((row,y)=>Array.from(row).forEach((p,x)=>{
   if(p==='#')c.fillRect(i*19+x,y,1,1)
  })));
  const greeting=relief(mask,M>132?2:1,true);
  const points=[],data=numbers.getContext('2d').getImageData(0,0,numbers.width,numbers.height).data;
  for(let j=0;j<data.length/4;j+=2)if(data[4*j]>220&&noise(j)>.55)points.push([j%numbers.width,Math.floor(j/numbers.width),noise(j+.89)]);
  return {numbers,greeting,points}
 }
 function wishes(t){
  if(t<3.72)return;
  const {numbers,greeting,points}=show.inscription;
  const x=round(M-numbers.width*.5),y=round(76-numbers.height*.5),ty=y+numbers.height+3;
  const remain=1-fade(departure,departure+1.62,t);
  const write=fade(4.45,5.39,t)*remain,reveal=fade(5.25,6.22,t)*remain;
  if(t<5.8){
   for(const [dx,dy,k] of points){
    const f=fade(3.72+.72*k,4.7+.72*k,t);
    if(f<=0)continue;
    const u=mix(M,x+dx,f)+sin(k*23)*sin(f*PI)*M*.27;
    const v=mix(221,y+dy,f)-sin(f*PI)*(40+70*k);
    ctx.globalAlpha=(1-fade(5.18,5.76,t))*.95;
    if(k>.95)shine(u,v,5,gold);
    pt(u,v,k>.48?cream:gold,k>.92?2:1)
   }
   ctx.globalAlpha=1
  }
  if(write<=0)return;
  ctx.globalAlpha=write*.8;shine(M,78,81,'#32113f');
  ctx.globalAlpha=write;
  ctx.drawImage(numbers,x,y+round(4*(1-write)));
  for(let j=0;j<6;j++){
   const t0=(t*1.2+j*.35)%2.1;
   if(t0>.55)continue;
   const sx=x+round((.05+(j*.37)%.88)*numbers.width),sy=y+round((j%2?.89:.07)*numbers.height);
   ctx.globalAlpha=write*sin(PI*t0/.55);gleam(sx,sy,gold,7,2)
  }
  ctx.globalAlpha=reveal;
  const gy=ty+round(9*(1-reveal));
  ctx.drawImage(greeting,round(M-greeting.width/2),gy);
  for(const side of [-1,1]){
   const ax=M+side*round(greeting.width/2+8),ay=gy+round(greeting.height/2)-1;
   gleam(ax,ay,gold,6,2);
   for(let i=6;i<Math.min(22,M*.1);i++)pt(ax+side*i,ay,i<11?gold:'#cf6850')
  }
  ctx.globalAlpha=1
 }
 function smallMail(t){
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const n=10-j*3,wy=-5+j*3;
    for(let i=0;i<n;i++){
     const lift=round(i*(.28+.19*sin(t*4)));
     r(side*(17+i),wy-lift,1,2,j===0?'#fff4ba':'#ffbb5e')
    }
   }
  }
  ctx.drawImage($('#sn-logo'),-16,-11)
 }
 function wing(s,t,k){
  ctx.save();ctx.scale(s,1);ctx.translate(48,-4);ctx.rotate(-.06-.15*sin(5.1*t)-.63*k);
  for(let j=2;j>=0;j--){
   const length=26-5*j;
   for(let x=0;x<length;x++){
    const taper=Math.pow(x/length,1.65),y=round(-6+8*j-taper*(13-2*j)),h=round(10-7*taper);
    r(x,y,1,h+3,'#49223d');r(x,y,1,h+1,'#ec9252');
    if(x<length-1)r(x,y+1,1,h-1,j===2?'#ffce78':'#fff2bb');
    if(x<length-3)r(x,y+1,1,2,'#fffedd')
   }
  }
  ctx.restore()
 }
 function flap(open){
  const tilt=cos(open*PI),height=round(39*Math.abs(tilt)),dir=tilt<0?-1:1;
  for(let i=0;i<=height;i++){
   const half=round(48*(1-i/(height||1))),y=-29+i*dir;
   r(-half-2,y,half*2+5,1,dir>0?'#a4503f':'#6b3041');
   if(half>0)r(-half,y,half*2+1,1,dir>0?'#fff1bd':'#bc5847');
   if(half>2)r(2-half,y,half*2-3,1,dir>0?'#fff9dc':'#f0a963');
   if(dir<0&&half>5)r(5-half,y,half*2-9,1,'#db7747')
  }
  if(dir>0){
   r(-47,-29,95,2,'#fffef2');
   if(tilt>.25)for(let x=-41;x<=41;x+=4)pt(x,-25,'#e4b373')
  }
 }
 function pocket(){
  // The front triangles mask the paper as it slides up out of the envelope.
  for(let x=-48;x<=48;x++){
   const upper=round(7-Math.abs(x)*.75),lower=round(-3+Math.abs(x)*.64);
   r(x,upper,1,30-upper,'#af5641');
   r(x,upper+2,1,28-upper,x<0?'#ffe5a5':'#ffd98d');
   r(x,lower,1,30-lower,'#cc7e4a');
   r(x,lower+1,1,29-lower,'#ffecb9')
  }
  r(-50,-29,2,60,'#f4b86a');r(49,-29,2,60,'#ed9c57');
  r(-49,29,99,2,'#d78141');r(-49,22,99,6,'#fff5ce');
  for(let x=-47;x<46;x+=12)for(let j=0;j<4;j++){
   r(x-j+2,23+j,5,1,'#dd4745');r(x-j+8,23+j,5,1,'#4882b9')
  }
  r(-48,27,97,1,'#f0b465');r(-48,21,97,1,'#f0b465')
 }
 function seal(t,age){
  if(age>.56)return;
  const pop=fade(0,.21,age),lift=fade(.16,.55,age),k=(1+.14*pop)*(1-lift);
  const beat=.5+.5*sin(t*3.9);
  ctx.save();ctx.translate(0,6-15*lift);ctx.scale(k,k);ctx.rotate(lift*.42);
  oval(0,2,12,11,'#823345');oval(0,0,12,11,'#8e253b');oval(0,-1,11,10,'#ff7b53');
  oval(0,0,10,9,'#e23940');oval(0,0,9,8,'#a6203b');oval(0,1,8,7,'#ef3e43');
  sprite('.111...111./11111.11111/11111111111/11111111111/.111111111./..1111111../...11111.../....111..../.....1.....',
   {1:beat>.56?'#fff8ce':'#ffda89'},-5,-3);
  star(-8,-7,cream,beat>.77?2:1);ctx.restore()
 }
 function mailPose(t,age){
  const start=round(76-show.inscription.numbers.height/2)-11;
  const p=fade(departure,landingTime,t),swirl=sin(PI*p),float=sin(t*2.8)*1.6;
  const size=Math.min(1.23,(M-5)/77),shrink=fade(1.2,2.04,age);
  const scale=mix(.302,size,fade(.04,.86,p))*(1+.06*sin(PI*fade(.68,1,p)));
  const x=M+swirl*cos(p*PI*1.55)*Math.min(M*.46,64,Math.max(0,M-78*scale));
  const y=mix(start+sin(t*2)*1.5,140+float*(1-fade(0,.4,age)),p)+sin(2*PI*p)*5+shrink*194;
  return {x,y,scale,p,angle:swirl*(.24*cos(2*PI*p)+.04)}
 }
 function placePaper(age,y,scale){
  if(age<.7||age>=2.2&&show.finish)return;
  card.hidden=false;
  const px=town.clientHeight/H,zoom=90*scale*px/card.offsetWidth;
  const pull=fade(.7,1.56,age),settle=fade(1.26,2.16,age);
  const ratio=mix(zoom,1,settle);
  const middle=mix(mix(151+card.offsetHeight*zoom/px/2,99,pull),H*.46,settle);
  const cut=Math.max(0,card.offsetHeight/2-(y+23*scale-middle)*px/ratio);
  card.style.transform='translate(-50%,-50%) translateY('+((middle-H*.46)*px)+'px) scale('+ratio+') rotate('+(-2.6*sin(PI*settle))+'deg)';
  card.style.clipPath=cut>0?'inset(-12px -14px '+cut+'px)':'none';
  card.style.opacity=String(fade(.7,.92,age))
 }
 function mail(t,age){
  if(t<5.25)return;
  const {x,y,scale,p,angle}=mailPose(t,age);
  const intro=fade(5.25,6.22,t),detail=fade(.04,.35,p),opening=fade(.29,1.03,age);
  if(p>0){
   const dim=fade(.08,.77,p);
   ctx.globalAlpha=dim*(.52+.18*fade(.3,1.66,age));r(0,0,W,H,'#120e34');
   ctx.globalAlpha=dim*.39;shine(M,135,95,'#a94c67');
   for(let j=0;j<36;j++){
    const a=j*2.4,rad=33+noise(j+1)*71,f=noise(j+.2)*TAU;
    const u=M+cos(a)*rad*Math.min(1.39,W/178),v=137+sin(a)*rad+4*sin(t+f);
    ctx.globalAlpha=dim*(.47+.42*cos(t*2.5+f));
    if(j%4===0)gleam(u,v,gold,6,1);else pt(u,v,j%2?gold:cream)
   }
   if(p<1)for(let j=1;j<=24;j++){
    const q=mailPose(t-j*.041,-1),v=q.y+6*sin(j*23);
    ctx.globalAlpha=(1-j/25)*sin(PI*p);
    gleam(q.x+noise(j)*12-6,v,gold,5,j%5===0?1:0)
   }
   ctx.globalAlpha=1
  }
  if(age>=2.16){face.hidden=true;placePaper(age,y,scale);return}
  ctx.save();ctx.translate(round(x),round(y));ctx.rotate(angle);
  if(detail<1){
   ctx.globalAlpha=intro*(1-detail);
   const factor=scale/.302;ctx.save();ctx.scale(factor,factor);smallMail(t);ctx.restore()
  }
  ctx.restore();ctx.globalAlpha=1;
  if(!detail)return;
  drawLayer(x,y,scale,angle,detail,()=>{
   if(age<.65){
    ctx.save();ctx.globalAlpha*=1-fade(.1,.65,age);
    wing(-1,t,opening);wing(1,t,opening);ctx.restore()
   }
   r(-50,-32,101,67,'#381532');r(-52,-30,105,62,'#381532');
   r(-49,-30,99,62,'#b3563c');r(-48,-28,97,56,'#9e413d');
   if(opening>=.5)flap(opening)
  });
  placePaper(age,y,scale);
  const skyCtx=ctx;face.hidden=false;ctx=face.getContext('2d');ctx.clearRect(0,0,W,H);
  drawLayer(x,y,scale,angle,detail,()=>{
   pocket();
   if(opening<.5)flap(opening);
   seal(t,age);
   if(age>0&&age<1){
    for(let j=0;j<20;j++){
     const a=j*2.4,rad=12+age*(18+noise(j)*34);
     ctx.globalAlpha=sin(PI*age);gleam(rad*cos(a),rad*sin(a)-age*17,gold,5,j%3?1:2)
    }
   }
  });
  ctx=skyCtx
 }
 function render(t,age=-1){
  const pan=round(43*fade(-11.55,-7.85,t)+10*fade(-3,-.1,t)-19*fade(3.6,9.8,t));
  const pulse=(1-(t-Math.floor(t)))**3;
  panorama(t,pan,pulse);
  if(t<.9)lanternTree(t,pan,pulse);
  count(t,Y+pan,pulse);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,pan+160);ctx.clip();
  for(const shot of show.shells)firework(shot,t,pan);
  ctx.restore();
  flyingIcons(t);
  if(t>.65){
   // Gold embers drift into the square after the opening shell.
   const strength=fade(.65,2.35,t);
   for(let i=0;i<56;i++){
    const f=((t-.65)*(.16+noise(i)*.12)+noise(2*i+3))%1;
    const x=M+(noise(i+3)-.5)*Math.min(W,304)+sin(i+t*1.8)*4;
    const y=pan+71+f*139;
    ctx.globalAlpha=strength*sin(f*PI)*(.6+.4*sin(i*27+t*5));
    if(i%4===0)gleam(x,y,gold,4,i%8===0?1:0);else pt(x,y,i%2?gold:cream)
   }
   ctx.globalAlpha=1
  }
  ctx.save();ctx.translate(0,pan);
  ctx.drawImage(front,-padX,-padY);
  drawForeground(show.crowd,0,t);
  ctx.restore();
  for(let i=0;i<flakes.length;i++){
   const flake=flakes[i],x=flake.x+sin(flake.p+t*.43)*5,y=(flake.y+(t+12)*flake.s+pan)%(H+8)-4;
   ctx.globalAlpha=(y<146?.42:.87)*(i%2?.95:.65);
   pt(x,y,'#fffbef',flake.d)
  }
  ctx.globalAlpha=1;
  wishes(t);mail(t,age)
 }
 return {play,read:year=>launch(0,false,true,year)}
}
const midnight=createMidnight();
let last=0,nextFrame=0;
function tick(ms){
 if(!root.isConnected)return;
 if(document.hidden){requestAnimationFrame(tick);return}
 syncMotion();
 if(midnight.play(ms)){updateCountdown();requestAnimationFrame(tick);return}
 // Integrate once per animation tick, independently of raster throttling.
 if(!town.inert){advanceProps(ms);updateWalkers(ms,prefers.matches)}
 const delay=frameDelay();
 if(dirty||ms>=nextFrame||ms-last>=delay){
  nextFrame=(dirty||nextFrame<ms-delay||nextFrame>ms?ms:nextFrame)+delay;
  frame(ms);last=ms
 }
 if(vinyl.dirty||ms-vinyl.last>32)paintDeck(ms,prefers.matches);
 requestAnimationFrame(tick)
}
resetProps();layout();
officeUI=mountOffice({
 guest:events.key, sound:n=>sfx.ui(n),
 pins(arr,id){officePins=arr;officeTarget=id;domDirty=dirty=true},
 focus(p){
  if(!shade.hidden)closeDialog();
  if(!tray.hidden)basket(false);
  const [x,y]=pinCenter(p),z=clamp(2.85*p.reference/Math.max(.35,p.size),2.8,256);
  cam={x,y:y+H*.04/z,z};limitView();status();domDirty=dirty=true
 },
 reset(){zoomTo(1)},
 draft(){
  if(!draft||saving)return;
  const point={...draft},text=ink.value,name=nick.value;
  closeDialog();return {point,text,name}
 },
 place:startPlacement,placing:()=>!!placement
});
new ResizeObserver(layout).observe(town);
requestAnimationFrame(tick);
})();
