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
 for(let j=0;j<anchors.length*12;j++)schools.push(new T.Object3D())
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
 reefLife.updateMatrixWorld(true);colliders.push(...tunnels)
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
function living(dt){
 const t=waterTime.value,secs=Date.now()/1000
 const phase=secs%1200/1200*Math.PI*2,day=.5+.5*Math.cos(phase),cloudy=Math.pow(.5+.5*Math.sin(secs/33),4)
 light.intensity=(.29+1.65*day)*(1-.34*cloudy)
 light.position.set(-4+8*Math.sin(phase),7+day*5,4)
 skyLight.intensity=.78+day*.8;rim.intensity=.7+.3*(1-day)
 scene.background.copy(seaNight).lerp(seaDay,day).lerp(seaCloud,cloudy*.28)
 scene.fog.color.copy(scene.background);scene.fog.density=.022+.008*cloudy+.004*(1-day)
 motes.material.opacity=.35+.61*(1-day);motes.material.size=.042+.04*(1-day);motes.material.color.set(0x66ffea)
 motes.material.blending=T.AdditiveBlending
 for(const m of corals)m.emissiveIntensity=(1-day)*(.54+.1*Math.sin(t*1.3))
 if(!$('worlds').hidden)cycleLabel.textContent=(day<.23?'Moonlight':day>.77?'Daylight':phase<Math.PI?'Sunset':'Dawn')+' · '+(cloudy>.45?'Hazy water':'Clear water')
 illuminate(day);nameArea(t);drift(t,secs,day);if(!gfx.animals)return
 const offset=new V(),dir=new V()
 const swimmers=[me,...Array.from(peers.values()).filter(a=>!a.blocked)]
 let visibleFish=0
 const viewer=p.clone().divideScalar(reefScale)
 schools.forEach((obj,i)=>{
 const j=Math.floor(i/12),a=anchors[j],u=t*.24+j*1.1-(i%12)*.067
 const radius=a[3]||7,spread=radius/7
 if((viewer.x-a[0])**2+(viewer.y-a[1])**2+(viewer.z-a[2])**2>43*43)return
 const pos=obj.position
 pos.set(a[0]+(Math.cos(u)*7+Math.sin(i*12)*1.4)*spread,a[1]+Math.sin(u*2+i)*.75,a[2]+(Math.sin(u)*5+Math.cos(i*17))*spread)
 dir.set(-7*Math.sin(u),.4*Math.cos(u*2+i),5*Math.cos(u))
 for(const swimmer of swimmers){
 if(swimmer.blocked)continue
 offset.copy(pos).addScaledVector(swimmer.root.position,-1/reefScale)
 const d=offset.length()
 if(d<3){offset.multiplyScalar((3-d)/Math.max(.15,d));pos.addScaledVector(offset,.69*spread);dir.addScaledVector(offset,3)}
 }
 obj.rotation.set(.05*Math.cos(u*2+i),Math.atan2(-dir.x,-dir.z)+.135*Math.sin(t*10+i),.08*Math.sin(u))
 obj.scale.setScalar((.68+.28*Math.cos(i))/reefScale);obj.updateMatrix();fishGroup.setMatrixAt(visibleFish++,obj.matrix)
 })
 fishGroup.count=visibleFish;fishGroup.instanceMatrix.needsUpdate=true;walkCrabs(t)
}

