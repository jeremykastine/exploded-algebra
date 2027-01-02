EXPLODED ALGEBRA - WEBSITE FILES

Open index.html first. The launcher and uploaded JSON recordings work directly
from disk (file://) or when hosted, for example on GitHub Pages.

The index has three launch choices: Free Play, Open Your Own JSON File, and the full
simplification of 2(x+3)+4(5x+1). The simplification opens
exercises/intro-expand-and-combine.json in Guided Mode B, the same recording used
on What-is-exploded-algebra.html. All three activities open in place.
Below the launcher are ten algebra examples from the TSM notes and ten arithmetic
examples, each with a guided tour, a conventional solution, and worked diagrams.
The examples and builder use only the variables x, y, and z.
The previous index, including its introductions, story, Matching Practice,
getting-started guide and FAQ filters, is preserved at index-archive.html.
Its relative links and inline activities remain usable.

FREE PLAY

Free Play is separate from the five JSON exercise modes. Build an origin,
transform it, and choose Download JSON from Menu above the expression. The current
completed expression becomes the destination. Finish the current entry or
transformation before downloading. The session continues after downloading.

The pencil permits constant rewrites by default. This includes expressions
containing variables that equal a constant, such as x + (-1*x), 0*x, and
x*(1/x). Allow All Equivalent Rewrites switches the Free Play pencil to general
algebraic equivalence; the same menu item switches it back. The property tools
remain available under either pencil policy. Rational functions are compared
where both expressions are defined; identically zero denominators are rejected.

The +0 and times-one controls insert or remove explicit identities in every
mode. Opposite and inverse-pair cancellations use Pencil rewrites. Guided modes follow
those same control meanings; they cannot redefine them to fit a recording.

The chronological mathematical recording preserves construction inputs,
individual selection clicks, selection clearing, tool choices, builder inputs,
commutation choices, and Undo, including actions subsequently undone. A separate
interaction log retains click, pointer-release and keyboard events plus rewrite
policy changes. Pan and zoom do not change the mathematical recording.

FIVE JSON EXERCISE MODES

Every playback mode supplies both the origin and destination from its JSON.
Free Play is separate and still includes the expression builder for authoring.
No playback mode replays the initial construction.

cheat-a-little-mode: Cheat-a-Little-Mode. Find any route using all equivalent
pencil rewrites. No matching.

figure-it-out-yourself-mode: Figure-It-Out-Yourself-Mode. Find your own route
using constant pencil rewrites and the property tools. No matching.

have-some-rewrites-mode: Have-Some-Rewrites-Mode. Supplied rewrite cards are
shown as a complete, right-aligned list of post cards beneath the toolbar,
initially in recording order. Select any equivalent part of the current
expression and choose a post card to replace it. The recorded pre expressions
are never shown or required to match. Used cards move to the bottom of the list
and remain reusable. Choose any route to the destination, including routes that
skip cards or use a card several times. Pencil uses the first compatible card
in the current list; click another compatible card to choose it explicitly.

guided-mode-a: Guided Mode A. Get acquainted with the tools by reproducing the
recorded tool choices and individual entry keys. Completed-replacement choices
from older recordings become current-builder key presses: for example, replacing
4 times 5 with 20 highlights 2, then 0, then the current expression. Each key
must be entered before the guided run advances. No matching.

guided-mode-b: Guided Mode B. Follow the recorded solution using supplied rewrite
post cards instead of manually entering each pencil replacement. It displays the
same complete reusable list as Have-Some-Rewrites-Mode and highlights the next
post card after its selection. Used cards move to the bottom. No matching.

Guided Mode A uses the all-equivalent Pencil permission available in
Cheat-a-Little-Mode. Guided Mode B uses the supplied rewrite cards available in
Have-Some-Rewrites-Mode. Both use the regular property buttons and XYZ cycle;
guidance adds highlights and restricts the sequence, without adding actions.
Old tour-mode-a and tour-mode-b links and JSON defaults remain readable aliases.

During selection, each guided run allows arbitrary taps, alternate orders, and
resets. The complete desired region stays highlighted. Once that occurrence
matches, the guided run advances and gives the next tool the recorded region.
Guided modes omit all actions removed by Undo, including discarded whole rewrites,
corrected builder entries, and canceled attempts. The original JSON history is
preserved. A learner can still use Undo to revisit a preceding guided step.
Unrecorded Escape presses
cannot leave a guided run waiting for a hidden builder.

Guided modes need a recorded solution; endpoint-only files can still use the three
independent modes. Completion
requires the destination's expression structure. Guided modes also require the full
recorded sequence. Guided Undo restores the preceding interaction and its
green prompt. Reset offers the mode chooser again, with the current mode
selected. JSON exercise modes never include a matching stage.

STANDALONE MATCHING PRACTICE

Matching.html is a separate activity on the archived index, with no JSON or playback mode.
It embeds the shared matching engine using ?practice=matching. Each set has six
random pairs, covering addition, multiplication, nested arithmetic, distribution,
commutation and identities. Values are unique within a set, so each diagram has
one partner. It currently uses only nonnegative whole numbers, addition and
multiplication. New problems replaces the board, including after completion.
The generation families live in matching-problems.js for further expansion.

The existing matching cards, selection, feedback, exit/shift animations, keyboard
access, pan and zoom are retained. Optional guided matching is retained as an
engine capability, independently of the five JSON playback modes. Guided Mode C
has been removed; the built-in recording that used it now defaults to Guided Mode B.

DOWNLOAD, OPENING, AND MODE SWITCHING

Download JSON saves the complete recording and leaves the workspace in place.
It does not open a tab or navigate the page.

Open Your Own JSON File on index.html is the file picker for loading a recording.
It opens the recording in the home-page workspace. The payload is transferred
through per-frame session storage, with the frame name as a fallback; no
mathematical data is embedded in the URL. Exercises.html redirects to index.html.
Reset opens a fresh Free Play builder or the current recording's mode chooser.
Restarting in the same or another mode uses the original recording and keeps
its authored rewrites and solution. Canceling keeps the current activity intact.
Direct exercise links preserve the selected mode through reloads.


Hosted recordings can use:
  exploded-algebra.html?file=exercises/example.json&mode=figure-it-out-yourself-mode
  exploded-algebra.html?file=exercises/example.json&mode=ask

mode accepts the five lowercase, hyphenated names above, or ask. The displayed
names use title capitalization. Omit mode to use the JSON's defaultMode, or ask
if absent. ask opens the five-mode chooser. An explicit URL mode overrides the
file default. The index.html uploader passes mode through, defaulting to
ask. A local file needs the file picker; file:// cannot fetch neighboring JSON.
The previous short mode names and the building-playback mode are retired.

JSON RECORDING FORMAT

exercise-session.js validates format "exploded-algebra-recording", formatVersion 1.
A recording has origin and destination in fully parenthesized expression text,
rewrites as [from, to] pairs, building and solution as chronological action arrays,
and optional title, createdAt, defaultMode, and interactions. Downloaded files
include all of these. Endpoint-only files may omit the action arrays and rewrites.

For an addition-and-multiplication introduction, set the optional top-level
JSON boolean "hideNegativeOneAndInverses": true. It hides the negative-one
and inverse entry keys, inverse rule buttons and inverse tool choices, and
blocks their keyboard shortcuts. It applies in every playback mode, survives
Reset, mode changes and JSON downloads, and defaults to false when omitted.
It does not change the expression renderer or remove existing mathematical
content from a recording. The origin story uses this setting in every simulation.

Action types are select (expression, path, firstPart, lastPart, and individual
click targets), clear, tool (tool), builder (action and optional value/flowVersion),
action (action and optional value/input), commuteChoice (relativeIndex), and undo.
Completed manual submissions also include numericalRewrite {from, to} and
resultExpression. Initial submissions have initialSubmit: true. Events carry
elapsed milliseconds in at. Building includes the entire chronological prefix
through the final initial submission; solution starts from that origin.
Construction remains in the JSON audit history; playback starts at the supplied
origin and uses only the solution sequence.

The full recording is retained independently of the current Undo cursor. The
old moves-codec.js is used internally for selectable object numbering; its
compressed-URL exporter is not part of the sharing or exercise-loading flow.

ORIGIN STORY

Origin-story.html tells The Keeper of the Long Reckoning, with an oral
calculation poem, mental-diagram previews, a working comparison of the original
procedure and its shortcut, and embedded guided Exploded Algebra simulations.
Its recordings are in exercises/story-*.json. The story uses only addition
and multiplication and follows one calculation all the way to 10x + 100.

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

Free Play, JSON exercises and embedded examples share one integrated workspace.
Direct exercise URLs load that same layout, with no opening pan or separate
origin/destination cards. Three double-width controls above the expression align
with the six tool columns: Menu on the left, Size in the middle, Undo on the
right. Menu contains Reset, rewrite policy and Download JSON.
Free Play starts directly in the expression builder. The home-page Free Play,
JSON import and full simplification controls open their activity in place.
The archived index also retains its inline Matching Practice control.

Commute colors each selected term or factor differently without inserting an
empty spacer or moving anything before the first choice. Press the pieces in
the order you want them to appear. Each choice slides into the next leading
position and loses its color; unchosen pieces slide down or right as needed
and keep their colors until chosen. The final remaining piece falls into place
automatically without another press. This applies to three or more pieces,
including partial selections within larger sums and products. Binary commute
keeps its automatic two-piece swap.

The current expression floats on a transparent background without an enclosing
box. Every supplied post card appears beneath the toolbar, with their right
edges aligned to the toolbar's right edge and a small gap between cards.
The list remains available when scrolling and grows the containing page so
every card can be reached. Each card keeps its own dimensions. Unavailable cards have dotted rounded
outlines; matching, actionable cards have solid rounded outlines. Stationary
cards remain transparent, with the guided choice shaded light green. During a
rewrite, the selection becomes a blank, the blank resizes, and the post card
passes above the tools on a separate foreground layer to fill it. Its flying
copy has an opaque white face and disappears on arrival. Pre cards never
appear, including during animation. Undo restores the expression and the list
order; reduced motion applies the replacement immediately.

Size offers 50%, 75%, 100%, 125%, 150%, 175% and 200%. This is the nominal size,
which remains selected even when a part needs to fit. An oversized expression,
toolbar or given card shrinks independently and uniformly to fit its available
width; other parts retain the chosen size. Vertical and horizontal scale always
change by the same factor. The workspace remains horizontally centered.
Rewrites switches between constants only and all equivalent rewrites in Free
Play; an exercise fixes its rewrite policy.

The toolbar used for an action stays at the same vertical screen position
throughout the action and every animation frame. The lower toolbar anchors
expression-entry and tool actions; the top toolbar anchors Undo, sizing and
menu actions. Layout updates and page-scroll compensation happen before paint.
Embedded height is updated synchronously with scrolling the reading page.
At scroll boundaries, a workspace offset or trailing scroll buffer supplies the
necessary room. Manual scrolling releases the hold. Offset space is included
in the embedded player's height, and ordinary page scrolling remains available.

Both the action tools and expression builder use a six-column, three-row grid.
The builder's middle three columns contain square 1–9 keys. Inverse and −1
share the left column; stacked X/Y/Z and 0 share column two; multiplication
and addition share the right column. These other keys are one cell wide and
one and a half cells tall. The −1 numeral matches the other digits.
The top controls are outside that grid. Before selection, property actions remain
visible but inactive. Given cards
remain below the pencil. Drags select a subexpression when selection is available;
otherwise they scroll the page. Download JSON only downloads the file.

The inverse operator has a blank deep-purple (#6D28D9) top band, rounded
top corners and an open bottom. At normal size, the top band is 20px tall,
the sides are 3px thick, and the child's full blue selection has a 2px
buffer to the inner top and sides and to the bottom ends of the frame.
These dimensions scale with the size control. The renderer and selection
drawing share the same selection padding so the frame fits the highlight. The shared renderer supplies the same shape for
expressions, builder keys, previews and examples. Inverse icons use actual
blank expression trees: one inverse for the entry and separate/combine icons,
and two nested inverses for the double-inverse icon. SVG viewports scale
these default workspace drawings uniformly to fit the buttons. The negative unit remains red.

Tap a value, the solid inverse header or a separator to select; tap other
parts to extend the selection. Tap inside the selection or outside the expression to clear it.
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
checks the five modes through the real app: authoring, JSON download/upload,
hosted links, ask, guided clicks and Undo, unordered given
rewrites, policy enforcement and completion. Other renderer, builder, selection,
animation and notation validations remain in tests/.

node tests/validate-matching-problems.js checks exact equivalence, unique partners,
variety and bounded generation. CHROMIUM_PATH=/path/to/chromium node
tests/validate-matching-practice-browser.js checks standalone rounds, feedback,
completion, new sets, keyboard controls, animations, responsive views and pan/zoom.

INLINE EXERCISES IN WRITING PAGES

Writing pages load embedded-exercises.css and embedded-exercises.js. Exercise
references outside navigation become independent inline players, loaded as the
reader reaches them (including inside opened FAQ answers). The player URL adds
embed=1. Direct links initialize the same layout without needing that flag.
ExplodedAlgebraEmbeds.mount also hosts Free Play, imports and the full simplification
on the home page, and matching on the archived index.

The embedded player shows the current expression directly above its toolbar,
without origin/destination cards or an opening pan. The expression stays centered
over the centered toolbar. Size chooses the nominal percentage; oversized
parts fit independently within the reading viewport width. Every
animation frame keeps a fixed 16-pixel gap between the expression's lower edge
and the toolbar.
The compact height follows the displayed expression, with a 12-pixel buffer below
the top control row (44 pixels tall at 100%);
it does not reserve empty space for expressions in future steps.

The shared embed wrapper has no instruction text below its workspace.
Clicking extends a selection; a drag beginning within a selectable expression
selects a rectangular region. A rectangle that cannot select a subexpression
scrolls the page on release. During expression entry, previews, animations and
guided steps that do not accept selection, drags scroll the page immediately.
Drags beginning elsewhere, including on tool buttons, menus and given cards,
also scroll the reading page. Taps still activate tools and given cards;
Size selects one nominal percentage, with independent fitting for oversized parts. Touch scrolling coasts
on release, and the mouse wheel scrolls the page without changing expression zoom.
Neither gesture pans the embedded workspace. Reset and mode changes stay in the player,
and downloading JSON never opens a playback tab. The read-aloud
introduction retains its static prose and descriptions alongside its inline player.

node tests/validate-compact-workspace.js checks centering, exact zoom, tight
transparent expression layout, toolbar resizing, selection rectangles and page integration.
node tests/validate-embedded-scrolling.js checks page-scroll gestures and touch
momentum. The compact workspace browser check also exercises real mouse and touch
drags over embedded tools, blank space, given cards and selection regions.

The three-row action toolbar places addition/multiplication/inverse controls in
the first two rows, with distribute/factor and the pencil in the bottom row.
The three-row builder keeps every digit, XYZ, inverse, negative one,
multiplication and addition. It has no Enter key. Click anywhere in the current
expression, including unchanged surrounding parts, to finish a complete entry;
the keyboard Enter key is also supported. Guided completion outlines the whole
current expression and shows "Click anywhere in the current expression to finish."
in its own space above the expression. Empty and incomplete entries remain open.
Menu, Size and Undo stay above the expression. Pencil, pre
and post share their right edge in a vertical stack. Integrated players
reserve room for the cards below the toolbar.

The What is Exploded Algebra page also shows a complete worked simplification of
2(x+3)+4(5x+1) to 22x+10. Its ten exploded diagrams include the starting expression
and all nine moves from the first guided run. Previous/Next, keyboard controls
and an optional Play button show the route without requiring exercise input.

node tests/validate-toolbar-anchors-browser.js checks every painted animation
frame against the initiating toolbar position, standalone scroll boundaries,
synchronous embedded heights, manual-scroll release, independent fitting,
card availability outlines and opaque flights above the tools.
