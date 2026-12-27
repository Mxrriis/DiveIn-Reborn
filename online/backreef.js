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
   const size=radius*(i===0&&Math.abs(Math.sin(x*12+z))>.72?1.52:1)*(1.15-.65*d/radius)*(.75+rand()*.6)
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
  patch(x,z,2.1+rand()*1.4,3+Math.floor(rand()*4))
 }
 for(const z of [-15,-7,3,13,21])garden(89.5+rand()*1.6,z)
 for(let z=-55;z<56;z+=6+rand()*6)garden(wallX(z)-1.4-rand()*3,z)
 for(let i=0;i<850&&centers.length<85;i++){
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
 // Keep the original starfish markings and lighting across the palette.
 const starColors=[0xffad39,null,0x53ffcd,0xff83cb,0xffad39,0x9e91ff,null,0x53ffcd,0xff83cb]
 let starIndex=0
 function mount(name,z,y,scale,turn=0){
  ray.ray.origin.set(40,y,z)
  const hit=ray.intersectObject(wall,false)[0]
  if(!hit)return
  const normal=hit.face.normal.clone().transformDirection(wall.matrixWorld)
  if(normal.x>0)normal.negate()
  const src=world.getObjectByName(name),star=name==='polySurface97'
  const span=!star&&[-58,-22,19].includes(z)?2:1
  const center=new T.Box3().setFromObject(src).getCenter(new V())
  const copy=new T.Mesh(src.geometry,src.material)
  copy.name='Wall '+name
  copy.matrixAutoUpdate=false
  // Sink the rear half into the wall so the ledge meets it from below too.
  copy.matrix.makeRotationY(Math.atan2(-normal.x,-normal.z)+(star?0:Math.PI/2))
   .multiply(new T.Matrix4().makeRotationZ(turn))
   .scale(new V(scale*span,scale,star?scale*.65:scale*span))
   .setPosition(hit.point.clone().addScaledVector(normal,star ? .16 : -1.25*scale*span))
   .multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z))
   .multiply(src.matrixWorld)
  reefLife.add(copy)
  if(star){
   const tint=starColors[starIndex++]
   if(tint){
    const original=src.material[0],mat=original.clone()
    mat.customProgramCacheKey=()=>original.customProgramCacheKey()+'-wall-star'
    mat.onBeforeCompile=(shader,renderer)=>{
     original.onBeforeCompile(shader,renderer)
     shader.uniforms.starTint={value:new T.Color(tint)}
     shader.fragmentShader='uniform vec3 starTint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float pigment=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
      diffuseColor.rgb=mix(starTint,vec3(1.),smoothstep(.42,.95,pigment))*pigment*1.6;
     `)
    }
    copy.material=[mat]
   }
   return
  }
  copy.userData.ledge=true
  // Fit the existing flat plant against the wall at the back of each shelf.
  const grass=[-58,-10,9,33].includes(z)
  const plant=world.getObjectByName(grass?'polySurface130':'pCylinder49')
  const leaves=new T.Mesh(grass?new T.PlaneGeometry(10,5.5):plant.geometry,plant.material)
  if(grass){
   leaves.geometry.addGroup(0,6,0)
   const uv=leaves.geometry.attributes.uv
   for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)-.5,1.48-uv.getY(j))
  }
  leaves.name='Wall plants'
  leaves.matrixAutoUpdate=false
  // Keep the tallest blades below the surface on the high ledges.
  const width=grass?1:(span===2?3.2:2.4)
  const height=grass?Math.min(1.65,(26.7-y-.65*scale)/(5.5*scale)):2.05
  leaves.matrix.makeRotationY(Math.atan2(-normal.x,-normal.z))
   .scale(new V(width*scale,height*scale,.18))
   .setPosition(hit.point.addScaledVector(normal,.32*scale).add(new V(0,(name==='pCylinder7' ? .88:.65)*scale,0)))
  if(grass){
   leaves.matrix.multiply(new T.Matrix4().makeTranslation(0,2.75,0))
    .multiply(new T.Matrix4().makeRotationX(Math.PI))
  }else{
   const box=new T.Box3().setFromObject(plant),base=box.getCenter(new V())
   leaves.matrix.multiply(new T.Matrix4().makeTranslation(-base.x,-box.min.y,-base.z)).multiply(plant.matrixWorld)
  }
  reefLife.add(leaves)
 }
 for(const [z,y,s,green] of [[-58,16,.78,1],[-35,4,.94],[-22,21,.74,1],[-10,11,1.05],[9,20,.82,1],[19,5,.76],[33,14,1],[57,22,.88,1]]){
  mount(green?'polySurface157':'pCylinder7',z,y,s)
 }
 for(const [z,y,s] of [[-64,5,.54],[-49,21,.46],[-32,14,.6],[-14,4,.49],[-5,21,.65],[10,10,.56],[29,21,.49],[39,5,.52],[58,12,.65]]){
  mount('polySurface97',z,y,s,z*.41)
 }
}
