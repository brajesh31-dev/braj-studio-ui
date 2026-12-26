'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]||'_site'),prefix='/braj-studio-ui';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{
 let p;
 try{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith(prefix+'/'))throw Error('prefix');p=path.resolve(root,decodeURIComponent(u.pathname.slice(prefix.length+1)));if(!p.startsWith(root+path.sep)&&p!==root)throw Error('path');if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!fs.statSync(p).isFile())throw Error('not file');}
 catch{res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});
   // Only built site resources, no external services or media.
   await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   for(const route of ['', 'components/', 'interfaces/','worlds/','tech-demos/','games/','about/','how-i-work/','contact/']){
    const r=await page.goto(origin+prefix+'/'+route,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200,route);
    await page.locator('main').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('main').children.length>0);
    assert.ok(await page.locator('main').innerText()||await page.locator('main img').count(),route+' rendered');
    assert.ok(await page.locator('link[rel=canonical]').count()===1,route+' canonical');
    if(route==='components/'){
     assert.match(await page.locator('.catalog-lead').innerText(),/137 of 253/);
     const search=page.locator('#search');
     await search.fill('Petal orbit');
     await page.waitForFunction(()=>document.querySelectorAll('article.tile').length===1);
     assert.match(await page.locator('article.tile').innerText(),/Petal orbit/i);
    }
   }
   assert.deepEqual(errors,[],width+' portfolio routes');
   for(const folder of ['orbit/petal-orbit','glass/refraction-ruler','glass/clear-dome-check','glass/acrylic-segments','lens/fisheye-switch','object/mechanical-key']){
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'kits',folder,'package.json'),'utf8'));
    assert.equal(manifest.private,true);
    const rec=Object.values(JSON.parse(fs.readFileSync(path.join(root,'kits/manifest.json'),'utf8'))).find(x=>x.preview?.endsWith('/kits/'+folder+'/index.html'));
    assert.ok(rec&&rec.published,folder);
    const r=await page.goto(origin+prefix+'/kits/'+folder+'/index.html',{waitUntil:'domcontentloaded'});assert.equal(r.status(),200,folder);
    await page.waitForFunction(tag=>!!customElements.get(tag)&&!!document.querySelector(tag)?.shadowRoot,rec.tag);
    if(folder==='glass/refraction-ruler'){
     const slider=page.locator(rec.tag).locator('input[type=range]');await slider.focus();
     await slider.press('Home'); const before=await slider.inputValue();await slider.press('ArrowRight'); assert.notEqual(await slider.inputValue(),before);
    }
    if(folder==='glass/clear-dome-check'){
     const button=page.locator(rec.tag).locator('.dome');
     const before=await button.getAttribute('aria-checked');await button.focus();await button.press('Space');assert.notEqual(await button.getAttribute('aria-checked'),before);
    }
    if(folder==='orbit/petal-orbit'){
     const canvas=page.locator(rec.tag).locator('canvas');
     const before=await canvas.getAttribute('aria-checked');await canvas.focus();await canvas.press('Space');assert.notEqual(await canvas.getAttribute('aria-checked'),before);
    }
   }
   assert.deepEqual(errors,[],width+' independent demos');
   await context.close();console.log('Verified portfolio routes, searchable catalog, six original demo registrations and actual three input changes at '+width+'px');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
