const awards=[
 ['初试身手','洗净第一块地毯',1],['十全十美','解锁 10 种款式',10],['收集过半','解锁 25 种款式',25],['半百收藏家','集齐全部款式',50],
 ['质朴之美','集齐普通款',25],['进阶眼光','集齐稀有款',15],['传说缔造者','集齐传说款',10],['盲盒欧皇','连续两单抽到稀有或传说',2],
 ['洁癖之神','达到 100% 洁净度'],['稳定强迫症','连续五次达到 98%',5],['闪电洗地工','90 秒内完成清洗'],['纯凭手感','不扫描完成一次清洗'],
 ['刮水艺术家','一次拖动刮走本单 20% 的积水'],['工具通才','单局有效使用七件核心工具'],['泡沫海洋','泡沫盖住 95% 以上的深色污渍'],['温故知新','完成收藏室重洗'],
 ['深夜解压','在 23:00 至次日 05:00 完成清洗'],['沉浸纯粹','在纯享模式下完成清洗'],
 ['慧眼识珠','在便宜旧货摊淘到稀有或传说地毯'],['泥中寻宝','第一次捡到泥里的失物'],['失物管家','集齐全部 12 种失物',12],
 ['火力全开','触发一次黄金水压'],['撸猫达人','摸到路过的小猫'],['金牌倒爷','一块地毯卖出买入价的 3 倍以上'],
 ['千金难买没必要','买下第一件没用但很贵的东西'],['小店像样了','集齐全部小店摆件',16],['挥金如土','买下一件 5,000 金币以上的东西'],
 ['老主顾','听完一位熟客的故事'],['街坊都认识你','听完四位熟客的故事',4]
]
function counts(){return tiers.map((_,t)=>RUGS.filter(r=>r.tier===t&&save.records[r.id]).length)}
function measures(){let n=Object.keys(save.records).length;return [save.total,n,n,n,...counts(),save.rare,0,save.perfect]}
// While an order is being settled, new awards are listed on the result page instead of popping up over it.
let unlocked=null
// A kind word about how this rug was washed. Every way of washing has one, and all of them pay the same.
const REMARK_PAY=15
function remark(p,time){
 if(helped)return ['搭了把手','和小帮手一起洗的，配合得不错。']
 let hr=new Date().getHours(),fits=[
 [fun.petted,'猫监工',(save.cat.pets>=3?'栗子':'小猫')+'全程看着，没有扣分。'],
 [fun.longest>=12,'一气呵成','最长一次，'+Math.floor(fun.longest)+' 秒没有松手。'],[time>=300,'慢工细活','不着急，每一块都洗到了。'],
 [fun.picks>=6,'自有章法','工具都是自己挑的，很有主意。'],[fun.fevers,'水花四溅','黄金水压开过，地板也跟着干净了。'],
 [hr>=23||hr<5,'夜深人静','这个点，只有水声陪着你。'],[time<=120,'行云流水','一路顺下来，没有一步多余。'],[engine.finds.length>1,'眼尖手稳','泥里的小东西，一件都没落下。']
 ].filter(f=>f[0])
 return fits.length?fits[Math.random()*fits.length|0].slice(1):['稳稳当当','不快不慢，刚刚好。']
}
// Were the clues at the stall right? Rarity and quirks can mislead, the way the spill lies never does.
function clueCheck(){
 if(!job.clues)return ''
 return '<ul class="verdict">'+job.clues.map(([k,v,n])=>{let ok=k===0?v===order.tier:k===1?job.aff.includes(v):true;return '<li class="'+(ok?'yes':'no')+'"><i>'+(ok?'说中了':'看走眼')+'</i>'+CLUES[k][v][n]+'</li>'}).join('')+'</ul>'
}
function award(i){
 if(!save.won.includes(i)){save.won.push(i);persist();if(unlocked)unlocked.push(awards[i][0]);else notifyUser('🏆　成就解锁 · '+awards[i][0])}
}
function settle(){
 if(engine.progress<95||paid)return;unlocked=[]
 let errand=!repeat&&guestOrder(job)
 for(let o of engine.finds)if((o.on||errand)&&!o.taken)takeFind(o,true)
 paid=true;let id=order.id,time=seconds(),quick=helped?1e9:time,p=Math.floor(engine.progress),old=save.records[id],hr=new Date().getHours()
 let reward=p-60+[10,30,60][order.tier]+(helped?0:REMARK_PAY),word=remark(p,time)
 if(job.aff.includes(3))reward=Math.round(reward*1.5)
 let value=repeat?0:appraise(p),cost=job.cost,foundAll=Object.keys(save.found).length===FINDS.length
 save.total++
 let guest=errand?finishGuest(p):null;if(guest)reward=guest.pay
 let note=hangNote(id,reward,value),visit=repeat?0:visitors(),kept=save.hung.includes(id),hang=repeat||guest||kept?0:id
 // A second copy of a rug in the hall makes the one on the wall finer.
 let star=!repeat&&!guest&&kept&&(save.star[id]||0)<STAR_MAX?id:0
 save.due=reward+visit
 if(!repeat)save.job=null
 if(!repeat&&!guest){save.pity=old?save.pity+1:0;save.rare=order.tier?save.rare+1:0}
 save.perfect=p>=98?save.perfect+1:0
 save.records[id]={count:(old?.count||0)+1,best:Math.max(old?.best||0,p),first:old?.first??time,fast:helped?old?.fast??time:Math.min(old?.fast??Infinity,time),before:engine.before}
 measures().forEach((n,i)=>{if(n>=awards[i][2])award(i)})
 for(let [i,yes] of [[8,p===100],[10,quick<=90],[11,!scanned],[15,repeat],[16,hr>=23||hr<5],[17,pure||immersed],[18,job.src===1&&order.tier>0],[20,foundAll]])if(yes)award(i)
 // The rug hangs from now on; only selling it takes it down again.
 if(hang)save.hung.push(hang)
 if(star)save.star[id]=(save.star[id]||0)+1
 persist();immersion(false);$('finish').hidden=true
 let tags=job.aff.map(a=>'<span class="tag a'+a+'">'+AFFIXES[a].name+'</span>').join('')
 let show=onShow(save.hung.filter(n=>n!==hang)).length,profit=value-cost
 let extra=[fun.earned?'途中 <b>✦'+fun.earned+'</b>':'',visit?show+' 块在展 <b>✦'+visit+'</b>':''].filter(Boolean).join('　＋　')
 let sale=cost?(profit<0?'亏 ✦'+-profit:'净赚 ✦'+profit):'邻居的毯子，已按四成算'
 let choice=guest?'<button class="primary wide" onclick="finishDeal(false)">收下谢礼<small>✦ +'+guest.pay+'</small></button><p class="fine">毯子由'+guest.g.name+'带走，花纹已经点亮图鉴。</p>':
 repeat?'<button class="primary wide" onclick="finishDeal(false)">收下工费<small>✦ +'+reward+'</small></button>':
 '<div class="choice"><button class="primary" onclick="finishDeal(false)">'+(star?'补进馆里 ★':'挂回收藏室')+'<small>工费 ✦ +'+reward+'</small></button><button class="sell" onclick="finishDeal(true)">卖给收藏家<small>估价 ✦ +'+value+'</small></button></div><p class="fine">'+(cost?'买入 ✦'+cost+'，卖掉'+sale:sale)+'。'+note+'</p>'
 let won=unlocked.length?'<div class="wonNow"><b>🏆 成就解锁</b>'+unlocked.map(n=>'<span>'+n+'</span>').join('')+'</div>':'';unlocked=null
 window.shareInfo={id,name:order.name,rank:order.tier,tier:tiers[order.tier],p,time:clock(time),story:job.why||order.story}
 modal(guest?guest.g.name+'的委托':old?'再次焕新':'新藏品入馆','<div class="result"><div class="stage"><div class="frame" id="preview"></div><div class="plaque"><small>'+tiers[order.tier]+'</small><h2>'+order.name+'</h2></div></div>'+
 '<div class="info"><div class="stats"><span>洁净度 <b>'+p+'%</b></span><span>用时 <b>'+clock(time)+'</b></span>'+tags+'</div>'+
 (guest?guestResult(guest):'<p class="story">'+(job.why?'这次是：'+job.why+'。':order.story)+'</p>')+'<p class="remark"><b>'+word[0]+'</b>'+word[1]+(helped||guest?'':'<em>✦ '+REMARK_PAY+' 已算进工费</em>')+'</p>'+clueCheck()+won+(extra?'<p class="extra">另外赚了　'+extra+'</p>':'')+choice+
 '<div class="more">'+(repeat||guest?'':'<label class="pinNew"><input type="checkbox" id="pinNew"> 设为主展品</label>')+'<button class="shareBtn" onclick="shareCard()">分享</button></div></div></div>','final tier'+order.tier)
 deal={wage:reward,value,cost,visit,hang,star,again:repeat,from:guest?.g.name}
 $('preview').append(renderRug(id,1200))
}
