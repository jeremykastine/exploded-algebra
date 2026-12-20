const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-tool.js'), 'utf8');
const scope = vm.createContext({ window: {}, buildingStartingExpression: false, numericalRewriteIndex: 0,
  uiState: { stage: 'idle' }, prescribedRewritesEnabled: true });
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
  'isValidRecordedRewrite', 'clonePlainData', 'makeMinimalPlaybackLevel',
  'isMinimalPlaybackComplete', 'getPrescribedNumericalRewriteChoices', 'getMatchingPlaybackRewrite',
  'makePrescribedNumericalGuide', 'canNumericalRewrite']) load(name);
scope.ExplodedAlgebraRenderer = scope.window.ExplodedAlgebraRenderer;
scope.BUILDER_VARIABLES = ['x', 'y', 'z'];
const data = { s: '((6)+(6))', r: [['(6)', '((2)*(3))'], ['(6)', '((2)*(3))']], g: '(((2)*(3))+((2)*(3)))' };
const level = scope.makeMinimalPlaybackLevel(data);
scope.getCurrentLevel = () => level;
scope.prescribedGuide = scope.makePrescribedNumericalGuide(level);
scope.expressionRoot = scope.textToExpression(data.g);
assert.equal(scope.isMinimalPlaybackComplete(), false, 'Goal alone cannot skip required numerical steps');
scope.numericalRewriteIndex = 1;
assert.equal(scope.isMinimalPlaybackComplete(), false);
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

for (const name of ['beginDistributionAnimation', 'positionWorkspaceRewriteCard', 'shiftWorkspaceRewriteLists', 'getWorkspaceRewriteReveal',
  'clearWorkspaceRewriteFlight', 'playNextWorkspaceRewrite']) load(name);
vm.runInContext(source.match(/const REWRITE_LIST_GAP = \d+;/)[0], scope);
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
let spriteRemoved = false;
const card = {
  x: 400, y: 20, width: 100, height: 40, offsetX: 0, offsetY: 0, beforeCenter: 20, afterCenter: 80,
  element: {
    classList: { remove() {} },
    cloneNode() {
      return { removeAttribute() {}, setAttribute() {}, remove() { spriteRemoved = true; },
        classList: { add() {}, remove() {} } };
    }
  }
};
const positions = {};
const next = { x: 500, y: 100, width: 90, height: 60, offsetX: 108, offsetY: 48 };
const bounds = { left: 250, top: 150, right: 400, bottom: 240 };
const group = name => ({ setAttribute(key, value) { positions[name] = value; } });
scope.window.matchMedia = () => ({ matches: reducedMotion });
Object.assign(scope, {
  workspaceRewriteFlight: null,
  workspaceRewriteLists: { cards: [card, next], bounds, used: group('used'), remaining: group('remaining') },
  workspaceSvg: { dataset: {} },
  workspacePanX: 0,
  workspacePanY: 0,
  workspaceZoom: 1,
  workspaceViewManuallyPanned: true,
  svgContainer: { clientWidth: 600 },
  selection: { node: scope.textToExpression('(6)'), firstPart: 0, lastPart: 0 },
  compilingMoves: false,
  getSelectionRectangleForNodeRange: () => ({ x: 210, y: 20, width: 40, height: 40 }),
  stopWorkspaceMomentum() {},
  setWorkspacePan() {},
  drawExpression() {},
  refreshStatus() {},
  requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
  cancelAnimationFrame(id) { frames.delete(id); },
  commitRestrictedNumericalRewrite(selected, options) {
    assert(scope.getMatchingPlaybackRewrite(selected));
    assert.equal(options?.preserveWorkspaceRewrite, reducedMotion ? undefined : true);
    scope.numericalRewriteIndex++;
    scope.workspaceRewriteLists.bounds = { ...bounds, right: 380, bottom: 220 };
    commits++;
    return true;
  }
});
const cardPosition = (index, step) => JSON.parse(JSON.stringify(
  scope.positionWorkspaceRewriteCard(scope.workspaceRewriteLists.cards[index], index, scope.workspaceRewriteLists.cards, step, bounds)));
assert.deepEqual(cardPosition(0, 0), { x: 420, y: 260 });
assert.deepEqual(cardPosition(1, 0), { x: 528, y: 308 });
assert.deepEqual(cardPosition(0, 1), { x: 130, y: 90 });
assert.deepEqual(cardPosition(1, 1), { x: 420, y: 260 });
assert.deepEqual(cardPosition(0, 2), { x: 32, y: 22 });
assert.deepEqual(cardPosition(1, 2), { x: 140, y: 70 });
scope.workspaceSceneBounds = { left: -100, top: -220 };
scope.workspaceViewManuallyPanned = false;
const upcoming = { x: 80, y: 200, width: 100, height: 50 };
const completed = { x: -60, y: -80 };
scope.svgContainer.clientHeight = 550;
assert.deepEqual(JSON.parse(JSON.stringify(scope.getWorkspaceRewriteReveal(completed, upcoming))), { x: 112, y: 232 });
scope.svgContainer.clientHeight = 400;
assert.deepEqual(JSON.parse(JSON.stringify(scope.getWorkspaceRewriteReveal(completed, upcoming))), { x: 72, y: 92 });
scope.workspaceViewManuallyPanned = true;
assert.equal(scope.getWorkspaceRewriteReveal(completed, upcoming), null);
const selectedSix = scope.textToExpression('(6)');
assert.equal(scope.playNextWorkspaceRewrite(scope.textToExpression('(2)')), false);
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), false, 'The same card cannot start twice');
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'approach');
tick(0); tick(450);
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'replace');
assert.equal(commits, 0, 'The pre expression survives until the slide finishes');
tick(0); tick(220);
assert.equal(commits, 0);
assert.deepEqual(positions, { used: 'translate(-54 -24)', remaining: 'translate(-54 -24)' },
  'Both lists move while the active card slides from before to after');
tick(220);
assert.equal(scope.workspaceSvg.dataset.rewritePhase, 'archive');
assert.equal(commits, 1);
tick(0);
assert.equal(positions.remaining, 'translate(20 20)', 'The upcoming list settles smoothly when the expression resizes');
tick(520);
assert.equal(scope.workspaceRewriteFlight, null);
assert.equal(scope.workspaceSvg.dataset.rewritePhase, undefined);
assert.equal(spriteRemoved, true);
assert.deepEqual(positions, { used: 'translate(0 0)', remaining: 'translate(0 0)' });
scope.numericalRewriteIndex = 0;
assert.equal(scope.playNextWorkspaceRewrite(selectedSix), true);
scope.clearWorkspaceRewriteFlight();
tick(2000);
assert.equal(commits, 1, 'Cancelling during approach leaves the rewrite unused');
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
console.log('Minimal playback, rewrite animation, and distribution timing checks passed.');
