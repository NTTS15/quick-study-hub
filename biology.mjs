// Generate the student edition from the adjacent teacher notebook.
import fs from 'node:fs';
import assert from 'node:assert/strict';

export function biologyFiles(){
const base='../Biology_CE_AL_DSE/';
const read = name => fs.readFileSync(base+'Quick-Study/'+name,'utf8');
const ids = Array.from({length:29},(_,i)=>'ch'+String(i+2).padStart(2,'0'));
const out = base+'biology-quick-study-source/site/';
const files = new Map();
function save(name, content) { files.set(name,content); }
function registry(file, key) {
  return JSON.parse(read(file).split('window.'+key+' = ')[1].split(/;\s*(?:window\.|$)/)[0]);
}
const catalog = registry('assets/catalog.js','CHAPTERS').map(c=>({
  id:c.id, book:c.book, title:c.title, codes:c.codes, published:ids.includes(c.id),
  review:/^ch(?:0[2-6]|1[1-6])$/.test(c.id) ? 'reviewed' : ids.includes(c.id) ? 'review' : 'construction'
}));
assert.deepEqual(catalog.filter(c=>c.published).map(c=>c.id),ids);
const sections=registry('assets/catalog.js','EDB_SECTIONS');
const primers=registry('assets/catalog.js','CHAPTER_PRIMERS');
for (const chapter of catalog) {
  const primer = primers[chapter.id];
  if (chapter.published && primer) chapter.primerTerms = primer.basics.map(([term]) => term).join(' ');
}
function primerHtml({big_picture,flow,basics}) {
  const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const points = big_picture.map(point => `<li>${escape(point)}</li>`).join('');
  const steps = flow.map(step => `<span class="primer-step">${escape(step)}</span>`)
    .join('<span class="primer-arrow" aria-hidden="true">→</span>');
  const terms = basics.map(([term,desc]) => `<dt>${escape(term)}</dt><dd>${escape(desc)}</dd>`).join('');
  return `<details class="syllabus-primer">
          <summary>Forgot the basics? Open concept primer</summary>
          <div class="primer-body">
            <h4>The big picture</h4><ul class="primer-points">${points}</ul>
            <h4>How it connects</h4><div class="primer-flow">${steps}</div>
            <h4>Core terms</h4><dl class="primer-terms">${terms}</dl>
          </div>
        </details>`;
}
const codes=Object.fromEntries(catalog.filter(c=>c.published).flatMap(c=>c.codes.map(k=>[k,{name:sections[k].name}])));
save('assets/catalog.js','window.CHAPTERS = '+JSON.stringify(catalog)+';\nwindow.EDB_SECTIONS = '+JSON.stringify(codes)+';\n');
save('index.html',fs.readFileSync(out+'index.html','utf8'));
const figures=registry('assets/images/credits.js','FIGURE_CREDITS');
const scenes=registry('assets/animations/scenes.js','STUDY_SCENES');
const credits={}, animations={};
function image(name) {
  assert.match(name,/^[\w-]+\.(svg|jpg|png)$/);
  if(!name.endsWith('.svg'))return save('assets/images/'+name,fs.readFileSync(base+'Quick-Study/assets/images/'+name));
  save('assets/images/'+name,read('assets/images/'+name).replace('DSE 2024 P1B Q6(c): same curve','Same curve'));
}
for(const id of ids){
  const name='chapters/'+id+'.html';
  const original=read(name);
  const html=original
    .replace(' (2015 P1B Q11 examiner warning)','')
    .replace(' (2026 P1B Q5(c)(i))','')
    .replace('In 2024 P1B Q8(d), the vaccinated group','In the study, the vaccinated group')
    .replace(/Also mandatory in 20\d\d P1B Q\d+(?:\([a-z]+\))+: /g,'Also mandatory: ')
    .replace(/Also mandatory in 20\d\d P1B Q\d+(?:\([a-z]+\))+:<\/em>/g,'Also mandatory:</em>')
    .replace(/<span class="badge syllabus">DSE [^<]+<\/span>/g,tag=>tag.includes('Applications')?'<span class="badge syllabus">Applications (2 marks)</span>':'')
    .replace('<div data-chapter-codes></div>', match => primers[id] ? match+'\n        '+primerHtml(primers[id]) : match)
    .replace(/<details class="(?:source-reference|frequency)"[^>]*>[^]*?<\/details>/g,'')
    .replace(/<p class="source-note">[^]*?<\/p>/g,'')
    .replace(/<span class="badge (?:feedback|dse-ms|ce-al-ms|lesson-note)">[^<]*<\/span>/g,'')
    .replace(/ data-question="[^"]*"/g,'')
    .replace(/(<span class="badge exam">)[^<]*?([\d.]+% correct)<\/span>/g,'$1$2</span>')
    .replace(/ \((?:cf\. )?DSE \d{4} [^<>\n()]+(?:\([a-z]\))?\)/g,'')
    .replace(/ \(\d{4} P1[AB] Q\d+(?:\([a-z]\))?\)/g,'')
    .replace(/ · (?:Based on )?DSE [^<]+<\/span>/g,'</span>')
    .replace(' (passive immunity, 2013 P1B Q9)', ' (passive immunity)')
    .replace('<br>(2013 P1B Q7(a))','')
    .replace(' (e.g. Botox, DSE 2025 P1A Q30)',' (e.g. Botox)')
    .replace(' (cf. HKCEE 2001 P2 Q27–28)','')
    .replace('2022 P1B Q3(b) awards ', '')
    .replace('?.</strong>', '?</strong>')
    .replace('note: 2017 P1B Q4(a) carries mandatory spelling for', 'check the spelling of')
    .replace(' — AL MS bridge', '')
    .replace(' (no DSE P1B temp-rate MS exists; CE 2005/2008)','')
    .replace(/<a href="(ch\d+).html">[^<]+<\/a>/g,(link,to)=>ids.includes(to)?link:'')
    .replace(/<nav aria-label="Related chapters" class="chapter-links">\s*<\/nav>/g,'')
    .replace(/[ \t]+$/gm,'')
    .replace(/(<section id="past-papers">[^]*?<\/section>)/g,s=>s.replace(/\bDSE /g,'HKDSE '));
  if (primers[id]) assert(html.includes('class="syllabus-primer"'),name);
  const rates=s=>Array.from(s.matchAll(/class="badge exam">[^<]*?(\d+% correct)/g),m=>m[1]);
  assert.deepEqual(rates(html),rates(original));
  assert.equal(rates(html).length,2);
  assert.match(html,/id="past-papers">[^]*?HKDSE \d{4} Paper/);
  for(const [,key] of html.matchAll(/data-figure="([^"]+)"/g)){
    const item={...figures[key]};
    if(item.original) item.source=item.source.split(' · ')[0];
    if(item.original && /^ch1[34]/.test(key) && item.source.startsWith('HKDSE ')) {
      item.source=id==='ch13'?'EDB III.c.3':'EDB III.c.4';
    }
    if(item.original && /^ch1[56]/.test(key) && /^HK(DSE|CEE) /.test(item.source)) {
      item.source=id==='ch15'?'EDB III.d.1':'EDB III.d.2';
    }
    credits[key]=item;
    image(item.file);
  }
  for(const [,key] of html.matchAll(/data-animation="([^"]+)"/g)){
    const scene=scenes[key];
    animations[key]={...scene,source:scene.source.split(' · ')[0].split(' (')[0].replace('HKDSE syllabus ', 'EDB ')};
    for(const layer of scene.layers) image(layer.file);
  }
  for(const [,file] of html.matchAll(/<img [^>]*src="..\/assets\/images\/([^"]+)"/g)) image(file);
  save(name,html);

}
save('assets/images/credits.js','window.FIGURE_CREDITS = '+JSON.stringify(credits)+';');
save('assets/animations/scenes.js','window.STUDY_SCENES = '+JSON.stringify(animations)
  .replace(' Based on DSE 2024 P1B Q6(c).','').replace('Final DSE MS check:', 'Final check:')+';');
// Keep the student navigation and styles independent of teacher notebook refreshes.
for(const f of ['assets/app.js','assets/style.css']) files.set(f,fs.readFileSync(out+f,'utf8'));
for(const f of ['assets/animations/player.js','assets/animations/player.css'])
  save(f,read(f).replace(/^\.badge\.(?:dse-ms|ce-al-ms|feedback) .*\n/gm,''));
for(const [name,data] of files){
  if(Buffer.isBuffer(data))continue;
  const clean=data.replace(/<section id="past-papers">[^]*?<\/section>/g,'');
  // The searchable catalogue includes paper numbers, while lessons keep references in past papers only.
  const checked = name === 'assets/app.js' ? clean.replace(/"\d{4} (?:P[12][AB]?|CE) Q\d+(?:\([a-z]+\))*"/g,'') : clean;
  // Keep the attribution on original diagrams.
  const text=name==='assets/images/credits.js' ? checked.replace(/"source":"DSE \d{4} P1[AB] Q[\d(), a-z]+"/g,'') : checked;
  // Retain exam attributions within figure captions, image descriptions and SVGs.
  const validated=text.replace(/<figcaption>[^]*?<\/figcaption>|<img [^>]*>|<desc[^>]*>[^]*?<\/desc>|<title[^>]*>[^]*?<\/title>|<!--[^]*?-->/g,
    part=>part.replace(/HKDSE \d{4} (?:Paper 1|P1)[AB] Q\d+(?:[–-]\d+)?/g,''));
  const leftover=validated.match(/oxford|(?:HK)?DSE\b|\b(?:HK)?(?:CE|CEE|AL)\b|\bP[12][AB]? Q\d|candidate performance|data-question=/i);
  assert(!leftover,name+' '+leftover?.[0]);
}
return files;
}
