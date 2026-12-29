const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const listeners = {}, pageListeners = {}, frames = new Map();
let cancelled = 0, nextFrame = 0, captured = null, now = 0;
const root = {
    setPointerCapture(id) { captured = id; },
    hasPointerCapture(id) { return captured === id; },
    releasePointerCapture() { captured = null; }
};
const page = {
    document: {}, scrollX: 0, scrollY: 300, innerHeight: 800,
    performance: {now: () => now}, matchMedia: () => ({matches: false}),
    scrollBy({left, top}) { this.scrollX = Math.max(0, this.scrollX + left); this.scrollY = Math.max(0, this.scrollY + top); },
    scrollTo({left, top}) { this.scrollX = Math.max(0, Math.round(left)); this.scrollY = Math.max(0, Math.round(top)); },
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    addEventListener(type, listener) { (pageListeners[type] ??= []).push(listener); },
    dispatchEvent(event) { for (const listener of pageListeners[event.type] ?? []) listener(event); }
};
const context = vm.createContext({Event: class {constructor(type) {this.type = type;}},
    window: {parent: page, addEventListener() {}},
    document: {documentElement: root, addEventListener(type, listener) {listeners[type] = listener;}}
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../compact-workspace.js'), 'utf8'), context);
context.window.ExplodedAlgebraCompact.installPageScrolling({
    containsExpression: event => event.target.expression,
    cancelInteraction() {cancelled++;}
});
const tool = {closest: () => null}, expression = {...tool, expression: true};
const handle = {closest: () => ({})};
function emit(type, x, y, options = {}) {
    const event = {type, pointerId: 1, pointerType: 'mouse', button: 0, isPrimary: true,
        screenX: x, screenY: y, clientX: x, clientY: y, target: tool, detail: 1,
        timeStamp: now += 16, preventDefault() {this.prevented = true;},
        stopImmediatePropagation() {this.stopped = true;}, ...options};
    listeners[type](event);
    return event;
}

emit('pointerdown', 200, 400);
assert(!emit('pointermove', 202, 398).stopped, 'Small tap jitter reaches tool handlers');
assert(!emit('pointerup', 202, 398).stopped);
assert(!emit('click', 202, 398).prevented, 'A tool tap still activates the tool');
assert.equal(cancelled, 0);

emit('pointerdown', 200, 400);
assert(emit('pointermove', 200, 360).stopped);
assert.equal(page.scrollY, 340);
assert.equal(cancelled, 1, 'Scrolling cancels any rewrite preview or pending selection');
// Moving the iframe changes its client coordinates while the screen coordinate
// continues to measure only the pointer movement.
emit('lostpointercapture', 200, 360, {target: tool});
emit('pointermove', 200, 340, {clientY: 380});
assert.equal(page.scrollY, 360, 'Scrolling never feeds the iframe movement back into the drag');
emit('pointerup', 200, 340, {clientY: 400});
assert.equal(page.scrollY, 360);
assert(emit('click', 200, 340).prevented, 'A completed drag never activates a tool');
assert.equal(captured, null);

const beforeFractional = page.scrollY;
emit('pointerdown', 200, 400);
for (let step = 1; step <= 9; step++) emit('pointermove', 200, 400 - step * 7.5);
emit('pointerup', 200, 332.5);
assert.equal(page.scrollY, Math.round(beforeFractional + 67.5), 'Fractional movement is carried between events without rounding drift');

for (const target of [expression, handle]) {
    const before = page.scrollY;
    emit('pointerdown', 200, 400, {target});
    assert(!emit('pointermove', 200, 300, {target}).stopped);
    emit('pointerup', 200, 300, {target});
    assert.equal(page.scrollY, before, 'Expression selection and toolbar handles retain their own gestures');
}
assert(!emit('click', 200, 300).prevented, 'A later tap is not swallowed');
emit('pointerdown', 200, 400, {pointerType: 'touch'});
emit('pointermove', 200, 330, {pointerType: 'touch'});
emit('pointerup', 200, 320, {pointerType: 'touch'});
assert(frames.size > 0, 'Touch scrolling coasts after release');
const beforeGlide = page.scrollY;
const [id, callback] = frames.entries().next().value;
frames.delete(id); now += 16; callback(now);
assert(page.scrollY > beforeGlide);
emit('pointerdown', 200, 400, {target: expression});
assert.equal(frames.size, 0, 'A new interaction immediately stops scrolling momentum');

const beforeWheel = page.scrollY;
assert(emit('wheel', 0, 0, {deltaX: 0, deltaY: 3, deltaMode: 1}).prevented);
assert.equal(page.scrollY, beforeWheel + 48, 'Wheel input over the player scrolls the page');
assert(!emit('wheel', 0, 0, {ctrlKey: true}).prevented, 'Browser zoom is left to the browser');
assert(!emit('wheel', 0, 0, {target: handle}).prevented, 'Open menus retain their own scrolling');
console.log('Embedded page scrolling, tap/drag separation, stable iframe coordinates, selection/handle exclusions, wheel routing and touch momentum passed.');
