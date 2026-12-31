const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({ window: {} });
const rendererSource = fs.readFileSync(path.join(__dirname, "..", "exploded-algebra-renderer.js"), "utf8");
const playerSource = fs.readFileSync(path.join(__dirname, "..", "exploded-algebra-tool.js"), "utf8");
vm.runInContext(rendererSource, context);
const renderer = context.window.ExplodedAlgebraRenderer;
const settings = renderer.SETTINGS;
const baseSettings = { ...settings };
for (const name of ["getSelectionBufferWidth", "getSelectionMargin", "getSelectionRectangleForNodeRange", "fillSelectionRegion"]) {
    const match = playerSource.match(new RegExp("        function " + name + "\\([^]*?\\n        \\}"));
    assert(match, "Missing live selection function " + name);
    vm.runInContext(match[0], context);
}
const value = text => ({ type: "value", value: String(text) });
const inv = argument => ({ type: "inv", args: [argument] });
const sum = (...args) => ({ type: "sum", args });
const product = (...args) => ({ type: "prod", args });
const cases = [
    inv(value("x")),
    inv(value("-1")),
    inv(value("123456789")),
    inv(sum(value("x"), value("3"))),
    inv(product(value("2"), value("x"), value("7"))),
    inv(inv(value("x"))),
    inv(sum(value("x"), inv(product(value("3"), value("y"))))),
    sum(value("5"), inv(product(value("123"), value("456"))), value("7")),
    product(value("5"), inv(sum(value("12345"), value("67890"))), value("7"))
];
const close = (actual, expected, message) => assert(Math.abs(actual - expected) < 1e-8,
    (message || "Unexpected geometry") + ": " + actual + " vs " + expected);
let checks = 0;
for (const scale of [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) {
    for (const buffer of [8, 16, 24]) {
        Object.assign(settings, context.scaledSettings(baseSettings, scale),
            { bufferSize: buffer * scale, sumGap: 14 * scale, productGap: 14 * scale });
        const measuring = { measureText: text => ({ width: String(text).length * 10 * scale,
            actualBoundingBoxAscent: 12 * scale, actualBoundingBoxDescent: 3 * scale }) };
        for (const data of cases) {
            const root = renderer.exprFromData(data);
            renderer.layoutExpressionWithSettings(root, measuring, settings, 20, 20);
            const visit = node => {
                if (node.type === "inv") {
                    const child = node.args[0];
                    const last = ["sum", "prod"].includes(child.type) ? child.args.length - 1 : 0;
                    let selection;
                    context.fillOverlayRect = (x, y, width, height) => { selection = { x, y, width, height }; };
                    context.fillSelectionRegion(child, 0, last, settings.selectionBlue);
                    assert(selection, "The live child selection must draw");
                    let body, opening;
                    const drawing = {
                        save() {}, restore() {},
                        fillCutoutRect(x, y, width, height, radius, drawCutouts, roundBottomCorners) {
                            body = { x, y, width, height, roundBottomCorners };
                            drawCutouts({
                                fillText() { assert(false, "The inverse header must have no lettering"); },
                                fillRect(x, y, width, height) { opening = { x, y, width, height }; }
                            });
                        }
                    };
                    context.drawInverseToContext(node, drawing, settings);
                    close(selection.x - opening.x, 2 * scale, "Left buffer around the actual blue selection");
                    close(opening.x + opening.width - selection.x - selection.width, 2 * scale, "Right buffer");
                    close(selection.y - opening.y, 2 * scale, "Top buffer");
                    close(body.y + body.height - selection.y - selection.height, 2 * scale, "Frame ends below selection");
                    close(opening.y - body.y, 20 * scale, "Solid top band height");
                    close(opening.x - body.x, 3 * scale, "Left side thickness");
                    close(body.x + body.width - opening.x - opening.width, 3 * scale, "Right side thickness");
                    assert(opening.y + opening.height > body.y + body.height, "Bottom remains open");
                    assert.equal(body.roundBottomCorners, false);
                    checks++;
                }
                node.args.forEach(visit);
            };
            visit(root);
            if (["sum", "prod"].includes(root.type)) {
                for (let index = 1; index < root.args.length; index++) {
                    const before = root.args[index - 1], after = root.args[index];
                    close(root.type === "sum" ? after.top() - before.bottom() : after.left() - before.right(),
                        40 * scale, "Surrounding operation spacing stays fixed");
                }
            }
        }
    }
}
console.log("Inverse fitting checks passed for " + checks + " child selections: 2px buffers, 20px top bands and 3px sides at normal size.");
