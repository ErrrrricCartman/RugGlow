// The flea market: three muddy rugs with clues, and a neighbour whose rug is always free.
const STALLS=[
 null,
 {name:'便宜旧货摊',price:90,spread:15,odds:[.78,.18,.04]},
 {name:'阁楼杂物箱',price:200,spread:25,odds:[.45,.42,.13]},
 {name:'神秘古董卷',price:430,spread:40,odds:[.1,.45,.45]}
]
const REROLL=15,VALUE=[110,280,700],NEIGHBOUR_SHARE=.4
const CLUES=[
 [ // rarity
 ['摸起来像普通的化纤垫子','翻过来看，背面是机器锁的边','卖家说家里还有好几块一样的'],
 ['边角的绣工看起来挺精致','线头染得很讲究，不像大路货','卖家特意擦了擦露出来的一角'],
 ['分量很沉，卷边隐约露出一丝金线','背面有手写的编号，墨都褪了','旁边的老行家多看了它两眼']
 ],
 [ // quirks
 ['淋过雨又晒干，结成一块一块的','敲上去梆梆响，泥壳很厚'],
 ['闻起来有股猫毛味','卖家的狗一直想趴回去'],
 ['说是在火锅店门口铺过','有几块深色的印子，摸着发黏'],
 ['四周缝着一圈老式滚边，得轻点洗','边上的线很细，卖家再三叮嘱别使劲冲']
 ],
 { // how the spill lies
 e:['脏东西都堆在边角'],p:['上面有一道长长的泼痕'],s:['像是有一大团东西从中间散开'],t:['上面踩着两串脚印'],d:['星星点点溅得到处都是'],f:['有一侧脏得特别厉害'],r:['中间糊得最严实']
 }
]
let deal=null,panel=''
function newJob(id,src,cost){return {id,aff:rollAffixes(id),src,cost}}
function pickFrom(pool){
 let missing=pool.filter(r=>!save.records[r.id])
 if(missing.length&&(save.pity>=2||Math.random()<.83))pool=missing
 return pool[Math.floor(Math.random()*pool.length)]
}
// Clues lean towards the truth: rarity is right about 3 times in 4, quirks about 6 in 7.
function makeClues(o){
 let pick=a=>Math.floor(Math.random()*a.length),tier=RUGS[o.id-1].tier
 if(Math.random()>.74)tier=(tier+1+Math.floor(Math.random()*2))%3
 let out=[[0,tier,pick(CLUES[0][tier])]]
 for(let a of o.aff){
 if(Math.random()>.86){let wrong=[0,1,2].filter(i=>!o.aff.includes(i));a=wrong[pick(wrong)]}
 if(!out.some(c=>c[0]===1&&c[1]===a))out.push([1,a,pick(CLUES[1][a])])
 }
 if(out.length<3)out.push([2,STORIES[o.id-1].mess.at(-1)[1],0])
 return out
}
function stock(minTier=0,free=false){
 return [1,2,3].map(src=>{
 let s=STALLS[src],n=Math.random(),tier=n<s.odds[0]?0:n<s.odds[0]+s.odds[1]?1:2
 tier=Math.max(minTier,tier)
 let o=newJob(pickFrom(RUGS.filter(r=>r.tier===tier)).id,src,free?0:Math.round((s.price+(Math.random()*2-1)*s.spread)/5)*5)
 return {...o,clues:makeClues(o)}
 })
}
function rolledRug(o,i){
 let c=o?KINDS[STORIES[o.id-1].mess[0][0]].slice(0,3):[150,112,74],k=['#b98b5a','#a8794a','#7d4d34','#8a5f2c'][i]
 // The splashes on a painted roll still show the colour of the main spill.
 if(artImages.icon['roll'+i])return '<div class="roll">'+artIcon('roll'+i,'')+'<i style="background:rgb('+c.join()+')"></i></div>'
 let blobs='';for(let j=0;j<9;j++)blobs+='<ellipse cx="'+(24+j*18)+'" cy="'+(34+(j*31%27))+'" rx="'+(9+j*7%11)+'" ry="'+(5+j*5%7)+'" fill="rgb('+c.join()+')" opacity=".85"/>'
 return '<svg class="roll" viewBox="0 0 200 84"><ellipse cx="100" cy="74" rx="88" ry="7" fill="#4a2a1030"/><rect x="14" y="18" width="166" height="52" rx="24" fill="'+k+'"/>'+blobs+'<circle cx="172" cy="44" r="26" fill="'+k+'" stroke="#4a2d18" stroke-width="2"/><path d="M172 44m-4 0a4 4 0 1 1 8 4 10 10 0 1 1-16-8 16 16 0 1 1 28 14" fill="none" stroke="#4a2d18" stroke-width="3"/><path d="M60 17v54M128 17v54" stroke="#e7cf9c" stroke-width="5"/></svg>'
}
function market(){
 if(!save.market){save.market=stock();persist()}
 let card=(o,i)=>'<article class="stall s'+i+'">'+rolledRug(o,i)+'<b>'+STALLS[i].name+'</b><ul>'+o.clues.map(([k,v,n])=>'<li>'+CLUES[k][v][n]+'</li>').join('')+'</ul><button class="primary" '+(save.coins<o.cost?'disabled':'')+' onclick="buyRug('+(i-1)+')">'+(o.cost?'✦ '+o.cost+(save.coins<o.cost?' 金币不够':' 买下来洗'):'免费拿走')+'</button></article>'
 modal('二手淘货摊　<span class="wallet"><b class="coin">✦</b>'+save.coins+'</span>',guestCard()+letterCard()+'<p>三卷脏毯子，花纹全糊在泥里。线索多半靠得住，偶尔也会看走眼。</p><div class="cards market">'+save.market.map((o,i)=>card(o,i+1)).join('')+'</div><div class="neighbour">'+rolledRug(null,0)+'<div><b>邻居帮忙洗</b><p>不要钱，拿固定工费。毯子是邻居的，卖掉只能分四成。</p></div><button onclick="takeNeighbour()">免费接单</button></div><div class="tabs"><button id="reroll" '+(save.coins<REROLL?'disabled':'')+' onclick="reroll()">✦ '+REROLL+' 换一批货</button><button onclick="gallery()">收藏室</button><button onclick="shop()">商店</button><button onclick="idleStart()">挂机看洗毯</button><small>已买 '+save.trade.bought+' 块　卖出 '+save.trade.sold+' 块　最高一单 ✦'+save.trade.best+'</small></div>')
 panel='market'
}
function reroll(){if(save.coins<REROLL)return;save.coins-=REROLL;save.market=null;market()}
function buyRug(i){
 let o=save.market?.[i];if(!o||!paid||save.coins<o.cost)return
 save.coins-=o.cost;save.trade.bought++;save.trade.spent+=o.cost
 accept({id:o.id,aff:o.aff,src:o.src,cost:o.cost,clues:o.clues})
}
function takeNeighbour(){if(paid)accept(newJob(drawOrder().id,0,0))}
// The job is saved at once, so a reload never loses a rug that was paid for.
function accept(o){save.job=o;save.market=null;persist();begin(o)}
function appraise(p){
 let quirks=job.aff.filter(a=>a<3).length,clean=p===100?1.2:.9+(p-95)*.02
 return Math.round(VALUE[order.tier]*clean*(1+quirks*.1)*(job.aff.includes(3)?1.5:1)*(job.src?1:NEIGHBOUR_SHARE)/5)*5
}
// Rugs kept in the hall bring visitors after every new job. Only the best ones have a stand; keeping more rugs adds stands.
const VISIT=[3,9,22],STANDS=4,STAND_EVERY=5,STANDS_MAX=12
const stands=(n=save.hung.length)=>Math.min(STANDS_MAX,STANDS+Math.floor(n/STAND_EVERY))
// Rugs the player hung by hand come first, the best of the rest fill up. Themes are in ui/hall.js.
const onShow=(list=save.hung)=>{let own=save.hall.filter(id=>list.includes(id));return [...own,...list.filter(id=>!own.includes(id)).sort((a,b)=>worth(b)-worth(a))].slice(0,stands(list.length))}
const visitors=list=>{let l=onShow(list);return l.reduce((n,id)=>n+worth(id),0)+themePay(l)}
// What keeping this rug would change, in words for the choice.
function hangNote(id,wage,value){
 if(save.hung.includes(id)){
 let n=save.star[id]||0;if(n>=STAR_MAX)return '馆里那块已经是 '+STAR_MAX+' 星，再挂不会增加参观收入。'
 return '馆里有同款。补进去会升到 '+(n+1)+' 星，在展时每单参观收入 +'+STAR[RUGS[id-1].tier]+'。'
 }
 let more=visitors([...save.hung,id])-visitors()
 if(!more)return '展位满了，挂上暂时不增加参观收入。再挂几块会多出展位。'
 let jobs=Math.ceil((value-wage)/more)
 return '挂上后每单参观收入 +'+more+(value>wage?'，约 '+jobs+' 单后追上现在卖掉的钱。':'，比卖掉还划算。')+'卖掉的话，要再遇到同款才能挂。'
}
// Wages are stored until the choice is made. Leaving the panel counts as keeping the rug.
function closeDeal(sell){
 if(!deal)return
 let d=deal;deal=null;save.due=0
 let sum=sell?d.value:d.wage;save.coins+=sum+d.visit
 if(sell&&d.hang)save.hung=save.hung.filter(id=>id!==d.hang)
 if(sell&&d.star&&!--save.star[d.star])delete save.star[d.star]
 if(sell){
 save.trade.sold++;save.trade.earned+=sum;save.trade.best=Math.max(save.trade.best,sum)
 if(d.cost&&sum>d.cost*3)award(23)
 }
 persist();notifyUser((d.from?d.from+'的谢礼　✦ +':sell?'卖给收藏家　✦ +':d.again?'重洗工费　✦ +':'挂回收藏室　✦ +')+sum+(d.visit?'　参观收入　✦ +'+d.visit:''))
}
function finishDeal(sell){
 if($('pinNew')?.checked&&!sell){save.pin=order.id}
 closeDeal(sell);nextJob()
}
// A rewash can interrupt a paid job; that job comes back first.
function nextJob(){if(save.job)begin(save.job);else market()}
