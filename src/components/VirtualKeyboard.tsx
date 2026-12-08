import {ArrowUp, CornerDownLeft, Delete, Space} from 'lucide-react';
import {QUICK_EDE_CHARS} from '../data/edeData';
import type {ImeMode} from '../utils/edeIme';

interface VirtualKeyboardProps {
  shiftActive: boolean;
  capsLock: boolean;
  mode: ImeMode;
  activePhysicalKey: string | null;
  onToggleShift: () => void;
  onToggleCapsLock: () => void;
  onInsertDirectChar: (char: string) => void;
  onPressVirtualKey: (key: string) => void;
  onBackspace: () => void;
}

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const TOP_ROW = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
const HOME_ROW = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
const BOTTOM_ROW = ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'];

const VNI_KEY_HINTS: Record<string, string> = {
  '6': 'mũ',
  '7': 'móc',
  '8': 'trăng',
  '9': 'ƀ č đ ñ',
  '0': 'xóa',
};

const TELEX_KEY_HINTS: Record<string, string> = {
  q: 'ŏ ŭ',
  w: 'ă ĕ ĭ ơ ư',
  x: 'ê̆ ô̆',
  z: 'xóa dấu',
};

const TELEX_V_KEY_HINTS: Record<string, string> = {
  v: 'ƀ č ñ ĕ ŏ',
  w: 'ă ơ ư',
  z: 'xóa dấu',
};

export function VirtualKeyboard({
  shiftActive,
  capsLock,
  mode,
  activePhysicalKey,
  onToggleShift,
  onToggleCapsLock,
  onInsertDirectChar,
  onPressVirtualKey,
  onBackspace,
}: VirtualKeyboardProps) {
  const isUppercase = shiftActive !== capsLock;

  const renderLetterKey = (k: string) => {
    const displayChar = /[a-z]/.test(k) ? (isUppercase ? k.toUpperCase() : k) : k;
    const isHighlighted =
      activePhysicalKey !== null && activePhysicalKey.toLowerCase() === k.toLowerCase();
    const hint =
      mode === 'vni-ede'
        ? VNI_KEY_HINTS[k]
        : mode === 'telex-v'
          ? TELEX_V_KEY_HINTS[k]
          : mode === 'telex-ede' || mode === 'telex-bilingual'
            ? TELEX_KEY_HINTS[k]
            : undefined;

    return (
      <button
        key={k}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onPressVirtualKey(displayChar)}
        className={`relative flex h-11 min-w-[32px] flex-1 flex-col items-center justify-center rounded-lg border text-sm font-medium transition-transform duration-100 select-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 active:translate-y-px ${
          isHighlighted
            ? 'border-red-700 bg-red-50 text-red-900 shadow-none'
            : 'border-slate-200 bg-white text-slate-900 shadow-[0_1px_0_#cbd5e1] hover:bg-slate-50'
        }`}
      >
        <span className="leading-none">{displayChar}</span>
        {hint && (
          <span className="mt-0.5 hidden sm:block font-mono text-[9px] leading-none text-slate-400">
            {hint}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="border-t border-slate-200 bg-slate-50/80 p-3 sm:p-4"
      aria-label="Bàn phím ảo tiếng Ê Đê"
    >
      {/* Hàng ký tự đặc trưng Ê Đê - chạm để chèn trực tiếp */}
      <div className="mb-3">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>Chèn nhanh ký tự Ê Đê (giữ Shift để chuyển chữ hoa)</span>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
            {mode === 'vni-ede' ? 'Gợi ý phím VNI' : 'Gợi ý phím Telex'}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9 lg:grid-cols-18">
          {QUICK_EDE_CHARS.map((item) => {
            const char = isUppercase ? item.upper : item.lower;
            const shortcut = mode === 'vni-ede' ? item.vni : item.telex;
            return (
              <button
                key={item.lower}
                type="button"
                title={`Chèn ${char} (${mode === 'vni-ede' ? `VNI: ${item.vni}` : `Telex: ${item.telex}`})`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onInsertDirectChar(char)}
                className="flex h-11 flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-1 text-slate-900 shadow-[0_1px_0_#cbd5e1] transition-colors duration-100 hover:border-red-300 hover:bg-red-50/60 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
              >
                <span className="text-base font-semibold leading-none">{char}</span>
                <span className="mt-1 font-mono text-[9px] leading-none text-slate-400 truncate max-w-full">
                  {shortcut.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bàn phím QWERTY đầy đủ */}
      <div className="space-y-1.5">
        <div className="flex gap-1.5">{NUMBER_ROW.map((k) => renderLetterKey(k))}</div>

        <div className="flex gap-1.5">{TOP_ROW.map((k) => renderLetterKey(k))}</div>

        <div className="flex gap-1.5 px-3 sm:px-6">{HOME_ROW.map((k) => renderLetterKey(k))}</div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleShift}
            aria-pressed={shiftActive}
            title="Chuyển chữ hoa / thường (Shift)"
            className={`flex h-11 min-w-[52px] sm:min-w-[68px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors duration-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 ${
              shiftActive
                ? 'border-red-700 bg-red-700 text-white'
                : 'border-slate-200 bg-slate-100 text-slate-700 shadow-[0_1px_0_#cbd5e1] hover:bg-slate-200/70'
            }`}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Shift</span>
          </button>

          {BOTTOM_ROW.map((k) => renderLetterKey(k))}

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onBackspace}
            aria-label="Xóa lùi một ký tự"
            className="flex h-11 min-w-[52px] sm:min-w-[68px] items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-2 text-slate-700 shadow-[0_1px_0_#cbd5e1] transition-colors duration-100 hover:bg-slate-200/70 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
          >
            <Delete className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleCapsLock}
            aria-pressed={capsLock}
            className={`flex h-11 min-w-[64px] sm:min-w-[84px] items-center justify-center rounded-lg border px-3 text-xs font-medium transition-colors duration-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 ${
              capsLock
                ? 'border-red-700 bg-red-50 text-red-800'
                : 'border-slate-200 bg-slate-100 text-slate-700 shadow-[0_1px_0_#cbd5e1] hover:bg-slate-200/70'
            }`}
          >
            Caps
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertDirectChar(' ')}
            aria-label="Dấu cách"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-500 shadow-[0_1px_0_#cbd5e1] transition-colors duration-100 hover:bg-slate-50 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
          >
            <Space className="h-4 w-4" aria-hidden="true" />
            <span>Khoảng trắng</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertDirectChar('\n')}
            className="flex h-11 min-w-[74px] sm:min-w-[96px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 text-xs font-medium text-slate-700 shadow-[0_1px_0_#cbd5e1] transition-colors duration-100 hover:bg-slate-200/70 active:translate-y-px whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
          >
            <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xuống dòng</span>
          </button>
        </div>
      </div>
    </div>
  );
}
