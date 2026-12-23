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
            get matching() {
                if (!rewriteMatchingRun) return null;
                const buttons = [...rewriteMatchingCards.children];
                return { busy: rewriteMatchingRun.busy, view: { ...rewriteMatchingRun.view },
                    pairs: [...rewriteMatchingRun.remaining].map(({ before, after }) => ({
                    from: before.key, to: after.key, before: buttons.indexOf(before.button), after: buttons.indexOf(after.button)
                })) };
            },
            select(path, firstPart, lastPart) {
                const node = nodeAtPath(expressionRoot, path);
                selectWorkspaceTarget({ node, firstPart, lastPart });
            },
            getChoices: getPrescribedNumericalRewriteChoices,
            performBuilderAction, activateTool, undoExpressionStep, getCurrentMoveHistory,
            getAnimation: () => uiState.distributionAnimation,
            getZoom: () => workspaceZoom,
            getHighlightColors: () => uiState.previewColors,
            restart: resetCurrentRun,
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
        await page.context().route('**/exploded-algebra-tool.js*', route => route.fulfill({ contentType: 'application/javascript', body: instrumented }));
        // External notation styling is optional; make offline checks deterministic.
        await page.context().route('https://**', route => route.abort());
        const matchingStage = page.locator('#rewriteMatchingStage');
        const matchingCards = matchingStage.locator('.rewrite-matching-card');
        const matchingStatus = page.locator('#rewriteMatchingStatus');
        const matchingState = () => page.evaluate(() => testEA.matching);
        const matchingSettled = () => page.waitForFunction(() => !testEA.matching?.busy);
        const clickMatchingCard = async index => {
            const card = matchingCards.nth(index);
            await matchingStage.focus();
            await card.focus();
            await card.click();
        };
        const completeMatching = async () => {
            for (let run = await matchingState(); run; run = await matchingState()) {
                const { before, after } = run.pairs[0];
                await clickMatchingCard(before);
                await clickMatchingCard(after);
                await matchingSettled();
            }
        };
        const open = async (data, override, match = true) => {
            const recording = typeof data === 'string' ? data : codec.encodeExercise(data);
            await page.goto(`${url}?moves=${recording}${override === undefined ? '' : '&build=' + override}`);
            await page.waitForFunction(() => !!window.testEA?.state.data);
            assert.deepEqual(errors, []);
            if (match) await completeMatching();
        };
        const select = (p, first = 0, last = first) => page.evaluate(([p, f, l]) => testEA.select(p, f, l), [p, first, last]);
        const state = () => page.evaluate(() => testEA.state);
        const clickRewriteCard = async card => {
            const bounds = await card.boundingBox();
            await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        };
        const numerical = async (source = 'card') => {
            if ((await state()).mode === 'free') {
                await page.locator('[data-contextual-manual-rewrite]').click();
                return;
            }
            if (source === 'pencil') {
                await page.locator('[data-contextual-manual-rewrite]').click();
            } else if (await nextCard.count()) {
                await clickRewriteCard(nextCard);
            }
            if (await workspace.getAttribute('data-rewrite-phase')) {
                await page.waitForFunction(() => !document.querySelector('#expressionWorkspaceSvg[data-rewrite-phase]'));
            }
        };
        const settled = () => page.waitForFunction(() => testEA.state.stage === 'idle' &&
            !document.querySelector('#expressionWorkspaceSvg[data-tool-transition]'));
        const distribution = { s: '((2)*((3)+(x)))', r: [['((2)*(3))', '(6)']], g: '(((2)*(x))+(6))' };
        const matchingExercise = {
            s: '((4)+(1)+(1))',
            r: [
                ['(4)', '((2)+(2))'],
                ['(1)', '((2)*((1)/(2)))'],
                ['(1)', '((3)*((1)/(3)))'],
                ['((2)*(2))', '((3)+(1))'],
                ['((9)+(1))', '(10)'],
                ['((4)+(2))', '(6)'],
                ['((2)+(4))', '(6)'],
                ['(7)', '((6)+(1))']
            ],
            g: '(6)'
        };
        const assertMatchingLayout = async () => {
            const { pairs } = await matchingState();
            const boxes = await matchingCards.evaluateAll(cards => cards.map(card => {
                const box = card.getBoundingClientRect();
                const svg = card.querySelector('svg');
                const { width, height } = svg.getBoundingClientRect();
                return { left: box.left, right: box.right, width, height,
                    nativeWidth: svg.viewBox.baseVal.width, nativeHeight: svg.viewBox.baseVal.height };
            }));
            for (const { before, after } of pairs) {
                assert(Math.abs(before - after + 1) / 2 <= 3, 'Intended cards stay within three rows');
            }
            const leftEdge = Math.max(...boxes.filter((_, i) => i % 2 === 0).map(box => box.right));
            const rightEdge = Math.min(...boxes.filter((_, i) => i % 2 === 1).map(box => box.left));
            assert(leftEdge < rightEdge, 'Matching columns stay separate');
            for (const box of boxes) {
                assert(Math.abs(box.width - box.nativeWidth) < 0.1, 'Each card keeps its full width at 100% zoom');
                assert(Math.abs(box.height - box.nativeHeight) < 0.1, 'Each card keeps its full height at 100% zoom');
            }
        };
        await page.setViewportSize({ width: 390, height: 640 });
        await open(matchingExercise, undefined, false);
        assert.equal(await matchingStage.isVisible(), true);
        assert.equal(await page.locator('.app-container').evaluate(element => element.inert), true);
        assert.equal(await matchingCards.count(), 16);
        assert.equal(await matchingStage.locator('h1, header, .rewrite-matching-columns').count(), 0);
        assert.equal(await matchingStatus.textContent(), '');
        assert.equal(await page.locator('body > .page-last-updated').isVisible(), false);
        await assertMatchingLayout();
        const matchingViewport = page.locator('#rewriteMatchingViewport');
        const viewport = await matchingViewport.boundingBox();
        const initialView = (await matchingState()).view;
        const cardBox = await matchingCards.first().boundingBox();
        const cardX = cardBox.x + cardBox.width / 2;
        const cardY = cardBox.y + cardBox.height / 2;
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.mouse.move(cardX, cardY);
        await page.mouse.down();
        await page.mouse.move(cardX + 24, cardY - 38, { steps: 4 });
        await page.mouse.up();
        const panned = (await matchingState()).view;
        assert.equal(panned.x, initialView.x + 24);
        assert.equal(panned.y, initialView.y - 38);
        assert.equal(await matchingStage.locator('[aria-pressed="true"]').count(), 0, 'Dragging from a card does not select it');
        await page.mouse.move(195, viewport.y + 140);
        await page.mouse.wheel(0, -100);
        await page.waitForFunction(() => testEA.matching.view.zoom > 1);
        const wheelZoom = (await matchingState()).view;
        assert.equal(wheelZoom.zoom, 1.25);
        assert.equal((195 - wheelZoom.x) / wheelZoom.zoom, 195 - panned.x);
        assert(Math.abs((140 - wheelZoom.y) / wheelZoom.zoom - (140 - panned.y)) < 1);

        const matchingTouch = await page.context().newCDPSession(page);
        await matchingTouch.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
        const pinch = (type, points) => matchingTouch.send('Input.dispatchTouchEvent', {
            type, touchPoints: points.map(({ x, y, id }) => ({ x, y: viewport.y + y, id }))
        });
        await pinch('touchStart', [{ id: 0, x: 145, y: 140 }, { id: 1, x: 245, y: 140 }]);
        await pinch('touchMove', [{ id: 0, x: 95, y: 140 }, { id: 1, x: 295, y: 140 }]);
        await pinch('touchEnd', []);
        const pinched = (await matchingState()).view;
        assert.equal(pinched.zoom, 2.5);
        assert.equal((195 - pinched.x) / pinched.zoom, 195 - panned.x);
        assert.equal(await matchingStage.locator('[aria-pressed="true"]').count(), 0, 'Pinching does not activate a card');
        const tappedCard = matchingCards.first();
        await matchingStage.focus();
        await tappedCard.focus();
        const tapBox = await tappedCard.boundingBox();
        assert(await tappedCard.evaluate(button => {
            const box = button.getBoundingClientRect();
            return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), 'Keyboard focus reveals a card after zooming');
        await pinch('touchStart', [{ id: 0, x: tapBox.x + tapBox.width / 2, y: tapBox.y + tapBox.height / 2 - viewport.y }]);
        await pinch('touchEnd', []);
        assert.equal(await tappedCard.getAttribute('aria-pressed'), 'true');
        await matchingTouch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
        await matchingTouch.detach();
        const zoomedPair = (await matchingState()).pairs.find(pair => pair.before === 0);
        await clickMatchingCard(zoomedPair.after);
        await matchingSettled();
        assert.equal(await matchingCards.count(), 14);
        assert.equal((await matchingState()).view.zoom, 2.5, 'Matching keeps the current zoom');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await open(matchingExercise, undefined, false);
        const { pairs } = await matchingState();
        const oneToTwo = pairs.find(pair => pair.from === '(1)' && pair.to.includes('(2)'));
        const oneToThree = pairs.find(pair => pair.from === '(1)' && pair !== oneToTwo);
        const four = pairs.find(pair => pair.from === '(4)');
        const otherFour = pairs.find(pair => pair.from === '((2)*(2))');
        await matchingCards.nth(four.before).press('Space');
        assert.equal(await matchingCards.nth(four.before).getAttribute('aria-pressed'), 'true');
        await clickMatchingCard(oneToTwo.after);
        assert.match(await matchingStatus.textContent(), /different values/);
        await clickMatchingCard(otherFour.after);
        assert.match(await matchingStatus.textContent(), /Equivalent/);
        assert.equal(await matchingCards.count(), 16);
        await page.keyboard.press('Escape');
        assert.equal(await matchingStatus.textContent(), '');
        assert.equal(await matchingCards.nth(four.before).getAttribute('aria-pressed'), 'false');

        // Either copy of a repeated before or after card should consume one valid pair.
        await clickMatchingCard(oneToThree.after);
        await clickMatchingCard(oneToTwo.before);
        assert.equal(await matchingStage.locator('[data-match-feedback="matched"]').count(), 2);
        await matchingSettled();
        assert.equal(await matchingCards.count(), 14);
        assert.equal(await matchingStatus.textContent(), '');
        await assertMatchingLayout();
        const sixes = (await matchingState()).pairs.filter(pair => pair.to === '(6)');
        await clickMatchingCard(sixes[0].before);
        await clickMatchingCard(sixes[1].after);
        await matchingSettled();
        assert.equal(await matchingCards.count(), 12);
        await assertMatchingLayout();
        await completeMatching();
        assert.equal(await matchingStage.isVisible(), false);
        assert.equal(await page.locator('body > .page-last-updated').isVisible(), true);
        assert.equal(await page.locator('.app-container').evaluate(element => element.inert), false);
        assert.deepEqual(await page.locator('#expressionWorkspaceSvg').evaluate(svg =>
            [svg === document.activeElement, getComputedStyle(svg).outlineStyle]), [true, 'none']);
        assert.equal(await page.evaluate(() => testEA.getZoom()), 1, 'Matching-stage gestures do not change playback zoom');
        assert.equal((await state()).text, matchingExercise.s);
        assert.equal((await state()).index, 0);
        assert.deepEqual((await state()).data.r, matchingExercise.r);

        const tall = `(${Array(12).fill('(2)').join('+')})`;
        const wide = `(${Array(12).fill('(2)').join('*')})`;
        await open({ s: '(0)', r: [[tall, '(24)'], ['(24)', tall], [wide, '(4096)'], ['(4096)', wide]], g: '(0)' },
            undefined, false);
        await assertMatchingLayout();
        const board = page.locator('#rewriteMatchingBoard');
        assert((await board.boundingBox()).width > viewport.width, 'The board expands past the viewport for wide cards');
        const widePair = (await matchingState()).pairs.find(pair => pair.to === wide);
        await clickMatchingCard(widePair.before);
        await clickMatchingCard(widePair.after);
        await matchingSettled();
        assert.equal(await matchingCards.count(), 6);
        await assertMatchingLayout();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await completeMatching();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.setViewportSize({ width: 1100, height: 800 });
        await open(distribution);
        assert.equal((await state()).mode, 'playback');
        assert.equal(await page.locator('.demo-selection-outline, .demo-highlight').count(), 0);
        const workspace = page.locator('#expressionWorkspaceSvg');
        const cards = workspace.locator('[data-rewrite-index]');
        const usedCards = workspace.locator('[data-rewrite-group="used"] .workspace-rewrite-card');
        const remainingCards = workspace.locator('[data-rewrite-group="remaining"] .workspace-rewrite-card');
        const nextCard = remainingCards.first();
        const cardIndices = (group = cards) => group.evaluateAll(elements =>
            elements.map(card => Number(card.dataset.rewriteIndex)));
        const assertExplodedOnly = async () => assert.equal(await workspace.locator('foreignObject, [data-workspace-notation]').count(), 0);
        const currentOutline = workspace.locator(':scope > rect[stroke="#444444"]');
        const menuToggle = page.locator('#workspaceToolbar #workspaceUtilityMenuToggle');
        const menu = page.locator('#workspaceUtilityMenuItems');
        const openAsExercise = async () => {
            await menuToggle.click();
            const [exercise] = await Promise.all([
                page.context().waitForEvent('page'),
                menu.getByRole('menuitem', { name: 'Open as an Exercise', exact: true }).click()
            ]);
            try {
                await exercise.waitForURL(exerciseUrl => exerciseUrl.searchParams.has('moves'));
                await exercise.waitForFunction(() => !!window.testEA?.state.data);
                assert.equal(await exercise.evaluate(() => window.opener), null);
                return new URL(exercise.url());
            } finally {
                await exercise.close();
            }
        };
        const chooseZoom = async percentage => {
            await menuToggle.click();
            await menu.getByRole('menuitem', { name: 'Zoom', exact: true }).click();
            await menu.getByRole('menuitem', { name: percentage + '%', exact: true }).click();
        };
        const resetView = () => chooseZoom(100);
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['2', '3', 'x']);
        assert.equal(await page.locator('#svgContainer').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(216, 205, 185)');
        const currentBackground = workspace.locator(':scope > rect[fill="#ffffff"]');
        const rectDimensions = rect => rect.evaluate(element =>
            ['x', 'y', 'width', 'height'].map(attribute => element.getAttribute(attribute)));
        const assertOpaqueCurrentBox = async () => {
            assert.deepEqual(await rectDimensions(currentBackground), await rectDimensions(currentOutline));
            assert.equal(await currentBackground.evaluate(rect =>
                rect.getAttribute('opacity') === null &&
                !!(rect.compareDocumentPosition(rect.parentNode.querySelector(':scope > text')) & Node.DOCUMENT_POSITION_FOLLOWING)), true,
                'The current expression has an opaque background behind its notation');
        };
        await assertOpaqueCurrentBox();
        assert.equal(await workspace.locator('rect[fill="white"]').count(), 0,
            'The operators have no white rectangular backings');
        assert((await workspace.locator('.workspace-rewrite-card-face').evaluateAll(faces =>
            faces.every(face => getComputedStyle(face).fill === 'none'))), 'Playback card faces are transparent');
        const originalBox = workspace.locator('[data-workspace-exploded="original"] > .workspace-playback-endpoint-face');
        const destinationBox = workspace.locator('[data-workspace-exploded="goal"] > .workspace-playback-endpoint-face');
        assert.equal(await workspace.locator('.workspace-playback-arrow').count(), 0);
        for (const endpoint of [originalBox, destinationBox]) {
            assert.equal(await endpoint.evaluate(rect => getComputedStyle(rect).fill), 'none');
            assert.equal(await endpoint.getAttribute('rx'), null);
        }
        assert.deepEqual((await rectDimensions(originalBox)).slice(2), (await rectDimensions(currentOutline)).slice(2));
        assert.notEqual(await destinationBox.getAttribute('width'), await destinationBox.getAttribute('height'),
            'The Destination box fits the expression and its label');
        await assertExplodedOnly();
        assert.equal(await page.locator('#workspaceRewriteBackground, #nextNumericalRewrite').count(), 0);
        assert.deepEqual(await cardIndices(), [0]);
        assert.deepEqual(await nextCard.locator('[data-rewrite-side="before"] text').allTextContents(), ['2', '3']);
        assert.deepEqual(await nextCard.locator('[data-rewrite-side="after"] text').allTextContents(), ['6']);
        assert.equal(await page.locator('.manual-rewrite-icon').count(), 1);
        assert.equal(await workspace.locator('.manual-rewrite-icon, .manual-rewrite-pencil').count(), 0);
        assert.equal(await nextCard.locator('.workspace-rewrite-arrow').count(), 0);
        const beforeBox = nextCard.locator('[data-rewrite-side="before"] > rect');
        const afterBox = nextCard.locator('[data-rewrite-side="after"] > rect');
        assert.equal(await beforeBox.getAttribute('rx'), '6');
        assert.equal(await afterBox.getAttribute('rx'), '6');
        const beforeCard = await beforeBox.boundingBox();
        const afterCard = await afterBox.boundingBox();
        assert(beforeCard.x + beforeCard.width < afterCard.x);
        const cells = [currentOutline, cards.first()];
        const cellBoxes = () => Promise.all(cells.map(cell => cell.boundingBox()));
        const initialBoxes = await cellBoxes();
        const [exploded, card] = initialBoxes;
        const close = (a, b) => assert(Math.abs(a - b) < 2, `Expected ${a} to be close to ${b}`);
        const assertCurrentPosition = async before => {
            const current = await currentOutline.boundingBox();
            close(current.x, before.x);
            close(current.y, before.y);
        };
        const assertDiagonalOrder = async (list, mirrored = false) => {
            const boxes = await Promise.all((await list.all()).map(card => card.boundingBox()));
            for (let i = 1; i < boxes.length; i++) {
                const [upper, lower] = mirrored ? [boxes[i], boxes[i - 1]] : [boxes[i - 1], boxes[i]];
                assert(lower.y > upper.y + upper.height);
                assert(boxes[i].x > boxes[i - 1].x + boxes[i - 1].width);
            }
        };
        const assertPlaybackLayout = async () => {
            const current = await currentOutline.boundingBox();
            const leftmost = await usedCards.count() ? await usedCards.first().boundingBox() : current;
            const rightmost = await remainingCards.count() ? await remainingCards.last().boundingBox() : current;
            const original = await originalBox.boundingBox();
            const destination = await destinationBox.boundingBox();
            assert(original.x + original.width < leftmost.x);
            assert(destination.x > rightmost.x + rightmost.width);
            if (await usedCards.count()) {
                assert(original.y + original.height < leftmost.y);
                const latest = await usedCards.last().boundingBox();
                assert(latest.x + latest.width < current.x);
                assert(latest.y + latest.height < current.y);
            } else {
                assert(original.y + original.height < current.y);
            }
            if (await nextCard.count()) {
                assert(destination.y + destination.height < rightmost.y);
                const next = await nextCard.boundingBox();
                assert(next.x > current.x + current.width);
                assert(next.y + next.height < current.y);
            } else {
                assert(destination.y + destination.height < current.y);
            }
            await assertDiagonalOrder(usedCards);
            await assertDiagonalOrder(remainingCards, true);
        };
        await assertPlaybackLayout();
        const assertDefaultPosition = async () => {
            const current = await currentOutline.boundingBox();
            const tools = await page.locator('#bottomControlsPanel').boundingBox();
            close(current.x + current.width / 2, page.viewportSize().width / 2);
            close(current.y + current.height, tools.y - 20);
        };
        await assertDefaultPosition();

        const drag = async (x, y, dx, dy) => {
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 5 });
            await page.waitForTimeout(110);
            await page.mouse.up();
        };
        await drag(card.x + 10, card.y + 10, 40, 25);
        (await cellBoxes()).forEach((box, index) => {
            close(box.x - initialBoxes[index].x, 40);
            close(box.y - initialBoxes[index].y, 25);
        });
        await page.mouse.move(500, 350);
        await page.mouse.wheel(0, -100);
        await page.waitForFunction(() => testEA.getZoom() > 1);
        (await cellBoxes()).forEach((box, index) => assert(box.width > initialBoxes[index].width));
        await page.mouse.wheel(0, 100);
        await page.waitForFunction(() => Math.abs(testEA.getZoom() - 1) < 0.001);
        for (const percentage of [50, 75, 150, 200, 100]) {
            await chooseZoom(percentage);
            assert.equal(await page.evaluate(() => testEA.getZoom()), percentage / 100);
            const current = await currentOutline.boundingBox();
            close(current.width, exploded.width * percentage / 100);
            await assertDefaultPosition();
        }

        close((await currentOutline.boundingBox()).x, exploded.x);
        const touchSession = await page.context().newCDPSession(page);
        await touchSession.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 620, y: 430 }] });
        for (const x of [570, 520]) {
            await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 430 }] });
        }
        const beforeRelease = (await currentOutline.boundingBox()).x;
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(x =>
            document.querySelector('#expressionWorkspaceSvg > rect[stroke="#444444"]').getBoundingClientRect().x < x - 15,
            beforeRelease);
        await resetView();
        await page.waitForTimeout(100);
        close((await currentOutline.boundingBox()).x, exploded.x);
        await touchSession.send('Emulation.setTouchEmulationEnabled', { enabled: false });
        await touchSession.detach();

        await menuToggle.click();
        const menuBox = await menu.boundingBox();
        assert(menuBox.y + menuBox.height < (await menuToggle.boundingBox()).y, 'The menu opens above the bottom toolbar');
        await page.getByRole('menuitem', { name: 'Playback…' }).click();
        assert.equal(await page.locator('#openExerciseDialog').isVisible(), true);
        await page.keyboard.press('Escape');

        const palette = page.locator('#bottomControlsPanel');
        const assertSquareCells = async (rows = 3) => {
            const box = await palette.locator('.palette-content').boundingBox();
            const cell = box.width / 7;
            close(box.height / rows, cell);
            const panel = await palette.boundingBox();
            close(panel.y, box.y);
            close(panel.height, box.height);
            close(panel.y + panel.height, page.viewportSize().height);
            assert.equal(await palette.locator('[data-palette-handle]').count(), 2);
            for (const [action, x] of [['resize-left', box.x - cell], ['resize-right', box.x + box.width]]) {
                const handle = await palette.locator(`[data-palette-handle="${action}"]`).boundingBox();
                close(handle.x, x);
                close(handle.width, cell);
                close(handle.y, box.y);
                close(handle.height, box.height);
            }
            return box;
        };
        const content = await assertSquareCells();
        const cell = content.width / 7;
        const assertCells = async (selector, row, column, rows = 1, columns = 1) => {
            const box = await palette.locator(selector).boundingBox();
            close(box.x, content.x + (column - 1) * cell);
            close(box.y, content.y + (row - 1) * cell);
            close(box.width, columns * cell);
            close(box.height, rows * cell);
        };
        await assertCells('[data-contextual-commute="commuteTerms"]', 1, 1, 2);
        await assertCells('[data-contextual-rule-pair="additive-identity"]', 1, 2, 2);
        await assertCells('[data-contextual-commute="commuteFactors"]', 1, 3, 1, 2);
        await assertCells('[data-contextual-rule-pair="multiplicative-identity"]', 2, 3, 1, 2);
        await assertCells('[data-contextual-rule-pair="inverse"]', 1, 5, 2);
        await assertCells('[data-contextual-rule-pair="double-inverse"]', 1, 6, 2);
        await assertCells('[data-contextual-rule-pair="distribute-left"]', 3, 1, 1, 2);
        await assertCells('[data-contextual-rule-pair="distribute-right"]', 3, 3, 1, 2);
        await assertCells('[data-contextual-manual-rewrite]', 3, 5, 1, 2);
        await assertCells('#workspaceUtilityMenu', 1, 7);
        await assertCells('#workspaceToolbar > [data-workspace-action="undoExpression"]', 2, 7, 2);
        for (const [selector, vertical] of [
            ['[data-contextual-commute="commuteTerms"]', true],
            ['[data-contextual-rule-pair="additive-identity"]', true],
            ['[data-contextual-commute="commuteFactors"]', false],
            ['[data-contextual-rule-pair="multiplicative-identity"]', false]
        ]) {
            const button = palette.locator(selector);
            const box = await button.boundingBox();
            for (const [index, fraction] of [[0, 1 / 3], [1, 2 / 3]]) {
                const icon = await button.locator('.rule-icon-cell').nth(index).boundingBox();
                close(icon.x + icon.width / 2, box.x + box.width * (vertical ? 0.5 : fraction));
                close(icon.y + icon.height / 2, box.y + box.height * (vertical ? fraction : 0.5));
            }
        }
        const inverseButton = palette.locator('[data-contextual-rule-pair="inverse"]');
        const inverseBox = await inverseButton.boundingBox();
        const inverseIcon = inverseButton.locator('.inverse-branch-icon');
        const [numerator, bar, branch, dot] = await inverseIcon.evaluate(svg => {
            const toScreen = element => {
                const bounds = element.getBBox();
                const matrix = element.getScreenCTM();
                return [
                    new DOMPoint(bounds.x, bounds.y).matrixTransform(matrix),
                    new DOMPoint(bounds.x + bounds.width, bounds.y + bounds.height).matrixTransform(matrix)
                ].map(({ x, y }) => ({ x, y }));
            };
            return Array.from(svg.children, toScreen);
        });
        close((numerator[0].x + numerator[1].x) / 2, inverseBox.x + inverseBox.width / 2);
        close((numerator[0].y + numerator[1].y) / 2, inverseBox.y + inverseBox.height * 5 / 24);
        close(bar[0].x, inverseBox.x + inverseBox.width / 3);
        close(bar[1].x, inverseBox.x + inverseBox.width * 2 / 3);
        close(bar[0].y, inverseBox.y + inverseBox.height * 3 / 8);
        close(branch[0].y, inverseBox.y + inverseBox.height / 2);
        close(branch[1].y, inverseBox.y + inverseBox.height * 7 / 8);
        close((dot[0].y + dot[1].y) / 2, branch[1].y);
        for (const [selector, column] of [
            ['[data-contextual-rule-pair="distribute-left"]', 1],
            ['[data-contextual-rule-pair="distribute-right"]', 3]
        ]) {
            await assertCells(`${selector} > .rule-icon-cell:first-child`, 3, column);
            await assertCells(`${selector} > .rule-icon-cell:nth-child(2)`, 3, column + 1);
        }
        for (const removed of ['additive-inverse', 'multiplicative-inverse', 'zero-product']) {
            assert.equal(await palette.locator(`[data-contextual-rule-pair="${removed}"]`).count(), 0);
        }
        const timestamp = await page.locator('.page-last-updated').boundingBox();
        const paletteBox = await palette.boundingBox();
        assert(timestamp.x + timestamp.width > 1070);
        assert(timestamp.y + timestamp.height <= paletteBox.y, 'The timestamp sits above the toolbar');
        const dragHandle = async (action, dx, dy = 0) => {
            const handle = await palette.locator(`[data-palette-handle="${action}"]`).boundingBox();
            const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
            assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.dataset.paletteHandle, [x, y]), action);
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 5 });
            await page.mouse.up();
            return palette.boundingBox();
        };
        const originalPalette = await palette.boundingBox();
        const fromLeft = await dragHandle('resize-left', -70);
        close(fromLeft.x, originalPalette.x - 70);
        close(fromLeft.x + fromLeft.width, originalPalette.x + originalPalette.width);
        close(fromLeft.y + fromLeft.height, originalPalette.y + originalPalette.height);
        await assertSquareCells();
        const moved = await dragHandle('resize-right', -70, -20);
        close(moved.x, fromLeft.x);
        close(moved.y, originalPalette.y);
        close(moved.width, originalPalette.width);
        close(moved.height, originalPalette.height);
        const fromRight = await dragHandle('resize-right', 45);
        close(fromRight.x, moved.x);
        close(fromRight.width, moved.width + 45);
        close(fromRight.y + fromRight.height, moved.y + moved.height);
        await assertSquareCells();
        await page.reload();
        await page.waitForFunction(() => !!window.testEA?.state.data);
        await completeMatching();
        const restored = await palette.boundingBox();
        close(restored.x, fromRight.x);
        close(restored.width, fromRight.width);
        await assertSquareCells();
        await menuToggle.click();
        const menuAfterResize = await menu.boundingBox();
        assert(menuAfterResize.y + menuAfterResize.height < (await menuToggle.boundingBox()).y,
            'The menu opens above the palette after moving and resizing');
        await page.keyboard.press('Escape');
        await page.evaluate(() => {
            window.seenPhases = [];
            const svg = document.getElementById('expressionWorkspaceSvg');
            new MutationObserver(() => {
                const name = svg.dataset.distributionPhase;
                if (name && name !== seenPhases.at(-1)?.name) seenPhases.push({ name, time: performance.now() });
            }).observe(svg, { attributes: true, attributeFilter: ['data-distribution-phase'] });
        });
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        await settled();
        const phases = await page.evaluate(() => seenPhases);
        assert.deepEqual(phases.map(phase => phase.name),
            ['highlight', 'preview', 'before-copies', 'copies', 'separated', 'alignment', 'aligned', 'fade'],
            'Small factors skip vertical expansion and still hold before and after separating');
        const [, , beforeCopies, copies, separated, alignment, aligned, fade] = phases;
        assert(copies.time - beforeCopies.time >= 250 && separated.time - copies.time >= 700);
        assert(aligned.time - alignment.time >= 875 && fade.time - aligned.time >= 300);
        assert.equal((await state()).index, 0);
        assert.equal(await usedCards.count(), 0);
        await select([0], 0, 1);
        const anchoredCurrent = await currentOutline.boundingBox();
        assert.equal(await nextCard.getAttribute('aria-disabled'), 'false');
        await page.evaluate(() => {
            const svg = document.querySelector('#expressionWorkspaceSvg');
            window.rewritePhases = [];
            new MutationObserver(() => {
                const phase = svg.dataset.rewritePhase;
                if (!phase || phase === rewritePhases.at(-1)?.phase) return;
                const slot = svg.querySelector('.workspace-rewrite-slot');
                rewritePhases.push({
                    phase, index: testEA.state.index,
                    current: [...svg.querySelectorAll(':scope > text')].map(value => value.textContent),
                    blankWidth: slot ? Number(slot.getAttribute('width')) : null
                });
            }).observe(svg, { attributes: true, attributeFilter: ['data-rewrite-phase'] });
        });
        await numerical();
        const rewritePhases = await page.evaluate(() => window.rewritePhases);
        assert.deepEqual(rewritePhases.map(({ phase, index }) => [phase, index]), [
            ['approach-before', 0], ['archive-before', 0], ['resize-blank', 0],
            ['approach-after', 0], ['archive-after', 1]
        ]);
        assert.deepEqual(rewritePhases.map(({ current }) => current),
            [['2', '3', '2', 'x'], ['2', 'x'], ['2', 'x'], ['2', 'x'], ['6', '2', 'x']],
            'Only the selected copy goes blank and the replacement stays behind when its card leaves');
        assert(rewritePhases[2].blankWidth > rewritePhases[3].blankWidth,
            'The blank finishes shrinking before the replacement approaches');
        assert.equal(rewritePhases[4].blankWidth, null);
        assert.equal((await state()).index, 1);
        assert.equal((await state()).complete, false, 'Finishing arithmetic still requires the target arrangement');
        assert.deepEqual(await cardIndices(usedCards), [0]);
        assert.equal(await remainingCards.count(), 0);
        await assertCurrentPosition(anchoredCurrent);
        await assertPlaybackLayout();
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['6', '2', 'x']);
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('commuteTerms'));
        await settled();
        assert.equal((await state()).complete, true);
        await page.waitForFunction(() => testEA.state.celebrated);
        await assertCurrentPosition(anchoredCurrent);
        await assertPlaybackLayout();
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['2', 'x', '6']);
        await page.evaluate(() => testEA.undoExpressionStep());
        assert.equal((await state()).complete, false);
        assert.equal((await state()).index, 1, 'Undoing a property move does not undo arithmetic');
        // Unwind selection events until the numerical transformation is undone.
        for (let i = 0; i < 8 && (await state()).index; i++) await page.evaluate(() => testEA.undoExpressionStep());
        assert.equal((await state()).index, 0);
        assert.equal((await state()).celebrated, false);
        assert.deepEqual(await cardIndices(), [0]);
        // The exploded expression remains selectable in the working view.
        const expanded = '(((2)*(2))+(1))';
        await open({ s: '(5)', r: [['(5)', expanded]], g: expanded });
        await chooseZoom(75);
        const assertExpansionCardSizes = async card => {
            const [before, after] = await Promise.all(['before', 'after'].map(side =>
                card.locator(`[data-rewrite-side="${side}"] > .workspace-rewrite-card-face`).boundingBox()));
            assert(before.width < after.width && before.height < after.height,
                'Each half fits its own expression');
            close(before.y + before.height / 2, after.y + after.height / 2);
            assert(before.x + before.width < after.x, 'Aligned cards have a gap between them');
        };
        const beforeExpansion = await currentOutline.boundingBox();
        await assertExpansionCardSizes(nextCard);
        await workspace.locator(':scope > text').click();
        await numerical();
        assert.equal((await state()).complete, true);
        await assertExpansionCardSizes(usedCards.first());
        await assertCurrentPosition(beforeExpansion);
        await assertPlaybackLayout();
        // Two equal sources are interchangeable occurrences; repeats remain two steps.
        const repeated = { s: '((6)+(6))', r: [['(6)', '((2)*(3))'], ['(6)', '((2)*(3))']], g: '(((2)*(3))+((2)*(3)))' };
        await open(repeated);
        await select([1]); await numerical();
        assert.equal((await state()).index, 1);
        await select([0]); await numerical();
        assert.equal((await state()).index, 2);
        assert.equal((await state()).complete, true);
        // Only the top upcoming card applies, and Undo restores its place in the list.
        const ordered = { s: '((2)+(3)+(4)+(5))',
            r: [['((2)+(3))', '(5)'], ['((4)+(5))', '(9)'], ['((5)+(9))', '(14)']], g: '(14)' };
        await open(ordered);
        assert.deepEqual(await cardIndices(remainingCards), [0, 1, 2]);
        await assertDiagonalOrder(remainingCards, true);
        const cardStrokes = await remainingCards.locator('.workspace-rewrite-card-face')
            .evaluateAll(faces => faces.map(face => getComputedStyle(face).stroke));
        assert.deepEqual(cardStrokes, Array(6).fill('rgb(125, 131, 137)'), 'Each rewrite has two outlined boxes');
        assert.equal(await nextCard.getAttribute('data-rewrite-index'), '0');
        await select([], 2, 3);
        await clickRewriteCard(remainingCards.nth(1));
        assert.equal((await state()).index, 0, 'A matching later card is unavailable');
        assert.equal((await state()).text, ordered.s);
        await page.mouse.click(600, 450);
        await select([], 0, 1);
        await numerical();
        assert.deepEqual(await cardIndices(usedCards), [0]);
        assert.deepEqual(await cardIndices(remainingCards), [1, 2]);
        assert.equal(await nextCard.getAttribute('data-rewrite-index'), '1');
        await assertPlaybackLayout();
        await assertDiagonalOrder(remainingCards, true);
        const beforeHistoryPan = await usedCards.first().boundingBox();
        await drag(550, 400, 120, 100);
        assert((await usedCards.first().boundingBox()).x > beforeHistoryPan.x, 'Panning reaches completed rewrites to the left');
        await resetView();
        close((await currentOutline.boundingBox()).y, 10);
        await assertPlaybackLayout();
        await page.evaluate(() => testEA.undoExpressionStep());
        assert.equal((await state()).index, 0);
        assert.deepEqual(await cardIndices(remainingCards), [0, 1, 2]);
        assert.equal(await usedCards.count(), 0);
        assert.equal(await nextCard.getAttribute('data-rewrite-index'), '0');
        const beforeFirst = await currentOutline.boundingBox();
        await numerical();
        await assertCurrentPosition(beforeFirst);
        await select([], 1, 2); await numerical('pencil');
        assert.deepEqual(await cardIndices(usedCards), [0, 1]);
        assert.deepEqual(await cardIndices(remainingCards), [2]);
        await assertCurrentPosition(beforeFirst);
        await drag(550, 400, 120, 100);
        const beforeLast = await currentOutline.boundingBox();
        await select([], 0, 1); await numerical();
        await assertCurrentPosition(beforeLast);
        assert.equal((await state()).complete, true);
        assert.deepEqual(await cardIndices(usedCards), [0, 1, 2]);
        assert.equal(await remainingCards.count(), 0);
        await assertPlaybackLayout();
        await assertDiagonalOrder(usedCards);
        await page.evaluate(() => testEA.restart());
        assert.equal(await matchingStage.isVisible(), true);
        assert.equal(await matchingCards.count(), 6);
        await completeMatching();
        assert.deepEqual(await cardIndices(remainingCards), [0, 1, 2]);
        // Only separately recorded duplicates can apply more than once.
        await open({ ...repeated, r: [repeated.r[0]] });
        await select([1]); await numerical();
        const afterFirst = await state();
        await select([0]); await numerical();
        assert.equal((await state()).text, afterFirst.text);
        assert.equal((await state()).index, 1);
        assert.equal((await state()).complete, false);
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
        assert.equal(await cards.count(), 0);
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('commuteTerms')); await settled();
        assert.equal((await state()).complete, true);
        await assertPlaybackLayout();
        for (const [from, to, tool, last] of [
            ['(2)', '((0)+(2))', 'insertIdentityAddZeroTop', 0],
            ['(2)', '((2)*(1))', 'insertIdentityMultiplyByOneRight', 0],
            ['((2)*(1))', '(2)', 'eliminateIdentities', 1],
            ['(2)', '((1)/((1)/(2)))', 'insertDoubleInverse', 0],
            ['(((1)/(2))*((1)/(3)))', '((1)/((2)*(3)))', 'factorProductOfInverses', 1],
            ['((1)/((2)*(3)))', '(((1)/(2))*((1)/(3)))', 'distributeInverseOverProduct', 0]
        ]) {
            await open({ s: from, r: [], g: to });
            await select([], 0, last);
            await page.evaluate(name => testEA.activateTool(name), tool);
            assert.equal(await page.locator('#expressionWorkspaceSvg[data-tool-transition]').count(), 1);
            await settled();
            assert.equal((await state()).text, to);
            assert.equal((await state()).complete, true);
            await page.evaluate(() => testEA.undoExpressionStep());
            assert.equal((await state()).text, from);
        }
        // Old build flags on links and in moves files have no effect.
        const legacyExercise = '3.1.eyJzIjoiKCg2KSuHAikpIiwicoMCW1uFAogCjgKFAigyKSooM4wCIl0slAKLApcChgKaApwCngKNAl2hAiJngwKYApkCmwKdAowCigKxAqgCjAKNAn0.fcef7451';
        for (const recording of [repeated, legacyExercise]) {
            await open(recording, 1);
            assert.equal((await state()).building, false);
            assert.equal((await state()).text, repeated.s);
            await page.evaluate(() => testEA.restart());
            assert.equal(await matchingStage.isVisible(), true);
            assert.equal((await state()).building, false);
            assert.equal((await state()).text, repeated.s);
            await completeMatching();
            await assertExplodedOnly();
        }
        await page.locator('[data-workspace-action=openExercise]').evaluate(button => button.click());
        await page.locator('#levelFileInput').setInputFiles({
            name: 'legacy-exercise.txt', mimeType: 'text/plain', buffer: Buffer.from(legacyExercise)
        });
        assert.equal(await page.locator('#openExerciseDialog input[type="checkbox"]').count(), 0);
        await page.locator('#openExerciseSubmit').click();
        await matchingStage.waitFor({ state: 'visible' });
        await completeMatching();
        assert.equal((await state()).building, false);
        assert.equal((await state()).text, repeated.s);

        // Legacy action streams migrate to the same minimal mode, with no guide.
        const button = command => ({ type: 'button', command });
        const events = [button('digit:6'), button('submit'), { type: 'position', index: 0 }, button('numericalRewrite'),
            button('digit:2'), button('prod'), button('digit:3'), button('submit')];
        for (const version of [1, 2]) {
            await open(codec.encode(events, false, version));
            assert.equal((await state()).mode, 'playback');
            assert.deepEqual((await state()).data.r, [['(6)', '((2)*(3))']]);
            const shared = await openAsExercise();
            assert.deepEqual([...shared.searchParams.keys()], ['moves']);
            assert.equal(codec.decode(shared.searchParams.get('moves')).version, 4);
            assert.deepEqual(codec.decode(shared.searchParams.get('moves')).exercise, (await state()).data);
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
            await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase === 'before-copies');
            const factorLabels = workspace.locator('text:not([data-workspace-exploded] *)').filter({ hasText: /^x$/ });
            assert.equal(await factorLabels.count(), 1);
            const movingFrame = await page.waitForFunction(() => {
                const separation = testEA.getAnimation()?.separation;
                if (!(separation > 0.18 && separation < 0.50)) return false;
                const labels = document.querySelectorAll('#expressionWorkspaceSvg text:not([data-workspace-exploded] *)');
                return Array.from(labels).filter(label => label.textContent === 'x').map(label => Number(label.getAttribute('y')));
            });
            const partlySeparated = await movingFrame.jsonValue();
            await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase === 'separated');
            const separated = await factorLabels.evaluateAll(labels => labels.map(label => Number(label.getAttribute('y'))));
            assert.equal(partlySeparated.length, 2);
            const partialGap = partlySeparated[1] - partlySeparated[0];
            assert(partialGap > 0 && partialGap < separated[1] - separated[0],
                'The copies start together and move apart before alignment');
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
            await page.waitForFunction(() => {
                const separation = testEA.getAnimation()?.separation;
                return separation > 0.18 && separation < 0.50;
            });
            assert.equal(await factorLabels.count(), 2);
            await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.factoringPhase === 'before-copies');
            assert.equal(await factorLabels.count(), 1);
            await settled();
            assert.equal((await state()).complete, true);
            assert.deepEqual(await page.evaluate(() => [...new Set(seenFactoringPhases)]),
                ['highlight', 'preview', 'aligned', 'alignment', 'separated', 'copies', 'before-copies', 'spacing', 'fade']);
        }
        // Distribution of multiple factors inside a larger product preserves context.
        await open({ s: '((9)*(2)*(x)*((3)+(4))*(8))', r: [],
            g: '((9)*(((2)*(x)*(3))+((2)*(x)*(4)))*(8))' });
        await select([], 1, 3);
        const originalBarHeight = await workspace.locator(':scope > path[stroke^="url"]').evaluateAll(paths =>
            Math.max(...paths.map(path => path.getBBox().height)));
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        const factorHighlights = workspace.locator('[data-distribution-factors] > rect');
        await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase === 'before-copies');
        assert.equal(await factorHighlights.count(), 1);
        const groupHighlight = await factorHighlights.boundingBox();
        const secondFactor = await workspace.locator(':scope > text').filter({ hasText: /^x$/ }).boundingBox();
        const firstFactor = await workspace.locator(':scope > text').filter({ hasText: /^2$/ }).boundingBox();
        assert(groupHighlight.x < firstFactor.x && groupHighlight.x + groupHighlight.width > secondFactor.x + secondFactor.width);
        const separators = await factorHighlights.evaluate(rect => {
            const svg = rect.ownerSVGElement;
            const texts = [...svg.querySelectorAll(':scope > text')];
            const first = texts.find(text => text.textContent === '2').getBBox();
            const term = texts.find(text => text.textContent === '3').getBBox();
            const bars = [...svg.querySelectorAll(':scope > path[stroke^="url"]')]
                .map(bar => bar.getBBox())
                .filter(bar => bar.width === 0 && bar.height > 0 && bar.x > first.x + first.width && bar.x < term.x);
            return bars.map(bar => ({
                height: bar.height,
                covered: [0, 0.5, 1].every(fraction =>
                    rect.isPointInFill(new DOMPoint(bar.x, bar.y + bar.height * fraction)))
            }));
        });
        assert.equal(separators.length, 2, 'The group includes its internal bar and its joining bar');
        assert(separators.every(bar => bar.covered), 'The rectangle covers both multiplication signs and bars');
        assert(separators.every(bar => bar.height < originalBarHeight / 2), 'The bars fit the factor group before it separates');
        close(separators[0].height, separators[1].height);
        const [, ...termColors] = await page.evaluate(() => testEA.getHighlightColors());
        for (const [i, color] of termColors.entries()) {
            const highlight = workspace.locator(`:scope > rect[fill="${color}"]`);
            assert.equal(await highlight.count(), 1, 'Each term has one rectangular highlight');
            const box = await highlight.boundingBox();
            const label = await workspace.locator(':scope > text').filter({ hasText: i === 0 ? /^3$/ : /^4$/ }).boundingBox();
            assert(box.x < label.x && box.x + box.width > label.x + label.width);
            assert(box.y < label.y && box.y + box.height > label.y + label.height);
        }
        await page.waitForFunction(() => document.getElementById('expressionWorkspaceSvg').dataset.distributionPhase === 'separated');
        assert.equal(await factorHighlights.count(), 2);
        await settled();
        assert.equal((await state()).complete, true);
        // Authoring a new exercise extracts only completed numerical replacements.
        await page.goto(url);
        await page.waitForFunction(() => window.testEA?.state.building);
        await assertSquareCells(4);
        await page.evaluate(() => { testEA.performBuilderAction('digit', '6'); testEA.performBuilderAction('submit'); });
        assert.deepEqual(await workspace.locator(':scope > text').allTextContents(), ['6']);
        await assertOpaqueCurrentBox();
        await assertExplodedOnly();
        await select([]);
        await page.evaluate(() => testEA.activateTool('numericalRewrite'));
        await page.evaluate(() => {
            testEA.performBuilderAction('digit', '2'); testEA.performBuilderAction('pendingOperation', 'prod');
            testEA.performBuilderAction('digit', '3'); testEA.performBuilderAction('submit');
        });
        await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('commuteFactors'));
        await settled();
        const authorLink = await openAsExercise();
        const authorData = codec.decode(authorLink.searchParams.get('moves')).exercise;
        assert.deepEqual(authorData, { s: '(6)', r: [['(6)', '((2)*(3))']], g: '((3)*(2))' });
        assert.equal((await state()).mode, 'free');
        assert.equal((await state()).text, authorData.g);
        const legacyHistory = await page.evaluate(() => testEA.getCurrentMoveHistory());
        await page.locator('[data-workspace-action=openExercise]').evaluate(button => button.click());
        await page.locator('#levelFileInput').setInputFiles({ name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(legacyHistory)) });
        await page.locator('#openExerciseSubmit').click();
        await page.waitForFunction(() => window.testEA.state.mode === 'playback');
        await matchingStage.waitFor({ state: 'visible' });
        await completeMatching();
        assert.deepEqual((await state()).data, authorData, 'Older JSON histories migrate without keeping the guide');
        await page.locator('[data-workspace-action=openExercise]').evaluate(button => button.click());
        await page.locator('#levelFileInput').setInputFiles({
            name: 'exercise-link.txt', mimeType: 'text/plain', buffer: Buffer.from(authorLink.href + '\n')
        });
        await page.locator('#openExerciseSubmit').click();
        await matchingStage.waitFor({ state: 'visible' });
        await completeMatching();
        assert.deepEqual((await state()).data, authorData, 'Playback imports a text file containing the copied exercise URL');
        // Author an algebraic rewrite through the pencil and replay the URL from the new tab.
        await page.goto(url);
        await page.waitForFunction(() => window.testEA?.state.building);
        for (const key of ['x', '+', 'x', 'Enter']) await page.keyboard.press(key);
        assert.equal((await state()).text, '((x)+(x))');
        await select([], 0, 1);
        await numerical();
        assert.equal((await state()).stage, 'builder');
        for (const key of ['2', '*', 'y', 'Enter']) await page.keyboard.press(key);
        assert.equal((await state()).stage, 'builder', 'An inequivalent variable expression is rejected');
        await page.keyboard.press('Backspace');
        for (const key of ['x', 'Enter']) await page.keyboard.press(key);
        assert.equal((await state()).stage, 'idle');
        assert.equal((await state()).text, '((2)*(x))');
        const symbolicLink = await openAsExercise();
        const symbolicData = { s: '((x)+(x))', r: [['((x)+(x))', '((2)*(x))']], g: '((2)*(x))' };
        assert.deepEqual(codec.decode(symbolicLink.searchParams.get('moves')).exercise, symbolicData);
        await page.goto(symbolicLink.href);
        await page.waitForFunction(() => !!window.testEA?.state.data);
        assert.deepEqual((await state()).data, symbolicData);
        await completeMatching();
        await select([0]);
        await numerical();
        assert.equal((await state()).index, 0, 'A different selection cannot apply the next rewrite');
        await select([], 0, 1);
        await numerical();
        assert.equal((await state()).complete, true);

        // Each of the former constant-specific insertions can be applied from its card.
        for (const [from, to] of [['(0)', '((x)+((-1)*(x)))'], ['(1)', '((y)*((1)/(y)))'], ['(0)', '((z)*(0))']]) {
            await open({ s: from, r: [[from, to]], g: to });
            assert.equal(await nextCard.locator('.workspace-rewrite-card-face').count(), 2);
            await select([]);
            await numerical();
            assert.equal((await state()).complete, true);
        }
        // Reset interrupts pending animation; later frames must not mutate the reset expression.
        await open(distribution); await select([], 0, 1);
        await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        await page.waitForFunction(() => !!testEA.getAnimation());
        await page.evaluate(() => testEA.restart());
        await page.waitForTimeout(4500);
        assert.equal((await state()).text, distribution.s);
        assert.equal((await state()).stage, 'idle');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await completeMatching();
        await select([], 0, 1); await page.evaluate(() => testEA.activateTool('distributeLeftToRight'));
        assert.equal(await page.evaluate(() => testEA.getAnimation() === undefined || testEA.getAnimation() === null), true);
        await settled();
        // The phone still supports pinching the playback workspace.
        await page.setViewportSize({ width: 390, height: 844 });
        await open(distribution);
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

        // The entire upcoming diagonal is reachable by panning.
        const catalog = Array.from({ length: 12 }, (_, i) => [`((${i + 2})+(3))`, `(${i + 5})`]);
        await open({ s: '((0)+(1)+(x))', r: catalog, g: '((0)+(1)+(x))' });
        assert.deepEqual(await cardIndices(), catalog.map((_, index) => index));
        await assertPlaybackLayout();
        await assertDiagonalOrder(remainingCards, true);
        let lastCard = await cards.last().boundingBox();
        assert(lastCard.y < 0);
        for (let dragCount = 0; (lastCard.y < 10 || lastCard.x + lastCard.width > 390) && dragCount < 12; dragCount++) {
            await drag(180, 590, -Math.min(140, Math.max(0, lastCard.x + lastCard.width - 375)),
                Math.min(450, Math.max(0, 10 - lastCard.y)));
            lastCard = await cards.last().boundingBox();
        }
        assert(lastCard.x >= 0 && lastCard.x + lastCard.width <= 390);
        assert(lastCard.y >= 0 && lastCard.y + lastCard.height <= 600);
        assert.equal(await nextCard.getAttribute('data-rewrite-index'), '0');
        await assertExplodedOnly();
        assert.deepEqual(errors, []);
        console.log('Browser playback: exploded playback, ordered rewrite cards, panning, insertion rules, Undo, legacy recordings, distribution and factoring passed.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
