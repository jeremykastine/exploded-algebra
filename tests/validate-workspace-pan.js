const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");
const playerHtml = fs.readFileSync(path.join(projectRoot, "exploded-algebra.html"), "utf8");
const playerJs = fs.readFileSync(path.join(projectRoot, "exploded-algebra-tool.js"), "utf8");

const workspaceListeners = {};
const workspaceListenerOptions = {};
const documentListeners = {};
const classes = new Set();
const workspace = {
    addEventListener(type, listener, options) {
        workspaceListeners[type] = listener;
        workspaceListenerOptions[type] = options;
    },
    clientHeight: 600,
    getBoundingClientRect() { return { left: 40, top: 60 }; },
    setPointerCapture() { throw new Error("Pointer capture unavailable"); }
};
const svgChild = {};
const taps = [];
const frames = new Map();
let now = 0;
let nextFrame = 0;
let reduceMotion = false;
let rightLimit = Infinity;
const context = vm.createContext({
    currentExpressionRoot: {},
    workspacePointerStart: null,
    workspacePointers: new Map(),
    workspacePinchStart: null,
    workspaceMomentumFrame: null,
    workspaceZoom: 1,
    getWorkspaceExpressionScaleLimit: () => Infinity,
    WORKSPACE_ZOOM_MIN: 0.5,
    WORKSPACE_ZOOM_MAX: 3,
    WORKSPACE_ZOOM_STEP: 1.25,
    workspaceViewManuallyPanned: false,
    workspaceRewriteFlight: null,
    positionNextWorkspaceRewrite() {},
    cancelWorkspaceRewritePreview() {},
    updateWorkspaceSizeControls() {},
    positionWorkspacePopover() {},
    workspaceIntroduction: null,
    workspacePanX: 0,
    workspacePanY: 0,
    svgContainer: workspace,
    workspaceSvg: { contains: target => target === svgChild, style: {}, addEventListener() {} },
    workspaceNotationLayer: { style: {} },
    rewriteMatchingRun: null,
    rewriteMatchingViewport: { addEventListener() {} },
    rewriteMatchingCards: { addEventListener() {} },
    getSvgWidth: () => 500,
    getSvgHeight: () => 400,
    performance: { now: () => now },
    requestAnimationFrame(callback) {
        frames.set(++nextFrame, callback);
        return nextFrame;
    },
    cancelAnimationFrame(id) { frames.delete(id); },
    window: {
        matchMedia: () => ({ matches: reduceMotion }),
        addEventListener() {}
    },
    document: {
        body: { classList: { add: value => classes.add(value), remove: value => classes.delete(value) } },
        addEventListener(type, listener) { documentListeners[type] = listener; }
    },
    setWorkspacePan(x, y) {
        context.workspacePanX = Math.min(x, rightLimit);
        context.workspacePanY = y;
        context.applyWorkspaceContentTransform();
    },
    getDefaultWorkspacePan() {
        return { x: 10 - 20 * context.workspaceZoom, y: 10 - 30 * context.workspaceZoom };
    },
    handleWorkspaceTap(event) { taps.push(event); }
});
vm.runInContext(playerJs.match(/const WORKSPACE_FLING_.*;/g).join("\n"), context);
for (const name of ["releaseWorkspacePointer", "isWorkspaceTap", "applyWorkspaceZoomSizing", "applyWorkspaceContentTransform",
    "setWorkspaceZoomPreset", "resetWorkspacePanToDefault"]) {
    const start = playerJs.indexOf(`        function ${name}(`);
    const end = playerJs.indexOf("\n        function ", start + 1);
    vm.runInContext(playerJs.slice(start, end), context);
}
vm.runInContext(playerJs.slice(
    playerJs.indexOf("        function stopWorkspaceMomentum("),
    playerJs.indexOf('        document.addEventListener("pointerdown", e => {\n            if (dismissWorkspaceError())')
), context);

function pointer(clientX, clientY, options = {}) {
    return { clientX, clientY, timeStamp: now, pointerId: 1, pointerType: "mouse", button: 0, target: workspace, ...options };
}
workspaceListeners.pointerdown(pointer(10, 20, { target: svgChild }));
documentListeners.pointermove(pointer(14, 20));
assert.equal(context.workspacePanX, 0, "Small pointer jitter must leave the workspace in place");
documentListeners.pointerup(pointer(14, 20));
assert.equal(taps.length, 1, "A tap on the expression must select");

workspaceListeners.pointerdown(pointer(10, 20));
documentListeners.pointermove(pointer(50, 60, { pointerId: 2 }));
assert.equal(context.workspacePanX, 0, "A second pointer must not move the workspace");
documentListeners.pointermove(pointer(50, 60));
assert.equal(context.workspacePanX, 40, "A drag on blank workspace must pan");
assert.equal(context.workspacePanY, 40);
assert.equal(context.workspaceViewManuallyPanned, true);
assert(classes.has("workspace-panning"));
documentListeners.pointerup(pointer(10, 20));
assert.equal(context.workspacePanX, 0);
assert.equal(taps.length, 1, "A drag that returns to its start must not become a tap");
assert(!classes.has("workspace-panning"));

workspaceListeners.pointerdown(pointer(10, 20, { target: svgChild, pointerType: "touch" }));
documentListeners.pointermove(pointer(35, 20, { pointerType: "touch" }));
assert.equal(context.workspacePanX, 25, "A touch drag on the expression must pan");
workspaceListeners.lostpointercapture(pointer(35, 20));
assert.equal(context.workspacePointerStart, null);
assert(!classes.has("workspace-panning"));
documentListeners.pointerup(pointer(35, 20));
assert.equal(taps.length, 1, "A cancelled drag must not select");

function touch(id, x, y) {
    return pointer(x, y, { pointerId: id, pointerType: "touch" });
}
function resetView() {
    for (const pointer of [...context.workspacePointers.values()]) documentListeners.pointercancel(pointer);
    context.stopWorkspaceMomentum();
    context.workspaceZoom = 1;
    context.workspacePanX = 20;
    context.workspacePanY = 30;
    context.workspaceViewManuallyPanned = false;
}
function beginPinch() {
    workspaceListeners.pointerdown(touch(1, 140, 160));
    workspaceListeners.pointerdown(touch(2, 240, 160));
}
function wheel(deltaY, deltaMode = 0) {
    let consumed = false;
    workspaceListeners.wheel({ clientX: 190, clientY: 160, deltaY, deltaMode,
        preventDefault() { consumed = true; } });
    return consumed;
}
resetView();
assert.equal(workspaceListenerOptions.wheel.passive, false);
assert.equal(wheel(-100), true, "The wheel zooms the workspace instead of scrolling the page");
assert.equal(context.workspaceZoom, 1.25);
assert.equal((150 - context.workspacePanX) / context.workspaceZoom, 130, "Wheel zoom keeps the point beneath the cursor");
assert.equal((100 - context.workspacePanY) / context.workspaceZoom, 70);
assert.equal(context.workspaceViewManuallyPanned, true);
assert.equal(context.workspaceSvg.style.width, "625px");
wheel(100);
assert.equal(context.workspaceZoom, 1);
assert.equal(context.workspacePanX, 20);
wheel(-100, 1);
assert.equal(context.workspaceZoom, context.WORKSPACE_ZOOM_MAX);
wheel(100, 2);
assert.equal(context.workspaceZoom, context.WORKSPACE_ZOOM_MIN);
for (const zoom of [0.5, 0.75, 1, 1.5, 2]) {
    context.workspacePanX = 80;
    context.workspacePanY = 120;
    context.workspaceViewManuallyPanned = true;
    context.setWorkspaceZoomPreset(zoom);
    assert.equal(context.workspaceZoom, zoom);
    assert.equal(context.workspaceViewManuallyPanned, false);
    const { x, y } = context.getDefaultWorkspacePan();
    assert.deepEqual([context.workspacePanX, context.workspacePanY], [x, y], "A preset resets pan at the requested zoom");
}
resetView();
beginPinch();
assert.equal(context.workspaceViewManuallyPanned, true, "A pinch preserves the view during builder redraws");
assert.equal(context.workspacePointerStart, null, "Pinching suspends single-pointer selection/pan");
documentListeners.pointermove(touch(1, 90, 160));
documentListeners.pointermove(touch(2, 290, 160));
assert.equal(context.workspaceZoom, 2, "Doubling the finger distance doubles app zoom");
assert.equal(context.workspacePanX, -110);
assert.equal(context.workspacePanY, -40);
assert.equal((150 - context.workspacePanX) / context.workspaceZoom, 130,
    "The expression point beneath the pinch midpoint stays fixed, including workspace offsets");
assert.equal(context.workspaceSvg.style.width, "1000px", "The exploded SVG scales with the pinch");
assert.deepEqual(context.workspaceNotationLayer.style, {},
    "The conventional field stays fixed while the exploded expression pans and zooms");
documentListeners.pointerup(touch(2, 290, 160));
assert.equal(context.workspaceZoom, 2);
assert.equal(context.workspacePanX, -110, "Lifting a finger must not move the view");
assert.equal(context.workspacePointerStart.tapBlocked, true);
documentListeners.pointermove(touch(1, 120, 180));
assert.equal(context.workspacePanX, -80, "The remaining finger resumes panning from its current position");
assert.equal(context.workspacePanY, -20);
documentListeners.pointerup(touch(1, 120, 180));
assert.equal(taps.length, 1, "Neither finger of a pinch may select");
assert.equal(context.workspacePointers.size, 0);
assert(!classes.has("workspace-panning"));

resetView();
beginPinch();
documentListeners.pointermove(touch(1, 180, 185));
documentListeners.pointermove(touch(2, 280, 185));
assert.equal(context.workspaceZoom, 1, "Moving both fingers together only pans");
assert.equal(context.workspacePanX, 60);
assert.equal(context.workspacePanY, 55);
// Extra fingers and cancelled pointer capture must rebase without jumps.
workspaceListeners.pointerdown(touch(3, 330, 200));
const viewBeforeCancel = [context.workspaceZoom, context.workspacePanX, context.workspacePanY];
documentListeners.pointercancel(touch(1, 180, 185));
documentListeners.pointermove(touch(2, 280, 185));
assert.deepEqual([context.workspaceZoom, context.workspacePanX, context.workspacePanY], viewBeforeCancel);
workspaceListeners.lostpointercapture(touch(3, 330, 200));
documentListeners.pointerup(touch(2, 280, 185));
assert.equal(taps.length, 1, "Cancelled or extra fingers must not become taps");
assert.equal(context.workspacePinchStart, null);

resetView();
beginPinch();
documentListeners.pointermove(touch(2, 1140, 160));
assert.equal(context.workspaceZoom, 3, "Pinch zoom respects the existing maximum");
documentListeners.pointermove(touch(2, 141, 160));
assert.equal(context.workspaceZoom, 0.5, "Pinch zoom respects the existing minimum");
assert(Number.isFinite(context.workspacePanX) && Number.isFinite(context.workspacePanY));
resetView();
beginPinch();
documentListeners.pointerup(touch(1, 140, 160));
documentListeners.pointerup(touch(2, 240, 160));
assert.equal(taps.length, 1, "Even a two-finger gesture with no movement must not select");
workspaceListeners.pointerdown(touch(1, 140, 160));
documentListeners.pointerup(touch(1, 140, 160));
assert.equal(taps.length, 2, "A fresh single-finger tap still selects after a pinch");

function animateFrame() {
    now += 16;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(now);
}
function swipeToRelease(releaseDelay = 4, endEvent = "pointerup") {
    resetView();
    workspaceListeners.pointerdown(touch(1, 100, 100));
    now += 24;
    documentListeners.pointermove(touch(1, 145, 120));
    now += 24;
    documentListeners.pointermove(touch(1, 190, 140));
    now += releaseDelay;
    documentListeners[endEvent](touch(1, 190, 140));
}
swipeToRelease();
const releaseX = context.workspacePanX;
const releaseY = context.workspacePanY;
animateFrame();
const firstGlide = context.workspacePanX - releaseX;
assert(firstGlide > 0 && context.workspacePanY > releaseY, "A quick swipe keeps moving in its release direction");
const glideX = context.workspacePanX;
animateFrame();
assert(context.workspacePanX - glideX > 0 && context.workspacePanX - glideX < firstGlide,
    "The glide gradually slows");
for (let i = 0; i < 100 && frames.size; i++) animateFrame();
assert.equal(frames.size, 0, "Momentum eventually stops");

swipeToRelease();
const interruptedX = context.workspacePanX;
const tapsBeforeInterrupt = taps.length;
workspaceListeners.pointerdown(touch(1, 190, 140));
documentListeners.pointerup(touch(1, 190, 140));
animateFrame();
assert.equal(context.workspacePanX, interruptedX, "Touching the workspace stops the glide");
assert.equal(taps.length, tapsBeforeInterrupt, "A touch that stops the glide must not select");

rightLimit = 120;
swipeToRelease();
animateFrame();
assert.equal(context.workspacePanX, rightLimit, "Momentum respects the pan limit");
const edgeY = context.workspacePanY;
animateFrame();
assert.equal(context.workspacePanX, rightLimit);
assert(context.workspacePanY > edgeY, "The other axis keeps coasting when one hits a limit");
rightLimit = Infinity;

swipeToRelease(120);
assert.equal(frames.size, 0, "Pausing before release prevents a glide");
swipeToRelease(4, "pointercancel");
assert.equal(frames.size, 0, "A cancelled gesture does not start a glide");
reduceMotion = true;
swipeToRelease();
assert.equal(frames.size, 0, "Reduced-motion preferences suppress the glide");

assert(
    /function getDefaultWorkspacePan\(\)[\s\S]*?getWorkspaceContentBounds\(\)[\s\S]*?viewportBounds\.left[\s\S]*?viewLeft \* workspaceZoom[\s\S]*?function resetWorkspacePanToDefault/.test(playerJs)
        && /scheduleResponsiveLayoutRecalculation\(\)[\s\S]*?workspaceViewManuallyPanned[\s\S]*?resetWorkspacePanToDefault\(\)/.test(playerJs),
    "Responsive mode changes must keep the working expression anchored at the viewport origin"
);
assert(
    /#svgContainer, #expressionWorkspaceSvg\s*\{[^}]*touch-action: none;/.test(playerHtml),
    "The workspace must suppress native touch scrolling for its gestures"
);
assert(
    /The expression workspace fills the screen[\s\S]*?\.bottom-controls-panel \{[\s\S]*?position: fixed;/.test(playerHtml),
    "Button clusters must float above rather than reduce the workspace"
);
assert(!playerHtml.includes('id="workspaceCurrentNotation"'),
    "The workspace must omit the fixed conventional field");
assert(
    !playerJs.includes('step-card step-hold-target'),
    "Conventional expressions must have no long-hold interaction"
);

console.log("Workspace pan, momentum, wheel and pinch zoom, and zoom presets passed.");

// Pan bounds include the outline and the entire expression layout.
const boundsScope = vm.createContext({
    SETTINGS: { expressionOutline: true, expressionOutlinePadding: 16 },
    getExpressionBounds: () => ({ left: 20, top: 20, right: 60, bottom: 80 }),
    getSelectionMargin: () => 8,
    workspaceSceneBounds: null, workspaceHomeLeft: null, workspaceHomeTop: null,
    expressionRoot: {}, workspaceZoom: 1,
    svgContainer: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    getWorkspaceViewportOrigin: () => ({ left: 0, top: 0 }),
    clampWorkspacePan: (x, y) => ({ x, y })
});
for (const name of ['getWorkspaceContentBounds', 'getDefaultWorkspacePan']) {
    const match = playerJs.match(new RegExp(`        function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?\\n        \\}`));
    vm.runInContext(match[0], boundsScope);
}
assert.deepEqual(JSON.parse(JSON.stringify(boundsScope.getWorkspaceContentBounds())), { left: 4, top: 4, right: 76, bottom: 96 });
assert.deepEqual(JSON.parse(JSON.stringify(boundsScope.getDefaultWorkspacePan())), { x: -4, y: -4 });
boundsScope.SETTINGS.expressionOutline = false;
assert.equal(boundsScope.getWorkspaceContentBounds().left, 20);
boundsScope.workspaceSceneBounds = { left: 20, top: 20, right: 850, bottom: 900 };
assert.deepEqual(JSON.parse(JSON.stringify(boundsScope.getWorkspaceContentBounds())), boundsScope.workspaceSceneBounds,
    "Pan bounds extend to the full width and height of the layout");
assert.equal(boundsScope.getDefaultWorkspacePan().y, -20,
    "Reset aligns the expression layout with the top of the safe area");
boundsScope.workspaceHomeLeft = 700;
boundsScope.workspaceHomeTop = 200;
boundsScope.workspaceSceneBounds.top = -400;
assert.equal(boundsScope.getDefaultWorkspacePan().x, -700,
    "Playback starts and resets at the working expression");
assert.equal(boundsScope.getDefaultWorkspacePan().y, -200,
    "Completed cards above the expression do not change the reset position");
boundsScope.workspaceZoom = 2;
boundsScope.getWorkspaceViewportOrigin = () => ({ left: 5, top: 20 });
assert.deepEqual(JSON.parse(JSON.stringify(boundsScope.getDefaultWorkspacePan())), { x: -1395, y: -380 },
    "Zoom resets respect the viewport origin (including a safe-area offset) independently of toolbar size");

// Reaching the expression's screen limit cannot turn an attempted zoom into a pan.
resetView();
context.getWorkspaceExpressionScaleLimit = () => 1.1;
wheel(-100);
assert.equal(context.workspaceZoom,1.1);
const cappedPan=[context.workspacePanX,context.workspacePanY];
wheel(-100);
assert.equal(context.workspaceZoom,1.1);
assert.deepEqual([context.workspacePanX,context.workspacePanY],cappedPan);
