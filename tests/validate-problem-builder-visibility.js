const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const codec = require("../moves-codec");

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


// JSON import/export and the seven modes are covered end to end by
// validate-exercise-modes-browser.js. Compressed-link sharing is retired.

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

