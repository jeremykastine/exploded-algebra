/* Random, standalone matching rounds. Add further families here as practice grows. */
const ExplodedAlgebraMatchingProblems = (() => {
    const value = number => `(${number})`;
    const sum = (...args) => `(${args.join('+')})`;
    const product = (...args) => `(${args.join('*')})`;
    const families = { addition: [], multiplication: [], nested: [], distribution: [], commutation: [], identities: [] };
    const add = (family, answer, left, right) => families[family].push({ answer, pair: [left, right] });
    for (let a = 2; a <= 9; a++) {
        for (let b = 2; b <= 9; b++) {
            add('addition', a + b, sum(value(a), value(b)), value(a + b));
            add('multiplication', a * b, product(value(a), value(b)), value(a * b));
            if (a !== b) {
                add('commutation', a + b, sum(value(a), value(b)), sum(value(b), value(a)));
                add('commutation', a * b, product(value(a), value(b)), product(value(b), value(a)));
            }
        }
    }
    for (let a = 2; a <= 5; a++) for (let b = 1; b <= 5; b++) for (let c = 1; c <= 5; c++) {
        add('nested', a * b + c, sum(product(value(a), value(b)), value(c)), value(a * b + c));
        add('distribution', a * (b + c), product(value(a), sum(value(b), value(c))),
            sum(product(value(a), value(b)), product(value(a), value(c))));
    }
    for (let a = 2; a <= 18; a++) {
        add('identities', a, sum(value(a), value(0)), value(a));
        add('identities', a, product(value(a), value(1)), value(a));
    }
    function shuffle(items, random) {
        const result = items.slice();
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }
    function generatePairs({ pairCount = 6, random = Math.random } = {}) {
        if (!Number.isInteger(pairCount) || pairCount < 2 || pairCount > 12) throw new Error('Choose between 2 and 12 pairs.');
        const kinds = shuffle(Object.keys(families), random);
        const answers = new Set();
        const pairs = [];
        for (let i = 0; i < pairCount; i++) {
            const choices = families[kinds[i % kinds.length]].filter(candidate => !answers.has(candidate.answer));
            const chosen = choices[Math.floor(random() * choices.length)];
            answers.add(chosen.answer);
            // Either column can contain the more complicated diagram.
            pairs.push(random() < 0.5 ? chosen.pair.slice() : chosen.pair.slice().reverse());
        }
        return pairs;
    }
    return Object.freeze({ generatePairs });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ExplodedAlgebraMatchingProblems;
