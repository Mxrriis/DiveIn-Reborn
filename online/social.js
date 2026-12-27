const reactions={':heart':'❤',':laugh':'😂',':wave':'👋',':sparkle':'✨'}
for(const [key,icon] of Object.entries(reactions)){
 const b=document.createElement('button');b.textContent=icon;b.title=key.slice(1);b.style.cssText='font-size:26px;vertical-align:middle;color:#ff537d'
 b.onclick=()=>{send(key);panel()};$('faces').prepend(b)
}
const theme=document.createElement('style')
theme.textContent=`
#history{pointer-events:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-color:#77e4db55 transparent}
#history .whisper{color:#ffbcf2}#history .event{color:#a1e5ed;font-weight:400}
.say .actionName{cursor:pointer;pointer-events:auto}
.say .typing:before{content:'•••';display:block;letter-spacing:4px;color:white;animation:typeDots .85s infinite alternate}
.say .reaction{display:inline-block;font-size:30px}
@keyframes typeDots{from{opacity:.35;transform:translateY(3px)}to{opacity:1;transform:translateY(-3px)}}
#history .chatIcon{display:inline-block;width:25px;height:25px;vertical-align:middle;font-size:21px;line-height:25px;text-align:center}
#actions{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(270px,90vw);z-index:15;max-height:88vh;overflow:auto}
#actions button{display:block;width:100%;margin:6px auto}
#following{position:absolute;top:10%;left:50%;transform:translateX(-50%);background:#05354add;color:white;border:1px solid #6be6e7;border-radius:20px;padding:7px 15px}
#pick{justify-content:center}#choices{max-height:96vh;overflow:auto;transform:translateY(-50%);padding:6px}
#look{background:#02374fbb;border:1px solid #9deff7;border-radius:15px;padding:8px 11px;margin:9px auto;font:600 clamp(12px,1.7vh,16px) Arial;min-width:min(212px,38vw)}
#look label{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 0}
#look select,#look input{border:1px solid #60deea;border-radius:7px;background:#d9ffff;color:#064055;width:56%;height:26px;font:inherit}
#look input{padding:1px}
@media(max-width:600px){#choices{right:1%;width:46%}#look{padding:5px}#look label{gap:2px}}
`
document.head.append(theme)
const contextBox=document.createElement('div'),stopFollow=document.createElement('button')
contextBox.id='actions';contextBox.className='panel';stopFollow.id='following'
contextBox.hidden=stopFollow.hidden=true;hud.append(contextBox,stopFollow)
let following=null,typingUntil=0,selectedPlayer
const isAway=()=>!!idleDeadline&&idleDeadline-Date.now()<=180000
const isTyping=()=>document.activeElement===$('chat')&&typingUntil>Date.now()&&!!$('chat').value&&!$('chat').value.startsWith('/')
$('chat').placeholder='Chat or /w Name message'
$('chat').addEventListener('input',()=>typingUntil=Date.now()+4000)
$('chat').addEventListener('blur',()=>typingUntil=0)
{
 const help=$('help'),guide=document.createElement('div')
 help.style.cssText='width:min(365px,90vw);z-index:6;box-sizing:border-box;overflow-wrap:anywhere;overscroll-behavior:contain'
 guide.style.cssText='text-align:left;border-top:1px solid #73d5db88;padding-top:8px;margin-top:8px;font-size:14px;line-height:1.5'
 guide.innerHTML=`<strong style="color:#affff1;font-size:16px">Player chat</strong>
 <div>Press Enter to type, then Enter to send. Scroll chat to read older messages.</div>
 <div style="margin:7px 0"><b>/w Name message</b> &mdash; Send a private message.<br>
 <code>/w Finn Meet at the wreck!</code><br>
 Put names with spaces in quotes.<br>
 <code>/w "Blue Ray" Follow me!</code></div>
 <div>Click a swimmer or their name for more actions.</div>
 <details style="margin-top:7px"><summary style="cursor:pointer;color:#affff1;font-weight:bold">Emoji shortcuts</summary>
 Type a code in chat or use the smiley button.
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:4px;margin-top:6px"></div></details>`
 const grid=guide.querySelector('details div')
 const codes=new Set(Object.keys(reactions))
 for(const key of Object.keys(assets))if(/^emote_\w+\.png$/.test(key))codes.add(':'+key.slice(6,-4))
 for(const code of [...codes].sort()){
  const row=document.createElement('div')
  row.style.cssText='display:flex;align-items:center;gap:4px;font:13px Arial'
  appendChat(row,code)
  row.firstElementChild.style.cssText='width:21px;height:21px;text-align:center;font-size:17px'
  row.append(code);grid.append(row)
 }
 help.append(guide)
}
function receiveWhisper({name,msg}){
 if(!ready||blocked.has(socialKey(name))||muted.has(socialKey(name)))return
 line('From '+name+' · '+msg,'whisper');$('history').lastChild.dataset.sender=socialKey(name)
}
async function whisper(text){
 const parts=text.match(/^\/w\s+(?:"((?:[^"\\]|\\.)+)"|(\S+))\s+(.+)$/i)
 if(!parts||parts[2]?.startsWith('"'))return line('Use /w Name message or /w "Two Words" message','red')
 let target=parts[2]
 if(parts[1])try{target=JSON.parse('"'+parts[1]+'"')}catch{return line('Check the player name.','red')}
 if(blocked.has(socialKey(target)))return line('Unblock this player first.','red')
 try{
  const res=await api('/whisper',{target,text:parts[3]}),n=await res.json()
  if(ready)line(res.ok?'To '+n+' · '+parts[3]:n,res.ok?'whisper':'red')
 }catch{line('Message could not be sent.','red')}
}
function arrive(a,k,coords){
 if(!a.blocked)burstAt(new V().fromArray(coords))
 a.session=k;a.label.className='actionName';a.label.onclick=()=>actions(a)
 if(!a.blocked)line(a.name+' joined the reef.','event')
}
function depart(a){
 if(ready&&!a.blocked)burstAt(a.root.position,true)
 if(ready&&!a.blocked)line(a.name+' left the reef.','event')
 if(following===a)stopFollow.click()
 if(selectedPlayer===a)contextBox.hidden=true
}
function socialState(a,d){
 a.afk=d.afk;a.typing=d.typing?Date.now()+4800:0
 const code=d.look||defaultLook
 if(a.look!==code){a.look=code;if(a.model&&a.index===d.i)applyLook(a)}
}
function updateLabel(a){
 const away=a===me?isAway():a.afk,typing=a===me?isTyping():a.typing>Date.now()&&!a.quiet
 const name=(a.owner?'★ ':'')+(away?'[AFK] ':'')+a.name
 if(a.label.textContent!==name)a.label.textContent=name
 a.label.classList.toggle('typing',!!typing)
 if(a.label.dataset.look!==a.look){a.label.dataset.look=a.look;a.label.style.color='#'+(a.look||defaultLook).slice(3,9)}
}
function actions(a){
 if(a.blocked||!ready||!peers.has(a.session))return
 stopInput();panel();selectedPlayer=a;contextBox.replaceChildren(a.name);contextBox.hidden=false
 function action(title,fn){
  const btn=document.createElement('button');btn.textContent=title
  btn.onclick=()=>{contextBox.hidden=true;fn()};contextBox.append(btn)
 }
 action('Private message',()=>{$('chat').value='/w '+JSON.stringify(a.name)+' ';$('chat').focus()})
 action(following===a?'Stop following':'Follow',()=>{
  following=following===a?null:a;stopFollow.hidden=!following;stopFollow.textContent='Following '+a.name+' · Stop'
 })
 socialButtons(contextBox,a.name);contextBox.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>contextBox.hidden=true))
 action('Report',async()=>{
  const reason=prompt('Send a report to online admins. What happened?')?.trim()
  if(reason)try{const res=await api('/report',{target:a.session,reason:reason.slice(0,150)});line(await res.json(),'event')}catch{line('Report failed.','red')}
 })
 action('Close',()=>{})
}
stopFollow.onclick=()=>{following=null;stopFollow.hidden=true}
function steer(go,up,turn,dt){
 if(following&&(go||up||turn||following.blocked))stopFollow.click()
 if(!following)return [go,up]
 const d=following.root.position.clone().sub(p),dist=Math.hypot(d.x,d.z)
 if(dist>1){
 const delta=Math.atan2(-d.x,-d.z)-angle
 angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6))
 }
 return [dist>2.6?1:0,Math.abs(d.y)>.6?Math.sign(d.y):0]
}
let clickStart
hud.addEventListener('pointerdown',e=>{clickStart=e.button===0&&e.target===hud?[e.clientX,e.clientY]:null})
hud.addEventListener('pointerup',e=>{
 if(!clickStart||Math.hypot(e.clientX-clickStart[0],e.clientY-clickStart[1])>5)return
 clickStart=null;contextBox.hidden=true
 const pickRay=new T.Raycaster()
 pickRay.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 pickRay.far=pickRay.intersectObjects(colliders,false)[0]?.distance||65
 let best
 for(const a of peers.values())if(!a.blocked&&a.model){
 const hit=pickRay.intersectObject(a.model,true)[0]
 if(hit){best=a;pickRay.far=hit.distance}
 }
 if(best)actions(best)
})

addEventListener('keydown',e=>{
 if(following&&e.target!==$('chat')&&/^(Key[WASDC]|Arrow\w+)$/.test(e.code))stopFollow.click()
})

function appendChat(el,text){
 const pieces=String(text).split(/(:\w+\b)/g)
 for(const part of pieces){
  const src=part.startsWith(':')&&assets['emote_'+part.slice(1)+'.png']
  if(!src&&!Object.hasOwn(reactions,part)){el.append(document.createTextNode(part));continue}
  const icon=document.createElement(src?'img':'span')
  icon.className='chatIcon';icon.title=part
  if(src){icon.src=src;icon.alt=part}else icon.textContent=reactions[part]
  el.append(icon)
 }
}

const sightRay=new T.Raycaster(),sightLine=new V()
function hideDistantTag(a,head){
 const distance=p.distanceTo(a.root.position)
 const fade=T.MathUtils.clamp((15-distance)/8,0,1)
 a.bubble.style.opacity=fade
 a.bubble.hidden=fade===0
 a.tag.style.opacity=T.MathUtils.clamp((60-distance)/15,0,1)
 a.label.classList.toggle('typing',fade>0&&!a.quiet&&a.typing>Date.now())
 if(distance>=60)return true
 const now=performance.now()
 if(!a.sightCheck||now>=a.sightCheck){
  sightLine.subVectors(head,camera.position)
  sightRay.far=Math.max(0,sightLine.length()-.15)
  sightRay.set(camera.position,sightLine.normalize())
  a.occluded=sightRay.intersectObjects(colliders,false).length>0
  a.sightCheck=now+145
 }
 return a.occluded
}
