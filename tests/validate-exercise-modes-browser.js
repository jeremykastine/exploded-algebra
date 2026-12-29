// Run with Playwright installed; CHROMIUM_PATH can select a system browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const instrumented = source.replace('        let expressionRoot = null;', `
        window.testSession = {
            state: () => ({ text: expressionRoot && expressionToFullyParenthesizedText(expressionRoot),
                stage: uiState.stage, mode: exerciseMode, policy: freeRewritePolicy, building: buildingStartingExpression,
                step: demoStepIndex, next: getCurrentDemoStep(), index: numericalRewriteIndex,
                complete: isMinimalPlaybackComplete(), message: uiState.message, guidedUndo: guidedUndoHistory.length }),
            select: (path, firstPart = 0, lastPart = firstPart) => selectWorkspaceTarget({ node: nodeAtPath(expressionRoot, path), firstPart, lastPart }),
            selected: () => selection.node ? {path: findPathToNode(expressionRoot,selection.node), firstPart:selection.firstPart,lastPart:selection.lastPart} : null,
            point: path => {
                const node=nodeAtPath(expressionRoot,path);
                const pt=workspaceSvg.createSVGPoint(); pt.x=(node.left()+node.right())/2; pt.y=(node.top()+node.bottom())/2;
                const client=pt.matrixTransform(workspaceSvg.getScreenCTM()); return {x:client.x,y:client.y};
            },
            original: () => loadedExerciseData, snapshot: makeSessionDownload, launch: launchJsonExercise, install: installRecordingText,
            skipIntroduction: finishWorkspaceIntroduction,
            transition: () => uiState.simpleToolAnimation && ({
                width: uiState.simpleToolAnimation.displayRoot.animationWidth,
                height: uiState.simpleToolAnimation.displayRoot.animationHeight
            }),
            performBuilderAction, activateTool, undo: undoExpressionStep, replay: replayGuidedActionForUndo,
            match: () => rewriteMatchingRun, clickMatch: chooseRewriteMatchingCard, cancel: cancelCurrentWorkspaceSelection,
            rewrite: index => playNextWorkspaceRewrite(cloneSelectedRangeNode(), index ?? null),
            getOrder: () => getCurrentLevel()?.playbackData?.r,
            commuteView: () => {
                const model=uiState.commuteAnimation, node=selection.node;
                if(!model && !node?.args) return null;
                return { width:model?.sprite.animationWidth ?? node.layout.width,
                    height:model?.sprite.animationHeight ?? node.layout.height,
                    progress:model?.progress, order:model && [...model.to.positions.keys()],
                    parts:(model?.items ?? node.args).map(item=>({x:item.left(),y:item.top(),width:item.layout.width,height:item.layout.height})) };
            },
            steps: () => getCurrentDemoSteps(),
            box: () => {
                const box = workspaceRewriteLists?.bounds ?? getWorkspaceContentBounds();
                const screen = (x,y) => {
                    const point=workspaceSvg.createSVGPoint(); point.x=x; point.y=y;
                    return point.matrixTransform(workspaceSvg.getScreenCTM());
                };
                const start = screen(box.left,box.top), end = screen(box.right,box.bottom);
                return {x:start.x,y:start.y,width:end.x-start.x,height:end.y-start.y};
            },
            busy: () => !!workspaceRewriteFlight || !!uiState.simpleToolAnimation || !!uiState.distributionAnimation || uiState.previewTimerId !== null || uiState.postviewTimerId !== null || (uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null),
            commute: recordCommutePermutationChoice, restart: resetCurrentRun
        };
        let expressionRoot = null;`);
(async () => {
    let fixture;
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pathname === '/fixture.json') { response.setHeader('Content-Type', 'application/json'); response.end(JSON.stringify(fixture)); return; }
        const filename = path.join(root, pathname === '/' ? 'exploded-algebra.html' : pathname);
        if (!filename.startsWith(root + path.sep)) { response.writeHead(404).end(); return; }
        try {
            response.setHeader('Content-Type', filename.endsWith('.js') ? 'application/javascript' : filename.endsWith('.css') ? 'text/css' : 'text/html');
            response.end(filename.endsWith('exploded-algebra-tool.js') ? instrumented : fs.readFileSync(filename));
        } catch { response.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}/exploded-algebra.html`;
    let browser;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
            args: ['--no-sandbox', '--no-zygote', '--single-process', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
        const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.context().route('https://**', route => route.abort());
        const state = () => page.evaluate(() => testSession.state());
        const build = (action, value = '') => page.evaluate(([a, v]) => testSession.performBuilderAction(a, v), [action, value]);
        const select = (p, f = 0, l = f) => page.evaluate(([p, f, l]) => testSession.select(p, f, l), [p, f, l]);
        // View timing is covered by validate-workspace-layout-browser.js.
        const launch = mode => page.evaluate(([data, mode]) => { testSession.launch(data, mode); testSession.skipIntroduction(); }, [fixture, mode]);
        const settle = () => page.waitForFunction(() => !testSession.busy());
        const follow = async () => {
            await page.evaluate(() => testSession.skipIntroduction());
            for (let i = 0; i < 300 && !(await state()).complete; i++) {
                const before = await state();
                assert(before.next, `Guided replay stalled: ${JSON.stringify(before)}`);
                assert.notEqual(before.next.type,'undo','Tours do not teach recorded Undo');
                assert(!(before.next.type==='builder' && ['undo','undoBackspace','cancel'].includes(before.next.action)),
                    'Tours omit corrected entries and canceled attempts');
                if (before.next.type === 'builder' && before.next.action === 'undo') {
                    assert(await page.locator('[data-workspace-action="undoExpression"]').evaluate(button => button.classList.contains('demo-target-button')),
                        'Recorded builder corrections highlight Undo');
                }
                if (before.next.rewrite) {
                    const order = await page.evaluate(() => testSession.getOrder());
                    assert.deepEqual(order[before.index], before.next.rewrite, 'Shortcut cards reflect the actual next rewrite, including after Undo');
                }
                assert(await page.evaluate(() => testSession.replay()) !== false, `Recorded action failed: ${JSON.stringify(before)}`);
                await settle();
                const after = await state();
                assert(before.step !== after.step || before.building !== after.building, 'Every recorded action advances');
            }
            assert((await state()).complete, 'The recorded solution completes');
        };
        const followTourUI = async () => {
            for (let i=0;i<100 && !(await state()).complete;i++) {
                await settle();
                const before=await state();
                assert(before.next, `No next tour step: ${JSON.stringify(before)}`);
                assert.notEqual(before.next.type,'undo');
                assert(!(before.next.type==='builder' && ['undo','undoBackspace','cancel'].includes(before.next.action)));
                if (before.next.type==='select') {
                    assert.equal(await page.locator('[data-guided-selection-outline]').count(),1,'The desired region stays visible');
                    assert.equal(await page.locator('[data-guided-selection-outline]').getAttribute('stroke'),'#198038');
                    await page.evaluate(()=>testSession.replay());
                } else if (before.next.type==='commuteChoice') {
                    const box=await page.locator('[data-guided-selection-outline]').boundingBox();
                    assert(box,'A commutation choice must be highlighted');
                    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
                } else {
                    const buttons=page.locator('button.demo-target-button:visible');
                    assert.equal(await buttons.count(),1,`No unique usable next action: ${JSON.stringify(before)}`);
                    assert.equal(await buttons.evaluate(button=>getComputedStyle(button).backgroundColor),'rgb(222, 247, 229)','The next action is green');
                    await buttons.click();
                }
                await settle();
                const after=await state();
                assert(after.step!==before.step,`Tour froze after its highlighted action: ${JSON.stringify(before)}`);
            }
            assert((await state()).complete,'The UI-driven tour reaches the destination');
        };
        await page.goto(base);
        await page.waitForFunction(() => window.testSession?.state().building);
        assert.equal((await state()).policy, "constant");
        // Real viewport layouts: phone portrait, phone landscape, tablets and desktops.
        // Resizing without a user preference reuses the starting box width.
        const toolbarRect = () => page.locator('#bottomControlsPanel').boundingBox();
        const box = () => page.evaluate(() => testSession.box());
        const nextFrame = () => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const closeTo = (actual, expected, message, tolerance=1) =>
            assert(Math.abs(actual-expected)<tolerance, `${message}: ${actual} vs ${expected}`);
        const initialBox = await box();
        for(const viewport of [{width:320,height:568},{width:360,height:800},{width:430,height:932},
            {width:844,height:390},{width:768,height:1024},{width:1024,height:768},
            {width:1100,height:800},{width:1920,height:1080},{width:260,height:180}]) {
            await page.setViewportSize(viewport);
            await nextFrame();
            const toolbar=await toolbarRect();
            const current=await box();
            closeTo(current.x,0,'Current box starts at the viewport left');
            closeTo(current.y,0,'Current box starts at the viewport top');
            closeTo(toolbar.y+toolbar.height,viewport.height,'Toolbar starts at the bottom');
            assert(toolbar.x>=-0.1 && toolbar.x+toolbar.width<=viewport.width+0.1 && toolbar.y>=0,
                `Toolbar is contained: ${JSON.stringify({viewport,toolbar})}`);
            const key=page.locator('[data-builder-action="digit"][data-value="2"]');
            const keyRect=await key.boundingBox();
            closeTo(keyRect.width,keyRect.height,'Builder control cells are square');
            if (viewport.width<=600 && viewport.height>viewport.width) {
                closeTo(toolbar.x,0,'Portrait-phone toolbar begins at left');
                closeTo(toolbar.width,viewport.width,'Portrait-phone toolbar spans the screen, including handles');
            } else if (viewport.width>=768) {
                closeTo(toolbar.x,initialBox.width,'Toolbar aligns to the initial box right edge');
                closeTo(parseFloat(await key.evaluate(button=>getComputedStyle(button).fontSize)),20,
                    'Builder numerals match the workspace 20px font at default zoom',0.15);
            }
        }
        // Side resizing remains user-controlled and persists across a reload.
        await page.setViewportSize({width:1100,height:800});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const initialToolbar=await page.locator('#bottomControlsPanel').boundingBox();
        assert.equal(await page.locator('[data-palette-handle="move"]').count(),0);
        const grip=await page.locator('[data-palette-handle="resize-left"]').boundingBox();
        await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
        await page.mouse.down(); await page.mouse.move(grip.x+grip.width/2+60,grip.y+grip.height/2-100,{steps:4}); await page.mouse.up();
        const movedToolbar=await page.locator('#bottomControlsPanel').boundingBox();
        assert(Math.abs(movedToolbar.x-initialToolbar.x-60)<1);
        closeTo(movedToolbar.y+movedToolbar.height,800,'Dragging keeps the toolbar docked at the bottom');
        closeTo((await box()).x,0,'Manually moving toolbar does not shift the expression');
        closeTo((await box()).y,0,'Manually moving toolbar does not shift the expression');
        await page.locator('[data-palette-handle="resize-right"]').focus(); await page.keyboard.press('ArrowRight');
        const resizedToolbar=await page.locator('#bottomControlsPanel').boundingBox();
        assert(resizedToolbar.width>movedToolbar.width);
        closeTo(resizedToolbar.y+resizedToolbar.height,800,'Resizing keeps the toolbar docked at the bottom');
        closeTo((await box()).x,0,'Resizing toolbar does not shift expression');
        await page.reload(); await page.waitForFunction(()=>window.testSession?.state().building);
        const savedToolbar=await page.locator('#bottomControlsPanel').boundingBox();
        assert(Math.abs(savedToolbar.x-resizedToolbar.x)<1 && Math.abs(savedToolbar.y-resizedToolbar.y)<1);
        assert(Math.abs(savedToolbar.width-resizedToolbar.width)<1);
        await page.evaluate(()=>localStorage.removeItem('explodedAlgebraFixedPaletteV3'));
        await page.reload(); await page.waitForFunction(()=>window.testSession?.state().building);
        // Real UI construction and clicks populate the audit log as well as the replayable trace.
        await page.locator('[data-builder-action="digit"][data-value="2"]').click();
        const renderedDigit=page.locator('#expressionWorkspaceSvg text').filter({hasText:/^2$/}).first();
        const workspaceFont=parseFloat(await renderedDigit.evaluate(text=>getComputedStyle(text).fontSize));
        const builderFont=parseFloat(await page.locator('[data-builder-action="digit"][data-value="2"]').evaluate(button=>getComputedStyle(button).fontSize));
        closeTo(builderFont,workspaceFont,'Builder and actual workspace numeral fonts match',0.15);
        await page.locator('[data-builder-action="pendingOperation"][data-value="sum"]').click();
        await page.locator('[data-builder-action="digit"][data-value="3"]').click();
        await page.getByRole('button', { name: 'Enter', exact: true }).click();
        await select([], 0, 1);
        await page.locator('[data-contextual-manual-rewrite]').click();
        await page.locator('[data-builder-action="digit"][data-value="5"]').click();
        await page.getByRole('button', { name: 'Enter', exact: true }).click();
        fixture = await page.evaluate(() => testSession.snapshot());
        assert.equal(fixture.origin, '((2)+(3))');
        assert.equal(fixture.destination, '(5)');
        assert.equal(fixture.building.length, 4);
        assert.equal(fixture.solution.length, 4);
        assert(fixture.interactions.some(e => e.type === 'click'));
        assert.deepEqual(fixture.rewrites, [['((2)+(3))', '(5)']]);
        // Download is JSON, not a URL, and does not navigate.
        await page.locator('#workspaceUtilityMenuToggle').click();
        const [download, playback] = await Promise.all([page.waitForEvent('download'), page.waitForEvent('popup'), page.getByRole('menuitem', { name: 'Download JSON', exact: true }).click()]);
        assert(download.suggestedFilename().endsWith('.json'));
        const stream = await download.createReadStream(); let downloaded = '';
        for await (const chunk of stream) downloaded += chunk;
        assert.equal(JSON.parse(downloaded).destination, '(5)');
        assert.equal(page.url(), base);
        playback.on('pageerror', error => errors.push(error.message));
        await playback.waitForFunction(() => window.testSession?.state().mode === 'figure-it-out-yourself-mode');
        assert.equal(new URL(playback.url()).searchParams.get('file'), download.suggestedFilename());
        assert(new URL(playback.url()).search.length < 220, 'The recording is transferred outside the URL');
        assert.deepEqual(await playback.evaluate(() => testSession.original()), JSON.parse(downloaded));
        assert.equal(await playback.evaluate(() => testSession.state().text), fixture.origin);
        assert.equal((await state()).mode, null, 'The author remains in Free Play');
        // The same Reset menu item creates a fresh Free Play expression without a mode prompt.
        await page.locator('#workspaceUtilityMenuToggle').click();
        assert.equal(await page.getByRole('menuitem',{name:'Reset',exact:true}).count(),1);
        assert.equal(await page.getByRole('menuitem',{name:'Free Play / New Expression',exact:true}).count(),0);
        assert.equal(await page.getByRole('menuitem',{name:'Change Playback Mode…',exact:true}).count(),0);
        await page.getByRole('menuitem',{name:'Reset',exact:true}).click();
        assert((await state()).building);
        assert.equal(await page.locator('#exerciseModeDialog').isVisible(),false);
        await build('digit','9'); await build('submit');
        const fresh = await page.evaluate(()=>testSession.snapshot());
        assert.equal(fresh.origin,'(9)'); assert.equal(fresh.destination,'(9)');
        assert.equal(fresh.solution.length,0,'Reset clears the previous solution recording');
        // Reset also clears an unfinished initial entry.
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem',{name:'Reset',exact:true}).click();
        await build('digit','7');
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem',{name:'Reset',exact:true}).click();
        await build('digit','8'); await build('submit');
        assert.equal((await state()).text,'(8)');

        // Switching uses the original recording, even after a different learner route.
        await playback.evaluate(() => {
            testSession.select([],0,1); testSession.activateTool('numericalRewrite');
            for (const [a,v] of [['digit','1'],['pendingOperation','sum'],['digit','4'],['submit','']]) testSession.performBuilderAction(a,v);
        });
        const openReset = async () => {
            const currentMode = await playback.evaluate(() => testSession.state().mode);
            await playback.locator('#workspaceUtilityMenuToggle').click();
            await playback.getByRole('menuitem', {name: 'Reset', exact:true}).click();
            assert(await playback.locator('#exerciseModeRestartNote').isVisible());
            assert.equal(await playback.locator('#exerciseModeSelect').inputValue(),currentMode,'Reset keeps the current mode selected');
        };
        const switchMode = async mode => {
            await openReset();
            await playback.locator('#exerciseModeSelect').selectOption(mode);
            await playback.getByRole('button', {name:'Start', exact:true}).click();
            await playback.evaluate(()=>testSession.skipIntroduction());
            assert.equal(await playback.evaluate(() => testSession.state().mode), mode);
            assert.equal(new URL(playback.url()).searchParams.get('mode'), mode);
            assert.equal(await playback.evaluate(() => testSession.state().text), fixture.origin);
            assert.equal(await playback.locator('#rewriteMatchingStage').isVisible(), false);
        };
        const learnerPosition = await playback.evaluate(() => testSession.state().text);
        await openReset();
        await playback.locator('#exerciseModeCancel').click();
        assert.equal(await playback.evaluate(() => testSession.state().text),learnerPosition,'Canceling Reset keeps the current work');
        await switchMode('figure-it-out-yourself-mode');
        assert.deepEqual(await playback.evaluate(() => testSession.original()),JSON.parse(downloaded),'Reset retains the original JSON');
        await switchMode('tour-mode-a');
        assert.equal(await playback.evaluate(() => testSession.state().next.type), 'select');
        await switchMode('have-some-rewrites-mode');
        assert.equal(await playback.locator('#rewriteMatchingStage').isVisible(),false,'Supplied rewrites start without matching');
        await switchMode('tour-mode-b');
        await switchMode('cheat-a-little-mode');
        await playback.reload();
        await playback.waitForFunction(() => window.testSession?.state().mode === 'cheat-a-little-mode');
        assert.deepEqual(await playback.evaluate(() => testSession.original()), JSON.parse(downloaded));
        // All five modes have the agreed fixed stages; no independent build/matching flags.
        for (const mode of ['cheat-a-little-mode', 'figure-it-out-yourself-mode', 'have-some-rewrites-mode', 'tour-mode-a', 'tour-mode-b']) {
            await launch(mode);
            assert.equal((await state()).building, false, 'Every playback mode supplies its origin');
            assert.equal(await page.locator('#rewriteMatchingStage').isVisible(), false, 'Every JSON mode skips matching');
            if (['cheat-a-little-mode', 'figure-it-out-yourself-mode', 'tour-mode-a'].includes(mode)) assert.deepEqual(await page.evaluate(() => testSession.getOrder()), []);
            if (mode === 'tour-mode-a') {
                assert.equal(await select([1]), true, 'Tours allow arbitrary selection attempts');
                assert(await page.evaluate(() => testSession.cancel()), 'A tour selection can be reset');
                assert.equal((await state()).step, 0);
                assert.equal(await select([], 0, 1), true);
                await page.evaluate(() => testSession.undo());
                assert.equal((await state()).step, 0, 'Guided Undo restores the previous recorded click');
            }
            if (mode.startsWith('tour-mode-')) await follow();
        }
        // Hosted JSON and mode parameters; ask also works after uploading a file.
        await page.goto(base + '?file=fixture.json&mode=tour-mode-a');
        await page.waitForFunction(() => window.testSession?.state().mode === 'tour-mode-a');
        assert.equal(await page.locator('#exerciseModeDialog').isVisible(), false);
        await follow();
        await page.goto(base + '?file=fixture.json&mode=ask');
        await page.locator('#exerciseModeDialog').waitFor({ state: 'visible' });
        assert.deepEqual(await page.locator('#exerciseModeSelect option').allTextContents(), [
            'Cheat-a-Little-Mode', 'Figure-It-Out-Yourself-Mode', 'Have-Some-Rewrites-Mode',
            'Tour-Mode-A', 'Tour-Mode-B'
        ]);
        assert.equal(await page.locator('#exerciseModeSelect option[value="tour-mode-c"]').count(),0);
        await page.locator('#exerciseModeSelect').selectOption('tour-mode-b');
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        await follow();
        await page.goto(new URL('index.html', base).href);
        // A blocked popup still opens the selected recording in this tab.
        await page.evaluate(() => { window.open = () => null; });
        const fileChooser = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Open JSON Exercise…', exact: true }).click();
        await (await fileChooser).setFiles({ name: 'recording.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) });
        await page.locator('#exerciseModeDialog').waitFor({ state: 'visible' });
        await page.locator('#exerciseModeSelect').selectOption('figure-it-out-yourself-mode');
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        assert.equal((await state()).mode, 'figure-it-out-yourself-mode');
        // An unscripted route is accepted in endpoint-only modes.
        await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit', '5'); await build('submit');
        assert((await state()).complete);
        // Every supplied rewrite can be chosen in any order; Undo restores card ordering.
        fixture = { ...fixture, origin: '((1+2)*(3+4))', destination: '(3*7)', rewrites: [['(1+2)', '(3)'], ['(3+4)', '(7)']] };
        await launch('have-some-rewrites-mode');
        // Holding the pencil swaps the single preview without applying anything.
        const pencil=()=>page.locator('[data-contextual-manual-rewrite]');
        const pre=()=>page.locator('.workspace-rewrite-card > [data-rewrite-side="before"]');
        const post=()=>page.locator('.workspace-rewrite-card > [data-rewrite-side="after"]');
        const previewBox=()=>page.locator('.workspace-rewrite-card-hit-area').boundingBox();
        const unchanged=await state(), beforePreview=await previewBox();
        assert.equal(await pre().count(),1);assert.equal(await post().count(),0);
        assert.equal(await pencil().isEnabled(),true,'Preview is available before selection');
        await pencil().hover();await page.mouse.down();
        assert.equal(await post().count(),1,'The post card appears on pointer-down without a delay');
        assert.equal(await pre().count(),0,'Post replaces pre while held');
        const duringPreview=await previewBox();
        closeTo(duringPreview.x+duringPreview.width/2,beforePreview.x+beforePreview.width/2,'Pre and post share the pencil center');
        closeTo(duringPreview.y+duringPreview.height,beforePreview.y+beforePreview.height,'Post appears in place of pre');
        await page.mouse.up();
        assert.equal(await pre().count(),1);assert.equal(await post().count(),0);
        assert.equal((await state()).index,unchanged.index);assert.equal((await state()).text,unchanged.text);
        // Touch cancellation also restores the pre card and never applies it.
        const touch=await page.context().newCDPSession(page), touchButton=await pencil().boundingBox();
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchButton.x+touchButton.width/2,y:touchButton.y+touchButton.height/2}]});
        assert.equal(await post().count(),1,'Touch press previews immediately');
        await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
        assert.equal(await pre().count(),1);assert.equal((await state()).index,0);
        await touch.detach();
        // Previewing a matching selection must suppress the release click.
        await select([0],0,1);
        await pencil().hover();await page.mouse.down();assert.equal(await post().count(),1);
        await page.waitForTimeout(400);
        await page.mouse.move(1050,100);await page.mouse.up();
        assert.equal((await state()).index,0);assert.equal((await state()).text,fixture.origin.replace(/1\+2/,'(1)+(2)').replace(/3\+4/,'(3)+(4)'));
        assert.equal(await pre().count(),1);
        for(const key of ['Space','Enter']) {
            await pencil().focus();await page.keyboard.down(key);assert.equal(await post().count(),1,'Key-down previews immediately');
            await page.waitForTimeout(400);
            await page.keyboard.up(key);
            assert.equal((await state()).index,0,'A held key previews without rewriting');
            assert.equal(await pre().count(),1);
        }
        await pencil().hover();await page.mouse.down();await post().waitFor({state:'attached'});
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.mouse.up();
        assert.equal(await pre().count(),1);assert.equal((await state()).index,0);
        await pencil().click();await settle();assert.equal((await state()).index,1,'A short tap still applies the matching rewrite');
        await page.evaluate(()=>testSession.undo());
        assert.equal((await state()).index,0);assert.equal(await pre().count(),1);
        console.log('Immediate mouse/touch/keyboard previews, release/cancellation, quick tap and Undo passed.');
        await launch('have-some-rewrites-mode');
        await select([1], 0, 1); assert(await page.evaluate(() => testSession.rewrite(1)));
        assert.equal((await state()).index, 1);
        assert.equal((await state()).text, '(((1)+(2))*(7))');
        await page.evaluate(() => testSession.undo());
        assert.deepEqual(await page.evaluate(() => testSession.getOrder()), fixture.rewrites);
        await select([1], 0, 1); assert(await page.evaluate(() => testSession.rewrite(1)));
        await select([0], 0, 1); assert(await page.evaluate(() => testSession.rewrite(1)));
        assert((await state()).complete);
        // Constant-only rejects a variable simplification; All accepts it.
        fixture = { ...fixture, origin: '(x+x)', destination: '(2*x)', rewrites: [], building: [], solution: [] };
        for (const mode of ['figure-it-out-yourself-mode', 'cheat-a-little-mode']) {
            await launch(mode); await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
            await build('digit', '2'); await build('pendingOperation', 'prod'); await build('value', 'x');
            assert.equal(await build('submit'), mode === 'cheat-a-little-mode');
            assert.equal((await state()).complete, mode === 'cheat-a-little-mode');
        }
        fixture = { ...fixture, origin: '(x+(-1*x))', destination: '(0)' };
        await launch('figure-it-out-yourself-mode'); await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit', '0'); assert(await build('submit'));
        assert((await state()).complete, 'Variable expressions equal to zero may be rewritten');
        // The JSON retains Undo and corrections; every tour teaches only the surviving route.
        await page.goto(base);
        await page.waitForFunction(() => window.testSession?.state().building);
        for (const [action, value] of [['digit','1'], ['pendingOperation','sum'], ['digit','2'], ['submit','']]) await build(action, value);
        await select([0]); await page.evaluate(() => testSession.cancel());
        await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit','4'); await build('undo'); await build('digit','3'); await build('submit');
        await page.evaluate(() => testSession.undo());
        await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit','2'); await build('pendingOperation','sum'); await build('digit','1'); await build('submit');
        fixture = await page.evaluate(() => testSession.snapshot());
        assert(fixture.solution.some(step => step.type === 'undo'));
        assert(fixture.solution.some(step => step.type === 'clear'));
        const sourceHistory=JSON.stringify(fixture);
        for (const mode of ['tour-mode-a', 'tour-mode-b']) {
            await launch(mode);
            assert.equal(JSON.stringify(await page.evaluate(()=>testSession.original())),sourceHistory,'The JSON audit history stays intact');
            const steps=await page.evaluate(()=>testSession.steps());
            assert(!steps.some(step=>step.type==='undo'||step.type==='builder'&&['undo','undoBackspace','cancel'].includes(step.action)));
            assert.equal(steps.filter(step=>step.type==='tool'&&step.tool==='numericalRewrite').length,1,'An undone rewrite is omitted entirely');
            if(mode==='tour-mode-a') {
                assert.deepEqual(steps.filter(step=>step.type==='builder'&&step.action==='digit').map(step=>step.value),['2','1']);
            } else {
                assert.deepEqual(await page.evaluate(()=>testSession.getOrder()),[[fixture.origin,'((2)+(1))']],'Undone pairs do not enter matching or shortcut cards');
            }
            await followTourUI();
        }
        // Repeated Undo crosses mathematical operations and intervening selections.
        fixture={format:'exploded-algebra-recording',formatVersion:1,origin:'(x)',destination:'(x)',building:[],solution:[],rewrites:[]};
        await launch('cheat-a-little-mode');
        for(let i=0;i<2;i++) {
            await select(i===0?[]:[0,0]); await page.locator('#mainActionPanel [data-resolved-tool="insertDoubleInverse"], #mainActionPanel [data-tool="insertDoubleInverse"]').click(); await settle();
        }
        for(let i=0;i<3;i++)assert(await page.evaluate(()=>testSession.undo()));
        await page.locator('#mainActionPanel [data-resolved-tool="insertIdentityAddZeroBottom"], #mainActionPanel [data-tool="insertIdentityAddZeroBottom"]').click(); await settle();
        fixture=await page.evaluate(()=>testSession.snapshot());
        assert.equal(fixture.solution.filter(step=>step.type==='undo').length,3);
        for(const mode of ['tour-mode-a','tour-mode-b']) {
            await launch(mode);
            assert.deepEqual((await page.evaluate(()=>testSession.steps())).filter(step=>step.type==='tool').map(step=>step.tool),['insertIdentityAddZeroBottom']);
            await followTourUI();
        }
        // A fully undone route is already complete, with no pointless selections or prompts.
        fixture={...fixture,origin:'(x)',destination:'(x)',building:[],solution:[],rewrites:[]};
        await launch('cheat-a-little-mode'); await select([]);
        await page.locator('#mainActionPanel [data-resolved-tool="insertDoubleInverse"], #mainActionPanel [data-tool="insertDoubleInverse"]').click(); await settle();
        assert(await page.evaluate(()=>testSession.undo()));
        fixture=await page.evaluate(()=>testSession.snapshot());
        for(const mode of ['tour-mode-a','tour-mode-b']) {
            await launch(mode); assert.deepEqual(await page.evaluate(()=>testSession.steps()),[]);
            assert((await state()).complete); assert.equal(await page.locator('button.demo-target-button:visible').count(),0);
        }
        // Undoing Enter and rebuilding the origin retains the entire construction prefix.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        await build('digit','6'); await build('submit');
        await page.evaluate(() => testSession.undo());
        await build('undo'); await build('digit','7'); await build('submit');
        fixture = await page.evaluate(() => testSession.snapshot());
        assert(fixture.building.some(step => step.type === 'undo'));
        await launch('tour-mode-a'); assert.equal((await state()).building, false); await follow();
        // Three-item commutation preserves original permutation clicks.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        for (const [action, value] of [['digit','1'], ['pendingOperation','sum'], ['digit','2'], ['pendingOperation','sum'], ['digit','3'], ['submit','']]) await build(action, value);
        await select([0]); await select([2]);
        await page.evaluate(() => testSession.activateTool('commuteTerms'));
        await settle();
        for (const i of [2,0]) { await page.evaluate(i => testSession.commute(i), i); await settle(); }
        fixture = await page.evaluate(() => testSession.snapshot());
        assert.equal(fixture.solution.filter(step => step.type === 'commuteChoice').length, 2,'The final term is placed automatically');
        await launch('tour-mode-a'); await follow();
        const fullChoiceRecording=structuredClone(fixture);
        fullChoiceRecording.solution.push({type:'commuteChoice',relativeIndex:1,expression:'(2)'});
        await page.evaluate(data=>{testSession.launch(data,'tour-mode-b');testSession.skipIntroduction();},fullChoiceRecording);
        await followTourUI();
        assert((await state()).complete,'A recorded final choice is skipped when the last term is placed automatically');
        // Property tools remain available when only given pencil rewrites are allowed.
        fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(x*0)', destination: '(0)',
            building: [], solution: [{ type: 'select', expression: '((x)*(0))', path: [], firstPart: 0, lastPart: 1,
                clicks: [{ path: [], firstPart: 0, lastPart: 1 }] }, { type: 'tool', tool: 'zeroProduct' }], rewrites: [] };
        for (const mode of ['have-some-rewrites-mode', 'tour-mode-b']) {
            await launch(mode);
            if (mode === 'have-some-rewrites-mode') {
                await select([],0,1); await page.evaluate(() => testSession.activateTool('zeroProduct')); await settle();
                assert((await state()).complete);
            } else await follow();
        }
        // A real shortcut card has shaded faces, no green perimeter, and remains clickable.
        fixture={format:'exploded-algebra-recording',formatVersion:1,origin:'(12*34*5*6*7)',destination:'(85680)',
            building:[],rewrites:[['(12*34*5*6*7)','(85680)']],solution:[
                {type:'select',expression:'(12*34*5*6*7)',path:[],firstPart:0,lastPart:4,clicks:[{path:[],firstPart:0,lastPart:4}]},
                {type:'tool',tool:'numericalRewrite'},
                {type:'builder',action:'digit',value:'85680',flowVersion:5},
                {type:'builder',action:'submit',flowVersion:5,numericalRewrite:{from:'(12*34*5*6*7)',to:'(85680)'}}
            ]};
        for (const mode of ['tour-mode-b']) {
            await launch(mode);
            await nextFrame();
            const beforeBox=await box(), beforeToolbar=await toolbarRect();
            closeTo(beforeBox.x,0,'Playback box starts at viewport left');
            closeTo(beforeBox.y,0,'Playback box starts at viewport top');
            closeTo(beforeToolbar.x,beforeBox.width,'Playback toolbar is aligned with initial box');
            assert.equal(await page.locator('.workspace-rewrite-card.demo-target-button').count(),0);
            await select([],0,4);
            const card=page.locator('.workspace-rewrite-card.demo-target-button');
            assert.equal(await card.count(),1,'Tour identifies the next rewrite card');
            const styles=await card.evaluate(group=>({
                outline:getComputedStyle(group).outlineStyle,
                shadow:getComputedStyle(group).boxShadow,
                faces:[...group.querySelectorAll('.workspace-rewrite-card-face')].map(face=>({
                    fill:getComputedStyle(face).fill, stroke:getComputedStyle(face).stroke
                }))
            }));
            assert.equal(styles.outline,'none');
            assert.equal(styles.shadow,'none');
            assert.equal(styles.faces.length,1);
            for(const face of styles.faces) {
                assert.equal(face.fill,'rgb(222, 247, 229)','The visible pre card is light green');
                assert.notEqual(face.stroke,'rgb(25, 128, 56)','Tour does not outline the card in green');
            }
            await card.locator('.workspace-rewrite-card-hit-area').click();
            await settle();
            assert((await state()).complete,'The shaded card can be clicked to complete a rewrite');
            const afterBox=await box();
            assert(afterBox.width<beforeBox.width-10,'The rewrite changes the current box width');
            assert.equal(await page.locator('.workspace-rewrite-card.demo-target-button').count(),0);
            // Re-layout on viewport resize must still use the initial width, not the new expression.
            await page.setViewportSize({width:1200,height:850}); await nextFrame();
            const afterToolbar=await toolbarRect();
            closeTo(afterToolbar.x,beforeToolbar.x,'Toolbar stays anchored to the initial expression after a rewrite');
            closeTo(afterToolbar.width,beforeToolbar.width,'Toolbar width does not follow expression changes');
            await page.setViewportSize({width:1100,height:800}); await nextFrame();
        }
        // Mobile tours and the zoom submenu retain reachable targets and compact bounds.
        fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(1+2)', destination: '(3)',
            rewrites: [['(1+2)', '(3)']], building: [], solution: [
                { type: 'select', expression: '(1+2)', path: [], firstPart: 0, lastPart: 1, clicks: [{path: [], firstPart: 0, lastPart: 1}] },
                { type: 'tool', tool: 'numericalRewrite' },
                { type: 'builder', action: 'digit', value: '3', flowVersion: 5 },
                { type: 'builder', action: 'submit', flowVersion: 5, numericalRewrite: {from: '(1+2)', to: '(3)'} }
            ] };
        await page.setViewportSize({width: 360, height: 800});
        await launch('tour-mode-b'); await follow();
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceZoomMenuToggle').click();
        const menu = await page.locator('#workspaceUtilityMenuItems').boundingBox();
        assert(menu.x >= 0 && menu.x + menu.width <= 360 && menu.width <= 114);
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
        await page.setViewportSize({width: 1100, height: 800});
        // Each selection activity targets the final region, with free attempts and resets.
        const selectStep=(expression,path,firstPart=0,lastPart=firstPart,clicks=[{path,firstPart,lastPart}])=>({type:'select',expression,path,firstPart,lastPart,clicks});
        fixture={format:'exploded-algebra-recording',formatVersion:1,origin:'(((2+3+4)*x)+9)',destination:'((9*x)+9)',
            building:[],rewrites:[['(2+3+4)','(9)']],solution:[
                selectStep('(2)',[0,0,0]),
                selectStep('(2+3+4)',[0,0],0,2,[{path:[0,0,2],firstPart:0,lastPart:0}]),
                {type:'tool',tool:'numericalRewrite'},
                {type:'builder',action:'digit',value:'9',flowVersion:5},
                {type:'builder',action:'submit',flowVersion:5,numericalRewrite:{from:'(2+3+4)',to:'(9)'}}
            ]};
        for(const mode of ['tour-mode-a','tour-mode-b']) {
            await launch(mode);
            assert.equal((await state()).next.expression,'(2+3+4)','The final selection, not the recorded first tap, is requested');
            assert(await select([1]),'A different occurrence with the same value may be tried');
            assert.equal((await state()).step,0,'The wrong occurrence does not advance');
            const point=await page.evaluate(()=>testSession.point([1]));
            await page.mouse.click(point.x,point.y);
            assert.equal(await page.evaluate(()=>testSession.selected()),null,'Tapping the selection resets it');
            assert.equal((await state()).step,0);
            assert(await page.evaluate(()=>testSession.undo()),'Undo can restore a reset selection');
            assert.deepEqual(await page.evaluate(()=>testSession.selected()),{path:[1],firstPart:0,lastPart:0});
            assert(await page.evaluate(()=>testSession.cancel()));
            assert(await select([0,1]),'A selection outside the required region is allowed');
            assert(await select([0,0,0]));
            assert.equal((await state()).step,0,'An oversized selection does not advance');
            assert(await page.evaluate(()=>testSession.cancel()));
            assert(await select([0],0,0),'An alternate representation of the highlighted sum is accepted');
            assert.equal((await state()).next.type,'tool');
            assert.deepEqual(await page.evaluate(()=>testSession.selected()),{path:[0,0],firstPart:0,lastPart:2},'The next tool receives the expected scope');
            await followTourUI();
        }
        // Multi-part commute keeps its footprint and surrounding parts fixed.
        for(const [operator,tool,first,last] of [['+','commuteTerms',1,3],['*','commuteFactors',1,3],
            ['+','commuteTerms',0,3],['*','commuteFactors',0,3]]) {
            const values=[8,2,34,5,9], origin='('+values.map(value=>'('+value+')').join(operator)+')';
            fixture={format:'exploded-algebra-recording',formatVersion:1,origin,destination:origin,building:[],solution:[],rewrites:[]};
            await launch('cheat-a-little-mode');await select([],first,last);
            const before=await page.evaluate(()=>testSession.commuteView());
            await page.evaluate(tool=>testSession.activateTool(tool),tool);await settle();
            const ready=await page.evaluate(()=>testSession.commuteView());
            assert.deepEqual(ready.parts,before.parts,'Entering commute does not move pieces or insert space');
            assert.equal(ready.width,before.width);assert.equal(ready.height,before.height);
            assert.equal(await page.locator('.workspace-commute-slot').count(),0);
            const highlights=()=>page.locator('[data-commute-highlight]');
            const colors=await highlights().evaluateAll(elements=>elements.map(element=>element.getAttribute('fill')));
            assert.equal(colors.length,last-first+1);assert.equal(new Set(colors).size,colors.length,'Every selectable piece has a distinct color');
            const outside=ready.parts.map((part,index)=>({part,index})).filter(({index})=>index<first||index>last);
            const choices=first===1?[3,1]:[3,1,0];
            for(let step=0;step<choices.length;step++) {
                const chosen=choices[step], isLast=step===choices.length-1;
                if(step===0) await page.emulateMedia({reducedMotion:'no-preference'});
                const target=await page.locator('[data-commute-part="'+chosen+'"]').boundingBox();
                await page.mouse.click(target.x+target.width/2,target.y+target.height/2);
                assert.equal(await page.locator('[data-commute-highlight="'+chosen+'"]').count(),0,'The chosen piece loses its color immediately');
                if(step===0) {
                    await page.waitForFunction(()=>{const view=testSession.commuteView();return view?.progress>0&&view.progress<1;});
                    const moving=await page.evaluate(()=>testSession.commuteView()), axis=operator==='+'?'y':'x';
                    assert(moving.parts[chosen][axis]<ready.parts[chosen][axis] && moving.parts[chosen][axis]>ready.parts[first][axis],
                        'The selected piece slides toward the front');
                    assert.equal(moving.width,ready.width);assert.equal(moving.height,ready.height);
                }
                await settle();
                if(!isLast) {
                    const after=await page.evaluate(()=>testSession.commuteView()), axis=operator==='+'?'y':'x';
                    assert.equal(await highlights().count(),last-first-step,'Only unchosen pieces retain their colors');
                    assert.equal(after.parts[choices[0]][axis],ready.parts[first][axis],'The first choice reaches the leading selected position');
                    for(const {part,index} of outside) assert.deepEqual(after.parts[index],part,'Parts outside the selection stay fixed');
                }
                await page.emulateMedia({reducedMotion:'reduce'});
            }
            assert.equal((await state()).stage,'idle','The final remaining piece is placed automatically');
            assert.equal(await highlights().count(),0);
            const selected=values.slice(first,last+1), ordered=[...choices.map(index=>values[index]),...selected.filter((value,index)=>!choices.includes(first+index))];
            const expected=[...values.slice(0,first),...ordered,...values.slice(last+1)];
            assert.equal((await state()).text,'('+expected.map(value=>'('+value+')').join(operator)+')');
            const recording=await page.evaluate(()=>testSession.snapshot());
            assert.equal(recording.solution.filter(step=>step.type==='commuteChoice').length,last-first,'The automatic final piece adds no user choice');
            await page.evaluate(()=>testSession.undo());assert.equal((await state()).text,origin,'Undo restores the original expression');
        }
        console.log('Colored multi-part commute, no spacer, smooth movement, selected-range scope, automatic last piece and Undo passed.');
        // Record real tool interactions, then drive their highlighted controls in every tour.
        const operations=[
            ['(x+y)','commuteTerms'],
            ['((x*y)+z)','commuteFactors',[0]],
            ['(2*(x+y))','distributeLeftToRight'],
            ['((x+y)*2)','distributeRightToLeft'],
            ['((2*x)+(2*y))','factorLeft'],
            ['((x*2)+(y*2))','factorRight'],
            ['(1/(x*y))','distributeInverseOverProduct'],
            ['((1/x)*(1/y))','factorProductOfInverses'],
            ['(1/(1/x))','eliminateDoubleInverse'],
            ['(x)','insertDoubleInverse'],
            ['(x+0)','eliminateIdentities'],
            ['(x)','insertIdentityAddZeroBottom'],
            ['(x*1)','eliminateIdentities'],
            ['(x)','insertIdentityMultiplyByOneRight'],
            ['(1+2+3)','commuteTerms',[],[2,0,1]]
        ];
        for(const [origin,tool,path=[],order] of operations) {
            fixture={format:'exploded-algebra-recording',formatVersion:1,origin,destination:origin,building:[],solution:[],rewrites:[]};
            await launch('cheat-a-little-mode');
            // These expressions select a two- or three-argument operation, or one value/inverse.
            const last=tool==='insertDoubleInverse'||origin==='(x)'||origin.startsWith('(1/')?0:order?2:1;
            await select(path,0,last);
            const originalTool=page.locator(`#mainActionPanel button[data-resolved-tool="${tool}"], #mainActionPanel button[data-tool="${tool}"]`);
            assert.equal(await originalTool.count(),1,`The original ${tool} control is available`);
            await originalTool.click(); await settle();
            if(order)for(const index of order){await page.evaluate(i=>testSession.commute(i),index);await settle();}
            fixture=await page.evaluate(()=>testSession.snapshot());
            assert.notEqual(fixture.origin,fixture.destination,`${tool} produced a complete transformation`);
            if(['commuteTerms','commuteFactors'].includes(tool)&&last===1) {
                assert.equal(fixture.solution.filter(step=>step.type==='commuteChoice').length,0,'Binary commute keeps its automatic swap');
            }
            for(const mode of ['tour-mode-a','tour-mode-b']) {
                await launch(mode);
                if(tool==='commuteFactors') {
                    assert(await select([],0,0),'A parent slice can select the product');
                    assert.deepEqual(await page.evaluate(()=>testSession.selected()),{path:[0],firstPart:0,lastPart:1});
                }
                await followTourUI();
            }
        }
        // Manual entries with products, variables, inverses, and cancellation must keep showing a usable prompt.
        const entries=[
            ['(6)',[['digit','2'],['pendingOperation','prod'],['digit','3'],['submit','']]],
            ['(6)',[['digit','2'],['pendingOperation','sum'],['digit','4'],['submit','']]],
            ['(1)',[['value','x'],['pendingOperation','prod'],['enterInverse',''],['value','x'],['submit','']]],
            ['(0)',[['value','x'],['pendingOperation','sum'],['negativeOne',''],['pendingOperation','prod'],['value','x'],['submit','']]],
            ['(1/2)',[['digit','2'],['pendingOperation','prod'],['enterInverse',''],['digit','4'],['submit','']]],
            ['(-1)',[['enterInverse',''],['negativeOne',''],['submit','']]]
        ];
        for(const [origin,actions] of entries) {
            fixture={format:'exploded-algebra-recording',formatVersion:1,origin,destination:origin,building:[],solution:[],rewrites:[]};
            await launch('cheat-a-little-mode'); await select([]);
            await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
            for(const [a,v] of actions)assert(await build(a,v),`Authoring ${origin}: ${a} ${v}`);
            fixture=await page.evaluate(()=>testSession.snapshot());
            for(const mode of ['tour-mode-a','tour-mode-b']) {
                await launch(mode);
                await followTourUI();
            }
        }
        fixture={format:'exploded-algebra-recording',formatVersion:1,origin:'(6)',destination:'(6)',building:[],solution:[],rewrites:[]};
        await launch('cheat-a-little-mode'); await select([]);
        await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
        await build('digit','3'); await build('undo'); await build('undo');
        await select([]); await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
        for(const [a,v] of [['digit','2'],['pendingOperation','prod'],['digit','3'],['submit','']])assert(await build(a,v));
        fixture=await page.evaluate(()=>testSession.snapshot());
        for(const mode of ['tour-mode-a','tour-mode-b']) {
            await launch(mode); await followTourUI();
        }
        // Escape cannot abandon a guided builder while the tour is still waiting for input.
        await launch('tour-mode-a'); await select([]);
        await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
        assert.equal((await state()).stage,'builder');
        const beforeEscape=await state();
        await page.keyboard.press('Escape');
        assert.equal((await state()).stage,'builder','Unrecorded Escape keeps the expected input usable');
        assert.equal((await state()).step,beforeEscape.step);
        await followTourUI();
        // An author's Escape is recorded and receives a usable cancellation prompt in every tour.
        fixture={format:'exploded-algebra-recording',formatVersion:1,origin:'(6)',destination:'(6)',building:[],solution:[],rewrites:[]};
        await launch('cheat-a-little-mode'); await select([]);
        await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
        await build('digit','3'); await page.keyboard.press('Escape');
        await select([]); await page.locator('#mainActionPanel [data-contextual-manual-rewrite]').click();
        for(const [a,v] of [['digit','2'],['pendingOperation','prod'],['digit','3'],['submit','']])assert(await build(a,v));
        fixture=await page.evaluate(()=>testSession.snapshot());
        assert(fixture.solution.some(step=>step.type==='builder' && step.action==='cancel'),'Escape belongs to the replayable trace');
        for(const mode of ['tour-mode-a','tour-mode-b']) {
            await launch(mode); await followTourUI();
        }
        // Free Play can switch pencil policy; it remains separate from the JSON modes.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem', { name: 'Allow All Equivalent Rewrites', exact: true }).click();
        assert.equal((await state()).policy, "all");
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem', { name: 'Allow Constant Rewrites Only', exact: true }).click();
        assert.equal((await state()).policy, "constant");
        // Given cards disappear at their targets, leaving a blank and then the replacement.
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const workspace = page.locator('#expressionWorkspaceSvg');
        for (const mode of ['have-some-rewrites-mode', 'tour-mode-b']) {
            for (const [origin, destination, lastPart] of [['(1+2)', '(3)', 1], ['(6)', '(2*3)', 0], ['(6)', '(1+5)', 0]]) {
                fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin, destination,
                    rewrites: [[origin, destination]], building: [], solution: [
                        selectStep(origin, [], 0, lastPart), {type:'tool', tool:'numericalRewrite'},
                        {type:'builder', action:'submit', flowVersion:5, numericalRewrite:{from:origin, to:destination}}
                    ] };
                await launch(mode);
                await select([], 0, lastPart);
                await page.evaluate(() => {
                    window.rewriteObserver?.disconnect();
                    window.rewritePhases = [];
                    window.rewriteObserver = new MutationObserver(() => {
                        rewritePhases.push(document.getElementById('expressionWorkspaceSvg').dataset.rewritePhase ?? null);
                    });
                    rewriteObserver.observe(document.getElementById('expressionWorkspaceSvg'),
                        {attributes:true, attributeFilter:['data-rewrite-phase']});
                });
                await page.locator('.workspace-rewrite-card-hit-area').click();
                assert.equal(await workspace.getAttribute('data-rewrite-phase'), 'approach-before');
                assert.equal((await state()).complete, false);
                await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.rewritePhase === 'resize-blank');
                assert.equal(await page.locator('.workspace-rewrite-slot').count(), 1, 'The pre card leaves an empty slot');
                assert.equal(await page.locator('.workspace-rewrite-flying[data-rewrite-side="before"]').getAttribute('visibility'), 'hidden');
                assert.equal(await page.locator('.workspace-rewrite-flying[data-rewrite-side="after"]').getAttribute('visibility'), 'hidden');
                await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.rewritePhase === 'approach-after');
                assert.equal(await page.locator('.workspace-rewrite-flying[data-rewrite-side="after"]').getAttribute('visibility'), null);
                assert.equal((await state()).complete, false, 'The expression changes when the post card arrives');
                await settle();
                assert((await state()).complete);
                assert.equal(await page.locator('.workspace-rewrite-flying, .workspace-rewrite-slot').count(), 0, 'The cards and blank disappear, leaving the expression');
                assert.deepEqual(await page.evaluate(() => rewritePhases), ['approach-before', 'resize-blank', 'approach-after', null],
                    'Cards have no departure flight');
            }
        }
        // Combining and separating inverses animate in both tours, including after Undo.
        const combined = '((1)/((2)*(3)))', separated = '(((1)/(2))*((1)/(3)))';
        for (const mode of ['tour-mode-a', 'tour-mode-b']) {
            for (const [origin, destination, tool, lastPart] of [
                [combined, separated, 'distributeInverseOverProduct', 0],
                [separated, combined, 'factorProductOfInverses', 1]
            ]) {
                fixture = {format:'exploded-algebra-recording', formatVersion:1, origin, destination, building:[], rewrites:[],
                    solution:[selectStep(origin, [], 0, lastPart), {type:'tool', tool}]};
                await launch(mode);
                await select([], 0, lastPart);
                const original = (await state()).text;
                await page.locator('[data-contextual-rule-pair="inverse"].demo-target-button').click();
                assert(await workspace.evaluate(svg => svg.hasAttribute('data-tool-transition')), `${mode}: ${tool} starts its animation`);
                const start = await page.evaluate(() => testSession.transition());
                await page.waitForFunction(start => {
                    const now = testSession.transition();
                    return now && (now.width !== start.width || now.height !== start.height);
                }, start);
                await settle();
                assert((await state()).complete);
                assert.equal(await workspace.evaluate(svg => svg.hasAttribute('data-tool-transition')), false);
                await page.evaluate(() => testSession.undo());
                assert.equal((await state()).text, original, 'Undo restores the original inverses');
                assert.equal(await page.evaluate(() => testSession.transition()), null, 'Undo reconstructs without animation');
                await page.locator('[data-contextual-rule-pair="inverse"].demo-target-button').click();
                assert(await workspace.evaluate(svg => svg.hasAttribute('data-tool-transition')), 'The restored step animates again');
                await settle();
                assert((await state()).complete);
                await page.emulateMedia({reducedMotion:'reduce'});
                await launch(mode);
                await select([], 0, lastPart);
                await page.locator('[data-contextual-rule-pair="inverse"].demo-target-button').click();
                assert.equal(await page.evaluate(() => testSession.transition()), null, 'Reduced motion still applies immediately');
                assert((await state()).complete);
                await page.emulateMedia({reducedMotion:'no-preference'});
            }
        }
        console.log('Given cards disappear on arrival; inverse animations run in both tours with Undo and reduced motion.');
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        await build('digit','2'); await build('submit');
        await page.evaluate(() => { window.savedOpenForTest = window.open; window.open = () => null; });
        await page.locator('#workspaceUtilityMenuToggle').click();
        const [blockedDownload] = await Promise.all([
            page.waitForEvent('download'), page.getByRole('menuitem', {name:'Download JSON', exact:true}).click()
        ]);
        assert(blockedDownload.suggestedFilename().endsWith('.json'));
        assert.equal(page.url(), base);
        assert((await page.locator('#workspaceError').textContent()).includes('JSON downloaded'));
        await page.evaluate(() => { window.open = window.savedOpenForTest; });
        assert.deepEqual(errors, []);
        console.log('Five named modes, download-to-playback, unified Reset, hosted links, ask, Undo, and constant policies passed.');
    } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
