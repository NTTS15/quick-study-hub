// Study Desk keeps the teacher notebook's complete lessons and reference tools.
import fs from 'node:fs'
import assert from 'node:assert/strict'

export function biologyFiles(){
  const root='../Biology_CE_AL_DSE/'
  const original=root+'Quick-Study/'
  const student=root+'biology-quick-study-source/site/assets/'
  const files=new Map()
  function include(file){
    const data=fs.readFileSync(original+file,/\.(png|jpe?g)$/i.test(file)?null:'utf8')
    files.set(file,data)
  }
  include('index.html')
  for(const name of fs.readdirSync(original+'chapters')){
    if(/^ch\d+\.html$/.test(name)) include('chapters/'+name)
  }
  for(const name of ['catalog.js','app.js','style.css','dna.svg','images/credits.js',
                     'animations/scenes.js','animations/player.js','animations/player.css']){
    include('assets/'+name)
  }
  for(const name of fs.readdirSync(original+'assets/images')){
    if(/^[\w-]+\.(svg|jpe?g|png)$/i.test(name)) include('assets/images/'+name)
  }

  // Share the student navigation only. Keep original search, popovers and styling.
  const navigation=fs.readFileSync(student+'app.js','utf8')
    .match(/  const states = [^]*?(?=  const searchMeta = )/)?.[0]
  const badges=fs.readFileSync(student+'style.css','utf8')
    .match(/\.review-key \{[^]*?(?=\.chapter-link \.search-match-note)/)?.[0]
  const app=files.get('assets/app.js')
  const links=/  function chapterLink\([^]*?(?=  const searchMeta = )/
  assert(navigation && badges && links.test(app),'Check Biology navigation integration')
  const verified=JSON.parse(fs.readFileSync(root+'biology-quick-study-source/release.json'))
  const status='  const verified = new Set('+JSON.stringify(verified)+');\n'+
    '  for (const chapter of chapters) chapter.review = !chapter.published ? "construction" : verified.has(chapter.id) ? "reviewed" : "review";\n'
  files.set('assets/app.js',app.replace(links,()=>status+navigation))
  files.set('assets/style.css',files.get('assets/style.css')+'\n'+badges)
  return files
}
