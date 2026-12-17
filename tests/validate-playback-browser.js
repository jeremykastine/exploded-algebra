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
        const rewrite = page.locator('#nextNumericalRewrite');
        const rewriteText = async () => (await rewrite.innerText()).replace(/\s+/g, '');
        const goalNotation = page.locator('#workspaceCurrentNotation .workspace-playback-goal');
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.deepEqual(await workspace.locator('text').allTextContents(), ['2', '3', 'x']);
        assert.equal(await workspace.locator('rect[stroke="#999999"]').count(), 1);
        assert.equal(await rewriteText(), '2*3→6');
        assert.match(await goalNotation.innerText(), /Goal .+6/);
        const tools = await page.locator('#mainActionPanel').boundingBox();
        const footer = await rewrite.boundingBox();
        assert(tools && footer && footer.y >= tools.y + tools.height, 'The rewrite sits below the tool buttons');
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
        assert.equal(await rewrite.isVisible(), false, 'The strip disappears after the last rewrite');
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
        // Two equal sources are interchangeable occurrences; repeats remain two steps.
        const repeated = { s: '((6)+(6))', r: [['(6)', '((2)*(3))'], ['(6)', '((2)*(3))']], g: '(((2)*(3))+((2)*(3)))' };
        await open(repeated);
        await select([1]); await numerical();
        assert.equal((await state()).index, 1);
        await select([0]); await numerical();
        assert.equal((await state()).index, 2);
        assert.equal((await state()).complete, true);
        // The strip shows the next rewrite while later steps remain unavailable.
        await open({ s: '((2)+(3)+(4)+(5))',
            r: [['((2)+(3))', '(5)'], ['((4)+(5))', '(9)'], ['((5)+(9))', '(14)']], g: '(14)' });
        assert.equal(await rewriteText(), '2+3→5');
        await select([], 2, 3); await numerical();
        assert.equal((await state()).index, 0);
        assert.equal(await rewriteText(), '2+3→5');
        await page.mouse.click(20, 600);
        await select([], 0, 1); await numerical();
        assert.equal((await state()).index, 1);
        assert.equal(await rewriteText(), '4+5→9');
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
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('commuteTerms')); await settled();
        assert.equal((await state()).complete, true);
        // Optional initial construction is free of guided clicks and matches the start.
        await open(repeated, true);
        assert.equal((await state()).building, true);
        assert.match(await page.locator('#workspaceCurrentNotation').innerText(), /Starting expression/);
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
            assert.equal(await rewrite.isVisible(), i < insertions.length - 1);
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
        // Long conventional rewrites scroll within the footer on a phone.
        await page.setViewportSize({ width: 390, height: 844 });
        await open(distribution);
        assert.equal(await rewriteText(), '2*3→6');
        const mobileFooter = await rewrite.boundingBox();
        assert(mobileFooter && mobileFooter.x >= 0 && mobileFooter.x + mobileFooter.width <= 390);
        assert(mobileFooter.y + mobileFooter.height <= 844, 'The strip fits below the controls on a phone');
        const operand = '1' + '0'.repeat(32);
        const total = '2' + '0'.repeat(32);
        const sum = `((${operand})+(${operand}))`;
        await open({ s: sum, r: [[sum, `(${total})`]], g: `(${total})` });
        assert(await rewrite.evaluate(element => element.scrollWidth > element.clientWidth));
        await rewrite.evaluate(element => { element.scrollLeft = element.scrollWidth; });
        assert(await rewrite.evaluate(element => element.scrollLeft > 0));
        assert.equal(await page.locator('#expressionWorkspaceSvg').evaluate(svg => [...svg.querySelectorAll('*')].some(el => [...el.attributes].some(a => /NaN|Infinity/.test(a.value)))), false);
        assert.deepEqual(errors, []);
        console.log('Browser playback: numerical ordering/repeats, alternate algebra routes, Undo, optional build, both legacy codecs, sharing, goal-only completion, phased left/right distribution, cancellation, reduced motion and mobile layout passed.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
