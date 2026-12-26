const fs=require('fs'),assert=require('assert/strict')
const Reef=Function('DurableObject',fs.readFileSync('src/worker.js','utf8').replace(/^import .*$/m,'').replace('export default','const entry=').replace('export class','class')+';return Reef')(class{})
let now=1000,alarm,socks=[]
Date.now=()=>now
const store=new Map()
const ctx={storage:{put:async data=>{for(const [k,v] of Object.entries(data))store.set(k,v)},get:async k=>Array.isArray(k)?new Map(k.map(id=>[id,store.get(id)])):store.get(k),getAlarm:async()=>alarm??null,setAlarm:async t=>alarm=t},getWebSockets:()=>socks,blockConcurrencyWhile:f=>f()}
const reef=new Reef(ctx,{})
const msg=(w,path,body={})=>reef.webSocketMessage(w,JSON.stringify({path,body,q:1}))
async function login(name){
 const w={readyState:1,serializeAttachment(d){this.data=d},send(s){this.last=JSON.parse(s)},close(c,r){this.reason=r;this.readyState=3}}
 socks.push(w);await msg(w,'/login',{name});return w
}
;(async()=>{
 await new Promise(resolve=>setImmediate(resolve));const a=await login('A'),b=await login('B')
 assert.equal(alarm,301000)
 now+=299000;await msg(b,'/activity',{age:0});await reef.alarm();assert.equal(reef.users.size,2)
 now+=1000;await reef.alarm();assert.match(a.reason,/inactivity/);assert.equal(reef.users.size,1)
 await msg(b,'/restart',{confirm:true});assert.equal(b.last.status,403)
 const c=await login('A');reef.users.get(c).owner=true
 const state={zone:'sea_world',p:[55,9,10],i:0,style:Array(5).fill('#fffaaa'),angle:0}
 await msg(b,'/joins');assert.equal(b.last.status,403)
 await msg(b,'/state',{...state,tilt:.63,swim:true,fast:true});assert.equal(b.data.state.tilt,.63);assert.equal(b.data.state.fast,true)
 now+=200;await msg(b,'/state',{...state,tilt:55,fast:true});assert.equal(b.data.state.tilt,1.25);assert.equal(b.data.state.fast,false)
 now+=200;await msg(b,'/state',state);assert.equal(b.data.state.tilt,0)
 await msg(b,'/state',{bye:true});now+=200;await msg(b,'/state',state)
 await msg(c,'/joins');assert.equal(c.last.value.total,1);assert.equal(c.last.value.rows[0].name,'B')
 assert.deepEqual(Object.keys(c.last.value.rows[0]).sort(),['at','name','seq'])
 for(let n=0;n<505;n++){
  const guest=await login('Fish'+n)
  await msg(guest,'/state',state);reef.drop(guest)
 }
 let before,all=[]
 do{
  await msg(c,'/joins',{before})
  const page=c.last.value
  assert.equal(page.total,506)
  all.push(...page.rows);before=page.rows.at(-1)?.seq
  if(!page.more)break
 }while(all.length<600)
 assert.equal(all.length,500);assert.equal(all[0].name,'Fish504');assert.equal(all.at(-1).name,'Fish5')
 assert.equal(store.size,501)
 console.log('Join counter, pagination and retention passed')
 reef.bans.add('banned');await msg(c,'/restart',{confirm:true})
 assert.equal(reef.users.size,0);assert(reef.bans.has('banned'))
 for(const w of [b,c]){assert.match(w.reason,/restarted/);assert.equal(w.data,null)}
 await login('A');assert.equal(reef.users.size,1);console.log('Expiry, activity, permissions, restart, bans and reconnect passed')
})()

