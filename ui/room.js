// Everything in the shop room answers a touch. For each thing: how it moves, then what it says, one line after another.
const POKES={
 sign:['flip',['正面是笑脸。','背面也是笑脸。','真的，都看过了。']],
 basket:['hop',['还是没有人会织。','线头好像又多了一个。','底下压着一张纸条：毛衣，明年。']],
 lamp:['tug',['（没反应）','亮了。','（没反应）','灭了。']],
 plant:['swing',['第三盆，目前状态良好。','请不要问前两盆。','它好像又长高了一点。']],
 kettle:['hop',['咕嘟。吐出来一个泡泡。','说了，不泡茶。','闻起来是柠檬味的，还是不能喝。']],
 cattree:['swing',['小猫看了一眼，走进了旁边的纸箱。','最上面那层落了灰。','柱子上有一道爪印，算是用过了。']],
 clock:['cuckoo',null],
 record:['spin',['滋啦，滋啦，滋啦。','跳针了。不过跳得挺有节奏。','还是那一张。']],
 mirror:['glow',['照出一个辛苦的人。','辛苦的人今天看起来不错。','镜子说：袖口有泡沫。']],
 fish:['hop',['咕噜，咕噜。','鱼吐了三个泡，等你来洗。','它记住你了。七秒后再来一次吧。']],
 sewing:['shake',['哒哒哒哒哒！','整条街都知道了。','楼上敲了敲地板。']],
 sofa:['squash',['陷进去了。','毯子还没干，再坐一会儿。','缝里摸出一枚硬币，又塞了回去。']],
 neon:['blink',['洗。','隔壁理发店又来问了，第四次。','闪了一下，更像理发店了。']],
 stove:['glow',['噼啪。','暖和了一点。','有人在上面放了个红薯。']],
 chandelier:['swing',['叮叮当当。','天花板说：别闹。','有一颗水晶是玻璃的，保密。']],
 piano:['shake',['哆、来、咪、刷、啦！','它只会这一段。','踏板有点湿，大概刚下班。']],
 air:['shake',['看起来很普通。','请勿打开。','摇了摇，还是很普通。']],
 speck:['hop',['它动了一下，还是你呼吸太重了？','证书编号 0000001。','不许吸走。']],
 stone:['hop',['石头说很暖和。','小毯子往上拉了拉。','石头睡着了。大概。']],
 diamond:['glow',['太闪了，看不清刮的是哪儿。','不敢碰水，也不敢碰。','擦了擦指纹。']],
 frame:['swing',['作品名改成了《快想好了》。','有位访客在它面前站了很久。','往左一点。再往左一点。好，歪了。']],
 invisible:['squash',['你踩到了。','说了就铺在那儿。','刚洗过，特别干净，所以更看不见了。']],
 flying:['fly',['离地三厘米。','许可过期了，请不要告诉别人。','它想起了年轻的时候。']],
 statue:['glow',['手里那把是刮水板。','老板说像，大家也都说像。','底座刻着：本人更瘦。']],
 dino:['shake',['咚。好像有什么从远处走过来了。','六千六百万年没洗，不差这一天。','四十五码？不止。']],
 moon:['glow',['那一平方米，正好没有坑。','不含运费，也不含空气。','今晚抬头看看，就在左边那一块。']],
 bread:['hop',['咚咚。很结实。','闻着还是香的。','小满说：真的别咬。']],
 telescope:['swing',['找到了，那颗歪的星。','镜头里有人在渡口挥手。','今晚能看得很远。']],
 sewbox:['flip',['盖子里绣着你的店名。','最底下压着一颗不一样的纽扣。','线都按颜色排好了。']],
 stage:['blink',['铃响了，孔雀回家了。','它自己谢了三次幕。','第一排永远留着你的位子。']],
 yarn:['spin',['滚了一圈，又滚回来了。','一米比一米贵，一米比一米重。','小猫说这个可以。']],
 cat:['hop',['呼噜，呼噜。','栗子翻了个身，露出肚皮。是陷阱。','尾巴拍了你一下。']]
}
const poked={},roomLight={on:false}
function poke(el,id){
 let [move,lines]=POKES[id],n=poked[id]=(poked[id]??-1)+1,text
 if(id==='clock'){let h=new Date().getHours()%12||12;text=['布谷！现在 '+h+' 点多。','布……它卡在门口了。','鸟看了看你，又缩回去了。'][n%3]}
 else text=lines[n%lines.length]
 if(id==='lamp'&&n%2){roomLight.on=!roomLight.on;el.closest('.room').classList.toggle('lit',roomLight.on)}
 if(id==='cat')audio.purr()
 el.classList.remove(...[...el.classList].filter(c=>c.startsWith('do-')));void el.offsetWidth;el.classList.add('do-'+move)
 let room=el.closest('.room'),b=room.querySelector('.bubble')||room.appendChild(document.createElement('div'));b.className='bubble';b.textContent=text
 let r=room.getBoundingClientRect(),q=el.getBoundingClientRect(),x=(q.left+q.width/2-r.left)/r.width*100,y=(q.top-r.top)/r.height*100
 b.style.left=Math.max(14,Math.min(86,x))+'%';b.style.top=Math.max(11,y)+'%'
 clearTimeout(poke.off);poke.off=setTimeout(()=>b.remove(),2600)
}
