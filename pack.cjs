const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8'),uri=(b,t)=>'data:'+t+';base64,'+Buffer.from(b).toString('base64')
const assets={},imports={}
for(let file of ['three','BufferGeometryUtils','GLTFLoader'])imports[file]=uri(read(file+'.js').replace(/from '\.\/(\w+)\.js'/g,"from '$1'"),'text/javascript')
for(let f of fs.readdirSync('models')){
 if(f.startsWith('ocean_floor'))continue
 if(/\.glb$/.test(f))assets[f]=uri(fs.readFileSync('models/'+f),'application/octet-stream')
 if(/\.txt$/.test(f))assets[f]=read('models/'+f)
 if(/^(reef_[0-9]+|male_eyes0[12]|male_mouth_0[1-4]|front_splash_restored|female_eyes_\w+|portraits)\.png$/.test(f))assets[f]=uri(fs.readFileSync('models/'+f),'image/png')
}
require('./models/menu.cjs')(assets)
let html=read('page.html').replace('<!--game-->',()=>'<script type=importmap>'+JSON.stringify({imports})+'</script><script type=module>const assets='+JSON.stringify(assets)+';\n'+read('game.js')+'</script>')
fs.writeFileSync('DiveIn.html',html+'\n<!--\n'+read('THREE-LICENSE')+'\n-->')

