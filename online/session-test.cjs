const fs=require('fs'),assert=require('assert/strict')
const Reef=Function('DurableObject',fs.readFileSync('src/worker.js','utf8').replace(/^import .*$/m,'').replace('export default','const entry=').replace('export class','class')+';return Reef')(class{})
let now=1000,alarm,socks=[]
Date.now=()=>now
const ctx={storage:{get:async()=>[],getAlarm:async()=>alarm??null,setAlarm:async t=>alarm=t},getWebSockets:()=>socks,blockConcurrencyWhile:f=>f()}
const reef=new Reef(ctx,{})
const msg=(w,path,body={})=>reef.webSocketMessage(w,JSON.stringify({path,body,q:1}))
async function login(name){
 const w={readyState:1,serializeAttachment(d){this.data=d},send(s){this.last=JSON.parse(s)},close(c,r){this.reason=r;this.readyState=3}}
 socks.push(w);await msg(w,'/login',{name});return w
}
;(async()=>{
 await Promise.resolve();const a=await login('A'),b=await login('B')
 assert.equal(alarm,301000)
 now+=299000;await msg(b,'/activity',{age:0});await reef.alarm();assert.equal(reef.users.size,2)
 now+=1000;await reef.alarm();assert.match(a.reason,/inactivity/);assert.equal(reef.users.size,1)
 await msg(b,'/restart',{confirm:true});assert.equal(b.last.status,403)
 const c=await login('A');reef.users.get(c).owner=true
 reef.bans.add('banned');await msg(c,'/restart',{confirm:true})
 assert.equal(reef.users.size,0);assert(reef.bans.has('banned'))
 for(const w of [b,c]){assert.match(w.reason,/restarted/);assert.equal(w.data,null)}
 await login('A');assert.equal(reef.users.size,1);console.log('Expiry, activity, permissions, restart, bans and reconnect passed')
})()

