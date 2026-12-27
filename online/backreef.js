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
 decorateOuterWall(sand)
 const batches=new Map()
 let seed=671
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function place(source,x,y,z,angle,factor){
  if(!batches.has(source)){
   const box=new T.Box3().setFromObject(source),c=box.getCenter(new V())
   batches.set(source,{matrices:[],base:new T.Matrix4()
    .makeTranslation(-c.x,-box.min.y,-c.z).multiply(source.matrixWorld)})
  }
  const {base,matrices}=batches.get(source)
  const scale=new V().setScalar(factor)
  const m=new T.Matrix4().makeRotationY(angle).scale(scale).setPosition(x,y,z).multiply(base)
  matrices.push(m)
 }
 // The visible wall is farther out than the swimming boundary.
 const wallX=z=>Math.min(114.3-.29*Math.abs(z),148.5-1.08*Math.abs(z))
 const planted=[]
 function patch(x,z,radius,count){
  for(let i=0;i<count;i++){
   const a=i*2.4+z,d=radius*Math.sqrt(i/count)
   const px=x+d*Math.cos(a),pz=z+d*Math.sin(a)
   if(px>wallX(pz)-.9||(px<89&&pz>-17&&pz<23))continue
   down.ray.origin.set(px,30,pz)
   const hit=down.intersectObject(sand,false)[0]
   if(!hit)continue
   const {source,extent}=coral[Math.floor(rand()*coral.length)]
   const size=radius*(1.15-.65*d/radius)*(.75+rand()*.6)
   if(planted.some(([x,z,r])=>Math.hypot(px-x,pz-z)<.31*(size+r)))continue
   planted.push([px,pz,size])
   place(source,px,hit.point.y-size*.19,pz,rand()*6.28,size/extent)
  }
 }
 // Leave sandy channels between irregular patches, including along the hull.
 const centers=[]
 function garden(x,z){
  if(centers.some(([cx,cz])=>Math.hypot(cx-x,cz-z)<4.7))return
  centers.push([x,z])
  patch(x,z,2.1+rand()*1.4,4+Math.floor(rand()*4))
 }
 for(const z of [-15,-7,3,13,21])garden(89.5+rand()*1.6,z)
 for(let z=-55;z<56;z+=6+rand()*6)garden(wallX(z)-1.4-rand()*3,z)
 for(let i=0;i<850&&centers.length<112;i++){
  const z=rand()*112-56
  const inner=z>-17&&z<23?89:wallX(z)-31
  garden(inner+rand()*(wallX(z)-inner-1),z)
 }
 for(const [source,{matrices}] of batches){
  const group=new T.InstancedMesh(source.geometry,source.material,matrices.length)
  group.name='Outer reef '+source.name
  matrices.forEach((matrix,i)=>group.setMatrixAt(i,matrix))
  reefLife.add(group)
 }
}

// Project the floor texture in map units along the curved backdrop.
function decorateOuterWall(sand){
 const wall=world.getObjectByName('pCylinder51')
 const geo=wall.geometry.clone(),{position,uv}=geo.attributes
 const point=new V()
 for(let i=0;i<position.count;i++){
  point.fromBufferAttribute(position,i).applyMatrix4(wall.matrixWorld)
  uv.setXY(i,Math.atan2(point.z/87,(point.x-20.3)/94)*6,point.y/15)
 }
 wall.geometry=geo
 wall.material=[sand.material[0].clone()]
 wall.material[0].side=T.DoubleSide
 const ray=new T.Raycaster(new V(),new V(1,0,0))
 function mount(name,z,y,scale,turn=0){
  ray.ray.origin.set(40,y,z)
  const hit=ray.intersectObject(wall,false)[0]
  if(!hit)return
  const normal=hit.face.normal.clone().transformDirection(wall.matrixWorld)
  if(normal.x>0)normal.negate()
  const src=world.getObjectByName(name),star=name==='polySurface97'
  const center=new T.Box3().setFromObject(src).getCenter(new V())
  const copy=new T.Mesh(src.geometry,src.material)
  copy.name='Wall '+name
  copy.matrixAutoUpdate=false
  // Sink the rear half into the wall so the ledge meets it from below too.
  copy.matrix.makeRotationY(Math.atan2(-normal.x,-normal.z)+(star?0:Math.PI/2))
   .multiply(new T.Matrix4().makeRotationZ(turn))
   .scale(new V(scale,scale,star?scale*.65:scale))
   .setPosition(hit.point.addScaledVector(normal,star ? .16 : -1.25*scale))
   .multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z))
   .multiply(src.matrixWorld)
  reefLife.add(copy)
 }
 for(const [z,y,s,green] of [[-55,9,.78,1],[-35,6,.94],[-26,13,.74,1],[-9,9,1.05],[12,5,.82,1],[19,12,.76],[35,8,1],[54,11,.88,1]]){
  mount(green?'polySurface157':'pCylinder7',z,y,s)
 }
 for(const [z,y,s] of [[-50,4,.54],[-34,11,.46],[-20,6,.6],[-7,4,.49],[4,10,.65],[21,6,.56],[31,13,.49],[39,4,.52],[51,6,.65]]){
  mount('polySurface97',z,y,s,z*.41)
 }
}

