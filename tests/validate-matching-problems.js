const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { generatePairs } = require('../matching-problems');
const { parse, evaluate } = require('../origin-story');
const session = require('../exercise-session');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../conventional-notation.js'),'utf8')+'\nthis.notation=ExplodedAlgebraNotation;', context);
function seeded(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; };
}
const seen = new Set();
for (let round=1;round<=150;round++) {
    const pairs=generatePairs({pairCount:2+round%11,random:seeded(round)});
    assert.equal(pairs.length,2+round%11);
    const answers = new Set();
    for (const [left,right] of pairs) {
        assert.notEqual(left,right,'A match has two distinct diagrams');
        assert(!/[xy/\-]/.test(left+right),'Prototype uses only nonnegative arithmetic');
        context.notation.verify(left,right);
        const answer=evaluate(parse(left),0n);
        assert.equal(answer,evaluate(parse(right),0n));
        assert(!answers.has(String(answer)),'Every card has exactly one matching partner');
        answers.add(String(answer));
    }
    seen.add(JSON.stringify(pairs));
}
assert.equal(seen.size,150,'Different seeds generate different rounds');
for (const random of [()=>0,()=>0.999999999]) assert.equal(generatePairs({pairCount:12,random}).length,12,'Generation is bounded even for a constant random source');
assert.deepEqual(generatePairs({random:seeded(42)}),generatePairs({random:seeded(42)}));
assert.throws(()=>generatePairs({pairCount:1}));
assert.throws(()=>generatePairs({pairCount:13}));
assert.equal(Object.keys(session.modes).length,5);
assert(Object.values(session.modes).every(mode=>!mode.matching));
assert.equal(session.modes['guided-mode-c'],undefined);
assert.throws(()=>session.validate({format:'exploded-algebra-recording',formatVersion:1,origin:'(1)',destination:'(1)',defaultMode:'guided-mode-c'}),/unknown default mode/);
for (const file of fs.readdirSync(path.join(__dirname,'../exercises')).filter(file=>file.endsWith('.json'))) session.validate(JSON.parse(fs.readFileSync(path.join(__dirname,'../exercises',file),'utf8')));
console.log('Random matching rounds are varied, bounded, exactly equivalent, unambiguous, and independent of the five JSON modes.');
