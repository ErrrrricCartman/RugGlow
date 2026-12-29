// Test panel. Open the page with #debug at the end of the address, or import the word debug in the settings.
const debugActions=[
 ['小猫',()=>{fun.cat=null;startCat()}],
 ['挖宝',()=>{let hidden=engine.finds.find(o=>!o.on),q;if(!hidden){for(let i=0;i<60;i++){q={x:15+Math.random()*90,y:12+Math.random()*56};if(engine.finds.every(o=>Math.hypot(o.x-q.x,o.y-q.y)>15))break}engine.finds.push(hidden={...q,near:[],id:pickFind(order.id)})}hidden.on=true;engine.events.push({type:'find',o:hidden});hud()}],
 ['狂热模式',startFever],
 ['水压暴走',()=>{choose(5);startSurge()}],
 ['出金前兆',()=>{maskSweep(()=>true,order.tier===2?'255,205,60':'186,110,255',1.5)}],
 ['洗净一片',()=>{let i=engine.bloomed.indexOf(false);if(i<0)return;for(let p=0;p<engine.cells;p++)if(engine.region[p]===i)for(let k of ['hardDirt','dust','hair','oil','stain','foam','loose','mud','water','wetMask'])engine[k][p]=0;engine.changed=new Set(engine.layers);engine.last=0;engine.dirty=true}],
 ['免费高稀有货摊',()=>{if(!started||paid||confirm('放弃当前这块毯子，去看测试货摊？')){save.job=null;save.market=stock(1,true);paid=true;market()}}],
 ['熟客上门',()=>{if(storiesTold()===GUESTS.length)return notifyUser('四位熟客的故事都讲完了');if(!started||paid||confirm('放弃当前这块毯子，去货摊见熟客？')){save.job=null;save.guests.next=0;save.guests.now=guestAfter(save.guests.now+GUESTS.length-1);paid=true;market()}}],
 ['活过来',()=>{wakeUp();if(!fun.alive)notifyUser('这一款不会动')}],
 ['失主来信',()=>{save.found[save.total%12]=(save.found[save.total%12]||0)+1;save.mail.next=0;persist();notifyUser('下次去货摊能看到来信（熟客在时不来）')}],
 ['小猫亲近 +3',()=>{save.cat.pets+=3;persist();notifyUser('摸过 '+save.cat.pets+' 次')}],
 ['+500 金币',()=>{save.coins+=500;persist()}]
]
function debugPanel(force){
 $('debug')?.remove();if(force!==true&&location.hash!=='#debug')return
 let b=document.createElement('div');b.id='debug';b.innerHTML='<b>调试（会写入当前存档）</b>'
 for(let [name,run] of debugActions){let e=document.createElement('button');e.textContent=name;e.onclick=()=>{started||=performance.now();run();redraw=true};b.append(e)}
 document.body.append(b)
}
window.addEventListener('hashchange',debugPanel)
debugPanel()
