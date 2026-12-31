const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");
const renderer = fs.readFileSync(path.join(projectRoot, "exploded-algebra-renderer.js"), "utf8");
const player = fs.readFileSync(path.join(projectRoot, "exploded-algebra-tool.js"), "utf8");
const context = vm.createContext({ window: {} });
vm.runInContext(renderer, context);

// Exercise the player's actual hit testing against the shared renderer's
// geometry and helpers, including dependencies between these two scripts.
for (const name of ["getSelectionBufferWidth", "distanceFromPointToRect",
    "distanceFromPointToSegment", "getSelectionTargetArea",
    "getInverseHeaderBottom", "collectVisibleObjectCandidates", "findNearestVisibleObject",
    "getCommonPath", "selectionTargetContainingPaths"]) {
    const start = player.indexOf(`        function ${name}(`);
    assert(start >= 0, `Missing selection function ${name}`);
    const end = player.indexOf("\n        function ", start + 1);
    assert(end > start, `Missing end of selection function ${name}`);
    vm.runInContext(player.slice(start, end), context);
}

const ExprNode = vm.runInContext("ExprNode", context);
const settings = vm.runInContext("SETTINGS", context);
const measuring = {
    measureText(text) {
        return { width: String(text).length * 10, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 };
    }
};
const value = text => new ExprNode("value", [], text);

for (const type of ["sum", "prod"]) {
    for (const nested of [false, true]) {
        const pair = new ExprNode(type, [value("12"), value("34")]);
        const root = nested ? new ExprNode(type === "sum" ? "prod" : "sum", [pair, value("56")]) : pair;
        context.layoutExpressionWithSettings(root, measuring, settings, 20, 20);
        context.expressionRoot = root;
        const x = type === "sum" ? pair.left() + 1 : context.relVLine(pair, 1);
        const y = type === "prod" ? pair.top() + 1 : context.relHLine(pair, 1);
        const target = context.findNearestVisibleObject(x, y, "mouse");
        assert.equal(target.node, pair, `${type}: clicking the separator bar must select its operation`);
        assert.equal(target.firstPart, 0);
        assert.equal(target.lastPart, 1);
        const leaf = pair.args[0];
        const leafTarget = context.findNearestVisibleObject((leaf.left() + leaf.right()) / 2,
            (leaf.top() + leaf.bottom()) / 2, "touch");
        assert.equal(leafTarget.node, leaf, `${type}: values must remain individually selectable`);
    }
}

const row = new ExprNode("prod", [value("12"), value("34"), value("56")]);
context.layoutExpressionWithSettings(row, measuring, settings, 20, 20);
context.expressionRoot = row;
const [, second, third] = row.args;
function tapPath(node) {
    const target = context.findNearestVisibleObject(
        (node.left() + node.right()) / 2, (node.top() + node.bottom()) / 2, "touch"
    );
    return [row.args.indexOf(target.node)];
}
const range = context.selectionTargetContainingPaths([tapPath(third), tapPath(second)]);
assert.equal(range.node, row);
assert.equal(range.firstPart, 1);
assert.equal(range.lastPart, 2);

for (const nested of [false, true]) {
    const contents = new ExprNode("sum", [value("x"), value("3")]);
    const inner = new ExprNode("inv", [contents]);
    const inverse = nested ? new ExprNode("inv", [inner]) : inner;
    context.layoutExpressionWithSettings(inverse, measuring, settings, 20, 20);
    context.expressionRoot = inverse;
    for (const frame of nested ? [inverse, inner] : [inner]) {
        const hit = context.findNearestVisibleObject((frame.left() + frame.right()) / 2,
            frame.top() + frame.layout.inverseHeaderHeight / 2, "touch");
        assert.equal(hit.node, frame, "Each inverse's top region selects its own wrapper");
    }
    const leaf = contents.args[0];
    const hit = context.findNearestVisibleObject((leaf.left() + leaf.right()) / 2,
        (leaf.top() + leaf.bottom()) / 2, "touch");
    assert.equal(hit.node, leaf, "Operands stay independently selectable inside purple frames");
    const operationHit = context.findNearestVisibleObject((contents.left() + contents.right()) / 2,
        context.relHLine(contents, 1), "mouse");
    assert.equal(operationHit.node, contents, "A framed sum's operation stays independently selectable");
}

console.log("Selection hit-testing checks passed.");
