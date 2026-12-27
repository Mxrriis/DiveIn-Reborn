const heavens=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{weatherMix:{value:new V()},sunEdge:{value:new V()},time:waterTime,daylight:{value:1},haze:{value:new T.Color()}},
 vertexShader:`varying vec3 w;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`
 uniform float time,daylight;
 uniform vec3 haze,weatherMix,sunEdge;
 varying vec3 w;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(23.42,71.73)))*4375.3);}
 float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 vec3 d=normalize(w-cameraPosition);
 vec2 uv=d.xz/max(.1,d.y);
 vec2 r=w.xz*.19;
 float n=noise(r+time*.24)+.45*noise(r*3.1-time*.35);
 uv+=.014*vec2(sin(r.y*3.+n*5.+time),cos(r.x*2.+n*4.-time));
 vec2 f=uv*3.8+vec2(time*(.03+.09*weatherMix.y),1.);
 float cloud=smoothstep(.72,1.17,noise(f)+.42*noise(f*2.7)+.18*noise(f*6.));
 cloud=mix(cloud*.12,min(1.,.55+cloud),weatherMix.x);
 float dist=length(mix(d.xz/max(.1,d.y),uv,.38)-vec2(.45,.23));
 vec3 noon=mix(vec3(.085,.51,.89),vec3(.88,.99,1.),cloud*.92);
 noon+=vec3(1.,.96,.71)*(.55*exp(-dist*6.)+1.-smoothstep(.064,.087,dist));
 // Project stars independently of the fast surface ripples.
 vec2 st=d.xz/max(.1,d.y)*17.;
 vec2 id=floor(st);
 vec2 center=.14+.72*vec2(hash(id+19.),hash(id+53.));
 vec2 delta=fract(st)-center;
 float seed=hash(id+91.);
 float power=hash(id+27.);
 float px=max(.006,length(fwidth(st))*.55);
 float radius=.012+.029*power*power;
 float width2=radius*radius+px*px*.48;
 float d2=dot(delta,delta);
 float pulse=.84+.16*sin(time*(.6+seed)+power*61.);
 float star=step(.69,seed)*pulse*(.23+.72*power)*(exp(-d2/width2)*radius*radius/width2+.045*exp(-d2/.005));
 vec3 midnight=vec3(.006,.021,.106)+vec3(.55,.79,1.)*.53*exp(-dist*7.)+mix(vec3(.64,.83,1.),vec3(1.,.92,.77),power)*star;
 midnight=mix(midnight,vec3(.8,.96,1.)*(.85+.15*noise(uv*58.)),1.-smoothstep(.098,.106,dist));
 vec3 sky=mix(midnight,noon,smoothstep(.12,.85,daylight));
 float horizon=1.-smoothstep(.42,1.,d.y);
 vec3 amber=mix(vec3(1.,.49,.54),vec3(1.,.34,.045),sunEdge.y);
 vec3 zenith=mix(vec3(.19,.28,.67),vec3(.46,.095,.17),sunEdge.y);
 float glow=exp(-length(uv-vec2(mix(-.72,.72,sunEdge.y),.26))*2.4);
 vec3 dusk=mix(zenith,amber,clamp(.12+.68*horizon+.22*cloud+.56*glow,0.,1.));
 dusk+=vec3(1.,.69,.29)*glow*.85;
 sky=mix(sky,dusk,sunEdge.x*.85);
 sky=mix(sky,vec3(.11,.18,.28)*(.45+cloud)*(.38+daylight),weatherMix.y*.83);
 sky+=vec3(.48,.64,.8)*weatherMix.z*cloud;
 float ripple=1.-smoothstep(.0,.11,abs(n-.71));
 sky+=vec3(.39,.8,.93)*(.018+.07*daylight)*ripple;
 gl_FragColor=vec4(mix(haze,sky,smoothstep(.46,.79,d.y)*.86),1.);
 #include <colorspace_fragment>
 }`
})
let surface,originalSurface
function illuminate(day){
 if(!surface){surface=world.getObjectByName('pPlane8');originalSurface=surface.material}
 surface.material=gfx.sky?heavens:originalSurface
 heavens.uniforms.daylight.value=day;heavens.uniforms.haze.value.copy(scene.background)
 scene.fog.density*=(1-.006*gfx.clarity)*100/gfx.range
 camera.far=216*gfx.range/100
 if(gfx.sky)camera.far=Math.max(camera.far,230)
 camera.updateProjectionMatrix()
}


// Soft plankton with transparent edges, including at close range.
const speck=document.createElement('canvas')
speck.width=speck.height=64
const brush=speck.getContext('2d'),falloff=brush.createRadialGradient(32,32,0,32,32,31)
falloff.addColorStop(0,'rgba(255,255,255,.94)')
falloff.addColorStop(.28,'rgba(255,255,255,.65)')
falloff.addColorStop(.6,'rgba(255,255,255,.15)')
falloff.addColorStop(1,'rgba(255,255,255,0)')
brush.fillStyle=falloff;brush.fillRect(0,0,64,64)
motes.material.map=new T.CanvasTexture(speck)
motes.material.needsUpdate=true
motes.material.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize=min(gl_PointSize, 10.0);\n#include <logdepthbuf_vertex>')
}
