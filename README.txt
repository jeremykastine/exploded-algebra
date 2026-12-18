EXPLODED ALGEBRA - WEBSITE FILES

Open index.html first. The launcher works directly from disk (file://) or when
hosted by a web server such as GitHub Pages.

FREE PLAY AND PLAYBACK

Use Exploded Algebra opens Free Play. Build a starting expression and transform
it with the algebraic property tools or unrestricted numerical replacements.
The Numerical Manipulation button is marked with bold 123. Free Play accepts a
replacement only when its exact rational value matches the selected numerical
expression; it also accepts expansions, not just evaluations.

Playback opens on the current conventional expression and the editable
exploded expression just below it. Pan above the working expressions to see
the original in both notations, or below them to see the goal in both
notations. Arrows connect the three positions. Reset View returns to the
working expressions.

Recorded numerical substitutions appear every 100 milliseconds on cards
with random light colors and white text. Each card has a random center within
the visible workspace and can overlap other cards or extend past the screen
edges. It stacks the original expression, a down arrow, and the replacement.
Each card fades in for three seconds and then fades out for three seconds
while holding its position and initial font size. Earlier unused substitutions
are more likely to appear. Used substitutions can appear and be applied again.
Play can use matching substitutions in any order.
Select a part of the expression and press 123 to apply a saved replacement.
When several replacements match, the palette lets you choose one.
Introducing A - A from 0, A * inverse(A) from 1,
or a zero product from 0 also uses the saved replacement. Each of those steps
can use 123 or its matching property button. The optional starting-expression
setup can still use the builder. During transformations the recorded replacement
is applied directly.

Rewrites match ordered expression structure, not just numerical value: 2*3 is
not 3*2 or 1+5. The expression engine's existing flattening of a sum within a sum
or a product within a product is retained. No commutation, numerical evaluation,
or identity removal is done by the matching process. Repeated rewrites remain
separate steps, and a rewrite counts toward its earliest unused matching step. There
are no saved selection paths or occurrence identities in a minimal exercise.

Completion requires using each recorded numerical rewrite and matching the goal's
expression tree. A confetti
celebration occurs once the final transformation settles; reduced-motion
preferences use a quiet version. Undo restores the expression and which
rewrites count as used. Reset restores the original start
and rewrite sequence. Pan and zoom are independent of mathematical Undo.

SHARING AND OPENING EXERCISES

Share / Download Moves opens one dialog with Copy Link, Download Moves (.txt),
and a checkbox to have the learner build the starting expression. Finish the
initial entry and any active transformation before sharing from Free Play.
The current completed expression becomes the goal. Only the surviving completed
numerical rewrites are retained; abandoned entries and undone transformations
are omitted. Sharing an exercise already in Playback preserves its authored
start, numerical sequence, and goal.

Links carry ?moves=<exercise>&build=1 or build=0. The text file contains precisely
the moves parameter value, including its build preference. A separate build
parameter on a link overrides that preference. With build=0 the start appears
automatically. With build=1 students construct it without click prompts; the
conventional starting expression appears above the entry. Enter checks it
against the authored start before beginning transformations.

Choose Playback in the workspace menu to open a text exercise or an older JSON
recording. The file's build preference is shown and can be overridden. Every
loaded recording opens the new Playback mode, including earlier guided links.
Legacy version-1/version-2 action streams are reconstructed silently using the
same builder and transformation engine, then reduced to their start, ordered
numerical rewrites, and final expression. Completed legacy JSON histories are
reduced in the same way. Old checkpoint-only files cannot establish their
numerical rewrite sequence and must be re-recorded.

A player URL without an exercise opens Free Play; mode=free and legacy
mode=creative links also open Free Play. The former Problem Editor URL forwards
to Free Play. The editor=1 parameter is retired. Each tab has its own state.
Legacy hosted recordings can still use exploded-algebra.html?level=path.json.

MINIMAL EXERCISE FORMAT (VERSION 3)

moves-codec.js defines the versioned wire format. New exercise exports have:
3.<build-default-0-or-1>.<compressed-payload>.<eight-hex-digit-checksum>

The payload is compact JSON with exactly three fields:
  s: starting expression, in existing fully parenthesized expression text
  r: ordered array of [original expression, replacement expression] pairs
  g: final goal, in the same fully parenthesized expression text

The empty rewrite array is valid for exercises using algebraic properties only.
Arithmetic rewrites use exact rational validation. Recorded insertions of
opposites, inverse products, and zero products can include variables. The
serialized format preserves pair direction, order and duplicates.
Neither display notation nor button presses, selections, intermediate states,
animation settings or the learner's current progress enter this payload.

Version 3 compression is fixed: UTF-8 JSON is compressed with LZW, whose initial
dictionary is the 256 possible byte values. New phrases receive consecutive
codes starting at 256. Each code is an unsigned LEB128 integer. The resulting
bytes use unpadded Base64url. The checksum is the existing 32-bit FNV-1a of the
ASCII version, build preference, and encoded payload separated by periods. It
detects accidental corruption, not authenticity. Size limits apply both to the
encoded input and expanded content. The codec is synchronous and needs no CDN,
compression library or browser compression API, including from file://.

LEGACY MOVES FORMAT (READ COMPATIBILITY)

Versions 1 and 2 retain their original interpretation:
<version>.<build-default-0-or-1>.<action-stream>.<eight-hex-digit-checksum>

Button characters: 0123456789ABCDEFGHIJKLMNOPQRSTUV.
Digits enter digits. A/B/C enter x/y/z; D cycles XYZ; E/F enter sum/product;
G enters inverse; H enters negative one; I submits. J-U encode contextual
transformation buttons in the permanent ExplodedAlgebraMoves.commands order.
V extends a position code beyond the ordinary 32-position alphabet.
Position characters: WXYZabcdefghijklmnopqrstuvwxyz-_.
Positions 0-31 use one character. Positions 32-1023 use V and two base-32 digits.

Version 1 numbers values and inverse headers. Version 2 also numbers operation
separators in expression reading order. Existing button codes and both target
numberings must remain stable for migration. New exports always use version 3.

DISTRIBUTION ANIMATION

Both left and right distribution use the same staged animation. The existing
factor and term colors appear first. If the incoming factor is taller than a
term, the terms spread vertically into their future product rows. When there is
already enough space, that movement is skipped. Copies of the distributed
factor and its multiplication separators then appear together off to the side,
without sliding into view. In the final movement, those copies and the addition
bars slide into alignment. Colors persist briefly in the completed expression,
then disappear. Factoring uses the same motion in reverse. The copies and
addition bars slide apart, a single common factor replaces the copies, and
terms close up vertically when needed. Multiple common factors, nested terms,
and partial selections use the same process. The temporary drawing tree never enters the
mathematical expression or recording. Reset and Undo cancel pending frames and
timers. Reduced-motion mode performs the distribution without spatial movement.

WORKSPACE AND EXPRESSION ENTRY

Both notation styles pan and zoom together, and conventional expressions do
not wrap. The palette starts at the lower right and can be resized from either
top corner. Its permanent top row contains Zoom In, Zoom Out, Reset View, Undo,
and the menu for run and file actions. The remaining
rows contain contextual actions or the Expression Builder. Before selection,
actions remain visible but inactive.

Tap a value, inverse header or separator to select; tap other parts to extend
the selection. Tap inside the selection or outside the expression to clear it.
Undo reverses selection taps and completed transformations, then reopens the
initial builder with its surviving entry and cursor intact. Ctrl/Cmd+Z also
works when focus is outside a text field.

Addition and multiplication are always entered explicitly. Their first press
places the pending operation at its lowest available level; repeated presses
before the next value cycle through higher levels. Values, variables, negative
one and inverses never insert an operation implicitly. Regrouping flattens a
sum into a surrounding sum, or a product into a surrounding product, while
preserving grouping across unlike operations.

Manual numerical replacement keeps surrounding content visible, with only the
selected original gray. New entry overlays it in black with blue selection
shading. Each surviving entered symbol halves the original's opacity from 28%.
Undo restores fading. Empty or smaller replacements do not enlarge layout;
width and height grow independently when necessary. Introducing A*inverse(A)
in place of 1, A+(-A) in place of 0, or a zero product uses the same entry system.
Temporary drawing trees never enter the mathematical recording.

There is no exponent node or exponent input in the exploded representation.
See EXPONENT_IMPLEMENTATION_ARCHIVE.md for the archived design.

VALIDATION

The tests directory contains Node validation scripts for the codec, builder,
renderer, selection, Undo, expression notation and numerical restrictions.
validate-playback-browser.js requires Playwright and a Chromium installation;
set CHROMIUM_PATH to use a system executable. It checks Free Play authoring,
new and legacy imports, numerical ordering and repetitions, alternative algebra
routes, goal matching, Undo, starting builds, sharing, both animation directions,
large factors, partial selections, cancellation, reduced motion and mobile size.
