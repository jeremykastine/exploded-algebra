/* JSON recordings and the seven exercise modes. Also usable by Node tests. */
const ExplodedAlgebraSession = (() => {
    const modes = Object.freeze({
        all: { label: 'Unguided — All Rewrites', description: 'Find your own route with any equivalent pencil rewrite.' },
        constant: { label: 'Unguided — Constant Rewrites', description: 'Find your own route using constant pencil rewrites and the property tools.' },
        given: { label: 'Unguided — Given Rewrites', description: 'Match the supplied rewrites, then use them in any order.', matching: true },
        'exact-build': { label: 'Guided — Exact, Including Building', description: 'Copy the recorded construction, selections, and solution.', guided: true, building: true },
        exact: { label: 'Guided — Exact, Without Building', description: 'Copy the recorded selections and solution.', guided: true },
        shortcuts: { label: 'Guided — Rewrite Shortcuts', description: 'Follow the solution using supplied rewrite cards.', guided: true, shortcuts: true },
        'shortcuts-match': { label: 'Guided — Rewrite Shortcuts and Matching', description: 'Follow yellow matching prompts, then the guided solution.', guided: true, shortcuts: true, matching: true }
    });
    const types = new Set(['select', 'clear', 'tool', 'action', 'builder', 'commuteChoice', 'undo']);
    function validate(input) {
        if (!input || input.format !== 'exploded-algebra-recording' || input.formatVersion !== 1) {
            throw new Error('Choose an Exploded Algebra JSON recording.');
        }
        const data = JSON.parse(JSON.stringify(input));
        if (!data.origin || typeof data.origin !== 'string' || !data.destination || typeof data.destination !== 'string') {
            throw new Error('The JSON needs an origin and destination.');
        }
        if (data.defaultMode !== undefined && data.defaultMode !== 'ask' && !Object.hasOwn(modes, data.defaultMode)) {
            throw new Error('The JSON has an unknown default mode.');
        }
        for (const key of ['building', 'solution']) {
            if (data[key] !== undefined && (!Array.isArray(data[key]) || data[key].some(step => !step || !types.has(step.type)))) {
                throw new Error(`The JSON has an invalid ${key} recording.`);
            }
            data[key] ||= [];
            const pathIsValid = path => Array.isArray(path) && path.every(index => Number.isInteger(index) && index >= 0);
            const targetIsValid = target => target && pathIsValid(target.path) &&
                Number.isInteger(target.firstPart) && Number.isInteger(target.lastPart) &&
                target.firstPart >= 0 && target.lastPart >= target.firstPart;
            for (const step of data[key]) {
                if (step.type === 'select' && (typeof step.expression !== 'string' || !targetIsValid(step) ||
                    !Array.isArray(step.clicks) || !step.clicks.length || !step.clicks.every(targetIsValid))) {
                    throw new Error('The JSON has an invalid recorded selection.');
                }
                if (step.type === 'tool' && (typeof step.tool !== 'string' || !step.tool)) throw new Error('The JSON has an invalid recorded tool.');
                if (['builder', 'action'].includes(step.type) && (typeof step.action !== 'string' || !step.action)) throw new Error('The JSON has an invalid recorded input.');
                if (step.type === 'commuteChoice' && (!Number.isInteger(step.relativeIndex) || step.relativeIndex < 0)) throw new Error('The JSON has an invalid commutation choice.');
                if (step.numericalRewrite && (typeof step.numericalRewrite.from !== 'string' || typeof step.numericalRewrite.to !== 'string')) {
                    throw new Error('The JSON has an invalid recorded replacement.');
                }
            }
        }
        if (data.rewrites !== undefined && (!Array.isArray(data.rewrites) || data.rewrites.some(pair =>
            !Array.isArray(pair) || pair.length !== 2 || pair.some(text => typeof text !== 'string' || !text)))) {
            throw new Error('The JSON has invalid rewrite pairs.');
        }
        data.rewrites ||= [];
        if (JSON.stringify(data).length > 10000000) throw new Error('This recording is too large to open.');
        return data;
    }
    function availability(data, mode) {
        if (!Object.hasOwn(modes, mode)) return 'Unknown exercise mode.';
        if (modes[mode].guided && !data.solution.length && data.origin !== data.destination) return 'This JSON has no recorded solution.';
        if (modes[mode].building && (!data.building.length || data.building.at(-1).action !== 'submit')) return 'This JSON has no complete construction recording.';
        return '';
    }
    function shortcutSteps(steps) {
        const result = [];
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            if (step.type === 'tool' && step.tool === 'numericalRewrite') {
                let end = i + 1;
                if (steps[end]?.type === 'action' && steps[end].action === 'chooseNumericalRewrite' && steps[end].numericalRewrite) {
                    const rewrite = steps[end].numericalRewrite;
                    result.push({ ...step, rewrite: [rewrite.from, rewrite.to] });
                    i = end;
                    continue;
                }
                while (steps[end]?.type === 'builder') {
                    if (steps[end].action === 'submit' && steps[end].numericalRewrite) break;
                    end++;
                }
                if (steps[end]?.action === 'submit' && steps[end].numericalRewrite) {
                    const rewrite = steps[end].numericalRewrite;
                    result.push({ ...step, rewrite: [rewrite.from, rewrite.to] });
                    i = end;
                    continue;
                }
            }
            result.push(step);
        }
        return result;
    }
    return Object.freeze({ modes, validate, availability, shortcutSteps });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ExplodedAlgebraSession;
