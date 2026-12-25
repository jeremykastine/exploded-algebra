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
            snapshot: makeSessionDownload, launch: launchJsonExercise, install: installRecordingText,
            performBuilderAction, activateTool, undo: undoExpressionStep, replay: replayGuidedActionForUndo,
            match: () => rewriteMatchingRun, clickMatch: chooseRewriteMatchingCard, cancel: cancelCurrentWorkspaceSelection,
            rewrite: index => playNextWorkspaceRewrite(cloneSelectedRangeNode(), index ?? null),
            getOrder: () => getCurrentLevel()?.playbackData?.r,
            busy: () => !!workspaceRewriteFlight || !!uiState.simpleToolAnimation || !!uiState.distributionAnimation || (uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null),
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
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
        args: ['--no-sandbox', '--no-zygote', '--single-process', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
        const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('https://**', route => route.abort());
        const state = () => page.evaluate(() => testSession.state());
        const build = (action, value = '') => page.evaluate(([a, v]) => testSession.performBuilderAction(a, v), [action, value]);
        const select = (p, f = 0, l = f) => page.evaluate(([p, f, l]) => testSession.select(p, f, l), [p, f, l]);
        const launch = mode => page.evaluate(([data, mode]) => testSession.launch(data, mode), [fixture, mode]);
        const settle = () => page.waitForFunction(() => !testSession.busy());
        const completeMatching = async guided => {
            while (await page.evaluate(() => !!testSession.match())) {
                await page.waitForFunction(() => !testSession.match()?.busy);
                if (!await page.evaluate(() => !!testSession.match())) break;
                if (guided) {
                    assert.equal(await page.locator('#rewriteMatchingCards .demo-target-button').count(), 1);
                    await page.locator('#rewriteMatchingCards .demo-target-button').click();
                    assert.equal(await page.locator('#rewriteMatchingCards .demo-target-button').count(), 1);
                    await page.locator('#rewriteMatchingCards .demo-target-button').click();
                } else {
                    assert.equal(await page.locator('#rewriteMatchingCards .demo-target-button').count(), 0);
                    await page.evaluate(() => { const pair = [...testSession.match().remaining][0]; testSession.clickMatch(pair.before, true); testSession.clickMatch(pair.after, true); });
                }
            }
        };
        const follow = async () => {
            for (let i = 0; i < 300 && !(await state()).complete; i++) {
                const before = await state();
                assert(before.next, `Guided replay stalled: ${JSON.stringify(before)}`);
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
        await page.goto(base);
        await page.waitForFunction(() => window.testSession?.state().building);
        assert.equal((await state()).policy, 'constant');
        // Real UI construction and clicks populate the audit log as well as the replayable trace.
        await page.locator('[data-builder-action="digit"][data-value="2"]').click();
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
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Download JSON', exact: true }).click()]);
        assert(download.suggestedFilename().endsWith('.json'));
        const stream = await download.createReadStream(); let downloaded = '';
        for await (const chunk of stream) downloaded += chunk;
        assert.equal(JSON.parse(downloaded).destination, '(5)');
        assert.equal(page.url(), base);
        // All seven modes have the agreed fixed stages; no independent build/matching flags.
        for (const mode of ['all', 'constant', 'given', 'exact-build', 'exact', 'shortcuts', 'shortcuts-match']) {
            await launch(mode);
            assert.equal((await state()).building, mode === 'exact-build');
            assert.equal(await page.locator('#rewriteMatchingStage').isVisible(), ['given', 'shortcuts-match'].includes(mode));
            if (['all', 'constant', 'exact', 'exact-build'].includes(mode)) assert.deepEqual(await page.evaluate(() => testSession.getOrder()), []);
            if (['given', 'shortcuts-match'].includes(mode)) await completeMatching(mode === 'shortcuts-match');
            if (mode === 'exact-build') {
                const before = await state();
                assert.equal(await build('digit', '9'), false, 'Wrong guided construction input is ignored');
                assert.equal((await state()).step, before.step);
            }
            if (mode === 'exact') {
                assert.equal(await select([1]), false, 'Exact mode rejects a different selection route');
                assert.equal((await state()).step, 0);
                assert.equal(await select([], 0, 1), true);
                await page.evaluate(() => testSession.undo());
                assert.equal((await state()).step, 0, 'Guided Undo restores the previous recorded click');
            }
            if (mode.startsWith('exact') || mode.startsWith('shortcuts')) await follow();
        }
        // Hosted JSON and mode parameters; ask also works after uploading a file.
        await page.goto(base + '?file=fixture.json&mode=exact');
        await page.waitForFunction(() => window.testSession?.state().mode === 'exact');
        assert.equal(await page.locator('#exerciseModeDialog').isVisible(), false);
        await follow();
        await page.goto(base + '?file=fixture.json&mode=ask');
        await page.locator('#exerciseModeDialog').waitFor({ state: 'visible' });
        assert.equal(await page.locator('#exerciseModeSelect option').count(), 7);
        await page.locator('#exerciseModeSelect').selectOption('shortcuts-match');
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        await completeMatching(true); await follow();
        await page.goto(base + '?mode=ask');
        await page.waitForFunction(() => window.testSession?.state().building);
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem', { name: 'Open JSON Exercise…', exact: true }).click();
        await page.locator('#levelFileInput').setInputFiles({ name: 'recording.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) });
        await page.locator('#openExerciseSubmit').click();
        await page.locator('#exerciseModeDialog').waitFor({ state: 'visible' });
        await page.locator('#exerciseModeSelect').selectOption('constant');
        await page.getByRole('button', { name: 'Start', exact: true }).click();
        assert.equal((await state()).mode, 'constant');
        // An unscripted route is accepted in endpoint-only modes.
        await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit', '5'); await build('submit');
        assert((await state()).complete);
        // Every supplied rewrite can be chosen in any order; Undo restores card ordering.
        fixture = { ...fixture, origin: '((1+2)*(3+4))', destination: '(3*7)', rewrites: [['(1+2)', '(3)'], ['(3+4)', '(7)']] };
        await launch('given'); await completeMatching(false);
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
        for (const mode of ['constant', 'all']) {
            await launch(mode); await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
            await build('digit', '2'); await build('pendingOperation', 'prod'); await build('value', 'x');
            assert.equal(await build('submit'), mode === 'all');
            assert.equal((await state()).complete, mode === 'all');
        }
        fixture = { ...fixture, origin: '(x+(-1*x))', destination: '(0)' };
        await launch('constant'); await select([], 0, 1); await page.evaluate(() => testSession.activateTool('numericalRewrite'));
        await build('digit', '0'); assert(await build('submit'));
        assert((await state()).complete, 'Variable expressions equal to zero may be rewritten');
        // Chronological Undo, clearing, and builder corrections survive download and exact replay.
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
        for (const mode of ['exact', 'exact-build', 'shortcuts']) { await launch(mode); await follow(); }
        // Undoing Enter and rebuilding the origin retains the entire construction prefix.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        await build('digit','6'); await build('submit');
        await page.evaluate(() => testSession.undo());
        await build('undo'); await build('digit','7'); await build('submit');
        fixture = await page.evaluate(() => testSession.snapshot());
        assert(fixture.building.some(step => step.type === 'undo'));
        await launch('exact-build'); await follow();
        // Three-item commutation preserves original permutation clicks.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        for (const [action, value] of [['digit','1'], ['pendingOperation','sum'], ['digit','2'], ['pendingOperation','sum'], ['digit','3'], ['submit','']]) await build(action, value);
        await select([0]); await select([2]);
        await page.evaluate(() => testSession.activateTool('commuteTerms'));
        await settle();
        for (const i of [2,0,1]) { await page.evaluate(i => testSession.commute(i), i); await settle(); }
        fixture = await page.evaluate(() => testSession.snapshot());
        assert.equal(fixture.solution.filter(step => step.type === 'commuteChoice').length, 3);
        await launch('exact'); await follow();
        // Property tools remain available when only given pencil rewrites are allowed.
        fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(x*0)', destination: '(0)',
            building: [], solution: [{ type: 'select', expression: '((x)*(0))', path: [], firstPart: 0, lastPart: 1,
                clicks: [{ path: [], firstPart: 0, lastPart: 1 }] }, { type: 'tool', tool: 'zeroProduct' }], rewrites: [] };
        for (const mode of ['given', 'shortcuts']) {
            await launch(mode);
            if (mode === 'given') {
                await select([],0,1); await page.evaluate(() => testSession.activateTool('zeroProduct')); await settle();
                assert((await state()).complete);
            } else await follow();
        }
        // Mobile matching and the zoom submenu retain reachable targets and compact bounds.
        fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(1+2)', destination: '(3)',
            rewrites: [['(1+2)', '(3)']], building: [], solution: [
                { type: 'select', expression: '(1+2)', path: [], firstPart: 0, lastPart: 1, clicks: [{path: [], firstPart: 0, lastPart: 1}] },
                { type: 'tool', tool: 'numericalRewrite' },
                { type: 'builder', action: 'digit', value: '3', flowVersion: 5 },
                { type: 'builder', action: 'submit', flowVersion: 5, numericalRewrite: {from: '(1+2)', to: '(3)'} }
            ] };
        await page.setViewportSize({width: 360, height: 800});
        await launch('shortcuts-match'); await completeMatching(true); await follow();
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.locator('#workspaceZoomMenuToggle').click();
        const menu = await page.locator('#workspaceUtilityMenuItems').boundingBox();
        assert(menu.x >= 0 && menu.x + menu.width <= 360 && menu.width <= 114);
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
        await page.setViewportSize({width: 1100, height: 800});
        // Free Play can switch pencil policy; it remains separate from the JSON modes.
        await page.goto(base); await page.waitForFunction(() => window.testSession?.state().building);
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem', { name: 'Allow All Equivalent Rewrites', exact: true }).click();
        assert.equal((await state()).policy, 'all');
        await page.locator('#workspaceUtilityMenuToggle').click();
        await page.getByRole('menuitem', { name: 'Allow Constant Rewrites Only', exact: true }).click();
        assert.equal((await state()).policy, 'constant');
        // The animated card flow still completes before celebrating.
        fixture = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(1+2)', destination: '(3)',
            rewrites: [['(1+2)', '(3)']], building: [], solution: [] };
        await launch('given'); await completeMatching(false);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await select([],0,1);
        await page.evaluate(() => testSession.rewrite(0));
        assert(await page.locator('#expressionWorkspaceSvg').getAttribute('data-rewrite-phase'));
        assert.equal((await state()).complete, false);
        await settle();
        assert((await state()).complete);
        assert.deepEqual(errors, []);
        console.log('Seven modes, JSON downloads/uploads, hosted links, ask, exact clicks, guided matching, unordered rewrites, Undo, and constant policies passed.');
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
