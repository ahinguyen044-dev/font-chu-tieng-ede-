import {Download, Keyboard, RotateCcw, Trash2} from 'lucide-react';
import type {ChangeEvent, KeyboardEvent, RefObject} from 'react';
import {useEffect, useRef, useState} from 'react';
import {
  backspaceAtCursor,
  insertTextAtCursor,
  processEdeKeyInput,
  type ImeMode,
} from '../utils/edeIme';
import {PWAInstallButton} from './PWAInstallButton';
import {VirtualKeyboard} from './VirtualKeyboard';

interface EdeEditorProps {
  text: string;
  mode: ImeMode;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChangeText: (nextText: string) => void;
  onChangeMode: (nextMode: ImeMode) => void;
  onResetSample: () => void;
}

const MODE_OPTIONS: Array<{id: ImeMode; label: string; shortDesc: string}> = [
  {id: 'telex-ede', label: 'Telex Ê Đê', shortDesc: 'bb→ƀ · cc→č · nn→ñ · owq→ơ̆ · ex→ê̆'},
  {id: 'telex-v', label: 'Telex hậu tố V', shortDesc: 'bv→ƀ · cv→č · nv→ñ · ev→ĕ · eev→ê̆'},
  {id: 'vni-ede', label: 'VNI Ê Đê', shortDesc: '6 mũ · 7 móc · 8 trăng · 9 (ƀ č đ ñ)'},
  {id: 'telex-bilingual', label: 'Song ngữ', shortDesc: 'Telex Ê Đê + thanh điệu s f r x j'},
  {id: 'raw', label: 'Gõ thô', shortDesc: 'Tắt bộ gõ tự động'},
];

type FontFamilyOption = 'sans' | 'serif';
type FontSizeOption = 'sm' | 'md' | 'lg';

export function EdeEditor({
  text,
  mode,
  textareaRef,
  onChangeText,
  onChangeMode,
  onResetSample,
}: EdeEditorProps) {
  const [fontStyle, setFontStyle] = useState<FontFamilyOption>('sans');
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [shiftActive, setShiftActive] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [lastRule, setLastRule] = useState<string | null>(null);
  const [activePhysicalKey, setActivePhysicalKey] = useState<string | null>(null);

  const isComposingRef = useRef(false);
  const pendingCursorRef = useRef<number | null>(null);
  const keyFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (pendingCursorRef.current !== null && textareaRef.current) {
      const pos = pendingCursorRef.current;
      pendingCursorRef.current = null;
      textareaRef.current.setSelectionRange(pos, pos);
    }
  }, [text, textareaRef]);

  useEffect(() => {
    return () => {
      if (keyFlashTimerRef.current !== null) {
        window.clearTimeout(keyFlashTimerRef.current);
      }
    };
  }, []);

  const flashPhysicalKey = (key: string) => {
    setActivePhysicalKey(key);
    if (keyFlashTimerRef.current !== null) {
      window.clearTimeout(keyFlashTimerRef.current);
    }
    keyFlashTimerRef.current = window.setTimeout(() => {
      setActivePhysicalKey(null);
    }, 140);
  };

  const applyCursorAndText = (nextText: string, nextCursor: number, ruleLabel?: string) => {
    pendingCursorRef.current = nextCursor;
    onChangeText(nextText);
    if (ruleLabel) {
      setLastRule(ruleLabel);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || isComposingRef.current) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    if (e.key.length === 1) {
      flashPhysicalKey(e.key);
    }

    if (mode === 'raw' || e.key.length !== 1) {
      return;
    }

    const el = e.currentTarget;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;

    const result = processEdeKeyInput(text, start, end, e.key, mode);
    if (result.handled) {
      e.preventDefault();
      applyCursorAndText(result.nextText, result.nextCursor, result.ruleLabel);
    }
  };

  // Fallback for Android / iOS soft keyboards where keydown reports 'Unidentified'
  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;

    if (isComposingRef.current || mode === 'raw') {
      onChangeText(nextVal);
      return;
    }

    if (nextVal.length === text.length + 1) {
      const cursor = e.target.selectionStart ?? nextVal.length;
      const insertedIdx = cursor - 1;
      if (insertedIdx >= 0) {
        const prevCharAtPos = text.slice(0, insertedIdx) + text.slice(insertedIdx);
        const insertedChar = nextVal[insertedIdx];
        if (
          prevCharAtPos.slice(0, insertedIdx) === nextVal.slice(0, insertedIdx) &&
          prevCharAtPos.slice(insertedIdx) === nextVal.slice(insertedIdx + 1) &&
          insertedChar
        ) {
          const result = processEdeKeyInput(text, insertedIdx, insertedIdx, insertedChar, mode);
          if (result.handled) {
            applyCursorAndText(result.nextText, result.nextCursor, result.ruleLabel);
            return;
          }
        }
      }
    }

    onChangeText(nextVal);
  };

  const getSelection = (): {start: number; end: number} => {
    const el = textareaRef.current;
    if (!el) {
      return {start: text.length, end: text.length};
    }
    return {
      start: el.selectionStart ?? text.length,
      end: el.selectionEnd ?? text.length,
    };
  };

  const handleInsertDirectChar = (char: string) => {
    const {start, end} = getSelection();
    const {nextText, nextCursor} = insertTextAtCursor(text, start, end, char);
    applyCursorAndText(nextText, nextCursor);
    if (shiftActive) {
      setShiftActive(false);
    }
    textareaRef.current?.focus();
  };

  const handlePressVirtualKey = (key: string) => {
    const {start, end} = getSelection();
    const result = processEdeKeyInput(text, start, end, key, mode);
    if (result.handled) {
      applyCursorAndText(result.nextText, result.nextCursor, result.ruleLabel);
    } else {
      const {nextText, nextCursor} = insertTextAtCursor(text, start, end, key);
      applyCursorAndText(nextText, nextCursor);
    }
    if (shiftActive) {
      setShiftActive(false);
    }
    textareaRef.current?.focus();
  };

  const handleBackspace = () => {
    const {start, end} = getSelection();
    const {nextText, nextCursor} = backspaceAtCursor(text, start, end);
    applyCursorAndText(nextText, nextCursor);
    textareaRef.current?.focus();
  };

  const handleDownloadTxt = () => {
    if (!text.trim()) return;
    const blob = new Blob([text], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'van-ban-klei-ede.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = Array.from(text.normalize('NFC')).length;
  const activeModeObj = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];

  const fontSizeClass =
    fontSize === 'sm'
      ? 'text-base leading-relaxed'
      : fontSize === 'lg'
        ? 'text-2xl leading-relaxed'
        : 'text-lg leading-relaxed';

  return (
    <section id="soan-thao" className="mx-auto max-w-[1200px] px-4 pt-6 pb-12 sm:px-6 lg:px-8">
      {/* Tiêu đề gọn, không thừa thãi */}
      <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Bộ gõ tiếng Ê Đê trực tuyến
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Soạn thảo chuẩn Unicode Klei Êđê với 38 chữ cái, hỗ trợ Telex Tây Nguyên, VNI mở rộng và bàn phím ảo.
          </p>
        </div>
        <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          <span>{activeModeObj.shortDesc}</span>
        </div>
      </div>

      {/* Khung làm việc chính: Thanh công cụ + Vùng soạn thảo + Bàn phím ảo */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {/* Thanh công cụ chế độ gõ */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-3 py-2.5 sm:px-4">
          <div
            role="tablist"
            aria-label="Chọn kiểu gõ tiếng Ê Đê"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          >
            {MODE_OPTIONS.map((opt) => {
              const selected = opt.id === mode;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onChangeMode(opt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chuyển kiểu chữ hiển thị */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setFontStyle('sans')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  fontStyle === 'sans'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Không chân
              </button>
              <button
                type="button"
                onClick={() => setFontStyle('serif')}
                className={`rounded px-2.5 py-1 font-serif text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  fontStyle === 'serif'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Có chân
              </button>
            </div>

            {/* Cỡ chữ */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  {id: 'sm', label: 'A-'},
                  {id: 'md', label: 'A'},
                  {id: 'lg', label: 'A+'},
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFontSize(s.id)}
                  aria-label={`Cỡ chữ ${s.id}`}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    fontSize === s.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowKeyboard((v) => !v)}
              aria-pressed={showKeyboard}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 ${
                showKeyboard
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showKeyboard ? 'Ẩn bàn phím' : 'Hiện bàn phím'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!text.trim()}
              title="Tải xuống tệp .txt chuẩn UTF-8"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tải .txt</span>
            </button>

            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={() => {
                onChangeText('');
                setLastRule(null);
                textareaRef.current?.focus();
              }}
              disabled={!text}
              title="Xóa toàn bộ nội dung"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xóa</span>
            </button>
          </div>
        </div>

        {/* Vùng gõ văn bản chính */}
        <div className="relative">
          <label htmlFor="ede-editor-textarea" className="sr-only">
            Khung soạn thảo tiếng Ê Đê
          </label>
          <textarea
            id="ede-editor-textarea"
            ref={textareaRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
            }}
            spellCheck={false}
            rows={6}
            placeholder="Bắt đầu gõ tiếng Ê Đê tại đây (ví dụ: bb → ƀ, cc → č, nn → ñ, owq → ơ̆, ex → ê̆)..."
            className={`block min-h-[180px] w-full resize-y bg-white px-4 py-4 text-slate-900 placeholder:text-slate-400 focus:outline-none sm:px-6 sm:py-5 ${
              fontStyle === 'serif' ? 'font-serif' : 'font-sans'
            } ${fontSizeClass}`}
          />
        </div>

        {/* Dòng thông tin gọn (metadata không bọc pill) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-2.5 text-xs text-slate-500 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums font-medium text-slate-700">{wordCount} từ</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{charCount} ký tự</span>
            {lastRule && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-red-700">
                  Vừa chuyển: {lastRule}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">Tự động lưu trên trình duyệt</span>
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-red-700 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Chèn đoạn mẫu</span>
            </button>
          </div>
        </div>

        {/* Bàn phím ảo */}
        {showKeyboard && (
          <VirtualKeyboard
            shiftActive={shiftActive}
            capsLock={capsLock}
            mode={mode}
            activePhysicalKey={activePhysicalKey}
            onToggleShift={() => setShiftActive((s) => !s)}
            onToggleCapsLock={() => setCapsLock((c) => !c)}
            onInsertDirectChar={handleInsertDirectChar}
            onPressVirtualKey={handlePressVirtualKey}
            onBackspace={handleBackspace}
          />
        )}
      </div>
    </section>
  );
}
