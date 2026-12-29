import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function client(fetch) {
 const timers=new Map(),window=new EventTarget()
 const document=Object.assign(new EventTarget(),{hidden:false,getElementById:()=>null,querySelector:()=>null})
 const room=runInNewContext(readFileSync(new URL('./pages/room.js',import.meta.url),'utf8')+'\nwinterConnection',{
  fetch,window,document,performance,EventTarget,MessageEvent,AbortController,AbortSignal,crypto,
  setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}
 })
 return {room,window,delay:()=>[...timers.values()][0]}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const snapshot=()=>Response.json({room:{online:7,messages:[],likes:[]},pins:[],mail:[{text:'hi'}],now:Date.now()})
test('early response waits for scene and is consumed once',async()=>{
 let calls=0
 const {room,delay}=client(async()=>{calls++;return snapshot()})
 await tick()
 const seen=[]
 for(const key of ['tree','inbox'])room.addEventListener(key,()=>seen.push(key))
 room.onmessage=e=>seen.push(JSON.parse(e.data).online)
 await room.update()
 assert.equal(calls,1)
 room.attach()
 await tick()
 assert.deepEqual(seen,['tree','inbox',7])
 assert.equal(delay(),4000)
})
test('transient failures back off, then normal polling resumes',async()=>{
 let count=0
 const {room,delay}=client(async()=>{if(++count<4)throw Error();return snapshot()})
 room.attach()
 await tick()
 for(const base of [1000,2000,4000]){
  assert.ok(delay()>=base&&delay()<base+500)
  await room.update()
 }
 assert.equal(delay(),4000)
})
test('offline cancels stale read and online schedules immediate refresh',async()=>{
 let signal
 const {room,window,delay}=client(async(_,opts)=>{signal=opts.signal;return snapshot()})
 window.dispatchEvent(new Event('offline'))
 room.attach()
 await tick()
 assert.ok(signal.aborted)
 assert.equal(room.tree,undefined)
 window.dispatchEvent(new Event('online'))
 assert.equal(delay(),0)
})
