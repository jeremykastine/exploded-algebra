// CHROMIUM_PATH=/usr/bin/chromium node tests/validate-worked-examples-browser.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const examples=require('../scripts/worked-example-content');
const session=require('../exercise-session');
const root=path.resolve(__dirname,'..');
const original=fs.readFileSync(path.join(root,'exploded-algebra-tool.js'),'utf8');
const instrumented=original.replace('        let expressionRoot = null;',`
        window.exampleTest={
            state:()=>({text:expressionRoot&&expressionToFullyParenthesizedText(expressionRoot),step:demoStepIndex,
                next:getCurrentDemoStep(),complete:isMinimalPlaybackComplete(),message:uiState.message}),
            replay:replayGuidedActionForUndo, skip:finishWorkspaceIntroduction,
            busy:()=>!!workspaceRewriteFlight||!!uiState.simpleToolAnimation||!!uiState.distributionAnimation||
                uiState.previewTimerId!==null||uiState.postviewTimerId!==null||
                !!(uiState.commuteAnimation&&uiState.commuteAnimation.frameId!==null)
        };
        let expressionRoot = null;`);

(async()=>{
    const server=http.createServer((request,response)=>{
        const pathname=new URL(request.url,'http://localhost').pathname;
        const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
        if(!file.startsWith(root+path.sep)) return response.writeHead(404).end();
        try {
            response.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
            response.end(file.endsWith('exploded-algebra-tool.js')?instrumented:fs.readFileSync(file));
        } catch {response.writeHead(404).end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;
    let browser;
    try {
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
            args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const errors=[];
        const page=await browser.newPage({viewport:{width:1100,height:850},reducedMotion:'reduce'});
        page.on('pageerror',error=>errors.push(error.message));
        await page.route('https://**',route=>route.abort());
        await page.goto(base+'/index.html');
        assert.equal(await page.locator('#algebra-examples li').count(),10);
        assert.equal(await page.locator('#arithmetic-examples li').count(),10);
        assert.equal(await page.locator('#openFreePlayButton').count(),1);
        assert.equal(await page.locator('#openJsonFileButton').count(),1);
        assert.equal(await page.locator('#openSimplificationButton').count(),1);
        for(const example of examples) {
            const filename=path.join(root,'exercises','worked',example.id+'.json');
            assert.deepEqual(session.validate(JSON.parse(fs.readFileSync(filename))),example.recording);
            await page.goto(`${base}/examples/${example.id}.html`);
            assert.equal(await page.locator('h1').textContent(),example.title);
            assert.equal(await page.locator('.conventional li').count(),example.conventional.length);
            const iframe=page.locator('.inline-exercise iframe');
            assert.equal(await iframe.count(),1,'Each lesson has exactly one integrated tour');
            await iframe.scrollIntoViewIfNeeded();
            const frame=await iframe.elementHandle().then(handle=>handle.contentFrame());
            await frame.waitForFunction(()=>window.exampleTest?.state().next);
            await frame.evaluate(()=>exampleTest.skip());
            let actions=0,move=0;
            while(!(await frame.evaluate(()=>exampleTest.state())).complete) {
                assert(actions++<250,example.id+': no completion');
                const before=await frame.evaluate(()=>exampleTest.state());
                assert(before.next,example.id+': missing next action '+JSON.stringify(before));
                if(before.next.type==='tool') {
                    const buttons=frame.locator('button.demo-target-button:visible');
                    assert.equal(await buttons.count(),1,`${example.id}: a unique highlighted tool exists at ${before.step}`);
                    await buttons.click();
                } else {
                    assert.notEqual(await frame.evaluate(()=>exampleTest.replay()),false,`${example.id}: action ${before.step}`);
                }
                await frame.waitForFunction(()=>!exampleTest.busy(),{},{timeout:20000});
                const after=await frame.evaluate(()=>exampleTest.state());
                assert.notEqual(after.step,before.step,`${example.id}: each guided action advances`);
                if(after.text!==before.text) {
                    move++;
                    assert.equal(after.text,example.stages[move].expression,`${example.id}: move ${move} matches the written diagrams`);
                }
            }
            assert.equal((await frame.evaluate(()=>exampleTest.state())).text,example.recording.destination);
            assert.equal(move,example.stages.length-1);
            await page.locator('.walkthrough summary').click();
            await page.waitForSelector('[data-stage-diagram] svg');
            assert.match(await page.locator('[data-stage-position]').textContent(),/^Start/);
            for(let i=1;i<example.stages.length;i++) {
                await page.locator('[data-stage-next]').click();
                assert.equal(await page.locator('[data-stage-caption]').textContent(),example.stages[i].caption);
            }
            assert(await page.locator('[data-stage-next]').isDisabled());
            console.log(`${example.id}: ${move} moves complete using highlighted tools; all worked diagrams render.`);
        }
        const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
        phone.on('pageerror',error=>errors.push(error.message));
        await phone.route('https://**',route=>route.abort());
        for(const example of examples) {
            await phone.goto(`${base}/examples/${example.id}.html`);
            assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${example.id}: no page overflow on a phone`);
            await phone.locator('.walkthrough summary').click();
            await phone.waitForSelector('[data-stage-diagram] svg');
            await phone.locator('[data-stage-next]').tap();
            assert.equal(await phone.locator('[data-stage-caption]').textContent(),example.stages[1].caption);
        }
        await phone.goto(base+'/index.html');
        assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The index fits a phone');
        assert.deepEqual(errors,[],'No browser errors');
        console.log('All 20 pages fit a phone, with working touch diagram controls and no browser errors.');
    } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
