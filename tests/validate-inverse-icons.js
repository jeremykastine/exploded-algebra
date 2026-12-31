const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const rendererSource = fs.readFileSync(path.join(root, "exploded-algebra-renderer.js"), "utf8");
const playerSource = fs.readFileSync(path.join(root, "exploded-algebra-tool.js"), "utf8");
const created = [];
class SvgElement {
    constructor(name) { this.name = name; this.attributes = {}; this.children = []; this.style = {}; this.textContent = ""; created.push(this); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name]; }
    removeAttribute(name) { delete this.attributes[name]; }
    appendChild(child) { if (this.children.includes(child)) this.removeChild(child); this.children.push(child); return child; }
    removeChild(child) { this.children.splice(this.children.indexOf(child), 1); }
    get firstChild() { return this.children[0]; }
    get outerHTML() {
        const escape = value => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
        return "<" + this.name + Object.entries(this.attributes).map(([name, value]) => " " + name + '="' + escape(value) + '"').join("") + ">" +
            escape(this.textContent) + this.children.map(child => child.outerHTML).join("") + "</" + this.name + ">";
    }
}
const context = vm.createContext({
    window: {},
    document: { createElementNS: (_, name) => new SvgElement(name) },
    uiState: { expressionBuilder: null },
    isDirectNotationExpressionBuilder: builder => !!builder && builder.flowVersion >= 5,
    pushExpressionBuilderUndoState() {},
    refreshExpressionBuilderPreview() {}
});
vm.runInContext(rendererSource, context);
vm.runInContext(
    "SvgDrawingContext.prototype.measureText = function(text) {" +
    "const size = parseFontSize(this.font); return { width: String(text).length * size * .55," +
    "actualBoundingBoxAscent: size * .7, actualBoundingBoxDescent: size * .15 }; };", context);
for (const name of ["valueNode", "makePlaceholderNode", "isBuilderPlaceholder", "getNodeAtPath", "setNodeAtPath",
    "getDirectBuilderCurrentNode", "enterDirectBuilderInverse", "buildInverseExpressionIconHtml",
    "buildDoubleInverseRuleIconHtml", "buildInverseBranchRuleIconHtml", "getBuilderSymbolIcon"]) {
    const match = playerSource.match(new RegExp("        function " + name + "\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}"));
    assert(match, "Missing real builder/icon function " + name);
    vm.runInContext(match[0], context);
}
const renderer = context.window.ExplodedAlgebraRenderer;
const settings = renderer.SETTINGS;
const normalize = markup => markup.replace(/oops-symbol-mask-\d+/g, "symbol-mask");
function pressInverse(times) {
    const builder = { flowVersion: 5, root: context.makePlaceholderNode(), currentPath: [] };
    context.uiState.expressionBuilder = builder;
    for (let index = 0; index < times; index++) assert.equal(context.enterDirectBuilderInverse(), true);
    return builder.root;
}
function expectedIcon(node, className, viewport = { width: "100%", height: "100%" }) {
    return renderer.renderExpressionSvgMarkup(node, { className, ariaHidden: true, focusable: false, viewport,
        settings: { expressionOutline: false, marginX: 2, marginY: 2 } });
}
const latest = className => created.filter(element => element.attributes.class === className).at(-1);
const close = (actual, expected, message) => assert(Math.abs(actual - expected) < 1e-8,
    message + ": " + actual + " vs " + expected);
function assertCenteredScale(actual, native, scale) {
    const [x, y, width, height] = actual.attributes.viewBox.split(" ").map(Number);
    const [nativeX, nativeY, nativeWidth, nativeHeight] = native.attributes.viewBox.split(" ").map(Number);
    close(x + width / 2, nativeX + nativeWidth / 2, "Horizontal center must stay fixed");
    close(y + height / 2, nativeY + nativeHeight / 2, "Vertical center must stay fixed");
    close(width * scale, nativeWidth, "Requested horizontal display scale");
    close(height * scale, nativeHeight, "Requested vertical display scale");
    assert.equal(normalize(actual.children.map(child => child.outerHTML).join("")),
        normalize(native.children.map(child => child.outerHTML).join("")),
        "Scaling must not change the shared expression drawing");
}
for (const overrides of [{}, { textFont: "26px Verdana, Arial, Helvetica, sans-serif", bufferSize: 24, operatorThickness: 18 }]) {
    Object.assign(settings, overrides);
    const double = context.buildDoubleInverseRuleIconHtml();
    const doubleSvg = latest("double-inverse-icon");
    assert.equal(normalize(double), normalize(expectedIcon(pressInverse(2), "double-inverse-icon",
        { width: "100%", height: "100%", scale: 0.7 })),
        "The double inverse icon must be the exact renderer output of pressing inverse twice on a blank");
    expectedIcon(pressInverse(2), "double-inverse-icon");
    assertCenteredScale(doubleSvg, latest("double-inverse-icon"), 0.7);
    assert.equal((double.match(/<mask /g) || []).length, 2);
    assert(!double.includes('preserveAspectRatio="none"'));

    const entry = context.getBuilderSymbolIcon("inv");
    const entrySvg = latest("builder-symbol-icon");
    assert.equal(normalize(entry), normalize(expectedIcon(pressInverse(1), "builder-symbol-icon",
        { width: "100%", height: "100%", scale: 1.5 })),
        "The entry key must use the default inverse drawing without custom geometry settings");
    expectedIcon(pressInverse(1), "builder-symbol-icon");
    assertCenteredScale(entrySvg, latest("builder-symbol-icon"), 1.5);

    const branch = context.buildInverseBranchRuleIconHtml();
    const branchSvg = latest("inverse-branch-symbol");
    const expected = expectedIcon(pressInverse(1), "inverse-branch-symbol",
        { x: 0, y: 1, width: 24, height: 22, scale: 0.7 });
    assert(normalize(branch).includes(normalize(expected)),
        "The separate/combine icon must embed the exact default inverse drawing");
    expectedIcon(pressInverse(1), "inverse-branch-symbol", { x: 0, y: 1, width: 24, height: 22 });
    assertCenteredScale(branchSvg, latest("inverse-branch-symbol"), 0.7);
    assert(!branch.includes('preserveAspectRatio="none"'));
}
for (const svg of created.filter(element => ["double-inverse-icon", "builder-symbol-icon", "inverse-branch-symbol"].includes(element.attributes.class))) {
    assert.equal(svg.attributes.preserveAspectRatio, "xMidYMid meet");
    assert.equal(svg.style.width, "", "Inline pixel width must not prevent fitting into the button");
    assert.equal(svg.style.height, "", "Inline pixel height must not prevent fitting into the button");
}
console.log("Inverse icons match real blank input and retain their centers at builder 150% and transformations 70%.");
