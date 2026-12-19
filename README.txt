EXPLODED ALGEBRA - WEBSITE FILES

Open index.html first. The launcher works directly from disk (file://) or when
hosted by a web server such as GitHub Pages.

FREE PLAY AND PLAYBACK

Use Exploded Algebra opens Free Play. Build a starting expression and transform
it with the property tools or the Manual Rewrite pencil. Select the part to
rewrite and build its replacement. The player checks algebraic equivalence
exactly, including expressions with variables and fractions. Expressions with
variables in denominators are compared wherever both sides are defined. A
denominator that is identically zero is rejected.

Playback keeps the original expression at the far left and the goal at the
far right. Used rewrite cards sit between the original and the working
expression. Remaining cards sit between the working expression and the goal.
At completion, the final expression and the goal are side by side. Pan left
or right to explore the row. A quick swipe coasts to a stop. Touch or click
the workspace to interrupt it. Playback opens with the working expression in
the upper-left corner. Choosing any preset under Zoom returns it there at
the selected scale.

Each rewrite card shows the exploded expression before the rewrite, a down
arrow, and the exploded result. The card immediately right of the working
expression shows the next rewrite. The icon at the tail of its arrow shows
the Manual Rewrite pencil. Select a matching part and press the pencil
to apply the next recorded rewrite.

A recorded rewrite for 2*3 requires that ordered expression structure.
The equivalent forms 3*2 and 1+5 require their own pairs. The expression engine's existing flattening of a sum within a sum
or a product within a product is retained. No commutation, numerical evaluation,
or identity removal is done by the matching process. Each card is a separate
step in the recorded sequence, including repeated rewrites. Any selection
with the structure of the highlighted card can be used.

Completion requires using each recorded manual rewrite and matching the goal's
expression tree. A confetti
celebration occurs once the final transformation settles; reduced-motion
preferences use a quiet version. Undo restores the expression and the timeline
at that step. Reset restores the original start
and rewrite sequence. Pan and zoom are independent of mathematical Undo.

SHARING AND OPENING EXERCISES

Share / Download Moves opens one dialog with Copy Link, Download Moves (.txt),
and a checkbox to have the learner build the starting expression. Finish the
initial entry and any active transformation before sharing from Free Play.
The current completed expression becomes the goal. Only the surviving completed
manual rewrites are retained; abandoned entries and undone transformations
are omitted. Sharing an exercise already in Playback preserves its authored
start, rewrite sequence, and goal.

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
manual rewrites, and final expression. Completed legacy JSON histories are
reduced in the same way. Old checkpoint-only files cannot establish their
manual rewrite sequence and must be re-recorded.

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
Manual rewrite pairs can contain numbers and variables. The serialized format
preserves pair direction, order and duplicates.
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

Both left and right distribution use the same staged animation. Factor and
term colors fade in first as the multiplication bars fit to the outside factors.
If more vertical space is needed, the terms spread
into their future product rows. Each highlight is a rectangle fitted around its
group's visible parts. The outside factors share a highlight that includes their
multiplication signs and bars, including the separator next to the sum or term.
The factors separate smoothly into copies, which pause and then slide into alignment with
the addition bars. The aligned result holds briefly before its colors fade.
Factoring reverses the motion, including the merging of the copies into the
common factor group. The temporary drawing tree never enters the mathematical
expression or recording. Reset and Undo cancel pending frames and timers.
Reduced-motion mode performs the distribution without spatial movement.

WORKSPACE AND EXPRESSION ENTRY

Exploded expressions and rewrite cards pan and zoom together. Pinch on a
touchscreen or roll the mouse wheel over the workspace to zoom. The workspace
menu's Zoom presets set the scale and reset the pan. The palette starts at
the lower right. Drag either bottom corner handle horizontally to resize its
square cells, or drag the center handle to move the palette left or right.
The bottom row holds the distributive rules and the Manual Rewrite pencil.
The menu sits above Undo in the right column. Before selection, the
contextual actions remain visible but inactive.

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

Manual Rewrite keeps surrounding content visible, with only the
selected original gray. New entry overlays it in black with blue selection
shading. Each surviving entered symbol halves the original's opacity from 28%.
Undo restores fading. Empty or smaller replacements do not enlarge layout;
width and height grow independently when necessary. Use the pencil for
opposite sums, inverse products, and zero products.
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
