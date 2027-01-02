// Run authored examples through the same expression functions as the player.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createEngine} = require('../tests/validate-what-is-tours');
const source = fs.readFileSync(path.join(__dirname, '..', 'exploded-algebra-tool.js'), 'utf8');

function engine() {
    const {scope, tools} = createEngine();
    for (const name of ['normalizeCloneForMatching', 'sameExpressionForMatching', 'getProductFactorsForMatching',
        'findMatchingNodeIndices', 'getProductInverseCancellationData', 'applyCancelProductWithInverse',
        'getSelectedWrapperData', 'getCancelOppositesData', 'isNegativeOf', 'getSumTermsForMatching',
        'applyCancelOpposites', 'getIdentityEliminationData', 'applyIdentityElimination',
        'applyDistributeInverseOverProduct', 'applyEliminateDoubleInverse', 'getDoubleInverseData',
        'getDoubleNegativeData', 'applyDoubleNegative', 'getDistinctRandomColors', 'applyCommutePermutationWithPostview']) {
        const match = source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
        if (match) vm.runInContext(match[0], scope);
    }
    tools.commuteFactors = tools.commuteTerms;
    tools.insertIdentityMultiplyByOneRight = () => scope.applyIdentityInsertion('multiplyByOne', 'right');
    tools.eliminateIdentities = () => scope.applyIdentityElimination();
    tools.distributeInverseOverProduct = () => scope.applyDistributeInverseOverProduct();
    tools.eliminateDoubleInverse = () => scope.applyEliminateDoubleInverse();
    return {scope, tools};
}

// Authoring notation uses explicit multiplication and integer powers. Powers
// expand into repeated factors; subtraction uses the player's negative-one node.
function parse(text, expandPowers = true) {
    const tokens = text.match(/\d+(?:\.\d+)?|[a-zA-Z]|[()+\-*/^]/g) || [];
    assert.equal(tokens.join(''), text.replace(/\s/g, ''), `Unrecognized notation: ${text}`);
    let at = 0;
    const v = value => ({type:'value', value:String(value), args:[]});
    const op = (type, args) => ({type, args});
    function atom() {
        const token = tokens[at++];
        if (token === '-') {const child = factor(); return child.type === 'value' && child.value === '1' ? v(-1) : op('prod', [v(-1), child]);}
        if (token === '(') { const value = sum(); assert.equal(tokens[at++], ')'); return value; }
        assert(token && /^(?:\d+(?:\.\d+)?|[a-zA-Z])$/.test(token), `Expected atom in ${text}`);
        assert(!/^[a-zA-Z]$/.test(token) || 'xyz'.includes(token), `Use only x, y, and z in ${text}`);
        return v(token);
    }
    function factor() {
        let value = atom();
        if (tokens[at] === '^') {
            at++;
            let sign = 1;
            if (tokens[at] === '-') {sign = -1; at++;}
            const exponent = Number(tokens[at++]) * sign;
            assert(Number.isInteger(exponent) && Math.abs(exponent) <= 32);
            if (!expandPowers) return {type:'power', args:[value], exponent};
            const factors = Array.from({length:Math.abs(exponent)}, () => structuredClone(value));
            value = exponent === 0 ? v(1) : factors.length === 1 ? factors[0] : op('prod', factors);
            if (exponent < 0) value = op('inv', [value]);
        }
        return value;
    }
    function product() {
        let value = factor();
        while (tokens[at] === '*' || tokens[at] === '/') {
            const divide = tokens[at++] === '/';
            const right = factor();
            value = divide && value.type === 'value' && value.value === '1' ? op('inv', [right]) :
                op('prod', [value, divide ? op('inv', [right]) : right]);
        }
        return value;
    }
    function sum() {
        let value = product();
        while (tokens[at] === '+' || tokens[at] === '-') {
            const negative = tokens[at++] === '-';
            const right = product();
            value = op('sum', [value, negative ? (right.type === 'value' && right.value === '1' ? v(-1) : op('prod', [v(-1), right])) : right]);
        }
        return value;
    }
    const result = sum();
    assert.equal(at, tokens.length, `Unconsumed notation: ${text}`);
    return result;
}
function serialize(node) {
    if (node.type === 'value') return `(${node.value})`;
    if (node.type === 'inv') return `((1)/${serialize(node.args[0])})`;
    return '(' + node.args.map(serialize).join(node.type === 'sum' ? '+' : '*') + ')';
}
function canonical(scope, text) {
    return scope.expressionToFullyParenthesizedText(scope.normalizeExpressionTree(scope.textToExpression(serialize(parse(text)))));
}

function route(start) {
    const {scope, tools} = engine();
    const canon = text => canonical(scope, text);
    scope.expressionRoot = scope.textToExpression(canon(start));
    const text = () => scope.expressionToFullyParenthesizedText(scope.expressionRoot);
    const origin = text(), solution = [], rewrites = [], stages = [{expression:origin, caption:'The starting expression'}];
    function select(pattern, occurrence = 0) {
        const wanted = canon(pattern), matches = [];
        function walk(node, path) {
            const isRange = node.type === 'sum' || node.type === 'prod';
            if (isRange) {
                for (let firstPart = 0; firstPart < node.args.length; firstPart++) {
                    for (let lastPart = firstPart; lastPart < node.args.length; lastPart++) {
                        scope.selection = {node, firstPart, lastPart};
                        if (scope.expressionToFullyParenthesizedText(scope.cloneSelectedRangeNode()) === wanted) matches.push({node,path,firstPart,lastPart});
                    }
                }
            } else if (scope.expressionToFullyParenthesizedText(node) === wanted) matches.push({node,path,firstPart:0,lastPart:0});
            node.args.forEach((child, index) => walk(child, [...path, index]));
        }
        walk(scope.expressionRoot, []);
        // A one-child slice and its child describe the same visible region.
        const unique = matches.filter(target => !(['sum','prod'].includes(target.node.type) && target.firstPart === target.lastPart &&
            matches.some(other => other.path.join('.') === [...target.path, target.firstPart].join('.'))));
        const found = unique[occurrence];
        assert(found, `Cannot select ${pattern} in ${text()}`);
        scope.selection = {node:found.node, firstPart:found.firstPart, lastPart:found.lastPart};
        const target = {path:found.path, firstPart:found.firstPart, lastPart:found.lastPart};
        solution.push({type:'select', expression:wanted, ...target, clicks:[target]});
        return wanted;
    }
    function save(before, caption) {
        const after = text();
        assert.notEqual(before, after, `Move did not change expression: ${caption}`);
        scope.notation.verify(before, after);
        stages.push({expression:after, caption});
    }
    // These are the existing workspace controls. Legacy internal operations
    // must be expressed with those controls or an explicit Pencil rewrite.
    const visibleTools = new Set(['commuteTerms', 'commuteFactors', 'factorLeft', 'factorRight',
        'distributeLeftToRight', 'distributeRightToLeft', 'eliminateIdentities',
        'insertIdentityMultiplyByOneRight', 'distributeInverseOverProduct', 'eliminateDoubleInverse']);
    function commute(order) {
        const count = scope.getSelectedSliceLength();
        assert.deepEqual([...order].sort((a,b)=>a-b), Array.from({length:count}, (_,i)=>i));
        for (const relativeIndex of order.slice(0,-1)) solution.push({type:'commuteChoice',relativeIndex});
        scope.uiState.commuteOrder = order.map(index=>index+scope.selection.firstPart);
        assert(scope.applyCommutePermutationWithPostview(true));
    }
    const api = {
        rewrite(from, to, caption, occurrence=0) {
            const before = text(), selected = select(from, occurrence), replacement = canon(to);
            scope.notation.verify(selected, replacement);
            solution.push({type:'tool',tool:'numericalRewrite'}, {type:'action', action:'chooseNumericalRewrite',
                value:replacement, numericalRewrite:{from:selected,to:replacement}});
            rewrites.push([selected,replacement]);
            assert(scope.replaceSelectedRange(scope.textToExpression(replacement)));
            scope.finishOperation();
            save(before, caption);
            return api;
        },
        tool(pattern, name, caption, occurrence=0) {
            const before = text(); select(pattern, occurrence);
            if (name === 'swap') name = scope.selection.node.type === 'prod' ? 'commuteFactors' : 'commuteTerms';
            assert(visibleTools.has(name), `Tool ${name} is not an available workspace control; use an explicit rewrite instead`);
            assert(tools[name], `Unknown tool: ${name}`);
            solution.push({type:'tool',tool:name});
            if (['commuteTerms','commuteFactors'].includes(name) && scope.getSelectedSliceLength() > 2) {
                const count = scope.getSelectedSliceLength();
                const order = [count-1, ...Array.from({length:count-1}, (_,i)=>i)];
                commute(order);
            } else assert(tools[name](), `Tool ${name} cannot act on ${pattern}`);
            save(before, caption);
            return api;
        },
        commute(pattern, order, caption) {
            const before = text(); select(pattern);
            assert(scope.getSelectedSliceLength() > 2, 'Use swap for a two-part commute');
            solution.push({type:'tool',tool:scope.selection.node.type === 'prod' ? 'commuteFactors' : 'commuteTerms'});
            commute(order);
            save(before, caption);
            return api;
        },
        finish(title, destination) {
            if (destination) assert.equal(text(), canon(destination), `${title}: destination`);
            return {recording:{format:'exploded-algebra-recording',formatVersion:1,title,defaultMode:'guided-mode-b',
                origin,destination:text(),building:[],rewrites,solution},stages};
        },
        state:text
    };
    return api;
}

module.exports = {engine, parse, canonical, serialize, route};
