import {CheckCircle2, Download, ExternalLink, MonitorSmartphone} from 'lucide-react';
import {useEffect, useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({variant = 'compact'}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [inIframe, setInIframe] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
      setCurrentUrl(window.location.href);
    } catch {
      setInIframe(true);
    }
  }, []);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>Đang chạy ở chế độ ứng dụng độc lập (Offline)</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Cài thành ứng dụng</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
      >
        <MonitorSmartphone className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isIOS ? 'Cài trên iOS' : 'Cài ứng dụng'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 id="pwa-guide-title" className="font-serif text-lg font-bold text-slate-900">
              Cài đặt Klei Êđê thành ứng dụng trên Chrome
            </h3>

            {inIframe && currentUrl && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs leading-relaxed text-slate-700">
                <p>
                  Bạn đang mở ứng dụng bên trong khung xem trước nên Chrome chưa hiện nút cài đặt. Hãy mở sang một
                  tab trình duyệt độc lập trước:
                </p>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-red-700 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-red-800"
                >
                  <span>Mở ứng dụng ở tab Chrome riêng</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal pl-5">
                <li>
                  Mở trang bằng trình duyệt <strong>Safari</strong> trên iPhone hoặc iPad.
                </li>
                <li>
                  Chạm nút <strong>Chia sẻ</strong> ở thanh dưới cùng.
                </li>
                <li>
                  Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal pl-5">
                <li>
                  Mở ứng dụng ở tab Chrome riêng (không nằm trong khung xem trước).
                </li>
                <li>
                  Nhấn biểu tượng <strong>⋮ (góc trên bên phải Chrome)</strong> →{' '}
                  <strong>Truyền, lưu và chia sẻ (Cast, save, and share)</strong> →{' '}
                  <strong>Cài đặt trang này dưới dạng ứng dụng</strong> (hoặc <strong>Tạo lối tắt...</strong> và
                  tích <strong>Mở dưới dạng cửa sổ</strong>).
                </li>
                <li>
                  Sau khi cài, <strong>Klei Êđê</strong> sẽ có biểu tượng riêng ngoài Desktop và Start Menu Windows.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Đóng hướng dẫn
            </button>
          </div>
        </div>
      )}
    </>
  );
}
