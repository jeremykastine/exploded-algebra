// CHROMIUM_PATH=/path/to/chromium node tests/validate-workspace-layout-browser.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'exploded-algebra-tool.js'),'utf8');
const instrumented=source.replace('        let expressionRoot = null;',`
        window.integratedCheck={
            state:()=>({text:expressionRoot&&expressionToFullyParenthesizedText(expressionRoot),building:buildingStartingExpression,
                next:getCurrentDemoStep(),complete:isMinimalPlaybackComplete(),introduction:workspaceIntroduction,
                busy:!!workspaceRewriteFlight || !!uiState.simpleToolAnimation||!!uiState.distributionAnimation||
                    !!uiState.commuteAnimation&&uiState.commuteAnimation.frameId!==null}),
            replay:replayGuidedActionForUndo
        };
        let expressionRoot = null;`);
const close=(a,b,message)=>assert(Math.abs(a-b)<1,`${message}: ${a} vs ${b}`);
const state=frame=>frame.evaluate(()=>integratedCheck.state());
const frameFor=async locator=>(await locator.elementHandle()).contentFrame();
async function geometry(frame){return frame.evaluate(()=>{
    const svg=document.getElementById('expressionWorkspaceSvg');
    const box=svg.getAttribute('data-current-expression-bounds').split(' ').map(Number);
    const point=(x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;const s=p.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};};
    const first=point(box[0],box[1]),last=point(box[2],box[3]);
    const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
    return {first,last,toolbar:rect('bottomControlsPanel'),header:rect('workspaceToolbar'),
        rows:getComputedStyle(document.getElementById('bottomControlsPanel')).getPropertyValue('--palette-rows'),
        utilityOutside:!document.getElementById('bottomControlsPanel').contains(document.getElementById('workspaceToolbar'))};
});}
async function tapEntry(frame){
    const point=await frame.evaluate(()=>{
        const svg=document.getElementById('expressionWorkspaceSvg'),box=svg.getAttribute('data-builder-entry-bounds').split(' ').map(Number);
        const p=svg.createSVGPoint();p.x=(box[0]+box[2])/2;p.y=(box[1]+box[3])/2;
        const screen=p.matrixTransform(svg.getScreenCTM()),rect=svg.getBoundingClientRect();return {x:screen.x-rect.left,y:screen.y-rect.top};
    });
    await frame.locator('#expressionWorkspaceSvg').click({position:point});
}
async function checkLayout(frame,builder=false){
    const g=await geometry(frame);
    assert(g.utilityOutside,'The top controls live outside the tool grid');
    assert(g.header.bottom<g.first.y,'The utility row is above the expression');
    close(g.first.y,g.header.bottom+12,'A small buffer follows the utility row');
    close(g.last.y+16,g.toolbar.top,'The expression keeps its buffer above the tools');
    close((g.first.x+g.last.x)/2,g.toolbar.left+g.toolbar.width/2,'Expression and tools are centered together');
    close(g.header.left+g.header.width/2,g.toolbar.left+g.toolbar.width/2,'The top row is centered with the workspace');
    close(g.toolbar.width/g.toolbar.height,2,'Both tool modes have six columns and three rows');
    assert.equal(Number(g.rows),3);
    const controls=await frame.locator('#workspaceToolbar > button').evaluateAll(buttons=>buttons.map(button=>{
        const r=button.getBoundingClientRect();return {action:button.dataset.workspaceAction,left:r.left,width:r.width,top:r.top};
    }));
    assert.deepEqual(controls.map(c=>c.action),['toggleMenu','toggleSize','undoExpression']);
    for(let i=0;i<3;i++){
        close(controls[i].left,g.toolbar.left+i*g.toolbar.width/3,'Top controls line up with the six columns');
        close(controls[i].width,g.toolbar.width/3,'Each top control fills one column');
        close(controls[i].top,g.header.top,'Top controls share one row');
    }
    assert.equal(await frame.locator('#workspaceUtilityMenuToggle').count(),0);

    if(builder){
        const keys=await frame.locator('#builderKeypadPanel button:visible').evaluateAll(buttons=>buttons.map(button=>{
            const r=button.getBoundingClientRect();return {action:button.dataset.builderAction,value:button.dataset.value,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
        }));
        assert.equal(keys.filter(key=>key.action==='digit').length,10,'Every digit remains available');
        assert(!keys.some(key=>['submit','next'].includes(key.action)),'The on-screen Enter key is removed');
        for(const key of keys){
            assert(key.left>=g.toolbar.left-.1&&key.right<=g.toolbar.right+.1&&key.top>=g.toolbar.top-.1&&key.bottom<=g.toolbar.bottom+.1,`Builder key stays within three rows: ${JSON.stringify(key)}`);
            if(key.action==='digit' && key.value!=='0')close(key.width,key.height,'Digits 1–9 stay square');
            else close(key.height,key.width*1.5,'Every other key is one by one and a half units');
        }
        const zero=keys.find(key=>key.value==='0'),variable=keys.find(key=>['value','cycleVariable'].includes(key.action));
        close(zero.left,g.toolbar.left+g.toolbar.width/6,'Zero is in column two');
        close(variable.left,zero.left,'Variables share column two');
        assert(variable.top<zero.top,'Variables are above zero');
        assert.equal(await frame.locator('.builder-key-label:visible').count(),0,'Operations use symbols only');
        const typography=await frame.evaluate(()=>({
            digit:getComputedStyle(document.querySelector('[data-builder-action="digit"][data-value="7"]')).fontSize,
            negative:getComputedStyle(document.querySelector('.builder-negative-one-symbol')).fontSize,
            variables:[...document.querySelectorAll('#builderVariableButton > span')].map(span=>({text:span.textContent,top:span.getBoundingClientRect().top}))
        }));
        assert.equal(typography.negative,typography.digit,'Negative one matches digit size');
        assert.deepEqual(typography.variables.map(v=>v.text),['X','Y','Z']);
        assert(typography.variables[0].top<typography.variables[1].top&&typography.variables[1].top<typography.variables[2].top,'Variable letters are stacked');
        for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++)assert(
            Math.min(keys[a].right,keys[b].right)-Math.max(keys[a].left,keys[b].left)<1||
            Math.min(keys[a].bottom,keys[b].bottom)-Math.max(keys[a].top,keys[b].top)<1,'Builder keys never overlap');
    }
}
(async()=>{
    const server=http.createServer((req,res)=>{
        const url=new URL(req.url,'http://localhost');
        const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
        if(!file.startsWith(root+path.sep))return res.writeHead(404).end();
        try{res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
            res.end(file.endsWith('/exploded-algebra-tool.js')?instrumented:fs.readFileSync(file));}catch{res.writeHead(404).end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    let browser;
    try{
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
            args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const page=await browser.newPage({viewport:{width:1100,height:850},reducedMotion:'reduce'}),errors=[];
        page.on('pageerror',error=>errors.push(error.message));await page.route('https://**',route=>route.abort());
        const base=`http://127.0.0.1:${server.address().port}`;
        await page.goto(base+'/exploded-algebra.html');
        await page.waitForFunction(()=>window.integratedCheck?.state().building);
        assert(await page.locator('body').evaluate(body=>body.classList.contains('compact-workspace')),'A direct Free Play link uses the integrated workspace');
        for(const size of [{width:1100,height:850},{width:390,height:844},{width:844,height:390}]){
            await page.setViewportSize(size);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            await checkLayout(page,true);
        }
        await page.locator('#workspaceSizeToggle').focus();await page.keyboard.press('Space');
        assert((await state(page)).building,'Opening size choices keeps entry active');
        await page.locator('[data-workspace-action="sizePreset"][data-size="1"]').focus();await page.keyboard.press('Enter');
        assert((await state(page)).building,'Choosing a size keeps entry active');
        await checkLayout(page,true);
        await page.locator('[data-builder-action="digit"][data-value="9"]').click();
        await page.locator('#workspaceToolbar [data-workspace-action="undoExpression"]').click();
        assert((await state(page)).building,'Top Undo remains usable during expression entry');
        await tapEntry(page);
        assert((await state(page)).building,'Tapping an empty entry does not finish');
        for(const [action,value]of [['digit','2'],['pendingOperation','sum']])await page.locator(`[data-builder-action="${action}"][data-value="${value}"]`).click();
        await tapEntry(page);
        assert((await state(page)).building,'An unfinished operation stays in entry mode');
        await page.locator('[data-builder-action="digit"][data-value="3"]').click();
        await page.locator('#svgContainer').click({position:{x:8,y:70}});
        assert((await state(page)).building,'A tap outside the entered expression does not finish');
        const draft=await geometry(page),middle=(draft.first.x+draft.last.x)/2;
        await page.mouse.move(middle,draft.first.y+4);await page.mouse.down();
        await page.mouse.move(middle,draft.last.y-4,{steps:5});await page.mouse.up();
        assert((await state(page)).building,'A drag across the entry does not finish');
        await tapEntry(page);
        assert.equal((await state(page)).text,'((2)+(3))');await checkLayout(page);
        await page.locator('#workspaceMenuToggle').click();
        const downloadPromise=page.waitForEvent('download');
        await page.locator('[data-workspace-action="downloadJson"]').click();
        const download=await downloadPromise;
        assert(download.suggestedFilename().endsWith('.json'));
        assert.equal(page.context().pages().length,1,'Download JSON never opens another tab');
        await page.goto(base+'/exploded-algebra.html?file=exercises/intro-expand-and-combine.json&mode=guided-mode-b');
        await page.waitForFunction(()=>window.integratedCheck?.state().next);
        assert.equal((await state(page)).introduction,null,'Direct exercises have no separate panning introduction');
        assert.equal(await page.locator('[data-workspace-exploded]').count(),0);
        await checkLayout(page);
        await page.locator('[data-contextual-manual-rewrite]').scrollIntoViewIfNeeded();
        const pencil=await page.locator('[data-contextual-manual-rewrite]').boundingBox();
        const beforeScroll=await page.evaluate(()=>scrollY);
        await page.mouse.move(pencil.x+pencil.width/2,pencil.y+pencil.height/2);await page.mouse.down();
        await page.mouse.move(pencil.x+pencil.width/2,pencil.y+pencil.height/2-20,{steps:4});await page.mouse.up();
        assert(Math.abs((await page.evaluate(()=>scrollY))-beforeScroll-20)<=2,'Dragging a direct-link tool scrolls the webpage');
        for(let move=0;move<100&&!(await state(page)).complete;move++){
            assert.notEqual(await page.evaluate(()=>integratedCheck.replay()),false);
            await page.waitForFunction(()=>!integratedCheck.state().busy);
            await checkLayout(page);
        }
        assert((await state(page)).complete,'The complete direct-link tour still works');
        await page.setViewportSize({width:900,height:850});
        await page.goto(base+'/index.html');
        await page.locator('#openFreePlayButton').click();
        const player=page.locator('#homeWorkspaceMount iframe');
        let frame=await frameFor(player);
        await frame.waitForFunction(()=>window.integratedCheck?.state().building);
        await checkLayout(frame,true);
        for(const [action,value]of [['digit','7'],['pendingOperation','prod'],['digit','8']])await frame.locator(`[data-builder-action="${action}"][data-value="${value}"]`).click();
        await tapEntry(frame);
        assert.equal((await state(frame)).text,'((7)*(8))','Tapping also finishes an inline entry');
        assert.equal(page.url(),base+'/index.html','Home-page Free Play opens in place');
        await page.locator('#customLevelFileInput').setInputFiles(path.join(root,'exercises/intro-expand-and-combine.json'));
        await page.waitForFunction(()=>document.querySelector('#homeWorkspaceMount iframe')?.getAttribute('src')?.includes('source=custom'));
        frame=await frameFor(player);
        await frame.locator('#exerciseModeDialog[open]').waitFor();
        assert((await player.boundingBox()).height>=420,'The inline mode chooser has enough room');
        await frame.locator('#exerciseModeSelect').selectOption('guided-mode-b');
        await frame.locator('#exerciseModeForm [type="submit"]').click();
        await frame.waitForFunction(()=>window.integratedCheck?.state().next);
        await checkLayout(frame);
        assert.equal((await state(frame)).text,'(((2)*((x)+(3)))+((4)*(((5)*(x))+(1))))');
        assert.equal(page.url(),base+'/index.html');assert.equal(page.context().pages().length,1);
        const existing=await player.getAttribute('src');
        await page.locator('#customLevelFileInput').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
        await page.locator('#customLevelFileStatus:not([hidden])').waitFor();
        assert.equal(await player.getAttribute('src'),existing,'Invalid imports preserve the current workspace');
        await page.locator('#openSimplificationButton').click();
        await page.waitForFunction(()=>document.querySelector('#homeWorkspaceMount iframe')?.getAttribute('src')?.includes('file=exercises/intro-expand-and-combine.json'));
        frame=await frameFor(player);
        await frame.waitForFunction(()=>window.integratedCheck?.state().next);
        assert.equal((await state(frame)).text,'(((2)*((x)+(3)))+((4)*(((5)*(x))+(1))))');
        assert.equal(page.url(),base+'/index.html','The full simplification opens in place');
        await page.goto(base+'/index-archive.html');
        await page.locator('#openMatchingPracticeButton').click();
        await page.waitForFunction(()=>document.querySelector('#homeWorkspaceMount iframe')?.getAttribute('src')?.includes('Matching.html'));
        frame=await frameFor(player);
        await frame.frameLocator('iframe').locator('.rewrite-matching-card').first().waitFor();
        assert.equal(page.url(),base+'/index-archive.html');assert.equal(page.context().pages().length,1);
        assert.deepEqual(errors,[]);
        console.log('Default integrated links, three double-width top controls, all three-row builder keys, tap-to-finish validation and drag protection, tour replay, inline Free Play/JSON/full simplification, archived matching, and tab-free downloads passed.');
    }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
