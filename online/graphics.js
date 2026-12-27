const settings=document.createElement('dialog'),gear=document.createElement('button'),place=document.createElement('div')
gear.id='settingsOpen';gear.textContent='⚙ Settings';place.id='place';hud.append(gear,place)
settings.id='displayMenu'
document.body.append(settings)
theme.textContent+=`
#settingsOpen,#displayMenu button{border:1px solid #affff4;border-radius:20px;color:white;font:700 14px Arial;background:linear-gradient(#19b2bf,#066084);padding:8px 14px;cursor:pointer;box-shadow:0 2px 6px #002d5166}
#settingsOpen{position:absolute;right:14px;top:14px}#hud #modOpen{top:58px}
#displayMenu{margin:auto;max-height:92dvh;overflow:auto;width:min(380px,94vw);padding:15px;border-radius:22px;border:2px solid #92faff;color:#e5ffff;background:linear-gradient(160deg,#087e98,#033953 44%,#05293e);box-shadow:0 14px 60px #00153288;font:bold 15px Arial}
#displayMenu::backdrop{background:#00183078}
#displayMenu header,#displayMenu label,#displayMenu section{display:flex;position:static;align-items:center;justify-content:space-between;gap:7px}
#displayMenu header{font-size:23px;margin-bottom:12px}
#displayMenu label{padding:5px 0;border-top:1px solid #aaffff28}
#displayMenu select{border:1px solid #77fff5;background:#e0ffff;color:#003354;font:bold 14px Arial;width:44%;border-radius:8px;padding:5px}
#displayMenu input{width:20px;height:20px;accent-color:#11d9ab}
#displayMenu .clarityTrack{display:grid;grid-template-columns:1fr 1fr;width:48%;color:#a5f4ed;font-size:12px}
#displayMenu .clarityTrack input{grid-column:1/-1;width:100%;margin:0;cursor:pointer}
#displayMenu .clarityTrack span:last-child{text-align:right}
#displayMenu section{margin-top:15px}#displayMenu button:hover,#settingsOpen:hover{filter:brightness(1.17)}
#displayMenu #expand{background:linear-gradient(#18c69c,#037963)}
#place{position:absolute;left:50%;top:15%;transform:translateX(-50%);pointer-events:none;text-align:center;white-space:nowrap;font:bold clamp(18px,4vw,36px) Georgia;letter-spacing:.04em;color:#fff9de;text-shadow:0 2px 4px #001932,0 0 15px #7ffcff}
#place:not(:empty):after{content:'';display:block;margin:7px auto;height:2px;background:linear-gradient(90deg,transparent,#9fffff,transparent)}
`
settings.innerHTML='<header>Graphics & display<button id="closeDisplay">Done</button></header><div id="graphicsRows"></div><section><button id="defaults">Reset</button><button id="expand"></button></section><small id="displayError"></small>'
const initial={weather:"Automatic",clarity:0,post:75,pixels:100,range:100,limit:0,bubbles:100,sky:true,animals:true,locations:true,fps:true}
const presets={Low:{pixels:65,range:65,bubbles:25,animals:false,sky:false},Medium:{pixels:85,range:85,bubbles:50,animals:true,sky:true},High:{pixels:100,range:100,bubbles:100,animals:true,sky:true}}
const gfx={...initial},controls={}
let cached={}
try{cached=JSON.parse(localStorage.getItem('divein.graphics.v1'))||{}}catch{}
function setting(key,title,values){
 const label=document.createElement('label'),el=document.createElement(values?'select':'input')
 if(values)for(const value of values)el.add(new Option(typeof value==='number'?key==='limit'?value?value+' FPS':'Unlimited':value+'%':value,value))
 else el.type='checkbox'
 if(key!=='quality'&&(values?values.includes(cached[key]):typeof cached[key]==='boolean'))gfx[key]=cached[key]
 el.onchange=()=>{
 if(key==='quality')Object.assign(gfx,presets[el.value])
 else gfx[key]=key==='weather'?el.value:values?Number(el.value):el.checked
 applyGraphics()
 }
 label.append(title,el);$('graphicsRows').append(label);controls[key]=el
}
setting('quality','Quality',['Low','Medium','High','Custom'])
controls.quality.lastChild.disabled=true
setting('weather','Weather',['Automatic','Sunny','Cloudy','Thunderstorm'])
setting('pixels','Resolution',[50,65,75,85,100,125])
setting('range','View distance',[50,65,85,100,125,150])
const clarityRow=document.createElement('label')
clarityRow.innerHTML='Water clarity<span class="clarityTrack"><input type="range" min="0" max="100" step="5" aria-label="Water clarity"><span>Default</span><span>Very clear</span></span>'
$('graphicsRows').append(clarityRow)
controls.clarity=clarityRow.querySelector('input')
if(Number.isInteger(cached.clarity)&&cached.clarity>=0&&cached.clarity<=100)gfx.clarity=cached.clarity
controls.clarity.oninput=()=>{gfx.clarity=controls.clarity.valueAsNumber}
controls.clarity.onchange=()=>saveGraphics()
setting('limit','Frame limit',[0,30,60,90,120,144])
setting('bubbles','Bubble density',[0,25,50,75,100])
setting('post','Post-processing',[0,25,50,75,100]);setting('sky','Animated sky');setting('animals','Ambient wildlife');setting('locations','Location titles');setting('fps','FPS counter')
const resizeGame=onresize
onresize=()=>{resizeGame();r.setPixelRatio(Math.min(2,devicePixelRatio)*gfx.pixels/100)}
function applyGraphics(){
 for(const [k,v] of Object.entries(gfx))if(typeof v==='boolean')controls[k].checked=v;else controls[k].value=v
 controls.quality.value=Object.keys(presets).find(k=>Object.entries(presets[k]).every(([k,v])=>gfx[k]===v))||'Custom'
 $('perf').style.display=gfx.fps?'':'none'
 place.hidden=!gfx.locations
 air.setDrawRange(0,Math.floor(total*gfx.bubbles/100))
 onresize()
 saveGraphics()
}
function saveGraphics(){
 try{localStorage.setItem('divein.graphics.v1',JSON.stringify(gfx))}catch{}
}
$('defaults').onclick=()=>{Object.assign(gfx,initial);applyGraphics()}
gear.onclick=()=>{stopInput();panel();following=null;stopFollow.hidden=true;settings.showModal()}
$('closeDisplay').onclick=()=>settings.close()
const fullscreenButton=document.createElement('button')
fullscreenButton.id='mobileFullscreen'
fullscreenButton.type='button'
fullscreenButton.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>'
const displayTools=document.createElement('div')
displayTools.id='displayTools'
hud.append(displayTools)
displayTools.append(fullscreenButton,gear)
theme.textContent+=`
#displayTools{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));display:flex;align-items:center;gap:7px;z-index:3}
#displayTools #settingsOpen{position:static}
#mobileFullscreen{display:none;width:40px;height:40px;place-items:center;cursor:pointer;color:white;border:1px solid #affff4;border-radius:50%;background:linear-gradient(#19b2bf,#066084);box-shadow:0 2px 6px #002d5166;touch-action:manipulation}
@media(pointer:coarse),(hover:none) and (max-width:1024px){
 #mobileFullscreen{display:grid}
 #hud #modOpen{top:calc(max(14px,env(safe-area-inset-top)) + 46px)}
}
`
function syncDisplay(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement)
 const label=active?'Exit fullscreen':'Enter fullscreen'
 $('expand').textContent=fullscreenButton.title=label
 fullscreenButton.setAttribute('aria-label',label)
 fullscreenButton.querySelector('path').setAttribute('d',active?'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3':'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
}
document.addEventListener('webkitfullscreenchange',syncDisplay)
document.addEventListener('fullscreenchange',syncDisplay)
$('expand').onclick=fullscreenButton.onclick=async()=>{
 stopInput()
 const root=document.documentElement
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  $('displayError').textContent=''
  syncDisplay()
 }catch{
  const message='Fullscreen is unavailable in this browser. Try opening the game in a separate tab.'
  if(settings.open)$('displayError').textContent=message
  else line(message,'gold')
 }
}
syncDisplay();applyGraphics()
let lastDraw=0,currentPlace='',candidate='',enteredAt=0
function nameArea(t){
 const x=p.x/reefScale,z=p.z/reefScale,y=p.y/reefScale
 let next=''
 if(x<5&&z>5&&z<48&&y<14)next=z>28?'The Sunken Vault':'Whispering Caverns'
 else if(x<34&&Math.abs(z)<24)next='The Coral Gardens'
 else if(Math.hypot(x-80,z)<15)next='The Forgotten Wreck'
 else if(Math.hypot(x-55,z-10)<15)next='Coral Bay'
 else if(Math.abs(z)>55)next='The Deep Blue'
 for(let i=0;i<tunnels.length;i++){
 const v=tunnels[i].worldToLocal(p.clone())
 if(Math.abs(v.x)<5&&Math.abs(v.z)<11&&v.y<6)next=i?'Amethyst Hollow':'Emerald Passage'
 }
 if(next!==candidate){candidate=next;enteredAt=t}
 if(currentPlace===next||t-enteredAt<.5)return
 currentPlace=next
 if(!next||!gfx.locations)return
 place.textContent=next
 place.getAnimations().forEach(a=>a.cancel())
 place.animate([{opacity:0},{opacity:1,offset:.17},{opacity:1,offset:.7},{opacity:0}],{duration:3800,fill:'forwards'})
}



document.addEventListener('pointerdown', e => {
 if(e.button!==0 || e.target.closest('dialog,.panel,#tips,#profile,#globe,#emote')) return
 if(document.querySelector('#hud .panel:not([hidden])')) panel()
},true)

// Keep modal dismissal on the backdrop so the click cannot reach the game.
for(const modal of document.querySelectorAll('dialog')){
 if('closedBy' in modal){
  modal.closedBy='any'
  continue
 }
 const outside=e=>{
  const r=modal.getBoundingClientRect()
  return e.target===modal && (e.clientX<r.left || e.clientX>=r.right || e.clientY<r.top || e.clientY>=r.bottom)
 }
 let backdrop=false
 modal.addEventListener('pointerdown',e=>{backdrop=e.button===0 && outside(e)})
 modal.addEventListener('click',e=>{
  const dismiss=backdrop && outside(e)
  backdrop=false
  if(dismiss && modal.dispatchEvent(new Event('cancel',{cancelable:true}))) modal.close()
 })
}
