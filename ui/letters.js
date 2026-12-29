// Owners of the lost things write in, one letter every few jobs and only while no regular is waiting. Nothing expires.
// Two letters for each thing, in the order of FINDS. The bell's owner lets the shop keep it.
const LETTER_GAP=3,LETTER_PAY=[60,40]
const LETTERS=[
 [['菜场的豆腐摊主','那天少找了一位老人家一枚硬币，我追了半条街没追上。要是在你那儿，我想亲手还回去。','老人家说早忘了，硬拉着我喝了碗汤。这事我记了三年，总算能睡踏实了。'],
  ['攒钱罐的主人','我的小猪存钱罐差一枚就满了。妈妈说，差的那枚可能卷在毯子里。','满了！我决定先不砸。它看起来也很高兴。']],
 [['五金店的夫妻','戒指丢的那天，我们吵了一架，都说是对方弄丢的。其实谁也没怪谁，就是着急。','原来在毯子里，谁都没错。我们商量好了，以后吵架前先掀毯子看看。'],
  ['一位新娘的姐姐','婚礼排练时，戒指从枕头上滚走了。我用一枚拉环顶了过去，没人发现。','妹妹说她早就发现了，还是笑着戴上了拉环。现在她两枚都留着。']],
 [['积木城的城主','我的城堡缺一块城门，敌人天天进来。爸爸说他踩到过，可是记不清在哪儿了。','城门修好了！我给你留了一个塔楼，你随时可以来住。'],
  ['踩到积木的爸爸','我就是那位爸爸。说来惭愧，这块是我藏起来的，我实在怕再踩一次。','孩子把积木都收进盒子了，还在门口贴了条：爸爸专用道。']],
 [['老邮局的看门人','邮局搬走后，我还留着一扇门的钥匙。门没了，钥匙也找不着了。','我把它挂在新家的墙上。朋友问开什么的，我说，开以前的。'],
  ['楼上的邻居','备用钥匙我藏得太好，连自己都骗过去了。在楼道里坐了两个小时，跟猫聊得挺好。','这回我把它交给对门保管。对门也交给我一把，我们都说早该这样。']],
 [['第一天上班的年轻人','面试那天衬衫掉了颗纽扣，我一直用手挡着。他们大概以为我胃疼。','缝回去了。同事说，当时录用我，就是因为我疼成那样还坚持答完了题。'],
  ['稻草人的朋友','我给田里的稻草人缝了件外套，左眼是颗纽扣，被风刮跑了。','它又能看见麦田了。麻雀还是不怕它，不过它们好像处得不错。']],
 [['修车铺的学徒','这是我修好的第一辆车，只有巴掌大。师傅说轮子转得比真的还顺。','我把它摆在工具台上。每次修不好大车，就先转转它的轮子。'],
  ['搬了家的小朋友','我和隔壁的弟弟一人一辆，说好长大了比赛。搬家时我的那辆不见了。','我给弟弟寄了张赛车的照片。他回信说，他的也还在，比赛照旧。']],
 [['住在山里的外婆','我没见过海。孙子寄来一只贝壳，说里头装着一小片。我晒毯子时把它晒丢了。','我又听见了。孙子说夏天带我去看真的，我说不急，先把这片听完。'],
  ['一只寄居蟹的饲养员','它看中了那只贝壳，搬家搬到一半，房子没了。这几天它住在瓶盖里，情绪不高。','搬进去了。瓶盖它也没扔，好像当成了阳台。']],
 [['巷子口的弹珠冠军','那是我的主将，赢过二十七局。退役那天我想把它送人，结果滚没了。','我把它送给了巷子里最小的孩子。第一局就输了，主将看起来倒很开心。'],
  ['天文社的同学','我们拿这颗弹珠当海王星，太阳系模型缺了它，一直只有七颗行星。','海王星归位了。为了庆祝，我们让它多转了两圈。']],
 [['坐过站的人','那天我坐到了终点站，本来是睡过头，结果看见了一片很好的湖。票根我想留着。','我又去了一趟，这次是醒着去的。湖还在，比记得的还大。'],
  ['在车站等人的人','这张票是朋友来看我时用的。朋友走时说下次再来，我就一直收着。','我把票夹在信里寄过去了，附了一句：这回换我去看你。']],
 [['纹章店的老师傅','那枚家徽是我年轻时刻的，右边的翅膀刻短了一截，一直想改。','拿到手里看了半天，决定不改了。短的那截，是我二十岁的手艺。'],
  ['一位寻亲的人','外婆说，家里人都认得这枚徽章。我带着它的图样，走了好几个地方。','有位老人看见徽章，叫出了外婆的小名。我们坐下来，说了一下午的话。']],
 [['铃铛原来的主人','铃铛是我家老猫的。它走了以后，我把铃铛缝在毯子边上。听说你店里常有只小猫？','那就留在你那儿吧，别还给我了。铃铛该挂在有猫的地方。你摇一摇，它会来的。']],
 [['下了一半棋的人','那盘棋下到一半下雨了，对手说改天再来。少了一枚子，我一直没敢收棋盘。','对手真的来了，说那枚子是自己藏的，怕输。我们把那盘下完了，和棋。'],
  ['棋社的小学徒','我数了三遍，少一枚。师父说，少一枚也能下，就当让我一子。','补齐了。师父说以后不让我了。我有点想把它再弄丢一次。']]
]
const heldFinds=i=>(save.found[i]||0)-(i===10?0:save.mail.told[i]||0)
function letterHere(){
 if(guestHere()||save.total<save.mail.next)return null
 let open=LETTERS.flatMap((l,i)=>{let n=save.mail.told[i]||0;return n<l.length&&heldFinds(i)>0?[[i,n]]:[]})
 // Things that were never asked for come before a second letter.
 let first=open.filter(o=>!o[1]);if(first.length)open=first
 return open.length?open[save.mail.next%open.length]:null
}
function letterCard(){
 let l=letterHere();if(!l)return ''
 let [i,n]=l,[who,ask]=LETTERS[i][n]
 return '<div class="guest letter">'+artIcon('find'+i)+'<div><b>'+who+'</b><small>来信认领'+FINDS[i][0]+'</small><p>「'+ask+'」</p></div><div class="answers"><button class="primary" onclick="answerLetter(true)">寄还回去</button><button onclick="answerLetter(false)">再留几天</button><small>谢礼 ✦ '+LETTER_PAY[n]+'</small></div></div>'
}
function answerLetter(yes){
 let l=letterHere();if(!l)return
 let [i,n]=l;save.mail.next=save.total+LETTER_GAP
 if(!yes){persist();market();return notifyUser('不急，信先压在柜台底下')}
 save.mail.told[i]=n+1;save.coins+=LETTER_PAY[n];persist();market()
 // The reply is read right there, above the stalls.
 let [who,,thanks]=LETTERS[i][n],box=document.createElement('div');box.className='guest letter said'
 box.innerHTML=artIcon('find'+i)+'<div><b>'+who+'的回信</b><small>✦ +'+LETTER_PAY[n]+'　已收进失物招领盒</small><p>「'+thanks+'」</p></div>';panelBody().prepend(box);panelBody().scrollTop=0
}
const lettersOf=i=>LETTERS[i].slice(0,save.mail.told[i]||0).map(([who,ask,thanks])=>'<h4>'+who+'</h4><p>「'+ask+'」</p><p>「'+thanks+'」</p>').join('')
