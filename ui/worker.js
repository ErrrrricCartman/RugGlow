// The little cleaner of the idle mode: a paper puppet that holds the tool, walks behind it and waves when a rug is done.
// All pieces use the pixel grid of the full painting (1024 x 1536), so joints are given in that grid. UNIT turns it into rug units.
const UNIT=.25,WORKER={
 grip:[512,158],hip:[490,1000],neck:[495,752],
 wk_body:[204,4,580,1026],wk_legl:[270,960,224,540],wk_legr:[480,960,224,540]
}
// Heads come from another sheet: size there, and where the neck is.
const WORKER_HEADS={wk_head:[414,426,202,404],wk_side:[434,418,219,396]}
const ARM=(WORKER.hip[1]-WORKER.grip[1])*UNIT,LEG=(1490-WORKER.hip[1])*UNIT
// How far below the working edge the hands hold each tool.
const WORKER_GRIP=[.8,.8,.8,.8,0,.8,.8,.8]

const worker={x:1080,y:670,vx:0,vy:0,step:0,turn:1,face:1,side:0,swap:0,show:-1,nod:0}
worker.ready=()=>artOf('icon','wk_body')&&artOf('icon','wk_front')&&artOf('icon','wk_side')&&artOf('icon','wk_head')
// tuck runs from 0 to 1 where the screen ends below: the hands move up the handle, the back bends and the knees fold, so the feet stay in view as long as they can.
worker.tuck=0
worker.reach=(t,tuck=worker.tuck)=>{
 if(t===4)return 205-60*tuck
 let m=t===5&&save.skins[1]&&artOf('icon','cur8')||artOf('icon','cur'+t),r=IDLE_REACH[t];if(!m)return 150
 let jet=t===2||t===3||t===5,w=jet?96:r*2
 return (jet?(t===5?118:r*.8)-6:-r*.34)+w*m.naturalHeight/m.naturalWidth*(WORKER_GRIP[t]-.25*tuck)
}
// Walks after the tool. Called with the real time step and the sped up one.
worker.move=(dt,fast,h,stage)=>{
 let w=worker,busy=stage==='wash'&&!h.over&&h.rest<=.12,tx,ty,ease
 w.busy=busy
 let over=busy?h.y+worker.reach(h.tool,0)+ARM*.97+LEG-(w.floor||1e9):0;w.tuck+=(Math.max(0,Math.min(1,over/170))-w.tuck)*(1-Math.exp(-fast*8))
 if(busy){
 let reach=worker.reach(h.tool);tx=h.x;ty=h.y+reach+ARM*(.97-.25*w.tuck);ease=1-Math.exp(-fast*7)
 }else{
 // Between two tools it stays where it is. With the rug done it strolls to the corner.
 let home=stage==='show'||stage==='leave'||h.over;tx=home?1100:w.x;ty=home?672:w.y;ease=1
 if(stage==='wash'&&!h.over){let y=w.y-ARM*.97-worker.reach(h.tool);h.from={x:w.x,y};h.x=w.x;h.y=y}
 }
 let dx=(tx-w.x)*ease,dy=(ty-w.y)*ease,far=Math.hypot(dx,dy)
 if(!busy&&far>430*dt){dx*=430*dt/far;dy*=430*dt/far}
 w.x+=dx;w.y+=dy
 // Arms only reach so far: the feet catch up when the tool hurries off.
 if(busy){w.x=Math.max(tx-105,Math.min(tx+105,w.x));w.y=Math.max(ty-34,Math.min(ty+26,w.y))}
 let k=1-Math.exp(-dt*9);if(dt>0){w.vx+=(dx/dt-w.vx)*k;w.vy+=(dy/dt-w.vy)*k}
 let pace=Math.hypot(w.vx,w.vy);w.pace=pace
 w.step+=dt*Math.min(15,pace/24);w.stride=Math.min(1,pace/110)
 w.turn+=((busy?0:1)-w.turn)*(1-Math.exp(-dt*11));w.nod+=dt
 // Looks where it is going on the way across, and down at the tool otherwise.
 let across=Math.abs(w.vx)>70&&Math.abs(w.vx)>Math.abs(w.vy)*1.2;if(across){w.want=Math.sign(w.vx);w.since=w.nod}
 let look=w.nod-(w.since??-9)<.5?w.want:0
 if(look&&look!==w.face){w.side-=dt*9;if(w.side<=0){w.side=0;w.face=look}}else w.side=Math.max(0,Math.min(1,w.side+dt*(look?8:-6)))
 if(stage==='wash'&&!h.over&&h.rest>.12)w.show=h.tool;else if(busy||h.over)w.show=-1
}
worker.piece=(g,name,x,y)=>{let [a,b,w,h]=WORKER[name],m=artOf('icon',name);if(m)g.drawImage(m,(a-x)*UNIT,(b-y)*UNIT,w*UNIT,h*UNIT)}
worker.draw=(g,now,h,hold)=>{
 let w=worker,back=w.turn<.5,flip=Math.max(.06,Math.abs(1-2*w.turn)),swing=Math.sin(w.step),bob=calm?0:Math.abs(Math.cos(w.step))*6*w.stride
 g.save();g.fillStyle='#1c0f0640';g.beginPath();g.ellipse(w.x,w.y+LEG-3-(back?45*w.tuck:0),62,15,0,0,7);g.fill();g.restore()
 if(!back){
 hold(false)
 let m=artOf('icon','wk_front'),H=306,W=H*m.naturalWidth/m.naturalHeight,hop=w.stride>.15?Math.abs(swing)*11*w.stride:h.over&&!calm?Math.max(0,Math.sin(w.nod*5.2))*9:0
 let sway=calm?0:w.stride>.15?swing*.05*w.stride:Math.sin(w.nod*5.2)*.028
 g.save();g.translate(w.x,w.y+LEG-hop);g.rotate(sway);g.scale(flip,1);g.drawImage(m,-W*.5,-H,W,H)
 // The next tool pops up over the raised hand.
 let icon=w.show>=0&&artOf('icon','tool'+w.show)
 if(icon){
 let p=Math.max(0,Math.min(1,(IDLE_REST-h.rest)/.28)),s=118*(p<1?p*(1.9-.9*p):1)
 g.translate(-W*.36,-H*.93-s*.34);g.fillStyle='#fff3c466';g.beginPath();g.arc(0,0,s*.62,0,7);g.fill();g.drawImage(icon,-s/2,-s/2,s,s)
 }
 g.restore();return
 }
 let gx=h.x,gy=h.y+worker.reach(h.tool),hy=w.y-bob,len=Math.hypot(w.x-gx,hy-gy),lean=Math.atan2(gx-w.x,hy-gy),k=len/ARM
 // Legs: one lifts while the other stands, and they reach out sideways on the way across.
 let wide=Math.max(-1,Math.min(1,w.vx/260))
 for(let i=0;i<2;i++){
 let s=i?-swing:swing,x=i?590:388
 g.save();g.translate(w.x+(x-WORKER.hip[0])*UNIT,hy+bob*.5-45*w.tuck);g.rotate(-s*.3*wide);g.translate(0,-Math.max(0,s)*17*w.stride*(1-.35*Math.abs(wide)));worker.piece(g,i?'wk_legr':'wk_legl',x,WORKER.hip[1]);g.restore()
 }
 hold(true)
 g.save();g.translate(gx,gy);g.rotate(lean);g.scale(flip,k);worker.piece(g,'wk_body',...WORKER.grip);g.restore()
 // The head keeps its shape while arms and back stretch.
 let ny=(WORKER.neck[1]-WORKER.grip[1])*UNIT*k,nx=(WORKER.neck[0]-WORKER.grip[0])*UNIT,side=w.side>.5,turn=Math.abs(w.side*2-1),name=side?'wk_side':'wk_head',[W,H,cx,cy]=WORKER_HEADS[name],z=UNIT*1.2
 g.save();g.translate(gx+Math.cos(lean)*nx-Math.sin(lean)*ny,gy+Math.sin(lean)*nx+Math.cos(lean)*ny);g.rotate(lean*.45+(calm?0:Math.sin(w.nod*2.1)*.035+swing*.03*w.stride))
 g.scale(flip*(side?w.face:1)*(.82+.18*turn),1);g.drawImage(artOf('icon',name),-cx*z,-cy*z,W*z,H*z);g.restore()
}
// A round brush has no handle of its own, so it gets a pole.
worker.pole=(g,h)=>{
 let len=worker.reach(4)+26,f=g.createLinearGradient(h.x-10,0,h.x+10,0);f.addColorStop(0,'#e7a35c');f.addColorStop(.45,'#c9793a');f.addColorStop(1,'#8a4a20')
 g.save();g.shadowColor='#2410068a';g.shadowBlur=8;g.shadowOffsetX=5;g.shadowOffsetY=6;g.fillStyle=f;g.strokeStyle='#4a2815';g.lineWidth=3;g.beginPath();g.roundRect(h.x-9,h.y-8,18,len,9);g.fill();g.shadowColor='transparent';g.stroke()
 g.fillStyle='#e0a93c';g.beginPath();g.roundRect(h.x-14,h.y-16,28,34,8);g.fill();g.stroke();g.restore()
}
