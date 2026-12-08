import {useState} from 'react';
import {EDE_ALPHABET_38, type AlphabetGroup} from '../data/edeData';

interface AlphabetSectionProps {
  onInsertText: (value: string) => void;
}

const FILTER_TABS: Array<{id: AlphabetGroup; label: string}> = [
  {id: 'all', label: 'Tất cả 38 chữ'},
  {id: 'special', label: 'Ký tự đặc thù (11)'},
  {id: 'short-vowel', label: 'Nguyên âm ngắn'},
  {id: 'consonant', label: 'Cơ bản'},
];

export function AlphabetSection({onInsertText}: AlphabetSectionProps) {
  const [filter, setFilter] = useState<AlphabetGroup>('all');
  const [recentChar, setRecentChar] = useState<string | null>(null);

  const items = EDE_ALPHABET_38.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'short-vowel') {
      return (
        item.group === 'short-vowel' ||
        ['ĕ', 'ê̆', 'ĭ', 'ŏ', 'ô̆', 'ơ̆', 'ŭ', 'ư̆'].includes(item.lower)
      );
    }
    return item.group === filter;
  });

  const handlePick = (char: string) => {
    onInsertText(char);
    setRecentChar(char);
    window.setTimeout(() => {
      setRecentChar((prev) => (prev === char ? null : prev));
    }, 1200);
  };

  return (
    <section
      id="bang-chu-cai"
      className="border-t border-slate-200 bg-white py-12 sm:py-14"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Bảng chữ cái Klei Êđê (38 chữ cái)
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Nhấn vào từng ô chữ để chèn nhanh ký tự thường vào vị trí con trỏ trong khung soạn thảo.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Lọc nhóm chữ cái Ê Đê"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start md:self-auto"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((letter) => {
            const isRecent = recentChar === letter.lower;
            return (
              <button
                key={letter.lower}
                type="button"
                onClick={() => handlePick(letter.lower)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${
                  isRecent
                    ? 'border-red-700 bg-red-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif text-2xl font-bold tracking-tight text-slate-900">
                    {letter.upper} {letter.lower}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                    {isRecent ? 'Đã chèn' : letter.telex}
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="text-xs text-slate-600 line-clamp-2">{letter.note}</div>
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{letter.exampleWord}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{letter.exampleMeaning}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
