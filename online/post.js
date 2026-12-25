// Grade only the underwater frame. The DOM HUD and character picker stay untouched.
const screenScene=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
const screenSize=new T.Vector2(),sampleStep=new T.Vector2()
let oceanFrame,glare,soft
function screenPass(fragment){
 return new T.ShaderMaterial({
  uniforms:{source:{value:null},glowMap:{value:null},delta:{value:sampleStep},strength:{value:1}},
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 coord;
  void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 coord;
  uniform sampler2D source,glowMap;
  uniform vec2 delta;
  uniform float strength;
  `+fragment
 })
}
const extractLight=screenPass(`
void main(){
 vec3 total=vec3(0.);
 for(int x=0;x<2;x++)for(int y=0;y<2;y++){
  vec3 c=texture2D(source,coord+(vec2(float(x),float(y))-.5)*delta).rgb;
  float lum=dot(c,vec3(.24,.62,.14));
  total+=c*smoothstep(.43,.88,lum);
 }
 gl_FragColor=vec4(total*.25,1.);
}`)
const blurLight=screenPass(`
void main(){
 vec3 c=texture2D(source,coord).rgb*.227;
 c+=(texture2D(source,coord+delta*1.385).rgb+texture2D(source,coord-delta*1.385).rgb)*.316;
 c+=(texture2D(source,coord+delta*3.23).rgb+texture2D(source,coord-delta*3.23).rgb)*.0705;
 gl_FragColor=vec4(c,1.);
}`)
const gradeWater=screenPass(`
void main(){
 vec3 base=texture2D(source,coord).rgb;
 vec3 bloom=texture2D(glowMap,coord).rgb;
 float l=dot(base,vec3(.2126,.7152,.0722));
 vec3 c=mix(vec3(l),base,1.085);
 c*=mix(vec3(.94,1.01,1.065),vec3(1.075,1.035,.99),smoothstep(.06,.68,l));
 c+=vec3(.003,.009,.017)*(1.-smoothstep(.0,.14,l));
 c+=.39*bloom*(1.-.7*base);
 vec2 d=(coord-.5)*2.;
 c*=1.-.155*smoothstep(.32,1.88,dot(d,d));
 gl_FragColor=vec4(clamp(mix(base,c,strength),0.,1.),1.);
 #include <colorspace_fragment>
}`)
const quad=new T.Mesh(new T.PlaneGeometry(2,2),gradeWater)
quad.frustumCulled=false;screenScene.add(quad)
function renderOcean(){
 if(!gfx.post){
  if(oceanFrame){oceanFrame.dispose();glare.dispose();soft.dispose();oceanFrame=null}
  r.render(scene,camera);return
 }
 r.getDrawingBufferSize(screenSize)
 const w=screenSize.x,h=screenSize.y,bw=Math.ceil(w/4),bh=Math.ceil(h/4)
 if(!w||!h)return
 if(!oceanFrame){
  oceanFrame=new T.WebGLRenderTarget(w,h,{samples:Math.min(4,r.capabilities.maxSamples),colorSpace:T.SRGBColorSpace})
  glare=new T.WebGLRenderTarget(bw,bh,{depthBuffer:false})
  soft=new T.WebGLRenderTarget(bw,bh,{depthBuffer:false})
 }
 oceanFrame.setSize(w,h);glare.setSize(bw,bh);soft.setSize(bw,bh)
 r.setRenderTarget(oceanFrame);r.render(scene,camera)
 function pass(shader,input,output,x,y){
  sampleStep.set(x,y);quad.material=shader;shader.uniforms.source.value=input.texture
  r.setRenderTarget(output);r.render(screenScene,screenCam)
 }
 pass(extractLight,oceanFrame,glare,2/w,2/h)
 pass(blurLight,glare,soft,.0036*h/bw,0)
 pass(blurLight,soft,glare,0,.0036*h/bh)
 gradeWater.uniforms.glowMap.value=glare.texture
 gradeWater.uniforms.strength.value=gfx.post/100
 pass(gradeWater,oceanFrame,null,0,0)
}

