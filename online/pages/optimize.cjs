const fs=require('fs'),zip=require('zlib'),crypto=require('crypto')
const sharp=require('sharp')
const read=f=>fs.readFileSync('dist/'+f)
const word=n=>{let b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
function pad(b,v=0){return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,v)])}
async function web(b,q){
 const out=await sharp(b).webp({quality:q,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
 const a=await sharp(b).metadata(),c=await sharp(out).metadata()
 if(a.width!==c.width||a.height!==c.height||a.hasAlpha&&!c.hasAlpha)throw Error('Image changed')
 return out
}
async function chestSign(){
 const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2200" height="500">
 <defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffdf4a"/><stop offset="1" stop-color="#ff5021"/></linearGradient></defs>
 <g font-family="Arial, sans-serif" font-weight="900" font-size="265" text-anchor="middle" stroke-linejoin="round">
 <text x="1100" y="350" stroke="#102e56" stroke-width="32">DiveIn Reborn</text>
 <text x="1100" y="344" stroke="white" stroke-width="19">DiveIn Reborn</text>
 <text x="1100" y="344" stroke="url(#sun)" stroke-width="3" fill="url(#sun)">DiveIn Reborn</text></g></svg>`)
 const logo=await sharp(svg).trim().png().toBuffer()
 const label=await sharp(logo).resize(1930,408,{fit:'fill'}).png().toBuffer()
 return sharp({create:{width:2048,height:512,channels:3,background:'#376299'}}).composite([{input:label,top:25,left:59}]).png().toBuffer()
}
async function model(b,reef,keys){
 const n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(n+28)
 if(!j.images)return zip.gzipSync(b,{level:9})
 const sign=reef?j.textures[j.materials.find(m=>m.name==='agame_shader').pbrMetallicRoughness.baseColorTexture.index].source:-1
 const needed=new Set()
 for(const m of j.materials){
 const t=m.pbrMetallicRoughness?.baseColorTexture
 if(t&&!(reef&&keys.has(m.name)))needed.add(j.textures[t.index].source)
 }
 let chunks=[],size=0
 for(const [i,v] of j.bufferViews.entries()){
 const start=v.byteOffset||0
 let data=bin.subarray(start,start+v.byteLength)
 const ix=j.images.findIndex(a=>a.bufferView===i)
 if(reef&&ix===sign){
 data=await sharp(await chestSign()).resize(1024,256).webp({quality:95}).toBuffer();j.images[ix].mimeType='image/webp'
 }else if(ix>=0&&reef&&!needed.has(ix)){
 data=await sharp({create:{width:1,height:1,channels:3,background:'white'}}).png().toBuffer()
 j.images[ix].mimeType='image/png'
 }else if(ix>=0&&data.length>5000){
 const out=await web(data,93)
 if(out.length<data.length){data=out;j.images[ix].mimeType='image/webp'}
 }
 v.byteOffset=size;v.byteLength=data.length;chunks.push(pad(data));size+=chunks.at(-1).length
 }
 j.buffers[0].byteLength=size
 const json=pad(Buffer.from(JSON.stringify(j)),32)
 return zip.gzipSync(Buffer.concat([b.subarray(0,8),word(28+size+json.length),word(json.length),Buffer.from('JSON'),json,word(size),word(0x004e4942),...chunks]),{level:9})
}
async function run(){
 let h=read('index.html').toString(),keys=new Set([...h.match(/const surfaceFiles=\{([^}]+)/)[1].matchAll(/(?:'([^']+)'|(\w+)):\d+/g)].map(m=>m[1]||m[2]))
 if(keys.size!==15)throw Error('Check reef overrides')
 for(const f of fs.readdirSync('dist').filter(f=>/\.(png|glb)$/.test(f))){
 const b=read(f),glb=f.endsWith('.glb')
 const data=glb?await model(b,f.endsWith('-sea_world.glb'),keys):await web(b,90)
 const name='assets/'+crypto.createHash('sha256').update(data).digest('hex').slice(0,14)+'-'+f.slice(13,-3)+(glb?'bin':'webp')
 fs.mkdirSync('dist/assets',{recursive:true})
 fs.writeFileSync('dist/'+name,data)
 h=h.replaceAll('/'+f,'/'+name);fs.unlinkSync('dist/'+f)
 if(b.length>300000)console.log(f,data.length)
 }
 h=h.replace("await loader.loadAsync(assets[f+'.glb'])","await unpackModel(assets[f+'.glb'])")
 .replace('async function decode(f)',"async function unpackModel(url){const res=await fetch(url);if(!res.ok)throw Error(url);const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return loader.parseAsync(bytes,'')}\\nasync function decode(f)".replace('\\n','\n'))
 .replace('const eyeMaps=Array.from({length:9},(_,i)=>{','function lazyMaps(items,make){return new Proxy([],{get(cache,k){if(Object.hasOwn(items,k)&&typeof items[k]==="string")return cache[k]??=make(items[k],+k);return cache[k]}})}\nconst eyeMaps=lazyMaps(Array(9).fill("eye"),(_,i)=>{')
 .replace('const faceMaps=[','const faceMaps=lazyMaps([').replace("'male_mouth_04'].map(name=>{","'male_mouth_04'],name=>{")
 const pos=h.indexOf('<script type=module>')+20,end=h.indexOf('</script>',pos)
 if(pos<20||end<0)throw Error('Module missing')
 const code=require('esbuild').transformSync(h.slice(pos,end),{minify:true,format:'esm',target:'es2022'}).code
 fs.writeFileSync('dist/index.html',h.slice(0,pos)+code+h.slice(end))
 fs.appendFileSync('dist/_headers','\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
}
run().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})

