// CHROMIUM_PATH=/path/to/chromium node tests/validate-workspace-layout-browser.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const instrumented = source.replace('        let expressionRoot = null;', `
        window.layoutTest = {
            state: () => ({ introduction: workspaceIntroduction?.phase ?? null, zoom: workspaceZoom,
                pan: {x: workspacePanX, y: workspacePanY},
                index: numericalRewriteIndex, next: getCurrentDemoStep(), text: getExpressionTextForTrace(),
                busy: !!workspaceRewriteFlight, phase: workspaceSvg.dataset.rewritePhase,
                building: buildingStartingExpression, matching: !!rewriteMatchingRun }),
            layout: () => workspaceRewriteLists && ({ bounds: {...workspaceRewriteLists.bounds},
                endpoints: clonePlainData(workspaceRewriteLists.endpoints),
                cards: workspaceRewriteLists.cards.map(card => ({x:card.x,y:card.y,width:card.width,height:card.height,
                    before: {x:card.beforeSide.x,y:card.beforeSide.y,width:card.beforeSide.width,height:card.beforeSide.height},
                    after: {x:card.afterSide.x,y:card.afterSide.y,width:card.afterSide.width,height:card.afterSide.height}})) }),
            replay: replayGuidedActionForUndo, undo: undoExpressionStep, launch: launchJsonExercise,
            creative: startCreativeSession, pan: (x,y) => { workspaceViewManuallyPanned=true; setWorkspacePan(x,y); },
            zoom: setWorkspaceZoomPreset,
            home: () => {workspaceViewManuallyPanned=false; resetWorkspacePanToDefault();}
        };
        let expressionRoot = null;`);

(async () => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const filename = path.resolve(root, '.' + (pathname === '/' ? '/exploded-algebra.html' : pathname));
        if (!filename.startsWith(root + path.sep)) return response.writeHead(404).end();
        try {
            response.setHeader('Content-Type', {'.js':'application/javascript','.json':'application/json','.css':'text/css','.html':'text/html'}[path.extname(filename)] || 'text/plain');
            response.end(filename.endsWith('/exploded-algebra-tool.js') ? instrumented : fs.readFileSync(filename));
        } catch { response.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    let browser;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
            args: ['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
        const page = await browser.newPage({ viewport:{width:1100,height:850} });
        await page.context().route('https://**', route => route.abort());
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const state = () => page.evaluate(() => layoutTest.state());
        const layout = () => page.evaluate(() => layoutTest.layout());
        const referenceTransforms = () => page.locator('[data-workspace-exploded]').evaluateAll(elements => elements.map(element => element.getAttribute('transform')));
        const currentBox = () => page.evaluate(() => {
            const bounds=layoutTest.layout().bounds, svg=document.getElementById('expressionWorkspaceSvg');
            const point=svg.createSVGPoint();point.x=bounds.left;point.y=bounds.top;
            const screen=point.matrixTransform(svg.getScreenCTM());return {x:screen.x,y:screen.y};
        });
        const close = (a,b,message) => assert(Math.abs(a-b)<1, `${message}: ${a} vs ${b}`);
        const assertReferencesVisible = async (atTopLeft = false) => {
            const boxes=await page.locator('[data-workspace-exploded]').evaluateAll(elements => elements.map(element => {
                const box=element.getBoundingClientRect();return {left:box.left,right:box.right,top:box.top,bottom:box.bottom};
            }));
            assert.equal(boxes.length,2);
            close(boxes[0].top,boxes[1].top,'Reference cards share a top edge');
            assert(boxes[1].left>boxes[0].right,'References are side by side');
            if(atTopLeft) {
                close(boxes[0].left,0,'The opening reference area starts at the left edge');
                close(boxes[0].top,0,'The opening reference area starts at the top edge');
            }
            const viewport=page.viewportSize();
            for(const box of boxes) assert(box.left>=-1 && box.right<=viewport.width+1 && box.top>=-1 && box.bottom<viewport.height,'The overview fits both references');
            return boxes;
        };
        const assertIntroductionBelowCards = async boxes => {
            const message=await page.locator('#workspaceIntroductionMessage').boundingBox();
            const countdown=await page.locator('#workspaceIntroductionCountdown').boundingBox();
            const skip=await page.locator('#skipWorkspaceIntroduction').boundingBox();
            close(message.y,Math.max(...boxes.map(box=>box.bottom))+16,'The panning message sits directly below both cards');
            assert(countdown.y>=message.y+message.height+7,'The countdown is below the panning message');
            assert(countdown.height>=63,'The countdown is large');
            assert(skip.y>=countdown.y+countdown.height,'Start now follows the countdown');
            assert(skip.y+skip.height<=page.viewportSize().height+1,'Cards, message and countdown fit the opening view');
        };
        const assertNext = async snapshot => {
            const step=snapshot.cards[(snapshot.index ?? 0)];
            close(snapshot.endpoints.origin.x,snapshot.bounds.left,'Origin and current cards share their left edge');
            assert.equal(await page.locator('.workspace-rewrite-card').count(),step ? 1 : 0,'Only the next replacement is displayed');
            assert.equal(await page.locator('[data-rewrite-group="used"]').count(),0,'Completed replacements are not displayed');
            if(step) {
                assert.equal(await page.locator('.workspace-rewrite-card > [data-rewrite-side="before"]').count(),1,'Only the pre card is displayed by default');
                assert.equal(await page.locator('.workspace-rewrite-card > [data-rewrite-side="after"]').count(),0,'The post card is hidden');
                const card=await page.locator('.workspace-rewrite-card-hit-area').boundingBox();
                const pencil=await page.locator('[data-contextual-manual-rewrite]').boundingBox();
                close(card.x+card.width/2,pencil.x+pencil.width/2,'The next replacement is centered over the pencil');
                close(card.y+card.height,pencil.y-20,'The next replacement stays directly above the pencil');
            }
            if(step) {
                close(step.width,step.before.width,'The card uses the pre width');
                close(step.height,step.before.height,'The card uses the pre height');
            }
        };

        const started=Date.now();
        await page.goto(`${base}/exploded-algebra.html?file=exercises/story-quiet-numbers.json`);
        await page.waitForFunction(() => window.layoutTest?.state().introduction === 'hold');
        await page.evaluate(()=>{
            const counter=document.getElementById('workspaceIntroductionCountdown');
            window.countdownStates=[{value:counter.textContent,phase:layoutTest.state().introduction}];
            window.openingPhases=[];
            new MutationObserver(()=>countdownStates.push({value:counter.textContent,phase:layoutTest.state().introduction}))
                .observe(counter,{childList:true,characterData:true,subtree:true});
            new MutationObserver(()=>openingPhases.push({phase:layoutTest.state().introduction,countdownHidden:counter.hidden}))
                .observe(document.getElementById('expressionWorkspaceSvg'),{attributes:true,attributeFilter:['data-introduction-phase']});
        });
        await assertIntroductionBelowCards(await assertReferencesVisible(true));
        assert.equal(await page.locator('#workspaceIntroductionCountdown').textContent(),'3');
        const fixed=await referenceTransforms(), initial=await layout();
        close(initial.bounds.top-initial.endpoints.origin.y,850,'Reference tops are exactly one load-time screen above the current top');
        close((await currentBox()).y,850,'The current card begins one full screen below the reference tops at 100% zoom');
        assert.equal(await page.locator('#bottomControlsPanel').isVisible(),false);
        assert.equal(await page.locator('.workspace-rewrite-card').isVisible(),false,'Only the reference cards are shown during the countdown');
        assert.equal(await page.locator('#svgContainer').evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(232, 245, 233)');
        const heldView=await state();
        await page.mouse.move(700,450);await page.mouse.down();await page.mouse.move(850,600,{steps:5});await page.mouse.up();
        await page.mouse.wheel(0,-200);
        assert.deepEqual((await state()).pan,heldView.pan,'Gestures cannot fight the opening view');
        assert.equal((await state()).zoom,heldView.zoom);
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await assertIntroductionBelowCards(await assertReferencesVisible(true));
        assert.deepEqual(await referenceTransforms(),fixed,'Resizing reframes the view without moving reference cards');
        close((await layout()).bounds.top-(await layout()).endpoints.origin.y,850,'Resizing keeps the load-time screen distance');
        await page.setViewportSize({width:844,height:390});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await assertIntroductionBelowCards(await assertReferencesVisible(true));
        assert.deepEqual(await referenceTransforms(),fixed,'Landscape rotation preserves the captured reference distance');
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.waitForFunction(() => !layoutTest.state().introduction);
        const countdownStates=await page.evaluate(()=>window.countdownStates);
        assert.deepEqual([...new Set(countdownStates.map(state=>state.value))],['3','2','1'],'The countdown runs in order');
        assert(countdownStates.every(state=>state.phase==='hold'),'Countdown digits precede scrolling');
        assert(await page.evaluate(()=>openingPhases.some(state=>state.phase==='panning'&&state.countdownHidden)),
            'The countdown disappears before scrolling');
        assert(Date.now()-started>=2900,'References are held for about three seconds');
        const home=await currentBox();close(home.x,0,'The current expression starts at the left');close(home.y,0,'The current expression starts at the top');
        assert.equal(await page.locator('#bottomControlsPanel').isVisible(),true);
        assert.deepEqual(await referenceTransforms(),fixed,'Panning leaves reference coordinates fixed');
        console.log('Upper-left reference cards, 3/2/1 countdown, smooth arrival, portrait fit and fixed reference positions passed.');

        await page.setViewportSize({width:1100,height:850});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.screenshot({path:process.env.LAYOUT_SCREENSHOT || '/tmp/exploded-algebra-layout.png'});
        while((await state()).next) {
            const before=await state();
            if(before.next.type==='select') {
                assert.notEqual(await page.evaluate(()=>layoutTest.replay()),false);
                continue;
            }
            assert(before.next.rewrite,'This fixture supplies arithmetic shortcuts');
            const positions=await layout();positions.index=before.index;await assertNext(positions);
            await page.locator('.workspace-rewrite-card.demo-target-button .workspace-rewrite-card-hit-area').click();
            await page.waitForFunction(()=>layoutTest.state().phase==='resize-blank');
            assert.deepEqual(await referenceTransforms(),fixed,'References do not move during the rewrite flight');
            await page.waitForFunction(()=>!layoutTest.state().busy);
            const after=await state(), shifted=await layout();shifted.index=after.index;await assertNext(shifted);
            close(shifted.bounds.top-shifted.endpoints.origin.y,850,'Rewrites preserve the captured one-screen separation');
            assert.deepEqual(await referenceTransforms(),fixed,'Arithmetic and resizing preserve reference positions');
        }
        assert.notEqual((await layout()).bounds.bottom,initial.bounds.bottom,'The fixture exercises a change in expression height');
        await page.evaluate(()=>layoutTest.undo());
        const undone=await layout();undone.index=(await state()).index;await assertNext(undone);
        close(undone.bounds.top-undone.endpoints.origin.y,850,'Undo preserves the one-screen separation');
        assert.deepEqual(await referenceTransforms(),fixed,'Undo preserves the reference area');
        const refs=(await layout()).endpoints;
        await page.evaluate(ref=>layoutTest.pan(24-ref.origin.x,24-ref.origin.y),refs);
        await assertReferencesVisible();
        assert.deepEqual(await referenceTransforms(),fixed,'Panning back up reaches the same reference cards');
        await page.evaluate(()=>layoutTest.home());
        console.log('One pre card over the pencil, animated rewrites, Undo and aligned reference cards passed.');

        const endpointOnly={format:'exploded-algebra-recording',formatVersion:1,origin:'((2)+(3))',destination:'(5)',solution:[],rewrites:[]};
        await page.evaluate(data=>layoutTest.launch(data,'figure-it-out-yourself-mode'),endpointOnly);
        const reloaded=await layout();
        close(reloaded.bounds.top-reloaded.endpoints.origin.y,page.viewportSize().height,'A new exercise captures the current screen height');
        assert.equal((await state()).introduction,'hold');
        assert.equal((await layout()).cards.length,0,'Endpoint-only JSON still has an overview');
        await page.getByRole('button',{name:'Start now',exact:true}).click();
        assert.equal((await state()).introduction,null);
        assert.equal(await page.locator('#workspaceIntroductionCountdown').isVisible(),false,'Start now cancels the countdown');
        assert.equal(await page.locator('#workspaceReferenceArrows > path').count(),3,'A continuous trunk branches to both references');
        const matchFixture=JSON.parse(fs.readFileSync(path.join(root,'exercises/story-quiet-numbers.json'),'utf8'));
        await page.evaluate(data=>layoutTest.launch(data,'have-some-rewrites-mode'),matchFixture);
        assert.equal((await state()).matching,false,'JSON exercises do not start matching');
        await page.getByRole('button',{name:'Start now',exact:true}).click();
        assert.equal((await state()).matching,false,'Given rewrites are ready immediately after the overview');
        const snapshot=await layout();snapshot.index=(await state()).index;await assertNext(snapshot);
        const nextBox=()=>page.locator('.workspace-rewrite-card-hit-area').boundingBox();
        const anchored=await nextBox(), oldView=await state();
        await page.evaluate(view=>layoutTest.pan(view.pan.x-120,view.pan.y-90),oldView);
        assert.notDeepEqual((await state()).pan,oldView.pan,'The workspace actually pans');
        assert.deepEqual(await nextBox(),anchored,'The replacement does not pan with the workspace');
        await page.evaluate(()=>layoutTest.zoom(1.5));
        const enlarged=await nextBox();
        close(enlarged.width,anchored.width*1.5,'Replacement width follows workspace zoom');
        close(enlarged.height,anchored.height*1.5,'Replacement height follows workspace zoom');
        await assertNext(await layout());
        assert.equal(await page.locator('[data-palette-handle="move"]').count(),0,'The top handle is removed');
        const toolbar=()=>page.locator('#bottomControlsPanel').boundingBox();
        let bar;
        await page.locator('[data-palette-handle="resize-left"]').press('ArrowLeft');
        bar=await toolbar();close(bar.y+bar.height,850,'Resizing keeps the toolbar at the bottom');
        await assertNext(await layout());
        for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1024,height:768}]) {
            await page.setViewportSize(viewport);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            bar=await toolbar();close(bar.y+bar.height,viewport.height,'Rotation preserves bottom docking');
            await assertNext(await layout());
        }
        console.log('Pre-card anchoring through pan, zoom, toolbar resizing and phone/tablet rotation passed.');
        await page.evaluate(()=>layoutTest.creative());
        assert.equal((await state()).introduction,null);
        assert.equal(await page.locator('#workspaceIntroductionCountdown').isVisible(),false,'Leaving an exercise clears the countdown');
        assert.equal((await state()).building,true,'Free Play goes directly to its builder');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.evaluate(data=>layoutTest.launch(data,'figure-it-out-yourself-mode'),endpointOnly);
        const reducedLoad=await layout();
        close(reducedLoad.bounds.top-reducedLoad.endpoints.origin.y,page.viewportSize().height,'Reloading after rotation captures the new screen height');
        await page.evaluate(()=>{
            window.introductionPhases=[];
            new MutationObserver(()=>introductionPhases.push(document.getElementById('expressionWorkspaceSvg').dataset.introductionPhase))
                .observe(document.getElementById('expressionWorkspaceSvg'),{attributes:true,attributeFilter:['data-introduction-phase']});
        });
        await page.waitForFunction(()=>!layoutTest.state().introduction);
        assert.equal(await page.evaluate(()=>introductionPhases.includes('panning')),false,'Reduced motion changes views without an animated pan');
        assert.deepEqual(errors,[]);
        console.log('Skip, endpoint-only JSON, given rewrites, canceled introductions, Free Play and reduced motion passed.');
    } finally { await browser?.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
