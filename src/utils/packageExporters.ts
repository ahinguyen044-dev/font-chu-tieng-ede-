import {TELEX_MAPPING_SPEC} from '../data/telexMapping';

export type TelexExportPreset = 'telex-ede' | 'telex-v';

function expandCaseVariants(
  shortcut: string,
  upperChar: string,
  lowerChar: string
): Array<{trigger: string; output: string}> {
  const clean = shortcut.trim();
  if (!clean || clean.includes(' ')) return [];
  const firstUpper = clean[0].toUpperCase() + clean.slice(1);
  const allUpper = clean.toUpperCase();
  const pairs: Array<{trigger: string; output: string}> = [
    {trigger: clean, output: lowerChar},
    {trigger: firstUpper, output: upperChar},
  ];
  if (allUpper !== firstUpper) {
    pairs.push({trigger: allUpper, output: upperChar});
  }
  return pairs;
}

function collectHotstrings(preset: TelexExportPreset): Array<{trigger: string; output: string}> {
  const seen = new Set<string>();
  const result: Array<{trigger: string; output: string}> = [];

  for (const row of TELEX_MAPPING_SPEC) {
    const primary = preset === 'telex-ede' ? row.telexEdePrimary : row.telexVPrimary;
    const alts = preset === 'telex-ede' ? row.telexEdeAlts : row.telexVAlts;
    const candidates = [primary, ...alts];

    for (const candidate of candidates) {
      for (const pair of expandCaseVariants(candidate, row.charUpper, row.charLower)) {
        if (!seen.has(pair.trigger)) {
          seen.add(pair.trigger);
          result.push(pair);
        }
      }
    }
  }

  // Sort longer triggers first so AutoHotkey / UniKey match multi-char triggers (owq, uwq, eew) cleanly
  return result.sort((a, b) => b.trigger.length - a.trigger.length);
}

export function generateAutoHotkeyV2Script(preset: TelexExportPreset): string {
  const baseHotstrings = collectHotstrings(preset);
  // In AutoHotkey immediate hotstrings (:*:), triggers sharing a prefix with another immediate
  // hotstring (like owq sharing ow, or eew sharing ee) fire on the shorter prefix first.
  // Filter to prefix-free immediate triggers and provide dedicated 2-key triggers for ơ̆/ư̆.
  const immediateMap = new Map<string, string>();
  for (const item of baseHotstrings) {
    immediateMap.set(item.trigger, item.output);
  }

  const safePairs: Array<{trigger: string; output: string}> =
    preset === 'telex-ede'
      ? [
          {trigger: 'bb', output: 'ƀ'},
          {trigger: 'Bb', output: 'Ƀ'},
          {trigger: 'BB', output: 'Ƀ'},
          {trigger: 'cc', output: 'č'},
          {trigger: 'Cc', output: 'Č'},
          {trigger: 'CC', output: 'Č'},
          {trigger: 'nn', output: 'ñ'},
          {trigger: 'Nn', output: 'Ñ'},
          {trigger: 'NN', output: 'Ñ'},
          {trigger: 'dd', output: 'đ'},
          {trigger: 'Dd', output: 'Đ'},
          {trigger: 'DD', output: 'Đ'},
          {trigger: 'aa', output: 'â'},
          {trigger: 'Aa', output: 'Â'},
          {trigger: 'AA', output: 'Â'},
          {trigger: 'aw', output: 'ă'},
          {trigger: 'Aw', output: 'Ă'},
          {trigger: 'AW', output: 'Ă'},
          {trigger: 'ee', output: 'ê'},
          {trigger: 'Ee', output: 'Ê'},
          {trigger: 'EE', output: 'Ê'},
          {trigger: 'ew', output: 'ĕ'},
          {trigger: 'Ew', output: 'Ĕ'},
          {trigger: 'EW', output: 'Ĕ'},
          {trigger: 'ex', output: 'ê\u0306'},
          {trigger: 'Ex', output: 'Ê\u0306'},
          {trigger: 'EX', output: 'Ê\u0306'},
          {trigger: 'iw', output: 'ĭ'},
          {trigger: 'Iw', output: 'Ĭ'},
          {trigger: 'IW', output: 'Ĭ'},
          {trigger: 'oo', output: 'ô'},
          {trigger: 'Oo', output: 'Ô'},
          {trigger: 'OO', output: 'Ô'},
          {trigger: 'ow', output: 'ơ'},
          {trigger: 'Ow', output: 'Ơ'},
          {trigger: 'OW', output: 'Ơ'},
          {trigger: 'oq', output: 'ŏ'},
          {trigger: 'Oq', output: 'Ŏ'},
          {trigger: 'OQ', output: 'Ŏ'},
          {trigger: 'ox', output: 'ô\u0306'},
          {trigger: 'Ox', output: 'Ô\u0306'},
          {trigger: 'OX', output: 'Ô\u0306'},
          {trigger: 'ov', output: 'ơ\u0306'},
          {trigger: 'Ov', output: 'Ơ\u0306'},
          {trigger: 'OV', output: 'Ơ\u0306'},
          {trigger: 'uw', output: 'ư'},
          {trigger: 'Uw', output: 'Ư'},
          {trigger: 'UW', output: 'Ư'},
          {trigger: 'uq', output: 'ŭ'},
          {trigger: 'Uq', output: 'Ŭ'},
          {trigger: 'UQ', output: 'Ŭ'},
          {trigger: 'uv', output: 'ư\u0306'},
          {trigger: 'Uv', output: 'Ư\u0306'},
          {trigger: 'UV', output: 'Ư\u0306'},
        ]
      : [
          {trigger: 'bv', output: 'ƀ'},
          {trigger: 'Bv', output: 'Ƀ'},
          {trigger: 'BV', output: 'Ƀ'},
          {trigger: 'cv', output: 'č'},
          {trigger: 'Cv', output: 'Č'},
          {trigger: 'CV', output: 'Č'},
          {trigger: 'nv', output: 'ñ'},
          {trigger: 'Nv', output: 'Ñ'},
          {trigger: 'NV', output: 'Ñ'},
          {trigger: 'dd', output: 'đ'},
          {trigger: 'Dd', output: 'Đ'},
          {trigger: 'DD', output: 'Đ'},
          {trigger: 'aa', output: 'â'},
          {trigger: 'Aa', output: 'Â'},
          {trigger: 'AA', output: 'Â'},
          {trigger: 'aw', output: 'ă'},
          {trigger: 'Aw', output: 'Ă'},
          {trigger: 'AW', output: 'Ă'},
          {trigger: 'ee', output: 'ê'},
          {trigger: 'Ee', output: 'Ê'},
          {trigger: 'EE', output: 'Ê'},
          {trigger: 'ev', output: 'ĕ'},
          {trigger: 'Ev', output: 'Ĕ'},
          {trigger: 'EV', output: 'Ĕ'},
          {trigger: 'ex', output: 'ê\u0306'},
          {trigger: 'Ex', output: 'Ê\u0306'},
          {trigger: 'EX', output: 'Ê\u0306'},
          {trigger: 'iv', output: 'ĭ'},
          {trigger: 'Iv', output: 'Ĭ'},
          {trigger: 'IV', output: 'Ĭ'},
          {trigger: 'oo', output: 'ô'},
          {trigger: 'Oo', output: 'Ô'},
          {trigger: 'OO', output: 'Ô'},
          {trigger: 'ow', output: 'ơ'},
          {trigger: 'Ow', output: 'Ơ'},
          {trigger: 'OW', output: 'Ơ'},
          {trigger: 'ov', output: 'ŏ'},
          {trigger: 'Ov', output: 'Ŏ'},
          {trigger: 'OV', output: 'Ŏ'},
          {trigger: 'ox', output: 'ô\u0306'},
          {trigger: 'Ox', output: 'Ô\u0306'},
          {trigger: 'OX', output: 'Ô\u0306'},
          {trigger: 'oq', output: 'ơ\u0306'},
          {trigger: 'Oq', output: 'Ơ\u0306'},
          {trigger: 'OQ', output: 'Ơ\u0306'},
          {trigger: 'uw', output: 'ư'},
          {trigger: 'Uw', output: 'Ư'},
          {trigger: 'UW', output: 'Ư'},
          {trigger: 'uv', output: 'ŭ'},
          {trigger: 'Uv', output: 'Ŭ'},
          {trigger: 'UV', output: 'Ŭ'},
          {trigger: 'uq', output: 'ư\u0306'},
          {trigger: 'Uq', output: 'Ư\u0306'},
          {trigger: 'UQ', output: 'Ư\u0306'},
        ];

  const presetLabel =
    preset === 'telex-ede'
      ? 'Telex Ê Đê (bb→ƀ, cc→č, nn→ñ, ex→ê̆, ox→ô̆, ov→ơ̆, uv→ư̆)'
      : 'Telex Hậu tố V (bv→ƀ, cv→č, nv→ñ, ev→ĕ, ov→ŏ, oq→ơ̆, uq→ư̆)';

  const lines = [
    '; ============================================================================',
    '; Klei Êđê — Bộ gõ tiếng Ê Đê chạy khay hệ thống Windows (giống UniKey)',
    `; Kiểu gõ: ${presetLabel}`,
    '; Hướng dẫn:',
    ';   1. Tạm tắt hoặc chuyển UniKey sang chế độ Tiếng Anh (E) để tránh xung đột.',
    ';   2. Cài AutoHotkey v2 (autohotkey.com) rồi nháy đúp mở tệp .ahk này.',
    ';   3. Nhấn F9 bất kỳ lúc nào để Bật / Tạm dừng gõ tiếng Ê Đê trong Word, Docs, Zalo.',
    '; ============================================================================',
    '#Requires AutoHotkey v2.0',
    '#SingleInstance Force',
    'SendMode "Input"',
    '',
    'global EdeActive := true',
    'A_IconTip := "Klei Êđê: ĐANG BẬT (Nhấn F9 để tạm dừng)"',
    '',
    'F9:: {',
    '    global EdeActive',
    '    EdeActive := !EdeActive',
    '    A_IconTip := EdeActive ? "Klei Êđê: ĐANG BẬT (F9)" : "Klei Êđê: TẠM DỪNG (F9)"',
    '    ToolTip(EdeActive ? "Klei Êđê: ĐANG BẬT" : "Klei Êđê: TẠM DỪNG")',
    '    SetTimer(() => ToolTip(), -1500)',
    '}',
    '',
    '#HotIf EdeActive',
    '',
    ...safePairs.map((h) => `:?*C:${h.trigger}::${h.output}`),
    '',
    '#HotIf',
    '',
  ];

  return lines.join('\r\n');
}

export function generateUniKeyMacroText(preset: TelexExportPreset): string {
  const hotstrings = collectHotstrings(preset);
  const header = [
    ';DO NOT DELETE THIS LINE*** version=1 ***',
    `; Klei Êđê - Bảng gõ tắt UniKey / EVKey (${preset === 'telex-ede' ? 'Chuẩn Telex Ê Đê' : 'Hậu tố V'})`,
  ];

  const rows = hotstrings.map((h) => `${h.trigger}:${h.output}`);
  return [...header, ...rows, ''].join('\r\n');
}

export function generateJsonMapping(preset: TelexExportPreset): string {
  const payload = {
    name: 'Klei Êđê Telex Mapping',
    preset,
    unicodeNormalization: 'NFC + U+0306 (Combining Breve)',
    mappings: TELEX_MAPPING_SPEC.map((item) => ({
      id: item.id,
      category: item.categoryLabel,
      upper: item.charUpper,
      lower: item.charLower,
      unicode: [item.unicodeUpper, item.unicodeLower],
      shortcut: preset === 'telex-ede' ? item.telexEdePrimary : item.telexVPrimary,
      alternates: preset === 'telex-ede' ? item.telexEdeAlts : item.telexVAlts,
      vni: item.vniShortcut,
      example: item.exampleWord,
      meaning: item.exampleMeaning,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadTextFile(filename: string, content: string, withUtf8Bom = false): void {
  const finalContent = withUtf8Bom ? `\uFEFF${content}` : content;
  const blob = new Blob([finalContent], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
