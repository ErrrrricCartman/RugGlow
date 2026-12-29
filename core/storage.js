const $=id=>document.getElementById(id),key='rug-glow-v1',tiers=['普通','稀有','传说']
function fresh(){return {version:1,records:{},coins:0,won:[],levels:[0,0,0,0],bought:[2],theme:2,pin:0,skins:[false,false],rare:0,perfect:0,volume:.55,mute:false,total:0,pity:0,found:{},trade:{bought:0,sold:0,spent:0,earned:0,best:0},market:null,job:null,due:0,auto:true,own:[],use:{},yarn:0,guests:{steps:[0,0,0,0],now:0,next:2},hung:[],hall:[],star:{},cat:{pets:0},mail:{told:{},next:3},idle:{music:true,wash:true,speed:1,volume:.6}}}
// Fields added in the second release. Older saves get defaults, damaged values are dropped, history is never rejected for them.
function upgrade(o){
 let base=fresh(),num=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max,plain=v=>v&&typeof v==='object'&&!Array.isArray(v)
 let aff=a=>Array.isArray(a)&&a.length>0&&a.length<3&&a.every(n=>num(n,3)),isJob=j=>plain(j)&&num(j.id,50)&&j.id>0&&aff(j.aff)&&num(j.src,3)&&num(j.cost)
 let clue=c=>Array.isArray(c)&&c.length===3&&[0,1,2].includes(c[0])&&(c[0]===2?/^[epstdfr]$/.test(c[1]):num(c[1],3))&&num(c[2],9)&&typeof CLUES[c[0]][c[1]]?.[c[2]]==='string'
 o.found=plain(o.found)?Object.fromEntries(Object.entries(o.found).filter(([k,n])=>/^\d+$/.test(k)&&num(+k,FINDS.length-1)&&num(n)&&n)):base.found
 let t=plain(o.trade)?o.trade:{};o.trade=Object.fromEntries(Object.keys(base.trade).map(k=>[k,num(t[k])?t[k]:0]))
 let g=plain(o.guests)?o.guests:{},end=GUEST_PAY.length
 o.guests={steps:base.guests.steps.map((_,i)=>num(g.steps?.[i],end)?g.steps[i]:0),now:num(g.now,GUESTS.length-1)?g.now:0,next:num(g.next)?Math.min(g.next,o.total+GUEST_GAP):base.guests.next}
 let told=Array.isArray(o.job?.clues)&&o.job.clues.length<4&&o.job.clues.every(clue)?o.job.clues:null
 let who=o.job?.guest,visit=num(who,GUESTS.length-1)&&GUESTS[who].orders[o.guests.steps[who]]?.id===o.job.id
 o.job=isJob(o.job)?{id:o.job.id,aff:o.job.aff,src:o.job.src,cost:o.job.cost,...visit&&{guest:who},...told&&{clues:told}}:null
 o.market=Array.isArray(o.market)&&o.market.length===3&&o.market.every((m,i)=>isJob(m)&&m.src===i+1&&Array.isArray(m.clues)&&m.clues.length<4&&m.clues.every(clue))?o.market:null
 o.due=num(o.due,9999)?o.due:0;o.auto=o.auto!==false
 // Third batch of fields: the bigger shop. Only known goods that are owned may be in use.
 o.own=Array.isArray(o.own)?[...new Set(o.own)].filter(id=>GOODS.some(g=>g.id===id&&g.legacy===undefined)):[]
 GUESTS.forEach((g,i)=>{if(o.guests.steps[i]===end&&!o.own.includes(g.gift))o.own.push(g.gift)})
 o.use=plain(o.use)?Object.fromEntries(Object.entries(o.use).filter(([slot,id])=>o.own.includes(id)&&GOODS.some(g=>g.id===id&&slotOf(g)===slot))):{}
 o.yarn=num(o.yarn,60)?o.yarn:0
 // Saves from before the hall do not say what was sold, so every rug in the album counts as kept.
 let known=Object.keys(o.records).map(Number)
 o.hung=Array.isArray(o.hung)?[...new Set(o.hung)].filter(id=>known.includes(id)):known
 // Fourth batch: the hall picked by hand, finer copies, the cat and the letters about lost things.
 o.hall=Array.isArray(o.hall)?[...new Set(o.hall)].filter(id=>o.hung.includes(id)).slice(0,STANDS_MAX):[]
 o.star=plain(o.star)?Object.fromEntries(Object.entries(o.star).filter(([id,n])=>o.hung.includes(+id)&&num(n,STAR_MAX)&&n)):{}
 o.cat={pets:num(o.cat?.pets)?o.cat.pets:0}
 let m=plain(o.mail)?o.mail:{};o.mail={told:plain(m.told)?Object.fromEntries(Object.entries(m.told).filter(([i,n])=>LETTERS[i]&&num(n,LETTERS[i].length)&&n<=(o.found[i]||0)&&n)):{},next:num(m.next)?Math.min(m.next,o.total+LETTER_GAP):base.mail.next}
 let q=plain(o.idle)?o.idle:{};o.idle={music:q.music!==false,wash:q.wash!==false,speed:num(q.speed,2)?q.speed:1,volume:Number.isFinite(q.volume)&&q.volume>=0&&q.volume<=1?q.volume:.6}
 return o
}
function parseSave(raw){
 let o=JSON.parse(raw),num=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max
 if(o.version!==1||!o.records||Array.isArray(o.records)||typeof o.records!=='object'||!num(o.coins)||!num(o.total)||!num(o.rare)||!num(o.perfect)||!num(o.pity)||!num(o.pin,50)||o.pin&&!o.records[o.pin]||!Array.isArray(o.levels)||o.levels.length!==4||!o.levels.every(n=>num(n,3))||!Array.isArray(o.won)||!o.won.every(n=>num(n,awards.length-1))||!Array.isArray(o.bought)||!o.bought.every(n=>num(n,4))||!o.bought.includes(2)||!o.bought.includes(o.theme)||o.theme<2||!Array.isArray(o.skins)||o.skins.length!==2||!o.skins.every(v=>typeof v==='boolean')||typeof o.mute!=='boolean'||!Number.isFinite(o.volume)||o.volume<0||o.volume>1)throw Error()
 let total=0
 for(let [id,r] of Object.entries(o.records)){
 if(!num(+id,50)||String(+id)!==id||+id<1||!num(r.count)||!r.count||!num(r.first)||!num(r.fast)||!num(r.best,100)||r.best<95||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.before))throw Error()
 total+=r.count
 }
 if(total!==o.total)throw Error()
 return upgrade(o)
}
let save=fresh()
function load(){
 let raw=null
 try{
 raw=localStorage.getItem(key);if(!raw)return
 save=parseSave(raw)
 // Keep one untouched copy from before the upgrade.
 if(!('found' in JSON.parse(raw))&&!localStorage.getItem(key+'-phase1'))try{localStorage.setItem(key+'-phase1',raw)}catch{}
 }catch{
 // An unreadable save is set aside instead of being overwritten by the next one.
 if(raw)try{localStorage.setItem(key+'-unreadable',raw)}catch{}
 setTimeout(()=>notifyUser(raw?'存档读不出来，原件已另存，没有覆盖':'无法读取本地存档，请检查浏览器设置'),500)
 }
}
function persist(){
 $('coins').textContent=save.coins
 try{localStorage.setItem(key,JSON.stringify(save))}catch{notifyUser('本地空间不足，请从设置导出存档')}
}
function drawOrder(){
 let n=Math.random(),tier=n<.6?0:n<.88?1:2
 if(save.pity>=2&&RUGS.some(r=>!save.records[r.id]))return pickFrom(RUGS)
 return pickFrom(RUGS.filter(r=>r.tier===tier))
}
function settings(){
 modal('工坊设置','<div class="settings"><label>音效音量　<input type="range" id="vol" min="0" max="100" value="'+Math.round(save.volume*100)+'"></label><p><label>挂机音乐音量　<input type="range" id="tuneVol" min="0" max="100" value="'+Math.round(save.idle.volume*100)+'"></label></p><p>按数字 1–8 切换工具，按空格换成建议工具，按 Esc 退出纯享。清洁度达到 95% 即可验货，达到 99% 自动补满。</p><h3>JSON 存档码</h3><textarea id="code" placeholder="在这里粘贴存档码"></textarea><div class="tabs"><button id="export">导出并复制</button><button id="import">导入存档</button></div><p id="status"></p></div>')
 $('vol').oninput=e=>{save.volume=e.target.value/100;save.mute=false;soundButton();persist()}
 $('tuneVol').oninput=e=>{save.idle.volume=e.target.value/100;persist()}
 $('vol').onchange=()=>audio.sample()
 $('export').onclick=async()=>{
 $('code').value=JSON.stringify(save);$('code').select()
 try{await navigator.clipboard.writeText($('code').value);$('status').textContent='已复制到剪贴板'}catch{$('status').textContent='存档码已选中，请复制保存'}
 }
 $('import').onclick=()=>{if($('code').value.trim()==='debug'){debugPanel(true);closePanel();return}try{let obj=parseSave($('code').value);if(confirm('用这份存档替换当前记录？当前清洗进度将重置。')){deal=null;save=obj;persist();soundButton();boot()}}catch{$('status').textContent='存档码格式或数据有误，原记录已保留。'}}
}
