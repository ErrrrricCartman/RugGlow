// Simulated player for tuning. node sim.cjs [guided|greedy|sweep] [games per rug]
// A third argument switches machines on, for example: node sim.cjs guided 1 hose,robot,twin
// node sim.cjs idle washes all 50 rugs the way the idle mode does and reports how long that takes.
// guided follows the hints, greedy goes for the nearest dirt, sweep makes long strokes. One game per rug takes about a minute.
const fs=require('fs'),vm=require('vm'),dir=__dirname+'/',mode=process.argv[2]||'guided',N=+process.argv[3]||1,gear=(process.argv[4]||'').split(',')
const g2d=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)})
const cv=()=>({width:0,height:0,getContext:()=>g2d,cloneNode:cv,toDataURL:()=>'data:image/jpeg;base64,AA'})
Object.assign(globalThis,{console,Math,performance,Image:class{},document:{createElement:cv,querySelector:cv,addEventListener(){}},window:{addEventListener(){}},renderRug:cv,artImages:{rug:{},thumb:{},icon:{},tex:{}},artOf:()=>null,save:{found:{}},process,mode,N,gear});
for(const f of ['core/rugStory.js','core/dirtEngine.js',...mode==='idle'?['ui/idle.js']:[]])vm.runInThisContext(fs.readFileSync(dir+f,"utf8"))
vm.runInThisContext(`
DirtEngine.prototype.makeTextures=function(){this.slabPath=()=>{};return {}}
DirtEngine.prototype.draw=function(){if(!this.dirty)return;this.stats();this.settleDown();this.changed.clear();this.dirty=false}
function play(id,seed,lv){
 let s0=seed*7919+id,R=()=>((s0=Math.imul(1664525,s0)+1013904223>>>0)/4294967296),sv=Math.random;Math.random=R
 let aff=rollAffixes(id),e=new DirtEngine(id,seed*104729+id,aff),tool=(e.equip(gear.includes('hose'),gear.includes('robot'),gear.includes('twin')),0),swaps=0,path=0,hits=[0,0,0,0,0,0,0,0],strokes=0,blooms=[],fev=[],x=e.starter.x*10,y=e.starter.y*10,now=0,fh=0,perTool={}
 let drain=()=>{for(let o of e.events.splice(0)){if(o.type==='bloom')blooms.push(path)}}
 for(let k=0;k<3000&&!e.done;k++){
 e.hand=tool;e.dirty=true;e.draw(now);drain();if(e.done)break
 if(e.next!==tool){tool=e.next;swaps++;e.hand=tool}
 if(e.wait){e.tick(.5);now+=500;continue}
 // choose target: nearest dense needed area (within the region group the tool is advised for), straight stroke through it
 let r=e.radius(tool,lv),best=-1,tx=x,ty=y
 let zone=p=>mode!=='guided'||e.region[p]%3===e.group,need0=p=>tool===6&&e.furNext?e.hair[p]>0&&!e.hardDirt[p]:e.need(tool,p)
 let any=false;if(mode==='guided')for(let p=0;p<9600&&!any;p++)any=zone(p)&&need0(p);let need=p=>need0(p)&&(!any||zone(p))
 if(tool===1&&e.clumps.length){tx=e.clumps[0].x;ty=e.clumps[0].y;best=1}
 else for(let j=1;j<80;j+=2)for(let i=1;i<120;i+=2){let n=0,W=r/10-1|0,H=([0,5,6,7].includes(tool)?r*.38:r*.7)/10-.5|0;if(tool>0&&![5,6,7].includes(tool))W=W*.7|0;for(let v=-H;v<=H;v++)for(let u=-W;u<=W;u++){let a=i+u,b=j+v;if(a>=0&&a<120&&b>=0&&b<80&&need(b*120+a))n++}
 if(!n)continue;let q=n/(6+Math.hypot(i*10-x,j*10-y)/10);if(q>best){best=q;tx=i*10;ty=j*10}}
 if(best<0){e.tick(.5);now+=500;continue}
 if(mode==='sweep'){let d=R()<.5?1:-1;let A=Math.max(60,tx-260),B=Math.min(1140,tx+260);tx=d>0?B:A;let sx=d>0?A:B;path+=Math.hypot(sx-x,ty-y);x=sx;y=ty}
 let L=Math.hypot(tx-x,ty-y),n=Math.max(1,Math.ceil(L/26)),dx=(tx-x)/n,dy=(ty-y)/n
 for(let i=1;i<=n;i++){x+=dx;y+=dy;let h=e.apply(tool,x,y,lv,.034,dx,dy);hits[tool]+=h}
 for(let i=0;i<6;i++){let h=e.apply(tool,x,y,lv,.016,0,0);hits[tool]+=h}
 e.ball=null;path+=L;strokes++;let dt=.3+L/1400;e.tick(dt);now+=dt*1000+250
 }
 e.draw(now);drain();Math.random=sv
 return {id,aff,done:e.done,p:e.progress,swaps,path:path/1200,strokes,hits,sec:now/1000,blooms:blooms.map(b=>Math.round(b/path*100)),fh:hits[5]+hits[6]}
}
// node sim.cjs idle job: the cleaner on customers' rugs with all their quirks. Half way the player takes over for a while, then the cleaner goes on.
if(mode==='idle'&&process.argv[3]==='job'){
 let bad=[],n=0,lost=0
 // A fourth argument such as 2/4 runs only that share of the rugs, so several can run side by side.
 let [part,parts]=(process.argv[4]||'1/1').split('/').map(Number)
 for(let id=part;id<=50;id+=parts)for(let s=0;s<4;s++){
  let e=new DirtEngine(id,id*131+s,rollAffixes(id)),finds=e.finds.length,h=new IdleHand(e);n++
  for(let k=0;k<60*400&&!h.over&&h.time<70;k++){h.step(1/60);e.tick(1/60);e.events.length=0;if(e.dirty&&k%6===0){e.stats();e.dirty=false}}
  delete e.radius;e.auto=false
  // The player's own strokes with the next tool.
  let t=e.next,mine=e.radius(t,[0,0,0,0]);if(mine!==DirtEngine.prototype.radius.call(e,t,[0,0,0,0]))bad.push(id+' reach')
  for(let i=0;i<120;i++)e.apply(t,100+i*8,400,[0,0,0,0],.03,8,0)
  e.stats();if(e.finds.length!==finds)lost++
  h=new IdleHand(e)
  for(let k=0;k<60*900&&!h.over;k++){h.step(1/60);e.tick(1/60);e.events.length=0;if(e.dirty&&k%6===0){e.stats();e.dirty=false}}
  e.stats();if(!h.over||!e.done)bad.push(id+':'+e.aff+' '+e.progress.toFixed(1))
 }
 console.log('job rugs',n,'not done',bad.join(' ')||'none','finds lost',lost);process.exit(bad.length?1:0)
}
if(mode==='idle'){
 let list=[],bad=[]
 for(let id=1;id<=50;id++)for(let aff of N>1?[[0],[1],[2],[0,1],[0,2],[1,2]]:[id%3?[0]:[0,1]]){
 let e=new DirtEngine(id,id*7919+aff.length,aff,true),h=new IdleHand(e),left=[],phase=-1,used=new Set,work=0,hits=0
 // The share of work each pass leaves for the settling at its end shows whether the lanes really cover the rug.
 let finish=h.finish;h.finish=t=>{let n=0;for(let p=0;p<e.cells;p++)if(e.need(t,p))n++;left.push([t,n]);finish.call(h,t)}
 for(let k=0;k<60*900&&!h.over;k++){h.step(1/60);used.add(h.tool);e.tick(1/60);e.events.length=0;if(e.dirty&&k%6===0){e.stats();e.dirty=false}}
 e.stats();list.push({id,sec:h.time,left,tools:used.size});if(!h.over||!e.done)bad.push(id+':'+aff)
 }
 let s=list.map(o=>o.sec).sort((a,b)=>a-b),most=[0,1,2,3,4,5,6].map(t=>Math.max(0,...list.flatMap(o=>o.left.filter(l=>l[0]===t).map(l=>l[1]))))
 console.log('idle rugs',list.length,'not done',bad.join(' ')||'none');console.log('seconds at normal speed: min',s[0].toFixed(0),'median',s[s.length>>1].toFixed(0),'max',s.at(-1).toFixed(0));console.log('most cells left per tool, of 9600:',most.join(' '));process.exit(bad.length?1:0)
}
let med=a=>a.sort((x,y)=>x-y)[a.length>>1],out=[]
for(let id=1;id<=50;id++)for(let s=1;s<=N;s++)out.push(play(id,s,[0,0,0,0]))
for(let q of [0,1])console.log("fur",q,"swaps",med(out.filter(o=>o.aff.includes(1)==q).map(o=>o.swaps)));console.log(mode,'games',out.length,'not done',out.filter(o=>!o.done).map(o=>o.id+':'+o.p.toFixed(1)).join(' ')||'none')
for(let k of ['swaps','path','strokes','fh','sec'])console.log(k,'median',med(out.map(o=>+o[k].toFixed(1))),'p10',out.map(o=>o[k]).sort((a,b)=>a-b)[out.length*.1|0].toFixed(1),'p90',out.map(o=>o[k]).sort((a,b)=>a-b)[out.length*.9|0].toFixed(1))
console.log('bloom %',[0,1,2,3,4,5].map(i=>med(out.map(o=>o.blooms[i]??100))).join(' '))
`)
