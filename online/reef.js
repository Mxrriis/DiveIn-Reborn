const reefScale=1.56
const reefLife=new T.Group(),tunnels=[],corals=[],schools=[]
const skyLight=scene.children.find(o=>o.isHemisphereLight)
const seaDay=new T.Color(0x148db4),seaNight=new T.Color(0x072455),seaCloud=new T.Color(0x427e96)
const cycleLabel=document.createElement('div')
$('worlds').append(cycleLabel)
function grotto(x,z,rotation,hue){
 const uv=[],points=[],indices=[],colors=[],cols=20,rows=16,base=new T.Color(0x79a9c5)
 for(let row=0;row<=rows;row++){
  const t=row/rows,depth=20*t-10
  for(let col=0;col<cols;col++){
   const outer=col>=10,k=outer?19-col:col,theta=k*Math.PI/9
   const rough=.29*Math.sin(row*13.8+k*43)+.19*Math.sin(k*57+row*2)
   const radius=(outer?6.7+Math.sin(t*Math.PI)*1.5:3.85)+rough
   const y=k===0||k===9?-5:Math.sin(theta)*(radius+1)+.3
   uv.push(col*.36,t*4);points.push(Math.cos(theta)*radius+1.6*Math.sin(t*5.8),y,depth+rough*.94)
   const shade=base.clone().lerp(new T.Color(0x98cddb),Math.max(0,rough+.2)).multiplyScalar(outer?1.55:1.13)
   colors.push(...shade.toArray())
  }
  for(let j=0;j<cols;j++){
   let a=row*cols+j,b=row*cols+(j+1)%cols
   if(row<rows)indices.push(a,b,a+cols,b,b+cols,a+cols)
  }
  } for(const row of [0,rows]){for(let k=0;k<9;k++){
   let a=row*cols+k,b=row*cols+19-k
   const baseIndex=points.length/3
   for(const v of [a,b,a+1,b-1]){
    points.push(...points.slice(v*3,v*3+3));colors.push(...colors.slice(v*3,v*3+3))
    uv.push(points[v*3]*.28,points[v*3+1]*.28)
   }
   indices.push(baseIndex,baseIndex+1,baseIndex+2,baseIndex+1,baseIndex+3,baseIndex+2)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals()
 let stone
 world.traverse(o=>{if(o.isMesh&&!stone)stone=[].concat(o.material).find(m=>m.name==='brainblue')?.map})
 const rock=new T.Mesh(geo,new T.MeshStandardMaterial({map:stone,color:0xe4ffff,vertexColors:true,side:T.DoubleSide,flatShading:true}))
 rock.position.set(x,0,z);rock.rotation.y=rotation;reefLife.add(rock);tunnels.push(rock)
 const crystal=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({color:hue,emissive:hue,emissiveIntensity:.43,flatShading:true}),56)
 const obj=new T.Object3D()
 for(let j=0;j<56;j++){
 const t=(j%14)/14,side=j%2?1:-1
 obj.position.set(1.6*Math.sin(t*5.8)+side*(3.52+.18*Math.cos(j)),1.6+Math.sin(j*4)*1.3,20*t-9.6+.24*Math.cos(j))
 obj.scale.set(.16,.76+.24*Math.sin(j),.21);obj.rotation.z=side*(.8+.45*Math.sin(j*13))
 obj.updateMatrix();crystal.setMatrixAt(j,obj.matrix)
 }
 rock.add(crystal)
 const lamp=new T.PointLight(hue,18,8);lamp.position.y=2;rock.add(lamp)
}
function shoal(){
 const shape=new T.BufferGeometry(),verts=[],painted=[]
 function tri(a,b,c,color){verts.push(...a,...b,...c);for(let n=0;n<3;n++)painted.push(...new T.Color(color).toArray())}
 const ring=[[0,.13,0],[.09,0,0],[0,-.1,0],[-.09,0,0]]
 for(let j=0;j<4;j++){
 const a=ring[j],b=ring[(j+1)%4]
 tri(a,b,[0,0,-.29],j===0||j===3?0x71d2e8:0xe9ffff)
 tri(b,a,[0,0,.25],0x57b8ec)
 }
 tri([0,0,.17],[0,.14,.4],[0,-.14,.4],0xffc457)
 tri([0,.09,-.07],[0,.2,.11],[0,.08,.08],0xffce65)
 for(const side of [-1,1])tri([side*.068,.055,-.125],[side*.068,.005,-.125],[side*.055,.03,-.18],0x051635)
 shape.setAttribute('position',new T.Float32BufferAttribute(verts,3));shape.setAttribute('color',new T.Float32BufferAttribute(painted,3));shape.computeVertexNormals()
 const fish=new T.InstancedMesh(shape,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.48}),anchors.length*12)
 fish.frustumCulled=false;reefLife.add(fish)
 for(let j=0;j<anchors.length*12;j++){
  const fish=new T.Object3D()
  fish.userData.escape=new V()
  fish.userData.steer=new V()
  schools.push(fish)
 }
 return fish
}
let fishGroup
function installReef(){
 if(!reefLife.parent){
 scene.add(reefLife);grotto(52,35,.48,0x24eacb);grotto(67,-36,-.65,0xaf71ff)
 fishGroup=shoal();populateCrabs()
 world.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){
 if(/brain|coral|purple_alpha|blueberry|orangefiller/.test(m.name)){
 m.emissiveMap=m.map;m.emissive.set(/purple|red/.test(m.name)?0xff50aa:0x36ffed);m.needsUpdate=true;corals.push(m)
 }
 }})
 }
 // Use the rendered wall for movement and camera collision on each join.
 colliders=colliders.filter(o=>o.name!=='pCylinder51')
 reefLife.updateMatrixWorld(true)
 colliders.push(world.getObjectByName('pCylinder51'),...reefLife.children.filter(o=>o.userData.ledge),...tunnels)
}
// Local reef coordinates and optional orbit radius for narrower passages.
const anchors=[[56,10,9,7],
[64,14,-9,7],
[43,8,18,7],
[50,12,-27,7],
[64,11,32,7],
[77,16,10,7],
[46,5,-72,3],
[60,11,-60,3],
[78,6,-56,3],
[51,4,-47,5],
[88,5,-34,3],
[76,3,-23,4],
[45,3,-19,4],
[91,6,0,3],
[88,5,27,5],
[76,2,37,4],
[57,7,52,5],
[81,9,51,3],
[68,4,65,4],
[46,5,73,3],
[39,4,35,4],
[32,2,13,4],
[55,-1,5,3],
[24,4,5,3],
[-7,3,6,3],
[-13,4,37,4],
[-26,3,22,2],
[0,10,24,2]]
const timeBadge=document.createElement('button')
timeBadge.id='timeBadge'
timeBadge.type='button'
timeBadge.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21"><g class="solar"><circle cx="12" cy="12" r="5" fill="#ffdd70"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" stroke="#fff4af" stroke-width="2" stroke-linecap="round"/></g><g class="lunar"><path fill="#d5faff" d="M14 2A10 10 0 1 0 22 15A9 9 0 0 1 14 2Z"/><path fill="#fff4b6" d="M18 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></g></svg><span></span>'
$('perf').after(timeBadge)
theme.textContent+=`
#timeBadge{position:absolute;left:12px;top:49px;display:flex;gap:5px;align-items:center;padding:4px 10px 4px 6px;border-radius:20px;border:1px solid #94eeff9c;background:linear-gradient(#117fa1,#034361);color:white;font:bold 13px Arial;box-shadow:0 2px 6px #00263c66;cursor:pointer}
#timeBadge:hover,#timeBadge:focus-visible{border-color:white;filter:brightness(1.18)}
#timeBadge.night{background:linear-gradient(#36477f,#101f48)}
#timeBadge g{transform-origin:center;transition:opacity .45s}
#timeBadge .solar{animation:reefOrbit 20s linear infinite}
#timeBadge .lunar{animation:reefRock 3s ease-in-out infinite alternate}
#timeBadge.night .solar,#timeBadge:not(.night) .lunar{opacity:0}
@keyframes reefOrbit{to{transform:rotate(360deg)}}
@keyframes reefRock{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
@media(prefers-reduced-motion:reduce){#timeBadge g{animation:none;transition:none}}
`
let fixedPhase=null,shownPhase=null,shownNight=null
const autoTime=document.createElement('input')
autoTime.type='checkbox';autoTime.checked=true;autoTime.id='autoTime'
function setTimeMode(phase){
 fixedPhase=phase
 autoTime.checked=phase===null
}
timeBadge.onclick=()=>setTimeMode((fixedPhase===null?shownNight:fixedPhase===Math.PI)?0:Math.PI)
queueMicrotask(()=>{
 const row=document.createElement('label')
 row.append('Automatic day/night cycle',autoTime)
 $('graphicsRows').append(row)
 autoTime.onchange=()=>setTimeMode(autoTime.checked?null:shownNight?Math.PI:0)
 $('defaults').addEventListener('click',()=>setTimeMode(null))
})
function localPhase(secs,dt){
 const tau=2*Math.PI,target=fixedPhase??(secs%1200/1200*tau)
 if(shownPhase===null)shownPhase=target
 const delta=(target-shownPhase+tau*1.5)%tau-Math.PI
 const step=Math.max(0,dt)*2.6
 shownPhase=Math.abs(delta)<=step?target:(shownPhase+Math.sign(delta)*step+tau)%tau
 const night=Math.cos(shownPhase)<0
 if(night!==shownNight){
  shownNight=night
  timeBadge.classList.toggle('night',night)
  timeBadge.lastChild.textContent=night?'Night':'Day'
  timeBadge.title='Switch to '+(night?'day':'night')+' for your view. Restore automatic time in Settings.'
  timeBadge.setAttribute('aria-label',(night?'Night. Switch to day':'Day. Switch to night'))
 }
 timeBadge.style.top=gfx.fps?'49px':'16px'
 return shownPhase
}

// A bounded pool shares the existing underwater bubble shader.
let foam,foamCursor=0
const bursts=[],capacity=192
function burstAt(origin,leaving=false){
 if(!gfx.bubbles||p.distanceToSquared(origin)>19*19)return
 if(!foam){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*3),3))
  g.setAttribute('diameter',new T.BufferAttribute(new Float32Array(capacity),1))
  foam=new T.Points(g,bubbles.material);foam.frustumCulled=false;scene.add(foam)
 }
 for(let i=0;i<Math.ceil((leaving?15:25)*gfx.bubbles/100);i++){
  const a=i*2.4,r=.25+Math.random()*.72
  bursts[foamCursor++%capacity]={origin:origin.clone(),x:r*Math.cos(a),z:r*Math.sin(a),age:0,
   speed:.85+Math.random()*1.25,size:.07+.16*Math.random(),duration:1.1+Math.random()*.9}
 }
}
function updateBursts(dt){
 if(!foam)return
 const {position,diameter}=foam.geometry.attributes
 let count=0
 for(const b of bursts){
  if(!b|| (b.age+=dt)>=b.duration)continue
  const f=b.age/b.duration,r=.44+1.25*(1-(1-f)**3)
  position.setXYZ(count,b.origin.x+b.x*r,b.origin.y-.38+b.age*b.speed,b.origin.z+b.z*r)
  diameter.setX(count++,b.size*Math.min(1,(1-f)*3))
 }
 foam.geometry.setDrawRange(0,count);foam.visible=count>0&&gfx.bubbles>0
 if(count)position.needsUpdate=diameter.needsUpdate=true
}
const cavernBlue=new T.Color(0x062941),dawnRose=new T.Color(0xba7c93),sunsetGold=new T.Color(0xe47a51)
const sunWhite=new T.Color(light.color.getHex()),caveSpot=new V()
const gentleSky=matchMedia('(prefers-reduced-motion: reduce)')
let baseSizes
let cover=0,storm=0,shelter=0
function caveDepth(){
 const x=p.x/reefScale,y=p.y/reefScale,z=p.z/reefScale
 let depth=T.MathUtils.smoothstep(Math.min(5-x,z-5,48-z,14-y),0,4)
 for(const tunnel of tunnels){
  const v=tunnel.worldToLocal(caveSpot.copy(p))
  depth=Math.max(depth,T.MathUtils.smoothstep(Math.min(5-Math.abs(v.x),11-Math.abs(v.z),6-v.y),0,2.4))
 }
 return depth
}
function living(dt){
 const t=waterTime.value,secs=Date.now()/1000
 const phase=localPhase(secs,dt),day=.5+.5*Math.cos(phase),auto=gfx.weather==='Automatic'
 const front=.5+.5*Math.sin(secs/45+.7*Math.sin(secs/81))
 const target=auto?T.MathUtils.smoothstep(front,.22,.79):Number(gfx.weather!=='Sunny')
 const thunder=auto?T.MathUtils.smoothstep(front,.88,.99):Number(gfx.weather==='Thunderstorm')
 cover+=(target-cover)*(1-Math.exp(-dt*.8))
 storm+=(thunder-storm)*(1-Math.exp(-dt*.8))
 shelter+=(caveDepth()-shelter)*(1-Math.exp(-dt*2))
 const cloudy=cover,twilight=Math.exp(-18*(day-.5)**2),evening=phase<Math.PI
 const flash=gentleSky.matches?0:storm*Math.exp(-((secs%17-8+.9*Math.sin(secs*.12))**2)*6)
 heavens.uniforms.weatherMix.value.set(cover,storm,flash)
 heavens.uniforms.sunEdge.value.set(twilight,Number(evening),0)
 updateBursts(dt)
 light.intensity=(.29+1.65*day)*(1-.34*cloudy)
 light.color.copy(sunWhite).lerp(evening?sunsetGold:dawnRose,twilight*.82)
 light.intensity*=(1-.64*shelter)*(1-.4*storm+.65*flash)
 light.position.set(-4+8*Math.sin(phase),7+day*5,4)
 skyLight.intensity=(.78+day*.8)*(1-.35*shelter-.21*storm+.23*flash);rim.intensity=.7+.3*(1-day)
 scene.background.copy(seaNight).lerp(seaDay,day).lerp(seaCloud,cloudy*.28).lerp(evening?sunsetGold:dawnRose,.22*twilight*(1-.65*cover)).multiplyScalar(1-.38*storm+.35*flash).lerp(cavernBlue,.78*shelter)
 scene.fog.color.copy(scene.background);scene.fog.density=.87*(.022+.008*cloudy+.009*shelter+.004*storm+.004*(1-day))
 motes.material.opacity=.35+.61*Math.max(shelter,1-day);motes.material.size=.042+.04*(1-day)+.095*shelter;motes.material.color.set(shelter>.5?0x61eaff:0x66ffea)
 if(!baseSizes)baseSizes=sizes.slice(0,ambientCount)
 for(let i=0;i<ambientCount;i++)sizes[i]=baseSizes[i]*(1-.45*shelter)
 motes.material.blending=T.AdditiveBlending
 for(let i=0;i<corals.length;i++){
  corals[i].emissiveIntensity=Math.max(1-day,.78*shelter)*(.78+.18*Math.sin(t*1.15+i*2.4))
 }
 if(!$('worlds').hidden)cycleLabel.textContent=(day<.23?'Moonlight':day>.77?'Daylight':phase<Math.PI?'Sunset':'Dawn')+' · '+(storm>.5?'Thunderstorm':cloudy>.45?'Cloudy':'Sunny')
 illuminate(day);nameArea(t);drift(t,secs,day*(1-.7*shelter));if(!gfx.animals)return
 const offset=new V(),dir=new V()
 const swimmers=[me,...Array.from(peers.values()).filter(a=>!a.blocked)]
 let visibleFish=0
 const viewer=p.clone().divideScalar(reefScale)
 schools.forEach((obj,i)=>{
 const j=Math.floor(i/12),a=anchors[j],u=t*.24+j*1.1-(i%12)*.067
 const radius=a[3]||7,spread=radius/7
 if((viewer.x-a[0])**2+(viewer.y-a[1])**2+(viewer.z-a[2])**2>(43*(1+gfx.clarity/100))**2)return
 const pos=obj.position
 pos.set(a[0]+(Math.cos(u)*7+Math.sin(i*12)*1.4)*spread,a[1]+Math.sin(u*2+i)*.75,a[2]+(Math.sin(u)*5+Math.cos(i*17))*spread)
 dir.set(-7*Math.sin(u),.4*Math.cos(u*2+i),5*Math.cos(u))
 const {steer,escape}=obj.userData
 steer.set(0,0,0)
 for(const swimmer of swimmers){
 if(swimmer.blocked)continue
 offset.copy(pos).addScaledVector(swimmer.root.position,-1/reefScale)
 const d=offset.length()
 if(d<4.6){
  const urgency=1-d/4.6
  offset.y*=.55
  if(d<.05)offset.set(Math.sin(i),0,Math.cos(i))
  steer.addScaledVector(offset.normalize(),urgency*5)
  steer.y+=.92*Math.sin(i*17)*urgency
 }
 }
 steer.clampLength(0,Math.min(4.5,radius*.78))
 const fleeing=steer.lengthSq()>.01
 const blend=1-Math.exp(-dt*(fleeing?6:1.15))
 offset.subVectors(steer,escape)
 escape.addScaledVector(offset,blend)
 pos.add(escape)
 dir.addScaledVector(offset,fleeing?6:1.2)
 obj.rotation.set(.05*Math.cos(u*2+i),Math.atan2(-dir.x,-dir.z)+.135*Math.sin(t*10+i)+(fleeing ? .09:0)*Math.sin(t*24+i),.08*Math.sin(u))
 obj.scale.setScalar((.68+.28*Math.cos(i))/reefScale);obj.updateMatrix();fishGroup.setMatrixAt(visibleFish++,obj.matrix)
 })
 fishGroup.count=visibleFish;fishGroup.instanceMatrix.needsUpdate=true;walkCrabs(t)
}

