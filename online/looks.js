const defaultLook='00065ff68000000'
const wardrobe=document.createElement('div')
wardrobe.id='look';$('choices').insertBefore(wardrobe,$('next'))
const fields=[]
for(const [title,values] of Object.entries({
 Skin:['Original','Lagoon','Sunset','Albino','Golden','Midnight'],
 Name:null
})){
 const row=document.createElement('label'),input=document.createElement(values?'select':'input')
 if(values)values.forEach((v,i)=>input.add(new Option(v,i)))
 else input.type='color'
 fields.push(input);row.append(title,input);wardrobe.append(row)
 input.oninput=()=>{
 me.look=fields[0].value+'00'+fields[1].value.slice(1)+'000000'
 applyLook(me)
 }
}
function refreshFields(){
 let code=me.look||defaultLook
 fields[0].value=code[0];fields[1].value='#'+code.slice(3,9)
}
function saveLook(){
 try{localStorage.setItem('reef.style.'+socialKey(me.name),JSON.stringify({index:me.index,look:me.look,colors:merColors,femaleEye,maleEye,mouth,male:male(me)}))}catch{}
}
const firstColors=merColors.map(x=>x.slice())
let dressedFor=''
function restoreLook(){
 if(dressedFor===id&&me.model){refreshFields();frame();return}
 dressedFor=id
 let data={}
 try{data=JSON.parse(localStorage.getItem('reef.style.'+socialKey(me.name)))||{}}catch{}
 me.look=/^[0-5][0-3][0-3][a-f0-9]{12}$/i.test(data.look)?data.look:defaultLook
 firstColors.forEach((colors,j)=>merColors[j]=colors.map((v,k)=>/^#[0-9a-f]{6}$/i.test(data.colors?.[j]?.[k])?data.colors[j][k]:v))
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max?n:0
 femaleEye=valid(data.femaleEye,9);maleEye=valid(data.maleEye,2);mouth=valid(data.mouth,4)
 me.style=merColors[+!!data.male];me.eye=eye=data.male?9+mouth*2+maleEye:femaleEye
 $('palette').querySelectorAll('input').forEach((el,i)=>el.value=me.style[i])
 setFace(!!data.male);dress(me,valid(data.index,6))
}
function releaseLook(a){

 a.model?.traverse(o=>{if(o.isMesh)o.material.forEach(m=>m.dispose())})
}
function applyLook(a){
 if(!a.model)return
 if(a===me){const look=me.look||defaultLook;me.look=look[0]+'00'+look.slice(3,9)+'000000';refreshFields()}
 const code=a.look||defaultLook,skin=+code[0]

 const tint=['#ffffff','#25dcdc','#ff6555','#ffe6f4','#ffbf28','#45378b'][skin]
 a.model.traverse(o=>{
 if(!o.isMesh)return
 o.material.forEach(m=>{
 if(a.index===5&&m.name!=='pants_01')return
 m.customProgramCacheKey=()=> 'reefLook'+skin
 m.onBeforeCompile=shader=>{
 let style=skin?'float grey=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+new T.Color(tint).toArray().join(',')+')*('+(skin===3?'.53+grey*.47':'.12+grey*1.35')+'),'+(skin===3?'.97':'.83')+');':''
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+style)
 }
 m.needsUpdate=true
 })
 })
}
