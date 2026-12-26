const pads=document.createElement('div')
pads.id='pads'
pads.innerHTML='<div id="stick" aria-label="Swim and turn"><i></i></div><div id="depth"><button aria-label="Rise">▲</button><button aria-label="Dive">▼</button></div>'
hud.append(pads)
theme.textContent+=`
#hud{touch-action:none;user-select:none;-webkit-touch-callout:none}
#hud .panel,#history{touch-action:pan-y}
#hud #chat{user-select:text;touch-action:manipulation}
#pads{pointer-events:none;position:absolute;inset:0;--pad:clamp(94px,21vmin,136px)}
#stick,#depth{position:absolute;bottom:max(73px,env(safe-area-inset-bottom));pointer-events:auto;touch-action:none}
#stick,#depth button{background:radial-gradient(#034363a8,#036780ba);border:2px solid #bbfff4bf;border-radius:50%;box-shadow:0 3px 8px #01223566,inset 0 1px 5px #87ffff66}
#stick{left:max(14px,env(safe-area-inset-left));width:var(--pad);height:var(--pad);display:grid;place-items:center}
#stick i{width:44%;height:44%;border-radius:50%;background:linear-gradient(#ddffff,#39dcca 45%,#038995);box-shadow:0 2px 6px #002638aa;pointer-events:none}
#depth{right:max(12px,env(safe-area-inset-right));display:grid;gap:8px}
#depth button{width:49px;height:49px;color:white;font-size:21px;touch-action:none}
#depth button.held{background:#10a99a}
#hud.touch #cam{right:50%;transform:translateX(50%);width:min(28vw,130px);bottom:110%}
#hud.touch #history{bottom:calc(100% + 65px);left:2%;width:68%;max-height:17vh}
#hud.touch #bar{width:min(100vw,640px)}
#hud.touch #chat{font-size:16px}
#hud.touch #tools{width:36%;right:1%}
#hud.touch #chat{width:54%}
@media(max-width:550px){
 #hud.touch #bar{min-height:64px}
 #hud.touch #tools{width:47%;right:2%;top:32%}
 #hud.touch #chat{width:42%;left:5%}
 #hud.touch #tools button{min-height:36px}
 #hud.touch #cam{width:118px}
 #hud.touch #history{bottom:calc(100% + 50px);left:3%;width:92%}
 #hud.touch #stick,#hud.touch #depth{bottom:120px}
 #hud.touch #history{bottom:236px;pointer-events:auto}
 #hud.touch #chat:focus{width:89%;z-index:3}
 #name{font-size:16px}
}

#hud.touch .panel{z-index:10}
#hud.touch #bar:has(.panel:not([hidden])){z-index:11}
#hud.touch:has(.panel:not([hidden])) #pads,#hud.touch:has(#chat:focus) #pads{visibility:hidden}
#visits{border-top:1px solid #71ecee77;padding-top:8px;margin-top:8px;text-align:left}
#visits summary{cursor:pointer;color:#abfff1;font-weight:bold}
#visitRows{max-height:28vh;overflow:auto;background:#023549;border-radius:8px;padding:5px}
#visitRows div{display:flex;justify-content:space-between;gap:6px;padding:4px;font-size:13px;border-bottom:1px solid #ffffff20;overflow-wrap:anywhere}
#visitRows time{white-space:nowrap;color:#a6e7ec}
`
let padTurn=0,padGo=0
const padInputs=new Map(),stick=$('stick'),thumb=stick.firstChild
function padUp(){return Number(padInputs.has(1))-Number(padInputs.has(-1))}
let swimPitch=0
function releasePad(k){
 const a=padInputs.get(k)
 if(!a)return
 padInputs.delete(k)
 a.el.classList.remove('held')
 if(!k){padTurn=padGo=0;thumb.style.transform=''}
 if(a.el.hasPointerCapture(a.id))a.el.releasePointerCapture(a.id)
}
function clearPads(){for(const k of padInputs.keys())releasePad(k)}
for(const [el,k] of [[stick,0],[$('depth').firstChild,1],[$('depth').lastChild,-1]]){
 function move(e){
  if(k||padInputs.get(k)?.id!==e.pointerId)return
  const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const scale=Math.max(r.width*.3,Math.hypot(x,y))
  padTurn=Math.abs(x/scale)<.15?0:-x/scale
  padGo=Math.abs(y/scale)<.15?0:-y/scale
  thumb.style.transform='translate('+x/scale*r.width*.29+'px,'+y/scale*r.width*.29+'px)'
 }
 el.onpointerdown=e=>{
  if(!ready||padInputs.has(k)||e.button!==0)return
  e.preventDefault();el.setPointerCapture(e.pointerId)
  padInputs.set(k,{id:e.pointerId,el});el.classList.add('held');move(e)
 }
 el.onpointermove=move
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(padInputs.get(k)?.id===e.pointerId)releasePad(k)}
}
function controlOption(text,id,checked,apply){
 const label=document.createElement('label'),box=document.createElement('input')
 box.type='checkbox';box.id=id;box.checked=checked;box.onchange=()=>apply(box.checked)
 label.append(text,box);$('graphicsRows').append(label);apply(checked);return box
}
controlOption('Touch controls','mobileControls',matchMedia('(pointer:coarse)').matches,on=>{
 clearPads();hud.classList.toggle('touch',on);pads.hidden=!on
})
const gameMode=controlOption('Game mode','gameMode',true,()=>{})
const gameKeys=new Set(['KeyW','KeyS','KeyA','KeyD','KeyC','KeyH','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])
window.addEventListener('keydown',e=>{
 if(!ready||mod.open||settings.open||e.target=== $('chat')||e.target.closest?.('input,textarea,select,[contenteditable]'))return
 if(e.altKey||e.ctrlKey||e.metaKey||e.key==='Tab'||e.key==='ContextMenu'||e.key==='F10'){
  stopInput()
  if(gameMode.checked&&(e.key==='ContextMenu'||e.key==='F10'||e.key==='Alt'||e.ctrlKey&&gameKeys.has(e.code)&&e.code!=='KeyW'))e.preventDefault()
  e.stopPropagation();return
 }
 if(gameMode.checked&&gameKeys.has(e.code))e.preventDefault()
},true)
window.addEventListener('keyup',e=>{
 if(!e.shiftKey){keys.ShiftLeft=0;keys.ShiftRight=0}
 if(gameMode.checked&&ready&&e.key==='Alt'&&!mod.open&&!settings.open)e.preventDefault()
},true)
window.addEventListener('focus',()=>{if(ready)stopInput()})
window.addEventListener('pointermove',e=>{
 if(ready&&e.pointerType==='mouse'&&!e.shiftKey){keys.ShiftLeft=keys.ShiftRight=0}
},true)
window.addEventListener('mouseup',e=>{
 if(drag&&e.button===2&&drag.mask===2)endDrag()
},true)
window.addEventListener('pointercancel',stopInput,true)
window.addEventListener('pointerdown',e=>{
 if(!ready)return
 if(!e.shiftKey){keys.ShiftLeft=keys.ShiftRight=0}
 if(e.target.closest?.('#tools,#settingsOpen,#modOpen,#cam,.panel,dialog,#timeBadge'))stopInput()
 if(e.pointerType==='mouse'&&e.target===hud&&gameMode.checked&&e.button===2)e.preventDefault()
},true)
document.addEventListener('fullscreenchange',stopInput)
document.addEventListener('pointerlockchange',stopInput)
document.addEventListener('freeze',stopInput)
document.addEventListener('mouseout',e=>{if(!e.relatedTarget&&ready&&!e.buttons)stopInput()})
window.addEventListener('mousemove',e=>{if(drag&&drag.mask===2&&!(e.buttons&2))endDrag()})
$('help').append(document.createElement('br'),'Right-drag to aim up, down or sideways. Swim forward to follow your aim. Left-drag to look around. On touchscreens use the stick to swim and turn, the arrows to rise or dive, and drag the water to look around.')

// Only attach the history panel during an authenticated moderation session.
const visits=document.createElement('details')
visits.id='visits'
visits.innerHTML='<summary>Join history</summary><p role="status"></p><div id="visitRows"></div><button type="button">Refresh</button><button type="button">Older joins</button>'
const [refreshVisits,olderVisits]=visits.querySelectorAll('button')
let visitRequest=0,visitBefore
async function showVisits(before){
 if(!mod.open||!me.owner||!visits.open)return
 const request=++visitRequest,caption=visits.querySelector('p'),rows=visits.querySelector('#visitRows')
 caption.textContent='Loading joins…';olderVisits.hidden=true
 try{
  const res=await api('/joins',{before}),data=await res.json()
  if(request!==visitRequest||!me.owner||!mod.open||!visits.open)return
  if(!res.ok||!Array.isArray(data.rows))throw Error()
  caption.textContent=data.total+' sessions since logging began · latest 500 retained · local time'
  rows.replaceChildren()
  for(const entry of data.rows){
   const row=document.createElement('div'),nick=document.createElement('bdi'),time=document.createElement('time')
   nick.textContent=entry.name
   time.textContent=new Date(entry.at).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'})
   row.append(nick,time);rows.append(row)
  }
  rows.scrollTop=0;visitBefore=data.rows.at(-1)?.seq;olderVisits.hidden=!data.more
 }catch{if(request===visitRequest)caption.textContent='Unable to load join history. Try Refresh.'}
}
visits.ontoggle=()=>{if(visits.open)showVisits()}
refreshVisits.onclick=()=>showVisits()
olderVisits.onclick=()=>showVisits(visitBefore)

mod.addEventListener('close',()=>{
 visitRequest++;visits.open=false;visits.remove()
 visits.querySelector('#visitRows').replaceChildren();visits.querySelector('p').textContent=''
})

const sourceLink=document.createElement('a')
sourceLink.href='https://github.com/Mxrriis/DiveIn-Reborn'
sourceLink.target='_blank';sourceLink.rel='noopener noreferrer'
sourceLink.textContent='GitHub ↗'
sourceLink.style.cssText='position:absolute;z-index:5;left:max(14px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));padding:8px 15px;border:1px solid #d5ffffb5;background:linear-gradient(#106f94e8,#033e61ed);border-radius:20px;box-shadow:0 2px 6px #002a4655;color:white;font:bold 15px Trebuchet MS,Arial;text-decoration:none'
$('login').append(sourceLink)
$('help').append(document.createElement('br'),'Use a nickname. Admins can see names and times for the latest 500 joins.')

const siteFoot=document.createElement('nav'),siteInfo=document.createElement('dialog')
siteFoot.id='siteFoot';siteInfo.id='siteInfo'
siteFoot.setAttribute('aria-label','Site information')
siteInfo.setAttribute('aria-labelledby','infoHeading')
siteFoot.innerHTML='<small>Revival code &copy; 2026 MXRRIS and contributors</small>'
siteInfo.innerHTML='<div><h2 id="infoHeading"></h2><button type="button" aria-label="Close information">&times;</button></div><article></article>'
$('login').append(siteFoot);document.body.append(siteInfo)
theme.textContent+=`
#siteFoot{position:absolute;inset:auto 0 0;z-index:6;display:flex;justify-content:center;align-items:center;gap:clamp(12px,2.4vw,36px);padding:0 10px env(safe-area-inset-bottom);background:linear-gradient(#023958cf,#012943ee);border-top:1px solid #afffff50;color:#c4eaf3;font:14px 'Trebuchet MS',Arial}
#siteFoot small{font-size:12px}
#siteFoot button{box-shadow:none;border-radius:0;font:inherit;font-weight:bold;background:none;border:0;color:#eeffff;padding:12px 0;cursor:pointer}
#siteFoot button:hover,#siteFoot button:focus-visible{color:#ffeb9c;text-decoration:underline}
#login #credit{bottom:calc(58px + env(safe-area-inset-bottom))}
#siteInfo{margin:auto;box-sizing:border-box;width:min(460px,92vw);max-height:85dvh;overflow:auto;background:linear-gradient(155deg,#086a88,#032d4b 85%);border:2px solid #94eeff;border-radius:20px;box-shadow:0 14px 60px #00153288;color:#efffff;font:16px/1.5 'Trebuchet MS',Arial;text-align:left;padding:20px}
#siteInfo::backdrop{background:#002438ad}
#siteInfo>div{display:flex;align-items:center;justify-content:space-between}
#siteInfo h2{color:#a6fff0;margin:0;font-size:23px}
#siteInfo button{font:24px/1 Arial;border:1px solid #95f5ff;border-radius:50%;width:36px;height:36px;background:#064264;color:white;cursor:pointer}
#siteInfo p{margin:12px 0 0}
#siteInfo a{color:#fff3ac}
@media(max-width:680px){
 #siteFoot{flex-wrap:wrap;column-gap:18px;row-gap:0;font-size:13px}
 #siteFoot small{order:1;width:100%;text-align:center;padding-bottom:7px;font-size:11px}
 #siteFoot button{padding:10px 0 5px}
 #login #credit{bottom:calc(72px + env(safe-area-inset-bottom))}
}
@media(max-height:520px) and (orientation:landscape){
 #login #credit{top:52px;bottom:auto;font-size:10px}
 @media(max-width:680px){#siteFoot small{display:none}}
 #siteFoot button{padding:7px 0}
}
`
const aboutPages={
 'About & Credits':`<p>DiveIn Reborn is a free, unofficial fan revival by MXRRIS. The SwitchIn.net team at Sanity Check Entertainment Inc. created the original DiveIn in 2008.</p><p>This independent project has no official affiliation with the original creators. Original artwork, models and third-party software remain subject to their own rights and licenses.</p><p><a href="${sourceLink.href}/blob/main/CREDITS.md" target="_blank" rel="noopener noreferrer">Full credits</a> &middot; <a href="${sourceLink.href}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Community license</a></p>`,
 'Privacy':`<p>Choose a nickname that does not identify you. Other swimmers can see your name, character, movement and public chat. Whispers go through the game server to the selected player.</p><p>For traffic counts, the server records the most recent 500 joins by nickname and time. Only admins can view this list. Each new join replaces the oldest entry once the list is full. A running total remains.</p><p>Banned names stay on the server until unbanned. Reports go to online admins. This browser saves your appearance, graphics preferences and mute and block lists. Clear site data to remove them.</p><p>Cloudflare hosts the game and processes connection data. <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare privacy policy</a></p>`,
 'Chat Rules':`<p>Keep the reef friendly. No harassment, hate speech, sexual content, spam or impersonation.</p><p>Keep real names, addresses, passwords and contact details private, including in whispers.</p><p>Click a swimmer or their name to mute, block or report them. Reports reach online admins. Admins may warn, mute, disconnect or ban players who break the rules.</p>`
}
for(const [title,content] of Object.entries(aboutPages)){
 const link=document.createElement('button')
 link.type='button';link.textContent=title
 link.onclick=()=>{
  $('infoHeading').textContent=title
  siteInfo.querySelector('article').innerHTML=content
  siteInfo.showModal();siteInfo.scrollTop=0
 }
 siteFoot.append(link)
}
siteInfo.querySelector('button').onclick=()=>siteInfo.close()
siteInfo.onclick=e=>{
 const b=siteInfo.getBoundingClientRect()
 if(e.target===siteInfo&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))siteInfo.close()
}
