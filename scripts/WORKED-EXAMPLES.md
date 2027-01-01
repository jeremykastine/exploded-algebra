# Worked examples

The index links to twenty static lesson pages in `examples/`. Each page embeds
one ordinary Tour B recording and includes a conventional solution, a specific
explanation of the diagram, and an optional viewer of every completed move.
MathML, the existing renderer, and the existing player are used without external
page dependencies.

`worked-example-content.js` is the authoring source. Its ten algebra selections
come from Jeremy Kastine's TSM Topic B5, B6, B7, B8, B9, B10, and B11 lecture
PDFs. Each selection retains its original variables and identifies its exact
slide and position on the public lesson page. The arithmetic examples were
created for this collection. The negative-power selection retains its original
nonzero-domain restriction in the problem and solution.

Regenerate pages, recordings, diagram data, and the two index collections with:

```sh
node scripts/build-worked-examples.js
```

The authoring engine expands powers into repeated factors and runs each selected
region and transformation through the player's production expression functions.
It checks rational-function equivalence after every move. The generator also
checks every conventional solution line against the starting expression.

Run independent saved-recording checks with:

```sh
node tests/validate-worked-examples.js
```

With `jsdom` available, run the complete player against all twenty recordings:

```sh
node tests/validate-recorded-controls-dom.js
TEST_PLAYER_ANIMATIONS=1 node tests/validate-recorded-controls-dom.js
```

These tests click the real DOM controls, check the recorded commute choices and
the exact expression after each operation, and export the result through the
player's own recorder. Arithmetic 6 runs first as a regression for the guided
cancellation stall. Canvas measurements are emulated; the browser test below
remains the check for visual layout and native pointer behavior.

The browser regression test follows the highlighted tools through all twenty
tours, compares every completed move with its diagram sequence, checks all
diagram controls, and checks page width and touch controls at a 390-pixel phone
viewport. Run it in an environment with Playwright and Chromium installed:

```sh
CHROMIUM_PATH=/path/to/chromium node tests/validate-worked-examples-browser.js
```

The generator preserves the index's current update marker. Apply the repository's
shared timestamp update across all HTML files before committing any change.
