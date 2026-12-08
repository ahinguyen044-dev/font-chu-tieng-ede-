import {
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  FileText,
  Laptop,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  downloadTextFile,
  generateAutoHotkeyV2Script,
  generateJsonMapping,
  generateUniKeyMacroText,
  type TelexExportPreset,
} from '../utils/packageExporters';
import {
  buildWindowsOpenSourceZipEntries,
  generateBuildExeBatch,
  generateCSharpImeSource,
  generateReadmeMd,
} from '../utils/windowsExeProject';
import {downloadZipArchive} from '../utils/zipBuilder';
import {PWAInstallButton} from './PWAInstallButton';

interface PackagingSectionProps {
  activePreset: TelexExportPreset;
  onChangePreset: (preset: TelexExportPreset) => void;
}

type PreviewTarget = 'csharp' | 'bat' | 'readme' | 'ahk' | 'unikey' | 'json' | null;

export function PackagingSection({activePreset, onChangePreset}: PackagingSectionProps) {
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const csharpSource = useMemo(() => generateCSharpImeSource(activePreset), [activePreset]);
  const batSource = useMemo(() => generateBuildExeBatch(), []);
  const readmeSource = useMemo(() => generateReadmeMd(), []);
  const ahkScript = useMemo(() => generateAutoHotkeyV2Script(activePreset), [activePreset]);
  const unikeyMacro = useMemo(() => generateUniKeyMacroText(activePreset), [activePreset]);
  const jsonSpec = useMemo(() => generateJsonMapping(activePreset), [activePreset]);

  const previewMap: Record<Exclude<PreviewTarget, null>, {filename: string; content: string}> = {
    csharp: {filename: 'KleiEdeIME.cs', content: csharpSource},
    bat: {filename: 'Build-KleiEde-EXE.bat', content: batSource},
    readme: {filename: 'README.md', content: readmeSource},
    ahk: {filename: `KleiEde-${activePreset}.ahk`, content: ahkScript},
    unikey: {filename: `UniKey-Macro-${activePreset}.txt`, content: unikeyMacro},
    json: {filename: `klei-ede-${activePreset}-map.json`, content: jsonSpec},
  };

  const activePreview = previewTarget ? previewMap[previewTarget] : null;

  const handleDownloadOpenSourceZip = () => {
    const entries = buildWindowsOpenSourceZipEntries(activePreset);
    downloadZipArchive(`KleiEde-Windows-OpenSource-${activePreset}.zip`, entries);
  };

  const handleCopyPreview = async () => {
    if (!activePreview) return;
    try {
      await navigator.clipboard.writeText(activePreview.content);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <section id="dong-goi" className="border-t border-slate-200 bg-white py-12 sm:py-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Đóng gói thành phần mềm &amp; ứng dụng Windows (.exe)
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Tải trọn bộ mã nguồn mở C# Windows (MIT) để tự tạo file <strong>KleiEde.exe</strong> chạy khay hệ thống
              như UniKey chỉ với 1 cú nháy đúp, cài đặt ứng dụng web độc lập (PWA), hoặc xuất kịch bản AutoHotkey /
              UniKey.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Ánh xạ đóng gói:</span>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChangePreset('telex-ede')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === 'telex-ede'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chuẩn EdeKey
              </button>
              <button
                type="button"
                onClick={() => onChangePreset('telex-v')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === 'telex-v'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hậu tố V
              </button>
            </div>
          </div>
        </div>

        {/* Gói nổi bật: Mã nguồn mở đầy đủ + Trình tạo KleiEde.exe trên Windows */}
        <article className="mb-6 rounded-xl border border-slate-200 bg-slate-50/70 p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileArchive className="h-4 w-4 text-red-700" aria-hidden="true" />
                <span>Mã nguồn mở MIT · C# Win32 Hook · Biên dịch thành KleiEde.exe</span>
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-slate-900">
                Bộ cài mã nguồn mở Windows IME (tạo file KleiEde.exe chạy như UniKey)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Gói <span className="font-mono text-slate-800">.zip</span> gồm đầy đủ mã nguồn{' '}
                <span className="font-mono text-slate-800">KleiEdeIME.cs</span> (chạy khay hệ thống Windows, hỗ trợ{' '}
                <strong>Telex Ê Đê, Telex V, VNI</strong>, phím <span className="font-mono text-slate-800">F9</span>{' '}
                bật/tắt, tự khởi động cùng Windows) kèm tệp{' '}
                <span className="font-mono text-slate-800">Build-KleiEde-EXE.bat</span>. Giải nén trên Windows 10/11 rồi
                nháy đúp <span className="font-mono text-slate-800">Build-KleiEde-EXE.bat</span> để tạo ngay{' '}
                <strong>KleiEde.exe</strong> bằng trình biên dịch sẵn có của Windows (không cần cài thêm phần mềm).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadOpenSourceZip}
                className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Tải gói mã nguồn &amp; tạo .exe (.zip)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'csharp' ? null : 'csharp')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewTarget === 'csharp' ? 'Ẩn mã C#' : 'Xem mã C#'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'bat' ? null : 'bat')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span>{previewTarget === 'bat' ? 'Ẩn file .bat' : 'Xem Build .bat'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'readme' ? null : 'readme')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span>{previewTarget === 'readme' ? 'Ẩn README' : 'Hướng dẫn'}</span>
              </button>
            </div>
          </div>
        </article>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Gói 1: Ứng dụng PWA độc lập */}
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  Windows · macOS · Android · iOS
                </span>
                <Laptop className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-slate-900">
                1. Cài đặt ứng dụng soạn thảo độc lập (PWA)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Cài giao diện soạn thảo kèm bàn phím ảo 38 chữ cái thành ứng dụng cửa sổ riêng, chạy cả khi mất mạng.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
              <PWAInstallButton variant="card" />
            </div>
          </article>

          {/* Gói 2: AutoHotkey v2 cho Word / Docs */}
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  AutoHotkey v2 · Word · Google Docs
                </span>
                <FileCode2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-slate-900">
                2. Kịch bản AutoHotkey v2 (.ahk)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Dành cho máy đã cài AutoHotkey v2: chạy ngay dưới khay hệ thống hoặc biên dịch bằng{' '}
                <strong>Compile Script (Ahk2Exe)</strong>.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => downloadTextFile(`KleiEde-${activePreset}.ahk`, ahkScript, true)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tải KleiEde.ahk</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'ahk' ? null : 'ahk')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewTarget === 'ahk' ? 'Ẩn mã' : 'Xem mã'}</span>
              </button>
            </div>
          </article>

          {/* Gói 3: Bảng gõ tắt UniKey / EVKey */}
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  UniKey · EVKey · OpenKey
                </span>
                <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-slate-900">
                3. Tệp bảng gõ tắt UniKey / EVKey (.txt)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Nạp trực tiếp vào mục <strong>Bảng gõ tắt → Chọn tệp</strong> trong UniKey hoặc EVKey đang có sẵn trên
                máy tính.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(`UniKey-Macro-${activePreset}.txt`, unikeyMacro, true)
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tải tệp UniKey</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'unikey' ? null : 'unikey')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewTarget === 'unikey' ? 'Ẩn nội dung' : 'Xem nội dung'}</span>
              </button>
            </div>
          </article>

          {/* Gói 4: Đặc tả JSON cho lập trình viên */}
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  JSON Keymap · Tích hợp hệ thống
                </span>
                <Code2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-slate-900">
                4. Tệp ánh xạ chuẩn JSON (.json)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Xuất toàn bộ bảng ánh xạ phím bấm, mã Unicode NFC + dấu trăng tổ hợp U+0306 và biến thể phím tắt.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => downloadTextFile(`klei-ede-${activePreset}-map.json`, jsonSpec)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tải JSON ánh xạ</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget(previewTarget === 'json' ? null : 'json')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewTarget === 'json' ? 'Ẩn JSON' : 'Xem JSON'}</span>
              </button>
            </div>
          </article>
        </div>

        {/* Khung xem trước mã nguồn đóng gói */}
        {activePreview && (
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-slate-100">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3">
              <span className="font-mono text-xs text-slate-300">{activePreview.filename}</span>
              <button
                type="button"
                onClick={handleCopyPreview}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép mã</span>
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-80 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
              {activePreview.content}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
