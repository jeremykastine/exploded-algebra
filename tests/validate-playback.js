const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-tool.js'), 'utf8');
const scope = vm.createContext({ window: {}, buildingStartingExpression: false, numericalRewriteIndex: 0,
  uiState: { stage: 'idle' }, prescribedRewritesEnabled: true, exerciseMode: 'have-some-rewrites-mode', isDemoModeActive: () => false });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-renderer.js'), 'utf8'), scope);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'conventional-notation.js'), 'utf8'), scope);
function load(name) {
  const match = source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
  assert(match, name); vm.runInContext(match[0], scope);
}
for (const name of ['textToExpression', 'findMatchingCloseParen', 'isWrappedBySingleOuterPair', 'splitTopLevelByOperator',
  'findTopLevelOperatorIndex', 'parseParenthesizedExpressionStrict', 'makeInverseNode', 'normalizeExpressionTree',
  'cloneNode', 'sameExpression', 'normalizeCloneForMatching', 'getWholeNumberBigIntFromNode', 'makeExactRational',
  'greatestCommonDivisorBigInt', 'addExactRationals', 'multiplyExactRationals', 'evaluateNumericalRewriteNodeExactly',
  'exactRationalsAreEqual', 'numericalRewriteNodesHaveSameStructure', 'isValueNode', 'isInvNode',
  'makeSumFromTerms', 'makeProductFromFactors', 'isAlwaysZeroExpression', 'hasKnownZeroDivisor',
  'isValidRecordedRewrite', 'areRewriteExpressionsEquivalent', 'clonePlainData', 'makeMinimalPlaybackLevel',
  'isMinimalPlaybackComplete', 'getPrescribedNumericalRewriteChoices', 'getMatchingPlaybackRewrite',
  'makePrescribedNumericalGuide', 'canNumericalRewrite']) load(name);
scope.ExplodedAlgebraRenderer = scope.window.ExplodedAlgebraRenderer;
scope.BUILDER_VARIABLES = ['x', 'y', 'z'];
const data = { s: '((6)+(6))', r: [['(6)', '((2)*(3))'], ['(6)', '((2)*(3))']], g: '(((2)*(3))+((2)*(3)))' };
const level = scope.makeMinimalPlaybackLevel(data);
scope.getCurrentLevel = () => level;
scope.prescribedGuide = scope.makePrescribedNumericalGuide(level);
scope.expressionRoot = scope.textToExpression(data.g);
assert.equal(scope.isMinimalPlaybackComplete(), true, 'Unguided completion needs the destination, independently of the route');
scope.numericalRewriteIndex = 1;
assert.equal(scope.isMinimalPlaybackComplete(), true);
scope.numericalRewriteIndex = 2;
assert.equal(scope.isMinimalPlaybackComplete(), true);
scope.expressionRoot = scope.textToExpression('((6)+(6))');
assert.equal(scope.isMinimalPlaybackComplete(), false, 'Numerical equivalence alone is not the target form');
scope.expressionRoot = scope.textToExpression(data.g);
scope.buildingStartingExpression = true;
assert.equal(scope.isMinimalPlaybackComplete(), false, 'Building cannot complete the exercise');
scope.buildingStartingExpression = false;
scope.numericalRewriteIndex = 0;
scope.cloneSelectedRangeNode = () => null;
assert.equal(scope.canNumericalRewrite(), false, 'Applying a numerical rewrite requires a selection');
assert.equal(scope.getPrescribedNumericalRewriteChoices().length, 0);
for (const [from, to] of [['(2)', '(3)'], ['(0)', '((1)/(0))'], ['(6)', '(6)'], ['(x)', '(x)'],
  ['(0)', '((x)+((-1)*(y)))'], ['(1)', '((x)*((1)/(y)))'],
  ['(1)', '((0)*((1)/(0)))'], ['(0)', '(((1)/(0))*(0))'],
  ['(0)', '((0)*((1)/((x)+((-1)*(x)))))'], ['((x)+(y))', '((2)*(x))']]) {
  assert.throws(() => scope.makeMinimalPlaybackLevel({ s: '(6)', r: [[from, to]], g: '(6)' }), /invalid manual/);
}
assert.doesNotThrow(() => scope.makeMinimalPlaybackLevel({ s: '((1)/(2))', r: [['((1)/(2))', '((2)*((1)/(4)))']], g: '((2)*((1)/(4)))' }));
for (const [from, to] of [
  ['(0)', '((x)+(y)+((-1)*((x)+(y))))'],
  ['(1)', '((x)*(y)*((1)/((x)*(y))))'],
  ['(0)', '((x)*(y)*(0))'],
  ['(0)', '((0)*(x))'],
  ['((x)+(x))', '((2)*(x))'],
  ['(((x)+(1))*((x)+(-1)))', '(((x)*(x))+(-1))'],
  ['((x)*((1)/(x)))', '(1)'],
  ['(((x)*(x))+((-1)*(x)*(x))+(y))', '(y)'],
  ['((x)*((1)/((x)+(y))))', '((1)+((-1)*(y)*((1)/((x)+(y)))))']
]) {
  assert.doesNotThrow(() => scope.makeMinimalPlaybackLevel({ s: from, r: [[from, to]], g: to }));
}
assert.doesNotThrow(() => scope.makeMinimalPlaybackLevel({ s: '(x)', r: [], g: '(x)' }));

// Posts apply by algebraic equivalence, independently of their recorded pre,
// the route so far, or the number of times any card has already been used.
const supplied = { playbackData: { r: [
  ['((2)*(3))', '(6)'], ['((x)+(x))', '((2)*(x))'], ['((2)+(3))', '(5)']
] } };
scope.prescribedGuide = scope.makePrescribedNumericalGuide(supplied);
scope.numericalRewriteIndex = 20;
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('((1)+(5))'), 0).to, '(6)');
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('((x)+(x)+(0))'), 1).to, '((2)*(x))');
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('(7)'), 0), null);
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('(6)'), 0), null, 'No-op replacements are unavailable');
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('((1)/(0))'), 0), null);
scope.isDemoModeActive = () => true;
scope.getCurrentDemoStep = () => ({rewrite:['((3)+(3))','(6)']});
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('((1)+(5))'), 0).to, '(6)',
  'Guidance uses the same equivalence permission as ordinary play');
assert.equal(scope.getMatchingPlaybackRewrite(scope.textToExpression('((2)+(3))'), 2), null,
  'Guidance highlights the recorded post without allowing an unrelated step');
scope.isDemoModeActive = () => false;
scope.prescribedGuide = scope.makePrescribedNumericalGuide(level);
scope.numericalRewriteIndex = 0;

for (const name of ['beginDistributionAnimation', 'getWorkspaceEndpointPositions', 'shiftWorkspaceRewriteLists',
  'clearWorkspaceRewriteFlight', 'playNextWorkspaceRewrite', 'makeWorkspaceRewriteDisplayRoot',
  'findPathToNode', 'getNodeAtPath']) load(name);
const frames = new Map();
let frameId = 0;
let time = 0;
const tick = elapsed => {
  time += elapsed;
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback(time));
};
let commits = 0;
let reducedMotion = false;
let spritesRemoved = 0;
const card = {
  x: 400, y: 20, width: 100, height: 40, offsetX: 0, offsetY: 0,
  afterSide: { name: 'after', x: 48, y: 8, width: 52, height: 24, root: { layout: { width: 32, height: 4 } } },
  element: { classList: { remove() {} } }
};
const positions = {};
const visibility = {};
const phases = [];
const next = { x: 500, y: 100, width: 90, height: 60, offsetX: 108, offsetY: 48 };
const cards = [card, next];
const bounds = { left: 250, top: 150, right: 400, bottom: 240 };
const group = name => ({ setAttribute(key, value) { positions[name] = value; } });
scope.window.matchMedia = () => ({ matches: reducedMotion });
Object.assign(scope, {
  workspaceRewriteOverlay: {setAttribute(){}},
  workspaceRewriteOverlayContent: {replaceChildren(){}},
  workspaceRewriteFlight: null,
  workspaceRewriteLists: {
    cards, bounds,
    used: group('used'), remaining: group('remaining'),
    original: { width: 50, height: 30, element: group('original') }, destination: { width: 35, height: 35, element: group('destination') }
  },
  workspaceSvg: { dataset: new Proxy({}, {
    set(target, name, value) { if (name === 'rewritePhase') phases.push(value); target[name] = value; return true; },
    deleteProperty(target, name) { if (name === 'rewritePhase') phases.push(null); delete target[name]; return true; }
  }) },
  workspaceEndpointPositions: null,
  getViewportHeight: () => 600,
  workspacePanX: 0,
  workspacePanY: 0,
  workspaceZoom: 1,
  workspaceViewManuallyPanned: true,
  svgContainer: { clientWidth: 600 },
  selection: { node: scope.textToExpression('(6)'), firstPart: 0, lastPart: 0 },
  compilingMoves: false,
  drawWorkspaceRewriteSide: side => ({
    setAttribute(name, value) {
      if (name === 'transform') positions[side.name] = value;
      if (name === 'visibility') visibility[side.name] = value;
    },
    removeAttribute(name) { if (name === 'visibility') delete visibility[side.name]; },
    remove() { spritesRemoved++; },
    classList: { add() {}, remove() {} }
  }),
  ctx: { measureText: value => ({ width: 10 * String(value).length, actualBoundingBoxAscent: 14 }) },
  layoutExpression(root) {
    vm.runInContext('layoutExpressionWithSettings', scope)(root, scope.ctx, vm.runInContext('SETTINGS', scope), 210, 20);
  },
  measureWorkspaceRewriteSide: () => ({ root: { layout: { width: 20, height: 20 } } }),
  expressionToFullyParenthesizedText: () => '(6)',
  stopWorkspaceMomentum() {},
  setWorkspacePan() { assert.fail('A rewrite must never move the current viewport'); },
  drawExpression() {
    if (scope.workspaceRewriteFlight?.displayRoot) scope.layoutExpression(scope.workspaceRewriteFlight.displayRoot);
  },
  refreshStatus() {},
  requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
  cancelAnimationFrame(id) { frames.delete(id); },
  commitRestrictedNumericalRewrite(selected, options) {
    assert(scope.getMatchingPlaybackRewrite(selected));
    assert.equal(options?.preserveWorkspaceRewrite, reducedMotion ? undefined : true);
    scope.numericalRewriteIndex++;
    scope.workspaceRewriteLists.bounds = { ...bounds, right: 380, bottom: 220 };
    scope.workspaceRewriteLists.endpoints = scope.getWorkspaceEndpointPositions(scope.workspaceRewriteLists, scope.numericalRewriteIndex);
    commits++;
    return true;
  }
});
scope.workspaceRewriteLists.endpoints = scope.getWorkspaceEndpointPositions(scope.workspaceRewriteLists, 0);
scope.shiftWorkspaceRewriteLists();
assert.equal(positions.original, 'translate(250 -1050)');
assert.equal(positions.destination, 'translate(250 -450)');
const selectedSix = scope.textToExpression('(6)');
assert.equal(scope.playNextWorkspaceRewrite(scope.textToExpression('(2)')), false);
scope.expressionRoot = scope.textToExpression(data.s);
scope.selection.node = scope.expressionRoot.args[0];
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), false, 'The same card cannot start twice');
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'resize-blank');
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'resize-blank');
assert.equal(commits, 0, 'The expression changes only when the second half reaches the blank');
assert.equal(positions.before, undefined, 'No pre card is ever drawn');
assert.equal(visibility.after, undefined, 'The post card stays visible at its source while the blank resizes');
const blank = scope.workspaceRewriteFlight.displayRoot.args[0];
assert.equal(blank.animationWidth, 20);
tick(0); tick(160);
assert.equal(blank.animationWidth, 26);
assert.equal(blank.animationHeight, 12);
tick(160);
assert.equal(blank.animationWidth, 32);
assert.equal(blank.animationHeight, 4);
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'approach-after');
assert.equal(visibility.after, undefined, 'The post card becomes visible for its approach');
assert.equal(positions.before, undefined, 'Only the post card flies to the slot');
assert.equal(commits, 0);
tick(0); tick(450);
assert.equal(commits, 1);
assert.equal(visibility.after, 'hidden', 'The post card disappears as its expression is deposited');
assert.equal(scope.workspaceRewriteFlight, null);
assert.equal(scope.workspaceSvg.dataset.rewritePhase, undefined);
assert.equal(spritesRemoved, 1);
assert.deepEqual(phases, ['resize-blank', 'approach-after', null], 'Neither card has a departure phase');
assert.equal(positions.original, 'translate(250 -1050)');
assert.equal(positions.destination, 'translate(250 -450)');
const end = scope.getWorkspaceEndpointPositions(scope.workspaceRewriteLists, cards.length);
assert.equal(end.destination.y, bounds.top - 600, 'Destination stays one screen above current');
scope.numericalRewriteIndex = 0;
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
scope.clearWorkspaceRewriteFlight();
tick(2000);
assert.equal(commits, 1, 'Cancelling during approach leaves the rewrite unused');
for (const phase of ['resize-blank', 'approach-after']) {
  assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
  if (phase === 'approach-after') { tick(0); tick(320); }
  assert.equal(scope.workspaceSvg.dataset.rewritePhase, phase);
  scope.clearWorkspaceRewriteFlight();
  tick(2000);
  assert.equal(commits, 1, `Cancelling during ${phase} leaves the rewrite unused`);
}
reducedMotion = true;
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
assert.equal(scope.workspaceRewriteFlight, null);
assert.equal(commits, 2, 'Reduced motion applies immediately');

reducedMotion = false;
scope.hideFloatingMenu = () => {};
scope.workspaceSvg.setAttribute = () => {};
for (const [reverse, needsSpacing, duration] of [[false, false, 3750], [true, true, 4400]]) {
  scope.makeDistributionAnimation = () => ({ needsSpacing, update() {} });
  let completed = false;
  scope.beginDistributionAnimation('left', () => { completed = true; }, reverse);
  tick(0);
  tick(duration - 1);
  assert.equal(completed, false);
  tick(1);
  assert.equal(completed, true, 'All animation phases run at twice their original rate');
}
for (const name of ['getCommutePose', 'makeCommuteAnimation', 'animateCommute']) load(name);
scope.ctx = { measureText: value => ({ width: 10 * String(value).length, actualBoundingBoxAscent: 14 }) };
scope.uiState.previewColors = ['#f00', '#0f0', '#00f'];
for (const [expression, axis, dimension] of [
  ['((2)*(123))', 'x', 'width'], ['((2)+((1)/(3)))', 'y', 'height']
]) {
  const root = scope.textToExpression(expression);
  Object.assign(scope, { expressionRoot: root, selection: { node: root, firstPart: 0, lastPart: 1 } });
  vm.runInContext('layoutExpressionWithSettings(expressionRoot, ctx, SETTINGS, 0, 0)', scope);
  const model = scope.makeCommuteAnimation();
  scope.uiState.commuteAnimation = model;
  let swapped = false;
  scope.animateCommute(model, [1, 0], 'swap', 420, () => { swapped = true; });
  tick(0); tick(210);
  assert.equal(model.progress, 0.5);
  assert.ok(model.to.bars[0] > model.from.bars[0], 'The separator follows the larger leading item');
  assert.equal(model.to.positions.get(1)[axis], 0);
  assert.equal(model.to[dimension], model.from[dimension]);
  assert.equal(swapped, false);
  tick(210);
  assert.equal(swapped, true);
}

for (const [operator, axis] of [['+', 'y'], ['*', 'x']]) {
  const root = scope.textToExpression(`(${['8', '2', '34', '5', '9'].map(value => `(${value})`).join(operator)})`);
  Object.assign(scope, { expressionRoot: root, selection: { node: root, firstPart: 1, lastPart: 3 } });
  vm.runInContext('layoutExpressionWithSettings(expressionRoot, ctx, SETTINGS, 0, 0)', scope);
  const model = scope.makeCommuteAnimation();
  scope.uiState.commuteAnimation = model;
  const update = chosen => {
    let completed = false;
    scope.animateCommute(model, chosen, 'place-part', 320, () => { completed = true; });
    tick(0); tick(320);
    assert.ok(completed);
    return [...model.to.positions.keys()];
  };
  assert.deepEqual(update([]), [0, 1, 2, 3, 4]);
  assert.equal(scope.workspaceSvg.dataset.commutePhase, 'choose');
  assert.equal(model.to.positions.has(-1), false, 'Commutation does not insert an empty spacer');
  assert.deepEqual(update([3]), [0, 3, 1, 2, 4]);
  assert.ok(model.to.positions.get(3)[axis] < model.from.positions.get(3)[axis]);
  assert.deepEqual(update([3, 1]), [0, 3, 1, 2, 4]);
  assert.deepEqual(update([3, 1, 2]), [0, 3, 1, 2, 4]);
  assert.equal(model.to.bars.length, 4);
  assert.deepEqual(Array.from(root.args, node => node.value), ['8', '2', '34', '5', '9'],
    'The animation poses leave the expression tree intact for the operation to commit');
}
for (const name of ['expressionToFullyParenthesizedText', 'getSimpleToolParts', 'matchSimpleToolParts',
  'drawSimpleToolFrame', 'getSimpleToolPose', 'captureSimpleToolTransition', 'beginSimpleToolAnimation',
  'cloneSelectedRangeNode', 'replaceSelectedNode', 'replaceSelectedRange', 'replaceSelectedRangeWithAnimation',
  'applyFactorProductOfInverses', 'applyDistributeInverseOverProduct']) load(name);
scope.layoutExpression = node => {
  scope.layoutTestRoot = node;
  vm.runInContext('layoutExpressionWithSettings(layoutTestRoot, ctx, SETTINGS, 40, 40)', scope);
};
const toolParts = text => {
  const node = scope.textToExpression(text);
  scope.layoutExpression(node);
  return scope.getSimpleToolParts(node);
};
for (const [before, after, identity, axis] of [
  ['((2)*(3))', '((1)*(2)*(3))', '1', 'x'], ['((2)+(3))', '((0)+(2)+(3))', '0', 'y']
]) {
  const parts = scope.matchSimpleToolParts(toolParts(before), toolParts(after));
  const inserted = parts.find(({ part }) => part.sprite.value === identity);
  assert.equal(inserted.startOpacity, 0);
  assert.equal(inserted.endOpacity, 1);
  const retained = parts.find(({ part }) => part.sprite.value === '2');
  assert.ok(retained.from[axis] < retained.to[axis]);
  assert.equal(retained.startOpacity, 1);
  assert.equal(retained.endOpacity, 1);
  const bar = parts.find(({ part, startOpacity }) => part.sprite.type !== 'value' && startOpacity === 1);
  assert.ok(bar.from[axis] < bar.to[axis], 'The existing separator slides with its neighbors');
}
const combined = '((1)/((2)*(3)))';
const split = '(((1)/(2))*((1)/(3)))';
for (const [before, after, startOpacity, endOpacity] of [[combined, split, 0, 1], [split, combined, 1, 0]]) {
  const parts = scope.matchSimpleToolParts(toolParts(before), toolParts(after));
  assert.equal(parts.filter(({ part }) => part.sprite.type === 'inv').length, 2);
  assert.ok(parts.some(pair => pair.part.sprite.type === 'inv' && pair.startOpacity === startOpacity && pair.endOpacity === endOpacity));
  assert.ok(parts.some(({ part, from, to }) => part.sprite.type === 'value' && from.x !== to.x));
}
scope.isDemoModeActive = () => false;
scope.workspaceSvg.removeAttribute = () => {};
const fractionTerms = '(((2)*(5)*((1)/(4))*((1)/(5)))+((3)*(4)*((1)/(5))*((1)/(4))))';
for (const termIndex of [0, 1]) {
  const root = scope.textToExpression(fractionTerms);
  const selected = root.args[termIndex];
  const untouched = root.args[1 - termIndex];
  const inverses = selected.args.slice(2);
  const boundaryKey = `prod:${selected.args[1].id}:${selected.args[2].id}`;
  Object.assign(scope, { expressionRoot: root, selection: { node: selected, firstPart: 2, lastPart: 3 } });
  let before;
  scope.finishOperation = ({ transition }) => {
    before = transition;
    scope.expressionRoot = scope.normalizeExpressionTree(scope.expressionRoot);
    scope.layoutExpression(scope.expressionRoot);
  };
  assert.equal(scope.applyFactorProductOfInverses(), true);
  assert.equal(root.args[1 - termIndex], untouched);
  const after = scope.getSimpleToolPose();
  const pairs = scope.matchSimpleToolParts(before.parts, after.parts);
  const originalParts = new Map(before.parts.map(part => [part.sourceKey, part]));
  for (const part of after.parts.filter(part => originalParts.has(part.sourceKey))) {
    const pair = pairs.find(pair => pair.part === part);
    assert.equal(pair.from, originalParts.get(part.sourceKey).layout,
      'Every untouched symbol, fraction, and separator comes from its own previous location');
    assert.equal(pair.startOpacity, 1);
    assert.equal(pair.endOpacity, 1);
  }
  const boundary = pairs.find(pair => pair.from === originalParts.get(boundaryKey).layout);
  assert.equal(boundary.part.neighbors[0], selected.args[1].id,
    'The separator next to the rewrite stays attached to the unselected factor');
  const merged = pairs.find(pair => pair.part.sourceKey === selected.args[2].id);
  assert.ok(inverses.some(inverse => originalParts.get(inverse.id).layout === merged.from),
    'The new fraction comes from a selected inverse');
  selected.args[2].args[0].args.forEach((denominator, index) => {
    const pair = pairs.find(pair => pair.part.sourceKey === denominator.id);
    assert.equal(pair.from, originalParts.get(inverses[index].args[0].id).layout);
  });
}

scope.expressionRoot = scope.textToExpression(combined);
const previous = scope.captureSimpleToolTransition();
scope.expressionRoot = scope.textToExpression(split);
scope.layoutExpression(scope.expressionRoot);
scope.beginSimpleToolAnimation(previous);
assert.equal(scope.uiState.simpleToolAnimation.displayRoot.animationWidth, previous.width);
tick(0); tick(210);
assert.equal(scope.uiState.simpleToolAnimation.displayRoot.animationWidth, (previous.width + scope.expressionRoot.layout.width) / 2);
tick(210);
assert.equal(scope.uiState.simpleToolAnimation, null);
scope.syncCurrentExpressionRoot = () => {};
scope.isDemoModeActive = () => true;
scope.finishOperation = ({ transition }) => {
  assert(transition, 'Guided inverse operations capture their initial pose');
  scope.expressionRoot = scope.normalizeExpressionTree(scope.expressionRoot);
  scope.layoutExpression(scope.expressionRoot);
  scope.beginSimpleToolAnimation(transition);
};
for (const mode of ['guided-mode-a', 'guided-mode-b']) {
  scope.exerciseMode = mode;
  for (const [before, after, tool, lastPart] of [
    [combined, split, 'applyDistributeInverseOverProduct', 0],
    [split, combined, 'applyFactorProductOfInverses', 1]
  ]) {
    scope.expressionRoot = scope.textToExpression(before);
    scope.selection = {node: scope.expressionRoot, firstPart: 0, lastPart};
    assert(scope[tool](), `${mode} applies ${tool}`);
    assert(scope.sameExpression(scope.expressionRoot, scope.textToExpression(after)));
    const animation = scope.uiState.simpleToolAnimation;
    assert(animation, `${mode} animates ${tool}`);
    const startWidth = animation.displayRoot.animationWidth;
    const targetWidth = scope.expressionRoot.layout.width;
    tick(0); tick(210);
    assert.equal(animation.displayRoot.animationWidth, (startWidth + targetWidth) / 2);
    tick(210);
    assert.equal(scope.uiState.simpleToolAnimation, null);
  }
}
scope.compilingMoves = true;
assert.equal(scope.captureSimpleToolTransition(), null, 'Tour compilation and Undo reconstruction stay immediate');
scope.compilingMoves = false;
reducedMotion = true;
assert.equal(scope.captureSimpleToolTransition(), null);
console.log('Playback layout, card arrival/disappearance/cancellation, distribution, commute, and inverse transitions in both tours passed.');
