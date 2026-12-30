// CHROMIUM_PATH=/path/to/chromium node tests/validate-toolbar-anchors-browser.js
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'exploded-algebra-tool.js'),'utf8');
const instrumented=source.replace('        let expressionRoot = null;',`
        window.anchorTest={
            busy:()=>!!(workspaceRewriteFlight||uiState.simpleToolAnimation||uiState.distributionAnimation||uiState.commuteAnimation?.frameId!=null||uiState.previewTimerId!==null||uiState.postviewTimerId!==null),
            state:()=>({text:expressionRoot&&expressionToFullyParenthesizedText(expressionRoot),nominal:ExplodedAlgebraCompact.workspace.requestedScale,
                expressionScale:ExplodedAlgebraCompact.workspace.scale,toolbarScale:ExplodedAlgebraCompact.workspace.toolbarScale,
                holding:!!ExplodedAlgebraCompact.workspace.anchorState.active,offset:ExplodedAlgebraCompact.workspace.anchorState.offset}),
            load(data){ExplodedAlgebraCompact.workspace.releaseAnchor();launchJsonExercise(data,'have-some-rewrites-mode');window.scrollTo(0,0);},
            select(){return selectWorkspaceTarget({node:expressionRoot,firstPart:0,lastPart:expressionRoot.args.length?expressionRoot.args.length-1:0});}
        };
        let expressionRoot = null;`);
const close=(a,b,msg,tolerance=1.1)=>assert(Math.abs(a-b)<=tolerance,`${msg}: ${a} vs ${b}`);
const fixture=(origin,destination,rewrites=[])=>({format:'exploded-algebra-recording',formatVersion:1,origin,destination,building:[],solution:[],rewrites});
const state=f=>f.evaluate(()=>anchorTest.state());
const settle=f=>f.waitForFunction(()=>!anchorTest.busy()&&!anchorTest.state().holding);
async function chooseSize(frame,value){
    await frame.locator('#workspaceSizeToggle').click();
    await frame.locator(`[data-workspace-action="sizePreset"][data-size="${value}"]`).click();
    await settle(frame);
}
async function sampleAction(page,frame,selector,barId){
    const control=frame.locator(selector);await control.scrollIntoViewIfNeeded();
    const box=await control.boundingBox();
    await frame.evaluate(({selector,barId})=>{
        const control=document.querySelector(selector),bar=document.getElementById(barId),rect=control.getBoundingClientRect(),br=bar.getBoundingClientRect();
        const fraction=barId==='workspaceToolbar'?0:(rect.top+rect.height/2-br.top)/br.height;
        const globalY=()=>{const r=bar.getBoundingClientRect();return r.top+r.height*fraction+(window.parent===window?0:window.frameElement.getBoundingClientRect().top);};
        const run=window.anchorSamples={running:true,target:globalY(),points:[],foreground:[],opaque:true,heightSynchronous:true};
        const tick=()=>{
            if(!run.running)return;
            run.points.push(globalY());
            if(window.parent!==window)run.heightSynchronous&&=Math.abs(window.frameElement.getBoundingClientRect().height-Math.max(120,parseFloat(document.body.style.height)))<1.1;
            const tools=document.getElementById('bottomControlsPanel').getBoundingClientRect();
            for(const side of document.querySelectorAll('.workspace-rewrite-flying')){
                if(side.getAttribute('visibility')==='hidden')continue;
                const face=side.querySelector('.workspace-rewrite-card-face'),r=face.getBoundingClientRect(),css=getComputedStyle(face);

                run.opaque&&=css.fill==='rgb(255, 255, 255)'&&css.fillOpacity==='1'&&css.strokeDasharray==='none';
                const left=Math.max(r.left,tools.left)+2,right=Math.min(r.right,tools.right)-2,top=Math.max(r.top,tools.top)+2,bottom=Math.min(r.bottom,tools.bottom)-2;
                if(right>left&&bottom>top){
                    const previous=face.style.pointerEvents;face.style.pointerEvents='all';
                    const front=document.elementFromPoint((left+right)/2,(top+bottom)/2);face.style.pointerEvents=previous;
                    if(side.contains(front))run.foreground.push(side.dataset.rewriteSide);

                }
            }
            requestAnimationFrame(tick);
        };tick();
    },{selector,barId});
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await settle(frame);
    const result=await frame.evaluate(()=>{anchorSamples.running=false;return anchorSamples;});
    for(const y of result.points)close(y,result.target,'The initiating toolbar stays fixed throughout the action');
    assert(result.points.length>=2,'Sample multiple painted frames');
    assert(result.heightSynchronous,'Embedded height is committed before paint');
    return result;
}
(async()=>{
    const server=http.createServer((req,res)=>{
        const url=new URL(req.url,'http://localhost');
        if(url.pathname==='/anchor-host.html'){
            res.setHeader('Content-Type','text/html');res.end(`<!doctype html><html><head><link rel="stylesheet" href="embedded-exercises.css"></head><body style="margin:0"><div style="height:300px">Introduction</div><div id="mount"></div><div style="height:700px">Following text</div><script src="embedded-exercises.js"></script><script>ExplodedAlgebraEmbeds.mount(document.getElementById('mount'),'exploded-algebra.html','Anchor example',{eager:true});</script></body></html>`);return;
        }
        const file=path.resolve(root,'.'+url.pathname);
        try{if(!file.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':'text/html');res.end(file.endsWith('/exploded-algebra-tool.js')?instrumented:fs.readFileSync(file));}catch{res.writeHead(404).end();}
    });
    await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
    try{
        browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const page=await browser.newPage({viewport:{width:900,height:800}}),errors=[];
        page.on('pageerror',e=>errors.push(e.message));await page.route('https://**',r=>r.abort());
        const base='http://127.0.0.1:'+server.address().port;
        await page.goto(base+'/exploded-algebra.html');await page.waitForFunction(()=>window.anchorTest);
        assert.deepEqual(await page.locator('#workspaceToolbar > button').evaluateAll(buttons=>buttons.map(b=>b.dataset.workspaceAction)),['toggleMenu','toggleSize','undoExpression']);
        await page.locator('[data-builder-action="digit"][data-value="2"]').click();await settle(page);
        const entry=await sampleAction(page,page,'[data-builder-action="pendingOperation"][data-value="sum"]','bottomControlsPanel');
        assert(await page.evaluate(()=>scrollY>0),'A short standalone page gains enough scroll room for growth');
        await page.locator('[data-builder-action="digit"][data-value="3"]').click();await settle(page);
        await page.locator('#workspaceSizeToggle').focus();await page.keyboard.press('Space');
        await page.locator('[data-workspace-action="sizePreset"][data-size="1.25"]').focus();await page.keyboard.press('Enter');await settle(page);
        assert.equal((await state(page)).nominal,1.25,'Keyboard chooses a nominal size without submitting entry');
        await page.locator('#workspaceSizeToggle').click();
        await sampleAction(page,page,'[data-workspace-action="sizePreset"][data-size="1.5"]','workspaceToolbar');
        const sizedHeader=await page.locator('#workspaceToolbar').boundingBox();
        close(sizedHeader.width/sizedHeader.height,240/44,'The top toolbar also scales uniformly');
        for(const [origin,destination] of [['(1+2+3+4)','(10)'],['(10)','(1+2+3+4)']]){
            await page.evaluate(data=>anchorTest.load(data),fixture(origin,destination,[[origin,destination]]));await settle(page);
            await page.evaluate(()=>anchorTest.select());
            const run=await sampleAction(page,page,'[data-contextual-manual-rewrite]','bottomControlsPanel');
            assert(run.opaque,'Moving cards have opaque white faces and solid outlines');
            assert(new Set(run.foreground).has('before')&&new Set(run.foreground).has('after'),'Both cards cross above the tools');
            assert.equal(await page.locator('#workspaceRewriteOverlay').getAttribute('hidden'),'','Overlay is hidden after completion');
            if(origin==='(1+2+3+4)')assert((await state(page)).offset>0,'Shrinking at the top of the page uses a workspace offset');
            assert.equal(await page.locator('.workspace-rewrite-flying').count(),0);
            await page.evaluate(()=>scrollTo(0,0));
            await sampleAction(page,page,'#workspaceToolbar [data-workspace-action="undoExpression"]','workspaceToolbar');
        }
        await page.locator('#workspaceMenuToggle').click();
        await page.locator('[data-workspace-action="resetRun"]').click();
        await page.locator('#exerciseModeSelect').selectOption('have-some-rewrites-mode');
        await sampleAction(page,page,'#exerciseModeForm [type="submit"]','workspaceToolbar');
        const long='('+Array(35).fill('(2)').join('*')+')';
        await page.evaluate(data=>anchorTest.load(data),fixture(long,long));await settle(page);await chooseSize(page,1.5);
        let s=await state(page);assert.equal(s.nominal,1.5);assert(s.expressionScale<1.5);assert.equal(s.toolbarScale,1.5,'Only the oversized expression shrinks');
        assert.equal(await page.locator('#workspaceSizeValue').textContent(),'150%');
        await page.setViewportSize({width:320,height:800});
        await page.evaluate(data=>anchorTest.load(data),fixture('(6)','(6)'));await settle(page);await chooseSize(page,2);
        s=await state(page);assert.equal(s.nominal,2);assert.equal(s.expressionScale,2,'A fitting expression keeps the chosen size');
        close(s.toolbarScale,320/240,'Only the oversized toolbar shrinks');
        const toolbar=await page.locator('#bottomControlsPanel').boundingBox();close(toolbar.width/toolbar.height,2,'Fit preserves the toolbar aspect ratio');
        await page.locator('#workspaceSizeToggle').click();
        assert.equal(await page.locator('#workspaceSizeOptions [data-size]').count(),7);
        assert.equal(await page.locator('#workspaceSizeOptions button:disabled').count(),0,'All nominal percentages remain selectable');
        await page.keyboard.press('Escape');
        const expanded='('+Array(20).fill('(2)').join('*')+')';
        await page.evaluate(data=>anchorTest.load(data),fixture('(1048576)',expanded,[['(1048576)',expanded]]));await settle(page);await chooseSize(page,2);
        const faces=await page.locator('.workspace-rewrite-card-face').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,native:Number(n.getAttribute('width')),dash:getComputedStyle(n).strokeDasharray})));
        close(faces[0].width/faces[0].native,2,'A fitting pre card retains nominal size');assert(faces[1].width/faces[1].native<2,'An oversized post card fits independently');
        assert(faces.every(face=>face.dash!=='none'),'Unavailable cards have dotted outlines');
        await page.evaluate(()=>anchorTest.select());
        assert((await page.locator('.workspace-rewrite-card-face').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).strokeDasharray))).every(d=>d==='none'),'Available cards have solid outlines');
        const pencil=await page.locator('[data-contextual-manual-rewrite]').boundingBox();
        for(const side of ['before','after']){const r=await page.locator(`.workspace-rewrite-card > [data-rewrite-side="${side}"]`).boundingBox();close(r.x+r.width,pencil.x+pencil.width,'Pencil and both cards share their right edge');assert(r.x>=-1,'Fitted cards stay on screen');}
        await page.setViewportSize({width:900,height:800});await page.goto(base+'/anchor-host.html');
        const frameElement=page.locator('#mount iframe');await frameElement.waitFor();const frame=await (await frameElement.elementHandle()).contentFrame();await frame.waitForFunction(()=>window.anchorTest);
        await frame.evaluate(data=>anchorTest.load(data),fixture('(10)','(1+2+3+4)',[['(10)','(1+2+3+4)']]));await settle(frame);await page.evaluate(()=>scrollTo(0,200));await frame.evaluate(()=>anchorTest.select());
        const initialScroll=await page.evaluate(()=>scrollY);
        await sampleAction(page,frame,'[data-contextual-manual-rewrite]','bottomControlsPanel');
        assert((await page.evaluate(()=>scrollY))>initialScroll,'Embedded growth scrolls the reading page');
        await sampleAction(page,frame,'#workspaceToolbar [data-workspace-action="undoExpression"]','workspaceToolbar');
        await frame.evaluate(()=>anchorTest.select());
        const button=await frame.locator('[data-contextual-manual-rewrite]').boundingBox();await page.mouse.click(button.x+button.width/2,button.y+button.height/2);
        await frame.waitForFunction(()=>anchorTest.state().holding);await page.mouse.wheel(0,30);
        await frame.waitForFunction(()=>!anchorTest.state().holding);await settle(frame);
        assert.deepEqual(errors,[]);
        console.log('Every-frame toolbar anchoring, standalone growth/shrink boundaries, synchronous embedded resizing, manual-scroll release, three top controls, nominal sizes, independent uniform fitting, right-aligned dotted/solid cards and opaque foreground flights passed.');
    }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
