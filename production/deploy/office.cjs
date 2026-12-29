'use strict';
const {randomBytes,createHash}=require('node:crypto');
const {checkFields,createLimiter}=require('./guard.cjs');
const deadline=Date.parse('2027-01-01T00:00:00+08:00');
const emoji=/^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u;
function check(ok,message='请求不正确',status=400){if(!ok)throw Object.assign(Error(message),{status})}
function field(s,max){
 check(typeof s==='string'&&s.trim()&&Array.from(s.trim()).length<=max&&!/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]|https?:|www\.|[\w-]+\.[a-z]{2,}/iu.test(s),'请核对字数，不要填写网址或控制字符。');
 return s.trim()
}
function mark(p){
 check(p&&typeof p.i==='string'&&p.i.length<=48&&emoji.test(p.i),'请选择一枚表情');
 const {i,u,v,size,reference,ox,oy}=p;
 check([u,v,size,reference,ox,oy].every(Number.isFinite)&&u>=-70&&u<=1550&&v>=-60&&v<=1640&&size>=.05&&size<=1&&reference>=1&&reference<=256&&Math.abs(ox)<=1&&Math.abs(oy)<=1,'请重新选择树枝');
 return JSON.stringify({i,u,v,size,reference,ox,oy})
}
function letterFields(b){
 const to=field(b.to,12),from=field(b.from,12),body=field(b.text,300);
 const issue=checkFields(from,body,to);
 check(!issue,issue,422);
 return [to,from,body]
}
module.exports=(db,{demo=false,clock=Date.now,allowSubmission=createLimiter()}={})=>{
 const run=(s,...p)=>db.prepare(s).run(...p),one=(s,...p)=>db.prepare(s).get(...p),all=(s,...p)=>db.prepare(s).all(...p);
 const columns='id,owner,created,unlock,recipient,sender,pin,rev';
 const missing='没有找到这封信，可能已撤回或链接不完整。';
 return (secret,b)=>{
  try{
   check(typeof secret==='string'&&/^[a-f0-9]{64}$/.test(secret),'请重新打开小镇',401);
   check(b&&typeof b.op==='string');
   const now=clock(),day=new Date(now+28800000).toISOString().slice(0,10);
   const key=createHash('sha256').update(secret).digest('hex');
   let guest=one('SELECT id,created FROM visitors WHERE visitor_key=?',key);
   if(!guest){
    run('INSERT INTO visitors(visitor_key,created,seen) VALUES(?,?,?)',key,now,now);guest=one('SELECT id,created FROM visitors WHERE visitor_key=?',key)
   }
   check(now-guest.created<2592000000,'访客身份过期，请重新打开小镇',401);
   const user=guest.id;
   const ok=(data={})=>({status:200,data:{now,demo,deadline,...data}});
   const meta=r=>({id:r.id,pin:JSON.parse(r.pin),created:r.created,unlock:r.unlock,to:r.recipient,from:r.sender,rev:r.rev,locked:now<r.unlock});
   const remaining=()=>Math.max(0,3-one('SELECT COUNT(*) n FROM sealed_letters WHERE owner=? AND day=?',user,day).n);
   const {op}=b;
   if(op==='tree'){
    const pins=all('SELECT id,pin FROM sealed_letters WHERE withdrawn=0 ORDER BY id DESC LIMIT 500').map(r=>({id:r.id,...JSON.parse(r.pin)}));
    return ok({pins})
   }
   if(op==='box'){
    const sent=all('SELECT '+columns+',ticket FROM sealed_letters WHERE owner=? AND withdrawn=0 ORDER BY id DESC LIMIT 100',user).map(r=>({...meta(r),ticket:r.ticket}));
    const saved=all('SELECT '+columns+',ticket FROM sealed_letters WHERE withdrawn=0 AND id IN (SELECT letter FROM sealed_saved WHERE guest=?) ORDER BY id DESC LIMIT 100',user).map(r=>({...meta(r),ticket:r.ticket}));
    return ok({sent,saved,remaining:remaining()})
   }
   if(op==='send'||op==='edit')check(allowSubmission(user,now),'提交太频繁，请稍后再试',429);
   if(op==='send'){
    check(demo||now<deadline,'本季投递已结束，仍可拆阅来信。',409);
    check(remaining()>0,'今日的三枚邮票都用完了，明天再来吧。',429);
    const ticket=randomBytes(32).toString('base64url');
    const r=one('INSERT INTO sealed_letters(owner,ticket,day,created,unlock,pin,recipient,sender,body) VALUES(?,?,?,?,?,?,?,?,?) RETURNING '+columns,user,ticket,day,now,demo?now+60000:deadline,mark(b.pin),...letterFields(b));
    return ok({...meta(r),ticket})
   }
   if(['edit','withdraw','draft'].includes(op)){
    check(Number.isSafeInteger(b.id));
    const r=one('SELECT '+columns+' FROM sealed_letters WHERE id=? AND owner=? AND withdrawn=0',b.id,user);
    check(r,missing,404);check(now<r.unlock,'已到开信时间，信件已经定稿。',409);
    if(op==='draft')return ok({...meta(r),text:one('SELECT body FROM sealed_letters WHERE id=?',r.id).body});
    check(r.rev===b.rev,'信件已修改，请重新打开。',409);
    if(op==='withdraw'){
     run("UPDATE sealed_letters SET withdrawn=1,body='',sender='',recipient='',ticket=?,rev=rev+1 WHERE id=?",randomBytes(32).toString('hex'),r.id);
     return ok()
    }
    const changed=one('UPDATE sealed_letters SET recipient=?,sender=?,body=?,pin=?,rev=rev+1 WHERE id=? RETURNING '+columns+',ticket',...letterFields(b),b.pin===undefined?r.pin:mark(b.pin),r.id);
    return ok({...meta(changed),ticket:changed.ticket})
   }
   check(typeof b.ticket==='string'&&/^[A-Za-z0-9_-]{43}$/.test(b.ticket),missing,404);
   const r=one('SELECT '+columns+' FROM sealed_letters WHERE ticket=? AND withdrawn=0',b.ticket);
   check(r,missing,404);
   if(op==='save')run('INSERT OR IGNORE INTO sealed_saved VALUES(?,?,?)',user,r.id,now);
   if(op==='unsave')run('DELETE FROM sealed_saved WHERE guest=? AND letter=?',user,r.id);
   if(op==='flag'){run('INSERT OR IGNORE INTO sealed_flags VALUES(?,?,?)',user,r.id,now);return ok()}
   if(op==='open'){
    check(now>=r.unlock,'还没到开信时间',423);
    return ok({...meta(r),text:one('SELECT body FROM sealed_letters WHERE id=? AND unlock<=?',r.id,now).body})
   }
   check(['peek','save','unsave'].includes(op));
   return ok({...meta(r),saved:!!one('SELECT 1 FROM sealed_saved WHERE guest=? AND letter=?',user,r.id)})
  }catch(e){if(!e.status)throw e;return {status:e.status,data:{error:e.message}}}
 }
};
