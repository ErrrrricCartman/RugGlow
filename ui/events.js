// Everything that happens on the rug while it is being washed. Nothing here can fail a job.
// The cat remembers. At these numbers of strokes it gets its name, stays for a nap, and starts to bring things.
const CAT_STEPS=[[1,'小猫蹭了蹭你的手'],[3,'它好像认识你了。就叫它「栗子」吧'],[5,'栗子不急着走了，会挑干净的地方打个盹'],[10,'栗子把你当自己人了，偶尔会叼东西来']]
let bellNext=false
const FEVER_FULL=5000,FEVER_TIME=8,SURGE_TIME=8,ZONE_PAY=8,CAT_PAY=30
const praise=['丝滑！','痛快！','好舒服～','冲得漂亮！','一推到底！','太干净了！']
const stepTips=['泥块清光','灰尘吸净','都浸透了','泡沫铺好','刷松了','冲透了','推干了'],party=['#ff8f6b','#ffd45c','#8fd6a0','#7cc6ea','#f3a6c8','#fff3c4'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches
let fun
function resetFun(){
 let kind=Math.random(),later=()=>18+Math.random()*45
 fun={fever:0,hot:0,surge:0,surgeAt:kind<.35||kind>.85?later():0,catAt:kind>.35?later():0,cat:null,paws:[],floats:[],sweeps:[],flying:[],rings:[],omen:false,told:false,pop:0,blooms:0,softAt:0,dwell:0,anchor:null,earned:0,flowers:[],oddAt:{},told2:{},picks:0,longest:0,fevers:0,petted:false,alive:null,rung:false}
 if(bellNext){bellNext=false;fun.catAt=18;fun.rung=true}
 document.body.classList.remove('fever','surge');audio.power=1
}
// Canvas units per CSS pixel keep labels and tap targets the same size on phones.
function unit(){return 1200/Math.max(200,fx.clientWidth)}
// At most two at a time, and a new one keeps clear of the one still showing. Words of praise give way to anything that carries news.
function floatText(text,x,y,color='#ffe27a',size=22,idle=false){
 let l=fun.floats;if(idle&&l.length)return
 l=fun.floats=l.filter(o=>!o.idle);if(l.length>1)l.shift()
 let o={text,x:Math.max(90,Math.min(1110,x)),y:Math.max(60,y),color,size,life:1,idle},s=floatSize(o),half=o=>[...o.text].reduce((n,c)=>n+(c>'\u2e80'?1:.6),0)*floatSize(o)/2
 let at=o=>Math.max(half(o),Math.min(1200-half(o),o.x))
 o.y=Math.max(s*1.15+70,o.y)
 for(let q of l){
 let qs=floatSize(q),now=Math.max(qs*1.15,q.y-(1-q.life)*70),gap=(s+qs)*.62
 if(Math.abs(at(q)-at(o))>half(q)+half(o)+12||Math.abs(now-o.y)>=gap)continue
 o.y=now+gap<760?now+gap:now-gap
 }
 l.push(o)
}
function floatSize(o){return Math.min(96,Math.max(o.size*1.5,o.size*unit()*.8))}
function earn(n,x,y,label=''){
 save.coins+=n;fun.earned+=n;persist();floatText(label+'+'+n,x,y)
}
function say(text,ic='bulb'){hintHold=performance.now();$('hint').innerHTML=lastHint=icon(ic)+text}
// A patch of cells as a picture in one colour, with the same soft outline as the dirt.
function softShape(test,color){
 let f=Float32Array.from({length:9600},(_,p)=>test(p)?1:0),m=softEdge.paint(softEdge.mask(),f,[0,0,119,79]),c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=m.width;c.height=m.height;g.drawImage(m,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,c.width,c.height);return c
}
function maskSweep(test,color,time){
 let m=softShape(test,'#000'),c=document.createElement('canvas');c.width=600;c.height=400
 fun.sweeps.push({m,c,color,time,at:0})
}
// Lights up the cells the new tool should go to, so a change of tool also says where to start.
function pointOut(){
 let e=engine,lit=new Uint8Array(9600)
 // A margin of three cells keeps small leftovers visible.
 for(let p=0;p<9600;p++)if(e.region[p]%3===e.group&&(e.furNext?e.hair[p]>0:e.need(e.next,p)))for(let y=-3;y<4;y++)for(let x=-3;x<4;x++){let i=p%120+x,j=(p/120|0)+y;if(x*x+y*y<11&&i>=0&&i<120&&j>=0&&j<80)lit[j*120+i]=1}
 maskSweep(p=>lit[p],'255,214,90',1.2);fun.sweeps.at(-1).hold=true
}
function confetti(x,y,n){
 for(let i=calm?n*.3:n;i>0;i--){let a=Math.random()*6.28,v=4+Math.random()*15;engine.fx.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-5,life:1,d:.016+Math.random()*.012,t:9,r:6+Math.random()*8,a:Math.random()*6,c:party[i%6|0]})}
}
function bump(){if(calm)return;let m=$('mat');m.classList.remove('bump');void m.offsetWidth;m.classList.add('bump')}
function onEvent(o){
 let e=engine
 if(o.type==='bloom'){
 maskSweep(p=>e.region[p]===o.i,'255,255,255',.75);save.coins+=ZONE_PAY;fun.earned+=ZONE_PAY;persist();fun.quiet=performance.now()+1500
 let k=++fun.blooms
 if(!e.done){navigator.vibrate?.([18,40,28]);bump();confetti(o.x,o.y,34);floatText('焕新 '+k+'/6　✦ +'+ZONE_PAY,o.x,o.y-40,'#fff',30)}
 }
 if(e.done&&o.type!=='find')return
 if(o.type==='stage')say(doneTips[o.t]+'　→　'+toolName(e.next),'shine')
 if(o.type==='step'){navigator.vibrate?.(10);floatText(stepTips[o.t]+' ✓',o.g*400+200,(pos?.y??400)-60,'#e9ffd2',20)}
 if(o.type==='peel'){bump();floatText('嘶啦！',o.x,o.y-40,'#fff3d0',26);navigator.vibrate?.(20)}
 if(o.type==='suck'){for(let i=0;i<14;i++)e.fx.push({x:o.x+Math.random()*80-40,y:o.y+Math.random()*80-40,vx:((pos?.x??o.x)-o.x)*.06,vy:((pos?.y??o.y)-o.y)*.06,life:1,t:4,r:3+Math.random()*5});floatText('嗖！',o.x,o.y-30,'#e8fbff')}
 if(o.type==='soft'&&performance.now()-fun.softAt>400){fun.softAt=performance.now();say('油渍化开了，用高压水枪一冲就掉','shine');if((pure||save.auto&&!byHand)&&drag===null)choose(5)}
 if(o.type==='ink'||o.type==='surf'||o.type==='crack'||o.type==='thaw'){
 let kind={ink:'ink',surf:'sand',crack:'clay',thaw:'slush'}[o.type],now=performance.now()
 if(!fun.told2[kind]){fun.told2[kind]=true;say(REACT[kind][2],'shine')}
 if(o.type==='crack'){bump();navigator.vibrate?.(15);floatText('咔嚓！',o.x,o.y-50,'#ffd9b8',26);for(let i=0;i<16;i++){let a=Math.random()*6.28,v=3+Math.random()*9;e.fx.push({x:o.x,y:o.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-3,life:1,d:.03,t:9,r:5+Math.random()*8,a:a,c:['#bb6c3f','#8a4526','#cf8453'][i%3]})}}
 if(o.type==='ink'&&now-(fun.oddAt.ink||0)>170&&fun.flowers.length<14){fun.oddAt.ink=now;fun.flowers.push({x:o.x+Math.random()*90-45,y:o.y+Math.random()*90-45,r:58+Math.random()*52,a:Math.random()*6,n:5+(Math.random()*3|0),life:1})}
 if(o.type==='surf'&&now-(fun.oddAt.surf||0)>28&&e.fx.length<220){fun.oddAt.surf=now;for(let i=0;i<7;i++){let k=(Math.random()*2-1)*o.w;e.fx.push({x:o.x-o.dy*k,y:o.y+o.dx*k,vx:o.dx*(7+Math.random()*7),vy:o.dy*(7+Math.random()*7),life:1,d:.05,t:9,r:4+Math.random()*7,a:Math.random()*6,c:['#e2bd78','#c99a52','#f0d9a4'][i%3]})}}
 }
 if(o.type==='find'){if(!e.done)say('泥里露出一件小东西，点一下捡起来','shine')}
}
// Called for every stamp that touched dirt.
function onHit(t,hit){
 if(fun.hot||t!==5&&t!==6)return
 fun.fever+=hit*(step>3?1.35:1);fun.pop+=hit
 if(fun.pop>420){fun.pop=0;if(!(performance.now()<fun.quiet))floatText(praise[Math.floor(Math.random()*praise.length)],pos.x+60,pos.y-70,'#fff',24,true)}
 if(fun.fever>=FEVER_FULL&&!fun.surge)startFever()
}
function startFever(){
 fun.hot=FEVER_TIME;fun.fever=FEVER_FULL;fun.fevers++;engine.boost=1.6;audio.power=1.7;award(21)
 document.body.classList.add('fever');floatText('黄金水压！',600,330,'#ffd23e',40)
 if(drag!==null)audio.play(tool)
}
function startSurge(){
 fun.surgeAt=0;fun.surge=SURGE_TIME;engine.surge=2;audio.power=1.7;document.body.classList.add('surge')
 floatText('水压暴走！',600,330,'#a8f1ff',40);if(drag!==null)audio.play(tool)
}
function startCat(){
 let right=Math.random()<.5,y=230+Math.random()*380
 fun.catAt=0;fun.cat={x:right?-130:1330,y,dir:right?1:-1,speed:235,age:0,marks:Array.from({length:3+Math.floor(Math.random()*3)},(_,i)=>150+i*210+Math.random()*110)}
 say('有只小猫溜上来了，点它一下','shine')
}
// Picks up a find or pets the cat. Returns true when the press was used up.
function tapRug(q){
 let near=(o,r)=>Math.hypot(o.x-q.x,o.y-q.y)<Math.max(r,unit()*26)
 if(fun.cat&&!fun.cat.happy&&near({x:fun.cat.x,y:fun.cat.y-90},125)){
 let c=fun.cat,n=++save.cat.pets,step=CAT_STEPS.find(s=>s[0]===n);c.happy=true;c.speed=n>=5?260:430;c.sleepy=n>=5;fun.petted=true;audio.purr();earn(CAT_PAY,c.x,c.y-190,(n>=3?'栗子':'猫猫')+'小费 ');award(22)
 if(step)notifyUser(step[1],3200)
 if(n>=10&&!engine.done&&Math.random()<.4)catGift(c)
 return true
 }
 let o=engine.finds.find(o=>o.on&&!o.taken&&near({x:o.x*10+5,y:o.y*10+5},62))
 if(o){takeFind(o);return true}
 return false
}
// A friend of the shop brings something along now and then.
function catGift(c){
 let x=Math.max(8,Math.min(111,c.x/10+c.dir*7)),y=Math.max(8,Math.min(72,c.y/10));if(engine.finds.some(o=>!o.taken&&Math.hypot(o.x-x,o.y-y)<12))return
 engine.finds.push({x,y,on:true,near:[],id:pickFind(order.id)});say('栗子放下一件叼来的东西，点一下捡起来','shine')
}
// The bell from the lost things: the cat comes over, once for each rug.
function ringBell(){
 let washing=started&&!paid&&!engine.done
 if(!washing){bellNext=true;return notifyUser('叮铃。洗下一块毯子的时候，它会过来')}
 if(fun.rung||fun.cat)return notifyUser('叮铃。它听见了，这块毯子已经来过啦')
 fun.rung=true;closePanel();startCat()
}
const cleanUnder=c=>{let i=c.x/10|0,j=c.y/10|0;for(let y=-6;y<3;y++)for(let x=-7;x<8;x++){let u=i+x,v=j+y;if(u<0||u>119||v<0||v>79||engine.soiled(v*120+u))return false}return true}
// Water next to a sleeping cat wakes it up. It leaves, but it is not cross.
function wakeCat(t,x,y){
 let c=fun.cat;if(!c?.nap||t!==2&&t!==3&&t!==5||Math.hypot(c.x-x,c.y-60-y)>engine.radius(t,save.levels)+50)return
 c.nap=0;c.speed=560;floatText('喵！',c.x,c.y-190,'#ffe0b8',28)
}
function catTale(){
 let n=save.cat.pets;if(!n)return '<article class="tale unknown">'+artIcon('paw','goodArt portrait')+'<div><b>毯子上有几个小爪印</b></div></article>'
 let next=CAT_STEPS.find(s=>s[0]>n)
 return '<article class="tale">'+artIcon('paw','goodArt portrait')+'<div><b>'+(n>=3?'栗子':'路过的小猫')+'</b><small>摸过 '+n+' 次</small><p>'+CAT_STEPS.filter(s=>s[0]<=n).at(-1)[1]+'。'+(next?'再摸 '+(next[0]-n)+' 次，会更亲近一点。':'店里有它的一份饭。')+'</p></div></article>'
}
function takeFind(o,quiet){
 let x=o.x*10+5,y=o.y*10+5,tip=save.found[o.id]?8:20
 o.taken=true;save.found[o.id]=(save.found[o.id]||0)+1
 award(19);if(Object.keys(save.found).length===FINDS.length)award(20)
 if(quiet){save.coins+=tip;fun.earned+=tip;return}
 earn(tip,x,y-40,FINDS[o.id][0]+' ');audio.coin();fun.flying.push({i:o.id,x,y,life:1})
 say('捡到'+FINDS[o.id][0]+'：'+FINDS[o.id][1],'shine')
}
function rinsePaws(t,x,y){
 if(t!==2&&t!==5)return
 let R=engine.radius(t,save.levels)
 fun.paws=fun.paws.filter(p=>{if(Math.hypot(p.x-x,p.y-y)>R)return true;for(let i=0;i<5;i++)engine.fx.push({x:p.x,y:p.y,vx:Math.random()*8-4,vy:Math.random()*8-4,life:1,t:2,r:2+Math.random()*4});return false})
}
function tickFun(dt){
 let p=engine.progress,live=!engine.done&&started
 if(fun.hot){fun.hot=Math.max(0,fun.hot-dt);if(!fun.hot){fun.fever=0;engine.boost=1;document.body.classList.remove('fever')}}
 if(fun.surge){fun.surge=Math.max(0,fun.surge-dt);if(!fun.surge){engine.surge=1;document.body.classList.remove('surge')}}
 if(!fun.hot&&!fun.surge&&audio.power>1){audio.power=1;if(drag!==null)audio.play(tool)}
 if(live&&fun.surgeAt&&p>=fun.surgeAt&&tool===5&&drag!==null&&!fun.hot)startSurge()
 if(live&&fun.catAt&&p>=fun.catAt)startCat()
 if(live&&!fun.omen&&p>=38&&order.tier){
 fun.omen=true;if(!repeat){let e=engine;maskSweep(i=>!e.haze[i]||e.bloomed[e.region[i]],order.tier===2?'255,205,60':'186,110,255',1.5)
 say(order.tier===2?'洗净的地方闪过一道金光……':'洗净的地方闪过一道紫光……','shine')}
 }
 if(live&&!fun.told&&p>=46&&!repeat&&guestOrder(job)){fun.told=true;notifyUser(GUESTS[job.guest].name+'：「'+guestOrder(job).mid+'」',4200)}
 let c=fun.cat
 if(c){
 c.age+=dt
 if(c.nap>0){if((c.nap-=dt)<=0){c.nap=0;c.speed=235}}else c.x+=c.dir*c.speed*dt
 if(c.sleepy&&c.x>160&&c.x<1040&&cleanUnder(c)){c.sleepy=false;c.nap=9}
 let gone=c.dir>0?c.x:1200-c.x
 if(c.marks.length&&gone>c.marks[0]){c.marks.shift();if(live)fun.paws.push({x:c.x-c.dir*40,y:c.y+4+(c.marks.length%2?14:-6),dir:c.dir})}
 if(gone>1380)fun.cat=null
 }
 if(engine.done)fun.paws=[]
 // Delicate rugs only ask for a lighter hand.
 if(job.aff.includes(3)&&drag!==null&&tool===5&&pos&&live){
 if(fun.anchor&&Math.hypot(fun.anchor.x-pos.x,fun.anchor.y-pos.y)<45){
 if((fun.dwell+=dt)>1.5){fun.dwell=.3;fun.rings.push({x:pos.x,y:pos.y,life:1});navigator.vibrate?.(30);$('mat').classList.remove('shake');void $('mat').offsetWidth;$('mat').classList.add('shake');say('古董边有点吃不消，挪开一点冲')}
 }else{fun.anchor={...pos};fun.dwell=0}
 }else fun.anchor=null
 fadeFun(dt)
 if(fun.alive&&(fun.alive.at+=dt)>0&&!fun.alive.told){fun.alive.told=true;say(fun.alive.a.say,'shine');notifyUser(fun.alive.a.say,3600)}
 if(fun.alive?.at>ALIVE_TIME)fun.alive=null
 for(let o of fun.flowers)o.life-=dt*.8;fun.flowers=fun.flowers.filter(o=>o.life>0)
 for(let s of engine.sprites){s.x+=s.vx*dt*60;s.y+=s.vy*dt*60;s.vy+=.9*dt*60;s.a+=dt*2.4*Math.sign(s.vx);s.life-=dt*.95}
 engine.sprites=engine.sprites.filter(s=>s.life>0)
 let bar=$('fever'),full=fun.hot?fun.hot/FEVER_TIME:fun.fever/FEVER_FULL,w=Math.round(full*100)+'%'
 if(bar.firstChild.style.width!==w)bar.firstChild.style.width=w
}
// Floating words, flying finds and glows fade out. The idle mode needs this too.
function fadeFun(dt){
 for(let k of ['floats','flying','rings'])for(let o of fun[k])o.life-=dt*(k==='floats'?.75:1.3)
 for(let k of ['floats','flying','rings'])fun[k]=fun[k].filter(o=>o.life>0)
 for(let s of fun.sweeps)s.at+=dt/s.time
 fun.sweeps=fun.sweeps.filter(s=>s.at<1)
}
function funBusy(){return engine.glow||engine.bot?.busy&&started&&!engine.done||fun.cat||fun.alive||fun.flowers.length||fun.hot||fun.surge||fun.floats.length||fun.sweeps.length||fun.flying.length||fun.rings.length||engine.sprites.length||engine.soaking?.length||engine.finds.some(o=>o.on&&!o.taken)}
function drawPaw(g,p){
 g.save();g.translate(p.x,p.y);g.rotate(p.dir>0?1.57:-1.57);let m=artOf('icon','paw');if(m){g.globalAlpha=.85;g.drawImage(m,-21,-24,42,42);return g.restore()}
 g.fillStyle='#6b482ccc'
 g.beginPath();g.ellipse(0,4,13,10,0,0,7);g.fill()
 for(let [x,y] of [[-13,-8],[-5,-15],[5,-15],[13,-8]]){g.beginPath();g.ellipse(x,y,4.6,6,0,0,7);g.fill()}
 g.restore()
}
// Four walking frames side by side, 288 pixels each, facing right. The petted cat has its own smiling set.
function drawCat(g,c){
 let k=c.age*(c.happy?11:7),n=Math.floor(k)%4,bob=n%2*4,z=240
 g.save();g.translate(c.x,c.y);g.scale(c.dir,1)
 g.fillStyle='#2a160838';g.beginPath();g.ellipse(0,6,84,10,0,0,7);g.fill()
 let nap=c.nap>0,breath=nap?1+.018*Math.sin(c.age*2.4):1;g.scale(1,nap?.86*breath:1);g.drawImage(artImages.icon[c.happy?'cathappy':'catwalk'],nap?0:n*288,0,288,288,-z/2,10-z*.87-(nap?0:bob),z,z)
 g.restore()
 if(nap){g.fillStyle='#fff6d8';g.strokeStyle='#4a2d14c0';g.lineWidth=6;g.textAlign='center';for(let i=0;i<3;i++){let k=(c.age*.45+i/3)%1;g.globalAlpha=Math.sin(k*3.14);g.font='800 '+(26+k*22)+'px sans-serif';let x=c.x+c.dir*62+k*34,y=c.y-150-k*78;g.strokeText('z',x,y);g.fillText('z',x,y)}g.globalAlpha=1;return}
 if(c.happy){g.fillStyle='#ff8c8c';g.font='44px serif';g.textAlign='center';g.fillText('♥',c.x+c.dir*60,c.y-215-c.age*4)}
}
// Cells that just came clean flash for a moment, which makes the edge of a stroke look freshly rinsed.
const glowCanvas=document.createElement('canvas');glowCanvas.width=120;glowCanvas.height=80
const glowCtx=glowCanvas.getContext('2d'),glowData=glowCtx.createImageData(120,80)
function drawGlow(g){
 if(!engine.glow)return
 let d=glowData.data,f=engine.fresh,hot=fun.hot?150:235
 for(let p=0,q=0;p<9600;p++,q+=4){d[q]=255;d[q+1]=252;d[q+2]=hot;d[q+3]=f[p]*f[p]*175}
 glowCtx.putImageData(glowData,0,0);g.save();g.globalAlpha=.3;for(let [x,y] of [[-7,-3],[7,3],[-3,7],[3,-7]])g.drawImage(glowCanvas,x,y,1200,800);g.restore()
}
function drawBot(g,b,now){
 let k=now/1000,move=b.busy&&started&&!engine.done,m=artOf('icon','bottop')
 if(m){g.save();g.translate(b.x+(move?Math.sin(k*22)*1.2:0),b.y);g.rotate(b.a+1.571);g.shadowColor='#2a160890';g.shadowBlur=14;g.shadowOffsetY=10;let w=122,h=w*m.naturalHeight/m.naturalWidth;g.drawImage(m,-w/2,-h/2,w,h);return g.restore()}
 g.save();g.translate(b.x,b.y+(move?Math.sin(k*22)*1.2:0));g.lineWidth=3;g.strokeStyle='#473421'
 g.fillStyle='#2a160840';g.beginPath();g.ellipse(5,12,54,48,0,0,7);g.fill()
 if(move){g.strokeStyle='#8a6a43';g.lineWidth=4;for(let s of [-1,1])for(let i=0;i<3;i++){let a=b.a+s*.8,r=k*14*s+i*2.1,x=Math.cos(a)*46,y=Math.sin(a)*46;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(r)*20,y+Math.sin(r)*20);g.stroke()}}
 g.strokeStyle='#473421';g.lineWidth=3;g.fillStyle='#78bfb2';g.beginPath();g.arc(0,0,50,0,7);g.fill();g.stroke()
 g.fillStyle='#f6f3e6';g.beginPath();g.arc(0,-2,40,0,7);g.fill();g.stroke()
 // The face looks where it is going.
 let x=Math.cos(b.a)*13,y=Math.sin(b.a)*11-2,blink=k%3.4<.12
 g.fillStyle='#2d3b3d';g.beginPath();g.roundRect(x-24,y-12,48,24,11);g.fill()
 g.fillStyle='#8ff3ff';for(let s of [-10,10]){g.beginPath();if(engine.done){g.lineWidth=3;g.strokeStyle='#8ff3ff';g.arc(x+s,y+3,5,3.5,5.9);g.stroke()}else{g.ellipse(x+s,y,4.5,blink?1:6,0,0,7);g.fill()}}
 g.fillStyle=move?'#e58a2b':'#8fb36a';g.beginPath();g.arc(-x*1.5,-y*1.5-4,5,0,7);g.fill();g.restore()
}
function drawFun(g,now){
 drawGlow(g)
 for(let o of fun.flowers){let k=1-o.life,r=o.r*(.25+Math.sqrt(k)*.95);g.save();g.translate(o.x,o.y);g.rotate(o.a+k*.35);g.globalAlpha=o.life*.62;for(let i=0;i<o.n;i++){g.rotate(6.2832/o.n);let b=g.createRadialGradient(0,-r*.55,0,0,-r*.55,r*.55);b.addColorStop(0,'#5b78c8');b.addColorStop(.7,'#2f4586');b.addColorStop(1,'#24345400');g.fillStyle=b;g.beginPath();g.ellipse(0,-r*.55,r*.36,r*.55,0,0,7);g.fill()}g.restore()}
 if(!idle.on)drawAlive(g)
 if(engine.bot)drawBot(g,engine.bot,now)
 if(!idle.on)for(let p of fun.paws)drawPaw(g,p)
 for(let c of engine.clumps){
 let r=Math.min(58,16+Math.sqrt(c.n)*1.7)
 g.save();g.translate(c.x,c.y);g.fillStyle='#3d25104d';g.beginPath();g.ellipse(4,r*.5,r*1.05,r*.6,0,0,7);g.fill()
 let m=artOf('icon','clump');if(m){g.rotate((c.x+c.y)*.02);g.drawImage(m,-r*1.15,-r*1.15,r*2.3,r*2.3);g.restore();continue}
 g.fillStyle='#d9c3a0';g.beginPath();g.arc(0,0,r*.86,0,7);g.fill();g.lineWidth=2.2
 for(let i=0;i<46;i++){let a=i*2.4,q=r*(.25+(i*37%70)/100);g.strokeStyle=['#fff3dc','#a98a62','#c9ae86','#7f6344'][i%4];g.beginPath();g.arc(Math.cos(a)*q*.5,Math.sin(a)*q*.5,q,a,a+1.7);g.stroke()}
 g.restore()
 }
 for(let i=0,l=engine.soaking||[];i<Math.min(9,l.length);i++){
 let p=l[Math.floor(Math.random()*l.length)];circle(p%120*10+Math.random()*10,(p/120|0)*10+Math.random()*10,3+Math.random()*8,['#ffffffd0','#e6c9c4b0','#b98a80a0'][i%3])
 }
 for(let o of engine.finds)if(o.on&&!o.taken){
 let x=o.x*10+5,y=o.y*10+5,k=(now%1300)/1300,z=Math.max(74,unit()*30)
 g.save();g.translate(x,y);g.globalAlpha=1-k;g.strokeStyle='#fff2b0';g.lineWidth=6;g.beginPath();g.arc(0,0,z*.55+k*34,0,7);g.stroke()
 g.globalAlpha=1;let b=g.createRadialGradient(0,0,z*.2,0,0,z*.72);b.addColorStop(0,'#fff3c9e0');b.addColorStop(1,'#fff3c900');g.fillStyle=b;g.beginPath();g.arc(0,0,z*.72,0,7);g.fill();g.shadowColor='#ffe58a';g.shadowBlur=14+12*Math.sin(now/170);if(findImages[o.id].complete)g.drawImage(findImages[o.id],-z/2,-z/2,z,z);g.restore()
 }
 for(let s of engine.sprites){g.save();g.globalAlpha=Math.min(1,s.life*1.8);g.translate(s.x,s.y);g.rotate(s.a);let z=1+(1-s.life)*.35;g.scale(z,z);g.drawImage(s.c,-130,-130);g.restore()}
 for(let s of fun.sweeps){
 if(s.hold){let h=s.c.getContext('2d');if(!s.inked){s.inked=true;h.fillStyle='rgb('+s.color+')';h.fillRect(0,0,600,400);h.globalCompositeOperation='destination-in';h.drawImage(s.m,0,0,600,400)}g.globalAlpha=.72*Math.sin(Math.PI*s.at);g.drawImage(s.c,0,0,1200,800);g.globalAlpha=1;continue}
 let h=s.c.getContext('2d'),x=-260+s.at*1120,b=h.createLinearGradient(x,0,x+230,90)
 h.globalCompositeOperation='source-over';h.clearRect(0,0,600,400)
 b.addColorStop(0,'rgba('+s.color+',0)');b.addColorStop(.5,'rgba('+s.color+',.9)');b.addColorStop(1,'rgba('+s.color+',0)')
 h.fillStyle=b;h.fillRect(0,0,600,400);h.globalCompositeOperation='destination-in';h.drawImage(s.m,0,0,600,400);g.drawImage(s.c,0,0,1200,800)
 }
 for(let o of fun.rings){g.save();g.globalAlpha=o.life*.8;g.strokeStyle='#ff5b45';g.lineWidth=10;g.beginPath();g.arc(o.x,o.y,95+(1-o.life)*30,0,7);g.stroke();g.restore()}
 for(let o of fun.flying){let k=1-o.life,z=100*(1+k*.5);g.save();g.globalAlpha=Math.min(1,o.life*2);g.drawImage(findImages[o.i],o.x-z/2,o.y-z/2-k*150,z,z);g.restore()}
 if(fun.cat&&!idle.on)drawCat(g,fun.cat)
 g.save();g.textAlign='center';g.lineJoin='round'
 for(let o of fun.floats){
 let k=1-o.life,s=floatSize(o)*(k<.12?.6+k*3.4:1),x=Math.max(s*2.6,Math.min(1200-s*2.6,o.x))
 g.globalAlpha=Math.min(1,o.life*2.2);g.font='900 '+s+'px "Microsoft YaHei UI","PingFang SC",sans-serif';g.lineWidth=s*.2;g.strokeStyle='#4a2d14d0';let y=Math.max(s*1.15,o.y-k*70);g.strokeText(o.text,x,y);g.fillStyle=o.color;g.fillText(o.text,x,y)
 }
 g.restore()
}
