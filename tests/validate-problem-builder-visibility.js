const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const player = fs.readFileSync(path.join(root, "exploded-algebra-tool.js"), "utf8");
function extract(source, name, indent) {
  const match = source.match(new RegExp(`${indent}(?:async )?function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n${indent}\\}`));
  assert(match, `Missing ${name}`);
  return match[0];
}

function checkPlayer() {
  const classes = new Set();
  const scope = {
    compilingMoves: false,
    leftPanel: { hidden: false },
    document: { body: { classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); } } } }
  };
  vm.createContext(scope);
  vm.runInContext(extract(player, "syncConventionalStepsVisibility", "        "), scope);
  for (const [level, expected] of [[{}, true], [{ showConventionalSteps: true }, true], [{ showConventionalSteps: false }, true], [null, false]]) {
    scope.level = level;
    assert.equal(vm.runInContext("syncConventionalStepsVisibility(level)", scope), expected);
    assert.equal(scope.leftPanel.hidden, true);
    assert.equal(classes.has("conventional-steps-hidden"), expected);
  }
  scope.ExplodedAlgebraRenderer = { expressionToKatex: () => "0" };
  scope.textToExpression = value => value;
  scope.level = { showConventionalSteps: false, startExpression: "((2)+(3))", initialKatex: "2+3", steps: [{ expression: "((2)+(3))" }, { expression: "(5)", afterKatex: "5" }] };
  scope.LEVELS = [scope.level];
  scope.completedSteps = [true, false];
  scope.buildingStartingExpression = false;
  scope.maybePrepareCompletedLevelExport = () => {};
  scope.levelContent = { replaceChildren() {} };
  scope.updateExerciseMenu = () => {};
  scope.isInteractiveLevel = () => true;
  scope.expressionRoot = {};
  scope.uiState = { mode: "edit", stage: "idle", expressionBuilder: null };
  for (const name of ["updateStepCompletion", "getStepCompletionStates", "renderLevelInfo", "getWorkspaceGoalKatex"]) {
    vm.runInContext(extract(player, name, "        "), scope);
  }
  scope.expressionMatchesParenthesizedText = () => false;
  assert.equal(vm.runInContext("getWorkspaceGoalKatex(level)", scope), "5");
  scope.expressionMatchesParenthesizedText = expression => expression === "(5)";
  vm.runInContext("renderLevelInfo(0)", scope);
  assert.equal(scope.completedSteps[1], true, "Hidden panels must still track the final solution step");
  scope.expressionMatchesParenthesizedText = () => false;
  assert.equal(vm.runInContext("getWorkspaceGoalKatex(level)", scope), "", "A completed exercise has no remaining goal, including after further edits");

  scope.isValidTextBlocks = () => true;
  vm.runInContext(extract(player, "validateChosenLevel", "        "), scope);
  scope.level = { id: "add", title: "Add", startExpression: "(2)", steps: [{ expression: "(2)" }], showConventionalSteps: "no" };
  assert.throws(() => vm.runInContext("validateChosenLevel(level, 'test')", scope), /invalid showConventionalSteps/);
  delete scope.level.showConventionalSteps;
  scope.level.exerciseGuidance = "Old explanation";
  scope.level.exerciseGuidanceIsComplete = true;
  scope.level.steps[0].guidance = "Old hint";
  scope.clonePlainData = data => JSON.parse(JSON.stringify(data));
  scope.isDemoOnlyLevel = () => false;
  scope.getExplodedExpressionTextsForStep = () => [];
  scope.inferVariablesFromExpressionTextForLevel = () => [];
  scope.upgradeLegacyCommuteDemoSteps = () => {};
  const loaded = vm.runInContext("validateChosenLevel(level, 'test')", scope);
  assert.equal(loaded.startExpression, "(2)");
  assert.equal(loaded.steps[0].expression, "(2)");
  assert.equal(loaded.exerciseGuidance, undefined);
  assert.equal(loaded.exerciseGuidanceIsComplete, undefined);
  assert.equal(loaded.steps[0].guidance, undefined);
}

checkPlayer();
console.log("Player compatibility checks for legacy step visibility passed.");


function checkImportAndExport() {
  const scope = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(root, "exploded-algebra-renderer.js"), "utf8"), scope);
  vm.runInContext("const ExplodedAlgebraRenderer = window.ExplodedAlgebraRenderer;", scope);
  const names = [
    "isDemoOnlyLevel", "textToExpression", "findMatchingCloseParen", "isWrappedBySingleOuterPair",
    "splitTopLevelByOperator", "findTopLevelOperatorIndex", "parseParenthesizedExpressionStrict",
    "makeInverseNode", "normalizeExpressionTree", "expressionToFullyParenthesizedText",
    "traversePreOrder", "sameExpression", "cloneNode", "getNodeAtPath", "getWholeNumberBigIntFromNode",
    "evaluateNumericalRewriteNodeExactly", "greatestCommonDivisorBigInt", "makeExactRational",
    "addExactRationals", "multiplyExactRationals", "exactRationalsAreEqual",
    "inferRecordedNumericalReplacement", "inspectMoveHistory", "getPrescribedNumericalRewriteChoices",
    "canNumericalRewrite", "makePrescribedNumericalGuide", "numericalRewriteNodesHaveSameStructure",
    "normalizeCloneForMatching", "isValueNode", "isInvNode", "makeSumFromTerms", "makeProductFromFactors",
    "isAlwaysZeroExpression", "hasKnownZeroDivisor", "getRecordedInsertionTool", "isValidRecordedRewrite",
    "recordedInsertionTool", "isRecordedRewriteTool", "getMatchingPlaybackRewrites", "getPlaybackRewriteChoices",
    "isNumericalBuilderTool", "isToolActuallyApplicable", "activateTool",
    "commitRestrictedNumericalRewrite", "applyPrescribedNumericalRewrite", "isDemoActionAllowed"
  ];
  vm.runInContext(names.map(name => extract(player, name, "        ")).join("\n"), scope);
  scope.captureGuidedUndoPoint = () => null;
  scope.rememberGuidedUndoPoint = () => {};
  scope.renderToolArea = () => {};
  scope.drawExpression = () => {};
  scope.isNumericalRewriteTool = tool => tool === "numericalRewrite";

  const initial = "((x)+(2)+(4))";
  const undone = "((x)+(6))";
  const intermediate = "((x)+((3)*(2)))";
  const final = "((x)+(1)+(5))";
  const makeMove = (before, source, firstPart, lastPart, expression) => [
    { type: "select", expression: source, path: [], firstPart, lastPart, beforeExpression: before },
    { type: "tool", tool: "numericalRewrite", beforeExpression: before, afterExpression: before },
    { type: "builder", action: "digit", value: "9", beforeExpression: before, afterExpression: before },
    { type: "builder", action: "undo", beforeExpression: before, afterExpression: before },
    { type: "builder", action: "submit", beforeExpression: before, afterExpression: expression }
  ];
  scope.history = {
    kind: "demoOnly",
    startExpression: initial,
    finalExpression: final,
    recordedActions: [
      ...makeMove(initial, "((2)+(4))", 1, 2, undone),
      { type: "undo", beforeExpression: undone, afterExpression: initial },
      ...makeMove(initial, "((2)+(4))", 1, 2, intermediate),
      ...makeMove(intermediate, "((3)*(2))", 1, 1, final)
    ]
  };
  scope.history.demo = { steps: scope.history.recordedActions.map(({ type, tool, action, expression, path, firstPart, lastPart }) =>
    ({ type, tool, action, expression, path, firstPart, lastPart })) };
  // Existing downloads sometimes recorded only the starting side of a tool action.
  scope.history.recordedActions[10].afterExpression = initial;
  scope.imported = vm.runInContext("inspectMoveHistory(history)", scope);
  assert.deepEqual(Array.from(scope.imported.moves, move => move.expression), [intermediate, final]);
  assert.equal(scope.imported.moves[0].numericalRewrite.to, "((3)*(2))");
  assert(!scope.imported.moves.some(move => move.actions.some(action => action.action === "undo" || action.value === "9")));
  assert.equal(scope.imported.moves[1].numericalRewrite.to, "((1)+(5))",
    "Recover a legacy replacement that has flattened into its surrounding sum");

  const exported = {
    ...scope.history,
    recordedActions: scope.imported.moves.flatMap(move => move.actions),
    demo: { steps: scope.imported.moves.flatMap(move => move.demo) }
  };
  scope.exported = exported;

  const data = { r: scope.imported.moves.map(move => [move.numericalRewrite.from, move.numericalRewrite.to]) };
  scope.exported = { playbackData: data };
  scope.prescribedGuide = vm.runInContext("makePrescribedNumericalGuide(exported)", scope);
  assert.equal(scope.prescribedGuide.rewrites.length, 2);
  scope.usedNumericalRewrites = new Set();
  scope.buildingStartingExpression = false;
  scope.getCurrentDemoStep = () => null;
  scope.isDemoModeActive = () => false;
  scope.prescribedRewritesEnabled = true;
  scope.uiState = { stage: "idle" };
  assert.deepEqual(Array.from(vm.runInContext("getPrescribedNumericalRewriteChoices(textToExpression('((2)+(4))'))", scope)),
    ["((3)*(2))"]);
  assert.deepEqual(Array.from(vm.runInContext("getPrescribedNumericalRewriteChoices(textToExpression('((3)*(2))'))", scope)),
    ["((1)+(5))"], "Later matching rewrites are available");
  assert.deepEqual(Array.from(vm.runInContext("getPrescribedNumericalRewriteChoices(textToExpression('((4)+(2))'))", scope)), [],
    "Recorded operand order matters");
  assert.deepEqual(Array.from(vm.runInContext("getPrescribedNumericalRewriteChoices(textToExpression('(6)'))", scope)), [],
    "Matching the numerical value is insufficient");
  let selected = "((2)+(4))";
  const events = [];
  scope.cloneSelectedRangeNode = () => scope.textToExpression(selected);
  scope.getExpressionTextForTrace = () => initial;
  scope.recordCurrentSelectionForSolution = () => events.push("select");
  scope.recordToolForSolution = tool => events.push(tool);
  scope.solutionRecorder = { actions: [] };
  scope.recordActionForSolution = (action, value) => scope.solutionRecorder.actions.push({ action, value });
  scope.replaceSelectedRange = replacement => events.push(scope.expressionToFullyParenthesizedText(replacement));
  scope.finishOperation = () => {
    scope.uiState.stage = "idle";
    events.push("finish");
  };
  vm.runInContext("activateTool('numericalEquivalence')", scope);
  assert.equal(scope.uiState.stage, "numericalChoices");
  assert.deepEqual(events, [], "Opening a single-choice menu has no mathematical effect");
  scope.applyPrescribedNumericalRewrite("((3)*(2))");
  assert.deepEqual(events.splice(0), ["select", "numericalRewrite", "((3)*(2))", "finish"]);
  assert.deepEqual([...scope.usedNumericalRewrites], [0]);
  assert.equal(scope.solutionRecorder.actions.at(-1).numericalRewrite.to, "((3)*(2))");
  vm.runInContext("activateTool('numericalRewrite')", scope);
  scope.applyPrescribedNumericalRewrite("((3)*(2))");
  assert.deepEqual(events.splice(0), ["select", "numericalRewrite", "((3)*(2))", "finish"]);
  assert.deepEqual([...scope.usedNumericalRewrites], [0], "Reusing a rewrite does not add a checkpoint");
  selected = "((3)*(2))";
  vm.runInContext("activateTool('numericalRewrite')", scope);
  scope.applyPrescribedNumericalRewrite("((1)+(5))");
  assert.deepEqual(events.splice(0), ["select", "numericalRewrite", "((1)+(5))", "finish"]);
  assert.deepEqual([...scope.usedNumericalRewrites], [0, 1]);
  assert.deepEqual(Array.from(scope.getPrescribedNumericalRewriteChoices()), ["((1)+(5))"]);
  const repeated = { playbackData: { r: [data.r[0], data.r[0], data.r[1]] } };
  scope.repeated = repeated;
  assert.equal(vm.runInContext("makePrescribedNumericalGuide(repeated).rewrites.length", scope), 3,
    "Identical rewrites must remain separate checkpoints");
  scope.cloneSelectedRangeNode = () => vm.runInContext("textToExpression('((1)/((2)+(3)))')", scope);
  scope.prescribedRewritesEnabled = false;
  assert.equal(vm.runInContext("canNumericalRewrite()", scope), true, "Free mode allows nested exact numerical expressions");

}

checkImportAndExport();
console.log("Move import, step selection, numerical choices, and level export passed.");

const notationScope = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, "conventional-notation.js"), "utf8") +
  "\nthis.notation = ExplodedAlgebraNotation;", notationScope);
const { verify } = notationScope.notation;
assert.equal(verify("((2)*(3))", "2 x 3"), "2\\times 3");
assert.equal(verify("((2)*(3))", "2x3"), "2\\times 3");
assert.equal(verify("((2)*(3))", "2⋅3"), "2\\cdot 3");
assert.equal(verify("((2)*(x))", "2x"), "2x");
assert.equal(verify("((1)/(x))", "x^-1"), "x^{-1}");
assert.equal(verify("((x)*(x))", "x²"), "x^{2}");
assert.equal(verify("((x)*(x))", "x^{1+1}"), "x^{1+1}");
assert.equal(verify("((x)*(x))", "x(x)"), "x(x)");
assert.equal(verify("(((1)/(2))*(x))", "\\frac{x}{2}"), "\\frac{x}{2}");
assert.equal(verify("(((1)/(2))*(x))", "x÷2"), "x\\div 2");
assert.equal(verify("(((1)/(2))*(x))", "x/2"), "x\\div 2");
assert.equal(verify("((x)*(x))", "\\frac{x^3}{x}"), "\\frac{x^{3}}{x}");
assert.equal(verify("((x)*(x))", "\\left(x\\right)^2"), "\\left(x\\right)^{2}");
assert.equal(verify("((x)*(x))", "(x+1)(x-1)+1"), "(x+1)(x-1)+1");
assert.throws(() => verify("((x)*(x))", "x^3"), /not equivalent/);
assert.throws(() => verify("((x)*(x))", "x++"), /complete expression/);
assert.throws(() => verify("((x)*(x))", "x^2/(x-x)"), /zero/);
assert.throws(() => verify("((x)*(x))", "\\left(x)^2"), /Expected/);
assert.throws(() => verify("((x)*(x))", "x^{1/2}"), /integer exponent/);
console.log("Conventional notation syntax and exact equivalence checks passed.");

