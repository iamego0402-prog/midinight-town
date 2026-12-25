const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const site=path.resolve(__dirname,'..'),sqlite=new DatabaseSync(':memory:');
const migrations=path.join(site,'drizzle');
for(const file of fs.readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()){
 sqlite.exec(fs.readFileSync(path.join(migrations,file),'utf8'))
}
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
function seed(){
 const now=Date.now(),day=new Date(now+28800000).toISOString().slice(0,10);
 const samples=[
  ['雪梨','⛄','CN-23','愿明年也有人陪你看第一场雪。',740,310],
  ['阿松','🎁','CN-51','把今天的好心情寄给你。',520,890],
  ['','💌','OTHER','愿你一路都有灯光。',970,1070]
 ];
 samples.forEach(([name,i,cc,text,u,v],k)=>{
  const id=k+1,at=now-(3-k)*1000;
  sqlite.prepare('INSERT INTO visitors VALUES(?,?,?,?)').run(id,'demo-'+id,at,at);
  sqlite.prepare('INSERT INTO ornaments(visitor,day,created,payload) VALUES(?,?,?,?)').run(id,day,at,JSON.stringify({i,name,cc,text,u,v,ox:0,oy:0,size:1,reference:1}));
  sqlite.prepare('INSERT INTO messages(visitor,name,icon,text,at) VALUES(?,?,?,?,?)').run(id,name||'独行的旅人',i,['小镇下雪啦！','树上的礼物是谁挂的？','新年快乐！'][k],at)
 });
 sqlite.exec('INSERT INTO pin_votes VALUES(2,1),(3,1),(1,2)')
}
module.exports={DB,site,sqlite,seed};
