// CHROMIUM_PATH=/path/to/chromium node tests/validate-matching-practice-browser.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'exploded-algebra-tool.js'),'utf8');
const instrumented=source.replace('        let expressionRoot = null;', `
        window.practiceTest={
            state:()=>({active:matchingPracticeActive,mode:exerciseMode,loaded:!!loadedExerciseData,
                remaining:rewriteMatchingRun?.remaining.size,total:rewriteMatchingRun?.total,busy:rewriteMatchingRun?.busy,
                view:rewriteMatchingRun?.view,selected:!!rewriteMatchingRun?.selected}),
            pairs:()=>[...rewriteMatchingRun.remaining].map(pair=>({before:pair.before.button.getAttribute('aria-label'),after:pair.after.button.getAttribute('aria-label')})),
            guided:()=>{startRewriteMatching(ExplodedAlgebraMatchingProblems.generatePairs({pairCount:2}),{practice:true,guided:true});updateMatchingPracticeProgress(rewriteMatchingRun);}
        };
        let expressionRoot = null;`);
(async()=>{
    const server=http.createServer((request,response)=>{
        const pathname=new URL(request.url,'http://localhost').pathname;
        const filename=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
        if(!filename.startsWith(root+path.sep))return response.writeHead(404).end();
        try{
            response.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(filename)]||'text/plain');
            response.end(filename.endsWith('/exploded-algebra-tool.js')?instrumented:fs.readFileSync(filename));
        }catch{response.writeHead(404).end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;
    let browser;
    try{
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
            args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const page=await browser.newPage({viewport:{width:1100,height:850},reducedMotion:'reduce'});
        await page.context().route('https://**',route=>route.abort());
        const errors=[],jsonRequests=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('.json'))jsonRequests.push(request.url());});
        await page.goto(base+'/index.html');
        await page.getByRole('link',{name:'Matching Practice',exact:true}).click();
        await page.waitForURL('**/Matching.html');
        const frame=await page.locator('iframe').elementHandle().then(handle=>handle.contentFrame());
        await frame.waitForFunction(()=>window.practiceTest?.state().remaining===6);
        const state=()=>frame.evaluate(()=>practiceTest.state());
        const pairs=()=>frame.evaluate(()=>practiceTest.pairs());
        assert.equal((await state()).mode,null);
        assert.equal((await state()).loaded,false,'Matching practice does not load a JSON exercise');
        assert.deepEqual(jsonRequests,[]);
        assert.equal(await frame.locator('#exerciseModeDialog').isVisible(),false);
        assert.equal(await frame.locator('#workspaceIntroduction').isVisible(),false);
        assert.equal(await frame.locator('#workspaceReferenceArrows').count(),0);
        assert.equal(await frame.locator('.rewrite-matching-card').count(),12);
        assert.match(await frame.locator('#matchingPracticeProgress').textContent(),/0 of 6/);
        const original=JSON.stringify(await pairs());
        const first=(await pairs())[0],wrong=(await pairs())[1];
        await frame.getByRole('button',{name:first.before,exact:true}).press('Enter');
        await frame.getByRole('button',{name:wrong.after,exact:true}).press('Enter');
        assert.equal((await state()).remaining,6,'An incorrect pair cannot remove cards');
        assert.equal(await frame.locator('[data-match-feedback="different"]').count(),1);
        await page.keyboard.press('Escape');
        assert.equal((await state()).selected,false);
        // Use both pointer selection and keyboard activation through the real UI.
        await frame.getByRole('button',{name:first.before,exact:true}).focus();
        await frame.getByRole('button',{name:first.before,exact:true}).click();
        await frame.getByRole('button',{name:first.after,exact:true}).focus();
        await frame.getByRole('button',{name:first.after,exact:true}).click();
        await frame.waitForFunction(()=>!practiceTest.state().busy);
        assert.equal((await state()).remaining,5);
        while((await state()).remaining){
            const pair=(await pairs())[0];
            await frame.getByRole('button',{name:pair.before,exact:true}).press('Enter');
            await frame.getByRole('button',{name:pair.after,exact:true}).press('Enter');
            await frame.waitForFunction(()=>!practiceTest.state().busy);
        }
        assert.match(await frame.locator('#matchingPracticeProgress').textContent(),/6 of 6/);
        assert.match(await frame.locator('#rewriteMatchingStatus').textContent(),/All pairs matched/);
        assert.equal(await frame.locator('#rewriteMatchingStage').isVisible(),true,'Completion stays in the standalone game');
        assert.equal(await frame.locator('.rewrite-matching-card').count(),0);
        await frame.getByRole('button',{name:'New problems',exact:true}).click();
        assert.equal((await state()).remaining,6);
        assert.notEqual(JSON.stringify(await pairs()),original,'New problems generates a fresh set');
        console.log('Separate menu entry, no JSON or mode chooser, feedback, pointer/keyboard matches, completion and new sets passed.');

        await page.emulateMedia({reducedMotion:'no-preference'});
        const animated=(await pairs())[0];
        await frame.getByRole('button',{name:animated.before,exact:true}).press('Enter');
        await frame.getByRole('button',{name:animated.after,exact:true}).press('Enter');
        await frame.waitForFunction(()=>practiceTest.state().busy);
        await frame.getByRole('button',{name:'New problems',exact:true}).click();
        await frame.waitForFunction(()=>practiceTest.state().remaining===6&&!practiceTest.state().busy);
        await page.waitForTimeout(350);
        assert.equal((await state()).remaining,6,'A canceled animation cannot change the new board');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.setViewportSize({width:360,height:800});
        await frame.waitForFunction(()=>{
            const board=document.getElementById('rewriteMatchingBoard').getBoundingClientRect();
            return board.left>=-1&&board.right<=innerWidth+1;
        });
        const viewport=await frame.locator('#rewriteMatchingViewport').boundingBox();
        const previous=(await state()).view;
        await page.mouse.move(viewport.x+150,viewport.y+200);await page.mouse.down();
        await page.mouse.move(viewport.x+150,viewport.y+80,{steps:8});await page.mouse.up();
        assert.notEqual((await state()).view.y,previous.y,'The matching board pans on a phone-sized viewport');
        await page.mouse.wheel(0,-100);
        assert.notEqual((await state()).view.zoom,previous.zoom,'The matching board keeps wheel zoom');
        await frame.getByRole('button',{name:'New problems',exact:true}).click();
        for(const button of ['New problems']){
            const box=await frame.getByRole('button',{name:button,exact:true}).boundingBox();
            assert(box.x>=0&&box.x+box.width<=360,'Practice controls fit a phone');
        }
        if(process.env.MATCHING_SCREENSHOT)await page.screenshot({path:process.env.MATCHING_SCREENSHOT});
        // The retained engine can still guide matching independently of JSON modes.
        await frame.evaluate(()=>practiceTest.guided());
        assert.equal(await frame.locator('.rewrite-matching-card.demo-target-button').count(),1);
        await frame.locator('.rewrite-matching-card.demo-target-button').press('Enter');
        await frame.locator('.rewrite-matching-card.demo-target-button').press('Enter');
        await frame.waitForFunction(()=>!practiceTest.state().busy);
        assert.equal((await state()).remaining,1);
        assert.equal(await frame.locator('.rewrite-matching-card.demo-target-button').count(),1);
        await frame.getByRole('link',{name:'Main menu',exact:true}).click();
        await page.waitForURL('**/index.html');
        assert.deepEqual(errors,[]);
        console.log('Animation cancellation, responsive board, pan/zoom, retained guided mechanism and Main menu return passed.');
    }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
