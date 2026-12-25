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
}
