// The hall: which rugs hang on the wall, themes they form, and finer copies of a rug that is already there.
const STAR=[1,3,7],STAR_MAX=3,THEME_PAY=[24,50]
// Name, rugs, what visitors say. Three on show make a theme, five a full one.
const THEMES=[
 ['海边',[5,8,10,12,27,37,46],'有位访客脱了鞋，说地上好像有沙子。'],
 ['茶点时间',[3,9,13,16,23,24],'访客看完都饿了，隔壁面包房托人来道谢。'],
 ['大花园',[7,13,18,21,30,34,39,49,50],'一只蝴蝶在展厅里绕了三圈，没找到花蜜。'],
 ['山里人家',[1,11,15,20,22,33,35],'有人在毯子前深吸了一口气，说空气真好。'],
 ['远行',[19,26,29,36,41,43,48],'一位访客当场订了车票。'],
 ['庭院深深',[18,27,31,37,39,47],'大家说话的声音都不自觉地变小了。'],
 ['好戏开场',[36,40,42,44,47,48],'有人看完鼓了掌，全场跟着鼓。'],
 ['夜里',[4,10,17,33,46],'值夜班的人下班后常来坐坐。'],
 ['手艺人',[2,6,14,17,32,38,45],'老师傅凑得很近，数了半天针脚。'],
 ['少即是多',[1,4,6,20,25],'有人盯着看了十分钟，说看懂了。']
]
const worth=id=>VISIT[RUGS[id-1].tier]+STAR[RUGS[id-1].tier]*(save.star[id]||0)
const stars=id=>'★'.repeat(save.star[id]||0)
// All themes with at least one rug on show, strongest first.
function themesOn(shown){
 return THEMES.map(([name,ids,line])=>{let n=ids.filter(id=>shown.includes(id)).length;return {name,ids,line,n,pay:n>=5?THEME_PAY[1]:n>=3?THEME_PAY[0]:0}}).filter(t=>t.n).sort((a,b)=>b.pay-a.pay||b.n-a.n)
}
const themePay=shown=>themesOn(shown).reduce((n,t)=>n+t.pay,0)
function pinWall(id){
 let i=save.hall.indexOf(id)
 if(i>=0)save.hall.splice(i,1)
 else if(save.hall.length>=stands())return notifyUser('展位都由你挑满了，先取下一块')
 else save.hall.push(id)
 persist();details(id)
}
function autoWall(){save.hall=[];persist();gallery(filter)}
function themeNote(){
 let shown=onShow(),all=themesOn(shown),on=all.filter(t=>t.pay),near=all.find(t=>t.n===2||t.n===4)
 let hint=''
 if(near){let own=near.ids.find(id=>save.hung.includes(id)&&!shown.includes(id));hint='<p class="near">「'+near.name+'」再挂 1 块就'+(near.n===2?'成主题':'圆满')+(own?'，馆里的'+RUGS[own-1].name+'正合适。':'。')+'</p>'}
 return '<div class="themes">'+on.map(t=>'<div><b>'+t.name+(t.n>=5?' · 圆满':'')+'</b><small>'+t.n+' 块在展　每单 ✦ +'+t.pay+'</small><p>'+t.line+'</p></div>').join('')+hint+
 (save.hall.length?'<p class="near">你亲手挑了 '+save.hall.length+' 块，其余展位自动补上。<button onclick="autoWall()">全部交给自动</button></p>':'<p class="near">点开一块毯子，可以把它固定在墙上。同主题凑够 3 块，访客会更喜欢。</p>')+'</div>'
}
