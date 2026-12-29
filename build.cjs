// Run node build.cjs after cloning or changing the game. No npm dependencies.
// RugGlow.html: one file with every picture inside, for playing offline.
// web/: the page with its pictures as separate files, for a server. Far less to download before the game starts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
require('./pack.cjs')
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8').replace(/^\uFEFF/,'')
const page=art=>read('index.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+(file==='artData.js'?art:read(file))+'\n</script>')
fs.writeFileSync(__dirname+'/RugGlow.html',page(read('artData.js')))

// Each picture keeps its name, and a hash of its bytes in the query so a changed picture is never served from cache.
const web=path.join(__dirname,'web'),art=path.join(__dirname,'art')
// Its contents are cleared rather than the folder itself, which fails on Windows while a shell sits in it.
fs.mkdirSync(web,{recursive:true});for(let f of fs.readdirSync(web))fs.rmSync(path.join(web,f),{recursive:true,force:true})
const sets={rug:['rugs',Number],thumb:['thumbs',Number],icon:['icons',String],tex:['tex',String]},map={},bytes={}
for(let [kind,[dir,key]] of Object.entries(sets)){
 map[kind]={};bytes[kind]={};fs.mkdirSync(path.join(web,'art',dir),{recursive:true})
 for(let f of fs.readdirSync(path.join(art,dir)).filter(f=>f.endsWith('.webp')).sort()){
  let data=fs.readFileSync(path.join(art,dir,f)),id=key(f.slice(0,-5));fs.writeFileSync(path.join(web,'art',dir,f),data)
  bytes[kind][id]=data.length;map[kind][id]='art/'+dir+'/'+f+'?v='+crypto.createHash('sha1').update(data).digest('hex').slice(0,8)
 }
}
fs.writeFileSync(path.join(web,'index.html'),page('window.ART_FILES=true\nwindow.ART='+JSON.stringify(map)+'\nwindow.ART_BYTES='+JSON.stringify(bytes)))
console.log('web/index.html '+(fs.statSync(path.join(web,'index.html')).size>>10)+' KB')
