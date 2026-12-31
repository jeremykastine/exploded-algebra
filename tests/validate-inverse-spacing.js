const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "exploded-algebra-renderer.js"), "utf8"), context);
const renderer = context.window.ExplodedAlgebraRenderer;
const settings = renderer.SETTINGS;

// Geometry captured by executing the last solid inverse renderer, commit
// 04d88ad978bb4aab32cfabd47d0da4d63d3851b1. Its padding helpers match the
// December 20 implementation (be0cab0bafafc0a989485a1cc726ee1931d13b02).
// Wide operands isolate parent/child spacing from the wider INV lettering.
const historicalGeometry = [{"scale":0.5,"expression":{"type":"sum","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]},{"type":"value","value":"7"}]},"geometry":["sum",null,20,20,71,94.8,[0,71],[0,17.5,77.3,94.8],[["value","5",53,20,5,7.5,[0,5],[0,7.5],[]],["inv",null,20,47.5,71,39.8,[0,6,65,71],[0,16.7,21.5,39.8],[["prod",null,30.5,71.4,50,7.5,[0,25,50],[0,7.5],[["value","123",30.5,71.4,15,7.5,[0,15],[0,7.5],[]],["value","456",65.5,71.4,15,7.5,[0,15],[0,7.5],[]]]]]],["value","7",53,107.3,5,7.5,[0,5],[0,7.5],[]]]]},{"scale":0.5,"expression":{"type":"prod","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"sum","args":[{"type":"value","value":"12345"},{"type":"value","value":"67890"}]}]},{"type":"value","value":"7"}]},"geometry":["prod",null,20,20,96,67.3,[0,15,81,96],[0,67.3],[["value","5",20,49.9,5,7.5,[0,5],[0,7.5],[]],["inv",null,45,20,46,67.3,[0,6,40,46],[0,16.7,21.5,67.3],[["sum",null,55.5,43.9,25,35,[0,25],[0,17.5,35],[["value","12345",55.5,43.9,25,7.5,[0,25],[0,7.5],[]],["value","67890",55.5,71.4,25,7.5,[0,25],[0,7.5],[]]]]]],["value","7",111,49.9,5,7.5,[0,5],[0,7.5],[]]]]},{"scale":0.5,"expression":{"type":"inv","args":[{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]}]},"geometry":["inv",null,20,20,92,72.1,[0,6,86,92],[0,16.7,21.5,72.1],[["inv",null,30.5,43.9,71,39.8,[0,6,65,71],[0,16.7,21.5,39.8],[["prod",null,41,67.80000000000001,50,7.5,[0,25,50],[0,7.5],[["value","123",41,67.80000000000001,15,7.5,[0,15],[0,7.5],[]],["value","456",76,67.80000000000001,15,7.5,[0,15],[0,7.5],[]]]]]]]]},{"scale":1,"expression":{"type":"sum","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]},{"type":"value","value":"7"}]},"geometry":["sum",null,20,20,142,187.76,[0,142],[0,35,152.76,187.76],[["value","5",86,20,10,15,[0,10],[0,15],[]],["inv",null,20,75,142,77.76,[0,12,130,142],[0,33.4,41.160000000000004,77.76],[["prod",null,41,120.96,100,15,[0,50,100],[0,15],[["value","123",41,120.96,30,15,[0,30],[0,15],[]],["value","456",111,120.96,30,15,[0,30],[0,15],[]]]]]],["value","7",86,192.76,10,15,[0,10],[0,15],[]]]]},{"scale":1,"expression":{"type":"prod","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"sum","args":[{"type":"value","value":"12345"},{"type":"value","value":"67890"}]}]},{"type":"value","value":"7"}]},"geometry":["prod",null,20,20,192,132.76,[0,30,162,192],[0,132.76],[["value","5",20,78.88,10,15,[0,10],[0,15],[]],["inv",null,70,20,92,132.76,[0,12,80,92],[0,33.4,41.160000000000004,132.76],[["sum",null,91,65.96000000000001,50,70,[0,50],[0,35,70],[["value","12345",91,65.96000000000001,50,15,[0,50],[0,15],[]],["value","67890",91,120.96000000000001,50,15,[0,50],[0,15],[]]]]]],["value","7",202,78.88,10,15,[0,10],[0,15],[]]]]},{"scale":1,"expression":{"type":"inv","args":[{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]}]},"geometry":["inv",null,20,20,184,140.52,[0,12,172,184],[0,33.4,41.160000000000004,140.52],[["inv",null,41,65.96000000000001,142,77.76,[0,12,130,142],[0,33.4,41.160000000000004,77.76],[["prod",null,62,111.92,100,15,[0,50,100],[0,15],[["value","123",62,111.92,30,15,[0,30],[0,15],[]],["value","456",132,111.92,30,15,[0,30],[0,15],[]]]]]]]]},{"scale":2,"expression":{"type":"sum","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]},{"type":"value","value":"7"}]},"geometry":["sum",null,20,20,284,375.52,[0,284],[0,70,305.52,375.52],[["value","5",152,20,20,30,[0,20],[0,30],[]],["inv",null,20,130,284,155.52,[0,24,260,284],[0,66.8,82.32000000000001,155.52],[["prod",null,62,221.92,200,30,[0,100,200],[0,30],[["value","123",62,221.92,60,30,[0,60],[0,30],[]],["value","456",202,221.92,60,30,[0,60],[0,30],[]]]]]],["value","7",152,365.52,20,30,[0,20],[0,30],[]]]]},{"scale":2,"expression":{"type":"prod","args":[{"type":"value","value":"5"},{"type":"inv","args":[{"type":"sum","args":[{"type":"value","value":"12345"},{"type":"value","value":"67890"}]}]},{"type":"value","value":"7"}]},"geometry":["prod",null,20,20,384,265.52,[0,60,324,384],[0,265.52],[["value","5",20,137.76,20,30,[0,20],[0,30],[]],["inv",null,120,20,184,265.52,[0,24,160,184],[0,66.8,82.32000000000001,265.52],[["sum",null,162,111.92000000000002,100,140,[0,100],[0,70,140],[["value","12345",162,111.92000000000002,100,30,[0,100],[0,30],[]],["value","67890",162,221.92000000000002,100,30,[0,100],[0,30],[]]]]]],["value","7",384,137.76,20,30,[0,20],[0,30],[]]]]},{"scale":2,"expression":{"type":"inv","args":[{"type":"inv","args":[{"type":"prod","args":[{"type":"value","value":"123"},{"type":"value","value":"456"}]}]}]},"geometry":["inv",null,20,20,368,281.04,[0,24,344,368],[0,66.8,82.32000000000001,281.04],[["inv",null,62,111.92000000000002,284,155.52,[0,24,260,284],[0,66.8,82.32000000000001,155.52],[["prod",null,104,203.84,200,30,[0,100,200],[0,30],[["value","123",104,203.84,60,30,[0,60],[0,30],[]],["value","456",244,203.84,60,30,[0,60],[0,30],[]]]]]]]]}];
const historicalPadding = [[0.5,6,4.5,2.4000000000000004],[1,12,9,4.800000000000001],[2,24,18,9.600000000000001]];

function geometry(node) {
    return [node.type, node.value, node.left(), node.top(), node.layout.width, node.layout.height,
        [...node.layout.vLines], [...node.layout.hLines], node.args.map(geometry)];
}
function compare(actual, expected) {
    assert.equal(actual.length, expected.length);
    expected.forEach((value, index) => {
        if (Array.isArray(value)) compare(actual[index], value);
        else if (typeof value === "number") assert(Math.abs(actual[index] - value) < 1e-8,
            "Inverse parent/child geometry must match the historical solid symbol");
        else assert.equal(actual[index], value);
    });
}
for (const fixture of historicalGeometry) {
    const scaled = context.scaledSettings(settings, fixture.scale);
    scaled.sumGap = scaled.productGap = 14 * fixture.scale;
    const measuring = { measureText: text => ({ width: String(text).length * 10 * fixture.scale,
        actualBoundingBoxAscent: 12 * fixture.scale, actualBoundingBoxDescent: 3 * fixture.scale }) };
    const root = context.exprFromData(fixture.expression);
    context.layoutExpressionWithSettings(root, measuring, scaled, 20, 20);
    compare(geometry(root), fixture.geometry);
}
for (const [scale, outer, innerX, innerY] of historicalPadding) {
    const scaled = context.scaledSettings(settings, scale);
    const measuring = { measureText: text => ({ width: String(text).length * 10 * scale,
        actualBoundingBoxAscent: 12 * scale, actualBoundingBoxDescent: 3 * scale }) };
    const inverse = context.exprFromData({ type: "inv", args: [{ type: "value", value: "x" }] });
    context.layoutExpressionWithSettings(inverse, measuring, scaled, 20, 20);
    const operand = inverse.args[0], layout = inverse.layout;
    compare([layout.inverseOuterPadding, layout.inverseDenominatorPaddingX, layout.inverseDenominatorPaddingY],
        [outer, innerX, innerY]);
    compare([operand.left() - inverse.left() - layout.inverseDenominatorBoxLeft,
        operand.top() - inverse.top() - layout.inverseDenominatorBoxTop,
        inverse.bottom() - operand.bottom()], [innerX, innerY, outer + innerY]);
}
console.log("Inverse spacing matches the historical solid symbol for parent sums/products and nested operands.");
