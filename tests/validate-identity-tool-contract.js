// A recording must never redefine the meaning of an existing property button.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(process.env.PLAYER_SOURCE_FILE || path.join(__dirname,'..','exploded-algebra-tool.js'),'utf8');
const resolver = source.match(/        function resolveContextualRulePair\([^\n]*\) \{[\s\S]*?\n        \}/)[0];
let guided = false, step = null, identity = null;
const scope = vm.createContext({
    compilingMoves:false, hidesNegativeOneAndInverses:()=>false,
    isDemoModeActive:()=>guided, getCurrentDemoStep:()=>step,
    canInsertIdentity:()=>true, getIdentityEliminationData:()=>identity,
    // Deliberately offer cancellation as well: it still belongs to Pencil.
    getCancelOppositesData:()=>({}), canCancelProductWithInverse:()=>true
});
vm.runInContext(resolver,scope);
const recordedTools = ['cancelOpposites','cancelProductWithInverse','insertIdentityAddZeroTop',
    'insertIdentityAddZeroBottom','insertIdentityMultiplyByOneLeft','insertIdentityMultiplyByOneRight','eliminateIdentities'];
let cases = 0;
for (const kind of [null,'sum','prod']) {
    identity = kind ? {kind} : null;
    for (const [pair, expected] of [
        ['additive-identity',kind==='sum'?'eliminateIdentities':'insertIdentityAddZeroBottom'],
        ['multiplicative-identity',kind==='prod'?'eliminateIdentities':'insertIdentityMultiplyByOneRight']
    ]) {
        for (const tool of recordedTools) for (const active of [false,true]) {
            guided = active; step = {type:'tool',tool};
            assert.equal(scope.resolveContextualRulePair(pair).toolName,expected,
                `${pair} must retain its normal meaning with recorded ${tool}, guided=${active}, identity=${kind}`);
            cases++;
        }
    }
}
console.log(`${cases} identity-control cases retain the same meaning in tours and unguided play.`);
