// What was spilled on each rug, how it lies, and which quirks and lost things fit the story.
// Every tone stays clearly darker than the grey film, otherwise players cannot tell what still needs washing.
const KINDS={
 mud:[112,74,44,'泥水'],saw:[158,98,36,'锯末'],cream:[164,106,52,'奶油'],coffee:[72,40,20,'咖啡'],peat:[50,36,24,'泥炭'],
 wine:[104,26,48,'酒渍'],berry:[134,28,62,'果浆'],sand:[134,90,38,'细沙'],silt:[78,80,52,'淤泥'],slush:[84,78,76,'雪泥'],
 ash:[96,90,86,'浮灰'],soot:[52,46,44,'煤灰'],leaf:[110,66,20,'烂叶'],clay:[160,82,48,'陶泥'],ink:[36,48,82,'墨水']
}
// kind-shape pairs, then the quirk this story leans towards (index into AFFIXES).
// Shapes: e edges, p pour, s spread from one spot, t tracks, d drops, f flood from one side, r ring around the centre.
const STORIES=`mud-t 0|saw-e 1|cream-d 2|mud-f 0|sand-e 0|ash-e 3|mud-t 1|sand-f 0|cream-d 1|soot-f 2
soot-s 0|silt-f 0|peat-s 0|ink-d 2|silt-t 0|coffee-p 2|soot-s 2|mud-d 2|clay-s 0|ash-f 0
wine-d 2|slush-t 0|cream-e 2|berry-p 2|mud-t 0|ash-e,sand-d 3|sand-f,leaf-d 0|silt-s,wine-d 2|sand-f,mud-t 1|silt-f,peat-d 0
ash-e,coffee-p 3|soot-t,coffee-p 3|mud-t,coffee-p 2|peat-s,leaf-d 0|slush-f,mud-t 0|mud-f,soot-e 2|silt-f,peat-s 0|soot-e,ash-d 3|leaf-e,mud-t 1|ash-s,coffee-d 3
ash-r,wine-p 3|soot-r,ink-p 3|sand-r,clay-f 0|ash-r,wine-d 2|silt-r,clay-d 0|ink-r,silt-f 0|soot-r,coffee-p 3|clay-r,mud-f 0|peat-r,leaf-d 0|ash-r,peat-e 3`
.split(/[|\n]/).map(s=>{let [mess,bias]=s.split(' ');return {mess:mess.split(',').map(m=>m.split('-')),bias:+bias}})
// Five spills answer the tools in their own way. All of it only helps: name for the tag, what to expect, words the first time.
const REACT={
 sand:['细沙','用高压水枪冲，会推出一道沙浪','细沙被水推着走，一道浪能带走一大片'],
 slush:['雪泥','放着会自己慢慢化成水','雪泥自己化开了一点，用刮水板推走就好'],
 ink:['墨水','一沾水就晕开一朵花','墨水晕开了，会自己往旁边湿过去'],
 berry:['果浆','刷起来是粉色的泡','果浆把泡沫染成粉色了'],
 clay:['陶泥','干透的地方，用刮泥铲点一下就裂','干陶泥一敲就碎，用吸尘器吸走碎块']
}
// Colour that brushed foam turns, as what is taken off white. Everything else goes brown.
const SUDS={berry:[24,140,96],wine:[66,164,128],ink:[150,128,72]}
// A rug from the album gets dirty in a new way when it is washed again.
const REDIRT=[
 ['ink-p','猫打翻了墨水瓶，还假装不是它'],['berry-d','有人端着果酱吐司路过，手滑了'],['sand-f','上次海边穿的鞋，忘了倒沙子'],
 ['slush-t','外面化雪，邮差进来躲了一会儿'],['clay-s','隔壁小孩在上面开了陶艺课'],['coffee-p','你自己的咖啡。没人看见'],
 ['wine-d','昨晚馆里办了个小酒会'],['cream-d','有人在展厅过生日，奶油飞得很远'],['leaf-e','窗户没关，秋天进来坐了坐'],
 ['mud-t','一只狗参观了展厅，没有买票'],['ink-d,berry-p','两个小画家在上面吵了一架'],['sand-e,slush-t','堆雪人的和堆沙堡的，都来过了']
].map(([m,why])=>({why,mess:m.split(',').map(s=>s.split('-'))}))
const AFFIXES=[
 {name:'厚泥硬壳',tip:'按住刮泥铲划过硬壳，整片揭下来'},
 {name:'宠物毛团',tip:'先用刮水板把毛推成团，再用吸尘器一口吸走'},
 {name:'顽固油渍',tip:'油渍直接盖泡沫，等两秒化开再冲'},
 {name:'娇贵古董边',tip:'高压水枪别停在一处，洗完报酬 ×1.5'}
]
function rollAffixes(id){
 let bias=STORIES[id-1].bias,out=[]
 if(Math.random()<(bias===3?.45:.05))out.push(3)
 let first=bias<3&&Math.random()<.7?bias:Math.floor(Math.random()*3)
 out.push(first)
 if(out.length<2&&Math.random()<.4)out.push((first+1+Math.floor(Math.random()*2))%3)
 return out.sort()
}
// Returns a score per cell (x 0–120, y 0–80); the highest scores become stain.
function messShape(shape,r){
 let dots=list=>(x,y)=>{let m=-99;for(let d of list)m=Math.max(m,(d.b-Math.hypot((x-d.x)/(d.w||1),y-d.y))*(d.k||1));return m}
 if(shape==='e'){
 let piles=Array.from({length:5},()=>{let u=r(),s=r()*4|0;return {x:s%2?u*120:s?118:2,y:s%2?(s>1?78:2):u*80,b:15+r()*9}}),f=dots(piles)
 return (x,y)=>Math.max(f(x,y),9-Math.min(x,y,120-x,80-y)*1.5)
 }
 if(shape==='p'){
 let flip=r()<.5,a={x:flip?108:12,y:10+r()*18},c={x:30+r()*60,y:r()*70},b={x:flip?22:98,y:52+r()*18}
 let list=Array.from({length:26},(_,i)=>{let t=i/25,u=1-t;return {x:u*u*a.x+2*u*t*c.x+t*t*b.x,y:u*u*a.y+2*u*t*c.y+t*t*b.y,b:17-t*9}})
 for(let i=0;i<9;i++)list.push({x:b.x+(r()-.5)*44,y:b.y+(r()-.5)*30,b:2+r()*3,k:4})
 return dots(list)
 }
 if(shape==='s'){
 let o={x:32+r()*56,y:24+r()*32},list=[{...o,b:25}]
 for(let i=0;i<9;i++){let a=i*.7+r()*.5,l=20+r()*24;for(let t=.4;t<=1;t+=.1)list.push({x:o.x+Math.cos(a)*l*t,y:o.y+Math.sin(a)*l*t,b:11-t*6})}
 return dots(list)
 }
 if(shape==='t'){
 let list=[]
 for(let k=0;k<2;k++){
 let y=16+k*38+r()*14,s=(r()-.5)*.5
 for(let i=0;i<9;i++){let x=5+i*14+r()*3,v=y+s*(x-60)*.5+(i%2?5:-5);list.push({x,y:v,b:4.4,w:1.6,k:5},{x:x-8,y:v,b:2.9,k:5})}
 }
 return dots(list)
 }
 if(shape==='d')return dots(Array.from({length:30},()=>({x:r()*120,y:r()*80,b:2.5+r()**2*8,k:4})))
 if(shape==='f'){let a=r()*6.28,c=Math.cos(a),s=Math.sin(a);return (x,y)=>13-((x-60)*c+(y-40)*s+42)*.55+3*Math.sin((x*s-y*c)*.16)}
 return (x,y)=>17-Math.abs(Math.hypot((x-60)/1.5,y-40)-25)*1.7
}
// Twelve lost things. Each has a picture in art/icons, used on the rug and in the box.
const FINDS=[
 ['旧硬币','谁家的买菜钱'],
 ['金戒指','内圈刻着两个名字'],
 ['拼装积木','踩到会很痛的那种'],
 ['黄铜钥匙','不知道还能开哪扇门'],
 ['纽扣','少了它，外套一直合不上'],
 ['小玩具车','轮子还能转'],
 ['贝壳','凑近能听见一点海'],
 ['玻璃弹珠','里面有一片蓝色的云'],
 ['旧车票','终点站的字已经磨没了'],
 ['旧家徽','背面的别针还很结实'],
 ['小铃铛','轻轻一晃，猫就来了'],
 ['棋子','那盘棋到底谁赢了']
]
// Some stories already say what was lost.
const LOST={4:11,5:6,8:6,9:10,17:4,21:1,25:5,26:0,31:4,32:8,41:9,45:7}
const findArt=i=>artIcon('find'+i,'')
const findImages=FINDS.map((_,i)=>artImages.icon['find'+i])
function pickFind(id){
 if(LOST[id]!==undefined&&!save.found[LOST[id]])return LOST[id]
 let missing=[...FINDS.keys()].filter(i=>!save.found[i])
 return missing.length&&Math.random()<.65?missing[Math.floor(Math.random()*missing.length)]:Math.floor(Math.random()*FINDS.length)
}
