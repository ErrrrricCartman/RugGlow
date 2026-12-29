// Idle mode: a little cleaner washes the rug in long, even strokes while soft music plays.
// It starts on the rug on the table, which the player can take over at any moment. After that it washes rugs from the album, which pay nothing.
// Reach of each tool while idling. Narrower than by hand, so the strokes stay long and their edges easy to follow.
const IDLE_REACH=[96,104,132,122,112,84,112,122]
// Canvas units per second, and how much of a tool's width the next lane moves on.
const IDLE_PACE=[300,330,440,360,205,245,262,400],IDLE_STEP=[.86,.74,.74,.72,.72,.87,.88,.85]
const IDLE_WORDS=['铲开泥块','吸走浮灰','慢慢打湿','铺上泡沫','打着圈刷','一道一道冲干净','推走积水','理顺绒毛']
const TALL=[0,5,6,7],IDLE_REST=1.35

// Decides where the tool is at any moment. It knows nothing about the screen, so sim.cjs can run it too.
class IdleHand{
 constructor(engine){
 this.e=engine;this.phase=-1;this.tool=0;this.x=600;this.y=-160;this.down=false;this.lanes=[];this.rest=.6;this.hit=0;this.turn=0;this.time=0;this.over=false
 // Album rugs hide nothing. A customer's rug keeps its finds, and its own reach comes back when the player takes over.
 engine.radius=t=>IDLE_REACH[t];if(engine.calm)engine.finds=[]
 this.next()
 }
 // Lanes cover the whole rug. Mud and dust lie in patches, so their lanes only run where there is something to pick up.
 plan(t){
 let e=this.e,R=IDLE_REACH[t],tall=TALL.includes(t),side=tall?1200:800,n=Math.ceil(side/(2*R*IDLE_STEP[t])),out=[]
 for(let i=0;i<n;i++){
 let c=side*(i+.5)/n,from=-50,to=tall?812:1250
 if(t<2){
 let lo=1e9,hi=-1
 for(let p=0;p<e.cells;p++)if(e.need(t,p)){let x=p%120*10+5,y=(p/120|0)*10+5;if(Math.abs((tall?x:y)-c)<side/n*.5+8){let v=tall?y:x;lo=Math.min(lo,v);hi=Math.max(hi,v)}}
 if(hi<0)continue
 from=Math.max(from,lo-70);to=Math.min(to,hi+70)
 }
 // Scraper, squeegee and nap brush are always pulled towards the viewer. The rest goes back and forth.
 if(![0,6,7].includes(t)&&out.length%2)[from,to]=[to,from]
 out.push(tall?{x0:c,y0:from,x1:c,y1:to}:{x0:from,y0:c,x1:to,y1:c})
 }
 return out
 }
 next(){
 let e=this.e
 if(this.phase>=0)this.finish(this.phase)
 for(this.phase++;this.phase<7;this.phase++){
 e.stats();if(!e.count[this.phase])continue
 this.tool=this.phase;this.lanes=this.plan(this.tool);if(this.lanes.length){this.pick();return}
 this.finish(this.phase)
 }
 if(this.phase===7){e.hold=false;e.dirty=true;e.stats();this.tool=7;this.lanes=this.plan(7);this.pick();return}
 this.over=true;this.down=false
 }
 // A change of tool. The pause is long enough for the cleaner to turn round and show the new one.
 pick(){this.down=false;this.rest=IDLE_REST;this.aim();this.hopTime=1}
 aim(){let l=this.lane=this.lanes.shift();this.from={x:this.x,y:this.y};this.hop=0;this.hopTime=Math.max(.4,Math.min(.85,Math.hypot(l.x0-this.x,l.y0-this.y)/1250));this.run=0}
 // Whatever a pass left behind is settled here, so a rug always gets done.
 finish(t){
 let e=this.e;e.auto=true
 for(let k=0;k<6;k++)for(let p=0;p<e.cells;p++)if(e.need(t,p)){if(t===4||t===3)e.soak[p]=9;e.act(t,p,1)}
 if(t===4)for(let p=0;p<e.cells;p++)if(e.stain[p]&&e.loose[p]<1)e.loose[p]=e.mud[p]=1
 if(t<2)for(let c of e.slabs)c.off=true
 if(t===1)e.clumps=[]
 e.auto=false;e.ball=null;e.touch(t)
 }
 // Moves on by dt seconds of washing time. Returns true while the tool touches the rug.
 step(dt){
 if(this.over)return false
 this.time+=dt;this.hit=0
 if(this.rest>0){this.rest-=dt;return false}
 let l=this.lane,t=this.tool
 if(this.hop<1){
 this.hop=Math.min(1,this.hop+dt/this.hopTime);let k=this.hop*this.hop*(3-2*this.hop)
 this.x=this.from.x+(l.x0-this.from.x)*k;this.y=this.from.y+(l.y0-this.from.y)*k;this.down=false
 return false
 }
 this.down=true
 let L=Math.hypot(l.x1-l.x0,l.y1-l.y0),ease=Math.min(1,.35+this.run/90,.35+(L-this.run)/90),go=Math.min(L-this.run,IDLE_PACE[t]*ease*dt)
 let n=Math.max(1,Math.ceil(Math.max(go,t===4?dt*300:0)/22))
 for(let i=0;i<n;i++){
 this.run+=go/n
 let x=l.x0+(l.x1-l.x0)*this.run/L,y=l.y0+(l.y1-l.y0)*this.run/L
 // The brush draws slow circles, the nozzles sway a little.
 if(t===4){this.turn+=dt/n*5.6;x+=Math.cos(this.turn)*38;y+=Math.sin(this.turn)*38}
 else if(t===2||t===3){this.turn+=dt/n*3.2;y+=Math.sin(this.turn)*20}
 let dx=x-this.x,dy=y-this.y;this.x=x;this.y=y
 this.hit+=this.e.apply(t,x,y,[0,0,0,0],dt/n,dx,dy)
 }
 if(this.run>=L-.01){this.down=false;if(this.lanes.length)this.aim();else this.next()}
 return true
 }
}

// Everything below needs the page.
const idle={on:false}
const IDLE_SPEEDS=[['慢',.7],['适中',1],['快',1.7]]
// Rugs from the album only, so the blind box keeps its surprises. A young album is filled up with common ones.
function idlePool(){
 let own=RUGS.filter(r=>save.records[r.id]),left=RUGS.filter(r=>!save.records[r.id]&&!r.tier)
 return own.length<6?[...own,...left.slice(0,6-own.length)]:own
}
function idlePick(){
 let pool=idlePool().filter(r=>!idle.seen.includes(r.id))
 if(!pool.length){let last=idle.seen.at(-1);idle.seen=[];pool=idlePool().filter(r=>r.id!==last)}
 let r=pool[Math.random()*pool.length|0]||idlePool()[0];idle.seen.push(r.id);return r
}
function idleLoad(){
 idle.release();let r=idlePick();idle.rug=r
 idle.drop();$('mat').classList.remove('away');engine=new DirtEngine(r.id,Math.random()*4294967296|0,Math.random()<.35?[0,1]:[0],true)
 engine.foamTint=FOAMS[save.use.foam]||null;engine.rainbow=save.skins[0];engine.changed.add('foam');engine.dirty=true
 dyeFringe(r.id);idle.ready()
}
// Washes the customer's rug that lies on the table, exactly as the player left it.
function idleTakeJob(){
 // Its clock keeps running: the time it shows is how long the rug took, cleaner included.
 idle.job=true;idle.rug=order;engine.ball=null;started||=performance.now();idle.ready()
}
idle.ready=()=>{
 idle.hand=new IdleHand(engine);idle.stage='wash';idle.at=0;idle.sounding=-1;idle.fade=1
 Object.assign(worker,{x:640,y:600,turn:1,show:-1,side:0})
 $('idleName').innerHTML='';$('idleName').className=''
 if(!idle.job)$('gleam').className=''
}
// Gives the customer's rug back its normal reach.
idle.release=()=>{if(idle.job){delete idle.kept.engine.radius;idle.kept.engine.auto=false;idle.job=false}}
// Canvases of a finished rug are emptied at once. Phones run out of canvas memory long before the browser tidies up.
idle.drop=()=>{
 if(!engine||engine===idle.kept?.engine)return
 for(let c of [...Object.values(engine.textures),...engine.masks.flatMap(o=>[o.l,o.m]),engine.wetSoil,engine.cleanLayer])if(c)c.width=c.height=0
}
function idleStart(){
 if(idle.on||!engine)return
 end({});let market=panel==='market'
 // The rug in hand waits exactly as it is, unless its wash is already settled and the market is open.
 // The rug on the table is washed first if it still needs it. Otherwise it waits exactly as it is, unless the market is open.
 let mine=!paid&&!engine.done&&engine.progress<95
 idle.kept={engine,pos,tool,lens,market,mine,at:performance.now()}
 if(dlg.open){closeDeal(false);panel='';document.body.append($('toast'));dlg.close()}
 idle.on=true;idle.seen=[];idle.stop=false;idle.awake=performance.now();pos=null;lens=false
 fun.sweeps=[];fun.floats=[]
 document.body.classList.add('idle');idle.bar();audio.init();audio.soft=.8;audio.power=1
 if(mine)idleTakeJob();else idleLoad()
 music.play();idle.lock()
}
function idleStop(){
 if(!idle.on)return
 let k=idle.kept,away=performance.now()-k.at,mine=idle.job
 idle.release();idle.drop();idle.on=false;audio.stop();audio.soft=1;music.stop();idle.wake?.release().catch(()=>{});idle.wake=null
 document.body.classList.remove('idle','controls');$('mat').classList.remove('away');$('idleName').className=''
 engine=k.engine;pos=null;tool=k.tool;lens=k.lens;if(started&&!finished&&!mine)started+=away
 engine.changed=new Set(engine.layers);engine.dirty=true;redraw=true
 // Taking over: the hand picks up the tool the rug needs next, right where the cleaner stopped.
 if(mine){byHand=false;choose(engine.done?7:engine.next);hud()}else $('gleam').className=''
 if(paid)k.market?market():nextJob()
}
idle.lock=()=>{navigator.wakeLock?.request('screen').then(w=>{if(idle.on)idle.wake=w;else w.release()}).catch(()=>{})}
// Controls show up on any touch or mouse move and fade again after three seconds.
idle.poke=()=>{idle.awake=performance.now();document.body.classList.add('controls')}
idle.bar=()=>{
 let on=k=>save.idle[k]&&!save.mute
 $('idleBar').innerHTML='<button data-k="music" class="'+(on('music')?'on':'')+'" aria-pressed="'+on('music')+'">音乐</button><button data-k="wash" class="'+(on('wash')?'on':'')+'" aria-pressed="'+on('wash')+'">清洗声</button><button data-k="speed">速度 '+IDLE_SPEEDS[save.idle.speed][0]+'</button><button data-k="pause">'+(idle.stop?'继续':'暂停')+'</button><button data-k="skip">下一张</button><button data-k="exit">退出</button>'
 for(let b of $('idleBar').children)b.onclick=()=>idle.press(b.dataset.k)
}
idle.press=k=>{
 idle.poke()
 if(k==='exit')return idleStop()
 if(k==='skip'){if(idle.stage!=='leave')idle.leave()}
 if(k==='pause')idle.stop=!idle.stop
 if(k==='speed')save.idle.speed=(save.idle.speed+1)%IDLE_SPEEDS.length
 if(k==='music'||k==='wash'){
 // With everything muted, pressing one of them brings only that one back.
 if(save.mute){save.mute=false;save.idle={...save.idle,music:k==='music',wash:k==='wash'};soundButton()}else save.idle[k]=!save.idle[k]
 }
 persist();idle.sounding=-1;idle.sync();idle.bar()
}
// Music and tool sound follow the switches, a pause and the page being hidden.
idle.sync=()=>{
 if(!idle.on)return
 let quiet=idle.stop||document.hidden||save.mute
 quiet||!save.idle.music?music.hush():music.play()
 if(quiet||!save.idle.wash){audio.stop();idle.sounding=-1}
}
idle.leave=()=>{idle.stage='leave';$('mat').classList.add('away');idle.at=0;audio.stop();idle.sounding=-1}
// Little drops and crumbs, calmer than in the game.
idle.sprinkle=(t,x,y,hit,dt)=>{
 if(calm||t>5||!t&&!hit||engine.fx.length>150)return
 let R=IDLE_REACH[t];idle.due=(idle.due||0)+dt*(t===5?110:hit?46:18)
 for(;idle.due>1;idle.due--){
 let a=Math.random()*6.28,v=1.2+Math.random()*(t===5?5:2.6),u=(Math.random()*2-1)*R*.9,flat=TALL.includes(t)
 engine.fx.push({x:x+(flat?u:Math.cos(a)*R*.7),y:y+(flat?(Math.random()-.5)*40:Math.sin(a)*R*.7),vx:Math.cos(a)*v,vy:Math.sin(a)*v-(t===5?1.5:0),life:1,d:.03,t,r:1+Math.random()*(t===3?7:4),a})
 }
}
idle.frame=now=>{
 let real=Math.min(.05,(now-idle.last)/1000||0),dt=real*IDLE_SPEEDS[save.idle.speed][1];idle.last=now
 if(idle.awake&&now-idle.awake>3000&&!idle.stop){idle.awake=0;document.body.classList.remove('controls')}
 if(idle.stop)return
 let h=idle.hand,e=engine;idle.at+=real
 if(idle.stage==='wash'){
 let wet=h.step(dt);if(wet)idle.sprinkle(h.tool,h.x,h.y,h.hit,dt);if(wet&&idle.job)helped=true
 if(wet&&save.idle.wash&&!save.mute){if(idle.sounding!==h.tool){idle.sounding=h.tool;audio.play(h.tool)}if(h.hit&&h.tool<2)audio.contact(h.tool,h.x,h.hit*.5)}
 else if(idle.sounding>=0){idle.sounding=-1;audio.stop()}
 if(h.over){idle.stage='show';idle.at=0;idle.sounding=-1;audio.stop();$('gleam').className='flash';let r=idle.rug
 $('idleName').innerHTML='<small>'+tiers[r.tier]+'</small><b>'+r.name+'</b><p>'+r.story+'</p>';$('idleName').className='show'}
 }else if(idle.stage==='show'){
 // The brushed sheen settles while the finished rug is on view.
 if(idle.fade>0){idle.fade=Math.max(0,idle.fade-real*.55);e.shine.fill(idle.fade);e.changed.add('shine');e.dirty=true}
 if(idle.at>7.5)idle.leave()
 }else if(idle.stage==='leave'&&idle.at>.95){idleLoad();idle.stage='enter'}
 else if(idle.stage==='enter'&&idle.at>1.1){idle.stage='wash';idle.at=0}
 e.tick(dt);if(idle.job)hud();else e.events.length=0;fadeFun(real);e.spread(now);if(e.dirty)e.draw(now)
 for(let s of e.sprites){s.x+=s.vx*real*40;s.y+=s.vy*real*40;s.vy+=.6*real*40;s.a+=real*1.4*Math.sign(s.vx);s.life-=real*.7}
 e.sprites=e.sprites.filter(s=>s.life>0)
 let g=ctx;g.clearRect(0,0,1200,800);drawSpecks(g,real*60);drawFun(g,now)
 // The tool has a canvas of its own (also used when washing by hand) with a margin of 300 units, so it may hang over the edge of the rug.
 // The space below is for the cleaner, who stands on the near side of the tool.
 let u=$('held').getContext('2d'),hold=show=>{if(show){drawTool(u,now,h.tool,h.x,h.y,IDLE_REACH[h.tool],h.down,1);if(h.tool===4)worker.pole(u,h)}}
 u.clearRect(0,0,1800,1800);u.save();u.translate(300,300)
 let box=$('mat').getBoundingClientRect();worker.floor=(innerHeight-box.top)*800/box.height-8
 if(worker.ready()){worker.move(real,dt,h,idle.stage);worker.draw(u,now,h,hold)}else hold(idle.stage==='wash'&&!h.over&&h.rest<=0)
 u.restore()
}
document.addEventListener('visibilitychange',()=>{if(!idle.on)return;idle.last=performance.now();idle.sync();if(!document.hidden)idle.lock()})
window.addEventListener('pointermove',()=>{if(idle.on)idle.poke()})
window.addEventListener('pointerdown',()=>{if(idle.on)idle.poke()})
