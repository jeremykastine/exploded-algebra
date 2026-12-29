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
                manuallyPanned: workspaceViewManuallyPanned,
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
            skipIntroduction: finishWorkspaceIntroduction,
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
        const assertReferenceVisible = async (name, inset = 0) => {
            const box=await page.locator(`[data-workspace-exploded="${name}"]`).boundingBox();
            close(box.x,inset,'The reference card aligns with the left edge');
            close(box.y,inset,'The reference card aligns with the top edge');
            assert(box.x+box.width<=page.viewportSize().width+1 && box.y+box.height<=page.viewportSize().height+1,'The reference fits the view');
        };
        const assertStack = (snapshot, height) => {
            close(snapshot.bounds.left,snapshot.endpoints.origin.x,'Origin aligns with current');
            close(snapshot.bounds.left,snapshot.endpoints.destination.x,'Destination aligns with current');
            close(snapshot.endpoints.destination.y-snapshot.endpoints.origin.y,height,'Origin is one screen above destination');
            close(snapshot.bounds.top-snapshot.endpoints.destination.y,height,'Destination is one screen above current');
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
                close(card.y,pencil.y+pencil.height+20,'The next replacement stays directly below the pencil');
            }
            if(step) {
                close(step.width,step.before.width,'The card uses the pre width');
                close(step.height,step.before.height,'The card uses the pre height');
            }
        };

        const started=Date.now();
        await page.goto(`${base}/exploded-algebra.html?file=exercises/story-quiet-numbers.json`);
        await page.waitForFunction(() => window.layoutTest?.state().introduction === 'origin');
        await page.evaluate(()=>{
            const capture=()=>{
                const phase=layoutTest.state().introduction, name=phase==='origin'?'original':phase==='destination'?'goal':null;
                const box=name&&document.querySelector(`[data-workspace-exploded="${name}"]`).getBoundingClientRect();
                return {phase,time:performance.now(),box:box&&{x:box.x,y:box.y,right:box.right,bottom:box.bottom},width:innerWidth,height:innerHeight};
            };
            window.openingPhases=[capture()];
            new MutationObserver(()=>openingPhases.push(capture()))
                .observe(document.getElementById('expressionWorkspaceSvg'),{attributes:true,attributeFilter:['data-introduction-phase']});
        });
        await assertReferenceVisible('original');
        assert.equal(await page.locator('#workspaceIntroductionCountdown').count(),0,'The countdown is removed');
        const fixed=await referenceTransforms(), initial=await layout();
        assertStack(initial,850);
        close((await currentBox()).y,1700,'Current begins two full screens below origin at 100% zoom');
        assert.equal(await page.locator('#bottomControlsPanel').isVisible(),false);
        assert.equal(await page.locator('.workspace-rewrite-card').isVisible(),false,'Tools and rewrite cards wait until the opening sequence finishes');
        assert.equal(await page.locator('#svgContainer').evaluate(element=>getComputedStyle(element).backgroundColor),'rgba(0, 0, 0, 0)');
        await page.mouse.move(700,450);await page.mouse.down();await page.mouse.move(850,600,{steps:5});await page.mouse.up();
        await page.mouse.wheel(0,-200);
        assert.equal((await state()).manuallyPanned,false,'Gestures cannot fight the opening sequence');
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        assert.deepEqual(await referenceTransforms(),fixed,'Resizing reframes the view without moving reference cards');
        assertStack(await layout(),850);
        await page.setViewportSize({width:844,height:390});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        assert.deepEqual(await referenceTransforms(),fixed,'Landscape rotation preserves the captured reference distance');
        await page.setViewportSize({width:390,height:844});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.waitForFunction(() => !layoutTest.state().introduction);
        const phases=await page.evaluate(()=>window.openingPhases);
        assert.deepEqual(phases.map(state=>state.phase),['origin','pan-to-destination','destination','pan-to-current',null]);
        assert(phases[1].time-phases[0].time>=800,'Origin remains visible for one second');
        assert(phases[3].time-phases[2].time>=950,'Destination remains visible for one second');
        assert(phases[2].time-phases[1].time>=850 && phases[4].time-phases[3].time>=850,'Both pans are smooth transitions');
        for(const visit of [phases[0],phases[2]]) {
            close(visit.box.x,0,'Each reference visit starts at the left edge');
            close(visit.box.y,0,'Each reference visit starts at the top edge');
            assert(visit.box.right<=visit.width+1 && visit.box.bottom<=visit.height+1,'Each visited reference fits the viewport');
        }
        assert(Date.now()-started>=3600,'Both one-second holds and both pans complete');
        const home=await currentBox();close(home.x,0,'The current expression starts at the left');close(home.y,0,'The current expression starts at the top');
        assert.equal(await page.locator('#bottomControlsPanel').isVisible(),true);
        assert.deepEqual(await referenceTransforms(),fixed,'Panning leaves reference coordinates fixed');
        console.log('Origin/destination/current sequence, one-second holds, both pans, rotation and fixed screen-height spacing passed.');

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
            assertStack(shifted,850);
            assert.deepEqual(await referenceTransforms(),fixed,'Arithmetic and resizing preserve reference positions');
        }
        assert.notEqual((await layout()).bounds.bottom,initial.bounds.bottom,'The fixture exercises a change in expression height');
        await page.evaluate(()=>layoutTest.undo());
        const undone=await layout();undone.index=(await state()).index;await assertNext(undone);
        assertStack(undone,850);
        assert.deepEqual(await referenceTransforms(),fixed,'Undo preserves the reference area');
        const refs=(await layout()).endpoints;
        await page.evaluate(ref=>layoutTest.pan(24-ref.origin.x,24-ref.origin.y),refs);
        await assertReferenceVisible('original',24);
        await page.evaluate(ref=>layoutTest.pan(24-ref.destination.x,24-ref.destination.y),refs);
        await assertReferenceVisible('goal',24);
        assert.deepEqual(await referenceTransforms(),fixed,'Panning back up reaches the same reference cards');
        await page.evaluate(()=>layoutTest.home());
        console.log('One pre card over the pencil, animated rewrites, Undo and aligned reference cards passed.');

        const endpointOnly={format:'exploded-algebra-recording',formatVersion:1,origin:'((2)+(3))',destination:'(5)',solution:[],rewrites:[]};
        await page.evaluate(data=>layoutTest.launch(data,'figure-it-out-yourself-mode'),endpointOnly);
        const reloaded=await layout();
        assertStack(reloaded,page.viewportSize().height);
        assert.equal((await state()).introduction,'origin');
        assert.equal((await layout()).cards.length,0,'Endpoint-only JSON still has an overview');
        await page.evaluate(()=>layoutTest.skipIntroduction());
        assert.equal((await state()).introduction,null);
        assert.equal(await page.locator('#workspaceIntroductionCountdown').count(),0);
        assert.equal(await page.locator('#workspaceReferenceArrows').count(),0,'The reference cards have no connecting arrows');
        const matchFixture=JSON.parse(fs.readFileSync(path.join(root,'exercises/story-quiet-numbers.json'),'utf8'));
        await page.evaluate(data=>layoutTest.launch(data,'have-some-rewrites-mode'),matchFixture);
        assert.equal((await state()).matching,false,'JSON exercises do not start matching');
        await page.evaluate(()=>layoutTest.skipIntroduction());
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
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceToolbarSizeMenuToggle').click();
        await page.locator('[data-workspace-action="toolbarSizePreset"][data-zoom="1.5"]').click();
        bar=await toolbar();close(bar.y+bar.height+(await nextBox()).height+28,850,'Resizing reserves space below the toolbar for the card');
        await assertNext(await layout());
        for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1024,height:768}]) {
            await page.setViewportSize(viewport);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            bar=await toolbar();close(bar.y+bar.height+(await nextBox()).height+28,viewport.height,'Rotation preserves the toolbar and card stack');
            await assertNext(await layout());
        }
        console.log('Pre-card anchoring through pan, zoom, toolbar resizing and phone/tablet rotation passed.');
        await page.evaluate(()=>layoutTest.creative());
        assert.equal((await state()).introduction,null);
        assert.equal(await page.locator('#workspaceIntroductionCountdown').count(),0);
        assert.equal((await state()).building,true,'Free Play goes directly to its builder');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.evaluate(data=>layoutTest.launch(data,'figure-it-out-yourself-mode'),endpointOnly);
        const reducedLoad=await layout();
        assertStack(reducedLoad,page.viewportSize().height);
        await page.evaluate(()=>{
            window.introductionPhases=[];
            new MutationObserver(()=>introductionPhases.push(document.getElementById('expressionWorkspaceSvg').dataset.introductionPhase))
                .observe(document.getElementById('expressionWorkspaceSvg'),{attributes:true,attributeFilter:['data-introduction-phase']});
        });
        await page.waitForFunction(()=>!layoutTest.state().introduction);
        assert.equal(await page.evaluate(()=>introductionPhases.some(phase=>phase?.startsWith('pan-to-'))),false,'Reduced motion changes views without an animated pan');
        assert(await page.evaluate(()=>introductionPhases.includes('destination')),'Reduced motion still visits destination');
        assert.deepEqual(errors,[]);
        console.log('Skip, endpoint-only JSON, given rewrites, canceled introductions, Free Play and reduced motion passed.');
    } finally { await browser?.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
