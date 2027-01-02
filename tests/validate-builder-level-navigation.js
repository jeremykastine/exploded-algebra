const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.resolve(__dirname, "..", "exploded-algebra-tool.js"), "utf8");

function extractFunction(name) {
    const match = source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
    assert(match, `Could not extract ${name}`);
    return match[0];
}

const functionNames = [
    "makePlaceholderNode",
    "isBuilderPlaceholder",
    "cloneBuilderNodeForHistory",
    "cloneBuilderMoveCycle",
    "getNodeAtPath",
    "setNodeAtPath",
    "getDirectBuilderCurrentNode",
    "directBuilderExpectsValue",
    "clearIntegratedBuilderActiveState",
    "rememberIntegratedBuilderOperation",
    "setDirectBuilderCurrentValue",
    "placeDirectBuilderOperationAtLowestLevel",
    "appendDirectBuilderDigit",
    "enterDirectBuilderValue",
    "getDirectBuilderLastOperation",
    "directBuilderOperationPrefix",
    "pathStartsWith",
    "makeDirectBuilderOperation",
    "installLiftedDirectBuilderOperation",
    "combineDirectBuilderContext",
    "cycleDirectBuilderOperationToLowestLevel",
    "canMoveDirectBuilderOperationUp",
    "moveDirectBuilderOperationUp",
    "canCycleDirectBuilderOperationWithButton",
    "insertDirectBuilderOperation",
    "enterDirectBuilderInverse",
    "buildExpressionBuilderHtml",
    "builderValidationFailed",
    "legacyBuilderNeedsProduct",
    "performCompactButton",
    "getCurrentDemoStep",
    "builderAllowsVariables",
    "hidesNegativeOneAndInverses",
    "builderAllowsNegativeOne",
    "getBuilderOperationTypes",
    "appendIntegratedBuilderDigit",
    "enterIntegratedBuilderValue",
    "insertIntegratedBuilderOperation",
    "enterIntegratedBuilderInverse",
    "performBuilderAction",
    "isDemoBuilderActionAllowed",
    "makeTourBuilderEntrySteps",
    "expandTourRewriteEntries"
];

const context = {
    getCurrentLevel: () => null,
    BUILDER_VARIABLES: ["x", "y", "z"],
    ExprNode: class ExprNode {
        constructor(type, args = [], value = null) {
            this.type = type;
            this.args = args;
            this.value = value;
        }
    },
    uiState: { expressionBuilder: null, message: "", stage: "builder" },
    isIntegratedExpressionBuilder: builder => !!builder && builder.flowVersion >= 3,
    getBuilderSymbolIcon: () => "<svg></svg>",
    getCurrentDemoSteps: () => context.demoSteps || [],
    isDemoModeActive: () => true,
    demoStepIndex: 0,
    expressionRoot: null,
    isDirectNotationExpressionBuilder: builder => !!builder && builder.flowVersion >= 5,
    valueNode: value => new context.ExprNode("value", [], String(value)),
    pushExpressionBuilderUndoState() {},
    renderToolArea() {},
    refreshExpressionBuilderPreview() {}
};
Object.assign(context, { recordSessionStep() {} });
vm.createContext(context);
vm.runInContext(`${functionNames.map(extractFunction).join("\n\n")}
this.api = { ${functionNames.join(", ")} };`, context);

const value = text => new context.ExprNode("value", [], text);
const makeBuilder = root => ({
    flowVersion: 5,
    root,
    currentPath: [],
    lastOperation: null,
    moveCycle: null,
    history: []
});
const assertJsonEqual = (actual, expected, message) => {
    assert.equal(JSON.stringify(actual), JSON.stringify(expected), message);
};
const assertNoAdjacentMatchingOperations = node => {
    if (!node || !Array.isArray(node.args)) return;
    node.args.forEach(child => {
        assert.notEqual(
            child && child.type,
            node.type === "sum" || node.type === "prod" ? node.type : "",
            `A ${node.type} must not directly contain another ${node.type}`
        );
        assertNoAdjacentMatchingOperations(child);
    });
};

const flattened = makeBuilder(value("2"));
context.uiState.expressionBuilder = flattened;
context.api.placeDirectBuilderOperationAtLowestLevel(flattened, "sum");
context.api.setDirectBuilderCurrentValue(flattened, "3");
context.api.placeDirectBuilderOperationAtLowestLevel(flattened, "sum");
context.api.setDirectBuilderCurrentValue(flattened, "4");
assert.equal(flattened.root.type, "sum", "Addition must be represented by a real exploded-notation sum node");
assert.equal(flattened.root.isBuilderSequence, undefined, "New builds must not create diagonal builder sequences");
assert.equal(flattened.root.args.length, 3, "Repeated addition must flatten immediately into one sum");
assertJsonEqual(flattened.root.args.map(node => node.value), ["2", "3", "4"], "Flattening must preserve entry order");
assertJsonEqual(flattened.lastOperation, { path: [], index: 1 }, "The latest flattened separator must remain the navigation target");

const nested = makeBuilder(new context.ExprNode("sum", [value("2"), value("3")], null));
nested.currentPath = [1];
context.uiState.expressionBuilder = nested;
context.api.placeDirectBuilderOperationAtLowestLevel(nested, "prod");
assert.equal(nested.root.args[1].type, "prod", "A different operation must be created directly around the latest value");
assert.equal(context.api.isBuilderPlaceholder(nested.root.args[1].args[1]), true, "A pending operation must expose one empty operand in exploded notation");
assertJsonEqual(nested.lastOperation, { path: [1], index: 0 }, "The repeated-operation cycle must target the most recently entered operation");
assert.equal(context.api.canCycleDirectBuilderOperationWithButton(nested, "prod"), true, "The pending matching operation button must remain enabled for cycling");
assert.equal(context.api.canCycleDirectBuilderOperationWithButton(nested, "sum"), false, "The other operation must not cycle a pending multiplication");
assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "Pressing multiplication again must move the pending multiplication up");
assert.equal(nested.root.type, "prod", "Moving multiplication up must make it the outer exploded operation");
assert.equal(nested.root.args[0].type, "sum", "The earlier sum must become multiplication's left input");
assertJsonEqual(nested.currentPath, [1], "The entry cursor must continue to follow the moved right input");
assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "Pressing again at the highest level must cycle to the lowest placement");
assert.equal(nested.root.type, "sum", "Cycling must restore the earlier outer sum");
assert.equal(nested.root.args[1].type, "prod", "Cycling must restore the multiplication around its original value");
context.api.setDirectBuilderCurrentValue(nested, "4");
assert.equal(context.api.canCycleDirectBuilderOperationWithButton(nested, "prod"), false, "Level cycling must end once the right-hand value has been entered");

const product = new context.ExprNode("prod", [value("3"), value("4")], null);
const flattenedAfterMove = makeBuilder(new context.ExprNode("sum", [value("2"), product], null));
flattenedAfterMove.currentPath = [1, 1];
context.uiState.expressionBuilder = flattenedAfterMove;
context.api.placeDirectBuilderOperationAtLowestLevel(flattenedAfterMove, "sum");
assertJsonEqual(flattenedAfterMove.lastOperation, { path: [1, 1], index: 0 }, "A new operation must begin at the deepest latest value");
assert.equal(context.api.insertDirectBuilderOperation("sum"), true, "A repeated addition press must move the deepest pending operation across its surrounding product");
context.api.setDirectBuilderCurrentValue(flattenedAfterMove, "5");
assert.equal(flattenedAfterMove.root.type, "sum", "A moved operation must flatten when it reaches a matching exploded level");
assert.equal(flattenedAfterMove.root.args.length, 3, "A moved addition must flatten into the matching outer sum");
assert.equal(flattenedAfterMove.root.args[1].type, "prod", "Moving the latest sum must preserve the product below it");
assert.equal(flattenedAfterMove.root.args[2].value, "5", "The moved operation must retain its latest right input");
assertNoAdjacentMatchingOperations(flattenedAfterMove.root);

const sumInsideProduct = makeBuilder(new context.ExprNode("prod", [
    value("2"),
    new context.ExprNode("sum", [value("3"), value("4")], null)
], null));
sumInsideProduct.currentPath = [1, 1];
context.uiState.expressionBuilder = sumInsideProduct;
assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "A multiplication must begin at the lowest level inside the sum");
assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "A repeated multiplication must lift into the matching outer product");
context.api.setDirectBuilderCurrentValue(sumInsideProduct, "5");
assert.equal(sumInsideProduct.root.type, "prod");
assert.equal(sumInsideProduct.root.args.length, 3, "A lifted multiplication must flatten into the matching outer product");
assert.equal(sumInsideProduct.root.args[1].type, "sum", "The intervening sum must retain its grouping inside the product");
assert.equal(sumInsideProduct.root.args[2].value, "5");
assertNoAdjacentMatchingOperations(sumInsideProduct.root);

const groupedCycle = makeBuilder(new context.ExprNode("sum", [value("2"), value("3"), value("4")], null));
groupedCycle.currentPath = [2];
context.uiState.expressionBuilder = groupedCycle;

assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "The first multiplication press must use the lowest level");
assert.equal(groupedCycle.root.args[2].type, "prod");
assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "The second multiplication press must absorb one preceding addend");
assert.equal(groupedCycle.root.type, "sum");
assert.equal(groupedCycle.root.args.length, 2);
assert.equal(groupedCycle.root.args[1].type, "prod");
assertJsonEqual(
    groupedCycle.root.args[1].args[0].args.map(node => node.value),
    ["3", "4"],
    "The second press must produce a pending 2 + (3 + 4) × □"
);

assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "The third multiplication press must absorb the next preceding addend");
assert.equal(groupedCycle.root.type, "prod");
assertJsonEqual(
    groupedCycle.root.args[0].args.map(node => node.value),
    ["2", "3", "4"],
    "The third press must produce a pending (2 + 3 + 4) × □"
);

assert.equal(context.api.insertDirectBuilderOperation("prod"), true, "A fourth multiplication press must wrap to the lowest placement");
assert.equal(groupedCycle.root.type, "sum");
assertJsonEqual(groupedCycle.root.args.slice(0, 2).map(node => node.value), ["2", "3"]);
assert.equal(groupedCycle.root.args[2].type, "prod");
assert.equal(context.api.isBuilderPlaceholder(groupedCycle.root.args[2].args[1]), true, "Cycling must return to the pending lowest placement");
context.api.setDirectBuilderCurrentValue(groupedCycle, "5");
assertJsonEqual(groupedCycle.root.args[2].args.map(node => node.value), ["4", "5"], "Entering the value after cycling must complete 2 + 3 + 4 × 5");
assert.equal(groupedCycle.moveCycle, null, "Completing the cycle must clear its saved starting position");
assertNoAdjacentMatchingOperations(groupedCycle.root);

const inverseBuilder = makeBuilder(new context.ExprNode("inv", [value("2")], null));
inverseBuilder.currentPath = [0];
context.uiState.expressionBuilder = inverseBuilder;

assert.equal(context.api.insertDirectBuilderOperation("sum"), true, "The first addition press inside an inverse must use the lowest level");
assert.equal(context.api.insertDirectBuilderOperation("sum"), true, "The next addition press must move the pending operation outside the inverse");
assert.equal(inverseBuilder.root.type, "sum", "The addition must become a real exploded sum outside the inverse");
assert.equal(inverseBuilder.root.args[0].type, "inv", "The inverse of the left input must remain intact");
assert.equal(inverseBuilder.root.args[0].args[0].value, "2", "Only the left side must remain inside the inverse");
assertJsonEqual(inverseBuilder.lastOperation, { path: [], index: 0 }, "Leaving an inverse must not create a redundant navigation level");
assert.equal(context.api.insertDirectBuilderOperation("sum"), true, "Another addition press must cycle the pending operation back inside the inverse");
assert.equal(inverseBuilder.root.type, "inv");
assert.equal(inverseBuilder.root.args[0].type, "sum");
assertNoAdjacentMatchingOperations(inverseBuilder.root);

for (const variable of context.BUILDER_VARIABLES) {
    const valueThenVariable = makeBuilder(value("2"));
    context.uiState.expressionBuilder = valueThenVariable;
    const before = JSON.stringify(valueThenVariable);
    assert.equal(context.api.enterDirectBuilderValue(variable), false, `${variable} after a value must require an operation`);
    assert.equal(JSON.stringify(valueThenVariable), before, "A rejected variable must not change the builder");
    assert.equal(context.uiState.message, "", "A rejected entry must not create a message");
    assert.equal(context.api.insertDirectBuilderOperation("prod"), true);
    assert.equal(context.api.enterDirectBuilderValue(variable), true);
    assertJsonEqual(valueThenVariable.root.args.map(node => node.value), ["2", variable], "An explicit Times press must create the product");
}

const valueThenNegativeOne = makeBuilder(new context.ExprNode("prod", [value("2"), value("3")], null));
valueThenNegativeOne.currentPath = [1];
context.uiState.expressionBuilder = valueThenNegativeOne;
assert.equal(context.api.enterDirectBuilderValue("-1"), false, "negative one after a value must require an explicit operation");
assert.equal(valueThenNegativeOne.root.type, "prod");
assert.equal(valueThenNegativeOne.root.args[1].value, "3", "Rejected implicit addition must leave the expression unchanged");

const valueThenInverse = makeBuilder(new context.ExprNode("sum", [value("2"), value("3")], null));
valueThenInverse.currentPath = [1];
context.uiState.expressionBuilder = valueThenInverse;
const beforeInverse = JSON.stringify(valueThenInverse);
assert.equal(context.api.enterDirectBuilderInverse(), false, "An inverse after a value must require an operation");
assert.equal(JSON.stringify(valueThenInverse), beforeInverse);
assert.equal(context.api.insertDirectBuilderOperation("prod"), true);
assert.equal(context.api.enterDirectBuilderInverse(), true, "An inverse must work after explicit Times");
assert.equal(valueThenInverse.root.type, "sum");
assert.equal(valueThenInverse.root.args[1].type, "prod");
assert.equal(valueThenInverse.root.args[1].args[0].value, "3");
assert.equal(valueThenInverse.root.args[1].args[1].type, "inv");
assert.equal(context.api.isBuilderPlaceholder(valueThenInverse.root.args[1].args[1].args[0]), true);
assertJsonEqual(valueThenInverse.currentPath, [1, 1, 0], "Entry must move inside the explicitly multiplied inverse");

const negativeOneThenDigit = makeBuilder(value("-1"));
context.uiState.expressionBuilder = negativeOneThenDigit;
assert.equal(context.api.appendDirectBuilderDigit("4"), false, "A digit after negative one must require an operation");
assert.equal(negativeOneThenDigit.root.value, "-1");
assert.equal(context.api.insertDirectBuilderOperation("prod"), true);
assert.equal(context.api.appendDirectBuilderDigit("4"), true);
assert.equal(negativeOneThenDigit.root.type, "prod");
assertJsonEqual(negativeOneThenDigit.root.args.map(node => node.value), ["-1", "4"], "Explicit multiplication after negative one must use the lowest level");

const digits = makeBuilder(context.api.makePlaceholderNode());
context.uiState.expressionBuilder = digits;
assert.equal(context.api.appendDirectBuilderDigit("8"), true);
assert.equal(context.api.appendDirectBuilderDigit("2"), true);
assert.equal(digits.root.value, "82", "Successive digits must remain one number");
assert.equal(context.api.enterDirectBuilderValue("x"), false);
assert.equal(context.api.insertDirectBuilderOperation("sum"), true);
assert.equal(context.api.enterDirectBuilderValue("x"), true);
assertJsonEqual(digits.root.args.map(node => node.value), ["82", "x"]);
const pending = makeBuilder(context.api.makePlaceholderNode());
context.uiState.expressionBuilder = pending;
assert.equal(context.api.insertDirectBuilderOperation("sum"), false);
assert.equal(context.api.insertDirectBuilderOperation("prod"), false);
assert.equal(context.uiState.message, "");
assert(!context.api.buildExpressionBuilderHtml().includes(" disabled"), "Unavailable builder buttons must remain visually enabled");
assert.equal(context.api.builderValidationFailed("incorrect entry"), false);
assert.equal(context.uiState.message, "", "Invalid Submit must remain silent");

// Old recordings must request a real Times action rather than restore shortcuts.
const imported = makeBuilder(value("8"));
context.uiState.expressionBuilder = imported;
context.demoSteps = [{ type: "builder", action: "value", value: "x" }];
assert.equal(context.api.getCurrentDemoStep().action, "pendingOperation");
assert.equal(context.api.getCurrentDemoStep().legacyExplicitOperation, true);
context.api.insertDirectBuilderOperation("prod");
assert.equal(context.api.getCurrentDemoStep().action, "value");
context.uiState.expressionBuilder = makeBuilder(value("8"));
const replayed = [];
context.performBuilderAction = (action, entry) => {
    replayed.push([action, entry]);
    return action === "pendingOperation" ? context.api.insertDirectBuilderOperation(entry)
        : context.api.enterDirectBuilderValue(entry);
};
assert.equal(context.api.performCompactButton("value:x"), true);
assertJsonEqual(replayed, [["pendingOperation", "prod"], ["value", "x"]]);
assertJsonEqual(context.uiState.expressionBuilder.root.args.map(node => node.value), ["8", "x"]);
// Button and keyboard actions use the same silent restriction checks.
context.isDemoModeActive = () => false;
context.isDemoBuilderActionAllowed = () => true;
context.isNumericalBuilderTool = tool => ["evaluate", "factorNumber"].includes(tool);
context.isNumericalRewriteTool = () => false;
context.captureGuidedUndoPoint = () => null;
context.getExpressionTextForTrace = () => "";
let recorded = 0;
context.recordBuilderForSolution = () => { recorded++; };
context.rememberGuidedUndoPoint = () => {};
context.advanceDemoStep = () => {};
context.uiState.expressionBuilder = { ...makeBuilder(value("8")), tool: "evaluate" };
const numericBefore = JSON.stringify(context.uiState.expressionBuilder);
for (const [action, entry] of [["value", "x"], ["cycleVariable", "y"], ["negativeOne", ""],
    ["pendingOperation", "prod"], ["pendingOperation", "sum"], ["enterInverse", ""]]) {
    assert.equal(context.api.performBuilderAction(action, entry), false);
    assert.equal(JSON.stringify(context.uiState.expressionBuilder), numericBefore);
    assert.equal(context.uiState.message, "");
}
assert(!context.api.buildExpressionBuilderHtml().includes(" disabled"), "Restricted numerical-builder buttons must stay visually enabled");
assert.equal(context.api.performBuilderAction("digit", "2"), true);
assert.equal(context.uiState.expressionBuilder.root.value, "82");
assert.equal(recorded, 1, "Rejected presses must not enter the recording");
context.uiState.expressionBuilder = { ...makeBuilder(value("8")), tool: "studentInitial" };
assert.equal(context.api.performBuilderAction("value", "x"), false);
assert.equal(context.api.performBuilderAction("enterInverse"), false);
assert.equal(context.uiState.expressionBuilder.root.value, "8");
assert.equal(recorded, 1);
console.log("Explicit builder operations, silent invalid entries, enabled buttons, level navigation, and old recording imports passed.");

// Replacements recorded as one choice must teach actual current-builder keys.
const parser = require('./validate-what-is-tours').createEngine().scope;
context.textToExpression = text => parser.textToExpression(text);
context.cloneNode = parser.cloneNode;
context.normalizeExpressionTree = parser.normalizeExpressionTree;
context.clonePlainData = value => JSON.parse(JSON.stringify(value));
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '../exercises/intro-expand-and-combine.json'), 'utf8'));
const originalSolution = JSON.stringify(fixture.solution);
const expanded = context.api.expandTourRewriteEntries(fixture.solution);
assert.equal(JSON.stringify(fixture.solution), originalSolution, 'Tour entry expansion preserves the original recording');
const twenty = expanded.findIndex(step => step.numericalRewrite?.to === '(20)');
assertJsonEqual(expanded.slice(twenty - 2, twenty + 1).map(({action, value}) => [action, value]),
    [['digit', '2'], ['digit', '0'], ['submit', undefined]], 'The 4 times 5 rewrite requires 2, then 0, then expression completion');
assert(!expanded.some(step => step.action === 'chooseNumericalRewrite'), 'Guided Mode A has no completed-replacement choice to skip entry');
const recordedEntry = [{type:'builder', action:'digit', value:'7', flowVersion:5}, {type:'builder', action:'submit', flowVersion:5}];
assertJsonEqual(context.api.expandTourRewriteEntries(recordedEntry), recordedEntry, 'Existing recorded key presses remain intact');
for(const [variable,expected] of [['x',[['value','x']]],['y',[['value','x'],['cycleVariable','y']]],
    ['z',[['value','x'],['cycleVariable','y'],['cycleVariable','z']]]]) {
    assertJsonEqual(context.api.makeTourBuilderEntrySteps(parser.textToExpression('('+variable+')')).slice(0,-1)
        .map(({action,value})=>[action,value]),expected,'Guided entries use the ordinary XYZ cycle');
}

context.isDemoModeActive = () => true;
context.isNumericalRewriteTool = tool => tool === 'numericalRewrite';
context.isDemoBuilderActionAllowed = context.api.isDemoBuilderActionAllowed;
context.restoringGuidedUndo = false;
context.guidedUndoHistory = [];
context.stableExpressionState = null;
context.solutionRecorder = null;
context.buildingStartingExpression = false;
context.advanceDemoStep = () => { context.demoStepIndex++; };
context.submitExpressionBuilder = () => { context.uiState.expressionBuilder = null; return true; };
function replayEntry(text) {
    const target = parser.normalizeExpressionTree(parser.textToExpression(text));
    const steps = context.api.makeTourBuilderEntrySteps(target);
    const builder = {...makeBuilder(context.api.makePlaceholderNode()), tool:'numericalRewrite'};
    context.uiState = {stage:'builder', expressionBuilder:builder, message:''};
    context.expressionRoot = builder.root;
    context.demoSteps = steps;
    context.demoStepIndex = 0;
    assert.equal(context.api.performBuilderAction('submit'), false, 'Completion cannot skip the guided entry');
    for (const step of steps.slice(0, -1)) {
        if (step.action === 'digit') {
            const wrong = step.value === '9' ? '8' : '9';
            assert.equal(context.api.performBuilderAction('digit', wrong), false, 'Only the highlighted digit is accepted');
        }
        assert.equal(context.api.performBuilderAction(step.action, step.value), true, text + ': ' + JSON.stringify(step));
    }
    assert.equal(parser.expressionToFullyParenthesizedText(builder.root), parser.expressionToFullyParenthesizedText(target),
        'Actual builder key presses must produce the requested expression: ' + text);
    assert.equal(context.api.performBuilderAction('submit'), true);
    assert.equal(context.demoStepIndex, steps.length, 'The final expression click completes the guided entry');
}
for (const text of ['(20)', '(100)', '((2)*(2))', '((2)+((3)*(4)))', '(((2)+(3))*(4))',
    '((1)/((2)*(3)))', '(((1)/((2)*(3)))*(4))', '(((1)/(2))+(3))',
    '((((2)*(3))+((4)*(5)))*(6))', '((2)*(((3)+(4))*(5)))',
    '(((-1)*(x))+((1)/((2)+(y))))', '(((1)/((1)/((2)*(3))))*(4))']) replayEntry(text);
let nextTree = 0;
const tree = depth => {
    nextTree = (nextTree * 1664525 + 1013904223) >>> 0;
    if (!depth || nextTree % 4 === 0) return ['(2)', '(0)', '(20)', '(x)', '(-1)'][nextTree % 5];
    if (nextTree % 4 === 1) return '((1)/' + tree(depth - 1) + ')';
    const op = nextTree % 4 === 2 ? '+' : '*';
    return '(' + tree(depth - 1) + op + tree(depth - 1) + ')';
};
for (let sample = 0; sample < 100; sample++) replayEntry(tree(4));
console.log('Guided Mode A expands replacement choices into gated digit, operation, inverse and completion clicks that reproduce the target tree.');
