/* The story's deliberately small language contains only whole numbers, x/y,
   addition and multiplication. Its source is the actual simulation recordings. */
const OriginStoryMath = (() => {
    function parse(expression) {
        const source = expression.replace(/\s/g, '');
        let cursor = 0;
        function node() {
            if (source[cursor++] !== '(') throw new Error('Expected an opening parenthesis.');
            const value = source.slice(cursor).match(/^(?:\d+|[xy])/);
            if (value) {
                cursor += value[0].length;
                if (source[cursor++] !== ')') throw new Error('Expected a closing parenthesis.');
                return { type: 'value', value: value[0], args: [] };
            }
            const args = [node()];
            const operator = source[cursor];
            if (!['+', '*'].includes(operator)) throw new Error('Expected addition or multiplication.');
            while (source[cursor] === operator) {
                cursor++;
                args.push(node());
            }
            if (source[cursor++] !== ')') throw new Error('Expected a closing parenthesis.');
            return { type: operator === '+' ? 'sum' : 'prod', args };
        }
        const result = node();
        if (cursor !== source.length) throw new Error('Unexpected expression content.');
        return result;
    }
    function evaluate(node, count) {
        if (node.type === 'value') return /^[xy]$/.test(node.value) ? BigInt(count) : BigInt(node.value);
        const values = node.args.map(arg => evaluate(arg, count));
        return node.type === 'sum' ? values.reduce((a, b) => a + b, 0n) : values.reduce((a, b) => a * b, 1n);
    }
    function shellCalls(node) {
        return node.type === 'value' ? 0 : node.args.length - 1 + node.args.reduce((total, arg) => total + shellCalls(arg), 0);
    }
    return Object.freeze({ parse, evaluate, shellCalls });
})();

if (typeof module !== 'undefined' && module.exports) module.exports = OriginStoryMath;

if (typeof document !== 'undefined') {
    const recordings = new Map();
    function recording(file) {
        if (!recordings.has(file)) recordings.set(file, fetch(file).then(response => {
            if (!response.ok) throw new Error('The simulation could not be loaded.');
            return response.json();
        }));
        return recordings.get(file);
    }

    function renderDiagram(target, expression) {
        window.ExplodedAlgebraRenderer.renderExpressionInto(target, OriginStoryMath.parse(expression), {
            role: 'img', ariaLabel: target.getAttribute('aria-label'),
            settings: { expressionOutline: false, textFont: '20px Verdana, Arial, Helvetica, sans-serif',
                marginX: 12, marginY: 12, bufferSize: 14, sumGap: 14, productGap: 14,
                expressionStrokeFill: '#111', operationBarShading: 'gradient-gray' }
        });
    }

    async function prepareDream(card, index) {
        const button = card.querySelector('.dream-toggle');
        const player = card.querySelector('.dream-player');
        const status = card.querySelector('.dream-status');
        player.id = `dream-player-${index + 1}`;
        button.setAttribute('aria-controls', player.id);
        try {
            const data = await recording(card.dataset.simulationFile);
            renderDiagram(card.querySelector('.dream-preview'), data.origin);
            button.hidden = false;
            button.addEventListener('click', () => {
                if (!player.hidden) {
                    player.replaceChildren();
                    player.hidden = true;
                    button.textContent = 'Enter this dream';
                    button.setAttribute('aria-expanded', 'false');
                    status.textContent = '';
                    return;
                }
                const frame = document.createElement('iframe');
                frame.title = card.querySelector('h3').textContent;
                frame.src = card.querySelector('.dream-link').href;
                player.replaceChildren(frame);
                player.hidden = false;
                button.textContent = 'Close this dream';
                button.setAttribute('aria-expanded', 'true');
                status.textContent = 'Select the green-outlined region, then use the green tool or rewrite card. Drag to pan; pinch or use the Zoom menu to see more. Open the simulation in a new tab for more room.';
            });
        } catch {
            status.textContent = 'The diagram could not be loaded. You can still read the story and use the simulation link. If you opened the files directly, serve the site over HTTP to load the recordings.';
        }
    }

    async function prepareReckoning() {
        const result = document.getElementById('comparison-results');
        try {
            const data = await recording('exercises/story-whole-reckoning.json');
            renderDiagram(document.getElementById('memory-diagram'), data.origin);
            const toggle = document.getElementById('memory-toggle');
            toggle.hidden = false;
            toggle.addEventListener('click', () => {
                const diagram = document.getElementById('memory-diagram');
                diagram.hidden = !diagram.hidden;
                toggle.textContent = diagram.hidden ? 'Show the diagram again' : 'Hide the diagram and picture it';
                toggle.setAttribute('aria-expanded', String(!diagram.hidden));
            });

            const original = OriginStoryMath.parse(data.origin);
            const shortcut = OriginStoryMath.parse(data.destination);
            const input = document.getElementById('arriving-count');
            const update = () => {
                if (!input.validity.valid || !/^\d+$/.test(input.value)) {
                    result.textContent = 'Enter a whole arriving count from zero to one billion.';
                    return;
                }
                const count = BigInt(input.value);
                const longAnswer = OriginStoryMath.evaluate(original, count).toLocaleString('en-US');
                const shortAnswer = OriginStoryMath.evaluate(shortcut, count).toLocaleString('en-US');
                result.innerHTML = `<p>The long poem gives <strong>${longAnswer}</strong>, using <strong>${OriginStoryMath.shellCalls(original)} shell calls</strong>.</p><p>The short reckoning gives <strong>${shortAnswer}</strong>, using <strong>${OriginStoryMath.shellCalls(shortcut)} shell calls</strong>.</p>`;
            };
            input.addEventListener('input', update);
            const examples = ['0', '1', '23', '1000', '1000000000', '7'];
            let example = 0;
            const another = document.getElementById('another-count');
            another.hidden = false;
            another.addEventListener('click', () => { input.value = examples[example++ % examples.length]; update(); });
            update();
        } catch {
            result.textContent = 'The live comparison could not be loaded. For an arriving count of seven, both procedures give 170: ten shell calls for the poem, two for the shortcut.';
        }
    }

    // Each recording and diagram is independent; embedded apps start only on request.
    Promise.allSettled(Array.from(document.querySelectorAll('.dream'), prepareDream));
    prepareReckoning();
}
