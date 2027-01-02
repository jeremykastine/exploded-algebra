const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {fit} = require('../compact-workspace');
const {createEngine} = require('./validate-what-is-tours');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const close = (a,b) => assert(Math.abs(a-b) < 1e-8, `${a} != ${b}`);

// Every animation frame, with its exact menu zoom, has the same lower edge.
for (const width of [240, 390, 768, 1100]) {
    for (const [before, after] of [[[60,32],[400,300]], [[400,300],[30,18]], [[120,200],[300,70]]]) {
        for (let frame=0; frame<=100; frame++) {
            const t=frame/100, w=before[0]+(after[0]-before[0])*t, h=before[1]+(after[1]-before[1])*t;
            const box={left:20,top:20,right:20+w,bottom:20+h};
            const view=fit(box,240,1.5,width/2);
            close(box.bottom*view.scale+view.y,240);
            close(view.left+view.width/2,width/2);
            assert.equal(view.scale,1.5,'Animation dimensions must never change the menu zoom');
        }
    }
}

class Element {
    constructor() { this.children=[]; this.listeners={}; this.dataset={}; this.style={setProperty(name,value){this[name]=value;}}; }
    setAttribute(name,value) { this[name]=value; }
    appendChild(child) { this.children.push(child); return child; }
    addEventListener(name,fn) { this.listeners[name]=fn; }
    setPointerCapture() {}
    querySelector() { return null; }
}
const viewport=new Element(), toolbar=new Element(), svg=new Element(), header=new Element();
viewport.clientWidth=600;
let rows=3, changes=0;
const messages=[];
const dom=vm.createContext({
    document:{body:{classList:{add(){}},style:{setProperty(){}}},documentElement:{style:{}},createElement:()=>new Element(),addEventListener(){}},
    window:{parent:{postMessage:(message,origin)=>messages.push([message,origin]),addEventListener(){}},addEventListener(){}},location:{origin:'https://example.test'},
    getComputedStyle:()=>({getPropertyValue:name=>name==='--palette-rows'?rows:6})
});
vm.runInContext(fs.readFileSync(path.join(root,'compact-workspace.js'),'utf8'),dom);
const layout=dom.window.ExplodedAlgebraCompact.create({svg,viewport,toolbar,header,change:()=>changes++});
layout.prepare({width:300,height:160});
const box={left:20,top:20,right:180,bottom:140};
layout.position(box);
const top=toolbar.style.top, originalHeight=layout.height;
layout.setScale(1.5);
layout.position(box);
assert.equal(toolbar.style.width,'360px');
assert.equal(toolbar.style.left,'120px');
let view=layout.position(box);
close(view.left+view.width/2,300);
assert.equal(view.scale,1.5,'One size changes expression and toolbar together');
close(parseFloat(toolbar.style.top),parseFloat(top)+(box.bottom-box.top+44)*.5);
const scaledTop=toolbar.style.top;
rows=3;
layout.layoutToolbar();
assert.equal(toolbar.style.top,scaledTop,'Builder keeps the same three-row footprint');
assert(layout.height>originalHeight);
assert.equal(header.style.top,'0px');
assert.equal(header.style.width,toolbar.style.width);
assert.equal(viewport.children.length,0,'The expression has no move or resize handles');
assert.equal(toolbar.children.length,0,'The toolbar has no move or resize handles');
layout.setScale(.75);
view=layout.position(box);
assert.equal(view.scale,.75,'The expression size menu determines its scale');
close(view.left+view.width/2,300);
assert.equal(toolbar.style.width,'180px','Both elements share the same size');
assert(changes>=2 && messages.every(([,origin])=>origin==='https://example.test'));
const heightWithoutCard=layout.height, seamWithCard=layout.seam;
layout.setRewriteHeight(95);
assert.equal(layout.height,heightWithoutCard+95,'The embedded player grows below the toolbar to fit a given card');
view=layout.position(box);
close(view.left+view.width/2,300);
assert.equal(layout.seam,seamWithCard,'Showing a given card never moves the expression or toolbar vertically');
layout.setRewriteHeight(0);
assert.equal(layout.height,heightWithoutCard,'The extra space is removed when no card remains');
const heightWithoutPrompt=layout.height, seamWithoutPrompt=layout.seam;
layout.setEntryPromptHeight(36);
view=layout.position(box);
assert.equal(layout.height,heightWithoutPrompt+36,'The finish instruction has its own space in the embedded player');
assert.equal(layout.seam,seamWithoutPrompt+36);
close(view.top,layout.headerHeight+12+36,'The finish instruction never covers the expression');
layout.setEntryPromptHeight(0);
assert.equal(layout.height,heightWithoutPrompt,'The instruction space is removed after finishing');
for(const zoom of [.5,.75,1,2]){
    layout.setScale(zoom);
    for(const height of [20,300,80,10]){
        const current={left:20,top:20,right:180,bottom:20+height};
        view=layout.position(current);
        close(view.top,44*zoom+12);
        close(view.scale,zoom);
        close(parseFloat(toolbar.style.top),height*zoom+44*zoom+12+16);
        close(view.left+view.width/2,300);
        assert.equal(layout.height,Math.ceil(height*zoom+44*zoom+12+16+240*zoom*3/6+8),
            'The embed tracks the displayed expression without reserving headroom for other steps');
    }
}
// Width and height are capped independently, including expressions whose
// intrinsic size already exceeds the screen at 100%.
for(const [width,height] of [[240,850],[390,300],[1100,850]]){
    viewport.clientWidth=width;
    dom.window.parent.innerHeight=height;
    dom.window.parent.document={};
    for(const scale of [.5,.75,1,1.5,2]){
        layout.setScale(scale);
        for(const [expressionWidth,expressionHeight] of [[80,40],[700,50],[100,1200]]){
            const current={left:20,top:20,right:20+expressionWidth,bottom:20+expressionHeight};
            view=layout.position(current);
            assert(view.width<=width+1e-8);
            close(view.scale,Math.min(scale,width/expressionWidth));
            close(layout.requestedScale,scale);
            close(view.left+view.width/2,width/2);
            close(layout.toolbarLeft+layout.toolbarWidth/2,width/2);
            close(layout.toolbarWidth,240*Math.min(scale,width/240));
            assert(layout.toolbarWidth<=width+1e-8);
            close(layout.toolbarWidth/layout.toolbarScale,240);
        }
    }
}

// Post cards cancel pan and stay right-aligned beneath the whole toolbar.
const cardPositions={};
let layoutCalls=0, compactReserve=0, pencilWidth=80;
const before={x:20,y:0,width:70,height:40,element:{setAttribute(){}}},after={x:0,y:52,width:90,height:90,element:{setAttribute(){}}};
const card={width:90,height:142,beforeSide:before,afterSide:after,hitArea:{setAttribute(){}},
    element:{lastChild:before.element,setAttribute(name,value){cardPositions[name]=value;},
        replaceChildren(...children){this.lastChild=children.at(-1);}}};
const panel={dataset:{},getBoundingClientRect:()=>pencil.getBoundingClientRect()};
const pencil={getBoundingClientRect(){
    const bottom=positioning.window.ExplodedAlgebraCompact ? 380 : 800-(Number(panel.dataset.rewriteFooterHeight)||0);
    return {left:280,right:280+pencilWidth,width:pencilWidth,height:40,top:bottom-40,bottom};
}};
const positioning=vm.createContext({window:{},workspaceRewriteLists:{cards:[card],bounds:{},remaining:{style:{}}},
    numericalRewriteIndex:0,workspaceRewritePreview:null,workspaceIntroduction:null,
    mainActionPanel:{querySelector:()=>pencil},bottomControlsPanel:panel,
    svgContainer:{getBoundingClientRect:()=>({left:7,top:11})},
    workspaceZoom:1,workspacePanX:42,workspacePanY:-99,REWRITE_EXPRESSION_GAP:20,REWRITE_CARD_GAP:12,
    layoutFloatingPalette(){layoutCalls++;}});
for(const name of ['layoutWorkspaceRewriteCard','reserveWorkspaceRewriteSpace','positionNextWorkspaceRewrite']){
    const match=source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
    assert(match,name);vm.runInContext(match[0],positioning);
}
for(const embedded of [false,true]){
    positioning.window.ExplodedAlgebraCompact=embedded?{workspace:{setRewriteHeight(height){compactReserve=height;}}}:undefined;
    for(const zoom of [.5,1,2]){
        positioning.workspaceZoom=zoom;
        positioning.positionNextWorkspaceRewrite();
        const button=pencil.getBoundingClientRect();
        close((card.x+card.width)*zoom+42+7,button.left+button.width);
        close(card.y*zoom-99+11,button.bottom+12*zoom);
        assert.equal(embedded?compactReserve:Number(panel.dataset.rewriteFooterHeight),(card.height+card.gap)*zoom+(embedded?0:8));
        if(!embedded)close(card.y*zoom-99+11+card.height*zoom,792);
    }
    pencilWidth=0;positioning.positionNextWorkspaceRewrite();
    assert.equal(embedded?compactReserve:Number(panel.dataset.rewriteFooterHeight),0);
    pencilWidth=80;
}
assert(layoutCalls>0);

const {scope}=createEngine();
function load(name) {
    const match=source.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
    assert(match,name);vm.runInContext(match[0],scope);
}
for(const name of ['getCommonPath','selectionTargetContainingPaths','findWorkspaceRectangleTarget','getInverseHeaderBottom',
    'canSelectWorkspaceExpression','isWorkspaceTap','updateWorkspacePan','finishWorkspacePointer']) load(name);
scope.nodeAtPath=(node,indices)=>indices.reduce((node,index)=>node.args[index],node);
scope.measure={measureText:text=>({width:10*String(text).length,actualBoundingBoxAscent:14,actualBoundingBoxDescent:3})};
const setup=text=>{
    scope.expressionRoot=scope.textToExpression(text);
    vm.runInContext('layoutExpressionWithSettings(expressionRoot,measure,SETTINGS,20,20)',scope);
    return scope.expressionRoot;
};
// Render the current expression without painting an enclosing background or border.
load('drawExpression');
let rendered=0;
const attributes={};
const noop=()=>{};
Object.assign(scope,{
    compilingMoves:false,initialWorkspaceBoxWidth:1,workspaceViewManuallyPanned:false,workspaceRewriteFlight:null,
    document:{getElementById:()=>({hidden:true})},
    workspacePanX:0,workspacePanY:0,selection:{node:null},uiState:{stage:'idle'},
    workspaceSvg:{setAttribute:(name,value)=>{attributes[name]=value;},removeAttribute(name){delete attributes[name];}},
    svgContainer:{clientWidth:300,clientHeight:200},
    ctx:{clearRect:noop,fillRect(){assert.fail('Current expressions must not paint a background');},
        strokeRect(){assert.fail('Current expressions must not paint a box');}},
    updateWorkspaceToolbar:noop,renderCurrentExpressionDisplay:noop,isIntegratedExpressionBuilder:()=>false,
    isInContextReplacementBuilder:()=>false,
    layoutExpression(node){scope.toLayout=node;vm.runInContext('layoutExpressionWithSettings(toLayout,measure,SETTINGS,20,20)',scope);},
    drawWorkspaceExpressions(node){return {left:node.left(),top:node.top(),right:node.right(),bottom:node.bottom()};},
    getSvgWidth:()=>300,getSvgHeight:()=>200,setSvgSize:noop,drawNodeRecursive(){rendered++;},
    hideBuilderRewritePreview:noop,drawExpressionBuilderHighlights:noop,drawDemoSelectionPrompt:noop,
    drawWorkspaceRewrites:noop,applyWorkspaceZoomSizing:noop,setWorkspacePan:noop
});
for(const playback of [false,true]){
    setup('((2)+(3))');
    scope.workspaceRewriteLists=playback?{bounds:{left:20,top:20,right:80,bottom:100}}:null;
    scope.drawExpression();
    assert.equal(attributes['data-current-expression-bounds'].split(' ').length,4);
}
assert.equal(rendered,2);
let expression=setup('(((2)+(3))*(4))');
let selected=expression.args[0];
const from={x:selected.left()-1,y:selected.top()-1}, to={x:selected.right()+1,y:selected.bottom()+1};
for(const [a,b] of [[from,to],[to,from]]) {
    const target=scope.findWorkspaceRectangleTarget(a,b);
    assert.equal(target.node,selected);
    assert.equal(target.firstPart,0);assert.equal(target.lastPart,1);
}
expression=setup('((1)/((2)*(3)))');
let target=scope.findWorkspaceRectangleTarget({x:expression.left()-1,y:expression.top()-1},{x:expression.right()+1,y:expression.bottom()+1});
assert.equal(target.node,expression,'Dragging around a reciprocal includes its inverse wrapper');
selected=expression.args[0];
target=scope.findWorkspaceRectangleTarget({x:selected.left()-1,y:selected.top()-1},{x:selected.right()+1,y:selected.bottom()+1});
assert.equal(target.node,selected,'The denominator can also be selected independently');
assert.equal(scope.findWorkspaceRectangleTarget({x:1000,y:1000},{x:1100,y:1100}),null);

// The actual pointer path commits one rectangle selection without panning or advancing on the way.
expression=setup('((2)+(3)+(4))');
let previews=0, commits=0, scrolls=0;
Object.assign(scope,{
    window:{ExplodedAlgebraCompact:{workspace:{showSelection(){previews++;},scrollGesture(){scrolls++;}}}},
    uiState:{mode:'edit',stage:'idle'},rewriteMatchingRun:null,workspacePinchStart:null,workspaceIntroduction:null,
    isDemoModeActive:()=>false,
    workspacePointers:new Map([[7,{time:0,clientX:0,clientY:0}]]),
    workspacePointerStart:{pointerId:7,pointerType:'mouse',clientX:expression.left()-2,clientY:expression.top()-2,dragging:false},
    workspaceClientPointToSvg:(x,y)=>({x,y}),
    selectWorkspaceTarget(target,replace){assert.equal(target.node,expression);assert.equal(replace,true);commits++;return true;},
    removeWorkspacePointer(event){scope.workspacePointers.delete(event.pointerId);},
    setWorkspaceGestureView(){assert.fail('Rectangle selection must never pan');},
    startWorkspaceMomentum(){assert.fail('Rectangle selection must never fling');}
});
const event={pointerId:7,timeStamp:10,clientX:expression.right()+2,clientY:expression.bottom()+2,preventDefault(){}};
scope.updateWorkspacePan(event);
assert(previews>0);assert.equal(commits,0);
scope.finishWorkspacePointer(event);
assert.equal(commits,1);
assert.equal(scrolls,0,'A successful expression selection never scrolls');

// A rectangle that cannot select anything still belongs to page scrolling.
const picker=scope.findWorkspaceRectangleTarget;
scope.findWorkspaceRectangleTarget=()=>null;
scope.workspacePointers=new Map([[8,{time:0,clientX:0,clientY:0}]]);
scope.workspacePointerStart={pointerId:8,pointerType:'mouse',clientX:0,clientY:0,dragging:false};
scope.finishWorkspacePointer({...event,pointerId:8});
assert.equal(scrolls,1,'An empty selection rectangle falls back to page scrolling');
assert.equal(commits,1,'Fallback scrolling never commits a selection');
scope.findWorkspaceRectangleTarget=picker;

for(const state of [{stage:'builder'},{stage:'preview'},{stage:'postview'},{activeTool:'commute'},
    {simpleToolAnimation:{}},{distributionAnimation:{}},{commuteAnimation:{frameId:1}},
    {previewTimerId:1},{postviewTimerId:1}]) {
    scope.uiState={mode:'edit',stage:'idle',...state};
    scope.workspacePointers=new Map([[9,{time:0,clientX:0,clientY:0}]]);
    scope.workspacePointerStart={pointerId:9,pointerType:'touch',clientX:0,clientY:0,dragging:false};
    const before=scrolls;
    scope.finishWorkspacePointer({...event,pointerId:9});
    assert.equal(scrolls,before+1,'Every nonselectable interaction scrolls instead: '+JSON.stringify(state));
    assert.equal(commits,1);
}
scope.uiState={mode:'edit',stage:'builder'};
scope.workspacePointers=new Map([[10,{time:0,clientX:0,clientY:0}]]);
scope.workspacePointerStart={pointerId:10,pointerType:'touch',clientX:0,clientY:0,dragging:false};
let entryTaps=0;
scope.handleWorkspaceTap=()=>{entryTaps++;};
const beforeEntryTap=scrolls;
scope.finishWorkspacePointer({...event,pointerId:10,clientX:1,clientY:1});
assert.equal(entryTaps,1,'A tap can still finish expression entry');
assert.equal(scrolls,beforeEntryTap,'A builder tap never becomes page scrolling');
scope.uiState={mode:'edit',stage:'idle'};
scope.isDemoModeActive=()=>true;
scope.getCurrentDemoStep=()=>({type:'tool'});
assert.equal(scope.canSelectWorkspaceExpression(),false,'A tour waiting for a tool cannot reserve a drag for selection');
scope.getCurrentDemoStep=()=>({type:'select'});
assert.equal(scope.canSelectWorkspaceExpression(),true,'A tour selection step keeps its expression gesture');

for(const page of ['index.html','index-archive.html','What-is-exploded-algebra.html','Introduction.html','Introduction-read-aloud.html','Origin-story.html',
    ...fs.readdirSync(path.join(root,'intros')).filter(name=>name.endsWith('.html')).map(name=>'intros/'+name)]) {
    const html=fs.readFileSync(path.join(root,page),'utf8');
    assert(html.includes('embedded-exercises.js') && html.includes('embedded-exercises.css'),page+' installs the inline player');
    assert(!/href="[^"]*exploded-algebra\.html[^\n>]*target="_blank"/.test(html));
}
console.log('Compact animation anchors, toolbar centering, exact menu zoom, builder sizing, drag selections, inverse regions, and all writing-page embeds passed.');
