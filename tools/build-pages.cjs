'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || '_site');
const prefix = (process.argv[4] || '/braj-studio-ui').replace(/\/$/, '');
const partial=process.argv.includes('--partial');
if (out === root || root.startsWith(out + path.sep) || !/^\/[a-zA-Z0-9_.-]+$/.test(prefix)) throw new Error('Invalid build directory or mount path');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const manifest=JSON.parse(read('kits/manifest.json'));
if(Object.keys(manifest).length!==253) throw new Error('Expected all 253 component records.');
const requirePath = name => { if(!fs.existsSync(path.join(root,name))) throw new Error('Required source missing: '+name); };
for(const name of ['index.html','app.js','catalog.js','controls.js','licensed-map.js','styles.css','assets/braj-hero.png','assets/rooms.png','assets/control-materials.png','assets/project-previews.png','assets/fonts/Archivo.ttf','assets/fonts/Archivo-OFL.txt','assets/reference-previews/LICENSE.txt']) requirePath(name);
const publicManifest={}, skipped=[];
for(const [id,m] of Object.entries(manifest)){
 const demo=m.preview.replace(/^\//,''); const dir=path.dirname(demo);
 const missing=[];
 const check=f=>{if(!fs.existsSync(path.join(root,f)))missing.push(f)};
 for(const f of [demo,m.source.replace(/^\//,''),path.join(dir,'README.md'),path.join(dir,'package.json')])check(f);
 for(const asset of m.requiredFiles||[]){if(typeof asset!=='string'||path.isAbsolute(asset)||asset.split('/').includes('..'))throw new Error('Invalid package path: '+id);const full=path.join(dir,asset);check(full);if(fs.existsSync(path.join(root,full))&&!fs.statSync(path.join(root,full)).isFile())throw new Error('Expected regular package file: '+full);}
 if(!missing.length){
  const pkg=JSON.parse(read(path.join(dir,'package.json')));
  for(const f of pkg.files || [])check(path.join(dir,f));
  if(!missing.length){
   const result=cp.spawnSync(process.execPath,['--check',path.join(root,dir,pkg.main)],{encoding:'utf8'});
   if(result.status!==0)throw new Error('Invalid component '+id+': '+result.stderr);
  }
 }
 if(missing.length){
  if(!partial)throw new Error('Required source missing: '+missing[0]);
  skipped.push(id);
  publicManifest[id]={...m,published:false,licensed:false,visualReconstruction:false,preview:null,source:null,thumb:null,install:'Source upload pending'};
 }else{
  let thumb=m.thumb;
  if(thumb&&!fs.existsSync(path.join(root,thumb.replace(/^\//,'')))){if(!partial)throw new Error('Missing visual preview: '+thumb);thumb=null;}
  publicManifest[id]={...m,thumb,published:true};
 }
}
const readyCount=Object.keys(publicManifest).length-skipped.length;
if(partial&&readyCount===0) throw new Error('No complete component packages uploaded');
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','app.js','catalog.js','controls.js','licensed-map.js','styles.css','kits','assets'])fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true,force:true});
const outputFile = (name,fn) => {const p=path.join(out,name);fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));};
const markup=s=>s.replace(/(href|src)="\/(?!\/)/g, '$1="'+prefix+'/');
outputFile('index.html',markup);
outputFile('app.js',s=>{
 if(partial){
  s=s.replace('253 controls from 21 original sets. Every demo responds to you, and underneath the animation is a real interface.',readyCount+' of 253 component source packages published. The rest are interactive preview prototypes; downloads will appear as source uploads finish.');
  s=s.replace("(kit?.licensed?'Attributed upstream visual runtime; audio removed.':kit?.visualReconstruction?'Original visual reconstruction from the observed reference; no upstream source available.':'Original locally implemented demonstration.')","(kit?.published===false?'Interactive preview prototype; standalone source upload pending.':kit?.licensed?'Attributed upstream visual runtime; audio removed.':kit?.visualReconstruction?'Original visual reconstruction from the observed reference; no upstream source available.':'Original locally implemented demonstration.')");
  s=s.replace("+esc(st.name)+'</p>","+esc(st.name)+(k?.published===false?' · Preview only':'')+'</p>");
  s=s.replace("e.currentTarget.textContent='Copied'","e.currentTarget.textContent=kit?.published===false?'Source pending':'Copied'");
 }
 const declaration="const mount="+JSON.stringify(prefix)+";";
 s=s.replace("'use strict';","'use strict';\n"+declaration);
 s=s.replace('const base=()=>location.pathname.replace','const base=()=>location.pathname.slice(mount.length).replace');
 s=markup(s);
 s=s.replace("'<a href=\"'+href+'", "'<a href=\"'+mount+href+'");
 s=s.replace('location.pathname===href||location.pathname+location.hash===href','base()===href||base()+location.hash===href');
 s=s.replace("history.pushState({},'','/components", "history.pushState({},'',mount+'/components");
 s=s.replace("navigate('/project/lens?control='", "navigate(mount+'/project/lens?control='");
 s=s.replace("history.replaceState({},'','/project/lens?control='", "history.replaceState({},'',mount+'/project/lens?control='");
 s=s.replace("url.pathname==='/components'","url.pathname.replace(mount,'').replace(/\\/$/,'')==='/components'");
 s=s.replace(/url\(\/assets\//g,'url('+prefix+'/assets/');
 s=s.replace("||'/controls.js'","||mount+'/controls.js'");
 return s;
});
fs.writeFileSync(path.join(out,'licensed-map.js'),'const KIT_MAP = '+JSON.stringify(publicManifest).replace(/"\/(kits|assets)\//g,'"'+prefix+'/$1/')+';\n');
fs.writeFileSync(path.join(out,'kits','manifest.json'),JSON.stringify(publicManifest,null,2)+'\n');
outputFile('controls.js',s=>s.replace(/\/assets\/control-materials\.png/g,prefix+'/assets/control-materials.png'));
for(const m of Object.values(publicManifest)){
 if(!m.published)continue;
 if(!m.licensed || m.provenance?.repo==='capsule-club-ui'){
  const f=path.join(path.dirname(m.preview.replace(/^\//,'')),'component.js');
  if(fs.existsSync(path.join(out,f)))outputFile(f,s=>s.replace(/\/assets\/control-materials\.png/g,prefix+'/assets/control-materials.png'));
 }
}
outputFile('index.html',s=>s.replace(/(?:href|src)="([^"]+\.(?:css|js))"/g,(full,url)=>{const rel=url.slice(prefix.length+1);const f=path.join(out,rel);if(!fs.existsSync(f))return full;const version=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,12);return full.replace(url,url+'?v='+version);}));
const ctx=vm.createContext({});
vm.runInContext(read('catalog.js')+';globalThis.routes=Object.values(PROJECTS).flat().map(p=>p.id);',ctx);
const routes=['components','interfaces','worlds','tech-demos','games','about','contact','how-i-work','credits','privacy','terms','project/print-workshop',...ctx.routes.map(id=>'project/'+id)];
const site='https://brajesh31-dev.github.io'+prefix+'/';
const projectMeta=vm.runInContext('Object.values(PROJECTS).flat().map(({id,name,desc})=>({id,name,desc}))',ctx);
const routeMeta={
 '': ['Brajesh Kumar — Interactive interfaces and creative technology','Creative-technology portfolio, experimental interfaces, worlds, technical demonstrations and playful interactive studies.'],
 components: ['Component catalog | Braj Studio UI',readyCount+' complete standalone source packages and '+skipped.length+' preview-only entries across 21 themed UI kits.'],
 interfaces:['Interfaces | Braj Studio UI','Browse themed interface studies, native UI controls and expressive motion.'],
 worlds:['Worlds | Braj Studio UI','Explore illustrated interactive environments and layered visual studies.'],
 'tech-demos':['Technical demonstrations | Braj Studio UI','Explore local interactive mechanisms, parallax and application prototypes.'],
 games:['Games | Braj Studio UI','Play local interactive game studies and explore interface experimentation.'],
 about:['About | Braj Studio UI','About Brajesh Kumar and the independent Braj Studio creative technology portfolio.'],
 contact:['Contact | Braj Studio UI','Contact and collaboration information for Braj Studio.'],
 'how-i-work':['How I Work | Braj Studio UI','A methodology for interactive design, motion, experimentation and implementation.'],
 credits:['Credits | Braj Studio UI','Attribution and provenance for original and credited reference material.'],
 privacy:['Privacy | Braj Studio UI','Privacy notes for local interactive demonstrations and the portfolio.'],
 terms:['Terms | Braj Studio UI','Terms and licensing context for the portfolio, reference studies and source materials.'],
 'project/print-workshop':['Print Workshop | Braj Studio UI','Interactive print-inspired controls and original visual study.']
};
for(const p of projectMeta)routeMeta['project/'+p.id]=[p.name+' | Braj Studio UI',p.desc];
const escapeHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
for(const route of ['',...new Set(routes)]){
 const dest=route?path.join(out,route):out;fs.mkdirSync(dest,{recursive:true});
 const [title,desc]=routeMeta[route]||[route+' | Braj Studio UI','Independent creative technology and interactive visual study.'];
 const url=site+(route?route+'/':'');
 const tags=[
  '<link rel="canonical" href="'+escapeHtml(url)+'">',
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="Braj Studio UI">',
  '<meta property="og:title" content="'+escapeHtml(title)+'">',
  '<meta property="og:description" content="'+escapeHtml(desc)+'">',
  '<meta property="og:url" content="'+escapeHtml(url)+'">',
  '<meta property="og:image" content="'+escapeHtml(site+'assets/braj-hero.png')+'">',
  '<meta name="twitter:card" content="summary_large_image">'
 ].join('\n');
 let page=html.replace(/<title>[^<]*<\/title>/,'<title>'+escapeHtml(title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+escapeHtml(desc)+'">').replace('</head>',tags+'\n</head>');
 fs.writeFileSync(path.join(dest,'index.html'),page);
}
const sitemapUrls=['',...new Set(routes)].map(route=>site+(route?route+'/':''));
fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapUrls.map(url=>'  <url><loc>'+escapeHtml(url)+'</loc></url>').join('\n')+'\n</urlset>\n');
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n');
// Fallback routes are intentionally not an independently indexable duplicate.
fs.writeFileSync(path.join(out,'404.html'),html.replace('</head>','<meta name="robots" content="noindex">\n</head>'));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
for(const f of ['app.js','controls.js','licensed-map.js','catalog.js']){const r=cp.spawnSync(process.execPath,['--check',path.join(out,f)],{encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr);}
console.log('Verified '+readyCount+' complete component packages; '+skipped.length+' preview-only; prepared '+routes.length+' routes at '+prefix);
