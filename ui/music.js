// Soft background music for the idle mode, composed while it plays. No audio files.
// Felt piano, warm pad and a low bass at 58 beats a minute. Everything stays below about 1.6 kHz on purpose: no bells, no sparkle.
const MUSIC_BEAT=60/58
// Chords as semitones above the key note: bass first, then the notes the piano and the pad choose from.
const MUSIC_PARTS=[
 [[0,[16,19,23,26]],[-3,[12,16,19,23]],[5,[16,21,24,28]],[-5,[14,17,21,24]]],
 [[5,[16,21,24,28]],[4,[14,19,23,26]],[-3,[12,16,19,23]],[0,[14,16,19,23]]],
 [[-3,[12,16,19,26]],[5,[12,16,21,24]],[0,[14,16,19,23]],[-5,[14,17,19,24]]],
 [[2,[12,17,21,24]],[-5,[14,17,21,24]],[4,[14,19,23,26]],[-3,[12,16,19,23]]]
]
const MUSIC_SCALE=[12,14,16,19,21,24,26,28]
const music={on:false,keys:{}}
// One felt piano note, rendered once for every third semitone and bent to the notes in between.
music.note=key=>{
 let a=audio.a,base=Math.round(key/3)*3,rate=2**((key-base)/12)
 if(!music.keys[base]){
 let sr=22050,n=sr*5,f=440*2**((base-69)/12),b=a.createBuffer(1,n,sr),d=b.getChannelData(0),soft=0,seed=base*7919
 let rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 let parts=[[1,1,1.9],[2.001,.42,1.2],[3.003,.16,.7],[4.01,.05,.4],[.999,.5,2.4]]
 for(let i=0;i<n;i++){
 let t=i/sr,v=0
 for(let [m,amp,hold] of parts)v+=Math.sin(6.28319*f*m*t)*amp*Math.exp(-t/hold*(f/260)**.35)
 // The felt touching the string: a dull, very short puff.
 soft+=((rnd()*2-1)-soft)*.06;v+=soft*1.4*Math.exp(-t*55)
 d[i]=v*.42*Math.min(1,t/.014)*Math.min(1,(5-t)/.6)
 }
 music.keys[base]=b
 }
 return [music.keys[base],rate]
}
music.build=()=>{
 let a=audio.a,out=music.out=a.createGain(),tone=a.createBiquadFilter(),room=a.createConvolver(),wet=a.createGain()
 tone.type='lowpass';tone.frequency.value=1900;tone.Q.value=.3;out.gain.value=0
 // A room made of fading noise that loses its highs as it dies away.
 let sr=a.sampleRate,n=sr*3.2|0,ir=a.createBuffer(2,n,sr)
 for(let c=0;c<2;c++){let d=ir.getChannelData(c),s=0;for(let i=0;i<n;i++){let t=i/n;s+=((Math.random()*2-1)-s)*(.32*(1-t)+.04);d[i]=s*(1-t)**2.6*Math.min(1,i/(sr*.012))}}
 room.buffer=ir;wet.gain.value=.55
 music.bus=a.createGain();music.bus.connect(tone);tone.connect(out);tone.connect(room);room.connect(wet).connect(out)
 // Past the effects volume, so both can be set on their own.
 out.connect(audio.limit)
}
music.level=()=>save.mute?0:save.idle.volume*1.5
music.play=()=>{
 audio.init();if(!audio.a||save.mute||!save.idle.music)return
 let a=audio.a;if(!music.out)music.build()
 music.out.gain.cancelScheduledValues(a.currentTime);music.out.gain.setTargetAtTime(music.level(),a.currentTime,music.on?.3:1.4)
 if(music.on)return
 music.on=true;music.key=[48,50,46,51][Math.random()*4|0];music.bar=0;music.motif=null;music.part=0;music.at=a.currentTime+.25
 music.timer=setInterval(music.ahead,250);music.ahead()
}
// Fades out and stops writing new bars. What already sounds rings out quietly.
music.hush=music.stop=()=>{
 if(!music.on)return
 music.on=false;clearInterval(music.timer);music.out.gain.cancelScheduledValues(audio.a.currentTime);music.out.gain.setTargetAtTime(0,audio.a.currentTime,.5)
}
music.ahead=()=>{
 let a=audio.a;if(a.state!=='running')return
 if(music.at<a.currentTime-.5)music.at=a.currentTime+.2
 while(music.at<a.currentTime+2.4){music.write(music.at);music.at+=MUSIC_BEAT*4}
}
music.pluck=(t,key,level,side=0)=>{
 let a=audio.a,[b,rate]=music.note(key),n=a.createBufferSource(),g=a.createGain(),p=a.createStereoPanner?.()
 n.buffer=b;n.playbackRate.value=rate;g.gain.value=level*(.85+Math.random()*.3);n.connect(g)
 if(p){p.pan.value=side;g.connect(p).connect(music.bus)}else g.connect(music.bus)
 n.start(Math.max(a.currentTime,t+(Math.random()-.5)*.035))
}
music.hum=(t,key,level,long,type='triangle',cut=620)=>{
 let a=audio.a,g=a.createGain(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.2
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+long*.35);g.gain.setValueAtTime(level,t+long*.6);g.gain.linearRampToValueAtTime(0,t+long*1.25)
 for(let d of [-4,4]){let o=a.createOscillator();o.type=type;o.frequency.value=440*2**((key-69)/12);o.detune.value=d;o.connect(f);o.start(t);o.stop(t+long*1.3)}
 f.connect(g).connect(music.bus)
}
// Writes one bar. Every chord lasts two bars, every part eight; a part is played twice, then another follows.
music.write=t=>{
 let bar=music.bar++,step=bar%8,k=music.key,beat=MUSIC_BEAT
 if(bar&&bar%16===0){music.part=(music.part+1+(Math.random()*3|0))%MUSIC_PARTS.length;music.motif=null;if(bar%64===0)music.key=48+(music.key-48+(Math.random()<.5?5:-5)+6+12)%12-6}
 let [root,notes]=MUSIC_PARTS[music.part][step>>1],thin=bar%32>27||bar<2
 if(step%2===0){
 music.hum(t,k+root-12+(root<-3?12:0),.055,beat*8,'sine',300)
 for(let n of notes.slice(0,3))music.hum(t,k+n-12,.02,beat*8);music.hum(t,k+notes[1],.011,beat*8,'triangle',900)
 }
 // Broken chord in eighths, with gaps. The first note of a bar always sounds.
 let order=[0,2,1,3,2,1,3,2]
 for(let i=0;i<8;i++)if(!i||!thin&&Math.random()<[0,.35,.75,.5,.8,.3,.6,.25][i])music.pluck(t+i*beat/2,k+notes[order[i]]-(i?0:12),i?.15:.2,(i%4-1.5)*.2)
 // A short melody that comes back slightly changed, so it feels remembered rather than random.
 if(thin||step%4===3)return
 if(!music.motif||Math.random()<.12)music.motif=Array.from({length:3},(_,i)=>[i*1.5+(Math.random()<.4?.5:0),MUSIC_SCALE[2+Math.random()*6|0]])
 if(step%2===0&&bar>3)for(let [at,n] of music.motif){
 // Notes outside the chord lean onto the nearest chord note.
 let near=notes.reduce((b,c)=>Math.abs(c-n)<Math.abs(b-n)?c:b),m=Math.random()<.65?near:n
 if(Math.random()<.85)music.pluck(t+at*beat,k+m,.3,.12)
 }
}
