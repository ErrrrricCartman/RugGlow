let toolAt=-5000,pressAt=-5000,liftAt=-5000,pressPos=null,lastHint='',hintHold=-5000,engine,order,job,repeat,scanned,paid,immersed,started,finished,paused=0,tool=0,pure=false,lens=false,scanAt=-5000,drag=null,pos,last,wave=0,spark=0,combo=0,step=-1,hitAt=0,noteAt=0
const doneTips=['泥块铲干净了','灰尘落叶吸光了','污渍都浸透了','泡沫铺满了','污渍都刷松了','泥沫冲干净了','积水收干了']
load()
const RUG_FINE=$('rug').width/1200,fx=$('fx'),ctx=fx.getContext('2d'),dlg=$('dialog')
function clock(n){return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function seconds(){return started?Math.floor(((finished||paused||performance.now())-started)/1000):0}
const queue=[]
function notifyUser(msg,time=1800){
 queue.push([msg,time]);if(queue.length>1)return
 function show(){let el=$('toast');(dlg.open?dlg:document.body).append(el);el.textContent=queue[0][0];setTimeout(()=>{el.textContent='';queue.shift();if(queue.length)show()},queue[0][1])}
 show()
}
function closePanel(){
 let from=panel;panel='';closeDeal(false)
 document.body.append($('toast'));dlg.close()
 if(paused&&started&&!finished)started+=performance.now()-paused
 paused=0
 // Leaving the market without a choice takes the neighbour's rug; leaving anything else goes back to it.
 if(paid){if(from==='market')takeNeighbour();else nextJob()}
}
function modal(title,html,theme=''){
 closeDeal(false);panel=''
 if(!dlg.open){paused=performance.now();dlg.showModal()}
 let toast=$('toast');dlg.className=theme
 // The head sits outside the scrolling body, so closing never needs a scroll back to the top.
 dlg.innerHTML='<div class="modalHead"><h2>'+title+'</h2><button onclick="closePanel()" aria-label="关闭">'+icon('close')+'</button></div><div class="modalBody">'+html+'</div>'
 dlg.append(toast)
}
function panelBody(){return dlg.querySelector('.modalBody')||dlg}
dlg.oncancel=e=>{e.preventDefault();closePanel()}
function start(r){let v=REDIRT[Math.random()*REDIRT.length|0];begin({...newJob(r.id,0,0),...v},true);notifyUser('这次是：'+v.why,3200)}
function begin(o,again=false){
 paid=false;closePanel();repeat=again;job=o;order=RUGS[o.id-1]
 engine=new DirtEngine(order.id,Math.floor(Math.random()*4294967296),job.aff,false,job.mess);dressUp()
 for(let f of engine.finds)f.id=pickFind(order.id)
 if(engine.finds[1]&&engine.finds[1].id===engine.finds[0].id)engine.finds[1].id=(engine.finds[0].id+5)%FINDS.length
 // A regular's rug always holds the thing the story is about.
 let visit=!again&&guestOrder(job)
 if(visit){
 if(!engine.finds.length)engine.finds.push({x:60,y:20,on:false,near:engine.around({x:60,y:20})})
 engine.finds.length=1;engine.finds[0].id=visit.find
 }
 resetFun();$('tags').innerHTML=job.aff.map(a=>'<span class="tag a'+a+'" title="'+AFFIXES[a].tip+'">'+AFFIXES[a].name+'</span>').join('')+[...new Set(engine.kinds)].filter(k=>REACT[k]).map(k=>'<span class="tag k" title="'+REACT[k][1]+'">'+REACT[k][0]+'</span>').join('')
 started=finished=scanned=immersed=spark=0;scanAt=-5000;pos=null;combo=0;step=-1
 byHand=helped=false;redraw=true;$('gleam').className='';$('label').innerHTML=icon('box')+(repeat?'重洗':visit?GUESTS[job.guest].name+'的委托':job.src?STALLS[job.src].name:'邻居的毯子')+' #'+String(save.total+1).padStart(3,'0')
 choose(0);hud();$('hint').innerHTML=icon('bulb')+'先铲开发光的那块泥，看看底下藏着什么花纹'
}
// A tool picked by hand stays until the whole rug is done with it, so washing step by step still works.
let byHand=false
// Set once the idle cleaner has washed part of this rug. No speed bonus then, and its time is no record.
let helped=false
function pick(i){byHand=true;fun.picks++;choose(i)}
function choose(i){
 if(i!==tool||!started)toolAt=performance.now()
 tool=engine.hand=i;Array.from($('tools').children).forEach((b,j)=>{b.classList.toggle('on',i===j);b.classList.remove('next')
 // Restart the pick-up animation each time the slot is chosen, even the same one again.
 if(i===j){b.classList.remove('pick');void b.offsetWidth;b.classList.add('pick');clearTimeout(b.pickEnd);b.pickEnd=setTimeout(()=>b.classList.remove('pick'),520)}})
 $('hint').innerHTML=icon('bulb')+toolTip(i)
}
// Wording for the suggested step, including the quirks.
function advice(){
 let e=engine
 if(e.wait)return '油渍在冒泡，等两秒化开再冲'
 if(e.furNext)return '用刮水板把宠物毛推成一团'
 if(e.next===1&&e.clumps.length)return '吸尘器凑近毛团，一口吸走'
 if(e.next===0&&e.slabs.some(c=>!c.off))return AFFIXES[0].tip
 if(e.bot&&e.next===1)return '就剩一点灰了，帮小机器人一把'
 if(e.oilNext)return '给油渍直接盖泡沫，不用打湿'
 return toolTip(e.next)
}
function hud(){
 for(let o of engine.events.splice(0)){
 onEvent(o)
 }
 let p=Math.floor(engine.progress)
 if(!engine.done&&drag!==null&&tool<7&&tool===engine.next&&performance.now()-hintHold>1600){let hint=icon('bulb')+advice()+(engine.wait||engine.furNext||tool===1&&engine.clumps.length?'':'　'+engine.stage[tool]+'%');if(hint!==lastHint){$('hint').innerHTML=lastHint=hint}}
 dyeFringe(p>=55||repeat?order.id:0)
 $('title').textContent=p>=55||repeat?order.name:'神秘地毯'
 $('quality').textContent=p>=38||repeat?tiers[order.tier]+'　·　No. '+String(order.id).padStart(2,'0'):'洗净后揭晓 ✦'
 $('percent').textContent=(p===0&&engine.progress>0?Math.max(.1,engine.progress).toFixed(1):p)+'%';$('meter').style.width=p+'%'
 $('finish').hidden=p<95||paid;document.body.classList.toggle('ready',p>=95)
 if(p>=95&&!finished){finished=performance.now();immersed=pure;if(!engine.done)say('可以验货了。再洗一点就会自动补满，估价最多高三成','shine')}
 if(p>=95){let word=p<99?'现在验货　'+p+'%':'完成并验货';if($('finish').textContent!==word)$('finish').textContent=word}
 if(p<95)finished=0
 if(engine.done&&!spark){
 spark=performance.now();$('gleam').className='flash';audio.finale();bump();navigator.vibrate?.([30,50,30,50,90]);for(let x of [250,600,950])confetti(x,430,32)
 wakeUp();if(drag===null)choose(7)
 $('hint').innerHTML=icon('shine')+'洗净啦！可以理顺绒毛，或直接去验货'
 }
 if(p>=55&&order.tier===2&&!spark&&$('gleam').className!=='legend')$('gleam').className='legend'
 if(engine.cover>.95)award(14)
 if([0,1,2,3,4,5,6].every(i=>engine.used.has(i)))award(13)
}
function immersion(on){
 if(on&&!engine.done)choose(engine.next)
 pure=on;document.body.classList.toggle('pure',on);$('exit').hidden=!on
}
function soundButton(){$('sound').innerHTML=icon(save.mute?'mute':'sound');$('sound').title=save.mute?'开启声音':'静音';audio.init()}
for(let k of ['home','gallery','shop','settings','scan','swap','asmr','idle','clean','timer']){
 let e=$(k);e.innerHTML=icon(k==='clean'?'shine':k==='timer'?'clock':k)+(k==='clean'?'洁净度':k==='timer'?'用时':e.textContent)
}
$('sound').innerHTML=icon(save.mute?'mute':'sound');$('coins').textContent=save.coins
$('sound').onclick=()=>{save.mute=!save.mute;soundButton();persist()}
$('gallery').onclick=()=>gallery();$('shop').onclick=()=>shop();$('settings').onclick=settings
$('home').onclick=()=>{byHand=false;choose(engine.next)}
$('swap').classList.toggle('on',save.auto)
$('swap').onclick=()=>{save.auto=!save.auto;byHand=false;$('swap').classList.toggle('on',save.auto);persist();say(save.auto?'洗完一道工序会自动换工具':'工具改为自己挑，橙点是建议')}
$('asmr').onclick=()=>immersion(true);$('idle').onclick=idleStart;$('exit').onclick=()=>immersion(false)
$('scan').onclick=()=>{scanAt=performance.now();scanned=true;if(!engine.done)$('hint').innerHTML=icon('scan')+'建议使用'+toolName(engine.next)+' · '+advice()}
$('finish').onclick=settle
$('tools').innerHTML=names.map((n,i)=>'<button onclick="pick('+i+')" title="'+tips[i]+'"><small>'+(i+1)+'</small>'+toolArt(i)+'<span>'+n+'</span></button>').join('')
window.addEventListener('keydown',e=>{if(idle.on){if(e.key==='Escape')idleStop();if(e.key===' '){e.preventDefault();idle.press('pause')}return}if(!engine||dlg.open)return;if(e.key==='Escape')immersion(false);if(e.key===' '){e.preventDefault();if(!engine.done){byHand=false;choose(engine.next)}}if(/^[1-8]$/.test(e.key))pick(+e.key-1)})
function coords(e){let b=fx.getBoundingClientRect();return {x:(e.clientX-b.left)*1200/b.width,y:(e.clientY-b.top)*800/b.height}}
function stroke(q,dt,dx=0,dy=0){
 let x=q.x,y=q.y
 if(engine.done&&tool!==7)return
 let hit=engine.apply(tool,x,y,save.levels,dt,dx,dy);rinsePaws(tool,x,y);wakeCat(tool,x,y)
 if(hit)onHit(tool,hit)
 if(hit)audio.contact(tool,x,hit)
 else if(engine.raw>3&&drag!==null){let hint=icon('bulb')+(engine.soaking?.length&&tool===5?'泡沫正在化油，再等一下':'清水冲不动油渍，直接盖泡沫');if(hint!==lastHint)$('hint').innerHTML=lastHint=hint}
 else if(engine.blocked&&drag!==null){let hint=icon('bulb')+'泥块挡住了，先用刮泥铲铲开';if(hint!==lastHint)$('hint').innerHTML=lastHint=hint}
 if(tool<7)streak(hit,x,y)
 if(tool===6&&hit){wave+=engine.swept;if(wave>=engine.deep*.2)award(12)}
 // The more dirt comes off, the more flies about.
 let force=Math.min(1,hit/90)
 if((hit||[2,3,5].includes(tool))&&engine.fx.length<240)for(let i=0;i<6+force*9;i++){
 let a=Math.random()*6.28,v=(2+Math.random()*7)*(1+force*.8),big=tool===0||tool===5&&hit
 engine.fx.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a),life:1,d:big&&force>.3?.034:0,t:tool===2&&engine.hose?3:tool,r:(1+Math.random()*6)*(1+force*.6),a})
 }
 let trail=TRAILS[save.use.trail]
 if(trail&&hit&&Math.random()<.22)engine.fx.push({x:x+Math.random()*120-60,y,vx:Math.random()*6-3,vy:-3-Math.random()*3,life:1,d:.018,t:10,r:30+Math.random()*16,a:Math.random()-.5,g:trail.marks[Math.random()*trail.marks.length|0],c:trail.colors[Math.random()*trail.colors.length|0]})
}
// Steady contact with real dirt builds a streak that adds sparks. Pausing only lets it settle back.
function streak(hit,x,y){
 let now=performance.now()
 if(now-hitAt>2500){combo=0;step=-1}
 if(!hit)return
 hitAt=now;combo+=hit
 if(combo<60||now-noteAt<150)return
 combo=0;noteAt=now;step=step>=14?10:step+1
 if(drag!==null&&step%3===2)navigator.vibrate?.(6)
 if(step>4)for(let i=0;i<3;i++)engine.fx.push({x:x+Math.random()*120-60,y:y+Math.random()*80-40,vx:0,vy:-2.5,life:1,t:8,r:3+Math.random()*4})
}
fx.onpointerdown=e=>{
 if(idle.on)return
 if(drag!==null||!e.isPrimary||e.button!==0)return
 if(tapRug(coords(e)))return
 drag=e.pointerId;fx.setPointerCapture(drag);started||=performance.now();audio.play(tool)
 pos=last=coords(e);wave=0;stroke(pos,.055)
 pressAt=performance.now();pressPos=pos;if(engine.done&&fun.alive)fun.alive=null;document.body.classList.add('using')
}
fx.onpointermove=e=>{
 if(idle.on||!e.isPrimary)return
 pos=coords(e)
 if(drag!==e.pointerId)return
 let n=Math.ceil(Math.hypot(pos.x-last.x,pos.y-last.y)/26)
 for(let i=1;i<=n;i++)stroke({x:last.x+(pos.x-last.x)*i/n,y:last.y+(pos.y-last.y)*i/n},.034,(pos.x-last.x)/n,(pos.y-last.y)/n)
 last=pos
}
function end(e){
 if(drag===null||e.pointerId!==undefined&&e.pointerId!==drag)return
 drag=null;engine.ball=null;audio.stop();engine.dirty=true;engine.draw();hud()
 liftAt=performance.now();if(!engine.done)fun.longest=Math.max(fun.longest,(liftAt-pressAt)/1000)
 document.body.classList.remove('using')
 if(e.pointerType==='touch')pos=null
 let next=engine.next
 if(engine.done&&tool===7)$('hint').innerHTML=icon('shine')+'绒毛已梳顺，随时可以验货'
 else if(engine.done){let keep=$('hint').innerHTML;choose(7);$('hint').innerHTML=keep}
 if(!engine.done&&next!==tool){
 if(performance.now()-hintHold>1200)$('hint').innerHTML=icon('bulb')+'建议使用'+toolName(next)+' · '+advice()
 if(byHand&&!engine.count[tool])byHand=false
 if(pure||save.auto&&!byHand){choose(next);pointOut();$('hint').innerHTML=icon('bulb')+advice()}
 else Array.from($('tools').children).forEach((b,j)=>b.classList.toggle('next',j===next))
 }
}
fx.onlostpointercapture=fx.onpointerup=fx.onpointercancel=end
fx.onpointerleave=()=>{if(drag===null)pos=null}
window.addEventListener('blur',end)
function circle(x,y,r,col,g=ctx){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
// Drops, crumbs and bubbles. k is the time step in sixtieths of a second.
function drawSpecks(g,k=1){
 for(let p of engine.fx){
 p.life-=(p.d||.047)*k;p.x+=p.vx*k;p.y+=p.vy*k;if(!p.t)p.vy+=.7*k
 if(p.t===9){p.vx*=.95;p.vy=p.vy*.95+.45;p.a+=.16}
 let a=p.t===1?1-p.life:1,tint=WATERS[save.use.water]
 if(p.t===9||p.t===0||p.t===10){
 g.save();g.globalAlpha=Math.max(0,Math.min(1,p.life*2.5));g.translate(p.x,p.y);g.rotate(p.a||0)
 if(p.t===10){g.fillStyle=p.c;g.strokeStyle='#4a2d1480';g.lineWidth=3;g.font=p.r+'px serif';g.textAlign='center';g.strokeText(p.g,0,0);g.fillText(p.g,0,0)}
 else{g.fillStyle=p.c||(p.r>5?'#6f4426':'#9a6a3c');g.fillRect(-p.r*.7,-p.r*.45,p.r*1.4,p.r*(p.t?.8*Math.abs(Math.cos(p.a*2))+.1:1))}
 g.restore();continue
 }
 if(p.t===5){
 g.globalAlpha=Math.max(0,p.life);g.strokeStyle=fun.hot?'#ffe9ac':tint?tint.drop:'#deffff';g.lineWidth=Math.max(1.5,p.r*.8);g.lineCap='round';g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*1.5,p.y-p.vy*1.5);g.stroke();continue
 }
 g.globalAlpha=p.life>0?p.life:0;circle(p.x+p.vx*(21-42*a)*(p.t===1),p.y+p.vy*(21-42*a)*(p.t===1),p.r,['#82502c','#ccb58a','#b8eafa','white','#d9b496','#deffff','#b9864b','#ffe9ac','#ffe38a'][fun.hot?7:p.t])
 }g.globalAlpha=1;engine.fx=engine.fx.filter(p=>p.life>0)
}
// The painted tool seen from above, handle towards the viewer. Wide heads are scaled to the reach, nozzles keep their size.
function drawHeld(g,now,m,tool,x,y,r,active,size){
 let flat=[0,5,6,7].includes(tool),jet=tool===2||tool===3||tool===5,w=tool===4||!jet?r*2:96,h=w*m.naturalHeight/m.naturalWidth,reach=tool===5?118:r*.8
 g.save();g.translate(x,y);g.scale(size,size)
 if(!active){g.strokeStyle='#fffce2b0';g.lineWidth=3;g.setLineDash([9,7]);g.beginPath();if(flat)g.rect(-r,-r*.38,r*2,r*.76);else g.arc(0,0,r,0,7);if(!idle.on)g.stroke();g.globalAlpha=idle.on?.96:.62}
 if(active&&jet){
 let tint=WATERS[save.use.water],f=g.createLinearGradient(0,-r*.3,0,reach),c=tool===3?'255,255,255':fun.hot?'255,217,92':'214,243,255'
 f.addColorStop(0,'rgba('+c+',.12)');f.addColorStop(1,'rgba('+c+',.75)');g.fillStyle=tool===5&&!fun.hot&&tint?tint.jet:f
 g.beginPath();if(flat){g.moveTo(-r,-6);g.lineTo(r,-6);g.lineTo(7,reach);g.lineTo(-7,reach)}else{g.moveTo(-9,reach);g.lineTo(-r*.8,0);g.arc(0,0,r*.8,3.14,6.28);g.lineTo(9,reach)}g.fill()
 g.strokeStyle='rgba(255,255,255,'+(flat?.5:.4)+')';g.lineWidth=2.5;for(let i=0;i<(flat?18:10);i++){g.beginPath();g.moveTo(0,reach);g.lineTo((Math.random()*2-1)*r*(flat?1:.8),flat?-8:(Math.random()-.6)*r*.9);g.stroke()}
 if(flat){g.fillStyle='#ffffffb0';for(let i=0;i<16;i++){g.beginPath();g.ellipse((Math.random()*2-1)*r,-6+Math.random()*12,5+Math.random()*13,3+Math.random()*5,0,0,7);g.fill()}}
 }
 if(tool===6&&active)for(let i=0;i<5;i++){g.strokeStyle=i%2?'#ffffff90':'#8fb7c48a';g.lineWidth=3;g.beginPath();for(let j=-r;j<=r;j+=6)g.lineTo(j,r*.3+i*5+6*Math.sin(j*.05+now/140+i));g.stroke()}
 g.shadowColor='#2410068a';g.shadowBlur=active?10:22;g.shadowOffsetX=active?4:12;g.shadowOffsetY=active?7:24
 if(tool===4){if(active)g.rotate(now*.014);g.drawImage(m,-r,-r,r*2,r*2)}
 else{let shake=active&&(tool===5||tool===1)?Math.sin(now*.09)*1.2:0;g.drawImage(m,-w/2+shake,jet?reach-6:-r*.34,w,h)}
 let bar=tool===5&&engine.twin&&artOf('icon','cur_twin')
 // The strip sits just behind the spray and its arms end in a collar round the nozzle.
 if(bar)g.drawImage(bar,-r*1.04,r*.3,r*2.08,Math.max(70,reach+16-r*.3))
 else if(tool===5&&engine.twin){g.shadowColor='transparent';g.fillStyle='#393732';g.fillRect(-r,r*.38,r*2,11);g.fillStyle='#78bfb2';g.fillRect(-r,r*.38+10,r*2,15)}
 g.restore()
}
// Draws the tool with its working edge at x, y and a reach of r.
function drawTool(g,now,tool,x,y,r,active,size=1){
 let m=tool===5&&save.skins[1]&&artOf('icon','cur8')||artImages.icon['cur'+tool]
 if(m?.naturalWidth)return drawHeld(g,now,m,tool,x,y,r,active,size)
 g.save();g.translate(x,y)
 g.strokeStyle='#fffce2b0';g.lineWidth=3
 if(!active||![0,4,5,6].includes(tool)){
 g.setLineDash([9,7]);g.beginPath();if([0,5,6,7].includes(tool))g.rect(-r,-r*.38,r*2,r*.76);else g.arc(0,0,r,0,7);g.stroke()
 }else if(tool===4){
 g.translate(2*Math.sin(now),2*Math.cos(now));g.rotate(now*.016);circle(0,0,r,'#383b35bc',g)
 for(let i=0;i<32;i++){g.rotate(Math.PI/16);g.fillStyle='#f1ddbd';g.fillRect(r*.7,0,r*.28,9)}
 circle(0,0,r*.78,'#eca444',g);circle(0,0,r*.55,'#ad5529',g);circle(0,0,r*.38,'#ffeabc',g)
 }else if(tool===5){
 g.fillStyle=fun.hot?'#ffd95cb0':WATERS[save.use.water]?.jet||'#c9f5ff99';if(fun.hot)g.strokeStyle='#fff0a8';g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.lineTo(0,130);g.fill()
 for(let i=0;i<24;i++){g.beginPath();g.moveTo(0,130);g.lineTo(Math.random()*r*2-r,0);g.stroke()}
 g.fillStyle=save.skins[1]?'#c77b3f':'#3c4a4a';g.fillRect(-19,119,38,94)
 if(engine.twin){g.fillStyle='#393732';g.fillRect(-r,r*.38,r*2,11);g.fillStyle='#78bfb2';g.fillRect(-r,r*.38+10,r*2,15)}
 }else{
 g.fillStyle='#393732';g.fillRect(-r,-12,2*r,22);g.fillStyle=tool?'#78bfb2':'#bacbce';g.fillRect(-r,-26,2*r,24)
 g.fillStyle='#d39151';g.fillRect(-13,-135,26,115)
 if(tool===6&&(wave||idle.on&&active)){for(let i=0;i<6;i++){g.strokeStyle=i%2?'#fff4cdad':'#916437c4';g.beginPath();for(let j=-r;j<=r;j+=6)g.lineTo(j,14+i*4+7*Math.sin(j*.05+now/85));g.stroke()}}
 }
 g.restore()
}
let scanMask=null
function effects(now){
 let g=ctx,u=$('held').getContext('2d'),t=now-scanAt
 g.clearRect(0,0,1200,800);u.clearRect(0,0,1800,1800)
 if(t<3300){
 g.save();g.globalAlpha=Math.min(1,(3300-t)/600);g.lineWidth=7;g.strokeStyle='#afffff';g.beginPath();g.arc(600,400,t*1.3,0,7);g.stroke()
 // What is left to do lights up as the ring passes. The patch is worked out a few times a second.
 if(!scanMask||scanMask.at!==scanAt||now-scanMask.time>250)scanMask={at:scanAt,time:now,c:softShape(p=>engine.residue[p]&&(engine.progress>=90||engine.need(engine.next,p)),'#ffb125')}
 g.beginPath();g.arc(600,400,t*1.3,0,7);g.clip();g.globalAlpha*=.5;g.drawImage(scanMask.c,0,0,1200,800)
 g.restore()
 }
 for(let o of engine.blooms)if(o.at){
 g.save();g.globalAlpha=Math.max(0,1-o.r/34)*.8;g.lineWidth=9;g.strokeStyle='#fff3b8';g.beginPath();g.arc(o.x*10,o.y*10,o.r*10,0,7);g.stroke();g.restore()
 }
 if(!started){
 let {x,y}=engine.starter,k=(now%1600)/1600
 g.save();g.strokeStyle='#ffe9a0';g.lineWidth=5;g.globalAlpha=.9;g.beginPath();g.arc(x*10,y*10,78,0,7);g.stroke()
 g.globalAlpha=1-k;g.beginPath();g.arc(x*10,y*10,78+k*55,0,7);g.stroke();g.restore()
 }
 if(spark&&now-spark<1800){for(let i=0;i<50;i++){g.fillStyle='#fff5a3';g.font='36px serif';g.fillText('✦',i*263%1200,(i*99%800)-(now-spark)*.46)}}
 drawSpecks(g)
 drawFun(g,now)
 if(!pos)return
 let {x,y}=pos,r=engine.radius(tool,save.levels)
 // A press sends a ring out from where the tool touched down.
 let kp=(now-pressAt)/420
 if(kp<1&&pressPos){g.save();g.globalAlpha=(1-kp)*.85;g.lineWidth=6*(1-kp)+1;g.strokeStyle='#fffbe0';g.beginPath();g.arc(pressPos.x,pressPos.y,r*(.55+kp*.75),0,7);g.stroke();g.restore()}
 // The tool has the canvas with a margin that the idle mode uses too, so it hangs over the edge of the rug instead of being cut there.
 // Far outside it stops, just before it would run out of that margin.
 let hx=Math.max(r-290,Math.min(1490-r,x)),hy=Math.max(-180,Math.min(930,y))
 u.save();u.translate(300,300)
 u.save();u.translate(hx,hy);toolMotion(u,now);u.translate(-hx,-hy)
 drawTool(u,now,tool,hx,hy,r,drag!==null)
 u.restore()
 if(lens){
 let g=u,a=x>880?x-165:x+165,v=Math.min(682,Math.max(118,y))
 g.save();g.beginPath();g.arc(a,v,105,0,7);g.clip();g.fillStyle='#f0deb8';g.fillRect(a-106,v-106,212,212);g.drawImage($('rug'),(x-50)*RUG_FINE,(y-50)*RUG_FINE,100*RUG_FINE,100*RUG_FINE,a-105,v-105,210,210);g.lineWidth=12;g.strokeStyle='#fff9df';g.stroke();g.restore()
 }
 u.restore()
}
// Swapping tools pops the new one in with a swing; pressing dips it onto the rug, lifting bounces it back.
const calmMotion=matchMedia('(prefers-reduced-motion: reduce)')
function toolMotion(g,now){
 let s=1,a=0,ks=(now-toolAt)/300,kp=(now-pressAt)/190,kl=(now-liftAt)/240
 if(ks<1){let b=1+2.7*(ks-1)**3+1.7*(ks-1)**2;s*=.55+.45*b;a+=-.45*(1-ks)**2*Math.cos(ks*9);g.globalAlpha=Math.min(1,.35+ks*1.3)}
 if(kp<1)s*=1-.13*Math.sin(kp*Math.PI)
 if(kl<1&&drag===null)s*=1+.07*Math.sin(kl*Math.PI)
 if(calmMotion.matches)return
 g.rotate(a);g.scale(s,s)
}
function toolMoving(now){return now-toolAt<320||now-pressAt<440||now-liftAt<260}
let prev=0,redraw=true
let previousPos,previousLens,previousTool
function frame(now){
 if(idle.on){idle.frame(now);prev=now;return requestAnimationFrame(frame)}
 if(!dlg.open){
 if(drag!==null)stroke(pos,Math.min(.05,(now-prev)/1000))
 let dt=Math.min(.1,(now-prev)/1000)
 if(started&&!paid)engine.tick(dt)
 if(!paid)tickFun(dt)
 engine.spread(now)
 if(engine.dirty){engine.draw(now);hud()}
 let value=clock(seconds());if($('elapsed').textContent!==value)$('elapsed').textContent=value
 let animate=funBusy()||drag!==null||!started||engine.blooms.length||engine.fx.length||now-scanAt<3400||spark&&now-spark<1900||pos!==previousPos||lens!==previousLens||tool!==previousTool||toolMoving(now)
 if(animate||redraw)effects(now)
 previousLens=lens;previousPos=pos;previousTool=tool;redraw=animate
 }
 prev=now;requestAnimationFrame(frame)
}
// Resume a rug that was already taken, otherwise open the market. Newcomers start with the neighbour's rug.
function boot(){
 if(save.due){let due=save.due;save.coins+=due;whenBooted(()=>notifyUser('上一单的工费已到账　✦ +'+due));save.due=0;persist()}
 let fromStall=save.job
 begin(save.job||newJob(drawOrder().id,0,0))
 if(fromStall)return whenBooted(()=>notifyUser('继续洗上次那块毯子'))
 if(save.total){paid=true;whenBooted(market)}else{save.job=job;persist()}
}
// Patterns and pictures must be ready first: washing draws them at once.
artReady.then(()=>{workshop();boot();requestAnimationFrame(frame);artBootDone();audio.warm()})
