const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-tool.js'), 'utf8');
function extract(name) {
  const match = source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
  assert(match, `Missing ${name}`);
  return match[0];
}
let advances = 0;
const painted = [], points = [];
const scope = {
  workspaceIntroduction: null, workspaceDisplayBounds: null,
  ExplodedAlgebraMoves: require('../moves-codec'), workspaceRewriteFlight: null,
  recordSessionStep() {}, captureSelectionUndoState: () => null, rememberSelectionChangeForUndo() {},
  window: {}, demoSelectionClickIndex: 0, compilingMoves: false, restoringGuidedUndo: false,
  buildingStartingExpression: false, demoStepIndex: 0,
  clonePlainData: v => JSON.parse(JSON.stringify(v)),
  getCurrentDemoStep: () => scope.step,
  uiState: { stage: 'idle', previewTimerId: null, postviewTimerId: null },
  selection: { node: null, clicks: [] }, isDemoModeActive: () => true,
  rememberGuidedUndoPoint: point => points.push(point),
  currentLevelIndex: 0, renderLevelInfo() {},
  updateWorkspaceToolbar() {}, clearInteraction() {}, refreshStatus() {}, drawExpression() {}, renderToolArea() {},
  advanceDemoStep() { advances++; scope.demoSelectionClickIndex = 0; scope.step = { type: 'tool' }; },
  document: { createElementNS() { return { attributes: {}, setAttribute(k, v) { this.attributes[k] = v; } }; } },
  workspaceSvg: { appendChild(rect) { painted.push(rect.attributes); } }
};
vm.createContext(scope);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-renderer.js'), 'utf8'), scope);
for (const name of [
  'expressionToFullyParenthesizedText', 'cloneSelectedRangeNode', 'findMatchingCloseParen', 'isWrappedBySingleOuterPair', 'splitTopLevelByOperator', 'findTopLevelOperatorIndex',
  'parseParenthesizedExpressionStrict', 'makeInverseNode', 'cloneNode', 'sameExpression', 'normalizeCloneForMatching',
  'sameExpressionForMatching', 'normalizeExpressionTree', 'isValueNode', 'isInvNode',
  'getSelectionBufferWidth', 'getSelectionMargin', 'findPathToNode', 'makeSumFromTerms', 'makeProductFromFactors',
  'getDemoTargetNode', 'makeCandidateNodeForDemoRange', 'selectionRangeMatchesDemoTarget', 'getDemoSelectionArea',
  'findDemoSelectionTargetByPath', 'findDemoSelectionTarget', 'currentSelectionMatchesDemoStep',
  'getCoveragePathsForSelectionTarget', 'getCommonPath', 'selectionTargetContainingPaths', 'applySelectionTarget',
  'getSelectionTargetExpandedWith', 'isCoveragePathInsideSelectionTarget', 'isSelectionTargetInside',
  'clearSelection', 'cancelCurrentWorkspaceSelection', 'isDemoSelectionTargetAllowed', 'growSelectionToInclude', 'captureGuidedUndoPoint',
  'getDemoSelectionClickTargets', 'getSelectionRectangleForNodeRange', 'drawGuidedSelectionOutline', 'drawYellowDemoSelectionOutline', 'drawDemoSelectionPrompt', 'selectWorkspaceTarget',
  'escapeCssSelectorValue', 'applyDemoButtonHighlights'
]) vm.runInContext(extract(name), scope);
function setup() {
  scope.expressionRoot = scope.normalizeExpressionTree(scope.parseParenthesizedExpressionStrict('((x+y+z)*w)'));
  scope.selection = { node: null, clicks: [] };
  scope.demoSelectionClickIndex = 0;
  scope.step = { type: 'select', expression: '(x+y+z)', path: [0], firstPart: 0, lastPart: 2,
    clicks: [{ path: [0, 2], firstPart: 0, lastPart: 0 }, { path: [0, 0], firstPart: 0, lastPart: 0 }] };
  const measure = { measureText: t => ({ width: t.length * 10, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 }) };
  scope.measure = measure;
  vm.runInContext('layoutExpressionWithSettings(expressionRoot, measure, SETTINGS, 20, 20)', scope);
  return scope.expressionRoot.args[0];
}
const leaf = n => ({ node: n, firstPart: 0, lastPart: 0 });
let region = setup();
scope.drawDemoSelectionPrompt();
const outline = painted.at(-1);
assert.equal(outline.fill, 'none');
assert.equal(outline.stroke, '#198038');
assert.equal(outline['pointer-events'], 'none');
assert.equal(outline['data-guided-selection-outline'], 'true');
assert(+outline.height > region.bottom() - region.top(), 'Outline covers the whole desired region');
assert.equal(scope.selectWorkspaceTarget(leaf(scope.expressionRoot.args[1])), true, 'Outside attempts are allowed');
assert.equal(advances, 0);
assert.equal(scope.cancelCurrentWorkspaceSelection(), true, 'A wrong selection can be cleared');
assert.equal(advances, 0, 'Reset does not skip the selection task');
assert.equal(scope.selectWorkspaceTarget(leaf(region.args[0])), true, 'A different first click is accepted');
assert.equal(advances, 0);
scope.drawDemoSelectionPrompt();
assert.deepEqual(painted.at(-1), outline, 'The full target stays highlighted while selecting');
assert.equal(scope.selectWorkspaceTarget(leaf(region.args[1])), true, 'Interior taps are accepted');
assert.equal(advances, 0);
assert.equal(scope.selectWorkspaceTarget(leaf(region.args[2])), true);
assert.equal(advances, 1);
assert.deepEqual(JSON.parse(JSON.stringify(points.at(-1).selectionClicks)).map(c => c.path), [[0, 0], [0, 1]],
  'Undo retains the learner selection path');
region = setup();
assert.equal(scope.selectWorkspaceTarget({ node: region, firstPart: 1, lastPart: 2 }), true,
  'A different operation can select a partial region');
assert.equal(scope.selectWorkspaceTarget(leaf(region.args[0])), true);
assert.equal(advances, 2);
region = setup();
assert.equal(scope.selectWorkspaceTarget({ node: scope.expressionRoot, firstPart: 0, lastPart: 1 }), true);
assert.equal(advances, 2, 'Oversized regions do not advance');
assert(scope.cancelCurrentWorkspaceSelection());
assert.equal(scope.selectWorkspaceTarget({ node: scope.expressionRoot, firstPart: 0, lastPart: 0 }), true);
assert.equal(advances, 3, 'An equivalent representation of the desired region is accepted');
assert.equal(scope.selection.node, region, 'Successful selections use the recorded representation for the next tool');
scope.expressionRoot = scope.normalizeExpressionTree(scope.parseParenthesizedExpressionStrict('((x+y)*(x+y))'));
vm.runInContext('layoutExpressionWithSettings(expressionRoot, measure, SETTINGS, 20, 20)', scope);
scope.selection = { node: null, clicks: [] };
scope.step = { type: 'select', expression: '(x+y)', path: [0], firstPart: 0, lastPart: 1 };
assert(scope.selectWorkspaceTarget({ node: scope.expressionRoot.args[1], firstPart: 0, lastPart: 1 }));
assert.equal(advances, 3, 'An identical expression in the wrong location does not advance');
assert(scope.cancelCurrentWorkspaceSelection());
assert(scope.selectWorkspaceTarget({ node: scope.expressionRoot.args[0], firstPart: 0, lastPart: 1 }));
assert.equal(advances, 4, 'The highlighted occurrence advances');
console.log('Tours accept arbitrary attempts, resets, alternate paths, and equivalent ranges while preserving the target and tool scope.');

scope.step = {type:'builder', action:'submit', flowVersion:5};
scope.uiState.stage = 'builder';
scope.uiState.expressionBuilder = {root: scope.expressionRoot.args[0]};
scope.workspaceDisplayBounds = {left:10, top:20, right:410, bottom:220};
scope.drawDemoSelectionPrompt();
assert(+painted.at(-1).width > 400 && +painted.at(-1).height > 200,
  'Completion guidance outlines the entire displayed expression, including unchanged context');

const digitButtons = ['0','1','2','3','4','5','6','7','8','9'].map(value => {
  const classes = new Set();
  return {dataset:{builderAction:'digit', value}, classList:{
    add: (...names) => names.forEach(name => classes.add(name)),
    remove: (...names) => names.forEach(name => classes.delete(name)),
    contains: name => classes.has(name)
  }};
});
const keypad = {querySelectorAll(selector) {
  if (selector.startsWith('.')) return digitButtons.filter(button => button.classList.contains('demo-target-button') || button.classList.contains('demo-blocked-button'));
  const action = selector.match(/^button\[data-builder-action="([^"]+)"\]$/);
  return action ? digitButtons.filter(button => button.dataset.builderAction === action[1]) : digitButtons;
}};
for (const value of ['2','0']) {
  scope.step = {type:'builder', action:'digit', value, flowVersion:5};
  scope.applyDemoButtonHighlights(keypad);
  assert.deepEqual(digitButtons.filter(button => button.classList.contains('demo-target-button')).map(button => button.dataset.value), [value],
    'Each digit gets its own next-click highlight');
}
scope.step = {type:'builder', action:'submit', flowVersion:5};
scope.applyDemoButtonHighlights(keypad);
assert(digitButtons.every(button => !button.classList.contains('demo-target-button')), 'Final entry guidance moves from the keypad to the expression');
