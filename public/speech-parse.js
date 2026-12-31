(function (root) {
  var DEFAULT_TEMPLATES = {
    bin: {
      pattern: "P-01-A-{xxx}-{y}-{zzzz}",
      validation: { xxx: { min: 101, max: 113 }, zzzz: { min: 1000, max: 1999 } },
    },
    cart: {
      pattern: "CRT-MAN1-{xxx}",
      validation: { xxx: { min: 1, max: 999 } },
    },
    cartbin: {
      pattern: "CRT-MAN1-{xxx}-{y}-{z}",
      validation: { xxx: { min: 1, max: 999 } },
    },
  };

  var ONES = {
    zero: 0, oh: 0, o: 0, nought: 0,
    one: 1, won: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
  };

  var TEENS = {
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
    fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  };

  var TENS = {
    twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  };

  var LETTERS = {
    a: "A", ay: "A", alpha: "A",
    b: "B", bee: "B", be: "B", bravo: "B",
    c: "C", see: "C", sea: "C", charlie: "C",
    d: "D", dee: "D", delta: "D",
    e: "E", ee: "E", echo: "E",
    f: "F", ef: "F", foxtrot: "F",
    g: "G", gee: "G", golf: "G",
    h: "H", aitch: "H", haitch: "H", hotel: "H",
    i: "I", eye: "I", india: "I",
    j: "J", jay: "J", juliet: "J", juliett: "J",
    k: "K", kay: "K", kilo: "K",
    l: "L", el: "L", ell: "L", lima: "L",
    m: "M", em: "M", mike: "M",
    n: "N", en: "N", november: "N",
  };

  var FILLERS = {
    the: 1, and: 1, of: 1, at: 1, on: 1,
    please: 1, label: 1, qr: 1, code: 1, generate: 1, make: 1, print: 1,
    number: 1, num: 1, id: 1,
  };

  function templatesOrDefault(templates) {
    if (!templates) return DEFAULT_TEMPLATES;
    return {
      bin: {
        pattern: (templates.bin && templates.bin.pattern) || DEFAULT_TEMPLATES.bin.pattern,
        validation: {
          xxx: (templates.bin && templates.bin.validation && templates.bin.validation.xxx) || DEFAULT_TEMPLATES.bin.validation.xxx,
          zzzz: (templates.bin && templates.bin.validation && templates.bin.validation.zzzz) || DEFAULT_TEMPLATES.bin.validation.zzzz,
        },
      },
      cart: {
        pattern: (templates.cart && templates.cart.pattern) || DEFAULT_TEMPLATES.cart.pattern,
        validation: {
          xxx: (templates.cart && templates.cart.validation && templates.cart.validation.xxx) || DEFAULT_TEMPLATES.cart.validation.xxx,
        },
      },
      cartbin: {
        pattern: (templates.cartbin && templates.cartbin.pattern) || DEFAULT_TEMPLATES.cartbin.pattern,
        validation: {
          xxx: (templates.cartbin && templates.cartbin.validation && templates.cartbin.validation.xxx) || DEFAULT_TEMPLATES.cartbin.validation.xxx,
        },
      },
    };
  }

  function applyPattern(pattern, values) {
    return String(pattern || "").replace(/\{(\w+)\}/g, function (_, key) {
      return String(values[key] == null ? "" : values[key]);
    });
  }

  function splitMixedToken(token) {
    var parts = String(token || "").match(/[a-z]+|\d+/g);
    return parts && parts.length ? parts : [token];
  }

  function tokenize(text) {
    var raw = String(text || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    var out = [];
    var i;
    var parts;
    var j;
    for (i = 0; i < raw.length; i++) {
      // Speech recognition often glues warehouse segments, e.g. "42 C 3" -> "42C3".
      parts = splitMixedToken(raw[i]);
      for (j = 0; j < parts.length; j++) out.push(parts[j]);
    }
    return out;
  }

  function asLetter(token) {
    if (!token) return null;
    if (LETTERS[token]) return LETTERS[token];
    if (/^[a-n]$/.test(token)) return token.toUpperCase();
    return null;
  }

  function isScale(token) {
    return token === "hundred" || token === "thousand";
  }

  function wordNumber(token) {
    if (!token) return null;
    if (Object.prototype.hasOwnProperty.call(ONES, token)) return ONES[token];
    if (Object.prototype.hasOwnProperty.call(TEENS, token)) return TEENS[token];
    if (Object.prototype.hasOwnProperty.call(TENS, token)) return TENS[token];
    return null;
  }

  function numericTokens(tokens) {
    var out = [];
    var i = 0;
    while (i < tokens.length) {
      var token = tokens[i];
      if (/^\d+$/.test(token)) {
        out.push({ kind: "num", digits: token, value: parseInt(token, 10) });
        i += 1;
        continue;
      }
      var tens = TENS[token];
      if (tens != null) {
        var next = tokens[i + 1];
        var unit = next != null ? ONES[next] : null;
        if (unit != null && unit > 0) {
          var combined = tens + unit;
          out.push({ kind: "num", digits: String(combined), value: combined });
          i += 2;
          continue;
        }
        out.push({ kind: "num", digits: String(tens), value: tens });
        i += 1;
        continue;
      }
      var simple = wordNumber(token);
      if (simple != null) {
        out.push({ kind: "num", digits: String(simple), value: simple });
        i += 1;
        continue;
      }
      if (isScale(token)) {
        out.push({ kind: "scale", value: token });
        i += 1;
        continue;
      }
      out.push({ kind: "word", value: token });
      i += 1;
    }
    return out;
  }

  function applyScales(tokens) {
    var out = [];
    var i = 0;
    while (i < tokens.length) {
      var cur = tokens[i];
      if (cur.kind === "num") {
        var value = cur.value;
        var digits = cur.digits;
        var consumed = 1;
        if (tokens[i + 1] && tokens[i + 1].kind === "scale" && tokens[i + 1].value === "thousand") {
          value = value * 1000;
          consumed = 2;
          if (tokens[i + 2] && tokens[i + 2].kind === "num") {
            var after = tokens[i + 2];
            if (tokens[i + 3] && tokens[i + 3].kind === "scale" && tokens[i + 3].value === "hundred") {
              value += after.value * 100;
              consumed = 4;
              if (tokens[i + 4] && tokens[i + 4].kind === "num" && after && tokens[i + 4].value < 100) {
                value += tokens[i + 4].value;
                consumed = 5;
              }
            } else {
              value += after.value;
              consumed = 3;
            }
          }
          digits = String(value);
        } else if (tokens[i + 1] && tokens[i + 1].kind === "scale" && tokens[i + 1].value === "hundred") {
          value = value * 100;
          consumed = 2;
          if (tokens[i + 2] && tokens[i + 2].kind === "num" && tokens[i + 2].value < 100 && tokens[i + 2].digits.length <= 2) {
            value += tokens[i + 2].value;
            consumed = 3;
          }
          digits = String(value);
        }
        out.push({ kind: "num", digits: digits, value: value });
        i += consumed;
        continue;
      }
      out.push(cur);
      i += 1;
    }
    return out;
  }

  function concatDigitRuns(tokens) {
    var out = [];
    var i = 0;
    while (i < tokens.length) {
      var cur = tokens[i];
      if (cur.kind === "num" && cur.digits.length === 1) {
        var digits = cur.digits;
        var j = i + 1;
        while (j < tokens.length && tokens[j].kind === "num" && tokens[j].digits.length === 1) {
          digits += tokens[j].digits;
          j += 1;
        }
        out.push({ kind: "num", digits: digits, value: parseInt(digits, 10) });
        i = j;
        continue;
      }
      out.push(cur);
      i += 1;
    }
    return out;
  }

  function normalizeTokens(text) {
    return concatDigitRuns(applyScales(numericTokens(tokenize(text))));
  }

  function compact(text) {
    return String(text || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function inRange(value, bounds) {
    return Number.isInteger(value) && value >= bounds.min && value <= bounds.max;
  }

  function rangeError(label, bounds) {
    return label + " must be between " + bounds.min + " and " + bounds.max + ".";
  }

  function hasWord(tokens, words) {
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].kind === "word" && words[tokens[i].value]) return true;
    }
    return false;
  }

  function looksLikeUrl(text) {
    return /https?:\/\//i.test(text) || /\bwww\./i.test(text);
  }

  function matchCanonical(raw, templates) {
    var packed = compact(raw);
    if (!packed) return null;
    var xxx;
    var y;
    var zzzz;
    var cart;
    var slot;
    var binVal = templates.bin.validation;
    var cartVal = templates.cart.validation;
    var cartbinVal = templates.cartbin.validation;
    var rest;
    var cartOnlyMatch;
    var binPrefix = compact(templates.bin.pattern.split("{")[0] || "");
    var cartPrefix = compact(templates.cart.pattern.split("{")[0] || "");
    var cartbinPrefix = compact(templates.cartbin.pattern.split("{")[0] || "");

    if (binPrefix && packed.indexOf(binPrefix) === 0) {
      rest = packed.slice(binPrefix.length);
      var binMatch = rest.match(/^(\d+)([A-N])(\d+)$/);
      if (binMatch) {
        xxx = parseInt(binMatch[1], 10);
        y = binMatch[2];
        zzzz = parseInt(binMatch[3], 10);
        if (!inRange(xxx, binVal.xxx) || !inRange(zzzz, binVal.zzzz)) {
          return {
            ok: false,
            kind: "bin",
            heard: raw,
            error: !inRange(xxx, binVal.xxx) ? rangeError("Aisle", binVal.xxx) : rangeError("Bin", binVal.zzzz),
          };
        }
        return {
          ok: true,
          kind: "bin",
          heard: raw,
          code: applyPattern(templates.bin.pattern, { xxx: xxx, y: y, zzzz: zzzz, aisle: xxx, level: y, bin: zzzz }),
          fields: { xxx: xxx, y: y, zzzz: zzzz },
        };
      }
    }

    if (cartbinPrefix && packed.indexOf(cartbinPrefix) === 0) {
      rest = packed.slice(cartbinPrefix.length);
      var cartbinMatch = rest.match(/^(\d+)([A-J])(\d{1,2})$/);
      cartOnlyMatch = rest.match(/^(\d+)$/);
      if (cartbinMatch) {
        cart = parseInt(cartbinMatch[1], 10);
        y = cartbinMatch[2];
        slot = parseInt(cartbinMatch[3], 10);
        if (!inRange(cart, cartbinVal.xxx) || slot < 1 || slot > 12) {
          return {
            ok: false,
            kind: "cartbin",
            heard: raw,
            error: !inRange(cart, cartbinVal.xxx) ? rangeError("Cart", cartbinVal.xxx) : "Slot must be between 1 and 12.",
          };
        }
        return {
          ok: true,
          kind: "cartbin",
          heard: raw,
          code: applyPattern(templates.cartbin.pattern, { xxx: String(cart), y: y, z: String(slot), cart: String(cart), level: y, slot: String(slot) }),
          fields: { xxx: cart, y: y, z: slot },
        };
      }
      if (cartOnlyMatch) {
        cart = parseInt(cartOnlyMatch[1], 10);
        if (!inRange(cart, cartVal.xxx)) {
          return { ok: false, kind: "cart", heard: raw, error: rangeError("Cart", cartVal.xxx) };
        }
        return {
          ok: true,
          kind: "cart",
          heard: raw,
          code: applyPattern(templates.cart.pattern, { xxx: String(cart), cart: String(cart) }),
          fields: { xxx: cart },
        };
      }
    } else if (cartPrefix && packed.indexOf(cartPrefix) === 0) {
      rest = packed.slice(cartPrefix.length);
      cartOnlyMatch = rest.match(/^(\d+)$/);
      if (cartOnlyMatch) {
        cart = parseInt(cartOnlyMatch[1], 10);
        if (!inRange(cart, cartVal.xxx)) {
          return { ok: false, kind: "cart", heard: raw, error: rangeError("Cart", cartVal.xxx) };
        }
        return {
          ok: true,
          kind: "cart",
          heard: raw,
          code: applyPattern(templates.cart.pattern, { xxx: String(cart), cart: String(cart) }),
          fields: { xxx: cart },
        };
      }
    }

    return null;
  }

  function contentTokens(tokens) {
    return tokens.filter(function (token) {
      if (token.kind !== "word") return true;
      if (token.value === "bin" || token.value === "bins" || token.value === "aisle" || token.value === "level" || token.value === "tier" || token.value === "slot" || token.value === "cart" || token.value === "carts" || token.value === "crt" || token.value === "cartbin") {
        return true;
      }
      return !FILLERS[token.value];
    });
  }

  function findCartKeyword(tokens) {
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].kind === "word" && (tokens[i].value === "cart" || tokens[i].value === "carts" || tokens[i].value === "crt" || tokens[i].value === "cartbin")) {
        return i;
      }
    }
    return -1;
  }

  function findBinKeyword(tokens) {
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i].kind === "word" && (tokens[i].value === "bin" || tokens[i].value === "bins" || tokens[i].value === "aisle" || tokens[i].value === "location")) {
        return i;
      }
    }
    return -1;
  }

  function nextNumber(tokens, start) {
    for (var i = start; i < tokens.length; i++) {
      if (tokens[i].kind === "num") return { index: i, token: tokens[i] };
    }
    return null;
  }

  function nextLetter(tokens, start) {
    for (var i = start; i < tokens.length; i++) {
      if (tokens[i].kind === "word") {
        var letter = asLetter(tokens[i].value);
        if (letter) return { index: i, letter: letter };
      }
      if (tokens[i].kind === "num") return null;
    }
    return null;
  }

  function tryCartFamily(tokens, templates, raw) {
    var keywordAt = findCartKeyword(tokens);
    if (keywordAt < 0) return null;
    var cartNum = nextNumber(tokens, keywordAt + 1);
    if (!cartNum) {
      return { ok: false, kind: "cart", heard: raw, error: "Say the cart number." };
    }
    var letter = nextLetter(tokens, cartNum.index + 1);
    var slotNum = letter ? nextNumber(tokens, letter.index + 1) : null;
    var cart = cartNum.token.value;
    var bounds = templates.cart.validation.xxx;

    if (letter && slotNum) {
      var slot = slotNum.token.value;
      if (!inRange(cart, templates.cartbin.validation.xxx) || !/^[A-J]$/.test(letter.letter) || slot < 1 || slot > 12) {
        return {
          ok: false,
          kind: "cartbin",
          heard: raw,
          error: !inRange(cart, templates.cartbin.validation.xxx)
            ? rangeError("Cart", templates.cartbin.validation.xxx)
            : !/^[A-J]$/.test(letter.letter)
              ? "Cart bin level must be between A and J."
              : "Slot must be between 1 and 12.",
        };
      }
      return {
        ok: true,
        kind: "cartbin",
        heard: raw,
        code: applyPattern(templates.cartbin.pattern, {
          xxx: String(cart),
          y: letter.letter,
          z: String(slot),
          cart: String(cart),
          level: letter.letter,
          slot: String(slot),
        }),
        fields: { xxx: cart, y: letter.letter, z: slot },
      };
    }

    if (letter && !slotNum) {
      return { ok: false, kind: "cartbin", heard: raw, error: "Say the cart bin slot, for example cart 42 C 3." };
    }

    if (!inRange(cart, bounds)) {
      return { ok: false, kind: "cart", heard: raw, error: rangeError("Cart", bounds) };
    }
    return {
      ok: true,
      kind: "cart",
      heard: raw,
      code: applyPattern(templates.cart.pattern, { xxx: String(cart), cart: String(cart) }),
      fields: { xxx: cart },
    };
  }

  function firstBinTriple(tokens) {
    var i;
    for (i = 0; i < tokens.length; i++) {
      if (tokens[i].kind !== "num") continue;
      var letter = nextLetter(tokens, i + 1);
      if (!letter) continue;
      var binNum = nextNumber(tokens, letter.index + 1);
      if (!binNum) continue;
      return {
        aisle: tokens[i].value,
        level: letter.letter,
        bin: binNum.token.value,
      };
    }
    return null;
  }

  function tryBin(tokens, templates, raw) {
    var keywordAt = findBinKeyword(tokens);
    var triple = firstBinTriple(tokens);
    var bounds = templates.bin.validation;
    if (!triple) {
      if (keywordAt >= 0) {
        return { ok: false, kind: "bin", heard: raw, error: "Say the aisle, level, and bin, for example bin 105 C 1234." };
      }
      return null;
    }
    var distinctive = keywordAt >= 0 || (inRange(triple.aisle, bounds.xxx) && inRange(triple.bin, bounds.zzzz));
    if (!distinctive) return null;
    if (!inRange(triple.aisle, bounds.xxx) || !inRange(triple.bin, bounds.zzzz)) {
      return {
        ok: false,
        kind: "bin",
        heard: raw,
        error: !inRange(triple.aisle, bounds.xxx) ? rangeError("Aisle", bounds.xxx) : rangeError("Bin", bounds.zzzz),
      };
    }
    return {
      ok: true,
      kind: "bin",
      heard: raw,
      code: applyPattern(templates.bin.pattern, {
        xxx: triple.aisle,
        y: triple.level,
        zzzz: triple.bin,
        aisle: triple.aisle,
        level: triple.level,
        bin: triple.bin,
      }),
      fields: { xxx: triple.aisle, y: triple.level, zzzz: triple.bin },
    };
  }

  function tryPrefixSpeech(tokens, templates, raw) {
    var words = tokens.map(function (token) {
      if (token.kind === "num") return token.digits;
      if (token.kind === "word") {
        var letter = asLetter(token.value);
        return letter ? letter.toLowerCase() : token.value;
      }
      return "";
    }).filter(Boolean);
    var packed = compact(words.join(""));
    return matchCanonical(packed, templates) || matchCanonical(raw, templates);
  }

  function parseSpeechPayload(raw, templates) {
    var heard = String(raw || "").trim();
    var t = templatesOrDefault(templates);
    if (!heard) return { ok: false, kind: "empty", heard: "", error: "Enter or speak a value." };
    if (heard.length > 256) heard = heard.slice(0, 256);

    var canonical = matchCanonical(heard, t);
    if (canonical) return canonical;
    if (looksLikeUrl(heard)) {
      return { ok: true, kind: "custom", heard: heard, code: heard };
    }

    var tokens = contentTokens(normalizeTokens(heard));
    var prefix = tryPrefixSpeech(tokens, t, heard);
    if (prefix) return prefix;

    var cart = tryCartFamily(tokens, t, heard);
    if (cart) return cart;

    var bin = tryBin(tokens, t, heard);
    if (bin) return bin;

    return { ok: true, kind: "custom", heard: heard, code: heard };
  }

  function parseBestAlternative(alternatives, templates) {
    var list = (alternatives || []).map(function (item) { return String(item || "").trim(); }).filter(Boolean);
    if (!list.length) return parseSpeechPayload("", templates);
    var i;
    var parsed;
    for (i = 0; i < list.length; i++) {
      parsed = parseSpeechPayload(list[i], templates);
      if (parsed.ok && parsed.kind !== "custom") return parsed;
    }
    for (i = 0; i < list.length; i++) {
      parsed = parseSpeechPayload(list[i], templates);
      if (!parsed.ok && parsed.kind !== "empty") return parsed;
    }
    return parseSpeechPayload(list[0], templates);
  }

  var api = {
    DEFAULT_TEMPLATES: DEFAULT_TEMPLATES,
    normalizeTokens: normalizeTokens,
    parseSpeechPayload: parseSpeechPayload,
    parseBestAlternative: parseBestAlternative,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RackTagSpeech = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
