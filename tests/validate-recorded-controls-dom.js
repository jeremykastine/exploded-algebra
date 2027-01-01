// Requires jsdom. This runs the complete player and clicks its real DOM buttons;
// canvas measurements are deterministic, so it is not a visual browser test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'exploded-algebra.html'), 'utf8');
const playerSource = fs.readFileSync(process.env.PLAYER_SOURCE_FILE || path.join(root, 'exploded-algebra-tool.js'), 'utf8');
const instrumented = playerSource.replace('        let expressionRoot = null;', `
        window.controlTest = {
            state: () => ({text: expressionRoot && expressionToFullyParenthesizedText(expressionRoot),
                step: demoStepIndex, next: getCurrentDemoStep(), complete: isMinimalPlaybackComplete(),
                stage: uiState.stage, message: uiState.message}),
            skip: finishWorkspaceIntroduction,
            select: () => selectWorkspaceTarget(findDemoSelectionTarget(getCurrentDemoStep()), true),
            choose: () => {
                const index = getDemoCommuteChoiceAbsoluteIndex(), model = uiState.commuteAnimation;
                if (!model) return recordCommutePermutationChoice(index);
                const item = model.items[index];
                return recordCommutePermutationChoice(getCommutePartAt(model,
                    (item.left()+item.right())/2, (item.top()+item.bottom())/2));
            },
            snapshot: makeSessionDownload,
            busy: () => !!workspaceIntroduction || !!workspaceRewriteFlight || !!uiState.simpleToolAnimation ||
                !!uiState.distributionAnimation || uiState.previewTimerId !== null || uiState.postviewTimerId !== null ||
                !!(uiState.commuteAnimation && uiState.commuteAnimation.frameId !== null)
        };
        let expressionRoot = null;`);

function createPlayer(file, mode) {
    const errors = [];
    const console = new VirtualConsole();
    console.on('jsdomError', error => errors.push(error.message));
    console.on('error', (...args) => errors.push(args.map(String).join(' ')));
    const dom = new JSDOM(html, {url:`http://example.test/exploded-algebra.html?file=${encodeURIComponent(file)}&mode=${mode}`,
        runScripts:'outside-only', pretendToBeVisual:true, virtualConsole:console});
    const w = dom.window;
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLElement.prototype.setPointerCapture = () => {};
    w.HTMLElement.prototype.releasePointerCapture = () => {};
    w.HTMLDialogElement.prototype.showModal = function () {this.open = true;};
    w.HTMLDialogElement.prototype.close = function () {this.open = false;};
    w.matchMedia = query => ({matches:!process.env.TEST_PLAYER_ANIMATIONS && query.includes('prefers-reduced-motion'),addEventListener() {},removeEventListener() {}});
    const timeout = w.setTimeout.bind(w);
    w.setTimeout = (callback, delay, ...args) => timeout(callback, Math.min(delay || 0, 5), ...args);
    let clock = 0;
    w.requestAnimationFrame = callback => timeout(() => callback(clock += 1000), 0);
    w.cancelAnimationFrame = id => w.clearTimeout(id);
    w.ResizeObserver = class {observe() {} unobserve() {} disconnect() {}};
    Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', {get() {return this.id === 'bottomControlsPanel' ? 360 : 1100;}});
    Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', {get() {return this.id === 'bottomControlsPanel' ? 240 : 800;}});
    w.Element.prototype.getBoundingClientRect = function () {
        const width = this.clientWidth || Number(this.getAttribute('width')) || 1100;
        const height = this.clientHeight || Number(this.getAttribute('height')) || 800;
        return {x:0,y:0,left:0,top:0,right:width,bottom:height,width,height,toJSON() {return this;}};
    };
    const matrix = {a:1,b:0,c:0,d:1,e:0,f:0,inverse() {return this;},multiply() {return this;},translate() {return this;},scale() {return this;}};
    w.SVGElement.prototype.getScreenCTM = () => matrix;
    w.SVGElement.prototype.getCTM = () => matrix;
    w.SVGElement.prototype.getBBox = function () {return this.getBoundingClientRect();};
    w.SVGElement.prototype.createSVGPoint = () => ({x:0,y:0,matrixTransform(m) {return {x:this.x*m.a+this.y*m.c+m.e,y:this.x*m.b+this.y*m.d+m.f};}});
    w.HTMLCanvasElement.prototype.getContext = function () {
        return new Proxy({canvas:this,font:'24px sans-serif',measureText(value) {
            const size = Number.parseFloat(this.font) || 24;
            return {width:String(value).length*size*.6,actualBoundingBoxAscent:size*.75,actualBoundingBoxDescent:size*.2,
                actualBoundingBoxLeft:0,actualBoundingBoxRight:String(value).length*size*.6};
        },createLinearGradient:()=>({addColorStop() {}}),createRadialGradient:()=>({addColorStop() {}})},
        {get(target,key) {return key in target ? target[key] : () => {};}});
    };
    w.fetch = async url => {
        const name = decodeURIComponent(new URL(url, w.location.href).pathname).slice(1);
        const filePath = path.resolve(root, name);
        assert(filePath.startsWith(root + path.sep));
        const text = fs.readFileSync(filePath, 'utf8');
        return {ok:true,status:200,json:async()=>JSON.parse(text),text:async()=>text};
    };
    const scripts = [...dom.window.document.querySelectorAll('script[src]')].map(script => new URL(script.src))
        .filter(url => url.origin === w.location.origin).map(url => {
            const name = url.pathname.slice(1);
            return name === 'exploded-algebra-tool.js' ? instrumented : fs.readFileSync(path.join(root,name),'utf8');
        });
    w.eval(scripts.join('\n;\n'));
    return {dom,w,errors};
}

async function until(test, description, errors) {
    const deadline = Date.now() + 10000;
    while (!test()) {
        if (errors.length) throw new Error(description + ': ' + errors.join('; '));
        if (Date.now() > deadline) throw new Error(description);
        await new Promise(resolve=>setTimeout(resolve,10));
    }
}

function recordedActions(value) {
    if (Array.isArray(value)) return value.map(recordedActions);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).filter(([key]) =>
        !['at','createdAt','interactions','defaultMode'].includes(key) &&
        !(value.type === 'commuteChoice' && key === 'expression'))
        .map(([key, child]) => [key, recordedActions(child)]));
}

(async () => {
    const names = fs.readdirSync(path.join(root,'exercises/worked')).filter(name=>name.endsWith('.json'));
    // Run the specifically reported arithmetic problem first.
    names.sort((a,b)=>Number(b==='telescoping-product.json')-Number(a==='telescoping-product.json'));
    let total = 0;
    for (const name of names) {
        const recording = JSON.parse(fs.readFileSync(path.join(root,'exercises/worked',name)));
        const stages = JSON.parse(fs.readFileSync(path.join(root,'examples/stages',name)));
        const {dom,w,errors} = createPlayer('exercises/worked/'+name,'tour-mode-b');
        try {
            await until(()=>w.controlTest?.state().next, name+': player did not initialize', errors);
            w.controlTest.skip();
            await until(()=>!w.controlTest.busy(),name+': initial animation did not finish',errors);
            let actions = 0, moves = 0;
            while (!w.controlTest.state().complete) {
                assert(actions++<250,name+': exceeded action limit');
                const before = w.controlTest.state();
                const next = before.next;
                assert(next,name+': no next action');
                if (next.type==='select') assert(w.controlTest.select(),name+': selection did not apply');
                else if (next.type==='commuteChoice') assert(w.controlTest.choose(),name+': commute choice did not apply');
                else {
                    assert.equal(next.type,'tool');
                    const targets = [...w.document.querySelectorAll('button.demo-target-button')];
                    assert.equal(targets.length,1,`${name}: no unique highlighted control for ${next.tool} at action ${before.step}`);
                    const resolved = targets[0].dataset.resolvedTool || targets[0].dataset.tool;
                    if (resolved) assert.equal(resolved,next.tool,`${name}: the highlighted control dispatches the recorded tool`);
                    targets[0].click();
                }
                await until(()=>!w.controlTest.busy(),name+': operation did not finish',errors);
                const after = w.controlTest.state();
                assert.notEqual(after.step,before.step,`${name}: ${next.type} ${next.tool || ''} froze at ${before.step}`);
                if (after.text!==before.text) {
                    moves++;
                    assert.equal(after.text,stages[moves].expression,`${name}: control changed the wrong expression at move ${moves}`);
                }
            }
            assert.equal(w.controlTest.state().text,recording.destination);
            assert.equal(moves,stages.length-1);
            // This export comes from the actual player recorder after all real
            // tool-button events, rather than from the authoring math engine.
            const exported = JSON.parse(JSON.stringify(w.controlTest.snapshot()));
            assert.equal(exported.origin,recording.origin);
            assert.equal(exported.destination,recording.destination);
            assert.deepEqual(recordedActions(exported),recordedActions(recording),
                name+': the player recorder reproduces the complete saved action sequence');
            if (process.env.RECORDER_EXPORT_DIRECTORY) {
                fs.mkdirSync(process.env.RECORDER_EXPORT_DIRECTORY,{recursive:true});
                fs.writeFileSync(path.join(process.env.RECORDER_EXPORT_DIRECTORY,name),JSON.stringify(exported,null,2)+'\n');
            }
            assert.deepEqual(errors,[],name+': player errors');
            total+=moves;
            console.log(`${name}: ${moves} moves complete through real DOM tool buttons and recorder export.`);
        } finally {dom.window.close();}
    }
    console.log(`All 20 recorded runs and ${total} transformations complete through the full player.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
