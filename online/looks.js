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
}
// Keep each swimmer's preset or custom color separate from the name color.
const bodyRow=document.createElement('label'),bodyPicker=document.createElement('input')
bodyPicker.type='color';bodyPicker.id='bodyColor'
bodyRow.append('Body color',bodyPicker)
wardrobe.insertBefore(bodyRow,fields[1].parentNode)
const customOption=new Option('Custom','custom')
fields[0].add(customOption)
let bodyStyles={}
function refreshFields(){
 const code=me.look||defaultLook,animal=me.index!==5
 bodyRow.style.display=animal?'':'none'
 customOption.hidden=customOption.disabled=!animal
 fields[0].value=animal&&code[1]==='1'?'custom':code[0]
 fields[1].value='#'+code.slice(3,9)
 const hex=code[1]!=='1'&&code[2]!=='1'&&code.slice(9)==='000000'?'#ffffff':'#'+code.slice(9)
 if(bodyPicker.value!==hex)bodyPicker.value=hex
}
function changeStyle(){
 const custom=me.index!==5&&fields[0].value==='custom'
 const skin=custom?'0':fields[0].value
 me.look=skin+(custom?'11':me.index===5?'00':'01')+fields[1].value.slice(1)+(me.index===5?'000000':bodyPicker.value.slice(1))
 bodyStyles[me.index]=me.look
 applyLook(me)
}
bodyPicker.oninput=()=>{fields[0].value='custom';changeStyle()}
fields[0].oninput=fields[1].oninput=changeStyle
const validLook=value=>typeof value==='string'&&/^[0-5][0-3][0-3][a-f0-9]{12}$/i.test(value)
function saveLook(){
 try{localStorage.setItem('reef.style.'+socialKey(me.name),JSON.stringify({index:me.index,bodyStyles,look:me.look,colors:merColors,femaleEye,maleEye,mouth,male:male(me)}))}catch{}
}
const firstColors=merColors.map(x=>x.slice())
let dressedFor=''
function restoreLook(){
 if(dressedFor===id&&me.model){refreshFields();frame();return}
 dressedFor=id
 let data={}
 try{data=JSON.parse(localStorage.getItem('reef.style.'+socialKey(me.name)))||{}}catch{}
 me.look=validLook(data.look)?data.look:defaultLook
 bodyStyles={}
 for(let i=0;i<6;i++)if(validLook(data.bodyStyles?.[i]))bodyStyles[i]=data.bodyStyles[i]
 if(!bodyStyles[data.index])bodyStyles[data.index]=me.look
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
const bodyUniforms=new WeakMap()
function applyLook(a){
 if(!a.model)return
 if(a===me){
  const current=me.look||defaultLook
  const saved=bodyStyles[me.index]||defaultLook
  me.look=saved[0]+(me.index===5?'00':saved.slice(1,3))+current.slice(3,9)+saved.slice(9)
  refreshFields()
 }
 const code=a.look||defaultLook,skin=+code[0]

 const tint=['#ffffff','#25dcdc','#ff6555','#ffe6f4','#ffbf28','#45378b'][skin]
 a.model.traverse(o=>{
 if(!o.isMesh)return
 o.material.forEach(m=>{
 if(a.index===5&&m.name!=='pants_01')return
 if(a.index!==5&&code[1]==='1'&&!m.name.includes('_notint')){
  const tintHex='#'+code.slice(9)
  let uniform=bodyUniforms.get(m)
  if(uniform){uniform.value.set(tintHex);return}
  uniform={value:new T.Color(tintHex)}
  bodyUniforms.set(m,uniform)
  m.customProgramCacheKey=()=> 'reefBodyColor'
  m.onBeforeCompile=shader=>{
   shader.uniforms.bodyTint=uniform
   shader.fragmentShader='uniform vec3 bodyTint;\n'+shader.fragmentShader.replace('#include <map_fragment>',   '#include <map_fragment>\nfloat bodyShade=dot(diffuseColor.rgb,vec3(.3,.55,.15));\ndiffuseColor.rgb=bodyTint*(.12+1.35*bodyShade)+vec3(.007*bodyShade);')
  }
  m.needsUpdate=true
  return
 }
 bodyUniforms.delete(m)
 m.customProgramCacheKey=()=> 'reefLook'+skin
 m.onBeforeCompile=shader=>{
 let style=skin?'float grey=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+new T.Color(tint).toArray().join(',')+')*('+(skin===3?'.53+grey*.47':'.12+grey*1.35')+'),'+(skin===3?'.97':'.83')+');':''
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+style)
 }
 m.needsUpdate=true
 })
 })
}
