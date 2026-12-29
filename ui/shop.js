const upgrades=['旋转刷直径','水枪喷幅','刮水板宽度','刷洗力与起泡速度'],LEVEL_COST=[120,360,1200]
const aisles=[['工具升级','tools'],['工坊外观','looks'],['小店摆件','decor'],['没用但很贵','lux'],['我的小店','room']]
const looks=[['泡沫',['foam']],['水枪',['gun','water']],['飘落的小东西',['trail']],['工作台面',['table']],['展厅墙面',['wall']]]
let aisle='tools'
const coin=n=>'✦ '+n.toLocaleString('en-US')
function shopCard(name,desc,label,disabled,action,art,cls=''){
 return '<article class="'+cls+'">'+art+'<b>'+name+'</b><p>'+desc+'</p><button class="primary" '+(disabled?'disabled':'')+' onclick="'+action+'">'+label+'</button></article>'
}
function goodCard(g){
 let own=owns(g),on=inUse(g),slot=slotOf(g),label=coin(g.price)
 if(g.kind==='gift'&&!own)return '<article class="unknown">'+goodArt(g)+'<b>还没收到的谢礼</b><p>听完一位熟客的故事就会收到</p></article>'
 if(own)label=slot==='wall'?on?'使用中':'使用':slot==='mascot'?on?'从桌角收回':'放到桌角':g.kind==='machine'?on?'关掉':'开启':on?'卸下':'使用'
 let top=artOf('tex','table_'+g.id),art=PICTURED.includes(g.kind)||artImages.icon[keyOf(g)]?artIcon(keyOf(g)):top?'<div class="sample" style="background:url('+top.src+') center/cover"></div>':g.tool?toolArt(g.tool):typeof g.look==='number'?'<div class="sample theme'+g.look+'"></div>':'<div class="sample" style="background:'+g.look+'">'+(g.mark||'')+'</div>'
 return shopCard(g.name,g.desc,label,own?on&&slot==='wall':g.price>save.coins,"buyGood('"+keyOf(g)+"')",art,own?'owned':g.price>=5000?'grand':'')
}
function shelf(kinds){return '<div class="cards goods">'+GOODS.filter(g=>kinds.includes(g.kind)).map(goodCard).join('')+'</div>'}
function yarnCard(){
 let full=save.yarn>=YARN_MAX
 return '<div class="yarn">'+yarnArt()+'<div><b>纯金毛线团'+(save.yarn?'　已有 '+save.yarn+' 米':'')+'</b><p>每次只卖一米，一米比一米贵。它会在小店里越滚越大。</p></div><button class="primary" '+(full||save.coins<yarnPrice()?'disabled':'')+' onclick="buyYarn()">'+(full?'滚不动了':coin(yarnPrice()))+'</button></div>'
}
const aisleViews={
 tools:()=>'<p>让工具更宽、更有力。</p><div class="cards goods">'+upgrades.map((n,i)=>{
 let lv=save.levels[i],price=LEVEL_COST[lv],full=lv>=LEVEL_COST.length
 return shopCard(n,'Lv.'+(lv+1)+(full?'':' → Lv.'+(lv+2)),full?'已满级':coin(price)+' 升级',full||save.coins<price,'upgradeTool('+i+')',toolArt([4,5,6,3][i]))
 }).join('')+'</div><h3>新机器</h3><p>买下就会开启，随时可以关掉换回手洗。</p>'+shelf(['machine']),
 looks:()=>looks.map(([t,kinds])=>'<h3>'+t+'</h3>'+shelf(kinds)).join(''),
 decor:()=>'<p>买下就会摆进「我的小店」，也可以挑一件放到清洗台的桌角。</p>'+shelf(['decor'])+'<h3>熟客送的</h3>'+shelf(['gift']),
 lux:()=>'<p>本柜台商品没有任何用处，售出概不解释。</p>'+yarnCard()+shelf(['lux']),
 room:()=>{
 let things=GOODS.filter(g=>g.at),spent=GOODS.filter(owns).reduce((n,g)=>n+g.price,0)
 for(let i=0;i<save.yarn;i++)spent+=yarnPrice(i)
 return room()+'<p>已经摆了 '+things.filter(owns).length+' / '+things.length+' 件'+(save.yarn?'，外加 '+save.yarn+' 米金线':'')+'。店里的东西按标价一共值 '+coin(spent)+'。墙上挂的是你的主展品。</p>'
 }
}
function shop(to=aisle){
 aisle=to
 modal('工坊商店　<span class="wallet"><b class="coin">✦</b>'+save.coins+'</span>','<div class="tabs">'+aisles.map(([t,k])=>'<button class="'+(k===aisle?'on':'')+'" onclick="shop(\''+k+'\')">'+t+'</button>').join('')+'</div>'+aisleViews[aisle]())
 if(aisle==='room')hangRug()
}
function restock(){dressUp();persist();let y=panelBody().scrollTop;shop();panelBody().scrollTop=y}
function upgradeTool(i){
 let price=LEVEL_COST[save.levels[i]]
 if(!price||price>save.coins)return
 save.coins-=price;save.levels[i]++;restock()
}
// Buying puts a thing to use at once; pressing again takes it off.
function buyGood(key){
 let g=good(key);if(!g||g.kind==='gift'&&!owns(g))return
 let slot=slotOf(g),bought=!owns(g)
 if(bought){
 if(g.price>save.coins)return
 save.coins-=g.price;(g.legacy===undefined?save.own:save.bought).push(g.id??g.legacy)
 }
 let on=bought?slot!=='mascot'||!save.use.mascot:!inUse(g)
 if(slot==='foam'){save.skins[0]=false;delete save.use.foam}
 if(g.legacy===undefined){if(on)save.use[slot]=g.id;else if(!bought)delete save.use[slot]}
 else if(slot==='wall'){save.theme=g.legacy;delete save.use.wall}
 else save.skins[g.legacy]=on
 if(bought){
 if(g.kind==='lux')award(24)
 if(GOODS.every(o=>o.kind!=='decor'||owns(o)))award(25)
 if(g.price>=5000)award(26)
 if(g.at)notifyUser(g.name+'　已送到小店')
 }
 restock()
}
function buyYarn(){
 let price=yarnPrice();if(save.yarn>=YARN_MAX||price>save.coins)return
 save.coins-=price;save.yarn++;restock()
}
