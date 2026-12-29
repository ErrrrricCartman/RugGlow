// Table tops sold in the shop: hue, saturation and lightness. Felt and marble have no planks.
const TABLES={oak:[34,61,71],walnut:[22,40,41],pale:[40,34,83],felt:[152,34,31],marble:[210,14,90]}
let tableTop='oak'
function workshop(){
let c=document.querySelector('#wood'),W=c.width=innerWidth*1.4,H=c.height=innerHeight*1.4,g=c.getContext('2d'),s=82,r=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
let photo=artOf('tex','table_'+tableTop)
let strip=145,[hue,sat,light]=TABLES[tableTop],plain=photo||tableTop==='felt'||tableTop==='marble'
if(plain){g.fillStyle='hsl('+hue+' '+sat+'% '+light+'%)';g.fillRect(0,0,W,H)}
if(photo){let k=Math.max(W/photo.naturalWidth,H/photo.naturalHeight),w=photo.naturalWidth*k,h=photo.naturalHeight*k;g.imageSmoothingQuality='high';g.drawImage(photo,(W-w)/2,(H-h)/2,w,h)}
if(!photo&&tableTop==='marble')for(let i=0;i<26;i++){
 let x=r()*W,y=r()*H,a=.5+r()*.5;g.beginPath();g.moveTo(x,y);g.lineWidth=.8+r()**3*9;g.strokeStyle=['#7d889440','#9aa4ae50','#c8a76a38'][i%3]
 for(let j=0;j<60;j++){a=Math.max(.1,Math.min(1.3,a+(r()-.5)*.5));x+=Math.cos(a)*26;y+=Math.sin(a)*26;g.lineTo(x,y)}
 g.stroke()
}
for(let y=-70;y<H&&!plain;y+=strip){
 let grad=g.createLinearGradient(0,y,0,y+strip),h=hue+r()*3,v=light+r()*7
 for(let [a,b] of [[0,9],[.025,2],[.3,0],[.97,-3],[1,-15]])grad.addColorStop(a,'hsl('+h+' '+sat+'% '+(v+b)+'%)')
 g.fillStyle=grad;g.fillRect(0,y,W,strip)
 let x=r()*W,cy=y+40+r()*60
 g.save();g.clip(new Path2D('M0 '+y+'h'+W+'v145H0Z'))
 for(let i=0;i<240;i++){
 let b=y+r()*strip,f=r()*6.28
 g.beginPath();g.lineWidth=.4+r()**4*3;g.strokeStyle=r()<.6?'#87441412':'#fff5c721'
 let start=r()*W-500
 for(let j=start;j<start+850;j+=6){
 let a=(j-x)/130,k=b-cy
 g.lineTo(j,b+Math.sin(j/85+f)*1.3+Math.sin(j/160+y)*5+Math.sign(k)*18*Math.exp(-a*a-Math.abs(k)/24)+r()*.9)
 }g.stroke()
 }
 for(let i=1;i<8;i++){g.strokeStyle='#8a502224';g.beginPath();g.ellipse(x,cy,4*i,1.35*i,.03,0,7);g.stroke()}
 g.restore()
}
if(!photo){let d=g.getImageData(0,0,W,H);for(let i=0;i<d.data.length;i+=4){let n=r()*11-5;for(let k=0;k<3;k++)d.data[i+k]+=n}g.putImageData(d,0,0)}
g.save();g.filter='blur(32px)';g.fillStyle='#fff6c454';g.transform(1,0,-.68,1,W*.09,0)
for(let j=0;j<3;j++)g.fillRect(j*W*.28,-80,W*.24,H+200)
g.restore()
function sprite(m,x,y,w,turn){g.save();g.translate(x,y);g.rotate(turn);g.shadowColor='#3f250f80';g.shadowBlur=w*.07;g.shadowOffsetY=w*.05;g.drawImage(m,-w/2,-w/2,w,w);g.restore()}
function plant(x,y,z){
 if(artOf('tex','plant'))return sprite(artOf('tex','plant'),x,y,370*z,x<W/2?.3:2.6)
 g.save();g.translate(x,y);g.scale(z,z)
 function circle(b,col){g.fillStyle=col;g.beginPath();g.arc(0,0,b,0,7);g.fill()}
 g.shadowColor='#50321780';g.shadowBlur=32;g.shadowOffsetY=28;circle(98,'#b18b5c');g.shadowBlur=g.shadowOffsetY=0;circle(94,'#fff4da');circle(82,'#594831')
 for(let j=0;j<32;j++){
 g.save();g.rotate(j*2.4);let l=(1.25-j/40)*(.85+r()*.42);g.scale(l,l);g.translate(0,-10)
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-53,-39,-44,-114,6,-159);g.bezierCurveTo(49,-81,46,-23,0,0)
 let a=g.createLinearGradient(-40,0,40,0);a.addColorStop(0,'#354f25');a.addColorStop(.48,j%2?'#698834':'#4a692a');a.addColorStop(.51,'#97ad50');a.addColorStop(1,'#577b36')
 g.fillStyle=a;g.shadowBlur=13;g.shadowOffsetY=12;g.fill();g.shadowBlur=g.shadowOffsetY=0;g.clip()
 for(let k=0;k<20;k++){g.beginPath();g.moveTo(1,-k*7);g.quadraticCurveTo(22,-14-k*7,34,-50-k*7);g.strokeStyle='#ffffae32';g.stroke()}
 g.restore()
 }g.restore()
}
let unit=Math.min(W/1720,H/1100)
plant(36*unit,120*unit,unit)
plant(W+48*unit,H-32*unit,unit*.86)
// Folded spa linens
if(artOf('tex','linen'))return sprite(artOf('tex','linen'),W-58*unit,130*unit,330*unit,.33)
g.save();g.translate(W-58*unit,144*unit);g.rotate(.33);g.scale(unit,unit)
for(let j=0;j<2;j++){
 g.save();g.translate(j*26,-j*26);g.rotate(j*-.11);g.shadowColor='#58361e70';g.shadowBlur=22;g.shadowOffsetY=17
 g.fillStyle=j?'#fff1ce':'#91a487';g.beginPath();g.roundRect(-115,-104,255,216,24);g.fill();g.shadowBlur=g.shadowOffsetY=0;g.clip()
 for(let k=0;k<13000;k++){g.fillStyle=r()<.5?'#75503722':'#ffffff88';g.fillRect(r()*260-115,r()*220-105,2,2)}
 for(let k of [65,72,84]){g.fillStyle=j?'#bc855d':'#586f4b';g.fillRect(-120,k,270,k===72?7:2)}
 g.restore()
}g.restore()
}
window.addEventListener('resize',workshop);workshop()
