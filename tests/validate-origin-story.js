const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const session = require('../exercise-session');
const math = require('../origin-story');
const root = path.resolve(__dirname, '..');
const files = ['turning', 'shared-group', 'quiet-numbers', 'branches', 'short-reckoning', 'whole-reckoning', 'another-worker'];
const recordings = files.map(slug => session.validate(JSON.parse(fs.readFileSync(path.join(root, `exercises/story-${slug}.json`), 'utf8'))));
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'conventional-notation.js'), 'utf8') + '\nthis.notation = ExplodedAlgebraNotation;', context);

for (let index = 0; index < recordings.length; index++) {
    const data = recordings[index];
    assert.equal(data.hideNegativeOneAndInverses, true, 'Every story simulation hides the later concepts');
    assert.equal(session.availability(data, data.defaultMode), '', 'Every default tour is available');
    context.notation.verify(data.origin, data.destination); // Exact symbolic equivalence, not just samples.
    const origin = math.parse(data.origin), destination = math.parse(data.destination);
    for (const count of [0n, 1n, 7n, 23n, 1000n, 1000000000n]) {
        const expected = 10n * count + (files[index] === 'another-worker' ? 30n : 100n);
        assert.equal(math.evaluate(origin, count), expected);
        assert.equal(math.evaluate(destination, count), expected);
    }
    for (const [before, after] of data.rewrites) context.notation.verify(before, after);
    for (const mode of Object.keys(session.modes)) assert.equal(session.availability(data, mode), '');
}
for (let index = 1; index < 5; index++) assert.equal(recordings[index - 1].destination, recordings[index].origin, 'Dreams continue the same calculation');
const complete = recordings[5];
assert.equal(complete.origin, recordings[0].origin);
assert.equal(complete.destination, recordings[4].destination);
assert.deepEqual(complete.solution, recordings.slice(0, 5).flatMap(data => data.solution));
assert.equal(math.shellCalls(math.parse(complete.origin)), 10);
assert.equal(math.shellCalls(math.parse(complete.destination)), 2);
assert.throws(() => math.parse('((1)/(2))'));
assert.throws(() => math.parse('((-1)*(x))'));

const html = fs.readFileSync(path.join(root, 'Origin-story.html'), 'utf8');
assert.equal((html.match(/data-simulation-file=/g) || []).length, files.length);
for (const slug of files) assert(html.includes(`exercises/story-${slug}.json`));
assert(fs.readFileSync(path.join(root, 'index-archive.html'), 'utf8').includes('href="Origin-story.html"'));
console.log('Story recordings are exactly equivalent, continuous, addition/multiplication only, and reduce ten shell calls to two.');
