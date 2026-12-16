/*
Shared Exploded Algebra SVG renderer.

This file contains only the expression data model, layout code, and SVG drawing code.
It is meant to be shared by the interactive Exploded Algebra tool and by static HTML pages such
as the story page. The interactive tool logic lives separately in exploded-algebra-tool.js.
*/

class ExprNode {
    static nextId = 1;

    constructor(type, args = [], value = null) {
        this.id = ExprNode.nextId++;
        this.type = type;
        this.args = args;
        this.value = value;
        this.layout = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            childBoxes: [],
            vLines: [],
            hLines: []
        };
    }

    isValue() {
        return this.type === "value";
    }

    left() { return this.layout.x; }
    right() { return this.layout.x + this.layout.width; }
    top() { return this.layout.y; }
    bottom() { return this.layout.y + this.layout.height; }
}

const SETTINGS = {
    padding: 15,
    flare: 7,
    marginX: 20,
    marginY: 20,
    textFont: "20px Verdana, Arial, Helvetica, sans-serif",
    expressionStrokeFill: "rgb(95,95,95)",
    expressionOutline: true,
    expressionOutlineColor: "#999999",
    expressionOutlinePadding: 16,
    selectionBlue: "rgb(80,140,255)",
    overlayAlpha: 0.25,
    previewDurationMs: 500,
    postviewDurationMs: 500,
    inverseFillColor: "black",
    inverseOperatorColor: "white",
    inverseDenominatorFill: "white",
    inverseDenominatorColor: "black",
    negativeUnitFillColor: "black",
    negativeUnitTextColor: "white",
    bufferSize: 16,
    sumGap: null,
    productGap: null,
    operatorThickness: 12,
    operationStyle: "bare",
    operationSize: "100",
    sumBeamStyle: "midline",
    sumBeamEdgeColor: "black",
    productBeamStyle: "midline",
    productBeamEdgeColor: "black",
    operationBarShading: "gradient-gray",
    builderPlaceholderWidth: null,
    builderPlaceholderHeight: null,
    builderOperationFill: "rgb(235, 235, 235)",
    debugSeparatorBounds: false, // Enable only when inspecting separator buffer alignment.
    debugComponentBounds: false,
    debugComponentStroke: "rgba(70, 145, 210, 0.28)",
    debugComponentStrokeSecondary: "rgba(70, 145, 210, 0.18)",
    debugComponentLineWidth: 1,
    debugComponentBuffer: 16
};

const SVG_NS = "http://www.w3.org/2000/svg";

function copySvgState(state) {
    return {
        strokeStyle: state.strokeStyle,
        fillStyle: state.fillStyle,
        lineWidth: state.lineWidth,
        globalAlpha: state.globalAlpha,
        font: state.font,
        textAlign: state.textAlign,
        textBaseline: state.textBaseline,
        lineDash: state.lineDash.slice()
    };
}

function parseFontSize(font) {
    const match = String(font || "").match(/(\d+(?:\.\d+)?)px/);
    return match ? Number(match[1]) : 16;
}


function scaleFont(font, scale) {
    const fontSize = parseFontSize(font);
    const scaledFontSize = Math.max(1, fontSize * scale);
    return String(font || "").replace(/(\d+(?:\.\d+)?)px/, `${scaledFontSize}px`);
}

function scaledSettings(baseSettings, scale, overrides = {}) {
    return Object.assign({}, baseSettings, {
        padding: baseSettings.padding * scale,
        flare: baseSettings.flare * scale,
        marginX: baseSettings.marginX * scale,
        marginY: baseSettings.marginY * scale,
        textFont: scaleFont(baseSettings.textFont, scale),
        bufferSize: (baseSettings.bufferSize || baseSettings.debugComponentBuffer || 16) * scale,
        sumGap: getOperationGap(baseSettings, "sum") * scale,
        productGap: getOperationGap(baseSettings, "prod") * scale,
        expressionOutlinePadding: getExpressionOutlinePadding(baseSettings) * scale,
        operatorThickness: (baseSettings.operatorThickness || baseSettings.flare * 2 || 12) * scale,
        debugComponentLineWidth: Math.max(0.5, (baseSettings.debugComponentLineWidth || 1) * scale),
        debugComponentBuffer: (baseSettings.bufferSize || baseSettings.debugComponentBuffer || 16) * scale
    }, overrides);
}

function getStructuralStrokeWidth(settings) {
    return Math.max(0.75, getOperatorThickness(settings) / 14);
}

function getOperatorCircleStrokeWidth(settings) {
    return Math.max(0.75, getOperatorThickness(settings) / 14);
}

function getOperatorIconStrokeWidth(settings) {
    return Math.max(1, getOperatorThickness(settings) * (2 / 14));
}

function getOperatorDotRadius(settings) {
    return Math.max(1.1, getOperatorThickness(settings) * (3 / 14));
}

function getOperatorThickness(settings) {
    return Math.max(4, settings.operatorThickness || settings.flare * 2 || 12);
}

function getOperatorHalfSize(settings) {
    return getOperatorThickness(settings) / 2;
}

function getInverseOuterPadding(settings) {
    return Math.max(getOperatorThickness(settings), getComponentGap(settings) * 0.75);
}

function getInverseDenominatorPaddingX(settings) {
    return Math.max(getOperatorThickness(settings) * 0.75, getComponentGap(settings) * 0.5);
}

function getInverseDenominatorPaddingY(settings) {
    return Math.max(getOperatorThickness(settings) * 0.4, getComponentGap(settings) * 0.3);
}

function getInverseNumeratorGap(settings) {
    return Math.max(getOperatorThickness(settings) * 0.4, getComponentGap(settings) * 0.4);
}

function getInverseBarGap(settings) {
    return Math.max(getOperatorThickness(settings) * 0.35, getComponentGap(settings) * 0.35);
}

function getInverseBarThickness(settings) {
    return Math.max(2, getOperatorThickness(settings) * 0.18);
}

function getInverseCornerRadius(settings) {
    return Math.max(2, getOperatorThickness(settings) * 0.45);
}

function getComponentGap(settings) {
    return settings.bufferSize || settings.debugComponentBuffer || 16;
}

function getOperationGap(settings, type) {
    const value = type === "sum" ? settings.sumGap : settings.productGap;
    return Number.isFinite(value) && value >= 0 ? value : getComponentGap(settings);
}

function getExpressionOutlinePadding(settings) {
    return Number.isFinite(settings.expressionOutlinePadding) && settings.expressionOutlinePadding >= 0
        ? settings.expressionOutlinePadding : getComponentGap(settings) / 2;
}

function drawExpressionOutlineToContext(root, drawingContext, settings) {
    if (!root || settings.expressionOutline === false) return;
    const padding = getExpressionOutlinePadding(settings);
    drawingContext.save();
    drawingContext.strokeStyle = settings.expressionOutlineColor || "#999999";
    drawingContext.lineWidth = getStructuralStrokeWidth(settings);
    drawingContext.setLineDash([]);
    drawingContext.strokeRect(root.left() - padding, root.top() - padding,
        root.layout.width + padding * 2, root.layout.height + padding * 2);
    drawingContext.restore();
}

function isNegativeUnit(node) {
    return !!node && node.type === "value" && String(node.value) === "-1";
}

function getNegativeUnitPadding(settings) {
    return Math.max(3, getOperatorThickness(settings) * 0.22);
}

function drawDebugComponentBounds(drawingContext, left, top, right, bottom, settings) {
    if (!settings.debugComponentBounds) {
        return;
    }
    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);
    const buffer = settings.bufferSize || settings.debugComponentBuffer || 0;
    drawingContext.save();
    drawingContext.strokeStyle = settings.debugComponentStroke || "rgba(70, 145, 210, 0.28)";
    drawingContext.lineWidth = settings.debugComponentLineWidth || 1;
    drawingContext.strokeRect(left, top, width, height);
    drawingContext.strokeStyle = settings.debugComponentStrokeSecondary || settings.debugComponentStroke || "rgba(70, 145, 210, 0.18)";
    drawingContext.strokeRect(left - buffer, top - buffer, width + buffer * 2, height + buffer * 2);
    drawingContext.restore();
}


function drawOperatorCircle(drawingContext, centerX, centerY, diameter, fillStyle, strokeStyle, lineWidth) {
    const radius = diameter / 2;
    drawingContext.save();
    drawingContext.fillStyle = fillStyle;
    drawingContext.strokeStyle = strokeStyle;
    drawingContext.lineWidth = lineWidth;
    drawingContext.beginPath();
    drawingContext.arc(centerX, centerY, radius, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.stroke();
    drawingContext.restore();
}

let nextSumBeamGradientId = 1;
let nextProductBeamGradientId = 1;

function getGradientWhiteOffsets(start, end, symbolWidth) {
    const halfFraction = Math.min(0.5, symbolWidth / Math.max(1, end - start) / 2);
    return [`${((0.5 - halfFraction) * 100).toFixed(6)}%`,
        `${((0.5 + halfFraction) * 100).toFixed(6)}%`];
}

function createProductBeamGradient(drawingContext, x, y1, y2, edgeColor, symbolWidth) {
    const gradientId = `oops-product-beam-gradient-${nextProductBeamGradientId++}`;
    const defs = document.createElementNS(SVG_NS, "defs");
    const gradient = document.createElementNS(SVG_NS, "linearGradient");
    gradient.setAttribute("id", gradientId);
    gradient.setAttribute("gradientUnits", "userSpaceOnUse");
    gradient.setAttribute("x1", String(x));
    gradient.setAttribute("y1", String(y1));
    gradient.setAttribute("x2", String(x));
    gradient.setAttribute("y2", String(y2));

    const [whiteStart, whiteEnd] = getGradientWhiteOffsets(y1, y2, symbolWidth);
    [
        ["0%", edgeColor],
        [whiteStart, "white"],
        [whiteEnd, "white"],
        ["100%", edgeColor]
    ].forEach(([offset, color]) => {
        const stop = document.createElementNS(SVG_NS, "stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        gradient.appendChild(stop);
    });

    defs.appendChild(gradient);
    drawingContext.appendSvgElement(defs);
    return `url(#${gradientId})`;
}

function createSumBeamGradient(drawingContext, x1, x2, y, edgeColor, symbolWidth) {
    const gradientId = `oops-sum-beam-gradient-${nextSumBeamGradientId++}`;
    const defs = document.createElementNS(SVG_NS, "defs");
    const gradient = document.createElementNS(SVG_NS, "linearGradient");
    gradient.setAttribute("id", gradientId);
    gradient.setAttribute("gradientUnits", "userSpaceOnUse");
    gradient.setAttribute("x1", String(x1));
    gradient.setAttribute("y1", String(y));
    gradient.setAttribute("x2", String(x2));
    gradient.setAttribute("y2", String(y));

    const [whiteStart, whiteEnd] = getGradientWhiteOffsets(x1, x2, symbolWidth);
    [
        ["0%", edgeColor],
        [whiteStart, "white"],
        [whiteEnd, "white"],
        ["100%", edgeColor]
    ].forEach(([offset, color]) => {
        const stop = document.createElementNS(SVG_NS, "stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        gradient.appendChild(stop);
    });

    defs.appendChild(gradient);
    drawingContext.appendSvgElement(defs);
    return `url(#${gradientId})`;
}

function drawThickProductBeam(drawingContext, x, y1, y2, halfThickness, paintStyle) {
    drawingContext.save();
    drawingContext.fillStyle = paintStyle;
    drawingContext.beginPath();
    drawingContext.rect(x - halfThickness, y1, halfThickness * 2, Math.max(0, y2 - y1));
    drawingContext.fill();
    drawingContext.restore();
}

function drawThickSumBeam(drawingContext, x1, x2, y, halfThickness, paintStyle) {
    drawingContext.save();
    drawingContext.fillStyle = paintStyle;
    drawingContext.beginPath();
    drawingContext.rect(x1, y - halfThickness, Math.max(0, x2 - x1), halfThickness * 2);
    drawingContext.fill();
    drawingContext.restore();
}

function drawFilledEllipse(drawingContext, centerX, centerY, radiusX, radiusY, paintStyle) {
    drawingContext.save();
    drawingContext.fillStyle = paintStyle;
    drawingContext.beginPath();
    drawingContext.ellipse(centerX, centerY, radiusX, radiusY);
    drawingContext.fill();
    drawingContext.restore();
}

function getOperationBarSolidColor(shading) {
    if (shading === "gray") {
        return "#666666";
    }
    if (shading === "light-gray") {
        return "#bdbdbd";
    }
    return "black";
}

function getOperationBarGradientEdgeColor(shading, fallbackColor) {
    if (shading === "gradient-gray") return getOperationBarSolidColor("gray");
    if (shading === "gradient-light-gray") return getOperationBarSolidColor("light-gray");
    return fallbackColor;
}

function isOperationBarGradient(shading) {
    return shading === "gradient" || shading === "gradient-gray" || shading === "gradient-light-gray";
}

function getEndpointOperatorCenters(start, end, halfThickness) {
    const inset = Math.min(halfThickness, Math.max(0, (end - start) / 2));
    return [start + inset, end - inset].filter((position, index, positions) => (
        index === 0 || Math.abs(position - positions[index - 1]) > 0.001
    ));
}

function isParenthesesBeamStyle(style) {
    return style === "nested-parentheses" ||
        style === "nested-operator-parentheses" ||
        style === "outward-parentheses";
}

function getParenthesisMetrics(halfThickness) {
    const depth = Math.max(1.5, halfThickness * 0.45);
    const operatorClearance = Math.max(halfThickness * 0.8, depth * 1.5);
    return { depth, operatorClearance };
}

function getParenthesisMinimumSpan(settings) {
    const halfThickness = getOperatorHalfSize(settings);
    const { depth, operatorClearance } = getParenthesisMetrics(halfThickness);
    return (operatorClearance + depth * 2) * 2;
}

function getNestedParenthesisCenters(start, end, halfThickness, singlePair = false) {
    const center = (start + end) / 2;
    const { depth, operatorClearance } = getParenthesisMetrics(halfThickness);
    const outerCenter = start + depth;
    const innerCenter = center - operatorClearance - depth;
    if (singlePair) {
        return { center, depth, centers: [innerCenter] };
    }
    if (innerCenter <= outerCenter) {
        return { center, depth, centers: [innerCenter] };
    }

    const desiredSpacing = Math.max(depth * 1.8, 4);
    const count = Math.max(2, Math.ceil((innerCenter - outerCenter) / desiredSpacing) + 1);
    const centers = Array.from({ length: count }, (_, index) => (
        outerCenter + (innerCenter - outerCenter) * index / (count - 1)
    ));
    return { center, depth, centers };
}

function drawNestedParenthesesSumBeam(drawingContext, x1, x2, y, halfThickness, color, singlePair = false) {
    const { center, depth, centers } = getNestedParenthesisCenters(x1, x2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = color;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    centers.forEach(leftCenter => {
        const rightCenter = center * 2 - leftCenter;
        drawingContext.moveTo(leftCenter + depth, y - halfThickness);
        drawingContext.quadraticCurveTo(leftCenter - depth, y, leftCenter + depth, y + halfThickness);
        drawingContext.moveTo(rightCenter - depth, y - halfThickness);
        drawingContext.quadraticCurveTo(rightCenter + depth, y, rightCenter - depth, y + halfThickness);
    });
    drawingContext.stroke();
    drawingContext.restore();
}

function drawNestedParenthesesProductBeam(drawingContext, x, y1, y2, halfThickness, color, singlePair = false) {
    const { center, depth, centers } = getNestedParenthesisCenters(y1, y2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = color;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    centers.forEach(topCenter => {
        const bottomCenter = center * 2 - topCenter;
        // Exact clockwise 90-degree rotation of the corresponding sum parentheses.
        drawingContext.moveTo(x + halfThickness, topCenter + depth);
        drawingContext.quadraticCurveTo(x, topCenter - depth, x - halfThickness, topCenter + depth);
        drawingContext.moveTo(x + halfThickness, bottomCenter - depth);
        drawingContext.quadraticCurveTo(x, bottomCenter + depth, x - halfThickness, bottomCenter - depth);
    });
    drawingContext.stroke();
    drawingContext.restore();
}

function getNestedOperatorParenthesisPattern(start, end, halfThickness, singlePair = false) {
    const center = (start + end) / 2;
    const { depth } = getParenthesisMetrics(halfThickness);
    const operatorHalfSize = halfThickness / 2;
    const innerCenter = center - operatorHalfSize - depth;
    if (singlePair) {
        return { center, depth, parenthesisCenters: [innerCenter], operatorCenters: [] };
    }

    const outerCenter = start + depth;
    const availableSpan = innerCenter - outerCenter;
    const idealInterval = depth * 2 + operatorHalfSize * 2;
    if (availableSpan < idealInterval * 0.75) {
        return { center, depth, parenthesisCenters: [outerCenter], operatorCenters: [] };
    }

    const intervalCount = Math.max(1, Math.round(availableSpan / idealInterval));
    const parenthesisCenters = Array.from({ length: intervalCount + 1 }, (_, index) => (
        innerCenter - availableSpan * index / intervalCount
    ));
    const operatorCenters = parenthesisCenters.slice(0, -1).map((parenthesisCenter, index) => (
        (parenthesisCenter + parenthesisCenters[index + 1]) / 2
    ));

    return { center, depth, parenthesisCenters, operatorCenters };
}

function drawPlusMark(drawingContext, x, y, halfSize) {
    drawingContext.moveTo(x - halfSize, y);
    drawingContext.lineTo(x + halfSize, y);
    drawingContext.moveTo(x, y - halfSize);
    drawingContext.lineTo(x, y + halfSize);
}

function drawNestedOperatorParenthesesSumBeam(
    drawingContext,
    x1,
    x2,
    y,
    halfThickness,
    parenthesisColor,
    operationSettings,
    singlePair = false
) {
    const { center, depth, parenthesisCenters, operatorCenters } =
        getNestedOperatorParenthesisPattern(x1, x2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = parenthesisColor;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    parenthesisCenters.forEach(leftCenter => {
        const rightCenter = center * 2 - leftCenter;
        drawingContext.moveTo(leftCenter + depth, y - halfThickness);
        drawingContext.quadraticCurveTo(leftCenter - depth, y, leftCenter + depth, y + halfThickness);
        drawingContext.moveTo(rightCenter - depth, y - halfThickness);
        drawingContext.quadraticCurveTo(rightCenter + depth, y, rightCenter - depth, y + halfThickness);
    });
    drawingContext.stroke();

    operatorCenters.forEach(leftCenter => {
        drawOperationMark(drawingContext, "sum", leftCenter, y, operationSettings);
        drawOperationMark(drawingContext, "sum", center * 2 - leftCenter, y, operationSettings);
    });
    drawingContext.restore();
}

function drawNestedOperatorParenthesesProductBeam(
    drawingContext,
    x,
    y1,
    y2,
    halfThickness,
    parenthesisColor,
    operationSettings,
    singlePair = false
) {
    const { center, depth, parenthesisCenters, operatorCenters } =
        getNestedOperatorParenthesisPattern(y1, y2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = parenthesisColor;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    parenthesisCenters.forEach(topCenter => {
        const bottomCenter = center * 2 - topCenter;
        drawingContext.moveTo(x + halfThickness, topCenter + depth);
        drawingContext.quadraticCurveTo(x, topCenter - depth, x - halfThickness, topCenter + depth);
        drawingContext.moveTo(x + halfThickness, bottomCenter - depth);
        drawingContext.quadraticCurveTo(x, bottomCenter + depth, x - halfThickness, bottomCenter - depth);
    });
    drawingContext.stroke();

    operatorCenters.forEach(topCenter => {
        [topCenter, center * 2 - topCenter].forEach(operatorCenter => {
            drawOperationMark(drawingContext, "prod", x, operatorCenter, operationSettings);
        });
    });
    drawingContext.restore();
}

function drawOutwardParenthesesSumBeam(drawingContext, x1, x2, y, halfThickness, color, singlePair = false) {
    const { center, depth, centers } = getNestedParenthesisCenters(x1, x2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = color;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    centers.forEach(leftCenter => {
        const rightCenter = center * 2 - leftCenter;
        drawingContext.moveTo(leftCenter - depth, y - halfThickness);
        drawingContext.quadraticCurveTo(leftCenter + depth, y, leftCenter - depth, y + halfThickness);
        drawingContext.moveTo(rightCenter + depth, y - halfThickness);
        drawingContext.quadraticCurveTo(rightCenter - depth, y, rightCenter + depth, y + halfThickness);
    });
    drawingContext.stroke();
    drawingContext.restore();
}

function drawOutwardParenthesesProductBeam(drawingContext, x, y1, y2, halfThickness, color, singlePair = false) {
    const { center, depth, centers } = getNestedParenthesisCenters(y1, y2, halfThickness, singlePair);

    drawingContext.save();
    drawingContext.strokeStyle = color;
    drawingContext.lineWidth = getOperatorIconStrokeWidth({ operatorThickness: halfThickness * 2 });
    drawingContext.beginPath();
    centers.forEach(topCenter => {
        const bottomCenter = center * 2 - topCenter;
        // Exact clockwise 90-degree rotation of the outward-facing sum parentheses.
        drawingContext.moveTo(x + halfThickness, topCenter - depth);
        drawingContext.quadraticCurveTo(x, topCenter + depth, x - halfThickness, topCenter - depth);
        drawingContext.moveTo(x + halfThickness, bottomCenter + depth);
        drawingContext.quadraticCurveTo(x, bottomCenter - depth, x - halfThickness, bottomCenter + depth);
    });
    drawingContext.stroke();
    drawingContext.restore();
}

let svgMeasureTextElement = null;

function measureSvgText(text, font) {
    if (!svgMeasureTextElement) {
        const measureSvg = document.createElementNS(SVG_NS, "svg");
        measureSvg.setAttribute("aria-hidden", "true");
        measureSvg.style.position = "absolute";
        measureSvg.style.left = "-10000px";
        measureSvg.style.top = "-10000px";
        measureSvg.style.width = "1px";
        measureSvg.style.height = "1px";
        measureSvg.style.overflow = "hidden";
        svgMeasureTextElement = document.createElementNS(SVG_NS, "text");
        measureSvg.appendChild(svgMeasureTextElement);
        document.body.appendChild(measureSvg);
    }

    svgMeasureTextElement.textContent = String(text ?? "");
    svgMeasureTextElement.setAttribute("style", `font: ${font};`);

    try {
        const box = svgMeasureTextElement.getBBox();
        const fontSize = parseFontSize(font);
        return {
            width: box.width || String(text ?? "").length * fontSize * 0.55,
            actualBoundingBoxLeft: Math.max(0, -box.x),
            actualBoundingBoxRight: Math.max(0, box.x + box.width),
            actualBoundingBoxAscent: Math.max(1, -box.y),
            actualBoundingBoxDescent: Math.max(1, box.y + box.height)
        };
    } catch (error) {
        const fontSize = parseFontSize(font);
        const width = String(text ?? "").length * fontSize * 0.58;
        return {
            width,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: width,
            actualBoundingBoxAscent: fontSize * 0.8,
            actualBoundingBoxDescent: fontSize * 0.25
        };
    }
}

function setSvgSize(svgElement, width, height) {
    const w = Math.max(1, Math.ceil(width));
    const h = Math.max(1, Math.ceil(height));
    svgElement.__svgWidth = w;
    svgElement.__svgHeight = h;
    svgElement.setAttribute("width", String(w));
    svgElement.setAttribute("height", String(h));
    svgElement.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svgElement.style.width = w + "px";
    svgElement.style.height = h + "px";
}

function getSvgWidth(svgElement) {
    return svgElement.__svgWidth || Number(svgElement.getAttribute("width")) || 1;
}

function getSvgHeight(svgElement) {
    return svgElement.__svgHeight || Number(svgElement.getAttribute("height")) || 1;
}

function isSelectionBlueColor(color) {
    const normalized = String(color || "").toLowerCase().replace(/\s+/g, "");
    return normalized === SETTINGS.selectionBlue.toLowerCase().replace(/\s+/g, "")
        || normalized === "#508cff" || normalized === "#ddefff" || normalized === "blue";
}

class SvgDrawingContext {
    constructor(svgElement) {
        this.svg = svgElement;
        this.selectionOverlayLayer = null;
        this.stateStack = [];
        this.state = {
            strokeStyle: SETTINGS.expressionStrokeFill,
            fillStyle: SETTINGS.expressionStrokeFill,
            lineWidth: 1,
            globalAlpha: 1,
            font: SETTINGS.textFont,
            textAlign: "center",
            textBaseline: "middle",
            lineDash: []
        };
        this.pathCommands = [];
    }

    get strokeStyle() { return this.state.strokeStyle; }
    set strokeStyle(value) { this.state.strokeStyle = value; }
    get fillStyle() { return this.state.fillStyle; }
    set fillStyle(value) { this.state.fillStyle = value; }
    get lineWidth() { return this.state.lineWidth; }
    set lineWidth(value) { this.state.lineWidth = value; }
    get globalAlpha() { return this.state.globalAlpha; }
    set globalAlpha(value) { this.state.globalAlpha = value; }
    get font() { return this.state.font; }
    set font(value) { this.state.font = value; }
    get textAlign() { return this.state.textAlign; }
    set textAlign(value) { this.state.textAlign = value; }
    get textBaseline() { return this.state.textBaseline; }
    set textBaseline(value) { this.state.textBaseline = value; }

    save() { this.stateStack.push(copySvgState(this.state)); }
    restore() {
        if (this.stateStack.length) {
            this.state = this.stateStack.pop();
        }
    }

    setLineDash(values) {
        this.state.lineDash = Array.isArray(values) ? values.slice() : [];
    }

    setTransform() {
        // SVG draws in CSS pixels through its viewBox, so no device-pixel-ratio transform is needed.
    }

    measureText(text) {
        return measureSvgText(text, this.font);
    }

    clearRect() {
        while (this.svg.firstChild) {
            this.svg.removeChild(this.svg.firstChild);
        }
        this.selectionOverlayLayer = null;
    }

    beginPath() { this.pathCommands = []; }
    moveTo(x, y) { this.pathCommands.push(`M ${x} ${y}`); }
    lineTo(x, y) { this.pathCommands.push(`L ${x} ${y}`); }
    quadraticCurveTo(cx, cy, x, y) { this.pathCommands.push(`Q ${cx} ${cy} ${x} ${y}`); }
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
        this.pathCommands.push(`C ${c1x} ${c1y} ${c2x} ${c2y} ${x} ${y}`);
    }
    rect(x, y, width, height) {
        this.pathCommands.push(`M ${x} ${y} H ${x + width} V ${y + height} H ${x} Z`);
    }
    arc(x, y, radius, startAngle, endAngle, counterclockwise = false) {
        const fullCircle = Math.abs(endAngle - startAngle) >= Math.PI * 2 - 0.0001;
        if (fullCircle) {
            this.pathCommands.push(`M ${x + radius} ${y} A ${radius} ${radius} 0 1 1 ${x - radius} ${y} A ${radius} ${radius} 0 1 1 ${x + radius} ${y}`);
            return;
        }

        const startX = x + radius * Math.cos(startAngle);
        const startY = y + radius * Math.sin(startAngle);
        const endX = x + radius * Math.cos(endAngle);
        const endY = y + radius * Math.sin(endAngle);
        let delta = endAngle - startAngle;
        if (!counterclockwise && delta < 0) {
            delta += Math.PI * 2;
        } else if (counterclockwise && delta > 0) {
            delta -= Math.PI * 2;
        }
        const largeArc = Math.abs(delta) > Math.PI ? 1 : 0;
        const sweep = counterclockwise ? 0 : 1;
        this.pathCommands.push(`M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${endX} ${endY}`);
    }

    ellipse(x, y, radiusX, radiusY) {
        const rx = Math.max(0, radiusX);
        const ry = Math.max(0, radiusY);
        this.pathCommands.push(
            `M ${x + rx} ${y} A ${rx} ${ry} 0 1 1 ${x - rx} ${y} A ${rx} ${ry} 0 1 1 ${x + rx} ${y}`
        );
    }

    appendSvgElement(element) {
        const shape = element.localName || element.name;
        if ((shape === "rect" || shape === "path") && isSelectionBlueColor(element.getAttribute("fill"))) {
            if (!this.selectionOverlayLayer) {
                this.selectionOverlayLayer = document.createElementNS(SVG_NS, "g");
                this.selectionOverlayLayer.setAttribute("data-selection-overlay", "true");
                this.selectionOverlayLayer.setAttribute("opacity", String(SETTINGS.overlayAlpha));
                this.selectionOverlayLayer.setAttribute("pointer-events", "none");
            }
            element.setAttribute("fill", SETTINGS.selectionBlue);
            // Apply alpha to the complete layer once, including overlapping
            // regions and separator fills, rather than tinting overlaps twice.
            element.removeAttribute("opacity");
            this.selectionOverlayLayer.appendChild(element);
        } else {
            this.svg.appendChild(element);
        }
        // appendChild moves the existing layer, keeping it above every later
        // symbol, operation beam, outline, and opaque inverse background.
        if (this.selectionOverlayLayer) this.svg.appendChild(this.selectionOverlayLayer);
    }

    applyPaintAttributes(element, mode) {
        const opacity = this.state.globalAlpha;
        if (mode === "fill") {
            element.setAttribute("fill", this.state.fillStyle);
            element.setAttribute("stroke", "none");
        } else if (mode === "stroke") {
            element.setAttribute("fill", "none");
            element.setAttribute("stroke", this.state.strokeStyle);
            element.setAttribute("stroke-width", String(this.state.lineWidth));
            element.setAttribute("stroke-linecap", "square");
            element.setAttribute("stroke-linejoin", "round");
            if (this.state.lineDash.length) {
                element.setAttribute("stroke-dasharray", this.state.lineDash.join(" "));
            }
        }
        if (opacity !== 1) {
            element.setAttribute("opacity", String(opacity));
        }
    }

    currentPathElement(mode) {
        if (!this.pathCommands.length) {
            return null;
        }
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", this.pathCommands.join(" "));
        this.applyPaintAttributes(path, mode);
        return path;
    }

    fill() {
        const path = this.currentPathElement("fill");
        if (path) {
            this.appendSvgElement(path);
        }
    }

    stroke() {
        const path = this.currentPathElement("stroke");
        if (path) {
            this.appendSvgElement(path);
        }
    }

    fillRect(x, y, width, height) {
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(width));
        rect.setAttribute("height", String(height));
        this.applyPaintAttributes(rect, "fill");
        this.appendSvgElement(rect);
    }

    fillRoundedRect(x, y, width, height, radius) {
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(width));
        rect.setAttribute("height", String(height));
        const safeRadius = Math.max(0, Math.min(Number(radius) || 0, width / 2, height / 2));
        rect.setAttribute("rx", String(safeRadius));
        rect.setAttribute("ry", String(safeRadius));
        this.applyPaintAttributes(rect, "fill");
        this.appendSvgElement(rect);
    }

    strokeRect(x, y, width, height) {
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(width));
        rect.setAttribute("height", String(height));
        this.applyPaintAttributes(rect, "stroke");
        this.appendSvgElement(rect);
    }

    fillText(text, x, y) {
        const el = document.createElementNS(SVG_NS, "text");
        el.textContent = String(text ?? "");
        el.setAttribute("x", String(x));
        el.setAttribute("y", String(y));
        el.setAttribute("fill", this.state.fillStyle);
        el.setAttribute("font", this.state.font);
        el.setAttribute("font-family", "Verdana, Arial, Helvetica, sans-serif");

        const fontSize = parseFontSize(this.state.font);
        el.setAttribute("font-size", String(fontSize));
        if (/bold/i.test(this.state.font)) {
            el.setAttribute("font-weight", "bold");
        }

        if (this.state.textAlign === "center") {
            el.setAttribute("text-anchor", "middle");
        } else if (this.state.textAlign === "right" || this.state.textAlign === "end") {
            el.setAttribute("text-anchor", "end");
        } else {
            el.setAttribute("text-anchor", "start");
        }

        if (this.state.textBaseline === "middle") {
            el.setAttribute("dominant-baseline", "central");
        } else if (this.state.textBaseline === "alphabetic") {
            el.setAttribute("dominant-baseline", "alphabetic");
        } else {
            el.setAttribute("dominant-baseline", "auto");
        }

        if (this.state.globalAlpha !== 1) {
            el.setAttribute("opacity", String(this.state.globalAlpha));
        }

        this.appendSvgElement(el);
    }
}

function createSvgContext(svgElement) {
    return new SvgDrawingContext(svgElement);
}

function miniValue(text) {
    return { type: "value", text: String(text) };
}

function miniSum(...args) {
    return { type: "sum", args };
}

function miniProd(...args) {
    return { type: "prod", args };
}

function miniInv(arg) {
    return { type: "inv", arg };
}

// The button diagrams use the same shared SVG renderer as the main workspace.
// The miniValue/miniSum/miniProd/miniInv helpers above are only small data builders;
// they are converted to ExprNode trees and passed through renderExpressionSvgMarkup.

function layoutExpressionWithSettings(root, drawingContext, settings, x, y) {
    measureNodeWithContext(root, drawingContext, settings);
    placeNodeWithSettings(root, x, y, settings);
}

function measureNode(node) {
    measureNodeWithContext(node, ctx, SETTINGS);
}

function measureNodeWithContext(node, drawingContext, settings) {
    if (node.drawDistributionFrame) {
        node.layout.width = node.animationWidth;
        node.layout.height = node.animationHeight;
        node.layout.vLines = [0, node.layout.width];
        node.layout.hLines = [0, node.layout.height];
        return;
    }
    const p = settings.padding;
    const gap = getOperationGap(settings, node.type);
    const operatorHalf = getOperatorHalfSize(settings);

    if (node.isReplacementBuilderPreview) {
        const [original, replacement] = node.args;
        measureNodeWithContext(original, drawingContext, settings);
        measureNodeWithContext(replacement, drawingContext, settings);
        // Selection shading is drawn outside this footprint. Reserving padding
        // here would move the expression before the replacement needs any space.
        node.layout.width = node.preserveOriginalLayoutWhenEmpty ? original.layout.width
            : Math.max(original.layout.width, replacement.layout.width);
        node.layout.height = node.preserveOriginalLayoutWhenEmpty ? original.layout.height
            : Math.max(original.layout.height, replacement.layout.height);
        node.layout.vLines = [0, node.layout.width];
        node.layout.hLines = [0, node.layout.height];
        return;
    }

    if (node.isBuilderSequence) {
        for (const child of node.args) {
            measureNodeWithContext(child, drawingContext, settings);
        }
        const fontSize = parseFontSize(settings.textFont);
        const outerPadding = Math.max(2, fontSize * 0.1);
        const operatorSize = Math.max(22, fontSize * 1.1);
        const operatorCornerOffset = operatorSize / (2 * Math.SQRT2);
        const minimumWidth = Math.max(14, fontSize * 0.7);
        const minimumHeight = Math.max(20, fontSize);
        const offsets = [];
        const operatorOffsets = [];
        let cursorX = outerPadding;
        let cursorY = outerPadding;
        let right = 0;
        let bottom = 0;
        node.args.forEach((child, index) => {
            offsets.push({ x: cursorX, y: cursorY });
            right = Math.max(right, cursorX + child.layout.width + outerPadding);
            bottom = Math.max(bottom, cursorY + child.layout.height + outerPadding);
            if ((node.builderOperators || [])[index]) {
                const centerX = cursorX + child.layout.width + operatorCornerOffset;
                const centerY = cursorY + child.layout.height + operatorCornerOffset;
                operatorOffsets[index] = { centerX, centerY };
                right = Math.max(right, centerX + operatorSize / 2 + outerPadding);
                bottom = Math.max(bottom, centerY + operatorSize / 2 + outerPadding);
                cursorX += child.layout.width + operatorCornerOffset * 2;
                cursorY += child.layout.height + operatorCornerOffset * 2;
            }
        });
        node.layout.width = Math.max(minimumWidth + outerPadding * 2, right);
        node.layout.height = Math.max(minimumHeight + outerPadding * 2, bottom);
        node.layout.builderOuterPadding = outerPadding;
        node.layout.builderOperatorSize = operatorSize;
        node.layout.builderOperatorCornerOffset = operatorCornerOffset;
        node.layout.builderItemOffsets = offsets;
        node.layout.builderOperatorOffsets = operatorOffsets;
        node.layout.childBoxes = [];
        node.layout.builderOperatorBoxes = [];
        node.layout.vLines = [0, node.layout.width];
        node.layout.hLines = [0, node.layout.height];
        return;
    }

    if (node.type === "value") {
        // Empty entry slots reserve only the footprint of a single digit.
        const metrics = drawingContext.measureText(node.isBuilderPlaceholder ? "1" : node.value);
        const textWidth = Math.abs(metrics.actualBoundingBoxLeft || 0) + Math.abs(metrics.actualBoundingBoxRight || 0);
        const textHeight = Math.abs(metrics.actualBoundingBoxAscent || 0) + Math.abs(metrics.actualBoundingBoxDescent || 0);
        node.layout.textWidth = Math.max(1, textWidth || metrics.width || 0);
        node.layout.textHeight = Math.max(1, textHeight);
        if (node.isBuilderPlaceholder) {
            node.layout.textWidth = Math.max(1, Number(settings.builderPlaceholderWidth) || node.layout.textWidth);
            node.layout.textHeight = Math.max(1, Number(settings.builderPlaceholderHeight) || node.layout.textHeight);
        }
        if (isNegativeUnit(node)) {
            const pad = getNegativeUnitPadding(settings);
            node.layout.negativeUnitPadding = pad;
            node.layout.width = node.layout.textWidth + pad * 2;
            node.layout.height = node.layout.textHeight + pad * 2;
        } else {
            node.layout.width = node.layout.textWidth;
            node.layout.height = node.layout.textHeight;
        }
        node.layout.childBoxes = [];
        node.layout.vLines = [0, node.layout.width];
        node.layout.hLines = [0, node.layout.height];
        return;
    }

    for (const child of node.args) {
        measureNodeWithContext(child, drawingContext, settings);
    }

    if (node.type === "prod") {
        const widths = node.args.map(child => child.layout.width);
        const heights = node.args.map(child => child.layout.height);
        const separatorWidth = getOperatorThickness(settings);
        node.layout.width = widths.reduce((a, b) => a + b, 0) + (node.args.length - 1) * (separatorWidth + 2 * gap);
        const minimumParenthesisHeight = nodeHasSeparators(node) && isParenthesesBeamStyle(settings.productBeamStyle)
            ? getParenthesisMinimumSpan(settings) : 0;
        node.layout.height = Math.max(getOperatorThickness(settings), ...heights, minimumParenthesisHeight);

        const vLines = [0];
        let cursor = 0;
        for (let i = 0; i < node.args.length - 1; i++) {
            cursor += node.args[i].layout.width;
            vLines.push(cursor + gap + operatorHalf);
            cursor += separatorWidth + 2 * gap;
        }
        vLines.push(node.layout.width);
        node.layout.vLines = vLines;
        node.layout.hLines = [0, node.layout.height];
    } else if (node.type === "sum") {
        const widths = node.args.map(child => child.layout.width);
        const heights = node.args.map(child => child.layout.height);
        const separatorHeight = getOperatorThickness(settings);
        const minimumParenthesisWidth = nodeHasSeparators(node) && isParenthesesBeamStyle(settings.sumBeamStyle)
            ? getParenthesisMinimumSpan(settings) : 0;
        node.layout.width = Math.max(getOperatorThickness(settings), ...widths, minimumParenthesisWidth);
        node.layout.height = heights.reduce((a, b) => a + b, 0) + (node.args.length - 1) * (separatorHeight + 2 * gap);

        const hLines = [0];
        let cursor = 0;
        for (let i = 0; i < node.args.length - 1; i++) {
            cursor += node.args[i].layout.height;
            hLines.push(cursor + gap + operatorHalf);
            cursor += separatorHeight + 2 * gap;
        }
        hLines.push(node.layout.height);
        node.layout.hLines = hLines;
        node.layout.vLines = [0, node.layout.width];
    } else if (node.type === "inv") {
        const [arg] = node.args;
        const oneMetrics = drawingContext.measureText("1");
        const numeratorWidth = Math.max(
            1,
            (Math.abs(oneMetrics.actualBoundingBoxLeft || 0) +
                Math.abs(oneMetrics.actualBoundingBoxRight || 0)) ||
                oneMetrics.width ||
                0
        );
        const numeratorHeight = Math.max(
            1,
            Math.abs(oneMetrics.actualBoundingBoxAscent || 0) +
                Math.abs(oneMetrics.actualBoundingBoxDescent || 0)
        );
        const outerPadding = getInverseOuterPadding(settings);
        const denominatorPaddingX = getInverseDenominatorPaddingX(settings);
        const denominatorPaddingY = getInverseDenominatorPaddingY(settings);
        const numeratorGap = getInverseNumeratorGap(settings);
        const barGap = getInverseBarGap(settings);
        const barThickness = getInverseBarThickness(settings);
        const denominatorBoxWidth = arg.layout.width + denominatorPaddingX * 2;
        const denominatorBoxHeight = arg.layout.height + denominatorPaddingY * 2;
        const barWidth = Math.max(denominatorBoxWidth, numeratorWidth + denominatorPaddingX * 2);
        const width = barWidth + outerPadding * 2;
        const barTop = outerPadding + numeratorHeight + numeratorGap;
        const denominatorBoxTop = barTop + barThickness + barGap;
        const denominatorBoxLeft = (width - denominatorBoxWidth) / 2;

        node.layout.inverseNumeratorWidth = numeratorWidth;
        node.layout.inverseNumeratorHeight = numeratorHeight;
        node.layout.inverseOuterPadding = outerPadding;
        node.layout.inverseDenominatorPaddingX = denominatorPaddingX;
        node.layout.inverseDenominatorPaddingY = denominatorPaddingY;
        node.layout.inverseNumeratorGap = numeratorGap;
        node.layout.inverseBarGap = barGap;
        node.layout.inverseBarThickness = barThickness;
        node.layout.inverseBarLeft = outerPadding;
        node.layout.inverseBarTop = barTop;
        node.layout.inverseBarWidth = barWidth;
        node.layout.inverseDenominatorBoxLeft = denominatorBoxLeft;
        node.layout.inverseDenominatorBoxTop = denominatorBoxTop;
        node.layout.inverseDenominatorBoxWidth = denominatorBoxWidth;
        node.layout.inverseDenominatorBoxHeight = denominatorBoxHeight;
        node.layout.inverseCornerRadius = getInverseCornerRadius(settings);
        node.layout.width = width;
        node.layout.height = denominatorBoxTop + denominatorBoxHeight + outerPadding;
        node.layout.vLines = [0, denominatorBoxLeft, denominatorBoxLeft + denominatorBoxWidth, node.layout.width];
        node.layout.hLines = [0, barTop, denominatorBoxTop, node.layout.height];
    }
}

function placeNode(node, x, y) {
    placeNodeWithSettings(node, x, y, SETTINGS);
}

function placeNodeWithSettings(node, x, y, settings) {
    const p = settings.padding;
    const gap = getOperationGap(settings, node.type);
    const operatorThickness = getOperatorThickness(settings);
    node.layout.x = x;
    node.layout.y = y;
    node.layout.childBoxes = [];

    if (node.drawDistributionFrame) return;

    if (node.isReplacementBuilderPreview) {
        const [original, replacement] = node.args;
        for (const child of [original, replacement]) {
            placeNodeWithSettings(child,
                x + (node.layout.width - child.layout.width) / 2,
                y + (node.layout.height - child.layout.height) / 2, settings);
        }
        node.layout.childBoxes = node.args.map(childBox);
        return;
    }

    if (node.isBuilderSequence) {
        const offsets = node.layout.builderItemOffsets || [];
        node.args.forEach((child, index) => {
            const offset = offsets[index] || { x: 0, y: 0 };
            placeNodeWithSettings(child, x + offset.x, y + offset.y, settings);
            node.layout.childBoxes.push(childBox(child));
        });
        const operatorSize = node.layout.builderOperatorSize || Math.max(22, parseFontSize(settings.textFont) * 1.1);
        const operatorOffsets = node.layout.builderOperatorOffsets || [];
        node.layout.builderOperatorBoxes = (node.builderOperators || []).map((operator, index) => {
            const left = node.args[index];
            const right = node.args[index + 1];
            const offset = operatorOffsets[index];
            if (!left || (!right && index !== node.args.length - 1)) {
                return null;
            }
            const centerX = x + (offset ? offset.centerX : left.right() - x + operatorSize / (2 * Math.SQRT2));
            const centerY = y + (offset ? offset.centerY : left.bottom() - y + operatorSize / (2 * Math.SQRT2));
            return {
                x: centerX - operatorSize / 2,
                y: centerY - operatorSize / 2,
                width: operatorSize,
                height: operatorSize,
                operator,
                groupable: !!right
            };
        }).filter(Boolean);
        return;
    }

    if (node.type === "value") {
        return;
    }

    if (node.type === "prod") {
        let cursorX = x;
        for (let i = 0; i < node.args.length; i++) {
            const child = node.args[i];
            const childY = y + (node.layout.height - child.layout.height) / 2;
            placeNodeWithSettings(child, cursorX, childY, settings);
            node.layout.childBoxes.push(childBox(child));
            cursorX += child.layout.width;
            if (i < node.args.length - 1) {
                cursorX += operatorThickness + 2 * gap;
            }
        }
    } else if (node.type === "sum") {
        let cursorY = y;
        for (let i = 0; i < node.args.length; i++) {
            const child = node.args[i];
            const childX = x + (node.layout.width - child.layout.width) / 2;
            placeNodeWithSettings(child, childX, cursorY, settings);
            node.layout.childBoxes.push(childBox(child));
            cursorY += child.layout.height;
            if (i < node.args.length - 1) {
                cursorY += operatorThickness + 2 * gap;
            }
        }
    } else if (node.type === "inv") {
        const [arg] = node.args;
        const denominatorBoxLeft = node.layout.inverseDenominatorBoxLeft || 0;
        const denominatorBoxTop = node.layout.inverseDenominatorBoxTop || 0;
        const denominatorPaddingX = node.layout.inverseDenominatorPaddingX || getInverseDenominatorPaddingX(settings);
        const denominatorPaddingY = node.layout.inverseDenominatorPaddingY || getInverseDenominatorPaddingY(settings);
        placeNodeWithSettings(
            arg,
            x + denominatorBoxLeft + denominatorPaddingX,
            y + denominatorBoxTop + denominatorPaddingY,
            settings
        );
        node.layout.childBoxes.push(childBox(arg));
    }
}

function childBox(node) {
    return [node.left(), node.top(), node.right(), node.bottom()];
}

function relVLine(node, index) {
    return node.left() + node.layout.vLines[index];
}

function relHLine(node, index) {
    return node.top() + node.layout.hLines[index];
}

function drawNodeRecursiveToContext(
    node,
    drawingContext,
    settings,
    separatorHidden = () => false,
    separatorFill = () => null,
    nodeForeground = () => null,
    separatorForeground = () => null
) {
    if (node.drawDistributionFrame) {
        node.drawDistributionFrame(drawingContext, settings);
        return;
    }
    if (node.isReplacementBuilderPreview) {
        // Only the selected original fades; each surviving entry symbol halves
        // its remaining opacity. Surrounding content and new entry retain full
        // ink, and both footprints remain in layout while their ink overlaps.
        drawingContext.save();
        const [original, replacement] = node.args;
        drawingContext.globalAlpha = Number.isFinite(node.rewriteOriginalOpacity)
            ? node.rewriteOriginalOpacity : 0.28;
        drawNodeRecursiveToContext(original, drawingContext, settings);
        drawingContext.globalAlpha = settings.overlayAlpha;
        drawingContext.fillStyle = settings.selectionBlue;
        const outsidePadding = (settings.bufferSize || 16) / 2;
        drawingContext.fillRect(node.left() - outsidePadding, node.top() - outsidePadding,
            node.layout.width + outsidePadding * 2, node.layout.height + outsidePadding * 2);
        drawingContext.globalAlpha = 1;
        drawNodeRecursiveToContext(replacement, drawingContext, {
            ...settings, expressionStrokeFill: "black", operationBarShading: "black"
        });
        drawingContext.restore();
        return;
    }
    if (node.isBuilderSequence) {
        drawingContext.save();
        drawingContext.fillStyle = settings.builderOperationFill || "rgb(235, 235, 235)";
        (node.layout.builderOperatorBoxes || []).forEach(box => {
            drawingContext.beginPath();
            drawingContext.arc(
                box.x + box.width / 2,
                box.y + box.height / 2,
                box.width / 2,
                0,
                Math.PI * 2
            );
            drawingContext.fill();
        });
        drawingContext.restore();
        for (const child of node.args) {
            drawNodeRecursiveToContext(
                child,
                drawingContext,
                settings,
                separatorHidden,
                separatorFill,
                nodeForeground,
                separatorForeground
            );
        }
        const foreground = nodeForeground(node) || settings.expressionStrokeFill || "black";
        drawingContext.save();
        drawingContext.setLineDash([]);
        drawingContext.fillStyle = foreground;
        drawingContext.strokeStyle = foreground;
        drawingContext.lineWidth = Math.max(1.25, getStructuralStrokeWidth(settings));
        drawingContext.font = settings.textFont;
        drawingContext.textAlign = "center";
        drawingContext.textBaseline = "middle";
        (node.layout.builderOperatorBoxes || []).forEach(box => {
            drawingContext.setLineDash([]);
            drawingContext.fillText(box.operator === "prod" ? "·" : "+", box.x + box.width / 2, box.y + box.height / 2);
        });
        drawingContext.restore();
        return;
    }
    if (node.type === "inv") {
        drawInverseBackgroundToContext(node, drawingContext, settings);
        const denominatorColor = settings.inverseDenominatorColor || "black";
        const denominatorNodeForeground = child => nodeForeground(child) || denominatorColor;
        const denominatorSeparatorForeground = (child, separatorIndex) =>
            separatorForeground(child, separatorIndex) || denominatorColor;
        for (const child of node.args) {
            drawNodeRecursiveToContext(
                child,
                drawingContext,
                settings,
                separatorHidden,
                separatorFill,
                denominatorNodeForeground,
                denominatorSeparatorForeground
            );
        }
        drawInverseForegroundToContext(node, drawingContext, settings);
        return;
    }

    for (const child of node.args) {
        drawNodeRecursiveToContext(
            child,
            drawingContext,
            settings,
            separatorHidden,
            separatorFill,
            nodeForeground,
            separatorForeground
        );
    }
    drawNodeToContext(
        node,
        drawingContext,
        settings,
        separatorHidden,
        separatorFill,
        nodeForeground,
        separatorForeground
    );
}

function drawInverseBackgroundToContext(node, drawingContext, settings) {
    const denominatorLeft = node.left() + (node.layout.inverseDenominatorBoxLeft || 0);
    const denominatorTop = node.top() + (node.layout.inverseDenominatorBoxTop || 0);
    const denominatorWidth = node.layout.inverseDenominatorBoxWidth || 0;
    const denominatorHeight = node.layout.inverseDenominatorBoxHeight || 0;
    const cornerRadius = node.layout.inverseCornerRadius || getInverseCornerRadius(settings);

    drawingContext.save();
    drawingContext.fillStyle = settings.inverseFillColor || "black";
    drawingContext.fillRoundedRect(
        node.left(),
        node.top(),
        node.layout.width,
        node.layout.height,
        cornerRadius
    );
    drawingContext.fillStyle = settings.inverseDenominatorFill || "white";
    // A faded inverse still has a white interior. With SVG's per-element
    // opacity, a translucent white rectangle would leave the gray outer fill
    // showing through behind the selected numbers and replacement.
    if (settings.opaqueInverseDenominator) drawingContext.globalAlpha = 1;
    drawingContext.fillRect(denominatorLeft, denominatorTop, denominatorWidth, denominatorHeight);
    drawingContext.restore();
}

function drawInverseForegroundToContext(node, drawingContext, settings) {
    const operatorColor = settings.inverseOperatorColor || "white";
    const numeratorCenterX = (node.left() + node.right()) / 2;
    const numeratorCenterY = node.top() +
        (node.layout.inverseOuterPadding || getInverseOuterPadding(settings)) +
        (node.layout.inverseNumeratorHeight || parseFontSize(settings.textFont)) / 2;
    const barLeft = node.left() + (node.layout.inverseBarLeft || 0);
    const barTop = node.top() + (node.layout.inverseBarTop || 0);
    const barWidth = node.layout.inverseBarWidth || node.layout.width;
    const barThickness = node.layout.inverseBarThickness || getInverseBarThickness(settings);

    drawingContext.save();
    drawingContext.fillStyle = operatorColor;
    drawingContext.fillText("1", numeratorCenterX, numeratorCenterY);
    drawingContext.fillRect(barLeft, barTop, barWidth, barThickness);
    drawingContext.restore();
    drawDebugComponentBounds(drawingContext, node.left(), node.top(), node.right(), node.bottom(), settings);
}

function nodeHasSeparators(node) {
    return !!node && (node.type === "sum" || node.type === "prod") &&
        Array.isArray(node.args) && node.args.length > 1;
}

// Simple and compound sums/products share the same separator bars.
// Bar geometry and central operation appearance are independent.
function getOperationMarkGeometry(settings, type) {
    const proportion = [100, 75, 50].includes(Number(settings.operationSize))
        ? Number(settings.operationSize) / 100 : 1;
    const diameter = getOperatorThickness(settings) * proportion;
    const half = diameter / 2;
    const style = ["bare", "outlined", "filled"].includes(settings.operationStyle)
        ? settings.operationStyle : "bare";
    const outlineWidth = Math.max(1, getOperatorCircleStrokeWidth(settings) * proportion);
    const strokeWidth = style === "bare"
        ? Math.max(1, diameter * 0.25)
        : Math.max(1, getOperatorIconStrokeWidth(settings) * proportion);
    const markHalf = half * (style === "bare" ? 0.68 : 0.52);
    const dotRadius = Math.max(0.8, style === "bare" ? half * 0.65 : markHalf * 0.58);
    const width = style === "bare"
        ? (type === "sum" ? markHalf * 2 + strokeWidth : dotRadius * 2)
        : diameter + (style === "outlined" ? outlineWidth : 0);
    return { diameter, half, style, outlineWidth, strokeWidth, markHalf, dotRadius, width };
}

function drawOperationMark(drawingContext, type, x, y, settings, highlightFill) {
    const { diameter, half, style, outlineWidth, strokeWidth, markHalf, dotRadius } =
        getOperationMarkGeometry(settings, type);
    drawingContext.save();
    if (style === "outlined") {
        drawOperatorCircle(drawingContext, x, y, diameter, highlightFill || "white", "black",
            outlineWidth);
    } else if (style === "filled") {
        drawingContext.fillStyle = "black";
        drawingContext.beginPath();
        drawingContext.arc(x, y, half, 0, Math.PI * 2);
        drawingContext.fill();
    }
    const ink = style === "filled" ? "white" : "black";
    if (type === "sum") {
        drawingContext.strokeStyle = ink;
        drawingContext.lineWidth = strokeWidth;
        drawingContext.beginPath();
        drawPlusMark(drawingContext, x, y, markHalf);
        drawingContext.stroke();
    } else {
        drawingContext.fillStyle = ink;
        drawingContext.beginPath();
        drawingContext.arc(x, y, dotRadius, 0, Math.PI * 2);
        drawingContext.fill();
    }
    drawingContext.restore();
}

// Show the actual allocated slot: the bar's span on one axis, and the
// operator thickness plus both component gaps on the perpendicular axis.
function drawSeparatorBufferBounds(drawingContext, node, type, x, y, settings) {
    if (!settings.debugSeparatorBounds) return;
    const halfSlot = getOperatorHalfSize(settings) + getOperationGap(settings, type);
    drawingContext.save();
    drawingContext.strokeStyle = "rgba(30, 120, 220, 0.65)";
    drawingContext.lineWidth = getStructuralStrokeWidth(settings);
    if (type === "sum") {
        drawingContext.strokeRect(node.left(), y - halfSlot, node.layout.width, halfSlot * 2);
    } else {
        drawingContext.strokeRect(x - halfSlot, node.top(), halfSlot * 2, node.layout.height);
    }
    drawingContext.restore();
}

function drawOperationBar(drawingContext, node, type, center, settings) {
    const half = getOperatorHalfSize(settings);
    const symbolWidth = getOperationMarkGeometry(settings, type).width;
    const style = type === "sum" ? settings.sumBeamStyle : settings.productBeamStyle;
    const shading = settings.operationBarShading || "gradient-gray";
    const start = type === "sum" ? node.left() : node.top();
    const end = type === "sum" ? node.right() : node.bottom();
    const paint = isOperationBarGradient(shading)
        ? (type === "sum"
            ? createSumBeamGradient(drawingContext, start, end, center, getOperationBarGradientEdgeColor(shading, "black"), symbolWidth)
            : createProductBeamGradient(drawingContext, center, start, end, getOperationBarGradientEdgeColor(shading, "black"), symbolWidth))
        : getOperationBarSolidColor(shading);
    drawingContext.save();
    drawingContext.strokeStyle = paint;
    drawingContext.fillStyle = paint;
    if (style === "thick" || style === "endpoint-operators") {
        if (type === "sum") drawThickSumBeam(drawingContext, start, end, center, half, paint);
        else drawThickProductBeam(drawingContext, center, start, end, half, paint);
        // Endpoint symbols follow the same style and size as the central one.
        if (style === "endpoint-operators") {
            drawingContext.fillStyle = "white";
            getEndpointOperatorCenters(start, end, half).forEach(position => {
                const markX = type === "sum" ? position : center;
                const markY = type === "sum" ? center : position;
                if (type === "sum") drawingContext.fillRect(markX - symbolWidth / 2, markY - half, symbolWidth, half * 2);
                else drawingContext.fillRect(markX - half, markY - symbolWidth / 2, half * 2, symbolWidth);
            });
            getEndpointOperatorCenters(start, end, half).forEach(position => {
                drawOperationMark(drawingContext, type,
                    type === "sum" ? position : center,
                    type === "sum" ? center : position, settings);
            });
        }
    } else if (style === "ellipse") {
        if (type === "sum") drawFilledEllipse(drawingContext, (start + end) / 2, center, (end - start) / 2, half, paint);
        else drawFilledEllipse(drawingContext, center, (start + end) / 2, half, (end - start) / 2, paint);
    } else if (style === "midline") {
        drawingContext.beginPath();
        if (type === "sum") { drawingContext.moveTo(start, center); drawingContext.lineTo(end, center); }
        else { drawingContext.moveTo(center, start); drawingContext.lineTo(center, end); }
        drawingContext.lineWidth = getStructuralStrokeWidth(settings);
        drawingContext.stroke();
    } else if (style === "nested-parentheses" || style === "nested-operator-parentheses" || style === "outward-parentheses") {
        if (type === "sum") {
            if (style === "nested-parentheses") drawNestedParenthesesSumBeam(drawingContext, start, end, center, half, paint);
            else if (style === "nested-operator-parentheses") drawNestedOperatorParenthesesSumBeam(drawingContext, start, end, center, half, paint, settings);
            else drawOutwardParenthesesSumBeam(drawingContext, start, end, center, half, paint);
        } else {
            if (style === "nested-parentheses") drawNestedParenthesesProductBeam(drawingContext, center, start, end, half, paint);
            else if (style === "nested-operator-parentheses") drawNestedOperatorParenthesesProductBeam(drawingContext, center, start, end, half, paint, settings);
            else drawOutwardParenthesesProductBeam(drawingContext, center, start, end, half, paint);
        }
    } else if (style === "flared") {
        const middle = (start + end) / 2;
        for (const edge of [start, end]) {
            drawingContext.beginPath();
            if (type === "sum") {
                const side = edge === start ? -1 : 1;
                drawingContext.moveTo(middle + side * half, center);
                drawingContext.quadraticCurveTo(edge, center, edge, center + half);
                drawingContext.lineTo(edge, center - half);
                drawingContext.quadraticCurveTo(edge, center, middle + side * half, center);
            } else {
                const side = edge === start ? -1 : 1;
                drawingContext.moveTo(center, middle + side * half);
                drawingContext.quadraticCurveTo(center, edge, center + half, edge);
                drawingContext.lineTo(center - half, edge);
                drawingContext.quadraticCurveTo(center, edge, center, middle + side * half);
            }
            drawingContext.fill();
            drawingContext.stroke();
        }
    }
    drawingContext.restore();
}

function drawNodeToContext(
    node,
    drawingContext,
    settings,
    separatorHidden = () => false,
    separatorFill = () => null,
    nodeForeground = () => null,
    separatorForeground = () => null
) {
    const nodeColor = nodeForeground(node) || settings.expressionStrokeFill;
    if (node.type === "value") {
        drawValueNodeToContext(node, drawingContext, settings, nodeColor);
    } else if (node.type === "sum" || node.type === "prod") {
        const type = node.type;
        const needsBar = nodeHasSeparators(node);
        const lines = type === "sum" ? node.layout.hLines : node.layout.vLines;
        for (let j = 1; j < lines.length - 1; j++) {
            if (separatorHidden(node, j)) continue;
            const position = type === "sum" ? relHLine(node, j) : relVLine(node, j);
            const x = type === "sum" ? (node.left() + node.right()) / 2 : position;
            const y = type === "sum" ? position : (node.top() + node.bottom()) / 2;
            if (needsBar) {
                drawOperationBar(drawingContext, node, type, position, settings);
                // Keep black glyphs legible over every solid and gradient shade.
                const half = getOperatorHalfSize(settings);
                const symbolWidth = getOperationMarkGeometry(settings, type).width;
                drawingContext.save();
                drawingContext.fillStyle = "white";
                if (type === "sum") drawingContext.fillRect(x - symbolWidth / 2, y - half, symbolWidth, half * 2);
                else drawingContext.fillRect(x - half, y - symbolWidth / 2, half * 2, symbolWidth);
                drawingContext.restore();
            }
            drawOperationMark(drawingContext, type, x, y, settings, separatorFill(node, j - 1));
            drawSeparatorBufferBounds(drawingContext, node, type, x, y, settings);
            const half = getOperatorHalfSize(settings);
            if (type === "sum") drawDebugComponentBounds(drawingContext, node.left(), y - half, node.right(), y + half, settings);
            else drawDebugComponentBounds(drawingContext, x - half, node.top(), x + half, node.bottom(), settings);
        }
    } else if (node.type === "inv") {
        drawInverseBackgroundToContext(node, drawingContext, settings);
        drawInverseForegroundToContext(node, drawingContext, settings);
    }
}

function nodeAtPath(root, path = []) {
    let node = root;
    for (const rawIndex of path) {
        const index = Number(rawIndex);
        if (!node || !Array.isArray(node.args) || !Number.isInteger(index) || index < 0 || index >= node.args.length) {
            return null;
        }
        node = node.args[index];
    }
    return node;
}

function shadingEntries(shading) {
    if (Array.isArray(shading)) {
        return shading;
    }
    if (shading && Array.isArray(shading.regions)) {
        return shading.regions;
    }
    return [];
}

// Optional static shading is supplied through render options as an array of regions.
// Paths are child-index paths from the expression root. Supported region kinds are:
//   { kind: "node", path, color }                    entire subexpression
//   { kind: "range", path, first, last, color }      adjacent terms/factors and their separators
//   { kind: "separator", path, index, color }        one + or multiplication separator
// Set convexHull to shade the convex hull of selected descendant value boxes, grouped by color.
// Each region may also include foregroundColor to recolor the affected mathematical objects.
// The same array can be supplied declaratively with data-oops-shading.
function addDescendantSeparatorFills(node, color, separatorFills) {
    if (!node) {
        return;
    }
    if (node.type === "sum" || node.type === "prod") {
        for (let index = 0; index < Math.max(0, node.args.length - 1); index++) {
            separatorFills.set(`${node.id}:${index}`, color);
        }
    }
    for (const child of node.args || []) {
        addDescendantSeparatorFills(child, color, separatorFills);
    }
}

function collectDescendantValueNodes(node, values) {
    if (!node) {
        return;
    }
    if (node.type === "value") {
        values.push(node);
        return;
    }
    for (const child of node.args || []) {
        collectDescendantValueNodes(child, values);
    }
}

function convexHull(points) {
    const uniquePoints = [...new Map(points.map(point => [`${point.x}:${point.y}`, point])).values()]
        .sort((a, b) => a.x - b.x || a.y - b.y);
    if (uniquePoints.length <= 2) {
        return uniquePoints;
    }

    const cross = (origin, a, b) =>
        (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x);
    const lower = [];
    for (const point of uniquePoints) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
            lower.pop();
        }
        lower.push(point);
    }
    const upper = [];
    for (let index = uniquePoints.length - 1; index >= 0; index--) {
        const point = uniquePoints[index];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
            upper.pop();
        }
        upper.push(point);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
}

function pointOnSegment(point, a, b) {
    const cross = (point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x);
    if (Math.abs(cross) > 0.0001) {
        return false;
    }
    return point.x >= Math.min(a.x, b.x) - 0.0001 &&
        point.x <= Math.max(a.x, b.x) + 0.0001 &&
        point.y >= Math.min(a.y, b.y) - 0.0001 &&
        point.y <= Math.max(a.y, b.y) + 0.0001;
}

function pointInPolygon(point, polygon) {
    let inside = false;
    for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
        const a = polygon[previous];
        const b = polygon[index];
        if (pointOnSegment(point, a, b)) {
            return true;
        }
        const crossesRay = (a.y > point.y) !== (b.y > point.y) &&
            point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
        if (crossesRay) {
            inside = !inside;
        }
    }
    return inside;
}

function addSeparatorFillsInsidePolygons(node, polygons, separatorFills) {
    if (!node) {
        return;
    }
    if (node.type === "prod") {
        for (let lineIndex = 1; lineIndex < node.layout.vLines.length - 1; lineIndex++) {
            const center = {
                x: relVLine(node, lineIndex),
                y: (node.top() + node.bottom()) / 2
            };
            for (const polygon of polygons) {
                if (pointInPolygon(center, polygon.points)) {
                    separatorFills.set(`${node.id}:${lineIndex - 1}`, polygon.color);
                }
            }
        }
    } else if (node.type === "sum") {
        for (let lineIndex = 1; lineIndex < node.layout.hLines.length - 1; lineIndex++) {
            const center = {
                x: (node.left() + node.right()) / 2,
                y: relHLine(node, lineIndex)
            };
            for (const polygon of polygons) {
                if (pointInPolygon(center, polygon.points)) {
                    separatorFills.set(`${node.id}:${lineIndex - 1}`, polygon.color);
                }
            }
        }
    }
    for (const child of node.args || []) {
        addSeparatorFillsInsidePolygons(child, polygons, separatorFills);
    }
}

function addDescendantForegrounds(node, color, nodeForegrounds, separatorForegrounds) {
    if (!node || !color) {
        return;
    }
    nodeForegrounds.set(node.id, color);
    if (node.type === "sum" || node.type === "prod") {
        for (let index = 0; index < Math.max(0, node.args.length - 1); index++) {
            separatorForegrounds.set(`${node.id}:${index}`, color);
        }
    }
    for (const child of node.args || []) {
        addDescendantForegrounds(child, color, nodeForegrounds, separatorForegrounds);
    }
}

function compileShading(root, shading) {
    const rectangles = [];
    const polygons = [];
    const separatorFills = new Map();
    const nodeForegrounds = new Map();
    const separatorForegrounds = new Map();
    const hullGroups = new Map();

    for (const entry of shadingEntries(shading)) {
        if (!entry || !entry.color) {
            continue;
        }

        const kind = entry.kind || entry.target || "node";
        const node = nodeAtPath(root, Array.isArray(entry.path) ? entry.path : []);
        if (!node) {
            continue;
        }

        if (entry.convexHull) {
            if (kind === "separator") {
                continue;
            }

            const selectedValues = [];
            if (kind === "range" && (node.type === "sum" || node.type === "prod")) {
                const first = Math.max(0, Number(entry.first));
                const last = Math.min(node.args.length - 1, Number(entry.last));
                if (!Number.isInteger(first) || !Number.isInteger(last) || first > last) {
                    continue;
                }
                for (let index = first; index <= last; index++) {
                    collectDescendantValueNodes(node.args[index], selectedValues);
                }
            } else {
                collectDescendantValueNodes(node, selectedValues);
            }

            const groupKey = entry.hullGroup || entry.color;
            if (!hullGroups.has(groupKey)) {
                hullGroups.set(groupKey, {
                    color: entry.color,
                    opacity: entry.opacity === undefined ? 1 : Math.max(0, Math.min(1, Number(entry.opacity))),
                    points: []
                });
            }
            const group = hullGroups.get(groupKey);
            const padding = Number(entry.padding) || 0;
            for (const valueNode of selectedValues) {
                const left = valueNode.left() - padding;
                const top = valueNode.top() - padding;
                const right = valueNode.right() + padding;
                const bottom = valueNode.bottom() + padding;
                group.points.push(
                    { x: left, y: top },
                    { x: right, y: top },
                    { x: right, y: bottom },
                    { x: left, y: bottom }
                );
            }
            continue;
        }

        if (kind === "separator") {
            const index = Number(entry.index);
            if ((node.type === "sum" || node.type === "prod") && Number.isInteger(index) && index >= 0 && index < node.args.length - 1) {
                separatorFills.set(`${node.id}:${index}`, entry.color);
                if (entry.foregroundColor) {
                    separatorForegrounds.set(`${node.id}:${index}`, entry.foregroundColor);
                }
            }
            continue;
        }

        let left;
        let top;
        let right;
        let bottom;

        if (kind === "range" && (node.type === "sum" || node.type === "prod")) {
            const first = Math.max(0, Number(entry.first));
            const last = Math.min(node.args.length - 1, Number(entry.last));
            if (!Number.isInteger(first) || !Number.isInteger(last) || first > last) {
                continue;
            }

            if (node.type === "sum") {
                left = node.left();
                right = node.right();
                top = node.args[first].top();
                bottom = node.args[last].bottom();
            } else {
                left = node.args[first].left();
                right = node.args[last].right();
                top = node.top();
                bottom = node.bottom();
            }

            for (let index = first; index < last; index++) {
                separatorFills.set(`${node.id}:${index}`, entry.color);
                if (entry.foregroundColor) {
                    separatorForegrounds.set(`${node.id}:${index}`, entry.foregroundColor);
                }
            }
            for (let index = first; index <= last; index++) {
                addDescendantSeparatorFills(node.args[index], entry.color, separatorFills);
                addDescendantForegrounds(
                    node.args[index],
                    entry.foregroundColor,
                    nodeForegrounds,
                    separatorForegrounds
                );
            }
        } else {
            left = node.left();
            top = node.top();
            right = node.right();
            bottom = node.bottom();
            addDescendantSeparatorFills(node, entry.color, separatorFills);
            addDescendantForegrounds(node, entry.foregroundColor, nodeForegrounds, separatorForegrounds);
        }

        const padding = Number(entry.padding) || 0;
        rectangles.push({
            left: left - padding,
            top: top - padding,
            right: right + padding,
            bottom: bottom + padding,
            color: entry.color,
            opacity: entry.opacity === undefined ? 1 : Math.max(0, Math.min(1, Number(entry.opacity)))
        });
    }

    for (const group of hullGroups.values()) {
        const points = convexHull(group.points);
        if (points.length >= 3) {
            polygons.push({
                points,
                color: group.color,
                opacity: group.opacity
            });
        }
    }

    addSeparatorFillsInsidePolygons(root, polygons, separatorFills);

    return { rectangles, polygons, separatorFills, nodeForegrounds, separatorForegrounds };
}

function drawShadingToContext(compiledShading, drawingContext) {
    for (const polygon of compiledShading.polygons || []) {
        drawingContext.save();
        drawingContext.fillStyle = polygon.color;
        drawingContext.globalAlpha = Number.isFinite(polygon.opacity) ? polygon.opacity : 1;
        drawingContext.beginPath();
        drawingContext.moveTo(polygon.points[0].x, polygon.points[0].y);
        for (let index = 1; index < polygon.points.length; index++) {
            drawingContext.lineTo(polygon.points[index].x, polygon.points[index].y);
        }
        drawingContext.lineTo(polygon.points[0].x, polygon.points[0].y);
        drawingContext.fill();
        drawingContext.restore();
    }
    for (const rectangle of compiledShading.rectangles) {
        drawingContext.save();
        drawingContext.fillStyle = rectangle.color;
        drawingContext.globalAlpha = Number.isFinite(rectangle.opacity) ? rectangle.opacity : 1;
        drawingContext.fillRect(
            rectangle.left,
            rectangle.top,
            Math.max(0, rectangle.right - rectangle.left),
            Math.max(0, rectangle.bottom - rectangle.top)
        );
        drawingContext.restore();
    }
}

function outlineEntries(outlines) {
    if (Array.isArray(outlines)) {
        return outlines;
    }
    if (outlines && Array.isArray(outlines.regions)) {
        return outlines.regions;
    }
    return [];
}

// Static outlines use the same child-index paths as shading regions. They are
// useful for editable blanks because they preserve the expression's geometry
// without placing a colored fill behind it.
function compileOutlines(root, outlines) {
    const rectangles = [];
    for (const entry of outlineEntries(outlines)) {
        if (!entry || !entry.color) {
            continue;
        }
        const node = nodeAtPath(root, Array.isArray(entry.path) ? entry.path : []);
        if (!node) {
            continue;
        }
        const padding = Math.max(0, Number(entry.padding) || 0);
        rectangles.push({
            left: node.left() - padding,
            top: node.top() - padding,
            right: node.right() + padding,
            bottom: node.bottom() + padding,
            color: entry.color,
            lineWidth: Math.max(0.5, Number(entry.lineWidth) || 1.5),
            dash: Array.isArray(entry.dash) ? entry.dash : [1.5, 3]
        });
    }
    return rectangles;
}

function drawOutlinesToContext(compiledOutlines, drawingContext) {
    for (const rectangle of compiledOutlines || []) {
        drawingContext.save();
        drawingContext.strokeStyle = rectangle.color;
        drawingContext.lineWidth = rectangle.lineWidth;
        drawingContext.setLineDash(rectangle.dash);
        drawingContext.strokeRect(
            rectangle.left,
            rectangle.top,
            Math.max(0, rectangle.right - rectangle.left),
            Math.max(0, rectangle.bottom - rectangle.top)
        );
        drawingContext.restore();
    }
}

function drawValueNodeToContext(node, drawingContext, settings, foregroundColor = settings.expressionStrokeFill) {
    if (node.isBuilderPlaceholder) {
        return;
    }
    const cx = (node.left() + node.right()) / 2;
    const cy = (node.top() + node.bottom()) / 2;
    const metrics = drawingContext.measureText(node.value);
    const tightWidth = Math.max(1, Math.abs(metrics.actualBoundingBoxLeft || 0) + Math.abs(metrics.actualBoundingBoxRight || 0) || metrics.width || 0);
    const tightHeight = Math.max(1, Math.abs(metrics.actualBoundingBoxAscent || 0) + Math.abs(metrics.actualBoundingBoxDescent || 0));
    let tightLeft = cx - tightWidth / 2;
    let tightRight = cx + tightWidth / 2;
    let tightTop = cy - tightHeight / 2;
    let tightBottom = cy + tightHeight / 2;

    if (isNegativeUnit(node)) {
        drawingContext.save();
        drawingContext.fillStyle = settings.negativeUnitFillColor || "black";
        drawingContext.fillRect(node.left(), node.top(), node.layout.width, node.layout.height);
        drawingContext.fillStyle = settings.negativeUnitTextColor || "white";
        drawingContext.fillText(node.value, cx, cy);
        drawingContext.restore();
        drawDebugComponentBounds(drawingContext, node.left(), node.top(), node.right(), node.bottom(), settings);
        return;
    }

    drawDebugComponentBounds(drawingContext, tightLeft, tightTop, tightRight, tightBottom, settings);
    drawingContext.fillStyle = foregroundColor;
    drawingContext.fillText(node.value, cx, cy);
}

function miniOopsToExprNode(node) {
    if (!node) {
        return new ExprNode("value", [], "");
    }
    if (node.type === "value") {
        return new ExprNode("value", [], String(node.text || ""));
    }
    if (node.type === "inv") {
        return new ExprNode("inv", [miniOopsToExprNode(node.arg || miniValue(""))], null);
    }
    if (node.type === "sum" || node.type === "prod") {
        return new ExprNode(node.type, (node.args || []).map(miniOopsToExprNode), null);
    }
    return new ExprNode("value", [], "?");
}

function renderExpressionSvgMarkup(root, options = {}) {
    const settings = Object.assign({}, SETTINGS, options.settings || {});
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("xmlns", SVG_NS);
    if (options.className) {
        svg.setAttribute("class", options.className);
    }
    if (options.role) {
        svg.setAttribute("role", options.role);
    }
    if (options.ariaHidden !== undefined) {
        svg.setAttribute("aria-hidden", String(options.ariaHidden));
    }
    if (options.focusable !== undefined) {
        svg.setAttribute("focusable", String(options.focusable));
    }

    const drawingContext = createSvgContext(svg);
    drawingContext.font = settings.textFont;
    drawingContext.textAlign = "center";
    drawingContext.textBaseline = "middle";
    const outlineMargin = settings.expressionOutline === false ? 0
        : getExpressionOutlinePadding(settings) + getStructuralStrokeWidth(settings) / 2;
    const marginX = Math.max(settings.marginX || 0, outlineMargin);
    const marginY = Math.max(settings.marginY || 0, outlineMargin);
    layoutExpressionWithSettings(root, drawingContext, settings, marginX, marginY);
    const width = Math.ceil(root.right() + marginX);
    const height = Math.ceil(root.bottom() + marginY);
    setSvgSize(svg, width, height);
    drawingContext.clearRect(0, 0, width, height);
    const compiledShading = compileShading(root, options.shading);
    const compiledOutlines = compileOutlines(root, options.outlines);
    drawShadingToContext(compiledShading, drawingContext);
    drawNodeRecursiveToContext(
        root,
        drawingContext,
        settings,
        () => false,
        (node, separatorIndex) => compiledShading.separatorFills.get(`${node.id}:${separatorIndex}`) || null,
        node => compiledShading.nodeForegrounds.get(node.id) || null,
        (node, separatorIndex) => compiledShading.separatorForegrounds.get(`${node.id}:${separatorIndex}`) || null
    );
    drawOutlinesToContext(compiledOutlines, drawingContext);
    drawExpressionOutlineToContext(root, drawingContext, settings);
    return svg.outerHTML;
}

function renderMiniOopsSvg(node) {
    const expr = miniOopsToExprNode(node);
    return renderExpressionSvgMarkup(expr, {
        className: "mini-oops-svg",
        role: "img",
        ariaHidden: true,
        focusable: false,
        settings: scaledSettings(SETTINGS, 0.55, {
            expressionOutline: false,
            expressionStrokeFill: "currentColor"
        })
    });
}


function exprFromData(data) {
    if (data instanceof ExprNode) {
        return data;
    }
    if (!data) {
        return new ExprNode("value", [], "");
    }

    const type = data.type || "value";
    if (type === "value") {
        const text = data.value ?? data.text ?? "";
        return new ExprNode("value", [], String(text));
    }

    if (type === "inv") {
        const arg = Array.isArray(data.args) && data.args.length
            ? data.args[0]
            : (data.arg || { type: "value", value: "" });
        return new ExprNode("inv", [exprFromData(arg)], null);
    }

    if (type === "sum" || type === "prod") {
        const args = Array.isArray(data.args) ? data.args.map(exprFromData) : [];
        return new ExprNode(type, args, null);
    }

    return new ExprNode("value", [], "?");
}

function escapeKatexValue(value) {
    return String(value ?? "")
        .replace(/\\/g, "\\textbackslash{}")
        .replace(/([{}_#$%&])/g, "\\$1");
}

function renderConventionalKatex(rootOrData, builder = false, showRewriteOverlay = true) {
    const isNegativeOne = node => node?.type === "value" && node.value === "-1";
    const isNegativeProduct = node => node?.type === "prod" &&
        node.args.length > 1 && isNegativeOne(node.args[0]);
    const group = text => `\\left(${text}\\right)`;

    function renderSequence(sequence, parent) {
        const operators = sequence.builderOperators || [];
        const terms = [];
        let factors = [];
        sequence.args.forEach((arg, index) => {
            factors.push(arg);
            if (operators[index] !== "prod" || index === sequence.args.length - 1) {
                terms.push(factors.length === 1 ? factors[0] : new ExprNode("prod", factors, null));
                factors = [];
            }
        });

        const tree = terms.length > 1 ? new ExprNode("sum", terms, null) : terms[0];
        const trailingOperator = operators[sequence.args.length - 1];
        const trailing = trailingOperator === "sum" ? " + " : trailingOperator === "prod" ? " \\cdot " : "";
        if (trailing && parent) {
            return group(render(tree) + trailing);
        }
        return render(tree, parent) + trailing;
    }

    function renderProduct(factors, hasLeadingMinus = false) {
        const hasDivision = factors.some(factor => factor.type === "inv");
        const compact = [];
        for (const factor of factors) {
            const variable = factor.type === "value" && /^[A-Za-z]$/.test(String(factor.value))
                ? String(factor.value) : null;
            const previous = compact.at(-1);
            if (variable && previous?.variable === variable) {
                previous.count++;
            } else {
                compact.push({ factor, variable, count: 1 });
            }
        }

        return compact.map(({ factor, variable, count }, index) => {
            if (factor.type === "inv" && index > 0) {
                return ` \\div ${render(factor.args[0], "divisor")}`;
            }
            const body = count > 1
                ? `${escapeKatexValue(variable)}^{${count}}`
                : isNegativeOne(factor) && (index > 0 || hasLeadingMinus)
                    ? group("-1")
                    : render(factor, "factor");
            if (index === 0) return body;
            if (hasDivision) return ` \\times ${body}`;

            const previous = compact[index - 1].factor;
            const previousIsNumber = previous.type === "value" && /^-?\d/.test(String(previous.value));
            const previousIsVariable = previous.type === "value" && /^[A-Za-z]/.test(String(previous.value));
            const currentIsVariable = factor.type === "value" && /^[A-Za-z]/.test(String(factor.value));
            const canJuxtapose = previousIsNumber && currentIsVariable ||
                factor.type === "sum" && (previousIsNumber || previousIsVariable || previous.type === "sum");
            return canJuxtapose ? body : ` \\cdot ${body}`;
        }).join("");
    }

    function render(node, parent = null) {
        if (!node) return builder ? "\\phantom{0}" : "";
        if (node.isReplacementBuilderPreview) {
            const [original, replacement] = node.args;
            const originalParent = node.rewriteRangeType === "prod" && parent === "factor" ? null : parent;
            const originalKatex = render(original, originalParent);
            const replacementKatex = node.preserveOriginalLayoutWhenEmpty ? "" : render(replacement, parent);
            if (!showRewriteOverlay) return replacementKatex || originalKatex;

            const faded = `\\htmlStyle{opacity:${node.rewriteOriginalOpacity}}{${originalKatex}}`;
            const entry = replacementKatex ? `\\htmlClass{workspace-rewrite-entry}{${replacementKatex}}` : "";
            return `\\mathord{\\htmlClass{workspace-rewrite-preview}{${faded}${entry}}}`;
        }
        if (builder && node.isBuilderPlaceholder) return "\\square";
        if (builder && node.isBuilderSequence) return renderSequence(node, parent);
        if (node.type === "value") {
            const value = escapeKatexValue(node.value);
            return parent === "divisor" && value.startsWith("-") ? group(value) : value;
        }
        if (node.type === "inv") {
            const body = `1 \\div ${render(node.args[0], "divisor")}`;
            return parent === "divisor" ? group(body) : body;
        }
        if (node.type === "sum") {
            const body = node.args.map((term, index) => {
                if (isNegativeOne(term) || isNegativeProduct(term)) {
                    const rest = isNegativeOne(term) ? "1" : renderProduct(term.args.slice(1), true);
                    return (index === 0 ? "-" : " - ") + rest;
                }
                return (index === 0 ? "" : " + ") + render(term, "term");
            }).join("");
            return parent && parent !== "term" ? group(body) : body;
        }
        if (node.type === "prod") {
            const leadingMinus = isNegativeProduct(node);
            const factors = leadingMinus ? node.args.slice(1) : node.args;
            const body = (leadingMinus ? "-" : "") + renderProduct(factors, leadingMinus);
            return parent === "divisor" || parent === "factor" ? group(body) : body;
        }
        return "?";
    }

    return render(exprFromData(rootOrData));
}

function expressionToKatex(rootOrData) {
    return renderConventionalKatex(rootOrData);
}

function expressionBuilderToKatex(rootOrData, showRewriteOverlay = true) {
    return renderConventionalKatex(rootOrData, true, showRewriteOverlay);
}

// Code-style notation keeps every multiplication explicit and uses inline
// division. Optional inline group highlights deepen through nesting; values are escaped.
function getCodeOperatorGaps(spacing) {
    const gap = (value, fallback) => " ".repeat(Number.isFinite(value)
        ? Math.max(0, Math.min(20, Math.round(value))) : fallback);
    return { plus: gap(spacing?.plus, 1), times: gap(spacing?.times, 0) };
}

function expressionToCodeMarkup(rootOrData, builder = false, highlightGroups = false, spacing = {}) {
    const gaps = getCodeOperatorGaps(spacing);
    const plus = `${gaps.plus}+${gaps.plus}`;
    const times = `${gaps.times}*${gaps.times}`;
    const escape = value => String(value ?? "").replace(/[&<>"']/g, character =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const negativeOne = node => node?.type === "value" && node.value === "-1";
    const negativeProduct = node => node?.type === "prod" && node.args.length > 1 && negativeOne(node.args[0]);
    const group = (text, markup) => highlightGroups && markup
        ? `<span class="workspace-code-group">( ${text} )</span>`
        : `( ${text} )`;

    function product(factors, markup) {
        return factors.map((factor, index) => {
            if (index > 0 && factor.type === "inv") {
                return `/${render(factor.args[0], "divisor", markup)}`;
            }
            const body = render(factor, "factor", markup);
            return (index ? times : "") + body;
        }).join("");
    }

    function render(node, parent = null, markup = true) {
        if (!node) return "";
        if (node.isReplacementBuilderPreview) {
            const [original, replacement] = node.args;
            const originalParent = node.rewriteRangeType === "prod" && parent === "factor" ? null : parent;
            const originalText = render(original, originalParent, false);
            const replacementText = node.preserveOriginalLayoutWhenEmpty ? "" : render(replacement, parent, markup);
            if (!markup) return replacementText || originalText;
            const opacity = Math.max(0, Math.min(1, Number(node.rewriteOriginalOpacity) || 0));
            if (!replacementText) return `<span style="opacity:${opacity}">${highlightGroups ? render(original, originalParent, true) : escape(originalText)}</span>`;
            // Generated content preserves the fading original visually without
            // adding that obsolete expression to copied or accessible text.
            if (highlightGroups) {
                // Generated text keeps the old expression out of copied text,
                // while its parenthesized groups retain the same nested highlights.
                const originalMarkup = render(original, originalParent, true).replace(/(^|>)([^<]+)(?=<|$)/g,
                    (_, boundary, text) => `${boundary}<span class="workspace-rewrite-original-text" data-code="${text}"></span>`);
                return `<span class="workspace-rewrite-preview"><span class="workspace-rewrite-original" aria-hidden="true" style="opacity:${opacity}">${originalMarkup}</span><span class="workspace-rewrite-entry">${replacementText}</span></span>`;
            }
            return `<span class="workspace-rewrite-preview"><span class="workspace-rewrite-original" aria-hidden="true" data-code="${escape(originalText)}" style="opacity:${opacity}"></span><span class="workspace-rewrite-entry">${replacementText}</span></span>`;
        }
        if (builder && node.isBuilderPlaceholder) return "□";
        if (builder && node.isBuilderSequence) {
            const operators = node.builderOperators || [];
            const terms = [];
            let factors = [];
            node.args.forEach((arg, index) => {
                factors.push(arg);
                if (operators[index] !== "prod" || index === node.args.length - 1) {
                    terms.push(factors.length === 1 ? factors[0] : new ExprNode("prod", factors, null));
                    factors = [];
                }
            });
            const tree = terms.length > 1 ? new ExprNode("sum", terms, null) : terms[0];
            const trailing = operators[node.args.length - 1] === "sum" ? plus
                : operators[node.args.length - 1] === "prod" ? times : "";
            return trailing && parent ? group(render(tree, null, markup) + trailing, markup) : render(tree, parent, markup) + trailing;
        }
        if (node.type === "value") {
            const value = String(node.value ?? "");
            const text = markup ? escape(value) : value;
            return parent === "divisor" && value.startsWith("-") && value !== "-1" ? group(text, markup) : text;
        }
        if (node.type === "inv") {
            const body = `1/${render(node.args[0], "divisor", markup)}`;
            return parent === "divisor" ? group(body, markup) : body;
        }
        if (node.type === "sum") {
            const body = node.args.map((term, index) => {
                if (negativeOne(term) || negativeProduct(term)) {
                    return (index ? " - " : "-") + (negativeOne(term) ? "1" : product(term.args.slice(1), markup));
                }
                return (index ? plus : "") + render(term, "term", markup);
            }).join("");
            return parent && parent !== "term" ? group(body, markup) : body;
        }
        if (node.type === "prod") {
            const minus = negativeProduct(node);
            const body = (minus ? "-" : "") + product(minus ? node.args.slice(1) : node.args, markup);
            return parent === "divisor" || parent === "factor" ? group(body, markup) : body;
        }
        return "?";
    }
    return render(exprFromData(rootOrData));
}

// Keep operation boundaries while serializing so each possible single-operation
// expansion can be measured without guessing from parentheses or repeated text.
function expressionToCompactText(rootOrData, builder = false, spacing = {}) {
    const gaps = getCodeOperatorGaps(spacing);
    const plus = `${gaps.plus}+${gaps.plus}`;
    const times = `${gaps.times}*${gaps.times}`;
    const literal = text => ({ text: String(text), operations: [] });
    function concat(...parts) {
        const result = literal("");
        for (const part of parts) {
            const doc = typeof part === "string" ? literal(part) : part;
            const offset = result.text.length;
            result.operations.push(...doc.operations.map(operation => ({
                start: operation.start + offset,
                end: operation.end + offset,
                breaks: operation.breaks.map(position => position + offset)
            })));
            result.text += doc.text;
        }
        return result;
    }
    const group = doc => concat("(", doc, ")");
    function operation(parts) {
        const doc = concat(...parts);
        if (parts.length > 1) {
            let offset = 0;
            const breaks = parts.slice(0, -1).map(part => {
                offset += part.text.length;
                return offset;
            });
            doc.operations.push({ start: 0, end: doc.text.length, breaks });
        }
        return doc;
    }
    const negativeOne = node => node?.type === "value" && node.value === "-1";
    const negativeProduct = node => node?.type === "prod" && node.args.length > 1 && negativeOne(node.args[0]);
    function product(factors) {
        return operation(factors.map((factor, index) => index > 0 && factor.type === "inv"
            ? concat("/", render(factor.args[0], "divisor"))
            : concat(index ? times : "", render(factor, "factor"))));
    }
    function render(node, parent = null) {
        if (!node) return literal("");
        if (node.isReplacementBuilderPreview) {
            const [original, replacement] = node.args;
            const entry = node.preserveOriginalLayoutWhenEmpty ? literal("") : render(replacement, parent);
            return entry.text ? entry : render(original,
                node.rewriteRangeType === "prod" && parent === "factor" ? null : parent);
        }
        if (builder && node.isBuilderPlaceholder) return literal("□");
        if (builder && node.isBuilderSequence) {
            const operators = node.builderOperators || [];
            const terms = [];
            let factors = [];
            node.args.forEach((arg, index) => {
                factors.push(arg);
                if (operators[index] !== "prod" || index === node.args.length - 1) {
                    terms.push(factors.length === 1 ? factors[0] : new ExprNode("prod", factors));
                    factors = [];
                }
            });
            const tree = terms.length > 1 ? new ExprNode("sum", terms) : terms[0];
            const trailing = operators[node.args.length - 1] === "sum" ? plus
                : operators[node.args.length - 1] === "prod" ? times : "";
            return trailing && parent ? group(concat(render(tree), trailing)) : concat(render(tree, parent), trailing);
        }
        if (node.type === "value") {
            const text = String(node.value ?? "");
            return parent === "divisor" && text.startsWith("-") && text !== "-1"
                ? group(literal(text)) : literal(text);
        }
        if (node.type === "inv") {
            const doc = operation([literal("1"), concat("/", render(node.args[0], "divisor"))]);
            return parent === "divisor" ? group(doc) : doc;
        }
        if (node.type === "sum") {
            const doc = operation(node.args.map((term, index) => negativeOne(term) || negativeProduct(term)
                ? concat(index ? " - " : "-", negativeOne(term) ? literal("1") : product(term.args.slice(1)))
                : concat(index ? plus : "", render(term, "term"))));
            return parent && parent !== "term" ? group(doc) : doc;
        }
        if (node.type === "prod") {
            const minus = negativeProduct(node);
            const doc = concat(minus ? "-" : "", product(minus ? node.args.slice(1) : node.args));
            return parent === "divisor" || parent === "factor" ? group(doc) : doc;
        }
        return literal("?");
    }

    const doc = render(exprFromData(rootOrData));
    let best = { text: doc.text, width: doc.text.length, rows: 1 };
    for (const candidate of doc.operations) {
        const positions = [candidate.start, ...candidate.breaks, candidate.end];
        const indent = " ".repeat(candidate.start);
        const lines = positions.slice(0, -1).map((start, index) =>
            indent +
            (index ? doc.text.slice(start, positions[index + 1]).trimStart()
                : doc.text.slice(start, positions[index + 1])));
        const prefix = doc.text.slice(0, candidate.start);
        if (prefix) lines.unshift(prefix);
        const suffix = doc.text.slice(candidate.end);
        const blockWidth = Math.max(...lines.map(line => line.length));
        if (suffix) lines.push(" ".repeat(blockWidth) + suffix);
        const width = Math.max(...lines.map(line => line.length));
        if (width < best.width || width === best.width && lines.length < best.rows) {
            best = { text: lines.join("\n"), width, rows: lines.length };
        }
    }
    return best.text;
}

function renderExpressionInto(target, rootOrData, options = {}) {
    const targetElement = typeof target === "string" ? document.querySelector(target) : target;
    if (!targetElement) {
        return null;
    }

    const expr = exprFromData(rootOrData);
    const markup = renderExpressionSvgMarkup(expr, options);
    targetElement.innerHTML = markup;
    const svg = targetElement.querySelector("svg");
    if (svg && options.ariaLabel) {
        svg.setAttribute("aria-label", options.ariaLabel);
    }
    return svg;
}

function renderAllInDocument(root = document) {
    const elements = root.querySelectorAll("[data-oops]");
    elements.forEach(element => {
        try {
            const data = JSON.parse(element.getAttribute("data-oops"));
            const shadingAttribute = element.getAttribute("data-oops-shading");
            renderExpressionInto(element, data, {
                className: element.getAttribute("data-oops-class") || "oops-rendered-svg",
                role: "img",
                ariaLabel: element.getAttribute("aria-label") || element.getAttribute("data-aria-label") || "Exploded Algebra expression",
                shading: shadingAttribute ? JSON.parse(shadingAttribute) : undefined,
                settings: {
                    padding: Number(element.getAttribute("data-oops-padding")) || 12,
                    flare: Number(element.getAttribute("data-oops-flare")) || 6,
                    marginX: Number(element.getAttribute("data-oops-margin-x")) || 12,
                    marginY: Number(element.getAttribute("data-oops-margin-y")) || 12,
                    textFont: element.getAttribute("data-oops-font") || "18px Verdana, Arial, Helvetica, sans-serif",
                    expressionStrokeFill: element.getAttribute("data-oops-color") || "rgb(95,95,95)"
                }
            });
        } catch (error) {
            element.textContent = "[Could not render Exploded Algebra expression.]";
            // Keep this visible in the console for debugging malformed data-oops JSON.
            console.error("ExplodedAlgebraRenderer data-oops render error", error, element);
        }
    });
}

window.ExplodedAlgebraRenderer = {
    ExprNode,
    SETTINGS,
    SVG_NS,
    createSvgContext,
    setSvgSize,
    getSvgWidth,
    getSvgHeight,
    miniValue,
    miniSum,
    miniProd,
    miniInv,
    miniOopsToExprNode,
    exprFromData,
    layoutExpressionWithSettings,
    measureNodeWithContext,
    placeNodeWithSettings,
    relVLine,
    relHLine,
    nodeAtPath,
    compileShading,
    drawShadingToContext,
    compileOutlines,
    drawOutlinesToContext,
    drawExpressionOutlineToContext,
    drawNodeRecursiveToContext,
    drawNodeToContext,
    drawValueNodeToContext,
    renderExpressionSvgMarkup,
    renderExpressionInto,
    expressionToKatex,
    expressionBuilderToKatex,
    expressionToCodeMarkup,
    expressionToCompactText,
    renderMiniOopsSvg,
    renderAllInDocument
};

// Short alias for hand-written examples in story-style pages.
window.ExplodedAlgebra = window.ExplodedAlgebraRenderer;

