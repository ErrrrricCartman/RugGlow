// Everything on sale. Only the machines change how a rug is washed; the tool upgrades are in shop.js.
const WATERS={peach:{jet:'#ffc7a899',drop:'#ffd9bd'},aurora:{jet:'#a6f0c899',drop:'#c9b8ff'},gold:{jet:'#ffd76aa8',drop:'#ffe9a0'}}
const FOAMS={sakura:[1,.8,.88],mint:[.78,1,.9],leaf:[1,.88,.5]}
const TRAILS={petal:{marks:['✿','❀'],colors:['#ffb3c6','#ffd7e0','#fff1f4']},note:{marks:['♪','♫'],colors:['#ffe27a','#a8f1ff','#fff']},star:{marks:['★','✦'],colors:['#ffd23e','#fff3b8','#ffc1f0']}}
// Things for the shop room say where they stand: centre x, base y and width, all in percent.
// legacy points at the five goods of the first release, which keep their old place in the save file.
const GOODS=[
 {legacy:0,kind:'foam',name:'彩虹泡沫',desc:'每一泡都不一样',price:300,look:'linear-gradient(90deg,#ffc2c2,#ffe9a8,#c8f0c0,#b9dcff,#dcc4ff)'},
 {id:'sakura',kind:'foam',name:'樱花泡沫',desc:'粉得像四月',price:360,look:'radial-gradient(circle at 30% 40%,#fff,#ffc9da 60%)'},
 {id:'mint',kind:'foam',name:'薄荷泡沫',desc:'看着就凉快',price:360,look:'radial-gradient(circle at 30% 40%,#fff,#bff0da 60%)'},
 {id:'leaf',kind:'foam',name:'金箔泡沫',desc:'洗掉的都是钱',price:1600,look:'radial-gradient(circle at 30% 40%,#fff8d8,#f0c24a 70%)'},
 {legacy:1,kind:'gun',name:'复古铜水枪',desc:'沉一点，也神气一点',price:300,tool:5},
 {id:'peach',kind:'water',name:'蜜桃汽水',desc:'水枪喷出来是甜的颜色',price:450,look:'linear-gradient(#ffe0c9,#ffae85)'},
 {id:'aurora',kind:'water',name:'极光水柱',desc:'北边的天空借来一截',price:900,look:'linear-gradient(120deg,#a6f0c8,#8fc7f0,#c9b8ff)'},
 {id:'gold',kind:'water',name:'液态黄金',desc:'请勿接来喝',price:2400,look:'linear-gradient(120deg,#ffe9a0,#e0a020,#fff0b8)'},
 {id:'petal',kind:'trail',name:'落花',desc:'洗到脏处会飘花瓣',price:420,mark:'❀',look:'#ffe3ea'},
 {id:'note',kind:'trail',name:'音符',desc:'洗到脏处会蹦音符',price:420,mark:'♫',look:'#dff3f7'},
 {id:'star',kind:'trail',name:'小星星',desc:'洗到脏处会冒星星',price:700,mark:'★',look:'#3a4468'},
 {id:'walnut',kind:'table',name:'胡桃木台面',desc:'深色，显毯子',price:520,look:'repeating-linear-gradient(#7d5a3c,#8b6644 16px,#69482e 18px)'},
 {id:'pale',kind:'table',name:'白橡木台面',desc:'亮堂，显干净',price:520,look:'repeating-linear-gradient(#e8dcc2,#efe6d0 16px,#d8c8a6 18px)'},
 {id:'felt',kind:'table',name:'墨绿台呢',desc:'像在打台球',price:1000,look:'#346b52'},
 {id:'marble',kind:'table',name:'大理石台面',desc:'冷冰冰，贵就贵在这儿',price:2600,look:'linear-gradient(115deg,#eef1f4 40%,#b9c1c9 42%,#f3f5f7 45%,#f3f5f7 70%,#d8c49a 71%,#eef1f4 73%)'},
 {legacy:2,kind:'wall',name:'暖木工坊',desc:'老样子，最安心',price:0,look:2},
 {legacy:3,kind:'wall',name:'阳光玻璃房',desc:'全天都是下午三点',price:450,look:3},
 {legacy:4,kind:'wall',name:'深夜美术馆',desc:'只为你一个人亮灯',price:700,look:4},
 {id:'velvet',kind:'wall',name:'红丝绒剧院',desc:'毯子也要谢幕',price:1200,look:5},
 {id:'sea',kind:'wall',name:'海底展厅',desc:'别问毯子怎么不湿',price:1600,look:6},

 {id:'hose',kind:'machine',name:'泡沫水管',desc:'水管一喷就是泡沫，油渍也能盖。不用再拿泡沫壶',price:2500},
 {id:'robot',kind:'machine',name:'吸尘小机器人',desc:'自己满地找灰和猫毛，你只管洗。拿刮水板能推着它走',price:4000},
 {id:'twin',kind:'machine',name:'双头水枪',desc:'后面拖一条胶条，冲完顺手把积水带走',price:6000},

 {id:'sign',kind:'decor',name:'手写营业牌',desc:'正面画着笑脸，背面也是笑脸',price:120,at:[7,98,9]},
 {id:'basket',kind:'decor',name:'毛线筐',desc:'没有人会织',price:160,at:[18,98,9]},
 {id:'lamp',kind:'decor',name:'复古台灯',desc:'灯绳要拉两次',price:180,at:[7,57,7]},
 {id:'plant',kind:'decor',name:'一盆龟背竹',desc:'已经是第三盆了',price:220,at:[4,78,10]},
 {id:'kettle',kind:'decor',name:'铜茶壶',desc:'泡沫专用，不泡茶',price:240,at:[14,57,7]},
 {id:'cattree',kind:'decor',name:'猫爬架',desc:'小猫更喜欢那个纸箱',price:360,at:[30,98,12]},
 {id:'clock',kind:'decor',name:'布谷鸟钟',desc:'每小时尴尬一次',price:520,at:[16,38,9]},
 {id:'record',kind:'decor',name:'老唱片机',desc:'只有一张唱片，还是跳针的',price:680,at:[92,98,12]},
 {id:'mirror',kind:'decor',name:'落地镜',desc:'照出一个辛苦的人',price:760,at:[35,79,9]},
 {id:'fish',kind:'decor',name:'泡泡鱼缸',desc:'鱼负责吐，你负责洗',price:880,at:[80,98,12]},
 {id:'sewing',kind:'decor',name:'旧缝纫机',desc:'踩一下，整条街都知道',price:980,at:[81,80,12]},
 {id:'sofa',kind:'decor',name:'皮沙发',desc:'等毯子干的时候坐',price:1300,at:[21,85,17]},
 {id:'neon',kind:'decor',name:'霓虹招牌「洗」',desc:'隔壁理发店来问过三次',price:1500,at:[83,28,12]},
 {id:'stove',kind:'decor',name:'铸铁小火炉',desc:'冬天的毯子终于干得快了',price:1600,at:[94,80,11]},
 {id:'chandelier',kind:'decor',name:'水晶吊灯',desc:'天花板差点没同意',price:2200,at:[50,27,13]},
 {id:'piano',kind:'decor',name:'自动钢琴',desc:'只会弹洗地毯的音阶',price:3200,at:[66,82,16]},

 {id:'air',kind:'lux',name:'一罐普通的空气',desc:'取自本店门口。请勿打开',price:500,at:[20,57,6]},
 {id:'speck',kind:'lux',name:'一粒认证灰尘',desc:'附证书。不许吸走',price:800,at:[25,57,6]},
 {id:'stone',kind:'lux',name:'石头和它的小毯子',desc:'石头说很暖和',price:1000,at:[79,50,8]},
 {id:'diamond',kind:'lux',name:'镶钻刮水板',desc:'太贵了，不敢碰水',price:1800,at:[88,50,9]},
 {id:'frame',kind:'lux',name:'空的金画框',desc:'作品名：《还没想好》',price:2200,at:[31,42,12]},
 {id:'invisible',kind:'lux',name:'隐形地毯',desc:'就铺在那儿。真的',price:3000,at:[64,96,16]},
 {id:'flying',kind:'lux',name:'退役飞毯',desc:'起降许可已经过期',price:3800,at:[31,17,12]},
 {id:'statue',kind:'lux',name:'老板的金雕像',desc:'手里那把是刮水板',price:5000,at:[51,84,12]},
 {id:'dino',kind:'lux',name:'恐龙踩过的脚垫',desc:'六千六百万年没洗，也不打算洗',price:6000,at:[45,99,17],flat:true},
 {id:'moon',kind:'lux',name:'一平方米月球铺毯权',desc:'不含运费',price:9999,at:[70,36,10]},

 {id:'bread',kind:'gift',from:'小满',name:'小满的第一炉面包',desc:'刷过三层清漆，只能看',price:0,at:[72,51,6]},
 {id:'telescope',kind:'gift',from:'罗叔',name:'罗叔的望远镜',desc:'对准歪的那颗星就行',price:0,at:[42,88,12]},
 {id:'sewbox',kind:'gift',from:'棠奶奶',name:'棠奶奶的针线盒',desc:'盖子里绣着你的店名',price:0,at:[62,97,8]},
 {id:'stage',kind:'gift',from:'阿拓',name:'会谢幕的小戏台',desc:'铃一响，孔雀就回家',price:0,at:[70,98,11]}
]
// Each machine has its own switch, so any mix of them can run.
const slotOf=g=>g.kind==='machine'?g.id:['decor','lux','gift'].includes(g.kind)?'mascot':g.kind
const keyOf=g=>g.id??'old'+g.legacy
const good=key=>GOODS.find(g=>keyOf(g)===key)
const owns=g=>g.legacy===undefined?save.own.includes(g.id):save.bought.includes(g.legacy)
const inUse=g=>g.legacy===undefined?save.use[slotOf(g)]===g.id:g.legacy<2?save.skins[g.legacy]:!save.use.wall&&save.theme===g.legacy
const svgOf=art=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="goodArt"><g stroke="#473421" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">'+art+'</g></svg>'
const PICTURED=['machine','decor','lux','gift']
const goodArt=g=>artIcon(g.id)
// The ball of gold thread never really sells out. Each metre costs a fifth more than the last.
const YARN_MAX=60,yarnPrice=(n=save.yarn)=>Math.round(400*1.2**n/10)*10
const yarnArt=()=>artIcon('yarn')
const wallNow=()=>'theme'+(save.use.wall?good(save.use.wall).look:save.theme)
// Applies everything in use to the game behind the panels.
function dressUp(){
 engine.rainbow=save.skins[0];engine.foamTint=FOAMS[save.use.foam]||null;engine.changed.add('foam');engine.dirty=true
 let top=save.use.table||'oak',m=good(save.use.mascot),corner=$('mascot')
 if(top!==tableTop){tableTop=top;workshop()}
 let on=save.use;engine.equip(on.hose,on.robot,on.twin)
 names.forEach((n,i)=>{let b=$('tools').children[i];b.lastChild.textContent=toolName(i);b.querySelector('.art').outerHTML=i===2&&on.hose?toolArt(2,'hose'):i===5&&on.twin?toolArt(5,'twin'):toolArt(i);$('tools').children[i].title=toolTip(i)})
 corner.hidden=!m;corner.innerHTML=m?goodArt(m):'';corner.title=m?m.name:''
}
// The shop room fills up with whatever has been bought.
function room(){
 let put=(art,[x,y,w],name,flat,id)=>'<div class="thing'+(flat?' flat':'')+'" role="button" tabindex="0" onclick="poke(this,\''+id+'\')" title="'+name+'" style="left:'+x+'%;bottom:'+(100-y)+'%;width:'+w+'%">'+art+'</div>'
 return '<div class="roomView"><div class="room '+wallNow()+(roomLight.on&&owns(good('lamp'))?' lit':'')+'"><div class="floor"></div><i class="plank" style="left:2%;width:27%;top:57%"></i><i class="plank" style="left:68%;width:26%;top:50%"></i><div id="hung"></div>'+
 GOODS.filter(g=>g.at&&owns(g)).sort((a,b)=>a.at[1]-b.at[1]).map(g=>put(goodArt(g),g.at,g.name,g.flat,g.id)).join('')+
 (save.yarn?put(yarnArt(),[56,99,Math.min(10,4+save.yarn*.4)],'纯金毛线团 '+save.yarn+' 米',false,'yarn'):'')+(save.cat.pets>=5&&owns(good('cattree'))?put('<i class="roomCat" style="background-image:url('+artSrc('icon','cathappy')+')"></i>',[39,99,9],'栗子',false,'cat'):'')+'</div></div>'
}
function hangRug(){
 // Phones show about half of the room; start in the middle, where the rug hangs.
 let view=dlg.querySelector('.roomView');view.scrollLeft=(view.scrollWidth-view.clientWidth)/2
 let id=save.pin||+Object.keys(save.records).at(-1)
 if(id)$('hung').append(renderRug(id,320));else $('hung').textContent='第一块洗好的毯子会挂在这里'
}
