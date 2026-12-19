'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const server = require('node:http').createServer((req,res)=>{
  if(!['/','/index.html','/sw.js'].includes(req.url)){res.writeHead(404);res.end();return;}
  const sw=req.url==='/sw.js';
  res.setHeader('Content-Type',sw?'text/javascript':'text/html');
  res.end(fs.readFileSync(sw?'sw.js':'index.html'));
});
async function run(){
  fs.mkdirSync('screens',{recursive:true});
  await new Promise(resolve=>server.listen(0,'localhost',resolve));
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox']});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://localhost:'+server.address().port+'/');
    await page.waitForSelector('.pair',{timeout:8000});
    const check=async()=>{
      const problems=await page.evaluate(()=>{
        const out=[];
        if(document.documentElement.scrollWidth>innerWidth)out.push('page overflow');
        for(const el of document.querySelectorAll('button,input')){
          if(!el.offsetWidth)continue;
          if(el.offsetWidth<44||el.offsetHeight<44)out.push('small '+(el.id||el.innerText));
          if(el.tagName==='BUTTON'&&el.scrollWidth>el.clientWidth+1)out.push('overflow '+el.innerText);
        }
        return out;
      });
      assert.deepEqual(problems,[]);
    };
    for(const [width,height] of [[320,680],[360,800],[390,844],[412,915],[768,1024],[1440,960]]){
      await page.setViewportSize({width,height});
      await page.reload();
      await page.waitForSelector('.pair',{timeout:8000});
      await check();
      await page.screenshot({path:'screens/'+width+'.png'});
      for(const tab of ['fonts','graphics','text','motion']){
        await page.locator('[data-tab="'+tab+'"]').evaluate(el=>el.click());
        await page.locator('.option').nth(1).evaluate(el=>el.click());
        await check();
      }
      await page.locator('[data-tab="colours"]').evaluate(el=>el.click());
      await page.evaluate(()=>scrollTo(0,0));
      console.log('PASS layout: '+width+' x '+height);
    }
    await page.click('#more');
    assert.equal(await page.locator('.pair').count(),12);
    await page.click('#manualBtn');
    await page.fill('#fgHex','#FFFF00');
    await page.fill('#bgHex','#FFFFFF');
    assert.match(await page.innerText('#manualScore'),/Bad/);
    await page.fill('#fgHex','#000000');
    assert.match(await page.innerText('#manualScore'),/21:1.*Excellent/);
    await page.click('#theme');
    await page.click('#safe');
    await page.click('#save');
    await page.fill('#client','Test client');
    await page.click('#saveForm button');
    await page.click('#clients button:first-child');
    await check();
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    await check();
    await page.screenshot({path:'screens/light.png'});
    const png=await page.screenshot();
    await page.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:png});
    await page.waitForSelector('#sample',{state:'hidden',timeout:5000});
    assert((await page.locator('.swatch').count())<=8);
    await page.click('#safe');
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:'screens/portrait.png'});
    await check();
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('.pair',{timeout:8000});
    assert.deepEqual(errors,[]);
    console.log('PASS manual check, palette save, image input and offline reload');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
