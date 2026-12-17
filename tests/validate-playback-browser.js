// Run with Playwright installed. CHROMIUM_PATH can select a system browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const codec = require('../moves-codec');
const root = path.resolve(__dirname, '..');
const url = pathToFileURL(path.join(root, 'exploded-algebra.html')).href;
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const instrumented = source.replace('        let expressionRoot = null;', `
        window.testEA = {
            get state() { return { text: expressionRoot && expressionToFullyParenthesizedText(expressionRoot),
                index: numericalRewriteIndex, mode: assistanceMode, building: buildingStartingExpression,
                stage: uiState.stage, complete: isMinimalPlaybackComplete(), data: getCurrentLevel()?.playbackData,
                celebrated: guidedCompletionCelebrated }; },
            select(path, firstPart, lastPart) {
                const node = nodeAtPath(expressionRoot, path);
                selectWorkspaceTarget({ node, firstPart, lastPart });
            },
            getChoices: getPrescribedNumericalRewriteChoices,
            performBuilderAction, activateTool, undoExpressionStep, getCurrentMoveHistory,
            getAnimation: () => uiState.distributionAnimation,
            restart: () => loadLevel(currentLevelIndex, buildFirstEnabled),
            getModel: direction => makeDistributionAnimation(direction)
        };
        let expressionRoot = null;`);
(async () => {
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
        args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process'] });
    try {
        const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/exploded-algebra-tool.js*', route => route.fulfill({ contentType: 'application/javascript', body: instrumented }));
        // External notation styling is optional; make offline checks deterministic.
        await page.route('https://**', route => route.abort());
        const open = async (data, build = false, override) => {
            const recording = typeof data === 'string' ? data : codec.encodeExercise(data, build);
            await page.goto(`${url}?moves=${recording}${override === undefined ? '' : '&build=' + override}`);
            await page.waitForFunction(() => !!window.testEA?.state.data);
            assert.deepEqual(errors, []);
        };
        const select = (p, first = 0, last = first) => page.evaluate(([p, f, l]) => testEA.select(p, f, l), [p, first, last]);
        const state = () => page.evaluate(() => testEA.state);
        const numerical = () => page.locator('[data-contextual-numerical-rewrite]').click();
        const settled = () => page.waitForFunction(() => testEA.state.stage === 'idle');
        const distribution = { s: '((2)*((3)+(x)))', r: [['((2)*(3))', '(6)']], g: '(((2)*(x))+(6))' };
        await open(distribution);
        assert.equal((await state()).mode, 'playback');
        assert.equal(await page.locator('.demo-selection-outline, .demo-highlight').count(), 0);
        const workspace = page.locator('#expressionWorkspaceSvg');
        const rewrites = workspace.locator('#workspaceNumericalSubstitutions');
        const rewriteRows = rewrites.locator('li');
        const activeRewrite = rewrites.locator('li[aria-current="step"]');
        const rewriteTexts = async () => (await rewriteRows.allTextContents()).map(text => text.replace(/\s+/g, ''));
        const rewriteText = async () => (await activeRewrite.textContent()).replace(/\s+/g, '');
        const originalNotation = workspace.locator('[data-workspace-notation="original"]');
        const currentNotation = workspace.locator('[data-workspace-notation="current"]');
        const goalNotation = workspace.locator('[data-workspace-notation="goal"]');
        const currentOutline = workspace.locator(':scope > rect[stroke="#444444"]');
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['2', '3', 'x']);
        assert.equal(await rewriteText(), '2*3→6');
        assert.match(await currentNotation.textContent(), /2\*\( 3 \+ x \)/);
        assert.equal(await originalNotation.textContent(), await currentNotation.textContent());
        assert.equal(await goalNotation.textContent(), '2*x + 6');
        for (const notation of [originalNotation, currentNotation, goalNotation]) {
            assert.deepEqual(await notation.locator('.workspace-conventional-expression').evaluate(expression => {
                const style = getComputedStyle(expression);
                return [style.borderTopWidth, style.borderTopColor, style.color];
            }), ['1px', 'rgb(153, 153, 153)', 'rgb(119, 119, 119)']);
        }
        assert.equal(await workspace.locator('rect[stroke="#444444"]').count(), 1);
        assert.equal(await page.locator('#workspaceCurrentNotation').count(), 0);
        assert.equal(await page.locator('#nextNumericalRewrite').count(), 0);
        const cells = [originalNotation, currentNotation, currentOutline, goalNotation, rewrites];
        const cellBoxes = () => Promise.all(cells.map(cell => cell.boundingBox()));
        const initialBoxes = await cellBoxes();
        const [original, conventional, exploded, goal, list] = initialBoxes;
        const close = (a, b) => assert(Math.abs(a - b) < 2, `Expected ${a} to be close to ${b}`);
        const centerY = box => box.y + box.height / 2;
        const centerX = box => box.x + box.width / 2;
        for (const [above, below] of [[original, conventional], [conventional, exploded], [exploded, goal]]) {
            close(centerX(above), centerX(below));
            assert(below.y - above.y - above.height >= 40, 'The four expressions are spaced vertically');
        }
        close(list.y, exploded.y);
        assert(list.x - exploded.x - exploded.width >= 48);

        // The expressions and full list pan and zoom as one surface.
        await page.mouse.move(list.x + 10, centerY(list));
        await page.mouse.down();
        await page.mouse.move(list.x + 50, centerY(list) + 25, { steps: 5 });
        await page.mouse.up();
        (await cellBoxes()).forEach((box, index) => {
            close(box.x - initialBoxes[index].x, 40);
            close(box.y - initialBoxes[index].y, 25);
        });
        await page.locator('[data-workspace-action=zoomIn]').click();
        (await cellBoxes()).forEach((box, index) => {
            assert(box.width > initialBoxes[index].width);
        });
        await page.locator('[data-workspace-action=resetZoom]').click();

        const menuToggle = page.locator('#workspaceToolbar #workspaceUtilityMenuToggle');
        const menu = page.locator('#workspaceUtilityMenuItems');
        await menuToggle.click();
        const menuBox = await menu.boundingBox();
        assert(menuBox.y + menuBox.height < (await menuToggle.boundingBox()).y, 'The menu opens above the bottom toolbar');
        await page.getByRole('menuitem', { name: 'Playback…' }).click();
        assert.equal(await page.locator('#openExerciseDialog').isVisible(), true);
        await page.keyboard.press('Escape');

        const palette = page.locator('#bottomControlsPanel');
        const dragCorner = async (corner, dx, dy) => {
            const handle = await palette.locator(`[data-palette-resize="${corner}"]`).boundingBox();
            const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 5 });
            await page.mouse.up();
            return palette.boundingBox();
        };
        const originalPalette = await palette.boundingBox();
        const fromLeft = await dragCorner('nw', -35, -25);
        close(fromLeft.x, originalPalette.x - 35);
        close(fromLeft.x + fromLeft.width, originalPalette.x + originalPalette.width);
        close(fromLeft.y + fromLeft.height, originalPalette.y + originalPalette.height);
        const fromRight = await dragCorner('ne', -45, -20);
        close(fromRight.x, fromLeft.x);
        close(fromRight.width, fromLeft.width - 45);
        close(fromRight.y, fromLeft.y - 20);
        close(fromRight.y + fromRight.height, fromLeft.y + fromLeft.height);
        await page.reload();
        await page.waitForFunction(() => !!window.testEA?.state.data);
        close((await palette.boundingBox()).x, fromRight.x);
        const raisePalette = 20 - fromRight.y;
        await dragCorner('ne', 0, raisePalette);
        await menuToggle.click();
        const loweredMenu = await menu.boundingBox();
        const raisedToggle = await menuToggle.boundingBox();
        assert(loweredMenu.y > raisedToggle.y + raisedToggle.height, 'The menu opens below a toolbar near the top');
        await page.keyboard.press('Escape');
        await dragCorner('ne', 0, -raisePalette);
        const phases = new Set();
        await page.evaluate(() => {
            window.seenPhases = [];
            new MutationObserver(() => seenPhases.push(document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase))
                .observe(document.getElementById('expressionWorkspaceSvg'), { attributes: true, attributeFilter: ['data-distribution-phase'] });
        });
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        await settled();
        (await page.evaluate(() => seenPhases)).forEach(phase => phases.add(phase));
        for (const phase of ['highlight', 'copies', 'alignment', 'settled']) assert(phases.has(phase), phase);
        assert(!phases.has('spacing'), 'Small factors skip unnecessary vertical expansion');
        assert.equal((await state()).index, 0);
        await select([0], 0, 1); await numerical();
        assert.equal((await state()).index, 1);
        assert.equal((await state()).complete, false, 'Finishing arithmetic still requires the target arrangement');
        assert.equal(await activeRewrite.count(), 0, 'No rewrite is highlighted after the last one');
        assert.deepEqual(await rewriteTexts(), ['2*3→6'], 'Completed substitutions stay visible');
        assert.match(await originalNotation.textContent(), /2\*\( 3 \+ x \)/);
        assert.equal(await currentNotation.textContent(), '6 + 2*x');
        assert.equal(await goalNotation.isVisible(), true);
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('commuteTerms'));
        await settled();
        assert.equal((await state()).complete, true);
        await page.waitForFunction(() => testEA.state.celebrated);
        await page.evaluate(() => testEA.undoExpressionStep());
        assert.equal((await state()).complete, false);
        assert.equal((await state()).index, 1, 'Undoing a property move does not undo arithmetic');
        // Unwind selection events until the numerical transformation is undone.
        for (let i = 0; i < 8 && (await state()).index; i++) await page.evaluate(() => testEA.undoExpressionStep());
        assert.equal((await state()).index, 0);
        assert.equal((await state()).celebrated, false);
        assert.equal(await rewriteText(), '2*3→6', 'Undo restores the next rewrite');
        // A narrow exploded expression remains selectable at its centered position.
        const expanded = '(((2)*(2))+(1))';
        await open({ s: '(5)', r: [['(5)', expanded]], g: expanded });
        const [, , smallCurrent, wideGoal] = await cellBoxes();
        close(centerX(smallCurrent), centerX(wideGoal));
        await workspace.locator(':scope > text').click();
        await numerical();
        assert.equal((await state()).complete, true);
        // Two equal sources are interchangeable occurrences; repeats remain two steps.
        const repeated = { s: '((6)+(6))', r: [['(6)', '((2)*(3))'], ['(6)', '((2)*(3))']], g: '(((2)*(3))+((2)*(3)))' };
        await open(repeated);
        await select([1]); await numerical();
        assert.equal((await state()).index, 1);
        await select([0]); await numerical();
        assert.equal((await state()).index, 2);
        assert.equal((await state()).complete, true);
        // The full list stays in order while later steps remain unavailable.
        await open({ s: '((2)+(3)+(4)+(5))',
            r: [['((2)+(3))', '(5)'], ['((4)+(5))', '(9)'], ['((5)+(9))', '(14)']], g: '(14)' });
        assert.equal(await rewriteText(), '2+3→5');
        const expectedRewrites = ['2+3→5', '4+5→9', '5+9→14'];
        assert.deepEqual(await rewriteTexts(), expectedRewrites);
        await select([], 2, 3); await numerical();
        assert.equal((await state()).index, 0);
        assert.equal(await rewriteText(), '2+3→5');
        await page.mouse.click(20, 600);
        await select([], 0, 1); await numerical();
        assert.equal((await state()).index, 1);
        assert.equal(await rewriteText(), '4+5→9');
        assert.deepEqual(await rewriteTexts(), expectedRewrites);
        // Ordered source operands remain significant.
        await open({ s: '((3)*(2))', r: [['((2)*(3))', '(6)']], g: '(6)' });
        await select([], 0, 1);
        assert.deepEqual(await page.evaluate(() => testEA.getChoices()), []);
        await page.evaluate(() => testEA.activateTool('commuteFactors'));
        await settled();
        await select([], 0, 1); await numerical();
        assert.equal((await state()).complete, true);
        // Goal-only exercises still require a structural transformation.
        await open({ s: '((x)+(2))', r: [], g: '((2)+(x))' });
        assert.equal(await rewrites.count(), 0);
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('commuteTerms')); await settled();
        assert.equal((await state()).complete, true);
        // Optional initial construction is free of guided clicks and matches the start.
        await open(repeated, true);
        assert.equal((await state()).building, true);
        assert.match(await originalNotation.textContent(), /Starting expression/);
        assert.equal(await rewriteRows.count(), 2);
        assert.equal(await activeRewrite.count(), 0);
        assert.equal(await goalNotation.isVisible(), true);
        await page.evaluate(() => {
            testEA.performBuilderAction('digit', '6'); testEA.performBuilderAction('pendingOperation', 'sum');
            testEA.performBuilderAction('digit', '6'); testEA.performBuilderAction('submit');
        });
        assert.equal((await state()).building, false);
        await open(repeated, true, 0);
        assert.equal((await state()).building, false, 'Explicit link flag overrides the saved build preference');
        // Legacy action streams migrate to the same minimal mode, with no guide.
        const button = command => ({ type: 'button', command });
        const events = [button('digit:6'), button('submit'), { type: 'position', index: 0 }, button('numericalRewrite'),
            button('digit:2'), button('prod'), button('digit:3'), button('submit')];
        for (const version of [1, 2]) {
            await open(codec.encode(events, false, version));
            assert.equal((await state()).mode, 'playback');
            assert.deepEqual((await state()).data.r, [['(6)', '((2)*(3))']]);
            await page.locator('[data-workspace-action=shareMoves]').evaluate(button => button.click());
            const shared = new URL(await page.locator('#shareMovesLink').inputValue());
            assert.equal(codec.decode(shared.searchParams.get('moves')).version, 3);
            assert.deepEqual(codec.decode(shared.searchParams.get('moves')).exercise, (await state()).data);
            await page.locator('#shareMovesDialog form button').click();
        }
        // Tall factors: expand vertically, then copy, then align, in both directions.
        for (const direction of ['left', 'right']) {
            const factor = '((1)/((x)+(y)+(z)))';
            const sum = '((2)+(3))';
            const start = direction === 'left' ? `(${factor}*${sum})` : `(${sum}*${factor})`;
            const goal = direction === 'left' ? `((${factor}*(2))+(${factor}*(3)))` : `(((2)*${factor})+((3)*${factor}))`;
            await open({ s: start, r: [], g: goal });
            await select([], 0, 1);
            const geometry = await page.evaluate(d => {
                const m = testEA.getModel(d); const initial = m.sprite.animationHeight;
                m.update('spacing', 1); return { initial, expanded: m.sprite.animationHeight, necessary: m.needsSpacing };
            }, direction);
            assert(geometry.necessary && geometry.expanded > geometry.initial);
            await page.evaluate(d => testEA.activateTool(d === 'left' ? 'distributeLeftToRight' : 'distributeRightToLeft'), direction);
            await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase === 'spacing');
            await settled();
            assert.equal((await state()).complete, true);
            assert.equal(await page.locator('#expressionWorkspaceSvg [fill]').count() > 0, true);
            await open({ s: goal, r: [], g: start });
            await select([], 0, 1);
            await page.evaluate(() => {
                window.seenFactoringPhases = [];
                const svg = document.getElementById('expressionWorkspaceSvg');
                new MutationObserver(() => {
                    if (svg.dataset.factoringPhase) seenFactoringPhases.push(svg.dataset.factoringPhase);
                }).observe(svg, { attributes: true, attributeFilter: ['data-factoring-phase'] });
            });
            await page.evaluate(d => testEA.activateTool(d === 'left' ? 'factorLeft' : 'factorRight'), direction);
            await settled();
            assert.equal((await state()).complete, true);
            assert.deepEqual(await page.evaluate(() => [...new Set(seenFactoringPhases)]),
                ['highlight', 'alignment', 'copies', 'spacing', 'settled']);
        }
        // Distribution of multiple factors inside a larger product preserves context.
        await open({ s: '((9)*(2)*(x)*((3)+(4))*(8))', r: [],
            g: '((9)*(((2)*(x)*(3))+((2)*(x)*(4)))*(8))' });
        await select([], 1, 3);
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        await settled();
        assert.equal((await state()).complete, true);
        // Authoring a new exercise extracts only completed numerical replacements.
        await page.goto(url);
        await page.waitForFunction(() => window.testEA?.state.building);
        await page.evaluate(() => { testEA.performBuilderAction('digit', '6'); testEA.performBuilderAction('submit'); });
        assert.equal(await currentNotation.textContent(), '6');
        assert.equal(await goalNotation.count(), 0);
        await select([]);
        await page.evaluate(() => testEA.activateTool('numericalRewrite'));
        await page.evaluate(() => {
            testEA.performBuilderAction('digit', '2'); testEA.performBuilderAction('pendingOperation', 'prod');
            testEA.performBuilderAction('digit', '3'); testEA.performBuilderAction('submit');
        });
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('commuteFactors'));
        await settled();
        await page.locator('[data-workspace-action=shareMoves]').evaluate(button => button.click());
        const authorLink = new URL(await page.locator('#shareMovesLink').inputValue());
        const authorData = codec.decode(authorLink.searchParams.get('moves')).exercise;
        assert.deepEqual(authorData, { s: '(6)', r: [['(6)', '((2)*(3))']], g: '((3)*(2))' });
        const legacyHistory = await page.evaluate(() => testEA.getCurrentMoveHistory());
        await page.locator('#shareMovesDialog form button').click();
        await page.locator('[data-workspace-action=openExercise]').evaluate(button => button.click());
        await page.locator('#levelFileInput').setInputFiles({ name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(legacyHistory)) });
        await page.locator('#openExerciseSubmit').click();
        await page.waitForFunction(() => window.testEA.state.mode === 'playback');
        assert.deepEqual((await state()).data, authorData, 'Older JSON histories migrate without keeping the guide');
        // Author the three insertions in Free Play and replay their saved operands.
        await page.goto(url);
        await page.waitForFunction(() => window.testEA?.state.building);
        await page.evaluate(() => {
            testEA.performBuilderAction('digit', '0');
            testEA.performBuilderAction('pendingOperation', 'sum');
            testEA.performBuilderAction('digit', '1');
            testEA.performBuilderAction('pendingOperation', 'sum');
            testEA.performBuilderAction('digit', '0');
            testEA.performBuilderAction('submit');
        });
        const insertions = [
            { path: [0], tool: 'cancelOpposites', value: 'x', button: 'additive-inverse' },
            { path: [2], tool: 'replaceOneWithInverseProduct', value: 'y', button: 'multiplicative-inverse' },
            { path: [3], tool: 'insertZeroProductRight', value: 'z', button: 'zero-product' }
        ];
        for (const { path, tool, value } of insertions) {
            await select(path);
            await page.evaluate(tool => testEA.activateTool(tool), tool);
            assert.equal((await state()).stage, 'builder');
            await page.evaluate(value => {
                testEA.performBuilderAction('value', value);
                testEA.performBuilderAction('submit');
            }, value);
            assert.equal((await state()).stage, 'idle');
        }
        await page.locator('[data-workspace-action=shareMoves]').evaluate(button => button.click());
        const insertionLink = new URL(await page.locator('#shareMovesLink').inputValue());
        const insertionData = codec.decode(insertionLink.searchParams.get('moves')).exercise;
        assert.deepEqual(insertionData.r, [
            ['(0)', '((x)+((-1)*(x)))'],
            ['(1)', '((y)*((1)/(y)))'],
            ['(0)', '((z)*(0))']
        ]);
        const legacyInsertions = await page.evaluate(() => testEA.getCurrentMoveHistory());
        for (const action of legacyInsertions.recordedActions) delete action.numericalRewrite;
        await page.locator('#shareMovesDialog form button').click();
        await page.locator('[data-workspace-action=openExercise]').evaluate(button => button.click());
        await page.locator('#levelFileInput').setInputFiles({
            name: 'legacy-insertions.json', mimeType: 'application/json',
            buffer: Buffer.from(JSON.stringify(legacyInsertions))
        });
        await page.locator('#openExerciseSubmit').click();
        await page.waitForFunction(() => window.testEA.state.mode === 'playback');
        assert.deepEqual((await state()).data, insertionData, 'Legacy selections and expression states recover the insertion pairs');
        await open(insertionData);
        assert.equal(await rewriteText(), '0→x-x');
        await select([0]);
        await page.locator('[data-contextual-rule-pair="zero-product"]').click();
        assert.equal((await state()).stage, 'idle', 'An out-of-order insertion never opens the builder');
        assert.equal((await state()).index, 0);
        for (const [i, { path, button }] of insertions.entries()) {
            if (i > 0) await select(path);
            if (i === 0) await numerical();
            else await page.locator(`[data-contextual-rule-pair="${button}"]`).click();
            assert.equal((await state()).stage, 'idle');
            assert.equal((await state()).index, i + 1);
            assert.equal(await rewriteRows.count(), insertions.length);
            assert.equal(await activeRewrite.count(), i < insertions.length - 1 ? 1 : 0);
        }
        assert.equal((await state()).complete, true);
        // Reset interrupts pending animation; later frames must not mutate the reset expression.
        await open(distribution); await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        await page.waitForFunction(() => !!testEA.getAnimation());
        await page.evaluate(() => testEA.restart());
        await page.waitForTimeout(1800);
        assert.equal((await state()).text, distribution.s);
        assert.equal((await state()).stage, 'idle');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        assert.equal(await page.evaluate(() => testEA.getAnimation() === undefined || testEA.getAnimation() === null), true);
        await settled();
        // The full list pans and pinch-zooms with the expressions on a phone.
        await page.setViewportSize({ width: 390, height: 844 });
        await open(distribution);
        assert.equal(await rewriteText(), '2*3→6');
        const mobileList = await rewrites.boundingBox();
        assert(mobileList && mobileList.x >= 0 && mobileList.x + mobileList.width <= 390);
        assert(mobileList.y + mobileList.height <= 844);

        const beforePinch = await cellBoxes();
        const touch = await page.context().newCDPSession(page);
        await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
            { id: 1, x: 90, y: 100 }, { id: 2, x: 180, y: 100 }
        ] });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [
            { id: 1, x: 40, y: 100 }, { id: 2, x: 230, y: 100 }
        ] });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        (await cellBoxes()).forEach((box, index) => {
            assert(box.width > beforePinch[index].width * 1.5, 'Every cell scales with the same pinch gesture');
        });

        const operand = '1' + '0'.repeat(32);
        const total = '2' + '0'.repeat(32);
        const sum = `((${operand})+(${operand}))`;
        await open({ s: sum, r: [[sum, `(${total})`]], g: `(${total})` });
        const wideList = await rewrites.boundingBox();
        assert(wideList.width > 390);
        for (let x = wideList.x + wideList.width; x > 365; x -= 300) {
            await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 330, y: 225 }] });
            await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 30, y: 225 }] });
            await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
        const pannedList = await rewrites.boundingBox();
        assert(pannedList.x + pannedList.width <= 390, 'Panning reaches the far end of a long substitution');
        assert.equal(await page.locator('#expressionWorkspaceSvg').evaluate(svg => [...svg.querySelectorAll('*')].some(el => [...el.attributes].some(a => /NaN|Infinity/.test(a.value)))), false);
        assert.deepEqual(errors, []);
        console.log('Browser playback: expression stack, ordered substitutions, mobile pan and pinch, toolbar, Undo, legacy recordings, distribution and factoring passed.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
