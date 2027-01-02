const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const session = require('../exercise-session');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');

function createEngine() {
    const scope = vm.createContext({ window: {}, BUILDER_VARIABLES: ['x', 'y', 'z'],
        uiState: { previewColors: ['#84a7d8', '#bfdb94', '#e1b985'] },
        syncCurrentExpressionRoot() {}, captureSimpleToolTransition: () => null });
    vm.runInContext(fs.readFileSync(path.join(root, 'exploded-algebra-renderer.js'), 'utf8'), scope);
    vm.runInContext(fs.readFileSync(path.join(root, 'conventional-notation.js'), 'utf8') + '\nthis.notation = ExplodedAlgebraNotation;', scope);
    scope.ExplodedAlgebraRenderer = scope.window.ExplodedAlgebraRenderer;
    for (const name of ['textToExpression', 'findMatchingCloseParen', 'isWrappedBySingleOuterPair',
        'splitTopLevelByOperator', 'findTopLevelOperatorIndex', 'parseParenthesizedExpressionStrict',
        'makeInverseNode', 'cloneNode', 'sameExpression', 'normalizeExpressionTree', 'isValueNode', 'isInvNode',
        'expressionToFullyParenthesizedText', 'getSelectedSliceLength', 'cloneSelectedRangeNode',
        'makeProductFromFactors', 'makeSumFromTerms', 'replaceNodeByReference', 'replaceSelectedNode',
        'replaceSelectedRange', 'replaceSelectedRangeWithAnimation', 'getTermFactors', 'getSelectedTerms',
        'getCommonLeftFactorCount', 'getCommonRightFactorCount', 'getFactoringData', 'getDistributionData',
        'canCommuteRotate', 'applyLeftDistribution', 'applyRightDistribution', 'makeFactoredNode',
        'applyFactoring', 'applyIdentityInsertion', 'applyCommuteRotationWithPostview']) {
        const match = source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
        assert(match, `Production function ${name} exists`);
        vm.runInContext(match[0], scope);
    }
    scope.finishOperation = () => { scope.expressionRoot = scope.normalizeExpressionTree(scope.expressionRoot); };
    // Rendering and animation are irrelevant to the recorded mathematical route.
    const tools = {
        distributeLeftToRight: () => scope.applyLeftDistribution(true),
        distributeRightToLeft: () => scope.applyRightDistribution(true),
        factorLeft: () => scope.applyFactoring('left', true),
        factorRight: () => scope.applyFactoring('right', true),
        commuteTerms: () => { assert.equal(scope.getSelectedSliceLength(), 2); return scope.applyCommuteRotationWithPostview('firstToLast', true); },
        commuteFactors: () => { assert.equal(scope.getSelectedSliceLength(), 2); return scope.applyCommuteRotationWithPostview('firstToLast', true); },
        insertIdentityMultiplyByOneRight: () => scope.applyIdentityInsertion('multiplyByOne', 'right')
    };
    return { scope, tools };
}

function replay(data, visit = () => {}) {
    const { scope, tools } = createEngine();
    const recording = session.validate(data);
    assert.equal(session.availability(recording, recording.defaultMode), '');
    assert.equal(recording.defaultMode, 'guided-mode-b');
    scope.notation.verify(recording.origin, recording.destination);
    scope.expressionRoot = scope.textToExpression(recording.origin);
    visit({ expression: scope.expressionToFullyParenthesizedText(scope.expressionRoot), move: 0 });
    let selected = false;
    const usedRewrites = [];
    const steps = session.shortcutSteps(session.guidedSteps(recording.solution));
    let moves = 0;
    for (const step of steps) {
        if (step.type === 'select') {
            let node = scope.expressionRoot;
            for (const index of step.path) { assert(node?.args[index], 'Selection path exists'); node = node.args[index]; }
            assert(step.firstPart >= 0 && step.lastPart < Math.max(1, node.args.length));
            scope.selection = { node, firstPart: step.firstPart, lastPart: step.lastPart };
            assert.equal(scope.expressionToFullyParenthesizedText(scope.cloneSelectedRangeNode()), step.expression, 'The highlight selects the recorded expression');
            selected = true;
            continue;
        }
        assert.equal(step.type, 'tool', 'Shortcuts leave only selections and tools');
        assert(selected, 'Each move follows a selection');
        const before = scope.expressionToFullyParenthesizedText(scope.expressionRoot);
        if (step.tool === 'numericalRewrite') {
            assert(step.rewrite, 'The tour supplies the rewrite card');
            const [from, to] = step.rewrite;
            assert.equal(scope.expressionToFullyParenthesizedText(scope.cloneSelectedRangeNode()), from);
            scope.notation.verify(from, to);
            assert.equal(scope.replaceSelectedRange(scope.textToExpression(to)), true);
            scope.finishOperation();
            usedRewrites.push(step.rewrite);
        } else {
            assert(tools[step.tool], `Supported recorded tool: ${step.tool}`);
            assert.equal(tools[step.tool](), true, 'The recorded tool applies');
        }
        const after = scope.expressionToFullyParenthesizedText(scope.expressionRoot);
        assert.notEqual(after, before, 'Every move changes the diagram');
        scope.notation.verify(before, after);
        selected = false;
        moves++;
        visit({ expression: after, move: moves, tool: step.tool });
    }
    assert.equal(scope.expressionToFullyParenthesizedText(scope.expressionRoot), recording.destination, 'The complete route reaches the exact destination');
    assert.deepEqual(usedRewrites, recording.rewrites, 'Rewrite order matches the cards supplied to the player');
    return moves;
}

if (require.main === module) {
    const files = ['intro-expand-and-combine', 'intro-factor-before-expanding', 'intro-finish-factored'];
    const recordings = files.map(slug => JSON.parse(fs.readFileSync(path.join(root, `exercises/${slug}.json`), 'utf8')));
    const original = '(((2)*((x)+(3)))+((4)*(((5)*(x))+(1))))';
    assert.equal(recordings[0].origin, original, 'The first guided run starts with 2(x+3)+4(5x+1)');
    assert.equal(recordings[1].origin, original);
    assert.equal(recordings[1].destination, recordings[2].origin, 'The factoring tours continue the same expression');
    const html = fs.readFileSync(path.join(root, 'What-is-exploded-algebra.html'), 'utf8');
    const links = [...html.matchAll(/class="try" href="exploded-algebra\.html\?file=exercises\/([^&]+)&amp;mode=guided-mode-b"/g)].map(match => match[1]);
    assert.deepEqual(links, files.map(slug => slug + '.json'), 'The opening example is also the first guided run');
    assert(!/exercises\/(swap-terms|visible-grouping|how-to-play-copies)\.json/.test(html), 'The overview skips the earlier small exercises');
    const demonstrated = [...html.matchAll(/data-simplification-expression="([^"]+)"/g)].map(match => match[1]);
    const recorded = [];
    replay(recordings[0], step => recorded.push(step.expression));
    assert.deepEqual(demonstrated, recorded, 'The worked example shows the beginning and every recorded move through the exact destination');
    const {scope} = createEngine();
    const diagrams = [...html.matchAll(/data-simplification-tree="([^"]+)"/g)].map(match => {
        const tree = JSON.parse(match[1].replace(/&quot;/g, '"'));
        return scope.expressionToFullyParenthesizedText(scope.ExplodedAlgebraRenderer.exprFromData(tree));
    });
    assert.deepEqual(diagrams, recorded, 'The rendered trees match every expression in the recorded simplification');
    assert(html.includes('data-carousel-play'), 'The complete simplification can be played without solving the tour');
    for (let index = 0; index < recordings.length; index++) console.log(`${files[index]}: ${replay(recordings[index])} valid moves reach the destination.`);
}

module.exports = { createEngine, replay };
