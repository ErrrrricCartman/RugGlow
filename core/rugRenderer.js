// Rug patterns and collectible pictures. The bitmaps live in art/ and reach the page through artData.js, see pack.cjs.
// They travel as data URLs because a canvas that has drawn a plain file from file:// can no longer be read back.
// The web build (build.cjs, web/) sets ART_FILES instead: ART then holds file paths served next to the page, and ART_BYTES their sizes.
const artImages={rug:{},thumb:{},icon:{},tex:{}}
const artSrc=(kind,id)=>{let m=artImages[kind][id];return m?m.src||m.dataset.src||'':''}
// Pictures the workshop shows the moment it opens. On the web only these hold up the start, everything else follows in the background.
const ART_FIRST={icon:/^(nav_|ui_|tool\d|cur\d|leaf\d|logo$|coin$|splat$|clump$|paw$|bottop$|roll\d$)/,tex:/^(table_|tex_|plant$|linen$|slab\d$|fringe$)/}
const artLater={queue:[],running:0,canvases:{},loaded:0,total:0,first:null,booted:false,waiting:[]}

if(!window.ART_FILES){
 // One file: every picture is already in the page and decodes before the game starts.
 window.artReady=Promise.all(Object.entries(window.ART||{}).flatMap(([kind,set])=>Object.entries(set).map(([id,data])=>new Promise(done=>{
  let m=artImages[kind][id]=new Image;m.onload=m.onerror=()=>{if(id==='logo'||id==='table_oak')bootArt();done()};m.src='data:image/webp;base64,'+data
 }))))
}else{
 // Every picture gets its Image now, so lookups find it, but a file is fetched only when its turn comes: the start first, then the small things, the large rugs last.
 let first=[],small=[],rugs=[]
 for(let [kind,set] of Object.entries(ART))for(let id in set){
  let m=artImages[kind][id]=new Image;m.dataset.src=set[id]
  let item={kind,id};(kind==='rug'?rugs:ART_FIRST[kind]?.test(id)?first:small).push(item)
 }
 artLater.total=first.reduce((n,i)=>n+ART_BYTES[i.kind][i.id],0)
 // The loading screen shows these two, so they come before anything else.
 first.sort((a,b)=>(b.id==='logo'||b.id==='table_oak')-(a.id==='logo'||a.id==='table_oak'))
 artLater.queue=[...first,...small,...rugs]
 window.artReady=new Promise(done=>{artLater.first=new Set(first);artLater.done=done;if(!first.length)done()})
 document.getElementById('bootProgress')?.removeAttribute('hidden');document.getElementById('bootHelp')?.setAttribute('hidden','')
 for(let i=0;i<4;i++)artPump()
}
function artPump(){
 if(artLater.running>=4||!artLater.queue.length)return
 let it=artLater.queue.shift(),m=artImages[it.kind][it.id];artLater.running++
 m.onload=m.onerror=()=>{artLater.running--;artArrived(it);artPump()}
 m.src=ART[it.kind][it.id]
}
// Something is needed now: it jumps the queue.
function artWant(kind,id){
 let q=artLater.queue,i=q.findIndex(t=>t.kind===kind&&t.id==id);if(i<0)return
 q.unshift(...q.splice(i,1));artPump()
}
function artArrived(it){
 let f=artLater.first
 if(f?.delete(it)){
  artLater.loaded+=ART_BYTES[it.kind][it.id];artProgress(artLater.loaded/artLater.total*.9)
  if(!f.size){artLater.first=null;artLater.done()}
 }
 // Canvases drawn from a stand-in are painted again, and the rug in hand redraws its layers.
 let key=it.kind+it.id,m=artImages[it.kind][it.id]
 if(it.id==='logo'||it.id==='table_oak')bootArt()
 // A picture that could not be fetched must not hold up the start for ever.
 if(it.kind==='rug'&&!m.naturalWidth)(artLater.failed||=new Set).add(+it.id)
 for(let c of artLater.canvases[key]||[])if(c.width&&m.naturalWidth)c.getContext('2d').drawImage(m,0,0,c.width,c.height)
 delete artLater.canvases[key]
 if(it.kind==='rug'&&typeof engine!=='undefined'&&engine&&engine.id==it.id){engine.changed=new Set(engine.layers);engine.dirty=true;if(typeof redraw!=='undefined')redraw=true;artBootDone()}
}
function artProgress(k){let b=document.querySelector('#bootProgress i');if(b)b.style.width=Math.round(k*100)+'%'}
// The loading screen goes once the rug on the table can be shown as it is.
function artBootDone(){
 if(artLater.booted)return
 if(window.ART_FILES&&!artLater.failed?.has(engine?.id)&&typeof engine!=='undefined'&&engine&&!artImages.rug[engine.id]?.naturalWidth&&ART.rug[engine.id])return
 artLater.booted=true;artProgress(1);document.getElementById('boot')?.remove()
 for(let f of artLater.waiting.splice(0))f()
}
// Panels sit above everything, the loading screen too, so nothing may open before that is gone.
function whenBooted(f){artLater.booted?f():artLater.waiting.push(f)}
// Table and logo on the loading screen, as soon as they are there.
function bootArt(){
 let b=document.getElementById('boot'),wood=artOf('tex','table_oak'),logo=artOf('icon','logo');if(!b)return
 if(wood)b.style.backgroundImage='url("'+wood.src+'")'
 if(logo&&!b.querySelector('.bootLogo')){let i=new Image;i.className='bootLogo';i.alt='';i.src=logo.src;b.querySelector('.bootCard').prepend(i)}
}
window.renderRug=function(id,width=1200,kind=width>400?'rug':'thumb'){
 let c=document.createElement('canvas');c.width=width;c.height=Math.round(width*2/3)
 let g=c.getContext('2d'),m=artImages[kind][id]
 g.imageSmoothingQuality='high'
 if(window.ART_FILES&&!m?.naturalWidth&&ART[kind][id]){(artLater.canvases[kind+id]||=[]).push(c);artWant(kind,id);m=artImages.thumb[id]}
 if(m?.naturalWidth)g.drawImage(m,0,0,c.width,c.height);else{g.fillStyle='#d8c6a4';g.fillRect(0,0,c.width,c.height)}
 return c
}
// A painted picture if there is one. Everything drawn by code stays as the fallback.
const artOf=(kind,key)=>{let m=artImages[kind][key];return m?.naturalWidth?m:null}
// Picture of a lost thing or a shop item, keyed by the file name in art/icons. On the web an <img> fetches its file itself if it has not come yet.
const artIcon=(key,cls='goodArt')=>'<img class="'+cls+'" alt="" draggable="false" src="'+artSrc('icon',key)+'">'

// The fringe is painted in plain cotton and dyed with the rug's own colour. id 0 leaves it plain.
const FRINGE_PLAIN=[250,236,208],fringeDyes={}
function fringeDye(id){
 let m=id&&artOf('thumb',id);if(!m)return FRINGE_PLAIN
 if(fringeDyes[id])return fringeDyes[id]
 let c=document.createElement('canvas'),g=c.getContext('2d'),sum=[0,0,0];c.width=24;c.height=16;g.drawImage(m,0,0,24,16)
 let d=g.getImageData(0,0,24,16).data;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)sum[k]+=d[i+k]/384
 // The dye keeps the hue but never gets dark, so the threads stay readable.
 let lift=205/Math.max(...sum,1);return fringeDyes[id]=sum.map((v,k)=>Math.round(v*lift*.55+FRINGE_PLAIN[k]*.45))
}
let fringeNow=''
function dyeFringe(id){
 let v='rgb('+fringeDye(id)+')',m=artOf('tex','fringe'),mat=document.getElementById('mat')
 if(m&&!mat.classList.contains('fringed')){mat.classList.add('fringed');mat.style.setProperty('--fringe','url("'+m.src+'")')}
 if(v!==fringeNow)mat.style.setProperty('--dye',fringeNow=v)
}
