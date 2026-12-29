// Share card for a finished rug: a picture with the rug, its numbers and a QR code to the web game.
const SHARE_URL='https://rug.shudaoshi.com/'

// QR code, byte mode, error correction M, versions 1 to 6. Enough for a short link without a library. After Nayuki's QR Code generator.
function qrMatrix(text){
 let bytes=[...new TextEncoder().encode(text)],ver=1,ECC=[10,16,26,18,24,16],BLOCKS=[1,1,1,2,2,4]
 let raw=v=>{let r=(16*v+128)*v+64;if(v>=2){let n=Math.floor(v/7)+2;r-=(25*n-10)*n-55}return r}
 let cap=v=>Math.floor(raw(v)/8)-ECC[v-1]*BLOCKS[v-1]
 while(ver<=6&&4+8+bytes.length*8>cap(ver)*8)ver++
 if(ver>6)throw new Error('QR text too long')
 let size=ver*4+17,ecLen=ECC[ver-1],nBlocks=BLOCKS[ver-1],total=Math.floor(raw(ver)/8),dataLen=total-ecLen*nBlocks
 // Data bits: mode, length, bytes, terminator, then pad bytes.
 let bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>>i&1)}
 put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8))
 put(0,Math.min(4,dataLen*8-bits.length));put(0,(8-bits.length%8)%8)
 for(let p=0xEC;bits.length<dataLen*8;p^=0xEC^0x11)put(p,8)
 let data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2))
 // Reed-Solomon over GF(256), then blocks interleaved.
 let mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=(y>>>i&1)*x}return z&255}
 let div=Array(ecLen).fill(0);div[ecLen-1]=1;for(let i=0,root=1;i<ecLen;i++){for(let j=0;j<ecLen;j++){div[j]=mul(div[j],root);if(j+1<ecLen)div[j]^=div[j+1]}root=mul(root,2)}
 let rem=d=>{let r=Array(ecLen).fill(0);for(let b of d){let f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r}
 let short=nBlocks-total%nBlocks,shortLen=Math.floor(total/nBlocks),blocks=[]
 for(let i=0,k=0;i<nBlocks;i++){let d=data.slice(k,k+=shortLen-ecLen+(i<short?0:1)),e=rem(d);if(i<short)d.push(0);blocks.push(d.concat(e))}
 let words=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==shortLen-ecLen||j>=short)words.push(b[i])})
 // Function patterns.
 let m=[...Array(size)].map(()=>Array(size).fill(false)),fn=[...Array(size)].map(()=>Array(size).fill(false))
 let set=(x,y,d)=>{m[y][x]=d;fn[y][x]=true}
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(let [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){let x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<size&&y>=0&&y<size)set(x,y,d!==2&&d!==4)}
 if(ver>1){let p=[6,size-7];for(let a of p)for(let b of p)if(!(a===6&&b===6||a===6&&b===size-7||a===size-7&&b===6))for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
 let format=mask=>{
  let d=mask,r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);let b=(d<<10|r)^0x5412,bit=i=>(b>>>i&1)===1
  for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i))
  for(let i=0;i<8;i++)set(size-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,size-15+i,bit(i));set(8,size-8,true)
 }
 format(0)
 // Codewords in the zigzag, then the mask that scores best.
 for(let right=size-1,i=0;right>=1;right-=2){if(right===6)right=5
  for(let v=0;v<size;v++)for(let j=0;j<2;j++){let x=right-j,y=(right+1&2)===0?size-1-v:v;if(!fn[y][x]&&i<words.length*8){m[y][x]=(words[i>>>3]>>>7-(i&7)&1)===1;i++}}}
 let masks=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0]
 let apply=k=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fn[y][x]&&masks[k](x,y))m[y][x]=!m[y][x]}
 let score=()=>{let s=0,dark=0
  for(let a=0;a<2;a++)for(let i=0;i<size;i++){let run=1;for(let j=1;j<size;j++){let p=a?m[j][i]:m[i][j],q=a?m[j-1][i]:m[i][j-1];if(p===q){run++;if(run===5)s+=3;else if(run>5)s++}else run=1}}
  for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){let c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])s+=3}
  m.forEach(r=>r.forEach(c=>dark+=c));return s+Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10}
 let best=0,low=Infinity
 for(let k=0;k<8;k++){apply(k);format(k);let s=score();if(s<low){low=s;best=k}apply(k)}
 apply(best);format(best);return m
}

// The tier as a plate over the lower edge of the rug, in the colours of the result page.
function tierPlate(g,info,x,y,font){
 let k=info.rank||0,[top,low,ring,ink]=[['#fff9e8','#efddb5','#a8743f','#805126'],['#f7f6ff','#c5bfe6','#8f8abb','#4a3791'],['#ffe9a8','#e0a93a','#8a5a14','#8c2416']][k],m=k&&artOf('icon',k===2?'ui_legend':'ui_rare'),w=m?196:140,h=48
 g.save();g.textAlign='center';let f=g.createLinearGradient(0,y-h/2,0,y+h/2);f.addColorStop(0,top);f.addColorStop(1,low)
 g.shadowColor='#3a200c80';g.shadowBlur=12;g.shadowOffsetY=5;g.fillStyle=f;g.beginPath();if(g.roundRect)g.roundRect(x-w/2,y-h/2,w,h,24);else g.rect(x-w/2,y-h/2,w,h);g.fill();g.shadowColor='transparent'
 g.lineWidth=4;g.strokeStyle=ring;g.stroke();g.fillStyle=ink;g.font=font(800,28);g.fillText(info.tier,x+(m?26:0),y+10)
 if(m)g.drawImage(m,x-w/2-6,y-38,76,76)
 g.restore()
}
// Draws the card. The canvas is the picture that gets copied or saved.
function shareCanvas(info){
 let W=900,c=document.createElement('canvas'),g=c.getContext('2d'),font=(w,s)=>w+' '+s+'px "Microsoft YaHei UI","PingFang SC",sans-serif'
 // The story is wrapped first, so the card is just as tall as it needs to be.
 g.font=font(500,22);let lines=[],line='';for(let ch of info.story||''){if(g.measureText(line+ch).width>W-160){lines.push(line);line=ch}else line+=ch}if(line)lines.push(line)
 if(lines.length>3){lines=lines.slice(0,3);lines[2]=lines[2].slice(0,-1)+'…'}
 let q=qrMatrix(SHARE_URL),n=q.length,cell=Math.floor(200/(n+8)),qs=cell*(n+8)
 let H=118+760*2/3+78+48+36*lines.length+70+qs+90;c.width=W;c.height=H
 g.fillStyle='#fffaea';g.fillRect(0,0,W,H)
 let wood=artOf('tex','table_oak');if(wood){g.save();g.globalAlpha=.9;g.drawImage(wood,0,0,W,560);g.restore()}else{g.fillStyle='#d9a066';g.fillRect(0,0,W,560)}
 // Brand.
 let logo=artOf('icon','logo');if(logo)g.drawImage(logo,40,30,64,64)
 g.fillStyle='#3d2614';g.font=font(800,34);g.fillText('洗地毯',logo?116:40,70);g.font=font(800,16);g.fillText('R U G   G L O W',logo?118:42,94)
 // The rug, with its fringe.
 let rw=760,rh=rw*2/3,rx=(W-rw)/2,ry=118
 g.save();g.shadowColor='#3a200c88';g.shadowBlur=26;g.shadowOffsetY=12;g.fillStyle='#765135';g.fillRect(rx-4,ry-4,rw+8,rh+8);g.restore()
 let cotton=artOf('tex','fringe')
 if(cotton){
 // Dyed tile first, then stacked down both sides.
 let t=document.createElement('canvas'),h=t.getContext('2d'),fw=32,n=Math.round((rh-8)/(fw*cotton.naturalHeight/cotton.naturalWidth)),fh=(rh-8)/n;t.width=fw*3;t.height=Math.round(fh*3)
 h.drawImage(cotton,0,0,t.width,t.height);h.globalCompositeOperation='multiply';h.fillStyle='rgb('+fringeDye(info.id)+')';h.fillRect(0,0,t.width,t.height);h.globalCompositeOperation='destination-in';h.drawImage(cotton,0,0,t.width,t.height)
 g.save();g.shadowColor='#3a200c70';g.shadowBlur=5;g.shadowOffsetY=3
 for(let i=0;i<n;i++){let y=ry+4+i*fh;g.drawImage(t,rx-fw,y,fw,fh);g.save();g.translate(rx+rw+fw,y);g.scale(-1,1);g.drawImage(t,0,0,fw,fh);g.restore()}
 g.restore()
 }else{g.fillStyle='#f0d8ac';for(let y=ry+4;y<ry+rh-4;y+=8){g.fillRect(rx-26,y,24,4);g.fillRect(rx+rw+2,y,24,4)}}
 g.drawImage(renderRug(info.id,1200),rx,ry,rw,rh)
 // Name and numbers.
 let y=ry+rh+78;g.textAlign='center';g.fillStyle='#493928';g.font=font(800,46);g.fillText(info.name,W/2,y)
 g.font=font(700,24);g.fillStyle='#805126';g.fillText('洁净度 '+info.p+'%　·　用时 '+info.time,W/2,y+=48)
 tierPlate(g,info,W/2,ry+rh+2,font)
 g.font=font(500,22);g.fillStyle='#6b5843'
 for(let l of lines)g.fillText(l,W/2,y+=36)
 // QR code and the link.
 let qx=70,qy=H-qs-60
 g.fillStyle='#f3e6c8';g.beginPath();if(g.roundRect)g.roundRect(40,qy-30,W-80,qs+60,26);else g.rect(40,qy-30,W-80,qs+60);g.fill()
 g.fillStyle='#fff';g.fillRect(qx,qy,qs,qs);g.fillStyle='#2c2018'
 q.forEach((r,yy)=>r.forEach((d,xx)=>{if(d)g.fillRect(qx+(xx+4)*cell,qy+(yy+4)*cell,cell,cell)}))
 g.textAlign='left';let tx=qx+qs+40
 g.fillStyle='#493928';g.font=font(800,32);g.fillText('我把这块毯子洗得焕然一新',tx,qy+60)
 g.font=font(600,24);g.fillStyle='#6b5843';g.fillText('扫码一起来洗地毯，手机打开就能玩',tx,qy+108)
 g.font=font(700,24);g.fillStyle='#526f43';g.fillText(SHARE_URL.replace(/^https:\/\/|\/$/g,''),tx,qy+156)
 return c
}

// Opens the card over the result. Copy needs a secure page; saving falls back to a long press on the picture.
function shareCard(){
 let info=window.shareInfo;if(!info)return
 let c=shareCanvas(info),url=c.toDataURL('image/png'),name='洗地毯-'+info.name+'.png'
 let d=document.getElementById('shareSheet');if(!d){d=document.createElement('dialog');d.id='shareSheet';document.body.append(d)}
 let canFile=f=>navigator.canShare?.({files:[f]})
 d.innerHTML='<img src="'+url+'" alt="分享图"><p>手机上也可以长按图片保存</p><div class="choice"><button class="primary" data-k="copy">复制图片</button><a class="button" download="'+name+'" href="'+url+'">保存图片</a><button data-k="share" hidden>分享到…</button><button data-k="close">关闭</button></div>'
 let say=t=>{d.querySelector('p').textContent=t}
 c.toBlob(blob=>{
  let file=new File([blob],name,{type:'image/png'})
  if(canFile(file))d.querySelector('[data-k=share]').hidden=false
  d.querySelector('[data-k=share]').onclick=()=>navigator.share({files:[file],title:'洗地毯',text:SHARE_URL}).catch(()=>{})
  d.querySelector('[data-k=copy]').onclick=()=>{
   if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')return say('这个浏览器不支持复制图片，请长按图片或点“保存图片”')
   navigator.clipboard.write([new ClipboardItem({'image/png':blob})]).then(()=>say('已复制，可以直接粘贴到聊天里'),()=>say('复制没成功，请长按图片或点“保存图片”'))
  }
 },'image/png')
 d.querySelector('[data-k=close]').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
