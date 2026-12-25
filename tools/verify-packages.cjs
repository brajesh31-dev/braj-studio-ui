'use strict';
/* Verify local component npm package contents without accessing a registry. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(process.argv[2]||'.'),partial=process.argv.includes('--partial'),jobs=Math.max(1,Math.min(6,os.availableParallelism?.()||4));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'kits','manifest.json'),'utf8'));
const entries=Object.entries(manifest),failures=[],skipped=[],tested=[],cache=fs.mkdtempSync(path.join(os.tmpdir(),'braj-npm-pack-'));let cursor=0;
async function run(){for(;;){const i=cursor++;if(i>=entries.length)return;const [id,m]=entries[i],folder=path.join(root,path.dirname(m.preview.replace(/^\//,''))),needed=m.requiredFiles||['README.md','index.html','component.js','package.json'];const missing=needed.filter(f=>!fs.existsSync(path.join(folder,f)));
 if(missing.length){if(partial){skipped.push(id);continue}failures.push({id,reason:'Missing '+missing[0]});continue}
 const packed=await new Promise(resolve=>cp.execFile('npm',['pack','--dry-run','--offline','--ignore-scripts','--json','--cache',cache],{cwd:folder,env:{...process.env,npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false'},maxBuffer:8*1024*1024,timeout:90000},(err,stdout,stderr)=>resolve({err,stdout,stderr})));
 if(packed.err){failures.push({id,reason:packed.stderr.slice(-350)||packed.err.message});continue}
 let files;try{files=new Set(JSON.parse(packed.stdout)[0].files.map(f=>f.path))}catch(e){failures.push({id,reason:'Invalid pack JSON'});continue}
 const absent=needed.filter(f=>!files.has(f));if(absent.length){failures.push({id,reason:'Pack omitted '+absent.join(', ')});continue}
 tested.push(id);if(tested.length%25===0)console.log('Verified pack contents:',tested.length);
}}
Promise.all(Array.from({length:jobs},run)).then(()=>{console.log(JSON.stringify({verified:tested.length,skipped:skipped.length,failures},null,2));fs.rmSync(cache,{recursive:true,force:true});if(failures.length||(!partial&&tested.length!==entries.length))process.exitCode=1});
