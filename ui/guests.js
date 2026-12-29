// Four regulars, three orders each. They come one at a time, never hurry, and a refusal only sends them away for a while.
// Each order: rug, quirks, the lost thing that lies in it, then the words before, during and after the wash.
const GUEST_GAP=2,GUEST_PAY=[140,180,240]
const GUESTS=[
 {name:'小满',role:'学做面包的人',gift:'bread',
 face:'<path d="M10 46q0-12 14-12t14 12z" fill="#fff6e4"/><path d="M19 35h10v11H19z" fill="#e7b84a"/><circle cx="24" cy="23" r="11" fill="#f3c9a2"/><path d="M12 24q0-14 12-14t12 14q-4-6-12-6t-12 6" fill="#6b4226"/><path d="M14 13q-3-9 5-8 5-6 10 0 8-1 5 8z" fill="#fffdf6"/><circle cx="20" cy="24" r="1.2" fill="#3a2a1c"/><circle cx="28" cy="24" r="1.2" fill="#3a2a1c"/><path d="M20 28q4 4 8 0" fill="none"/><path d="M30 20l3-2" stroke="#fff" stroke-width="3"/>',
 orders:[
 {id:3,aff:[2],find:0,
 ask:'你好，我是小满，在街角的烘焙教室学做面包。今天第一次打发奶油，打蛋器是开着拿出来的。老师说不要紧，可我一看见这块毯子就脸红。',
 mid:'奶油原来能飞那么远。',
 thanks:'真干净！老师只说了一句：下次先关机器，再拿出来。泥里那枚硬币你留着吧，教室有规矩，弄脏一次罚一枚。'},
 {id:24,aff:[2],find:4,
 ask:'我在果酱铺找到活儿了！第一天守锅，我就低头看了一眼配方，整锅树莓都溢了出来。老板没生气，让我自己想办法，我就想到了你。',
 mid:'老板说，会溢锅的人，火候学得快。',
 thanks:'难怪围裙一直敞着，纽扣掉在这儿了。老板把剩下的果酱送给了我，抹在自己烤的面包上，居然好吃。我在想，要不要自己开一家小店。'},
 {id:23,aff:[1],find:3,
 ask:'我租下了街尾那间老面包房！前一位店主把这块毯子留给了我，每年麦收都铺在长桌下面。店主还说，后门的钥匙大概也在里面。',
 mid:'我昨晚梦见长桌边坐满了人。',
 thanks:'钥匙真的在里面！后门一打开，外面是一整片麦田。店明天开张，第一炉面包送给你。放心，它放不坏，我刷了三层清漆。'}
 ]},
 {name:'罗叔',role:'渡口的老船长',gift:'telescope',
 face:'<path d="M9 46q0-12 15-12t15 12z" fill="#2f4a66"/><path d="M20 35l4 5 4-5" fill="#fff"/><circle cx="24" cy="24" r="11" fill="#e2aa80"/><path d="M13 25q0 13 11 13t11-13q-3 4-6 3-5-3-10 0-3 1-6-3" fill="#f1eee6"/><path d="M11 17q13-6 26 0l-2 4q-11-4-22 0z" fill="#22354a"/><path d="M12 16q1-10 12-10t12 10q-12-5-24 0" fill="#fffdf6"/><circle cx="24" cy="12" r="2" fill="#e7b84a"/><circle cx="20" cy="23" r="1.2" fill="#3a2a1c"/><circle cx="28" cy="23" r="1.2" fill="#3a2a1c"/><path d="M21 31q3 2 6 0" fill="none"/>',
 orders:[
 {id:10,aff:[2],find:8,
 ask:'我姓罗，在渡口开了四十年船。休息室要翻修，他们让我把旧东西都扔了。这块毯子上全是机油和煤灰，可每个跑夜班的人都在上面打过盹。',
 mid:'左边那块印子，是我徒弟第一天上船时吐的。',
 thanks:'好家伙，原来它是蓝的。这张旧票是我开第一班船那天的船票，字都磨没了，我还是认得。四十年，它一直在这儿。'},
 {id:5,aff:[0],find:6,
 ask:'我退休了，搬进了海边的小屋。屋里的沙子比家具还多，这块毯子拎起来能倒出半个沙滩。夜里听不见发动机，有点睡不着。',
 mid:'沙子别倒掉，我拿去种仙人掌。',
 thanks:'贝壳我放在枕头边了，听着像船底的水声，昨晚睡了个整觉。对了，有群航海学校的孩子在到处打听一个人，也不肯说是谁。'},
 {id:46,aff:[0],find:7,
 ask:'那群孩子找到我这儿来了。他们从学校仓库翻出一块毯子，想洗干净，送还给从前教星图的老师。脏得什么都看不出来，我只是觉得眼熟。',
 mid:'等等……那颗画歪的星，怎么像是我的手笔？',
 thanks:'原来他们找的老师就是我。有几年冬天停航，我去学校教过星图，自己都忘了。孩子们说，出海的人到现在还靠那颗歪的星认方向。这个望远镜，你替我留着。'}
 ]},
 {name:'棠奶奶',role:'裁缝铺的主人',gift:'sewbox',
 face:'<path d="M9 46q0-12 15-12t15 12z" fill="#8a4f6d"/><path d="M18 35q6 7 12 0" fill="none" stroke="#f2d9a0" stroke-width="2.4"/><circle cx="24" cy="9" r="5.5" fill="#d9d5cf"/><circle cx="24" cy="24" r="11" fill="#f0c6a3"/><path d="M12 25q-1-14 12-14t12 14q-3-8-12-8t-12 8" fill="#e6e2dc"/><circle cx="19.5" cy="25" r="3.6" fill="#ffffff70"/><circle cx="28.5" cy="25" r="3.6" fill="#ffffff70"/><path d="M23 25h2"/><circle cx="19.5" cy="25" r="1.1" fill="#3a2a1c"/><circle cx="28.5" cy="25" r="1.1" fill="#3a2a1c"/><path d="M21 31q3 2.6 6 0" fill="none"/><path d="M28 8l8-4" stroke="#c8574a" stroke-width="2"/>',
 orders:[
 {id:17,aff:[2],find:4,
 ask:'叫我棠奶奶就好。铺子里那台脚踏缝纫机卖掉了，搬开一看，底下的垫毯黑了一圈。踩了五十年，机油都踩进去了。',
 mid:'那台机器去了裁缝学校，还能再踩五十年。',
 thanks:'是这颗纽扣！好多年前，客人的大衣少了它，我找了整整三天，最后缝了颗不一样的。客人说，反倒更好看。'},
 {id:18,aff:[1],find:7,
 ask:'这是女儿小时候，我们赏樱用的毯子。那年突然下雨，我们裹着它跑回家，之后就一直收在柜子里。外孙女说想看看，我才敢打开。',
 mid:'那天的饭团，其实是我坐扁的。',
 thanks:'是粉的，我都忘了它是粉的。弹珠是女儿当年的宝贝，为它哭了一路。外孙女把它摆在裁布台上了。这孩子拿剪刀的样子，和我一模一样。'},
 {id:31,aff:[2,3],find:1,
 ask:'外孙女要开自己的和服店了。这块麻叶毯，是我开张那年铺在门口的，我想让它再开一次张。边是手缝的，你轻一点。',
 mid:'麻叶长得又快又直，老话说，是给孩子用的花样。',
 thanks:'戒指是我老伴的，裁布时摘下来，就再没找到。两个名字都还看得清。外孙女把门口最亮的地方留给了这块毯子。这个针线盒给你，盖子里绣了你的店名。'}
 ]},
 {name:'阿拓',role:'剧团的鼓手',gift:'stage',
 face:'<path d="M9 46q0-12 15-12t15 12z" fill="#c8574a"/><path d="M16 36l16 8" stroke="#f2c869" stroke-width="3"/><circle cx="24" cy="24" r="11" fill="#b87b50"/><path d="M12 22q-2-13 5-12 2-6 8-3 7-3 8 4 5 2 3 11-5-6-12-6t-12 6" fill="#2c211b"/><path d="M12.500 20q11-6 23 0v3q-12-6-23 0z" fill="#e7b84a"/><circle cx="20" cy="26" r="1.2" fill="#241a14"/><circle cx="28" cy="26" r="1.2" fill="#241a14"/><path d="M19 30q5 5 10 0z" fill="#fff"/><path d="M36 44l8-14m-5 15 8-11" stroke="#d8bd8e" stroke-width="2.400"/>',
 orders:[
 {id:36,aff:[0],find:5,
 ask:'我是阿拓，剧团的鼓手。巡演回来的路上下大雨，篷布开了，毯子和舞台箱一起泡了。没有它垫着，我的鼓会自己走路。',
 mid:'对，就是这个花纹！我踩着它才数得准拍子。',
 thanks:'鼓站稳了！那辆小车是第三幕的道具，我们拿土豆顶替了两场。团长说，接下来要重排一出很老的舞剧。'},
 {id:42,aff:[0,3],find:9,
 ask:'老舞剧叫《归巢》，上一次演还是团长祖辈那会儿。舞台中央该挂这幅孔雀，从仓库翻出来，一半是煤灰，一半是墨水。剧本也缺了页，只能先洗出来看看。',
 mid:'等一下，我们是不是一直把孔雀的方向排反了？',
 thanks:'动作全得反过来排，大家笑了一下午。家徽背面刻着第一任团长的名字。现在只差最后一幕，没人记得怎么收场。'},
 {id:47,aff:[2,3],find:10,
 ask:'最底下那口戏箱打开了，压着一块云纹毯。团长说，祖父当年演完最后一幕，就坐在这上面，再没讲过结尾。你帮我们看看，毯子里有没有留下什么。',
 mid:'剧本最后一页找到了，只写着三个字：听铃响。',
 thanks:'是铃铛！原来结尾没有台词。铃一响，所有人停下来，孔雀就回家了。首演给你留了第一排。这个小戏台也给你，它会自己谢幕。'}
 ]}
]
const portrait=g=>artImages.icon['guest'+GUESTS.indexOf(g)]?artIcon('guest'+GUESTS.indexOf(g),'goodArt portrait'):svgOf(g.face).replace('goodArt','goodArt portrait')
const guestOrder=j=>j?.guest===undefined?null:GUESTS[j.guest].orders[save.guests.steps[j.guest]]
const storiesTold=()=>save.guests.steps.filter(n=>n===GUEST_PAY.length).length
// Who is standing at the stall now, if anyone.
function guestHere(){
 let {steps,now,next}=save.guests
 return save.total>=next&&steps[now]<GUEST_PAY.length?GUESTS[now]:null
}
function guestAfter(i){
 for(let k=1;k<=GUESTS.length;k++){let j=(i+k)%GUESTS.length;if(save.guests.steps[j]<GUEST_PAY.length)return j}
 return i
}
const steps=n=>'<span class="steps" title="第 '+(n+1)+' 单，共 '+GUEST_PAY.length+' 单">'+GUEST_PAY.map((_,i)=>'<i class="'+(i<n?'told':i===n?'now':'')+'"></i>').join('')+'</span>'
function guestCard(){
 let g=guestHere();if(!g)return ''
 let n=save.guests.steps[save.guests.now]
 return '<div class="guest">'+portrait(g)+'<div><b>'+g.name+'</b><small>'+g.role+'</small>'+steps(n)+'<p>「'+g.orders[n].ask+'」</p></div><div class="answers"><button class="primary" onclick="takeGuest()">接下委托</button><button onclick="declineGuest()">下次再说</button><small>谢礼 ✦ '+GUEST_PAY[n]+'</small></div></div>'
}
function takeGuest(){
 let g=guestHere();if(!paid||!g)return
 let i=save.guests.now,o=g.orders[save.guests.steps[i]]
 accept({id:o.id,aff:o.aff,src:0,cost:0,guest:i})
}
// Saying no costs nothing: someone else may come first, and this one returns later.
function declineGuest(){
 let g=guestHere();if(!g)return
 save.guests.now=guestAfter(save.guests.now);save.guests.next=save.total+GUEST_GAP;persist()
 market();notifyUser(g.name+'：没关系，我过阵子再来')
}
// The story moves on as soon as the rug passes inspection, so a reload cannot lose it.
function finishGuest(p){
 let i=job.guest,g=GUESTS[i],n=save.guests.steps[i],pay=Math.round(GUEST_PAY[n]*(p===100?1:.9)/5)*5,last=n===GUEST_PAY.length-1
 save.guests.steps[i]++;save.guests.next=save.total+GUEST_GAP
 if(last){
 save.guests.now=guestAfter(i);if(!save.own.includes(g.gift))save.own.push(g.gift)
 award(27);if(storiesTold()===GUESTS.length)award(28)
 }
 return {g,n,pay,last,words:g.orders[n].thanks}
}
function guestResult({g,n,last,words}){
 let gift=good(g.gift)
 return '<div class="guest said">'+portrait(g)+'<div><b>'+g.name+'</b>'+steps(n+1)+'<p>「'+words+'」</p></div></div>'+
 (last?'<div class="gift">'+goodArt(gift)+'<div><b>收到 '+gift.name+'</b><p>'+gift.desc+'。已经摆进「我的小店」，商店里买不到。</p></div></div>':'')
}
// The album keeps every conversation, so a story can be read again in one go.
function guestBook(){
 modal('收藏室',galleryTabs(3)+'<p>熟客会在货摊旁等你。不限时，谢绝了也会再来。</p>'+catTale()+GUESTS.map((g,i)=>{
 let n=save.guests.steps[i],met=n>0||save.guests.now===i&&guestHere()
 if(!met)return '<article class="tale unknown">'+portrait(g)+'<div><b>还没见过的客人</b></div></article>'
 return '<article class="tale">'+portrait(g)+'<div><b>'+g.name+'</b><small>'+g.role+'</small>'+steps(n)+
 (n?'<details'+(n===GUEST_PAY.length?'':' open')+'><summary>'+(n===GUEST_PAY.length?'故事讲完了，再读一遍':'讲到第 '+n+' 单')+'</summary>'+g.orders.slice(0,n).map(o=>'<h4>'+RUGS[o.id-1].name+'</h4><p>「'+o.ask+'」</p><p>「'+o.thanks+'」</p>').join('')+'</details>':'<p>正在货摊旁等你。</p>')+'</div></article>'
 }).join(''))
}
