'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [rootArg,consumerArg]=process.argv.slice(2),root=path.resolve(rootArg),consumer=path.resolve(consumerArg);
const roster=JSON.parse(fs.readFileSync(path.join(root,'distribution/original-roster.json'),'utf8')).controls;
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end('<!doctype html><html><title>Offline package consumer</title><body><main></main></body></html>');}
  const file=path.resolve(consumer,decodeURIComponent(url.pathname.slice(1)));
  if(!file.startsWith(consumer+path.sep)||path.extname(file)!=='.js'||!fs.statSync(file).isFile())throw Error('not a package module');
  res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end('Not found');}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  for(const form of ['umbrella','individual']){
   const context=await browser.newContext({viewport:{width:390,height:800},reducedMotion:'reduce'});
   await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/');
   for(const c of roster){
    const name=form==='umbrella'?'braj-studio-ui':'braj-'+c.kit+'-'+c.slug;
    const pkgPath='node_modules/@brajesh31-dev/'+name;
    const m=JSON.parse(fs.readFileSync(path.join(consumer,pkgPath,'package.json'),'utf8'));
    const entry=m.exports[form==='umbrella'?'./'+c.kit+'/'+c.slug:'.'];
    await page.evaluate(async({url,tag})=>{await import(url);const a=document.createElement(tag),b=document.createElement(tag);document.querySelector('main').replaceChildren(a,b);if(!customElements.get(tag)||!a.shadowRoot||!b.shadowRoot||a.shadowRoot===b.shadowRoot)throw Error('Independent registration failed: '+tag);},{url:origin+'/'+pkgPath+'/'+entry.replace(/^\.\//,''),tag:c.tag});
    if(c.id==='glass--refraction-ruler'){
     const a=page.locator(c.tag).first().locator('input[type=range]'),b=page.locator(c.tag).last().locator('input[type=range]');
     const unchanged=await b.inputValue();await a.focus();await a.press('Home');const before=await a.inputValue();await a.press('ArrowRight');assert.notEqual(await a.inputValue(),before);assert.equal(await b.inputValue(),unchanged);
    }
    if(c.id==='glass--clear-dome-check'||c.id==='orbit--petal-orbit'){
     const selector=c.kit==='glass'?'.dome':'canvas',a=page.locator(c.tag).first().locator(selector),b=page.locator(c.tag).last().locator(selector);
     const before=await a.getAttribute('aria-checked'),unchanged=await b.getAttribute('aria-checked');await a.focus();await a.press('Space');assert.notEqual(await a.getAttribute('aria-checked'),before);assert.equal(await b.getAttribute('aria-checked'),unchanged);
    }
   }
   assert.deepEqual(errors,[],form+' browser errors');await context.close();
   console.log('Verified actual '+form+' imports, 44 tags in two independent instances each, and three keyboard state/isolation checks');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
