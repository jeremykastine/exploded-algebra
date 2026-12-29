/* Geometry and controls for exercises embedded in a reading page. */
const ExplodedAlgebraCompact = (() => {
    const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

    function fit(box, seam, requestedScale, center) {
        const scale = requestedScale;
        const half = (box.right - box.left) * scale / 2;
        const middle = center;
        return { scale, x: middle - (box.left + box.right) / 2 * scale, y: seam - box.bottom * scale,
            left: middle - half, top: seam - (box.bottom - box.top) * scale, width: half * 2 };
    }

    function create({ svg, viewport, toolbar, change }) {
        const state = { seam: 180, reservedHeight: 108, requestedScale: 1,
            toolbarLeft: null, toolbarWidth: null, rewriteHeight: 0, box: null, view: null, height: null };
        document.body.classList.add('compact-workspace');
        function layoutToolbar() {
            const width = viewport.clientWidth;
            state.toolbarWidth = clamp(state.toolbarWidth ?? Math.min(360, width), Math.min(180, width), width);
            state.toolbarLeft = clamp(state.toolbarLeft ?? (width - state.toolbarWidth) / 2, 0, width - state.toolbarWidth);
            Object.assign(toolbar.style, { left: `${state.toolbarLeft}px`, top: `${state.seam}px`,
                right: 'auto', bottom: 'auto', width: `${state.toolbarWidth}px` });
            document.body.style.setProperty('--palette-top', `${state.seam}px`);
            document.body.style.setProperty('--compact-expression-height', `${state.seam}px`);
            const style = getComputedStyle(toolbar);
            const rows = Number(style.getPropertyValue('--palette-rows')) || 3;
            const columns = Number(style.getPropertyValue('--palette-columns')) || 7;
            const height = Math.ceil(state.seam + state.toolbarWidth * rows / (columns + 2) + state.rewriteHeight + 8);
            document.body.style.height = `${height}px`;
            document.documentElement.style.height = `${height}px`;
            if (height !== state.height) {
                state.height = height;
                if (window.parent !== window) window.parent.postMessage({type:'exploded-algebra:embed-height', height}, location.origin);
            }
        }

        return Object.assign(state, {
            prepare(size) {
                state.requestedScale = 1;
                state.reservedHeight = Math.max(56, size.height * 1.35);
                state.seam = Math.ceil(state.reservedHeight + 72);
                layoutToolbar();
            },
            layoutToolbar,
            setRewriteHeight(height) {
                if (Math.abs(state.rewriteHeight - height) < .01) return;
                state.rewriteHeight = Math.max(0, height);
                layoutToolbar();
            },
            adjustToolbar(action, dx, rect) {
                if (action === 'move') state.toolbarLeft = rect.left + dx;
                else if (action === 'resize-left') {
                    state.toolbarWidth = clamp(rect.width - dx, Math.min(180, viewport.clientWidth), rect.right);
                    state.toolbarLeft = rect.right - state.toolbarWidth;
                } else state.toolbarWidth = clamp(rect.width + dx, Math.min(180, viewport.clientWidth), viewport.clientWidth - rect.left);
                layoutToolbar();
                change();
            },
            setScale(scale) {
                state.requestedScale = clamp(scale, .1, 4);
                state.seam = Math.ceil(state.reservedHeight * state.requestedScale + 72);
                change();
            },
            position(box) {
                state.box = box;
                layoutToolbar();
                const center = state.toolbarLeft + state.toolbarWidth / 2;
                state.view = fit(box, state.seam, state.requestedScale, center);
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
    return { fit, create, workspace: null };
})();
if (typeof window !== 'undefined') window.ExplodedAlgebraCompact = ExplodedAlgebraCompact;
if (typeof module !== 'undefined' && module.exports) module.exports = ExplodedAlgebraCompact;
