import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const [rootArg,outArg,scope,channel,sha,requested='all']=process.argv.slice(2);
assert.ok(rootArg&&outArg&&/^[0-9a-f]{40}$/.test(sha??''),'Usage: node tools/prepare-preview.mjs SOURCE NEW_OUTPUT SCOPE npm|github SHA [all|umbrella|kit--slug]');
assert.ok(['brajesh31','brajesh31-dev'].includes(scope));
assert.ok(channel==='npm'||(channel==='github'&&scope==='brajesh31-dev'));
const root=path.resolve(rootArg),out=path.resolve(outArg);
assert.ok(!fs.existsSync(out),'Output must not already exist');
const read=p=>fs.readFileSync(path.join(root,p)), json=p=>JSON.parse(read(p));
const digest=(bytes,kind='sha256')=>crypto.createHash(kind).update(bytes).digest('hex');
const {version,controls:roster}=json('distribution/original-roster.json');
const original=json('package.json'),catalog=json('kits/manifest.json');
assert.equal(original.private,true);assert.equal(original.version,version);
assert.ok(roster.length>0&&roster.length<=44);
assert.equal(new Set(roster.map(c=>c.id)).size,roster.length);
assert.equal(new Set(roster.map(c=>c.tag)).size,roster.length);
const license=read('distribution/LICENSE-ORIGINAL-CODE.txt');
assert.match(license.toString(),/Copyright \(c\) 2026 Brajesh Kumar/);
for(const c of roster){
 const folder='kits/'+c.kit+'/'+c.slug,m=catalog[c.catalogId],p=json(folder+'/package.json');
 assert.ok(['glass','orbit','lens','object'].includes(c.kit));
 assert.match(c.slug,/^[a-z][a-z0-9-]+$/);assert.equal(c.id,c.kit+'--'+c.slug);
 assert.equal(c.tag,m.tag);assert.equal(m.visualReconstruction,true);assert.equal(m.provenance,null);assert.equal(m.licensed,false);
 assert.equal(m.source,'/'+folder+'/component.js');assert.equal(p.private,true);assert.equal(p.license,'UNLICENSED');assert.equal(p.version,version);
 assert.equal(p.name,'@brajesh31-dev/braj-'+c.kit+'-'+c.slug);
 assert.equal(p.description,c.description);
 assert.ok(!fs.existsSync(path.join(root,folder,'LICENSE-UPSTREAM.txt')));
 const bytes=read(folder+'/component.js');
 assert.equal(digest(bytes),c.sha256,'Source digest changed: '+c.id);
 assert.ok(!/(?:<image\b|data:(?:image|audio|video)|AudioContext|new Audio\s*\(|\bfetch\s*\(|\bimport\s*\(|\bimport\s+(?:[^;]*?from\s+)?['"]|https?:\/\/|url\s*\()/i.test(bytes.toString()),c.id+' must remain standalone and media-free');
 assert.ok(bytes.toString().includes(c.tag));
 execFileSync('node',['--check',path.join(root,folder,'component.js')],{stdio:'pipe'});
}
const registry=channel==='github'?'https://npm.pkg.github.com':'https://registry.npmjs.org';
const ids=requested==='all'?['umbrella',...roster.map(c=>c.id)]:[requested];assert.ok(ids.every(i=>i==='umbrella'||roster.some(c=>c.id===i)));
const entryPath=c=>'components/'+c.kit+'/'+c.slug+'/component.js';
const packageName=c=>'@'+scope+'/braj-'+c.kit+'-'+c.slug;
const umbrellaName='@'+scope+'/braj-studio-ui';
fs.mkdirSync(out,{recursive:true});
for(const id of ids){
 const umbrella=id==='umbrella',controls=umbrella?roster:roster.filter(c=>c.id===id);
 const dir=path.join(out,id),pkg=path.join(dir,'package');fs.mkdirSync(pkg,{recursive:true});
 const srcMap=Object.fromEntries(controls.map(c=>[entryPath(c),'kits/'+c.kit+'/'+c.slug+'/component.js']));
 for(const [dest,source] of Object.entries(srcMap)){
  const stat=fs.lstatSync(path.join(root,source));assert.ok(stat.isFile()&&!stat.isSymbolicLink());
  const target=path.join(pkg,dest);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,read(source));
 }
 fs.writeFileSync(path.join(pkg,'LICENSE'),license);
 const name=umbrella?umbrellaName:packageName(controls[0]);
 const exports=Object.fromEntries(controls.map(c=>[umbrella?'./'+c.kit+'/'+c.slug:'.','./'+entryPath(c)]));
 const manifest={name,version,type:'module',description:umbrella?'Independently original standalone Braj Studio optical and procedural controls':controls[0].description,license:'MIT',repository:{type:'git',url:'git+https://github.com/brajesh31-dev/braj-studio-ui.git'},homepage:'https://brajesh31-dev.github.io/braj-studio-ui/',exports,files:['components','README.md','LICENSE','NOTICE.md'],publishConfig:{registry,access:'public',tag:'preview'}};
 fs.writeFileSync(path.join(pkg,'package.json'),JSON.stringify(manifest,null,2)+'\n');
 const lines=['# '+(umbrella?'Braj Studio UI — Original Control Collection':controls[0].name+' — Braj Studio UI'),'','This preview contains independently authored, browser-native custom elements only. No runtime dependency, copied upstream implementation, separately packaged visual asset, font, sound or recorded media. MIT covers the included original software, including its original procedural rendering instructions, not the broader mixed repository or third-party reference works.','','Version '+version+' (preview). [Exact source](https://github.com/brajesh31-dev/braj-studio-ui/tree/'+sha+').','','## Install','','Install only once the named version is available in the selected registry.','','```sh','npm install '+name+'@'+version,'```','','## Entry points','','Each import registers its native HTML element. Use a browser with Custom Elements and Shadow DOM support.'];
 for(const c of controls){const spec=umbrella?name+'/'+c.kit+'/'+c.slug:name;lines.push('','### '+c.name,'',c.description,'','```js','import "'+spec+'";','```','','```html','<'+c.tag+'></'+c.tag+'>','```','','[Source and usage guide](https://github.com/brajesh31-dev/braj-studio-ui/tree/'+sha+'/kits/'+c.kit+'/'+c.slug+') · [Standalone demo](https://brajesh31-dev.github.io/braj-studio-ui/kits/'+c.kit+'/'+c.slug+'/index.html)');}
 lines.push('','These controls are silent, local demonstrations. They do not make real network requests. Do not import both the umbrella and individual entry for the same tag into a page unnecessarily. See the specific element guide for supported behavior.','','[Distribution guide](https://github.com/brajesh31-dev/braj-studio-ui/blob/'+sha+'/docs/DISTRIBUTION.md) · [Gallery](https://brajesh31-dev.github.io/braj-studio-ui/)','',''+(channel==='npm'?'Prepared for a future official staged submission; preparation is not registry publication.':'Intended for GitHub Packages and the corresponding named GitHub preview release.'),'');
 fs.writeFileSync(path.join(pkg,'README.md'),lines.join('\n'));
 fs.writeFileSync(path.join(pkg,'NOTICE.md'),['# Scope of this archive','','Owner-confirmed original software from the explicitly reviewed roster only. The repository includes separate attributed upstream source, unverified reference studies, preview-only entries and gallery assets, none of which are included or relicensed by this archive. Original procedural visual instructions are retained as part of the exact component software; no separate artwork, audio or media is shipped. No right in third-party reference works or marks is asserted.','','This archive is not a complete mirror of the repository.',''].join('\n'));
 const pack=JSON.parse(execFileSync('npm',['pack','--offline','--ignore-scripts','--json','--pack-destination',dir,'--cache',path.join(out,'.npm-cache')],{cwd:pkg,encoding:'utf8'}))[0];
 const names=[...Object.keys(srcMap),'package.json','README.md','LICENSE','NOTICE.md'].sort();assert.deepEqual(pack.files.map(f=>f.path).sort(),names);
 const archive=path.join(dir,pack.filename),archiveBytes=fs.readFileSync(archive);assert.equal(digest(archiveBytes,'sha1'),pack.shasum);
 assert.deepEqual(execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).trim().split('\n').sort(),names.map(n=>'package/'+n).sort());
 const fileHashes=Object.fromEntries(names.map(n=>{const bytes=fs.readFileSync(path.join(pkg,n));assert.ok(execFileSync('tar',['-xOf',archive,'package/'+n]).equals(bytes));if(srcMap[n])assert.ok(read(srcMap[n]).equals(bytes));return[n,digest(bytes)];}));
 const evidence={sourceCommit:sha,name,version,id,scope,channel,archive:pack.filename,sha256:digest(archiveBytes),shasum:pack.shasum,integrity:pack.integrity,originalSourceFiles:srcMap,files:fileHashes,controls:controls.map(c=>c.id)};
 for(const [file,value] of Object.entries({'evidence.json':JSON.stringify(evidence,null,2)+'\n','sha256.txt':evidence.sha256+'  '+pack.filename+'\n','pack.json':JSON.stringify(pack,null,2)+'\n'}))fs.writeFileSync(path.join(dir,file),value);
 console.log(name+'@'+version+' '+names.length+' files '+evidence.sha256);
}
if(requested==='all'){
 const consumer=path.join(out,'consumer');fs.mkdirSync(consumer);fs.writeFileSync(path.join(consumer,'package.json'),'{"private":true,"type":"module"}\n');
 const archives=ids.map(id=>{const dir=path.join(out,id);return path.join(dir,JSON.parse(fs.readFileSync(path.join(dir,'evidence.json'))).archive)});
 execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund','--cache',path.join(out,'.npm-cache'),...archives],{cwd:consumer,stdio:'pipe'});
 for(const c of roster){for(const name of [umbrellaName,packageName(c)]){
  const p=path.join(consumer,'node_modules',name),m=JSON.parse(fs.readFileSync(path.join(p,'package.json'))),entry=m.exports[name===umbrellaName?'./'+c.kit+'/'+c.slug:'.'];
  assert.ok(fs.readFileSync(path.join(p,entry)).equals(read('kits/'+c.kit+'/'+c.slug+'/component.js')));
 }}
 console.log('Verified '+ids.length+' offline installs and '+(roster.length*2)+' installed runtime entry byte matches; no registry publication.');
}
