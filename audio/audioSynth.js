// Plays the sounds that soundBank.js computes. Every sound is rendered once, then kept.
const SOUND_RATE=32000
// Level of each tool's running sound and of its contact sound, by tool number.
const LOOP_LEVEL=[.65,.42,.45,.5,.46,.5,.45,.28],CONTACT_LEVEL=[.3,.24,.22,.24,.2,.24,.22,.16]
// On purpose only three one-off sounds: picking up a find, petting the cat, finishing a rug. soundBank.js holds more, unused.
const EVENT_LEVEL={coin:.42,purr:.6,finale:.8}
class Synth {
 constructor(){this.raw={};this.buffers={};this.power=1;this.soft=1}
 // Samples do not need an audio device, so they can be prepared before the first touch.
 render(kind,name,k=0){
 let key=kind+name+'/'+k
 if(this.raw[key])return this.raw[key]
 let seed=1;for(let c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
 let rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 let out=SOUND_BANK[kind][name](SOUND_RATE,rnd,k)
 return this.raw[key]=Array.isArray(out)?out:[out]
 }
 // One sound at a time in the background, so the first strokes stay smooth.
 warm(){
 let jobs=[];for(let i=0;i<8;i++){jobs.push(['loops',i]);for(let k=0;k<4;k++)jobs.push(['contacts',i,k])}
 for(let name in EVENT_LEVEL)jobs.push(['events',name])
 let next=()=>{let j=jobs.shift();if(!j)return;this.render(...j);setTimeout(next,12)}
 setTimeout(next,60)
 }
 buffer(kind,name,k=0){
 let key=kind+name+'/'+k
 if(this.buffers[key])return this.buffers[key]
 let data=this.render(kind,name,k),b=this.a.createBuffer(data.length,data[0].length,SOUND_RATE)
 data.forEach((d,i)=>b.copyToChannel(d,i))
 return this.buffers[key]=b
 }
 init(){
 if(!window.AudioContext)return
 if(!this.a){
 let a=this.a=new AudioContext()
 // The limiter keeps stacked effects from clipping.
 let limit=this.limit=a.createDynamicsCompressor();limit.threshold.value=-10;limit.ratio.value=8;limit.attack.value=.003;limit.release.value=.18
 this.master=a.createGain();this.master.connect(limit).connect(a.destination)
 }
 if(this.a.state==='suspended')this.a.resume()
 this.master.gain.value=save.mute?0:save.volume*1.5
 }
 ready(){this.init();return this.a&&!save.mute}
 fire(kind,name,k,level,rate=1,side=0){
 let a=this.a,n=a.createBufferSource(),g=a.createGain(),pan=side&&a.createStereoPanner?.()
 n.buffer=this.buffer(kind,name,k);n.playbackRate.value=rate;g.gain.value=level
 if(pan){pan.pan.value=side;n.connect(g).connect(pan).connect(this.master)}else n.connect(g).connect(this.master)
 n.start()
 }
 event(name){if(this.ready())this.fire('events',name,0,EVENT_LEVEL[name])}
 stop(){if(!this.nodes)return;let {a,nodes}=this;nodes.gain.gain.setTargetAtTime(0,a.currentTime,.045);for(let n of nodes.sources)n.stop(a.currentTime+.3);this.nodes=null}
 // Machines change what a tool does, so they change what it sounds like too.
 play(t){
 this.stop();if(!this.ready())return
 let a=this.a,strong=this.power>1,gain=a.createGain(),sources=[]
 let layers=t===2&&save.use.hose?[[3,1],[2,.35]]:t===5&&save.use.twin?[[5,1],[6,.45]]:[[t,1]]
 gain.gain.value=0;gain.gain.setTargetAtTime((strong?1.45:1)*this.soft,a.currentTime,this.soft<1?.25:.03);gain.connect(this.master)
 for(let [i,level] of layers){
 let n=a.createBufferSource(),g=a.createGain();n.buffer=this.buffer('loops',i);n.loop=true;n.playbackRate.value=(strong?1.1:1)*(.98+Math.random()*.04)
 g.gain.value=LOOP_LEVEL[i]*level;n.connect(g).connect(gain);n.start(0,Math.random()*n.buffer.duration);sources.push(n)
 }
 this.nodes={gain,sources}
 }
 // Short sounds follow real dirt coming off, independently of the running tool.
 contact(t,x,hit=40){
 let a=this.a
 if(!a||save.mute||!this.nodes||a.currentTime<(this.until||0))return
 this.until=a.currentTime+.05+Math.random()*.06
 this.fire('contacts',t,Math.random()*4|0,CONTACT_LEVEL[t]*this.soft*(.55+Math.min(1,hit/80)*.6),.92+Math.random()*.16,Math.max(-.7,Math.min(.7,x/900-.66)))
 }
 // Lets the volume slider be judged by ear.
 sample(){if(this.ready())this.fire('contacts',5,0,CONTACT_LEVEL[5])}
}
for(let name of Object.keys(EVENT_LEVEL))Synth.prototype[name]??=function(){this.event(name)}
const audio=new Synth()
window.addEventListener('pointerup',()=>audio.init(),{once:true})
window.addEventListener('click',()=>audio.init(),{once:true})
