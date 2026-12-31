const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");
const rendererSource = fs.readFileSync(
    path.join(projectRoot, "exploded-algebra-renderer.js"),
    "utf8"
);
const rendererContext = vm.createContext({ window: {} });
vm.runInContext(rendererSource, rendererContext);

const widePattern = vm.runInContext(
    "getNestedOperatorParenthesisPattern(0, 200, 6, false)",
    rendererContext
);
assert.equal(
    widePattern.operatorCenters.length,
    widePattern.parenthesisCenters.length - 1,
    "Exactly one operator must alternate between every adjacent pair of parentheses"
);
widePattern.operatorCenters.forEach((operatorCenter, index) => {
    const expectedCenter = (
        widePattern.parenthesisCenters[index] + widePattern.parenthesisCenters[index + 1]
    ) / 2;
    assert.ok(
        Math.abs(operatorCenter - expectedCenter) < 1e-9,
        "Each outer operator must sit directly between its adjacent parentheses"
    );
});
assert.ok(
    Math.abs(widePattern.parenthesisCenters.at(-1) - widePattern.depth) < 1e-9,
    "The pattern must end with parentheses at the outside edge"
);

const minimumSpanPattern = vm.runInContext(
    "getNestedOperatorParenthesisPattern(0, getParenthesisMinimumSpan({ operatorThickness: 12 }), 6, false)",
    rendererContext
);
assert.equal(minimumSpanPattern.operatorCenters.length, 0);
assert.ok(
    Math.abs(minimumSpanPattern.parenthesisCenters[0] - minimumSpanPattern.depth) < 1e-9,
    "A compact separator must still end in an outside pair of parentheses"
);

const singlePairPattern = vm.runInContext(
    "getNestedOperatorParenthesisPattern(0, 200, 6, true)",
    rendererContext
);
assert.equal(singlePairPattern.parenthesisCenters.length, 1);
assert.equal(singlePairPattern.operatorCenters.length, 0);

// Each axis can be chosen independently in either orientation.
const settings = {
    operatorThickness: 12, expressionStrokeFill: "black", bufferSize: 16,
    sumBeamStyle: "thick", productBeamStyle: "thick",
    operationBarShading: "gradient", operationStyle: "bare", operationSize: "100"
};
function recordingContext() {
    const operations = [];
    return {
        operations, svgElements: [],
        save() {}, restore() {}, beginPath() {},
        moveTo(...args) { operations.push(["move", ...args]); },
        lineTo(...args) { operations.push(["line", ...args]); },
        quadraticCurveTo(...args) { operations.push(["curve", ...args]); },
        bezierCurveTo(...args) { operations.push(["cubic", ...args]); },
        arc(...args) { operations.push(["arc", ...args]); },
        rect(...args) { operations.push(["pathRect", ...args]); },
        ellipse(...args) { operations.push(["ellipse", ...args]); },
        appendSvgElement(element) { this.svgElements.push(element); },
        fillRect(...args) { operations.push(["rect", this.fillStyle, ...args]); },
        fillText(text, x, y) { operations.push(["text", text, x, y, this.fillStyle]); },
        stroke() { operations.push(["stroke", this.strokeStyle, this.lineWidth]); },
        fill() { operations.push(["fill", this.fillStyle]); }
    };
}
function parent(type, complex) {
    const args = complex ? [{ type: "prod" }, { type: "value" }] : [{ type: "value" }, { type: "value" }];
    return {
        type, args,
        layout: { x: 10, y: 10, width: 100, height: 100, hLines: [0, 50, 100], vLines: [0, 50, 100] },
        left() { return 10; }, right() { return 110; }, top() { return 10; }, bottom() { return 110; }
    };
}
rendererContext.document = {
    createElementNS(namespace, name) {
        return {
            name, attributes: {}, children: [],
            setAttribute(key, value) { this.attributes[key] = value; },
            appendChild(child) { this.children.push(child); }
        };
    }
};
function transparentBeamGaps(gradient) {
    const stops = gradient.children.map(stop => ({
        offset: parseFloat(stop.attributes.offset),
        opacity: Number(stop.attributes["stop-opacity"])
    }));
    return stops.flatMap((stop, index) => {
        const next = stops[index + 1];
        return stop.opacity === 0 && next?.opacity === 0 ? [[stop.offset, next.offset]] : [];
    });
}
const shapes = ["thick", "endpoint-operators", "ellipse", "flared", "midline",
    "nested-parentheses", "nested-operator-parentheses", "outward-parentheses"];
const shadings = ["black", "gray", "light-gray", "gradient", "gradient-gray", "gradient-light-gray"];
for (const type of ["sum", "prod"]) {
    const complex = parent(type, true);
    const simple = parent(type, false);
    for (const shape of shapes) {
        for (const expression of [simple, complex]) {
            for (const shading of shadings) {
                const drawing = recordingContext();
                rendererContext.drawNodeToContext(expression, drawing, {
                    ...settings, [type === "sum" ? "sumBeamStyle" : "productBeamStyle"]: shape,
                    operationBarShading: shading
                });
                assert.ok(drawing.operations.length > 0, `${type}/${shape}/${shading} must draw`);
                assert.ok(!drawing.operations.some(op => op[0] === "rect" && op[1] === "white"),
                    "The operation symbols must not have white backings");
                const gradient = drawing.svgElements[0]?.children[0];
                assert.ok(gradient, `${type}/${shape}/${shading} must clear the beam under the symbol`);
                const color = shading.endsWith("light-gray") ? "#bdbdbd" :
                    shading.endsWith("gray") ? "#666666" : "black";
                assert(gradient.children.every(stop => stop.attributes["stop-color"] === color));
                const gaps = transparentBeamGaps(gradient);
                const centralGap = gaps.find(([from, to]) => Math.abs(from + to - 100) < 0.000001);
                assert.equal(gaps.length, shape === "endpoint-operators" ? 3 : 1);
                assert(centralGap, "The transparent gap must be centered on the operation");
                const symbolWidth = rendererContext.getOperationMarkGeometry(settings, type).width;
                assert.ok(Math.abs(centralGap[1] - centralGap[0] - symbolWidth) < 0.00001,
                    "The transparent gap must span only the operation symbol");
            }
        }
    }
    for (const operationStyle of ["bare", "outlined", "filled"]) {
        for (const operationSize of ["100", "75", "50"]) {
            const drawing = recordingContext();
            rendererContext.drawNodeToContext(simple, drawing, {
                ...settings, operationStyle, operationSize, operationBarShading: "light-gray"
            });
            const circles = drawing.operations.filter(op => op[0] === "arc");
            assert.equal(circles.length, operationStyle === "bare" && type === "sum" ? 0 :
                operationStyle === "bare" ? 1 : type === "prod" ? 2 : 1);
            if (operationStyle !== "bare") {
                assert.ok(Math.abs(circles[0][3] - 6 * Number(operationSize) / 100) < 1e-9);
            }
            assert.ok(drawing.operations.some(op => (op[0] === "stroke" || op[0] === "fill") &&
                op[1] === (operationStyle === "filled" ? "white" : "black")),
                `The ${operationStyle} operation must have the right ink`);
            const adjustedSettings = { ...settings, operationStyle, operationSize, operationBarShading: "gradient" };
            const complexDraw = recordingContext();
            rendererContext.drawNodeToContext(complex, complexDraw, adjustedSettings);
            const width = rendererContext.getOperationMarkGeometry(adjustedSettings, type).width;
            const [[from, to]] = transparentBeamGaps(complexDraw.svgElements[0].children[0]);
            assert.ok(Math.abs((to - from) - width) < 0.00001,
                `${type}/${operationStyle}/${operationSize}: transparent gap must match the symbol`);
        }
    }
}
const ExprNode = vm.runInContext("ExprNode", rendererContext);
const compact = new ExprNode("sum", [new ExprNode("value", [], "1"), new ExprNode("value", [], "1")]);
rendererContext.measureNodeWithContext(compact, {
    measureText() { return { width: 7, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 2 }; }
}, { ...settings, textFont: "20px Arial" });
assert.ok(compact.layout.width >= 12, "Simple sums reserve space for the chosen operation");

assert.equal(vm.runInContext("SETTINGS.sumBeamStyle", rendererContext), "midline");
assert.equal(vm.runInContext("SETTINGS.productBeamStyle", rendererContext), "midline");
assert.equal(vm.runInContext("SETTINGS.operationBarShading", rendererContext), "gradient-gray");
assert.equal(vm.runInContext("SETTINGS.operationStyle", rendererContext), "bare");
function positionedParent(type, alignment) {
    const narrow = new ExprNode("value", [], "a");
    narrow.layout.width = 10;
    narrow.layout.height = 10;
    const wide = new ExprNode("value", [], "b");
    wide.layout.width = 60;
    wide.layout.height = 40;
    const parent = new ExprNode(type, [narrow, wide]);
    parent.layout.width = type === "sum" ? 60 : 114;
    parent.layout.height = type === "prod" ? 40 : 94;
    parent.layout.hLines = type === "sum" ? [0, 32, 94] : [0, 40];
    parent.layout.vLines = type === "prod" ? [0, 32, 114] : [0, 60];
    rendererContext.placeNodeWithSettings(parent, 5, 7,
        { operatorThickness: 12, bufferSize: 16, childAlignment: alignment });
    return { parent, narrow, wide };
}
assert.equal(positionedParent("sum", "center").narrow.left(), 30);
assert.equal(positionedParent("sum", "right").narrow.left(), 30,
    "Legacy alignment preferences must leave sum terms centered");
assert.equal(positionedParent("sum", "end").narrow.left(), 30,
    "Legacy alignment preferences must leave sum terms centered");
assert.equal(positionedParent("prod", "center").narrow.top(), 22);
assert.equal(positionedParent("prod", "right").narrow.top(), 22,
    "Legacy alignment preferences must leave product factors centered");
assert.equal(positionedParent("prod", "end").narrow.top(), 22,
    "Legacy alignment preferences must leave product factors centered");

// An empty operand reserves exactly the geometry of 1, including in nested layouts.
const layoutSettings = rendererContext.window.ExplodedAlgebraRenderer.SETTINGS;
for (const scale of [0.75, 1, 2]) {
    const measuringContext = {
        measureText(text) {
            const width = String(text).length * 9 * scale;
            return { width: width + scale, actualBoundingBoxLeft: scale,
                actualBoundingBoxRight: width - scale,
                actualBoundingBoxAscent: 12 * scale, actualBoundingBoxDescent: 2 * scale };
        }
    };
    for (const type of [null, "sum", "prod", "inv"]) {
        const blank = new ExprNode("value", [], "?");
        blank.isBuilderPlaceholder = true;
        const root = type ? new ExprNode(type, type === "inv" ? [blank] : [new ExprNode("value", [], "8"), blank]) : blank;
        const dimensions = () => [root.layout.width, root.layout.height, blank.left(), blank.top(), blank.layout.width, blank.layout.height];
        rendererContext.layoutExpressionWithSettings(root, measuringContext, layoutSettings, 20, 20);
        const before = dimensions();
        assert.equal(blank.layout.width, 9 * scale);
        assert.equal(blank.layout.height, 14 * scale);
        blank.isBuilderPlaceholder = false;
        blank.value = "1";
        rendererContext.layoutExpressionWithSettings(root, measuringContext, layoutSettings, 20, 20);
        assert.deepEqual(dimensions(), before, "Entering 1 must preserve the blank slot and surrounding layout");
    }
}

console.log("Exploded Algebra renderer checks passed.");

// The solid inverse keeps legacy operand padding and clears the full bottom.
for (const scale of [0.5, 1, 2]) {
    const frameSettings = rendererContext.scaledSettings(layoutSettings, scale);
    const measuring = { measureText: text => ({ width: String(text).length * 10 * scale,
        actualBoundingBoxAscent: 12 * scale, actualBoundingBoxDescent: 3 * scale }) };
    for (const type of ["value", "sum", "prod", "inv"]) {
        const operand = type === "value" ? new ExprNode("value", [], "x")
            : new ExprNode(type, type === "inv" ? [new ExprNode("value", [], "x")]
                : [new ExprNode("value", [], "123"), new ExprNode("value", [], "456")]);
        const inverse = new ExprNode("inv", [operand]);
        rendererContext.layoutExpressionWithSettings(inverse, measuring, frameSettings, 20, 20);
        assert(operand.left() > inverse.left() && operand.right() < inverse.right());
        assert(operand.top() > inverse.top() && operand.bottom() < inverse.bottom());
        let body, lettering, opening;
        const drawing = {
            save() {}, restore() {},
            fillCutoutRect(x, y, width, height, radius, drawCutouts, roundBottomCorners) {
                body = { x, y, width, height, radius, color: this.fillStyle, roundBottomCorners };
                drawCutouts({
                    fillText(...args) { lettering = args; },
                    fillRect(...args) { opening = args; }
                });
            }
        };
        rendererContext.drawInverseToContext(inverse, drawing, frameSettings);
        assert.equal(body.color, "#6D28D9");
        assert.equal(body.roundBottomCorners, false, "Only the top corners are rounded");
        assert(body.radius > 0);
        assert.deepEqual([body.x, body.y, body.width, body.height],
            [inverse.left(), inverse.top(), inverse.layout.width, inverse.layout.height]);
        assert.equal(lettering, undefined, "The inverse header must contain no lettering");
        assert.equal(opening[0] - body.x, 3 * scale, "The left side is 3px at normal size");
        assert.equal(body.x + body.width - opening[0] - opening[2], 3 * scale,
            "The right side matches the left at every size");
        assert(opening[0] < operand.left() && opening[1] < operand.top());
        assert(opening[0] + opening[2] > operand.right());
        assert(opening[1] + opening[3] > inverse.bottom(), "The cutout removes the complete bottom edge");
    }
}

// Outline breathing room is separate from the component and selection buffers.
assert.equal(vm.runInContext('getExpressionOutlinePadding(SETTINGS)', rendererContext), 16);
assert.equal(vm.runInContext('getComponentGap(SETTINGS)', rendererContext), 16);
assert.equal(vm.runInContext('getExpressionOutlinePadding(scaledSettings(SETTINGS, 0.5))', rendererContext), 8);
assert.equal(vm.runInContext('getExpressionOutlinePadding({ bufferSize: 40, expressionOutlinePadding: 16 })', rendererContext), 16);

// Temporary separator outlines follow the allocated layout slot, without
// extending the bar's long axis into other components.
for (const type of ['sum', 'prod']) {
    const rectangles = [];
    const drawing = { save() {}, restore() {}, strokeRect(...args) { rectangles.push(args); } };
    const node = parent(type, false);
    rendererContext.drawSeparatorBufferBounds(drawing, node, type, 60, 60,
        { ...settings, debugSeparatorBounds: true });
    assert.deepEqual(rectangles, type === 'sum' ? [[10, 38, 100, 44]] : [[38, 10, 44, 100]]);
    rendererContext.drawSeparatorBufferBounds(drawing, node, type, 60, 60, settings);
    assert.equal(rectangles.length, 1, 'Disabling temporary outlines removes them');
}
