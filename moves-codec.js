/* Button codes and alphabets are permanent; target numbering is versioned. */
const ExplodedAlgebraMoves = (() => {
  const buttons = "0123456789ABCDEFGHIJKLMNOPQRSTUV";
  const positions = "WXYZabcdefghijklmnopqrstuvwxyz-_";
  const commands = Object.freeze([
    ...Array.from({ length: 10 }, (_, n) => `digit:${n}`),
    "value:x", "value:y", "value:z", "cycleVariable", "sum", "prod", "inv", "negativeOne", "submit",
    "inverse", "commuteTerms", "commuteFactors", "numericalRewrite", "distribute-left", "distribute-right",
    "additive-identity", "multiplicative-identity", "additive-inverse", "multiplicative-inverse", "double-inverse", "zero-product"
  ]);
  const maxLength = 100000;

  function checksum(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function encode(events, build = false, version = 2) {
    if (![1, 2].includes(version)) throw new Error("Unsupported recording version.");
    const body = events.map(event => {
      if (event.type === "position") {
        const n = event.index;
        if (!Number.isInteger(n) || n < 0 || n >= 1024) throw new Error("This selection is too large to share (maximum 1,024 positions).");
        // Ordinary positions 0–31 are one character. V extends larger positions.
        return n < 32 ? positions[n] : `V${positions[Math.floor(n / 32)]}${positions[n % 32]}`;
      }
      const index = commands.indexOf(event.command);
      if (event.type !== "button" || index < 0) throw new Error("This recording contains an unsupported action.");
      return buttons[index];
    }).join("");
    if (body.length > maxLength) throw new Error("This recording is too long to share.");
    const content = `${version}.${build ? 1 : 0}.${body}`;
    return `${content}.${checksum(content)}`;
  }

  function decode(input) {
    const text = String(input || "").trim();
    if (text.startsWith("3.") || text.startsWith("4.")) return decodeExercise(text);
    if (text.length > maxLength + 20) throw new Error("This recording is too long to open.");
    const parts = text.split(".");
    if (parts.length !== 4 || !["1", "2"].includes(parts[0])) throw new Error("This is not a supported moves recording.");
    const [version, build, body, check] = parts;
    if (!/^[01]$/.test(build) || !/^[A-Za-z0-9_-]*$/.test(body) ||
        check !== checksum(`${version}.${build}.${body}`)) {
      throw new Error("The moves recording is incomplete or has been changed. Open the original text file or copy the full link again.");
    }
    const events = [];
    for (let i = 0; i < body.length; i++) {
      const char = body[i];
      if (char === "V") {
        const high = positions.indexOf(body[++i]);
        const low = positions.indexOf(body[++i]);
        if (high < 0 || low < 0 || high === 0) throw new Error("The moves recording has an invalid position.");
        events.push({ type: "position", index: high * 32 + low });
      } else if (positions.includes(char)) {
        events.push({ type: "position", index: positions.indexOf(char) });
      } else {
        const command = commands[buttons.indexOf(char)];
        if (!command) throw new Error("The moves recording has an invalid button.");
        events.push({ type: "button", command });
      }
    }
    return { version: Number(version), events };
  }

  // Number values left to right. An inverse gets a position before its input.
  function targets(root) {
    const result = [];
    function visit(node, path) {
      if (!node) return;
      if (node.type === "value" || node.type === "inv") result.push({ node, path });
      (node.args || []).forEach((child, index) => visit(child, path.concat(index)));
    }
    visit(root, []);
    return result;
  }

  function selectionPositions(root, selection) {
    const all = targets(root);
    const at = path => {
      let node = root;
      for (const index of path) node = node?.args?.[index];
      if (!node) throw new Error("The recorded selection no longer matches the expression.");
      return node;
    };
    function endpoint(path, last) {
      const node = at(path);
      if (node.type === "value" || node.type === "inv") {
        const index = all.findIndex(target => target.path.length === path.length && target.path.every((p, i) => p === path[i]));
        if (index < 0) throw new Error("The recorded selection could not be numbered.");
        return index;
      }
      if (!node.args?.length) throw new Error("The recorded selection is empty.");
      return endpoint(path.concat(last ? node.args.length - 1 : 0), last);
    }
    const path = selection.path || [];
    const node = at(path);
    if (node.type !== "sum" && node.type !== "prod") return [endpoint(path, false)];
    const first = endpoint(path.concat(selection.firstPart), false);
    const last = endpoint(path.concat(selection.lastPart), true);
    return first === last ? [first] : [first, last];
  }

  // Version 2 also numbers the actual sum/product separators in reading order.
  // Version 1 keeps its original value/inverse-only numbering permanently.
  function clickTargets(root) {
    const result = [];
    function visit(node, path) {
      if (!node) return;
      if (node.type === "value" || node.type === "inv") {
        result.push({ node, path, firstPart: 0, lastPart: 0 });
        if (node.type === "inv") visit(node.args[0], path.concat(0));
        return;
      }
      (node.args || []).forEach((child, index) => {
        if (index > 0) result.push({ node, path, firstPart: index - 1, lastPart: index });
        visit(child, path.concat(index));
      });
    }
    visit(root, []);
    return result;
  }

  function clickPositions(root, selection) {
    const all = clickTargets(root);
    const legacy = targets(root);
    const samePath = (a, b) => a.length === b.length && a.every((part, i) => part === b[i]);
    const indexOf = click => all.findIndex(target => samePath(target.path, click.path || []) &&
      target.firstPart === (click.firstPart || 0) && target.lastPart === (click.lastPart || 0));
    const clicks = selection.clicks?.length ? selection.clicks : [selection];
    return clicks.flatMap(click => {
      const exact = indexOf(click);
      if (exact >= 0) return [exact];
      // Older files contain the resulting region, not the original click(s).
      return selectionPositions(root, click).map(index => {
        const found = indexOf({ path: legacy[index].path, firstPart: 0, lastPart: 0 });
        if (found < 0) throw new Error("The recorded click could not be numbered.");
        return found;
      });
    });
  }

  // Version 3 stores mathematics only. LZW codes are unsigned LEB128, followed
  // by unpadded Base64url. This synchronous format also works from file://.
  function validateExercise(data) {
    if (!data || typeof data.s !== "string" || !data.s || typeof data.g !== "string" || !data.g ||
        !Array.isArray(data.r) || data.r.some(pair => !Array.isArray(pair) || pair.length !== 2 ||
          pair.some(expression => typeof expression !== "string" || !expression))) {
      throw new Error("The exercise needs a starting expression, ordered rewrite pairs, and a goal.");
    }
    const result = { s: data.s, r: data.r.map(pair => pair.slice()), g: data.g };
    if (JSON.stringify(result).length > maxLength) throw new Error("This exercise is too large to share.");
    return result;
  }

  function compressExercise(text) {
    const bytes = new TextEncoder().encode(text);
    const dictionary = new Map();
    let next = 256, word = "";
    const result = [];
    const emit = code => { do { const part = code & 127; code = Math.floor(code / 128); result.push(part | (code ? 128 : 0)); } while (code); };
    for (const byte of bytes) {
      const char = String.fromCharCode(byte), combined = word + char;
      if (combined.length === 1 || dictionary.has(combined)) word = combined;
      else {
        emit(word.length === 1 ? word.charCodeAt(0) : dictionary.get(word));
        dictionary.set(combined, next++);
        word = char;
      }
    }
    if (word) emit(word.length === 1 ? word.charCodeAt(0) : dictionary.get(word));
    return result;
  }

  function expandExercise(bytes) {
    const dictionary = Array.from({ length: 256 }, (_, n) => String.fromCharCode(n));
    let previous = "", result = "", code = 0, shift = 0;
    for (const byte of bytes) {
      code += (byte & 127) * 2 ** shift;
      if (byte & 128) { shift += 7; if (shift > 28) throw new Error("Invalid compressed exercise."); continue; }
      const entry = dictionary[code] ?? (code === dictionary.length && previous ? previous + previous[0] : null);
      if (entry === null || !entry) throw new Error("Invalid compressed exercise.");
      result += entry;
      if (result.length > maxLength * 4) throw new Error("This exercise is too large to open.");
      if (previous) dictionary.push(previous + entry[0]);
      previous = entry; code = 0; shift = 0;
    }
    if (shift) throw new Error("Incomplete compressed exercise.");
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(result, char => char.charCodeAt(0)));
  }

  function encodeExercise(data) {
    const json = JSON.stringify(validateExercise(data));
    const bytes = compressExercise(json);
    const binary = bytes.map(byte => String.fromCharCode(byte)).join("");
    const body = (typeof btoa === "function" ? btoa(binary) : Buffer.from(bytes).toString("base64"))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (body.length > maxLength) throw new Error("This exercise is too large to share.");
    const content = `4.${body}`;
    return `${content}.${checksum(content)}`;
  }

  function decodeExercise(text) {
    if (text.length > maxLength + 20) throw new Error("This exercise is too large to open.");
    const parts = text.split(".");
    const version = Number(parts[0]);
    const legacy = version === 3;
    const body = parts.at(-2);
    if (parts.length !== (legacy ? 4 : 3) || (legacy && !/^[01]$/.test(parts[1])) ||
        !/^[A-Za-z0-9_-]+$/.test(body) || checksum(parts.slice(0, -1).join(".")) !== parts.at(-1)) {
      throw new Error("The exercise is incomplete or has been changed. Copy the full link again.");
    }
    try {
      const base64 = body.replace(/-/g, "+").replace(/_/g, "/");
      const bytes = typeof atob === "function" ? Uint8Array.from(atob(base64), char => char.charCodeAt(0)) : Buffer.from(base64, "base64");
      return { version, exercise: validateExercise(JSON.parse(expandExercise(bytes))) };
    } catch (error) { throw new Error(`The exercise could not be decoded: ${error.message}`); }
  }

  return Object.freeze({ encode, encodeExercise, decode, targets, selectionPositions, clickTargets, clickPositions, commands, positions });
})();
if (typeof module !== "undefined" && module.exports) module.exports = ExplodedAlgebraMoves;

