// Each route is baked against the visible sand once. Crabs never enter the multiplayer roster.
const crabRoutes=[]
let crabParts,crabShadows
function populateCrabs(){
 const sand=world.getObjectByName('oceanfloorgeo')
 if(!sand)return
 world.updateMatrixWorld(true)
 const down=new T.Raycaster(new V(),new V(0,-1,0))
 function route(start,end,cave,surface=sand,height=24){
  const samples=[]
  for(let i=0;i<=24;i++){
   down.ray.origin.lerpVectors(start,end,i/24);down.ray.origin.y=height
   const hit=down.intersectObject(surface,false)[0]
   if(!hit||hit.point.y< -6.8)return
   const n=hit.face.normal.clone().transformDirection(sand.matrixWorld)
   if(n.y<0)n.negate()
   if(n.y<.78)return
   if(i%4===0){
    down.ray.origin.y=hit.point.y+1.1
    const obstruction=down.intersectObjects(colliders,false)[0]
    if(obstruction&&obstruction.point.y>hit.point.y+.18)return
   }
   samples.push({v:hit.point,n})
  }
  crabRoutes.push({samples,cave,size:(.76+.27*Math.abs(Math.sin(crabRoutes.length*5)))*.40/reefScale,yaw:Math.atan2(start.z-end.z,end.x-start.x)})
 }
 for(const cave of tunnels)for(const z of [-6.4,0,6.4]){
  const mid=1.6*Math.sin((z+10)*.29)
  route(cave.localToWorld(new V(mid-1.85,0,z-.25)),cave.localToWorld(new V(mid+1.85,0,z+.25)),true)
 }
 for(const [x,z] of [[55,10],[60,5],[49,13],[60,18],[42,4],[54,-7],[48,-14],[65,-12],[53,-24],[71,27],[83,21],[84,-16],[39,22],[63,45],[57,-49],[45,53],[51,-34],[34,10],[62,0],[69,10]]){
 const d=Math.sin(x+z)*2.1
 route(new V(x-2.8,0,z-d),new V(x+2.8,0,z+d),false)
 }
 backReef(route)
 // Probe short routes across the shelves, deeper sand and outer coastline.
 for(const [x,z] of [[43,-69],[53,-72],[58,-64],[71,-62],[47,-56],[54,-52],[81,-50],[75,-45],[88,-41],[93,-34],[86,-30],[77,-24],[71,-21],[51,-18],[39,-12],[90,-15],[93,-5],[91,8],[91,18],[83,30],[88,40],[75,35],[78,42],[67,49],[77,55],[64,61],[68,67],[51,73],[41,68],[46,59],[52,52],[40,39],[37,30],[33,21],[33,14],[34,6],[24,3],[16,7],[6,5],[-5,5],[-11,1],[54,4],[57,8],[48,7],[47,22],[46,-34]]){
  const before=crabRoutes.length
  for(const [dx,dz] of [[2.3,.55],[.45,1.9],[1,-.8]]){
   route(new V(x-dx,0,z-dz),new V(x+dx,0,z+dz),false,sand,3)
   if(crabRoutes.length>before)break
  }
 }
 if(!crabRoutes.length)return
 crabParts=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({roughness:.48,emissive:0x230901,emissiveIntensity:.28}),crabRoutes.length*42)
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'rgba(0,16,30,.66)');g.addColorStop(1,'rgba(0,16,30,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 crabShadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),crabRoutes.length)
 crabParts.frustumCulled=crabShadows.frustumCulled=false
 reefLife.add(crabParts,crabShadows)
}
const crabRoot=new T.Object3D(),piece=new T.Object3D(),crabColor=new T.Color(),vertical=new V(0,1,0),slope=new V(),link=new V()
let crabClock=-1
function walkCrabs(t){
 if(!crabParts||t-crabClock<1/40)return
 crabClock=t
 let count=0,shadows=0
 function dot(color,x,y,z,w,h,d,tilt=0){
  piece.position.set(x,y,z);piece.rotation.set(0,0,tilt);piece.scale.set(w,h,d);stamp(color)
 }
 function stamp(color){
  piece.updateMatrix();piece.matrix.premultiply(crabRoot.matrix)
  crabParts.setMatrixAt(count,piece.matrix);crabParts.setColorAt(count++,crabColor.set(color))
 }
 function segment(color,x,y,z,X,Y,Z,radius){
  link.set(X-x,Y-y,Z-z)
  piece.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
  piece.scale.set(radius,link.length()*.58,radius)
  piece.quaternion.setFromUnitVectors(vertical,link.normalize());stamp(color)
 }
 const localViewer=p.clone().divideScalar(reefScale)
 crabRoutes.forEach(({samples,size,yaw,cave},i)=>{
  if(samples[12].v.distanceToSquared(localViewer)>(32*(1+gfx.clarity/100))**2)return
  const cycle=t*(.26+.018*(i%5))+i*3.93,u=12+12*T.MathUtils.clamp(Math.sin(cycle)*1.09,-1,1)
  const k=Math.min(23,Math.floor(u)),a=samples[k],b=samples[k+1]
  crabRoot.position.lerpVectors(a.v,b.v,u-k);crabRoot.position.y+=.006
  slope.lerpVectors(a.n,b.n,u-k).normalize()
  crabRoot.quaternion.setFromUnitVectors(vertical,slope);crabRoot.rotateY(yaw+(i%2?Math.PI:0))
  crabRoot.scale.set(size*1.14,size,size*.84);crabRoot.updateMatrix();crabShadows.setMatrixAt(shadows++,crabRoot.matrix)
  crabRoot.scale.setScalar(size);crabRoot.updateMatrix()
  const shell=cave?0xf56c42:[0xff6027,0xf64425,0xff9632][i%3],belly=0xffcb85,limb=0xbc3826
  const gait=u*2.85,bob=.008*Math.sin(gait*2)
  dot(belly,0,.142+bob,0,.255,.092,.183)
  dot(shell,0,.195+bob,.01,.287,.123,.211)
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    const phase=gait+j*Math.PI+s*1.57,z=(j-1.35)*.105,reach=.45-.018*Math.abs(j-1.5)
    const knee=s*(.332+.03*Math.sin(phase)),lift=.075*Math.max(0,Math.cos(phase))
    segment(shell,.15*s,.133,z*.62,knee,.18+lift*.5,z,.039)
    segment(limb,knee,.18+lift*.5,z,s*reach+.065*Math.sin(phase),.012+lift,z*1.36,.027)
   }
   const y=.238+.035*Math.sin(t*2.4+i+s)
   segment(limb,s*.18,.14,-.07,s*.35,y,-.29,.055)
   dot(shell,s*.34,y,-.29,.12,.099,.085)
   dot(shell,s*.266,y+.058,-.32,.097,.034,.048,-s*(.45+.22*Math.sin(t*3+i)))
   dot(belly,s*.255,y-.026,-.32,.089,.025,.04,s*.18)
   dot(shell,s*.113,.308+bob,-.097,.033,.081,.033)
   dot(0xfff1d8,s*.113,.368+bob,-.103,.057,.061,.053)
   dot(0x151329,s*.113,.37+bob,-.145,.033,.04,.021)
   dot(0xffffff,s*.102,.385+bob,-.165,.01,.01,.007)
  }
 })
 crabParts.count=count;crabShadows.count=shadows
 if(count){crabParts.instanceMatrix.needsUpdate=crabParts.instanceColor.needsUpdate=crabShadows.instanceMatrix.needsUpdate=true}
}

