// Decorative water behind the original artwork and login controls.
const lagoon=document.createElement('div')
lagoon.id='lagoon';lagoon.setAttribute('aria-hidden','true')
const waterStyle=document.createElement('style')
waterStyle.textContent=`
#lagoon{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#lagoon:before,#lagoon:after{content:"";position:absolute;inset:-10% -30% 5%;transform-origin:50% 0;
 background:linear-gradient(112deg,transparent 23%,#ebffff55 26%,transparent 27%,#eeffff26 29%,transparent 35%,#d1ffff66 39%,transparent 45%,transparent 54%,#edffff50 57%,transparent 58%,#aeffff32 60%,transparent 66%,#eaffff46 69%,transparent 72%);
 mask-image:linear-gradient(black,transparent 95%);animation:reefSun 8s ease-in-out infinite alternate}
#lagoon:after{animation-duration:11s;animation-delay:-11s;animation-direction:alternate-reverse;inset:-15% -45% 21%}
@keyframes reefSun{from{transform:translateX(-4%) skewX(-5deg);opacity:.52}to{transform:translateX(6%) skewX(7deg);opacity:1}}
#lagoon i{position:absolute;bottom:-9vmin;left:var(--x);animation:floatUp var(--time) linear var(--delay) infinite}
#lagoon b{display:block;width:var(--size);aspect-ratio:1;border-radius:50%;
 background:radial-gradient(ellipse 14% 9% at 29% 21%,#fff 10%,#ffffffcf 50%,transparent 90%),radial-gradient(circle at 19% 35%,#fff 2%,transparent 6%),radial-gradient(circle at 66% 80%,#beffffa8,transparent 23%),radial-gradient(circle at 49% 47%,#98edff09 49%,#57eaff50 61%,#e6ffffbe 68%,#5fdfff26 71%,transparent 73%);
 box-shadow:inset 1px 2px 3px #efffffc4,inset -1px -2px 3px #42ccea70,0 0 7px #afffff36;
 animation:driftSide var(--sway) ease-in-out var(--delay) infinite alternate}
@keyframes floatUp{0%{transform:translateY(0) scale(.72);opacity:0}13%,83%{opacity:var(--alpha)}100%{transform:translateY(calc(-100vh - 18vmin)) scale(1.15);opacity:0}}
@keyframes driftSide{from{transform:translateX(-1.4vmin) rotate(-17deg)}to{transform:translateX(1.7vmin) rotate(12deg)}}

#lagoon.still i,#lagoon.still b,#lagoon.still:after,#lagoon.still:before{animation-play-state:paused}
#waterSwitch{position:absolute;top:14px;right:16px;z-index:4;border-radius:20px;background:#064660bd;color:#efffff;border:1px solid #b5ffff95;font:600 13px Arial;padding:7px 13px;cursor:pointer;box-shadow:0 2px 6px #00344122}
#waterSwitch:hover{background:#005576}
#lagoon b{border:1px solid #deffffb0}

`
document.head.append(waterStyle)
for(const [x,count] of [[5,7],[17,5],[38,4],[58,6],[69,4],[87,5],[96,7]]){
 for(let j=0;j<count;j++){
 const i=document.createElement('i'),seed=x*23+j*37,sz=j===0?6.6: 1.1+(seed%17)*.115
 const time=13+(seed%6)-sz*.95
 i.style.cssText='--x:'+(x+Math.sin(seed)*3.9)+'%;--size:'+sz+'vmin;--time:'+time+'s;--delay:-'+(time*((j/count+x*.037)%1))+'s;--alpha:'+(x===69?.48:.73+seed%4*.08)+';--sway:'+(2+seed%4*.6)+'s'
 i.append(document.createElement('b'));lagoon.append(i)
 }
}
$('login').prepend(lagoon)

const waterSwitch=document.createElement('button')
waterSwitch.id='waterSwitch';waterSwitch.type='button'
$('login').append(waterSwitch)
// Every new visit starts with motion. Pause is local to this page.
waterSwitch.onclick=()=>{
 const paused=lagoon.classList.toggle('still')
 waterSwitch.textContent=paused?'Play bubbles':'Pause bubbles'
}
waterSwitch.textContent='Pause bubbles'
