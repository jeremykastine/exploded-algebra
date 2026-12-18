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
assert(source.includes('setInterval(fillWorkspaceRewriteCards, 100)'));
const instrumented = source.replace('        let expressionRoot = null;', `
        window.testEA = {
            get state() { return { text: expressionRoot && expressionToFullyParenthesizedText(expressionRoot),
                index: usedNumericalRewrites.size, used: [...usedNumericalRewrites], mode: assistanceMode, building: buildingStartingExpression,
                stage: uiState.stage, complete: isMinimalPlaybackComplete(), data: getCurrentLevel()?.playbackData,
                celebrated: guidedCompletionCelebrated }; },
            select(path, firstPart, lastPart) {
                const node = nodeAtPath(expressionRoot, path);
                selectWorkspaceTarget({ node, firstPart, lastPart });
            },
            getChoices: getPrescribedNumericalRewriteChoices,
            get rewriteWeights() {
                return displayedPlayback.items.map((item, index, items) =>
                    item.weightLimit - (items[index - 1]?.weightLimit || 0));
            },
            fillCards: fillWorkspaceRewriteCards,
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
        const rewrites = page.locator('#workspaceRewriteBackground');
        const rewriteCards = rewrites.locator('.workspace-rewrite-card');
        const rewriteWeights = () => page.evaluate(() => testEA.rewriteWeights);
        const assertCardsFit = () => rewriteCards.evaluateAll(cards => cards.every(card => {
            const rect = card.getBoundingClientRect();
            return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
        }));
        const originalNotation = workspace.locator('[data-workspace-notation="original"]');
        const currentNotation = workspace.locator('[data-workspace-notation="current"]');
        const goalNotation = workspace.locator('[data-workspace-notation="goal"]');
        const originalExploded = workspace.locator('[data-workspace-exploded="original"]');
        const goalExploded = workspace.locator('[data-workspace-exploded="goal"]');
        const currentOutline = workspace.locator(':scope > rect[stroke="#444444"]');
        const resetView = () => page.locator('[data-workspace-action=resetZoom]').click();
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['2', '3', 'x']);
        assert.deepEqual(await originalExploded.locator('text').allTextContents(), ['2', '3', 'x']);
        assert.deepEqual(await goalExploded.locator('text').allTextContents(), ['2', 'x', '6']);
        assert.match(await currentNotation.textContent(), /2\*\( 3 \+ x \)/);
        assert.equal(await originalNotation.textContent(), await currentNotation.textContent());
        assert.equal(await goalNotation.textContent(), '2*x + 6');
        for (const notation of [originalNotation, currentNotation, goalNotation]) {
            assert.deepEqual(await notation.locator('.workspace-conventional-expression').evaluate(expression => {
                const style = getComputedStyle(expression);
                return [style.borderTopWidth, style.color];
            }), ['1px', notation === currentNotation ? 'rgb(51, 51, 51)' : 'rgb(160, 160, 160)']);
        }
        assert.equal(await page.locator('#workspaceCurrentNotation, #nextNumericalRewrite').count(), 0);
        assert.equal(await workspace.locator('.workspace-playback-arrow').count(), 2);
        const cells = [originalNotation, originalExploded, currentNotation, currentOutline, goalNotation, goalExploded];
        const cellBoxes = () => Promise.all(cells.map(cell => cell.boundingBox()));
        const initialBoxes = await cellBoxes();
        const [original, originalPicture, conventional, exploded, goal, goalPicture] = initialBoxes;
        const close = (a, b) => assert(Math.abs(a - b) < 2, `Expected ${a} to be close to ${b}`);
        close(conventional.x, exploded.x);
        close(exploded.y - conventional.y - conventional.height, 12);
        assert(conventional.y > 40 && conventional.y < 80);
        assert(originalPicture.y + originalPicture.height < 0 && original.y + original.height < 0);
        assert(goal.y > 800 && goalPicture.y > 800);
        assert.equal(await rewrites.evaluate(node => getComputedStyle(node).pointerEvents), 'none');

        await rewriteCards.first().waitFor({ state: 'attached' });
        const firstCard = await rewriteCards.first().elementHandle();
        const cardParts = await firstCard.evaluate(card => Array.from(card.children, part =>
            part.textContent.trim().replace(/\s+/g, '')));
        assert.deepEqual(cardParts, ['2*3', '↓', '6']);
        const baseFont = await workspace.locator(':scope > text').first().evaluate(text =>
            parseFloat(getComputedStyle(text).fontSize));
        const cardStyle = await firstCard.evaluate(card => {
            const animation = card.getAnimations()[0];
            animation.pause();
            animation.currentTime = 0;
            const style = getComputedStyle(card);
            return { opacity: Number(style.opacity), text: style.color, background: style.backgroundColor,
                font: parseFloat(style.fontSize), duration: animation.effect.getTiming().duration };
        });
        const { background: cardColor, ...style } = cardStyle;
        assert.deepEqual(style, { opacity: 1, text: 'rgb(255, 255, 255)',
            font: baseFont, duration: 5000 });
        const colorChannels = cardColor.match(/\d+/g).map(Number);
        assert(Math.min(...colorChannels) >= 128 && Math.max(...colorChannels) > Math.min(...colorChannels));
        const initialCardBox = await firstCard.boundingBox();
        close(await firstCard.evaluate(card => {
            card.getAnimations()[0].currentTime = 2500;
            return Number(getComputedStyle(card).opacity);
        }) * 100, 50);
        assert.deepEqual(await firstCard.boundingBox(), initialCardBox);
        assert(await assertCardsFit());
        const overlappingCards = await page.evaluate(() => {
            const background = document.querySelector('#workspaceRewriteBackground');
            const count = background.children.length;
            const savedRandom = Math.random;
            let draw = 0;
            Math.random = () => {
                const index = draw++;
                return index === 3 ? 0.1 : index === 7 ? 0.65 : 0.999999;
            };
            try {
                testEA.fillCards();
                testEA.fillCards();
                return [...background.children].slice(count)
                    .map(card => ({ bounds: card.getBoundingClientRect().toJSON(), color: card.style.backgroundColor }));
            } finally {
                Math.random = savedRandom;
            }
        });
        assert.equal(overlappingCards.length, 2);
        assert.deepEqual(overlappingCards[0].bounds, overlappingCards[1].bounds, 'Two cards can share the same position');
        assert.notEqual(overlappingCards[0].color, overlappingCards[1].color);
        assert(await assertCardsFit());

        const drag = async (x, y, dx, dy) => {
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 5 });
            await page.mouse.up();
        };
        await drag(conventional.x + 10, conventional.y + 10, 40, 25);
        (await cellBoxes()).forEach((box, index) => {
            close(box.x - initialBoxes[index].x, 40);
            close(box.y - initialBoxes[index].y, 25);
        });
        assert.deepEqual(await firstCard.boundingBox(), initialCardBox);
        await page.locator('[data-workspace-action=zoomIn]').click();
        (await cellBoxes()).forEach((box, index) => assert(box.width > initialBoxes[index].width));
        assert.deepEqual(await firstCard.boundingBox(), initialCardBox);
        assert.equal(await firstCard.evaluate(card => parseFloat(getComputedStyle(card).fontSize)), baseFont);
        await page.waitForFunction(font => [...document.querySelectorAll('.workspace-rewrite-card')]
            .some(card => parseFloat(card.style.fontSize) > font), baseFont);
        await firstCard.evaluate(card => card.getAnimations()[0].finish());
        await page.waitForFunction(card => !card.isConnected, firstCard);
        assert(await assertCardsFit());
        await resetView();

        const panVertically = async offset => {
            while (Math.abs(offset) > 1) {
                const step = Math.max(-360, Math.min(360, offset));
                await drag(35, step > 0 ? 120 : 510, 0, step);
                offset -= step;
            }
        };
        await panVertically(70 - original.y);
        assert((await originalNotation.boundingBox()).y >= 65);
        assert((await originalExploded.boundingBox()).y < 430);
        await resetView();
        await panVertically(70 - goal.y);
        assert((await goalNotation.boundingBox()).y >= 65);
        assert((await goalExploded.boundingBox()).y < 430);
        await resetView();
        close((await currentNotation.boundingBox()).y, conventional.y);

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
        const unusedWeight = (await rewriteWeights())[0];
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
        assert((await rewriteWeights())[0] > 0 && (await rewriteWeights())[0] < unusedWeight);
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
        assert.equal((await rewriteWeights())[0], unusedWeight);
        // The exploded expression remains selectable in the working view.
        const expanded = '(((2)*(2))+(1))';
        await open({ s: '(5)', r: [['(5)', expanded]], g: expanded });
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
        // Later recorded rewrites can be used first, and undo restores the exact set of used steps.
        await open({ s: '((2)+(3)+(4)+(5))',
            r: [['((2)+(3))', '(5)'], ['((4)+(5))', '(9)'], ['((5)+(9))', '(14)']], g: '(14)' });
        const weights = await rewriteWeights();
        assert(weights[0] > weights[1] && weights[1] > weights[2] && weights[2] > 0);
        await select([], 2, 3); await numerical();
        assert.deepEqual((await state()).used, [1]);
        assert.equal((await rewriteWeights())[1], 1);
        await page.evaluate(() => testEA.undoExpressionStep());
        assert.deepEqual((await state()).used, []);
        assert.deepEqual(await rewriteWeights(), weights);
        await numerical();
        await select([], 0, 1); await numerical();
        assert.deepEqual((await state()).used, [1, 0]);
        await select([], 0, 1); await numerical();
        assert.equal((await state()).complete, true);
        // A recorded pair can be used again without counting as another recorded step.
        await open({ ...repeated, r: [repeated.r[0]] });
        await select([1]); await numerical();
        await select([0]); await numerical();
        assert.deepEqual((await state()).used, [0]);
        assert.equal((await state()).complete, true);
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
        assert.equal(await rewrites.isVisible(), false);
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('commuteTerms')); await settled();
        assert.equal((await state()).complete, true);
        // Optional initial construction is free of guided clicks and matches the start.
        await open(repeated, true);
        assert.equal((await state()).building, true);
        assert.match(await originalNotation.textContent(), /Starting expression/);
        assert.equal((await rewriteWeights()).length, 2);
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
        await select([0]);
        await numerical();
        assert.equal((await state()).stage, 'numericalChoices', 'Multiple matches offer a choice without opening the builder');
        const choices = page.locator('[data-action="chooseNumericalRewrite"]');
        assert.equal(await choices.count(), 2);
        await choices.first().click();
        assert.deepEqual((await state()).used, [0]);
        for (const [i, { path, button }] of insertions.entries()) {
            if (i === 0) continue;
            await select(path);
            await page.locator(`[data-contextual-rule-pair="${button}"]`).click();
            assert.equal((await state()).stage, 'idle');
            assert.equal((await state()).index, i + 1);
            assert.equal((await rewriteWeights()).length, insertions.length);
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
        // A phone pinch scales the workspace while placed cards keep their size and position.
        await page.setViewportSize({ width: 390, height: 844 });
        await open(distribution);
        await rewriteCards.first().waitFor({ state: 'attached' });
        const mobileCard = await rewriteCards.first().elementHandle();
        const mobileBox = await mobileCard.boundingBox();
        const mobileFont = await mobileCard.evaluate(card => parseFloat(card.style.fontSize));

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

        assert.deepEqual(await mobileCard.boundingBox(), mobileBox);
        assert.equal(await mobileCard.evaluate(card => parseFloat(card.style.fontSize)), mobileFont);
        await page.setViewportSize({ width: 300, height: 540 });
        await page.waitForFunction(() => [...document.querySelectorAll('.workspace-rewrite-card')].every(card => {
            const rect = card.getBoundingClientRect();
            return rect.right <= innerWidth && rect.bottom <= innerHeight;
        }));
        assert(await assertCardsFit());

        const operand = '1' + '0'.repeat(32);
        const total = '2' + '0'.repeat(32);
        const sum = `((${operand})+(${operand}))`;
        await open({ s: sum, r: [[sum, `(${total})`]], g: `(${total})` });
        await page.evaluate(() => testEA.fillCards());
        assert.equal(await rewriteCards.count(), 0, 'A card wider than the screen waits for more space');
        await open({ s: sum, r: [[sum, `(${total})`], ['((2)+(3))', '(5)']], g: `(${total})` });
        const fittingIndex = await page.evaluate(() => {
            const savedRandom = Math.random;
            Math.random = () => 0;
            try {
                testEA.fillCards();
                return document.querySelector('#workspaceRewriteBackground').lastElementChild?.dataset.rewriteIndex;
            } finally {
                Math.random = savedRandom;
            }
        });
        assert.equal(fittingIndex, '1', 'The same tick can choose a substitute card that fits');
        assert(await assertCardsFit());
        assert.equal(await page.locator('#expressionWorkspaceSvg').evaluate(svg => [...svg.querySelectorAll('*')].some(el => [...el.attributes].some(a => /NaN|Infinity/.test(a.value)))), false);
        assert.deepEqual(errors, []);
        console.log('Browser playback: playback timeline, fading cards with fixed size and bounds, weighted reusable substitutions, Undo, legacy recordings, distribution and factoring passed.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
