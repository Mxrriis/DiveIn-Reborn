module.exports=assets=>{
const svg=(body,view='0 0 64 64')=>'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'">'+body+'</svg>').toString('base64')
const grad=(id,...colors)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
const path=(d,fill='white',stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'
const circle=(x,y,r,f,s='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const label=(t,size,x,y,f='white')=>'<text x="'+x+'" y="'+y+'" fill="'+f+'" font-family="Arial Black,Arial" font-weight="900" font-size="'+size+'" text-anchor="middle">'+t+'</text>'
for(let [name,colors] of [['Characters',['e6ffff','67e9f6','39beed','1387ea','0056b9']],['Available',['ecfff9','62ffdb','1bffa8','00de78','00b574']]]){
const w=name=='Characters'?440:375
assets['FE_text_'+name.toLowerCase()+'.png']=svg(grad('ink',...colors)+'<g font-family="Arial Black,Arial" font-size="80" font-weight="900" letter-spacing="-3" stroke-linejoin="round" paint-order="stroke fill" text-anchor="middle">'+[['#00112a',13,76],['#071935',10,73],['#92faff',1,73]].map(([c,n,y])=>'<text x="'+w/2+'" y="'+y+'" textLength="'+(w-25)+'" lengthAdjust="spacingAndGlyphs" stroke="'+c+'" stroke-width="'+n+'" fill="url(#ink)">'+name+'</text>').join('')+'</g>','0 0 '+w+' 94')
}
const gloss='<ellipse cx="32" cy="15" rx="19" ry="9" fill="#fff" opacity=".29"/>'
const orb=(colors,inside)=>svg(grad('g',...colors)+circle(32,33,29,'url(#g)','#064357',2)+inside+circle(32,32,27,'none','#ffffff77',1.5)+gloss)
assets.send=orb(['b3eaff','488ff6','144dc5','132a9b'],path('M23 17L49 32 23 47Z','white','#004477'))
assets.globe=orb(['abffff','21b9f1','0157cd','082577'],path('M6 22L12 12 23 7 28 14 22 17 26 23 20 29 24 33 32 35 35 41 28 46 25 55 21 49 19 39 15 33 9 30ZM40 7L52 13 57 23 51 24 46 21 41 25 47 29 56 26 58 34 52 39 48 48 42 46 41 37 34 36 33 28 39 23 35 18 42 15Z','#70db42','#159658'))
assets.tips=orb(['ffebbc','ffb246','f97b14','c43a09'],label('?',45,32,49))
assets.profile=svg(grad('b','96ddff','3574f1','122f99')+grad('h','fff4c2','ffad5c','c7592c')+path('M5 56Q5 31 32 30Q59 31 59 56Q32 67 5 56','url(#b)','#062e5c',2)+path('M19 35L32 51 45 35','white')+circle(32,22,18,'url(#h)','#763519',2)+gloss)
const aqua=grad('a','edfffe','71e6cb','1ebaa1','009777','04cf91')
for(let dir of ['left','right']){
let d='M4 31L24 10V21H39Q59 21 59 42V53L50 49Q49 40 39 40H24V52Z'
assets[dir]=svg(aqua+'<g transform="'+(dir=='left'?'translate(0 0)':'translate(64 0) scale(-1 1)')+'">'+path(d,'url(#a)','#007069',5)+path(d,'url(#a)','#bbfff4',2)+path('M8 31L22 16V24H39Q52 24 55 34Q48 29 39 30Z','#ffffff70')+'</g>')
}
assets.center=svg(aqua+'<rect x="11" y="11" width="42" height="42" rx="5" fill="url(#a)" stroke="#aefff9" stroke-width="2"/>'+circle(26,21,5,'none','white',3)+circle(37,21,5,'none','white',3)+path('M21 27H40V39H21ZM40 31L46 27V39L40 35Z')+path('M25 47L31 38 37 47M31 38V47','none','white',2.4))

const gold=grad('y','ffed8e','ffbd05','ffe34a','f59900'),ink='#542508',line=d=>path(d,'none',ink,3)
const eye=x=>circle(x,25,9,'white','#bf7400')+circle(x+1,25,4,'#102031')+circle(x+2,23,1.5,'white')
const smile=path('M11 36Q32 47 53 36Q33 59 11 36',ink)
for(let name of ['smile','coolguy','cry','embarrased','mad','partytime','sad','sick','stare','tongue','wink','zip']){
 let eyes=eye(43)+(name=='wink'?line('M13 26H27'):eye(21)),mouth=smile,extra=''
 if(name=='coolguy'){eyes=path('M4 19Q20 14 32 19Q45 14 60 19L55 32Q39 39 34 24H30Q24 39 9 32Z','#141b25');mouth=path('M12 38H52Q32 62 12 38','white',ink,2)}
 if(['sad','cry','mad','sick'].includes(name))mouth=line('M16 48Q32 34 48 48')
 if(name=='cry')extra=path('M19 30Q7 46 17 47Q26 46 19 30','#50dfff','#008ddd')
 if(name=='embarrased')extra=circle(12,35,5,'#ff815e')+circle(52,35,5,'#ff815e')
 if(name=='mad')extra=line('M10 12L27 19M37 19L54 12')
 if(name=='partytime')extra=path('M18 10L47 1 43 20Z','#5651d9',ink)+path('M32 44L57 53','none','#cb2d88',4)
 if(name=='tongue')extra=path('M24 44H40Q39 62 32 60Q24 61 24 44','#fe6382',ink)
 if(name=='stare')mouth=line('M17 43H47')
 if(name=='zip')mouth=path('M11 42H52','none','#666',6)+path('M48 40L60 37V47L48 44Z','#ddd',ink)+'<path d="M12 42H48" stroke="white" stroke-width="4" stroke-dasharray="2 2"/>'
 assets['emote_'+name+'.png']=svg(gold+circle(32,32,29,name=='mad'?'#ff6435':name=='sick'?'#b4e746':'url(#y)',ink,1.7)+eyes+mouth+extra)
}
assets.emote=assets['emote_smile.png']
const heart=path('M32 57C-26 20 19 -10 32 16C45 -10 90 20 32 57','url(#r)','#951537',2)
for(let [n,body] of Object.entries({
heart,heart_broken:heart+path('M34 12L25 28 37 34 28 54','none','white',4),
star:path('M32 3L41 22 62 25 46 40 50 61 32 51 14 61 18 40 2 25 23 22Z','url(#y)','#bc7306',2),
moon:path('M42 3C-14 3 0 80 57 51Q16 49 42 3','url(#y)',ink,2),
musicnote:path('M21 45V15L52 7V39M21 23L52 15','none','#5b39af',6)+circle(14,47,9,'#694be1')+circle(45,41,9,'#694be1'),
exclaim:label('!',61,32,54,'url(#r)'),question_mark:label('?',61,32,54,'url(#y)'),
ring:circle(32,39,19,'none','#ffb612',7)+path('M17 11L24 3H40L47 11 32 26Z','#7afaff','#1476b0',2)+path('M17 11H47M25 4L32 25 39 4','none','white',2),
giftbox:path('M8 16H56V57H8Z','url(#r)',ink,2)+path('M32 15Q4 7 19 3Q27 3 32 15Q41 -3 49 6Q53 12 32 15M32 16V56M6 25H58','none','#ffce21',6),
lips:path('M3 32L24 17 32 22 41 17 61 32Q36 65 3 32','url(#r)','#ac1635',2)+path('M6 32Q32 29 58 32Q32 40 6 32'),
rose:path('M27 27Q40 45 29 61M33 51Q10 51 9 35Q27 35 33 51M34 43Q38 28 55 31Q48 44 34 43','#40c838','#09601d',3)+path('M14 9L24 3 45 6Q49 36 28 34Q14 31 14 9','url(#r)','#850926',2)+line('M16 10L35 20 44 8M35 21L25 31'),
drinky:path('M12 20H52L43 56H21Z','url(#r)','white',3)+path('M33 39L47 5H58','none','#4367c8',4)+path('M3 21Q8 -6 33 10Z','url(#y)',ink)
}))assets['emote_'+n+'.png']=svg(gold+grad('r','ff9292','fb3048','af0930')+body)
const hand=d=>path(d,'#fff5dc','#54250a',2.4)
const thumb=hand('M6 29H18Q29 19 30 6Q43 1 38 25H55Q63 27 52 54H6Z')+path('M5 27H18V56H5Z','#57a7ff',ink)
for(let [k,d] of Object.entries({thumbs_up:thumb,thumbs_down:'<g transform="translate(0 64) scale(1 -1)">'+thumb+'</g>',rps_rock:hand('M7 25L24 13H47Q59 13 54 23L50 44Q46 56 26 49L7 42Z')+line('M51 25H33L25 32M50 33H38M48 41H37'),rps_paper:hand('M5 25L27 8Q34 6 31 18H55Q61 19 57 25Q65 28 58 33Q63 39 55 41Q57 48 49 48H5Z')+line('M33 26H56M33 33H57M33 41H54'),rps_scissors:hand('M5 25L53 8Q61 7 60 15L36 27 57 29Q64 34 58 39H44Q45 54 18 49L5 44Z')}))assets['emote_'+k+'.png']=svg(d)
}
