const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {engine}=require('../scripts/example-engine');
const session=require('../exercise-session');
const root=path.resolve(__dirname,'..');
const content=require('../scripts/worked-example-content');
assert.equal(content.filter(item=>item.category==='algebra').length,10);
assert.equal(content.filter(item=>item.category==='arithmetic').length,10);
assert.equal(new Set(content.map(item=>item.id)).size,20);
let total=0;
for(const example of content) {
    const recording=session.validate(JSON.parse(fs.readFileSync(path.join(root,'exercises/worked',example.id+'.json'))));
    for(const expression of [recording.origin,recording.destination,...recording.rewrites.flat()]) {
        assert(!/\((?![xyz]\))[a-zA-Z]\)/.test(expression),`${example.id}: use only x, y, and z`);
    }
    assert(!recording.solution.some(step=>['cancelProductWithInverse','cancelOpposites',
        'insertIdentityMultiplyByOneLeft','insertIdentityAddZeroTop'].includes(step.tool)),
        `${example.id}: recordings use only existing workspace controls`);
    const stages=JSON.parse(fs.readFileSync(path.join(root,'examples/stages',example.id+'.json')));
    assert.deepEqual(recording,example.recording,'The saved recording matches its source');
    const {scope,tools}=engine();
    scope.expressionRoot=scope.textToExpression(recording.origin);
    const text=()=>scope.expressionToFullyParenthesizedText(scope.expressionRoot);
    const rewritePairs=[];
    let move=0,pendingCommute=false;
    for(const step of session.shortcutSteps(session.guidedSteps(recording.solution))) {
        if(step.type==='select') {
            assert(!pendingCommute);
            let node=scope.expressionRoot;
            for(const index of step.path) {assert(node.args[index]);node=node.args[index];}
            assert(step.firstPart>=0&&step.lastPart<Math.max(1,node.args.length));
            scope.selection={node,firstPart:step.firstPart,lastPart:step.lastPart};
            assert.equal(scope.expressionToFullyParenthesizedText(scope.cloneSelectedRangeNode()),step.expression);
            continue;
        }
        const before=text();
        if(step.type==='commuteChoice') {
            assert(pendingCommute,'A permutation choice follows its tool');
            const absolute=scope.selection.firstPart+step.relativeIndex;
            assert(absolute>=scope.selection.firstPart&&absolute<=scope.selection.lastPart);
            assert(!scope.uiState.commuteOrder.includes(absolute));
            scope.uiState.commuteOrder.push(absolute);
            const remaining=Array.from({length:scope.getSelectedSliceLength()},(_,index)=>scope.selection.firstPart+index)
                .filter(index=>!scope.uiState.commuteOrder.includes(index));
            if(remaining.length===1) scope.uiState.commuteOrder.push(remaining[0]);
            if(scope.uiState.commuteOrder.length===scope.getSelectedSliceLength()) {
                assert(scope.applyCommutePermutationWithPostview(true));pendingCommute=false;
            } else continue;
        } else {
            assert.equal(step.type,'tool');
            if(step.tool==='numericalRewrite') {
                const [from,to]=step.rewrite;
                assert.equal(scope.expressionToFullyParenthesizedText(scope.cloneSelectedRangeNode()),from);
                scope.notation.verify(from,to);
                assert(scope.replaceSelectedRange(scope.textToExpression(to)));
                scope.finishOperation();rewritePairs.push([from,to]);
            } else if(['commuteTerms','commuteFactors'].includes(step.tool)&&scope.getSelectedSliceLength()>2) {
                pendingCommute=true;scope.uiState.commuteOrder=[];continue;
            } else {assert(tools[step.tool],step.tool);assert(tools[step.tool](),step.tool);}
        }
        const after=text();
        assert.notEqual(before,after,'Every completed move changes the expression');
        scope.notation.verify(before,after);
        move++;
        assert.equal(after,stages[move].expression,'Every demonstrated expression matches the recorded route');
        const rendered=scope.ExplodedAlgebraRenderer.exprFromData(stages[move].tree);
        assert.equal(scope.expressionToFullyParenthesizedText(rendered),after,'The rendered tree matches its expression');
    }
    assert(!pendingCommute,'No unfinished permutation');
    assert.equal(text(),recording.destination,'The saved route reaches its exact target form');
    assert.equal(move,stages.length-1);
    assert.deepEqual(rewritePairs,recording.rewrites,'The supplied cards occur in the exact recorded order');
    const html=fs.readFileSync(path.join(root,'examples',example.id+'.html'),'utf8');
    assert(html.includes('mode=guided-mode-b'));
    assert(html.includes('Solution in conventional notation'));
    assert(html.includes('What the exploded diagram helps you see'));
    for(const [expression] of example.conventional) scope.notation.verify(recording.origin,expression);
    total+=move;
    console.log(`${example.id}: ${move} saved moves, exact target, diagrams, and conventional solution verified.`);
}
console.log(`All 20 examples and ${total} transformations verified.`);
