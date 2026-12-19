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
console.log('Minimal playback: occurrence tracking, structural completion, initial build, reference availability, exact fraction validation and invalid replacements passed.');
