// The original looping cave, including the raised exit and chest chamber.
function backReef(route){
 const wall=world.getObjectByName('oceanwallsgeo')
 const down=new T.Raycaster(new V(),new V(0,-1,0))
 const floor=(x,z,h)=>{
 down.ray.origin.set(x,h,z)
 return down.intersectObject(wall,false)[0]?.point
 }
 for(const [x,z,h,dx,dz] of [
 [-19,8,2.7,1.7,-.3],[-23,10,3,1.35,-.65],[-26,14,4,.65,1.8],[-26,19,4,2,0],
 [-25,24,5,-.4,1.9],[-22,28,5,1.7,-.1],[-25,31,5,.25,1.6],[-17,32,5,1.8,0],
 [-15,38,5,2.1,1],[-11,34,5,1.5,-1],[-10,42,6,2.2,-.4],[-6,37,5,.3,2],
 [-1,33,7,1,.4],[-1,27,10,1.8,0],[0,23,11,1.4,-.6]]){
 route(new V(x-dx,h,z-dz),new V(x+dx,h,z+dz),true,wall,h)
 }
 const clusters=[[-17,6.6,2.8],[-19.5,11,2.7],[-22,6.7,2.6],[-25,8.8,3],[-23.6,13,4],[-28.8,14,4],[-23.4,17.4,4],[-30,19,4],[-22,21,5],[-29,24,5],[-19,25,5],[-28,28,5],[-16,29,6],[-26.8,34,6],[-20,39,5],[-19,43,6],[-15,32,6],[-13,44,6],[-11,30.7,6],[-11,37,6],[-7,43,7],[-5,32,7],[-3,40,7],[.5,36,8],[2,31,8],[-4,27,9],[3,26,10],[-3.9,22,10],[3,21,10]]

 // Preserve the original material groups, UVs and authored orientations.
 const originals=['polySurface126','pCylinder30','polySurface141','pCylinder32','polySurface95','pCylinder36','pCube34'].map(name=>{
  const source=world.getObjectByName(name)
  const bounds=new T.Box3().setFromObject(source)
  return {source,base:new V((bounds.min.x+bounds.max.x)/2,bounds.min.y,(bounds.min.z+bounds.max.z)/2),extent:Math.max(...bounds.getSize(new V()).toArray())}
 })
 function plant(spot,index,size){
  const {source,base,extent}=originals[index%originals.length]
  const copy=new T.Mesh(source.geometry,source.material)
  const scale=size/extent
  copy.matrixAutoUpdate=false
  copy.matrix.makeTranslation(spot.x,spot.y-size*.13,spot.z)
   .multiply(new T.Matrix4().makeRotationY(index*2.39))
   .multiply(new T.Matrix4().makeScale(scale,scale,scale))
   .multiply(new T.Matrix4().makeTranslation(-base.x,-base.y,-base.z))
   .multiply(source.matrixWorld)
  copy.name='Cave coral '+source.name
  reefLife.add(copy)
 }
 clusters.forEach(([x,z,h],i)=>{
  const center=floor(x,z,h)
  if(!center)return
  const size=Math.min((h-center.y)*.86,i<5?1.4:i<10?2.1:3.1)
  if(size<.45)return
  plant(center,i,size)
  const a=i*2.41
  const edge=floor(x+Math.sin(a)*size*.48,z+Math.cos(a)*size*.48,h)
  if(edge&&Math.abs(edge.y-center.y)<size*.42)plant(edge,i+3,size*.61)
 })
 shipwreckGardens(originals)
}

// Original map coordinates, before scaling the world.
function shipwreckGardens(coral){
 const sand=world.getObjectByName('oceanfloorgeo')
 const down=new T.Raycaster(new V(),new V(0,-1,0))
 const batches=new Map(),rocks=[]
 let seed=671
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function place(source,x,y,z,angle,width,height,depth){
  if(!batches.has(source)){
   const box=new T.Box3().setFromObject(source),c=box.getCenter(new V())
   batches.set(source,{size:box.getSize(new V()),matrices:[],base:new T.Matrix4()
    .makeTranslation(-c.x,-box.min.y,-c.z).multiply(source.matrixWorld)})
  }
  const {size,base,matrices}=batches.get(source)
  const scale=height?new V(width/size.x,height/size.y,depth/size.z):new V().setScalar(width)
  const m=new T.Matrix4().makeRotationY(angle).scale(scale).setPosition(x,y,z).multiply(base)
  matrices.push(m)
  if(height){
   const support=new T.Mesh(source.geometry,source.material)
   support.matrixWorld.copy(m)
   rocks.push(support)
  }
 }
 const pillar=world.getObjectByName('pCube23')
 const shelf=world.getObjectByName('pCube34')
 const edge=z=>Math.min(101.6-.289*Math.abs(z),131.5-1.08*Math.abs(z))
 for(let z=-54;z<=54;z+=9){
  const a=-Math.sign(z)*Math.atan(Math.abs(z)>36?1.08:.289)
  const x=edge(z),h=5+rand()*11
  place(shelf,x+13,-10,z,a,20,h+9,24)
  place(pillar,x+9,-9,z,a+rand()*.45,19,h+12,23+rand()*6)
  place(shelf,x+7,h-3,z,a,16+rand()*4,4+rand()*2,12+rand()*6)
  if(h>9)place(shelf,x+5,h*.36,z+2,a,15,3.8,11)
 }
 function patch(x,z,radius,count,onRock){
  for(let i=0;i<count;i++){
   const a=i*2.4+z,d=radius*Math.sqrt(i/count)
   const px=x+d*Math.cos(a),pz=z+d*Math.sin(a)
   if(px<89&&pz>-17&&pz<23)continue
   down.ray.origin.set(px,30,pz)
   const hit=(onRock?down.intersectObjects(rocks,false):down.intersectObject(sand,false))[0]
   if(!hit||onRock&&hit.point.y<0)continue
   const {source,extent}=coral[Math.floor(rand()*coral.length)]
   const size=radius*(1.15-.65*d/radius)*(.75+rand()*.6)
   place(source,px,hit.point.y-size*.19,pz,rand()*6.28,size/extent)
  }
 }
 for(let z=-55;z<=55;z+=5){
  const x=edge(z)
  patch(x+3,z,3.2,7,true)
  patch(x-2-rand()*2,z,2.9+rand()*2,9,false)
  if(Math.abs(z)>=25)patch(x-10-rand()*7,z+2,2+rand()*2,6,false)
 }
 for(const [source,{matrices}] of batches){
  const group=new T.InstancedMesh(source.geometry,source.material,matrices.length)
  group.name='Outer reef '+source.name
  matrices.forEach((matrix,i)=>group.setMatrixAt(i,matrix))
  reefLife.add(group)
 }
}




