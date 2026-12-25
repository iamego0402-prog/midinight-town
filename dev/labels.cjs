// Optional build step. Only process authorized local files matching the public media manifest.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const catalog=require('../app/media.json'),playlist=require('../app/playlist.json');
async function main(){
 const folder=path.resolve(process.env.MUSIC_DIR||'local-music'),labels={};
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true});
 try{
  const page=await browser.newPage();
  for(const {cover} of playlist){
   const key=catalog[cover].sha256,file=path.join(folder,path.basename(cover));
   if(labels[key]||!fs.existsSync(file))continue;
   const data=fs.readFileSync(file);
   if(crypto.createHash('sha256').update(data).digest('hex')!==key)throw Error('Unexpected cover: '+cover);
   labels[key]=await page.evaluate(async src=>{
    const img=new Image();img.src=src;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d'),s=Math.min(img.width,img.height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,96,96);
    return canvas.toDataURL('image/webp',.8)
   },'data:image/'+(cover.endsWith('.png')?'png':'jpeg')+';base64,'+data.toString('base64'))
  }
 }finally{await browser.close()}
 fs.mkdirSync('outputs',{recursive:true});
 fs.writeFileSync('outputs/disc-labels.json',JSON.stringify(labels));
 console.log('Local labels:',Object.keys(labels).length,'of',playlist.length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
