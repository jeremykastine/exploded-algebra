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

    function installPageScrolling({ containsExpression, cancelInteraction }) {
        const page = window.parent;
        // Writing pages and their players share an origin, so scroll the reading
        // page itself rather than moving anything inside the player.
        try { void page.document; } catch { return; }
        const independentControl = target => target.closest(
            'dialog, #workspaceUtilityMenuItems, #toolOptionMenu, ' +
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
            const x = event.screenX, y = event.screenY;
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
            if (drag || event.isPrimary === false || event.button !== 0 || independentControl(event.target) || containsExpression(event)) return;
            drag = { id: event.pointerId, type: event.pointerType, x: event.screenX, y: event.screenY,
                scrollX: page.scrollX, scrollY: page.scrollY,
                dragging: false, samples: [{ x: page.scrollX, y: page.scrollY, time: event.timeStamp }] };
        }, true);
        document.addEventListener('pointermove', move, { capture: true, passive: false });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, finish, true);
        document.addEventListener('click', event => {
            if (!suppressClick || event.detail === 0) return;
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
        document.addEventListener('wheel', event => {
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
    }

    function create({ svg, viewport, toolbar, header, change, cancelInteraction }) {
        const state = { seam: 56, headerHeight: 44, overlayHeight: 0, toolbarGap: 16, requestedScale: 1, requestedToolbarScale: 1, toolbarScale: 1,
            toolbarLeft: null, toolbarWidth: null, rewriteHeight: 0, box: null, view: null, height: null };
        document.body.classList.add('compact-workspace');
        if (window.parent !== window) document.body.classList.add('workspace-embedded');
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
            if (!box) return 4;
            const size = screenSize();
            return Math.min(size.width / Math.max(1, box.right - box.left), Math.max(1, size.height - state.headerHeight) / Math.max(1, box.bottom - box.top));
        }
        function toolbarScaleLimit() {
            const size = screenSize(), style = getComputedStyle(toolbar);
            const rows = Number(style.getPropertyValue('--palette-rows')) || 3;
            const columns = Number(style.getPropertyValue('--palette-columns')) || 6;
            return Math.min(size.width, size.height * columns / rows) / 240;
        }
        installPageScrolling({
            cancelInteraction,
            containsExpression(event) {
                if (!state.view || !viewport.contains(event.target) || event.target.closest('.workspace-rewrite-next')) return false;
                const rect = viewport.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
                return x >= state.view.left - 4 && x <= state.view.left + state.view.width + 4 &&
                    y >= state.view.top - 4 && y <= state.seam + 4;
            }
        });
        function layoutToolbar() {
            state.toolbarScale = Math.min(state.requestedToolbarScale, toolbarScaleLimit());
            state.toolbarWidth = 240 * state.toolbarScale;
            state.toolbarLeft = (viewport.clientWidth - state.toolbarWidth) / 2;
            if (header) Object.assign(header.style, {left: `${state.toolbarLeft}px`, top: '0px', width: `${state.toolbarWidth}px`});
            const toolbarTop = state.seam + state.toolbarGap;
            Object.assign(toolbar.style, { left: `${state.toolbarLeft}px`, top: `${toolbarTop}px`,
                right: 'auto', bottom: 'auto', width: `${state.toolbarWidth}px` });
            document.body.style.setProperty('--palette-top', `${toolbarTop}px`);
            document.body.style.setProperty('--compact-expression-height', `${state.seam}px`);
            const style = getComputedStyle(toolbar);
            const rows = Number(style.getPropertyValue('--palette-rows')) || 3;
            const columns = Number(style.getPropertyValue('--palette-columns')) || 6;
            const height = Math.ceil(Math.max(state.overlayHeight, toolbarTop + state.toolbarWidth * rows / columns + state.rewriteHeight + 8));
            document.body.style.height = `${height}px`;
            document.documentElement.style.height = `${height}px`;
            if (height !== state.height) {
                state.height = height;
                if (window.parent !== window) window.parent.postMessage({type:'exploded-algebra:embed-height', height}, location.origin);
            }
        }

        return Object.assign(state, {
            prepare() {
                state.requestedScale = 1;
                state.box = null;
                state.seam = state.headerHeight + 12;
                layoutToolbar();
            },
            layoutToolbar,
            expressionScaleLimit,
            toolbarScaleLimit,
            setOverlayHeight(height) {
                state.overlayHeight = Math.max(0, height);
                layoutToolbar();
            },
            setRewriteHeight(height) {
                if (Math.abs(state.rewriteHeight - height) < .01) return;
                state.rewriteHeight = Math.max(0, height);
                layoutToolbar();
            },
            setToolbarScale(scale) {
                state.requestedToolbarScale = clamp(scale, .1, 4);
                layoutToolbar();
                change();
            },
            setScale(scale) {
                state.requestedScale = clamp(scale, .1, 4);
                change();
            },
            position(box) {
                state.box = box;
                const scale = Math.min(state.requestedScale, expressionScaleLimit(box));
                state.seam = Math.max(0, box.bottom - box.top) * scale + state.headerHeight + 12;
                layoutToolbar();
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
            clearSelection() { svg.querySelector('[data-drag-selection]')?.remove(); }
        });
    }
    return { fit, create, installPageScrolling, workspace: null };
})();
if (typeof window !== 'undefined') window.ExplodedAlgebraCompact = ExplodedAlgebraCompact;
if (typeof module !== 'undefined' && module.exports) module.exports = ExplodedAlgebraCompact;
