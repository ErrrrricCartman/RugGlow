// When a legend is clean it moves for a few seconds. Parts of its own picture turn, sway or light up, and end where they began.
// spin: centre x, y, radius, turns. sway: x, y, width, height, how far. glow: x, y, radius. bits: what drifts across.
const ALIVE_TIME=6.5
const ALIVE={
 37:{say:'两条锦鲤绕着池心游了一圈',spin:[[597,403,322,1]],bits:['❀','#ffd7e0']},
 41:{say:'红宝石花一层一层转了起来',spin:[[600,400,280,1],[600,400,170,-1],[600,400,88,1]],glow:[[600,400,120]]},
 42:{say:'孔雀抖开了尾屏',fan:[600,400,345],glow:[[600,330,150]]},
 43:{say:'飞天动了动衣袖，藻井转了一格',spin:[[597,397,104,1]],sway:[[70,60,330,250,9],[800,60,330,250,-9],[70,490,330,250,-9],[800,490,330,250,9]],bits:['✿','#ffe3b8']},
 44:{say:'金穹缓缓转动，像有人推开了天窗',spin:[[597,372,300,1],[597,372,172,-1]],glow:[[597,372,240]]},
 45:{say:'圣环亮了一圈',spin:[[603,365,222,1],[603,365,120,-1]],glow:[[603,365,250]]},
 46:{say:'星盘转了一圈，有颗流星过去了',spin:[[597,365,246,1],[597,365,176,-1]],bits:['★','#ffe9a0'],star:true},
 47:{say:'龙珠亮了，云和浪都动了起来',sway:[[60,500,1080,210,14],[60,90,300,390,-10],[840,90,300,390,10]],glow:[[597,365,130],[597,365,60]]},
 48:{say:'曼陀罗一瓣一瓣地开合',spin:[[600,397,318,1],[600,397,196,-1],[600,397,92,1]],bits:['❀','#ffc2dd']},
 49:{say:'风吹过树冠，花落了几朵',sway:[[190,95,820,300,9]],bits:['✿','#fff1c9'],glow:[[600,560,120]]},
 50:{say:'花园醒了。这座花园真的不会凋谢',spin:[[597,397,112,1]],sway:[[110,110,410,200,7],[680,110,410,200,-7],[110,480,410,200,-7],[680,480,410,200,7]],bits:['❀','#ffd0d8'],glow:[[597,397,200]]}
}
function wakeUp(){
 let a=ALIVE[engine.id];if(!a)return
 fun.alive={a,at:-.9,parts:null,bits:Array.from({length:a.bits?26:0},()=>({x:Math.random()*1300-50,y:-60-Math.random()*620,v:90+Math.random()*90,s:Math.random()*6.28,z:24+Math.random()*24}))}
}
// A soft-edged piece of the clean rug.
function alivePart(x,y,w,h,round){
 let c=document.createElement('canvas'),g=c.getContext('2d'),src=engine.cleanLayer,k=src.width/1200;c.width=w;c.height=h
 g.drawImage(src,x*k,y*k,w*k,h*k,0,0,w,h);g.globalCompositeOperation='destination-in'
 if(round){let r=w/2,b=g.createRadialGradient(r,r,r*.93,r,r,r);b.addColorStop(0,'#000');b.addColorStop(1,'#0000');g.fillStyle=b;g.fillRect(0,0,w,h)}
 else for(let v of [0,1]){let b=v?g.createLinearGradient(0,0,0,h):g.createLinearGradient(0,0,w,0);b.addColorStop(0,'#0000');b.addColorStop(.18,'#000');b.addColorStop(.82,'#000');b.addColorStop(1,'#0000');g.fillStyle=b;g.fillRect(0,0,w,h)}
 return c
}
function drawAlive(g){
 let o=fun.alive;if(!o||o.at<0)return
 let {a}=o,k=o.at/ALIVE_TIME,e=k*k*(3-2*k),swell=Math.sin(Math.PI*k),still=calm
 o.parts||={spin:(a.spin||[]).map(([x,y,r])=>alivePart(x-r,y-r,r*2,r*2,true)),sway:(a.sway||[]).map(([x,y,w,h])=>alivePart(x,y,w,h))}
 if(!still){
 a.sway?.forEach(([x,y,w,h,d],i)=>{let t=o.at*2.1+i;g.globalAlpha=Math.min(1,swell*3);g.drawImage(o.parts.sway[i],x+Math.sin(t)*d*swell,y+Math.cos(t*.8)*Math.abs(d)*.5*swell)})
 g.globalAlpha=1
 a.spin?.forEach(([x,y,r,n],i)=>{g.save();g.translate(x,y);g.rotate(e*n*Math.PI*2);g.drawImage(o.parts.spin[i],-r,-r);g.restore()})
 }
 g.save();g.globalCompositeOperation='lighter'
 // The fan opens from the bottom to both sides.
 if(a.fan){let [x,y,r]=a.fan,open=Math.min(1,k*1.8)*2.1;g.save();g.globalAlpha=.5*swell;g.beginPath();g.moveTo(x,y+90);g.arc(x,y+30,r,-1.57-open,-1.57+open);g.closePath();g.clip();g.drawImage(engine.cleanLayer,0,0,1200,800);g.restore()
 for(let i=-6;i<7;i++)for(let q of [.62,.85]){let t=-1.57+i*.31,s=Math.max(0,Math.sin(o.at*3-Math.abs(i)*.45));if(Math.abs(i*.31)>open||!s)continue;let u=x+Math.cos(t)*r*q,v=y+30+Math.sin(t)*r*q,b=g.createRadialGradient(u,v,0,u,v,34);b.addColorStop(0,'rgba(150,240,220,'+.6*s*swell+')');b.addColorStop(1,'#0000');g.fillStyle=b;g.fillRect(u-34,v-34,68,68)}}
 a.glow?.forEach(([x,y,r],i)=>{let s=swell*(.42+.2*Math.sin(o.at*4+i)),b=g.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,'rgba(255,214,120,'+s+')');b.addColorStop(1,'rgba(255,180,60,0)');g.fillStyle=b;g.fillRect(x-r,y-r,r*2,r*2)})
 g.restore()
 if(a.star&&!still&&k>.45&&k<.62){let t=(k-.45)/.17,x=180+t*820,y=90+t*260,b=g.createLinearGradient(x-190,y-60,x,y);b.addColorStop(0,'#fff0');b.addColorStop(1,'#fffbe0');g.strokeStyle=b;g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x-190,y-60);g.lineTo(x,y);g.stroke()}
 if(!still)for(let b of o.bits){let y=b.y+o.at*b.v*1.7;if(y<-30)continue;g.save();g.globalAlpha=Math.min(1,swell*2);g.translate(b.x+Math.sin(o.at*1.6+b.s)*38,y);g.rotate(Math.sin(o.at+b.s));g.fillStyle=a.bits[1];g.strokeStyle='#4a2d1466';g.lineWidth=2;g.font=b.z+'px serif';g.textAlign='center';g.strokeText(a.bits[0],0,0);g.fillText(a.bits[0],0,0);g.restore()}
}
