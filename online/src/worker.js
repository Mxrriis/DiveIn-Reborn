import {DurableObject} from 'cloudflare:workers'
export default {
 fetch(req,env){
  if(new URL(req.url).pathname!='/connect'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==new URL(req.url).origin)return new Response('Not found',{status:404})
  return env.REEF.getByName('DiveIn').fetch(req)
 }
}
const key=s=>s.normalize('NFKC').replace(/[\p{Cf}\p{Mn}\s]/gu,'').toLowerCase()
const send=(ws,data)=>{if(ws.readyState===1)try{ws.send(JSON.stringify(data))}catch{}}
export class Reef extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.env=env;this.ctx=ctx;this.users=new Map();this.retired=new WeakSet();this.delivery=new WeakMap()
  for(const w of ctx.getWebSockets()){const d=w.deserializeAttachment();if(d)this.users.set(w,d)}
  ctx.blockConcurrencyWhile(async()=>{this.bans=new Set(await ctx.storage.get('bans')||[]);this.joinTotal=Number(await ctx.storage.get('joinTotal'))||0})
 }
 fetch(){
  if(this.ctx.getWebSockets().length>=80)return new Response('Busy',{status:503})
  const [a,b]=Object.values(new WebSocketPair())
  this.ctx.acceptWebSocket(b)
  return new Response(null,{status:101,webSocket:a})
 }
 async alarm(){
  const now=Date.now()
  let next=Infinity
  for(const [w,u] of this.users){
   if(!u.expires)continue
   if(u.expires<=now)this.drop(w,'You were logged out after 5 minutes of inactivity.')
   else next=Math.min(next,u.expires)
  }
  if(Number.isFinite(next))await this.ctx.storage.setAlarm(next)
 }
 broadcast(data,except){
  for(const w of this.users.keys())if(w!==except)send(w,{data})
 }
 drop(w,reason='Disconnected'){
  const u=this.users.get(w)
  if(u){this.users.delete(w);this.broadcast({id:u.id,bye:true});w.serializeAttachment(null)}
  try{w.close(4000,reason)}catch{}
 }
 webSocketClose(w){this.drop(w)}
 webSocketError(w){this.drop(w)}
 // Permit short bursts for input transitions, with a bounded sustained rate.
 allowMotion(w,now){
  this.budgets??=new WeakMap()
  const b=this.budgets.get(w)||{at:now,left:8}
  b.left=Math.min(8,b.left+Math.max(0,now-b.at)*.014);b.at=now
  this.budgets.set(w,b)
  if(b.left<1)return false
  b.left--;return true
 }
 async webSocketMessage(w,raw){
  if(this.retired.has(w))return
  if(typeof raw!=='string'||raw.length>1800)return this.drop(w)
  let m;try{m=JSON.parse(raw)}catch{return this.drop(w)}
  if(!m||typeof m.body!=='object'||!m.body)return this.drop(w)
  const {path,body:d,q}=m,now=Date.now(),u=this.users.get(w)
  const reply=(value,status=200)=>send(w,{q,value,status})
  if(!u){
   if(path!='/login'||typeof d.name!=='string')return this.drop(w)
   const name=d.name.normalize('NFKC').trim(),k=key(name),owner=k==='mxrris'
   const deny=(s,code=403)=>{reply(s,code);this.drop(w)}
   if(!k||name.length>18||/[\p{C}]/u.test(name))return deny('Invalid name.')
   if(this.bans.has(k))return deny('Name banned.')
   if(owner){
    if(!this.env.OWNER_DIGEST)return deny('Owner access is disabled.')
    if(this.lastCheck&&now-this.lastCheck<1500)return deny('Please wait two seconds.')
    this.lastCheck=now
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(d.password)))
    if(!crypto.subtle.timingSafeEqual(new TextEncoder().encode(btoa(String.fromCharCode(...new Uint8Array(bytes)))),new TextEncoder().encode(this.env.OWNER_DIGEST)))return deny('Incorrect owner password.')
   }
   if(this.retired.has(w))return
   for(const [sock,s] of this.users)if(s.k===k){if(!owner)return deny('Name is in use.');this.drop(sock,'Signed in elsewhere')}
   if(this.users.size>=60)return deny('Server full (60/60). Please try again later.')
   const s={name:owner?'Mxrris':name,k,id:crypto.randomUUID(),owner,expires:now+300000}
   this.users.set(w,s);w.serializeAttachment(s)
   if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(s.expires)
   for(const other of this.users.values())if(other.state&&!other.hidden)send(w,{data:other.state})
   return reply({name:s.name,id:s.id,owner,motion:2,token:s.id})
  }
  if(now>=u.expires)return this.drop(w,'You were logged out after 5 minutes of inactivity.')
  if(path==='/activity'){
   if(Number.isFinite(d.age)&&d.age>=0&&d.age<300000){
    u.expires=Math.max(u.expires||0,now+300000-d.age)
    w.serializeAttachment(u)
   }
   return
  }
  if(path==='/logout')return this.drop(w)
  if(path==='/whisper'){
   if(!u.state||u.hidden||u.muted>now||now-u.chat<900)return reply('Cannot send right now.',429)
   const msg=typeof d.text==='string'?d.text.trim().slice(0,160):''
   if(!msg||typeof d.target!=='string'||d.target.length>40)return reply('Check the name and message.',400)
   const pair=[...this.users].find(([sock,s])=>s.state&&!s.hidden&&s.k===key(d.target)&&s!==u)
   if(!pair)return reply('Player unavailable.',404)
   u.chat=now;w.serializeAttachment(u)
   send(pair[0],{whisper:{name:u.name,msg}})
   return reply(pair[1].name)
  }
  if(path==='/report'){
   if(!u.state||now-u.report<30000)return reply('Please wait before reporting again.',429)
   const suspect=[...this.users.values()].find(s=>s.id===d.target&&s.state&&!s.hidden&&s!==u)
   const reason=typeof d.reason==='string'?d.reason.trim().slice(0,150):''
   if(!suspect||!reason)return reply('Player unavailable or missing reason.',400)
   const admins=[...this.users].filter(([sock,s])=>s.owner&&s.state)
   if(!admins.length)return reply('No admin is online. Block or mute this player for now.',404)
   for(const [sock] of admins)send(sock,{notice:'Report from '+u.name+' about '+suspect.name+' — '+reason})
   u.report=now;w.serializeAttachment(u);return reply('Report sent to online admin.')
  }

  if(path==='/m'){
   const prev=u.state
   if(!u.compact||!prev||!Array.isArray(d)||d.length!==6||!d.every(Number.isFinite))return
   const [x,y,z,angle,tilt,flags]=d
   if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>=250||Math.abs(tilt)>1.25||!Number.isInteger(flags)||flags<0||flags>31)return
   const swim=!!(flags&1),fast=swim&&!!(flags&2),typing=!!(flags&4)&&!(u.muted>now),afk=!!(flags&8)
   const change=swim!==prev.swim||fast!==prev.fast||typing!==prev.typing||afk!==prev.afk
   const flush=!!(flags&16)&&!swim
   if(!change&&!flush&&now-u.last<55)return
   if(!this.allowMotion(w,now))return
   u.last=now
   const next=u.state={...prev,p:[x,y,z],angle,tilt,swim,fast,typing,afk}
   w.serializeAttachment(u)
   if(u.hidden)return
   let deadlines=this.delivery.get(w)
   if(!deadlines){deadlines=new WeakMap();this.delivery.set(w,deadlines)}
   const packet=JSON.stringify({m:[u.id,x,y,z,angle,tilt,+swim+2*fast+4*typing+8*afk]})
   for(const [sock,viewer] of this.users){
    if(sock===w||!viewer.state||sock.readyState!==1)continue
    const p=viewer.state.p
    // Coordinates travel in original map units. Labels use the scaled world.
    const dist2=((x-p[0])**2+(y-p[1])**2+(z-p[2])**2)*1.56**2
    const period=dist2<625?100:dist2<3600?200:500
    const last=deadlines.get(sock)
    if(!change&&!flush&&last!==undefined&&now-last<period-30)continue
    deadlines.set(sock,now)
    try{sock.send(viewer.compact?packet:JSON.stringify({data:next}))}catch{}
   }
   return
  }
  if(path==='/state'){
   if(d.bye){delete u.state;w.serializeAttachment(u);return this.broadcast({id:u.id,bye:true},w)}
   if(d.zone!=='sea_world'||!Array.isArray(d.p)||d.p.length!==3||!d.p.every(x=>Number.isFinite(x)&&Math.abs(x)<250)||!Number.isFinite(d.angle)||!Number.isInteger(d.i)||d.i<0||d.i>5||!Array.isArray(d.style)||d.style.length!==5||!d.style.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)))return
   if(!d.msg&&!this.allowMotion(w,now))return
   u.last=now
   let msg=typeof d.msg==='string'?d.msg.trim().slice(0,96):''
   if(msg){
    if(u.muted>now)return send(w,{notice:'Muted for '+Math.ceil((u.muted-now)/1000)+'s.'})
    if(now-u.chat<900)return send(w,{notice:'Please slow down.'})
    u.chat=now;send(w,{echo:msg})
   }
   if(!u.state)for(const other of this.users.values())if(other.state&&!other.hidden&&other!==u)send(w,{data:other.state})
   const look=typeof d.look==='string'&&/^[0-5][0-3][0-3][a-f0-9]{12}$/i.test(d.look)?d.look:'00065ff68000000'
   // Record only the first valid world entry on a connection. Keep a bounded ring.
   if(!u.counted){
    u.counted=true
    const seq=++this.joinTotal
    this.ctx.storage.put({joinTotal:seq,['join:'+seq%500]:{seq,name:u.name,at:now}})
   }
   u.compact=d.motion===2
   u.state={look,typing:d.typing===true&&!msg&&!(u.muted>now),afk:d.afk===true,id:u.id,name:u.name,owner:u.owner,i:d.i,zone:d.zone,eye:Number.isInteger(d.eye)&&d.eye>=0&&d.eye<17?d.eye:0,style:d.style,p:d.p,angle:d.angle,tilt:Number.isFinite(d.tilt)?Math.max(-1.25,Math.min(1.25,d.tilt)):0,swim:!!d.swim,fast:!!d.swim&&d.fast===true}
   w.serializeAttachment(u)
   if(!u.hidden)this.broadcast({...u.state,msg},w)
   return
  }
  if(!u.owner)return reply('Owner only.',403)
  if(path==='/joins'){
   const total=this.joinTotal
   const end=Number.isSafeInteger(d.before)?Math.min(total,d.before-1):total
   const ids=[]
   for(let i=end;i>Math.max(0,total-500)&&ids.length<50;i--)ids.push('join:'+i%500)
   const records=ids.length?await this.ctx.storage.get(ids):new Map()
   return reply({total,rows:ids.map(k=>records.get(k)).filter(Boolean),more:end-ids.length>Math.max(0,total-500)})
  }
  if(path==='/restart'&&d.confirm===true){
   this.users.clear()
   for(const sock of this.ctx.getWebSockets()){
    this.retired.add(sock)
    sock.serializeAttachment(null)
    this.drop(sock,'Server restarted by an admin. Please log in again.')
   }
   return
  }
  if(path==='/players'){
   const players=[...this.users.values()].filter(g=>!g.owner&&g.state).map(g=>({id:g.id,name:g.name,zone:g.state.zone,muted:g.muted>now}))
   return reply({players,bans:[...this.bans],total:this.users.size,limit:60})
  }
  if(path!='/command'||typeof d.arg!=='string')return reply('Invalid command',400)
  const cmd=d.cmd,arg=d.arg.trim().slice(0,160)
  if(cmd==='announce'){this.broadcast({notice:arg});return reply('Sent.')}
  if(cmd==='invisible'){u.hidden=!u.hidden;w.serializeAttachment(u);if(u.hidden)this.broadcast({id:u.id,bye:true},w);else if(u.state)this.broadcast(u.state,w);return reply(u.hidden?'Invisible':'Visible')}
  const parts=arg.split(/\s+/),secs=cmd==='mute'&&parts.length>1&&/^\d+$/.test(parts.at(-1))?Number(parts.pop()):60
  const k=key(parts.join(' '))
  if(cmd==='unban'){this.bans.delete(k);await this.ctx.storage.put('bans',[...this.bans]);return reply('Name unbanned.')}
  for(const [sock,g] of this.users){
   if(g.owner||!g.state||g.k!==k||d.targetId&&g.id!==d.targetId)continue
   switch(cmd){
    case 'ban':this.bans.add(k);this.drop(sock,'Name banned.');await this.ctx.storage.put('bans',[...this.bans]);break
    case 'kick':this.drop(sock,'Disconnected by owner.');break
    case 'warn':send(sock,{notice:'Owner warning: please follow the chat rules.'});break
    case 'mute':case 'unmute':g.muted=cmd==='mute'?now+Math.min(86400,Math.max(1,secs))*1000:0;sock.serializeAttachment(g);send(sock,{notice:g.muted?'Chat muted by owner.':'Chat restored.'});break
    case 'goto':case 'bring':
     if(u.state?.zone!==g.state.zone)return reply('Both players must be in the same world.')
     send(cmd==='goto'?w:sock,{move:cmd==='goto'?g.state.p:u.state.p});break
    default:return reply('Unknown command.')
   }
   return reply(cmd+' — '+g.name)
  }
  reply('Choose a connected guest.')
 }
}
