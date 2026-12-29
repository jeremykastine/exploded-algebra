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
            state: () => ({next:getCurrentDemoStep(),complete:isMinimalPlaybackComplete(),introduction:workspaceIntroduction,
                busy:!!workspaceRewriteFlight || !!uiState.simpleToolAnimation || !!uiState.distributionAnimation ||
                    !!uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null}),
            replay:replayGuidedActionForUndo,
            geometry: () => {
                const box=workspaceRewriteLists?.bounds ?? getExpressionBounds();
                const screen=(x,y)=>{const point=workspaceSvg.createSVGPoint();point.x=x;point.y=y;return point.matrixTransform(workspaceSvg.getScreenCTM());};
                const first=screen(box.left,box.top),last=screen(box.right,box.bottom);
                const toolbar=bottomControlsPanel.getBoundingClientRect();
                const pencil=mainActionPanel.querySelector('[data-contextual-manual-rewrite]')?.getBoundingClientRect();
                const card=workspaceRewriteLists?.cards[numericalRewriteIndex]?.hitArea.getBoundingClientRect();
                return {left:first.x,top:first.y,right:last.x,bottom:last.y,zoom:workspaceZoom,
                    pencil:pencil&&{left:pencil.left,width:pencil.width,bottom:pencil.bottom},
                    card:card&&{left:card.left,width:card.width,top:card.top},
                    toolbar:{left:toolbar.left,top:toolbar.top,width:toolbar.width,height:toolbar.height}};
            }
        };
        let expressionRoot = null;`);
const close=(a,b,message)=>assert(Math.abs(a-b)<1,`${message}: ${a} vs ${b}`);
const anchored=view=>{
    close(view.bottom,view.toolbar.top,'The lower expression edge meets the toolbar');
    close((view.left+view.right)/2,view.toolbar.left+view.toolbar.width/2,'The expression stays centered above the toolbar');
    if(view.card?.width && view.pencil?.width){
        close(view.card.top,view.pencil.bottom+20,'The given card stays below the pencil');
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
        await page.locator('[data-palette-handle="resize-left"]').press('ArrowRight');
        view=await page.evaluate(()=>compactCheck.geometry());anchored(view);
        assert.notEqual(view.toolbar.left,original.toolbar.left);
        close(view.right-view.left,original.right-original.left,'Toolbar handles do not resize the expression');
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceZoomMenuToggle').click();
        await page.locator('[data-workspace-action="zoomPreset"][data-zoom="0.75"]').click();
        view=await page.evaluate(()=>compactCheck.geometry());anchored(view);
        assert.equal(view.zoom,.75);
        close(view.right-view.left,(original.right-original.left)*.75,'Menu zoom sets the exact expression size');
        await page.goto(base+'/exploded-algebra.html?file=exercises/intro-expand-and-combine.json&mode=tour-mode-b&embed=1');
        await page.waitForFunction(()=>window.compactCheck?.state().next);
        const seam=(await page.evaluate(()=>compactCheck.geometry())).toolbar.top;
        for(let step=0;step<100 && !(await page.evaluate(()=>compactCheck.state())).complete;step++){
            assert.notEqual(await page.evaluate(()=>compactCheck.replay()),false);
            const samples=await page.evaluate(async()=>{
                const samples=[];
                do{samples.push(compactCheck.geometry());if(!compactCheck.state().busy)break;await new Promise(requestAnimationFrame);}while(samples.length<1200);
                return samples;
            });
            for(const sample of samples){anchored(sample);close(sample.toolbar.top,seam,'The seam stays fixed through every animation');assert.equal(sample.zoom,1);}
        }
        assert((await page.evaluate(()=>compactCheck.state())).complete,'The entire embedded tour reaches its destination');
        await page.goto(base+'/What-is-exploded-algebra.html');
        assert.equal(await page.locator('.inline-exercise iframe').count(),3);
        assert.equal(await page.locator('a[href*="exploded-algebra.html?file="]').count(),0,'Tour references are replaced inline');
        await page.locator('.inline-exercise iframe').first().scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>document.querySelector('.inline-exercise iframe')?.contentWindow?.compactCheck?.state().next);
        assert.equal(page.url(),base+'/What-is-exploded-algebra.html');
        assert.deepEqual(errors,[]);
        console.log('Inline players, drag selection, toolbar centering, exact zoom and every frame of the first guided tour passed.');
    }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
