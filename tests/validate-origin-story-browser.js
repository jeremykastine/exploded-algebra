// CHROMIUM_PATH=/usr/bin/chromium node tests/validate-origin-story-browser.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const instrumented = source.replace('        let expressionRoot = null;', `
        window.storyTest = {
            state: () => ({ text: expressionRoot && expressionToFullyParenthesizedText(expressionRoot),
                complete: isMinimalPlaybackComplete(), step: demoStepIndex, next: getCurrentDemoStep(),
                hidden: hidesNegativeOneAndInverses(), building: buildingStartingExpression, stage: uiState.stage }),
            replay: replayGuidedActionForUndo, launch: launchJsonExercise,
            skipIntroduction: finishWorkspaceIntroduction,
            select: (path, firstPart = 0, lastPart = firstPart) => selectWorkspaceTarget({ node: nodeAtPath(expressionRoot, path), firstPart, lastPart }),
            build: performBuilderAction, tool: activateTool, snapshot: makeSessionDownload,
            restart: resetCurrentRun, creative: startCreativeSession,
            busy: () => !!workspaceRewriteFlight || !!uiState.simpleToolAnimation || !!uiState.distributionAnimation || uiState.previewTimerId !== null || uiState.postviewTimerId !== null || (uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null)
        };
        let expressionRoot = null;`);

(async () => {
    const server = http.createServer((request, response) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        const filename = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
        if (!filename.startsWith(root + path.sep)) return response.writeHead(404).end();
        try {
            const type = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' }[path.extname(filename)] || 'application/octet-stream';
            response.setHeader('Content-Type', type);
            response.end(filename.endsWith('/exploded-algebra-tool.js') ? instrumented : fs.readFileSync(filename));
        } catch { response.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    let browser;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
            args: ['--no-sandbox', '--no-zygote', '--single-process', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
        const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.context().route('https://**', route => route.abort());
        const state = () => page.evaluate(() => storyTest.state());
        const settle = () => page.waitForFunction(() => !storyTest.busy());
        const follow = async target => {
            for (let step = 0; step < 150 && !(await state()).complete; step++) {
                const before = await state();
                assert(before.next, `Tour stalled: ${JSON.stringify(before)}`);
                assert.equal(before.hidden, true);
                assert.equal(await page.locator('[data-contextual-rule-pair="inverse"], [data-contextual-rule-pair="double-inverse"]').count(), 0);
                // Use the real highlighted tools; recorded selections and shortcut
                // cards use the player's own guided replay entry point.
                const tool = before.next.type === 'tool' && !before.next.rewrite
                    ? page.locator('button.demo-target-button:visible') : null;
                if (tool && await tool.count() === 1) await tool.click();
                else assert.notEqual(await page.evaluate(() => storyTest.replay()), false);
                await settle();
                assert.notEqual((await state()).step, before.step, 'Each action advances');
            }
            assert.equal((await state()).complete, true, target);
            assert.equal((await state()).text, target);
        };
        for (const slug of ['turning', 'shared-group', 'quiet-numbers', 'branches', 'short-reckoning', 'whole-reckoning', 'another-worker']) {
            const data = JSON.parse(fs.readFileSync(path.join(root, `exercises/story-${slug}.json`), 'utf8'));
            await page.goto(`${base}/exploded-algebra.html?file=exercises/story-${slug}.json`);
            await page.waitForFunction(() => window.storyTest?.state().next);
            await follow(data.destination);
            assert.equal((await page.evaluate(() => storyTest.snapshot())).hideNegativeOneAndInverses, true);
            console.log(`Guided story simulation passed: ${slug}`);
        }

        // A separate fixture exercises the hidden builder, keyboard shortcuts,
        // export, Reset/mode switching, and a subsequent unrestricted session.
        const fixture = { format: 'exploded-algebra-recording', formatVersion: 1,
            origin: '((2)+(3))', destination: '(5)', solution: [], rewrites: [], hideNegativeOneAndInverses: true };
        await page.evaluate(data => storyTest.launch(data, 'figure-it-out-yourself-mode'), fixture);
        await page.evaluate(() => { storyTest.select([], 0, 1); storyTest.tool('numericalRewrite'); });
        assert.equal(await page.locator('[data-builder-action="negativeOne"], .builder-inv-button').count(), 0);
        for (const action of ['negativeOne', 'enterInverse']) assert.equal(await page.evaluate(a => storyTest.build(a), action), false);
        for (const tool of ['insertDoubleInverse', 'replaceOneWithInverseProduct', 'cancelOpposites']) assert.equal(await page.evaluate(t => storyTest.tool(t), tool), false);
        await page.keyboard.press('-');
        await page.keyboard.press('/');
        await page.keyboard.press('5');
        await page.keyboard.press('Enter');
        await settle();
        assert.equal((await state()).text, '(5)', 'Hidden keyboard features cannot affect the replacement');
        assert.equal((await page.evaluate(() => storyTest.snapshot())).hideNegativeOneAndInverses, true);
        await page.evaluate(() => storyTest.restart());
        await page.locator('#exerciseModeSelect').selectOption('cheat-a-little-mode');
        await page.locator('#exerciseModeForm button[type="submit"]').click();
        assert.equal((await state()).hidden, true);
        await page.evaluate(data => storyTest.launch({ ...data, hideNegativeOneAndInverses: false }, 'figure-it-out-yourself-mode'), fixture);
        assert.equal(await page.locator('[data-contextual-rule-pair="inverse"]').count(), 1);
        await page.evaluate(() => { storyTest.select([], 0, 1); storyTest.tool('numericalRewrite'); });
        assert.equal(await page.locator('[data-builder-action="negativeOne"]').count(), 1);
        assert.equal(await page.locator('.builder-inv-button').count(), 1);
        await page.evaluate(() => storyTest.creative());
        assert.equal((await state()).hidden, false);
        console.log('JSON option, hidden inputs, keyboard, export, Reset, mode switching and unrestricted recovery passed.');

        await page.goto(`${base}/Origin-story.html`);
        await page.waitForFunction(() => document.querySelectorAll('.dream-preview svg').length === 7);
        assert.equal(await page.locator('.dream-preview svg').count(), 7);
        assert.equal(await page.locator('#memory-diagram svg').count(), 1);
        assert.equal(await page.locator('.dream-player iframe').count(), 7, 'Every dream has an inline player');
        assert.equal(await page.locator('.dream-link, .dream-toggle').count(), 0, 'Dreams never require navigation or opening another player');
        await page.locator('#memory-toggle').click();
        assert.equal(await page.locator('#memory-diagram').isVisible(), false);
        await page.locator('#memory-toggle').click();
        await page.locator('#arriving-count').fill('23');
        assert.match(await page.locator('#comparison-results').textContent(), /330.*10 shell calls.*330.*2 shell calls/s);
        await page.locator('#arriving-count').fill('0');
        assert.match(await page.locator('#comparison-results').textContent(), /100.*100/s);
        await page.locator('#arriving-count').fill('1000000000');
        assert.match(await page.locator('#comparison-results').textContent(), /10,000,000,100.*10,000,000,100/s);
        await page.locator('#arriving-count').fill('-1');
        assert.match(await page.locator('#comparison-results').textContent(), /whole arriving count/);
        await page.locator('#another-count').click();
        assert.match(await page.locator('#comparison-results').textContent(), /100.*100/s);
        const first = page.locator('.dream').first();
        await first.locator('iframe').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector('.dream-player iframe')?.contentWindow?.storyTest?.state().hidden);
        const frame = page.frames().find(candidate => candidate.url().includes('file=exercises/story-turning.json'));
        await frame.waitForFunction(() => window.storyTest?.state().hidden);
        assert.equal(await frame.locator('[data-contextual-rule-pair="inverse"]').count(), 0);
        assert.equal(await frame.locator('body').evaluate(body => body.classList.contains('compact-workspace')), true);
        assert.equal(await frame.locator('[data-workspace-exploded]').count(), 0, 'Embedded players omit origin and destination cards');
        assert.equal(page.url(), `${base}/Origin-story.html`);

        for (const viewport of [{ width: 1100, height: 850 }, { width: 390, height: 844 }, { width: 768, height: 1024 }]) {
            await page.setViewportSize(viewport);
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'The story fits the viewport');
        }
        // A real mobile embed gets the same JSON setting and a usable viewport.
        await page.setViewportSize({ width: 390, height: 844 });
        await first.locator('iframe').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector('.dream-player iframe')?.contentWindow?.storyTest?.state().hidden);
        const mobileFrame = page.frames().find(candidate => candidate.url().includes('file=exercises/story-turning.json'));
        await mobileFrame.waitForFunction(() => window.storyTest?.state().hidden);
        await mobileFrame.evaluate(()=>storyTest.skipIntroduction());
        assert(await mobileFrame.locator('#bottomControlsPanel').isVisible());
        await first.locator('iframe').scrollIntoViewIfNeeded();
        await page.locator('#first-dream').scrollIntoViewIfNeeded();
        if (process.env.STORY_SCREENSHOT) await page.screenshot({ path: process.env.STORY_SCREENSHOT });
        await page.goto(`${base}/index-archive.html`);
        await page.getByRole('link', { name: /Read the Origin Story/ }).click();
        await page.waitForURL('**/Origin-story.html');
        assert.deepEqual(errors, []);
        console.log('Story links, diagrams, comparison, memory exercise, lazy embeds and responsive layouts passed.');
    } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
