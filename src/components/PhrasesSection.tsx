import {ArrowUpRight} from 'lucide-react';
import {EDE_SAMPLE_PHRASES} from '../data/edeData';

interface PhrasesSectionProps {
  onInsertPhrase: (phrase: string) => void;
}

export function PhrasesSection({onInsertPhrase}: PhrasesSectionProps) {
  return (
    <section id="mau-cau" className="border-t border-slate-200 bg-white py-12 sm:py-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Mẫu câu giao tiếp Klei Êđê
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Các câu giao tiếp thông dụng giúp bạn kiểm tra hiển thị font chữ và thực hành ghép câu nhanh.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {EDE_SAMPLE_PHRASES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{item.category}</div>
                <h3 className="mt-2 font-serif text-xl font-bold tracking-tight text-slate-900">
                  {item.ede}
                </h3>
                <p className="mt-1.5 text-sm font-medium text-slate-700">{item.vietnamese}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{item.usage}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onInsertPhrase(item.ede)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                >
                  <span>Chèn vào khung soạn thảo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
