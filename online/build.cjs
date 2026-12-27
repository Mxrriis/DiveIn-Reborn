const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
fs.mkdirSync('public',{recursive:true})
const packed=read('../DiveIn.html'),start=packed.indexOf('const assets={')+13
const assets=JSON.parse(packed.slice(start,packed.indexOf(';\nimport * as T',start)))
for(const [k,v] of Object.entries(assets)){
 if(!v.startsWith('data:')||v.length<5000)continue
 if(!/^[a-zA-Z0-9_.-]+$/.test(k))throw Error(k)
 const b=Buffer.from(v.split(',')[1],'base64')
 const f=require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,12)+'-'+k
 fs.writeFileSync('public/'+f,b);assets[k]='/'+f
}
let s=read('../game.js')
s=s.slice(0,s.indexOf('function api('))+read('network.txt')+'\n'+s.slice(s.indexOf('function signOut'),s.indexOf('async function postState'))+s.slice(s.indexOf("const mod=$('moderation')"))
s=s.replace("location.origin==='http://127.0.0.1:8796'","true").replaceAll('>6000)','>45000)').replace('Math.min(1,dt*12)','1-Math.exp(-dt*13)').replace('a.time=Date.now();a.dest=new V(...d.p);',`const now=Date.now(),next=new V(...d.p)
 const elapsed=(now-a.time)/1000
 const travel=a.dest?next.clone().sub(a.dest):new V()
 const moving=d.swim&&a.swim&&elapsed>.045&&elapsed<1&&travel.lengthSq()<64
 a.velocity=moving?travel.divideScalar(elapsed).clampLength(0,d.fast?9:7):new V()
 a.horizon=moving?Math.min(.5,elapsed*1.15):0
 if(a.dest&&next.distanceToSquared(a.dest)>100)a.root.position.copy(next)
 a.time=now;a.dest=next;`).replace('lerp(a.dest,','lerp(a.dest.clone().addScaledVector(a.velocity,Math.min(a.horizon,Math.max(0,Date.now()-a.time)/1000)),')
.replace('onpagehide=()=>','onpagehide=()=>')
.replace('if(!response.ok){error.textContent=data','if(!response.ok){error.textContent=data')
.replaceAll('\x07','·')
s=require("./hooks.cjs")(s,read)
const html=packed.slice(0,start)+JSON.stringify(assets)+';\n'+s+'</script>\n<!--\n'+read('../THREE-LICENSE')+'\n-->'
fs.writeFileSync('public/index.html',html)
fs.writeFileSync('public/_headers','/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: frame-ancestors \'none\'; base-uri \'none\'; form-action \'none\'\n')
console.log(Object.keys(assets).length,html.length)
