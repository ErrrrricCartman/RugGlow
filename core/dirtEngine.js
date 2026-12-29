// The rules work on a 120 x 80 grid. What is shown is finer: every layer gets a mask of 600 x 400 whose outline is
// rounded off and roughened, so no edge follows the grid. Only the part that changed since the last frame is worked out again.
const softEdge={W:600,H:400,z:5}
softEdge.init=()=>{
 let {W,H}=softEdge,s=90210,r=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 let noise=size=>{
 let w=Math.ceil(W/size)+2,f=Float32Array.from({length:w*(Math.ceil(H/size)+2)},()=>r()*2-1),e=t=>t*t*(3-2*t)
 return (x,y)=>{x/=size;y/=size;let i=(y|0)*w+(x|0),a=e(x%1),b=e(y%1);return (1-b)*(f[i]*(1-a)+f[i+1]*a)+b*(f[i+w]*(1-a)+f[i+w+1]*a)}
 }
 let [ax,bx,ay,by,sx,sy]=[15,6,15,6,11,4].map(noise)
 // How far each point looks aside, in cells, streaks for brushed foam, and a field of round bubbles.
 softEdge.dx=new Float32Array(W*H);softEdge.dy=new Float32Array(W*H);softEdge.streak=new Float32Array(W*H);softEdge.bubble=new Float32Array(W*H)
 for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
 softEdge.dx[p]=ax(x,y)*.6+bx(x,y)*.35;softEdge.dy[p]=ay(x,y)*.6+by(x,y)*.35
 let u=x*.35+6+ax(x,y)*6,v=Math.max(0,Math.min(H-1,y+ay(x,y)*9));softEdge.streak[p]=sx(u,v)*.6+sy(u,v)*.6
 }
 for(let i=0;i<5200;i++){
 let u=r()*W,v=r()*H,b=2.5+r()**2.5*9
 for(let y=Math.max(0,Math.ceil(v-b));y<=Math.min(H-1,v+b);y++)for(let x=Math.max(0,Math.ceil(u-b));x<=Math.min(W-1,u+b);x++){
 let d=((x-u)**2+(y-v)**2)/(b*b);if(d<1){let p=y*W+x;softEdge.bubble[p]=Math.max(softEdge.bubble[p],Math.sqrt(1-d)*(.55+b/26))}
 }}
 for(let k of ['on','val','mud','sum','tmp'])softEdge[k]=new Float32Array(9600)
}
// Spreads a grid over its neighbours, two cells each way.
softEdge.blur=(at,out,[x0,y0,x1,y1])=>{
 let t=softEdge.tmp,X=x=>x<0?0:x>119?119:x,Y=y=>y<0?0:y>79?79:y
 for(let y=Y(y0-2);y<=Y(y1+2);y++)for(let x=x0;x<=x1;x++){let q=y*120;t[q+x]=(at(q+X(x-2))+at(q+X(x+2))+4*(at(q+X(x-1))+at(q+X(x+1)))+6*at(q+x))/16}
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)out[y*120+x]=(t[Y(y-2)*120+x]+t[Y(y+2)*120+x]+4*(t[Y(y-1)*120+x]+t[Y(y+1)*120+x])+6*t[y*120+x])/16
}
softEdge.mask=()=>{let c=document.createElement('canvas');c.width=softEdge.W;c.height=softEdge.H;return c}
// Paints the mask of field f into canvas m, for the cells of box only. Alpha is the strength; the colour only matters for foam.
softEdge.paint=(m,f,[x0,y0,x1,y1],foam)=>{
 if(!softEdge.dx)softEdge.init()
 let {W,H,z,on,val,mud,sum,dx,dy,streak,bubble}=softEdge,wide=[Math.max(0,x0-2),Math.max(0,y0-2),Math.min(119,x1+2),Math.min(79,y1+2)]
 softEdge.blur(p=>f[p]?1:0,sum,wide);softEdge.blur(p=>f[p],val,wide);if(foam)softEdge.blur(p=>f[p]?foam.mud[p]:0,mud,wide)
 // A cell never changes sides, so the last speck of dirt stays visible and a cleaned spot stays clean.
 for(let y=wide[1];y<=wide[3];y++)for(let x=wide[0];x<=wide[2];x++){let p=y*120+x;on[p]=f[p]?Math.max(.62,sum[p]):Math.min(.38,sum[p])}
 let w=(x1-x0+1)*z,h=(y1-y0+1)*z,g=m.getContext('2d'),img=g.createImageData(w,h),d=img.data,near=(a,b)=>Math.abs(a-b)<.002
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
 // Inside even areas there is nothing to work out.
 let c=cy*120+cx,flat=near(sum[c],0)||near(sum[c],1)
 for(let j=cy?-1:0;flat&&j<=(cy<79?1:0);j++)for(let i=cx?-1:0;i<=(cx<119?1:0);i++){let q=c+j*120+i;if(!near(sum[q],sum[c])||!near(val[q],val[c])){flat=false;break}}
 if(flat&&sum[c]<.5)continue
 for(let j=0;j<z;j++)for(let i=0;i<z;i++){
 let at=c,px=cx*z+i,py=cy*z+j,q=py*W+px,o=((py-y0*z)*w+px-x0*z)*4,a=f[c],u=0,rim=1
 if(!flat||foam){
 let x=(px+.5)/z-.5+dx[q],y=(py+.5)/z-.5+dy[q];x=x<0?0:x>118.999?118.999:x;y=y<0?0:y>78.999?78.999:y
 let k=(y|0)*120+(x|0),s=x%1,t=y%1,A=(1-s)*(1-t),B=s*(1-t),C=(1-s)*t,D=s*t;at=k+(s>.5?1:0)+(t>.5?120:0);let mix=g=>g[k]*A+g[k+1]*B+g[k+120]*C+g[k+121]*D
 if(!flat){
 let e=mix(on);if(foam)e+=(bubble[q]-.45)*.34
 let n=mix(sum);a=n>.001?Math.min(1,mix(val)/n)*Math.max(0,Math.min(1,(e-.5)/(foam?.08:.12)+.5)):0
 if(foam){rim=Math.max(0,Math.min(1,(e-.46)/.3));u=n>.001?mix(mud)/n:0}
 }else u=mix(mud)
 }
 if(a<=0)continue
 if(foam){
 // Brushed foam turns brown in swirls and keeps white suds. Bubbles and the rim are shaded, which gives it thickness.
 let dye=foam.dyes?.[foam.tint[at]],[sr,sg,sb]=dye||[125,158,188];if(dye)u=Math.max(u,.2)
 let suds=u*Math.max(.1,Math.min(1,.85+streak[q]*1.5-bubble[q]*.35)),lit=.84+.16*rim,b=(.9+.13*bubble[q])*lit,x=px/z,y=py/z
 let rain=foam.rainbow?Math.sin(x*.18+y*.13):0,tint=foam.foamTint
 d[o]=(255-suds*sr-Math.max(0,rain)*97)*b*(tint?tint[0]:1);d[o+1]=(255-suds*sg-Math.abs(rain)*66)*(b*.7+.3*lit)*(tint?tint[1]:1);d[o+2]=(255-suds*sb+Math.min(0,rain)*90)*(b*.5+.5*(lit*.5+.5))*(tint?tint[2]:1)
 }
 d[o+3]=255*a
 }}
 g.putImageData(img,x0*z,y0*z);return m
}
// One simulated cell represents a 10 × 10 patch of pile.
class DirtEngine {
 // calm is for the idle mode: the whole rug is soiled and nothing finishes by itself, so long strokes leave clean edges.
 constructor(id,seed,affixes=[],calm=false,mess=null){
 this.mess=mess||STORIES[id-1].mess
 this.calm=this.hold=calm
 this.affixes=affixes;this.clumps=[];this.ball=null;this.sprites=[];this.boost=1;this.surge=1;this.hand=0;this.hose=this.twin=false;this.bot=null
 this.events=[];this.blooms=[];this.peak=new Float64Array(7);this.last=null
 this.id=id;this.seed=seed;let s=seed
 this.rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 let view=document.querySelector('#rug');this.cleanLayer=renderRug(id,view.width||1200)
 // Everything is placed on a 1200 x 800 grid; the canvas itself may be finer than that.
 this.c=view.getContext('2d');this.c.setTransform((view.width||1200)/1200,0,0,(view.height||800)/800,0,0)
 this.layers=['haze','stain','wetMask','hardDirt','dust','hair','foam','water','shine']
 this.changed=new Set(this.layers);this.cells=9600; this.used=new Set;this.fx=[]
 this.fresh=new Float32Array(this.cells);this.glow=0
 for(let k of [...this.layers,'mud','loose','oil','soak']){
 this[k]=new Float32Array(this.cells)
 }
 this.layout()
 this.masks=this.layers.map(k=>{
 let l=document.createElement('canvas');l.width=1200;l.height=800
 this[k+'Layer']=l
 return {l,g:l.getContext('2d'),m:softEdge.mask(),k,shown:new Float32Array(this.cells),mud:k==='foam'?new Float32Array(this.cells):null,look:''}
 })
 this.textures=this.makeTextures();this.progress=0;this.dirty=true;this.draw(0)
 this.before=thumbnail(this.c.canvas)
 }
 // Dirt lives where it is drawn: these masks drive both the textures and the rules.
 layout(){
 let r=this.rand,N=this.cells,far=(p,c)=>Math.hypot(p%120-c.x,(p/120|0)-c.y)
 let noise=[[13,9],[6,5]].map(([size,amp])=>{
 let w=Math.ceil(120/size)+2,f=Float32Array.from({length:w*(Math.ceil(80/size)+2)},()=>r()*2-1)
 return p=>{let x=p%120/size,y=(p/120|0)/size,i=(y|0)*w+(x|0),a=x%1,b=y%1;return amp*((1-b)*(f[i]*(1-a)+f[i+1]*a)+b*(f[i+w]*(1-a)+f[i+w+1]*a))}
 })
 let field=spots=>Float32Array.from({length:N},(_,p)=>Math.max(...spots.map(c=>c.b-far(p,c)))+noise[0](p)+noise[1](p))
 let fill=(mask,score,n)=>Array.from(score.keys()).sort((a,b)=>score[b]-score[a]).slice(0,n).forEach(p=>mask[p]=1)
 // Six regions. Finishing one pays out and blooms it into full colour.
 let has=a=>this.affixes.includes(a)
 let spots=this.spots=Array.from({length:6},(_,i)=>({x:(i%3+.5+(r()-.5)*.35)*40,y:((i/3|0)+.5+(r()-.5)*.35)*40,b:14+r()*7}))
 this.region=Uint8Array.from({length:N},(_,p)=>{
 let x=p%120+noise[0](p)*.7,y=(p/120|0)+noise[1](p),d=c=>Math.hypot(x-c.x,y-c.y)
 return spots.reduce((m,c,i)=>d(c)<d(spots[m])?i:m,0)
 })
 // The story decides where the spill lies; weaker spots keep every region worth cleaning.
 let mess=this.mess.map(([kind,shape])=>({kind,at:messShape(shape,r)})),deep=field(spots)
 this.kinds=mess.map(m=>m.kind);this.dyes=this.kinds.some(k=>SUDS[k])?this.kinds.map(k=>SUDS[k]):null
 this.tint=new Uint8Array(N)
 for(let p=0;p<N;p++){
 let x=p%120,y=p/120|0,v=mess.map(m=>m.at(x,y));deep[p]-=6
 let i=v[1]>v[0]?1:0;this.tint[p]=i
 deep[p]=Math.max(deep[p],v[i]+noise[0](p)*.3+noise[1](p)*.3)
 }
 let start={x:60,y:40},low=Infinity
 for(let y=13;y<67;y+=2)for(let x=16;x<104;x+=2){let v=Math.min(40,deep[y*120+x])+Math.hypot(x-60,y-40)*.12;if(v<low){low=v;start={x,y}}}
 this.starter=start
 let place=(n,size,gap,others)=>{let a=[];for(let i=0;i<600&&a.length<n;i++){
 let c={x:12+r()*96,y:11+r()*58,R:size()}
 if(Math.hypot(c.x-start.x,c.y-start.y)>13+c.R&&[...a,...others].every(o=>Math.hypot(o.x-c.x,o.y-c.y)>o.R+c.R+gap))a.push(c)
 }return a}
 this.slabs=has(0)?place(2+(r()*3|0),()=>7+r()*2,1,[]):[]
 for(let c of this.slabs)c.edge=Array.from({length:13},()=>c.R*(.82+r()*.3)),c.wear=0
 let inSlab=(c,p)=>{let a=(Math.atan2((p/120|0)-c.y,p%120-c.x)+6.2832)%6.2832/6.2832*13,i=a|0,t=a-i;return far(p,c)<c.edge[i%13]*(1-t)+c.edge[(i+1)%13]*t}
 let blots=this.blots=has(2)?place(3+(r()*2|0),()=>5.5+r()*2.5,0,this.slabs):[]
 for(let p=0;p<N;p++){if(far(p,start)<9)deep[p]=-999;else if(blots.some(c=>far(p,c)<c.R+noise[1](p)*.2)){deep[p]=999;this.oil[p]=1}}
 fill(this.stain,deep,N*(this.calm?1:.35))
 let mud=field(Array.from({length:6},()=>({x:8+r()*104,y:7+r()*66,b:5+r()*7})))
 this.slabAt=new Uint8Array(N)
 for(let p=0;p<N;p++){
 let d=far(p,start),s=this.slabs.findIndex(c=>inSlab(c,p))
 if(s>=0){mud[p]=1000;this.slabAt[p]=s+1}
 else if(d<6.5+noise[1](p)*.25)mud[p]=999;else if(d<11||this.oil[p])mud[p]=-999
 }
 fill(this.hardDirt,mud,N*.15)
 this.scratch=new Uint8Array(N)
 this.slabs.forEach((c,i)=>c.cells=Array.from(this.slabAt.keys()).filter(p=>this.slabAt[p]===i+1))
 let loose=field(Array.from({length:5},()=>({x:r()*120,y:r()*80,b:6+r()*9})))
 this.leaves=[]
 for(let i=0;i<400&&this.leaves.length<15;i++){let c={x:4+r()*112,y:4+r()*72};if(Math.hypot(c.x-start.x,c.y-start.y)>13&&this.leaves.every(o=>Math.hypot(o.x-c.x,o.y-c.y)>8))this.leaves.push(c)}
 for(let p=0;p<N;p++){if(far(p,start)<9)loose[p]=-999;else if(this.leaves.some(c=>far(p,c)<3.6))loose[p]=999}
 fill(this.dust,loose,N*(has(1)?.08:.2))
 this.nap=r()*3.14
 if(has(1)){
 let fur=field(Array.from({length:5},()=>({x:12+r()*96,y:10+r()*60,b:8+r()*6})))
 for(let p=0;p<N;p++)if(this.dust[p]||this.hardDirt[p]||far(p,start)<9)fur[p]=-999
 fill(this.hair,fur,N*.12)
 }
 // Small things lie under mud or dust and show up once the dirt above them is gone.
 this.finds=[]
 for(let i=0,n=1+(r()<.5);i<900&&this.finds.length<n;i++){
 let c={x:7+r()*106,y:7+r()*66,on:false},near=this.around(c)
 if(Math.hypot(c.x-start.x,c.y-start.y)>16&&near.every(p=>this.hardDirt[p]||i>500&&this.dust[p])&&this.finds.every(o=>Math.hypot(o.x-c.x,o.y-c.y)>15))this.finds.push({...c,near})
 }
 this.haze.fill(1);this.thaw=0;this.snow=0;if(this.kinds.includes('slush'))for(let p=0;p<N;p++)if(this.isKind(p,'slush'))this.snow+=.4
 this.total=[this.hardDirt,this.dust,this.stain].map(a=>a.reduce((n,v)=>n+v,0));this.total[1]+=this.hair.reduce((n,v)=>n+v,0);this.deep=this.total[2]
 this.regionPeak=new Uint16Array(42);this.group=this.region[start.y*120+start.x]%3;this.work=[0,0,0];this.at=start
 this.load=spots.map((_,i)=>{let n=0;for(let p=0;p<N;p++)if(this.region[p]===i&&this.soiled(p))n++;return n})
 this.bloomed=spots.map(()=>false)
 // Regions above each other form one of three columns. Advice covers a whole column, so a tool stays in hand longer.
 this.columnPeak=new Uint16Array(21)
 }
 column(t,g){return this.tally[g*7+t]+this.tally[(g+3)*7+t]}
 // Machines from the shop. Switching one changes what each tool is needed for, so the old tallies are dropped.
 equip(hose,robot,twin){
 if(!!hose===!!this.hose&&!!robot===!!this.bot&&!!twin===!!this.twin)return
 this.hose=!!hose;this.twin=!!twin
 if(robot)this.bot||={x:70,y:730,a:-.8,think:0,work:0,push:0,goal:null};else this.bot=null
 this.peak.fill(0);this.regionPeak.fill(0);this.columnPeak.fill(0);this.dirty=true
 }
 // The little robot looks for dust in the column being washed, then anywhere else. It leaves dust under mud alone.
 roam(dt){
 let b=this.bot;if(!b||this.done)return
 if((b.think-=dt)<=0){
 b.think=.3;b.goal=null;let best=Infinity
 for(let c of this.clumps){let d=Math.hypot(c.x-b.x,c.y-b.y)-600;if(d<best){best=d;b.goal={x:c.x,y:c.y}}}
 for(let p=0;p<this.cells;p++)if((this.dust[p]||this.hair[p])&&!this.hardDirt[p]){
 let x=p%120*10+5,y=(p/120|0)*10+5,d=Math.hypot(x-b.x,y-b.y)+(this.region[p]%3===this.group?0:500);if(d<best){best=d;b.goal={x,y}}
 }
 }
 if(b.push>0)b.push-=dt
 else if(b.goal){let t=Math.atan2(b.goal.y-b.y,b.goal.x-b.x)-b.a;t=Math.atan2(Math.sin(t),Math.cos(t));b.a+=Math.max(-5*dt,Math.min(5*dt,t))}
 b.busy=b.push>0||!!b.goal;if(!b.busy)return
 b.x=Math.max(45,Math.min(1155,b.x+Math.cos(b.a)*165*dt));b.y=Math.max(45,Math.min(755,b.y+Math.sin(b.a)*165*dt))
 if((b.work+=dt)<.1)return
 b.work=0;let n=0,R=6.4,u=b.x/10-.5,v=b.y/10-.5
 for(let j=Math.max(0,Math.ceil(v-R));j<=Math.min(79,v+R);j++)for(let i=Math.max(0,Math.ceil(u-R));i<=Math.min(119,u+R);i++){
 let p=j*120+i;if(Math.hypot(i-u,j-v)>R||this.hardDirt[p]||!this.dust[p]&&!this.hair[p])continue
 this.dust[p]=this.hair[p]=0;this.fresh[p]=this.glow=1;if(!this.soiled(p))this.haze[p]=0;n++
 }
 for(let c of this.clumps.filter(c=>Math.hypot(c.x-b.x,c.y-b.y)<95)){this.clumps.splice(this.clumps.indexOf(c),1);this.events.push({type:'suck',x:c.x,y:c.y,n:c.n});n++}
 if(n){this.used.add(1);this.botRan=true;this.touch(1)}
 }
 // Is this cell stained with that kind of spill? Grease spots are not part of the spill.
 isKind(p,kind){return this.stain[p]>.01&&!this.oil[p]&&this.kinds[this.tint[p]]===kind}
 soiled(p){return this.hardDirt[p]||this.dust[p]||this.hair[p]||this.stain[p]>.01}
 around(c){let a=[];for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)a.push((Math.round(c.y)+y)*120+Math.round(c.x)+x);return a}
 makeTextures(){
 let r=this.rand,tex={},ctx=k=>{let c=tex[k]=document.createElement('canvas');c.width=1200;c.height=800;return c.getContext('2d')}
 let g=ctx('stain'),d=g.createImageData(1200,800)
 // Fractal soil and directional yarn
 let fields=[180,73,29,12,5,2].map((size,i)=>{
 let w=Math.ceil(1200/size)+2,f=Float32Array.from({length:w*(Math.ceil(800/size)+2)},()=>r()-.5)
 return (x,y)=>{x/=size;y/=size;let p=(y|0)*w+(x|0),a=x%1,b=y%1;return ((1-b)*(f[p]*(1-a)+f[p+1]*a)+b*(f[p+w]*(1-a)+f[p+w+1]*a))*[89,56,38,30,28,28][i]}
 })
 let tone=this.kinds.map(k=>KINDS[k]),grease=this.kinds.some(k=>k==='wine'||k==='berry')?[92,14,40]:[38,28,18]
 for(let y=0,p=0;y<800;y++)for(let x=0;x<1200;x++){
 let n=0;for(let f of fields)n+=f(x,y)
 let v=n+45*(r()-.5)+6*Math.sin(x*2+y*.25)+4*Math.sin(y*2)
 let q=Math.max(0,Math.min(79,(y+n*.35)/10|0))*120+Math.max(0,Math.min(119,(x+n*.35)/10|0)),b=this.oil[q]?grease:tone[this.tint[q]],z=this.oil[q]?.35:1
 d.data.set([b[0]+v*z,b[1]+v*.84*z,b[2]+v*.65*z,255],p);p+=4
 }
 g.putImageData(d,0,0)
 function oval(x,y,w,h,col,a=0){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,a,0,7);g.fill()}
 for(let i=0;i<23000;i++)oval(r()*1200,r()*800,r()*3+.3,.65,r()<.5?'#ffe8aa30':'#24100a45',r()*2)
 g=ctx('haze');g.filter='saturate(40%) brightness(80%)';g.drawImage(this.cleanLayer,0,0,1200,800);g.filter='none'
 g.fillStyle=hazeTone(this.cleanLayer);g.fillRect(0,0,1200,800);g.globalAlpha=.3;g.drawImage(tex.stain,0,0);g.globalAlpha=1
 g=tex.stain.getContext('2d');g.fillStyle='#2e170826';g.fillRect(0,0,1200,800)
 for(let c of this.blots)for(let i=0;i<5;i++)oval((c.x+(r()-.5)*c.R)*10,(c.y-c.R*.3+(r()-.5)*c.R*.8)*10,14+r()*22,3+r()*4,'#ffe9d838',-.35)
 let wet=ctx('soilWet');wet.filter='saturate(155%) brightness(64%)';wet.drawImage(tex.stain,0,0)
 g=ctx('hardDirt')
 // Broken crusts with lit rims, granular centers and cast shadows
 g.globalAlpha=.9;g.filter='brightness(62%)';g.drawImage(tex.stain,0,0);g.globalAlpha=1;g.filter='none'
 let mudArt=artOf('tex','tex_mud'),slabArt=artOf('tex','tex_slab'),foamArt=artOf('tex','tex_foam');if(mudArt){g.globalAlpha=.94;g.filter='saturate(62%) brightness(58%)';g.drawImage(mudArt,0,0,1200,800);g.globalAlpha=1;g.filter='none'}
 let cells=k=>Array.from(this[k].keys()).filter(p=>this[k][p]),crust=cells('hardDirt'),depth=p=>[1,2,3].filter(n=>[p-n,p+n,p-n*120,p+n*120].every(q=>this.hardDirt[q])).length
 for(let i=0;i<(mudArt?700:3400);i++){
 let p=crust[r()*crust.length|0],w=2+r()**3*(5+depth(p)*7),u=p%120*10+r()*10,v=(p/120|0)*10+r()*10
 g.beginPath()
 for(let a=0;a<6.2;a+=.72){let l=w*(.62+r()*.5);g.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l*.8)}
 g.closePath();g.save();g.shadowColor='#27170fc9';g.shadowBlur=3;g.shadowOffsetY=3
 g.fillStyle=['#503423','#67432b','#472d20','#795034'][i%4];g.fill();g.restore()
 oval(u-w*.25,v-w*.51,w*.54,.5+w*.09,'#f0c18445',-.3)
 for(let k=0;k<w;k++)oval(u+(r()-.5)*w,v+(r()-.5)*w,r()*1.6,.85,r()<.6?'#25130660':'#ffd89657')
 }
 // Thick slabs read as one cracked plate, so it is clear they lift in one piece.
 this.slabPath=(g,c)=>{g.beginPath();c.edge.forEach((l,i)=>g.lineTo(c.x*10+5+Math.cos(i/13*6.2832)*l*10,c.y*10+5+Math.sin(i/13*6.2832)*l*10));g.closePath()}
 for(let [i,c] of this.slabs.entries()){
 let crustArt=artOf('tex','slab'+(1+i%3))
 // A painted crust hangs over the outline a little; the soft mask of the layer trims it, and mud shows through its chipped rim.
 if(crustArt){let z=c.R*21.5;g.save();g.translate(c.x*10+5,c.y*10+5);g.rotate(i*2.1);g.shadowColor='#1d0f08';g.shadowBlur=12;g.shadowOffsetY=8;g.drawImage(crustArt,-z/2,-z/2,z,z);g.restore();continue}
 g.save();g.shadowColor='#1d0f08';g.shadowBlur=14;g.shadowOffsetY=9;this.slabPath(g,c);g.fillStyle='#8b6238';g.fill();g.shadowColor='transparent';g.clip()
 if(slabArt)g.drawImage(slabArt,c.x*10-115,c.y*10-115,240,240)
 else for(let i=0;i<260;i++)oval(c.x*10+(r()-.5)*220,c.y*10+(r()-.5)*220,2+r()*9,1+r()*4,['#a67a48','#73502d','#95693c','#b98d57'][i%4]+'90',r()*3)
 for(let i=0;i<6;i++){let a=i*1.05+r()*.5,x=c.x*10+5,y=c.y*10+5;g.beginPath();g.moveTo(x,y);for(let l=20;l<115;l+=19){a+=(r()-.5)*.5;g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}g.strokeStyle='#3b2312';g.lineWidth=3.2;g.stroke();g.strokeStyle='#d8ac7066';g.lineWidth=1;g.stroke()}
 this.slabPath(g,c);g.strokeStyle='#d9ae73aa';g.lineWidth=6;g.stroke();g.restore()
 }
 if(this.affixes.includes(1)){
 g=ctx('hair');g.fillStyle='#e9dcc52e';g.fillRect(0,0,1200,800);g.lineCap='round'
 for(let i=0;i<9000;i++){let x=r()*1200,y=r()*800,a=this.nap+(r()-.5)*.55,l=14+r()*30,u=Math.cos(a)*l,v=Math.sin(a)*l,b=(r()-.5)*12;g.strokeStyle=['#fff6e4b8','#d8b98ab0','#7d5f42a0','#f3dfbfb8'][i%4];g.lineWidth=.8+r()*1.2;g.beginPath();g.moveTo(x-u/2,y-v/2);g.quadraticCurveTo(x+b,y-b,x+u/2,y+v/2);g.stroke()}
 }else ctx('hair')
 g=ctx('dust')
 g.fillStyle='#c9ab7c4a';g.fillRect(0,0,1200,800)
 let grit=cells('dust')
 for(let i=0;i<2900;i++){let q=grit[r()*grit.length|0],x=q%120*10+r()*10,y=(q/120|0)*10+r()*10,b=.4+r()**5*4;oval(x+1,y+2,b*1.25,b,'#16090380');oval(x,y,b*1.2,b,['#c49762','#60432d','#93663e','#e4c084'][i%4]);oval(x-b*.35,y-b*.5,b*.6,b*.25,'#fff5c451')}
 // Dry clay breaks into shards that lie in the dust layer.
 let clay=[...this.stain.keys()].filter(p=>this.isKind(p,'clay'))
 for(let i=0;i<clay.length*1.3;i++){
 let p=clay[r()*clay.length|0],x=p%120*10+r()*10,y=(p/120|0)*10+r()*10,w=3+r()**2*9;g.beginPath();for(let a=0;a<6.2;a+=1.1+r()*.5){let l=w*(.6+r()*.5);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l*.8)}
 g.closePath();g.fillStyle=['#a5552f','#bb6c3f','#8a4526','#cf8453'][i%4];g.fill();g.strokeStyle='#4a2110a0';g.lineWidth=1.2;g.stroke()
 }
 for(let [i,c] of this.leaves.entries()){
 g.save();g.translate(c.x*10+5,c.y*10+5);g.rotate(r()*6);let z=.7+r()*.4,m=artOf('icon','leaf'+i%4)||artOf('icon','leaf'+(i%4&2));g.scale(z,z)
 g.shadowColor='#241504aa';g.shadowBlur=6;g.shadowOffsetY=5
 if(m){g.drawImage(m,-36,-36,72,72);g.restore();continue}
 g.fillStyle=['#b26a22','#958034','#d39a3d','#895021','#737532'][i%5]
 g.beginPath();g.moveTo(-23,0);g.quadraticCurveTo(-4,-23,26,1);g.quadraticCurveTo(0,22,-23,0);g.fill();g.shadowColor='transparent'
 g.fillStyle='#421e1252';g.lineTo(26,1);g.fill();g.strokeStyle='#f7d58b99';g.lineWidth=1.3
 g.beginPath();g.moveTo(-32,-2);g.lineTo(22,1);for(let a=-14;a<12;a+=7){g.moveTo(a,0);g.lineTo(a+6,-6);g.moveTo(a,0);g.lineTo(a+6,6)}g.stroke();g.restore()
 }
 g=ctx('wetMask');g.filter='saturate(170%) brightness(64%)';g.drawImage(this.cleanLayer,0,0,1200,800);g.filter='none'
 for(let i=0;i<6000;i++)oval(r()*1200,r()*800,r()*4,.7,'#d1efff54')
 g=ctx('foam');g.fillStyle='#fff';g.fillRect(0,0,1200,800)
 if(foamArt)g.drawImage(foamArt,0,0,1200,800)
 else for(let i=0;i<16000;i++){let x=r()*1200,y=r()*800,b=r()**3*10+1;oval(x,y,b,b,'#b8ced55c');oval(x,y-1,b*.88,b*.88,'#ffffffcf');oval(x-b*.4,y-b*.4,b*.3,b*.24,'white')}
 g=ctx('water')
 // The idle mode looks at whole sheets of water for a long time, so its glints are rounder and fewer.
 if(this.calm)for(let i=0;i<420;i++){let x=r()*1200,y=r()*800,b=3+r()*9;oval(x,y,b*1.5,b*.8,'#20304022');oval(x-b*.3,y-b*.25,b*.55,b*.2,'#ffffff58')}
 else for(let i=0;i<1350;i++){let x=r()*1200,y=r()*800;oval(x,y,r()*21,2,'#42280b45');oval(x,y-2,r()*12,.9,'#ffefbf80')}
 return tex
 }
 // Fever widens every tool, a pressure surge only the washer.
 radius(t,lv){let w=i=>Math.min(lv[i],2)+(lv[i]>2?.5:0);return [102,113,144,133,119+w(0)*19,138+w(1)*22,164+w(2)*23,155][t]*Math.min(2.2,this.boost*(t===5?this.surge:1))}
 apply(t,x,y,lv,dt,dx=0,dy=0){
 let R=this.radius(t,lv),wide=t===5||t===6||t===0||t===7,n=dt*((t===3?6:5)+lv[3]*3)*(this.boost>1||t===5&&this.surge>1?2:1)
 let hit=0,cleared=0,fur=0,side=[0,0,0],len=Math.hypot(dx,dy),odd=[],kind=t===2?'ink':t===5?'sand':'';if(kind&&!this.kinds.includes(kind))kind='';this.swept=0;this.blocked=0;this.raw=0
 // Following the nap lifts hair in about one pass, going against it takes several.
 this.pull=len<.5?dt:dt*(Math.abs(dx*Math.cos(this.nap)+dy*Math.sin(this.nap))/len>.75?6:1.8)
 for(let j=Math.max(0,Math.floor((y-R)/10));j<Math.min(80,(y+R)/10);j++)
 for(let i=Math.max(0,Math.floor((x-R)/10));i<Math.min(120,(x+R)/10);i++){
 let u=(i*10+5-x)/R,v=(j*10+5-y)/R,p=j*120+i
 if(wide?Math.abs(v)>.38||Math.abs(u)>1:u*u+v*v>1)continue
 if(t>1&&t<6&&this.hardDirt[p]){this.blocked++;continue}
 if((t===0||t===6)&&this.hair[p]&&!this.hardDirt[p]){this.hair[p]=0;fur++;if(!this.soiled(p))this.haze[p]=0}
 if(t===0&&this.slabAt[p]&&this.hardDirt[p]){if(!this.scratch[p]){this.scratch[p]=1;hit++}else this.slabs[this.slabAt[p]-1].wear+=.1;continue}
 if((t===2&&!this.hose||t===5)&&this.oil[p]&&this.loose[p]<.53)this.raw++
 let own=kind&&this.isKind(p,kind)
 if(this.act(t,p,n)){hit++;if(own)odd.push(p);side[this.region[p]%3]++;if(t<2||t===5){this.fresh[p]=1;this.glow=1}}
 // Spraying also rinses the film off spots that have nothing else on them.
 else if(t===5&&this.haze[p]&&!this.soiled(p)){this.haze[p]=0;cleared++}
 }
 if(t===0)for(let c of this.slabs)if(!c.off)hit+=this.peel(c,dx,dy)
 if(t===0&&len<.5&&!this.calm&&this.kinds.includes('clay'))hit+=this.crack(x,y)
 if(odd.length)hit+=t===2?this.bleed(odd,x,y):len>.5?this.surf(odd,x,y,dx/len,dy/len,R):0
 if(fur){
 let b=this.ball||=this.clumps.find(o=>Math.hypot(o.x-x,o.y-y)<R*.8)||null
 if(!b)this.clumps.push(b=this.ball={n:0,x,y});b.n+=fur;hit+=fur
 this.changed.add('hair').add('haze');this.dirty=true
 }
 if(this.ball&&len>.5){this.ball.x=Math.max(30,Math.min(1170,x+dx/len*R*.45));this.ball.y=Math.max(30,Math.min(770,y+dy/len*R*.45))}
 if(t===1)for(let c of this.clumps.filter(c=>Math.hypot(c.x-x,c.y-y)<R+70)){
 this.clumps.splice(this.clumps.indexOf(c),1);hit+=40;this.events.push({type:'suck',x:c.x,y:c.y,n:c.n})
 }
 // A squeegee nudges the robot and sends it off in that direction for a moment.
 let b=this.bot;if(t===6&&b&&len>.5&&Math.abs(b.x-x)<R&&Math.abs(b.y-y)<70){b.x+=dx;b.y+=dy;b.a=Math.atan2(dy,dx);b.push=1.2}
 if(hit){this.used.add(t);if(t===2&&this.hose)this.used.add(3);this.last=t;this.at={x:x/10,y:y/10}
 // The column where most dirt has come off lately is the one being worked on.
 if(!side.some(Boolean))side[Math.max(0,Math.min(2,x/400|0))]=hit
 this.work=this.work.map((v,g)=>v*.94+side[g])}
 if(hit||cleared)this.touch(t)
 return hit
 }
 // A tap on dry clay shatters it: the pieces are dust for the vacuum, so soaking and brushing are saved there.
 crack(x,y){
 let n=0
 for(let j=Math.max(0,y/10-9|0);j<Math.min(80,y/10+9);j++)for(let i=Math.max(0,x/10-9|0);i<Math.min(120,x/10+9);i++){
 let p=j*120+i;if(Math.hypot(i+.5-x/10,j+.5-y/10)>8.5||!this.isKind(p,'clay')||this.hardDirt[p]||this.wetMask[p]||this.foam[p])continue
 this.stain[p]=0;this.dust[p]=1;n++
 }
 if(n){this.changed.add('stain').add('dust').add('wetMask');this.events.push({type:'crack',x,y,n})}
 return n
 }
 // Ink runs: what gets wet wets its neighbours. The foam hose covers it at once, so there it only shows.
 bleed(odd,x,y){
 let n=0
 if(!this.hose)for(let q of odd)for(let j=-3;j<4;j++)for(let i=-3;i<4;i++){
 let u=q%120+i,v=(q/120|0)+j,p=v*120+u
 if(i*i+j*j<11&&u>=0&&u<120&&v>=0&&v<80&&!this.wetMask[p]&&!this.hardDirt[p]&&this.isKind(p,'ink')&&this.act(2,p,1))n++
 }
 if(odd.length>10)this.events.push({type:'ink',x,y});return n
 }
 // Loosened sand is carried ahead of the jet as a wave.
 surf(odd,x,y,dx,dy,R){
 let n=0,a=x/10+dx*6,b=y/10+dy*6,w=Math.abs(dy)*R/10+4,h=Math.abs(dx)*R/20+5
 for(let j=Math.max(0,b-h|0);j<Math.min(80,b+h);j++)for(let i=Math.max(0,a-w|0);i<Math.min(120,a+w);i++){
 let p=j*120+i;if(!this.hardDirt[p]&&this.loose[p]>=.53&&this.isKind(p,'sand')&&this.act(5,p,1)){this.fresh[p]=this.glow=1;n++}
 }
 this.events.push({type:'surf',x:x+dx*60,y:y+dy*60,dx,dy,w:w*10});return n
 }
 // Slush melts by itself, from the rim inwards and only in the column being washed. Two fifths of it at most, the rest is real work.
 melt(dt){
 if(this.snow<1||this.calm||this.done||(this.thaw+=dt)<.35)return
 this.thaw=0;let rim=[]
 for(let p=121;p<this.cells-121;p++)if(this.region[p]%3===this.group&&!this.hardDirt[p]&&!this.dust[p]&&!this.hair[p]&&this.isKind(p,'slush')&&[p-1,p+1,p-120,p+120].some(q=>this.stain[q]<=.01))rim.push(p)
 if(!rim.length)return
 for(let k=0;k<14&&this.snow>=1&&rim.length;k++){
 let p=rim.splice(Math.random()*rim.length|0,1)[0];this.snow--
 this.stain[p]=this.loose[p]=this.mud[p]=this.foam[p]=0;this.wetMask[p]=this.water[p]=1;this.haze[p]=0
 }
 this.touch(5);if(!this.melted){this.melted=true;this.events.push({type:'thaw'})}
 }
 // Scoring a bit under half of a slab lifts all of it. Rubbing one corner again and again counts too.
 peel(c,dx,dy){
 let left=c.cells.filter(p=>this.hardDirt[p]);if(!left.length){c.off=true;return 0}
 if(left.filter(p=>this.scratch[p]).length+c.wear<left.length*.42)return 0
 c.off=true
 let s=document.createElement('canvas'),g=s.getContext('2d');s.width=s.height=260;g.translate(130-c.x*10-5,130-c.y*10-5)
 this.slabPath(g,c);g.clip();g.drawImage(this.textures.hardDirt,0,0)
 this.sprites.push({c:s,x:c.x*10+5,y:c.y*10+5,vx:dx<0?-9:9,vy:-13,a:0,life:1})
 this.glow=1;for(let p of left){this.hardDirt[p]=0;this.fresh[p]=1;if(!this.soiled(p))this.haze[p]=0}
 this.events.push({type:'peel',x:c.x*10,y:c.y*10});return left.length
 }
 // Foam eats into grease by itself: two seconds, then it rinses straight off.
 tick(dt){
 this.roam(dt);this.melt(dt)
 if(this.glow){this.glow=0;for(let p=0;p<this.cells;p++)if(this.fresh[p]&&(this.fresh[p]=Math.max(0,this.fresh[p]-dt*2.2)))this.glow=1}
 this.soaking=[];if(!this.blots.length||this.done)return
 let soft=0,at=0
 for(let p=0;p<this.cells;p++){
 if(!this.oil[p]||this.foam[p]<.99||this.loose[p]>=.53)continue
 if((this.soak[p]+=dt)<2){this.soaking.push(p);continue}
 this.loose[p]=1;this.mud[p]=.4;this.foam[p]=.7;this.stain[p]*=.6;soft++;at=p
 }
 if(soft){this.dirty=true;this.changed.add('foam').add('stain').add('wetMask');this.events.push({type:'soft',x:at%120*10,y:(at/120|0)*10})}
 }
 touch(t){
 this.dirty=true
 for(let k of [['hardDirt','haze'],['dust','hair','haze'],['wetMask','foam'],['foam'],['foam'],['haze','stain','wetMask','foam','water'],['wetMask','water'],['shine']][t])this.changed.add(k)
 }
 // What each tool can still work on. Every tool has exactly one job.
 need(t,p){
 let s=this.stain[p]>.01&&!this.hardDirt[p]
 switch(t){
 case 0:return this.hardDirt[p]>0
 case 1:return this.dust[p]>0||this.hair[p]>0
 case 2:return this.hose?s&&this.foam[p]<.99&&this.loose[p]<.53:s&&!this.oil[p]&&!this.wetMask[p]
 case 3:return !this.hose&&s&&(this.oil[p]||this.wetMask[p]>0)&&this.foam[p]<.99&&this.loose[p]<.53
 case 4:return s&&!this.oil[p]&&this.foam[p]>0&&this.loose[p]<.53
 case 5:return s&&this.loose[p]>=.53||this.twin&&this.water[p]>0
 case 6:return this.water[p]>0
 }}
 act(t,p,n){
 let {oil:o,hair:c,hardDirt:h,dust:d,wetMask:w,foam:f,mud:m,loose:l,stain:s,water:b,shine:a}=this
 switch(t){
 case 0:case 1:{
 let k=t?d:h,fur=t&&c[p]&&!h[p];if(!k[p]&&!fur)return false
 if(fur&&(c[p]-=this.auto?1:this.pull)<.15)c[p]=0
 k[p]=0;if(!this.soiled(p))this.haze[p]=0;return true}
 case 2:if(this.hose){if(s[p]<=.01||f[p]>=1||l[p]>=.53)return false;w[p]=1;f[p]=Math.min(1,f[p]+n*1.5);return true}
 if(s[p]<=.01||w[p]||o[p])return false;w[p]=1;return true
 case 3:if(s[p]<=.01||!w[p]&&!o[p]||f[p]>=1||l[p]>=.53)return false;w[p]=1;f[p]=Math.min(1,f[p]+n);return true
 case 4:if(s[p]<=.01||!f[p]||l[p]>=1)return false;m[p]=l[p]=Math.min(1,l[p]+n*(o[p]||c[p]?.35:1));return true
 case 5:if(this.twin&&b[p]&&!l[p]&&!f[p]){b[p]=0;if(s[p]<=.01)w[p]=0;return true}
 if(!l[p]&&!f[p]||o[p]&&l[p]<.53)return false;o[p]=0;s[p]*=1-Math.min(1,l[p]*1.9);if(s[p]<=.01)s[p]=0;l[p]=m[p]=f[p]=0;w[p]=b[p]=1;if(!this.soiled(p))this.haze[p]=0;return true
 case 6:if(!b[p])return false;this.swept++;b[p]=w[p]=0;return true
 case 7:if(this.soiled(p)||b[p]||a[p])return false;a[p]=1;return true
 }}
 // Nobody should hunt for the last few specks: the final 3% of a job finishes itself.
 tidy(t){
 this.auto=true
 for(let i=0;i<this.spots.length;i++){
 let n=this.tally[i*7+t],peak=this.regionPeak[i*7+t],all=this.count[t]<=this.peak[t]*.03
 if(!n||!(all||n<=Math.max(8,peak*.05)))continue
 for(let p=0;p<this.cells;p++)if(this.region[p]===i&&this.need(t,p))this.act(t,p,1)
 this.touch(t)
 }
 this.auto=false;this.stats();if(this.done)return
 let whole=!this.count[t]&&this.peak[t]>=150
 if(whole)this.events.push({type:'stage',t})
 if(!this.count[t])this.peak[t]=0
 // One tool is through with a column once nothing earlier can bring new work for it.
 for(let g=0;g<3;g++){
 let peak=this.columnPeak[g*7+t];if(!peak||this.column(t,g)||(t>1?[0,2,3,4,5]:[t]).some(k=>k<t&&this.column(k,g)))continue
 this.columnPeak[g*7+t]=0;if(peak>=90&&!whole)this.events.push({type:'step',t,g})
 }
 for(let i=0;i<this.spots.length;i++){
 if(this.tally[i*7+t]===0)this.regionPeak[i*7+t]=0
 if(this.bloomed[i])continue
 if(this.rest[i]>this.load[i]*.05)continue
 let rest=[];for(let p=0;p<this.cells;p++)if(this.region[p]===i&&this.soiled(p))rest.push(p)
 for(let p of rest){this.hardDirt[p]=this.dust[p]=this.hair[p]=this.oil[p]=0;if(this.stain[p]){this.stain[p]=this.loose[p]=this.mud[p]=this.foam[p]=0;this.wetMask[p]=this.water[p]=1}}
 if(rest.length)for(let k of [0,1,5])this.touch(k)
 this.bloom(i)
 }}
 bloom(i){if(this.bloomed[i])return;this.bloomed[i]=true;this.blooms.push({...this.spots[i],i,at:0});this.events.push({type:'bloom',i,x:this.spots[i].x*10,y:this.spots[i].y*10})}
 // Advances the colour ripples; returns true while any is still spreading.
 spread(now){
 if(!this.blooms.length)return false
 for(let o of this.blooms){
 o.at||=now;o.r=(now-o.at)*.055
 for(let p=0;p<this.cells;p++)if(this.haze[p]&&this.region[p]===o.i&&!this.soiled(p)&&Math.hypot(p%120-o.x,(p/120|0)-o.y)<o.r)this.haze[p]=0
 }
 this.blooms=this.blooms.filter(o=>o.r<75);this.changed.add('haze');this.dirty=true;return true
 }
 stats(){
 let count=this.count=[0,0,0,0,0,0,0],dry=0,bare=0,white=0,left=0,f=0,s=0,whole=0
 this.residue??=new Float32Array(this.cells);this.rest=this.spots.map(()=>0)
 this.tally=new Uint16Array(42);this.furry=this.spots.map(()=>0);this.heavy=this.spots.map(()=>0)
 for(let p=0;p<this.cells;p++){
 let k=this.stain[p],w=this.water[p]
 let z=this.region[p]
 if(!k&&!w&&!this.hardDirt[p]&&!this.dust[p]&&!this.hair[p]){this.residue[p]=0;continue}
 for(let t=0;t<7;t++)if(this.need(t,p)){count[t]++;this.tally[z*7+t]++}
 if(this.hair[p])this.furry[z]++
 if(this.soiled(p))this.rest[z]++
 if(this.hardDirt[p]||k>.01)this.heavy[z]++
 if(k>.01){s++;f+=this.foam[p];if(!this.wetMask[p]&&!this.oil[p])dry++;else if(this.loose[p]<.53){white++;if(this.foam[p]<.99)bare++}}
 left+=this.residue[p]=this.hardDirt[p]*40+this.dust[p]*30+this.hair[p]*30+k*(50-this.wetMask[p]*6-this.foam[p]*8-this.loose[p]*16)+Math.max(k,w)*10
 }
 whole=this.total[0]*40+this.total[1]*30+this.deep*60
 this.cover=Math.max(this.cover||0,f/this.deep)
 this.progress=Math.max(0,100-left*100/whole)
 count.forEach((n,t)=>this.peak[t]=Math.max(this.peak[t],n))
 this.tally.forEach((n,i)=>this.regionPeak[i]=Math.max(this.regionPeak[i],n))
 for(let i=0;i<21;i++)this.columnPeak[i]=Math.max(this.columnPeak[i],this.column(i%7,i/7|0))
 this.advise()
 this.stage=[count[0]/this.total[0],count[1]/this.total[1],...[dry,dry+bare,dry+white,s,s+count[6]].map(n=>n/this.deep),0].map(n=>Math.max(0,Math.floor(100-n*100)))
 if(this.hose)this.stage[2]=this.stage[3]
 if(this.twin)this.stage[5]=this.stage[6]
 if(this.progress>=99&&!this.done&&!this.hold){
 this.done=true;this.progress=100
 for(let k of [...this.layers,'loose','mud','oil'])if(k!=='haze')this[k].fill(0)
 for(let c of this.clumps.splice(0))this.events.push({type:'suck',x:c.x,y:c.y,n:c.n})
 this.changed=new Set(this.layers);this.residue.fill(0);this.spots.forEach((_,i)=>this.bloom(i))
 }
 }
 // Finish one column before moving on: rewards stay spread out, and tools change about half as often as region by region.
 advise(){
 // With the robot about, dust is its business until nothing else is left.
 let bot=!!this.bot&&(this.heavy.some(Boolean)||this.count[6]>0),left=bot?this.heavy:this.rest
 let busy=i=>left[i]>0||this.tally[i*7+6]>0,{x,y}=this.at,f=this.group,top=this.work.indexOf(Math.max(...this.work))
 if(this.work[top]>this.work[f]*1.6)f=top
 if(!busy(f)&&!busy(f+3)){let d=i=>Math.hypot(this.spots[i].x-x,this.spots[i].y-y);f=([...this.spots.keys()].filter(busy).sort((a,b)=>d(a)-d(b))[0]??f)%3;this.work.fill(0)}
 this.group=f
 let n=t=>bot&&t===1?0:this.column(t,f),fur=!this.bot&&this.furry[f]+this.furry[f+3]>20,first=[0,1,2,3,4,5,6].find(n);this.wait=false
 if(this.hand===6&&fur&&!n(0))this.next=6
 else if(this.clumps.length&&!this.bot&&!this.ball&&!n(0)&&!fur)this.next=1
 else if(this.hand<7&&n(this.hand)&&!(this.hand===1&&fur))this.next=this.hand
 else if(first===1&&fur)this.next=6
 else if(first===undefined&&left[f]+left[f+3]){this.next=5;this.wait=true}
 else this.next=first??6
 this.furNext=this.next===6&&fur;this.oilNext=this.next===3&&this.blots.length>0&&!n(2)&&this.oil.some((v,p)=>v&&this.region[p]%3===f&&this.need(3,p))
 // A buried thing shows once nothing lies on it.
 for(let o of this.finds)if(!o.on&&(this.done||o.near.every(p=>!this.hardDirt[p]&&!this.dust[p]))){o.on=true;this.events.push({type:'find',o})}
 }
 settleDown(){
 if(this.calm||this.done||this.last===null&&!this.botRan)return
 if(this.last!==null)this.tidy(this.last)
 if(this.botRan&&!this.done)this.tidy(1)
 this.last=null;this.botRan=false;this.stats()
 }
 draw(time){
 if(!this.dirty)return
 this.stats()
 this.settleDown()
 let c=this.c;c.drawImage(this.cleanLayer,0,0,1200,800)
 let soil=false
 for(let o of this.masks){
 let {l,g,m,k,shown}=o
 if(!this.changed.has(k)){if(l.visible)c.drawImage(l,0,0);continue}
 let f=this[k],foam=k==='foam',look=foam?[this.rainbow,this.foamTint].join():'',all=look!==o.look,any=false,x0=120,y0=80,x1=-1,y1=-1
 o.look=look
 // Which cells differ from what the layer shows?
 for(let y=0,i=0;y<80;y++)for(let x=0;x<120;x++,i++){
 if(f[i])any=true
 if(all||f[i]!==shown[i]||foam&&this.mud[i]!==o.mud[i]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}
 }
 shown.set(f);if(foam)o.mud.set(this.mud)
 // Damp soil is part of the wet layer, so that is put together again after every change of the stain.
 let fresh=x1>=0||k==='wetMask'&&soil;if(k==='stain')soil=fresh
 l.visible=any;if(!any){g.clearRect(0,0,1200,800);m.getContext('2d').clearRect(0,0,600,400);continue}
 if(!fresh){c.drawImage(l,0,0);continue}
 // A changed cell reaches four cells far.
 if(x1>=0)softEdge.paint(m,f,[Math.max(0,x0-4),Math.max(0,y0-4),Math.min(119,x1+4),Math.min(79,y1+4)],foam?this:null)
 g.globalCompositeOperation='source-over';g.clearRect(0,0,1200,800)
 if(k==='shine'){g.fillStyle='#fff7cf57';g.fillRect(0,0,1200,800)}
 else g.drawImage(this.textures[k],0,0)
 if(foam){g.globalCompositeOperation='multiply';g.drawImage(m,0,0,1200,800)}
 if(k==='wetMask'){
 if(this.stainLayer.visible)g.drawImage(this.wetSoil,0,0)
 g.drawImage(this.textures.water,0,0)
 }
 g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,1200,800)
 if(k==='stain'){
 this.wetSoil??=l.cloneNode()
 let z=this.wetSoil.getContext('2d');z.globalCompositeOperation='copy';z.drawImage(this.textures.soilWet,0,0)
 z.globalCompositeOperation='destination-in';z.drawImage(m,0,0,1200,800)
 }
 c.drawImage(l,0,0)
 }
 this.changed.clear();this.dirty=false
 }
}
// The grey film follows the rug: pale ones get a darker film and dark ones a dim one, so washing always changes the brightness visibly.
function hazeTone(rug){
 let c=document.createElement('canvas'),g=c.getContext('2d');c.width=12;c.height=8;g.imageSmoothingQuality='high';g.drawImage(rug,0,0,12,8)
 let d=g.getImageData(0,0,12,8).data,l=0;for(let i=0;i<d.length;i+=4)l+=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/96
 let to=l>150?Math.max(104,l-62):l<100?Math.max(84,l+24):l+(l<125?34:-34),k=to/145
 return 'rgba('+[165,143,115].map(v=>Math.round(Math.min(255,v*k))).join()+',.8)'
}
function thumbnail(canvas){let c=document.createElement('canvas');c.width=300;c.height=200;c.getContext('2d').drawImage(canvas,0,0,300,200);return c.toDataURL('image/jpeg',.72)}
