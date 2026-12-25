EXPLODED ALGEBRA - WEBSITE FILES

Open index.html first. The launcher and uploaded JSON recordings work directly
from disk (file://) or when hosted, for example on GitHub Pages.

FREE PLAY

Free Play is separate from the seven JSON exercise modes. Build an origin,
transform it, and choose Download JSON from the workspace menu. The current
completed expression becomes the destination. Finish the current entry or
transformation before downloading. The session continues after downloading.

The pencil permits constant rewrites by default. This includes expressions
containing variables that equal a constant, such as x + (-1*x), 0*x, and
x*(1/x). Allow All Equivalent Rewrites switches the Free Play pencil to general
algebraic equivalence; the same menu item switches it back. The property tools
remain available under either pencil policy. Rational functions are compared
where both expressions are defined; identically zero denominators are rejected.

The chronological mathematical recording preserves construction inputs,
individual selection clicks, selection clearing, tool choices, builder inputs,
commutation choices, and Undo, including actions subsequently undone. A separate
interaction log retains click, pointer-release and keyboard events plus rewrite
policy changes. Pan and zoom do not change the mathematical recording.

SEVEN JSON EXERCISE MODES

All seven modes load a JSON recording. Free Play is never one of these modes.

all: Unguided - All Rewrites. Uses only origin and destination; any equivalent
pencil replacement is allowed. No matching and no initial building stage.

constant: Unguided - Constant Rewrites. Uses only origin and destination;
constant pencil replacements and all property tools. No matching or building.

given: Unguided - Given Rewrites. Starts with independent matching. The supplied
pencil pairs are then available in any order, including repeated authored pairs.
Select the matching subexpression and click its card or the pencil. No building.

exact-build: Guided - Exact, Including Building. Yellow prompts require the
recorded building inputs, selection clicks, tool choices, and transformations.
No matching. Includes the complete history of the construction, including Undo.

exact: Guided - Exact, Without Building. Origin is supplied automatically, then
yellow prompts require the original solution interactions. No matching.

shortcuts: Guided - Rewrite Shortcuts. Follows the recorded solution, replacing
each completed manual pencil entry with a supplied rewrite card. No building
or matching. Other property operations and selections remain guided.

shortcuts-match: Guided - Rewrite Shortcuts and Matching. Adds matching with
yellow prompts for each first card and its partner. Those prompts are generated
from the recorded pairs. Then follows the shortcut solution. No building.

A matching stage with no pairs is skipped. Guided construction is unavailable
when the recording has no complete initial construction. Recordings containing
only endpoints can still open in all, constant, or given mode. The goal is an
expression structure, not just an equivalent value. Unguided completion needs
the destination; guided completion also needs the full recorded sequence.

Guided Undo returns to the preceding recorded interaction and restores its
yellow prompt. A recorded Undo is itself highlighted and reproduced. Reset
restarts the chosen mode, including its matching or construction stage.

OPENING AND LINKING

Open JSON Exercise loads a recording from disk. Download JSON replaces the old
Open as an Exercise action. Sharing no longer embeds mathematical data in URLs.
Old compressed moves links and old JSON level formats are retired.

A hosted recording can use:
  exploded-algebra.html?file=exercises/example.json&mode=constant
  exploded-algebra.html?file=exercises/example.json&mode=ask

mode accepts all, constant, given, exact-build, exact, shortcuts,
shortcuts-match, or ask. Omit mode to use the JSON's defaultMode, or ask if that
is absent. ask opens one mode chooser; building and matching are fixed by the
selected mode rather than independent options. An explicit URL mode overrides
the file default, including for files chosen through Open JSON Exercise.
The Exercises.html uploader also passes mode through, defaulting to ask.
A local file needs the file picker; file:// cannot fetch neighboring JSON.

JSON RECORDING FORMAT

exercise-session.js validates format "exploded-algebra-recording", formatVersion 1.
A recording has origin and destination in fully parenthesized expression text,
rewrites as [from, to] pairs, building and solution as chronological action arrays,
and optional title, createdAt, defaultMode, and interactions. Downloaded files
include all of these. Endpoint-only files may omit the action arrays and rewrites.

Action types are select (expression, path, firstPart, lastPart, and individual
click targets), clear, tool (tool), builder (action and optional value/flowVersion),
action (action and optional value/input), commuteChoice (relativeIndex), and undo.
Completed manual submissions also include numericalRewrite {from, to} and
resultExpression. Initial submissions have initialSubmit: true. Events carry
elapsed milliseconds in at. Building includes the entire chronological prefix
through the final initial submission; solution starts from that origin.

The full recording is retained independently of the current Undo cursor. The
old moves-codec.js is used internally for selectable object numbering; its
compressed-URL exporter is not part of the sharing or exercise-loading flow.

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

node tests/validate-exercise-session.js checks JSON validation, mode availability,
shortcut compilation, and exact symbolic constant detection.
CHROMIUM_PATH=/path/to/chromium node tests/validate-exercise-modes-browser.js
checks the seven modes through the real app: authoring, JSON download/upload,
hosted links, ask, guided clicks and Undo, matching prompts, unordered given
rewrites, policy enforcement and completion. Other renderer, builder, selection,
animation and notation validations remain in tests/.
