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
 const mover=await login('A');assert.equal(reef.users.size,1);
 const close=await login('Near'),mid=await login('Mid'),far=await login('Far'),legacy=await login('Old')
 for(const [w,x] of [[mover,0],[close,10],[mid,25],[far,45],[legacy,45]]){
  await msg(w,'/state',{...state,p:[x,0,0],motion:w===legacy?1:2})
  w.packets=[];w.send=raw=>w.packets.push(JSON.parse(raw))
 }
 const listeners=[close,mid,far,legacy]
 const clear=()=>listeners.forEach(w=>w.packets.length=0)
 const move=(z,flags=1)=>msg(mover,'/m',[0,0,z,1.235,.123,flags])
 clear()
 for(let n=0;n<100;n++){now+=100;await move(n/100)}
 assert.deepEqual(listeners.map(w=>w.packets.length),[100,50,20,20])
 assert(legacy.packets.every(p=>p.data.name==='A'))
 const bytes=p=>Buffer.byteLength(JSON.stringify(p))
 const mean=w=>w.packets.reduce((n,p)=>n+bytes(p),0)/w.packets.length
 console.log('10s packet counts',listeners.map(w=>w.packets.length),'compact bytes',mean(close),'full bytes',mean(legacy))
 clear();now+=10;await move(.99,0)
 assert(listeners.every(w=>w.packets.length===1));clear()
 now+=20;await move(1,3)
 assert(listeners.every(w=>w.packets.length===1));clear()
 await msg(mover,'/state',{...state,motion:2,msg:'hello'})
 assert(listeners.every(w=>w.packets[0].data.msg==='hello'));clear()
 now+=100;await move(300);assert(listeners.every(w=>!w.packets.length))
 now+=100;await msg(far,'/state',{...state,motion:2,p:[1,0,0]});clear()
 for(let n=0;n<10;n++){now+=100;await move(n/100)}
 assert.equal(far.packets.length,10)
 await msg(mover,'/state',{bye:true});clear()
 now+=100;await move(1);assert(listeners.every(w=>!w.packets.length))
 console.log('Adaptive movement, legacy compatibility, stop, sprint, chat and distance changes passed')
 console.log('Expiry, activity, permissions, restart, bans and reconnect passed')
})()

