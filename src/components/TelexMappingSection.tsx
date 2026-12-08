import {useState} from 'react';
import {TELEX_MAPPING_SPEC, type TelexCategory} from '../data/telexMapping';
import type {TelexExportPreset} from '../utils/packageExporters';

interface TelexMappingSectionProps {
  activePreset: TelexExportPreset;
  onChangePreset: (preset: TelexExportPreset) => void;
  onTryChar: (char: string) => void;
}

const CATEGORY_TABS: Array<{id: 'all' | TelexCategory; label: string}> = [
  {id: 'all', label: 'Tất cả (18 quy tắc)'},
  {id: 'consonant', label: 'Phụ âm đặc trưng'},
  {id: 'breve-vowel', label: 'Nguyên âm dấu trăng'},
  {id: 'compound-vowel', label: 'Nguyên âm kép'},
  {id: 'standard-vowel', label: 'Mũ & móc chuẩn'},
];

export function TelexMappingSection({
  activePreset,
  onChangePreset,
  onTryChar,
}: TelexMappingSectionProps) {
  const [category, setCategory] = useState<'all' | TelexCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = TELEX_MAPPING_SPEC.filter((item) =>
    category === 'all' ? true : item.category === category
  );

  const handleInsertExample = (id: string, char: string) => {
    onTryChar(char);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1000);
  };

  return (
    <section id="anh-xa-telex" className="border-t border-slate-200 bg-slate-50 py-12 sm:py-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Bảng ánh xạ phím bấm chuẩn Telex tiếng Ê Đê
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Hệ thống ánh xạ phân tách rõ phụ âm đặc trưng, nguyên âm ngắn mang dấu trăng (breve) và nguyên âm kép.
              Ở chế độ thuần Ê Đê, các phím <span className="font-mono text-slate-800">s, f, r, j</span> được giữ nguyên
              làm phụ âm cuối (như <em>čơj, kơs, hưr</em>) để tránh biến dạng từ vựng.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chọn chuẩn ánh xạ Telex"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activePreset === 'telex-ede'}
              onClick={() => onChangePreset('telex-ede')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activePreset === 'telex-ede'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chuẩn EdeKey (bb / ex / owq)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePreset === 'telex-v'}
              onClick={() => onChangePreset('telex-v')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activePreset === 'telex-v'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Telex Hậu tố V (bv / eev / owv)
            </button>
          </div>
        </div>

        {/* Bộ lọc nhóm ký tự */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Lọc nhóm quy tắc ánh xạ"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-white border border-slate-200 p-1"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500">
            <span>Phím gỡ dấu nhanh: </span>
            <span className="font-mono font-semibold text-slate-800">z</span>
            <span> · Hoặc gõ lặp lại tổ hợp để thoát</span>
          </div>
        </div>

        {/* Bảng ánh xạ chi tiết */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3.5">Ký tự</th>
                <th className="px-4 py-3.5">Phím tắt Telex chính</th>
                <th className="px-4 py-3.5">Biến thể thay thế</th>
                <th className="px-4 py-3.5">Mã Unicode</th>
                <th className="px-4 py-3.5">Ví dụ &amp; cơ chế</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => {
                const primary =
                  activePreset === 'telex-ede' ? row.telexEdePrimary : row.telexVPrimary;
                const alts = activePreset === 'telex-ede' ? row.telexEdeAlts : row.telexVAlts;
                const isDone = copiedId === row.id;

                return (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-serif text-xl font-bold text-slate-900">
                        {row.charUpper} {row.charLower}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <kbd className="inline-block rounded border border-red-200 bg-red-50 px-2 py-0.5 font-mono text-xs font-semibold text-red-800">
                        {primary}
                      </kbd>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {alts.join(' · ')}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {row.unicodeUpper} / {row.unicodeLower}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium text-slate-800">
                        <span>{row.exampleWord}</span>
                        <span className="text-slate-400"> · </span>
                        <span className="font-normal text-slate-600">{row.exampleMeaning}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">{row.mechanism}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleInsertExample(row.id, row.charLower)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-red-300 hover:text-red-700"
                      >
                        {isDone ? 'Đã chèn' : `Chèn ${row.charLower}`}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
