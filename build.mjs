import {biologyFiles} from './biology.mjs'
import fs from 'node:fs'
import {randomBytes,pbkdf2Sync,createCipheriv} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const roots={
 mathematics:'Mathematics_CE_DSE/Quick Study_Math_CP/Revised',
 biology:null,
 chemistry:'Chemistry_DSE/Quick Study_Chem/Draft',
 bafs:'BAFS_DSE/Quick Study_BAFS/Draft',
 economics:'Economics_DSE/Quick Study_Econ/Draft',
 geography:'Geography_DSE/Quick Study_Geography/Draft',
 ths:'THS_DSE/Quick Study_THS/Live_Version'
}
assert(process.env.STUDY_PASSWORD,'Set STUDY_PASSWORD')
const salt=randomBytes(16)
const key=pbkdf2Sync(process.env.STUDY_PASSWORD,salt,600000,32,'sha256')
function encrypt(name,data){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(Buffer.from(name))
 return Buffer.concat([iv,cipher.update(gzipSync(JSON.stringify(data))),cipher.final(),cipher.getAuthTag()]).toString('base64')
}
fs.mkdirSync('docs/icons',{recursive:true})
const counts={}
for(const [name,root] of Object.entries(roots)){
 const bio=name==='biology'?biologyFiles():null
 const read=file=>bio?bio.get(file):fs.readFileSync('../'+root+'/'+file,'utf8')
 const bafs=name==='bafs'
 const ths=name==='ths'
 const topics=name==='economics'||name==='geography'
 const catalog=bafs||ths||topics?[]:JSON.parse(read('assets/catalog.js').split('window.CHAPTERS = ')[1].split(/;\s*(?:window\.|$)/)[0])
 const ids=topics?[...new Set(Array.from(read('index.html').matchAll(/href="([a-z0-9]+)\.html(?:#[^"]*)?"/g),m=>m[1]))].filter(id=>id!=='index')
  :ths?[...new Set(Array.from(read('index.html').matchAll(/href="(M\d+\.U\d+)\.html"/g),m=>m[1]))]
  :bafs?[...new Set(Array.from(read('index.html').matchAll(/href="(p\d+|\d[a-z])\.html(?:#[^"]*)?"/g),m=>m[1]))]
  :catalog.filter(c=>c.published).map(c=>c.id)

 const assets={},pages={},images={}
 if(topics){
  assert(ids.length,'No topics in '+name)
  const icon=read('index.html').match(/class="brand-icon"[^>]*>(<svg[^]*?<\/svg>)/)
  assert(icon,'Missing subject icon for '+name)
  fs.writeFileSync('docs/icons/'+name+'.svg',icon[1])
 }
 if(ths){
  assert(ids.length,'THS directory has no units')
  fs.writeFileSync('docs/icons/sailboat.svg',read('sailboat.svg'))
  assets['style.css']=read('style.css')
  // Keep the subject and unit parameters when students switch language.
  const study=read('study.js')
  assets['study.js']=study.replace(/  all\('a\[href\*="\.html"\]'\)\.forEach[^]*?\n  \}\);/,`  all('a[href^="?subject=ths"]').forEach(a => {
    const url=new URL(a.href)
    url.searchParams.set('lang',lang)
    a.setAttribute('href',url.search+url.hash)
  });`)
  assert.notEqual(assets['study.js'],study,'Check THS language link handling')
 }
 function svg(path){
  return 'data:image/svg+xml;base64,'+Buffer.from(read(path)).toString('base64')
 }
 if(name==='biology'){
  fs.copyFileSync('../Biology_CE_AL_DSE/Quick-Study/assets/dna.svg','docs/icons/dna.svg')
  for(const path of bio.keys())
   if(path.startsWith('assets/images/')&&path.endsWith('.svg')) images[path.split('/').pop()]=svg(path)
 }
 for(const id of ['index',...ids]){
  const file=(bafs||ths||topics||id==='index'?'':'chapters/')+id+'.html'
  let html=read(file)
  if(topics)html=html.replace(/<link rel="icon"[^>]*>/g,'')
  if(bafs||topics)html=html.replace("a.getAttribute('href').split('.')[0]","new URL(a.href).searchParams.get('ch')")
  if(ths)html=html
   .replace(/(?:href="style\.css"|src="study\.js")/g,attr=>'data-resource='+attr.split('=')[1])
   .replaceAll('"sailboat.svg"','"icons/sailboat.svg"')
   .replace(/src="([\w-]+\.png)"/g,(_,path)=>'src="data:image/png;base64,'+fs.readFileSync('../'+root+'/'+path).toString('base64')+'"')
  pages[id]=html
   .replace(/(src|href)="(?:\.\.\/)?(assets\/[^"]+)"/g,(_,attr,path)=>{
     if(bio&&/\.(jpg|png)$/.test(path)){
      const mime=path.endsWith('.jpg')?'image/jpeg':'image/png'
      return attr+'="data:'+mime+';base64,'+read(path).toString('base64')+'"'
     }
     if(path.endsWith('.svg'))return attr+'="'+svg(path)+'"'
     assets[path]??=read(path).replace('location.replace("chapters/" + oldTopic.id + ".html")','location.replace(host.chapterUrl(oldTopic.id))')
     return 'data-resource="'+path+'"'
   })
   .replace(/href="(?:\.\.\/|chapters\/)?(index|ch\d+|p\d+|\d[a-z]|M\d+\.U\d+|[a-z0-9]+)\.html/g,(_,target)=>{
     assert(target==='index'||ids.includes(target),file+' links to '+target)
     return 'href="?subject='+name+(target==='index'?'':'&amp;ch='+target)
   })
 }
 if(name==='chemistry')fs.writeFileSync('docs/icons/flask.svg',read('assets/flask.svg'))
 if(bafs){
  const icon=pages.index.match(/<link rel="icon" href="data:image\/svg\+xml,([^"]+)"/)
  assert(icon,'Missing BAFS icon')
  fs.writeFileSync('docs/icons/bafs.svg',decodeURIComponent(icon[1]))
 }
 counts[name]=ids.length
 const folder='docs/'+name
 fs.mkdirSync(folder,{recursive:true})
 for(const id of ids){
  const chapter=encrypt(name+'/'+id,pages[id])
  fs.writeFileSync(folder+'/'+id+'.js','window.notebookData="'+chapter+'"')
  pages[id]=null
 }
 const payload=encrypt(name,{pages,assets,images})
 fs.writeFileSync(folder+'/index.js','window.notebookData="'+payload+'"')
}
fs.writeFileSync('docs/access.js','window.access='+JSON.stringify({salt:salt.toString('base64'),directory:encrypt('directory',counts)}))
console.log(counts)
