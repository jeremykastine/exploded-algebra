const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../exploded-algebra-tool.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../exploded-algebra.html'), 'utf8');
const scope = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../exploded-algebra-renderer.js'), 'utf8'), scope);
vm.runInContext(source.match(/^\s*SETTINGS\.(?:sumGap|productGap) = .+;$/gm).join('\n'), scope);
const settings = scope.window.ExplodedAlgebraRenderer.SETTINGS;
const root = vm.runInContext(`new ExprNode("sum", [
    new ExprNode("prod", [new ExprNode("value", [], "a"), new ExprNode("value", [], "b")]),
    new ExprNode("value", [], "c")
])`, scope);
const measuring = { measureText: text => ({ width: String(text).length * 10,
    actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 }) };
scope.layoutExpressionWithSettings(root, measuring, settings, 20, 20);

const [product, term] = root.args;
assert.equal(product.args[1].left() - product.args[0].right(), 12 + 2 * 14);
assert.equal(term.top() - product.bottom(), 12 + 2 * 14);
assert(!source.includes('explodedAlgebraOperationSpacingV1'));
assert(!html.includes('data-workspace-action="notationSpacing"'));
assert(!html.includes('notationSpacingDialog'));
assert(!html.includes('.workspace-conventional-expression'));
assert(!html.includes('.workspace-code-group {'), 'Workspace expressions have no group highlight styling');
console.log('Exploded addition and multiplication use fixed 14-pixel spacing per side.');
