import * as T from 'three'
import {GLTFLoader} from 'GLTFLoader'
const $=id=>document.getElementById(id),species=['clownfish','dolphin','shark','seahorse','seaturtle','mermaid_01'],labels=['Clownfish','Dolphin','Shark','Seahorse','Sea turtle','Mermaid']

const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,1100),r=new T.WebGLRenderer({antialias:true,alpha:true}),loader=new GLTFLoader(),clock=new T.Clock(),ray=new T.Raycaster(),V=T.Vector3
document.body.prepend(r.domElement)
scene.add(new T.HemisphereLight(0xe4ffff,0x6996cd,1.54))
const light=new T.DirectionalLight(0xfff8dd,1.88);light.position.set(-4,12,4);scene.add(light)
onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();r.setSize(innerWidth,innerHeight);r.setPixelRatio(Math.min(2,devicePixelRatio))};onresize()
let cache={},zone,world,colliders=[],ready=false,version=0,keys={},speed=0,angle=0,pitch=.17,zoom=4,orbit=0,swim=false
const colors={sh_hair:0xe05023,riphead_sh_hair:0xe05023,sh_skin:0xffba91,riphead_sh_skin:0xffba91,shirt:0x9e3bb9,sh_lips:0xd54d58,pants_01:0x00b8a4,black:0x14192a}
// Surface features use world units so large UV islands keep their detail.
function reefSurface(mat,key,worldName){
 if(!mat.map||key!=="sand")return
 const scale=1
 mat.customProgramCacheKey=()=> 'reef2-'+key+'-'+scale
 mat.onBeforeCompile=shader=>{
 shader.uniforms.waterTime=waterTime;
 shader.vertexShader='varying vec3 reefPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nreefPos=(modelMatrix*vec4(transformed,1.)).xyz;')
 shader.fragmentShader=`
 uniform float waterTime;
 varying vec3 reefPos;
 float randReef(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
 }
 float reefNoise(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(randReef(a),randReef(a+vec2(1,0)),u.x),mix(randReef(a+vec2(0,1)),randReef(a+1.),u.x),u.y);
 }
 `+shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 rp=reefPos*${scale.toFixed(2)};
 vec2 st=rp.xz+rp.y*vec2(.31,.59);
 float px=max(length(dFdx(st)),length(dFdy(st)));
 float grain=(reefNoise(st*31.)-.5)*(1.-smoothstep(.012,.065,px));
 float flecks=reefNoise(st*12.);
 float fineFade=1.-smoothstep(.035,.14,px);
 float detail;
 vec2 flow=st+vec2(.42*sin(st.y*1.13+sin(st.x*.68)),.39*cos(st.x*.87+sin(st.y*.74)));
 float bend=reefNoise(st*.73);
 float phase=st.y*10.+st.x*3.1+3.*sin(st.x*1.62+st.y*.51)+bend*7.;
 float ridge=sin(phase)+.36*sin(phase*2.+.72);
 float flatness=smoothstep(.25,.85,abs(normalize(cross(dFdx(rp),dFdy(rp))).y));
 float ripples=flatness*ridge*(.09+.18*reefNoise(st*.59))*(1.-smoothstep(.08,.27,px));
 flow+=.16*vec2(sin(waterTime*.62+st.y*.57),cos(waterTime*.53+st.x*.69));
 float caustic=abs(sin(flow.x*2.7+flow.y*.78)+cos(flow.y*3.1-flow.x*.69)+.42*sin(flow.x*3.6+flow.y*4.1));
 float shine=flatness*(1.-smoothstep(.0,.32+px,caustic))*(1.-smoothstep(.09,.4,px));
 detail=1.+ripples+grain*.56+fineFade*((flecks-.5)*.32-.28*smoothstep(.78,.97,flecks));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.48,.55),.14)*detail;
 diffuseColor.rgb+=vec3(.085,.18,.19)*shine*(.4+.6*bend);
 `)
 }
}


const surfaceFiles={woodenplank2:1,shipplanks:2,'19 - Default':8,brainblue:18,greenbrain:21,greencoral:3,lambert24:16,coral_red_tile:12,orangefiller:14,lambert16:19,lambert5:5,seaweed:13,purple_alpha:11,green_tile:15,blueberry:9}
const surfaceCache=new Map(),textureLoader=new T.TextureLoader()
async function decode(f){
 const surfaces=new Map()
 if(f==='sea_world'){
  await Promise.all(Object.entries(surfaceFiles).map(async ([key,id])=>{
   if(!assets[f+'.txt'].includes('|'+key))return
   if(!surfaceCache.has(id))surfaceCache.set(id,textureLoader.loadAsync(assets['reef_'+id+'.png']).then(map=>{
    map.colorSpace=T.SRGBColorSpace
    return map
   }))
   surfaces.set(key,await surfaceCache.get(id))
  }))
 }
 let g=await loader.loadAsync(assets[f+'.glb']),materials=await Promise.all((g.parser.json.materials||[]).map((_,i)=>g.parser.getDependency('material',i)))
 let info=assets[f+'.txt'].trim().split('\n').map(l=>l.split('|'))
 g.scene.traverse(o=>{
 if(!o.isMesh)return
 o.frustumCulled=!o.isSkinnedMesh
 if(f.includes('collision')){o.material=new T.MeshBasicMaterial({side:T.DoubleSide});return}
 let geom=o.geometry,groups=info.filter(a=>a[0]==o.name),offset=0
 if(!groups.length)groups=[[o.name,geom.index.count,'']]
 geom.clearGroups()
 o.material=groups.map(([,n,key],i)=>{
 geom.addGroup(offset,+n,i);offset+=+n
 let ix=g.parser.json.materials.findIndex(m=>m.name==key),map=surfaces.get(key)||materials[ix]?.map||null
 if(map){map.anisotropy=Math.min(16,r.capabilities.getMaxAnisotropy());map.wrapS=map.wrapT=T.RepeatWrapping;map.offset.set(.5,.5);map.repeat.y=-1;map.flipY=false;map.needsUpdate=true}
 let weed=/seaweed|purple_alpha/.test(key),water=key=='oceanmove'
 let mat=new T.MeshStandardMaterial({map,color:colors[key]??0xffffff,side:T.DoubleSide,roughness:.92})
 if(weed&&map){mat.alphaTest=.42;mat.alphaToCoverage=true}
 if(key=='lambert22'){mat.transparent=true;mat.opacity=.035;mat.depthWrite=false;mat.blending=T.AdditiveBlending} if(water){mat.emissive.set(0x238cac);mat.transparent=true;mat.opacity=.65}
 if(key=='skin_eyes')eyeMesh(geom,offset-n,+n,mat);mat.name=key;if(f=="sea_world")sunlight(mat,key,f);return mat})
 })
 g.scene.updateMatrixWorld(true);return g
}
function get(f){return cache[f]??=decode(f)}
function player(name){let root=new T.Group(),tag=document.createElement('div'),bubble=document.createElement('div'),label=document.createElement('span');tag.className='say';tag.append(bubble,label);$('says').append(tag);scene.add(root);return {root,tag,bubble,label,name,index:-1}}
let me=player(''),p=me.root.position
async function dress(a,i){
 if(a===me)$('done').disabled=$('next').disabled=true
 const variant=i===5&&male(a)?'merman':species[i]
 a.variant=variant;a.index=i;let g=await get(variant);if(a.variant!==variant)return
 let model=g.scene.clone(true),original=[]
 g.scene.traverse(o=>original.push(o));let nodes=[];model.traverse(o=>nodes.push(o))
 nodes.forEach((o,j)=>{if(o.isSkinnedMesh){let src=original[j];o.skeleton=src.skeleton.clone();o.skeleton.bones=src.skeleton.bones.map(b=>nodes[original.indexOf(b)]);o.bind(o.skeleton,src.bindMatrix)}})
 model.rotation.set(i==4?-Math.PI/2:0,i==4?-Math.PI/2:Math.PI,0,'YXZ')
 model.position.y=[-.15,.25,.2,-.54,0,-.87][i]
 if(i==5)model.traverse(o=>{if(o.isMesh)o.material=o.material.map(m=>m.clone())});a.root.clear();a.root.add(model);a.model=model;a.mixer=new T.AnimationMixer(model);a.clips=g.animations;a.state='';animate(a,false)
 paint(a);if(a===me){if(stage=="picker")frame();$('done').disabled=$('next').disabled=false;zoom=[3.6,5,6.6,3.8,4,4.2][i];[...$('pick').children].forEach((el,k)=>el.classList.toggle('active',i==k))}
}
function animate(a,moving){let state=moving?'swim':'idle';if(a.state==state||!a.mixer)return;a.state=state;let clip=a.clips.find(x=>x.name==state);a.mixer.stopAllAction();if(clip)a.mixer.clipAction(clip).reset().play()}
species.forEach((f,i)=>{let b=document.createElement('button'),im=document.createElement('span'),tile=[0,3,2,4,5,1][i]
im.className='portrait';im.style.backgroundImage='url('+assets['portraits.png']+')';im.style.backgroundPosition=(tile%2?99:1)+'% '+[1,50,99][Math.floor(tile/2)]+'%'
b.title=i===5?'Mermaid / Merman':labels[i];b.setAttribute('aria-label',labels[i]);b.append(im);b.onclick=()=>dress(me,i);$('pick').append(b)})
function reset(){stopInput();for(let k of peers.keys())remove(k);speed=0;orbit=.48;pitch=.12;angle=-1.57;p.set(...(zone=='sea_world'?[55,9,10]:[0,10,0]));keys={}}
async function enter(){stopInput();
 let v=++version;ready=false;$('status').hidden=false;$('status').textContent='Loading '+'Coral Reef'+'…'
 let f='sea_world',[g,c]=await Promise.all([get(f),get(f+'_collision')]);if(v!=version)return
 if(world)scene.remove(world);world=g.scene;scene.add(world);zone=f;colliders=[]
 c.scene.traverse(o=>{if(o.isMesh)colliders.push(o)})
 let reef=f=='sea_world';scene.background=new T.Color(reef?0x148db4:0x075986);scene.fog=new T.FogExp2(scene.background,reef?.024:.009)
 reset();ready=true;welcome();$('status').hidden=true
}
function say(a,s){line(s,'',a.name);a.bubble.replaceChildren();if(/^:\w+$/.test(s)&&assets['emote_'+s.slice(1)+'.png']){let im=new Image();im.src=assets['emote_'+s.slice(1)+'.png'];a.bubble.append(im)}else a.bubble.textContent=s;clearTimeout(a.timer);a.timer=setTimeout(()=>a.bubble.replaceChildren(),5000)}

function send(s){if(s.trim()){if(s.trim().startsWith('/'))runCommand(s.trim());else{if(!remote)say(me,s);publish(s)}}$('chat').value='';$('chat').blur()}
onkeydown=e=>{if(!ready)return;if(e.key==='F8'&&me.owner){e.preventDefault();openMod();return}if(mod.open)return;if(e.key=='Escape'){stopInput();panel()}if(e.repeat&&!keys[e.code])return;if(e.target===$('chat')){if(e.key=='Enter')send(e.target.value);if(e.key=='Escape')e.target.blur();return}
 if(e.key=='Enter'){e.preventDefault();$('chat').focus();return}if(e.code=='KeyH'&&!e.repeat)$('tips').click()
 if(e.code=='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys[e.code]=1}
const hud=$('hud')
let drag=null,mouseYaw=0,mousePitch=0
// Consume pending pointer displacement on render frames, independent of mouse polling rate.
function updateMouse(dt){
 const blend=1-Math.exp(-dt/.024)
 const yaw=Math.abs(mouseYaw)<.0001?mouseYaw:mouseYaw*blend
 const tilt=Math.abs(mousePitch)<.0001?mousePitch:mousePitch*blend
 orbit+=yaw;pitch+=tilt
 mouseYaw-=yaw;mousePitch-=tilt
}
function endDrag(){
 const d=drag;drag=null
 if(d&&hud.hasPointerCapture(d.id))hud.releasePointerCapture(d.id)
}
function stopInput(){
 endDrag();mouseYaw=mousePitch=0;keys={};speed=0;me.swim=swim=false
}
function blockGameMenu(e){
 const shift=ready&&(e.shiftKey||keys.ShiftLeft||keys.ShiftRight)
 if(!shift&&e.target.closest?.('input,textarea,[contenteditable]'))return
 e.preventDefault()
}
window.addEventListener('contextmenu',blockGameMenu,true)
for(const type of ['pointerdown','mousedown','auxclick']){
 window.addEventListener(type,e=>{
  if(ready&&e.button===2&&e.shiftKey)blockGameMenu(e)
 },true)
}
hud.onpointerdown=e=>{
 if(!ready||e.target!==hud||drag||![0,2].includes(e.button))return
 e.preventDefault()
 document.activeElement?.blur()
 hud.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,mask:e.button===2?2:1,x:e.clientX,y:e.clientY}
}
hud.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!(e.buttons&drag.mask))return endDrag()
 mouseYaw-=(e.clientX-drag.x)*.006
 mousePitch=T.MathUtils.clamp(pitch+mousePitch+(e.clientY-drag.y)*.006,-1.15,1.2)-pitch
 drag.x=e.clientX;drag.y=e.clientY
}
hud.onpointerup=e=>{if(drag?.id===e.pointerId)endDrag()}
hud.onlostpointercapture=hud.onpointercancel=e=>{if(drag?.id===e.pointerId)stopInput()}
onkeyup=e=>keys[e.code]=0
onblur=$('chat').onfocus=stopInput
addEventListener('pagehide',stopInput)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()})


$( "hud").onwheel=e=>{if(e.target==$("hud"))zoom=T.MathUtils.clamp(zoom+e.deltaY*.004,1.6,20)}
const remote=location.origin==='http://127.0.0.1:8796'
const reserved=s=>s.normalize('NFKC').replace(/[\p{Cf}\p{Mn}\s]/gu,'').toLowerCase()==='mxrris'
let token='',id=crypto.randomUUID(),peers=new Map()
function api(path,body,auth=token){
 return fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body),keepalive:true})
}
function signOut(message=''){
 if(token)api('/logout',{}).catch(()=>{})
 mod.close();token='';me.owner=false;leave();saved=null;stage='login';$('chooser').hidden=true;$('login').hidden=false;$('name').select()
 $('loginError').textContent=message
}
async function postState(d){
 const current=token
 if(!current)return
 try{
  const res=await api('/state',d)
  if(current!==token)return
  if(res.status===401)return signOut('Session ended. Please reconnect.')
  if(res.status!==200)return
  const result=await res.json()
  if(current!==token)return
  if(result.notice)line(result.notice,'red')
  if(result.move)p.fromArray(result.move)
  if(result.echo)say(me,result.echo)
 }catch{}
}
const channel=remote?{postMessage:postState}:new BroadcastChannel('DiveInLocal1')
if(remote){
 const feed=new EventSource('/events')
 feed.onmessage=e=>{
  const data=JSON.parse(e.data)
  if(data.notice){if(ready)line('Owner • '+data.notice,'gold');return}
  channel.onmessage({data})
 }
}
const mod=$('moderation'),list=$('modList')
let bannedTab=false,rosterVersion='',loadingList=false
function modSelect(){
 const opt=list.selectedOptions[0]
 $('modActions').hidden=!opt||bannedTab
 $('unbanName').hidden=!opt||!bannedTab
 $('targetName').textContent=opt?opt.dataset.name:'Select a player'
 $('modStatus').textContent=''
}
async function refreshMod(){
 if(!mod.open||!me.owner||loadingList)return
 loadingList=true
 try{
  const res=await api('/players',{})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(!mod.open)return
  $('slotCount').textContent=data.total+' / '+data.limit+' slots'
  const rows=bannedTab?data.bans.map(name=>({id:name,name})):data.players
  const signature=JSON.stringify([bannedTab,rows])
  if(signature===rosterVersion)return
  rosterVersion=signature
  const previous=list.value
  list.replaceChildren(...rows.map(row=>{
   const option=new Option(row.name+(bannedTab?'':'  ·  '+'Coral Reef'+(row.muted?'  ·  Muted':'')),row.id)
   option.dataset.name=row.name
   return option
  }))
  list.value=previous
  $('modEmpty').hidden=!!rows.length
  $('modEmpty').textContent=bannedTab?'No banned names.':'No other players online.'
  list.hidden=!rows.length
  modSelect()
 }catch{$('modStatus').textContent='Unable to refresh players.'}
 finally{loadingList=false}
}
function switchMod(banned){
 bannedTab=banned;rosterVersion='';list.replaceChildren();modSelect()
 $('showOnline').setAttribute('aria-pressed',String(!banned))
 $('showBans').setAttribute('aria-pressed',String(banned))
 refreshMod()
}
function openMod(){
 if(!ready||!me.owner)return
 if(mod.open)return mod.close()
 stopInput();panel();mod.showModal();switchMod(false)
}
$('modOpen').onclick=openMod
$('modClose').onclick=()=>mod.close()
$('showOnline').onclick=()=>switchMod(false)
$('showBans').onclick=()=>switchMod(true)
list.onchange=modSelect
setInterval(refreshMod,1800)
for(const button of mod.querySelectorAll('[data-cmd]'))button.onclick=async()=>{
 const opt=list.selectedOptions[0],cmd=button.dataset.cmd
 if(!opt)return
 const name=opt.dataset.name
 if(['kick','ban'].includes(cmd)&&!confirm((cmd==='ban'?'Ban this name until the server restarts':'Disconnect this player')+' — '+name+'?'))return
 try{
  const res=await api('/command',{cmd,arg:name+(cmd==='mute'?' '+$('modDuration').value:''),targetId:bannedTab?undefined:opt.value})
  const message=res.ok?await res.json():'Action denied.'
  await refreshMod()
  $('modStatus').textContent=message
 }catch{$('modStatus').textContent='Connection failed.'}
}

function adminHelp(){
 line('/kick /ban /unban /warn /mute /unmute /goto /bring + name','gold')
 line('/mute Name 60 • /announce Message • /invisible','gold')
}
async function runCommand(text){
 const [cmd,...args]=text.slice(1).trim().split(/\s+/),arg=args.join(' ')

 if(!me.owner)return line('Owner access required.','red')
 if(cmd==='help')return adminHelp()
 try{
  let res=await api('/command',{cmd:cmd.toLowerCase(),arg})
  line(res.ok?await res.json():'Command denied.','gold')
 }catch{line('Server unavailable.','red')}
}
const dialog=$('ownerLogin'),pw=$('ownerPass')
let pending=false
async function authenticate(name,password){
 if(pending)return
 pending=true
 const error=dialog.open?$('ownerError'):$('loginError')
 error.textContent=''
 try{
  if(remote){
   const response=await api('/login',{name,password})
   const data=await response.json()
   if(!response.ok){error.textContent=data||'Login failed.';pw.focus();return}
   token=data.token;id=data.id;me.owner=data.owner;me.name=data.name
  }else{me.name=name;me.owner=false}
  loadSocial();dialog.close();showCharacters()
 }catch{error.textContent='Cannot connect to the game server.'}
 finally{pending=false}
}
$('ownerCancel').onclick=()=>{if(!pending)dialog.close()}
dialog.oncancel=e=>{if(pending)e.preventDefault()}
dialog.onclose=()=>{pw.value='';$('ownerError').textContent=''}
$('ownerForm').onsubmit=e=>{
 e.preventDefault()
 const password=pw.value;pw.value=''
 authenticate('Mxrris',password)
}
document.querySelector('#login form').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim()
 if(!name||pending)return
 $('loginError').textContent=''
 if(reserved(name)){
  if(!remote){$('loginError').textContent='Owner login requires http://127.0.0.1:8796/';return}
  dialog.showModal();pw.focus();return
 }
 authenticate(name)
}

function publish(msg=''){if(ready)channel.postMessage({id,zone,msg,name:me.name,eye,style:me.style,i:me.index,p:p.toArray(),fast:!!me.fast&&swim,angle,swim})}
setInterval(publish,100);onpagehide=()=>{if(remote&&token)api('/logout',{}).catch(()=>{});else channel.postMessage({id,bye:true})}
function remove(k){let a=peers.get(k);if(a){scene.remove(a.root);a.tag.remove();peers.delete(k)}}
channel.onmessage=({data:d})=>{if(d.id==id)return;if(d.bye)online.delete(d.id);else online.set(d.id,Date.now());if(!ready||d.bye||d.zone!=zone)return remove(d.id)
 let a=peers.get(d.id);if(!a){a=player(d.name);peers.set(d.id,a);applySocial(a);a.root.position.fromArray(d.p);if(id>d.id&&p.distanceTo(a.root.position)<.2)p.z+=1.55}
 if(Number.isInteger(d.eye)&&d.eye>=0&&d.eye<17&&d.eye!==a.eye){a.eye=d.eye;paint(a)}if(Array.isArray(d.style)&&d.style.length==5&&d.style.every(c=>/^#[0-9a-f]{6}$/i.test(c))&&String(a.style)!=String(d.style)){a.style=d.style;paint(a)}a.owner=remote&&d.owner===true;if(a.name!==d.name){a.name=d.name;applySocial(a)}a.time=Date.now();a.dest=new V(...d.p);a.root.rotation.y=d.angle;a.swim=d.swim;a.fast=d.fast===true;if(d.i!=a.index||(d.i===5&&male(a)!==(a.variant==="merman")))dress(a,d.i);if(d.msg&&!a.quiet)say(a,d.msg)}
function tick(a,dt){if(a.blocked)return;animate(a,a.swim)
 const targetRate=a.fast?1.5:1
 a.strokeRate=a.swim?T.MathUtils.lerp(a.strokeRate||1,targetRate,1-Math.exp(-dt*12)):1
 a.mixer?.update(dt*a.strokeRate);a.label.textContent=(a.owner?'★ ':'')+a.name;a.tag.style.color=a.owner?'#ffdf67':'';let q=a.root.position.clone();q.y+=[.51,.72,.92,.78,.62,1.18][a.index];q.project(camera);a.tag.hidden=q.z>1||q.z< -1;a.tag.style.left=(q.x+1)*50+'%';a.tag.style.top=(1-q.y)*50+'%'}
// Water refracts sunlight across opaque scenery in world space.
const waterTime={value:0}
function sunlight(mat,key,f){
 reefSurface(mat,key,f)
 if(mat.transparent||key==='sand'||key==='oceanbg_gradient')return
 mat.customProgramCacheKey=()=> 'sunlight-'+f
 mat.onBeforeCompile=s=>{
  s.uniforms.waterTime=waterTime
  s.vertexShader='varying vec3 sunPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nsunPos=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='varying vec3 sunPos; uniform float waterTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 waterUV=(sunPos.xz+sunPos.y*vec2(.34,-.24))*${f==='sea_world'?'1.0':'0.34'};
   float wt=waterTime*.48;
   float swell=sin(waterUV.x*.71+wt+sin(waterUV.y*.54-wt))+cos(waterUV.y*.87+wt*.73);
   float rays=sin(waterUV.x*2.7+swell+wt)+cos(waterUV.y*3.1-swell*.8)+.42*sin((waterUV.x+waterUV.y)*4.1-wt);
   float footprint=fwidth(rays);
   float glint=(1.-smoothstep(.0,.21+footprint,abs(rays)))*(1.-smoothstep(.15,.8,footprint));
   outgoingLight*=1.04+swell*.085;
   outgoingLight+=(outgoingLight*.38+vec3(.014,.042,.05))*glint*(.27+.73*abs(dot(normal,viewMatrix[1].xyz)));
   #include <opaque_fragment>
  `)
 }
}
const rim=new T.DirectionalLight(0x75eeff,.73)
rim.position.set(3,4,-7);scene.add(rim)

// One point draw for floating bubbles and a short swimming wake.
const ambientCount=720,total=ambientCount+42,xyz=new Float32Array(total*3),sizes=new Float32Array(total)
const air=new T.BufferGeometry()
air.setAttribute('position',new T.BufferAttribute(xyz,3))
air.setAttribute('diameter',new T.BufferAttribute(sizes,1))
const bubbles=new T.Points(air,new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{pixelScale:{value:1}},
 vertexShader:`
 attribute float diameter;
 uniform float pixelScale;
 varying float fade;
 void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
  float d=length(eye.xyz);
  fade=smoothstep(.8,2.4,d)*(1.-smoothstep(10.,19.,d))*step(.001,diameter);
  gl_PointSize=clamp(pixelScale*diameter/max(.1,-eye.z),1.,46.);
 }`,
 fragmentShader:`
 varying float fade;
 void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float radius=length(q);
  float edge=smoothstep(.54,.91,radius)*(1.-smoothstep(.86,1.,radius));
  float sparkle=1.-smoothstep(.04,.31,length(q+vec2(.35,.44)));
  float alpha=.052*(1.-smoothstep(.8,1.,radius))+edge*(.44-.19*q.y)+sparkle*.94;
  gl_FragColor=vec4(mix(vec3(.48,.91,1.),vec3(1.),sparkle),alpha*fade);
  #include <colorspace_fragment>
 }`
}))
bubbles.frustumCulled=false;scene.add(bubbles)
let bubbleZone,emit=0,cursor=0
const life=new Float32Array(total)
function updateWater(dt){
 const t=waterTime.value+=dt,reset=bubbleZone!==zone
 bubbleZone=zone
 if(reset){life.fill(0);sizes.fill(0)}
 if(swim&&(emit-=dt)<=0){
  emit=.094
  let i=ambientCount+cursor++%42
  life[i]=1.85
  xyz[i*3]=p.x+Math.sin(angle)*.46+Math.random()*.32-.16
  xyz[i*3+1]=p.y+.12
  xyz[i*3+2]=p.z+Math.cos(angle)*.46+Math.random()*.32-.16
 }
 for(let i=0;i<total;i++){
  let k=i*3
  if(i<ambientCount){
   if(reset){
    for(let j=0;j<3;j++)xyz[k+j]=p.getComponent(j)+Math.random()*38-19
    sizes[i]=.055+.28*Math.random()**2
   }
   for(let j=0;j<3;j++)xyz[k+j]-=38*Math.round((xyz[k+j]-p.getComponent(j))/38)
  }else{
   life[i]=Math.max(0,life[i]-dt)
   sizes[i]=(.065+.025*(i%4))*Math.min(1,life[i]*2)
   if(!life[i])continue
  }
  xyz[k]+=Math.sin(t*1.7+i)*dt*.13
  xyz[k+1]+=dt*(.45+sizes[i]*2)
  xyz[k+2]+=Math.cos(t*2+i)*dt*.1
 }
 air.attributes.position.needsUpdate=air.attributes.diameter.needsUpdate=true
 bubbles.material.uniforms.pixelScale.value=r.domElement.height*.98
}

let dust=new Float32Array(1500)
for(let i=0;i<dust.length;i++)dust[i]=Math.random()*40-20
let cloud=new T.BufferGeometry();cloud.setAttribute('position',new T.BufferAttribute(dust,3))
const motes=new T.Points(cloud,new T.PointsMaterial({color:0xbfffff,opacity:.43,transparent:true,size:.042,depthWrite:false}));scene.add(motes)
const glow=new T.PointLight(0xfffaff,7,9);scene.add(glow)
function step(dt){
 updateMouse(dt)
 let axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b]),turn=axis('KeyA','KeyD')||axis('ArrowLeft','ArrowRight'),go=axis('KeyW','KeyS')||axis('ArrowUp','ArrowDown'),up=keys.KeyC?-1:0,reef=zone=='sea_world'
 if(go&&!drag)orbit*=Math.exp(-dt*3);angle+=turn*dt*Math.PI/2;me.root.rotation.y=angle
 let max=reef?5:15,boost=go&&(keys.ShiftLeft||keys.ShiftRight)?1.5:1,cap=max*boost;speed=T.MathUtils.clamp(speed+dt*10*boost*go,-cap,cap);if(!go)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*40)
 let v=new V(-Math.sin(angle)*speed,up*max*.78,-Math.cos(angle)*speed),length=v.length()*dt
 me.swim=swim=length>.001;me.fast=swim&&boost>1
 if(swim){ray.set(p,v.normalize());ray.far=length+.4;let hit=ray.intersectObjects(colliders,false)[0];if(hit){let n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);v.addScaledVector(n,-n.dot(v))}p.addScaledVector(v,length)}
 p.y=T.MathUtils.clamp(p.y,reef?-5:-120,25);p.x=T.MathUtils.clamp(p.x,reef?-90:-180,reef?100:180);p.z=T.MathUtils.clamp(p.z,reef?-95:-100,reef?95:44)
 let dir=new V(Math.sin(angle+orbit)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle+orbit)*Math.cos(pitch))
 ray.set(p,dir);ray.far=zoom;let stop=ray.intersectObjects(colliders,false)[0]
 camera.position.copy(p).addScaledVector(dir,stop?Math.max(.7,stop.distance-.2):zoom);camera.lookAt(p);camera.updateMatrixWorld()
 for(let [k,a] of peers){if(Date.now()-a.time>6000){remove(k);continue}a.root.position.lerp(a.dest,Math.min(1,dt*12));tick(a,dt)}
 tick(me,dt);for(let [k,t] of online)if(Date.now()-t>6000)online.delete(k);let count=(1+peers.size)+' local / '+(1+online.size)+' online';if($('info').dataset.count!=count){$('info').dataset.count=count;$('info').textContent=(me.index===5&&male(me)?'Merman':labels[me.index])+' | '+count}let h=$('history').querySelector('.gold');if(h&&h.dataset.count!=count){h.dataset.count=count;h.textContent='Welcome '+me.name+'! You are in Coral Reef. Players in this world: '+(1+peers.size)+'. Online in total: '+(1+online.size)+'.'}
 glow.position.copy(camera.position)
 for(let i=0;i<dust.length;i+=3){dust[i+1]+=dt*.35;for(let j=0;j<3;j++){let delta=dust[i+j]-p.getComponent(j);dust[i+j]-=Math.round(delta/40)*40}}
 cloud.attributes.position.needsUpdate=true;motes.frustumCulled=false
 updateWater(dt);r.render(scene,camera)
}
const bg=id=>$(id).style.backgroundImage='url('+assets[id]+')'
$('art').src=assets['front_splash_restored.png']
for(let [id,file] of [['heading','characters'],['available','available']])$(id).src=assets['FE_text_'+file+'.png']

for(let id of ['left','center','right']){
 bg(id)
 $(id).onclick=()=>{if(id=='center'){mouseYaw=mousePitch=0;orbit=0;pitch=.12}else orbit+=id=='left'?.55:-.55}
}
for(let id of ['send','emote','globe','profile','tips'])bg(id)

// Personal chat/visibility preferences are local to this browser and swimmer.
const socialKey=name=>name.normalize('NFKC').replace(/[\p{Cf}\p{Mn}\s]/gu,'').toLowerCase()
const socialStore=()=> 'DiveIn.social.v1.'+socialKey(me.name)
let muted=new Set(),blocked=new Set(),rosterKey=''
function loadSocial(){
 muted=new Set();blocked=new Set();rosterKey=''
 try{
  const prefs=JSON.parse(localStorage.getItem(socialStore()))
  if(Array.isArray(prefs?.muted))muted=new Set(prefs.muted)
  if(Array.isArray(prefs?.blocked))blocked=new Set(prefs.blocked)
 }catch{}
 for(const a of peers.values())applySocial(a)
}
function applySocial(a){
 const k=socialKey(a.name)
 a.blocked=blocked.has(k)
 a.quiet=a.blocked||muted.has(k)
 a.root.visible=!a.blocked
 if(a.blocked)a.tag.hidden=true
 if(a.quiet){clearTimeout(a.timer);a.bubble.replaceChildren()}
}
function socialButtons(li,name){
 const k=socialKey(name)
 const mute=document.createElement('button'),block=document.createElement('button')
 function render(){
  const m=muted.has(k),b=blocked.has(k)
  mute.disabled=b
  mute.textContent=b?'Muted':m?'Unmute':'Mute'
  block.textContent=b?'Unblock':'Block'
  mute.title=b?'Unblock to change chat settings':m?'Show new messages':'Hide chat, emotes and bubbles'
  block.title=b?'Show this swimmer again':'Hide this swimmer and their messages for you'
  for(const btn of [mute,block])btn.setAttribute('aria-label',btn.textContent+' '+name)
  mute.setAttribute('aria-pressed',String(m||b))
  block.setAttribute('aria-pressed',String(b))
  li.classList.toggle('blocked',b)
 }
 function toggle(set){
  if(set.has(k))set.delete(k);else set.add(k)
  for(const a of peers.values())if(socialKey(a.name)===k)applySocial(a)
  if(muted.has(k)||blocked.has(k)){
   for(const el of [...$('history').children])if(el.dataset.sender===k)el.remove()
  }
  try{localStorage.setItem(socialStore(),JSON.stringify({muted:[...muted],blocked:[...blocked]}))}catch{}
  render()
 }
 mute.onclick=()=>toggle(muted)
 block.onclick=()=>toggle(blocked)
 render();li.append(mute,block)
}
function updateRoster(){
 if($('account').hidden||!ready)return
 let rows=[me,...Array.from(peers.values()).sort((a,b)=>a.name.localeCompare(b.name))]
 let key=JSON.stringify([zone,...rows.map(a=>[a.name,a.index,male(a),a.owner])])
 if(key===rosterKey)return
 rosterKey=key
 $('population').textContent='Coral Reef'+' · '+rows.length+(rows.length===1?' player':' players')
 const roster=$('roster'),scroll=roster.scrollTop
 roster.replaceChildren(...rows.map(a=>{
  const li=document.createElement('li'),type=document.createElement('small'),info=document.createElement('div')
  type.textContent=a.index===5&&male(a)?'Merman':labels[a.index]
  let portrait=$('pick').children[a.index].firstChild.cloneNode();portrait.alt=''
  info.append(document.createTextNode((a.owner?'★ ':'')+a.name+(a===me?' (you)':'')),type)
  li.append(portrait,info)
  if(a!==me)socialButtons(li,a.name)
  return li
 }))
 roster.scrollTop=scroll
}

setInterval(updateRoster,250)
function panel(id){for(let el of document.querySelectorAll('#hud .panel'))el.hidden=el.id!=id||!el.hidden;updateRoster()}
for(let [key,id] of Object.entries({globe:'worlds',profile:'account',tips:'help',emote:'faces'}))$(key).onclick=()=>panel(id)
for(let file of Object.keys(assets).filter(s=>s.startsWith('emote_'))){
 let b=document.createElement('button'),im=new Image();im.src=assets[file];b.title=file.slice(6,-4);b.append(im);b.onclick=()=>{send(':'+b.title);panel()};$('faces').append(b)
}
$('send').onclick=()=>send($('chat').value)

$('reset').onclick=()=>{panel();reset()}
function line(s,cls='',name=''){
 let el=document.createElement('div'),h=$('history');el.className=cls
 if(name){el.dataset.sender=socialKey(name);let n=document.createElement('b');n.textContent=name+': ';el.append(n)}
 el.append(document.createTextNode(s));h.append(el);if(h.children.length>120)h.firstChild.remove();h.scrollTop=h.scrollHeight
}
let online=new Map()
function welcome(){
 $('info').dataset.count=''
 $('history').replaceChildren()
 line('Welcome '+me.name+'! You are in Coral Reef.','gold')
 $('modOpen').hidden=!me.owner;if(me.owner)line('Owner • F8 for moderation • /help for commands','gold')
 line('Please keep chat friendly. Never share personal information.','red')
}
let stage='login',preview=new T.Scene(),lens=new T.PerspectiveCamera(36,1,.01,100),focus=new V(),span=1
preview.add(new T.HemisphereLight(0xffffff,0xc2e8ff,2.1),light.clone())
const options={Hair:['sh_hair','#c24649'],Skin:['sh_skin','#ffdaab'],Lips:['sh_lips','#dc6677'],Shirt:['shirt','#b889ce'],Tail:['pants_01','#088550']}
me.style=Object.values(options).map(v=>v[1])
function paint(a){
 if(a.index!=5||!a.model)return
 a.model.traverse(o=>{if(o.isMesh)o.material.forEach(m=>{let i=Object.values(options).findIndex(([key])=>m.name.replace('riphead_','')==key)
 if(['skin_eyes','eye_skin','mouth_skin'].includes(m.name)){
 const face=male(a)?a.eye-9:0
 m.map=m.name==='skin_eyes'?eyeMaps[a.eye]||eyeMaps[0]:faceMaps[m.name==='eye_skin'?face%2:2+Math.floor(face/2)];m.color.set(a.style?.[1]||'#ffdaab')
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', 'vec4 iris=texture2D(map,vMapUv); diffuseColor.rgb=mix(diffuseColor.rgb,iris.rgb,iris.a);')}
 }if(i>=0)m.color.set(a.style?.[i]||me.style[i])})})
}
Object.keys(options).forEach((key,i)=>{
 let l=document.createElement('label'),input=document.createElement('input'),s=document.createElement('span');input.type='color';input.value=me.style[i];s.textContent=key
 input.oninput=()=>{me.style[i]=input.value;paint(me)};l.append(input,s);$('palette').append(l)
})
function frame(){
 me.root.rotation.set(0,0,0);me.root.position.set(0,0,0);me.root.updateMatrixWorld(true)
 let box=new T.Box3().setFromObject(me.root,true);box.getCenter(focus);span=box.getSize(new V()).length()
}
function showCharacters(){
 panel();keys={};ready=false;stage='picker';$('login').hidden=$('hud').hidden=true;$('chooser').hidden=false
 $('choices').hidden=false;$('custom').hidden=true;document.body.style.background=''
 preview.add(me.root);if(me.index<0)dress(me,0);else frame()
}
function leave(){stopInput();if(ready){saved={pos:p.clone(),angle};channel.postMessage({id,bye:true})}ready=false;keys={};panel();$('hud').hidden=true}
let saved
$('change').onclick=()=>{leave();showCharacters()}
$('nick').onclick=()=>signOut()
$('back').onclick=showCharacters
$('next').onclick=()=>{
 if(me.index!=5)return join()
 $('choices').hidden=true;$('custom').hidden=false;document.body.style.background='radial-gradient(ellipse at 42% 23%,#f1faff,#b6d6f5 45%,#588edc)'
}
$('done').onclick=join
async function join(){
 stage='play';scene.add(me.root);$('chooser').hidden=true;$('hud').hidden=false;document.body.style.background=''
 if(saved){p.copy(saved.pos);angle=saved.angle;saved=null;ready=true;welcome()}else await enter()
}
function renderPreview(dt){
 if(!me.model)return
 me.mixer?.update(dt)
 let custom=!$('custom').hidden
 lens.aspect=innerWidth/innerHeight
 lens.setViewOffset(innerWidth,innerHeight,innerWidth*(custom?.24:.145),0,innerWidth,innerHeight)
 let d=span*(custom?1.56:[1.55,1.43,1.16,1.93,1.65,2.25][me.index])*Math.max(1,1.14/lens.aspect)
 lens.position.copy(focus).add(new V(custom?0:-.26,custom?.02:.23,-1).normalize().multiplyScalar(d))
 lens.lookAt(focus);r.render(preview,lens)
}
const eyeMaps=Array.from({length:9},(_,i)=>{
 const texture=new T.TextureLoader().load(assets['female_eyes_0'+(i+1)+'.png'])
 texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;return texture
})
let eye=0
function eyeMesh(geom,start,length,mat){
 const {position,uv}=geom.attributes
 for(let k=start;k<start+length;k++){
  let n=geom.index.getX(k)
  uv.setXY(n,(Math.abs(position.getX(n))-.011)/.09,(.790-position.getZ(n))/.05)
 }
 uv.needsUpdate=true
 mat.map=eyeMaps[0];mat.alphaTest=0;mat.color.set(0xffffff)
}
const faceMaps=['male_eyes01','male_eyes02','male_mouth_01','male_mouth_02','male_mouth_03','male_mouth_04'].map(name=>{
 const t=new T.TextureLoader().load(assets[name+'.png']);t.flipY=false;t.colorSpace=T.SRGBColorSpace;return t
})
const male=a=>a.eye>=9&&a.eye<17
const merColors=[me.style,['#603824','#edb988','#dc6677','#167296','#008975']]
let femaleEye=0,maleEye=0,mouth=0
function choice(title,action){
 const row=document.createElement('label')
 for(const delta of [-1,1]){
  const b=document.createElement('button');b.className='eye';b.textContent=delta<0?'◀':'▶';b.title=(delta<0?'Previous ':'Next ')+title
  b.onclick=()=>action(delta);row.append(b)
  if(delta<0){const s=document.createElement('span');s.style.flex='3';row.append(s)}
 }
 return row
}
const genderRow=choice('gender',()=>setFace(!male(me)))
const eyeRow=choice('eyes',delta=>{
 if(male(me))maleEye=1-maleEye
 else femaleEye=(femaleEye+delta+9)%9
 setFace(male(me))
})
const mouthRow=choice('mouth',delta=>{mouth=(mouth+delta+4)%4;setFace(true)})
const lips=$('palette').children[2]
$('palette').insertBefore(eyeRow,lips.nextSibling)
$('palette').insertBefore(mouthRow,lips)
$('palette').prepend(genderRow)
function setFace(isMale){
 const changed=male(me)!==isMale
 me.eye=eye=isMale?9+mouth*2+maleEye:femaleEye
 genderRow.children[1].textContent=isMale?'Male':'Female'
 eyeRow.children[1].textContent='Eyes '+(1+(isMale?maleEye:femaleEye))
 mouthRow.children[1].textContent='Mouth '+(mouth+1)
 mouthRow.hidden=!isMale;lips.hidden=isMale
 if(changed){
  me.style=merColors[Number(isMale)]
  $('palette').querySelectorAll('input').forEach((el,i)=>el.value=me.style[i])
  dress(me,5)
 }
 else paint(me)
}
setFace(false)

let frames=0,lastFPS=performance.now()
r.setAnimationLoop(()=>{
 if(ready){
  if(!frames&&$('perf').hidden){$('perf').textContent='FPS ...';$('perf').hidden=false}
  frames++
  const now=performance.now()
  if(now-lastFPS>=1000){
   $('perf').textContent=Math.round(1000*frames/(now-lastFPS))+' FPS  ·  '+(peers.size+1)+' in world'
   $('perf').hidden=false
   frames=0;lastFPS=now
  }
 }else{frames=0;lastFPS=performance.now();if(!$("perf").hidden)$("perf").hidden=true}
 let dt=Math.min(.05,clock.getDelta());if(ready)step(dt);else if(stage=='picker')renderPreview(dt)})

