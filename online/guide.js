const guide=document.createElement('div'),guideWater=document.createElement('div')
guide.id='swimGuide';guideWater.id='guideWater'
guide.hidden=guideWater.hidden=true
document.body.insertBefore(guideWater,r.domElement);document.body.append(guide)
theme.textContent+=`
#guideWater,#swimGuide{position:absolute;inset:0}
#guideWater{background:radial-gradient(ellipse at 23% 12%,#7ed7f2,transparent 58%),radial-gradient(ellipse at 79% 63%,#70c6e3,transparent 55%),linear-gradient(145deg,#1686b6,#0083bd 65%,#00669d)}
#swimGuide{z-index:20;cursor:pointer;user-select:none;display:grid;place-items:center}
#swimGuide svg{width:100%;height:100%;position:absolute;inset:0}
#swimGuide button{position:absolute;right:3%;top:4%;color:white;font:bold clamp(14px,2.4vmin,26px) Arial;text-shadow:0 2px 3px #005077;background:transparent;border:0}
#swimGuide small{position:absolute;bottom:3%;font:600 clamp(13px,2vmin,21px) Arial;text-shadow:0 1px 3px #01436b}
#swimGuide .glide{animation:guideGlide 1.4s ease-in-out infinite alternate}
@keyframes guideGlide{to{opacity:.42;transform:translateX(-22px)}}
@media(prefers-reduced-motion:reduce){#swimGuide .glide{animation:none}}
`
const touchGuide=matchMedia('(pointer:coarse)').matches
guide.innerHTML=`<svg viewBox="0 0 900 600" aria-hidden="true">
<defs>
<linearGradient id="keyBlue" x2="0" y2="1"><stop stop-color="#bffbff"/><stop offset=".45" stop-color="#2ed1ff"/><stop offset=".53" stop-color="#029dfd"/><stop offset="1" stop-color="#0064de"/></linearGradient>
<radialGradient id="shellBlue" cx=".35" cy=".35" r=".72"><stop stop-color="#97dfff"/><stop offset="1" stop-color="#147cb3"/></radialGradient>
<linearGradient id="wake"><stop stop-color="#eaffff" stop-opacity="0"/><stop offset=".75" stop-color="#c5ffff"/><stop offset="1" stop-color="#bcffff" stop-opacity="0"/></linearGradient>
<filter id="wakeBlur" x="-25%" y="-100%" width="150%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
<g id="guideWake" fill="url(#wake)" filter="url(#wakeBlur)" opacity=".8"><ellipse cx="-105" cy="-53" rx="132" ry="5"/><ellipse cx="-156" cy="0" rx="130" ry="4"/><ellipse cx="-85" cy="54" rx="152" ry="6"/></g>
<g id="guideKey"><rect x="-41" y="-38" width="82" height="76" rx="14" fill="#0058b0" stroke="#052244" stroke-width="4"/><rect x="-36" y="-33" width="72" height="64" rx="10" stroke="#70e7ff" stroke-width="2" fill="url(#keyBlue)"/></g>
<path id="guideEquals" d="M-35-20H35V-6H-35Z M-35 6H35V20H-35Z" fill="white" stroke="#103552" stroke-width="3" stroke-linejoin="round"/>
</defs>
<g transform="translate(672 165)"><g class="glide"><use href="#guideWake"/></g></g>
<g transform="translate(672 421) rotate(-33)"><g class="glide"><use href="#guideWake"/></g></g>
${touchGuide?`<g transform="translate(178 162)" stroke="#08446b" stroke-width="4"><circle r="82" fill="#148bbc"/><circle r="72" fill="url(#shellBlue)"/><circle cy="-27" r="37" fill="url(#keyBlue)"/><path d="M-16-30L0-46 16-30H6V-12H-6V-30Z" fill="white" stroke-width="2"/></g>`:`<g transform="translate(178 110)"><use href="#guideKey"/><text y="15" font-family="Arial" font-weight="900" font-size="48" text-anchor="middle" fill="white" stroke="#1464a3" stroke-width="3" paint-order="stroke">W</text></g><g transform="translate(88 193)"><use href="#guideKey"/><text y="15" font-family="Arial" font-weight="900" font-size="48" text-anchor="middle" fill="white" stroke="#1464a3" stroke-width="3" paint-order="stroke">A</text></g><g transform="translate(178 193)"><use href="#guideKey"/><text y="15" font-family="Arial" font-weight="900" font-size="48" text-anchor="middle" fill="white" stroke="#1464a3" stroke-width="3" paint-order="stroke">S</text></g><g transform="translate(268 193)"><use href="#guideKey"/><text y="15" font-family="Arial" font-weight="900" font-size="48" text-anchor="middle" fill="white" stroke="#1464a3" stroke-width="3" paint-order="stroke">D</text></g>`}
<use href="#guideEquals" transform="translate(389 165)"/><use href="#guideEquals" transform="translate(389 421)"/>
${touchGuide?`<g transform="translate(178 440)" stroke="#08446b" stroke-width="4"><circle cy="-37" r="47" fill="#86ffff80" stroke="white"/><circle cy="-37" r="33" fill="#66efff"/><path d="M-13 12V-39Q0-60 13-39V-1Q33-10 39 5Q63 3 65 21L59 75H-7L-52 20Q-56 2-38 6L-13 26Z" fill="white" stroke-linejoin="round"/><path d="M-80-37H-54M54-37H80M-66-52L-83-37-66-22M66-52L83-37 66-22" fill="none" stroke="white" stroke-width="8"/></g>`:`<g transform="translate(178 440) rotate(-32)" stroke="#063761" stroke-width="3">
<rect x="-68" y="-95" width="136" height="190" rx="62" fill="url(#shellBlue)"/>
<path d="M0-95Q58-100 67-47L67-31Q34-44 0-40Z" fill="#4effff"/><path d="M0-40Q-35-44-67-31" fill="none"/>
<rect x="-7" y="-78" width="14" height="29" rx="7" fill="#1260aa"/>
</g>
<path d="M143 290H156V325L172 311V326L150 348 127 326V311L143 325Z" stroke-linejoin="round" fill="white" stroke="#073653" stroke-width="3"/>`}
<g fill="white" font-size="${touchGuide?29:21}" font-family="Trebuchet MS,Arial" font-weight="bold" text-anchor="middle" stroke="#035180" stroke-width="3" paint-order="stroke">
<text x="178" y="266">${touchGuide?'Joystick to swim':'Swim & turn'}</text>
<text x="178" y="568">${touchGuide?'Drag to look around':'Right-drag to aim'}</text></g>
</svg><button type="button" aria-label="Skip controls">Loading…</button><small>${touchGuide?'Tap to continue':'Click or press Space to continue'}</small>`
const lesson=new T.Scene(),lessonCam=new T.OrthographicCamera(-450,450,300,-300,1,2400)
lessonCam.position.z=1200
const guideSun=new T.DirectionalLight(0xfffaff,2.1)
guideSun.position.set(1,4,3)
lesson.add(new T.HemisphereLight(0xe4ffff,0x68a6df,2),guideSun)
const swimmers=[]
let lessonReady,guideTimer
async function prepareLesson(){
 for(const i of [0,1]){
  const a={root:new T.Group()}
  await dress(a,1);animate(a,true);a.mixer.update(.1)
  a.root.rotation.y=-Math.PI/2
  a.root.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(a.root,true)
  a.root.position.sub(bounds.getCenter(new V()))
  const group=new T.Group()
  group.add(a.root);group.scale.setScalar(392/bounds.getSize(new V()).x)
  group.position.set(222,i?-121:135,0);group.rotation.z=i?.576:0
  lesson.add(group);swimmers.push(a)
 }
}
function drawGuide(dt){
 const w=Math.max(900,600*innerWidth/innerHeight),h=w*innerHeight/innerWidth
 Object.assign(lessonCam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});lessonCam.updateProjectionMatrix()
 for(const a of swimmers)a.mixer.update(dt)
 r.render(lesson,lessonCam)
}
function hideGuide(){clearTimeout(guideTimer);guide.hidden=guideWater.hidden=true}
function finishGuide(){
 if(stage!=='guide')return
 hideGuide();join()
}
function startGuide(){
 if(stage!=='picker')return
 $('chooser').hidden=true;stage='guide'
 guide.hidden=guideWater.hidden=false
 guide.querySelector('button').textContent='Loading…'
 lessonReady??=prepareLesson().catch(()=>{lessonReady=null})
 lessonReady.then(()=>{if(stage==='guide')guide.querySelector('button').textContent='Skip ›'})
 guideTimer=setTimeout(finishGuide,3800)
}
guide.onclick=finishGuide
addEventListener('keydown',e=>{
 if(stage==='guide'&&!e.repeat&&['Enter','Space','Escape'].includes(e.code)){e.preventDefault();finishGuide()}
})
