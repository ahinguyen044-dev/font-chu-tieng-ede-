import {useEffect, useRef, useState} from 'react';
import {AlphabetSection} from './components/AlphabetSection';
import {EdeEditor} from './components/EdeEditor';
import {PackagingSection} from './components/PackagingSection';
import {PhrasesSection} from './components/PhrasesSection';
import {TelexMappingSection} from './components/TelexMappingSection';
import {TopBar} from './components/TopBar';
import {DEFAULT_SAMPLE_TEXT} from './data/edeData';
import {insertTextAtCursor, type ImeMode} from './utils/edeIme';
import type {TelexExportPreset} from './utils/packageExporters';

const STORAGE_TEXT_KEY = 'klei_ede_editor_text_v1';
const STORAGE_MODE_KEY = 'klei_ede_ime_mode_v1';

export default function App() {
  const [text, setText] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_TEXT_KEY);
      return saved !== null ? saved : DEFAULT_SAMPLE_TEXT;
    } catch {
      return DEFAULT_SAMPLE_TEXT;
    }
  });

  const [mode, setMode] = useState<ImeMode>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_MODE_KEY) as ImeMode | null;
      if (
        saved === 'telex-ede' ||
        saved === 'telex-v' ||
        saved === 'vni-ede' ||
        saved === 'telex-bilingual' ||
        saved === 'raw'
      ) {
        return saved;
      }
      return 'telex-ede';
    } catch {
      return 'telex-ede';
    }
  });

  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeTelexPreset: TelexExportPreset = mode === 'telex-v' ? 'telex-v' : 'telex-ede';

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_TEXT_KEY, text);
    } catch {
      // Ignore storage quota errors
    }
  }, [text]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MODE_KEY, mode);
    } catch {
      // Ignore storage quota errors
    }
  }, [mode]);

  const handleCopyAll = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      if (textareaRef.current) {
        textareaRef.current.select();
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    }
  };

  const handleInsertIntoEditor = (snippet: string, addSpaceIfNeeded = false) => {
    const el = textareaRef.current;
    const start = el ? (el.selectionStart ?? text.length) : text.length;
    const end = el ? (el.selectionEnd ?? text.length) : text.length;
    const needsLeadingSpace =
      addSpaceIfNeeded && start > 0 && !/\s$/.test(text.slice(0, start));
    const finalSnippet = needsLeadingSpace ? ` ${snippet}` : snippet;

    const {nextText, nextCursor} = insertTextAtCursor(text, start, end, finalSnippet);
    setText(nextText);

    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleResetSample = () => {
    setText(DEFAULT_SAMPLE_TEXT);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      <TopBar copied={copied} hasText={text.length > 0} onCopyAll={handleCopyAll} />

      <main>
        <EdeEditor
          text={text}
          mode={mode}
          textareaRef={textareaRef}
          onChangeText={setText}
          onChangeMode={setMode}
          onResetSample={handleResetSample}
        />

        <TelexMappingSection
          activePreset={activeTelexPreset}
          onChangePreset={(preset) => setMode(preset)}
          onTryChar={(char) => handleInsertIntoEditor(char, false)}
        />

        <PackagingSection
          activePreset={activeTelexPreset}
          onChangePreset={(preset) => setMode(preset)}
        />

        <AlphabetSection onInsertText={(char) => handleInsertIntoEditor(char, false)} />

        <PhrasesSection
          onInsertPhrase={(phrase) => {
            handleInsertIntoEditor(phrase, true);
            document.getElementById('soan-thao')?.scrollIntoView({behavior: 'smooth'});
          }}
        />
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Klei Êđê — Bộ gõ và trình soạn thảo chữ viết tiếng Ê Đê chuẩn Unicode</span>
          <span>38 chữ cái · Telex Tây Nguyên · Đóng gói PWA &amp; AutoHotkey</span>
        </div>
      </footer>
    </div>
  );
}
