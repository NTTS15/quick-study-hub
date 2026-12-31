;(async()=>{
 const $=s=>document.querySelector(s)
 const input=$('#pass'),message=$('#message'),form=$('form')
 const storage='hub:'+location.pathname
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const encode=s=>new TextEncoder().encode(s)
 const subjects={
  mathematics:['Mathematics','∑','chapters'],
  biology:['Biology','<img src="icons/dna.svg" alt="" width="42" height="42">','chapters'],
  chemistry:['Chemistry','<img src="icons/flask.svg" alt="" width="42" height="42">','topics'],
  bafs:['BAFS','<img src="icons/bafs.svg" alt="" width="42" height="42">','topics'],
  economics:['Economics','<img src="icons/economics.svg" alt="" width="42" height="42">','topics'],
  geography:['Geography','<img src="icons/geography.svg" alt="" width="42" height="42">','topics'],
  ths:['THS','<img src="icons/sailboat.svg" alt="" width="42" height="42">','units']
 }
 const query=new URLSearchParams(location.search)
 const subject=query.get('subject')
 const home=location.pathname
 function lock(){
  sessionStorage.removeItem(storage)
  location.replace(home)
 }
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 $('#lock').onclick=lock
 $('#show').onclick=e=>{
  input.type=input.type==='password'?'text':'password'
  e.target.textContent=input.type==='password'?'Show':'Hide'
 }
 async function decrypt(key,name,data){
  const packed=bytes(data)
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(0,12),additionalData:encode(name)},key,packed.subarray(12))
  return new Response(new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 }
 function directory(counts){
  form.hidden=true
  message.textContent=''
  $('#picker').hidden=false
  for(const [name,[title,icon,unit]] of Object.entries(subjects)){
   const link=document.createElement('a')
   link.href='?subject='+name
   link.innerHTML='<i aria-hidden="true">'+icon+'</i><span>'+title+'<small>'+counts[name]+' '+unit+'</small></span><span aria-hidden="true">→</span>'
   $('nav').append(link)
  }
 }
 async function load(key,name){
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.onload=resolve
   script.onerror=reject
   const path=name.includes('/')?name:name+'/index'
   script.src=path+'.js?v='+(subject==='biology'?'9-':'8-')+encodeURIComponent(access.salt)+(subject==='bafs'?'-'+encodeURIComponent(access.directory.slice(0,16)):'')
   document.head.append(script)
  })
  const data=await decrypt(key,name,window.notebookData)
  delete window.notebookData
  return data
 }
 async function notebook(key){
  const {pages,assets,images}=await load(key,subject)
  const id=query.get('ch')
  if(Object.hasOwn(pages,id)&&pages[id]===null)pages[id]=await load(key,subject+'/'+id)
  const doc=new DOMParser().parseFromString(Object.hasOwn(pages,id)?pages[id]:pages.index,'text/html')
  const icon=doc.querySelector('link[rel="icon"]')||doc.createElement('link')
  icon.rel='icon'
  icon.type='image/svg+xml'
  icon.href=new URL(({biology:'icons/dna.svg',chemistry:'icons/flask.svg',bafs:'icons/bafs.svg',economics:'icons/economics.svg',geography:'icons/geography.svg',ths:'icons/sailboat.svg'})[subject]||'icons/book.svg',location.href).href
  doc.head.append(icon)
  // Browser tabs can open chart blobs directly, without exposing public image files.
  for(const chart of doc.querySelectorAll('a[href$=".png"] > img[src^="data:image/png;base64,"]')){
   const blob=new Blob([bytes(chart.src.split(',')[1])],{type:'image/png'})
   chart.parentElement.href=URL.createObjectURL(blob)
  }
  const styles=doc.createElement('style')
  for(const link of doc.querySelectorAll('link[data-resource]')){
   styles.textContent+=assets[link.dataset.resource]
   link.remove()
  }
  styles.textContent+=' .hub-nav{display:flex;align-items:center;justify-content:space-between;font-size:.88rem;font-weight:600;margin:0 4px 8px}.hub-nav button{border:0;background:none;cursor:pointer;color:var(--accent);padding:8px}'
  if(subject==='biology'){
   styles.textContent+=' .brand-icon{display:block;flex:0 0 30px;background:center/contain no-repeat url("icons/dna.svg");font-size:0;color:transparent}'
  }
  doc.head.append(styles)
  const nav=doc.createElement('nav')
  nav.className='hub-nav'
  nav.innerHTML='<a>← All subjects</a><button>Lock</button>'
  nav.firstChild.href=home
  nav.lastChild.onclick=lock
  doc.querySelector('.sidebar').prepend(nav)
  const scripts=[...doc.scripts].map(s=>{
   s.remove()
   return assets[s.dataset.resource]??s.textContent
  })
  window.QUICK_STUDY_HOST={
   chapterUrl:ch=>'?subject='+subject+(Object.hasOwn(pages,ch)?'&ch=':'#')+ch,
   imageUrl:file=>images[file]
  }
  document.documentElement.replaceWith(document.adoptNode(doc.documentElement))
  for(const code of scripts){
   const script=document.createElement('script')
   script.textContent=code
   document.body.append(script)
  }
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }
 async function open(saved){
  const submit=$('.open')
  submit.disabled=true
  message.className=''
  message.textContent='Opening Study Desk…'
  let verified=false
  try{
   let raw=saved
   if(!raw){
    const secret=await crypto.subtle.importKey('raw',encode(input.value),'PBKDF2',false,['deriveBits'])
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(access.salt),iterations:600000},secret,256)
    raw=btoa(String.fromCharCode(...new Uint8Array(bits)))
   }
   const key=await crypto.subtle.importKey('raw',bytes(raw),'AES-GCM',false,['decrypt'])
   const counts=await decrypt(key,'directory',access.directory)
   verified=true
   sessionStorage.setItem(storage,raw)
   input.value=''
   if(Object.hasOwn(subjects,subject))await notebook(key)
   else directory(counts)
  }catch(error){
   submit.disabled=false
   message.className='error'
   message.textContent=verified?'Could not open this notebook. Allow session storage and reload.':!window.DecompressionStream||!window.crypto?.subtle?'Use a recent browser over HTTPS.':saved?'Please enter the class password again.':'Incorrect password. Try again.'
   if(verified){
    const link=document.createElement('a')
    link.href=home
    link.textContent='All subjects'
    message.append(link)
   }
   input.select()
  }
 }
 form.onsubmit=e=>{e.preventDefault();open()}
 let saved
 try{saved=sessionStorage.getItem(storage)}catch{}
 if(saved){document.querySelector('main').style.visibility='hidden';await open(saved);if(form.isConnected)$('main').style.visibility='visible'}
})()
