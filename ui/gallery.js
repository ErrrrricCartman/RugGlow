let filter=-1
function galleryTabs(on){
 return '<div class="tabs">'+[['挂毯墙','gallery()'],['失物招领盒　'+Object.keys(save.found).length+'/'+FINDS.length,'lostBox()'],['成就　'+save.won.length+'/'+awards.length,'trophies()'],['熟客　'+storiesTold()+'/'+GUESTS.length,'guestBook()'],['我的小店','shop(\'room\')']].map(([t,f],i)=>'<button class="'+(i===on?'on':'')+'" onclick="'+f+'">'+t+'</button>').join('')+'</div>'
}
function lostBox(){
 modal('收藏室',galleryTabs(1)+'<p>洗毯子时从泥里捡到的小东西。熟客不在的时候，失主会写信到货摊来认领。</p><div class="cards lost">'+FINDS.map(([n,d],i)=>{
 let got=save.found[i]
 return '<article class="'+(got?'gold':'unknown')+'"><div class="findArt">'+findArt(i)+'</div><b>'+(got?n:'还没找到')+'</b><p>'+(got?d:'也许就压在下一块泥底下')+'</p>'+(got?'捡到 '+got+' 次　还在盒里 '+heldFinds(i)+' 件':'')+(i===10&&got?'<button onclick="ringBell()">摇一摇</button>':'')+(save.mail.told[i]?'<details><summary>来信 '+save.mail.told[i]+' / '+LETTERS[i].length+'</summary>'+lettersOf(i)+'</details>':'')+'</article>'
 }).join('')+'</div>')
}
function gallery(f=-1){
 filter=f
 let n=Object.keys(save.records).length,nums=counts(),theme='wall '+wallNow()
 modal('收藏室',galleryTabs(0)+'<h3>图鉴进度　'+n+' / 50</h3><div class="track"><i style="width:'+n*2+'%"></i></div>'+hallNote()+'<div class="tabs">'+['全部',...tiers].map((v,i)=>'<button class="'+(i===f+1?'on':'')+'" onclick="gallery('+(i-1)+')">'+v+(i?' '+nums[i-1]+'/'+[0,25,15,10][i]:'')+'</button>').join('')+'</div><div class="grid" id="grid"></div>',theme)
 let items=RUGS.filter(r=>f<0||f===r.tier).sort((a,b)=>(b.id===save.pin)-(a.id===save.pin))
 let shown=onShow()
 for(let r of items){
 let b=document.createElement('button'),got=save.records[r.id],pin=r.id===save.pin
 b.disabled=!got;b.className='exhibit t'+r.tier+(pin?' pin':'')
 b.innerHTML='<div class="piece">'+(got?'':'?')+'</div><span>'+(pin?'★ 主展品 · ':'')+String(r.id).padStart(2,'0')+'　'+(got?r.name+' '+stars(r.id):'未解锁')+'</span>'+(got?'<em>'+(shown.includes(r.id)?(save.hall.includes(r.id)?'亲手挂的　':'在展　')+'每单 ✦ '+worth(r.id):save.hung.includes(r.id)?'在馆':'已卖出或归还')+'</em>':'')
 if(got){b.firstChild.append(pin?renderRug(r.id,960):renderRug(r.id,480,'thumb'));if(r.tier)b.firstChild.insertAdjacentHTML('beforeend','<i class="tierMark" title="'+tiers[r.tier]+'">'+artIcon(r.tier===2?'ui_legend':'ui_rare','')+tiers[r.tier]+'</i>');b.onclick=()=>details(r.id)}
 $('grid').append(b)
 }
}
function hallNote(){
 let n=save.hung.length,more=stands()<STANDS_MAX?'再挂 '+(STAND_EVERY-n%STAND_EVERY)+' 块多一个展位':'展位已经开满'
 return '<p class="hallNote"><b>每单参观收入 ✦ '+visitors()+'</b>　在馆 '+n+' 块，占用展位 '+onShow().length+' / '+stands()+'，'+more+'。普通、稀有、传说每单各带来 '+VISIT.join('、')+' 金币，没挑的展位由最值钱的补上。</p>'+themeNote()
}
function details(id){
 let r=RUGS[id-1],d=save.records[id]
 modal('藏品赏析','<button onclick="gallery(filter)">'+icon('back')+' 返回挂毯墙</button><div class="detail"><div><div class="compare"><img src="'+d.before+'"><i></i><input aria-label="清洗前后对比" type="range" id="compare" value="50"></div><div class="row"><span>清洗前</span>拖动对比<span>清洗后</span></div></div><div><small>No. '+String(id).padStart(2,'0')+'　·　'+tiers[r.tier]+'</small><h2>'+r.name+'</h2><p>'+r.story+'</p><p>首次用时 '+clock(d.first)+'　最佳用时 '+clock(d.fast)+'<br>洁净度 '+d.best+'%　累计清洗 '+d.count+' 次'+(save.star[id]?'<br>品相 '+stars(id)+'　每单多带来 ✦ '+STAR[r.tier]*save.star[id]:'')+(THEMES.some(t=>t[1].includes(id))?'<br>适合主题 '+THEMES.filter(t=>t[1].includes(id)).map(t=>t[0]).join('、'):'')+'</p><button class="primary" id="pin">'+(save.pin===id?'取消主展品':'设为 C 位主展品')+'</button>'+(save.hung.includes(id)?'<button onclick="pinWall('+id+')">'+(save.hall.includes(id)?'从墙上取下':'固定在墙上')+'</button>':'')+'<button id="again">弄脏重洗</button></div></div>')
 let c=$('compare').parentNode;c.prepend(renderRug(id,900))
 $('compare').oninput=e=>c.style.setProperty('--split',e.target.value+'%')
 $('pin').onclick=()=>{save.pin=save.pin===id?0:id;persist();gallery(filter)}
 $('again').onclick=()=>{if(paid||!started||confirm('重洗会放下手上这块毯子，洗完后它会从头开始。现在重洗吗？'))start(r)}
}
function trophies(){
 let values=measures();values[20]=Object.keys(save.found).length;values[25]=GOODS.filter(g=>g.kind==='decor'&&owns(g)).length;values[28]=storiesTold()
 modal('收藏室',galleryTabs(2)+'<div class="cards">'+awards.map(([n,d,m=1],i)=>{
 let got=save.won.includes(i)
 return '<article class="'+(got?'gold':'')+'">'+(artImages.icon.ui_trophy?artIcon('ui_trophy','cup')+'<b>':'<b>'+(got?'🏆':'◇')+'　')+n+'</b><p>'+d+'</p>'+(got?'已达成':Math.min(m,values[i]||0)+' / '+m)+'</article>'
 }).join('')+'</div>')
}
