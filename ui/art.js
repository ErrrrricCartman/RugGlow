const paths={
home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
gallery:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M16 8h.1',
shop:'M3 10l2-6h14l2 6q-2 4-6 1-3 3-6 0-4 3-6-1 M5 13v7h14v-7 M10 20v-5h4v5',
sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
mute:'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m0-5-5 5',
settings:'M10 2h4l.8 3 2 .9 2.9-.9 2 3.6-2.2 2v2.8l2.2 2-2 3.6-2.9-.9-2 .9-.8 3h-4l-.8-3-2-.9-2.9.9-2-3.6 2.2-2v-2.8l-2.2-2 2-3.6 2.9.9 2-.9z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
scan:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4 M2 12h20',
zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6 M7 10h6m-3-3v6',
asmr:'M3 15v-4a9 9 0 0 1 18 0v4 M3 13h4v8H5q-2 0-2-2z M21 13h-4v8h2q2 0 2-2z',
idle:'M9 18V5l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
swap:'M4 11a8 8 0 0 1 14-5l2 2m0-5v5h-5 M20 13a8 8 0 0 1-14 5l-2-2m0 5v-5h5',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
shine:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9 M19 2v6m-3-3h6',
bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z M10 21h4',
close:'M5 5l14 14M19 5 5 19',back:'M20 12H4m7-7-7 7 7 7',
box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5m-9 5v10M8 4l9 5'}
const painted={home:'nav_home',gallery:'nav_gallery',shop:'nav_shop',sound:'ui_sound',mute:'ui_mute',settings:'ui_settings',scan:'ui_scan',zoom:'ui_zoom',asmr:'ui_asmr',swap:'ui_swap',idle:'ui_idle',clock:'ui_clock',shine:'ui_shine',bulb:'ui_bulb',box:'ui_box'}
function icon(k){if(artImages.icon[painted[k]])return artIcon(painted[k],'ic');return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
const names=['刮泥铲','吸尘器','水管','泡沫壶','旋转刷','高压水枪','刮水板','理绒刷']
const tips=['铲掉结块的硬泥','吸走落叶和浮灰','对着深色污渍喷水，把它浸湿','给浸湿的污渍盖上泡沫','把白泡刷成泥沫，污渍就松了','冲走泥沫，揭开地毯花纹','推走冲洗后的积水','顺着绒毛轻轻梳出光泽']
// Two tools change their name and their job with a machine attached.
const toolName=i=>i===2&&save.use.hose?'泡沫水管':i===5&&save.use.twin?'双头水枪':names[i]
const toolTip=i=>i===2&&save.use.hose?'对着深色污渍和油渍喷，直接盖上泡沫':i===5&&save.use.twin?'冲走泥沫，再扫一下带走积水':tips[i]
function toolArt(i,key='tool'+i){
if(artImages.icon[key])return artIcon(key,'art')
let R=(x,y,w,h,f,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>',P=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>',O=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
let steel='#b8ced2',dark='#415257',wood='#db8950',gold='#f4b341',blue='#57aabc',cream='#fff3d9',stem=R(32,10,8,44,steel)+R(29,3,14,29,wood,6)+R(32,7,3,19,'#ffd299',1)
let art=[
stem+P('M29 33h14l14 24H15z',steel)+P('M31 36h4l-7 17h-7z','#efffff')+R(14,55,44,6,dark,1)+O(36,26,2,cream),
R(32,5,9,44,steel)+R(30,2,13,19,blue)+R(29,34,15,19,dark)+P('M19 44h34l7 12H12z',blue)+R(11,54,50,9,dark)+R(18,55,36,3,steel),
'<path d="M39 49C54 70 7 68 15 48" fill="none" stroke="#427d69" stroke-width="9"/>'+R(30,25,14,30,'#6da48a')+R(27,18,20,16,gold)+P('M27 22 22 9h30l-5 13z',dark)+R(20,5,34,8,steel)+R(31,36,4,14,'#a9d8b0'),
R(30,16,13,13,steel)+P('M23 8h27l5 8H22z',blue)+R(17,8,8,9,dark)+P('M27 16l-6 10h5l8-10z',dark)+R(21,24,31,39,'#f6f3da',10)+R(22,39,29,21,'#91d8df',6)+O(32,45,4,'white')+O(42,51,3,'white')+O(9,12,4,'#f2ffff')+O(14,3,2,'white'),
R(33,5,7,41,steel)+R(22,3,30,9,dark)+R(14,49,46,15,dark,7)+R(11,43,52,13,gold,6)+R(22,26,30,21,'#e58b3c',9)+R(27,28,20,6,'#ffcd6a')+[19,26,33,40,47,54].map(x=>R(x,57,2,6,steel)).join(''),
R(31,4,8,35,steel)+R(29,2,12,10,dark)+P('M25 29h19v13l10 17-11 5-11-19h-7z',dark)+R(23,24,23,16,'#df7837')+R(27,28,13,4,'#ffcb6b')+P('M26 41v11h9l-3-11z',steel),
stem+R(9,47,54,14,dark,2)+R(8,42,56,11,'#69afa4')+R(12,44,48,3,'#b4e8da')+R(28,36,16,12,steel),
stem+R(12,42,48,18,'#ebc685')+[16,22,28,34,40,46,52].map(x=>R(x,54,4,11,'#fff2c1',1)).join('')+R(10,39,52,13,wood)+R(14,41,44,3,'#ffcf8b')
]
return '<svg viewBox="0 0 72 72" class="art"><g transform="rotate('+(i===3?14: i===5?-43:36)+' 36 36)" stroke="#473421" stroke-width="1.7" stroke-linejoin="round">'+art[i]+'</g></svg>'
}
// Pictures that the style sheet needs: walls, floor, coin and the brand mark.
function paintPage(){
 let {icon:i,tex:t}=artImages,css='',url=m=>'url('+(m.src||m.dataset.src)+')'
 for(let n of [2,3,4,5,6])if(t['wall_'+n])css+='.theme'+n+'{background:'+url(t['wall_'+n])+' center/cover}'
 if(t.floor)css+='.room .floor{background:'+url(t.floor)+' top/cover}'
 if(i.coin)css+='.coin{background:'+url(i.coin)+' center/contain no-repeat;border:0;box-shadow:none;color:transparent;text-shadow:none}'
 if(i.splat)css+='.roll i{-webkit-mask-image:'+url(i.splat)+';mask-image:'+url(i.splat)+'}'
 if(css){let s=document.createElement('style');s.textContent=css;document.head.append(s)}
 if(i.logo)document.querySelector('.brand svg').outerHTML=artIcon('logo','logo')
}
paintPage()
