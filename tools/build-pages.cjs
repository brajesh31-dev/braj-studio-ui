'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');
const root = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || '_site');
const prefix = (process.argv[4] || '/braj-studio-ui').replace(/\/$/, '');
if (out === root || root.startsWith(out + path.sep) || !/^\/[a-zA-Z0-9_.-]+$/.test(prefix)) throw new Error('Invalid build directory or mount path');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const manifest=JSON.parse(read('kits/manifest.json'));
if(Object.keys(manifest).length!==253) throw new Error('Expected all 253 component records.');
const requirePath = name => { if(!fs.existsSync(path.join(root,name))) throw new Error('Required source missing: '+name); };
for(const name of ['index.html','app.js','catalog.js','controls.js','licensed-map.js','styles.css','assets/braj-hero.png','assets/rooms.png','assets/control-materials.png','assets/reference-previews/LICENSE.txt']) requirePath(name);
for(const [id,m] of Object.entries(manifest)){
 const demo=m.preview.replace(/^\//,''); const dir=path.dirname(demo);
 for(const f of [demo,m.source.replace(/^\//,''),path.join(dir,'README.md'),path.join(dir,'package.json')]) requirePath(f);
 if(m.thumb)requirePath(m.thumb.replace(/^\//,''));
 const pkg=JSON.parse(read(path.join(dir,'package.json')));
 for(const f of pkg.files || [])requirePath(path.join(dir,f));
 const result=cp.spawnSync(process.execPath,['--check',path.join(root,dir,pkg.main)],{encoding:'utf8'});
 if(result.status!==0)throw new Error('Invalid component '+id+': '+result.stderr);
}
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','app.js','catalog.js','controls.js','licensed-map.js','styles.css','kits','assets'])fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true,force:true});
const outputFile = (name,fn) => {const p=path.join(out,name);fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));};
const markup=s=>s.replace(/(href|src)="\/(?!\/)/g, '$1="'+prefix+'/');
outputFile('index.html',markup);
outputFile('app.js',s=>{
 const declaration="const mount="+JSON.stringify(prefix)+";";
 s=s.replace("'use strict';","'use strict';\n"+declaration);
 s=s.replace('const base=()=>location.pathname.replace','const base=()=>location.pathname.slice(mount.length).replace');
 s=markup(s);
 s=s.replace("'<a href=\"'+href+'", "'<a href=\"'+mount+href+'");
 s=s.replace('location.pathname===href||location.pathname+location.hash===href','base()===href||base()+location.hash===href');
 s=s.replace("history.pushState({},'','/components", "history.pushState({},'',mount+'/components");
 s=s.replace("url.pathname==='/components'","url.pathname.replace(mount,'').replace(/\\/$/,'')==='/components'");
 s=s.replace(/url\(\/assets\//g,'url('+prefix+'/assets/');
 s=s.replace("||'/controls.js'","||mount+'/controls.js'");
 return s;
});
outputFile('licensed-map.js',s=>s.replace(/"\/(kits|assets)\//g,'"'+prefix+'/$1/'));
outputFile('controls.js',s=>s.replace(/\/assets\/control-materials\.png/g,prefix+'/assets/control-materials.png'));
for(const m of Object.values(manifest)){
 if(!m.licensed || m.provenance?.repo==='capsule-club-ui'){
  const f=path.join(path.dirname(m.preview.replace(/^\//,'')),'component.js');
  if(fs.existsSync(path.join(out,f)))outputFile(f,s=>s.replace(/\/assets\/control-materials\.png/g,prefix+'/assets/control-materials.png'));
 }
}
const ctx=vm.createContext({});
vm.runInContext(read('catalog.js')+';globalThis.routes=Object.values(PROJECTS).flat().map(p=>p.id);',ctx);
const routes=['components','interfaces','worlds','tech-demos','games','about','contact','how-i-work','credits',...ctx.routes.map(id=>'project/'+id)];
for(const route of routes){const dir=path.join(out,route);fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(out,'index.html'),path.join(dir,'index.html'));}
fs.copyFileSync(path.join(out,'index.html'),path.join(out,'404.html'));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
for(const f of ['app.js','controls.js','licensed-map.js','catalog.js']){const r=cp.spawnSync(process.execPath,['--check',path.join(out,f)],{encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr);}
console.log('Verified '+Object.keys(manifest).length+' components; prepared '+routes.length+' routes at '+prefix);
