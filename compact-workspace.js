/* Shared integrated workspace for direct links and inline exercises. */
const ExplodedAlgebraCompact = (() => {
    const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

    function fit(box, seam, requestedScale, center) {
        const scale = requestedScale;
        const half = (box.right - box.left) * scale / 2;
        const middle = center;
        return { scale, x: middle - (box.left + box.right) / 2 * scale, y: seam - box.bottom * scale,
            left: middle - half, top: seam - (box.bottom - box.top) * scale, width: half * 2 };
    }

    function installPageScrolling({ containsExpression = () => false, cancelInteraction = () => {},
        nativeTouch = false, routeWheel = true, scrollControls = false } = {}) {
        const page = window.parent;
        // Writing pages and their players share an origin, so scroll the reading
        // page itself rather than moving anything inside the player.
        try { void page.document; } catch { return; }
        const independentControl = target => target.closest(
            'dialog, .workspace-toolbar-popover, #toolOptionMenu, ' +
            '#floatingToolMenu, #rewriteMatchingStage, input, textarea, select, [contenteditable="true"]');
        let drag = null, suppressClick = false, momentumFrame = null;
        const stopMomentum = () => {
            if (momentumFrame !== null) page.cancelAnimationFrame(momentumFrame);
            momentumFrame = null;
        };
        const stopPageMomentum = () => page.dispatchEvent(new Event('exploded-algebra:stop-scroll'));
        const scroll = (x, y) => page.scrollBy({ left: x, top: y, behavior: 'instant' });
        const startMomentum = (samples, releasedAt) => {
            if (page.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const first = samples.find(sample => releasedAt - sample.time <= 100), last = samples.at(-1);
            if (!first || last.time <= first.time || releasedAt - last.time > 80) return;
            let vx = (last.x - first.x) / (last.time - first.time);
            let vy = (last.y - first.y) / (last.time - first.time);
            const limit = Math.min(1, 2.5 / Math.hypot(vx, vy));
            vx *= limit; vy *= limit;
            let previous = page.performance.now();
            const glide = time => {
                const decay = Math.exp(-(time - previous) / 220), distance = 220 * (1 - decay);
                previous = time;
                const x = page.scrollX, y = page.scrollY;
                scroll(vx * distance, vy * distance);
                vx = page.scrollX === x ? 0 : vx * decay;
                vy = page.scrollY === y ? 0 : vy * decay;
                momentumFrame = Math.hypot(vx, vy) >= .02 ? page.requestAnimationFrame(glide) : null;
            };
            momentumFrame = page.requestAnimationFrame(glide);
        };
        const move = event => {
            if (drag?.id !== event.pointerId) return;
            // Screen coordinates remain stable as scrolling moves the iframe
            // beneath the pointer. Client coordinates would feed that movement
            // back into the next scroll delta.
            const x = Number.isFinite(event.screenX) ? event.screenX : event.clientX;
            const y = Number.isFinite(event.screenY) ? event.screenY : event.clientY;
            if (!drag.dragging) {
                if (Math.hypot(x - drag.x, y - drag.y) <= (drag.type === 'mouse' ? 6 : 12)) return;
                drag.dragging = true;
                suppressClick = true;
                cancelInteraction();
                try { document.documentElement.setPointerCapture(event.pointerId); } catch { /* Document listeners still track the drag. */ }
            }
            // Keep fractional movement between events instead of rounding each
            // incremental scroll independently.
            drag.scrollX += drag.x - x;
            drag.scrollY += drag.y - y;
            page.scrollTo({ left: drag.scrollX, top: drag.scrollY, behavior: 'instant' });
            if (Math.abs(page.scrollX - drag.scrollX) > 1) drag.scrollX = page.scrollX;
            if (Math.abs(page.scrollY - drag.scrollY) > 1) drag.scrollY = page.scrollY;
            drag.x = x; drag.y = y;
            drag.samples.push({ x: page.scrollX, y: page.scrollY, time: event.timeStamp });
            while (drag.samples.length > 1 && event.timeStamp - drag.samples[0].time > 100) drag.samples.shift();
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        const finish = event => {
            if (drag?.id !== event.pointerId) return;
            if (event.type === 'lostpointercapture' && event.target !== document.documentElement) return;
            if (event.type === 'pointerup') move(event);
            const finished = drag;
            drag = null;
            if (!finished.dragging) return;
            if (document.documentElement.hasPointerCapture(event.pointerId)) {
                document.documentElement.releasePointerCapture(event.pointerId);
            }
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.type === 'pointerup' && finished.type !== 'mouse') startMomentum(finished.samples, event.timeStamp);
        };
        document.addEventListener('pointerdown', event => {
            stopPageMomentum();
            suppressClick = false;
            // The article keeps the browser's native touch scrolling and pinch
            // zoom. Embedded players need our forwarding because their own
            // document cannot scroll the containing article natively.
            if (nativeTouch && event.pointerType !== 'mouse') return;
            if (drag || event.isPrimary === false || event.button !== 0 ||
                (!scrollControls && independentControl(event.target)) || containsExpression(event)) return;
            drag = { id: event.pointerId, type: event.pointerType,
                x: Number.isFinite(event.screenX) ? event.screenX : event.clientX,
                y: Number.isFinite(event.screenY) ? event.screenY : event.clientY,
                scrollX: page.scrollX, scrollY: page.scrollY,
                dragging: false, samples: [{ x: page.scrollX, y: page.scrollY, time: event.timeStamp }] };
            if (nativeTouch) {
                // Keep a mouse drag that begins beside an iframe in this
                // document, while preserving the original target for taps.
                try { event.target.setPointerCapture(event.pointerId); } catch { /* Capture on movement below. */ }
            }
        }, true);
        for (const type of ['selectstart', 'dragstart']) document.addEventListener(type, event => {
            if (drag) event.preventDefault();
        }, true);
        document.addEventListener('pointermove', move, { capture: true, passive: false });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, finish, true);
        document.addEventListener('click', event => {
            if (!suppressClick || event.detail === 0) return;
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
        if (routeWheel) document.addEventListener('wheel', event => {
            if (event.ctrlKey || independentControl(event.target)) return;
            stopPageMomentum();
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.innerHeight : 1;
            scroll(event.deltaX * unit, event.deltaY * unit);
            event.preventDefault();
        }, { capture: true, passive: false });
        page.addEventListener('exploded-algebra:stop-scroll', stopMomentum);
        for (const type of ['pointerdown', 'wheel', 'keydown', 'blur']) page.addEventListener(type, stopMomentum, true);
        window.addEventListener('pagehide', () => {
            stopMomentum();
            page.removeEventListener('exploded-algebra:stop-scroll', stopMomentum);
            for (const type of ['pointerdown', 'wheel', 'keydown', 'blur']) page.removeEventListener(type, stopMomentum, true);
        }, {once: true});
        window.addEventListener('blur', () => { drag = null; stopMomentum(); cancelInteraction(); });
        return {
            scrollGesture(event, origin) {
                if (!origin || (drag && drag.id !== event.pointerId)) return false;
                stopPageMomentum();
                if (!drag) drag = {
                    id: event.pointerId, type: origin.pointerType || event.pointerType,
                    x: Number.isFinite(origin.screenX) ? origin.screenX : origin.clientX,
                    y: Number.isFinite(origin.screenY) ? origin.screenY : origin.clientY,
                    scrollX: page.scrollX, scrollY: page.scrollY, dragging: false,
                    samples: [{ x: page.scrollX, y: page.scrollY, time: origin.time ?? event.timeStamp }]
                };
                move(event);
                const scrolling = drag.dragging;
                if (event.type === 'pointerup' || event.type === 'pointercancel') finish(event);
                return scrolling;
            }
        };
    }

    function installToolbarAnchoring({ toolbar, header, onOffsetChange, isBusy }) {
        let page = window;
        try { if (window.parent.document?.documentElement) page = window.parent; } catch { /* Use this document. */ }
        const pageDocument = page.document || document;
        const state = { active: null, offset: 0, frame: null };
        let pressed = null, adjusting = false, buffer = null;
        const listeners = [];
        const listen = (target, name, fn, options) => {
            target.addEventListener(name, fn, options);
            listeners.push(() => target.removeEventListener?.(name, fn, options));
        };
        const frameTop = () => {
            try { return page !== window ? window.frameElement.getBoundingClientRect().top : 0; } catch { return 0; }
        };
        const point = (bar, fraction) => {
            const rect = bar.getBoundingClientRect();
            return rect.top + rect.height * fraction + frameTop();
        };
        function release() {
            if (state.frame !== null) window.cancelAnimationFrame?.(state.frame);
            state.frame = null;
            if (state.active) pageDocument.documentElement.style.overflowAnchor = state.active.previousScrollAnchor;
            state.active = null;
        }
        function ensureScrollRoom(y) {
            const root = pageDocument.scrollingElement || pageDocument.documentElement;
            const maximum = Math.max(0, root.scrollHeight - root.clientHeight);
            if (y <= maximum + .5) return;
            if (!buffer) {
                buffer = pageDocument.createElement('div');
                buffer.dataset.workspaceScrollBuffer = '';
                buffer.setAttribute('aria-hidden', 'true');
                Object.assign(buffer.style, {height:'0px', width:'1px', margin:'0', padding:'0', border:'0', pointerEvents:'none', visibility:'hidden', flexShrink:'0'});
                pageDocument.body.appendChild(buffer);
            }
            const top = buffer.getBoundingClientRect().top + page.scrollY;
            buffer.style.height = `${Math.max(parseFloat(buffer.style.height) || 0, Math.ceil(y + root.clientHeight - top + 1))}px`;
        }
        function offset(value) {
            value = Math.max(0, value);
            if (Math.abs(value - state.offset) < .01) return;
            state.offset = value;
            onOffsetChange(state.offset);
        }
        function compensate() {
            const anchor = state.active;
            if (!anchor || adjusting) return;
            if (anchor.bar.isConnected === false) { release(); return; }
            adjusting = true;
            try {
                for (let pass = 0; pass < 4; pass++) {
                    const delta = point(anchor.bar, anchor.fraction) - anchor.y;
                    if (Math.abs(delta) < .4) break;
                    if (delta > 0 && state.offset > 0) {
                        offset(state.offset - Math.min(delta, state.offset));
                        continue;
                    }
                    const target = page.scrollY + delta;
                    if (target < 0) { offset(state.offset - target); continue; }
                    ensureScrollRoom(target);
                    page.scrollTo({left:page.scrollX, top:target, behavior:'instant'});
                }
                if (state.offset > 0) ensureScrollRoom(page.scrollY + state.offset);
                anchor.expectedScroll = page.scrollY;
            } finally { adjusting = false; }
        }
        function begin(candidate) {
            page.dispatchEvent(new Event('exploded-algebra:release-toolbar-anchor'));
            release();
            state.active = {...candidate, quiet:0, expectedScroll:page.scrollY,
                previousScrollAnchor:pageDocument.documentElement.style.overflowAnchor};
            pageDocument.documentElement.style.overflowAnchor = 'none';
            const tick = () => {
                if (!state.active) return;
                compensate();
                if (!state.active) return;
                state.active.quiet = isBusy?.() ? 0 : state.active.quiet + 1;
                if (state.active.quiet >= 2) { release(); return; }
                state.frame = window.requestAnimationFrame(tick);
            };
            state.frame = window.requestAnimationFrame(tick);
        }
        function candidate(event) {
            const target = event.target;
            let button = target.closest?.('button');
            const rewrite = target.closest?.('.workspace-rewrite-next');
            const bar = rewrite ? toolbar : button?.closest('#exerciseModeDialog') ? header : button?.closest('#bottomControlsPanel, #workspaceToolbar');
            if (!bar || (bar !== toolbar && bar !== header) || button?.disabled) return null;
            if (rewrite) button = toolbar.querySelector('[data-contextual-manual-rewrite]');
            const rect = bar.getBoundingClientRect();
            if (!rect.height) return null;
            const buttonRect = button?.getBoundingClientRect();
            const y = event.type === 'pointerdown' && !rewrite ? event.clientY
                : buttonRect ? buttonRect.top + buttonRect.height / 2 : rect.top + rect.height / 2;
            const fraction = bar === header ? 0 : clamp((y - rect.top) / rect.height, 0, 1);
            return {bar, fraction, y:point(bar, fraction)};
        }
        listen(document, 'pointerdown', event => {
            release(); pressed = null;
            if (event.isPrimary !== false && event.button === 0) pressed = candidate(event);
        }, true);
        listen(document, 'pointercancel', () => { pressed = null; }, true);
        listen(document, 'click', event => {
            const next = candidate(event);
            if (!next) { pressed = null; return; }
            begin(pressed?.bar === next.bar ? pressed : next);
            pressed = null;
        }, true);
        const manual = event => {
            if (event?.type === 'blur' && event.target !== event.currentTarget) return;
            release(); pressed = null;
        };
        for (const type of ['wheel', 'keydown', 'blur']) listen(window, type, manual, true);
        if (page !== window) for (const type of ['pointerdown', 'wheel', 'keydown', 'blur']) listen(page, type, manual, true);
        listen(page, 'exploded-algebra:release-toolbar-anchor', release);
        listen(page, 'scroll', () => {
            if (state.active && !adjusting && Math.abs(page.scrollY - state.active.expectedScroll) > 1) release();
        }, {passive:true});
        window.addEventListener('pagehide', () => {
            release();
            for (const remove of listeners) remove();
            buffer?.remove();
        }, {once:true});
        return {state, compensate, release, prepare() {
            if (state.active?.bar !== header) { release(); offset(0); }
        }};
    }

    function create({ svg, viewport, toolbar, header, change, cancelInteraction, isBusy,
        canSelectExpression = () => true }) {
        const state = { seam: 56, headerHeight: 44, entryPromptHeight: 0, overlayHeight: 0, toolbarGap: 16, requestedScale: 1, scale: 1, toolbarScale: 1, offset: 0, baseHeight: 0,
            toolbarLeft: null, toolbarWidth: null, rewriteHeight: 0, box: null, view: null, height: null };
        document.body.classList.add('compact-workspace');
        document.documentElement.classList?.add('compact-workspace-page');
        if (window.parent !== window) { document.body.classList.add('workspace-embedded'); document.documentElement.classList?.add('workspace-embedded-page'); }
        function screenSize() {
            let host = window;
            try { if (window.parent !== window && window.parent.document) host = window.parent; } catch { /* Use the local viewport. */ }
            return { width: Math.max(1, Math.min(viewport.clientWidth, host.visualViewport?.width || host.innerWidth || viewport.clientWidth)),
                height: Math.max(1, (host.visualViewport?.height || host.innerHeight || 800) - 24) };
        }
        try {
            if (window.parent !== window && window.parent.document) {
                const parent = window.parent;
                const resize = () => { layoutToolbar(); change(); };
                parent.addEventListener('resize', resize);
                parent.visualViewport?.addEventListener('resize', resize);
                window.addEventListener('pagehide', () => {
                    parent.removeEventListener('resize', resize);
                    parent.visualViewport?.removeEventListener('resize', resize);
                }, {once: true});
            }
        } catch { /* The local resize listener still applies. */ }
        function expressionScaleLimit(box = state.box) {
            return box ? screenSize().width / Math.max(1, box.right - box.left) : 4;
        }
        function toolbarScaleLimit() {
            return screenSize().width / 240;
        }
        const anchoring = installToolbarAnchoring({toolbar, header, isBusy,
            onOffsetChange(offset) {
                state.offset = offset;
                document.body.style.setProperty('--compact-workspace-offset', `${offset}px`);
                updatePlayerHeight();
            }
        });
        const pageScrolling = installPageScrolling({
            scrollControls: true,
            cancelInteraction() { anchoring.release(); cancelInteraction?.(); },
            containsExpression(event) {
                if (!canSelectExpression() || isBusy?.() || !state.view || !viewport.contains(event.target) ||
                    event.target.closest('.workspace-rewrite-next')) return false;
                const rect = viewport.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
                return x >= state.view.left - 4 && x <= state.view.left + state.view.width + 4 &&
                    y >= state.view.top - 4 && y <= state.seam + 4;
            }
        });
        function layoutToolbar() {
            state.scale = Math.min(state.requestedScale, expressionScaleLimit());
            state.toolbarScale = Math.min(state.requestedScale, toolbarScaleLimit());
            state.headerHeight = 44 * state.toolbarScale;
            document.body.style.setProperty('--compact-header-height', `${state.headerHeight}px`);
            state.seam = (state.box ? Math.max(0, state.box.bottom - state.box.top) * state.scale : 0) + state.headerHeight + 12 + state.entryPromptHeight;
            state.toolbarWidth = 240 * state.toolbarScale;
            state.toolbarLeft = (viewport.clientWidth - state.toolbarWidth) / 2;
            if (header) {
                Object.assign(header.style, {left: `${state.toolbarLeft}px`, top: '0px', width: `${state.toolbarWidth}px`});
                header.style.setProperty('--workspace-control-cell', `${state.toolbarWidth / 3}px`);
                header.style.setProperty('--workspace-control-scale', state.toolbarScale);
            }
            const toolbarTop = state.seam + state.toolbarGap;
            Object.assign(toolbar.style, { left: `${state.toolbarLeft}px`, top: `${toolbarTop}px`,
                right: 'auto', bottom: 'auto', width: `${state.toolbarWidth}px` });
            document.body.style.setProperty('--palette-top', `${toolbarTop}px`);
            document.body.style.setProperty('--compact-expression-height', `${state.seam}px`);
            const style = getComputedStyle(toolbar);
            const rows = Number(style.getPropertyValue('--palette-rows')) || 3;
            const columns = Number(style.getPropertyValue('--palette-columns')) || 6;
            state.baseHeight = Math.ceil(Math.max(state.overlayHeight, toolbarTop + state.toolbarWidth * rows / columns + state.rewriteHeight + 8));
            updatePlayerHeight();
            anchoring.compensate();
        }
        function updatePlayerHeight() {
            const height = Math.ceil(state.baseHeight + state.offset);
            document.body.style.height = `${height}px`;
            document.documentElement.style.height = `${height}px`;
            if (height !== state.height) {
                state.height = height;
                if (window.parent !== window) {
                    try {
                        const frame = window.frameElement;
                        if (frame && window.parent.document === frame.ownerDocument) frame.style.height = `${Math.max(120, Math.min(10000, height))}px`;
                    } catch { /* The height message also supports other hosts. */ }
                    window.parent.postMessage({type:'exploded-algebra:embed-height', height}, location.origin);
                }
            }
        }

        return Object.assign(state, {
            anchorState: anchoring.state,
            releaseAnchor: anchoring.release,
            prepare() {
                anchoring.prepare();
                state.requestedScale = 1;
                state.box = null;
                state.seam = state.headerHeight + 12;
                layoutToolbar();
            },
            layoutToolbar,
            expressionScaleLimit,
            toolbarScaleLimit,
            setEntryPromptHeight(height) {
                if (state.entryPromptHeight === height) return;
                state.entryPromptHeight = Math.max(0, height);
                layoutToolbar();
            },
            setOverlayHeight(height) {
                if (Math.abs(state.overlayHeight - height) < .01) return;
                state.overlayHeight = Math.max(0, height);
                layoutToolbar();
            },
            setRewriteHeight(height) {
                if (Math.abs(state.rewriteHeight - height) < .01) return;
                state.rewriteHeight = Math.max(0, height);
                layoutToolbar();
            },
            setScale(scale) {
                state.requestedScale = clamp(scale, .1, 4);
                change();
            },
            position(box) {
                state.box = box;
                layoutToolbar();
                const scale = state.scale;
                const center = state.toolbarLeft + state.toolbarWidth / 2;
                state.view = fit(box, state.seam, scale, center);
                return state.view;
            },
            showSelection(from, to) {
                let rect = svg.querySelector('[data-drag-selection]');
                if (!rect) {
                    rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    rect.dataset.dragSelection = '';
                    svg.appendChild(rect);
                }
                for (const [name, value] of Object.entries({x:Math.min(from.x,to.x), y:Math.min(from.y,to.y),
                    width:Math.abs(to.x-from.x), height:Math.abs(to.y-from.y)})) rect.setAttribute(name, value);
            },
            scrollGesture(event, origin) { return pageScrolling?.scrollGesture(event, origin) || false; },
            clearSelection() { svg.querySelector('[data-drag-selection]')?.remove(); }
        });
    }
    return { fit, create, installPageScrolling, installToolbarAnchoring, workspace: null };
})();
if (typeof window !== 'undefined') window.ExplodedAlgebraCompact = ExplodedAlgebraCompact;
if (typeof module !== 'undefined' && module.exports) module.exports = ExplodedAlgebraCompact;
