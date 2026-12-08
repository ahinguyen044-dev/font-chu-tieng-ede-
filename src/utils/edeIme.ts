export type ImeMode = 'telex-ede' | 'telex-v' | 'vni-ede' | 'telex-bilingual' | 'raw';

export interface ImeTransformResult {
  handled: boolean;
  nextText: string;
  nextCursor: number;
  ruleLabel?: string;
}

const BREVE = '\u0306';

const COMBINING_BREVE_BASES: Record<string, string> = {
  [`ê${BREVE}`]: 'ê',
  [`Ê${BREVE}`]: 'Ê',
  [`ô${BREVE}`]: 'ô',
  [`Ô${BREVE}`]: 'Ô',
  [`ơ${BREVE}`]: 'ơ',
  [`Ơ${BREVE}`]: 'Ơ',
  [`ư${BREVE}`]: 'ư',
  [`Ư${BREVE}`]: 'Ư',
};

const BASE_TO_PLAIN: Record<string, string> = {
  ƀ: 'b',
  Ƀ: 'B',
  č: 'c',
  Č: 'C',
  đ: 'd',
  Đ: 'D',
  ñ: 'n',
  Ñ: 'N',
  ă: 'a',
  Ă: 'A',
  â: 'a',
  Â: 'A',
  ĕ: 'e',
  Ĕ: 'E',
  ê: 'e',
  Ê: 'E',
  ĭ: 'i',
  Ĭ: 'I',
  ŏ: 'o',
  Ŏ: 'O',
  ô: 'o',
  Ô: 'O',
  ơ: 'o',
  Ơ: 'O',
  ŭ: 'u',
  Ŭ: 'U',
  ư: 'u',
  Ư: 'U',
  [`ê${BREVE}`]: 'e',
  [`Ê${BREVE}`]: 'E',
  [`ô${BREVE}`]: 'o',
  [`Ô${BREVE}`]: 'O',
  [`ơ${BREVE}`]: 'o',
  [`Ơ${BREVE}`]: 'O',
  [`ư${BREVE}`]: 'u',
  [`Ư${BREVE}`]: 'U',
};

// Vietnamese tonal table for optional bilingual Việt–Ê Đê mode
const VIET_TONE_TABLE: Record<string, [string, string, string, string, string]> = {
  a: ['á', 'à', 'ả', 'ã', 'ạ'],
  A: ['Á', 'À', 'Ả', 'Ã', 'Ạ'],
  ă: ['ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'],
  Ă: ['Ắ', 'Ằ', 'Ẳ', 'Ẵ', 'Ặ'],
  â: ['ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'],
  Â: ['Ấ', 'Ầ', 'Ẩ', 'Ẫ', 'Ậ'],
  e: ['é', 'è', 'ẻ', 'ẽ', 'ẹ'],
  E: ['É', 'È', 'Ẻ', 'Ẽ', 'Ẹ'],
  ê: ['ế', 'ề', 'ể', 'ễ', 'ệ'],
  Ê: ['Ế', 'Ề', 'Ể', 'Ễ', 'Ệ'],
  i: ['í', 'ì', 'ỉ', 'ĩ', 'ị'],
  I: ['Í', 'Ì', 'Ỉ', 'Ĩ', 'Ị'],
  o: ['ó', 'ò', 'ỏ', 'õ', 'ọ'],
  O: ['Ó', 'Ò', 'Ỏ', 'Õ', 'Ọ'],
  ô: ['ố', 'ồ', 'ổ', 'ỗ', 'ộ'],
  Ô: ['Ố', 'Ồ', 'Ổ', 'Ỗ', 'Ộ'],
  ơ: ['ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
  Ơ: ['Ớ', 'Ờ', 'Ở', 'Ỡ', 'Ợ'],
  u: ['ú', 'ù', 'ủ', 'ũ', 'ụ'],
  U: ['Ú', 'Ù', 'Ủ', 'Ũ', 'Ụ'],
  ư: ['ứ', 'ừ', 'ử', 'ữ', 'ự'],
  Ư: ['Ứ', 'Ừ', 'Ử', 'Ữ', 'Ự'],
  y: ['ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ'],
  Y: ['Ý', 'Ỳ', 'Ỷ', 'Ỹ', 'Ỵ'],
};

const TONE_KEY_INDEX: Record<string, number> = {
  s: 0,
  f: 1,
  r: 2,
  x: 3,
  j: 4,
};

const TONED_TO_BASE = new Map<string, {base: string; toneIdx: number}>();
for (const [base, tones] of Object.entries(VIET_TONE_TABLE)) {
  tones.forEach((tonedChar, idx) => {
    TONED_TO_BASE.set(tonedChar, {base, toneIdx: idx});
  });
}

function getPrevToken(before: string): string {
  if (before.length >= 2) {
    const lastTwo = before.slice(-2);
    if (COMBINING_BREVE_BASES[lastTwo]) {
      return lastTwo;
    }
  }
  return before.slice(-1);
}

function replaceTail(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  tailLen: number,
  replacement: string,
  ruleLabel?: string
): ImeTransformResult {
  const before = text.slice(0, cursorStart - tailLen);
  const after = text.slice(cursorEnd);
  const nextText = before + replacement + after;
  const nextCursor = before.length + replacement.length;
  return {
    handled: true,
    nextText,
    nextCursor,
    ruleLabel,
  };
}

function applyTelexEde(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  key: string,
  allowVietTones: boolean
): ImeTransformResult {
  const before = text.slice(0, cursorStart);
  if (!before) {
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  const prev = getPrevToken(before);
  const prevLen = prev.length;
  const lowerKey = key.toLowerCase();

  // Undo / strip diacritic with 'z'
  if (lowerKey === 'z') {
    const tonedInfo = allowVietTones ? TONED_TO_BASE.get(prev) : undefined;
    if (tonedInfo) {
      const plain = BASE_TO_PLAIN[tonedInfo.base] ?? tonedInfo.base;
      return replaceTail(text, cursorStart, cursorEnd, prevLen, plain, `${prev} + z → ${plain}`);
    }
    if (BASE_TO_PLAIN[prev]) {
      const plain = BASE_TO_PLAIN[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, plain, `${prev} + z → ${plain}`);
    }
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  // Double consonant & circumflex transformations
  if (lowerKey === 'b') {
    if (prev === 'b' || prev === 'B') {
      const target = prev === 'B' ? 'Ƀ' : 'ƀ';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ƀ' || prev === 'Ƀ') {
      const base = prev === 'Ƀ' ? 'B' : 'b';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'c') {
    if (prev === 'c' || prev === 'C') {
      const target = prev === 'C' ? 'Č' : 'č';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'č' || prev === 'Č') {
      const base = prev === 'Č' ? 'C' : 'c';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'd') {
    if (prev === 'd' || prev === 'D') {
      const target = prev === 'D' ? 'Đ' : 'đ';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'đ' || prev === 'Đ') {
      const base = prev === 'Đ' ? 'D' : 'd';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'n') {
    if (prev === 'n' || prev === 'N') {
      const target = prev === 'N' ? 'Ñ' : 'ñ';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ñ' || prev === 'Ñ') {
      const base = prev === 'Ñ' ? 'N' : 'n';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'a') {
    if (prev === 'a' || prev === 'A') {
      const target = prev === 'A' ? 'Â' : 'â';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'â' || prev === 'Â') {
      const base = prev === 'Â' ? 'A' : 'a';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'e') {
    if (prev === 'e' || prev === 'E') {
      const target = prev === 'E' ? 'Ê' : 'ê';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ê' || prev === 'Ê') {
      const base = prev === 'Ê' ? 'E' : 'e';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'o') {
    if (prev === 'o' || prev === 'O') {
      const target = prev === 'O' ? 'Ô' : 'ô';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ô' || prev === 'Ô') {
      const base = prev === 'Ô' ? 'O' : 'o';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  // 'w' triggers breve (ă, ĕ, ĭ, ê̆, ô̆, ơ̆, ư̆) or horn (ơ, ư)
  if (lowerKey === 'w') {
    const mapW: Record<string, string> = {
      a: 'ă',
      A: 'Ă',
      e: 'ĕ',
      E: 'Ĕ',
      i: 'ĭ',
      I: 'Ĭ',
      o: 'ơ',
      O: 'Ơ',
      u: 'ư',
      U: 'Ư',
      ŏ: `ơ${BREVE}`,
      Ŏ: `Ơ${BREVE}`,
      ŭ: `ư${BREVE}`,
      Ŭ: `Ư${BREVE}`,
      ê: `ê${BREVE}`,
      Ê: `Ê${BREVE}`,
      ô: `ô${BREVE}`,
      Ô: `Ô${BREVE}`,
    };
    if (mapW[prev]) {
      const target = mapW[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, target, `${prev} + ${key} → ${target}`);
    }
    const undoW: Record<string, string> = {
      ă: 'a',
      Ă: 'A',
      ĕ: 'e',
      Ĕ: 'E',
      ĭ: 'i',
      Ĭ: 'I',
      ơ: 'o',
      Ơ: 'O',
      ư: 'u',
      Ư: 'U',
      [`ê${BREVE}`]: 'ê',
      [`Ê${BREVE}`]: 'Ê',
      [`ô${BREVE}`]: 'ô',
      [`Ô${BREVE}`]: 'Ô',
      [`ơ${BREVE}`]: 'ơ',
      [`Ơ${BREVE}`]: 'Ơ',
      [`ư${BREVE}`]: 'ư',
      [`Ư${BREVE}`]: 'Ư',
    };
    if (undoW[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undoW[prev] + key);
    }
  }

  // 'q' triggers breve on o, u, ơ, ư, ê, ô (oq→ŏ, uq→ŭ, owq→ơ̆, uwq→ư̆, eeq→ê̆, ooq→ô̆)
  if (lowerKey === 'q') {
    const mapQ: Record<string, string> = {
      o: 'ŏ',
      O: 'Ŏ',
      u: 'ŭ',
      U: 'Ŭ',
      ơ: `ơ${BREVE}`,
      Ơ: `Ơ${BREVE}`,
      ư: `ư${BREVE}`,
      Ư: `Ư${BREVE}`,
      ê: `ê${BREVE}`,
      Ê: `Ê${BREVE}`,
      ô: `ô${BREVE}`,
      Ô: `Ô${BREVE}`,
    };
    if (mapQ[prev]) {
      const target = mapQ[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, target, `${prev} + ${key} → ${target}`);
    }
    const undoQ: Record<string, string> = {
      ŏ: 'o',
      Ŏ: 'O',
      ŭ: 'u',
      Ŭ: 'U',
      [`ơ${BREVE}`]: 'ơ',
      [`Ơ${BREVE}`]: 'Ơ',
      [`ư${BREVE}`]: 'ư',
      [`Ư${BREVE}`]: 'Ư',
      [`ê${BREVE}`]: 'ê',
      [`Ê${BREVE}`]: 'Ê',
      [`ô${BREVE}`]: 'ô',
      [`Ô${BREVE}`]: 'Ô',
    };
    if (undoQ[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undoQ[prev] + key);
    }
  }

  // In pure Ê Đê Telex (EdeKey/TnKey), 'x' creates combined breve vowels (ex→ê̆, ox→ô̆, owx→ơ̆, uwx→ư̆)
  if (!allowVietTones && lowerKey === 'x') {
    const mapX: Record<string, string> = {
      e: `ê${BREVE}`,
      E: `Ê${BREVE}`,
      ê: `ê${BREVE}`,
      Ê: `Ê${BREVE}`,
      o: `ô${BREVE}`,
      O: `Ô${BREVE}`,
      ô: `ô${BREVE}`,
      Ô: `Ô${BREVE}`,
      ơ: `ơ${BREVE}`,
      Ơ: `Ơ${BREVE}`,
      ư: `ư${BREVE}`,
      Ư: `Ư${BREVE}`,
    };
    if (mapX[prev]) {
      const target = mapX[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, target, `${prev} + ${key} → ${target}`);
    }
    const undoX: Record<string, string> = {
      [`ê${BREVE}`]: 'e',
      [`Ê${BREVE}`]: 'E',
      [`ô${BREVE}`]: 'o',
      [`Ô${BREVE}`]: 'O',
      [`ơ${BREVE}`]: 'ơ',
      [`Ơ${BREVE}`]: 'Ơ',
      [`ư${BREVE}`]: 'ư',
      [`Ư${BREVE}`]: 'Ư',
    };
    if (undoX[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undoX[prev] + key);
    }
  }

  // Optional Vietnamese tone keys in bilingual mode (s, f, r, x, j)
  if (allowVietTones && TONE_KEY_INDEX[lowerKey] !== undefined) {
    const toneIdx = TONE_KEY_INDEX[lowerKey];
    const existing = TONED_TO_BASE.get(prev);
    if (existing) {
      if (existing.toneIdx === toneIdx) {
        return replaceTail(text, cursorStart, cursorEnd, prevLen, existing.base + key);
      }
      const nextToned = VIET_TONE_TABLE[existing.base]?.[toneIdx];
      if (nextToned) {
        return replaceTail(text, cursorStart, cursorEnd, prevLen, nextToned, `${prev} + ${key} → ${nextToned}`);
      }
    }
    const nextToned = VIET_TONE_TABLE[prev]?.[toneIdx];
    if (nextToned) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, nextToned, `${prev} + ${key} → ${nextToned}`);
    }
  }

  return {handled: false, nextText: text, nextCursor: cursorEnd};
}

function applyVniEde(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  key: string
): ImeTransformResult {
  const before = text.slice(0, cursorStart);
  if (!before) {
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }
  const prev = getPrevToken(before);
  const prevLen = prev.length;

  if (key === '0') {
    if (BASE_TO_PLAIN[prev]) {
      const plain = BASE_TO_PLAIN[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, plain, `${prev} + 0 → ${plain}`);
    }
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  // 6: circumflex (â, ê, ô) or combine circumflex onto breve (ĕ→ê̆, ŏ→ô̆)
  if (key === '6') {
    const map6: Record<string, string> = {
      a: 'â',
      A: 'Â',
      e: 'ê',
      E: 'Ê',
      o: 'ô',
      O: 'Ô',
      ĕ: `ê${BREVE}`,
      Ĕ: `Ê${BREVE}`,
      ŏ: `ô${BREVE}`,
      Ŏ: `Ô${BREVE}`,
    };
    if (map6[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, map6[prev], `${prev} + 6 → ${map6[prev]}`);
    }
    const undo6: Record<string, string> = {
      â: 'a',
      Â: 'A',
      ê: 'e',
      Ê: 'E',
      ô: 'o',
      Ô: 'O',
      [`ê${BREVE}`]: 'ĕ',
      [`Ê${BREVE}`]: 'Ĕ',
      [`ô${BREVE}`]: 'ŏ',
      [`Ô${BREVE}`]: 'Ŏ',
    };
    if (undo6[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undo6[prev] + key);
    }
  }

  // 7: horn (ơ, ư) or combine horn onto breve (ŏ→ơ̆, ŭ→ư̆)
  if (key === '7') {
    const map7: Record<string, string> = {
      o: 'ơ',
      O: 'Ơ',
      u: 'ư',
      U: 'Ư',
      ŏ: `ơ${BREVE}`,
      Ŏ: `Ơ${BREVE}`,
      ŭ: `ư${BREVE}`,
      Ŭ: `Ư${BREVE}`,
    };
    if (map7[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, map7[prev], `${prev} + 7 → ${map7[prev]}`);
    }
    const undo7: Record<string, string> = {
      ơ: 'o',
      Ơ: 'O',
      ư: 'u',
      Ư: 'U',
      [`ơ${BREVE}`]: 'ŏ',
      [`Ơ${BREVE}`]: 'Ŏ',
      [`ư${BREVE}`]: 'ŭ',
      [`Ư${BREVE}`]: 'Ŭ',
    };
    if (undo7[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undo7[prev] + key);
    }
  }

  // 8: breve (ă, ĕ, ĭ, ŏ, ŭ, ê̆, ô̆, ơ̆, ư̆)
  if (key === '8') {
    const map8: Record<string, string> = {
      a: 'ă',
      A: 'Ă',
      e: 'ĕ',
      E: 'Ĕ',
      i: 'ĭ',
      I: 'Ĭ',
      o: 'ŏ',
      O: 'Ŏ',
      u: 'ŭ',
      U: 'Ŭ',
      ê: `ê${BREVE}`,
      Ê: `Ê${BREVE}`,
      ô: `ô${BREVE}`,
      Ô: `Ô${BREVE}`,
      ơ: `ơ${BREVE}`,
      Ơ: `Ơ${BREVE}`,
      ư: `ư${BREVE}`,
      Ư: `Ư${BREVE}`,
    };
    if (map8[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, map8[prev], `${prev} + 8 → ${map8[prev]}`);
    }
    const undo8: Record<string, string> = {
      ă: 'a',
      Ă: 'A',
      ĕ: 'e',
      Ĕ: 'E',
      ĭ: 'i',
      Ĭ: 'I',
      ŏ: 'o',
      Ŏ: 'O',
      ŭ: 'u',
      Ŭ: 'U',
      [`ê${BREVE}`]: 'ê',
      [`Ê${BREVE}`]: 'Ê',
      [`ô${BREVE}`]: 'ô',
      [`Ô${BREVE}`]: 'Ô',
      [`ơ${BREVE}`]: 'ơ',
      [`Ơ${BREVE}`]: 'Ơ',
      [`ư${BREVE}`]: 'ư',
      [`Ư${BREVE}`]: 'Ư',
    };
    if (undo8[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undo8[prev] + key);
    }
  }

  // 9: special Ê Đê consonants (ƀ, č, đ, ñ)
  if (key === '9') {
    const map9: Record<string, string> = {
      b: 'ƀ',
      B: 'Ƀ',
      c: 'č',
      C: 'Č',
      d: 'đ',
      D: 'Đ',
      n: 'ñ',
      N: 'Ñ',
    };
    if (map9[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, map9[prev], `${prev} + 9 → ${map9[prev]}`);
    }
    const undo9: Record<string, string> = {
      ƀ: 'b',
      Ƀ: 'B',
      č: 'c',
      Č: 'C',
      đ: 'd',
      Đ: 'D',
      ñ: 'n',
      Ñ: 'N',
    };
    if (undo9[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undo9[prev] + key);
    }
  }

  return {handled: false, nextText: text, nextCursor: cursorEnd};
}

function applyTelexV(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  key: string
): ImeTransformResult {
  const before = text.slice(0, cursorStart);
  if (!before) {
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  const prev = getPrevToken(before);
  const prevLen = prev.length;
  const lowerKey = key.toLowerCase();

  if (lowerKey === 'z') {
    if (BASE_TO_PLAIN[prev]) {
      const plain = BASE_TO_PLAIN[prev];
      return replaceTail(text, cursorStart, cursorEnd, prevLen, plain, `${prev} + z → ${plain}`);
    }
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  // Standard double-letter circumflex + dd → đ
  if (lowerKey === 'd') {
    if (prev === 'd' || prev === 'D') {
      const target = prev === 'D' ? 'Đ' : 'đ';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'đ' || prev === 'Đ') {
      const base = prev === 'Đ' ? 'D' : 'd';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'a') {
    if (prev === 'a' || prev === 'A') {
      const target = prev === 'A' ? 'Â' : 'â';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'â' || prev === 'Â') {
      const base = prev === 'Â' ? 'A' : 'a';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'e') {
    if (prev === 'e' || prev === 'E') {
      const target = prev === 'E' ? 'Ê' : 'ê';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ê' || prev === 'Ê') {
      const base = prev === 'Ê' ? 'E' : 'e';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'o') {
    if (prev === 'o' || prev === 'O') {
      const target = prev === 'O' ? 'Ô' : 'ô';
      return replaceTail(text, cursorStart, cursorEnd, 1, target, `${prev}${key} → ${target}`);
    }
    if (prev === 'ô' || prev === 'Ô') {
      const base = prev === 'Ô' ? 'O' : 'o';
      return replaceTail(text, cursorStart, cursorEnd, 1, base + key);
    }
  }

  if (lowerKey === 'w') {
    const mapW: Record<string, string> = {
      a: 'ă',
      A: 'Ă',
      e: 'ĕ',
      E: 'Ĕ',
      i: 'ĭ',
      I: 'Ĭ',
      o: 'ơ',
      O: 'Ơ',
      u: 'ư',
      U: 'Ư',
    };
    if (mapW[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, mapW[prev], `${prev} + ${key} → ${mapW[prev]}`);
    }
    const undoW: Record<string, string> = {
      ă: 'a',
      Ă: 'A',
      ĕ: 'e',
      Ĕ: 'E',
      ĭ: 'i',
      Ĭ: 'I',
      ơ: 'o',
      Ơ: 'O',
      ư: 'u',
      Ư: 'U',
    };
    if (undoW[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undoW[prev] + key);
    }
  }

  // 'v' creates special Ê Đê consonants (bv, cv, nv) and breve vowels (av, ev, iv, ov, uv, êv, ôv, ơv, ưv)
  if (lowerKey === 'v') {
    const mapV: Record<string, string> = {
      b: 'ƀ',
      B: 'Ƀ',
      c: 'č',
      C: 'Č',
      d: 'đ',
      D: 'Đ',
      n: 'ñ',
      N: 'Ñ',
      a: 'ă',
      A: 'Ă',
      e: 'ĕ',
      E: 'Ĕ',
      i: 'ĭ',
      I: 'Ĭ',
      o: 'ŏ',
      O: 'Ŏ',
      u: 'ŭ',
      U: 'Ŭ',
      ê: `ê${BREVE}`,
      Ê: `Ê${BREVE}`,
      ô: `ô${BREVE}`,
      Ô: `Ô${BREVE}`,
      ơ: `ơ${BREVE}`,
      Ơ: `Ơ${BREVE}`,
      ư: `ư${BREVE}`,
      Ư: `Ư${BREVE}`,
    };
    if (mapV[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, mapV[prev], `${prev} + ${key} → ${mapV[prev]}`);
    }
    const undoV: Record<string, string> = {
      ƀ: 'b',
      Ƀ: 'B',
      č: 'c',
      Č: 'C',
      đ: 'd',
      Đ: 'D',
      ñ: 'n',
      Ñ: 'N',
      ă: 'a',
      Ă: 'A',
      ĕ: 'e',
      Ĕ: 'E',
      ĭ: 'i',
      Ĭ: 'I',
      ŏ: 'o',
      Ŏ: 'O',
      ŭ: 'u',
      Ŭ: 'U',
      [`ê${BREVE}`]: 'ê',
      [`Ê${BREVE}`]: 'Ê',
      [`ô${BREVE}`]: 'ô',
      [`Ô${BREVE}`]: 'Ô',
      [`ơ${BREVE}`]: 'ơ',
      [`Ơ${BREVE}`]: 'Ơ',
      [`ư${BREVE}`]: 'ư',
      [`Ư${BREVE}`]: 'Ư',
    };
    if (undoV[prev]) {
      return replaceTail(text, cursorStart, cursorEnd, prevLen, undoV[prev] + key);
    }
  }

  return {handled: false, nextText: text, nextCursor: cursorEnd};
}

export function processEdeKeyInput(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  key: string,
  mode: ImeMode
): ImeTransformResult {
  if (mode === 'raw' || key.length !== 1) {
    return {handled: false, nextText: text, nextCursor: cursorEnd};
  }

  // Only transform on collapsed or selected text (prevents accidental corruption)
  if (mode === 'telex-ede') {
    return applyTelexEde(text, cursorStart, cursorEnd, key, false);
  }
  if (mode === 'telex-v') {
    return applyTelexV(text, cursorStart, cursorEnd, key);
  }
  if (mode === 'telex-bilingual') {
    return applyTelexEde(text, cursorStart, cursorEnd, key, true);
  }
  if (mode === 'vni-ede') {
    return applyVniEde(text, cursorStart, cursorEnd, key);
  }

  return {handled: false, nextText: text, nextCursor: cursorEnd};
}

export function insertTextAtCursor(
  text: string,
  cursorStart: number,
  cursorEnd: number,
  insert: string
): {nextText: string; nextCursor: number} {
  const before = text.slice(0, cursorStart);
  const after = text.slice(cursorEnd);
  return {
    nextText: before + insert + after,
    nextCursor: before.length + insert.length,
  };
}

export function backspaceAtCursor(
  text: string,
  cursorStart: number,
  cursorEnd: number
): {nextText: string; nextCursor: number} {
  if (cursorStart !== cursorEnd) {
    const before = text.slice(0, cursorStart);
    const after = text.slice(cursorEnd);
    return {nextText: before + after, nextCursor: cursorStart};
  }
  if (cursorStart === 0) {
    return {nextText: text, nextCursor: 0};
  }
  const before = text.slice(0, cursorStart);
  const prev = getPrevToken(before);
  const nextBefore = before.slice(0, before.length - prev.length);
  return {
    nextText: nextBefore + text.slice(cursorEnd),
    nextCursor: nextBefore.length,
  };
}
