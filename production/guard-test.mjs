import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import guard from './deploy/guard.cjs'
import office from './deploy/office.cjs'

const secret=()=>randomBytes(32).toString('hex')
const marker={i:'🎄',u:120,v:100,ox:0,oy:0,size:1,reference:40}

function testRules(){
  for(const sample of ['祝你新年快乐！','希望明年能赚到钱','妈妈教我用微信','今晚一起打游戏吧','我不想活了，想找个人聊聊','👨‍👩‍👧‍👧','🌟','我收到了新年红包','新年快乐。中国加油','祝你2027年平安']){
    assert.equal(guard.checkFields('小雪',sample),null,sample)
  }
  for(const sample of ['加 微\u200b 信','Ｖ Ｘ：aBC_123','加 群 123456','刷.单 返 利','日赚５００','我 要 砍 死 你','你去死吧','加V领取福利','我要杀你','abc @ example . org','example。ＣＯＭ','例子.中国','１３８ ００００ ００００','\u200b\u200d']){
    assert.ok(guard.checkFields('',sample),sample)
  }
  assert.notEqual(guard.fingerprint('🎁'),guard.fingerprint('🎇'))
  const chat=guard.createChatGuard()
  chat(1,0,'未写入')
  chat(1,0,'未写入').sent()
  assert.match(chat(1,1499,'第二条').error,/稍后/)
  for(let i=1;i<8;i++)chat(1,i*1500,'消息'+i).sent()
  assert.match(chat(1,59999,'第九条').error,/发言太快/)
  chat(1,60000,'未写入').sent()
  const allow=guard.createLimiter()
  for(let i=0;i<20;i++)assert.equal(allow(1,0),true)
  assert.equal(allow(1,59999),false)
  assert.equal(allow(2,59999),true)
  assert.equal(allow(1,60000),true)
}

function testLetters(){
  // A fixed clock keeps delivery tests valid after the seasonal deadline.
  const db=new DatabaseSync(':memory:')
  try{
    for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
      db.exec(readFileSync('drizzle/'+file,'utf8'))
    }
    const send=office(db,{clock:()=>Date.parse('2026-12-26T12:00:00+08:00')})
    const key=secret()
    const letter={op:'send',to:'阿星',from:'小雪',text:'到家给我打电话 13800000000',pin:marker}
    for(const bad of [{to:'刷单返利'},{from:'加微信'},{text:'把验证码发给我'}]){
      assert.equal(send(key,{...letter,...bad}).status,422)
    }
    assert.equal(send(key,{op:'box'}).data.remaining,3)
    const saved=send(key,letter)
    assert.equal(saved.status,200)
    const {id,rev,ticket}=saved.data
    assert.equal(send(key,{...letter,op:'edit',id,rev,text:'我要杀了你'}).status,422)
    assert.equal(send(key,{op:'draft',id}).data.text,letter.text)
    assert.equal(send(secret(),{op:'flag',ticket}).status,200)
    assert.equal(send(key,{op:'withdraw',id,rev}).status,200)
  }finally{db.close()}
}

export async function testGuard(origin,sql){
  assert.equal(new URL(origin).hostname,'127.0.0.1')
  testRules()
  testLetters()
  const key=secret(),other=secret()
  async function api(path,data,status=200,guest=key){
    const response=await fetch(origin+'/api/'+path,{
      method:data?'POST':'GET',headers:{'X-Winter-Guest':guest,'Content-Type':'application/json'},
      body:JSON.stringify(data),redirect:'error'
    })
    const result=await response.json()
    assert.equal(response.status,status,path+' '+JSON.stringify(result))
    if(status>=400)assert.ok(result.error)
    return result
  }
  const {now}=await api('room')
  const day=new Date(now+28800000).toISOString().slice(0,10)
  const item={...marker,text:'愿你平安 🎄',name:'小雪',cc:''}
  await api('ornament',{op:'place',day,item:{...item,name:'加 微 信'}},422)
  const {pin}=await api('ornament',{op:'place',day,item})
  const edit={op:'edit',id:pin.id,rev:pin.rev,item:{...item,text:'刷单返利'}}
  await api('ornament',edit,422)
  assert.equal((await api('room')).pins[0].text,item.text)
  const removed=await api('ornament',{...edit,op:'remove'})
  const undo={...edit,op:'undo',rev:removed.pin.rev}
  await api('ornament',undo,422)
  await api('ornament',{...undo,item})
  // Four simultaneous placements compete for the two remaining slots.
  const responses=await Promise.all([1,2,3,4].map(i=>fetch(origin+'/api/ornament',{
    method:'POST',redirect:'error',headers:{'X-Winter-Guest':key,'Content-Type':'application/json'},
    body:JSON.stringify({op:'place',day,item:{...item,text:'祝福'+i}})
  })))
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,200,409,409])
  await Promise.all(responses.map(r=>r.json()))
  const pins=(await api('room')).pins
  assert.equal(pins.length,3)
  assert.equal(new Set(pins.map(p=>p.id)).size,3)
  const second=pins[1]
  const changed=await api('ornament',{op:'edit',id:second.id,rev:second.rev,item:{...item,text:'单独修改'}})
  const gone=await api('ornament',{op:'remove',id:second.id,rev:changed.pin.rev})
  await api('ornament',{op:'place',day,item},409)
  await api('ornament',{op:'undo',id:second.id,rev:gone.pin.rev,item:changed.pin})
  assert.deepEqual((await api('room')).pins.map(p=>p.text),[pins[0].text,'单独修改',pins[2].text])
  console.log('Three slots, concurrent capacity, independent edit and undo OK')
  await api('say',{text:'加ＶＸ：abc123'},422)
  await api('say',{text:'你好',name:'日赚1000'},422)
  await api('say',{text:'我 明 天 要 砍 死 你'},422)
  await api('say',{text:'新年快乐！'})
  assert.match((await api('say',{text:'新 年 快 乐。'},429)).error,/重复发送/)
  assert.equal(sql.prepare('SELECT count(*) n FROM messages').get().n,1)
  await api('room',undefined,200,other)
  await api('say',{text:'新年快乐！'},200,other)
  // Feedback can quote the original abuse for the administrator.
  await api('feedback',{text:'有人在刷单返利'})
  for(let i=0;i<20;i++)await api('say',{text:'刷单返利'},i<19?422:429,other)
  await api('postoffice',{op:'edit'},429,other)
  await api('room',undefined,200,other)
  console.log('Guard rules, public API, letters, edits, undo and throttling OK')
}
