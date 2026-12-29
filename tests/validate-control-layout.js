const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const indexHtml = fs.readFileSync(path.resolve(__dirname, "..", "index.html"), "utf8");
const exercisesHtml = fs.readFileSync(path.resolve(__dirname, "..", "Exercises.html"), "utf8");
const playerHtml = fs.readFileSync(path.resolve(__dirname, "..", "exploded-algebra.html"), "utf8");
const playerJs = fs.readFileSync(path.resolve(__dirname, "..", "exploded-algebra-tool.js"), "utf8");
const introductionHtml = fs.readFileSync(path.resolve(__dirname, "..", "Introduction.html"), "utf8");
const htmlFileNames = fs.readdirSync(path.resolve(__dirname, ".."))
    .filter(fileName => fileName.toLowerCase().endsWith(".html"));
const lastUpdatedCss = fs.readFileSync(path.resolve(__dirname, "..", "last-updated.css"), "utf8");

const lastUpdatedValues = htmlFileNames.map(fileName => {
    const html = fs.readFileSync(path.resolve(__dirname, "..", fileName), "utf8");
    const match = html.match(/<p class="page-last-updated">Last updated: <time datetime="([^"]+)">([^<]+ (?:EDT|EST))<\/time><\/p>/);
    assert(match, `${fileName} must show its tiny top-right Last updated timestamp in Eastern time`);
    assert(html.includes('href="last-updated.css?v='), `${fileName} must load the shared Last updated styling`);
    return `${match[1]}|${match[2]}`;
});
assert(new Set(lastUpdatedValues).size === 1, "Every HTML page must carry the same current Last updated timestamp");
assert(/\.page-last-updated \{[\s\S]*?position: fixed;[\s\S]*?top: max\(3px,[\s\S]*?right: max\(5px,[\s\S]*?font-size: 9px;[\s\S]*?pointer-events: none;/.test(lastUpdatedCss), "The shared Last updated marker must remain tiny, fixed in the top-right, and noninteractive");
const indexChoices = Array.from(indexHtml.matchAll(/<a class="choice" href="([^"]+)">([\s\S]*?)<\/a>/g), match => ({ href: match[1], label: match[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim() }));
assert.deepEqual(indexChoices, [
    { href: "What-is-exploded-algebra.html", label: "What Is Exploded Algebra?" },
    { href: "exploded-algebra.html", label: "Use Exploded Algebra" },
    { href: "Matching.html", label: "Matching Practice" },
    { href: "Introduction.html", label: "Learn About Exploded Algebra" },
    { href: "Origin-story.html", label: "Read the Origin Story and Try the Dreams" }
], "The landing page includes standalone matching practice and the origin story");
assert(indexHtml.includes("Welcome to Exploded Algebra") && indexHtml.includes("Introduction.html"), "The landing page must welcome users and provide the introduction");
assert(indexHtml.includes('id="customLevelFileInput"') && indexHtml.includes('id="openJsonFileButton"'),
    "The index page opens local JSON recordings");
assert(!exercisesHtml.includes('type="file"') && exercisesHtml.includes('window.location.replace("index.html" + window.location.search)'),
    "The former exercise uploader sends users to the index page");
assert(!playerHtml.includes('type="file"') && !playerHtml.includes('data-workspace-action="openExercise"') && !playerJs.includes('openExerciseDialog'),
    "The workspace menu has no JSON file picker or upload dialog");
assert(!exercisesHtml.includes("high, medium, or low assistance"), "The removed assistance levels must not be listed");
assert(!playerHtml.includes("data-assistance-level") && !playerHtml.includes(">High</button>") && !playerHtml.includes(">Medium</button>") && !playerHtml.includes(">Low</button>"), "The old three-level assistance prompt must be removed");
assert(playerJs.includes("const ASSISTANCE_MODES") && !playerJs.includes("ASSISTANCE_LEVELS"), "The player must use the two-mode assistance model");
assert(!playerJs.includes("ASSISTANCE_MODES.unguided"), "The player must offer only Free Play and Guided Replay");
assert(!playerJs.includes("finalOnlyMode") && !playerJs.includes("ASSISTANCE_MODES.low"), "The removed low/final-only behavior must not remain");
assert(playerHtml.includes('grid-template-columns: repeat(6, minmax(0, 1fr));'));
assert(playerHtml.includes('grid-template-rows: repeat(4, minmax(0, 1fr));'));
const workspaceMenu = playerHtml.match(/id="workspaceUtilityMenuItems"[^>]*>([\s\S]*?)<svg class="controls-grid-overlay workspace-toolbar-grid-overlay"/)[1];
for (const label of ["Zoom", "Reset", "Download JSON"]) {
    assert(workspaceMenu.includes(">" + label + "</button>"), "Workspace menu must provide " + label);
}
assert(!playerHtml.includes('data-workspace-action="newExpression"') &&
    !playerHtml.includes('data-workspace-action="changePlaybackMode"'), "Reset replaces the separate restart and mode-switching options");
assert.deepEqual(Array.from(workspaceMenu.matchAll(/data-workspace-action="zoomPreset" data-zoom="([^"]+)" role="menuitem">(\d+)%/g),
    match => [Number(match[1]), Number(match[2])]), [[0.5, 50], [0.75, 75], [1, 100], [1.5, 150], [2, 200]]);
assert(!/data-workspace-action="(?:zoomIn|zoomOut|resetZoom)"/.test(playerHtml));
assert(!playerHtml.includes('id="restartProblemDialog"') && !playerHtml.includes('id="settingsPanel"'));
assert(!playerHtml.includes('id="exerciseCompletionPanel"') && !playerHtml.includes('id="modeChoiceBackdrop"'));
assert(playerJs.includes('startLoadedLevel(config.guided ? ASSISTANCE_MODES.guided : ASSISTANCE_MODES.playback);'));
assert(
    !playerHtml.includes('id="preSelectionControlsPanel"') && playerHtml.includes('id="bottomControlsPanel"') &&
        playerHtml.includes('class="palette-content"') &&
        !playerHtml.includes('id="bottomPanelResizeHandle"'),
    "The app must provide one integrated floating palette without the old pre-selection panel or bottom divider"
);
assert(
    /The expression workspace fills the screen[\s\S]*?\.app-container,[\s\S]*?grid-template-columns: minmax\(0, 1fr\) !important;[\s\S]*?grid-template-rows: minmax\(0, 1fr\) !important;/.test(playerHtml),
    "The pannable notation group and foreground palette must leave the workspace at full-screen size"
);
assert(/\.main-action-panel \{[\s\S]*?overflow: visible;/.test(playerHtml), "The top Commute button must not be clipped by the action-panel boundary");
assert(
    /The expression workspace fills the screen[\s\S]*?\.bottom-controls-panel \{[\s\S]*?position: fixed;[\s\S]*?inset: auto auto 0 max\(0\.65rem, env\(safe-area-inset-left\)\);[\s\S]*?pointer-events: auto;/.test(playerHtml),
    "The controls palette must remain fixed and interactive; JavaScript sets its responsive position"
);
assert(
    /\.palette-content > \.quadrant-tools,[\s\S]*?\.palette-content > \.main-action-panel,[\s\S]*?align-self: stretch;[\s\S]*?width: 100%;[\s\S]*?height: 100%;/.test(playerHtml),
    "All control modes must fill the floating palette's shared footprint"
);
assert(
    playerHtml.indexOf('id="bottomControlsPanel"') < playerHtml.indexOf('id="mainActionPanel"') &&
        playerHtml.indexOf('id="mainActionPanel"') < playerHtml.indexOf('id="builderKeypadPanel"') &&
        playerHtml.indexOf('id="builderKeypadPanel"') < playerHtml.indexOf('class="quadrant-tools"') &&
        playerHtml.indexOf('class="quadrant-tools"') < playerHtml.indexOf('id="workspaceToolbar"') &&
        playerHtml.indexOf('id="workspaceToolbar"') < playerHtml.indexOf('data-palette-handle="resize-left"') &&
        playerHtml.indexOf('data-palette-handle="resize-left"') < playerHtml.indexOf('id="mainArea"'),
    "The permanent workspace row and action modes must be inside the integrated palette"
);
assert(
    /\.palette-content \{[^}]*aspect-ratio: var\(--palette-columns\) \/ var\(--palette-rows\);[^}]*grid-template-columns: repeat\(var\(--palette-columns\), minmax\(0, 1fr\)\);[^}]*grid-template-rows: repeat\(var\(--palette-rows\), minmax\(0, 1fr\)\);/.test(playerHtml) &&
        /\.palette-content > \.quadrant-tools,[\s\S]*?\.palette-content > \.main-action-panel,[\s\S]*?\.palette-content > \.builder-keypad-panel \{[\s\S]*?grid-template-columns: subgrid;[\s\S]*?grid-template-rows: subgrid;/.test(playerHtml),
    "The action and Builder grids must inherit square cells from the palette"
);
assert.deepEqual(Array.from(playerHtml.matchAll(/<button[^>]*data-palette-handle="([^"]+)"/g), match => match[1]),
    ["resize-left", "resize-right"]);
assert(!playerHtml.includes('palette-move-handle'), "The toolbar has no handle above it");
assert(
    !playerHtml.includes('id="workspaceCurrentNotation"') && !playerHtml.includes(".workspace-conventional-expression"),
    "The workspace must omit the conventional notation boxes"
);
assert(!playerHtml.includes('id="topPanelResizeHandle"'), "The removed conventional box must not retain a resize handle");
assert(/\.left-panel,[\s\S]*?\.top-panel-resize-handle \{ display: none !important; \}/.test(playerHtml), "The former conventional history box must remain absent");
assert(playerJs.includes('const FLOATING_PALETTE_STORAGE_KEY = "explodedAlgebraFixedPaletteV3"'), "The palette must keep its saved width and position");

assert(!introductionHtml.includes("intro-levels/") && introductionHtml.includes('creativeLink.href = "exploded-algebra.html"'),
    "The introduction must link to the default player");
assert(introductionHtml.includes('const inverse = argument => ({ type: "inv"'), "The expanded Introduction must render inverse expressions");
assert(introductionHtml.includes('const negativeSection = addSection("Negatives and the negative unit"') && introductionHtml.includes('const exponentSection = addSection("Exponents as repeated multiplication"') && introductionHtml.includes('const inverseSection = addSection("Division and the inverse operator"'), "The three former outlines must be full narrative sections");
assert(playerHtml.includes('id="workspaceUtilityMenuToggle"') && !playerHtml.includes('id="settingsButton"'), "The workspace menu must omit settings");
assert(!playerHtml.includes('data-workspace-setting='), "All settings controls must be removed");
assert(!playerHtml.includes('data-workspace-setting="steps-text-size"'), "The removed conventional history panel must not retain a text-size setting");
assert(!playerHtml.includes('data-workspace-setting="child-alignment"'));
assert(!playerJs.includes('CHILD_ALIGNMENT_STORAGE_KEY'));
assert(!/data-workspace-setting="bar-(shape|shading)"/.test(playerHtml), "Bar appearance must use the renderer defaults");
assert(!/left-handed|handedness-toggle|handedness-choice/i.test(playerHtml) && !playerJs.includes("setLeftHandedLayout"), "The obsolete left-handed layout must be fully removed");
assert(!playerJs.includes("function openSettingsPanel()"), "The removed Settings screen must not have an opener");
assert(playerHtml.includes('.bottom-controls-panel .workspace-toolbar [data-workspace-action="undoExpression"] { grid-column: 1; grid-row: 1 / 3 !important; }'));
assert(/\.palette-content > \.quadrant-tools \{\s*grid-column: 7 \/ -1 !important;/.test(playerHtml), "The menu and Undo occupy the right column");
assert(/\.workspace-utility-menu \{[^}]*grid-row: 3;/.test(playerHtml));
assert(
    /if \(builderActive\) \{\s*renderLevelInfo\(currentLevelIndex\);/.test(playerJs),
    "Every Expression Builder refresh must update the live conventional workspace line"
);
assert(!playerHtml.includes("cancel-selection-button") && !playerJs.includes("data-cancel-selection"), "The action grid must not include a Cancel Selection button");
assert(playerHtml.includes('.main-action-panel .intent-category-actions > [data-contextual-commute="commuteTerms"] { grid-column: 1; grid-row: 1 / span 2; }'));
assert(playerHtml.includes('.main-action-panel .intent-category-actions > [data-contextual-commute="commuteFactors"] { grid-column: 3 / span 2; grid-row: 1; }'));
assert(playerHtml.includes('.main-action-panel .intent-category-actions > [data-contextual-manual-rewrite] { grid-column: 5 / span 2; grid-row: 3; }'));
const expectedContextualButtonPositions = [
    ["additive-identity", "2", "1 / span 2"],
    ["multiplicative-identity", "3 / span 2", "2"],
    ["distribute-left", "1 / span 2", "3"],
    ["distribute-right", "3 / span 2", "3"],
    ["inverse", "5", "1 / span 2"],
    ["double-inverse", "6", "1 / span 2"]
];
for (const [pair, column, row] of expectedContextualButtonPositions) {
    assert(playerHtml.includes(`.main-action-panel [data-contextual-rule-pair="${pair}"] { grid-column: ${column}; grid-row: ${row}; }`),
        `Contextual control ${pair} must occupy column ${column}, row ${row}`);
}
assert(/\.quadrant-tools \.workspace-toolbar,[\s\S]*?grid-template-columns: repeat\(6, minmax\(0, 1fr\)\);[\s\S]*?grid-template-rows: repeat\(4, minmax\(0, 1fr\)\);[\s\S]*?width: 100%;[\s\S]*?height: 100%;/.test(playerHtml));
assert(/\.bottom-controls-panel \{\s*--palette-columns: 7;\s*--palette-rows: 3;/.test(playerHtml));
assert(/body\.expression-builder-active \.bottom-controls-panel \{\s*--palette-rows: 4;/.test(playerHtml));

assert(playerJs.includes("function isPointInsideCurrentSelection(x, y)"), "Selection presses must use the highlighted selection bounds");
assert(playerJs.includes("function isPointInsideExpression(x, y)"), "Selection presses must distinguish the expression from surrounding workspace");
assert(/function handleWorkspaceTap\(event, start\) \{[\s\S]*?isPointInsideCurrentSelection\(x, y\) \|\| !isPointInsideExpression\(x, y\)[\s\S]*?cancelCurrentWorkspaceSelection\(\)/.test(playerJs), "Pressing inside the current selection or outside the expression must clear it");
assert(playerJs.includes("function findWorkspaceRectangleTarget(from, to)") &&
    playerJs.includes("selectWorkspaceTarget(target, true)"),
    "Embedded expression selection supports drag rectangles as well as taps");
assert(!playerJs.includes('action === "cancelSelection"'), "The old Cancel Selection action must be removed");
assert(!playerJs.includes('data-direct-inverse-number-slot'));
assert(playerJs.includes('function buildContextualCommuteButtonHtml(toolName)'));
assert(playerJs.includes('class="intent-category-button contextual-manual-rewrite-button" data-contextual-manual-rewrite'));
assert(playerJs.includes('const MANUAL_REWRITE_LABEL = "Manual Rewrite";'));
assert(playerJs.includes('class="manual-rewrite-icon"') && !playerJs.includes("workspace-rewrite-tool-icon"));
const actionPalette = playerJs.slice(playerJs.indexOf("function buildIntentCategoryMenuHtml"), playerJs.indexOf("function getIntentCategoryExplodedChoiceEntry"));
for (const removed of ["additive-inverse", "multiplicative-inverse", "zero-product"]) {
    assert(!actionPalette.includes(removed), `The action palette omits ${removed}`);
}
assert(playerJs.includes('buildContextualCommuteButtonHtml("commuteTerms")') && playerJs.includes('buildContextualCommuteButtonHtml("commuteFactors")'));
const paletteMarkup = vm.runInNewContext(playerJs.slice(playerJs.indexOf("const COMMUTE_RULE_ICON_PATH"),
    playerJs.indexOf("function getIntentCategoryExplodedChoiceEntry")) + "\nbuildIntentCategoryMenuHtml();", {
    escapeHtml: String, hidesNegativeOneAndInverses: () => false
});
function ruleIcon(attribute, name) {
    return paletteMarkup.match(new RegExp(`${attribute}="${name}"[^>]*>([\\s\\S]*?)</button>`))[1]
        .replace(/>\s+</g, "><").trim();
}
const iconCell = '<span class="direct-rule-icon rule-icon-cell" aria-hidden="true">';
assert.equal(ruleIcon("data-contextual-rule-pair", "additive-identity"), iconCell + '+</span>' + iconCell + '0</span>');
assert.equal(ruleIcon("data-contextual-rule-pair", "multiplicative-identity"), iconCell + '·</span>' + iconCell + '1</span>');
const doubleInverse = ruleIcon("data-contextual-rule-pair", "double-inverse");
assert.match(doubleInverse, /<svg class="double-inverse-icon" viewBox="0 0 24 48" preserveAspectRatio="none"/);
assert.deepEqual([...doubleInverse.matchAll(/<path[^>]* d="M([\d.]+) ([\d.]+) H([\d.]+)"\/>/g)]
    .map(match => match.slice(1).map(Number)), [[3.6, 24, 20.4], [8.4, 36, 15.6]]);
assert.deepEqual([...doubleInverse.matchAll(/<text[^>]* x="12" y="(\d+)" text-anchor="middle" dominant-baseline="central">1<\/text>/g)]
    .map(match => Number(match[1])), [16, 30]);
for (const [name, operation, destination, reverse] of [
    ["distribute-left", "·", "+", false],
    ["distribute-right", "+", "·", true]
]) {
    const path = "M17 12 H20 C24 12 24 5 30 5 H36 M20 12 C24 12 24 19 30 19 H36";
    const transform = reverse ? ' transform="translate(48 0) scale(-1 1)"' : "";
    const connector = `<svg class="branch-rule-connector" viewBox="0 0 48 24" aria-hidden="true" focusable="false"><path d="${path}"${transform}/></svg>`;
    assert.equal(ruleIcon("data-contextual-rule-pair", name), `${iconCell}${operation}</span>${iconCell}${destination}</span>${connector}`);
}
const inverseBranch = ruleIcon("data-contextual-rule-pair", "inverse");
assert.match(inverseBranch, /<text[^>]* x="12" y="10" text-anchor="middle" dominant-baseline="central">1<\/text>/);
assert.match(inverseBranch, /<path d="M8 18 H16"\/>/);
const commute = "M4 8 H20 M16 4 L20 8 L16 12 M20 16 H4 M8 12 L4 16 L8 20";
for (const [name, operation, angle] of [["commuteTerms", "+", 90], ["commuteFactors", "·", 0]]) {
    const actionIcon = `<svg class="rule-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${commute}" transform="rotate(${angle} 12 12)"/></svg>`;
    assert.equal(ruleIcon("data-contextual-commute", name), `${iconCell}${actionIcon}</span>${iconCell}${operation}</span>`);
}
assert(/\.rule-icon-cell \{[^}]*place-items: center;/.test(playerHtml));
assert(!playerJs.includes('const categoryIds = ["numericalRewrite", "commute"];'));
assert(playerJs.includes('function isDirectRuleButtonApplicable(button, toolName)'));
assert(playerJs.includes('identityData.kind === "sum"') && playerJs.includes('identityData.kind === "prod"'));
assert(!playerJs.includes('data-remaining-actions-menu') && !playerHtml.includes('remaining-actions-menu-button'));
assert(!playerHtml.includes('direct-rule-icon.crossed-out'));
assert(playerJs.includes('function resolveContextualRulePair(pairName)'));
assert(playerJs.includes('if (canFactorProductOfInverses())') && playerJs.includes('if (canDistributeInverseOverProduct())'));
assert(playerJs.includes('if (canEliminateDoubleInverse())') && playerJs.includes('return canInsertDoubleInverse()'));
assert(playerJs.includes('if (canZeroProduct())') && playerJs.includes('return canInsertZeroProduct()'));
assert(playerJs.includes('if (getCancelOppositesData())') && playerJs.includes('canReplaceZeroWithOppositeSum()'));
assert(playerJs.includes('if (canCancelProductWithInverse())') && playerJs.includes('canReplaceOneWithInverseProduct()'));
assert(playerJs.includes('button[data-contextual-rule-pair]') && playerJs.includes('activateTool(resolved.toolName)') &&
    playerJs.includes('recordToolForSolution(toolName, beforeExpression)'));
assert(playerJs.includes('function resolveContextualCommuteTool(toolName = "")'));
assert(playerJs.includes('selection.node.type === "sum"') && playerJs.includes('toolName: "commuteTerms"'));
assert(playerJs.includes('selection.node.type === "prod"') && playerJs.includes('toolName: "commuteFactors"'));
assert(!playerJs.includes("getNumericalRewriteProfile") &&
    !playerJs.includes("getNumericalRestrictionsTreeHtml"), "The player must omit the former permission matrix");
assert(playerJs.includes('function resolveContextualManualRewriteAction()') &&
    playerJs.includes('exerciseMode === "have-some-rewrites-mode"') && playerJs.includes("getMatchingPlaybackRewrite"),
    "Manual Rewrite must use the supplied rewrite policy");
assert(!playerJs.includes('installPressHoldDescriptions') && !playerJs.includes('getPressHoldDescriptionHtml') && !playerHtml.includes('data-hold-description='), "Long-hold information handlers and attributes must be removed");
assert(playerJs.includes('resolveContextualCommuteTool(button.dataset.contextualCommute)'));
assert(playerJs.includes('ruleName === "rewriteInvOneToOne"') && playerJs.includes('isInvNode(node) && isValueNode(node.args[0], "1") ? valueNode("1") : null'));
assert(playerJs.includes('class="post-selection-grid-overlay"') && playerJs.includes('d="M100 0 V200'));
assert(playerJs.includes('M200 0 V300') && playerJs.includes('M0 200 H600'));
assert(/\.main-action-panel \.post-selection-grid-overlay \{[\s\S]*?grid-column: 1 \/ -1;[\s\S]*?grid-row: 1 \/ -1;[\s\S]*?pointer-events: none;/.test(playerHtml));
assert(/body\.selection-active:not\(\.expression-builder-active\) \.bottom-controls-panel,[\s\S]*?gap: 0;/.test(playerHtml));
assert(!playerHtml.includes('button.intent-category-button::before'));
assert(playerHtml.includes('class="controls-grid-overlay workspace-toolbar-grid-overlay"'), "The permanent workspace row must draw the same continuous grid treatment as the action rows");
assert(playerHtml.includes('class="controls-grid-overlay builder-grid-overlay"'), "Expression Builder must draw the same continuous grid treatment as post-selection");
assert(playerHtml.includes('class="controls-grid-lines action-toolbar-divider" d="M0 200 H100"'));
assert(playerHtml.includes('class="controls-grid-lines builder-toolbar-divider" d="M0 150 H100"'));
assert(!/body\.authoring-session\s+\.quadrant-tools\s*\{[^}]*margin/.test(playerHtml), "The workspace controls share the lower palette");
assert(/\.bottom-controls-panel \.workspace-toolbar button,[\s\S]*?\.builder-keypad-panel button,[\s\S]*?\.main-action-panel button \{[\s\S]*?border: 0;[\s\S]*?border-radius: 0;[\s\S]*?background: transparent;/.test(playerHtml), "All bottom-panel buttons must share the post-selection square-cell appearance");
assert(/button\.contextual-rule-button,[\s\S]*?button\.contextual-commute-button \{[\s\S]*?border: 0;[\s\S]*?border-radius: 0;[\s\S]*?background: transparent;/.test(playerHtml));
assert(/\.main-action-panel \.intent-category-actions > button\.contextual-rule-button,\s*\.main-action-panel \.intent-category-actions > button\.contextual-commute-button \{[\s\S]*?display: grid;[\s\S]*?padding: 0;/.test(playerHtml));
assert(/src="exploded-algebra-tool\.js\?v=\d{8}-[a-z0-9-]+"/.test(playerHtml));
assert(!playerJs.includes('function cycleQuickSetting(setting)'));
assert(playerJs.includes('SETTINGS.operationStyle = "bare";') && playerJs.includes('SETTINGS.operationSize = "100";'), "The default appearance must be fixed");
assert(playerJs.includes('const STEPS_TEXT_SIZE_OPTIONS = ["large", "medium", "small"];'));
assert(playerJs.includes('function calculateContextualStepsFontSizes'));
assert(playerJs.includes('function fitStepsFontSizeToPanelWidth'));
assert(playerJs.includes('function recalculateResponsiveStepsLayout'));
assert(playerJs.includes('function setStepsTextSizePreference'));
assert(playerJs.includes('scheduleStepsFontSizeRecalculation();'));
assert(playerJs.includes('const STEPS_LINE_HEIGHT_RATIO = 1.2;'));
assert(playerJs.includes('window.matchMedia("(pointer: coarse)").matches'));
assert(playerJs.includes('new ResizeObserver'));
assert(playerJs.includes('new MutationObserver'));
assert(/\.problem-statement,[\s\S]*?\.step-column \{[\s\S]*?line-height: 1\.2;/.test(playerHtml));
assert(/\.solution-column,[\s\S]*?padding: 0 6px;/.test(playerHtml));
assert(/\.solution-step,[\s\S]*?padding: 0;[\s\S]*?line-height: inherit;/.test(playerHtml));
assert(playerJs.includes("function applyResponsiveMainButtonSize()"));
assert(playerJs.includes("function applyResponsivePaletteSize(panel, content)"));
assert(playerJs.includes("const effectiveSize = Math.max(10, content.clientWidth / columns);"));
assert(!playerJs.includes("mainButtonSize"));
assert(!playerHtml.includes("Button size"));
assert(playerJs.includes("function installFloatingPaletteInteractions()"));
assert(playerJs.includes("function adjustFloatingPalette("));
assert(playerJs.includes("function getFloatingPaletteViewportBounds()"));
assert(playerJs.includes("function rememberFloatingPalettePreference()"));
assert(playerJs.includes('const FLOATING_PALETTE_STORAGE_KEY = "explodedAlgebraFixedPaletteV3";'));
assert(!playerJs.includes('PRESELECTION_PALETTE_STORAGE_KEY'));
assert(playerJs.includes('Math.pow(effectiveSize / comfortableCellSize, 0.45)'), "Palette content must use gentle bounded scaling");
assert(!playerJs.includes("function installBottomPanelResizing()"));
assert(!playerJs.includes("const BOTTOM_PANEL_MAX_VIEWPORT_RATIO"));
assert(!playerJs.includes("LANDSCAPE_SIDEBAR_MIN_VIEWPORT_RATIO"));
assert(!playerJs.includes("LANDSCAPE_SIDEBAR_MAX_VIEWPORT_RATIO"));
assert(playerJs.includes('appContainer.style.setProperty("--steps-two-row-height"'));
assert(playerJs.includes('window.addEventListener("orientationchange", handlePanelOrientationChange)'));
assert(
    /The expression workspace fills the screen[\s\S]*?\.app-container,[\s\S]*?grid-template-columns: minmax\(0, 1fr\) !important;/.test(playerHtml),
    "Every orientation must retain a full-width workspace behind the fixed boxes"
);
assert(
    /\.bottom-controls-panel \{[^}]*grid-template-columns: repeat\(calc\(var\(--palette-columns\) \+ 2\), minmax\(0, 1fr\)\);/.test(playerHtml) &&
    /\.palette-content \{[^}]*grid-column: 2 \/ -2;/.test(playerHtml) &&
    /\.palette-handle \{[^}]*grid-row: 1;[^}]*cursor: ew-resize;/.test(playerHtml) &&
    /\.palette-resize-handle-left \{[^}]*grid-column: 1;/.test(playerHtml) &&
    /\.palette-resize-handle-right \{[^}]*grid-column: -2 \/ -1;/.test(playerHtml),
    "The two resize handles flank the toolbar in the same row"
);
assert(playerJs.includes("function showInactivePostSelectionPalette()") && playerJs.includes('button.disabled = !previewPencil;'), "Only the preview pencil is enabled before selecting an expression");
assert(playerJs.includes("function setWorkspaceUtilityMenuOpen(open)") && !playerHtml.includes('data-workspace-action="openSettings"'), "The hamburger menu must manage its expanded state without Settings");
assert(/document\.body\.classList\.toggle\("selection-active", selectionActive\);[\s\S]{0,500}?applyResponsiveMainButtonSize\(\);/.test(playerJs));

// Each fixed commute control must reject selections from the other operation.
const commuteStart = playerJs.indexOf('        function resolveContextualCommuteTool(');
const commuteEnd = playerJs.indexOf('\n        function ', commuteStart + 1);
const commuteContext = vm.createContext({ selection: { node: null }, canCommuteRotate: () => true });
vm.runInContext(playerJs.slice(commuteStart, commuteEnd), commuteContext);
for (const [type, matchingTool, otherTool] of [
    ["sum", "commuteTerms", "commuteFactors"],
    ["prod", "commuteFactors", "commuteTerms"]
]) {
    commuteContext.selection.node = { type };
    assert.equal(commuteContext.resolveContextualCommuteTool(matchingTool).toolName, matchingTool);
    assert.equal(commuteContext.resolveContextualCommuteTool(otherTool), null);
    assert.equal(commuteContext.resolveContextualCommuteTool().toolName, matchingTool);
}
commuteContext.selection.node = null;
assert.equal(commuteContext.resolveContextualCommuteTool("commuteTerms"), null);
commuteContext.selection.node = { type: "sum" };
commuteContext.canCommuteRotate = () => false;
assert.equal(commuteContext.resolveContextualCommuteTool("commuteTerms"), null);

const palette = { style: {} };
let paletteRows = 3;
const paletteContext = vm.createContext({
    bottomControlsPanel: palette,
    workspaceUtilityMenuToggle: null,
    applyResponsiveMainButtonSize() {},
    positionNextWorkspaceRewrite() {},
    document: { documentElement: {}, body: { style: { setProperty() {} } } },
    window: {
        visualViewport: { offsetLeft: 0, offsetTop: 20, width: 1000, height: 660 },
        getComputedStyle: element => element === palette ? {
            getPropertyValue: key => key === "--palette-columns" ? "7" : String(paletteRows)
        } : { fontSize: "16px" }
    },
    floatingPaletteSafeArea: { left: 0, top: 0, right: 0 },
    SETTINGS: { textFont: "20px Verdana" },
    parseFontSize: parseFloat,
    PALETTE_DIGIT_CELL_RATIO: 0.48
});
for (const name of ["getViewportWidth", "getViewportHeight", "isPortraitPhoneViewport", "getWorkspaceViewportOrigin", "getFloatingPaletteViewportBounds", "getFloatingPaletteLimits", "setFloatingPaletteRect", "adjustFloatingPalette"]) {
    const start = playerJs.indexOf(`        function ${name}(`);
    const end = playerJs.indexOf("\n        function ", start + 1);
    vm.runInContext(playerJs.slice(start, end), paletteContext);
}
const viewport = { left: 10, top: 10, right: 990, bottom: 680 };
assert(Math.abs(paletteContext.getFloatingPaletteLimits(viewport).defaultWidth - 375) < 1e-9,
    "A 20px workspace numeral needs a 20 / 0.48px cell across nine columns");
assert.equal(paletteContext.isPortraitPhoneViewport(600, 800), true);
assert.equal(paletteContext.isPortraitPhoneViewport(601, 800), false);
assert.equal(paletteContext.isPortraitPhoneViewport(800, 600), false);
paletteContext.window.visualViewport = { offsetLeft: 0, offsetTop: 0, width: 360, height: 800 };
const phone = paletteContext.getFloatingPaletteViewportBounds();
assert.equal(phone.left, 0);
assert.equal(phone.right, 360);
assert.equal(paletteContext.getFloatingPaletteLimits(phone).defaultWidth, 360,
    "Portrait phones use the full available screen width");
assert(paletteContext.getFloatingPaletteLimits(phone).minimumWidth < 360,
    "A phone's full-width default must still allow manual resizing");
paletteContext.window.visualViewport = { offsetLeft: 0, offsetTop: 20, width: 1000, height: 660 };
assert.equal(paletteContext.getFloatingPaletteViewportBounds().bottom, viewport.bottom, "The palette reaches the visual viewport edge");
const paletteRect = () => {
    const left = parseFloat(palette.style.left);
    const top = parseFloat(palette.style.top);
    const width = parseFloat(palette.style.width);
    return { left, right: left + width, top, width };
};
const assertSquarePalette = bounds => {
    assert(Math.abs((bounds.bottom - paletteRect().top) / paletteRows - paletteRect().width / 9) < 1e-8);
};
paletteContext.setFloatingPaletteRect({ width: 360 }, viewport, paletteContext.getFloatingPaletteLimits(viewport));
assert.deepEqual(paletteRect(), { left: 630, right: 990, top: 560, width: 360 });
assertSquarePalette(viewport);
paletteContext.setFloatingPaletteRect({ left: 630, top: 20, bottom: 250, width: 360 }, viewport, paletteContext.getFloatingPaletteLimits(viewport));
assert.equal(paletteRect().top, 560, "Old saved vertical offsets cannot detach the toolbar");
paletteContext.adjustFloatingPalette("resize-left", -72, paletteRect(), viewport);
assert.deepEqual(paletteRect(), { left: 558, right: 990, top: 536, width: 432 });
assertSquarePalette(viewport);
paletteContext.adjustFloatingPalette("resize-right", -72, paletteRect(), viewport);
assert.deepEqual(paletteRect(), { left: 558, right: 918, top: 560, width: 360 });
paletteContext.adjustFloatingPalette("resize-right", 45, paletteRect(), viewport);
assert.deepEqual(paletteRect(), { left: 558, right: 963, top: 545, width: 405 });
assertSquarePalette(viewport);
paletteContext.adjustFloatingPalette("resize-left", -1000, paletteRect(), viewport);
assert.equal(paletteRect().left, viewport.left);
assert.equal(paletteRect().right, 963);
assertSquarePalette(viewport);
paletteRows = 4;
const shortViewport = { ...viewport, bottom: 170 };
paletteContext.setFloatingPaletteRect({ width: 490 }, shortViewport, paletteContext.getFloatingPaletteLimits(shortViewport));
assert.equal(paletteRect().top, shortViewport.top + 12, "The Builder and its resize handles fit in a short viewport");
assertSquarePalette(shortViewport);

paletteRows = 3;
palette.dataset = {rewriteFooterHeight: '80'};
paletteContext.setFloatingPaletteRect({width:360}, viewport, paletteContext.getFloatingPaletteLimits(viewport));
assert.equal(paletteRect().top + 120 + 80, viewport.bottom,
    "The full-page toolbar reserves room below the pencil for the given card");
assertSquarePalette({...viewport,bottom:viewport.bottom-80});

console.log("Control layout checks passed.");

