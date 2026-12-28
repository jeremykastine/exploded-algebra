Promise.resolve().then(() => {
        // Change this to true if you want the faded gray parenthesis/operator/value
        // characters to become visible again in the top expression SVG.
        const SHOW_FADED_EXPRESSION_SYMBOLS = false;
        const FADED_EXPRESSION_SYMBOL_COLOR = "#d0d0d0";

        // Disabled for now: step-card preview comparison.
        // Leave this code in place so the preview comparison can be restored later
        // by changing this value to false.
        const STEP_PREVIEW_COMPARISON_DISABLED_FOR_NOW = true;

        function getSelectionBufferWidth() {
            return (SETTINGS && SETTINGS.bufferSize) || (SETTINGS && SETTINGS.debugComponentBuffer) || SETTINGS.padding || 16;
        }

        function getSelectionMargin() {
            return getSelectionBufferWidth() / 2;
        }


        const TOOL_INFO = {
            replaceOneWithInverseProduct: `<span class="rule-name">Introduce Product of Inverses</span><span class="rule-notation">1 = A · inverse(A)</span>`,
            cancelProductWithInverse: `<span class="rule-name">Cancel Inverse Product</span><span class="rule-notation">A · inverse(A) = 1</span>`,
            eliminateDoubleInverse: `<span class="rule-name">Remove Double Inverse</span><span class="rule-notation">inverse(inverse(A)) = A</span>`,
            insertDoubleInverse: `<span class="rule-name">Introduce Double Inverse</span><span class="rule-notation">A = inverse(inverse(A))</span>`,
            distributeInverseOverProduct: `<span class="rule-name">Inverse of a Product</span><span class="rule-notation">inverse(A · B) = inverse(A) · inverse(B)</span>`,
            factorProductOfInverses: `<span class="rule-name">Product of Inverses</span><span class="rule-notation">inverse(A) · inverse(B) = inverse(A · B)</span>`,
            rewriteInvOneToOne: `<span class="rule-name">Inverse of One</span><span class="rule-notation">inverse(1) = 1</span>`,
            rewriteInvNegOneToNegOne: `<span class="rule-name">Inverse of Negative One</span><span class="rule-notation">inverse(-1) = -1</span>`,
            rewriteNegOneToInvNegOne: `<span class="rule-name">Inverse of Negative One</span><span class="rule-notation">-1 = inverse(-1)</span>`,
            cancelOpposites: `<span class="rule-name">Cancel Additive Inverses</span><span class="rule-notation">A + (-A) = 0</span>`,
            doubleNegative: `<span class="rule-name">Double Negative</span><span class="rule-notation">(-1) · (-1) = 1</span>`,
            zeroProduct: `<span class="rule-name">Zero Product</span><span class="rule-notation">0 · A = 0</span>`,
            insertZeroProduct: `<span class="rule-name">Introduce Zero Product</span><span class="rule-notation">0 = 0 · A</span>`,
            eliminateIdentities: `<span class="rule-name">Remove Identity</span><span class="rule-notation">A + 0 = A; A · 1 = A</span>`,
            evaluateSum: `<span class="rule-name">Evaluate Sum</span><span class="rule-notation">a + b = c</span>`,
            evaluateProduct: `<span class="rule-name">Evaluate Product</span><span class="rule-notation">a · b = c</span>`,
            evaluateSumContainingProducts: `<span class="rule-name">Evaluate Product-Sum</span><span class="rule-notation">ab + cd = e</span>`,
            evaluate: `<span class="rule-name">Evaluate</span>`,
            numericalEquivalence: `<span class="rule-name">Numerical equivalence</span>`,
            numericalRewrite: `<span class="rule-name">Manual Rewrite</span>`,
            arithmeticLevel0: `<span class="rule-name">Arithmetic level zero</span>`,
            arithmeticLevel1: `<span class="rule-name">Arithmetic level one</span>`,
            arithmeticLevel2: `<span class="rule-name">Arithmetic level two</span>`,
            arithmeticLevel3: `<span class="rule-name">Arithmetic level three</span>`,
            numEvaluatePositiveSum: `<span class="rule-name">Evaluate sum of positive numbers</span>`,
            numEvaluatePositiveProduct: `<span class="rule-name">Evaluate product of positive numbers</span>`,
            numWritePositiveNumberAsProduct: `<span class="rule-name">Write positive number as product</span>`,
            numWritePositiveNumberAsSum: `<span class="rule-name">Write positive number as sum</span>`,
            numEvaluateSignedSum: `<span class="rule-name">Evaluate sum in parentheses including negatives</span>`,
            numEvaluateSignedProduct: `<span class="rule-name">Evaluate product in parentheses including negatives</span>`,
            numExpressNumberAsDifference: `<span class="rule-name">Express number as difference</span>`,
            numSumPositive: `<span class="rule-name">Positive Sum ⇔ Number</span><span class="rule-notation"># + # ⇔ #</span>`,
            numProductPositive: `<span class="rule-name">Positive Product ⇔ Number</span><span class="rule-notation"># · # ⇔ #</span>`,
            numProductWithNegatives: `<span class="rule-name">Product with Negatives ⇔ Number</span><span class="rule-notation"># · ((-1) · #) ⇔ #</span>`,
            numSumWithNegativeProducts: `<span class="rule-name">Sum with Negative Products ⇔ Number</span><span class="rule-notation"># + ((-1) · #) ⇔ #</span>`,
            factorNumber: `<span class="rule-name">Factor Number</span><span class="rule-notation">n = a · b</span>`,
            writeNumberAsSum: `<span class="rule-name">Split Number as Sum</span><span class="rule-notation">n = a + b</span>`,
            distributeLeftToRight: `<span class="rule-name">Distribute Left to Right</span><span class="rule-notation">A(B + C) = AB + AC</span>`,
            distributeRightToLeft: `<span class="rule-name">Distribute Right to Left</span><span class="rule-notation">(A + B)C = AC + BC</span>`,
            factorLeft: `<span class="rule-name">Factor From Left</span><span class="rule-notation">AB + AC = A(B + C)</span>`,
            factorRight: `<span class="rule-name">Factor From Right</span><span class="rule-notation">BA + CA = (B + C)A</span>`,
            commute: `<span class="rule-name">Commute</span>`,
            commuteFirstToLast: `<span class="rule-name">Commute first to end</span>`,
            commuteLastToFirst: `<span class="rule-name">Commute last to beginning</span>`,
            commuteTerms: `<span class="rule-name">Commute Terms</span><span class="rule-notation">A + B = B + A</span>`,
            commuteFactors: `<span class="rule-name">Commute Product</span><span class="rule-notation">A · B = B · A</span>`,
            insertIdentity: `<span class="rule-name">Introduce Identity</span><span class="rule-notation">A = A + 0; A = A · 1</span>`,
            insertIdentityAddZeroTop: `<span class="rule-name">Introduce Additive Identity Above</span>`,
            insertIdentityAddZeroBottom: `<span class="rule-name">Introduce Additive Identity Below</span>`,
            insertIdentityMultiplyByOneLeft: `<span class="rule-name">Introduce Multiplicative Identity Left</span>`,
            insertIdentityMultiplyByOneRight: `<span class="rule-name">Introduce Multiplicative Identity Right</span>`,
            insertZeroProductLeft: `<span class="rule-name">Introduce Zero Product Left</span>`,
            insertZeroProductRight: `<span class="rule-name">Introduce Zero Product Right</span>`,
            reduceToZero: `<span class="rule-name">Reduce to Zero</span>`,
            reduceToOne: `<span class="rule-name">Reduce to One</span>`
        };

        const AVAILABLE_BY_DEFAULT_TOOLS = [
            "eliminateDoubleInverse",
            "insertDoubleInverse",
            "distributeInverseOverProduct",
            "factorProductOfInverses",
            "rewriteInvOneToOne",
            "rewriteInvNegOneToNegOne",
            "rewriteNegOneToInvNegOne",
            "commute",
            "commuteFirstToLast",
            "commuteLastToFirst",
            "commuteFactors",
            "commuteTerms",
            "distributeLeftToRight",
            "distributeRightToLeft",
            "doubleNegative",
            "eliminateIdentities",
            "evaluate",
            "numericalEquivalence",
            "numericalRewrite",
            "arithmeticLevel0",
            "arithmeticLevel1",
            "arithmeticLevel2",
            "arithmeticLevel3",
            "numSumPositive",
            "numProductPositive",
            "numProductWithNegatives",
            "numSumWithNegativeProducts",
            "factorLeft",
            "factorNumber",
            "factorRight",
            "insertIdentity",
            "insertIdentityAddZeroTop",
            "insertIdentityAddZeroBottom",
            "insertIdentityMultiplyByOneLeft",
            "insertIdentityMultiplyByOneRight",
            "writeNumberAsSum"
        ];

        const UNAVAILABLE_BY_DEFAULT_TOOLS = [
        ];


        const INVERSE_REWRITE_TOOLS = [
            "rewriteInvOneToOne",
            "rewriteInvNegOneToNegOne",
            "rewriteNegOneToInvNegOne"
        ];

        function isInverseRewriteTool(toolName) {
            return INVERSE_REWRITE_TOOLS.includes(toolName);
        }

        // Type-level menu filtering: these lists are intentionally broader than
        // exact applicability. If a user chooses a rule from the right type but
        // it does not apply to the specific expression, the button is marked red.
        const TOOL_KEYS_BY_SELECTED_TYPE = {
            any: [
                "insertIdentity",
                ],
            value: [
                "numericalEquivalence",
                "numericalRewrite",
                "numSumPositive",
                "numProductPositive",
                "numProductWithNegatives",
                "numSumWithNegativeProducts",
                "replaceOneWithInverseProduct",
                "rewriteNegOneToInvNegOne",
                "factorNumber",
                "writeNumberAsSum",
                "insertZeroProduct"
            ],
            sum: [
                "commuteFirstToLast",
                "commuteLastToFirst",
                "numericalEquivalence",
                "numericalRewrite",
                "numSumPositive",
                "numSumWithNegativeProducts",
                "commuteTerms",
                "factorLeft",
                "factorRight",
                "cancelOpposites",
                "eliminateIdentities",
                "evaluate"
            ],
            prod: [
                "commuteFirstToLast",
                "commuteLastToFirst",
                "numericalEquivalence",
                "numericalRewrite",
                "numProductPositive",
                "numProductWithNegatives",
                "commuteFactors",
                "distributeLeftToRight",
                "distributeRightToLeft",
                "cancelProductWithInverse",
                "factorProductOfInverses",
                "doubleNegative",
                "zeroProduct",
                "eliminateIdentities",
                "evaluate"
            ],
            inv: [
                "numericalRewrite",
                "eliminateDoubleInverse",
                "insertDoubleInverse",
                "distributeInverseOverProduct",
                "rewriteInvNegOneToNegOne"
            ]
        };

        const TOOL_MODES = {
            plain: "plain",
            numeric: "numeric",
            inverse: "inverse"
        };

        const QUICK_TOOL_ROWS_BY_MODE = {
            plain: [
                ["evaluate"],
                ["commuteTerms", "commuteFactors"],
                ["distributeLeftToRight", "distributeRightToLeft"],
                ["factorLeft", "factorRight"]
            ],
            inverse: []
        };

        const QUICK_TOOL_KEYS = uniqueToolKeys(
            Object.values(QUICK_TOOL_ROWS_BY_MODE).flatMap(rows => rows.flat())
        );

        // Frequently used rearranging tools live above these categories as quick tools.
        // The radio buttons choose whether the quick tools and drill-down categories
        // should show general tools or inverse tools.
        const TOOL_MENU_CATEGORIES = [
            {
                id: "collapsePlain",
                family: "compression",
                mode: "plain",
                label: "Compression tools",
                keys: [
                    "cancelOpposites",
                    "doubleNegative",
                    "eliminateIdentities",
                    "zeroProduct"
                ]
            },
            {
                id: "explodePlain",
                family: "expansion",
                mode: "plain",
                label: "Expansion tools",
                keys: [
                    "factorNumber",
                    "insertIdentity",
                    "insertZeroProduct",
                    "writeNumberAsSum"
                ]
            },
            {
                id: "collapseInverse",
                family: "compression",
                mode: "inverse",
                label: "Compression tools",
                keys: ["cancelProductWithInverse", "eliminateDoubleInverse", "factorProductOfInverses"]
            },
            {
                id: "expandInverse",
                family: "expansion",
                mode: "inverse",
                label: "Expansion tools",
                keys: ["insertDoubleInverse", "distributeInverseOverProduct", "replaceOneWithInverseProduct"]
            },
            {
                id: "other",
                family: "other",
                mode: "both",
                label: "Other",
                keys: []
            }
        ];

        // Most fixed buttons present the user's intention. Distribution,
        // factoring, and inverse branching are exposed as individual rules;
        // exact applicability is still decided by the checks below.
        const INTENT_RULE_CATEGORIES = [
            { id: "commute", label: "Commute" },
            { id: "insert", label: "Introduce Element(s)" },
            { id: "delete", label: "Remove Element(s)" },
            { id: "separate", label: "Separate" },
            { id: "consolidate", label: "Combine" },
            { id: "numericalRewrite", label: "Manual Rewrite" }
        ];

        const INSERT_ELEMENT_CHOICES = {
            insertIdentityAddZeroBottom: {
                label: "Add zero",
                description: "Adds zero to the selected expression without changing its value."
            },
            insertIdentityMultiplyByOneRight: {
                label: "Multiply by one",
                description: "Multiplies the selected expression by one without changing its value."
            },
            insertDoubleInverse: {
                label: "Double inverses",
                description: "Wraps the selected expression in two inverses, leaving the expression unchanged."
            },
            replaceOneWithInverseProduct: {
                label: "Product of inverses",
                description: "Replaces the selected one with an expression multiplied by its inverse."
            },
            cancelOpposites: {
                label: "Sum of opposites",
                description: "Replaces the selected zero with an expression added to its opposite."
            }
        };

        function getToolCategoryKey(category) {
            return category.family || category.id;
        }

        function getToolCategoryById(categoryId) {
            const mode = getCurrentToolMode();
            const matchingCurrentMode = TOOL_MENU_CATEGORIES.find(category =>
                getToolCategoryKey(category) === categoryId &&
                (category.mode === mode || category.mode === "both")
            );
            if (matchingCurrentMode) {
                return matchingCurrentMode;
            }

            return TOOL_MENU_CATEGORIES.find(category => category.id === categoryId) || null;
        }

        function getCurrentToolMode() {
            if (uiState.toolMode === TOOL_MODES.inverse) {
                return TOOL_MODES.inverse;
            }
            return TOOL_MODES.plain;
        }

        function getDefaultToolModeForSelection() {
            if (!selection || !selection.node) {
                return TOOL_MODES.plain;
            }

            const selectedExpression = cloneSelectedRangeNode();
            const containsInverse = node => !!node && (
                node.type === "inv" ||
                (Array.isArray(node.args) && node.args.some(containsInverse))
            );
            if (containsInverse(selectedExpression)) {
                return TOOL_MODES.inverse;
            }
            return TOOL_MODES.plain;
        }

        function getToolCategoriesForCurrentMode() {
            const mode = getCurrentToolMode();
            return TOOL_MENU_CATEGORIES.filter(category => category.mode === mode || category.mode === "both");
        }

        function getQuickToolRowsForCurrentMode() {
            return QUICK_TOOL_ROWS_BY_MODE[getCurrentToolMode()] || QUICK_TOOL_ROWS_BY_MODE.plain;
        }

        function getSelectionTypeCandidateSet() {
            const selected = getSelectedExpressionForToolMenu();
            if (!selected) {
                return new Set();
            }
            const selectedType = selected.type;
            return new Set([
                ...(TOOL_KEYS_BY_SELECTED_TYPE[selectedType] || []),
                ...(TOOL_KEYS_BY_SELECTED_TYPE.any || [])
            ]);
        }

        function getSelectedExpressionForToolMenu() {
            return cloneSelectedRangeNode();
        }

        function uniqueToolKeys(keys) {
            const seen = new Set();
            const out = [];
            for (const key of keys) {
                if (!seen.has(key)) {
                    seen.add(key);
                    out.push(key);
                }
            }
            return out;
        }

        function getCandidateToolKeysForSelectionType(categoryId = null) {
            // Show every rule in the chosen category even when it is not exactly
            // applicable to the current selection. Non-applicable rule buttons
            // are marked red only after the user clicks them.
            if (!selection.node) {
                return [];
            }

            if (categoryId) {
                const category = getToolCategoryById(categoryId);
                return category ? category.keys.slice() : [];
            }

            return uniqueToolKeys([
                ...getQuickToolRowsForCurrentMode().flat(),
                ...getToolCategoriesForCurrentMode().flatMap(category => category.keys)
            ]);
        }

        function filterVisibleToolKeys(keys, allowedKeys) {
            return uniqueToolKeys(keys).filter(key =>
                TOOL_INFO[key] &&
                isToolAllowedInCurrentLevel(key) &&
                allowedKeys.has(key)
            );
        }

        function buildToolButtonHtml(key) {
            return `<button data-tool="${key}">${TOOL_INFO[key]}</button>`;
        }

        function getSelectedCommutePartCountForMenu() {
            if (!selection.node || (selection.node.type !== "sum" && selection.node.type !== "prod")) {
                return 0;
            }
            return getSelectedSliceLength();
        }

        function shouldShowSingleCommuteButtonForSelection() {
            return getSelectedCommutePartCountForMenu() === 2;
        }

        function shouldShowDirectionalCommuteButtonsForSelection() {
            return getSelectedCommutePartCountForMenu() >= 3;
        }

        const TOOL_FORM_MENU_ROWS_BY_MODE = {
            plain: [
                { full: { tool: "numericalRewrite", html: "Manual Rewrite" } },
                {
                    commutePair: true,
                    left: { tool: "commuteFirstToLast", html: "Commute first to end" },
                    right: { tool: "commuteLastToFirst", html: "Commute last to beginning" }
                },
                {
                    distributionPair: true,
                    leftFactored: {
                        tool: "factorLeft",
                        mini: miniProd(miniValue("A"), miniSum(miniValue("B"), miniValue("C")))
                    },
                    topDistributed: {
                        tool: "distributeLeftToRight",
                        mini: miniSum(
                            miniProd(miniValue("A"), miniValue("B")),
                            miniProd(miniValue("A"), miniValue("C"))
                        )
                    },
                    bottomDistributed: {
                        tool: "distributeRightToLeft",
                        mini: miniSum(
                            miniProd(miniValue("B"), miniValue("A")),
                            miniProd(miniValue("C"), miniValue("A"))
                        )
                    },
                    rightFactored: {
                        tool: "factorRight",
                        mini: miniProd(miniSum(miniValue("B"), miniValue("C")), miniValue("A"))
                    }
                },
                {
                    triplet: true,
                    left: { tool: "insertIdentityAddZeroBottom", mini: miniSum(miniValue("A"), miniValue("0")) },
                    center: { tool: "eliminateIdentities", mini: miniValue("A") },
                    right: { tool: "insertIdentityMultiplyByOneRight", mini: miniProd(miniValue("A"), miniValue("1")) }
                },
                {
                    triplet: true,
                    left: { tool: "insertZeroProductRight", mini: miniProd(miniValue("A"), miniValue("0")) },
                    center: { tool: "reduceToZero", mini: miniValue("0") },
                    right: { tool: "cancelOpposites", mini: miniSum(miniValue("A"), miniProd(miniValue("-1"), miniValue("A"))) }
                },
                {
                    left: { tool: "doubleNegative", mini: miniProd(miniValue("-1"), miniValue("-1")) },
                    arrow: "⇔",
                    right: { tool: "reduceToOne", mini: miniValue("1") }
                },
            ],
            numeric: [
                { full: { tool: "numEvaluatePositiveSum", html: "Evaluate sum of positive numbers" } },
                { full: { tool: "numEvaluatePositiveProduct", html: "Evaluate product of positive numbers" } },
                { full: { tool: "numWritePositiveNumberAsProduct", html: "Write positive number as product" } },
                { full: { tool: "numWritePositiveNumberAsSum", html: "Write positive number as sum" } },
                { full: { tool: "numEvaluateSignedSum", html: "Evaluate sum in parentheses including negatives" } },
                { full: { tool: "numEvaluateSignedProduct", html: "Evaluate product in parentheses including negatives" } },
                { full: { tool: "numExpressNumberAsDifference", html: "Express number as difference" } },
                { customNumericalEquivalences: true },
            ],
            inverse: [
                {
                    left: { tool: "insertDoubleInverse", mini: miniInv(miniInv(miniValue("A"))) },
                    arrow: "⇔",
                    right: { tool: "eliminateDoubleInverse", mini: miniValue("A") }
                },
                {
                    left: { tool: "factorProductOfInverses", mini: miniInv(miniProd(miniValue("A"), miniValue("B"))) },
                    arrow: "⇔",
                    right: { tool: "distributeInverseOverProduct", mini: miniProd(miniInv(miniValue("A")), miniInv(miniValue("B"))) }
                },
                {
                    left: { tool: "replaceOneWithInverseProduct", mini: miniProd(miniValue("A"), miniInv(miniValue("A"))) },
                    arrow: "⇔",
                    right: { tool: "cancelProductWithInverse", mini: miniValue("1") }
                },
                {
                    left: { tool: "rewriteNegOneToInvNegOne", mini: miniInv(miniValue("-1")) },
                    arrow: "⇔",
                    right: { tool: "rewriteInvNegOneToNegOne", mini: miniValue("-1") }
                }
            ]
        };

        function getToolFormRowsForCurrentMode() {
            return TOOL_FORM_MENU_ROWS_BY_MODE[getCurrentToolMode()] || TOOL_FORM_MENU_ROWS_BY_MODE.plain;
        }

        function isApplicableOnlyToolNotationMode() {
            return uiState.toolNotationMode === "applicable";
        }

        function isIntentCategoryToolNotationMode() {
            return uiState.toolNotationMode === "categories";
        }

        function getIntentCategoryCandidateTools(categoryId) {
            if (categoryId === "commute") {
                return ["commute"];
            }
            if (categoryId === "separate") {
                return [
                    "distributeLeftToRight",
                    "distributeRightToLeft",
                    "distributeInverseOverProduct"
                ];
            }
            if (categoryId === "consolidate") {
                return [
                    "factorLeft",
                    "factorRight",
                    "factorProductOfInverses"
                ];
            }
            if (categoryId === "delete") {
                return [
                    "eliminateIdentities",
                    ...(getCancelOppositesData() ? ["cancelOpposites"] : []),
                    "cancelProductWithInverse",
                    "eliminateDoubleInverse",
                    ...(getDoubleNegativeData() ? ["doubleNegative"] : []),
                    "zeroProduct",
                    "rewriteInvNegOneToNegOne"
                ];
            }
            if (categoryId === "insert") {
                const tools = [
                    "insertIdentityAddZeroBottom",
                    "insertIdentityMultiplyByOneRight",
                    "insertDoubleInverse"
                ];
                if (canReplaceOneWithInverseProduct()) {
                    tools.push("replaceOneWithInverseProduct");
                }
                if (canReplaceZeroWithOppositeSum()) {
                    tools.push("cancelOpposites");
                }
                return tools;
            }
            if (categoryId === "numericalRewrite") {
                return ["numericalRewrite"];
            }
            return [];
        }

        function getApplicableIntentCategoryTools(categoryId) {
            const applicability = getApplicableTools();
            return uniqueToolKeys(getIntentCategoryCandidateTools(categoryId)).filter(toolName =>
                !!TOOL_INFO[toolName] &&
                isToolAllowedInCurrentLevel(toolName) &&
                !!applicability[toolName]
            );
        }

        function getIntentCategoryIdForTool(toolName) {
            if (
                toolName === "numericalEquivalence" ||
                toolName === "evaluate" ||
                toolName === "factorNumber" ||
                toolName === "writeNumberAsSum" ||
                isNumericalRewriteTool(toolName) ||
                isStructuredNumericalTool(toolName)
            ) {
                return "numericalRewrite";
            }
            if (toolName === "replaceOneWithInverseProduct") {
                return "insert";
            }
            const ids = INTENT_RULE_CATEGORIES.map(category => category.id);
            return ids.find(categoryId => getIntentCategoryCandidateTools(categoryId).includes(toolName)) || null;
        }

        function getIntentCategoryIconHtml(categoryId) {
            if (categoryId === "numericalRewrite") {
                return buildManualRewriteIconHtml();
            }
            if (categoryId === "commute") {
                return `<span class="intent-category-math intent-category-commute-icon" aria-hidden="true">⇄</span>`;
            }
            if (categoryId === "insert") {
                return `<svg class="intent-category-icon" viewBox="0 0 100 68" aria-hidden="true" focusable="false">
                    <g transform="rotate(-43 50 34)">
                        <path class="icon-stroke" d="M23 24 H78 Q82 24 82 28 V40 Q82 44 78 44 H23 Z"/>
                        <path class="icon-stroke" d="M23 24 L8 34 L23 44 Z M68 24 V44"/>
                        <path class="icon-fill" d="M8 34 L17 30 L17 38 Z"/>
                    </g>
                </svg>`;
            }
            if (categoryId === "delete") {
                return `<svg class="intent-category-icon" viewBox="0 0 100 68" aria-hidden="true" focusable="false">
                    <g transform="rotate(-43 50 34)">
                        <rect class="icon-stroke" x="19" y="22" width="64" height="24" rx="6"/>
                        <path class="icon-stroke" d="M42 22 V46"/>
                    </g>
                </svg>`;
            }
            if (categoryId === "separate") {
                return `<svg class="intent-category-icon" viewBox="0 0 100 68" aria-hidden="true" focusable="false">
                    <path class="icon-stroke" d="M8 34 H33 C49 34 48 15 68 15 H84 M33 34 C49 34 48 53 68 53 H84"/>
                    <path class="icon-fill" d="M94 15 L80 7 V23 Z M94 53 L80 45 V61 Z"/>
                </svg>`;
            }
            if (categoryId === "consolidate") {
                return `<svg class="intent-category-icon" viewBox="0 0 100 68" aria-hidden="true" focusable="false">
                    <path class="icon-stroke" d="M8 15 H29 C49 15 48 34 64 34 H84 M8 53 H29 C49 53 48 34 64 34"/>
                    <path class="icon-fill" d="M94 34 L80 26 V42 Z"/>
                </svg>`;
            }
            return "";
        }

        function buildIntentCategoryButtonHtml(categoryId) {
            const category = INTENT_RULE_CATEGORIES.find(item => item.id === categoryId);
            const label = category ? category.label : categoryId;
            return `<button class="intent-category-button" data-rule-category="${categoryId}" aria-label="${escapeHtml(label)}" aria-haspopup="menu" aria-expanded="false">
                ${getIntentCategoryIconHtml(categoryId)}
                <span class="intent-category-label">${escapeHtml(label)}</span>
            </button>`;
        }

        const COMMUTE_RULE_ICON_PATH = "M4 8 H20 M16 4 L20 8 L16 12 M20 16 H4 M8 12 L4 16 L8 20";

        function buildRuleIconCells(operation, actionHtml) {
            return `<span class="direct-rule-icon rule-icon-cell" aria-hidden="true">${operation}</span>
                <span class="direct-rule-icon rule-icon-cell" aria-hidden="true">${actionHtml}</span>`;
        }

        function buildRuleActionIconHtml(path, rotation) {
            return `<svg class="rule-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="${path}" transform="rotate(${rotation} 12 12)"/>
            </svg>`;
        }

        function buildDoubleInverseRuleIconHtml() {
            return `<svg class="double-inverse-icon" viewBox="0 0 24 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <text class="direct-rule-icon double-inverse-upper-one" x="12" y="16" text-anchor="middle" dominant-baseline="central">1</text>
                <path class="double-inverse-upper-bar" d="M3.6 24 H20.4"/>
                <text class="direct-rule-icon" x="12" y="30" text-anchor="middle" dominant-baseline="central">1</text>
                <path d="M8.4 36 H15.6"/>
            </svg>`;
        }

        function buildContextualCommuteButtonHtml(toolName) {
            const addition = toolName === "commuteTerms";
            const label = addition ? "Commute addition" : "Commute multiplication";
            const orientation = addition ? "vertical" : "horizontal";
            const arrows = buildRuleActionIconHtml(COMMUTE_RULE_ICON_PATH, addition ? 90 : 0);
            return `<button class="intent-category-button contextual-commute-button contextual-rule-button-${orientation}" data-contextual-commute="${toolName}" aria-label="${label}" title="${label}">
                ${buildRuleIconCells(arrows, addition ? "+" : "·")}
            </button>`;
        }

        const MANUAL_REWRITE_LABEL = "Manual Rewrite";
        const MANUAL_REWRITE_PENCIL_PATH = "M4 16 L15 5 L19 9 L8 20 L3 21 Z M13 7 L17 11";

        function buildManualRewriteIconHtml() {
            return `<svg class="manual-rewrite-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="${MANUAL_REWRITE_PENCIL_PATH}"/>
            </svg>`;
        }

        function buildContextualManualRewriteButtonHtml() {
            return `<button class="intent-category-button contextual-manual-rewrite-button" data-contextual-manual-rewrite aria-label="${MANUAL_REWRITE_LABEL}" title="${MANUAL_REWRITE_LABEL}">
                ${buildManualRewriteIconHtml()}
            </button>`;
        }

        function buildPostSelectionGridOverlayHtml() {
            return `<svg class="post-selection-grid-overlay" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path class="post-selection-grid-lines" d="M100 100 V300 M200 0 V300 M400 0 V300 M500 100 V300 M200 200 H400 M0 100 H600"/>
            </svg>`;
        }

        function buildContextualRuleButtonHtml(pairName, orientation, label, visualHtml) {
            return `<button class="intent-category-button contextual-rule-button contextual-rule-button-${orientation}" data-contextual-rule-pair="${pairName}" data-contextual-rule-label="${escapeHtml(label)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">
                ${visualHtml}
            </button>`;
        }

        function buildInverseBranchRuleIconHtml() {
            return `<svg class="branch-rule-connector inverse-branch-icon" viewBox="0 0 24 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <text class="direct-rule-icon" x="12" y="10" text-anchor="middle" dominant-baseline="central">1</text>
                <path d="M8 18 H16"/>
                <path d="M12 24 V27 C12 31 5 31 5 36 V42 M12 27 C12 31 19 31 19 36 V42"/>
                <circle cx="12" cy="42" r="1.2"/>
            </svg>`;
        }

        function buildDirectBranchRulePairHtml(pairName, label) {
            const path = "M17 12 H20 C24 12 24 5 30 5 H36 M20 12 C24 12 24 19 30 19 H36";
            const reverse = pairName === "distribute-right";
            const connector = `<svg class="branch-rule-connector" viewBox="0 0 48 24" aria-hidden="true" focusable="false"><path d="${path}"${reverse ? ' transform="translate(48 0) scale(-1 1)"' : ""}/></svg>`;
            return buildContextualRuleButtonHtml(pairName, "horizontal", label, buildRuleIconCells(reverse ? "+" : "·", reverse ? "·" : "+") + connector);
        }

        function buildIntentCategoryMenuHtml() {
            return `<div class="panel-menu-title">Choose an action</div>
                <div class="intent-category-list">
                    <div class="intent-category-actions">
                        ${buildContextualCommuteButtonHtml("commuteTerms")}
                        ${buildContextualRuleButtonHtml("additive-identity", "vertical", "Introduce or remove an additive identity", buildRuleIconCells("+", "0"))}
                        ${buildContextualCommuteButtonHtml("commuteFactors")}
                        ${hidesNegativeOneAndInverses() ? "" : buildContextualRuleButtonHtml("inverse", "vertical", "Combine or separate inverses", buildInverseBranchRuleIconHtml())}
                        ${hidesNegativeOneAndInverses() ? "" : buildContextualRuleButtonHtml("double-inverse", "single", "Introduce or cancel a double inverse", buildDoubleInverseRuleIconHtml())}
                        ${buildContextualRuleButtonHtml("multiplicative-identity", "horizontal", "Introduce or remove a multiplicative identity", buildRuleIconCells("·", "1"))}
                        ${buildDirectBranchRulePairHtml("distribute-left", "Factor or distribute on the left")}
                        ${buildDirectBranchRulePairHtml("distribute-right", "Distribute or factor on the right")}
                        ${buildContextualManualRewriteButtonHtml()}
                        ${buildPostSelectionGridOverlayHtml()}
                    </div>
                </div>`;
        }

        function getIntentCategoryExplodedChoiceEntry(toolName, categoryId) {
            const A = () => miniValue("A");
            const zero = () => miniValue("0");
            const one = () => miniValue("1");
            const negativeOne = () => miniValue("-1");

            // A few reversible rules share one internal tool name. Choose the
            // direction represented by the selected rule category.
            if (categoryId === "insert" && toolName === "cancelOpposites") {
                return {
                    tool: toolName,
                    fromMini: zero(),
                    toMini: miniSum(A(), miniProd(negativeOne(), A()))
                };
            }
            if (categoryId === "delete" && toolName === "doubleNegative") {
                return {
                    tool: toolName,
                    fromMini: miniProd(negativeOne(), negativeOne()),
                    toMini: one()
                };
            }

            const existing = collectApplicableTransformationEntries()
                .find(entry => entry.tool === toolName);
            if (existing) {
                return existing;
            }

            const fallbackPairs = {
                insertIdentity: { fromMini: A(), toMini: miniSum(A(), zero()) },
                insertIdentityAddZeroTop: { fromMini: A(), toMini: miniSum(zero(), A()) },
                insertIdentityAddZeroBottom: { fromMini: A(), toMini: miniSum(A(), zero()) },
                insertIdentityMultiplyByOneLeft: { fromMini: A(), toMini: miniProd(one(), A()) },
                insertIdentityMultiplyByOneRight: { fromMini: A(), toMini: miniProd(A(), one()) },
                replaceOneWithInverseProduct: { fromMini: one(), toMini: miniProd(A(), miniInv(A())) },
                eliminateIdentities: { fromMini: miniSum(A(), zero()), toMini: A() },
                insertZeroProductLeft: { fromMini: zero(), toMini: miniProd(zero(), A()) },
                insertZeroProductRight: { fromMini: zero(), toMini: miniProd(A(), zero()) },
                zeroProduct: { fromMini: miniProd(A(), zero()), toMini: zero() }
            };
            const pair = fallbackPairs[toolName];
            return pair ? { tool: toolName, ...pair } : null;
        }

        function buildIntentCategoryChoicesHtml(categoryId) {
            const category = INTENT_RULE_CATEGORIES.find(item => item.id === categoryId);
            const tools = getApplicableIntentCategoryTools(categoryId);
            let html = `<button class="panel-menu-back-button" data-action="backToIntentCategories">← Back to categories</button>`;
            html += `<div class="panel-menu-title">${escapeHtml(category ? category.label : "Choose a rule")}</div>`;
            if (categoryId === "insert") {
                html += `<div class="insert-choice-list">`;
                tools.forEach(toolName => {
                    const choice = INSERT_ELEMENT_CHOICES[toolName];
                    if (choice) {
                        html += `<button class="tool-form-button insert-choice-button" data-tool="${toolName}">${escapeHtml(choice.label)}</button>`;
                    }
                });
                html += `</div>`;
                return html;
            }
            html += `<div class="tool-form-grid applicable-tool-list intent-category-choices">`;
            tools.forEach(toolName => {
                const entry = getIntentCategoryExplodedChoiceEntry(toolName, categoryId);
                if (entry) {
                    html += `<div class="tool-form-row single applicable-tool-row">${buildApplicableTransformationButtonHtml(entry)}</div>`;
                }
            });
            html += `</div>`;
            return html;
        }

        let activeToolOptionAnchor = null;

        function getPlainEnglishToolOptionLabel(toolName, categoryId) {
            if (categoryId === "insert" && INSERT_ELEMENT_CHOICES[toolName]) {
                return INSERT_ELEMENT_CHOICES[toolName].label;
            }
            const categorySpecificLabels = {
                "insert:cancelOpposites": "Sum of opposites",
                "delete:doubleNegative": "Remove a double negative"
            };
            const categorySpecificLabel = categorySpecificLabels[`${categoryId}:${toolName}`];
            if (categorySpecificLabel) {
                return categorySpecificLabel;
            }
            const wrapper = document.createElement("div");
            wrapper.innerHTML = TOOL_INFO[toolName] || "";
            const ruleName = wrapper.querySelector(".rule-name");
            const label = ruleName ? ruleName.textContent.trim() : toolName;
            return label.replace(/[⇔↔→]/g, " to ").replace(/\s+/g, " ").trim();
        }

        function positionToolOptionMenu() {
            if (!toolOptionMenu || toolOptionMenu.classList.contains("hidden") || !activeToolOptionAnchor) {
                return;
            }
            const anchorBounds = activeToolOptionAnchor.getBoundingClientRect();
            const menuBounds = toolOptionMenu.getBoundingClientRect();
            const viewportMargin = 8;
            const centeredLeft = anchorBounds.left + (anchorBounds.width - menuBounds.width) / 2;
            const left = Math.max(
                viewportMargin,
                Math.min(centeredLeft, window.innerWidth - menuBounds.width - viewportMargin)
            );
            let top = anchorBounds.top - menuBounds.height - 8;
            if (top < viewportMargin) {
                top = anchorBounds.bottom + 8;
            }
            top = Math.max(
                viewportMargin,
                Math.min(top, window.innerHeight - menuBounds.height - viewportMargin)
            );
            toolOptionMenu.style.left = `${Math.round(left)}px`;
            toolOptionMenu.style.top = `${Math.round(top)}px`;
        }

        function hideToolOptionMenu() {
            if (!toolOptionMenu) {
                return;
            }
            if (activeToolOptionAnchor) {
                activeToolOptionAnchor.classList.remove("has-open-options");
                activeToolOptionAnchor.setAttribute("aria-expanded", "false");
            }
            activeToolOptionAnchor = null;
            toolOptionMenu.classList.add("hidden");
            toolOptionMenu.replaceChildren();
        }

        function showToolOptionMenu(anchor, categoryId, tools) {
            if (!toolOptionMenu || !anchor || !tools.length) {
                return;
            }
            const category = INTENT_RULE_CATEGORIES.find(item => item.id === categoryId);
            const title = categoryId === "remaining"
                ? "More actions"
                : category ? `${category.label} options` : "Application options";
            toolOptionMenu.innerHTML = `
                <div class="tool-option-menu-title">${escapeHtml(title)}</div>
                ${tools.map(toolName => {
                    const label = getPlainEnglishToolOptionLabel(toolName, categoryId);
                    return `<button type="button" role="menuitem" data-tool-option="${escapeHtml(toolName)}" data-option-category="${escapeHtml(categoryId)}" aria-label="${escapeHtml(label)}">${escapeHtml(label)}</button>`;
                }).join("")}
            `;
            if (activeToolOptionAnchor && activeToolOptionAnchor !== anchor) {
                activeToolOptionAnchor.classList.remove("has-open-options");
                activeToolOptionAnchor.setAttribute("aria-expanded", "false");
            }
            activeToolOptionAnchor = anchor;
            anchor.classList.add("has-open-options");
            anchor.setAttribute("aria-expanded", "true");
            toolOptionMenu.classList.remove("hidden");
            positionToolOptionMenu();
            const firstOption = toolOptionMenu.querySelector("button[data-tool-option]");
            if (firstOption) {
                firstOption.focus({ preventScroll: true });
            }
        }

        function buildIntentCategoryToolListHtml() {
            return buildIntentCategoryMenuHtml();
        }

        function isToolFormSideAvailable(side) {
            if (!side) {
                return false;
            }
            if (!side.tool) {
                return true;
            }

            // Keep most rules visible even when not exactly applicable.
            // Legacy arithmetic-level buttons remain filtered for old files;
            // The main palette exposes Manual Rewrite.
            if (isArithmeticEquivalenceTool(side.tool)) {
                return !!TOOL_INFO[side.tool] && isToolAllowedInCurrentLevel(side.tool);
            }
            return !!TOOL_INFO[side.tool];
        }

        function isToolFormRowAvailable(row) {
            if (row.customNumericalEquivalences) {
                return true;
            }
            if (row.full) {
                return isToolFormSideAvailable(row.full);
            }
            if (row.commutePair) {
                return getSelectedCommutePartCountForMenu() >= 2;
            }
            if (row.distributionPair) {
                return [row.leftFactored, row.topDistributed, row.bottomDistributed, row.rightFactored]
                    .some(isToolFormSideAvailable);
            }
            if (row.triplet) {
                return [row.left, row.center, row.right].some(isToolFormSideAvailable);
            }
            const leftAvailable = row.leftGroup
                ? row.leftGroup.some(isToolFormSideAvailable)
                : isToolFormSideAvailable(row.left);
            const rightAvailable = row.rightGroup
                ? row.rightGroup.some(isToolFormSideAvailable)
                : isToolFormSideAvailable(row.right);
            return leftAvailable || rightAvailable;
        }

        function buildCustomNumericalEquivalencesHtml() {
            const level = getCurrentLevel();
            const custom = level && Array.isArray(level.customNumericalEquivalences)
                ? level.customNumericalEquivalences
                : [];
            let html = `<div class="tool-form-section-title">Custom numerical equivalences</div>`;
            if (!custom.length) {
                return html;
            }
            html += `<div class="tool-grid">`;
            custom.forEach((item, index) => {
                const label = item && item.label
                    ? item.label
                    : `Custom equivalence ${index + 1}`;
                html += `<button data-tool="customNumericalEquivalence${index}">${escapeHtml(label)}</button>`;
            });
            html += `</div>`;
            return html;
        }

        function miniExpressionToConventionalText(node) {
            if (!node) {
                return "";
            }

            const isNegativeValue = item => item && item.type === "value" && /^-/.test(String(item.text ?? item.value ?? ""));
            const render = item => {
                if (!item) {
                    return "";
                }
                if (item.type === "value") {
                    return String(item.text ?? item.value ?? "");
                }
                if (item.type === "sum") {
                    return (item.args || []).map(render).join("+");
                }
                if (item.type === "prod") {
                    return (item.args || []).map(factor => {
                        if (!factor) {
                            return "";
                        }
                        if (factor.type === "sum" || isNegativeValue(factor)) {
                            return `(${render(factor)})`;
                        }
                        return render(factor);
                    }).join("·");
                }
                if (item.type === "inv") {
                    const arg = item.arg || (Array.isArray(item.args) ? item.args[0] : null);
                    const argText = arg && arg.type === "value" && !isNegativeValue(arg)
                        ? render(arg)
                        : `(${render(arg)})`;
                    return `${argText}^-1`;
                }
                return "";
            };

            return render(node);
        }

        function getToolFormNotationLabel(side) {
            if (!side || !side.mini) {
                return side && side.html ? side.html : "";
            }
            if (uiState.toolNotationMode === "conventional") {
                return `<span class="tool-form-conventional-label">${escapeHtml(miniExpressionToConventionalText(side.mini))}</span>`;
            }
            return renderMiniOopsSvg(side.mini);
        }

        function stripHtmlTags(html) {
            return String(html || "")
                .replace(/<[^>]*>/g, " ")
                .replace(/\s+/g, " ")
                .trim();
        }

        function getToolFormActionName(side) {
            if (!side || !side.tool) {
                return "";
            }
            const info = TOOL_INFO[side.tool] || "";
            const match = info.match(/<span class="rule-name">([\s\S]*?)<\/span>/i);
            if (match) {
                return stripHtmlTags(match[1]);
            }
            return stripHtmlTags(side.html);
        }

        function buildToolFormSideHtml(side) {
            if (!side || !isToolFormSideAvailable(side)) {
                return `<span class="tool-form-static"></span>`;
            }

            const labelContent = getToolFormNotationLabel(side);
            const labelClass = side.mini && uiState.toolNotationMode !== "conventional"
                ? "tool-form-label tool-form-mini-label"
                : "tool-form-label";
            const actionName = uiState.toolNotationMode === "conventional" && side.mini && side.tool
                ? getToolFormActionName(side)
                : "";
            const labelInner = actionName
                ? `${labelContent}<span class="tool-form-conventional-action">${escapeHtml(actionName)}</span>`
                : labelContent;
            const label = `<span class="${labelClass}">${labelInner}</span>`;
            if (!side.tool) {
                return `<span class="tool-form-static">${label}</span>`;
            }

            const title = side.title ? ` title="${escapeHtml(side.title)}"` : "";
            return `<button class="tool-form-button" data-tool="${side.tool}"${title}>${label}</button>`;
        }

        function buildToolFormSideOrGroupHtml(side, sideGroup) {
            if (Array.isArray(sideGroup) && sideGroup.length) {
                const pieces = [];
                sideGroup.forEach((groupSide, index) => {
                    if (index > 0) {
                        pieces.push(`<span class="tool-form-or">or</span>`);
                    }
                    pieces.push(buildToolFormSideHtml(groupSide));
                });
                return `<div class="tool-form-inline-group">${pieces.join("")}</div>`;
            }
            return buildToolFormSideHtml(side);
        }

        function buildToolFormCommutePairHtml(row) {
            if (getSelectedCommutePartCountForMenu() < 2) {
                return "";
            }
            return `<div class="tool-form-row single">${buildToolFormSideHtml({ tool: "commute", html: "Commute" })}</div>`;
        }

        function buildToolFormDistributionPairHtml(row) {
            const arrow = `<div class="tool-form-arrow">⇔</div>`;
            const empty = `<div class="tool-form-distribution-empty" aria-hidden="true"></div>`;
            return `<div class="tool-form-distribution-pair">
                ${buildToolFormSideHtml(row.leftFactored)}
                ${arrow}
                ${buildToolFormSideHtml(row.topDistributed)}
                ${empty}
                ${empty}
                ${empty}
                ${empty}
                ${buildToolFormSideHtml(row.bottomDistributed)}
                ${arrow}
                ${buildToolFormSideHtml(row.rightFactored)}
            </div>`;
        }

        function buildToolFormPairHtml(row) {
            return `<div class="tool-form-pair">
                ${buildToolFormSideOrGroupHtml(row.left, row.leftGroup)}
                <div class="tool-form-arrow">${escapeHtml(row.arrow || "⇔")}</div>
                ${buildToolFormSideOrGroupHtml(row.right, row.rightGroup)}
            </div>`;
        }

        function buildToolFormTripletHtml(row) {
            return `<div class="tool-form-triplet">
                ${buildToolFormSideHtml(row.left)}
                <div class="tool-form-arrow">⇔</div>
                ${buildToolFormSideHtml(row.center)}
                <div class="tool-form-arrow">⇔</div>
                ${buildToolFormSideHtml(row.right)}
            </div>`;
        }

        function buildToolFormRowHtml(row) {
            if (row.customNumericalEquivalences) {
                return buildCustomNumericalEquivalencesHtml();
            }

            if (row.full) {
                return `<div class="tool-form-row single">${buildToolFormSideHtml(row.full)}</div>`;
            }

            if (row.commutePair) {
                return buildToolFormCommutePairHtml(row);
            }

            if (row.distributionPair) {
                return buildToolFormDistributionPairHtml(row);
            }

            if (row.triplet) {
                return buildToolFormTripletHtml(row);
            }

            return buildToolFormPairHtml(row);
        }

        function getApplicableNotationCommuteMiniPair(toolName) {
            const isProduct = !!selection.node && selection.node.type === "prod";
            const combine = (...args) => isProduct ? miniProd(...args) : miniSum(...args);
            if (toolName === "commute") {
                return {
                    from: combine(miniValue("A"), miniValue("B")),
                    to: combine(miniValue("B"), miniValue("A"))
                };
            }
            if (toolName === "commuteFirstToLast") {
                return {
                    from: combine(miniValue("A"), miniValue("B"), miniValue("C")),
                    to: combine(miniValue("B"), miniValue("C"), miniValue("A"))
                };
            }
            if (toolName === "commuteLastToFirst") {
                return {
                    from: combine(miniValue("A"), miniValue("B"), miniValue("C")),
                    to: combine(miniValue("C"), miniValue("A"), miniValue("B"))
                };
            }
            return null;
        }

        function pushApplicableTransformationEntry(out, tool, fromMini, toMini) {
            if (!tool || !fromMini || !toMini) {
                return;
            }
            if (!TOOL_INFO[tool] || !isToolAllowedInCurrentLevel(tool) || !isToolActuallyApplicable(tool)) {
                return;
            }
            out.push({ tool, fromMini, toMini });
        }

        function collectApplicableTransformationEntries() {
            const entries = [];
            const modes = ["plain", "inverse"];

            for (const mode of modes) {
                (TOOL_FORM_MENU_ROWS_BY_MODE[mode] || []).forEach(row => {
                    if (!row) {
                        return;
                    }
                    if (row.commutePair) {
                        if (shouldShowSingleCommuteButtonForSelection()) {
                            const pair = getApplicableNotationCommuteMiniPair("commute");
                            if (pair) {
                                pushApplicableTransformationEntry(entries, "commute", pair.from, pair.to);
                            }
                        } else if (shouldShowDirectionalCommuteButtonsForSelection()) {
                            const firstPair = getApplicableNotationCommuteMiniPair("commuteFirstToLast");
                            const lastPair = getApplicableNotationCommuteMiniPair("commuteLastToFirst");
                            if (firstPair) {
                                pushApplicableTransformationEntry(entries, "commuteFirstToLast", firstPair.from, firstPair.to);
                            }
                            if (lastPair) {
                                pushApplicableTransformationEntry(entries, "commuteLastToFirst", lastPair.from, lastPair.to);
                            }
                        }
                        return;
                    }
                    if (row.distributionPair) {
                        pushApplicableTransformationEntry(entries, row.leftFactored && row.leftFactored.tool, row.topDistributed && row.topDistributed.mini, row.leftFactored && row.leftFactored.mini);
                        pushApplicableTransformationEntry(entries, row.topDistributed && row.topDistributed.tool, row.leftFactored && row.leftFactored.mini, row.topDistributed && row.topDistributed.mini);
                        pushApplicableTransformationEntry(entries, row.rightFactored && row.rightFactored.tool, row.bottomDistributed && row.bottomDistributed.mini, row.rightFactored && row.rightFactored.mini);
                        pushApplicableTransformationEntry(entries, row.bottomDistributed && row.bottomDistributed.tool, row.rightFactored && row.rightFactored.mini, row.bottomDistributed && row.bottomDistributed.mini);
                        return;
                    }
                    if (row.triplet) {
                        pushApplicableTransformationEntry(entries, row.left && row.left.tool, row.center && row.center.mini, row.left && row.left.mini);
                        pushApplicableTransformationEntry(entries, row.center && row.center.tool, row.left && row.left.mini, row.center && row.center.mini);
                        pushApplicableTransformationEntry(entries, row.right && row.right.tool, row.center && row.center.mini, row.right && row.right.mini);
                        pushApplicableTransformationEntry(entries, row.center && row.center.tool, row.right && row.right.mini, row.center && row.center.mini);
                        return;
                    }
                    if (row.left && row.right) {
                        pushApplicableTransformationEntry(entries, row.left.tool, row.right.mini, row.left.mini);
                        pushApplicableTransformationEntry(entries, row.right.tool, row.left.mini, row.right.mini);
                    }
                });
            }

            return entries;
        }

        function buildApplicableTransformationButtonHtml(entry) {
            return `<button class="tool-form-button applicable-tool-button" data-tool="${entry.tool}">
                <span class="applicable-tool-flow">
                    <span class="applicable-tool-side">${renderMiniOopsSvg(entry.fromMini)}</span>
                    <span class="applicable-tool-arrow">→</span>
                    <span class="applicable-tool-side">${renderMiniOopsSvg(entry.toMini)}</span>
                </span>
            </button>`;
        }

        function buildApplicableToolListHtml() {
            const entries = collectApplicableTransformationEntries();
            let html = `<div class="tool-form-grid applicable-tool-list">`;
            if (!entries.length) {
                html += `</div>`;
                return html;
            }
            entries.forEach(entry => {
                html += `<div class="tool-form-row single applicable-tool-row">${buildApplicableTransformationButtonHtml(entry)}</div>`;
            });
            html += `</div>`;
            return html;
        }

        function isLeftPanelShowingToolMenu() {
            return levelContent && !!levelContent.querySelector(".panel-tool-menu");
        }

        function isToolActuallyApplicable(toolName) {
            if (prescribedRewritesEnabled) {
                const selected = cloneSelectedRangeNode();
                if (toolName === "numericalRewrite" && (exerciseMode === "have-some-rewrites-mode" || getCurrentDemoStep()?.rewrite)) {
                    return !!getMatchingPlaybackRewrite(selected);
                }
            }
            const applicable = getApplicableTools();
            return !!applicable[toolName];
        }

        const workspaceSvg = document.getElementById("expressionWorkspaceSvg");
        const ctx = createSvgContext(workspaceSvg);
        const floatingToolMenu = document.getElementById("floatingToolMenu");
        const builderRewritePreview = document.getElementById("builderRewritePreview");
        const builderKeypadPanel = document.getElementById("builderKeypadPanel");
        const builderCommandPanel = document.getElementById("builderCommandPanel");
        const builderInputRail = document.getElementById("builderInputRail");
        const builderVariableRail = document.getElementById("builderVariableRail");
        const builderVariableButton = document.getElementById("builderVariableButton");
        const builderExtraValues = document.getElementById("builderExtraValues");
        const builderDigitRail = document.getElementById("builderDigitRail");
        const workspaceError = document.getElementById("workspaceError");
        const workspaceToolbar = document.getElementById("workspaceToolbar");
        const workspaceUtilityMenu = document.getElementById("workspaceUtilityMenu");
        const workspaceUtilityMenuToggle = document.getElementById("workspaceUtilityMenuToggle");
        const workspaceUtilityMenuItems = document.getElementById("workspaceUtilityMenuItems");
        const workspaceZoomMenuToggle = document.getElementById("workspaceZoomMenuToggle");
        const workspaceZoomMenuOptions = document.getElementById("workspaceZoomMenuOptions");
        const resetRunButton = document.querySelector('[data-workspace-action="resetRun"]');
        const openExerciseDialog = document.getElementById("openExerciseDialog");
        const openExerciseForm = document.getElementById("openExerciseForm");
        const openExerciseError = document.getElementById("openExerciseError");
        const openExerciseSubmit = document.getElementById("openExerciseSubmit");
        const exerciseLoadStatus = document.getElementById("exerciseLoadStatus");
        const rewriteMatchingStage = document.getElementById("rewriteMatchingStage");
        const rewriteMatchingStatus = document.getElementById("rewriteMatchingStatus");
        const rewriteMatchingViewport = document.getElementById("rewriteMatchingViewport");
        const rewriteMatchingBoard = document.getElementById("rewriteMatchingBoard");
        const rewriteMatchingCards = document.getElementById("rewriteMatchingCards");
        const rewriteMatchingCardsByButton = new WeakMap();
        let rewriteMatchingRun = null;
        const mainActionPanel = document.getElementById("mainActionPanel");
        const downloadJsonButton = document.querySelector('[data-workspace-action="downloadJson"]');
        let compilingMoves = false;
        let compactReplayVersion = 1;
        const toolOptionMenu = document.getElementById("toolOptionMenu");
        const leftPanel = document.getElementById("leftPanel");
        const appContainer = document.querySelector(".app-container");
        const topPanelResizeHandle = document.getElementById("topPanelResizeHandle");
        const bottomControlsPanel = document.getElementById("bottomControlsPanel");
        const bottomPaletteContent = bottomControlsPanel && bottomControlsPanel.querySelector(".palette-content");
        const svgContainer = document.getElementById("svgContainer");
        const targetExpressionSvg = document.getElementById("targetExpressionSvg");
        const targetExpressionCtx = targetExpressionSvg ? createSvgContext(targetExpressionSvg) : null;
        const currentExpressionSvg = document.getElementById("currentExpressionSvg");
        const currentExpressionCtx = currentExpressionSvg ? createSvgContext(currentExpressionSvg) : null;
        const inspectExitButton = document.getElementById("inspectExitButton");

        const LEVELS = [];
        const BUILDER_VARIABLES = ["x", "y", "z"];

        function inferVariablesFromExpressionTextForLevel(text) {
            const tokens = String(text || "").match(/[A-Za-z][A-Za-z0-9_]*/g) || [];
            return BUILDER_VARIABLES.filter(value => tokens.includes(value));
        }

        LEVELS.forEach(level => {
            if (!Array.isArray(level.variables) || !level.variables.length) {
                level.variables = inferVariablesFromExpressionTextForLevel(level.startExpression);
            }
        });



        const levelFileInput = document.getElementById("levelFileInput");
        const levelContent = document.getElementById("levelContent");

        const ASSISTANCE_MODES = {
            guided: "guided",
            playback: "playback",
            free: "free"
        };

        const playerQuery = new URLSearchParams(window.location.search);
        const matchingPracticeRequested = playerQuery.get("practice") === "matching";
        let matchingPracticeActive = false;
        const requestedLevelFile = String(playerQuery.get("file") || playerQuery.get("level") || "").trim();
        const navigationSource = String(playerQuery.get("source") || "").toLowerCase();
        const exerciseSources = ["custom", "builtin"];
        const creativeSessionActive = !requestedLevelFile && !exerciseSources.includes(navigationSource);
        let exerciseMode = null;
        let freeRewritePolicy = "constant";
        let sessionRecording = null;
        let pendingExercise = null;
        let pendingModeSwitch = false;
        let loadedExerciseData = null;
        const exerciseModeDialog = document.getElementById("exerciseModeDialog");
        const exerciseModeForm = document.getElementById("exerciseModeForm");
        const exerciseModeSelect = document.getElementById("exerciseModeSelect");
        let prescribedRewritesEnabled = false;
        let numericalRewriteIndex = 0;
        let prescribedGuide = null;
        let assistanceMode = ASSISTANCE_MODES.free;
        let buildingStartingExpression = false;
        let demoStepIndex = 0;
        let demoSelectionClickIndex = 0;
        let guidedUndoHistory = [];
        let restoringGuidedUndo = false;
        let guidedCompletionCelebrated = false;
        let guidedCelebrationFrame = null;
        let stopGuidedConfetti = null;

        let currentLevelIndex = 0;
        let completedSteps = [];
        let currentExpressionRoot = null;
        let inspectSavedExpressionRoot = null;
        let solutionRecorder = null;
        let completionExportReadyForRun = false;
        let completionExportCompletedAtDate = null;
        let expressionUndoHistory = [];
        let stableExpressionState = null;

        let internalClipboardText = "";
        let stepsTextSizePreference = "medium";
        let stepsFontRecalculationFrame = null;
        const STEPS_TEXT_SIZE_OPTIONS = ["large", "medium", "small"];
        const STEPS_TEXT_SIZE_STORAGE_KEY = "explodedAlgebraStepsTextSizeV1";
        const STEPS_LINE_HEIGHT_RATIO = 1.2;

        function isLandscapePanelLayout() {
            return window.matchMedia
                ? window.matchMedia("(orientation: landscape)").matches
                : window.innerWidth > window.innerHeight;
        }

        // Builder numerals occupy this fraction of a square control cell.
        const PALETTE_DIGIT_CELL_RATIO = 0.48;

        function applyResponsivePaletteSize(panel, content) {
            if (!panel || !content) {
                return null;
            }
            const columns = Number(window.getComputedStyle(panel).getPropertyValue("--palette-columns"));
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const effectiveSize = Math.max(10, content.clientWidth / columns);
            const comfortableCellSize = rootFontSize * 3.4;
            const contentScale = Math.max(
                0.72,
                Math.min(1.18, Math.pow(effectiveSize / comfortableCellSize, 0.45))
            );
            panel.style.setProperty("--main-key-size", `${effectiveSize}px`);
            panel.style.setProperty("--palette-digit-size", `${effectiveSize * PALETTE_DIGIT_CELL_RATIO}px`);
            panel.style.setProperty("--main-icon-size", `${1.7 * contentScale}rem`);
            panel.style.setProperty("--palette-content-scale", contentScale.toFixed(3));
            // Match the menu's original size at the default 23rem / 9-cell toolbar.
            const menuScale = effectiveSize / (rootFontSize * 23 / 9);
            panel.style.setProperty("--workspace-menu-scale", menuScale.toFixed(3));
            return { effectiveSize, contentScale, menuScale };
        }

        function applyResponsiveMainButtonSize() {
            if (!appContainer) {
                return;
            }
            const bottomSizing = applyResponsivePaletteSize(bottomControlsPanel, bottomPaletteContent);
            if (bottomSizing) {
                appContainer.style.setProperty("--main-key-size", `${bottomSizing.effectiveSize}px`);
                appContainer.style.setProperty("--main-icon-size", `${1.7 * bottomSizing.contentScale}rem`);
                document.body.style.setProperty("--workspace-menu-scale", bottomSizing.menuScale.toFixed(3));
            }
        }

        function loadSavedStepsTextSizePreference() {
            try {
                const savedPreference = window.localStorage.getItem(STEPS_TEXT_SIZE_STORAGE_KEY);
                return STEPS_TEXT_SIZE_OPTIONS.includes(savedPreference) ? savedPreference : "medium";
            } catch (error) {
                return "medium";
            }
        }

        function setStepsTextSizePreference(preference, persist = false) {
            stepsTextSizePreference = STEPS_TEXT_SIZE_OPTIONS.includes(preference) ? preference : "medium";
            if (persist) {
                try {
                    window.localStorage.setItem(STEPS_TEXT_SIZE_STORAGE_KEY, stepsTextSizePreference);
                } catch (error) {}
            }
            scheduleStepsFontSizeRecalculation();
        }

        function getStepSizingRows() {
            return leftPanel
                ? Array.from(leftPanel.querySelectorAll(".solution-step"))
                    .filter(row => row.getClientRects().length && window.getComputedStyle(row).display !== "none")
                : [];
        }

        function getStepsPanelPadding() {
            if (!leftPanel) {
                return { horizontal: 0, vertical: 0 };
            }
            const style = window.getComputedStyle(leftPanel);
            return {
                horizontal: (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0),
                vertical: (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
            };
        }

        function calculateContextualStepsFontSizes() {
            const viewportWidth = Math.max(1, getViewportWidth());
            const viewportHeight = Math.max(1, getViewportHeight());
            const shortViewportEdge = Math.min(viewportWidth, viewportHeight);
            const coarsePointer = typeof window.matchMedia === "function"
                && window.matchMedia("(pointer: coarse)").matches;
            const compactDevice = shortViewportEdge < 500;
            const baseMedium = Math.max(
                compactDevice ? 15 : 17,
                Math.min(coarsePointer ? 24 : 26, shortViewportEdge * (compactDevice ? 0.044 : 0.032))
            );
            return {
                large: Math.round(baseMedium * 1.28 * 10) / 10,
                medium: Math.round(baseMedium * 10) / 10,
                small: Math.round(baseMedium * 0.78 * 10) / 10
            };
        }

        function measureStepRowNaturalWidth(row) {
            const rowStyle = window.getComputedStyle(row);
            const gap = parseFloat(rowStyle.columnGap || rowStyle.gap) || 0;
            const visibleChildren = Array.from(row.children)
                .filter(child => window.getComputedStyle(child).display !== "none");
            return visibleChildren.reduce((width, child) => {
                const math = child.matches(".math-block, .problem-expression")
                    ? child.querySelector(".katex, .katex-placeholder")
                    : null;
                const measuredElement = math || child;
                return width + Math.max(
                    measuredElement.scrollWidth || 0,
                    measuredElement.getBoundingClientRect().width
                );
            }, Math.max(0, visibleChildren.length - 1) * gap);
        }

        function fitStepsFontSizeToPanelWidth(preferredSize) {
            if (!leftPanel || !appContainer) {
                return preferredSize;
            }
            const padding = getStepsPanelPadding();
            const availableWidth = Math.max(1, leftPanel.clientWidth - padding.horizontal - 12);
            appContainer.style.setProperty("--steps-font-size", `${preferredSize}px`);
            const rows = getStepSizingRows();
            const widestRow = rows.reduce((width, row) => (
                Math.max(width, measureStepRowNaturalWidth(row))
            ), 0);
            if (!widestRow || widestRow <= availableWidth) {
                return preferredSize;
            }
            return Math.max(8, Math.floor(preferredSize * availableWidth / widestRow * 10) / 10);
        }

        function getTwoRowPanelHeight(fontSize) {
            const rows = getStepSizingRows();
            const relevantRows = rows.slice(-2);
            const fallbackRowHeight = Math.ceil(fontSize * STEPS_LINE_HEIGHT_RATIO);
            const rowsHeight = relevantRows.reduce((height, row) => (
                height + Math.max(fallbackRowHeight, Math.ceil(row.getBoundingClientRect().height))
            ), 0) + Math.max(0, 2 - relevantRows.length) * fallbackRowHeight;
            return Math.ceil(rowsHeight + getStepsPanelPadding().vertical);
        }

        function recalculateResponsiveStepsLayout() {
            if (!appContainer || !leftPanel || leftPanel.hidden) {
                return;
            }
            const sizes = calculateContextualStepsFontSizes();
            const preferredSize = sizes[stepsTextSizePreference] || sizes.medium;
            let fittedSize = fitStepsFontSizeToPanelWidth(preferredSize);
            appContainer.style.setProperty("--steps-font-size", `${fittedSize}px`);

            let twoRowHeight = getTwoRowPanelHeight(fittedSize);
            if (twoRowHeight > getMaximumTopPanelHeight()) {
                fittedSize = Math.max(
                    8,
                    Math.floor(fittedSize * getMaximumTopPanelHeight() / twoRowHeight * 10) / 10
                );
                appContainer.style.setProperty("--steps-font-size", `${fittedSize}px`);
                twoRowHeight = getTwoRowPanelHeight(fittedSize);
            }
            appContainer.style.setProperty("--steps-two-row-height", `${twoRowHeight}px`);
            layoutConventionalPanel(twoRowHeight);
            // Finish geometry and scroll correction in the same pre-paint
            // pass. A second frame exposes the rows at their old offset.
            updateStepPanelScrollSpace();
            if (!stepPanelScrollPending && stepPanelScrollAnimationFrame === null) {
                leftPanel.scrollTop = getStepPanelScrollTarget();
            }
            applyResponsiveMainButtonSize();
        }

        function scheduleStepsFontSizeRecalculation() {
            if (stepsFontRecalculationFrame !== null) {
                cancelAnimationFrame(stepsFontRecalculationFrame);
            }
            stepsFontRecalculationFrame = requestAnimationFrame(() => {
                stepsFontRecalculationFrame = null;
                recalculateResponsiveStepsLayout();
            });
        }

        const handlePanelOrientationChange = () => {
            scheduleResponsiveLayoutRecalculation();
        };



        function cloneExpressionTree(node) {
            return node ? cloneNode(node) : null;
        }

        const BUILDER_HISTORY_LIMIT = 100;

        function cloneBuilderNodeForHistory(node) {
            if (!node) {
                return null;
            }
            const cloned = new ExprNode(
                node.type,
                node.args.map(cloneBuilderNodeForHistory),
                node.value
            );
            cloned.isBuilderPlaceholder = !!node.isBuilderPlaceholder;
            cloned.isBuilderOuter = !!node.isBuilderOuter;
            cloned.isBuilderActive = !!node.isBuilderActive;
            cloned.isBuilderSequence = !!node.isBuilderSequence;
            cloned.isBuilderInverseOpen = !!node.isBuilderInverseOpen;
            cloned.builderOperators = Array.isArray(node.builderOperators) ? node.builderOperators.slice() : [];
            return cloned;
        }

        function cloneBuilderMoveCycle(cycle) {
            if (!cycle || !cycle.root || !cycle.operation) return null;
            return {
                root: cloneBuilderNodeForHistory(cycle.root),
                operation: {
                    path: cycle.operation.path.slice(),
                    index: cycle.operation.index
                }
            };
        }

        function isIntegratedExpressionBuilder(builder = uiState.expressionBuilder) {
            return !!builder && builder.flowVersion >= 3;
        }

        function isDirectNotationExpressionBuilder(builder = uiState.expressionBuilder) {
            return !!builder && builder.flowVersion >= 5;
        }

        function getBuilderUndoSnapshot(builder) {
            if (isIntegratedExpressionBuilder(builder)) {
                return {
                    root: cloneBuilderNodeForHistory(builder.root),
                    currentPath: builder.currentPath.slice(),
                    lastOperation: builder.lastOperation ? {
                        path: builder.lastOperation.path.slice(),
                        index: builder.lastOperation.index
                    } : null,
                    moveCycle: cloneBuilderMoveCycle(builder.moveCycle),
                    recorderActionCount: solutionRecorder?.actions.length,
                    recorderDemoStepCount: solutionRecorder?.demoSteps.length
                };
            }
            return {
                root: cloneBuilderNodeForHistory(builder.root),
                currentPath: builder.currentPath.slice(),
                recorderActionCount: solutionRecorder?.actions.length,
                recorderDemoStepCount: solutionRecorder?.demoSteps.length
            };
        }

        function pushExpressionBuilderUndoState() {
            const builder = uiState.expressionBuilder;
            if (!builder) {
                return;
            }
            if (!Array.isArray(builder.history)) {
                builder.history = [];
            }
            builder.history.push(getBuilderUndoSnapshot(builder));
            if (builder.history.length > BUILDER_HISTORY_LIMIT) {
                builder.history.shift();
            }
        }

        function expressionBuilderIsEmpty(builder = uiState.expressionBuilder) {
            if (!builder || !builder.root) return true;
            if (isIntegratedExpressionBuilder(builder)) {
                if (isDirectNotationExpressionBuilder(builder)) {
                    return builder.currentPath.length === 0 && isBuilderPlaceholder(builder.root);
                }
                return builder.currentPath.length === 0 &&
                    builder.root.isBuilderSequence &&
                    builder.root.args.length === 0 &&
                    builder.root.builderOperators.length === 0;
            }
            return isBuilderPlaceholder(builder.root);
        }

        function undoExpressionBuilderStep() {
            const builder = uiState.expressionBuilder;
            if (!builder || !Array.isArray(builder.history) || !builder.history.length) {
                if (builder && expressionBuilderIsEmpty(builder) && !buildingStartingExpression) {
                    cancelExpressionBuilder();
                    return true;
                }
                return false;
            }
            const snapshot = builder.history.pop();
            if (!buildingStartingExpression && solutionRecorder) {
                solutionRecorder.actions.length = Math.min(solutionRecorder.actions.length, snapshot.recorderActionCount);
                solutionRecorder.demoSteps.length = Math.min(solutionRecorder.demoSteps.length, snapshot.recorderDemoStepCount);
            }
            if (isIntegratedExpressionBuilder(builder)) {
                builder.root = cloneBuilderNodeForHistory(snapshot.root);
                builder.currentPath = Array.isArray(snapshot.currentPath) ? snapshot.currentPath.slice() : [];
                builder.lastOperation = snapshot.lastOperation ? {
                    path: snapshot.lastOperation.path.slice(),
                    index: snapshot.lastOperation.index
                } : null;
                builder.moveCycle = cloneBuilderMoveCycle(snapshot.moveCycle);
                expressionRoot = builder.root;
                clearSelection();
                uiState.message = "";
                refreshExpressionBuilderPreview();
                return true;
            }
            builder.root = snapshot.root;
            builder.currentPath = snapshot.currentPath;
            uiState.message = "";
            refreshExpressionBuilderPreview();
            return true;
        }

        function syncCurrentExpressionRoot() {
            if (uiState.mode === "edit") {
                currentExpressionRoot = expressionRoot;
            }
        }

        function renderCurrentExpressionDisplay() {
            if (uiState && uiState.mode === "inspect") {
                const level = getCurrentLevel();
                const targetText = level && level.steps && level.steps[uiState.inspectStepIndex]
                    ? level.steps[uiState.inspectStepIndex].expression
                    : "";
                const currentText = currentExpressionRoot
                    ? expressionToFullyParenthesizedText(currentExpressionRoot)
                    : (expressionRoot ? expressionToFullyParenthesizedText(expressionRoot) : "");

                drawParenthesizedExpressionSvg(targetText, targetExpressionSvg, targetExpressionCtx);
                drawParenthesizedExpressionSvg(currentText, currentExpressionSvg, currentExpressionCtx);
                return;
            }

            clearParenthesizedExpressionSvg(targetExpressionSvg, targetExpressionCtx);
            clearParenthesizedExpressionSvg(currentExpressionSvg, currentExpressionCtx);
        }

        function getWorkspaceGoalKatex(level, builder) {
            if (!level || level.creative === true) return "";
            if (builder?.tool === "studentInitial") {
                return level.initialKatex || ExplodedAlgebraRenderer.expressionToKatex(builder.mainRoot);
            }

            if (level.compactMoves) {
                return getCurrentDemoStep() ? level.finalKatex || "" : "";
            }
            const targetIndex = uiState.mode === "inspect"
                ? uiState.inspectStepIndex
                : getStepCompletionStates(level).findIndex(isComplete => !isComplete);
            const target = level.steps?.[targetIndex];
            return target
                ? target.beforeKatex || target.afterKatex || target.katex ||
                    ExplodedAlgebraRenderer.expressionToKatex(textToExpression(target.expression))
                : "";
        }

        function getMatchingParenthesisPairs(text) {
            const stack = [];
            const pairs = [];

            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (ch === "(") {
                    stack.push(i);
                } else if (ch === ")") {
                    const openIndex = stack.pop();
                    if (openIndex !== undefined) {
                        pairs.push({ openIndex, closeIndex: i });
                    }
                }
            }

            return pairs;
        }

        function isCompressedPreviewCharacter(ch) {
            return ch !== "(" && ch !== ")";
        }

        function buildCompressedExpressionLayout(ctx, text, startX, baselineY) {
            const visibleChars = [];
            const originalToVisible = new Map();
            let visibleText = "";
            let cursorX = startX;

            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (!isCompressedPreviewCharacter(ch)) {
                    continue;
                }

                const metrics = ctx.measureText(ch);
                const width = metrics.width;
                const ascent = Math.abs(metrics.actualBoundingBoxAscent || 10);
                const descent = Math.abs(metrics.actualBoundingBoxDescent || 4);
                const info = {
                    originalIndex: i,
                    ch,
                    x: cursorX,
                    width,
                    centerX: cursorX + width / 2,
                    centerY: baselineY - ascent + (ascent + descent) / 2
                };

                visibleChars.push(info);
                originalToVisible.set(i, info);
                visibleText += ch;
                cursorX += width;
            }

            return {
                visibleText,
                visibleChars,
                originalToVisible,
                width: cursorX - startX
            };
        }

        function findFirstVisibleCharInsidePair(visibleChars, pair) {
            for (const info of visibleChars) {
                if (info.originalIndex > pair.openIndex && info.originalIndex < pair.closeIndex) {
                    return info;
                }
            }
            return null;
        }

        function findLastVisibleCharInsidePair(visibleChars, pair) {
            for (let i = visibleChars.length - 1; i >= 0; i--) {
                const info = visibleChars[i];
                if (info.originalIndex > pair.openIndex && info.originalIndex < pair.closeIndex) {
                    return info;
                }
            }
            return null;
        }

        function getCompressedParenthesisArcDescriptors(text, compressedLayout, arcBaselineY) {
            const arcs = [];
            const pairs = getMatchingParenthesisPairs(text);

            for (const pair of pairs) {
                const firstVisible = findFirstVisibleCharInsidePair(compressedLayout.visibleChars, pair);
                const lastVisible = findLastVisibleCharInsidePair(compressedLayout.visibleChars, pair);
                if (!firstVisible || !lastVisible) {
                    continue;
                }

                // The literal parenthesis marks are gone, so the grouping arc spans
                // the visible substring that used to be inside that parenthesis pair.
                const startX = firstVisible.x;
                const endX = lastVisible.x + lastVisible.width;
                const radius = (endX - startX) / 2;
                if (!(radius > 0)) {
                    continue;
                }

                arcs.push({
                    startX,
                    endX,
                    centerX: (startX + endX) / 2,
                    centerY: arcBaselineY,
                    radius,
                    openIndex: pair.openIndex,
                    closeIndex: pair.closeIndex
                });
            }

            return arcs;
        }

        function drawCompressedParenthesisSemicircles(ctx, arcs) {
            if (!arcs.length) {
                return;
            }

            ctx.save();
            ctx.strokeStyle = "#000000";
            ctx.lineWidth = 1.2;

            // Draw larger grouping arcs first so smaller local groupings remain readable on top.
            const sortedArcs = arcs.slice().sort((a, b) => b.radius - a.radius);
            for (const arc of sortedArcs) {
                ctx.beginPath();
                // Draw the lower half of the circle so the connector opens upward.
                ctx.arc(arc.centerX, arc.centerY, arc.radius, 0, Math.PI, false);
                ctx.stroke();
            }

            ctx.restore();
        }

        function clearParenthesizedExpressionSvg(svgElement, svgContext) {
            if (!svgElement || !svgContext) {
                return;
            }

            setSvgSize(svgElement, 1, 1);
            svgContext.clearRect(0, 0, 1, 1);
        }

        function drawParenthesizedExpressionSvg(text, svgElement, svgContext) {
            if (!svgElement || !svgContext) {
                return;
            }

            const font = "16px Verdana, Arial, Helvetica, sans-serif";
            const paddingX = 10;
            const paddingY = 8;
            const expressionBaseline = paddingY + 16;
            const arcBaseline = expressionBaseline + 12;
            const parentWidth = svgElement.parentElement
                ? svgElement.parentElement.clientWidth
                : 0;

            svgContext.font = font;
            svgContext.textAlign = "left";
            svgContext.textBaseline = "alphabetic";

            const compressedLayout = buildCompressedExpressionLayout(
                svgContext,
                text,
                paddingX,
                expressionBaseline
            );
            const arcs = getCompressedParenthesisArcDescriptors(text, compressedLayout, arcBaseline);

            let maxArcBottom = arcBaseline + paddingY;
            for (const arc of arcs) {
                maxArcBottom = Math.max(maxArcBottom, arc.centerY + arc.radius + paddingY);
            }

            const cssWidth = Math.max(1, Math.ceil(Math.max(compressedLayout.width + paddingX * 2, parentWidth)));
            const cssHeight = Math.max(1, Math.ceil(maxArcBottom + 2));

            setSvgSize(svgElement, cssWidth, cssHeight);
            svgContext.clearRect(0, 0, cssWidth, cssHeight);
            svgContext.font = font;
            svgContext.textAlign = "left";
            svgContext.textBaseline = "alphabetic";

            const redrawnCompressedLayout = buildCompressedExpressionLayout(
                svgContext,
                text,
                paddingX,
                expressionBaseline
            );
            const redrawnArcs = getCompressedParenthesisArcDescriptors(text, redrawnCompressedLayout, arcBaseline);

            svgContext.fillStyle = "#000000";
            svgContext.fillText(redrawnCompressedLayout.visibleText, paddingX, expressionBaseline);
            drawCompressedParenthesisSemicircles(svgContext, redrawnArcs);
        }

        function enterInspectMode(stepIndex) {
            if (STEP_PREVIEW_COMPARISON_DISABLED_FOR_NOW) {
                return;
            }

            const level = getCurrentLevel();
            if (!level || !level.steps || !level.steps[stepIndex]) {
                return;
            }

            currentExpressionRoot = cloneExpressionTree(currentExpressionRoot || expressionRoot);
            expressionRoot = currentExpressionRoot;

            uiState.mode = "inspect";
            uiState.inspectStepIndex = stepIndex;
            document.body.classList.add("inspect-mode");

            clearSelection();
            clearInteraction();
            hideFloatingMenu();

            if (inspectExitButton) {
                inspectExitButton.classList.add("hidden");
            }

            layoutExpression(expressionRoot);
            renderCurrentExpressionDisplay();
            renderLevelInfo(currentLevelIndex);
            drawExpression();
        }

        function exitInspectMode() {
            if (uiState.mode !== "inspect") {
                return;
            }

            expressionRoot = currentExpressionRoot || expressionRoot;
            expressionRoot = normalizeExpressionTree(expressionRoot);
            currentExpressionRoot = expressionRoot;
            inspectSavedExpressionRoot = null;

            uiState.mode = "edit";
            uiState.inspectStepIndex = -1;
            document.body.classList.remove("inspect-mode");

            clearSelection();
            clearInteraction();
            hideFloatingMenu();

            if (inspectExitButton) {
                inspectExitButton.classList.add("hidden");
            }

            layoutExpression(expressionRoot);
            renderCurrentExpressionDisplay();
            renderLevelInfo(currentLevelIndex);
            refreshStatus();
            drawExpression();
        }

        function renderLeftPanelMath() {
            const placeholders = leftPanel.querySelectorAll(".katex-placeholder");
            if (!window.katex) {
                placeholders.forEach(node => {
                    const expr = node.getAttribute("data-expr") || "";
                    node.textContent = expr;
                });
                return;
            }

            placeholders.forEach(node => {
                const expr = node.getAttribute("data-expr") || "";
                node.innerHTML = "";
                katex.render(expr, node, {
                    throwOnError: false,
                    displayMode: false
                });
            });
        }

        const FLOATING_PALETTE_STORAGE_KEY = "explodedAlgebraFixedPaletteV3";
        const CONVENTIONAL_PANEL_STORAGE_KEY = "explodedAlgebraConventionalPanelV1";
        let topPanelResizeState = null;
        let conventionalPanelPreference;
        let conventionalPanelDefaultHeight = null;
        let floatingPalettePreference;
        let floatingPaletteInteraction = null;
        // Capture the starting box at 100% zoom, not its changing live width.
        let initialWorkspaceBoxWidth = null;
        let floatingPaletteSafeArea = { top: 0, right: 0, left: 0 };

        function getViewportHeight() {
            return window.visualViewport && window.visualViewport.height
                ? window.visualViewport.height
                : window.innerHeight;
        }

        function getViewportWidth() {
            return window.visualViewport && window.visualViewport.width
                ? window.visualViewport.width
                : window.innerWidth;
        }

        function updatePanelResizeHandleOrientation() {
            if (!topPanelResizeHandle) {
                return;
            }
            topPanelResizeHandle.setAttribute("aria-label", "Resize conventional notation from lower left");
            layoutConventionalPanel();
        }

        function refreshFloatingPaletteSafeArea() {
            const probe = document.createElement("div");
            probe.style.cssText = [
                "position:fixed",
                "visibility:hidden",
                "pointer-events:none",
                "padding-top:env(safe-area-inset-top, 0px)",
                "padding-right:env(safe-area-inset-right, 0px)",
                "padding-left:env(safe-area-inset-left, 0px)"
            ].join(";");
            document.body.appendChild(probe);
            const style = window.getComputedStyle(probe);
            floatingPaletteSafeArea = {
                top: parseFloat(style.paddingTop) || 0,
                right: parseFloat(style.paddingRight) || 0,
                left: parseFloat(style.paddingLeft) || 0
            };
            probe.remove();
        }

        function isPortraitPhoneViewport(width = getViewportWidth(), height = getViewportHeight()) {
            return width <= 600 && height > width;
        }

        function getWorkspaceViewportOrigin() {
            const viewport = window.visualViewport;
            return {
                left: (viewport?.offsetLeft ?? 0) + floatingPaletteSafeArea.left,
                top: (viewport?.offsetTop ?? 0) + floatingPaletteSafeArea.top
            };
        }

        function getFloatingPaletteViewportBounds() {
            const viewport = window.visualViewport;
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const safetyMargin = rootFontSize * 0.65;
            const viewportLeft = viewport ? viewport.offsetLeft : 0;
            const viewportTop = viewport ? viewport.offsetTop : 0;
            const viewportWidth = viewport && viewport.width ? viewport.width : window.innerWidth;
            const viewportHeight = viewport && viewport.height ? viewport.height : window.innerHeight;
            const safeLeft = Math.min(floatingPaletteSafeArea.left, Math.max(0, viewportWidth - 1));
            const safeRight = Math.min(floatingPaletteSafeArea.right, Math.max(0, viewportWidth - safeLeft - 1));
            const safeTop = Math.min(floatingPaletteSafeArea.top, Math.max(0, viewportHeight - 1));
            const horizontalMargin = isPortraitPhoneViewport(viewportWidth, viewportHeight) ? 0
                : Math.min(safetyMargin, Math.max(0, (viewportWidth - safeLeft - safeRight - 1) / 2));
            const verticalMargin = Math.min(safetyMargin, Math.max(0, viewportHeight - safeTop - 1));
            const top = viewportTop + safeTop + verticalMargin;
            return {
                left: viewportLeft + safeLeft + horizontalMargin,
                top,
                right: viewportLeft + viewportWidth - safeRight - horizontalMargin,
                bottom: viewportTop + viewportHeight
            };
        }

        function getFloatingPaletteLimits(bounds = getFloatingPaletteViewportBounds()) {
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const style = window.getComputedStyle(bottomControlsPanel);
            const columns = Number(style.getPropertyValue("--palette-columns"));
            const rows = Number(style.getPropertyValue("--palette-rows"));
            const gridRatio = (columns + 2) / rows;
            const heightAvailable = Math.max(1, bounds.bottom - bounds.top - rootFontSize * 0.75);
            const maximumWidth = Math.max(1, Math.min(bounds.right - bounds.left, heightAvailable * gridRatio));
            // Both control modes share the same default cell size, even in a
            // short viewport where the four-row builder is the limiting case.
            const maximumDefaultWidth = Math.max(1, Math.min(bounds.right - bounds.left,
                heightAvailable * (columns + 2) / Math.max(rows, 4)));
            const matchingWidth = parseFontSize(SETTINGS.textFont) / PALETTE_DIGIT_CELL_RATIO * (columns + 2);
            const defaultWidth = Math.min(maximumDefaultWidth,
                isPortraitPhoneViewport() ? bounds.right - bounds.left : matchingWidth);
            return {
                gridRatio,
                minimumWidth: Math.min(defaultWidth, rootFontSize * 2.5 * columns),
                maximumWidth,
                defaultWidth
            };
        }

        function getConventionalPanelLimits(bounds = getFloatingPaletteViewportBounds()) {
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const maximumWidth = Math.max(1, bounds.right - bounds.left);
            const maximumHeight = Math.max(1, bounds.bottom - bounds.top);
            const preferredHeight = conventionalPanelDefaultHeight || rootFontSize * 7;
            return {
                minimumWidth: Math.min(maximumWidth, rootFontSize * 18),
                minimumHeight: Math.min(maximumHeight, rootFontSize * 4),
                maximumWidth,
                maximumHeight,
                defaultWidth: Math.min(maximumWidth, rootFontSize * 32),
                defaultHeight: Math.min(maximumHeight, Math.max(rootFontSize * 4, preferredHeight))
            };
        }

        function loadSizePreference(storageKey, requiresHeight = true) {
            try {
                const parsed = JSON.parse(window.localStorage.getItem(storageKey));
                if (!parsed || parsed.version !== 1 || !Number.isFinite(parsed.widthRem) ||
                    (requiresHeight && !Number.isFinite(parsed.heightRem))) {
                    return null;
                }
                return {
                    widthRem: parsed.widthRem,
                    heightRem: parsed.heightRem,
                    rightRem: Number.isFinite(parsed.rightRem) ? Math.max(0, parsed.rightRem) : 0,
                    bottomRem: Number.isFinite(parsed.bottomRem) ? Math.max(0, parsed.bottomRem) : 0
                };
            } catch (error) {
                return null;
            }
        }

        function saveSizePreference(storageKey, preference) {
            try {
                window.localStorage.setItem(storageKey, JSON.stringify({ version: 1, ...preference }));
            } catch (error) {}
        }

        function setConventionalPanelSize(width, height, rememberUserChoice = false, bounds = getFloatingPaletteViewportBounds()) {
            if (!leftPanel || !topPanelResizeHandle) {
                return;
            }
            const limits = getConventionalPanelLimits(bounds);
            const clampedWidth = Math.max(limits.minimumWidth, Math.min(Number(width) || limits.defaultWidth, limits.maximumWidth));
            const clampedHeight = Math.max(limits.minimumHeight, Math.min(Number(height) || limits.defaultHeight, limits.maximumHeight));
            const left = bounds.right - clampedWidth;
            const top = bounds.top;
            leftPanel.style.left = `${left}px`;
            leftPanel.style.top = `${top}px`;
            leftPanel.style.right = "auto";
            leftPanel.style.bottom = "auto";
            leftPanel.style.width = `${clampedWidth}px`;
            leftPanel.style.height = `${clampedHeight}px`;
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const handleSize = Math.min(rootFontSize * 1.65, clampedWidth, clampedHeight);
            topPanelResizeHandle.style.left = `${left}px`;
            topPanelResizeHandle.style.top = `${top + clampedHeight - handleSize}px`;
            if (rememberUserChoice) {
                conventionalPanelPreference = {
                    widthRem: clampedWidth / rootFontSize,
                    heightRem: clampedHeight / rootFontSize
                };
                saveSizePreference(CONVENTIONAL_PANEL_STORAGE_KEY, conventionalPanelPreference);
            }
            if (!workspaceViewManuallyPanned) {
                resetWorkspacePanToDefault();
            }
        }

        function layoutConventionalPanel(defaultHeight = null) {
            if (!leftPanel || !topPanelResizeHandle) {
                return;
            }
            if (Number.isFinite(defaultHeight) && defaultHeight > 0) {
                conventionalPanelDefaultHeight = defaultHeight;
            }
            refreshFloatingPaletteSafeArea();
            const bounds = getFloatingPaletteViewportBounds();
            const limits = getConventionalPanelLimits(bounds);
            if (conventionalPanelPreference === undefined) {
                conventionalPanelPreference = loadSizePreference(CONVENTIONAL_PANEL_STORAGE_KEY);
            }
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            setConventionalPanelSize(
                conventionalPanelPreference ? conventionalPanelPreference.widthRem * rootFontSize : limits.defaultWidth,
                conventionalPanelPreference ? conventionalPanelPreference.heightRem * rootFontSize : limits.defaultHeight,
                false,
                bounds
            );
        }

        function getMaximumTopPanelHeight() {
            return getConventionalPanelLimits().maximumHeight;
        }

        function loadFloatingPalettePreference() {
            return loadSizePreference(FLOATING_PALETTE_STORAGE_KEY, false);
        }

        function setFloatingPaletteRect(rect, bounds, limits) {
            if (!bottomControlsPanel) {
                return;
            }
            const width = Math.max(limits.minimumWidth, Math.min(
                rect.width ?? limits.defaultWidth,
                limits.maximumWidth
            ));
            const requestedLeft = rect.left ?? (rect.right ?? bounds.right) - width;
            const left = Math.max(bounds.left, Math.min(requestedLeft, bounds.right - width));
            const height = width / limits.gridRatio;
            const top = bounds.bottom - height;
            bottomControlsPanel.style.left = `${left}px`;
            bottomControlsPanel.style.top = `${top}px`;
            bottomControlsPanel.style.right = "auto";
            bottomControlsPanel.style.bottom = "auto";
            bottomControlsPanel.style.width = `${width}px`;
            document.body.style.setProperty("--palette-top", `${top}px`);
            applyResponsiveMainButtonSize();
            positionNextWorkspaceRewrite();
            if (workspaceUtilityMenuToggle?.getAttribute("aria-expanded") === "true") {
                positionWorkspaceUtilityMenu();
            }
        }

        function rememberFloatingPalettePreference() {
            if (!bottomControlsPanel) {
                return;
            }
            const rect = bottomControlsPanel.getBoundingClientRect();
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            floatingPalettePreference = {
                widthRem: rect.width / rootFontSize,
                rightRem: Math.max(0, getFloatingPaletteViewportBounds().right - rect.right) / rootFontSize,
                bottomRem: 0
            };
            saveSizePreference(FLOATING_PALETTE_STORAGE_KEY, floatingPalettePreference);
        }

        function layoutFloatingPalette() {
            if (!bottomControlsPanel) {
                return;
            }
            refreshFloatingPaletteSafeArea();
            const bounds = getFloatingPaletteViewportBounds();
            const limits = getFloatingPaletteLimits(bounds);
            if (floatingPalettePreference === undefined) {
                floatingPalettePreference = loadFloatingPalettePreference();
            }
            const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
            const width = floatingPalettePreference
                ? floatingPalettePreference.widthRem * rootFontSize
                : limits.defaultWidth;
            setFloatingPaletteRect({
                ...(floatingPalettePreference
                    ? { right: bounds.right - floatingPalettePreference.rightRem * rootFontSize }
                    : { left: isPortraitPhoneViewport() ? bounds.left
                        : getWorkspaceViewportOrigin().left + (initialWorkspaceBoxWidth ?? 0) }),
                width
            }, bounds, limits);
        }


        function renderProbeMath(probe) {
            probe.querySelectorAll(".katex-placeholder").forEach(node => {
                const expr = node.getAttribute("data-expr") || "";
                if (!window.katex) {
                    node.textContent = expr;
                    return;
                }
                katex.render(expr, node, { throwOnError: false, displayMode: false });
            });
        }

        function buildTopPanelHeightProbe(level) {
            const probe = document.createElement("div");
            probe.className = "top-panel-height-probe";

            const firstStep = level.steps && level.steps[0] ? level.steps[0] : null;
            const initialKatex = level.initialKatex || (
                firstStep
                    ? firstStep.afterKatex || firstStep.katex || firstStep.beforeKatex || level.startExpression
                    : level.startExpression
            );
            probe.insertAdjacentHTML("beforeend", `
                <section class="solution-column problem-statement">
                    <div class="solution-step problem-step-card completed-step">
                        <div class="problem-expression"><div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(initialKatex)}"></span></div></div>
                        <span class="completed-step-check">✓</span>
                    </div>
                </section>
            `);

            const stepsToMeasure = level.steps || [];
            stepsToMeasure.forEach(step => {
                const expressions = uniqueToolKeys([
                    step.beforeKatex || "",
                    step.afterKatex || step.katex || step.expression || ""
                ].filter(Boolean));
                expressions.forEach(expression => {
                    probe.insertAdjacentHTML("beforeend", `
                        <div class="solution-column step-column">
                            <div class="solution-step completed-step">
                                <div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(expression)}"></span></div>
                                <span class="completed-step-check">✓</span>
                            </div>
                        </div>
                    `);
                });
            });

            const actionProbe = document.createElement("div");
            actionProbe.className = "panel-tool-menu";
            actionProbe.innerHTML = buildIntentCategoryMenuHtml();
            probe.appendChild(actionProbe);

            return probe;
        }

        function updateTopPanelHeight(level = getCurrentLevel(), minimumTwoRowHeight = null) {
            if (!appContainer || !leftPanel || leftPanel.hidden || !level) {
                return;
            }
            const twoRowHeight = Number(minimumTwoRowHeight) || getTwoRowPanelHeight(
                parseFloat(window.getComputedStyle(appContainer).getPropertyValue("--steps-font-size")) || 15
            );
            layoutConventionalPanel(twoRowHeight);
        }

        function scheduleTopPanelHeightUpdate() {
            // Font fitting already computes the final panel height. Running
            // another height writer afterward briefly overrides that result
            // and triggers another resize/font-fitting cycle.
            scheduleStepsFontSizeRecalculation();
        }

        function installTopPanelResizing() {
            if (!topPanelResizeHandle || !leftPanel) {
                return;
            }

            const finishResize = event => {
                if (!topPanelResizeState || (event && event.pointerId !== topPanelResizeState.pointerId)) {
                    return;
                }
                topPanelResizeState = null;
                scheduleStepsFontSizeRecalculation();
            };

            topPanelResizeHandle.addEventListener("pointerdown", event => {
                if (event.pointerType === "mouse" && event.button !== 0) {
                    return;
                }
                const panelBounds = leftPanel.getBoundingClientRect();
                topPanelResizeState = {
                    pointerId: event.pointerId,
                    startX: event.clientX,
                    startY: event.clientY,
                    width: panelBounds.width,
                    height: panelBounds.height,
                    bounds: getFloatingPaletteViewportBounds()
                };
                if (topPanelResizeHandle.setPointerCapture) {
                    topPanelResizeHandle.setPointerCapture(event.pointerId);
                }
                event.preventDefault();
            });
            topPanelResizeHandle.addEventListener("pointermove", event => {
                if (!topPanelResizeState || event.pointerId !== topPanelResizeState.pointerId) {
                    return;
                }
                setConventionalPanelSize(
                    topPanelResizeState.width - (event.clientX - topPanelResizeState.startX),
                    topPanelResizeState.height + (event.clientY - topPanelResizeState.startY),
                    true,
                    topPanelResizeState.bounds
                );
                event.preventDefault();
            });
            topPanelResizeHandle.addEventListener("pointerup", finishResize);
            topPanelResizeHandle.addEventListener("pointercancel", finishResize);
            topPanelResizeHandle.addEventListener("lostpointercapture", finishResize);
            topPanelResizeHandle.addEventListener("keydown", event => {
                const offsets = {
                    ArrowLeft: [1, 0],
                    ArrowRight: [-1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1]
                };
                if (!offsets[event.key]) {
                    return;
                }
                const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
                const step = event.shiftKey ? rootFontSize : rootFontSize * 0.5;
                const rect = leftPanel.getBoundingClientRect();
                setConventionalPanelSize(
                    rect.width + offsets[event.key][0] * step,
                    rect.height + offsets[event.key][1] * step,
                    true
                );
                scheduleStepsFontSizeRecalculation();
                event.preventDefault();
            });
        }

        function adjustFloatingPalette(action, offsetX, startRect, bounds) {
            const limits = getFloatingPaletteLimits(bounds);
            const resizeLeft = action === "resize-left";
            const availableWidth = resizeLeft ? startRect.right - bounds.left : bounds.right - startRect.left;
            const requestedWidth = startRect.width + (resizeLeft ? -offsetX : offsetX);
            const width = Math.min(requestedWidth, availableWidth);
            setFloatingPaletteRect({ ...(resizeLeft ? { right: startRect.right } : { left: startRect.left }),
                width }, bounds, limits);
        }

        function installFloatingPaletteInteractions() {
            if (!bottomControlsPanel) return;

            const finishInteraction = event => {
                if (floatingPaletteInteraction?.pointerId !== event.pointerId) return;
                floatingPaletteInteraction = null;
                delete bottomControlsPanel.dataset.paletteInteraction;
                rememberFloatingPalettePreference();
            };

            bottomControlsPanel.querySelectorAll("[data-palette-handle]").forEach(handle => {
                const action = handle.dataset.paletteHandle;
                handle.addEventListener("pointerdown", event => {
                    if (floatingPaletteInteraction || (event.pointerType === "mouse" && event.button !== 0)) return;
                    floatingPaletteInteraction = {
                        pointerId: event.pointerId,
                        startX: event.clientX,
                        startRect: bottomControlsPanel.getBoundingClientRect(),
                        bounds: getFloatingPaletteViewportBounds()
                    };
                    bottomControlsPanel.dataset.paletteInteraction = action;
                    handle.setPointerCapture(event.pointerId);
                    event.preventDefault();
                });

                handle.addEventListener("pointermove", event => {
                    const interaction = floatingPaletteInteraction;
                    if (interaction?.pointerId !== event.pointerId) return;
                    adjustFloatingPalette(action, event.clientX - interaction.startX, interaction.startRect, interaction.bounds);
                    event.preventDefault();
                });

                handle.addEventListener("pointerup", finishInteraction);
                handle.addEventListener("pointercancel", finishInteraction);
                handle.addEventListener("lostpointercapture", finishInteraction);
                handle.addEventListener("keydown", event => {
                    const offsets = { ArrowLeft: -1, ArrowRight: 1 };
                    if (!offsets[event.key]) return;
                    const rootFontSize = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
                    const step = event.shiftKey ? rootFontSize : rootFontSize * 0.5;
                    adjustFloatingPalette(action, offsets[event.key] * step,
                        bottomControlsPanel.getBoundingClientRect(), getFloatingPaletteViewportBounds());
                    rememberFloatingPalettePreference();
                    event.preventDefault();
                });
            });
        }

        function isDemoOnlyLevel(level) {
            if (!level) {
                return false;
            }
            return level.kind === "demoOnly" || level.type === "demoOnly" || level.mode === "demoOnly";
        }

        function clonePlainData(value) {
            return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
        }

        function hasGuidedMode(level) {
            const initialActions = level?.initialBuilderActions;
            const steps = level?.demo?.steps;
            return level?.compactMoves === true || (Array.isArray(initialActions) && initialActions.some(step => step && step.type !== "view")) ||
                (Array.isArray(steps) && steps.some(step => step && step.type !== "view"));
        }

        function isInteractiveLevel(level) {
            return !!level && !isDemoOnlyLevel(level);
        }

        function getExpressionTextForTrace() {
            const builder = uiState.expressionBuilder;
            if (isIntegratedExpressionBuilder(builder) && builder.mainRoot) {
                return expressionToFullyParenthesizedText(builder.mainRoot);
            }
            return expressionRoot ? expressionToFullyParenthesizedText(expressionRoot) : "";
        }

        function makeLevelDefinitionForExport(level) {
            const copy = clonePlainData(level || {});
            if (!copy) {
                return {};
            }
            delete copy.demo;
            delete copy.sourceLevel;
            delete copy.recordedActions;
            delete copy.completedAt;
            delete copy.createdAt;
            delete copy.description;
            delete copy.instructions;
            delete copy.numericalRewrite;
            delete copy.evaluationLevel;
            delete copy.arithmeticLevel;
            delete copy.arithmeticInputLevel;
            delete copy.arithmeticOutputLevel;
            delete copy.includeUndoActions;
            delete copy.moveHistory;
            delete copy.numericalRewriteMode;
            delete copy.prescribedNumericalRewrites;
            copy.format = copy.format || "exploded-algebra-level";
            copy.formatVersion = copy.formatVersion || 1;
            copy.kind = "interactive";
            return copy;
        }

        function formatCompletionIdStamp(date) {
            return date.toISOString()
                .replace(/\.\d{3}Z$/, "Z")
                .replace(/[^0-9A-Za-z]+/g, "-")
                .replace(/^-+|-+$/g, "")
                .toLowerCase();
        }

        function formatCompletionTitleStamp(date) {
            try {
                return date.toLocaleString();
            } catch (err) {
                return date.toISOString();
            }
        }

        function resetSolutionRecorderForCurrentLevel() {
            const level = getCurrentLevel();
            completionExportReadyForRun = false;
            completionExportCompletedAtDate = null;
            if (!isInteractiveLevel(level)) {
                solutionRecorder = null;
                return;
            }
            solutionRecorder = {
                format: "exploded-algebra-solution-trace-v4",
                createdAt: new Date().toISOString(),
                levelId: level.id || "",
                levelTitle: level.title || "",
                startExpression: level.startExpression || "",
                actions: [],
                demoSteps: []
            };
        }

        function captureExpressionUndoState() {
            return {
                root: cloneExpressionTree(expressionRoot),
                numericalRewriteIndex,
                rewriteOrder: getCurrentLevel()?.playbackData ? clonePlainData(getCurrentLevel().playbackData.r) : null,
                completedSteps: Array.isArray(completedSteps) ? completedSteps.slice() : [],
                recorderActionCount: solutionRecorder && Array.isArray(solutionRecorder.actions)
                    ? solutionRecorder.actions.length
                    : 0,
                recorderDemoStepCount: solutionRecorder && Array.isArray(solutionRecorder.demoSteps)
                    ? solutionRecorder.demoSteps.length
                    : 0,
                completionExportReadyForRun,
                completionExportCompletedAt: completionExportCompletedAtDate
                    ? completionExportCompletedAtDate.toISOString()
                    : null
            };
        }

        function captureSelectionUndoState() {
            return {
                ...captureExpressionUndoState(),
                selectionBefore: selection.node ? {
                    path: findPathToNode(expressionRoot, selection.node),
                    firstPart: selection.firstPart,
                    lastPart: selection.lastPart,
                    clicks: clonePlainData(selection.clicks || []),
                    recorded: uiState.selectionRecorded
                } : null
            };
        }

        function rememberSelectionChangeForUndo(snapshot) {
            if (!snapshot) return;
            expressionUndoHistory.push(snapshot);
            stableExpressionState = captureSelectionUndoState();
            updateWorkspaceToolbar();
        }

        function captureInitialBuilderUndoState(builder) {
            const copyHistoryEntry = entry => ({
                ...entry,
                root: cloneBuilderNodeForHistory(entry.root),
                currentPath: entry.currentPath.slice(),
                lastOperation: entry.lastOperation ? clonePlainData(entry.lastOperation) : null,
                moveCycle: cloneBuilderMoveCycle(entry.moveCycle)
            });
            return {
                ...captureExpressionUndoState(),
                level: clonePlainData(getCurrentLevel()),
                initialBuilder: {
                    ...builder,
                    ...getBuilderUndoSnapshot(builder),
                    mainRoot: cloneExpressionTree(builder.mainRoot),
                    originalRoot: cloneExpressionTree(builder.originalRoot),
                    originalSelectedNode: cloneExpressionTree(builder.originalSelectedNode),
                    initialActions: clonePlainData(builder.initialActions || []),
                    history: builder.history.map(copyHistoryEntry)
                }
            };
        }

        function resetExpressionUndoHistory() {
            expressionUndoHistory = [];
            stableExpressionState = null;
            updateWorkspaceToolbar();
        }

        function rememberExpressionChangeForUndo() {
            if (!expressionRoot) {
                return false;
            }
            if (!stableExpressionState || !stableExpressionState.root) {
                stableExpressionState = captureExpressionUndoState();
                return false;
            }
            if (sameExpression(stableExpressionState.root, expressionRoot)) {
                return false;
            }
            expressionUndoHistory.push(stableExpressionState);
            const completedAction = solutionRecorder?.actions.at(-1);
            // Builder submissions record their resulting expression after finishing.
            if (completedAction && uiState.stage !== "builder") {
                completedAction.completedExpression = getExpressionTextForTrace();
            }
            return true;
        }

        function saveStableExpressionState(changed) {
            if (changed || !stableExpressionState) {
                stableExpressionState = captureExpressionUndoState();
            }
            updateWorkspaceToolbar();
        }

        function undoExpressionStep() {
            if (isDemoModeActive() && getCurrentDemoStep()?.type !== "undo") return undoGuidedAction();
            const guidedUndoPoint = captureGuidedUndoPoint();
            if (!expressionUndoHistory.length || !isDemoUndoAllowed()) {
                updateWorkspaceToolbar();
                return false;
            }
            const replayingGuidedUndo = isDemoModeActive();
            const guidedUndoStepIndex = demoStepIndex;
            const snapshot = expressionUndoHistory.pop();
            recordSessionStep({ type: "undo" });
            numericalRewriteIndex = snapshot.numericalRewriteIndex ?? 0;
            if (snapshot.rewriteOrder && getCurrentLevel()?.playbackData) {
                getCurrentLevel().playbackData.r = clonePlainData(snapshot.rewriteOrder);
                prescribedGuide = makePrescribedNumericalGuide(getCurrentLevel());
                workspaceRewriteLists = null;
            }
            resetGuidedCelebration();
            expressionRoot = cloneExpressionTree(snapshot.root);
            currentExpressionRoot = expressionRoot;
            completedSteps = Array.isArray(snapshot.completedSteps) ? snapshot.completedSteps.slice() : [];
            if (replayingGuidedUndo) {
                const steps = getCurrentDemoSteps();
                demoStepIndex = Math.min(guidedUndoStepIndex + 1, steps.length);
                refreshDemoBodyClass();
            }
            completionExportReadyForRun = !!snapshot.completionExportReadyForRun;
            completionExportCompletedAtDate = snapshot.completionExportCompletedAt
                ? new Date(snapshot.completionExportCompletedAt)
                : null;
            inspectSavedExpressionRoot = null;
            uiState.mode = "edit";
            uiState.inspectStepIndex = -1;
            document.body.classList.remove("inspect-mode");
            if (inspectExitButton) {
                inspectExitButton.classList.add("hidden");
            }
            clearSelection();
            clearInteraction();
            if (solutionRecorder) {
                solutionRecorder.actions.length = Math.min(solutionRecorder.actions.length, snapshot.recorderActionCount);
                solutionRecorder.demoSteps.length = Math.min(solutionRecorder.demoSteps.length, snapshot.recorderDemoStepCount);
            }
            if (snapshot.initialBuilder) {
                LEVELS[currentLevelIndex] = snapshot.level;
                buildingStartingExpression = true;
                uiState.expressionBuilder = snapshot.initialBuilder;
                uiState.activeTool = "studentInitial";
                uiState.stage = "builder";
                expressionRoot = uiState.expressionBuilder.root;
                currentExpressionRoot = expressionRoot;
                if (!isDemoModeActive()) demoStepIndex = 0;
                resetSolutionRecorderForCurrentLevel();
                stableExpressionState = null;
                refreshDemoBodyClass();
                refreshExpressionBuilderPreview();
                updateExerciseMenu(getCurrentLevel());
                return true;
            }
            if (snapshot.selectionBefore) {
                const previous = snapshot.selectionBefore;
                const node = nodeAtPath(expressionRoot, previous.path);
                if (node && applySelectionTarget({ node, firstPart: previous.firstPart, lastPart: previous.lastPart })) {
                    selection.clicks = clonePlainData(previous.clicks);
                    uiState.selectionRecorded = previous.recorded;
                }
            }
            layoutExpression(expressionRoot);
            renderLevelInfo(currentLevelIndex);
            renderCurrentExpressionDisplay();
            refreshStatus();
            stableExpressionState = captureSelectionUndoState();
            rememberGuidedUndoPoint(guidedUndoPoint);
            renderToolArea();
            drawExpression();
            return true;
        }

        function recordSolutionAction(action, demoStep) {
            const level = getCurrentLevel();
            if (buildingStartingExpression || !solutionRecorder || !isInteractiveLevel(level)) {
                return;
            }
            const actionCopy = clonePlainData(action || {});
            if (actionCopy) {
                actionCopy.index = solutionRecorder.actions.length;
                solutionRecorder.actions.push(actionCopy);
            }
            if (demoStep) {
                solutionRecorder.demoSteps.push(clonePlainData(demoStep));
            }
        }

        function recordCurrentSelectionForSolution() {
            const selectedExpression = cloneSelectedRangeNode();
            if (!selectedExpression || !selection.node || selection.status !== "yes" || uiState.selectionRecorded) {
                return;
            }
            const expression = expressionToFullyParenthesizedText(selectedExpression);
            const selectionPath = findPathToNode(expressionRoot, selection.node);
            const selectionLocation = selectionPath
                ? {
                    path: selectionPath.slice(),
                    firstPart: selection.firstPart,
                    lastPart: selection.lastPart,
                    clicks: clonePlainData(selection.clicks || [])
                }
                : {};
            recordSolutionAction({
                type: "select",
                expression,
                selectedType: selectedExpression.type,
                ...selectionLocation,
                beforeExpression: getExpressionTextForTrace()
            }, {
                type: "select",
                expression,
                ...selectionLocation
            });
            uiState.selectionRecorded = true;
        }

        function recordToolForSolution(toolName, beforeExpression) {
            recordSessionStep({ type: "tool", tool: toolName });
            recordSolutionAction({
                type: "tool",
                tool: toolName,
                beforeExpression: beforeExpression || getExpressionTextForTrace(),
                afterExpression: getExpressionTextForTrace()
            }, {
                type: "tool",
                tool: toolName
            });
        }

        function recordActionForSolution(action, value, beforeExpression) {
            const step = { type: "action", action };
            if (value !== undefined && value !== null && value !== "") {
                step.value = String(value);
            }
            if (uiState.inputText) step.input = uiState.inputText;
            recordSessionStep(step);
            recordSolutionAction({
                ...step,
                beforeExpression: beforeExpression || getExpressionTextForTrace(),
                afterExpression: getExpressionTextForTrace()
            }, step);
        }

        function recordBuilderForSolution(action, value, beforeExpression, flowVersion = null, numericalRewrite = null) {
            const step = { type: "builder", action };
            if (value !== undefined && value !== null && value !== "") {
                step.value = String(value);
            }
            if (Number.isInteger(flowVersion)) {
                step.flowVersion = flowVersion;
            }
            recordSolutionAction({
                ...step,
                beforeExpression: beforeExpression || getExpressionTextForTrace(),
                afterExpression: getExpressionTextForTrace(),
                ...(numericalRewrite && { numericalRewrite })
            }, step);
        }

        function captureGuidedUndoPoint() {
            return isDemoModeActive() && !restoringGuidedUndo ? {
                building: buildingStartingExpression,
                step: demoStepIndex,
                click: demoSelectionClickIndex,
                selectionClicks: clonePlainData(selection.clicks || []),
                selectionState: selection.node ? { path: findPathToNode(expressionRoot, selection.node),
                    firstPart: selection.firstPart, lastPart: selection.lastPart } : null
            } : null;
        }

        function rememberGuidedUndoPoint(point) {
            if (!point || restoringGuidedUndo) return;
            guidedUndoHistory.push(point);
            updateWorkspaceToolbar();
        }

        function guidedProgressMatches(point) {
            return buildingStartingExpression === point.building && demoStepIndex === point.step &&
                demoSelectionClickIndex === point.click;
        }

        function replayGuidedActionForUndo(point) {
            const step = getCurrentDemoStep();
            if (!step) return false;
            if (step.type === "select") {
                // Partial selections must follow this learner's taps, which may differ
                // from the recording's original route to the same region.
                const click = point && point.building === buildingStartingExpression && point.step === demoStepIndex
                    ? point.selectionClicks?.[demoSelectionClickIndex] : null;
                const target = click ? { ...click, node: nodeAtPath(expressionRoot, click.path) } : findDemoSelectionTarget(step);
                if (!click && selection.node) clearSelection();
                return !!target && selectWorkspaceTarget(target);
            }
            if (step.type === "clear") return cancelCurrentWorkspaceSelection();
            if (step.type === "builder") return performBuilderAction(step.action, step.value || "");
            if (step.type === "tool") {
                activateTool(step.tool);
                return true;
            }
            if (step.type === "commuteChoice") return recordCommutePermutationChoice(getDemoCommuteChoiceAbsoluteIndex(step));
            if (step.type === "undo") return undoExpressionStep();
            if (step.type === "action") {
                applyDemoInputForCurrentStep();
                if (step.action === "chooseNumericalRewrite") {
                    applyPrescribedNumericalRewrite(step.value);
                } else {
                    recordActionForSolution(step.action, step.value, getExpressionTextForTrace());
                    advanceDemoStep();
                    handleToolAction(step.action, step.value);
                }
                return true;
            }
            return false;
        }

        function undoGuidedAction() {
            if (!guidedUndoHistory.length || restoringGuidedUndo) return false;
            const point = guidedUndoHistory.pop();
            const view = { zoom: workspaceZoom, x: workspacePanX, y: workspacePanY, manuallyPanned: workspaceViewManuallyPanned };
            const wasCompiling = compilingMoves;
            restoringGuidedUndo = true;
            compilingMoves = true;
            try {
                // Reconstruct the recorded prefix with the same math engine, without
                // animation. Undo navigates the recording; it never becomes an event.
                loadLevel(currentLevelIndex);
                let remaining = 100000;
                while (!guidedProgressMatches(point)) {
                    if (buildingStartingExpression === point.building && demoStepIndex === point.step &&
                        Object.hasOwn(point, "selectionState")) break;
                    const before = `${buildingStartingExpression}:${demoStepIndex}:${demoSelectionClickIndex}`;
                    if (--remaining < 0 || replayGuidedActionForUndo(point) === false ||
                        before === `${buildingStartingExpression}:${demoStepIndex}:${demoSelectionClickIndex}`) {
                        throw new Error("The previous guided step could not be restored.");
                    }
                }
                if (Object.hasOwn(point, "selectionState")) {
                    // Tap attempts and resets can have the same progress counter;
                    // restore their actual selection after rebuilding the math.
                    clearSelection();
                    if (point.selectionState) {
                        const saved = point.selectionState;
                        const node = nodeAtPath(expressionRoot, saved.path);
                        if (!node || !applySelectionTarget({ node, firstPart: saved.firstPart, lastPart: saved.lastPart })) {
                            throw new Error("The previous guided selection could not be restored.");
                        }
                        selection.clicks = clonePlainData(point.selectionClicks || []);
                    }
                    demoSelectionClickIndex = point.click;
                }
            } finally {
                compilingMoves = wasCompiling;
                restoringGuidedUndo = false;
                workspaceZoom = view.zoom;
                workspacePanX = view.x;
                workspacePanY = view.y;
                workspaceViewManuallyPanned = view.manuallyPanned;
            }
            refreshDemoBodyClass();
            renderLevelInfo(currentLevelIndex);
            renderToolArea();
            refreshStatus();
            drawExpression();
            updateWorkspaceToolbar();
            return true;
        }

        function isDemoUndoAllowed() {
            return !isDemoModeActive() || guidedUndoHistory.length > 0 || getCurrentDemoStep()?.type === "undo";
        }

        function recordCommuteChoiceForSolution(clickedIndex, beforeExpression) {
            if (!selection.node || clickedIndex < selection.firstPart || clickedIndex > selection.lastPart) {
                return;
            }
            const relativeIndex = clickedIndex - selection.firstPart;
            const expression = expressionToFullyParenthesizedText(selection.node.args[clickedIndex]);
            recordSessionStep({ type: "commuteChoice", relativeIndex, expression });
            const step = {
                type: "commuteChoice",
                relativeIndex,
                expression
            };
            recordSolutionAction({
                ...step,
                beforeExpression: beforeExpression || getExpressionTextForTrace(),
                afterExpression: getExpressionTextForTrace()
            }, step);
        }

        function inferRecordedNumericalReplacement(selected, afterExpression) {
            if (!Array.isArray(selected.path)) return null;
            const original = normalizeExpressionTree(textToExpression(selected.expression));
            const before = normalizeExpressionTree(textToExpression(selected.beforeExpression));
            const after = normalizeExpressionTree(textToExpression(afterExpression));
            let replacement = null;
            function tryReplacement(candidate) {
                if (replacement || !isValidRecordedRewrite(original, candidate)) return;
                let root = cloneNode(before);
                const node = getNodeAtPath(root, selected.path);
                if (!node) return;
                if (node.type === "sum" || node.type === "prod") {
                    node.args.splice(selected.firstPart, selected.lastPart - selected.firstPart + 1, cloneNode(candidate));
                } else if (!selected.path.length) {
                    root = cloneNode(candidate);
                } else {
                    getNodeAtPath(root, selected.path.slice(0, -1)).args[selected.path.at(-1)] = cloneNode(candidate);
                }
                if (sameExpression(normalizeExpressionTree(root), after)) {
                    replacement = expressionToFullyParenthesizedText(candidate);
                }
            }
            traversePreOrder(after, node => {
                tryReplacement(node);
                if (node.type !== "sum" && node.type !== "prod") return;
                for (let first = 0; first < node.args.length && !replacement; first++) {
                    for (let last = first + 2; last <= node.args.length && !replacement; last++) {
                        tryReplacement(new ExprNode(node.type, node.args.slice(first, last), null));
                    }
                }
            });
            return replacement;
        }

        function inspectMoveHistory(history, allowEmpty = false) {
            const source = history?.moveHistory || history;
            const actions = source?.recordedActions;
            const demo = source?.demo?.steps;
            if (typeof source?.startExpression !== "string" || !Array.isArray(actions) || !Array.isArray(demo) ||
                actions.length !== demo.length || actions.some((action, index) => !action || action.type !== demo[index]?.type)) {
                throw new Error("Choose a move history JSON file downloaded from Exploded Algebra.");
            }

            const initial = source.startExpression;
            const initialNode = textToExpression(initial);
            const initialKatex = ExplodedAlgebraRenderer.expressionToKatex(initialNode);
            const moves = [];
            let startIndex = 0;
            let selectionIndex = -1;
            actions.forEach((action, index) => {
                if (action.type === "undo") {
                    moves.pop();
                    startIndex = index + 1;
                    selectionIndex = -1;
                    return;
                }
                if (action.type === "select") selectionIndex = index;
                const previous = moves.at(-1)?.expression || initial;
                const recordedAfter = action.afterExpression !== previous ? action.afterExpression : "";
                const expression = action.completedExpression || recordedAfter ||
                    actions[index + 1]?.beforeExpression || (index === actions.length - 1 ? source.finalExpression : "");
                if (!expression || expression === previous || selectionIndex < startIndex) return;

                const moveActions = [];
                const moveDemo = [];
                for (let cursor = selectionIndex; cursor <= index; cursor++) {
                    const entry = actions[cursor];
                    if (entry.type === "builder" && ["undo", "undoBackspace"].includes(entry.action)) {
                        if (moveActions.at(-1)?.type === "builder") {
                            moveActions.pop();
                            moveDemo.pop();
                        }
                    } else {
                        moveActions.push(entry);
                        moveDemo.push(demo[cursor]);
                    }
                }
                const toolIndex = moveActions.findIndex(entry => entry.type === "tool");
                if (toolIndex < 0) return;
                const toolName = moveActions[toolIndex].tool;
                let numericalRewrite = action.numericalRewrite || null;
                const selected = actions[selectionIndex];
                const isRecordedNumerical = isRecordedRewriteTool(toolName);
                if (isRecordedNumerical && !numericalRewrite) {
                    const to = inferRecordedNumericalReplacement(selected, expression);
                    if (to) numericalRewrite = { from: selected.expression, to };
                }

                const node = textToExpression(expression);
                moves.push({
                    expression,
                    katex: ExplodedAlgebraRenderer.expressionToKatex(node),
                    actions: moveActions,
                    demo: moveDemo,
                    toolIndex,
                    isRecordedNumerical,
                    numericalRewrite
                });
                startIndex = index + 1;
                selectionIndex = -1;
            });
            const final = moves.at(-1)?.expression || initial;
            if ((!allowEmpty && !moves.length) || (source.finalExpression && source.finalExpression !== final)) {
                throw new Error("The file has no complete solution to edit. Finish transforming the expression in the player, then download its moves.");
            }
            return {
                initial,
                initialKatex,
                moves,
                initialBuilderActions: source.initialBuilderActions
            };
        }

        function makeGuidedCreativeLevel(history) {
            const { initial, initialKatex, moves, initialBuilderActions } = inspectMoveHistory(history, true);
            const final = moves.at(-1);
            return {
                format: history.format,
                formatVersion: history.formatVersion,
                kind: "guidedCapable",
                id: history.id,
                title: "Free Play Replay",
                startExpression: initial,
                initialKatex,
                initialBuilderActions,
                finalExpression: final?.expression || initial,
                steps: [{
                    expression: final?.expression || initial,
                    katex: final?.katex || initialKatex,
                    ...(final && { recordedMoveIndex: moves.length - 1 })
                }],
                requireFullDemo: true,
                demo: { steps: moves.flatMap(move => move.demo) },
                recordedActions: moves.flatMap(move => move.actions)
            };
        }

        function makeDemoOnlyLevelFromCurrentRun(completedAtDate) {
            const level = getCurrentLevel();
            const completedAt = completedAtDate.toISOString();
            const sourceLevel = makeLevelDefinitionForExport(level);
            const idBase = String(level && level.id ? level.id : "level").replace(/[^0-9A-Za-z_-]+/g, "-");
            const id = `${idBase}-demo-${formatCompletionIdStamp(completedAtDate)}`;
            const title = `Demo: ${level && level.title ? level.title : "Untitled Level"} (${formatCompletionTitleStamp(completedAtDate)})`;
            const history = {
                ...clonePlainData(sourceLevel),
                kind: "demoOnly",
                id,
                title,
                sourceLevelId: sourceLevel.id || "",
                sourceLevelTitle: sourceLevel.title || "",
                createdAt: solutionRecorder ? solutionRecorder.createdAt : completedAt,
                completedAt,
                startExpression: sourceLevel.startExpression || "",
                finalExpression: solutionRecorder?.finalExpression,
                variables: clonePlainData(sourceLevel.variables || []),
                steps: clonePlainData(sourceLevel.steps || []),
                sourceLevel,
                demo: {
                    steps: clonePlainData(solutionRecorder ? solutionRecorder.demoSteps : [])
                },
                recordedActions: clonePlainData(solutionRecorder.actions)
            };
            const { moves } = inspectMoveHistory(history, true);
            history.demo.steps = moves.flatMap(move => move.demo);
            history.recordedActions = moves.flatMap(move => move.actions)
                .map((action, index) => ({ ...action, index }));
            return history;
        }

        function maybePrepareCompletedLevelExport(level) {
            if (!solutionRecorder || completionExportReadyForRun || !isInteractiveLevel(level)) {
                return;
            }
            if (!level || !Array.isArray(level.steps) || !level.steps.length) {
                return;
            }
            const finalIndex = level.steps.length - 1;
            if (!completedSteps[finalIndex]) {
                return;
            }
            completionExportReadyForRun = true;
            completionExportCompletedAtDate = new Date();
            solutionRecorder.completedAt = completionExportCompletedAtDate.toISOString();
            solutionRecorder.finalExpression = getExpressionTextForTrace();
            if (isDemoModeActive()) {
                demoStepIndex = getCurrentDemoSteps().length;
                refreshDemoBodyClass();
            }
        }

        function isMultiTermCommuteToolName(toolName) {
            return toolName === "commute" || toolName === "commuteTerms" || toolName === "commuteFactors";
        }

        function matchPermutationOrder(sourceArgs, candidateArgs) {
            if (!Array.isArray(sourceArgs) || !Array.isArray(candidateArgs) || sourceArgs.length !== candidateArgs.length) {
                return null;
            }
            const used = new Set();
            const order = [];
            for (const candidate of candidateArgs) {
                let matchIndex = -1;
                for (let index = 0; index < sourceArgs.length; index++) {
                    if (!used.has(index) && sameExpressionForMatching(sourceArgs[index], candidate)) {
                        matchIndex = index;
                        break;
                    }
                }
                if (matchIndex < 0) {
                    return null;
                }
                used.add(matchIndex);
                order.push(matchIndex);
            }
            return order;
        }

        function inferLegacyCommuteOrder(selectedExpressionText, afterExpressionText) {
            if (!selectedExpressionText || !afterExpressionText) {
                return null;
            }
            try {
                const selectedNode = normalizeExpressionTree(textToExpression(selectedExpressionText));
                const afterRoot = normalizeExpressionTree(textToExpression(afterExpressionText));
                if (!selectedNode || (selectedNode.type !== "sum" && selectedNode.type !== "prod") || selectedNode.args.length < 3) {
                    return null;
                }

                const candidates = [];
                traversePreOrder(afterRoot, node => {
                    if (!node || node.type !== selectedNode.type || node.args.length < selectedNode.args.length) {
                        return;
                    }
                    const length = selectedNode.args.length;
                    for (let first = 0; first <= node.args.length - length; first++) {
                        const order = matchPermutationOrder(selectedNode.args, node.args.slice(first, first + length));
                        if (!order || order.every((sourceIndex, targetIndex) => sourceIndex === targetIndex)) {
                            continue;
                        }
                        candidates.push({
                            order,
                            exactNode: node.args.length === length
                        });
                    }
                });
                candidates.sort((a, b) => Number(b.exactNode) - Number(a.exactNode));
                return candidates.length ? candidates[0].order : null;
            } catch (error) {
                return null;
            }
        }

        function upgradeLegacyCommuteDemoSteps(level) {
            if (
                !isDemoOnlyLevel(level) ||
                !level.demo ||
                !Array.isArray(level.demo.steps) ||
                !Array.isArray(level.recordedActions)
            ) {
                return;
            }

            const originalSteps = level.demo.steps;
            const actions = level.recordedActions;
            const upgradedSteps = [];

            originalSteps.forEach((step, index) => {
                upgradedSteps.push(step);
                if (
                    !step ||
                    step.type !== "tool" ||
                    !isMultiTermCommuteToolName(step.tool) ||
                    (originalSteps[index + 1] && originalSteps[index + 1].type === "commuteChoice")
                ) {
                    return;
                }

                const selectionAction = actions[index - 1];
                const followingAction = actions[index + 1];
                if (
                    !selectionAction ||
                    selectionAction.type !== "select" ||
                    selectionAction.lastPart - selectionAction.firstPart + 1 < 3 ||
                    !followingAction ||
                    typeof followingAction.beforeExpression !== "string"
                ) {
                    return;
                }

                const order = inferLegacyCommuteOrder(selectionAction.expression, followingAction.beforeExpression);
                if (!order) {
                    return;
                }

                let selectedNode = null;
                try {
                    selectedNode = normalizeExpressionTree(textToExpression(selectionAction.expression));
                } catch (error) {
                    return;
                }
                order.forEach(relativeIndex => {
                    upgradedSteps.push({
                        type: "commuteChoice",
                        relativeIndex,
                        expression: expressionToFullyParenthesizedText(selectedNode.args[relativeIndex])
                    });
                });
            });

            level.demo.steps = upgradedSteps;
        }

        function isValidTextBlocks(value) {
            return (typeof value === "string" && !!value.trim()) || (
                Array.isArray(value) &&
                value.length > 0 &&
                value.every(item => typeof item === "string" && !!item.trim())
            );
        }

        const EXPLODED_STEP_EXPRESSION_FIELDS = [
            "expression",
            "explodedExpression",
            "beforeExpression",
            "afterExpression",
            "beforeExplodedExpression",
            "afterExplodedExpression"
        ];
        const EXPLODED_STEP_VARIANT_FIELDS = ["preCompletion", "postCompletion"];

        function getExplodedExpressionTextsForStep(step) {
            if (!step || typeof step !== "object") {
                return [];
            }
            const texts = EXPLODED_STEP_EXPRESSION_FIELDS
                .map(fieldName => step[fieldName])
                .filter(value => typeof value === "string" && !!value.trim());
            EXPLODED_STEP_VARIANT_FIELDS.forEach(variantFieldName => {
                const variant = step[variantFieldName];
                if (!variant || typeof variant !== "object") {
                    return;
                }
                ["expression", "explodedExpression"].forEach(fieldName => {
                    const value = variant[fieldName];
                    if (typeof value === "string" && value.trim()) {
                        texts.push(value);
                    }
                });
            });
            return [...new Set(texts)];
        }

        function expressionTextsMatch(firstText, secondText) {
            try {
                const first = normalizeExpressionTree(textToExpression(firstText));
                const second = normalizeExpressionTree(textToExpression(secondText));
                return sameExpressionForMatching(first, second);
            } catch (error) {
                return false;
            }
        }

        function validateChosenLevel(level, fileName) {
            const sourceName = fileName || "The selected file";
            if (!level || typeof level !== "object" || Array.isArray(level)) {
                throw new Error(`${sourceName} must contain one JSON level object.`);
            }
            if (
                level.formatVersion !== undefined &&
                (!Number.isInteger(level.formatVersion) || level.formatVersion < 1)
            ) {
                throw new Error(`${sourceName} has an invalid formatVersion.`);
            }
            if (typeof level.id !== "string" || !level.id.trim()) {
                throw new Error(`${sourceName} is missing a valid id.`);
            }
            if (typeof level.title !== "string" || !level.title.trim()) {
                throw new Error(`${sourceName} is missing a valid title.`);
            }
            if (typeof level.startExpression !== "string" || !level.startExpression.trim()) {
                throw new Error(`${sourceName} is missing a valid startExpression.`);
            }
            if (!Array.isArray(level.steps) || (level.steps.length === 0 && level.creative !== true)) {
                throw new Error(`${sourceName} must contain at least one step.`);
            }
            [
                "instruction",
                "introduction",
                "conclusion",
                "completionMessage"
            ].forEach(fieldName => {
                if (level[fieldName] === undefined) {
                    return;
                }
                if (!isValidTextBlocks(level[fieldName])) {
                    throw new Error(`${sourceName} has an invalid ${fieldName}.`);
                }
            });
            if (level.showConventionalSteps !== undefined && typeof level.showConventionalSteps !== "boolean") {
                throw new Error(`${sourceName} has an invalid showConventionalSteps setting.`);
            }
            if (level.initialKatex !== undefined && (typeof level.initialKatex !== "string" || !level.initialKatex.trim())) {
                throw new Error(`${sourceName} has an invalid initialKatex.`);
            }
            textToExpression(level.startExpression);
            level.steps.forEach((step, index) => {
                if (!step || typeof step.expression !== "string" || !step.expression.trim()) {
                    throw new Error(`${sourceName} has an invalid expression in step ${index + 1}.`);
                }
                textToExpression(step.expression);
                ["introduction", "conclusion"].forEach(fieldName => {
                    if (step[fieldName] === undefined) {
                        return;
                    }
                    if (!isValidTextBlocks(step[fieldName])) {
                        throw new Error(`${sourceName} has an invalid ${fieldName} in step ${index + 1}.`);
                    }
                });
                ["katex", "beforeKatex", "afterKatex"].forEach(fieldName => {
                    if (step[fieldName] !== undefined && (typeof step[fieldName] !== "string" || !step[fieldName].trim())) {
                        throw new Error(`${sourceName} has an invalid ${fieldName} in step ${index + 1}.`);
                    }
                });
                getExplodedExpressionTextsForStep(step).forEach(expressionText => {
                    textToExpression(expressionText);
                });
            });

            const levelCopy = clonePlainData(level);
            for (const definition of [levelCopy, levelCopy.sourceLevel]) {
                if (!definition || typeof definition !== "object") continue;
                delete definition.exerciseGuidance;
                delete definition.exerciseGuidanceIsComplete;
                for (const steps of [definition.steps, definition.minorSteps]) {
                    if (!Array.isArray(steps)) continue;
                    for (const step of steps) {
                        if (step && typeof step === "object") delete step.guidance;
                    }
                }
            }
            let copy = isDemoOnlyLevel(levelCopy) && levelCopy.sourceLevel && typeof levelCopy.sourceLevel === "object"
                ? { ...clonePlainData(levelCopy.sourceLevel), ...levelCopy }
                : levelCopy;
            delete copy.description;
            delete copy.instructions;
            if (copy.sourceLevel && typeof copy.sourceLevel === "object") {
                delete copy.sourceLevel.description;
                delete copy.sourceLevel.instructions;
            }
            copy.variables = inferVariablesFromExpressionTextForLevel(copy.startExpression);
            if (isDemoOnlyLevel(copy) && copy.sourceLevel?.creative === true) {
                copy = makeGuidedCreativeLevel(copy);
                copy.variables = inferVariablesFromExpressionTextForLevel(copy.startExpression);
                return copy;
            }
            if (copy.moveHistory?.demo && Array.isArray(copy.moveHistory.recordedActions)) {
                copy.demo = copy.moveHistory.demo;
                copy.recordedActions = copy.moveHistory.recordedActions;
                copy.initialBuilderActions = copy.moveHistory.initialBuilderActions || copy.initialBuilderActions;
                delete copy.moveHistory;
            }
            delete copy.numericalRewriteMode;
            delete copy.prescribedNumericalRewrites;
            upgradeLegacyCommuteDemoSteps(copy);
            if (isDemoOnlyLevel(copy) && copy.sourceLevel && typeof copy.sourceLevel === "object") {
                copy = {
                    ...clonePlainData(copy.sourceLevel),
                    kind: "guidedCapable",
                    demo: clonePlainData(copy.demo)
                };
                copy.variables = inferVariablesFromExpressionTextForLevel(copy.startExpression);
            }
            return copy;
        }

        function showNoLevelSelectedState(message) {
            cancelWorkspaceIntroduction();
            workspaceEndpointPositions = null;
            closeRewriteMatching();
            clearWorkspaceRewriteFlight();
            document.body.classList.add("no-level-loaded");
            exerciseLoadStatus.textContent = message;
            exerciseLoadStatus.hidden = false;
            syncConventionalStepsVisibility(null);
            updateExerciseMenu(null);
            clearParenthesizedExpressionSvg(targetExpressionSvg, targetExpressionCtx);
            clearParenthesizedExpressionSvg(currentExpressionSvg, currentExpressionCtx);
            workspaceSvg.replaceChildren();
            workspaceDisplayBounds = null;
            workspaceSceneBounds = null;
            workspaceHomeLeft = null;
            workspaceHomeTop = null;
            workspaceRewriteLists = null;
            floatingToolMenu.classList.add("hidden");
        }

        async function loadChosenLevelFile(file) {
            if (!file) return;
            openExerciseSubmit.disabled = true;
            openExerciseError.hidden = true;
            try {
                const text = (await file.text()).trim();
                if (!openExerciseDialog.open || levelFileInput.files[0] !== file) return;
                installRecordingText(text, file.name);
                // The file replaces any recording supplied by the previous URL.
                try {
                    const url = new URL(window.location.href);
                    for (const key of ["file", "level", "source", "fileKey", "moves"]) url.searchParams.delete(key);
                    history.replaceState(null, "", url);
                } catch {}
                openExerciseDialog.close();
            } catch (error) {
                openExerciseError.textContent = error.message || "The moves file could not be opened.";
                openExerciseError.hidden = false;
            } finally {
                openExerciseSubmit.disabled = false;
            }
        }

        function recordSessionStep(step, phase = buildingStartingExpression ? "building" : "solution") {
            if (compilingMoves || restoringGuidedUndo || !sessionRecording) return;
            const event = { ...clonePlainData(step), at: Date.now() - sessionRecording.started,
                ...(phase === "building" && step.type === "builder" && step.action === "submit" && { initialSubmit: true }) };
            sessionRecording[phase].push(event);
            sessionRecording.events.push(event);
        }

        function makeSessionDownload() {
            if (buildingStartingExpression || uiState.expressionBuilder || uiState.stage !== "idle" || workspaceRewriteFlight) {
                throw new Error("Finish building the expression or completing the current transformation before downloading.");
            }
            const recording = sessionRecording;
            const lastSubmit = recording.events.findLastIndex(step => step.initialSubmit);
            const building = lastSubmit < 0 ? [] : clonePlainData(recording.events.slice(0, lastSubmit + 1));
            const solution = clonePlainData(recording.events.slice(lastSubmit + 1));
            const rewrites = solution.filter(step => step.numericalRewrite).map(step =>
                [step.numericalRewrite.from, step.numericalRewrite.to]);
            return {
                format: "exploded-algebra-recording", formatVersion: 1,
                title: getCurrentLevel().creative ? "Exploded Algebra Exercise" : getCurrentLevel().title,
                createdAt: new Date(recording.started).toISOString(), defaultMode: "ask",
                origin: recording.origin, destination: getExpressionTextForTrace(),
                building, solution, rewrites,
                ...(hidesNegativeOneAndInverses() && { hideNegativeOneAndInverses: true }),
                interactions: clonePlainData(recording.interactions)
            };
        }

        function downloadSessionJson() {
            const data = makeSessionDownload();
            const text = JSON.stringify(data, null, 2) + "\n";
            const blob = new Blob([text], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const fileName = "exploded-algebra-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
            // Open during the menu click, before triggering the download, to retain
            // the browser's user activation. The recording stays out of the URL.
            let player = null;
            try { player = window.open("about:blank", "_blank"); } catch {} // The JSON can still download if tabs are blocked.
            const link = document.createElement("a");
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            if (!player) {
                showWorkspaceError("JSON downloaded. Allow pop-ups to open its playback in a new tab.");
                return;
            }
            try {
                ExplodedAlgebraTransfer.open("exploded-algebra.html", {
                    source: "custom", file: fileName, mode: "figure-it-out-yourself-mode"
                }, { fileName, text }, player);
            } catch (error) {
                player.close();
                showWorkspaceError("JSON downloaded, but its playback tab could not be opened: " + error.message);
            }
        }

        function installRecordingText(text, sourceName) {
            let parsed;
            try { parsed = JSON.parse(text); }
            catch { throw new Error("Choose a JSON recording downloaded from Free Play."); }
            return installLevelFromParsedJson(parsed, sourceName);
        }

        function installLevelFromParsedJson(parsed, sourceName) {
            const data = ExplodedAlgebraSession.validate(parsed);
            // Check every expression before replacing the current session.
            textToExpression(data.origin);
            textToExpression(data.destination);
            if (!areRewriteExpressionsEquivalent(textToExpression(data.origin), textToExpression(data.destination))) {
                throw new Error("The origin and destination are not equivalent.");
            }
            for (const [from, to] of data.rewrites) {
                if (!isValidRecordedRewrite(textToExpression(from), textToExpression(to))) throw new Error("The JSON contains an invalid rewrite.");
            }
            const mode = playerQuery.get("mode") || data.defaultMode || "ask";
            if (mode !== "ask") {
                launchJsonExercise(data, mode);
                return true;
            }
            showExerciseModeChooser(data);
            return true;
        }

        function showExerciseModeChooser(data, switching = false) {
            pendingExercise = data;
            pendingModeSwitch = switching;
            exerciseModeSelect.replaceChildren();
            for (const [value, config] of Object.entries(ExplodedAlgebraSession.modes)) {
                const option = document.createElement("option");
                option.value = value;
                const unavailable = ExplodedAlgebraSession.availability(data, value);
                option.textContent = config.label + (unavailable ? " (recording unavailable)" : "");
                option.disabled = !!unavailable;
                exerciseModeSelect.appendChild(option);
            }
            exerciseModeSelect.value = switching ? exerciseMode : "figure-it-out-yourself-mode";
            document.getElementById("exerciseModeRestartNote").hidden = !switching;
            updateExerciseModeDescription();
            exerciseModeDialog.showModal();
        }

        function updateExerciseModeDescription() {
            document.getElementById("exerciseModeDescription").textContent =
                ExplodedAlgebraSession.modes[exerciseModeSelect.value].description;
        }

        function makeJsonExerciseLevel(data, demoSteps, rewrites) {
            return {
                id: "json-exercise", title: data.title || "Exploded Algebra Exercise", kind: "interactive",
                startExpression: data.origin, finalExpression: data.destination,
                hideNegativeOneAndInverses: data.hideNegativeOneAndInverses === true,
                playbackData: { s: data.origin, g: data.destination, r: clonePlainData(rewrites) },
                recordingRewrites: clonePlainData(rewrites),
                fullRecording: true, demo: { steps: demoSteps },
                variables: inferVariablesFromExpressionTextForLevel(data.origin),
                steps: [{ expression: data.destination }]
            };
        }

        function compileTourSolution(data) {
            const steps = clonePlainData(data.solution);
            if (!steps.some(step => step.type === "undo" || step.type === "builder" &&
                ["undo", "undoBackspace", "cancel"].includes(step.action))) return steps;
            const wasCompiling = compilingMoves;
            const wasRestoring = restoringGuidedUndo;
            compilingMoves = true;
            restoringGuidedUndo = true;
            try {
                // The existing recorder rolls back whole operations, selection
                // changes and builder entries using their actual Undo snapshots.
                // Replay silently to obtain that surviving route, not the audit log.
                exerciseMode = "tour-mode-a";
                LEVELS.splice(0, LEVELS.length, makeJsonExerciseLevel(data, steps, []));
                currentLevelIndex = 0;
                startLoadedLevel(ASSISTANCE_MODES.guided);
                let toolStart = null;
                let remaining = steps.length * 2 + 1;
                while (getCurrentDemoStep()) {
                    const step = getCurrentDemoStep();
                    const index = demoStepIndex;
                    if (step.type === "tool") toolStart = {
                        actions: solutionRecorder.actions.length,
                        demo: solutionRecorder.demoSteps.length
                    };
                    // Keep each recorded selection's preceding state so a later
                    // Undo restores the right region, including partial selections.
                    const succeeded = step.type === "select"
                        ? selectWorkspaceTarget(findDemoSelectionTarget(step))
                        : replayGuidedActionForUndo();
                    if (--remaining < 0 || succeeded === false ||
                        index === demoStepIndex && !step.legacyExplicitOperation) {
                        throw new Error(`The recording cannot be replayed at action ${index + 1}.`);
                    }
                    if (toolStart && step.type === "builder" && !uiState.expressionBuilder &&
                        ["undo", "undoBackspace", "cancel"].includes(step.action)) {
                        // Undo on an empty builder cancels the whole attempt.
                        solutionRecorder.actions.length = Math.min(solutionRecorder.actions.length, toolStart.actions);
                        solutionRecorder.demoSteps.length = Math.min(solutionRecorder.demoSteps.length, toolStart.demo);
                        uiState.selectionRecorded = false;
                        toolStart = null;
                    }
                }
                return clonePlainData(solutionRecorder.actions);
            } finally {
                compilingMoves = wasCompiling;
                restoringGuidedUndo = wasRestoring;
            }
        }

        function launchJsonExercise(data, mode) {
            const unavailable = ExplodedAlgebraSession.availability(data, mode);
            if (unavailable) throw new Error(unavailable);
            const config = ExplodedAlgebraSession.modes[mode];
            const solution = config.guided ? ExplodedAlgebraSession.guidedSteps(compileTourSolution(data)) : clonePlainData(data.solution);
            loadedExerciseData = clonePlainData(data);
            exerciseMode = mode;
            const demoSteps = config.shortcuts ? ExplodedAlgebraSession.shortcutSteps(solution) : solution;
            const rewrites = mode === "have-some-rewrites-mode" ? data.rewrites : config.shortcuts
                ? demoSteps.filter(step => step.rewrite).map(step => step.rewrite) : [];
            const level = makeJsonExerciseLevel(data, demoSteps, rewrites);
            LEVELS.splice(0, LEVELS.length, level);
            currentLevelIndex = 0;
            startLoadedLevel(config.guided ? ASSISTANCE_MODES.guided : ASSISTANCE_MODES.playback);
        }

        function loadBundledLevelFile(levelFile) {
            showNoLevelSelectedState(`Loading ${levelFile}…`);

            const levelUrl = new URL(levelFile, window.location.href);
            return fetch(levelUrl)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`Could not load ${levelFile} (${response.status} ${response.statusText}).`);
                    }
                    return response.text();
                })
                .then(text => {
                    let parsed;
                    try {
                        parsed = JSON.parse(text);
                    } catch (error) {
                        throw new Error(`${levelFile} does not contain valid JSON.`);
                    }
                    return installLevelFromParsedJson(parsed, levelFile);
                })
                .catch(error => {
                    console.error("The bundled level could not be loaded.", error);
                    const localFileNote = window.location.protocol === "file:"
                        ? " Browsers normally block JavaScript from fetching neighboring JSON files when a site is opened with file://. Use Open Exercise in the workspace menu, or serve this folder with a local web server / GitHub Pages."
                        : "";
                    showNoLevelSelectedState((error && error.message
                        ? error.message
                        : "The bundled level could not be loaded.") + localFileNote);
                    return false;
                });
        }

        function startCreativeSession() {
            loadedExerciseData = null;
            exerciseMode = null;
            freeRewritePolicy = "constant";
            LEVELS.splice(0, LEVELS.length, {
                id: "creative-mode",
                title: "Free Play",
                creative: true,
                startExpression: "(0)",
                steps: []
            });
            currentLevelIndex = 0;
            startLoadedLevel(ASSISTANCE_MODES.free);
        }

        function loadInitialLevelFromNavigation() {
            if (matchingPracticeRequested && !compilingMoves) {
                startCreativeSession();
                startMatchingPractice();
                return true;
            }
            if (creativeSessionActive || compilingMoves) {
                startCreativeSession();
                return true;
            }

            const fileKey = playerQuery.get("fileKey");
            const transferKey = fileKey ? ExplodedAlgebraTransfer.fileStorageKey(fileKey) : undefined;
            if (requestedLevelFile) {
                // Uploaded levels carry their JSON in this tab so
                // file:// works, while the URL still identifies the selected file.
                if (navigationSource === "builtin" || navigationSource === "custom") {
                    try {
                        const payload = ExplodedAlgebraTransfer.read(transferKey);
                        if (payload.fileName && payload.fileName !== requestedLevelFile) {
                            if (navigationSource === "custom") {
                                throw new Error("The saved custom level does not match the level named in this URL. Use Open Exercise in the workspace menu to choose the file again.");
                            }
                        } else {
                            return installRecordingText(payload.text, payload.fileName || requestedLevelFile);
                        }
                    } catch (error) {
                        if (navigationSource === "custom") {
                            console.error("The selected custom level could not be loaded.", error);
                            showNoLevelSelectedState(error && error.message
                                ? error.message
                                : "The selected custom level could not be loaded. Use Open Exercise in the workspace menu to choose it again.");
                            return false;
                        }
                        // A direct hosted built-in link may have no transfer payload.
                        // In that case the normal JSON fetch below is the correct fallback.
                    }
                }

                if (navigationSource !== "custom") {
                    loadBundledLevelFile(requestedLevelFile);
                    return true;
                }
            }

            if (navigationSource === "custom" || navigationSource === "builtin") {
                try {
                    const payload = ExplodedAlgebraTransfer.read(transferKey);
                    const sourceName = payload.fileName || (navigationSource === "builtin"
                        ? "The selected built-in level"
                        : "The selected custom level file");
                    return installRecordingText(payload.text, sourceName);
                } catch (error) {
                    console.error("The selected level could not be loaded.", error);
                    showNoLevelSelectedState(error && error.message
                        ? error.message
                        : "The selected level could not be loaded. Use Open Exercise in the workspace menu to choose it again.");
                    return false;
                }
            }

        }

        function getCurrentLevel() {
            return LEVELS[currentLevelIndex] || null;
        }

        function getAllowedToolsForLevel(level) {
            if (!level) {
                return AVAILABLE_BY_DEFAULT_TOOLS.slice();
            }

            const excludedDefaultTools = new Set(level.excludedDefaultTools || []);
            const allowedUnavailableTools = level.allowedUnavailableTools || [];

            return [
                ...AVAILABLE_BY_DEFAULT_TOOLS.filter(tool => !excludedDefaultTools.has(tool)),
                ...allowedUnavailableTools.filter(tool => UNAVAILABLE_BY_DEFAULT_TOOLS.includes(tool))
            ];
        }

        function isToolAllowedInCurrentLevel(toolName) {
            if (hidesNegativeOneAndInverses() && (
                isInverseRewriteTool(toolName) || [
                    "replaceOneWithInverseProduct", "cancelProductWithInverse",
                    "insertDoubleInverse", "eliminateDoubleInverse",
                    "distributeInverseOverProduct", "factorProductOfInverses",
                    "cancelOpposites", "doubleNegative", "reduceToOne",
                    "numEvaluateSignedSum", "numEvaluateSignedProduct",
                    "numExpressNumberAsDifference", "numProductWithNegatives", "numSumWithNegativeProducts"
                ].includes(toolName)
            )) return false;
            return getAllowedToolsForLevel(getCurrentLevel()).includes(toolName);
        }

        function hidesNegativeOneAndInverses() {
            return getCurrentLevel()?.hideNegativeOneAndInverses === true;
        }

        function makePrescribedNumericalGuide(level) {
            return level.playbackData ? {
                rewrites: level.playbackData.r.map(([from, to]) => {
                    const original = textToExpression(from);
                    return { to, original: normalizeCloneForMatching(original) };
                })
            } : null;
        }

        function getCurrentDemoSteps() {
            const level = getCurrentLevel();
            const steps = level?.fullRecording ? level.demo.steps : buildingStartingExpression ? level?.initialBuilderActions : (prescribedGuide?.steps || level?.demo?.steps);
            return Array.isArray(steps) ? steps.filter(step => step && step.type !== "view") : [];
        }

        function isDemoModeActive() {
            return assistanceMode === ASSISTANCE_MODES.guided;
        }

        function getCurrentDemoStep() {
            const steps = getCurrentDemoSteps();
            const step = isDemoModeActive() && demoStepIndex >= 0 && demoStepIndex < steps.length
                ? steps[demoStepIndex] : null;
            if (step?.type === "builder" && legacyBuilderNeedsProduct(step.action, step.value)) {
                return { type: "builder", action: "pendingOperation", value: "prod", legacyExplicitOperation: true };
            }
            return step;
        }

        function getDemoCommuteChoiceAbsoluteIndex(step = getCurrentDemoStep()) {
            if (!step || step.type !== "commuteChoice" || !selection.node) {
                return -1;
            }
            const relativeIndex = Number(step.relativeIndex);
            if (!Number.isInteger(relativeIndex)) {
                return -1;
            }
            const absoluteIndex = selection.firstPart + relativeIndex;
            return absoluteIndex >= selection.firstPart && absoluteIndex <= selection.lastPart
                ? absoluteIndex
                : -1;
        }

        function isDemoCommuteChoiceAllowed(clickedIndex) {
            if (!isDemoModeActive()) {
                return true;
            }
            const step = getCurrentDemoStep();
            if (step && step.type === "commuteChoice") {
                return clickedIndex === getDemoCommuteChoiceAbsoluteIndex(step);
            }
            return false;
        }

        function refreshDemoBodyClass() {
            document.body.classList.toggle("demo-mode-active", isDemoModeActive());
        }

        function updateModeControls() {
            refreshDemoBodyClass();
        }

        function resetDemoStateForCurrentLevel() {
            resetGuidedCelebration();
            demoStepIndex = 0;
            demoSelectionClickIndex = 0;
            updateModeControls();
        }

        function startLoadedLevel(mode) {
            let level = getCurrentLevel();
            assistanceMode = mode;
            document.body.classList.remove("no-level-loaded");
            exerciseLoadStatus.hidden = true;
            loadLevel(0, level.creative === true);
        }

        function getDemoTargetNode(step) {
            if (!step || !step.expression) {
                return null;
            }
            if (step._targetNode) {
                return step._targetNode;
            }
            try {
                step._targetNode = normalizeExpressionTree(parseParenthesizedExpressionStrict(step.expression));
            } catch (err) {
                step._targetNode = null;
            }
            return step._targetNode;
        }

        function makeCandidateNodeForDemoRange(node, firstPart, lastPart) {
            if (!node) {
                return null;
            }
            if (node.type === "sum") {
                return makeSumFromTerms(node.args.slice(firstPart, lastPart + 1).map(cloneNode));
            }
            if (node.type === "prod") {
                return makeProductFromFactors(node.args.slice(firstPart, lastPart + 1).map(cloneNode));
            }
            return cloneNode(node);
        }

        function selectionRangeMatchesDemoTarget(node, firstPart, lastPart, targetNode) {
            const candidate = makeCandidateNodeForDemoRange(node, firstPart, lastPart);
            return !!candidate && !!targetNode && sameExpressionForMatching(candidate, targetNode);
        }

        function getDemoSelectionArea(candidate) {
            if (!candidate || !candidate.node) {
                return Number.POSITIVE_INFINITY;
            }
            const node = candidate.node;
            let width;
            let height;
            if (node.type === "prod") {
                const x1 = node.args[candidate.firstPart].left() - getSelectionMargin();
                const x2 = node.args[candidate.lastPart].right() + getSelectionMargin();
                width = x2 - x1;
                height = node.bottom() - node.top();
            } else if (node.type === "sum") {
                const y1 = node.args[candidate.firstPart].top() - getSelectionMargin();
                const y2 = node.args[candidate.lastPart].bottom() + getSelectionMargin();
                width = node.right() - node.left();
                height = y2 - y1;
            } else {
                width = node.right() - node.left();
                height = node.bottom() - node.top();
            }
            return Math.max(1, width) * Math.max(1, height);
        }

        function findDemoSelectionTargetByPath(step, targetNode) {
            if (
                !step ||
                !Array.isArray(step.path) ||
                !step.path.every(index => Number.isInteger(index) && index >= 0)
            ) {
                return null;
            }
            const node = nodeAtPath(expressionRoot, step.path);
            if (!node) {
                return null;
            }
            const firstPart = Number.isInteger(step.firstPart) ? step.firstPart : 0;
            const lastPart = Number.isInteger(step.lastPart) ? step.lastPart : firstPart;
            if (node.type === "sum" || node.type === "prod") {
                if (firstPart < 0 || lastPart < firstPart || lastPart >= node.args.length) {
                    return null;
                }
            } else if (firstPart !== 0 || lastPart !== 0) {
                return null;
            }
            return selectionRangeMatchesDemoTarget(node, firstPart, lastPart, targetNode)
                ? { node, firstPart, lastPart }
                : null;
        }

        function findDemoSelectionTarget(step) {
            const targetNode = getDemoTargetNode(step);
            if (!targetNode || !expressionRoot) {
                return null;
            }

            const exactTarget = findDemoSelectionTargetByPath(step, targetNode);
            if (exactTarget) {
                return exactTarget;
            }

            const candidates = [];
            traversePreOrder(expressionRoot, node => {
                if (sameExpressionForMatching(node, targetNode)) {
                    candidates.push({ node, firstPart: 0, lastPart: Math.max(0, (node.args || []).length - 1) });
                }

                if (node.type === "sum" || node.type === "prod") {
                    for (let first = 0; first < node.args.length; first++) {
                        for (let last = first; last < node.args.length; last++) {
                            if (selectionRangeMatchesDemoTarget(node, first, last, targetNode)) {
                                candidates.push({ node, firstPart: first, lastPart: last });
                            }
                        }
                    }
                }
            });

            candidates.sort((a, b) => getDemoSelectionArea(a) - getDemoSelectionArea(b));
            return candidates[0] || null;
        }

        function currentSelectionMatchesDemoStep() {
            const step = getCurrentDemoStep();
            if (!step || step.type !== "select" || !selection.node) {
                return false;
            }
            const target = findDemoSelectionTarget(step);
            if (!target || !isSelectionTargetInside(selection, target)) {
                return false;
            }
            // A parent sum's one-term slice and the nested product can cover
            // the same expression. Accept either selectable representation.
            return selectionRangeMatchesDemoTarget(
                selection.node, selection.firstPart, selection.lastPart, getDemoTargetNode(step)
            );
        }

        function refreshDemoPromptAfterAdvance() {
            renderToolArea();
            refreshStatus();
            drawExpression();
        }

        function advanceDemoStep() {
            if (!isDemoModeActive()) {
                return;
            }
            const steps = getCurrentDemoSteps();
            demoStepIndex = Math.min(demoStepIndex + 1, steps.length);
            demoSelectionClickIndex = 0;
            refreshDemoBodyClass();
            refreshDemoPromptAfterAdvance();
        }

        function getDemoTargetToolCandidates(toolName) {
            if (["automaticNumericalRewrite", "doubleNegative", "rewriteInvOneToOne", "rewriteInvNegOneToNegOne", "rewriteNegOneToInvNegOne"].includes(toolName)) {
                return uniqueToolKeys([toolName, "numericalRewrite"]);
            }
            if (toolName === "numericalEquivalence" || isNumericalRewriteTool(toolName)) {
                return uniqueToolKeys([
                    toolName,
                    "numericalEquivalence",
                    "numericalRewrite",
                    "doubleNegative",
                    "rewriteInvOneToOne",
                    "rewriteInvNegOneToNegOne"
                ]);
            }
            if (toolName === "commute") {
                return ["commute", "commuteFirstToLast"];
            }
            if (toolName === "commuteFirstToLast" || toolName === "commuteLastToFirst") {
                return [toolName, "commute"];
            }
            return [toolName];
        }

        function isDemoToolAllowed(toolName) {
            const step = getCurrentDemoStep();
            if (!isDemoModeActive()) {
                return true;
            }
            if (!step || step.type !== "tool") {
                return false;
            }
            return step.tool === toolName;
        }

        function isDemoActionAllowed(action, value) {
            const step = getCurrentDemoStep();
            if (!isDemoModeActive()) {
                return true;
            }
            if (!step || step.type !== "action" || step.action !== action) {
                return false;
            }
            if (step.value !== undefined && String(step.value) !== String(value ?? "")) {
                return false;
            }
            return true;
        }

        function isDemoBuilderActionAllowed(action, value) {
            if (["undo", "undoBackspace"].includes(action) && isDemoModeActive() && !restoringGuidedUndo && getCurrentDemoStep()?.action !== action) {
                return guidedUndoHistory.length > 0;
            }
            const step = getCurrentDemoStep();
            if (!isDemoModeActive()) {
                return true;
            }
            if (!step || step.type !== "builder" || step.action !== action) {
                return false;
            }
            if (step.value !== undefined && String(step.value) !== String(value ?? "")) {
                return false;
            }
            return true;
        }

        function applyDemoInputForCurrentStep() {
            const step = getCurrentDemoStep();
            if (!step || step.type !== "action" || step.input === undefined) {
                return;
            }
            uiState.inputText = String(step.input);
        }

        function escapeCssSelectorValue(value) {
            const text = String(value ?? "");
            if (window.CSS && typeof window.CSS.escape === "function") {
                return window.CSS.escape(text);
            }
            return text.replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
        }

        function applyDemoButtonHighlights(container) {
            if (!isDemoModeActive() || !container) {
                return;
            }
            container.querySelectorAll(".demo-target-button,.demo-blocked-button").forEach(button => {
                button.classList.remove("demo-target-button", "demo-blocked-button");
            });
            const step = getCurrentDemoStep();
            if (!step) {
                return;
            }

            let targetButton = null;
            if (step.type === "tool") {
                for (const targetTool of getDemoTargetToolCandidates(step.tool)) {
                    if (["commute", "commuteTerms", "commuteFactors"].includes(targetTool)) {
                        const resolved = resolveContextualCommuteTool();
                        const commuteTool = targetTool === "commute" && resolved ? resolved.toolName : targetTool;
                        targetButton = container.querySelector(`button[data-contextual-commute="${escapeCssSelectorValue(commuteTool)}"]`);
                    }
                    if (["automaticNumericalRewrite", "numericalRewrite", "doubleNegative", "rewriteInvOneToOne", "rewriteInvNegOneToNegOne"].includes(targetTool)) {
                        targetButton = container.querySelector("button[data-contextual-manual-rewrite]");
                    }
                    if (targetTool === "cancelOpposites") {
                        const selectedExpression = cloneSelectedRangeNode();
                        const directCategory = selectedExpression && selectedExpression.type === "value" && selectedExpression.value === "0"
                            ? "insert"
                            : "delete";
                        targetButton = container.querySelector(
                            `button[data-tool="${escapeCssSelectorValue(targetTool)}"][data-direct-rule-category="${directCategory}"]`
                        );
                    }
                    if (targetTool === "eliminateIdentities") {
                        const identityData = getIdentityEliminationData();
                        const directVariant = identityData && identityData.kind === "sum"
                            ? "additive"
                            : "multiplicative";
                        targetButton = container.querySelector(
                            `button[data-tool="${escapeCssSelectorValue(targetTool)}"][data-direct-rule-variant="${directVariant}"]`
                        );
                    }
                    if (!targetButton) {
                        targetButton = Array.from(container.querySelectorAll("button[data-contextual-rule-pair]")).find(button => {
                            const resolved = resolveContextualRulePair(button.dataset.contextualRulePair);
                            return resolved && resolved.toolName === targetTool;
                        }) || null;
                    }
                    if (!targetButton) {
                        targetButton = container.querySelector(`button[data-tool="${escapeCssSelectorValue(targetTool)}"]`);
                    }
                    if (targetButton) {
                        break;
                    }
                }
                if (!targetButton && isIntentCategoryToolNotationMode()) {
                    const categoryId = getIntentCategoryIdForTool(step.tool);
                    if (categoryId) {
                        targetButton = container.querySelector(`button[data-rule-category="${escapeCssSelectorValue(categoryId)}"]`);
                    }
                }
            } else if (step.type === "action") {
                const actionSelector = `button[data-action="${escapeCssSelectorValue(step.action)}"]`;
                const actionButtons = Array.from(container.querySelectorAll(actionSelector));
                targetButton = step.value === undefined
                    ? actionButtons[0]
                    : actionButtons.find(button => String(button.dataset.value || "") === String(step.value));
            } else if (step.type === "builder") {
                const builderSelector = `button[data-builder-action="${escapeCssSelectorValue(step.action)}"]`;
                const builderButtons = Array.from(container.querySelectorAll(builderSelector));
                targetButton = step.value === undefined
                    ? builderButtons[0]
                    : builderButtons.find(button => String(button.dataset.value || "") === String(step.value));
            }

            container.querySelectorAll("button[data-tool], button[data-contextual-rule-pair], button[data-contextual-commute], button[data-contextual-manual-rewrite], button[data-action], button[data-builder-action], button[data-tool-category], button[data-rule-category]").forEach(button => {
                if (button === targetButton) {
                    button.classList.add("demo-target-button");
                } else {
                    button.classList.add("demo-blocked-button");
                }
            });
        }

        function getSelectionRectangleForNodeRange(node, firstPart, lastPart) {
            if (!node) {
                return null;
            }

            const margin = getSelectionMargin();
            let x;
            let y;
            let width;
            let height;

            if (node.type === "prod") {
                x = node.args[firstPart].left() - margin;
                y = node.top() - margin;
                width = node.args[lastPart].right() + margin - x;
                height = node.bottom() + margin - y;
            } else if (node.type === "sum") {
                x = node.left() - margin;
                y = node.args[firstPart].top() - margin;
                width = node.right() + margin - x;
                height = node.args[lastPart].bottom() + margin - y;
            } else {
                x = node.left() - margin;
                y = node.top() - margin;
                width = node.right() + margin - x;
                height = node.bottom() + margin - y;
            }

            return {
                x,
                y,
                width: Math.max(1, width),
                height: Math.max(1, height)
            };
        }

        function getDemoSelectionClickTargets(step = getCurrentDemoStep()) {
            if (!step || step.type !== "select") return [];
            const target = findDemoSelectionTarget(step);
            if (!target) return [];
            const path = findPathToNode(expressionRoot, target.node);
            const record = step.clicks?.length ? step : { path, firstPart: target.firstPart, lastPart: target.lastPart };
            const all = ExplodedAlgebraMoves.clickTargets(expressionRoot);
            try {
                return ExplodedAlgebraMoves.clickPositions(expressionRoot, record).map(index => all[index]);
            } catch {
                return [];
            }
        }

        function drawYellowDemoSelectionOutline(target) {
            const rect = getSelectionRectangleForNodeRange(target.node, target.firstPart, target.lastPart);
            if (!rect) return;
            const outline = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            for (const [name, value] of Object.entries({ ...rect,
                fill: "none", stroke: "#198038", "stroke-width": 3, rx: 4,
                "vector-effect": "non-scaling-stroke", "pointer-events": "none",
                "aria-hidden": "true", "data-guided-selection-outline": "true" })) {
                outline.setAttribute(name, String(value));
            }
            workspaceSvg.appendChild(outline);
        }

        function drawDemoSelectionPrompt() {
            if (!isDemoModeActive() || uiState.stage === "postview" ||
                uiState.previewTimerId !== null || uiState.postviewTimerId !== null) return;
            const step = getCurrentDemoStep();
            if (!step) return;
            if (step.type === "commuteChoice" && uiState.stage === "preview") {
                const index = getDemoCommuteChoiceAbsoluteIndex(step);
                const animation = uiState.commuteAnimation;
                if (animation && animation.frameId !== null) return;
                if (index >= 0) {
                    const node = animation?.items[index];
                    drawYellowDemoSelectionOutline(node ? { node, firstPart: 0, lastPart: Math.max(0, node.args.length - 1) }
                        : { node: selection.node, firstPart: index, lastPart: index });
                }
                return;
            }
            if (step.type === "clear" && selection.node) {
                drawYellowDemoSelectionOutline(selection);
                return;
            }
            if (uiState.stage === "preview" || step.type !== "select") return;
            const target = findDemoSelectionTarget(step);
            if (target) drawYellowDemoSelectionOutline(target);
        }

        function expressionMatchesParenthesizedText(parenthesizedText) {
            try {
                const targetNode = parseParenthesizedExpressionStrict(parenthesizedText);
                return sameExpressionForMatching(currentExpressionRoot || expressionRoot, targetNode);
            } catch (err) {
                return false;
            }
        }

        function updateStepCompletion(level) {
            if (level?.playbackData) {
                completedSteps = [isMinimalPlaybackComplete()];
                return;
            }
            if (buildingStartingExpression || !level || !Array.isArray(level.steps)) {
                return;
            }
            if (!Array.isArray(completedSteps) || completedSteps.length !== level.steps.length) {
                completedSteps = new Array(level.steps.length).fill(false);
            }
            const nextStepIndex = completedSteps.findIndex(isComplete => !isComplete);
            if (nextStepIndex >= 0) {
                const matchedStepIndex = level.steps.findIndex((step, index) =>
                    index >= nextStepIndex &&
                    (!level.requireFullDemo || !isDemoModeActive() ||
                        (index < level.steps.length - 1 && demoStepIndex >= (prescribedGuide?.moveEnds[step.recordedMoveIndex] ?? step.actionEndIndex ?? 0))) &&
                    expressionMatchesParenthesizedText(step.expression)
                );
                if (matchedStepIndex >= 0) {
                    for (let index = nextStepIndex; index < matchedStepIndex; index++) {
                        completedSteps[index] = "skipped";
                    }
                    completedSteps[matchedStepIndex] = true;
                }
            }
            maybePrepareCompletedLevelExport(level);
        }

        function getStepCompletionStates(level) {
            if (!level || !Array.isArray(level.steps)) {
                return [];
            }
            if (!Array.isArray(completedSteps) || completedSteps.length !== level.steps.length) {
                completedSteps = new Array(level.steps.length).fill(false);
            }
            updateStepCompletion(level);
            return completedSteps.slice();
        }

        const COMPACT_TOOL_PAIRS = {
            factorProductOfInverses: "inverse", distributeInverseOverProduct: "inverse",
            commuteTerms: "commuteTerms", commuteFactors: "commuteFactors", numericalRewrite: "numericalRewrite",
            numericalEquivalence: "numericalRewrite",
            factorLeft: "distribute-left", distributeLeftToRight: "distribute-left",
            factorRight: "distribute-right", distributeRightToLeft: "distribute-right",
            insertIdentityAddZeroBottom: "additive-identity", insertIdentityMultiplyByOneRight: "multiplicative-identity",
            cancelOpposites: "additive-inverse", replaceOneWithInverseProduct: "multiplicative-inverse",
            cancelProductWithInverse: "multiplicative-inverse", insertDoubleInverse: "double-inverse",
            eliminateDoubleInverse: "double-inverse", insertZeroProductRight: "zero-product", zeroProduct: "zero-product"
        };

        function legacyBuilderNeedsProduct(action, value) {
            const builder = uiState.stage === "builder" ? uiState.expressionBuilder : null;
            const current = getDirectBuilderCurrentNode(builder);
            if (!current || isBuilderPlaceholder(current)) return false;
            return action === "enterInverse" || action === "value" && BUILDER_VARIABLES.includes(value) ||
                action === "digit" && current.type === "value" && current.value === "-1";
        }

        function performCompactButton(command) {
            const action = command === "inv" ? "enterInverse" : command.split(":")[0];
            const value = command.includes(":") ? command.slice(command.indexOf(":") + 1) : "";
            // Expand shortcuts only while importing a recording, never on learner input.
            if (legacyBuilderNeedsProduct(action, value) && !performBuilderAction("pendingOperation", "prod")) return false;
            if (command.startsWith("digit:")) return performBuilderAction("digit", command.slice(6));
            if (command.startsWith("value:")) return performBuilderAction("value", command.slice(6));
            if (command === "cycleVariable") {
                const current = getDirectBuilderCurrentNode(uiState.expressionBuilder);
                const index = BUILDER_VARIABLES.indexOf(current?.value);
                if (index < 0) return false;
                return performBuilderAction("cycleVariable", BUILDER_VARIABLES[(index + 1) % BUILDER_VARIABLES.length]);
            }
            if (command === "sum" || command === "prod") return performBuilderAction("pendingOperation", command);
            if (command === "inv") return performBuilderAction("enterInverse");
            if (["negativeOne", "submit"].includes(command)) return performBuilderAction(command);
            if (uiState.stage !== "idle" || !selection.node) return false;
            const resolved = command === "numericalRewrite" ? resolveContextualManualRewriteAction()
                : command === "commuteTerms" || command === "commuteFactors" ? resolveContextualCommuteTool(command)
                : resolveContextualRulePair(command);
            if (!resolved) return false;
            activateTool(resolved.toolName);
            return true;
        }

        function performCompactPosition(index) {
            const target = (compactReplayVersion === 1 ? ExplodedAlgebraMoves.targets(expressionRoot) : ExplodedAlgebraMoves.clickTargets(expressionRoot))[index];
            if (!target) return false;
            if (uiState.stage === "preview" && ["commuteTerms", "commuteFactors", "commute"].includes(uiState.activeTool)) {
                const path = findPathToNode(expressionRoot, selection.node);
                if (!path || !path.every((part, i) => part === target.path[i])) return false;
                return recordCommutePermutationChoice(target.path[path.length]);
            }
            if (uiState.stage !== "idle" || uiState.activeTool) return false;
            return growSelectionToInclude({ node: target.node, firstPart: target.firstPart || 0, lastPart: target.lastPart || 0 });
        }

        function compileCompactMoves(decoded) {
            const previousVersion = compactReplayVersion;
            compactReplayVersion = decoded.version;
            compilingMoves = true;
            try {
                startCreativeSession();
                for (let i = 0; i < decoded.events.length; i++) {
                    const event = decoded.events[i];
                    const ok = event.type === "position" ? performCompactPosition(event.index) : performCompactButton(event.command);
                    if (ok === false) throw new Error(`The recording cannot be replayed at action ${i + 1}.`);
                }
                if (selection.node && !uiState.activeTool && !buildingStartingExpression) recordCurrentSelectionForSolution();
                const source = getCurrentLevel();
                const unfinishedStart = buildingStartingExpression
                    ? getIntegratedBuilderCompletedRoot(uiState.expressionBuilder) : null;
                if (buildingStartingExpression && !unfinishedStart) {
                    throw new Error("This recording has no complete starting expression.");
                }
                const startExpression = unfinishedStart
                    ? expressionToFullyParenthesizedText(normalizeExpressionTree(unfinishedStart)) : source.startExpression;
                const finalExpression = unfinishedStart ? startExpression : getExpressionTextForTrace();
                return {
                    startExpression, finalExpression,
                    steps: [{ expression: startExpression }, { expression: finalExpression }],
                    variables: BUILDER_VARIABLES.slice(),
                    demo: { steps: clonePlainData(solutionRecorder.demoSteps) },
                    recordedActions: clonePlainData(solutionRecorder.actions)
                };
            } finally {
                compilingMoves = false;
                compactReplayVersion = previousVersion;
                clearSelection();
                clearInteraction();
            }
        }

        function makeMinimalPlaybackLevel(data) {
            // Validate the ordered pairs without removing repeated rewrites.
            const start = textToExpression(data.s), goal = textToExpression(data.g);
            for (const [from, to] of data.r) {
                const original = textToExpression(from), replacement = textToExpression(to);
                if (!isValidRecordedRewrite(original, replacement)) {
                    throw new Error("The exercise contains an invalid manual rewrite.");
                }
            }
            return {
                id: "shared-exercise", title: "Playback", kind: "interactive", playbackData: clonePlainData(data),
                startExpression: data.s, finalExpression: data.g,
                initialKatex: ExplodedAlgebraRenderer.expressionToKatex(start),
                finalKatex: ExplodedAlgebraRenderer.expressionToKatex(goal),
                steps: [{ expression: data.g }], variables: BUILDER_VARIABLES.slice()
            };
        }

        function getMovesFromRecordingText(text) {
            const recording = text.trim();
            if (!/^(https?:\/\/|file:\/\/)/i.test(recording)) return recording;
            const moves = new URL(recording).searchParams.get("moves");
            if (!moves) throw new Error("The exercise link needs a moves recording.");
            return moves;
        }

        function installCompactMoves(text) {
            const decoded = ExplodedAlgebraMoves.decode(getMovesFromRecordingText(text));
            const level = decoded.exercise ? makeMinimalPlaybackLevel(decoded.exercise) : compileCompactMoves(decoded);
            LEVELS.splice(0, LEVELS.length, level);
            currentLevelIndex = 0;
            startLoadedLevel(ASSISTANCE_MODES.playback);
            return getCurrentLevel();
        }

        function getCurrentMoveHistory() {
            solutionRecorder.finalExpression = getExpressionTextForTrace();
            return makeDemoOnlyLevelFromCurrentRun(completionExportCompletedAtDate || new Date());
        }

        function updateExerciseMenu(level) {
            resetRunButton.disabled = !level;
            downloadJsonButton.disabled = !level;
            if (loadedExerciseData) resetRunButton.setAttribute("aria-haspopup", "dialog");
            else resetRunButton.removeAttribute("aria-haspopup");
            const policyButton = document.querySelector('[data-workspace-action="toggleRewritePolicy"]');
            policyButton.hidden = !level?.creative;
            policyButton.textContent = freeRewritePolicy === "constant" ? "Allow All Equivalent Rewrites" : "Allow Constant Rewrites Only";
            policyButton.setAttribute("aria-pressed", String(freeRewritePolicy === "all"));
        }

        const STEP_PANEL_SCROLL_DURATION_MS = 2000;
        let stepPanelScrollAnimationFrame = null;
        let stepPanelScrollPending = false;
        let stepPanelScrollRequestId = 0;
        let lastRenderedStepProgress = null;

        function updateStepPanelScrollSpace() {
            const rows = levelContent.querySelectorAll(".problem-statement, .running-solution > .step-column");
            // Allow the third-to-last row to pass completely above the viewport,
            // even when the final two rows are shorter than the panel.
            if (rows.length < 3) {
                levelContent.style.paddingBottom = "";
                return;
            }
            let padding = Math.ceil(leftPanel.clientHeight);
            levelContent.style.paddingBottom = `${padding}px`;
            const thirdRowBottom = Math.ceil(leftPanel.scrollTop
                + rows[rows.length - 3].getBoundingClientRect().bottom
                - leftPanel.getBoundingClientRect().top);
            // The flex item can be shorter than its children. Its padding
            // first has to cover that overflow before it can extend the
            // panel's scroll range.
            const shortfall = Math.max(0,
                thirdRowBottom - (leftPanel.scrollHeight - leftPanel.clientHeight)
            );
            const childOverflow = Math.max(0, levelContent.scrollHeight - levelContent.clientHeight);
            padding += Math.ceil(shortfall + childOverflow);
            levelContent.style.paddingBottom = `${padding}px`;
        }

        function getStepPanelScrollTarget() {
            const rows = levelContent.querySelectorAll(".problem-statement, .running-solution > .step-column");
            if (rows.length < 3) {
                return 0;
            }
            const thirdFromLast = rows[rows.length - 3];
            const thirdRowBottom = Math.ceil(leftPanel.scrollTop
                + thirdFromLast.getBoundingClientRect().bottom
                - leftPanel.getBoundingClientRect().top);
            return Math.max(0, Math.min(
                thirdRowBottom,
                leftPanel.scrollHeight - leftPanel.clientHeight
            ));
        }

        function animateStepPanelScroll() {
            if (!leftPanel) {
                return;
            }
            if (stepPanelScrollAnimationFrame !== null) {
                cancelAnimationFrame(stepPanelScrollAnimationFrame);
                stepPanelScrollAnimationFrame = null;
            }

            const startTop = leftPanel.scrollTop;
            let endTop = getStepPanelScrollTarget();
            const reduceMotion = typeof window.matchMedia === "function"
                && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (Math.abs(endTop - startTop) < 1 || reduceMotion) {
                leftPanel.scrollTop = endTop;
                return;
            }

            let startTime = null;
            const tick = timestamp => {
                if (startTime === null) {
                    startTime = timestamp;
                }
                const progress = Math.min(1, (timestamp - startTime) / STEP_PANEL_SCROLL_DURATION_MS);
                const easedProgress = progress < 0.5
                    ? 4 * progress * progress * progress
                    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
                endTop = getStepPanelScrollTarget();
                leftPanel.scrollTop = startTop + (endTop - startTop) * easedProgress;
                if (progress < 1) {
                    stepPanelScrollAnimationFrame = requestAnimationFrame(tick);
                } else {
                    leftPanel.scrollTop = endTop;
                    stepPanelScrollAnimationFrame = null;
                }
            };
            stepPanelScrollAnimationFrame = requestAnimationFrame(tick);
        }

        function syncConventionalStepsVisibility(level) {
            // Conventional notation now lives in the pannable workspace.
            // The former step-history panel remains only as a hidden
            // compatibility mount for older loading and error paths.
            const hidden = !!level;
            document.body.classList.toggle("conventional-steps-hidden", hidden);
            if (leftPanel) leftPanel.hidden = true;
            return hidden;
        }

        function renderLevelInfo(levelIndex) {
            if (compilingMoves) return;
            const level = LEVELS[levelIndex];
            if (syncConventionalStepsVisibility(level)) {
                updateStepCompletion(level);
                levelContent.replaceChildren();
                updateExerciseMenu(level);
                return;
            }
            if (!level) {
                levelContent.innerHTML = "";
                updateExerciseMenu(null);
                return;
            }

            const activeBuilder = uiState.mode === "edit" && uiState.stage === "builder"
                ? uiState.expressionBuilder
                : null;
            if (activeBuilder) {
                const liveBuilderRoot = ["replaceOneWithInverseProduct", "insertZeroProduct", "cancelOpposites"].includes(activeBuilder.tool)
                    ? makeBuilderInsertionRoot(activeBuilder)
                    : activeBuilder.root;
                const liveKatex = ["replaceOneWithInverseProduct", "insertZeroProduct", "cancelOpposites"].includes(activeBuilder.tool)
                    ? ExplodedAlgebraRenderer.expressionToKatex(liveBuilderRoot)
                    : ExplodedAlgebraRenderer.expressionBuilderToKatex(liveBuilderRoot);
                const displayedLiveKatex = liveKatex || "\\phantom{0}";
                const selectedKatex = !activeBuilder.originalSelectedNode
                    ? ""
                    : ExplodedAlgebraRenderer.expressionToKatex(activeBuilder.originalSelectedNode);
                const selectedExpressionHtml = selectedKatex
                    ? `
                        <div class="solution-step builder-conventional-selected" aria-label="Selected expression">
                            <div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(selectedKatex)}"></span></div>
                        </div>
                    `
                    : "";
                levelContent.innerHTML = `
                    <div class="textbook-solution builder-conventional-live">
                        <section class="solution-section solution-column" aria-label="Current expression in conventional notation">
                            ${selectedExpressionHtml}
                            <div class="solution-step current-step builder-conventional-step" aria-label="Expression being constructed">
                                ${selectedKatex ? '<span class="builder-conventional-arrow" aria-hidden="true">→</span>' : ""}
                                <div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(displayedLiveKatex)}"></span></div>
                            </div>
                        </section>
                    </div>
                `;
                updateExerciseMenu(level);
                renderLeftPanelMath();
                scheduleTopPanelHeightUpdate(level);
                return;
            }

            const completion = getStepCompletionStates(level);
            const completedCount = completion.filter(Boolean).length;
            const shouldAnimateNewStep = lastRenderedStepProgress?.levelIndex === levelIndex
                && completedCount > lastRenderedStepProgress.completedCount;
            lastRenderedStepProgress = { levelIndex, completedCount };
            if (shouldAnimateNewStep) {
                stepPanelScrollPending = true;
                if (stepPanelScrollAnimationFrame !== null) {
                    cancelAnimationFrame(stepPanelScrollAnimationFrame);
                    stepPanelScrollAnimationFrame = null;
                }
            }
            const firstStep = level.steps && level.steps[0] ? level.steps[0] : null;
            const firstStepIsInitialExpression = !!firstStep && expressionTextsMatch(
                level.startExpression,
                firstStep.expression
            );
            const initialKatex = level.initialKatex || (
                firstStep
                    ? firstStep.afterKatex || firstStep.katex || firstStep.beforeKatex || level.startExpression
                    : level.startExpression
            );

            const currentStepIndex = completion.findIndex(isComplete => !isComplete);
            const firstSolutionStepIndex = firstStepIsInitialExpression ? 1 : 0;
            const lastVisibleStepIndex = currentStepIndex >= 0
                ? currentStepIndex
                : Math.max(0, (level.steps || []).length - 1);
            const visibleStepEntries = (level.steps || [])
                .slice(firstSolutionStepIndex, lastVisibleStepIndex + 1)
                .map((step, relativeIndex) => ({ step, index: firstSolutionStepIndex + relativeIndex }));
            const stepsHtml = visibleStepEntries
                .map(({ step, index }) => {
                const isSkipped = completion[index] === "skipped";
                const isComplete = completion[index] === true;
                const isCurrent = index === currentStepIndex;
                const completedKatex = step.afterKatex || step.katex || "";
                const displayKatex = !isComplete && !isSkipped && step.beforeKatex ? step.beforeKatex : completedKatex;
                const completedCheckHtml = isComplete
                    ? `<span class="completed-step-check" aria-label="Completed" title="Completed">✓</span>`
                    : isSkipped
                        ? `<span class="skipped-step-icon" aria-label="Skipped" title="Skipped">⏭︎</span>`
                        : "";
                return `
                    <div class="solution-column step-column ${isCurrent ? "current-step-column" : ""}">
                        <div class="solution-step step-card ${isComplete ? "completed-step" : ""} ${isSkipped ? "skipped-step" : ""} ${isCurrent ? "current-step" : ""} ${uiState.mode === "inspect" && uiState.inspectStepIndex === index ? "inspect-selected-step" : ""}" data-step-index="${index}">
                            <div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(displayKatex)}"></span></div>
                            ${completedCheckHtml}
                        </div>
                    </div>
                `;
            }).join("");

            levelContent.innerHTML = `
                <div class="textbook-solution">
                    <section class="solution-section solution-column problem-statement" aria-label="Problem statement">
                        <div class="solution-step problem-step-card completed-step" data-step-index="-1">
                            <div class="problem-expression" aria-label="Initial conventional expression">
                                <div class="math-block"><span class="katex-placeholder" data-expr="${escapeHtml(initialKatex)}"></span></div>
                            </div>
                            <span class="completed-step-check" aria-label="Completed" title="Completed">✓</span>
                        </div>
                    </section>
                    <section class="solution-section running-solution" aria-label="Running solution">
                        ${stepsHtml}
                    </section>
                </div>
            `;
            updateExerciseMenu(level);

            renderLeftPanelMath();
            scheduleTopPanelHeightUpdate(level);
            updateStepPanelScrollSpace();
            levelContent.querySelectorAll(".step-card").forEach(card => {
                card.addEventListener("click", event => {
                    if (STEP_PREVIEW_COMPARISON_DISABLED_FOR_NOW) {
                        // Preview comparison is disabled for now. Leave the listener
                        // here so it can be restored by changing the flag above.
                        event.stopPropagation();
                        return;
                    }

                    const stepIndex = Number(card.getAttribute("data-step-index"));

                    if (uiState.mode === "inspect") {
                        enterInspectMode(stepIndex);
                        event.stopPropagation();
                        return;
                    }

                    enterInspectMode(stepIndex);

                    // Do not let the same click that entered inspect mode
                    // immediately bubble up and exit inspect mode.
                    event.stopPropagation();
                });
            });

            const scrollRequestId = shouldAnimateNewStep
                ? ++stepPanelScrollRequestId : stepPanelScrollRequestId;
            if (shouldAnimateNewStep) {
                // The layout recalculation adjusts row sizes on the next frame.
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    if (scrollRequestId !== stepPanelScrollRequestId) return;
                    updateStepPanelScrollSpace();
                    leftPanel.scrollTop = 0;
                    stepPanelScrollPending = false;
                    animateStepPanelScroll();
                }));
            } else if (!stepPanelScrollPending && stepPanelScrollAnimationFrame === null) {
                requestAnimationFrame(() => {
                    if (scrollRequestId !== stepPanelScrollRequestId) return;
                    leftPanel.scrollTop = getStepPanelScrollTarget();
                });
            }

        }
        function loadLevel(levelIndex, openBuilder = false) {
            if (!restoringGuidedUndo) guidedUndoHistory = [];
            const level = LEVELS[levelIndex];
            if (!level) {
                return;
            }

            cancelWorkspaceIntroduction();
            closeRewriteMatching();
            matchingPracticeActive = false;
            document.body.classList.remove("matching-practice-active");
            document.getElementById("matchingPracticeHeader").hidden = true;
            stopWorkspaceMomentum();
            workspaceRewriteLists = null;
            workspaceEndpointPositions = null;
            if (level.recordingRewrites) level.playbackData.r = clonePlainData(level.recordingRewrites);
            currentLevelIndex = levelIndex;
            prescribedRewritesEnabled = exerciseMode === "have-some-rewrites-mode" || !!ExplodedAlgebraSession.modes[exerciseMode]?.shortcuts;
            numericalRewriteIndex = 0;
            prescribedGuide = prescribedRewritesEnabled ? makePrescribedNumericalGuide(level) : null;
            buildingStartingExpression = level.creative === true && openBuilder;
            if (!restoringGuidedUndo) sessionRecording = {
                started: Date.now(), origin: level.startExpression, building: [], solution: [], interactions: [], events: []
            };
            document.body.classList.toggle("creative-workspace", level.creative === true);
            resetDemoStateForCurrentLevel();
            resetSolutionRecorderForCurrentLevel();
            resetExpressionUndoHistory();
            completedSteps = new Array((level.steps || []).length).fill(false);
            lastRenderedStepProgress = null;
            stepPanelScrollRequestId++;
            stepPanelScrollPending = false;
            if (stepPanelScrollAnimationFrame !== null) {
                cancelAnimationFrame(stepPanelScrollAnimationFrame);
                stepPanelScrollAnimationFrame = null;
            }
            currentExpressionRoot = textToExpression(level.startExpression);
            currentExpressionRoot = normalizeExpressionTree(currentExpressionRoot);
            expressionRoot = currentExpressionRoot;
            workspaceZoom = 1;
            workspacePanX = 0;
            workspacePanY = 0;
            workspaceHomeLeft = null;
            workspaceHomeTop = null;
            if (!restoringGuidedUndo) initialWorkspaceBoxWidth = null;
            workspaceViewManuallyPanned = false;
            inspectSavedExpressionRoot = null;
            uiState.mode = "edit";
            uiState.inspectStepIndex = -1;
            document.body.classList.remove("inspect-mode");
            if (inspectExitButton) {
                inspectExitButton.classList.add("hidden");
            }
            clearSelection();
            clearInteraction();
            if (buildingStartingExpression) {
                selectWholeExpression();
                uiState.activeTool = "studentInitial";
                uiState.stage = "builder";
                beginExpressionBuilder("studentInitial");
                return;
            }
            layoutExpression(expressionRoot);
            updateStepCompletion(getCurrentLevel());
            renderLevelInfo(currentLevelIndex);
            renderCurrentExpressionDisplay();
            refreshStatus();
            drawExpression();
            resetWorkspacePanToDefault();
            stableExpressionState = captureExpressionUndoState();
            updateWorkspaceToolbar();
            if (level.playbackData && !compilingMoves && !restoringGuidedUndo) startWorkspaceIntroduction();
        }

        function selectWholeExpression() {
            if (!expressionRoot) {
                return false;
            }
            clearSelection();
            selection.status = "yes";
            selection.node = expressionRoot;
            selection.firstPart = 0;
            selection.lastPart = expressionRoot.type === "sum" || expressionRoot.type === "prod"
                ? Math.max(0, expressionRoot.args.length - 1)
                : 0;
            uiState.selectionRecorded = false;
            return true;
        }

        function setWorkspaceUtilityMenuOpen(open) {
            if (!workspaceUtilityMenuToggle || !workspaceUtilityMenuItems) {
                return;
            }
            const shouldOpen = !!open;
            workspaceUtilityMenuItems.classList.toggle("hidden", !shouldOpen);
            workspaceUtilityMenuToggle.setAttribute("aria-expanded", String(shouldOpen));
            workspaceUtilityMenuToggle.setAttribute("aria-label", shouldOpen ? "Close workspace menu" : "Open workspace menu");
            if (shouldOpen) {
                positionWorkspaceUtilityMenu();
            } else {
                setWorkspaceZoomMenuOpen(false);
            }
        }

        function setWorkspaceZoomMenuOpen(open) {
            workspaceZoomMenuToggle.setAttribute("aria-expanded", String(open));
            workspaceZoomMenuOptions.hidden = !open;
            if (!workspaceUtilityMenuItems.classList.contains("hidden")) positionWorkspaceUtilityMenu();
        }

        function positionWorkspaceUtilityMenu() {
            const button = workspaceUtilityMenuToggle.getBoundingClientRect();
            const bounds = getFloatingPaletteViewportBounds();
            workspaceUtilityMenuItems.style.maxWidth = `${bounds.right - bounds.left}px`;
            workspaceUtilityMenuItems.style.setProperty("--workspace-menu-max-width", `${bounds.right - bounds.left}px`);
            workspaceUtilityMenuItems.style.right = "0px";
            const menu = workspaceUtilityMenuItems.getBoundingClientRect();
            const left = Math.max(bounds.left, Math.min(menu.left, bounds.right - menu.width));
            workspaceUtilityMenuItems.style.right = `${menu.left - left}px`;
            const scale = parseFloat(window.getComputedStyle(workspaceUtilityMenuItems).getPropertyValue("--workspace-menu-scale")) || 1;
            const gap = 8 * scale;
            const above = button.top - bounds.top - gap;
            const below = bounds.bottom - button.bottom - gap;
            const opensDown = above < workspaceUtilityMenuItems.scrollHeight && below > above;
            workspaceUtilityMenuItems.classList.toggle("opens-down", opensDown);
            workspaceUtilityMenuItems.style.maxHeight = `${Math.max(1, opensDown ? below : above)}px`;
        }

        function resetCurrentRun() {
            if (matchingPracticeActive) { startMatchingPractice(); return; }
            if (loadedExerciseData) {
                document.getElementById("matchingPlaybackMenu").open = false;
                showExerciseModeChooser(loadedExerciseData, true);
            } else {
                loadLevel(currentLevelIndex, getCurrentLevel()?.creative);
            }
        }

        function initializeExplodedAlgebra() {
            SETTINGS.sumGap = 14;
            SETTINGS.productGap = 14;
            document.body.classList.toggle("preview-comparison-disabled", STEP_PREVIEW_COMPARISON_DISABLED_FOR_NOW);
            layoutFloatingPalette();
            setStepsTextSizePreference("medium");
            updatePanelResizeHandleOrientation();
            SETTINGS.operationStyle = "bare";
            SETTINGS.operationSize = "100";
            exerciseModeSelect.addEventListener("change", updateExerciseModeDescription);
            exerciseModeForm.addEventListener("submit", event => {
                event.preventDefault();
                try {
                    const mode = exerciseModeSelect.value;
                    launchJsonExercise(pendingExercise, mode);
                    if (pendingModeSwitch) {
                        playerQuery.set("mode", mode);
                        const url = new URL(window.location.href);
                        url.searchParams.set("mode", mode);
                        try { history.replaceState(null, "", url); } catch {}
                    }
                    pendingExercise = null;
                    pendingModeSwitch = false;
                    exerciseModeDialog.close();
                } catch (error) { document.getElementById("exerciseModeDescription").textContent = error.message; }
            });
            document.getElementById("exerciseModeCancel").addEventListener("click", () => exerciseModeDialog.close());
            document.getElementById("matchingResetRun").addEventListener("click", resetCurrentRun);
            document.getElementById("matchingPracticeNewSet").addEventListener("click", startMatchingPractice);
            exerciseModeDialog.addEventListener("close", () => {
                if (pendingExercise) {
                    pendingExercise = null;
                    pendingModeSwitch = false;
                    if (!getCurrentLevel()) startCreativeSession();
                }
            });
            for (const type of ["click", "pointerup", "keydown"]) document.addEventListener(type, event => {
                if (!sessionRecording || compilingMoves || restoringGuidedUndo || exerciseModeDialog.open) return;
                const target = event.target.closest?.("button, [data-workspace-exploded], svg") || event.target;
                sessionRecording.interactions.push({ type, at: Date.now() - sessionRecording.started,
                    target: target.id || target.tagName, data: { ...target.dataset },
                    ...(type === "keydown" ? { key: event.key } : { x: event.clientX, y: event.clientY }) });
            }, true);
            openExerciseForm.addEventListener("submit", event => {
                if (event.submitter?.value === "cancel") return;
                event.preventDefault();
                loadChosenLevelFile(levelFileInput.files[0]);
            });
            openExerciseDialog.addEventListener("close", () => {
                const target = rewriteMatchingRun ? rewriteMatchingStage : workspaceUtilityMenuToggle;
                target.focus({ preventScroll: true });
            });
            levelFileInput.addEventListener("change", async () => {
                const file = levelFileInput.files[0];
                if (!file) return;
                openExerciseError.hidden = true;
                openExerciseSubmit.disabled = true;
                try {
                    const text = (await file.text()).trim();
                    if (levelFileInput.files[0] !== file) return;
                    ExplodedAlgebraSession.validate(JSON.parse(text));
                } catch (error) {
                    openExerciseError.textContent = error.message;
                    openExerciseError.hidden = false;
                } finally {
                    if (levelFileInput.files[0] === file) openExerciseSubmit.disabled = false;
                }
            });
            if (workspaceToolbar) {
                workspaceToolbar.addEventListener("click", event => {
                    const button = event.target.closest("button");
                    if (!button || button.disabled) {
                        return;
                    }
                    if (button.dataset.workspaceAction === "undoExpression") {
                        const builder = uiState.expressionBuilder;
                        if (uiState.stage === "builder" && builder) {
                            performBuilderAction(isIntegratedExpressionBuilder(builder) ? "undo" : "undoBackspace");
                        } else {
                            undoExpressionStep();
                        }
                        return;
                    }
                });
            }
            if (workspaceUtilityMenu) {
                workspaceUtilityMenu.addEventListener("click", event => {
                    if (event.target.closest("#workspaceUtilityMenuToggle")) {
                        const open = workspaceUtilityMenuToggle.getAttribute("aria-expanded") !== "true";
                        setWorkspaceUtilityMenuOpen(open);
                        if (open) {
                            const firstItem = workspaceUtilityMenuItems.querySelector(':scope > button:not([hidden]):not([disabled])');
                            if (firstItem) firstItem.focus();
                        }
                        event.stopPropagation();
                        return;
                    }
                    const button = event.target.closest("button[data-workspace-action]");
                    if (!button || button.disabled) {
                        return;
                    }
                    if (button === workspaceZoomMenuToggle) {
                        setWorkspaceZoomMenuOpen(workspaceZoomMenuOptions.hidden);
                        event.stopPropagation();
                        return;
                    }
                    setWorkspaceUtilityMenuOpen(false);
                    if (button.dataset.workspaceAction === "zoomPreset") {
                        setWorkspaceZoomPreset(Number(button.dataset.zoom));
                        workspaceUtilityMenuToggle.focus({ preventScroll: true });
                    } else if (button.dataset.workspaceAction === "resetRun") {
                        resetCurrentRun();
                        if (!exerciseModeDialog.open) workspaceUtilityMenuToggle.focus();
                    } else if (button.dataset.workspaceAction === "openExercise") {
                        openExerciseForm.reset();
                        openExerciseError.hidden = true;
                        openExerciseDialog.showModal();
                    } else if (button.dataset.workspaceAction === "toggleRewritePolicy") {
                        if (!getCurrentLevel()?.creative) return;
                        freeRewritePolicy = freeRewritePolicy === "constant" ? "all" : "constant";
                        sessionRecording.interactions.push({ type: "rewritePolicy", value: freeRewritePolicy, at: Date.now() - sessionRecording.started });
                        updateExerciseMenu(getCurrentLevel());
                        workspaceUtilityMenuToggle.focus({ preventScroll: true });
                    } else if (button.dataset.workspaceAction === "downloadJson") {
                        workspaceUtilityMenuToggle.focus({ preventScroll: true });
                        try {
                            downloadSessionJson();
                        } catch (error) {
                            showWorkspaceError(error.message);
                        }
                    }
                    event.stopPropagation();
                });
                document.addEventListener("click", event => {
                    if (!workspaceUtilityMenu.contains(event.target)) {
                        setWorkspaceUtilityMenuOpen(false);
                    }
                });
                document.addEventListener("keydown", event => {
                    if (event.key === "Escape" && workspaceUtilityMenuToggle.getAttribute("aria-expanded") === "true") {
                        if (workspaceZoomMenuOptions.hidden) {
                            setWorkspaceUtilityMenuOpen(false);
                            workspaceUtilityMenuToggle.focus();
                        } else {
                            setWorkspaceZoomMenuOpen(false);
                            workspaceZoomMenuToggle.focus();
                        }
                        event.preventDefault();
                    }
                });
            }
            installTopPanelResizing();
            installFloatingPaletteInteractions();
            if (toolOptionMenu) {
                toolOptionMenu.addEventListener("click", event => {
                    const button = event.target.closest("button[data-tool-option]");
                    if (!button) {
                        return;
                    }
                    event.stopPropagation();
                    const toolName = button.dataset.toolOption;
                    if (!isDemoToolAllowed(toolName) || !isToolActuallyApplicable(toolName)) {
                        markToolButtonNotApplicable(button);
                        return;
                    }
                    hideToolOptionMenu();
                    activateTool(toolName);
                });
                document.addEventListener("click", event => {
                    const menuAnchor = event.target.closest && event.target.closest("button[data-rule-category]");
                    if (!toolOptionMenu.classList.contains("hidden") && !toolOptionMenu.contains(event.target) && !menuAnchor) {
                        hideToolOptionMenu();
                    }
                });
            }
            window.addEventListener("resize", scheduleResponsiveLayoutRecalculation);
            window.addEventListener("orientationchange", handlePanelOrientationChange);
            if (window.visualViewport) {
                window.visualViewport.addEventListener("resize", scheduleResponsiveLayoutRecalculation);
                window.visualViewport.addEventListener("scroll", scheduleResponsiveLayoutRecalculation);
            }
            if (screen.orientation && screen.orientation.addEventListener) {
                screen.orientation.addEventListener("change", handlePanelOrientationChange);
            }
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(scheduleResponsiveLayoutRecalculation);
            }
            if (typeof ResizeObserver === "function") {
                const stepsPanelResizeObserver = new ResizeObserver(() => {
                    scheduleStepsFontSizeRecalculation();
                });
                stepsPanelResizeObserver.observe(leftPanel);
                stepsPanelResizeObserver.observe(appContainer);
            }
            if (typeof MutationObserver === "function") {
                const stepsPanelContentObserver = new MutationObserver(() => {
                    scheduleStepsFontSizeRecalculation();
                });
                stepsPanelContentObserver.observe(leftPanel, {
                    childList: true,
                    subtree: true,
                    characterData: true
                });
            }
            if (builderDigitRail) {
                builderDigitRail.addEventListener("click", event => {
                    const button = event.target.closest("button[data-builder-action]");
                    if (!button || button.disabled) {
                        return;
                    }
                    performBuilderAction(button.dataset.builderAction, button.dataset.value || "");
                });
            }
            if (builderVariableRail) {
                builderVariableRail.addEventListener("click", event => {
                    const button = event.target.closest("button[data-builder-action]");
                    if (!button || button.disabled) {
                        return;
                    }
                    performBuilderAction(button.dataset.builderAction, button.dataset.value || "");
                });
                builderVariableRail.addEventListener("change", event => {
                    if (event.target.matches(".builder-extra-value") && event.target.value) {
                        const value = event.target.value;
                        event.target.value = "";
                        performBuilderAction("value", value);
                    }
                });
            }
            updateWorkspaceToolbar();
            loadInitialLevelFromNavigation();
            scheduleResponsiveLayoutRecalculation();

            document.addEventListener("click", event => {
                if (uiState.mode !== "inspect") {
                    return;
                }

                exitInspectMode();
            });

            document.addEventListener("keydown", event => {
                if (event.defaultPrevented || openExerciseDialog.open || exerciseModeDialog.open ||
                    (event.key === "Enter" && workspaceUtilityMenu.contains(event.target))) {
                    return;
                }
                if (rewriteMatchingRun) {
                    if (event.key === "Escape" && !rewriteMatchingRun.busy && !rewriteMatchingRun.guided) {
                        setRewriteMatchingSelection(rewriteMatchingRun, null);
                    }
                    return;
                }
                if (event.key === "Escape" && toolOptionMenu && !toolOptionMenu.classList.contains("hidden")) {
                    const anchor = activeToolOptionAnchor;
                    hideToolOptionMenu();
                    if (anchor) {
                        anchor.focus();
                    }
                    return;
                }
                if (handleExpressionBuilderKeydown(event)) {
                    return;
                }
                if (
                    (event.ctrlKey || event.metaKey)
                    && !event.altKey
                    && String(event.key).toLowerCase() === "z"
                    && uiState.mode === "edit"
                    && uiState.stage !== "builder"
                    && !(event.target && event.target.closest && event.target.closest("input, textarea, select, [contenteditable='true']"))
                ) {
                    event.preventDefault();
                    undoExpressionStep();
                    return;
                }
                if (event.key === "Escape" && uiState.mode === "inspect") {
                    exitInspectMode();
                }
            });
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", initializeExplodedAlgebra, { once: true });
        } else {
            // The JSON loader can finish after DOMContentLoaded. Queue startup so
            // this file's remaining declarations are initialized first.
            queueMicrotask(initializeExplodedAlgebra);
        }

        function getExpressionBounds() {
            if (workspaceDisplayBounds) {
                return { ...workspaceDisplayBounds };
            }
            return {
                left: expressionRoot.left(),
                top: expressionRoot.top(),
                right: expressionRoot.right(),
                bottom: expressionRoot.bottom()
            };
        }

        function getFloatingMenuBounds() {
            if (floatingToolMenu.classList.contains("hidden")) {
                return null;
            }

            const x = uiState.floatingMenuX;
            const y = uiState.floatingMenuY;
            const width = floatingToolMenu.offsetWidth || 0;
            const height = floatingToolMenu.offsetHeight || 0;

            return {
                left: x,
                top: y,
                right: x + width,
                bottom: y + height
            };
        }

        function resizeSvgToFitContent() {
            layoutExpression(expressionRoot);

            const padding = 40;
            const mainWidth = svgContainer.clientWidth;
            const mainHeight = svgContainer.clientHeight;
            const expressionWidth = expressionRoot.layout.width;
            const expressionHeight = expressionRoot.layout.height;

            let neededWidth = Math.max(mainWidth, Math.ceil(expressionWidth + padding * 2));
            let neededHeight = Math.max(mainHeight, Math.ceil(expressionHeight + padding * 2));

            const menuBounds = getFloatingMenuBounds();
            if (menuBounds) {
                neededWidth = Math.max(neededWidth, Math.ceil(menuBounds.right + padding));
                neededHeight = Math.max(neededHeight, Math.ceil(menuBounds.bottom + padding));
            }

            if (getSvgWidth(workspaceSvg) !== neededWidth || getSvgHeight(workspaceSvg) !== neededHeight) {
                setSvgSize(workspaceSvg, neededWidth, neededHeight);
            }

            ctx.font = SETTINGS.textFont;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            layoutExpression(expressionRoot);
            applyWorkspaceZoomSizing();
        }

ctx.font = SETTINGS.textFont;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        let workspacePointerStart = null;
        const workspacePointers = new Map();
        let workspacePinchStart = null;
        let workspaceMomentumFrame = null;
        const selection = {
            status: "no",
            node: null,
            firstPart: -1,
            lastPart: -1,
            clicks: []
        };

        const uiState = {
            activeTool: null,
            stage: "idle",
            chosenDirection: null,
            chosenIdentity: null,
            inputText: "",
            expressionBuilder: null,
            message: "",
            commuteSelectedIndex: -1,
            commuteOrder: [],
            previewColors: null,
            postviewData: null,
            postviewTimerId: null,
            previewTimerId: null,
            showFloatingMenu: true,
            activeToolCategory: null,
            toolMode: TOOL_MODES.plain,
            toolNotationMode: "categories",
            zeroProductOrientation: "left",
            floatingMenuX: 0,
            floatingMenuY: 0,
            selectionRecorded: false,
            mode: "edit",
            inspectStepIndex: -1
        };

        const WORKSPACE_ZOOM_MIN = 0.5;
        const WORKSPACE_ZOOM_MAX = 3;
        const WORKSPACE_ZOOM_STEP = 1.25;
        let workspaceZoom = 1;
        let workspacePanX = 0;
        let workspacePanY = 0;
        let workspaceDisplayBounds = null;
        let workspaceSceneBounds = null;
        let workspaceHomeLeft = null;
        let workspaceHomeTop = null;
        let workspaceEndpointPositions = null;
        let workspaceRewriteLists = null;
        let workspaceRewriteFlight = null;
        let workspaceRewritePreview = null;
        let workspaceIntroduction = null;
        let workspaceViewManuallyPanned = false;
        let responsiveLayoutFrame = null;
        let pendingResponsiveWorkspaceView = null;
        function applyWorkspaceZoomSizing() {
            const width = getSvgWidth(workspaceSvg);
            const height = getSvgHeight(workspaceSvg);
            const scaledWidth = width * workspaceZoom;
            const scaledHeight = height * workspaceZoom;
            workspaceSvg.style.width = `${scaledWidth}px`;
            workspaceSvg.style.height = `${scaledHeight}px`;
            workspaceSvg.style.marginLeft = "0px";
            workspaceSvg.style.marginTop = "0px";
            applyWorkspaceContentTransform();
        }

        function applyWorkspaceContentTransform() {
            workspaceSvg.style.transform = `translate3d(${workspacePanX}px, ${workspacePanY}px, 0)`;
            positionNextWorkspaceRewrite();
            positionWorkspaceIntroduction();
        }

        function updateWorkspaceToolbar() {
            if (compilingMoves) return;
            if (!workspaceToolbar) {
                return;
            }
            const undoExpressionButton = workspaceToolbar.querySelector('button[data-workspace-action="undoExpression"]');
            const builder = uiState.stage === "builder" ? uiState.expressionBuilder : null;
            if (undoExpressionButton) {
                undoExpressionButton.disabled = !builder && (isDemoModeActive()
                    ? guidedUndoHistory.length === 0
                    : expressionUndoHistory.length === 0 || !isDemoUndoAllowed());
                const cancelIsNext = builder && getCurrentDemoStep()?.type === "builder" && getCurrentDemoStep().action === "cancel";
                undoExpressionButton.setAttribute("aria-label", cancelIsNext ? "Cancel recorded rewrite entry"
                    : isDemoModeActive() ? "Undo previous guided action"
                    : builder ? "Undo builder entry" : "Undo previous expression or selection step");
                undoExpressionButton.setAttribute("aria-keyshortcuts", builder ? "Backspace Delete" : "Control+Z Meta+Z");
            }
            workspaceToolbar.querySelectorAll(".demo-target-button,.demo-blocked-button").forEach(button => {
                button.classList.remove("demo-target-button", "demo-blocked-button");
            });
            if (isDemoModeActive()) {
                const step = getCurrentDemoStep();
                if (undoExpressionButton) {
                    const undoIsNext = step?.type === "undo" || (step?.type === "builder" && ["undo", "undoBackspace", "cancel"].includes(step.action));
                    undoExpressionButton.classList.toggle("demo-target-button", undoIsNext);
                    undoExpressionButton.classList.toggle("demo-blocked-button", undoExpressionButton.disabled);
                }
            }
        }

        function updateSidePanelColumns() {
            const sidePanel = document.querySelector(".quadrant-tools");
            if (!sidePanel || !appContainer) {
                return;
            }

            sidePanel.classList.remove("two-column-tools");
            if (builderInputRail) {
                builderInputRail.classList.remove("two-columns");
            }
            appContainer.classList.remove("side-panel-two-columns");
        }

        const WORKSPACE_PAN_MIN_VISIBLE = 32;
        const WORKSPACE_FLING_SAMPLE_MS = 100;
        const WORKSPACE_FLING_RELEASE_MS = 75;
        const WORKSPACE_FLING_DECAY_MS = 180;
        const WORKSPACE_FLING_MIN_SPEED = 0.06;
        const WORKSPACE_FLING_MAX_SPEED = 3.5;

        function getWorkspaceContentBounds() {
            const bounds = workspaceSceneBounds ? { ...workspaceSceneBounds } : getExpressionBounds();
            const outlinePadding = SETTINGS.expressionOutline === false ? 0
                : Number.isFinite(SETTINGS.expressionOutlinePadding) ? SETTINGS.expressionOutlinePadding : getSelectionMargin();
            bounds.left -= outlinePadding;
            bounds.top -= outlinePadding;
            bounds.right += outlinePadding;
            bounds.bottom += outlinePadding;
            return bounds;
        }

        function clampWorkspacePan(x, y) {
            if (!expressionRoot) {
                return { x: 0, y: 0 };
            }

            const bounds = getWorkspaceContentBounds();
            const scaledLeft = bounds.left * workspaceZoom;
            const scaledTop = bounds.top * workspaceZoom;
            const scaledRight = bounds.right * workspaceZoom;
            const scaledBottom = bounds.bottom * workspaceZoom;
            const expressionWidth = Math.max(1, scaledRight - scaledLeft);
            const expressionHeight = Math.max(1, scaledBottom - scaledTop);
            const visibleX = Math.min(WORKSPACE_PAN_MIN_VISIBLE, expressionWidth);
            const visibleY = Math.min(WORKSPACE_PAN_MIN_VISIBLE, expressionHeight);
            const minimumX = visibleX - scaledRight;
            const maximumX = svgContainer.clientWidth - visibleX - scaledLeft;
            const minimumY = visibleY - scaledBottom;
            const maximumY = svgContainer.clientHeight - visibleY - scaledTop;

            return {
                x: Math.max(minimumX, Math.min(x, maximumX)),
                y: Math.max(minimumY, Math.min(y, maximumY))
            };
        }

        function getDefaultWorkspacePan() {
            if (!expressionRoot || !svgContainer) {
                return { x: 0, y: 0 };
            }
            const contentBounds = getWorkspaceContentBounds();
            const containerBounds = svgContainer.getBoundingClientRect();
            const viewportBounds = getWorkspaceViewportOrigin();
            const viewLeft = workspaceHomeLeft ?? contentBounds.left;
            const viewTop = workspaceHomeTop ?? contentBounds.top;
            return clampWorkspacePan(
                viewportBounds.left - containerBounds.left - viewLeft * workspaceZoom,
                viewportBounds.top - containerBounds.top - viewTop * workspaceZoom
            );
        }

        function resetWorkspacePanToDefault() {
            stopWorkspaceMomentum();
            const defaultPan = getDefaultWorkspacePan();
            setWorkspacePan(defaultPan.x, defaultPan.y);
        }

        function setWorkspacePan(x, y) {
            const clamped = clampWorkspacePan(x, y);
            workspacePanX = clamped.x;
            workspacePanY = clamped.y;
            applyWorkspaceContentTransform();
        }

        function setWorkspaceZoomPreset(zoom) {
            workspaceZoom = zoom;
            workspaceViewManuallyPanned = false;
            applyWorkspaceZoomSizing();
            resetWorkspacePanToDefault();
        }

        function captureWorkspaceView() {
            if (!expressionRoot || !svgContainer.clientWidth || !svgContainer.clientHeight) {
                return null;
            }
            const bounds = getExpressionBounds();
            const expressionWidth = Math.max(1, bounds.right - bounds.left);
            const expressionHeight = Math.max(1, bounds.bottom - bounds.top);
            const centerX = (svgContainer.clientWidth / 2 - workspacePanX) / workspaceZoom;
            const centerY = (svgContainer.clientHeight / 2 - workspacePanY) / workspaceZoom;
            return {
                zoom: workspaceZoom,
                expressionXRatio: (centerX - bounds.left) / expressionWidth,
                expressionYRatio: (centerY - bounds.top) / expressionHeight
            };
        }

        function restoreWorkspaceView(view) {
            if (!view || !expressionRoot) {
                return;
            }
            workspaceZoom = Math.max(WORKSPACE_ZOOM_MIN, Math.min(WORKSPACE_ZOOM_MAX, view.zoom));
            applyWorkspaceZoomSizing();
            const bounds = getExpressionBounds();
            const expressionWidth = Math.max(1, bounds.right - bounds.left);
            const expressionHeight = Math.max(1, bounds.bottom - bounds.top);
            const centerX = bounds.left + view.expressionXRatio * expressionWidth;
            const centerY = bounds.top + view.expressionYRatio * expressionHeight;
            setWorkspacePan(
                svgContainer.clientWidth / 2 - centerX * workspaceZoom,
                svgContainer.clientHeight / 2 - centerY * workspaceZoom
            );
        }

        const WORKSPACE_INTRODUCTION_HOLD_MS = 3000;
        const WORKSPACE_INTRODUCTION_PAN_MS = 900;
        const WORKSPACE_ENDPOINT_GAP = 48;
        const WORKSPACE_INTRODUCTION_GAP = 16;

        function getWorkspaceIntroductionWidth(lists, zoom) {
            const width = lists.original.width + WORKSPACE_ENDPOINT_GAP + lists.destination.width;
            return Math.min(Math.max(1, svgContainer.clientWidth - 24), Math.max(240, width * zoom));
        }

        function positionWorkspaceIntroduction() {
            const lists = workspaceRewriteLists;
            if (!workspaceIntroduction || !lists?.endpoints) return;
            const panel = document.getElementById("workspaceIntroduction");
            const { origin, destination } = lists.endpoints;
            const bottom = Math.max(origin.y + lists.original.height, destination.y + lists.destination.height);
            panel.style.left = `${origin.x * workspaceZoom + workspacePanX}px`;
            panel.style.top = `${bottom * workspaceZoom + workspacePanY + WORKSPACE_INTRODUCTION_GAP}px`;
            panel.style.width = `${getWorkspaceIntroductionWidth(lists, workspaceZoom)}px`;
        }

        function getWorkspaceOverviewZoom(lists) {
            const width = lists.original.width + WORKSPACE_ENDPOINT_GAP + lists.destination.width;
            const height = Math.max(lists.original.height, lists.destination.height);
            const panel = document.getElementById("workspaceIntroduction");
            let zoom = Math.min(1, Math.max(1, svgContainer.clientWidth - 24) / width);
            for (let pass = 0; pass < 6; pass++) {
                panel.style.width = `${getWorkspaceIntroductionWidth(lists, zoom)}px`;
                const reserved = panel.getBoundingClientRect().height + WORKSPACE_INTRODUCTION_GAP + 12;
                const fitted = Math.min(zoom, Math.max(1, svgContainer.clientHeight - reserved) / height);
                if (zoom - fitted < 0.0001) return fitted;
                zoom = fitted;
            }
            return zoom;
        }

        function frameWorkspaceEndpoints() {
            const lists = workspaceRewriteLists;
            if (!lists?.endpoints) return;
            workspaceZoom = getWorkspaceOverviewZoom(lists);
            applyWorkspaceZoomSizing();
            const { origin } = lists.endpoints;
            const container = svgContainer.getBoundingClientRect();
            const viewport = getWorkspaceViewportOrigin();
            setWorkspacePan(viewport.left - container.left - origin.x * workspaceZoom,
                viewport.top - container.top - origin.y * workspaceZoom);
        }

        function cancelWorkspaceIntroduction() {
            const introduction = workspaceIntroduction;
            if (!introduction) return null;
            clearTimeout(introduction.timer);
            cancelAnimationFrame(introduction.frame);
            workspaceIntroduction = null;
            document.body.classList.remove("workspace-introduction-active");
            delete workspaceSvg.dataset.introductionPhase;
            document.getElementById("workspaceIntroduction").hidden = true;
            document.getElementById("workspaceIntroductionCountdown").hidden = true;
            bottomControlsPanel.inert = false;
            return introduction;
        }

        function finishWorkspaceIntroduction() {
            const introduction = cancelWorkspaceIntroduction();
            if (!introduction) return;
            workspaceZoom = 1;
            applyWorkspaceZoomSizing();
            resetWorkspacePanToDefault();
            introduction.onComplete?.();
        }

        function startWorkspaceIntroduction(onComplete) {
            cancelWorkspaceIntroduction();
            if (!workspaceRewriteLists?.endpoints) { onComplete?.(); return; }
            const introduction = { timer: null, frame: null, phase: "hold", onComplete };
            workspaceIntroduction = introduction;
            document.body.classList.add("workspace-introduction-active");
            workspaceSvg.dataset.introductionPhase = "hold";
            document.getElementById("workspaceIntroduction").hidden = false;
            const countdown = document.getElementById("workspaceIntroductionCountdown");
            countdown.textContent = "3";
            countdown.hidden = false;
            bottomControlsPanel.inert = true;
            frameWorkspaceEndpoints();
            const deadline = performance.now() + WORKSPACE_INTRODUCTION_HOLD_MS;
            const countDown = () => {
                if (workspaceIntroduction !== introduction) return;
                const remaining = deadline - performance.now();
                if (remaining > 0) {
                    countdown.textContent = String(Math.ceil(remaining / 1000));
                    introduction.timer = setTimeout(countDown, Math.min(1000, remaining));
                    return;
                }
                countdown.hidden = true;
                if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
                    finishWorkspaceIntroduction();
                    return;
                }
                introduction.phase = "panning";
                workspaceSvg.dataset.introductionPhase = "panning";
                const from = { x: workspacePanX, y: workspacePanY, zoom: workspaceZoom };
                let started;
                const tick = time => {
                    if (workspaceIntroduction !== introduction) return;
                    started ??= time;
                    const elapsed = Math.min(1, (time - started) / WORKSPACE_INTRODUCTION_PAN_MS);
                    const progress = elapsed * elapsed * (3 - 2 * elapsed);
                    workspaceZoom = from.zoom + (1 - from.zoom) * progress;
                    applyWorkspaceZoomSizing();
                    const target = getDefaultWorkspacePan();
                    setWorkspacePan(from.x + (target.x - from.x) * progress, from.y + (target.y - from.y) * progress);
                    if (elapsed < 1) introduction.frame = requestAnimationFrame(tick);
                    else finishWorkspaceIntroduction();
                };
                introduction.frame = requestAnimationFrame(tick);
            };
            introduction.timer = setTimeout(countDown, 1000);
        }

        document.getElementById("skipWorkspaceIntroduction").addEventListener("click", finishWorkspaceIntroduction);

        function scheduleResponsiveLayoutRecalculation() {
            stopWorkspaceMomentum();
            if (workspaceViewManuallyPanned) {
                pendingResponsiveWorkspaceView = captureWorkspaceView();
            } else {
                pendingResponsiveWorkspaceView = null;
            }
            if (responsiveLayoutFrame !== null) {
                cancelAnimationFrame(responsiveLayoutFrame);
            }
            responsiveLayoutFrame = requestAnimationFrame(() => {
                responsiveLayoutFrame = null;
                updatePanelResizeHandleOrientation();
                layoutConventionalPanel();
                layoutFloatingPalette();
                renderCurrentExpressionDisplay();
                if (expressionRoot) {
                    drawExpression();
                }
                if (rewriteMatchingRun?.practice) fitMatchingPracticeBoard();
                if (workspaceIntroduction) {
                    if (workspaceIntroduction.phase === "hold") frameWorkspaceEndpoints();
                } else if (pendingResponsiveWorkspaceView) {
                    restoreWorkspaceView(pendingResponsiveWorkspaceView);
                } else if (!workspaceViewManuallyPanned) {
                    resetWorkspacePanToDefault();
                }
                positionToolOptionMenu();
                updateSidePanelColumns();
                scheduleTopPanelHeightUpdate(getCurrentLevel());
                pendingResponsiveWorkspaceView = null;
            });
        }

        function setStatus(message) {
        }

        function textToExpression(text) {
            return parseParenthesizedExpressionStrict(text.trim());
        }

        function findMatchingCloseParen(s, openIndex) {
            if (s[openIndex] !== "(") {
                return -1;
            }

            let level = 0;
            for (let i = openIndex; i < s.length; i++) {
                if (s[i] === "(") {
                    level += 1;
                } else if (s[i] === ")") {
                    level -= 1;
                    if (level === 0) {
                        return i;
                    }
                    if (level < 0) {
                        return -1;
                    }
                }
            }

            return -1;
        }

        function isWrappedBySingleOuterPair(s) {
            if (!s.startsWith("(") || !s.endsWith(")")) {
                return false;
            }
            return findMatchingCloseParen(s, 0) === s.length - 1;
        }

        function splitTopLevelByOperator(s, operator) {
            const parts = [];
            let level = 0;
            let start = 0;

            for (let i = 0; i < s.length; i++) {
                const ch = s[i];
                if (ch === "(") {
                    level += 1;
                } else if (ch === ")") {
                    level -= 1;
                    if (level < 0) {
                        throw new Error("Too many closing parentheses.");
                    }
                } else if (ch === operator && level === 0) {
                    const part = s.slice(start, i).trim();
                    if (!part) {
                        throw new Error("Missing expression near " + operator + ".");
                    }
                    parts.push(part);
                    start = i + 1;
                }
            }

            if (level !== 0) {
                throw new Error("Unmatched parentheses.");
            }

            if (parts.length === 0) {
                return null;
            }

            const last = s.slice(start).trim();
            if (!last) {
                throw new Error("Missing expression after " + operator + ".");
            }
            parts.push(last);
            return parts;
        }

        function findTopLevelOperatorIndex(s, operator) {
            let level = 0;
            let found = -1;

            for (let i = 0; i < s.length; i++) {
                const ch = s[i];
                if (ch === "(") {
                    level += 1;
                } else if (ch === ")") {
                    level -= 1;
                    if (level < 0) {
                        throw new Error("Too many closing parentheses.");
                    }
                } else if (ch === operator && level === 0) {
                    if (found !== -1) {
                        throw new Error("Use parentheses to make " + operator + " unambiguous.");
                    }
                    found = i;
                }
            }

            if (level !== 0) {
                throw new Error("Unmatched parentheses.");
            }
            return found;
        }

        function parseParenthesizedExpressionStrict(source) {
            const s = String(source).trim().replace(/\s+/g, "");
            if (!s) {
                throw new Error("Empty expression.");
            }

            if (!isWrappedBySingleOuterPair(s)) {
                if (/^[A-Za-z][A-Za-z0-9_]*$/.test(s) || /^-?\d+(?:\.\d+)?$/.test(s)) {
                    return new ExprNode("value", [], s);
                }
                throw new Error("Every value and every operation must be enclosed in parentheses.");
            }

            const inside = s.slice(1, -1).trim();
            if (!inside) {
                throw new Error("Empty parentheses are not an expression.");
            }

            const sumParts = splitTopLevelByOperator(inside, "+");
            if (sumParts && sumParts.length > 1) {
                return new ExprNode("sum", sumParts.map(parseParenthesizedExpressionStrict), null);
            }

            const productParts = splitTopLevelByOperator(inside, "*");
            if (productParts && productParts.length > 1) {
                return new ExprNode("prod", productParts.map(parseParenthesizedExpressionStrict), null);
            }

            const quotientIndex = findTopLevelOperatorIndex(inside, "/");
            if (quotientIndex !== -1) {
                const numeratorText = inside.slice(0, quotientIndex).trim();
                const denominatorText = inside.slice(quotientIndex + 1).trim();
                if (!numeratorText || !denominatorText) {
                    throw new Error("A quotient needs both a numerator and a denominator.");
                }
                const numerator = parseParenthesizedExpressionStrict(numeratorText);
                const denominator = parseParenthesizedExpressionStrict(denominatorText);
                if (numerator.type === "value" && numerator.value === "1") {
                    return makeInverseNode(denominator);
                }
                return normalizeExpressionTree(new ExprNode("prod", [numerator, makeInverseNode(denominator)], null));
            }

            if (isWrappedBySingleOuterPair(inside)) {
                return parseParenthesizedExpressionStrict(inside);
            }

            if (inside.includes(",")) {
                throw new Error("Use +, *, and / instead of commas.");
            }
            if (inside.includes("^")) {
                throw new Error("Write powers as repeated multiplication in exploded expressions.");
            }
            if (/[()+*/]/.test(inside)) {
                throw new Error("Could not parse this fully parenthesized expression.");
            }

            return new ExprNode("value", [], inside);
        }

        function tryParseParenthesizedExpression(text) {
            const s = String(text).trim();

            if (!s) {
                return { ok: false, error: "Enter an expression." };
            }

            try {
                const node = parseParenthesizedExpressionStrict(s);
                return { ok: true, node };
            } catch (err) {
                return { ok: false, error: err.message || "That is not valid fully parenthesized expression text." };
            }
        }

        function escapeHtml(value) {
            return String(value)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
        }

        function expressionToText(node) {
            return expressionToFullyParenthesizedText(node);
        }

        function expressionToFullyParenthesizedText(node) {
            if (!node) {
                return "";
            }

            if (node.type === "value") {
                return `(${node.value})`;
            }

            const parts = node.args.map(expressionToFullyParenthesizedText);

            if (node.type === "sum") {
                return `(${parts.join("+")})`;
            }

            if (node.type === "prod") {
                return `(${parts.join("*")})`;
            }

            if (node.type === "inv") {
                // Preserve the existing fully-parenthesized text format by
                // serializing the dedicated inverse operator as 1 divided by A.
                // The parser maps that form straight back to an inv node.
                return `((1)/${parts[0]})`;
            }

            return `(${expressionToText(node)})`;
        }

        function traversePreOrder(node, fn) {
            fn(node);
            for (const child of node.args) {
                traversePreOrder(child, fn);
            }
        }

        function cloneNode(node) {
            return new ExprNode(
                node.type,
                node.args.map(cloneNode),
                node.value
            );
        }

        function sameExpression(a, b) {
            if (!a || !b || a.type !== b.type) {
                return false;
            }
            if (a.type === "value") {
                return a.value === b.value;
            }
            if (a.args.length !== b.args.length) {
                return false;
            }
            for (let i = 0; i < a.args.length; i++) {
                if (!sameExpression(a.args[i], b.args[i])) {
                    return false;
                }
            }
            return true;
        }

        function normalizeCloneForMatching(node, omitUnitsBeforeInverses = false) {
            return node ? normalizeExpressionTree(cloneNode(node), omitUnitsBeforeInverses) : null;
        }

        function sameExpressionForMatching(a, b) {
            const omitUnitsBeforeInverses = true;
            return sameExpression(
                normalizeCloneForMatching(a, omitUnitsBeforeInverses),
                normalizeCloneForMatching(b, omitUnitsBeforeInverses)
            );
        }

        function getSumTermsForMatching(node) {
            const normalized = normalizeCloneForMatching(node);
            if (!normalized) {
                return [];
            }
            return normalized.type === "sum"
                ? normalized.args.map(cloneNode)
                : [normalized];
        }

        function getProductFactorsForMatching(node) {
            const normalized = normalizeCloneForMatching(node);
            if (!normalized) {
                return [];
            }
            return normalized.type === "prod"
                ? normalized.args.map(cloneNode)
                : [normalized];
        }

        function findMatchingNodeIndices(requiredNodes, candidateNodes, usedIndices = new Set(), excludeIndex = -1) {
            const matchedIndices = [];
            for (const requiredNode of requiredNodes) {
                let foundIndex = -1;
                for (let i = 0; i < candidateNodes.length; i++) {
                    if (i === excludeIndex || usedIndices.has(i) || matchedIndices.includes(i)) {
                        continue;
                    }
                    if (sameExpressionForMatching(candidateNodes[i], requiredNode)) {
                        foundIndex = i;
                        break;
                    }
                }
                if (foundIndex === -1) {
                    return null;
                }
                matchedIndices.push(foundIndex);
            }
            return matchedIndices;
        }

        function normalizeExpressionTree(node, omitUnitsBeforeInverses = false) {
            if (!node || node.type === "value") {
                return node;
            }

            node.args = node.args.map(child => normalizeExpressionTree(child, omitUnitsBeforeInverses));

            if (node.type === "sum" || node.type === "prod") {
                const flattenedArgs = [];
                for (const child of node.args) {
                    if (child.type === node.type) {
                        flattenedArgs.push(...child.args);
                    } else {
                        flattenedArgs.push(child);
                    }
                }
                if (omitUnitsBeforeInverses && node.type === "prod") {
                    // Flatten first so grouping cannot hide a 1 next to an inverse.
                    for (let i = flattenedArgs.length - 2; i >= 0; i--) {
                        if (isValueNode(flattenedArgs[i], 1) && isInvNode(flattenedArgs[i + 1])) {
                            flattenedArgs.splice(i, 1);
                        }
                    }
                }
                node.args = flattenedArgs;

                if (node.args.length === 0) {
                    return node.type === "sum"
                        ? new ExprNode("value", [], "0")
                        : new ExprNode("value", [], "1");
                }

                if (node.args.length === 1) {
                    return node.args[0];
                }
            }

            return node;
        }
        function finishOperation(options) {
            expressionRoot = normalizeExpressionTree(expressionRoot);
            syncCurrentExpressionRoot();
            const expressionChanged = rememberExpressionChangeForUndo();
            clearSelection();
            clearInteraction(options);
            layoutExpression(expressionRoot);
            if (expressionChanged && options?.transition) beginSimpleToolAnimation(options.transition);
            renderLevelInfo(currentLevelIndex);
            renderToolArea();
            refreshStatus();
            saveStableExpressionState(expressionChanged);
            drawExpression();
        }

        function layoutExpression(root) {
            if (root && root.isBuilderSequence) {
                layoutBuilderSequence(root);
                return;
            }
            layoutExpressionWithSettings(root, ctx, SETTINGS, SETTINGS.marginX, SETTINGS.marginY);
        }

        function layoutBuilderSequence(root) {
            layoutExpressionWithSettings(root, ctx, SETTINGS, SETTINGS.marginX, SETTINGS.marginY);
        }

        function drawBuilderSequence(builder) {
            drawNodeRecursive(builder.root);
            drawBuilderGroupingPrompt(builder);
        }

        function drawBuilderGroupingPrompt(builder) {
            const demoStep = getCurrentDemoStep();
            if (isDemoModeActive() && demoStep && demoStep.type === "builder" && demoStep.action === "groupOperator") {
                const targetSpec = parseIntegratedBuilderOperatorTarget(demoStep.value, builder);
                const targetSequence = targetSpec ? getNodeAtPath(builder.root, targetSpec.path) : null;
                const targetBox = targetSequence && (targetSequence.layout.builderOperatorBoxes || [])[targetSpec.index];
                if (targetBox) {
                    ctx.save();
                    ctx.strokeStyle = "#198038";
                    ctx.lineWidth = 4;
                    ctx.strokeRect(targetBox.x - 5, targetBox.y - 5, targetBox.width + 10, targetBox.height + 10);
                    ctx.restore();
                }
            }
        }

        function getExplodedBuilderDisplayRoot(builder = uiState.expressionBuilder) {
            if (isInContextReplacementBuilder(builder)) {
                return makeReplacementBuilderDisplayRoot(builder);
            }
            if (!isIntegratedExpressionBuilder(builder)) {
                return expressionRoot;
            }
            if (["replaceOneWithInverseProduct", "insertZeroProduct", "cancelOpposites"].includes(builder.tool)) {
                return makeBuilderInsertionRoot(builder);
            }
            return builder.root;
        }

        function isInContextReplacementBuilder(builder = uiState.expressionBuilder) {
            return !!builder && !!builder.mainRoot && !!builder.originalSelection &&
                isInContextReplacementTool(builder.tool);
        }

        function isInContextReplacementTool(toolName) {
            return isNumericalBuilderTool(toolName) ||
                ["replaceOneWithInverseProduct", "insertZeroProduct", "cancelOpposites"].includes(toolName);
        }

        function countReplacementEntrySymbols(node) {
            if (!node || node.isBuilderPlaceholder) return 0;
            if (node.type === "value") {
                // Negative one is entered as one dedicated value token. Other
                // values count each digit or variable that was entered.
                return String(node.value) === "-1" ? 1 : Array.from(String(node.value ?? "")).length;
            }
            const children = node.args.reduce((count, child) => count + countReplacementEntrySymbols(child), 0);
            const operations = node.isBuilderSequence
                ? (node.builderOperators || []).length
                : node.type === "inv" ? 1
                : ["sum", "prod"].includes(node.type) ? Math.max(0, node.args.length - 1) : 0;
            return children + operations;
        }

        function makeReplacementBuilderDisplayRoot(builder) {
            // This wrapper exists only in the display tree. Enclosing operations
            // and siblings account for the larger of the old and new expressions,
            // which share one overlaid region in the selected position.
            const entrySymbols = countReplacementEntrySymbols(builder.root);
            // Nothing is generated until A has content. Keep the live A tree
            // so grouping hit targets use its displayed position.
            const replacement = entrySymbols > 0 ? makeBuilderInsertionRoot(builder, builder.root) : builder.root;
            const preview = new ExprNode("rewritePreview", [
                cloneNode(builder.originalSelectedNode), replacement
            ], null);
            preview.isReplacementBuilderPreview = true;
            preview.preserveOriginalLayoutWhenEmpty = entrySymbols === 0;
            // Derive fading from surviving symbols, rather than clicks or undo
            // history: regrouping and redraws keep it steady; Undo restores it.
            preview.rewriteOriginalOpacity = 0.28 * Math.pow(0.5, entrySymbols);
            const originalSelection = builder.originalSelection;
            const copyContext = node => {
                if (node === originalSelection.node) {
                    if (!["sum", "prod"].includes(node.type) ||
                        originalSelection.firstPart === 0 && originalSelection.lastPart === node.args.length - 1) {
                        return preview;
                    }
                    // A selected range is still part of this enclosing operation,
                    // rather than a newly nested sum or product.
                    preview.rewriteRangeType = node.type;
                    return new ExprNode(node.type, [
                        ...node.args.slice(0, originalSelection.firstPart).map(cloneNode),
                        preview,
                        ...node.args.slice(originalSelection.lastPart + 1).map(cloneNode)
                    ], node.value);
                }
                return new ExprNode(node.type, node.args.map(copyContext), node.value);
            };
            return copyContext(builder.mainRoot);
        }

        function drawDistributionHighlight(drawingContext, settings, nodes, color, opacity, separators) {
            const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
            const addBox = (left, top, right, bottom) => {
                bounds.left = Math.min(bounds.left, left);
                bounds.top = Math.min(bounds.top, top);
                bounds.right = Math.max(bounds.right, right);
                bounds.bottom = Math.max(bounds.bottom, bottom);
            };
            const addSeparators = (node, first, last) => {
                const horizontal = node.type === "sum";
                const lines = horizontal ? node.layout.hLines : node.layout.vLines;
                const start = horizontal ? node.left() : node.top();
                const end = horizontal ? node.right() : node.bottom();
                const middle = (start + end) / 2;
                const style = horizontal ? settings.sumBeamStyle : settings.productBeamStyle;
                const beamHalf = style === "midline" ? getStructuralStrokeWidth(settings) / 2 : getOperatorHalfSize(settings);
                const markHalf = getOperationMarkGeometry(settings, node.type).width / 2;
                for (let i = Math.max(1, first); i <= Math.min(last, lines.length - 2); i++) {
                    const cross = horizontal ? relHLine(node, i) : relVLine(node, i);
                    if (horizontal) {
                        addBox(start, cross - beamHalf, end, cross + beamHalf);
                    } else {
                        addBox(cross - beamHalf, start, cross + beamHalf, end);
                    }

                    const centers = style === "endpoint-operators"
                        ? [middle, ...getEndpointOperatorCenters(start, end, beamHalf)] : [middle];
                    for (const center of centers) {
                        const x = horizontal ? center : cross;
                        const y = horizontal ? cross : center;
                        addBox(x - markHalf, y - markHalf, x + markHalf, y + markHalf);
                    }
                }
            };
            const addNode = node => {
                if (node.isBuilderPlaceholder) return;
                if (node.type === "value" || node.type === "inv") {
                    addBox(node.left(), node.top(), node.right(), node.bottom());
                    return;
                }
                node.args.forEach(addNode);
                if (node.type === "sum" || node.type === "prod") addSeparators(node, 1, node.args.length - 1);
            };
            nodes.forEach(addNode);
            if (separators) addSeparators(separators.node, separators.first, separators.last);
            if (bounds.left === Infinity) return;
            const padding = 2;
            drawShadingToContext({ rectangles: [{
                left: bounds.left - padding,
                top: bounds.top - padding,
                right: bounds.right + padding,
                bottom: bounds.bottom + padding,
                color,
                opacity
            }] }, drawingContext);
        }

        function drawDistributionProductHighlight(node, first, last, color, direction) {
            // The separator between the common factors and the term travels with the factors.
            const separators = { node, first: first + (direction === "right" ? 0 : 1), last: last + (direction === "left" ? 1 : 0) };
            drawDistributionHighlight(ctx, SETTINGS, node.args.slice(first, last + 1), color, SETTINGS.overlayAlpha, separators);
        }

        function makeDistributionAnimation(direction, reverse = false) {
            const original = reverse
                ? makeFactoredNode(getFactoringData(direction), direction)
                : cloneSelectedRangeNode();
            layoutExpressionWithSettings(original, ctx, SETTINGS, 0, 0);
            const sumIndex = direction === "left" ? original.args.length - 1 : 0;
            const sum = original.args[sumIndex];
            const factors = original.args.filter((_, i) => i !== sumIndex);
            const rows = sum.args.map(term => {
                const copiedFactors = factors.map(cloneNode), termCopy = cloneNode(term);
                const product = makeProductFromFactors(direction === "left" ? [...copiedFactors, termCopy] : [termCopy, ...copiedFactors]);
                return { product, factors: copiedFactors, term: termCopy };
            });
            const final = makeSumFromTerms(rows.map(row => row.product));
            layoutExpressionWithSettings(final, ctx, SETTINGS, 0, 0);
            const originalTerms = sum.args.map(term => ({ x: term.left(), y: term.top() }));
            const rowPositions = rows.map(row => ({
                x: row.product.left(), y: row.product.top(), width: row.product.layout.width, height: row.product.layout.height,
                termX: row.term.left(), termY: row.term.top(),
                factors: row.factors.map(factor => ({ x: factor.left(), y: factor.top() })),
                separators: row.product.layout.vLines.slice()
            }));
            const sumPosition = { x: sum.left(), y: sum.top(), width: sum.layout.width, height: sum.layout.height, lines: sum.layout.hLines.slice() };
            const factorPositions = factors.map(factor => ({ x: factor.left(), y: factor.top() }));
            const factorHeight = Math.max(...factors.map(factor => factor.layout.height));
            const originalSeparators = original.layout.vLines.slice();
            const originalHeight = original.layout.height, finalHeight = final.layout.height;
            const originalWidth = original.layout.width;
            const sprite = new ExprNode("animation", [], null);
            const model = { spacing: 0, separation: 0, alignment: 0, highlight: 0, frameId: null, sprite,
                needsSpacing: Math.abs(finalHeight - originalHeight) > 0.5 };
            sprite.animationWidth = originalWidth;
            sprite.animationHeight = originalHeight;
            const lerp = (a, b, t) => a + (b - a) * t;
            const mainRow = Math.floor(rows.length / 2);
            const offset = direction === "left" ? -12 : 12;
            const sumBeam = new ExprNode("sum", sum.args);
            const productBeams = rows.map(row => new ExprNode("prod", row.product.args));
            sprite.drawDistributionFrame = (drawingContext, settings) => {
                const x = sprite.left(), y = sprite.top();
                const { spacing, separation, alignment, highlight } = model;
                const height = sprite.animationHeight;
                // Fit the original bars to the factors as the opening highlight comes in.
                const fittedBarHeight = lerp(height, factorHeight, highlight);
                const fittedBarTop = (height - fittedBarHeight) / 2;
                const sumLeft = x + lerp(sumPosition.x, 0, alignment);
                const sumWidth = lerp(sumPosition.width, final.layout.width, alignment);
                sumBeam.layout = { ...sum.layout, x: sumLeft, y, width: sumWidth, height,
                    hLines: sumPosition.lines.map((line, i) => lerp(sumPosition.y + line, final.layout.hLines[i], spacing)) };
                drawNodeToContext(sumBeam, drawingContext, settings);

                sum.args.forEach((term, i) => {
                    const target = rowPositions[i];
                    placeNodeWithSettings(term, x + lerp(originalTerms[i].x, target.termX, alignment),
                        y + lerp(originalTerms[i].y, target.termY, spacing), settings);
                    const originalLayout = term.layout;
                    if (term.type === "prod" && alignment > 0) {
                        // This product's separators become part of the enclosing row when it flattens.
                        term.args.forEach(factor => drawNodeRecursiveToContext(factor, drawingContext, settings));
                        term.layout = { ...originalLayout, y: lerp(term.top(), y + target.y, alignment),
                            height: lerp(originalLayout.height, target.height, alignment) };
                        drawNodeToContext(term, drawingContext, settings);
                    } else {
                        drawNodeRecursiveToContext(term, drawingContext, settings);
                    }
                    if (highlight > 0) {
                        drawDistributionHighlight(drawingContext, settings, [term],
                            uiState.previewColors[i + 1], highlight * settings.overlayAlpha);
                    }
                    term.layout = originalLayout;
                });

                // A shared opacity keeps overlapping highlights from darkening as the copies separate.
                const highlights = document.createElementNS(SVG_NS, "g");
                highlights.dataset.distributionFactors = "";
                highlights.setAttribute("opacity", String(highlight * settings.overlayAlpha));
                const highlightContext = createSvgContext(highlights);
                const extraCopyOpacity = Math.min(1, 3 * separation);
                rows.forEach((row, i) => {
                    const opacity = i === mainRow ? 1 : extraCopyOpacity;
                    if (opacity === 0) return;
                    const target = rowPositions[i];
                    const beam = productBeams[i];
                    const top = y + lerp(fittedBarTop, target.y, separation);
                    const rowHeight = lerp(fittedBarHeight, target.height, separation);
                    const copyOffset = offset * separation;

                    let rowContext = drawingContext;
                    let copyGroup;
                    if (opacity < 1) {
                        copyGroup = document.createElementNS(SVG_NS, "g");
                        copyGroup.setAttribute("opacity", String(opacity));
                        rowContext = createSvgContext(copyGroup);
                    }
                    row.factors.forEach((factor, j) => {
                        placeNodeWithSettings(factor,
                            x + lerp(factorPositions[j].x + copyOffset, target.factors[j].x, alignment),
                            y + lerp(factorPositions[j].y + (height - originalHeight) / 2, target.factors[j].y, separation),
                            settings);
                        drawNodeRecursiveToContext(factor, rowContext, settings);
                    });
                    beam.layout = { ...row.product.layout, x, y: top, width: target.width, height: rowHeight,
                        vLines: target.separators.map((line, j) =>
                            lerp(originalSeparators[j] + copyOffset, target.x + line, alignment)) };
                    drawNodeToContext(beam, rowContext, settings);
                    if (copyGroup) drawingContext.appendSvgElement(copyGroup);
                    if (highlight > 0) {
                        drawDistributionHighlight(highlightContext, settings, row.factors, uiState.previewColors[0], opacity,
                            { node: beam, first: 1, last: beam.layout.vLines.length - 2 });
                    }
                });
                if (highlight > 0) drawingContext.appendSvgElement(highlights);
            };
            const replace = node => {
                if (node === selection.node) {
                    const before = node.args.slice(0, selection.firstPart).map(cloneNode);
                    const after = node.args.slice(selection.lastPart + 1).map(cloneNode);
                    return before.length || after.length ? new ExprNode(node.type, [...before, sprite, ...after]) : sprite;
                }
                return new ExprNode(node.type, node.args.map(replace), node.value);
            };
            model.displayRoot = replace(expressionRoot);
            model.update = (pose, progress, highlight = 1) => {
                model.spacing = pose === "spacing" ? progress : 1;
                model.separation = pose === "spacing" ? 0 : pose === "copies" ? progress : 1;
                model.alignment = pose === "alignment" ? progress : 0;
                model.highlight = highlight;
                sprite.animationHeight = lerp(originalHeight, finalHeight, model.spacing);
                sprite.animationWidth = lerp(originalWidth, final.layout.width, model.alignment);
            };
            return model;
        }

        function getCommutePose(model, chosen, openSlot) {
            const before = model.indices.slice(0, model.first);
            const remaining = model.indices.slice(model.first, model.last + 1).filter(index => !chosen.includes(index));
            const after = model.indices.slice(model.last + 1);
            const order = [...before, ...chosen, ...(openSlot ? [-1] : []), ...remaining, ...after];
            const children = order.map(index => index === -1 ? model.slot : model.items[index]);
            const root = new ExprNode(model.type, children);
            layoutExpressionWithSettings(root, ctx, SETTINGS, 0, 0);
            const positions = new Map(order.map((index, i) => [index, { x: children[i].left(), y: children[i].top() }]));
            const lines = model.vertical ? root.layout.hLines : root.layout.vLines;
            return {
                positions, bars: lines.slice(1, -1), slotBar: openSlot ? order.indexOf(-1) : null,
                width: root.layout.width, height: root.layout.height
            };
        }

        function drawCommuteFrame(model, drawingContext, settings) {
            const { from, to, progress: t, sprite, vertical } = model;
            const { x, y, width, height } = sprite.layout;
            const interpolate = (start, end) => start + (end - start) * t;
            const barCount = Math.max(from.bars.length, to.bars.length);
            const entering = from.bars.length < to.bars.length;
            const leaving = from.bars.length > to.bars.length;
            const slotBar = entering ? to.slotBar : leaving ? from.slotBar : null;
            const slot = from.positions.get(-1) || to.positions.get(-1);
            const barPosition = (pose, index) => {
                if (pose.bars.length === barCount) return pose.bars[index];
                if (index === slotBar) return vertical ? slot.y : slot.x;
                return pose.bars[index < slotBar ? index : index - 1];
            };
            const bars = Array.from({ length: barCount }, (_, index) =>
                interpolate(barPosition(from, index), barPosition(to, index)));
            const beam = model.beam;
            beam.layout = { ...sprite.layout, hLines: vertical ? [0, ...bars, height] : [0, height],
                vLines: vertical ? [0, width] : [0, ...bars, width] };
            drawNodeToContext(beam, drawingContext, settings, (_, index) => index - 1 === slotBar);
            if (slotBar !== null) {
                drawingContext.save();
                drawingContext.globalAlpha = entering ? t : 1 - t;
                drawNodeToContext(beam, drawingContext, settings, (_, index) => index - 1 !== slotBar);
                drawingContext.restore();
            }

            if (slot) {
                const start = from.positions.get(-1) || slot;
                const end = to.positions.get(-1) || slot;
                const marker = document.createElementNS(SVG_NS, "rect");
                const opacity = entering ? t : leaving ? 1 - t : 1;
                for (const [name, value] of Object.entries({
                    x: x + interpolate(start.x, end.x), y: y + interpolate(start.y, end.y),
                    width: model.slot.animationWidth, height: model.slot.animationHeight,
                    rx: 5, opacity, class: "workspace-commute-slot", "aria-hidden": "true"
                })) marker.setAttribute(name, value);
                drawingContext.appendSvgElement(marker);
            }

            model.items.forEach((item, index) => {
                const start = from.positions.get(index);
                const end = to.positions.get(index);
                // A small sideways arc keeps the two items legible while they cross.
                const arc = model.phase === "swap" && index >= model.first && index <= model.last
                    ? (index === model.first ? -1 : 1) * 18 * Math.sin(Math.PI * t) : 0;
                placeNodeWithSettings(item, x + interpolate(start.x, end.x) + (vertical ? arc : 0),
                    y + interpolate(start.y, end.y) + (vertical ? 0 : arc), settings);
                const group = document.createElementNS(SVG_NS, "g");
                group.dataset.commutePart = index;
                drawNodeRecursiveToContext(item, createSvgContext(group), settings);
                drawingContext.appendSvgElement(group);
            });
        }

        function makeCommuteAnimation() {
            const selected = selection.node;
            const items = selected.args.map(cloneNode);
            const first = selection.firstPart;
            const last = selection.lastPart;
            const type = selected.type;
            const slot = new ExprNode("animation");
            slot.drawDistributionFrame = () => {};
            slot.animationWidth = selected.args[first].layout.width;
            slot.animationHeight = selected.args[first].layout.height;
            const sprite = new ExprNode("animation");
            const model = { items, first, last, slot, sprite, type, vertical: type === "sum",
                indices: items.map((_, index) => index), beam: new ExprNode(type, items),
                frameId: null, phase: null, progress: 1 };
            model.from = model.to = getCommutePose(model, [], false);
            sprite.animationWidth = model.to.width;
            sprite.animationHeight = model.to.height;
            sprite.drawDistributionFrame = (drawingContext, settings) => drawCommuteFrame(model, drawingContext, settings);
            const replace = node => node === selected ? sprite : new ExprNode(node.type, node.args.map(replace), node.value);
            model.displayRoot = replace(expressionRoot);
            return model;
        }

        function animateCommute(model, order, openSlot, phase, duration, complete) {
            model.from = model.to;
            model.to = getCommutePose(model, order, openSlot);
            model.phase = phase;
            workspaceSvg.dataset.commutePhase = phase;
            const finish = () => {
                model.frameId = null;
                if (openSlot) workspaceSvg.dataset.commutePhase = "choose";
                complete();
            };
            const update = progress => {
                model.progress = progress;
                model.sprite.animationWidth = model.from.width + (model.to.width - model.from.width) * progress;
                model.sprite.animationHeight = model.from.height + (model.to.height - model.from.height) * progress;
            };
            if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
                update(1);
                finish();
                return;
            }
            let start;
            const tick = timestamp => {
                if (uiState.commuteAnimation !== model) return;
                start ??= timestamp;
                const time = Math.min(1, (timestamp - start) / duration);
                update(time * time * (3 - 2 * time));
                if (time === 1) finish();
                else {
                    drawExpression();
                    model.frameId = requestAnimationFrame(tick);
                }
            };
            model.frameId = requestAnimationFrame(tick);
        }

        function renderCommuteChoices() {
            refreshStatus();
            renderToolArea();
            drawExpression();
        }

        function beginCommuteAnimation() {
            stopWorkspaceMomentum();
            const model = makeCommuteAnimation();
            uiState.commuteAnimation = model;
            if (model.last - model.first === 1) {
                animateCommute(model, [model.last, model.first], false, "swap", 420,
                    () => applyCommuteRotationWithPostview("firstToLast", true));
            } else {
                animateCommute(model, [], true, "open-slot", 360, renderCommuteChoices);
            }
        }

        function getCommutePartAt(model, x, y) {
            if (model.frameId !== null) return -1;
            const margin = getSelectionMargin();
            return model.items.findIndex((item, index) => index >= model.first && index <= model.last &&
                !uiState.commuteOrder.includes(index) &&
                (model.vertical
                    ? x >= model.sprite.left() - margin && x <= model.sprite.right() + margin &&
                        y >= item.top() - margin && y <= item.bottom() + margin
                    : y >= model.sprite.top() - margin && y <= model.sprite.bottom() + margin &&
                        x >= item.left() - margin && x <= item.right() + margin));
        }

        function getSimpleToolParts(root) {
            const parts = [];
            const add = (node, layout, key, depth, foreground, neighbors = null) => {
                const sprite = new ExprNode(node.type, [], node.value);
                const sourceKey = neighbors ? `${node.type}:${neighbors.join(":")}` : node.id;
                parts.push({ sprite, layout, key, sourceKey, neighbors, depth, foreground,
                    x: layout.x + layout.width / 2, y: layout.y + layout.height / 2 });
            };
            const visit = (node, depth, foreground) => {
                if (node.type === "value") {
                    add(node, { ...node.layout }, `value:${node.value}`, depth, foreground);
                } else if (node.type === "inv") {
                    add(node, { ...node.layout }, expressionToFullyParenthesizedText(node), depth, foreground);
                    visit(node.args[0], depth + 1, SETTINGS.inverseDenominatorColor || "black");
                } else {
                    node.args.forEach(child => visit(child, depth + 1, foreground));
                    const sum = node.type === "sum";
                    const size = getOperatorThickness(SETTINGS);
                    for (let index = 1; index < node.args.length; index++) {
                        const layout = sum
                            ? { x: node.left(), y: relHLine(node, index) - size / 2, width: node.layout.width, height: size }
                            : { x: relVLine(node, index) - size / 2, y: node.top(), width: size, height: node.layout.height };
                        const neighbors = node.args.slice(index - 1, index + 1);
                        const key = `${node.type}:${neighbors.map(expressionToFullyParenthesizedText).join(":")}`;
                        add(node, layout, key, depth, foreground, neighbors.map(child => child.id));
                    }
                }
            };
            visit(root, 0, SETTINGS.expressionStrokeFill);
            return parts;
        }

        function matchSimpleToolParts(before, after) {
            const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
            const closest = (part, candidates, accepts) => {
                let best;
                for (const candidate of candidates) {
                    if (accepts(candidate) && (!best || distance(part, candidate) < distance(part, best))) best = candidate;
                }
                return best;
            };
            const unmatchedBefore = new Set(before);
            const unmatchedAfter = new Set(after);
            const pairs = [];
            const pair = (from, to) => {
                pairs.push({ part: to, from: from.layout, to: to.layout, startOpacity: 1, endOpacity: 1 });
                unmatchedBefore.delete(from);
                unmatchedAfter.delete(to);
            };
            const matchRemaining = accepts => {
                for (const from of unmatchedBefore) {
                    const to = closest(from, unmatchedAfter, candidate => accepts(from, candidate));
                    if (to) pair(from, to);
                }
            };

            // Unchanged nodes can shift in the layout. Reserve their exact counterparts
            // before matching newly built parts of the selected expression by appearance.
            const afterBySource = new Map(after.map(part => [part.sourceKey, part]));
            for (const from of before) {
                const to = afterBySource.get(from.sourceKey);
                if (to && unmatchedAfter.has(to)) pair(from, to);
            }
            // A separator at the edge of a rewrite still borders the same outside operand.
            matchRemaining((from, to) => from.neighbors && to.neighbors && from.sprite.type === to.sprite.type &&
                from.neighbors.some((id, side) => id === to.neighbors[side]));

            const changedBefore = [...unmatchedBefore];
            const changedAfter = [...unmatchedAfter];
            matchRemaining((from, to) => from.key === to.key);
            matchRemaining((from, to) => from.sprite.type !== "value" && from.sprite.type === to.sprite.type);
            for (const entering of [false, true]) {
                for (const part of entering ? unmatchedAfter : unmatchedBefore) {
                    const neighbor = closest(part, entering ? changedBefore : changedAfter, () => true) || part;
                    const nudge = delta => Math.max(-18, Math.min(18, delta * 0.45));
                    const faded = { ...part.layout, x: part.layout.x + nudge(neighbor.x - part.x),
                        y: part.layout.y + nudge(neighbor.y - part.y) };
                    pairs.push({ part, from: entering ? faded : part.layout, to: entering ? part.layout : faded,
                        startOpacity: entering ? 0 : 1, endOpacity: entering ? 1 : 0 });
                }
            }
            return pairs.sort((a, b) => a.part.depth - b.part.depth);
        }

        function drawSimpleToolFrame(pairs, progress, drawingContext, settings) {
            const interpolate = (a, b) => a + (b - a) * progress;
            for (const { part, from, to } of pairs) {
                part.sprite.layout = Object.fromEntries(Object.entries(to).map(([key, value]) =>
                    [key, typeof value === "number" ? interpolate(from[key], value) : value]));
            }
            for (const background of [true, false]) {
                for (const { part, startOpacity, endOpacity } of pairs) {
                    const { sprite, foreground } = part;
                    const { type, layout } = sprite;
                    if (background !== (type === "inv")) continue;
                    const opacity = interpolate(startOpacity, endOpacity);
                    if (opacity === 0) continue;
                    drawingContext.save();
                    drawingContext.globalAlpha = opacity;
                    if (type === "inv") {
                        drawInverseToContext(sprite, drawingContext, settings);
                    } else if (type === "value") {
                        drawValueNodeToContext(sprite, drawingContext, settings, foreground);
                    } else {
                        const x = layout.x + layout.width / 2;
                        const y = layout.y + layout.height / 2;
                        drawOperationBar(drawingContext, sprite, type, type === "sum" ? y : x, settings);
                        drawOperationMark(drawingContext, type, x, y, settings);
                    }
                    drawingContext.restore();
                }
            }
        }

        function getSimpleToolPose() {
            const { width, height } = expressionRoot.layout;
            return { width, height, parts: getSimpleToolParts(expressionRoot) };
        }

        function captureSimpleToolTransition() {
            if (compilingMoves || isDemoModeActive() ||
                window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
            layoutExpression(expressionRoot);
            return getSimpleToolPose();
        }

        function beginSimpleToolAnimation(before) {
            const after = getSimpleToolPose();
            const pairs = matchSimpleToolParts(before.parts, after.parts);
            const displayRoot = new ExprNode("animation");
            const animation = { displayRoot, frameId: null };
            const setProgress = progress => {
                displayRoot.animationWidth = before.width + (after.width - before.width) * progress;
                displayRoot.animationHeight = before.height + (after.height - before.height) * progress;
                displayRoot.drawDistributionFrame = (drawingContext, settings) =>
                    drawSimpleToolFrame(pairs, progress, drawingContext, settings);
            };
            setProgress(0);
            uiState.simpleToolAnimation = animation;
            workspaceSvg.setAttribute("data-tool-transition", "");
            let start;
            const tick = timestamp => {
                if (uiState.simpleToolAnimation !== animation) return;
                start ??= timestamp;
                const time = Math.min(1, (timestamp - start) / 420);
                if (time === 1) {
                    uiState.simpleToolAnimation = null;
                    workspaceSvg.removeAttribute("data-tool-transition");
                    refreshStatus();
                } else {
                    setProgress(time * time * (3 - 2 * time));
                    animation.frameId = requestAnimationFrame(tick);
                }
                drawExpression();
            };
            animation.frameId = requestAnimationFrame(tick);
        }

        function beginDistributionAnimation(direction, execute, reverse = false) {
            if (compilingMoves || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
                execute();
                return;
            }
            const phaseAttribute = reverse ? "data-factoring-phase" : "data-distribution-phase";
            hideFloatingMenu();
            const model = makeDistributionAnimation(direction, reverse);
            uiState.distributionAnimation = model;
            const movement = [
                { name: "spacing", duration: model.needsSpacing ? 1300 : 0 },
                { name: "before-copies", pose: "spacing", hold: 1, duration: 600 },
                { name: "copies", duration: 1550 },
                { name: "separated", pose: "copies", hold: 1, duration: 700 },
                { name: "alignment", duration: 1900 },
                { name: "aligned", pose: "alignment", hold: 1, duration: 700 }
            ];
            const startPose = reverse ? { pose: "alignment", hold: 1 } : { pose: "spacing", hold: 0 };
            const endPose = reverse ? { pose: "spacing", hold: 0 } : { pose: "alignment", hold: 1 };
            const phases = [
                { name: "highlight", ...startPose, fade: "in", duration: 650 },
                { name: "preview", ...startPose, duration: 750 },
                ...(reverse ? movement.reverse() : movement),
                { name: "fade", ...endPose, fade: "out", duration: 650 }
            ];
            let start = null;
            let previousPhase = null;
            const tick = timestamp => {
                if (uiState.distributionAnimation !== model) return;
                if (start === null) start = timestamp;

                let elapsed = (timestamp - start) * 2;
                const phase = phases.find(step => {
                    if (elapsed < step.duration) return true;
                    elapsed -= step.duration;
                    return false;
                });
                if (!phase) {
                    uiState.distributionAnimation = null;
                    workspaceSvg.setAttribute(phaseAttribute, "settled");
                    execute(true);
                    return;
                }

                if (phase !== previousPhase) workspaceSvg.setAttribute(phaseAttribute, phase.name);
                if (phase !== previousPhase || phase.hold === undefined || phase.fade) {
                    const t = elapsed / phase.duration;
                    const progress = t * t * (3 - 2 * t);
                    const highlight = phase.fade === "in" ? progress : phase.fade === "out" ? 1 - progress : 1;
                    model.update(phase.pose ?? phase.name, phase.hold ?? (reverse ? 1 - progress : progress), highlight);
                    drawExpression();
                    previousPhase = phase;
                }
                model.frameId = requestAnimationFrame(tick);
            };
            model.frameId = requestAnimationFrame(tick);
        }

        const REWRITE_LIST_GAP = 8;
        const REWRITE_COLUMN_GAP = 28;
        const REWRITE_EXPRESSION_GAP = 20;
        const WORKSPACE_EXPRESSION_LABEL_FONT = "600 12px system-ui, sans-serif";
        const WORKSPACE_EXPRESSION_LABEL_HEIGHT = 18;
        const WORKSPACE_EXPRESSION_LABEL_INSET = 8;

        function createWorkspaceExpressionLabel(text) {
            const element = document.createElementNS(SVG_NS, "g");
            element.setAttribute("class", "workspace-expression-label");
            element.setAttribute("aria-hidden", "true");
            const label = document.createElementNS(SVG_NS, "text");
            label.style.font = WORKSPACE_EXPRESSION_LABEL_FONT;
            label.setAttribute("x", WORKSPACE_EXPRESSION_LABEL_INSET);
            label.setAttribute("y", "14");
            label.textContent = text;
            element.appendChild(label);

            ctx.save();
            ctx.font = WORKSPACE_EXPRESSION_LABEL_FONT;
            const width = Math.ceil(ctx.measureText(text).width) + 2 * WORKSPACE_EXPRESSION_LABEL_INSET;
            ctx.restore();
            return { element, width };
        }

        function createWorkspaceEndpoint(text, name, label, outline, minWidth = 0) {
            const parsed = textToExpression(text);
            const root = normalizeExpressionTree(parsed);
            measureNodeWithContext(root, ctx, SETTINGS);
            const caption = createWorkspaceExpressionLabel(label);
            const padding = outline;
            const width = Math.max(root.layout.width + 2 * padding, caption.width, minWidth);
            const height = root.layout.height + 2 * padding + WORKSPACE_EXPRESSION_LABEL_HEIGHT;
            placeNodeWithSettings(root, (width - root.layout.width) / 2,
                padding + WORKSPACE_EXPRESSION_LABEL_HEIGHT, SETTINGS);

            const element = document.createElementNS(SVG_NS, "g");
            element.dataset.workspaceExploded = name;
            element.setAttribute("pointer-events", "none");
            element.setAttribute("role", "img");
            element.setAttribute("aria-label", `${label}: ${ExplodedAlgebraRenderer.expressionToCompactText(root, true).replace(/\s+/g, " ")}`);
            const face = document.createElementNS(SVG_NS, "rect");
            face.setAttribute("class", "workspace-playback-endpoint-face");
            face.style.strokeWidth = String(getStructuralStrokeWidth(SETTINGS));
            face.setAttribute("width", width);
            face.setAttribute("height", height);
            element.appendChild(face);
            drawNodeRecursiveToContext(root, createSvgContext(element), SETTINGS, isCommuteSeparatorHidden);
            element.appendChild(caption.element);
            return { element, width, height };
        }

        const REWRITE_CARD_PADDING = 10;

        function measureWorkspaceRewriteSide(name, text, x) {
            const root = textToExpression(text);
            measureNodeWithContext(root, ctx, SETTINGS);
            const padding = 2 * REWRITE_CARD_PADDING;
            return { name, root, x, width: root.layout.width + padding, height: root.layout.height + padding };
        }

        function drawWorkspaceRewriteNotation(side, target) {
            placeNodeWithSettings(side.root, REWRITE_CARD_PADDING, REWRITE_CARD_PADDING, SETTINGS);
            drawNodeRecursiveToContext(side.root, createSvgContext(target), SETTINGS, isCommuteSeparatorHidden);
        }

        function drawWorkspaceRewriteSide(side) {
            const group = document.createElementNS(SVG_NS, "g");
            group.dataset.rewriteSide = side.name;
            group.setAttribute("transform", `translate(${side.x} ${side.y})`);
            const face = document.createElementNS(SVG_NS, "rect");
            face.setAttribute("class", "workspace-rewrite-card-face");
            face.setAttribute("width", side.width);
            face.setAttribute("height", side.height);
            face.setAttribute("rx", "6");
            group.appendChild(face);

            drawWorkspaceRewriteNotation(side, group);
            return group;
        }

        function createWorkspaceRewriteCard(from, to, index, offsetX) {
            const beforeSide = measureWorkspaceRewriteSide("before", from, 0);
            const afterSide = measureWorkspaceRewriteSide("after", to, 0);
            const { width, height } = beforeSide;
            for (const side of [beforeSide, afterSide]) {
                side.y = 0;
                side.element = drawWorkspaceRewriteSide(side);
            }

            const element = document.createElementNS(SVG_NS, "g");
            element.dataset.rewriteIndex = index;
            element.setAttribute("class", "workspace-rewrite-card");
            element.setAttribute("aria-label", `Rewrite ${index + 1}, pre: ${from}`);
            const hitArea = document.createElementNS(SVG_NS, "rect");
            hitArea.setAttribute("class", "workspace-rewrite-card-hit-area");
            hitArea.setAttribute("width", width);
            hitArea.setAttribute("height", height);
            element.appendChild(hitArea);

            element.appendChild(beforeSide.element);
            return { element, offsetX, width, height, beforeSide, afterSide, hitArea, from, to };
        }

        function shuffleRewriteMatchingItems(items) {
            const shuffled = items.slice();
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled;
        }

        function makeRewriteMatchingCard(name, text) {
            const side = measureWorkspaceRewriteSide(name, text, 0);
            const button = document.createElement("button");
            button.type = "button";
            button.className = "rewrite-matching-card";
            button.dataset.matchSide = name;
            button.setAttribute("aria-pressed", "false");
            const label = ExplodedAlgebraRenderer.expressionToCompactText(side.root, true).replace(/\s+/g, " ");
            button.setAttribute("aria-label", `${name === "before" ? "Before" : "After"}: ${label}`);
            const svg = document.createElementNS(SVG_NS, "svg");
            svg.setAttribute("viewBox", `0 0 ${side.width} ${side.height}`);
            svg.setAttribute("width", side.width);
            svg.setAttribute("height", side.height);
            svg.setAttribute("aria-hidden", "true");
            drawWorkspaceRewriteNotation(side, svg);
            button.appendChild(svg);
            const card = { name, root: side.root, key: expressionToFullyParenthesizedText(side.root), button };
            rewriteMatchingCardsByButton.set(button, card);
            button.addEventListener("click", event => {
                if (event.detail === 0) chooseRewriteMatchingCard(card, true);
            });
            button.addEventListener("focus", () => {
                if (rewriteMatchingRun?.practice) revealRewriteMatchingCard(button);
            });
            return card;
        }

        function renderRewriteMatchingCards(run) {
            const cards = document.createDocumentFragment();
            for (const group of run.groups) {
                const before = group.before.filter(rewrite => run.remaining.has(rewrite));
                const after = group.after.filter(rewrite => run.remaining.has(rewrite));
                before.forEach((rewrite, index) => cards.append(rewrite.before.button, after[index].after.button));
            }
            rewriteMatchingCards.replaceChildren(cards);
            highlightRewriteMatch();
        }

        function getGuidedMatchingTarget() {
            const run = rewriteMatchingRun;
            if (!run || !run.guided) return null;
            const pair = [...run.remaining][0];
            if (!pair) return null;
            return run.selected ? pair.after : pair.before;
        }

        function highlightRewriteMatch() {
            rewriteMatchingCards.querySelectorAll(".demo-target-button").forEach(button => button.classList.remove("demo-target-button"));
            const target = getGuidedMatchingTarget();
            if (target) {
                target.button.classList.add("demo-target-button");
                revealRewriteMatchingCard(target.button);
            }
        }

        function startRewriteMatching(rewrites, options = {}) {
            const pairs = shuffleRewriteMatchingItems(rewrites.map(([from, to]) => ({
                before: makeRewriteMatchingCard("before", from),
                after: makeRewriteMatchingCard("after", to)
            })));
            const groups = [];
            // Shared rows keep every authored pair within six rows.
            const groupSize = 7;
            for (let i = 0; i < pairs.length; i += groupSize) {
                const before = pairs.slice(i, i + groupSize);
                const after = shuffleRewriteMatchingItems(before);
                if (after.length > 1 && after.every((rewrite, index) => rewrite === before[index])) {
                    after.push(after.shift());
                }
                groups.push({ before, after });
            }
            clearWorkspaceGesture();
            const run = { groups, remaining: new Set(pairs), selected: null, feedback: null, busy: false, animations: [],
                guided: options.guided === true, practice: options.practice === true, total: pairs.length,
                view: { x: 0, y: 0, zoom: 1 } };
            rewriteMatchingRun = run;
            renderRewriteMatchingCards(run);
            appContainer.inert = true;
            rewriteMatchingStage.hidden = false;
            const centeredX = (rewriteMatchingViewport.clientWidth - rewriteMatchingBoard.offsetWidth) / 2;
            setRewriteMatchingView(Math.max(0, centeredX), 0, 1);
            highlightRewriteMatch();
            if (run.practice) fitMatchingPracticeBoard();
            rewriteMatchingStage.focus({ preventScroll: true });
        }

        function fitMatchingPracticeBoard() {
            const run = rewriteMatchingRun;
            if (!run?.practice || !run.remaining.size) return;
            const zoom = Math.min(1, Math.max(1, rewriteMatchingViewport.clientWidth - 16) / rewriteMatchingBoard.offsetWidth);
            setRewriteMatchingView((rewriteMatchingViewport.clientWidth - rewriteMatchingBoard.offsetWidth * zoom) / 2, 0, zoom);
        }

        function updateMatchingPracticeProgress(run) {
            if (!run.practice) return;
            const matched = run.total - run.remaining.size;
            document.getElementById("matchingPracticeProgress").textContent = `${matched} of ${run.total} pairs matched`;
        }

        function startMatchingPractice() {
            closeRewriteMatching();
            matchingPracticeActive = true;
            document.body.classList.add("matching-practice-active");
            document.title = "Matching Practice — Exploded Algebra";
            document.getElementById("matchingPracticeHeader").hidden = false;
            const pairs = ExplodedAlgebraMatchingProblems.generatePairs();
            startRewriteMatching(pairs, { practice: true });
            updateMatchingPracticeProgress(rewriteMatchingRun);
        }

        function closeRewriteMatching() {
            if (!rewriteMatchingRun) return;
            const { animations } = rewriteMatchingRun;
            clearWorkspaceGesture();
            rewriteMatchingRun = null;
            for (const animation of animations) animation.cancel();
            rewriteMatchingStage.hidden = true;
            document.getElementById("matchingPlaybackMenu").open = false;
            rewriteMatchingStatus.textContent = "";
            rewriteMatchingCards.replaceChildren();
            appContainer.inert = false;
        }

        function setRewriteMatchingView(x, y, zoom) {
            const width = rewriteMatchingBoard.offsetWidth * zoom;
            const height = rewriteMatchingBoard.offsetHeight * zoom;
            const viewportWidth = rewriteMatchingViewport.clientWidth;
            const viewportHeight = rewriteMatchingViewport.clientHeight;
            const visibleX = Math.min(WORKSPACE_PAN_MIN_VISIBLE, width, viewportWidth);
            const visibleY = Math.min(WORKSPACE_PAN_MIN_VISIBLE, height, viewportHeight);
            x = Math.max(visibleX - width, Math.min(x, viewportWidth - visibleX));
            y = Math.max(visibleY - height, Math.min(y, viewportHeight - visibleY));
            rewriteMatchingRun.view = { x, y, zoom };
            rewriteMatchingBoard.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
        }

        function revealRewriteMatchingCard(button) {
            stopWorkspaceMomentum();
            const card = button.getBoundingClientRect();
            const viewport = rewriteMatchingViewport.getBoundingClientRect();
            const margin = 8;
            const revealOffset = (start, end, min, max) => {
                if (end - start > max - min - 2 * margin) return (min + max - start - end) / 2;
                if (start < min + margin) return min + margin - start;
                return Math.min(0, max - margin - end);
            };
            const { x, y, zoom } = rewriteMatchingRun.view;
            setRewriteMatchingView(
                x + revealOffset(card.left, card.right, viewport.left, viewport.right),
                y + revealOffset(card.top, card.bottom, viewport.top, viewport.bottom), zoom);
        }

        function setRewriteMatchingSelection(run, card) {
            if (run.feedback) delete run.feedback.button.dataset.matchFeedback;
            run.feedback = null;
            rewriteMatchingStatus.textContent = "";
            run.selected?.button.setAttribute("aria-pressed", "false");
            run.selected = card;
            card?.button.setAttribute("aria-pressed", "true");
            highlightRewriteMatch();
        }

        function chooseRewriteMatchingCard(card, keyboard) {
            const run = rewriteMatchingRun;
            if (!run || run.busy) return;
            const target = getGuidedMatchingTarget();
            if (target && card !== target) return;
            const first = run.selected;
            if (!first || first.name === card.name) {
                setRewriteMatchingSelection(run, first === card ? null : card);
                return;
            }

            const before = card.name === "before" ? card : first;
            const after = card.name === "after" ? card : first;
            const pairs = [...run.remaining];
            const beforePair = pairs.find(rewrite => rewrite.before === before);
            const afterPair = pairs.find(rewrite => rewrite.after === after);
            const match = [beforePair, afterPair, ...pairs].find(rewrite =>
                rewrite.before.key === before.key && rewrite.after.key === after.key);
            if (match) {
                // Give the matched pair the two clicked copies. Any interchangeable
                // copies that survive take their places in the remaining pairs.
                [beforePair.before, match.before] = [match.before, before];
                [afterPair.after, match.after] = [match.after, after];
                finishRewriteMatch(run, match, card, keyboard);
                return;
            }

            const equivalent = areRewriteExpressionsEquivalent(before.root, after.root);
            if (run.feedback) delete run.feedback.button.dataset.matchFeedback;
            run.feedback = card;
            card.button.dataset.matchFeedback = equivalent ? "equivalent" : "different";
            rewriteMatchingStatus.textContent = equivalent
                ? "Equivalent. This exercise pairs these cards differently."
                : "These expressions have different values.";
        }

        async function finishRewriteMatch(run, match, clicked, keyboard) {
            clearWorkspaceGesture();
            run.busy = true;
            setRewriteMatchingSelection(run, null);
            const { before, after } = match;
            const left = before.button;
            const right = after.button;
            const cards = [...rewriteMatchingCards.children];
            const clickedIndex = cards.indexOf(clicked.button);
            const { zoom } = run.view;
            const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (animate) {
                const viewport = rewriteMatchingViewport.getBoundingClientRect();
                const exitLeft = (viewport.left - left.getBoundingClientRect().right) / zoom;
                const exitRight = (viewport.right - right.getBoundingClientRect().left) / zoom;
                left.dataset.matchFeedback = right.dataset.matchFeedback = "matched";
                run.animations = [
                    left.animate({ transform: ["none", `translateX(${exitLeft}px)`], opacity: [1, 0] },
                        { duration: 240, easing: "ease-in", fill: "forwards" }),
                    right.animate({ transform: ["none", `translateX(${exitRight}px)`], opacity: [1, 0] },
                        { duration: 240, easing: "ease-in", fill: "forwards" })
                ];
                await Promise.allSettled(run.animations.map(animation => animation.finished));
                if (rewriteMatchingRun !== run) return;
                for (const animation of run.animations) animation.cancel();
            }
            run.remaining.delete(match);
            updateMatchingPracticeProgress(run);
            if (!run.remaining.size) {
                if (run.practice) {
                    renderRewriteMatchingCards(run);
                    run.animations = [];
                    run.busy = false;
                    rewriteMatchingStatus.textContent = "All pairs matched. Choose New problems for another set.";
                    document.getElementById("matchingPracticeNewSet").focus({ preventScroll: true });
                    return;
                }
                closeRewriteMatching();
                workspaceSvg.focus({ preventScroll: true });
                return;
            }
            const positions = animate ? new Map(cards.filter(button => button !== left && button !== right)
                .map(button => [button, button.getBoundingClientRect()])) : null;
            renderRewriteMatchingCards(run);
            setRewriteMatchingView(run.view.x, run.view.y, zoom);
            if (keyboard) {
                const column = rewriteMatchingCards.querySelectorAll(`[data-match-side="${clicked.name}"]`);
                const nextRow = Math.min(Math.floor(clickedIndex / 2), column.length - 1);
                column[nextRow].focus({ preventScroll: true });
            }
            if (positions) {
                run.animations = [...rewriteMatchingCards.children].flatMap(button => {
                    const previous = positions.get(button);
                    const current = button.getBoundingClientRect();
                    const x = previous.left - current.left;
                    const y = previous.top - current.top;
                    const nearby = Math.abs(x) <= rewriteMatchingViewport.clientWidth &&
                        Math.abs(y) <= rewriteMatchingViewport.clientHeight;
                    return (x || y) && nearby
                        ? [button.animate({ transform: [`translate(${x / zoom}px, ${y / zoom}px)`, "none"] },
                            { duration: 180, easing: "ease-out" })] : [];
                });
                await Promise.allSettled(run.animations.map(animation => animation.finished));
            }
            run.animations = [];
            run.busy = false;
        }

        function getWorkspaceRewriteLists(playback, outline) {
            const rewrites = playback.r;
            const { sumGap, productGap } = SETTINGS;
            if (workspaceRewriteLists?.playback !== playback ||
                workspaceRewriteLists.sumGap !== sumGap || workspaceRewriteLists.productGap !== productGap ||
                workspaceRewriteLists.outline !== outline) {
                const remaining = document.createElementNS(SVG_NS, "g");
                remaining.dataset.rewriteGroup = "remaining";
                remaining.setAttribute("aria-label", "Next given replacement");
                let offsetX = 0;
                const cards = rewrites.map(([from, to], index) => {
                    const card = createWorkspaceRewriteCard(from, to, index, offsetX);
                    offsetX += card.width + REWRITE_COLUMN_GAP;
                    return card;
                });
                const currentLabel = createWorkspaceExpressionLabel("Current Position");
                const original = createWorkspaceEndpoint(playback.s, "original", "Origin", outline, currentLabel.width);
                const destination = createWorkspaceEndpoint(playback.g, "goal", "Destination", outline, currentLabel.width);
                workspaceRewriteLists = { playback, sumGap, productGap, outline, remaining, cards,
                    original, destination, currentLabel, startIndex: -1 };
            }

            const { remaining, cards, startIndex } = workspaceRewriteLists;
            if (numericalRewriteIndex !== startIndex) {
                const next = cards[numericalRewriteIndex];
                remaining.replaceChildren(...(next ? [next.element] : []));
                workspaceRewriteLists.startIndex = numericalRewriteIndex;
            }
            return workspaceRewriteLists;
        }

        function positionWorkspaceRewriteCard(card, index, cards, step, bounds) {
            const last = cards[cards.length - 1];
            const offset = cards[step]?.offsetX ?? last.offsetX + last.width + REWRITE_COLUMN_GAP;
            return {
                x: bounds.left + card.offsetX - offset,
                y: bounds.bottom + REWRITE_EXPRESSION_GAP
            };
        }

        function positionNextWorkspaceRewrite() {
            const lists = workspaceRewriteLists;
            const card = lists?.cards[numericalRewriteIndex];
            if (!card || !lists.bounds) return;
            const preview = workspaceRewritePreview?.active && workspaceRewritePreview.index === numericalRewriteIndex;
            const side = preview ? card.afterSide : card.beforeSide;
            card.width = side.width;
            card.height = side.height;
            card.hitArea.setAttribute("width", card.width);
            card.hitArea.setAttribute("height", card.height);
            if (card.element.lastChild !== side.element) card.element.replaceChildren(card.hitArea, side.element);
            card.element.setAttribute("aria-label", `Rewrite ${numericalRewriteIndex + 1}, ${preview ? "post" : "pre"}: ${preview ? card.to : card.from}`);
            const pencil = mainActionPanel.querySelector("[data-contextual-manual-rewrite]");
            const button = pencil?.getBoundingClientRect();
            const visible = !workspaceIntroduction && button && button.width > 0 && button.height > 0;
            lists.remaining.style.display = visible ? "" : "none";
            if (!visible) return;
            const container = svgContainer.getBoundingClientRect();
            // Cancel the workspace translation while retaining its zoom. The
            // card follows the pencil when the toolbar changes size.
            card.x = (button.left + button.width / 2 - container.left - workspacePanX) / workspaceZoom - card.width / 2;
            card.y = (button.top - REWRITE_EXPRESSION_GAP - container.top - workspacePanY) / workspaceZoom - card.height;
            card.element.setAttribute("transform", `translate(${card.x} ${card.y})`);
        }

        function getWorkspaceEndpointPositions(lists) {
            const { bounds, original } = lists;
            if (!workspaceEndpointPositions) {
                const y = bounds.top - getViewportHeight();
                workspaceEndpointPositions = { origin: { x: bounds.left, y },
                    destination: { x: bounds.left + original.width + WORKSPACE_ENDPOINT_GAP, y } };
            }
            workspaceEndpointPositions.origin.x = bounds.left;
            workspaceEndpointPositions.destination.x = bounds.left + original.width + WORKSPACE_ENDPOINT_GAP;
            return workspaceEndpointPositions;
        }

        function shiftWorkspaceRewriteLists() {
            if (!workspaceRewriteLists) return;
            const { endpoints, original, destination } = workspaceRewriteLists;
            original.element.setAttribute("transform", `translate(${endpoints.origin.x} ${endpoints.origin.y})`);
            destination.element.setAttribute("transform", `translate(${endpoints.destination.x} ${endpoints.destination.y})`);
        }

        function drawWorkspaceReferenceArrows(lists) {
            const { bounds, endpoints, original, destination } = lists;
            const group = document.createElementNS(SVG_NS, "g");
            group.id = "workspaceReferenceArrows";
            group.setAttribute("aria-hidden", "true");
            group.setAttribute("pointer-events", "none");
            const defs = document.createElementNS(SVG_NS, "defs");
            const marker = document.createElementNS(SVG_NS, "marker");
            for (const [key, value] of Object.entries({ id: "workspaceReferenceArrowHead", viewBox: "0 0 10 10",
                refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: "auto-start-reverse", markerUnits: "userSpaceOnUse" })) marker.setAttribute(key, value);
            const head = document.createElementNS(SVG_NS, "path");
            head.setAttribute("d", "M0 0 L10 5 L0 10 Z");
            head.setAttribute("fill", "#4f8058");
            marker.appendChild(head); defs.appendChild(marker); group.appendChild(defs);
            const x = bounds.right + 40;
            const y = bounds.top + Math.min(36, (bounds.bottom - bounds.top) / 2);
            const referenceBottom = Math.max(endpoints.origin.y + original.height, endpoints.destination.y + destination.height);
            const junctionY = referenceBottom + (bounds.top - referenceBottom) * 0.45;
            const path = (d, arrow) => {
                const element = document.createElementNS(SVG_NS, "path");
                element.setAttribute("class", "workspace-reference-arrow");
                element.setAttribute("d", d);
                element.setAttribute(arrow, "url(#workspaceReferenceArrowHead)");
                group.appendChild(element);
            };
            path(`M${bounds.right + 12} ${y} H${x} V${junctionY}`, "marker-start");
            for (const [position, card] of [[endpoints.origin, original], [endpoints.destination, destination]]) {
                const targetX = position.x + card.width / 2;
                const targetY = position.y + card.height + 12;
                const middleY = (junctionY + targetY) / 2;
                path(`M${x} ${junctionY} C${x} ${middleY} ${targetX} ${middleY} ${targetX} ${targetY}`, "marker-end");
            }
            workspaceSvg.appendChild(group);
        }

        function drawWorkspaceExpressions(current, accessibleRoot, outline) {
            const playback = getCurrentLevel()?.playbackData ?? null;
            const currentText = ExplodedAlgebraRenderer.expressionToCompactText(accessibleRoot, true).replace(/\s+/g, " ");
            const currentBounds = { left: current.left(), top: current.top(), right: current.right(), bottom: current.bottom() };
            workspaceSvg.toggleAttribute("data-playback-layout", !!playback);
            if (!playback) {
                workspaceRewriteLists = null;
                workspaceHomeLeft = null;
                workspaceHomeTop = null;
                workspaceSvg.setAttribute("role", "img");
                workspaceSvg.setAttribute("aria-label", `Current expression: ${currentText}`);
                return currentBounds;
            }

            const lists = getWorkspaceRewriteLists(playback, outline);
            const { cards, original, destination, currentLabel } = lists;
            const left = currentBounds.left - outline;
            const bounds = {
                left, top: currentBounds.top - outline - WORKSPACE_EXPRESSION_LABEL_HEIGHT,
                right: Math.max(currentBounds.right + outline, left + currentLabel.width),
                bottom: currentBounds.bottom + outline
            };
            workspaceHomeLeft = bounds.left;
            workspaceHomeTop = bounds.top;
            lists.bounds = bounds;
            const endpoints = getWorkspaceEndpointPositions(lists);
            lists.endpoints = endpoints;
            const next = cards[numericalRewriteIndex];
            cards.forEach((card, index) => {
                const { x, y } = positionWorkspaceRewriteCard(card, index, cards, numericalRewriteIndex, bounds);
                card.x = x;
                card.y = y;
                card.element.setAttribute("transform", `translate(${x} ${y})`);
                const available = card === next;
                const usable = available && !!selection.node && !!getMatchingPlaybackRewrite(cloneSelectedRangeNode(), index) &&
                    !workspaceRewriteFlight && uiState.stage === "idle";
                card.element.classList.toggle("workspace-rewrite-next", available);
                card.element.classList.toggle("demo-target-button", isDemoModeActive() && usable);
                card.element.classList.toggle("workspace-rewrite-in-flight", index === workspaceRewriteFlight?.index);
                if (available) {
                    card.element.setAttribute("role", "button");
                    card.element.setAttribute("tabindex", usable ? "0" : "-1");
                    card.element.setAttribute("aria-disabled", usable ? "false" : "true");
                } else {
                    card.element.removeAttribute("role");
                    card.element.removeAttribute("tabindex");
                    card.element.removeAttribute("aria-disabled");
                }
            });
            drawWorkspaceReferenceArrows(lists);
            workspaceSvg.appendChild(original.element);
            workspaceSvg.appendChild(destination.element);
            shiftWorkspaceRewriteLists();

            let label = `Current Position: ${currentText}`;
            if (next) {
                const [from] = playback.r[numericalRewriteIndex];
                label += `. Next rewrite, pre: ${from}. Hold the pencil to preview the post card`;
            }
            workspaceSvg.setAttribute("role", "group");
            workspaceSvg.setAttribute("aria-label", label);
            const scene = { ...bounds };
            scene.right = Math.max(scene.right, bounds.right + 48);
            for (const box of [
                { ...endpoints.origin, width: original.width, height: original.height },
                { ...endpoints.destination, width: destination.width, height: destination.height }
            ]) {
                scene.left = Math.min(scene.left, box.x);
                scene.top = Math.min(scene.top, box.y);
                scene.right = Math.max(scene.right, box.x + box.width);
                scene.bottom = Math.max(scene.bottom, box.y + box.height);
            }
            return scene;
        }

        function drawWorkspaceRewriteFlight() {
            if (workspaceRewriteLists?.cards[numericalRewriteIndex]) {
                workspaceSvg.appendChild(workspaceRewriteLists.remaining);
            }
            if (workspaceRewriteFlight) {
                workspaceSvg.append(workspaceRewriteFlight.before, workspaceRewriteFlight.after);
            }
        }

        function clearWorkspaceRewriteFlight() {
            if (!workspaceRewriteFlight) return;
            cancelAnimationFrame(workspaceRewriteFlight.frameId);
            workspaceRewriteFlight.before.remove();
            workspaceRewriteFlight.after.remove();
            workspaceRewriteLists?.cards[workspaceRewriteFlight.index]?.element.classList.remove("workspace-rewrite-in-flight");
            workspaceRewriteFlight = null;
            delete workspaceSvg.dataset.rewritePhase;
            shiftWorkspaceRewriteLists();
        }

        function makeWorkspaceRewriteDisplayRoot(slot) {
            const { node, firstPart, lastPart } = selection;
            const path = findPathToNode(expressionRoot, node);
            const root = cloneNode(expressionRoot);
            if ((node.type === "sum" || node.type === "prod") && (firstPart > 0 || lastPart < node.args.length - 1)) {
                getNodeAtPath(root, path).args.splice(firstPart, lastPart - firstPart + 1, slot);
                return root;
            }
            if (!path.length) return slot;
            const index = path.pop();
            getNodeAtPath(root, path).args[index] = slot;
            return root;
        }

        function playNextWorkspaceRewrite(selected = cloneSelectedRangeNode(), requestedIndex = null) {
            if (workspaceRewriteFlight || uiState.simpleToolAnimation || uiState.stage !== "idle") return false;
            const rewrite = getMatchingPlaybackRewrite(selected, requestedIndex);
            if (!rewrite) return false;
            chooseAvailableRewrite(rewrite.index);

            const index = numericalRewriteIndex;
            const lists = workspaceRewriteLists;
            const card = lists?.cards[index];
            stopWorkspaceMomentum();
            if (!card || compilingMoves || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
                return commitRestrictedNumericalRewrite(selected);
            }

            const createFlyingSide = side => {
                const element = drawWorkspaceRewriteSide(side);
                element.classList.add("workspace-rewrite-flying");
                element.setAttribute("aria-hidden", "true");
                element.setAttribute("pointer-events", "none");
                return element;
            };
            const before = createFlyingSide(card.beforeSide);
            const after = createFlyingSide(card.afterSide);
            after.setAttribute("visibility", "hidden");
            const flight = { before, after, index, frameId: null };
            const slot = new ExprNode("animation");
            slot.drawDistributionFrame = drawingContext => {
                const marker = document.createElementNS(SVG_NS, "rect");
                for (const [name, value] of Object.entries({
                    x: slot.left(), y: slot.top(), width: slot.layout.width, height: slot.layout.height,
                    rx: 5, class: "workspace-rewrite-slot", "aria-hidden": "true"
                })) marker.setAttribute(name, value);
                drawingContext.appendSvgElement(marker);
            };
            const displayRoot = makeWorkspaceRewriteDisplayRoot(slot);
            const beforeSize = card.beforeSide.root.layout;
            const afterSize = card.afterSide.root.layout;
            slot.animationWidth = beforeSize.width;
            slot.animationHeight = beforeSize.height;
            layoutExpression(displayRoot);

            const sideAtSlot = side => ({
                x: slot.left() + (slot.layout.width - side.width) / 2,
                y: slot.top() + (slot.layout.height - side.height) / 2
            });
            const beforeTarget = sideAtSlot(card.beforeSide);
            const sideAtCard = (side, position) => ({ x: position.x + side.x, y: position.y + side.y });
            const beforeStart = sideAtCard(card.beforeSide, card);
            const afterStart = sideAtCard(card.afterSide, card);
            const archive = positionWorkspaceRewriteCard(card, index, lists.cards, index + 1, lists.bounds);
            const beforeArchive = sideAtCard(card.beforeSide, archive);
            const placeSide = (element, { x, y }) => element.setAttribute("transform", `translate(${x} ${y})`);
            const lerp = (a, b, t) => a + (b - a) * t;
            const moveSide = (element, from, to, t) => placeSide(element, { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) });
            placeSide(before, beforeStart);
            placeSide(after, afterStart);
            workspaceRewriteFlight = flight;
            drawExpression();

            const animate = (phase, duration, update, complete) => {
                workspaceSvg.dataset.rewritePhase = phase;
                let firstFrame;
                const tick = timestamp => {
                    if (workspaceRewriteFlight !== flight) return;
                    firstFrame ??= timestamp;
                    const time = Math.min(1, (timestamp - firstFrame) / duration);
                    update(time * time * (3 - 2 * time));
                    if (time < 1) flight.frameId = requestAnimationFrame(tick);
                    else complete();
                };
                flight.frameId = requestAnimationFrame(tick);
            };

            const archiveAfter = afterTarget => {
                flight.displayRoot = null;
                if (!commitRestrictedNumericalRewrite(selected, { preserveWorkspaceRewrite: true })) {
                    clearWorkspaceRewriteFlight();
                    drawExpression();
                    return;
                }
                const done = workspaceRewriteLists.cards[index];
                const afterArchive = sideAtCard(card.afterSide, done);
                animate("archive-after", 470, t => {
                    moveSide(after, afterTarget, afterArchive, t);
                    shiftWorkspaceRewriteLists();
                }, () => {
                    clearWorkspaceRewriteFlight();
                    refreshStatus();
                    drawExpression();
                });
            };

            const approachAfter = () => {
                after.removeAttribute("visibility");
                const afterTarget = sideAtSlot(card.afterSide);
                const currentCard = workspaceRewriteLists.cards[index];
                const afterSource = sideAtCard(card.afterSide, currentCard);
                animate("approach-after", 450, t => moveSide(after, afterSource, afterTarget, t),
                    () => archiveAfter(afterTarget));
            };

            const resizeBlank = () => {
                before.classList.remove("workspace-rewrite-flying");
                animate("resize-blank", 320, t => {
                    slot.animationWidth = lerp(beforeSize.width, afterSize.width, t);
                    slot.animationHeight = lerp(beforeSize.height, afterSize.height, t);
                    drawExpression();
                    const currentCard = workspaceRewriteLists.cards[index];
                    placeSide(before, sideAtCard(card.beforeSide,
                        positionWorkspaceRewriteCard(card, index, workspaceRewriteLists.cards, index + 1, workspaceRewriteLists.bounds)));
                    placeSide(after, sideAtCard(card.afterSide, currentCard));
                }, approachAfter);
            };

            animate("approach-before", 450, t => moveSide(before, beforeStart, beforeTarget, t), () => {
                flight.displayRoot = displayRoot;
                drawExpression();
                animate("archive-before", 450, t => {
                    moveSide(before, beforeTarget, beforeArchive, t);
                    shiftWorkspaceRewriteLists();
                }, resizeBlank);
            });
            return true;
        }

        function drawExpression() {
            if (compilingMoves) return;
            updateWorkspaceToolbar();
            renderCurrentExpressionDisplay();
            if (!expressionRoot) {
                workspaceDisplayBounds = null;
                workspaceSceneBounds = null;
                workspaceHomeLeft = null;
                workspaceHomeTop = null;
                workspaceRewriteLists = null;
                workspaceSvg.replaceChildren();
                return;
            }

            const builder = uiState.expressionBuilder;
            const integratedBuilder = isIntegratedExpressionBuilder(builder);
            const contextualBuilder = isInContextReplacementBuilder(builder);
            const animatedRoot = uiState.commuteAnimation?.displayRoot || uiState.distributionAnimation?.displayRoot ||
                uiState.simpleToolAnimation?.displayRoot || workspaceRewriteFlight?.displayRoot;
            const explodedDisplayRoot = animatedRoot || (integratedBuilder || contextualBuilder
                ? getExplodedBuilderDisplayRoot(builder) : expressionRoot);
            if (uiState.mode === "inspect") {
                return;
            }

            layoutExpression(explodedDisplayRoot);
            ctx.clearRect(0, 0, getSvgWidth(workspaceSvg), getSvgHeight(workspaceSvg));
            const outline = SETTINGS.expressionOutline === false ? 0 : getExpressionOutlinePadding(SETTINGS);
            workspaceSceneBounds = drawWorkspaceExpressions(explodedDisplayRoot,
                animatedRoot ? expressionRoot : explodedDisplayRoot, outline);
            const box = workspaceRewriteLists?.bounds ?? {
                left: explodedDisplayRoot.left() - outline, top: explodedDisplayRoot.top() - outline,
                right: explodedDisplayRoot.right() + outline, bottom: explodedDisplayRoot.bottom() + outline
            };
            const boxWidth = box.right - box.left;
            const boxHeight = box.bottom - box.top;
            if (initialWorkspaceBoxWidth === null) {
                initialWorkspaceBoxWidth = boxWidth;
                layoutFloatingPalette();
            }
            ctx.save();
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 1;
            ctx.fillRect(box.left, box.top, boxWidth, boxHeight);
            if (workspaceRewriteLists && SETTINGS.expressionOutline !== false) {
                ctx.strokeStyle = "#444444";
                ctx.lineWidth = getStructuralStrokeWidth(SETTINGS);
                ctx.setLineDash([]);
                ctx.strokeRect(box.left, box.top, boxWidth, boxHeight);
            }
            ctx.restore();
            if (workspaceRewriteLists) {
                const { element } = workspaceRewriteLists.currentLabel;
                element.setAttribute("transform", `translate(${box.left} ${box.top})`);
                workspaceSvg.appendChild(element);
            }
            workspaceDisplayBounds = {
                left: explodedDisplayRoot.left(),
                top: explodedDisplayRoot.top(),
                right: explodedDisplayRoot.right(),
                bottom: explodedDisplayRoot.bottom()
            };
            const padding = 40;
            const neededWidth = Math.max(svgContainer.clientWidth, Math.ceil(workspaceSceneBounds.right + padding));
            const neededHeight = Math.max(svgContainer.clientHeight, Math.ceil(workspaceSceneBounds.bottom + padding));
            if (getSvgWidth(workspaceSvg) !== neededWidth || getSvgHeight(workspaceSvg) !== neededHeight) {
                setSvgSize(workspaceSvg, neededWidth, neededHeight);
            }

            if (contextualBuilder) {
                drawNodeRecursiveToContext(explodedDisplayRoot, ctx,
                    { ...SETTINGS, expressionStrokeFill: "black" }, isCommuteSeparatorHidden);
                if (integratedBuilder) drawBuilderGroupingPrompt(uiState.expressionBuilder);
            } else if (integratedBuilder && explodedDisplayRoot === uiState.expressionBuilder.root && expressionRoot.isBuilderSequence) {
                drawBuilderSequence(uiState.expressionBuilder);
            } else {
                drawNodeRecursive(explodedDisplayRoot);
            }

            if (uiState.expressionBuilder && uiState.stage === "builder") {
                if (integratedBuilder || contextualBuilder) {
                    hideBuilderRewritePreview();
                } else {
                    drawExpressionBuilderContext();
                    renderBuilderRewritePreview();
                }
            } else {
                hideBuilderRewritePreview();
                drawExpressionBuilderHighlights();
            }

            if (uiState.stage === "postview" && uiState.postviewData) {
                drawPostview();
            } else if (selection.node && uiState.stage !== "builder" && !animatedRoot) {
                drawSelectionAndPreview();
            }

            if (!workspaceRewriteLists) {
                drawExpressionOutlineToContext(explodedDisplayRoot, ctx, { ...SETTINGS, expressionOutlineColor: "#444444" });
            }
            drawDemoSelectionPrompt();
            drawWorkspaceRewriteFlight();
            if (!workspaceViewManuallyPanned && builder) {
                resetWorkspacePanToDefault();
            }

            // setSvgSize restores the SVG's CSS size when the expression changes.
            // Keep its rendered size in sync with the current workspace zoom.
            applyWorkspaceZoomSizing();
            if (!workspaceRewriteLists) setWorkspacePan(workspacePanX, workspacePanY);

        }

        function drawSelectionAndPreview() {
            const partitionPreviewActive =
                (
                    uiState.activeTool === "distributeLeftToRight" ||
                    uiState.activeTool === "distributeRightToLeft" ||
                    uiState.activeTool === "commute" ||
                    uiState.activeTool === "commuteFirstToLast" ||
                    uiState.activeTool === "commuteLastToFirst" ||
                    uiState.activeTool === "commuteTerms" ||
                    uiState.activeTool === "commuteFactors" ||
                    uiState.activeTool === "factorLeft" ||
                    uiState.activeTool === "factorRight" ||
                    uiState.activeTool === "distributeInverseOverProduct" ||
                    uiState.activeTool === "factorProductOfInverses"
                ) &&
                uiState.stage === "preview";

            if (!partitionPreviewActive) {
                drawBasicSelectionHighlight(selection.node, selection.firstPart, selection.lastPart);
            }

            if (!uiState.activeTool) {
                return;
            }

            if (
                (uiState.activeTool === "commute" || uiState.activeTool === "commuteFirstToLast" || uiState.activeTool === "commuteLastToFirst" || uiState.activeTool === "commuteTerms" || uiState.activeTool === "commuteFactors") &&
                uiState.stage === "preview"
            ) {
                drawCommutePreview();
                return;
            }

            if (uiState.activeTool === "distributeLeftToRight" && uiState.stage === "preview") {
                drawDistributionPreview("left");
                return;
            }

            if (uiState.activeTool === "distributeRightToLeft" && uiState.stage === "preview") {
                drawDistributionPreview("right");
                return;
            }

            if (uiState.activeTool === "factorLeft" && uiState.stage === "preview") {
                drawFactoringPreview("left");
                return;
            }

            if (uiState.activeTool === "factorRight" && uiState.stage === "preview") {
                drawFactoringPreview("right");
                return;
            }

            if (uiState.activeTool === "distributeInverseOverProduct" && uiState.stage === "preview") {
                drawInverseDistributionPreview();
                return;
            }

            if (uiState.activeTool === "factorProductOfInverses" && uiState.stage === "preview") {
                drawInverseFactoringPreview();
                return;
            }

            if (uiState.activeTool === "eliminateDoubleInverse" && uiState.stage === "preview") {
                drawEliminateDoubleInversePreview();
                return;
            }

            if (uiState.activeTool === "cancelProductWithInverse" && uiState.stage === "preview") {
                drawCancelProductWithInversePreview();
                return;
            }

            if (uiState.activeTool === "insertIdentity" && uiState.stage === "choosePosition" && uiState.chosenIdentity) {
                drawIdentityInsertionPreview(uiState.chosenIdentity);
                return;
            }

            if (uiState.activeTool === "eliminateIdentities" && uiState.stage === "preview") {
                drawIdentityEliminationPreview();
                return;
            }

            if (uiState.activeTool === "cancelOpposites" && uiState.stage === "preview") {
                drawCancelOppositesPreview();
                return;
            }

            if (uiState.activeTool === "doubleNegative" && uiState.stage === "preview") {
                drawDoubleNegativePreview();
                return;
            }

            if (uiState.activeTool === "zeroProduct" && uiState.stage === "preview") {
                drawZeroProductPreview();
                return;
            }

            if ((uiState.activeTool === "factorNumber" || uiState.activeTool === "writeNumberAsSum") && uiState.stage === "input") {
                drawBoldHighlightForSelection(selection.node, selection.firstPart, selection.lastPart, "rgb(0, 170, 0)");
            }
        }

        function fillOverlayRect(x, y, width, height, color) {
            ctx.save();
            ctx.globalAlpha = SETTINGS.overlayAlpha;
            ctx.fillStyle = color;
            ctx.fillRect(x, y, width, height);
            ctx.restore();
        }

        function fillSelectionRegion(node, firstPart, lastPart, color) {
            const margin = getSelectionMargin();
            if (node.type === "prod") {
                const x1 = node.args[firstPart].left() - margin;
                const x2 = node.args[lastPart].right() + margin;
                fillOverlayRect(x1, node.top() - margin, x2 - x1, node.bottom() - node.top() + margin * 2, color);
            } else if (node.type === "sum") {
                const y1 = node.args[firstPart].top() - margin;
                const y2 = node.args[lastPart].bottom() + margin;
                fillOverlayRect(node.left() - margin, y1, node.right() - node.left() + margin * 2, y2 - y1, color);
            } else {
                fillOverlayRect(node.left() - margin, node.top() - margin, node.right() - node.left() + margin * 2, node.bottom() - node.top() + margin * 2, color);
            }
        }

        function fillProductFactorRange(node, firstIndex, lastIndex, color) {
            const margin = getSelectionMargin();
            const x1 = node.args[firstIndex].left() - margin;
            const x2 = node.args[lastIndex].right() + margin;
            fillOverlayRect(x1, node.top() - margin, x2 - x1, node.bottom() - node.top() + margin * 2, color);
        }

        function fillSingleSumTermRegion(sumNode, termIndex, color) {
            const margin = getSelectionMargin();
            const term = sumNode.args[termIndex];
            const y1 = term.top() - margin;
            const y2 = term.bottom() + margin;
            fillOverlayRect(sumNode.left() - margin, y1, sumNode.right() - sumNode.left() + margin * 2, y2 - y1, color);
        }

        function getDistinctRandomColors(n) {
            if (n <= 0) {
                return [];
            }

            const startHue = Math.random() * 360;
            const step = 360 / n;
            const colors = [];

            for (let i = 0; i < n; i++) {
                const hue = (startHue + i * step) % 360;
                colors.push(`hsl(${hue}, 75%, 60%)`);
            }

            return colors;
        }

        function darkenPreviewColor(color, amount = 18) {
            const match = String(color || "").match(/^hsl\(([-\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\)$/i);
            if (!match) {
                return color || SETTINGS.selectionBlue;
            }
            const hue = Number(match[1]);
            const saturation = Number(match[2]);
            const lightness = Math.max(15, Number(match[3]) - amount);
            return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        }

        function drawBasicSelectionHighlight(node, firstPart, lastPart) {
            fillSelectionRegion(node, firstPart, lastPart, SETTINGS.selectionBlue);
        }

        function fillHighlightRect(node, color) {
            fillOverlayRect(
                node.left(),
                node.top(),
                node.right() - node.left(),
                node.bottom() - node.top(),
                color
            );
        }

        function fillBoldHighlightRect(node, color) {
            fillOverlayRect(
                node.left(),
                node.top(),
                node.right() - node.left(),
                node.bottom() - node.top(),
                color
            );

            ctx.save();
            ctx.lineWidth = 3;
            ctx.strokeStyle = color;
            ctx.strokeRect(
                node.left(),
                node.top(),
                node.right() - node.left(),
                node.bottom() - node.top()
            );
            ctx.restore();
        }

        function drawBoldHighlightForSelection(node, firstPart, lastPart, color) {
            const margin = getSelectionMargin();
            let x;
            let y;
            let width;
            let height;

            if (node.type === "prod") {
                x = node.args[firstPart].left() - margin;
                y = node.top() - margin;
                width = node.args[lastPart].right() + margin - x;
                height = node.bottom() + margin - y;
            } else if (node.type === "sum") {
                x = node.left() - margin;
                y = node.args[firstPart].top() - margin;
                width = node.right() + margin - x;
                height = node.args[lastPart].bottom() + margin - y;
            } else {
                x = node.left() - margin;
                y = node.top() - margin;
                width = node.right() + margin - x;
                height = node.bottom() + margin - y;
            }

            fillOverlayRect(x, y, width, height, color);

            ctx.save();
            ctx.lineWidth = 3;
            ctx.strokeStyle = color;
            ctx.strokeRect(x, y, width, height);
            ctx.restore();
        }

        function isDirectionalCommuteTool(toolName) {
            return toolName === "commuteFirstToLast" || toolName === "commuteLastToFirst";
        }

        function getDirectionalCommuteMovingIndex(toolName, firstIndex, lastIndex) {
            return toolName === "commuteLastToFirst" ? lastIndex : firstIndex;
        }

        function fillSingleCommutePartRegion(node, index, color) {
            if (!node || !node.args || index < 0 || index >= node.args.length) {
                return;
            }
            if (node.type === "sum") {
                fillSingleSumTermRegion(node, index, color);
            } else if (node.type === "prod") {
                fillProductFactorRange(node, index, index, color);
            }
        }

        function strokeSingleCommutePartRegion(node, index, color) {
            if (!node || !node.args || index < 0 || index >= node.args.length) {
                return;
            }

            ctx.save();
            ctx.globalAlpha = 1;
            ctx.lineWidth = 3;
            ctx.strokeStyle = color;

            const margin = getSelectionMargin();
            if (node.type === "sum") {
                const term = node.args[index];
                const y1 = term.top() - margin;
                const y2 = term.bottom() + margin;
                ctx.strokeRect(
                    node.left() - margin,
                    y1,
                    node.right() - node.left() + margin * 2,
                    y2 - y1
                );
            } else if (node.type === "prod") {
                const x1 = node.args[index].left() - margin;
                const x2 = node.args[index].right() + margin;
                ctx.strokeRect(
                    x1,
                    node.top() - margin,
                    x2 - x1,
                    node.bottom() - node.top() + margin * 2
                );
            }

            ctx.restore();
        }

        function drawCommutePreview() {
            if (!selection.node || (selection.node.type !== "sum" && selection.node.type !== "prod")) {
                return;
            }

            const partCount = selection.lastPart - selection.firstPart + 1;
            const colors = uiState.previewColors || getDistinctRandomColors(partCount);

            if (uiState.activeTool === "commute" || uiState.activeTool === "commuteTerms" || uiState.activeTool === "commuteFactors") {
                const chosen = new Set(Array.isArray(uiState.commuteOrder) ? uiState.commuteOrder : []);
                for (let j = selection.firstPart; j <= selection.lastPart; j++) {
                    const baseColor = colors[j - selection.firstPart] || SETTINGS.selectionBlue;
                    const displayColor = chosen.has(j) ? darkenPreviewColor(baseColor) : baseColor;
                    fillSingleCommutePartRegion(selection.node, j, displayColor);
                    if (chosen.has(j)) {
                        strokeSingleCommutePartRegion(selection.node, j, displayColor);
                    }
                }
                return;
            }

            // Preserve directional behavior for legacy demo traces that explicitly
            // name the old first-to-last / last-to-first tools.
            const singleMoverDirectionalPreview = isDirectionalCommuteTool(uiState.activeTool) && partCount >= 3;
            if (singleMoverDirectionalPreview) {
                const movingIndex = getDirectionalCommuteMovingIndex(uiState.activeTool, selection.firstPart, selection.lastPart);
                const color = colors[movingIndex - selection.firstPart] || colors[0] || SETTINGS.selectionBlue;
                fillSingleCommutePartRegion(selection.node, movingIndex, color);
                strokeSingleCommutePartRegion(selection.node, movingIndex, color);
                return;
            }

            for (let j = selection.firstPart; j <= selection.lastPart; j++) {
                const color = colors[j - selection.firstPart];
                fillSingleCommutePartRegion(selection.node, j, color);
            }
        }

        function drawDistributionPreview(direction) {
            const data = getDistributionData(direction);
            if (!data) {
                return;
            }

            const terms = data.sumNode.args;
            const colors = uiState.previewColors || getDistinctRandomColors(1 + terms.length);
            const first = selection.firstPart + (direction === "right" ? 1 : 0);
            const last = selection.lastPart - (direction === "left" ? 1 : 0);
            drawDistributionProductHighlight(selection.node, first, last, colors[0], direction);
            terms.forEach((term, i) => drawDistributionHighlight(ctx, SETTINGS, [term], colors[i + 1], SETTINGS.overlayAlpha));
        }

        function drawFactoringPreview(direction) {
            const data = getFactoringData(direction);
            if (!data || data.commonCount <= 0) return;

            const colors = uiState.previewColors || getDistinctRandomColors(1 + data.selectedTerms.length);
            data.selectedTerms.forEach((term, i) => {
                const last = term.args.length - 1;
                if (direction === "left") {
                    drawDistributionProductHighlight(term, 0, data.commonCount - 1, colors[0], direction);
                    drawDistributionProductHighlight(term, data.commonCount, last, colors[i + 1]);
                } else {
                    const firstCommon = term.args.length - data.commonCount;
                    drawDistributionProductHighlight(term, firstCommon, last, colors[0], direction);
                    drawDistributionProductHighlight(term, 0, firstCommon - 1, colors[i + 1]);
                }
            });
        }

        function drawIdentityInsertionPreview(identityKind) {
            drawBoldHighlightForSelection(selection.node, selection.firstPart, selection.lastPart, "rgb(0, 170, 0)");
            const box = getSelectionBox();
            ctx.save();
            ctx.font = "bold 22px Verdana, Arial, Helvetica, sans-serif";
            ctx.fillStyle = "rgb(0, 170, 0)";
            if (identityKind === "addZero") {
                ctx.fillText("0", box.centerX, box.top - 18);
                ctx.fillText("0", box.centerX, box.bottom + 18);
            } else if (identityKind === "multiplyByOne") {
                ctx.fillText("1", box.left - 18, box.centerY);
                ctx.fillText("1", box.right + 18, box.centerY);
            } else if (identityKind === "doubleNegative") {
                ctx.fillText("-1", box.left - 24, box.centerY - 14);
                ctx.fillText("-1", box.left - 24, box.centerY + 14);
                ctx.fillText("-1", box.right + 24, box.centerY - 14);
                ctx.fillText("-1", box.right + 24, box.centerY + 14);
            }
            ctx.restore();
        }

        function drawIdentityEliminationPreview() {
            const data = getIdentityEliminationData();
            if (!data) {
                return;
            }
            for (const node of data.targets) {
                fillBoldHighlightRect(node, "rgb(0, 170, 0)");
            }
        }

        function drawDoubleNegativePreview() {
            const data = getDoubleNegativeData();
            if (!data) {
                return;
            }
            for (const idx of data.indices) {
                fillBoldHighlightRect(data.wrapper.args[idx], "rgb(0, 170, 0)");
            }
        }

        function drawZeroProductPreview() {
            const data = getZeroProductData();
            if (!data) {
                return;
            }
            fillBoldHighlightRect(data.zeroNode, "rgb(0, 170, 0)");
        }

        function drawCancelOppositesPreview() {
            const data = getCancelOppositesData();
            if (!data) {
                return;
            }
            for (const pair of data.pairs) {
                const posIndices = Array.isArray(pair.posIndices) ? pair.posIndices : [pair.posIndex];
                for (const posIndex of posIndices) {
                    fillBoldHighlightRect(data.wrapper.args[posIndex], "rgb(0, 170, 0)");
                }
                fillBoldHighlightRect(data.wrapper.args[pair.negIndex], "rgb(0, 170, 0)");
            }
        }

        function drawInverseDistributionPreview() {
            const data = getInverseDistributionData();
            if (!data) {
                return;
            }
            fillBoldHighlightRect(data.productNode, "rgb(0, 170, 0)");
        }

        function drawInverseFactoringPreview() {
            const data = getInverseFactoringData();
            if (!data) {
                return;
            }
            for (const node of data.inverseNodes) {
                fillBoldHighlightRect(node, "rgb(0, 170, 0)");
            }
        }

        function drawEliminateDoubleInversePreview() {
            const data = getDoubleInverseData();
            if (!data) {
                return;
            }
            fillBoldHighlightRect(data.outerInverse, "rgb(0, 170, 0)");
        }

        function drawCancelProductWithInversePreview() {
            const data = getProductInverseCancellationData();
            if (!data) {
                return;
            }
            fillBoldHighlightRect(data.productNode, "rgb(0, 170, 0)");
        }

        function drawPostview() {
            const data = uiState.postviewData;
            if (!data) {
                return;
            }

            if (data.type === "commuteRotate") {
                if (!data.node) {
                    return;
                }

                if (data.movedOnly) {
                    const color = data.color || SETTINGS.selectionBlue;
                    fillSingleCommutePartRegion(data.node, data.movedIndex, color);
                    strokeSingleCommutePartRegion(data.node, data.movedIndex, color);
                    return;
                }

                if (!Array.isArray(data.colors)) {
                    return;
                }

                for (let index = data.firstIndex; index <= data.lastIndex; index++) {
                    const color = data.colors[index - data.firstIndex];
                    fillSingleCommutePartRegion(data.node, index, color);
                }
                return;
            }

            if (data.type === "commute") {
                if (!data.node || !Array.isArray(data.colors)) {
                    return;
                }

                if (data.node.type === "sum") {
                    fillSingleSumTermRegion(data.node, data.firstIndex, data.colors[0]);
                    fillSingleSumTermRegion(data.node, data.secondIndex, data.colors[1]);
                } else if (data.node.type === "prod") {
                    fillProductFactorRange(data.node, data.firstIndex, data.firstIndex, data.colors[0]);
                    fillProductFactorRange(data.node, data.secondIndex, data.secondIndex, data.colors[1]);
                }
                return;
            }

            if (data.type === "distribution") {
                for (const { node, firstIndex, lastIndex } of data.factorRegions) {
                    drawDistributionProductHighlight(node, firstIndex, lastIndex, data.colors[0], data.direction);
                }
                data.termRegions.forEach(({ node, firstIndex, lastIndex }, i) => {
                    if (node.type === "prod") {
                        drawDistributionProductHighlight(node, firstIndex, lastIndex, data.colors[i + 1]);
                    } else {
                        drawDistributionHighlight(ctx, SETTINGS, [node], data.colors[i + 1], SETTINGS.overlayAlpha);
                    }
                });
                return;
            }

            if (data.type === "factoring") {
                for (const { node, firstIndex, lastIndex } of data.commonFactorRegions) {
                    drawDistributionProductHighlight(node, firstIndex, lastIndex, data.colors[0], data.direction);
                }
                data.remainderNodes.forEach((node, i) =>
                    drawDistributionHighlight(ctx, SETTINGS, [node], data.colors[i + 1], SETTINGS.overlayAlpha));
            }
        }

        function drawNodeRecursive(node) {
            drawNodeRecursiveToContext(node, ctx, SETTINGS, isCommuteSeparatorHidden);
        }

        function isCommuteSeparatorHidden(node, separatorIndex) {
            return false;
        }

        function drawNode(node) {
            drawNodeToContext(node, ctx, SETTINGS, isCommuteSeparatorHidden);
        }

        function drawValueNode(node) {
            drawValueNodeToContext(node, ctx, SETTINGS);
        }

        function drawRoundedNodeHighlight(node, color, lineWidth, padding) {
            if (!node || !node.layout) {
                return;
            }
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            ctx.setLineDash([]);
            const x = node.left() - padding;
            const y = node.top() - padding;
            const w = node.layout.width + padding * 2;
            const h = node.layout.height + padding * 2;
            ctx.strokeRect(x, y, w, h);
            ctx.restore();
        }

        function drawExpressionBuilderHighlightsForNode(node) {
            if (!node) {
                return;
            }
            if (node.isBuilderOuter) {
                drawRoundedNodeHighlight(node, "rgba(80, 140, 255, 0.45)", 3, 7);
            }
            if (node.isBuilderActive) {
                drawRoundedNodeHighlight(node, "rgba(10, 70, 210, 0.95)", 5, 4);
            }
            if (node.args) {
                node.args.forEach(drawExpressionBuilderHighlightsForNode);
            }
        }

        function drawExpressionBuilderHighlights() {
            if (!uiState.expressionBuilder || uiState.stage !== "builder") {
                return;
            }
            drawExpressionBuilderHighlightsForNode(expressionRoot);
        }

        function myRect(c, x1, y1, x2, y2) {
            c.rect(x1, y1, x2 - x1, y2 - y1);
        }

        function clearSelection() {
            selection.status = "no";
            selection.node = null;
            selection.firstPart = -1;
            selection.lastPart = -1;
            selection.clicks = [];
            demoSelectionClickIndex = 0;
            uiState.selectionRecorded = false;
            updateWorkspaceToolbar();
        }

        function clearInteraction({ preserveWorkspaceRewrite = false } = {}) {
            if (!preserveWorkspaceRewrite) clearWorkspaceRewriteFlight();
            if (uiState.simpleToolAnimation) {
                cancelAnimationFrame(uiState.simpleToolAnimation.frameId);
                uiState.simpleToolAnimation = null;
                workspaceSvg.removeAttribute("data-tool-transition");
            }
            if (uiState.commuteAnimation?.frameId != null) cancelAnimationFrame(uiState.commuteAnimation.frameId);
            uiState.commuteAnimation = null;
            workspaceSvg.removeAttribute("data-commute-phase");
            if (uiState.distributionAnimation?.frameId != null) cancelAnimationFrame(uiState.distributionAnimation.frameId);
            uiState.distributionAnimation = null;
            workspaceSvg.removeAttribute("data-distribution-phase");
            workspaceSvg.removeAttribute("data-factoring-phase");
            if (uiState.postviewTimerId !== null) {
                clearTimeout(uiState.postviewTimerId);
            }
            if (uiState.previewTimerId !== null) {
                clearTimeout(uiState.previewTimerId);
            }
            uiState.postviewTimerId = null;
            uiState.previewTimerId = null;
            uiState.postviewData = null;
            uiState.activeTool = null;
            uiState.activeToolCategory = null;
            uiState.expressionBuilder = null;
            uiState.toolMode = getDefaultToolModeForSelection();
            uiState.stage = "idle";
            uiState.chosenDirection = null;
            uiState.chosenIdentity = null;
            uiState.inputText = "";
            uiState.message = "";
            uiState.commuteSelectedIndex = -1;
            uiState.commuteOrder = [];
            uiState.previewColors = null;
            dismissWorkspaceError();
            hideBuilderRewritePreview();
            renderToolArea();
        }

        function cancelCurrentWorkspaceSelection() {
            const guidedStep = getCurrentDemoStep();
            if (!selection.node || (isDemoModeActive() && !["select", "clear"].includes(guidedStep?.type))) {
                return false;
            }
            const selectionUndo = !compilingMoves || isDemoModeActive() ? captureSelectionUndoState() : null;
            const point = captureGuidedUndoPoint();
            recordSessionStep({ type: "clear" });
            clearSelection();
            clearInteraction();
            rememberSelectionChangeForUndo(selectionUndo);
            if (isDemoModeActive() && guidedStep?.type === "clear") advanceDemoStep();
            rememberGuidedUndoPoint(point);
            renderLevelInfo(currentLevelIndex);
            refreshStatus();
            drawExpression();
            return true;
        }

        function resetInteractionOnly() {
            clearInteraction();
            refreshStatus();
            drawExpression();
        }

        function distanceFromPointToRect(x, y, left, top, right, bottom) {
            const dx = x < left ? left - x : x > right ? x - right : 0;
            const dy = y < top ? top - y : y > bottom ? y - bottom : 0;
            return Math.hypot(dx, dy);
        }

        function distanceFromPointToSegment(x, y, x1, y1, x2, y2) {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const lengthSquared = dx * dx + dy * dy;
            if (lengthSquared === 0) {
                return Math.hypot(x - x1, y - y1);
            }
            const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared));
            return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
        }

        function distanceFromPointToSegments(x, y, segments) {
            return segments.reduce(
                (nearest, segment) => Math.min(nearest, distanceFromPointToSegment(x, y, ...segment)),
                Number.POSITIVE_INFINITY
            );
        }

        function getSelectionTargetArea(target) {
            if (!target || !target.node) {
                return Number.POSITIVE_INFINITY;
            }
            const node = target.node;
            if (node.type === "prod") {
                return Math.max(1, node.args[target.lastPart].right() - node.args[target.firstPart].left()) *
                    Math.max(1, node.bottom() - node.top());
            }
            if (node.type === "sum") {
                return Math.max(1, node.right() - node.left()) *
                    Math.max(1, node.args[target.lastPart].bottom() - node.args[target.firstPart].top());
            }
            return Math.max(1, node.right() - node.left()) * Math.max(1, node.bottom() - node.top());
        }

        function getInverseHeaderBottom(node) {
            const barTop = Number(node.layout?.inverseBarTop);
            const barThickness = Number(node.layout?.inverseBarThickness);
            const headerBottom = Number.isFinite(barTop) && Number.isFinite(barThickness)
                ? barTop + barThickness : Number(node.layout?.inverseDenominatorBoxTop);
            return node.top() + (Number.isFinite(headerBottom)
                ? headerBottom : Math.max(1, (node.bottom() - node.top()) / 2));
        }

        function collectVisibleObjectCandidates(node, x, y, candidates) {
            if (!node) {
                return;
            }

            if (node.type === "value") {
                candidates.push({
                    node,
                    firstPart: 0,
                    lastPart: 0,
                    distance: distanceFromPointToRect(x, y, node.left(), node.top(), node.right(), node.bottom())
                });
                return;
            }

            (node.args || []).forEach(child => collectVisibleObjectCandidates(child, x, y, candidates));

            if (node.type === "prod") {
                const centerY = (node.top() + node.bottom()) / 2;
                const hasSeparatorBar = nodeHasSeparators(node);
                for (let j = 1; j < node.layout.vLines.length - 1; j++) {
                    const separatorX = relVLine(node, j);
                    const distance = hasSeparatorBar
                        ? distanceFromPointToSegment(x, y, separatorX, node.top(), separatorX, node.bottom())
                        : Math.max(0, Math.hypot(x - separatorX, y - centerY) - SETTINGS.flare);
                    candidates.push({ node, firstPart: j - 1, lastPart: j, distance });
                }
                return;
            }

            if (node.type === "sum") {
                const centerX = (node.left() + node.right()) / 2;
                const hasSeparatorBar = nodeHasSeparators(node);
                for (let j = 1; j < node.layout.hLines.length - 1; j++) {
                    const separatorY = relHLine(node, j);
                    const distance = hasSeparatorBar
                        ? distanceFromPointToSegment(x, y, node.left(), separatorY, node.right(), separatorY)
                        : Math.max(0, Math.hypot(x - centerX, y - separatorY) - SETTINGS.flare);
                    candidates.push({ node, firstPart: j - 1, lastPart: j, distance });
                }
                return;
            }

            if (node.type === "inv") {
                const clickedInverseHeader =
                    x >= node.left() &&
                    x <= node.right() &&
                    y >= node.top() &&
                    y <= getInverseHeaderBottom(node);

                // Only the solid black numerator/header (the 1 and fraction
                // bar) targets the inverse wrapper. Below it, including the
                // denominator padding and lower outline, selection is resolved
                // exclusively among the inverse's descendants collected above.
                if (clickedInverseHeader) {
                    candidates.push({
                        node,
                        firstPart: 0,
                        lastPart: 0,
                        distance: 0
                    });
                }
            }
        }

        function findNearestVisibleObject(x, y, pointerType) {
            const candidates = [];
            collectVisibleObjectCandidates(expressionRoot, x, y, candidates);
            candidates.sort((a, b) => {
                const distanceDifference = a.distance - b.distance;
                if (Math.abs(distanceDifference) > 0.5) {
                    return distanceDifference;
                }
                return getSelectionTargetArea(a) - getSelectionTargetArea(b);
            });
            const nearest = candidates[0] || null;
            const maximumDistance = getSelectionBufferWidth() * 3;
            return nearest && nearest.distance <= maximumDistance ? nearest : null;
        }

        function findPathToNode(node, targetNode, path = []) {
            if (!node) {
                return null;
            }
            if (node === targetNode) {
                return path;
            }
            for (let i = 0; i < (node.args || []).length; i++) {
                const childPath = findPathToNode(node.args[i], targetNode, path.concat(i));
                if (childPath) {
                    return childPath;
                }
            }
            return null;
        }

        function getCoveragePathsForSelectionTarget(target) {
            if (!target || !target.node) {
                return [];
            }
            const nodePath = findPathToNode(expressionRoot, target.node);
            if (!nodePath) {
                return [];
            }
            if (target.node.type === "sum" || target.node.type === "prod") {
                return [
                    nodePath.concat(target.firstPart),
                    nodePath.concat(target.lastPart)
                ];
            }
            return [nodePath];
        }

        function getCommonPath(paths) {
            if (!paths.length) {
                return [];
            }
            const common = [];
            const shortestLength = Math.min(...paths.map(path => path.length));
            for (let i = 0; i < shortestLength; i++) {
                const value = paths[0][i];
                if (!paths.every(path => path[i] === value)) {
                    break;
                }
                common.push(value);
            }
            return common;
        }

        function selectionTargetContainingPaths(paths) {
            if (!paths.length) {
                return null;
            }
            const commonPath = getCommonPath(paths);
            const commonNode = nodeAtPath(expressionRoot, commonPath);
            if (!commonNode) {
                return null;
            }
            if (commonNode.type === "sum" || commonNode.type === "prod") {
                if (paths.some(path => path.length === commonPath.length)) {
                    return {
                        node: commonNode,
                        firstPart: 0,
                        lastPart: Math.max(0, commonNode.args.length - 1)
                    };
                }
                const childIndices = paths.map(path => path[commonPath.length]);
                return {
                    node: commonNode,
                    firstPart: Math.min(...childIndices),
                    lastPart: Math.max(...childIndices)
                };
            }
            return {
                node: commonNode,
                firstPart: 0,
                lastPart: 0
            };
        }

        function applySelectionTarget(target) {
            if (!target || !target.node) {
                return false;
            }
            selection.status = "yes";
            selection.node = target.node;
            selection.firstPart = target.firstPart;
            selection.lastPart = target.lastPart;
            uiState.selectionRecorded = false;
            return true;
        }

        function getSelectionTargetExpandedWith(target) {
            if (!selection.node) {
                return target;
            }
            return selectionTargetContainingPaths([
                ...getCoveragePathsForSelectionTarget(selection),
                ...getCoveragePathsForSelectionTarget(target)
            ]);
        }

        function isCoveragePathInsideSelectionTarget(path, target) {
            if (!Array.isArray(path) || !target || !target.node) {
                return false;
            }
            const targetPath = findPathToNode(expressionRoot, target.node);
            if (!targetPath || targetPath.some((part, index) => path[index] !== part)) {
                return false;
            }
            if (path.length === targetPath.length) {
                return target.node.type !== "sum" && target.node.type !== "prod" || (
                    target.firstPart === 0 && target.lastPart === target.node.args.length - 1
                );
            }
            if (target.node.type === "sum" || target.node.type === "prod") {
                const childIndex = path[targetPath.length];
                return childIndex >= target.firstPart && childIndex <= target.lastPart;
            }
            return true;
        }

        function isSelectionTargetInside(target, allowedTarget) {
            const coveragePaths = getCoveragePathsForSelectionTarget(target);
            return coveragePaths.length > 0 && coveragePaths.every(path => (
                isCoveragePathInsideSelectionTarget(path, allowedTarget)
            ));
        }

        function isDemoSelectionTargetAllowed(target) {
            if (!isDemoModeActive()) {
                return true;
            }
            const step = getCurrentDemoStep();
            if (!step || step.type !== "select") {
                return false;
            }
            return true;
        }

        function growSelectionToInclude(target) {
            const expandedTarget = getSelectionTargetExpandedWith(target);
            if (!isDemoSelectionTargetAllowed(expandedTarget)) {
                return false;
            }
            const path = findPathToNode(expressionRoot, target.node);
            const clicks = selection.clicks || [];
            if (!applySelectionTarget(expandedTarget)) return false;
            selection.clicks = path ? [...clicks, { path, firstPart: target.firstPart, lastPart: target.lastPart }] : clicks;
            return true;
        }

        function getSelectionBox() {
            if (!selection.node) {
                return null;
            }

            const margin = getSelectionMargin();
            let left, right, top, bottom;
            if (selection.node.type === "prod") {
                left = selection.node.args[selection.firstPart].left() - margin;
                right = selection.node.args[selection.lastPart].right() + margin;
                top = selection.node.top() - margin;
                bottom = selection.node.bottom() + margin;
            } else if (selection.node.type === "sum") {
                left = selection.node.left() - margin;
                right = selection.node.right() + margin;
                top = selection.node.args[selection.firstPart].top() - margin;
                bottom = selection.node.args[selection.lastPart].bottom() + margin;
            } else {
                left = selection.node.left() - margin;
                right = selection.node.right() + margin;
                top = selection.node.top() - margin;
                bottom = selection.node.bottom() + margin;
            }

            return {
                left,
                right,
                top,
                bottom,
                centerX: (left + right) / 2,
                centerY: (top + bottom) / 2
            };
        }

        function isPointInsideCurrentSelection(x, y) {
            const box = getSelectionBox();
            return !!box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
        }

        function isPointInsideExpression(x, y) {
            if (!expressionRoot) {
                return false;
            }
            const bounds = getExpressionBounds();
            return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
        }

        function positionFloatingMenu() {
            if (!selection.node) {
                hideFloatingMenu();
                return;
            }

            const box = getSelectionBox();
            if (!box) {
                hideFloatingMenu();
                return;
            }

            // Put the menu directly below the selected region, with the left
            // edge of the menu aligned to the left edge of the selection.
            uiState.floatingMenuX = box.left;
            uiState.floatingMenuY = box.bottom + 8;
        }

        function showFloatingMenu() {
            if (uiState.mode !== "edit") {
                hideFloatingMenu();
                return;
            }
            if (!uiState.showFloatingMenu || !selection.node || uiState.stage === "postview") {
                hideFloatingMenu();
                return;
            }

            positionFloatingMenu();
            floatingToolMenu.style.left = `${uiState.floatingMenuX}px`;
            floatingToolMenu.style.top = `${uiState.floatingMenuY}px`;
            floatingToolMenu.classList.remove("hidden");

            // Default keyboard focus to first menu item so Enter works immediately.
            const firstButton = floatingToolMenu.querySelector("button");
            if (firstButton) {
                firstButton.focus();
            }
        }

        function hideFloatingMenu() {
            floatingToolMenu.classList.add("hidden");
            floatingToolMenu.innerHTML = "";
        }

        function getSelectedSliceLength() {
            if (!selection.node) {
                return 0;
            }
            if (selection.node.type === "sum" || selection.node.type === "prod") {
                return selection.lastPart - selection.firstPart + 1;
            }
            return 1;
        }

        function cloneSelectedRangeNode() {
            if (!selection.node) {
                return null;
            }
            if (selection.node.type === "sum") {
                const terms = selection.node.args
                    .slice(selection.firstPart, selection.lastPart + 1)
                    .map(cloneNode);
                return makeSumFromTerms(terms);
            }
            if (selection.node.type === "prod") {
                const factors = selection.node.args
                    .slice(selection.firstPart, selection.lastPart + 1)
                    .map(cloneNode);
                return makeProductFromFactors(factors);
            }
            return cloneNode(selection.node);
        }

        function getSelectedWrapperData() {
            if (!selection.node) {
                return null;
            }

            if (selection.node.type === "sum") {
                return {
                    wrapper: makeSumFromTerms(selection.node.args.slice(selection.firstPart, selection.lastPart + 1).map(cloneNode)),
                    isSlice: true,
                    type: "sum"
                };
            }

            if (selection.node.type === "prod") {
                return {
                    wrapper: makeProductFromFactors(selection.node.args.slice(selection.firstPart, selection.lastPart + 1).map(cloneNode)),
                    isSlice: true,
                    type: "prod"
                };
            }

            return {
                wrapper: cloneNode(selection.node),
                isSlice: false,
                type: selection.node.type
            };
        }

        function replaceSelectedNode(replacementNode) {
            if (!selection.node) {
                return false;
            }

            if (selection.node === expressionRoot) {
                expressionRoot = replacementNode;
                syncCurrentExpressionRoot();
                return true;
            }

            return replaceNodeByReference(expressionRoot, selection.node, replacementNode);
        }

        function replaceSelectedRange(replacementNode) {
            if (!selection.node) {
                return false;
            }

            if (selection.node.type === "sum") {
                const before = selection.node.args.slice(0, selection.firstPart);
                const after = selection.node.args.slice(selection.lastPart + 1);
                selection.node.args = [...before, replacementNode, ...after];
                return true;
            }

            if (selection.node.type === "prod") {
                const before = selection.node.args.slice(0, selection.firstPart);
                const after = selection.node.args.slice(selection.lastPart + 1);
                selection.node.args = [...before, replacementNode, ...after];
                return true;
            }

            return replaceSelectedNode(replacementNode);
        }

        function replaceSelectedRangeWithAnimation(replacement) {
            const transition = captureSimpleToolTransition();
            replaceSelectedRange(replacement);
            finishOperation({ transition });
            return true;
        }

        function replaceNodeByReference(currentNode, targetNode, replacementNode) {
            for (let i = 0; i < currentNode.args.length; i++) {
                if (currentNode.args[i] === targetNode) {
                    currentNode.args[i] = replacementNode;
                    return true;
                }
                if (replaceNodeByReference(currentNode.args[i], targetNode, replacementNode)) {
                    return true;
                }
            }
            return false;
        }

        function makeProductFromFactors(factors) {
            if (factors.length === 0) {
                return new ExprNode("value", [], "1");
            }
            if (factors.length === 1) {
                return factors[0];
            }
            return new ExprNode("prod", factors, null);
        }

        function makeSumFromTerms(terms) {
            if (terms.length === 0) {
                return new ExprNode("value", [], "0");
            }
            if (terms.length === 1) {
                return terms[0];
            }
            return new ExprNode("sum", terms, null);
        }

        function getTermFactors(node) {
            if (node.type === "prod") {
                return node.args;
            }
            return [node];
        }

        function getSelectedTerms() {
            if (!selection.node || selection.node.type !== "sum") {
                return [];
            }
            return selection.node.args.slice(selection.firstPart, selection.lastPart + 1);
        }

        function getCommonLeftFactorCount(selectedTerms) {
            if (selectedTerms.length < 2) {
                return 0;
            }
            const factorLists = selectedTerms.map(getTermFactors);
            const minLen = Math.min(...factorLists.map(list => list.length));
            let count = 0;
            for (let i = 0; i < minLen; i++) {
                const candidate = factorLists[0][i];
                if (factorLists.every(list => sameExpression(list[i], candidate))) {
                    count += 1;
                } else {
                    break;
                }
            }
            return count;
        }

        function getCommonRightFactorCount(selectedTerms) {
            if (selectedTerms.length < 2) {
                return 0;
            }
            const factorLists = selectedTerms.map(getTermFactors);
            const minLen = Math.min(...factorLists.map(list => list.length));
            let count = 0;
            for (let i = 1; i <= minLen; i++) {
                const candidate = factorLists[0][factorLists[0].length - i];
                if (factorLists.every(list => sameExpression(list[list.length - i], candidate))) {
                    count += 1;
                } else {
                    break;
                }
            }
            return count;
        }

        function getFactoringData(direction) {
            if (!selection.node || selection.node.type !== "sum") {
                return null;
            }
            if (getSelectedSliceLength() < 2) {
                return null;
            }
            const selectedTerms = getSelectedTerms();
            const matchedCommonCount = direction === "left"
                ? getCommonLeftFactorCount(selectedTerms)
                : getCommonRightFactorCount(selectedTerms);
            const maximumExplicitCommonCount = Math.max(
                0,
                Math.min(...selectedTerms.map(term => getTermFactors(term).length)) - 1
            );
            const commonCount = Math.min(matchedCommonCount, maximumExplicitCommonCount);

            return { selectedTerms, commonCount };
        }

        function getDistributionData(direction) {
            if (!selection.node || selection.node.type !== "prod" || getSelectedSliceLength() < 2) {
                return null;
            }

            if (direction === "left") {
                const sumNode = selection.node.args[selection.lastPart];
                if (!sumNode || sumNode.type !== "sum") {
                    return null;
                }
                return { sumNode };
            }

            const sumNode = selection.node.args[selection.firstPart];
            if (!sumNode || sumNode.type !== "sum") {
                return null;
            }
            return { sumNode };
        }

        function canCommute() {
            return canCommuteRotate();
        }

        function canCommuteRotate() {
            return !!selection.node &&
                (selection.node.type === "sum" || selection.node.type === "prod") &&
                getSelectedSliceLength() >= 2;
        }

        function canDistribute() {
            return !!(getDistributionData("left") || getDistributionData("right"));
        }

        function canFactor() {
            const left = getFactoringData("left");
            const right = getFactoringData("right");
            return !!((left && left.commonCount > 0) || (right && right.commonCount > 0));
        }

        function canInsertIdentity() {
            return !!selection.node;
        }

        function canReplaceOneWithInverseProduct() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "value" && node.value === "1";
        }

        function canReplaceZeroWithOppositeSum() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "value" && node.value === "0";
        }

        function canInsertZeroProduct() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "value" && node.value === "0";
        }

        function getProductInverseCancellationData() {
            const node = cloneSelectedRangeNode();
            if (!node || node.type !== "prod" || !node.args || node.args.length < 2) {
                return null;
            }

            for (let inverseIndex = 0; inverseIndex < node.args.length; inverseIndex++) {
                const possibleInverse = node.args[inverseIndex];
                if (!isInvNode(possibleInverse)) {
                    continue;
                }

                // A may itself be a product. Since products are normalized by
                // flattening nested products, A times inverse(A) can appear as
                // a · b · c · inverse(a · b · c). Match the inverse against any
                // collection of sibling factors, not just a single sibling.
                const requiredFactors = getProductFactorsForMatching(possibleInverse.args[0]);
                const expressionIndices = findMatchingNodeIndices(requiredFactors, node.args, new Set(), inverseIndex);
                if (expressionIndices) {
                    const expressionNode = makeProductFromFactors(
                        expressionIndices.map(index => cloneNode(node.args[index]))
                    );
                    return {
                        productNode: node,
                        expressionNode,
                        inverseNode: possibleInverse,
                        inverseIndex,
                        expressionIndices
                    };
                }
            }

            return null;
        }

        function canCancelProductWithInverse() {
            return !!getProductInverseCancellationData();
        }

        function getInverseDistributionData() {
            const node = cloneSelectedRangeNode();
            if (!isInvNode(node)) {
                return null;
            }
            const productNode = node.args[0];
            if (!productNode || productNode.type !== "prod" || productNode.args.length < 2) {
                return null;
            }
            return { inverseNode: node, productNode };
        }

        function canDistributeInverseOverProduct() {
            return !!getInverseDistributionData();
        }

        function getInverseFactoringData() {
            const node = cloneSelectedRangeNode();
            if (!node || node.type !== "prod" || node.args.length < 2) {
                return null;
            }
            const inverseNodes = node.args.filter(child => isInvNode(child));
            if (inverseNodes.length !== node.args.length) {
                return null;
            }
            return { productNode: node, inverseNodes };
        }

        function canFactorProductOfInverses() {
            return !!getInverseFactoringData();
        }


        function valueNode(value) {
            return new ExprNode("value", [], String(value));
        }

        function isValueNode(node, value) {
            return !!node && node.type === "value" && node.value === String(value);
        }

        function isInvNode(node) {
            return !!node && node.type === "inv" && node.args && node.args.length === 1;
        }

        function isProdNode(node) {
            return !!node && node.type === "prod" && node.args && node.args.length >= 1;
        }

        function isSumNode(node) {
            return !!node && node.type === "sum" && node.args && node.args.length >= 1;
        }

        function makeInverseNode(node) {
            return new ExprNode("inv", [cloneNode(node)], null);
        }

        function getInverseRewriteApplicability() {
            const out = {};
            for (const key of INVERSE_REWRITE_TOOLS) {
                out[key] = canApplyInverseRewrite(key);
            }
            return out;
        }

        function canApplyInverseRewrite(ruleName) {
            return !!getInverseRewriteReplacement(ruleName);
        }

        function getInverseRewriteReplacement(ruleName) {
            const node = cloneSelectedRangeNode();
            if (!node) {
                return null;
            }

            if (ruleName === "rewriteInvOneToOne") {
                return isInvNode(node) && isValueNode(node.args[0], "1") ? valueNode("1") : null;
            }

            if (ruleName === "rewriteInvNegOneToNegOne") {
                return isInvNode(node) && isValueNode(node.args[0], "-1") ? valueNode("-1") : null;
            }

            if (ruleName === "rewriteNegOneToInvNegOne") {
                return isValueNode(node, "-1") ? makeInverseNode(valueNode("-1")) : null;
            }

            return null;
        }

        function applyInverseRewrite(ruleName) {
            const replacement = getInverseRewriteReplacement(ruleName);
            if (!replacement) {
                return false;
            }
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function getIdentityEliminationData() {
            if (!selection.node) {
                return null;
            }

            if (selection.node.type === "sum") {
                const targets = [];
                for (let i = selection.firstPart; i <= selection.lastPart; i++) {
                    const child = selection.node.args[i];
                    if (child.type === "value" && child.value === "0") {
                        targets.push(child);
                    }
                }
                if (targets.length === 0) {
                    return null;
                }
                return { kind: "sum", targets };
            }

            if (selection.node.type === "prod") {
                const targets = [];
                for (let i = selection.firstPart; i <= selection.lastPart; i++) {
                    const child = selection.node.args[i];
                    if (child.type === "value" && child.value === "1") {
                        targets.push(child);
                    }
                }
                if (targets.length === 0) {
                    return null;
                }
                return { kind: "prod", targets };
            }

            return null;
        }

        function canEliminateIdentities() {
            return !!getIdentityEliminationData();
        }

        function parseNonNegativeInteger(text) {
            if (!/^\d+$/.test(text.trim())) {
                return null;
            }
            return Number(text.trim());
        }

        function canFactorNumber() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "value" && parseNonNegativeInteger(node.value) !== null;
        }

        function canWriteNumberAsSum() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "value" && parseNonNegativeInteger(node.value) !== null;
        }

        function parseNumericValue(text) {
            const trimmed = String(text).trim();
            if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) {
                return null;
            }
            return Number(trimmed);
        }

        function evaluatePureNumericProductNode(node) {
            if (!node || node.type !== "prod" || !node.args || node.args.length === 0) {
                return null;
            }

            const values = [];
            for (const child of node.args) {
                if (!child || child.type !== "value") {
                    return null;
                }
                const parsed = parseNumericValue(child.value);
                if (parsed === null || Number.isNaN(parsed)) {
                    return null;
                }
                values.push(parsed);
            }

            return values.reduce((a, b) => a * b, 1);
        }

        function evaluateSumContainingProductsNode(node) {
            if (!node || node.type !== "sum" || !node.args || node.args.length === 0) {
                return null;
            }

            const termValues = [];
            for (const term of node.args) {
                if (!term) {
                    return null;
                }

                if (term.type === "value") {
                    const parsed = parseNumericValue(term.value);
                    if (parsed === null || Number.isNaN(parsed)) {
                        return null;
                    }
                    termValues.push(parsed);
                    continue;
                }

                if (term.type === "prod") {
                    const productValue = evaluatePureNumericProductNode(term);
                    if (productValue === null || Number.isNaN(productValue)) {
                        return null;
                    }
                    termValues.push(productValue);
                    continue;
                }

                return null;
            }

            return termValues.reduce((a, b) => a + b, 0);
        }

        function evaluateSumOrProductNode(node) {
            if (!node || (node.type !== "sum" && node.type !== "prod")) {
                return null;
            }
            if (!node.args || node.args.length === 0) {
                return null;
            }

            const values = [];
            for (const child of node.args) {
                if (!child || child.type !== "value") {
                    return null;
                }
                const parsed = parseNumericValue(child.value);
                if (parsed === null || Number.isNaN(parsed)) {
                    return null;
                }
                values.push(parsed);
            }

            return node.type === "sum"
                ? values.reduce((a, b) => a + b, 0)
                : values.reduce((a, b) => a * b, 1);
        }

        function numbersAreEqualForEvaluation(a, b) {
            return Math.abs(a - b) < 1e-9;
        }

        function formatEvaluationResultForExpression(value) {
            if (!Number.isFinite(value)) {
                return String(value);
            }
            if (Math.abs(value) < 1e-12) {
                return "0";
            }
            const rounded = Math.round(value);
            if (Math.abs(value - rounded) < 1e-9) {
                return String(rounded);
            }
            return Number(value.toPrecision(12)).toString();
        }

        function canEvaluateSum() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "sum" && evaluateSumOrProductNode(node) !== null;
        }

        function canEvaluateProduct() {
            const node = cloneSelectedRangeNode();
            return !!node && node.type === "prod" && evaluateSumOrProductNode(node) !== null;
        }

        function canEvaluateSumContainingProducts() {
            const node = cloneSelectedRangeNode();
            if (!node || node.type !== "sum" || !node.args || node.args.length === 0) {
                return false;
            }

            const containsProductTerm = node.args.some(term => term && term.type === "prod");
            if (!containsProductTerm) {
                return false;
            }

            return evaluateSumContainingProductsNode(node) !== null;
        }

        const ARITHMETIC_TOOL_LEVELS = {
            arithmeticLevel0: 0,
            arithmeticLevel1: 1,
            arithmeticLevel2: 2,
            arithmeticLevel3: 3
        };

        function isArithmeticEquivalenceTool(toolName) {
            return Object.prototype.hasOwnProperty.call(ARITHMETIC_TOOL_LEVELS, toolName);
        }

        function isNumericalRewriteTool(toolName) {
            return toolName === "numericalRewrite" || isArithmeticEquivalenceTool(toolName);
        }

        function getNumericLeafValue(node) {
            if (!node || node.type !== "value") {
                return null;
            }
            const parsed = parseNumericValue(node.value);
            return parsed === null || Number.isNaN(parsed) || !Number.isFinite(parsed)
                ? null
                : parsed;
        }

        function evaluateArithmeticNode(node) {
            if (!node) {
                return null;
            }
            if (node.type === "value") {
                return getNumericLeafValue(node);
            }
            if (!Array.isArray(node.args) || node.args.length === 0) {
                return null;
            }
            const values = node.args.map(evaluateArithmeticNode);
            if (values.some(value => value === null || Number.isNaN(value) || !Number.isFinite(value))) {
                return null;
            }
            let result = null;
            if (node.type === "sum") {
                result = values.reduce((a, b) => a + b, 0);
            } else if (node.type === "prod") {
                result = values.reduce((a, b) => a * b, 1);
            } else {
                return null;
            }
            return Number.isFinite(result) && !Number.isNaN(result) ? result : null;
        }

        function greatestCommonDivisorBigInt(a, b) {
            let x = a < 0n ? -a : a;
            let y = b < 0n ? -b : b;
            while (y !== 0n) {
                const remainder = x % y;
                x = y;
                y = remainder;
            }
            return x;
        }

        function makeExactRational(numerator, denominator = 1n) {
            if (denominator === 0n) {
                return null;
            }
            let nextNumerator = numerator;
            let nextDenominator = denominator;
            if (nextDenominator < 0n) {
                nextNumerator = -nextNumerator;
                nextDenominator = -nextDenominator;
            }
            const divisor = greatestCommonDivisorBigInt(nextNumerator, nextDenominator) || 1n;
            return {
                numerator: nextNumerator / divisor,
                denominator: nextDenominator / divisor
            };
        }

        function addExactRationals(first, second) {
            return makeExactRational(
                first.numerator * second.denominator + second.numerator * first.denominator,
                first.denominator * second.denominator
            );
        }

        function multiplyExactRationals(first, second) {
            return makeExactRational(
                first.numerator * second.numerator,
                first.denominator * second.denominator
            );
        }

        function getWholeNumberBigIntFromNode(node) {
            if (!node || node.type !== "value" || !/^\d+$/.test(String(node.value))) {
                return null;
            }
            return BigInt(node.value);
        }

        function evaluateNumericalRewriteNodeExactly(node) {
            if (!node) {
                return null;
            }
            if (node.type === "value") {
                const text = String(node.value);
                if (text === "-1") {
                    return makeExactRational(-1n);
                }
                return /^\d+$/.test(text) ? makeExactRational(BigInt(text)) : null;
            }
            if (!Array.isArray(node.args) || node.args.length === 0) {
                return null;
            }
            if (node.type === "sum") {
                let result = makeExactRational(0n);
                for (const child of node.args) {
                    const value = evaluateNumericalRewriteNodeExactly(child);
                    if (!value) {
                        return null;
                    }
                    result = addExactRationals(result, value);
                }
                return result;
            }
            if (node.type === "prod") {
                let result = makeExactRational(1n);
                for (const child of node.args) {
                    const value = evaluateNumericalRewriteNodeExactly(child);
                    if (!value) {
                        return null;
                    }
                    result = multiplyExactRationals(result, value);
                }
                return result;
            }
            if (node.type === "inv" && node.args.length === 1) {
                const value = evaluateNumericalRewriteNodeExactly(node.args[0]);
                return value && value.numerator !== 0n
                    ? makeExactRational(value.denominator, value.numerator)
                    : null;
            }
            return null;
        }

        function numericalRewriteNodesHaveSameStructure(first, second) {
            return sameExpression(normalizeCloneForMatching(first), normalizeCloneForMatching(second));
        }

        function recordedInsertionTool(toolName, original) {
            if (toolName === "replaceOneWithInverseProduct" && isValueNode(original, 1)) return toolName;
            if (!isValueNode(original, 0)) return null;
            if (toolName === "cancelOpposites") return toolName;
            if (["insertZeroProduct", "insertZeroProductLeft", "insertZeroProductRight"].includes(toolName)) {
                return "insertZeroProduct";
            }
            return null;
        }

        function isRecordedRewriteTool(toolName) {
            return isNumericalBuilderTool(toolName) || toolName === "automaticNumericalRewrite" ||
                ["cancelOpposites", "cancelProductWithInverse", "replaceOneWithInverseProduct", "zeroProduct",
                    "insertZeroProduct", "insertZeroProductLeft", "insertZeroProductRight"].includes(toolName);
        }

        function hasKnownZeroDivisor(node) {
            if (isInvNode(node)) {
                const denominator = node.args[0];
                if (isAlwaysZeroExpression(denominator) ||
                    evaluateNumericalRewriteNodeExactly(denominator)?.numerator === 0n) return true;
            }
            return node.args.some(hasKnownZeroDivisor);
        }

        function isValidRecordedRewrite(original, replacement) {
            if (numericalRewriteNodesHaveSameStructure(original, replacement)) return false;
            return areRewriteExpressionsEquivalent(original, replacement);
        }

        function areRewriteExpressionsEquivalent(original, replacement) {
            try {
                // Compare rational functions on the domain where both sides are defined.
                return ExplodedAlgebraNotation.areEquivalentTrees(original, replacement);
            } catch {
                // Undefined or impractically large expressions cannot be verified.
                return false;
            }
        }

        function getMatchingPlaybackRewrite(selected, requestedIndex = null) {
            if (!prescribedRewritesEnabled || !selected || buildingStartingExpression) return null;
            if (isDemoModeActive() && !getCurrentDemoStep()?.rewrite) return null;
            if (isDemoModeActive()) {
                const pair = getCurrentDemoStep().rewrite;
                const original = normalizeCloneForMatching(textToExpression(pair[0]));
                if (requestedIndex !== null && requestedIndex !== numericalRewriteIndex) return null;
                return sameExpression(normalizeCloneForMatching(selected), original)
                    ? { original, to: pair[1], index: numericalRewriteIndex } : null;
            }
            const matches = rewrite => sameExpression(normalizeCloneForMatching(selected), rewrite.original);
            if (requestedIndex !== null) {
                const rewrite = prescribedGuide?.rewrites[requestedIndex];
                if (requestedIndex < numericalRewriteIndex || !rewrite || !matches(rewrite)) return null;
                if (isDemoModeActive() && requestedIndex !== numericalRewriteIndex) return null;
                return { ...rewrite, index: requestedIndex };
            }
            const index = exerciseMode === "have-some-rewrites-mode"
                ? prescribedGuide.rewrites.findIndex((rewrite, i) => i >= numericalRewriteIndex && matches(rewrite))
                : numericalRewriteIndex;
            const rewrite = prescribedGuide?.rewrites[index];
            return rewrite && matches(rewrite) ? { ...rewrite, index } : null;
        }

        function chooseAvailableRewrite(index) {
            if (index === numericalRewriteIndex) return;
            const level = getCurrentLevel();
            const pairs = level.playbackData.r;
            [pairs[index], pairs[numericalRewriteIndex]] = [pairs[numericalRewriteIndex], pairs[index]];
            prescribedGuide = makePrescribedNumericalGuide(level);
            workspaceRewriteLists = null;
            drawExpression();
        }

        function getPrescribedNumericalRewriteChoices(selectedNode = cloneSelectedRangeNode()) {
            if (!prescribedRewritesEnabled) {
                const guide = getCurrentDemoStep();
                return guide?.action === "chooseNumericalRewrite" ? [guide.value] : [];
            }
            const rewrite = getMatchingPlaybackRewrite(selectedNode);
            return rewrite ? [rewrite.to] : [];
        }

        function exactRationalsAreEqual(first, second) {
            return !!first && !!second &&
                first.numerator === second.numerator &&
                first.denominator === second.denominator;
        }

        function evaluateWholeNumberBuilderNode(node) {
            if (node?.type !== "value" &&
                (!["sum", "prod"].includes(node?.type) || node.args.some(child => child.type !== "value"))) {
                return null;
            }
            if ((node.type === "value" ? [node] : node.args).some(child => parseNonNegativeInteger(child.value) === null)) {
                return null;
            }
            return evaluateArithmeticNode(node);
        }

        function parseIntegerInput(text) {
            const trimmed = String(text || "").trim();
            if (!/^-?\d+$/.test(trimmed)) {
                return null;
            }
            return Number(trimmed);
        }

        function isPositiveIntegerValueNode(node) {
            return !!node &&
                node.type === "value" &&
                parseNonNegativeInteger(node.value) !== null &&
                parseNonNegativeInteger(node.value) > 0;
        }

        function isNonNegativeIntegerValueNode(node) {
            return !!node &&
                node.type === "value" &&
                parseNonNegativeInteger(node.value) !== null;
        }

        function isNegativeUnitNode(node) {
            return !!node && node.type === "value" && node.value === "-1";
        }

        function evaluateSignedIntegerNode(node) {
            if (!node) {
                return null;
            }
            if (node.type === "value") {
                if (node.value === "-1") {
                    return -1;
                }
                const parsed = parseNonNegativeInteger(node.value);
                return parsed === null ? null : parsed;
            }
            if ((node.type === "sum" || node.type === "prod") && Array.isArray(node.args) && node.args.length > 0) {
                const values = node.args.map(evaluateSignedIntegerNode);
                if (values.some(value => value === null || !Number.isFinite(value))) {
                    return null;
                }
                const result = node.type === "sum"
                    ? values.reduce((a, b) => a + b, 0)
                    : values.reduce((a, b) => a * b, 1);
                return Number.isInteger(result) ? result : null;
            }
            return null;
        }

        function isCanonicalNegativeIntegerNode(node) {
            if (!node || node.type !== "prod" || !Array.isArray(node.args) || node.args.length !== 2) {
                return false;
            }
            const firstIsNegativeUnit = isNegativeUnitNode(node.args[0]) && isPositiveIntegerValueNode(node.args[1]);
            const secondIsNegativeUnit = isNegativeUnitNode(node.args[1]) && isPositiveIntegerValueNode(node.args[0]);
            return firstIsNegativeUnit || secondIsNegativeUnit;
        }

        function getSingleSignedIntegerValue(node) {
            if (isNonNegativeIntegerValueNode(node)) {
                return parseNonNegativeInteger(node.value);
            }
            if (isCanonicalNegativeIntegerNode(node)) {
                const value = evaluateSignedIntegerNode(node);
                return value === null ? null : value;
            }
            return null;
        }

        function makeSignedIntegerNode(value) {
            if (value >= 0) {
                return valueNode(String(value));
            }
            return makeProductFromFactors([valueNode("-1"), valueNode(String(Math.abs(value)))]);
        }

        function nodeContainsNegativeUnit(node) {
            if (!node) {
                return false;
            }
            if (isNegativeUnitNode(node)) {
                return true;
            }
            return Array.isArray(node.args) && node.args.some(nodeContainsNegativeUnit);
        }

        function nodeContainsCanonicalNegativeProduct(node) {
            if (!node) {
                return false;
            }
            if (isCanonicalNegativeIntegerNode(node)) {
                return true;
            }
            return Array.isArray(node.args) && node.args.some(nodeContainsCanonicalNegativeProduct);
        }

        function isPositiveSumNode(node) {
            return !!node &&
                node.type === "sum" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                node.args.every(isPositiveIntegerValueNode);
        }

        function isPositiveProductNode(node) {
            return !!node &&
                node.type === "prod" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                node.args.every(isPositiveIntegerValueNode);
        }

        function isProductWithNegativesNode(node) {
            return !!node &&
                node.type === "prod" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                !isCanonicalNegativeIntegerNode(node) &&
                nodeContainsNegativeUnit(node) &&
                evaluateSignedIntegerNode(node) !== null;
        }

        function isSumWithNegativeProductsNode(node) {
            return !!node &&
                node.type === "sum" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                nodeContainsCanonicalNegativeProduct(node) &&
                evaluateSignedIntegerNode(node) !== null;
        }

        function isSignedSumNode(node) {
            return !!node &&
                node.type === "sum" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                nodeContainsNegativeUnit(node) &&
                evaluateSignedIntegerNode(node) !== null;
        }

        function isSignedProductNode(node) {
            return !!node &&
                node.type === "prod" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                nodeContainsNegativeUnit(node) &&
                evaluateSignedIntegerNode(node) !== null;
        }

        function isDifferenceNode(node) {
            return !!node &&
                node.type === "sum" &&
                Array.isArray(node.args) &&
                node.args.length >= 2 &&
                nodeContainsCanonicalNegativeProduct(node) &&
                evaluateSignedIntegerNode(node) !== null;
        }

        function isPositiveSingleNumberSelection(node) {
            const value = getSingleSignedIntegerValue(node);
            return value !== null && value > 0;
        }

        function isSingleIntegerSelection(node) {
            return getSingleSignedIntegerValue(node) !== null;
        }

        function getStructuredNumericalToolModeForSelection(toolName) {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return null;
            }

            if (toolName === "numEvaluatePositiveSum" || toolName === "numSumPositive") {
                return isPositiveSumNode(selectedNode) ? "collapse" : null;
            }
            if (toolName === "numEvaluatePositiveProduct" || toolName === "numProductPositive") {
                return isPositiveProductNode(selectedNode) ? "collapse" : null;
            }
            if (toolName === "numWritePositiveNumberAsProduct") {
                return isPositiveSingleNumberSelection(selectedNode) ? "expand" : null;
            }
            if (toolName === "numWritePositiveNumberAsSum") {
                return isPositiveSingleNumberSelection(selectedNode) ? "expand" : null;
            }
            if (toolName === "numEvaluateSignedSum" || toolName === "numSumWithNegativeProducts") {
                return isSignedSumNode(selectedNode) ? "collapse" : null;
            }
            if (toolName === "numEvaluateSignedProduct" || toolName === "numProductWithNegatives") {
                return isSignedProductNode(selectedNode) ? "collapse" : null;
            }
            if (toolName === "numExpressNumberAsDifference") {
                return isSingleIntegerSelection(selectedNode) ? "expand" : null;
            }
            return null;
        }

        function canStructuredNumericalTool(toolName) {
            return getStructuredNumericalToolModeForSelection(toolName) !== null;
        }

        function getStructuredNumericalToolInputLabel(toolName) {
            const mode = getStructuredNumericalToolModeForSelection(toolName);
            if (toolName === "numEvaluatePositiveSum" || toolName === "numSumPositive") {
                return "Enter the single positive whole number equal to the selected sum.";
            }
            if (toolName === "numEvaluatePositiveProduct" || toolName === "numProductPositive") {
                return "Enter the single positive whole number equal to the selected product.";
            }
            if (toolName === "numWritePositiveNumberAsProduct") {
                return "Build a product of positive whole numbers equivalent to the selected number. The current expression will not change until the product is checked.";
            }
            if (toolName === "numWritePositiveNumberAsSum") {
                return "Build a sum of positive whole numbers equivalent to the selected number. The current expression will not change until the sum is checked.";
            }
            if (toolName === "numEvaluateSignedSum" || toolName === "numSumWithNegativeProducts") {
                return "Enter the single integer equal to the selected sum. Negative results may be typed with a minus sign.";
            }
            if (toolName === "numEvaluateSignedProduct" || toolName === "numProductWithNegatives") {
                return "Enter the single integer equal to the selected product. Negative results may be typed with a minus sign.";
            }
            if (toolName === "numExpressNumberAsDifference") {
                return "Build a difference equivalent to the selected number, using a sum with at least one negative product such as 8 + (-1)·3. The current expression will not change until the difference is checked.";
            }
            return mode === "expand" ? "Build an equivalent number expression." : "Enter the equivalent integer.";
        }

        function validateStructuredNumericalExpansion(toolName, completed, target) {
            let ok = false;
            let expected = "";
            if (toolName === "numWritePositiveNumberAsProduct" || toolName === "numProductPositive") {
                ok = isPositiveProductNode(completed);
                expected = "Build a product with at least two positive whole-number factors.";
            } else if (toolName === "numWritePositiveNumberAsSum" || toolName === "numSumPositive") {
                ok = isPositiveSumNode(completed);
                expected = "Build a sum with at least two positive whole-number addends.";
            } else if (toolName === "numExpressNumberAsDifference" || toolName === "numSumWithNegativeProducts") {
                ok = isDifferenceNode(completed);
                expected = "Build a difference as a sum with at least one term written as a negative product, such as 8 + ((-1)·3).";
            } else if (toolName === "numProductWithNegatives") {
                ok = isSignedProductNode(completed);
                expected = "Build a product that includes -1 and contains only integer number factors.";
            }
            if (!ok) {
                return { ok: false, error: expected };
            }
            const computed = evaluateSignedIntegerNode(completed);
            if (computed === null) {
                return { ok: false, error: "Build an integer-valued number expression." };
            }
            if (computed !== target) {
                return { ok: false, error: `That expression evaluates to ${computed}, not ${target}.` };
            }
            return { ok: true };
        }

        function applyStructuredNumericalInputTool(toolName) {
            const selectedNode = cloneSelectedRangeNode();
            const target = evaluateSignedIntegerNode(selectedNode);
            if (target === null) {
                return false;
            }
            const entered = parseIntegerInput(uiState.inputText);
            if (entered === null) {
                uiState.message = "Enter a single integer. Negative answers may be typed with a minus sign.";
                renderToolArea();
                refreshStatus();
                return false;
            }
            if (entered !== target) {
                uiState.message = `That is not correct. The selected expression evaluates to ${target}.`;
                renderToolArea();
                refreshStatus();
                return false;
            }
            return replaceSelectedRangeWithAnimation(makeSignedIntegerNode(entered));
        }

        function canEvaluate() {
            return evaluateArithmeticNode(cloneSelectedRangeNode()) !== null;
        }

        function getDoubleNegativeData() {
            if (!selection.node) {
                return null;
            }
            const wrapper = cloneSelectedRangeNode();
            if (!wrapper || wrapper.type !== "prod") {
                return null;
            }
            const indices = [];
            for (let i = 0; i < wrapper.args.length; i++) {
                if (wrapper.args[i].type === "value" && wrapper.args[i].value === "-1") {
                    indices.push(i);
                }
            }
            if (indices.length < 2) {
                return null;
            }
            return { wrapper, indices };
        }

        function canDoubleNegative() {
            const node = cloneSelectedRangeNode();
            return !!getDoubleNegativeData() || (!!node && node.type === "value" && node.value === "1");
        }

        function getZeroProductData() {
            if (!selection.node) {
                return null;
            }
            const wrapper = cloneSelectedRangeNode();
            if (!wrapper || wrapper.type !== "prod") {
                return null;
            }
            const zeroNode = wrapper.args.find(arg => arg.type === "value" && arg.value === "0");
            if (!zeroNode) {
                return null;
            }
            return { wrapper, zeroNode };
        }

        function canZeroProduct() {
            return !!getZeroProductData();
        }

        function isNegativeOf(node) {
            if (!node || node.type !== "prod") {
                return null;
            }

            // Products are normalized by flattening nested products. That means
            // the negative of a product such as (-1) · (2 · x) becomes
            // (-1) · 2 · x. Treat any single top-level -1 factor as the
            // marker for "negative of the product of the remaining factors."
            const negativeFactorIndex = node.args.findIndex(arg =>
                arg.type === "value" && arg.value === "-1"
            );
            if (negativeFactorIndex === -1) {
                return null;
            }

            const remainingFactors = node.args
                .filter((_, index) => index !== negativeFactorIndex)
                .map(cloneNode);
            return normalizeCloneForMatching(makeProductFromFactors(remainingFactors));
        }

        function getCancelOppositesData() {
            if (!selection.node) {
                return null;
            }
            const wrapper = cloneSelectedRangeNode();
            if (!wrapper || wrapper.type !== "sum") {
                return null;
            }

            const used = new Set();
            const pairs = [];
            for (let negIndex = 0; negIndex < wrapper.args.length; negIndex++) {
                if (used.has(negIndex)) {
                    continue;
                }

                const positiveExpression = isNegativeOf(wrapper.args[negIndex]);
                if (!positiveExpression) {
                    continue;
                }

                // A may itself be a sum. Since sums are normalized by flattening
                // nested sums, A + (-1) · A can appear as
                // a + b + c + (-1) · (a + b + c). Match the negative term
                // against as many sibling terms as A needs, rather than requiring
                // A to be a single sibling term.
                const requiredPositiveTerms = getSumTermsForMatching(positiveExpression);
                const posIndices = findMatchingNodeIndices(requiredPositiveTerms, wrapper.args, used, negIndex);
                if (!posIndices) {
                    continue;
                }

                used.add(negIndex);
                posIndices.forEach(index => used.add(index));
                pairs.push({
                    posIndex: posIndices[0],
                    posIndices,
                    negIndex
                });
            }

            if (pairs.length === 0) {
                return null;
            }
            return { wrapper, pairs };
        }

        function canCancelOpposites() {
            const node = cloneSelectedRangeNode();
            return !!getCancelOppositesData() || (!!node && node.type === "value" && node.value === "0");
        }

        function beginPostview(postviewData) {
            if (compilingMoves) {
                finishOperation();
                return;
            }
            if (uiState.postviewTimerId !== null) {
                clearTimeout(uiState.postviewTimerId);
            }

            uiState.stage = "postview";
            uiState.postviewData = postviewData;

            expressionRoot = normalizeExpressionTree(expressionRoot);
            syncCurrentExpressionRoot();
            const expressionChanged = rememberExpressionChangeForUndo();
            layoutExpression(expressionRoot);
            updateStepCompletion(getCurrentLevel());
            renderLevelInfo(currentLevelIndex);
            renderCurrentExpressionDisplay();
            refreshStatus();
            renderToolArea();
            saveStableExpressionState(expressionChanged);
            drawExpression();

            uiState.postviewTimerId = setTimeout(() => {
                uiState.postviewTimerId = null;
                clearSelection();
                clearInteraction();
                layoutExpression(expressionRoot);
                updateStepCompletion(getCurrentLevel());
                renderLevelInfo(currentLevelIndex);
                refreshStatus();
                drawExpression();
            }, SETTINGS.postviewDurationMs);
        }

        function getDistributionPostviewDataFromNode(distributedNode, direction, colors) {
            const factorRegions = [];
            const termRegions = [];

            const termList = distributedNode.type === "sum"
                ? distributedNode.args
                : [distributedNode];

            for (const termNode of termList) {
                if (termNode.type === "prod") {
                    if (direction === "left") {
                        const distributedFactorCount = termNode.args.length - 1;
                        const originalTermNode = termNode.args[termNode.args.length - 1];
                        const originalTermFactorCount = getTermFactors(originalTermNode).length;

                        if (distributedFactorCount > 0) {
                            factorRegions.push({
                                node: termNode,
                                firstIndex: 0,
                                lastIndex: distributedFactorCount - 1
                            });
                        }

                        termRegions.push({
                            node: termNode,
                            firstIndex: distributedFactorCount,
                            lastIndex: distributedFactorCount + originalTermFactorCount - 1
                        });
                    } else {
                        const originalTermNode = termNode.args[0];
                        const originalTermFactorCount = getTermFactors(originalTermNode).length;
                        const distributedFactorCount = termNode.args.length - 1;

                        termRegions.push({
                            node: termNode,
                            firstIndex: 0,
                            lastIndex: originalTermFactorCount - 1
                        });

                        if (distributedFactorCount > 0) {
                            factorRegions.push({
                                node: termNode,
                                firstIndex: originalTermFactorCount,
                                lastIndex: originalTermFactorCount + distributedFactorCount - 1
                            });
                        }
                    }
                } else {
                    termRegions.push({
                        node: termNode,
                        firstIndex: 0,
                        lastIndex: 0
                    });
                }
            }

            return {
                type: "distribution",
                direction,
                factorRegions,
                termRegions,
                colors
            };
        }

        function getFactoringPostviewDataFromNode(factoredNode, direction, commonCount, termCount, colors) {
            const commonFactorRegions = [];
            const remainderNodes = [];

            if (factoredNode.type === "prod") {
                if (direction === "left") {
                    const commonLastIndex = Math.min(commonCount - 1, factoredNode.args.length - 1);
                    if (commonLastIndex >= 0) {
                        commonFactorRegions.push({
                            node: factoredNode,
                            firstIndex: 0,
                            lastIndex: commonLastIndex
                        });
                    }

                    const innerNode = factoredNode.args[Math.min(commonCount, factoredNode.args.length - 1)];
                    if (innerNode) {
                        if (innerNode.type === "sum") {
                            remainderNodes.push(...innerNode.args);
                        } else {
                            remainderNodes.push(innerNode);
                        }
                    }
                } else {
                    const sumIndex = Math.max(0, factoredNode.args.length - commonCount - 1);
                    const innerNode = factoredNode.args[sumIndex];
                    if (innerNode) {
                        if (innerNode.type === "sum") {
                            remainderNodes.push(...innerNode.args);
                        } else {
                            remainderNodes.push(innerNode);
                        }
                    }

                    const commonFirstIndex = sumIndex + 1;
                    const commonLastIndex = factoredNode.args.length - 1;
                    if (commonFirstIndex <= commonLastIndex) {
                        commonFactorRegions.push({
                            node: factoredNode,
                            firstIndex: commonFirstIndex,
                            lastIndex: commonLastIndex
                        });
                    }
                }
            } else {
                remainderNodes.push(factoredNode);
            }

            while (remainderNodes.length > termCount) {
                remainderNodes.pop();
            }

            return {
                type: "factoring",
                direction,
                commonFactorRegions,
                remainderNodes,
                colors
            };
        }

        function getApplicableTools() {
            const leftFactorData = getFactoringData("left");
            const rightFactorData = getFactoringData("right");
            const inverseRewriteApplicability = getInverseRewriteApplicability();

            return {
                commute: canCommuteRotate(),
                commuteFirstToLast: canCommuteRotate(),
                commuteLastToFirst: canCommuteRotate(),
                commuteTerms: !!selection.node && selection.node.type === "sum" && canCommuteRotate(),
                commuteFactors: !!selection.node && selection.node.type === "prod" && canCommuteRotate(),
                distributeLeftToRight: !!getDistributionData("left"),
                distributeRightToLeft: !!getDistributionData("right"),
                factorLeft: !!leftFactorData && leftFactorData.commonCount > 0,
                factorRight: !!rightFactorData && rightFactorData.commonCount > 0,
                replaceOneWithInverseProduct: canReplaceOneWithInverseProduct(),
                insertZeroProduct: canInsertZeroProduct(),
                insertZeroProductLeft: canInsertZeroProduct(),
                insertZeroProductRight: canInsertZeroProduct(),
                cancelProductWithInverse: canCancelProductWithInverse(),
                eliminateDoubleInverse: canEliminateDoubleInverse(),
                insertDoubleInverse: canInsertDoubleInverse(),
                distributeInverseOverProduct: canDistributeInverseOverProduct(),
                factorProductOfInverses: canFactorProductOfInverses(),
                ...inverseRewriteApplicability,
                insertIdentity: canInsertIdentity(),
                insertIdentityAddZeroTop: canInsertIdentity(),
                insertIdentityAddZeroBottom: canInsertIdentity(),
                insertIdentityMultiplyByOneLeft: canInsertIdentity(),
                insertIdentityMultiplyByOneRight: canInsertIdentity(),
                eliminateIdentities: canEliminateIdentities(),
                factorNumber: canFactorNumber(),
                writeNumberAsSum: canWriteNumberAsSum(),
                evaluate: canEvaluate(),
                numericalEquivalence: canNumericalEquivalence(),
                numericalRewrite: canNumericalRewrite(),
                arithmeticLevel0: canNumericalRewrite(),
                arithmeticLevel1: canNumericalRewrite(),
                arithmeticLevel2: canNumericalRewrite(),
                arithmeticLevel3: canNumericalRewrite(),
                numEvaluatePositiveSum: canStructuredNumericalTool("numEvaluatePositiveSum"),
                numEvaluatePositiveProduct: canStructuredNumericalTool("numEvaluatePositiveProduct"),
                numWritePositiveNumberAsProduct: canStructuredNumericalTool("numWritePositiveNumberAsProduct"),
                numWritePositiveNumberAsSum: canStructuredNumericalTool("numWritePositiveNumberAsSum"),
                numEvaluateSignedSum: canStructuredNumericalTool("numEvaluateSignedSum"),
                numEvaluateSignedProduct: canStructuredNumericalTool("numEvaluateSignedProduct"),
                numExpressNumberAsDifference: canStructuredNumericalTool("numExpressNumberAsDifference"),
                numSumPositive: canStructuredNumericalTool("numSumPositive"),
                numProductPositive: canStructuredNumericalTool("numProductPositive"),
                numProductWithNegatives: canStructuredNumericalTool("numProductWithNegatives"),
                numSumWithNegativeProducts: canStructuredNumericalTool("numSumWithNegativeProducts"),
                cancelOpposites: canCancelOpposites(),
                doubleNegative: canDoubleNegative(),
                zeroProduct: canZeroProduct(),
                reduceToZero: canZeroProduct() || !!getCancelOppositesData(),
                reduceToOne: canCancelProductWithInverse()
            };
        }

        function applyLeftDistribution(animated = false) {
            const data = getDistributionData("left");
            if (!data) {
                return false;
            }

            const colors = uiState.previewColors || getDistinctRandomColors(1 + data.sumNode.args.length);
            const leftFactors = selection.node.args
                .slice(selection.firstPart, selection.lastPart)
                .map(cloneNode);
            const sumNode = selection.node.args[selection.lastPart];
            const distributedTerms = sumNode.args.map(term => {
                const newFactors = leftFactors.map(cloneNode);
                newFactors.push(cloneNode(term));
                return makeProductFromFactors(newFactors);
            });
            const distributedNode = makeSumFromTerms(distributedTerms);

            const before = selection.node.args.slice(0, selection.firstPart);
            const after = selection.node.args.slice(selection.lastPart + 1);
            selection.node.args = [...before, distributedNode, ...after];

            if (animated) finishOperation();
            else beginPostview(getDistributionPostviewDataFromNode(distributedNode, "left", colors));
            return true;
        }

        function applyRightDistribution(animated = false) {
            const data = getDistributionData("right");
            if (!data) {
                return false;
            }

            const colors = uiState.previewColors || getDistinctRandomColors(1 + data.sumNode.args.length);
            const sumNode = selection.node.args[selection.firstPart];
            const rightFactors = selection.node.args
                .slice(selection.firstPart + 1, selection.lastPart + 1)
                .map(cloneNode);

            const distributedTerms = sumNode.args.map(term => {
                const newFactors = [cloneNode(term), ...rightFactors.map(cloneNode)];
                return makeProductFromFactors(newFactors);
            });
            const distributedNode = makeSumFromTerms(distributedTerms);

            const before = selection.node.args.slice(0, selection.firstPart);
            const after = selection.node.args.slice(selection.lastPart + 1);
            selection.node.args = [...before, distributedNode, ...after];

            if (animated) finishOperation();
            else beginPostview(getDistributionPostviewDataFromNode(distributedNode, "right", colors));
            return true;
        }

        function makeFactoredNode(data, direction) {
            const { selectedTerms, commonCount } = data;
            const firstFactors = getTermFactors(selectedTerms[0]);
            const commonFactors = (direction === "left"
                ? firstFactors.slice(0, commonCount)
                : firstFactors.slice(-commonCount)).map(cloneNode);
            const remainders = selectedTerms.map(term => {
                const factors = getTermFactors(term);
                const remaining = direction === "left" ? factors.slice(commonCount) : factors.slice(0, -commonCount);
                return makeProductFromFactors(remaining.map(cloneNode));
            });
            const innerSum = makeSumFromTerms(remainders);
            return makeProductFromFactors(direction === "left" ? [...commonFactors, innerSum] : [innerSum, ...commonFactors]);
        }

        function applyFactoring(direction, animated = false) {
            const data = getFactoringData(direction);
            if (!data || data.commonCount <= 0) return false;

            const termCount = data.selectedTerms.length;
            const colors = uiState.previewColors || getDistinctRandomColors(1 + termCount);
            const factoredNode = makeFactoredNode(data, direction);
            const before = selection.node.args.slice(0, selection.firstPart);
            const after = selection.node.args.slice(selection.lastPart + 1);
            selection.node.args = [...before, factoredNode, ...after];

            if (animated) finishOperation();
            else beginPostview(getFactoringPostviewDataFromNode(factoredNode, direction, data.commonCount, termCount, colors));
            return true;
        }

        function applyIdentityInsertion(identityKind, positionKind) {
            if (!selection.node) {
                return false;
            }

            if (identityKind === "addZero") {
                const first = positionKind === "top" ? new ExprNode("value", [], "0") : cloneSelectedRangeNode();
                const second = positionKind === "top" ? cloneSelectedRangeNode() : new ExprNode("value", [], "0");
                return replaceSelectedRangeWithAnimation(makeSumFromTerms([first, second]));
            }

            if (identityKind === "multiplyByOne") {
                const first = positionKind === "left" ? new ExprNode("value", [], "1") : cloneSelectedRangeNode();
                const second = positionKind === "left" ? cloneSelectedRangeNode() : new ExprNode("value", [], "1");
                return replaceSelectedRangeWithAnimation(makeProductFromFactors([first, second]));
            }

            if (identityKind === "doubleNegative") {
                const negatives = [new ExprNode("value", [], "-1"), new ExprNode("value", [], "-1")];
                const selected = cloneSelectedRangeNode();
                const factors = positionKind === "left" ? [...negatives, selected] : [selected, ...negatives];
                return replaceSelectedRangeWithAnimation(makeProductFromFactors(factors));
            }

            if (identityKind === "doubleInverse") {
                const selected = cloneSelectedRangeNode();
                return replaceSelectedRangeWithAnimation(makeInverseNode(makeInverseNode(selected)));
            }

            return false;
        }

        function getDoubleInverseData() {
            const selectedNode = cloneSelectedRangeNode();
            if (!isInvNode(selectedNode)) {
                return null;
            }
            const innerInverse = selectedNode.args[0];
            if (!isInvNode(innerInverse)) {
                return null;
            }
            return {
                outerInverse: selectedNode,
                innerExpression: innerInverse.args[0]
            };
        }

        function canEliminateDoubleInverse() {
            return !!getDoubleInverseData();
        }

        function canInsertDoubleInverse() {
            const selectedNode = cloneSelectedRangeNode();
            return !!selectedNode;
        }

        function applyInsertDoubleInverse() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return false;
            }
            return replaceSelectedRangeWithAnimation(makeInverseNode(makeInverseNode(selectedNode)));
        }

        function applyEliminateDoubleInverse() {
            const data = getDoubleInverseData();
            if (!data) {
                return false;
            }
            return replaceSelectedRangeWithAnimation(cloneNode(data.innerExpression));
        }

        function applyDistributeInverseOverProduct() {
            const selectedNode = cloneSelectedRangeNode();
            if (!isInvNode(selectedNode)) {
                return false;
            }

            const productNode = selectedNode.args[0];
            if (!productNode || productNode.type !== "prod" || productNode.args.length < 2) {
                return false;
            }

            const replacement = makeProductFromFactors(
                productNode.args.map(factor => makeInverseNode(factor))
            );
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyFactorProductOfInverses() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode || selectedNode.type !== "prod" || selectedNode.args.length < 2) {
                return false;
            }

            const inverseNodes = selectedNode.args.filter(child => isInvNode(child));
            if (inverseNodes.length !== selectedNode.args.length) {
                return false;
            }

            const innerProduct = makeProductFromFactors(
                selectedNode.args.map(child => cloneNode(child.args[0]))
            );
            const replacement = makeInverseNode(innerProduct);
            return replaceSelectedRangeWithAnimation(replacement);
        }


        function isStructuredNumericalTool(toolName) {
            return [
                "numEvaluatePositiveSum",
                "numEvaluatePositiveProduct",
                "numWritePositiveNumberAsProduct",
                "numWritePositiveNumberAsSum",
                "numEvaluateSignedSum",
                "numEvaluateSignedProduct",
                "numExpressNumberAsDifference",
                "numSumPositive",
                "numProductPositive",
                "numProductWithNegatives",
                "numSumWithNegativeProducts"
            ].includes(toolName);
        }

        function isExpressionBuilderTool(toolName) {
            return [
                "studentInitial",
                "replaceOneWithInverseProduct",
                "insertZeroProduct",
                "cancelOpposites",
                "numericalEquivalence",
                "numericalRewrite",
                "arithmeticLevel0",
                "arithmeticLevel1",
                "arithmeticLevel2",
                "arithmeticLevel3",
                "factorNumber",
                "writeNumberAsSum",
                "evaluate",
                "numEvaluatePositiveSum",
                "numEvaluatePositiveProduct",
                "numWritePositiveNumberAsProduct",
                "numWritePositiveNumberAsSum",
                "numEvaluateSignedSum",
                "numEvaluateSignedProduct",
                "numExpressNumberAsDifference",
                "numSumPositive",
                "numProductPositive",
                "numProductWithNegatives",
                "numSumWithNegativeProducts"
            ].includes(toolName);
        }

        function isNumericalBuilderTool(toolName) {
            return [
                "numericalEquivalence",
                "numericalRewrite",
                "arithmeticLevel0",
                "arithmeticLevel1",
                "arithmeticLevel2",
                "arithmeticLevel3",
                "factorNumber",
                "writeNumberAsSum",
                "evaluate",
                "numEvaluatePositiveSum",
                "numEvaluatePositiveProduct",
                "numWritePositiveNumberAsProduct",
                "numWritePositiveNumberAsSum",
                "numEvaluateSignedSum",
                "numEvaluateSignedProduct",
                "numExpressNumberAsDifference",
                "numSumPositive",
                "numProductPositive",
                "numProductWithNegatives",
                "numSumWithNegativeProducts"
            ].includes(toolName);
        }

        function builderAllowsVariables(toolName) {
            return toolName === "numericalRewrite" || !isNumericalBuilderTool(toolName);
        }

        function builderAllowsNegativeOne(toolName) {
            if (hidesNegativeOneAndInverses()) return false;
            if (isNumericalRewriteTool(toolName)) {
                return true;
            }
            return !isNumericalBuilderTool(toolName) ||
                toolName === "numEvaluateSignedProduct" ||
                toolName === "numEvaluateSignedSum" ||
                toolName === "numExpressNumberAsDifference" ||
                toolName === "numProductWithNegatives" ||
                toolName === "numSumWithNegativeProducts";
        }

        function getBuilderOperationTypes(toolName) {
            if (toolName === "evaluate") {
                return [];
            }
            if (isNumericalRewriteTool(toolName)) {
                // Both manual rewrites and older arithmetic tools use the same operations.
                return hidesNegativeOneAndInverses() ? ["sum", "prod"] : ["sum", "prod", "inv"];
            }
            if (toolName === "factorNumber" || toolName === "numWritePositiveNumberAsProduct" || toolName === "numProductPositive" || toolName === "numProductWithNegatives") {
                return ["prod"];
            }
            if (toolName === "writeNumberAsSum" || toolName === "numWritePositiveNumberAsSum" || toolName === "numSumPositive") {
                return ["sum"];
            }
            if (toolName === "numExpressNumberAsDifference" || toolName === "numSumWithNegativeProducts") {
                return ["sum", "prod"];
            }
            if (["replaceOneWithInverseProduct", "studentInitial"].includes(toolName)) {
                return hidesNegativeOneAndInverses() ? ["sum", "prod"] : ["sum", "prod", "inv"];
            }
            return ["sum", "prod"];
        }

        function makePlaceholderNode() {
            const node = valueNode("?");
            node.isBuilderPlaceholder = true;
            return node;
        }

        function isBuilderPlaceholder(node) {
            return !!node && node.type === "value" && node.value === "?" && !!node.isBuilderPlaceholder;
        }

        function cloneBuilderRootForDisplay(node, activePath = null, currentPath = []) {
            const cloned = new ExprNode(node.type, [], node.value);
            cloned.isBuilderPlaceholder = !!node.isBuilderPlaceholder;
            cloned.isBuilderOuter = !!node.isBuilderOuter;
            cloned.isBuilderActive = !!activePath && pathsEqual(activePath, currentPath);
            cloned.args = node.args.map((child, index) => cloneBuilderRootForDisplay(child, activePath, currentPath.concat(index)));
            return cloned;
        }

        function pathsEqual(a, b) {
            return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => value === b[index]);
        }

        function getNodeAtPath(root, path) {
            let node = root;
            for (const index of path) {
                if (!node || !node.args || !node.args[index]) {
                    return null;
                }
                node = node.args[index];
            }
            return node;
        }

        function setNodeAtPath(root, path, replacement) {
            if (!path.length) {
                return replacement;
            }
            const parent = getNodeAtPath(root, path.slice(0, -1));
            if (!parent) {
                return root;
            }
            parent.args[path[path.length - 1]] = replacement;
            return root;
        }

        function findPlaceholderPaths(root, path = [], out = []) {
            if (isBuilderPlaceholder(root)) {
                out.push(path.slice());
            }
            if (root && root.args) {
                root.args.forEach((child, index) => findPlaceholderPaths(child, path.concat(index), out));
            }
            return out;
        }

        function findNextPlaceholderPath(root, currentPath) {
            const paths = findPlaceholderPaths(root);
            if (!paths.length) {
                return null;
            }
            const currentKey = currentPath.join(".");
            const index = paths.findIndex(path => path.join(".") === currentKey);
            if (index >= 0 && index + 1 < paths.length) {
                return paths[index + 1];
            }
            if (index < 0) {
                return paths[0];
            }
            return null;
        }

        function makeBuilderInsertionRoot(builder, expressionDisplay = cloneBuilderRootForDisplay(builder.root, builder.currentPath)) {
            if (builder.tool === "replaceOneWithInverseProduct") {
                const root = new ExprNode("prod", [
                    expressionDisplay,
                    new ExprNode("inv", [cloneBuilderNodeForHistory(expressionDisplay)], null)
                ], null);
                root.isBuilderOuter = true;
                return root;
            }
            if (builder.tool === "insertZeroProduct") {
                const root = builder.zeroProductOrientation === "right"
                    ? new ExprNode("prod", [expressionDisplay, valueNode("0")], null)
                    : new ExprNode("prod", [valueNode("0"), expressionDisplay], null);
                root.isBuilderOuter = true;
                return root;
            }
            if (builder.tool === "cancelOpposites") {
                const negCopy = new ExprNode("prod", [valueNode("-1"), cloneBuilderNodeForHistory(expressionDisplay)], null);
                const root = new ExprNode("sum", [expressionDisplay, negCopy], null);
                root.isBuilderOuter = true;
                return root;
            }
            if (expressionDisplay !== builder.root && (builder.tool === "numericalEquivalence" ||
                isNumericalRewriteTool(builder.tool) ||
                builder.tool === "factorNumber" ||
                builder.tool === "writeNumberAsSum" ||
                builder.tool === "evaluate" ||
                isStructuredNumericalTool(builder.tool))) {
                expressionDisplay.isBuilderOuter = true;
            }
            return expressionDisplay;
        }

        function renderBuilderProposalSvg(node) {
            const outlines = [];
            const collectOutlines = (current, path = []) => {
                if (!current) {
                    return;
                }
                if (current.isBuilderPlaceholder) {
                    outlines.push({
                        path,
                        color: current.isBuilderActive ? "#111" : "#92979d",
                        padding: 4,
                        lineWidth: current.isBuilderActive ? 1.8 : 1.5,
                        dash: []
                    });
                } else if (current.isBuilderActive) {
                    outlines.push({
                        path,
                        color: "#111",
                        padding: 4,
                        lineWidth: 1.8,
                        dash: []
                    });
                }
                current.args.forEach((child, index) => collectOutlines(child, path.concat(index)));
            };
            collectOutlines(node);
            return renderExpressionSvgMarkup(node, {
                className: "builder-proposed-oops-svg",
                role: "img",
                ariaHidden: true,
                focusable: false,
                outlines,
                settings: {
                    padding: 10,
                    flare: 6,
                    marginX: 12,
                    marginY: 12,
                    textFont: "18px Verdana, Arial, Helvetica, sans-serif",
                    expressionStrokeFill: "rgb(95,95,95)"
                }
            });
        }

        function hideBuilderRewritePreview() {
            if (!builderRewritePreview) {
                return;
            }
            builderRewritePreview.classList.add("hidden");
            builderRewritePreview.replaceChildren();
        }

        function clampPreviewPosition(value, minimum, maximum) {
            return Math.max(minimum, Math.min(value, Math.max(minimum, maximum)));
        }

        function renderBuilderRewritePreview() {
            const builder = uiState.expressionBuilder;
            if (!builderRewritePreview || !builder || uiState.stage !== "builder") {
                hideBuilderRewritePreview();
                return;
            }

            const proposal = makeBuilderInsertionRoot(builder);
            const originalDisplay = cloneBuilderRootForDisplay(builder.originalSelectedNode);
            const originalMarkup = renderBuilderProposalSvg(originalDisplay);
            builderRewritePreview.innerHTML = `
                <div class="builder-rewrite-content">
                    <div class="builder-rewrite-original" aria-label="Selected expression">${originalMarkup}</div>
                    <span class="builder-rewrite-arrow" aria-hidden="true">↘</span>
                    <div class="builder-rewrite-proposal" aria-label="Proposed expression">${renderBuilderProposalSvg(proposal)}</div>
                </div>
            `;
            builderRewritePreview.classList.remove("hidden");
            fitBuilderRewritePreview();
        }

        function getBuilderPreviewSvgSize(container) {
            const svg = container && container.querySelector("svg");
            return {
                svg,
                width: svg ? Number.parseFloat(svg.getAttribute("width")) || 1 : 1,
                height: svg ? Number.parseFloat(svg.getAttribute("height")) || 1 : 1
            };
        }

        function fitBuilderRewritePreview() {
            const content = builderRewritePreview.querySelector(".builder-rewrite-content");
            const proposalContainer = builderRewritePreview.querySelector(".builder-rewrite-proposal");
            if (builderRewritePreview.classList.contains("single-expression")) {
                if (!content || !proposalContainer) {
                    return;
                }
                const proposalSize = getBuilderPreviewSvgSize(proposalContainer);
                const previewStyle = window.getComputedStyle(builderRewritePreview);
                const availableWidth = Math.max(1, builderRewritePreview.clientWidth - (Number.parseFloat(previewStyle.paddingLeft) || 0) - (Number.parseFloat(previewStyle.paddingRight) || 0));
                const keypadExclusion = builderKeypadPanel && !builderKeypadPanel.classList.contains("hidden")
                    ? builderKeypadPanel.offsetHeight + 16
                    : 0;
                const availableHeight = Math.max(1, builderRewritePreview.clientHeight - (Number.parseFloat(previewStyle.paddingTop) || 0) - (Number.parseFloat(previewStyle.paddingBottom) || 0) - keypadExclusion);
                const scale = Math.max(0.01, Math.min(1, availableWidth / proposalSize.width, availableHeight / proposalSize.height) * 0.98);
                content.style.gap = "0px";
                if (proposalSize.svg) {
                    proposalSize.svg.style.width = `${proposalSize.width * scale}px`;
                    proposalSize.svg.style.height = `${proposalSize.height * scale}px`;
                }
                return;
            }
            const originalContainer = builderRewritePreview.querySelector(".builder-rewrite-original");
            const arrowElement = builderRewritePreview.querySelector(".builder-rewrite-arrow");
            if (!content || !originalContainer || !proposalContainer || !arrowElement) {
                return;
            }

            const original = getBuilderPreviewSvgSize(originalContainer);
            const proposalSize = getBuilderPreviewSvgSize(proposalContainer);
            const previewStyle = window.getComputedStyle(builderRewritePreview);
            const availableWidth = Math.max(1, builderRewritePreview.clientWidth - (Number.parseFloat(previewStyle.paddingLeft) || 0) - (Number.parseFloat(previewStyle.paddingRight) || 0));
            const keypadExclusion = builderKeypadPanel && !builderKeypadPanel.classList.contains("hidden")
                ? builderKeypadPanel.offsetHeight + 16
                : 0;
            const availableHeight = Math.max(1, builderRewritePreview.clientHeight - (Number.parseFloat(previewStyle.paddingTop) || 0) - (Number.parseFloat(previewStyle.paddingBottom) || 0) - keypadExclusion);
            const baseGap = Math.max(8, Number.parseFloat(window.getComputedStyle(content).gap) || 20);
            const arrowSize = 30;
            const diagonal = {
                width: original.width + proposalSize.width + arrowSize + baseGap * 2,
                height: original.height + proposalSize.height + arrowSize + baseGap * 2
            };
            const scale = Math.min(1, availableWidth / diagonal.width, availableHeight / diagonal.height) * 0.98;
            const safeScale = Math.max(0.01, scale);

            builderRewritePreview.classList.remove("vertical");
            arrowElement.textContent = "↘";
            content.style.gap = `${baseGap * safeScale}px`;
            arrowElement.style.fontSize = `${arrowSize * safeScale}px`;
            [original, proposalSize].forEach(item => {
                if (!item.svg) {
                    return;
                }
                item.svg.style.width = `${item.width * safeScale}px`;
                item.svg.style.height = `${item.height * safeScale}px`;
            });
        }

        function drawExpressionBuilderContext() {
            if (!uiState.expressionBuilder || uiState.stage !== "builder") {
                return;
            }
            const box = getSelectionBox();
            if (!box) {
                return;
            }

            const width = getSvgWidth(workspaceSvg);
            const height = getSvgHeight(workspaceSvg);
            const left = Math.max(0, box.left);
            const right = Math.min(width, box.right);
            const top = Math.max(0, box.top);
            const bottom = Math.min(height, box.bottom);

            ctx.save();
            ctx.fillStyle = "rgba(255, 255, 255, 0.76)";
            ctx.fillRect(0, 0, width, top);
            ctx.fillRect(0, bottom, width, Math.max(0, height - bottom));
            ctx.fillRect(0, top, left, Math.max(0, bottom - top));
            ctx.fillRect(right, top, Math.max(0, width - right), Math.max(0, bottom - top));
            ctx.strokeStyle = "rgba(112, 64, 160, 0.8)";
            ctx.lineWidth = 2;
            ctx.strokeRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
            ctx.restore();
        }

        function refreshExpressionBuilderPreview() {
            const builder = uiState.expressionBuilder;
            if (!builder) {
                return;
            }
            if (isIntegratedExpressionBuilder(builder)) {
                if (isDirectNotationExpressionBuilder(builder)) {
                    expressionRoot = builder.root;
                }
                visitIntegratedBuilderSequences(builder.root, [], (sequence, path) => {
                    sequence.isBuilderCurrentSequence = pathsEqual(path, builder.currentPath || []);
                });
            }
            // Keep the original expression unchanged until Submit passes validation.
            // Its selected part and the proposed replacement are previewed together
            // in the expression workspace while the multipurpose panel holds the keypad.
            layoutExpression(expressionRoot);
            if (uiState.stage === "builder" && uiState.expressionBuilder) {
                renderToolArea();
            } else {
                renderLevelInfo(currentLevelIndex);
            }
            refreshStatus();
            drawExpression();
        }

        function shouldUseLegacyBuilderFlow() {
            if (buildingStartingExpression || !isDemoModeActive()) {
                return false;
            }
            const steps = getCurrentDemoSteps();
            const builderSteps = [];
            for (let index = demoStepIndex; index < steps.length; index++) {
                const step = steps[index];
                if (!step || step.type !== "builder") {
                    break;
                }
                builderSteps.push(step);
            }
            if (builderSteps.some(step => step.flowVersion >= 3 || ["pendingOperation", "enterInverse", "exitInverse", "moveUpOperation", "groupOperator", "undo"].includes(step.action))) {
                return false;
            }
            return builderSteps.some(step => ["operation", "next", "submit"].includes(step.action));
        }

        function makeBuilderSequence(items = [], operators = []) {
            const root = new ExprNode("sum", items, null);
            root.isBuilderSequence = true;
            root.builderOperators = operators.slice();
            return root;
        }

        function getIntegratedBuilderSequence(builder = uiState.expressionBuilder) {
            if (!isIntegratedExpressionBuilder(builder)) return null;
            const sequence = getNodeAtPath(builder.root, builder.currentPath || []);
            return sequence && sequence.isBuilderSequence ? sequence : null;
        }

        function builderSequenceExpectsValue(sequence) {
            return !sequence || sequence.args.length === 0 || sequence.builderOperators.length >= sequence.args.length;
        }

        function getDirectBuilderCurrentNode(builder = uiState.expressionBuilder) {
            if (!isDirectNotationExpressionBuilder(builder)) return null;
            return getNodeAtPath(builder.root, builder.currentPath || []);
        }

        function directBuilderExpectsValue(builder = uiState.expressionBuilder) {
            return isBuilderPlaceholder(getDirectBuilderCurrentNode(builder));
        }

        function setDirectBuilderCurrentValue(builder, value) {
            clearIntegratedBuilderActiveState(builder.root);
            const active = valueNode(String(value));
            active.isBuilderActive = true;
            builder.root = setNodeAtPath(builder.root, builder.currentPath, active);
            return active;
        }

        function placeDirectBuilderOperationAtLowestLevel(builder, type) {
            if (!isDirectNotationExpressionBuilder(builder) || !["sum", "prod"].includes(type)) {
                return null;
            }
            const currentPath = builder.currentPath.slice();
            const current = getNodeAtPath(builder.root, currentPath);
            if (!current || isBuilderPlaceholder(current)) return null;

            clearIntegratedBuilderActiveState(builder.root);
            const emptyRight = makePlaceholderNode();
            if (currentPath.length > 0) {
                const parentPath = currentPath.slice(0, -1);
                const currentIndex = currentPath[currentPath.length - 1];
                const parent = getNodeAtPath(builder.root, parentPath);
                if (parent && parent.type === type && currentIndex === parent.args.length - 1) {
                    const operationIndex = parent.args.length - 1;
                    parent.args.push(emptyRight);
                    builder.currentPath = parentPath.concat(parent.args.length - 1);
                    rememberIntegratedBuilderOperation(builder, parentPath, operationIndex);
                    return emptyRight;
                }
            }

            const operation = new ExprNode(type, [current, emptyRight], null);
            builder.root = setNodeAtPath(builder.root, currentPath, operation);
            builder.currentPath = currentPath.concat(1);
            rememberIntegratedBuilderOperation(builder, currentPath, 0);
            return emptyRight;
        }

        function appendDirectBuilderDigit(digit) {
            const builder = uiState.expressionBuilder;
            const current = getDirectBuilderCurrentNode(builder);
            if (!current) return false;
            if (isBuilderPlaceholder(current)) {
                pushExpressionBuilderUndoState();
                setDirectBuilderCurrentValue(builder, digit);
            } else if (current.type === "value" && /^\d+$/.test(String(current.value))) {
                pushExpressionBuilderUndoState();
                current.value += String(digit);
                current.isBuilderActive = true;
            } else {
                return false;
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function enterDirectBuilderValue(value) {
            const builder = uiState.expressionBuilder;
            if (!directBuilderExpectsValue(builder)) return false;
            pushExpressionBuilderUndoState();
            setDirectBuilderCurrentValue(builder, value);
            refreshExpressionBuilderPreview();
            return true;
        }

        function canCycleDirectBuilderOperationWithButton(builder, type) {
            const latest = getDirectBuilderLastOperation(builder);
            return directBuilderExpectsValue(builder) && !!latest && latest.type === type &&
                canMoveDirectBuilderOperationUp(builder);
        }

        function insertDirectBuilderOperation(type) {
            const builder = uiState.expressionBuilder;
            if (directBuilderExpectsValue(builder)) {
                if (canCycleDirectBuilderOperationWithButton(builder, type)) {
                    return moveDirectBuilderOperationUp();
                }
                return false;
            }
            pushExpressionBuilderUndoState();
            if (!placeDirectBuilderOperationAtLowestLevel(builder, type)) return false;
            refreshExpressionBuilderPreview();
            return true;
        }

        function enterDirectBuilderInverse() {
            const builder = uiState.expressionBuilder;
            const current = getDirectBuilderCurrentNode(builder);
            if (!current || !isBuilderPlaceholder(current)) return false;
            pushExpressionBuilderUndoState();
            const inner = makePlaceholderNode();
            const inverse = new ExprNode("inv", [inner], null);
            inverse.isBuilderInverseOpen = true;
            builder.root = setNodeAtPath(builder.root, builder.currentPath, inverse);
            builder.currentPath = builder.currentPath.concat(0);
            refreshExpressionBuilderPreview();
            return true;
        }

        function getDirectBuilderLastOperation(builder = uiState.expressionBuilder) {
            if (!isDirectNotationExpressionBuilder(builder) || !builder.lastOperation) return null;
            const operation = getNodeAtPath(builder.root, builder.lastOperation.path || []);
            const index = Number(builder.lastOperation.index);
            if (!operation || !["sum", "prod"].includes(operation.type) ||
                !Number.isInteger(index) || index < 0 || index >= operation.args.length - 1) {
                return null;
            }
            return {
                operation,
                path: builder.lastOperation.path.slice(),
                index,
                type: operation.type
            };
        }

        function directBuilderOperationPrefix(operation, operationIndex) {
            const args = operation.args.slice(0, operationIndex + 1);
            return args.length === 1 ? args[0] : new ExprNode(operation.type, args, null);
        }

        function pathStartsWith(path, prefix) {
            return path.length >= prefix.length && prefix.every((value, index) => path[index] === value);
        }

        function makeDirectBuilderOperation(type, left, right) {
            const args = left && left.type === type ? left.args.slice() : [left];
            args.push(right);
            return new ExprNode(type, args, null);
        }

        function installLiftedDirectBuilderOperation(builder, path, lifted) {
            const operationIndex = lifted.args.length - 2;
            if (path.length > 0) {
                const parentPath = path.slice(0, -1);
                const childIndex = path[path.length - 1];
                const parent = getNodeAtPath(builder.root, parentPath);
                if (parent && parent.type === lifted.type) {
                    parent.args.splice(childIndex, 1, ...lifted.args);
                    const flattenedOperationIndex = childIndex + operationIndex;
                    rememberIntegratedBuilderOperation(
                        builder,
                        parentPath,
                        flattenedOperationIndex,
                        true
                    );
                    return parentPath.concat(flattenedOperationIndex + 1);
                }
            }
            builder.root = setNodeAtPath(builder.root, path, lifted);
            rememberIntegratedBuilderOperation(builder, path, operationIndex, true);
            return path.concat(operationIndex + 1);
        }

        function combineDirectBuilderContext(type, left, right) {
            const args = [];
            if (left && left.type === type) {
                args.push(...left.args);
            } else {
                args.push(left);
            }
            if (right && right.type === type) {
                args.push(...right.args);
            } else {
                args.push(right);
            }
            return new ExprNode(type, args, null);
        }

        function cycleDirectBuilderOperationToLowestLevel(builder, latest) {
            const cycle = cloneBuilderMoveCycle(builder.moveCycle);
            if (!cycle) return false;

            const rightPath = latest.path.concat(latest.index + 1);
            const currentRemainder = pathStartsWith(builder.currentPath, rightPath)
                ? builder.currentPath.slice(rightPath.length)
                : [];
            const right = latest.operation.args[latest.index + 1];
            const restoredRoot = cycle.root;
            const restoredOperation = getNodeAtPath(restoredRoot, cycle.operation.path);
            if (!restoredOperation || !["sum", "prod"].includes(restoredOperation.type) ||
                cycle.operation.index < 0 || cycle.operation.index >= restoredOperation.args.length - 1) {
                return false;
            }

            pushExpressionBuilderUndoState();
            restoredOperation.args[cycle.operation.index + 1] = right;
            builder.root = restoredRoot;
            builder.currentPath = cycle.operation.path
                .concat(cycle.operation.index + 1)
                .concat(currentRemainder);
            builder.moveCycle = null;
            rememberIntegratedBuilderOperation(
                builder,
                cycle.operation.path,
                cycle.operation.index,
                true
            );
            expressionRoot = builder.root;
            refreshExpressionBuilderPreview();
            return true;
        }

        function canMoveDirectBuilderOperationUp(builder = uiState.expressionBuilder) {
            const latest = getDirectBuilderLastOperation(builder);
            return !!latest && latest.index === latest.operation.args.length - 2 &&
                (latest.path.length > 0 || !!builder.moveCycle);
        }

        function moveDirectBuilderOperationUp() {
            const builder = uiState.expressionBuilder;
            const latest = getDirectBuilderLastOperation(builder);
            if (!latest || !canMoveDirectBuilderOperationUp(builder)) return false;

            if (latest.path.length === 0) {
                return cycleDirectBuilderOperationToLowestLevel(builder, latest);
            }

            const rightPath = latest.path.concat(latest.index + 1);
            const currentRemainder = pathStartsWith(builder.currentPath, rightPath)
                ? builder.currentPath.slice(rightPath.length)
                : [];
            const right = latest.operation.args[latest.index + 1];
            const left = directBuilderOperationPrefix(latest.operation, latest.index);
            const containingPath = latest.path.slice(0, -1);
            const operationIndex = latest.path[latest.path.length - 1];
            const containingNode = getNodeAtPath(builder.root, containingPath);
            if (!containingNode || !Array.isArray(containingNode.args)) return false;

            pushExpressionBuilderUndoState();
            if (!builder.moveCycle) {
                builder.moveCycle = {
                    root: cloneBuilderNodeForHistory(builder.root),
                    operation: {
                        path: latest.path.slice(),
                        index: latest.index
                    }
                };
            }

            let newRightPath;
            if (["sum", "prod"].includes(containingNode.type) && operationIndex > 0) {
                const contextLeft = combineDirectBuilderContext(
                    containingNode.type,
                    containingNode.args[operationIndex - 1],
                    left
                );
                const lifted = makeDirectBuilderOperation(latest.type, contextLeft, right);
                if (containingNode.type === latest.type) {
                    containingNode.args.splice(operationIndex - 1, 2, ...lifted.args);
                    const flattenedOperationIndex = operationIndex + lifted.args.length - 3;
                    newRightPath = containingPath.concat(flattenedOperationIndex + 1);
                    rememberIntegratedBuilderOperation(
                        builder,
                        containingPath,
                        flattenedOperationIndex,
                        true
                    );
                } else {
                    containingNode.args.splice(operationIndex - 1, 2, lifted);
                    if (containingNode.args.length === 1) {
                        newRightPath = installLiftedDirectBuilderOperation(
                            builder,
                            containingPath,
                            lifted
                        );
                    } else {
                        const liftedPath = containingPath.concat(operationIndex - 1);
                        newRightPath = liftedPath.concat(lifted.args.length - 1);
                        rememberIntegratedBuilderOperation(
                            builder,
                            liftedPath,
                            lifted.args.length - 2,
                            true
                        );
                    }
                }
            } else {
                containingNode.args[operationIndex] = left;
                const lifted = makeDirectBuilderOperation(latest.type, containingNode, right);
                newRightPath = installLiftedDirectBuilderOperation(
                    builder,
                    containingPath,
                    lifted
                );
            }

            builder.currentPath = newRightPath.concat(currentRemainder);
            expressionRoot = builder.root;
            refreshExpressionBuilderPreview();
            return true;
        }

        function getUniformBuilderOperationType(sequence) {
            if (!sequence || !sequence.isBuilderSequence || !sequence.builderOperators.length) {
                return null;
            }
            const type = sequence.builderOperators[0];
            return sequence.builderOperators.every(operator => operator === type) ? type : null;
        }

        function rememberIntegratedBuilderOperation(builder, path, index, preserveMoveCycle = false) {
            builder.lastOperation = {
                path: path.slice(),
                index
            };
            if (!preserveMoveCycle) {
                builder.moveCycle = null;
            }
        }

        function placeIntegratedBuilderOperationAtLowestLevel(builder, type) {
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence || builderSequenceExpectsValue(sequence) || !["sum", "prod"].includes(type)) {
                return null;
            }

            const uniformType = getUniformBuilderOperationType(sequence);
            if (!sequence.builderOperators.length || uniformType === type) {
                const operationIndex = sequence.builderOperators.length;
                sequence.builderOperators.push(type);
                rememberIntegratedBuilderOperation(builder, builder.currentPath, operationIndex);
                return sequence;
            }

            // A different operation begins against the most recently entered
            // value, which is the lowest available level. The user can then
            // lift that operation through its surrounding levels as needed.
            const latestValueIndex = sequence.args.length - 1;
            const nestedSequence = makeBuilderSequence([sequence.args[latestValueIndex]], [type]);
            sequence.args[latestValueIndex] = nestedSequence;
            builder.currentPath = builder.currentPath.concat(latestValueIndex);
            rememberIntegratedBuilderOperation(builder, builder.currentPath, 0);
            return nestedSequence;
        }

        function clearIntegratedBuilderActiveState(node) {
            if (!node) return;
            node.isBuilderActive = false;
            (node.args || []).forEach(clearIntegratedBuilderActiveState);
        }

        function finalizeIntegratedBuilderValue(sequence) {
            const last = sequence && sequence.args[sequence.args.length - 1];
            clearIntegratedBuilderActiveState(last);
        }

        function appendIntegratedBuilderDigit(digit) {
            const builder = uiState.expressionBuilder;
            if (isDirectNotationExpressionBuilder(builder)) {
                return appendDirectBuilderDigit(digit);
            }
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence) return false;
            const last = sequence.args[sequence.args.length - 1];
            const extendingNumber = last && last.isBuilderActive && /^\d+$/.test(last.value);
            if (!builderSequenceExpectsValue(sequence) && !extendingNumber) return false;
            pushExpressionBuilderUndoState();
            if (extendingNumber) {
                last.value += String(digit);
            } else {
                const active = valueNode(String(digit));
                active.isBuilderActive = true;
                sequence.args.push(active);
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function enterIntegratedBuilderValue(value) {
            const builder = uiState.expressionBuilder;
            if (isDirectNotationExpressionBuilder(builder)) {
                return enterDirectBuilderValue(value);
            }
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence || !builderSequenceExpectsValue(sequence)) return false;
            pushExpressionBuilderUndoState();
            finalizeIntegratedBuilderValue(sequence);
            const active = valueNode(String(value));
            active.isBuilderActive = true;
            sequence.args.push(active);
            refreshExpressionBuilderPreview();
            return true;
        }

        function insertIntegratedBuilderOperation(type) {
            const builder = uiState.expressionBuilder;
            if (isDirectNotationExpressionBuilder(builder)) {
                return insertDirectBuilderOperation(type);
            }
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence || !["sum", "prod"].includes(type)) return false;
            if (builderSequenceExpectsValue(sequence)) return false;
            pushExpressionBuilderUndoState();
            finalizeIntegratedBuilderValue(sequence);
            if (!placeIntegratedBuilderOperationAtLowestLevel(builder, type)) return false;
            refreshExpressionBuilderPreview();
            return true;
        }

        function enterIntegratedBuilderInverse() {
            const builder = uiState.expressionBuilder;
            if (isDirectNotationExpressionBuilder(builder)) {
                return enterDirectBuilderInverse();
            }
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence || !builderSequenceExpectsValue(sequence)) return false;
            pushExpressionBuilderUndoState();
            const inner = makeBuilderSequence();
            const inverse = new ExprNode("inv", [inner], null);
            inverse.isBuilderInverseOpen = true;
            const inverseIndex = sequence.args.length;
            sequence.args.push(inverse);
            builder.currentPath = builder.currentPath.concat(inverseIndex, 0);
            refreshExpressionBuilderPreview();
            return true;
        }

        function getIntegratedBuilderLastOperation(builder = uiState.expressionBuilder) {
            if (!isIntegratedExpressionBuilder(builder) || !builder.lastOperation) return null;
            const sequence = getNodeAtPath(builder.root, builder.lastOperation.path || []);
            const index = Number(builder.lastOperation.index);
            if (!sequence || !sequence.isBuilderSequence || !Number.isInteger(index) ||
                index < 0 || index >= sequence.builderOperators.length) {
                return null;
            }
            return {
                sequence,
                path: builder.lastOperation.path.slice(),
                index,
                type: sequence.builderOperators[index]
            };
        }

        function builderSequencePrefix(sequence, operationIndex) {
            const args = sequence.args.slice(0, operationIndex + 1);
            if (args.length === 1) return args[0];
            return makeBuilderSequence(args, sequence.builderOperators.slice(0, operationIndex));
        }

        function canMoveIntegratedBuilderOperationUp(builder = uiState.expressionBuilder) {
            if (isDirectNotationExpressionBuilder(builder)) {
                return canMoveDirectBuilderOperationUp(builder);
            }
            const latest = getIntegratedBuilderLastOperation(builder);
            return !!latest && latest.path.length > 0 &&
                latest.index === latest.sequence.builderOperators.length - 1 &&
                latest.sequence.args.length <= latest.index + 2;
        }

        function moveIntegratedBuilderOperationUp() {
            const builder = uiState.expressionBuilder;
            if (isDirectNotationExpressionBuilder(builder)) {
                return moveDirectBuilderOperationUp();
            }
            const latest = getIntegratedBuilderLastOperation(builder);
            if (!latest || !canMoveIntegratedBuilderOperationUp(builder)) return false;

            pushExpressionBuilderUndoState();
            const right = latest.sequence.args[latest.index + 1] || null;
            const left = builderSequencePrefix(latest.sequence, latest.index);
            const containingPath = latest.path.slice(0, -1);
            const sequenceIndex = latest.path[latest.path.length - 1];
            const containingNode = getNodeAtPath(builder.root, containingPath);
            if (!containingNode || !Array.isArray(containingNode.args)) return false;

            // First remove the operation from its lowest level. Its left side
            // remains in place inside the surrounding expression or inverse.
            containingNode.args[sequenceIndex] = left;
            clearIntegratedBuilderActiveState(containingNode);

            const containingType = getUniformBuilderOperationType(containingNode);
            if (containingNode.isBuilderSequence &&
                (!containingNode.builderOperators.length || containingType === latest.type)) {
                const operationIndex = containingNode.builderOperators.length;
                containingNode.builderOperators.push(latest.type);
                if (right) containingNode.args.push(right);
                builder.currentPath = containingPath;
                rememberIntegratedBuilderOperation(builder, containingPath, operationIndex);
            } else if (containingPath.length > 0) {
                const parentPath = containingPath.slice(0, -1);
                const containingIndex = containingPath[containingPath.length - 1];
                const parent = getNodeAtPath(builder.root, parentPath);
                const parentType = getUniformBuilderOperationType(parent);
                if (parent && parent.isBuilderSequence &&
                    (!parent.builderOperators.length || parentType === latest.type) &&
                    containingIndex === parent.args.length - 1) {
                    const operationIndex = parent.builderOperators.length;
                    parent.builderOperators.push(latest.type);
                    if (right) parent.args.push(right);
                    builder.currentPath = parentPath;
                    rememberIntegratedBuilderOperation(builder, parentPath, operationIndex);
                } else {
                    const lifted = makeBuilderSequence([containingNode], [latest.type]);
                    if (right) lifted.args.push(right);
                    builder.root = setNodeAtPath(builder.root, containingPath, lifted);
                    builder.currentPath = containingPath;
                    rememberIntegratedBuilderOperation(builder, containingPath, 0);
                }
            } else {
                const lifted = makeBuilderSequence([containingNode], [latest.type]);
                if (right) lifted.args.push(right);
                builder.root = lifted;
                builder.currentPath = [];
                rememberIntegratedBuilderOperation(builder, [], 0);
            }

            expressionRoot = builder.root;
            refreshExpressionBuilderPreview();
            return true;
        }

        function exitIntegratedBuilderInverse() {
            const builder = uiState.expressionBuilder;
            const sequence = getIntegratedBuilderSequence(builder);
            if (!sequence || builder.currentPath.length < 2) return false;
            if (builderSequenceExpectsValue(sequence)) return false;
            pushExpressionBuilderUndoState();
            finalizeIntegratedBuilderValue(sequence);
            const inversePath = builder.currentPath.slice(0, -1);
            const inverse = getNodeAtPath(builder.root, inversePath);
            if (!inverse || inverse.type !== "inv") return false;
            inverse.isBuilderInverseOpen = false;
            inverse.isBuilderActive = false;
            let parentSequencePath = inversePath.slice(0, -1);
            while (parentSequencePath.length && !(getNodeAtPath(builder.root, parentSequencePath) || {}).isBuilderSequence) {
                parentSequencePath = parentSequencePath.slice(0, -1);
            }
            const parentSequence = getNodeAtPath(builder.root, parentSequencePath);
            if (!parentSequence || !parentSequence.isBuilderSequence) return false;
            const activeEntryIndex = inversePath[parentSequencePath.length];
            const activeEntry = parentSequence.args[activeEntryIndex];
            if (activeEntry) activeEntry.isBuilderActive = true;
            builder.currentPath = parentSequencePath;
            refreshExpressionBuilderPreview();
            return true;
        }

        function visitIntegratedBuilderSequences(node, path, visit) {
            if (!node) return;
            if (node.isBuilderSequence) {
                visit(node, path);
            }
            (node.args || []).forEach((child, index) => {
                visitIntegratedBuilderSequences(child, path.concat(index), visit);
            });
        }

        function encodeIntegratedBuilderOperatorTarget(path, index, builder = uiState.expressionBuilder) {
            if (pathsEqual(path, builder && builder.currentPath)) {
                return String(index);
            }
            return `${path.join(".")}|${index}`;
        }

        function parseIntegratedBuilderOperatorTarget(value, builder = uiState.expressionBuilder) {
            const text = String(value ?? "");
            if (/^\d+$/.test(text)) {
                return {
                    path: builder && Array.isArray(builder.currentPath) ? builder.currentPath.slice() : [],
                    index: Number(text)
                };
            }
            const separator = text.lastIndexOf("|");
            if (separator < 0 || !/^\d+$/.test(text.slice(separator + 1))) return null;
            const pathText = text.slice(0, separator);
            if (pathText && !/^\d+(\.\d+)*$/.test(pathText)) return null;
            return {
                path: pathText ? pathText.split(".").map(Number) : [],
                index: Number(text.slice(separator + 1))
            };
        }

        function getClosestIntegratedBuilderOperatorTarget(x, y) {
            const builder = uiState.expressionBuilder;
            if (!isIntegratedExpressionBuilder(builder)) return null;
            let closestTarget = null;
            let closestDistance = Infinity;
            visitIntegratedBuilderSequences(builder.root, [], (sequence, path) => {
                (sequence.layout.builderOperatorBoxes || []).forEach((box, index) => {
                    if (!box.groupable) return;
                    const distance = Math.hypot(
                        x - (box.x + box.width / 2),
                        y - (box.y + box.height / 2)
                    );
                    if (distance < closestDistance) {
                        closestTarget = { path: path.slice(), index };
                        closestDistance = distance;
                    }
                });
            });
            return closestTarget;
        }

        function findNodePathByReference(node, target, path = []) {
            if (node === target) return path;
            for (let index = 0; node && index < node.args.length; index++) {
                const found = findNodePathByReference(node.args[index], target, path.concat(index));
                if (found) return found;
            }
            return null;
        }

        function flattenIntegratedBuilderOperation(type, left, right) {
            const args = [];
            [left, right].forEach(node => {
                if (node && node.type === type && !node.isBuilderSequence) {
                    args.push(...node.args);
                } else {
                    args.push(node);
                }
            });
            return new ExprNode(type, args, null);
        }

        function groupIntegratedBuilderOperator(value) {
            const builder = uiState.expressionBuilder;
            const activeSequence = getIntegratedBuilderSequence(builder);
            const target = parseIntegratedBuilderOperatorTarget(value, builder);
            const sequence = target ? getNodeAtPath(builder.root, target.path) : null;
            const index = target ? target.index : -1;
            if (!sequence || !sequence.isBuilderSequence || !Number.isInteger(index) || index < 0 || index >= sequence.builderOperators.length) return false;
            const type = sequence.builderOperators[index];
            const left = sequence.args[index];
            const right = sequence.args[index + 1];
            if (!left || !right) return false;
            pushExpressionBuilderUndoState();
            sequence.args.splice(index, 2, flattenIntegratedBuilderOperation(type, left, right));
            sequence.builderOperators.splice(index, 1);
            const relocatedActivePath = findNodePathByReference(builder.root, activeSequence);
            if (relocatedActivePath) {
                builder.currentPath = relocatedActivePath;
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function beginExpressionBuilder(toolName) {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return false;
            }
            const mainRoot = expressionRoot;
            const originalRoot = cloneExpressionTree(expressionRoot);
            const placeholder = makePlaceholderNode();
            const common = {
                tool: toolName,
                insertionId: selection.node ? selection.node.id : -1,
                mainRoot,
                originalRoot,
                originalSelectedNode: selectedNode,
                originalSelection: {
                    node: selection.node,
                    firstPart: selection.firstPart,
                    lastPart: selection.lastPart
                },
                zeroProductOrientation: uiState.zeroProductOrientation || "left",
                history: []
            };
            if (toolName === "studentInitial") common.initialActions = [];
            if (toolName === "studentInitial" || toolName === "numericalRewrite") {
                const extraValues = new Set();
                traversePreOrder(toolName === "studentInitial" ? selectedNode : mainRoot, node => {
                    if (node.type === "value" && !BUILDER_VARIABLES.includes(node.value) && !/^(?:[0-9]+|-1)$/.test(node.value)) {
                        extraValues.add(node.value);
                    }
                });
                common.extraValues = [...extraValues];
            }
            if (shouldUseLegacyBuilderFlow()) {
                uiState.expressionBuilder = {
                    ...common,
                    root: placeholder,
                    currentPath: []
                };
            } else {
                uiState.expressionBuilder = {
                    ...common,
                    flowVersion: 5,
                    root: makePlaceholderNode(),
                    currentPath: [],
                    lastOperation: null,
                    moveCycle: null
                };
                expressionRoot = uiState.expressionBuilder.root;
                clearSelection();
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function cancelExpressionBuilder() {
            if (buildingStartingExpression) {
                return false;
            }
            if (uiState.expressionBuilder && (uiState.expressionBuilder.mainRoot || uiState.expressionBuilder.originalRoot)) {
                expressionRoot = uiState.expressionBuilder.mainRoot || uiState.expressionBuilder.originalRoot;
                syncCurrentExpressionRoot();
            }
            uiState.expressionBuilder = null;
            finishOperation();
        }

        function replaceBuilderCurrentNode(replacement, autoAdvance = false) {
            const builder = uiState.expressionBuilder;
            if (!builder) {
                return false;
            }
            pushExpressionBuilderUndoState();
            builder.root = setNodeAtPath(builder.root, builder.currentPath, replacement);
            if (autoAdvance) {
                const next = findNextPlaceholderPath(builder.root, builder.currentPath);
                if (next) {
                    builder.currentPath = next;
                }
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function appendBuilderDigit(digit) {
            const builder = uiState.expressionBuilder;
            const node = builder ? getNodeAtPath(builder.root, builder.currentPath) : null;
            if (!node || node.type !== "value") {

                renderToolArea();
                return false;
            }
            if (isBuilderPlaceholder(node)) {
                pushExpressionBuilderUndoState();
                node.value = String(digit);
                node.isBuilderPlaceholder = false;
            } else if (/^\d+$/.test(node.value)) {
                pushExpressionBuilderUndoState();
                node.value += String(digit);
            } else {

                renderToolArea();
                return false;
            }
            refreshExpressionBuilderPreview();
            return true;
        }

        function enterBuilderValue(value, autoAdvance = true) {
            replaceBuilderCurrentNode(valueNode(value), autoAdvance);
        }

        function insertBuilderOperation(type) {
            const builder = uiState.expressionBuilder;
            const node = builder ? getNodeAtPath(builder.root, builder.currentPath) : null;
            if (!builder || !node) {
                return false;
            }

            const currentIsPlaceholder = isBuilderPlaceholder(node);
            const firstArgument = currentIsPlaceholder ? makePlaceholderNode() : cloneNode(node);
            const secondArgument = makePlaceholderNode();

            if (type === "inv") {
                const replacement = new ExprNode("inv", [firstArgument], null);
                pushExpressionBuilderUndoState();
                builder.root = setNodeAtPath(builder.root, builder.currentPath, replacement);
                builder.currentPath = builder.currentPath.concat(0);
                refreshExpressionBuilderPreview();
                return true;
            }

            // When the user inserts a sum into a sum, or a product into a product,
            // flatten immediately. This works both for an empty question-mark box
            // and for a filled value/expression that the user now wants to turn
            // into the first argument of a larger sum/product.
            if ((type === "sum" || type === "prod") && builder.currentPath.length > 0) {
                const parentPath = builder.currentPath.slice(0, -1);
                const childIndex = builder.currentPath[builder.currentPath.length - 1];
                const parent = getNodeAtPath(builder.root, parentPath);
                if (parent && parent.type === type && Array.isArray(parent.args)) {
                    pushExpressionBuilderUndoState();
                    parent.args.splice(childIndex, 1, firstArgument, secondArgument);
                    builder.currentPath = currentIsPlaceholder
                        ? parentPath.concat(childIndex)
                        : parentPath.concat(childIndex + 1);
                    refreshExpressionBuilderPreview();
                    return true;
                }
            }

            const replacement = new ExprNode(type, [firstArgument, secondArgument], null);
            pushExpressionBuilderUndoState();
            builder.root = setNodeAtPath(builder.root, builder.currentPath, replacement);
            builder.currentPath = currentIsPlaceholder
                ? builder.currentPath.concat(0)
                : builder.currentPath.concat(1);
            refreshExpressionBuilderPreview();
            return true;
        }

        function moveBuilderNext() {
            const builder = uiState.expressionBuilder;
            if (!builder) {
                return false;
            }
            const next = findNextPlaceholderPath(builder.root, builder.currentPath);
            if (next) {
                pushExpressionBuilderUndoState();
                builder.currentPath = next;
                refreshExpressionBuilderPreview();
            } else {

                renderToolArea();
            }
            return true;
        }

        function getPlaceholderFillValue(parentType, toolName) {
            if (parentType === "sum") {
                return "0";
            }
            if (parentType === "prod") {
                return "1";
            }
            return toolName === "cancelOpposites" ? "0" : "1";
        }

        function fillBuilderPlaceholders(node, parentType, toolName) {
            if (isBuilderPlaceholder(node)) {
                return valueNode(getPlaceholderFillValue(parentType, toolName));
            }
            if (!node || node.type === "value") {
                return cloneNode(node);
            }
            return new ExprNode(
                node.type,
                node.args.map(child => fillBuilderPlaceholders(child, node.type, toolName)),
                node.value
            );
        }

        function isAlwaysZeroExpression(node) {
            if (!node) {
                return false;
            }
            if (isValueNode(node, "0")) {
                return true;
            }
            if (node.type === "prod") {
                return node.args.some(isAlwaysZeroExpression);
            }
            if (node.type === "sum") {
                return node.args.length > 0 && node.args.every(isAlwaysZeroExpression);
            }
            return false;
        }

        function evaluateBuilderWholeNumberExpression(node) {
            if (!node) {
                return null;
            }
            const normalized = normalizeExpressionTree(cloneNode(node));
            if (normalized.type === "value") {
                return parseNonNegativeInteger(normalized.value);
            }
            return evaluateWholeNumberBuilderNode(normalized);
        }

        function builderValidationFailed() {
            return false;
        }

        function showWorkspaceError(message) {
            if (!workspaceError) {
                return;
            }
            workspaceError.textContent = message;
            workspaceError.classList.remove("hidden");
        }

        function dismissWorkspaceError() {
            if (!workspaceError || workspaceError.classList.contains("hidden")) {
                return false;
            }
            workspaceError.classList.add("hidden");
            workspaceError.textContent = "";
            return true;
        }

        function getOriginalBuilderTargetValue(builder) {
            return evaluateBuilderWholeNumberExpression(builder.originalSelectedNode);
        }

        function collapseCompletedIntegratedBuilderNode(node) {
            if (!node) return null;
            if (isBuilderPlaceholder(node)) return null;
            if (node.isBuilderSequence) {
                if (builderSequenceExpectsValue(node) ||
                    node.args.length === 0 ||
                    node.builderOperators.length !== node.args.length - 1) {
                    return null;
                }
                for (const type of node.builderOperators) {
                    if (!["sum", "prod"].includes(type)) {
                        return null;
                    }
                }
                const completedArgs = [];
                for (const child of node.args) {
                    const completed = collapseCompletedIntegratedBuilderNode(child);
                    if (!completed) return null;
                    completedArgs.push(completed);
                }

                // Match the live conventional-notation translation: unresolved
                // multiplication binds first, and the resulting factors are then
                // joined by any unresolved additions. Explicitly grouped children
                // remain children, so a previously resolved sum used as a factor
                // keeps its intended grouping.
                const completedTerms = [];
                let currentProduct = completedArgs[0];
                node.builderOperators.forEach((type, index) => {
                    const next = completedArgs[index + 1];
                    if (type === "prod") {
                        const factors = [];
                        if (currentProduct.type === "prod") factors.push(...currentProduct.args);
                        else factors.push(currentProduct);
                        if (next.type === "prod") factors.push(...next.args);
                        else factors.push(next);
                        currentProduct = new ExprNode("prod", factors, null);
                    } else {
                        completedTerms.push(currentProduct);
                        currentProduct = next;
                    }
                });
                completedTerms.push(currentProduct);
                if (completedTerms.length === 1) {
                    return completedTerms[0];
                }
                const addends = [];
                completedTerms.forEach(term => {
                    if (term.type === "sum") addends.push(...term.args);
                    else addends.push(term);
                });
                return new ExprNode("sum", addends, null);
            }
            const completedArgs = [];
            for (const child of node.args) {
                const completed = collapseCompletedIntegratedBuilderNode(child);
                if (!completed) return null;
                completedArgs.push(completed);
            }
            return new ExprNode(node.type, completedArgs, node.value);
        }

        function getIntegratedBuilderCompletedRoot(builder = uiState.expressionBuilder) {
            if (!isIntegratedExpressionBuilder(builder)) {
                return null;
            }
            if (isDirectNotationExpressionBuilder(builder)) {
                return collapseCompletedIntegratedBuilderNode(cloneBuilderNodeForHistory(builder.root));
            }
            if (!builder.root.isBuilderSequence) return null;
            return collapseCompletedIntegratedBuilderNode(cloneBuilderNodeForHistory(builder.root));
        }

        function submitExpressionBuilder() {
            const builder = uiState.expressionBuilder;
            if (!builder) {
                return false;
            }
            const proposedRoot = isIntegratedExpressionBuilder(builder)
                ? getIntegratedBuilderCompletedRoot(builder)
                : builder.root;
            if (!proposedRoot) {
                return builderValidationFailed("Complete the missing entry before submitting.");
            }
            const completed = normalizeExpressionTree(fillBuilderPlaceholders(proposedRoot, null, builder.tool));
            if (builder.tool === "studentInitial") {
                if (isDemoModeActive() && !sameExpressionForMatching(completed, textToExpression(getCurrentDemoStep()?.resultExpression || getCurrentLevel().startExpression))) {
                    return builderValidationFailed("Build the recorded origin before submitting.");
                }
                const initialBuilderUndo = compilingMoves ? null : captureInitialBuilderUndoState(builder);
                const level = getCurrentLevel();
                level.startExpression = expressionToFullyParenthesizedText(completed);
                level.initialKatex = ExplodedAlgebraRenderer.expressionToKatex(completed);
                if (!isDemoModeActive()) level.initialBuilderActions = [...builder.initialActions, { type: "builder", action: "submit" }];
                if (sessionRecording && !restoringGuidedUndo) sessionRecording.origin = level.startExpression;
                level.variables = inferVariablesFromExpressionTextForLevel(level.startExpression);
                expressionRoot = completed;
                resetSolutionRecorderForCurrentLevel();
                buildingStartingExpression = false;
                if (!compilingMoves && !restoringGuidedUndo) initialWorkspaceBoxWidth = null;
                if (isDemoModeActive()) advanceDemoStep();
                else resetDemoStateForCurrentLevel();
                finishOperation();
                if (initialBuilderUndo) {
                    // Enter is an undoable transition even when its value is 0.
                    // This is UI history only; no Undo action enters a recording.
                    expressionUndoHistory.push(initialBuilderUndo);
                    updateWorkspaceToolbar();
                }
                if (!workspaceViewManuallyPanned) resetWorkspacePanToDefault();
                return true;
            }
            if (builder.tool === "replaceOneWithInverseProduct" && isAlwaysZeroExpression(completed)) return false;
            let replacement;
            if (builder.tool === "replaceOneWithInverseProduct") {
                replacement = new ExprNode("prod", [cloneNode(completed), makeInverseNode(cloneNode(completed))], null);
            } else if (builder.tool === "insertZeroProduct") {
                replacement = builder.zeroProductOrientation === "right"
                    ? new ExprNode("prod", [cloneNode(completed), valueNode("0")], null)
                    : new ExprNode("prod", [valueNode("0"), cloneNode(completed)], null);
            } else if (builder.tool === "cancelOpposites") {
                replacement = makeSumFromTerms([cloneNode(completed), makeProductFromFactors([valueNode("-1"), cloneNode(completed)])]);
            } else if (builder.tool === "numericalRewrite") {
                if (!isValidRecordedRewrite(builder.originalSelectedNode, completed)) {
                    return builderValidationFailed("Build a different expression with the same value.");
                }
                const policy = getCurrentLevel().creative ? freeRewritePolicy : ExplodedAlgebraSession.modes[exerciseMode]?.rewrites;
                if (policy === "constant" && !ExplodedAlgebraNotation.isConstantTree(builder.originalSelectedNode)) {
                    return builderValidationFailed("Only constant pencil rewrites are allowed. Use the property tools to transform variable expressions.");
                }
                replacement = completed;
            } else if (isNumericalRewriteTool(builder.tool)) {
                const originalValue = evaluateNumericalRewriteNodeExactly(
                    normalizeExpressionTree(cloneNode(builder.originalSelectedNode))
                );
                const replacementValue = evaluateNumericalRewriteNodeExactly(
                    normalizeExpressionTree(cloneNode(completed))
                );
                if (!originalValue) {
                    return builderValidationFailed("The original expression could not be evaluated exactly.");
                }
                if (!replacementValue) {
                    return builderValidationFailed("The proposed entry could not be evaluated exactly.");
                }
                if (!exactRationalsAreEqual(replacementValue, originalValue)) {
                    return builderValidationFailed("The proposed entry does not have the same numerical value.");
                }

                if (numericalRewriteNodesHaveSameStructure(builder.originalSelectedNode, completed)) {
                    return builderValidationFailed("Build a different equivalent numerical expression.");
                }
                replacement = completed;
            } else if (builder.tool === "numericalEquivalence") {
                const target = getOriginalBuilderTargetValue(builder);
                const computed = evaluateBuilderWholeNumberExpression(completed);
                if (target === null || computed === null) {
                    return builderValidationFailed("Build a whole number, a sum of whole numbers, or a product of whole numbers.");
                }
                if (computed !== target) {
                    return builderValidationFailed(`That expression evaluates to ${computed}, not ${target}.`);
                }
                replacement = completed;
            } else if (builder.tool === "factorNumber") {
                const target = getOriginalBuilderTargetValue(builder);
                const computed = evaluateBuilderWholeNumberExpression(completed);
                if (!completed || completed.type !== "prod" || completed.args.length < 2) {
                    return builderValidationFailed("Build a product with at least two whole-number factors.");
                }
                if (target === null || computed === null) {
                    return builderValidationFailed("Build a product of whole numbers.");
                }
                if (computed !== target) {
                    return builderValidationFailed(`Those factors multiply to ${computed}, not ${target}.`);
                }
                replacement = completed;
            } else if (builder.tool === "writeNumberAsSum") {
                const target = getOriginalBuilderTargetValue(builder);
                const computed = evaluateBuilderWholeNumberExpression(completed);
                if (!completed || completed.type !== "sum" || completed.args.length < 2) {
                    return builderValidationFailed("Build a sum with at least two whole-number addends.");
                }
                if (target === null || computed === null) {
                    return builderValidationFailed("Build a sum of whole numbers.");
                }
                if (computed !== target) {
                    return builderValidationFailed(`Those addends sum to ${computed}, not ${target}.`);
                }
                replacement = completed;
            } else if (isStructuredNumericalTool(builder.tool)) {
                const target = getSingleSignedIntegerValue(builder.originalSelectedNode);
                if (target === null) {
                    return builderValidationFailed("Select a single number before using this rule in the expansion direction.");
                }
                const validation = validateStructuredNumericalExpansion(builder.tool, completed, target);
                if (!validation.ok) {
                    return builderValidationFailed(validation.error);
                }
                replacement = completed;
            } else if (builder.tool === "evaluate") {
                const target = evaluateArithmeticNode(builder.originalSelectedNode);
                const computed = evaluateBuilderWholeNumberExpression(completed);
                if (target === null || computed === null || completed.type !== "value") {
                    return builderValidationFailed("Enter the evaluated whole number.");
                }
                if (!numbersAreEqualForEvaluation(computed, target)) {
                    return builderValidationFailed("That is not correct. Try again.");
                }
                replacement = valueNode(String(target));
            } else {
                replacement = completed;
            }
            if (isRecordedRewriteTool(builder.tool)) {
                if (recordedInsertionTool(builder.tool, builder.originalSelectedNode) && hasKnownZeroDivisor(replacement)) {
                    return builderValidationFailed("Choose an expression without division by zero.");
                }
                builder.completedNumericalRewrite = {
                    from: expressionToFullyParenthesizedText(builder.originalSelectedNode),
                    to: expressionToFullyParenthesizedText(replacement)
                };
            }
            replacement = normalizeExpressionTree(replacement);
            if (isIntegratedExpressionBuilder(builder) && builder.mainRoot) {
                expressionRoot = builder.mainRoot;
            }
            if (builder.originalSelection) {
                selection.status = "yes";
                selection.node = builder.originalSelection.node;
                selection.firstPart = builder.originalSelection.firstPart;
                selection.lastPart = builder.originalSelection.lastPart;
            }
            replaceSelectedRange(replacement);
            syncCurrentExpressionRoot();
            uiState.expressionBuilder = null;
            finishOperation();
            return true;
        }

        function applyReplaceOneWithInverseProduct() {
            if (uiState.expressionBuilder) {
                return submitExpressionBuilder();
            }
            return beginExpressionBuilder("replaceOneWithInverseProduct");
        }

        function applyInsertZeroProduct() {
            if (uiState.expressionBuilder) {
                return submitExpressionBuilder();
            }
            return beginExpressionBuilder("insertZeroProduct");
        }

        function applyCancelProductWithInverse() {
            const data = getProductInverseCancellationData();
            if (!data) {
                return false;
            }

            const removeSet = new Set([data.inverseIndex]);
            data.expressionIndices.forEach(index => removeSet.add(index));

            const kept = [];
            for (let i = 0; i < data.productNode.args.length; i++) {
                if (!removeSet.has(i)) {
                    kept.push(cloneNode(data.productNode.args[i]));
                }
            }

            const replacement = kept.length
                ? makeProductFromFactors([new ExprNode("value", [], "1"), ...kept])
                : new ExprNode("value", [], "1");
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyIdentityElimination() {
            const data = getIdentityEliminationData();
            if (!data) {
                return false;
            }

            const transition = captureSimpleToolTransition();
            selection.node.args = selection.node.args.filter(child => !data.targets.includes(child));
            finishOperation({ transition });
            return true;
        }

        function parseNumberList(text, mode) {
            const raw = text.trim();
            if (!raw) {
                return { ok: false, error: "Enter one or more numbers." };
            }

            let normalized = raw;
            if (mode === "product") {
                normalized = normalized.replace(/[xX*]/g, " ");
                if (/[+]/.test(normalized)) {
                    return { ok: false, error: "Use spaces, commas, x, or * for factoring. Do not use +." };
                }
            } else {
                normalized = normalized.replace(/[+]/g, " ");
                if (/[xX*]/.test(normalized)) {
                    return { ok: false, error: "Use spaces, commas, or + for writing a sum. Do not use x or *." };
                }
            }

            normalized = normalized.replace(/[;,]/g, " ");
            const pieces = normalized.split(/\s+/).filter(Boolean);
            if (pieces.length === 0) {
                return { ok: false, error: "Enter one or more numbers." };
            }

            const nums = [];
            for (const piece of pieces) {
                if (!/^\d+$/.test(piece)) {
                    return { ok: false, error: `Could not read "${piece}" as a nonnegative integer.` };
                }
                nums.push(Number(piece));
            }
            return { ok: true, nums };
        }

        function parseNumericalEquivalenceExpansionInput(text) {
            const raw = String(text || "").trim();
            if (!raw) {
                return { ok: false, error: "Enter an equivalent sum or product." };
            }

            const hasPlus = /[+]/.test(raw);
            const hasProduct = /[xX*]/.test(raw);
            const formCount = [hasPlus, hasProduct].filter(Boolean).length;
            if (formCount > 1) {
                return { ok: false, error: "Level 1 numerical equivalence uses one sum or one product, not a mixed expression." };
            }
            if (formCount === 0) {
                return { ok: false, error: "Use + for a sum or * for a product, such as 2+3+4 or 2*3*4." };
            }

            const mode = hasProduct ? "product" : "sum";
            const parsed = parseNumberList(raw, mode);
            if (!parsed.ok) {
                return parsed;
            }
            if (parsed.nums.length < 2) {
                return { ok: false, error: "Use at least two whole numbers." };
            }
            return { ok: true, mode, nums: parsed.nums };
        }

        function getNumericalEquivalenceModeForSelection() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return null;
            }
            if (selectedNode.type === "value" && parseNonNegativeInteger(selectedNode.value) !== null) {
                return "expand";
            }
            if (evaluateWholeNumberBuilderNode(selectedNode) !== null) {
                return "collapse";
            }
            return null;
        }

        function canNumericalEquivalence() {
            return getNumericalEquivalenceModeForSelection() !== null;
        }

        function canNumericalRewrite() {
            // Activation advances to the first input before beginTool checks this
            // again. An unfinished recorded entry still needs the manual builder.
            if (isDemoModeActive() && !getCurrentDemoStep()?.rewrite) return !!selection.node;
            return prescribedRewritesEnabled
                ? !!getMatchingPlaybackRewrite(cloneSelectedRangeNode())
                : !!selection.node;
        }

        function applyFactorNumber() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode || selectedNode.type !== "value") {
                return false;
            }
            const target = parseNonNegativeInteger(selectedNode.value);
            if (target === null) {
                return false;
            }

            const parsed = parseNumberList(uiState.inputText, "product");
            if (!parsed.ok) {
                uiState.message = parsed.error;
                renderToolArea();
                refreshStatus();
                return false;
            }

            const product = parsed.nums.reduce((a, b) => a * b, 1);
            if (product !== target) {
                uiState.message = `Those factors multiply to ${product}, not ${target}.`;
                renderToolArea();
                refreshStatus();
                return false;
            }

            const replacement = makeProductFromFactors(parsed.nums.map(n => new ExprNode("value", [], String(n))));
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyWriteNumberAsSum() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode || selectedNode.type !== "value") {
                return false;
            }
            const target = parseNonNegativeInteger(selectedNode.value);
            if (target === null) {
                return false;
            }

            const parsed = parseNumberList(uiState.inputText, "sum");
            if (!parsed.ok) {
                uiState.message = parsed.error;
                renderToolArea();
                refreshStatus();
                return false;
            }

            const sum = parsed.nums.reduce((a, b) => a + b, 0);
            if (sum !== target) {
                uiState.message = `Those addends sum to ${sum}, not ${target}.`;
                renderToolArea();
                refreshStatus();
                return false;
            }

            const replacement = makeSumFromTerms(parsed.nums.map(n => new ExprNode("value", [], String(n))));
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyEvaluate() {
            const selectedNode = cloneSelectedRangeNode();
            const target = evaluateArithmeticNode(selectedNode);
            if (target === null) {
                return false;
            }

            const enteredValue = parseNumericValue(uiState.inputText);
            if (enteredValue === null || Number.isNaN(enteredValue) || !Number.isFinite(enteredValue)) {
                uiState.message = "Enter a number for the evaluated result.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            if (!numbersAreEqualForEvaluation(enteredValue, target)) {
                uiState.message = "That is not correct. Try again.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            return replaceSelectedRangeWithAnimation(new ExprNode("value", [], formatEvaluationResultForExpression(target)));
        }

        function applyNumericalEquivalence() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return false;
            }

            if (selectedNode.type === "value") {
                const target = parseNonNegativeInteger(selectedNode.value);
                if (target === null) {
                    return false;
                }

                const parsed = parseNumericalEquivalenceExpansionInput(uiState.inputText);
                if (!parsed.ok) {
                    uiState.message = parsed.error;
                    renderToolArea();
                    refreshStatus();
                    return false;
                }

                const computed = parsed.mode === "sum"
                    ? parsed.nums.reduce((a, b) => a + b, 0)
                    : parsed.nums.reduce((a, b) => a * b, 1);

                if (computed !== target) {
                    uiState.message = parsed.mode === "sum"
                        ? `Those addends sum to ${computed}, not ${target}.`
                        : `Those factors multiply to ${computed}, not ${target}.`;
                    renderToolArea();
                    refreshStatus();
                    return false;
                }

                const replacement = parsed.mode === "sum"
                    ? makeSumFromTerms(parsed.nums.map(n => new ExprNode("value", [], String(n))))
                    : makeProductFromFactors(parsed.nums.map(n => new ExprNode("value", [], String(n))));
                return replaceSelectedRangeWithAnimation(replacement);
            }

            const target = evaluateWholeNumberBuilderNode(selectedNode);
            if (target === null) {
                return false;
            }

            const enteredValue = parseNonNegativeInteger(uiState.inputText);
            if (enteredValue === null) {
                uiState.message = "Enter the equivalent whole number.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            if (enteredValue !== target) {
                uiState.message = "That is not correct. Try again.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            return replaceSelectedRangeWithAnimation(new ExprNode("value", [], String(target)));
        }

        function applyEvaluateSumOrProduct(expectedType) {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode || selectedNode.type !== expectedType) {
                return false;
            }

            const target = evaluateSumOrProductNode(selectedNode);
            if (target === null) {
                return false;
            }

            const enteredValue = parseNumericValue(uiState.inputText);
            if (enteredValue === null || Number.isNaN(enteredValue)) {
                uiState.message = "Enter a number for the evaluated result.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            if (!numbersAreEqualForEvaluation(enteredValue, target)) {
                uiState.message = `That is not correct. Try again.`;
                renderToolArea();
                refreshStatus();
                return false;
            }

            return replaceSelectedRangeWithAnimation(new ExprNode("value", [], String(target)));
        }

        function applyEvaluateSum() {
            return applyEvaluateSumOrProduct("sum");
        }

        function applyEvaluateProduct() {
            return applyEvaluateSumOrProduct("prod");
        }

        function applyEvaluateSumContainingProducts() {
            const selectedNode = cloneSelectedRangeNode();
            const target = evaluateSumContainingProductsNode(selectedNode);
            if (target === null) {
                return false;
            }

            const enteredValue = parseNumericValue(uiState.inputText);
            if (enteredValue === null || Number.isNaN(enteredValue)) {
                uiState.message = "Enter a number for the evaluated result.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            if (!numbersAreEqualForEvaluation(enteredValue, target)) {
                uiState.message = "That is not correct. Try again.";
                renderToolArea();
                refreshStatus();
                return false;
            }

            if (target < 0) {
                const positiveValue = Math.abs(target);
                return replaceSelectedRangeWithAnimation(
                    makeProductFromFactors([
                        new ExprNode("value", [], "-1"),
                        new ExprNode("value", [], String(positiveValue))
                    ])
                );
            }
            return replaceSelectedRangeWithAnimation(new ExprNode("value", [], String(target)));
        }

        function applyDoubleNegative() {
            const selectedNode = cloneSelectedRangeNode();
            if (selectedNode && selectedNode.type === "value" && selectedNode.value === "1") {
                return replaceSelectedRangeWithAnimation(makeProductFromFactors([valueNode("-1"), valueNode("-1")]));
            }

            const data = getDoubleNegativeData();
            if (!data) {
                return false;
            }

            let toRemove = 2;
            const kept = [];
            for (const child of data.wrapper.args) {
                if (toRemove > 0 && child.type === "value" && child.value === "-1") {
                    toRemove -= 1;
                } else {
                    kept.push(cloneNode(child));
                }
            }
            const replacement = makeProductFromFactors([new ExprNode("value", [], "1"), ...kept]);
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyZeroProduct() {
            const data = getZeroProductData();
            if (!data) {
                return false;
            }
            return replaceSelectedRangeWithAnimation(new ExprNode("value", [], "0"));
        }

        function applyCancelOpposites() {
            const selectedNode = cloneSelectedRangeNode();
            if (selectedNode && selectedNode.type === "value" && selectedNode.value === "0") {
                if (uiState.expressionBuilder) {
                    return submitExpressionBuilder();
                }
                return beginExpressionBuilder("cancelOpposites");
            }

            const data = getCancelOppositesData();
            if (!data) {
                return false;
            }

            const removeSet = new Set();
            for (const pair of data.pairs) {
                const posIndices = Array.isArray(pair.posIndices) ? pair.posIndices : [pair.posIndex];
                posIndices.forEach(index => removeSet.add(index));
                removeSet.add(pair.negIndex);
            }

            const kept = [];
            for (let i = 0; i < data.wrapper.args.length; i++) {
                if (!removeSet.has(i)) {
                    kept.push(cloneNode(data.wrapper.args[i]));
                }
            }
            const replacement = makeSumFromTerms([new ExprNode("value", [], "0"), ...kept]);
            return replaceSelectedRangeWithAnimation(replacement);
        }

        function applyCommuteRotationWithPostview(direction, animated = false) {
            if (!selection.node || !canCommuteRotate()) {
                return false;
            }

            const firstIndex = selection.firstPart;
            const lastIndex = selection.lastPart;
            const selectedLength = getSelectedSliceLength();
            const colors = Array.isArray(uiState.previewColors) && uiState.previewColors.length >= selectedLength
                ? uiState.previewColors.slice(0, selectedLength)
                : getDistinctRandomColors(selectedLength);
            const singleMoverDirectionalCommute = selectedLength >= 3 &&
                (direction === "firstToLast" || direction === "lastToFirst");
            const movedColor = direction === "lastToFirst"
                ? (colors[colors.length - 1] || SETTINGS.selectionBlue)
                : (colors[0] || SETTINGS.selectionBlue);

            const before = selection.node.args.slice(0, firstIndex);
            const selected = selection.node.args.slice(firstIndex, lastIndex + 1);
            const after = selection.node.args.slice(lastIndex + 1);
            const rotated = direction === "lastToFirst"
                ? [selected[selected.length - 1], ...selected.slice(0, -1)]
                : [...selected.slice(1), selected[0]];

            selection.node.args = [...before, ...rotated, ...after];
            if (animated) {
                finishOperation();
                return true;
            }

            if (singleMoverDirectionalCommute) {
                beginPostview({
                    type: "commuteRotate",
                    node: selection.node,
                    firstIndex,
                    lastIndex,
                    movedOnly: true,
                    movedIndex: direction === "lastToFirst" ? firstIndex : lastIndex,
                    color: movedColor
                });
                return true;
            }

            beginPostview({
                type: "commuteRotate",
                node: selection.node,
                firstIndex,
                lastIndex,
                colors: direction === "lastToFirst"
                    ? [colors[colors.length - 1], ...colors.slice(0, -1)]
                    : [...colors.slice(1), colors[0]]
            });
            return true;
        }

        function applyCommuteFirstToLastWithPostview() {
            return applyCommuteRotationWithPostview("firstToLast");
        }

        function applyCommuteLastToFirstWithPostview() {
            return applyCommuteRotationWithPostview("lastToFirst");
        }

        function applyTwoItemCommuteWithPostview() {
            return applyCommuteFirstToLastWithPostview();
        }

        function selectCommuteItem(clickedIndex) {
            if (!selection.node || !canCommuteRotate()) {
                return false;
            }
            if (clickedIndex < selection.firstPart || clickedIndex > selection.lastPart) {
                return false;
            }
            uiState.commuteSelectedIndex = clickedIndex;
            refreshStatus();
            renderToolArea();
            drawExpression();
            return true;
        }

        function applyCommutePermutationWithPostview(animated = false) {
            if (!selection.node || !canCommuteRotate()) {
                return false;
            }
            const firstIndex = selection.firstPart;
            const lastIndex = selection.lastPart;
            const selectedLength = lastIndex - firstIndex + 1;
            if (!Array.isArray(uiState.commuteOrder) || uiState.commuteOrder.length !== selectedLength) {
                return false;
            }

            const before = selection.node.args.slice(0, firstIndex);
            const selected = selection.node.args.slice(firstIndex, lastIndex + 1);
            const after = selection.node.args.slice(lastIndex + 1);
            const order = uiState.commuteOrder.slice();
            const permuted = order.map(index => selected[index - firstIndex]);
            const colors = Array.isArray(uiState.previewColors) && uiState.previewColors.length >= selectedLength
                ? uiState.previewColors.slice(0, selectedLength)
                : getDistinctRandomColors(selectedLength);
            const permutedColors = order.map(index => colors[index - firstIndex]);

            selection.node.args = [...before, ...permuted, ...after];
            if (animated) {
                finishOperation();
                return true;
            }
            beginPostview({
                type: "commuteRotate",
                node: selection.node,
                firstIndex,
                lastIndex,
                colors: permutedColors
            });
            return true;
        }

        function recordCommutePermutationChoice(clickedIndex) {
            const animation = uiState.commuteAnimation;
            if (!selection.node || !canCommuteRotate() || (animation && animation.frameId !== null)) {
                return false;
            }
            if (clickedIndex < selection.firstPart || clickedIndex > selection.lastPart) {
                return false;
            }
            if (!Array.isArray(uiState.commuteOrder)) {
                uiState.commuteOrder = [];
            }
            if (uiState.commuteOrder.includes(clickedIndex)) {
                return false;
            }
            if (!isDemoCommuteChoiceAllowed(clickedIndex)) {
                drawExpression();
                return false;
            }

            const shouldAdvanceDemo = isDemoModeActive() && getCurrentDemoStep() && getCurrentDemoStep().type === "commuteChoice";
            rememberGuidedUndoPoint(captureGuidedUndoPoint());
            recordCommuteChoiceForSolution(clickedIndex, getExpressionTextForTrace());
            uiState.commuteOrder.push(clickedIndex);
            const selectedLength = getSelectedSliceLength();
            if (animation) {
                if (shouldAdvanceDemo) advanceDemoStep();
                const lastChoice = uiState.commuteOrder.length === selectedLength;
                animateCommute(animation, uiState.commuteOrder, !lastChoice, "place-part", 320,
                    lastChoice ? () => applyCommutePermutationWithPostview(true) : renderCommuteChoices);
                return true;
            }
            if (uiState.commuteOrder.length >= selectedLength) {
                drawExpression();
                const applied = applyCommutePermutationWithPostview();
                if (applied && shouldAdvanceDemo) {
                    advanceDemoStep();
                }
                return applied;
            }

            if (shouldAdvanceDemo) {
                advanceDemoStep();
            } else {
                refreshStatus();
                renderToolArea();
                drawExpression();
            }
            return true;
        }

        function copySelectionToInternalClipboard() {
            const selectedNode = cloneSelectedRangeNode();
            if (!selectedNode) {
                return false;
            }

            internalClipboardText = expressionToText(selectedNode);
            uiState.inputText = internalClipboardText;
            uiState.message = "Copied to internal clipboard.";
            return true;
        }

        function applySubstituteFromText() {
            const parsed = tryParseParenthesizedExpression(uiState.inputText);

            if (!parsed.ok) {
                uiState.message = parsed.error;
                renderToolArea();
                refreshStatus();
                return false;
            }

            return replaceSelectedRangeWithAnimation(parsed.node);
        }



        function makeBuilderIconPlaceholder() {
            const node = new ExprNode("value", [], "");
            node.isBuilderPlaceholder = true;
            return node;
        }

        function getBuilderSymbolIcon(type, value = "") {
            const blank = () => makeBuilderIconPlaceholder();
            let node;
            if (type === "sum") {
                node = new ExprNode("sum", [blank(), blank()], null);
            } else if (type === "prod") {
                node = new ExprNode("prod", [blank(), blank()], null);
            } else if (type === "inv") {
                node = new ExprNode("inv", [blank()], null);
            } else {
                node = valueNode(value === "−1" ? "-1" : value || "-1");
            }
            const markup = renderExpressionSvgMarkup(node, {
                className: "builder-symbol-icon",
                ariaHidden: true,
                focusable: false,
                settings: {
                    expressionOutline: false,
                    padding: 4,
                    flare: 4,
                    marginX: 2,
                    marginY: 2,
                    bufferSize: 3,
                    operatorThickness: 7,
                    builderPlaceholderWidth: 9,
                    builderPlaceholderHeight: 9,
                    textFont: "800 20px Verdana, Arial, Helvetica, sans-serif",
                    expressionStrokeFill: "currentColor"
                }
            });
            const template = document.createElement("template");
            template.innerHTML = markup.trim();
            const svg = template.content.firstElementChild;
            if (!svg) {
                return markup;
            }
            const width = Math.max(1, Number(svg.getAttribute("width")) || 1);
            const height = Math.max(1, Number(svg.getAttribute("height")) || 1);
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
            svg.removeAttribute("width");
            svg.removeAttribute("height");
            return svg.outerHTML;
        }

        function renderBuilderVariableRail(builderActive) {
            if (!builderActive) return;

            const builder = uiState.expressionBuilder;
            const current = getDirectBuilderCurrentNode(builder);
            const index = current?.type === "value" ? BUILDER_VARIABLES.indexOf(current.value) : -1;
            let action = index === -1 ? "value" : "cycleVariable";
            let value = BUILDER_VARIABLES[(index + 1) % BUILDER_VARIABLES.length];
            const step = isDemoModeActive() ? getCurrentDemoStep() : null;
            if (step?.type === "builder" && ["value", "cycleVariable"].includes(step.action) && BUILDER_VARIABLES.includes(step.value)) {
                action = step.action;
                value = step.value;
            }

            builderVariableButton.dataset.builderAction = action;
            builderVariableButton.dataset.value = value;
            builderVariableButton.disabled = false;
            const label = action === "cycleVariable" ? `Change variable to ${value}` : `Insert ${value}`;
            builderVariableButton.setAttribute("aria-label", `XYZ: ${label}`);
            builderVariableButton.title = label;
            builderExtraValues.hidden = !builder.extraValues?.length;
            if (!builderExtraValues.hidden) {
                builderExtraValues.replaceChildren(new Option("Other", ""),
                    ...builder.extraValues.map(extra => new Option(extra, extra)));
            }
        }

        function buildExpressionBuilderHtml() {
            const builder = uiState.expressionBuilder;
            if (isIntegratedExpressionBuilder(builder)) {
                const negativeOneButton = hidesNegativeOneAndInverses() ? "" : `<button class="builder-negative-one-button" data-builder-action="negativeOne" aria-label="Insert negative one" title="Keyboard shortcut: -">${getBuilderSymbolIcon("value", "−1")}</button>`;
                const buildOperationButton = type => {
                    const glyph = type === "sum" ? "+" : "·";
                    const shortcut = type === "sum" ? "+" : "*";
                    const operationName = type === "sum" ? "addition" : "multiplication";
                    const cyclesLevel = canCycleDirectBuilderOperationWithButton(builder, type);
                    const label = cyclesLevel
                        ? `Cycle the most recent ${operationName} to its next level`
                        : `Insert ${operationName}`;
                    return `<button class="builder-operator-button builder-${type}-button builder-labeled-key" data-builder-action="pendingOperation" data-value="${type}" aria-label="${label}" title="Keyboard shortcut: ${shortcut}"><span class="builder-key-label">${type === "sum" ? "Plus" : "Times"}</span><span class="builder-key-symbol">${glyph}</span></button>`;
                };
                return `<div class="expression-builder-panel integrated-builder-panel">
                    <div class="builder-controls"><div class="builder-action-row" aria-label="Expression entry actions">
                        ${buildOperationButton("prod")}
                        ${buildOperationButton("sum")}
                        ${hidesNegativeOneAndInverses() ? "" : `<button class="builder-operator-button builder-inv-button" data-builder-action="enterInverse" aria-label="Insert inverse" title="Keyboard shortcut: /">${getBuilderSymbolIcon("inv")}</button>`}
                        <button class="builder-submit-button" data-builder-action="submit" title="Keyboard shortcut: Enter">Enter</button>
                        ${negativeOneButton}
                    </div></div>
                </div>`;
            }
            const toolName = uiState.activeTool;
            const operationShortcuts = { sum: "+", prod: "*", inv: "/" };
            const operationNames = { prod: "Insert product structure", sum: "Insert sum structure", inv: "Insert inverse structure" };
            const buildOperationButton = type => {
                const title = ` title="Keyboard shortcut: ${operationShortcuts[type] || ""}"`;
                const actionAttrs = ` data-builder-action="operation" data-value="${type}"`;
                const plainGlyph = type === "sum" ? "+" : type === "prod" ? "·" : "";
                const content = plainGlyph
                    ? `<span class="builder-key-label">${type === "sum" ? "Plus" : "Times"}</span><span class="builder-key-symbol">${plainGlyph}</span>`
                    : getBuilderSymbolIcon(type);
                const keyClass = plainGlyph ? " builder-labeled-key" : "";
                return `<button class="builder-operator-button builder-${type}-button${keyClass}" aria-label="${operationNames[type]}"${actionAttrs}${title}>${content}</button>`;
            };
            const negativeOneButton = hidesNegativeOneAndInverses() ? "" : `<button class="builder-negative-one-button" data-builder-action="negativeOne" aria-label="Insert negative one" title="Keyboard shortcut: -">${getBuilderSymbolIcon("value", "−1")}</button>`;
            const hasNextPlaceholder = !!(builder && findNextPlaceholderPath(builder.root, builder.currentPath));
            const nextOrSubmitAction = hasNextPlaceholder ? "next" : "submit";
            const nextOrSubmitTitle = hasNextPlaceholder
                ? "Move to the next blank. Keyboard shortcut: Right Arrow or Tab"
                : "Submit the completed expression. Keyboard shortcut: Enter";
            const nextOrSubmitButton = `<button class="builder-next-submit-button" data-builder-action="${nextOrSubmitAction}" title="${nextOrSubmitTitle}">Next / Enter</button>`;
            return `<div class="expression-builder-panel">
                <div class="builder-controls">
                    <div class="builder-action-row" aria-label="Expression builder actions">
                        ${nextOrSubmitButton}
                        ${negativeOneButton}
                        ${buildOperationButton("sum")}
                        ${buildOperationButton("prod")}
                        ${hidesNegativeOneAndInverses() ? "" : buildOperationButton("inv")}
                    </div>
                </div>
            </div>`;
        }

        function buildToolModeHtml() {
            if (hidesNegativeOneAndInverses()) return "";
            const mode = getCurrentToolMode();
            return `<div class="tool-mode" role="radiogroup" aria-label="Tool list">
                <span class="panel-menu-title">Tool list</span>
                <label class="tool-mode-radio-label" title="Basic algebra tools">
                    <input type="radio" name="toolMode" value="plain"${mode === TOOL_MODES.plain ? " checked" : ""}>
                    <span>1</span>
                </label>
                <label class="tool-mode-radio-label" title="Multiplicative inverse tools">
                    <input type="radio" name="toolMode" value="inverse"${mode === TOOL_MODES.inverse ? " checked" : ""}>
                    <span>2</span>
                </label>
            </div>`;
        }

        function buildQuickToolRowsHtml() {
            let html = `<div class="tool-form-grid">`;
            for (const row of getToolFormRowsForCurrentMode()) {
                if (!isToolFormRowAvailable(row)) {
                    continue;
                }
                html += buildToolFormRowHtml(row);
            }
            html += `</div>`;
            return html;
        }

        function buildToolCategoryMenuHtml() {
            uiState.activeToolCategory = null;
            return buildToolModeHtml() + buildQuickToolRowsHtml();
        }

        function collectToolFormToolsFromSide(side, out) {
            if (side && side.tool) {
                out.add(side.tool);
            }
        }

        function collectToolFormToolsFromRow(row, out) {
            if (!row) {
                return;
            }
            if (row.full) {
                collectToolFormToolsFromSide(row.full, out);
            }
            if (row.distributionPair) {
                [row.leftFactored, row.topDistributed, row.bottomDistributed, row.rightFactored]
                    .forEach(side => collectToolFormToolsFromSide(side, out));
            }
            if (row.triplet) {
                [row.left, row.center, row.right].forEach(side => collectToolFormToolsFromSide(side, out));
            }
            collectToolFormToolsFromSide(row.left, out);
            collectToolFormToolsFromSide(row.right, out);
            if (Array.isArray(row.leftGroup)) {
                row.leftGroup.forEach(side => collectToolFormToolsFromSide(side, out));
            }
            if (Array.isArray(row.rightGroup)) {
                row.rightGroup.forEach(side => collectToolFormToolsFromSide(side, out));
            }
        }

        function getToolFormModeForTool(toolName) {
            const normalizedToolName = toolName === "commute" ? "commuteFirstToLast" : toolName;
            for (const mode of Object.keys(TOOL_FORM_MENU_ROWS_BY_MODE)) {
                const tools = new Set();
                (TOOL_FORM_MENU_ROWS_BY_MODE[mode] || []).forEach(row => {
                    collectToolFormToolsFromRow(row, tools);
                });
                if (tools.has(normalizedToolName)) {
                    return mode;
                }
            }
            return null;
        }

        function syncToolListToDemoStep() {
            const step = getCurrentDemoStep();
            if (!step || step.type !== "tool") {
                return;
            }
            const mode = getToolFormModeForTool(step.tool);
            if (mode === TOOL_MODES.plain || mode === TOOL_MODES.inverse) {
                uiState.toolMode = mode;
            }
        }

        function buildSelectedToolCategoryHtml(category, visibleKeys) {
            let html = buildToolModeHtml();
            html += `<button class="panel-menu-back-button" data-action="backToToolCategories">← Back to tool categories</button>`;
            html += `<div class="panel-menu-title">${escapeHtml(category.label)}</div>`;

            if (visibleKeys.length === 0) {
                return html;
            }

            html += `<div class="tool-grid">`;
            for (const key of visibleKeys) {
                html += buildToolButtonHtml(key);
            }
            html += `</div>`;
            return html;
        }

        function buildNumericalRewriteMenuHtml() {
            const choices = getPrescribedNumericalRewriteChoices();
            const math = text => {
                const expression = textToExpression(text);
                const katexText = ExplodedAlgebraRenderer.expressionToKatex(expression);
                return `<span data-rewrite-katex="${escapeHtml(katexText)}">${ExplodedAlgebraRenderer.expressionToCodeMarkup(expression)}</span>`;
            };
            const entries = choices.map(choice =>
                `<button type="button" data-action="chooseNumericalRewrite" data-value="${escapeHtml(choice)}">${math(choice)}</button>`).join("");
            const cancel = isDemoModeActive() ? "" : '<button type="button" data-action="done">Cancel</button>';
            return `<div class="numerical-rewrite-choices" role="group" aria-label="Choose a replacement">
                <div class="numerical-rewrite-menu-header"><p>Choose a replacement</p>${cancel}</div>
                <div class="numerical-rewrite-menu-list" tabindex="0">${entries}</div>
            </div>`;
        }

        function buildToolAreaHtml() {
            let html = "";

            if (!selection.node || uiState.stage === "postview") {
                return "";
            }

            if (!uiState.activeTool) {
                let menuHtml;
                if (isApplicableOnlyToolNotationMode()) {
                    menuHtml = buildApplicableToolListHtml();
                } else if (isIntentCategoryToolNotationMode()) {
                    menuHtml = buildIntentCategoryToolListHtml();
                } else {
                    menuHtml = buildToolCategoryMenuHtml();
                }
                return menuHtml;
            }

            if (uiState.stage === "numericalChoices") {
                return buildNumericalRewriteMenuHtml();
            }

            if (
                getAutoExecuteFunctionForTool(uiState.activeTool) &&
                uiState.stage === "preview"
            ) {
                return "";
            } else if (uiState.activeTool === "insertIdentity" && uiState.stage === "choosePosition") {
                html += `<div class="tool-grid">
                    <button data-action="insertIdentityOption" data-value="addZero:top">An additive identity may be introduced above the selected expression.</button>
                    <button data-action="insertIdentityOption" data-value="addZero:bottom">An additive identity may be introduced below the selected expression.</button>
                    <button data-action="insertIdentityOption" data-value="multiplyByOne:left">A multiplicative identity may be introduced on the left.</button>
                    <button data-action="insertIdentityOption" data-value="multiplyByOne:right">A multiplicative identity may be introduced on the right.</button>
                    ${canEliminateIdentities() && !isIntentCategoryToolNotationMode() ? '<button data-action="previewEliminateIdentities">An additive or multiplicative identity may be removed.</button>' : ''}
                </div>`;
            } else if (
                uiState.activeTool === "numericalEquivalence" &&
                uiState.stage === "input"
            ) {
                const numericalMode = getNumericalEquivalenceModeForSelection();
                const label = numericalMode === "expand"
                    ? "Enter an equivalent sum or product of whole numbers, such as 2+3+4 or 2*3*4."
                    : "Enter the equivalent whole number for the selected sum or product. Level 1 uses n-ary sums and products of whole numbers.";
                html += `<input class="number-input input-box" aria-label="${escapeHtml(label)}" value="${escapeHtml(uiState.inputText)}">`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;
            } else if (
                isStructuredNumericalTool(uiState.activeTool) &&
                uiState.stage === "input"
            ) {
                const label = getStructuredNumericalToolInputLabel(uiState.activeTool);
                html += `<input class="number-input input-box" aria-label="${escapeHtml(label)}" value="${escapeHtml(uiState.inputText)}">`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;
            } else if (
                (uiState.activeTool === "factorNumber" || uiState.activeTool === "writeNumberAsSum") &&
                uiState.stage === "input"
            ) {
                const label = uiState.activeTool === "factorNumber"
                    ? "Enter factors separated by spaces, commas, x, or *"
                    : "Enter addends separated by spaces, commas, or +";
                html += `<input class="number-input input-box" aria-label="${escapeHtml(label)}" value="${escapeHtml(uiState.inputText)}">`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button></div>`;
            } else if (
                uiState.activeTool === "evaluate" &&
                uiState.stage === "input"
            ) {
                const label = "Enter the value of the selected sum or product. Evaluation level 1 allows only addition or multiplication of non-negative whole numbers, not mixed product-sum expressions. Keep trying until correct, or exit.";
                html += `<input class="number-input input-box" aria-label="${escapeHtml(label)}" value="${escapeHtml(uiState.inputText)}">`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;
            } else if (
                uiState.activeTool === "cancelOpposites" &&
                uiState.stage === "input"
            ) {
                html += `<textarea class="number-input input-box" aria-label="Replacement expression" rows="3">${escapeHtml(uiState.inputText)}</textarea>`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;

            } else if (
                isExpressionBuilderTool(uiState.activeTool) &&
                uiState.stage === "builder"
            ) {
                html += buildExpressionBuilderHtml();
            } else if (
                uiState.activeTool === "replaceOneWithInverseProduct" &&
                uiState.stage === "input"
            ) {
                html += `<textarea class="number-input input-box" aria-label="Replacement expression" rows="3">${escapeHtml(uiState.inputText)}</textarea>`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;
            } else if (
                uiState.activeTool === "insertZeroProduct" &&
                uiState.stage === "input"
            ) {
                html += `<textarea class="number-input input-box" aria-label="Replacement expression" rows="3">${escapeHtml(uiState.inputText)}</textarea>`;
                html += `<div class="tool-row"><button data-action="execute">Execute</button><button data-action="done">Exit</button></div>`;
            } else if (
                (uiState.activeTool === "commute" || uiState.activeTool === "commuteTerms" || uiState.activeTool === "commuteFactors") &&
                uiState.stage === "preview"
            ) {
                // Three-or-more-item commute is performed directly on the
                // colored expression; it does not need a bottom prompt or
                // action buttons competing with the expression workspace.
                return "";
            } else if (
                (uiState.activeTool === "commuteFirstToLast" || uiState.activeTool === "commuteLastToFirst") &&
                uiState.stage === "preview"
            ) {
                html += `<div class="tool-row"><button data-action="done">Exit</button></div>`;
            }

            return html;
        }

        function markToolButtonNotApplicable(button) {
            button.classList.add("tool-not-applicable");
            if (!button.matches("[data-rule-category]")) {
                button.setAttribute("title", "This rule does not apply to the selected expression.");
            }
        }

        function isDirectRuleButtonApplicable(button, toolName) {
            return isToolActuallyApplicable(toolName);
        }

        function resolveContextualRulePair(pairName) {
            if (hidesNegativeOneAndInverses() && ["inverse", "double-inverse", "additive-inverse", "multiplicative-inverse"].includes(pairName)) return null;
            if (pairName === "inverse") {
                if (canFactorProductOfInverses()) {
                    return { toolName: "factorProductOfInverses", label: "Combine inverses" };
                }
                if (canDistributeInverseOverProduct()) {
                    return { toolName: "distributeInverseOverProduct", label: "Separate inverse" };
                }
                return null;
            }

            if (pairName === "distribute-left") {
                const factorData = getFactoringData("left");
                if (factorData && factorData.commonCount > 0) {
                    return { toolName: "factorLeft", label: "Factor from the left" };
                }
                if (getDistributionData("left")) {
                    return { toolName: "distributeLeftToRight", label: "Distribute from the left" };
                }
                return null;
            }

            if (pairName === "distribute-right") {
                const factorData = getFactoringData("right");
                if (factorData && factorData.commonCount > 0) {
                    return { toolName: "factorRight", label: "Factor from the right" };
                }
                if (getDistributionData("right")) {
                    return { toolName: "distributeRightToLeft", label: "Distribute from the right" };
                }
                return null;
            }

            if (pairName === "additive-identity") {
                const identityData = getIdentityEliminationData();
                if (identityData && identityData.kind === "sum") {
                    return { toolName: "eliminateIdentities", label: "Remove additive identity" };
                }
                return canInsertIdentity()
                    ? { toolName: "insertIdentityAddZeroBottom", label: "Introduce additive identity" }
                    : null;
            }

            if (pairName === "multiplicative-identity") {
                const identityData = getIdentityEliminationData();
                if (identityData && identityData.kind === "prod") {
                    return { toolName: "eliminateIdentities", label: "Remove multiplicative identity" };
                }
                return canInsertIdentity()
                    ? { toolName: "insertIdentityMultiplyByOneRight", label: "Introduce multiplicative identity" }
                    : null;
            }

            if (pairName === "double-inverse") {
                if (canEliminateDoubleInverse()) {
                    return { toolName: "eliminateDoubleInverse", label: "Cancel double inverse" };
                }
                return canInsertDoubleInverse()
                    ? { toolName: "insertDoubleInverse", label: "Introduce double inverse" }
                    : null;
            }

            if (!compilingMoves) return null;

            if (pairName === "additive-inverse") {
                if (getCancelOppositesData()) {
                    return { toolName: "cancelOpposites", label: "Cancel additive inverses" };
                }
                return canReplaceZeroWithOppositeSum()
                    ? { toolName: "cancelOpposites", label: "Introduce additive inverses" }
                    : null;
            }

            if (pairName === "multiplicative-inverse") {
                if (canCancelProductWithInverse()) {
                    return { toolName: "cancelProductWithInverse", label: "Cancel multiplicative inverses" };
                }
                return canReplaceOneWithInverseProduct()
                    ? { toolName: "replaceOneWithInverseProduct", label: "Introduce multiplicative inverses" }
                    : null;
            }

            if (pairName === "zero-product") {
                if (canZeroProduct()) {
                    return { toolName: "zeroProduct", label: "Cancel zero product" };
                }
                return canInsertZeroProduct()
                    ? { toolName: "insertZeroProductRight", label: "Introduce zero product" }
                    : null;
            }

            return null;
        }

        function resolveContextualCommuteTool(toolName = "") {
            if (!selection.node || !canCommuteRotate()) {
                return null;
            }
            if (selection.node.type === "sum" && (!toolName || toolName === "commuteTerms")) {
                return { toolName: "commuteTerms", label: "Commute addition" };
            }
            if (selection.node.type === "prod" && (!toolName || toolName === "commuteFactors")) {
                return { toolName: "commuteFactors", label: "Commute multiplication" };
            }
            return null;
        }

        function resolveContextualManualRewriteAction() {
            return canNumericalRewrite()
                ? { toolName: "numericalRewrite", label: MANUAL_REWRITE_LABEL }
                : null;
        }

        function cancelWorkspaceRewritePreview() {
            workspaceRewritePreview?.cancel();
        }

        function attachManualRewriteButtonListeners(button) {
            if (getCurrentLevel()?.playbackData?.r[numericalRewriteIndex]) {
                button.setAttribute("aria-description", "Press and hold to preview the post card. Release to restore the pre card. A quick press applies an available rewrite to the selection.");
            }
            let press = null;
            let suppressClick = false;
            const finish = (cancelled = false) => {
                if (!press) return false;
                // Preview starts immediately; a held press consumes the release
                // click while an ordinary tap keeps its existing action.
                const consumed = cancelled || performance.now() - press.startedAt >= 350;
                if (workspaceRewritePreview === press) workspaceRewritePreview = null;
                suppressClick ||= consumed;
                press = null;
                positionNextWorkspaceRewrite();
                return consumed;
            };
            const begin = input => {
                if (press || workspaceRewriteFlight || uiState.stage !== "idle" || !workspaceRewriteLists?.cards[numericalRewriteIndex]) return false;
                cancelWorkspaceRewritePreview();
                suppressClick = false;
                press = { ...input, index: numericalRewriteIndex, active: true, startedAt: performance.now(), cancel: () => finish(true) };
                workspaceRewritePreview = press;
                positionNextWorkspaceRewrite();
                return true;
            };
            button.addEventListener("pointerdown", event => {
                if (event.button !== 0) return;
                if (begin({ pointerId: event.pointerId })) button.setPointerCapture(event.pointerId);
            });
            for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
                button.addEventListener(type, event => {
                    if (press?.pointerId === event.pointerId) finish(type !== "pointerup");
                });
            }
            button.addEventListener("contextmenu", event => {
                if (press || workspaceRewriteLists?.cards[numericalRewriteIndex]) event.preventDefault();
            });
            button.addEventListener("keydown", event => {
                if (![" ", "Enter"].includes(event.key)) return;
                if (press?.key === event.key || begin({ key: event.key })) event.preventDefault();
            });
            button.addEventListener("keyup", event => {
                if (press?.key !== event.key) return;
                event.preventDefault();
                if (!finish()) button.click();
            });
            button.addEventListener("blur", () => finish(true));
            button.addEventListener("click", event => {
                if (suppressClick || press) {
                    suppressClick = false;
                    event.preventDefault();
                    return;
                }
                const resolved = resolveContextualManualRewriteAction();
                if (!resolved || !isDemoToolAllowed(resolved.toolName)) {
                    if (!isDemoModeActive() && selection.node) markToolButtonNotApplicable(button);
                    return;
                }
                activateTool(resolved.toolName);
            });
        }

        function refreshContextualRuleButtons(container) {
            if (!container) {
                return;
            }
            container.querySelectorAll("button[data-contextual-rule-pair]").forEach(button => {
                const resolved = resolveContextualRulePair(button.dataset.contextualRulePair);
                const label = resolved ? resolved.label : button.dataset.contextualRuleLabel;
                button.setAttribute("aria-label", label);
                button.setAttribute("title", resolved ? label : `${label} — not applicable to this selection`);
                if (resolved) {
                    button.dataset.resolvedTool = resolved.toolName;
                } else {
                    delete button.dataset.resolvedTool;
                }
            });

            container.querySelectorAll("button[data-contextual-commute]").forEach(button => {
                const toolName = button.dataset.contextualCommute;
                const resolved = resolveContextualCommuteTool(toolName);
                const label = toolName === "commuteTerms" ? "Commute addition" : "Commute multiplication";
                button.setAttribute("aria-label", label);
                button.setAttribute("title", resolved ? label : `${label} — not applicable to this selection`);
                if (resolved) {
                    button.dataset.resolvedTool = resolved.toolName;
                } else {
                    delete button.dataset.resolvedTool;
                }
            });

            const manualRewriteButton = container.querySelector("button[data-contextual-manual-rewrite]");
            if (manualRewriteButton) {
                const resolved = resolveContextualManualRewriteAction();
                manualRewriteButton.setAttribute("title", resolved ? resolved.label : `${MANUAL_REWRITE_LABEL} — not applicable to this selection`);
                if (resolved) {
                    manualRewriteButton.dataset.resolvedTool = resolved.toolName;
                } else {
                    delete manualRewriteButton.dataset.resolvedTool;
                }
            }
        }

        function performBuilderAction(action, value = "") {
            // The existing Undo control also demonstrates a recorded cancellation.
            if (["undo", "undoBackspace"].includes(action) && getCurrentDemoStep()?.type === "builder" &&
                getCurrentDemoStep().action === "cancel") action = "cancel";
            if (["undo", "undoBackspace"].includes(action) && isDemoModeActive() && !restoringGuidedUndo && getCurrentDemoStep()?.action !== action) {
                return undoGuidedAction();
            }
            if (!uiState.expressionBuilder || uiState.stage !== "builder") {
                return false;
            }
            if (!isDemoBuilderActionAllowed(action, value)) {
                return false;
            }

            const legacyExplicitOperation = getCurrentDemoStep()?.legacyExplicitOperation === true;
            const builderAtStart = uiState.expressionBuilder;
            const tool = builderAtStart.tool || uiState.activeTool;
            if ((action === "value" || action === "cycleVariable") && !builderAllowsVariables(tool)) return false;
            if (action === "negativeOne" && !builderAllowsNegativeOne(tool)) return false;
            const operation = action === "enterInverse" ? "inv"
                : action === "pendingOperation" || action === "operation" ? value : null;
            if (operation && !getBuilderOperationTypes(tool).includes(operation)) return false;
            const undoPoint = captureGuidedUndoPoint();
            const beforeExpression = isIntegratedExpressionBuilder(builderAtStart) && builderAtStart.mainRoot
                ? expressionToFullyParenthesizedText(builderAtStart.mainRoot)
                : getExpressionTextForTrace();
            uiState.message = "";
            let result = true;
            if (action === "cycleVariable") {
                const current = getDirectBuilderCurrentNode(builderAtStart);
                if (current?.type !== "value" || !BUILDER_VARIABLES.includes(current.value) || !BUILDER_VARIABLES.includes(value)) {
                    return false;
                }
                pushExpressionBuilderUndoState();
                setDirectBuilderCurrentValue(builderAtStart, value);
                refreshExpressionBuilderPreview();
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "digit") {
                result = appendIntegratedBuilderDigit(value);
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "negativeOne") {
                result = enterIntegratedBuilderValue("-1");
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "value") {
                result = BUILDER_VARIABLES.includes(value) || builderAtStart.extraValues?.includes(value)
                    ? enterIntegratedBuilderValue(value)
                    : false;
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "pendingOperation") {
                result = insertIntegratedBuilderOperation(value);
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "enterInverse") {
                result = enterIntegratedBuilderInverse();
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "moveUpOperation") {
                result = moveIntegratedBuilderOperationUp();
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "exitInverse") {
                // Preserve playback of solution recordings made with the
                // archived flow-version-three builder.
                result = exitIntegratedBuilderInverse();
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "groupOperator") {
                result = groupIntegratedBuilderOperator(value);
            } else if (isIntegratedExpressionBuilder(builderAtStart) && action === "undo") {
                result = undoExpressionBuilderStep();
            } else if (action === "digit") {
                result = appendBuilderDigit(value);
            } else if (action === "negativeOne") {
                result = enterBuilderValue("-1", true);
            } else if (action === "value") {
                result = enterBuilderValue(value, true);
            } else if (action === "operation") {
                result = insertBuilderOperation(value);
            } else if (action === "next") {
                result = moveBuilderNext();
            } else if (action === "undoBackspace") {
                result = undoExpressionBuilderStep();
            } else if (action === "submit") {
                result = submitExpressionBuilder();
            } else if (action === "cancel") {
                result = cancelExpressionBuilder();
            } else {
                return false;
            }

            if (result === false) {
                return false;
            }
            recordSessionStep({ type: "builder", action, ...(value && { value }), flowVersion: builderAtStart.flowVersion,
                ...(action === "submit" && { resultExpression: getExpressionTextForTrace() }),
                ...(builderAtStart.tool === "numericalRewrite" && builderAtStart.completedNumericalRewrite && { numericalRewrite: builderAtStart.completedNumericalRewrite })
            }, builderAtStart.tool === "studentInitial" ? "building" : "solution");
            if (builderAtStart.tool === "studentInitial") {
                if (action !== "submit") {
                    if (builderAtStart.initialActions) {
                        if (action === "undo") {
                            builderAtStart.initialActions.pop();
                        } else {
                            builderAtStart.initialActions.push({ type: "builder", action, ...(value && { value }) });
                        }
                    }
                    if (!legacyExplicitOperation) advanceDemoStep();
                }
            } else {
                if (action !== "undo" && action !== "undoBackspace") {
                    recordBuilderForSolution(action, value, beforeExpression, builderAtStart.flowVersion || null, builderAtStart.completedNumericalRewrite);
                }
                // Submit completes the mathematical rewrite before this input
                // action is appended. Keep the stable state's recorder cursor
                // aligned so a later undo-without-history preserves the Submit
                // needed to replay this surviving Expression Builder rewrite.
                const builderCompleted = !uiState.expressionBuilder;
                if ((action === "submit" || builderCompleted) && stableExpressionState && solutionRecorder) {
                    stableExpressionState.recorderActionCount = solutionRecorder.actions.length;
                    stableExpressionState.recorderDemoStepCount = solutionRecorder.demoSteps.length;
                }
                if (!legacyExplicitOperation) advanceDemoStep();
            }
            rememberGuidedUndoPoint(undoPoint);
            return true;
        }

        function handleExpressionBuilderKeydown(event) {
            if (!uiState.expressionBuilder || uiState.stage !== "builder") {
                return false;
            }
            const panel = builderKeypadPanel;
            if (!panel) {
                return false;
            }
            const target = event.target;
            if (target && typeof target.matches === "function" && (target.matches("input, textarea, select") || target.isContentEditable)) {
                return false;
            }

            const builder = uiState.expressionBuilder;
            const integrated = isIntegratedExpressionBuilder(builder);
            let action = "";
            let value = "";
            if (/^[0-9]$/.test(event.key)) {
                action = "digit";
                value = event.key;
            } else if (event.key === "+") {
                action = integrated ? "pendingOperation" : "operation";
                value = "sum";
            } else if (event.key === "*") {
                action = integrated ? "pendingOperation" : "operation";
                value = "prod";
            } else if (event.key === "/") {
                action = integrated ? "enterInverse" : "operation";
                value = integrated ? "" : "inv";
            } else if (event.key === "-") {
                action = "negativeOne";
            } else if (event.key === "Enter") {
                action = "submit";
            } else if (event.key === "ArrowRight" && !integrated) {
                action = "next";
            } else if (event.key === "Backspace" || event.key === "Delete" ||
                ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "z")) {
                action = integrated ? "undo" : "undoBackspace";
            } else if (event.key === "Escape") {
                action = "cancel";
            } else if (!event.ctrlKey && !event.metaKey && !event.altKey && BUILDER_VARIABLES.includes(event.key.toLowerCase())) {
                action = "value";
                value = event.key.toLowerCase();
            } else {
                return false;
            }

            const selector = value
                ? `[data-builder-action="${action}"][data-value="${value}"]`
                : `[data-builder-action="${action}"]`;
            if (action === "cancel") {
                event.preventDefault();
                performBuilderAction("cancel");
                return true;
            }
            if (action === "value" && !builderVariableButton.disabled) {
                event.preventDefault();
                return performBuilderAction(action, value);
            }
            const matchingButton = action === "undo" || action === "undoBackspace"
                ? workspaceToolbar?.querySelector('button[data-workspace-action="undoExpression"]')
                : panel.querySelector(selector);
            if (!matchingButton || matchingButton.disabled) {
                return false;
            }

            event.preventDefault();
            performBuilderAction(action, value);
            return true;
        }

        function attachToolListeners(container) {
            refreshContextualRuleButtons(container);

            container.querySelectorAll("button[data-contextual-commute]").forEach(button => {
                button.addEventListener("click", () => {
                    const resolved = resolveContextualCommuteTool(button.dataset.contextualCommute);
                    if (!resolved || !isDemoToolAllowed(resolved.toolName)) {
                        if (!isDemoModeActive()) {
                            markToolButtonNotApplicable(button);
                        }
                        return;
                    }
                    activateTool(resolved.toolName);
                });
            });

            const manualRewriteButton = container.querySelector("button[data-contextual-manual-rewrite]");
            if (manualRewriteButton) {
                attachManualRewriteButtonListeners(manualRewriteButton);
            }

            container.querySelectorAll("button[data-contextual-rule-pair]").forEach(button => {
                button.addEventListener("click", () => {
                    const resolved = resolveContextualRulePair(button.dataset.contextualRulePair);
                    if (!resolved || !isDemoToolAllowed(resolved.toolName)) {
                        if (!isDemoModeActive()) {
                            markToolButtonNotApplicable(button);
                        }
                        return;
                    }
                    activateTool(resolved.toolName);
                });
            });

            container.querySelectorAll("button[data-rule-category]").forEach(btn => {
                btn.addEventListener("click", () => {
                    const categoryId = btn.dataset.ruleCategory;
                    let applicableTools = getApplicableIntentCategoryTools(categoryId);
                    if (isDemoModeActive()) {
                        applicableTools = applicableTools.filter(isDemoToolAllowed);
                    }
                    if (activeToolOptionAnchor && activeToolOptionAnchor !== btn) {
                        hideToolOptionMenu();
                    }
                    if (applicableTools.length === 0) {
                        markToolButtonNotApplicable(btn);
                        return;
                    }
                    if (applicableTools.length === 1) {
                        hideToolOptionMenu();
                        const toolName = applicableTools[0];
                        activateTool(toolName);
                        return;
                    }
                    if (activeToolOptionAnchor === btn && !toolOptionMenu.classList.contains("hidden")) {
                        hideToolOptionMenu();
                        return;
                    }
                    showToolOptionMenu(btn, categoryId, applicableTools);
                });
            });

            container.querySelectorAll("[data-builder-action]").forEach(button => {
                button.addEventListener("click", () => {
                    const action = button.dataset.builderAction;
                    const value = button.dataset.value || "";
                    performBuilderAction(action, value);
                });
            });

            container.querySelectorAll("input[name='toolMode']").forEach(input => {
                input.addEventListener("change", () => {
                    if (!input.checked) {
                        return;
                    }
                    if (isDemoModeActive()) {
                        renderToolArea();
                        return;
                    }
                    uiState.toolMode = input.value === TOOL_MODES.inverse
                        ? TOOL_MODES.inverse
                        : TOOL_MODES.plain;
                    renderToolArea();
                    refreshStatus();
                    drawExpression();
                });
            });

            container.querySelectorAll("button[data-tool-category]").forEach(btn => {
                btn.addEventListener("click", () => {
                    if (isDemoModeActive()) {
                        return;
                    }
                    uiState.activeToolCategory = btn.dataset.toolCategory;
                    renderToolArea();
                    refreshStatus();
                    drawExpression();
                });
            });

            container.querySelectorAll("button[data-tool]").forEach(btn => {
                btn.addEventListener("click", () => {
                    const toolName = btn.dataset.tool;
                    if (!isDemoToolAllowed(toolName)) {
                        return;
                    }
                    if (!isDirectRuleButtonApplicable(btn, toolName)) {
                        if (!isDemoModeActive() && !isApplicableOnlyToolNotationMode()) {
                            markToolButtonNotApplicable(btn);
                        }
                        return;
                    }
                    activateTool(toolName);
                });
            });

            container.querySelectorAll("button[data-action]").forEach(btn => {
                btn.addEventListener("click", () => {
                    const action = btn.dataset.action;
                    const value = btn.dataset.value || null;
                    if (!isDemoActionAllowed(action, value)) {
                        return;
                    }
                    if (action === "chooseNumericalRewrite") {
                        applyPrescribedNumericalRewrite(value);
                        return;
                    }
                    const undoPoint = captureGuidedUndoPoint();
                    const beforeExpression = getExpressionTextForTrace();
                    recordActionForSolution(action, value, beforeExpression);
                    advanceDemoStep();
                    handleToolAction(action, value);
                    rememberGuidedUndoPoint(undoPoint);
                });
            });
        }

        function attachInputListeners(container = document) {
            container.querySelectorAll(".number-input").forEach(input => {
                input.addEventListener("input", () => {
                    uiState.inputText = input.value;
                });

                input.addEventListener("keydown", e => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        handleToolAction("execute", null);
                    }
                });
            });

            const visibleInput = container.querySelector(".number-input");
            if (visibleInput) {
                visibleInput.focus();
                visibleInput.setSelectionRange(visibleInput.value.length, visibleInput.value.length);
            }

            const copyTextBox = container.querySelector(".copy-text-box");
            if (copyTextBox) {
                copyTextBox.focus();
                copyTextBox.setSelectionRange(0, copyTextBox.value.length);
            }
        }


        function showInactivePostSelectionPalette() {
            if (!mainActionPanel) {
                return;
            }
            mainActionPanel.innerHTML = `<div class="panel-tool-menu">${buildIntentCategoryMenuHtml()}</div>`;
            mainActionPanel.classList.remove("hidden");
            mainActionPanel.classList.add("preselection-action-preview");
            const canPreview = !!getCurrentLevel()?.playbackData?.r[numericalRewriteIndex];
            if (canPreview) mainActionPanel.removeAttribute("aria-disabled");
            else mainActionPanel.setAttribute("aria-disabled", "true");
            mainActionPanel.inert = !canPreview;
            mainActionPanel.querySelectorAll("button").forEach(button => {
                const previewPencil = canPreview && button.hasAttribute("data-contextual-manual-rewrite");
                button.disabled = !previewPencil;
                button.tabIndex = previewPencil ? 0 : -1;
                if (previewPencil) {
                    button.title = "Hold to preview the post card";
                    attachManualRewriteButtonListeners(button);
                }
            });
        }

        function clearInactivePostSelectionPalette() {
            if (!mainActionPanel) {
                return;
            }
            mainActionPanel.classList.remove("preselection-action-preview");
            mainActionPanel.removeAttribute("aria-disabled");
            mainActionPanel.inert = false;
        }

        function selectionContainsProductTerm() {
            if (!selection.node || selection.node.type !== "sum") {
                return false;
            }
            for (let i = selection.firstPart; i <= selection.lastPart; i++) {
                if (selection.node.args[i].type === "prod") {
                    return true;
                }
            }
            return false;
        }
        function syncGuidedShortcutPair() {
            const pair = isDemoModeActive() && getCurrentDemoStep()?.rewrite;
            if (!pair) return;
            const level = getCurrentLevel();
            if (JSON.stringify(level.playbackData.r[numericalRewriteIndex]) === JSON.stringify(pair)) return;
            level.playbackData.r[numericalRewriteIndex] = pair.slice();
            prescribedGuide = makePrescribedNumericalGuide(level);
            workspaceRewriteLists = null;
        }

        function renderToolArea() {
            if (compilingMoves) return;
            cancelWorkspaceRewritePreview();
            syncGuidedShortcutPair();
            // The old floating menu is intentionally kept in the document for
            // possible future restoration. Main-workspace and builder actions
            // use the dedicated controls panel at the bottom of the screen.
            hideFloatingMenu();
            hideToolOptionMenu();
            const builderActive = uiState.mode === "edit" && uiState.stage === "builder" && !!uiState.expressionBuilder;
            const integratedBuilder = builderActive && isIntegratedExpressionBuilder(uiState.expressionBuilder);
            const selectionActive = uiState.mode === "edit" && !!selection.node && !builderActive;
            const paletteModeChanged = document.body.classList.contains("expression-builder-active") !== builderActive;
            document.body.classList.toggle("expression-builder-active", builderActive);
            document.body.classList.toggle("builder-entry-mode", integratedBuilder);
            document.body.classList.toggle("replacement-builder-context", builderActive && isInContextReplacementBuilder());
            document.body.classList.remove("builder-grouping-mode", "builder-grouping-selection");
            document.body.classList.toggle("selection-active", selectionActive);
            if (builderActive) {
                renderLevelInfo(currentLevelIndex);
            }
            if (paletteModeChanged) layoutFloatingPalette();
            else applyResponsiveMainButtonSize();
            if (builderKeypadPanel) {
                builderKeypadPanel.classList.toggle("hidden", !builderActive);
            }
            if (builderInputRail) {
                builderInputRail.classList.toggle("hidden", !builderActive);
            }
            if (!builderActive && builderCommandPanel) {
                builderCommandPanel.replaceChildren();
            }
            if (mainActionPanel && builderActive) {
                clearInactivePostSelectionPalette();
                mainActionPanel.replaceChildren();
                mainActionPanel.classList.add("hidden");
            }
            renderBuilderVariableRail(builderActive);
            updateWorkspaceToolbar();
            requestAnimationFrame(updateSidePanelColumns);

            if (uiState.mode !== "edit") {
                document.body.classList.remove("tool-area-active");
                if (mainActionPanel) {
                    clearInactivePostSelectionPalette();
                    mainActionPanel.replaceChildren();
                    mainActionPanel.classList.add("hidden");
                }
                return;
            }

            applyDemoInputForCurrentStep();
            syncToolListToDemoStep();
            const html = integratedBuilder ? buildExpressionBuilderHtml() : buildToolAreaHtml();
            document.body.classList.toggle("tool-area-active", !!html);
            if (builderActive && builderCommandPanel) {
                builderCommandPanel.innerHTML = `<div class="panel-tool-menu">${html}</div>`;
                attachToolListeners(builderCommandPanel);
                applyDemoButtonHighlights(builderKeypadPanel || builderCommandPanel);
                applyDemoButtonHighlights(builderVariableRail);
                return;
            }
            if (!html) {
                if (mainActionPanel) {
                    const preSelectionActive = !builderActive && !selection.node && uiState.stage === "idle";
                    if (preSelectionActive) {
                        showInactivePostSelectionPalette();
                    } else {
                        clearInactivePostSelectionPalette();
                        mainActionPanel.replaceChildren();
                        mainActionPanel.classList.add("hidden");
                    }
                }
                if (isLeftPanelShowingToolMenu() || levelContent.querySelector(".builder-conventional-live") || !levelContent.innerHTML.trim()) {
                    renderLevelInfo(currentLevelIndex);
                }
                return;
            }

            if (!mainActionPanel) {
                return;
            }
            clearInactivePostSelectionPalette();
            if (isLeftPanelShowingToolMenu() || levelContent.querySelector(".builder-conventional-live") || !levelContent.innerHTML.trim()) {
                renderLevelInfo(currentLevelIndex);
            }
            mainActionPanel.innerHTML = `<div class="panel-tool-menu">${html}</div>`;
            mainActionPanel.classList.remove("hidden");
            if (window.katex) {
                mainActionPanel.querySelectorAll("[data-rewrite-katex]").forEach(math =>
                    katex.render(math.dataset.rewriteKatex, math, { throwOnError: false })
                );
            }
            attachToolListeners(mainActionPanel);
            applyDemoButtonHighlights(mainActionPanel);
            attachInputListeners(mainActionPanel);
        }

        function beginAutoPreviewThenExecute(executeFn) {
            if (compilingMoves) {
                executeFn();
                return;
            }
            hideFloatingMenu();
            drawExpression();

            if (uiState.previewTimerId !== null) {
                clearTimeout(uiState.previewTimerId);
            }

            uiState.previewTimerId = setTimeout(() => {
                uiState.previewTimerId = null;
                executeFn();
            }, SETTINGS.previewDurationMs);
        }

        function toolUsesTransformationAnimation(toolName) {
            return toolName === "commute" ||
                toolName === "commuteFirstToLast" ||
                toolName === "commuteLastToFirst" ||
                toolName === "commuteTerms" ||
                toolName === "commuteFactors" ||
                toolName === "distributeLeftToRight" ||
                toolName === "distributeRightToLeft" ||
                toolName === "factorLeft" ||
                toolName === "factorRight";
        }

        function getAutoExecuteFunctionForTool(toolName) {
            if (toolName === "commuteFirstToLast") {
                return applyCommuteFirstToLastWithPostview;
            }
            if (toolName === "commuteLastToFirst") {
                return applyCommuteLastToFirstWithPostview;
            }
            if (toolName === "eliminateDoubleInverse") {
                return applyEliminateDoubleInverse;
            }
            if (toolName === "insertDoubleInverse") {
                return applyInsertDoubleInverse;
            }
            if (toolName === "cancelProductWithInverse") {
                return applyCancelProductWithInverse;
            }
            if (toolName === "eliminateIdentities") {
                return applyIdentityElimination;
            }
            if (toolName === "cancelOpposites") {
                return getCancelOppositesData() ? applyCancelOpposites : null;
            }
            if (toolName === "doubleNegative") {
                return applyDoubleNegative;
            }
            if (toolName === "zeroProduct") {
                return applyZeroProduct;
            }
            if (isInverseRewriteTool(toolName)) {
                return () => applyInverseRewrite(toolName);
            }
            return null;
        }

        function activateTool(toolName) {
            if (workspaceRewriteFlight || uiState.commuteAnimation || uiState.simpleToolAnimation) return;
            if (hidesNegativeOneAndInverses() && !isToolAllowedInCurrentLevel(toolName)) return false;
            if (!isDemoToolAllowed(toolName)) return;
            const undoPoint = captureGuidedUndoPoint();
            if (prescribedRewritesEnabled) {
                const selected = cloneSelectedRangeNode();
                if (toolName === "numericalRewrite" && (exerciseMode === "have-some-rewrites-mode" || getCurrentDemoStep()?.rewrite)) {
                    if (compilingMoves) commitRestrictedNumericalRewrite(selected);
                    else playNextWorkspaceRewrite(selected);
                    return;
                }
            }

            const beforeExpression = getExpressionTextForTrace();
            recordCurrentSelectionForSolution();
            recordToolForSolution(toolName, beforeExpression);
            advanceDemoStep();
            beginTool(toolName);
            rememberGuidedUndoPoint(undoPoint);
        }

        function beginTool(toolName) {
            if (toolName === "insertIdentityAddZeroTop") {
                if (!canInsertIdentity()) {
                    return;
                }
                applyIdentityInsertion("addZero", "top");
                return;
            }
            if (toolName === "insertIdentityAddZeroBottom") {
                if (!canInsertIdentity()) {
                    return;
                }
                applyIdentityInsertion("addZero", "bottom");
                return;
            }
            if (toolName === "insertIdentityMultiplyByOneLeft") {
                if (!canInsertIdentity()) {
                    return;
                }
                applyIdentityInsertion("multiplyByOne", "left");
                return;
            }
            if (toolName === "insertIdentityMultiplyByOneRight") {
                if (!canInsertIdentity()) {
                    return;
                }
                applyIdentityInsertion("multiplyByOne", "right");
                return;
            }
            if (toolName === "insertZeroProductLeft" || toolName === "insertZeroProductRight") {
                if (!canInsertZeroProduct()) {
                    return;
                }
                uiState.activeTool = "insertZeroProduct";
                uiState.zeroProductOrientation = toolName === "insertZeroProductRight" ? "right" : "left";
                uiState.message = "";
                uiState.inputText = "";
                uiState.stage = "builder";
                beginExpressionBuilder("insertZeroProduct");
                renderToolArea();
                refreshStatus();
                drawExpression();
                return;
            }
            if (toolName === "reduceToZero") {
                if (canZeroProduct()) {
                    toolName = "zeroProduct";
                } else if (getCancelOppositesData()) {
                    toolName = "cancelOpposites";
                } else {
                    return;
                }
            }
            if (toolName === "reduceToOne") {
                if (canCancelProductWithInverse()) {
                    toolName = "cancelProductWithInverse";
                } else {
                    return;
                }
            }
            if (!isToolActuallyApplicable(toolName)) {
                return;
            }

            uiState.activeTool = toolName;
            uiState.message = "";
            uiState.inputText = "";
            uiState.chosenDirection = null;
            uiState.chosenIdentity = null;
            uiState.zeroProductOrientation = "left";
            uiState.commuteSelectedIndex = -1;
            uiState.commuteOrder = [];
            uiState.previewColors = null;

            if (isNumericalRewriteTool(toolName) && getCurrentDemoStep()?.action === "chooseNumericalRewrite") {
                uiState.stage = "numericalChoices";
            } else if (
                toolName === "commute" ||
                toolName === "commuteFirstToLast" ||
                toolName === "commuteLastToFirst" ||
                toolName === "commuteTerms" ||
                toolName === "commuteFactors" ||
                toolName === "distributeLeftToRight" ||
                toolName === "distributeRightToLeft" ||
                toolName === "factorLeft" ||
                toolName === "factorRight" ||
                toolName === "distributeInverseOverProduct" ||
                toolName === "factorProductOfInverses" ||
                isInverseRewriteTool(toolName)
            ) {
                uiState.stage = "preview";
            } else if (isStructuredNumericalTool(toolName)) {
                const numericalMode = getStructuredNumericalToolModeForSelection(toolName);
                if (numericalMode === "expand") {
                    uiState.stage = "builder";
                    beginExpressionBuilder(toolName);
                } else {
                    uiState.stage = "input";
                }
            } else if (toolName === "insertIdentity") {
                uiState.stage = "choosePosition";
            } else if (
                toolName === "eliminateIdentities" ||
                toolName === "eliminateDoubleInverse" ||
                toolName === "insertDoubleInverse" ||
                toolName === "cancelProductWithInverse" ||
                (toolName === "cancelOpposites" && getCancelOppositesData()) ||
                toolName === "doubleNegative" ||
                toolName === "zeroProduct"
            ) {
                uiState.stage = "preview";
            } else if (isExpressionBuilderTool(toolName)) {
                uiState.stage = "builder";
                beginExpressionBuilder(toolName);
            } else if (
                toolName === "factorNumber" ||
                toolName === "writeNumberAsSum" ||
                toolName === "evaluate" ||
                toolName === "numericalEquivalence"
            ) {
                uiState.stage = "input";
            } else {
                uiState.stage = "idle";
            }

            if (toolName === "distributeLeftToRight" || toolName === "distributeRightToLeft") {
                const data = toolName === "distributeLeftToRight"
                    ? getDistributionData("left")
                    : getDistributionData("right");
                uiState.previewColors = data ? getDistinctRandomColors(1 + data.sumNode.args.length) : null;
            } else if (toolName === "commute" || toolName === "commuteFirstToLast" || toolName === "commuteLastToFirst" || toolName === "commuteTerms" || toolName === "commuteFactors") {
                const partCount = selection.lastPart - selection.firstPart + 1;
                uiState.previewColors = getDistinctRandomColors(partCount);
            } else if (toolName === "factorLeft" || toolName === "factorRight") {
                const data = toolName === "factorLeft"
                    ? getFactoringData("left")
                    : getFactoringData("right");
                const termCount = selection.lastPart - selection.firstPart + 1;
                uiState.previewColors = data
                    ? getDistinctRandomColors(1 + termCount)
                    : null;
            }

            if (toolName === "distributeInverseOverProduct") {
                applyDistributeInverseOverProduct();
                return;
            }

            if (toolName === "factorProductOfInverses") {
                applyFactorProductOfInverses();
                return;
            }

            const immediateAutoExecuteFn = getAutoExecuteFunctionForTool(toolName);
            if (immediateAutoExecuteFn && !toolUsesTransformationAnimation(toolName)) {
                immediateAutoExecuteFn();
                return;
            }

            refreshStatus();
            if (toolName === "distributeLeftToRight") {
                beginDistributionAnimation("left", applyLeftDistribution);
                return;
            }

            if (toolName === "distributeRightToLeft") {
                beginDistributionAnimation("right", applyRightDistribution);
                return;
            }

            if (toolName === "factorLeft") {
                beginDistributionAnimation("left", animated => applyFactoring("left", animated), true);
                return;
            }

            if (toolName === "factorRight") {
                beginDistributionAnimation("right", animated => applyFactoring("right", animated), true);
                return;
            }

            const choosingCommute = toolName === "commute" || toolName === "commuteTerms" || toolName === "commuteFactors";
            if (choosingCommute && !compilingMoves) {
                beginCommuteAnimation();
                return;
            }

            drawExpression();

            if (choosingCommute && getSelectedSliceLength() === 2) {
                applyTwoItemCommuteWithPostview();
                return;
            }

            const autoExecuteFn = getAutoExecuteFunctionForTool(toolName);
            if (autoExecuteFn) {
                beginAutoPreviewThenExecute(autoExecuteFn);
                return;
            }

            renderToolArea();
        }

        function commitRestrictedNumericalRewrite(selected, options) {
            const rewrite = getMatchingPlaybackRewrite(selected);
            if (!rewrite) return false;
            const guidedPoint = captureGuidedUndoPoint();
            const value = rewrite.to;
            const beforeExpression = getExpressionTextForTrace();
            const from = expressionToFullyParenthesizedText(selected);
            recordCurrentSelectionForSolution();
            recordToolForSolution("numericalRewrite", beforeExpression);
            recordActionForSolution("chooseNumericalRewrite", value, beforeExpression);
            const action = solutionRecorder?.actions.at(-1);
            if (action) action.numericalRewrite = { from, to: value };
            const event = sessionRecording?.events.at(-1);
            if (!compilingMoves && !restoringGuidedUndo && event?.type === "action") event.numericalRewrite = { from, to: value };
            if (isDemoModeActive()) advanceDemoStep();
            numericalRewriteIndex++;
            replaceSelectedRange(textToExpression(value));
            finishOperation(options);
            rememberGuidedUndoPoint(guidedPoint);
            return true;
        }

        function applyPrescribedNumericalRewrite(value) {
            if (prescribedRewritesEnabled || !isDemoActionAllowed("chooseNumericalRewrite", value) ||
                !getPrescribedNumericalRewriteChoices().includes(value)) return;
            const undoPoint = captureGuidedUndoPoint();
            const from = expressionToFullyParenthesizedText(cloneSelectedRangeNode());
            recordActionForSolution("chooseNumericalRewrite", value, getExpressionTextForTrace());
            const completedAction = solutionRecorder?.actions.at(-1);
            if (completedAction) completedAction.numericalRewrite = { from, to: value };
            advanceDemoStep();
            replaceSelectedRangeWithAnimation(textToExpression(value));
            rememberGuidedUndoPoint(undoPoint);
        }

        function handleToolAction(action, value) {
            if (action === "backToIntentCategories") {
                uiState.activeToolCategory = null;
                renderToolArea();
                refreshStatus();
                drawExpression();
                return;
            }

            if (action === "backToToolCategories") {
                uiState.activeToolCategory = null;
                renderToolArea();
                refreshStatus();
                drawExpression();
                return;
            }

            if (action === "chooseIdentity") {
                uiState.chosenIdentity = value;
                uiState.stage = "choosePosition";
                renderToolArea();
                refreshStatus();
                drawExpression();
                return;
            }

            if (action === "choosePosition") {
                applyIdentityInsertion(uiState.chosenIdentity, value);
                return;
            }

            if (action === "insertIdentityOption") {
                const parts = String(value || "").split(":");
                if (parts.length === 2) {
                    uiState.chosenIdentity = parts[0];
                    applyIdentityInsertion(parts[0], parts[1]);
                }
                return;
            }

            if (action === "previewEliminateIdentities") {
                uiState.activeTool = "eliminateIdentities";
                uiState.message = "";
                applyIdentityElimination();
                return;
            }

            if (action === "done") {
                clearSelection();
                clearInteraction();
                renderLevelInfo(currentLevelIndex);
                refreshStatus();
                drawExpression();
                return;
            }

            if (action === "execute") {
                if (uiState.activeTool === "distributeLeftToRight") {
                    applyLeftDistribution();
                } else if (uiState.activeTool === "distributeRightToLeft") {
                    applyRightDistribution();
                } else if (uiState.activeTool === "factorLeft") {
                    applyFactoring("left");
                } else if (uiState.activeTool === "factorRight") {
                    applyFactoring("right");
                } else if (uiState.activeTool === "distributeInverseOverProduct") {
                    applyDistributeInverseOverProduct();
                } else if (uiState.activeTool === "factorProductOfInverses") {
                    applyFactorProductOfInverses();
                } else if (uiState.activeTool === "eliminateDoubleInverse") {
                    applyEliminateDoubleInverse();
                } else if (uiState.activeTool === "cancelProductWithInverse") {
                    applyCancelProductWithInverse();
                } else if (isInverseRewriteTool(uiState.activeTool)) {
                    applyInverseRewrite(uiState.activeTool);
                } else if (uiState.activeTool === "eliminateIdentities") {
                    applyIdentityElimination();
                } else if (uiState.activeTool === "factorNumber") {
                    applyFactorNumber();
                } else if (uiState.activeTool === "writeNumberAsSum") {
                    applyWriteNumberAsSum();
                } else if (uiState.activeTool === "evaluate") {
                    applyEvaluate();
                } else if (uiState.activeTool === "numericalEquivalence") {
                    applyNumericalEquivalence();
                } else if (isStructuredNumericalTool(uiState.activeTool)) {
                    applyStructuredNumericalInputTool(uiState.activeTool);
                } else if (uiState.activeTool === "cancelOpposites") {
                    applyCancelOpposites();
                } else if (uiState.activeTool === "doubleNegative") {
                    applyDoubleNegative();
                } else if (uiState.activeTool === "zeroProduct") {
                    applyZeroProduct();
                } else if (uiState.activeTool === "replaceOneWithInverseProduct") {
                    applyReplaceOneWithInverseProduct();
                } else if (uiState.activeTool === "insertZeroProduct") {
                    applyInsertZeroProduct();
                }
            }
        }

        function resetGuidedCelebration() {
            if (guidedCelebrationFrame !== null) cancelAnimationFrame(guidedCelebrationFrame);
            guidedCelebrationFrame = null;
            stopGuidedConfetti?.();
            stopGuidedConfetti = null;
            guidedCompletionCelebrated = false;
        }

        function isMinimalPlaybackComplete() {
            const level = getCurrentLevel();
            return !!level?.playbackData && !buildingStartingExpression && !uiState.expressionBuilder &&
                (!isDemoModeActive() || demoStepIndex === getCurrentDemoSteps().length) &&
                sameExpression(normalizeCloneForMatching(expressionRoot), normalizeCloneForMatching(textToExpression(level.playbackData.g)));
        }

        function maybeCelebrateGuidedCompletion() {
            if (compilingMoves || restoringGuidedUndo || guidedCompletionCelebrated || guidedCelebrationFrame !== null || !isMinimalPlaybackComplete()) return;
            guidedCelebrationFrame = requestAnimationFrame(() => {
                guidedCelebrationFrame = null;
                if (!isMinimalPlaybackComplete() || uiState.stage !== "idle" || uiState.activeTool) return;
                guidedCompletionCelebrated = true;
                stopGuidedConfetti = window.ExplodedAlgebraConfetti?.start();
            });
        }

        function refreshStatus() {
            if (compilingMoves) return;
            if (!workspaceRewriteFlight && !uiState.simpleToolAnimation) maybeCelebrateGuidedCompletion();
            if (isMinimalPlaybackComplete() && uiState.stage === "idle") {
                setStatus("Exercise complete. Use Reset to try it again.");
                return;
            }
            if (isDemoModeActive() && !getCurrentDemoStep() && uiState.stage !== "postview") {
                maybeCelebrateGuidedCompletion();
                setStatus("Guided replay complete. Use Reset to choose a mode and start again.");
                return;
            }
            if (uiState.stage === "postview" && uiState.postviewData) {
                if (uiState.postviewData.type === "distribution") {
                    setStatus("Distribution postview: the transformed expression is shown with the same colors as the preview.");
                } else if (uiState.postviewData.type === "factoring") {
                    setStatus("Factoring postview: the transformed expression is shown with the same colors as the preview.");
                } else {
                    setStatus("Showing transformed expression briefly.");
                }
                return;
            }

            if (isDemoModeActive() && getCurrentDemoStep()?.type === "undo") {
                setStatus("Use Undo to return to the previous expression.");
                return;
            }

            if (!selection.node) {
                setStatus("");
                return;
            }

            if (!uiState.activeTool) {
                setStatus(`Selected ${selection.node.type} part${getSelectedSliceLength() === 1 ? "" : "s"} ${selection.firstPart} through ${selection.lastPart}.`);
                return;
            }

            if (uiState.activeTool === "commute" || uiState.activeTool === "commuteTerms" || uiState.activeTool === "commuteFactors") {
                const chosenCount = Array.isArray(uiState.commuteOrder) ? uiState.commuteOrder.length : 0;
                const totalCount = getSelectedSliceLength();
                if (chosenCount === 0) {
                    setStatus(`Commute: click the ${selection.node.type === "sum" ? "terms" : "factors"} in the order you want them to appear.`);
                } else {
                    setStatus(`Commute: ${chosenCount} of ${totalCount} chosen. Continue clicking the remaining ${selection.node.type === "sum" ? "terms" : "factors"}.`);
                }
                return;
            }

            if (uiState.activeTool === "commuteFirstToLast") {
                setStatus("Commute preview: the first selected term or factor will move to the end of the selected group.");
                return;
            }

            if (uiState.activeTool === "commuteLastToFirst") {
                setStatus("Commute preview: the last selected term or factor will move to the beginning of the selected group.");
                return;
            }

            if (uiState.activeTool === "distributeLeftToRight") {
                setStatus("Distribution preview: the selected blue region has been partitioned into colored regions. One color marks the factor block on the left, and one color marks each term on the right. The transformation will be performed automatically.");
                return;
            }

            if (uiState.activeTool === "distributeRightToLeft") {
                setStatus("Distribution preview: the selected blue region has been partitioned into colored regions. One color marks the factor block on the right, and one color marks each term on the left. The transformation will be performed automatically.");
                return;
            }

            if (uiState.activeTool === "factorLeft") {
                setStatus("Factoring preview: the selected region has been partitioned into colored regions. The shared left-hand factor block uses one color across the selected terms, and each remainder region has its own color. The transformation will be performed automatically.");
                return;
            }

            if (uiState.activeTool === "factorRight") {
                setStatus("Factoring preview: the selected region has been partitioned into colored regions. The shared right-hand factor block uses one color across the selected terms, and each remainder region has its own color. The transformation will be performed automatically.");
                return;
            }

            if (uiState.activeTool === "distributeInverseOverProduct") {
                setStatus("Inverse-distribution preview: the inverse of a product will become the product of the individual inverses.");
                return;
            }

            if (uiState.activeTool === "factorProductOfInverses") {
                setStatus("Inverse-factoring preview: a product of inverses will become the inverse of the product.");
                return;
            }

            if (uiState.activeTool === "eliminateDoubleInverse") {
                setStatus("Double-inverse preview: the inverse of an inverse will become the original expression automatically.");
                return;
            }

            if (uiState.activeTool === "cancelProductWithInverse") {
                setStatus("Product-inverse preview: an expression times its inverse will become 1 automatically.");
                return;
            }

            if (isInverseRewriteTool(uiState.activeTool)) {
                setStatus("Inverse rewrite preview. The transformation will be performed automatically.");
                return;
            }

            if (uiState.activeTool === "insertIdentity") {
                setStatus("Choose the exact identity to introduce: add 0 above/below, multiply by 1 left/right, or introduce a double inverse around the selection.");
                return;
            }

            if (uiState.activeTool === "replaceOneWithInverseProduct") {
                setStatus("Use the on-screen buttons to build the expression. It will be mirrored inside the inverse.");
                return;
            }

            if (uiState.activeTool === "eliminateIdentities") {
                setStatus("Identity elimination preview: bold green shows all top-level removable identities in the selected sum or product. They will be removed automatically.");
                return;
            }

            if (uiState.activeTool === "factorNumber") {
                setStatus("Enter factors for the selected number, then click Execute.");
                return;
            }

            if (uiState.activeTool === "writeNumberAsSum") {
                setStatus("Enter addends for the selected number, then click Execute.");
                return;
            }

            if (uiState.activeTool === "evaluate") {
                setStatus("Enter the value of the selected expression. Evaluation level 1 allows numeric sums and numeric products. If it is wrong, keep trying, or click Exit.");
                return;
            }

            if (uiState.activeTool === "cancelOpposites") {
                setStatus("Cancel-opposites preview: bold green shows all top-level opposite pairs x and (-1)x. They will be replaced by 0 and normalized automatically.");
                return;
            }

            if (uiState.activeTool === "doubleNegative") {
                setStatus("Double-negative preview: bold green shows two top-level -1 factors. They will be replaced by 1 and normalized automatically.");
                return;
            }

            if (uiState.activeTool === "zeroProduct") {
                setStatus("Zero-product preview: bold green shows a top-level 0 factor. The selected product will become 0 automatically.");
                return;
            }

            if (uiState.activeTool === "insertZeroProduct") {
                setStatus("Enter an expression A. The selected 0 will become 0 · A.");
                return;
            }

            setStatus("");
        }

        function getClosestIndexWithinSelection(x, y) {
            if (!selection.node || !selection.node.args) {
                return -1;
            }

            let closestIndex = -1;
            let closestDistanceSquared = Infinity;
            let closestAxisDistance = Infinity;
            for (let i = selection.firstPart; i <= selection.lastPart; i++) {
                let left;
                let right;
                let top;
                let bottom;
                let axisDistance;
                if (selection.node.type === "sum") {
                    const term = selection.node.args[i];
                    left = selection.node.left();
                    right = selection.node.right();
                    top = term.top() - getSelectionMargin();
                    bottom = term.bottom() + getSelectionMargin();
                    axisDistance = Math.abs(y - (top + bottom) / 2);
                } else if (selection.node.type === "prod") {
                    const factor = selection.node.args[i];
                    left = factor.left() - getSelectionMargin();
                    right = factor.right() + getSelectionMargin();
                    top = selection.node.top();
                    bottom = selection.node.bottom();
                    axisDistance = Math.abs(x - (left + right) / 2);
                } else {
                    continue;
                }

                const horizontalDistance = x < left ? left - x : x > right ? x - right : 0;
                const verticalDistance = y < top ? top - y : y > bottom ? y - bottom : 0;
                const distanceSquared = horizontalDistance * horizontalDistance + verticalDistance * verticalDistance;
                if (
                    distanceSquared < closestDistanceSquared ||
                    (distanceSquared === closestDistanceSquared && axisDistance < closestAxisDistance)
                ) {
                    closestIndex = i;
                    closestDistanceSquared = distanceSquared;
                    closestAxisDistance = axisDistance;
                }
            }

            return closestIndex;
        }

        function releaseWorkspacePointer() {
            workspacePointerStart = null;
            document.body.classList.remove("workspace-panning");
        }

        function handleWorkspaceTap(event, start) {
            if (workspaceIntroduction) { finishWorkspaceIntroduction(); return; }
            if (workspaceRewriteFlight || uiState.simpleToolAnimation || uiState.mode !== "edit" || uiState.stage === "postview") {
                return;
            }
            const builder = uiState.stage === "builder" ? uiState.expressionBuilder : null;
            if (builder) {
                if (!isIntegratedExpressionBuilder(builder)) {
                    performBuilderAction("cancel");
                }
                return;
            }

            const { x, y } = workspaceClientPointToSvg(event.clientX, event.clientY);
            const rewrites = workspaceRewriteLists?.cards;
            const cardIndex = rewrites?.findIndex((card, index) => index === numericalRewriteIndex &&
                x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height) ?? -1;
            if (cardIndex >= 0) {
                if ((exerciseMode === "have-some-rewrites-mode" || cardIndex === numericalRewriteIndex) && uiState.stage === "idle" &&
                    !playNextWorkspaceRewrite(cloneSelectedRangeNode(), cardIndex)) {
                    setStatus("Select the part of the expression that matches the top card of the next rewrite.");
                }
                return;
            }
            const choosingCommuteOrder = selection.status === "yes" &&
                uiState.stage === "preview" &&
                ["commute", "commuteTerms", "commuteFactors"].includes(uiState.activeTool);
            const demoStep = isDemoModeActive() ? getCurrentDemoStep() : null;
            if (choosingCommuteOrder) {
                if (demoStep?.type === "tool") {
                    return;
                }
                const pressedPoint = workspaceClientPointToSvg(start.clientX, start.clientY);
                const animation = uiState.commuteAnimation;
                const pressedIndex = animation ? getCommutePartAt(animation, pressedPoint.x, pressedPoint.y)
                    : getClosestIndexWithinSelection(pressedPoint.x, pressedPoint.y);
                const releasedIndex = animation ? getCommutePartAt(animation, x, y) : getClosestIndexWithinSelection(x, y);
                if (releasedIndex >= 0 && releasedIndex === pressedIndex) {
                    recordCommutePermutationChoice(releasedIndex);
                }
                return;
            }
            if (selection.node && (!isDemoModeActive() || ["select", "clear"].includes(demoStep?.type)) &&
                (isPointInsideCurrentSelection(x, y) || !isPointInsideExpression(x, y))) {
                cancelCurrentWorkspaceSelection();
                return;
            }
            if (uiState.activeTool || (demoStep && (demoStep.type !== "select" || uiState.stage !== "idle"))) {
                return;
            }

            selectWorkspaceTarget(findNearestVisibleObject(x, y, start.pointerType));
        }

        function selectWorkspaceTarget(target) {
            if (workspaceIntroduction) { finishWorkspaceIntroduction(); if (rewriteMatchingRun) return false; }
            if (workspaceRewriteFlight || uiState.simpleToolAnimation || !target) return false;
            const step = getCurrentDemoStep();
            if (isDemoModeActive() && step?.type !== "select") return false;
            const undoPoint = captureGuidedUndoPoint();
            const selectionUndo = !compilingMoves || isDemoModeActive() ? captureSelectionUndoState() : null;
            if (!growSelectionToInclude(target)) {
                return false;
            }

            const matched = isDemoModeActive() && currentSelectionMatchesDemoStep();
            if (matched) {
                // Equivalent selectable representations cover the same region,
                // but tools need the recorded node/range to remain applicable.
                applySelectionTarget(findDemoSelectionTarget(step));
            }
            recordSessionStep({ type: "select", expression: expressionToFullyParenthesizedText(cloneSelectedRangeNode()),
                path: findPathToNode(expressionRoot, selection.node), firstPart: selection.firstPart, lastPart: selection.lastPart,
                clicks: [{ path: findPathToNode(expressionRoot, target.node), firstPart: target.firstPart, lastPart: target.lastPart }] });
            updateWorkspaceToolbar();
            clearInteraction();
            if (isDemoModeActive() && step?.type === "select") demoSelectionClickIndex++;
            if (matched) {
                advanceDemoStep();
            } else {
                refreshStatus();
                drawExpression();
                renderToolArea();
            }
            rememberGuidedUndoPoint(undoPoint);
            if (selectionUndo) rememberSelectionChangeForUndo(selectionUndo);
            return true;
        }

        function workspaceClientPointToSvg(clientX, clientY) {
            const screenMatrix = workspaceSvg.getScreenCTM && workspaceSvg.getScreenCTM();
            if (screenMatrix && workspaceSvg.createSVGPoint) {
                try {
                    const screenPoint = workspaceSvg.createSVGPoint();
                    screenPoint.x = clientX;
                    screenPoint.y = clientY;
                    const svgPoint = screenPoint.matrixTransform(screenMatrix.inverse());
                    if (Number.isFinite(svgPoint.x) && Number.isFinite(svgPoint.y)) {
                        return { x: svgPoint.x, y: svgPoint.y };
                    }
                } catch (error) {
                    // Fall back to the bounding-box conversion below if the
                    // browser cannot invert the SVG's current screen matrix.
                }
            }
            const rect = workspaceSvg.getBoundingClientRect();
            const viewBox = workspaceSvg.viewBox && workspaceSvg.viewBox.baseVal;
            const viewBoxX = viewBox ? viewBox.x : 0;
            const viewBoxY = viewBox ? viewBox.y : 0;
            const viewBoxWidth = viewBox && viewBox.width ? viewBox.width : getSvgWidth(workspaceSvg);
            const viewBoxHeight = viewBox && viewBox.height ? viewBox.height : getSvgHeight(workspaceSvg);
            return {
                x: viewBoxX + (clientX - rect.left) * (viewBoxWidth / Math.max(1, rect.width)),
                y: viewBoxY + (clientY - rect.top) * (viewBoxHeight / Math.max(1, rect.height))
            };
        }

        function isWorkspaceTap(event, start) {
            const tolerance = start.pointerType === "mouse" ? 6 : 12;
            return Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) <= tolerance;
        }

        function stopWorkspaceMomentum() {
            if (workspaceMomentumFrame !== null) {
                cancelAnimationFrame(workspaceMomentumFrame);
                workspaceMomentumFrame = null;
            }
        }

        function getWorkspaceGestureViewport() {
            return rewriteMatchingRun ? rewriteMatchingViewport : svgContainer;
        }

        function getWorkspaceGestureView() {
            return rewriteMatchingRun?.view ?? { x: workspacePanX, y: workspacePanY, zoom: workspaceZoom };
        }

        function setWorkspaceGestureView(x, y, zoom = getWorkspaceGestureView().zoom) {
            if (rewriteMatchingRun) {
                setRewriteMatchingView(x, y, zoom);
            } else {
                if (zoom !== workspaceZoom) {
                    workspaceZoom = zoom;
                    applyWorkspaceZoomSizing();
                }
                setWorkspacePan(x, y);
            }
        }

        function clearWorkspaceGesture() {
            stopWorkspaceMomentum();
            const viewport = getWorkspaceGestureViewport();
            const pointerIds = [...workspacePointers.keys()];
            workspacePointers.clear();
            workspacePinchStart = null;
            releaseWorkspacePointer();
            for (const pointerId of pointerIds) {
                if (viewport.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
            }
        }

        function startWorkspaceMomentum(samples, releasedAt) {
            if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
            const first = samples.find(sample => releasedAt - sample.time <= WORKSPACE_FLING_SAMPLE_MS);
            const last = samples.at(-1);
            if (!first || first.time >= last.time || releasedAt - last.time > WORKSPACE_FLING_RELEASE_MS) return;

            const duration = releasedAt - first.time;
            let velocityX = (last.x - first.x) / duration;
            let velocityY = (last.y - first.y) / duration;
            const speed = Math.hypot(velocityX, velocityY);
            if (speed < WORKSPACE_FLING_MIN_SPEED) return;
            const scale = Math.min(1, WORKSPACE_FLING_MAX_SPEED / speed);
            velocityX *= scale;
            velocityY *= scale;

            let previousTime = performance.now();
            const glide = time => {
                const decay = Math.exp(-Math.max(0, time - previousTime) / WORKSPACE_FLING_DECAY_MS);
                const distance = WORKSPACE_FLING_DECAY_MS * (1 - decay);
                previousTime = time;
                const view = getWorkspaceGestureView();
                const nextX = view.x + velocityX * distance;
                const nextY = view.y + velocityY * distance;
                setWorkspaceGestureView(nextX, nextY);
                // Stop on a clamped axis while allowing the other axis to coast.
                const { x, y } = getWorkspaceGestureView();
                velocityX = nextX === x ? velocityX * decay : 0;
                velocityY = nextY === y ? velocityY * decay : 0;
                workspaceMomentumFrame = Math.hypot(velocityX, velocityY) >= WORKSPACE_FLING_MIN_SPEED
                    ? requestAnimationFrame(glide) : null;
            };
            workspaceMomentumFrame = requestAnimationFrame(glide);
        }

        function updateWorkspacePan(event) {
            if (!workspacePointers.has(event.pointerId)) return;
            const pointer = workspacePointers.get(event.pointerId);
            pointer.time = event.timeStamp;
            pointer.clientX = event.clientX;
            pointer.clientY = event.clientY;
            if (workspacePinchStart) {
                const gesture = getWorkspacePinchGeometry();
                const start = workspacePinchStart;
                const zoom = Math.max(WORKSPACE_ZOOM_MIN, Math.min(WORKSPACE_ZOOM_MAX,
                    start.zoom * gesture.distance / start.distance));
                setWorkspaceGestureView(gesture.x - start.contentX * zoom,
                    gesture.y - start.contentY * zoom, zoom);
                return;
            }
            const start = workspacePointerStart;
            if (!start || event.pointerId !== start.pointerId || (!start.dragging && isWorkspaceTap(event, start))) {
                return;
            }

            // Once a gesture starts panning it stays a drag, even if the
            // pointer returns to where it started.
            start.dragging = true;
            document.body.classList.add("workspace-panning");
            setWorkspaceGestureView(
                start.panX + event.clientX - start.clientX,
                start.panY + event.clientY - start.clientY
            );
            const { x, y } = getWorkspaceGestureView();
            if (!rewriteMatchingRun && (x !== start.panX || y !== start.panY)) {
                workspaceViewManuallyPanned = true;
            }
            const samples = start.panSamples;
            const last = samples.at(-1);
            if (x !== last.x || y !== last.y) {
                while (samples.length && pointer.time - samples[0].time > WORKSPACE_FLING_SAMPLE_MS) {
                    samples.shift();
                }
                samples.push({ x, y, time: pointer.time });
            }
        }

        function getWorkspacePinchGeometry() {
            const [first, second] = workspacePointers.values();
            const bounds = getWorkspaceGestureViewport().getBoundingClientRect();
            return {
                x: (first.clientX + second.clientX) / 2 - bounds.left,
                y: (first.clientY + second.clientY) / 2 - bounds.top,
                distance: Math.max(1, Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY))
            };
        }

        function beginWorkspacePinch() {
            const gesture = getWorkspacePinchGeometry();
            const { x, y, zoom } = getWorkspaceGestureView();
            workspacePinchStart = {
                distance: gesture.distance,
                zoom,
                contentX: (gesture.x - x) / zoom,
                contentY: (gesture.y - y) / zoom
            };
            workspacePointerStart = null;
            if (!rewriteMatchingRun) workspaceViewManuallyPanned = true;
            document.body.classList.add("workspace-panning");
        }

        function startWorkspacePointer(pointer, tapBlocked) {
            const { x, y } = getWorkspaceGestureView();
            workspacePointerStart = {
                ...pointer,
                panX: x,
                panY: y,
                panSamples: [{ x, y, time: pointer.time }],
                dragging: false,
                tapBlocked
            };
        }

        function removeWorkspacePointer(event) {
            workspacePointers.delete(event.pointerId);
            workspacePinchStart = null;
            releaseWorkspacePointer();
            if (workspacePointers.size >= 2) {
                beginWorkspacePinch();
            } else if (workspacePointers.size === 1) {
                // Rebase the remaining finger at the current view so it can pan
                // smoothly, but never turn the end of a pinch into a selection.
                const remaining = workspacePointers.values().next().value;
                remaining.time = event.timeStamp;
                startWorkspacePointer(remaining, true);
            }
        }

        function finishWorkspacePointer(event) {
            if (!workspacePointers.has(event.pointerId)) return;
            const start = workspacePointerStart;
            const wasPinching = !!workspacePinchStart;
            updateWorkspacePan(event);
            removeWorkspacePointer(event);
            if (!wasPinching && start) {
                if (start.dragging) startWorkspaceMomentum(start.panSamples, event.timeStamp);
                else if (!start.tapBlocked) {
                    if (rewriteMatchingRun) {
                        const card = start.matchingCard;
                        const target = document.elementFromPoint(event.clientX, event.clientY);
                        if (card?.button.contains(target)) chooseRewriteMatchingCard(card, false);
                    } else {
                        handleWorkspaceTap(event, start);
                    }
                }
            }
        }

        function cancelWorkspacePointer(event) {
            if (workspacePointers.has(event.pointerId)) removeWorkspacePointer(event);
        }

        function handleWorkspaceWheel(event) {
            if (!currentExpressionRoot || !event.deltaY) return;
            event.preventDefault();
            if (workspaceIntroduction) return;
            if ((rewriteMatchingRun ? rewriteMatchingRun.busy : workspaceRewriteFlight) || workspacePointers.size > 0) return;
            stopWorkspaceMomentum();

            const viewport = getWorkspaceGestureViewport();
            const view = getWorkspaceGestureView();
            const pixelsPerUnit = event.deltaMode === 1 ? 16
                : event.deltaMode === 2 ? viewport.clientHeight : 1;
            const requestedZoom = view.zoom * WORKSPACE_ZOOM_STEP ** (-event.deltaY * pixelsPerUnit / 100);
            const zoom = Math.max(WORKSPACE_ZOOM_MIN, Math.min(WORKSPACE_ZOOM_MAX, requestedZoom));
            if (zoom === view.zoom) return;

            const bounds = viewport.getBoundingClientRect();
            const x = event.clientX - bounds.left;
            const y = event.clientY - bounds.top;
            const ratio = zoom / view.zoom;
            if (!rewriteMatchingRun) workspaceViewManuallyPanned = true;
            setWorkspaceGestureView(x - (x - view.x) * ratio, y - (y - view.y) * ratio, zoom);
        }

        workspaceSvg.addEventListener("keydown", event => {
            if (!event.target.matches(".workspace-rewrite-next") ||
                !["Enter", " "].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            playNextWorkspaceRewrite(cloneSelectedRangeNode(), Number(event.target.dataset.rewriteIndex));
        });
        workspaceSvg.addEventListener("click", event => {
            if (event.detail === 0 && event.target.closest(".workspace-rewrite-next")) {
                playNextWorkspaceRewrite(cloneSelectedRangeNode(), Number(event.target.closest(".workspace-rewrite-next").dataset.rewriteIndex));
            }
        });

        function beginWorkspacePointer(event) {
            if (workspaceIntroduction) return;
            if (!currentExpressionRoot || (rewriteMatchingRun
                ? rewriteMatchingRun.busy
                : workspaceRewriteFlight || (event.target !== svgContainer && !workspaceSvg.contains(event.target)))) {
                return;
            }
            if ((event.pointerType === "mouse" && event.button !== 0) ||
                (workspacePointers.size && (event.pointerType !== "touch" ||
                    [...workspacePointers.values()].some(pointer => pointer.pointerType !== "touch")))) {
                return;
            }
            const wasCoasting = workspaceMomentumFrame !== null;
            stopWorkspaceMomentum();
            const pointer = {
                pointerId: event.pointerId,
                clientX: event.clientX,
                clientY: event.clientY,
                time: event.timeStamp,
                pointerType: event.pointerType || "mouse",
                matchingCard: rewriteMatchingRun && rewriteMatchingCardsByButton.get(event.target.closest(".rewrite-matching-card"))
            };
            workspacePointers.set(event.pointerId, pointer);
            if (workspacePointers.size >= 2) beginWorkspacePinch();
            else startWorkspacePointer(pointer, wasCoasting || event.defaultPrevented);
            try {
                getWorkspaceGestureViewport().setPointerCapture(event.pointerId);
            } catch (error) {
                // The document listeners can still track the gesture.
            }
        }

        for (const viewport of [svgContainer, rewriteMatchingViewport]) {
            viewport.addEventListener("wheel", handleWorkspaceWheel, { passive: false });
            viewport.addEventListener("pointerdown", beginWorkspacePointer);
            viewport.addEventListener("lostpointercapture", cancelWorkspacePointer);
        }
        document.addEventListener("pointermove", updateWorkspacePan);
        document.addEventListener("pointerup", finishWorkspacePointer);
        document.addEventListener("pointercancel", cancelWorkspacePointer);
        document.addEventListener("pointerdown", event => {
            if (!getWorkspaceGestureViewport().contains(event.target)) stopWorkspaceMomentum();
        }, true);
        window.addEventListener("blur", stopWorkspaceMomentum);
        window.addEventListener("blur", cancelWorkspaceRewritePreview);
        window.addEventListener("resize", () => {
            if (rewriteMatchingRun) {
                const { x, y, zoom } = rewriteMatchingRun.view;
                setRewriteMatchingView(x, y, zoom);
            }
        });
        rewriteMatchingCards.addEventListener("focusin", event => {
            if (rewriteMatchingRun && !workspacePointers.size) revealRewriteMatchingCard(event.target);
        });

        document.addEventListener("pointerdown", e => {
            if (dismissWorkspaceError()) {
                e.preventDefault();
                if (e.target !== svgContainer && !workspaceSvg.contains(e.target)) {
                    e.stopImmediatePropagation();
                }
            }
        }, true);

        document.addEventListener("pointerdown", e => {
            if (floatingToolMenu.classList.contains("hidden")) {
                return;
            }

            if (floatingToolMenu.contains(e.target)) {
                return;
            }

            if (!selection.node) {
                hideFloatingMenu();
            }
        });
        let expressionRoot = null;
        currentExpressionRoot = null;
        window.addEventListener("load", scheduleResponsiveLayoutRecalculation);
}).catch(error => {
    console.error("Exploded Algebra could not start.", error);
    const target = document.getElementById("levelContent") || document.body;
    target.innerHTML = "";
    const message = document.createElement("div");
    message.className = "level-intro";
    message.textContent = `Exploded Algebra could not start: ${error && error.message ? error.message : String(error)}`;
    target.appendChild(message);
});

