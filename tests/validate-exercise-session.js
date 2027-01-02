const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const session = require('../exercise-session');
assert.equal(Object.keys(session.modes).length, 5);
assert.equal(session.modes['guided-mode-a'].label,'Guided Mode A');
assert.equal(session.modes['guided-mode-b'].label,'Guided Mode B');
assert.equal(session.modes['guided-mode-a'].rewrites,session.modes['cheat-a-little-mode'].rewrites);
assert.equal(session.modes['guided-mode-b'].rewrites,session.modes['have-some-rewrites-mode'].rewrites);
assert(!Object.keys(session.modes).some(mode=>mode.startsWith('tour-')));
assert.equal(session.modes['guided-mode-c'], undefined);
assert(Object.values(session.modes).every(mode => !mode.matching));
const sample = { format: 'exploded-algebra-recording', formatVersion: 1, origin: '(2)', destination: '(2)' };
for(const suffix of ['a','b']) {
    assert.equal(session.normalizeMode('tour-mode-'+suffix),'guided-mode-'+suffix);
    assert.equal(session.validate({...sample,defaultMode:'tour-mode-'+suffix}).defaultMode,'guided-mode-'+suffix);
    assert.equal(session.availability(session.validate(sample),'tour-mode-'+suffix),'');
}
assert.deepEqual(session.validate(sample).rewrites, []);
assert.equal(session.validate({ ...sample, hideNegativeOneAndInverses: true }).hideNegativeOneAndInverses, true);
assert.equal(session.validate({ ...sample, hideNegativeOneAndInverses: false }).hideNegativeOneAndInverses, false);
assert.throws(() => session.validate({ ...sample, hideNegativeOneAndInverses: 'true' }), /must be true or false/);
assert.throws(() => session.validate({ ...sample, defaultMode: 'no-such-mode' }));
assert.throws(() => session.validate({ ...sample, solution: [{ type: 'unknown' }] }));
assert.throws(() => session.validate({ ...sample, rewrites: [['(2)']] }));
const complete = session.validate({ ...sample, building: [{ type: 'builder', action: 'submit' }], solution: [
    { type: 'select', path: [], expression: '(2)', firstPart: 0, lastPart: 0, clicks: [{path: [], firstPart: 0, lastPart: 0}] },
    { type: 'tool', tool: 'numericalRewrite' },
    { type: 'builder', action: 'digit', value: '1' },
    { type: 'builder', action: 'undo' },
    { type: 'builder', action: 'digit', value: '2' },
    { type: 'builder', action: 'submit', numericalRewrite: { from: '(2)', to: '(1+1)' } },
    { type: 'undo' }
] });
const shortcuts = session.shortcutSteps(complete.solution);
assert.equal(shortcuts.length, 3);
assert.deepEqual(shortcuts[1].rewrite, ['(2)', '(1+1)']);
assert.equal(shortcuts.at(-1).type, 'undo');
assert.equal(complete.solution.length, 7, 'Compiling shortcuts preserves the source history');
assert.match(session.availability(complete, 'exact-build'), /Unknown/);
assert.equal(session.availability(complete, 'guided-mode-a'), '');
assert.match(session.availability(complete, 'toString'), /Unknown/);
assert.throws(() => session.validate({...sample, solution: [{type: 'select', path: [-1]}]}), /selection/);
assert.equal(session.availability(session.validate(sample), 'guided-mode-a'), '');
assert(!Object.values(session.modes).some(mode => mode.building), 'All playback modes supply the origin');
const a = { type: 'select', expression: '(x)', path: [0], firstPart: 0, lastPart: 0, clicks: [] };
const b = { ...a, expression: '(x+y)', path: [], firstPart: 0, lastPart: 1 };
const tool = { type: 'tool', tool: 'commuteTerms' };
assert.deepEqual(session.guidedSteps([a,b,tool]), [b,tool], 'A selection activity targets the final region');
assert.deepEqual(session.guidedSteps([b,{type:'clear'},a,tool]), [a,tool], 'Recorded failed attempts are skipped');
assert.deepEqual(session.guidedSteps([a,b,{type:'undo'},tool]), [a,tool], 'Selection-only Undo is folded into the target');
assert.deepEqual(session.guidedSteps([a,tool,{type:'undo'}]), [a,tool,{type:'undo'}], 'Selection grouping does not interpret mathematical Undo; the player compiles it first');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('../conventional-notation'), 'utf8') + '\nthis.notation = ExplodedAlgebraNotation;', context);
const val = value => ({ type: 'value', value: String(value), args: [] });
const sum = (...args) => ({ type: 'sum', args });
const prod = (...args) => ({ type: 'prod', args });
const inv = arg => ({ type: 'inv', args: [arg] });
for (const node of [val(3), sum(val(2),val(3)), prod(val('x'),val(0)),
    sum(val('x'),prod(val(-1),val('x'))), prod(val('x'),inv(val('x'))),
    prod(sum(val('x'),val(1)),inv(sum(val('x'),val(1))))]) {
    assert(context.notation.isConstantTree(node), 'Constant expressions, including variable cancellations, are allowed');
}
for (const node of [val('x'), sum(val('x'),val('x')), inv(val(0)), prod(val(0),inv(val(0)))]) {
    assert.equal(context.notation.isConstantTree(node), false, 'Variable expressions and undefined values are rejected');
}
console.log('JSON schema, five modes, shortcut compilation, and exact constant detection passed.');
