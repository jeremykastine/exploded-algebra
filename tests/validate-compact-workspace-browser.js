// CHROMIUM_PATH=/path/to/chromium node tests/validate-compact-workspace-browser.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const source = fs.readFileSync(path.join(root,'exploded-algebra-tool.js'),'utf8');
const instrumented = source.replace('        let expressionRoot = null;', `
        window.compactCheck = {
            state: () => ({building:buildingStartingExpression,text:getExpressionTextForTrace(),next:getCurrentDemoStep(),complete:isMinimalPlaybackComplete(),introduction:workspaceIntroduction,
                busy:!!workspaceRewriteFlight || !!uiState.simpleToolAnimation || !!uiState.distributionAnimation ||
                    !!uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null}),
            replay:replayGuidedActionForUndo,
            geometry: () => {
                const box=workspaceRewriteLists?.bounds ?? getExpressionBounds();
                const screen=(x,y)=>{const point=workspaceSvg.createSVGPoint();point.x=x;point.y=y;return point.matrixTransform(workspaceSvg.getScreenCTM());};
                const first=screen(box.left,box.top),last=screen(box.right,box.bottom);
                const toolbar=bottomControlsPanel.getBoundingClientRect();
                const pencil=mainActionPanel.querySelector('[data-contextual-manual-rewrite]')?.getBoundingClientRect();
                const card=workspaceRewriteLists?.cards[numericalRewriteIndex]?.beforeSide.element.getBoundingClientRect();
                return {left:first.x,top:first.y,right:last.x,bottom:last.y,zoom:workspaceZoom,
                    pencil:pencil&&{left:pencil.left,width:pencil.width,bottom:pencil.bottom},
                    card:card&&{left:card.left,width:card.width,top:card.top},
                    toolbar:{left:toolbar.left,top:toolbar.top,width:toolbar.width,height:toolbar.height}};
            }
        };
        let expressionRoot = null;`);
const close=(a,b,message)=>assert(Math.abs(a-b)<1,`${message}: ${a} vs ${b}`);
const closeScroll=(a,b,message)=>assert(Math.abs(a-b)<=2,`${message}: ${a} vs ${b}`);
const anchored=view=>{
    close(view.bottom+16,view.toolbar.top,'A fixed buffer separates the expression and toolbar');
    close(view.top,56,'Only a small buffer remains above the visible expression');
    close((view.left+view.right)/2,view.toolbar.left+view.toolbar.width/2,'The expression stays centered above the toolbar');
    if(view.card?.width && view.pencil?.width){
        close(view.card.top,view.pencil.bottom+20,'The pre card stays below the pencil');
        close(view.card.left+view.card.width/2,view.pencil.left+view.pencil.width/2,'The card is centered on the pencil');
    }
};
(async()=>{
    const server=http.createServer((request,response)=>{
        const url=new URL(request.url,'http://localhost');
        const file=path.resolve(root,'.'+url.pathname);
        if(!file.startsWith(root+path.sep)) return response.writeHead(404).end();
        try{
            response.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)] || 'application/octet-stream');
            response.end(file.endsWith('/exploded-algebra-tool.js')?instrumented:fs.readFileSync(file));
        }catch{response.writeHead(404).end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    let browser;
    try{
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined,
            args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const page=await browser.newPage({viewport:{width:900,height:850}});
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.route('https://**',route=>route.abort());
        const base=`http://127.0.0.1:${server.address().port}`;
        await page.goto(base+'/exploded-algebra.html?file=exercises/combine-reciprocals.json&mode=tour-mode-a&embed=1');
        await page.waitForFunction(()=>window.compactCheck?.state().next);
        assert.equal((await page.evaluate(()=>compactCheck.state())).introduction,null);
        assert.equal(await page.locator('[data-workspace-exploded]').count(),0);
        let view=await page.evaluate(()=>compactCheck.geometry());
        anchored(view);
        await page.mouse.move(view.left-2,view.top-2);
        await page.mouse.down();await page.mouse.move(view.right+2,view.bottom+2,{steps:8});await page.mouse.up();
        assert.equal((await page.evaluate(()=>compactCheck.state())).next.type,'tool','A drag rectangle selects the guided region');
        const original=view;
        assert.equal(await page.locator('[data-palette-handle]').count(),0);
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceToolbarSizeMenuToggle').click();
        await page.locator('[data-workspace-action="toolbarSizePreset"][data-zoom="1.5"]').click();
        view=await page.evaluate(()=>compactCheck.geometry());anchored(view);
        close(view.toolbar.width,original.toolbar.width*1.5,'The toolbar size menu resizes only the toolbar');
        close(view.right-view.left,original.right-original.left,'Toolbar resizing preserves expression size');
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceZoomMenuToggle').click();
        await page.locator('[data-workspace-action="zoomPreset"][data-zoom="0.75"]').click();
        view=await page.evaluate(()=>compactCheck.geometry());anchored(view);
        assert.equal(view.zoom,.75);
        close(view.toolbar.width,original.toolbar.width*1.5,'Resizing the expression preserves toolbar size');
        close(view.right-view.left,(original.right-original.left)*.75,'Menu zoom sets the exact expression size');
        await page.goto(base+'/exploded-algebra.html?file=exercises/intro-expand-and-combine.json&mode=tour-mode-b&embed=1');
        await page.waitForFunction(()=>window.compactCheck?.state().next);
        for(let step=0;step<100 && !(await page.evaluate(()=>compactCheck.state())).complete;step++){
            assert.notEqual(await page.evaluate(()=>compactCheck.replay()),false);
            const samples=await page.evaluate(async()=>{
                const samples=[];
                do{samples.push(compactCheck.geometry());if(!compactCheck.state().busy)break;await new Promise(requestAnimationFrame);}while(samples.length<1200);
                return samples;
            });
            for(const sample of samples){anchored(sample);close(sample.top,56,'Every animation frame fits its visible expression');assert.equal(sample.zoom,1);}
        }
        assert((await page.evaluate(()=>compactCheck.state())).complete,'The entire embedded tour reaches its destination');
        await page.goto(base+'/What-is-exploded-algebra.html');
        assert.equal(await page.locator('.inline-exercise iframe').count(),4);
        assert.equal(await page.locator('a[href*="exploded-algebra.html?file="]').count(),0,'Tour references are replaced inline');
        await page.locator('.inline-exercise iframe').first().scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>document.querySelector('.inline-exercise iframe')?.contentWindow?.compactCheck?.state().next);
        assert.equal(page.url(),base+'/What-is-exploded-algebra.html');
        const exercise=page.frames().find(frame=>frame.url().includes('intro-expand-and-combine.json'));
        const frameElement=page.locator('.inline-exercise iframe').first();
        const nextBefore=await exercise.evaluate(()=>JSON.stringify(compactCheck.state().next));
        const scrollY=()=>page.evaluate(()=>window.scrollY);
        const drag=async(selector,dy)=>{
            await frameElement.scrollIntoViewIfNeeded();
            const rect=await exercise.locator(selector).first().boundingBox();
            assert(rect,selector);
            const x=rect.x+rect.width/2,y=rect.y+rect.height/2,before=await scrollY();
            await page.mouse.move(x,y);await page.mouse.down();
            await page.mouse.move(x,y+dy,{steps:8});await page.mouse.up();
            closeScroll(await scrollY(),before-dy,'A drag on '+selector+' scrolls the reading page by its distance');
            assert.equal(await exercise.evaluate(()=>JSON.stringify(compactCheck.state().next)),nextBefore,'Scrolling never advances the exercise');
            assert.equal(await exercise.locator('[data-drag-selection]').count(),0,'Scrolling leaves no selection rectangle');
        };
        for(const selector of ['[data-contextual-manual-rewrite]', '#workspaceUtilityMenuToggle',
            '.main-action-panel button[disabled]', '.workspace-rewrite-card-hit-area']) await drag(selector,-55);
        // The blank part of the SVG also belongs to page scrolling.
        await frameElement.scrollIntoViewIfNeeded();
        let frameRect=await frameElement.boundingBox();
        view=await exercise.evaluate(()=>compactCheck.geometry());
        let before=await scrollY();
        await page.mouse.move(frameRect.x+20,frameRect.y+view.top+20);await page.mouse.down();
        await page.mouse.move(frameRect.x+20,frameRect.y+view.top+65,{steps:6});await page.mouse.up();
        closeScroll(await scrollY(),before-45,'Blank workspace drags scroll the page in either direction');
        // Tool taps and handle drags remain local interactions.
        await exercise.locator('#workspaceUtilityMenuToggle').click();
        assert.equal(await exercise.locator('#workspaceUtilityMenuToggle').getAttribute('aria-expanded'),'true');
        await exercise.locator('#workspaceUtilityMenuToggle').click();
        const expressionWidth=(await exercise.evaluate(()=>compactCheck.geometry())).right-(await exercise.evaluate(()=>compactCheck.geometry())).left;
        await exercise.locator('#workspaceUtilityMenuToggle').click();
        await exercise.locator('#workspaceToolbarSizeMenuToggle').click();
        await exercise.locator('[data-workspace-action="toolbarSizePreset"][data-zoom="0.5"]').click();
        view=await exercise.evaluate(()=>compactCheck.geometry());anchored(view);
        close(view.toolbar.width,120,'The toolbar can be reduced to 50%');
        close(view.right-view.left,expressionWidth,'Resizing the toolbar leaves the expression unchanged');
        // A rectangle starting within the expression still selects, even when
        // its endpoint leaves the expression.
        await frameElement.scrollIntoViewIfNeeded();frameRect=await frameElement.boundingBox();
        view=await exercise.evaluate(()=>compactCheck.geometry());before=await scrollY();
        await page.mouse.move(frameRect.x+view.left+1,frameRect.y+view.top+1);await page.mouse.down();
        await page.mouse.move(frameRect.x+view.right+2,frameRect.y+view.bottom-2,{steps:6});
        assert.equal(await exercise.locator('[data-drag-selection]').count(),1);
        await page.mouse.up();close(await scrollY(),before,'Expression selection never scrolls the page');
        const originalZoom=await exercise.evaluate(()=>compactCheck.geometry().zoom);
        const pencil=await exercise.locator('[data-contextual-manual-rewrite]').boundingBox();
        await page.mouse.move(pencil.x+pencil.width/2,pencil.y+pencil.height/2);
        before=await scrollY();await page.mouse.wheel(0,80);await page.waitForTimeout(50);
        close(await scrollY(),before+80,'The wheel over tools scrolls the reading page');
        assert.equal(await exercise.evaluate(()=>compactCheck.geometry().zoom),originalZoom);

        const mobile=await browser.newContext({viewport:{width:390,height:850},isMobile:true,hasTouch:true,deviceScaleFactor:1});
        const phone=await mobile.newPage();phone.on('pageerror',error=>errors.push(error.message));
        await phone.route('https://**',route=>route.abort());
        await phone.goto(base+'/What-is-exploded-algebra.html');
        const phoneFrame=phone.locator('.inline-exercise iframe').first();
        await phoneFrame.scrollIntoViewIfNeeded();
        await phone.waitForFunction(()=>document.querySelector('.inline-exercise iframe')?.contentWindow?.compactCheck?.state().next);
        const phoneExercise=phone.frames().find(frame=>frame.url().includes('intro-expand-and-combine.json'));
        const touchSession=await mobile.newCDPSession(phone);
        const touch=async(type,x,y)=>touchSession.send('Input.dispatchTouchEvent',{
            type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
        const phonePencil=await phoneExercise.locator('[data-contextual-manual-rewrite]').boundingBox();
        const x=phonePencil.x+phonePencil.width/2,y=phonePencil.y+phonePencil.height/2;
        before=await phone.evaluate(()=>scrollY);
        await touch('touchStart',x,y);
        for(let step=1;step<=5;step++){
            await touch('touchMove',x,y-step*15);
            await phone.waitForTimeout(16);
        }
        closeScroll(await phone.evaluate(()=>scrollY),before+75,'Touch dragging a tool scrolls the whole page without iframe feedback');
        await touch('touchEnd',x,y-75);
        before=await phone.evaluate(()=>scrollY);await phone.waitForTimeout(80);
        assert((await phone.evaluate(()=>scrollY))>before,'A touch flick continues scrolling after release');
        assert.equal(await phoneExercise.evaluate(()=>compactCheck.state().next.type),'select','A touch scroll never activates the pencil');
        // Menu sizes are independently capped in portrait and landscape views.
        await phoneExercise.locator('#workspaceUtilityMenuToggle').click();
        await phoneExercise.locator('#workspaceToolbarSizeMenuToggle').click();
        await phoneExercise.locator('[data-workspace-action="toolbarSizePreset"][data-zoom="2"]').click();
        let phoneView=await phoneExercise.evaluate(()=>compactCheck.geometry());anchored(phoneView);
        const phoneWidth=await phoneExercise.evaluate(()=>innerWidth);
        close(phoneView.toolbar.width,phoneWidth,'An oversized toolbar stops at the frame width');
        await phoneExercise.locator('#workspaceUtilityMenuToggle').click();
        await phoneExercise.locator('#workspaceToolbarSizeMenuToggle').click();
        assert(await phoneExercise.locator('[data-workspace-action="toolbarSizePreset"][data-zoom="2"]').isDisabled(),'Further toolbar zoom is disabled at the screen limit');
        assert((await phoneExercise.locator('#workspaceToolbarSizeStatus').textContent()).includes('screen limit'));
        await phone.keyboard.press('Escape');await phone.keyboard.press('Escape');
        await phone.setViewportSize({width:850,height:240});await phone.waitForTimeout(100);
        await phoneFrame.scrollIntoViewIfNeeded();
        await phoneExercise.locator('#workspaceUtilityMenuToggle').click();
        await phoneExercise.locator('#workspaceZoomMenuToggle').click();
        const largerExpression=phoneExercise.locator('[data-workspace-action="zoomPreset"][data-zoom="2"]');
        if(await largerExpression.isEnabled()) await largerExpression.click();
        else { await phone.keyboard.press('Escape'); await phone.keyboard.press('Escape'); }
        phoneView=await phoneExercise.evaluate(()=>compactCheck.geometry());anchored(phoneView);
        assert(phoneView.bottom-phoneView.top<=172.1,'A tall expression stops at the available screen height');
        assert(phoneView.toolbar.height<=216.1,'The toolbar is capped by screen height after rotation');
        await phoneExercise.locator('#workspaceUtilityMenuToggle').click();
        await phoneExercise.locator('#workspaceZoomMenuToggle').click();
        assert(await phoneExercise.locator('[data-workspace-action="zoomPreset"][data-zoom="2"]').isDisabled(),'Further expression zoom is disabled at the screen limit');
        await phone.keyboard.press('Escape');await phone.keyboard.press('Escape');
        const free=phone.locator('iframe[title="Try Free Play"]');await free.scrollIntoViewIfNeeded();
        const freeFrame=await (await free.elementHandle()).contentFrame();
        await freeFrame.waitForFunction(()=>window.compactCheck?.state().building);
        for(const [action,value]of [['digit','2'],['pendingOperation','sum'],['digit','3']])await freeFrame.locator(`[data-builder-action="${action}"][data-value="${value}"]`).tap();
        const entry=await freeFrame.locator('#expressionWorkspaceSvg').evaluate(svg=>{
            const box=svg.getAttribute('data-builder-entry-bounds').split(' ').map(Number),point=svg.createSVGPoint();
            point.x=(box[0]+box[2])/2;point.y=(box[1]+box[3])/2;
            const screen=point.matrixTransform(svg.getScreenCTM()),rect=svg.getBoundingClientRect();return {x:screen.x-rect.left,y:screen.y-rect.top};
        });
        await freeFrame.locator('#expressionWorkspaceSvg').tap({position:entry});
        assert.equal(await freeFrame.evaluate(()=>compactCheck.state().building),false,'Touching the entered expression finishes it');
        assert.equal(await freeFrame.evaluate(()=>compactCheck.state().text),'((2)+(3))');
        assert.deepEqual(errors,[]);
        console.log('Inline players, mouse/touch page scrolling, tool taps, independent resize menus and screen limits, drag selection, exact zoom and every frame of the first guided tour passed.');
    }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
