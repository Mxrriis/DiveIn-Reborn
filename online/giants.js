const wildlife=new T.Group(),whale=new T.Group(),jellies=[]
scene.add(wildlife);wildlife.add(whale)
const whaleSkin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.65})
const whaleGeo=new T.BufferGeometry(),skinPoints=[],skinColors=[],skinFaces=[]
const profile=[[-9,.16,.17],[-7,.44,.49],[-4,.81,.97],[-1,1.52,1.53],[2,1.83,1.78],[4,1.85,1.66],[6,1.64,1.2],[7,1.22,.81],[7.75,.71,.42],[8,.02,.02]]
for(let i=0;i<profile.length;i++)for(let j=0;j<32;j++){
 const [x,width,height]=profile[i],a=j*Math.PI/16,y=Math.cos(a),k=i*32+j,l=i*32+(j+1)%32
 skinPoints.push(x,y*height,width*Math.sin(a))
 skinColors.push(...new T.Color(y<-.2?(j%2?0xa9d2d7:0x79a6b0):j%3?0x285678:0x326486).toArray())
 if(i)skinFaces.push(k-32,l-32,k,k,l-32,l)
}
whaleGeo.setAttribute('position',new T.Float32BufferAttribute(skinPoints,3));whaleGeo.setAttribute('color',new T.Float32BufferAttribute(skinColors,3));whaleGeo.setIndex(skinFaces);whaleGeo.computeVertexNormals()
const body=new T.Mesh(whaleGeo,whaleSkin);whale.add(body)
const tail=new T.Group();whale.add(tail);tail.position.x=-9
const whaleBall=new T.SphereGeometry(1,18,12)
function whalePart(parent,c,x,y,z,w,h,d){
 const o=new T.Mesh(whaleBall,new T.MeshStandardMaterial({color:c,roughness:.62}))
 o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
for(const side of [-1,1]){
 whalePart(whale,0x214663,1,-.8,side*2.7,1,.21,2.4).rotation.set(side*.24,-side*.75,0)
 whalePart(tail,0x2d5876,-.65,0,side*1.52,.88,.17,1.97).rotation.y=-side*.44
 whalePart(whale,0x071624,4.7,.04,side*1.77,.16,.153,.09)
 whalePart(whale,0xb7eaff,4.75,.085,side*1.85,.04,.04,.02)
 const lip=new T.CatmullRomCurve3([new V(4.96,-.24,side*1.73),new V(6,-.21,side*1.63),new V(7,-.14,side*1.216),new V(7.76,-.07,side*.7),new V(8,0,0)])
 whale.add(new T.Mesh(new T.TubeGeometry(lip,20,.034,5,false),new T.MeshBasicMaterial({color:0x0b2539})))
}
whalePart(whale,0x294e69,-3.5,1.15,0,.4,.82,.16).rotation.z=.64
const bellShape=new T.SphereGeometry(1,20,12,0,Math.PI*2,0,1.75)
const strands=new T.BufferGeometry(),strandData=new Float32Array(9*12*6)
strands.setAttribute('position',new T.BufferAttribute(strandData,3))
const pods=[[53,13,12],
[50,14,9],
[60,10,14],
[74,17,5],
[79,14,-10],
[49,12,29],
[69,12,-32],
[41,11,3],
[57,8,-9],
[65,13,24],
[59,9,37],
[59,13,-23],
[46,12,-16],
[64,9,1],
[41,7,-66],
[51,4,-71],
[59,13,-68],
[72,7,-60],
[81,8,-52],
[49,4,-51],
[55,9,-45],
[75,3,-45],
[87,6,-39],
[83,12,-28],
[76,4,-22],
[77,5,-19],
[51,3,-18],
[37,8,-7],
[92,7,-10],
[91,4,11],
[86,8,27],
[75,2,36],
[72,5,40],
[91,6,40],
[80,11,53],
[63,6,58],
[71,5,65],
[51,5,71],
[44,9,65],
[48,10,54],
[41,7,35],
[35,3,22],
[34,2,13],
[57,-0.6,6],
[52,1,3],
[24,5,7],
[12,4,6],
[-7,5,6],
[-25,4,23],
[-18,6,33],
[-12,4,39],
[-5,7,36],
[0,11,24]]
pods.forEach(([x,y,z],i)=>{
 const pod=new T.Group(),tint=[0xafa3ff,0x67ffef,0xff85c4][i%3]
 const bell=new T.Mesh(bellShape,new T.MeshPhongMaterial({color:tint,emissive:tint,transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide}))
 const threadMat=new T.LineBasicMaterial({color:tint,transparent:true,opacity:.74})
 const ribbons=new T.LineSegments(strands,threadMat);ribbons.frustumCulled=false
 const rim=new T.Mesh(new T.TorusGeometry(.98,.058,6,24),new T.MeshBasicMaterial({color:tint}))
 rim.rotation.x=Math.PI/2;rim.position.y=-.17;bell.add(rim)
 const core=new T.Mesh(whaleBall,new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.65}))
 core.scale.set(.55,.45,.55);core.position.y=.2;bell.add(core)
 pod.add(bell,ribbons);pod.scale.setScalar(.32+(i%4)*.085)
 wildlife.add(pod);jellies.push({pod,bell,x,y,z})
})
function drift(t,sec,day){
 fishGroup.visible=wildlife.visible=gfx.animals
 if(crabParts)crabParts.visible=crabShadows.visible=gfx.animals
 if(!gfx.animals)return
 let n=0
 for(let i=0;i<9;i++)for(let j=0;j<12;j++)for(let k=j;k<=j+1;k++){
 const a=i*2.4,h=k/12,r=.32+.32*(i%2)
 strandData[n++]=Math.cos(a)*r+.24*h*Math.sin(t*2+a+h*5)
 strandData[n++]=-.08-h*(1.9+i%3*.55)
 strandData[n++]=Math.sin(a)*r+.27*h*Math.cos(t*1.7+h*4+a)
 }
 strands.attributes.position.needsUpdate=true
 for(const [i,{pod,bell,x,y,z}] of jellies.entries()){
 pod.visible=(p.x-x*reefScale)**2+(p.y-y*reefScale)**2+(p.z-z*reefScale)**2<(38*(1+gfx.clarity/100))**2
 if(!pod.visible)continue
 const pulse=Math.sin(t*2.3+i)
 pod.position.set(x*reefScale+1.6*Math.sin(t*.28+i),y*reefScale+1.5*Math.cos(t*.42+i)+pulse*.11,z*reefScale+Math.cos(t*.36+i))
 bell.scale.set(.92+.12*pulse,.75-.13*pulse,.92+.12*pulse)
 bell.material.emissiveIntensity=.34+(1-day)*(1.12+.32*pulse)+pulse*.12
 pod.rotation.z=.14*Math.sin(t+i)
 }
 // Traverse the open water above the shipwreck once every three minutes.
 const crossing=sec%180
 whale.visible=crossing<68
 if(!whale.visible)return
 whale.position.set(82+Math.sin(crossing*.09)*7,28+Math.sin(crossing*.22)*1.1,102-crossing*3).multiplyScalar(reefScale/1.3)
 whale.rotation.y=Math.PI/2+.18*Math.cos(crossing*.09)
 whale.rotation.z=.036*Math.cos(sec*.52)
 const bend=Math.sin(sec*1.55)
 tail.position.y=bend*1.14;tail.rotation.z=-.42*Math.cos(sec*1.55)
 const pos=whaleGeo.attributes.position
 for(let i=0;i<128;i++)pos.setY(i,skinPoints[i*3+1]+bend*1.14*Math.pow(Math.max(0,-skinPoints[i*3]/9),2))
 pos.needsUpdate=true
 const shadow=1-.55*Math.exp(-((p.x-whale.position.x)**2+(p.z-whale.position.z)**2)/150)
 light.intensity*=shadow
}

