const assert=require('node:assert/strict');
const {chromium,firefox}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
  const engine=process.argv[2]||'chromium';
  const browser=await ({chromium,firefox}[engine]).launch({executablePath:process.env.BROWSER_PATH||undefined});
  const server=http.createServer((req,res)=>{res.setHeader("Content-Type","text/html; charset=utf-8");res.end(fs.readFileSync("index.html"))});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(12000);
    await page.goto(engine==='firefox'?require('node:url').pathToFileURL(path.resolve('index.html')).href:'http://127.0.0.1:'+server.address().port);
    await page.selectOption('#protocol','brief');
    await page.click('#start');
    await page.waitForFunction(()=>/^\d+$/.test(document.querySelector('#counter').textContent));
    await page.waitForTimeout(180);
    await page.keyboard.press('Space');
    await page.click('#stop');
    assert.equal(await page.evaluate(()=>metrics(run).valid_n),1);
    console.log(engine,browser.version(),'native key, display and partial report passed');
    await page.clock.install();
    for(const kind of ['classic','brief']){
      await page.click('#again');
      await page.selectOption('#protocol',kind);
      await page.click('#start');
      const plannedDuration=kind==='classic'?600000:180000;
      // Deterministic export by controlling the seed before the next run is unnecessary:
      // each browser CSV retains its own replay seed and raw RTs.
      let i=0;
      while(await page.locator('#task').isVisible()){
        const delta=await page.evaluate(()=>Math.max(1,Math.ceil(run.due-performance.now())+24));
        await page.clock.fastForward(delta);
        await page.clock.runFor(360);
        await page.evaluate(()=>{
          if(run.phase!=='stimulus')return;
          const ev=new KeyboardEvent('keydown',{code:'Space',bubbles:true});
          Object.defineProperty(ev,'timeStamp',{value:performance.now()});
          document.dispatchEvent(ev);
        });
        assert.ok(++i<250);
      }
      const facts=await page.evaluate(()=>[run.stop-run.start,run.reason,metrics(run).valid_n]);
      assert.ok(facts[0]>=plannedDuration && facts[0]<plannedDuration+11000);
      assert.equal(facts[1],'deadline');
      assert.ok(facts[2]>20);
      const download=page.waitForEvent('download');
      await page.click('#download');
      fs.mkdirSync('browser-output',{recursive:true});
      await (await download).saveAs('browser-output/'+engine+'-'+kind+'.csv');
      console.log(engine,kind,'full virtual-clock protocol, CSV download and report passed;',facts[2],'valid RTs');
    }
    await page.click('#again');await page.click('#start');
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.match(await page.locator('#summary').textContent(),/失焦/);
    assert.deepEqual(errors,[]);
    console.log(engine,'focus-loss termination passed; no page errors');
  } finally {server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
