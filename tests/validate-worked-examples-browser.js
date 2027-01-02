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
                next:getCurrentDemoStep(),complete:isMinimalPlaybackComplete(),stage:uiState.stage,message:uiState.message}),
            skip:finishWorkspaceIntroduction,
            selected:()=>selection.node&&expressionToFullyParenthesizedText(cloneSelectedRangeNode()),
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
        const mode=process.env.TEST_PLAYER_MODE||'guided-mode-b';
        const selected=process.env.TEST_PHONE_ONLY?[]:process.env.TEST_EXAMPLES?examples.filter(example=>process.env.TEST_EXAMPLES.split(',').includes(example.id)):examples;
        for(const example of selected) {
            const filename=path.join(root,'exercises','worked',example.id+'.json');
            assert.deepEqual(session.validate(JSON.parse(fs.readFileSync(filename))),example.recording);
            await page.goto(`${base}/examples/${example.id}.html`);
            assert.equal(await page.locator('h1').textContent(),example.title);
            assert.equal(await page.locator('.conventional li').count(),example.conventional.length);
            const iframe=page.locator('.inline-exercise iframe');
            assert.equal(await iframe.count(),1,'Each lesson has exactly one integrated tour');
            await iframe.scrollIntoViewIfNeeded();
            const frame=await iframe.elementHandle().then(handle=>handle.contentFrame());
            if(mode!=='guided-mode-b') {
                const url=new URL(frame.url());url.searchParams.set('mode',mode);await frame.goto(url.href);
            }
            await frame.waitForFunction(()=>window.exampleTest?.state().next);
            await frame.evaluate(()=>exampleTest.skip());
            let actions=0,move=0,completedText=example.recording.origin;
            while(!(await frame.evaluate(()=>exampleTest.state())).complete) {
                assert(actions++<1000,example.id+': no completion');
                await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
                const before=await frame.evaluate(()=>exampleTest.state());
                assert(before.next,example.id+': missing next action '+JSON.stringify(before));
                if(before.next.type==='select' || before.next.type==='commuteChoice' ||
                    before.next.type==='builder' && before.next.action==='submit') {
                    const outline=frame.locator('[data-guided-selection-outline]');
                    assert.equal(await outline.count(),1,`${example.id}: the next region is highlighted`);
                    // Layout redraws replace the SVG outline while the host
                    // scroll settles. Reacquire it rather than keeping a stale node.
                    for(let retry=0;retry<5;retry++) {
                        try {await outline.scrollIntoViewIfNeeded();break;}
                        catch(error) {if(retry===4 || !error.message.includes('not attached')) throw error;}
                    }
                    const box=await outline.boundingBox();
                    assert(box,`${example.id}: the highlighted region is visible`);
                    if(before.next.type==='select') {
                        const inset=Math.min(10,box.width/3,box.height/3);
                        await page.mouse.move(box.x+inset,box.y+inset);
                        await page.mouse.down();
                        await page.mouse.move(box.x+box.width-inset,box.y+box.height-inset,{steps:3});
                        await page.mouse.up();
                    } else await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
                } else {
                    assert(['tool','builder'].includes(before.next.type));
                    const control=frame.locator('button.demo-target-button:visible,select.demo-target-button:visible');
                    assert.equal(await control.count(),1,`${example.id}: a unique highlighted control exists at ${before.step}`);
                    if(await control.evaluate(element=>element.tagName==='SELECT')) await control.selectOption(before.next.value);
                    else await control.click();
                }
                await frame.waitForFunction(()=>!exampleTest.busy(),{},{timeout:20000});
                const after=await frame.evaluate(()=>exampleTest.state());
                assert.notEqual(after.step,before.step,`${example.id}: action ${before.step} ${JSON.stringify(before.next)} did not advance; selected ${await frame.evaluate(()=>exampleTest.selected())}`);
                if(after.text!==completedText && after.stage!=='builder') {
                    move++;
                    assert.equal(after.text,example.stages[move].expression,`${example.id}: move ${move} matches the written diagrams`);
                    completedText=after.text;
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
            console.log(`${mode} ${example.id}: ${move} moves complete with pointer selections, commute choices and visible controls; all diagrams render.`);
        }
        const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
        phone.on('pageerror',error=>errors.push(error.message));
        await phone.route('https://**',route=>route.abort());
        for(const example of process.env.TEST_SKIP_PHONE?[]:examples) {
            await phone.goto(`${base}/examples/${example.id}.html`);
            assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${example.id}: no page overflow on a phone`);
            // Let the lazy player's first layout settle before clicking a
            // control below it; its initial height otherwise moves that control.
            const iframe=phone.locator('.inline-exercise iframe');
            await iframe.scrollIntoViewIfNeeded();
            const frame=await iframe.elementHandle().then(handle=>handle.contentFrame());
            await frame.waitForFunction(()=>window.exampleTest?.state().next);
            await frame.evaluate(()=>exampleTest.skip());
            await frame.waitForFunction(()=>!exampleTest.busy());
            await phone.locator('.walkthrough summary').tap();
            await phone.waitForSelector('[data-stage-diagram] svg');
            await phone.locator('[data-stage-next]').tap();
            assert.equal(await phone.locator('[data-stage-caption]').textContent(),example.stages[1].caption);
        }
        await phone.goto(base+'/index.html');
        assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'The index fits a phone');
        assert.deepEqual(errors,[],'No browser errors');
        if(!process.env.TEST_SKIP_PHONE) console.log('All 20 pages fit a phone, with working touch diagram controls and no browser errors.');
    } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
